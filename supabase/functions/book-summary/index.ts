// Supabase Edge Function: book-summary
//
// "📚 Recommended books" (books-recs.js): tapping a book turns it over to its back, with a short description of what the
// book is about, in the app's language (her request 2026-12-15: "summary about the book, each language in its own
// language"). A real back cover isn't available anywhere, so the description is written once by AI for each book and
// language, saved in public.book_summaries (shared by everyone, nothing about the user in it) and from then on comes
// straight from there. Only the books in the list (../_shared/book-recs.ts) - nothing else can be asked for.
// Not counted in the monthly AI allowance: it's the app's own text about its own list, written once for everyone.
//
// Body: { title, author, lang }  →  { summary }   ("" when the model doesn't know the book well enough)
// Deploy: supabase functions deploy book-summary   (JWT verified by the gateway - logged-in users only)

import { createClient } from "npm:@supabase/supabase-js@2";
import { aiRateOk } from "../_shared/rate-limit.ts";
import { anthropicKey, noteAiCrash, noteAiProviderError, redactKey } from "../_shared/ai-alert.ts";
import { BOOK_REC_KEYS } from "../_shared/book-recs.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANTHROPIC_API_KEY = anthropicKey();
const ANTHROPIC_MODEL = Deno.env.get("BOOK_SUMMARY_MODEL") || "claude-sonnet-5-5";

const LANGUAGES: Record<string, string> = {
    he: "Hebrew", en: "English", es: "Spanish", fr: "French", ar: "Arabic", ru: "Russian", de: "German", pt: "Portuguese (Brazil)",
    ja: "Japanese", zh: "Simplified Chinese", hi: "Hindi", ko: "Korean", tr: "Turkish", id: "Indonesian", it: "Italian", vi: "Vietnamese",
    pl: "Polish", th: "Thai", ur: "Urdu", bn: "Bengali", sw: "Swahili", uk: "Ukrainian", el: "Greek", nl: "Dutch", ca: "Catalan",
    ro: "Romanian", yo: "Yoruba", sv: "Swedish", nb: "Norwegian Bokmål", da: "Danish", cs: "Czech", hu: "Hungarian", fi: "Finnish",
};

const CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

function jsonResponse(body: unknown, status = 200) {
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...CORS_HEADERS } });
}
const clean = (s: unknown, n: number) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);

function promptFor(title: string, author: string, lang: string): string {
    const language = LANGUAGES[lang];
    return `You write the short text on the back of a recommended book in a personal-growth app.\n` +
        `The book: "${title}" by ${author}.\n\n` +
        `Write it in ${language}: 2 or 3 sentences, at most 320 characters - what the book is about, its main idea, and who or ` +
        `which situation it can help.\n` +
        `Rules:\n` +
        `- Only what you know well about this specific book. No quotes, no invented numbers, studies or chapter names.\n` +
        `- Write about the book in the third person; never address the reader ("you").\n` +
        `- Warm and plain, no marketing words: no "must-read", "life-changing", "perfect" or their translations.\n` +
        `- Don't repeat the title or the author's name - they are shown right above the text.\n` +
        `- Plain text only: no markdown, no quotation marks around the text, no line breaks.\n` +
        (lang === "he" ? `- In Hebrew never use gendered forms addressed to the reader; describe the book, not the reader.\n` : "") +
        (lang === "ar" ? `- In Arabic, when a person is mentioned in general, use the masculine generic form.\n` : "") +
        `If you don't know this specific book well enough to describe it accurately, reply with exactly: UNKNOWN`;
}

Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS_HEADERS });
    if (req.method !== "POST") return jsonResponse({ error: "method_not_allowed" }, 405);
    try {
        const jwt = (req.headers.get("Authorization") || "").replace("Bearer ", "");
        const { data: userData, error: userError } = await supabase.auth.getUser(jwt);
        if (userError || !userData?.user) return jsonResponse({ error: "unauthorized" }, 401);

        const body = await req.json().catch(() => ({}));
        const title = clean(body?.title, 200), author = clean(body?.author, 160);
        const lang = LANGUAGES[String(body?.lang || "")] ? String(body.lang) : "en";
        const key = `${title}|${author}`.toLowerCase();
        if (!BOOK_REC_KEYS.has(key)) return jsonResponse({ error: "unknown_book" }, 400);

        // written already (by anyone) - straight from the table
        const { data: row } = await supabase.from("book_summaries").select("summary").eq("book_key", key).eq("lang", lang).maybeSingle();
        if (row) return jsonResponse({ summary: row.summary || "" });

        if (!(await aiRateOk(supabase, userData.user.id, "book-summary", 20, 60))) return jsonResponse({ error: "rate_limited" }, 429);
        const res = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: { "x-api-key": ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
            // 2000, not 600: on 2026-12-15 every book came back empty and nothing was saved - the answer was most likely cut
            // (max_tokens) before the text, in every language
            body: JSON.stringify({ model: ANTHROPIC_MODEL, max_tokens: 2000, messages: [{ role: "user", content: promptFor(title, author, lang) }] }),
        });
        if (!res.ok) {
            await noteAiProviderError(supabase, "book-summary", res.clone());
            return jsonResponse({ error: "ai_provider_error" }, 502);
        }
        const json = await res.json();
        const stop = String(json?.stop_reason || "");
        // a refusal or an answer that came out cut isn't saved and isn't "no description": the app shows "couldn't load"
        // and asks again on the next tap
        if (stop === "refusal" || stop === "max_tokens") return jsonResponse({ error: "no_summary", why: stop }, 502);
        let text = (json?.content || []).filter((b: any) => b?.type === "text").map((b: any) => b.text).join(" ");
        text = clean(text.replace(/^["'“”«»„]+|["'“”«»„]+$/g, "").replace(/[*_#`]/g, ""), 600);
        const summary = /^UNKNOWN\b/i.test(text) || text.length < 40 ? "" : text;
        const { error: saveErr } = await supabase.from("book_summaries").upsert({ book_key: key, lang, summary }, { onConflict: "book_key,lang", ignoreDuplicates: true });
        return jsonResponse(saveErr ? { summary, why: "not_saved" } : { summary });
    } catch (err) {
        await noteAiCrash(supabase, "book-summary", err);
        return jsonResponse({ error: "server_error", detail: redactKey(String(err)) }, 500);
    }
});
