// Supabase Edge Function: split-task-ai
//
// Premium-only feature ("Smart Split" / "פריסה חכמה"): accepts a free-text task
// description, a due date, and the user's answer to "which days are you more free
// until then?", and uses a real AI model to break the task into daily chunks spread
// across the days between today and the due date (the due date itself is excluded -
// the last chunk always lands on the day before it's due). The frontend inserts the
// returned chunks straight into calendar_events as ordinary one-time events, editable/
// deletable through the same UI as any other calendar entry.
//
// Unlike parse-schedule-request, this only ever makes ONE AI call per split (the
// client collects the task text AND the free-days answer from the user BEFORE calling
// this function at all - there's no server-side clarification round-trip).
//
// Usage limit: one action of the monthly AI allowance shared by every AI tool (since
// 2026-12-08, _shared/ai-allowance.ts); free accounts have 5 free tries
// (smart_split_lifetime_used).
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

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// עוקף בדיקת פרימיום למפתחת בלבד - חייב להיות זהה לרשימה בצד הלקוח (app.js) וגם
// בכל שאר ה-Edge Functions, כי בדיקת לקוח בלבד ניתנת לעקיפה
const DEV_SUPERUSER_EMAILS = ["zabarieden111@gmail.com"];

function jsonResponse(body: unknown, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json", ...CORS_HEADERS },
    });
}

// הימים הפנויים לפיצול: מתחילים ממחר (לא מהיום עצמו - היום משמש להגדרת
// המשימה, לא לביצוע שלה) ומסתיימים יום *לפני* תאריך היעד (תאריך היעד עצמו
// אף פעם לא מקבל חלק - המשימה אמורה להיות גמורה עד אליו). אם הטווח הזה ריק
// (תאריך היעד הוא כבר מחר), נופלים חזרה למחר כיום היחיד הזמין - אין ברירה
// אחרת שעדיין לפני מועד היעד
function computeCandidateDates(todayStr: string, dueDateStr: string): string[] {
    const dates: string[] = [];
    const cursor = new Date(`${todayStr}T00:00:00`);
    cursor.setDate(cursor.getDate() + 1);
    const due = new Date(`${dueDateStr}T00:00:00`);
    while (cursor < due) {
        dates.push(cursor.toISOString().slice(0, 10));
        cursor.setDate(cursor.getDate() + 1);
    }
    if (!dates.length) {
        const tomorrow = new Date(`${todayStr}T00:00:00`);
        tomorrow.setDate(tomorrow.getDate() + 1);
        dates.push(tomorrow.toISOString().slice(0, 10));
    }
    return dates;
}

// ה-AI לא אמין בחישוב "איזה יום בשבוע זה תאריך X" בעצמו (בדיוק מה שגרם ל-
// "לא ביום שישי" להתעלם בפועל - המודל קיבל רק תאריכים גולמיים בלי שם יום,
// וניחש לא נכון איזה מהם שישי) - מחשבים כאן בקוד דטרמיניסטי ומצרפים לכל
// תאריך את שם היום שלו במפורש בפרומפט, כדי שהתאמת "לא ביום X" תהיה ודאית
function formatCandidateDatesWithWeekday(dates: string[]): string {
    return dates
        .map((d) => `${d} (${DAY_NAMES[new Date(`${d}T00:00:00`).getDay()]})`)
        .join(", ");
}

Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS_HEADERS });
    if (req.method !== "POST") return jsonResponse({ error: "method_not_allowed" }, 405);

    try {
        const authHeader = req.headers.get("Authorization") || "";
        const jwt = authHeader.replace("Bearer ", "");
        const { data: userData, error: userError } = await supabase.auth.getUser(jwt);
        if (userError || !userData?.user) return jsonResponse({ error: "unauthorized" }, 401);
        const userId = userData.user.id;
        // הגבלת קצב נגד שימוש לרעה (מעבר למכסה החודשית) - ר' _shared/rate-limit.ts
        if (!(await aiRateOk(supabase, userId, "split-task-ai"))) return jsonResponse({ error: "rate_limited" }, 429);
        const userEmail = (userData.user.email || "").toLowerCase();

        // 🤖 המכסה החודשית המשותפת (2026-12-08, ר' _shared/ai-allowance.ts). New Me / Nourish+ כולל פרימיום.
        // בלי פרימיום: 5 שימושים חינמיים לכל החיים, ואז פעולות שנקנו אם יש
        const plan = await aiPlanFor(supabase, userId, DEV_SUPERUSER_EMAILS.includes(userEmail));
        const { data: usageRow } = await supabase
            .from("user_ai_usage")
            .select("smart_split_lifetime_used")
            .eq("user_id", userId)
            .maybeSingle();
        const SMART_SPLIT_FREE_LIFETIME_LIMIT = 5;
        const splitLifetimeUsed = usageRow?.smart_split_lifetime_used || 0;
        const gate = await aiGate(supabase, userId, plan, "ai", splitLifetimeUsed, SMART_SPLIT_FREE_LIFETIME_LIMIT);
        if (!gate.ok) return jsonResponse(gate.body, 402);

        const body = await req.json();
        const text: string = body?.text;
        const dueDate: string = body?.dueDate;
        const today: string = body?.today;
        const freeDaysAnswer: string = body?.freeDaysAnswer || "";
        if (!text || !text.trim()) return jsonResponse({ error: "missing_text" }, 400);
        if (!dueDate || !today) return jsonResponse({ error: "missing_dates" }, 400);

        const candidateDates = computeCandidateDates(today, dueDate);

        const anthropicRes = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: {
                "x-api-key": ANTHROPIC_API_KEY,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            body: JSON.stringify({
                model: ANTHROPIC_MODEL,
                max_tokens: 1500,
                messages: [
                    {
                        role: "user",
                        content:
                            "The user needs to finish the following task by " + dueDate + " (that date itself is NOT " +
                            "available for work - the task must be complete by the day before it):\n\n" +
                            "\"" + text + "\"\n\n" +
                            "Today is " + today + " (" + DAY_NAMES[new Date(`${today}T00:00:00`).getDay()] + "). " +
                            "The candidate dates available to work on it, each with its day of the week, are exactly: " +
                            formatCandidateDatesWithWeekday(candidateDates) + ".\n\n" +
                            "The user was asked which of these days they're more free on, and answered: \"" +
                            (freeDaysAnswer || "(no answer given)") + "\". Match weekday names/dates in that answer " +
                            "against the day-of-week labels given above - never compute or guess a weekday yourself, " +
                            "always use the labels provided. If the user names a day as busy/unavailable (e.g. \"not " +
                            "Friday\", \"not on the 5th\", \"לא ביום שישי\"), that date is HARD EXCLUDED - it must " +
                            "never appear in your output, even if that leaves fewer chunks than candidate dates. " +
                            "Favor/prioritize days they explicitly say are free. If the answer gives no useful signal " +
                            "(empty, or something like \"all of them\"/\"כל הימים\"), just spread evenly across all " +
                            "candidate dates.\n\n" +
                            "Split the task's content into logical daily chunks, one per chosen date, in a sensible " +
                            "order (if the task lists distinct sub-items, keep their original order; if it's a single " +
                            "unit of work like reading pages or practicing, divide it proportionally). Never invent " +
                            "content that wasn't implied by the task description. Each chunk's task_title must be " +
                            "short and written in the SAME language as the task description - just the plain content " +
                            "for that day (e.g. the sub-item name, or 'pages 10-20'), with NO part counter, numbering, " +
                            "or bracket prefix of any kind. Every event_date you return MUST be one of the exact " +
                            "candidate dates listed above - never invent a different date. Use at least one chunk; " +
                            "it's fine to use only some of the candidate dates (skip busy ones) but never fewer than " +
                            "what's needed to cover the whole task.",
                    },
                ],
                tools: [
                    {
                        name: "split_task_into_days",
                        description: "Split a task into daily chunks distributed across the given candidate dates.",
                        input_schema: {
                            type: "object",
                            properties: {
                                chunks: {
                                    type: "array",
                                    items: {
                                        type: "object",
                                        properties: {
                                            event_date: { type: "string", description: "YYYY-MM-DD, must be one of the provided candidate dates" },
                                            task_title: { type: "string", description: "Short plain label for this day's portion, in the same language as the task - no part counter, numbering, or bracket prefix" },
                                        },
                                        required: ["event_date", "task_title"],
                                    },
                                },
                            },
                            required: ["chunks"],
                        },
                    },
                ],
                tool_choice: { type: "tool", name: "split_task_into_days" },
            }),
        });

        if (!anthropicRes.ok) await noteAiProviderError(supabase, "split-task-ai", anthropicRes.clone());
        if (!anthropicRes.ok) {
            const errText = await anthropicRes.text();
            return jsonResponse({ error: "ai_provider_error", detail: errText }, 502);
        }

        const anthropicJson = await anthropicRes.json();
        const toolUseBlock = (anthropicJson.content || []).find((b: any) => b.type === "tool_use");
        if (!toolUseBlock) return jsonResponse({ error: "no_extraction" }, 502);

        // רשת ביטחון: כל event_date חייב להיות אחד מהתאריכים המועמדים שסופקו -
        // מסננים כל חלק עם תאריך שה-AI המציא בטעות במקום להשתמש ברשימה שניתנה לו
        const candidateSet = new Set(candidateDates);
        const rawChunks: any[] = toolUseBlock.input.chunks || [];
        const chunks = rawChunks.filter((c) => candidateSet.has(c.event_date));
        if (!chunks.length) return jsonResponse({ error: "no_extraction" }, 502);

        if (gate.freeTry) {
            await supabase.from("user_ai_usage").upsert(
                { user_id: userId, username: userData.user.email, smart_split_lifetime_used: splitLifetimeUsed + 1 },
                { onConflict: "user_id" },
            );
        } else {
            await aiSpend(supabase, userId, plan, "ai");
        }

        return jsonResponse({ ok: true, chunks });
    } catch (err) {
        await noteAiCrash(supabase, "split-task-ai", err);
        return jsonResponse({ error: "server_error", detail: redactKey(String(err)) }, 500);
    }
});
