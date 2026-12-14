// Supabase Edge Function: scan-workout-photo
//
// "Workout with exercises" (workout-log.js, her ask 2026-12-13: "למי שיש מוכן שפשוט יצלם את הדף או יסרוק והכל כבר
// יהיה בנוי"): a photo, screenshot or PDF of a ready workout program (from a trainer, a gym sheet, a handwritten page)
// becomes the workouts themselves - every exercise with its sets, reps / seconds, weight and rest. Nothing is saved
// here: the app shows what was read, the person fixes or removes what they want, then starts the workout or saves
// it as a template.
//   in:  { files: [{ base64, mediaType }] (1-4 images or PDFs), language }
//   out: { ok: true, workouts: [{ name, warmup, cooldown, exercises: [{ key, name, sets, reps, seconds, weight,
//          weight_unit, rest_seconds, superset }] }] }
//        { error: "no_workout" } when the files have no workout in them (not counted)
//
// Limits: ONE free scan for life of its own since 2026-12-14 ("ניסיון אחד זה מספיק") (user_ai_usage.workout_scan_lifetime_used - "every AI thing gets 5 tries"; the
// AI workout plan keeps its own). Premium (or Nourish+) uses one action of the monthly AI allowance shared by every AI tool
// (_shared/ai-allowance.ts). A try counts only when a workout was read.
//
// Deploy: ./supabase.exe functions deploy scan-workout-photo

import { createClient } from "npm:@supabase/supabase-js@2";
import { aiRateOk } from "../_shared/rate-limit.ts";
import { aiGate, aiPlanFor, aiSpend } from "../_shared/ai-allowance.ts";
import { anthropicKey, noteAiCrash, noteAiProviderError, redactKey } from "../_shared/ai-alert.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANTHROPIC_API_KEY = anthropicKey();
// the model that reads receipts and appointment photos (printed and handwritten text)
const ANTHROPIC_MODEL = Deno.env.get("ANTHROPIC_MODEL") || "claude-sonnet-5-5";

const FREE_LIFETIME_LIMIT = 1;
const MAX_FILES = 4;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;   // the AI's own limit for one image (the app shrinks photos before sending)
const MAX_PDF_BYTES = 10 * 1024 * 1024;
const MAX_WORKOUTS = 8;
const MAX_EXERCISES = 25;

// עוקף בדיקת פרימיום למפתחת בלבד - חייב להיות זהה לרשימה בצד הלקוח (app.js) וגם
// בכל שאר ה-Edge Functions, כי בדיקת לקוח בלבד ניתנת לעקיפה
const DEV_SUPERUSER_EMAILS = ["zabarieden111@gmail.com"];

const CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
// the exercise library of the app (workout-log.js WL_EX) - the same movement gets its key, so the app shows it in the
// person's language and finds "last time" and records for it
const EXERCISE_KEYS = [
    "squat", "lunge", "bulgarian_split_squat", "deadlift", "romanian_deadlift", "leg_press", "leg_extension", "leg_curl",
    "hip_thrust", "bridge", "calf_raise", "step_up", "pullup", "lat_pulldown", "seated_row", "barbell_row", "dumbbell_row",
    "back_extension", "face_pull", "bench_press", "incline_press", "dumbbell_press", "pushup", "chest_fly", "dips",
    "overhead_press", "lateral_raise", "front_raise", "rear_delt_fly", "shrug", "biceps_curl", "hammer_curl",
    "triceps_pushdown", "triceps_extension", "skull_crusher", "close_grip_bench", "plank", "side_plank", "crunch",
    "leg_raise", "russian_twist", "mountain_climber", "dead_bug", "ab_wheel", "burpee", "kettlebell_swing", "jumping_jack",
    "jump_rope", "box_jump", "thruster", "battle_ropes", "rowing_machine",
];
const WARM_ACTS = ["walk", "stairs", "treadmill", "bike", "elliptical", "rowing", "rope", "stretch", "other"];
const LANG_NAMES: Record<string, string> = {
    en: "English", he: "Hebrew", es: "Spanish", fr: "French", ar: "Arabic", ru: "Russian", de: "German", pt: "Portuguese (Brazil)",
    ja: "Japanese", zh: "Simplified Chinese", hi: "Hindi", ko: "Korean", tr: "Turkish", id: "Indonesian", it: "Italian", vi: "Vietnamese",
    pl: "Polish", th: "Thai", ur: "Urdu", bn: "Bengali", sw: "Swahili", uk: "Ukrainian", el: "Greek", nl: "Dutch", ca: "Catalan",
    ro: "Romanian", yo: "Yoruba", sv: "Swedish", nb: "Norwegian Bokmål", da: "Danish", cs: "Czech", hu: "Hungarian", fi: "Finnish",
};

function jsonResponse(body: unknown, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json", ...CORS_HEADERS },
    });
}

const warmSchema = {
    type: ["object", "null"],
    description: "A warm-up (or cool-down) written on the page, e.g. '10 min treadmill', 'walk 5 minutes'. null when there is none.",
    properties: {
        activity: { type: "string", enum: WARM_ACTS },
        name: { type: "string", description: "Only for activity 'other': what it is, as written on the page." },
        minutes: { type: ["integer", "null"] },
    },
    required: ["activity", "minutes"],
};

const READ_TOOL = {
    name: "read_workouts",
    description: "The workouts written in the files: each workout with its exercises, sets, reps or seconds, weight and rest.",
    input_schema: {
        type: "object",
        properties: {
            found: { type: "boolean", description: "false when the files do not contain a workout program at all." },
            workouts: {
                type: "array",
                items: {
                    type: "object",
                    properties: {
                        name: { type: "string", description: "The workout's title as written (e.g. 'Day A - Legs', 'אימון B'); empty when the page has no title for it." },
                        warmup: warmSchema,
                        cooldown: warmSchema,
                        exercises: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    key: { type: ["string", "null"], description: "One of the library keys listed in the instructions, ONLY when it is clearly the very same movement; otherwise null." },
                                    name: { type: "string", description: "The exercise exactly as written on the page, in its own language (never translated)." },
                                    sets: { type: ["integer", "null"], description: "Number of working sets; null when not written." },
                                    reps: { type: ["integer", "null"], description: "Reps per set; for a range like 8-12 the first number; null for a timed exercise." },
                                    seconds: { type: ["integer", "null"], description: "Seconds per set for a hold or a timed exercise (e.g. plank 30 sec, 1 min = 60); else null." },
                                    weight: { type: ["number", "null"], description: "The weight written for it (one number; for a range the first); null when none." },
                                    weight_unit: { type: ["string", "null"], enum: ["kg", "lb", null] },
                                    rest_seconds: { type: ["integer", "null"], description: "Rest between sets when written (e.g. '90 sec', '1.5 min' = 90); else null." },
                                    superset: { type: ["integer", "null"], description: "Exercises done back to back as a superset / circuit share the same number (1, 2, ...); else null." },
                                },
                                required: ["key", "name", "sets", "reps", "seconds", "weight", "weight_unit", "rest_seconds", "superset"],
                            },
                        },
                    },
                    required: ["name", "warmup", "cooldown", "exercises"],
                },
            },
        },
        required: ["found", "workouts"],
    },
};

function promptText(count: number, lang: string): string {
    return (count > 1 ? `These ${count} files are pages of ONE workout program, in order. ` : "") +
        "The file shows a workout program - a sheet from a trainer or a gym, a printed or handwritten page, a screenshot of a " +
        "message or an app, or a PDF. Fill the read_workouts tool with every workout in it.\n\n" +
        "Rules:\n" +
        "- Several days / workouts on the page (A / B / C, Day 1 / Day 2, Upper / Lower) = several workouts, in the order of the page. One list of exercises = one workout.\n" +
        "- Copy every exercise in the order written. Never invent, add, merge or drop exercises. Skip only phone or app chrome (clock, battery, sender name, buttons) and text that is not a workout (ads, logos, contact details).\n" +
        "- Keep each exercise name and workout title exactly as written, in the page's language - never translate them.\n" +
        `- key: the library key only when it is clearly the same movement and equipment (e.g. 'Bench press' / 'לחיצת חזה במוט' = bench_press); a variation that is not in the list, a machine name you are not sure about, or anything unclear = null. Keys: ${EXERCISE_KEYS.join(", ")}.\n` +
        "- '3x10' or '3×10' = 3 sets of 10 reps; '4x8-12' = 4 sets, reps 8; '3x30 sec' or '3x30″' = 3 sets of 30 seconds (seconds, not reps); '3 sets to failure' = 3 sets, reps null.\n" +
        "- A weight goes in weight with its unit when written (kg, ק\"ג, lb, lbs); a number without a unit next to a weight column is the weight with weight_unit null. 'each side' / 'כל צד' and tempo notes stay in the name only if they are written as part of it.\n" +
        "- A warm-up or cool-down written as time on a machine or walking goes in warmup / cooldown (activity from the list, 'other' with its name otherwise), not in exercises.\n" +
        "- If a word or number is illegible, leave that field null rather than guessing.\n" +
        `- The app is in ${LANG_NAMES[lang] || "English"}; that changes nothing above - names stay as written.\n` +
        "- No workout program in the files at all: found false and an empty workouts list.";
}

// deno-lint-ignore no-explicit-any
const int = (v: any, lo: number, hi: number): number | null => {
    const n = Math.round(Number(v));
    return v == null || !Number.isFinite(n) || n < lo ? null : Math.min(hi, n);
};
// deno-lint-ignore no-explicit-any
function cleanWarm(w: any) {
    if (!w || typeof w !== "object" || !WARM_ACTS.includes(w.activity)) return null;
    return { activity: w.activity, name: w.activity === "other" ? String(w.name || "").trim().slice(0, 40) : "", minutes: int(w.minutes, 1, 180) };
}
// deno-lint-ignore no-explicit-any
function cleanWorkouts(list: any): unknown[] {
    // deno-lint-ignore no-explicit-any
    return (Array.isArray(list) ? list : []).slice(0, MAX_WORKOUTS).map((w: any) => {
        // deno-lint-ignore no-explicit-any
        const exercises = (Array.isArray(w?.exercises) ? w.exercises : []).map((e: any) => {
            const name = String(e?.name || "").replace(/\s+/g, " ").trim().slice(0, 60);
            const key = typeof e?.key === "string" && EXERCISE_KEYS.includes(e.key) ? e.key : null;
            if (!name && !key) return null;
            const weight = e?.weight == null || !Number.isFinite(Number(e.weight)) || Number(e.weight) <= 0 ? null : Math.min(1000, Math.round(Number(e.weight) * 100) / 100);
            return {
                key, name,
                sets: int(e?.sets, 1, 20),
                reps: int(e?.reps, 1, 500),
                seconds: int(e?.seconds, 1, 3600),
                weight,
                weight_unit: weight != null && (e?.weight_unit === "kg" || e?.weight_unit === "lb") ? e.weight_unit : null,
                rest_seconds: int(e?.rest_seconds, 5, 900),
                superset: int(e?.superset, 1, 50),
            };
        }).filter(Boolean).slice(0, MAX_EXERCISES);
        return { name: String(w?.name || "").replace(/\s+/g, " ").trim().slice(0, 60), warmup: cleanWarm(w?.warmup), cooldown: cleanWarm(w?.cooldown), exercises };
    // deno-lint-ignore no-explicit-any
    }).filter((w: any) => w.exercises.length);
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
        // הגבלת קצב נגד שימוש לרעה (מעבר למכסות) - ר' _shared/rate-limit.ts
        if (!(await aiRateOk(supabase, userId, "scan-workout-photo"))) return jsonResponse({ error: "rate_limited" }, 429);

        const body = await req.json().catch(() => ({}));
        const raw: Array<{ base64?: string; mediaType?: string }> = Array.isArray(body.files) ? body.files : [];
        if (!raw.length) return jsonResponse({ error: "missing_file" }, 400);
        if (raw.length > MAX_FILES) return jsonResponse({ error: "too_many_files", limit: MAX_FILES }, 400);
        const blocks: unknown[] = [];
        for (let i = 0; i < raw.length; i++) {
            const data = typeof raw[i]?.base64 === "string" ? raw[i].base64!.replace(/^data:[^,]*,/, "").replace(/\s/g, "") : "";
            const mt = String(raw[i]?.mediaType || "").toLowerCase();
            const isPdf = mt === "application/pdf";
            if (!data || (!isPdf && !IMAGE_TYPES.includes(mt)) || !/^[A-Za-z0-9+/=]+$/.test(data)) return jsonResponse({ error: "bad_file" }, 400);
            if (Math.floor(data.length * 3 / 4) > (isPdf ? MAX_PDF_BYTES : MAX_IMAGE_BYTES)) return jsonResponse({ error: "too_big" }, 413);
            if (raw.length > 1) blocks.push({ type: "text", text: `File ${i + 1} of ${raw.length}:` });
            blocks.push(isPdf
                ? { type: "document", source: { type: "base64", media_type: "application/pdf", data } }
                : { type: "image", source: { type: "base64", media_type: mt, data } });
        }
        const lang = typeof body.language === "string" && LANG_NAMES[body.language] ? body.language : "en";

        // 🤖 המכסה החודשית המשותפת (ר' _shared/ai-allowance.ts). New Me / Nourish+ כולל פרימיום
        const plan = await aiPlanFor(supabase, userId, DEV_SUPERUSER_EMAILS.includes(userEmail));
        const { data: usageRow } = await supabase
            .from("user_ai_usage")
            .select("workout_scan_lifetime_used")
            .eq("user_id", userId)
            .maybeSingle();
        const lifetimeUsed = usageRow?.workout_scan_lifetime_used || 0;
        const gate = await aiGate(supabase, userId, plan, "ai", lifetimeUsed, FREE_LIFETIME_LIMIT);
        if (!gate.ok) return jsonResponse(gate.body, 402);

        const anthropicRes = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: {
                "x-api-key": ANTHROPIC_API_KEY,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            body: JSON.stringify({
                model: ANTHROPIC_MODEL,
                max_tokens: 4000,
                messages: [{ role: "user", content: [...blocks, { type: "text", text: promptText(raw.length, lang) }] }],
                tools: [READ_TOOL],
                // Sonnet 5.5 answers 400 to a forced tool ("tool"/"any") - "auto" + the prompt's "Fill the read_workouts tool"
                tool_choice: { type: "auto" },
            }),
        });

        if (!anthropicRes.ok) {
            await noteAiProviderError(supabase, "scan-workout-photo", anthropicRes.clone());
            return jsonResponse({ error: "ai_provider_error" }, 502);
        }

        const anthropicJson = await anthropicRes.json();
        // deno-lint-ignore no-explicit-any
        const toolUseBlock = (anthropicJson.content || []).find((b: any) => b.type === "tool_use");
        if (!toolUseBlock) return jsonResponse({ error: "no_extraction" }, 502);
        const input = toolUseBlock.input || {};
        const workouts = cleanWorkouts(input.workouts);
        if (input.found === false || !workouts.length) return jsonResponse({ error: "no_workout" });

        if (gate.freeTry) {
            await supabase.from("user_ai_usage").upsert(
                { user_id: userId, username: userData.user.email, workout_scan_lifetime_used: lifetimeUsed + 1 },
                { onConflict: "user_id" },
            );
        } else {
            await aiSpend(supabase, userId, plan, "ai");
        }

        return jsonResponse({ ok: true, workouts, triesUsed: gate.freeTry ? lifetimeUsed + 1 : null });
    } catch (err) {
        await noteAiCrash(supabase, "scan-workout-photo", err);
        return jsonResponse({ error: "server_error", detail: redactKey(String(err)) }, 500);
    }
});
