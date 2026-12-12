// Supabase Edge Function: scan-book-quote
//
// "📷 מתמונה" in the quote form of the reading corner (her decision 2026-12-12: a sentence from a book → a quote →
// "לתרגל השבוע"): a photo of a book page where the reader marked the part they love (underlined, highlighted,
// circled, bracketed, a finger or a pen pointing at it). The AI returns only the marked words, exactly as printed -
// the app puts them in the quote box, the person trims what they don't need and taps "שמירה". Nothing is saved here.
//   { ok: true, parts: ["…", "…"], book_title, author }  (book_title / author only when printed on the page itself)
//   { error: "no_quote" } when nothing is marked and the photo is a whole page (not counted)
//
// Limits: free accounts share the 5 tries for life of the other "photo of written text" tool, the homework photo
// (user_ai_usage.homework_photo_lifetime_used) - no new column. Premium (or Nourish+) uses one action of the monthly
// AI allowance shared by every AI tool (_shared/ai-allowance.ts). A try counts only when a quote was read.
//
// Deploy: ./supabase.exe functions deploy scan-book-quote

import { createClient } from "npm:@supabase/supabase-js@2";
import { aiRateOk } from "../_shared/rate-limit.ts";
import { aiGate, aiPlanFor, aiSpend } from "../_shared/ai-allowance.ts";
import { anthropicKey, noteAiCrash, noteAiProviderError, redactKey } from "../_shared/ai-alert.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANTHROPIC_API_KEY = anthropicKey();
// the same model that reads receipts and appointment photos (printed text read word for word)
const ANTHROPIC_MODEL = Deno.env.get("ANTHROPIC_MODEL") || "claude-sonnet-5-5";

const FREE_LIFETIME_LIMIT = 5;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // the AI's own limit for one image (the app shrinks photos before sending)
const MAX_PARTS = 5;
const MAX_QUOTE = 1500; // the quote box's own maxlength

// עוקף בדיקת פרימיום למפתחת בלבד - חייב להיות זהה לרשימה בצד הלקוח (app.js) וגם
// בכל שאר ה-Edge Functions, כי בדיקת לקוח בלבד ניתנת לעקיפה
const DEV_SUPERUSER_EMAILS = ["zabarieden111@gmail.com"];

const CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

function jsonResponse(body: unknown, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json", ...CORS_HEADERS },
    });
}

const QUOTE_TOOL = {
    name: "return_quote",
    description: "The marked words from the book page, exactly as printed.",
    input_schema: {
        type: "object",
        properties: {
            found: { type: "boolean", description: "false when nothing on the page is marked and it is not a short passage" },
            parts: {
                type: "array",
                description: "Each separately marked part, in reading order, word for word",
                items: { type: "string" },
            },
            book_title: { type: ["string", "null"], description: "Only when the book's title is printed on this page (a running header or footer); otherwise null" },
            author: { type: ["string", "null"], description: "Only when the author's name is printed on this page (a running header or footer); otherwise null" },
        },
        required: ["found", "parts"],
    },
};

const PROMPT =
    "This is a photo of a page from a book (printed text; it may be at an angle, curved near the spine, or partly in shadow). " +
    "The reader marked the part they love: underlined it, highlighted it with a marker, circled it, put brackets or a line " +
    "in the margin next to it, or is pointing at it with a finger or a pen.\n" +
    "Return ONLY the marked words, exactly as printed: the same language and script (never translate), the same spelling " +
    "and punctuation, no words added or left out. Join a sentence that continues onto the next line into one line and remove " +
    "a hyphen that only splits a word at the end of a line. If the marking starts or ends in the middle of a sentence, keep " +
    "exactly what is marked. If several separate parts are marked, return each as its own item in reading order.\n" +
    "If nothing is marked but the photo shows only a short passage (up to about three sentences), return that passage as one item. " +
    "If nothing is marked and the photo shows a whole page, return found: false and an empty list - never choose a sentence yourself.\n" +
    "book_title and author: only when they are printed on this page itself (a running header or footer); never guess.\n" +
    "Fill the return_quote tool.";

// deno-lint-ignore no-explicit-any
function cleanText(v: any, max: number): string {
    return typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";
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
        if (!(await aiRateOk(supabase, userId, "scan-book-quote"))) return jsonResponse({ error: "rate_limited" }, 429);

        const body = await req.json().catch(() => ({}));
        const image = typeof body.image === "string" ? body.image.replace(/^data:[^,]*,/, "") : "";
        const mediaType = typeof body.media_type === "string" ? body.media_type.toLowerCase() : "";
        if (!image || !MEDIA_TYPES.includes(mediaType) || !/^[A-Za-z0-9+/=\s]+$/.test(image)) return jsonResponse({ error: "bad_image" }, 400);
        if (Math.floor(image.replace(/\s/g, "").length * 3 / 4) > MAX_IMAGE_BYTES) return jsonResponse({ error: "too_big" }, 413);

        // 🤖 המכסה החודשית המשותפת (ר' _shared/ai-allowance.ts). New Me / Nourish+ כולל פרימיום
        const plan = await aiPlanFor(supabase, userId, DEV_SUPERUSER_EMAILS.includes(userEmail));
        const { data: usageRow } = await supabase
            .from("user_ai_usage")
            .select("homework_photo_lifetime_used")
            .eq("user_id", userId)
            .maybeSingle();
        const lifetimeUsed = usageRow?.homework_photo_lifetime_used || 0;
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
                max_tokens: 1500,
                messages: [{
                    role: "user",
                    content: [
                        { type: "image", source: { type: "base64", media_type: mediaType, data: image.replace(/\s/g, "") } },
                        { type: "text", text: PROMPT },
                    ],
                }],
                tools: [QUOTE_TOOL],
                // Sonnet 5.5 answers 400 to a forced tool ("tool"/"any") - "auto" + the prompt's "Fill the return_quote tool"
                tool_choice: { type: "auto" },
            }),
        });

        if (!anthropicRes.ok) {
            await noteAiProviderError(supabase, "scan-book-quote", anthropicRes.clone());
            return jsonResponse({ error: "ai_provider_error" }, 502);
        }

        const anthropicJson = await anthropicRes.json();
        // deno-lint-ignore no-explicit-any
        const toolUseBlock = (anthropicJson.content || []).find((b: any) => b.type === "tool_use");
        if (!toolUseBlock) return jsonResponse({ error: "no_extraction" }, 502);
        const input = toolUseBlock.input || {};
        const parts = (Array.isArray(input.parts) ? input.parts : []).map((p: unknown) => cleanText(p, MAX_QUOTE)).filter(Boolean).slice(0, MAX_PARTS);
        if (input.found === false || !parts.length) return jsonResponse({ error: "no_quote" });

        if (gate.freeTry) {
            await supabase.from("user_ai_usage").upsert(
                { user_id: userId, username: userData.user.email, homework_photo_lifetime_used: lifetimeUsed + 1 },
                { onConflict: "user_id" },
            );
        } else {
            await aiSpend(supabase, userId, plan, "ai");
        }

        return jsonResponse({ ok: true, parts, book_title: cleanText(input.book_title, 200) || null, author: cleanText(input.author, 120) || null });
    } catch (err) {
        await noteAiCrash(supabase, "scan-book-quote", err);
        return jsonResponse({ error: "server_error", detail: redactKey(String(err)) }, 500);
    }
});
