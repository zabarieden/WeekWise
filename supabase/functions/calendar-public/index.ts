// Supabase Edge Function: calendar-public
//
// Calendar stage 5 (her picks 34 + 38, 2026-11-24). No login - deployed with --no-verify-jwt; every request needs a long
// random token that the owner made in the app (and can delete, which turns the link off). Reads with the service role.
//   GET  ?feed=TOKEN              → text/calendar: the person's own events (60 days back … 400 days ahead) for Apple
//                                   Calendar / Outlook / any app that subscribes to a calendar link (webcal://).
//   GET  ?invite=TOKEN[&g=KEY]    → JSON: the one invited event (title, date, time, place) + how many said yes / maybe / no,
//                                   and this guest's own answer (KEY = a random id kept in the guest's browser)
//   GET  ?invite=TOKEN&ics=1      → text/calendar with just that event ("add to my calendar")
//   POST { invite, g, name, status, note } → saves / changes this guest's answer (yes | maybe | no)
// Never returns the owner's name, email, other events, or other guests' names.
//
// Deploy: supabase functions deploy calendar-public --no-verify-jwt --use-api

import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const CORS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
};
const TOKEN_RE = /^[A-Za-z0-9_-]{24,64}$/;
const KEY_RE = /^[A-Za-z0-9_-]{16,64}$/;
const INTERNAL = ["today_celebrated", "daily_focus", "daily_focus_dismissed", "ics_sub"];
function json(body: unknown, status = 200) {
    return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
}
function ics(text: string, filename: string) {
    return new Response(text, { headers: { ...CORS, "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `inline; filename="${filename}"`, "Cache-Control": "private, max-age=900" } });
}

// ---------- ICS writing ----------
type Ev = {
    id: string; event_title: string; event_date: string; event_time: string | null; end_time: string | null; end_date: string | null;
    all_day: boolean | null; location: string | null; notes: string | null; is_free: boolean | null; updated_at?: string | null;
};
const esc = (s: string) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
function fold(line: string): string {
    const bytes = new TextEncoder().encode(line);
    if (bytes.length <= 74) return line;
    const out: string[] = [];
    let cur = "";
    let curLen = 0;
    for (const ch of line) {
        const n = new TextEncoder().encode(ch).length;
        if (curLen + n > (out.length ? 73 : 74)) { out.push(cur); cur = ""; curLen = 0; }
        cur += ch; curLen += n;
    }
    out.push(cur);
    return out.join("\r\n ");
}
const ymd = (d: string) => d.replace(/-/g, "");
function addDays(d: string, n: number) { const t = new Date(d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
function hhmm(v: string | null): [number, number] | null {
    const m = String(v || "").match(/^(\d{1,2}):(\d{2})/);
    return m ? [Number(m[1]), Number(m[2])] : null;
}
function stamp(iso?: string | null) { return (iso ? new Date(iso) : new Date()).toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z"); }
function eventLines(e: Ev): string[] {
    const title = String(e.event_title || "").replace(/^\d{1,2}:\d{2}\s+/, "").trim() || "•";
    const lines = ["BEGIN:VEVENT", `UID:${e.id}@not10.ai`, `DTSTAMP:${stamp(e.updated_at)}`, `SUMMARY:${esc(title)}`];
    const start = hhmm(e.event_time) || hhmm((String(e.event_title || "").match(/^(\d{1,2}:\d{2})\s/) || [])[1] || null);
    if (e.all_day || !start) {
        const last = e.end_date && e.end_date > e.event_date ? e.end_date : e.event_date;
        lines.push(`DTSTART;VALUE=DATE:${ymd(e.event_date)}`, `DTEND;VALUE=DATE:${ymd(addDays(last, 1))}`);
    } else {
        // floating local time - shown at the same clock time on the device (like the app)
        const [h, m] = start;
        let end = hhmm(e.end_time);
        let endDate = e.end_date && e.end_date > e.event_date ? e.end_date : e.event_date;
        if (!end || (endDate === e.event_date && end[0] * 60 + end[1] <= h * 60 + m)) {
            const mins = h * 60 + m + 60;
            if (mins >= 1440) { endDate = addDays(e.event_date, 1); end = [Math.floor((mins - 1440) / 60), mins % 60]; }
            else end = [Math.floor(mins / 60), mins % 60];
        }
        const pad = (n: number) => String(n).padStart(2, "0");
        lines.push(`DTSTART:${ymd(e.event_date)}T${pad(h)}${pad(m)}00`, `DTEND:${ymd(endDate)}T${pad(end[0])}${pad(end[1])}00`);
    }
    if (e.location) lines.push(`LOCATION:${esc(e.location)}`);
    if (e.notes) lines.push(`DESCRIPTION:${esc(e.notes)}`);
    if (e.is_free) lines.push("TRANSP:TRANSPARENT");
    lines.push("END:VEVENT");
    return lines;
}
function calendarText(name: string, events: Ev[]): string {
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//NOT10.ai//Calendar//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
        `X-WR-CALNAME:${esc(name)}`, "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H"];
    events.forEach((e) => lines.push(...eventLines(e)));
    lines.push("END:VCALENDAR");
    return lines.map(fold).join("\r\n") + "\r\n";
}
const EV_COLS = "id, event_title, event_date, event_time, end_time, end_date, all_day, location, notes, is_free, updated_at, source";

async function inviteFor(token: string) {
    const { data: inv } = await supabase.from("event_invites").select("id, event_id").eq("token", token).maybeSingle();
    if (!inv) return null;
    const { data: ev } = await supabase.from("calendar_events").select(EV_COLS + ", icon").eq("id", inv.event_id).maybeSingle();
    return ev ? { inv, ev } : null;
}
async function counts(inviteId: string) {
    const { data } = await supabase.from("event_rsvps").select("status").eq("invite_id", inviteId).limit(500);
    const c = { yes: 0, maybe: 0, no: 0 } as Record<string, number>;
    (data || []).forEach((r: { status: string }) => { if (r.status in c) c[r.status]++; });
    return c;
}

Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
    try {
        const q = new URL(req.url).searchParams;
        if (req.method === "GET" && q.has("feed")) {
            const token = q.get("feed") || "";
            if (!TOKEN_RE.test(token)) return new Response("not found", { status: 404, headers: CORS });
            const { data: feed } = await supabase.from("calendar_feeds").select("user_id").eq("token", token).maybeSingle();
            if (!feed) return new Response("not found", { status: 404, headers: CORS });
            const today = new Date().toISOString().slice(0, 10);
            const { data } = await supabase.from("calendar_events").select(EV_COLS).eq("user_id", feed.user_id)
                .gte("event_date", addDays(today, -60)).lte("event_date", addDays(today, 400))
                .not("source", "in", `(${INTERNAL.join(",")})`).order("event_date").limit(3000);
            return ics(calendarText("NOT10", (data || []) as Ev[]), "not10.ics");
        }
        if (req.method === "GET" && q.has("invite")) {
            const token = q.get("invite") || "";
            if (!TOKEN_RE.test(token)) return json({ error: "not_found" }, 404);
            const found = await inviteFor(token);
            if (!found) return json({ error: "not_found" }, 404);
            const { inv, ev } = found;
            if (q.get("ics") === "1") return ics(calendarText(String(ev.event_title || "NOT10"), [ev as Ev]), "invite.ics");
            const g = q.get("g") || "";
            let mine = null;
            if (KEY_RE.test(g)) {
                const { data } = await supabase.from("event_rsvps").select("name, status, note").eq("invite_id", inv.id).eq("guest_key", g).maybeSingle();
                mine = data || null;
            }
            return json({
                event: {
                    title: String(ev.event_title || "").replace(/^\d{1,2}:\d{2}\s+/, ""), date: ev.event_date, time: ev.event_time, end_time: ev.end_time,
                    end_date: ev.end_date, all_day: !!ev.all_day, location: ev.location, icon: ev.icon,
                },
                counts: await counts(inv.id), mine,
            });
        }
        if (req.method === "POST") {
            const body = await req.json().catch(() => ({}));
            const token = String(body?.invite || ""), g = String(body?.g || "");
            const name = String(body?.name || "").trim().slice(0, 60);
            const status = String(body?.status || "");
            const note = String(body?.note || "").trim().slice(0, 200) || null;
            if (!TOKEN_RE.test(token) || !KEY_RE.test(g) || !name || !["yes", "maybe", "no"].includes(status)) return json({ error: "bad_request" }, 400);
            const found = await inviteFor(token);
            if (!found) return json({ error: "not_found" }, 404);
            const { count } = await supabase.from("event_rsvps").select("id", { count: "exact", head: true }).eq("invite_id", found.inv.id);
            const { data: had } = await supabase.from("event_rsvps").select("id").eq("invite_id", found.inv.id).eq("guest_key", g).maybeSingle();
            if (!had && (count || 0) >= 300) return json({ error: "full" }, 400);
            const { error } = await supabase.from("event_rsvps").upsert(
                { invite_id: found.inv.id, guest_key: g, name, status, note, updated_at: new Date().toISOString() },
                { onConflict: "invite_id,guest_key" },
            );
            if (error) return json({ error: "server_error" }, 500);
            return json({ ok: true, counts: await counts(found.inv.id) });
        }
        return json({ error: "not_found" }, 404);
    } catch (err) {
        return json({ error: "server_error", detail: String(err) }, 500);
    }
});
