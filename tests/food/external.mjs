// בדיקות של התוצאות ממאגרי המוצרים ומהחיפוש ברשת (בלי רשת): נתון חלקי, יחידה אחרת, ריק, ומספרים לא הגיוניים.
// הרצה: node tests/food/external.mjs
import { barcodeOf, fromProduct, fromReference, fromWeb, kcalOf, num, rankRows, similarity } from '../../supabase/functions/_shared/food-lookup-core.ts';
let bad = 0, n = 0;
const ok = (name, cond, got) => { n++; if (!cond) { bad++; console.log('FAIL', name, got === undefined ? '' : JSON.stringify(got)); } };
const near = (a, b, d = 1) => a != null && Math.abs(a - b) <= d;
const P = (nutriments, x = {}) => ({ code: '7290000000001', product_name: 'חטיף בוטנים', nutriments, ...x });

// מלא, ל-100 גרם
let r = fromProduct(P({ 'energy-kcal_100g': 535, proteins_100g: 17, carbohydrates_100g: 49, fat_100g: 30 }, { brands: 'xx:אסם', serving_quantity: 25 }), 'he');
ok('מלא', r && r.kcal === 535 && r.basis === 'g100' && r.unit_g === 25 && r.protein === 17 && /אסם/.test(r.name) && !/xx:/.test(r.name), r);
// יחידה אחרת: רק קילו-ג'אול
r = fromProduct(P({ 'energy-kj_100g': 2232, proteins_100g: 17, carbohydrates_100g: 49, fat_100g: 30 })); ok("רק קילו-ג'אול", r && near(r.kcal, 533.5), r);
r = fromProduct(P({ energy_100g: 2232 })); ok('energy_100g = קילו-ג\'אול', r && near(r.kcal, 533.5) && r.protein === null, r);
// רק למנה, עם משקל מנה > מנורמל ל-100 גרם
r = fromProduct(P({ 'energy-kcal_serving': 134, proteins_serving: 4.25, carbohydrates_serving: 12.25, fat_serving: 7.5 }, { serving_quantity: 25 })); ok('למנה > ל-100 גרם', r && r.basis === 'g100' && near(r.kcal, 536) && near(r.protein, 17), r);
r = fromProduct(P({ 'energy-kcal_serving': 84 }, { serving_size: '200 ml' })); ok('משקה: 200 מ״ל מנה', r && r.basis === 'g100' && near(r.kcal, 42) && r.unit_g === 200, r);
// רק למנה, בלי משקל > יחידה אחת
r = fromProduct(P({ 'energy-kcal_serving': 134 })); ok('למנה בלי משקל = יחידה', r && r.basis === 'unit' && r.kcal === 134 && r.unit_g === null, r);
// תוצאה חלקית: בלי קלוריות = לא מוצג. בלי חלבון = null ולא 0
ok('בלי קלוריות', fromProduct(P({ proteins_100g: 17 })) === null); ok('בלי ערכים', fromProduct({ code: '1', product_name: 'במבה' }) === null); ok('בלי שם', fromProduct({ nutriments: { 'energy-kcal_100g': 100 } }) === null);
r = fromProduct(P({ 'energy-kcal_100g': 535 })); ok('בלי חלבון = לא ידוע', r && r.protein === null && r.carbs === null && r.fat === null, r);
// ריק / שבור
[null, undefined, {}, [], '', 'x', 5, { nutriments: null, product_name: 'a' }].forEach((x, i) => ok('ריק ' + i, fromProduct(x) === null));
ok('רשימה ריקה', rankRows('במבה', []).length === 0); ok('רק null', rankRows('במבה', [null, null]).length === 0);
// מספרים לא הגיוניים
ok('מעל 900 ל-100 גרם', fromProduct(P({ 'energy-kcal_100g': 2232 })) === null); ok('שלילי', fromProduct(P({ 'energy-kcal_100g': -5 })) === null); ok('NaN', fromProduct(P({ 'energy-kcal_100g': 'abc' })) === null); ok('Infinity', fromProduct(P({ 'energy-kcal_100g': Infinity })) === null);
ok('מאקרו לא מתאים לקלוריות', fromProduct(P({ 'energy-kcal_100g': 531, proteins_100g: 9.2, carbohydrates_100g: .5, fat_100g: 27.8, fiber_100g: 10 })) === null);
ok('קילו-ג\'אול בשדה של קלוריות', fromProduct(P({ 'energy-kcal_100g': 837, proteins_100g: 10, carbohydrates_100g: 30, fat_100g: 4 })) === null);
ok('סכום מאקרו מעל 100 גרם', fromProduct(P({ 'energy-kcal_100g': 400, proteins_100g: 60, carbohydrates_100g: 60, fat_100g: 5 })) === null);
r = fromProduct(P({ 'energy-kcal_100g': 0, proteins_100g: 0, carbohydrates_100g: 0, fat_100g: 0 }, { product_name: 'מים מינרליים' })); ok('0 קלוריות אמיתי', r && r.kcal === 0, r);
r = fromProduct(P({ 'energy-kcal_100g': 43, proteins_100g: .5, carbohydrates_100g: 3.6, fat_100g: 0, alcohol_100g: 4 }, { product_name: 'בירה' })); ok('אלכוהול', r && r.kcal === 43, r);
ok('משקל מנה לא הגיוני', fromProduct(P({ 'energy-kcal_100g': 100 }, { serving_quantity: 99999 })).unit_g === null);
// מספרים
ok('1,234.5', num('1,234.5') === 1234.5); ok('12,5', num('12,5') === 12.5); ok("'12 g'", num('12 g') === 12); ok('ריק', num('') === null && num(null) === null && num(undefined) === null && num(true) === null); ok('kJ', near(kcalOf(null, 418.4), 100));
// הטבלאות הרשמיות
r = fromReference({ name: 'כבד עוף, מבושל', kcal_100g: '167', protein_100g: '24.5', fat_100g: '6.5', carbs_100g: '0.9' }, 'tzameret'); ok('טבלה רשמית', r && r.kcal === 167 && r.protein === 24.5, r); ok('טבלה ריקה', fromReference(null, 'usda') === null && fromReference({}, 'usda') === null);
// חיפוש ברשת: רק עם דף שבאמת חזר מהחיפוש
const W = { name: 'עוגיית לוטוס', basis: 'per_100g', kcal: 484, protein: 4.9, carbs: 72.6, fat: 19, source_url: 'https://www.example.com/lotus/' }, urls = ['http://example.com/lotus', 'https://b.example/x?y=1'];
ok('רשת: מקור קיים', fromWeb(W, urls)?.kcal === 484); ok('רשת: בלי מקור', fromWeb({ ...W, source_url: '' }, urls) === null); ok('רשת: מקור שלא חזר בחיפוש', fromWeb({ ...W, source_url: 'https://made-up.example/lotus' }, urls) === null); ok('רשת: אין תוצאות חיפוש', fromWeb(W, []) === null);
r = fromWeb({ ...W, basis: 'per_portion', kcal: 38, protein: .4, carbs: 5.7, fat: 1.5, portion_grams: 7.8 }, urls); ok('רשת: מנה עם משקל', r && r.basis === 'g100' && near(r.kcal, 487, 1) && r.unit_g === 7.8, r);
r = fromWeb({ ...W, basis: 'per_portion', kcal: 560, protein: null, carbs: null, fat: null }, urls); ok('רשת: מנה בלי משקל', r && r.basis === 'unit' && r.kcal === 560, r); ok('רשת: בלי מספר', fromWeb({ ...W, kcal: null }, urls) === null); ok('רשת: בסיס לא ידוע', fromWeb({ ...W, basis: 'per_box' }, urls) === null); r = fromWeb({ ...W, kcal: null, kj: 2025 }, urls); ok("רשת: קילו-ג'אול", r && near(r.kcal, 484), r);
// דמיון, סדר וכפילויות
ok('דומה', similarity('כבד עוף', 'כבד עוף, מבושל') > similarity('כבד עוף', 'חזה עוף, מבושל')); ok('לא קשור', similarity('במבה', 'שוקולד חלב') === 0); ok('רבים', similarity('עוגיות שקדים', 'עוגיית שקדים') > .4); ok('ה הידיעה', similarity('הקפה', 'קפה') > .9); ok('אנגלית', similarity('rice cakes', 'Rice cake, plain') > .8); ok('יפנית', similarity('納豆', '納豆ごはん') === 1); ok('תאילנדית', similarity('ผัดไทย', 'ข้าว') === 0);
const row = (name, kcal) => ({ name, kcal, basis: 'g100', protein: 1, carbs: 1, fat: 1, unit_g: null, source: 'openfoodfacts', source_url: null });
let l = rankRows('במבה', [row('שוקולד', 500), row('במבה', 535), row('במבה', 536), row('במבה נוגט', 560), row('במבה', 350)]); ok('בלי כפילויות ובלי לא קשור', l.length === 3 && l[0].kcal === 535 && l.every(x => /במבה/.test(x.name)), l.map(x => x.name + x.kcal)); ok('עד 5', rankRows('במבה', Array.from({ length: 12 }, (_, i) => row('במבה ' + 'אבגדהוזחטיכל'[i] + 'ק', 100 + i * 40))).length === 5);
// ברקוד
ok('ברקוד', barcodeOf('7290000066318') === '7290000066318' && barcodeOf(' 729-0000-066318 ') === '7290000066318' && barcodeOf('12345678') === '12345678'); ok('לא ברקוד', [barcodeOf('150'), barcodeOf('150 גרם'), barcodeOf('729000006631x'), barcodeOf(''), barcodeOf('1234567890')].every(x => x === null));
console.log(`${n} בדיקות, ${bad} נכשלו`); process.exit(bad ? 1 : 0);
