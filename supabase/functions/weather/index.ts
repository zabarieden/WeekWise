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
// Body: { lat, lon, tz?, v? }  →  { sky: "clear" | "partly" | "clouds" | "rain" | "sleet" | "snow" | "storm" | "fog", day, symbol, temp, tmax, daily }
// ("sleet" = rain mixed with snow, only for v >= 2 - older apps get "snow"; rain / snow only when it really comes down - isWet)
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
function baseSymbol(symbol: string): string {
    return String(symbol || "").replace(/_(day|night|polartwilight)$/, "");
}
function precipKind(symbol: string): "" | "rain" | "snow" | "sleet" {
    const s = baseSymbol(symbol);
    if (s.includes("sleet")) return "sleet";
    if (s.includes("snow")) return "snow";
    if (s.includes("rain")) return "rain";
    return "";
}
// 🌦️ Is it really raining / snowing there (her ask 2026-12-05: rain was drawn while her city had about a 7% chance)? MET's
// symbol says "showers" even for 0.4 mm somewhere around, and outside the Nordics MET gives no chance of rain - only the
// amount. So steady rain or snow needs a real amount, scattered showers need a lot more, and where MET does give the
// chance (the Nordics) it has to be 50% or more. hours = how long the amount is for (1, or 6 on the later days)
function isWet(symbol: string, mm: number, pop: number, hours = 1): boolean {
    const kind = precipKind(symbol);
    if (!kind || !(mm > 0)) return false;
    if (Number.isFinite(pop)) return pop >= 50 && mm >= (hours > 1 ? 0.5 : 0.1);
    const showers = baseSymbol(symbol).includes("showers");
    const need = hours > 1
        ? (kind === "rain" ? (showers ? 2.5 : 1) : (showers ? 1.2 : 0.5))
        : (kind === "rain" ? (showers ? 1 : 0.3) : (showers ? 0.5 : 0.2));
    return mm >= need;
}
// without rain or snow: by how much of the sky is covered by clouds (the same steps as MET's own symbols)
function skyFromClouds(cloud: number, symbol: string): string {
    const s = baseSymbol(symbol);
    if (s === "fog") return "fog";
    if (Number.isFinite(cloud)) return cloud >= 86 ? "clouds" : cloud >= 13 ? "partly" : "clear";
    if (s === "clearsky") return "clear";
    if (s === "fair" || s === "partlycloudy") return "partly";
    return "clouds";
}
function skyOf(symbol: string, wet: boolean, cloud: number): string {
    // showers around that don't really come down here: clouds (or sun with clouds), never rain and never a clear sky
    if (!wet && precipKind(symbol)) return Number.isFinite(cloud) && cloud < 60 ? "partly" : "clouds";
    if (!wet) return skyFromClouds(cloud, symbol);
    if (baseSymbol(symbol).includes("thunder")) return "storm";
    return precipKind(symbol) || "rain";
}
// 📅 the sky of a whole day in the calendar: its daytime hours (07:00-21:00 local; a 6-hour step that starts 05:00-17:00).
// Rain / snow only if it really comes down that day, otherwise sun / partly / clouds by how cloudy the day is on average
type DayStep = { h: number; sym: string; mm: number; pop: number; cloud: number; hours: number };
function daySky(steps: DayStep[]): string {
    const daytime = steps.filter((s) => s.hours > 1 ? s.h >= 5 && s.h <= 17 : s.h >= 7 && s.h < 21);
    const list = daytime.length ? daytime : steps;
    if (!list.length) return "";
    let total = 0, wetSteps = 0, thunder = false, fog = 0, cloudSum = 0, cloudN = 0, maxPop = -1;
    const kinds: Record<string, number> = { rain: 0, snow: 0, sleet: 0 };
    for (const s of list) {
        const mm = Number.isFinite(s.mm) ? s.mm : 0;
        total += mm;
        if (Number.isFinite(s.pop)) maxPop = Math.max(maxPop, s.pop);
        if (isWet(s.sym, mm, s.pop, s.hours)) {
            wetSteps += s.hours > 1 ? 2 : 1;
            const k = precipKind(s.sym);
            if (k) kinds[k] += mm;
            if (baseSymbol(s.sym).includes("thunder")) thunder = true;
        }
        if (baseSymbol(s.sym) === "fog") fog++;
        if (Number.isFinite(s.cloud)) { cloudSum += s.cloud; cloudN++; }
    }
    const wet = maxPop >= 0 ? maxPop >= 50 && total >= 0.5 && wetSteps > 0 : wetSteps >= 2 || total >= 3;
    if (wet) {
        if (thunder) return "storm";
        const top = Object.entries(kinds).sort((a, b) => b[1] - a[1])[0];
        return top && top[1] > 0 ? top[0] : "rain";
    }
    if (fog * 2 >= list.length) return "fog";
    if (!cloudN) return skyFromClouds(NaN, list[Math.floor(list.length / 2)].sym);
    const avg = cloudSum / cloudN;
    if (avg < 20 && list.some((s) => precipKind(s.sym))) return "partly";
    return avg >= 80 ? "clouds" : avg >= 20 ? "partly" : "clear";
}
// ☀️ day or night by the sun's height at that place and time (MET's symbol says it only for some weathers - "rain" and
// "cloudy" have no _day / _night, so at night they were drawn as day)
function isDaylight(lat: number, lon: number, at: Date): boolean {
    const rad = Math.PI / 180;
    const d = at.getTime() / 86400000 - 10957.5; // days since 2000-01-01 12:00 UTC
    const g = (357.529 + 0.98560028 * d) * rad;
    const q = 280.459 + 0.98564736 * d;
    const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
    const e = (23.439 - 0.00000036 * d) * rad;
    const dec = Math.asin(Math.sin(e) * Math.sin(L));
    const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
    const gmst = 18.697374558 + 24.06570982441908 * d;
    const ha = (gmst * 15 + lon) * rad - ra;
    const alt = Math.asin(Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(ha));
    return alt / rad > -0.833;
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
        // MET asks for at most 4 decimals; 2 is enough for the sky and keeps the location approximate. "complete" (not
        // "compact") also has the fog, and in the Nordics the chance of rain
        const url = `https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`;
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
        const block = step?.data?.next_1_hours || step?.data?.next_6_hours;
        const symbol: string = block?.summary?.symbol_code || "";
        if (!symbol) return jsonResponse({ error: "no_symbol" }, 502);
        const numOf = (v: unknown) => (v === null || v === undefined || v === "" ? NaN : Number(v));
        const cloudOf = (p: any) => numOf(p?.data?.instant?.details?.cloud_area_fraction);
        const hours = step?.data?.next_1_hours ? 1 : 6;
        const wetNow = isWet(symbol, numOf(block?.details?.precipitation_amount), numOf(block?.details?.probability_of_precipitation), hours);
        // "sleet" (rain mixed with snow) is new - an app that doesn't know it yet still gets "snow"
        const knowsSleet = Number(body?.v) >= 2;
        const forApp = (sky: string) => (sky === "sleet" && !knowsSleet ? "snow" : sky);
        const sky = forApp(skyOf(symbol, wetNow, cloudOf(step)));
        // 💧 the temperature now and the highest one in the next 12 hours (°C, whole degrees) - for the
        // "hot day" bump of the suggested water goal (water.js); nothing about it is stored on the server
        const tempOf = (p: any) => Number(p?.data?.instant?.details?.air_temperature);
        // 🌡️ the temperature RIGHT NOW, not the one at the top of the hour: MET gives a value per full hour, and the hour's
        // start value lagged behind the real one (her note 12-19: "always one degree less"). tline = the next hours
        // (minutes since 1970, °C with one decimal), so the app can keep it right between two calls too
        const at0 = series.indexOf(step);
        const tline = series.slice(Math.max(0, at0), Math.max(0, at0) + 8)
            .map((p) => [Math.round(Date.parse(p.time) / 60000), Math.round(tempOf(p) * 10) / 10])
            .filter(([m, c]) => Number.isFinite(m) && Number.isFinite(c));
        const tempAt = (ms: number) => {
            const m = ms / 60000;
            for (let i = 0; i < tline.length - 1; i++) {
                const [m1, c1] = tline[i], [m2, c2] = tline[i + 1];
                if (m >= m1 && m <= m2 && m2 > m1) return c1 + (c2 - c1) * (m - m1) / (m2 - m1);
            }
            return tempOf(step);
        };
        const temp = tempAt(now);
        const until = now + 12 * 3600 * 1000;
        const ahead = series.filter((p) => { const at = Date.parse(p.time); return at >= now - 3600 * 1000 && at <= until; }).map(tempOf).filter(Number.isFinite);
        const tmax = ahead.length ? Math.max(...ahead) : temp;
        // 📅 weather next to each day in the calendar (calendar stage 4, her pick 45): per LOCAL day (the browser sends its
        // IANA time zone) - highest / lowest °C, and the sky of the day's daytime hours (daySky above)
        let tz = "UTC";
        try { if (typeof body?.tz === "string" && body.tz.length < 64) { new Intl.DateTimeFormat("en", { timeZone: body.tz }); tz = body.tz; } } catch { tz = "UTC"; }
        const dayOf = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" });
        const hourOf = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hourCycle: "h23" });
        const days = new Map<string, { hi: number; lo: number; steps: DayStep[] }>();
        series.forEach((p) => {
            const at = new Date(p.time);
            const d = dayOf.format(at);
            const tC = tempOf(p);
            const cur = days.get(d) || { hi: -Infinity, lo: Infinity, steps: [] };
            if (Number.isFinite(tC)) { cur.hi = Math.max(cur.hi, tC); cur.lo = Math.min(cur.lo, tC); }
            // each step's own hour (1 h while MET has hourly steps, then 6 h) - so no rain is counted twice
            const one = p?.data?.next_1_hours, six = p?.data?.next_6_hours;
            const b = one || six;
            const sym: string = b?.summary?.symbol_code || "";
            if (sym) {
                cur.steps.push({
                    h: Number(hourOf.format(at)) % 24, sym, hours: one ? 1 : 6, cloud: cloudOf(p),
                    mm: numOf(b?.details?.precipitation_amount), pop: numOf(b?.details?.probability_of_precipitation),
                });
            }
            days.set(d, cur);
        });
        const daily = [...days.entries()].filter(([, v]) => Number.isFinite(v.hi) && v.steps.length).slice(0, 10)
            .map(([d, v]) => ({ d, hi: Math.round(v.hi), lo: Math.round(v.lo), sky: forApp(daySky(v.steps)) }));
        const place = body?.place === true ? await reversePlace(lat, lon, cleanLang(body?.lang)) : "";
        return jsonResponse(
            {
                sky, day: isDaylight(lat, lon, new Date(now)), symbol,
                ...(place ? { place } : {}),
                ...(Number.isFinite(temp) ? { temp: Math.round(temp) } : {}),
                ...(Number.isFinite(tmax) ? { tmax: Math.round(tmax) } : {}),
                ...(tline.length > 1 ? { tline } : {}),
                daily,
            },
            200,
            { "Cache-Control": "private, max-age=1800" },
        );
    } catch (err) {
        return jsonResponse({ error: "server_error", detail: String(err) }, 500);
    }
});
