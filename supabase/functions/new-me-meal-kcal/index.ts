// Supabase Edge Function: new-me-meal-kcal
//
// Estimates calories and protein for ONE meal the user typed in New Me's swap sheet
// ("✨ Write what you'd like": "omelette with 2 eggs, salad and a slice of bread"),
// so the meal can replace a planned one - today only or permanently. Returns
// {kcal, protein_g, name, description}; the app shows it for confirmation first.
//
// Access: New Me buyers (user_premium.new_me_purchased) or the dev superuser -
// New Me is sold separately from Premium, so this does NOT require is_premium.
// Usage (since 2026-12-08, _shared/ai-allowance.ts): one unit of the monthly food
// pool (600 on NOT10 Nourish+), then the regular AI actions, then purchased packs.
//
// Deploy: supabase functions deploy new-me-meal-kcal

import { createClient } from "npm:@supabase/supabase-js@2";
import { aiRateOk } from "../_shared/rate-limit.ts";
import { aiGate, aiPlanFor, aiSpend } from "../_shared/ai-allowance.ts";
import { anthropicKey, noteAiCrash, noteAiProviderError, redactKey } from "../_shared/ai-alert.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANTHROPIC_API_KEY = anthropicKey();
const ANTHROPIC_MODEL = Deno.env.get("ANTHROPIC_MODEL") || "claude-sonnet-5";
// הערכת ארוחה רגילה (החלפת ארוחה) - מודל קבוע, בכוונה בלי ANTHROPIC_MODEL: Haiku 5.5 עבר
// ב-2026-12-08 בדיקה מול המודל הקודם (עם הכלי הכפוי, כמו כאן). מצב fit (בניית ארוחה
// משלי לפי תקציב) לא נבדק על Haiku ולכן נשאר על ANTHROPIC_MODEL
const MEAL_ESTIMATE_MODEL = "claude-haiku-5-5";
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
        const jwt = (req.headers.get("Authorization") || "").replace("Bearer ", "");
        const { data: userData, error: userError } = await supabase.auth.getUser(jwt);
        if (userError || !userData?.user) return jsonResponse({ error: "unauthorized" }, 401);
        const userId = userData.user.id;
        // הגבלת קצב נגד שימוש לרעה (מעבר למכסה החודשית) - ר' _shared/rate-limit.ts
        if (!(await aiRateOk(supabase, userId, "new-me-meal-kcal", 20))) return jsonResponse({ error: "rate_limited" }, 429);
        const userEmail = (userData.user.email || "").toLowerCase();

        const isDev = DEV_SUPERUSER_EMAILS.includes(userEmail);
        const { data: premiumRow } = await supabase.from("user_premium").select("new_me_purchased").eq("user_id", userId).maybeSingle();
        if (!isDev && !premiumRow?.new_me_purchased) {
            return jsonResponse({ error: "not_purchased" }, 403);
        }

        // 🤖 מאגר האוכל החודשי (2026-12-08) - בלי ניסיונות חינם כאן, זה חלק מ-Nourish+
        const plan = await aiPlanFor(supabase, userId, isDev);
        const gate = await aiGate(supabase, userId, plan, "food", 0, 0);
        if (!gate.ok) return jsonResponse(gate.body, 402);

        const body = await req.json().catch(() => ({}));
        const meal = String(body?.meal || "").trim().slice(0, 300);
        const language = String(body?.language || "en").slice(0, 5);
        const budget = Math.max(0, Math.min(3000, Math.round(Number(body?.budget) || 0)));
        // fit (ארוחה משלי בבניית התפריט, 2026-11-24): לשמור את המאכלים שנכתבו ולהתאים את הכמויות לתקציב של הארוחה
        const fit = body?.fit === true && budget >= 60;
        if (meal.length < 2) return jsonResponse({ error: "missing_meal" }, 400);
        const intro = fit
            ? `A user of a diet app is building their OWN meal for one meal of the day, with a budget of about ${budget} kcal: "${meal}" (UI language: ${language}). ` +
              "Keep exactly the foods they wrote - do not add or remove foods. " +
              // 2026-11-25 (her report: "3 בורקסים כל בורקס 60 קלוריות" came back as 8 burekas): what the user wrote is kept as written
              "If they gave an amount for a food (\"3 burekas\", \"2 slices\", \"150 g\", \"a cup\"), KEEP THAT AMOUNT EXACTLY - never multiply or shrink it. " +
              "If they gave the calories of a food (\"each one 60 kcal\"), use those calories. " +
              `Only for foods written WITHOUT an amount, choose a sensible everyday portion so the whole meal comes as close as reasonable to ${budget} kcal - ` +
              "never an odd or unhealthy portion (like 8 pastries, a whole cake or half a kilo of pasta). " +
              `If the amounts they wrote make the meal much smaller or bigger than ${budget} kcal, keep them anyway and report the real total - ` +
              "the app balances the other meals of the day. "
            : `A user of a diet app wants to eat this meal instead of a planned one: "${meal}" (UI language: ${language}). ` +
              "Estimate the calories and protein of exactly what is described. Use the amounts written; where no amount is given, " +
              "assume one typical home portion for a person on a weight-loss plan (not a restaurant portion). ";

        const anthropicRes = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: {
                "x-api-key": ANTHROPIC_API_KEY,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            body: JSON.stringify({
                model: fit ? ANTHROPIC_MODEL : MEAL_ESTIMATE_MODEL,
                max_tokens: fit ? 600 : 400,
                messages: [{
                    role: "user",
                    content:
                        intro +
                        // לא מטוגן כברירת מחדל - לפי בקשה מפורשת (ר' cookingDefaultNote ב-estimate-food-text)
                        "Unless the text itself says fried, deep-fried, breaded or battered (e.g. \"מטוגן\", \"שניצל\", \"בציפוי\", \"fried\", \"schnitzel\"), " +
                        "assume it was NOT fried: oven-baked, grilled, boiled or cooked in a pan with almost no oil. \"In a pan\" (\"במחבת\") alone means a non-stick pan " +
                        "with at most a light spray or half a teaspoon of oil, not frying. A cooking-method word never changes the portion size: one slice of chicken " +
                        "or turkey breast is about 30 g cooked, so 3 slices baked or in a pan are about 90-100 g of plain cooked breast (roughly 150-170 kcal). " +
                        (!fit && budget > 0 ? `For context only, the meal it replaces is about ${budget} kcal - do NOT change your estimate to match it. ` : "") +
                        "Also return a short clean display name for the meal in the SAME language the user wrote in (fix typos, max ~6 words), " +
                        (fit
                            ? "and a one-line list of EVERY component with its exact portion (grams, slices, spoons, cups), in the same language, and the kcal and protein of the meal with those portions. "
                            : "and a one-line list of its components with the portions you assumed, in the same language. ") +
                        "Answer with the estimate_meal tool only.",
                }],
                tools: [{
                    name: "estimate_meal",
                    description: "Calories and protein for the described meal.",
                    input_schema: {
                        type: "object",
                        properties: {
                            kcal: { type: "integer", description: "Calories for the whole described meal" },
                            protein_g: { type: "number", description: "Protein grams for the whole described meal" },
                            name: { type: "string", description: "Short display name in the user's language" },
                            description: { type: "string", description: "One line: components with the assumed portions, in the user's language" },
                        },
                        required: ["kcal", "protein_g", "name", "description"],
                    },
                }],
                tool_choice: { type: "tool", name: "estimate_meal" },
            }),
        });
        if (!anthropicRes.ok) await noteAiProviderError(supabase, "new-me-meal-kcal", anthropicRes.clone());
        if (!anthropicRes.ok) return jsonResponse({ error: "ai_provider_error", detail: await anthropicRes.text() }, 502);
        const anthropicJson = await anthropicRes.json();
        const tool = (anthropicJson.content || []).find((b: any) => b.type === "tool_use");
        if (!tool) return jsonResponse({ error: "no_estimate" }, 502);

        const kcal = Math.max(0, Math.min(3000, Math.round(Number(tool.input?.kcal) || 0)));
        const protein = Math.max(0, Math.min(300, Math.round((Number(tool.input?.protein_g) || 0) * 10) / 10));
        const name = String(tool.input?.name || meal).trim().slice(0, 80) || meal.slice(0, 80);
        const description = String(tool.input?.description || "").trim().slice(0, 400);

        await aiSpend(supabase, userId, plan, "food");
        return jsonResponse({ ok: true, kcal, protein_g: protein, name, description });
    } catch (err) {
        await noteAiCrash(supabase, "new-me-meal-kcal", err);
        return jsonResponse({ error: "server_error", detail: redactKey(String(err)) }, 500);
    }
});
