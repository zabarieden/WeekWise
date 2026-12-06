// Supabase Edge Function: scan-recipe-image
//
// Accepts a base64-encoded photo OR PDF of a recipe (handwritten note, screenshot,
// cookbook page, scanned document - anything) from the logged-in app, sends it to a
// real vision-capable AI model, and returns a structured {title, category, calories,
// ingredients, instructions} object for the frontend to drop straight into the (still
// fully editable) Add Recipe form.
//
// Second mode, { recalc: { ingredients, servings, title } } → { ok, calories }: after a scan / paste the ingredients were
// edited in the form, so the total calories are estimated again from the ingredient text alone (a small text-only call).
// Not counted as a scan; free users only once they have used recipe AI; at most 40 a day (rate limiter "recipe-recalc").
//
// Third mode, { url, lang } → { ok, recipe, scansUsed }: a link to a recipe page. The page is read here (a browser can't
// read another site), carefully - see _shared/recipe-page.ts - and the recipe data on the page (or its text) goes to the
// same extract_recipe tool. Counted as one scan, only when it worked.
//
// Usage limits (server-side, since a client-only check can be bypassed):
// - Free (non-premium) users: RECIPE_SCAN_FREE_LIFETIME_LIMIT scans EVER (not monthly -
//   tracked in user_ai_usage.recipe_image_scan_lifetime_used, never resets), matching
//   the same "5 free lifetime uses" policy shared by every other AI feature. The older
//   free_image_scans_month_key/_used columns are retired/no longer read.
// - Premium users (any billing period - monthly/semiannual/lifetime alike): a shared
//   monthly quota of PREMIUM_IMAGE_SCAN_MONTHLY_LIMIT image scans, shared with
//   scan-meal-photo (both count against the same premium_image_scans_month_used
//   counter, since both cost roughly the same per call). This exists specifically so
//   a one-time lifetime purchase can never generate unbounded ongoing AI cost with no
//   further revenue - see the DEPLOY.md in this folder for the full reasoning.
//
// Deploy + configure this via the Supabase CLI - see DEPLOY.md in this folder.

import { createClient } from "npm:@supabase/supabase-js@2";
import { aiRateOk } from "../_shared/rate-limit.ts";
import { anthropicKey, noteAiCrash, noteAiProviderError, redactKey } from "../_shared/ai-alert.ts";
import { fetchRecipePage, ldRecipeResult, ldRecipeText, pageText, recipeFromJsonLd, recipeUrlFrom } from "../_shared/recipe-page.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANTHROPIC_API_KEY = anthropicKey();
// כדאי לבדוק שהמודל הזה עדיין נתמך/מומלץ לפני הפריסה:
// https://docs.anthropic.com/en/docs/about-claude/models
const ANTHROPIC_MODEL = Deno.env.get("ANTHROPIC_MODEL") || "claude-sonnet-5";

const PREMIUM_IMAGE_SCAN_MONTHLY_LIMIT = 50;
// כמה קבצים למתכון אחד (המצרכים לחוד, אופן ההכנה לחוד, או כמה דפים) - בקשה אחת, סריקה אחת במונה
const MAX_SCAN_FILES = 6;

const RECIPE_CATEGORIES = [
    "appetizers", "breakfast", "meat_mains", "dairy_mains",
    "sides", "snacks", "salads", "soups", "desserts", "vegan",
];

// הכלי והכללים של העתקת המתכון - משותפים לתמונות ולקישור
const EXTRACT_RECIPE_TOOL = {
    name: "extract_recipe",
    description: "Extract a structured recipe from the transcribed image text.",
    input_schema: {
        type: "object",
        properties: {
            title: { type: "string", description: "The recipe's own title/name only - never a device name, clock, date, or other UI text" },
            category: { type: "string", enum: RECIPE_CATEGORIES },
            estimated_total_calories: { type: ["integer", "null"], description: "Best-effort estimated total calories for the WHOLE recipe as written, summed across all ingredients at their stated quantities - not per serving" },
            ingredients: { type: "string", description: "One ingredient per line, newline-separated. Ingredients only - never include instruction/method text here" },
            instructions: { type: "string", description: "One step per line, newline-separated. Preparation steps only - never repeat the ingredient list here" },
            servings: { type: ["integer", "null"], description: "Number of servings/pieces the recipe makes, only when the source states it" },
            prep_minutes: { type: ["integer", "null"], description: "Preparation (or total) time in minutes, only when the source states it" },
            grams_per_serving: { type: ["integer", "null"], description: "Weight of one serving in grams, only when the source states it" },
        },
        required: ["title", "category", "ingredients", "instructions"],
    },
};
const RECIPE_LIST_RULES =
    "Copy EVERY ingredient line - never stop early. Keep separate sub-lists (for example " +
    "'For the topping:', 'For the sauce:', 'לעיטור מעל:') with their sub-heading as its own line, " +
    "followed by their items. An ingredient that is also mentioned inside a step (an egg, milk) " +
    "is still an ingredient - keep it in the list, and if the same ingredient is listed twice " +
    "(once in the dough and once for brushing on top), keep both lines.\n\n" +
    "If the source states the number of servings/pieces (e.g. '24 בורקסים', 'serves 4'), " +
    "return it as servings; a stated preparation/total time as prep_minutes; a stated weight " +
    "of one serving as grams_per_serving. Leave them null when not stated.\n\n" +
    "For estimated_total_calories: if the source explicitly states a calorie count, use " +
    "that (when it is stated PER SERVING and the number of servings is stated, multiply them " +
    "to get the total). Otherwise calculate your own best estimate of the TOTAL calories for the " +
    "entire recipe/dish as written (not per serving, not per single ingredient) by " +
    "summing standard nutritional values for every listed ingredient at its stated " +
    "quantity. Return your best numeric estimate rather than null whenever the " +
    "ingredient list is legible enough to estimate from.";

const CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// עוקף בדיקת פרימיום למפתחת בלבד - חייב להיות זהה לרשימה בצד הלקוח (app.js) וגם
// בכל שאר ה-Edge Functions, כי בדיקת לקוח בלבד ניתנת לעקיפה
const DEV_SUPERUSER_EMAILS = ["zabarieden111@gmail.com"];

function currentMonthKey() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function jsonResponse(body: unknown, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json", ...CORS_HEADERS },
    });
}

Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS_HEADERS });
    if (req.method !== "POST") return jsonResponse({ error: "method_not_allowed" }, 405);

    try {
        // מזהים את המשתמש מה-JWT שנשלח מהאפליקציה - לא סומכים על user_id שנשלח מהלקוח
        const authHeader = req.headers.get("Authorization") || "";
        const jwt = authHeader.replace("Bearer ", "");
        const { data: userData, error: userError } = await supabase.auth.getUser(jwt);
        if (userError || !userData?.user) return jsonResponse({ error: "unauthorized" }, 401);
        const userId = userData.user.id;
        const body = await req.json().catch(() => ({}));
        const recalc = body && typeof body.recalc === "object" && body.recalc ? body.recalc : null;
        // הגבלת קצב נגד שימוש לרעה (מעבר למכסה החודשית) - ר' _shared/rate-limit.ts. בדיקת הקלוריות מחדש (למטה) נספרת לחוד:
        // עד 40 ביום, כדי שעריכה של כמה מתכונים לא תחסום סריקה
        const rateOk = recalc
            ? await aiRateOk(supabase, userId, "recipe-recalc", 40, 86400)
            : await aiRateOk(supabase, userId, "scan-recipe-image");
        if (!rateOk) return jsonResponse({ error: "rate_limited" }, 429);
        const userEmail = (userData.user.email || "").toLowerCase();

        const { data: premiumRow } = await supabase
            .from("user_premium")
            .select("is_premium, new_me_purchased")
            .eq("user_id", userId)
            .maybeSingle();
        // New Me includes Premium (her decision 2026-10-13: "buying New Me unlocks Premium")
        const isPremium = DEV_SUPERUSER_EMAILS.includes(userEmail) || !!premiumRow?.is_premium || !!premiumRow?.new_me_purchased;

        const { data: usageRow } = await supabase
            .from("user_ai_usage")
            .select("*")
            .eq("user_id", userId)
            .maybeSingle();

        // 🔄 "לבדוק קלוריות חדשות" (בקשתה 2026-12-05: "אם משנים משהו או מוסיפים או מורידים לפני שמירה שהוא יחשב את הקלוריות
        // מחדש ברקע"): אחרי סריקה / הדבקה של מתכון, המצרכים השתנו בטופס - חישוב מחדש של סך הקלוריות מהמצרכים בלבד (טקסט, בלי
        // תמונה: קריאה קטנה). לא נספר כסריקה - זה המשך של המתכון שכבר נסרק. מי שלא בפרימיום: רק אחרי שכבר השתמש בסריקה או
        // בהדבקה של מתכון לפחות פעם אחת
        if (recalc) {
            const ingredients = String(recalc.ingredients || "").slice(0, 6000).trim();
            if (!ingredients) return jsonResponse({ error: "missing_ingredients" }, 400);
            const usedRecipeAi = (usageRow?.recipe_image_scan_lifetime_used || 0) > 0 || (usageRow?.recipe_ai_parses_used || 0) > 0;
            if (!isPremium && !usedRecipeAi) return jsonResponse({ error: "limit_reached", scope: "free_lifetime" }, 402);
            const servings = Number(recalc.servings) > 0 ? Math.round(Number(recalc.servings)) : null;
            const title = String(recalc.title || "").slice(0, 120).trim();
            const calRes = await fetch("https://api.anthropic.com/v1/messages", {
                method: "POST",
                headers: {
                    "x-api-key": ANTHROPIC_API_KEY,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                body: JSON.stringify({
                    model: ANTHROPIC_MODEL,
                    max_tokens: 700,
                    messages: [{
                        role: "user",
                        content: [{
                            type: "text",
                            text:
                                "This is the ingredient list of ONE recipe" + (title ? ` (${title})` : "") +
                                (servings ? `, which makes ${servings} servings` : "") + ". One ingredient per line:\n\n" +
                                ingredients + "\n\n" +
                                "Estimate the TOTAL calories of the entire recipe as written - not per serving, not per single " +
                                "ingredient - by summing standard nutritional values for every listed ingredient at its stated " +
                                "quantity. A line that is only a sub-heading (for example 'For the sauce:' or 'לעיטור מעל:') is " +
                                "not an ingredient. When a quantity is missing, assume the amount typical for this kind of recipe. " +
                                "Return your best numeric estimate with the recipe_calories tool.",
                        }],
                    }],
                    tools: [{
                        name: "recipe_calories",
                        description: "The estimated total calories of the whole recipe.",
                        input_schema: {
                            type: "object",
                            properties: {
                                estimated_total_calories: { type: ["integer", "null"], description: "Best-effort total calories for the WHOLE recipe, summed across all ingredients at their stated quantities" },
                            },
                            required: ["estimated_total_calories"],
                        },
                    }],
                    tool_choice: { type: "tool", name: "recipe_calories" },
                }),
            });
            if (!calRes.ok) {
                await noteAiProviderError(supabase, "scan-recipe-image", calRes.clone());
                return jsonResponse({ error: "ai_provider_error" }, 502);
            }
            const calJson = await calRes.json();
            const calBlock = (calJson.content || []).find((b: any) => b.type === "tool_use");
            const kcal = Math.round(Number(calBlock?.input?.estimated_total_calories));
            if (!Number.isFinite(kcal) || kcal <= 0) return jsonResponse({ error: "no_extraction" }, 502);
            return jsonResponse({ ok: true, calories: kcal });
        }

        const monthKey = currentMonthKey();
        // אם ה-month_key השמור לא תואם לחודש הנוכחי, הספירה מתאפסת (0) - זה
        // בפועל *הוא* מנגנון האיפוס החודשי, בלי צורך בשום cron job נפרד -
        // אותו דפוס בדיוק לשני המונים (פרימיום/חינמי), רק עמודות נפרדות
        const premiumMonthUsed = usageRow?.premium_image_scans_month_key === monthKey
            ? (usageRow?.premium_image_scans_month_used || 0)
            : 0;
        // הוחלף: היה מונה חודשי-מתאפס (free_image_scans_month_key/_used) -
        // עכשיו 5 שימושים חינמיים *לכל החיים*, כמו שאר תכונות ה-AI (מדיניות
        // אחידה). העמודות הישנות נשארות בטבלה (לא נקראות יותר), בדיוק כמו
        // image_scans_used הישן למעלה
        const RECIPE_SCAN_FREE_LIFETIME_LIMIT = 5;
        const recipeScanLifetimeUsed = usageRow?.recipe_image_scan_lifetime_used || 0;

        if (isPremium && premiumMonthUsed >= PREMIUM_IMAGE_SCAN_MONTHLY_LIMIT) {
            return jsonResponse({ error: "limit_reached", scope: "premium_monthly", used: premiumMonthUsed, limit: PREMIUM_IMAGE_SCAN_MONTHLY_LIMIT }, 402);
        }
        if (!isPremium && recipeScanLifetimeUsed >= RECIPE_SCAN_FREE_LIFETIME_LIMIT) {
            return jsonResponse({ error: "limit_reached", scope: "free_lifetime", used: recipeScanLifetimeUsed, limit: RECIPE_SCAN_FREE_LIFETIME_LIMIT }, 402);
        }

        // עדכון המונה המתאים בלבד - שניהם כותבים month_key מעודכן, גם אם
        // התאפס הרגע (upsert בשני המקרים, כי גם מונה חינמי צריך month_key). מחזיר את המספר החדש
        const countScan = async () => {
            if (isPremium) {
                await supabase.from("user_ai_usage").upsert(
                    { user_id: userId, username: userData.user.email, premium_image_scans_month_key: monthKey, premium_image_scans_month_used: premiumMonthUsed + 1 },
                    { onConflict: "user_id" },
                );
                return premiumMonthUsed + 1;
            }
            await supabase.from("user_ai_usage").upsert(
                { user_id: userId, username: userData.user.email, recipe_image_scan_lifetime_used: recipeScanLifetimeUsed + 1 },
                { onConflict: "user_id" },
            );
            return recipeScanLifetimeUsed + 1;
        };

        // 🔗 קישור למתכון (בקשתה 2026-12-05): הדף נקרא כאן (ר' _shared/recipe-page.ts). יש בדף נתוני מתכון מסודרים - הם מה
        // שנשלח ל-AI (קצר ומדויק); אין - הטקסט של הדף. נספר כמו סריקה אחת, רק כשהצליח: דף שלא נקרא או בלי מתכון לא נספר
        if (typeof body.url === "string" && body.url.trim()) {
            const target = recipeUrlFrom(body.url);
            if (!target) return jsonResponse({ error: "invalid_url" }, 400);
            const page = await fetchRecipePage(target, String(body.lang || "").slice(0, 2).toLowerCase());
            if (!page.ok) return jsonResponse({ error: "fetch_failed", reason: page.reason }, 502);
            const ld = recipeFromJsonLd(page.html);
            const source = ld ? ldRecipeText(ld) : pageText(page.html);
            if (!ld && source.length < 200) return jsonResponse({ error: "no_recipe" }, 422);
            const host = new URL(page.url).hostname.replace(/^www\./, "");
            const linkRes = await fetch("https://api.anthropic.com/v1/messages", {
                method: "POST",
                headers: {
                    "x-api-key": ANTHROPIC_API_KEY,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                body: JSON.stringify({
                    model: ANTHROPIC_MODEL,
                    max_tokens: 3000,
                    messages: [{
                        role: "user",
                        content: [{
                            type: "text",
                            text:
                                (ld
                                    ? `This is the recipe data published on a web page (${host}).`
                                    : `This is the text of a web page (${host}) that was saved as a recipe link. A page also has ` +
                                      "menus, ads, comments, related recipes and other text - ignore all of that and take only the ONE " +
                                      "main recipe of the page.") +
                                "\n\n<page>\n" + source + "\n</page>\n\n" +
                                "Extract the recipe with the extract_recipe tool. Keep it in the language it is written in - never " +
                                "translate it. Keep ingredients and instructions as written - do not invent, embellish, or add " +
                                "anything that isn't actually there. If the page does not contain a recipe at all, return an empty " +
                                "title, ingredients and instructions.\n\n" +
                                RECIPE_LIST_RULES,
                        }],
                    }],
                    tools: [{ ...EXTRACT_RECIPE_TOOL, description: "Extract the main recipe of the web page." }],
                    tool_choice: { type: "tool", name: "extract_recipe" },
                }),
            });
            let recipe: Record<string, unknown> | null = null;
            if (linkRes.ok) {
                const linkJson = await linkRes.json();
                const block = (linkJson.content || []).find((b: any) => b.type === "tool_use");
                const input = block?.input;
                if (input && String(input.ingredients || "").trim()) {
                    recipe = { ...input, calories: input.estimated_total_calories ?? input.calories ?? null };
                }
            } else {
                await noteAiProviderError(supabase, "scan-recipe-image", linkRes.clone());
            }
            // ה-AI לא זמין, אבל בדף היו נתונים מסודרים - הם נכנסים כמו שהם
            if (!recipe && ld) recipe = ldRecipeResult(ld);
            if (!recipe) return linkRes.ok ? jsonResponse({ error: "no_recipe" }, 422) : jsonResponse({ error: "ai_provider_error" }, 502);
            return jsonResponse({ ok: true, recipe, scansUsed: await countScan(), source: "link" });
        }

        // images: כמה קבצים למתכון אחד, לכל אחד part = all / ingredients / steps. imageBase64 + mediaType: קובץ אחד, כמו פעם
        const rawItems: Array<{ base64?: string; mediaType?: string; part?: string }> = Array.isArray(body.images) && body.images.length
            ? body.images
            : (body.imageBase64 && body.mediaType ? [{ base64: body.imageBase64, mediaType: body.mediaType, part: "all" }] : []);
        if (!rawItems.length) return jsonResponse({ error: "missing_image" }, 400);
        if (rawItems.length > MAX_SCAN_FILES) return jsonResponse({ error: "too_many_files", limit: MAX_SCAN_FILES }, 400);
        const many = rawItems.length > 1;
        // Anthropic מבחין בין בלוק "image" (לתמונות) לבלוק "document" (ל-PDF) -
        // שני הסוגים נתמכים באותה קריאת API אחת, רק סוג התוכן שונה. כשיש כמה קבצים, לפני כל אחד שורה שאומרת מה יש בו
        const fileBlocks: unknown[] = [];
        for (let i = 0; i < rawItems.length; i++) {
            const item = rawItems[i];
            const mt = String(item.mediaType || "");
            const isPdf = mt === "application/pdf";
            if (!item.base64 || (!isPdf && !mt.startsWith("image/"))) return jsonResponse({ error: "unsupported_file_type" }, 400);
            if (many) {
                const what = item.part === "ingredients" ? "shows the INGREDIENTS of the recipe"
                    : item.part === "steps" ? "shows the PREPARATION STEPS (instructions) of the recipe"
                    : "shows the recipe, or one page/part of it";
                fileBlocks.push({ type: "text", text: `File ${i + 1} of ${rawItems.length} - ${what}:` });
            }
            fileBlocks.push(isPdf
                ? { type: "document", source: { type: "base64", media_type: mt, data: item.base64 } }
                : { type: "image", source: { type: "base64", media_type: mt, data: item.base64 } });
        }
        const multiNote = many
            ? `These ${rawItems.length} files are all parts of ONE single recipe (for example the ingredients photographed separately from the instructions, or several pages of the same recipe). Combine them into one recipe: keep the order of the pages, put every ingredient from every file in "ingredients" and every step in "instructions". Only skip a line when the very same line was already copied from another file (an overlap between two screenshots) - never drop an ingredient just because a step mentions it.\n\n`
            : "";

        const anthropicRes = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: {
                "x-api-key": ANTHROPIC_API_KEY,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            body: JSON.stringify({
                model: ANTHROPIC_MODEL,
                max_tokens: many ? 3500 : 2200,
                messages: [
                    {
                        role: "user",
                        content: [
                            ...fileBlocks,
                            {
                                type: "text",
                                text:
                                    multiNote +
                                    (many ? "These files contain" : "This file contains") + " a recipe - it might be a handwritten note, a screenshot, a photo " +
                                    "of a cookbook page, or a scanned/exported PDF document. It may also be a screenshot " +
                                    "of a chat app (e.g. WhatsApp, Gemini, Messages) showing a recipe someone sent - in " +
                                    "that case, IGNORE everything that is phone/app chrome and not part of the recipe " +
                                    "itself: status bar clock and date, battery/signal/carrier icons, device or app name, " +
                                    "sender name, message timestamps, 'Reply'/reaction buttons, and any other UI element. " +
                                    "Only transcribe the actual recipe content (title, ingredients, instructions).\n\n" +
                                    "Transcribe the recipe faithfully and extract it with the extract_recipe tool. Keep " +
                                    "ingredients and instructions exactly as written - do not invent, " +
                                    "embellish, or add anything that isn't actually there. If a word is illegible, skip " +
                                    "it rather than guessing.\n\n" +
                                    RECIPE_LIST_RULES,
                            },
                        ],
                    },
                ],
                tools: [EXTRACT_RECIPE_TOOL],
                tool_choice: { type: "tool", name: "extract_recipe" },
            }),
        });

        if (!anthropicRes.ok) await noteAiProviderError(supabase, "scan-recipe-image", anthropicRes.clone());
        if (!anthropicRes.ok) {
            const errText = await anthropicRes.text();
            return jsonResponse({ error: "ai_provider_error", detail: errText }, 502);
        }

        const anthropicJson = await anthropicRes.json();
        const toolUseBlock = (anthropicJson.content || []).find((b: any) => b.type === "tool_use");
        if (!toolUseBlock) return jsonResponse({ error: "no_extraction" }, 502);

        // הכלי מחזיר estimated_total_calories (שם מפורש יותר עבור המודל, ר'
        // ההנחיה למעלה) - ממפים בחזרה ל-calories כאן כדי שהחוזה מול הלקוח
        // (app.js, ששולף recipe.calories) יישאר בלי שינוי
        const toolInput = toolUseBlock.input;
        const recipe = { ...toolInput, calories: toolInput.estimated_total_calories ?? toolInput.calories ?? null };

        return jsonResponse({ ok: true, recipe, scansUsed: await countScan() });
    } catch (err) {
        await noteAiCrash(supabase, "scan-recipe-image", err);
        return jsonResponse({ error: "server_error", detail: redactKey(String(err)) }, 500);
    }
});
