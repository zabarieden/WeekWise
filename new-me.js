// ===== New Me: תוכנית תפריט 1,300 / 1,500 קלוריות (רכישה חד-פעמית, נפרדת מפרימיום) =====
// הכול נבנה דינמית בתוך #new-me-root (index.html) לפי מצב:
//   לא נרכש → כרטיס מכירה | נרכש בלי פרופיל → שאלון (הצהרה רפואית חובה) | אחרת → המסך הראשי.
// המסך הראשי = "היום": טבעת קלוריות + יום X במסע, התפריט של היום ישירות (בלי לחיצה נוספת),
// שתייה, צ'ק-אין ערב (מ-19:30) ואריחים לכל השאר (מסע, קניות, הישגים, מדידות, תמונות...).
// ✓ על ארוחה נרשם ב-new_me_checkins וגם משוכפל ל-calorie_tracker (source='new_me'), כך
// שמעקב הארוחות היומי, ההצצה להיום והסטטיסטיקות מתעדכנים לבד. אם במשבצת כבר היה
// רישום חופשי - מצרפים אליו (בלי לדרוס), וביטול ה-✓ מסיר רק את החלק של New Me.
// פריט בתפריט מזוהה במפתח הטקסט שלו (p1300_meal2_B = תוכנית_ארוחה_אפשרות) - כך החלפה יכולה
// להביא כל אפשרות מכל התפריט. נתוני התפריט, המרכיבים והטקסטים לפי שפה - new-me-data.js.

const NEW_ME_DISCLAIMER_VERSION = '2026-09-29';
// קובצי ה-PDF נוצרים מהטקסט המתוקן שבאפליקציה (לא מהקבצים המקוריים, שבהם היו טעויות
// תרגום) - שפה בלי קובץ מקבלת אנגלית (ר' new-me-pdf-url)
function nmPdfEnabled() { return !nmIsCustomGoal(); }
// 🎯 קלוריות אחרות (בקשתה 2026-12-02): מספר משלך במקום 1,300 / 1,500. plan נשאר 1300 / 1500 - האפשרויות של התוכנית
// הקרובה (מתחת ל-1,400 של 1,300, ומעל של 1,500) - ו-kcal_goal הוא המספר שהיום מסתכם אליו (nmBalance). בלי PDF: הוא
// בנוי רק לשתי התוכניות
const NM_GOAL_MIN = 1200, NM_GOAL_MAX = 4000;
function nmBasePlan(n) { return Number(n) < 1400 ? 1300 : 1500; }
function nmGoalOk(n) { n = Number(n); return Number.isFinite(n) && n >= NM_GOAL_MIN && n <= NM_GOAL_MAX; }
// 🌱 תוכנית 2,400 למי שרוצה לעלות במשקל (בקשתה 2026-12-12): כרטיס מוכן ליד 1,300 / 1,500. בנויה כמו "קלוריות אחרות"
// (plan 1500 + kcal_goal 2400, והארוחות גדלות בדיוק עד 2,400 - nmBalance), בלי שאלת "חסר / עודף" בסוף התפריט
const NM_GAIN_KCAL = 2400;
function nmIsGain(n) { return Number(n) === NM_GAIN_KCAL; }
function nmGainCardHtml(on, action, withDesc) {
    return `<button type="button" class="nm-plan-card nm-plan-gain${on ? ' selected' : ''}" aria-pressed="${!!on}" onclick="${action}">
        <span class="nm-plan-num">${nmFmt(NM_GAIN_KCAL)}</span>
        <span class="nm-plan-unit">${nmEsc(t('calories_unit'))}</span>
        ${withDesc ? `<span class="nm-plan-desc">${nmEsc(t('nm_plan_2400_desc'))}</span>` : ''}
    </button>`;
}
function nmIsCustomGoal(p) { p = p === undefined ? (typeof nmProfile !== 'undefined' ? nmProfile : null) : p; return !!(p && p.kcal_goal != null && nmGoalOk(p.kcal_goal) && Number(p.kcal_goal) !== Number(p.plan)); }
// יעד הקלוריות של היום: המספר שנבחר, או התוכנית
function nmGoal(p) { p = p === undefined ? (typeof nmProfile !== 'undefined' ? nmProfile : null) : p; if (!p) return 1300; return nmIsCustomGoal(p) ? Number(p.kcal_goal) : (Number(p.plan) || 1300); }
// משבצת New Me → meal_type הקיים במעקב הארוחות (meal_4 = נשנוש 1, שם היסטורי)
const NEW_ME_TRACKER_SLOT = { meal1: 'meal_1', snack1: 'meal_4', meal2: 'meal_2', snack2: 'snack', meal3: 'meal_3' };
// קטגוריית "ארוחה שמורה" לפי שעת היום של המיקום (בוקר / נשנוש / צהריים / נשנוש ערב)
const NEW_ME_PRESET_CATEGORY_BY_POS = ['morning', 'snack', 'noon', 'snack'];
const NEW_ME_TILE_ICONS = { day: '📋', challenges: '🏆', gift: '🎁', stats: '📊', journey: '📈', shop: '🛒', badges: '🏅', chjournal: '📓', measure: '📏', photos: '📸', month: '📅', table: '📋', reminders: '⏰', pdf: '📄', settings: '⚙️', bonus: '📰', care: '🌿' };
// אתגרים, מכתב מהעבר והמתנה בסוף (תעודה, מצב מתקדם וסטטיסטיקות) - new-me-challenges.js
const NEW_ME_TILES = ['challenges', 'journey', 'shop', 'care', 'badges', 'chjournal', 'measure', 'photos', 'month', 'table', 'reminders', 'pdf'];
const NEW_ME_VIEW_TITLES = { day: 'nm_hall_day', challenges: 'nm_tile_challenges', gift: 'nm_gift_title', journey: 'nm_tile_journey', shop: 'nm_tile_shop', badges: 'nm_tile_badges', chjournal: 'nm_chj_title', measure: 'nm_tile_measure', photos: 'nm_tile_photos', month: 'nm_tile_calendar', table: 'nm_tile_table', reminders: 'nm_tile_reminders', pdf: 'nm_tile_pdf', settings: 'nm_hud_settings', care: 'nmc_tile' };
// אחרי כל האתגרים: אריח למתנה (המצב המתקדם והסטטיסטיקות שלו ירדו ב-2026-12-18, בחירה 8)
function nmTiles() {
    const extra = [];
    if (typeof nmChAllDone === 'function' && nmChAllDone()) extra.push('gift');
    return NEW_ME_TILES.slice(0, 1).concat(extra, NEW_ME_TILES.slice(1)).filter(k => (k !== 'pdf' || nmPdfEnabled()) && (k !== 'care' || typeof nmRenderCare === 'function'));
}
// הישגים: אייקון + סוג (תנאי). הטקסטים ב-i18n (nm_badge_*); streak/day/kg משתמשים בטקסט אחד עם {n}
const NEW_ME_BADGES = [
    { key: 'first_meal', icon: '🌱' },
    { key: 'perfect_day', icon: '⭐' },
    { key: 'streak_3', icon: '🔥', kind: 'streak', n: 3 },
    { key: 'streak_7', icon: '🔥', kind: 'streak', n: 7 },
    { key: 'streak_14', icon: '💎', kind: 'streak', n: 14 },
    { key: 'streak_30', icon: '👑', kind: 'streak', n: 30 },
    { key: 'day_7', icon: '🌿', kind: 'day', n: 7 },
    { key: 'day_30', icon: '🌳', kind: 'day', n: 30 },
    { key: 'day_60', icon: '🏔️', kind: 'day', n: 60 },
    { key: 'day_90', icon: '🏆', kind: 'day', n: 90 },
    { key: 'kg_1', icon: '⚖️', kind: 'kg', n: 1 },
    { key: 'kg_3', icon: '🎈', kind: 'kg', n: 3 },
    { key: 'kg_5', icon: '🚀', kind: 'kg', n: 5 },
    { key: 'kg_10', icon: '🌠', kind: 'kg', n: 10 },
    { key: 'goal_reached', icon: '🎯' },
    { key: 'checkins_7', icon: '🌙' },
    { key: 'first_measure', icon: '📏' },
    { key: 'first_photo', icon: '📸' },
    { key: 'free_meal', icon: '🍕' },
    { key: 'first_swap', icon: '🔄' }
];
// אבני דרך במסע - 7/30/60/90 לפי הבקשה, ואחריהן ממשיכים בלי סוף
const NEW_ME_MILESTONE_PATH = [7, 30, 60, 90, 120, 180, 270, 365, 545, 730, 1095, 1460, 1825];
const NEW_ME_MILESTONE_ICONS = { 7: '🌱', 30: '🌿', 60: '🌳', 90: '🏆', 120: '⭐', 180: '🌟', 270: '💫', 365: '👑' };
const NEW_ME_MEASURE_FIELDS = ['waist', 'hips', 'arm', 'thigh'];
// צ'ק-אין ערב: סולם 1-5 לכל שאלה (1 = נמוך, 5 = גבוה)
const NEW_ME_CHECKIN_KEYS = ['hunger', 'energy', 'mood'];
const NEW_ME_CHECKIN_SCALES = {
    hunger: ['😌', '🙂', '😐', '😕', '😩'],
    energy: ['🪫', '😴', '😐', '🙂', '⚡'],
    mood: ['😞', '😕', '😐', '🙂', '😄']
};
const NEW_ME_CHECKIN_FROM_MIN = 19 * 60 + 30;   // הכרטיס מופיע מ-19:30 (לפי בקשה מפורשת)
const NM_GRIP_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></g></svg>';
const NM_CHECK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

let nmProfile = null;          // שורת new_me_profile (או null)
let nmProfileLoaded = false;
let nmView = 'home';           // home | journey | shop | badges | measure | photos | month | table | reminders | settings
let nmQuiz = null;             // מצב השאלון בזמן מילוי
let nmTodayCheckins = {};      // slot → row, להיום
let nmTrackerToday = [];       // כל רישומי calorie_tracker של היום (מקור האמת לסכום - כמו ההצצה להיום)
let nmDrinkDraftRows = 0;      // שורות-הזנה ריקות נוספות לשתייה (מעבר למינימום)
let nmDrinkDraftsCache = [];    // מה שהוקלד בשורות השתייה ועוד לא נוסף - נשמר בין רינדורים
let nmSavedDrinks = [];        // משקאות קבועים (new_me_saved_drinks) - לחיצה אחת מוסיפה
let nmWeekDays = [];           // שורות new_me_days של השבוע הנוכחי והבא (ראשון-שבת) - ארוחה חופשית מתוכננת עד שבוע קדימה
let nmToday = null;            // שורת new_me_days של היום: החלפות להיום, ארוחה חופשית, צ'ק-אין
let nmReminders = [];          // new_me_reminders (שעה לכל מיקום ארוחה)
let nmReminderSig = '';        // חתימת התזכורות שנשמרו לאחרונה - לא כותבים שוב אם לא השתנה כלום
let nmStats = [];              // new_me_day_stats מתחילת המסע ועד היום
let nmBadges = {};             // badge → earned_at
let nmWeights = [];            // weight_tracker (עולה לפי תאריך)
let nmLastPhotoDay = null;     // התאריך של תמונת ההתקדמות האחרונה
let nmHasMeasure = false;
let nmJourneyLoaded = false;
let nmCheckinDraft = null;     // { hunger, energy, mood } בזמן מילוי הצ'ק-אין
let nmCheckinEditing = false;
let nmTableDate = null;
let nmMonthKey = null;         // 'YYYY-MM'
let nmMeasures = [];
let nmPhotos = [];
let nmPhotoUrls = {};          // path → signed URL (שעה)
let nmCompare = { before: null, after: null };
let nmShopDays = 7;
let nmShopOff = new Set();     // מרכיבים שהורדו מהרשימה ("יש בבית")
let nmLateEditing = false;     // התזכורות: הבחירה של 21:00 פתוחה לשינוי (אחרי בחירה היא נסגרת לשורה אחת)
let nmPendingDeepLink = false; // לחיצה על תזכורת ארוחה - פותחים את New Me כשמצב הרכישה ידוע
let nmCustomMeals = [];        // new_me_custom_meals: ארוחות שנבחרו מהארוחות הקבועות או נכתבו ל-AI (מפתח c_<id>)
let nmBurnedToday = 0;         // קלוריות שנשרפו באימונים היום - רק מידע, לא מגדילות את התקציב (בקשתה 2026-12-17: "היעד היומי הקבוע נשאר")

function nmEsc(s) { return escapeHtmlForReport(s == null ? '' : s); }
function nmFmt(n) { try { return Number(n).toLocaleString(currentLang); } catch { return String(n); } }
function nmFmtNum(n, digits = 1) { try { return new Intl.NumberFormat(currentLang, { maximumFractionDigits: digits }).format(n); } catch { return String(n); } }
// {spread} / {cereal} / {milk} / {light} בטקסט = מה שנבחר בתוך האפשרות ("זה או זה או זה" - ר' nmPicks)
function nmFillPicks(s) { return String(s).replace(/\{(spread|cereal|milk|light)\}/g, (m, g) => nmPicksText(g)); }
function nmOptText(plan, slot, opt, short) {
    // the protein drink made from powder in a shaker (nm-care 'powder', asked in the pictures step)
    if (opt === 'O' && typeof nmcPowderOn === 'function' && nmcPowderOn()) return t(short ? 'nm_powder_shaker' : 'nm_powder_how');
    return nmFillPicks(newMeText(`p${plan}_${nmSrcSlot(slot)}_${opt}${short ? '_t' : ''}`));
}
function nmRoot() { return document.getElementById('new-me-root'); }
function nmDate(ds) { return new Date(ds + 'T12:00:00'); }
function nmShortDate(ds) { return new Intl.DateTimeFormat(currentLang, { day: 'numeric', month: 'short' }).format(nmDate(ds)); }
function nmLongDate(ds) { return new Intl.DateTimeFormat(currentLang, { day: 'numeric', month: 'long' }).format(nmDate(ds)); }
function nmWeekdayName(ds) { return new Intl.DateTimeFormat(currentLang, { weekday: 'long' }).format(nmDate(ds)); }
function nmDaysBetween(a, b) { return Math.round((nmDate(b) - nmDate(a)) / 86400000); }
function nmAddDays(ds, n) { const d = nmDate(ds); d.setDate(d.getDate() + n); return getLocalDateString(d); }
// שבוע = ראשון עד שבת, כמו שאר לוחות השנה באפליקציה
function nmWeekStart() { const d = new Date(); d.setDate(d.getDate() - d.getDay()); return getLocalDateString(d); }
function nmWeekEnd() { return nmAddDays(nmWeekStart(), 6); }
function nmMinutesNow() { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
// גלילה בתוך אזור התוכן שגולל (לא scrollIntoView, שמזיז גם את המסגרת החיצונית של
// האפליקציה ומשאיר את ☰/▦ חתוכים אחרי היציאה)
function nmScroller() {
    let el = nmRoot();
    while (el && el !== document.body) {
        const oy = getComputedStyle(el).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight) return el;
        el = el.parentElement;
    }
    return null;
}
function nmScrollTop() { const s = nmScroller(); if (s) s.scrollTop = 0; }
// <bdi> כדי ש-~430 לא יקפוץ לסוף השורה בעברית/ערבית (bidi)
function nmMeta(o) { return `<bdi dir="ltr">~${o.kcal}</bdi> ${nmEsc(t('calories_unit'))} · ${nmEsc(t('nm_protein_short').replace('{n}', o.protein))}`; }
// טקסט מתורגם עם מספרים: כל {x} (כולל סימן צמוד לפניו ~ + − ± ו-% אחריו) נעטף ב-<bdi dir="ltr">,
// אחרת בעברית/ערבית "−25" מוצג "25−" ו-"~700" מוצג "700~"
function nmTpl(key, vals) {
    return nmEsc(t(key)).replace(/([~+−±]?)\{(\w+)\}(%?)/g, (m, sign, k, pct) => (k in vals ? `<bdi dir="ltr">${sign}${nmEsc(vals[k])}${pct}</bdi>` : m));
}
function nmDiffChip(d) {
    const cls = d > 0 ? 'up' : d < 0 ? 'down' : 'eq';
    return `<span class="nm-diff ${cls}"><bdi dir="ltr">${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d)}</bdi></span>`;
}
// "יום {n}" עם המספר מודגש - מפצלים סביב {n} כדי שגם שפות שבהן המספר בא קודם יעבדו
function nmDayHtml(n, cls = '') {
    const [a, b] = t('nm_day_n').split('{n}');
    return `<span class="nm-day-text ${cls}">${a ? `<span>${nmEsc(a.trim())}</span>` : ''}<b class="nm-num">${nmFmt(n)}</b>${b ? `<span>${nmEsc(b.trim())}</span>` : ''}</span>`;
}

// ---------- פריטים בתפריט ----------
// dinner of "3 meals + 2 snacks" (meal3) is made of the lunch items - its key is the lunch key (NEW_ME_SLOT_SRC)
function nmItemKey(plan, slot, opt) { return `p${plan}_${nmSrcSlot(slot)}_${opt}`; }
// האפשרויות של ארוחה בתוכנית (A–C מה-PDF, ו-D/E החדשות - לא בכל ארוחה)
// כל האפשרויות (לזיהוי מפתח ישן) / האפשרויות לבחירה עכשיו: במבנה "2 ארוחות + מעדן" משבצות הנשנוש הן רק המעדנים, ובשאר
// המבנים - בלי המעדנים
function nmSlotOptsAll(plan, slot) { const s = NEW_ME_PLANS[plan] && NEW_ME_PLANS[plan][slot]; return s ? Object.keys(s.options) : []; }
function nmSlotOpts(plan, slot) {
    const s = NEW_ME_PLANS[plan] && NEW_ME_PLANS[plan][slot];
    if (!s) return [];
    // 🍦 the everyday sweets (candy, 2026-12-25) only without steady sugar
    const keys = Object.keys(s.options).filter(k => !(s.options[k].candy && nmCandyOff()));
    if (!/^snack/.test(slot)) return keys;
    // "2 meals + something sweet": only the sweet things (with the protein drink and ice cream - popcorn, peanut puffs and edamame
    // are not sweet). Every other day shape: the usual snacks AND the sweet things and new snacks - a big choice (her ask
    // 2026-12-24: "בבחירות למה אין מעדנים ועוד כל מיני דברים באמצע?")
    if (nmDessertActive()) return keys.filter(k => s.options[k].dessert || (s.options[k].treat && s.options[k].sweet));
    return keys;
}
function nmCandyOff() { return typeof nmcDietOn === 'function' && nmcDietOn('lowgi'); }
function nmHasOpt(plan, slot, opt) { return nmSlotOpts(plan, slot).includes(opt); }
function nmFirstOpt(plan, slot) { return nmSlotOpts(plan, slot)[0] || 'A'; }
function nmParseItem(key) {
    const m = /^p(1300|1500)_(meal1|snack1|meal2|snack2)_([A-Za-z])$/.exec(key || '');
    return m && nmSlotOptsAll(Number(m[1]), m[2]).includes(m[3]) ? { key, plan: Number(m[1]), slot: m[2], opt: m[3] } : null;
}
// ארוחה אישית (מהארוחות הקבועות או מכתיבה ל-AI) - מפתח c_<uuid> מטבלת new_me_custom_meals
function nmIsCustomKey(key) { return /^c_[0-9a-f-]{36}$/i.test(key || ''); }
// ✨ התפריט האישי (מה-AI) של ארוחה - מהסבב האחרון שנשמר בפרופיל
function nmPersonalMenuKeys(slot) {
    const batch = nmProfile && nmProfile.ai_menu_batch;
    return batch ? nmCustomMeals.filter(m => m.source === 'ai_menu' && m.slot === slot && m.batch === batch).map(m => 'c_' + m.id) : [];
}
function nmCustomMeal(key) { return nmIsCustomKey(key) ? nmCustomMeals.find(m => 'c_' + m.id === key) || null : null; }
function nmValidKey(key) { return !!(nmParseItem(key) || nmCustomMeal(key)); }
function nmItemInfo(key) {
    const cm = nmCustomMeal(key);
    if (cm) return { key, custom: true, source: cm.source, plan: nmProfile ? nmProfile.plan : 1300, slot: null, opt: null, kcal: Number(cm.kcal) || 0, protein: Math.round((Number(cm.protein) || 0) * 10) / 10, name: cm.name, text: cm.description || '' };
    const p = nmParseItem(key);
    if (!p) return null;
    const o = NEW_ME_PLANS[p.plan][p.slot].options[p.opt];
    const n = nmOptNutrition(p.plan, p.slot, p.opt);
    return { ...p, kcal: n.kcal, protein: n.protein, small: !!o.small, fixed: !!(o.dessert || o.treat) };
}
// 🧈 הבחירות שבתוך אפשרות (NEW_ME_PICKS, לפי בקשה מפורשת, 2026-10-14): בשאלון - מה שנבחר בו, אחרת מה שנשמר בפרופיל,
// ועד שבוחרים - ברירת המחדל. בטקסט: "זה או זה או זה"
function nmPicks(group) {
    const g = NEW_ME_PICKS[group];
    if (!g) return [];
    const src = nmPicksSrc();
    const list = src && Array.isArray(src[group]) ? src[group].filter(id => nmPickItem(group, id)).slice(0, NEW_ME_PICKS_MAX) : [];
    return list.length ? list : g.def.slice();
}
// ✏️ "אחר" בערב (בקשתה 2026-12-02: "לאכול משהו קטן בערב אפשר לרשום אחר ואז רושמים את הכמות ואת הקלוריות עם האי איי
// ולבדוק את הקלוריות ואם הוא מאשר שאכן אלו הקלוריות ממשיכים"): כותבים מה ובאיזו כמות, ה-AI מחשב, בודקים או מתקנים את
// המספר ומאשרים - והוא נכנס לבחירות כמו כל השאר (picks.custom[group] = { text, kcal, protein }, המזהה בבחירות: 'custom')
const NM_PICK_CUSTOM_GROUPS = ['late', 'latedrink'];
function nmPicksSrc() { return nmQuiz && nmQuiz.picks ? nmQuiz.picks : nmProfile && nmProfile.picks; }
function nmPickCustom(group) {
    const src = nmPicksSrc();
    const c = src && src.custom && src.custom[group];
    return c && c.text && Number(c.kcal) > 0 ? c : null;
}
function nmPickItem(group, id) { return id === 'custom' ? nmPickCustom(group) : (NEW_ME_PICKS[group] && NEW_ME_PICKS[group].items[id]) || null; }
function nmPickLabel(group, id) { return id === 'custom' ? String((nmPickCustom(group) || {}).text || '') : t(nmPickTextKey(group, id)); }
function nmPicksText(group) { return nmPicks(group).map(id => nmPickInText(group, id)).join(` ${t('nm_or')} `); }
// הדברים הקלים כתובים כפריטים בפני עצמם ("A banana") - באמצע משפט האות הראשונה קטנה (לא בגרמנית, ששם שמות עצם באות גדולה)
function nmPickInText(group, id) {
    const s = nmPickLabel(group, id);
    return group === 'light' && currentLang !== 'de' && /^\p{Lu}(?!\p{Lu})/u.test(s) ? s.charAt(0).toLocaleLowerCase(currentLang) + s.slice(1) : s;
}
function nmOptPicks(plan, slot, opt) { const s = NEW_ME_PLANS[plan] && NEW_ME_PLANS[plan][slot]; const o = s && s.options[opt]; return (o && o.picks) || []; }
// הקלוריות והחלבון של אפשרות: מה שכתוב בנתונים (עם ברירת המחדל של הבחירות) + ההפרש בין הממוצע של מה שנבחר לממוצע של ברירת המחדל
function nmOptNutrition(plan, slot, opt) {
    const n = nmPicksNutrition(NEW_ME_PLANS[plan][slot].options[opt]);
    // a meal that changed by the likes / diets (nm-care.js) - the protein of what is really on the plate
    if (typeof nmcProteinDelta === 'function') n.protein = Math.max(0, Math.round(n.protein + nmcProteinDelta(nmItemKey(plan, slot, opt))));
    return n;
}
// o = { kcal, protein, picks } - אפשרות בתפריט או הארוחה הקטנה הנוספת
function nmPicksNutrition(o) {
    let kcal = o.kcal, protein = o.protein;
    (o.picks || []).forEach(group => {
        const g = NEW_ME_PICKS[group];
        const avg = (ids, f) => ids.reduce((a, id) => a + ((nmPickItem(group, id) || g.items[id] || {})[f] || 0), 0) / ids.length;
        const picked = nmPicks(group);
        kcal += avg(picked, 'kcal') - avg(g.def, 'kcal');
        protein += avg(picked, 'protein') - avg(g.def, 'protein');
    });
    return { kcal: Math.round(kcal / 5) * 5, protein: Math.round(protein) };
}
// "בוחרים עד 3 שאוהבים" - מתקפל. בשאלון פתוח כשבוחרים את האפשרות; בתפריט היום סגור עד שנוגעים בו.
// נגיעה ברביעי מוציאה את הראשון שנבחר, ולפחות אחד תמיד נשאר
let nmPicksOpenSlot = null;
function nmPicksPanelHtml(groups, where, id) {
    const open = where === 'quiz' ? !(nmQuiz && nmQuiz.picksClosed && nmQuiz.picksClosed[id]) : nmPicksOpenSlot === id;
    const toggle = where === 'quiz' ? `nmQuizPicksToggle('${id}', this.open)` : `nmPicksOpenSlot = this.open ? '${id}' : (nmPicksOpenSlot === '${id}' ? null : nmPicksOpenSlot)`;
    return `<details class="nm-picks"${open ? ' open' : ''} ontoggle="${toggle}">
        <summary>${nmEsc(t('nm_picks_label'))}</summary>
        ${groups.map(group => {
            const chosen = nmPicks(group);
            const other = NM_PICK_CUSTOM_GROUPS.includes(group);
            const ids = Object.keys(NEW_ME_PICKS[group].items).concat(other && nmPickCustom(group) ? ['custom'] : []);
            return `<div class="nm-pick-group" data-group="${group}">${ids.map(item => {
                const on = chosen.includes(item);
                return `<button type="button" class="nm-chip nm-pick-chip${on ? ' selected' : ''}" aria-pressed="${on}" data-pick="${group}:${item}" onclick="nmTogglePick('${group}', '${item}', '${where}')">${nmEsc(nmPickLabel(group, item))}${item === 'custom' ? ` <bdi dir="ltr">~${nmFmt(nmPickCustom(group).kcal)}</bdi>` : ''}</button>`;
            }).join('')}${other ? `<button type="button" class="nm-chip nm-pick-chip nm-pick-other" data-pick-other="${group}" onclick="nmOpenPickOther('${group}', '${where}')">✏️ ${nmEsc(t('nm_pick_other'))}</button>` : ''}</div>`;
        }).join('')}
    </details>`;
}
function nmOpenPickOther(group, where) {
    const cur = nmPickCustom(group);
    let text = cur ? cur.text : '', kcal = cur ? Number(cur.kcal) : 0, protein = cur ? Number(cur.protein) || 0 : 0, busy = false;
    const ov = nmOpenSheet('<div class="nm-pick-other-body"></div>', 'nm-pick-other-sheet');
    const box = ov.querySelector('.nm-pick-other-body');
    const render = () => {
        box.innerHTML = `
            <h4>✏️ ${nmEsc(t('nm_pick_other_title'))}</h4>
            <textarea class="nm-ai-input" rows="2" maxlength="80" placeholder="${nmEsc(t('nm_pick_other_ph'))}" aria-label="${nmEsc(t('nm_pick_other_title'))}">${nmEsc(text)}</textarea>
            <button type="button" class="nm-btn-ghost" data-calc ${busy ? 'disabled' : ''}>${nmEsc(t(busy ? 'nm_swap_ai_busy' : 'nm_swap_ai_go'))}</button>
            ${kcal > 0 ? `<label class="nm-field nm-pick-other-kcal"><span>${nmEsc(t('calories_unit'))}</span>
                <input type="number" inputmode="numeric" min="1" max="800" step="5" value="${kcal}"></label>
                <p class="nm-fine">${nmEsc(t('nm_ai_note'))}</p>
                <button type="button" class="nm-btn-primary" data-ok>✓ ${nmEsc(t('nm_pick_other_ok'))}</button>` : ''}
            <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_back'))}</button>`;
        const ta = box.querySelector('textarea');
        ta.addEventListener('input', () => { text = ta.value; });
        const num = box.querySelector('.nm-pick-other-kcal input');
        if (num) num.addEventListener('input', () => { kcal = Math.round(Number(num.value) || 0); });
        box.querySelector('[data-calc]').addEventListener('click', async () => {
            const v = text.trim();
            if (v.length < 2) { showAppToast(t('quick_add_missing_text'), 'error'); return; }
            busy = true; render();
            const r = await nmEstimateMeal(v, nmPicksKcal(group));
            busy = false;
            if (!ov.isConnected) return;
            if (!r) { render(); return; }
            kcal = Math.max(1, Math.min(800, Math.round(Number(r.kcal) || 0)));
            protein = Math.round((Number(r.protein) || 0) * 10) / 10;
            render();
        });
        const ok = box.querySelector('[data-ok]');
        if (ok) ok.addEventListener('click', async () => {
            const v = text.trim().slice(0, 80);
            if (v.length < 2) { showAppToast(t('quick_add_missing_text'), 'error'); return; }
            if (!(kcal >= 1 && kcal <= 800)) { showAppToast(t('nm_save_error'), 'error'); return; }
            ok.disabled = true;
            const saved = await nmSavePickCustom(group, { text: v, kcal, protein }, where);
            if (!saved) { ok.disabled = false; return; }
            ov.remove();
        });
        if (!busy && !kcal) setTimeout(() => ta.focus(), 60);
    };
    render();
}
// נשמר בבחירות (ובשאלון - בטיוטה עד הסוף), ונבחר מיד
async function nmSavePickCustom(group, item, where) {
    const base = (where === 'quiz' ? nmQuiz && nmQuiz.picks : nmProfile && nmProfile.picks) || {};
    const list = nmPicks(group).filter(id => id !== 'custom');
    const next = { ...base, custom: { ...(base.custom || {}), [group]: item }, [group]: list.concat('custom').slice(-NEW_ME_PICKS_MAX) };
    if (where === 'quiz') {
        if (!nmQuiz) return false;
        nmQuiz.picks = next;
        nmRenderQuiz(nmRoot());
        return true;
    }
    if (!nmProfile) return false;
    const prev = nmProfile.picks;
    nmProfile.picks = next;
    const { error } = await supabaseClient.from('new_me_profile').update({ picks: next, updated_at: new Date().toISOString() }).eq('user_id', currentUserId);
    if (error) { nmProfile.picks = prev; showAppToast(t('nm_save_error'), 'error'); return false; }
    nmRenderView(nmRoot());
    nmAfterTrackerChange();
    nmSyncReminders({});
    showAppToast(t('item_updated_success'));
    return true;
}
async function nmTogglePick(group, item, where) {
    if (!NEW_ME_PICKS[group] || !nmPickItem(group, item)) return;
    const cur = nmPicks(group);
    let next = cur.includes(item) ? cur.filter(x => x !== item) : [...cur, item];
    if (!next.length) return;
    if (next.length > NEW_ME_PICKS_MAX) next = next.slice(-NEW_ME_PICKS_MAX);
    if (where === 'quiz') {
        if (!nmQuiz) return;
        nmQuiz.picks = { ...(nmQuiz.picks || {}), [group]: next };
        nmRenderQuiz(nmRoot());
        return;
    }
    if (!nmProfile) return;
    const prev = nmProfile.picks;
    nmProfile.picks = { ...(nmProfile.picks || {}), [group]: next };
    const { error } = await supabaseClient.from('new_me_profile').update({ picks: nmProfile.picks, updated_at: new Date().toISOString() }).eq('user_id', currentUserId);
    if (error) { nmProfile.picks = prev; showAppToast(t('nm_save_error'), 'error'); return; }
    nmRenderView(nmRoot());
    nmAfterTrackerChange();
    // מה שנבחר לערב נכנס גם לטקסט של התזכורת
    if (group === 'late' || group === 'latedrink') nmSyncReminders({});
}
// 💜 a meal that changed with the likes / a vegetarian or vegan menu (2026-12-21, her note "I did not pick salmon") is named by what
// is on the plate, and its text is the grams list (nm-care.js) - everywhere it shows (My Day, the hall, the PDF, a share)
function nmItemBuilt(it) { return !it.custom && typeof nmcTitle === 'function' ? nmcTitle(it.key) : null; }
function nmItemShort(it) { return it.custom ? it.name : (nmItemBuilt(it) || nmOptText(it.plan, it.slot, it.opt, true)); }
function nmItemFull(it) { return it.custom ? (it.text || t(it.source === 'ai' || it.source === 'ai_menu' ? 'nm_custom_from_ai' : 'nm_custom_from_saved')) : nmItemBuilt(it) ? nmcPlain(it.key) : nmOptText(it.plan, it.slot, it.opt); }
// הבחירה הקבועה של משבצת (choice_meal1...): אות בודדת = אפשרות של אותה ארוחה בתוכנית
// הנוכחית (כך שמעבר 1,300↔1,500 מתאים את המנה); מפתח מלא = פריט מכל התפריט או ארוחה אישית
// 🍽️ dinner of "3 meals + 2 snacks" before it was ever picked: a lunch option that is not today's lunch
function nmDinnerDefault() {
    const plan = nmProfile ? nmProfile.plan : 1300;
    const lunch = nmProfile ? [nmProfile.choice_meal2, nmProfile.choice2_meal2] : [];
    const opts = NEW_ME_PLANS[plan].meal3.options;
    return nmSlotOpts(plan, 'meal3').find(o => !lunch.includes(o) && !opts[o].small) || nmFirstOpt(plan, 'meal3');
}
function nmPermanentKey(slot) {
    const v = (nmProfile && nmProfile['choice_' + slot]) || (slot === 'meal3' ? nmDinnerDefault() : 'A');
    if (/^[A-Za-z]$/.test(v) && nmHasOpt(nmProfile.plan, slot, v)) return nmItemKey(nmProfile.plan, slot, v);
    return nmValidKey(v) && !/^[A-Za-z]$/.test(v) ? v : nmItemKey(nmProfile.plan, slot, nmFirstOpt(nmProfile.plan, slot));
}
function nmIsOverride(slot) { return !!(nmToday && nmToday.overrides && nmValidKey(nmToday.overrides[slot])); }
function nmTodayKey(slot) { return nmIsOverride(slot) ? nmToday.overrides[slot] : nmPermanentKey(slot); }
function nmIsFree(slot) { return !!(nmToday && nmToday.free_slot === slot); }
function nmFreeKcal() { return (nmToday && Number(nmToday.free_kcal)) || NEW_ME_FREE_MEAL_KCAL; }
// ארוחה חופשית: מספר מוצג רק אם נכתב בעצמו (בקשתה 2026-12-18 - "בלי מספר, רק עדינות"); ההערכה הפנימית נשארת לחישוב היום בלבד
function nmFreeOwnKcal() { const k = Number(nmToday && nmToday.free_kcal); return k > 0 ? k : 0; }
function nmSlotKcalHtml(slot) {
    if (nmIsFree(slot) && !nmFreeOwnKcal()) return '🍕';
    return `<bdi dir="ltr">${nmFmt(nmSlotShownKcal(slot))}</bdi> ${nmEsc(t('calories_unit'))}`;
}
// לשאלון: האות שנבחרה לכל משבצת (פריט מכל התפריט → A)
function nmChoice(slot) { const v = nmProfile && nmProfile['choice_' + slot]; return /^[A-Za-z]$/.test(v || '') && nmHasOpt(nmProfile.plan, slot, v) ? v : (nmProfile ? (slot === 'meal3' && !v ? nmDinnerDefault() : nmFirstOpt(nmProfile.plan, slot)) : 'A'); }
// שתי אהובות לכל ארוחה (לפי בקשה מפורשת: "מתוך 6 אפשרויות או 4 הם יבחרו ב2 שהן הכי אוהבים וזה יהיה רשום בתפריט או זה
// או זה"): choice_<slot> = הראשונה (מה שמוצג), choice2_<slot> = השנייה - בכל יום נגיעה בה מחליפה אליה להיום
// ארוחה אישית (c_...) כ'או' - גם היא נשארת בבניית התפריט (נכנסת מ'ארוחה משלי' או מהעוזר)
function nmChoice2(slot) { const v = nmProfile && nmProfile['choice2_' + slot]; return /^[A-Za-z]$/.test(v || '') ? v : (nmCustomMeal(v) ? v : null); }
function nmSecondKey(slot) {
    if (!nmProfile) return null;
    const v = nmProfile['choice2_' + slot];
    const k = /^[A-Za-z]$/.test(v || '') ? nmItemKey(nmProfile.plan, slot, v) : (nmValidKey(v) ? v : null);
    return k && nmValidKey(k) && k !== nmPermanentKey(slot) ? k : null;
}
// "או": מה שאפשר לאכול במקום היום - השנייה, ואם כבר עברו אליה היום - הראשונה
function nmAltKey(slot) {
    const second = nmSecondKey(slot);
    if (!second || nmIsFree(slot)) return null;
    return nmTodayKey(slot) === second ? nmPermanentKey(slot) : second;
}
async function nmPickAlt(slot) {
    const alt = nmAltKey(slot);
    if (!alt) return;
    if (alt === nmPermanentKey(slot)) await nmRevertToday(slot); else await nmApplySwap(slot, alt, 'today');
}
function nmAltRowHtml(slot) {
    const alt = nmAltKey(slot);
    if (!alt) return '';
    const it = nmItemInfo(alt);
    return `<button type="button" class="nm-or-row" data-or onclick="nmPickAlt('${slot}')"><span class="nm-or-word">${nmEsc(t('nm_or'))}</span><span class="nm-or-name">${nmEsc(nmItemShort(it))}</span><span class="nm-option-meta"><bdi dir="ltr">~${it.kcal}</bdi></span></button>`;
}
// ⏰ "לא הספקת?" (לפי בקשה מפורשת: "הארוחת בוקר... אם לא הספקתי לאכול כנשנוש מאוחר יותר"): הארוחה הראשונה של היום, שעתיים
// אחרי השעה שלה ובלי ✓ - אפשר לדחות אותה לאחרי הצהריים, רק להיום (new_me_days.later_slots). הקלוריות נשארות, ו"הבאה" במסדרון
// ובתרמיל מדלגת עליה עד שהארוחות שלפניה נאכלו
function nmLaterSlots() { return String((nmToday && nmToday.later_slots) || '').split(',').filter(s => NEW_ME_SLOTS.includes(s)); }
function nmIsLater(slot) { return nmLaterSlots().includes(slot); }
function nmCanLater(slot) {
    if (!nmProfile || nmTodayCheckins[slot] || nmIsFree(slot) || nmIsLater(slot)) return false;
    const active = nmActiveOrder();
    if (active[0] !== slot || active.length < 2) return false;
    if (nmNoTimesSaved()) return true;
    const [h, m] = String(nmSlotReminderTime(slot) || '10:00').split(':').map(Number);
    return nmMinutesNow() >= h * 60 + (m || 0) + 120;
}
async function nmSetLater(slot) {
    const later = [...new Set([...nmLaterSlots(), slot])].join(',');
    if (!(await nmUpsertDay(getLocalDateString(), { later_slots: later }))) return;
    await nmLoadToday();
    nmRenderView(nmRoot());
    showAppToast(t('nm_later_done'));
}
// הארוחה הבאה: הראשונה שלא סומנה ולא נדחתה; כשנשארו רק דחויות - הן
function nmNextSlot(active) {
    const later = nmLaterSlots();
    return active.find(s => !nmTodayCheckins[s] && !later.includes(s)) || active.find(s => !nmTodayCheckins[s]) || null;
}
function nmLaterRowHtml(slot) {
    if (nmIsLater(slot) && !nmTodayCheckins[slot]) return `<div class="nm-later-tag">⏰ ${nmEsc(t('nm_later_tag'))}</div>`;
    if (!nmCanLater(slot)) return '';
    return `<div class="nm-later-row"><span>${nmEsc(t('nm_later_q'))}</span><button type="button" class="nm-chip" data-later onclick="nmSetLater('${slot}')">⏰ ${nmEsc(t('nm_later_btn'))}</button></div>`;
}

// ---------- סדר ושמות ----------
// הסדר נשמר כקבוע (new_me_profile.meal_order). לפי בקשה מפורשת, השם והשעה שייכים לארוחה עצמה
// ("ארוחת ערב קלה תישאר ארוחת ערב קלה"): גרירה משנה רק את הסדר שרואים, לא את השם ולא את השעה
function nmOrder() {
    const saved = String((nmProfile && nmProfile.meal_order) || '');
    const raw = [...new Set(saved.split(',').filter(s => NEW_ME_SLOTS.includes(s)))];
    const four = raw.filter(s => s !== 'meal3');
    // הסדר הקודם שנשמר כברירת מחדל (בוקר, נשנוש, צהריים ב-16:00, ערב) = ברירת המחדל החדשה
    const base = saved === 'meal1,snack1,meal2,snack2' || four.length !== 4 ? NEW_ME_DEFAULT_ORDER.slice() : four;
    // 🍽️ dinner (meal3) only with "3 meals + 2 snacks" - where it was saved, or last
    if (!nmThreeMode()) return base;
    const at = four.length === 4 ? raw.indexOf('meal3') : -1;
    if (at < 0) return base.concat('meal3');
    base.splice(at, 0, 'meal3');
    return base;
}
// the order of a new day: "3 meals + 2 snacks" = breakfast, a snack, lunch, a snack, dinner
function nmDefaultOrder(three) { return three ? ['meal1', 'snack1', 'meal2', 'snack2', 'meal3'] : NEW_ME_DEFAULT_ORDER.slice(); }
// all the meals a structure can have (dinner only with "3 meals + 2 snacks"), in the order of their usual times
function nmAllSlots(three) { return nmDefaultOrder(three); }
function nmPosName(i) { return t(NEW_ME_POS_KEYS[i] || ('nm_pos_' + (i + 1))); }
// 21:00: 'eat' / 'drink' / 'none', או null כשעוד לא נשאל
function nmLateChoice() { const c = nmProfile && nmProfile.late_choice; return ['eat', 'drink', 'none'].includes(c) ? c : null; }
// הערב = הממוצע של מה שנבחר לאכול (late) או לשתות (latedrink), מתוך התוכנית - יורד מהארוחות (ר' nmBalance)
function nmLateGroup(late) { return late === 'eat' ? 'late' : late === 'drink' ? 'latedrink' : null; }
function nmLateKcal(late) { const g = nmLateGroup(late === undefined ? nmLateChoice() : late); return g ? nmPicksKcal(g) : 0; }
function nmPicksKcal(group) {
    const ids = nmPicks(group);
    return Math.round(ids.reduce((a, id) => a + (Number((nmPickItem(group, id) || {}).kcal) || 0), 0) / ids.length / 5) * 5;
}
function nmLateLabel(c) { return t(c === 'eat' ? 'nm_late_eat' : c === 'drink' ? 'nm_late_drink' : 'nm_late_none'); }
async function nmSetLateChoice(choice) {
    if (!nmProfile || !['eat', 'drink', 'none'].includes(choice)) return;
    const prev = nmProfile.late_choice;
    nmProfile.late_choice = choice;
    const { error } = await supabaseClient.from('new_me_profile').update({ late_choice: choice, updated_at: new Date().toISOString() }).eq('user_id', currentUserId);
    if (error) { nmProfile.late_choice = prev; showAppToast(t('nm_save_error'), 'error'); return; }
    // בחירה ב"לאכול" / "לשתות" מדליקה את התזכורת של 21:00; "בלי" מכבה
    await nmSyncReminders(choice === 'none' ? {} : { pos: 'late', enabled: true });
    // לפי בקשה מפורשת: שיהיה ברור שזה נשמר - הבחירה נסגרת לשורה אחת (עם "שינוי") ומופיעה הודעה
    nmLateEditing = false;
    showAppToast(t('item_updated_success'));
    nmRenderView(nmRoot());
}
function nmEditLateChoice() {
    nmLateEditing = true;
    nmRenderReminders(document.getElementById('nm-view-body'));
}
// שלוש הבחירות של 21:00 (בשאלון, בתזכורות, ובשאלה החד-פעמית ביום)
function nmLateChoicesHtml(current, onPick) {
    return `<div class="nm-late-choices" role="radiogroup" aria-label="${nmEsc(t('nm_late_title'))}">${['eat', 'drink', 'none'].map(c => `
        <button type="button" role="radio" aria-checked="${current === c}" class="nm-late-choice${current === c ? ' selected' : ''}" onclick="${onPick}('${c}')">${nmEsc(nmLateLabel(c))}</button>`).join('')}</div>`;
}
// 🍽️ / ☕ / 🌙 הקלוריות של היום (לפי בקשה מפורשת, 2026-10-12: "שאני לוחצת על הכפתורים האלה זה לא נותן לי... כמה קלוריות נשאר
// לי או בשתיה" + "מה לגבי השתיה לכל היום איפה זה נכנס כקלוריות?" + "שהכל יסתכם ב1300 \ 1500"): הארוחות + ~150 לשתייה (גם
// המשקה של 21:00 מהן) + ~100 ל"משהו קטן" ב-21:00 (יורדות מהארוחות - ר' nmBalance) = בדיוק התוכנית. בשאלון ובכרטיס של 21:00.
// menu (בשאלון): { chosen: סך האפשרויות שנבחרו, adj: סך התיקונים } - שורה קטנה מתחת לארוחות
// goal = יעד הקלוריות של היום (1,300 / 1,500 או מספר משלך - ר' nmGoal)
function nmBudgetBoxHtml(goal, late, menu) {
    const p = Number(goal) || 1300;
    const lateKcal = nmLateKcal(late || null);
    // השעה של הערב - מה שנבחר (בשאלון או בתזכורות), לא תמיד 21:00
    const lateTime = nmQuiz ? (nmQuiz.lateTime || NEW_ME_LATE_TIME) : nmLateTime();
    const meals = menu ? menu.chosen + menu.adj : p - NEW_ME_DRINKS_KCAL - lateKcal;
    const row = (label, n) => `<div class="nm-budget-row"><span>${label}</span><b><bdi dir="ltr">~${nmFmt(n)}</bdi></b></div>`;
    return `
        <div class="nm-budget" aria-live="polite">
            ${row(`🍽️ ${nmEsc(t('nm_budget_meals'))}`, meals)}
            ${menu && menu.adj ? `<div class="nm-budget-sub">${nmTpl('nm_budget_chosen', { n: nmFmt(menu.chosen), adj: nmSigned(menu.adj) })}</div>` : ''}
            ${row(`☕ ${nmEsc(t('nm_budget_drinks'))}`, NEW_ME_DRINKS_KCAL)}
            ${nmLateGroup(late) ? row(`🌙 ${nmEsc(t(late === 'drink' ? 'nm_budget_late_drink' : 'nm_budget_late').replace('{time}', lateTime))}`, lateKcal) : ''}
            <div class="nm-budget-row total"><span>${nmEsc(t('nm_budget_total'))}</span><b><bdi dir="ltr">${nmFmt(meals + NEW_ME_DRINKS_KCAL + lateKcal)}</bdi> ${nmEsc(t('calories_unit'))}</b></div>
        </div>`;
}
// +20 / −45 (מינוס אמיתי) לתיקונים - כטקסט (ל-nmTpl, שעוטף ב-bdi בעצמו) או בתוך bdi
function nmSigned(n) { return `${n > 0 ? '+' : '−'}${nmFmt(Math.abs(n))}`; }
function nmSignedHtml(n) { return `<bdi dir="ltr">${nmSigned(n)}</bdi>`; }
// השורה של 21:00 בתפריט היום - או השאלה, כל עוד לא נבחר
// 🍽️ / ☕ בסוף התפריט: כמה קלוריות כל הארוחות היום, וכמה נשאר לקפה ולשתייה - עם קפה בלחיצה אחת (לפי בקשה מפורשת:
// "ובסוף תרשום כמה קלוריות לכל הארוחה וכמה קפה נשאר ליום ואיזה... תן כמה אפשרויות")
function nmDaySummaryHtml() {
    const meals = Math.max(0, nmMenuTotal() - NEW_ME_DRINKS_KCAL - nmLateKcal());
    const left = Math.max(0, NEW_ME_DRINKS_KCAL - nmEatenToday().drinks);
    // הקפה והשתייה שנבחרו (עד 3) - כל אחד בלחיצה אחת, ואפשר להחליף אותם במקום
    const items = NEW_ME_PICKS.drink.items;
    const chips = nmPicks('drink').map(id => `<button type="button" class="nm-coffee-chip${items[id].kcal > left ? ' over' : ''}" data-coffee="${id}" onclick="nmLogCoffee('${id}', this)">${nmEsc(t(nmPickTextKey('drink', id)))} <bdi dir="ltr">~${nmFmt(items[id].kcal)}</bdi></button>`).join('');
    return `
        <div class="nm-day-sum">
            <div class="nm-day-sum-line">🍽️ ${nmTpl('nm_day_meals_total', { n: nmFmt(meals) })}</div>
            <div class="nm-day-sum-line">☕ ${left > 0 ? nmTpl('nm_drinks_left', { n: nmFmt(left) }) : nmEsc(t('nm_drinks_left_none'))}</div>
            <div class="nm-coffee-chips" role="group" aria-label="${nmEsc(t('nm_coffee_title'))}">${chips}</div>
            ${nmPicksPanelHtml(['drink'], 'day', 'drink')}
        </div>`;
}
async function nmLogCoffee(id, btn) {
    const o = NEW_ME_PICKS.drink.items[id];
    if (!o) return;
    if (btn) btn.disabled = true;
    await nmInsertDrink(`☕ ${t(nmPickTextKey('drink', id))}`, o.kcal, o.protein);
}
// "אם בא לך דברים אחרים לאכול באותו יום..." - שורה קטנה בסוף התפריט (לפי בקשה מפורשת, 2026-10-14)
function nmOtherFoodNoteHtml() { return `<p class="nm-fine nm-other-food">${nmEsc(t('nm_other_food_note'))}</p>`; }
// מה שנבחר לערב: "זה או זה או זה" והקלוריות - וגם לבחור אחרת (בשאלון, בתפריט היום ובתזכורות)
function nmLatePicksText(late) { const g = nmLateGroup(late); return g ? nmPicks(g).map(id => nmPickInText(g, id)).join(` ${t('nm_or')} `) : ''; }
function nmLatePicksHtml(late, where) {
    const g = nmLateGroup(late);
    return g ? `<div class="nm-late-picks"><span class="nm-late-picks-text">${nmEsc(nmLatePicksText(late))} <bdi dir="ltr">~${nmFmt(nmLateKcal(late))}</bdi></span>${nmPicksPanelHtml([g], where, 'late')}</div>` : '';
}
function nmLateRowHtml() {
    const c = nmLateChoice();
    if (!c) return `
        <div class="nm-late nm-late-ask">
            <div class="nm-slot-name">🌙 ${nmEsc(t('nm_late_ask').replace('{time}', nmLateTime()))}</div>
            ${nmLateChoicesHtml(null, 'nmSetLateChoice')}
        </div>`;
    if (c === 'none') return '';
    return `
        <div class="nm-late">
            <span class="nm-late-time"><bdi dir="ltr">${nmEsc(nmLateTime())}</bdi></span>
            <div class="nm-late-text">${nmEsc(t(c === 'eat' ? 'nm_late_eat' : 'nm_late_drink'))}${nmLatePicksHtml(c, 'day')}</div>
            <button type="button" class="nm-chip" onclick="nmGo('reminders')">${nmEsc(t('nm_late_change'))}</button>
        </div>`;
}
// ---------- 🕐 ארוחה קטנה נוספת (לפי בקשה מפורשת, 2026-10-14) ----------
// ארוחת הבוקר הקטנה (150) לבד קטנה מדי: כשהיא בתפריט מופיעה איתה ארוחה קטנה בשעה אחרת (NEW_ME_SIDE_OPTIONS). בשאלון -
// מתחת לארוחה; בתפריט היום - כרטיס משלה אחרי הארוחה, עם שעה ו-✓ (שורה ב-calorie_tracker). היא נספרת ביום (nmBalance)
function nmSideFor(it) { return !!(it && !it.custom && it.slot === 'meal1' && it.small); }
// overrides: { slot: key } - "מה אם" (ר' nmBalanceSlots)
function nmSideOn(overrides) {
    if (!nmProfile || nmHiddenSlots().includes('meal1') || nmIsFree('meal1')) return false;
    return nmSideFor(nmItemInfo((overrides && overrides.meal1) || nmTodayKey('meal1')));
}
function nmSideId() { const v = nmQuiz ? nmQuiz.side : nmProfile && nmProfile.side_choice; return NEW_ME_SIDE_OPTIONS[v] ? v : NEW_ME_SIDE_DEFAULT; }
function nmSideInfo(id = nmSideId()) {
    const n = nmPicksNutrition(NEW_ME_SIDE_OPTIONS[id]);
    return { id, kcal: n.kcal, protein: n.protein, name: nmFillPicks(t(`nm_side_${id}_t`)), text: nmFillPicks(t('nm_side_' + id)) };
}
// השעה: מה שנבחר, אחרת שעה וחצי אחרי הארוחה (בחצאי שעות) ולפחות חצי שעה לפני הארוחה הבאה - למשל 11:30 → 13:00
function nmSideDefaultTime(mealTime, nextTime) {
    const min = s => { const [h, m] = String(s || '').split(':').map(Number); return h * 60 + m; };
    const base = min(mealTime);
    if (!(base >= 0)) return '13:00';
    let v = Math.round((base + 90) / 30) * 30;
    const next = min(nextTime);
    if (next > base) v = Math.min(v, next - 30);
    v = Math.min(Math.max(v, base + 30), 23 * 60 + 30);
    return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
}
function nmSideTime() {
    const v = nmQuiz ? nmQuiz.sideTime : nmProfile && nmProfile.side_time;
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(v || '')) return v;
    const timeOf = s => String((nmQuiz ? nmQuizTime(s) : nmSlotReminderTime(s)) || '');
    const slots = nmQuiz ? nmQuizActive() : nmActiveOrder();
    const first = timeOf('meal1');
    return nmSideDefaultTime(first, slots.map(timeOf).filter(x => x > first).sort()[0]);
}
function nmSideRow() { return (nmTrackerToday || []).find(r => r.meal_type === NEW_ME_SIDE_MEAL_TYPE) || null; }
function nmSideKcal() { const row = nmSideRow(); return row ? Number(row.calories) || 0 : nmSideInfo().kcal; }
function nmSideOptName(id) { return nmFillPicks(t(`nm_side_${id}_t`)); }
function nmSideCardHtml() {
    const it = nmSideInfo();
    const row = nmSideRow();
    const done = !!row;
    const picks = NEW_ME_SIDE_OPTIONS[it.id].picks || [];
    // 🍽️ its drawn picture (nm-plates.js)
    const pic = typeof nmpForSide === 'function' ? nmpForSide(it.id) : null;
    const nameText = `<div class="nm-option-name">${nmEsc(done ? String(row.food_description || '').replace(/^✨\s*/, '') : it.name)}</div>${done ? '' : `<div class="nm-option-text">${nmEsc(it.text)}</div>`}`;
    return `
        <div class="nm-meal nm-side${done ? ' done' : ''}${pic ? ' has-pic' : ''}" data-side="${it.id}">
            <div class="nm-meal-head">
                <span class="nm-slot-name">🕐 ${nmEsc(t('nm_side_title'))}</span>
                ${nmTimeBtnHtml('side-time', nmSideTime(), t('nm_side_title'), v => nmSetSide({ side_time: v }), done)}
                <span class="nm-head-space"></span>
                <button type="button" class="nm-check${done ? ' on' : ''}" onclick="nmToggleSide(this)" aria-pressed="${done}" aria-label="${nmEsc(t('nm_mark_eaten'))}">${NM_CHECK_SVG}</button>
            </div>
            ${pic ? nmpRowHtml(pic, nameText) : nameText}
            ${done ? '' : `
            ${picks.length ? nmPicksPanelHtml(picks, 'day', 'side') : ''}
            <div class="nm-chip-row nm-side-opts" role="radiogroup" aria-label="${nmEsc(t('nm_side_title'))}">${Object.keys(NEW_ME_SIDE_OPTIONS).map(id => `<button type="button" role="radio" class="nm-chip${id === it.id ? ' selected' : ''}" aria-checked="${id === it.id}" data-side-opt="${id}" onclick="nmSetSide({ side_choice: '${id}' })">${nmEsc(nmSideOptName(id))}</button>`).join('')}</div>`}
            <div class="nm-meal-foot"><span class="nm-option-meta">${nmMeta(done ? { kcal: Number(row.calories) || 0, protein: Math.round(Number(row.protein_grams) || 0) } : it)}</span></div>
        </div>`;
}
async function nmSetSide(fields) {
    if (!nmProfile) return;
    const prev = { side_choice: nmProfile.side_choice, side_time: nmProfile.side_time };
    Object.assign(nmProfile, fields);
    const { error } = await supabaseClient.from('new_me_profile').update({ ...fields, updated_at: new Date().toISOString() }).eq('user_id', currentUserId);
    if (error) { Object.assign(nmProfile, prev); showAppToast(t('nm_save_error'), 'error'); return; }
    // השעה כבר על הכפתור; ארוחה אחרת - הכרטיס והיום מתאזנים מחדש
    if (fields.side_choice) nmRenderView(nmRoot());
    nmAfterTrackerChange();
}
async function nmToggleSide(btn) {
    if (btn) btn.disabled = true;
    const row = nmSideRow();
    try {
        if (row) await supabaseClient.from('calorie_tracker').delete().eq('id', row.id).eq('user_id', currentUserId);
        else {
            const it = nmSideInfo();
            await supabaseClient.from('calorie_tracker').insert({
                username: currentUsername, user_id: currentUserId, date: getLocalDateString(), meal_type: NEW_ME_SIDE_MEAL_TYPE,
                food_description: `${it.name}`, calories: it.kcal, protein_grams: it.protein, source: 'new_me',
            });
        }
    } finally {
        await nmLoadToday();
        nmRenderView(nmRoot());
        nmAfterTrackerChange();
    }
}
// בשאלון: מתחת לארוחה - השעה וכל האפשרויות (נגיעה בוחרת אחת)
function nmQuizSideHtml() {
    const cur = nmSideId();
    return `
        <div class="nm-quiz-side">
            <div class="nm-quiz-slot-head"><div class="nm-slot-name">🕐 ${nmEsc(t('nm_side_title'))}</div>${nmTimeBtnHtml('quiz-side', nmSideTime(), t('nm_side_title'), v => { if (nmQuiz) nmQuiz.sideTime = v; })}</div>
            ${Object.keys(NEW_ME_SIDE_OPTIONS).map(id => {
                const it = nmSideInfo(id), on = id === cur;
                const btn = `<button type="button" class="nm-option${on ? ' selected' : ''}" aria-pressed="${on}" data-side-opt="${id}" onclick="nmQuizSide('${id}')">
                    <span class="nm-option-name">${nmEsc(it.name)}</span>
                    <span class="nm-option-text">${nmEsc(it.text)}</span>
                    <span class="nm-option-meta">${nmMeta(it)}</span>
                </button>`;
                const groups = on ? NEW_ME_SIDE_OPTIONS[id].picks || [] : [];
                return groups.length ? `<div class="nm-option-wrap">${btn}${nmPicksPanelHtml(groups, 'quiz', 'side_' + id)}</div>` : btn;
            }).join('')}
        </div>`;
}
function nmQuizSide(id) { if (!nmQuiz || !NEW_ME_SIDE_OPTIONS[id]) return; nmQuiz.side = id; nmRenderQuiz(nmRoot()); }
// מה שנשמר מהשאלון: רק מה שנבחר בו (שעה שלא נבחרה נשארת "שעה וחצי אחרי")
function nmQuizSideRow(q) {
    const row = {};
    if (NEW_ME_SIDE_OPTIONS[q.side]) row.side_choice = q.side;
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(q.sideTime || '')) row.side_time = q.sideTime;
    return row;
}

// ---------- ארוחות גם בשגרה (לפי בקשה מפורשת) ----------
// אחרי שקובעים את הארוחות ב-New Me: אם ב"השגרה שלי" יש ארוחות (ארוחת צהריים וכו'), שואלים פעם אחת אם
// להסתיר אותן משם - כדי שהארוחות לא יופיעו פעמיים. כלום לא נמחק: מוסתרות (routine_items.hidden_by_new_me),
// ואפשר להחזיר כל אחת מ"השגרה שלי" (💎) או מההגדרות של New Me. כש-New Me לא פעיל - הן חוזרות לבד
// (הזיהוי של ארוחה לפי השם - nmMealWordsRe / nmFoodHit / nmIsMealTitle - עבר ל-app.js, כי גם בלוק האוכל בשגרה צריך
// אותו, גם בלי Nourish+)
async function nmCheckRoutineMeals(fromSettings, ask) {
    if (!nmProfile || !supabaseClient || !currentUserId) return;
    if (!fromSettings && !ask && nmProfile.routine_meals_checked) return;
    const [{ data: items }, { data: tabs }] = await Promise.all([
        supabaseClient.from('routine_items').select('id, tab_id, title, time, hidden_by_new_me').eq('user_id', currentUserId).eq('kind', 'scheduled'),
        supabaseClient.from('routine_tabs').select('id, name').eq('user_id', currentUserId),
    ]);
    const re = nmMealWordsRe();
    const all = (items || []).filter(it => nmIsMealTitle(it.title, re));
    const meals = (fromSettings ? all : all.filter(it => !it.hidden_by_new_me)).sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
    if (!meals.length) {
        if (fromSettings) showAppToast(t('nm_routine_none'));
        else nmMarkRoutineChecked();
        return;
    }
    const tabName = new Map((tabs || []).map(tb => [tb.id, tb.name]));
    const ov = nmOpenSheet(`
        <h4>🍽️ ${nmEsc(t('nm_routine_title'))}</h4>
        <p class="nm-fine">${nmEsc(t('nm_routine_text'))}</p>
        <div class="nm-routine-list">${meals.map(it => `
            <label class="nm-routine-row">
                <input type="checkbox" value="${nmEsc(it.id)}" ${!fromSettings || it.hidden_by_new_me ? 'checked' : ''}>
                <span><b>${nmEsc(it.title)}</b><small><bdi dir="ltr">${nmEsc(String(it.time || '').slice(0, 5))}</bdi>${tabName.get(it.tab_id) ? ' · ' + nmEsc(tabName.get(it.tab_id)) : ''}</small></span>
            </label>`).join('')}</div>
        <button type="button" class="nm-btn-primary" data-hide>${nmEsc(t(fromSettings ? 'nm_routine_save' : 'nm_routine_hide'))}</button>
        <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_routine_keep'))}</button>
        <p class="nm-fine">${nmEsc(t('nm_routine_note'))}</p>`, 'nm-routine-sheet', () => { if (!fromSettings) nmMarkRoutineChecked(); });
    ov.querySelector('[data-hide]').addEventListener('click', async () => {
        const boxes = [...ov.querySelectorAll('.nm-routine-row input')];
        const hide = boxes.filter(b => b.checked).map(b => b.value);
        const show = boxes.filter(b => !b.checked).map(b => b.value);
        const ops = [];
        if (hide.length) ops.push(supabaseClient.from('routine_items').update({ hidden_by_new_me: true }).eq('user_id', currentUserId).in('id', hide));
        if (show.length) ops.push(supabaseClient.from('routine_items').update({ hidden_by_new_me: false }).eq('user_id', currentUserId).in('id', show));
        const res = await Promise.all(ops);
        if (res.some(r => r && r.error)) { showAppToast(t('nm_save_error'), 'error'); return; }
        ov.remove();
        nmMarkRoutineChecked();
        showAppToast(t(hide.length ? 'nm_routine_hidden_toast' : 'nm_routine_kept_toast'));
        if (typeof loadTodayTasks === 'function') loadTodayTasks();
    });
}
async function nmMarkRoutineChecked() {
    if (!nmProfile || nmProfile.routine_meals_checked) return;
    nmProfile.routine_meals_checked = true;
    await supabaseClient.from('new_me_profile').update({ routine_meals_checked: true, updated_at: new Date().toISOString() }).eq('user_id', currentUserId);
}
// 🔗 "סנכרון עם New Me" - מתג בהגדרות של "השגרה שלי" (לפי בקשה מפורשת, 2026-10-14). דלוק (ברירת המחדל): הארוחות של
// New Me ב"היום שלי", וארוחות השגרה שסומנו נשארות מוסתרות. כבוי: הארוחות של New Me יוצאות מ"היום שלי" וארוחות השגרה
// חוזרות. כלום לא נמחק - הדלקה מחדש מחזירה הכול, ושואלת אילו ארוחות בשגרה להסתיר
function nmRoutineSyncOn() { return !(nmProfile && nmProfile.routine_sync === false); }
async function nmSetRoutineSync(on) {
    if (!hasNewMe || !(await nmEnsureHomeData()) || !nmProfile) return false;
    const prev = nmProfile.routine_sync;
    nmProfile.routine_sync = !!on;
    const { error } = await supabaseClient.from('new_me_profile').update({ routine_sync: !!on, updated_at: new Date().toISOString() }).eq('user_id', currentUserId);
    if (error) { nmProfile.routine_sync = prev; showAppToast(t('nm_save_error'), 'error'); return false; }
    showAppToast(t(on ? 'routine_newme_sync_on_toast' : 'routine_newme_sync_off_toast'));
    if (typeof loadTodayTasks === 'function') loadTodayTasks();
    if (typeof renderDailyBoard === 'function') renderDailyBoard();
    if (on) nmCheckRoutineMeals(false, true);
    return true;
}

// ---------- בורר שעה מעוצב ----------
// עבר ל-nourish-loader.js (2026-11-17) - כל האפליקציה משתמשת בו, ו-Nourish+ נטען עכשיו רק כשצריך
// בתזכורות כל שעה נשמרת לבד - שעה ואז דקות = שמירה אחת (לא שתיים)
const nmRemTimeTimers = {};
function nmQueueReminderTime(i, value) {
    clearTimeout(nmRemTimeTimers[i]);
    nmRemTimeTimers[i] = setTimeout(() => nmSetReminderTime(i, value), 650);
}

// ---------- שעות האוכל (לפי בקשה מפורשת, 2026-10-10) ----------
// "להטמיע ב-New Me את השעות של האוכל שיהיה מסונכרן גם מהשגרה - לשאול אם יש בשגרה שעות שבהן אוכלים, ואז לסנכרן;
// ואם אין - לשאול מתי רוצים לאכול וכמה ארוחות". השעות האלה הן השעות של הארוחות בכל מקום: המסדרון, "היום שלי"
// והתזכורות (new_me_reminders). ארוחה בשגרה מזוהה לפי השם (בוקר / צהריים / ערב / נשנוש, גם בשפות אחרות);
// "ארוחה" בלי סוג הולכת לארוחה הפנויה הבאה. בשאלון זה שלב משלו; למי שכבר באמצע - שואלים פעם אחת, ואפשר תמיד
// לחזור לזה מההגדרות של New Me. כמה ארוחות: 4 (הכול), 3 (בלי הנשנוש), 2 (שתי הארוחות הגדולות)
const NM_TIME_TYPES = [
    ['meal1', ['nm_pos_1'], ['בוקר', 'breakfast', 'brunch', 'desayuno', 'petit-déjeuner', 'frühstück', 'завтрак', 'فطور', 'colazione', 'café da manhã']],
    ['meal2', ['nm_pos_3'], ['צהריים', 'צהרים', 'lunch', 'almuerzo', 'déjeuner', 'mittagessen', 'обед', 'غداء', 'pranzo', 'almoço']],
    ['snack2', ['nm_pos_dinner'], ['ערב', 'dinner', 'supper', 'cena', 'dîner', 'abendessen', 'ужин', 'عشاء', 'jantar']],
    ['snack1', ['nm_pos_2', 'nm_pos_4'], ['נשנוש', 'snack', 'merienda', 'goûter', 'collation', 'перекус', 'lanche', 'spuntino']],
];
// מבנה הארוחות (לפי בקשה מפורשת, 2026-10-13: "אפשרות של 3 ארוחות - 2 גדולות ואחת נשנוש"; זה מחליף את "3 או 4"
// מ-2026-10-11): שתי הארוחות הגדולות תמיד, ומה שבא איתן. hidden = הארוחות שיורדות מהתפריט - הקלוריות שלהן
// מתחלקות בין האחרות (nmSlotExtra), כך שסך היום נשאר
const NM_STRUCTURES = [
    { id: 'snack', hidden: ['snack2'] },
    { id: 'dinner', hidden: ['snack1'] },
    { id: 'both', hidden: [] },
    // only lunch and dinner, for days with little time (her ask 2026-11-15) - all of the day's calories go to the two
    { id: 'two', hidden: ['snack1', 'snack2'] },
    // 2 ארוחות + מעדן אחרי כל אחת (עד 150 קלוריות) - לפי בקשה מפורשת, 2026-11-17. נשמר כסימן 'dessert' ב-hidden_slots
    // (nmHiddenSlots מסנן אותו, כך שכל השאר לא רואים אותו)
    { id: 'dessert', hidden: [], dessert: true },
    // 🍽️ 3 meals + 2 snacks (her ask 2026-12-22): breakfast, lunch and a full dinner (meal3) + 2 snacks, the day total stays -
    // every meal a bit smaller (nmBalance). Kept as the flag 'three' in hidden_slots, like 'dessert'
    { id: 'three', hidden: [], three: true },
];
function nmDessertMode() { return String((nmProfile && nmProfile.hidden_slots) || '').split(',').includes('dessert'); }
function nmThreeMode() { return String((nmProfile && nmProfile.hidden_slots) || '').split(',').includes('three'); }
// ✏️ what is picked in the questionnaire (meals, times, names, likes, diets) stays INSIDE it until the end (her report 2026-12-22:
// "I didn't choose this... I haven't finished the Nourish process yet, why is it already here?" + two "Energy 3"). Outside the
// questionnaire screen - My Routine, My Day, the home screen, or after leaving it in the middle - only what was saved counts.
// The times / names windows (not in the questionnaire) clear nmTimes when they close, so they are a draft only while open
// ⚡ called ~1,000 times per questionnaire render (every diet / likes check) – by id only: a querySelector with two selectors
// walked the whole page each time (with the ~9,500 picture nodes the whole questionnaire got stuck, her report 2026-12-25)
function nmQuizOnScreen() {
    if (!nmQuiz) return false;
    const sec = document.getElementById('new-me-section');
    if (!sec || !sec.classList.contains('active-tab')) return false;
    const open = id => { const el = document.getElementById(id); return !!(el && el.classList.contains('open')); };
    return !open('modal-daily-board') && !open('today-peek-content-panel');
}
function nmDraft() { return nmTimes && (!nmTimes.inQuiz || nmQuizOnScreen()) ? nmTimes : null; }
function nmDessertActive() { const d = nmDraft(); return d ? !!d.dessert : nmDessertMode(); }
function nmThreeActive() { const d = nmDraft(); return d ? !!d.three : nmThreeMode(); }
// ⏰ "בלי שעות" (בקשתה 2026-11-24: "שיהיה דרך לשים שגרה בלי שעון למי שרוצה"): הארוחות לפי הסדר, עם ✓ כרגיל, בלי שעות
// ובלי תזכורות. נשמר כסימן 'notimes' ב-hidden_slots, כמו 'dessert' (nmHiddenSlots מסנן אותו); השעות עצמן נשארות שמורות
function nmNoTimesSaved() { return String((nmProfile && nmProfile.hidden_slots) || '').split(',').includes('notimes'); }
function nmNoTimes() { const d = nmDraft(); return d ? !!d.noTimes : nmNoTimesSaved(); }
// 🏷️ סגנון השמות של הארוחות (בקשתה 2026-11-26: "לתת למשתמש לבחור בעצמו איך הוא רוצה להגדיר ולארגן את הארוחות... בלי לכפות
// תבניות קבועות" + "תשמור את זה כאחת האפשרויות"): לפי שעת היום (בוקר / צהריים / ערב - ברירת המחדל), ארוחה ראשונה / שנייה,
// ארוחה א׳ / ב׳, אנרגיה #1 / #2, או מרכזית 1 / 2 + ביניים. המספור לפי הסדר ביום. נשמר כסימן 'names_<סגנון>' ב-hidden_slots,
// כמו 'dessert' ו-'notimes' (nmHiddenSlots מסנן אותו). 'day' = בלי סימן
const NM_NAME_STYLES = ['day', 'ordinal', 'letters', 'energy', 'main'];
function nmNamingSaved() {
    const flag = String((nmProfile && nmProfile.hidden_slots) || '').split(',').find(x => x.startsWith('names_'));
    const v = flag ? flag.slice(6) : 'day';
    return NM_NAME_STYLES.includes(v) ? v : 'day';
}
function nmNaming() { const d = nmDraft(); return d && d.naming ? d.naming : nmNamingSaved(); }
function nmHiddenSlotsValue(hidden, dessert, noTimes, naming, three) {
    const style = naming === undefined ? nmNamingSaved() : naming;
    const withThree = three === undefined ? nmThreeMode() : !!three;
    return hidden.concat(dessert ? ['dessert'] : [], withThree ? ['three'] : [], noTimes ? ['notimes'] : [], style && style !== 'day' ? ['names_' + style] : []).join(',') || null;
}
// הסדר של הארוחות ביום (לשמות הממוספרים): בעריכה - לפי השעות שנבחרו עכשיו, אחרת הסדר השמור. מעדן לא נספר כארוחה
function nmNameOrder() {
    let order;
    const d = nmDraft();
    if (d) {
        const all = nmAllSlots(d.three);
        order = all.filter(s => !d.hidden.includes(s)).sort((a, b) => String(d.times[a] || '').localeCompare(String(d.times[b] || '')) || all.indexOf(a) - all.indexOf(b));
    } else order = nmActiveOrder();
    if (nmDessertActive()) order = order.filter(s => s === 'meal1' || s === 'meal2');
    return order;
}
function nmStyledName(slot, style) {
    if (nmDessertActive() && (slot === 'snack1' || slot === 'snack2')) return t('nm_pos_dessert');
    const order = nmNameOrder();
    let i = order.indexOf(slot);
    // a meal that is not in the day's order (removed) gets a number after all the others - never the same number twice
    if (i < 0) i = order.length + Math.max(0, nmAllSlots(true).filter(s => !order.includes(s)).indexOf(slot));
    const n = i + 1;
    if (style === 'ordinal') return t('nm_name_ord_' + Math.min(n, 5));
    if (style === 'letters') { const letters = String(t('nm_name_letters')).split(','); return t('nm_name_letter').replace('{l}', (letters[i] || String(n)).trim()); }
    if (style === 'energy') return t('nm_name_energy').replace('{n}', n);
    if (style === 'main') {
        const main = s => s === 'meal1' || s === 'meal2' || s === 'meal3';
        const isMain = main(slot);
        const group = order.filter(s => main(s) === isMain);
        const k = Math.max(1, group.indexOf(slot) + 1);
        if (isMain) return t('nm_name_main').replace('{n}', k);
        return group.length > 1 ? t('nm_name_between_n').replace('{n}', k) : t('nm_name_between');
    }
    return null;
}
// "כמה ארוחות ביום?" (בקשתה 2026-11-24): 2 / 3 / 4 / 5 על גבי המבנים הקיימים. 2 = רק 2 ארוחות (או עם מעדן), 3 = עם ארוחת ערב
// קלה (או נשנוש), 4 = כולן, 5 = כולן + משהו קטן בערב. סך היום לא משתנה (nmBalance)
// 5 = 4 + something small in the evening, or 3 meals + 2 snacks (her ask 2026-12-22 - the evening stays as it was)
const NM_COUNT_STRUCTS = { 2: ['two', 'dessert'], 3: ['dinner', 'snack'], 4: ['both'], 5: ['both', 'three'] };
function nmTimesLate() { return nmQuiz ? nmQuiz.late : (nmTimes && nmTimes.late !== undefined ? nmTimes.late : nmLateChoice()); }
function nmTimesSetLate(v) { if (nmQuiz) nmQuiz.late = v; else if (nmTimes) nmTimes.late = v; }
function nmTimesStruct() { return nmStructureId(nmTimes.hidden, nmTimes.dessert, nmTimes.three); }
function nmTimesCountNow() {
    const st = nmTimesStruct();
    if (st === 'three') return 5;
    if (st === 'both') return nmTimesLate() === 'eat' ? 5 : 4;
    return Object.keys(NM_COUNT_STRUCTS).map(Number).find(n => n < 4 && NM_COUNT_STRUCTS[n].includes(st)) || null;
}
function nmTimesCount(n) {
    if (!nmTimes || !NM_COUNT_STRUCTS[n]) return;
    const st = nmTimesStruct();
    const next = NM_COUNT_STRUCTS[n].includes(st) ? st : NM_COUNT_STRUCTS[n][0];
    const late = next === 'three' ? null : n === 5 ? 'eat' : (n === 4 && nmTimesLate() === 'eat' ? 'none' : null);
    // what the evening was before "5" turned it on - back to it when "3 meals + 2 snacks" is picked
    if (late === 'eat' && nmTimesLate() !== 'eat') nmTimes.lateBefore5 = nmTimesLate();
    if (late) nmTimesSetLate(late);
    nmTimesStructure(next);
}
// the small choice under the number (2 / 3 / 5): under 5, "4 + something small in the evening" turns the evening on and
// "3 meals + 2 snacks" brings it back to what it was
function nmTimesSub(id) {
    if (!nmTimes) return;
    if (nmTimesCountNow() === 5) {
        if (id === 'both' && nmTimesLate() !== 'eat') { nmTimes.lateBefore5 = nmTimesLate(); nmTimesSetLate('eat'); }
        if (id === 'three' && nmTimes.lateBefore5 !== undefined) { nmTimesSetLate(nmTimes.lateBefore5); delete nmTimes.lateBefore5; }
    }
    nmTimesStructure(id);
}
function nmTimesNoTimes(on) {
    if (!nmTimes) return;
    nmTimes.noTimes = !!on;
    if (on && !nmTimes.mode) nmTimes.mode = 'manual';
    nmTimesRerender();
}
function nmAddMinutes(hhmm, mins) {
    const [h, m] = String(hhmm || '00:00').split(':').map(Number);
    const total = Math.min(23 * 60 + 59, (h || 0) * 60 + (m || 0) + mins);
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
function nmStructureId(hidden, dessert, three) {
    if (dessert) return 'dessert';
    if (three) return (hidden || []).length ? null : 'three';
    const key = (hidden || []).slice().sort().join(',');
    const st = NM_STRUCTURES.find(s => s.hidden.slice().sort().join(',') === key);
    return st ? st.id : null;
}
let nmTimes = null;   // { mode: null | 'routine' | 'manual', hidden: [], times: { slot: 'HH:MM' }, found: [], hide, firstTime, inQuiz }
function nmWordsRe(keys, extra) {
    const words = new Set(extra);
    keys.forEach(k => i18nAllValues(k).forEach(v => words.add(String(v).toLowerCase())));
    return new RegExp([...words].filter(w => w.length >= 2).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'i');
}
// הארוחות שבשגרה - בטאב של היום (ואם אין בו ארוחות, בטאב הראשון שיש בו) → { times: { slot: 'HH:MM' }, items }
async function nmRoutineMealTimes() {
    if (!supabaseClient || !currentUserId) return { times: {}, items: [], all: [], timed: [] };
    const [{ data: tabs }, { data: items }] = await Promise.all([
        supabaseClient.from('routine_tabs').select('id, weekdays, sort_order').eq('user_id', currentUserId),
        supabaseClient.from('routine_items').select('id, tab_id, title, time, hidden_by_new_me').eq('user_id', currentUserId).eq('kind', 'scheduled'),
    ]);
    const re = nmMealWordsRe();
    const timedAll = (items || []).filter(it => /^\d{2}:\d{2}/.test(String(it.time || '')));
    const meals = timedAll.filter(it => nmIsMealTitle(it.title, re));
    const today = new Date().getDay();
    const days = tb => (Array.isArray(tb.weekdays) ? tb.weekdays.map(Number) : []);
    const sorted = (tabs || []).slice().sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    const tabOf = pool => [sorted.find(tb => days(tb).includes(today)), sorted.find(tb => !days(tb).length), ...sorted].filter(Boolean).find(tb => pool.some(it => it.tab_id === tb.id));
    const byTime = (a, b) => String(a.time).localeCompare(String(b.time));
    // timed: כל השעות של השגרה בטאב הזה (בקשה מפורשת 2026-12-02, סעיף 18: "יש פשוט בכתב כל שעה ומאכל") - כשאין מילים של
    // ארוחה, בוחרים מהן לכל ארוחה; וכשיש - "עוד מהשגרה" פותח גם אותן
    if (!meals.length) {
        const tb = tabOf(timedAll);
        return { times: {}, items: [], all: [], timed: timedAll.filter(it => !tb || it.tab_id === tb.id).sort(byTime) };
    }
    const tab = tabOf(meals);
    const list = meals.filter(it => !tab || it.tab_id === tab.id).sort(byTime);
    const timed = timedAll.filter(it => !tab || it.tab_id === tab.id).sort(byTime);
    const types = NM_TIME_TYPES.map(([slot, keys, extra]) => [slot, nmWordsRe(keys, extra)]);
    const times = {}, used = [];
    list.forEach(it => { const ty = types.find(([slot, r]) => !times[slot] && r.test(it.title || '')); if (ty) { times[ty[0]] = String(it.time).slice(0, 5); used.push(it); } });
    list.filter(it => !used.includes(it)).forEach(it => { const slot = NEW_ME_DEFAULT_ORDER.find(s => !times[s]); if (slot) { times[slot] = String(it.time).slice(0, 5); used.push(it); } });
    // all: כל האוכל שבשגרה (בטאב הזה) - לבחירה "איזו שעה היא ארוחה 1 / 2..." (סעיף 19, 2026-12-01)
    return { times, items: used, all: list, timed };
}
// 🍽️ בלוק האוכל בשגרה (בקשתה 2026-12-08: "שהנוריש ישאל אם לקחת משהו מהבלוק אוכל אם כבר יש... ואז עריכה גם אבל רק אם יש"):
// כשבשגרה יש בלוק אוכל עם שעות, בשעות האוכל השאלה היא אם לקחת ממנו. "כן" ממלא את מספר הארוחות ואת השעות מהבלוק, ואחר כך
// אפשר לשנות הכול כרגיל. בלי בלוק - השאלה הרגילה על השגרה. → { name, items (בבלוק, עם שעה), timed (כל השעות בטאב) } או null
let nmFoodBlockP = null;
function nmHasTime(it) { return /^\d{2}:\d{2}/.test(String((it && it.time) || '')); }
// בבלוק: מה שיש לו שעה - לפי השעה, ואחריו מה שבלי שעה - לפי הסדר שבו נוסף
function nmBlockOrder(a, b) {
    const ta = nmHasTime(a), tb = nmHasTime(b);
    if (ta !== tb) return ta ? -1 : 1;
    if (ta) return String(a.time).localeCompare(String(b.time));
    return String(a.created_at || '').localeCompare(String(b.created_at || '')) || String(a.id).localeCompare(String(b.id));
}
async function nmRoutineFoodBlock() {
    if (!supabaseClient || !currentUserId || typeof routineIsFoodBlockName !== 'function') return null;
    const [{ data: tabs }, { data: items }] = await Promise.all([
        supabaseClient.from('routine_tabs').select('id, weekdays, sort_order').eq('user_id', currentUserId),
        supabaseClient.from('routine_items').select('id, tab_id, title, time, block_name, hidden_by_new_me, created_at').eq('user_id', currentUserId).eq('kind', 'scheduled'),
    ]);
    const named = (items || []).filter(it => String(it.title || '').trim());
    const timedAll = named.filter(nmHasTime);
    // גם בלוק בלי שעות (2026-12-08 - בלוק האוכל שלה כתוב בלי שעות): ממנו לוקחים את הארוחות, והשעות נשארות לבחירה
    const inBlock = named.filter(it => String(it.block_name || '').trim() && routineIsFoodBlockName(it.block_name));
    if (!inBlock.length) return null;
    // הטאב של היום (ואם אין בו בלוק אוכל - הטאב בלי ימים, ואז הראשון שיש בו)
    const today = new Date().getDay();
    const days = tb => (Array.isArray(tb.weekdays) ? tb.weekdays.map(Number) : []);
    const sorted = (tabs || []).slice().sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    const tab = [sorted.find(tb => days(tb).includes(today)), sorted.find(tb => !days(tb).length), ...sorted].filter(Boolean).find(tb => inBlock.some(it => it.tab_id === tb.id));
    const byTime = (a, b) => String(a.time).localeCompare(String(b.time));
    const here = inBlock.filter(it => !tab || it.tab_id === tab.id);
    // שני בלוקים של אוכל באותו טאב - זה שיש בו הכי הרבה
    const groups = new Map();
    here.forEach(it => { const k = String(it.block_name).trim(); groups.set(k, (groups.get(k) || []).concat(it)); });
    const [name, all] = [...groups.entries()].sort((a, b) => b[1].length - a[1].length)[0];
    // אותו דבר פעמיים (אותה שעה ואותו שם) - פעם אחת, כמו ב"היום שלי"
    const seen = new Set();
    const list = all.filter(it => { const k = `${String(it.time || '').slice(0, 5)}|${String(it.title).trim().toLowerCase()}`; if (seen.has(k)) return false; seen.add(k); return true; });
    // בלוק עם דבר אחד שלא נראה כמו ארוחה (למשל רק ויטמינים) - אין מה לקחת ממנו
    const re = nmMealWordsRe();
    if (list.length < 2 && !list.some(it => nmIsMealTitle(it.title, re))) return null;
    return { name, items: list.sort(nmBlockOrder), timed: timedAll.filter(it => !tab || it.tab_id === tab.id).sort(byTime), untimed: !list.some(nmHasTime) };
}
// מה לוקחים מהבלוק: מה שנראה כמו ארוחה (ואם אין כזה - כל מה שבבלוק), עד 4. מספר הארוחות = כמה שיש (2-4), כל פריט
// לארוחה מהסוג שלו (בוקר / צהריים / ערב / נשנוש), ומה שנשאר - לפי השעה, לארוחות שנשארו פנויות
function nmBlockPlan(block) {
    const re = nmMealWordsRe();
    const meals = block.items.filter(it => nmIsMealTitle(it.title, re));
    const types = NM_TIME_TYPES.map(([slot, keys, extra]) => [slot, nmWordsRe(keys, extra)]);
    const typeOf = it => { const ty = types.find(([, r]) => r.test(it.title || '')); return ty ? ty[0] : null; };
    let list = (meals.length ? meals : block.items).slice().sort(nmBlockOrder);
    if (list.length > 4) list = list.filter(typeOf).concat(list.filter(it => !typeOf(it))).slice(0, 4).sort(nmBlockOrder);
    const n = Math.max(2, Math.min(4, list.length));
    const typed = new Set(list.map(typeOf).filter(Boolean));
    const timedList = list.filter(nmHasTime);
    const last = timedList.length ? String(timedList[timedList.length - 1].time).slice(0, 5) : '';
    // 3 ארוחות: עם ארוחת ערב, או עם נשנוש כשאין ערב (כשיש נשנוש, או כשהאחרונה לפני 17:00)
    const struct = n === 4 ? 'both' : n === 2 ? 'two' : (!typed.has('snack2') && (typed.has('snack1') || (last && last < '17:00'))) ? 'snack' : 'dinner';
    const hidden = NM_STRUCTURES.find(s => s.id === struct).hidden;
    const defTime = slot => (struct === 'two' ? NEW_ME_TWO_MEAL_TIMES[slot] : NEW_ME_REMINDER_DEFAULTS[NEW_ME_DEFAULT_ORDER.indexOf(slot)]);
    const active = NEW_ME_DEFAULT_ORDER.filter(s => !hidden.includes(s)).sort((a, b) => defTime(a).localeCompare(defTime(b)));
    const pick = {};
    // ב-2 ארוחות (צהריים וערב) - לפי הסדר ביום; אחרת קודם לפי הסוג
    if (struct !== 'two') list.forEach(it => { const slot = typeOf(it); if (slot && active.includes(slot) && !pick[slot]) pick[slot] = it; });
    // מה שבלי שעה ובלי סוג (למשל "3 בורקסים") - אין לפי מה לדעת איזו ארוחה זו: לא נבחר מראש, בוחרים בנגיעה
    const rest = list.filter(it => !Object.values(pick).includes(it) && nmHasTime(it));
    const free = active.filter(s => !pick[s]);
    const mins = s => scheduleTimeToMinutes(String(s || '').slice(0, 5));
    if (rest.length === 1 && free.length > 1) {
        const near = free.slice().sort((a, b) => Math.abs(mins(defTime(a)) - mins(rest[0].time)) - Math.abs(mins(defTime(b)) - mins(rest[0].time)))[0];
        pick[near] = rest[0];
    } else rest.forEach((it, i) => { if (free[i]) pick[free[i]] = it; });
    const times = Object.fromEntries(Object.entries(pick).filter(([, it]) => nmHasTime(it)).map(([slot, it]) => [slot, String(it.time).slice(0, 5)]));
    return { struct, pick, times, defTime };
}
// "כן, לקחת מהבלוק": המבנה, השעות והבחירות מהבלוק - ואז החלון כרגיל (אותו מצב כמו "מהשגרה", עם הבלוק בבחירות של כל ארוחה)
function nmTimesFromBlock() {
    const s = nmTimes, b = s && s.block;
    if (!b) return;
    const plan = nmBlockPlan(b);
    const st = NM_STRUCTURES.find(x => x.id === plan.struct);
    s.hidden = st.hidden.slice();
    s.dessert = false;
    s.three = false;
    // 4 ארוחות מהבלוק = 4 (בלי משהו קטן בערב, כמו בבחירה "4")
    if (plan.struct === 'both' && nmTimesLate() === 'eat') { if (nmQuiz) nmQuiz.late = 'none'; else s.late = 'none'; }
    s.edited = {};
    NEW_ME_DEFAULT_ORDER.filter(slot => !s.hidden.includes(slot)).forEach(slot => {
        if (plan.times[slot]) { s.times[slot] = plan.times[slot]; s.edited[slot] = true; }
        else if (plan.struct === 'two') s.times[slot] = plan.defTime(slot);
    });
    s.found = Object.values(plan.pick);
    s.routineAll = b.items;
    s.routineTimed = b.timed;
    s.rtMore = {};
    s.pick = Object.fromEntries(Object.entries(plan.pick).map(([slot, it]) => [slot, it.id]));
    s.routineTimes = plan.times;
    s.mode = 'routine';
    s.fromBlock = true;
    if (nmQuiz) nmQuizFixChoices(nmQuiz);
    nmTimesRerender();
}
function nmTimesStart(opts = {}) {
    // fresh: כמו בפעם הראשונה (תצוגת השאלון של מנהלת המוצר) - בלי מה שכבר נשמר
    nmTimes = {
        mode: null,
        hidden: opts.fresh ? [] : nmHiddenSlots(),
        dessert: opts.fresh ? false : nmDessertMode(),
        three: opts.fresh ? false : nmThreeMode(),
        times: Object.fromEntries(nmAllSlots(true).map(s => [s, opts.fresh ? nmBaseTime(s) : nmSlotReminderTime(s)])),
        found: [], hide: true, firstTime: !!opts.firstTime, inQuiz: !!opts.inQuiz,
        noTimes: opts.fresh ? false : nmNoTimesSaved(),
        naming: opts.fresh ? 'day' : nmNamingSaved(),
    };
    // בלי שעות - אין שאלה על השגרה, ישר לבחירת הארוחות
    if (nmTimes.noTimes) nmTimes.mode = 'manual';
    // 🍽️ בלוק אוכל בשגרה - השאלה היא אם לקחת ממנו (רק כשיש בלוק כזה). מגיע מהשרת רגע אחרי שהחלון נפתח
    if (!opts.noBlock) {
        const mine = nmTimes;
        const p = nmFoodBlockP || nmRoutineFoodBlock();
        nmFoodBlockP = null;
        Promise.resolve(p).then(b => {
            if (!b || nmTimes !== mine || (mine.mode === 'routine' && !mine.fromBlock)) return;
            mine.block = b;
            nmTimesRerender();
        }).catch(() => {});
    }
}
function nmTimesActive() { return nmAllSlots(nmTimes.three).filter(s => !nmTimes.hidden.includes(s)); }
function nmTimesBodyHtml() {
    const s = nmTimes;
    const pick = (m, key) => `<button type="button" class="nm-times-pick${s.mode === m ? ' selected' : ''}" aria-pressed="${s.mode === m}" onclick="nmTimesPick('${m}')">${nmEsc(t(key))}</button>`;
    // ⏰ שעות קבועות או בלי שעות (בקשתה 2026-11-26: "לשאול בצורה נעימה ומזמינה") - שני כרטיסים בראש החלון; בלי שעות -
    // אין שאלה על השגרה ואין שעות, הארוחות לפי הסדר
    let html = `<p class="nm-times-q">${nmEsc(t('nm_flow_q'))}</p>
        <div class="nm-times-picks nm-flow-picks" role="radiogroup" aria-label="${nmEsc(t('nm_flow_q'))}">
            <button type="button" role="radio" class="nm-times-pick nm-flow-pick${!s.noTimes ? ' selected' : ''}" aria-checked="${!s.noTimes}" onclick="nmTimesNoTimes(false)"><span class="nm-flow-icon" aria-hidden="true">🕐</span>${nmEsc(t('nm_flow_fixed'))}</button>
            <button type="button" role="radio" class="nm-times-pick nm-flow-pick${s.noTimes ? ' selected' : ''}" aria-checked="${!!s.noTimes}" onclick="nmTimesNoTimes(true)"><span class="nm-flow-icon" aria-hidden="true">🌊</span>${nmEsc(t('nm_flow_free'))}</button>
        </div>`;
    // 🌳 "מהשגרה או בלי?" - שתי תשובות אחת מתחת לשנייה, ומתחת לתשובה שנבחרה נפתח ענף: הארוחות, כל אחת מקופלת (שם + שעה)
    // ונפתחת בנגיעה (בקשתה 2026-12-19: "שיהיה עץ כזה אבל שהוא סגור ומקופל שיראה יפה"; הבחירה: "שעות + ארוחות").
    // יש בשגרה בלוק אוכל: "לקחת ממנו?" במקום השאלה על השגרה (nmTimesFromBlock)
    if (!s.noTimes) {
        const ans = s.block
            ? [{ m: 'block', key: 'nm_times_from_block', on: s.mode === 'routine' && !!s.fromBlock }, { m: 'manual', key: 'nm_times_manual', on: s.mode === 'manual' }]
            : [{ m: 'routine', key: 'nm_times_from_routine', on: s.mode === 'routine' }, { m: 'manual', key: 'nm_times_manual', on: s.mode === 'manual' }];
        const q = s.block ? t(s.block.untimed ? 'nm_times_block_q_nt' : 'nm_times_block_q').replace('{block}', s.block.name) : t('nm_times_q');
        const branch = s.mode ? `<div class="nm-tree">${nmTimesDetailsHtml(true)}</div>` : '';
        const anyOn = ans.some(a => a.on);
        html += `<p class="nm-times-q${s.block ? ' nm-block-q' : ''}">${nmEsc(q)}</p>
            <div class="nm-tree-answers" role="radiogroup" aria-label="${nmEsc(q)}">${ans.map(a => `
                <button type="button" role="radio" class="nm-tree-ans${a.on ? ' is-on' : ''}" aria-checked="${a.on}" onclick="nmTimesPick('${a.m}')"><span class="nm-tree-dot" aria-hidden="true"></span><span class="nm-tree-ans-text">${nmEsc(t(a.key))}</span></button>${a.on ? branch : ''}`).join('')}
            </div>${anyOn ? '' : branch}`;
        if (s.mode && s.inQuiz && nmQuiz) html += nmQuizLateHtml();
        return html;
    }
    if (!s.mode) return html;
    html += nmTimesDetailsHtml(false);
    // בשאלון: גם משהו קטן בערב ובאיזו שעה (לפי בקשה מפורשת: "ואם יש נשנוש גם בערב ובאיזה שעה בערך") - לפני התפריט
    if (s.inQuiz && nmQuiz) html += nmQuizLateHtml();
    return html;
}
// 🌳 ענף של ארוחה: מקופל - השם והשעה (ואם נבחר פריט מהשגרה - גם השם שלו); נגיעה פותחת את השעה ואת הבחירה מהשגרה.
// מה שנפתח נשאר פתוח גם כשהחלון מצטייר מחדש (nmTimes.treeOpen)
function nmTimesNodeHtml(slot) {
    const s = nmTimes;
    const open = !!(s.treeOpen && s.treeOpen[slot]);
    const pid = s.pick && s.pick[slot];
    const it = pid ? [...(s.routineAll || []), ...(s.routineTimed || [])].find(x => String(x.id) === String(pid)) : null;
    const extra = it && !nmHasTime(it) ? String(it.title || '').trim() : '';
    return `<details class="nm-tree-node" data-slot="${nmEsc(slot)}"${open ? ' open' : ''} ontoggle="nmTimesTreeToggle(this)">
        <summary><span class="nm-tree-name">${nmEsc(nmSlotName(slot))}${extra ? `<span class="nm-tree-pick"> · ${nmEsc(extra)}</span>` : ''}</span><bdi class="nm-tree-time" dir="ltr" data-tt="${nmEsc(slot)}">${nmEsc(s.times[slot] || '')}</bdi></summary>
        <div class="nm-tree-body">
            <div class="nm-rem-row nm-tree-time-row"><span class="nm-rem-text">${nmEsc(t('nm_late_time_label'))}</span>${nmTimeBtnHtml('times-' + slot, s.times[slot], nmSlotName(slot), v => nmTimesSet(slot, v))}</div>
            ${nmTimesRoutinePicksHtml(slot)}
        </div>
    </details>`;
}
function nmTimesTreeToggle(el) {
    if (!nmTimes || !el || !el.dataset.slot) return;
    nmTimes.treeOpen = { ...(nmTimes.treeOpen || {}), [el.dataset.slot]: el.open };
}
// 🌙 "something small in the evening" in the list of the day: 4 meals + the evening (= 5), or 3 meals + 2 snacks with it
function nmTimesLateLeaf(struct) { return (struct === 'both' || struct === 'three') && nmTimesLate() === 'eat'; }
// ✦ "3 meals + 2 snacks" - a gentle glowing line: more meals, each one a bit smaller, the same day (her ask 2026-12-22)
function nmThreeNoteHtml() { return `<p class="nm-three-note">${nmEsc(t('nm_struct_three_note'))}</p>`; }
// the time of a meal before anything was set: the usual times, and dinner (meal3) at its own
function nmBaseTime(slot) { return NEW_ME_REMINDER_DEFAULTS[NEW_ME_DEFAULT_ORDER.indexOf(slot)] || NEW_ME_THREE_TIMES[slot] || '19:30'; }
// מספר הארוחות, המבנה והארוחות עצמן. tree = הענף שמתחת לתשובה (ארוחות מקופלות); בלי שעות - הרשימה הרגילה
function nmTimesDetailsHtml(tree) {
    const s = nmTimes;
    let html = '';
    if (!s.noTimes && s.mode === 'routine' && !(s.routineAll || []).length) html += `<p class="nm-soft-warn">${nmEsc(t('nm_times_none_found'))}</p>`;
    const struct = nmStructureId(s.hidden, s.dessert, s.three);
    const count = nmTimesCountNow();
    const subs = count === 2 || count === 3 || count === 5 ? NM_COUNT_STRUCTS[count] : [];
    // under 5: "4 + something small in the evening" / "3 meals + 2 snacks"
    const subLabel = id => t(count === 5 && id === 'both' ? 'nm_struct_late5' : 'nm_struct_' + id);
    html += `
        <div class="nm-slot-name">${nmEsc(t('nm_times_count'))}</div>
        <div class="nm-count-picks" role="radiogroup" aria-label="${nmEsc(t('nm_times_count'))}">${[2, 3, 4, 5].map(n => `<button type="button" role="radio" class="nm-count-pick${count === n ? ' selected' : ''}" aria-checked="${count === n}" data-count="${n}" onclick="nmTimesCount(${n})">${n}</button>`).join('')}</div>
        ${subs.length ? `<div class="nm-struct-picks" role="radiogroup" aria-label="${nmEsc(t('nm_struct_q'))}">${subs.map(id => `<button type="button" role="radio" class="nm-struct-pick${struct === id ? ' selected' : ''}" aria-checked="${struct === id}" data-struct="${id}" onclick="nmTimesSub('${id}')">${nmEsc(subLabel(id))}</button>`).join('')}</div>` : ''}
        ${struct === 'three' ? nmThreeNoteHtml() : `<p class="nm-times-tip nm-times-same">${nmEsc(t('nm_times_same_kcal'))}</p>`}
        ${!s.noTimes && s.mode === 'routine' && (s.routineAll || []).length ? `<p class="nm-times-q nm-rt-q">${nmEsc(t(s.fromBlock && s.block && s.block.untimed ? 'nm_rt_q_block' : s.found.length ? 'nm_rt_q' : 'nm_rt_q_all'))}</p>` : ''}`;
    const late = nmTimesLateLeaf(struct) ? `<span class="nm-rem-text"><b>🌙 ${nmEsc(nmLateLabel('eat'))}</b></span>` : '';
    if (tree) html += `<div class="nm-tree-nodes">${nmTimesActive().map(nmTimesNodeHtml).join('')}${late ? `<div class="nm-tree-node nm-tree-leaf">${late}</div>` : ''}</div>`;
    else html += `
        <div class="nm-card nm-times-list">${nmTimesActive().map(slot => `
            <div class="nm-rem-row">
                <span class="nm-rem-text"><b>${nmEsc(nmSlotName(slot))}</b></span>
                ${s.noTimes ? '' : nmTimeBtnHtml('times-' + slot, s.times[slot], nmSlotName(slot), v => nmTimesSet(slot, v))}
            </div>${nmTimesRoutinePicksHtml(slot)}`).join('')}${late ? `<div class="nm-rem-row">${late}</div>` : ''}</div>`;
    // טיפ קטן (לפי בקשה מפורשת): אפשר לשים את השעה הכי מאוחרת שבה אוכלים כל ארוחה
    if (!s.noTimes) html += `<p class="nm-times-tip">${nmEsc(t('nm_times_hint'))}</p>`;
    if (!s.noTimes && s.mode === 'routine' && nmTimesHideIds(s).length) html += `<label class="nm-agree nm-times-hide"><input type="checkbox" ${s.hide ? 'checked' : ''} onchange="nmTimes.hide = this.checked"><span>${nmEsc(t('nm_times_hide'))}</span></label>`;
    return html;
}
function nmQuizLateHtml() {
    const q = nmQuiz;
    const withTime = (q.late === 'eat' || q.late === 'drink') && !(nmTimes && nmTimes.noTimes);
    return `
        <div class="nm-slot-name nm-late-q">🌙 ${nmEsc(t('nm_late_title'))}</div>
        ${nmLateChoicesHtml(q.late, 'nmQuizLate')}
        ${withTime ? `<div class="nm-card nm-times-list"><div class="nm-rem-row">
            <span class="nm-rem-text"><b>${nmEsc(t('nm_late_time_label'))}</b></span>
            ${nmTimeBtnHtml('times-late', q.lateTime || NEW_ME_LATE_TIME, t('nm_late_time_label'), v => { if (nmQuiz && /^([01]\d|2[0-3]):[0-5]\d$/.test(v || '')) nmQuiz.lateTime = v; })}
        </div></div>${nmLatePicksHtml(q.late, 'quiz')}` : ''}`;
}
// 🏷️ "איך לקרוא לארוחות?" - כרטיס לכל סגנון, ובכל כרטיס איך היום ייראה בפועל (לפי מספר הארוחות והסדר שלהן). מתחת: כמה
// ארוחות ביום עם − / ＋ (אותו מנגנון של "כמה ארוחות ביום?" - סך הקלוריות לא משתנה)
function nmNamesBodyHtml() {
    const s = nmTimes;
    if (!s) return '';
    const cur = s.naming || 'day';
    const order = nmNameOrder();
    const count = nmTimesCountNow() || order.length;
    const withLate = nmTimesLateLeaf(nmTimesStruct());
    const preview = style => order.map(slot => nmSlotName(slot, style)).concat(withLate ? [nmLateLabel('eat')] : []).join(' · ');
    return `
        <div class="nm-names-cards" role="radiogroup" aria-label="${nmEsc(t('nm_names_title'))}">
            ${NM_NAME_STYLES.map(style => `<button type="button" role="radio" class="nm-names-card${cur === style ? ' selected' : ''}" aria-checked="${cur === style}" data-style="${style}" onclick="nmNamesPick('${style}')">
                <span class="nm-names-label">${nmEsc(t('nm_names_' + style))}</span>
                <span class="nm-names-preview">${nmEsc(preview(style))}</span>
            </button>`).join('')}
        </div>
        <div class="nm-names-count">
            <span class="nm-slot-name">${nmEsc(t('nm_times_count'))}</span>
            <div class="nm-names-stepper">
                <button type="button" class="nm-count-pick" aria-label="${nmEsc(t('nm_names_less'))}" ${count <= 2 ? 'disabled' : ''} onclick="nmNamesCount(${count - 1})">−</button>
                <b class="nm-names-num">${nmFmt(count)}</b>
                <button type="button" class="nm-count-pick" aria-label="${nmEsc(t('nm_names_more'))}" ${count >= 5 ? 'disabled' : ''} onclick="nmNamesCount(${count + 1})">＋</button>
            </div>
        </div>
        ${nmTimesStruct() === 'three' ? nmThreeNoteHtml() : `<p class="nm-times-tip nm-times-same">${nmEsc(t('nm_times_same_kcal'))}</p>`}`;
}
function nmNamesRerender() {
    if (nmQuiz && nmQuizStepId() === 'names') { nmRenderQuiz(nmRoot()); return; }
    const box = document.getElementById('nm-names-box');
    if (box) box.innerHTML = nmNamesBodyHtml();
}
function nmNamesPick(style) {
    if (!nmTimes || !NM_NAME_STYLES.includes(style)) return;
    nmTimes.naming = style;
    nmNamesRerender();
}
function nmNamesCount(n) {
    if (!nmTimes || n < 2 || n > 5) return;
    nmTimesCount(n);
    nmNamesRerender();
}
// מההגדרות של התוכנית: אותו חלון, נשמר כמו "שעות האוכל" (גם מספר הארוחות, והתזכורות מקבלות את השמות החדשים)
function nmOpenMealNames() {
    if (!nmProfile) return;
    nmTimesStart({ noBlock: true });
    nmTimes.mode = nmTimes.mode || 'manual';
    const ov = nmOpenSheet(`
        <h4>🏷️ ${nmEsc(t('nm_names_title'))}</h4>
        <div id="nm-names-box">${nmNamesBodyHtml()}</div>
        <button type="button" class="nm-btn-primary" data-save>${nmEsc(t('save_generic'))}</button>
        <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('close_btn'))}</button>`, 'nm-times-sheet nm-names-sheet', () => { nmTimes = null; });
    ov.querySelector('[data-save]').addEventListener('click', async e => {
        const s = nmTimes;
        if (!s) return;
        const btn = e.currentTarget;
        btn.disabled = true;
        await nmUncheckRemoved(s);
        const row = nmTimesProfileRow();
        const { error } = await supabaseClient.from('new_me_profile').update({ ...row, updated_at: new Date().toISOString() }).eq('user_id', currentUserId);
        if (error) { btn.disabled = false; showAppToast(t('nm_save_error'), 'error'); return; }
        Object.assign(nmProfile, row);
        await nmTimesApplyAfterSave(s);
        ov.remove();
        nmTimes = null;
        showAppToast(t('nm_times_saved'));
        await nmLoadToday();
        nmRenderView(nmRoot());
        nmRenderHomeTile();
        if (typeof loadTodayTasks === 'function') loadTodayTasks();
        nmMaybeKcalConfirm();
    });
}
function nmTimesRerender() {
    const box = document.getElementById('nm-times-box');
    if (box) box.innerHTML = nmTimesBodyHtml();
    const save = document.querySelector('.nm-times-sheet [data-save]');
    if (save) save.disabled = !nmTimes.mode;
    // בשאלון: "המשך" נפתח רק אחרי שבוחרים
    if (nmQuiz && nmQuizStepId() === 'times') nmRenderQuiz(nmRoot());
}
async function nmTimesPick(mode) {
    if (!nmTimes) return;
    if (mode === 'block') { nmTimesFromBlock(); return; }
    nmTimes.fromBlock = false;
    if (mode === 'routine') {
        const { times, items, all, timed } = await nmRoutineMealTimes();
        nmTimes.found = items;
        nmTimes.routineTimed = timed || [];
        nmTimes.routineAll = (all && all.length) ? all : nmTimes.routineTimed;
        nmTimes.rtMore = {};
        nmTimes.pick = {};
        nmTimes.routineTimes = times;
        Object.assign(nmTimes.times, times);
        if (nmTwoMeals(nmTimes.hidden)) nmTimesApplyDefaults(true);
        else if (nmTimes.dessert || nmTimes.three) nmTimesApplyDefaults(false);
    } else { nmTimes.found = []; nmTimes.routineTimes = null; }
    nmTimes.mode = mode;
    nmTimesRerender();
}
function nmTimesStructure(id) {
    const st = NM_STRUCTURES.find(s => s.id === id);
    if (!nmTimes || !st) return;
    const shape = () => (nmTimes.dessert ? 'dessert' : nmTimes.three ? 'three' : nmTwoMeals(nmTimes.hidden) ? 'two' : 'all');
    const was = shape();
    nmTimes.hidden = st.hidden.slice();
    nmTimes.dessert = !!st.dessert;
    nmTimes.three = !!st.three;
    if (was !== shape()) nmTimesApplyDefaults(shape() === 'two');
    if (nmQuiz) nmQuizFixChoices(nmQuiz);
    nmTimesRerender();
}
// מעבר אל "2 ארוחות + נשנוש" וממנו: השעות שלא שונו ביד עוברות לשעות של המבנה - מהשגרה לפי סוג הארוחה (צהריים / ערב /
// נשנוש), ובלי שגרה 11:30 / 16:00 / 19:00 (או בחזרה לשעות הרגילות)
function nmTimesApplyDefaults(two) {
    const s = nmTimes, rt = s.routineTimes || {};
    const edited = slot => !!(s.edited && s.edited[slot]);
    // 2 ארוחות + מעדן: ארוחת צהריים וארוחת ערב (מהשגרה, או 11:30 / 19:00), וכל מעדן חצי שעה אחרי הארוחה שלו
    if (s.dessert) {
        if (!edited('meal1')) s.times.meal1 = rt.meal2 || rt.meal1 || NEW_ME_DESSERT_TIMES.meal1;
        if (!edited('meal2')) s.times.meal2 = rt.snack2 || NEW_ME_DESSERT_TIMES.meal2;
        if (!edited('snack1')) s.times.snack1 = nmAddMinutes(s.times.meal1, 30);
        if (!edited('snack2')) s.times.snack2 = nmAddMinutes(s.times.meal2, 30);
        return;
    }
    // 3 ארוחות + 2 נשנושים: בוקר, צהריים וערב מהשגרה (הערב של השגרה = ארוחת הערב המלאה), או 08:00 / 10:30 / 13:00 / 16:30 / 19:30
    if (s.three) {
        const fromRoutine = { meal1: rt.meal1, snack1: rt.snack1, meal2: rt.meal2, meal3: rt.snack2 };
        nmAllSlots(true).forEach(slot => { if (!edited(slot)) s.times[slot] = fromRoutine[slot] || NEW_ME_THREE_TIMES[slot]; });
        return;
    }
    (two ? ['meal1', 'meal2', 'snack1'] : ['meal1', 'meal2', 'snack1', 'snack2']).forEach(slot => {
        if (s.edited && s.edited[slot]) return;
        const fromRoutine = two ? { meal1: rt.meal2 || rt.meal1, meal2: rt.snack2, snack1: rt.snack1 }[slot] : rt[slot];
        s.times[slot] = fromRoutine || (two ? NEW_ME_TWO_MEAL_TIMES[slot] : NEW_ME_REMINDER_DEFAULTS[NEW_ME_DEFAULT_ORDER.indexOf(slot)]);
    });
}
function nmTimesSet(slot, value) {
    if (!nmTimes || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value || '')) return;
    nmTimes.times[slot] = value;
    nmTimes.edited = { ...(nmTimes.edited || {}), [slot]: true };
    if (nmTimes.pick) delete nmTimes.pick[slot];
    // 🌳 השעה בשורה המקופלת של הארוחה מתעדכנת מיד
    const chip = document.querySelector(`.nm-tree-time[data-tt="${slot}"]`);
    if (chip) chip.textContent = value;
}
// 🍽️ "בשגרה יש אוכל - איזו שעה היא כל ארוחה?" (בקשה מפורשת 2026-12-01, סעיף 19): נגיעה באוכל מהשגרה = השעה של הארוחה הזו
function nmTimesPickRoutine(slot, id) {
    if (!nmTimes || !nmTimes.routineAll) return;
    const it = [...nmTimes.routineAll, ...(nmTimes.routineTimed || [])].find(x => String(x.id) === String(id));
    if (!it) return;
    const prev = nmTimes.pick && nmTimes.pick[slot];
    // מה שנבחר קודם לארוחה הזו מהבלוק כבר לא מתחלף בה
    if (prev && nmTimes.fromBlock && nmTimes.found) nmTimes.found = nmTimes.found.filter(x => String(x.id) !== String(prev));
    // 🍽️ פריט בלי שעה (בלוק בלי שעות): נגיעה בוחרת אותו לארוחה, ונגיעה שנייה מבטלת. השעה של הארוחה נשארת
    if (!nmHasTime(it)) {
        const pick = { ...(nmTimes.pick || {}) };
        if (prev && String(prev) === String(it.id)) delete pick[slot]; else pick[slot] = it.id;
        nmTimes.pick = pick;
        nmTimesRerender();
        return;
    }
    nmTimes.times[slot] = String(it.time).slice(0, 5);
    nmTimes.edited = { ...(nmTimes.edited || {}), [slot]: true };
    nmTimes.pick = { ...(nmTimes.pick || {}), [slot]: it.id };
    nmTimesRerender();
}
function nmTimesRoutinePicksHtml(slot) {
    const s = nmTimes;
    if (!s || s.noTimes || s.mode !== 'routine' || !(s.routineAll || []).length) return '';
    const label = t('nm_rt_pick_aria').replace('{meal}', nmSlotName(slot));
    const timed = s.routineTimed || [];
    // ＋ עוד מהשגרה: כשיש בשגרה גם שעות אחרות (לא מילים של ארוחה) - פותח את כולן לארוחה הזו
    const more = !!(s.rtMore && s.rtMore[slot]) || (s.pick && s.pick[slot] && !s.routineAll.some(x => String(x.id) === String(s.pick[slot])));
    const list = more ? timed : s.routineAll;
    const moreBtn = !more && timed.length > s.routineAll.length ? `<button type="button" class="nm-rt-pick nm-rt-more" onclick="nmTimesRoutineMore('${nmEsc(slot)}')">＋ ${nmEsc(t('nm_rt_more'))}</button>` : '';
    return `<div class="nm-rt-picks" role="group" aria-label="${nmEsc(label)}">${list.map(it => {
        // בלי שעה (בלוק בלי שעות) - רק השם
        const tm = nmHasTime(it) ? String(it.time).slice(0, 5) : '';
        const on = s.pick && s.pick[slot] ? String(s.pick[slot]) === String(it.id) : !!tm && s.times[slot] === tm;
        // כל השם, בלי לחתוך באמצע מילה - הכפתור יורד שורה כשצריך
        return `<button type="button" class="nm-rt-pick${on ? ' selected' : ''}" aria-pressed="${on}" onclick="nmTimesPickRoutine('${nmEsc(slot)}','${nmEsc(String(it.id))}')">${tm ? `<bdi dir="ltr">${nmEsc(tm)}</bdi> ` : ''}${nmEsc(String(it.title || '').trim())}</button>`;
    }).join('')}${moreBtn}</div>`;
}
function nmTimesRoutineMore(slot) {
    if (!nmTimes) return;
    nmTimes.rtMore = { ...(nmTimes.rtMore || {}), [slot]: true };
    nmTimesRerender();
}
// הפריטים מהשגרה שמתחלפים בארוחות (בקשה מפורשת 2026-12-02, סעיף 19: "שהוא בוחר פשוט שיוסיף קלוריות"): ארוחות שזוהו, וגם כל
// פריט שנבחר לארוחה - במקומו מופיעה הארוחה של Nourish+ עם הקלוריות, בלי כפילות
function nmTimesHideIds(s) {
    if (!s) return [];
    const active = nmAllSlots(s.three).filter(x => !(s.hidden || []).includes(x));
    const picked = Object.entries(s.pick || {}).filter(([slot]) => active.includes(slot)).map(([, id]) => id);
    return [...new Set([...(s.found || []).map(it => it.id), ...picked].map(String))];
}
// ✅ סיכום הקלוריות מול המשתמש (סעיף 19 - הבחירה שלה "סיכום בסוף ההגדרה"): אחרי ששעות הארוחות חוברו לשגרה - כל ארוחה, השעה
// והקלוריות, וסך היום מול התוכנית; "✓ הקלוריות נכונות" או "לשנות / להוסיף" (לתפריט), עם המשפט שה-AI עלול לטעות (nm_ai_note).
// מחכה לרגע שאין חלון אחר (אחרי הכניסה הראשונה - בכניסה הבאה)
function nmKcalConfirmKey() { return `weekwise_nm_kcal_confirm_${currentUserId}`; }
function nmKcalConfirmPending() { try { return localStorage.getItem(nmKcalConfirmKey()) === 'pending'; } catch { return false; } }
function nmMaybeKcalConfirm() {
    if (!nmKcalConfirmPending() || !nmProfile || nmQuiz || document.querySelector('.nm-sheet-overlay, .sr-reveal, .app-tour-layer, .nm1-stage, .magic-paint')) return false;
    nmOpenKcalConfirm();
    return true;
}
function nmOpenKcalConfirm() {
    const done = () => { try { localStorage.removeItem(nmKcalConfirmKey()); } catch {} };
    const noTimes = nmNoTimesSaved();
    const rows = nmActiveOrder().map(slot => `<div class="nm-rem-row nm-kc-row"><span class="nm-rem-text"><b>${nmEsc(nmSlotName(slot))}</b>${noTimes ? '' : ` <bdi dir="ltr" class="nm-kc-time">${nmEsc(nmSlotReminderTime(slot))}</bdi>`}</span><span class="nm-kc-kcal">${nmSlotKcalHtml(slot)}</span></div>`).join('');
    const ov = nmOpenSheet(`
        <h4>${nmEsc(t('nm_kc_title'))}</h4>
        <div class="nm-card nm-times-list">${rows}
            <div class="nm-rem-row nm-kc-total"><span class="nm-rem-text"><b>${nmEsc(t('nm_kc_total'))}</b></span><span class="nm-kc-kcal"><bdi dir="ltr">${nmFmt(nmMenuTotal())}</bdi> / <bdi dir="ltr">${nmFmt(nmGoal())}</bdi> ${nmEsc(t('calories_unit'))}</span></div>
        </div>
        <p class="nm-soft-warn nm-kc-ai">${nmEsc(t('nm_ai_note'))}</p>
        <button type="button" class="nm-btn-primary" data-ok>✓ ${nmEsc(t('nm_kc_ok'))}</button>
        <button type="button" class="nm-btn-ghost" data-fix>${nmEsc(t('nm_kc_fix'))}</button>`, 'nm-kc-sheet');
    ov.querySelector('[data-ok]').addEventListener('click', () => { done(); ov.remove(); showAppToast(t('nm_kc_thanks')); });
    ov.querySelector('[data-fix]').addEventListener('click', () => { done(); ov.remove(); nmView = 'menu'; nmRenderView(nmRoot()); });
}
// a meal that leaves the day (fewer meals, or dinner when "3 meals + 2 snacks" ends) - its ✓ of today goes with it
async function nmUncheckRemoved(s) {
    const prevHidden = nmHiddenSlots();
    const gone = (s.hidden || []).filter(slot => !prevHidden.includes(slot));
    if (nmThreeMode() && !s.three) gone.push('meal3');
    for (const slot of gone) if (nmTodayCheckins[slot]) await nmUncheck(slot);
}
// מה שנשמר בפרופיל: הארוחות שהוסרו, הסדר לפי השעות, ושנשאל
function nmTimesProfileRow() {
    const s = nmTimes;
    const all = nmAllSlots(s.three);
    const order = all.slice().sort((a, b) => String(s.times[a] || '').localeCompare(String(s.times[b] || '')) || all.indexOf(a) - all.indexOf(b));
    const row = { hidden_slots: nmHiddenSlotsValue(s.hidden, s.dessert, s.noTimes, s.naming || 'day', !!s.three), meal_order: order.join(','), meal_times_set_at: new Date().toISOString() };
    if (!s.noTimes && s.mode === 'routine' && nmTimesHideIds(s).length && s.hide) row.routine_meals_checked = true;
    // 5 ארוחות מחוץ לשאלון: "משהו קטן בערב" נשמר יחד עם השאר (בשאלון זה עובר דרך nmQuiz.late)
    if (!nmQuiz && s.late && s.late !== nmLateChoice()) row.late_choice = s.late;
    return row;
}
// אחרי שהפרופיל נשמר: השעות לכל הארוחות, והסתרת הארוחות מהשגרה (אם נבחר) - כדי שלא יופיעו פעמיים
async function nmTimesApplyAfterSave(s) {
    await nmSyncReminders({ times: s.times });
    // ✅ שעות מהשגרה - בסוף מאשרים את הקלוריות מול המשתמש (nmMaybeKcalConfirm)
    if (!s.noTimes && s.mode === 'routine' && (s.routineAll || s.found || []).length) { try { localStorage.setItem(nmKcalConfirmKey(), 'pending'); } catch {} }
    const hideIds = nmTimesHideIds(s);
    if (!s.noTimes && s.mode === 'routine' && hideIds.length && s.hide) {
        await supabaseClient.from('routine_items').update({ hidden_by_new_me: true }).eq('user_id', currentUserId).in('id', hideIds);
        // ✓ ארוחות מהשגרה - הסנכרון דולק, כדי שהארוחות (עם הקלוריות) יופיעו במקום הפריטים
        if (!nmRoutineSyncOn()) {
            const { error } = await supabaseClient.from('new_me_profile').update({ routine_sync: true, updated_at: new Date().toISOString() }).eq('user_id', currentUserId);
            if (!error) nmProfile.routine_sync = true;
        }
    }
}
function nmOpenMealTimes(opts = {}) {
    if (!nmProfile) return;
    nmTimesStart(opts);
    const firstTime = !!opts.firstTime;
    const ov = nmOpenSheet(`
        <h4>🕐 ${nmEsc(t('nm_times_title'))}</h4>
        <div id="nm-times-box">${nmTimesBodyHtml()}</div>
        ${typeof naiTimesBtnHtml === 'function' && !firstTime ? naiTimesBtnHtml() : ''}
        <button type="button" class="nm-btn-primary" data-save disabled>${nmEsc(t('save_generic'))}</button>
        <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t(firstTime ? 'nm_times_later' : 'close_btn'))}</button>`, 'nm-times-sheet', () => { nmTimes = null; if (firstTime) nmTimesMarkAsked(); });
    ov.querySelector('[data-save]').addEventListener('click', async e => {
        const s = nmTimes;
        if (!s || !s.mode) return;
        const btn = e.currentTarget;
        btn.disabled = true;
        // ארוחה שיוצאת מהתפריט וכבר סומנה ✓ היום - הסימון יורד איתה (כמו בהסרת ארוחה)
        await nmUncheckRemoved(s);
        const row = nmTimesProfileRow();
        const { error } = await supabaseClient.from('new_me_profile').update({ ...row, updated_at: new Date().toISOString() }).eq('user_id', currentUserId);
        if (error) { btn.disabled = false; showAppToast(t('nm_save_error'), 'error'); return; }
        Object.assign(nmProfile, row);
        await nmTimesApplyAfterSave(s);
        ov.remove();
        nmTimes = null;
        showAppToast(t('nm_times_saved'));
        await nmLoadToday();
        nmRenderView(nmRoot());
        nmRenderHomeTile();
        if (typeof loadTodayTasks === 'function') loadTodayTasks();
        nmMaybeKcalConfirm();
    });
}
// פעם אחת, למי שכבר באמצע New Me: כשבשגרה יש ארוחות - יש מה לסנכרן, אז שואלים. בלי ארוחות בשגרה השעות נשארות
// כמו שהן (בשאלון זה שלב קבוע, ותמיד אפשר מההגדרות של New Me)
async function nmMaybeAskMealTimes() {
    const { items } = await nmRoutineMealTimes();
    // גם בלוק אוכל בשגרה (בלי מילים של ארוחה) הוא סיבה לשאול
    const has = items.length > 0 || !!(await nmRoutineFoodBlock().catch(() => null));
    if (!has || document.querySelector('.nm-sheet-overlay, .sr-reveal')) { if (!has && !nmProfile.routine_meals_checked) nmCheckRoutineMeals(); return; }
    nmOpenMealTimes({ firstTime: true });
}
// ✨ העולם הקסום (לפי בקשה מפורשת, 2026-10-13: "בתוך המשחק שיהיה פחות מעצבן ואז יצבע את הכל כמו שצובעים עם מברשת"): 5 ערכות
// הנושא הקסומות של New Me. נגיעה בערכה - מברשת של נצנצים צובעת את כל החלון בה (magicPaintTheme ב-app.js)
function nmOpenMagicPicker(invite) {
    if (typeof MAGIC_COLOR_THEMES === 'undefined') return null;
    const cur = currentColorThemeName();
    const tiles = MAGIC_COLOR_THEMES.map(k => `<button type="button" class="nm-magic-tile${cur === k ? ' selected' : ''}" data-theme="${k}" data-color-theme="${k}" aria-pressed="${cur === k}"><span class="home-theme-pattern" aria-hidden="true"></span><span class="nm-magic-name">${nmEsc(t(k + '_name'))}</span></button>`).join('');
    // 🎨 מההגדרות של New Me (לפי בקשה מפורשת, 2026-10-14: "שיהיה אפשר לשנות את הצבעים בהגדרות של המשחק בתוך הNEW ME"):
    // מתחת לעולמות הקסומים - כל שאר הצבעים של האפליקציה (New Me כולל את הפרימיום), אותן דוגמיות כמו בהגדרות
    const seen = new Set(MAGIC_COLOR_THEMES);
    const swatches = invite ? '' : [...document.querySelectorAll('.theme-swatch[data-theme]')].filter(s => !seen.has(s.dataset.theme) && seen.add(s.dataset.theme)).map(s => {
        const k = s.dataset.theme;
        const name = s.getAttribute('title') || k;
        return `<button type="button" class="${nmEsc(String(s.className).replace(/\bselected\b/g, '').trim())}${cur === k ? ' selected' : ''}" data-theme="${nmEsc(k)}" title="${nmEsc(name)}" aria-label="${nmEsc(name)}" aria-pressed="${cur === k}"></button>`;
    }).join('');
    const ov = nmOpenSheet(`
        <h4 class="nm-magic-title">${SPARK_ICON} ${nmEsc(t('magic_picker_title'))}</h4>
        <div class="nm-magic-grid">${tiles}</div>
        ${swatches ? `<div class="nm-colors-grid" role="group" aria-label="${nmEsc(t('nm_settings_colors'))}">${swatches}</div>` : ''}
        ${invite ? `<button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('magic_not_now'))}</button>` : ''}`, 'nm-magic-sheet', invite ? () => nmMarkMagicOffered() : null);
    ov.querySelectorAll('.nm-magic-tile, .nm-colors-grid .theme-swatch').forEach(b => b.addEventListener('click', () => {
        ov.remove();
        nmMarkMagicOffered();
        selectColorTheme(b.dataset.theme);
    }));
    return ov;
}
function nmMagicOfferKey() { return `weekwise_magic_offered_${currentUserId}`; }
function nmMarkMagicOffered() { try { localStorage.setItem(nmMagicOfferKey(), '1'); } catch {} }
// פעם אחת (גם מיד אחרי הקנייה, כשנכנסים ל-New Me): הזמנה לבחור עולם קסום - במקום החלפה אוטומטית
function nmMaybeOfferMagic() {
    if (!hasNewMe || typeof MAGIC_COLOR_THEMES === 'undefined' || isMagicColorTheme(currentColorThemeName())) return false;
    let seen = false;
    try { seen = localStorage.getItem(nmMagicOfferKey()) === '1'; } catch {}
    if (seen || nmQuiz || document.querySelector('.nm-sheet-overlay, .sr-reveal, .app-tour-layer, .magic-paint, .nm1-stage')) return false;
    nmOpenMagicPicker(true);
    return true;
}
async function nmTimesMarkAsked() {
    if (!nmProfile || nmProfile.meal_times_set_at) return;
    nmProfile.meal_times_set_at = new Date().toISOString();
    await supabaseClient.from('new_me_profile').update({ meal_times_set_at: nmProfile.meal_times_set_at, updated_at: new Date().toISOString() }).eq('user_id', currentUserId);
}

// 21:00 is the place after the meals (5, or 6 with "3 meals + 2 snacks") - found by its slot
function nmLateRow() { return nmReminders.find(r => r.slot === 'late') || null; }
function nmLateTime() { const r = nmLateRow(); return (r && r.time) || NEW_ME_LATE_TIME; }
// השם של הארוחה לפי המקום שלה בסדר המקורי (בוקר / צהריים / נשנוש / ערב קלה) - לא זז כשגוררים
function nmSlotName(slot, style) {
    // 🏷️ סגנון שמות אחר (ר' NM_NAME_STYLES) - ארוחה ראשונה / א׳ / אנרגיה #1 / מרכזית 1
    const st = style || nmNaming();
    if (st !== 'day') { const styled = nmStyledName(slot, st); if (styled) return styled; }
    // "2 ארוחות + נשנוש" (לפי בקשה מפורשת, 2026-10-14): שתי הארוחות הן ארוחת צהריים וארוחת ערב
    if (nmDessertActive()) { if (slot === 'meal1') return t('nm_pos_3'); if (slot === 'meal2') return t('nm_pos_evening'); return t('nm_pos_dessert'); }
    if (nmTwoMeals()) { if (slot === 'meal1') return t('nm_pos_3'); if (slot === 'meal2') return t('nm_pos_evening'); }
    // 3 ארוחות + 2 נשנושים: בוקר, נשנוש, צהריים, נשנוש, ארוחת ערב
    if (slot === 'meal3') return t('nm_pos_evening');
    if (nmThreeActive() && slot === 'snack2') return t('nm_pos_2');
    return nmPosName(Math.max(0, NEW_ME_DEFAULT_ORDER.indexOf(slot)));
}
// המבנה "2 ארוחות + נשנוש" (רק הארוחה של הערב הקל ירדה) - בשאלון / בחלון השעות לפי מה שנבחר שם
// the two main meals are lunch and dinner: "2 meals + a snack" (only snack2 hidden) and "just 2 meals" (both snacks hidden)
function nmTwoMeals(hidden) { const d = nmDraft(); const h = hidden || (d ? d.hidden : nmHiddenSlots()); return h.includes('snack2') && h.every(s => s === 'snack1' || s === 'snack2'); }
// ארוחות שהוסרו מהתפריט (למשל 3 ארוחות במקום 4) - לפי בקשה מפורשת. ארוחה שהוסרה שומרת על
// המיקום שלה ביום (השם לפי שעת היום לא זז), והקלוריות שלה פנויות למילוי עד סך התוכנית
// לפחות 3 ארוחות ביום (לפי בקשה מפורשת: "תוריד את ה2 ארוחות")
const NEW_ME_MIN_MEALS = 3;
function nmHiddenSlots() { return String((nmProfile && nmProfile.hidden_slots) || '').split(',').filter(s => NEW_ME_SLOTS.includes(s)); }
function nmActiveOrder() { const hidden = nmHiddenSlots(); return nmOrder().filter(s => !hidden.includes(s)); }
// סדר חדש של הארוחות הפעילות → סדר מלא: הארוחות שהוסרו נשארות במקומן
function nmComposeOrder(active) { const hidden = nmHiddenSlots(); const queue = active.slice(); return nmOrder().map(s => (hidden.includes(s) ? s : queue.shift())); }
// כמה ארוחות צריך לסמן כדי שהיום ייחשב "טוב" - 3, או כולן כשיש פחות
function nmGoodDayChecks() { return Math.min(3, nmActiveOrder().length); }
// God Mode - נפתח למי שסיים/ה את כל האתגרים (ר' "אתגרים" למטה); עד אז false

// מה ש-New Me זוכר במכשיר (סיור שנראה, הזמנות חד-פעמיות, היומן בתפריט) - נמחק כשאין עדיין פרופיל, כך שמי שמתחיל/ה
// מחדש רואה הכול כמו בפעם הראשונה (המפתחות, המחשב וההעדפות של החדר - ר' roomLoad)
function nmClearLocalFlags() {
    const keys = ['weekwise_nm_tour_seen', 'weekwise_nm_me1_intro_seen', 'weekwise_nm_ch_seen_ended', 'weekwise_nm_ch_suggest_hidden', 'weekwise_nm_photo_nudge_week', 'weekwise_nm_photo_nudge_month'];
    if (currentUserId) keys.push(nmMagicOfferKey(), nmDiaryMenuKey());
    try { keys.forEach(k => localStorage.removeItem(k)); } catch {}
    if (typeof updateDiaryMenuItem === 'function') updateDiaryMenuItem();
}
async function renderNewMe() {
    const root = nmRoot();
    if (!root) return;
    // 🔧 הכפתור הקטן של המפתחת בתחתית (נעילה / "קנייה") - רק בחשבון הפיתוח
    if (typeof devRenderNewMePill === 'function') devRenderNewMePill();
    if (!hasNewMe) {
        const sec = document.getElementById('new-me-section');
        if (sec) sec.classList.remove('nm-hall-mode');
        nmRenderSales(root);
        if (typeof roomRenderDevKeys === 'function') roomRenderDevKeys();
        return;
    }
    if (!nmProfileLoaded) {
        root.innerHTML = '<div class="nm-loading"></div>';
        const { data } = await supabaseClient.from('new_me_profile').select('*').eq('user_id', currentUserId).maybeSingle();
        nmProfile = data || null;
        nmProfileLoaded = true;
        // אין עדיין פרופיל = מתחילים מההתחלה, גם במכשיר (לפי בקשה מפורשת, 2026-10-14: "תעשה כאילו אני משתמשת חדשה")
        if (!nmProfile) nmClearLocalFlags();
    }
    // יצאו מהאפליקציה באמצע השאלון (לפי בקשה מפורשת, 2026-10-20: "אם מישהי בטעות יוצאת מהאפליקציה ולא סיימה את אחד השלבים...
    // זה יחזיר אותה לאותו מקום והme1 שואל שנמשיך? בהתלהבות") - חוזרים לאותו שלב, ו-Me1 שואל אם ממשיכים
    let resumed = false;
    const fromOutside = !!window.nmEnterFromOutside;
    window.nmEnterFromOutside = false;
    // the questionnaire is still in memory (left with "back to home" and came in again) - the same "continue from here?"
    if (nmQuiz && fromOutside && !nmQuiz.menuOnly && !nmQuiz.fromSettings && (nmQuiz.step > 0 || nmQuiz.agreed)) resumed = true;
    if (!nmQuiz) {
        const draft = nmQuizLoadDraft();
        if (draft && (!nmProfile || draft.q.fresh)) {
            nmStartQuiz(false, !!draft.q.fresh); Object.assign(nmQuiz, draft.q); nmTimes = draft.times || null; resumed = true;
            // the steps changed (12-20: 'fit' + 'likes') - back to the same step by its name
            const at = nmQuizSteps().indexOf(draft.stepId || ['agree', 'about', 'plan', 'free', 'times', 'names', 'menu'][draft.q.step]);
            if (at >= 0) nmQuiz.step = at; else if (nmQuiz.step >= nmQuizTotal()) nmQuiz.step = 0;
        }
    }
    if (!nmProfile || nmQuiz) {
        // השאלון לא במסדרון - בלי הכפתורים של המשחק מעליו (גם ב"קנייה" של מנהלת המוצר, כשכבר יש תוכנית)
        const sec = document.getElementById('new-me-section');
        if (sec) sec.classList.remove('nm-hall-mode');
        if (!nmQuiz) nmStartQuiz();
        nmRenderQuiz(root);
        if (resumed && typeof nm1Resume === 'function') nm1Resume('quiz');
        // ✨ Me1 פותח את הכניסה לעולם החדש (new-me-game.js)
        else if (typeof nm1MaybeIntro === 'function') nm1MaybeIntro();
        return;
    }
    if (nmView === 'menu' || nmView === 'tips') nmView = 'home';
    await Promise.all([nmLoadToday(), nmLoadJourney(), nmLoadChallenges(), typeof roomLoad === 'function' ? roomLoad() : null]);
    nmRenderView(root);
    // ✨ סיימו את השאלון בפעם הראשונה - Me1 שמח, ומשם לסיור (new-me-game.js)
    if (typeof nm1JoyPending !== 'undefined' && nm1JoyPending) { nm1JoyPending = false; nm1Joy(); }
    // הסיור נקטע באמצע (או שיצאו לפני שהתחיל) - Me1 שואל אם ממשיכים
    else if (nmTourPending() && !(typeof appTourActive !== 'undefined' && appTourActive) && typeof nm1Resume === 'function') nm1Resume('tour');
    // בזמן הכניסה (Me1, הסיור, הלב) - בלי חגיגות שלא קשורות אליה (לפי בקשה מפורשת, 2026-10-20: "והכניסה לא תראה עברתי אתגר זה
    // לא קשור"); הן מחכות לכניסה הבאה
    const entryBusy = !!document.querySelector('.nm1-stage') || nmTourPending() || (typeof appTourActive !== 'undefined' && appTourActive);
    if (!entryBusy) nmAwardBadges();
    if (nmProfile.reminders_on) nmSyncReminders();
    nmMaybeAutoTour();
    if (typeof roomRenderDevKeys === 'function') roomRenderDevKeys();
    if (entryBusy) return;
    // החדר הסודי: מפתח חדש שעוד לא נחשף (למשל היום השלישי עם New Me) + כפתור המפתח של מנהלת המוצר
    if (typeof roomCheckNewKeys === 'function') roomCheckNewKeys();
    // 📖 המעבר הראשון למקום הבא במפה פותח את יומן החלומות מזכוכית (dream-journal.js) - פעם אחת, עם זיקוקים, הסבר וסיור קצר
    if (typeof djGlassCheck === 'function') setTimeout(djGlassCheck, 2500);
    // ✅ סיכום הקלוריות אחרי ששעות הארוחות חוברו לשגרה (סעיף 19)
    if (nmMaybeKcalConfirm()) return;
    // ✨ העולם הקסום - הזמנה חד-פעמית לבחור ערכה קסומה (במקום החלפה אוטומטית אחרי הקנייה)
    if (nmMaybeOfferMagic()) return;
    // שעות האוכל - שואלים פעם אחת (מהשגרה, או כמה ארוחות ומתי); ואחר כך, אם צריך, אם להסתיר ארוחות מהשגרה
    if (!nmProfile.meal_times_set_at) nmMaybeAskMealTimes();
    else if (!nmProfile.routine_meals_checked) nmCheckRoutineMeals();
    // 📅 פעם אחת: להכניס את התפריט לציר היום? (מי שמילא את השאלון אחרי 2026-12-08 כבר ענה שם)
    else nmMaybeAskTimeline();
}

// ---------- מכירה ----------
// לפי בקשה מפורשת: "תמציתי, שהכל יהיה שם ויהיה רשום הכל, שידעו למה הם משלמים... שיראה מקצועי".
// כותרת, שני מסלולים (לכל החיים / חודשי) וכפתור, "מה מקבלים" בשלוש קבוצות, איך זה עובד (3 שלבים),
// שאלות קצרות וכפתור שוב (ההצצה ליום ירדה - לפי בקשה מפורשת: "ההצצה הזו גרועה תמחוק אותה"). המחירים עצמם נקבעים ב-Lemon Squeezy - כאן רק התוויות שמוצגות
// מאז 2026-10-13 New Me כולל את כל הפרימיום ("פרימיום + משחק התקדמות"), ולכן מעל מחיר הפרימיום (8.99 לחודש) -
// לפי אישור מפורש: 11.99 לחודש / 99.99 לכל החיים (ב-Lemon Squeezy: אותם מוצרים, אותם מזהים)
// מחירים מ-2026-11-07 (לפי החלטה מפורשת): $7.99 לחודש, $69.99 לכל החיים.
// מסלול שנתי ירד ב-2026-11-08 לפי בקשה מפורשת ("מסלול שנתי לא צריך כרגע תמחוק")
// לכל החיים: $299 מ-2026-12-08 (החלטה מפורשת, "לכל החיים תעשה 299 דולר") - הוא כולל את ה-AI של הפרימיום לתמיד
// מאותו ערב (החלטה מפורשת): "תשלום אחד" ב-$149.99 - פתוח לתמיד, ו-AI בנפרד: 2,000 פעולות שלא פגות, ואחריהן תוספות.
// ב-Lemon Squeezy: אותו מוצר ואותו מזהה, בשם "NOT10 Nourish+ One-Time". המפתח 'life' נשאר כדי לא לשבור קישורים ונתונים.
const NEW_ME_PRICES = { life: '$149.99', monthly: '$7.99' };
let nmSalesPlan = 'life';
function nmBuyLabel(plan) {
    if (plan === 'monthly') return t('nm_buy_btn_monthly').replace('{price}', NEW_ME_PRICES.monthly);
    return t('nm_buy_btn_price').replace('{price}', NEW_ME_PRICES.life);
}
function nmPlanOptionsHtml() {
    const opt = (plan, name, price, per, sub, badge) => `
        <button type="button" role="radio" aria-checked="${nmSalesPlan === plan}" class="nm-plan-opt${nmSalesPlan === plan ? ' selected' : ''}" data-plan="${plan}" onclick="nmPickSalesPlan('${plan}')">
            ${badge ? `<span class="nm-plan-badge">${nmEsc(badge)}</span>` : ''}
            <span class="nm-plan-name">${nmEsc(name)}</span>
            <span class="nm-plan-price"><bdi dir="ltr">${price}</bdi>${per ? `<small>${nmEsc(per)}</small>` : ''}</span>
            <span class="nm-plan-sub">${nmEsc(sub)}</span>
        </button>`;
    return `<div class="nm-plans" role="radiogroup" aria-label="${nmEsc(t('nm_bill_title'))}">
        ${opt('life', t('nm_plan_life'), NEW_ME_PRICES.life, '', t('nm_plan_life_sub'), t('nm_plan_best'))}
        ${opt('monthly', t('nm_plan_monthly'), NEW_ME_PRICES.monthly, t('nm_plan_per_month'), t('nm_plan_monthly_sub'), '')}
    </div>`;
}
// בחירת מסלול: מעדכנים במקום (בלי לצייר מחדש - שהגלילה והשאלות הפתוחות יישארו)
function nmPickSalesPlan(plan) {
    nmSalesPlan = plan === 'monthly' ? 'monthly' : 'life';
    document.querySelectorAll('#new-me-root .nm-plan-opt').forEach(b => {
        const on = b.dataset.plan === nmSalesPlan;
        b.classList.toggle('selected', on);
        b.setAttribute('aria-checked', String(on));
    });
    document.querySelectorAll('#new-me-root .nm-buy-btn').forEach(b => { if (!b.disabled) b.textContent = nmBuyLabel(nmSalesPlan); });
}
// רק מה שיש ב-Nourish+ בלבד (בקשתה 2026-12-18: "מה שיש בפרימיום לא צריך להיות בנוריש") - ארוחות שמורות, AI, אימונים, מעקב משקל
// והסנכרון עם "היום שלי" ירדו מהרשימה; מה שבפרימיום מסוכם בשורה "כולל את כל הפרימיום". נוספה מפת העולם
const NEW_ME_SALES_GROUPS = [
    ['nm_sales_g_menu', ['nm_sales_f1', 'nm_sales_f15', 'nm_sales_f5', 'nm_sales_f8', 'nm_sales_f6', 'nm_sales_f4']],
    ['nm_sales_g_track', ['nm_sales_f2', 'nm_sales_f10', 'nm_sales_f11', 'nm_sales_f3']],
    // nm_sales_f19 = the talk with Sky every two weeks (2026-12-26), right after Sky
    ['nm_sales_g_journey', ['nm_sales_f17', 'nm_sales_f12', 'nm_sales_f16', 'nm_sales_f19', 'nm_sales_f7', 'nm_sales_f18', 'nm_sales_f13', 'nm_sales_f14']],
];
// "תפריט גמיש" בולט עם זוהר עדין - כדי שיבינו אותו (בקשתה 2026-12-12: "שיהיה יותר ברור וגם שיהיה זוהר קצת")
const NEW_ME_SALES_GLOW = ['nm_sales_f8'];
// 🎬 הסרטון הקצר ו"ככה מחליפים ארוחה" ירדו מהעמוד (בקשתה 2026-12-17: "את הסרטון קצר תמחק בנוריש וגם את התמונה ששמתי כי יש
// את זה אצלנו בפרימיום (את הסרטון אולי נחזיר אבל אני קודם רוצה לעצב את הנוריש מחדש"). קוד הסרטון נשאר למטה (nmTrailerHtml /
// nmTrailerInit) למקרה שיחזור. Sky - שורה אחת בלי תמונה, שיישאר מסתורי ("ואל תוסיף עוד תמונה שלו שיהיה מסתורי").
// 2026-12-20: סרטון חדש (קובץ וידאו עם קריינות וכתוביות) מתחת לכותרת - nmSalesVideoHtml למטה
function nmRenderSales(root) {
    const buy = `<button type="button" class="nm-btn-primary nm-buy-btn" onclick="submitNewMePurchase(this)">${nmEsc(nmBuyLabel(nmSalesPlan))}</button>`;
    root.innerHTML = `
        <div class="nm-sales">
            <div class="nm-hero">
                <div class="nm-hero-eyebrow">${NM_ICON_SVG} ${NM_NAME}</div>
                <h2 class="nm-hero-title">${nmEsc(t('nm_sales_title'))}</h2>
                <p class="nm-hero-sub">${nmEsc(t('nm_sales_subtitle'))}</p>
                <p class="nm-hero-sky">${nmEsc(t('nm_sales_sky'))}</p>
                <span class="nm-sales-premium">${nmEsc(t('nm_sales_premium'))}</span>
            </div>
            ${nmSalesVideoHtml()}
            <section class="nm-sales-card">
                <h3>${nmEsc(t('nm_sales_inc_title'))}</h3>
                ${NEW_ME_SALES_GROUPS.map(([g, items]) => `
                    <div class="nm-sales-group">
                        <div class="nm-sales-group-title">${nmEsc(t(g))}</div>
                        <ul class="nm-features">${items.map(k => `<li${NEW_ME_SALES_GLOW.includes(k) ? ' class="is-glow"' : ''}>${nmEsc(t(k))}</li>`).join('')}</ul>
                    </div>`).join('')}
            </section>
            <!-- the two ways to pay come after what is bought, not right under the video (her ask 2026-12-22: "that it won't get
                 in the way of watching the video") -->
            <div class="nm-sales-pay">
                ${nmPlanOptionsHtml()}
                ${buy}
                <p class="nm-sales-trust">${nmEsc(t('nm_sales_trust'))}</p>
            </div>
            <section class="nm-sales-card">
                <h3>${nmEsc(t('nm_sales_how_title'))}</h3>
                <ol class="nm-sales-steps">${[1, 2, 3].map(i => `<li><span class="nm-step-num" aria-hidden="true">${nmFmt(i)}</span><span>${nmEsc(t('nm_sales_how' + i))}</span></li>`).join('')}</ol>
            </section>
            <!-- בלי "זה מתאים לי?" (לפי בקשה מפורשת, 2026-10-22: "לפני שקונים למחוק את הלמי זה מתאים והכל") -->
            <section class="nm-sales-card nm-sales-faq">
                ${[1, 2].map(i => `<details><summary>${nmEsc(t('nm_sales_q' + i))}</summary><p>${nmEsc(t('nm_sales_a' + i).replace('{monthly}', NEW_ME_PRICES.monthly).replace('{life}', NEW_ME_PRICES.life))}</p></details>`).join('')}
            </section>
            ${buy}
            <!-- "לא ייעוץ רפואי" לפני הקנייה - שורה קטנה בתחתית (אושר 2026-10-29), הטקסט של "זה מתאים לי?" שנמחקה -->
            <p class="nm-sales-medical">${nmEsc(t('nm_sales_a3'))}</p>
        </div>`;
    nmSalesVideoBind(root);
}

// 🎬 הסרטון של Nourish+ בעמוד המכירה (בקשתה 2026-12-19: "הכוונה שהנוריש יהיה בדף מכירה הסרטון כן - מקסימום נשנה אותו
// אבל תכין ותעלה"; "עם הפרטים הטובים וההתקדמות", ואתגר עם חבר בכמה מילים). כדקה, אותו קול כמו סרטון ההדרכה, בלי Sky
// בתמונה (שיישאר מסתורי) ובלי מה שמאחורי הדלתות. הכתוביות בשפת האפליקציה (video/nourish-subs/<lang>.vtt, 33 שפות).
// הקובץ נטען רק כשמנגנים (preload="none"), ונעצר כשהעמוד כבר לא נראה (מעבר למסך אחר)
// v3 (her notes 12-20): shorter, what you like to eat, the map + a room, the dream journal, ending on food + dreams; subtitles UNDER the video
const NM_SALES_VIDEO_V = 6;
function nmSalesVideoLang() { return typeof videoGuideLang === 'function' ? videoGuideLang() : 'en'; }
function nmSalesVideoHtml() {
    const v = NM_SALES_VIDEO_V, lang = nmSalesVideoLang();
    return `
        <div class="nm-sales-video">
            <video class="nm-sales-video-player" playsinline controls preload="none" poster="video/nourish-poster.jpg?v=${v}" src="video/nourish.mp4?v=${v}" aria-label="NOT10 Nourish+">
                <track kind="subtitles" srclang="${lang}" label="${lang.toUpperCase()}" src="video/nourish-subs/${lang}.vtt?v=${v}" default>
            </video>
            <div class="vid-caps is-empty" aria-hidden="true"></div>
        </div>`;
}
function nmSalesVideoBind(root) {
    const v = root.querySelector('.nm-sales-video-player');
    if (!v) return;
    const lang = nmSalesVideoLang();
    // the subtitles in a box UNDER the video (video-guide.js); without it - the player's own
    if (!(typeof videoCaptionsBind === 'function' && videoCaptionsBind(v, root.querySelector('.nm-sales-video .vid-caps'), lang))) {
        const subs = () => { for (const tr of v.textTracks) tr.mode = tr.language === lang ? 'showing' : 'disabled'; };
        v.addEventListener('loadedmetadata', subs);
        v.addEventListener('play', subs);
    }
    if (typeof IntersectionObserver === 'function') {
        new IntersectionObserver(list => { if (list.some(e => !e.isIntersecting) && !v.paused) v.pause(); }).observe(v);
    }
}

// ---------- 🎬 סרטון קצר בעמוד הקנייה ----------
// לפי בקשה מפורשת (2026-10-11): "סרטון קצר של מה שקורה ב-NEW ME לפני שקונים". לא קובץ וידאו: אותו ציור של
// המסדרון (nmhSceneSvg) עם "מצלמה" שזזה, אצבע שנוגעת וכתוביות בשפה של המשתמש - כך הוא תמיד נראה בדיוק כמו
// New Me, בכל 33 השפות. מתנגן לבד פעם אחת כשרואים אותו (לא כשמבקשים פחות תנועה), נגיעה עוצרת וממשיכה, ובסוף
// "לצפות שוב". מה שמאחורי הדלתות לא מוצג - זה נשאר הפתעה
const NMT_SCENES = [4800, 5200, 4800, 4600, 4000, 3000];
const NMT_TOTAL = NMT_SCENES.reduce((a, b) => a + b, 0);
const NMT_FRAME_H = 540;   // גובה החלון ביחידות של הציור (הרוחב 390)
const NMT_PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
const NMT_REPLAY_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.5v4h4"/></svg>';
let nmt = null;
function nmtKcal(i) { return NEW_ME_PLANS[1300][NEW_ME_DEFAULT_ORDER[i]].options.A.kcal; }
// השלבים: [מתי (מ"ש), מה משתנה]. כל שלב קובע עד הסוף את החלקים שהוא נוגע בהם, כך שאפשר גם לקפוץ לכל רגע
function nmtSteps() {
    const k1 = nmtKcal(0), k2 = nmtKcal(1);
    return [
        [0, { cap: 1, cam: 'top', lit: 0, fresh: -1, keys: 0, door: false, quiz: 'plans', bag: false, ch: null, fly: null, spark: false, end: false, kcal: null, finger: null }],
        [900, { finger: { el: '[data-nmt-plan="1300"]' } }],
        [1500, { finger: { el: '[data-nmt-plan="1300"]', tap: true }, quiz: 'picked' }],
        [2300, { quiz: 'menu', finger: null }],
        [4400, { quiz: null }],
        [4800, { cap: 2, finger: { lamp: 0 } }],
        [5500, { finger: { lamp: 0, tap: true }, lit: 1, fresh: 0, kcal: k1 }],
        [6900, { finger: { lamp: 1 } }],
        [7500, { finger: { lamp: 1, tap: true }, lit: 2, fresh: 1, kcal: k1 + k2 }],
        [9000, { finger: null }],
        [10000, { cap: 3, cam: 'bag', kcal: null, fresh: -1 }],
        [11100, { finger: { scene: [300, 772] } }],
        [11700, { finger: { scene: [300, 772], tap: true }, bag: true }],
        [12300, { finger: null }],
        [14300, { bag: false }],
        [14800, { cap: 4, ch: 0 }],
        ...[1, 2, 3, 4, 5, 6, 7].map(n => [15000 + n * 200, { ch: n }]),
        [16700, { ch: 'done' }],
        [17200, { fly: 'go' }],
        [18100, { fly: null, keys: 1 }],
        [19000, { ch: null }],
        [19400, { cap: 5, cam: 'door' }],
        [20800, { door: true, spark: true }],
        [23400, { cap: 0, end: true, spark: false }],
    ];
}
// "המצלמה": איזה חלק של המסדרון רואים (ox/oy ביחידות הציור) ובאיזה זום
function nmtCam(name) {
    if (name === 'bag') return { ox: 0, oy: NMH_H - NMT_FRAME_H, z: 1 };
    if (name === 'door') {
        const z = 1.7, w = NMH_W / z, h = NMT_FRAME_H / z;
        return { ox: Math.min(Math.max(nmhMx(361) - w / 2, 0), NMH_W - w), oy: Math.min(Math.max(392 - h / 2, 0), NMH_H - h), z };
    }
    return { ox: 0, oy: 150, z: 1 };
}
// נקודה בציור → מיקום באחוזים בחלון, לפי המצלמה
function nmtPt(cam, x, y) { return { x: (x - cam.ox) * cam.z / NMH_W * 100, y: (y - cam.oy) * cam.z / NMT_FRAME_H * 100 }; }
function nmtArt(st, instant) {
    const lampsSvg = NMH_LAMPS.map((_, i) => nmhLampSvg(i, i < st.lit ? 'lit' : i === st.lit ? 'next' : 'off', !instant && i === st.fresh ? 'nmt-fresh' : '')).join('');
    return nmhSceneSvg({ lampsSvg, doorOpen: n => n === 1 && st.door, doorCls: n => (n === 1 && st.door && !instant ? 'nmt-fresh' : ''), roofOpen: false }) + nmhBagFrontSvg(st.keys);
}
function nmtQuizHtml(mode) {
    if (mode === 'menu') {
        return `<div class="nmt-menu">${NEW_ME_DEFAULT_ORDER.map((slot, i) => `<div class="nmt-menu-row" style="--i:${i}"><bdi dir="ltr" class="nmt-menu-time">${nmEsc(NEW_ME_REMINDER_DEFAULTS[i] || '')}</bdi><span class="nmt-menu-name"><b>${nmEsc(nmPosName(i))}</b><small>${nmEsc(nmOptText(1300, slot, 'A', true))}</small></span><bdi dir="ltr" class="nmt-menu-kcal">~${nmFmt(nmtKcal(i))}</bdi></div>`).join('')}</div>`;
    }
    return `<div class="nmt-plans">${[1300, 1500].map(p => `<span class="nmt-plan${mode === 'picked' && p === 1300 ? ' is-on' : ''}" data-nmt-plan="${p}"><b>${nmFmt(p)}</b><small>${nmEsc(t('calories_unit'))}</small></span>`).join('')}</div>`;
}
function nmTrailerHtml() {
    const dots = [1, 2, 3, 4, 5, 6, 7].map(() => '<i></i>').join('');
    const rows = NEW_ME_DEFAULT_ORDER.map((_, i) => `<div class="nmt-bag-row${i < 2 ? ' is-done' : ''}"><span class="nmt-bag-lamp" aria-hidden="true"></span><span class="nmt-bag-name">${nmEsc(nmPosName(i))}</span><span class="nmt-bag-check">${i < 2 ? '✓' : ''}</span></div>`).join('');
    return `
        <section class="nmt">
            <div class="nmt-frame" role="button" tabindex="0" aria-label="${nmEsc(t('nm_trailer_play'))}">
                <div class="nmt-stage"><div class="nmt-art"></div></div>
                <div class="nmt-kcal" aria-hidden="true"></div>
                <div class="nmt-card nmt-quiz" aria-hidden="true"></div>
                <div class="nmt-card nmt-bagsheet" aria-hidden="true">${rows}<div class="nmt-bag-extra"><span>💧 ${nmEsc(t('myday_water'))} <bdi dir="ltr">6/8</bdi></span><span>🛒 ${nmEsc(t('nm_tile_shop'))}</span></div></div>
                <div class="nmt-card nmt-challenge" aria-hidden="true"><span class="nmt-ch-title">🔥 ${nmEsc(t('nm_tile_challenges'))}</span><span class="nmt-ch-dots">${dots}</span><span class="nmt-ch-done">✓</span></div>
                <span class="nmt-keyfly" aria-hidden="true">${nmhKeySvg('#ffd27a')}</span>
                <div class="nmt-spark" aria-hidden="true">${[0, 1, 2, 3, 4, 5].map(i => `<i style="--d:${(i * 0.27).toFixed(2)}"></i>`).join('')}</div>
                <div class="nmt-end" aria-hidden="true"><span class="nmt-end-mark">${NM_ICON_SVG}</span><b>${NM_NAME}</b><span class="nmt-end-line">${nmEsc(t('nm_trailer_end'))}</span></div>
                <span class="nmt-finger" aria-hidden="true"></span>
                <div class="nmt-bars" aria-hidden="true">${NMT_SCENES.map(() => '<span><i></i></span>').join('')}</div>
                <p class="nmt-cap" aria-live="polite"></p>
                <span class="nmt-play" aria-hidden="true"></span>
            </div>
        </section>`;
}
function nmTrailerInit(el) {
    if (!el) return;
    if (nmt && nmt.raf) cancelAnimationFrame(nmt.raf);
    nmt = { el, st: {}, t: 0, idx: 0, steps: nmtSteps(), playing: false, started: false, played: false, last: 0, raf: null };
    // הניצוצות ליד הדלת (המצלמה של הדלת קבועה)
    const cam = nmtCam('door');
    el.querySelectorAll('.nmt-spark i').forEach((s, i) => {
        const [dx, dy] = [[-16, -64], [14, -34], [-12, 6], [18, 34], [-20, 64], [6, -92]][i];
        const p = nmtPt(cam, nmhMx(361) + dx, 392 + dy);
        s.style.left = `${p.x.toFixed(2)}%`;
        s.style.top = `${p.y.toFixed(2)}%`;
    });
    // התמונה לפני שמתחיל: שתי מנורות דולקות, מפתח בצרור ודלת מוארת
    nmtApply({ cap: -1, cam: 'top', lit: 2, fresh: -1, keys: 1, door: true, quiz: null, bag: false, ch: null, fly: null, spark: false, end: false, kcal: null, finger: null }, true);
    nmtButton('play');
    const frame = el.querySelector('.nmt-frame');
    frame.addEventListener('click', nmtToggle);
    frame.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); nmtToggle(); } });
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && 'IntersectionObserver' in window) {
        const io = new IntersectionObserver(entries => {
            if (!nmt || nmt.el !== el || !el.isConnected) { io.disconnect(); return; }
            if (entries.some(en => en.isIntersecting) && !nmt.played) { io.disconnect(); nmtPlay(); }
        }, { threshold: 0.6 });
        io.observe(frame);
    }
}
function nmtApply(patch, instant) {
    const prev = nmt.st;
    const st = nmt.st = { ...prev, ...patch };
    const q = s => nmt.el.querySelector(s);
    if (st.cam !== prev.cam) {
        const c = nmtCam(st.cam);
        q('.nmt-stage').style.transform = `scale(${c.z}) translate(${(-c.ox / NMH_W * 100).toFixed(3)}%, ${(-c.oy / NMH_H * 100).toFixed(3)}%)`;
    }
    if (st.lit !== prev.lit || st.keys !== prev.keys || st.door !== prev.door || st.fresh !== prev.fresh) q('.nmt-art').innerHTML = nmtArt(st, instant);
    if ('quiz' in patch) {
        const card = q('.nmt-quiz');
        if (st.quiz) card.innerHTML = nmtQuizHtml(st.quiz);
        card.classList.toggle('is-on', !!st.quiz);
    }
    if ('kcal' in patch) {
        const k = q('.nmt-kcal');
        if (st.kcal != null) k.innerHTML = `<bdi dir="ltr">${nmFmt(st.kcal)} / ${nmFmt(1300)}</bdi> ${nmEsc(t('calories_unit'))}`;
        k.classList.toggle('is-on', st.kcal != null);
    }
    if ('bag' in patch) q('.nmt-bagsheet').classList.toggle('is-on', !!st.bag);
    if ('ch' in patch) {
        const card = q('.nmt-challenge');
        card.classList.toggle('is-on', st.ch != null);
        card.classList.toggle('is-done', st.ch === 'done');
        card.querySelectorAll('.nmt-ch-dots i').forEach((d, i) => d.classList.toggle('on', st.ch === 'done' || (typeof st.ch === 'number' && i < st.ch)));
    }
    if ('fly' in patch) nmtFly(!!st.fly && !instant);
    if ('spark' in patch) q('.nmt-spark').classList.toggle('is-on', !!st.spark);
    if ('end' in patch) q('.nmt-end').classList.toggle('is-on', !!st.end);
    if ('cap' in patch) {
        const cap = q('.nmt-cap');
        cap.textContent = st.cap === -1 ? t('nm_trailer_label') : st.cap > 0 ? t(`nm_trailer_c${st.cap}`) : '';
        if (!instant && cap.textContent) { cap.classList.remove('is-new'); void cap.offsetWidth; cap.classList.add('is-new'); }
    }
    if ('finger' in patch) nmtFinger(st.finger, instant);
}
// האצבע: על כפתור בכרטיס (el), על מנורה (lamp), או על נקודה בציור (scene); tap - נגיעה
function nmtFinger(f, instant) {
    const fg = nmt.el.querySelector('.nmt-finger');
    if (!f) { fg.classList.remove('is-on', 'is-tap'); return; }
    const cam = nmtCam(nmt.st.cam);
    let p = { x: 50, y: 50 };
    if (f.lamp != null) p = nmtPt(cam, nmhMx(NMH_LAMPS[f.lamp].x), NMH_LAMPS[f.lamp].y + 4);
    else if (f.scene) p = nmtPt(cam, f.scene[0], f.scene[1]);
    else if (f.el) {
        const target = nmt.el.querySelector(f.el);
        const fr = nmt.el.querySelector('.nmt-frame').getBoundingClientRect();
        if (target && fr.width && fr.height) {
            const r = target.getBoundingClientRect();
            p = { x: (r.left + r.width / 2 - fr.left) / fr.width * 100, y: (r.top + r.height / 2 - fr.top) / fr.height * 100 };
        }
    }
    fg.style.left = `${p.x.toFixed(2)}%`;
    fg.style.top = `${p.y.toFixed(2)}%`;
    fg.classList.add('is-on');
    if (f.tap && !instant) { fg.classList.remove('is-tap'); void fg.offsetWidth; fg.classList.add('is-tap'); }
}
// המפתח עף מהאתגר שנגמר אל הצרור שעל התרמיל
function nmtFly(go) {
    const k = nmt.el.querySelector('.nmt-keyfly');
    if (!go) { k.classList.remove('is-on'); return; }
    const card = nmt.el.querySelector('.nmt-challenge').getBoundingClientRect();
    const fr = nmt.el.querySelector('.nmt-frame').getBoundingClientRect();
    const sx = fr.width ? (card.left + card.width / 2 - fr.left) / fr.width * 100 : 50;
    const sy = fr.height ? (card.top + card.height / 2 - fr.top) / fr.height * 100 : 26;
    const end = nmtPt(nmtCam('bag'), 242, 806);
    k.style.transition = 'none';
    k.style.left = `${sx.toFixed(2)}%`;
    k.style.top = `${sy.toFixed(2)}%`;
    k.style.transform = 'scale(1.3)';
    k.classList.add('is-on');
    void k.offsetWidth;
    k.style.transition = '';
    k.style.left = `${end.x.toFixed(2)}%`;
    k.style.top = `${end.y.toFixed(2)}%`;
    k.style.transform = 'scale(0.55) rotate(-25deg)';
}
function nmtBars() {
    let start = 0;
    nmt.el.querySelectorAll('.nmt-bars i').forEach((bar, i) => {
        const d = NMT_SCENES[i];
        bar.style.width = `${(Math.max(0, Math.min(1, (nmt.t - start) / d)) * 100).toFixed(1)}%`;
        start += d;
    });
}
// הכפתור שבאמצע והתווית של החלון: ▶ (להתחיל / להמשיך), ↻ (לצפות שוב); בזמן הניגון - "להשהות"
function nmtButton(kind) {
    nmt.el.querySelector('.nmt-play').innerHTML = kind === 'replay' ? NMT_REPLAY_SVG : NMT_PLAY_SVG;
    nmt.el.querySelector('.nmt-frame').setAttribute('aria-label', t(kind === 'replay' ? 'nm_trailer_replay' : kind === 'pause' ? 'nm_trailer_pause' : 'nm_trailer_play'));
}
function nmtRun(instant) {
    while (nmt.idx < nmt.steps.length && nmt.steps[nmt.idx][0] <= nmt.t) {
        nmtApply(nmt.steps[nmt.idx][1], instant);
        nmt.idx++;
    }
}
function nmtTick(now) {
    if (!nmt || !nmt.playing) return;
    if (!nmt.el.isConnected) { nmt.playing = false; return; }
    nmt.t += Math.min(100, Math.max(0, now - nmt.last));
    nmt.last = now;
    nmtRun(false);
    nmtBars();
    if (nmt.t >= NMT_TOTAL) { nmtStop(true); return; }
    nmt.raf = requestAnimationFrame(nmtTick);
}
function nmtPlay() {
    if (!nmt || nmt.playing) return;
    if (!nmt.started || nmt.t >= NMT_TOTAL) { nmt.t = 0; nmt.idx = 0; nmt.started = true; nmtRun(false); nmtBars(); }
    nmt.playing = true;
    nmt.played = true;
    nmt.el.classList.add('is-playing');
    nmtButton('pause');
    nmt.last = performance.now();
    nmt.raf = requestAnimationFrame(nmtTick);
}
function nmtStop(ended) {
    if (!nmt) return;
    nmt.playing = false;
    if (nmt.raf) cancelAnimationFrame(nmt.raf);
    nmt.raf = null;
    nmt.el.classList.remove('is-playing');
    nmtButton(ended ? 'replay' : 'play');
}
function nmtToggle() {
    if (!nmt) return;
    if (nmt.playing) nmtStop(false);
    else nmtPlay();
}
// קפיצה לרגע מסוים בלי אנימציה (לבדיקות ולצילומי מסך)
function nmTrailerSeek(ms) {
    if (!nmt) return;
    nmtStop(false);
    nmt.el.classList.add('is-instant');
    nmt.idx = 0;
    nmt.started = true;
    nmt.t = Math.max(0, Math.min(ms, NMT_TOTAL));
    nmtRun(true);
    nmtBars();
    void nmt.el.offsetWidth;
    nmt.el.classList.remove('is-instant');
}

// plan: 'life' (תשלום אחד) או 'monthly' (מנוי) - ברירת מחדל: מה שנבחר בעמוד הרכישה
async function submitNewMePurchase(btn, plan = nmSalesPlan) {
    // חשבון הפיתוח בתצוגה הנעולה: "קנייה" בלי תשלום - New Me נפתח בדיוק כמו אחרי קנייה אמיתית (devSimBuyNewMe)
    if (typeof isDevSuperuserAccount !== 'undefined' && isDevSuperuserAccount && !hasNewMe) { devSimBuyNewMe(); return; }
    if (!supabaseClient || !currentUserId) { showAppToast(t('error_not_connected'), 'error'); return; }
    const original = btn ? btn.textContent : null;
    if (btn) { btn.disabled = true; btn.textContent = t('food_ai_estimating'); }
    try {
        const { data: sessionData } = await supabaseClient.auth.getSession();
        const token = sessionData && sessionData.session ? sessionData.session.access_token : null;
        if (!token) { showAppToast(t('error_not_connected'), 'error'); return; }
        const res = await fetch(`${SUPABASE_URL}/functions/v1/create-checkout-session`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ tier: plan === 'monthly' ? 'new_me_monthly' : 'new_me' }),
        });
        const result = await res.json().catch(() => ({}));
        if (!res.ok || !result.url) { showAppToast(t('settings_billing_error_toast'), 'error'); return; }
        window.location.href = result.url;
    } catch {
        showAppToast(t('settings_billing_error_toast'), 'error');
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = original; }
    }
}

// חזרה מה-checkout: ה-webhook יכול להגיע כמה שניות אחרי - בודקים עד ~10 שניות
async function handleNewMeCheckoutReturn() {
    openNewMe();
    if (!hasNewMe) {
        showAppToast(t('nm_unlocking'));
        for (let i = 0; i < 5 && !hasNewMe; i++) {
            await new Promise(r => setTimeout(r, 2000));
            const { data } = await supabaseClient.from('user_premium').select('new_me_purchased').eq('user_id', currentUserId).maybeSingle();
            hasNewMe = !!(data && data.new_me_purchased);
        }
    }
    if (hasNewMe) {
        // New Me כולל את הפרימיום - טוענים מחדש את כל הסטטוס, כדי שגם הפרימיום ייפתח מיד
        if (typeof loadPremiumStatus === 'function') await loadPremiumStatus();
        updateNewMeShortcut();
        renderNewMe();
        if (typeof celebrateNewMeUnlock === 'function') celebrateNewMeUnlock(); else showAppToast(t('nm_unlocked_toast'));
    }
    else showAppToast(t('nm_unlock_pending'), 'error');
}

// ---------- שאלון ----------
function nmStartQuiz(fromSettings, fresh) {
    // כמו קונה חדש (מנהלת המוצר, ר' nmStartQuizFresh): השאלון מתחיל ריק, בלי מה שכבר שמור
    const p = fresh ? null : nmProfile;
    nmQuiz = {
        step: 0,
        agreed: false,
        weight: '',
        goal: p && p.goal_weight != null ? String(p.goal_weight) : '',
        plan: p ? p.plan : 1300,
        // 🎯 קלוריות אחרות: custom = נבחר מספר משלך, kcal = המספר (plan = התוכנית הקרובה, שממנה האפשרויות)
        custom: !!(p && nmIsCustomGoal(p)),
        kcal: p && nmIsCustomGoal(p) ? Number(p.kcal_goal) : null,
        choices: Object.fromEntries(NEW_ME_SLOTS.map(s => [s, p ? nmChoice(s) : 'A'])),
        choices2: Object.fromEntries(NEW_ME_SLOTS.map(s => [s, p ? nmChoice2(s) : null])),
        fromSettings: !!fromSettings,
        fresh: !!fresh,
        name: (p && p.cert_name) || '',
        late: p ? nmLateChoice() : null,
        lateTime: p ? nmLateTime() : NEW_ME_LATE_TIME,
        // 🧈 הבחירות שבתוך אפשרויות (ממרחים, דגני בוקר, חלב, דברים קלים) - ר' NEW_ME_PICKS
        picks: p && p.picks && typeof p.picks === 'object' ? JSON.parse(JSON.stringify(p.picks)) : {},
        picksClosed: {},
        // 🕐 הארוחה הקטנה הנוספת של ארוחת הבוקר הקטנה (ר' NEW_ME_SIDE_OPTIONS)
        side: p ? p.side_choice : null,
        sideTime: p ? p.side_time : null,
        // 🌿 יום חופשי בשבוע: 'yes' + יום, 'no', או 'unsure' (אפשר להוסיף אחר כך בהגדרות)
        freeAns: p && p.free_day != null ? 'yes' : null,
        freeDay: p && p.free_day != null ? Number(p.free_day) : null,
    };
    // 💜 התפריט שכבר שמור נשאר כמו שהוא, אלא אם משנים בשאלון את מה שאוהבים / התזונה (ואז הוא נבנה מחדש - nmlBuildMenu)
    nmQuiz.likesBuilt = p && typeof nmlSig === 'function' ? nmlSig(nmQuiz) : null;
    // 🍽️ בלוק האוכל בשגרה - נבדק כבר עכשיו, כדי שבשלב של שעות האוכל השאלה עליו תהיה שם מיד
    nmFoodBlockP = nmRoutineFoodBlock().catch(() => null);
    // שם מלא: אם עוד לא נשמר - ממלאים מראש מחשבון Google (אפשר לשנות)
    if (!nmQuiz.name && typeof nmCertDefaultName === 'function') nmCertDefaultName().then(def => {
        if (!nmQuiz || nmQuiz.name || !def) return;
        nmQuiz.name = def;
        const input = document.getElementById('nm-q-name');
        if (input && !input.value) input.value = def;
    });
}
// השלבים לפי הסדר (לפי בקשה מפורשת, 2026-10-14: "תמחוק את הAI בNEW ME... ופשוט תשאל כמה ארוחות לפני התפריט ולפי זה
// תביא את כל האפשרויות"): קודם הארוחות והשעות (וגם משהו קטן בערב ובאיזו שעה), ואז כל האפשרויות של הארוחות האלה.
// menuOnly = "בניית התפריט" מההגדרות של התוכנית, למי שכבר מילא את השאלון: רק שני השלבים האלה
// 💜 2026-12-20 (בקשתה: "לפני זה אמור להיות השאלון של הצמחוני / צליאקי" + "שישאל מה אוהבים ומזה יכין"): 'fit' = תזונה
// מיוחדת (לפני התוכנית - הריון משנה אותה), 'likes' = מה אוהבים לאכול, ממש לפני התפריט שנבנה מזה (nm-likes.js)
// 🍽️ 2026-12-22: 'pics' = לבחור בתמונות מה מתחשק לבוקר ולצהריים (nm-likes.js), אחרי מה שאוהבים - רק כשיש לפחות 2 תמונות
// בארוחה. 'people' = שאלה עדינה אם אנשים סביב מקשים על אכילה טובה (nm-people.js) - "כן" = טיפ עדין מדי פעם
function nmQuizSteps() {
    const has = typeof nmlLikesHtml === 'function';
    const pics = has && typeof nmlPicsOn === 'function' && nmlPicsOn(nmQuiz) ? ['pics'] : [];
    // 🏃 'train' = which training and what to eat before it (nm-train.js, 2026-12-25) - right before the meal times
    const train = typeof nmtStepHtml === 'function' ? ['train'] : [];
    if (nmQuiz && nmQuiz.menuOnly) return has ? ['fit', ...train, 'times', 'names', 'likes', ...pics, 'menu'] : ['times', 'names', 'menu'];
    const people = typeof nmpeStepHtml === 'function' ? ['people'] : [];
    // המכתב מהעבר כבר לא נכתב בשאלון (2026-12-18, בחירה 8 של המתנה בסוף) - מכתב שנכתב בעבר עדיין נפתח בבקבוק ובמתנה
    return has ? ['agree', 'about', 'fit', 'plan', 'free', ...people, ...train, 'times', 'names', 'likes', ...pics, 'menu'] : ['agree', 'about', 'plan', 'free', ...people, 'times', 'names', 'menu'];
}
function nmQuizTotal() { return nmQuizSteps().length; }
function nmQuizStepId() { return nmQuiz ? nmQuizSteps()[nmQuiz.step] : null; }
function nmStartMenuQuiz(from, atMenu) {
    if (!nmProfile) return;
    nmStartQuiz(true);
    nmQuiz.menuOnly = true;
    nmQuiz.returnTo = from || 'settings';
    // אחרי "קלוריות אחרות" בהגדרות - ישר לשלב התפריט; or straight to another step by its id ('pics', 'times' - the week
    // check-in), the menu when that step isn't there
    if (atMenu) {
        const steps = nmQuizSteps();
        const i = typeof atMenu === 'string' ? steps.indexOf(atMenu) : -1;
        nmQuiz.step = i >= 0 ? i : steps.indexOf('menu');
    }
    nmTimes = null;
    renderNewMe();
    nmScrollTop();
}
// מנהלת המוצר: "קנייה" מדומה פותחת את השאלון מההצהרה, בדיוק כמו שקונה חדש רואה (לפי בקשה מפורשת: "קניתי מחדש את
// הNEW בלי להצהיר... שים לב") - ובסוף הוא נשמר כמו אצל כל קונה (לפי בקשה מפורשת: "אני רוצה שזה ישמר שאעשה את הדיאטה שלי")
function nmStartQuizFresh() {
    nmStartQuiz(false, true);
    nmTimes = null;
    // כמו קונה חדש/ה: Me1 על השביל, במקום שלו (לפי בקשה מפורשת, 2026-10-20 - בסיור אחרי "קנייה" הופיעה Me3). אפשר לבחור שוב
    // דמות אחרת ב"הדמות שלי"
    if (typeof roomState !== 'undefined' && roomState) { roomState.me_pick = 1; if (typeof roomSave === 'function') roomSave({ me_pick: 1 }); }
    if (typeof nmgMePos !== 'undefined') nmgMePos = null;
}
// 💾 טיוטת השאלון במכשיר - אם יוצאים באמצע, חוזרים לאותו שלב (לא לשאלון מההגדרות / "בניית התפריט")
function nmQuizDraftKey() { return `weekwise_nm_quiz_draft_${currentUserId || 'x'}`; }
function nmQuizSaveDraft() {
    const q = nmQuiz;
    if (!q || q.menuOnly || q.fromSettings) return;
    const keep = ['step', 'agreed', 'weight', 'goal', 'plan', 'custom', 'kcal', 'fitAt', 'choices', 'choices2', 'fresh', 'name', 'late', 'lateTime', 'picks', 'side', 'sideTime', 'm1Intro', 'm1Tip', 'timeline', 'freeAns', 'freeDay', 'likesBuilt', 'pics', 'likesDraft', 'careDraft'];
    const data = { at: Date.now(), q: Object.fromEntries(keep.map(k => [k, q[k]])), stepId: nmQuizStepId(), times: nmTimes && nmTimes.inQuiz ? nmTimes : null };
    try { localStorage.setItem(nmQuizDraftKey(), JSON.stringify(data)); } catch { /* פרטי */ }
}
function nmQuizLoadDraft() {
    try {
        const d = JSON.parse(localStorage.getItem(nmQuizDraftKey()) || 'null');
        // רק טיוטה מהשבועיים האחרונים, ורק אם כבר עברו את השלב הראשון או ענו על משהו
        if (!d || !d.q || Date.now() - (d.at || 0) > 14 * 86400000) return null;
        if (!(d.q.step > 0 || d.q.agreed)) return null;
        return d;
    } catch { return null; }
}
function nmQuizClearDraft() { try { localStorage.removeItem(nmQuizDraftKey()); } catch { /* פרטי */ } }

function nmDisclaimerHtml() {
    const suffix = currentLang === 'he' ? '' : (currentLang === 'es' ? '-es' : '-en');
    return `
        <h3 class="nm-step-title">${nmEsc(t('nm_disclaimer_title'))}</h3>
        <div class="nm-legal">
            ${[1, 2, 3, 4].map(i => `<p>${nmEsc(t('nm_disclaimer_p' + i))}</p>`).join('')}
            <a class="nm-link" href="terms${suffix}.html#new-me-disclaimer" target="_blank" rel="noopener">${nmEsc(t('nm_disclaimer_terms_link'))}</a>
        </div>`;
}

function nmRenderQuiz(root) {
    const q = nmQuiz;
    const total = nmQuizTotal();
    let body = '';
    let canContinue = true;
    const id = nmQuizStepId();
    if (id === 'agree') {
        body = `${nmDisclaimerHtml()}
            <label class="nm-agree">
                <input type="checkbox" ${q.agreed ? 'checked' : ''} onchange="nmQuiz.agreed = this.checked; nmRenderQuiz(nmRoot())">
                <span>${nmEsc(t('nm_disclaimer_agree'))}</span>
            </label>`;
        canContinue = q.agreed;
    } else if (id === 'about') {
        // שם מלא (חובה - לפי בקשה מפורשת: "כל אחד שנרשם ירשום גם מה השם המלא שלו"). משמש לתעודה
        // שבמתנה - אבל לא כותבים את זה כאן: מה שיש במתנה הוא הפתעה (לפי בקשה מפורשת)
        body = `
            <h3 class="nm-step-title">${nmEsc(t('nm_q_about_title'))}</h3>
            <label class="nm-field"><span>${nmEsc(t('nm_q_full_name'))}</span>
                <input type="text" id="nm-q-name" maxlength="60" autocomplete="name" value="${nmEsc(q.name)}" oninput="nmQuiz.name = this.value"></label>
            <label class="nm-field"><span>${nmEsc(t('nm_q_current_weight'))}</span>
                <input type="number" inputmode="decimal" step="0.1" min="20" max="400" value="${nmEsc(q.weight)}" oninput="nmQuiz.weight = this.value"></label>
            <label class="nm-field"><span>${nmEsc(t('nm_q_goal_weight'))}</span>
                <input type="number" inputmode="decimal" step="0.1" min="20" max="400" value="${nmEsc(q.goal)}" oninput="nmQuiz.goal = this.value"></label>`;
    } else if (id === 'plan') {
        // 💗 pregnancy / breastfeeding marked on this device (nm-care.js): a balanced menu instead of 1,300 / 1,500
        const preg = typeof nmcPreg === 'function' && nmcPreg();
        if (preg && !q.custom) Object.assign(q, { custom: true, kcal: NMC_PREG_KCAL, plan: nmBasePlan(NMC_PREG_KCAL), fitAt: null });
        body = `
            <h3 class="nm-step-title">${nmEsc(t('nm_q_plan_title'))}</h3>
            <div class="nm-plan-cards${preg ? ' is-preg' : ' is-3'}">
                ${preg ? nmcPregCardHtml(nmcIsPregGoal(q.kcal) && q.custom, 'nmQuizSetPreg()') : [1300, 1500].map(p => `
                    <button type="button" class="nm-plan-card${!q.custom && q.plan === p ? ' selected' : ''}" onclick="nmQuizSetPlan(${p})">
                        <span class="nm-plan-num">${nmFmt(p)}</span>
                        <span class="nm-plan-unit">${nmEsc(t('calories_unit'))}</span>
                        <span class="nm-plan-desc">${nmEsc(t('nm_plan_' + p + '_desc'))}</span>
                    </button>`).join('')}
                ${nmGainCardHtml(q.custom && nmIsGain(q.kcal), 'nmQuizSetGain()', true)}
                ${nmCustomPlanCardHtml(q.custom && !nmIsGain(q.kcal) && !(preg && nmcIsPregGoal(q.kcal)), q.kcal, "nmOpenCustomGoal('quiz')")}
            </div>
            ${preg ? nmcPregNoteHtml() : nmPlanCareHtml()}`;
        canContinue = !q.custom || nmGoalOk(q.kcal);
    } else if (id === 'fit') {
        body = nmlFitHtml(q);
    } else if (id === 'likes') {
        body = nmlLikesHtml(q);
    } else if (id === 'pics') {
        body = nmlPicsHtml(q);
    } else if (id === 'people') {
        body = nmpeStepHtml(q);
    } else if (id === 'train') {
        body = nmtStepHtml(q);
        canContinue = nmtCanContinue();
    } else if (id === 'free') {
        body = `
            <h3 class="nm-step-title">${nmEsc(t('nm_free_day_title'))}</h3>
            <p class="nm-fine nm-free-day-desc">${nmEsc(t('nm_free_day_desc'))}</p>
            <div class="nm-free-day-ans" role="radiogroup" aria-label="${nmEsc(t('nm_free_day_title'))}">
                ${['yes', 'no', 'unsure'].map(a => `<button type="button" role="radio" class="nm-option${q.freeAns === a ? ' selected' : ''}" aria-checked="${q.freeAns === a}" onclick="nmQuizFreeAns('${a}')"><span class="nm-option-name">${nmEsc(t('nm_free_day_' + a))}</span></button>`).join('')}
            </div>
            ${q.freeAns === 'yes' ? `<span class="nm-free-day-label">${nmEsc(t('nm_free_day_which'))}</span>${nmFreeDayChipsHtml(q.freeDay, 'nmQuizFreeDay', false)}` : ''}
            ${q.freeAns === 'unsure' ? `<p class="nm-fine">${nmEsc(t('nm_free_day_later'))}</p>` : ''}`;
        canContinue = !!q.freeAns && (q.freeAns !== 'yes' || q.freeDay != null);
    } else if (id === 'times') {
        // שעות האוכל: מהשגרה, או כמה ארוחות ומתי (ר' nmTimesBodyHtml)
        if (!nmTimes) nmTimesStart({ fresh: q.fresh, inQuiz: true });
        body = `
            <h3 class="nm-step-title">🕐 ${nmEsc(t('nm_times_title'))}</h3>
            <div id="nm-times-box">${nmTimesBodyHtml()}</div>`;
        canContinue = !!nmTimes.mode;
    } else if (id === 'names') {
        // 🏷️ איך לקרוא לארוחות (אחרי השעות - כך התצוגה מראה את מספר הארוחות והסדר שנבחרו)
        if (!nmTimes) { nmTimesStart({ fresh: q.fresh, inQuiz: true, noBlock: true }); nmTimes.mode = 'manual'; }
        body = `
            <h3 class="nm-step-title">🏷️ ${nmEsc(t('nm_names_title'))}</h3>
            <div id="nm-names-box">${nmNamesBodyHtml()}</div>`;
    } else {
        const menu = nmQuizMenuHtml(q);
        body = menu.body;
        canContinue = menu.canContinue;
    }
    const isLast = q.step === total - 1;
    nmQuizSaveDraft();
    root.innerHTML = `
        <div class="nm-quiz">
            <div class="nm-steps" aria-label="${nmEsc(t('nm_step_of').replace('{n}', q.step + 1).replace('{total}', total))}">
                ${Array.from({ length: total }, (_, i) => `<span class="nm-step-dot${i <= q.step ? ' on' : ''}"></span>`).join('')}
            </div>
            ${typeof nm1HelpHtml === 'function' ? nm1HelpHtml(q, id) : ''}
            ${body}
            <div class="nm-quiz-actions">
                ${q.step > 0 || q.fromSettings || (q.fresh && nmProfile) ? `<button type="button" class="nm-btn-ghost" onclick="nmQuizBack()">${nmEsc(t('nm_back'))}</button>` : ''}
                <button type="button" class="nm-btn-primary" ${canContinue ? '' : 'disabled'} onclick="nmQuizNext()">${nmEsc(t(isLast ? 'nm_finish' : 'nm_continue'))}</button>
            </div>
        </div>`;
}

function nmQuizLate(c) { nmQuiz.late = c; nmRenderQuiz(nmRoot()); }
// 🌿 יום חופשי: ימי השבוע לפי הסדר של השפה (ראשון / שני), בשמות מלאים
function nmFreeDayOrder() {
    let first = 0;
    try { const loc = new Intl.Locale(currentLang); const wi = typeof loc.getWeekInfo === 'function' ? loc.getWeekInfo() : loc.weekInfo; if (wi && wi.firstDay) first = wi.firstDay % 7; } catch (e) { /* ישן */ }
    return Array.from({ length: 7 }, (_, i) => (first + i) % 7);
}
function nmFreeDayName(d) { return new Intl.DateTimeFormat(currentLang, { weekday: 'long' }).format(new Date(2026, 11, 20 + d)); }
function nmFreeDayChipsHtml(sel, fn, withNone) {
    const chip = (d, label) => `<button type="button" class="nm-fd-chip${sel === d ? ' is-on' : ''}" aria-pressed="${sel === d}" onclick="${fn}(${d})">${nmEsc(label)}</button>`;
    return `<div class="nm-fd-chips">${nmFreeDayOrder().map(d => chip(d, nmFreeDayName(d))).join('')}${withNone ? chip(-1, t('nm_free_day_none')).replace('nm-fd-chip', 'nm-fd-chip is-none') : ''}</div>`;
}
function nmQuizFreeAns(a) { if (!nmQuiz) return; nmQuiz.freeAns = a; if (a !== 'yes') nmQuiz.freeDay = null; nmRenderQuiz(nmRoot()); }
function nmQuizFreeDay(d) { if (!nmQuiz) return; nmQuiz.freeDay = d; nmRenderQuiz(nmRoot()); }
// השורה לשמירה: רק כשנענה. יום חדש / אחר מתחיל מהיום (ימים שעברו לא משתנים)
function nmFreeDayRow(fd) {
    const row = { free_day: fd };
    if (fd != null && nmFreeWeekday() !== fd) row.free_day_since = getLocalDateString();
    return row;
}
// מההגדרות: נגיעה ביום שומרת מיד; "בלי" (-1) מבטל
async function nmSetFreeDay(d) {
    if (!nmProfile) return;
    const fd = d >= 0 ? d : null;
    if (fd === nmFreeWeekday()) return;
    const row = nmFreeDayRow(fd);
    const { error } = await supabaseClient.from('new_me_profile').update({ ...row, updated_at: new Date().toISOString() }).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    Object.assign(nmProfile, row);
    showAppToast(t('item_updated_success'));
    if (nmView === 'settings') renderNewMe();
}
function nmFreeDayBannerHtml() {
    if (!nmIsFreeDay(getLocalDateString())) return '';
    return `<div class="nm-free-day-banner" role="note"><b>${nmEsc(t('nm_free_day_banner_title'))}</b><span>${nmEsc(t('nm_free_day_banner'))}</span></div>`;
}

// 🍽️ התפריט בשאלון (לפי בקשה מפורשת, 2026-10-14 - בלי AI): כל האפשרויות של כל ארוחה שבתפריט, לפי מה שנבחר בשלב הקודם
// (כמה ארוחות ומתי). בוחרים עד 2 אהובות לכל ארוחה ("זה או זה"), ובאפשרויות עם בחירות (פיתה וממרח, קורנפלקס וחלב, משהו
// קל) - עד 3 דברים שאוהבים. כל בחירה מאוזנת מיד (nmBalance), והסה"כ בקופסה שלמטה
function nmQuizTime(slot) { return nmTimes ? nmTimes.times[slot] : nmSlotReminderTime(slot); }
// אחרי מעבר אל "2 ארוחות + מעדן" וממנו: בחירה שכבר לא מוצעת במשבצת עוברת לראשונה שמוצעת (השנייה - יורדת)
function nmQuizFixChoices(q) {
    if (!q || !q.choices) return;
    ['snack1', 'snack2'].forEach(slot => {
        const c = q.choices[slot];
        if (!nmIsCustomKey(c) && !nmHasOpt(q.plan, slot, c)) q.choices[slot] = nmFirstOpt(q.plan, slot);
        if (q.choices2 && q.choices2[slot] && !nmIsCustomKey(q.choices2[slot]) && !nmHasOpt(q.plan, slot, q.choices2[slot])) q.choices2[slot] = null;
    });
}
function nmQuizActive() {
    const active = nmTimes ? nmTimesActive() : (nmProfile && !nmQuiz.fresh ? nmActiveOrder() : NEW_ME_DEFAULT_ORDER.slice());
    const all = nmAllSlots(nmThreeActive());
    return active.slice().sort((a, b) => String(nmQuizTime(a)).localeCompare(String(nmQuizTime(b))) || all.indexOf(a) - all.indexOf(b));
}
// מה שנבחר לארוחה בשאלון: אות של אפשרות או ארוחה אישית (c_<id>) שכבר נבחרה קודם
function nmQuizItem(q, slot) {
    const choice = q.choices[slot];
    if (nmIsCustomKey(choice) && nmCustomMeal(choice)) return nmItemInfo(choice);
    const P = NEW_ME_PLANS[q.plan][slot];
    const opt = nmHasOpt(q.plan, slot, choice) ? choice : nmFirstOpt(q.plan, slot);
    const n = nmOptNutrition(q.plan, slot, opt);
    return { key: opt, kcal: n.kcal, protein: n.protein, small: !!P.options[opt].small, fixed: !!(P.options[opt].dessert || P.options[opt].treat) };
}
function nmQuizOptionHtml(q, slot, key, info) {
    const picked = q.choices[slot] === key || (q.choices2 && q.choices2[slot] === key);
    const btn = `<button type="button" class="nm-option${picked ? ' selected' : ''}" aria-pressed="${picked}" data-opt="${nmEsc(key)}" onclick="nmQuizPick('${slot}', '${nmEsc(key)}')">
        <span class="nm-option-name">${nmEsc(info.name)}</span>
        ${info.text ? `<span class="nm-option-text">${nmEsc(info.text)}</span>` : ''}
        ${!nmIsCustomKey(key) && typeof nmcNoteHtml === 'function' ? nmcNoteHtml(nmItemKey(q.plan, slot, key)) : ''}
        <span class="nm-option-meta">${nmMeta({ kcal: info.kcal, protein: Math.round(Number(info.protein) || 0) })}</span>
    </button>`;
    const groups = picked && !nmIsCustomKey(key) ? nmOptPicks(q.plan, slot, key) : [];
    return groups.length ? `<div class="nm-option-wrap">${btn}${nmPicksPanelHtml(groups, 'quiz', slot + '_' + key)}</div>` : btn;
}
function nmQuizPicksToggle(id, open) { if (nmQuiz) nmQuiz.picksClosed[id] = !open; }
// 💜 2026-12-20 (בחירתה: "בלי הרשימה הארוכה"): התפריט נבנה ממה שאוהבים (nm-likes.js) - בכל ארוחה שתי אפשרויות, "זה או זה",
// ובכל אחת 🔄 "אחרת" ו-✍️ "לשנות במילים" (ה-AI מתאים את הכמויות לקלוריות של הארוחה). בלי רשימת כל האפשרויות
function nmQuizMenuHtml(q) {
    const active = nmQuizActive();
    const P = NEW_ME_PLANS[q.plan];
    const built = typeof nmlBuildMenu === 'function';
    if (built) nmlBuildMenu(q, active);
    nmQuizFixChoices(q);
    const qSlots = active.map(slot => { const it = nmQuizItem(q, slot); return { slot, kcal: it.kcal, small: !!it.small, fixed: !!it.fixed }; });
    const sideQuiz = active.includes('meal1') && nmQuizItem(q, 'meal1').small;
    const sideShown = active.includes('meal1') && [q.choices.meal1, q.choices2 && q.choices2.meal1].some(k => k && NEW_ME_PLANS[q.plan].meal1.options[k] && NEW_ME_PLANS[q.plan].meal1.options[k].small);
    if (sideQuiz) qSlots.push({ slot: 'side', kcal: nmSideInfo().kcal, small: true, fixed: true });
    const qBal = nmBalance(q.plan, qSlots, q.late, nmQuizGoal(q));
    const qMenu = { chosen: qSlots.reduce((a, s) => a + s.kcal, 0), adj: qSlots.reduce((a, s) => a + (qBal[s.slot] || 0), 0) };
    // ✍️ ארוחה משלי: התקציב של כל ארוחה = הארוחה שנבחרה בה עכשיו + האיזון שלה
    q.slotTarget = Object.fromEntries(qSlots.filter(s => s.slot !== 'side').map(s => [s.slot, s.kcal + (qBal[s.slot] || 0)]));
    // ארוחה אישית שכבר נבחרה (מהארוחות הקבועות, או מתפריט אישי ישן) נשארת ראשונה ברשימה
    const custom = slot => [q.choices[slot], q.choices2 && q.choices2[slot]].filter(k => nmIsCustomKey(k) && nmCustomMeal(k));
    return {
        canContinue: true,
        body: `<h3 class="nm-step-title">🍽️ ${nmEsc(t('nm_q_menu_title'))}</h3>
            ${built ? (typeof nmlMenuNotesHtml === 'function' ? nmlMenuNotesHtml() : '') : `<p class="nm-fine">${nmEsc(t('nm_q_menu_hint'))}</p>`}
            ${active.map(slot => `
                <div class="nm-quiz-slot" data-slot="${slot}">
                    <div class="nm-quiz-slot-head"><div class="nm-slot-name">${nmEsc(nmSlotName(slot))} <bdi dir="ltr" class="nm-slot-time">${nmEsc(nmNoTimes() ? '' : (nmQuizTime(slot) || ''))}</bdi></div>${qBal[slot] ? `<span class="nm-adj-chip ${qBal[slot] > 0 ? 'up' : 'down'}" data-adj="${qBal[slot]}">${nmSignedHtml(qBal[slot])}</span>` : ''}</div>
                    ${built ? nmlSlotCardsHtml(q, slot) : `
                    ${custom(slot).map(k => { const it = nmItemInfo(k); return nmQuizOptionHtml(q, slot, k, { name: it.name, text: it.text, kcal: it.kcal, protein: it.protein }); }).join('')}
                    ${nmSlotOpts(q.plan, slot).map(opt => { const n = nmOptNutrition(q.plan, slot, opt); return nmQuizOptionHtml(q, slot, opt, { name: nmOptText(q.plan, slot, opt, true), text: nmOptText(q.plan, slot, opt), kcal: n.kcal, protein: n.protein }); }).join('')}
                    <button type="button" class="nm-own-meal-btn" onclick="nmOwnMealOpen('${slot}')">${nmEsc(t('nm_own_meal_btn'))}</button>`}
                    ${slot === 'meal1' && sideShown ? nmQuizSideHtml() : ''}
                </div>`).join('')}
            <div class="nm-quiz-slot">${nmBudgetBoxHtml(nmQuizGoal(q), q.late, qMenu)}${nmGoalGapHtml(q, qMenu)}</div>
            <div class="nm-quiz-slot nm-quiz-drinks"><div class="nm-slot-name">☕ ${nmEsc(t('nm_budget_drinks'))}</div>${nmPicksPanelHtml(['drink'], 'quiz', 'drink')}</div>
            ${nmOtherFoodNoteHtml()}
            ${nmQuizTimelineHtml(q)}
            <p class="nm-ai-note">${nmEsc(t('nm_ai_note'))}</p>`,
    };
}
// 📅 "להכניס את התפריט לציר היום?" (בקשתה 2026-12-08): כן = הסנכרון דלוק - הארוחות של התוכנית בלשונית "תזונה" ב"היום שלי",
// כל אחת בשעה שלה (✓ רושם את הקלוריות, "החלפה" בין האפשרויות, היעד = התוכנית + האימונים של אותו יום - food-day.js); לא = כבוי.
// בשאלון - בסוף שלב התפריט; למי שכבר באמצע התוכנית - פעם אחת בכניסה (nmMaybeAskTimeline). התשובה = new_me_profile.routine_sync
// (אותו מתג כמו ב-⚙️ של "השגרה שלי"), ושנשאלו - בחשבון (calendar_prefs.nmTlAsk)
function nmQuizTimelineOn(q) { return q && typeof q.timeline === 'boolean' ? q.timeline : nmRoutineSyncOn(); }
// ❔ מה "לא" אומר (בקשתה 2026-12-18: "להסביר שלוחצים 'לא' מה זה אומר"): מופיע רק כש"לא" בחור - התפריט נשאר רק ב-Nourish+,
// "היום שלי" והשגרה לא משתנים, ואיפה מכניסים אותו אחר כך (המתג ב-⚙️ של "השגרה שלי")
function nmTlNoWhy() {
    return t('nm_tl_no_why').replace('{myday}', t('today_tasks_title')).replace('{routine}', t('daily_board_title')).replace('{sync}', t('routine_newme_sync_label'));
}
function nmQuizTimelineHtml(q) {
    const on = nmQuizTimelineOn(q);
    const pick = (v, key) => `<button type="button" role="radio" class="nm-times-pick${on === v ? ' selected' : ''}" aria-checked="${on === v}" data-tl="${v ? 1 : 0}" onclick="nmQuizTimeline(${v}, this)">${nmEsc(t(key))}</button>`;
    return `<div class="nm-quiz-slot nm-tl-q"><p class="nm-times-q">📅 ${nmEsc(t('nm_tl_q'))}</p><div class="nm-times-picks" role="radiogroup" aria-label="${nmEsc(t('nm_tl_q'))}">${pick(true, 'nm_tl_yes')}${pick(false, 'nm_tl_no')}</div><p class="nm-tl-why${on ? ' hidden' : ''}" aria-live="polite">${nmEsc(nmTlNoWhy())}</p></div>`;
}
function nmQuizTimeline(v, btn) {
    if (!nmQuiz) return;
    nmQuiz.timeline = !!v;
    const box = btn && btn.closest('.nm-times-picks');
    if (box) box.querySelectorAll('.nm-times-pick').forEach(b => { const on = b === btn; b.classList.toggle('selected', on); b.setAttribute('aria-checked', String(on)); });
    const why = box && box.parentElement && box.parentElement.querySelector('.nm-tl-why');
    if (why) why.classList.toggle('hidden', !!v);
    nmQuizSaveDraft();
}
function nmTlAsked() { return typeof calPrefs !== 'undefined' && !!(calPrefs && calPrefs.nmTlAsk); }
function nmTlMarkAsked() { if (!nmTlAsked() && typeof calSavePrefs === 'function') calSavePrefs({ nmTlAsk: 1 }); }
// בשמירת השאלון: התשובה נכנסת לשורה של הפרופיל. "לא" - הארוחות מהשגרה לא מוסתרות (התוכנית לא תופיע במקומן), ואין מה לשאול
// עליהן; "כן" אחרי שהיה כבוי - בכניסה הבאה שואלים אילו ארוחות בשגרה להסתיר (כמו בהדלקת המתג)
function nmQuizTimelineRow(q, row, timesState) {
    const on = nmQuizTimelineOn(q);
    row.routine_sync = on;
    if (!on) { if (timesState) timesState.hide = false; row.routine_meals_checked = true; }
    else if (!nmRoutineSyncOn()) row.routine_meals_checked = false;
    return on;
}
// אחרי השמירה: הסימון שנשאלו, ו"היום שלי" מתעדכן כשהתשובה שינתה משהו
function nmQuizTimelineAfter(on, was) {
    nmTlMarkAsked();
    if (on === was) return;
    if (typeof loadTodayTasks === 'function') loadTodayTasks();
    if (typeof renderDailyBoard === 'function') renderDailyBoard();
}
// פעם אחת למי שכבר באמצע התוכנית: התפריט של היום (השעה והקלוריות של כל ארוחה) ו"כן" / "לא"
function nmMaybeAskTimeline() {
    if (nmTlAsked() || !nmProfile || nmQuiz || document.querySelector('.nm-sheet-overlay, .sr-reveal, .app-tour-layer, .nm1-stage, .magic-paint')) return false;
    const noTimes = nmNoTimesSaved();
    const rows = nmActiveOrder().map(slot => `<div class="nm-rem-row nm-kc-row"><span class="nm-rem-text"><b>${nmEsc(nmSlotName(slot))}</b>${noTimes ? '' : ` <bdi dir="ltr" class="nm-kc-time">${nmEsc(nmSlotReminderTime(slot))}</bdi>`}</span><span class="nm-kc-kcal">${nmSlotKcalHtml(slot)}</span></div>`).join('');
    const ov = nmOpenSheet(`
        <h4>📅 ${nmEsc(t('nm_tl_q'))}</h4>
        <div class="nm-card nm-times-list">${rows}</div>
        <button type="button" class="nm-btn-primary" data-yes>${nmEsc(t('nm_tl_yes'))}</button>
        <button type="button" class="nm-btn-ghost" data-no>${nmEsc(t('nm_tl_no'))}</button>`, 'nm-tl-sheet', () => nmTlMarkAsked());
    const answer = async on => {
        ov.querySelectorAll('button').forEach(b => { b.disabled = true; });
        if (on === nmRoutineSyncOn()) {
            nmTlMarkAsked();
            ov.remove();
            showAppToast(on ? t('routine_newme_sync_on_toast') : nmTlNoWhy());
            return;
        }
        const ok = await nmSetRoutineSync(on);
        if (!ok) { ov.querySelectorAll('button').forEach(b => { b.disabled = false; }); return; }
        nmTlMarkAsked();
        ov.remove();
        // "לא" - מה זה אומר, במקום ההודעה הכללית על כיבוי הסנכרון
        if (!on) showAppToast(nmTlNoWhy());
    };
    ov.querySelector('[data-yes]').addEventListener('click', () => answer(true));
    ov.querySelector('[data-no]').addEventListener('click', () => answer(false));
    return true;
}
// 🎯 קלוריות אחרות בשאלון (ר' nmGoal)
function nmQuizGoal(q) { return q && q.custom && nmGoalOk(q.kcal) ? Number(q.kcal) : (q ? q.plan : 1300); }
function nmQuizKcalRow(q) { return q.custom && nmGoalOk(q.kcal) && Number(q.kcal) !== Number(q.plan) ? Math.round(Number(q.kcal)) : null; }
function nmQuizSetPlan(p) { if (!nmQuiz) return; Object.assign(nmQuiz, { plan: p, custom: false, fitAt: null }); nmRenderQuiz(nmRoot()); }
function nmQuizSetGain() { if (!nmQuiz) return; Object.assign(nmQuiz, { custom: true, kcal: NM_GAIN_KCAL, plan: nmBasePlan(NM_GAIN_KCAL), fitAt: null }); nmRenderQuiz(nmRoot()); }
// בהגדרות: נשמר ומשם ישר לשלב התפריט (כמו "קלוריות אחרות")
async function nmSettingsSetGain() {
    if (nmIsCustomGoal() && nmIsGain(nmProfile.kcal_goal)) return;
    const saved = await nmChangePlan(nmBasePlan(NM_GAIN_KCAL), NM_GAIN_KCAL);
    if (saved) nmStartMenuQuiz('settings', true);
}
// הכרטיס השלישי, לרוחב, מתחת ל-1,300 / 1,500: "✏️ קלוריות אחרות" - ואחרי שנבחר, גם המספר
function nmCustomPlanCardHtml(on, n, action) {
    const has = !!on && nmGoalOk(n);
    return `<button type="button" class="nm-plan-card nm-plan-custom${has ? ' selected' : ''}" aria-pressed="${has}" onclick="${action}">
        <span class="nm-plan-custom-label">✏️ ${nmEsc(t('nm_custom_card'))}</span>
        ${has ? `<span class="nm-plan-custom-num"><bdi dir="ltr">${nmFmt(n)}</bdi> ${nmEsc(t('calories_unit'))}</span>` : ''}
    </button>`;
}
// מתחת לבחירת התוכנית (בקשתה 2026-12-20: "כזה רק בקצרה ומתחת"): אותה תיבה עדינה כמו ב"קלוריות אחרות", בקצרה - לבדוק עם רופא או דיאטן
function nmPlanCareHtml() {
    return `<div class="nm-custom-note nm-plan-care">
            <span class="nm-custom-note-ic" aria-hidden="true">🌿</span>
            <div><b>${nmEsc(t('nm_custom_note_title'))}</b><p>${nmEsc(t('nm_q_plan_note'))}</p></div>
        </div>`;
}
// נגיעה ב"קלוריות אחרות" (בקשתה 2026-12-02: "אזהרה חמודה ולא מבהילה... לפי bmi... ואולי תזונאי... כסת"ח"): הערה עדינה
// ומספר בין 1,200 ל-4,000. בשאלון - חוזרים לשלב התוכנית; בהגדרות - נשמר ומשם ישר לשלב התפריט, ובסופו כמה חסר או עודף
function nmOpenCustomGoal(from) {
    const inQuiz = from === 'quiz';
    const cur = inQuiz ? (nmQuiz && nmQuiz.custom && nmGoalOk(nmQuiz.kcal) ? nmQuiz.kcal : '') : (nmIsCustomGoal() ? nmProfile.kcal_goal : '');
    const ov = nmOpenSheet(`
        <h4>${nmEsc(t('nm_custom_title'))}</h4>
        <div class="nm-custom-note">
            <span class="nm-custom-note-ic" aria-hidden="true">🌿</span>
            <div><b>${nmEsc(t('nm_custom_note_title'))}</b><p>${nmEsc(t('nm_custom_note'))}</p></div>
        </div>
        <label class="nm-field"><span>${nmEsc(t('nm_custom_label'))}</span>
            <input type="number" class="nm-custom-input" inputmode="numeric" min="${NM_GOAL_MIN}" max="${NM_GOAL_MAX}" step="10" value="${nmEsc(String(cur))}"></label>
        <div class="nm-quiz-actions">
            <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_back'))}</button>
            <button type="button" class="nm-btn-primary" data-ok>${nmEsc(t(inQuiz ? 'nm_continue' : 'nm_custom_build'))}</button>
        </div>`, 'nm-custom-sheet');
    const input = ov.querySelector('.nm-custom-input');
    const ok = ov.querySelector('[data-ok]');
    const go = async () => {
        const n = Math.round(Number(input.value));
        if (!String(input.value).trim() || !nmGoalOk(n)) {
            showAppToast(t('nm_custom_range').replace('{min}', nmFmt(NM_GOAL_MIN)).replace('{max}', nmFmt(NM_GOAL_MAX)), 'error');
            input.focus();
            return;
        }
        if (inQuiz) {
            ov.remove();
            if (!nmQuiz) return;
            Object.assign(nmQuiz, { custom: true, kcal: n, plan: nmBasePlan(n), fitAt: null });
            nmRenderQuiz(nmRoot());
            return;
        }
        ok.disabled = true;
        const saved = await nmChangePlan(nmBasePlan(n), n);
        ok.disabled = false;
        if (!saved) return;
        ov.remove();
        nmStartMenuQuiz('settings', true);
    };
    ok.addEventListener('click', go);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    setTimeout(() => input.focus(), 60);
}
// בסוף התפריט, כשנבחר מספר משלך (בקשתה 2026-12-02: "בסוף שיהיה רשום חסרים... או יש יותר מידי קלוריות לפי המספר שבחרת
// אם תרצה לשנות לקלוריות האלה? ואם כן שילחץ על שינוי ואם לא שיוסיף / יוריד"): כמה חסר או עודף בתפריט שנבחר לעומת המספר.
// "שינוי" - המספר = הסך של התפריט; "להוסיף / להוריד" - המספר נשאר, וליד כל ארוחה כתוב כמה (nmBalance). שינוי בבחירות
// אחר כך (הפרש אחר) - שואלים שוב
function nmGoalGapHtml(q, menu) {
    if (!q.custom || !nmGoalOk(q.kcal) || !menu || nmIsGain(q.kcal) || (typeof nmcIsPregGoal === 'function' && nmcIsPregGoal(q.kcal))) return '';
    const goal = Number(q.kcal);
    const total = menu.chosen + NEW_ME_DRINKS_KCAL + nmLateKcal(q.late || null);
    const gap = goal - total;
    if (Math.abs(gap) < 5) return '';
    if (q.fitAt === gap) return `<div class="nm-gap is-kept"><p class="nm-gap-line">✓ ${nmTpl('nm_gap_kept', { goal: nmFmt(goal) })}</p></div>`;
    const canChange = nmGoalOk(total);
    return `<div class="nm-gap" role="group" aria-live="polite">
        <p class="nm-gap-line">${nmTpl(gap > 0 ? 'nm_gap_missing' : 'nm_gap_over', { n: nmFmt(Math.abs(gap)), goal: nmFmt(goal) })}</p>
        ${canChange ? `<p class="nm-gap-ask">${nmTpl('nm_gap_ask', { total: nmFmt(total) })}</p>` : ''}
        <div class="nm-gap-actions">
            ${canChange ? `<button type="button" class="nm-btn-primary" data-gap-change onclick="nmGoalGapChange(${total})">${nmTpl('nm_gap_change', { total: nmFmt(total) })}</button>` : ''}
            <button type="button" class="nm-btn-ghost" data-gap-fit onclick="nmGoalGapFit(${gap})">${nmEsc(t('nm_gap_fit'))}</button>
        </div>
    </div>`;
}
function nmGoalGapChange(total) {
    if (!nmQuiz || !nmGoalOk(total)) return;
    Object.assign(nmQuiz, { kcal: total, fitAt: null });
    nmRenderQuiz(nmRoot());
    showAppToast(t('nm_gap_changed').replace('{n}', nmFmt(total)));
}
function nmGoalGapFit(gap) {
    if (!nmQuiz) return;
    nmQuiz.fitAt = gap;
    nmRenderQuiz(nmRoot());
    // מראים איפה: ה-+ / − ליד הארוחות
    const chips = document.querySelectorAll('.nm-quiz .nm-adj-chip');
    if (!chips.length) return;
    chips[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
    chips.forEach(c => { c.classList.remove('nm-pulse'); void c.offsetWidth; c.classList.add('nm-pulse'); });
}
// ✍️ ארוחה משלי בבניית התפריט (בקשתה 2026-11-24: "לעשות ארוחות שאני רוצה עם AI ממש ברגע אחרי שקונים, ולוודא קלוריות"):
// כותבים מה רוצים, ה-AI משאיר את המאכלים ומתאים את הכמויות לתקציב של הארוחה (new-me-meal-kcal עם fit), והיא נכנסת
// לתפריט כאפשרות הראשונה של "זה או זה" (מה שהיה ראשון עובר להיות השני). לא תפריט AI שלם - את זה היא ביקשה להוריד ב-14/10
// 💜 idx (0 / 1) = ✍️ "לשנות במילים" על אחד משני הכרטיסים (nm-likes.js): הארוחה כבר כתובה (בלי כמויות), והתוצאה נכנסת
// במקום הכרטיס הזה
function nmOwnMealOpen(slot, idx, prefill) {
    const q = nmQuiz;
    if (!q) return;
    const replace = idx === 0 || idx === 1;
    const target = Math.max(80, Math.round(((q.slotTarget || {})[slot]) || nmQuizItem(q, slot).kcal || 0));
    let text = prefill ? String(prefill).slice(0, 300) : '', busy = false, result = null;
    const ov = nmOpenSheet('<div class="nm-own-body"></div>', 'nm-own-sheet');
    const box = ov.querySelector('.nm-own-body');
    // הכמויות שנכתבו נשמרות כמו שהן (2026-11-25) - ואם יצא רחוק מהארוחה, אומרים שההפרש עובר לשאר הארוחות
    const fitHtml = () => (result.rough && !result.edited) || !(result.kcal > 0) ? '' : Math.abs(result.kcal - target) <= target * 0.12
        ? `<p class="nm-own-fit">✓ ${nmTpl('nm_own_meal_fit', { n: nmFmt(target) })}</p>`
        : `<p class="nm-own-fit is-kept">✓ ${nmTpl('nm_own_meal_kept', { n: nmFmt(target) })}</p>`;
    const render = () => {
        // ✏️ לפני ההוספה אפשר לתקן את הקלוריות והחלבון (בקשתה 2026-12-18)
        box.innerHTML = `
            <h4>${nmEsc(replace ? `✍️ ${t('nml_words')} · ${nmSlotName(slot)}` : t('nm_own_meal_title').replace('{slot}', nmSlotName(slot)))}</h4>
            <p class="nm-fine nm-own-hint">${nmEsc(t('nml_words_hint'))}</p>
            <textarea class="nm-ai-input" rows="3" maxlength="300" placeholder="${nmEsc(t('nm_own_meal_ph'))}" aria-label="${nmEsc(t('nm_own_meal_btn'))}">${nmEsc(text)}</textarea>
            <button type="button" class="nm-btn-primary" data-go ${busy ? 'disabled' : ''}>${nmEsc(t(busy ? 'nm_swap_ai_busy' : 'nm_own_meal_go'))}</button>
            ${result ? `<div class="nm-swap-pick nm-ai-result">
                <span class="nm-option-name">${SPARK_ICON} ${nmEsc(result.name)}</span>
                ${result.description ? `<span class="nm-option-text">${nmEsc(result.description)}</span>` : ''}
                <div class="nm-own-edit">
                    <label class="nm-field"><span>${nmEsc(t('calories_unit'))}</span>
                        <input type="number" inputmode="numeric" min="1" max="3000" step="5" value="${Math.round(result.kcal) || ''}" data-own-kcal></label>
                    <label class="nm-field"><span>${nmEsc(t('nm_protein_unit'))}</span>
                        <input type="number" inputmode="decimal" min="0" max="300" step="1" value="${Math.round(result.protein) || 0}" data-own-protein></label>
                </div>
                ${result.rough ? `<span class="nm-option-meta">${nmEsc(t('nm_swap_ai_rough'))}</span>` : ''}
                <div class="nm-own-fit-slot">${fitHtml()}</div>
                <button type="button" class="nm-btn-primary" data-add>${nmEsc(t('nm_own_meal_add'))}</button>
            </div>` : ''}
            <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_back'))}</button>`;
        const ta = box.querySelector('textarea');
        ta.addEventListener('input', () => { text = ta.value; });
        const kIn = box.querySelector('[data-own-kcal]'), pIn = box.querySelector('[data-own-protein]');
        if (kIn) kIn.addEventListener('input', () => {
            result.kcal = Math.round(Number(kIn.value) || 0); result.edited = true;
            const slotEl = box.querySelector('.nm-own-fit-slot');
            if (slotEl) slotEl.innerHTML = fitHtml();
        });
        if (pIn) pIn.addEventListener('input', () => { result.protein = Math.max(0, Number(pIn.value) || 0); });
        box.querySelector('[data-go]').addEventListener('click', async () => {
            const v = text.trim();
            if (v.length < 2) { showAppToast(t('quick_add_missing_text'), 'error'); return; }
            busy = true; result = null; render();
            result = await nmEstimateMeal(v, target, true);
            busy = false;
            if (ov.isConnected) render();
        });
        const add = box.querySelector('[data-add]');
        if (add) add.addEventListener('click', async () => {
            if (!(result.kcal >= 1 && result.kcal <= 3000)) { showAppToast(t('nm_save_error'), 'error'); if (kIn) kIn.focus(); return; }
            add.disabled = true;
            const key = await nmCreateCustomMeal({ name: result.name, description: result.description || null, kcal: result.kcal, protein: result.protein, source: 'ai' });
            if (!key) { add.disabled = false; return; }
            ov.remove();
            if (!nmQuiz) return;
            nmQuiz.choices2 = nmQuiz.choices2 || {};
            (nmQuiz.touched = nmQuiz.touched || {})[slot] = 1;
            if (replace) {
                // the card that was changed gets the new meal; if it's already the other card - the two swap places
                const other = idx ? nmQuiz.choices[slot] : nmQuiz.choices2[slot];
                const cur = idx ? nmQuiz.choices2[slot] : nmQuiz.choices[slot];
                if (other === key) { if (idx) nmQuiz.choices[slot] = cur; else nmQuiz.choices2[slot] = cur; }
                if (idx) nmQuiz.choices2[slot] = key; else nmQuiz.choices[slot] = key;
            } else if (nmQuiz.choices[slot] !== key) { nmQuiz.choices2[slot] = nmQuiz.choices[slot]; nmQuiz.choices[slot] = key; }
            const sc = nmScroller(), top = sc ? sc.scrollTop : 0;
            nmRenderQuiz(nmRoot());
            if (sc) sc.scrollTop = top;
            showAppToast(t('nm_own_meal_added'));
        });
        if (!busy && !result) setTimeout(() => { ta.focus(); try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch { /* old browser */ } }, 60);
    };
    render();
}
// אחרי השמירה: התזכורת של משהו קטן בערב - בשעה שנבחרה
async function nmQuizAfterSave(q) {
    if (q.late === 'eat' || q.late === 'drink') await nmSyncReminders({ pos: 'late', time: q.lateTime || NEW_ME_LATE_TIME, enabled: true });
    // ✏️ the likes and the diets of the questionnaire are saved only now (nmlCommitDraft / nmcCommitDraft)
    if (typeof nmlCommitDraft === 'function') nmlCommitDraft(q);
    if (typeof nmcCommitDraft === 'function') nmcCommitDraft(q);
}
// 📅 at the end of the questionnaire (her ask 2026-12-22: "and when it finishes, of course, a tour that explains it is also in
// My Routine"): two steps - the meals inside My Routine (only when the routine has a meal the menu took the place of - soft)
// and in My Day › Nutrition, with where to turn it off. Only when the menu is in the day (routine_sync). First purchase: after
// the Nourish+ tour and Me1's heart; filling it again: right after saving
let nmRtTourPending = false;
const NM_RT_TOUR_STEPS = [
    { id: 'nmr_routine', ch: 'newme', ctx: 'routine', icon: '📅', target: () => (typeof appTourVisible === 'function' ? appTourVisible('#daily-board-body .is-newme-meal') : null), titleKey: 'daily_board_title', text: 'nm_rt_tour_routine', soft: true },
    { id: 'nmr_myday', ch: 'newme', ctx: 'myday', icon: '🍽️', target: '#myday-filters .myday-filter.is-food', titleKey: 'today_tasks_title', text: 'nm_rt_tour_myday',
        textVars: () => ({ food: t('myday_filter_food'), routine: t('daily_board_title'), sync: t('routine_newme_sync_label') }) },
];
function nmQueueRoutineTour() {
    if (!nmRtTourPending) return;
    let tries = 0;
    const attempt = () => {
        if (!nmRtTourPending) return;
        const busy = (typeof appTourActive !== 'undefined' && appTourActive) || nmTourPending()
            || document.querySelector('.nm-sheet-overlay, .nm1-stage, .sr-reveal, .glass-ach-overlay, .gach-overlay, .disc-gift-ov, .magic-paint');
        if (busy) { if (++tries < 80) setTimeout(attempt, 700); return; }
        nmRtTourPending = false;
        if (!hasNewMe || !nmProfile || !nmRoutineSyncOn() || typeof openAppTour !== 'function') return;
        openAppTour(true, () => { if (typeof openNewMe === 'function') openNewMe('home'); }, { steps: NM_RT_TOUR_STEPS });
    };
    setTimeout(attempt, 1200);
}
// הבחירות שבתוך אפשרויות - רק הקבוצות שנבחרו בהן (השאר נשארות על ברירת המחדל)
function nmQuizPicksRow(q) {
    const picks = {};
    Object.keys(q.picks || {}).forEach(g => { if (NEW_ME_PICKS[g] && Array.isArray(q.picks[g]) && q.picks[g].length) picks[g] = q.picks[g].slice(0, NEW_ME_PICKS_MAX); });
    // ✏️ "אחר" בערב (ר' nmOpenPickOther)
    const custom = {};
    NM_PICK_CUSTOM_GROUPS.forEach(g => { const c = q.picks && q.picks.custom && q.picks.custom[g]; if (c && c.text && Number(c.kcal) > 0) custom[g] = { text: String(c.text).slice(0, 80), kcal: Math.round(Number(c.kcal)), protein: Number(c.protein) || 0 }; });
    if (Object.keys(custom).length) picks.custom = custom;
    return Object.keys(picks).length ? picks : null;
}
// "בניית התפריט" בלי השאלון המלא: שומרים רק את מה שנשאל (ארוחות ושעות, ערב, הבחירות)
async function nmQuizFinishMenuOnly(q) {
    const timesState = nmTimes && nmTimes.mode ? nmTimes : null;
    if (timesState) {
        await nmUncheckRemoved(timesState);
    }
    const row = { picks: nmQuizPicksRow(q), ...nmQuizSideRow(q), updated_at: new Date().toISOString() };
    NEW_ME_SLOTS.forEach(slot => { row['choice_' + slot] = q.choices[slot]; row['choice2_' + slot] = (q.choices2 && q.choices2[slot]) || null; });
    if (q.late) row.late_choice = q.late;
    // 🎯 מספר משלך - אם בסוף התפריט נבחר "שינוי", נשמר המספר החדש
    const goalBefore = nmGoal();
    if (q.custom) row.kcal_goal = nmQuizKcalRow(q);
    const tlWas = nmRoutineSyncOn();
    const tlOn = nmQuizTimelineRow(q, row, timesState);
    if (timesState) Object.assign(row, nmTimesProfileRow());
    const { data, error } = await supabaseClient.from('new_me_profile').update(row).eq('user_id', currentUserId).select().maybeSingle();
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    nmProfile = data || { ...nmProfile, ...row };
    if (timesState) await nmTimesApplyAfterSave(timesState);
    await nmQuizAfterSave(q);
    nmQuizTimelineAfter(tlOn, tlWas);
    if (nmGoal() !== goalBefore) await nmSyncCalorieGoal();
    nmTimes = null;
    nmQuiz = null;
    nmView = 'home';
    // 📅 the menu came into the day just now - the short tour of where it is
    nmRtTourPending = !!tlOn && !tlWas;
    await renderNewMe();
    showAppToast(t('item_updated_success'));
    nmQueueRoutineTour();
}

function nmQuizBack() {
    if (nmQuiz.step === 0) { const back = nmQuiz.menuOnly ? (nmQuiz.returnTo || 'settings') : nmQuiz.fresh ? 'home' : 'settings'; nmQuiz = null; nmTimes = null; nmView = back; renderNewMe(); return; }
    nmQuiz.step--;
    nmRenderQuiz(nmRoot());
}

// עד 2 אהובות לכל ארוחה: הראשונה היא מה שמוצג, השנייה "או". נגיעה בשנייה מורידה אותה; בראשונה - השנייה עולה במקומה
function nmQuizPick(slot, opt) {
    const q = nmQuiz;
    if (!q) return;
    q.choices2 = q.choices2 || {};
    (q.touched = q.touched || {})[slot] = 1;
    const first = q.choices[slot], second = q.choices2[slot];
    if (opt === first) { if (second) { q.choices[slot] = second; q.choices2[slot] = null; } }
    else if (opt === second) q.choices2[slot] = null;
    else q.choices2[slot] = opt;
    nmRenderQuiz(nmRoot());
}
async function nmQuizNext() {
    const q = nmQuiz;
    const id = nmQuizStepId();
    if (id === 'agree' && !q.agreed) return;
    if (id === 'about') {
        if (String(q.name || '').trim().length < 2) { showAppToast(t('nm_q_full_name_missing'), 'error'); return; }
        // המשקל הנוכחי לא חובה (לפי בקשה מפורשת: "משקל נוכחי גם שלא יהיה חובה") - רק אם נכתב, שיהיה הגיוני
        const w = parseFloat(q.weight);
        if (String(q.weight || '').trim() && !(w >= 20 && w <= 400)) { showAppToast(t('nm_q_weight_missing'), 'error'); return; }
    }
    if (id === 'times' && !(nmTimes && nmTimes.mode)) return;
    if (q.step < nmQuizTotal() - 1) { q.step++; nmRenderQuiz(nmRoot()); nmScrollTop(); return; }
    if (q.menuOnly) { await nmQuizFinishMenuOnly(q); return; }
    // בפעם הראשונה (קונה חדש/ה, או "קנייה" של מנהלת המוצר) - בסוף Me1 שמח ומשם לסיור
    const firstTime = !q.fromSettings && (q.fresh || !nmProfile);
    const today = getLocalDateString();
    const goal = parseFloat(q.goal);
    const startW = parseFloat(q.weight);
    const startWeight = startW >= 20 && startW <= 400 ? startW : null;
    const row = {
        user_id: currentUserId,
        plan: q.plan,
        kcal_goal: nmQuizKcalRow(q),
        start_weight: startWeight,
        goal_weight: goal > 0 ? goal : null,
        disclaimer_accepted_at: new Date().toISOString(),
        disclaimer_version: NEW_ME_DISCLAIMER_VERSION,
        choice_meal1: q.choices.meal1, choice_snack1: q.choices.snack1,
        choice_meal2: q.choices.meal2, choice_snack2: q.choices.snack2,
        choice2_meal1: (q.choices2 && q.choices2.meal1) || null, choice2_snack1: (q.choices2 && q.choices2.snack1) || null,
        choice2_meal2: (q.choices2 && q.choices2.meal2) || null, choice2_snack2: (q.choices2 && q.choices2.snack2) || null,
        // dinner of "3 meals + 2 snacks" (kept also when another structure is picked - it comes back as it was)
        choice_meal3: q.choices.meal3 || null, choice2_meal3: (q.choices2 && q.choices2.meal3) || null,
        cert_name: String(q.name || '').trim().slice(0, 60),
        updated_at: new Date().toISOString(),
    };
    if (q.late) row.late_choice = q.late;
    // 🌿 יום חופשי בשבוע (רק אם נענה)
    if (q.freeAns) Object.assign(row, nmFreeDayRow(q.freeAns === 'yes' && q.freeDay != null ? q.freeDay : null));
    // הבחירות שבתוך אפשרויות (ממרחים, דגני בוקר, חלב, דברים קלים)
    row.picks = nmQuizPicksRow(q);
    Object.assign(row, nmQuizSideRow(q));
    // שאלון חוזר בלי משקל - המשקל ההתחלתי שכבר נשמר נשאר
    if (startWeight == null && nmProfile) delete row.start_weight;
    // שעות האוכל מהשלב שלהן: הארוחות שהוסרו, הסדר לפי השעות, ושנשאל
    const timesState = nmTimes && nmTimes.mode ? nmTimes : null;
    // 📅 התפריט בציר היום (בסוף שלב התפריט) - לפני השעות, כי "לא" משאיר את הארוחות שבשגרה גלויות
    const tlWas = nmRoutineSyncOn();
    const tlOn = nmQuizTimelineRow(q, row, timesState);
    if (timesState) Object.assign(row, nmTimesProfileRow());
    // מסע חדש מתחיל ביום הראשון של התוכנית; מילוי השאלון מחדש לא מאפס את "יום X"
    if (!nmProfile) row.started_on = today;
    const { data, error } = await supabaseClient.from('new_me_profile').upsert(row, { onConflict: 'user_id' }).select().maybeSingle();
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    nmProfile = data || { ...nmProfile, ...row };
    if (timesState) await nmTimesApplyAfterSave(timesState);
    await nmQuizAfterSave(q);
    nmQuizTimelineAfter(tlOn, tlWas);
    nmTimes = null;
    // המשקל ההתחלתי נכנס גם למעקב המשקל הקיים (אותה טבלה בדיוק)
    if (startWeight) await insertWeightRecord(startWeight, today, NM_NAME);
    if (typeof loadWeightHistory === 'function') loadWeightHistory();
    await nmSyncCalorieGoal();
    nmQuiz = null;
    nmQuizClearDraft();
    nmView = 'home';
    if (firstTime && typeof nm1Joy === 'function') nm1JoyPending = true;
    // 📅 the short tour of where the menu is in the day - the first time after the Nourish+ tour (nmStartTour), otherwise now
    nmRtTourPending = !!tlOn;
    await renderNewMe();
    if (!(firstTime && typeof nm1Joy === 'function')) nmQueueRoutineTour();
}

// יעד הקלוריות היומי של האפליקציה = התוכנית, כדי שהצצה להיום/מדדי קלוריות יתאימו
async function nmSyncCalorieGoal() {
    if (!nmProfile) return;
    const goal = nmGoal();
    cachedCalorieGoal = goal;
    localStorage.setItem(calorieDailyGoalKey(), String(goal));
    const input = document.getElementById('calorie-daily-goal-input');
    if (input) input.value = goal;
    updateNutritionGoalProgress();
    await supabaseClient.from('nutrition_goals').upsert({ user_id: currentUserId, username: currentUsername, calorie_goal: goal, protein_goal: getProteinDailyGoal() }, { onConflict: 'user_id' });
}

// ---------- נתוני יום ----------
async function nmLoadToday() {
    const today = getLocalDateString();
    const [{ data }, { data: tracker }, { data: saved }, { data: days }, { data: rems }, { data: custom }, burned] = await Promise.all([
        supabaseClient.from('new_me_checkins').select('*').eq('user_id', currentUserId).eq('checkin_date', today),
        supabaseClient.from('calorie_tracker').select('id, meal_type, food_description, calories, protein_grams, source').eq('user_id', currentUserId).eq('date', today),
        supabaseClient.from('new_me_saved_drinks').select('*').eq('user_id', currentUserId).order('created_at', { ascending: true }),
        supabaseClient.from('new_me_days').select('*').eq('user_id', currentUserId).gte('day', nmWeekStart()).lte('day', nmAddDays(nmWeekEnd(), 7)),
        supabaseClient.from('new_me_reminders').select('*').eq('user_id', currentUserId).order('position', { ascending: true }),
        supabaseClient.from('new_me_custom_meals').select('*').eq('user_id', currentUserId).order('created_at', { ascending: true }),
        typeof loadBurnedKcalForDate === 'function' ? loadBurnedKcalForDate(today) : Promise.resolve(0),
    ]);
    nmTodayCheckins = {};
    (data || []).forEach(r => { nmTodayCheckins[r.slot] = r; });
    nmTrackerToday = tracker || [];
    nmSavedDrinks = saved || [];
    nmWeekDays = days || [];
    nmToday = nmWeekDays.find(d => d.day === today) || null;
    nmReminders = rems || [];
    nmCustomMeals = custom || [];
    nmBurnedToday = Number(burned) || 0;
}

// נתוני המסע: סיכום לכל יום (בדיקות / קלוריות / ארוחה חופשית / צ'ק-אין), הישגים, משקל
async function nmLoadJourney() {
    const [{ data: stats }, { data: badges }, { data: weights }, { data: photo }, { data: meas }] = await Promise.all([
        supabaseClient.rpc('new_me_day_stats', { p_from: nmStartDay(), p_to: getLocalDateString() }),
        supabaseClient.from('new_me_achievements').select('badge, earned_at').eq('user_id', currentUserId),
        supabaseClient.from('weight_tracker').select('weight_date, weight_value').eq('user_id', currentUserId).order('weight_date', { ascending: true }),
        supabaseClient.from('new_me_photos').select('taken_on').eq('user_id', currentUserId).order('taken_on', { ascending: false }).limit(1),
        supabaseClient.from('new_me_measurements').select('id').eq('user_id', currentUserId).limit(1),
    ]);
    nmStats = stats || [];
    nmBadges = {};
    (badges || []).forEach(b => { nmBadges[b.badge] = b.earned_at; });
    nmWeights = weights || [];
    nmLastPhotoDay = photo && photo[0] ? photo[0].taken_on : null;
    nmHasMeasure = !!(meas && meas.length);
    nmJourneyLoaded = true;
}

// שורת new_me_days - upsert חלקי (רק העמודות שנשלחו מתעדכנות) + עדכון המטמון
async function nmUpsertDay(day, fields) {
    const row = { user_id: currentUserId, day, ...fields, updated_at: new Date().toISOString() };
    const { data, error } = await supabaseClient.from('new_me_days').upsert(row, { onConflict: 'user_id,day' }).select().maybeSingle();
    if (error) { showAppToast(t('nm_save_error'), 'error'); return null; }
    const saved = data || row;
    nmWeekDays = nmWeekDays.filter(d => d.day !== day).concat(saved);
    if (day === getLocalDateString()) nmToday = saved;
    return saved;
}

function nmIsDrinkRow(r) { return String(r.meal_type || '').startsWith('nm_drink'); }

// סנכרון מלא: הסכום נלקח מ-calorie_tracker (אותו מקור כמו ההצצה להיום ומעקב הארוחות),
// כך שגם קפה מההוספה המהירה נספר בטבעת. מפוצל לתוכנית / שתייה / תוספות רק לתצוגה
function nmEatenToday() {
    const total = nmTrackerToday.reduce((a, r) => ({ kcal: a.kcal + (Number(r.calories) || 0), protein: a.protein + (Number(r.protein_grams) || 0) }), { kcal: 0, protein: 0 });
    const plan = Object.values(nmTodayCheckins).reduce((a, r) => a + (r.kcal || 0), 0) + nmTrackerToday.filter(r => r.meal_type === NEW_ME_SIDE_MEAL_TYPE).reduce((a, r) => a + (Number(r.calories) || 0), 0);
    const drinks = nmTrackerToday.filter(nmIsDrinkRow).reduce((a, r) => a + (Number(r.calories) || 0), 0);
    return { kcal: total.kcal, protein: total.protein, plan, drinks, extra: Math.max(0, total.kcal - plan - drinks) };
}

// ארוחה שירדה מהתפריט (פחות ארוחות ביום): הקלוריות שלה מתחלקות בין שאר הארוחות, לכל אחת לפי הגודל שלה, מעוגל ל-5 -
// כך שסך היום נשאר כמו בתוכנית (לפי בקשה מפורשת: "לא משנה מה תבחרו הקלוריות ישארו כי נוסיף/נוריד לכל ארוחה מה שצריך")
// ארוחה קטנה בכוונה (ארוחת הבוקר הקטנה, small): כמה היא משאירה מהיעד שלה - זה מתחלק בין שאר הארוחות, כמו ארוחה שירדה
// (לפי בקשה מפורשת: "לא משנה מה תבחרו הקלוריות ישארו")
function nmSmallGap(slot) {
    if (!nmProfile || nmIsFree(slot)) return 0;
    const it = nmItemInfo(nmTodayKey(slot));
    const plan = NEW_ME_PLANS[nmProfile.plan] || NEW_ME_PLANS[1300];
    return it && it.small && plan[slot] ? Math.max(0, plan[slot].target - it.kcal - (slot === 'meal1' && nmSideOn() ? nmSideKcal() : 0)) : 0;
}
// ⚖️ איזון היום (לפי בקשה מפורשת, 2026-10-12: "שהכל יסתכם ב1300 \ 1500 מצידי תוריד דברים מארוחות... כל תיקון חשוב כל
// בחירה"): הארוחות + ~150 לשתייה + ~100 ב-21:00 (רק כשנבחר "משהו קטן") = בדיוק התוכנית. מה שחסר או עודף - ארוחה שירדה,
// ארוחת בוקר קטנה, אפשרות קטנה או גדולה מהיעד, ה-100 של 21:00 - נוסף לארוחות או יורד מהן, לכל אחת לפי הגודל שלה, בקפיצות
// של 5 ובסכום מדויק. חלק של פחות מ-10 לא נרשם לארוחה קטנה (בלי "+5") - הוא עובר לגדולות. לא משתנות: ארוחה קטנה בכוונה,
// ארוחה חופשית (היעד שלה שמור לה, ומה שמעבר - מותר באותו יום) וארוחה שכבר סומנה (נספר מה שנרשם). אף ארוחה לא יורדת
// ביותר מ-40% - מה שלא נכנס נשאר מעל התוכנית, והאזהרה הרגילה מופיעה.
// slots: [{ slot, kcal, small, free, fixed }] - הארוחות שבתפריט (בלי אלה שירדו). מחזיר { slot: ±קלוריות }
// + מה שנבחר בשאלה השבועית ("יותר מדי" / "פחות מדי" - nmProfile.meal_adjust): הארוחה מקבלת / נותנת את הקלוריות,
// ושאר הארוחות מאזנות בדיוק, כך שסך היום לא משתנה
// goal = המספר שהיום מסתכם אליו (קלוריות אחרות); בלי - התוכנית עצמה
function nmBalance(plan, slots, late, goal) {
    const out = nmBalanceBase(plan, slots, late, goal);
    const adj = (nmProfile && nmProfile.meal_adjust) || {};
    const kc = s => Number(s.kcal) || 0;
    const movable = slots.filter(s => !s.free && !s.small && !s.fixed && kc(s) >= 50);
    const tuned = movable.filter(s => Number(adj[s.slot]));
    const others = movable.filter(s => !Number(adj[s.slot]));
    if (!tuned.length || !others.length) return out;
    let moved = 0;
    tuned.forEach(s => { const d = Math.round(Number(adj[s.slot]) / 5) * 5; out[s.slot] = (out[s.slot] || 0) + d; moved += d; });
    const w = others.reduce((a, s) => a + kc(s), 0) || 1;
    let given = 0;
    others.forEach(s => { const d = -Math.round((moved * kc(s) / w) / 5) * 5; out[s.slot] = (out[s.slot] || 0) + d; given += d; });
    const rest = -moved - given;
    if (rest) { const big = others.reduce((m, s) => (kc(s) > kc(m) ? s : m)); out[big.slot] += rest; }
    return out;
}
function nmBalanceBase(plan, slots, late, goal) {
    const P = NEW_ME_PLANS[plan] || NEW_ME_PLANS[1300];
    const kc = s => Number(s.kcal) || 0;
    const out = {};
    slots.forEach(s => { out[s.slot] = 0; });
    let diff = (Number(goal) || Number(plan) || 1300) - NEW_ME_DRINKS_KCAL - nmLateKcal(late || null)
        - slots.reduce((a, s) => a + (s.free ? (P[s.slot] ? P[s.slot].target : 0) : kc(s)), 0);
    let pool = slots.filter(s => !s.free && !s.small && !s.fixed && kc(s) >= 50);
    const shares = () => { const w = pool.reduce((a, s) => a + kc(s), 0); return pool.map(s => diff * kc(s) / w); };
    if (!diff || !pool.length) return out;
    while (pool.length > 1 && shares().some(x => Math.abs(x) < 10)) {
        const min = pool.reduce((m, s) => (kc(s) < kc(m) ? s : m));
        pool = pool.filter(s => s !== min);
    }
    const cap = s => Math.floor(kc(s) * 0.4 / 5) * 5;
    while (diff < 0 && pool.length) {
        const sh = shares();
        const over = pool.filter((s, i) => -sh[i] > cap(s));
        if (!over.length) break;
        over.forEach(s => { out[s.slot] = -cap(s); diff += cap(s); });
        pool = pool.filter(s => !over.includes(s));
    }
    if (!diff || !pool.length) return out;
    const sh = shares();
    const sign = diff < 0 ? -1 : 1;
    const units = sh.map(x => Math.abs(x) / 5);
    const base = units.map(Math.floor);
    let left = Math.round(Math.abs(diff) / 5) - base.reduce((a, b) => a + b, 0);
    units.map((u, i) => i).sort((a, b) => (units[b] - base[b]) - (units[a] - base[a]) || kc(pool[b]) - kc(pool[a])).forEach(i => { if (left > 0) { base[i]++; left--; } });
    pool.forEach((s, i) => { out[s.slot] = sign * base[i] * 5; });
    // מה שלא מתחלק ל-5 (ארוחה אישית עם מספר "עקום") - לגדולה
    const rest = diff - pool.reduce((a, s) => a + out[s.slot], 0);
    if (rest) { const big = pool.reduce((m, s) => (kc(s) > kc(m) ? s : m)); out[big.slot] += rest; }
    return out;
}
// ---------- 🍽️ השאלה השבועית על הארוחות (לפי בקשה מפורשת, 2026-11-15: "אחרי שבוע... איך הארוחות שלכם? יותר מידי
// פחות מידי?... ולפי זה לשנות... שיקפוץ... רק אם המשתמש... סימן וי על ארוחות... לפחות 5 ימים מתוך 7") ----------
// קופצת במסך הארוחות, פעם בשבוע, אחרי שבוע במסע, ורק כשהיו ✓ על ארוחות ב-5 מתוך 7 הימים האחרונים. "יותר מדי" מוריד
// 50 קלוריות מהארוחה ו"פחות מדי" מוסיף 50 (עד ±150), ושאר הארוחות מאזנות (nmBalance) - סך היום נשאר כמו בתוכנית
const NM_REVIEW_STEP = 50, NM_REVIEW_MAX = 150;
function nmMealReviewDue() {
    if (!nmProfile || !nmJourneyLoaded || nmView !== 'day' || document.querySelector('.nm-review-sheet')) return false;
    if (nmJourneyDay() < 8) return false;
    const last = nmProfile.meal_review_at ? new Date(nmProfile.meal_review_at).getTime() : 0;
    if (last && Date.now() - last < 7 * 86400000) return false;
    const today = getLocalDateString();
    const from = new Date(); from.setDate(from.getDate() - 7);
    const fromStr = getLocalDateString(from);
    const days = nmStats.filter(r => r.day >= fromStr && r.day < today && (Number(r.checks) || 0) > 0).length;
    return days >= 5;
}
function nmMaybeMealReview(force) {
    if (force ? document.querySelector('.nm-review-sheet') : !nmMealReviewDue()) return;
    const slots = nmActiveOrder().filter(s => !nmIsFree(s));
    if (!slots.length) return;
    const choice = {};
    const opts = [['less', 'nm_review_too_much'], ['ok', 'nm_review_ok'], ['more', 'nm_review_too_little']];
    const ov = nmOpenSheet(`
        <h3 class="nm-review-title">${nmEsc(t('nm_review_title'))}</h3>
        <div class="nm-review-list">${slots.map(slot => `<div class="nm-review-row" data-slot="${slot}">
            <span class="nm-review-name">${nmEsc(nmSlotName(slot))}</span>
            <div class="nm-review-picks" role="radiogroup" aria-label="${nmEsc(nmSlotName(slot))}">${opts.map(([v, k]) => `<button type="button" role="radio" aria-checked="false" class="nm-review-pick" data-v="${v}">${nmEsc(t(k))}</button>`).join('')}</div>
        </div>`).join('')}</div>
        <div class="nm-review-actions">
            <button type="button" class="nm-btn-ghost" data-later>${nmEsc(t('nm_review_later'))}</button>
            <button type="button" class="nm-btn-primary" data-save>${nmEsc(t('nm_review_save'))}</button>
        </div>`, 'nm-review-sheet', () => nmSaveMealReview(null));
    ov.querySelectorAll('.nm-review-row').forEach(row => {
        row.addEventListener('click', e => {
            const b = e.target.closest('.nm-review-pick');
            if (!b) return;
            choice[row.dataset.slot] = b.dataset.v;
            row.querySelectorAll('.nm-review-pick').forEach(x => { const on = x === b; x.classList.toggle('selected', on); x.setAttribute('aria-checked', String(on)); });
        });
    });
    ov.querySelector('[data-later]').addEventListener('click', () => { ov.remove(); nmSaveMealReview(null); });
    ov.querySelector('[data-save]').addEventListener('click', () => { ov.remove(); nmSaveMealReview(choice); });
}
async function nmSaveMealReview(choice) {
    if (!nmProfile) return;
    const adj = { ...(nmProfile.meal_adjust || {}) };
    let changed = false;
    Object.entries(choice || {}).forEach(([slot, v]) => {
        if (v === 'ok') return;
        const cur = Number(adj[slot]) || 0;
        const next = Math.max(-NM_REVIEW_MAX, Math.min(NM_REVIEW_MAX, cur + (v === 'less' ? -NM_REVIEW_STEP : NM_REVIEW_STEP)));
        if (next !== cur) { adj[slot] = next; changed = true; }
    });
    const fields = { meal_review_at: new Date().toISOString() };
    if (changed) fields.meal_adjust = adj;
    const prev = { meal_adjust: nmProfile.meal_adjust, meal_review_at: nmProfile.meal_review_at };
    Object.assign(nmProfile, fields);
    const { error } = await supabaseClient.from('new_me_profile').update({ ...fields, updated_at: new Date().toISOString() }).eq('user_id', currentUserId);
    if (error) { Object.assign(nmProfile, prev); showAppToast(t('nm_save_error'), 'error'); return; }
    if (changed) { showAppToast(t('nm_review_saved')); nmRenderView(nmRoot()); nmAfterTrackerChange(); }
}

// ---------- 🌱 the adaptation week (her ask 2026-12-24: "לעשות שבוע ראשון של הסתגלות לאוכל בנוריש ואז לשאול איך הלך";
// her pick: the whole menu from the first day, gently) ----------
// Days 1–7 of the journey: the menu stays the same (the day still sums exactly), but nothing says "over the goal" - the ring
// shows what was eaten, and a day with its meals marked counts as a good day. A small tag "Adaptation week – day 3 of 7" opens
// the day's tip from Sky, and once a day Sky's bubble in the hall offers it (nm-ai.js). On day 8 the week check asks how it went.
// Seen-today is kept on the device, synced (SYNC_LS_KEYS)
const NM_ADAPT_DAYS = 7;
function nmAdaptKey() { return `weekwise_nm_adapt_${currentUserId || 'x'}`; }
function nmAdaptState() { let v = null; try { v = JSON.parse(localStorage.getItem(nmAdaptKey()) || 'null'); } catch { v = null; } return v && typeof v === 'object' ? v : {}; }
function nmAdaptSave(st) { try { localStorage.setItem(nmAdaptKey(), JSON.stringify(st)); } catch { /* private mode */ } }
function nmAdaptDayOf(ds) {
    if (!nmProfile || !ds) return 0;
    // a fresh start of the menu from the talk with Sky (nm-sky-talk.js) brings a new adaptation week from that day
    const n = nmDaysBetween(typeof nskBaseFor === 'function' ? nskBaseFor(ds) : nmStartDay(), ds) + 1;
    return n >= 1 && n <= NM_ADAPT_DAYS ? n : 0;
}
function nmAdaptDay() { return nmAdaptDayOf(getLocalDateString()); }
function nmAdaptTagText(n) { return t('nm_adapt_tag').replace('{n}', nmFmt(n)).replace('{total}', nmFmt(NM_ADAPT_DAYS)); }
function nmAdaptTagHtml() {
    const n = nmAdaptDay();
    return n ? `<button type="button" class="nm-adapt-tag" onclick="nmOpenAdaptTip()"><span aria-hidden="true">🌱</span> ${nmEsc(nmAdaptTagText(n))}</button>` : '';
}
function nmAdaptBubbleDue() { return !!nmAdaptDay() && nmAdaptState().seen !== getLocalDateString(); }
function nmOpenAdaptTip() {
    const n = nmAdaptDay() || 1;
    const st = nmAdaptState();
    st.seen = getLocalDateString();
    st.any = true;
    nmAdaptSave(st);
    document.querySelectorAll('.nai-sky-bub[data-kind="adapt"]').forEach(b => b.remove());
    const av = typeof naiSkyAvatar === 'function' ? naiSkyAvatar() : '';
    nmOpenSheet(`
        <h4 class="nmpe-h">${av}<span>${nmEsc(nmAdaptTagText(n))}</span></h4>
        <div class="nai-sky-say nm-adapt-say" data-day="${n}">
            <p class="nmpe-tip-t">${nmEsc(t('nm_adapt_t' + n))}</p>
            <p class="nai-answer">${nmEsc(t('nm_adapt_' + n))}</p>
        </div>
        <div class="nm-celebrate-actions"><button type="button" class="nm-btn-primary" data-close>${nmEsc(t('close_btn'))}</button></div>`, 'nmpe-sheet nm-adapt-sheet');
}

// ---------- 🗓️ "how is it going after a week?" (her ask 2026-12-22: "איך הולך לך אחרי שבוע? האם ארוחות מתאימות לך? מה לא
// עובד? ואפשרויות ואפשר גם... להתחיל מההתחלה ולנסות מחדש ארוחות יותר מתאימות") ----------
// Once, on the day's meals screen, between day 8 and day 28 of the journey (someone who is far along is not asked "after a
// week"). Do the meals fit, what isn't working (a few can be picked), and buttons by the answers: adjust the amounts (the weekly
// question above, right away), choose the meals again - only the meals: what is loved and the special diet stay (her pick) -
// or change the times. "Not now" asks again the next day. The answer stays on the device, synced (SYNC_LS_KEYS)
function nmWeekCheckKey() { return `weekwise_nm_week_check_${currentUserId || 'x'}`; }
function nmWeekCheckState() { try { return JSON.parse(localStorage.getItem(nmWeekCheckKey()) || 'null'); } catch { return null; } }
function nmWeekCheckSave(st) { try { localStorage.setItem(nmWeekCheckKey(), JSON.stringify(st)); } catch { /* פרטי */ } }
function nmWeekCheckDue() {
    if (!nmProfile || !nmJourneyLoaded || nmView !== 'day' || document.querySelector('.nm-sheet-overlay')) return false;
    const day = nmJourneyDay();
    // from day 14 the talk with Sky asks the same (and more) - nm-sky-talk.js
    if (day < 8 || day > (typeof nskDue === 'function' ? 13 : 28)) return false;
    const st = nmWeekCheckState();
    return !(st && (st.done || st.later === getLocalDateString()));
}
const NM_WK_FIT = ['yes', 'some', 'no'];
const NM_WK_ISSUES = ['amounts', 'hungry', 'taste', 'time', 'hours'];
function nmMaybeWeekCheck() {
    if (!nmWeekCheckDue()) return false;
    const ans = { fit: null, issues: new Set() };
    const ov = nmOpenSheet(`
        <h3 class="nm-review-title">${nmEsc(t(nmAdaptState().any ? 'nm_wk_title_adapt' : 'nm_wk_title'))}</h3>
        <p class="nm-wk-q">${nmEsc(t('nm_wk_fit_q'))}</p>
        <div class="nm-review-picks nm-wk-fit" role="radiogroup" aria-label="${nmEsc(t('nm_wk_fit_q'))}">${NM_WK_FIT.map(v => `<button type="button" role="radio" aria-checked="false" class="nm-review-pick" data-fit="${v}">${nmEsc(t('nm_wk_fit_' + v))}</button>`).join('')}</div>
        <p class="nm-wk-q">${nmEsc(t('nm_wk_issue_q'))}</p>
        <div class="nm-wk-issues" role="group" aria-label="${nmEsc(t('nm_wk_issue_q'))}">${NM_WK_ISSUES.map(v => `<button type="button" aria-pressed="false" class="nm-review-pick" data-issue="${v}">${nmEsc(t('nm_wk_issue_' + v))}</button>`).join('')}</div>
        <div class="nm-wk-do" hidden></div>
        <div class="nm-review-actions">
            <button type="button" class="nm-btn-ghost" data-later>${nmEsc(t('nm_review_later'))}</button>
            <button type="button" class="nm-btn-primary" data-done>${nmEsc(t('nm_wk_done'))}</button>
        </div>`, 'nm-review-sheet nm-wk-sheet', () => nmWeekCheckSave({ later: getLocalDateString() }));
    const doBox = ov.querySelector('.nm-wk-do');
    // the buttons that fit the answers
    const drawDo = () => {
        const is = k => ans.issues.has(k);
        const acts = [];
        if (is('taste') || is('time') || ans.fit === 'no') acts.push(['meals', 'nm_wk_do_meals']);
        if (is('amounts') || is('hungry')) acts.push(['amounts', 'nm_wk_do_amounts']);
        if (is('hours')) acts.push(['hours', 'nm_wk_do_hours']);
        doBox.hidden = !acts.length;
        doBox.innerHTML = acts.map(([a, k], i) => `<button type="button" class="${i ? 'nm-btn-ghost' : 'nm-btn-primary'} nm-wk-act" data-act="${a}">${nmEsc(t(k))}</button>`).join('');
    };
    const finish = () => { nmWeekCheckSave({ done: true, at: new Date().toISOString(), fit: ans.fit, issues: [...ans.issues] }); ov.remove(); };
    ov.addEventListener('click', e => {
        const f = e.target.closest('[data-fit]');
        if (f) {
            ans.fit = f.dataset.fit;
            ov.querySelectorAll('[data-fit]').forEach(x => { const on = x === f; x.classList.toggle('selected', on); x.setAttribute('aria-checked', String(on)); });
            drawDo();
            return;
        }
        const is = e.target.closest('[data-issue]');
        if (is) {
            const k = is.dataset.issue;
            if (ans.issues.has(k)) ans.issues.delete(k); else ans.issues.add(k);
            is.classList.toggle('selected', ans.issues.has(k));
            is.setAttribute('aria-pressed', String(ans.issues.has(k)));
            drawDo();
            return;
        }
        const act = e.target.closest('[data-act]');
        if (act) {
            finish();
            const a = act.dataset.act;
            if (a === 'amounts') nmMaybeMealReview(true);
            // only the meals again - from the pictures (or the menu), what is loved and the diet stay
            else if (a === 'meals') nmStartMenuQuiz('day', 'pics');
            else if (a === 'hours') nmStartMenuQuiz('day', 'times');
            return;
        }
        if (e.target.closest('[data-later]')) { nmWeekCheckSave({ later: getLocalDateString() }); ov.remove(); return; }
        if (e.target.closest('[data-done]')) {
            const good = ans.fit === 'yes' && !ans.issues.size;
            finish();
            if (good) showAppToast(t('nm_wk_thanks'));
        }
    });
    return true;
}

// הארוחות של היום לאיזון. overrides: { slot: key } - "מה אם" (למשל לפני החלפה)
function nmBalanceSlots(overrides) {
    const slots = nmActiveOrder().map(slot => {
        const free = nmIsFree(slot);
        const ov = overrides && overrides[slot];
        const it = free ? null : nmItemInfo(ov || nmTodayKey(slot));
        const ck = !ov && nmTodayCheckins[slot];
        return { slot, free, small: !!(it && it.small), fixed: !!ck || !!(it && it.fixed), kcal: ck ? Number(ck.kcal) || 0 : free ? nmFreeKcal() : (it ? it.kcal : 0) };
    });
    // 🕐 הארוחה הקטנה הנוספת נספרת ביום כמו שהיא (בלי תיקון)
    if (nmSideOn(overrides)) slots.push({ slot: 'side', small: true, fixed: true, kcal: nmSideKcal() });
    return slots;
}
function nmTodayBalance(overrides) { return nmProfile ? nmBalance(nmProfile.plan, nmBalanceSlots(overrides), nmLateChoice(), nmGoal()) : {}; }
// התיקון של ארוחה היום (+ נוסף לה / − יורד ממנה). ארוחה שכבר סומנה - מה שנרשם בה לעומת הארוחה עצמה
function nmSlotExtra(slot) {
    if (!nmProfile || nmIsFree(slot) || nmHiddenSlots().includes(slot)) return 0;
    const ck = nmTodayCheckins[slot];
    if (ck) { const it = nmItemInfo(nmTodayKey(slot)); return it && ck.option_id === it.key ? (Number(ck.kcal) || 0) - it.kcal : 0; }
    return nmTodayBalance()[slot] || 0;
}
// השורה הקטנה מתחת לארוחה: כמה נוסף לה ומה אפשר להוסיף, או כמה יורד ממנה וממה
function nmExtraLineHtml(slot) {
    const n = nmSlotExtra(slot);
    if (!n) return '';
    let key, ideas;
    if (n > 0) {
        ideas = t(n < 80 ? 'nm_extra_ideas_s' : n < 160 ? 'nm_extra_ideas_m' : 'nm_extra_ideas_l');
        // מאיפה הקלוריות: מהארוחה שירדה, מארוחת הבוקר הקטנה, או השלמה לתוכנית (אפשרות קטנה מהיעד)
        key = nmHiddenSlots().length ? 'nm_extra_line' : nmActiveOrder().some(s => nmSmallGap(s) > 0) ? 'nm_extra_line_small' : 'nm_extra_line_fill';
    } else {
        ideas = t(n > -80 ? 'nm_less_ideas_s' : n > -160 ? 'nm_less_ideas_m' : 'nm_less_ideas_l');
        key = nmLateKcal() ? 'nm_less_line_late' : 'nm_less_line';
    }
    // תיקון קטן (פחות מ-40) - רק כמה, בלי רעיונות (פרי שלם על 15 קלוריות לא מתאים): החלק שלפני המקף
    let tpl = nmEsc(t(key));
    if (Math.abs(n) < 40 && tpl.includes('–')) tpl = tpl.split('–')[0].trim();
    return `<div class="nm-extra-line${n < 0 ? ' less' : ''}" data-extra="${n}">${tpl.replace('{n}', nmSignedHtml(n)).replace('{plan}', nmFmt(nmGoal())).replace('{time}', nmEsc(nmLateTime())).replace('{ideas}', nmEsc(ideas))}</div>`;
}
// סה"כ התפריט של היום (כולל החלפות, ארוחה חופשית והתיקונים) + תקציב השתייה + 21:00 - מול יעד התוכנית
function nmMenuTotal(overrides) {
    if (!nmProfile) return 0;
    const slots = nmBalanceSlots(overrides);
    const bal = nmBalance(nmProfile.plan, slots, nmLateChoice(), nmGoal());
    // ארוחה שכבר סומנה נספרת כמו שנרשמה (גם כשהיא לא בדיוק אותה ארוחה)
    return slots.reduce((a, s) => a + s.kcal + (bal[s.slot] || 0), 0) + NEW_ME_DRINKS_KCAL + nmLateKcal();
}
// כמה קלוריות פנויות בתפריט של היום עד סך התוכנית (אחרי שהוסרה ארוחה או נבחרה ארוחה קטנה יותר)
function nmMenuRoom() { return Math.max(0, nmGoal() - nmMenuTotal()); }
function nmRound5(n) { return Math.max(5, Math.round((Number(n) || 0) / 5) * 5); }

// אחרי כל שינוי - מרעננים את מעקב הארוחות/ההצצה להיום (אותו סכום בכל מקום)
function nmAfterTrackerChange() {
    refreshTodayNutritionViewIfOpen();
    if (typeof loadStats === 'function') loadStats();
    // ✓ / החלפה ב-New Me מתעדכנים גם במסך הבית (האריח וציר הזמן של "היום שלי")
    if (nmHomeDataDay === getLocalDateString()) { nmRenderHomeTile(); if (typeof loadTodayTasks === 'function') loadTodayTasks(); }
    if (typeof nmgRenderHud === 'function') nmgRenderHud();
}

// ---------- מסע: יום X, רצף, אבני דרך ----------
function nmStartDay() { return (nmProfile && (nmProfile.started_on || String(nmProfile.created_at || '').slice(0, 10))) || getLocalDateString(); }
function nmJourneyDay() { return Math.max(1, nmDaysBetween(nmStartDay(), getLocalDateString()) + 1); }
// יום טוב: ✓ על 3 ארוחות לפחות ובלי לעבור את יעד הקלוריות ביותר מ-10%. ביום של ארוחה
// חופשית מתוכננת היום נספר גם אם עבר את היעד (לפי בקשה מפורשת)
// עם פחות ארוחות בתפריט (למשל 2 + נשנוש) - מספיק לסמן את כולן; שריפה באימונים מגדילה את התקרה
// מ-2026-12-17 היעד קבוע ("היעד היומי הקבוע נשאר") - ימים שכבר עברו נשארים לפי הכלל הקודם (יעד + מה שנשרף), כדי שרצף או אבן שכבר הושגו לא ייעלמו
const NM_FIXED_GOAL_FROM = '2026-12-17';
function nmDayGoal(r) { return nmGoal() + (r && r.day < NM_FIXED_GOAL_FROM ? Number(r.burned) || 0 : 0); }
// in the adaptation week (days 1–7) a day with its meals marked is good even above the goal - nothing is "over" that week
function nmIsGoodDay(r) { return r.checks >= nmGoodDayChecks() && (r.free || nmAdaptDayOf(r.day) > 0 || r.kcal <= nmDayGoal(r) * 1.1); }
// 🌿 יום חופשי בשבוע (בקשתה 2026-12-19: "כמו ארוחת צ'יט אבל יום שלם בלי להשתגע אבל אפשר לאכול קצת מהכל"): יום אחד בשבוע
// בלי התפריט. ביום הזה הרצף לא נשבר (וגם לא גדל), ובאתגרים הוא לא נחשב יום שהוחמץ. free_day = 0 (ראשון) עד 6, מ-free_day_since
function nmFreeWeekday() { const v = nmProfile && nmProfile.free_day; return v === null || v === undefined || v === '' ? null : Number(v); }
function nmIsFreeDay(ds) {
    const w = nmFreeWeekday();
    if (w == null || !ds) return false;
    if (nmProfile.free_day_since && ds < nmProfile.free_day_since) return false;
    return nmDate(ds).getDay() === w;
}
function nmStreaks() {
    const today = getLocalDateString();
    const rows = nmStats.filter(r => r.day >= nmStartDay() && r.day <= today);
    let best = 0, run = 0;
    rows.forEach(r => { if (nmIsGoodDay(r)) run++; else if (!nmIsFreeDay(r.day)) run = 0; best = Math.max(best, run); });
    // היום נספר ברצף רק כשהוא כבר "טוב"; עד אז סופרים עד אתמול (היום עוד פתוח). יום חופשי - מדלגים עליו
    let current = 0;
    for (let i = rows.length - 1; i >= 0; i--) {
        if (nmIsGoodDay(rows[i])) current++;
        else if (rows[i].day === today || nmIsFreeDay(rows[i].day)) continue;
        else break;
    }
    return { current, best, good: rows.filter(nmIsGoodDay).length, perfect: rows.filter(r => r.checks >= nmActiveOrder().length).length };
}
function nmMilestoneName(n) { return [7, 30, 60, 90].includes(n) ? t('nm_milestone_' + n) : t('nm_milestone_day').replace('{n}', nmFmt(n)); }
function nmNextMilestone(day) { return NEW_ME_MILESTONE_PATH.find(n => n > day) || (Math.floor(day / 365) + 1) * 365; }
function nmPrevMilestone(day) { const l = NEW_ME_MILESTONE_PATH.filter(n => n <= day); return l.length ? l[l.length - 1] : 0; }
function nmMilestoneWindow(day) {
    let i = NEW_ME_MILESTONE_PATH.findIndex(n => n > day);
    if (i === -1) i = NEW_ME_MILESTONE_PATH.length - 1;
    const s = Math.max(0, Math.min(i - 2, NEW_ME_MILESTONE_PATH.length - 4));
    return NEW_ME_MILESTONE_PATH.slice(s, s + 4);
}
function nmLatestWeight() {
    const w = nmWeights.filter(x => Number(x.weight_value) > 0);
    return w.length ? Number(w[w.length - 1].weight_value) : null;
}
// המשקל בתחילת הדרך: מה שנכתב בשאלון, ואם לא נכתב (לא חובה) - השקילה הראשונה מאז שהתחילו
function nmStartWeight() {
    const s = Number(nmProfile && nmProfile.start_weight);
    if (s > 0) return s;
    const since = nmStartDay();
    const first = (typeof nmWeights !== 'undefined' ? nmWeights : []).find(w => Number(w.weight_value) > 0 && w.weight_date >= since);
    return first ? Number(first.weight_value) : null;
}
function nmKgLost() {
    const s = nmStartWeight(), l = nmLatestWeight();
    return s > 0 && l ? Math.round((s - l) * 10) / 10 : 0;
}

// ---------- הישגים ----------
function nmBadgeTitle(b) {
    if (b.kind === 'streak') return t('nm_badge_streak_title').replace('{n}', b.n);
    if (b.kind === 'day') return nmMilestoneName(b.n);
    if (b.kind === 'kg') return t('nm_badge_kg_title').replace('{n}', b.n);
    return t('nm_badge_' + b.key + '_title');
}
function nmBadgeDesc(b) {
    if (b.kind === 'streak') return t('nm_badge_streak_desc').replace('{n}', b.n);
    if (b.kind === 'day') return t('nm_badge_day_desc').replace('{n}', b.n);
    if (b.kind === 'kg') return t('nm_badge_kg_desc').replace('{n}', b.n);
    return t('nm_badge_' + b.key + '_desc').replace('{q}', t('nm_checkin_title'));
}
// ימים ברציפות עם ✓ על ארוחות - "שבוע ראשון" / "חודש ראשון" / 60 / 90 הם ימים אמיתיים ברצף, לא סתם ימים מאז ההרשמה
// (לפי בקשה מפורשת, 2026-11-15: "הייתי צריכה הישג של 30 יום ברציפות וזה בטוח לא היה")
function nmActiveRunBest() {
    const today = getLocalDateString();
    let best = 0, run = 0, last = null;
    nmStats.filter(r => r.day >= nmStartDay() && r.day <= today).forEach(r => {
        if (!((Number(r.checks) || 0) > 0)) { run = 0; last = null; return; }
        run = last && nmDaysBetween(last, r.day) === 1 ? run + 1 : 1;
        last = r.day;
        best = Math.max(best, run);
    });
    return best;
}
// מה כבר הושג לפי הנתונים (קניות / החלפה / ארוחה חופשית מוענקים ברגע הפעולה עצמה)
function nmComputeEarned() {
    const out = new Set();
    const s = nmStreaks();
    const activeRun = nmActiveRunBest();
    const lost = nmKgLost();
    const latest = nmLatestWeight();
    const start = nmStartWeight() || 0, goal = Number(nmProfile.goal_weight);
    if (nmStats.some(r => r.checks > 0)) out.add('first_meal');
    if (s.perfect > 0) out.add('perfect_day');
    NEW_ME_BADGES.forEach(b => {
        if (b.kind === 'streak' && s.best >= b.n) out.add(b.key);
        if (b.kind === 'day' && activeRun >= b.n) out.add(b.key);
        if (b.kind === 'kg' && lost >= b.n) out.add(b.key);
    });
    if (goal > 0 && start > goal && latest && latest <= goal) out.add('goal_reached');
    if (nmStats.filter(r => r.mood != null).length >= 7) out.add('checkins_7');
    if (nmHasMeasure) out.add('first_measure');
    if (nmLastPhotoDay) out.add('first_photo');
    return out;
}
async function nmAwardBadges(extra = []) {
    if (!nmJourneyLoaded || !nmProfile) return;
    const earned = nmComputeEarned();
    extra.forEach(k => earned.add(k));
    // הישגי "ימים" שניתנו פעם רק לפי הזמן שעבר ולא לפי ימים ברצף - יורדים (לפי בקשה מפורשת, 2026-11-15)
    const wrong = NEW_ME_BADGES.filter(b => b.kind === 'day' && nmBadges[b.key] && !earned.has(b.key)).map(b => b.key);
    if (wrong.length) {
        wrong.forEach(k => { delete nmBadges[k]; });
        try { await supabaseClient.from('new_me_achievements').delete().eq('user_id', currentUserId).in('badge', wrong); } catch {}
        if (nmView === 'home' || nmView === 'badges') nmRefreshTileSubs();
    }
    const fresh =NEW_ME_BADGES.map(b => b.key).filter(k => earned.has(k) && !nmBadges[k]);
    if (!fresh.length) return;
    const now = new Date().toISOString();
    fresh.forEach(k => { nmBadges[k] = now; });
    const { error } = await supabaseClient.from('new_me_achievements').upsert(fresh.map(badge => ({ user_id: currentUserId, badge, earned_at: now })), { onConflict: 'user_id,badge', ignoreDuplicates: true });
    if (error) { fresh.forEach(k => { delete nmBadges[k]; }); return; }
    nmCelebrate(fresh);
    if (nmView === 'home' || nmView === 'badges') nmRefreshTileSubs();
}
function nmRefreshTileSubs() {
    const el = document.querySelector('#new-me-root .nm-tile[data-tile="badges"] .nm-tile-sub');
    if (el) el.innerHTML = nmTileSub('badges');
}

// חגיגה: מדליה גדולה + קונפטי. כמה הישגים בבת אחת - הראשון גדול והשאר ברשימה מתחתיו
function nmCelebrate(keys) {
    const list = keys.map(k => NEW_ME_BADGES.find(b => b.key === k)).filter(Boolean);
    if (!list.length) return;
    const first = list[0];
    const eyebrow = list.length > 1 ? t('nm_badges_new_many').replace('{n}', list.length) : t('nm_badge_new');
    const lines = list.map(b => `${b.icon} ${nmBadgeTitle(b)}`).join('\n');
    // כרטיס הזכוכית עם הנצנצים (הבחירה שלה, 2026-11-15: "חלון הישג 2") - גם החלון וגם התמונה לשיתוף
    if (typeof openGlassAchievement === 'function') {
        openGlassAchievement({
            eyebrow, icon: first.icon, title: nmBadgeTitle(first), desc: nmBadgeDesc(first),
            more: list.slice(1).map(b => ({ icon: b.icon, title: nmBadgeTitle(b) })),
            shareText: `🏅 ${t('nm_share_badge_text')}\n\n${lines}`, file: 'not10-nourish-achievement.png',
            shareLabel: t('nm_share'), okLabel: t('nm_celebrate_ok'),
        });
        return;
    }
    const ov = nmOpenSheet(`
        <div class="nm-celebrate-eyebrow">${nmEsc(eyebrow)}</div>
        <div class="nm-medal big" aria-hidden="true"><span>${first.icon}</span></div>
        <h3 class="nm-celebrate-title">${nmEsc(nmBadgeTitle(first))}</h3>
        <p class="nm-celebrate-desc">${nmEsc(nmBadgeDesc(first))}</p>
        ${list.length > 1 ? `<ul class="nm-celebrate-more">${list.slice(1).map(b => `<li><span aria-hidden="true">${b.icon}</span>${nmEsc(nmBadgeTitle(b))}</li>`).join('')}</ul>` : ''}
        <div class="nm-celebrate-actions">
            <button type="button" class="nm-btn-ghost" data-share>${nmEsc(t('nm_share'))}</button>
            <button type="button" class="nm-btn-primary" data-close>${withDrawnHeart(nmEsc(t('nm_celebrate_ok')))}</button>
        </div>`, 'nm-celebrate');
    const sheet = ov.querySelector('.nm-sheet');
    ov.querySelector('[data-share]').addEventListener('click', () => {
        ov.remove();
        if (typeof openSharePicker === 'function') openSharePicker(`🏅 ${t('nm_share_badge_text')}\n\n${lines}`);
    });
    if (typeof spawnGentleConfettiBurst === 'function') {
        setTimeout(() => spawnGentleConfettiBurst(sheet, 40), 150);
        setTimeout(() => spawnGentleConfettiBurst(sheet, 24), 550);
    }
}

// גיליון תחתון כללי - נסגר בלחיצה על הרקע או על כל אלמנט עם data-close (ואז onClose, אם יש)
function nmOpenSheet(html, cls, onClose) {
    const ov = document.createElement('div');
    ov.className = 'nm-sheet-overlay';
    ov.innerHTML = `<div class="nm-sheet${cls ? ' ' + cls : ''}" role="dialog" aria-modal="true"><span class="nm-sheet-grip" aria-hidden="true"></span>${html}</div>`;
    ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-close]')) { ov.remove(); if (onClose) onClose(); } });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    return ov;
}

// ---------- תצוגות ----------
function nmRenderView(root) {
    nmCaptureDrinkDrafts();
    // מצב מתקדם: מראה זהב בכל New Me (כולל הגיליונות)
    if (!NEW_ME_VIEW_TITLES[nmView] || nmView === 'pdf') nmView = 'home';
    // במסדרון בלי "חזרה למסך הבית" ובלי איור המטבח בתחתית - המסדרון הוא כל המסך
    const section = document.getElementById('new-me-section');
    if (section) section.classList.toggle('nm-hall-mode', nmView === 'home');
    // כפתור ה-PM של חשבון הפיתוח: במסדרון בתוך הציור, בשאר המסכים בצד
    const devKeys = () => { if (typeof roomRenderDevKeys === 'function') roomRenderDevKeys(); };
    // 🎮 הכפתורים הקבועים של המשחק (new-me-game.js) - תמיד מעודכנים; במסדרון גם בודקים אם הדמות גדלה (מהפך)
    const hud = () => { if (typeof nmgRenderHud === 'function') nmgRenderHud(); };
    // 🧊 Me בתלת־ממד, אם יש קובץ GLB (world3d.js) - התמונה נשארת עד שהמודל נטען
    if (nmView === 'home') { nmRenderHome(root); devKeys(); hud(); if (typeof nmgCheckEvolve === 'function') setTimeout(nmgCheckEvolve, 300); if (typeof nmg3dAfterHallRender === 'function') nmg3dAfterHallRender(); return; }
    root.innerHTML = `
        <div class="nm-subhead">
            <button type="button" class="nm-back" onclick="nmGo('home')" aria-label="${nmEsc(t('nm_back'))}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg></button>
            <h3>${NEW_ME_TILE_ICONS[nmView] || ''} ${nmEsc(t(NEW_ME_VIEW_TITLES[nmView]))}</h3>
        </div>
        <div id="nm-view-body" class="nm-view-body"></div>`;
    const body = document.getElementById('nm-view-body');
    const renderers = { day: nmRenderDay, challenges: nmRenderChallenges, gift: nmRenderGift, journey: nmRenderJourney, shop: nmRenderShop, badges: nmRenderBadges, chjournal: nmRenderChJournal, measure: nmRenderMeasure, photos: nmRenderPhotos, month: nmRenderMonth, table: nmRenderTable, reminders: nmRenderReminders, settings: nmRenderSettings, care: typeof nmRenderCare === 'function' ? nmRenderCare : nmRenderSettings };
    renderers[nmView](body);
    if (nmView === 'day') nmRestoreDrinkDrafts();
    if (nmView === 'day') setTimeout(() => { if (!nmMaybeWeekCheck()) nmMaybeMealReview(); }, 700);
    devKeys();
    hud();
}

function nmGo(view) {
    nmView = view;
    nmLateEditing = false;
    nmRenderView(nmRoot());
    nmScrollTop();
}

function nmRingHtml(eaten, goal) {
    const r = 52, c = 2 * Math.PI * r;
    const pct = goal > 0 ? Math.min(1, eaten / goal) : 0;
    const left = goal - eaten;
    // the adaptation week never says "over the goal": past the goal the ring shows what was eaten
    const soft = left < 0 && nmAdaptDay() > 0;
    const leftLabel = soft ? t('nm_eaten') : left >= 0 ? t('nm_left') : t('nm_over');
    return `
        <div class="nm-ring">
            <svg viewBox="0 0 120 120" aria-hidden="true">
                <defs><linearGradient id="nm-ring-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--accent-purple)"/><stop offset="1" stop-color="var(--accent-pink)"/></linearGradient></defs>
                <circle cx="60" cy="60" r="${r}" class="nm-ring-track"/>
                <circle cx="60" cy="60" r="${r}" class="nm-ring-fill" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - pct)).toFixed(1)}"/>
            </svg>
            <div class="nm-ring-center">
                <span class="nm-ring-num">${nmFmt(soft ? eaten : Math.abs(left))}</span>
                <span class="nm-ring-label">${nmEsc(leftLabel)}</span>
            </div>
        </div>`;
}

// ---------- המסדרון: המסך הראשי של New Me (לפי בחירה מפורשת, 2026-10-08: "כן הראשון – א") ----------
// מסדרון רחב (לא צר ומלחיץ) עם דלתות לאורך הקירות: כל דלת היא חדר (בלי מספרים על הדלתות - לפי בקשה מפורשת), ובסוף
// דלת 5 - החוצה (חלון עגול שרואים בו ירוק). 4 מנורות על הקירות = 4 הארוחות של היום (זהב = אכלתי, ורודה =
// הבאה, כבויה = אחר כך). בתקרה פתח לעליית הגג: כשהגג נפתח, נגיעה מורידה סולם לאט ונגיעה נוספת עולה לגג.
// למטה מציץ התרמיל: הפתק של "הבא" תחוב בו (עם ✓), צרור המפתחות תלוי עליו (נגיעה = הסבר קטן), ונגיעה
// בתרמיל עצמו פותחת את כל New Me. בלי שלטים ובלי כיתובים - רק הציור.
// הציור במידות 390×844; מה שמעליו ממוקם באחוזים מאותן מידות, כך שהכול גדל וקטן יחד
const NMH_W = 390, NMH_H = 844;
function nmhX(v) { return `${(v / NMH_W * 100).toFixed(3)}%`; }
function nmhY(v) { return `${(v / NMH_H * 100).toFixed(3)}%`; }
function nmhKeySvg(fill) { return `<svg viewBox="0 0 24 24" fill="${fill}" aria-hidden="true"><circle cx="8" cy="12" r="4.5"/><rect x="11" y="10.8" width="10" height="2.4" rx="1.2"/><rect x="17" y="12" width="2.2" height="4" rx="1"/><circle cx="8" cy="12" r="1.6" fill="#0b0714"/></svg>`; }
// 🎨 2026-10-14 (לפי בקשה מפורשת: "יש את הציורים אתה יכול לשים אותם"): המסדרון הוא שער היער - world/forest-gate.jpg.
// כל מקום הוא כניסה בציור: דלת עגולה בעץ הענק = החדר הסודי (הבית בעץ), מנהרת הגזע = המרפסת, בית הפטרייה = פינת המוזיקה,
// קשת הערבה הקטנה = חוף הנשימה, קשת הערבה הגדולה = השביל ביער, וקשת הפרחים עם הסולם = הגג. הפנסים התלויים = הארוחות.
// ציור לא מתהפך, ולכן גם ב-LTR הכול באותו מקום (nmhMx נשאר בשביל הקוד שקורא לו)
function nmhMx(x) { return x; }
function nmhPts(arr) { return arr.map(([x, y]) => `${nmhMx(x)},${y}`).join(' '); }
// המנורות לפי סדר הארוחות - ארבעה פנסים שתלויים על הענפים בציור
const NMH_LAMPS = [{ x: 50, y: 306, s: 0.8 }, { x: 84, y: 300, s: 0.8 }, { x: 260, y: 321, s: 0.8 }, { x: 294, y: 337, s: 0.8 }];
// הכניסות: hit = אזור הלחיצה (x, y, w, h), glow = האור כשהכניסה פתוחה (x, y, r), lock = המנעול כשהיא נעולה (x, y, גודל)
const NMH_DOORS = [
    { n: 1, hit: [164, 408, 64, 70], glow: [195, 448, 36], lock: [195, 452, 1.4] },
    { n: 2, hit: [240, 424, 120, 94], glow: [282, 470, 46], lock: [282, 472, 1.3] },
    { n: 3, hit: [0, 396, 66, 116], glow: [28, 470, 30], lock: [28, 468, 1.2] },
    { n: 4, hit: [82, 412, 72, 96], glow: [118, 462, 34], lock: [118, 462, 1.2] },
    { n: 5, hit: [14, 504, 118, 150], glow: [73, 588, 54], lock: [73, 584, 1.5] },
];
const NMH_ROOF = { hit: [274, 504, 116, 150], glow: [332, 588, 54], lock: [332, 584, 1.5] };
// דלת 1 נכנסת לחדר הסודי; 2–5 - המקומות שבחרה (secret-places.js), כל אחד נפתח במפתח משלו
function nmhDoorPlace(n) { return typeof SRP_DOOR_PLACE !== 'undefined' ? SRP_DOOR_PLACE[n] || null : null; }
function nmhDoorOpen(n, keys) {
    if (n === 1) return keys >= 1 || (typeof devOpenAll === 'function' && devOpenAll());
    const id = nmhDoorPlace(n);
    return !!id && typeof roomUnlockAt === 'function' && keys >= roomUnlockAt(id);
}
function nmhLockSvg(x, y, s) {
    return `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="#e8c98a" stroke-width="1.3"><circle r="9" fill="#2a1a3a" fill-opacity="0.72" stroke="#e8c98a" stroke-opacity="0.55"/><rect x="-4" y="-1" width="8" height="7" rx="1.5" fill="#5a4026"/><path d="M-2.4 -1 v-2 a2.4 2.4 0 0 1 4.8 0 v2"/></g>`;
}
// כניסה פתוחה - אור חם בפתח; נעולה - צעיף כהה ורך ומנעול
function nmhDoorSvg(d, open, cls) {
    const [gx, gy, gr] = d.glow;
    if (open) return `<g class="nmh-door-art${cls ? ` ${cls}` : ''}"><circle class="nmh-glow" cx="${gx}" cy="${gy}" r="${gr}" fill="url(#nmh-lamp)" opacity="0.5"/></g>`;
    const [lx, ly, ls] = d.lock;
    return `<g class="nmh-door-art is-locked${cls ? ` ${cls}` : ''}"><ellipse cx="${gx}" cy="${gy}" rx="${gr}" ry="${gr * 0.95}" fill="#0c0618" opacity="0.5" filter="url(#nmh-soft)"/>${nmhLockSvg(lx, ly, ls)}</g>`;
}
// מנורה אחת במסדרון: 'lit' (נאכל) - הילה זהובה על הפנס, 'next' (הבאה) - ורודה, 'off' (אחר כך) - רק הפנס המצויר
function nmhLampSvg(i, state, cls) {
    const L = NMH_LAMPS[i];
    if (state === 'off') return '';
    const x = nmhMx(L.x), y = L.y, s = L.s;
    return `<circle class="nmh-glow${cls ? ` ${cls}` : ''}" cx="${x}" cy="${y}" r="${(30 * s).toFixed(1)}" fill="url(#nmh-${state === 'lit' ? 'lamp' : 'pink'})"/><circle cx="${x}" cy="${y}" r="${(5 * s).toFixed(1)}" fill="${state === 'lit' ? '#fff1c9' : '#ffd1ea'}" opacity="0.9"/>`;
}
// הציור של המסדרון בלי הכפתורים - משותף למסדרון עצמו ולסרטון בעמוד הקנייה, כך שהסרטון תמיד נראה בדיוק
// כמו New Me. lampsSvg - המנורות; doorOpen(n) - האם דלת n פתוחה; doorCls(n) - קלאס לדלת (הסרטון); roofOpen - הגג
function nmhSceneSvg({ lampsSvg, doorOpen, doorCls, roofOpen, bag = true }) {
    const doorsSvg = NMH_DOORS.map(d => nmhDoorSvg(d, doorOpen(d.n), doorCls ? doorCls(d.n) : '')).join('');
    return `
            <svg class="nmh-scene" viewBox="0 0 ${NMH_W} ${NMH_H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                <defs>
                    <radialGradient id="nmh-lamp" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.85"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
                    <radialGradient id="nmh-pink" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ff7ac0" stop-opacity="0.9"/><stop offset="1" stop-color="#ff4fa3" stop-opacity="0"/></radialGradient>
                    <linearGradient id="nmh-bag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b98149"/><stop offset="1" stop-color="#8a5a30"/></linearGradient>
                    <filter id="nmh-soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>
                </defs>
                <image href="world/forest-gate.jpg" x="-40.55" y="0" width="471.1" height="844" preserveAspectRatio="none"/>
                ${doorsSvg}
                ${roofOpen ? nmhDoorSvg(NMH_ROOF, true, 'nmh-roof-art') : nmhDoorSvg(NMH_ROOF, false, 'nmh-roof-art')}
                ${lampsSvg}
                ${bag ? `<ellipse cx="300" cy="846" rx="80" ry="14" fill="#000" opacity="0.45"/>
                <path d="M236 764 Q236 714 300 710 Q364 714 364 764 L364 880 L236 880 Z" fill="url(#nmh-bag)"/>` : ''}
            </svg>`;
}
// חזית התרמיל (מעל הפתק) וצרור המפתחות עליו: עד 3 מפתחות (ומספר כשיש יותר - ר' nmh-keys)
function nmhBagFrontSvg(keys) {
    const ring = [0, 1, 2].filter(i => i < keys).map(i => {
        const [x, y, a] = [[236, 800, 18], [242, 802, -6], [248, 799, -28]][i];
        return `<g transform="rotate(${a} ${x} ${y})"><circle cx="${x}" cy="${y}" r="3"/><rect x="${x - 1}" y="${y + 2}" width="2" height="11" rx="1"/><rect x="${x + 1}" y="${y + 9}" width="3" height="1.6"/></g>`;
    }).join('');
    return `
            <svg class="nmh-scene nmh-bag-front" viewBox="0 0 ${NMH_W} ${NMH_H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                <path d="M238 756 Q240 708 300 706 Q360 708 362 756 Q362 776 352 780 Q300 794 248 780 Q238 776 238 756 Z" fill="#7a4a26"/>
                <path d="M247 756 Q249 716 300 714 Q351 716 353 756" fill="none" stroke="#e8c48a" stroke-opacity="0.4" stroke-width="1.2"/>
                <path d="M284 710 Q300 686 316 710" fill="none" stroke="#5a3418" stroke-width="6" stroke-linecap="round"/>
                <rect x="266" y="766" width="11" height="44" rx="3" fill="#5a3418"/><rect x="323" y="766" width="11" height="44" rx="3" fill="#5a3418"/>
                <rect x="264" y="795" width="15" height="11" rx="2" fill="none" stroke="#ffd27a" stroke-width="2.2"/><rect x="321" y="795" width="15" height="11" rx="2" fill="none" stroke="#ffd27a" stroke-width="2.2"/>
                <rect x="256" y="812" width="88" height="70" rx="16" fill="#9a6638"/>
                <path d="M256 830 Q300 842 344 830" fill="none" stroke="#7a4a26" stroke-width="2"/>
                <path d="M291 846 h18 l6 7 -15 16 -15 -16 z" fill="#c084fc"/>
                <circle cx="241" cy="790" r="6" fill="none" stroke="#ffd27a" stroke-width="1.8"/>
                <g fill="#ffd27a">${ring}</g>
            </svg>`;
}

function nmRenderHome(root) {
    const keys = typeof roomKeys === 'function' ? roomKeys() : 0;
    const roofAt = typeof roomUnlockAt === 'function' ? roomUnlockAt('roof') : 5;
    const roofOpen = keys >= roofAt;
    // המסדרון הוא העולם של המשחק (2026-10-14): הציור של השער בדיוק כמו שהיא שלחה, הדלתות, הדרך לגג והדמות (Me) על השביל.
    // התיק, המפתחות, המשימה הבאה ו-✓ אכלתי - בכפתורים הקבועים (new-me-game.js)
    // הכניסות שבציור (1 = העץ, 2–5 = המקומות) - הציור ב-nmhSceneSvg, כאן אזורי הלחיצה
    const doorBtns = NMH_DOORS.map(d => {
        const [x, y, w, h] = d.hit;
        const lx = nmhMx(x);
        return `<button type="button" class="nmh-door" data-door="${d.n}" style="left:${nmhX(lx)};top:${nmhY(y)};width:${nmhX(w)};height:${nmhY(h)}" onclick="nmhDoorTap(${d.n})" aria-label="${nmEsc(t('nm_door_label').replace('{n}', nmFmt(d.n)))}"></button>`;
    }).join('');
    root.innerHTML = `
        <div class="nmh${roofOpen ? ' is-roof' : ''}" role="group" aria-label="${NM_NAME}">
            ${nmhSceneSvg({ lampsSvg: '', doorOpen: n => nmhDoorOpen(n, keys), roofOpen, bag: false })}
            ${doorBtns}
            <button type="button" class="nmh-hatch-btn" style="left:${nmhX(NMH_ROOF.hit[0])};top:${nmhY(NMH_ROOF.hit[1])};width:${nmhX(NMH_ROOF.hit[2])};height:${nmhY(NMH_ROOF.hit[3])}" onclick="nmhHatchTap()" aria-label="${nmEsc(t('nm_hatch_label'))}"></button>
            ${typeof nmgMeHallHtml === 'function' ? nmgMeHallHtml() : ''}
            ${nmTipHallHtml()}
            <div class="nmh-tip" role="status" aria-live="polite"></div>
        </div>`;
    // משהו נפתח ועוד לא הגיעו אליו - החץ מראה לאן ללכת (ר' roomGuideHallway)
    if (typeof roomGuideHallway === 'function') setTimeout(roomGuideHallway, 0);
    // המגילה של השבוע - ליד הראש של Sky, לא על הכפתורים שבצד (הם נכנסים למסך יחד עם המסדרון)
    if (root.querySelector('.nmh-weektip')) requestAnimationFrame(() => nmTipFollow((typeof nmgMePos !== 'undefined' && nmgMePos) || (typeof NMG_ME_HOME !== 'undefined' ? NMG_ME_HOME : { x: 195, y: 595 })));
}

// נגיעה בשם הזוהר או במנורה: הארוחה עצמה - מה אוכלים, ✓ אכלתי (או ביטול), 🔄 החלפה, והתפריט המלא
function nmOpenHallMeal(slot) {
    const done = !!nmTodayCheckins[slot];
    const free = nmIsFree(slot);
    const it = free ? null : nmItemInfo(nmTodayKey(slot));
    const remTime = nmProfile.reminders_on && nmSlotReminderEnabled(slot) ? nmSlotReminderTime(slot) : null;
    const ov = nmOpenSheet(`
        <span class="nmh-meal-eyebrow">${nmEsc(nmSlotName(slot))}${remTime ? ` · <bdi dir="ltr">${nmEsc(remTime)}</bdi>` : ''}</span>
        <h4 class="nmh-meal-name">${free ? `🍕 ${nmEsc(t('nm_free_meal'))}` : nmEsc(nmItemShort(it))}</h4>
        ${free ? '' : `<p class="nmh-meal-text">${nmEsc(nmItemFull(it))}</p>`}
        <span class="nmh-meal-meta">${free ? (Number(nmToday && nmToday.free_kcal) > 0 ? `<bdi dir="ltr">${nmFmt(Number(nmToday.free_kcal))}</bdi> ${nmEsc(t('calories_unit'))}` : nmEsc(t('nm_free_meal_hint'))) : nmMeta(it)}</span>
        ${free ? '' : nmAltRowHtml(slot)}
        ${free ? '' : nmExtraLineHtml(slot)}
        ${free ? '' : nmLaterRowHtml(slot)}
        <button type="button" class="nm-btn-primary nmh-meal-ate${done ? ' is-done' : ''}" data-ate aria-pressed="${done}">${done ? `✓ ${nmEsc(t('nm_hall_eaten'))}` : nmEsc(t('nm_hall_ate'))}</button>
        <div class="nmh-meal-row">
            ${free ? '' : `<button type="button" class="nm-chip" data-swap>🔄 ${nmEsc(t('nm_swap'))}</button><button type="button" class="nm-chip" data-edit>✏️ ${nmEsc(t('nm_edit_meal'))}</button>`}
            <button type="button" class="nm-chip" data-day>📋 ${nmEsc(t('nm_hall_day'))}</button>
        </div>`, 'nmh-meal-sheet');
    ov.querySelector('[data-ate]').addEventListener('click', async e => { ov.remove(); await nmToggleCheck(slot, e.currentTarget); });
    const swap = ov.querySelector('[data-swap]');
    if (swap) swap.addEventListener('click', () => { ov.remove(); nmOpenSwap(slot); });
    const edit = ov.querySelector('[data-edit]');
    if (edit) edit.addEventListener('click', () => { ov.remove(); nmOpenSwap(slot, 'ai', { edit: true }); });
    // "או" / "אחר כך" פועלים מה-onclick שלהם; כאן רק סוגרים את החלון
    ov.querySelectorAll('[data-or], [data-later]').forEach(b => b.addEventListener('click', () => ov.remove()));
    ov.querySelector('[data-day]').addEventListener('click', () => { ov.remove(); nmGo('day'); });
}

// הדלת בסוף המסדרון: יש מפתח - נכנסים לחדר; עוד אין - איך מקבלים את המפתח הראשון
function nmOpenHallDoor() {
    if (typeof roomKeys !== 'function') return;
    if (roomCanEnter()) openSecretRoom({ wall: 0 });
    else roomLockedHint();
}
// "כל היום": התפריט המלא, שתייה, תוספות, צ'ק-אין וכל מה שהיה במסך הקודם; מהקנקן - ישר לשתייה
function nmOpenHallDay(focus) {
    nmGo('day');
    if (focus === 'drinks') {
        const el = document.querySelector('#new-me-root .nm-drinks');
        const sc = nmScroller();
        if (el && sc) sc.scrollTop += el.getBoundingClientRect().top - sc.getBoundingClientRect().top - 80;
    }
}
// הסבר קטן בתוך המסדרון, שנעלם לבד: המפתחות / דלת שעוד נבנית / הגג
function nmhTip(text) {
    const tip = document.querySelector('#new-me-root .nmh-tip');
    if (!tip) return;
    tip.textContent = text;
    tip.classList.add('on');
    clearTimeout(nmhTip.timer);
    nmhTip.timer = setTimeout(() => tip.classList.remove('on'), 4500);
}
// צרור המפתחות (לפי בחירה מפורשת, נוסח א): כמה מפתחות יש, ושכל אתגר שמסתיים פותח דלת
function nmhKeysTip() {
    const keys = typeof roomKeys === 'function' ? roomKeys() : 0;
    nmhTip(`🔑 ${nmFmt(keys)} · ${t('nm_keys_tip')}`);
}
// דלת 1 = החדר הסודי (או איך מקבלים את המפתח הראשון); 2–5 - המקומות: פתוחה - נכנסים, נעולה - כמה מפתחות נשארו
function nmhDoorTap(n) {
    if (n === 1) { nmOpenHallDoor(); return; }
    const id = nmhDoorPlace(n);
    if (!id || typeof roomKeys !== 'function') return;
    const keys = roomKeys(), at = roomUnlockAt(id);
    if (keys < at) { nmhTip(`🔒 ${roomItemName(id)} · ${roomKeysLeftText(at - keys)}`); return; }
    roomOpenPlace(id, { fromHall: true });
}
// הדרך לגג (מאז 2026-10-14: קשת הפרחים עם הסולם שבציור של שער היער): נעולה עד שהגג נפתח, ואחר כך נגיעה מעלה ישר
// לצמרת העץ. nmhLadderTap נשאר בשביל מי שקורא לו (הסיור, הבדיקות) - אותו דבר
function nmhHatchTap() {
    const hall = document.querySelector('#new-me-root .nmh');
    if (!hall || typeof roomKeys !== 'function') return;
    const keys = roomKeys();
    const at = roomUnlockAt('roof');
    if (keys < at) { nmhTip(`🔒 ${roomItemName('roof')} · ${roomKeysLeftText(at - keys)}`); return; }
    openSecretRoom({ wall: 3 });
    setTimeout(() => { if (typeof roomOpenRoof === 'function' && srIsOpen()) roomOpenRoof({ fromHall: true }); }, 80);
}
function nmhLadderTap() { nmhHatchTap(); }

// התיק הקסום - מסך משלו בסגנון המשחק (nmgOpenBag ב-new-me-game.js)
function nmOpenBackpack() { nmgOpenBag(); }
// ⋯ של המסדרון הקודם = התרמיל
function nmOpenHallMore() { nmOpenBackpack(); }

// "כל היום" - מה שהיה המסך הראשי עד המסדרון (בלי שינוי): טבעת, אתגרים, התפריט, שתייה, תוספות ואריחים
function nmRenderDay(root) {
    const plan = nmGoal();
    const eaten = nmEatenToday();
    const active = nmActiveOrder();
    const done = active.filter(s => nmTodayCheckins[s]).length;
    const day = nmJourneyDay();
    const sw = nmSoftWeek();
    const next = nmNextMilestone(day), prev = nmPrevMilestone(day);
    const pct = Math.max(4, Math.round(((day - prev) / (next - prev)) * 100));
    const menuTotal = nmMenuTotal();
    const over = menuTotal - plan;
    const hasFreeToday = active.some(nmIsFree);
    const warn = !hasFreeToday && !nmIsFreeDay(getLocalDateString()) && over > plan * 0.08;
    root.innerHTML = `
        <div class="nm-dash">
            <div class="nm-hero-card">
                <div class="nm-dash-top">
                    ${nmRingHtml(eaten.kcal, plan)}
                    <div class="nm-dash-stats">
                        <div class="nm-eyebrow">${NM_ICON_SVG} ${NM_NAME} · ${nmFmt(plan)} ${nmEsc(t('calories_unit'))}</div>
                        ${nmAdaptTagHtml()}
                        <button type="button" class="nm-day-chip" onclick="nmGo('journey')">${nmDayHtml(day)}${sw.n > 0 ? `<span class="nm-day-streak nm-ss-chip" title="${nmEsc(t('nm_ss_of').replace('{n}', nmFmt(sw.n)))}">${nmPlantSvg(sw.n)}<bdi dir="ltr">${nmFmt(sw.n)}/7</bdi></span>` : ''}</button>
                        <div class="nm-stat"><span class="nm-num">${nmFmt(eaten.kcal)}</span> ${nmEsc(t('nm_eaten'))} · <span class="nm-num">${nmFmt(Math.round(eaten.protein))}</span> ${nmEsc(t('nm_protein_unit'))}</div>
                        <div class="nm-split">${nmEsc(t('nm_split_line').replace('{plan}', nmFmt(eaten.plan)).replace('{drinks}', nmFmt(eaten.drinks)).replace('{extra}', nmFmt(eaten.extra)))}</div>
                        ${nmBurnedToday > 0 ? `<div class="nm-burn-line">🏃 ${nmEsc(t('kcal_burn_info').replace('{n}', nmFmt(nmBurnedToday)))}</div>` : ''}
                        <div class="nm-dots" aria-label="${done}/${active.length}">${active.map(s => `<span class="${nmTodayCheckins[s] ? 'on' : ''}"></span>`).join('')}</div>
                    </div>
                </div>
                <button type="button" class="nm-journey-strip" onclick="nmGo('journey')">
                    <span class="nm-journey-strip-text">${NEW_ME_MILESTONE_ICONS[next] || '🏆'} ${nmEsc(t(next - day === 1 ? 'nm_next_milestone_one' : 'nm_next_milestone').replace('{n}', nmFmt(next - day)).replace('{name}', nmMilestoneName(next)))}</span>
                    <span class="nm-progress" aria-hidden="true"><span style="width:${pct}%"></span></span>
                </button>
            </div>
            <section class="nm-today" id="nm-today">
                ${nmChallengeStripHtml()}
                <div class="nm-section-head">
                    <h3>${nmEsc(t('nm_tile_menu'))}</h3>
                    ${typeof scShareNmMenu === 'function' ? `<button type="button" class="nm-menu-share" onclick="scShareNmMenu()" aria-label="${nmEsc(t('share_picker_title'))}" title="${nmEsc(t('share_picker_title'))}">${typeof SPORT_SHARE_ICON !== 'undefined' ? SPORT_SHARE_ICON : '↗'}</button>` : ''}
                    ${hasFreeToday && !nmFreeOwnKcal() ? '' : `<span class="nm-total-chip${warn ? ' warn' : ''}" title="${nmEsc(t('nm_menu_total_title'))}"><bdi dir="ltr">~${nmFmt(menuTotal)} / ${nmFmt(plan)}</bdi></span>`}
                </div>
                ${nmFreeDayBannerHtml()}
                <div id="nm-sw-slot"></div>
                ${warn ? `<p class="nm-soft-warn">${nmEsc(t('nm_menu_over_warn').replace('{n}', nmFmt(over)))}</p>` : ''}
                <div class="nm-menu-list" id="nm-menu-list">${active.map(s => nmMealCardHtml(s) + (s === 'meal1' && nmSideOn() ? nmSideCardHtml() : '')).join('')}</div>
                ${nmDaySummaryHtml()}
                ${nmOtherFoodNoteHtml()}
                ${nmMenuRoomHtml()}
                ${nmLateRowHtml()}
                ${nmFreeMealRowHtml()}
                ${nmDrinksHtml()}
                ${nmExtrasHtml()}
                ${nmNfRowHtml()}
                <button type="button" class="nm-hunger-btn" onclick="nmOpenHunger()"><span aria-hidden="true">🥒</span> ${nmEsc(t('nm_hunger_btn'))}</button>
                ${typeof naiHelpBtnHtml === 'function' ? naiBusyRowHtml() + naiHelpBtnHtml() : ''}
                ${nmGoalReminderHtml()}
            </section>
            ${nmCheckinHtml()}
            ${nmPhotoNudgeHtml()}
            <div class="nm-tiles">${nmTiles().map(nmTileHtml).join('')}</div>
            <button type="button" class="nm-bonus" onclick="nmOpenStories()">
                <span class="nm-bonus-icon">${NEW_ME_TILE_ICONS.bonus}</span>
                <span class="nm-bonus-text">
                    <span class="nm-bonus-badge">🎁 ${nmEsc(t('nm_bonus_label'))}</span>
                    <span class="nm-bonus-title">${nmEsc(t('nutrition_daily_tile_title'))}</span>
                    <span class="nm-bonus-sub">${nmEsc(t('nm_story_teaser'))}</span>
                </span>
            </button>
            <p class="nm-ai-note">${nmEsc(t('nm_ai_note'))}</p>
            <button type="button" class="nm-gear" onclick="nmGo('settings')" title="${nmEsc(t('nm_hud_settings'))}" aria-label="${nmEsc(t('nm_hud_settings'))}">⚙️</button>
        </div>`;
    nmInitDrag(document.getElementById('nm-menu-list'));
    // 🔄 the swap of the week (fills #nm-sw-slot when there is one)
    nmSwFill();
    // 📅 a full calendar today → a small "which meals to take from home" row (nm-ai.js)
    if (typeof naiBusyFill === 'function') naiBusyFill();
}

function nmTileSub(k) {
    // ה-PDF בנוי ל-4 ארוחות ביום (לפי בקשה מפורשת: "תרשום הPDF הזה מתאים לככה ארוחות")
    if (k === 'pdf') return nmEsc(t('nm_pdf_meals'));
    if (k === 'challenges') return `<bdi dir="ltr">${nmChDoneMainCount()}/${NEW_ME_CHALLENGES.length}</bdi>`;
    if (k === 'journey') return nmEsc(t('nm_day_n').replace('{n}', nmFmt(nmJourneyDay())));
    if (k === 'chjournal') return typeof nmChDone === 'function' ? `<bdi dir="ltr">${nmChDone().length}</bdi>` : '';
    if (k === 'badges') return `<bdi dir="ltr">${NEW_ME_BADGES.filter(b => nmBadges[b.key]).length}/${NEW_ME_BADGES.length}</bdi>`;
    if (k === 'reminders') return nmEsc(t(nmProfile.reminders_on ? 'nm_on' : 'nm_off'));
    if (k === 'photos' && nmLastPhotoDay) return nmEsc(nmShortDate(nmLastPhotoDay));
    return '';
}
function nmTileHtml(k) {
    const sub = nmTileSub(k);
    const action = k === 'pdf' ? 'nmOpenPdf(this)' : `nmGo('${k}')`;
    return `<button type="button" class="nm-tile" data-tile="${k}" onclick="${action}">
        <span class="nm-tile-icon" aria-hidden="true">${NEW_ME_TILE_ICONS[k]}</span>
        <span class="nm-tile-label">${nmEsc(t(NEW_ME_VIEW_TITLES[k]))}</span>
        <span class="nm-tile-sub">${sub}</span>
    </button>`;
}

// כרטיס ארוחה: ידית גרירה, שם הארוחה, שעת תזכורת, ✓, ומה אוכלים (או ארוחה חופשית)
function nmMealCardHtml(slot) {
    const done = !!nmTodayCheckins[slot];
    const remTime = nmProfile.reminders_on && nmSlotReminderEnabled(slot) ? nmSlotReminderTime(slot) : null;
    const head = `
        <div class="nm-meal-head">
            <button type="button" class="nm-drag" data-slot="${slot}" aria-label="${nmEsc(t('nm_drag_label'))}" title="${nmEsc(t('nm_drag_label'))}">${NM_GRIP_SVG}</button>
            <span class="nm-slot-name">${nmEsc(nmSlotName(slot))}</span>
            ${remTime ? `<button type="button" class="nm-time-chip" onclick="nmGo('reminders')" aria-label="${nmEsc(t('nm_tile_reminders'))}">⏰ <bdi dir="ltr">${remTime}</bdi></button>` : ''}
            ${nmIsOverride(slot) ? `<span class="nm-today-tag">${nmEsc(t('nm_today_only_tag'))}</span>` : ''}
            <span class="nm-head-space"></span>
            <button type="button" class="nm-check${done ? ' on' : ''}" onclick="nmToggleCheck('${slot}', this)" aria-pressed="${done}" aria-label="${nmEsc(t('nm_mark_eaten'))}">${NM_CHECK_SVG}</button>
        </div>`;
    if (nmIsFree(slot)) {
        // בקשתה 2026-12-18: ארוחה חופשית בלי מספר ובלי "עד כמה" - רק מילים עדינות. הקלוריות שדה רשות בלבד,
        // והמספר מופיע רק אם נכתב בעצמו (ההערכה הפנימית לחישוב היום לא מוצגת)
        const kcal = nmToday.free_kcal;
        const own = Number(kcal) > 0;
        return `
            <div class="nm-meal nm-meal-free${done ? ' done' : ''}" data-slot="${slot}">
                ${head}
                <div class="nm-option-name">🍕 ${nmEsc(t('nm_free_meal'))}</div>
                <div class="nm-option-text">${nmEsc(t('nm_free_meal_hint'))}</div>
                <div class="nm-free-fields">
                    <input type="text" class="nm-free-text" maxlength="120" value="${nmEsc(nmToday.free_text || '')}" placeholder="${nmEsc(t('nm_free_text_ph'))}" aria-label="${nmEsc(t('nm_free_text_ph'))}" onchange="nmSaveFreeDetails('${slot}', this)" ${done ? 'disabled' : ''}>
                    <input type="number" class="nm-free-kcal" dir="ltr" inputmode="numeric" min="0" max="2500" value="${kcal != null ? nmEsc(kcal) : ''}" placeholder="${nmEsc(t('calories_unit'))}" aria-label="${nmEsc(t('calories_unit'))}" onchange="nmSaveFreeDetails('${slot}', this)" ${done ? 'disabled' : ''}>
                </div>
                <div class="nm-meal-foot">
                    ${own ? `<span class="nm-option-meta"><bdi dir="ltr">${nmFmt(Number(kcal))}</bdi> ${nmEsc(t('calories_unit'))}</span>` : '<span class="nm-option-meta"></span>'}
                    <span class="nm-meal-actions"><button type="button" class="nm-chip" onclick="nmCancelFreeMeal()">${nmEsc(t('nm_free_cancel'))}</button></span>
                </div>
            </div>`;
    }
    const it = nmItemInfo(nmTodayKey(slot));
    // תג הפרש רק כשהפריט הגיע מהחלפה מחוץ לאפשרויות של אותה ארוחה (או להיום בלבד)
    const crossed = nmIsOverride(slot) || it.custom || it.slot !== nmSrcSlot(slot) || it.plan !== nmProfile.plan;
    const diff = it.kcal - NEW_ME_PLANS[nmProfile.plan][slot].target;
    const canRemove = nmActiveOrder().length > NEW_ME_MIN_MEALS;
    // 🍽️ the drawn picture of the meal (nm-plates.js) - as it really is on the plate (not for a meal of one's own)
    const pic = typeof nmpForItem === 'function' ? nmpForItem(it) : null;
    const nameText = `<div class="nm-option-name">${it.custom ? `<span class="nm-custom-tag" title="${nmEsc(t(it.source === 'ai' || it.source === 'ai_menu' ? 'nm_custom_from_ai' : 'nm_custom_from_saved'))}">${it.source === 'ai' || it.source === 'ai_menu' ? SPARK_ICON : '⭐'}</span> ` : ''}${nmEsc(nmItemShort(it))}</div>
            ${nmItemBuilt(it) ? '' : `<div class="nm-option-text">${nmEsc(nmItemFull(it))}</div>`}`;
    return `
        <div class="nm-meal${done ? ' done' : ''}${pic ? ' has-pic' : ''}" data-slot="${slot}">
            ${head}
            ${pic ? nmpRowHtml(pic, nameText) : nameText}
            ${!it.custom && typeof nmcNoteHtml === 'function' ? nmcNoteHtml(it.key) : ''}
            ${!done && !it.custom && nmOptPicks(it.plan, it.slot, it.opt).length ? nmPicksPanelHtml(nmOptPicks(it.plan, it.slot, it.opt), 'day', slot) : ''}
            ${nmAltRowHtml(slot)}
            ${nmExtraLineHtml(slot)}
            ${nmLaterRowHtml(slot)}
            <div class="nm-meal-foot">
                <span class="nm-option-meta">${nmMeta(it)}${crossed && Math.abs(diff) >= 5 ? ' ' + nmDiffChip(diff) : ''}${done && nmTodayCheckins[slot].partial_kcal ? ` · <span class="nm-partial-tag">${nmTpl('nm_partial_eaten', { n: nmFmt(nmTodayCheckins[slot].kcal) })}</span>` : ''}</span>
                <span class="nm-meal-actions">
                    ${done ? `<button type="button" class="nm-chip" onclick="nmOpenPartial('${slot}')">🍽️ ${nmEsc(t('nm_partial_btn'))}</button>` : ''}
                    ${!done && typeof naiPlateBtnHtml === 'function' ? naiPlateBtnHtml(slot) : ''}
                    <button type="button" class="nm-chip" onclick="nmOpenSwap('${slot}')">🔄 ${nmEsc(t('nm_swap'))}</button>
                    <button type="button" class="nm-chip" data-edit onclick="nmOpenSwap('${slot}', 'ai', { edit: true })">✏️ ${nmEsc(t('nm_edit_meal'))}</button>
                    ${nmIsOverride(slot) ? `<button type="button" class="nm-chip" onclick="nmRevertToday('${slot}')">↩ ${nmEsc(t('nm_swap_revert'))}</button>` : ''}
                    ${it.source === 'preset' ? '' : `<button type="button" class="nm-chip nm-chip-icon" onclick="nmSaveAsPreset('${slot}')" title="${nmEsc(t('nm_save_preset'))}" aria-label="${nmEsc(t('nm_save_preset'))}">⭐</button>`}
                    ${canRemove ? `<button type="button" class="nm-chip nm-chip-icon" onclick="nmAskRemoveMeal('${slot}')" title="${nmEsc(t('nm_remove_meal'))}" aria-label="${nmEsc(t('nm_remove_meal'))}">➖</button>` : ''}
                </span>
            </div>
            ${done ? nmHbRowHtml(slot) : ''}
        </div>`;
}

// ---------- הסרת ארוחה מהתפריט / החזרה, והקלוריות שהתפנו ----------
// לפי בקשה מפורשת: "במקום 4 ארוחות 3, או 2 ארוחות + נשנוש". הקלוריות של הארוחה שהוסרה
// פנויות למילוי - ארוחה גדולה יותר, ארוחה מהארוחות הקבועות או כתיבה ל-AI - עד סך התוכנית
function nmMenuRoomHtml() {
    const hidden = nmHiddenSlots();
    const room = nmMenuRoom();
    const active = nmActiveOrder();
    const parts = [];
    if (room >= 40) {
        parts.push(`
            <div class="nm-room-card">
                <div class="nm-room-title">🍽️ ${nmTpl('nm_room_title', { n: nmFmt(room) })}</div>
                <p class="nm-fine">${nmEsc(t('nm_room_hint'))}</p>
                <div class="nm-chip-row">${active.filter(s => !nmIsFree(s)).map(s => `<button type="button" class="nm-chip" onclick="nmOpenSwap('${s}')">🔄 ${nmEsc(nmSlotName(s))}</button>`).join('')}</div>
            </div>`);
    }
    if (hidden.length) {
        parts.push(`<div class="nm-restore-row">${hidden.map(s => `<button type="button" class="nm-link-btn" onclick="nmRestoreMeal('${s}')">➕ ${nmEsc(t('nm_restore_meal').replace('{slot}', nmSlotName(s)))}</button>`).join('')}</div>`);
    }
    return parts.join('');
}

function nmAskRemoveMeal(slot) {
    if (nmActiveOrder().length <= NEW_ME_MIN_MEALS) { showAppToast(t('nm_remove_min').replace('{n}', NEW_ME_MIN_MEALS), 'error'); return; }
    const it = nmIsFree(slot) ? { kcal: nmFreeKcal() } : nmItemInfo(nmTodayKey(slot));
    const ov = nmOpenSheet(`
        <h4>➖ ${nmEsc(t('nm_remove_title').replace('{slot}', nmSlotName(slot)))}</h4>
        <p class="nm-fine">${nmTpl('nm_remove_text', { n: nmFmt(it.kcal) })}</p>
        <button type="button" class="nm-btn-primary" data-remove>${nmEsc(t('nm_remove_confirm'))}</button>
        <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_back'))}</button>`, 'nm-remove-sheet');
    ov.querySelector('[data-remove]').addEventListener('click', async () => { ov.remove(); await nmSetMealHidden(slot, true); });
}

async function nmSetMealHidden(slot, hide) {
    const hidden = new Set(nmHiddenSlots());
    if (hide) {
        if (nmActiveOrder().length <= NEW_ME_MIN_MEALS) return;
        // ארוחה שכבר סומנה ✓ היום - הסימון (והרישום ביומן) יורד איתה
        if (nmTodayCheckins[slot]) await nmUncheck(slot);
        hidden.add(slot);
    } else hidden.delete(slot);
    const value = nmHiddenSlotsValue([...hidden], nmDessertMode(), nmNoTimesSaved());
    const { error } = await supabaseClient.from('new_me_profile').update({ hidden_slots: value, updated_at: new Date().toISOString() }).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    nmProfile.hidden_slots = value;
    await nmLoadToday();
    nmRenderView(nmRoot());
    nmAfterTrackerChange();
    showAppToast(t(hide ? 'nm_remove_done' : 'nm_restore_done'));
    if (nmProfile.reminders_on) nmSyncReminders();
}
function nmRestoreMeal(slot) { return nmSetMealHidden(slot, false); }

// תזכורת עדינה בסוף התפריט (לפי בקשה מפורשת: "תזכורת" עם לב עדין) - לב קטן בצבעי ערכת הנושא
function nmGoalReminderHtml() {
    return `
        <p class="nm-goal-reminder">
            <svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="nm-heart-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--accent-purple)"/><stop offset="1" stop-color="var(--accent-pink)"/></linearGradient></defs><path d="M12 20.6s-7.4-4.5-9.4-9.3C1.2 8.1 3.3 4.9 6.7 4.9c2.1 0 3.6 1.2 5.3 3.2 1.7-2 3.2-3.2 5.3-3.2 3.4 0 5.5 3.2 4.1 6.4-2 4.8-9.4 9.3-9.4 9.3z" fill="url(#nm-heart-grad)"/></svg>
            <span>${nmEsc(t('nm_goal_reminder'))}</span>
        </p>`;
}

// ---------- גרירה לשינוי סדר הארוחות ----------
// ידית ⋮⋮ בכל כרטיס; במקלדת - חיצים למעלה/למטה על הידית. הסדר נשמר כקבוע
function nmInitDrag(list) {
    if (!list) return;
    list.querySelectorAll('.nm-drag').forEach(handle => {
        handle.addEventListener('pointerdown', e => nmDragStart(e, handle, list));
        handle.addEventListener('keydown', e => {
            if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
            e.preventDefault();
            // רק הארוחות שבתפריט זזות; ארוחה שהוסרה נשארת במקומה ביום
            const order = nmActiveOrder();
            const from = order.indexOf(handle.dataset.slot);
            const to = from + (e.key === 'ArrowUp' ? -1 : 1);
            if (to < 0 || to >= order.length) return;
            order.splice(to, 0, order.splice(from, 1)[0]);
            nmSaveOrder(nmComposeOrder(order), handle.dataset.slot);
        });
    });
}

function nmDragStart(e, handle, list) {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    const card = handle.closest('.nm-meal');
    const cards = Array.from(list.querySelectorAll('.nm-meal[data-slot]'));
    const rects = cards.map(c => c.getBoundingClientRect());
    const from = cards.indexOf(card);
    const gap = rects.length > 1 ? Math.max(0, rects[1].top - rects[0].bottom) : 10;
    const shift = rects[from].height + gap;
    const startY = e.clientY;
    const scroller = nmScroller();
    const startScroll = scroller ? scroller.scrollTop : 0;
    let to = from, lastY = e.clientY, raf = null;
    card.classList.add('dragging');
    list.classList.add('is-dragging');
    try { handle.setPointerCapture(e.pointerId); } catch { /* ok */ }
    const layout = () => {
        const scrolled = scroller ? scroller.scrollTop - startScroll : 0;
        const dy = lastY - startY + scrolled;
        card.style.transform = `translateY(${dy}px)`;
        const center = rects[from].top + rects[from].height / 2 + dy - scrolled;
        to = from;
        rects.forEach((r, i) => {
            const mid = r.top + r.height / 2 - scrolled;
            if (i < from && center < mid + scrolled) to = Math.min(to, i);
            if (i > from && center > mid + scrolled) to = Math.max(to, i);
        });
        cards.forEach((c, i) => {
            if (c === card) return;
            let y = 0;
            if (from < to && i > from && i <= to) y = -shift;
            if (from > to && i >= to && i < from) y = shift;
            c.style.transform = y ? `translateY(${y}px)` : '';
        });
    };
    // גלילה אוטומטית כשגוררים לקצה המסך
    const autoScroll = () => {
        if (!scroller) return;
        const r = scroller.getBoundingClientRect();
        if (lastY < r.top + 50) scroller.scrollTop -= 8;
        else if (lastY > r.bottom - 50) scroller.scrollTop += 8;
        layout();
        raf = requestAnimationFrame(autoScroll);
    };
    raf = requestAnimationFrame(autoScroll);
    const onMove = ev => { lastY = ev.clientY; layout(); };
    const onUp = () => {
        cancelAnimationFrame(raf);
        handle.removeEventListener('pointermove', onMove);
        handle.removeEventListener('pointerup', onUp);
        handle.removeEventListener('pointercancel', onUp);
        cards.forEach(c => { c.style.transform = ''; });
        card.classList.remove('dragging');
        list.classList.remove('is-dragging');
        if (to !== from) {
            const order = nmActiveOrder();
            order.splice(to, 0, order.splice(from, 1)[0]);
            nmSaveOrder(nmComposeOrder(order), card.dataset.slot);
        }
    };
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', onUp);
    handle.addEventListener('pointercancel', onUp);
}

async function nmSaveOrder(order, focusSlot) {
    nmProfile.meal_order = order.join(',');
    nmRenderView(nmRoot());
    const h = focusSlot && document.querySelector(`#nm-menu-list .nm-drag[data-slot="${focusSlot}"]`);
    if (h) h.focus({ preventScroll: true });
    const { error } = await supabaseClient.from('new_me_profile').update({ meal_order: nmProfile.meal_order, updated_at: new Date().toISOString() }).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    showAppToast(t('nm_order_saved'));
    if (nmProfile.reminders_on) nmSyncReminders();
}

// ---------- החלפה: כל התפריט, לפי קלוריות דומות ----------
// מוצגות קודם האפשרויות בטווח ±15% מיעד הארוחה (מכל התפריט, שתי התוכניות), ומתחת - כל
// השאר. אחרי הבחירה שואלים: רק להיום או מעכשיו קבוע (לפי בקשה מפורשת - לשאול בכל פעם)
function nmSwapCandidates(slot) {
    const target = NEW_ME_PLANS[nmProfile.plan][slot].target;
    const currentKey = nmTodayKey(slot);
    const all = [];
    [1300, 1500].forEach(plan => NEW_ME_CONTENT_SLOTS.forEach(s => nmSlotOpts(plan, s).forEach(opt => {
        const key = nmItemKey(plan, s, opt);
        if (key === currentKey) return;
        const it = nmItemInfo(key);
        // האפשרויות של אותה ארוחה בתוכנית הנוכחית קודם - הן החלופות "המקוריות"
        const own = plan === nmProfile.plan && s === nmSrcSlot(slot) ? 0 : 1;
        all.push({ ...it, dist: Math.abs(it.kcal - target) / target, own });
    })));
    const sort = (a, b) => a.own - b.own || a.dist - b.dist;
    return {
        near: all.filter(x => x.dist <= NEW_ME_SWAP_RANGE).sort(sort),
        far: all.filter(x => x.dist > NEW_ME_SWAP_RANGE).sort(sort),
    };
}

// החלפה בשלוש לשוניות (לפי בקשה מפורשת): 🍽️ מהתפריט, ⭐ מהארוחות הקבועות (מאגר הארוחות
// השמורות), ✨ כתיבה חופשית ל-AI. ארוחה מהמאגר או מה-AI נשמרת כארוחה אישית (c_<id>) וזורמת
// לאותו אישור "רק להיום / קבוע". מה שנכנס: עד סך התוכנית - הקלוריות של הארוחה הנוכחית +
// מה שפנוי בתפריט (למשל אחרי שהוסרה ארוחה)
// ✏️ לערוך ארוחה (לפי בקשה מפורשת: "אפשרות... לערוך את אחת הארוחות והחישוב גם יעשה עם הAI"): נפתח ב"כתיבה ל-AI"
// עם הטקסט של הארוחה, משנים מה שרוצים (בלי לחם, עוד ביצה...) וה-AI מחשב מחדש
function nmOpenSwap(slot, startTab, opts) {
    const cur = nmItemInfo(nmTodayKey(slot));
    const { near, far } = nmSwapCandidates(slot);
    const freeAvailable = !nmWeekFreeRow();
    const room = nmMenuRoom();
    // מה שמגיע לארוחה הזו היום - כולל התיקון שלה (ר' nmBalance)
    const budget = cur.kcal + nmSlotExtra(slot) + room;
    const fitsBudget = kcal => kcal <= budget * 1.1;
    let tab = startTab || 'menu';
    let aiText = opts && opts.edit ? nmItemFull(cur) : '', aiResult = null, aiBusy = false;
    const ov = nmOpenSheet('', 'nm-swap-sheet', () => { if (typeof naiStopMic === 'function') naiStopMic(); });
    const sheet = ov.querySelector('.nm-sheet');
    if (opts && opts.timeRow) nmBindMealTimeRow(sheet, slot);
    // 🍽️ a small drawn picture beside the name (nm-plates.js) - only for a meal that is as in the menu
    const optHtml = c => `
        <button type="button" class="nm-option" data-key="${c.key}">
            ${(p => { const nt = `<span class="nm-option-top"><span class="nm-option-name">${nmEsc(nmItemShort(c))}</span>${nmDiffChip(c.kcal - cur.kcal)}</span>${nmItemBuilt(c) ? '' : `<span class="nm-option-text">${nmEsc(nmItemFull(c))}</span>`}`; return p ? nmpRowHtml(p, nt, { still: true, size: 'sm' }) : nt; })(typeof nmpForItem === 'function' ? nmpForItem(c) : null)}
            ${!c.custom && typeof nmcNoteHtml === 'function' ? nmcNoteHtml(c.key) : ''}
            <span class="nm-option-meta">${nmMeta(c)}</span>
        </button>`;
    const TABS = [['menu', '🍽️', 'nm_swap_tab_menu'], ['saved', '⭐', 'nm_swap_tab_saved'], ['ai', SPARK_ICON, 'nm_swap_tab_ai']];
    const headHtml = () => `
        <span class="nm-sheet-grip" aria-hidden="true"></span>
        <h4>${nmEsc(t('nm_swap_title').replace('{slot}', nmSlotName(slot)))}</h4>
        ${opts && opts.timeRow ? nmMealTimeRowHtml(slot) : ''}
        <div class="nm-swap-current"><span>${nmEsc(t('nm_swap_now'))}</span> <b>${nmEsc(nmItemShort(cur))}</b> · <bdi dir="ltr">~${cur.kcal}</bdi> ${nmEsc(t('calories_unit'))}</div>
        <p class="nm-swap-stay"><span aria-hidden="true">💜</span> ${nmEsc(t('nml_note_stay'))}</p>
        <div class="nm-swap-tabs" role="tablist">${TABS.map(([k, icon, label]) => `<button type="button" role="tab" class="nm-swap-tab${tab === k ? ' on' : ''}" aria-selected="${tab === k}" data-tab="${k}">${icon} ${nmEsc(t(label))}</button>`).join('')}</div>
        ${room >= 40 ? `<div class="nm-swap-budget">${nmTpl('nm_swap_budget', { n: nmFmt(budget) })}</div>` : ''}`;
    const bindTabs = () => sheet.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; render(); }));
    const backBtn = `<button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_back'))}</button>`;
    const render = () => { if (tab === 'saved') renderSaved(); else if (tab === 'ai') renderAi(); else renderList(); sheet.scrollTop = 0; };
    // ✨ התפריט האישי של הארוחה הזו (מה-AI) - ראשון; אחריו האפשרויות המקוריות
    const personal = nmPersonalMenuKeys(slot).filter(k => k !== nmTodayKey(slot)).map(nmItemInfo).filter(Boolean);
    const renderList = () => {
        sheet.innerHTML = `${headHtml()}
            ${personal.length ? `<div class="nm-sheet-label">${SPARK_ICON} ${nmEsc(t('nm_ai_menu_title'))}</div>${personal.map(optHtml).join('')}` : ''}
            <div class="nm-sheet-label">${nmTpl('nm_swap_similar', { p: Math.round(NEW_ME_SWAP_RANGE * 100) })}</div>
            ${near.length ? near.map(optHtml).join('') : `<p class="nm-fine">${nmEsc(t('nm_swap_none_near'))}</p>`}
            ${far.length ? `<details class="nm-swap-more"><summary>${nmEsc(t('nm_swap_show_all').replace('{n}', far.length))}</summary><div class="nm-swap-more-list">${far.map(optHtml).join('')}</div></details>` : ''}
            ${freeAvailable ? `<button type="button" class="nm-option nm-option-free" data-free="1"><span class="nm-option-name">🍕 ${nmEsc(t('nm_swap_free_option'))}</span><span class="nm-option-text">${nmEsc(t('nm_free_plan_sub'))}</span></button>` : ''}
            ${backBtn}`;
        bindTabs();
        sheet.querySelectorAll('[data-key]').forEach(b => b.addEventListener('click', () => renderConfirm(b.dataset.key)));
        const fb = sheet.querySelector('[data-free]');
        if (fb) fb.addEventListener('click', () => { ov.remove(); nmPlanFreeMeal(getLocalDateString(), slot); });
    };
    const renderSaved = async () => {
        sheet.innerHTML = `${headHtml()}<div class="nm-loading-inline" aria-hidden="true"></div>${backBtn}`;
        bindTabs();
        let presets = typeof cachedPresets !== 'undefined' && cachedPresets.length ? cachedPresets : null;
        if (!presets) {
            const { data } = await supabaseClient.from('meal_presets').select('*').eq('user_id', currentUserId);
            presets = data || [];
            if (typeof cachedPresets !== 'undefined') cachedPresets = presets;
        }
        if (tab !== 'saved' || !ov.isConnected) return;
        const items = presets.filter(p => Number(p.calories) > 0).map(p => ({ p, kcal: Math.round(Number(p.calories)), fits: fitsBudget(Number(p.calories)) }));
        items.sort((a, b) => (b.fits - a.fits) || Math.abs(a.kcal - budget) - Math.abs(b.kcal - budget));
        const row = x => `
            <button type="button" class="nm-option${x.fits ? '' : ' too-big'}" data-preset="${x.p.id}" ${x.fits ? '' : 'disabled'}>
                <span class="nm-option-top"><span class="nm-option-name">${nmEsc(x.p.food_name)}</span>${nmDiffChip(x.kcal - cur.kcal)}</span>
                ${x.p.description ? `<span class="nm-option-text">${nmEsc(x.p.description)}</span>` : ''}
                <span class="nm-option-meta">${nmMeta({ kcal: x.kcal, protein: Math.round(Number(x.p.protein_grams) || 0) })}</span>
            </button>`;
        const fits = items.filter(x => x.fits), big = items.filter(x => !x.fits);
        sheet.innerHTML = `${headHtml()}
            ${items.length ? `${fits.length ? fits.map(row).join('') : `<p class="nm-fine">${nmEsc(t('nm_swap_saved_none_fit'))}</p>`}
                ${big.length ? `<div class="nm-sheet-label">${nmEsc(t('nm_swap_bigger_label'))}</div>${big.map(row).join('')}` : ''}`
                : `<p class="nm-fine">${nmEsc(t('nm_swap_saved_empty'))}</p>`}
            ${backBtn}`;
        bindTabs();
        sheet.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', async () => {
            const p = presets.find(x => x.id === b.dataset.preset);
            if (!p) return;
            b.disabled = true;
            const key = await nmCreateCustomMeal({ name: p.food_name, description: p.description || null, kcal: Math.round(Number(p.calories)), protein: Number(p.protein_grams) || 0, source: 'preset', preset_id: p.id });
            if (key && ov.isConnected) renderConfirm(key);
        }));
    };
    const aiResultHtml = () => {
        const fits = fitsBudget(aiResult.kcal);
        return `
            <div class="nm-swap-pick nm-ai-result">
                <span class="nm-option-name">${SPARK_ICON} ${nmEsc(aiResult.name)}</span>
                ${aiResult.description ? `<span class="nm-option-text">${nmEsc(aiResult.description)}</span>` : ''}
                <span class="nm-option-meta">${nmMeta({ kcal: aiResult.kcal, protein: Math.round(aiResult.protein) })}${aiResult.rough ? ` · ${nmEsc(t('nm_swap_ai_rough'))}` : ''}</span>
                ${fits ? `<button type="button" class="nm-btn-primary" data-use>${nmEsc(t('nm_swap_ai_use'))}</button>` : `
                    <p class="nm-soft-warn">${nmTpl('nm_swap_ai_too_big', { n: nmFmt(budget) })}</p>
                    <button type="button" class="nm-btn-primary" data-use>${nmEsc(t('nm_swap_ai_anyway'))}</button>
                    ${budget >= 60 ? `<button type="button" class="nm-btn-ghost" data-use-smaller>${nmTpl('nm_swap_ai_smaller', { n: nmFmt(nmRound5(budget)) })}</button>` : ''}`}
            </div>`;
    };
    const renderAi = () => {
        // 🎤 voice (nm-ai.js, idea 91): the mic only writes into the box - fix the words, then the usual check before saving
        if (typeof naiStopMic === 'function') naiStopMic();
        const mic = typeof naiMicHtml === 'function' ? naiMicHtml('nm-swap-ai-input') : '';
        sheet.innerHTML = `${headHtml()}
            <p class="nm-fine">${nmEsc(t('nm_swap_ai_hint'))}</p>
            <div class="nai-box"><textarea id="nm-swap-ai-input" class="nm-ai-input nai-input" rows="3" maxlength="300" placeholder="${nmEsc(t('nm_swap_ai_ph'))}" aria-label="${nmEsc(t('nm_swap_tab_ai'))}">${nmEsc(aiText)}</textarea>${mic}</div>
            <button type="button" class="nm-btn-primary" data-estimate ${aiBusy ? 'disabled' : ''}>${nmEsc(t(aiBusy ? 'nm_swap_ai_busy' : 'nm_swap_ai_go'))}</button>
            ${aiResult ? aiResultHtml() : ''}
            ${!aiResult && typeof naiSwapToolsHtml === 'function' ? naiSwapToolsHtml() : ''}
            ${backBtn}`;
        bindTabs();
        // 🥦 fridge / 🍽️ restaurant / 💰 cheaper / 🌱 vegan… (nm-ai.js, ideas 2, 3, 94, 95) - each answer goes to the same check screen
        if (typeof naiBindSwapTools === 'function') naiBindSwapTools(sheet, { slot, cur, budget, back: render, confirm: renderConfirm });
        const ta = sheet.querySelector('.nm-ai-input');
        ta.addEventListener('input', () => { aiText = ta.value; });
        sheet.querySelector('[data-estimate]').addEventListener('click', async () => {
            const text = aiText.trim();
            if (text.length < 2) { showAppToast(t('quick_add_missing_text'), 'error'); return; }
            aiBusy = true; aiResult = null; render();
            aiResult = await nmEstimateMeal(text, cur.kcal);
            aiBusy = false;
            if (ov.isConnected && tab === 'ai') render();
        });
        // גם כשזה יותר ממה שנשאר: "כבר אכלתי / לאכול בכל זאת" - היום מתאזן מחדש (שאר הארוחות קטנות, ר' nmBalance)
        const use = sheet.querySelector('[data-use]');
        if (use) use.addEventListener('click', async () => {
            use.disabled = true;
            const key = await nmCreateCustomMeal({ name: aiResult.name, description: aiResult.description || null, kcal: aiResult.kcal, protein: aiResult.protein, source: 'ai' });
            if (key && ov.isConnected) renderConfirm(key);
        });
        // או מנה קטנה יותר - אותה ארוחה, בגודל של מה שנשאר להיום (החלבון קטן באותו יחס)
        const smaller = sheet.querySelector('[data-use-smaller]');
        if (smaller) smaller.addEventListener('click', async () => {
            smaller.disabled = true;
            const k = nmRound5(budget), ratio = aiResult.kcal ? k / aiResult.kcal : 1;
            const key = await nmCreateCustomMeal({ name: `${aiResult.name} · ${t('nm_swap_ai_smaller_tag')}`, description: aiResult.description || null, kcal: k, protein: Math.round(aiResult.protein * ratio * 10) / 10, source: 'ai' });
            if (key && ov.isConnected) renderConfirm(key);
        });
    };
    const renderConfirm = key => {
        const it = nmItemInfo(key);
        const d = it.kcal - cur.kcal;
        // אחרי ההחלפה היום מתאזן מחדש (nmBalance): ההפרש מתחלק בין הארוחות, והסה"כ נשאר התוכנית
        const newTotal = nmMenuTotal({ [slot]: key });
        const absorbed = d - (newTotal - nmMenuTotal());
        const big = (Math.abs(d) >= 60 || newTotal > nmGoal() * 1.08) && newTotal > nmGoal();
        sheet.innerHTML = `
            <span class="nm-sheet-grip" aria-hidden="true"></span>
            <h4>${nmEsc(t('nm_swap_title').replace('{slot}', nmSlotName(slot)))}</h4>
            <div class="nm-swap-pick">
                ${(p => { const nt = `<span class="nm-option-name">${it.custom ? (it.source === 'ai' || it.source === 'ai_menu' ? SPARK_ICON + ' ' : '⭐ ') : ''}${nmEsc(nmItemShort(it))}</span>
                <span class="nm-option-text">${nmEsc(nmItemFull(it))}</span>`; return p ? nmpRowHtml(p, nt, { still: true }) : nt; })(typeof nmpForItem === 'function' ? nmpForItem(it) : null)}
                <span class="nm-option-meta">${nmMeta(it)}</span>
            </div>
            <div class="nm-swap-balance">
                <span class="nm-swap-balance-diff ${d > 0 ? 'up' : d < 0 ? 'down' : 'eq'}">${d === 0 ? nmEsc(t('nm_swap_same_kcal')) : nmTpl(d > 0 ? 'nm_swap_more_kcal' : 'nm_swap_less_kcal', { n: nmFmt(Math.abs(d)) })}</span>
                ${absorbed ? `<span class="nm-fine nm-swap-balanced">${nmTpl('nm_swap_balanced', { n: nmSigned(-absorbed), plan: nmFmt(nmGoal()) })}</span>` : ''}
                <span class="nm-fine">${nmTpl('nm_swap_day_total', { total: nmFmt(newTotal), plan: nmFmt(nmGoal()) })}</span>
            </div>
            ${big ? `<p class="nm-soft-warn">💛 ${nmEsc(t('nm_swap_big_warn'))}</p>` : ''}
            <div class="nm-sheet-label">${nmEsc(t('nm_swap_how_long'))}</div>
            <div class="nm-swap-modes">
                <button type="button" class="nm-mode-btn" data-mode="today"><b>${nmEsc(t('nm_swap_today'))}</b><span>${nmEsc(t('nm_swap_today_sub'))}</span></button>
                <button type="button" class="nm-mode-btn" data-mode="permanent"><b>${nmEsc(t('nm_swap_permanent'))}</b><span>${nmEsc(t('nm_swap_permanent_sub'))}</span></button>
            </div>
            <button type="button" class="nm-btn-ghost" data-back>${nmEsc(t('nm_back'))}</button>`;
        sheet.querySelector('[data-back]').addEventListener('click', render);
        sheet.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', async () => {
            ov.remove();
            await nmApplySwap(slot, key, b.dataset.mode);
        }));
        sheet.scrollTop = 0;
    };
    render();
}

// ארוחה אישית חדשה (או קיימת זהה - לא מכפילים): ממאגר הארוחות הקבועות או מה-AI
async function nmCreateCustomMeal(fields) {
    const name = String(fields.name || '').trim().slice(0, 120);
    if (!name) return null;
    const kcal = Math.max(0, Math.min(3000, Math.round(Number(fields.kcal) || 0)));
    const protein = Math.max(0, Math.min(300, Math.round((Number(fields.protein) || 0) * 10) / 10));
    const same = nmCustomMeals.find(m => m.source === fields.source && m.name === name && Number(m.kcal) === kcal && (fields.source !== 'preset' || m.preset_id === fields.preset_id));
    if (same) return 'c_' + same.id;
    const { data, error } = await supabaseClient.from('new_me_custom_meals').insert({
        user_id: currentUserId, name, description: fields.description ? String(fields.description).slice(0, 600) : null,
        kcal, protein, source: fields.source, preset_id: fields.preset_id || null,
    }).select().single();
    if (error || !data) { showAppToast(t('nm_save_error'), 'error'); return null; }
    nmCustomMeals.push(data);
    return 'c_' + data.id;
}

// הערכת ארוחה שנכתבה: AI (פונקציה ייעודית לרוכשי New Me), ואם לא הצליח - הערכה מקומית גסה
// fit=true (ארוחה משלי): ה-AI משאיר את המאכלים שנכתבו ומתאים את הכמויות כך שהארוחה תהיה בערך budget
async function nmEstimateMeal(text, budget, fit) {
    const fallback = async () => {
        // מה שלא זוהה: חלון עם הצעות או הזנה ידנית (food-find.js); נסגר בלי בחירה = בלי תוצאה
        const local = await foodResolve(text);
        if (!local || !(local.calories > 0)) return null;
        return { name: text.slice(0, 80), description: '', kcal: Math.round(Number(local.calories) || 0), protein: Number(local.protein) || 0, rough: true };
    };
    try {
        const callOnce = async () => {
            const { data: sessionData } = await supabaseClient.auth.getSession();
            const token = sessionData && sessionData.session ? sessionData.session.access_token : null;
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 25000);
            try {
                return await fetch(`${SUPABASE_URL}/functions/v1/new-me-meal-kcal`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({ meal: text, language: currentLang, budget, fit: !!fit }),
                    signal: controller.signal,
                });
            } finally { clearTimeout(timer); }
        };
        let res = await callOnce();
        if (res.status === 401) {
            await supabaseClient.auth.refreshSession().catch(() => {});
            res = await callOnce();
        }
        const result = await res.json().catch(() => ({}));
        // 🤖 נגמרו פעולות ה-AI (2026-12-08): החלון עם שתי החבילות (ai-topup.js), והארוחה עדיין נכנסת בחישוב הבסיסי
        if (res.status === 402 && result.error === 'limit_reached' && typeof openAiTopupSheet === 'function') openAiTopupSheet();
        if (!res.ok || !result.ok || !(result.kcal > 0)) return fallback();
        return { name: result.name || text.slice(0, 80), description: result.description || '', kcal: result.kcal, protein: Number(result.protein_g) || 0, rough: false };
    } catch {
        return fallback();
    }
}

// ארוחה שכבר סומנה ✓ - הסימון עובר לפריט החדש (מסירים ומסמנים מחדש)
async function nmWithRecheck(slot, fn) {
    const was = !!nmTodayCheckins[slot];
    if (was) await nmUncheck(slot);
    const ok = await fn();
    if (was) await nmCheck(slot);
    return ok;
}

async function nmSetTodayOverride(slot, key) {
    const overrides = { ...((nmToday && nmToday.overrides) || {}) };
    if (key) overrides[slot] = key; else delete overrides[slot];
    return !!(await nmUpsertDay(getLocalDateString(), { overrides }));
}

async function nmApplySwap(slot, key, mode) {
    const ok = await nmWithRecheck(slot, async () => {
        if (mode === 'today') return nmSetTodayOverride(slot, key);
        // קבוע: פריט מאותה ארוחה ומאותה תוכנית נשמר כאות (כך שמעבר תוכנית מתאים את המנה);
        // ארוחה אישית (c_...) או פריט מארוחה אחרת - נשמרים כמפתח המלא
        const p = nmParseItem(key);
        const value = p && p.plan === nmProfile.plan && p.slot === nmSrcSlot(slot) ? p.opt : key;
        const { error } = await supabaseClient.from('new_me_profile').update({ ['choice_' + slot]: value, updated_at: new Date().toISOString() }).eq('user_id', currentUserId);
        if (error) { showAppToast(t('nm_save_error'), 'error'); return false; }
        nmProfile['choice_' + slot] = value;
        if (nmIsOverride(slot)) await nmSetTodayOverride(slot, null);
        return true;
    });
    await nmLoadToday();
    nmRenderView(nmRoot());
    nmAfterTrackerChange();
    if (!ok) return;
    showAppToast(t(mode === 'today' ? 'nm_swap_done_today' : 'nm_swap_done_permanent'));
    if (nmProfile.reminders_on) nmSyncReminders();
    nmAwardBadges(['first_swap']);
}

async function nmRevertToday(slot) {
    await nmWithRecheck(slot, () => nmSetTodayOverride(slot, null));
    await nmLoadToday();
    nmRenderView(nmRoot());
    nmAfterTrackerChange();
    if (nmProfile.reminders_on) nmSyncReminders();
}

// ---------- ✓ ----------
async function nmToggleCheck(slot, btn) {
    if (btn) btn.disabled = true;
    const wasChecked = !!nmTodayCheckins[slot];
    const wasFree = nmIsFree(slot);
    try {
        if (wasChecked) { await nmUncheck(slot); nmHbSet(slot, null); if (nmHbEditing === slot) nmHbEditing = null; }
        else await nmCheck(slot);
    } finally {
        await Promise.all([nmLoadToday(), nmLoadJourney()]);
        nmRenderView(nmRoot());
        nmAfterTrackerChange();
    }
    if (!wasChecked && (nmView === 'home' || nmView === 'day')) {
        // כל הארוחות שבתפריט של היום סומנו (כל המנורות דולקות) - חגיגה קטנה
        if (nmActiveOrder().every(s => nmTodayCheckins[s])) {
            const list = document.getElementById('nm-menu-list') || document.querySelector('#new-me-root .nmh');
            if (list && typeof spawnGentleConfettiBurst === 'function') spawnGentleConfettiBurst(list, 30);
            showAppToast(t('nm_all_done_toast'));
        }
    }
    nmAwardBadges(!wasChecked && wasFree ? ['free_meal'] : []);
    // "21 ימים לפי התפריט": 3 ארוחות מסומנות = היום באתגר מסומן לבד
    if (!wasChecked) nmChallengeAutoCheck('menu');
    // ✓ ביום השלישי עם New Me = המפתח הראשון לחדר הסודי
    if (!wasChecked && typeof roomCheckNewKeys === 'function') roomCheckNewKeys('meal');
}

// ---------- "לא אכלתי הכל" (לפי בקשה מפורשת, 2026-10-20) ----------
// מתחת לארוחה מסומנת: רבע / חצי / שלושה רבעים מהמנה, או לכתוב מה לא נאכל (חישוב AI). הקלוריות והחלבון יורדים מהארוחה
// עצמה - ב-new_me_checkins (partial_kcal = כמה ירד) וב"יומן הארוחות" (calorie_tracker), כך שגם "היום שלי" ושאר האפליקציה
// רואים את מה שנאכל באמת. ביטול ה-✓ מוחק את הכל כרגיל, וסימון מחדש = המנה המלאה
function nmOpenPartial(slot, onDone) {
    const row = nmTodayCheckins[slot];
    if (!row) return;
    const full = (Number(row.kcal) || 0) + (Number(row.partial_kcal) || 0);
    const fullP = (Number(row.protein_g) || 0) + (Number(row.partial_protein) || 0);
    let minus = 0, minusP = 0, what = '', busy = false;
    const ov = nmOpenSheet('', 'nm-partial-sheet', onDone);
    const sheet = ov.querySelector('.nm-sheet');
    const render = () => {
        sheet.innerHTML = `
            <span class="nm-sheet-grip" aria-hidden="true"></span>
            <h4>🍽️ ${nmEsc(t('nm_partial_title'))}</h4>
            <p class="nm-fine">${nmEsc(nmSlotName(slot))} · <bdi dir="ltr">~${nmFmt(full)}</bdi> ${nmEsc(t('calories_unit'))}</p>
            <div class="nm-partial-chips">${[['quarter', 0.25], ['half', 0.5], ['three', 0.75]].map(([k, f]) => `<button type="button" class="nm-chip nm-partial-chip${what === t('nm_partial_' + k) ? ' on' : ''}" data-frac="${f}" data-label="${nmEsc(t('nm_partial_' + k))}">${nmEsc(t('nm_partial_' + k))}</button>`).join('')}</div>
            <div class="nm-sheet-label">${nmEsc(t('nm_partial_or'))}</div>
            <textarea class="nm-ai-input" rows="2" maxlength="200" placeholder="${nmEsc(t('nm_partial_ph'))}" aria-label="${nmEsc(t('nm_partial_or'))}"></textarea>
            <button type="button" class="nm-btn-ghost" data-calc ${busy ? 'disabled' : ''}>${nmEsc(t(busy ? 'nm_swap_ai_busy' : 'nm_swap_ai_go'))}</button>
            ${minus ? `<p class="nm-partial-minus">${nmTpl('nm_partial_minus', { n: nmFmt(minus) })}</p>` : ''}
            <button type="button" class="nm-btn-primary" data-save ${minus ? '' : 'disabled'}>${nmEsc(t('nm_partial_save'))}</button>
            <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_back'))}</button>`;
        sheet.querySelectorAll('[data-frac]').forEach(b => b.addEventListener('click', () => {
            const f = Number(b.dataset.frac);
            minus = nmRound5(full * f); minusP = Math.round(fullP * f * 10) / 10; what = b.dataset.label;
            render();
        }));
        sheet.querySelector('[data-calc]').addEventListener('click', async () => {
            const text = sheet.querySelector('textarea').value.trim();
            if (text.length < 2) { showAppToast(t('quick_add_missing_text'), 'error'); return; }
            busy = true; render();
            sheet.querySelector('textarea').value = text;
            const r = await nmEstimateMeal(text, full);
            busy = false;
            if (!ov.isConnected) return;
            if (!r) { render(); sheet.querySelector('textarea').value = text; return; }
            minus = Math.min(full, nmRound5(r.kcal)); minusP = Math.min(fullP, Math.round((Number(r.protein) || 0) * 10) / 10); what = text.slice(0, 80);
            render();
            sheet.querySelector('textarea').value = text;
        });
        sheet.querySelector('[data-save]').addEventListener('click', async e => {
            e.currentTarget.disabled = true;
            const ok = await nmReduceMeal(slot, minus, minusP, what);
            if (!ok) { showAppToast(t('nm_save_error'), 'error'); render(); return; }
            ov.remove();
            showAppToast(nmTpl('nm_partial_done', { n: nmFmt(minus) }));
            await Promise.all([nmLoadToday(), nmLoadJourney()]);
            if (typeof nmRoot === 'function' && nmRoot()) nmRenderView(nmRoot());
            nmAfterTrackerChange();
            if (typeof loadTodayTasks === 'function') loadTodayTasks();
            if (onDone) onDone();
        });
    };
    render();
}
async function nmReduceMeal(slot, minus, minusP, what) {
    const row = nmTodayCheckins[slot];
    if (!row || !(minus > 0)) return false;
    const today = getLocalDateString();
    const full = (Number(row.kcal) || 0) + (Number(row.partial_kcal) || 0);
    const fullP = (Number(row.protein_g) || 0) + (Number(row.partial_protein) || 0);
    const kcal = Math.max(0, full - minus), protein = Math.max(0, Math.round((fullP - minusP) * 10) / 10);
    const baseText = String(row.mirror_text || '').split(` − `)[0];
    const text = `${baseText} − ${what}`.slice(0, 300);
    const mealType = NEW_ME_TRACKER_SLOT[slot];
    const { data: existing } = await supabaseClient.from('calorie_tracker').select('id, food_description, calories, protein_grams').eq('user_id', currentUserId).eq('date', today).eq('meal_type', mealType).maybeSingle();
    if (existing) {
        const desc = String(existing.food_description || '').includes(row.mirror_text || '\u0000') ? String(existing.food_description).replace(row.mirror_text, text) : existing.food_description;
        const { error: e1 } = await supabaseClient.from('calorie_tracker').update({
            food_description: desc,
            calories: Math.max(0, (existing.calories || 0) - (Number(row.kcal) - kcal)),
            protein_grams: Math.max(0, Math.round(((Number(existing.protein_grams) || 0) - (Number(row.protein_g) - protein)) * 10) / 10),
        }).eq('id', existing.id);
        if (e1) return false;
    }
    const fields = { kcal, protein_g: protein, mirror_text: text, partial_kcal: full - kcal, partial_protein: Math.round((fullP - protein) * 10) / 10 };
    const { error } = await supabaseClient.from('new_me_checkins').update(fields).eq('user_id', currentUserId).eq('checkin_date', today).eq('slot', slot);
    if (error) return false;
    Object.assign(row, fields);
    return true;
}
// exact = { kcal, protein } - מה שנאכל באמת (ארוחה שנרשמה בעוזר), בלי התיקון של האיזון
async function nmCheck(slot, exact) {
    const today = getLocalDateString();
    let kcal, protein, text, optionId, plan = nmProfile.plan;
    if (nmIsFree(slot)) {
        kcal = nmFreeKcal();
        protein = 0;
        text = `🍕 ${(nmToday.free_text || '').trim() || t('nm_free_meal')}`;
        optionId = 'free';
    } else {
        const it = nmItemInfo(nmTodayKey(slot));
        // כולל החלק מארוחה שירדה (החלבון גדל באותו יחס)
        const extra = exact ? 0 : nmSlotExtra(slot);
        kcal = exact ? Math.round(Number(exact.kcal) || 0) : it.kcal + extra;
        protein = exact ? Math.round((Number(exact.protein) || 0) * 10) / 10 : Math.round((it.protein + (it.kcal ? it.protein * extra / it.kcal : 0)) * 10) / 10;
        plan = it.plan;
        text = nmItemShort(it);
        optionId = it.key;
    }
    const mealType = NEW_ME_TRACKER_SLOT[slot];
    const { data: existing } = await supabaseClient.from('calorie_tracker').select('id, food_description, calories, protein_grams').eq('user_id', currentUserId).eq('date', today).eq('meal_type', mealType).maybeSingle();
    let mode = 'own';
    if (existing) {
        mode = 'merged';
        await supabaseClient.from('calorie_tracker').update({
            food_description: `${existing.food_description} + ${text}`,
            calories: (existing.calories || 0) + kcal,
            protein_grams: (Number(existing.protein_grams) || 0) + protein,
        }).eq('id', existing.id);
    } else {
        await supabaseClient.from('calorie_tracker').insert({
            username: currentUsername, user_id: currentUserId, date: today, meal_type: mealType,
            food_description: text, calories: kcal, protein_grams: protein, source: 'new_me',
        });
    }
    const { data } = await supabaseClient.from('new_me_checkins').upsert({
        user_id: currentUserId, checkin_date: today, slot, option_id: optionId, plan,
        kcal, protein_g: protein, mirror_mode: mode, mirror_text: text, partial_kcal: null, partial_protein: null,
    }, { onConflict: 'user_id,checkin_date,slot' }).select().maybeSingle();
    nmTodayCheckins[slot] = data || { slot, option_id: optionId, kcal, protein_g: protein, mirror_mode: mode, mirror_text: text };
}

// 💬 ארוחה שנכתבה בעוזר האישי (ai-chat.js aiChatNourishAsk, בקשתה 2026-12-02): היא הארוחה של היום במשבצת שנבחרה (רק
// להיום), מסומנת ✓ עם מה שנאכל באמת, ושאר הארוחות מתאזנות סביבה כרגיל. מחזיר את המפתח של הארוחה (c_...) או null
async function nmLogAiMeal(slot, food) {
    if (!nmProfile || !slot || nmTodayCheckins[slot]) return null;
    const key = await nmCreateCustomMeal({ name: food.text, kcal: food.calories, protein: food.protein || 0, source: 'ai' });
    if (!key || !(await nmSetTodayOverride(slot, key))) return null;
    await nmCheck(slot, { kcal: food.calories, protein: food.protein || 0 });
    await Promise.all([nmLoadToday(), typeof nmLoadJourney === 'function' ? nmLoadJourney() : null]);
    const sec = document.getElementById('new-me-section');
    if (sec && sec.classList.contains('active-tab') && nmRoot()) nmRenderView(nmRoot());
    nmAfterTrackerChange();
    if (typeof nmChallengeAutoCheck === 'function') nmChallengeAutoCheck('menu');
    if (typeof roomCheckNewKeys === 'function') roomCheckNewKeys('meal');
    return key;
}
// ...ואם רוצים - היא נכנסת לתפריט כ"או" של הארוחה (כמו בבניית התפריט), וכל יום כתוב "זה או זה"
async function nmAddAlternative(slot, key) {
    if (!nmProfile || !slot || !key) return false;
    const { error } = await supabaseClient.from('new_me_profile').update({ ['choice2_' + slot]: key, updated_at: new Date().toISOString() }).eq('user_id', currentUserId);
    if (error) return false;
    nmProfile['choice2_' + slot] = key;
    const sec = document.getElementById('new-me-section');
    if (sec && sec.classList.contains('active-tab') && nmRoot()) nmRenderView(nmRoot());
    nmAfterTrackerChange();
    return true;
}

async function nmUncheck(slot) {
    const row = nmTodayCheckins[slot];
    if (!row) return;
    const today = getLocalDateString();
    const mealType = NEW_ME_TRACKER_SLOT[slot];
    const { data: existing } = await supabaseClient.from('calorie_tracker').select('id, food_description, calories, protein_grams, source').eq('user_id', currentUserId).eq('date', today).eq('meal_type', mealType).maybeSingle();
    if (existing) {
        const text = row.mirror_text || '';
        if (row.mirror_mode === 'own' && existing.source === 'new_me' && existing.food_description === text) {
            await supabaseClient.from('calorie_tracker').delete().eq('id', existing.id);
        } else {
            // הוסר רק החלק של New Me מתוך רישום משותף
            const desc = String(existing.food_description || '').split(` + ${text}`).join('').replace(text, '').replace(/^\s*\+\s*/, '').trim();
            const kcal = Math.max(0, (existing.calories || 0) - (row.kcal || 0));
            const protein = Math.max(0, (Number(existing.protein_grams) || 0) - (Number(row.protein_g) || 0));
            if (!desc && kcal === 0) await supabaseClient.from('calorie_tracker').delete().eq('id', existing.id);
            else await supabaseClient.from('calorie_tracker').update({ food_description: desc, calories: kcal, protein_grams: protein }).eq('id', existing.id);
        }
    }
    await supabaseClient.from('new_me_checkins').delete().eq('user_id', currentUserId).eq('checkin_date', today).eq('slot', slot);
    delete nmTodayCheckins[slot];
}

// שמירה כארוחה שמורה - אותו זרם כמו saveMealRowAsPreset (בורר קטגוריה פתוח לאישור)
async function nmSaveAsPreset(slot) {
    const it = nmItemInfo(nmTodayKey(slot));
    const { data } = await supabaseClient.from('meal_presets').select('*').eq('user_id', currentUserId);
    cachedPresets = data || [];
    if (!isPremiumUser && cachedPresets.length >= MEAL_PRESET_FREE_LIMIT) {
        showAppToast(t('preset_limit_desc'), 'error');
        openPremiumUpgradeModal();
        return;
    }
    cancelPresetEdit();
    document.getElementById('new-preset-name').value = nmItemShort(it);
    document.getElementById('new-preset-calories').value = it.kcal;
    document.getElementById('new-preset-protein').value = it.protein;
    document.getElementById('new-preset-category').value = slot === 'meal3' ? 'evening' : NEW_ME_PRESET_CATEGORY_BY_POS[Math.max(0, nmOrder().indexOf(slot))] || 'snack';
    updateCustomSelectDisplay('new-preset-category');
    openModal('modal-add-preset');
    loadPresetManageList();
}

// ---------- ארוחה חופשית מתוכננת (פעם בשבוע, במקום ארוחה, עד ~700 קל') ----------
// אפשר לתכנן עד שבוע קדימה (היום + 6 ימים, גם אל תוך השבוע הבא - לפי בקשה מפורשת, כדי שבסוף
// שבוע לא יוצע רק "היום"). הכלל נשאר אחת לכל שבוע ראשון-שבת: בחירת יום אחר באותו שבוע מעבירה אליו
function nmWeekStartOf(ds) { const d = nmDate(ds); d.setDate(d.getDate() - d.getDay()); return getLocalDateString(d); }
function nmFreeRowInWeekOf(ds) {
    const start = nmWeekStartOf(ds), end = nmAddDays(start, 6);
    return nmWeekDays.find(d => d.free_slot && d.day >= start && d.day <= end) || null;
}
function nmWeekFreeRow() { return nmFreeRowInWeekOf(getLocalDateString()); }
function nmFreeHorizonDays() {
    const today = getLocalDateString();
    return Array.from({ length: 7 }, (_, i) => nmAddDays(today, i));
}

function nmFreeMealRowHtml() {
    const today = getLocalDateString();
    const days = nmFreeHorizonDays();
    const parts = [];
    const thisWeek = nmWeekFreeRow();
    if (thisWeek && thisWeek.day < today) parts.push(`<div class="nm-free-note muted">🍕 ${nmEsc(t('nm_free_used').replace('{day}', nmWeekdayName(thisWeek.day)))}</div>`);
    // ארוחות חופשיות שכבר תוכננו לימים הבאים (היום עצמו מוצג בכרטיס הארוחה)
    nmWeekDays.filter(d => d.free_slot && d.day > today && d.day <= days[days.length - 1]).sort((a, b) => a.day.localeCompare(b.day)).forEach(row => {
        const meal = nmSlotName(row.free_slot);
        parts.push(`<div class="nm-free-note">🍕 ${nmEsc(t('nm_free_planned_for').replace('{day}', nmWeekdayName(row.day)).replace('{meal}', meal))}
            <button type="button" class="nm-link-btn" onclick="nmCancelFreeMeal('${row.day}')">${nmEsc(t('nm_free_cancel'))}</button></div>`);
    });
    // הכפתור מוצג כל עוד יש בשבוע הקרוב יום ששבוע שלו עוד בלי ארוחה חופשית
    if (days.some(ds => !nmFreeRowInWeekOf(ds))) {
        parts.push(`<button type="button" class="nm-free-plan-btn" onclick="nmOpenFreeMealSheet()">
            <span class="nm-free-plan-icon" aria-hidden="true">🍕</span>
            <span class="nm-free-plan-text"><b>${nmEsc(t('nm_free_plan_btn'))}</b><span>${nmEsc(t('nm_free_plan_sub'))}</span></span>
        </button>`);
    }
    return parts.join('');
}

function nmOpenFreeMealSheet() {
    const today = getLocalDateString();
    const days = nmFreeHorizonDays();
    const order = nmOrder();
    let selDay = days.find(ds => !nmFreeRowInWeekOf(ds)) || today;
    let selSlot = order.find(s => !nmTodayCheckins[s]) || order[order.length - 1];
    const ov = nmOpenSheet('', 'nm-free-sheet');
    const sheet = ov.querySelector('.nm-sheet');
    const render = () => {
        sheet.innerHTML = `
            <span class="nm-sheet-grip" aria-hidden="true"></span>
            <h4>🍕 ${nmEsc(t('nm_free_plan_btn'))}</h4>
            <p class="nm-fine">${nmEsc(t('nm_free_sheet_hint'))}</p>
            <div class="nm-sheet-label">${nmEsc(t('nm_free_which_day'))}</div>
            <div class="nm-chip-row">${days.map(ds => {
                const isFree = !!nmWeekDays.find(d => d.day === ds && d.free_slot);
                return `<button type="button" class="nm-pick${ds === selDay ? ' on' : ''}" data-day="${ds}">${isFree ? '🍕 ' : ''}${nmEsc(ds === today ? t('nm_today') : nmWeekdayName(ds))}</button>`;
            }).join('')}</div>
            <div class="nm-sheet-label">${nmEsc(t('nm_free_which_meal'))}</div>
            <div class="nm-chip-row">${order.map(s => {
                const blocked = selDay === today && nmTodayCheckins[s];
                return `<button type="button" class="nm-pick${s === selSlot ? ' on' : ''}" data-slot="${s}" ${blocked ? 'disabled' : ''}>${nmEsc(nmSlotName(s))}</button>`;
            }).join('')}</div>
            <button type="button" class="nm-btn-primary" data-save>${nmEsc(t('nm_free_confirm'))}</button>
            <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_back'))}</button>`;
        sheet.querySelectorAll('[data-day]').forEach(b => b.addEventListener('click', () => {
            selDay = b.dataset.day;
            if (selDay === today && nmTodayCheckins[selSlot]) selSlot = order.find(s => !nmTodayCheckins[s]) || selSlot;
            render();
        }));
        sheet.querySelectorAll('[data-slot]').forEach(b => b.addEventListener('click', () => { selSlot = b.dataset.slot; render(); }));
        sheet.querySelector('[data-save]').addEventListener('click', async () => { ov.remove(); await nmPlanFreeMeal(selDay, selSlot); });
    };
    render();
}

async function nmPlanFreeMeal(day, slot) {
    const today = getLocalDateString();
    // אחת לשבוע: ארוחה חופשית שכבר תוכננה ליום אחר באותו שבוע עוברת ליום החדש
    const sameWeek = nmFreeRowInWeekOf(day);
    if (sameWeek && sameWeek.day !== day) {
        if (sameWeek.day === today && nmTodayCheckins[sameWeek.free_slot]) await nmUncheck(sameWeek.free_slot);
        await nmUpsertDay(sameWeek.day, { free_slot: null, free_text: null, free_kcal: null });
    }
    if (day === today && nmTodayCheckins[slot]) await nmUncheck(slot);
    const saved = await nmUpsertDay(day, { free_slot: slot, free_text: null, free_kcal: null });
    await nmLoadToday();
    nmRenderView(nmRoot());
    nmAfterTrackerChange();
    if (!saved) return;
    showAppToast(t(day === today ? 'nm_free_set_today' : 'nm_free_set_later').replace('{day}', nmWeekdayName(day)));
    if (nmProfile.reminders_on) nmSyncReminders();
}

async function nmCancelFreeMeal(day) {
    const row = day ? nmWeekDays.find(d => d.day === day && d.free_slot) : nmWeekFreeRow();
    if (!row) return;
    if (row.day === getLocalDateString() && nmTodayCheckins[row.free_slot]) await nmUncheck(row.free_slot);
    await nmUpsertDay(row.day, { free_slot: null, free_text: null, free_kcal: null });
    await nmLoadToday();
    nmRenderView(nmRoot());
    nmAfterTrackerChange();
    if (nmProfile.reminders_on) nmSyncReminders();
}

async function nmSaveFreeDetails(slot, input) {
    const card = input.closest('.nm-meal');
    const text = card.querySelector('.nm-free-text').value.trim().slice(0, 120);
    const kcalRaw = card.querySelector('.nm-free-kcal').value;
    const kcal = kcalRaw === '' ? null : Math.max(0, Math.min(2500, parseInt(kcalRaw, 10) || 0));
    await nmUpsertDay(getLocalDateString(), { free_text: text || null, free_kcal: kcal });
    nmRenderView(nmRoot());
}

// ---------- צ'ק-אין ערב (מ-19:30): רעב, אנרגיה, מצב רוח ----------
function nmCheckinOpen() { return nmMinutesNow() >= NEW_ME_CHECKIN_FROM_MIN; }
function nmCheckinHtml() {
    const done = !!(nmToday && nmToday.checkin_at);
    if (!done && !nmCheckinOpen()) return '';
    if (done && !nmCheckinEditing) {
        return `
            <div class="nm-checkin done" id="nm-checkin">
                <div class="nm-checkin-head"><span>🌙 ${nmEsc(t('nm_checkin_saved_title'))}</span><button type="button" class="nm-link-btn" onclick="nmEditCheckin()">${nmEsc(t('nm_edit'))}</button></div>
                <div class="nm-checkin-pills">${NEW_ME_CHECKIN_KEYS.map(k => `<span class="nm-checkin-pill"><span aria-hidden="true">${NEW_ME_CHECKIN_SCALES[k][(nmToday[k] || 3) - 1]}</span>${nmEsc(t('nm_checkin_' + k))}</span>`).join('')}</div>
                <button type="button" class="nm-link-btn nm-checkin-link" onclick="nmGo('month')">${nmEsc(t('nm_checkin_see_link'))} <span class="nm-chev" aria-hidden="true">›</span></button>
            </div>`;
    }
    if (!nmCheckinDraft) nmCheckinDraft = { hunger: (nmToday && nmToday.hunger) || 0, energy: (nmToday && nmToday.energy) || 0, mood: (nmToday && nmToday.mood) || 0 };
    const d = nmCheckinDraft;
    return `
        <div class="nm-checkin" id="nm-checkin">
            <div class="nm-checkin-head"><span>🌙 ${nmEsc(t('nm_checkin_title'))}</span></div>
            <p class="nm-fine">${nmEsc(t('nm_checkin_sub'))}</p>
            ${NEW_ME_CHECKIN_KEYS.map(k => `
                <div class="nm-checkin-q">
                    <div class="nm-checkin-label">${nmEsc(t('nm_checkin_' + k))}</div>
                    <div class="nm-scale" role="radiogroup" aria-label="${nmEsc(t('nm_checkin_' + k))}">
                        ${NEW_ME_CHECKIN_SCALES[k].map((e, i) => `<button type="button" role="radio" aria-checked="${d[k] === i + 1}" aria-label="${i + 1}" class="nm-scale-btn${d[k] === i + 1 ? ' on' : ''}" onclick="nmSetCheckinValue('${k}', ${i + 1})">${e}</button>`).join('')}
                    </div>
                    <div class="nm-scale-ends"><span>${nmEsc(t('nm_checkin_' + k + '_low'))}</span><span>${nmEsc(t('nm_checkin_' + k + '_high'))}</span></div>
                </div>`).join('')}
            <button type="button" class="nm-btn-primary" onclick="nmSaveCheckin(this)" ${d.hunger && d.energy && d.mood ? '' : 'disabled'}>${nmEsc(t('nm_checkin_save'))}</button>
        </div>`;
}
function nmReplaceCheckinCard() {
    const el = document.getElementById('nm-checkin');
    if (el) el.outerHTML = nmCheckinHtml() || '';
}
function nmSetCheckinValue(k, v) { nmCheckinDraft[k] = v; nmReplaceCheckinCard(); }
function nmEditCheckin() { nmCheckinEditing = true; nmCheckinDraft = null; nmReplaceCheckinCard(); }
async function nmSaveCheckin(btn) {
    const d = nmCheckinDraft;
    if (!d || !d.hunger || !d.energy || !d.mood) return;
    if (btn) btn.disabled = true;
    const saved = await nmUpsertDay(getLocalDateString(), { hunger: d.hunger, energy: d.energy, mood: d.mood, checkin_at: new Date().toISOString() });
    if (!saved) { if (btn) btn.disabled = false; return; }
    nmCheckinEditing = false;
    nmCheckinDraft = null;
    showAppToast(t('nm_checkin_saved_toast'));
    await nmLoadJourney();
    nmReplaceCheckinCard();
    nmAwardBadges();
}

// ---------- 📸 תמונות החודש: תזכורת עדינה במסך הראשי ----------
// פעם בחודש (בקשתה 2026-12-25: "כל 1 לחודש מצלמים"): מה-1 לחודש ועד שיש תמונה החודש (או ✕ לחודש הזה) - במקום התזכורת השבועית
function nmPhotoNudgeHtml() {
    const month = nmMonthOf(getLocalDateString());
    if (nmLastPhotoDay && nmMonthOf(nmLastPhotoDay) === month) return '';
    let dismissed = null;
    try { dismissed = localStorage.getItem('weekwise_nm_photo_nudge_month'); } catch { /* ok */ }
    if (dismissed === month) return '';
    return `
        <div class="nm-nudge">
            <button type="button" class="nm-nudge-main" onclick="nmGo('photos')">
                <span class="nm-nudge-icon" aria-hidden="true">📸</span>
                <span class="nm-nudge-text"><b>${nmEsc(t(nmLastPhotoDay ? 'nm_pm_nudge_title' : 'nm_photo_nudge_first'))}</b><span>${nmEsc(t('nm_pm_nudge_sub'))}</span></span>
            </button>
            <button type="button" class="nm-nudge-x" onclick="nmDismissPhotoNudge(this)" aria-label="${nmEsc(t('nm_remove'))}">✕</button>
        </div>`;
}
function nmDismissPhotoNudge(btn) {
    try { localStorage.setItem('weekwise_nm_photo_nudge_month', nmMonthOf(getLocalDateString())); } catch { /* ok */ }
    const el = btn.closest('.nm-nudge');
    if (el) el.remove();
}

// ---------- שתייה (הוספה ידנית, לפחות 3 ביום, כולן יחד עד ~150 קל') ----------
// כל משקה = שורה משלו ב-calorie_tracker עם meal_type=nm_drink_N (source='new_me'), כך
// שנספר בהצצה להיום ובמעקב הארוחות כמו כל דבר אחר
// כל רינדור מחדש (הוספת משקה, ✓ על ארוחה...) בונה את הכרטיס מאפס - בלי זה
// כל מה שהוקלד בשורות אחרות ועוד לא נוסף היה נמחק (וגם הפוקוס והסמן)
let nmDraftFocus = null;
function nmCaptureDrinkDrafts() {
    const root = nmRoot();
    const rows = root ? root.querySelectorAll('.nm-drink-draft') : [];
    if (!rows.length) return;
    const active = document.activeElement;
    const activeRow = active && active.closest ? active.closest('.nm-drink-draft') : null;
    nmDraftFocus = activeRow && root.contains(activeRow)
        ? { id: activeRow.dataset.draftId, cls: active.classList[0], pos: typeof active.selectionStart === 'number' ? active.selectionStart : null }
        : null;
    nmDrinkDraftsCache = Array.from(rows).map(row => {
        const kcalEl = row.querySelector('.nm-drink-kcal');
        const milkEl = row.querySelector('.nm-drink-milk');
        return {
            id: row.dataset.draftId,
            kind: row.dataset.kind,
            name: row.querySelector('.nm-drink-input').value,
            milk: milkEl ? milkEl.value : '',
            kcal: kcalEl.value,
            manual: kcalEl.dataset.manual === '1',
            ai: kcalEl.dataset.ai === '1',
            protein: row.dataset.protein || '',
        };
    }).filter(d => d.name.trim() || d.milk.trim() || d.kcal !== '');
}
function nmRestoreDrinkDrafts() {
    const root = nmRoot();
    if (!root) return;
    const moreBtn = root.querySelector('.nm-drinks .nm-link-btn');
    const isEmpty = row => !row.querySelector('.nm-drink-input').value && !row.querySelector('.nm-drink-kcal').value && !(row.querySelector('.nm-drink-milk') || {}).value;
    const used = new Set();
    nmDrinkDraftsCache.forEach(d => {
        const rows = Array.from(root.querySelectorAll('.nm-drink-draft'));
        let row = rows.find(r => !used.has(r) && r.dataset.kind === d.kind && isEmpty(r));
        if (!row && moreBtn) {
            moreBtn.insertAdjacentHTML('beforebegin', nmDrinkDraftRowHtml(d.kind));
            row = Array.from(root.querySelectorAll('.nm-drink-draft')).pop();
        }
        if (!row) return;
        used.add(row);
        row.dataset.draftId = d.id;
        const kcalEl = row.querySelector('.nm-drink-kcal');
        const milkEl = row.querySelector('.nm-drink-milk');
        row.querySelector('.nm-drink-input').value = d.name;
        if (milkEl) milkEl.value = d.milk;
        kcalEl.value = d.kcal;
        if (d.manual) kcalEl.dataset.manual = '1';
        if (d.ai) kcalEl.dataset.ai = '1';
        if (d.protein) row.dataset.protein = d.protein;
    });
    if (nmDraftFocus) {
        const row = root.querySelector(`.nm-drink-draft[data-draft-id="${nmDraftFocus.id}"]`);
        const el = row && nmDraftFocus.cls ? row.querySelector('.' + nmDraftFocus.cls) : null;
        if (el) {
            el.focus({ preventScroll: true });
            if (nmDraftFocus.pos !== null && el.setSelectionRange) { try { el.setSelectionRange(nmDraftFocus.pos, nmDraftFocus.pos); } catch {} }
        }
        nmDraftFocus = null;
    }
}

// שורת הזנה: 'plain' = משקה רגיל, 'milk' = קפה/תה עם שדה חלב מתחת לשם
let nmDraftSeq = 0;
function nmDrinkDraftRowHtml(kind) {
    const milk = kind === 'milk';
    return `
                <div class="nm-drink-row nm-drink-draft${milk ? ' has-milk' : ''}" data-kind="${milk ? 'milk' : 'plain'}" data-draft-id="d${++nmDraftSeq}" onfocusout="nmDraftFocusOut(this)">
                    <input type="text" class="nm-drink-input" maxlength="60" placeholder="${nmEsc(t(milk ? 'nm_drink_hot_ph' : 'nm_drink_name_ph'))}" oninput="nmDrinkNameTyped(this)" onkeydown="if (event.key === 'Enter') nmAddDrink(this)">
                    <input type="number" class="nm-drink-kcal" inputmode="numeric" min="0" max="1500" placeholder="${nmEsc(t('calories_unit'))}" oninput="this.dataset.manual = '1'">
                    <button type="button" class="nm-star" onclick="nmSaveDraftAsRegular(this)" title="${nmEsc(t('nm_drink_save_fav'))}" aria-label="${nmEsc(t('nm_drink_save_fav'))}">${nmStarSvg(false)}</button>
                    <button type="button" class="nm-chip" onclick="nmAddDrink(this)">${nmEsc(t('nm_drink_add'))}</button>
                    ${milk ? `<input type="text" class="nm-drink-milk" maxlength="30" placeholder="${nmEsc(t('nm_drink_milk_ph'))}" oninput="nmDrinkNameTyped(this)" onkeydown="if (event.key === 'Enter') nmAddDrink(this)" aria-label="${nmEsc(t('nm_drink_milk_ph'))}">` : ''}
                </div>`;
}
// "+ עוד משקה" מוסיף שורה רגילה במקום, בלי לבנות את הכרטיס מחדש
function nmAddDrinkRow(btn) {
    nmDrinkDraftRows++;
    btn.insertAdjacentHTML('beforebegin', nmDrinkDraftRowHtml('plain'));
    const rows = btn.parentElement.querySelectorAll('.nm-drink-draft');
    rows[rows.length - 1].querySelector('.nm-drink-input').focus();
}

// שם המשקה כפי שנשלח ל-AI ונשמר: "קפה (חלב: קצת)" כשהוקלד חלב
function nmDrinkFullName(row) {
    const name = row.querySelector('.nm-drink-input').value.trim();
    const milkEl = row.querySelector('.nm-drink-milk');
    const milk = milkEl ? milkEl.value.trim() : '';
    return name && milk ? `${name} (${t('nm_drink_milk_word')}: ${milk})` : name;
}

// שמירה אוטומטית: משקה עם שם + קלוריות נוסף לבד כשעוזבים את השורה (או את
// הדף) - דווח שמשקה "נוסף" אבל לא נשמר כי לא לחצו על "הוספה"
function nmDraftFocusOut(row) {
    setTimeout(() => {
        if (!row.isConnected || row.contains(document.activeElement)) return;
        nmMaybeAutoCommit(row);
    }, 300);
}
function nmMaybeAutoCommit(row) {
    if (!row.isConnected || row.dataset.committing || row.classList.contains('estimating')) return;
    if (!row.querySelector('.nm-drink-input').value.trim() || row.querySelector('.nm-drink-kcal').value === '') return;
    nmAddDrink(row.querySelector('.nm-chip'));
}
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden') return;
    const root = nmRoot();
    if (root) root.querySelectorAll('.nm-drink-draft').forEach(nmMaybeAutoCommit);
});

// ☆ בשורת הזנה - שומר כמשקה קבוע (כפתור בראש הכרטיס, לחיצה אחת מוסיפה) בלי לרשום להיום
async function nmSaveDraftAsRegular(btn) {
    const row = btn.closest('.nm-drink-draft');
    if (!row.querySelector('.nm-drink-input').value.trim()) { showAppToast(t('nm_drink_missing'), 'error'); return; }
    const kcalEl = row.querySelector('.nm-drink-kcal');
    row.dataset.committing = '1';
    btn.disabled = true;
    clearTimeout(row._nmTimer);
    if (kcalEl.value === '') await nmEstimateDrink(row);
    const kcal = parseInt(kcalEl.value, 10);
    if (!(kcal >= 0)) {
        delete row.dataset.committing;
        btn.disabled = false;
        showAppToast(t('nm_drink_est_failed'), 'error');
        return;
    }
    const name = nmDrinkFullName(row);
    if (!nmSavedDrinks.some(s => s.name.trim().toLowerCase() === name.toLowerCase())) {
        const { error } = await supabaseClient.from('new_me_saved_drinks').insert({ user_id: currentUserId, name, kcal });
        if (error) { delete row.dataset.committing; btn.disabled = false; showAppToast(t('nm_save_error'), 'error'); return; }
    }
    showAppToast(t('nm_drink_saved_toast'));
    row.querySelectorAll('input').forEach(input => { input.value = ''; });
    await nmLoadToday();
    nmRenderView(nmRoot());
}

// כוכב מצויר (לא תו ☆) - תו הכוכב יושב לא ממורכז בעיגול בחלק מהגופנים
function nmStarSvg(filled) {
    return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.5 6 .9-4.35 4.25 1.03 6-5.38-2.83-5.38 2.83 1.03-6L3.3 9.6l6-.9z" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>`;
}
function nmDrinkName(r) { return String(r.food_description || '').replace(/^🥤\s*/, ''); }

// כרטיס השתייה סגור כברירת מחדל (לפי בקשה מפורשת - "תופס מלא מקום"): בכותרת השם והסכום,
// ולחיצה פותחת. נשאר פתוח בזמן העבודה (גם אחרי רינדור מחדש), ובכניסה הבאה שוב סגור
let nmDrinksOpen = false;
function nmToggleDrinks(btn) {
    nmDrinksOpen = !nmDrinksOpen;
    const card = btn.closest('.nm-drinks');
    card.classList.toggle('open', nmDrinksOpen);
    btn.setAttribute('aria-expanded', String(nmDrinksOpen));
}
function nmDrinksHtml() {
    const drinks = nmTrackerToday.filter(nmIsDrinkRow);
    const total = drinks.reduce((a, r) => a + (Number(r.calories) || 0), 0);
    const over = total > NEW_ME_DRINKS_KCAL;
    const savedNames = new Set(nmSavedDrinks.map(s => s.name.trim().toLowerCase()));
    return `
        <div class="nm-meal nm-drinks${nmDrinksOpen ? ' open' : ''}">
            <button type="button" class="nm-meal-head nm-drinks-toggle" aria-expanded="${nmDrinksOpen}" onclick="nmToggleDrinks(this)">
                <span class="nm-slot-name">🥤 ${nmEsc(t('nm_slot_drinks'))}</span>
                <span class="nm-head-space"></span>
                <span class="nm-drinks-total${over ? ' over' : ''}"><bdi dir="ltr">${nmFmt(total)} / ~${NEW_ME_DRINKS_KCAL}</bdi> ${nmEsc(t('calories_unit'))}</span>
                <span class="nm-drinks-chev" aria-hidden="true"></span>
            </button>
            <div class="nm-drinks-body">
            <div class="nm-fine">${nmEsc(t('nm_drinks_hint').replace('{kcal}', NEW_ME_DRINKS_KCAL))}</div>
            ${nmSavedDrinks.length ? '' : `<div class="nm-fine nm-saved-empty">${nmEsc(t('nm_drink_saved_empty_hint'))}</div>`}
            ${nmSavedDrinks.length ? `
            <div class="nm-saved-drinks">
                <span class="nm-saved-drinks-title">⭐ ${nmEsc(t('nm_drink_saved_title'))}</span>
                <div class="nm-saved-drinks-chips">
                    ${nmSavedDrinks.map(s => `
                        <span class="nm-saved-chip">
                            <button type="button" class="nm-saved-chip-add" onclick="nmAddSavedDrink('${s.id}', this)">${nmEsc(s.name)} · <bdi dir="ltr">${Number(s.kcal) || 0}</bdi></button>
                            <button type="button" class="nm-saved-chip-x" onclick="nmDeleteSavedDrink('${s.id}')" aria-label="${nmEsc(t('nm_remove'))}">×</button>
                        </span>`).join('')}
                </div>
            </div>` : ''}
            ${drinks.map(r => {
                const name = nmDrinkName(r);
                const isSaved = savedNames.has(name.trim().toLowerCase());
                return `
                <div class="nm-drink-row logged" data-slot="${nmEsc(r.meal_type)}">
                    <span class="nm-drink-name">${nmEsc(name)}</span>
                    <input type="number" class="nm-drink-kcal nm-drink-kcal-logged" inputmode="numeric" min="0" max="1500" value="${Number(r.calories) || 0}" onchange="nmUpdateDrinkKcal('${r.id}', this.value)" aria-label="${nmEsc(t('calories_unit'))}">
                    <button type="button" class="nm-star${isSaved ? ' on' : ''}" onclick="nmToggleSaveDrink('${r.id}')" title="${nmEsc(t('nm_drink_save_fav'))}" aria-label="${nmEsc(t('nm_drink_save_fav'))}">${nmStarSvg(isSaved)}</button>
                    <button type="button" class="nm-x" onclick="nmRemoveDrink('${r.id}', this)" aria-label="${nmEsc(t('nm_remove'))}">✕</button>
                </div>`;
            }).join('')}
            ${['plain', 'plain', 'milk', 'milk'].concat(Array(nmDrinkDraftRows).fill('plain')).map(nmDrinkDraftRowHtml).join('')}
            <button type="button" class="nm-link-btn" onclick="nmAddDrinkRow(this)">${nmEsc(t('nm_drink_more'))}</button>
            </div>
        </div>`;
}

// חישוב קלוריות אוטומטי (AI) - המשתמש/ת רק מקליד/ה שם משקה; המספר מתמלא לבד שנייה אחרי
// שמפסיקים להקליד, ונשאר ניתן לעריכה. אם הוקלד מספר ידנית - לא דורסים אותו
async function nmEstimateDrink(row) {
    const kcalEl = row.querySelector('.nm-drink-kcal');
    const drink = nmDrinkFullName(row);
    if (drink.length < 2 || kcalEl.dataset.manual === '1') return null;
    const saved = nmSavedDrinks.find(s => s.name.trim().toLowerCase() === drink.toLowerCase());
    if (saved) { kcalEl.value = saved.kcal; kcalEl.dataset.ai = '1'; return { kcal: saved.kcal, protein_g: 0, name: saved.name }; }
    const requestId = String(Date.now());
    row.dataset.estimate = requestId;
    kcalEl.placeholder = t('nm_drink_estimating');
    row.classList.add('estimating');
    delete row.dataset.estErr;
    try {
        // עד 15 שניות לבקשה, וניסיון נוסף אחד אם פג תוקף ההתחברות (401) - כדי שחישוב
        // לא "ייתקע" בלי שום תגובה
        const callOnce = async () => {
            const { data: sessionData } = await supabaseClient.auth.getSession();
            const token = sessionData && sessionData.session ? sessionData.session.access_token : null;
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 15000);
            try {
                return await fetch(`${SUPABASE_URL}/functions/v1/new-me-drink-kcal`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({ drink, language: currentLang }),
                    signal: controller.signal,
                });
            } finally { clearTimeout(timer); }
        };
        let res = await callOnce();
        if (res.status === 401) {
            await supabaseClient.auth.refreshSession().catch(() => {});
            res = await callOnce();
        }
        const result = await res.json().catch(() => ({}));
        // 🤖 נגמרו פעולות ה-AI (2026-12-08): החלון עם שתי החבילות (ai-topup.js) - פעם אחת, לא בכל אות שמקלידים
        if (res.status === 402 && result.error === 'limit_reached' && typeof openAiTopupSheet === 'function') openAiTopupSheet('auto');
        if (!res.ok || !result.ok) { row.dataset.estErr = String(res.status) + (result.error ? ' ' + result.error : ''); throw new Error(result.error || res.status); }
        // תשובה ישנה (המשתמש/ת המשיך/ה להקליד) או מספר שהוקלד ידנית בינתיים - מתעלמים
        if (row.dataset.estimate !== requestId || kcalEl.dataset.manual === '1') return null;
        kcalEl.value = result.kcal;
        kcalEl.dataset.ai = '1';
        row.dataset.protein = result.protein_g || 0;
        return result;
    } catch (err) {
        if (!row.dataset.estErr) row.dataset.estErr = err && err.name === 'AbortError' ? 'timeout' : 'network';
        return null;
    } finally {
        row.classList.remove('estimating');
        kcalEl.placeholder = t('calories_unit');
        // החישוב הסתיים אחרי שכבר עזבו את השורה - נשמר אוטומטית
        if (!row.contains(document.activeElement)) setTimeout(() => nmMaybeAutoCommit(row), 0);
    }
}

// טיימר לכל שורה בנפרד - הקלדה בשורה אחת לא מבטלת חישוב של שורה אחרת
function nmDrinkNameTyped(input) {
    const row = input.closest('.nm-drink-row');
    const kcalEl = row.querySelector('.nm-drink-kcal');
    if (kcalEl.dataset.ai === '1') { kcalEl.value = ''; delete kcalEl.dataset.ai; }
    clearTimeout(row._nmTimer);
    row._nmTimer = setTimeout(() => nmEstimateDrink(row), 900);
}

function nmNextDrinkSlot() {
    const used = new Set(nmTrackerToday.filter(nmIsDrinkRow).map(r => r.meal_type));
    let n = 1;
    while (used.has('nm_drink_' + n)) n++;
    return 'nm_drink_' + n;
}

// הוספות רצות בתור אחת אחרי השנייה - כך ש-nm_drink_N לא יחושב פעמיים לאותו מספר
let nmDrinkInsertQueue = Promise.resolve();
function nmInsertDrink(name, kcal, protein) {
    const job = nmDrinkInsertQueue.then(async () => {
        const slot = nmNextDrinkSlot();
        const { error } = await supabaseClient.from('calorie_tracker').insert({
            username: currentUsername, user_id: currentUserId, date: getLocalDateString(), meal_type: slot,
            food_description: '🥤 ' + name, calories: kcal, protein_grams: protein || 0, source: 'new_me',
        });
        if (error) { showAppToast(t('nm_save_error'), 'error'); return false; }
        await nmLoadToday();
        nmRenderView(nmRoot());
        nmAfterTrackerChange();
        // אישור ברור + הדגשה של המשקה שנוסף (הוא עובר לרשימה למעלה והשורה מתרוקנת -
        // דווח שזה נראה כאילו לא נוסף, והוא נוסף פעמיים)
        showAppToast(t('nm_drink_added_toast').replace('{name}', name).replace('{kcal}', kcal));
        const added = document.querySelector(`#new-me-root .nm-drink-row.logged[data-slot="${slot}"]`);
        if (added) added.classList.add('just-added');
        return true;
    });
    nmDrinkInsertQueue = job.catch(() => false);
    return job;
}

async function nmAddDrink(el) {
    const row = el.closest('.nm-drink-row');
    if (row.dataset.committing) return;
    const btn = row.querySelector('.nm-chip');
    const kcalEl = row.querySelector('.nm-drink-kcal');
    if (!row.querySelector('.nm-drink-input').value.trim()) { showAppToast(t('nm_drink_missing'), 'error'); return; }
    row.dataset.committing = '1';
    if (btn) { btn.disabled = true; btn.textContent = '⏳'; }
    clearTimeout(row._nmTimer);
    // אם הקלוריות עוד לא חושבו - מחשבים עכשיו, לפני ההוספה
    if (kcalEl.value === '') await nmEstimateDrink(row);
    const kcal = parseInt(kcalEl.value, 10);
    if (!(kcal >= 0)) {
        delete row.dataset.committing;
        if (btn) { btn.disabled = false; btn.textContent = t('nm_drink_add'); }
        showAppToast(t('nm_drink_est_failed') + (row.dataset.estErr ? ` (${row.dataset.estErr})` : ''), 'error');
        kcalEl.focus();
        return;
    }
    const name = nmDrinkFullName(row);
    const protein = parseFloat(row.dataset.protein) || 0;
    const values = Array.from(row.querySelectorAll('input')).map(input => input.value);
    // מרוקנים את השורה לפני הרינדור הבא, כדי שלא תישמר כטיוטה
    row.querySelectorAll('input').forEach(input => { input.value = ''; });
    const ok = await nmInsertDrink(name, kcal, protein);
    if (!ok) {
        // השמירה נכשלה - מחזירים את מה שהוקלד
        if (row.isConnected) row.querySelectorAll('input').forEach((input, i) => { input.value = values[i]; });
        delete row.dataset.committing;
        if (btn) { btn.disabled = false; btn.textContent = t('nm_drink_add'); }
        return;
    }
    if (nmDrinkDraftRows > 0 && row.dataset.kind === 'plain') nmDrinkDraftRows--;
}

async function nmAddSavedDrink(id, btn) {
    const s = nmSavedDrinks.find(x => x.id === id);
    if (!s) return;
    if (btn) btn.disabled = true;
    await nmInsertDrink(s.name, Number(s.kcal) || 0, 0);
}

async function nmUpdateDrinkKcal(id, value) {
    const kcal = Math.max(0, Math.min(1500, parseInt(value, 10) || 0));
    await supabaseClient.from('calorie_tracker').update({ calories: kcal }).eq('id', id).eq('user_id', currentUserId);
    await nmLoadToday();
    nmRenderView(nmRoot());
    nmAfterTrackerChange();
}

// ☆/★ על משקה שנרשם - שמירה/הסרה מהמשקאות הקבועים (לפי השם)
async function nmToggleSaveDrink(trackerId) {
    const r = nmTrackerToday.find(x => x.id === trackerId);
    if (!r) return;
    const name = nmDrinkName(r).trim();
    const existing = nmSavedDrinks.find(s => s.name.trim().toLowerCase() === name.toLowerCase());
    if (existing) {
        await supabaseClient.from('new_me_saved_drinks').delete().eq('id', existing.id).eq('user_id', currentUserId);
    } else {
        await supabaseClient.from('new_me_saved_drinks').insert({ user_id: currentUserId, name, kcal: Number(r.calories) || 0 });
        showAppToast(t('nm_drink_saved_toast'));
    }
    await nmLoadToday();
    nmRenderView(nmRoot());
}

async function nmDeleteSavedDrink(id) {
    await supabaseClient.from('new_me_saved_drinks').delete().eq('id', id).eq('user_id', currentUserId);
    await nmLoadToday();
    nmRenderView(nmRoot());
}

async function nmRemoveDrink(id, btn) {
    if (btn) btn.disabled = true;
    await supabaseClient.from('calorie_tracker').delete().eq('id', id).eq('user_id', currentUserId);
    await nmLoadToday();
    nmRenderView(nmRoot());
    nmAfterTrackerChange();
}
// מה שנוסף היום מחוץ לתוכנית (מעקב הארוחות / הוספה מהירה) - כבר נספר בטבעת
function nmExtrasHtml() {
    const planTypes = {};
    Object.values(nmTodayCheckins).forEach(r => { planTypes[NEW_ME_TRACKER_SLOT[r.slot]] = r; });
    const rows = nmTrackerToday.filter(r => !nmIsDrinkRow(r) && (r.source !== 'new_me' || nmIsExtraRow(r))).map(r => {
        if (nmIsExtraRow(r)) return { desc: r.food_description, kcal: Number(r.calories) || 0, id: r.id };
        const merged = planTypes[r.meal_type];
        const kcal = (Number(r.calories) || 0) - (merged && merged.mirror_mode === 'merged' ? (merged.kcal || 0) : 0);
        const desc = merged && merged.mirror_text ? String(r.food_description || '').split(` + ${merged.mirror_text}`).join('') : r.food_description;
        return { desc, kcal };
    }).filter(x => x.kcal > 0 || (x.desc && x.desc.trim()));
    const addBtn = `<button type="button" class="nm-add-food" onclick="nmOpenAddFood()">➕ ${nmEsc(t('nm_add_food'))}</button>`;
    if (!rows.length) return `<div class="nm-extras">${addBtn}</div>`;
    return `
        <div class="nm-extras">
            <div class="nm-slot-name">➕ ${nmEsc(t('nm_extras_title'))}</div>
            ${rows.map(x => `<div class="nm-extra-row"><span>${nmEsc(x.desc || '')}</span><span class="nm-option-meta"><bdi dir="ltr">${x.kcal}</bdi> ${nmEsc(t('calories_unit'))}${x.id ? `<button type="button" class="nm-extra-x" onclick="nmRemoveExtra('${nmEsc(x.id)}')" aria-label="${nmEsc(t('daily_board_delete_item_btn'))}" title="${nmEsc(t('daily_board_delete_item_btn'))}">✕</button>` : ''}</span></div>`).join('')}
            <div class="nm-fine">${nmEsc(t('nm_extras_hint'))}</div>
            ${addBtn}
        </div>`;
}
// ➕ אוכל שלא בתפריט (לפי בקשה מפורשת: "תעשה אפשרות שאנשים יוסיפו לבד מה הם רוצים לאכול... והחישוב גם יעשה עם הAI"):
// כותבים מה אכלו, ה-AI מחשב קלוריות וחלבון, ונכנס להיום - שורה משלו ב-calorie_tracker (meal_type=nm_extra_*), כמו המשקאות
function nmIsExtraRow(r) { return String(r.meal_type || '').startsWith('nm_extra'); }
function nmOpenAddFood() {
    let text = '', res = null, busy = false;
    const ov = nmOpenSheet('', 'nm-addfood-sheet');
    const sheet = ov.querySelector('.nm-sheet');
    const render = () => {
        if (typeof naiStopMic === 'function') naiStopMic();
        sheet.innerHTML = `
            <span class="nm-sheet-grip" aria-hidden="true"></span>
            <h4>➕ ${nmEsc(t('nm_add_food'))}</h4>
            <div class="nai-box"><textarea id="nm-addfood-input" class="nm-ai-input nai-input" rows="3" maxlength="300" placeholder="${nmEsc(t('nm_add_food_ph'))}" aria-label="${nmEsc(t('nm_add_food'))}">${nmEsc(text)}</textarea>${typeof naiMicHtml === 'function' ? naiMicHtml('nm-addfood-input') : ''}</div>
            <button type="button" class="nm-btn-primary" data-estimate ${busy ? 'disabled' : ''}>${nmEsc(t(busy ? 'nm_swap_ai_busy' : 'nm_swap_ai_go'))}</button>
            ${res ? `<div class="nm-swap-pick nm-ai-result">
                <span class="nm-option-name">${SPARK_ICON} ${nmEsc(res.name)}</span>
                <span class="nm-option-meta">${nmMeta({ kcal: res.kcal, protein: Math.round(res.protein) })}${res.rough ? ` · ${nmEsc(t('nm_swap_ai_rough'))}` : ''}</span>
                <button type="button" class="nm-btn-primary" data-add>${nmEsc(t('nm_add_food_add'))}</button>
            </div>` : ''}
            <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_back'))}</button>`;
        const ta = sheet.querySelector('.nm-ai-input');
        ta.addEventListener('input', () => { text = ta.value; });
        sheet.querySelector('[data-estimate]').addEventListener('click', async () => {
            if (text.trim().length < 2) { showAppToast(t('quick_add_missing_text'), 'error'); return; }
            busy = true; res = null; render();
            res = await nmEstimateMeal(text.trim(), 0);
            busy = false;
            if (ov.isConnected) render();
        });
        const add = sheet.querySelector('[data-add]');
        if (add) add.addEventListener('click', async () => {
            add.disabled = true;
            if (await nmAddExtraFood(res)) { ov.remove(); showAppToast(t('nm_add_food_done')); } else add.disabled = false;
        });
    };
    render();
}
async function nmAddExtraFood(r) {
    if (!r || !(r.kcal > 0) || !supabaseClient || !currentUserId) return false;
    const { error } = await supabaseClient.from('calorie_tracker').insert({
        username: currentUsername, user_id: currentUserId, date: getLocalDateString(), meal_type: `nm_extra_${Date.now()}`,
        food_description: `${String(r.name || '').slice(0, 120)}`, calories: Math.round(r.kcal), protein_grams: Math.round((Number(r.protein) || 0) * 10) / 10, source: 'new_me',
    });
    if (error) { showAppToast(t('nm_save_error'), 'error'); return false; }
    await nmLoadToday();
    nmRenderView(nmRoot());
    nmAfterTrackerChange();
    return true;
}
async function nmRemoveExtra(id) {
    if (!id || !supabaseClient) return;
    const { error } = await supabaseClient.from('calorie_tracker').delete().eq('id', id).eq('user_id', currentUserId).like('meal_type', 'nm_extra%');
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    await nmLoadToday();
    nmRenderView(nmRoot());
    nmAfterTrackerChange();
}

// ---------- New Me (💎) במסך הבית: האריח במגירת "היום שלי" ----------
// למי שרכש/ה - הארוחה הבאה של היום; למי שלא - נעול, "גרסה חדשה של עצמי" (לפי בחירה מפורשת: New Me
// גם במסך הבית, נעול למי שלא קנה). הנתונים של היום נטענים פעם אחת ביום גם בלי לפתוח את New Me,
// כדי שהארוחות יופיעו בציר הזמן של "היום שלי"
let nmHomeDataDay = null;
async function nmEnsureHomeData() {
    if (!hasNewMe || !supabaseClient || !currentUserId) return false;
    const today = getLocalDateString();
    if (nmHomeDataDay === today && nmProfileLoaded) return true;
    nmHomeDataDay = today;
    if (!nmProfileLoaded) {
        const { data } = await supabaseClient.from('new_me_profile').select('*').eq('user_id', currentUserId).maybeSingle();
        nmProfile = data || null;
        nmProfileLoaded = true;
    }
    if (!nmProfile) return false;
    await nmLoadToday();
    return true;
}
// הארוחות של היום לציר הזמן: { time, text, done, toggle(checked) } - רק כשהנתונים כבר טעונים
// 🍽️ מה בדיוק אוכלים בארוחה של היום (לפי בקשה מפורשת, 2026-10-18: "שלוחצים על הארוחה… או שעושים HOVER מעל אז שירשום
// בדיוק מה אפשר לאכול"): ב"היום שלי" ובשגרה - מעבר עכבר מראה את כל הטקסט, ונגיעה פותחת חלון קטן עם ✓ והחלפה
function nmMealFullText(slot) {
    if (slot === 'side') return nmSideInfo().text;
    if (nmIsFree(slot)) return `🍕 ${t('nm_free_meal')}`;
    return nmItemFull(nmItemInfo(nmTodayKey(slot)));
}
function nmOpenMealDetails(slot, onDone) {
    if (!hasNewMe || !nmProfile) return;
    const side = slot === 'side';
    const free = !side && nmIsFree(slot);
    const info = side ? nmSideInfo() : nmItemInfo(nmTodayKey(slot));
    const done = side ? !!nmSideRow() : !!nmTodayCheckins[slot];
    const time = side ? nmSideTime() : nmSlotReminderTime(slot);
    const refresh = () => { nmRenderHomeTile(); if (typeof loadTodayTasks === 'function') loadTodayTasks(); if (onDone) onDone(); };
    const ov = nmOpenSheet(`
        <h4 class="nm-meal-det-head"><span>${nmEsc(side ? t('nm_side_title') : nmSlotName(slot))}</span><bdi class="nm-meal-det-time" dir="ltr">${nmEsc(nmNoTimesSaved() ? '' : (time || ''))}</bdi></h4>
        <p class="nm-meal-det-text">${nmEsc(nmMealFullText(slot))}</p>
        ${free ? '' : `<p class="nm-option-meta">${nmMeta(info)}</p>`}
        ${done ? `<p class="nm-meal-det-done">✓ ${nmEsc(t('nm_hud_ate'))}${!side && nmTodayCheckins[slot] && nmTodayCheckins[slot].partial_kcal ? ` · ${nmTpl('nm_partial_eaten', { n: nmFmt(nmTodayCheckins[slot].kcal) })}` : ''}</p>${side ? '' : `<button type="button" class="nm-btn-ghost" data-partial>🍽️ ${nmEsc(t('nm_partial_btn'))}</button>`}` : `<button type="button" class="nm-btn-primary" data-eat>${nmEsc(t('nm_hall_ate'))}</button>`}
        <div class="nm-celebrate-actions">
            <button type="button" class="nm-btn-ghost" data-swap>🔄 ${nmEsc(t('nm_swap'))}</button>
            <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_back'))}</button>
        </div>`, 'nm-meal-det-sheet');
    const eat = ov.querySelector('[data-eat]');
    if (eat) eat.addEventListener('click', async () => {
        eat.disabled = true;
        if (side) await nmToggleSide(); else await nmToggleCheck(slot);
        ov.remove();
        refresh();
    });
    ov.querySelector('[data-swap]').addEventListener('click', () => { ov.remove(); nmOpenMealFromOutside(slot, refresh); });
    const partial = ov.querySelector('[data-partial]');
    if (partial) partial.addEventListener('click', () => { ov.remove(); nmOpenPartial(slot, refresh); });
}
// הקלוריות של ארוחה היום כמו בתפריט: מה שנרשם בה, או האפשרות + התיקון של היום (nmSlotExtra)
function nmSlotShownKcal(slot) {
    if (slot === 'side') return nmSideKcal();
    if (nmIsFree(slot)) return nmFreeKcal();
    const ck = nmTodayCheckins[slot];
    if (ck) return Number(ck.kcal) || 0;
    const it = nmItemInfo(nmTodayKey(slot));
    return Math.max(0, Math.round((it ? it.kcal : 0) + nmSlotExtra(slot)));
}
// 💎 מ"השגרה שלי": פריט אוכל ← ארוחה ב-Nourish+ (בקשה מפורשת 2026-12-01, סעיף 18 - הבחירה שלה "כן, ככה"): השעה של הארוחה
// = השעה שבשגרה (והסדר של הארוחות לפי השעות, כמו בשעות האוכל), הפריט מוסתר בשביל הארוחה (hidden_by_new_me) והסנכרון
// דולק - בשגרה וב"היום שלי" מופיעה הארוחה של Nourish+ עם הקלוריות שלה
async function nmLinkRoutineItem(item, slot) {
    if (!hasNewMe || !item || !NEW_ME_SLOTS.includes(slot) || !(await nmEnsureHomeData()) || !nmProfile) return false;
    const time = String(item.time || '').slice(0, 5);
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(time) && !nmNoTimesSaved()) {
        await nmSyncReminders({ times: { [slot]: time } });
        const all = nmAllSlots(nmThreeMode());
        const times = Object.fromEntries(all.map(s => [s, nmSlotReminderTime(s)]));
        const upd = { meal_order: all.slice().sort((a, b) => times[a].localeCompare(times[b]) || all.indexOf(a) - all.indexOf(b)).join(','), updated_at: new Date().toISOString() };
        if (!nmRoutineSyncOn()) upd.routine_sync = true;
        const { error } = await supabaseClient.from('new_me_profile').update(upd).eq('user_id', currentUserId);
        if (!error) Object.assign(nmProfile, upd);
    } else if (!nmRoutineSyncOn()) {
        const { error } = await supabaseClient.from('new_me_profile').update({ routine_sync: true, updated_at: new Date().toISOString() }).eq('user_id', currentUserId);
        if (!error) nmProfile.routine_sync = true;
    }
    const { error } = await supabaseClient.from('routine_items').update({ hidden_by_new_me: true }).eq('id', item.id).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return false; }
    nmRenderHomeTile();
    return true;
}
function myDayNewMeItems(evenWithoutSync) {
    if (!hasNewMe || !nmProfile || nmHomeDataDay !== getLocalDateString() || (!evenWithoutSync && !nmRoutineSyncOn())) return [];
    const items = nmActiveOrder().map(slot => {
        const free = nmIsFree(slot);
        const text = free ? `🍕 ${t('nm_free_meal')}` : `${nmSlotName(slot)} · ${nmItemShort(nmItemInfo(nmTodayKey(slot)))}`;
        return {
            slot, time: nmSlotReminderTime(slot), text, kcal: free && !nmFreeOwnKcal() ? 0 : nmSlotShownKcal(slot), full: nmMealFullText(slot), done: !!nmTodayCheckins[slot],
            toggle: async checked => { if (!!nmTodayCheckins[slot] !== checked) await nmToggleCheck(slot); nmRenderHomeTile(); if (typeof loadTodayTasks === 'function') loadTodayTasks(); },
        };
    });
    // 🕐 הארוחה הקטנה הנוספת - בשעה שלה
    if (nmSideOn()) items.push({
        slot: 'side', time: nmSideTime(), text: `${t('nm_side_title')} · ${nmSideInfo().name}`, kcal: nmSideKcal(), full: nmMealFullText('side'), done: !!nmSideRow(),
        toggle: async checked => { if (!!nmSideRow() !== checked) await nmToggleSide(); nmRenderHomeTile(); if (typeof loadTodayTasks === 'function') loadTodayTasks(); },
    });
    return items;
}
// 💎 במסך הבית - כפתור קטן ליד הפוקוס, רק למי שרכש/ה (לפי בקשה מפורשת: "מי שלא קנה - שלא יהיה על המסך, רק
// בהמבורגר"; ו-2026-10-11: "שיהיה ליד מצב הפוקוס... אני רוצה נקי"). הארוחה הבאה - בתווית (ובציר של "היום שלי")
// 💎 בקשתה 2026-12-19: "שהיהלום יחזור להיות במקום שהיה, פשוט ונוצץ יותר" - חזר לפינת מסך הבית, עם ניצוצות קטנים
// מסביב (בבהיר ובכהה). לא להחזיר אותו ללשונית "תזונה" ב"היום שלי". ובתפריט: אחרי הקנייה הכפתור עולה לראש, מתחת לחיפוש (nmPlaceMenuPill)
function nmRenderHomeTile() {
    nmPlaceMenuPill();
    const btn = document.getElementById('btn-newme-shortcut');
    if (!btn) return;
    btn.classList.toggle('hidden', !hasNewMe);
    if (!hasNewMe) return;
    const next = myDayNewMeItems(true).find(m => !m.done);
    const label = next ? `${t('nm_shortcut_title')} · ${nmNoTimesSaved() ? '' : next.time + ' '}${next.text}` : t('nm_shortcut_title');
    btn.setAttribute('aria-label', label);
    btn.title = label;
}
function nmPlaceMenuPill() {
    const pill = document.querySelector('.hamburger-newme-item');
    const slot = document.getElementById(hasNewMe ? 'hamburger-nm-top-slot' : 'hamburger-nm-bottom-slot');
    if (pill && slot && pill.parentElement !== slot) slot.appendChild(pill);
}
function openNewMeFromHome() {
    if (hasNewMe) openNewMeMenuToday();
    else openNewMe();
}
// ---------- 🪶 היומן בתפריט הראשי ----------
// לפי בקשה מפורשת: "שבNEW ME תהיה אפשרות להוסיף אך ורק את היומן לתפריט הראשי בבחירת המשתמש" - "ברגע שהוא נפתח כמובן":
// המתג מופיע רק כשהיומן כבר פתוח בחדר (ביומן עצמו ובהגדרות של New Me). נשמר בחשבון (new_me_room.diary_in_menu) ובמכשיר -
// שהפריט יופיע בתפריט מיד, עוד לפני שהחדר נטען
function nmDiaryMenuKey() { return `weekwise_diary_in_menu_${currentUserId}`; }
function nmDiaryInMenu() {
    if (typeof roomState !== 'undefined' && roomState && roomState.diary_in_menu != null) return !!roomState.diary_in_menu;
    try { return localStorage.getItem(nmDiaryMenuKey()) === '1'; } catch { return false; }
}
function updateDiaryMenuItem() {
    const item = document.getElementById('hamburger-diary-item');
    if (item) item.classList.toggle('hidden', !(hasNewMe && nmDiaryInMenu()));
}
async function nmSetDiaryInMenu(on) {
    try { if (on) localStorage.setItem(nmDiaryMenuKey(), '1'); else localStorage.removeItem(nmDiaryMenuKey()); } catch {}
    updateDiaryMenuItem();
    showAppToast(t(on ? 'nm_diary_menu_added' : 'nm_diary_menu_removed'));
    if (typeof roomSave === 'function') await roomSave({ diary_in_menu: !!on });
    updateDiaryMenuItem();
}
function nmDiaryMenuRowHtml() {
    if (typeof roomIsUnlocked !== 'function' || !roomIsUnlocked('music')) return '';
    return `<label class="nm-switch-row nm-diary-menu-row"><span>🪶 ${nmEsc(t('nm_diary_in_menu'))}</span><input type="checkbox" class="nm-switch" ${nmDiaryInMenu() ? 'checked' : ''} onchange="nmSetDiaryInMenu(this.checked)"></label>`;
}
function openDiaryFromMenu() {
    if (!hasNewMe) { openNewMe(); return; }
    if (typeof srpOpenDiary === 'function') srpOpenDiary();
}
function updateNewMeShortcut() {
    nmRenderHomeTile();
    updateDiaryMenuItem();
    // הבחירה מהחשבון (גם ממכשיר אחר) - נטען פעם אחת ברקע
    if (hasNewMe && typeof roomLoad === 'function' && typeof roomLoaded !== 'undefined' && !roomLoaded) roomLoad().then(updateDiaryMenuItem);
    // פעם בשבוע: משאלה אקראית מצנצנת המשאלות, בעדינות (ר' roomWishPopupSoon ב-secret-places.js)
    if (hasNewMe && typeof roomWishPopupSoon === 'function') roomWishPopupSoon();
    if (hasNewMe) nmEnsureHomeData().then(ok => { if (ok) { nmRenderHomeTile(); if (typeof loadTodayTasks === 'function') loadTodayTasks(); } });
    // מי שעוד לא רכש/ה: מנעול קטן על New Me בתפריט (לחיצה פותחת את עמוד ההסבר והרכישה)
    document.querySelectorAll('.hamburger-newme-item').forEach(b => b.classList.toggle('locked', !hasNewMe));
    // לחיצה על תזכורת ארוחה (?open=newme) - נפתח ברגע שמצב הרכישה נטען
    if (nmPendingDeepLink && hasNewMe) { nmPendingDeepLink = false; openNewMe(); }
    // האתגרים הפעילים מופיעים בהצצה להיום גם בלי לפתוח את New Me
    if (hasNewMe && typeof nmChallengesLoaded !== 'undefined' && !nmChallengesLoaded && typeof nmLoadChallenges === 'function') nmLoadChallenges().then(() => { if (nmChActive().length && typeof loadTodayTasks === 'function') loadTodayTasks(); });
}

// התפריט של היום נמצא עכשיו ישירות במסך הראשי של New Me
function openNewMeMenuToday() {
    openNewMe('home');
}
// ארוחה אחרת ישר מ"השגרה שלי" - בחלון רגיל של החלפה, בלי להיכנס למשחק (לפי בקשה מפורשת, 2026-10-16: "בשגרה שלי
// ה-New Me שיהיה אפשר לבחור ארוחה אחרת - מסך רגיל, לא משחק התקדמות"). הארוחה הקטנה הנוספת - בחירה מבין האפשרויות שלה.
// onDone - כשהחלון נסגר (השגרה מתרעננת)
// 🕐 השעה של הארוחה, בראש החלון שנפתח מ"השגרה שלי" (לפי בקשה מפורשת, 2026-10-18). אותה שעה כמו בשעות האוכל ובתזכורות
// של New Me - נשמרת שם (ארוחה רגילה: new_me_reminders דרך nmSyncReminders; הארוחה הקטנה: side_time בפרופיל)
// הבורר המעוצב של האפליקציה (nmTimeBtnHtml - אותו בורר כמו בשעות האוכל ובתזכורות), לא בורר השעה של הדפדפן -
// לפי בקשה מפורשת (2026-10-18): "שיהיה אותו עיצוב בהכל". שעה ואז דקות = שמירה אחת
const nmMealTimeTimers = {};
function nmMealTimeRowHtml(slot) {
    if (nmNoTimesSaved()) return '';
    const time = slot === 'side' ? nmSideTime() : nmSlotReminderTime(slot);
    return `<div class="nm-meal-time-row"><span>🕐 ${nmEsc(t('nm_swap_time'))}</span>${nmTimeBtnHtml('meal-' + slot, time || '12:00', t('nm_swap_time'), v => nmQueueMealTime(slot, v))}</div>`;
}
function nmQueueMealTime(slot, value) {
    clearTimeout(nmMealTimeTimers[slot]);
    nmMealTimeTimers[slot] = setTimeout(async () => {
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value || '')) return;
        if (slot === 'side') await nmSetSide({ side_time: value });
        else await nmSyncReminders({ times: { [slot]: value } });
        showAppToast(t('nm_times_saved'));
        if (typeof nmAfterTrackerChange === 'function') nmAfterTrackerChange();
    }, 650);
}
function nmBindMealTimeRow() {}
function nmOpenMealFromOutside(slot, onDone) {
    if (!hasNewMe || !nmProfile) return;
    let ov;
    if (slot === 'side') {
        const cur = nmSideInfo();
        ov = nmOpenSheet(`
            <h4>🕐 ${nmEsc(t('nm_side_title'))}</h4>
            ${nmMealTimeRowHtml('side')}
            ${Object.keys(NEW_ME_SIDE_OPTIONS).map(id => {
                const it = nmSideInfo(id);
                return `<button type="button" class="nm-option${id === cur.id ? ' selected' : ''}" data-side-pick="${id}" aria-pressed="${id === cur.id}">
                    <span class="nm-option-top"><span class="nm-option-name">${nmEsc(it.name)}</span></span>
                    <span class="nm-option-text">${nmEsc(it.text)}</span>
                    <span class="nm-option-meta">${nmMeta(it)}</span>
                </button>`;
            }).join('')}
            <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_back'))}</button>`, 'nm-swap-sheet');
        nmBindMealTimeRow(ov.querySelector('.nm-sheet'), 'side');
        ov.querySelectorAll('[data-side-pick]').forEach(b => b.addEventListener('click', async () => {
            ov.remove();
            if (b.dataset.sidePick !== cur.id) { await nmSetSide({ side_choice: b.dataset.sidePick }); showAppToast(t('nm_swap_done_permanent')); }
            if (onDone) onDone();
        }));
    } else {
        nmOpenSwap(slot, null, { timeRow: true });
        const sw = document.querySelectorAll('.nm-swap-sheet');
        ov = sw.length ? sw[sw.length - 1].closest('.nm-sheet-overlay') : null;
    }
    if (!onDone || !ov) return;
    // החלון נסגר (בחירה, "חזרה" או נגיעה בחוץ) - מרעננים
    const wrap = ov.parentNode;
    const mo = new MutationObserver(() => { if (!document.querySelector('.nm-sheet-overlay')) { mo.disconnect(); setTimeout(onDone, 400); } });
    mo.observe(wrap, { childList: true });
}

// ---------- המסע שלי ----------
function nmRenderJourney(body) {
    const day = nmJourneyDay();
    const st = nmStreaks();
    const sw = nmSoftWeek();
    const ms = nmMilestoneWindow(day);
    const nodes = ms.map((n, i) => {
        const reached = day >= n;
        const prevN = i === 0 ? 0 : ms[i - 1];
        const seg = reached ? 100 : day <= prevN ? 0 : Math.round(((day - prevN) / (n - prevN)) * 100);
        return `
            <div class="nm-ms${reached ? ' reached' : ''}${!reached && (i === 0 || day >= ms[i - 1]) ? ' next' : ''}">
                ${i > 0 ? `<span class="nm-ms-line" aria-hidden="true"><span style="width:${seg}%"></span></span>` : ''}
                <span class="nm-ms-dot" aria-hidden="true">${NEW_ME_MILESTONE_ICONS[n] || '👑'}</span>
                <span class="nm-ms-name">${nmEsc(nmMilestoneName(n))}</span>
                <span class="nm-ms-sub">${reached ? '✓' : nmEsc(n - day === 1 ? t('nm_tomorrow') : t('nm_days_left').replace('{n}', nmFmt(n - day)))}</span>
            </div>`;
    }).join('');
    body.innerHTML = `
        <div class="nm-journey-hero">
            ${nmDayHtml(day, 'nm-journey-day')}
        </div>
        <div class="nm-milestones">${nodes}</div>
        <div class="nm-stat-grid">
            <div class="nm-stat-box nm-ss-box">${nmPlantSvg(sw.n)}<b class="nm-num"><bdi dir="ltr">${nmFmt(sw.n)}/7</bdi></b><span>${nmEsc(t('nm_ss_label'))}</span></div>
            <div class="nm-stat-box"><span aria-hidden="true">⭐</span><b class="nm-num">${nmFmt(st.best)}</b><span>${nmEsc(t('nm_stat_best'))}</span></div>
            <div class="nm-stat-box"><span aria-hidden="true">${CHECK_ICON_SVG}</span><b class="nm-num">${nmFmt(st.good)}</b><span>${nmEsc(t('nm_stat_good'))}</span></div>
        </div>
        ${nmSoftWeekRowHtml(sw)}
        <p class="nm-fine nm-rule">${nmEsc(t('nm_good_day_rule2'))}</p>
        ${nmWeightCardHtml()}`;
}

// המשקל מקופל בתוך "המסע שלי" (2026-10-16, לפי בקשה מפורשת) - נשאר פתוח אחרי שמוסיפים שקילה
let nmWeightOpen = false;
function nmWeightCardHtml() {
    const profileStart = Number(nmProfile.start_weight) || null;
    const start = nmStartWeight();
    const goal = Number(nmProfile.goal_weight) || null;
    const latest = nmLatestWeight();
    const lost = nmKgLost();
    const since = nmStartDay();
    const series = (profileStart ? [{ weight_date: since, weight_value: profileStart }] : []).concat(nmWeights.filter(w => w.weight_date >= since));
    const pct = start && goal && latest && start !== goal ? Math.max(0, Math.min(100, Math.round(((start - latest) / (start - goal)) * 100))) : null;
    const kg = v => v ? `<bdi dir="ltr">${nmFmtNum(v, 1)}</bdi>` : '—';
    const recent = nmWeights.slice(-7).reverse();
    return `
        <details class="nm-weight"${nmWeightOpen ? ' open' : ''} ontoggle="nmWeightOpen = this.open">
            <summary class="nm-weight-head"><h4>⚖️ ${nmEsc(t('nm_weight_title'))}</h4><span class="nm-fine">${latest ? kg(latest) : goal ? nmEsc(t('nm_goal_weight_line').replace('{w}', nmFmtNum(goal, 1))) : ''}</span></summary>
            ${goal && latest ? `<span class="nm-fine">${nmEsc(t('nm_goal_weight_line').replace('{w}', nmFmtNum(goal, 1)))}</span>` : ''}
            <div class="nm-weight-trio">
                <div><span>${nmEsc(t('nm_weight_start'))}</span><b>${kg(start)}</b></div>
                <div class="now"><span>${nmEsc(t('nm_weight_now'))}</span><b>${kg(latest)}</b></div>
                <div><span>${nmEsc(t('nm_weight_goal'))}</span><b>${kg(goal)}</b></div>
            </div>
            ${lost > 0 ? `<div class="nm-weight-lost">🎉 ${nmEsc(t('nm_kg_lost').replace('{n}', nmFmtNum(lost, 1)))}</div>` : ''}
            ${pct != null ? `<div class="nm-goal-progress"><span class="nm-progress"><span style="width:${Math.max(3, pct)}%"></span></span><span class="nm-fine">${nmEsc(t('nm_goal_pct').replace('{p}', pct))}</span></div>` : ''}
            ${nmWeightChart(series)}
            ${typeof naiWeightBtnHtml === 'function' ? naiWeightBtnHtml() : ''}
            <div class="nm-weight-add">
                <input type="number" id="nm-weight-input" inputmode="decimal" step="0.1" min="20" max="400" placeholder="${nmEsc(t('nm_weight_placeholder'))}">
                <button type="button" class="nm-btn-primary nm-btn-small" onclick="nmAddWeight(this)">${nmEsc(t('nm_add_weight'))}</button>
            </div>
            ${recent.length ? `<ul class="nm-weight-list">${recent.map(w => `<li><span>${nmEsc(nmShortDate(w.weight_date))}</span><span class="nm-num"><bdi dir="ltr">${nmEsc(nmFmtNum(Number(w.weight_value), 1))}</bdi></span></li>`).join('')}</ul>` : `<p class="nm-empty">${nmEsc(t('nm_weight_empty'))}</p>`}
        </details>`;
}

function nmWeightChart(list) {
    const pts = list.map(w => Number(w.weight_value)).filter(v => v > 0);
    if (pts.length < 2) return '';
    const W = 300, H = 110, pad = 10;
    const goal = nmProfile && nmProfile.goal_weight ? Number(nmProfile.goal_weight) : null;
    const all = goal ? pts.concat(goal) : pts;
    const min = Math.min(...all) - 0.5, max = Math.max(...all) + 0.5;
    const x = i => pad + (i * (W - 2 * pad)) / (pts.length - 1);
    const yv = v => H - pad - ((v - min) / (max - min)) * (H - 2 * pad);
    const line = pts.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${yv(v).toFixed(1)}`).join(' ');
    const area = `${line} L${x(pts.length - 1).toFixed(1)},${H - pad} L${x(0).toFixed(1)},${H - pad} Z`;
    return `<svg class="nm-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
        ${[0.25, 0.5, 0.75].map(f => `<line x1="${pad}" x2="${W - pad}" y1="${(pad + f * (H - 2 * pad)).toFixed(1)}" y2="${(pad + f * (H - 2 * pad)).toFixed(1)}" class="nm-chart-grid"/>`).join('')}
        ${goal ? `<line x1="${pad}" x2="${W - pad}" y1="${yv(goal).toFixed(1)}" y2="${yv(goal).toFixed(1)}" class="nm-chart-goal"/>` : ''}
        <path d="${area}" class="nm-chart-area"/>
        <path d="${line}" class="nm-chart-line"/>
        <circle cx="${x(pts.length - 1).toFixed(1)}" cy="${yv(pts[pts.length - 1]).toFixed(1)}" r="4" class="nm-chart-dot"/>
    </svg>`;
}

async function nmAddWeight(btn) {
    const input = document.getElementById('nm-weight-input');
    const w = parseFloat(input && input.value);
    if (!(w >= 20 && w <= 400)) { showAppToast(t('nm_q_weight_missing'), 'error'); return; }
    btn.disabled = true;
    await insertWeightRecord(w, getLocalDateString(), null);
    if (typeof loadWeightHistory === 'function') loadWeightHistory();
    showAppToast(t('nm_weight_saved'));
    await nmLoadJourney();
    nmRenderView(nmRoot());
    nmAwardBadges();
}

// ---------- הישגים ----------
function nmRenderBadges(body) {
    const earned = NEW_ME_BADGES.filter(b => nmBadges[b.key]).length;
    // שורת זהב בראש ההישגים אחרי כל 22 האתגרים: המדליה ש-Sky עונד (בחירה 8, 2026-12-18)
    const gold = typeof nmgGoldReached === 'function' && nmgGoldReached() && typeof NMG_MEDAL_SVG === 'string';
    body.innerHTML = `
        ${gold ? `<div class="nm-badges-gold"><span class="nm-badges-gold-ic" aria-hidden="true">${NMG_MEDAL_SVG}</span><span class="nm-badges-gold-text"><b>${nmEsc(t('nm_gift_medal_title'))}</b><small>${nmEsc(t('nm_badges_gold_line').replace('{n}', nmFmt(NEW_ME_CHALLENGES.length)))}</small></span></div>` : ''}
        <div class="nm-badges-head"><b class="nm-num"><bdi dir="ltr">${earned}/${NEW_ME_BADGES.length}</bdi></b> <span>${nmEsc(t('nm_badges_earned'))}</span></div>
        <div class="nm-badges-grid">${NEW_ME_BADGES.map(b => {
            const at = nmBadges[b.key];
            return `
            <button type="button" class="nm-badge${at ? ' earned' : ''}" onclick="nmShowBadge('${b.key}')">
                <span class="nm-medal" aria-hidden="true"><span>${b.icon}</span>${at ? '' : '<i class="nm-medal-lock">🔒</i>'}</span>
                <span class="nm-badge-title">${nmEsc(nmBadgeTitle(b))}</span>
                <span class="nm-badge-sub">${at ? nmEsc(nmShortDate(at.slice(0, 10))) : '&nbsp;'}</span>
            </button>`;
        }).join('')}</div>
        ${typeof nmChBadgesSectionHtml === 'function' ? nmChBadgesSectionHtml() : ''}`;
}
function nmShowBadge(key) {
    const b = NEW_ME_BADGES.find(x => x.key === key);
    if (!b) return;
    const at = nmBadges[key];
    const ov = nmOpenSheet(`
        <div class="nm-medal big${at ? '' : ' locked'}" aria-hidden="true"><span>${b.icon}</span></div>
        <h3 class="nm-celebrate-title">${nmEsc(nmBadgeTitle(b))}</h3>
        <p class="nm-celebrate-desc">${nmEsc(nmBadgeDesc(b))}</p>
        <p class="nm-fine">${nmEsc(at ? t('nm_badge_earned_on').replace('{date}', nmLongDate(at.slice(0, 10))) : t('nm_badge_locked'))}</p>
        <div class="nm-celebrate-actions">
            ${at ? `<button type="button" class="nm-btn-ghost" data-share>${nmEsc(t('nm_share'))}</button>` : ''}
            <button type="button" class="nm-btn-primary" data-close>${withDrawnHeart(nmEsc(t('nm_celebrate_ok')))}</button>
        </div>`, 'nm-celebrate');
    const sh = ov.querySelector('[data-share]');
    if (sh) sh.addEventListener('click', () => { ov.remove(); openSharePicker(`🏅 ${t('nm_share_badge_text')}\n\n${b.icon} ${nmBadgeTitle(b)}`); });
}

// ---------- רשימת קניות מהתפריט ----------
// בוחרים מספר ימים בכל פעם (3 / 5 / 7 / אחר); כמויות זהות מתחברות; מה שכבר יש בבית
// אפשר להוריד; הכול נכנס לרשימת הקניות של האפליקציה (my_center_tasks, task_type='general')
function nmShopItems(days) {
    const totals = {};
    const today = getLocalDateString();
    for (let i = 0; i < days; i++) {
        const ds = nmAddDays(today, i);
        const dayRow = nmWeekDays.find(r => r.day === ds);
        nmActiveOrder().forEach(slot => {
            if (dayRow && dayRow.free_slot === slot) return;
            if (i === 0 && nmTodayCheckins[slot]) return;   // מה שכבר נאכל היום לא צריך לקנות
            const ov = dayRow && dayRow.overrides && dayRow.overrides[slot];
            // ארוחה אישית (מהמאגר / AI) - אין פירוט מרכיבים, לא נכנסת לרשימה
            const key = nmValidKey(ov) ? ov : nmPermanentKey(slot);
            (typeof nmcIngs === 'function' ? nmcIngs(NEW_ME_INGREDIENTS[key] || [], key) : (NEW_ME_INGREDIENTS[key] || [])).forEach(([ing, qty, unit]) => {
                const k = `${ing}|${unit}`;
                if (!totals[k]) totals[k] = { ing, unit, qty: 0 };
                totals[k].qty += qty;
            });
        });
    }
    const groupOf = ing => Object.keys(NEW_ME_SHOP_GROUPS).find(g => NEW_ME_SHOP_GROUPS[g].includes(ing)) || 'other';
    return Object.values(totals).map(x => ({ ...x, group: groupOf(x.ing) }));
}
// מספר עשרוני עד שתי ספרות (3.5) - לא תווי שבר (½), שמתהפכים בעברית/ערבית ("½3")
function nmFrac(x) { return nmFmtNum(Math.round(x * 4) / 4, 2); }
function nmFmtQty(qty, unit) {
    if (unit === 'g') return qty >= 1000 ? `${nmFmtNum(qty / 1000, 2)} ${t('nm_unit_kg')}` : `${nmFmt(Math.round(qty / 5) * 5)} ${t('nm_unit_g')}`;
    if (unit === 'ml') return qty >= 1000 ? `${nmFmtNum(qty / 1000, 2)} ${t('nm_unit_l')}` : `${nmFmt(Math.round(qty / 10) * 10)} ${t('nm_unit_ml')}`;
    if (unit === 'tsp') {
        const tbsp = Math.floor(qty / 3 + 1e-9);
        const tsp = Math.round((qty - tbsp * 3) * 4) / 4;
        const parts = [];
        if (tbsp) parts.push(`${nmFmt(tbsp)} ${t(tbsp === 1 ? 'nm_unit_tbsp_one' : 'nm_unit_tbsp')}`);
        if (tsp) parts.push(`${nmFrac(tsp)} ${t(tsp === 1 ? 'nm_unit_tsp_one' : 'nm_unit_tsp')}`);
        return parts.join(' + ');
    }
    return nmFrac(qty);
}
function nmShopName(ing) { return typeof nmIngLabel === 'function' ? nmIngLabel(ing) : t('nm_ing_' + ing); }
function nmShopLine(x) { return `${nmShopName(x.ing)} — ${nmFmtQty(x.qty, x.unit)}`; }

function nmRenderShop(body) {
    const presets = [3, 5, 7];
    const custom = !presets.includes(nmShopDays);
    const items = nmShopItems(nmShopDays);
    const groups = Object.keys(NEW_ME_SHOP_GROUPS);
    const endDay = nmAddDays(getLocalDateString(), nmShopDays - 1);
    // + what the AI completed for the person's own meals (nm-ai.js, idea 8)
    const onCount = items.filter(x => !nmShopOff.has(`${x.ing}|${x.unit}`)).length + (typeof naiShopItemsOn === 'function' ? naiShopItemsOn().length : 0);
    body.innerHTML = `
        <div class="nm-card">
            <div class="nm-sheet-label">${nmEsc(t('nm_shop_days_q'))}</div>
            <div class="nm-chip-row">
                ${presets.map(n => `<button type="button" class="nm-pick${nmShopDays === n ? ' on' : ''}" onclick="nmSetShopDays(${n})">${nmEsc(t('nm_shop_n_days').replace('{n}', n))}</button>`).join('')}
                <button type="button" class="nm-pick${custom ? ' on' : ''}" onclick="nmShopCustomDays()">${nmEsc(t('nm_other'))}</button>
                ${custom ? `<input type="number" class="nm-shop-custom" id="nm-shop-custom" inputmode="numeric" min="1" max="14" value="${nmShopDays}" onchange="nmSetShopDays(this.value)" aria-label="${nmEsc(t('nm_shop_days_q'))}">` : ''}
            </div>
            <p class="nm-fine">${nmEsc(t('nm_shop_range').replace('{from}', t('nm_today')).replace('{to}', nmShopDays === 1 ? t('nm_today') : nmWeekdayName(endDay) + ' ' + nmShortDate(endDay)))}</p>
        </div>
        ${items.length ? groups.map(g => {
            const list = items.filter(x => x.group === g);
            if (!list.length) return '';
            return `
            <div class="nm-shop-group">
                <div class="nm-sheet-label">${nmEsc(t('nm_shop_group_' + g))}</div>
                ${list.map(x => {
                    const k = `${x.ing}|${x.unit}`;
                    const on = !nmShopOff.has(k);
                    return `<label class="nm-shop-item${on ? '' : ' off'}"><input type="checkbox" ${on ? 'checked' : ''} onchange="nmToggleShopItem('${k}', this.checked)"><span class="nm-shop-name">${nmEsc(nmShopName(x.ing))}</span><span class="nm-shop-qty">${nmEsc(nmFmtQty(x.qty, x.unit))}</span></label>`;
                }).join('')}
            </div>`;
        }).join('') : typeof naiShopCustom === 'function' && naiShopCustom(nmShopDays).length ? '' : `<p class="nm-empty">${nmEsc(t('nm_shop_empty'))}</p>`}
        ${typeof naiShopCardHtml === 'function' ? naiShopCardHtml(nmShopDays) : ''}
        <p class="nm-fine">${nmEsc(t('nm_shop_hint'))}</p>
        ${typeof nmcWeekPdf === 'function' ? `<button type="button" class="nm-row-btn nmc-week-btn" onclick="nmcWeekPdf()">📄 ${nmEsc(t('nmc_week_btn'))}</button>` : ''}
        <button type="button" class="nm-btn-primary" onclick="nmAddShopToList(this)" ${onCount ? '' : 'disabled'}>${nmEsc(t('nm_shop_add_btn').replace('{n}', onCount))}</button>`;
}
function nmSetShopDays(n) {
    const v = Math.max(1, Math.min(14, parseInt(n, 10) || 7));
    nmShopDays = v;
    nmRenderShop(document.getElementById('nm-view-body'));
}
function nmShopCustomDays() {
    if ([3, 5, 7].includes(nmShopDays)) nmShopDays = 4;
    nmRenderShop(document.getElementById('nm-view-body'));
    const el = document.getElementById('nm-shop-custom');
    if (el) { el.focus(); el.select(); }
}
function nmToggleShopItem(k, on) {
    if (on) nmShopOff.delete(k); else nmShopOff.add(k);
    nmRenderShop(document.getElementById('nm-view-body'));
}
async function nmAddShopToList(btn) {
    const items = nmShopItems(nmShopDays).filter(x => !nmShopOff.has(`${x.ing}|${x.unit}`));
    const aiLines = typeof naiShopLines === 'function' ? naiShopLines() : [];
    if (!items.length && !aiLines.length) return;
    btn.disabled = true;
    // מה שכבר ברשימה (או בדרך) - לא מוסיפים פעמיים; מה שמחכה ב"קונים שוב" חוזר לרשימה (shopAddMany ב-shop.js)
    const res = await shopAddMany(items.map(nmShopLine).concat(aiLines));
    if (res.error) { btn.disabled = false; showAppToast(t('nm_save_error'), 'error'); return; }
    if (typeof loadCenterItems === 'function') loadCenterItems('general');
    nmShopOff = new Set();
    const ov = nmOpenSheet(`
        <div class="nm-medal big" aria-hidden="true"><span>🛒</span></div>
        <h3 class="nm-celebrate-title">${nmEsc(t('nm_shop_added_title'))}</h3>
        <p class="nm-celebrate-desc">${nmEsc(t('nm_shop_added_desc').replace('{n}', res.added))}</p>
        <div class="nm-celebrate-actions">
            <button type="button" class="nm-btn-ghost" data-close>${withDrawnHeart(nmEsc(t('nm_celebrate_ok')))}</button>
            <button type="button" class="nm-btn-primary" data-open>${nmEsc(t('nm_shop_open_list'))}</button>
        </div>`, 'nm-celebrate');
    ov.querySelector('[data-open]').addEventListener('click', () => { ov.remove(); navigateFromMenu('my-center-section', 'shopping'); });
    nmRenderShop(document.getElementById('nm-view-body'));
}

// ---------- מדידות גוף ----------
async function nmLoadMeasures() {
    const { data } = await supabaseClient.from('new_me_measurements').select('*').eq('user_id', currentUserId).order('measured_on', { ascending: true });
    nmMeasures = data || [];
    nmHasMeasure = nmMeasures.length > 0;
}
function nmSparkline(vals) {
    if (vals.length < 2) return '';
    const W = 90, H = 28, min = Math.min(...vals), max = Math.max(...vals), span = (max - min) || 1;
    const pts = vals.map((v, i) => `${(2 + (i * (W - 4)) / (vals.length - 1)).toFixed(1)},${(H - 3 - ((v - min) / span) * (H - 6)).toFixed(1)}`).join(' ');
    return `<svg class="nm-spark" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline points="${pts}"/></svg>`;
}
async function nmRenderMeasure(body) {
    body.innerHTML = '<div class="nm-loading"></div>';
    await nmLoadMeasures();
    const today = getLocalDateString();
    const last = nmMeasures[nmMeasures.length - 1];
    const fieldCard = (label, vals) => {
        if (!vals.length) return '';
        const first = vals[0], lastV = vals[vals.length - 1];
        const d = Math.round((lastV - first) * 10) / 10;
        return `
            <div class="nm-measure-card">
                <span class="nm-measure-label">${nmEsc(label)}</span>
                <b><bdi dir="ltr">${nmFmtNum(lastV, 1)}</bdi> <small>${nmEsc(t('nm_cm'))}</small></b>
                ${vals.length > 1 ? `<span class="nm-diff ${d < 0 ? 'down good' : d > 0 ? 'up' : 'eq'}"><bdi dir="ltr">${d > 0 ? '+' : d < 0 ? '−' : '±'}${nmFmtNum(Math.abs(d), 1)}</bdi></span>` : ''}
                ${nmSparkline(vals)}
            </div>`;
    };
    const otherLabel = last && last.other_label;
    const otherVals = otherLabel ? nmMeasures.filter(m => m.other_label === otherLabel && m.other_value != null).map(m => Number(m.other_value)) : [];
    const cards = NEW_ME_MEASURE_FIELDS.map(f => fieldCard(t('nm_measure_' + f), nmMeasures.filter(m => m[f] != null).map(m => Number(m[f])))).join('') + (otherLabel ? fieldCard(otherLabel, otherVals) : '');
    body.innerHTML = `
        <div class="nm-card nm-measure-form">
            <label class="nm-field"><span>${nmEsc(t('nm_measure_date'))}</span><input type="date" id="nm-measure-date" class="nm-date" value="${today}" max="${today}"></label>
            <div class="nm-measure-grid">
                ${NEW_ME_MEASURE_FIELDS.map(f => `<label class="nm-field"><span>${nmEsc(t('nm_measure_' + f))}</span><input type="number" inputmode="decimal" step="0.1" min="1" max="300" id="nm-measure-${f}" placeholder="${nmEsc(t('nm_cm'))}"></label>`).join('')}
            </div>
            <div class="nm-measure-grid">
                <label class="nm-field"><span>${nmEsc(t('nm_measure_other'))}</span><input type="text" id="nm-measure-other-label" maxlength="40" placeholder="${nmEsc(t('nm_measure_other_ph'))}" value="${nmEsc(otherLabel || '')}"></label>
                <label class="nm-field"><span>${nmEsc(t('nm_cm'))}</span><input type="number" inputmode="decimal" step="0.1" min="1" max="400" id="nm-measure-other-value" placeholder="${nmEsc(t('nm_cm'))}"></label>
            </div>
            <button type="button" class="nm-btn-primary" onclick="nmSaveMeasure(this)">${nmEsc(t('nm_measure_save'))}</button>
            <p class="nm-fine">${nmEsc(t('nm_measure_tip'))}</p>
        </div>
        ${cards ? `<div class="nm-measure-cards">${cards}</div>` : `<p class="nm-empty">${nmEsc(t('nm_measure_empty'))}</p>`}
        ${nmMeasures.length ? `
        <div class="nm-card">
            <div class="nm-sheet-label">${nmEsc(t('nm_measure_history'))}</div>
            <ul class="nm-history">${nmMeasures.slice().reverse().map(m => `
                <li>
                    <span class="nm-history-date">${nmEsc(nmShortDate(m.measured_on))}</span>
                    <span class="nm-history-vals">${NEW_ME_MEASURE_FIELDS.filter(f => m[f] != null).map(f => `${nmEsc(t('nm_measure_' + f))} <bdi dir="ltr">${nmFmtNum(Number(m[f]), 1)}</bdi>`).concat(m.other_label && m.other_value != null ? [`${nmEsc(m.other_label)} <bdi dir="ltr">${nmFmtNum(Number(m.other_value), 1)}</bdi>`] : []).join(' · ')}</span>
                    <button type="button" class="nm-x" onclick="nmDeleteMeasure('${m.id}')" aria-label="${nmEsc(t('nm_remove'))}">✕</button>
                </li>`).join('')}</ul>
        </div>` : ''}`;
}
async function nmSaveMeasure(btn) {
    const val = id => { const v = parseFloat((document.getElementById(id) || {}).value); return v > 0 ? Math.round(v * 10) / 10 : null; };
    const row = { user_id: currentUserId, measured_on: document.getElementById('nm-measure-date').value || getLocalDateString() };
    NEW_ME_MEASURE_FIELDS.forEach(f => { row[f] = val('nm-measure-' + f); });
    const otherLabel = document.getElementById('nm-measure-other-label').value.trim().slice(0, 40);
    const otherValue = val('nm-measure-other-value');
    row.other_label = otherLabel && otherValue != null ? otherLabel : null;
    row.other_value = otherLabel && otherValue != null ? otherValue : null;
    if (NEW_ME_MEASURE_FIELDS.every(f => row[f] == null) && row.other_value == null) { showAppToast(t('nm_measure_missing'), 'error'); return; }
    btn.disabled = true;
    const { error } = await supabaseClient.from('new_me_measurements').upsert(row, { onConflict: 'user_id,measured_on' });
    if (error) { btn.disabled = false; showAppToast(t('nm_measure_invalid'), 'error'); return; }
    showAppToast(t('nm_measure_saved'));
    nmHasMeasure = true;
    await nmRenderMeasure(document.getElementById('nm-view-body'));
    nmAwardBadges(['first_measure']);
}
function nmDeleteMeasure(id) {
    showDangerConfirm(t('nm_delete_confirm_title'), t('nm_delete_confirm_msg'), async () => {
        await supabaseClient.from('new_me_measurements').delete().eq('id', id).eq('user_id', currentUserId);
        await nmRenderMeasure(document.getElementById('nm-view-body'));
    });
}

// ---------- תמונות התקדמות (פרטיות: bucket פרטי, כתובות חתומות לשעה) ----------
let nmPhotosAt = 0;
async function nmLoadPhotos() {
    const { data } = await supabaseClient.from('new_me_photos').select('*').eq('user_id', currentUserId).order('taken_on', { ascending: true }).order('created_at', { ascending: true });
    nmPhotos = data || [];
    nmPhotosAt = Date.now();
    nmLastPhotoDay = nmPhotos.length ? nmPhotos[nmPhotos.length - 1].taken_on : null;
    const missing = nmPhotos.filter(p => !nmPhotoUrls[p.path]).map(p => p.path);
    if (missing.length) {
        const { data: signed } = await supabaseClient.storage.from('new-me-photos').createSignedUrls(missing, 3600);
        (signed || []).forEach(s => { if (s.signedUrl && s.path) nmPhotoUrls[s.path] = s.signedUrl; });
    }
}
// 📸 פעם בחודש (בקשתה 2026-12-25): עד 2 תמונות בחודש - למשל מלפנים ומהצד - ומשקל לידן למי שרוצה (שוקלים מתי שרוצים, וגם
// ב-1 לחודש). הצד נשמר בשם הקובץ (…-front-… / …-side-…), בלי עמודה חדשה; תמונה ישנה בלי צד נכנסת למקום הפנוי הראשון
const NM_PHOTO_KINDS = ['front', 'side'];
const NM_PHOTO_MONTH_MAX = 2;
function nmMonthOf(day) { return String(day || '').slice(0, 7); }
function nmPhotoKind(p) { const m = /-(front|side)-[a-z0-9]+\.jpg$/.exec((p && p.path) || ''); return m ? m[1] : ''; }
function nmMonthPhotos() { const m = nmMonthOf(getLocalDateString()); return (nmPhotos || []).filter(p => nmMonthOf(p.taken_on) === m); }
// { front: תמונה, side: תמונה } של החודש
function nmMonthSlots() {
    const list = nmMonthPhotos();
    const slots = {};
    NM_PHOTO_KINDS.forEach(k => { slots[k] = list.find(p => nmPhotoKind(p) === k) || null; });
    list.filter(p => !nmPhotoKind(p)).forEach(p => { const k = NM_PHOTO_KINDS.find(x => !slots[x]); if (k) slots[k] = p; });
    return slots;
}
function nmMonthPhotosHtml() {
    const slots = nmMonthSlots();
    const full = nmMonthPhotos().length >= NM_PHOTO_MONTH_MAX;
    const month = nmMonthOf(getLocalDateString());
    const w = (nmWeights || []).filter(x => Number(x.weight_value) > 0 && nmMonthOf(x.weight_date) === month).pop();
    return `
        <div class="nm-card nm-pm-card">
            <div class="nm-slot-name">📸 ${nmEsc(t('nm_pm_title'))}</div>
            <div class="nm-pm-slots">${NM_PHOTO_KINDS.map(k => {
                const p = slots[k];
                const label = t('nm_pm_' + k);
                if (p) return `<button type="button" class="nm-pm-slot has" onclick="nmPhotoActions('${p.id}')"><img src="${nmEsc(nmPhotoUrls[p.path] || '')}" alt="${nmEsc(label)}"><span class="nm-pm-name">${CHECK_ICON_SVG}${nmEsc(label)}</span></button>`;
                if (full) return `<div class="nm-pm-slot is-off"><span class="nm-pm-cam" aria-hidden="true">📸</span><span class="nm-pm-name">${nmEsc(label)}</span></div>`;
                return `<label class="nm-pm-slot"><span class="nm-pm-cam" aria-hidden="true">📸</span><span class="nm-pm-name">${nmEsc(label)}</span><input type="file" accept="image/*" onchange="nmUploadPhoto(this, '${k}')" hidden></label>`;
            }).join('')}</div>
            <div class="nm-pm-weight">
                <span class="nm-pm-wl" aria-hidden="true">⚖️</span>
                <input type="number" id="nm-pm-weight" inputmode="decimal" step="0.1" min="20" max="400" placeholder="${nmEsc(t('nm_pm_weight_ph'))}" aria-label="${nmEsc(t('nm_pm_weight_ph'))}">
                <button type="button" class="nm-btn-primary nm-btn-small" onclick="nmPmAddWeight(this)">${nmEsc(t('nm_add_weight'))}</button>
            </div>
            ${w ? `<p class="nm-pm-wlast"><bdi dir="ltr">${nmEsc(nmFmtNum(Number(w.weight_value), 1))}</bdi> ${nmEsc(t('nm_unit_kg'))} · ${nmEsc(nmShortDate(w.weight_date))}</p>` : ''}
        </div>`;
}
// 🎒 בתיק: כיס של תמונות ההתקדמות, רק למי שיש לו Nourish+ ורק לתמונות (bagBuildNmPhotosCard ב-bag.js) - 4 האחרונות,
// נגיעה פותחת את התמונות ב-Nourish+. בלי טעינה חוזרת בכל ציור של התיק (דקה)
async function nmBagPhotosFill(row) {
    if (!row || !currentUserId) return;
    try { if (Date.now() - nmPhotosAt > 60000) await nmLoadPhotos(); } catch { return; }
    const last = nmPhotos.slice(-4).reverse();
    row.innerHTML = last.length
        ? last.map(p => `<button type="button" class="bag-nm-photo" onclick="openNewMe('photos')"><img src="${nmEsc(nmPhotoUrls[p.path] || '')}" alt="" loading="lazy"><span>${nmEsc(nmShortDate(p.taken_on))}</span></button>`).join('')
        : `<span class="bag-pocket-empty">${nmEsc(t('nm_photo_empty'))}</span>`;
}
async function nmPmAddWeight(btn) {
    const input = document.getElementById('nm-pm-weight');
    const w = parseFloat(input && input.value);
    if (!(w >= 20 && w <= 400)) { showAppToast(t('nm_q_weight_missing'), 'error'); return; }
    btn.disabled = true;
    const res = await insertWeightRecord(w, getLocalDateString(), null);
    if (res && res.error) { btn.disabled = false; showAppToast(t('nm_save_error'), 'error'); return; }
    showAppToast(t('nm_weight_saved'));
    await nmLoadJourney();
    if (nmView === 'photos') await nmRenderPhotos(document.getElementById('nm-view-body'));
    nmAwardBadges();
}
async function nmRenderPhotos(body) {
    body.innerHTML = '<div class="nm-loading"></div>';
    await nmLoadPhotos();
    const byId = id => nmPhotos.find(p => p.id === id);
    const before = byId(nmCompare.before) || nmPhotos[0];
    const after = byId(nmCompare.after) || nmPhotos[nmPhotos.length - 1];
    const canCompare = nmPhotos.length >= 2 && before && after && before.id !== after.id;
    // בעברית/ערבית הזמן זורם מימין לשמאל - "לפני" בצד ימין, "אחרי" בצד שמאל
    const rtl = getComputedStyle(document.body).direction === 'rtl';
    const leftP = rtl ? after : before, rightP = rtl ? before : after;
    const leftLabel = t(rtl ? 'nm_photo_after' : 'nm_photo_before'), rightLabel = t(rtl ? 'nm_photo_before' : 'nm_photo_after');
    body.innerHTML = `
        <div class="nm-privacy">🔒 ${nmEsc(t('nm_photo_privacy'))}</div>
        ${nmMonthPhotosHtml()}
        <p class="nm-fine nm-center">${nmEsc(t('nm_pm_tip'))}</p>
        ${canCompare ? `
        <div class="nm-compare" dir="ltr" style="--pos: 50%">
            <img class="nm-compare-img" src="${nmEsc(nmPhotoUrls[rightP.path] || '')}" alt="${nmEsc(rightLabel)}">
            <div class="nm-compare-before"><img class="nm-compare-img" src="${nmEsc(nmPhotoUrls[leftP.path] || '')}" alt="${nmEsc(leftLabel)}"></div>
            <span class="nm-compare-line" aria-hidden="true"><span class="nm-compare-knob">⇆</span></span>
            <span class="nm-compare-tag left">${nmEsc(leftLabel)} · ${nmEsc(nmShortDate(leftP.taken_on))}</span>
            <span class="nm-compare-tag right">${nmEsc(rightLabel)} · ${nmEsc(nmShortDate(rightP.taken_on))}</span>
            <input type="range" class="nm-compare-range" min="0" max="100" value="50" oninput="this.parentElement.style.setProperty('--pos', this.value + '%')" aria-label="${nmEsc(t('nm_photo_compare'))}">
        </div>
        <p class="nm-fine nm-center">${nmEsc(t('nm_photo_compare_hint'))}</p>` : nmPhotos.length === 1 ? `<p class="nm-fine nm-center">${nmEsc(t('nm_photo_one_more'))}</p>` : ''}
        ${nmPhotos.length ? `<div class="nm-photo-grid">${nmPhotos.slice().reverse().map(p => `
            <button type="button" class="nm-photo${p.id === (before && before.id) ? ' is-before' : ''}${p.id === (after && after.id) ? ' is-after' : ''}" onclick="nmPhotoActions('${p.id}')">
                <img src="${nmEsc(nmPhotoUrls[p.path] || '')}" alt="" loading="lazy">
                <span>${nmEsc(nmShortDate(p.taken_on))}</span>
            </button>`).join('')}</div>` : `<p class="nm-empty">${nmEsc(t('nm_photo_empty'))}</p>`}`;
    nmInitCompare(body.querySelector('.nm-compare'));
}
// גרירה על התמונה מזיזה את קו ה"לפני/אחרי" (הטווח הנסתר נשאר למקלדת)
function nmInitCompare(el) {
    if (!el) return;
    const range = el.querySelector('.nm-compare-range');
    const set = x => {
        const r = el.getBoundingClientRect();
        const p = Math.max(0, Math.min(100, ((x - r.left) / r.width) * 100));
        el.style.setProperty('--pos', p.toFixed(1) + '%');
        if (range) range.value = Math.round(p);
    };
    el.addEventListener('pointerdown', e => {
        if (e.button !== undefined && e.button !== 0) return;
        try { el.setPointerCapture(e.pointerId); } catch { /* ok */ }
        set(e.clientX);
    });
    el.addEventListener('pointermove', e => { if (el.hasPointerCapture && el.hasPointerCapture(e.pointerId)) set(e.clientX); });
}
// 🔄 "החלפת התמונה" (בקשתה 2026-12-25 - "הודעה אומרת לגעת בתמונה ולמחוק אותה כדי להחליף. ולא הבנתי"): בתמונה של החודש הזה
// בוחרים תמונה חדשה, והיא נכנסת לאותו מקום (מלפנים / מהצד) במקום הישנה - בלי למחוק קודם
function nmPhotoActions(id) {
    const p = nmPhotos.find(x => x.id === id);
    const slots = nmMonthSlots();
    const kind = NM_PHOTO_KINDS.find(k => slots[k] && slots[k].id === id) || '';
    const thisMonth = !!p && nmMonthOf(p.taken_on) === nmMonthOf(getLocalDateString());
    const ov = nmOpenSheet(`
        <h4>${nmEsc(t('nm_tile_photos'))}</h4>
        ${thisMonth ? `<label class="nm-row-btn nm-pm-replace">🔄 ${nmEsc(t('nm_photo_replace'))}<input type="file" accept="image/*" hidden></label>` : ''}
        <button type="button" class="nm-row-btn" data-act="before">⬅️ ${nmEsc(t('nm_photo_set_before'))}</button>
        <button type="button" class="nm-row-btn" data-act="after">➡️ ${nmEsc(t('nm_photo_set_after'))}</button>
        <button type="button" class="nm-row-btn nm-danger" data-act="delete">${BIN_SVG} ${nmEsc(t('nm_photo_delete'))}</button>
        <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_back'))}</button>`);
    const rep = ov.querySelector('.nm-pm-replace input');
    if (rep) rep.addEventListener('change', () => { const f = rep.files && rep.files[0]; ov.remove(); if (f) nmUploadPhoto({ files: [f], value: '' }, kind, id); });
    ov.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => {
        ov.remove();
        const act = b.dataset.act;
        if (act === 'before') { nmCompare.before = id; nmRenderPhotos(document.getElementById('nm-view-body')); }
        else if (act === 'after') { nmCompare.after = id; nmRenderPhotos(document.getElementById('nm-view-body')); }
        else showDangerConfirm(t('nm_delete_confirm_title'), t('nm_delete_confirm_msg'), () => nmDeletePhoto(id));
    }));
}
// הקטנה בצד הלקוח (עד 1280px, JPEG) - חוסך מקום ומעלה מהר גם מתמונת מצלמה של כמה מגה
async function nmCompressImage(file, maxSide = 1280, quality = 0.82) {
    const url = URL.createObjectURL(file);
    try {
        const img = await new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = url; });
        const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.naturalWidth * scale);
        canvas.height = Math.round(img.naturalHeight * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        return await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
    } finally {
        URL.revokeObjectURL(url);
    }
}
async function nmUploadPhoto(input, kind, replaceId) {
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    const old = replaceId ? nmPhotos.find(x => x.id === replaceId) : null;
    // עד 2 בחודש - להחלפה נוגעים בתמונה ובוחרים "החלפת התמונה" (אז הישנה יוצאת אחרי שהחדשה נשמרה)
    if (!old && nmMonthPhotos().length >= NM_PHOTO_MONTH_MAX) { showAppToast(t('nm_pm_full'), 'error'); return; }
    const k = NM_PHOTO_KINDS.includes(kind) ? kind : '';
    showAppToast(t('nm_photo_uploading'));
    const blob = await nmCompressImage(file).catch(() => null);
    if (!blob) { showAppToast(t('nm_photo_error'), 'error'); return; }
    const day = getLocalDateString();
    const path = `${currentUserId}/${day}-${k ? k + '-' : ''}${Date.now().toString(36)}.jpg`;
    const { error } = await supabaseClient.storage.from('new-me-photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
    if (error) { showAppToast(t('nm_photo_error'), 'error'); return; }
    const { error: rowError } = await supabaseClient.from('new_me_photos').insert({ user_id: currentUserId, taken_on: day, path });
    if (rowError) { await supabaseClient.storage.from('new-me-photos').remove([path]); showAppToast(t('nm_photo_error'), 'error'); return; }
    if (old) {
        await supabaseClient.storage.from('new-me-photos').remove([old.path]);
        await supabaseClient.from('new_me_photos').delete().eq('id', old.id).eq('user_id', currentUserId);
        delete nmPhotoUrls[old.path];
        if (nmCompare.before === old.id) nmCompare.before = null;
    }
    showAppToast(t('nm_photo_saved'));
    nmCompare.after = null;
    nmLastPhotoDay = day;
    await nmRenderPhotos(document.getElementById('nm-view-body'));
    nmAwardBadges(['first_photo']);
}
async function nmDeletePhoto(id) {
    const p = nmPhotos.find(x => x.id === id);
    if (!p) return;
    await supabaseClient.storage.from('new-me-photos').remove([p.path]);
    await supabaseClient.from('new_me_photos').delete().eq('id', id).eq('user_id', currentUserId);
    delete nmPhotoUrls[p.path];
    if (nmCompare.before === id) nmCompare.before = null;
    if (nmCompare.after === id) nmCompare.after = null;
    await nmRenderPhotos(document.getElementById('nm-view-body'));
}

// ---------- טבלה יומית ----------
function nmCheckinLabel(r) {
    if (r.option_id === 'free') return String(r.mirror_text || ('🍕 ' + t('nm_free_meal')));
    if (nmIsCustomKey(r.option_id)) { const cm = nmCustomMeal(r.option_id); return cm ? cm.name : String(r.mirror_text || '').replace(/^✨\s*/, ''); }
    const p = nmParseItem(r.option_id);
    if (p) return nmOptText(p.plan, p.slot, p.opt, true);
    return nmOptText(r.plan, r.slot, r.option_id, true);
}
async function nmRenderTable(body) {
    if (!nmTableDate) nmTableDate = getLocalDateString();
    const [{ data }, { data: drinkRows }] = await Promise.all([
        supabaseClient.from('new_me_checkins').select('*').eq('user_id', currentUserId).eq('checkin_date', nmTableDate),
        supabaseClient.from('calorie_tracker').select('meal_type, food_description, calories, protein_grams').eq('user_id', currentUserId).eq('date', nmTableDate).like('meal_type', 'nm_%'),
    ]);
    const rows = nmOrder().map(s => (data || []).find(r => r.slot === s)).filter(Boolean);
    const drinks = (drinkRows || []).filter(nmIsDrinkRow);
    // 🕐 הארוחה הקטנה הנוספת (אם הייתה באותו יום)
    const sides = (drinkRows || []).filter(r => r.meal_type === NEW_ME_SIDE_MEAL_TYPE);
    const total = rows.reduce((a, r) => ({ kcal: a.kcal + r.kcal, protein: a.protein + Number(r.protein_g) }), {
        kcal: drinks.concat(sides).reduce((a, d) => a + (Number(d.calories) || 0), 0),
        protein: sides.reduce((a, d) => a + (Number(d.protein_grams) || 0), 0),
    });
    body.innerHTML = `
        <div class="nm-date-row">
            <button type="button" class="nm-chip" onclick="nmShiftTableDate(-1)" aria-label="-1">‹</button>
            <input type="date" class="nm-date" value="${nmTableDate}" max="${getLocalDateString()}" onchange="nmTableDate = this.value || getLocalDateString(); nmRenderTable(document.getElementById('nm-view-body'))">
            <button type="button" class="nm-chip" onclick="nmShiftTableDate(1)" aria-label="+1">›</button>
        </div>
        ${rows.length || drinks.length || sides.length ? `
        <div class="nm-table-wrap"><table class="nm-table">
            <thead><tr><th>${nmEsc(t('nm_table_food'))}</th><th>${nmEsc(t('calories_unit'))}</th><th>${nmEsc(t('nm_table_protein'))}</th></tr></thead>
            <tbody>${rows.map(r => `<tr><td><span class="nm-td-slot">${nmEsc(nmSlotName(r.slot))}</span>${nmEsc(nmCheckinLabel(r))}</td><td class="nm-num"><bdi dir="ltr">~${r.kcal}</bdi></td><td class="nm-num"><bdi dir="ltr">~${Math.round(r.protein_g)}</bdi></td></tr>`).join('')}${sides.map(d => `<tr><td><span class="nm-td-slot">${nmEsc(t('nm_side_title'))}</span>${nmEsc(String(d.food_description || '').replace(/^✨\s*/, ''))}</td><td class="nm-num"><bdi dir="ltr">~${Number(d.calories) || 0}</bdi></td><td class="nm-num"><bdi dir="ltr">~${Math.round(Number(d.protein_grams) || 0)}</bdi></td></tr>`).join('')}${drinks.map(d => `<tr><td><span class="nm-td-slot">${nmEsc(t('nm_slot_drinks'))}</span>${nmEsc(String(d.food_description || '').replace(/^🥤\s*/, ''))}</td><td class="nm-num">${Number(d.calories) || 0}</td><td class="nm-num">0</td></tr>`).join('')}</tbody>
            <tfoot><tr><td>${nmEsc(t('nm_table_total'))}</td><td class="nm-num">${nmFmt(total.kcal)}</td><td class="nm-num">${nmFmt(Math.round(total.protein))}</td></tr></tfoot>
        </table></div>` : `<p class="nm-empty">${nmEsc(t('nm_table_empty'))}</p>`}
        <p class="nm-ai-note">${nmEsc(t('nm_ai_note'))}</p>`;
}

function nmShiftTableDate(delta) {
    const next = nmAddDays(nmTableDate, delta);
    if (next > getLocalDateString()) return;
    nmTableDate = next;
    nmRenderTable(document.getElementById('nm-view-body'));
}

// ---------- לוח חודשי + הקשר בין הצ'ק-אין לתפריט ----------
async function nmRenderMonth(body) {
    const now = new Date();
    if (!nmMonthKey) nmMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const [y, m] = nmMonthKey.split('-').map(Number);
    const first = `${nmMonthKey}-01`;
    const daysInMonth = new Date(y, m, 0).getDate();
    const last = `${nmMonthKey}-${String(daysInMonth).padStart(2, '0')}`;
    const today = getLocalDateString();
    const [{ data: stats }, { data: weights }] = await Promise.all([
        supabaseClient.rpc('new_me_day_stats', { p_from: first, p_to: last < today ? last : today }),
        supabaseClient.from('weight_tracker').select('weight_date, weight_value').eq('user_id', currentUserId).gte('weight_date', first).lte('weight_date', last),
    ]);
    const byDay = {};
    (first <= today ? (stats || []) : []).forEach(r => { byDay[r.day] = r; });
    const weightByDay = {};
    (weights || []).forEach(w => { weightByDay[w.weight_date] = w.weight_value; });
    const monthLabel = new Intl.DateTimeFormat(currentLang, { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 1));
    // כותרות ימים לפי שפת האפליקציה, שבוע מתחיל ביום ראשון (כמו שאר לוחות השנה באפליקציה)
    const dayNames = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(currentLang, { weekday: 'narrow' }).format(new Date(2024, 0, 7 + i)));
    const lead = new Date(y, m - 1, 1).getDay();
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<span class="nm-cal-cell empty"></span>';
    for (let d = 1; d <= daysInMonth; d++) {
        const ds = `${nmMonthKey}-${String(d).padStart(2, '0')}`;
        const r = byDay[ds];
        const n = r ? Math.min(4, r.checks) : 0, of = nmActiveOrder().length;
        const w = weightByDay[ds] != null ? nmFmtNum(Number(weightByDay[ds]), 1) : '';
        const mood = r && r.mood ? NEW_ME_CHECKIN_SCALES.mood[r.mood - 1] : '';
        cells += `<button type="button" class="nm-cal-cell lvl-${n}${ds === today ? ' today' : ''}" data-day="${ds}" title="${r ? Math.min(of, r.checks) : 0}/${of}${w ? ' · ' + nmEsc(w) : ''}"><span class="nm-cal-day">${d}</span>${mood || (r && r.free) ? `<span class="nm-cal-mark">${r && r.free ? '🍕' : ''}${mood}</span>` : w ? `<span class="nm-cal-w">${nmEsc(w)}</span>` : ''}</button>`;
    }
    // ממוצע הקלוריות בחודש (בימים שנרשם בהם משהו) - לפי שאלה מפורשת: "האם יש טבלה חודשית שאפשר לראות אחורה? + קלוריות ממוצעות"
    const logged = Object.values(byDay).filter(r => Number(r.kcal) > 0);
    const avgKcal = logged.length ? Math.round(logged.reduce((a, r) => a + Number(r.kcal), 0) / logged.length) : 0;
    const avgHtml = logged.length ? `<p class="nm-month-avg">${nmEsc(t('nm_month_avg').replace('{kcal}', nmFmt(avgKcal)).replace('{n}', nmFmt(logged.length)))}</p>` : '';
    body.innerHTML = `
        <div class="nm-month-nav">
            <button type="button" class="nm-chip" onclick="nmShiftMonth(-1)">‹</button>
            <span class="nm-month-label">${nmEsc(monthLabel)}</span>
            <button type="button" class="nm-chip" onclick="nmShiftMonth(1)">›</button>
        </div>
        <div class="nm-cal">
            ${dayNames.map(n => `<span class="nm-cal-head">${nmEsc(n)}</span>`).join('')}
            ${cells}
        </div>
        <div class="nm-legend">${[0, 1, 2, 3, 4].map(n => `<span class="nm-cal-cell lvl-${n}"></span>`).join('')}<span>${nmEsc(t('nm_month_legend'))}</span></div>
        ${avgHtml}
        <div class="nm-month-day" aria-live="polite"></div>
        ${nmCheckinInsightHtml(Object.values(byDay))}
        ${nmMonthKey === today.slice(0, 7) ? nmHbMonthHtml() : ''}
        ${typeof naiInsightsHtml === 'function' && first <= today ? naiInsightsHtml() : ''}
        <button type="button" class="nm-row-btn" onclick="nmGo('journey')">⚖️ ${nmEsc(t('nm_month_weight_link'))}</button>`;
    // נגיעה ביום: כמה ארוחות סומנו וכמה קלוריות נאכלו (ומשקל, אם נשקלו)
    const detail = body.querySelector('.nm-month-day');
    body.querySelectorAll('.nm-cal-cell[data-day]').forEach(cell => cell.addEventListener('click', () => {
        const ds = cell.dataset.day;
        const wasOn = cell.classList.contains('on');
        body.querySelectorAll('.nm-cal-cell.on').forEach(x => x.classList.remove('on'));
        if (wasOn || !detail) { if (detail) detail.innerHTML = ''; return; }
        cell.classList.add('on');
        const r = byDay[ds];
        const w = weightByDay[ds];
        let label = ds;
        try { label = new Intl.DateTimeFormat(currentLang, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${ds}T12:00:00`)); } catch (e) {}
        const has = r && (Number(r.checks) > 0 || Number(r.kcal) > 0);
        const line = has ? t('nm_month_day_line').replace('{checks}', nmFmt(Number(r.checks) || 0)).replace('{kcal}', nmFmt(Number(r.kcal) || 0)) : t('nm_month_day_empty');
        detail.innerHTML = `<div class="nm-month-day-title">${nmEsc(label)}</div><div class="nm-month-day-line">${nmEsc(line)}${w != null ? ` · ⚖️ <bdi dir="ltr">${nmEsc(nmFmtNum(Number(w), 1))}</bdi>` : ''}</div>`;
    }));
}

// ממוצעי הצ'ק-אין בחודש: בימים שהתפריט נשמר (3+ ארוחות) מול שאר הימים
function nmCheckinInsightHtml(rows) {
    const withCheckin = rows.filter(r => r.mood != null && r.energy != null && r.hunger != null);
    if (!withCheckin.length) return `<div class="nm-card nm-insight"><div class="nm-sheet-label">🌙 ${nmEsc(t('nm_insight_title'))}</div><p class="nm-fine">${nmEsc(t('nm_insight_empty'))}</p></div>`;
    const avg = (list, k) => list.length ? list.reduce((a, r) => a + r[k], 0) / list.length : null;
    const onPlan = withCheckin.filter(r => r.checks >= 3);
    const offPlan = withCheckin.filter(r => r.checks < 3);
    const cell = v => v == null ? '—' : `<bdi dir="ltr">${nmFmtNum(v, 1)}</bdi>`;
    const row = (label, list) => `<tr><th scope="row">${nmEsc(label)}</th>${NEW_ME_CHECKIN_KEYS.map(k => `<td class="nm-num">${cell(avg(list, k))}</td>`).join('')}<td class="nm-num nm-insight-n">${list.length}</td></tr>`;
    let line = '';
    const eOn = avg(onPlan, 'energy'), eOff = avg(offPlan, 'energy');
    const mOn = avg(onPlan, 'mood'), mOff = avg(offPlan, 'mood');
    if (onPlan.length >= 2 && offPlan.length >= 2) {
        if (eOn - eOff >= 0.5 || mOn - mOff >= 0.5) line = t('nm_insight_better');
        else if (eOff - eOn >= 0.5 || mOff - mOn >= 0.5) line = t('nm_insight_worse');
        else line = t('nm_insight_same');
    } else line = t('nm_insight_more_data');
    return `
        <div class="nm-card nm-insight">
            <div class="nm-sheet-label">🌙 ${nmEsc(t('nm_insight_title'))}</div>
            <div class="nm-table-wrap"><table class="nm-table nm-insight-table">
                <thead><tr><th></th>${NEW_ME_CHECKIN_KEYS.map(k => `<th>${NEW_ME_CHECKIN_SCALES[k][3]} ${nmEsc(t('nm_checkin_' + k))}</th>`).join('')}<th>${nmEsc(t('nm_insight_days'))}</th></tr></thead>
                <tbody>${row(t('nm_insight_on_plan'), onPlan)}${row(t('nm_insight_off_plan'), offPlan)}</tbody>
            </table></div>
            <p class="nm-fine">${nmEsc(line)}</p>
        </div>`;
}

function nmShiftMonth(delta) {
    const [y, m] = nmMonthKey.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    nmMonthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    nmRenderMonth(document.getElementById('nm-view-body'));
}

// ---------- תזכורות לארוחות ----------
// שעה אחת לכל ארוחה, ברירת מחדל 10:00 / 13:00 / 16:00 / 19:00. נשלחות כהתראת Push מהשרת
// (send-due-reminders) גם כשהאפליקציה סגורה, ולא נשלחות אם הארוחה כבר סומנה. השורות בטבלה לפי
// מקום (1–4, ו-5 ל-21:00), אבל השעה שייכת לארוחה (slot): כשגוררים, השעה עוברת איתה למקום החדש
// (with "3 meals + 2 snacks" the meals are 1–5 and 21:00 is 6 - the evening row is never taken for a meal)
function nmReminderRow(i) { return nmReminders.find(r => r.position === i + 1 && r.slot !== 'late') || null; }
function nmSlotDefaultTime(slot) { return (nmDessertActive() && NEW_ME_DESSERT_TIMES[slot]) || (nmThreeActive() && NEW_ME_THREE_TIMES[slot]) || (nmTwoMeals() && NEW_ME_TWO_MEAL_TIMES[slot]) || nmBaseTime(slot); }
function nmSlotReminderRow(slot) { return nmReminders.find(r => r.slot === slot) || null; }
function nmSlotReminderTime(slot) { const r = nmSlotReminderRow(slot); return (r && r.time) || nmSlotDefaultTime(slot); }
function nmSlotReminderEnabled(slot) { const r = nmSlotReminderRow(slot); return !r || r.enabled !== false; }
function nmReminderBody(slot, forToday) {
    if (forToday && nmIsFree(slot)) return `🍕 ${t('nm_free_meal')}`;
    const it = nmItemInfo(forToday ? nmTodayKey(slot) : nmPermanentKey(slot));
    return `${nmItemShort(it)} · ~${it.kcal} ${t('calories_unit')}`;
}
async function nmSyncReminders(change) {
    if (!nmProfile) return;
    const today = getLocalDateString();
    const nowMin = nmMinutesNow();
    const hidden = nmHiddenSlots();
    const rows = nmOrder().map((slot, i) => {
        // השעה, ההפעלה ו"נשלח היום" באים מהשורה של אותה ארוחה, גם אם היא זזה למקום אחר
        const prev = nmSlotReminderRow(slot) || nmReminderRow(i) || {};
        let time = prev.time || nmSlotDefaultTime(slot);
        let enabled = prev.enabled !== false;
        if (change && change.pos === i) {
            if (change.time) time = change.time;
            if (change.enabled != null) enabled = change.enabled;
        }
        // שעות האוכל (מהשגרה או שנבחרו כאן) - לכל הארוחות בבת אחת
        if (change && change.times && /^([01]\d|2[0-3]):[0-5]\d$/.test(change.times[slot] || '')) time = change.times[slot];
        // ארוחה שהוסרה מהתפריט - בלי תזכורת; וגם "בלי שעות" - בלי תזכורות בכלל
        if (hidden.includes(slot) || nmNoTimesSaved()) enabled = false;
        const [h, m] = time.split(':').map(Number);
        // שעה שכבר עברה היום לא נשלחת מיד (למשל כשמדליקים תזכורות בצהריים)
        const passed = h * 60 + m <= nowMin;
        return {
            user_id: currentUserId, position: i + 1, slot, time, enabled,
            title: `🍽️ ${nmSlotName(slot)}`.slice(0, 160),
            body: nmReminderBody(slot, false).slice(0, 300),
            today_body: nmReminderBody(slot, true).slice(0, 300),
            today_date: today,
            last_sent_date: passed ? today : (prev.last_sent_date || null),
        };
    });
    // 21:00 (לבחירה) = מקום 5: משהו קטן / משהו לשתות; "בלי" או עוד לא נבחר = כבוי
    const late = nmLateChoice();
    const prevLate = nmLateRow() || {};
    // the evening is right after the meals: 5, or 6 with "3 meals + 2 snacks"
    const latePos = rows.length + 1;
    let lateTime = prevLate.time || NEW_ME_LATE_TIME;
    let lateOn = prevLate.enabled !== false;
    if (change && change.pos === 'late') {
        if (change.time) lateTime = change.time;
        if (change.enabled != null) lateOn = change.enabled;
    }
    const [lh, lm] = lateTime.split(':').map(Number);
    const lateBody = t(late === 'drink' ? 'nm_late_rem_drink_body' : 'nm_late_rem_eat_body').replace('{kcal}', nmFmt(nmLateKcal(late))).slice(0, 300);
    rows.push({
        user_id: currentUserId, position: latePos, slot: 'late', time: lateTime,
        enabled: (late === 'eat' || late === 'drink') && lateOn && !nmNoTimesSaved(),
        title: t(late === 'drink' ? 'nm_late_rem_drink_title' : 'nm_late_rem_eat_title').slice(0, 160),
        body: lateBody, today_body: lateBody, today_date: today,
        last_sent_date: lh * 60 + lm <= nowMin ? today : (prevLate.last_sent_date || null),
    });
    const sig = JSON.stringify(rows);
    if (sig === nmReminderSig && !change) return;
    const stale = nmReminders.some(r => r.position > latePos);
    const { data, error } = await supabaseClient.from('new_me_reminders').upsert(rows.map(r => ({ ...r, updated_at: new Date().toISOString() })), { onConflict: 'user_id,position' }).select();
    if (error) { if (change) showAppToast(t('nm_save_error'), 'error'); return; }
    // back from 5 meals to 4: the place after the evening is no longer used (never two evening reminders)
    if (stale) await supabaseClient.from('new_me_reminders').delete().eq('user_id', currentUserId).gt('position', latePos);
    nmReminders = data || rows;
    nmReminderSig = sig;
}
function nmNotifyState() {
    if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) return 'unsupported';
    return Notification.permission;
}
function nmRenderReminders(body) {
    if (!body || nmView !== 'reminders') return;
    const on = !!nmProfile.reminders_on;
    const perm = nmNotifyState();
    const order = nmOrder();
    const hiddenSlots = nmHiddenSlots();
    const late = nmLateChoice();
    const lateRow = nmLateRow();
    // ⏰ בלי שעות - אין תזכורות; שורה אחת וכפתור לשעות האוכל במקום הרשימה
    if (nmNoTimesSaved()) {
        body.innerHTML = `
        <div class="nm-card nm-notimes-card">
            <p class="nm-notimes-text">⏰ ${nmEsc(t('nm_no_times_rem'))}</p>
            <button type="button" class="nm-chip" onclick="nmOpenMealTimes()">🕐 ${nmEsc(t('nm_times_title'))}</button>
        </div>
        <div class="nm-card nm-late-card">
            <div class="nm-slot-name">🌙 ${nmEsc(t('nm_late_title'))}</div>
            ${nmLateChoicesHtml(late, 'nmSetLateChoice')}
            ${nmLatePicksHtml(late, 'day')}${nmBudgetBoxHtml(nmGoal(), late)}
        </div>`;
        return;
    }
    body.innerHTML = `
        <div class="nm-card">
            <label class="nm-switch-row">
                <span><b>${nmEsc(t('nm_rem_toggle'))}</b><span class="nm-fine">${nmEsc(t('nm_rem_toggle_sub'))}</span></span>
                <input type="checkbox" class="nm-switch" ${on ? 'checked' : ''} onchange="nmToggleReminders(this.checked)">
            </label>
            ${on && perm !== 'granted' ? `
            <div class="nm-soft-warn nm-rem-perm">
                ${nmEsc(t(perm === 'denied' ? 'settings_notifications_status_denied' : perm === 'unsupported' ? 'settings_notifications_status_unsupported' : 'nm_rem_need_permission'))}
                ${perm === 'default' ? `<button type="button" class="nm-chip" onclick="nmEnableNotifications()">${nmEsc(t('settings_notifications_btn_enable'))}</button>` : ''}
            </div>` : ''}
        </div>
        <div class="nm-card nm-rem-list${on ? '' : ' is-off'}">
            ${order.map((slot, i) => hiddenSlots.includes(slot) ? '' : `
                <div class="nm-rem-row">
                    <div class="nm-rem-text"><b>${nmEsc(nmSlotName(slot))}</b><span>${nmEsc(nmItemShort(nmItemInfo(nmPermanentKey(slot))))}</span></div>
                    ${nmTimeBtnHtml('rem-' + i, nmSlotReminderTime(slot), nmSlotName(slot), v => nmQueueReminderTime(i, v), !on)}
                    <input type="checkbox" class="nm-switch" ${nmSlotReminderEnabled(slot) ? 'checked' : ''} onchange="nmSetReminderEnabled(${i}, this.checked)" ${on ? '' : 'disabled'} aria-label="${nmEsc(nmSlotName(slot))}">
                </div>`).join('')}
        </div>
        <div class="nm-card nm-late-card">
            ${late && !nmLateEditing ? `
            <div class="nm-late-head">
                <div class="nm-slot-name">🌙 ${nmEsc(t('nm_late_title'))}</div>
                <button type="button" class="nm-chip" onclick="nmEditLateChoice()">${nmEsc(t('nm_late_change'))}</button>
            </div>
            ${late === 'none' ? `<div class="nm-late-picked">${nmEsc(nmLateLabel('none'))}</div>` : ''}` : `
            <div class="nm-slot-name">🌙 ${nmEsc(t('nm_late_title'))}</div>
            ${nmLateChoicesHtml(late, 'nmSetLateChoice')}`}
            ${nmLatePicksHtml(late, 'day')}${nmBudgetBoxHtml(nmGoal(), late)}
            ${late === 'eat' || late === 'drink' ? `
            <div class="nm-rem-row${on ? '' : ' is-off'}">
                <div class="nm-rem-text"><b>${nmEsc(nmLateLabel(late))}</b><span>${nmEsc(t(late === 'eat' ? 'nm_late_row_eat' : 'nm_late_row_drink').replace('{kcal}', nmFmt(nmLateKcal(late))))}</span></div>
                ${nmTimeBtnHtml('rem-late', nmLateTime(), nmLateLabel(late), v => nmQueueReminderTime('late', v), !on)}
                <input type="checkbox" class="nm-switch" ${lateRow && lateRow.enabled === false ? '' : 'checked'} onchange="nmSetReminderEnabled('late', this.checked)" ${on ? '' : 'disabled'} aria-label="${nmEsc(nmLateLabel(late))}">
            </div>` : ''}
        </div>`;
}
async function nmToggleReminders(on) {
    nmProfile.reminders_on = on;
    const { error } = await supabaseClient.from('new_me_profile').update({ reminders_on: on, updated_at: new Date().toISOString() }).eq('user_id', currentUserId);
    if (error) { nmProfile.reminders_on = !on; showAppToast(t('nm_save_error'), 'error'); nmRenderReminders(document.getElementById('nm-view-body')); return; }
    if (on) {
        await nmSyncReminders({});
        // הדלקה מפורשת של תזכורות = רוצים התראות; גם אם ההתראות הושתקו בהגדרות, מחזירים את המנוי
        try { localStorage.setItem('weekwise_notifications_enabled', 'true'); } catch { /* ok */ }
        if (nmNotifyState() === 'default') await nmEnableNotifications();
        else if (nmNotifyState() === 'granted' && typeof registerPushNotifications === 'function') registerPushNotifications();
    }
    showAppToast(t(on ? 'nm_rem_on_toast' : 'nm_rem_off_toast'));
    nmRenderReminders(document.getElementById('nm-view-body'));
}
async function nmEnableNotifications() {
    if (typeof requestNotificationPermissionFromSettings === 'function') await requestNotificationPermissionFromSettings();
    if (nmView === 'reminders') nmRenderReminders(document.getElementById('nm-view-body'));
}
async function nmSetReminderTime(i, value) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value || '')) return;
    await nmSyncReminders({ pos: i, time: value });
    showAppToast(t('nm_rem_saved'));
}
async function nmSetReminderEnabled(i, on) {
    await nmSyncReminders({ pos: i, enabled: on });
}

// ---------- PDF / הגדרות ----------
async function nmOpenPdf(btn) {
    // מספר משלך - בלי PDF (הוא בנוי רק ל-1,300 / 1,500)
    if (!nmPdfEnabled()) return;
    // חלון נפתח מיד (בתוך אירוע הלחיצה) כדי שדפדפנים לא יחסמו אותו כחלון קופץ
    const win = window.open('', '_blank');
    showAppToast(t('nm_pdf_opening'));
    try {
        const { data: sessionData } = await supabaseClient.auth.getSession();
        const token = sessionData && sessionData.session ? sessionData.session.access_token : null;
        const res = await fetch(`${SUPABASE_URL}/functions/v1/new-me-pdf-url`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ lang: currentLang }),
        });
        const result = await res.json().catch(() => ({}));
        if (!res.ok || !result.url) throw new Error('no url');
        if (win) win.location.href = result.url; else window.location.href = result.url;
    } catch {
        if (win) win.close();
        showAppToast(t('nm_pdf_error'), 'error');
    }
}

// "המסלול שלך": לכל החיים, או חודשי - מתי מתחדש / עד מתי פתוח אחרי ביטול, ניהול המנוי
// (ה-Portal של Lemon Squeezy: ביטול, אמצעי תשלום) ומעבר ל"לכל החיים" (החודשי נעצר לבד - ר' webhook)
function nmBillingHtml() {
    if (typeof isDevSuperuserAccount !== 'undefined' && isDevSuperuserAccount) {
        return `<div class="nm-settings-block nm-bill"><div class="nm-slot-name">${nmEsc(t('nm_bill_title'))}</div><div class="nm-bill-status">${nmEsc(t('settings_sub_status_dev'))}</div></div>`;
    }
    const b = (typeof newMeBilling !== 'undefined' && newMeBilling) || {};
    const day = iso => (iso ? nmLongDate(getLocalDateString(new Date(iso))) : '');
    let status = `⭐ ${t('nm_bill_life')}`;
    let actions = '';
    if (b.plan === 'monthly') {
        if (b.status === 'cancelled') status = t('nm_bill_monthly_ends').replace('{date}', day(b.endsAt));
        else if (b.status === 'past_due' || b.status === 'unpaid') status = t('nm_bill_monthly_issue');
        else status = b.renewsAt ? t('nm_bill_monthly_renews').replace('{date}', day(b.renewsAt)) : t('nm_plan_monthly');
        actions = `
            <button type="button" class="nm-row-btn" onclick="openLemonSqueezyPortal('new_me')">💳 ${nmEsc(t('nm_bill_manage'))}</button>
            <button type="button" class="nm-row-btn nm-bill-upgrade" onclick="submitNewMePurchase(this, 'life')">⭐ ${nmEsc(t('nm_bill_upgrade').replace('{price}', NEW_ME_PRICES.life))}</button>
            <p class="nm-fine">${nmEsc(t('nm_bill_upgrade_note'))}</p>`;
    }
    return `
        <div class="nm-settings-block nm-bill">
            <div class="nm-slot-name">${nmEsc(t('nm_bill_title'))}</div>
            <div class="nm-bill-status">${nmEsc(status)}</div>
            ${actions}
        </div>`;
}

function nmRenderSettings(body) {
    const prg = typeof nmcPreg === 'function' && nmcPreg();
    const customOrder = nmOrder().join(',') !== nmDefaultOrder(nmThreeMode()).join(',');
    body.innerHTML = `
        ${nmBillingHtml()}
        <div class="nm-settings-block">
            <div class="nm-slot-name">${nmEsc(t('nm_settings_plan'))}</div>
            ${typeof nmcPregSwitchHtml === 'function' ? nmcPregSwitchHtml() : ''}
            <div class="nm-plan-cards${prg ? ' is-preg' : ' is-3'}">
                ${prg ? nmcPregCardHtml(nmIsCustomGoal() && nmcIsPregGoal(nmProfile.kcal_goal), 'nmSettingsSetPreg()') : [1300, 1500].map(p => `
                    <button type="button" class="nm-plan-card${!nmIsCustomGoal() && nmProfile.plan === p ? ' selected' : ''}" onclick="nmChangePlan(${p})">
                        <span class="nm-plan-num">${nmFmt(p)}</span>
                        <span class="nm-plan-unit">${nmEsc(t('calories_unit'))}</span>
                    </button>`).join('')}
                ${nmGainCardHtml(nmIsCustomGoal() && nmIsGain(nmProfile.kcal_goal), 'nmSettingsSetGain()')}
                ${nmCustomPlanCardHtml(nmIsCustomGoal() && !nmIsGain(nmProfile.kcal_goal) && !(prg && nmcIsPregGoal(nmProfile.kcal_goal)), nmProfile.kcal_goal, "nmOpenCustomGoal('settings')")}
            </div>
            ${typeof nmcPregChipHtml === 'function' ? `<div class="nm-chip-row nmc-preg-row">${nmcPregChipHtml('settings')}</div>` : ''}
            ${prg ? nmcPregNoteHtml() : nmPlanCareHtml()}
        </div>
        <div class="nm-settings-block">
            <div class="nm-slot-name">${nmEsc(t('nm_free_day_settings'))}</div>
            ${nmFreeDayChipsHtml(nmFreeWeekday() == null ? -1 : nmFreeWeekday(), 'nmSetFreeDay', true)}
        </div>
        <div class="nm-settings-block">
            <label class="nm-field"><span>${nmEsc(t('nm_q_full_name'))}</span>
                <input type="text" id="nm-settings-name" maxlength="60" autocomplete="name" value="${nmEsc(nmProfile.cert_name || '')}" placeholder="${nmEsc(t('nm_cert_name_ph'))}" onchange="nmSaveFullName(this)"></label>
        </div>
        <button type="button" class="nm-row-btn" onclick="nmStartTour()">🧭 ${nmEsc(t('nm_settings_tour'))}</button>
        <button type="button" class="nm-row-btn" onclick="nmStartMenuQuiz('settings')">🍽️ ${nmEsc(t('nm_q_menu_title'))}</button>
        <button type="button" class="nm-row-btn" onclick="nmOpenMagicPicker(false)">🎨 ${nmEsc(t('nm_settings_colors'))}</button>
        <button type="button" class="nm-row-btn" onclick="nmOpenMealTimes()">🕐 ${nmEsc(t('nm_times_title'))}</button>
        <button type="button" class="nm-row-btn" onclick="nmOpenMealNames()">🏷️ ${nmEsc(t('nm_names_title'))}</button>
        <button type="button" class="nm-row-btn" onclick="nmGo('reminders')">⏰ ${nmEsc(t('nm_tile_reminders'))}</button>
        <button type="button" class="nm-row-btn" onclick="nmCheckRoutineMeals(true)">🍽️ ${nmEsc(t('nm_settings_routine'))}</button>
        ${nmDiaryMenuRowHtml()}
        ${customOrder ? `<button type="button" class="nm-row-btn" onclick="nmSaveOrder(nmDefaultOrder(nmThreeMode())); nmGo('settings')">↺ ${nmEsc(t('nm_order_reset'))}</button>` : ''}
        <button type="button" class="nm-row-btn" onclick="nmStartQuiz(true); renderNewMe()">📝 ${nmEsc(t('nm_settings_retake'))}</button>
        <details class="nm-row-details">
            <summary>⚕️ ${nmEsc(t('nm_settings_disclaimer'))}</summary>
            ${nmDisclaimerHtml()}
        </details>
        ${nmDevKeysSlotHtml()}`;
    if (nmDevKeysSlotHtml() && typeof roomRenderDevKeys === 'function') {
        if (typeof roomLoaded !== 'undefined' && !roomLoaded && typeof roomLoad === 'function') roomLoad().then(roomRenderDevKeys);
        else roomRenderDevKeys();
    }
}
// 🔑 רק למפתחת (לפי בקשה מפורשת, 2026-10-14: "כפתור קטן בהגדרות של המשחק החדש רק לי כמפתחת לפתוח אתגרים המנעול שיש
// לי עכשיו רק שם"): + מפתח כמו אחרי אתגר, − סוגר אותו. רק כאן - לא במסדרון ולא בעולמות (ר' roomRenderDevKeys)
function nmDevKeysSlotHtml() { return typeof roomIsDev === 'function' && roomIsDev() ? '<div class="nm-settings-block nm-dev-keys-slot"></div>' : ''; }

async function nmSaveFullName(input) {
    const name = String(input.value || '').trim().slice(0, 60);
    if (name.length < 2) { showAppToast(t('nm_q_full_name_missing'), 'error'); input.value = nmProfile.cert_name || ''; return; }
    const { error } = await supabaseClient.from('new_me_profile').update({ cert_name: name, updated_at: new Date().toISOString() }).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    nmProfile.cert_name = name;
    showAppToast(t('nm_name_saved'));
}

// ---------- סיור קטן ב-New Me (לפי בקשה מפורשת: "סיור קטן בפני עצמו אחרי שמשלמים") ----------
// אותו מנגנון של הסיור באפליקציה (הדגשה + כרטיס הסבר), על המסך של New Me. נפתח לבד פעם אחת -
// אחרי הרכישה והשאלון (או בכניסה הראשונה של מי שכבר רכש/ה), ומההגדרות של New Me בכל רגע
// הסיור במשחק (לפי בקשה מפורשת, 2026-10-14: "תשנה את הסיור לגמרי בNEW ME ברגע שאתה מסיים"): הפס העליון, המשימה הבאה,
// ✓ אכלתי, הכלים שבצדדים, התיק הקסום (ובתוכו מפת העולם, מ-2026-10-20), הדמות (Me) ודלת 1 לחדר
const NEW_ME_TOUR_STEPS = [

    { id: 'nm_top', ch: 'newme', ctx: 'newme', icon: '⭐', target: '#nm-hud .nmg-top', titleKey: 'nm_tour_top_title', text: 'nm_tour_top_text', optional: true },
    { id: 'nm_quest', ch: 'newme', ctx: 'newme', icon: '🍽️', target: '#nm-hud .nmg-quest', titleKey: 'nm_tour_quest_title', text: 'nm_tour_quest_text', optional: true },

    { id: 'nm_week', ch: 'newme', ctx: 'newme', icon: '🌱', target: '#nm-hud .nmg-week', titleKey: 'nm_week_ch_label', text: 'nm_tour_week_text', optional: true },
    { id: 'nm_bag', ch: 'newme', ctx: 'newme', icon: '🎒', target: '#nm-hud .nmg-bagit', titleKey: 'nm_tour_bag_title', text: 'nm_tour_bag_text', optional: true },
    { id: 'nm_room', ch: 'newme', ctx: 'newme', icon: '🗝️', target: '#new-me-root .nmh-door[data-door="1"]', titleKey: 'room_title', text: 'room_tour_text', optional: true },
];
function nmTourSeen() { try { return localStorage.getItem('weekwise_nm_tour_seen') === '1'; } catch { return true; } }
// הסיור קצר וממוקד (לפי בקשה מפורשת, 2026-10-20: "הסיור שיהיה יותר קצר הסברים קצרים וממוקדים יותר"): בלי "ברוכים הבאים"
// (Me1 כבר קיבל את הפנים) ובלי "בצד". איפה עצרו נשמר במכשיר - אם יוצאים באמצע, בכניסה הבאה Me1 שואל אם ממשיכים
const NM_TOUR_AT_KEY = 'weekwise_nm_tour_at';
function nmTourPending() { try { return !!localStorage.getItem(NM_TOUR_AT_KEY); } catch { return false; } }
function nmTourTrack(step) { if (step && NEW_ME_TOUR_STEPS.includes(step)) { try { localStorage.setItem(NM_TOUR_AT_KEY, step.id); } catch { /* פרטי */ } } }
// שלבים שהוסרו מהסיור: מי שעצר באחד מהם ממשיך מהשלב שבא אחריו (ולא מתחיל מההתחלה)
const NM_TOUR_MOVED = { nm_welcome: 'nm_top', nm_rails: 'nm_week', nm_me: 'nm_room' };
function nmStartTour(startId) {
    if (startId && NM_TOUR_MOVED[startId]) startId = NM_TOUR_MOVED[startId];
    try { localStorage.setItem('weekwise_nm_tour_seen', '1'); localStorage.setItem(NM_TOUR_AT_KEY, startId || 'start'); } catch {}
    // השלבים נבחרים לפי מה שמוצג במסך הראשי של New Me - חוזרים אליו קודם (למשל כשנפתח מההגדרות)
    if (nmView !== 'home') nmGo('home');
    // בסוף הסיור (במקום כרטיס הסיום) - Me1 עם הלב: "נעשה את הדרך הזו ביחד" (לפי בקשה מפורשת, 2026-10-20)
    if (typeof openAppTour === 'function') openAppTour(true, () => {
        try { localStorage.removeItem(NM_TOUR_AT_KEY); } catch {}
        if (typeof nm1Heart === 'function') nm1Heart();
        // 📅 after the first questionnaire: where the menu is in the day (waits for Me1's heart to close)
        nmQueueRoutineTour();
    }, { steps: NEW_ME_TOUR_STEPS, keepScreen: true, startId: startId && startId !== 'start' ? startId : null });
}
function nmMaybeAutoTour() {
    if (nmTourSeen() || nmView !== 'home' || nmQuiz) return;
    try { localStorage.setItem('weekwise_nm_tour_seen', '1'); } catch {}
    nmQueueTour();
}
// מחכים שחגיגת הישג (אם קופצת) או רגע של Me1 ייסגרו, ושהמסך של New Me עדיין פתוח
function nmQueueTour() {
    let tries = 0;
    const attempt = () => {
        const sec = document.getElementById('new-me-section');
        if (!sec || !sec.classList.contains('active-tab') || nmView !== 'home' || (typeof appTourActive !== 'undefined' && appTourActive)) return;
        if (document.querySelector('.nm-sheet-overlay, .nm1-stage') && ++tries < 40) { setTimeout(attempt, 500); return; }
        nmStartTour();
    };
    setTimeout(attempt, 700);
}

// goal = מספר משלך (קלוריות אחרות); 1,300 / 1,500 בלי goal מוחקים אותו. מחזיר true כשנשמר (או שאין מה לשנות)
async function nmChangePlan(p, goal) {
    const g = nmGoalOk(goal) && Math.round(Number(goal)) !== p ? Math.round(Number(goal)) : null;
    if (nmProfile.plan === p && (nmIsCustomGoal() ? Number(nmProfile.kcal_goal) : null) === g) return true;
    const old = nmProfile.plan;
    // החלפה קבועה מהתוכנית הקודמת עוברת לאותה מנה בתוכנית החדשה (המנות מותאמות לתוכנית)
    const updates = { plan: p, kcal_goal: g, updated_at: new Date().toISOString() };
    if (old !== p) NEW_ME_SLOTS.forEach(slot => {
        const it = nmParseItem(nmProfile['choice_' + slot]);
        if (it && it.plan === old) updates['choice_' + slot] = it.slot === nmSrcSlot(slot) ? it.opt : nmItemKey(p, it.slot, it.opt);
    });
    const { error } = await supabaseClient.from('new_me_profile').update(updates).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return false; }
    Object.assign(nmProfile, updates);
    await nmSyncCalorieGoal();
    showAppToast(t('nm_plan_changed_toast'));
    nmRenderView(nmRoot());
    if (nmProfile.reminders_on) nmSyncReminders();
    return true;
}

// ---------- "דגשי תזונה": כרטיסי סטורי (אחד לכל נושא, איור + נקודה מרכזית) ----------
// הקשה בצד הקריאה / החלקה / חיצים עוברים כרטיס. 3 הטיפים של התוכנית (מה-PDF) נכנסו לכאן
// 📜 טיפ של השבוע (בחירתה 2026-12-19): הכרטיסים נפתחים אחד בכל שבוע מתחילת התוכנית (26 טיפים = 26 שבועות). Sky מביא את
// החדש במסדרון, ואחרי הקריאה המפה נפתחת ומראה אותו נדלק על השביל. מה שעוד סגור - בתיק › התפריט עם מנעול וכמה ימים נשארו.
// כשכולם נפתחו - כל הכתבה פתוחה בתיק, כמו קודם. כמה כבר הובאו נשמר בחשבון (sync-prefs), כדי שלא יחזור במכשיר אחר
// 12-21: + measure, love (early – weighing matters most in the first weeks), plate, ifthen, screen, feel (at the end)
const NM_TIPS = ['tip_water', 'measure', 'love', 'tip_hunger', 'tip_veggies', 'slow', 'tip_personal', 'tip_spread', 'tip_pita', 'tip_salad', 'bowl', 'raw', 'pot', 'after', 'prep', 'shop', 'weekly', 'sleep', 'out', 'estimate', 'control', 'event', 'plate', 'ifthen', 'screen', 'feel'];
const NEW_ME_STORIES = ['cover', ...NM_TIPS, 'outro'];
// nmTipsWeek = the real week; nmTipsOpen = what is open to read (all of them with the dev account's "everything open")
function nmTipsWeek() { return Math.max(1, Math.min(NM_TIPS.length, Math.floor(nmDaysBetween(nmStartDay(), getLocalDateString()) / 7) + 1)); }
function nmTipsOpen() { return typeof devOpenAll === 'function' && devOpenAll() ? NM_TIPS.length : nmTipsWeek(); }
function nmTipOpensIn(j) { return Math.max(1, nmDaysBetween(getLocalDateString(), nmAddDays(nmStartDay(), j * 7))); }
function nmTipOpensText(j) { const n = nmTipOpensIn(j); return n === 1 ? t('nm_tip_opens_one') : t('nm_tip_opens_many').replace('{n}', nmFmt(n)); }
function nmTipsSeenKey() { return `weekwise_nm_tips_seen_${currentUserId}`; }
function nmTipsSeen() { try { return Number(localStorage.getItem(nmTipsSeenKey())) || 0; } catch { return 0; } }
function nmSetTipsSeen(n) { try { if (n > nmTipsSeen()) localStorage.setItem(nmTipsSeenKey(), String(n)); } catch { /* not important */ } }
function nmTipHasNew() { return !!nmProfile && nmTipsWeek() > nmTipsSeen(); }
// מגילה מצוירת (המסדרון, המפה, הרשימה) - בלי אימוג'י
const NM_SCROLL_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="7" y="6" width="18" height="20" rx="2" fill="#fbecc9" stroke="#b8863b" stroke-width="1.6"/><rect x="4.5" y="4" width="23" height="5" rx="2.5" fill="#f3d79a" stroke="#b8863b" stroke-width="1.6"/><rect x="4.5" y="23" width="23" height="5" rx="2.5" fill="#f3d79a" stroke="#b8863b" stroke-width="1.6"/><path d="M11 13.5h10M11 17h8M11 20.5h9" fill="none" stroke="#b8863b" stroke-width="1.4" stroke-linecap="round"/></svg>';
const NM_LOCK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
// במסדרון: המגילה מרחפת ממש מעל הראש של Sky עד שקוראים אותה, וזזה איתו לכל מקום (בקשתה 2026-12-19: "שהמגילה תהיה
// יותר קרובה לSKY לא משנה איפה הוא עומד (או מרחף)") - לפי הגודל שלו בעומק המסדרון ולפי הצורה שלו (איפה הציור מתחיל בתיבה)
function nmTipAnchor(p) {
    const W = typeof NMG_ME_W !== 'undefined' ? NMG_ME_W : 124, H = typeof NMG_ME_H !== 'undefined' ? NMG_ME_H : 150;
    const s = (typeof nmgMeScale === 'function' ? nmgMeScale(p.y) : 1) * (0.9 + (typeof nmgGrowLevel === 'function' ? nmgGrowLevel() : 1) * 0.1);
    let top = 0;
    try { const E = NMG_EYES[nmgShownStage().n]; if (E) { const [w, h] = E.size; top = H - h * Math.min(W / w, H / h); } } catch { /* the whole box */ }
    const oy = p.y - H / 2 + H * 0.8;
    const head = oy - (oy - (p.y - H / 2 + top)) * s;
    return { x: Math.max(64, Math.min(NMH_W - 64, p.x)), y: Math.max(120, head + 6) };
}
// ...and never over the buttons on the side (כל היום / אתגרים / המסע שלי): then it moves sideways, still beside his head
function nmTipFollow(p) {
    const b = document.querySelector('#new-me-root .nmh-weektip');
    const hall = b && b.closest('.nmh');
    if (!b || !hall) return;
    const a = nmTipAnchor(p);
    let x = a.x;
    const hr = hall.getBoundingClientRect();
    if (hr.width > 0) {
        const k = NMH_W / hr.width, half = b.offsetWidth * k / 2, h = b.offsetHeight * k + 8;
        document.querySelectorAll('.nmg-rail').forEach(rail => {
            const r = rail.getBoundingClientRect();
            if (!r.width) return;
            const L = (r.left - hr.left) * k, R = (r.right - hr.left) * k, T = (r.top - hr.top) * k, B = (r.bottom - hr.top) * k;
            if (a.y - h > B || a.y < T || x + half < L || x - half > R) return;
            x = (L + R) / 2 < NMH_W / 2 ? R + half + 4 : L - half - 4;
        });
        x = Math.max(half + 4, Math.min(NMH_W - half - 4, x));
    }
    b.style.left = nmhX(x);
    b.style.top = nmhY(a.y);
}
// 🌙 הדף של הטיפ = שמי לילה וירח (בחירתה 2026-12-19, "ב"): כוכבים קטנים ושלושה נצנוצים מנצנצים, והציור בתוך ירח
const NM_TIP_STARS = (() => {
    let seed = 7, dots = '';
    const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 46; i++) dots += `<circle cx="${(r() * 300).toFixed(1)}" cy="${(r() * 560).toFixed(1)}" r="${(0.5 + r() * 1.2).toFixed(2)}" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`;
    const sp = (x, y, s, d) => `<path class="nm-tip-tw" style="animation-delay:${d}s" d="M${x} ${y - s}Q${x + s * 0.18} ${y - s * 0.18} ${x + s} ${y}Q${x + s * 0.18} ${y + s * 0.18} ${x} ${y + s}Q${x - s * 0.18} ${y + s * 0.18} ${x - s} ${y}Q${x - s * 0.18} ${y - s * 0.18} ${x} ${y - s}z"/>`;
    return `<svg class="nm-story-stars" viewBox="0 0 300 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><g fill="#fff">${dots}</g><g fill="#fff6d6">${sp(40, 70, 4, 0)}${sp(262, 120, 3, 0.9)}${sp(30, 300, 2.6, 1.4)}</g></svg>`;
})();
function nmTipHallHtml() {
    // no new tip → Sky's own thought bubble (nm-ai.js: the evening summary from 19:30, or "I remembered something")
    // the talk with Sky every two weeks comes before the week's scroll (the scroll waits in the map and the list too)
    if (!nmTipHasNew() || (typeof nskDue === 'function' && nskDue())) return typeof naiSkyBubbleHtml === 'function' ? naiSkyBubbleHtml() : '';
    const a = nmTipAnchor((typeof nmgMePos !== 'undefined' && nmgMePos) || (typeof NMG_ME_HOME !== 'undefined' ? NMG_ME_HOME : { x: 195, y: 595 }));
    return `<button type="button" class="nmh-weektip" style="left:${nmhX(a.x)};top:${nmhY(a.y)}" onclick="nmOpenWeekTip()"><span class="nmh-weektip-ic">${NM_SCROLL_SVG}</span><span class="nmh-weektip-t">${nmEsc(t('nm_tip_week_label'))}</span></button>`;
}
function nmOpenWeekTip() {
    const j = nmTipsWeek() - 1;
    nmOpenStories({ week: j, onClose: () => {
        nmSetTipsSeen(j + 1);
        document.querySelectorAll('.nmh-weektip').forEach(b => b.remove());
        // Sky מראה שהטיפ נדלק במפה
        if (typeof wmOpen === 'function') wmOpen({ tip: j });
    } });
}
// בתיק › התפריט: כל הטיפים - הפתוחים נפתחים בנגיעה, הסגורים עם מנעול וכמה ימים נשארו
function nmOpenTipsList() {
    const open = nmTipsOpen();
    const rows = NM_TIPS.map((k, j) => j < open
        ? `<li><button type="button" class="nm-tips-row" data-j="${j}"><svg class="nm-story-art nm-tips-art" viewBox="0 0 160 160" aria-hidden="true">${NEW_ME_STORY_ART[k] || NEW_ME_STORY_ART.cover}</svg><span class="nm-tips-num"><bdi dir="ltr">${nmFmt(j + 1)}</bdi></span><span class="nm-tips-t">${nmEsc(nmStoryContent(k).title)}</span></button></li>`
        : `<li><div class="nm-tips-row is-locked"><span class="nm-tips-lock">${NM_LOCK_SVG}</span><span class="nm-tips-num"><bdi dir="ltr">${nmFmt(j + 1)}</bdi></span><span class="nm-tips-t">${nmEsc(nmTipOpensText(j))}</span></div></li>`).join('');
    const ov = nmOpenSheet(`
        <h4 class="nm-tips-h"><span class="nm-tips-h-ic">${NM_SCROLL_SVG}</span>${nmEsc(t('nutrition_daily_tile_title'))}</h4>
        <p class="nm-tips-sub">${nmEsc(t('nm_tips_count').replace('{n}', nmFmt(open)).replace('{total}', nmFmt(NM_TIPS.length)))}</p>
        <button type="button" class="nm-btn-primary nm-tips-read" data-read>${nmEsc(t('nm_tips_read'))}</button>
        <ol class="nm-tips-list">${rows}</ol>
        <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('close_btn'))}</button>`, 'nm-tips-sheet');
    ov.querySelector('[data-read]').addEventListener('click', () => { ov.remove(); nmOpenStories({ start: true }); });
    ov.querySelectorAll('.nm-tips-row[data-j]').forEach(b => b.addEventListener('click', () => { ov.remove(); nmOpenStories({ at: +b.dataset.j }); }));
}
// 🥒 רעב בין הארוחות (בקשה מפורשת 2026-12-01, סעיף 20: "לחתוך ירקות ולשבת לאכול / לשתות מים / קפה על בסיס מים -
// לשים הצעות אלה בנוריש"): כפתור מתחת לתפריט של היום שפותח את שלושת הטיפים, וגם כרטיס ב"דגשי תזונה"
const NM_HUNGER_TIPS = [['🥒', 'nm_hunger_veg'], ['💧', 'nm_hunger_water'], ['☕', 'nm_hunger_coffee']];
function nmOpenHunger() {
    nmOpenSheet(`
        <h4>🥒 ${nmEsc(t('nm_hunger_title'))}</h4>
        <ul class="nm-hunger-list">${NM_HUNGER_TIPS.map(([icon, key]) => `<li><span class="nm-hunger-ic" aria-hidden="true">${icon}</span><span>${nmEsc(t(key))}</span></li>`).join('')}</ul>
        ${typeof naiHungerBtnHtml === 'function' ? naiHungerBtnHtml() : ''}
        <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('close_btn'))}</button>`, 'nm-hunger-sheet');
}

// ---------- 🍽️ hunger before a meal (idea 1 of the guidance ideas page, her pick 2026-12-21) ----------
// After ✓ on a meal the card asks once "how hungry was it before?" (the 5 faces of the evening check-in; ✕ = not this
// time). Saved in the account (sync-prefs, last 35 days). After a week with enough answers Sky brings it once a week
// (a bubble in the hall): before which meal hunger is highest or lowest, with one small idea. All computed here, no AI.
// The same card is on the month screen (this month), with the switch that stops the question
const NM_HB_DAYS = 14, NM_HB_KEEP = 35;
const NM_HB_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 22a11 11 0 0 1 22 0" fill="none" stroke="#efe6ff" stroke-width="5" stroke-linecap="round"/><path d="M5 22a11 11 0 0 1 4.1-8.5" fill="none" stroke="#8fd9b8" stroke-width="5" stroke-linecap="round"/><path d="M12.2 11.7a11 11 0 0 1 7.6 0" fill="none" stroke="#f6d27a" stroke-width="5"/><path d="M23.1 13.6A11 11 0 0 1 27 22" fill="none" stroke="#c39af0" stroke-width="5" stroke-linecap="round"/><path d="M16 22l4.6-6.6" stroke="#6b4a9e" stroke-width="2.2" stroke-linecap="round"/><circle cx="16" cy="22" r="2.6" fill="#6b4a9e"/></svg>';
let nmHbEditing = null;
function nmHbKey() { return `weekwise_nm_hunger_${currentUserId}`; }
function nmHbData() {
    try {
        const v = JSON.parse(localStorage.getItem(nmHbKey()) || 'null');
        if (v && typeof v === 'object') { if (!v.d || typeof v.d !== 'object') v.d = {}; return v; }
    } catch { /* a fresh one */ }
    return { d: {} };
}
function nmHbStore(v) {
    const cut = nmAddDays(getLocalDateString(), -NM_HB_KEEP);
    Object.keys(v.d).forEach(ds => { if (ds < cut) delete v.d[ds]; });
    try { localStorage.setItem(nmHbKey(), JSON.stringify(v)); } catch { /* not important */ }
}
function nmHbOn() { return !nmHbData().off; }
function nmHbSetOn(on) { const v = nmHbData(); if (on) delete v.off; else v.off = 1; nmHbStore(v); }
function nmHbGet(slot) { const day = nmHbData().d[getLocalDateString()]; return day ? day[slot] : undefined; }
// val 1–5, 0 = skipped, null = forget (the ✓ was taken off)
function nmHbSet(slot, val) {
    const v = nmHbData(), ds = getLocalDateString();
    if (!v.d[ds]) v.d[ds] = {};
    if (val == null) delete v.d[ds][slot]; else v.d[ds][slot] = val;
    if (!Object.keys(v.d[ds]).length) delete v.d[ds];
    nmHbStore(v);
}
function nmHbRowHtml(slot) {
    if (!nmTodayCheckins[slot] || !nmHbOn()) return '';
    const v = nmHbGet(slot);
    const editing = nmHbEditing === slot;
    if (v === 0 && !editing) return '';
    const faces = NEW_ME_CHECKIN_SCALES.hunger;
    if (v && !editing) return `<div class="nm-hb is-set"><button type="button" class="nm-hb-pill" onclick="nmHbEdit('${slot}')"><span aria-hidden="true">${faces[v - 1]}</span> ${nmEsc(t('nm_hb_before'))}</button></div>`;
    return `
        <div class="nm-hb">
            <div class="nm-hb-head"><span class="nm-hb-q">${nmEsc(t('nm_hb_q'))}</span><button type="button" class="nm-hb-x" onclick="nmHbPick('${slot}', 0)" aria-label="${nmEsc(t('nm_hb_skip'))}" title="${nmEsc(t('nm_hb_skip'))}">✕</button></div>
            <div class="nm-scale nm-hb-scale" role="radiogroup" aria-label="${nmEsc(t('nm_hb_q'))}">${faces.map((e, i) => `<button type="button" role="radio" aria-checked="${v === i + 1}" aria-label="${i + 1}" class="nm-scale-btn${v === i + 1 ? ' on' : ''}" onclick="nmHbPick('${slot}', ${i + 1})">${e}</button>`).join('')}</div>
            <div class="nm-scale-ends"><span>${nmEsc(t('nm_checkin_hunger_low'))}</span><span>${nmEsc(t('nm_checkin_hunger_high'))}</span></div>
        </div>`;
}
function nmHbRefreshRow(slot) {
    const el = document.querySelector(`#nm-menu-list .nm-meal[data-slot="${slot}"] .nm-hb`);
    if (el) el.outerHTML = nmHbRowHtml(slot) || '<div class="nm-hb" hidden></div>';
}
function nmHbPick(slot, val) { nmHbSet(slot, val); nmHbEditing = null; nmHbRefreshRow(slot); }
function nmHbEdit(slot) { nmHbEditing = slot; nmHbRefreshRow(slot); }
// the last 14 days: the average for each meal (3+ answers). Ready = answers on 5+ days, 8+ in all, 2+ meals
function nmHbStats() {
    const d = nmHbData().d, today = getLocalDateString(), from = nmAddDays(today, -(NM_HB_DAYS - 1));
    const per = {};
    let days = 0, n = 0;
    Object.entries(d).forEach(([ds, row]) => {
        if (ds < from || ds > today || !row || typeof row !== 'object') return;
        let any = false;
        Object.entries(row).forEach(([slot, x]) => {
            x = Number(x);
            if (!(x >= 1 && x <= 5)) return;
            (per[slot] = per[slot] || []).push(x);
            any = true; n++;
        });
        if (any) days++;
    });
    const rows = nmOrder().filter(s => per[s] && per[s].length >= 3).map(s => ({ slot: s, avg: per[s].reduce((a, b) => a + b, 0) / per[s].length }));
    return { ready: days >= 5 && n >= 8 && rows.length >= 2, rows };
}
// what the numbers say: the highest / the lowest meal when they really differ, else one line for the whole day
function nmHbSay(st) {
    const sorted = st.rows.slice().sort((a, b) => b.avg - a.avg);
    const hi = sorted[0], lo = sorted[sorted.length - 1];
    const spread = hi.avg - lo.avg >= 0.8;
    // hungry before every meal → one line for the whole day (water, vegetables), not one meal's time
    if (lo.avg >= 3.8) return { lines: [t('nm_hb_all_high')], high: true, time: false };
    const lines = [];
    let high = false;
    if (spread && hi.avg >= 3.5) { lines.push(t('nm_hb_high').replace('{meal}', nmSlotName(hi.slot))); high = true; }
    if (spread && lo.avg <= 2.2) lines.push(t('nm_hb_low').replace('{meal}', nmSlotName(lo.slot)));
    if (!lines.length) lines.push(t('nm_hb_even'));
    return { lines, high, time: lines[0] !== t('nm_hb_even') };
}
function nmHbBarsHtml(st) {
    const faces = NEW_ME_CHECKIN_SCALES.hunger;
    return `<div class="nm-hb-bars">${st.rows.map(r => `
        <div class="nm-hb-bar">
            <span class="nm-hb-name">${nmEsc(nmSlotName(r.slot))}</span>
            <span class="nm-hb-track"><span class="nm-hb-fill" style="width:${Math.round(r.avg / 5 * 100)}%"></span></span>
            <span class="nm-hb-face" aria-hidden="true">${faces[Math.min(4, Math.max(0, Math.round(r.avg) - 1))]}</span>
        </div>`).join('')}</div>`;
}
// Sky's bubble in the hall: once a week, when there is enough to say (nm-ai.js naiSkyBubbleKind)
function nmHbBubbleDue() { const v = nmHbData(); return !v.off && v.seen !== nmWeekStart() && nmHbStats().ready; }
function nmHbOpenSky() {
    const st = nmHbStats();
    const v = nmHbData();
    v.seen = nmWeekStart();
    nmHbStore(v);
    if (!st.ready) return;
    const say = nmHbSay(st);
    const av = typeof naiSkyAvatar === 'function' ? naiSkyAvatar() : '';
    const times = say.time && !(typeof nmNoTimesSaved === 'function' && nmNoTimesSaved());
    const ov = nmOpenSheet(`
        <h4 class="nm-hb-h">${av || `<span class="nm-hb-ic">${NM_HB_SVG}</span>`}<span>${nmEsc(t('nm_hb_title'))}</span></h4>
        <div class="nai-sky-say">${say.lines.map(x => `<p class="nai-answer">${nmEsc(x)}</p>`).join('')}</div>
        ${nmHbBarsHtml(st)}
        <div class="nm-celebrate-actions">
            ${say.high ? `<button type="button" class="nm-btn-ghost" data-hunger>🥒 ${nmEsc(t('nm_hunger_title'))}</button>` : ''}
            ${times ? `<button type="button" class="nm-btn-ghost" data-times>⏰ ${nmEsc(t('nm_tile_reminders'))}</button>` : ''}
            <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('close_btn'))}</button>
        </div>`, 'nm-hb-sheet');
    const h = ov.querySelector('[data-hunger]');
    if (h) h.addEventListener('click', () => { ov.remove(); nmOpenHunger(); });
    const tm = ov.querySelector('[data-times]');
    if (tm) tm.addEventListener('click', () => { ov.remove(); nmGo('reminders'); });
}
// on the month screen (this month only): the same bars, or how much is still missing, and the switch
function nmHbMonthHtml() {
    const st = nmHbStats();
    return `
        <div class="nm-card nm-hb-card">
            <div class="nm-sheet-label"><span class="nm-hb-ic">${NM_HB_SVG}</span> ${nmEsc(t('nm_hb_title'))}</div>
            ${st.ready ? nmHbSay(st).lines.map(x => `<p class="nm-fine nm-hb-line">${nmEsc(x)}</p>`).join('') + nmHbBarsHtml(st) : `<p class="nm-fine">${nmEsc(t('nm_hb_more'))}</p>`}
            <label class="nm-switch-row nm-hb-switch"><span>${nmEsc(t('nm_hb_ask'))}</span><input type="checkbox" class="nm-switch" ${nmHbOn() ? 'checked' : ''} onchange="nmHbSetOn(this.checked)"></label>
        </div>`;
}

// ---------- 🔄 swap of the week (idea 3 of the guidance ideas page, her pick 2026-12-21) ----------
// The same "today only" swap 3+ times in the last two weeks → once a week a small card above the menu offers to make it
// the usual choice (one tap = nmApplySwap 'permanent'). "Not now" hides the card for the week and that swap for 4 weeks.
// Saved in the account (sync-prefs): { w: the week it was answered, no: { 'slot|key': day } }
const NM_SW_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h14l-3.5-3.5"/><path d="M20 16H6l3.5 3.5"/></svg>';
let nmSwCache = null;
function nmSwKey() { return `weekwise_nm_swapweek_${currentUserId}`; }
function nmSwData() { try { const v = JSON.parse(localStorage.getItem(nmSwKey()) || 'null'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } }
function nmSwStore(v) { try { localStorage.setItem(nmSwKey(), JSON.stringify(v)); } catch { /* not important */ } }
// an option of the same meal from the other plan (1,300 ↔ 1,500) counts as the same choice
function nmSwNorm(slot, key) {
    const p = nmParseItem(key);
    return p && p.slot === nmSrcSlot(slot) && p.plan !== nmProfile.plan && nmHasOpt(nmProfile.plan, slot, p.opt) ? nmItemKey(nmProfile.plan, slot, p.opt) : key;
}
async function nmSwFind() {
    const today = getLocalDateString();
    if (nmSwCache && nmSwCache.day === today) return nmSwCache.cand;
    const v = nmSwData();
    let cand = null;
    if (v.w !== nmWeekStart()) {
        const { data } = await supabaseClient.from('new_me_days').select('day, overrides').eq('user_id', currentUserId).gte('day', nmAddDays(today, -13)).lte('day', today);
        const counts = {};
        (data || []).forEach(r => Object.entries(r.overrides || {}).forEach(([slot, key]) => {
            if (!NEW_ME_SLOTS.includes(slot) || !nmValidKey(key)) return;
            const id = `${slot}|${nmSwNorm(slot, key)}`;
            counts[id] = (counts[id] || 0) + 1;
        }));
        const no = v.no || {}, active = nmActiveOrder();
        Object.entries(counts).forEach(([id, n]) => {
            const cut = id.indexOf('|'), slot = id.slice(0, cut), key = id.slice(cut + 1);
            if (n < 3 || !active.includes(slot) || key === nmPermanentKey(slot) || !nmItemInfo(key)) return;
            if (no[id] && nmDaysBetween(no[id], today) < 28) return;
            if (!cand || n > cand.n) cand = { slot, key, n };
        });
    }
    nmSwCache = { day: today, cand };
    return cand;
}
async function nmSwFill() {
    let c = null;
    try { c = await nmSwFind(); } catch { c = null; }
    const el = document.getElementById('nm-sw-slot');
    if (!el) return;
    if (!c || nmSwData().w === nmWeekStart()) { el.innerHTML = ''; return; }
    el.innerHTML = `
        <div class="nm-sw-card" role="group" aria-label="${nmEsc(t('nm_sw_title'))}">
            <div class="nm-sw-eyebrow"><span class="nm-sw-ic">${NM_SW_SVG}</span><span>${nmEsc(t('nm_sw_title'))} · ${nmEsc(nmSlotName(c.slot))}</span></div>
            <p class="nm-sw-line">${nmEsc(t('nm_sw_line').replace('{item}', nmItemShort(nmItemInfo(c.key))).replace('{n}', nmFmt(c.n)))}</p>
            <p class="nm-sw-q">${nmEsc(t('nm_sw_q'))}</p>
            <div class="nm-sw-actions">
                <button type="button" class="nm-btn-primary" onclick="nmSwYes(this)">${nmEsc(t('nm_sw_yes'))}</button>
                <button type="button" class="nm-btn-ghost" onclick="nmSwNo()">${nmEsc(t('nm_sw_no'))}</button>
            </div>
        </div>`;
}
async function nmSwYes(btn) {
    const c = nmSwCache && nmSwCache.cand;
    if (!c) return;
    if (btn) btn.disabled = true;
    nmSwStore({ ...nmSwData(), w: nmWeekStart() });
    nmSwCache = { day: getLocalDateString(), cand: null };
    await nmApplySwap(c.slot, c.key, 'permanent');
}
function nmSwNo() {
    const c = nmSwCache && nmSwCache.cand, today = getLocalDateString();
    const v = nmSwData();
    v.w = nmWeekStart();
    v.no = { ...(v.no || {}) };
    if (c) v.no[`${c.slot}|${c.key}`] = today;
    Object.keys(v.no).forEach(k => { if (nmDaysBetween(v.no[k], today) >= 28) delete v.no[k]; });
    nmSwStore(v);
    nmSwCache = { day: today, cand: null };
    const el = document.getElementById('nm-sw-slot');
    if (el) el.innerHTML = '';
}

// ---------- 🌱 the soft streak (idea 5, her pick 2026-12-21) ----------
// Instead of a run that breaks on one missed day: the good days of this week (Sunday to Saturday) out of 7, with a plant
// that grows a leaf every good day and flowers at 7. A missed day erases nothing, and every Sunday starts a clean week.
// The weekly free day counts (it is part of the plan); today counts once it is already good. Shown in the day chip, the
// game HUD and "My journey" (with the days of the week). nmStreaks stays for the badges and the best run
function nmSoftWeek() {
    const today = getLocalDateString(), ws = nmWeekStart(), start = nmStartDay();
    const days = [];
    for (let i = 0; i < 7; i++) {
        const ds = nmAddDays(ws, i);
        const r = nmStats.find(x => x.day === ds);
        let st = 'past';
        if (ds > today) st = 'future';
        else if (ds < start) st = 'before';
        else if (r && nmIsGoodDay(r)) st = 'good';
        else if (nmIsFreeDay(ds)) st = 'free';
        else if (ds === today) st = 'today';
        days.push({ ds, st });
    }
    return { n: days.filter(d => d.st === 'good' || d.st === 'free').length, days };
}
// the plant: a lavender pot, a leaf for every good day (up to 6), a bud at 6 and a pink flower at 7
function nmPlantSvg(n) {
    n = Math.max(0, Math.min(7, Number(n) || 0));
    const top = 32 - (n ? 5 + n * 3 : 0), leaves = Math.min(n, 6);
    let g = '';
    if (n) {
        g += `<path d="M20 33V${top}" stroke="#5fbf86" stroke-width="1.8" stroke-linecap="round"/>`;
        for (let i = 1; i <= leaves; i++) {
            const y = (32 - (32 - top) * (i / (leaves + 1))).toFixed(1);
            g += i % 2 ? `<path d="M20 ${y}q-7-1.5-9-6.5q6.5-.5 9 6.5z" fill="${i % 4 === 1 ? '#7fd6a0' : '#5fbf86'}"/>` : `<path d="M20 ${y}q7-1.5 9-6.5q-6.5-.5-9 6.5z" fill="${i % 4 === 2 ? '#5fbf86' : '#7fd6a0'}"/>`;
        }
        if (n === 6) g += `<ellipse cx="20" cy="${top}" rx="2.3" ry="3.1" fill="#ff9fd2"/>`;
        if (n === 7) {
            for (let a = 0; a < 5; a++) g += `<circle cx="${(20 + 3.3 * Math.sin(a * 1.2566)).toFixed(2)}" cy="${(top - 3.3 * Math.cos(a * 1.2566)).toFixed(2)}" r="2.6" fill="#ffb3dc"/>`;
            g += `<circle cx="20" cy="${top}" r="2" fill="#ffd88a"/>`;
        }
    } else g += '<ellipse cx="20" cy="30.4" rx="2.4" ry="1.5" fill="#b98a5c"/>';
    return `<svg class="nm-plant" viewBox="0 0 40 48" aria-hidden="true">${g}<rect x="10" y="31" width="20" height="4.2" rx="1.6" fill="#b9a2f0"/><path d="M11.6 35.2h16.8l-2.2 9.4a2 2 0 0 1-2 1.5h-8.4a2 2 0 0 1-2-1.5z" fill="#cdb8ff"/></svg>`;
}
const NM_SS_LEAF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19C5 10 10 5 19 5c0 9-5 14-14 14z" fill="currentColor"/><path d="M5 19l8-8" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/></svg>';
function nmSoftWeekRowHtml(sw) {
    const fmt = new Intl.DateTimeFormat(currentLang, { weekday: 'narrow' });
    return `<div class="nm-ss-week" role="img" aria-label="${nmEsc(t('nm_ss_of').replace('{n}', nmFmt(sw.n)))}">${sw.days.map(d => `
        <span class="nm-ss-d ${d.st}" title="${nmEsc(nmWeekdayName(d.ds))}"><i>${d.st === 'good' ? CHECK_ICON_SVG : d.st === 'free' ? NM_SS_LEAF : ''}</i><small>${nmEsc(fmt.format(nmDate(d.ds)))}</small></span>`).join('')}</div>`;
}

// ---------- 🌱 new food of the week (idea 10, her pick 2026-12-21) ----------
// Once a week one food to taste, from the groups that are liked (nm-likes.js) but not liked yet - against boredom.
// A row under the menu opens 3 easy ways to make it, "add to the shopping list" and "tasted and liked" (→ the likes, so the
// menu can use it). ✕ = not this week. The week's food is kept, so it does not change in the middle of the week.
// Diets: vegetarian / vegan hide what they hide (nmlHidden), gluten-free leaves out oats, lower-carb the grains
const NM_NF_FOODS = { p: ['edamame', 'tofu', 'legumes', 'beans', 'salmon', 'turkey'], c: ['quinoa', 'buckwheat', 'sweet_potato', 'oats'], f: ['tahini', 'avocado', 'seeds'], v: ['cauliflower', 'eggplant', 'mushrooms'], s: [] };
const NM_NF_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#efe6ff"/><path d="M16 25v-9" stroke="#5fbf86" stroke-width="2" stroke-linecap="round"/><path d="M16 17c0-4.4 2.8-7.2 7.8-7.2 0 4.6-2.9 7.2-7.8 7.2z" fill="#7fd6a0"/><path d="M16 19.5c0-3.8-2.5-6.3-6.8-6.3 0 4 2.5 6.3 6.8 6.3z" fill="#5fbf86"/><circle cx="23.4" cy="22.6" r="2.2" fill="#ffb3dc"/><circle cx="8.8" cy="22.8" r="1.5" fill="#ffd88a"/></svg>';
function nmNfKey() { return `weekwise_nm_newfood_${currentUserId}`; }
function nmNfData() { try { const v = JSON.parse(localStorage.getItem(nmNfKey()) || 'null'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } }
function nmNfStore(v) { try { localStorage.setItem(nmNfKey(), JSON.stringify(v)); } catch { /* not important */ } }
function nmNfDietOut(id) { return typeof nmcDietOn === 'function' && ((nmcDietOn('gf') && id === 'oats') || (nmcDietOn('lowcarb') && NM_NF_FOODS.c.includes(id))); }
function nmNfPool() {
    if (typeof nmlState !== 'function') return [];
    const st = nmlState();
    const anyLike = NML_GROUPS.some(g => nmlLiked(g, st).length);
    const pool = [];
    NML_GROUPS.forEach(g => {
        if (anyLike && !nmlLiked(g, st).length) return;
        NM_NF_FOODS[g].forEach(id => { if (!st[g].includes(id) && !nmlHidden(id) && !nmNfDietOut(id)) pool.push(id); });
    });
    return pool;
}
function nmNfCurrent() {
    const w = nmWeekStart(), v = nmNfData();
    if (v.w === w) return v.x || !v.id || (typeof nmlHidden === 'function' && nmlHidden(v.id)) || nmNfDietOut(v.id) ? null : v.id;
    const pool = nmNfPool();
    if (!pool.length) return null;
    const wk = Math.floor(nmDaysBetween('2026-01-04', w) / 7);
    const seed = typeof nmlHash === 'function' ? nmlHash(String(currentUserId || '')) : 0;
    const id = pool[(((wk + seed) % pool.length) + pool.length) % pool.length];
    nmNfStore({ w, id });
    return id;
}
function nmNfRowHtml() {
    const id = nmNfCurrent();
    if (!id) return '';
    return `<div class="nm-nf-row">
        <button type="button" class="nm-nf-open" onclick="nmNfOpen()"><span class="nm-nf-ic">${NM_NF_SVG}</span><span class="nm-nf-tx"><small>${nmEsc(t('nm_nf_title'))}</small><b>${nmEsc(t('nml_' + id))}</b></span></button>
        <button type="button" class="nm-nf-x" onclick="nmNfSkip()" aria-label="${nmEsc(t('nm_nf_skip'))}" title="${nmEsc(t('nm_nf_skip'))}">✕</button>
    </div>`;
}
function nmNfSkip() {
    nmNfStore({ ...nmNfData(), w: nmWeekStart(), x: 'skip' });
    document.querySelectorAll('.nm-nf-row').forEach(el => el.remove());
}
function nmNfOpen() {
    const id = nmNfCurrent();
    if (!id) return;
    const ways = String(t('nm_nf_w_' + id)).split('|').map(s => s.trim()).filter(Boolean).slice(0, 3);
    const added = !!nmNfData().shop;
    const ov = nmOpenSheet(`
        <h4 class="nm-hb-h"><span class="nm-hb-ic">${NM_NF_SVG}</span><span>${nmEsc(t('nm_nf_title'))}</span></h4>
        <p class="nm-nf-name">${nmEsc(t('nml_' + id))}</p>
        <div class="nm-sheet-label">${nmEsc(t('nm_nf_ways'))}</div>
        <ol class="nm-nf-ways">${ways.map(w => `<li>${nmEsc(w)}</li>`).join('')}</ol>
        <div class="nm-celebrate-actions">
            <button type="button" class="nm-btn-primary" data-shop ${added ? 'disabled' : ''}>${added ? '✓' : '🛒'} ${nmEsc(t(added ? 'nm_nf_added' : 'nm_nf_shop'))}</button>
            <button type="button" class="nm-btn-ghost" data-liked>💜 ${nmEsc(t('nm_nf_liked'))}</button>
            <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('close_btn'))}</button>
        </div>`, 'nm-hb-sheet nm-nf-sheet');
    const shop = ov.querySelector('[data-shop]');
    shop.addEventListener('click', async () => {
        if (shop.disabled || typeof shopAddSmart !== 'function') return;
        shop.disabled = true;
        const r = await shopAddSmart(t('nml_' + id), { bump: false });
        if (!r || r.status === 'error') { shop.disabled = false; showAppToast(t('nm_save_error'), 'error'); return; }
        nmNfStore({ ...nmNfData(), shop: 1 });
        shop.innerHTML = `✓ ${nmEsc(t('nm_nf_added'))}`;
        showAppToast(t('nm_nf_added'));
    });
    ov.querySelector('[data-liked]').addEventListener('click', () => {
        const st = nmlState(), g = NML_GROUPS.find(x => NML_LIKES[x].includes(id));
        if (g && !st[g].includes(id)) { st[g] = st[g].concat(id); nmlSave(st); }
        nmNfStore({ ...nmNfData(), x: 'liked' });
        ov.remove();
        showAppToast(t('nm_nf_liked_done'));
        nmRenderView(nmRoot());
    });
}
const NEW_ME_STORY_ART = {
    // 🥒 קרש חיתוך עם פרוסות מלפפון וכוס מים
    tip_hunger: '<circle cx="80" cy="82" r="56" class="sa-soft"/><rect x="30" y="86" width="74" height="30" rx="8" class="sa-fill"/><rect x="30" y="86" width="74" height="30" rx="8" class="sa-line"/><circle cx="48" cy="100" r="8" class="sa-accent-soft"/><circle cx="66" cy="100" r="8" class="sa-accent-soft"/><circle cx="84" cy="100" r="8" class="sa-accent-soft"/><circle cx="48" cy="100" r="8" class="sa-line sa-thin"/><circle cx="66" cy="100" r="8" class="sa-line sa-thin"/><circle cx="84" cy="100" r="8" class="sa-line sa-thin"/><path d="M110 58h22l-3 56a5 5 0 0 1-5 5h-6a5 5 0 0 1-5-5z" class="sa-fill"/><path d="M111 80h20l-2 34a5 5 0 0 1-5 5h-6a5 5 0 0 1-5-5z" class="sa-accent-soft"/><path d="M110 58h22l-3 56a5 5 0 0 1-5 5h-6a5 5 0 0 1-5-5z" class="sa-line"/>',
    tip_spread: '<circle cx="80" cy="82" r="56" class="sa-soft"/><rect x="52" y="62" width="56" height="58" rx="10" class="sa-fill"/><rect x="52" y="62" width="56" height="58" rx="10" class="sa-line"/><rect x="48" y="50" width="64" height="14" rx="5" class="sa-accent"/><path d="M62 92h36" class="sa-line sa-thin"/><path d="M104 36l-26 44" class="sa-line"/><ellipse cx="76" cy="84" rx="8" ry="5" class="sa-accent-soft"/>',
    tip_pita: '<circle cx="80" cy="82" r="56" class="sa-soft"/><path d="M34 98a46 46 0 0 1 92 0z" class="sa-fill"/><path d="M34 98a46 46 0 0 1 92 0z" class="sa-line"/><path d="M50 98a30 30 0 0 1 60 0" class="sa-line sa-thin"/><circle cx="64" cy="80" r="3" class="sa-accent"/><circle cx="86" cy="72" r="3" class="sa-accent"/><circle cx="100" cy="88" r="3" class="sa-accent"/>',
    tip_salad: '<circle cx="80" cy="82" r="56" class="sa-soft"/><path d="M36 86h88a44 32 0 0 1-88 0z" class="sa-fill"/><path d="M36 86h88a44 32 0 0 1-88 0z" class="sa-line"/><path d="M56 86c-4-14 4-24 14-26 2 12-4 20-14 26z" class="sa-accent-soft"/><path d="M78 86c0-16 10-24 20-24 0 12-8 20-20 24z" class="sa-accent-soft"/><circle cx="98" cy="82" r="6" class="sa-accent"/>',
    // 6 הטיפים שנוספו עם "טיפ של השבוע" (2026-12-19): לאט, מהקערה, הכנה מראש, רשימת קניות, שינה, אירוע
    slow: '<circle cx="80" cy="82" r="56" class="sa-soft"/><ellipse cx="72" cy="98" rx="40" ry="22" class="sa-fill"/><ellipse cx="72" cy="98" rx="40" ry="22" class="sa-line"/><ellipse cx="72" cy="98" rx="24" ry="12" class="sa-line sa-thin"/><path d="M42 76l42 16" class="sa-line sa-thick"/><path d="M36 68l6 10M42 65l5 9M48 63l4 9" class="sa-line sa-thin"/><circle cx="114" cy="54" r="18" class="sa-accent-soft"/><circle cx="114" cy="54" r="18" class="sa-line"/><path d="M114 44v10l7 5" class="sa-line"/>',
    bowl: '<circle cx="80" cy="82" r="56" class="sa-soft"/><path d="M96 48h30l-4 70H100z" class="sa-fill"/><path d="M96 48h30l-4 70H100z" class="sa-line"/><path d="M96 48l4-8h22l4 8" class="sa-line sa-thin"/><path d="M30 92h60a30 22 0 0 1-60 0z" class="sa-fill"/><path d="M30 92h60a30 22 0 0 1-60 0z" class="sa-line"/><circle cx="46" cy="86" r="6" class="sa-accent"/><circle cx="60" cy="83" r="6" class="sa-accent-soft"/><circle cx="74" cy="87" r="5" class="sa-accent"/>',
    prep: '<circle cx="80" cy="82" r="56" class="sa-soft"/><rect x="38" y="78" width="74" height="40" rx="10" class="sa-fill"/><rect x="38" y="78" width="74" height="40" rx="10" class="sa-line"/><rect x="34" y="66" width="82" height="14" rx="6" class="sa-accent-soft"/><rect x="34" y="66" width="82" height="14" rx="6" class="sa-line"/><line x1="75" y1="82" x2="75" y2="114" class="sa-line sa-thin"/><path d="M124 34a14 14 0 1 0 10 24 16 16 0 0 1-10-24z" class="sa-accent"/>',
    shop: '<circle cx="80" cy="82" r="56" class="sa-soft"/><rect x="46" y="38" width="62" height="86" rx="8" class="sa-fill"/><rect x="46" y="38" width="62" height="86" rx="8" class="sa-line"/><path d="M56 58l4 4 7-8M56 78l4 4 7-8M56 98l4 4 7-8" class="sa-line"/><line x1="74" y1="58" x2="98" y2="58" class="sa-line sa-thin"/><line x1="74" y1="78" x2="96" y2="78" class="sa-line sa-thin"/><line x1="74" y1="98" x2="92" y2="98" class="sa-line sa-thin"/><circle cx="116" cy="112" r="12" class="sa-accent"/>',
    sleep: '<circle cx="80" cy="82" r="56" class="sa-soft"/><path d="M92 40a38 38 0 1 0 28 62 42 42 0 0 1-28-62z" class="sa-fill"/><path d="M92 40a38 38 0 1 0 28 62 42 42 0 0 1-28-62z" class="sa-line"/><path d="M110 46l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" class="sa-accent"/><path d="M128 76l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" class="sa-accent"/><circle cx="66" cy="88" r="3" class="sa-dot"/>',
    event: '<circle cx="80" cy="82" r="56" class="sa-soft"/><rect x="40" y="82" width="80" height="36" rx="8" class="sa-fill"/><rect x="40" y="82" width="80" height="36" rx="8" class="sa-line"/><path d="M40 94c10 6 20 6 27 0s20-6 27 0 19 6 26 0" class="sa-line sa-thin"/><path d="M42 82c0-8 8-12 38-12s38 4 38 12z" class="sa-accent-soft"/><line x1="80" y1="70" x2="80" y2="52" class="sa-line"/><path d="M80 36c-5 6-5 11 0 13 5-2 5-7 0-13z" class="sa-accent"/><circle cx="46" cy="50" r="3" class="sa-dot"/><circle cx="116" cy="46" r="3" class="sa-dot"/><circle cx="124" cy="64" r="2.4" class="sa-dot"/>',
    // 6 הטיפים של 12-21: לשקול, לאכול מה שאוהבים, הצלחת החכמה, "אם… אז…", בלי מסך, רעב או משהו אחר
    measure: '<circle cx="80" cy="82" r="56" class="sa-soft"/><circle cx="70" cy="55" r="8" class="sa-accent"/><circle cx="88" cy="54" r="7" class="sa-accent-soft"/><circle cx="88" cy="54" r="7" class="sa-line sa-thin"/><ellipse cx="80" cy="64" rx="40" ry="8" class="sa-fill"/><ellipse cx="80" cy="64" rx="40" ry="8" class="sa-line"/><rect x="74" y="71" width="12" height="8" class="sa-line sa-thin"/><rect x="40" y="79" width="80" height="44" rx="10" class="sa-fill"/><rect x="40" y="79" width="80" height="44" rx="10" class="sa-line"/><circle cx="80" cy="101" r="14" class="sa-accent-soft"/><circle cx="80" cy="101" r="14" class="sa-line"/><path d="M80 101l7-8" class="sa-line"/>',
    love: '<circle cx="80" cy="82" r="56" class="sa-soft"/><circle cx="80" cy="88" r="36" class="sa-fill"/><circle cx="80" cy="88" r="36" class="sa-line"/><path d="M80 110s-18-10-22-22c-3-8 2-16 10-16 5 0 9 3 12 7 3-4 7-7 12-7 8 0 13 8 10 16-4 12-22 22-22 22z" class="sa-accent-soft"/><path d="M80 110s-18-10-22-22c-3-8 2-16 10-16 5 0 9 3 12 7 3-4 7-7 12-7 8 0 13 8 10 16-4 12-22 22-22 22z" class="sa-line sa-thin"/><path d="M124 38l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" class="sa-accent"/><path d="M36 46l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" class="sa-accent"/>',
    plate: '<circle cx="80" cy="82" r="56" class="sa-soft"/><circle cx="80" cy="84" r="40" class="sa-fill"/><path d="M80 84V44a40 40 0 0 0 0 80z" class="sa-accent-soft"/><path d="M80 84h40a40 40 0 0 0-40-40z" class="sa-accent"/><circle cx="80" cy="84" r="40" class="sa-line"/><path d="M80 44v80M80 84h40" class="sa-line sa-thin"/><circle cx="60" cy="72" r="3" class="sa-dot"/><circle cx="58" cy="96" r="3" class="sa-dot"/><circle cx="68" cy="108" r="2.4" class="sa-dot"/>',
    ifthen: '<circle cx="80" cy="82" r="56" class="sa-soft"/><line x1="80" y1="42" x2="80" y2="128" class="sa-line sa-thick"/><path d="M84 50h32l10 10-10 10H84z" class="sa-accent-soft"/><path d="M84 50h32l10 10-10 10H84z" class="sa-line"/><path d="M76 80H44l-10 10 10 10h32z" class="sa-fill"/><path d="M76 80H44l-10 10 10 10h32z" class="sa-line"/><circle cx="56" cy="90" r="5" class="sa-accent"/><path d="M96 60h18" class="sa-line sa-thin"/>',
    screen: '<circle cx="80" cy="82" r="56" class="sa-soft"/><ellipse cx="68" cy="100" rx="36" ry="20" class="sa-fill"/><ellipse cx="68" cy="100" rx="36" ry="20" class="sa-line"/><ellipse cx="68" cy="100" rx="20" ry="10" class="sa-accent-soft"/><path d="M58 72c-4-6 4-10 0-16M78 72c-4-6 4-10 0-16" class="sa-line sa-thin"/><g transform="rotate(16 120 68)"><rect x="108" y="46" width="24" height="42" rx="6" class="sa-fill"/><rect x="108" y="46" width="24" height="42" rx="6" class="sa-line"/><circle cx="114" cy="53" r="2.6" class="sa-accent"/></g>',
    feel: '<circle cx="80" cy="82" r="56" class="sa-soft"/><path d="M52 92a14 14 0 0 1 4-28 18 18 0 0 1 32-10 16 16 0 0 1 26 14 12 12 0 0 1-4 24z" class="sa-fill"/><path d="M52 92a14 14 0 0 1 4-28 18 18 0 0 1 32-10 16 16 0 0 1 26 14 12 12 0 0 1-4 24z" class="sa-line"/><circle cx="68" cy="78" r="3" class="sa-dot"/><circle cx="82" cy="78" r="3" class="sa-dot"/><circle cx="96" cy="78" r="3" class="sa-dot"/><circle cx="58" cy="108" r="6" class="sa-accent-soft"/><circle cx="58" cy="108" r="6" class="sa-line sa-thin"/><circle cx="46" cy="122" r="3.5" class="sa-accent"/>',
    cover: '<circle cx="80" cy="80" r="56" class="sa-soft"/><rect x="46" y="44" width="68" height="78" rx="8" class="sa-fill"/><rect x="46" y="44" width="68" height="78" rx="8" class="sa-line"/><line x1="58" y1="62" x2="102" y2="62" class="sa-line"/><line x1="58" y1="76" x2="96" y2="76" class="sa-line sa-thin"/><line x1="58" y1="88" x2="100" y2="88" class="sa-line sa-thin"/><line x1="58" y1="100" x2="86" y2="100" class="sa-line sa-thin"/><path d="M118 34l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" class="sa-accent"/><path d="M36 108l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" class="sa-accent"/>',
    tip_water: '<circle cx="80" cy="82" r="56" class="sa-soft"/><path d="M54 40h52l-6 84a8 8 0 0 1-8 7H68a8 8 0 0 1-8-7z" class="sa-fill"/><path d="M57 74c8 5 16 5 23 0s15-5 23 0l-3 50a8 8 0 0 1-8 7H68a8 8 0 0 1-8-7z" class="sa-accent-soft"/><path d="M54 40h52l-6 84a8 8 0 0 1-8 7H68a8 8 0 0 1-8-7z" class="sa-line"/><path d="M118 52c0 0-8 10-8 15a8 8 0 0 0 16 0c0-5-8-15-8-15z" class="sa-accent"/><circle cx="72" cy="98" r="3" class="sa-dot"/><circle cx="86" cy="110" r="2.2" class="sa-dot"/>',
    tip_veggies: '<circle cx="80" cy="84" r="56" class="sa-soft"/><path d="M34 88h92a46 30 0 0 1-92 0z" class="sa-fill"/><path d="M34 88h92a46 30 0 0 1-92 0z" class="sa-line"/><path d="M58 88c-6-16 2-30 14-34 2 14-4 26-14 34z" class="sa-accent"/><path d="M80 88c0-18 10-30 22-32-1 14-9 26-22 32z" class="sa-accent-soft"/><circle cx="98" cy="80" r="8" class="sa-accent"/><circle cx="66" cy="80" r="6" class="sa-accent-soft"/><path d="M118 46c-6 0-10 4-10 10" class="sa-line sa-thin"/><circle cx="120" cy="44" r="4" class="sa-dot"/>',
    tip_personal: '<circle cx="80" cy="80" r="56" class="sa-soft"/><circle cx="80" cy="80" r="34" class="sa-fill"/><circle cx="80" cy="80" r="34" class="sa-line"/><circle cx="80" cy="80" r="20" class="sa-line sa-thin"/><path d="M40 52a48 48 0 0 1 60-20" class="sa-line"/><path d="M96 26l6 7-9 3" class="sa-line"/><path d="M120 108a48 48 0 0 1-60 20" class="sa-line"/><path d="M64 134l-6-7 9-3" class="sa-line"/>',
    raw: '<circle cx="80" cy="84" r="56" class="sa-soft"/><rect x="36" y="96" width="88" height="30" rx="10" class="sa-fill"/><rect x="36" y="96" width="88" height="30" rx="10" class="sa-line"/><rect x="62" y="104" width="36" height="14" rx="4" class="sa-accent-soft"/><path d="M46 96c4-22 20-34 34-34s30 12 34 34z" class="sa-fill"/><path d="M46 96c4-22 20-34 34-34s30 12 34 34" class="sa-line"/><path d="M66 70c4-8 10-12 18-12" class="sa-line sa-thin"/><circle cx="72" cy="80" r="6" class="sa-accent"/><circle cx="88" cy="78" r="5" class="sa-accent-soft"/>',
    pot: '<circle cx="80" cy="84" r="56" class="sa-soft"/><path d="M40 70h80v36a18 18 0 0 1-18 18H58a18 18 0 0 1-18-18z" class="sa-fill"/><path d="M40 70h80v36a18 18 0 0 1-18 18H58a18 18 0 0 1-18-18z" class="sa-line"/><line x1="32" y1="72" x2="128" y2="72" class="sa-line"/><line x1="80" y1="74" x2="80" y2="122" class="sa-line sa-dash"/><line x1="60" y1="74" x2="60" y2="120" class="sa-line sa-dash"/><line x1="100" y1="74" x2="100" y2="120" class="sa-line sa-dash"/><path d="M64 58c-4-6 4-10 0-16M80 58c-4-6 4-10 0-16M96 58c-4-6 4-10 0-16" class="sa-line sa-thin"/>',
    after: '<circle cx="80" cy="84" r="56" class="sa-soft"/><path d="M36 86h88a44 36 0 0 1-88 0z" class="sa-fill"/><path d="M36 86h88a44 36 0 0 1-88 0z" class="sa-line"/><path d="M44 86c6-12 18-18 36-18s30 6 36 18z" class="sa-accent-soft"/><circle cx="66" cy="78" r="2.4" class="sa-dot"/><circle cx="80" cy="74" r="2.4" class="sa-dot"/><circle cx="94" cy="78" r="2.4" class="sa-dot"/><circle cx="74" cy="82" r="2" class="sa-dot"/><circle cx="88" cy="82" r="2" class="sa-dot"/><path d="M66 56c-4-6 4-10 0-16M94 56c-4-6 4-10 0-16" class="sa-line sa-thin"/>',
    weekly: '<circle cx="80" cy="82" r="56" class="sa-soft"/><line x1="34" y1="122" x2="126" y2="122" class="sa-line"/><rect x="40" y="92" width="10" height="30" rx="3" class="sa-fill"/><rect x="54" y="78" width="10" height="44" rx="3" class="sa-fill"/><rect x="68" y="98" width="10" height="24" rx="3" class="sa-fill"/><rect x="82" y="60" width="10" height="62" rx="3" class="sa-accent-soft"/><rect x="96" y="88" width="10" height="34" rx="3" class="sa-fill"/><rect x="110" y="84" width="10" height="38" rx="3" class="sa-fill"/><path d="M38 90c20-6 42-6 84-4" class="sa-line sa-accent-line"/>',
    out: '<circle cx="80" cy="82" r="56" class="sa-soft"/><circle cx="80" cy="84" r="34" class="sa-fill"/><circle cx="80" cy="84" r="34" class="sa-line"/><circle cx="80" cy="84" r="22" class="sa-line sa-thin"/><path d="M70 76c4-6 16-6 20 0 2 6-4 14-10 14s-12-8-10-14z" class="sa-accent-soft"/><path d="M34 50v28M30 50v14a4 4 0 0 0 8 0V50M34 78v44" class="sa-line"/><path d="M126 50c-8 6-8 26 0 30v42" class="sa-line"/>',
    estimate: '<circle cx="80" cy="82" r="56" class="sa-soft"/><rect x="40" y="44" width="58" height="72" rx="8" class="sa-fill"/><rect x="40" y="44" width="58" height="72" rx="8" class="sa-line"/><line x1="52" y1="62" x2="86" y2="62" class="sa-line sa-thin"/><line x1="52" y1="76" x2="80" y2="76" class="sa-line sa-thin"/><line x1="52" y1="90" x2="84" y2="90" class="sa-line sa-thin"/><circle cx="100" cy="92" r="20" class="sa-accent-soft"/><circle cx="100" cy="92" r="20" class="sa-line"/><line x1="114" y1="106" x2="128" y2="120" class="sa-line sa-thick"/>',
    control: '<circle cx="80" cy="82" r="56" class="sa-soft"/><circle cx="80" cy="84" r="38" class="sa-fill"/><circle cx="80" cy="84" r="38" class="sa-line"/><circle cx="80" cy="84" r="24" class="sa-line"/><circle cx="80" cy="84" r="10" class="sa-accent"/><path d="M80 84l38-38" class="sa-line sa-thick"/><path d="M110 42l12-2-2 12-8 2z" class="sa-accent"/>',
    outro: '<circle cx="80" cy="82" r="56" class="sa-soft"/><path d="M80 124s-34-20-42-42c-6-16 4-32 20-32 10 0 16 6 22 14 6-8 12-14 22-14 16 0 26 16 20 32-8 22-42 42-42 42z" class="sa-accent-soft"/><path d="M80 124s-34-20-42-42c-6-16 4-32 20-32 10 0 16 6 22 14 6-8 12-14 22-14 16 0 26 16 20 32-8 22-42 42-42 42z" class="sa-line"/><path d="M122 34l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" class="sa-accent"/><path d="M34 40l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" class="sa-accent"/>'
};
function nmStoryContent(k) {
    if (k === 'tip_hunger') return { title: t('nm_hunger_btn'), text: NM_HUNGER_TIPS.map(([icon, key]) => `${icon} ${t(key)}`).join('\n') };
    if (k.startsWith('tip_')) {
        const txt = newMeText(k);
        const idx = txt.search(/[:：]/);
        return idx > 0 ? { title: txt.slice(0, idx).trim(), text: txt.slice(idx + 1).trim() } : { title: t('nutrition_daily_tile_title'), text: txt };
    }
    if (k === 'cover') return { title: t('nutrition_daily_tile_title'), text: t('nm_story_cover_sub') };
    return { title: t('nm_story_' + k + '_title'), text: t('nm_story_' + k + '_text') };
}
// opts: week = הטיפ של השבוע לבד (מהמסדרון), at = מתחילים מהטיפ הזה, start = מהשער; בלי כלום - כשעוד לא הכול נפתח, הרשימה
function nmOpenStories(opts = {}) {
    const allOpen = nmTipsOpen() >= NM_TIPS.length;
    if (opts.week == null && opts.at == null && !opts.start && !allOpen) { nmOpenTipsList(); return; }
    const week = opts.week != null;
    const deck = week ? [NM_TIPS[opts.week]] : allOpen ? NEW_ME_STORIES : ['cover', ...NM_TIPS.slice(0, nmTipsOpen())];
    let i = opts.at != null ? Math.max(0, deck.indexOf(NM_TIPS[opts.at])) : 0;
    const rtl = document.documentElement.dir === 'rtl' || document.body.dir === 'rtl' || getComputedStyle(document.body).direction === 'rtl';
    const ov = document.createElement('div');
    ov.className = 'nm-story-overlay';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', t(week ? 'nm_tip_week_label' : 'nutrition_daily_tile_title'));
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    let closed = false;
    const close = () => { if (closed) return; closed = true; document.removeEventListener('keydown', onKey); ov.remove(); if (opts.onClose) opts.onClose(); };
    const go = d => { const n = i + d; if (n < 0) return; if (n >= deck.length) { close(); return; } i = n; render(); };
    const render = () => {
        const k = deck[i];
        const c = nmStoryContent(k);
        const last = i === deck.length - 1;
        const nextAt = nmTipsOpen();
        const eyebrow = week ? `<div class="nm-story-eyebrow nm-story-week"><span class="nm-story-week-ic">${NM_SCROLL_SVG}</span>${nmEsc(t('nm_tip_week_label'))} · ${nmEsc(t('nm_tip_week_n').replace('{n}', nmFmt(opts.week + 1)))}</div>`
            : k === 'cover' ? `<div class="nm-story-eyebrow">🎁 ${nmEsc(t('nm_bonus_label'))} · ${NM_NAME}</div>` : '';
        const next = last && !allOpen ? `<p class="nm-story-next"><span class="nm-story-next-ic">${NM_LOCK_SVG}</span>${nmEsc(t('nm_tip_next_label'))} · ${nmEsc(nmTipOpensText(nextAt))}</p>` : '';
        ov.innerHTML = `
            <div class="nm-story${week ? ' is-week' : ''}" data-k="${k}">
                ${week ? NM_TIP_STARS : ''}
                ${deck.length > 8
                    // many cards: one smooth bar (many short pieces look like a dashed line - never dashed lines, her rule 12-14)
                    ? `<div class="nm-story-bars is-one" aria-hidden="true"><span class="nm-story-track"><span class="now" style="width:${((i + 1) / deck.length * 100).toFixed(1)}%"></span></span></div>`
                    : `<div class="nm-story-bars" aria-hidden="true">${deck.map((_, j) => `<span class="${j < i ? 'done' : j === i ? 'now' : ''}"></span>`).join('')}</div>`}
                <button type="button" class="nm-story-close" aria-label="${nmEsc(t('close_btn'))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button>
                <div class="nm-story-body">
                    <svg class="nm-story-art" viewBox="0 0 160 160" aria-hidden="true">${NEW_ME_STORY_ART[k] || NEW_ME_STORY_ART.cover}</svg>
                    ${eyebrow}
                    <h3 class="nm-story-title">${nmEsc(c.title)}</h3>
                    <p class="nm-story-text">${nmEsc(c.text)}</p>
                    ${k === 'cover' ? `<p class="nm-story-hint">${nmEsc(t('nm_story_hint'))}</p>` : ''}
                    ${next}
                    ${last ? `<div class="nm-story-end">${week ? '' : `<button type="button" class="nm-btn-ghost" data-restart>↺ ${nmEsc(t('nm_story_restart'))}</button>`}<button type="button" class="nm-btn-primary" data-done>${nmEsc(t('close_btn'))}</button></div>` : ''}
                </div>
                <div class="nm-story-foot"><span class="nm-num"><bdi dir="ltr">${week ? nmFmt(opts.week + 1) + ' / ' + nmFmt(NM_TIPS.length) : (i + 1) + ' / ' + deck.length}</bdi></span></div>
                <button type="button" class="nm-story-tap prev" aria-label="${nmEsc(t('nm_story_prev'))}" ${i === 0 ? 'disabled' : ''}></button>
                <button type="button" class="nm-story-tap next" aria-label="${nmEsc(t('nm_story_next'))}"></button>
            </div>`;
        ov.querySelector('.nm-story-close').addEventListener('click', close);
        // החלקה מסתיימת גם ב"לחיצה" על אזור ההקשה - לא סופרים אותה פעמיים
        ov.querySelector('.nm-story-tap.prev').addEventListener('click', () => { if (Date.now() - lastSwipe > 350) go(-1); });
        ov.querySelector('.nm-story-tap.next').addEventListener('click', () => { if (Date.now() - lastSwipe > 350) go(1); });
        const done = ov.querySelector('[data-done]');
        if (done) done.addEventListener('click', close);
        const restart = ov.querySelector('[data-restart]');
        if (restart) restart.addEventListener('click', () => { i = 0; render(); });
    };
    // החלקה אופקית: לכיוון הקריאה = הבא
    let sx = null, sy = null, lastSwipe = 0;
    ov.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
    ov.addEventListener('pointerup', e => {
        if (sx == null) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        sx = null;
        if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return;
        lastSwipe = Date.now();
        go((dx < 0) !== rtl ? 1 : -1);
    });
    const onKey = e => {
        if (e.key === 'Escape') close();
        else if (e.key === 'ArrowLeft') go(rtl ? 1 : -1);
        else if (e.key === 'ArrowRight') go(rtl ? -1 : 1);
    };
    document.addEventListener('keydown', onKey);
    render();
}
