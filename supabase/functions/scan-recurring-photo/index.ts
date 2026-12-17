// Supabase Edge Function: scan-recurring-photo
//
// "📷 מתמונות" in the budget's recurring expenses (her ask 2026-12-17: "ai בתקציב מתמונה אחת עד 10 תמונות של לדוגמא
// הוראות קבע או תשלומים קבועים וככה זה יהיה מהר יותר"): 1-10 photos / screenshots / PDFs of standing orders or
// installment plans (a bank's standing-orders page, a card's installments list, a statement) become a list of recurring
// expenses. Nothing is saved here: the app shows what was read, the person unchecks or fixes what they want, then adds it.
//   in:  { files: [{ base64, mediaType }] (1-10 images or PDFs), language }
//   out: { ok: true, items: [{ name, amount, kind, installment_current, installment_total, total_amount, category, source, card_last4 }] }
//        card_last4 = ONLY the last 4 digits of the card when shown (her ask 2026-12-17: "שישמור רק את 4 הספרות האחרונות") - never more
//        { error: "no_items" } when the files have no recurring charge in them (not counted)
//   mode "cards" (her ask 2026-12-17: "רציתי את זה בתמונה של AI ... אפילו כמה כרטיסים בשורה עם כל ההסברים שיכניסו ישר"):
//        in:  { mode: "cards", files, language } - a screenshot of a bank / card app's cards screen, a statement, a list of cards
//        out: { ok: true, cards: [{ name, last4, credit_limit }] } - last4 = ONLY the last 4 digits, never more; { error: "no_cards" }
//        Same limits and the same two free reads as above (one counter for the budget's photo reading)
//
// Limits: TWO free reads for life for everyone (user_ai_usage.recurring_scan_lifetime_used; her words "2 ניסיונות סך הכל
// ... ואז פשוט לשלם פרימיום כרגיל"). Premium (or Nourish+) uses one action of the monthly AI allowance shared by every
// AI tool (_shared/ai-allowance.ts). A try counts only when something was read.
//
// Deploy: ./supabase.exe functions deploy scan-recurring-photo

import { createClient } from "npm:@supabase/supabase-js@2";
import { aiRateOk } from "../_shared/rate-limit.ts";
import { aiGate, aiPlanFor, aiSpend } from "../_shared/ai-allowance.ts";
import { anthropicKey, noteAiCrash, noteAiProviderError, redactKey } from "../_shared/ai-alert.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANTHROPIC_API_KEY = anthropicKey();
// the model that reads receipts, workout pages and appointment photos (printed and handwritten text)
const ANTHROPIC_MODEL = Deno.env.get("ANTHROPIC_MODEL") || "claude-sonnet-5-5";

const FREE_LIFETIME_LIMIT = 2;
const MAX_FILES = 10;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;   // the AI's own limit for one image (the app shrinks photos before sending)
const MAX_PDF_BYTES = 10 * 1024 * 1024;
const MAX_ITEMS = 60;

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
// the expense categories of the app (FINANCE_CATEGORIES.expense)
const CATEGORIES = ["food", "transport", "housing", "bills", "shopping", "health", "entertainment", "work", "other"];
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

const READ_TOOL = {
    name: "read_recurring",
    description: "The recurring charges in the files: standing orders / subscriptions / direct debits (no end) and installment plans (a known number of payments).",
    input_schema: {
        type: "object",
        properties: {
            found: { type: "boolean", description: "false when the files show no standing order, subscription or installment plan at all." },
            items: {
                type: "array",
                items: {
                    type: "object",
                    properties: {
                        name: { type: "string", description: "Who is paid / what it is, as written (e.g. 'חברת החשמל', 'Netflix', 'ביטוח רכב'), in its own language, never translated. Never a card, account or ID number." },
                        kind: { type: "string", enum: ["standing", "installment"], description: "installment = a purchase or loan paid in a known number of payments (e.g. 'תשלום 3 מתוך 12', '3/12', 'payment 3 of 12', '12 תשלומים'); standing = a standing order, direct debit or subscription that repeats with no set end." },
                        amount: { type: ["number", "null"], description: "ONE monthly charge as a plain number, no currency (e.g. 129.9). For an installment shown only as a total and a number of payments: total / number of payments. null when it cannot be read." },
                        installment_current: { type: ["integer", "null"], description: "installment only: the number of the payment shown (the 3 in '3 of 12'); null when only the total count is shown." },
                        installment_total: { type: ["integer", "null"], description: "installment only: how many payments in all (the 12 in '3 of 12')." },
                        total_amount: { type: ["number", "null"], description: "installment only: the full price / loan sum when written; else null." },
                        category: { type: ["string", "null"], enum: [...CATEGORIES, null], description: "The closest category: food, transport (car, fuel, public transport), housing (rent, mortgage, house committee), bills (electricity, water, gas, phone, internet, TV, municipal tax, insurance), shopping, health (health fund, medicine, pharmacy), entertainment (streaming, games, gym clubs), work, other." },
                        source: { type: ["string", "null"], description: "The bank or card name when written (e.g. 'Visa', 'Max', 'בנק לאומי'), WITHOUT any digits of a card or account number; null when not shown." },
                        card_last4: { type: ["string", "null"], description: "ONLY the last 4 digits of the card this charge goes on, when the file shows them (e.g. '**** 1234', 'כרטיס המסתיים ב-1234', 'ending 1234', a card header above the lines). Exactly 4 digits, never more digits of the card. null when not shown." },
                    },
                    required: ["name", "kind", "amount", "installment_current", "installment_total", "total_amount", "category", "source", "card_last4"],
                },
            },
        },
        required: ["found", "items"],
    },
};

// 🏦 mode "cards": the person's payment cards - name, ONLY the last 4 digits, credit limit
const READ_CARDS_TOOL = {
    name: "read_cards",
    description: "The payment cards (credit / debit / charge cards) shown in the files.",
    input_schema: {
        type: "object",
        properties: {
            found: { type: "boolean", description: "false when the files show no payment card at all." },
            cards: {
                type: "array",
                items: {
                    type: "object",
                    properties: {
                        name: { type: ["string", "null"], description: "The card's name as written - issuer, brand, card type or nickname (e.g. 'ויזה כאל', 'Max Gold', 'Isracard', 'Amex Platinum'), never translated, WITHOUT any digits of the card number. null when no name is shown." },
                        last4: { type: ["string", "null"], description: "ONLY the last 4 digits of the card number when shown (e.g. '•••• 1234', 'מסתיים ב-1234', 'ending 1234'). Exactly 4 digits, never more. null when not shown." },
                        credit_limit: { type: ["number", "null"], description: "The card's credit limit / credit line (מסגרת, מסגרת אשראי, credit limit) as a plain number with no currency sign or separators (e.g. 15000). NOT the used amount alone, NOT the available amount alone, NOT a bill. null when not shown." },
                    },
                    required: ["name", "last4", "credit_limit"],
                },
            },
        },
        required: ["found", "cards"],
    },
};

function cardsPromptText(count: number, lang: string): string {
    return (count > 1 ? `These ${count} files are photos or screenshots of the same person's cards, possibly overlapping. ` : "") +
        "The files show payment cards - a bank's or card company's cards screen, a statement header, a list of cards, or a photo of a card. " +
        "Fill the read_cards tool with every card in them.\n\n" +
        "Rules:\n" +
        "- One entry per card. The same card seen twice (same last 4 digits, or the same name with no digits) is listed ONCE.\n" +
        "- last4 = ONLY the last 4 digits of the card number. Never copy more digits of a card number, the expiry date, the security code, the cardholder's name, an account number or an ID number anywhere.\n" +
        "- credit_limit = the card's limit / credit line. If the screen shows both the used amount and the available amount but no limit, credit_limit = used + available. Never the used amount alone, the available amount alone, or a bill.\n" +
        "- name = short, as written (issuer, brand, card type, or the person's nickname for it), never translated.\n" +
        "- Skip phone or app chrome (clock, battery, buttons, ads), single transactions and totals rows.\n" +
        "- If a word or number is illegible, leave that field null rather than guessing.\n" +
        `- The app is in ${LANG_NAMES[lang] || "English"}; that changes nothing above - names stay as written.\n` +
        "- No payment card in the files at all: found false and an empty cards list.";
}

function promptText(count: number, lang: string): string {
    return (count > 1 ? `These ${count} files are photos or screenshots of the same person's recurring charges, possibly overlapping. ` : "") +
        "The file shows recurring charges - a bank's standing-orders / direct-debits page, a credit card's installments list, " +
        "a statement, a subscriptions screen, or a handwritten list. Fill the read_recurring tool with every recurring charge in it.\n\n" +
        "Rules:\n" +
        "- One line = one charge. The same charge seen in two files (overlapping screenshots) is listed ONCE.\n" +
        "- Keep only recurring charges: standing orders, direct debits, subscriptions, and payments of an installment plan or loan. " +
        "Skip one-time purchases that show no sign of repeating or of installments, refunds, incoming money, balances, totals rows, fees summaries, and phone or app chrome (clock, battery, buttons, ads).\n" +
        "- A page titled standing orders / הוראות קבע / direct debits: every line on it is kind 'standing' unless the line itself shows installments.\n" +
        "- 'תשלום 3 מתוך 12', '3/12', '3 of 12' = installment, current 3, total 12. '1,800 ב-4 תשלומים' = installment, total_amount 1800, installment_total 4, amount 450, current null.\n" +
        "- amount is one monthly charge, a plain positive number: no currency sign, no thousands separators. Never a total of several lines.\n" +
        "- name is short and as written (the payee or the purchase), never translated; leave out reference numbers, dates and card or account digits.\n" +
        "- Never copy a card number, an account number, an ID number or a full address anywhere. The ONE exception: card_last4 = the last 4 digits of the card a charge goes on, when shown (a card header like 'ויזה **** 1234' applies to the lines under it).\n" +
        "- If a word or number is illegible, leave that field null rather than guessing.\n" +
        `- The app is in ${LANG_NAMES[lang] || "English"}; that changes nothing above - names stay as written.\n` +
        "- No recurring charge in the files at all: found false and an empty items list.";
}

// deno-lint-ignore no-explicit-any
const int = (v: any, lo: number, hi: number): number | null => {
    const n = Math.round(Number(v));
    return v == null || !Number.isFinite(n) || n < lo ? null : Math.min(hi, n);
};
// deno-lint-ignore no-explicit-any
const money = (v: any): number | null => {
    const n = Number(v);
    return v == null || !Number.isFinite(n) || n <= 0 ? null : Math.min(10_000_000, Math.round(n * 100) / 100);
};
// a card / account number that slipped into a text field - never kept
const stripDigits = (s: string) => s.replace(/\d[\d\s-]{5,}\d/g, "").replace(/\s+/g, " ").trim();

// deno-lint-ignore no-explicit-any
function cleanCards(list: any): unknown[] {
    const seen = new Set<string>();
    // deno-lint-ignore no-explicit-any
    return (Array.isArray(list) ? list : []).map((x: any) => {
        // only the last 4 digits - anything else (a longer number, letters) is dropped
        const last4 = typeof x?.last4 === "string" && /^\d{4}$/.test(x.last4.trim()) ? x.last4.trim() : null;
        let name = x?.name ? stripDigits(String(x.name)) : "";
        // "ויזה •••• 1234" - the digits are kept only in last4
        name = name.replace(/[\s•*·.\-–]*\d{4}\s*$/, "").replace(/[\s•*·.\-–]+$/, "").trim().slice(0, 40);
        const limit = money(x?.credit_limit);
        if (!name && !last4) return null;
        const key = last4 || `n:${name.toLowerCase()}`;
        if (seen.has(key)) return null;
        seen.add(key);
        return { name: name || null, last4, credit_limit: limit };
    }).filter(Boolean).slice(0, 20);
}

// deno-lint-ignore no-explicit-any
function cleanItems(list: any): unknown[] {
    const seen = new Set<string>();
    // deno-lint-ignore no-explicit-any
    return (Array.isArray(list) ? list : []).map((x: any) => {
        const name = stripDigits(String(x?.name || "")).slice(0, 60);
        if (!name) return null;
        let total = int(x?.installment_total, 2, 120);
        const installment = x?.kind === "installment" && !!total;
        if (!installment) total = null;
        let current = installment ? int(x?.installment_current, 1, 120) : null;
        if (current != null && total != null && current > total) current = null;
        const totalAmount = installment ? money(x?.total_amount) : null;
        let amount = money(x?.amount);
        if (amount == null && installment && totalAmount != null && total) amount = Math.round((totalAmount / total) * 100) / 100;
        const source = x?.source ? stripDigits(String(x.source)).slice(0, 40) || null : null;
        const category = CATEGORIES.includes(x?.category) ? x.category : null;
        // only the last 4 digits - anything else (a longer number, letters) is dropped
        const last4 = typeof x?.card_last4 === "string" && /^\d{4}$/.test(x.card_last4.trim()) ? x.card_last4.trim() : null;
        const key = `${name.toLowerCase()}|${amount ?? ""}|${total ?? ""}|${last4 ?? ""}`;
        if (seen.has(key)) return null;
        seen.add(key);
        return { name, kind: installment ? "installment" : "standing", amount, installment_current: current, installment_total: total, total_amount: totalAmount, category, source, card_last4: last4 };
    }).filter(Boolean).slice(0, MAX_ITEMS);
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
        if (!(await aiRateOk(supabase, userId, "scan-recurring-photo"))) return jsonResponse({ error: "rate_limited" }, 429);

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
        const cardsMode = body.mode === "cards";

        // 🤖 המכסה החודשית המשותפת (ר' _shared/ai-allowance.ts). New Me / Nourish+ כולל פרימיום
        const plan = await aiPlanFor(supabase, userId, DEV_SUPERUSER_EMAILS.includes(userEmail));
        const { data: usageRow } = await supabase
            .from("user_ai_usage")
            .select("recurring_scan_lifetime_used")
            .eq("user_id", userId)
            .maybeSingle();
        const lifetimeUsed = usageRow?.recurring_scan_lifetime_used || 0;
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
                max_tokens: 6000,
                messages: [{ role: "user", content: [...blocks, { type: "text", text: cardsMode ? cardsPromptText(raw.length, lang) : promptText(raw.length, lang) }] }],
                tools: [cardsMode ? READ_CARDS_TOOL : READ_TOOL],
                // Sonnet 5.5 answers 400 to a forced tool ("tool"/"any") - "auto" + the prompt's "Fill the read_recurring tool"
                tool_choice: { type: "auto" },
            }),
        });

        if (!anthropicRes.ok) {
            await noteAiProviderError(supabase, "scan-recurring-photo", anthropicRes.clone());
            return jsonResponse({ error: "ai_provider_error" }, 502);
        }

        const anthropicJson = await anthropicRes.json();
        // deno-lint-ignore no-explicit-any
        const toolUseBlock = (anthropicJson.content || []).find((b: any) => b.type === "tool_use");
        if (!toolUseBlock) return jsonResponse({ error: "no_extraction" }, 502);
        const input = toolUseBlock.input || {};
        const items = cardsMode ? [] : cleanItems(input.items);
        const cards = cardsMode ? cleanCards(input.cards) : [];
        if (cardsMode && (input.found === false || !cards.length)) return jsonResponse({ error: "no_cards" });
        if (!cardsMode && (input.found === false || !items.length)) return jsonResponse({ error: "no_items" });

        if (gate.freeTry) {
            await supabase.from("user_ai_usage").upsert(
                { user_id: userId, username: userData.user.email, recurring_scan_lifetime_used: lifetimeUsed + 1 },
                { onConflict: "user_id" },
            );
        } else {
            await aiSpend(supabase, userId, plan, "ai");
        }

        const triesUsed = gate.freeTry ? lifetimeUsed + 1 : null;
        return jsonResponse(cardsMode ? { ok: true, cards, triesUsed } : { ok: true, items, triesUsed });
    } catch (err) {
        await noteAiCrash(supabase, "scan-recurring-photo", err);
        return jsonResponse({ error: "server_error", detail: redactKey(String(err)) }, 500);
    }
});
