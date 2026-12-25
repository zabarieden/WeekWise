// --- טבלת האימונים (לפי בקשה מפורשת, 2026-10-13: "בספורט שתהיה אפשרות לעשות טבלה של אימונים איזה אימון מתי ובאיזה
// שעות ובאלו ימים... ולשלב בהיום שלי"). הבחירות שלה מתוך 20 עיצובים: ברירת המחדל היא ציר זמן של השבוע (4) יחד עם
// האימון של היום בגדול (16) - "תנסה לשלב נראה איך יצא"; בהיום שלי - צ'יפ קטן ליד המים (ה2). התוספות שבחרה: ✓ נרשם
// בהיסטוריית הספורט (ת1), ימי מנוחה (ת3), עצימות שנשמרת גם בהיסטוריה (ת4), מקום + "אחר" (ת5), מטרה שבועית (ת6),
// רצף שבועות (ת7), תוכניות מוכנות (ת8), תרגילים בתוך אימון - רק לכוח / פונקציונלי / שחייה (ת10), טיימר שמופיע גם
// במסך הבית (ת12), והאתגר "שבועיים של תנועה" ב-New Me נספר לבד (ת13). "להעביר אימון שלא נעשה" (ת11) - לא, בכוונה:
// "אנחנו רוצים שאנשים יעמדו במטרות שלהם". כל שורה ב-workout_plan היא אימון קבוע בימים מסוימים (או יום מנוחה) ---

// בלי אימוג'ים (לפי בקשה מפורשת: "תוריד את כל האימוגים... אפשר גם צבע... שחיה כוכב קטן כחול והליכה כוכב ירוק... בלי
// עיגול רק כוכב ובסוף כל הכוכבים יכנסו לצנצנת"): לכל סוג אימון כוכב בצבע משלו, וכל אימון שנעשה השבוע נופל לצנצנת
const WORKOUT_KINDS = [
    { k: 'running', color: '#f472b6', sport: 'running' },
    { k: 'walking', color: '#4ade80', met: 3.5 },
    { k: 'cycling', color: '#fb923c', sport: 'cycling' },
    { k: 'swimming', color: '#60a5fa', sport: 'swimming', exercises: true },
    // ⚖️ כוח 3.5 (רוב הזמן מנוחה בין סטים), פונקציונלי 5 - ר' sportBurnKcal ב-app.js (2026-12-15)
    { k: 'strength', color: '#a78bfa', exercises: true, met: 3.5 },
    { k: 'functional', color: '#818cf8', exercises: true, met: 5 },
    { k: 'hiit', color: '#fbbf24', met: 8 },
    { k: 'yoga', color: '#2dd4bf', met: 2.5 },
    { k: 'pilates', color: '#e879f9', met: 3 },
    { k: 'dance', color: '#22d3ee', met: 5.5 },
];
// אימון "אחר" וסוגי ספורט שמורים: צבע קבוע לפי השם
const WORKOUT_CUSTOM_COLORS = ['#f9a8d4', '#fcd34d', '#86efac', '#93c5fd', '#c4b5fd', '#5eead4', '#fdba74', '#f0abfc'];
const WORKOUT_PLACES = ['home', 'gym', 'park', 'pool'];
const WORKOUT_INTENSITIES = ['easy', 'medium', 'hard'];
// עצימות משנה מעט את הערכת השריפה (תמיד "~")
const WORKOUT_INTENSITY_FACTOR = { easy: 0.85, medium: 1, hard: 1.2 };

// תוכניות מוכנות (ת8). שמות התרגילים נכתבים בשפת האפליקציה ברגע שבוחרים תוכנית
const WORKOUT_READY_PLANS = [
    { key: 'beginner', items: [
        { kind: 'walking', days: [0], duration: 30, intensity: 'easy' },
        { kind: 'strength', days: [2], duration: 25, intensity: 'easy', exercises: [['squat', 3, '10'], ['pushup', 3, '8'], ['plank', 3, '20″']] },
        { kind: 'walking', days: [4], duration: 30, intensity: 'easy' },
        { kind: 'rest', days: [6] },
    ] },
    { key: 'strength_cardio', items: [
        { kind: 'strength', days: [0], duration: 40, intensity: 'medium', exercises: [['squat', 3, '12'], ['lunge', 3, '10'], ['pushup', 3, '10'], ['plank', 3, '30″']] },
        { kind: 'running', days: [1], duration: 30, intensity: 'medium' },
        { kind: 'strength', days: [3], duration: 40, intensity: 'medium', exercises: [['bridge', 3, '12'], ['squat', 3, '12'], ['pushup', 3, '10'], ['plank', 3, '30″']] },
        { kind: 'cycling', days: [4], duration: 40, intensity: 'medium' },
        { kind: 'hiit', days: [6], duration: 20, intensity: 'hard' },
        { kind: 'rest', days: [5] },
    ] },
    { key: 'yoga', items: [
        { kind: 'yoga', days: [0, 2, 4], duration: 30, intensity: 'easy' },
        { kind: 'walking', days: [5], duration: 30, intensity: 'easy' },
        { kind: 'rest', days: [6] },
    ] },
    { key: 'run5k', items: [
        { kind: 'running', days: [0], duration: 25, intensity: 'easy' },
        { kind: 'running', days: [2], duration: 25, intensity: 'medium' },
        { kind: 'running', days: [4], duration: 30, intensity: 'medium' },
        { kind: 'running', days: [6], duration: 35, intensity: 'easy' },
        { kind: 'rest', days: [5] },
    ] },
];

let workoutPlan = [];
let workoutPlanLoaded = false;
let workoutWeekSessions = [];
let workoutWeekDone = new Map();       // `${planId}|${date}` → השורה ב-sport_sessions
let workoutWeekLoadedFor = null;
let workoutGoal = { kind: 'count', value: null };
let workoutStreak = 0;
let workoutPanel = null;               // 'goal' | 'ready' | null - השורה שנפתחת מ-⋯
let workoutExpanded = new Set();       // אימונים שרשימת התרגילים שלהם פתוחה בכרטיס של היום

function wkEsc(s) { return escapeHtmlForReport(s == null ? '' : String(s)); }
function wkDays(row) { return Array.isArray(row && row.days) ? row.days.map(Number) : []; }
function wkKindInfo(row) { return WORKOUT_KINDS.find(k => k.k === (row && row.kind)) || null; }
function wkIsRest(row) { return !!row && row.kind === 'rest'; }
function wkHashColor(name) { let h = 0; for (const ch of String(name || '')) h = (h * 31 + ch.codePointAt(0)) >>> 0; return WORKOUT_CUSTOM_COLORS[h % WORKOUT_CUSTOM_COLORS.length]; }
// "אחר" / סוג ספורט שמור: שם שהוא בעצם סוג מוכר ("יוגה בבוקר") מקבל את הצבע שלו, אחרת צבע קבוע לפי השם
function wkNameColor(name) {
    const info = WORKOUT_KINDS.find(k => k.k === wkGuessKind(name));
    return info ? info.color : wkHashColor(name || '');
}
// הצבע של האימון (ליום מנוחה אין)
function wkColor(row) {
    if (!row || wkIsRest(row)) return null;
    const info = wkKindInfo(row);
    return info ? info.color : wkNameColor(row.custom_name);
}
function wkCVar(row) { const c = wkColor(row); return c ? ` style="--wk-c:${c}"` : ''; }
// אימון שנרשם השבוע (גם רישום רגיל, לא מהטבלה) - הכוכב שלו בצנצנת בצבע של הסוג
function wkSessionColor(s) {
    const row = s.source_workout_id ? workoutPlan.find(w => w.id === s.source_workout_id) : null;
    if (row && !wkIsRest(row)) return wkColor(row);
    const info = s.sport_type && s.sport_type !== 'custom' ? WORKOUT_KINDS.find(k => k.k === s.sport_type) : null;
    return info ? info.color : wkNameColor(s.custom_type_name || s.sport_type || '');
}
// מסך הספורט ("רישום אימון", הסוגים השמורים, ההיסטוריה): אותו כוכב, באותו צבע כמו בטבלת האימונים
function wkSportStar(sportType, customName) {
    if (!sportType || sportType === 'custom' && !customName) return '';
    return wkStarSvg(wkSessionColor({ sport_type: sportType, custom_type_name: customName || null }), 'wk-star-inline');
}
// הבועות הקבועות (ריצה / אופניים / שחייה) - הכוכב נכנס ל-<span data-sport-star> שליד התווית, כך שהחלפת שפה לא מוחקת אותו
function wkFillSportStars(root) {
    (root || document).querySelectorAll('[data-sport-star]').forEach(el => { el.innerHTML = wkSportStar(el.dataset.sportStar); });
}
// כוכב מעוגל עם ברק קטן - בציר הזמן, בכרטיס של היום, בלוח, בבחירת הסוג ובצ'יפ של היום שלי
const WK_STAR_D = 'M12 3.2L14.53 9.32L21.13 9.83L16.09 14.13L17.64 20.57L12 17.1L6.36 20.57L7.91 14.13L2.87 9.83L9.47 9.32Z';
function wkStarSvg(color, cls) {
    return `<svg class="wk-star${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" style="--wk-c:${color}"><path class="wk-star-shape" d="${WK_STAR_D}"/><ellipse class="wk-star-shine" cx="9.7" cy="10.3" rx="1.5" ry="0.85" transform="rotate(-35 9.7 10.3)"/></svg>`;
}
function wkStar(row, cls) { const c = wkColor(row); return c ? wkStarSvg(c, cls) : ''; }

// ---------- ⭐⭐ כוכב כפול (הבחירה שלה, 2026-11-25: 14 "חופפים · כמעט אחד"): אותו סוג אימון פעמיים באותו יום = שני כוכבים
// כמעט זה על זה - מאחור בצבע הרגיל, מלפנים בגוון כהה יותר של אותו צבע (הליכה ירוק → ירוק כהה, ריצה ורוד → ורוד כהה).
// שלוש פעמים ומעלה - שלושה כוכבים באותו סגנון. בצנצנת, בטבלה (ציר הזמן והלוח), בכרטיס של היום ובתמונת השיתוף ----------
function wkDarker(hex, amount = 0.27) {
    const m = String(hex || '').match(/^#?([0-9a-f]{6})$/i);
    if (!m) return hex;
    const n = parseInt(m[1], 16);
    let r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
        h /= 6;
    }
    // amount שלילי = בהיר יותר (בשביל אותו סוג פעם שלישית באותו יום)
    l = Math.min(0.9, Math.max(0.16, l - amount));
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = tt => { tt = (tt + 1) % 1; return tt < 1 / 6 ? p + (q - p) * 6 * tt : tt < 0.5 ? q : tt < 2 / 3 ? p + (q - p) * (2 / 3 - tt) * 6 : p; };
    return '#' + [f(h + 1 / 3), f(h), f(h - 1 / 3)].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
}
// הצבעים מאחור → מלפנים
function wkMultiColors(color, n) { return n >= 3 ? [color, wkDarker(color, 0.13), wkDarker(color)] : [color, wkDarker(color)]; }
// ההזזה בין כוכב לכוכב (ביחידות של כוכב 24). הוגדלה (2026-11-26, "לא רואים את ה-2 כוכבים... לבדוק שרואים גם מהנייד"):
// בגודל של נייד שני הכוכבים נראו ככוכב אחד - עכשיו עדיין חופפים, אבל רואים בבירור שהם שניים
const WK_MULTI_DX = 6.6, WK_MULTI_DY = 3.9;
// הכוכבים עצמם (בלי ה-svg) - בפינה (0,0), ברוחב 24 + DX·(n-1) ובגובה 24 + DY·(n-1)
function wkMultiStarParts(color, n) {
    const cols = wkMultiColors(color, n);
    const k = cols.length - 1;
    return cols.map((c, i) => {
        const x = (WK_MULTI_DX * (k - i)).toFixed(2), y = (WK_MULTI_DY * i).toFixed(2);
        const shine = i === k ? '<ellipse class="wk-star-shine" cx="9.7" cy="10.3" rx="1.5" ry="0.85" transform="rotate(-35 9.7 10.3)"/>' : '';
        return `<g transform="translate(${x} ${y})" style="--wk-c:${c}"><path class="wk-star-shape" d="${WK_STAR_D}"/>${shine}</g>`;
    }).join('');
}
function wkMultiStarSvg(color, n, cls) {
    const k = Math.min(3, n) - 1;
    return `<svg class="wk-star wk-star-multi${cls ? ' ' + cls : ''}" viewBox="0 0 ${(24 + WK_MULTI_DX * k).toFixed(2)} ${(24 + WK_MULTI_DY * k).toFixed(2)}" aria-hidden="true" style="--wk-c:${color}">${wkMultiStarParts(color, n)}</svg>`;
}
// כמה אימונים מאותו סוג (אותו צבע) נרשמו בתאריך הזה השבוע
function wkSameKindCount(date, color) {
    if (!color) return 0;
    return workoutWeekSessions.filter(s => s.session_date === date && wkSessionColor(s) === color).length;
}
// הכוכב של אימון בטבלה ביום מסוים: כפול/משולש כשהסוג הזה נעשה כמה פעמים באותו יום - על האימון הראשון מהסוג הזה ביום
function wkDayStar(w, date, dayItems, cls) {
    const c = wkColor(w);
    if (!c) return '';
    const n = wkSameKindCount(date, c);
    const first = (dayItems || []).find(x => wkColor(x) === c);
    return n >= 2 && (!first || first === w) ? wkMultiStarSvg(c, n, cls) : wkStarSvg(wkDayColor(w, dayItems), cls);
}
// 🎨 אותו סוג אימון כמה פעמים באותו יום (לפי בקשה מפורשת, 2026-11-26: "צריך צבעים שונים אם יש הליכה פעמיים ביום... וגם
// הרקע בטבלת שבוע... כל צבע בצבע שלו רק יותר כהה או בהיר"): הראשון בצבע הרגיל, השני כהה יותר, השלישי בהיר יותר -
// הכוכב והרקע של השורה (--wk-c) בציר של השבוע ובלוח
function wkDayColor(w, dayItems) {
    const c = wkColor(w);
    if (!c || !dayItems) return c;
    const k = dayItems.filter(x => wkColor(x) === c).indexOf(w);
    return k <= 0 ? c : k === 1 ? wkDarker(c, 0.25) : wkDarker(c, -0.16);
}
function wkCVarDay(w, dayItems) { const c = wkDayColor(w, dayItems); return c ? ` style="--wk-c:${c}"` : ''; }
// אייקונים קטנים (SVG, בצבע הטקסט) במקום תווים - כך הם תמיד במרכז הכפתור ונראים אותו דבר בכל טלפון
const WK_ICONS = {
    // ＋ / − מצוירים ולא אות: האות של הגופן יושבת נמוך בעיגול (בקשתה 2026-12-08: "לתקן את ה+ ו מ - שיהיה ממרוכז")
    plus: '<svg class="wk-ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="M12 5.5v13M5.5 12h13"/></svg>',
    minus: '<svg class="wk-ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="M5.5 12h13"/></svg>',
    play:'<svg class="wk-ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7.6 5.6v12.8a1 1 0 0 0 1.52.85l10.2-6.4a1 1 0 0 0 0-1.7L9.12 4.75A1 1 0 0 0 7.6 5.6z"/></svg>',
    pause: '<svg class="wk-ico" viewBox="0 0 24 24" aria-hidden="true"><rect fill="currentColor" x="6.5" y="5" width="4" height="14" rx="1.4"/><rect fill="currentColor" x="13.5" y="5" width="4" height="14" rx="1.4"/></svg>',
    check: '<svg class="wk-ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M5 12.6l4.4 4.4L19 7.4"/></svg>',
    x: '<svg class="wk-ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M7 7l10 10M17 7L7 17"/></svg>',
    bell: '<svg class="wk-ico" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></g></svg>',
    routine: '<svg class="wk-ico" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/></g></svg>',
    spark: '<svg class="wk-ico" viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><path d="M11 2.5c.7 4.6 2.6 6.5 7.2 7.2-4.6.7-6.5 2.6-7.2 7.2-.7-4.6-2.6-6.5-7.2-7.2C8.4 9 10.3 7.1 11 2.5z"/><path d="M18.5 14.5c.35 2.1 1.2 2.95 3.3 3.3-2.1.35-2.95 1.2-3.3 3.3-.35-2.1-1.2-2.95-3.3-3.3 2.1-.35 2.95-1.2 3.3-3.3z" opacity="0.75"/></g></svg>',
    // ✏️ / 🕐 - עריכה ושעה גלויות (בקשתה 2026-11-24: "זה לא מובן איפה אפשר לשנות או לערוך את האימון והשעה")
    pen: '<svg class="wk-ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg>',
    clock: '<svg class="wk-ico" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></g></svg>',
    // "אימוג'י אחד של כח או משקולות להכל" - משקולת אחת, בצבע של הערכה
    dumbbell: '<svg class="wk-ico" viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><rect x="5" y="6" width="3.2" height="12" rx="1.3"/><rect x="15.8" y="6" width="3.2" height="12" rx="1.3"/><rect x="1.8" y="8.6" width="2.6" height="6.8" rx="1.1"/><rect x="19.6" y="8.6" width="2.6" height="6.8" rx="1.1"/><rect x="8" y="10.9" width="8" height="2.2" rx="1.1"/></g></svg>',
};
// בטקסט שיוצא מהאפליקציה (תזכורת, Google Calendar, השגרה, וואטסאפ) - אימוג'י אחד לכל האימונים
const WK_TEXT_ICON = '💪';
function wkName(row) {
    if (wkIsRest(row)) return t('workout_kind_rest');
    if (row.kind === 'custom') return row.custom_name || t('workout_kind_custom');
    return t('workout_kind_' + row.kind);
}
// 🏋️ "כדאי להתייעץ עם מאמן כושר מוסמך" ליד תרגילים, תוכניות מוכנות ותוכנית ה-AI (לפי בקשה מפורשת, 2026-11-26: "חשוב")
const WK_PRO_NOTE = () => `<p class="wk-pro-note"><span aria-hidden="true">ⓘ</span> ${wkEsc(t('workout_pro_note'))}</p>`;
function wkHasExercises(row) { const info = wkKindInfo(row); return !!(info && info.exercises); }
// 🏋️ משקל, מספר מכשיר ואיפה המכשיר (בקשתה 2026-12-03, עם דף תוכנית מחדר כושר): פרטים לא חובה לכל תרגיל. המשקל - טקסט
// (גם טווח כמו 10-12) ביחידה של יומן האימונים; נשמרים ב-exercises (jsonb) יחד עם השם, הסטים והחזרות
function wkExClean(e) { e = e || {}; return { name: e.name || '', sets: e.sets || '', reps: e.reps || '', kg: e.kg || '', machine: e.machine || '', spot: e.spot || '' }; }
function wkExSave(e) {
    const o = { name: e.name, sets: parseInt(e.sets, 10) || null, reps: e.reps || null };
    ['kg', 'machine', 'spot'].forEach(k => { if (e[k]) o[k] = String(e[k]).slice(0, k === 'spot' ? 40 : 12); });
    return o;
}
function wkExUnit() { return typeof wlUnitLabel === 'function' ? wlUnitLabel() : 'kg'; }
function wkExSR(e) { return [[e.sets, e.reps].filter(Boolean).join('×'), e.kg ? `${e.kg} ${wkExUnit()}` : ''].filter(Boolean).join(' · '); }
// ב-HTML: סטים×חזרות משמאל לימין גם בעברית, והמשקל עם היחידה בכיוון של השפה
function wkExSRHtml(e) {
    const sr = [e.sets, e.reps].filter(Boolean).join('×');
    return [sr ? `<bdi dir="ltr">${wkEsc(sr)}</bdi>` : '', e.kg ? `<bdi>${wkEsc(e.kg)} ${wkEsc(wkExUnit())}</bdi>` : ''].filter(Boolean).join(' · ');
}
function wkExWhere(e) { return [e.machine ? t('workout_ex_machine_n').replace('{n}', e.machine) : '', e.spot || ''].filter(Boolean).join(' · '); }
function wkExHasMore(list) { return (list || []).some(e => e && (e.kg || e.machine || e.spot)); }
// השדות הנוספים פתוחים: מה שנבחר בפעם האחרונה (במכשיר, לכל משתמש), או כשכבר יש פרטים
function wkExMorePref(v) {
    const k = `weekwise_wk_exmore_${typeof currentUserId !== 'undefined' ? currentUserId : ''}`;
    try { if (v === undefined) return localStorage.getItem(k) === '1'; localStorage.setItem(k, v ? '1' : '0'); } catch {}
    return !!v;
}
function wkPlaceLabel(p) {
    if (!p) return '';
    return WORKOUT_PLACES.includes(p) ? t('workout_place_' + p) : p;
}
function wkMinutes(time) { const m = String(time || '').match(/^(\d{1,2}):(\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; }
function wkSortByTime(a, b) {
    const ma = wkMinutes(a.time), mb = wkMinutes(b.time);
    if (ma === null && mb === null) return (a.sort_order || 0) - (b.sort_order || 0);
    if (ma === null) return 1;
    if (mb === null) return -1;
    return ma - mb;
}
function wkOnDay(dayIdx) { return workoutPlan.filter(w => wkDays(w).includes(dayIdx)).sort(wkSortByTime); }
function wkWeekDates() { const start = currentWeekStart(); return Array.from({ length: 7 }, (_, i) => addDaysToDateStr(start, i)); }
function wkDayIdxOf(dateStr) { const [y, m, d] = dateStr.split('-').map(Number); return new Date(y, m - 1, d).getDay(); }
function wkIsDone(planId, dateStr) { return workoutWeekDone.has(`${planId}|${dateStr}`); }
// אימונים שנרשמו בתאריך הזה בלי שורה מסומנת בטבלה באותו יום (רישום רגיל, אימון עם תרגילים, או ✓ על אימון שהועבר אחר כך
// ליום אחר). הם נספרים בצנצנת, אז הם מופיעים גם בשבוע - שהמספר יתאים תמיד למה שרואים (בקשתה 2026-12-08: "למה רשום 4
// אימונים שרואים שעשיתי רק 3")
function wkExtraSessions(date, items) {
    const shown = new Set((items || []).filter(w => !wkIsRest(w)).map(w => (workoutWeekDone.get(`${w.id}|${date}`) || {}).id).filter(Boolean));
    return workoutWeekSessions.filter(s => s.session_date === date && !shown.has(s.id));
}
function wkSessionName(s) {
    const row = s.source_workout_id ? workoutPlan.find(w => w.id === s.source_workout_id) : null;
    if (row && !wkIsRest(row)) return wkName(row);
    if (!s.sport_type || s.sport_type === 'custom') return s.custom_type_name || t('workout_kind_custom');
    return WORKOUT_KINDS.some(k => k.k === s.sport_type) ? t('workout_kind_' + s.sport_type) : s.sport_type;
}
// הצבע שלו ביום: כמו wkDayColor - סוג שכבר מופיע באותו יום יוצא כהה יותר, ופעם שלישית בהיר יותר
function wkExtraColor(s, items, extras) {
    const c = wkSessionColor(s);
    const before = (items || []).filter(w => wkColor(w) === c).length + extras.slice(0, extras.indexOf(s)).filter(x => wkSessionColor(x) === c).length;
    return before <= 0 ? c : before === 1 ? wkDarker(c, 0.25) : wkDarker(c, -0.16);
}
function wkExtraCheckHtml(s, cls) {
    return `<button type="button" class="${cls}" data-wk-extra-del="${wkEsc(s.id)}" aria-pressed="true" aria-label="${wkEsc(t('workout_check_aria'))} – ${wkEsc(wkSessionName(s))}, ${wkEsc(t(dayNameKeys[wkDayIdxOf(s.session_date)]))}">${WK_ICONS.check}</button>`;
}
// ✓ של אימון כזה: אין לו שורה בטבלה שאפשר לסמן מחדש, אז נגיעה מוחקת אותו מהיסטוריית האימונים - אחרי אישור
function wkAskDeleteExtra(id) {
    const s = workoutWeekSessions.find(x => x.id === id);
    if (!s || !supabaseClient || !currentUserId) return;
    const [y, mo, d] = s.session_date.split('-').map(Number);
    const dayName = new Date(y, mo - 1, d).toLocaleDateString(currentLang, { weekday: 'long' });
    const what = [wkSessionName(s), s.duration_minutes ? `${s.duration_minutes}′` : '', dayName].filter(Boolean).join(' · ');
    showDangerConfirm(t('workout_delete_title'), t('workout_extra_del_q').replace('{what}', `⁨${what}⁩`), async () => {
        const { error } = await supabaseClient.from('sport_sessions').delete().eq('id', id).eq('user_id', currentUserId);
        if (error) { showAppToast(t('sport_add_failed'), 'error'); return; }
        workoutWeekSessions = workoutWeekSessions.filter(x => x.id !== id);
        renderWorkoutPlan();
        if (typeof afterSportChanged === 'function') afterSportChanged();
        if (typeof renderSportHistory === 'function') renderSportHistory();
        if (typeof renderSportSummary === 'function') renderSportSummary();
    });
}

// הערכת שריפה לאימון מהטבלה: MET לפי סוג האימון (ריצה / אופניים / "אחר" - כמו ברישום הרגיל) × עצימות, בלי המנוחה (sportBurnKcal)
function workoutMet(row, minutes) {
    const info = wkKindInfo(row);
    if (info && info.met) return info.met;
    if (info && info.sport) return sportMet({ sport_type: info.sport, duration_minutes: minutes, distance_km: null });
    return sportMet({ sport_type: 'custom', custom_type_name: wkName(row) });
}
function workoutKcal(row, minutes, intensity) {
    return sportBurnKcal(workoutMet(row, minutes) * (WORKOUT_INTENSITY_FACTOR[intensity] || 1), minutes);
}

// ---------- 🚶 הקצב אחרי הליכה / אירובי (בקשתה 2026-12-24: "אחרי כל הליכה או אירובי אם לא רשום כמה קצב... לשאול כמה קצב היה ואם
// להשאיר את זה קבוע... גם בהליכון במדרגות אופניים... מה הקצב מהירות וכמה קושי כמו על הר"; בחרה "מילים + מספר למי שיודע").
// רגוע / בינוני / מהיר = העצימות של האימון (intensity), ולמי שיודע: מהירות, שיפוע ורמת קושי. "זה הקצב הקבוע שלי" = לא שואלים יותר,
// והקצב נרשם לבד. בלי קצב רשום - שואלים עד פעמיים (בפעם השנייה עם התשובה הקודמת); היה רשום (עצימות באימון / מרחק) - פעם אחת לעדכן;
// אחר כך התשובה האחרונה נרשמת לבד. המספרים של כל אימון - כאן (s, 40 האחרונים, בכל המכשירים דרך SYNC_LS_KEYS); מהירות → גם distance_km.
// בהיסטוריית הספורט שורת "קצב" לכל אימון כזה - לשנות, ומשם אפשר גם לבטל את הקבוע ---
const WK_PACE_WORDS = [['easy', 'wk_pace_easy'], ['medium', 'wk_pace_medium'], ['hard', 'wk_pace_fast']];
const WK_PACE_FIELDS = { walk: ['kmh', 'inc'], run: ['kmh', 'inc'], bike: ['kmh', 'lvl'], stairs: ['lvl'], ellip: ['lvl'], row: ['lvl'] };
const WK_PACE_BASE_MET = { walk: 3.5, run: 9.8, bike: 7, stairs: 9, ellip: 5, row: 7 };
const WK_PACE_LIMITS = { kmh: [1, 60], inc: [0, 30], lvl: [1, 30] };
const WK_PACE_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5.5 12.5l4.2 4.2L18.5 7.8"/></svg>';
// שם של אימון "אחר" → איזה סוג קצב: קודם השמות של החימום בשפה של האפליקציה (מדרגות, הליכון...), אחר כך מילים בכמה שפות
const WK_PACE_NAME_RE = [
    ['stairs', /stair|step ?mill|stepper|מדרגות|escaler|escalier|treppe|лестниц|сходи|درج|escada|scale\b|merdiven|tangga|schody|σκάλ|traplop|trapp|portaat|lépcső/i],
    ['ellip', /ellip|אליפט|elípt|ellitt|crosstrainer|cross trainer|эллипс|еліпс|إهليلج|إليبتيك|eliptik|orbitrek|ελλειπτικ|el·líp/i],
    ['row', /\brow(ing)?\b|rowing machine|חתיר|\bremo\b|aviron|rameur|rudern|гребл|веслув|تجديف|kürek|dayung|wiosł|κωπηλ|roei|vogator|rodd|roing|roning|soutu|evez|canotaj/i],
    ['bike', /bike|cycl|spin|אופני|ספינינג|bici|vélo|velo\b|fahrrad|велосипед|دراج|bisiklet|sepeda|rower|ποδήλατ|fiets|cykel|sykkel|kerékpár|bicikli|pyör/i],
];
const WK_PACE_NAME_RE2 = [
    ['run', /\brun|jog|ריצ|correr|corrida|course à pied|joggen|\blauf(en)?\b|бег|біг|جري|koşu|\blari\b|bieg|τρέξ|hardloop|löp|løp|běh|futás|juoks/i],
    ['walk', /walk|hik|treadmill|הליכ|טיול|camin|marche|randon|spazier|wander|gehen|laufband|ходьб|прогул|مشي|yürü|jalan kaki|spacer|bieżni|περπάτ|wandel|promenad|gåtur|kävel|séta|chůze/i],
];
function wkPaceKey() { return `weekwise_wk_pace_${currentUserId || 'x'}`; }
function wkPaceState() {
    try {
        const v = JSON.parse(localStorage.getItem(wkPaceKey()) || 'null');
        if (v && typeof v === 'object') return { k: v.k && typeof v.k === 'object' ? v.k : {}, s: v.s && typeof v.s === 'object' ? v.s : {}, u: v.u === 'mph' || v.u === 'kmh' ? v.u : null };
    } catch {}
    return { k: {}, s: {}, u: null };
}
// מהירות בקמ״ש או במייל לשעה (st.u, כמו בהליכון של כל אחד). נשמר תמיד בקמ״ש; בלי בחירה - מייל למי ששוקל בליברות
const WK_MI = 1.609344;
function wkPaceUnit(st) {
    const u = (st || wkPaceState()).u;
    if (u) return u;
    return typeof wlUnit === 'function' && wlUnit() === 'lb' ? 'mph' : 'kmh';
}
function wkPaceSpeedShow(kmh, unit) { return kmh ? (unit === 'mph' ? Math.round(kmh / WK_MI * 10) / 10 : kmh) : ''; }
function wkPaceSave(st) {
    const ids = Object.keys(st.s);
    if (ids.length > 40) ids.slice(0, ids.length - 40).forEach(id => delete st.s[id]);
    try { localStorage.setItem(wkPaceKey(), JSON.stringify(st)); } catch {}
}
function wkPaceNum(v, f) {
    const n = parseFloat(String(v == null ? '' : v).replace(',', '.'));
    if (!Number.isFinite(n) || !WK_PACE_LIMITS[f]) return 0;
    const [lo, hi] = WK_PACE_LIMITS[f];
    if (f === 'inc' ? n <= 0 : n < lo) return 0;
    return Math.round(Math.min(hi, n) * 10) / 10;
}
function wkPaceCatOfName(name) {
    const s = String(name || '').trim();
    if (!s) return null;
    const low = s.toLowerCase();
    const act = [['stairs', 'stairs'], ['ellip', 'elliptical'], ['row', 'rowing'], ['walk', 'treadmill'], ['bike', 'bike'], ['walk', 'walk']]
        .find(([, a]) => { const w = String(t('wl_act_' + a) || '').toLowerCase(); return w && !w.startsWith('wl_act') && low.includes(w); });
    if (act) return act[0];
    const re = WK_PACE_NAME_RE.find(([, r]) => r.test(s));
    if (re) return re[0];
    const kind = wkGuessKind(s);
    if (kind === 'walking') return 'walk';
    if (kind === 'running') return 'run';
    if (kind === 'cycling') return 'bike';
    if (kind) return null;
    const re2 = WK_PACE_NAME_RE2.find(([, r]) => r.test(s));
    return re2 ? re2[0] : null;
}
// איזה סוג קצב יש לאימון שנרשם (או null - כוח, יוגה, שחייה...)
function wkPaceCat(row, plan) {
    if (!row) return null;
    const p = plan || (row.source_workout_id ? workoutPlan.find(w => w.id === row.source_workout_id) : null);
    if (Array.isArray(row.sets) && row.sets.length) return null;
    if (p) {
        if (p.kind === 'walking') return 'walk';
        if (p.kind === 'running') return 'run';
        if (p.kind === 'cycling') return 'bike';
        return p.kind === 'custom' ? wkPaceCatOfName(wkName(p)) : null;
    }
    if (row.sport_type === 'running') return 'run';
    if (row.sport_type === 'cycling') return 'bike';
    return row.sport_type === 'custom' ? wkPaceCatOfName(row.custom_type_name) : null;
}
// ה-MET מהקצב שנרשם לאימון (0 = אין מספרים, וממשיכים בדרך הרגילה). הליכה / ריצה: מהירות ושיפוע (נוסחת ההליכה והריצה הידועה),
// אופניים: מהירות, ומכשירים: רמת הקושי משנה מעט את הבסיס
function wkPaceMet(row) {
    const p = row && row.id ? wkPaceState().s[row.id] : null;
    if (!Array.isArray(p)) return 0;
    const cat = wkPaceCat(row);
    if (!cat) return 0;
    const [kmh, inc, lvl] = p.map(x => Number(x) || 0);
    const lvlF = lvl ? Math.min(1.4, Math.max(0.8, 0.8 + lvl * 0.02)) : 1;
    if (cat === 'walk' || cat === 'run') {
        const byWord = { walk: { easy: 4, medium: 5, hard: 6 }, run: { easy: 8, medium: 10, hard: 12 } }[cat];
        const speed = kmh || (inc ? byWord[row.intensity] || byWord.medium : 0);
        if (!speed) return 0;
        const v = speed * 1000 / 60, g = inc / 100;
        const vo2 = cat === 'run' || speed >= 8 ? 0.2 * v + 0.9 * v * g + 3.5 : 0.1 * v + 1.8 * v * g + 3.5;
        return Math.min(18, Math.max(2, vo2 / 3.5));
    }
    if (cat === 'bike' && kmh) return sportMet({ sport_type: 'cycling', duration_minutes: 60, distance_km: kmh }) * lvlF;
    return lvl ? WK_PACE_BASE_MET[cat] * lvlF : 0;
}
function wkPaceRowKmh(row) {
    const mins = Number(row && row.duration_minutes) || 0;
    return row && row.distance_km && mins ? Math.round(Number(row.distance_km) / (mins / 60) * 10) / 10 : 0;
}
// שומר את הקצב לאימון: המילה → intensity, מהירות → distance_km (רק כשאין מרחק שנכתב ביד), והמספרים לרשימה של האימונים
async function wkPaceApply(row, pace, cat) {
    if (!supabaseClient || !currentUserId || !row || !row.id) return false;
    const fields = WK_PACE_FIELDS[cat] || [];
    const st = wkPaceState();
    const prev = st.s[row.id];
    const derived = Array.isArray(prev) && prev[3] === 1;
    const mins = Number(row.duration_minutes) || 0;
    const ownKmh = row.distance_km && !derived ? wkPaceRowKmh(row) : 0;
    let kmh = fields.includes('kmh') ? wkPaceNum(pace.kmh, 'kmh') : 0;
    const inc = fields.includes('inc') ? wkPaceNum(pace.inc, 'inc') : 0;
    const lvl = fields.includes('lvl') ? wkPaceNum(pace.lvl, 'lvl') : 0;
    const upd = {};
    if (pace.w && WORKOUT_INTENSITIES.includes(pace.w)) upd.intensity = pace.w;
    let fromKmh = 0;
    if (ownKmh && (!kmh || pace.auto || Math.abs(kmh - ownKmh) < 0.15)) kmh = ownKmh;
    else if (kmh && mins) { upd.distance_km = Math.round(kmh * mins / 60 * 100) / 100; fromKmh = 1; }
    else if (!kmh && derived) upd.distance_km = null;
    delete st.s[row.id];
    if (kmh || inc || lvl) st.s[row.id] = [kmh, inc, lvl, fromKmh];
    wkPaceSave(st);
    const next = { ...row, ...upd };
    upd.calories_burned = typeof sportSessionKcal === 'function' ? sportSessionKcal(next) : row.calories_burned;
    const { error } = await supabaseClient.from('sport_sessions').update(upd).eq('id', row.id).eq('user_id', currentUserId);
    if (error) return false;
    Object.assign(row, upd);
    const ws = workoutWeekSessions.find(x => x.id === row.id);
    if (ws) Object.assign(ws, upd);
    afterSportChanged();
    if (document.getElementById('sport-summary-next-btn')) { renderSportSummary(); renderSportHistory(); }
    return true;
}
// אחרי שאימון נרשם (✓ בטבלה, רישום מהיר, הטופס המלא): שאלת הקצב, או הקצב הקבוע נרשם לבד. כוס המים (water.js) - אחרי
function wkPaceAfterLog(row, opts = {}) {
    const water = delay => { if (typeof waterOfferAfterWorkout === 'function') setTimeout(waterOfferAfterWorkout, delay); };
    const cat = row && row.id ? wkPaceCat(row, opts.plan) : null;
    if (!cat) { water(1200); return; }
    const k = wkPaceState().k[cat] || {};
    const plan = opts.plan || (row.source_workout_id ? workoutPlan.find(w => w.id === row.source_workout_id) : null);
    const had = !!(row.intensity || (plan && plan.intensity) || row.distance_km);
    if (!k.fixed && (k.n || 0) < (had ? 1 : 2)) {
        setTimeout(() => wkOpenPace(row, { cat, onClose: () => water(500) }), 700);
        return;
    }
    if (k.w || k.kmh || k.inc || k.lvl) wkPaceApply(row, { w: k.w, kmh: k.kmh, inc: k.inc, lvl: k.lvl, auto: true }, cat);
    water(1200);
}
async function wkOpenPaceFor(id) {
    if (!supabaseClient || !currentUserId || !id) return;
    const { data } = await supabaseClient.from('sport_sessions').select('*').eq('id', id).eq('user_id', currentUserId).maybeSingle();
    if (data) wkOpenPace(data, { edit: true });
}
function wkOpenPace(row, opts = {}) {
    const cat = opts.cat || wkPaceCat(row);
    if (!row || !cat) return;
    document.querySelectorAll('.wk-pace-pop').forEach(x => x.remove());
    const st = wkPaceState();
    const k = st.k[cat] || {};
    const prev = Array.isArray(st.s[row.id]) ? st.s[row.id] : null;
    const fields = WK_PACE_FIELDS[cat];
    const rowKmh = wkPaceRowKmh(row);
    let word = opts.edit ? row.intensity || null : k.w || row.intensity || null;
    let unit = wkPaceUnit(st);
    const val = {
        kmh: wkPaceSpeedShow(opts.edit ? (prev && prev[0]) || rowKmh || 0 : rowKmh || k.kmh || 0, unit),
        inc: opts.edit ? (prev && prev[1]) || '' : k.inc || '',
        lvl: opts.edit ? (prev && prev[2]) || '' : k.lvl || '',
    };
    let fixed = !!k.fixed;
    const hasNums = fields.some(f => val[f]);
    const name = row.sport_type === 'custom' ? row.custom_type_name || t('sport_type_custom') : sportTypeLabel(row);
    const pop = document.createElement('div');
    pop.className = 'wl-pop wk-pace-pop' + (document.querySelector('.apple-modal.open') ? ' is-top' : '');
    pop.innerHTML = `<div class="wl-pop-card wk-pace-card" role="dialog" aria-modal="true" aria-labelledby="wk-pace-q">
        <h3 id="wk-pace-q">${wkEsc(t('wk_pace_q'))}</h3>
        <p class="wl-long-sub"><b>${wkEsc(splitLeadingEmoji(name, '')[1] || name)}</b>${row.duration_minutes ? `<span><bdi>${wkEsc(row.duration_minutes)}</bdi> ${wkEsc(t('sport_minutes_unit'))}</span>` : ''}</p>
        <div class="wl-pick-groups wk-pace-words" role="group" aria-labelledby="wk-pace-q">${WK_PACE_WORDS.map(([v, key]) => `<button type="button" class="wl-chip${word === v ? ' is-on' : ''}" data-pw="${v}" aria-pressed="${word === v}">${wkEsc(t(key))}</button>`).join('')}</div>
        <button type="button" class="wk-pace-more${hasNums ? ' hidden' : ''}" data-pace-more aria-expanded="${hasNums}">＋ ${wkEsc(t('wk_pace_numbers'))}</button>
        <div class="wk-pace-nums${hasNums ? '' : ' hidden'}"><div class="wk-pace-top">${fields.includes('kmh') ? `<div class="wl-seg wk-pace-unit" role="group" aria-label="${wkEsc(t('wk_pace_f_kmh'))}">${['kmh', 'mph'].map(u => `<button type="button" class="wl-chip${u === unit ? ' is-on' : ''}" data-pu="${u}" aria-pressed="${u === unit}">${wkEsc(t('wk_pace_u_' + u))}</button>`).join('')}</div>` : ''}<button type="button" class="settings-info-btn" aria-expanded="false" aria-controls="wk-pace-info" aria-label="${wkEsc(t('rcp_info_aria'))}" onclick="toggleSettingsInfo(this)">i</button></div><p class="settings-info-text wk-pace-info hidden" id="wk-pace-info">${wkEsc(t('wk_pace_info'))}</p>${fields.map(f => `<label class="wk-pace-f"><span${f === 'kmh' ? ' data-pl="kmh"' : ''}>${wkEsc(t(f === 'kmh' && unit === 'mph' ? 'wk_pace_f_mph' : 'wk_pace_f_' + f))}</span><input type="text" inputmode="decimal" dir="ltr" maxlength="5" autocomplete="off" data-pf="${f}" value="${wkEsc(val[f])}"></label>`).join('')}</div>
        <button type="button" class="wk-pace-fixed${fixed ? ' is-on' : ''}" data-pace-fixed aria-pressed="${fixed}"><span class="wk-pace-box">${WK_PACE_CHECK}</span><span>${wkEsc(t('wk_pace_fixed'))}</span></button>
        <div class="action-buttons-wrap is-stacked">
            <button type="button" class="btn-primary" data-pace-save>${wkEsc(t('save_generic'))}</button>
            <button type="button" class="btn-clear-specific" data-pace-close>${wkEsc(t(opts.edit ? 'close_btn' : 'wk_pace_later'))}</button>
        </div></div>`;
    let closed = false;
    const close = () => { if (closed) return; closed = true; pop.remove(); if (typeof opts.onClose === 'function') opts.onClose(); };
    pop.addEventListener('click', async e => {
        if (e.target === pop || e.target.closest('[data-pace-close]')) { close(); return; }
        const w = e.target.closest('[data-pw]');
        if (w) {
            word = word === w.dataset.pw ? null : w.dataset.pw;
            pop.querySelectorAll('[data-pw]').forEach(x => { const on = x.dataset.pw === word; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); });
            return;
        }
        const more = e.target.closest('[data-pace-more]');
        if (more) {
            more.classList.add('hidden');
            more.setAttribute('aria-expanded', 'true');
            const box = pop.querySelector('.wk-pace-nums');
            box.classList.remove('hidden');
            const first = box.querySelector('input');
            if (first) first.focus();
            return;
        }
        const pu = e.target.closest('[data-pu]');
        if (pu) {
            const nu = pu.dataset.pu;
            if (nu === unit) return;
            const inp = pop.querySelector('[data-pf="kmh"]');
            const n = inp ? parseFloat(String(inp.value).replace(',', '.')) : NaN;
            if (inp && Number.isFinite(n) && n > 0) inp.value = String(Math.round((nu === 'mph' ? n / WK_MI : n * WK_MI) * 10) / 10);
            unit = nu;
            pop.querySelectorAll('[data-pu]').forEach(x => { const on = x.dataset.pu === unit; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); });
            const lab = pop.querySelector('[data-pl="kmh"]');
            if (lab) lab.textContent = t(unit === 'mph' ? 'wk_pace_f_mph' : 'wk_pace_f_kmh');
            const s3 = wkPaceState();
            s3.u = unit;
            wkPaceSave(s3);
            return;
        }
        const fx = e.target.closest('[data-pace-fixed]');
        if (fx) { fixed = !fixed; fx.classList.toggle('is-on', fixed); fx.setAttribute('aria-pressed', String(fixed)); return; }
        const save = e.target.closest('[data-pace-save]');
        if (!save || save.disabled) return;
        const nums = {};
        pop.querySelectorAll('[data-pf]').forEach(inp => {
            const f = inp.dataset.pf;
            const raw = f === 'kmh' && unit === 'mph' ? parseFloat(String(inp.value).replace(',', '.')) * WK_MI : inp.value;
            nums[f] = wkPaceNum(Number.isFinite(raw) || typeof raw === 'string' ? raw : '', f);
        });
        if (!word && !fields.some(f => nums[f])) {
            const g = pop.querySelector('.wk-pace-words');
            g.classList.remove('wk-pace-nudge');
            void g.offsetWidth;
            g.classList.add('wk-pace-nudge');
            return;
        }
        save.disabled = true;
        const ok = await wkPaceApply(row, { w: word, ...nums }, cat);
        if (!ok) { save.disabled = false; showAppToast(t('sport_add_failed'), 'error'); return; }
        const st2 = wkPaceState();
        const cur = st2.k[cat] || {};
        // ביטול "קבוע" מההיסטוריה = שואלים שוב מההתחלה; עריכה של אימון ישן משנה את הקצב הרגיל רק כשמסמנים "קבוע"
        const n = opts.edit ? (cur.fixed && !fixed ? 0 : cur.n || 0) : (cur.n || 0) + 1;
        st2.k[cat] = opts.edit && !fixed ? { ...cur, fixed: false, n } : { w: word || null, kmh: nums.kmh || 0, inc: nums.inc || 0, lvl: nums.lvl || 0, fixed, n };
        wkPaceSave(st2);
        showAppToast(t('wk_pace_saved'));
        close();
    });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(pop);
}
// שורת הקצב בהיסטוריית הספורט: המילה והמספרים, או "＋ קצב" - נגיעה פותחת את החלון לאותו אימון
function wkPaceHistoryHtml(row) {
    if (!row || !row.id || !wkPaceCat(row)) return '';
    const p = wkPaceState().s[row.id];
    const word = WK_PACE_WORDS.find(([v]) => v === row.intensity);
    const parts = [];
    if (word) parts.push(t(word[1]));
    if (Array.isArray(p)) {
        const fmt = n => Number(n).toLocaleString();
        const mph = wkPaceUnit() === 'mph';
        if (p[0]) parts.push(t(mph ? 'wk_pace_mph_v' : 'wk_pace_kmh_v').replace('{n}', fmt(wkPaceSpeedShow(p[0], mph ? 'mph' : 'kmh'))));
        if (p[1]) parts.push(t('wk_pace_inc_v').replace('{n}', fmt(p[1])));
        if (p[2]) parts.push(t('wk_pace_lvl_v').replace('{n}', fmt(p[2])));
    }
    const txt = parts.length ? `${t('wk_pace_add')}: ${parts.join(' · ')}` : `＋ ${t('wk_pace_add')}`;
    return `<button type="button" class="wk-pace-line${parts.length ? '' : ' is-empty'}" onclick="wkOpenPaceFor('${wkEsc(row.id)}')">${wkEsc(txt)}</button>`;
}

// ---------- טעינה ----------
async function loadWorkoutPlan() {
    if (!supabaseClient || !currentUserId) return;
    const { data } = await supabaseClient.from('workout_plan').select('*').eq('user_id', currentUserId).order('sort_order', { ascending: true }).order('created_at', { ascending: true });
    workoutPlan = data || [];
    workoutPlanLoaded = true;
}
async function loadWorkoutWeek() {
    if (!supabaseClient || !currentUserId) return;
    const dates = wkWeekDates();
    const { data } = await supabaseClient.from('sport_sessions').select('id, session_date, duration_minutes, source_workout_id, intensity, sport_type, custom_type_name, created_at')
        .eq('user_id', currentUserId).gte('session_date', dates[0]).lte('session_date', dates[6]);
    // לפי הסדר שבו נעשו - הכוכב הראשון של השבוע בתחתית הצנצנת
    workoutWeekSessions = (data || []).slice().sort((a, b) => String(a.session_date).localeCompare(String(b.session_date)) || String(a.created_at || '').localeCompare(String(b.created_at || '')));
    workoutWeekDone = new Map();
    workoutWeekSessions.forEach(s => { if (s.source_workout_id) workoutWeekDone.set(`${s.source_workout_id}|${s.session_date}`, s); });
    workoutWeekLoadedFor = dates[0];
}
async function loadWorkoutGoal() {
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem('weekwise_workout_goal') || 'null'); } catch {}
    if (cached && cached.kind) workoutGoal = cached;
    if (!supabaseClient || !currentUserId) return;
    const { data } = await supabaseClient.from('user_premium').select('workout_goal_kind, workout_goal_value, workout_gcal').eq('user_id', currentUserId).maybeSingle();
    if (data && typeof data.workout_gcal === 'boolean') setWorkoutGcalLocal(data.workout_gcal);
    if (data && data.workout_goal_kind) {
        workoutGoal = { kind: data.workout_goal_kind === 'minutes' ? 'minutes' : 'count', value: Number(data.workout_goal_value) || null };
        try { localStorage.setItem('weekwise_workout_goal', JSON.stringify(workoutGoal)); } catch {}
    }
}
// המטרה: מה שנבחר, ואם לא נבחר - כמות האימונים שבטבלה (או 3)
function workoutGoalValue() {
    if (workoutGoal.value) return workoutGoal.value;
    if (workoutGoal.kind === 'minutes') return 150;
    const planned = workoutPlan.filter(w => !wkIsRest(w)).reduce((n, w) => n + wkDays(w).length, 0);
    return planned || 3;
}
function workoutWeekProgress() {
    return workoutGoal.kind === 'minutes'
        ? workoutWeekSessions.reduce((n, s) => n + (Number(s.duration_minutes) || 0), 0)
        : workoutWeekSessions.length;
}
// רצף: כמה שבועות ברצף הגיעו למטרה (צנצנות מלאות ברצף) (כל אימון נספר - גם מהטבלה וגם רישום רגיל). השבוע נכנס רק כשכבר הגיעו
async function loadWorkoutStreak() {
    if (!supabaseClient || !currentUserId) return;
    const thisWeek = currentWeekStart();
    const { data } = await supabaseClient.from('sport_sessions').select('session_date, duration_minutes')
        .eq('user_id', currentUserId).gte('session_date', addDaysToDateStr(thisWeek, -7 * 52)).lte('session_date', addDaysToDateStr(thisWeek, 6));
    const per = new Map();
    (data || []).forEach(r => {
        const w = getWeekStart(r.session_date);
        const e = per.get(w) || { count: 0, minutes: 0 };
        e.count++;
        e.minutes += Number(r.duration_minutes) || 0;
        per.set(w, e);
    });
    const goal = workoutGoalValue();
    const met = w => { const e = per.get(w); return !!e && (workoutGoal.kind === 'minutes' ? e.minutes : e.count) >= goal; };
    let n = met(thisWeek) ? 1 : 0;
    let w = addDaysToDateStr(thisWeek, -7);
    while (met(w)) { n++; w = addDaysToDateStr(w, -7); }
    workoutStreak = n;
}
async function loadWorkoutsAll() {
    await Promise.all([loadWorkoutPlan(), loadWorkoutGoal(), loadWorkoutWeek()]);
    await loadWorkoutStreak();
}

// נקרא ממסך הספורט (loadSportData)
async function loadWorkoutSection() {
    await loadWorkoutsAll();
    wkRefreshReminderTexts();
    renderWorkoutPlan();
    renderMyDayWorkoutChip();
}
// אחרי כל שינוי באימונים (גם רישום רגיל / מחיקה מההיסטוריה): ה-✓, המטרה, הרצף והצ'יפ מתעדכנים
async function workoutsAfterSportChanged() {
    if (!supabaseClient || !currentUserId) return;
    await loadWorkoutWeek();
    await loadWorkoutStreak();
    renderWorkoutPlan();
    renderMyDayWorkoutChip();
}

// ---------- הכרטיס במסך הספורט: האימון של היום בגדול + ציר הזמן של השבוע ----------
function renderWorkoutPlan() {
    const body = document.getElementById('workout-plan-body');
    if (!body) return;
    const moreBtn = document.getElementById('btn-workout-more');
    if (moreBtn) moreBtn.classList.toggle('hidden', !workoutPlan.length);
    if (!workoutPlan.length) {
        body.innerHTML = `
            <div class="wk-empty">
                <span class="wk-empty-icon" aria-hidden="true">${WK_ICONS.dumbbell}</span>
                <b class="wk-empty-title">${wkEsc(t('workout_empty_title'))}</b>
                <div class="wk-ready-list">${wkReadyChipsHtml()}</div>
                ${WK_PRO_NOTE()}
                ${typeof mvaiRowHtml === 'function' ? mvaiRowHtml(true) : ''}
                <button type="button" class="btn-secondary wk-add-btn" data-wk-add>${wkEsc(t('workout_add_btn'))}</button>
            </div>`;
        wkBindCard(body);
        return;
    }
    const board = workoutView() === 'board';
    body.innerHTML = `
        ${wkHeadHtml()}
        ${workoutPanel ? wkPanelHtml() : ''}
        ${wkTodayHtml()}
        ${typeof mvaiRowHtml === 'function' ? mvaiRowHtml(false) : ''}
        ${board ? wkBoardHtml() : wkTimelineHtml()}
        <button type="button" class="btn-secondary wk-add-btn" data-wk-add>${wkEsc(t('workout_add_btn'))}</button>`;
    wkBindCard(body);
    if (board) wkBindBoard(body.querySelector('.wk-board'));
    wkTickTimer();
}

// שתי תצוגות לשבוע: ציר זמן (ברירת המחדל) או לוח שבועי שגוררים בו (13) - נבחר מ-⋯, נשמר במכשיר
function workoutView() { try { return localStorage.getItem('weekwise_workout_view') === 'board' ? 'board' : 'timeline'; } catch { return 'timeline'; } }
function setWorkoutView(v) {
    try { localStorage.setItem('weekwise_workout_view', v === 'board' ? 'board' : 'timeline'); } catch {}
    const more = document.getElementById('workout-more-row');
    if (more) more.classList.add('hidden');
    renderWorkoutPlan();
}
function toggleWorkoutView() { setWorkoutView(workoutView() === 'board' ? 'timeline' : 'board'); }
function renderWorkoutViewBtn() {
    const btn = document.getElementById('btn-workout-view');
    if (!btn) return;
    const board = workoutView() === 'board';
    btn.textContent = t(board ? 'workout_view_timeline' : 'workout_view_board');
}

// ---------- צנצנת הכוכבים (במקום הטבעת, "ובסוף כל הכוכבים יכנסו לצנצנת"): כל אימון שנרשם השבוע נופל לצנצנת ככוכב
// בצבע של הסוג שלו, והצנצנת מתמלאת עד המטרה השבועית. הגיעו למטרה - הצנצנת זוהרת. הרצף = כמה צנצנות מלאות ברצף ----------
const WK_JAR_BODY = 'M18 12h24v4.2c6 1.8 9.5 6.4 9.5 12.3V62c0 6-4.2 10-10.2 10H18.7C12.7 72 8.5 68 8.5 62V28.5c0-5.9 3.5-10.5 9.5-12.3z';
const WK_JAR_INNER = 'M19.4 13.6h21.2v3.7c5.6 1.7 9.4 6 9.4 11.4V62c0 5.1-3.5 8.5-8.6 8.5H18.6c-5.1 0-8.6-3.4-8.6-8.5V28.7c0-5.4 3.8-9.7 9.4-11.4z';
const WK_JAR_MAX_STARS = 12;
const WK_JAR_MINI = '<svg class="wk-ico wk-jar-mini" viewBox="0 0 24 24" aria-hidden="true"><rect class="wk-jar-mini-lid" x="7.2" y="2" width="9.6" height="4" rx="1.4"/><path class="wk-jar-mini-body" d="M7.8 6h8.4v1.7c2.4.8 3.7 2.7 3.7 5v5.9c0 2.4-1.6 3.9-4 3.9H8.1c-2.4 0-4-1.5-4-3.9v-5.9c0-2.3 1.3-4.2 3.7-5z"/><path class="wk-jar-mini-star" d="M12 10.6l1.05 2.3 2.5.25-1.9 1.65.55 2.45L12 16l-2.2 1.25.55-2.45-1.9-1.65 2.5-.25z"/></svg>';
const wkJarFirstSeen = new Map();      // מזהה האימון → מתי הכוכב שלו הופיע (רק כוכב חדש "נופל")
let wkJarPrimed = false;
let wkJarUid = 0;
function wkJarDropOffset(id) {
    const now = Date.now();
    if (!wkJarFirstSeen.has(id)) wkJarFirstSeen.set(id, wkJarPrimed ? now : 0);
    const t0 = wkJarFirstSeen.get(id);
    return t0 && now - t0 < 900 ? now - t0 : null;
}
function wkJarSvg(sessions, progress, full) {
    const clip = 'wkjar' + (++wkJarUid);
    // אותו סוג פעמיים באותו יום = כוכב כפול אחד (הבחירה שלה, 14 "חופפים · כמעט אחד"); הוא "נופל" מחדש כשנוסף הכוכב השני
    const units = [];
    const byKey = new Map();
    sessions.forEach(s => {
        const color = wkSessionColor(s);
        const key = `${s.session_date}|${color}`;
        const u = byKey.get(key);
        if (u) { u.n++; u.id = s.id; return; }
        const nu = { color, n: 1, id: s.id };
        byKey.set(key, nu);
        units.push(nu);
    });
    // שורות של שלושה מלמטה למעלה, קצת מוזזים וסובבים - כמו ערימה אמיתית
    const stars = units.slice(0, WK_JAR_MAX_STARS).map((s, i) => {
        const row = Math.floor(i / 3), col = i % 3;
        const x = 18.2 + col * 11.8 + [0, 1.4, -1.1, 0.7, -1.4][(i * 7) % 5];
        const y = 64.2 - row * 10.6 + [0, -0.8, 0.6][(i * 5) % 3];
        const r = [-18, 12, -6, 22, -26, 8][(i * 11) % 6];
        const drop = wkJarDropOffset(s.n > 1 ? `${s.id}|${s.n}` : s.id);
        const k = Math.min(3, s.n) - 1;
        const shape = s.n > 1
            ? `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r}) scale(0.55) translate(${(-12 - WK_MULTI_DX * k / 2).toFixed(2)} ${(-12.4 - WK_MULTI_DY * k / 2).toFixed(2)})">${wkMultiStarParts(s.color, s.n)}</g>`
            : `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r}) scale(0.62) translate(-12 -12.4)"><path class="wk-star-shape" d="${WK_STAR_D}"/></g>`;
        return `<g class="wk-jar-star${s.n > 1 ? ' is-multi' : ''}${drop !== null ? ' is-new' : ''}" style="--wk-c:${s.color}${drop !== null ? `;animation-delay:-${drop}ms` : ''}">${shape}</g>`;
    }).join('');
    // הכוכבים שכבר היו כשהמסך נפתח לא נופלים - רק מה שנרשם מעכשיו
    if (workoutWeekLoadedFor) wkJarPrimed = true;
    const top = 71 - Math.max(0, Math.min(1, progress)) * 52;
    return `<svg class="wk-jar${full ? ' is-full' : ''}" viewBox="0 0 60 76" aria-hidden="true">
        <defs><clipPath id="${clip}"><path d="${WK_JAR_INNER}"/></clipPath></defs>
        <path class="wk-jar-glass" d="${WK_JAR_BODY}"/>
        <g clip-path="url(#${clip})"><rect class="wk-jar-level" x="6" y="${top.toFixed(1)}" width="48" height="${(73 - top).toFixed(1)}"/>${stars}</g>
        <path class="wk-jar-outline" d="${WK_JAR_BODY}"/>
        <path class="wk-jar-shine" d="M13.6 31v23"/>
        <rect class="wk-jar-lid" x="15.5" y="3.5" width="29" height="9" rx="3"/>
        <rect class="wk-jar-lid-band" x="15.5" y="9" width="29" height="3.5" rx="1.6"/>
        ${full ? '<path class="wk-jar-spark" d="M51 3.5l1.1 2.6 2.6 1.1-2.6 1.1L51 10.9l-1.1-2.6-2.6-1.1 2.6-1.1z"/><path class="wk-jar-spark is-small" d="M8.5 8l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z"/>' : ''}
    </svg>`;
}
function wkHeadHtml() {
    const goal = workoutGoalValue();
    const done = workoutWeekProgress();
    const label = t(workoutGoal.kind === 'minutes' ? 'workout_week_minutes' : 'workout_week_count');
    const reached = done >= goal;
    return `
        <div class="wk-head${reached ? ' is-reached' : ''}">
            <button type="button" class="wk-goal" data-wk-panel="goal" aria-label="${wkEsc(t('workout_goal_title'))}: ${done}/${goal} ${wkEsc(label)}">
                ${wkJarSvg(workoutWeekSessions, goal ? done / goal : 0, reached)}
                <span class="wk-goal-num"><b><bdi dir="ltr">${done}/${goal}</bdi></b><small>${wkEsc(label)}</small></span>
            </button>
            ${workoutStreak > 0 ? `<span class="wk-streak" title="${wkEsc(t('workout_streak_title'))}" aria-label="${wkEsc(t('workout_streak_title'))}: ${workoutStreak}">${WK_JAR_MINI}<bdi dir="ltr">${workoutStreak}</bdi></span>` : ''}
        </div>`;
}

// ⋯ - מטרה שבועית / תוכניות מוכנות (שורה שנפתחת בתוך הכרטיס)
function wkPanelHtml() {
    if (workoutPanel === 'goal') {
        const kind = workoutGoal.kind;
        const value = workoutGoalValue();
        return `
            <div class="wk-panel" role="group" aria-label="${wkEsc(t('workout_goal_title'))}">
                <b class="wk-panel-title">${wkEsc(t('workout_goal_title'))}</b>
                <div class="wk-seg" role="radiogroup">
                    <button type="button" class="wk-seg-btn${kind === 'count' ? ' on' : ''}" role="radio" aria-checked="${kind === 'count'}" data-wk-goal-kind="count">${wkEsc(t('workout_goal_kind_count'))}</button>
                    <button type="button" class="wk-seg-btn${kind === 'minutes' ? ' on' : ''}" role="radio" aria-checked="${kind === 'minutes'}" data-wk-goal-kind="minutes">${wkEsc(t('workout_goal_kind_minutes'))}</button>
                </div>
                <div class="wk-stepper">
                    <button type="button" class="wk-step" data-wk-goal-step="-1" aria-label="−">${WK_ICONS.minus}</button>
                    <input type="number" class="wk-step-value wk-step-input" data-wk-goal-input inputmode="numeric" min="${kind === 'minutes' ? 15 : 1}" max="${kind === 'minutes' ? 1500 : 21}" step="${kind === 'minutes' ? 15 : 1}" value="${value}" aria-label="${wkEsc(t('workout_goal_title'))}">
                    <button type="button" class="wk-step" data-wk-goal-step="1" aria-label="+">${WK_ICONS.plus}</button>
                </div>
            </div>`;
    }
    if (workoutPanel === 'ready') {
        return `<div class="wk-panel" role="group" aria-label="${wkEsc(t('workout_ready_title'))}"><b class="wk-panel-title">${wkEsc(t('workout_ready_title'))}</b><div class="wk-ready-list">${wkReadyChipsHtml()}</div>${WK_PRO_NOTE()}</div>`;
    }
    return '';
}
// ⭐ התוכניות המוכנות בפרימיום (בקשתה 2026-12-12: "תוכניות מוכנות של האימונים שלי גם להכניס לפרימיום") - כמו ספריית
// היעדים: כולם יכולים לפתוח ולראות את התוכנית, ו"להכניס לטבלה" מבקש פרימיום
function wkReadyLocked() { return typeof isPremiumUser !== 'undefined' && !isPremiumUser; }
function wkReadyChipsHtml() {
    const locked = wkReadyLocked();
    return WORKOUT_READY_PLANS.map(p => {
        const days = p.items.filter(it => it.kind !== 'rest').reduce((n, it) => n + it.days.length, 0);
        // במקום אייקון: הכוכבים של סוגי האימונים שבתוכנית
        const kinds = [...new Set(p.items.filter(it => it.kind !== 'rest').map(it => it.kind))];
        return `<button type="button" class="wk-ready${locked ? ' is-locked' : ''}" data-wk-ready="${p.key}"><span class="wk-ready-stars" aria-hidden="true">${kinds.map(k => wkStarSvg(wkKindInfo({ kind: k }).color)).join('')}</span><b>${wkEsc(t('workout_ready_' + p.key))}</b><small>${wkEsc(t('workout_ready_days').replace('{n}', days))}</small>${locked ? '<span class="wk-ready-lock" aria-hidden="true">🔒</span>' : ''}</button>`;
    }).join('') + `<button type="button" class="wk-ready wk-ready-ai" data-wk-ai-open><span class="wk-ready-spark" aria-hidden="true">${WK_ICONS.spark}</span><b>${wkEsc(t('workout_ai_btn'))}</b></button>`;
}

// editTime: בכרטיס של היום השעה היא כפתור שפותח ישר את בחירת השעה (ובלי שעה - "🕐 להוסיף שעה")
function wkMetaLine(w, minutesOverride, editTime) {
    const parts = [];
    if (editTime) parts.push(`<button type="button" class="wk-time-edit${w.time ? '' : ' is-empty'}" data-wk-edit-time="${w.id}" data-wk-day-ctx="${new Date().getDay()}" aria-label="${wkEsc(t('workout_time_label'))}${w.time ? ': ' + wkEsc(w.time) : ''}">${WK_ICONS.clock}${w.time ? `<bdi dir="ltr">${wkEsc(w.time)}</bdi>` : `<span>${wkEsc(t('workout_add_time'))}</span>`}</button>`);
    else if (w.time) parts.push(`<bdi dir="ltr">${wkEsc(w.time)}</bdi>`);
    const min = minutesOverride || w.duration_minutes;
    if (min) parts.push(`${min} ${wkEsc(t('sport_minutes_unit'))}`);
    if (w.place) parts.push(wkEsc(wkPlaceLabel(w.place)));
    if (Number(w.reminder_minutes) > 0) parts.push(`<span class="wk-meta-rem">${WK_ICONS.bell}<bdi dir="ltr">${Number(w.reminder_minutes)}′</bdi></span>`);
    return parts.join(' · ');
}
function wkIntensityChip(intensity) {
    return intensity ? `<span class="wk-int wk-int-${intensity}">${wkEsc(t('workout_int_' + intensity))}</span>` : '';
}

function wkTodayHtml() {
    const today = getLocalDateString();
    const todayIdx = new Date().getDay();
    const todays = wkOnDay(todayIdx);
    const workouts = todays.filter(w => !wkIsRest(w));
    const live = wkLiveTimer();
    const tm = live ? live.tm : null;
    const timed = live ? live.row : null;
    const main = timed || workouts.find(w => !wkIsDone(w.id, today)) || workouts[workouts.length - 1];
    const whenLabel = `${t('workout_today')} · ${t(weekdayShortKeys[todayIdx])}`;
    if (!main) {
        if (todays.some(wkIsRest)) {
            return `<div class="wk-today is-rest"><span class="wk-today-when">${wkEsc(whenLabel)}</span><b class="wk-today-name">${wkEsc(t('workout_rest_today'))}</b></div>`;
        }
        const next = wkNextWorkout();
        return `<div class="wk-today is-none"><span class="wk-today-when">${wkEsc(whenLabel)}</span><b class="wk-today-name">${wkEsc(t('workout_none_today'))}</b>${next ? `<span class="wk-today-next">${wkEsc(t('workout_next'))} ${wkEsc(t(weekdayShortKeys[next.dayIdx]))}${next.w.time ? ` · <bdi dir="ltr">${wkEsc(next.w.time)}</bdi>` : ''} · ${wkStar(next.w, 'wk-star-inline')}${wkEsc(wkName(next.w))}</span>` : ''}</div>`;
    }
    const done = wkIsDone(main.id, today);
    const ex = Array.isArray(main.exercises) && wkHasExercises(main) ? main.exercises.filter(e => e && e.name) : [];
    const open = workoutExpanded.has(main.id);
    const exTicks = wkExerciseTicks(main.id, today);
    // 🏋️ כוח ופונקציונלי (בקשתה 2026-12-19: "איפה הכוח שדיברנו עליו... שבחרתי בנראות"): "התחלה" והכוכב פותחים את מסך
    // האימון (רשימת התרגילים והסטים), גם כשאין תרגילים בתוכנית. שאר הסוגים - שעון רגיל כמו קודם
    const logKind = ['strength', 'functional'].includes(main.kind) && typeof wlFromPlan === 'function';
    const startAttr = logKind ? `data-wl-from-plan="${main.id}"` : `data-wk-start="${main.id}"`;
    let actions;
    if (timed) {
        const paused = !!tm.pausedAt;
        actions = `
            <div class="wk-timer${paused ? ' is-paused' : ''}" role="timer" aria-live="off">
                <span class="wk-timer-time" data-wk-timer><bdi dir="ltr">${wkFormatElapsed(workoutTimerElapsed(tm))}</bdi></span>
                <button type="button" class="wk-timer-btn" data-wk-timer-toggle aria-label="${wkEsc(t(paused ? 'workout_timer_resume' : 'workout_timer_pause'))}">${paused ? WK_ICONS.play : WK_ICONS.pause}</button>
                <button type="button" class="wk-go" data-wk-timer-finish>${wkEsc(t('workout_timer_finish'))}</button>
                <button type="button" class="wk-timer-cancel" data-wk-timer-cancel aria-label="${wkEsc(t('workout_timer_cancel'))}" title="${wkEsc(t('workout_timer_cancel'))}">${WK_ICONS.x}</button>
            </div>`;
    } else if (done) {
        actions = `<button type="button" class="wk-done-state" data-wk-check="${main.id}" data-wk-date="${today}" aria-pressed="true" aria-label="${wkEsc(t('workout_check_aria'))}">${WK_ICONS.check}<span>${wkEsc(t('workout_done_state'))}</span></button>`;
    } else {
        actions = `
            <button type="button" class="wk-go" ${startAttr}>${WK_ICONS.play}<span>${wkEsc(t('workout_start'))}</span></button>
            <button type="button" class="wk-check-big" data-wk-check="${main.id}" data-wk-date="${today}" aria-pressed="false" aria-label="${wkEsc(t('workout_check_aria'))}" title="${wkEsc(t('workout_done_btn'))}">${WK_ICONS.check}</button>`;
    }
    return `
        <div class="wk-today${done ? ' is-done' : ''}"${wkCVar(main)}>
            <div class="wk-today-top"><span class="wk-today-when">${wkEsc(whenLabel)}</span><button type="button" class="wk-edit-btn" data-wk-edit="${main.id}" data-wk-day-ctx="${todayIdx}" aria-label="${wkEsc(t('workout_edit_title'))}: ${wkEsc(wkName(main))}">${WK_ICONS.pen}<span>${wkEsc(t('edit_btn'))}</span></button></div>
            ${!done && !timed ? `<button type="button" class="wk-today-icon wk-today-icon-btn" ${startAttr} aria-label="${wkEsc(t('workout_start'))}: ${wkEsc(wkName(main))}">${wkDayStar(main, today, null)}</button>` : `<span class="wk-today-icon" aria-hidden="true">${wkDayStar(main, today, null)}</span>`}
            <b class="wk-today-name">${wkEsc(wkName(main))}</b>
            <span class="wk-today-meta">${wkMetaLine(main, null, !timed)}${main.intensity ? ' ' + wkIntensityChip(main.intensity) : ''}</span>
            ${ex.length ? `
                <button type="button" class="wk-ex-toggle" data-wk-ex-toggle="${main.id}" aria-expanded="${open}">${wkEsc(t('workout_ex_count').replace('{n}', ex.length))} <span aria-hidden="true">${open ? '▴' : '▾'}</span></button>
                ${open ? `<ul class="wk-ex-list">${ex.map((e, i) => `<li><label><input type="checkbox" data-wk-ex-tick="${main.id}" data-i="${i}"${exTicks.includes(i) ? ' checked' : ''}><span>${wkEsc(e.name)}${wkExWhere(e) ? `<small class="wk-ex-where">${wkEsc(wkExWhere(e))}</small>` : ''}</span>${wkExSR(e) ? `<span class="wk-ex-sr">${wkExSRHtml(e)}</span>` : ''}</label></li>`).join('')}</ul>` : ''}` : ''}
            ${(ex.length && !done && !timed && !logKind && typeof wlFromPlan === 'function') || (timed && logKind) ? `<button type="button" class="wk-wl-link" data-wl-from-plan="${main.id}">${WK_ICONS.dumbbell}<span>${wkEsc(t('wl_card_title'))}</span></button>` : ''}
            <div class="wk-today-actions">${actions}</div>
            ${!done && !timed && typeof mvaiSwapBtnHtml === 'function' ? mvaiSwapBtnHtml(main) : ''}
        </div>`;
}
// האימון הבא בשבעת הימים הקרובים (כשאין אימון היום)
function wkNextWorkout() {
    const todayIdx = new Date().getDay();
    for (let i = 1; i <= 7; i++) {
        const dayIdx = (todayIdx + i) % 7;
        const w = wkOnDay(dayIdx).find(x => !wkIsRest(x));
        if (w) return { w, dayIdx };
    }
    return null;
}

function wkTimelineHtml() {
    const today = getLocalDateString();
    const rows = wkWeekDates().map(date => {
        const dayIdx = wkDayIdxOf(date);
        const items = wkOnDay(dayIdx);
        const extras = wkExtraSessions(date, items);
        const isToday = date === today;
        const isPast = date < today;
        const dayLabel = wkEsc(t(weekdayShortKeys[dayIdx]));
        const extraRows = extras.map((s, j) => {
            const c = wkExtraColor(s, items, extras);
            return `
                <li class="wk-row is-done is-extra${isToday ? ' is-today' : ''}${isPast ? ' is-past' : ''}" data-day="${dayIdx}" style="--wk-c:${c}">
                    <b class="wk-day">${!items.length && j === 0 ? dayLabel : ''}</b>
                    <span class="wk-node" aria-hidden="true">${wkStarSvg(c)}</span>
                    <span class="wk-time"></span>
                    <span class="wk-row-main">
                        <span class="wk-row-name">${wkEsc(wkSessionName(s))}${s.duration_minutes ? ` · <bdi dir="ltr">${s.duration_minutes}′</bdi>` : ''}</span>
                        ${WORKOUT_INTENSITIES.includes(s.intensity) ? `<span class="wk-int-dot wk-int-${s.intensity}" title="${wkEsc(t('workout_int_' + s.intensity))}"></span>` : ''}
                    </span>
                    ${wkExtraCheckHtml(s, 'wk-row-check')}
                </li>`;
        }).join('');
        if (!items.length && extras.length) return extraRows;
        if (!items.length) {
            return `<li class="wk-row is-empty${isToday ? ' is-today' : ''}" data-day="${dayIdx}"><b class="wk-day">${dayLabel}</b><span class="wk-dot" aria-hidden="true"></span><span class="wk-time"></span><button type="button" class="wk-row-main wk-row-add" data-wk-add-day="${dayIdx}" aria-label="${wkEsc(t('workout_day_add_aria'))} – ${wkEsc(t(dayNameKeys[dayIdx]))}">+</button><span></span></li>`;
        }
        return items.map((w, i) => {
            const rest = wkIsRest(w);
            const done = !rest && wkIsDone(w.id, date);
            const canCheck = !rest && (isToday || isPast);
            const check = canCheck
                ? `<button type="button" class="wk-row-check" data-wk-check="${w.id}" data-wk-date="${date}" aria-pressed="${done}" aria-label="${wkEsc(t('workout_check_aria'))} – ${wkEsc(wkName(w))}, ${wkEsc(t(dayNameKeys[dayIdx]))}">${done ? WK_ICONS.check : ''}</button>`
                : '<span></span>';
            // על הקו: כוכב בצבע של האימון (יום מנוחה - רק נקודה ריקה)
            return `
                <li class="wk-row${isToday ? ' is-today' : ''}${done ? ' is-done' : ''}${rest ? ' is-rest' : ''}${isPast ? ' is-past' : ''}" data-day="${dayIdx}"${wkCVarDay(w, items)}>
                    <b class="wk-day">${i === 0 ? dayLabel : ''}</b>
                    ${rest ? '<span class="wk-dot" aria-hidden="true"></span>' : `<span class="wk-node" aria-hidden="true">${wkDayStar(w, date, items)}</span>`}
                    ${rest ? '<span class="wk-time"></span>' : `<button type="button" class="wk-time wk-time-btn${w.time ? '' : ' is-empty'}" data-wk-edit-time="${w.id}" data-wk-day-ctx="${dayIdx}" aria-label="${wkEsc(t('workout_time_label'))} – ${wkEsc(wkName(w))}${w.time ? ': ' + wkEsc(w.time) : ''}">${w.time ? `<bdi dir="ltr">${wkEsc(w.time)}</bdi>` : WK_ICONS.clock}</button>`}
                    <button type="button" class="wk-row-main" data-wk-edit="${w.id}" data-wk-day-ctx="${dayIdx}" aria-label="${wkEsc(t('workout_edit_title'))}: ${wkEsc(wkName(w))}, ${wkEsc(t(dayNameKeys[dayIdx]))}">
                        <span class="wk-row-name">${wkEsc(wkName(w))}${!rest && w.duration_minutes ? ` · <bdi dir="ltr">${w.duration_minutes}′</bdi>` : ''}</span>
                        ${!rest && w.intensity ? `<span class="wk-int-dot wk-int-${w.intensity}" title="${wkEsc(t('workout_int_' + w.intensity))}"></span>` : ''}
                        <span class="wk-row-pen" aria-hidden="true">${WK_ICONS.pen}</span>
                    </button>
                    ${check}
                </li>`;
        }).join('') + extraRows;
    }).join('');
    return `<ol class="wk-line" aria-label="${wkEsc(t('workout_plan_title'))}">${rows}</ol>`;
}

function wkBindCard(body) {
    body.querySelectorAll('[data-wk-add]').forEach(b => b.addEventListener('click', () => openWorkoutEditor(null)));
    body.querySelectorAll('[data-wk-add-day]').forEach(b => b.addEventListener('click', () => openWorkoutEditor(null, Number(b.dataset.wkAddDay))));
    const wkCtx = b => (b.dataset.wkDayCtx != null && b.dataset.wkDayCtx !== '' ? Number(b.dataset.wkDayCtx) : null);
    body.querySelectorAll('[data-wk-edit]').forEach(b => b.addEventListener('click', () => openWorkoutEditor(b.dataset.wkEdit, wkCtx(b))));
    body.querySelectorAll('[data-wk-edit-time]').forEach(b => b.addEventListener('click', () => openWorkoutEditor(b.dataset.wkEditTime, wkCtx(b), true)));
    body.querySelectorAll('[data-wk-check]').forEach(b => b.addEventListener('click', () => { b.disabled = true; toggleWorkoutDone(b.dataset.wkCheck, b.dataset.wkDate); }));
    body.querySelectorAll('[data-wk-extra-del]').forEach(b => b.addEventListener('click', () => wkAskDeleteExtra(b.dataset.wkExtraDel)));
    body.querySelectorAll('[data-wk-start]').forEach(b => b.addEventListener('click', () => startWorkoutTimer(b.dataset.wkStart)));
    body.querySelectorAll('[data-wk-timer-toggle]').forEach(b => b.addEventListener('click', toggleWorkoutTimerPause));
    body.querySelectorAll('[data-wk-timer-finish]').forEach(b => b.addEventListener('click', finishWorkoutTimer));
    body.querySelectorAll('[data-wk-timer-cancel]').forEach(b => b.addEventListener('click', cancelWorkoutTimer));
    body.querySelectorAll('[data-wk-panel]').forEach(b => b.addEventListener('click', () => toggleWorkoutPanel(b.dataset.wkPanel)));
    body.querySelectorAll('[data-wk-ready]').forEach(b => b.addEventListener('click', () => chooseWorkoutReadyPlan(b.dataset.wkReady)));
    body.querySelectorAll('[data-wk-ai-open]').forEach(b => b.addEventListener('click', openWorkoutAi));
    body.querySelectorAll('[data-wk-goal-kind]').forEach(b => b.addEventListener('click', () => setWorkoutGoal(b.dataset.wkGoalKind, null)));
    body.querySelectorAll('[data-wk-goal-step]').forEach(b => b.addEventListener('click', () => {
        const step = Number(b.dataset.wkGoalStep) * (workoutGoal.kind === 'minutes' ? 15 : 1);
        const max = workoutGoal.kind === 'minutes' ? 1500 : 21;
        const min = workoutGoal.kind === 'minutes' ? 15 : 1;
        setWorkoutGoal(workoutGoal.kind, Math.min(max, Math.max(min, workoutGoalValue() + step)));
    }));
    // ✏️ the number can also be typed (her note 12-25: someone who trains hard and wants e.g. 20 a week - not 19 taps on +)
    body.querySelectorAll('[data-wk-goal-input]').forEach(inp => inp.addEventListener('change', () => {
        const max = workoutGoal.kind === 'minutes' ? 1500 : 21;
        const min = workoutGoal.kind === 'minutes' ? 15 : 1;
        const v = Math.round(Number(inp.value));
        if (!Number.isFinite(v) || v <= 0) { inp.value = workoutGoalValue(); return; }
        setWorkoutGoal(workoutGoal.kind, Math.min(max, Math.max(min, v)));
    }));
    body.querySelectorAll('[data-wk-ex-toggle]').forEach(b => b.addEventListener('click', () => {
        const id = b.dataset.wkExToggle;
        if (workoutExpanded.has(id)) workoutExpanded.delete(id); else workoutExpanded.add(id);
        renderWorkoutPlan();
    }));
    body.querySelectorAll('[data-wk-ex-tick]').forEach(cb => cb.addEventListener('change', () => wkSetExerciseTick(cb.dataset.wkExTick, getLocalDateString(), Number(cb.dataset.i), cb.checked)));
}

function toggleWorkoutPanel(name) {
    workoutPanel = workoutPanel === name ? null : name;
    const more = document.getElementById('workout-more-row');
    if (more) more.classList.add('hidden');
    renderWorkoutPlan();
}
function toggleWorkoutMoreRow(e) {
    if (e) e.stopPropagation();
    const row = document.getElementById('workout-more-row');
    const btn = document.getElementById('btn-workout-more');
    if (!row) return;
    renderWorkoutViewBtn();
    renderWorkoutGcalBtn();
    const open = row.classList.toggle('hidden') === false;
    if (btn) btn.setAttribute('aria-expanded', String(open));
}

// ---------- לוח שבועי (13): כל יום עמודה, וגוררים אימון ליום אחר כשמשהו משתנה. נגיעה בלי גרירה - עריכה ----------
function wkBoardHtml() {
    const today = getLocalDateString();
    const cols = wkWeekDates().map(date => {
        const dayIdx = wkDayIdxOf(date);
        const dayItems = wkOnDay(dayIdx);
        const cards = dayItems.map(w => {
            const rest = wkIsRest(w);
            const done = !rest && wkIsDone(w.id, date);
            const canCheck = !rest && date <= today;
            return `
                <div class="wk-card${done ? ' is-done' : ''}${rest ? ' is-rest' : ''}"${wkCVarDay(w, dayItems)} role="button" tabindex="0" data-wk-card="${w.id}" data-day="${dayIdx}" aria-label="${wkEsc(wkName(w))}${w.time && !rest ? ' ' + wkEsc(w.time) : ''}, ${wkEsc(t(dayNameKeys[dayIdx]))}">
                    <span class="wk-card-name">${wkDayStar(w, date, dayItems, 'wk-star-inline')}${wkEsc(wkName(w))}</span>
                    <span class="wk-card-meta">${rest ? '' : [w.time ? `<bdi dir="ltr">${wkEsc(w.time)}</bdi>` : '', w.duration_minutes ? `<bdi dir="ltr">${w.duration_minutes}′</bdi>` : ''].filter(Boolean).join(' · ')}<span class="wk-card-pen" aria-hidden="true">${WK_ICONS.pen}</span></span>
                    ${canCheck ? `<button type="button" class="wk-card-check" data-wk-check="${w.id}" data-wk-date="${date}" aria-pressed="${done}" aria-label="${wkEsc(t('workout_check_aria'))} – ${wkEsc(wkName(w))}, ${wkEsc(t(dayNameKeys[dayIdx]))}">${done ? WK_ICONS.check : ''}</button>` : ''}
                    ${w.routine_item_id ? `<span class="wk-card-routine" aria-hidden="true">${WK_ICONS.routine}</span>` : ''}
                </div>`;
        }).join('');
        // אימון שנרשם בנפרד - גם בלוח (בלי גרירה ובלי עריכה; ה-✓ מוחק אחרי אישור)
        const extras = wkExtraSessions(date, dayItems);
        const extraCards = extras.map(s => {
            const c = wkExtraColor(s, dayItems, extras);
            return `
                <div class="wk-card is-done is-extra" style="--wk-c:${c}" data-day="${dayIdx}">
                    <span class="wk-card-name">${wkStarSvg(c, 'wk-star-inline')}${wkEsc(wkSessionName(s))}</span>
                    <span class="wk-card-meta">${s.duration_minutes ? `<bdi dir="ltr">${s.duration_minutes}′</bdi>` : ''}</span>
                    ${wkExtraCheckHtml(s, 'wk-card-check')}
                </div>`;
        }).join('');
        return `
            <div class="wk-col${date === today ? ' is-today' : ''}" data-day="${dayIdx}">
                <b class="wk-col-day">${wkEsc(t(weekdayShortKeys[dayIdx]))}</b>
                <div class="wk-col-cards">${cards}${extraCards}</div>
                <button type="button" class="wk-col-add" data-wk-add-day="${dayIdx}" aria-label="${wkEsc(t('workout_day_add_aria'))} – ${wkEsc(t(dayNameKeys[dayIdx]))}">+</button>
            </div>`;
    }).join('');
    return `<div class="wk-board" aria-label="${wkEsc(t('workout_view_board'))}">${cols}</div>`;
}
let wkDrag = null;
function wkBindBoard(board) {
    if (!board) return;
    board.querySelectorAll('.wk-card:not(.is-extra)').forEach(card => card.addEventListener('pointerdown', e => wkDragArm(e, card)));
    // ✓ / עריכה מהמקלדת: Enter על כרטיס פותח אותו (הגרירה היא רק לעכבר ולמגע)
    board.querySelectorAll('.wk-card:not(.is-extra)').forEach(card => card.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === card) { e.preventDefault(); openWorkoutEditor(card.dataset.wkCard, Number(card.dataset.day)); } }));
    const todayCol = board.querySelector('.wk-col.is-today');
    if (todayCol) board.scrollLeft = todayCol.offsetLeft - (board.clientWidth - todayCol.offsetWidth) / 2;
}
// בעכבר הגרירה מתחילה אחרי תזוזה קטנה; במגע - אחרי לחיצה ארוכה, כדי שהחלקה רגילה עדיין תגלול את הלוח
function wkDragArm(e, card) {
    if (e.button > 0 || e.target.closest('.wk-card-check')) return;
    wkDragCleanup();
    wkDrag = { card, id: card.dataset.wkCard, fromDay: Number(card.dataset.day), x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch', started: false, timer: null, ghost: null, over: null };
    if (wkDrag.touch) wkDrag.timer = setTimeout(() => { if (wkDrag && !wkDrag.started) wkDragBegin(wkDrag.x, wkDrag.y); }, 320);
    window.addEventListener('pointermove', wkDragMove, { passive: false });
    window.addEventListener('pointerup', wkDragEnd);
    window.addEventListener('pointercancel', wkDragCleanup);
    document.addEventListener('touchmove', wkDragTouchMove, { passive: false });
}
function wkDragTouchMove(e) { if (wkDrag && wkDrag.started) e.preventDefault(); }
function wkDragBegin(x, y) {
    const d = wkDrag;
    if (!d) return;
    d.started = true;
    const r = d.card.getBoundingClientRect();
    d.dx = x - r.left;
    d.dy = y - r.top;
    const ghost = d.card.cloneNode(true);
    ghost.classList.add('wk-ghost');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.width = `${r.width}px`;
    ghost.style.left = `${x - d.dx}px`;
    ghost.style.top = `${y - d.dy}px`;
    document.body.appendChild(ghost);
    d.ghost = ghost;
    d.card.classList.add('is-dragging');
    document.body.classList.add('wk-dragging');
    try { if (navigator.vibrate) navigator.vibrate(12); } catch {}
}
function wkColAt(x, y) {
    const el = document.elementFromPoint(x, y);
    return el ? el.closest('.wk-col') : null;
}
function wkDragMove(e) {
    const d = wkDrag;
    if (!d) return;
    if (!d.started) {
        const dist = Math.hypot(e.clientX - d.x, e.clientY - d.y);
        if (d.touch) { if (dist > 10) wkDragCleanup(); return; }
        if (dist < 6) return;
        wkDragBegin(e.clientX, e.clientY);
    }
    e.preventDefault();
    d.ghost.style.left = `${e.clientX - d.dx}px`;
    d.ghost.style.top = `${e.clientY - d.dy}px`;
    const col = wkColAt(e.clientX, e.clientY);
    if (d.over !== col) {
        if (d.over) d.over.classList.remove('is-drop');
        d.over = col;
        if (col && Number(col.dataset.day) !== d.fromDay) col.classList.add('is-drop');
    }
}
function wkDragEnd(e) {
    const d = wkDrag;
    if (!d) return;
    const col = d.started ? wkColAt(e.clientX, e.clientY) : null;
    const tap = !d.started;
    wkDragCleanup();
    if (tap) { openWorkoutEditor(d.id, d.fromDay); return; }
    if (col && Number(col.dataset.day) !== d.fromDay) moveWorkoutDay(d.id, d.fromDay, Number(col.dataset.day));
}
function wkDragCleanup() {
    const d = wkDrag;
    wkDrag = null;
    window.removeEventListener('pointermove', wkDragMove);
    window.removeEventListener('pointerup', wkDragEnd);
    window.removeEventListener('pointercancel', wkDragCleanup);
    document.removeEventListener('touchmove', wkDragTouchMove);
    document.body.classList.remove('wk-dragging');
    if (!d) return;
    clearTimeout(d.timer);
    if (d.ghost) d.ghost.remove();
    if (d.over) d.over.classList.remove('is-drop');
    d.card.classList.remove('is-dragging');
}
// גרירה מיום ליום: היום הזה יוצא מהאימון והיום החדש נכנס (גם בשגרה, אם הוא שם)
async function moveWorkoutDay(id, fromDay, toDay) {
    const w = workoutPlan.find(x => x.id === id);
    if (!w || !supabaseClient || !currentUserId) return;
    const days = new Set(wkDays(w));
    days.delete(fromDay);
    days.add(toDay);
    const next = [...days].sort((a, b) => a - b);
    w.days = next;
    renderWorkoutPlan();
    const { error } = await supabaseClient.from('workout_plan').update({ days: next, updated_at: new Date().toISOString() }).eq('id', id).eq('user_id', currentUserId);
    if (error) { showAppToast(t('sport_add_failed'), 'error'); await loadWorkoutPlan(); renderWorkoutPlan(); return; }
    if (w.routine_item_id) await syncWorkoutToRoutine(w, true);
    showAppToast(t('workout_moved').replace('{day}', t(dayNameKeys[toDay])));
    renderMyDayWorkoutChip();
    scheduleWorkoutGcalSync();
}

// ---------- סנכרון עם "השגרה שלי" בשני הכיוונים ("ומשם אפשר גם להוסיף לשגרה ולהפך") ----------
// אימון בשגרה = פריט שגרה בשעה ובימים שלו (routine_item_id). שינוי באימון משנה את הפריט, שינוי בפריט (שעה / ימים)
// משנה את האימון, ✓ באחד מהם נרשם בשניהם. ב"היום שלי" הפריט לא מופיע פעמיים - האימון כבר בצ'יפ
function wkRoutineTitle(w) { return `${WK_TEXT_ICON} ${wkName(w)}`; }
function workoutForRoutineItem(itemId) { return workoutPlan.find(w => w.routine_item_id === itemId) || null; }
function routineItemIsWorkout(item) { return !!(item && workoutForRoutineItem(item.id)); }
async function wkRoutineTabs() {
    let tabs = typeof dailyBoardTabs !== 'undefined' && dailyBoardTabs.length ? dailyBoardTabs : null;
    if (!tabs) {
        const { data } = await supabaseClient.from('routine_tabs').select('*').eq('user_id', currentUserId).order('sort_order', { ascending: true }).order('created_at', { ascending: true });
        tabs = data || [];
    }
    if (!tabs.length) {
        // כמו בפתיחה הראשונה של השגרה שלי: שגרה יומית + לימודים
        const { data: inserted } = await supabaseClient.from('routine_tabs').insert([
            { user_id: currentUserId, username: currentUsername, name: t('daily_board_default_tab_daily'), sort_order: 0 },
            { user_id: currentUserId, username: currentUsername, name: t('daily_board_default_tab_study'), sort_order: 1 },
        ]).select('*');
        tabs = inserted || [];
        if (typeof dailyBoardTabs !== 'undefined') dailyBoardTabs = tabs;
    }
    return tabs;
}
// הטאב שמכסה את כל ימי האימון; אחרת טאב של כל הימים; אחרת הראשון
async function wkRoutineTabFor(w) {
    const tabs = await wkRoutineTabs();
    const days = wkDays(w);
    return tabs.find(tb => { const td = routineTabWeekdays(tb); return td.length && days.every(d => td.includes(d)); })
        || tabs.find(tb => !routineTabWeekdays(tb).length) || tabs[0] || null;
}
async function syncWorkoutToRoutine(w, on) {
    if (!supabaseClient || !currentUserId || !w) return;
    // a workout with no time is in the routine too - in its "no time" part (her 12-22: "I don't have to have a time if I don't want")
    if (on && !wkIsRest(w)) {
        const payload = { title: wkRoutineTitle(w), time: w.time || null, days_of_week: wkDays(w).join(',') };
        // 🔗 הבלוק שנבחר בחלון האימון (undefined = לא לגעת בבלוק הקיים)
        if (w.block_name !== undefined) payload.block_name = String(w.block_name || '').trim().slice(0, 40) || null;
        if (w.routine_item_id) {
            const { data } = await supabaseClient.from('routine_items').update(payload).eq('id', w.routine_item_id).eq('user_id', currentUserId).select('id');
            if (data && data.length) { wkAfterRoutineChange(); return; }
        }
        const tab = await wkRoutineTabFor(w);
        if (!tab) return;
        const { data: ins } = await supabaseClient.from('routine_items').insert({ ...payload, kind: 'scheduled', tab_id: tab.id, user_id: currentUserId }).select().single();
        if (ins) {
            await supabaseClient.from('workout_plan').update({ routine_item_id: ins.id }).eq('id', w.id).eq('user_id', currentUserId);
            w.routine_item_id = ins.id;
        }
    } else if (w.routine_item_id) {
        await supabaseClient.from('routine_items').delete().eq('id', w.routine_item_id).eq('user_id', currentUserId);
        await supabaseClient.from('workout_plan').update({ routine_item_id: null }).eq('id', w.id).eq('user_id', currentUserId);
        w.routine_item_id = null;
    }
    wkAfterRoutineChange();
}
function wkAfterRoutineChange() {
    const board = document.getElementById('modal-daily-board');
    if (board && board.classList.contains('open') && typeof renderDailyBoard === 'function') renderDailyBoard();
    if (typeof loadTodayTasks === 'function') loadTodayTasks();
}
// מהשגרה: שינוי שעה / ימים בפריט שהוא אימון - גם באימון (רק בימי הטאב שלו)
async function syncRoutineEditToWorkout(itemId, payload) {
    const w = workoutForRoutineItem(itemId);
    if (!w || !supabaseClient || !currentUserId) return;
    const item = typeof dailyBoardItemsCache !== 'undefined' ? dailyBoardItemsCache.find(it => it.id === itemId) : null;
    const tab = item && typeof dailyBoardTabs !== 'undefined' ? dailyBoardTabs.find(tb => tb.id === item.tab_id) : null;
    const tabDays = routineTabWeekdays(tab);
    let days = routineItemDays({ days_of_week: payload.days_of_week });
    if (tabDays.length) days = days.filter(d => tabDays.includes(d));
    // the routine item's time taken off → the workout has no time either
    const updates = { time: String(payload.time || '').slice(0, 5) || null, days: days.length ? days : wkDays(w), updated_at: new Date().toISOString() };
    await supabaseClient.from('workout_plan').update(updates).eq('id', w.id).eq('user_id', currentUserId);
    Object.assign(w, updates);
    renderWorkoutPlan();
    renderMyDayWorkoutChip();
    scheduleWorkoutGcalSync();
}
// ✓ בשגרה על פריט שהוא אימון = ✓ באימון (נרשם בהיסטוריה), ולהפך
async function syncWorkoutFromRoutineCheck(itemId, dateStr, checked) {
    const w = workoutForRoutineItem(itemId);
    if (!w) return;
    if (!workoutWeekLoadedFor) await loadWorkoutWeek();
    if (checked !== wkIsDone(w.id, dateStr)) await toggleWorkoutDone(w.id, dateStr, { fromRoutine: true });
}
async function wkSyncRoutineCheck(w, dateStr, checked) {
    if (!w.routine_item_id || !supabaseClient) return;
    if (checked) {
        const { data } = await supabaseClient.from('routine_item_checkins').select('item_id').eq('item_id', w.routine_item_id).eq('checkin_date', dateStr).limit(1);
        if (!data || !data.length) await supabaseClient.from('routine_item_checkins').insert({ item_id: w.routine_item_id, user_id: currentUserId, checkin_date: dateStr });
    } else {
        await supabaseClient.from('routine_item_checkins').delete().eq('item_id', w.routine_item_id).eq('checkin_date', dateStr);
    }
    const board = document.getElementById('modal-daily-board');
    if (board && board.classList.contains('open') && typeof renderDailyBoard === 'function') renderDailyBoard();
}
// ולהפך: מתוך פריט בשגרה - "להוסיף לטבלת האימונים" (או לפתוח אותו שם, אם כבר נוסף)
const WORKOUT_KIND_WORDS = [
    ['running', /run|jog|ריצ|רץ|רוץ|corr|cours|lauf|jogg|бег|جري|corrida|koş|lari|chạy|bieg|วิ่ง/i],
    ['walking', /walk|הליכ|camin|marche|spazier|gehen|ходьб|прогулк|مشي|passeggi|yürü|jalan|đi bộ|spacer|เดิน/i],
    ['cycling', /bike|cycl|אופני|bici|vélo|velo|rad|велос|دراج|bisiklet|sepeda|đạp xe|rower|จักรยาน/i],
    ['swimming', /swim|שחי|nata|nage|schwimm|плав|سباح|yüz|renang|bơi|pływ|ว่ายน้ำ/i],
    ['hiit', /hiit|crossfit|קרוספיט|אינטרוו|interval|tabata|טבטה/i],
    ['functional', /functional|פונקציונ|funcional|fonction|funktion|функцион/i],
    ['strength', /gym|weight|strength|כוח|משקולות|חדר כושר|fuerza|pesas|muscu|kraft|силов|тренаж|أثقال|pesi|forza|ağırlık|kuvvet|beban|tạ|siłow|เวท/i],
    ['pilates', /pilates|פילאטיס|пилатес|بيلاتس/i],
    ['yoga', /yoga|יוגה|йога|يوغا|ioga|joga/i],
    ['dance', /danc|ריקוד|זומבה|zumba|baile|danse|tanz|танц|رقص|dança|danza|dans|tari|nhảy|taniec|เต้น/i],
];
// 🏃 מילה שמתחילה כך, לא אותיות באמצע מילה אחרת (בקשתה 2026-12-17: "לנסוע לעבודה בדרך ארץ 35 חריש" זוהה כריצה בגלל
// ה"רץ" שבתוך "ארץ"). בעברית ובערבית גם אחרי אותיות השימוש (ו/ה/ב/ל/מ/ש/כ, ال/و/ب/ل/ف); מילה ארוכה (5 אותיות ומעלה,
// למשל schwimm, spazier) גם בתוך מילה מחוברת; ובשפות בלי רווחים (סינית, יפנית, תאית) - בכל מקום כמו קודם
const WK_KIND_AT_START = WORKOUT_KIND_WORDS.map(([k, re]) => [k, new RegExp(`^(?:${re.source})`, re.flags)]);
const WK_KIND_LONG = WORKOUT_KIND_WORDS.map(([k, re]) => {
    const long = re.source.split('|').filter(w => w.length >= 5);
    return [k, long.length ? new RegExp(long.join('|'), re.flags) : null];
});
function wkWordStarts(s) {
    const out = [];
    const sep = /[\s\-–—,.;:!?()/"'״׳+&]/;
    for (let i = 0; i < s.length; i++) {
        if (i > 0 && !sep.test(s[i - 1])) continue;
        if (sep.test(s[i])) continue;
        out.push(s.slice(i));
        // אחרי אות שימוש - רק כשנשארת מילה של 3 אותיות לפחות ("לרוץ" כן, "מרץ" / "ארץ" לא)
        const he = s.slice(i).match(/^[והבלמשכ]{1,2}/);
        if (he) for (let k = 1; k <= he[0].length; k++) { const rest = s.slice(i + k); if ((rest.match(/^[֐-׿]+/) || [''])[0].length >= 3) out.push(rest); }
        const ar = s.slice(i).match(/^(?:وال|بال|فال|لل|ال|و|ب|ل|ف)/);
        if (ar) out.push(s.slice(i + ar[0].length));
    }
    return out;
}
function wkGuessKind(title) {
    const s = String(title || '');
    if (!s.trim()) return null;
    if (/[฀-๿぀-ヿ一-鿿]/.test(s)) { const hit = WORKOUT_KIND_WORDS.find(([, re]) => re.test(s)); if (hit) return hit[0]; }
    const starts = wkWordStarts(s);
    const hit = WK_KIND_AT_START.find(([, re]) => starts.some(w => re.test(w)));
    if (hit) return hit[0];
    const long = WK_KIND_LONG.find(([, re]) => re && re.test(s));
    return long ? long[0] : null;
}
async function routineItemToWorkout() {
    if (!supabaseClient || !currentUserId || typeof editingRoutineItemId === 'undefined' || !editingRoutineItemId) return;
    if (!workoutPlanLoaded) await loadWorkoutPlan();
    const item = (typeof dailyBoardItemsCache !== 'undefined' ? dailyBoardItemsCache : []).find(it => it.id === editingRoutineItemId);
    if (!item) return;
    const linked = workoutForRoutineItem(item.id);
    if (linked) {
        closeModal('modal-add-routine-item');
        closeModal('modal-daily-board');
        if (typeof navigateFromMenu === 'function') navigateFromMenu('sport-section');
        setTimeout(() => openWorkoutEditor(linked.id), 250);
        return;
    }
    if (await routineItemToWorkoutFor(item)) renderRoutineItemWorkoutBtn();
}
// פריט שגרה → אימון בשגרת האימונים (גם מהשאלה בסוף עוזר השגרה - quiet: בלי הודעה לכל פריט). true = נוסף
async function routineItemToWorkoutFor(item, quiet) {
    if (!supabaseClient || !currentUserId || !item) return false;
    if (!workoutPlanLoaded) await loadWorkoutPlan();
    if (workoutForRoutineItem(item.id)) return false;
    const [, name] = splitLeadingEmoji(item.title || '', '');
    const kind = wkGuessKind(item.title);
    const tab = typeof dailyBoardTabs !== 'undefined' ? dailyBoardTabs.find(tb => tb.id === item.tab_id) : null;
    const tabDays = routineTabWeekdays(tab);
    let days = routineItemDays(item);
    if (tabDays.length) days = days.filter(d => tabDays.includes(d));
    if (!days.length) days = tabDays.length ? tabDays : ROUTINE_ALL_DAYS.slice();
    const row = {
        user_id: currentUserId, kind: kind || 'custom', custom_name: kind ? null : (name.trim() || item.title).slice(0, 40), days,
        time: String(item.time || '').slice(0, 5) || null, duration_minutes: 30, intensity: null, place: null, exercises: null, notes: null,
        routine_item_id: item.id, sort_order: workoutPlan.length,
    };
    const { error } = await supabaseClient.from('workout_plan').insert(row);
    if (error) { showAppToast(t('sport_add_failed'), 'error'); return false; }
    await loadWorkoutPlan();
    if (!quiet) showAppToast(t('routine_to_workout_done'));
    scheduleWorkoutGcalSync();
    renderWorkoutPlan();
    renderMyDayWorkoutChip();
    if (typeof loadTodayTasks === 'function') loadTodayTasks();
    return true;
}
// הכפתור בחלון של פריט שגרה: רק בעריכה של פריט קיים; "להוסיף" או "לפתוח" לפי אם הוא כבר אימון
function renderRoutineItemWorkoutBtn() {
    const btn = document.getElementById('routine-item-to-workout');
    if (!btn) return;
    const id = typeof editingRoutineItemId !== 'undefined' ? editingRoutineItemId : null;
    btn.classList.toggle('hidden', !id);
    if (!id) return;
    const linked = workoutForRoutineItem(id);
    btn.innerHTML = `${WK_ICONS.dumbbell}<span>${wkEsc(t(linked ? 'routine_in_workouts_btn' : 'routine_to_workout_btn'))}</span>`;
}

async function setWorkoutGoal(kind, value) {
    const k = kind === 'minutes' ? 'minutes' : 'count';
    workoutGoal = { kind: k, value: k === workoutGoal.kind ? value : null };
    if (!workoutGoal.value) workoutGoal.value = workoutGoalValue();
    try { localStorage.setItem('weekwise_workout_goal', JSON.stringify(workoutGoal)); } catch {}
    renderWorkoutPlan();
    if (supabaseClient && currentUserId) {
        await supabaseClient.from('user_premium').upsert({ user_id: currentUserId, username: currentUsername, workout_goal_kind: workoutGoal.kind, workout_goal_value: workoutGoal.value }, { onConflict: 'user_id' });
    }
    await loadWorkoutStreak();
    renderWorkoutPlan();
}

// ✓ תרגילים בתוך האימון של היום - רק סימון קטן במכשיר (לא נשמר בחשבון)
function wkExerciseTicks(planId, date) {
    try { const v = JSON.parse(localStorage.getItem('weekwise_workout_ex_ticks') || '{}'); return v.date === date && Array.isArray(v[planId]) ? v[planId] : []; } catch { return []; }
}
function wkSetExerciseTick(planId, date, i, on) {
    let v = {};
    try { v = JSON.parse(localStorage.getItem('weekwise_workout_ex_ticks') || '{}'); } catch {}
    if (v.date !== date) v = { date };
    const set = new Set(Array.isArray(v[planId]) ? v[planId] : []);
    if (on) set.add(i); else set.delete(i);
    v[planId] = [...set];
    try { localStorage.setItem('weekwise_workout_ex_ticks', JSON.stringify(v)); } catch {}
}

// ---------- ✓ = נרשם בהיסטוריית הספורט (ת1), עם הקושי והמקום (ת4, ת5) ----------
async function toggleWorkoutDone(planId, dateStr, opts = {}) {
    if (!supabaseClient || !currentUserId) return;
    const w = workoutPlan.find(x => x.id === planId);
    if (!w || wkIsRest(w)) return;
    const key = `${planId}|${dateStr}`;
    const existing = workoutWeekDone.get(key);
    if (existing && !opts.minutes) {
        const { error } = await supabaseClient.from('sport_sessions').delete().eq('id', existing.id);
        if (error) { showAppToast(t('sport_add_failed'), 'error'); renderWorkoutPlan(); return; }
        workoutWeekDone.delete(key);
        workoutWeekSessions = workoutWeekSessions.filter(s => s.id !== existing.id);
    } else if (!existing) {
        if (burnWeightKg == null) await refreshBurnWeight();
        const minutes = Math.max(1, Math.round(opts.minutes || w.duration_minutes || 30));
        const info = wkKindInfo(w);
        const intensity = w.intensity || null;
        const row = {
            user_id: currentUserId, username: currentUsername,
            sport_type: info && info.sport ? info.sport : 'custom', custom_type_name: info && info.sport ? null : wkName(w),
            duration_minutes: minutes, distance_km: null, motivation: null, session_date: dateStr,
            notes: w.notes || null, photo_url: null, calories_burned: workoutKcal(w, minutes, intensity),
            source_workout_id: w.id, intensity, place: w.place || null,
        };
        const { data, error } = await supabaseClient.from('sport_sessions').insert(row).select().single();
        if (error || !data) { showAppToast(t('sport_add_failed'), 'error'); renderWorkoutPlan(); return; }
        workoutWeekDone.set(key, data);
        workoutWeekSessions.push(data);
        showAppToast(t('workout_logged_toast'));
        // 🚶 הקצב (הליכה / אירובי), ואחריו 💧 13: כוס מים אחרי האימון (water.js)
        wkPaceAfterLog(data, { plan: w });
    }
    renderWorkoutPlan();
    renderMyDayWorkoutChip();
    const sheet = document.getElementById('modal-workout-today');
    if (sheet && sheet.classList.contains('open')) renderWorkoutTodaySheet();
    // אימון שנמצא גם בשגרה - ✓ גם שם (חוץ מכשה-✓ הגיע מהשגרה עצמה)
    if (w.routine_item_id && !opts.fromRoutine) wkSyncRoutineCheck(w, dateStr, workoutWeekDone.has(key));
    // מעקב הארוחות (שריפה), New Me (האתגר "שבועיים של תנועה" נספר לבד), המטרה והרצף
    afterSportChanged();
    if (document.getElementById('sport-summary-next-btn')) { renderSportSummary(); renderSportHistory(); }
}

// ---------- טיימר (ת12): ▶ מתחיל, ובסיום האימון נרשם עם הזמן האמיתי. מופיע גם בצ'יפ במסך הבית ----------
const WORKOUT_TIMER_KEY = 'weekwise_workout_timer';
let workoutTimerInterval = null;
function workoutTimer() { try { const v = JSON.parse(localStorage.getItem(WORKOUT_TIMER_KEY) || 'null'); return v && v.id && v.startedAt ? v : null; } catch { return null; } }
function saveWorkoutTimer(tm) { try { if (tm) localStorage.setItem(WORKOUT_TIMER_KEY, JSON.stringify(tm)); else localStorage.removeItem(WORKOUT_TIMER_KEY); } catch {} }
function workoutTimerElapsed(tm) { const now = tm.pausedAt || Date.now(); return Math.max(0, now - tm.startedAt - (tm.pausedTotal || 0)); }
// הטיימר שרץ עכשיו ולאיזה אימון - גם אם התחיל אתמול (נרשם ליום שבו התחיל). טיימר של אימון שכבר לא בטבלה נמחק
function wkLiveTimer() {
    const tm = workoutTimer();
    if (!tm) return null;
    const row = workoutPlan.find(w => w.id === tm.id && !wkIsRest(w));
    if (!row) { if (workoutPlanLoaded) saveWorkoutTimer(null); return null; }
    return { tm, row };
}
function wkFormatElapsed(ms) {
    const s = Math.floor(ms / 1000);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    const pad = n => String(n).padStart(2, '0');
    return h ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}
function startWorkoutTimer(planId) {
    saveWorkoutTimer({ id: planId, date: getLocalDateString(), startedAt: Date.now(), pausedAt: null, pausedTotal: 0 });
    renderWorkoutPlan();
    renderMyDayWorkoutChip();
    const sheet = document.getElementById('modal-workout-today');
    if (sheet && sheet.classList.contains('open')) renderWorkoutTodaySheet();
}
function toggleWorkoutTimerPause() {
    const tm = workoutTimer();
    if (!tm) return;
    if (tm.pausedAt) { tm.pausedTotal = (tm.pausedTotal || 0) + (Date.now() - tm.pausedAt); tm.pausedAt = null; }
    else tm.pausedAt = Date.now();
    saveWorkoutTimer(tm);
    renderWorkoutPlan();
    renderMyDayWorkoutChip();
    const sheet = document.getElementById('modal-workout-today');
    if (sheet && sheet.classList.contains('open')) renderWorkoutTodaySheet();
}
// ⏱️ "סיימת את האימון?" גם לשעון הרגיל (בקשתה 2026-12-19, ר' wlLongCheck ב-workout-log.js): אחרי שעה וחצי שואלים בכל מסך;
// כן = נרשם, עוד לא = שואלים שוב בעוד שעה. שעון שנשכח (יותר משעתיים) נרשם עם הזמן שתוכנן לאימון, לא עם כל השעות שעברו
function wkLongTimerCheck() {
    const tm = workoutTimer();
    if (!tm || typeof wlAskPop !== 'function') return;
    const el = workoutTimerElapsed(tm);
    if (el < 90 * 60000 || Date.now() < (tm.askAt || 0)) return;
    const row = workoutPlan.find(w => w.id === tm.id);
    if (!row) { if (workoutPlanLoaded) saveWorkoutTimer(null); return; }
    wlAskPop(wkName(row), Date.now() - el, async () => {
        const mins = el <= 120 * 60000 ? Math.round(el / 60000) : (row.duration_minutes || 60);
        await finishWorkoutTimer(mins);
        return false;
    }, () => {
        const cur = workoutTimer();
        if (cur) saveWorkoutTimer({ ...cur, askAt: Date.now() + 60 * 60000 });
        showAppToast(t('wl_long_later'));
    });
}
async function finishWorkoutTimer(forceMinutes) {
    const tm = workoutTimer();
    if (!tm) return;
    const minutes = Math.max(1, Number.isFinite(forceMinutes) ? Math.round(forceMinutes) : Math.round(workoutTimerElapsed(tm) / 60000));
    saveWorkoutTimer(null);
    if (wkIsDone(tm.id, tm.date)) {
        // כבר סומן ✓ בזמן שהטיימר רץ - מעדכנים את המשך לזמן האמיתי
        const s = workoutWeekDone.get(`${tm.id}|${tm.date}`);
        const w = workoutPlan.find(x => x.id === tm.id);
        if (s && w) {
            await supabaseClient.from('sport_sessions').update({ duration_minutes: minutes, calories_burned: workoutKcal(w, minutes, s.intensity || w.intensity) }).eq('id', s.id);
            s.duration_minutes = minutes;
        }
        renderWorkoutPlan();
        renderMyDayWorkoutChip();
        afterSportChanged();
        return;
    }
    await toggleWorkoutDone(tm.id, tm.date, { minutes });
}
function cancelWorkoutTimer() {
    saveWorkoutTimer(null);
    renderWorkoutPlan();
    renderMyDayWorkoutChip();
    const sheet = document.getElementById('modal-workout-today');
    if (sheet && sheet.classList.contains('open')) renderWorkoutTodaySheet();
}
// מעדכן כל שנייה את השעון בכרטיס, בצ'יפ ובחלון (רק כשיש טיימר שרץ)
function wkTickTimer() {
    const tm = workoutTimer();
    if (!tm || tm.pausedAt) { if (workoutTimerInterval) { clearInterval(workoutTimerInterval); workoutTimerInterval = null; } wkPaintTimer(); return; }
    wkPaintTimer();
    if (!workoutTimerInterval) workoutTimerInterval = setInterval(() => { if (!workoutTimer()) { clearInterval(workoutTimerInterval); workoutTimerInterval = null; } wkPaintTimer(); }, 1000);
}
function wkPaintTimer() {
    const tm = workoutTimer();
    if (!tm) return;
    const txt = wkFormatElapsed(workoutTimerElapsed(tm));
    document.querySelectorAll('[data-wk-timer] bdi').forEach(el => { el.textContent = txt; });
}

// ---------- תוכניות מוכנות ----------
// בקשה מפורשת (2026-11-26): "לראות אותם לפני ואז לבחור אימון שרוצים, וגם אפשרות עריכה לפני" - נגיעה בתוכנית
// פותחת תצוגה מקדימה (אותו חלון כמו התוכנית עם AI): כל אימון עם הימים, המשך והתרגילים, ✓ לבחור מה נכנס,
// ✏️ לערוך לפני (עורך האימון הרגיל), ואז "להכניס לטבלה" - במקום הטבלה או בנוסף לה. אחרי זה - עריכה רגילה מהטבלה
function wkReadyToWorkouts(plan) {
    return plan.items.map(it => ({
        kind: it.kind, custom_name: null, days: [...it.days], time: null, place: null, notes: null,
        duration_minutes: it.kind === 'rest' ? null : (it.duration || null), intensity: it.intensity || null,
        exercises: it.exercises ? it.exercises.map(([n, sets, reps]) => ({ name: t('workout_ex_' + n), sets, reps })) : null,
    }));
}
function chooseWorkoutReadyPlan(key) {
    const plan = WORKOUT_READY_PLANS.find(p => p.key === key);
    if (!plan) return;
    const more = document.getElementById('workout-more-row');
    if (more) more.classList.add('hidden');
    // אותה תוכנית שוב - עם מה שכבר נערך ונבחר
    if (!(wkAi && wkAi.source === 'ready' && wkAi.key === key)) {
        const workouts = wkReadyToWorkouts(plan);
        wkAi = { step: 'preview', source: 'ready', key, plan: { workouts, note: '' }, sel: new Set(workouts.map((_, i) => i)), history: [], again: 0 };
    } else wkAi.step = 'preview';
    renderWorkoutAi();
    openModal('modal-workout-ai');
}
// ✓ על אימון בתצוגה המקדימה: נכנס / לא נכנס לטבלה
function wkPvToggle(i) {
    if (!wkAi || !wkAi.sel) return;
    if (wkAi.sel.has(i)) wkAi.sel.delete(i); else wkAi.sel.add(i);
    renderWorkoutAi();
}
// ✏️ לערוך אימון לפני שהוא נכנס: עורך האימון הרגיל, והשמירה חוזרת לתצוגה המקדימה (לא לטבלה)
function wkPvEdit(i) {
    const w = wkAi && wkAi.plan && wkAi.plan.workouts[i];
    if (!w) return;
    closeModal('modal-workout-ai');
    workoutDraft = {
        id: null, previewIdx: i, kind: w.kind, custom_name: w.custom_name || '', days: new Set(w.days || []), time: w.time || null,
        duration: w.duration_minutes || '', intensity: w.intensity || null, place: w.place || null,
        exercises: Array.isArray(w.exercises) ? w.exercises.map(wkExClean) : [],
        exMore: wkExMorePref() || wkExHasMore(w.exercises),
        notes: w.notes || '', inRoutine: false, reminder: 0,
    };
    renderWorkoutEditor();
    setTimeout(() => openModal('modal-workout-plan'), 60);
}
function wkPvBack() {
    closeModal('modal-workout-plan');
    workoutDraft = null;
    if (!wkAi) return;
    wkAi.step = 'preview';
    renderWorkoutAi();
    setTimeout(() => openModal('modal-workout-ai'), 60);
}
function wkPvListHtml() {
    const ws = wkAi.plan.workouts;
    const dayNames = w => (w.days || []).slice().sort((a, b) => a - b).map(d => t(weekdayShortKeys[d])).join(' · ');
    return `<ul class="wk-pv-list">${ws.map((w, i) => {
        const on = !wkAi.sel || wkAi.sel.has(i);
        const rest = wkIsRest(w);
        const ex = Array.isArray(w.exercises) ? w.exercises.filter(e => e && e.name) : [];
        return `<li class="wk-pv${on ? '' : ' is-off'}${rest ? ' is-rest' : ''}"${wkCVar(w)}>
            <button type="button" class="wk-pv-check" data-wk-pv-toggle="${i}" aria-pressed="${on}" aria-label="${wkEsc(wkName(w))}">${on ? WK_ICONS.check : ''}</button>
            <div class="wk-pv-main">
                <b class="wk-pv-name">${rest ? '' : wkStar(w, 'wk-star-inline')}${wkEsc(wkName(w))}${!rest && w.duration_minutes ? ` · <bdi dir="ltr">${w.duration_minutes}′</bdi>` : ''}${!rest && w.intensity ? ` ${wkIntensityChip(w.intensity)}` : ''}</b>
                <span class="wk-pv-days">${wkEsc(dayNames(w))}${w.time && !rest ? ` · <bdi dir="ltr">${wkEsc(w.time)}</bdi>` : ''}</span>
                ${ex.length ? `<ul class="wk-pv-ex">${ex.map(e => `<li><span>${wkEsc(e.name)}${wkExWhere(e) ? `<small class="wk-ex-where">${wkEsc(wkExWhere(e))}</small>` : ''}</span>${wkExSR(e) ? `<span class="wk-pv-sr">${wkExSRHtml(e)}</span>` : ''}</li>`).join('')}</ul>` : ''}
            </div>
            <button type="button" class="wk-pv-edit" data-wk-pv-edit="${i}" aria-label="${wkEsc(t('workout_edit_title'))}: ${wkEsc(wkName(w))}">${WK_ICONS.pen}<span>${wkEsc(t('edit_btn'))}</span></button>
        </li>`;
    }).join('')}</ul>`;
}
// מחיקת הטבלה הנוכחית לפני תוכנית חדשה (מוכנה או עם AI): קודם האירועים שלה מ-Google Calendar והפריטים שלה בשגרה
async function wkClearPlan() {
    if (!workoutPlan.length) return;
    if (workoutGcalOn() && workoutPlan.some(w => w.google_event_id)) await callWorkoutGcal('off');
    const routineIds = workoutPlan.map(w => w.routine_item_id).filter(Boolean);
    if (routineIds.length) await supabaseClient.from('routine_items').delete().in('id', routineIds).eq('user_id', currentUserId);
    await supabaseClient.from('workout_plan').delete().eq('user_id', currentUserId);
    if (routineIds.length) wkAfterRoutineChange();
}
async function applyWorkoutReadyPlan(plan) {
    if (!supabaseClient || !currentUserId) return;
    await wkClearPlan();
    const rows = plan.items.map((it, i) => ({
        user_id: currentUserId, kind: it.kind, custom_name: null, days: it.days, time: null,
        duration_minutes: it.duration || null, intensity: it.intensity || null, place: null,
        exercises: it.exercises ? it.exercises.map(([n, sets, reps]) => ({ name: t('workout_ex_' + n), sets, reps })) : null,
        notes: null, sort_order: i,
    }));
    const { error } = await supabaseClient.from('workout_plan').insert(rows);
    if (error) { showAppToast(t('sport_add_failed'), 'error'); return; }
    workoutPanel = null;
    showAppToast(t('workout_ready_applied'));
    await loadWorkoutPlan();
    await loadWorkoutStreak();
    renderWorkoutPlan();
    renderMyDayWorkoutChip();
    scheduleWorkoutGcalSync();
}

// ---------- תוכנית עם AI (ת9). הבחירות שלה: נגיעות ושורה חופשית אחת ("עדיף תוצאה מדויקת"), ומכסה משותפת עם הלו"ז
// והשגרה עם AI ("אני חושבת משותפת עדיף"): 5 פעמים חינם, 60 בחודש בפרימיום. workout-plan-ai מחזיר שבוע בצורה של הטבלה;
// לפני שמשהו נשמר - תצוגה מקדימה: להכניס לטבלה (במקום / בנוסף), הצעה אחרת (עד 3 פעמים), לשנות תשובות ----------
const WK_AI_FREQ = [2, 3, 4, 5];
const WK_AI_WHEN = ['morning', 'noon', 'evening'];
const WK_AI_LEVELS = ['beginner', 'intermediate', 'advanced'];
const WK_AI_GOALS = ['fitness', 'strength', 'weight_loss', 'flexibility'];
const WK_AI_MAX_AGAIN = 3;
const WK_AI_EN_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
let wkAi = null;    // { step: 'form' | 'loading' | 'preview' | 'choose', answers, other: {field: bool}, plan, history: [], again }

function wkAiSavedAnswers() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem('weekwise_workout_ai_answers') || 'null'); } catch {}
    return Object.assign({ per_week: 3, when: '', where: '', level: 'beginner', goal: 'fitness', note: '' }, saved && typeof saved === 'object' ? saved : {});
}
function openWorkoutAi() {
    const more = document.getElementById('workout-more-row');
    if (more) more.classList.add('hidden');
    const answers = wkAiSavedAnswers();
    // ערך שמור שאינו אחת הבועות - "אחר" עם הטקסט שלו
    const other = {
        per_week: !WK_AI_FREQ.includes(Number(answers.per_week)),
        when: !!answers.when && !WK_AI_WHEN.includes(answers.when),
        where: !!answers.where && !WORKOUT_PLACES.includes(answers.where),
        goal: !!answers.goal && !WK_AI_GOALS.includes(answers.goal),
    };
    if (!WK_AI_LEVELS.includes(answers.level)) answers.level = 'beginner';
    wkAi = { step: 'form', answers, other, plan: null, history: [], again: 0 };
    renderWorkoutAi();
    openModal('modal-workout-ai');
}
// הטקסטים שבשדות נשמרים לפני כל ציור מחדש
function wkAiCapture() {
    const box = document.getElementById('workout-ai-body');
    if (!box || !wkAi || wkAi.step !== 'form') return;
    const val = id => { const el = box.querySelector('#' + id); return el ? el.value.trim() : ''; };
    if (wkAi.other.per_week) wkAi.answers.per_week = val('wk-ai-freq-other');
    if (wkAi.other.when) wkAi.answers.when = val('wk-ai-when-other');
    if (wkAi.other.where) wkAi.answers.where = val('wk-ai-where-other');
    if (wkAi.other.goal) wkAi.answers.goal = val('wk-ai-goal-other');
    wkAi.answers.note = val('wk-ai-note');
}
function wkAiChips(field, values, labelOf, opts = {}) {
    const a = wkAi.answers, o = wkAi.other;
    const chips = values.map(v => {
        const on = !o[field] && String(a[field]) === String(v);
        return `<button type="button" class="color-filter-option${on ? ' active' : ''}" data-wk-ai-field="${field}" data-v="${wkEsc(v)}" aria-pressed="${on}">${wkEsc(labelOf(v))}</button>`;
    });
    if (opts.other) chips.push(`<button type="button" class="color-filter-option${o[field] ? ' active' : ''}" data-wk-ai-field="${field}" data-v="__other" aria-pressed="${!!o[field]}">${wkEsc(t('workout_ai_other'))}</button>`);
    return `<div class="color-filter-picker wk-ai-chips" role="group">${chips.join('')}</div>`;
}
function wkAiFormHtml() {
    const a = wkAi.answers, o = wkAi.other;
    const otherInput = (field, id, type, ph, extra = '') => `<input type="${type}" id="${id}" class="wk-ai-other${o[field] ? '' : ' hidden'}" ${extra} value="${wkEsc(o[field] ? a[field] : '')}" placeholder="${wkEsc(ph)}" aria-label="${wkEsc(ph)}">`;
    return `
        <span class="wk-label">${wkEsc(t('workout_ai_freq_label'))}</span>
        ${wkAiChips('per_week', WK_AI_FREQ, v => String(v), { other: true })}
        ${otherInput('per_week', 'wk-ai-freq-other', 'number', t('workout_ai_freq_ph'), 'inputmode="numeric" min="1" max="7"')}
        <span class="wk-label">${wkEsc(t('workout_ai_when_label'))}</span>
        ${wkAiChips('when', WK_AI_WHEN, v => t('workout_ai_when_' + v), { other: true })}
        ${otherInput('when', 'wk-ai-when-other', 'text', t('workout_ai_when_ph'), 'maxlength="60" autocomplete="off"')}
        <span class="wk-label">${wkEsc(t('workout_place_label'))}</span>
        ${wkAiChips('where', WORKOUT_PLACES, v => t('workout_place_' + v), { other: true })}
        ${otherInput('where', 'wk-ai-where-other', 'text', t('workout_place_ph'), 'maxlength="40" autocomplete="off"')}
        <span class="wk-label">${wkEsc(t('workout_ai_level_label'))}</span>
        ${wkAiChips('level', WK_AI_LEVELS, v => t('workout_ai_level_' + v))}
        <span class="wk-label">${wkEsc(t('workout_ai_goal_label'))}</span>
        ${wkAiChips('goal', WK_AI_GOALS, v => t('workout_ai_goal_' + v), { other: true })}
        ${otherInput('goal', 'wk-ai-goal-other', 'text', t('workout_ai_goal_ph'), 'maxlength="80" autocomplete="off"')}
        <textarea id="wk-ai-note" rows="2" maxlength="300" placeholder="${wkEsc(t('workout_ai_note_ph'))}" aria-label="${wkEsc(t('workout_ai_note_ph'))}">${wkEsc(a.note || '')}</textarea>
        <div class="action-buttons-wrap wk-ai-actions">
            <button type="button" class="btn-primary" data-wk-ai-go>${wkEsc(t('workout_ai_go'))}</button>
            <button type="button" class="btn-clear-specific" onclick="closeModal('modal-workout-ai')">${wkEsc(t('close_btn'))}</button>
        </div>`;
}
// התצוגה המקדימה: אותו ציר זמן כמו בכרטיס (כוכב בצבע, שעה, שם · משך, עצימות), בלי לגעת בטבלה
function wkAiWeekHtml(plan) {
    const rows = wkWeekDates().map(date => {
        const dayIdx = wkDayIdxOf(date);
        const dayLabel = wkEsc(t(weekdayShortKeys[dayIdx]));
        const items = plan.workouts.filter(w => (w.days || []).includes(dayIdx)).sort(wkSortByTime);
        if (!items.length) return `<li class="wk-row is-empty"><b class="wk-day">${dayLabel}</b><span class="wk-dot" aria-hidden="true"></span><span class="wk-time"></span><span class="wk-row-main wk-ai-main"></span><span></span></li>`;
        return items.map((w, i) => {
            const rest = wkIsRest(w);
            return `
                <li class="wk-row${rest ? ' is-rest' : ''}"${wkCVar(w)}>
                    <b class="wk-day">${i === 0 ? dayLabel : ''}</b>
                    ${rest ? '<span class="wk-dot" aria-hidden="true"></span>' : `<span class="wk-node" aria-hidden="true">${wkStar(w)}</span>`}
                    <span class="wk-time">${w.time && !rest ? `<bdi dir="ltr">${wkEsc(w.time)}</bdi>` : ''}</span>
                    <span class="wk-row-main wk-ai-main">
                        <span class="wk-row-name">${wkEsc(wkName(w))}${!rest && w.duration_minutes ? ` · <bdi dir="ltr">${w.duration_minutes}′</bdi>` : ''}</span>
                        ${!rest && w.intensity ? `<span class="wk-int-dot wk-int-${w.intensity}" title="${wkEsc(t('workout_int_' + w.intensity))}"></span>` : ''}
                    </span>
                    <span></span>
                </li>`;
        }).join('');
    }).join('');
    return `<ol class="wk-line wk-ai-line" aria-label="${wkEsc(t('workout_ai_title'))}">${rows}</ol>`;
}
function renderWorkoutAi() {
    const box = document.getElementById('workout-ai-body');
    if (!box || !wkAi) return;
    const ready = wkAi.source === 'ready';
    const head = document.getElementById('workout-ai-title');
    if (head) head.textContent = ready ? t('workout_ready_' + wkAi.key) : t('workout_ai_title');
    if (wkAi.step === 'form') {
        box.innerHTML = wkAiFormHtml();
    } else if (wkAi.step === 'loading') {
        box.innerHTML = `<div class="wk-ai-loading" role="status"><div class="chasing-dots-loader" aria-hidden="true"><span></span><span></span><span></span></div><p>${wkEsc(t('workout_ai_working'))}</p></div>`;
    } else {
        const plan = wkAi.plan;
        const choose = wkAi.step === 'choose';
        if (!wkAi.sel) wkAi.sel = new Set(plan.workouts.map((_, i) => i));
        // השבוע מראה רק את מה שנבחר; מתחת - כל אימון בתוכנית עם ✓ לבחירה ו✏️ לעריכה לפני
        const shown = { ...plan, workouts: plan.workouts.filter((_, i) => wkAi.sel.has(i)) };
        box.innerHTML = `
            ${plan.note ? `<p class="wk-ai-note">${wkEsc(plan.note)}</p>` : ''}
            ${wkAiWeekHtml(shown)}
            <span class="wk-label">${wkEsc(t('workout_pv_pick'))}</span>
            ${wkPvListHtml()}
            ${WK_PRO_NOTE()}
            <div class="action-buttons-wrap wk-ai-actions is-stacked">${choose ? `
                <button type="button" class="btn-primary" data-wk-ai-apply="replace">${wkEsc(t('workout_ai_replace'))}</button>
                <button type="button" class="btn-secondary" data-wk-ai-apply="add">${wkEsc(t('workout_ai_add'))}</button>
                <button type="button" class="btn-clear-specific" data-wk-ai-back>${wkEsc(t('cancel_btn'))}</button>` : ready ? `
                <button type="button" class="btn-primary${wkReadyLocked() ? ' wk-ai-premium' : ''}" data-wk-ai-insert>${wkReadyLocked() ? '<span aria-hidden="true">⭐ </span>' : ''}${wkEsc(t('workout_ai_apply'))}</button>
                <button type="button" class="btn-clear-specific" onclick="closeModal('modal-workout-ai')">${wkEsc(t('close_btn'))}</button>` : `
                <button type="button" class="btn-primary" data-wk-ai-insert>${wkEsc(t('workout_ai_apply'))}</button>
                <button type="button" class="btn-secondary" data-wk-ai-again${wkAi.again >= WK_AI_MAX_AGAIN ? ' disabled' : ''}>${wkEsc(t('workout_ai_again'))}</button>
                <button type="button" class="btn-clear-specific" data-wk-ai-edit>${wkEsc(t('workout_ai_edit'))}</button>`}
            </div>`;
    }
    wkBindAi(box);
}
function wkBindAi(box) {
    box.querySelectorAll('[data-wk-ai-field]').forEach(b => b.addEventListener('click', () => {
        wkAiCapture();
        const field = b.dataset.wkAiField, v = b.dataset.v;
        if (v === '__other') {
            wkAi.other[field] = true;
            wkAi.answers[field] = '';
        } else {
            const same = !wkAi.other[field] && String(wkAi.answers[field]) === v;
            wkAi.other[field] = false;
            // מתי / מקום אפשר גם לא לבחור (= גמיש); השאר - תמיד אחת
            wkAi.answers[field] = same && (field === 'when' || field === 'where') ? '' : (field === 'per_week' ? Number(v) : v);
        }
        renderWorkoutAi();
        const map = { per_week: 'wk-ai-freq-other', when: 'wk-ai-when-other', where: 'wk-ai-where-other', goal: 'wk-ai-goal-other' };
        if (v === '__other' && map[field]) { const inp = document.getElementById(map[field]); if (inp) inp.focus(); }
    }));
    const go = box.querySelector('[data-wk-ai-go]');
    if (go) go.addEventListener('click', () => { wkAiCapture(); wkAiBuild(false); });
    const again = box.querySelector('[data-wk-ai-again]');
    if (again) again.addEventListener('click', () => { if (wkAi.again < WK_AI_MAX_AGAIN) wkAiBuild(true); });
    const edit = box.querySelector('[data-wk-ai-edit]');
    if (edit) edit.addEventListener('click', () => { wkAi.step = 'form'; renderWorkoutAi(); });
    const insert = box.querySelector('[data-wk-ai-insert]');
    if (insert) insert.addEventListener('click', () => {
        if (wkAi.source === 'ready' && wkReadyLocked()) { if (typeof openPremiumUpgradeModal === 'function') openPremiumUpgradeModal(); return; }
        if (workoutPlan.length) { wkAi.step = 'choose'; renderWorkoutAi(); } else wkAiApply('replace');
    });
    box.querySelectorAll('[data-wk-ai-apply]').forEach(b => b.addEventListener('click', () => wkAiApply(b.dataset.wkAiApply)));
    const back = box.querySelector('[data-wk-ai-back]');
    if (back) back.addEventListener('click', () => { wkAi.step = 'preview'; renderWorkoutAi(); });
    box.querySelectorAll('[data-wk-pv-toggle]').forEach(b => b.addEventListener('click', () => wkPvToggle(Number(b.dataset.wkPvToggle))));
    box.querySelectorAll('[data-wk-pv-edit]').forEach(b => b.addEventListener('click', () => wkPvEdit(Number(b.dataset.wkPvEdit))));
}
// מה שנשלח: הבועה שנבחרה, או מה שנכתב ב"אחר"
function wkAiPayload() {
    const a = wkAi.answers;
    const perWeek = Math.max(1, Math.min(7, Math.round(Number(a.per_week) || 3)));
    return { per_week: perWeek, when: a.when || '', where: a.where || '', level: a.level, goal: a.goal || 'fitness', note: a.note || '' };
}
// לבקשה של "הצעה אחרת": תקציר קצר של מה שכבר הוצע, כדי שהשבוע הבא יהיה שונה באמת
function wkAiSummary(plan) {
    return plan.workouts.filter(w => !wkIsRest(w)).map(w => `${w.kind === 'custom' ? w.custom_name : w.kind} on ${(w.days || []).map(d => WK_AI_EN_DAYS[d]).join('+')}${Array.isArray(w.exercises) && w.exercises.length ? ` (${w.exercises.map(e => e.name).join(', ')})` : ''}`).join(' · ');
}
// 5 ניסיונות חינם משלה (מאז 2026-12-05: "לכל דבר יהיה 5 ניסיונות"), ואז חלון הפרימיום
function wkAiLimitFree() {
    const limit = typeof WORKOUT_AI_FREE_LIFETIME_LIMIT !== 'undefined' ? WORKOUT_AI_FREE_LIFETIME_LIMIT : 5;
    if (typeof cachedWorkoutAiLifetimeUsed !== 'undefined') cachedWorkoutAiLifetimeUsed = Math.max(cachedWorkoutAiLifetimeUsed, limit);
    showAppToast(t('ai_free_lifetime_limit_toast').replace('{limit}', String(limit)).replace('{feature}', t('workout_ai_title')), 'error');
    if (typeof openPremiumUpgradeModal === 'function') openPremiumUpgradeModal();
}
async function wkAiBuild(again) {
    if (!wkAi || wkAi.step === 'loading') return;
    if (typeof isPremiumUser !== 'undefined' && !isPremiumUser && typeof cachedWorkoutAiLifetimeUsed !== 'undefined'
        && typeof WORKOUT_AI_FREE_LIFETIME_LIMIT !== 'undefined' && cachedWorkoutAiLifetimeUsed >= WORKOUT_AI_FREE_LIFETIME_LIMIT) { wkAiLimitFree(); return; }
    const payload = wkAiPayload();
    try { localStorage.setItem('weekwise_workout_ai_answers', JSON.stringify(wkAi.answers)); } catch {}
    const backTo = wkAi.step;
    wkAi.step = 'loading';
    renderWorkoutAi();
    const out = await wkAiRequest(payload, again ? wkAi.history : []);
    if (!wkAi) return;
    if (!out) { wkAi.step = backTo === 'loading' ? 'form' : backTo; renderWorkoutAi(); return; }
    if (again) wkAi.again++;
    else { wkAi.history = []; wkAi.again = 0; }
    wkAi.plan = { workouts: out.workouts, note: out.note || '' };
    wkAi.sel = null;
    wkAi.history.push(wkAiSummary(wkAi.plan));
    wkAi.step = 'preview';
    renderWorkoutAi();
}
async function wkAiRequest(answers, avoid) {
    const token = await getSupabaseAccessToken();
    if (!token) { showAppToast(t('error_not_connected'), 'error'); return null; }
    try {
        const res = await fetch(`${SUPABASE_URL}/functions/v1/workout-plan-ai`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ lang: currentLang, answers, avoid }),
        });
        const out = await res.json().catch(() => ({}));
        if (out.error === 'limit_reached') {
            if (out.scope === 'free_lifetime') wkAiLimitFree();
            else if (typeof openAiTopupSheet === 'function') openAiTopupSheet();   // 🤖 נגמרו פעולות ה-AI (ai-topup.js)
            else showAppToast(t('routine_ai_limit'), 'error');
            return null;
        }
        if (!res.ok || out.ok !== true || !Array.isArray(out.workouts) || !out.workouts.some(w => w && w.kind !== 'rest')) { showAppToast(t('workout_ai_failed'), 'error'); return null; }
        if (typeof isPremiumUser !== 'undefined' && !isPremiumUser && typeof cachedWorkoutAiLifetimeUsed !== 'undefined') cachedWorkoutAiLifetimeUsed++;
        return out;
    } catch {
        showAppToast(t('workout_ai_failed'), 'error');
        return null;
    }
}
// להכניס לטבלה: במקום הטבלה (כמו תוכנית מוכנה), או בנוסף לה - אז ימי המנוחה של ההצעה רק בימים שעוד ריקים
async function wkAiApply(mode) {
    if (!wkAi || !wkAi.plan || !supabaseClient || !currentUserId) return;
    if (wkAi.source === 'ready' && wkReadyLocked()) { if (typeof openPremiumUpgradeModal === 'function') openPremiumUpgradeModal(); return; }
    // רק האימונים שנבחרו (✓) בתצוגה המקדימה
    const chosen = wkAi.plan.workouts.filter((w, i) => !wkAi.sel || wkAi.sel.has(i));
    if (!chosen.some(w => !wkIsRest(w))) { showAppToast(t('workout_pv_none'), 'error'); return; }
    const replace = mode !== 'add' || !workoutPlan.length;
    if (replace) await wkClearPlan();
    const taken = new Set(replace ? [] : workoutPlan.flatMap(w => wkDays(w)));
    const base = replace ? 0 : workoutPlan.length;
    const rows = chosen.map(w => {
        const days = wkIsRest(w) ? (w.days || []).filter(d => !taken.has(d)) : (w.days || []);
        return days.length ? {
            user_id: currentUserId, kind: w.kind, custom_name: w.kind === 'custom' ? (w.custom_name || null) : null, days,
            time: wkIsRest(w) ? null : (w.time || null), duration_minutes: wkIsRest(w) ? null : (w.duration_minutes || null),
            intensity: wkIsRest(w) ? null : (w.intensity || null), place: wkIsRest(w) ? null : (w.place || null),
            exercises: Array.isArray(w.exercises) && w.exercises.length && wkHasExercises(w) ? w.exercises.map(e => { const c = wkExClean(e); ['kg', 'machine', 'spot'].forEach(k => { if (!c[k]) delete c[k]; }); return c; }) : null,
            notes: wkIsRest(w) ? null : (w.notes || null),
        } : null;
    }).filter(Boolean).map((r, i) => ({ ...r, sort_order: base + i }));
    const { error } = await supabaseClient.from('workout_plan').insert(rows);
    if (error) { showAppToast(t('sport_add_failed'), 'error'); return; }
    workoutPanel = null;
    wkAi = null;
    closeModal('modal-workout-ai');
    showAppToast(t('workout_ready_applied'));
    await loadWorkoutPlan();
    await loadWorkoutStreak();
    renderWorkoutPlan();
    renderMyDayWorkoutChip();
    scheduleWorkoutGcalSync();
}

// ---------- הוספה / עריכה ----------
let workoutDraft = null;
// focusTime: נפתח מנגיעה בשעה - בחירת השעה נפתחת מיד
// dayIdx: באימון חדש - היום שבו הוא נוצר; באימון קיים - היום שממנו נפתח (ואז אפשר לשנות "רק ביום הזה")
function openWorkoutEditor(id, dayIdx, focusTime) {
    const row = id ? workoutPlan.find(w => w.id === id) : null;
    const fromDay = row && dayIdx != null && !Number.isNaN(Number(dayIdx)) && wkDays(row).length > 1 && wkDays(row).includes(Number(dayIdx)) ? Number(dayIdx) : null;
    workoutDraft = row ? {
        id: row.id, kind: row.kind, custom_name: row.custom_name || '', days: new Set(wkDays(row)), time: row.time || null,
        duration: row.duration_minutes || '', intensity: row.intensity || null, place: row.place || null,
        exercises: Array.isArray(row.exercises) ? row.exercises.map(wkExClean) : [],
        notes: row.notes || '', inRoutine: !!row.routine_item_id, reminder: row.reminder_minutes || 0,
        fromDay, scope: 'all', origDays: wkDays(row),
    } : {
        id: null, kind: 'running', custom_name: '', days: new Set(dayIdx != null ? [dayIdx] : [new Date().getDay()]), time: null,
        duration: 30, intensity: null, place: null, exercises: [], notes: '', inRoutine: false, reminder: 0,
    };
    workoutDraft.block = undefined;
    workoutDraft.blockOther = false;
    workoutDraft.exMore = wkExMorePref() || wkExHasMore(workoutDraft.exercises);
    workoutDraft.kindAuto = !row;   // באימון חדש עוד לא נבחר סוג - גם אז רואים את "התבניות שלי" (ר' wkFillHtml)
    // שם מותאם שהוא אחד מסוגי הספורט השמורים - הבועה שלו נבחרת
    renderWorkoutEditor();
    openModal('modal-workout-plan');
    wkLoadBlockNames(row);
    if (focusTime) setTimeout(() => { const b = document.getElementById('wk-time-btn'); if (b && b.getAttribute('aria-expanded') !== 'true') { b.scrollIntoView({ block: 'center' }); b.click(); } }, 160);
}
// 🔗 אימון כחלק מבלוק בשגרה (בקשה מפורשת 2026-12-01): השמות של הבלוקים שכבר יש בשגרה + הבלוק הנוכחי של האימון
let wkBlockNames = [];
async function wkLoadBlockNames(row) {
    if (!supabaseClient || !currentUserId) return;
    const { data } = await supabaseClient.from('routine_items').select('id, block_name').eq('user_id', currentUserId).not('block_name', 'is', null);
    wkBlockNames = [...new Set((data || []).map(r => String(r.block_name || '').trim()).filter(Boolean))];
    const d = workoutDraft;
    if (!d) return;
    if (row && row.routine_item_id && d.block === undefined) {
        const mine = (data || []).find(r => r.id === row.routine_item_id);
        d.block = mine ? String(mine.block_name || '').trim() || null : null;
    }
    const modal = document.getElementById('modal-workout-plan');
    if (modal && modal.classList.contains('open')) { wkCaptureDraft(); renderWorkoutEditor(); }
}
function wkBlockRowHtml(d) {
    const presets = typeof routineBlockPresetNames === 'function' ? routineBlockPresetNames() : [];
    const names = [...new Set(wkBlockNames.concat(presets))];
    const cur = d.block || null;
    const other = d.blockOther || (!!cur && !names.includes(cur));
    const chip = (label, on, attr) => `<button type="button" class="board-hour-chip${on ? ' active' : ''}" aria-pressed="${on}" ${attr}>${wkEsc(label)}</button>`;
    return `<div class="wk-block-row${d.inRoutine ? '' : ' hidden'}">
        <span class="wk-label">${wkEsc(t('routine_block_label'))}</span>
        <div class="daily-board-hours-chips wk-blocks">${chip(t('routine_block_none'), !cur && !other, 'data-wk-block=""')}${names.map(n => chip(n, !other && cur === n, `data-wk-block="${wkEsc(n)}"`)).join('')}${chip(t('nm_other'), other, 'data-wk-block-other')}</div>
        <input type="text" class="wk-block-other${other ? '' : ' hidden'}" id="wk-block-other" maxlength="40" autocomplete="off" value="${wkEsc(other && cur ? cur : '')}" placeholder="${wkEsc(t('routine_block_name_ph'))}" aria-label="${wkEsc(t('routine_block_name_ph'))}">
    </div>`;
}
function wkCustomPlace(p) { return !!p && !WORKOUT_PLACES.includes(p); }
function renderWorkoutEditor() {
    const box = document.getElementById('workout-editor-body');
    const title = document.getElementById('workout-editor-title');
    if (!box || !workoutDraft) return;
    const d = workoutDraft;
    if (title) title.textContent = t(d.id || d.previewIdx != null ? 'workout_edit_title' : 'workout_new_title');
    const rest = d.kind === 'rest';
    // עריכה לפני שהאימון נכנס לטבלה (מהתצוגה המקדימה): בלי תזכורת / שגרה / מחיקה - אלה אחרי שהוא בטבלה
    const pv = d.previewIdx != null;
    const savedTypes = typeof cachedCustomSportTypes !== 'undefined' ? cachedCustomSportTypes : [];
    const isSavedType = name => savedTypes.some(s => s.name === name);
    const customOn = d.kind === 'custom' && !isSavedType(d.custom_name);
    const kindChips = [
        ...WORKOUT_KINDS.map(k => `<button type="button" class="ai-brain-tab${d.kind === k.k ? ' active' : ''}" data-wk-kind="${k.k}" aria-pressed="${d.kind === k.k}">${wkStarSvg(k.color, 'wk-star-inline')}${wkEsc(t('workout_kind_' + k.k))}</button>`),
        ...savedTypes.map(s => `<button type="button" class="ai-brain-tab${d.kind === 'custom' && d.custom_name === s.name ? ' active' : ''}" data-wk-saved="${wkEsc(s.name)}" aria-pressed="${d.kind === 'custom' && d.custom_name === s.name}">${wkStarSvg(wkNameColor(s.name), 'wk-star-inline')}${wkEsc(s.name)}</button>`),
        `<button type="button" class="ai-brain-tab${customOn ? ' active' : ''}" data-wk-kind="custom" aria-pressed="${customOn}">${wkEsc(t('workout_kind_custom'))}</button>`,
        `<button type="button" class="ai-brain-tab wk-kind-rest${rest ? ' active' : ''}" data-wk-kind="rest" aria-pressed="${rest}">${wkEsc(t('workout_kind_rest'))}</button>`,
    ].join('');
    const days = [0, 1, 2, 3, 4, 5, 6].map(i => `<button type="button" class="board-hour-chip${d.days.has(i) ? ' active' : ''}" data-wk-day="${i}" aria-pressed="${d.days.has(i)}" aria-label="${wkEsc(t(dayNameKeys[i]))}">${wkEsc(t(weekdayShortKeys[i]))}</button>`).join('');
    const placeOther = wkCustomPlace(d.place);
    const places = [
        ...WORKOUT_PLACES.map(k => `<button type="button" class="color-filter-option${d.place === k ? ' active' : ''}" data-wk-place="${k}" aria-pressed="${d.place === k}">${wkEsc(t('workout_place_' + k))}</button>`),
        `<button type="button" class="color-filter-option${placeOther || d.place === '' ? ' active' : ''}" data-wk-place="__other" aria-pressed="${placeOther}">${wkEsc(t('workout_place_other'))}</button>`,
    ].join('');
    const intensities = WORKOUT_INTENSITIES.map(k => `<button type="button" class="color-filter-option wk-int-pick wk-int-${k}${d.intensity === k ? ' active' : ''}" data-wk-int="${k}" aria-pressed="${d.intensity === k}">${wkEsc(t('workout_int_' + k))}</button>`).join('');
    const showEx = !rest && wkHasExercises({ kind: d.kind });
    const fillOnly = !showEx && !rest && !pv && d.kindAuto;
    // 📅 אימון שחוזר בכמה ימים ונפתח מיום מסוים (בקשה מפורשת 2026-12-01: "למחוק תרגילים ביום אחד בלי למחוק הכל"):
    // כל הימים / רק ביום הזה. ביום אחד - השמירה מפצלת אותו לאימון נפרד ליום הזה, והמחיקה מורידה רק אותו
    const oneDay = d.id && d.fromDay != null && d.scope === 'day';
    const shortDays = list => list.slice().sort((a, b) => a - b).map(i => t(weekdayShortKeys[i])).join(' ');
    const scope = d.id && d.fromDay != null ? `
        <div class="wk-scope" role="radiogroup" aria-label="${wkEsc(t('workout_scope_aria'))}">
            <button type="button" role="radio" class="wk-scope-btn${oneDay ? '' : ' active'}" data-wk-scope="all" aria-checked="${!oneDay}"><span>${wkEsc(t('workout_scope_all'))}</span><small>${wkEsc(shortDays(d.origDays))}</small></button>
            <button type="button" role="radio" class="wk-scope-btn${oneDay ? ' active' : ''}" data-wk-scope="day" aria-checked="${!!oneDay}"><span>${wkEsc(t('workout_scope_day'))}</span><small>${wkEsc(t(weekdayShortKeys[d.fromDay]))}</small></button>
        </div>` : '';
    box.innerHTML = `${scope}
        <div class="ai-brain-tabs wk-kinds">${kindChips}</div>
        <input type="text" class="wk-custom-name${customOn ? '' : ' hidden'}" id="wk-custom-name" maxlength="40" autocomplete="off" value="${wkEsc(customOn ? d.custom_name : '')}" placeholder="${wkEsc(t('workout_custom_ph'))}">
        ${oneDay ? '' : `<span class="wk-label">${wkEsc(t('workout_days_label'))}</span>
        <div class="daily-board-hours-chips wk-days">${days}</div>`}
        ${rest ? '' : `
        <div class="wk-two nm-rem-row">
            <div class="wk-field"><span class="wk-label">${wkEsc(t('workout_time_label'))}</span>
                <span class="wk-time-row"><button type="button" class="nm-time-btn" id="wk-time-btn" data-time-id="workout" aria-expanded="false" aria-label="${wkEsc(t('workout_time_label'))}" onclick="nmToggleTimePicker(this)"><bdi dir="ltr">${wkEsc(d.time || '--:--')}</bdi></button>${d.time ? `<button type="button" class="wk-time-clear" data-wk-time-clear aria-label="${wkEsc(t('workout_time_clear'))}">${WK_ICONS.x}</button>` : ''}</span>
            </div>
            <div class="wk-field"><span class="wk-label" id="wk-duration-label">${wkEsc(t('workout_duration_label'))}</span>
                <div class="wk-dur" role="group" aria-labelledby="wk-duration-label">
                    <button type="button" class="wk-dur-step" data-wk-dur-step="-5" aria-label="−5 ${wkEsc(t('sport_minutes_unit'))}">${WK_ICONS.minus}</button>
                    <input type="number" inputmode="numeric" min="1" max="600" id="wk-duration" aria-labelledby="wk-duration-label" value="${wkEsc(d.duration)}">
                    <button type="button" class="wk-dur-step" data-wk-dur-step="5" aria-label="+5 ${wkEsc(t('sport_minutes_unit'))}">${WK_ICONS.plus}</button>
                </div>
            </div>
        </div>
        <span class="wk-label">${wkEsc(t('workout_intensity_label'))}</span>
        <div class="color-filter-picker wk-ints">${intensities}</div>
        <span class="wk-label">${wkEsc(t('workout_place_label'))}</span>
        <div class="color-filter-picker wk-places">${places}</div>
        <input type="text" class="wk-place-other${placeOther || d.place === '' ? '' : ' hidden'}" id="wk-place-other" maxlength="40" autocomplete="off" value="${wkEsc(placeOther ? d.place : '')}" placeholder="${wkEsc(t('workout_place_ph'))}">
        ${showEx ? `
        <div class="wk-ex-label-row"><span class="wk-label">${wkEsc(t('workout_exercises_label'))}</span>
            <label class="wk-ex-more"><input type="checkbox" id="wk-ex-more"${d.exMore ? ' checked' : ''}><span>${wkEsc(t('workout_ex_more_toggle'))}</span></label></div>
        <div class="wk-fill" id="wk-fill"></div>
        <div class="wk-ex-edit${d.exMore ? ' is-more' : ''}">${d.exercises.map((e, i) => `
            <div class="wk-ex-item">
            <div class="wk-ex-row" data-i="${i}">
                <input type="text" class="wk-ex-name" maxlength="40" value="${wkEsc(e.name)}" placeholder="${wkEsc(t('workout_ex_name_ph'))}" aria-label="${wkEsc(t('workout_ex_name_ph'))}">
                <input type="number" inputmode="numeric" min="1" max="99" class="wk-ex-sets" value="${wkEsc(e.sets)}" placeholder="${wkEsc(t('workout_ex_sets_ph'))}" aria-label="${wkEsc(t('workout_ex_sets_ph'))}">
                <input type="text" class="wk-ex-reps" maxlength="12" value="${wkEsc(e.reps)}" placeholder="${wkEsc(t('workout_ex_reps_ph'))}" aria-label="${wkEsc(t('workout_ex_reps_ph'))}">
                <button type="button" class="wk-ex-del" data-wk-ex-del="${i}" aria-label="${wkEsc(t('workout_ex_delete'))}">${WK_ICONS.x}</button>
            </div>
            ${d.exMore ? `<div class="wk-ex-row2" data-i="${i}">
                <input type="text" inputmode="decimal" class="wk-ex-kg" maxlength="12" value="${wkEsc(e.kg)}" placeholder="${wkEsc(wkExUnit())}" aria-label="${wkEsc(t('workout_ex_kg_ph'))} (${wkEsc(wkExUnit())})">
                <input type="text" class="wk-ex-machine" maxlength="12" value="${wkEsc(e.machine)}" placeholder="${wkEsc(t('workout_ex_machine_ph'))}" aria-label="${wkEsc(t('workout_ex_machine_ph'))}">
                <input type="text" class="wk-ex-spot" maxlength="40" value="${wkEsc(e.spot)}" placeholder="${wkEsc(t('workout_ex_spot_ph'))}" aria-label="${wkEsc(t('workout_ex_spot_ph'))}">
            </div>` : ''}
            </div>`).join('')}
            <button type="button" class="wk-ex-add" data-wk-ex-add>${wkEsc(t('workout_ex_add'))}</button>
        </div>
        ${WK_PRO_NOTE()}` : fillOnly ? `
        <span class="wk-label">${wkEsc(t('workout_exercises_label'))}</span>
        <div class="wk-fill" id="wk-fill"></div>` : ''}
        ${pv ? '' : `<span class="wk-label">${wkEsc(splitLeadingEmoji(t('workout_reminder_label'), '')[1])}</span>
        <div class="color-filter-picker wk-rems">${wkReminderChipsHtml(d)}</div>
        <input type="number" inputmode="numeric" min="1" max="1440" id="wk-rem-custom" class="wk-rem-custom${wkRemIsCustom(d.reminder) ? '' : ' hidden'}" value="${wkRemIsCustom(d.reminder) && d.reminder !== 'custom' ? wkEsc(d.reminder) : ''}" placeholder="${wkEsc(t('reminder_custom_minutes_placeholder'))}" aria-label="${wkEsc(t('reminder_custom_minutes_placeholder'))}">`}
        <textarea id="wk-notes" rows="2" maxlength="300" placeholder="${wkEsc(t('workout_notes_ph'))}">${wkEsc(d.notes)}</textarea>
        ${pv ? '' : `<label class="settings-toggle-row wk-routine-row"><span>${wkEsc(t('workout_routine_toggle'))}</span><span class="switch"><input type="checkbox" id="wk-in-routine"${d.inRoutine ? ' checked' : ''}><span class="switch-slider"></span></span></label>
        ${wkBlockRowHtml(d)}`}`}
        <div class="action-buttons-wrap wk-editor-actions">
            <button type="button" class="btn-primary" data-wk-save>${wkEsc(t(pv ? 'workout_pv_save' : 'save_generic'))}</button>
            ${d.id ? `<button type="button" class="btn-clear-specific wk-delete" data-wk-delete>✕ ${wkEsc(t(oneDay ? 'workout_delete_day_btn' : 'workout_delete_btn'))}</button>` : ''}
            ${pv ? `<button type="button" class="btn-clear-specific" data-wk-pv-back>${wkEsc(t('cancel_btn'))}</button>` : `<button type="button" class="btn-clear-specific" onclick="closeModal('modal-workout-plan')">${wkEsc(t('close_btn'))}</button>`}
        </div>`;
    if (typeof nmTimePickHandlers !== 'undefined') nmTimePickHandlers.workout = v => {
        workoutDraft.time = v;
        const row = box.querySelector('.wk-time-row');
        if (row && !row.querySelector('[data-wk-time-clear]')) {
            const x = document.createElement('button');
            x.type = 'button';
            x.className = 'wk-time-clear';
            x.dataset.wkTimeClear = '';
            x.setAttribute('aria-label', t('workout_time_clear'));
            x.innerHTML = WK_ICONS.x;
            x.addEventListener('click', () => { wkCaptureDraft(); workoutDraft.time = null; renderWorkoutEditor(); });
            row.appendChild(x);
        }
    };
    wkFillPaint();
    box.querySelectorAll('[data-wk-kind]').forEach(b => b.addEventListener('click', () => {
        wkCaptureDraft();
        d.kind = b.dataset.wkKind;
        d.kindAuto = false;
        if (d.kind === 'custom' && isSavedType(d.custom_name)) d.custom_name = '';
        renderWorkoutEditor();
        if (d.kind === 'custom') { const inp = document.getElementById('wk-custom-name'); if (inp) inp.focus(); }
    }));
    box.querySelectorAll('[data-wk-saved]').forEach(b => b.addEventListener('click', () => { wkCaptureDraft(); d.kind = 'custom'; d.kindAuto = false; d.custom_name = b.dataset.wkSaved; renderWorkoutEditor(); }));
    box.querySelectorAll('[data-wk-day]').forEach(b => b.addEventListener('click', () => {
        wkCaptureDraft();
        const i = Number(b.dataset.wkDay);
        if (d.days.has(i)) d.days.delete(i); else d.days.add(i);
        renderWorkoutEditor();
    }));
    box.querySelectorAll('[data-wk-int]').forEach(b => b.addEventListener('click', () => { wkCaptureDraft(); d.intensity = d.intensity === b.dataset.wkInt ? null : b.dataset.wkInt; renderWorkoutEditor(); }));
    box.querySelectorAll('[data-wk-place]').forEach(b => b.addEventListener('click', () => {
        wkCaptureDraft();
        const p = b.dataset.wkPlace;
        if (p === '__other') d.place = wkCustomPlace(d.place) ? d.place : '';
        else d.place = d.place === p ? null : p;
        renderWorkoutEditor();
        if (p === '__other') { const inp = document.getElementById('wk-place-other'); if (inp) inp.focus(); }
    }));
    box.querySelectorAll('[data-wk-dur-step]').forEach(b => b.addEventListener('click', () => {
        const inp = document.getElementById('wk-duration');
        if (!inp) return;
        const cur = parseInt(inp.value, 10) || 30;
        const next = Math.min(600, Math.max(5, Math.round((cur + Number(b.dataset.wkDurStep)) / 5) * 5));
        inp.value = next;
        d.duration = next;
    }));
    box.querySelectorAll('[data-wk-rem]').forEach(b => b.addEventListener('click', () => {
        wkCaptureDraft();
        d.reminder = b.dataset.wkRem === 'custom' ? (wkRemIsCustom(d.reminder) ? d.reminder : 'custom') : Number(b.dataset.wkRem);
        renderWorkoutEditor();
        if (b.dataset.wkRem === 'custom') { const inp = document.getElementById('wk-rem-custom'); if (inp) inp.focus(); }
    }));
    const clear = box.querySelector('[data-wk-time-clear]');
    if (clear) clear.addEventListener('click', () => { wkCaptureDraft(); d.time = null; renderWorkoutEditor(); });
    box.querySelectorAll('[data-wk-ex-del]').forEach(b => b.addEventListener('click', () => { wkCaptureDraft(); d.exercises.splice(Number(b.dataset.wkExDel), 1); renderWorkoutEditor(); }));
    const exAdd = box.querySelector('[data-wk-ex-add]');
    if (exAdd) exAdd.addEventListener('click', () => {
        wkCaptureDraft();
        d.exercises.push(wkExClean({}));
        renderWorkoutEditor();
        const names = document.querySelectorAll('#workout-editor-body .wk-ex-name');
        if (names.length) names[names.length - 1].focus();
    });
    const exMore = document.getElementById('wk-ex-more');
    if (exMore) exMore.addEventListener('change', () => { wkCaptureDraft(); d.exMore = exMore.checked; wkExMorePref(d.exMore); renderWorkoutEditor(); });
    box.querySelector('[data-wk-save]').addEventListener('click', saveWorkoutDraft);
    const pvBack = box.querySelector('[data-wk-pv-back]');
    if (pvBack) pvBack.addEventListener('click', wkPvBack);
    const inRoutineCb = document.getElementById('wk-in-routine');
    if (inRoutineCb) inRoutineCb.addEventListener('change', () => { wkCaptureDraft(); renderWorkoutEditor(); });
    box.querySelectorAll('[data-wk-block]').forEach(b => b.addEventListener('click', () => { wkCaptureDraft(); d.block = b.dataset.wkBlock || null; d.blockOther = false; renderWorkoutEditor(); }));
    const blockOtherBtn = box.querySelector('[data-wk-block-other]');
    if (blockOtherBtn) blockOtherBtn.addEventListener('click', () => { wkCaptureDraft(); d.blockOther = true; renderWorkoutEditor(); const inp = document.getElementById('wk-block-other'); if (inp) inp.focus(); });
    box.querySelectorAll('[data-wk-scope]').forEach(b => b.addEventListener('click', () => { wkCaptureDraft(); d.scope = b.dataset.wkScope === 'day' ? 'day' : 'all'; renderWorkoutEditor(); }));
    const del = box.querySelector('[data-wk-delete]');
    if (del && oneDay) del.addEventListener('click', () => {
        closeModal('modal-workout-plan');
        const day = d.fromDay;
        showDangerConfirm(t('workout_delete_title'), t('workout_delete_day_confirm').replace('{day}', t(dayNameKeys[day])), () => removeWorkoutDay(d.id, day), t('workout_delete_day_btn'));
    });
    else if (del) del.addEventListener('click', () => {
        closeModal('modal-workout-plan');
        showDangerConfirm(t('workout_delete_title'), t((workoutPlan.find(w => w.id === d.id) || {}).routine_item_id ? 'workout_delete_confirm_routine' : 'workout_delete_confirm'), () => deleteWorkout(d.id));
    });
}
// 📋 התרגילים בלי להקליד (בקשתה 2026-12-14: "שיהיה פה תבניות שמורות כבר... וגם פה שיהיה אפשר לעשות עם AI"): התבניות
// השמורות, סריקה של דף אימון ותרגילים עם AI - בתוך החלון של אימון חדש / עריכה. נגיעה בתבנית מכניסה את התרגילים שלה
// ונגיעה נוספת מוציאה אותם; מה שנכתב ביד נשאר. כל תרגיל זוכר מאיפה נכנס (_src) רק כל עוד החלון פתוח
const WK_FILL_SHOW = 5;
function wkFillSrcs(d) { return new Set(d.exercises.map(e => e._src).filter(Boolean)); }
function wkFillPaint() {
    const box = document.getElementById('wk-fill');
    const d = workoutDraft;
    if (!box || !d) return;
    const tpls = typeof wlTpls !== 'undefined' && wlTpls ? wlTpls : null;
    const on = wkFillSrcs(d);
    // התבניות שבשימוש תמיד בין המוצגות
    const shown = tpls ? [...tpls.filter(tp => on.has('tpl:' + tp.id)), ...tpls.filter(tp => !on.has('tpl:' + tp.id))].slice(0, Math.max(WK_FILL_SHOW, on.size)) : [];
    const order = tpls ? tpls.filter(tp => shown.includes(tp)) : [];
    const spark = typeof SPARK_ICON !== 'undefined' ? SPARK_ICON : '';
    // ↺ אימונים קודמים: מה שנעשה בפועל (עם המשקלים של אותו יום); כל שם פעם אחת - האחרון
    const recent = typeof wlHist !== 'undefined' && wlHist && typeof wlRecentWorkouts === 'function' ? wlRecentWorkouts(4) : [];
    box.innerHTML = `${order.length ? `<span class="wk-fill-label">${wkEsc(t('wk_fill_tpl'))}</span>
        <div class="wk-fill-row">${order.map(tp => `<button type="button" class="wk-fill-chip${on.has('tpl:' + tp.id) ? ' is-on' : ''}" data-fill-tpl="${wkEsc(tp.id)}" aria-pressed="${on.has('tpl:' + tp.id)}">${wkEsc(tp.name)}</button>`).join('')}${tpls.length > order.length ? `<button type="button" class="wk-fill-chip is-more" data-fill="all">${wkEsc(t('wl_pick_all'))} (${tpls.length})</button>` : ''}</div>` : ''}
        ${recent.length ? `<span class="wk-fill-label">${wkEsc(t('wk_fill_last'))}</span>
        <div class="wk-fill-row">${recent.map(r => `<button type="button" class="wk-fill-chip is-last${on.has('sess:' + r.id) ? ' is-on' : ''}" data-fill-last="${wkEsc(r.id)}" aria-pressed="${on.has('sess:' + r.id)}">${wkEsc(wlSessName(r))} <small><bdi>${wkEsc(formatSportDayLabel(r.session_date))}</bdi></small></button>`).join('')}</div>` : ''}
        <div class="wk-fill-row is-tools">
            ${typeof WL_SCAN_ON !== 'undefined' && WL_SCAN_ON ? `<button type="button" class="wk-fill-tool" data-fill="scan">${WL_CAM_SVG}<span>${wkEsc(t('wl_scan_btn'))}</span></button>` : ''}
            <button type="button" class="wk-fill-tool${d.fillAi ? ' is-on' : ''}" data-fill="ai" aria-expanded="${!!d.fillAi}">${spark}<span>${wkEsc(t('wk_fill_ai'))}</span></button>
        </div>
        ${d.fillAi ? `<div class="wk-fill-ai">
            <textarea id="wk-fill-ai-text" rows="2" maxlength="160" enterkeyhint="go" placeholder="${wkEsc(t('wk_fill_ai_ph'))}" aria-label="${wkEsc(t('wk_fill_ai_ph'))}"${d.fillBusy ? ' disabled' : ''}>${wkEsc(d.fillAiText || '')}</textarea>
            <button type="button" class="btn-primary" data-fill="ai-go"${d.fillBusy ? ' disabled' : ''}>${wkEsc(t(d.fillBusy ? 'nm_swap_ai_busy' : 'wk_fill_ai_go'))}</button>
        </div>` : ''}`;
    box.onclick = e => {
        const c = e.target.closest('[data-fill-tpl]');
        if (c) { const tp = (tpls || []).find(x => String(x.id) === c.dataset.fillTpl); if (tp) wkFillTemplate(tp); return; }
        const l = e.target.closest('[data-fill-last]');
        if (l) { const r = (wlHist || []).find(x => String(x.id) === l.dataset.fillLast); if (r) wkFillToggle('sess:' + r.id, wlSessName(r), r.sets, 'strength'); return; }
        const b = e.target.closest('[data-fill]');
        if (!b) return;
        const a = b.dataset.fill;
        if (a === 'all') wlOpenTemplates(wkFillTemplate);
        else if (a === 'scan') wlScanPick(w => wkFillAdd(wlPlanExercises(w.exercises), `scan:${Date.now()}`, w.name, 'strength'));
        else if (a === 'ai') { d.fillAi = !d.fillAi; wkFillPaint(); if (d.fillAi) document.getElementById('wk-fill-ai-text')?.focus(); }
        else if (a === 'ai-go') wkFillAiGo();
    };
    const inp = document.getElementById('wk-fill-ai-text');
    if (inp) {
        inp.oninput = () => { d.fillAiText = inp.value; };
        inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); wkFillAiGo(); } };
    }
    // התבניות נטענות פעם אחת, ורק השורה הזו מתעדכנת (בלי לצייר מחדש את מה שכבר נכתב בחלון)
    if (!tpls && typeof wlLoadTpls === 'function') wlLoadTpls().then(list => { if (list && list.length && workoutDraft === d) wkFillPaint(); }).catch(() => {});
    if (typeof wlHist !== 'undefined' && !wlHist && typeof wlLoadHist === 'function') wlLoadHist().then(list => { if (list && list.length && workoutDraft === d) wkFillPaint(); }).catch(() => {});
    if (typeof wlScanGateLoad === 'function') wlScanGateLoad();
}
// תבנית: מכניסה את התרגילים שלה, ואם היא כבר בפנים - מוציאה אותם
function wkFillTemplate(tp) { wkFillToggle('tpl:' + tp.id, tp.name, tp.exercises, tp.kind); }
// תבנית או אימון קודם: נגיעה מכניסה את התרגילים, ונגיעה נוספת מוציאה אותם
function wkFillToggle(src, name, exercises, kind) {
    const d = workoutDraft;
    if (!d || typeof wlPlanExercises !== 'function') return;
    if (!wkFillSrcs(d).has(src)) { wkFillAdd(wlPlanExercises(exercises), src, name, kind); return; }
    wkCaptureDraft();
    d.exercises = d.exercises.filter(e => e._src !== src);
    wkFillNote(d, name, false);
    renderWorkoutEditor();
}
function wkFillAdd(list, src, name, kind) {
    const d = workoutDraft;
    if (!d || !list.length) return;
    wkCaptureDraft();
    if (!wkHasExercises({ kind: d.kind })) d.kind = kind && wkHasExercises({ kind }) ? kind : 'strength';
    d.kindAuto = false;
    d.exercises = d.exercises.filter(e => e.name || e.sets || e.reps).concat(list.map(e => ({ ...wkExClean(e), _src: src })));
    if (wkExHasMore(d.exercises)) d.exMore = true;
    wkFillNote(d, name, true);
    renderWorkoutEditor();
}
// השם של התבנית / הדף נכנס להערות (אחרת לא רואים איזה אימון זה) - רק כשלא נכתב שם משהו אחר
function wkFillNote(d, name, add) {
    const nm = String(name || '').trim();
    const cur = String(d.notes || '').trim();
    if (!nm || (cur && cur !== (d.fillNames || []).join(' + '))) return;
    d.fillNames = (d.fillNames || []).filter(x => x !== nm).concat(add ? [nm] : []);
    d.notes = d.fillNames.join(' + ').slice(0, 300);
}
// 🤖 תרגילים עם AI: אותה פונקציה של "תוכנית עם AI", לאימון אחד עם רשימת תרגילים (נספר באותו מונה)
async function wkFillAiGo() {
    const d = workoutDraft;
    if (!d || d.fillBusy) return;
    const inp = document.getElementById('wk-fill-ai-text');
    const text = String(inp ? inp.value : d.fillAiText || '').replace(/\s+/g, ' ').trim();
    if (!text) { if (inp) inp.focus(); return; }
    if (typeof isPremiumUser !== 'undefined' && !isPremiumUser && typeof cachedWorkoutAiLifetimeUsed !== 'undefined'
        && typeof WORKOUT_AI_FREE_LIFETIME_LIMIT !== 'undefined' && cachedWorkoutAiLifetimeUsed >= WORKOUT_AI_FREE_LIFETIME_LIMIT) { wkAiLimitFree(); return; }
    wkCaptureDraft();
    d.fillAiText = text;
    d.fillBusy = true;
    wkFillPaint();
    const saved = wkAiSavedAnswers();
    const kind = wkHasExercises({ kind: d.kind }) ? d.kind : 'strength';
    const minutes = parseInt(d.duration, 10) || 30;
    const out = await wkAiRequest({
        per_week: 1, when: '', where: d.place || saved.where || '', level: saved.level || 'beginner',
        goal: `one ${kind} workout with a list of exercises`,
        note: `The one workout is of kind ${kind}, about ${minutes} minutes, with its list of exercises. What to train: ${text}`.slice(0, 300),
    }, []);
    d.fillBusy = false;
    if (workoutDraft !== d) return;
    const w = out && out.workouts.find(x => Array.isArray(x.exercises) && x.exercises.length);
    if (!w) { if (out) showAppToast(t('workout_ai_failed'), 'error'); wkFillPaint(); return; }
    d.fillAi = false;
    d.fillAiText = '';
    wkFillAdd(w.exercises, `ai:${Date.now()}`, '', w.kind);
    if (out.note) showAppToast(out.note);
}
// מה שהוקלד נשמר בטיוטה לפני כל ציור מחדש של החלון
function wkCaptureDraft() {
    const d = workoutDraft;
    if (!d) return;
    const val = id => { const el = document.getElementById(id); return el ? el.value : null; };
    const custom = val('wk-custom-name');
    if (custom !== null && d.kind === 'custom' && !document.getElementById('wk-custom-name').classList.contains('hidden')) d.custom_name = custom.trim();
    const dur = val('wk-duration');
    if (dur !== null) d.duration = dur;
    const po = document.getElementById('wk-place-other');
    if (po && !po.classList.contains('hidden')) d.place = po.value.trim();
    const notes = val('wk-notes');
    if (notes !== null) d.notes = notes;
    const remCustom = document.getElementById('wk-rem-custom');
    if (remCustom && !remCustom.classList.contains('hidden')) { const v = parseInt(remCustom.value, 10); d.reminder = v > 0 ? v : 'custom'; }
    const inRoutine = document.getElementById('wk-in-routine');
    if (inRoutine) d.inRoutine = inRoutine.checked;
    const blockOther = document.getElementById('wk-block-other');
    if (blockOther && !blockOther.classList.contains('hidden')) d.block = blockOther.value.trim().slice(0, 40) || null;
    const rows = document.querySelectorAll('#workout-editor-body .wk-ex-row');
    if (rows.length) d.exercises = [...rows].map((r, i) => {
        const e = { ...wkExClean(d.exercises[i]), name: r.querySelector('.wk-ex-name').value.trim(), sets: r.querySelector('.wk-ex-sets').value, reps: r.querySelector('.wk-ex-reps').value.trim() };
        if (d.exercises[i] && d.exercises[i]._src) e._src = d.exercises[i]._src;
        const r2 = r.parentElement && r.parentElement.querySelector('.wk-ex-row2');
        if (r2) { e.kg = r2.querySelector('.wk-ex-kg').value.trim(); e.machine = r2.querySelector('.wk-ex-machine').value.trim(); e.spot = r2.querySelector('.wk-ex-spot').value.trim(); }
        return e;
    });
}
async function saveWorkoutDraft() {
    wkCaptureDraft();
    const d = workoutDraft;
    if (!d || !supabaseClient || !currentUserId) return;
    if (!d.days.size) { showAppToast(t('workout_missing_days'), 'error'); return; }
    if (d.kind === 'custom' && !d.custom_name) { showAppToast(t('workout_missing_name'), 'error'); const inp = document.getElementById('wk-custom-name'); if (inp) inp.focus(); return; }
    const rest = d.kind === 'rest';
    const duration = parseInt(d.duration, 10);
    if (!rest && !(duration > 0)) { showAppToast(t('workout_missing_duration'), 'error'); const inp = document.getElementById('wk-duration'); if (inp) inp.focus(); return; }
    // עריכה מהתצוגה המקדימה של תוכנית מוכנה / AI: חוזר לתצוגה, עדיין לא בטבלה
    if (d.previewIdx != null) {
        const w = wkAi && wkAi.plan && wkAi.plan.workouts[d.previewIdx];
        if (w) Object.assign(w, {
            kind: d.kind, custom_name: d.kind === 'custom' ? d.custom_name : null, days: [...d.days].sort((a, b) => a - b),
            time: rest ? null : (d.time || null), duration_minutes: rest ? null : duration, intensity: rest ? null : (d.intensity || null),
            place: rest ? null : (d.place || null), notes: rest ? null : (d.notes.trim() || null),
            exercises: !rest && wkHasExercises({ kind: d.kind }) ? d.exercises.filter(e => e.name).map(e => ({ ...wkExClean(e), sets: parseInt(e.sets, 10) || '' })) : null,
        });
        if (wkAi && wkAi.sel) wkAi.sel.add(d.previewIdx);
        wkPvBack();
        return;
    }
    const reminderMinutes = rest ? 0 : (Number(d.reminder) > 0 ? Math.min(1440, Math.round(Number(d.reminder))) : 0);
    if (reminderMinutes && !d.time) { showAppToast(t('workout_reminder_need_time'), 'error'); const tb = document.getElementById('wk-time-btn'); if (tb) tb.focus(); return; }
    const exercises = !rest && wkHasExercises({ kind: d.kind })
        ? d.exercises.filter(e => e.name).map(wkExSave)
        : [];
    const row = {
        user_id: currentUserId, kind: d.kind, custom_name: d.kind === 'custom' ? d.custom_name : null,
        days: [...d.days].sort((a, b) => a - b), time: rest ? null : (d.time || null),
        duration_minutes: rest ? null : duration, intensity: rest ? null : (d.intensity || null),
        place: rest ? null : (d.place || null), exercises: exercises.length ? exercises : null,
        notes: rest ? null : (d.notes.trim() || null), updated_at: new Date().toISOString(),
        reminder_minutes: reminderMinutes,
    };
    Object.assign(row, wkReminderTexts(row));
    if (d.id && d.scope === 'day' && d.fromDay != null) { await wkSaveOneDay(d, row); return; }
    let error;
    let savedId = d.id;
    if (d.id) ({ error } = await supabaseClient.from('workout_plan').update(row).eq('id', d.id).eq('user_id', currentUserId));
    else {
        const res = await supabaseClient.from('workout_plan').insert({ ...row, sort_order: workoutPlan.length }).select().single();
        error = res.error;
        if (res.data) savedId = res.data.id;
    }
    if (error) { showAppToast(t('sport_add_failed'), 'error'); return; }
    closeModal('modal-workout-plan');
    // גם בשגרה שלי - הפריט נוצר / מתעדכן / נמחק לפי המתג
    const wantRoutine = !rest && d.inRoutine;
    const prevRoutineId = d.id ? (workoutPlan.find(w => w.id === d.id) || {}).routine_item_id || null : null;
    if (wantRoutine || prevRoutineId) await syncWorkoutToRoutine({ ...row, id: savedId, routine_item_id: prevRoutineId, block_name: d.block }, wantRoutine);
    workoutDraft = null;
    await loadWorkoutPlan();
    await loadWorkoutStreak();
    renderWorkoutPlan();
    renderMyDayWorkoutChip();
    scheduleWorkoutGcalSync();
}
// 📅 "רק ביום הזה": היום יוצא מהאימון המקורי (שאר הימים נשארים כמו שהם) ונכנס כאימון נפרד עם השינויים.
// ✓ של השבוע ביום הזה, והטיימר אם הוא רץ עליו היום, עוברים לאימון החדש; בשגרה - כל אחד בפריט משלו
function wkDateOfDay(dayIdx) { return wkWeekDates().find(ds => wkDayIdxOf(ds) === dayIdx) || null; }
async function wkMoveDayHistory(oldId, newId, dayIdx) {
    const date = wkDateOfDay(dayIdx);
    if (!date) return;
    await supabaseClient.from('sport_sessions').update({ source_workout_id: newId }).eq('user_id', currentUserId).eq('source_workout_id', oldId).eq('session_date', date);
    const tm = workoutTimer();
    if (tm && tm.id === oldId && date === getLocalDateString()) saveWorkoutTimer({ ...tm, id: newId });
}
async function wkSaveOneDay(d, row) {
    const orig = workoutPlan.find(w => w.id === d.id);
    if (!orig) return;
    const restDays = wkDays(orig).filter(x => x !== d.fromDay);
    const res = await supabaseClient.from('workout_plan').insert({ ...row, days: [d.fromDay], sort_order: orig.sort_order != null ? orig.sort_order : workoutPlan.length }).select().single();
    if (res.error || !res.data) { showAppToast(t('sport_add_failed'), 'error'); return; }
    const { error } = await supabaseClient.from('workout_plan').update({ days: restDays, updated_at: new Date().toISOString() }).eq('id', orig.id).eq('user_id', currentUserId);
    if (error) {
        await supabaseClient.from('workout_plan').delete().eq('id', res.data.id).eq('user_id', currentUserId);
        showAppToast(t('sport_add_failed'), 'error');
        return;
    }
    await wkMoveDayHistory(orig.id, res.data.id, d.fromDay);
    closeModal('modal-workout-plan');
    if (orig.routine_item_id) await syncWorkoutToRoutine({ ...orig, days: restDays }, true);
    if (row.kind !== 'rest' && d.inRoutine) await syncWorkoutToRoutine({ ...res.data, routine_item_id: null, block_name: d.block }, true);
    workoutDraft = null;
    await loadWorkoutPlan();
    await loadWorkoutWeek();
    await loadWorkoutStreak();
    renderWorkoutPlan();
    renderMyDayWorkoutChip();
    scheduleWorkoutGcalSync();
    showAppToast(t('workout_day_saved'));
}
async function removeWorkoutDay(id, dayIdx) {
    if (!supabaseClient || !currentUserId) return;
    const w = workoutPlan.find(x => x.id === id);
    if (!w) return;
    const restDays = wkDays(w).filter(x => x !== dayIdx);
    if (!restDays.length) { await deleteWorkout(id); return; }
    const { error } = await supabaseClient.from('workout_plan').update({ days: restDays, updated_at: new Date().toISOString() }).eq('id', id).eq('user_id', currentUserId);
    if (error) { showAppToast(t('sport_add_failed'), 'error'); return; }
    w.days = restDays;
    if (w.routine_item_id) await syncWorkoutToRoutine(w, true);
    await loadWorkoutPlan();
    renderWorkoutPlan();
    renderMyDayWorkoutChip();
    scheduleWorkoutGcalSync();
    showAppToast(t('workout_day_removed'));
}
async function deleteWorkout(id) {
    if (!supabaseClient || !currentUserId) return;
    const w = workoutPlan.find(x => x.id === id);
    if (w && w.routine_item_id) await supabaseClient.from('routine_items').delete().eq('id', w.routine_item_id).eq('user_id', currentUserId);
    if (w && w.google_event_id && workoutGcalOn()) await syncWorkoutsToGoogle([id]);
    await supabaseClient.from('workout_plan').delete().eq('id', id).eq('user_id', currentUserId);
    const tm = workoutTimer();
    if (tm && tm.id === id) saveWorkoutTimer(null);
    await loadWorkoutPlan();
    await loadWorkoutStreak();
    renderWorkoutPlan();
    renderMyDayWorkoutChip();
    if (w && w.routine_item_id) wkAfterRoutineChange();
}

// ---------- "היום שלי": צ'יפ קטן ליד המים עם האימון של היום (ה2). נגיעה - פרטים, ▶ ו-✓ ----------
let workoutHomeLoadedAt = 0;
async function refreshMyDayWorkoutChip() {
    if (!supabaseClient || !currentUserId) return;
    const weekStart = currentWeekStart();
    // פעם אחת לכמה דקות מספיק - כל שינוי באימונים מרענן בעצמו
    if (!workoutPlanLoaded || workoutWeekLoadedFor !== weekStart || Date.now() - workoutHomeLoadedAt > 5 * 60 * 1000) {
        workoutHomeLoadedAt = Date.now();
        await Promise.all([loadWorkoutPlan(), loadWorkoutWeek()]);
    }
    renderMyDayWorkoutChip();
}
function wkTodayMain() {
    const today = getLocalDateString();
    const workouts = wkOnDay(new Date().getDay()).filter(w => !wkIsRest(w));
    const live = wkLiveTimer();
    const tm = live ? live.tm : null;
    const timed = live ? live.row : null;
    return { workouts, main: timed || workouts.find(w => !wkIsDone(w.id, today)) || workouts[workouts.length - 1] || null, timed, today };
}
// 🗓️ הטבלה השבועית ב"מבט ליומן" מציגה גם את האימונים עם הכוכבים (2026-12-07) - מתרעננת אחרי כל שינוי באימונים
let wkWeeklyTableT = null;
function wkRefreshWeeklyTableSoon() {
    clearTimeout(wkWeeklyTableT);
    wkWeeklyTableT = setTimeout(() => { if (typeof renderWeeklyTable === 'function') renderWeeklyTable(); }, 250);
}
function renderMyDayWorkoutChip() {
    wkRefreshWeeklyTableSoon();
    const chip = document.getElementById('myday-workout-chip');
    if (!chip) return;
    const { workouts, main, timed, today } = wkTodayMain();
    if (!main) { chip.classList.add('hidden'); chip.innerHTML = ''; return; }
    const allDone = workouts.every(w => wkIsDone(w.id, today));
    chip.classList.remove('hidden');
    chip.classList.toggle('is-done', allDone && !timed);
    chip.classList.toggle('is-timing', !!timed);
    if (timed) {
        const tm = workoutTimer();
        chip.innerHTML = `<span class="wk-live-dot" aria-hidden="true"></span><span class="myday-workout-time" data-wk-timer><bdi dir="ltr">${wkFormatElapsed(workoutTimerElapsed(tm))}</bdi></span>`;
        wkTickTimer();
    } else {
        // כמה אימונים ביום - צ'יפ אחד קטן: הבא בתור ו"+1" (לפי בקשה מפורשת, 2026-10-20: שלא יתנגש עם הכותרת)
        const more = workouts.filter(w => !wkIsDone(w.id, today) && w !== main).length;
        chip.innerHTML = `${wkStar(main)}${allDone ? `<span class="myday-workout-time">${WK_ICONS.check}</span>` : (main.time ? `<span class="myday-workout-time"><bdi dir="ltr">${wkEsc(main.time)}</bdi></span>` : '')}${!allDone && more ? `<span class="myday-workout-more"><bdi dir="ltr">+${more}</bdi></span>` : ''}`;
    }
    chip.setAttribute('aria-label', `${t('myday_workout_aria')}: ${wkName(main)}${main.time ? ' ' + main.time : ''}${allDone ? ' ✓' : ''}`);
}
function openWorkoutTodaySheet() {
    renderWorkoutTodaySheet();
    openModal('modal-workout-today');
}
function renderWorkoutTodaySheet() {
    const box = document.getElementById('workout-today-body');
    if (!box) return;
    box.innerHTML = `${wkTodayHtml()}
        <button type="button" class="btn-secondary wk-open-table" data-wk-open-table>${wkEsc(t('workout_open_table'))}</button>`;
    wkBindCard(box);
    box.querySelector('[data-wk-open-table]').addEventListener('click', () => {
        closeModal('modal-workout-today');
        if (typeof navigateFromMenu === 'function') navigateFromMenu('sport-section');
    });
    wkTickTimer();
}
// פריט שגרה שהיה אימון נמחק מהשגרה: האימון נשאר בטבלה, רק בלי הקישור (גם ה-FK במסד מאפס אותו)
async function wkRoutineItemDeleted(itemId) {
    const w = workoutForRoutineItem(itemId);
    if (!w || !supabaseClient || !currentUserId) return;
    w.routine_item_id = null;
    await supabaseClient.from('workout_plan').update({ routine_item_id: null }).eq('id', w.id).eq('user_id', currentUserId);
    renderWorkoutPlan();
    renderMyDayWorkoutChip();
}

// ---------- שיתוף כתמונה זכוכיתית (ת15: "כן שיהיה זכוכיתי יפה") ו-PDF להדפסה (ת16) ----------
// השבוע לפי ימים: מה מתוכנן בכל יום ומה כבר נעשה
function wkWeekRows() {
    return wkWeekDates().map(date => {
        const dayIdx = wkDayIdxOf(date);
        return { date, dayIdx, items: wkOnDay(dayIdx).map(w => ({ w, done: !wkIsRest(w) && wkIsDone(w.id, date) })) };
    });
}
function wkItemLine(w) {
    if (wkIsRest(w)) return wkName(w);
    return [wkName(w), w.time || '', w.duration_minutes ? `${w.duration_minutes}′` : ''].filter(Boolean).join(' · ');
}
function wkGoalLine() {
    return `${workoutWeekProgress()}/${workoutGoalValue()} ${t(workoutGoal.kind === 'minutes' ? 'workout_week_minutes' : 'workout_week_count')}`;
}
function wkShareText() {
    const lines = [`${WK_TEXT_ICON} ${shareBold(t('workout_plan_title'))} · ${formatWeekRangeLabel(currentWeekStart())}`, ''];
    wkWeekRows().forEach(r => {
        if (!r.items.length) return;
        lines.push(`${t(weekdayShortKeys[r.dayIdx])} · ${r.items.map(it => wkItemLine(it.w) + (it.done ? ' ✓' : '')).join(' | ')}`);
    });
    lines.push('', wkGoalLine());
    lines.push('', t(['sport_share_closing_1', 'sport_share_closing_2', 'sport_share_closing_3'][Math.floor(Math.random() * 3)]));
    return lines.join('\n');
}
// צבע CSS (משתנה של הערכה) → [r, g, b]
function wkRgb(color, fallback) {
    const el = document.createElement('span');
    el.style.color = color;
    el.style.display = 'none';
    document.body.appendChild(el);
    const v = getComputedStyle(el).color;
    el.remove();
    let m = v.match(/rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/);
    if (m) return [+m[1], +m[2], +m[3]];
    m = v.match(/color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/);
    if (m) return [m[1] * 255, m[2] * 255, m[3] * 255].map(Math.round);
    return fallback;
}
function wkRgba(c, a) { return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`; }
function wkRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}
// כוכב (אותו ציור כמו באפליקציה) בקנבס, במרכז (cx, cy) ובגודל size
function wkCanvasStar(ctx, cx, cy, size, color) {
    if (typeof Path2D === 'undefined') return;
    ctx.save();
    ctx.translate(cx - size / 2, cy - size / 2);
    ctx.scale(size / 24, size / 24);
    const p = new Path2D(WK_STAR_D);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.fill(p);
    ctx.stroke(p);
    ctx.restore();
}
// כוכב כפול/משולש בקנבס (אותו ציור כמו wkMultiStarSvg), במרכז (cx, cy) - כל כוכב בגודל size קצת קטן יותר שהכול ייכנס
function wkCanvasMultiStar(ctx, cx, cy, size, color, n) {
    const cols = wkMultiColors(color, n);
    const k = cols.length - 1;
    const s = size * 0.96;
    const dx = WK_MULTI_DX * s / 24, dy = WK_MULTI_DY * s / 24;
    const x0 = cx - (s + dx * k) / 2 + s / 2, y0 = cy - (s + dy * k) / 2 + s / 2;
    cols.forEach((c, i) => wkCanvasStar(ctx, x0 + dx * (k - i), y0 + dy * i, s, c));
}
function wkFitText(ctx, text, max) {
    if (ctx.measureText(text).width <= max) return text;
    let s = text;
    while (s.length > 1 && ctx.measureText(s + '…').width > max) s = s.slice(0, -1);
    return s + '…';
}
// הרקע המשותף לתמונות השיתוף של האימונים (השבוע והסיכום החודשי): בסיס כהה (או בהיר), כתמי אור בצבעי הערכה ונצנצים
function wkPaintShareBg(ctx, W, H) {
    const css = getComputedStyle(document.documentElement);
    const pink = wkRgb(css.getPropertyValue('--accent-pink').trim() || '#f9a8d4', [249, 168, 212]);
    const purple = wkRgb(css.getPropertyValue('--accent-purple').trim() || '#c4b5fd', [196, 181, 253]);
    const light = document.documentElement.classList.contains('light-mode');
    ctx.fillStyle = light ? '#f7f2ff' : '#1a1030';
    ctx.fillRect(0, 0, W, H);
    [[0.12, 0.08, pink, 0.55], [0.92, 0.3, purple, 0.5], [0.3, 0.95, purple, 0.42], [0.85, 0.88, pink, 0.35]].forEach(([fx, fy, c, a]) => {
        const g = ctx.createRadialGradient(W * fx, H * fy, 0, W * fx, H * fy, W * 0.7);
        g.addColorStop(0, wkRgba(c, a));
        g.addColorStop(1, wkRgba(c, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
    });
    for (let i = 0; i < 70; i++) {
        const x = (((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1 * W;
        const y = (((Math.sin(i * 78.233) * 12345.678) % 1) + 1) % 1 * H;
        ctx.fillStyle = light ? wkRgba(purple, 0.35) : `rgba(255, 255, 255, ${0.25 + (i % 5) * 0.1})`;
        ctx.beginPath();
        ctx.arc(x, y, 1.2 + (i % 3) * 0.8, 0, Math.PI * 2);
        ctx.fill();
    }
    return {
        pink, purple, light,
        ink: light ? '#241830' : '#ffffff',
        sub: light ? 'rgba(36, 24, 48, 0.62)' : 'rgba(255, 255, 255, 0.72)',
        glass: light ? 'rgba(255, 255, 255, 0.62)' : 'rgba(255, 255, 255, 0.11)',
        glassEdge: light ? 'rgba(255, 255, 255, 0.9)' : 'rgba(255, 255, 255, 0.24)',
        font: getComputedStyle(document.body).fontFamily || 'sans-serif',
        rtl: document.documentElement.dir === 'rtl',
    };
}
async function wkRenderWeekImage() {
    try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 800))]); } catch {}
    const W = 1080, H = 1350, PAD = 64;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const css = getComputedStyle(document.documentElement);
    const pink = wkRgb(css.getPropertyValue('--accent-pink').trim() || '#f9a8d4', [249, 168, 212]);
    const purple = wkRgb(css.getPropertyValue('--accent-purple').trim() || '#c4b5fd', [196, 181, 253]);
    const light = document.documentElement.classList.contains('light-mode');
    const ink = light ? '#241830' : '#ffffff';
    const sub = light ? 'rgba(36, 24, 48, 0.62)' : 'rgba(255, 255, 255, 0.72)';
    const font = getComputedStyle(document.body).fontFamily || 'sans-serif';
    const rtl = document.documentElement.dir === 'rtl';
    // רקע: בסיס כהה (או בהיר), כתמי אור בצבעי הערכה ונצנצים קטנים
    ctx.fillStyle = light ? '#f7f2ff' : '#1a1030';
    ctx.fillRect(0, 0, W, H);
    [[0.12, 0.08, pink, 0.55], [0.92, 0.3, purple, 0.5], [0.3, 0.95, purple, 0.42], [0.85, 0.88, pink, 0.35]].forEach(([fx, fy, c, a]) => {
        const g = ctx.createRadialGradient(W * fx, H * fy, 0, W * fx, H * fy, W * 0.7);
        g.addColorStop(0, wkRgba(c, a));
        g.addColorStop(1, wkRgba(c, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
    });
    for (let i = 0; i < 70; i++) {
        const x = (((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1 * W;
        const y = (((Math.sin(i * 78.233) * 12345.678) % 1) + 1) % 1 * H;
        ctx.fillStyle = light ? wkRgba(purple, 0.35) : `rgba(255, 255, 255, ${0.25 + (i % 5) * 0.1})`;
        ctx.beginPath();
        ctx.arc(x, y, 1.2 + (i % 3) * 0.8, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.direction = rtl ? 'rtl' : 'ltr';
    ctx.textBaseline = 'middle';
    const startX = rtl ? W - PAD : PAD;
    // כותרת
    ctx.textAlign = 'start';
    ctx.fillStyle = ink;
    ctx.font = `800 64px ${font}`;
    ctx.fillText(wkFitText(ctx, t('workout_plan_title'), W - PAD * 2 - 260), startX, 110);
    ctx.fillStyle = sub;
    ctx.font = `600 34px ${font}`;
    ctx.fillText(formatWeekRangeLabel(currentWeekStart()), startX, 172);
    // המטרה השבועית - גלולה בצד השני
    const goalTxt = `${workoutWeekProgress()}/${workoutGoalValue()}`;
    ctx.font = `800 36px ${font}`;
    const gw = ctx.measureText(goalTxt).width + 48 + 40;
    const gx = rtl ? PAD : W - PAD - gw;
    wkRoundRect(ctx, gx, 112, gw, 64, 32);
    ctx.fillStyle = light ? 'rgba(255, 255, 255, 0.7)' : 'rgba(255, 255, 255, 0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // הכוכב קודם, אחריו המספר (בכיוון הקריאה)
    const goalStarX = rtl ? gx + gw - 24 - 15 : gx + 24 + 15;
    wkCanvasStar(ctx, goalStarX, 144, 32, '#fbbf24');
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.fillText(goalTxt, rtl ? gx + (gw - 40) / 2 : gx + 40 + (gw - 40) / 2, 145);
    // שבעה כרטיסי זכוכית - יום בכל אחד
    const today = getLocalDateString();
    const top = 230, rowH = 132, gap = 12;
    wkWeekRows().forEach((r, i) => {
        const y = top + i * (rowH + gap);
        wkRoundRect(ctx, PAD, y, W - PAD * 2, rowH, 30);
        ctx.fillStyle = light ? 'rgba(255, 255, 255, 0.62)' : 'rgba(255, 255, 255, 0.11)';
        ctx.fill();
        ctx.lineWidth = r.date === today ? 4 : 2;
        ctx.strokeStyle = r.date === today ? 'rgba(251, 191, 36, 0.95)' : (light ? 'rgba(255, 255, 255, 0.9)' : 'rgba(255, 255, 255, 0.24)');
        ctx.stroke();
        // היום בשבוע
        ctx.textAlign = 'center';
        ctx.fillStyle = ink;
        ctx.font = `800 40px ${font}`;
        const dayCx = rtl ? W - PAD - 64 : PAD + 64;
        ctx.fillText(t(weekdayShortKeys[r.dayIdx]), dayCx, y + rowH / 2);
        // האימונים של היום (עד שניים, ואחר כך "+N")
        ctx.textAlign = 'start';
        const textStart = rtl ? W - PAD - 128 : PAD + 128;
        const maxW = W - PAD * 2 - 128 - 90;
        if (!r.items.length) {
            ctx.fillStyle = sub;
            ctx.font = `600 32px ${font}`;
            ctx.fillText('—', textStart, y + rowH / 2);
        }
        const shown = r.items.slice(0, 2);
        shown.forEach((it, k) => {
            const ly = shown.length === 1 ? y + rowH / 2 : y + 42 + k * 48;
            const color = wkColor(it.w);
            // כוכב בצבע של האימון בתחילת השורה (ליום מנוחה - בלי); אותו סוג כמה פעמים באותו יום - כוכב כפול
            const same = color ? wkSameKindCount(r.date, color) : 0;
            const firstOfKind = r.items.find(x => wkColor(x.w) === color) === it;
            if (color && same >= 2 && firstOfKind) wkCanvasMultiStar(ctx, rtl ? textStart - 16 : textStart + 16, ly, 32, color, same);
            else if (color) wkCanvasStar(ctx, rtl ? textStart - 16 : textStart + 16, ly, 32, color);
            const tx = color ? (rtl ? textStart - 44 : textStart + 44) : textStart;
            ctx.fillStyle = wkIsRest(it.w) ? sub : ink;
            ctx.font = `${wkIsRest(it.w) ? 600 : 700} 34px ${font}`;
            let line = wkItemLine(it.w);
            if (k === 1 && r.items.length > 2) line += `  +${r.items.length - 2}`;
            ctx.fillText(wkFitText(ctx, line, maxW - (color ? 44 : 0)), tx, ly);
        });
        // ✓ על מה שנעשה
        if (r.items.some(it => it.done)) {
            const cx = rtl ? PAD + 52 : W - PAD - 52;
            ctx.beginPath();
            ctx.arc(cx, y + rowH / 2, 26, 0, Math.PI * 2);
            ctx.fillStyle = wkRgba(pink, 0.95);
            ctx.fill();
            const cy = y + rowH / 2;
            ctx.beginPath();
            ctx.moveTo(cx - 11, cy + 1);
            ctx.lineTo(cx - 3.5, cy + 8.5);
            ctx.lineTo(cx + 12, cy - 8);
            ctx.strokeStyle = '#1b1030';
            ctx.lineWidth = 5.5;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke();
        }
    });
    // קישור עדין לאפליקציה
    ctx.textAlign = 'center';
    ctx.fillStyle = sub;
    ctx.font = `600 30px ${font}`;
    ctx.fillText(SHARE_APP_HOST, W / 2, H - 48);
    // JPEG ולא PNG: הנצנצים והמעברים שוקלים ב-PNG פי כמה, ובוואטסאפ זה נראה אותו דבר
    return new Promise(res => canvas.toBlob(b => res(b), 'image/jpeg', 0.92));
}
async function shareWorkoutWeek() {
    const more = document.getElementById('workout-more-row');
    if (more) more.classList.add('hidden');
    const blob = await wkRenderWeekImage();
    openSharePicker(wkShareText(), { imageBlob: blob, imageName: 'my-workouts.jpg', subject: t('workout_plan_title') });
}
// דף נקי של השבוע (עם ריבוע לסימון ליד כל אימון) בחלון חדש, ודיאלוג ההדפסה של הדפדפן - "שמירה כ-PDF" היא אחת האפשרויות
function wkPlanReportHtml() {
    return wkWeekRows().map(r => {
        const items = r.items.length ? r.items.map(it => {
            const w = it.w;
            const meta = [w.time, w.duration_minutes ? `${w.duration_minutes} ${t('sport_minutes_unit')}` : '', w.intensity ? t('workout_int_' + w.intensity) : '', w.place ? wkPlaceLabel(w.place) : ''].filter(Boolean).join(' · ');
            const ex = Array.isArray(w.exercises) && wkHasExercises(w) ? w.exercises.filter(e => e && e.name).map(e => `<span class="ex">☐ ${wkEsc(e.name)}${wkExSR(e) ? ` ${wkExSRHtml(e)}` : ''}${wkExWhere(e) ? ` · ${wkEsc(wkExWhere(e))}` : ''}</span>`).join('') : '';
            return `<div class="item${wkIsRest(w) ? ' rest' : ''}"><span class="box">${wkIsRest(w) ? '' : (it.done ? '✓' : '☐')}</span><div><b>${wkStar(w, 'star')}${wkEsc(wkName(w))}</b>${meta ? `<span class="meta">${wkEsc(meta)}</span>` : ''}${ex ? `<div class="exs">${ex}</div>` : ''}${w.notes && !wkIsRest(w) ? `<div class="note">${wkEsc(w.notes)}</div>` : ''}</div></div>`;
        }).join('') : '<div class="item empty">—</div>';
        return `<section class="day"><h3>${wkEsc(t(dayNameKeys[r.dayIdx]))}</h3>${items}</section>`;
    }).join('');
}
function printWorkoutWeek() {
    const more = document.getElementById('workout-more-row');
    if (more) more.classList.add('hidden');
    const win = window.open('', '_blank');
    if (!win) { showAppToast(t('settings_export_data_failed'), 'error'); return; }
    const rtl = document.documentElement.dir === 'rtl';
    win.document.write(`<!DOCTYPE html><html dir="${rtl ? 'rtl' : 'ltr'}" lang="${currentLang}"><head><meta charset="utf-8"><title>NOT10.ai - ${wkEsc(t('workout_plan_title'))}</title>
<style>
    body { font-family: 'Segoe UI', Arial, Tahoma, sans-serif; margin: 0; padding: 28px; color: #2b2438; background: #fff; }
    header { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; border-bottom: 2px solid #efe3fb; padding-bottom: 10px; margin-bottom: 16px; }
    h1 { margin: 0; font-size: 1.6rem; color: #7c3aed; }
    .range { color: #8a8399; font-size: 0.95rem; }
    .goal { color: #6b6478; font-weight: 700; font-size: 0.9rem; }
    .week { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
    .day { border: 1px solid #eadff5; border-radius: 14px; padding: 10px 12px; break-inside: avoid; background: linear-gradient(135deg, #fdf8ff, #fff); }
    h3 { margin: 0 0 6px; font-size: 1rem; color: #4c3b63; }
    .item { display: flex; gap: 8px; align-items: flex-start; padding: 5px 0; border-top: 1px solid #eee5f7; font-size: 0.92rem; }
    .item:first-of-type { border-top: none; }
    .item.rest, .item.empty { color: #9a93a8; }
    .box { flex: none; width: 1.2em; text-align: center; font-weight: 800; color: #7c3aed; }
    .meta { display: block; color: #8a8399; font-size: 0.82rem; }
    .exs { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-top: 3px; font-size: 0.82rem; color: #4c3b63; }
    .note { margin-top: 3px; font-size: 0.8rem; color: #8a8399; font-style: italic; }
    footer { margin-top: 18px; text-align: center; color: #b0a8bd; font-size: 0.8rem; }
    .star { width: 1em; height: 1em; vertical-align: -0.12em; margin-inline-end: 5px; }
    .star .wk-star-shape { fill: var(--wk-c); stroke: color-mix(in srgb, var(--wk-c) 72%, #000); stroke-width: 1.2; stroke-linejoin: round; }
    .star .wk-star-shine { fill: #fff; opacity: 0.5; }
    @media print { body { padding: 12px; } }
</style></head><body>
<header><div><h1>${wkEsc(t('workout_plan_title'))}</h1><div class="range">${wkEsc(formatWeekRangeLabel(currentWeekStart()))}</div></div><div class="goal">${wkEsc(wkGoalLine())}</div></header>
<div class="week">${wkPlanReportHtml()}</div>
<footer>NOT10.ai · ${wkEsc(SHARE_APP_HOST)}</footer>
</body></html>`);
    win.document.close();
    setTimeout(() => { try { win.focus(); win.print(); } catch (err) {} }, 400);
}

// ---------- הסיכום החודשי במסך האימונים: שיתוף כתמונה (גם שמירה שלה) ו-PDF להדפסה - במקום הייצוא לטבלת CSV שהיה
// (לפי בקשה מפורשת, 2026-11-25: "שבשום מקום באפליקציה לא יהיה CSV, תמיד משהו כתמונה או PDF") ----------
async function wkSportMonthData() {
    const monthKey = sportSummaryMonthKey || currentMonthKey();
    const { firstStr, lastStr } = sportMonthRange(monthKey);
    if (burnWeightKg == null) await refreshBurnWeight();
    const { data } = await supabaseClient.from('sport_sessions').select('*')
        .eq('user_id', currentUserId).gte('session_date', firstStr).lte('session_date', lastStr)
        .order('session_date', { ascending: true }).order('created_at', { ascending: true });
    const rows = data || [];
    let minutes = 0, km = 0, kcal = 0;
    const kinds = new Map();
    rows.forEach(r => {
        minutes += r.duration_minutes || 0;
        km += Number(r.distance_km) || 0;
        kcal += sportSessionKcal(r);
        // כמה פעמים מכל סוג, בצבע הכוכב שלו
        const name = splitLeadingEmoji(sportTypeLabel(r), '')[1] || sportTypeLabel(r);
        const k = kinds.get(name) || { name, color: wkSessionColor(r), count: 0 };
        k.count++;
        kinds.set(name, k);
    });
    const line = id => { const el = document.getElementById(id); return el ? el.textContent.trim() : ''; };
    return {
        monthKey, rows, minutes, km, kcal,
        kinds: [...kinds.values()].sort((a, b) => b.count - a.count),
        notes: [line('sport-training-days-label'), line('sport-best-run-label')].filter(Boolean),
    };
}
function wkSportMonthStats(d) {
    return [
        [t('sport_total_sessions'), d.rows.length.toLocaleString()],
        [t('sport_total_minutes'), d.minutes.toLocaleString()],
        [t('sport_total_km'), d.km.toLocaleString(undefined, { maximumFractionDigits: 1 })],
        [t('sport_total_kcal'), `~${Math.round(d.kcal).toLocaleString()}`],
    ];
}
async function wkRenderMonthImage(d) {
    try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 800))]); } catch {}
    const W = 1080, H = 1350, PAD = 64;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const s = wkPaintShareBg(ctx, W, H);
    const { ink, sub, font, rtl } = s;
    ctx.direction = rtl ? 'rtl' : 'ltr';
    ctx.textBaseline = 'middle';
    const startX = rtl ? W - PAD : PAD;
    // כותרת + החודש
    ctx.textAlign = 'start';
    ctx.fillStyle = ink;
    ctx.font = `800 64px ${font}`;
    ctx.fillText(wkFitText(ctx, t('sport_summary_title'), W - PAD * 2), startX, 110);
    ctx.fillStyle = sub;
    ctx.font = `600 34px ${font}`;
    ctx.fillText(formatMonthLabel(d.monthKey), startX, 172);
    // ארבעה כרטיסי זכוכית: אימונים / דקות / ק"מ / שריפה
    const tileTop = 236, tileH = 196, gap = 20, tileW = (W - PAD * 2 - gap) / 2;
    wkSportMonthStats(d).forEach(([label, value], i) => {
        const col = i % 2, row = Math.floor(i / 2);
        const x = rtl ? W - PAD - tileW - col * (tileW + gap) : PAD + col * (tileW + gap);
        const y = tileTop + row * (tileH + gap);
        wkRoundRect(ctx, x, y, tileW, tileH, 30);
        ctx.fillStyle = s.glass;
        ctx.fill();
        ctx.strokeStyle = s.glassEdge;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = ink;
        ctx.font = `800 80px ${font}`;
        // מספרים תמיד משמאל לימין - שה-~ של השריפה יישאר לפני המספר גם בעברית ובערבית
        ctx.direction = 'ltr';
        ctx.fillText(wkFitText(ctx, value, tileW - 40), x + tileW / 2, y + 82);
        ctx.direction = rtl ? 'rtl' : 'ltr';
        ctx.fillStyle = sub;
        ctx.font = `600 32px ${font}`;
        ctx.fillText(wkFitText(ctx, label, tileW - 40), x + tileW / 2, y + 150);
    });
    // הסוגים: כוכב בצבע של כל סוג, השם וכמה פעמים - מהנפוץ לנדיר
    let y = tileTop + tileH * 2 + gap + 40;
    const footY = H - 48;
    const noteH = d.notes.length * 52;
    const kindH = 92, kindGap = 12;
    const maxKinds = Math.max(1, Math.floor((footY - 60 - noteH - y + kindGap) / (kindH + kindGap)));
    const kinds = d.kinds.length > maxKinds ? d.kinds.slice(0, maxKinds - 1) : d.kinds;
    const rest = d.kinds.length - kinds.length;
    kinds.forEach(k => {
        wkRoundRect(ctx, PAD, y, W - PAD * 2, kindH, 26);
        ctx.fillStyle = s.glass;
        ctx.fill();
        ctx.strokeStyle = s.glassEdge;
        ctx.lineWidth = 2;
        ctx.stroke();
        const cy = y + kindH / 2;
        wkCanvasStar(ctx, rtl ? W - PAD - 52 : PAD + 52, cy, 40, k.color || '#fbbf24');
        ctx.textAlign = 'start';
        ctx.fillStyle = ink;
        ctx.font = `700 36px ${font}`;
        ctx.fillText(wkFitText(ctx, k.name, W - PAD * 2 - 230), rtl ? W - PAD - 96 : PAD + 96, cy);
        ctx.font = `800 38px ${font}`;
        ctx.direction = 'ltr';
        ctx.textAlign = rtl ? 'left' : 'right';
        ctx.fillText(`× ${k.count}`, rtl ? PAD + 32 : W - PAD - 32, cy);
        ctx.direction = rtl ? 'rtl' : 'ltr';
        y += kindH + kindGap;
    });
    if (rest > 0) {
        ctx.textAlign = 'center';
        ctx.fillStyle = sub;
        ctx.font = `700 32px ${font}`;
        ctx.fillText(`+${rest}`, W / 2, y + 20);
        y += 52;
    }
    // ימים חזקים / הכי הרבה רצתי
    ctx.textAlign = 'center';
    ctx.fillStyle = sub;
    ctx.font = `600 30px ${font}`;
    d.notes.forEach(n => { y += 10; ctx.fillText(wkFitText(ctx, n, W - PAD * 2), W / 2, y + 16); y += 42; });
    // קישור עדין לאפליקציה
    ctx.font = `600 30px ${font}`;
    ctx.fillText(SHARE_APP_HOST, W / 2, footY);
    return new Promise(res => canvas.toBlob(b => res(b), 'image/jpeg', 0.92));
}
function wkSportMonthText(d) {
    const lines = [`${WK_TEXT_ICON} ${shareBold(t('sport_summary_title'))} · ${formatMonthLabel(d.monthKey)}`, ''];
    wkSportMonthStats(d).forEach(([label, value]) => lines.push(`${label}: ${value}`));
    if (d.kinds.length) lines.push('', d.kinds.map(k => `${k.name} × ${k.count}`).join(' | '));
    if (d.notes.length) lines.push('', ...d.notes);
    lines.push('', t(['sport_share_closing_1', 'sport_share_closing_2', 'sport_share_closing_3'][Math.floor(Math.random() * 3)]));
    return lines.join('\n');
}
async function shareSportMonth() {
    if (!supabaseClient || !currentUserId) return;
    const d = await wkSportMonthData();
    if (!d.rows.length) { showAppToast(t('sport_history_empty'), 'error'); return; }
    const blob = await wkRenderMonthImage(d);
    openSharePicker(wkSportMonthText(d), { imageBlob: blob, imageName: `my-workouts-${d.monthKey}.jpg`, subject: `${t('sport_summary_title')} · ${formatMonthLabel(d.monthKey)}` });
}
// דף נקי של החודש (המספרים, הסוגים וכל האימונים) בחלון חדש, ודיאלוג ההדפסה - "שמירה כ-PDF" היא אחת האפשרויות
async function printSportMonth() {
    if (!supabaseClient || !currentUserId) return;
    // החלון נפתח מיד (לפני הטעינה) - אחרת דפדפנים חוסמים אותו כחלון קופץ
    const win = window.open('', '_blank');
    if (!win) { showAppToast(t('settings_export_data_failed'), 'error'); return; }
    const d = await wkSportMonthData();
    if (!d.rows.length) { win.close(); showAppToast(t('sport_history_empty'), 'error'); return; }
    const rtl = document.documentElement.dir === 'rtl';
    const stats = wkSportMonthStats(d).map(([label, value]) => `<div class="stat"><b>${wkEsc(value)}</b><span>${wkEsc(label)}</span></div>`).join('');
    const kinds = d.kinds.map(k => `<span class="kind">${wkStarSvg(k.color || '#fbbf24', 'star')}${wkEsc(k.name)} <b>× ${k.count}</b></span>`).join('');
    const rows = d.rows.map(r => {
        const motKey = r.motivation ? `sport_motivation_${r.motivation}` : '';
        const notes = [motKey ? (t(motKey) === motKey ? r.motivation : t(motKey)) : '', r.notes || ''].filter(Boolean).join(' · ');
        return `<tr><td>${wkEsc(formatSportDayLabel(r.session_date))}</td><td>${wkStarSvg(wkSessionColor(r), 'star')}${wkEsc(splitLeadingEmoji(sportTypeLabel(r), '')[1] || sportTypeLabel(r))}</td><td>${r.duration_minutes || ''}</td><td>${r.distance_km ? Number(r.distance_km).toLocaleString() : ''}</td><td>~${Math.round(sportSessionKcal(r)).toLocaleString()}</td><td class="notes">${wkEsc(notes)}</td></tr>`;
    }).join('');
    win.document.write(`<!DOCTYPE html><html dir="${rtl ? 'rtl' : 'ltr'}" lang="${currentLang}"><head><meta charset="utf-8"><title>NOT10.ai - ${wkEsc(t('sport_summary_title'))} - ${wkEsc(formatMonthLabel(d.monthKey))}</title>
<style>
    body { font-family: 'Segoe UI', Arial, Tahoma, sans-serif; margin: 0; padding: 28px; color: #2b2438; background: #fff; }
    header { border-bottom: 2px solid #efe3fb; padding-bottom: 10px; margin-bottom: 16px; }
    h1 { margin: 0; font-size: 1.6rem; color: #7c3aed; }
    .range { color: #8a8399; font-size: 0.95rem; }
    .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
    .stat { border: 1px solid #eadff5; border-radius: 14px; padding: 10px; text-align: center; background: linear-gradient(135deg, #fdf8ff, #fff); }
    .stat b { display: block; font-size: 1.5rem; color: #4c3b63; }
    .stat span { color: #8a8399; font-size: 0.85rem; }
    .kinds { display: flex; flex-wrap: wrap; gap: 6px 14px; margin-bottom: 10px; font-size: 0.92rem; }
    .kind { display: inline-flex; align-items: center; gap: 2px; }
    .notes-lines { color: #6b6478; font-size: 0.88rem; margin: 0 0 14px; }
    .notes-lines div { margin: 2px 0; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; }
    th { text-align: start; color: #7c3aed; font-weight: 700; border-bottom: 2px solid #efe3fb; padding: 6px 4px; }
    td { border-bottom: 1px solid #eee5f7; padding: 6px 4px; vertical-align: top; }
    td.notes { color: #8a8399; }
    tr { break-inside: avoid; }
    footer { margin-top: 18px; text-align: center; color: #b0a8bd; font-size: 0.8rem; }
    .star { width: 1em; height: 1em; vertical-align: -0.12em; margin-inline-end: 5px; }
    .star .wk-star-shape { fill: var(--wk-c); stroke: color-mix(in srgb, var(--wk-c) 72%, #000); stroke-width: 1.2; stroke-linejoin: round; }
    .star .wk-star-shine { fill: #fff; opacity: 0.5; }
    @media print { body { padding: 12px; } }
</style></head><body>
<header><h1>${wkEsc(t('sport_summary_title'))}</h1><div class="range">${wkEsc(formatMonthLabel(d.monthKey))}</div></header>
<div class="stats">${stats}</div>
${kinds ? `<div class="kinds">${kinds}</div>` : ''}
${d.notes.length ? `<div class="notes-lines">${d.notes.map(n => `<div>${wkEsc(n)}</div>`).join('')}</div>` : ''}
<table><thead><tr><th>${wkEsc(t('sport_csv_date'))}</th><th>${wkEsc(t('sport_csv_type'))}</th><th>${wkEsc(t('sport_csv_duration'))}</th><th>${wkEsc(t('sport_csv_distance'))}</th><th>${wkEsc(t('sport_total_kcal'))}</th><th>${wkEsc(t('sport_csv_notes'))}</th></tr></thead><tbody>${rows}</tbody></table>
<footer>NOT10.ai · ${wkEsc(SHARE_APP_HOST)}</footer>
</body></html>`);
    win.document.close();
    setTimeout(() => { try { win.focus(); win.print(); } catch (err) {} }, 400);
}
// בדוח הנתונים (הגדרות ← דוח), בחלק של הספורט: גם טבלת האימונים
async function wkReportSection() {
    if (!workoutPlanLoaded) await loadWorkoutPlan();
    if (!workoutPlan.length) return '';
    if (!workoutWeekLoadedFor) await loadWorkoutWeek();
    const rows = wkWeekRows().filter(r => r.items.length).map(r => `<div class="entry"><span class="entry-main">${wkEsc(t(dayNameKeys[r.dayIdx]))}</span><span class="entry-value">${wkEsc(r.items.map(it => wkItemLine(it.w)).join(' | '))}</span></div>`).join('');
    return `<h3 class="wk-report-title">${wkEsc(t('workout_plan_title'))}</h3>${rows}`;
}

// ---------- תזכורת לפני אימון (ת2: "10 או 30 דקות לפני, באותו צלצול של התזכורות") ----------
// אותה מערכת בדיוק כמו שאר התזכורות - פעם אחת, במקום אחד (reminder_deliveries, source_type 'workout'): באפליקציה
// אם היא פתוחה מול העיניים, אחרת send-due-reminders שולח לטלפון. הכותרת והטקסט נשמרים בשורה בשפת המשתמש/ת, כי השרת
// לא מכיר את התרגומים
const WORKOUT_REMINDER_PRESETS = [0, 10, 30, 60];
function wkRemIsCustom(v) { return v === 'custom' || (Number(v) > 0 && !WORKOUT_REMINDER_PRESETS.includes(Number(v))); }
function wkReminderChipsHtml(d) {
    const custom = wkRemIsCustom(d.reminder);
    const label = m => splitLeadingEmoji(t(m === 0 ? 'reminder_none' : m === 10 ? 'reminder_10min' : m === 30 ? 'workout_reminder_30min' : 'reminder_1hour'), '')[1];
    return [
        ...WORKOUT_REMINDER_PRESETS.map(m => { const on = !custom && Number(d.reminder || 0) === m; return `<button type="button" class="color-filter-option${on ? ' active' : ''}" data-wk-rem="${m}" aria-pressed="${on}">${wkEsc(label(m))}</button>`; }),
        `<button type="button" class="color-filter-option${custom ? ' active' : ''}" data-wk-rem="custom" aria-pressed="${custom}">${wkEsc(splitLeadingEmoji(t('reminder_custom'), '')[1])}</button>`,
    ].join('');
}
function wkReminderTexts(w) {
    if (wkIsRest(w)) return { reminder_title: null, reminder_text: null };
    // "בשעה 20:30 · אורך האימון: 50 דק׳" - קודם היה רק "20:30 · 50 דק׳", ובתזכורת שעה לפני זה נקרא כמו "עוד 50 דקות"
    // (בקשתה 2026-12-13: "היה רשום עוד 50 דק האימון וזה היה כבר פחות")
    const parts = [w.time ? t('wk_rem_at').replace('{t}', w.time) : '', w.duration_minutes ? t('wk_rem_len').replace('{d}', `${w.duration_minutes} ${t('sport_minutes_unit')}`) : '', w.place ? wkPlaceLabel(w.place) : ''].filter(Boolean);
    return { reminder_title: `${WK_TEXT_ICON} ${wkName(w)}`, reminder_text: parts.join(' · ') || null };
}
// בשפה אחרת (או אחרי שינוי באימון שלא דרך החלון) - הכותרת והטקסט של התזכורת מתעדכנים בשקט
function wkRefreshReminderTexts() {
    if (!supabaseClient || !currentUserId) return;
    workoutPlan.filter(w => Number(w.reminder_minutes) > 0 && !wkIsRest(w)).forEach(w => {
        const next = wkReminderTexts(w);
        if (w.reminder_title === next.reminder_title && (w.reminder_text || null) === next.reminder_text) return;
        Object.assign(w, next);
        supabaseClient.from('workout_plan').update(next).eq('id', w.id).eq('user_id', currentUserId).then(() => {});
    });
}

// ---------- Google Calendar (ת14: "כמובן!") ----------
// מתג אחד ב-⋯: כל אימון עם שעה הופך לאירוע חוזר שבועי ביומן המחובר (google-calendar-workouts). האפליקציה היא היחידה
// שמזכירה (בגוגל בלי תזכורות), והמשיכה מגוגל מדלגת על האירועים האלה - כך שאימון לא חוזר לאפליקציה כאירוע ביומן.
// כל שינוי באימון (שמירה, גרירה, מחיקה, תוכנית מוכנה, מהשגרה) מתעדכן ביומן; כיבוי - מוחק רק את האימונים מהיומן
function workoutGcalOn() { try { return localStorage.getItem('weekwise_workout_gcal') === 'true'; } catch { return false; } }
function setWorkoutGcalLocal(on) { try { localStorage.setItem('weekwise_workout_gcal', on ? 'true' : 'false'); } catch {} }
function wkGcalEvents(excludeIds = []) {
    return workoutPlan.filter(w => !wkIsRest(w) && w.time && wkDays(w).length && !excludeIds.includes(w.id)).map(w => {
        const lines = [
            [w.duration_minutes ? `${w.duration_minutes} ${t('sport_minutes_unit')}` : '', w.intensity ? t('workout_int_' + w.intensity) : '', w.place ? wkPlaceLabel(w.place) : ''].filter(Boolean).join(' · '),
            ...(Array.isArray(w.exercises) && wkHasExercises(w) ? w.exercises.filter(e => e && e.name).map(e => `• ${[e.name + (wkExSR(e) ? ' ' + wkExSR(e) : ''), wkExWhere(e)].filter(Boolean).join(' · ')}`) : []),
            w.notes || '',
            `— ${t('workout_plan_title')} · NOT10.ai`,
        ].filter(Boolean);
        return { id: w.id, summary: `${WK_TEXT_ICON} ${wkName(w)}`, description: lines.join('\n') };
    });
}
async function callWorkoutGcal(action, excludeIds = []) {
    const token = await getSupabaseAccessToken();
    if (!token) return { ok: false, error: 'no_session' };
    try {
        const res = await fetch(`${SUPABASE_URL}/functions/v1/google-calendar-workouts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ action, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', events: action === 'sync' ? wkGcalEvents(excludeIds) : [] }),
        });
        const out = await res.json().catch(() => ({}));
        return res.ok ? out : { ok: false, error: out.error || 'server_error' };
    } catch {
        return { ok: false, error: 'network' };
    }
}
async function syncWorkoutsToGoogle(excludeIds = []) {
    if (!workoutGcalOn()) return null;
    const out = await callWorkoutGcal('sync', excludeIds);
    if (out && out.error === 'not_connected') showAppToast(t('workout_gcal_not_connected'), 'error');
    else if (!out || out.ok !== true) showAppToast(t('workout_gcal_error'), 'error');
    return out;
}
let wkGcalTimer = null;
function scheduleWorkoutGcalSync() {
    if (!workoutGcalOn()) return;
    clearTimeout(wkGcalTimer);
    wkGcalTimer = setTimeout(() => { wkGcalTimer = null; loadWorkoutPlan().then(() => syncWorkoutsToGoogle()); }, 1200);
}
async function toggleWorkoutGcal() {
    const more = document.getElementById('workout-more-row');
    if (more) more.classList.add('hidden');
    const turningOn = !workoutGcalOn();
    if (turningOn) {
        setWorkoutGcalLocal(true);
        const out = await callWorkoutGcal('sync');
        if (!out || !out.ok) {
            setWorkoutGcalLocal(false);
            showAppToast(t(out && out.error === 'not_connected' ? 'workout_gcal_not_connected' : 'workout_gcal_error'), 'error');
            renderWorkoutGcalBtn();
            return;
        }
        showAppToast(t('workout_gcal_on_toast'));
    } else {
        setWorkoutGcalLocal(false);
        const out = await callWorkoutGcal('off');
        showAppToast(t(out && out.ok ? 'workout_gcal_off_toast' : 'workout_gcal_error'), out && out.ok ? undefined : 'error');
    }
    renderWorkoutGcalBtn();
    if (supabaseClient && currentUserId) await supabaseClient.from('user_premium').upsert({ user_id: currentUserId, username: currentUsername, workout_gcal: workoutGcalOn() }, { onConflict: 'user_id' });
    await loadWorkoutPlan();
}
function renderWorkoutGcalBtn() {
    const btn = document.getElementById('btn-workout-gcal');
    if (!btn) return;
    const on = workoutGcalOn();
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-pressed', String(on));
    btn.innerHTML = `<span>${wkEsc(t('workout_gcal_btn'))}</span>${on ? WK_ICONS.check : ''}`;
}

// הכוכבים בבועות של "רישום אימון" וברישום המהיר - כשהדף מוכן (התווית בשפה היא span נפרד, כך שהחלפת שפה לא מוחקת אותם)
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => wkFillSportStars());
else wkFillSportStars();
