// Supabase Edge Function: parse-routine-request
//
// "השגרה שלי" → ✨ שגרה חדשה עם AI (לפי בקשה מפורשת, 2026-10-09: "בהגדרות לו"ז של AI, והוא מוסיף
// ערכה חדשה לפי בקשתך - שהמשתמש לא יצטרך להוסיף באופן ידני"). מקבל תיאור חופשי של שגרה, בכל שפה,
// ומחזיר טאב אחד או יותר: שם קצר, ימים (0 = ראשון) ופריטים בין 05:00 ל-23:59, בשעה המדויקת שנכתבה
// (לפי בקשה מפורשת, 2026-10-10: "אם רושמים שעה מסויימת שירשום את השעה ולא שעה עגולה" - 16:10 נשאר 16:10).
// כל פריט חוזר עם time ("HH:MM") וגם hour (השעה העגולה - לגרסאות ישנות של האפליקציה שעוד פתוחות).
// משמש גם את "ימי חופש → לספר ל-AI" (שם הימים כבר נבחרו).
//
// 5 שימושים חינם לכל החיים - מונה משלה (user_ai_usage.routine_ai_lifetime_used, מאז 2026-12-05: "לכל דבר יהיה 5
// ניסיונות"), ו-60 בחודש לפרימיום יחד עם שאר ה-AI של התכנון. פריסה: supabase functions deploy parse-routine-request

import { createClient } from "npm:@supabase/supabase-js@2";
import { aiRateOk } from "../_shared/rate-limit.ts";
import { anthropicKey, noteAiCrash, noteAiProviderError, redactKey } from "../_shared/ai-alert.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANTHROPIC_API_KEY = anthropicKey();
// כמו בשאר ה-Edge Functions של האפליקציה
const ANTHROPIC_MODEL = Deno.env.get("ANTHROPIC_MODEL") || "claude-sonnet-5";

const PREMIUM_SCHEDULE_AI_MONTHLY_LIMIT = 60;
const SCHEDULE_AI_FREE_LIFETIME_LIMIT = 5;
const MAX_TEXT = 2000;
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// עוקף בדיקת פרימיום למפתחת בלבד - זהה לרשימה בצד הלקוח ובשאר ה-Edge Functions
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

// block: שם הבלוק כשהמשתמש/ת כתבו את הדברים תחת כותרת ("בוקר: ...") - כמה דברים ביחד עם וי אחד בפוקוס (2026-11-18)
// time: null = פריט בלי שעה (לפי בקשה מפורשת, 2026-11-25: "הוספתי משהו ללא שעה והוא פשוט לא הוסיף את זה לשגרה")
type Item = { time: string | null; hour: number | null; title: string; block?: string };

// "16:10" / "8:05" / "16" → "16:10" / "08:05" / "16:00"; מחוץ ל-05:00–23:59 → null
function cleanTime(it: any): string | null {
    const m = String(it?.time ?? "").trim().match(/^(\d{1,2})(?::(\d{2}))?$/);
    let h: number, min: number;
    if (m) { h = Number(m[1]); min = Number(m[2] || 0); }
    else { h = Math.round(Number(it?.hour)); min = 0; }
    if (!Number.isInteger(h) || !Number.isInteger(min) || h < 5 || h > 23 || min < 0 || min > 59) return null;
    return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

// מה שחוזר מהמודל עובר ניקוי: ימים 0–6 בלי כפילויות, פריט אחד לכל שעה מדויקת (05:00–23:59), כותרות קצרות
function cleanTabs(raw: any[], forcedDays: number[] | null) {
    const tabs: { name: string; weekdays: number[]; items: Item[] }[] = [];
    for (const tab of (Array.isArray(raw) ? raw : []).slice(0, 7)) {
        const name = String(tab?.name || "").trim().slice(0, 40);
        const weekdays = forcedDays ?? [...new Set((Array.isArray(tab?.weekdays) ? tab.weekdays : [])
            .map((d: unknown) => Number(d)).filter((d: number) => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b);
        const seen = new Set<string>();
        const items: Item[] = [];
        for (const it of Array.isArray(tab?.items) ? tab.items : []) {
            const title = String(it?.title || "").trim().slice(0, 80);
            if (!title) continue;
            const block = String(it?.block || "").trim().slice(0, 40);
            // בלי שעה בכלל (time ריק) - נשאר, בלי שעה; שעה לא תקינה או בין חצות ל-05:00 - יוצאת כמו קודם
            const noTime = String(it?.time ?? "").trim() === "" && (it?.hour === undefined || it?.hour === null || it?.hour === "");
            if (noTime) {
                const key = "notime|" + title.toLowerCase();
                if (seen.has(key)) continue;
                seen.add(key);
                items.push({ time: null, hour: null, title, ...(block ? { block } : {}) });
                continue;
            }
            const time = cleanTime(it);
            if (!time || seen.has(time)) continue;
            seen.add(time);
            items.push({ time, hour: Number(time.slice(0, 2)) + (Number(time.slice(3)) >= 30 && Number(time.slice(0, 2)) < 23 ? 1 : 0), title, ...(block ? { block } : {}) });
        }
        items.sort((a, b) => (a.time || "").localeCompare(b.time || ""));
        if (items.length) tabs.push({ name, weekdays, items });
        if (forcedDays) break;
    }
    return tabs;
}

// --- 🗓️ "שאלות לפני הבנייה" (בקשה מפורשת 2026-12-01, סעיף 8 - הבחירה שלה 1 + 2 + 4 + 7): איך רוצים שהשבוע ייראה, המטרות,
// והצעדים. כאן המודל *מציע* צעדים קטנים וברורים לכל מטרה - מה, כמה, באילו ימים ובאיזו שעה - והאפליקציה מראה אותם
// לבחירה ובתצוגת שבוע לפני שמירה. goal = מספר המטרה ברשימה (1…), 0 = בשביל איך שהשבוע מרגיש (מנוחה, משפחה...) ---
type Step = { goal: number; title: string; time: string | null; days: number[] };
type PlanCtx = { userId: string; email: string; isPremium: boolean; monthKey: string; monthUsed: number; lifetimeUsed: number };
const cleanList = (v: unknown, max: number, len: number) => (Array.isArray(v) ? v : []).map((s) => String(s ?? "").trim().slice(0, len)).filter(Boolean).slice(0, max);

async function handlePlan(body: any, ctx: PlanCtx) {
    const lang = String(body?.lang || "").slice(0, 5);
    const feel = cleanList(body?.week, 8, 60);
    const goals = cleanList(body?.goals, 6, 100);
    const busy = cleanList(body?.busy, 40, 60);
    const note = String(body?.note || "").trim().slice(0, 500);
    const allowed = Array.isArray(body?.weekdays) && body.weekdays.length
        ? [...new Set(body.weekdays.map((d: unknown) => Number(d)).filter((d: number) => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a: number, b: number) => a - b)
        : [0, 1, 2, 3, 4, 5, 6];
    if (!goals.length && !feel.length && !note) return jsonResponse({ error: "missing_text" }, 400);

    const anthropicRes = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-api-key": ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({
            model: ANTHROPIC_MODEL,
            max_tokens: 1500,
            messages: [{
                role: "user",
                content:
                    "Help a person plan their week in a daily-planner app. Write every title in the person's language" +
                    (lang ? ` (the app language is "${lang}")` : "") + ", short, with no emoji. Address no one - just name the step.\n\n" +
                    `How they want this week to feel: ${feel.length ? feel.join("; ") : "-"}\n` +
                    `Their goals:\n${goals.length ? goals.map((g, i) => `${i + 1}) ${g}`).join("\n") : "-"}\n` +
                    (note ? `Something they added: ${note}\n` : "") +
                    (busy.length ? `Already in their routine (do not put a step at these exact times): ${busy.join("; ")}\n` : "") +
                    `The routine covers these days: ${allowed.map((d) => DAY_NAMES[d]).join(", ")} (0 = Sunday ... 6 = Saturday).\n\n` +
                    "For each goal, suggest 2-3 small, concrete, realistic steps for this week: exactly what to do, with the amount " +
                    "or minutes when it helps (\"Easy 20-minute run\", \"10 minutes of Spanish on the app\"), on which days (numbers, only " +
                    "from the routine's days) and at what time (\"HH:MM\", 24-hour, 06:00-22:30, at a natural time of day for that " +
                    "activity; \"\" only for something with no natural time). Keep it kind and doable: a calm week means fewer and shorter " +
                    "steps; never more than 12 steps in total; never two steps at the same time on the same day. If the way they want the " +
                    "week to feel asks for something no goal covers (rest, family, time for themselves, sleep), you may add up to 2 steps " +
                    "for it with goal = 0. Steps for a goal use that goal's number.",
            }],
            tools: [{
                name: "suggest_steps",
                description: "Suggest small weekly steps for the person's goals.",
                input_schema: {
                    type: "object",
                    properties: {
                        steps: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    goal: { type: "integer", minimum: 0, maximum: 6, description: "The goal's number (1...), or 0 for the week's feel" },
                                    title: { type: "string" },
                                    time: { type: "string", description: "HH:MM 24-hour, or empty" },
                                    days: { type: "array", items: { type: "integer", minimum: 0, maximum: 6 } },
                                },
                                required: ["goal", "title", "time", "days"],
                            },
                        },
                    },
                    required: ["steps"],
                },
            }],
            tool_choice: { type: "tool", name: "suggest_steps" },
        }),
    });
    if (!anthropicRes.ok) await noteAiProviderError(supabase, "parse-routine-request", anthropicRes.clone());
    if (!anthropicRes.ok) return jsonResponse({ error: "ai_provider_error", detail: await anthropicRes.text() }, 502);
    const anthropicJson = await anthropicRes.json();
    const toolUse = (anthropicJson.content || []).find((b: any) => b.type === "tool_use");
    if (!toolUse) return jsonResponse({ error: "no_extraction" }, 502);

    await supabase.from("user_ai_usage").upsert(
        ctx.isPremium
            ? { user_id: ctx.userId, username: ctx.email, premium_schedule_ai_month_key: ctx.monthKey, premium_schedule_ai_month_used: ctx.monthUsed + 1 }
            : { user_id: ctx.userId, username: ctx.email, routine_ai_lifetime_used: ctx.lifetimeUsed + 1 },
        { onConflict: "user_id" },
    );

    const steps: Step[] = [];
    const slots = new Set<string>();
    for (const s of (Array.isArray(toolUse.input?.steps) ? toolUse.input.steps : []).slice(0, 14)) {
        const title = String(s?.title || "").trim().slice(0, 60);
        if (!title) continue;
        const goal = Number.isInteger(Number(s?.goal)) && Number(s.goal) >= 0 && Number(s.goal) <= goals.length ? Number(s.goal) : 0;
        const time = String(s?.time ?? "").trim() ? cleanTime(s) : null;
        let days = [...new Set((Array.isArray(s?.days) ? s.days : []).map((d: unknown) => Number(d)).filter((d: number) => allowed.includes(d)))].sort((a, b) => a - b) as number[];
        if (!days.length) days = allowed.slice(0, 1);
        if (time) days = days.filter((d) => !slots.has(`${d}|${time}`));
        if (!days.length) continue;
        if (time) days.forEach((d) => slots.add(`${d}|${time}`));
        steps.push({ goal, title, time, days });
        if (steps.length >= 12) break;
    }
    if (!steps.length) return jsonResponse({ error: "no_items" }, 422);
    return jsonResponse({ ok: true, steps });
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
        if (!(await aiRateOk(supabase, userId, "parse-routine-request"))) return jsonResponse({ error: "rate_limited" }, 429);
        const userEmail = (userData.user.email || "").toLowerCase();

        const { data: premiumRow } = await supabase.from("user_premium").select("is_premium, new_me_purchased").eq("user_id", userId).maybeSingle();
        // New Me includes Premium (her decision 2026-10-13: "buying New Me unlocks Premium")
        const isPremium = DEV_SUPERUSER_EMAILS.includes(userEmail) || !!premiumRow?.is_premium || !!premiumRow?.new_me_purchased;

        const { data: usageRow } = await supabase.from("user_ai_usage").select("*").eq("user_id", userId).maybeSingle();
        const lifetimeUsed = usageRow?.routine_ai_lifetime_used || 0;
        if (!isPremium && lifetimeUsed >= SCHEDULE_AI_FREE_LIFETIME_LIMIT) {
            return jsonResponse({ error: "limit_reached", scope: "free_lifetime", used: lifetimeUsed, limit: SCHEDULE_AI_FREE_LIFETIME_LIMIT }, 402);
        }
        const monthKey = currentMonthKey();
        const monthUsed = usageRow?.premium_schedule_ai_month_key === monthKey ? (usageRow?.premium_schedule_ai_month_used || 0) : 0;
        if (isPremium && monthUsed >= PREMIUM_SCHEDULE_AI_MONTHLY_LIMIT) {
            return jsonResponse({ error: "limit_reached", scope: "premium_monthly", used: monthUsed, limit: PREMIUM_SCHEDULE_AI_MONTHLY_LIMIT }, 402);
        }

        const body = await req.json();
        if (body?.mode === "plan") {
            return await handlePlan(body, { userId, email: userData.user.email || "", isPremium, monthKey, monthUsed, lifetimeUsed });
        }
        const text = String(body?.text || "").trim().slice(0, MAX_TEXT);
        if (!text) return jsonResponse({ error: "missing_text" }, 400);
        const lang = String(body?.lang || "").slice(0, 5);
        const forcedDays = Array.isArray(body?.weekdays) && body.weekdays.length
            ? [...new Set(body.weekdays.map((d: unknown) => Number(d)).filter((d: number) => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a: number, b: number) => a - b)
            : null;

        const daysLine = forcedDays
            ? `The user already chose the days for this routine: ${forcedDays.map((d) => DAY_NAMES[d]).join(", ")}. Return exactly ONE tab, and use these days for it.`
            : "If the text says which days a routine is for, set weekdays to those days. In Hebrew or Arabic, work days are usually Sunday–Thursday and the weekend Friday–Saturday; otherwise Monday–Friday and Saturday–Sunday. If no days are mentioned at all, return an empty weekdays list. If the text clearly describes different routines for different days (e.g. work days and the weekend), return one tab per routine, each with its own days.";

        const anthropicRes = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: {
                "x-api-key": ANTHROPIC_API_KEY,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            body: JSON.stringify({
                model: ANTHROPIC_MODEL,
                max_tokens: 2000,
                messages: [{
                    role: "user",
                    content:
                        "The user describes a routine (a typical day) in their own words, in any language. Turn it into routine tabs " +
                        "for a daily planner (05:00 to 23:59).\n\n" +
                        "- Give each tab a short name (2–4 words) in the user's language, with no emoji" +
                        (lang ? ` (the app language is "${lang}")` : "") + ".\n" +
                        "- " + daysLine + " Days are numbers: 0 = Sunday, 1 = Monday … 6 = Saturday.\n" +
                        "- items: one item per activity, with its time as \"HH:MM\" on a 24-hour clock. Keep the EXACT time the user " +
                        "wrote - never round it: \"16:10\" stays \"16:10\", \"17:30\" stays \"17:30\", \"wake up at 8\" is \"08:00\". " +
                        "Times like \"at 4\" or \"at 7\" without am/pm are read the way people mean them in a daily routine. " +
                        "If two activities have the same time, combine them into one short title (\"Shower + breakfast\") instead " +
                        "of dropping one. Leave out anything between midnight and 05:00. An activity the user wrote WITHOUT any time " +
                        "(\"drink water\", \"read 10 pages\") is kept with time \"\" (empty) - never invent a time for it and never drop it.\n" +
                        "- An activity that spans a range (\"work 9–17\") goes at its start time; keep the end in the title only when " +
                        "it helps (\"Work until 17:00\").\n" +
                        "- Titles are short and keep the user's own language and wording. Never invent activities that weren't " +
                        "mentioned, and never add reminders or notes as separate items.\n" +
                        "- block: when the user writes several activities under a heading (\"Morning: wake up 7, shower 7:10, journal 7:15\", " +
                        "\"Evening routine - ...\"), give each of those items block = that heading, short, in the user's language, with no emoji " +
                        "(\"Morning\"). The heading itself is not an item. Items not written under a heading get no block. Never invent " +
                        "blocks the user didn't write.\n\n" +
                        "Text: " + text,
                }],
                tools: [{
                    name: "create_routine",
                    description: "Create routine tabs (name, days, items at the exact times written) from the user's description.",
                    input_schema: {
                        type: "object",
                        properties: {
                            tabs: {
                                type: "array",
                                items: {
                                    type: "object",
                                    properties: {
                                        name: { type: "string" },
                                        weekdays: { type: "array", items: { type: "integer", minimum: 0, maximum: 6 } },
                                        items: {
                                            type: "array",
                                            items: {
                                                type: "object",
                                                properties: {
                                                    time: { type: "string", description: "HH:MM, 24-hour clock, exactly as the user wrote it; an empty string when the user gave no time" },
                                                    title: { type: "string" },
                                                    block: { type: "string", description: "The heading the user wrote this item under (e.g. \"Morning\"), or empty" },
                                                },
                                                required: ["time", "title"],
                                            },
                                        },
                                    },
                                    required: ["name", "weekdays", "items"],
                                },
                            },
                        },
                        required: ["tabs"],
                    },
                }],
                tool_choice: { type: "tool", name: "create_routine" },
            }),
        });

        if (!anthropicRes.ok) await noteAiProviderError(supabase, "parse-routine-request", anthropicRes.clone());
        if (!anthropicRes.ok) return jsonResponse({ error: "ai_provider_error", detail: await anthropicRes.text() }, 502);
        const anthropicJson = await anthropicRes.json();
        const toolUse = (anthropicJson.content || []).find((b: any) => b.type === "tool_use");
        if (!toolUse) return jsonResponse({ error: "no_extraction" }, 502);

        await supabase.from("user_ai_usage").upsert(
            isPremium
                ? { user_id: userId, username: userData.user.email, premium_schedule_ai_month_key: monthKey, premium_schedule_ai_month_used: monthUsed + 1 }
                : { user_id: userId, username: userData.user.email, routine_ai_lifetime_used: lifetimeUsed + 1 },
            { onConflict: "user_id" },
        );

        const tabs = cleanTabs(toolUse.input?.tabs, forcedDays);
        if (!tabs.length) return jsonResponse({ error: "no_items" }, 422);
        return jsonResponse({ ok: true, tabs });
    } catch (err) {
        await noteAiCrash(supabase, "parse-routine-request", err);
        return jsonResponse({ error: "server_error", detail: redactKey(String(err)) }, 500);
    }
});
