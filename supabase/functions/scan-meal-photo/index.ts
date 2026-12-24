// Supabase Edge Function: scan-meal-photo
//
// Premium-only feature: accepts a base64 photo of a meal and uses a real vision-capable
// AI model to identify the food items present and estimate calories for each, returning
// {items: [{food_name, calories, protein_grams}, ...]}. The app (ai-chat.js, "What I ate" in the assistant,
// since 2026-12-12) shows them for approval - names and numbers can be fixed - and logs them as one entry.
//
// Gated on Premium alone - is_premium or new_me_purchased (like parse-schedule-request) - no free-tier
// fallback, since reliable food identification + calorie estimation needs real vision
// understanding a heuristic can't approximate.
//
// Usage limit: one action of the monthly AI allowance shared by every AI tool (since
// 2026-12-08, _shared/ai-allowance.ts) - a one-time purchase has a fixed pool of actions,
// so it can't generate unbounded ongoing AI cost.
//
// Deploy + configure this via the Supabase CLI - see DEPLOY.md in this folder.

import { createClient } from "npm:@supabase/supabase-js@2";
import { aiRateOk } from "../_shared/rate-limit.ts";
import { aiGate, aiPlanFor, aiSpend } from "../_shared/ai-allowance.ts";
import { anthropicKey, noteAiCrash, noteAiProviderError, redactKey } from "../_shared/ai-alert.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANTHROPIC_API_KEY = anthropicKey();
// כדאי לבדוק שהמודל הזה עדיין נתמך/מומלץ לפני הפריסה:
// https://docs.anthropic.com/en/docs/about-claude/models
const ANTHROPIC_MODEL = Deno.env.get("ANTHROPIC_MODEL") || "claude-sonnet-5";

// עוקף בדיקת פרימיום למפתחת בלבד - חייב להיות זהה לרשימה בצד הלקוח (app.js) וגם
// בכל שאר ה-Edge Functions, כי בדיקת לקוח בלבד ניתנת לעקיפה
const DEV_SUPERUSER_EMAILS = ["zabarieden111@gmail.com"];

const CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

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
        const authHeader = req.headers.get("Authorization") || "";
        const jwt = authHeader.replace("Bearer ", "");
        const { data: userData, error: userError } = await supabase.auth.getUser(jwt);
        if (userError || !userData?.user) return jsonResponse({ error: "unauthorized" }, 401);
        const userEmail = (userData.user.email || "").toLowerCase();
        const userId = userData.user.id;
        // הגבלת קצב נגד שימוש לרעה (מעבר למכסה החודשית) - ר' _shared/rate-limit.ts
        if (!(await aiRateOk(supabase, userId, "scan-meal-photo"))) return jsonResponse({ error: "rate_limited" }, 429);

        // 🤖 המכסה החודשית המשותפת (2026-12-08, ר' _shared/ai-allowance.ts). New Me / Nourish+ כולל פרימיום
        const plan = await aiPlanFor(supabase, userId, DEV_SUPERUSER_EMAILS.includes(userEmail));
        const { data: usageRow } = await supabase
            .from("user_ai_usage")
            .select("meal_photo_scan_lifetime_used")
            .eq("user_id", userId)
            .maybeSingle();
        // משתמשת שאינה פרימיום מקבלת 5 שימושים חינמיים לכל החיים לפני שהיא
        // נחסמת - מחליף את חסימת ה-402 הגורפת שהייתה כאן קודם. מחובר מ-2026-12-12:
        // הכפתור "צילום של מה שאכלתי" בעוזר (ai-chat.js aiFoodPhotoRun)
        const MEAL_PHOTO_SCAN_FREE_LIFETIME_LIMIT = 5;
        const mealScanLifetimeUsed = usageRow?.meal_photo_scan_lifetime_used || 0;
        const gate = await aiGate(supabase, userId, plan, "ai", mealScanLifetimeUsed, MEAL_PHOTO_SCAN_FREE_LIFETIME_LIMIT);
        if (!gate.ok) return jsonResponse(gate.body, 402);

        const body = await req.json();
        const { imageBase64, mediaType, language } = body;
        if (!imageBase64 || !mediaType || !mediaType.startsWith("image/")) {
            return jsonResponse({ error: "missing_image" }, 400);
        }

        // בניגוד לסריקת מתכון (תמלול טקסט קיים - תמיד יוצא בשפת המקור באופן
        // טבעי), כאן אין טקסט מקור בכלל - ה-AI "ממציא" שם לכל פריט מזון
        // שהוא מזהה בתמונה, ובלי הנחיה מפורשת נוטה לענות באנגלית תמיד, גם
        // כשהאפליקציה כולה בעברית/ספרדית/וכו'. משם השם הנוצר תואם את שפת
        // הממשק שהמשתמשת בחרה, לא רק את שפת התמונה עצמה
        // כל 33 השפות של האפליקציה (2026-12-12 - נוספו שוודית, נורווגית, דנית, צ'כית, הונגרית ופינית)
        const LANGUAGE_NAMES: Record<string, string> = { en: "English", he: "Hebrew", es: "Spanish", fr: "French", ar: "Arabic", ru: "Russian", de: "German", pt: "Portuguese (Brazil)", ja: "Japanese", zh: "Simplified Chinese", hi: "Hindi", ko: "Korean", tr: "Turkish", id: "Indonesian", it: "Italian", vi: "Vietnamese", pl: "Polish", th: "Thai", ur: "Urdu", bn: "Bengali", sw: "Swahili", uk: "Ukrainian", el: "Greek", nl: "Dutch", ca: "Catalan", ro: "Romanian", yo: "Yoruba", sv: "Swedish", nb: "Norwegian Bokmål", da: "Danish", cs: "Czech", hu: "Hungarian", fi: "Finnish" };
        const languageName = LANGUAGE_NAMES[language] || "English";

        const anthropicRes = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: {
                "x-api-key": ANTHROPIC_API_KEY,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            body: JSON.stringify({
                model: ANTHROPIC_MODEL,
                max_tokens: 1000,
                messages: [
                    {
                        role: "user",
                        content: [
                            { type: "image", source: { type: "base64", media_type: mediaType, data: imageBase64 } },
                            {
                                type: "text",
                                text:
                                    "This photo shows a meal. Identify each distinct food item visible and estimate its " +
                                    "calorie count and its protein in grams as best you can from portion size and appearance. Unless the food " +
                                    "clearly looks deep-fried, breaded or battered in the photo, assume it was baked, " +
                                    "grilled or cooked in a pan with very little oil - do not add frying oil that isn't visible. Combine items that " +
                                    "are clearly part of one dish into a single entry rather than over-splitting. Write " +
                                    `every food_name in ${languageName}, not English (unless ${languageName} is English) - ` +
                                    "the app's interface language is set to this, so food names must match it. Extract " +
                                    "the results with the log_meal_items tool. " +
                                    // 🏷️ אריזה / תווית תזונתית (בקשתה 2026-12-18, יוגורט 150 גרם שנרשם עם קלוריות לא נכונות):
                                    // קוראים את המספרים מהתווית - ל-100 גרם כפול משקל האריזה - ולא מנחשים לפי המראה
                                    "PACKAGED FOOD AND NUTRITION LABELS: if the photo shows a packaged product, its package or its " +
                                    "nutrition table, read the numbers printed on it instead of estimating from appearance. Find the " +
                                    "energy in kcal and the protein per 100 g (or per 100 ml) and the net weight of the package or the " +
                                    "serving size printed on it (for example 150 g on a yogurt cup). Then compute: calories = kcal per " +
                                    "100 g x weight in grams / 100, and protein the same way, rounded to whole numbers. If the label has " +
                                    "a per-package or per-serving column, use it directly. Use kcal, never kJ (if only kJ is shown, " +
                                    "divide by 4.184). Count the whole package unless the photo clearly shows only part of it was eaten. " +
                                    "Never replace the label numbers with a typical value. Name the item with the product name and its " +
                                    "weight, for example a yogurt with its fat percent and 150 g, in the requested language. " +
                                    // 🏷️ מוצר מוכר בלי תווית בתמונה (בקשתה 2026-12-24: משקה חלבון בטעם קפה יצא 180 במקום 158 - "זה מוצר
                                    // מוכר שיש באינטרנט"; הגודל של הבקבוק נוחש 500 מ"ל): הערכים של היצרן לאותו מוצר בדיוק ובגודל האמיתי שלו
                                    "BRANDED PRODUCTS WITHOUT A VISIBLE NUTRITION TABLE: if the brand and the product name or line can be " +
                                    "read on the package (for example a protein drink bottle with its brand, flavor and the protein grams on " +
                                    "the front) but the nutrition table is not visible, use the manufacturer's own published nutrition values " +
                                    "for that exact product, flavor and package size as it is sold, as you know them - not a typical value " +
                                    "for the food category. Take the package size from the package when it is printed on it; otherwise use " +
                                    "the real size this product is sold in, and never assume a bigger size. A protein amount printed on the " +
                                    "front (such as 25 g protein) is for the whole package - keep it, and match the calories to that same " +
                                    "product. If the exact flavor isn't known, use the closest product of the same brand and line.",
                            },
                        ],
                    },
                ],
                tools: [
                    {
                        name: "log_meal_items",
                        description: "Extract identified food items and estimated calories from a meal photo.",
                        input_schema: {
                            type: "object",
                            properties: {
                                items: {
                                    type: "array",
                                    items: {
                                        type: "object",
                                        properties: {
                                            food_name: { type: "string" },
                                            calories: { type: "integer" },
                                            // 📷 בעוזר ("מה אכלתי", 2026-12-12): החלבון נרשם יחד עם הקלוריות
                                            protein_grams: { type: "integer" },
                                        },
                                        required: ["food_name", "calories", "protein_grams"],
                                    },
                                },
                            },
                            required: ["items"],
                        },
                    },
                ],
                tool_choice: { type: "tool", name: "log_meal_items" },
            }),
        });

        if (!anthropicRes.ok) await noteAiProviderError(supabase, "scan-meal-photo", anthropicRes.clone());
        if (!anthropicRes.ok) {
            const errText = await anthropicRes.text();
            return jsonResponse({ error: "ai_provider_error", detail: errText }, 502);
        }

        const anthropicJson = await anthropicRes.json();
        const toolUseBlock = (anthropicJson.content || []).find((b: any) => b.type === "tool_use");
        if (!toolUseBlock) return jsonResponse({ error: "no_extraction" }, 502);

        if (gate.freeTry) {
            await supabase.from("user_ai_usage").upsert(
                { user_id: userId, username: userData.user.email, meal_photo_scan_lifetime_used: mealScanLifetimeUsed + 1 },
                { onConflict: "user_id" },
            );
        } else {
            await aiSpend(supabase, userId, plan, "ai");
        }

        return jsonResponse({ ok: true, items: toolUseBlock.input.items || [] });
    } catch (err) {
        await noteAiCrash(supabase, "scan-meal-photo", err);
        return jsonResponse({ error: "server_error", detail: redactKey(String(err)) }, 500);
    }
});
