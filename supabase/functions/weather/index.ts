// Supabase Edge Function: weather
//
// "Weather in the sky" on the home screen (off by default, turned on in Settings). Returns a
// simple sky state for an approximate location, so the home background can show clouds, rain,
// snow, fog or a storm. Calls MET Norway's Locationforecast 2.0 (free, also for commercial use,
// CC BY 4.0 / NLOD - credited in the privacy pages) from the server with an identifying
// User-Agent, as their terms require. The browser sends coordinates already rounded to 2
// decimals (about 1 km); nothing is stored, and MET Norway never sees the user's IP.
//
// 📍 Place names (her ask 2026-12-05: "show the city" + "a manual location in Settings"): OpenStreetMap Nominatim
// (ODbL - credited in the privacy pages), also only from the server with the same identifying User-Agent, never
// with the user's IP, at most one call per second from this function, and cached here. The app keeps the name, so a
// reverse lookup happens only when the location or the language changes, and a search only when a city is searched.
//   { lat, lon, tz?, place: true, lang } → the weather above + place: "Tel Aviv-Yafo" (in lang)
//   { action: "search", q, lang }       → { places: [{ name, area, lat, lon }] }  (cities, towns, villages)
//
// Body: { lat, lon, tz? }  →  { sky: "clear" | "partly" | "clouds" | "rain" | "snow" | "storm" | "fog", day, symbol, temp, tmax, daily }
// (temp = °C now, tmax = the highest °C in the next 12 hours - used for the water tracker's "hot day";
//  daily = [{ d: "YYYY-MM-DD", hi, lo, sky }] per local day in tz, about 9 days - the calendar's weather by day)
//
// Deploy: supabase functions deploy weather   (JWT verified by the gateway - logged-in users only)

const CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const USER_AGENT = "NOT10.ai/1.0 (+https://app.not10.ai)";

function jsonResponse(body: unknown, status = 200, extra: Record<string, string> = {}) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json", ...CORS_HEADERS, ...extra },
    });
}

const NOMINATIM = "https://nominatim.openstreetmap.org";
const placeCache = new Map<string, unknown>();
let lastPlaceCall = 0;
function cleanLang(v: unknown): string {
    const s = typeof v === "string" ? v.trim().slice(0, 12) : "";
    return /^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})?$/.test(s) ? s : "en";
}
async function nominatim(path: string): Promise<any> {
    if (placeCache.has(path)) return placeCache.get(path);
    const wait = lastPlaceCall + 1100 - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastPlaceCall = Date.now();
    const res = await fetch(`${NOMINATIM}${path}`, { headers: { "User-Agent": USER_AGENT, "Accept": "application/json" }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(`place ${res.status}`);
    const data = await res.json();
    if (placeCache.size > 800) placeCache.clear();
    placeCache.set(path, data);
    return data;
}
function placeName(a: any, fallback = ""): string {
    const x = a || {};
    return String(x.city || x.town || x.village || x.municipality || x.hamlet || x.suburb || x.county || x.state || fallback || "").slice(0, 80);
}
async function reversePlace(lat: number, lon: number, lang: string): Promise<string> {
    try {
        const data = await nominatim(`/reverse?format=jsonv2&lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}&zoom=10&addressdetails=1&accept-language=${encodeURIComponent(lang)}`);
        return placeName(data?.address, data?.name);
    } catch {
        return "";
    }
}
async function searchPlaces(q: string, lang: string) {
    const data = await nominatim(`/search?format=jsonv2&q=${encodeURIComponent(q)}&limit=8&addressdetails=1&featureType=settlement&accept-language=${encodeURIComponent(lang)}`);
    const seen = new Set<string>();
    const out: { name: string; area: string; lat: number; lon: number }[] = [];
    for (const r of Array.isArray(data) ? data : []) {
        const lat = Number(r?.lat), lon = Number(r?.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
        const name = placeName(r?.address, r?.name);
        if (!name) continue;
        const area = [r?.address?.state, r?.address?.country].filter((x: unknown) => typeof x === "string" && x && x !== name).join(", ").slice(0, 100);
        const key = `${name}|${area}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ name, area, lat: Math.round(lat * 100) / 100, lon: Math.round(lon * 100) / 100 });
        if (out.length >= 6) break;
    }
    return out;
}

// MET symbol codes (e.g. "lightrainshowers_day", "partlycloudy_night", "heavysnowandthunder")
// → one of the few sky states the home screen draws
function skyFromSymbol(symbol: string): string {
    const s = symbol.replace(/_(day|night|polartwilight)$/, "");
    if (s.includes("thunder")) return "storm";
    if (s.includes("snow") || s.includes("sleet")) return "snow";
    if (s.includes("rain")) return "rain";
    if (s === "fog") return "fog";
    if (s === "cloudy") return "clouds";
    if (s === "partlycloudy" || s === "fair") return "partly";
    return "clear";
}

Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS_HEADERS });
    if (req.method !== "POST") return jsonResponse({ error: "method_not_allowed" }, 405);
    try {
        const body = await req.json().catch(() => ({}));
        if (body?.action === "search") {
            const q = typeof body?.q === "string" ? body.q.trim().slice(0, 80) : "";
            if (q.length < 2) return jsonResponse({ places: [] });
            try {
                return jsonResponse({ places: await searchPlaces(q, cleanLang(body?.lang)) }, 200, { "Cache-Control": "private, max-age=86400" });
            } catch {
                return jsonResponse({ error: "upstream" }, 502);
            }
        }
        const lat = Number(body?.lat);
        const lon = Number(body?.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
            return jsonResponse({ error: "bad_location" }, 400);
        }
        // MET asks for at most 4 decimals; 2 is enough for the sky and keeps the location approximate
        const url = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`;
        const res = await fetch(url, { headers: { "User-Agent": USER_AGENT, "Accept": "application/json" } });
        if (!res.ok) return jsonResponse({ error: "upstream", status: res.status }, 502);
        const data = await res.json();
        const now = Date.now();
        const series: any[] = data?.properties?.timeseries || [];
        // the forecast hour we are in (or the first one if the list starts later)
        const step = series.find((p, i) => {
            const next = series[i + 1];
            return !next || Date.parse(next.time) > now;
        }) || series[0];
        const symbol: string = step?.data?.next_1_hours?.summary?.symbol_code || step?.data?.next_6_hours?.summary?.symbol_code || "";
        if (!symbol) return jsonResponse({ error: "no_symbol" }, 502);
        // 💧 the temperature now and the highest one in the next 12 hours (°C, whole degrees) - for the
        // "hot day" bump of the suggested water goal (water.js); nothing about it is stored on the server
        const tempOf = (p: any) => Number(p?.data?.instant?.details?.air_temperature);
        const temp = tempOf(step);
        const until = now + 12 * 3600 * 1000;
        const ahead = series.filter((p) => { const at = Date.parse(p.time); return at >= now - 3600 * 1000 && at <= until; }).map(tempOf).filter(Number.isFinite);
        const tmax = ahead.length ? Math.max(...ahead) : temp;
        // 📅 weather next to each day in the calendar (calendar stage 4, her pick 45): per LOCAL day (the browser sends its
        // IANA time zone) - highest / lowest °C and the sky around midday (or the first 6-hour summary of that day)
        let tz = "UTC";
        try { if (typeof body?.tz === "string" && body.tz.length < 64) { new Intl.DateTimeFormat("en", { timeZone: body.tz }); tz = body.tz; } } catch { tz = "UTC"; }
        const dayOf = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" });
        const hourOf = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hourCycle: "h23" });
        const days = new Map<string, { hi: number; lo: number; sym: string; symDist: number }>();
        series.forEach((p) => {
            const at = new Date(p.time);
            const d = dayOf.format(at);
            const tC = tempOf(p);
            const sym: string = p?.data?.next_6_hours?.summary?.symbol_code || p?.data?.next_1_hours?.summary?.symbol_code || "";
            const cur = days.get(d) || { hi: -Infinity, lo: Infinity, sym: "", symDist: 99 };
            if (Number.isFinite(tC)) { cur.hi = Math.max(cur.hi, tC); cur.lo = Math.min(cur.lo, tC); }
            const dist = Math.abs(Number(hourOf.format(at)) - 12);
            if (sym && dist < cur.symDist) { cur.sym = sym; cur.symDist = dist; }
            days.set(d, cur);
        });
        const daily = [...days.entries()].filter(([, v]) => Number.isFinite(v.hi) && v.sym).slice(0, 10)
            .map(([d, v]) => ({ d, hi: Math.round(v.hi), lo: Math.round(v.lo), sky: skyFromSymbol(v.sym) }));
        const place = body?.place === true ? await reversePlace(lat, lon, cleanLang(body?.lang)) : "";
        return jsonResponse(
            {
                sky: skyFromSymbol(symbol), day: !/_night$/.test(symbol), symbol,
                ...(place ? { place } : {}),
                ...(Number.isFinite(temp) ? { temp: Math.round(temp) } : {}),
                ...(Number.isFinite(tmax) ? { tmax: Math.round(tmax) } : {}),
                daily,
            },
            200,
            { "Cache-Control": "private, max-age=1800" },
        );
    } catch (err) {
        return jsonResponse({ error: "server_error", detail: String(err) }, 500);
    }
});
