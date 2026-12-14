// Pure helpers of the food-lookup function (no network, no database) - tested by tests/food/external.mjs.
// Rule (2026-12-14, her ask: "no made-up calories"): a row leaves here only when its numbers are complete enough and
// physically possible. Everything is normalized to 100 g / 100 ml, or to one unit when the weight of a portion is unknown.

export interface FoodRow {
    name: string;
    basis: "g100" | "unit";
    kcal: number;
    protein: number | null;
    carbs: number | null;
    fat: number | null;
    unit_g: number | null;      // weight of one portion / unit, when known
    source: "tzameret" | "usda" | "openfoodfacts" | "web";
    source_url: string | null;
}

const KJ = 4.184;
const r1 = (n: number) => Math.round(n * 10) / 10;

// "1,234.5" / "12,5" / "12 g" / 12 -> number; anything else (empty, negative, text, NaN) -> null
export function num(v: unknown): number | null {
    if (v == null || v === "" || typeof v === "boolean") return null;
    let s = String(v).trim().replace(/[^\d.,eE+-]/g, "");
    if (!s) return null;
    s = /^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) ? s.replace(/,/g, "") : s.replace(",", ".");
    const n = Number(s);
    return Number.isFinite(n) && n >= 0 ? n : null;
}

// kcal from kcal, or from kJ when only kJ is given. `energy_100g` of the product database is always kJ
export function kcalOf(kcal: unknown, kj: unknown): number | null {
    const k = num(kcal);
    if (k != null) return k;
    const j = num(kj);
    return j == null ? null : j / KJ;
}

const cleanName = (s: unknown) => String(s ?? "").replace(/<[^>]*>/g, " ").replace(/[\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);

interface Raw { name: unknown; kcal: number | null; protein?: unknown; carbs?: unknown; fat?: unknown; fiber?: unknown; alcohol?: unknown; unit_g?: unknown; per: "g100" | "unit"; source: FoodRow["source"]; source_url?: string | null }

// The last gate: name, possible calories, possible macros, and calories that agree with the macros
export function checkRow(r: Raw): FoodRow | null {
    const name = cleanName(r.name);
    if (name.length < 2 || !/\p{L}/u.test(name)) return null;
    if (r.kcal == null || !Number.isFinite(r.kcal)) return null;
    const protein = num(r.protein), carbs = num(r.carbs), fat = num(r.fat), fiber = num(r.fiber) || 0, alcohol = num(r.alcohol) || 0;
    const unit = num(r.unit_g);
    const unit_g = unit != null && unit >= 1 && unit <= 1500 ? r1(unit) : null;
    if (r.per === "g100") {
        if (r.kcal > 905) return null;
        if ([protein, carbs, fat].some((x) => x != null && x > 101)) return null;
        if ((protein || 0) + (carbs || 0) + (fat || 0) > 106) return null;
    } else {
        if (r.kcal > 2500) return null;
        if (unit_g && r.kcal / unit_g > 9.05) return null;
    }
    // all three macros are known -> the calories have to be close to 4/4/9 (fiber 2, alcohol 7 per gram)
    if (protein != null && carbs != null && fat != null) {
        const est = protein * 4 + carbs * 4 + fat * 9 + fiber * 2 + alcohol * 5.5;
        const slack = r.per === "g100" ? 30 : 60;
        if (r.kcal > est * 1.35 + slack) return null;
        if (r.kcal < est * 0.6 - slack) return null;
    }
    return { name, basis: r.per, kcal: r1(r.kcal), protein: protein == null ? null : r1(protein), carbs: carbs == null ? null : r1(carbs), fat: fat == null ? null : r1(fat), unit_g, source: r.source, source_url: r.source_url || null };
}

// A row of the two official tables (always per 100 g)
// deno-lint-ignore no-explicit-any
export function fromReference(r: any, source: "tzameret" | "usda"): FoodRow | null {
    if (!r) return null;
    return checkRow({ name: r.name, kcal: num(r.kcal_100g), protein: r.protein_100g, carbs: r.carbs_100g, fat: r.fat_100g, per: "g100", source });
}

// A product of the open product database: per 100 g/ml; else its portion values turned into 100 g; else one portion
// deno-lint-ignore no-explicit-any
export function fromProduct(p: any, language = "en"): FoodRow | null {
    if (!p || typeof p !== "object") return null;
    const n = p.nutriments || {};
    const brandRaw = Array.isArray(p.brands) ? p.brands[0] : String(p.brands || "").split(",")[0];
    const brand = cleanName(String(brandRaw || "").replace(/^[a-z]{2}:/i, ""));
    let name = cleanName(p[`product_name_${language}`] || p.product_name || p.product_name_en || p.generic_name);
    if (!name) return null;
    if (brand && brand.length <= 24 && !name.toLowerCase().includes(brand.toLowerCase())) name = cleanName(`${name} · ${brand}`);
    const servingText = String(p.serving_size || "").match(/(\d+(?:[.,]\d+)?)\s*(g|gr|gram|grams|ml|גרם|ג|מ"?ל)/i);
    const serving = num(p.serving_quantity) || (servingText ? num(servingText[1]) : null);
    const url = p.code ? `https://world.openfoodfacts.org/product/${String(p.code).replace(/\D/g, "")}` : null;
    // a "portion" above 400 g is really the whole package (a 1 L carton) - not one serving
    const base = { name, source: "openfoodfacts" as const, source_url: url, unit_g: serving && serving <= 400 ? serving : null };
    const k100 = kcalOf(n["energy-kcal_100g"], n["energy-kj_100g"] ?? n["energy_100g"]);
    if (k100 != null) return checkRow({ ...base, kcal: k100, protein: n.proteins_100g, carbs: n.carbohydrates_100g, fat: n.fat_100g, fiber: n.fiber_100g, alcohol: n.alcohol_100g, per: "g100" });
    const kServ = kcalOf(n["energy-kcal_serving"], n["energy-kj_serving"] ?? n["energy_serving"]);
    if (kServ == null) return null;
    if (serving) {
        const f = 100 / serving;
        const x = (v: unknown) => { const k = num(v); return k == null ? null : k * f; };
        return checkRow({ ...base, kcal: kServ * f, protein: x(n.proteins_serving), carbs: x(n.carbohydrates_serving), fat: x(n.fat_serving), fiber: x(n.fiber_serving), alcohol: x(n.alcohol_serving), per: "g100" });
    }
    return checkRow({ ...base, kcal: kServ, protein: n.proteins_serving, carbs: n.carbohydrates_serving, fat: n.fat_serving, per: "unit", unit_g: null });
}

const urlKey = (u: unknown) => { try { const x = new URL(String(u)); return /^https?:$/.test(x.protocol) ? (x.hostname.replace(/^www\./, "") + x.pathname.replace(/\/+$/, "")).toLowerCase() : null; } catch { return null; } };

// A row the web search reported. It must carry the address of a page that really came back from the search - no page, no row
// deno-lint-ignore no-explicit-any
export function fromWeb(r: any, foundUrls: string[]): FoodRow | null {
    if (!r || typeof r !== "object") return null;
    const key = urlKey(r.source_url);
    if (!key || !foundUrls.some((u) => urlKey(u) === key)) return null;
    const kcal = kcalOf(r.kcal, r.kj);
    const grams = num(r.portion_grams);
    const base = { name: r.name, source: "web" as const, source_url: String(r.source_url), unit_g: grams };
    if (r.basis === "per_100g" || r.basis === "per_100ml") return checkRow({ ...base, kcal, protein: r.protein, carbs: r.carbs, fat: r.fat, per: "g100" });
    if (r.basis !== "per_portion" || kcal == null) return null;
    if (grams) {
        const f = 100 / grams;
        const x = (v: unknown) => { const k = num(v); return k == null ? null : k * f; };
        return checkRow({ ...base, kcal: kcal * f, protein: x(r.protein), carbs: x(r.carbs), fat: x(r.fat), per: "g100" });
    }
    return checkRow({ ...base, kcal, protein: r.protein, carbs: r.carbs, fat: r.fat, per: "unit", unit_g: null });
}

// --- How close a name is to what was written (0..1). Hebrew one-letter prefixes and plural endings are ignored ---
const words = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[֑-ׇ]/g, "").replace(/["'`׳״’]/g, "").split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1 && !/^\d+$/.test(w));
const stem = (w: string) => (/[א-ת]/.test(w) ? w.replace(/(?:ים|ות|ה|י)$/, "") : w.replace(/s$/, "").replace(/e$/, ""));
function wordMatch(a: string, b: string): boolean {
    if (a === b) return true;
    const x = stem(a), y = stem(b);
    if (x.length >= 2 && x === y) return true;
    if (/^[הובלמשכ]/.test(a) && a.length > 3 && stem(a.slice(1)) === y) return true;
    return x.length >= 4 && y.length >= 4 && (x.startsWith(y) || y.startsWith(x));
}
const CJK = /[぀-ヿ㐀-鿿฀-๿]/;
export function similarity(query: string, name: string): number {
    const q = query.normalize("NFKC").toLowerCase().trim(), n = name.normalize("NFKC").toLowerCase();
    if (!q) return 0;
    if (CJK.test(q)) return n.includes(q) ? 1 : q.length > 2 && n.includes(q.slice(0, Math.ceil(q.length / 2))) ? 0.6 : 0;
    const qw = words(q), nw = words(n);
    if (!qw.length || !nw.length) return 0;
    const hit = qw.filter((w) => nw.some((x) => wordMatch(w, x))).length / qw.length;
    return hit === 0 ? 0 : hit - Math.min(0.3, Math.max(0, nw.length - qw.length) * 0.03);
}

// Best rows first, without near-duplicates (the same name - the brand aside - with calories within 4%), at most `max`
export function rankRows(query: string, rows: (FoodRow | null)[], max = 5, minScore = 0.45): FoodRow[] {
    const list = rows.filter((r): r is FoodRow => !!r)
        .map((r, i) => ({ r, i, s: similarity(query, r.name) + (r.protein != null && r.carbs != null && r.fat != null ? 0.05 : 0) }))
        .filter((x) => x.s >= minScore)
        .sort((a, b) => b.s - a.s || a.i - b.i);
    const key = (r: FoodRow) => words(r.name.split(" · ")[0]).sort().join(" ");
    const out: FoodRow[] = [];
    for (const { r } of list) {
        const k = key(r);
        if (out.some((o) => key(o) === k && o.basis === r.basis && Math.abs(o.kcal - r.kcal) <= Math.max(8, o.kcal * 0.04))) continue;
        out.push(r);
        if (out.length >= max) break;
    }
    return out;
}

// "7290000066318" / "729-0000-066318" -> the barcode digits, else null
export function barcodeOf(text: string): string | null {
    const s = String(text || "").trim();
    if (!/^[\d\s-]+$/.test(s)) return null;
    const d = s.replace(/\D/g, "");
    return d.length === 8 || (d.length >= 12 && d.length <= 14) ? d : null;
}
