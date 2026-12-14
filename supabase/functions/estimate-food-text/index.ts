// Supabase Edge Function: estimate-food-text
//
// Premium-only feature: real AI estimate of calories from a free-text food
// description (the quick-add 🍎 FAB), instead of the always-free local regex
// heuristic (estimateFreeTextCalories in app.js, which every user still gets
// and which this function falls back to on quota/error - see logFoodQuickAdd).
//
// Free-text descriptions are sometimes genuinely ambiguous (e.g. "iced coffee
// based on oats, quarter cup of milk" - is the oats the coffee's milk
// substitute, or a separate food?) in a way no fixed rule set can resolve.
// This function lets the AI ask ONE clarifying question instead of guessing,
// but only ever one: the follow-up call (with clarificationAnswer set) uses a
// tool schema that structurally cannot return "clarify" again, so there's no
// risk of an endless back-and-forth.
//
// Usage limit (since 2026-12-08, _shared/ai-allowance.ts): its own monthly food
// pool - 300 a month on Premium, 600 on NOT10 Nourish+ - separate from the 100
// monthly AI actions every other tool shares. When the food pool runs out,
// logging continues from the regular actions, then from purchased packs.
// Free accounts keep 5 free tries (food_text_lifetime_used).
// Counted only on the initial call - the forced follow-up resolution call
// doesn't cost a second unit.
//
// Deploy + configure this via the Supabase CLI - see DEPLOY.md in this folder.

import { createClient } from "npm:@supabase/supabase-js@2";
import { aiRateOk } from "../_shared/rate-limit.ts";
import { aiGate, aiPlanFor, aiSpend } from "../_shared/ai-allowance.ts";
import { anthropicKey, noteAiCrash, noteAiProviderError, redactKey } from "../_shared/ai-alert.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANTHROPIC_API_KEY = anthropicKey();
// 🍎 מודל קבוע לרישום אוכל, בכוונה בלי ANTHROPIC_MODEL: Haiku 5.5 עבר ב-2026-12-08 בדיקה
// מול המודל הקודם על 24 תיאורי אוכל ב-10 שפות (2 סבבים, כללי מעבר שנקבעו מראש) -
// אותו דיוק בטווח, בערך פי 20 זול יותר. כך הרישום יכול לקבל מכסה נפרדת וגדולה
// כדאי לבדוק שהמודל הזה עדיין נתמך/מומלץ לפני הפריסה:
// https://docs.anthropic.com/en/docs/about-claude/models
const FOOD_TEXT_MODEL = "claude-haiku-5-5";

// מטמון גלובלי (משותף לכל המשתמשות) של תוצאות "estimate" בלבד - לא clarify/
// unknown, ולא קריאות המשך אחרי הבהרה (אלה תלויות-הקשר, לא ניתנות למטמון
// לפי טקסט בלבד). תיאור מזון שכבר נשאל בעבר (זהה אחרי נירמול טריוויאלי -
// חיתוך רווחים + lowercase, לא fuzzy matching) חוזר מיידית בלי לפנות ל-AI
// או לחיפוש-רשת בכלל, ובלי לצרוך מהמכסה החודשית - לפי בקשה מפורשת "שיהיה
// מהיר יותר בלי לפגוע באיך שהוא מחשב ומחפש". תיאור חדש/שונה עדיין עובר את
// כל התהליך הרגיל בלי שום שינוי. פג-תוקף אחרי 180 יום כדי לא "לנעול" לתמיד
// הערכה של מנת-רשת שהמתכון שלה עשוי להשתנות עם הזמן
const CACHE_MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000;
// גרסת ההנחיות בתוך מפתח המטמון: כששיטת החישוב משתנה (למשל "לא מטוגן כברירת מחדל",
// 2026-10-04), הערכות ישנות שחושבו לפי הכלל הקודם לא חוזרות - הן פשוט לא נמצאות יותר
// v3 (2026-12-12): the national database is searched item by item and is the first source - old estimates are re-made
const CACHE_KEY_VERSION = "v3|";

function normalizeCacheText(text: string): string {
    return text.trim().toLowerCase().replace(/\s+/g, " ");
}

// עוקף בדיקת פרימיום למפתחת בלבד - חייב להיות זהה לרשימה בצד הלקוח (app.js) וגם
// בכל שאר ה-Edge Functions, כי בדיקת לקוח בלבד ניתנת לעקיפה. שימו לב: זה עוקף
// רק את שער הפרימיום - לא את המכסה עצמה (לחשבון שלה יש מכסה גדולה יותר, ר'
// AI_DEV_MONTHLY_ACTIONS ב-_shared/ai-allowance.ts), אותו דבר בדיוק כמו בשאר הפונקציות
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

const LANGUAGE_NAMES: Record<string, string> = { en: "English", he: "Hebrew", es: "Spanish", fr: "French", ar: "Arabic", ru: "Russian", de: "German", pt: "Portuguese", ja: "Japanese", zh: "Chinese", hi: "Hindi", ko: "Korean", tr: "Turkish", id: "Indonesian", it: "Italian", vi: "Vietnamese", pl: "Polish", th: "Thai", ur: "Urdu", bn: "Bengali", sw: "Swahili", uk: "Ukrainian", el: "Greek", nl: "Dutch", ca: "Catalan", ro: "Romanian", yo: "Yoruba" };
// המדינה שהמשתמשת בחרה בהגדרות (לא ניחוש לפי שפה) - כדי שאם ה-AI צריך להעריך
// מנת רשת בעצמו (לא נמצאה במאגר המקומי), הוא לפחות ידע על איזו גרסה-ארצית
// לחשוב (מתכון/מנה יכולים להיות שונים באמריקה מול ישראל)
const COUNTRY_NAMES: Record<string, string> = { il: "Israel", us: "the United States" };

// status "unknown" (חדש): לפי בקשה מפורשת - כשה-AI באמת לא מזהה את הפריט
// ולא בטוח בהערכה כלשהי (גם אחרי חיפוש/הבהרה), שיגיד את זה בפירוש במקום
// לנחש בביטחון מזויף. הצד שלנו (app.js) עדיין נופל להערכה המקומית במקרה
// כזה (אף פעם לא משאיר את המשתמשת בלי לרשום כלום - עיקרון קבוע באפליקציה),
// אבל מציג הודעה כנה שהמערכת לא הייתה בטוחה, כדי שהמשתמשת תדע לבדוק/לנסח
// אחרת אם היא רוצה דיוק גבוה יותר
const ESTIMATE_OR_CLARIFY_TOOL = {
    name: "estimate_or_clarify",
    description: "Give a final calorie estimate, ask one clarifying question if the description is genuinely ambiguous about what was eaten or how much, or report that you genuinely don't know. This must always be your LAST tool call - after any web searches, call this one to actually report the result.",
    input_schema: {
        type: "object",
        properties: {
            status: { type: "string", enum: ["estimate", "clarify", "unknown"] },
            calories: { type: "integer", description: "Total estimated calories. Required when status is 'estimate'." },
            protein_grams: { type: "number", description: "Total estimated protein in grams, summed across all items. Required when status is 'estimate'. Use 0 (not null/omitted) if the food genuinely has negligible protein, e.g. a plain apple." },
            question: { type: "string", description: "A short clarifying question, in the user's language. Required when status is 'clarify'." },
        },
        required: ["status"],
    },
};

// זהה לכלי למעלה, אבל בלי "clarify" באפשרויות בכלל - נועד לשיחת ההמשך אחרי
// שהמשתמשת כבר ענתה על שאלת ההבהרה, כדי שלא יהיה סבב שני של שאלות. זו אכיפה
// מבנית (הכלי עצמו לא מאפשר את זה), לא רק הנחיה במילים שה-AI יכול "לשכוח".
// "unknown" עדיין נשאר אפשרי כאן - גם אחרי תשובת הבהרה יכול להתברר שעדיין
// אין מספיק מידע לזהות את הפריט בביטחון
const ESTIMATE_ONLY_TOOL = {
    name: "estimate_or_clarify",
    description: "Give a final calorie estimate using the original description plus the clarifying answer given, or report that you genuinely don't know. This must always be your LAST tool call - after any web searches, call this one to actually report the result.",
    input_schema: {
        type: "object",
        properties: {
            status: { type: "string", enum: ["estimate", "unknown"] },
            calories: { type: "integer", description: "Total estimated calories. Required when status is 'estimate'." },
            protein_grams: { type: "number", description: "Total estimated protein in grams, summed across all items. Required when status is 'estimate'. Use 0 (not null/omitted) if the food genuinely has negligible protein, e.g. a plain apple." },
        },
        required: ["status"],
    },
};

// כלי חיפוש בשרת (server-side) - רץ על תשתית Anthropic, לא דורש כלום מאיתנו
// חוץ מלהצהיר עליו. משמש רק כשהתיאור מזכיר רשת/מותג ספציפי (ר' searchNote
// למטה) - כדי שמידע תזונתי על מנות רשת יהיה מבוסס על נתונים אמיתיים ועדכניים
// במקום על ידע מהאימון של המודל בלבד, שיכול להיות לא מדויק או לא ספציפי
// למדינה. max_uses מגביל את מספר החיפושים בקריאה אחת כדי לשמור על עלות/זמן
// תגובה סבירים לפיצ'ר "הוספה מהירה". Haiku 5.5 מקבל רק את גרסת החיפוש הבסיסית
// (20250305) - הגרסה עם הסינון הדינמי (20260209) קיימת רק במודלים הגדולים
const WEB_SEARCH_TOOL = { type: "web_search_20250305", name: "web_search", max_uses: 3 };

// Open Food Facts - מאגר נתונים תזונתי חינמי ופתוח (ODbL, בלי API key), כולל
// כיסוי טוב למוצרים ישראליים ממותגים (נבדק בפועל: "לחמית" החזיר 4 מוצרי
// אוסם/אסם עם kcal/protein מדויקים ל-100 גרם). נתונים אמיתיים ממוצר עדיפים
// על ניחוש-AI - נוסף אחרי שהתגלה בפועל שה-AI נתן 480 ואז 270 קלוריות למנת
// לחמיות שבפועל שוות ~93 קלוריות (נתון מוצר אמיתי), וגם פספס לגמרי את תכולת
// החלבון האמיתית (13-16 גרם/100 גרם, לא כמעט-0 כמו שהמאגר המקומי הניח).
// לא מחליף את קריאת ה-AI - רק מוסיף לה נתון-רקע אמין, בדיוק כמו web_search -
// ה-AI עדיין שופט אם המוצר שחזר רלוונטי בכלל למה שהמשתמשת תיארה
async function lookupOpenFoodFacts(text: string): Promise<string | null> {
    try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 4000);
        const res = await fetch(
            // הכתובת הקודמת (cgi/search.pl) מחזירה 503 מאז דצמבר 2026 - זו כתובת החיפוש החדשה של אותו מאגר
            `https://search.openfoodfacts.org/search?q=${encodeURIComponent(text)}&langs=he,en&page_size=8&fields=product_name,product_name_he,brands,nutriments`,
            { headers: { "User-Agent": "NOT10ai/1.0 (contact: not10.ai.00@gmail.com)" }, signal: controller.signal },
        );
        clearTimeout(timeout);
        if (!res.ok) return null;
        const data = await res.json();
        const products = (data?.hits || data?.products || [])
            .filter((p: any) => p?.nutriments?.["energy-kcal_100g"] != null)
            .slice(0, 3);
        if (!products.length) return null;
        return products
            .map((p: any) => `"${p.product_name || p.product_name_he || "?"}" (brand: ${String((Array.isArray(p.brands) ? p.brands[0] : p.brands) || "unknown").replace(/^[a-z]{2}:/, "")}): ${Math.round(p.nutriments["energy-kcal_100g"])} kcal/100g${p.nutriments.proteins_100g != null ? `, ${Math.round(p.nutriments.proteins_100g * 10) / 10}g protein/100g` : ""}`)
            .join("; ");
    } catch {
        return null; // תקלת רשת/timeout - נופלים בשקט, בלי שינוי התנהגות
    }
}

// TZAMERET (מאגר התזונה הלאומי של משרד הבריאות, כ-4,624 פריטים בעברית כולל
// מנות מוכנות/מסורתיות כמו חמין ומג'דרה) ו-USDA FoodData Central (Foundation
// Foods + SR Legacy, כמה אלפי מרכיבים גנריים באנגלית) - שני מאגרים רשמיים
// וחינמיים שהוטענו מראש לטבלאות Postgres (ר' DEPLOY.md). אותה פילוסופיה
// בדיוק כמו lookupOpenFoodFacts למעלה - נתון-רקע מייעץ שה-AI שופט את
// הרלוונטיות שלו בעצמו, ריק/כשלון לא משנה שום התנהגות קיימת. tsquery בנוי
// עם "|" (OR) בין מילים, לא AND - plainto_tsquery/websearch_to_tsquery
// היו דורשים שכל המילים יופיעו יחד באותה שורה, וזה כמעט אף פעם לא נכון
// כששורה במאגר היא שם-מוצר בודד אבל התיאור של המשתמשת כולל כמה פריטים
function buildOrTsQuery(text: string): string | null {
    const tokens = text
        .normalize("NFKC")
        .split(/[^\p{L}\p{N}]+/gu)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2)
        .slice(0, 12);
    return tokens.length ? tokens.join(" | ") : null;
}

// 🍎 2026-12-12 (her ask: "שיקח מקסימום מהמאגר הענק"): one OR query over a whole multi-item description returned only
// 3 rows in total, usually for a single item, so "נס קפה, סוכרזית, בסיס מים ורבע כוס שיבולת שועל" never saw the many
// ready coffee rows. Now every item the user listed is searched on its own (plus the whole text, as before). Hebrew
// one-letter prefixes are also tried without the letter ("הקפה" → "קפה"), and a few everyday words get the database's
// own wording ("נס קפה" → "אינסטנט").
const HEB_PREFIX_RE = /^[הובלמשכ](?=[א-ת]{3,})/u;
const DB_SYNONYMS: Record<string, string[]> = {
    "נס": ["אינסטנט"], "נסקפה": ["קפה", "אינסטנט"], "נמס": ["אינסטנט"],
    "הפוך": ["קפוצ", "קפה"], "לאטה": ["לטה", "קפה"], "קפוצינו": ["קפוצ", "קפה"],
    "שחור": ["טורקי"], "אספרסו": ["אספרסו", "קפה"],
    "חלב": ["משקה"], "תחליף": ["משקה"],
    "סוכרזית": ["סוכרזית", "סכרין"], "ממתיק": ["תחליף", "סוכר"], "סטיביה": ["סטיביה"], "סוכרלוז": ["סוכרלוז"],
};
function splitFoodItems(text: string): string[] {
    return text
        .split(/[,;+\n،、，]|\s+עם\s+|\s+with\s+|\s+and\s+/iu)
        .map((s) => s.trim())
        .filter((s) => s.length >= 2)
        .slice(0, 6);
}
function buildItemTsQuery(item: string): string | null {
    const out = new Set<string>();
    for (const raw of item.normalize("NFKC").split(/[^\p{L}\p{N}]+/gu)) {
        const tok = raw.trim();
        if (tok.length < 2 || /^\d+$/.test(tok)) continue;
        out.add(tok);
        if (HEB_PREFIX_RE.test(tok)) out.add(tok.slice(1));
        for (const syn of DB_SYNONYMS[tok] || DB_SYNONYMS[tok.slice(1)] || []) out.add(syn);
    }
    const tokens = [...out].slice(0, 14);
    return tokens.length ? tokens.join(" | ") : null;
}
function formatRefRows(rows: any[] | null | undefined): string[] {
    return (rows || [])
        .filter((r: any) => r.kcal_100g != null)
        .map((r: any) => `"${r.name}": ${Math.round(r.kcal_100g)} kcal/100g${r.protein_100g != null ? `, ${Math.round(r.protein_100g * 10) / 10}g protein/100g` : ""}${r.fat_100g != null ? `, ${Math.round(r.fat_100g * 10) / 10}g fat/100g` : ""}${r.carbs_100g != null ? `, ${Math.round(r.carbs_100g * 10) / 10}g carbs/100g` : ""}`);
}

async function lookupNutritionReference(text: string): Promise<{ tzameret: string | null; usda: string | null }> {
    const whole = buildOrTsQuery(text);
    if (!whole) return { tzameret: null, usda: null };
    try {
        const items = splitFoodItems(text);
        const itemQueries = items.length > 1 ? items.map((it) => ({ it, q: buildItemTsQuery(it) })).filter((x) => x.q) : items.map((it) => ({ it, q: buildItemTsQuery(it) || whole }));
        const [tzWhole, usdaWhole, ...perItem] = await Promise.all([
            supabase.rpc("search_tzameret_foods", { query_text: whole, max_rows: 3 }),
            supabase.rpc("search_usda_foods", { query_text: whole, max_rows: 3 }),
            ...itemQueries.flatMap(({ q }) => [
                supabase.rpc("search_tzameret_foods", { query_text: q, max_rows: 6 }),
                supabase.rpc("search_usda_foods", { query_text: q, max_rows: 2 }),
            ]),
        ]);
        // per item first (labelled with the user's own words), then the whole-text rows that were not shown yet
        const seen = new Set<string>();
        const fresh = (rows: string[]) => rows.filter((r) => (seen.has(r) ? false : (seen.add(r), true)));
        const tzParts: string[] = [], usdaParts: string[] = [];
        itemQueries.forEach(({ it }, i) => {
            const tz = fresh(formatRefRows(perItem[i * 2]?.data));
            const us = fresh(formatRefRows(perItem[i * 2 + 1]?.data));
            if (tz.length) tzParts.push(`for "${it}": ${tz.join("; ")}`);
            if (us.length) usdaParts.push(`for "${it}": ${us.join("; ")}`);
        });
        const tzRest = fresh(formatRefRows(tzWhole.data));
        const usRest = fresh(formatRefRows(usdaWhole.data));
        if (tzRest.length) tzParts.push(`more: ${tzRest.join("; ")}`);
        if (usRest.length) usdaParts.push(`more: ${usRest.join("; ")}`);
        return { tzameret: tzParts.join(" | ") || null, usda: usdaParts.join(" | ") || null };
    } catch {
        return { tzameret: null, usda: null };
    }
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
        if (!(await aiRateOk(supabase, userId, "estimate-food-text"))) return jsonResponse({ error: "rate_limited" }, 429);

        const body = await req.json();

        // 🤖 המכסה (2026-12-08, ר' _shared/ai-allowance.ts) - New Me / Nourish+ כולל פרימיום,
        // ובפרימיום יש לרישום האוכל מאגר חודשי משלו (300, וב-Nourish+ 600)
        const plan = await aiPlanFor(supabase, userId, DEV_SUPERUSER_EMAILS.includes(userEmail));

        // (הלקוח עדיין שולח גם isLocalClarify - כבר לא בשימוש כאן מאז 2026-12-08)
        const { text, clarificationQuestion, clarificationAnswer, language, country } = body;
        if (!text || !String(text).trim()) return jsonResponse({ error: "missing_text" }, 400);
        const hasAnswer = !!(clarificationQuestion && clarificationAnswer);
        // שני סוגי "יש תשובה לשאלת הבהרה": מה-AI (שכבר שאל), או שהשאלה זוהתה מקומית
        // בקוד הלקוח בלי לפנות ל-AI כלל (ר' detectAmbiguousPlantMilk באפליקציה).
        // בשני המקרים כופים על ה-AI לתת מספר סופי בלבד (בלי עוד שאלה). הספירה זהה
        // בשניהם מאז 2026-12-08: נספרת כל קריאה שמחזירה הערכה או "לא יודע", ולא
        // קריאה שמחזירה שאלת הבהרה - ר' בסוף, ליד aiSpend
        const useEstimateOnlyTool = hasAnswer;

        // בדיקת מטמון - רק על הקריאה הראשונה (לא קריאת-הבהרה, שתלוית-הקשר),
        // ולפני בדיקת המכסה בכוונה: פגיעה במטמון לא אמורה לעלות למשתמשת כלום,
        // גם אם המכסה החודשית שלה כבר נגמרה
        if (!hasAnswer) {
            const cacheKey = `${CACHE_KEY_VERSION}${language}|${country}|${normalizeCacheText(String(text))}`;
            const { data: cacheRow } = await supabase
                .from("food_text_cache")
                .select("calories, protein_grams, created_at")
                .eq("cache_key", cacheKey)
                .maybeSingle();
            if (cacheRow && Date.now() - new Date(cacheRow.created_at).getTime() < CACHE_MAX_AGE_MS) {
                // protein_grams יכול להיות null בשורות-מטמון ישנות (לפני שהעמודה
                // נוספה) - נשאר null בתגובה (="לא ידוע"), הצד שלנו לא הופך את זה
                // ל-0 (ר' ההערה המקבילה ב-computeItemMacros/estimateFreeTextMacros)
                return jsonResponse({ ok: true, status: "estimate", calories: cacheRow.calories, protein_grams: cacheRow.protein_grams ?? null, cached: true });
            }
        }

        const { data: usageRow } = await supabase
            .from("user_ai_usage")
            .select("food_text_lifetime_used")
            .eq("user_id", userId)
            .maybeSingle();
        // בלי פרימיום: 5 שימושים חינמיים *לכל החיים*, ואז פעולות שנקנו אם יש.
        // השער נבדק תמיד - גם בשיחת ההמשך אחרי שאלת הבהרה - כדי שאי אפשר יהיה לקבל
        // הערכות בלי שער בכלל. הספירה עצמה קורית רק כשחוזרת הערכה (לא שאלת הבהרה),
        // כך שהפעולה האחרונה שנשארה לא "נבלעת" בשאלה ושיחת ההמשך עדיין עוברת
        const FOOD_TEXT_FREE_LIFETIME_LIMIT = 5;
        const foodTextLifetimeUsed = usageRow?.food_text_lifetime_used || 0;
        const gate = await aiGate(supabase, userId, plan, "food", foodTextLifetimeUsed, FOOD_TEXT_FREE_LIFETIME_LIMIT);
        if (!gate.ok) return jsonResponse(gate.body, 402);

        // רק בקריאה הראשונה (לא שיחת-הבהרה) - שם כבר יש תשובה של המשתמשת
        // לשען עליה, לא צריך חיפוש מוצר נוסף. שלוש הקריאות רצות במקביל
        // (Promise.all) ולא ברצף, כדי שלא יצטברו זמני-המתנה זו על גבי זו
        // 2026-12-12: also after a clarifying answer - the national database is the first source there too (the coffee
        // with oat milk that came out 960 went exactly this way); the answer joins the search ("חלב שיבולת שועל")
        const [offData, nutritionRef] = !hasAnswer
            ? await Promise.all([lookupOpenFoodFacts(String(text)), lookupNutritionReference(String(text))])
            : [null, await lookupNutritionReference(`${text}, ${clarificationAnswer}`)];

        const languageName = LANGUAGE_NAMES[language] || "English";
        const countryName = COUNTRY_NAMES[country] || "Israel";
        const countryNote = `If this describes a dish from a specific chain restaurant or brand, use the version/recipe/portion size typical for that chain in ${countryName}, since the same chain's dish can differ meaningfully by country.`;
        // הנחיה חוזרת בשתי הקריאות: לפי בקשה מפורשת נוספת - גם כשהמשתמשת כבר
        // ציינה כמות (כמו "רבע כוס"), זה עדיין לא אומר שה-AI יודע אם זו כמות
        // של חלב/תחליף-חלב או של מזון מוצק נפרד - אז זו נשארת שאלת הבהרה
        // *חובה* (לא רק "אם זה נראה מעורפל"), כדי לא לנחש ולפספס כמו קודם
        // (120 קלוריות שיצאו במקום כ-70 לפי גוגל, בלי שהוא שאל בכלל)
        // "התייחס לזה כתפקיד הקטן" (השורה השנייה למטה) הייתה בעבר הנחיה גורפת
        // ("More generally...") שדחפה כלפי מטה גם במקרים בלי שום עמימות בכלל
        // (למשל "4 יחידות בייגלה" - כמות ברורה) - זה עצמו הפך להטיה שיטתית
        // (206 מול טווח 206-220, 20 מול 22) שמצטברת משמעותית לאורך יום שלם
        // של רישום, לפי בקשה מפורשת. צומצם עכשיו לדייק *רק* על העמימות
        // המקורית (חלב-בתוך-משקה מול מזון-מוצק-נפרד) שבשבילה זה נכתב, ונוספה
        // הנחיה נגד הטיה לכל כיוון כשאין עמימות
        const realismNote = "If an ingredient like oats, almonds, soy, or milk is mentioned alongside a drink (coffee, smoothie, etc.) - even if a quantity like \"a quarter cup\" is already given - you STILL don't know if that quantity is milk/a milk-substitute mixed into the drink versus a separate solid-food serving. Do not silently guess one or the other, and do not treat this as merely optional extra precision - always ask that clarifying question directly (e.g. confirm \"a quarter cup of milk?\" in the user's language) before estimating. Use the correct native/established food terminology in that language (e.g. in Hebrew, oat-milk is \"חלב שיבולת שועל\") - do NOT phonetically transliterate the English term into the other language's alphabet. When a fraction or quantity word is given (quarter, half, a tablespoon, etc.), apply it precisely and literally to your calculation - do not round it up to a full/larger serving or ignore it. This \"treat it as the smaller role, not the large standalone portion\" caution applies ONLY when it's genuinely unclear whether something is an ingredient inside another item versus a separate serving on its own, as above - it is NOT a general instruction to round every estimate down or play it safe. When the food's identity and quantity are already clear and unambiguous (an exact count of units, a stated weight, a specific named product), give your single most accurate estimate - aim for the realistic center of the known range for that food, not systematically the low end or the high end. Being consistently a little low is exactly as wrong as being consistently a little high, and small systematic errors compound significantly across a full day of logged meals.";
        // הנחיה חדשה: "ביס" בהקשר לחם/פיתה הוא שם-מוצר אמיתי ממאפייה (למשל
        // "פיתת ביס"/"פיתה ביס" - פיתה קטנה בגודל נשנוש), לא המילה "נגיסה".
        // בלי ההנחיה הזו ה-AI עלול לפרש "פיתה ביס" כ"ביס אחד מפיתה" (כמות
        // זעירה) ולתת הערכה נמוכה משמעותית ממה שבאמת נאכל - נוסף אחרי בקשה
        // מפורשת בעקבות פער שהתגלה בפועל (365 מול כ-610 בגוגל, כשהתיאור
        // כלל "פיתה ביס כוסמין")
        // הוסר "use web_search if unsure" מכאן בכוונה - זה לא עסק בשם, ואין
        // צורך אמיתי בחיפוש-רשת בשביל מוצר-מאפייה גנרי. גילינו בפועל (ר'
        // FOOD_AI_TIMEOUT_MS ב-app.js) שכל חיפוש נוסף שלא הכרחי מגדיל את
        // הסיכוי שהקריאה כולה תיחתך בגלל תקרת הזמן ותיפול בשקט לגיבוי הגס -
        // לפי בקשה מפורשת לצמצם זמן תגובה
        const breadTermNote = `In Hebrew, the word "ביס" attached to a bread/pita name (e.g. "פיתת ביס", "פיתה ביס", "לחם ביס") is a real bakery product name for a specific smaller/snack-size bread item - it does NOT mean "a bite" or "a nibble" taken out of a regular-size bread. Treat it as one whole small bread item at its typical product size and calorie count (based on your own knowledge, no need to search for this specific term), not as a tiny fraction of a larger item.`;
        // דווח בפועל (ר' פירוט מלא של המשתמשת): "גמבה" פורש כסלט פלפל-עגבניה
        // מבושל עם שמן (~100 קלוריות למנה), במקום פלפל אדום פשוט/גולמי כמו
        // שהתכוונה (~25 קלוריות) - פער של פי 4 על פריט אחד. "גמבה" הוא סלנג
        // ישראלי נפוץ לפלפל (בדרך כלל אדום), לא שם של מנה מבושלת - לפי בקשה
        // מפורשת אחרי שדווח
        const gambaTermNote = `In Hebrew, "גמבה" is common Israeli slang for a plain bell pepper (usually red), eaten raw or as a simple side - it is NOT the name of a cooked pepper-and-tomato salad/stew dish. When a food description mentions "גמבה" on its own (no other words implying a cooked dish, like "מבושלת" or "בישלתי"), treat it as one plain raw bell pepper at its typical size and calorie count (very low-calorie, mostly water - roughly 20-30 kcal for a medium one), not as an oil-cooked salad portion.`;
        // הנחיה חדשה שנייה: כשתיאור המנה כולל כמה רכיבים שכל אחד מהם בנפרד
        // עמום באופן-הכנה (לא רק בכמות) - כמו תפוח אדמה (מבושל/מאודה לעומת
        // אפוי/מטוגן בשמן) או יוגורט (רזה/דיאטטי לעומת רגיל/מתוק) - ה-AI נטה
        // להניח את אופן-ההכנה הכי דל-קלוריות בכל רכיב כזה בנפרד, וזה מצטבר
        // לפער גדול על פני הארוחה כולה (נבדק בפועל: "200 גרם תפוח אדמה" +
        // "יוגורט גביע 150 גרם" בלי לציין אופן הכנה/סוג, יחד עם הפריט הקודם -
        // תוצאה שנשארה נמוכה משמעותית גם אחרי התיקון על "ביס" בלבד). זו
        // הרחבה של realismNote (שם העמימות הייתה "ingredient בתוך drink") -
        // כאן העמימות היא "שיטת-הכנה" של פריט עצמאי, לא תפקידו בתוך פריט אחר.
        // רוכך אחרי בדיקה בפועל: הניסוח הראשון ("ניחוש הכי דל אסור, תניחי
        // הכנה עשירה בשמן") גרם לתוצאה גבוהה מדי בכיוון ההפוך (830 מול 650-
        // 710 בגוגל, שהניח דווקא תפוח אדמה *בלי* שמן) - הכיוון הנכון הוא
        // אמצע ריאלי, לא הטיה שיטתית לאף צד, בדיוק כמו ב-realismNote למעלה
        const prepMethodNote = `When a food's preparation method or type isn't stated but meaningfully changes its calories (e.g. potato: boiled/steamed vs. roasted/fried with oil; yogurt: plain/low-fat vs. regular/sweetened; rice: plain vs. cooked with oil), do not anchor on either extreme - not the leanest/lowest-calorie version, and not the richest/highest-oil version either. Use the single most statistically typical preparation as an everyday home-cooked side dish or product in ${countryName} (for potato specifically, a plain baked/roasted potato with at most a light amount of oil - not deep-fried, not fully dry-steamed; for yogurt, a standard/regular-fat plain yogurt, not diet 0% and not a heavily sweetened dessert yogurt, unless the description implies otherwise). This matters most when a meal description lists several such unspecified items together - anchoring on either extreme on each one individually compounds into a large, consistent bias for the whole meal in that direction, which is exactly the systematic bias this feature must avoid in both directions.`;
        // ברירת מחדל לאופן הבישול - לפי בקשה מפורשת ("נקודת ההנחה הראשונית שזה לא מטוגן"). נבדק
        // בפועל: "3 פרוסות חזה עוף" קיבל 98 קל', אבל "3 פרוסות חזה עוף במחבת" קיבל 380 - המילה
        // "במחבת" גרמה ל-AI להניח טיגון בשמן וגם להגדיל את הפרוסה (30 → 65 גרם). לכן: לא מטוגן אלא
        // אם נכתב במפורש, "במחבת" = כמעט בלי שמן, ושיטת הבישול לא משנה את גודל המנה
        const cookingDefaultNote = `COOKING-METHOD DEFAULT (the user's explicit rule): unless the description itself says the food was fried, deep-fried, breaded/battered or crispy-coated (e.g. "מטוגן", "טיגון", "שניצל", "בציפוי", "צ'יפס", "פריך", "fried", "schnitzel", "breaded", "battered", "tempura"), assume it was NOT fried - it was oven-baked, grilled, air-fried, boiled, or cooked in a pan with almost no oil. "In a pan" ("במחבת", "on the pan") on its own means seared in a non-stick pan with at most a light spray or about half a teaspoon of oil for the whole portion (roughly 0-20 kcal of oil in total) - it does NOT mean fried in oil. Never add frying oil, breading or batter that the user did not mention. A cooking-method word also never changes the assumed portion size: when meat is counted in slices or pieces without a weight, use the same modest home portion whether or not a method is mentioned (e.g. one slice of chicken or turkey breast is about 30 g cooked, so "3 slices of chicken breast" - baked, grilled or in a pan - is about 90-100 g of plain cooked breast, roughly 150-170 kcal).`;
        // מנחה שימוש ב-web_search כשיש שם מקום/רשת/מותג במשפט - לא לכל תיאור
        // מזון (זה היה מבזבז זמן ועלות על "תפוח" או "אורז לבן"). תוקן אחרי
        // בדיקה בפועל: הניסוח הקודם (רק "רשת ידועה" עם דוגמאות מקדונלד'ס/
        // דומינו'ס) גרם למודל לפספס רשתות ישראליות מקומיות ופחות מוכרות
        // עולמית (למשל "בית הפנקייק" - נשמע כמו תיאור גנרי, לא כמו שם מותג,
        // אז ההנחיה לא הופעלה וזה חזר להערכה גסה מהזיכרון - 750 קלוריות
        // בפועל מול טווח מתועד של 300-450). הניסוח החדש לא מסתמך על שיפוט
        // המודל לגבי "האם זו רשת מוכרת מספיק" - מפעיל חיפוש על כל שם עסק/
        // מקום נקוב, מוכר או לא. הכלי עצמו רץ בצד השרת של Anthropic - אין
        // כאן שום לוגיקה נוספת מהצד שלנו, רק הצהרה עליו ב-tools (ר'
        // WEB_SEARCH_TOOL למעלה)
        const searchNote = `If this description names any specific restaurant, cafe, chain, or branded food business - international (e.g. "מקדונלד'ס", "Domino's") OR local/small (e.g. "בית הפנקייק", "קפה קפית", any Israeli chain or independent restaurant you don't instantly recognize) - use the web_search tool first to find that place's actual current nutrition info for ${countryName} before estimating. Do NOT skip the search just because the name sounds generic or unfamiliar to you, or because you're not fully sure it's a real chain - a name that reads like a plain description (e.g. a Hebrew name that literally translates to "the pancake house") can still be a specific real business with its own menu and calorie counts; when in doubt, search rather than guess. Only skip the search for genuinely generic home-cooked or unbranded food with no place name at all (e.g. "an apple", "white rice").`;
        // status "unknown" (חדש) - לפי בקשה מפורשת: אם ה-AI באמת לא מזהה את
        // הפריט/המקום ולא הצליח למצוא מידע רלוונטי גם אחרי חיפוש, שיגיד את
        // זה בפירוש במקום להמציא מספר. חשוב: זה נדיר ומכוון - לא תירוץ
        // לוותר בקלות. הצד שלנו עדיין נופל להערכה מקומית במקרה כזה (ר'
        // handling ב-app.js), רק עם הודעה כנה למשתמשת
        const unknownNote = `If, even after a web search when relevant, you genuinely cannot identify this food/place at all or have no reasonable basis for any calorie estimate (e.g. a completely unfamiliar name with no search results and no similar known food to reason from) - use status "unknown" instead of inventing a number. This should be rare: a vague or unfamiliar-sounding description is USUALLY still estimable (e.g. from ingredients, food type, or similar known dishes) and does not by itself justify "unknown" - reserve it for cases where you truly have nothing to go on.`;
        // הנחיה חדשה שלישית: כפיית "חשיבה בקול" - פירוק לרכיבים בטקסט חופשי
        // *לפני* קריאת הכלי (לא בתוך input הכלי עצמו) - נוסף אחרי שגם breadTermNote
        // וגם prepMethodNote לא הזיזו כמעט כלום בפועל למנה מרובת-רכיבים אמיתית
        // (356-367 קלוריות מה-AI מול 650-710 בגוגל, גם אחרי שני התיקונים
        // הקודמים). ההשערה: הערכה הוליסטית-אינטואיטיבית של מנה שלמה נוטה
        // להטיה-כלפי-מטה חזקה יותר מסכימת קלוריות מפורשת פריט-אחר-פריט -
        // לפי בקשה מפורשת "חייב לתקן"
        // עודכן: גם חלבון, לא רק קלוריות - לפי בקשה מפורשת ("להוסיף חלבון לכל
        // מאכל"). אותה חשיבה-בקול פר-פריט, עכשיו עם שני מספרים לכל פריט. הטקסט
        // הזה (לפני קריאת הכלי) מוחזר ללקוח כ"reasoning" ומוצג בכרטיס האישור/
        // דחייה החדש (ר' extractReasoningText למטה) - כדי שמשתמשת שרואה מספר
        // שנראה לא הגיוני תוכל לראות *למה* בלי לנחש
        const breakdownNote = `Before calling the tool, think step by step in plain text (not inside the tool call): list every distinct food item in the description separately (treating a slash-separated set of alternatives, per the note above, as ONE item, not several), and for each one write your best calorie estimate AND your best protein-in-grams estimate for the stated (or inferred, per the notes above) quantity. Then explicitly add together the numbers for these distinct items and state both sums. Only after that, call the tool with the summed calories as "calories" and the summed protein as "protein_grams" (use 0, not null, for items with negligible protein). Do not skip straight to a single holistic guess for the whole meal - a multi-item meal estimated item-by-item and then summed is measurably more accurate than one intuitive total, and this step is required even when it feels obvious.`;
        // הנחיה חדשה חמישית: "/" (סלאש) בין שני תיאורי-מזון הוא "או" (חלופה
        // לא-ודאית), לא "וגם" - לפי בקשה מפורשת אחרי שהתגלה בפועל:
        // "קופסאת טונה בשמן / חזה עוף 130 גרם" (המשתמשת אכלה אחד מהשניים,
        // לא בטוחה איזה, ורושמת את זה כ"או-או") חושב כשני פריטים נפרדים
        // ומצטרף אליהם יחד בסכום (כאילו אכלה את שניהם) במקום שיינתן ממוצע
        // בין שתי האפשרויות עבור אותו פריט יחיד. חייב להופיע בפרומפט *לפני*
        // breakdownNote כדי שהפירוק-לפריטים כבר יתייחס לחלופות-סלאש כפריט
        // אחד ולא כשניים
        const slashAlternativesNote = `A "/" (slash) placed between two or more food descriptions (not inside a quantity fraction like "2/3 cup" or "1/2") means the user is unsure exactly which of those options they ate and is logging it as an either/or - for example "a can of tuna in oil / chicken breast 130g" means they ate ONE of the two, not both. Treat everything on both sides of such a slash as alternative descriptions of the SAME single food item, not as separate items to add together. Estimate each alternative on its own, then use the AVERAGE of their calorie and protein values as your single result for that item - do NOT sum the alternatives as if the user ate all of them. This only applies to a slash used this way between distinct food descriptions; do not apply it to a slash that's just part of a quantity or fraction.`;
        // הנחיה חדשה רביעית: כשהתשובה עצמה מכילה מספר קלוריות מפורש (בין אם
        // זו תשובה לשאלת-הבהרה של ה-AI, ובעיקר בין אם זו תיקון-יזום של
        // המשתמשת אחרי "לא נראה לי נכון" - ר' rejectFoodEstimate ב-app.js) -
        // המספר הזה הוא עובדה מהמשתמשת (שיודעת מה היא באמת אוכלת/מדדה), לא
        // עוד רמז לשקלל מול ההערכה העצמאית של ה-AI. בלי ההנחיה הזו ה-AI עלול
        // "להתחשב" במספר שלה בלי ממש להישען עליו, ולתת עדיין הערכה עצמאית -
        // בדיוק ההפך ממטרת מנגנון האישור/דחייה כולו - לפי בקשה מפורשת
        const trustUserNumberNote = `If the user's answer states or implies a specific calorie count (for the whole item, or per unit/piece - e.g. "each one is about 16 calories" or "the whole plate is 400 calories"), treat that as ground truth from someone who actually knows what they're eating, not as one more data point to weigh against your own independent guess. Just do the arithmetic (e.g. multiply their per-unit number by the quantity already given) and use that as your calorie total for that item, instead of re-estimating it yourself.`;
        // נתון-רקע משלושה מאגרים אמיתיים - Open Food Facts (מוצרים ממותגים,
        // ר' lookupOpenFoodFacts למעלה), TZAMERET (מאגר משרד הבריאות, מנות
        // ישראליות/ביתיות) ו-USDA (מרכיבים גנריים באנגלית, ר'
        // lookupNutritionReference למעלה). ריק ("") כשלא נמצא כלום מאף אחד
        // מהשלושה, כדי שהטקסט הכללי לא ישתנה בכלל באותם מקרים - שם המשתנה
        // offDataNote נשאר כפי שהוא כדי לצמצם את השינוי בשאר הקובץ
        const referenceParts: string[] = [];
        if (offData) referenceParts.push(`packaged/branded products: ${offData}`);
        if (nutritionRef.tzameret) referenceParts.push(`Israeli national nutrition database (TZAMERET) entries: ${nutritionRef.tzameret}`);
        if (nutritionRef.usda) referenceParts.push(`USDA generic-ingredient entries: ${nutritionRef.usda}`);
        // אזהרה נוספת בתוך offDataNote: נבדק בפועל ש"חזה עוף" (בקשה גנרית,
        // בישול ביתי) נטתה להתאים למוצרי נקניק/פסטרמה/דלי ארוזים (למשל "חזה
        // פרוס בגריל, עוף העמק" - שם מותג אמיתי של נקניק) שהערכים שלהם נמוכים
        // משמעותית ממנת בשר ביתית טרייה (מים/ריפוד/עיבוד), כי הם עדיין
        // "מכילים את המילים הנכונות". גרם ל-109 קל'/22 גרם חלבון במקום כ-165/31
        // האמיתיים לחזה עוף מבושל ביתי רגיל - פער של יותר מ-50% על שני הצירים,
        // ר' בדיקה בפועל. ההנחיה הכללית "אם זה לא באמת מתאים, תתעלמי" כבר
        // הייתה שם אבל לא מספיק חזקה בפועל למקרה הזה - נוספה אזהרה קונקרטית
        const referenceProductMatchCaution = referenceParts.length
            ? " Be especially careful with deli/processed/cured/packaged meat or cheese products (e.g. sliced lunch meat, pastrami, branded pre-packaged items) - these often share the same generic name as a fresh home-cooked version of the same food (e.g. \"chicken breast\") but have meaningfully different calories/protein per gram due to added water, curing, or processing. A plain, unbranded home-cooking description (just an ingredient name and a weight/quantity, no brand or \"deli\"/\"sliced\"/\"packaged\" wording) almost always means the fresh, simply-cooked version - do not silently substitute a deli/processed reference entry's numbers for it just because the name matches; only use such an entry when the user's own description actually points to a packaged/deli/branded product."
            : "";
        // 🍎 2026-12-12 (her ask: "שיקח מקסימום מהמאגר הענק"): the database is the FIRST source for every item, not a hint.
        // Reported: "נס קפה, סוכרזית, בסיס מים ורבע כוס שיבולת שועל" came out 960 kcal. Powders / sweeteners / instant coffee
        // are per 100 g of powder - tiny amounts in a real drink - and one home coffee is rarely above 250 kcal
        const dbFirstNote = " Use this reference data as your PRIMARY source, item by item: for each item the user listed, pick the closest matching row and compute that item from its per-100g values times realistic grams/ml for the stated amount (1 cup ≈ 240 ml of a liquid). For drinks and cooked foods prefer ready/prepared rows (e.g. \"מוכן\", \"prepared\", \"cooked\", \"משקה\") over dry powder or raw rows, unless the user describes the powder/raw food itself. Use your own knowledge only for an item that has no plausible row, and in your step-by-step text name the row you used for each item.";
        const offDataNote = referenceParts.length
            ? `A nutrition database search for this description returned these real reference items with verified nutrition data - ${referenceParts.join("; also ")}. If one of these plausibly matches an item the user described (same food/product, similar name), prefer its exact kcal/protein/fat/carbs-per-100g figures over your own memory or estimate for that item - it's real reference data, more reliable than a guess. If none of them actually match what the user meant, ignore this and estimate normally.${dbFirstNote}${referenceProductMatchCaution}`
            : "";
        const drinkUnitsNote = "Powders, sweeteners and instant coffee are used in tiny amounts: 1 teaspoon of instant coffee is about 2 g (about 7 kcal), and one sweetener tablet, drop or packet (e.g. \"סוכרזית\", saccharin, sucralose, stevia) is 0-4 kcal in total - never apply a dry powder's per-100g value to a whole cup of the drink. A plant-based milk (oat, almond, soy) mixed into coffee is the drink version (about 40-60 kcal per 100 ml for oat), not the dry grain. A single home-made coffee or tea without syrup, whipped cream, ice cream or a pastry is almost always between 0 and 250 kcal - if your sum is far above that, re-check the units before answering.";
        const promptText = hasAnswer
            ? `The user described a food/meal: "${text}". You previously asked: "${clarificationQuestion}". Their answer: "${clarificationAnswer}". ${realismNote} ${breadTermNote} ${gambaTermNote} ${prepMethodNote} ${cookingDefaultNote} ${slashAlternativesNote} ${drinkUnitsNote} ${countryNote} ${searchNote} ${unknownNote} ${breakdownNote} ${offDataNote} ${trustUserNumberNote} Using all of this, give your best final total calorie estimate now. Respond in ${languageName} if the question needed a language, but the tool call itself just needs the number. End by calling the estimate_or_clarify tool with the result.`
            : `Estimate the total calories for this food/meal description, written by the user in ${languageName}: "${text}". ${realismNote} ${breadTermNote} ${gambaTermNote} ${prepMethodNote} ${cookingDefaultNote} ${slashAlternativesNote} ${drinkUnitsNote} ${countryNote} ${searchNote} ${unknownNote} ${breakdownNote} ${offDataNote} If the description is genuinely ambiguous about what was eaten or the quantity (not just imprecise - genuinely unclear), ask ONE short clarifying question in ${languageName} instead of guessing. Otherwise give your best total calorie estimate. End by calling the estimate_or_clarify tool with the result.`;

        const estimateTool = useEstimateOnlyTool ? ESTIMATE_ONLY_TOOL : ESTIMATE_OR_CLARIFY_TOOL;
        const messages: any[] = [{ role: "user", content: promptText }];
        let anthropicJson: any = null;
        // עד 3 סבבי "המשך" אם המודל נעצר עם pause_turn (מגבלת ברירת המחדל של
        // 10 סבבי כלי-שרת בקריאה אחת - עם max_uses:3 על החיפוש כמעט ולא
        // אמור לקרות, אבל זו הדרך התקנית להתמודד איתו אם כן)
        for (let attempt = 0; attempt < 4; attempt++) {
            const anthropicRes = await fetch("https://api.anthropic.com/v1/messages", {
                method: "POST",
                headers: {
                    "x-api-key": ANTHROPIC_API_KEY,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                body: JSON.stringify({
                    model: FOOD_TEXT_MODEL,
                    // הועלה מ-1500 ל-3000: מאז breakdownNote (חשיבה-בקול לפני קריאת
                    // הכלי) התגלו בפועל שגיאות 502 "no_extraction" לסירוגין - כנראה
                    // stop_reason:"max_tokens" חתך את התשובה באמצע החשיבה-הכתובה,
                    // לפני שהמודל הספיק בכלל להגיע לקריאת הכלי עצמה
                    max_tokens: 3000,
                    messages,
                    tools: [WEB_SEARCH_TOOL, estimateTool],
                    // לא ניתן לכפות tool_choice על "estimate_or_clarify" בלבד כאן
                    // כי אז המודל לא יוכל להשתמש ב-web_search קודם - ההנחיה
                    // ל"תמיד לסיים בקריאה לכלי" נמצאת בפרומפט ובתיאור הכלי עצמו
                }),
            });

            if (!anthropicRes.ok) await noteAiProviderError(supabase, "estimate-food-text", anthropicRes.clone());
            if (!anthropicRes.ok) {
                const errText = await anthropicRes.text();
                return jsonResponse({ error: "ai_provider_error", detail: errText }, 502);
            }

            anthropicJson = await anthropicRes.json();
            if (anthropicJson.stop_reason !== "pause_turn") break;
            messages.push({ role: "assistant", content: anthropicJson.content });
        }

        const toolUseBlock = (anthropicJson?.content || []).find((b: any) => b.type === "tool_use" && b.name === "estimate_or_clarify");
        // stop_reason מצורף לאבחון עתידי (למשל "max_tokens" = נחתך באמצע לפני
        // שהגיע לקריאת הכלי) - לא נועד להיות מוצג למשתמשת, רק ל-Network tab
        if (!toolUseBlock) return jsonResponse({ error: "no_extraction", stop_reason: anthropicJson?.stop_reason }, 502);
        const result = toolUseBlock.input || {};
        // חילוץ טקסט-החשיבה החופשי (breakdownNote) שקדם לקריאת הכלי - מוחזר
        // ללקוח ומוצג בכרטיס האישור/דחייה, כדי שמספר שנראה לא הגיוני יהיה
        // אפשר לבדוק *למה* בלי לנחש (ר' ההערה ליד breakdownNote למעלה)
        const reasoning = (anthropicJson?.content || [])
            .filter((b: any) => b.type === "text" && b.text)
            .map((b: any) => b.text.trim())
            .join("\n\n")
            .trim() || null;

        // נספרת פעולה אחת לכל אוכל שנרשם: כל קריאה שמחזירה הערכה או "לא יודע" (גם שיחת
        // ההמשך אחרי שאלת הבהרה), ולא קריאה שמחזירה רק שאלת הבהרה. פרימיום - מהמאגר
        // החודשי של האוכל, ואז מהפעולות הרגילות ומהחבילות (aiSpend); חינמית שעדיין
        // בתוך 5 הניסיונות - המונה-לכל-החיים
        const isClarify = result.status === "clarify" && !!result.question;
        if (!isClarify) {
            if (gate.freeTry) {
                await supabase.from("user_ai_usage").upsert(
                    { user_id: userId, username: userData.user.email, food_text_lifetime_used: foodTextLifetimeUsed + 1 },
                    { onConflict: "user_id" },
                );
            } else {
                await aiSpend(supabase, userId, plan, "food");
            }
        }

        if (result.status === "clarify" && result.question) {
            return jsonResponse({ ok: true, status: "clarify", question: result.question });
        }
        if (typeof result.calories === "number") {
            const calories = Math.round(result.calories);
            const proteinGrams = typeof result.protein_grams === "number" ? Math.round(result.protein_grams * 10) / 10 : null;
            // חוזר לכתיבה מיידית למטמון (כמו לפני כרטיס האישור/דחייה, שהוסר
            // לפי בקשה מפורשת - "זה אמור להביא תוצאה וזהו") - שומרים רק
            // תוצאות מהקריאה הראשונה הרגילה (לא קריאת-הבהרה, שתלוית-תשובה
            // ולא ניתנת למטמון לפי הטקסט המקורי בלבד). upsert כדי לרענן גם
            // תיאור שכבר קיים אך פג-תוקף. reasoning לא נשמר במטמון בכוונה -
            // זו קריאה חדשה לגמרי בכל פעם
            if (!hasAnswer) {
                const cacheKey = `${CACHE_KEY_VERSION}${language}|${country}|${normalizeCacheText(String(text))}`;
                await supabase.from("food_text_cache").upsert(
                    { cache_key: cacheKey, calories, protein_grams: proteinGrams, created_at: new Date().toISOString() },
                    { onConflict: "cache_key" },
                );
            }
            return jsonResponse({ ok: true, status: "estimate", calories, protein_grams: proteinGrams, reasoning });
        }
        // status "unknown" - ר' unknownNote למעלה. הצד שלנו (app.js) עדיין
        // נופל להערכה מקומית במקרה כזה, רק עם הודעה כנה שהמערכת לא הייתה
        // בטוחה - לא משאיר את המשתמשת בלי לרשום כלום
        if (result.status === "unknown") {
            return jsonResponse({ ok: true, status: "unknown" });
        }
        return jsonResponse({ error: "no_extraction" }, 502);
    } catch (err) {
        await noteAiCrash(supabase, "estimate-food-text", err);
        return jsonResponse({ error: "server_error", detail: redactKey(String(err)) }, 500);
    }
});
