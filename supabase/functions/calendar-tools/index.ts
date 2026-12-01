// Supabase Edge Function: calendar-tools
//
// Calendar stages 4 + 5 (her picks, 2026-11-24 / "תעשה את שלבים 4 + 5" 2026-11-27). Logged-in users only (JWT verified
// by the gateway and again here). One function, a few small actions (POST JSON { action, ... }):
//   countries                 → [{ code, name }]  countries that have public holidays (Nager.Date)
//   holidays { country, year }→ [{ date, name, local }] national public holidays (Nager.Date, MIT - credited in privacy)
//   ics { url }               → { text }  an outside calendar (school, club, Apple / Outlook published link) fetched
//                               from the server - browsers can't (CORS). http(s)/webcal only, no private hosts, 3 MB max.
//   cal_peek { token }        → { name, color }  what a "join my calendar" link points to
//   cal_join { token, name }  → { calendar_id, name }  join a calendar shared with family (calendar_members)
// Nothing about the user is sent to Nager.Date or to the calendar's host (the server makes the call).
//
// Deploy: supabase functions deploy calendar-tools --use-api

import { createClient } from "npm:@supabase/supabase-js@2";
import { aiRateOk } from "../_shared/rate-limit.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const CORS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const USER_AGENT = "NOT10.ai/1.0 (+https://app.not10.ai)";
function json(body: unknown, status = 200, extra: Record<string, string> = {}) {
    return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json", ...extra } });
}

// ---------- holidays (Nager.Date) - kept in memory while the function is warm ----------
const cache = new Map<string, { at: number; data: unknown }>();
async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < ttlMs) return hit.data as T;
    const data = await load();
    cache.set(key, { at: Date.now(), data });
    if (cache.size > 400) cache.delete(cache.keys().next().value as string);
    return data;
}
async function nager(path: string) {
    const res = await fetch(`https://date.nager.at/api/v3/${path}`, { headers: { "User-Agent": USER_AGENT, "Accept": "application/json" } });
    if (res.status === 204 || res.status === 404) return [];
    if (!res.ok) throw new Error("upstream " + res.status);
    return await res.json();
}

// ---------- outside calendars: careful fetch (no internal addresses, small, quick) ----------
function blockedHost(host: string): boolean {
    const h = host.toLowerCase().replace(/^\[|\]$/g, "");
    if (!h || h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return true;
    if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) {
        const [a, b] = h.split(".").map(Number);
        if (a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224) return true;
    }
    if (h.includes(":")) return true; // IPv6 literals - not needed for real calendar links
    return false;
}
const ICS_MAX = 3 * 1024 * 1024;
async function fetchIcs(raw: string): Promise<string> {
    let url = String(raw || "").trim().replace(/^webcals?:\/\//i, "https://");
    for (let hop = 0; hop < 4; hop++) {
        let u: URL;
        try { u = new URL(url); } catch { throw new Error("bad_url"); }
        if (!/^https?:$/.test(u.protocol) || blockedHost(u.hostname) || (u.port && !["80", "443", "8080", "8443"].includes(u.port))) throw new Error("bad_url");
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 12000);
        const res = await fetch(u.toString(), { redirect: "manual", signal: ctrl.signal, headers: { "User-Agent": USER_AGENT, "Accept": "text/calendar, text/plain, */*" } }).finally(() => clearTimeout(timer));
        if (res.status >= 300 && res.status < 400 && res.headers.get("location")) { url = new URL(res.headers.get("location")!, u).toString(); continue; }
        if (!res.ok || !res.body) throw new Error("fetch_failed");
        const reader = res.body.getReader();
        const chunks: Uint8Array[] = [];
        let size = 0;
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.length;
            if (size > ICS_MAX) { await reader.cancel(); throw new Error("too_big"); }
            chunks.push(value);
        }
        const buf = new Uint8Array(size);
        let off = 0;
        for (const c of chunks) { buf.set(c, off); off += c.length; }
        const text = new TextDecoder().decode(buf);
        if (!/BEGIN:VCALENDAR/i.test(text)) throw new Error("not_calendar");
        return text;
    }
    throw new Error("fetch_failed");
}

Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
    if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
    try {
        const jwt = (req.headers.get("Authorization") || "").replace("Bearer ", "");
        const { data: userData, error: userError } = await supabase.auth.getUser(jwt);
        if (userError || !userData?.user) return json({ error: "unauthorized" }, 401);
        const userId = userData.user.id;
        if (!(await aiRateOk(supabase, userId, "calendar-tools", 40, 60))) return json({ error: "rate_limited" }, 429);
        const body = await req.json().catch(() => ({}));
        const action = String(body?.action || "");

        if (action === "countries") {
            const list = await cached("countries", 7 * 86400000, () => nager("AvailableCountries"));
            return json({ countries: (list as { countryCode: string; name: string }[]).map((c) => ({ code: c.countryCode, name: c.name })) }, 200, { "Cache-Control": "private, max-age=86400" });
        }
        if (action === "holidays") {
            const country = String(body?.country || "").toUpperCase();
            const year = Number(body?.year);
            if (!/^[A-Z]{2}$/.test(country) || !Number.isInteger(year) || year < 1990 || year > 2100) return json({ error: "bad_request" }, 400);
            const list = await cached(`h:${country}:${year}`, 3 * 86400000, () => nager(`PublicHolidays/${year}/${country}`));
            // national days only (not ones of a single region), one entry per date+name
            const seen = new Set<string>();
            const out = (list as { date: string; name: string; localName: string; global: boolean }[])
                .filter((h) => h.global !== false)
                .filter((h) => { const k = h.date + "|" + h.name; if (seen.has(k)) return false; seen.add(k); return true; })
                .map((h) => ({ date: h.date, name: h.name, local: h.localName }));
            return json({ holidays: out }, 200, { "Cache-Control": "private, max-age=86400" });
        }
        if (action === "ics") {
            try {
                const text = await fetchIcs(String(body?.url || ""));
                return json({ text });
            } catch (e) {
                const code = String((e as Error)?.message || "fetch_failed");
                return json({ error: ["bad_url", "too_big", "not_calendar"].includes(code) ? code : "fetch_failed" }, 400);
            }
        }
        if (action === "cal_peek" || action === "cal_join") {
            const token = String(body?.token || "");
            if (!/^[A-Za-z0-9_-]{24,64}$/.test(token)) return json({ error: "not_found" }, 404);
            const { data: link } = await supabase.from("calendar_share_links").select("calendar_id, owner_id").eq("token", token).maybeSingle();
            if (!link) return json({ error: "not_found" }, 404);
            const { data: cal } = await supabase.from("user_calendars").select("id, name, color, user_id").eq("id", link.calendar_id).maybeSingle();
            if (!cal || cal.user_id !== link.owner_id) return json({ error: "not_found" }, 404);
            if (action === "cal_peek") return json({ name: cal.name, color: cal.color, own: cal.user_id === userId });
            if (cal.user_id === userId) return json({ calendar_id: cal.id, name: cal.name, own: true });
            const { count } = await supabase.from("calendar_members").select("user_id", { count: "exact", head: true }).eq("calendar_id", cal.id);
            if ((count || 0) >= 20) return json({ error: "full" }, 400);
            const name = String(body?.name || "").trim().slice(0, 60) || null;
            const { error } = await supabase.from("calendar_members").upsert({ calendar_id: cal.id, user_id: userId, display_name: name }, { onConflict: "calendar_id,user_id" });
            if (error) return json({ error: "server_error" }, 500);
            return json({ calendar_id: cal.id, name: cal.name, color: cal.color });
        }
        return json({ error: "bad_action" }, 400);
    } catch (err) {
        return json({ error: "server_error", detail: String(err) }, 500);
    }
});
