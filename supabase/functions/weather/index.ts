// Supabase Edge Function: weather
//
// "Weather in the sky" on the home screen (off by default, turned on in Settings). Returns a
// simple sky state for an approximate location, so the home background can show clouds, rain,
// snow, fog or a storm. Calls MET Norway's Locationforecast 2.0 (free, also for commercial use,
// CC BY 4.0 / NLOD - credited in the privacy pages) from the server with an identifying
// User-Agent, as their terms require. The browser sends coordinates already rounded to 2
// decimals (about 1 km); nothing is stored, and MET Norway never sees the user's IP.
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
        return jsonResponse(
            {
                sky: skyFromSymbol(symbol), day: !/_night$/.test(symbol), symbol,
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
