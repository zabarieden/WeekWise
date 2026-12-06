// 🔗 מתכון מקישור (בקשתה 2026-12-05: "הוספת מתכון" בעוזר - מתמונה, מקישור או מטקסט). הדפדפן לא יכול לקרוא דף מאתר אחר,
// אז scan-recipe-image קורא אותו כאן בשרת, בזהירות: רק http/https בפורט הרגיל, בלי כתובות פנימיות (גם אחרי כל הפניה),
// עד 12 שניות ועד 3MB. בדף מחפשים קודם את נתוני המתכון המסודרים שדפי מתכונים שמים בתוכם (JSON-LD מסוג Recipe), ואם אין -
// את הטקסט של הדף בלי תפריטים, סקריפטים ועיצוב. שום דבר על המשתמש לא נשלח לאתר (הבקשה יוצאת מהשרת)

const PAGE_MAX_BYTES = 3 * 1024 * 1024;
const PAGE_TIMEOUT_MS = 12000;
const PAGE_MAX_REDIRECTS = 4;
const PAGE_USER_AGENT = "Mozilla/5.0 (compatible; NOT10.ai/1.0; +https://app.not10.ai)";

export type LdRecipe = {
    title: string;
    ingredients: string[];
    steps: string[];
    servings: number | null;
    minutes: number | null;
    kcalPerServing: number | null;
    keywords: string;
};

// ---------- כתובת: רק דף רגיל באינטרנט ----------
function privateIpv4(h: string): boolean {
    const p = h.split(".").map(Number);
    if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
    const [a, b, c] = p;
    return a === 0 || a === 10 || a === 127 || a >= 224 ||
        (a === 100 && b >= 64 && b <= 127) ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        (a === 192 && b === 0 && (c === 0 || c === 2)) ||
        (a === 198 && (b === 18 || b === 19)) ||
        (a === 198 && b === 51 && c === 100) ||
        (a === 203 && b === 0 && c === 113);
}
// כתובת IPv6: רק כתובות ציבוריות (2000::/3). כל השאר (::1, fc00::, fe80::, ::ffff:...) - לא
function privateIpv6(h: string): boolean {
    const first = h.split(":")[0];
    if (!first) return true;
    const n = parseInt(first, 16);
    return !(Number.isFinite(n) && n >= 0x2000 && n <= 0x3fff);
}
function privateIp(ip: string): boolean {
    const h = String(ip || "").toLowerCase().replace(/^\[|\]$/g, "");
    if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) return privateIpv4(h);
    if (h.includes(":")) return privateIpv6(h);
    return false;
}
function hostAllowed(host: string): boolean {
    const h = String(host || "").toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
    if (!h) return false;
    if (/^\d+\.\d+\.\d+\.\d+$/.test(h) || h.includes(":")) return !privateIp(h);
    // שם בלי נקודה (localhost, שמות של רשת פנימית) או סיומת פנימית
    if (!h.includes(".")) return false;
    if (/(^|\.)(localhost|local|internal|intranet|lan|home|corp|localdomain|home\.arpa)$/.test(h)) return false;
    return true;
}
function portAllowed(u: URL): boolean {
    return !u.port || u.port === "80" || u.port === "443";
}
export function recipeUrlFrom(raw: unknown): URL | null {
    const s = String(raw || "").trim();
    if (!s || s.length > 2048) return null;
    let u: URL;
    try { u = new URL(/^https?:\/\//i.test(s) ? s : "https://" + s); } catch { return null; }
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (u.username || u.password || !portAllowed(u) || !hostAllowed(u.hostname)) return null;
    return u;
}
// גם לפי ה-DNS: שם שמצביע לכתובת פנימית נחסם. בסביבה שאין בה בדיקת DNS - נשענים על הבדיקות שלמעלה
async function resolvesPublic(host: string): Promise<boolean> {
    // deno-lint-ignore no-explicit-any
    const D = (globalThis as any).Deno;
    const h = String(host || "").replace(/^\[|\]$/g, "");
    if (!D || typeof D.resolveDns !== "function" || /^\d+\.\d+\.\d+\.\d+$/.test(h) || h.includes(":")) return true;
    try {
        const [a, aaaa] = await Promise.all([
            D.resolveDns(h, "A").catch(() => []),
            D.resolveDns(h, "AAAA").catch(() => []),
        ]);
        return [...a, ...aaaa].every((ip: string) => !privateIp(ip));
    } catch {
        return true;
    }
}

// ---------- קריאת הדף ----------
async function readCapped(res: Response, cap: number): Promise<Uint8Array> {
    if (!res.body) return new Uint8Array();
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (size < cap) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        size += value.length;
    }
    if (size >= cap) await reader.cancel().catch(() => {});
    // דף ארוך מדי נחתך (נתוני המתכון יושבים בדרך כלל בתחילת הדף), לא נכשל
    const out = new Uint8Array(Math.min(size, cap));
    let off = 0;
    for (const c of chunks) {
        const take = Math.min(c.length, out.length - off);
        out.set(c.subarray(0, take), off);
        off += take;
        if (off >= out.length) break;
    }
    return out;
}
function decodePage(bytes: Uint8Array, type: string): string {
    let cs = (type.match(/charset=["']?([\w-]+)/i) || [])[1] || "";
    if (!cs) {
        const head = new TextDecoder("latin1").decode(bytes.subarray(0, 4096));
        cs = (head.match(/<meta[^>]+charset=["']?([\w-]+)/i) || [])[1] || "";
    }
    try { return new TextDecoder(cs || "utf-8").decode(bytes); } catch { return new TextDecoder("utf-8").decode(bytes); }
}
export async function fetchRecipePage(start: URL, lang = ""):
    Promise<{ ok: true; html: string; url: string } | { ok: false; reason: string }> {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), PAGE_TIMEOUT_MS);
    let url = start;
    const accLang = /^[a-z]{2}$/.test(lang) ? `${lang},en;q=0.6` : "en";
    try {
        for (let hop = 0; hop <= PAGE_MAX_REDIRECTS; hop++) {
            if (!portAllowed(url) || !hostAllowed(url.hostname) || !(await resolvesPublic(url.hostname))) return { ok: false, reason: "blocked" };
            const res = await fetch(url.href, {
                redirect: "manual",
                signal: ctl.signal,
                headers: {
                    "User-Agent": PAGE_USER_AGENT,
                    "Accept": "text/html,application/xhtml+xml;q=0.9,text/plain;q=0.5,*/*;q=0.2",
                    "Accept-Language": accLang,
                },
            });
            if (res.status >= 300 && res.status < 400) {
                const loc = res.headers.get("location");
                await res.body?.cancel().catch(() => {});
                if (!loc) return { ok: false, reason: "http_" + res.status };
                let next: URL;
                try { next = new URL(loc, url); } catch { return { ok: false, reason: "bad_redirect" }; }
                if (next.protocol !== "http:" && next.protocol !== "https:") return { ok: false, reason: "blocked" };
                url = next;
                continue;
            }
            if (!res.ok) { await res.body?.cancel().catch(() => {}); return { ok: false, reason: "http_" + res.status }; }
            const type = (res.headers.get("content-type") || "").toLowerCase();
            if (type && !/text\/html|application\/xhtml|text\/plain/.test(type)) { await res.body?.cancel().catch(() => {}); return { ok: false, reason: "not_html" }; }
            const html = decodePage(await readCapped(res, PAGE_MAX_BYTES), type);
            return { ok: true, html, url: url.href };
        }
        return { ok: false, reason: "too_many_redirects" };
    } catch {
        return { ok: false, reason: ctl.signal.aborted ? "timeout" : "network" };
    } finally {
        clearTimeout(timer);
    }
}

// ---------- טקסט ----------
const NAMED: Record<string, string> = {
    amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ensp: " ", emsp: " ", thinsp: " ",
    ndash: "–", mdash: "—", hellip: "…", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", laquo: "«", raquo: "»",
    frac12: "½", frac14: "¼", frac34: "¾", frac13: "⅓", frac23: "⅔", deg: "°", times: "×", middot: "·", bull: "•",
    shy: "", zwnj: "", zwj: "", lrm: "", rlm: "", reg: "®", copy: "©", trade: "™", sup2: "²", sup3: "³", minus: "−",
    eacute: "é", egrave: "è", ecirc: "ê", euml: "ë", agrave: "à", aacute: "á", acirc: "â", auml: "ä", atilde: "ã", aring: "å",
    iacute: "í", igrave: "ì", icirc: "î", iuml: "ï", oacute: "ó", ograve: "ò", ocirc: "ô", ouml: "ö", otilde: "õ", oslash: "ø",
    uacute: "ú", ugrave: "ù", ucirc: "û", uuml: "ü", ccedil: "ç", ntilde: "ñ", szlig: "ß", aelig: "æ", oelig: "œ",
};
export function decodeEntities(input: string): string {
    let s = String(input || "");
    // פעמיים: יש דפים שמקודדים פעמיים ("&amp;#8217;")
    for (let pass = 0; pass < 2 && /&(#x?[0-9a-f]+|[a-z][a-z0-9]*);/i.test(s); pass++) {
        s = s.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (m, e: string) => {
            if (e[0] === "#") {
                const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
                return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : "";
            }
            const v = NAMED[e] ?? NAMED[e.toLowerCase()];
            return v !== undefined ? v : m;
        });
    }
    return s;
}
function stripTags(input: string): string {
    let s = decodeEntities(input);
    s = s.replace(/<(br|hr)\b[^>]*>/gi, "\n").replace(/<\/(p|li|div|h[1-6]|tr)>/gi, "\n").replace(/<[^>]+>/g, "");
    return decodeEntities(s);
}
function oneLine(s: string): string {
    return String(s || "").replace(/\s+/g, " ").trim();
}
function lines(s: string): string[] {
    return String(s || "").split("\n").map(oneLine).filter(Boolean);
}

// הטקסט של הדף: בלי סקריפטים, עיצוב, תפריטים, כותרת ותחתית; עם הכותרת של הדף בראש
export function pageText(html: string, max = 16000): string {
    let s = String(html || "");
    const title = oneLine(stripTags((s.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || ""));
    s = s.replace(/<!--[\s\S]*?-->/g, " ")
        .replace(/<(script|style|noscript|svg|template|iframe|header|footer|nav|aside|form|button|select)\b[\s\S]*?<\/\1\s*>/gi, " ");
    const main = s.match(/<(article|main)\b[^>]*>([\s\S]*?)<\/\1\s*>/i);
    if (main && main[2].length > 1500) s = main[2];
    else {
        const body = s.match(/<body\b[^>]*>([\s\S]*)<\/body>/i);
        if (body) s = body[1];
    }
    s = s.replace(/<(br|hr)\b[^>]*>/gi, "\n")
        .replace(/<li\b[^>]*>/gi, "\n• ")
        .replace(/<\/(p|div|li|h[1-6]|tr|section|article|ul|ol|table|blockquote|dd|dt|figcaption|label)\s*>/gi, "\n")
        .replace(/<[^>]+>/g, " ");
    const out: string[] = [];
    for (const l of lines(decodeEntities(s))) {
        if (l === "•" || out[out.length - 1] === l) continue;
        out.push(l);
    }
    const text = out.join("\n");
    return ((title ? title + "\n\n" : "") + text).slice(0, max);
}

// ---------- נתוני המתכון המסודרים (JSON-LD) ----------
// deno-lint-ignore no-explicit-any
type Any = any;
function asArray(v: Any): Any[] {
    return v == null ? [] : Array.isArray(v) ? v : [v];
}
function textOf(v: Any): string {
    if (v == null) return "";
    if (typeof v === "string" || typeof v === "number") return stripTags(String(v));
    if (Array.isArray(v)) return v.map(textOf).filter(Boolean).join("\n");
    if (typeof v === "object") return textOf(v.text ?? v.name ?? v["@value"] ?? "");
    return "";
}
function parseLd(raw: string): Any {
    const s = String(raw || "").trim()
        .replace(/^<!--/, "").replace(/-->$/, "")
        .replace(/^\s*(\/\/)?\s*<!\[CDATA\[/, "").replace(/(\/\/)?\s*\]\]>\s*$/, "")
        .trim();
    try { return JSON.parse(s); } catch { /* שורות חדשות בתוך מחרוזת - יש דפים כאלה */ }
    try { return JSON.parse(s.replace(/[\u0000-\u001f]+/g, " ")); } catch { return null; }
}
function isRecipeNode(o: Any): boolean {
    return asArray(o && o["@type"]).some((t) => typeof t === "string" && /(^|[:/])Recipe$/i.test(t));
}
function findRecipe(node: Any, depth: number): Any {
    if (!node || depth > 6) return null;
    if (Array.isArray(node)) {
        for (const n of node) {
            const r = findRecipe(n, depth + 1);
            if (r) return r;
        }
        return null;
    }
    if (typeof node !== "object") return null;
    if (isRecipeNode(node)) return node;
    for (const key of ["@graph", "mainEntity", "mainEntityOfPage", "itemListElement", "item"]) {
        if (node[key] && typeof node[key] === "object") {
            const r = findRecipe(node[key], depth + 1);
            if (r) return r;
        }
    }
    return null;
}
function flattenSteps(v: Any, out: string[], depth: number): void {
    if (v == null || depth > 6) return;
    if (typeof v === "string") { lines(stripTags(v)).forEach((l) => out.push(l)); return; }
    if (Array.isArray(v)) { v.forEach((x) => flattenSteps(x, out, depth + 1)); return; }
    if (typeof v !== "object") return;
    const type = asArray(v["@type"]).join(" ");
    if (/HowToSection|ItemList/i.test(type) || (v.itemListElement && !v.text)) {
        // חלק במתכון ("לרוטב:") - הכותרת בשורה משלה, ואחריה השלבים שלו
        const name = oneLine(textOf(v.name));
        if (name) out.push(/[:：]$/.test(name) ? name : name + ":");
        flattenSteps(v.itemListElement, out, depth + 1);
        return;
    }
    lines(textOf(v.text ?? v.name ?? v.description ?? "")).forEach((l) => out.push(l));
}
function firstNumber(v: Any): number | null {
    for (const x of asArray(v)) {
        if (typeof x === "number" && x > 0) return x;
        const m = String(x ?? "").match(/\d{1,3}(?:[,\s]\d{3})+(?!\d)|\d+(?:[.,]\d+)?/);
        if (m) {
            const n = Number(/[,\s]\d{3}$/.test(m[0]) && !/[.,]\d{1,2}$/.test(m[0]) ? m[0].replace(/[,\s]/g, "") : m[0].replace(",", "."));
            if (Number.isFinite(n) && n > 0) return n;
        }
    }
    return null;
}
export function isoMinutes(v: Any): number | null {
    const s = String(asArray(v)[0] ?? "").trim();
    if (!s) return null;
    const m = s.match(/^P(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i);
    if (m) {
        const n = Math.round(Number(m[1] || 0) * 1440 + Number(m[2] || 0) * 60 + Number(m[3] || 0) + Number(m[4] || 0) / 60);
        return n > 0 && n < 100000 ? n : null;
    }
    const plain = s.match(/^(\d+)\s*(m|min|mins|minutes|דקות|דק׳|דק')?$/i);
    return plain && Number(plain[1]) > 0 ? Number(plain[1]) : null;
}
function toLdRecipe(o: Any): LdRecipe {
    const servingsRaw = firstNumber(o.recipeYield ?? o.yield);
    const servings = servingsRaw && servingsRaw < 1000 ? Math.round(servingsRaw) : null;
    const total = isoMinutes(o.totalTime);
    const prep = isoMinutes(o.prepTime);
    const cook = isoMinutes(o.cookTime);
    const kcal = firstNumber(o.nutrition && o.nutrition.calories);
    const steps: string[] = [];
    flattenSteps(o.recipeInstructions, steps, 0);
    return {
        title: oneLine(textOf(o.name) || textOf(o.headline)),
        ingredients: asArray(o.recipeIngredient ?? o.ingredients).map((x) => oneLine(textOf(x))).filter(Boolean),
        steps,
        servings,
        minutes: total ?? (prep || cook ? (prep || 0) + (cook || 0) : null),
        kcalPerServing: kcal && kcal < 20000 ? Math.round(kcal) : null,
        keywords: oneLine([o.recipeCategory, o.recipeCuisine, o.keywords].map((v) => asArray(v).map(textOf).join(", ")).filter(Boolean).join(" · ")).slice(0, 240),
    };
}
export function recipeFromJsonLd(html: string): LdRecipe | null {
    const re = /<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script\s*>/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(String(html || "")))) {
        const node = findRecipe(parseLd(m[1]), 0);
        if (!node) continue;
        const r = toLdRecipe(node);
        if (r.ingredients.length) return r;
    }
    return null;
}
// מה שנשלח ל-AI כשנמצאו נתונים מסודרים: קצר ונקי
export function ldRecipeText(r: LdRecipe): string {
    const out = [r.title];
    if (r.servings) out.push(`Servings: ${r.servings}`);
    if (r.minutes) out.push(`Total time: ${r.minutes} minutes`);
    if (r.kcalPerServing) out.push(`Calories per serving (stated on the page): ${r.kcalPerServing}`);
    if (r.keywords) out.push(`Category / keywords on the page: ${r.keywords}`);
    out.push("", "Ingredients:", ...r.ingredients);
    if (r.steps.length) out.push("", "Instructions:", ...r.steps);
    return out.join("\n").slice(0, 16000);
}
// כשה-AI לא זמין והדף נתן נתונים מסודרים - מחזירים אותם כמו שהם (בלי סוג ובלי הערכת קלוריות)
export function ldRecipeResult(r: LdRecipe) {
    return {
        title: r.title,
        ingredients: r.ingredients.join("\n"),
        instructions: r.steps.join("\n"),
        servings: r.servings,
        prep_minutes: r.minutes,
        grams_per_serving: null,
        calories: r.kcalPerServing && r.servings ? r.kcalPerServing * r.servings : null,
    };
}
