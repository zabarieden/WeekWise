// Supabase Edge Function: inbound-email
//
// ✉️ "חשבוניות מהמייל" (אושר בתוכנית 2026-12-08): לכל משתמש כתובת אישית <token>@inbox.not10.ai. Resend מקבל את המייל
// ושולח לכאן webhook מסוג email.received (רק פרטים, בלי הקבצים). כאן:
//   1. בודקים את החתימה (Svix) - בלי חתימה נכונה לא עושים כלום;
//   2. מוצאים את המשתמש לפי ה-token (גם בהעברה אוטומטית, שבה הכתובת שלנו נמצאת רק ב-received_for);
//   3. הקבצים המצורפים (צילום או PDF, עד 10MB, עד 5 במייל) נשמרים בתיקייה הפרטית receipt-files/<user>/mail-...
//      ושורה ב-receipt_inbox. מייל בלי קובץ מתאים - שורה בלי קובץ, ועם הטקסט של המייל (אושר 2026-12-08: קבלות של
//      חנויות באינטרנט מגיעות לרוב בלי PDF), כדי שאפשר יהיה לקרוא אותו באפליקציה ו"מילוי אוטומטי מהמסמך" יקרא אותו.
// במייל עם קובץ - הטקסט לא נשמר. ממייל האישור של Gmail (כשמגדירים העברה אוטומטית) נשמר רק הקוד, כדי שהאפליקציה תציג אותו.
// שום דבר לא נכנס לחשבוניות בלי "הוספה" ו"שמירה" של המשתמש באפליקציה.
//
// Deploy: ./supabase.exe functions deploy inbound-email --no-verify-jwt
// (Resend never sends a Supabase JWT; the Svix signature is the gate.)
// Secrets: RESEND_WEBHOOK_SECRET (the webhook's signing secret, whsec_...), and a Resend key that can read
// received emails: RESEND_INBOUND_KEY if set, otherwise RESEND_API_KEY.

import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
// .trim() on every secret: a value pasted in the dashboard often carries a trailing newline
const WEBHOOK_SECRET = (Deno.env.get("RESEND_WEBHOOK_SECRET") ?? "").trim();
const RESEND_KEY = (Deno.env.get("RESEND_INBOUND_KEY") ?? "").trim() || (Deno.env.get("RESEND_API_KEY") ?? "").trim();
const INBOX_DOMAIN = "inbox.not10.ai";
const GMAIL_FROM = "forwarding-noreply@google.com";
const BUCKET = "receipt-files";
const MAX_BYTES = 10 * 1024 * 1024;
const MAX_FILES = 5;
// spam guard: at most 30 emails a day and 200 waiting items per user
const DAY_CAP = 30;
const PENDING_CAP = 200;

const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// the same types the bucket accepts (and "מילוי אוטומטי מהמסמך" reads, except HEIC)
const TYPE_EXT: Record<string, string> = {
    "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif",
    "image/heic": "heic", "image/heif": "heif", "application/pdf": "pdf",
};
const EXT_TYPE: Record<string, string> = {
    jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif",
    heic: "image/heic", heif: "image/heif", pdf: "application/pdf",
};

// <svix>
// Svix signature (Standard Webhooks): HMAC-SHA256 over `${id}.${timestamp}.${rawBody}`, keyed with the base64 part of
// the secret after "whsec_", base64 output; the header is a space-separated list of "v1,<sig>". 5 minutes tolerance
const SVIX_TOLERANCE_SEC = 5 * 60;
function svixB64ToBytes(b64: string): Uint8Array {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
}
function svixBytesToB64(bytes: Uint8Array): string {
    let s = "";
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s);
}
function svixSafeEqual(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    let d = 0;
    for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return d === 0;
}
async function verifySvix(raw: string, id: string, ts: string, sigHeader: string, secret: string, nowSec: number): Promise<boolean> {
    // without the secret anyone could fill a user's list - refuse everything instead
    if (!secret || !id || !ts || !sigHeader) return false;
    const t = Number(ts);
    if (!Number.isFinite(t) || Math.abs(nowSec - t) > SVIX_TOLERANCE_SEC) return false;
    let keyBytes: Uint8Array;
    try { keyBytes = svixB64ToBytes(secret.startsWith("whsec_") ? secret.slice(6) : secret); } catch { return false; }
    const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${id}.${ts}.${raw}`)));
    const want = svixBytesToB64(mac);
    return sigHeader.split(" ").some((part) => {
        const comma = part.indexOf(",");
        return comma > 0 && part.slice(0, comma) === "v1" && svixSafeEqual(part.slice(comma + 1), want);
    });
}
// </svix>

const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });

// "Name <a@b.c>" or "a@b.c" → "a@b.c"
function bareAddr(s: unknown): string {
    const str = String(s ?? "");
    const m = str.match(/<([^>]+)>/);
    return (m ? m[1] : str).trim().toLowerCase();
}

async function resendGet(path: string): Promise<any> {
    if (!RESEND_KEY) throw new Error("no Resend key");
    const r = await fetch(`https://api.resend.com${path}`, { headers: { Authorization: `Bearer ${RESEND_KEY}` } });
    // a key without permission to read received emails: fail, so Resend retries after the key is fixed
    if (!r.ok) throw new Error(`Resend ${r.status} on ${path.split("?")[0].replace(/[0-9a-f-]{20,}/gi, "<id>")}`);
    return await r.json();
}

function fileType(a: any): string | null {
    const ct = String(a?.content_type || "").toLowerCase().split(";")[0].trim();
    if (ct === "image/jpg" || ct === "image/pjpeg") return "image/jpeg";
    if (TYPE_EXT[ct]) return ct;
    const ext = (String(a?.filename || "").toLowerCase().match(/\.([a-z0-9]+)$/) || [])[1] || "";
    return EXT_TYPE[ext] || null;
}

function cleanName(name: unknown, ext: string): string {
    const n = String(name ?? "").replace(/[\u0000-\u001f\u007f/\\]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 200);
    return n || `document.${ext}`;
}

// Gmail's confirmation: "(#123456789) Gmail Forwarding Confirmation - ..." (the code is in the subject in every
// language); otherwise the first 9-digit number in the body
async function gmailCode(emailId: string, subject: string): Promise<string | null> {
    const m = subject.match(/\(#\s*(\d{4,12})\)/);
    if (m) return m[1];
    const e = await resendGet(`/emails/receiving/${encodeURIComponent(emailId)}`);
    const text = `${e?.text || ""} ${String(e?.html || "").replace(/<[^>]+>/g, " ")}`;
    const m2 = text.match(/(?:^|\D)(\d{9})(?:\D|$)/);
    return m2 ? m2[1] : null;
}

// --- 📝 the text of an email with no file: the longer of its text part and its HTML turned into lines ---
const BODY_MAX = 20000;
const ENTITIES: Record<string, string> = {
    nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", ndash: "–", mdash: "—", hellip: "…", euro: "€",
    pound: "£", yen: "¥", cent: "¢", copy: "©", reg: "®", trade: "™", laquo: "«", raquo: "»", ldquo: "“", rdquo: "”",
    lsquo: "‘", rsquo: "’", bdquo: "„", middot: "·", bull: "•", times: "×", shekel: "₪", zwnj: "", zwj: "", shy: "",
    lrm: "", rlm: "", ensp: " ", emsp: " ", thinsp: " ",
};
function decodeEntities(s: string): string {
    return s.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,8});/gi, (m, e: string) => {
        if (e[0] === "#") {
            const cp = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
            return cp > 0 && cp < 0x110000 ? String.fromCodePoint(cp) : " ";
        }
        const v = ENTITIES[e.toLowerCase()];
        return v !== undefined ? v : m;
    });
}
function htmlToText(html: string): string {
    return decodeEntities(html
        .replace(/<(script|style|head|title|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
        .replace(/<!--[\s\S]*?-->/g, " ")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/(p|div|tr|li|h[1-6]|table|section|article|header|footer|blockquote|ul|ol)\s*>/gi, "\n")
        .replace(/<\/(td|th)\s*>/gi, "  ")
        .replace(/<[^>]+>/g, " "));
}
// invisible "preview" padding (zero-width marks, soft hyphens) out - ZWNJ/ZWJ only next to a space, since inside a
// word (Urdu, Hindi, emoji) they matter; spaces collapsed; at most one empty line in a row
function cleanBody(s: string): string {
    return s.replace(/\r\n?/g, "\n")
        .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f­͏ᅟᅠ឴឵᠎​‪-‮⁠-⁤ㅤ﻿ﾠ]/g, "")
        .replace(/(^|[\s ])[‌‍]+/g, "$1")
        .replace(/[‌‍]+(?=[\s ]|$)/g, "")
        .replace(/[ \t  -   　]+/g, " ")
        .split("\n").map((l) => l.trim()).join("\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim()
        .slice(0, BODY_MAX);
}
function bodyOf(e: { text?: unknown; html?: unknown } | null | undefined): string | null {
    const plain = cleanBody(String(e?.text ?? ""));
    const fromHtml = e?.html ? cleanBody(htmlToText(String(e.html))) : "";
    const best = fromHtml.length > plain.length ? fromHtml : plain;
    return best || null;
}

async function countRows(userId: string, sinceIso?: string): Promise<number> {
    let q = sb.from("receipt_inbox").select("id", { count: "exact", head: true }).eq("user_id", userId);
    if (sinceIso) q = q.gte("created_at", sinceIso);
    const { count, error } = await q;
    if (error) throw error;
    return count ?? 0;
}

// one email → the user's list (files in the private folder + rows)
async function take(userId: string, d: any): Promise<string> {
    const emailId = String(d.email_id);
    // a retry of an email that is already in
    const { count: seen, error: seenErr } = await sb.from("receipt_inbox").select("id", { count: "exact", head: true })
        .eq("user_id", userId).eq("email_id", emailId);
    if (seenErr) throw seenErr;
    if (seen) return "dup";
    const [today, pending] = await Promise.all([countRows(userId, new Date(Date.now() - 86400000).toISOString()), countRows(userId)]);
    if (today >= DAY_CAP || pending >= PENDING_CAP) return "cap";
    const meta = {
        user_id: userId,
        email_id: emailId,
        from_addr: bareAddr(d.from).slice(0, 200) || null,
        subject: String(d.subject ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, 200) || null,
        received_at: d.created_at || new Date().toISOString(),
    };
    const listed = Array.isArray(d.attachments) && d.attachments.length
        ? await resendGet(`/emails/receiving/${encodeURIComponent(emailId)}/attachments?limit=100`)
        : { data: [] };
    // logos and signatures (small inline pictures) are not documents
    const files = (Array.isArray(listed?.data) ? listed.data : [])
        .map((a: any) => ({ a, type: fileType(a) }))
        .filter(({ a, type }: any) => type && a.download_url && Number(a.size || 0) <= MAX_BYTES
            && !(a.content_disposition === "inline" && Number(a.size || 0) < 40000))
        .slice(0, MAX_FILES);
    let n = 0;
    for (const { a, type } of files) {
        const res = await fetch(a.download_url);
        if (!res.ok) continue;
        const buf = new Uint8Array(await res.arrayBuffer());
        if (!buf.length || buf.length > MAX_BYTES) continue;
        const ext = TYPE_EXT[type];
        // flat in the user's folder (delete-account clears <user>/ without going into sub-folders)
        const path = `${userId}/mail-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
        const up = await sb.storage.from(BUCKET).upload(path, buf, { contentType: type, upsert: false });
        if (up.error) { console.error("inbound-email upload:", up.error.message); continue; }
        const ins = await sb.from("receipt_inbox").insert({
            ...meta, attachment_id: String(a.id || `n${n}`), file_path: path,
            file_name: cleanName(a.filename, ext), file_type: type, file_size: buf.length,
        });
        if (ins.error) { await sb.storage.from(BUCKET).remove([path]); continue; }
        n++;
    }
    if (!n) {
        // no file → keep the email's text, so it can be read in the app (and by "מילוי אוטומטי מהמסמך" when tapped)
        let body_text: string | null = null;
        try { body_text = bodyOf(await resendGet(`/emails/receiving/${encodeURIComponent(emailId)}`)); }
        catch (e) { console.error("inbound-email body:", e instanceof Error ? e.message : String(e)); }
        const ins = await sb.from("receipt_inbox").insert({ ...meta, attachment_id: "", body_text });
        if (ins.error && ins.error.code !== "23505") throw ins.error;
    }
    return n ? `files:${n}` : "nofile";
}

Deno.serve(async (req) => {
    if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
    const raw = await req.text();
    if (raw.length > 512 * 1024) return new Response("Too large", { status: 413 });
    const h = req.headers;
    const ok = await verifySvix(
        raw,
        h.get("svix-id") ?? h.get("webhook-id") ?? "",
        h.get("svix-timestamp") ?? h.get("webhook-timestamp") ?? "",
        h.get("svix-signature") ?? h.get("webhook-signature") ?? "",
        WEBHOOK_SECRET,
        Math.floor(Date.now() / 1000),
    );
    if (!ok) return new Response("Invalid signature", { status: 401 });
    let ev: any;
    try { ev = JSON.parse(raw); } catch { return new Response("Bad JSON", { status: 400 }); }
    if (ev?.type !== "email.received" || !ev?.data?.email_id) return json({ ok: true, skipped: "type" });
    const d = ev.data;
    try {
        // auto-forwarded mail keeps the original "To"; our address is then only in received_for
        const rcpts = [...(d.to || []), ...(d.cc || []), ...(d.bcc || []), ...(d.received_for || [])]
            .map(bareAddr).filter((a) => a.endsWith("@" + INBOX_DOMAIN));
        const tokens = [...new Set(rcpts.map((a) => a.split("@")[0].split("+")[0]).filter((t) => /^[a-z2-9]{12}$/.test(t)))].slice(0, 5);
        if (!tokens.length) return json({ ok: true, skipped: "no address" });
        const { data: owners, error } = await sb.from("inbound_addresses").select("user_id, token").in("token", tokens);
        if (error) throw error;
        if (!owners || !owners.length) return json({ ok: true, skipped: "unknown address" });
        if (bareAddr(d.from) === GMAIL_FROM) {
            const code = await gmailCode(String(d.email_id), String(d.subject || ""));
            if (code) {
                const now = new Date().toISOString();
                const up = await sb.from("inbound_addresses").update({ gmail_code: code, gmail_code_at: now, updated_at: now })
                    .in("user_id", owners.map((o: any) => o.user_id));
                if (up.error) throw up.error;
            }
            return json({ ok: true, gmail: !!code });
        }
        const out: string[] = [];
        for (const o of owners) out.push(await take(o.user_id, d));
        return json({ ok: true, out });
    } catch (e) {
        // 500 → Resend tries again later (5 s, 5 min, 30 min, 2 h, 5 h, 10 h, 10 h)
        console.error("inbound-email failed:", e instanceof Error ? e.message : String(e));
        return new Response("Temporary error", { status: 500 });
    }
});
