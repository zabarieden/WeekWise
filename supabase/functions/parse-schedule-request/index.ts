// Supabase Edge Function: parse-schedule-request
//
// Premium-only feature: accepts a free-text description of someone's recurring weekly
// plans (e.g. "I train at the gym on Mondays and Wednesdays at 8:00, and go to hip-hop
// class on Tuesdays at 19:00") and uses a real AI model to extract every distinct
// recurring event as {day_of_week, time, task_title}. The frontend then finds an open
// slot (or adds a new row) for each one in the existing weekly_schedule accordion.
//
// Unlike the recipe scanner/text parser, this is gated on Premium alone (user_premium.is_premium, or new_me_purchased since New Me includes Premium) -
// there's no free-tier fallback count, since the whole feature is a premium perk.
//
// Usage limit: one action of the monthly AI allowance shared by every AI tool (since 2026-12-08 -
// see _shared/ai-allowance.ts); free accounts have 5 free tries (schedule_ai_lifetime_used).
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
        if (!(await aiRateOk(supabase, userId, "parse-schedule-request"))) return jsonResponse({ error: "rate_limited" }, 429);
        const userEmail = (userData.user.email || "").toLowerCase();

        // 🤖 פעולה אחת מהמכסה החודשית המשותפת לכל כלי ה-AI (החלטתה 2026-12-08, ר' _shared/ai-allowance.ts).
        // New Me / Nourish+ כולל פרימיום. בלי פרימיום: 5 ניסיונות חינם לכל החיים, ואז פעולות שנקנו אם יש
        const plan = await aiPlanFor(supabase, userId, DEV_SUPERUSER_EMAILS.includes(userEmail));
        const { data: usageRow } = await supabase
            .from("user_ai_usage")
            .select("schedule_ai_lifetime_used")
            .eq("user_id", userId)
            .maybeSingle();
        const SCHEDULE_AI_FREE_LIFETIME_LIMIT = 5;
        const scheduleLifetimeUsed = usageRow?.schedule_ai_lifetime_used || 0;
        const gate = await aiGate(supabase, userId, plan, "ai", scheduleLifetimeUsed, SCHEDULE_AI_FREE_LIFETIME_LIMIT);
        if (!gate.ok) return jsonResponse(gate.body, 402);

        const body = await req.json();
        const text: string = body?.text;
        const today: string | undefined = body?.today;
        const existingItems: any[] = Array.isArray(body?.existingItems) ? body.existingItems : [];
        if (!text || !text.trim()) return jsonResponse({ error: "missing_text" }, 400);
        // 🧠 בחירתה 2026-12-05 (16 הצעות לעוזר): השעה עכשיו ("בעוד שעה"), ימי סוף השבוע לפי השפה, והחגים שכבר
        // מופיעים ביומן שלה ("ערב ראש השנה") - הכל מגיע מהאפליקציה, ונבדק כאן לפני שנכנס לפרומפט
        const now: string = typeof body?.now === "string" && /^\d{2}:\d{2}$/.test(body.now) ? body.now : "";
        const weekendDays: string[] = Array.isArray(body?.weekend) ? body.weekend.filter((d: unknown) => DAY_NAMES.includes(String(d))).slice(0, 2) : [];
        const holidays: { date: string; name: string }[] = (Array.isArray(body?.holidays) ? body.holidays : [])
            .filter((h: any) => h && /^\d{4}-\d{2}-\d{2}$/.test(String(h.date)) && String(h.name || "").trim())
            .slice(0, 90)
            .map((h: any) => ({ date: String(h.date), name: String(h.name).replace(/[\r\n"]+/g, " ").trim().slice(0, 60) }));

        // רשימת הפריטים הקיימים (נטענת ונשלחת מהלקוח, ר' fetchExistingScheduleItems
        // ב-app.js) - כדי שה-AI יוכל לזהות "תשני את X"/"תמחקי את Y" כהתייחסות
        // לפריט קיים (ומחזיר intent:'update'/'delete' + target_id/target_table)
        // במקום ליצור עוד אחד בשקט, בדיוק הבאג שדווח בפועל (כפילות "20:17 זום"/
        // "20:20 הזום"). ריק כשאין פריטים קיימים - הפרומפט עדיין תקין, פשוט בלי
        // הקשר-עריכה בכלל
        const existingItemsContext = existingItems.length
            ? "\n\nThe user's EXISTING schedule items right now (for reference, so you can detect edit/delete intent):\n" +
              existingItems.slice(0, 250).map((it) => {
                  // סדרה ביומן נשלחת פעם אחת (המופע הקרוב) - כדי ש"לבטל את החוג" / "השבוע אין" יכוונו אליה
                  const when = it.table === "weekly_schedule" ? `every ${it.day_of_week}` : `on ${it.event_date}${it.series ? ", repeats - this is its next date" : ""}`;
                  const timeStr = it.time ? ` at ${it.time}${it.end_time ? `-${it.end_time}` : ""}` : "";
                  return `- id="${it.id}" table="${it.table}": "${String(it.title || "").replace(/"/g, "'")}" (${when}${timeStr})`;
              }).join("\n")
            : "";
        const nowContext = now ? ` The current local time is ${now}.` : "";
        const weekendContext = weekendDays.length === 2 ? `\n\nThe user's weekend days are ${weekendDays[0]} and ${weekendDays[1]}.` : "";
        const holidayContext = holidays.length
            ? "\n\nHolidays in the user's calendar (date: name) - use them for dates said by a holiday:\n" + holidays.map((h) => `${h.date}: ${h.name}`).join("\n")
            : "";

        // הקשר של "היום" נדרש כדי שה-AI יוכל לחשב תאריך מדויק לאירועים חד-
        // פעמיים ("שבוע הבא ביום שני" הוא תאריך אחר לגמרי תלוי מתי זה נשלח) -
        // בלעדיו אין דרך אמינה לחשב "שבוע הבא" בלי לנחש. גם שם היום-בשבוע
        // מחושב כאן בקוד דטרמיניסטי (לא סומכים על ה-AI לחשב את זה בעצמו) -
        // כך ה-AI רק צריך "לספור קדימה" מיום ידוע, לא לגזור אותו בעצמו
        const todayContext = today
            ? `Today's date is ${today} (a ${DAY_NAMES[new Date(`${today}T00:00:00`).getDay()]}).`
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
                max_tokens: 2500,
                messages: [
                    {
                        role: "user",
                        // 💸 prompt caching (approved 2026-12-08): the rules are the same in every request, so the first block
                        // (with the tool before it) is kept by Anthropic for a few minutes, and every request in that time
                        // (from any user) reads it at a tenth of the price. What changes per request is only in the second block
                        content: [{ type: "text", cache_control: { type: "ephemeral" }, text:
                            "The user described upcoming plans below, in any language. Extract every distinct event " +
                            "(one entry per day+activity combination - if an activity happens on multiple days, " +
                            "create a separate entry for each day). Use 24-hour HH:MM time format. Day names must be " +
                            "in English exactly as Sunday, Monday, Tuesday, Wednesday, Thursday, Friday, or Saturday. " +
                            "Do not invent events that weren't mentioned - if only one day/date is stated, output " +
                            "exactly one event for it, never an extra copy on a different day 'just in case'.\n\n" +
                            "A phrase like \"after homework\"/\"אחרי שיעורי הבית\", \"after work\", \"once I'm done " +
                            "with X\" describes WHEN LATER TODAY (or on whatever single day was stated) the task " +
                            "happens - it is NOT a reference to the next day/tomorrow. Never create a second event on " +
                            "the following day for phrasing like this unless the user separately and explicitly also " +
                            "named another day or date.\n\n" +
                            "For EACH event, decide whether it is RECURRING (an ongoing weekly commitment with no " +
                            "specific single date - e.g. \"on Mondays\", \"every Tuesday\", \"I go to the gym on " +
                            "Sundays\") or a ONE-TIME occurrence (any specific single date is implied, however " +
                            "phrased - e.g. \"next week\", \"next Monday\", \"tomorrow\", \"this Friday\", an " +
                            "explicit date). Any mention of a relative timeframe like \"next week\" means " +
                            "recurring=false - never mark something recurring just because a day name was said, if a " +
                            "timeframe word was also there - UNLESS repetition words are also there (next rule).\n\n" +
                            "REPETITION WINS OVER A DATE: when the user says the activity repeats (\"every Wednesday\", " +
                            "\"on Wednesdays\", \"each week\", \"weekly\"; Hebrew \"כל יום רביעי\", \"ימי רביעי\", " +
                            "\"בימי רביעי\", \"כל שבוע\") or gives how long it keeps repeating (\"for 2 months\", " +
                            "\"for 3 weeks\"; Hebrew \"במשך חודשיים\", \"לחודשיים\", \"לשבועיים\", \"במשך 3 שבועות\"), " +
                            "it is recurring=true even if a start date or timeframe is ALSO mentioned (\"from the 30th\", " +
                            "\"starting next week\", \"from January\"; Hebrew \"מה-30 לחודש\", \"מה 30 לחודש\", \"החל מ\", " +
                            "\"מינואר\"). Never turn such a request into a single one-time event. Put the start point in " +
                            "recurring_start_date: the first YYYY-MM-DD on or after the stated start that falls on " +
                            "day_of_week (a bare day of the month like \"the 30th\" means this month, or next month if " +
                            "that day already passed). recurring_start_date is null when no start was stated. A duration " +
                            "in weeks (\"for 3 weeks\", \"לשבועיים\" = 2, \"במשך 3 שבועות\" = 3) goes in " +
                            "recurring_duration_weeks with recurring_duration_months null; a duration in months goes in " +
                            "recurring_duration_months with recurring_duration_weeks null. Example: today is Thursday " +
                            "2026-12-03. Input: \"רזיאל 8 נתניה בשעה 9 ימי רביעי מה 30 לחודש במשך חודשיים\". Correct " +
                            "output: ONE event, day_of_week=Wednesday, time=09:00, task_title=\"רזיאל 8 נתניה\", " +
                            "recurring=true, event_date=null, recurring_start_date=2026-12-30, " +
                            "recurring_duration_months=2, recurring_duration_weeks=null.\n\n" +
                            "A COUNT of how many times it happens on that weekday (\"2 Tuesdays\", \"the next 3 Mondays\", " +
                            "\"3 times, every Sunday\"; Hebrew \"2 ימי שלישי\", \"שני ימי שלישי\", \"3 ימי ראשון הקרובים\", " +
                            "\"3 פעמים\") is the same thing: recurring=true, recurring_duration_weeks = that count, " +
                            "recurring_start_date = the first such weekday on/after the stated start (or the next one when no " +
                            "start was stated). Example: today is Saturday 2026-12-05. Input: \"מבחן מיום שלישי ככה 2 ימי " +
                            "שלישי\". Correct output: ONE event, day_of_week=Tuesday, task_title=\"מבחן\", recurring=true, " +
                            "event_date=null, recurring_start_date=2026-12-08, recurring_duration_weeks=2, " +
                            "recurring_duration_months=null.\n\n" +
                            "NO ACTIVITY: when the text names only a day, a date or a time and no activity at all (e.g. " +
                            "\"Saturday\", \"יום שבת\", \"tomorrow at 5\", \"ב-17:00\"), still output the event with that " +
                            "day/date/time but with task_title set to an EMPTY string \"\" - never a placeholder such as " +
                            "\"<UNKNOWN>\", \"Unknown\", \"Event\" or \"Task\". The app will ask the user what to add.\n\n" +
                            "If a RECURRING event also has an explicit bounded duration (e.g. \"for 2 months\", " +
                            "\"for the next 3 months\", \"לחודשיים הקרובים\", \"לשלושה חודשים\") - meaning it should " +
                            "stop repeating after that period rather than continue forever - set " +
                            "recurring_duration_months to that number of months. Leave it null when recurring is an " +
                            "open-ended ongoing routine with no mentioned end point (the common case), and always " +
                            "null when recurring=false.\n\n" +
                            "\"Every day\"/\"every day of the week\" (Hebrew: \"כל יום\", \"כל יום בשבוע\") means " +
                            "create one recurring event per weekday (7 entries, one per day_of_week) with the same " +
                            "time/title/duration - never a single event with no day_of_week or a made-up day.\n\n" +
                            "task_title MUST be just the plain activity name and MUST NEVER contain timing/date " +
                            "words (\"next week\", \"tomorrow\", \"on Mondays\", etc.) - those belong only in the " +
                            "recurring/event_date fields, never in the title text itself. Only remove day/date/time " +
                            "words from the title - do NOT otherwise summarize, shorten, or reduce it to a single " +
                            "word. Keep every other word the user actually wrote about the activity itself, in the " +
                            "same language and phrasing they used (e.g. \"עוד דק על הקלידים\" -> task_title=\"עוד " +
                            "דק על הקלידים\", NOT just \"קלידים\").\n\n" +
                            "Example: today is Wednesday 2026-07-22. Input: \"next week on Monday add a guitar " +
                            "lesson\". Correct output: one event, day_of_week=Monday, recurring=false, " +
                            "event_date=2026-07-27 (Monday of the week AFTER the current week - not this week's " +
                            "Monday, which already passed), task_title=\"Guitar lesson\" (NOT \"next week guitar " +
                            "lesson\").\n\n" +
                            "For ONE-TIME events only, compute the exact event_date in YYYY-MM-DD " +
                            "format. For RECURRING events, event_date must be null. If no time was mentioned for a " +
                            "ONE-TIME event, set time to null - never guess or default to 00:00. RECURRING events " +
                            "almost always have a time mentioned; only set time to null there too if truly none was " +
                            "given.\n\n" +
                            "Decide the INTENT of each event: \"create\" (the default - describing something new " +
                            "that doesn't already exist), \"update\" (the user wants to change an existing item - " +
                            "phrasing like \"change/move/reschedule/rename X\", \"X is now at...\", \"instead of X " +
                            "do Y\"), or \"delete\" (phrasing like \"cancel/remove/delete X\"). When intent is " +
                            "\"update\" or \"delete\", look at the EXISTING ITEMS list below (if any) and try to " +
                            "identify which single existing item the user means, by title/day/time similarity - set " +
                            "target_id to that item's exact id string (copy it exactly, never invent one) and " +
                            "target_table to its table. If confident about exactly one match, also fill in the " +
                            "OTHER fields (day_of_week/time/task_title/event_date) with the FULL FINAL desired " +
                            "state of that item after the change - not just the field that changed (e.g. if only " +
                            "the time is changing, still include that item's existing title and day/date " +
                            "unchanged, taken from the existing items list). If more than one existing item " +
                            "plausibly matches, or none match confidently enough, set needsMatchClarification to " +
                            "true and matchCandidateIds to the array of the 2-4 most likely candidate ids instead " +
                            "of guessing - never guess a target when unsure. If there are no existing items at all, " +
                            "or intent is \"create\", leave intent as \"create\", target_id/target_table null, and " +
                            "needsMatchClarification false.\n\n" +
                            "A phrase asking to be reminded/notified/alerted about something ALREADY described " +
                            "earlier in the same message (e.g. \"also remind me\", \"create a reminder/notification " +
                            "for it too\", \"תזכיר לי גם\", \"תייצר התראה ומשימה\", \"עם תזכורת\", \"תעשה לי התראה שעה לפני\") is NOT " +
                            "a request for a separate new activity - never output an event whose task_title is just a " +
                            "bare notification-mechanism word with no real activity content of its own (English: " +
                            "\"reminder\"/\"task\"/\"notification\"/\"alert\"; Hebrew: \"תזכורת\"/\"התראה\"/" +
                            "\"משימה\", alone or combined like \"התראה ומשימה\"). Instead, set reminder_minutes on " +
                            "the event it refers to: how many minutes BEFORE the event the reminder should come " +
                            "(\"an hour before\"/\"שעה לפני\" = 60, \"half an hour before\"/\"חצי שעה לפני\" = 30, " +
                            "\"a quarter of an hour\"/\"רבע שעה\" = 15, \"two hours before\"/\"שעתיים לפני\" = 120, " +
                            "\"the day before\"/\"a day before\"/\"יום לפני\" = 1440, \"a week before\"/\"שבוע לפני\" " +
                            "= 10080). If a reminder was asked for without saying how long before, use 10. When no " +
                            "reminder was asked for an event, reminder_minutes is null. Never put reminder words in " +
                            "task_title." +
                            // 🧠 בחירתה 2026-12-05 (הצעות 1-8, 10-17 מדף ההצעות לעוזר)
                            "\n\nMORE RULES:\n" +
                            "1. RELATIVE TIME - \"in an hour\", \"in 20 minutes\", \"in half an hour\" (Hebrew \"בעוד שעה\", \"עוד 20 דקות\", " +
                            "\"בעוד חצי שעה\", \"בעוד רבע שעה\", \"בעוד שעתיים\"): a one-time event at the current time plus that amount " +
                            "(event_date = today, or tomorrow if it passes midnight; time = that exact HH:MM). For \"remind me in X to do Y\" " +
                            "(\"תזכיר לי בעוד X ל...\"): task_title = Y and reminder_minutes = 1.\n" +
                            "2. A CLOCK TIME THAT ALREADY PASSED TODAY: when the user says today (or no day at all) with a time earlier than " +
                            "now, keep event_date = today and exactly that time - never move it to tomorrow or change it yourself. The app asks.\n" +
                            "3. SPOKEN TIMES: \"רבע לשש\" = 5:45, \"שש ורבע\" = 6:15, \"שש וחצי\" = 6:30, \"שש ועשרים\" = 6:20, \"עשרים לשבע\" = 6:40, " +
                            "\"שמונה וחצי בערב\" = 20:30, \"בשתיים בצהריים\" = 14:00, \"half past six\" = 6:30, \"quarter to six\" = 5:45, " +
                            "\"17 00\" or \"17 30\" (dictation without a colon) = 17:00 / 17:30, \"5 וחצי\" = 5:30.\n" +
                            "4. MORNING OR EVENING: decide from context - בבוקר / morning = AM; בערב / בלילה / אחה\"צ / evening / night / afternoon = PM; " +
                            "בצהריים / noon with 12-4 = 12:00-16:00. The activity can decide too (ארוחת ערב / dinner at 7 = 19:00, breakfast at 8 = 08:00, " +
                            "a party at 10 = 22:00). Hours 0 and 12-23 are never ambiguous. When an hour from 1 to 11 has NO such clue and both readings " +
                            "are plausible (\"פגישה עם נועה ב-5\", \"meeting at 5\", \"רבע לשש פילאטיס\"), set time to the more likely reading and " +
                            "time_ambiguous = true - the app asks. Otherwise time_ambiguous = false.\n" +
                            "5. FROM-TO AND DURATION: \"from 4 to 6\", \"מ-4 עד 6\", \"16:00-18:00\" = time is the start and end_time is the end " +
                            "(later than the start, same morning/evening logic). \"for two hours\", \"לשעתיים\", \"for an hour and a half\" = " +
                            "end_time is time plus that duration. Otherwise end_time = null.\n" +
                            "6. PART OF THE DAY WITHOUT A CLOCK TIME: \"tomorrow morning\", \"מחר בבוקר\", \"בצהריים\", \"אחר הצהריים\", \"בערב\", " +
                            "\"at night\" / \"בלילה\" with no clock time = time null and day_part morning / noon / afternoon / evening (night = " +
                            "evening). The app fills in its own time. Otherwise day_part = null.\n" +
                            "7. WEEKEND: \"on the weekend\", \"בסוף השבוע\", \"בסופ״ש\" with no specific day = ONE one-time event with weekend = true, " +
                            "day_of_week and event_date = the first weekend day of the coming weekend (this weekend if it is not over yet) - the " +
                            "app asks which day. \"every weekend\" = recurring, one event per weekend day, weekend = false.\n" +
                            "8. EVERY FEW WEEKS: \"every two weeks\", \"פעם בשבועיים\", \"כל שבועיים\", \"biweekly\" = recurring true and " +
                            "repeat_every_weeks 2 (every three weeks = 3); recurring_start_date = the first date (a stated date, or the next such " +
                            "weekday). Every week or not repeating = repeat_every_weeks null.\n" +
                            "9. MONTHLY: \"on the 1st of every month\", \"ב-1 לכל חודש\", \"כל 10 בחודש\" = recurring true, monthly_day = that day " +
                            "(1-31), day_of_week = the weekday of its first date, recurring_start_date = its first date on or after today. \"the " +
                            "first Thursday of every month\", \"יום חמישי הראשון בכל חודש\" = recurring true, monthly_nth 1 (second 2, third 3, " +
                            "fourth 4, last -1), day_of_week Thursday. Otherwise both null.\n" +
                            "10. UNTIL: \"until Passover\", \"עד הפסח\", \"עד סוף השנה\", \"until June 20\" = recurring_until_date, the last date it " +
                            "may happen (YYYY-MM-DD): a stated date itself; for a holiday, the day before it starts; \"end of the year\" = December " +
                            "31. Otherwise null.\n" +
                            "11. NOT THIS TIME / EXCEPT: \"this week there is no pilates\", \"השבוע אין פילאטיס\", \"skip Tuesday's class\", \"בלי " +
                            "החוג ביום שלישי הקרוב\" about an EXISTING repeating item = intent \"skip\", target_id / target_table = that item, " +
                            "skip_date = the date (YYYY-MM-DD) of the one occurrence that is skipped (other fields = the item as it is). A NEW " +
                            "repeating item with exceptions (\"every Wednesday except the 24th\", \"כל רביעי חוץ מה-24\") = except_dates with those dates.\n" +
                            "12. CANCELLING SOMETHING THAT REPEATS: for intent \"delete\" of a repeating item (every week, or a calendar item " +
                            "that repeats), delete_scope = \"next\" when only the next time is meant (\"only this time\", \"רק הפעם\"), \"all\" " +
                            "when clearly all of it (\"for good\", \"לגמרי\", \"from now on\", \"I quit\"), null when unclear (\"cancel the Tuesday " +
                            "class\", \"לבטל את החוג של יום שלישי\") - the app asks.\n" +
                            "13. NO WHEN AT ALL: an activity with no day, date, time, part of day or timeframe (\"buy milk\", \"לקנות חלב\", " +
                            "\"call mom\") = no_when true, recurring false, event_date today, time null - the app asks when. Otherwise no_when = false.\n" +
                            "14. HOLIDAYS: a date said by a holiday (\"ערב ראש השנה\" = the day before Rosh Hashanah, \"בחנוכה\", \"after " +
                            "Christmas\") comes from the holiday list below when it is there, otherwise from your own knowledge of that date.\n" +
                            "15. REMINDER AT A CLOCK TIME: \"remind me in the morning of that day\", \"תזכיר לי בבוקר של אותו יום\" = " +
                            "reminder_day_part \"morning\"; \"remind me the evening before\", \"ערב קודם\", \"יום לפני בערב\" = reminder_day_part " +
                            "\"evening\" and reminder_day_before true; with a clock time (\"remind me at 8 that morning\", \"תזכיר לי ב-7 בערב יום " +
                            "לפני\") = reminder_time HH:MM (24h). In these cases reminder_minutes = null.\n" +
                            // 📍 her request 2026-12-17: "אם הוא מזהה משהו בעוזר ולא בטוח שפשוט ישאל האם זה מיקום"
                            "16. PLACE: when an event names a real place to get to - a street address (\"דרך ארץ 35 חריש\", \"הרצל 5 חיפה\", " +
                            "\"221B Baker Street\") or a specific named place such as a business, clinic, mall, hospital, school, hall, station " +
                            "or a city (\"קניון עזריאלי\", \"מכבי הרצליה\", \"Sheba hospital\", \"Joe's Pizza\") - set place to it exactly as " +
                            "written, without a leading preposition or prefix letter (\"לקניון עזריאלי\" -> \"קניון עזריאלי\", \"בהרצל 5\" -> " +
                            "\"הרצל 5\"), and keep it in task_title as well. place_sure = true when it is clearly an address or a clearly named " +
                            "place; false when it might be a place but could also be a person, a thing or an activity. A generic place with no " +
                            "name (work, home, school, the gym, grandma's; \"לעבודה\", \"הביתה\", \"לסבתא\", \"לחדר כושר\"), an online meeting " +
                            "(Zoom, Meet, a link) or no place at all = place null and place_sure false." },
                            // what changes per request: today and now, the weekend, holidays, the existing items and the text itself
                            { type: "text", text: (todayContext + nowContext + weekendContext + holidayContext + existingItemsContext + "\n\nText: " + text).trim() }],
                    },
                ],
                tools: [
                    {
                        name: "extract_schedule_events",
                        description: "Extract schedule events (recurring or one-time) from natural language.",
                        input_schema: {
                            type: "object",
                            properties: {
                                events: {
                                    type: "array",
                                    items: {
                                        type: "object",
                                        properties: {
                                            day_of_week: { type: "string", enum: DAY_NAMES },
                                            time: { type: ["string", "null"], description: "24-hour HH:MM format, or null if no time was mentioned - never guess" },
                                            task_title: { type: "string" },
                                            recurring: { type: "boolean", description: "true = repeats every week, false = a specific one-time occurrence" },
                                            event_date: { type: ["string", "null"], description: "YYYY-MM-DD - required when recurring is false, null when recurring is true" },
                                            recurring_duration_months: { type: ["number", "null"], description: "Only set when recurring=true AND an explicit end point/duration in months was mentioned (e.g. 'for 2 months'). Null for open-ended recurring routines, for durations in weeks, and always null when recurring=false." },
                                            recurring_duration_weeks: { type: ["number", "null"], description: "Only set when recurring=true AND the duration was given in weeks (e.g. 'for 3 weeks', 'לשבועיים' = 2). Null otherwise." },
                                            recurring_start_date: { type: ["string", "null"], description: "YYYY-MM-DD of the first occurrence when a recurring event has a stated start ('from the 30th', 'starting next week'). Null when no start was stated and always null when recurring=false." },
                                            intent: { type: "string", enum: ["create", "update", "delete", "skip"], description: "'create' (default) for a brand-new item, 'update' to change an existing item, 'delete' to remove one, 'skip' to drop one occurrence of an existing repeating item - see existing items list in the prompt" },
                                            target_id: { type: ["string", "null"], description: "The exact id of the existing item being updated/deleted, copied from the existing items list - null for intent='create'" },
                                            target_table: { type: ["string", "null"], enum: ["weekly_schedule", "calendar_events", null], description: "Which table target_id belongs to - null for intent='create'" },
                                            needsMatchClarification: { type: "boolean", description: "true when intent is update/delete but you're not confident which single existing item is meant - never guess, ask instead" },
                                            matchCandidateIds: { type: "array", items: { type: "string" }, description: "2-4 most likely existing item ids, only when needsMatchClarification is true" },
                                            reminder_minutes: { type: ["number", "null"], description: "Minutes BEFORE this event to remind, only when the text asks for a reminder/notification/alert for it (e.g. 'an hour before' = 60, 'the day before' = 1440; asked without an amount = 10). Null when no reminder was asked." },
                                            end_time: { type: ["string", "null"], description: "24-hour HH:MM end, only for a range ('from 4 to 6') or a duration ('for two hours'). Null otherwise." },
                                            time_ambiguous: { type: "boolean", description: "true only when an hour 1-11 was said with no clue for morning or evening (rule 4)" },
                                            day_part: { type: ["string", "null"], enum: ["morning", "noon", "afternoon", "evening", null], description: "Only when a part of the day was said with no clock time (rule 6); time is then null" },
                                            weekend: { type: "boolean", description: "true for 'on the weekend' with no specific day (rule 7)" },
                                            no_when: { type: "boolean", description: "true when no day, date, time, part of day or timeframe was said at all (rule 13)" },
                                            repeat_every_weeks: { type: ["number", "null"], description: "2 for every two weeks, 3 for every three weeks (rule 8); null for weekly" },
                                            monthly_day: { type: ["number", "null"], description: "Day of the month 1-31 for 'every month on the Nth' (rule 9)" },
                                            monthly_nth: { type: ["number", "null"], description: "1-4, or -1 for last, for 'the first Thursday of every month' (rule 9)" },
                                            recurring_until_date: { type: ["string", "null"], description: "YYYY-MM-DD last date for 'until ...' (rule 10)" },
                                            except_dates: { type: "array", items: { type: "string" }, description: "YYYY-MM-DD dates a NEW repeating item skips (rule 11)" },
                                            skip_date: { type: ["string", "null"], description: "YYYY-MM-DD of the one occurrence skipped, only for intent 'skip' (rule 11)" },
                                            delete_scope: { type: ["string", "null"], enum: ["next", "all", null], description: "For deleting a repeating item: 'next' = only the next time, 'all' = all of it, null = unclear (rule 12)" },
                                            reminder_time: { type: ["string", "null"], description: "24-hour HH:MM of a reminder said as a clock time (rule 15)" },
                                            reminder_day_part: { type: ["string", "null"], enum: ["morning", "noon", "afternoon", "evening", null], description: "A reminder said as a part of the day (rule 15)" },
                                            reminder_day_before: { type: "boolean", description: "true when that reminder is on the day before (rule 15)" },
                                            place: { type: ["string", "null"], description: "The real place to get to, as written (rule 16); null when there is none" },
                                            place_sure: { type: "boolean", description: "Rule 16: true = clearly a place, false = maybe a place" },
                                        },
                                        required: ["day_of_week", "time", "task_title", "recurring", "event_date", "recurring_duration_months", "recurring_duration_weeks", "recurring_start_date", "intent", "target_id", "target_table", "needsMatchClarification", "reminder_minutes"],
                                    },
                                },
                            },
                            required: ["events"],
                        },
                    },
                ],
                tool_choice: { type: "tool", name: "extract_schedule_events" },
            }),
        });

        if (!anthropicRes.ok) await noteAiProviderError(supabase, "parse-schedule-request", anthropicRes.clone());
        if (!anthropicRes.ok) {
            const errText = await anthropicRes.text();
            return jsonResponse({ error: "ai_provider_error", detail: errText }, 502);
        }

        const anthropicJson = await anthropicRes.json();
        const toolUseBlock = (anthropicJson.content || []).find((b: any) => b.type === "tool_use");
        if (!toolUseBlock) return jsonResponse({ error: "no_extraction" }, 502);

        if (gate.freeTry) {
            await supabase.from("user_ai_usage").upsert(
                { user_id: userId, username: userData.user.email, schedule_ai_lifetime_used: scheduleLifetimeUsed + 1 },
                { onConflict: "user_id" },
            );
        } else {
            await aiSpend(supabase, userId, plan, "ai");
        }

        // רשת ביטחון נגד כפילויות: המודל לפעמים מחזיר את אותו אירוע פעמיים
        // (למשל אם המשתמשת ניסחה אותו רעיון בשתי דרכים בטקסט אחד) - מסננים
        // כפילויות מדויקות (אותו יום+שעה+כותרת+recurring+תאריך) לפני ההחזרה
        const rawEvents: any[] = toolUseBlock.input.events || [];
        const seen = new Set<string>();
        const events = rawEvents.filter((ev) => {
            const key = `${ev.day_of_week}|${ev.time}|${ev.task_title}|${ev.recurring}|${ev.event_date}|${ev.recurring_duration_months}|${ev.recurring_duration_weeks}|${ev.recurring_start_date}|${ev.intent}|${ev.target_id}|${ev.end_time}|${ev.skip_date}|${ev.repeat_every_weeks}|${ev.monthly_day}|${ev.monthly_nth}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });

        return jsonResponse({ ok: true, events });
    } catch (err) {
        await noteAiCrash(supabase, "parse-schedule-request", err);
        return jsonResponse({ error: "server_error", detail: redactKey(String(err)) }, 500);
    }
});
