// ☕ תפריט הפינוקים (בקשתה 2026-12-02: "טבלה של מה עושה לי טוב ונעים ולעשות את זה לפחות פעם בשבוע - אולי לקשר את זה
// איכשהוא לדברים הקטנים של השבועיים"; הבחירה שלה: רעיון 4 - "תפריט פינוקים"). כרטיס כמו תפריט של בית קפה: קטנים (5 דקות),
// בינוניים (חצי שעה) וגדולים (יום). כל שבוע "מזמינים" פינוק (נגיעה בשורה) ומסמנים "עשיתי" - חותמת "נהניתי!". שבוע עם פינוק
// נספר בהישגים הקטנים של היעדים השבועיים (goals-library.js GLIB_WK_BADGES). השורה שלו - בלשונית "בשבילי" של "היעדים שלי", ליד יומן החלומות.
// treat_items = התפריט האישי (בפעם הראשונה - 15 פינוקים מוכנים, tkey = טקסט מתורגם); treat_log = הזמנות השבוע (done_on = נעשה)
const TREAT_SIZES = ['small', 'medium', 'big'];
const TREAT_DEFAULTS = {
    small: [['song', '🎶'], ['tea', '🍵'], ['sun', '🌤️'], ['stretch', '🧘'], ['scent', '🌸']],
    medium: [['bath', '🛁'], ['nature', '🌳'], ['book', '📖'], ['coffee', '☕'], ['nap', '😴']],
    big: [['sea', '🌊'], ['spa', '💆'], ['trip', '🚗'], ['free_day', '🏖️'], ['movies', '🎬']],
};
// 💡 רעיונות לפינוקים שעוד אין בתפריט (בקשתה 2026-12-05: "שמוסיפים פינוק תעשה שיהיה יותר חכם") - בעריכה, נגיעה מוסיפה.
// גם פינוק מוכן שהורד מהתפריט חוזר לכאן
const TREAT_IDEAS = {
    small: [['chocolate', '🍫'], ['call', '📞'], ['mask', '🧖'], ['candle', '🕯️'], ['photos', '📷'], ['dance', '💃']],
    medium: [['ice_cream', '🍦'], ['podcast', '🎧'], ['bake', '🧁'], ['nails', '💅'], ['flowers', '💐'], ['series', '📺']],
    big: [['brunch', '🥐'], ['hike', '🥾'], ['show', '🎤'], ['hotel', '🏨'], ['shopping', '🛍️'], ['museum', '🏛️']],
};
// אייקונים לבחירה בעריכה (נגיעה באייקון של פינוק)
const TREAT_ICONS = ['💛', '🍫', '🍦', '🧁', '☕', '🍵', '🍕', '🍣', '🍷', '🥐', '🛁', '💆', '💅', '🧖', '💇', '🧘', '😴', '📖', '🎧', '🎶', '🎬', '📺', '🎤', '🎨', '🌳', '🌊', '🌤️', '🥾', '🚗', '✈️', '🏨', '🛍️', '💐', '🕯️', '📞', '🎮'];
// מילים נפוצות → אייקון לפינוק שנכתב ביד (עברית ואנגלית; בכל השפות יש גם התאמה לשמות המתורגמים של הפינוקים המוכנים)
const TREAT_ICON_WORDS = [
    ['🍕', 'פיצה pizza'], ['🍣', 'סושי sushi'], ['🍷', 'יין קוקטייל wine cocktail'], ['🍦', 'גלידה icecream gelato'], ['🍫', 'שוקולד chocolate'],
    ['☕', 'קפה coffee'], ['🍵', 'תה tea'], ['🧁', 'עוגה עוגיות מאפה cake cookies bake baking'], ['🍔', 'המבורגר burger'], ['🍽️', 'מסעדה ארוחה restaurant dinner lunch'],
    ['🥐', 'בראנץ brunch croissant'], ['💆', 'עיסוי מסאז massage spa'], ['💅', 'ציפורניים מניקור פדיקור nails manicure pedicure'], ['💇', 'מספרה תספורת שיער hair haircut'],
    ['🛁', 'אמבטיה ג׳קוזי bath jacuzzi'], ['🧖', 'מסכה mask facial'], ['📖', 'ספר לקרוא book read reading'], ['🎬', 'סרט קולנוע movie movies cinema film'],
    ['📺', 'סדרה פרק series episode'], ['🎶', 'שיר שירים מוזיקה song songs music'], ['🎧', 'פודקאסט podcast'], ['🎤', 'הופעה קונצרט מופע concert show'],
    ['🎭', 'תיאטרון הצגה theater theatre play'], ['🌊', 'ים חוף sea beach'], ['🌳', 'טבע פארק nature park forest'], ['🥾', 'טיול טרק hike hiking trek'],
    ['🚗', 'נסיעה drive'], ['✈️', 'טיסה חופשה חו״ל flight vacation abroad'], ['🏨', 'מלון צימר hotel'], ['🛍️', 'קניות shopping'], ['💐', 'פרחים זר flowers bouquet'],
    ['🕯️', 'נר נרות candle candles'], ['🧘', 'יוגה מדיטציה מתיחות yoga meditation stretch'], ['😴', 'שינה תנומה nap sleep'], ['📞', 'שיחה להתקשר call phone'],
    ['🎨', 'ציור יצירה לצייר draw drawing paint painting craft'], ['🏊', 'בריכה שחייה pool swim swimming'], ['🚲', 'אופניים bike cycling'], ['💃', 'ריקוד לרקוד dance dancing'],
    ['🎮', 'משחק game gaming'], ['🧩', 'פאזל puzzle'], ['🌤️', 'שמש sun'], ['🌸', 'בושם ריח perfume scent'],
];
let treatItems = [];
let treatLog = [];
let treatLoadedFor = null;
let treatEditing = false;
let treatIconFor = null;

function treatEsc(s) { return escapeHtmlForReport(s == null ? '' : String(s)); }
function treatName(x) { return x && x.tkey ? t('treat_' + x.tkey) : String((x && x.name) || ''); }
function treatNorm(s) { return String(s || '').toLowerCase().replace(/[\p{P}\p{S}]/gu, ' ').replace(/\s+/g, ' ').trim(); }
// מילים של שם, גם בלי אותיות שימוש בעברית בהתחלה ("לים" → "ים")
function treatTokens(s) {
    return treatNorm(s).split(' ').filter(Boolean).flatMap(w => {
        const out = [w];
        let x = w;
        for (let i = 0; i < 2 && x.length >= 3 && /^[והבלמשכ]/.test(x); i++) { x = x.slice(1); out.push(x); }
        return out;
    });
}
function treatAllKnown() { return TREAT_SIZES.flatMap(size => [...TREAT_DEFAULTS[size], ...TREAT_IDEAS[size]].map(([tkey, icon]) => ({ tkey, icon, size }))); }
// אייקון מתאים לשם שנכתב ביד: מילים נפוצות, ואז מילה משותפת עם שם של פינוק מוכן; אחרת 💛
function treatGuessIcon(name) {
    const words = new Set(treatTokens(name));
    for (const [icon, list] of TREAT_ICON_WORDS) if (treatNorm(list).split(' ').some(w => w.length >= 2 && words.has(w))) return icon;
    for (const k of treatAllKnown()) if (treatTokens(t('treat_' + k.tkey)).some(w => w.length >= 5 && words.has(w))) return k.icon;
    return '💛';
}
// תחילת השבוע - לפי היום הראשון בשבוע שנבחר ביומן (ברירת מחדל: ראשון)
function treatWeekStart(d = new Date()) {
    const first = typeof calPrefs !== 'undefined' && calPrefs && Number.isInteger(Number(calPrefs.firstDay)) ? Number(calPrefs.firstDay) : 0;
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() - ((x.getDay() - first + 7) % 7));
    return getLocalDateString(x);
}
function treatThisWeek() { const w = treatWeekStart(); return treatLog.filter(r => r.week_start === w); }
// כמה שבועות שונים היה בהם פינוק שנעשה - להישגים הקטנים
function treatWeeksDone() { return new Set(treatLog.filter(r => r.done_on).map(r => r.week_start)).size; }

async function treatLoad(force) {
    if (!supabaseClient || !currentUserId) return;
    if (!force && treatLoadedFor === currentUserId) return;
    const [{ data: items, error: e1 }, { data: log, error: e2 }] = await Promise.all([
        supabaseClient.from('treat_items').select('*').eq('user_id', currentUserId).order('sort_order', { ascending: true }),
        supabaseClient.from('treat_log').select('*').eq('user_id', currentUserId).order('created_at', { ascending: true }),
    ]);
    if (e1 || e2) return;
    treatItems = items || [];
    treatLog = log || [];
    treatLoadedFor = currentUserId;
    // בפעם הראשונה - התפריט המוכן (אפשר להוריד ממנו ולהוסיף פינוקים משלך)
    if (!treatItems.length) {
        const rows = [];
        TREAT_SIZES.forEach(size => TREAT_DEFAULTS[size].forEach(([tkey, icon], i) => rows.push({ user_id: currentUserId, tkey, icon, size, sort_order: (i + 1) * 10 })));
        const { data } = await supabaseClient.from('treat_items').insert(rows).select();
        treatItems = data || [];
    }
}

// רק השבועות שהיה בהם פינוק (להישגים הקטנים) - בלי ליצור תפריט למי שעוד לא פתח אותו. מחזיר true כשנטען עכשיו
async function treatLoadLog() {
    if (!supabaseClient || !currentUserId || treatLoadedFor === currentUserId || treatLogFor === currentUserId) return false;
    const { data, error } = await supabaseClient.from('treat_log').select('*').eq('user_id', currentUserId).order('created_at', { ascending: true });
    if (error) return false;
    treatLog = data || [];
    treatLogFor = currentUserId;
    return true;
}
let treatLogFor = null;

async function openTreatMenu() {
    document.querySelectorAll('.treat-ov').forEach(x => x.remove());
    const ov = document.createElement('div');
    ov.className = 'treat-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', t('treat_title'));
    ov.innerHTML = '<div class="treat-card" id="treat-card"></div>';
    ov.addEventListener('click', e => { if (e.target === ov) closeTreatMenu(); });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    treatEditing = false;
    await treatLoad();
    treatRender();
}
// סוגרים - גם השורה של הפינוקים ב"בשבילי" מתעדכנת (gvRenderTreat ב-app.js)
function closeTreatMenu() { document.querySelectorAll('.treat-ov').forEach(x => x.remove()); if (typeof gvRenderTreat === 'function') gvRenderTreat(); }

function treatRender() {
    const card = document.getElementById('treat-card');
    if (!card) return;
    const week = treatThisWeek();
    const doneWeek = week.filter(r => r.done_on);
    const open = week.filter(r => !r.done_on);
    const sizeLabel = { small: 'treat_small', medium: 'treat_medium', big: 'treat_big' };
    const orderedIds = new Set(open.map(r => r.item_id));
    const X = typeof DREAM_X !== 'undefined' ? DREAM_X : '✕';
    const row = it => `<li class="treat-row${orderedIds.has(it.id) ? ' is-ordered' : ''}">
        ${treatEditing ? `<button type="button" class="treat-x" data-remove="${it.id}" aria-label="${treatEsc(t('treat_remove'))}" title="${treatEsc(t('treat_remove'))}">${X}</button>` : ''}
        ${treatEditing ? `<button type="button" class="treat-ic-btn${treatIconFor === it.id ? ' is-open' : ''}" data-icon-for="${it.id}" aria-expanded="${treatIconFor === it.id}" aria-label="${treatEsc(t('treat_icon_pick'))}" title="${treatEsc(t('treat_icon_pick'))}">${treatEsc(it.icon || '💛')}</button>` : ''}
        <button type="button" class="treat-item" data-order="${it.id}" ${treatEditing || orderedIds.has(it.id) ? 'disabled' : ''}>
            ${treatEditing ? '' : `<span class="treat-ic" aria-hidden="true">${treatEsc(it.icon || '💛')}</span>`}
            <span class="treat-name">${treatEsc(treatName(it))}</span>
            ${treatEditing ? '' : '<span class="treat-dots" aria-hidden="true"></span>'}
            ${treatEditing ? '' : `<span class="treat-pill">${treatEsc(t(orderedIds.has(it.id) ? 'treat_in_order' : 'treat_order'))}</span>`}
        </button>
    </li>${treatEditing && treatIconFor === it.id ? `<li class="treat-icons" role="group" aria-label="${treatEsc(t('treat_icon_pick'))}">${TREAT_ICONS.map(ic => `<button type="button" class="treat-icon-opt${ic === (it.icon || '💛') ? ' is-on' : ''}" data-set-icon="${treatEsc(ic)}" aria-pressed="${ic === (it.icon || '💛')}">${ic}</button>`).join('')}</li>` : ''}`;
    // 💡 רעיונות שעוד אין בתפריט - בעריכה, מתחת לכל חלק
    const have = new Set(treatItems.map(x => x.tkey).filter(Boolean));
    const ideas = size => [...TREAT_DEFAULTS[size], ...TREAT_IDEAS[size]].filter(([k]) => !have.has(k));
    // 🕰️ היסטוריה - פינוקים מהשבועות שעברו (בקשתה 2026-12-05: "היסטוריה קטן בעריכה שממש יראו"). השבוע מתחיל מחדש בכל שבוע
    const thisWeek = treatWeekStart();
    const past = new Map();
    treatLog.filter(r => r.done_on && r.week_start < thisWeek).forEach(r => { if (!past.has(r.week_start)) past.set(r.week_start, []); past.get(r.week_start).push(r); });
    const weeks = [...past.keys()].sort().reverse().slice(0, 8);
    const fmt = d => { const x = new Date(d + 'T12:00:00'); return x.toLocaleDateString(currentLang, { day: 'numeric', month: 'short' }); };
    const histHtml = treatEditing && weeks.length ? `<div class="treat-hist">
            <span class="treat-hist-title">${treatEsc(t('sport_history_title'))}</span>
            ${weeks.map(w => `<div class="treat-hist-row"><span class="treat-hist-wk"><bdi>${treatEsc(fmt(w))}</bdi></span><span class="treat-hist-list">${past.get(w).map(r => { const it = treatItems.find(x => x.id === r.item_id) || r; return `<span class="treat-hist-it"><span aria-hidden="true">${treatEsc(it.icon || '💛')}</span> ${treatEsc(treatName(it))}</span>`; }).join('')}</span></div>`).join('')}
        </div>` : '';
    card.innerHTML = `
        <div class="treat-head">
            <span class="treat-cup" aria-hidden="true">☕</span>
            <h3 class="treat-title">${treatEsc(t('treat_title'))}</h3>
            <button type="button" class="treat-edit" aria-pressed="${treatEditing}" aria-label="${treatEsc(t('treat_edit'))}" title="${treatEsc(t('treat_edit'))}">✏️</button>
            <button type="button" class="treat-close" aria-label="${treatEsc(t('close_btn'))}" title="${treatEsc(t('close_btn'))}">${typeof DREAM_X !== 'undefined' ? DREAM_X : '✕'}</button>
        </div>
        <p class="treat-week${doneWeek.length ? ' is-done' : ''}">${treatEsc(t(doneWeek.length ? 'treat_week_done' : 'treat_week_none'))}</p>
        ${open.length ? `<div class="treat-receipt">
            <span class="treat-receipt-title">${treatEsc(t('treat_ordered'))}</span>
            ${open.map(r => { const it = treatItems.find(x => x.id === r.item_id) || r; return `<div class="treat-receipt-row"><span>${treatEsc(it.icon || '💛')} ${treatEsc(treatName(it))}</span><span class="treat-receipt-acts"><button type="button" class="treat-done-btn" data-done="${r.id}">${treatEsc(t('treat_done_btn'))}</button><button type="button" class="treat-x treat-cancel" data-cancel="${r.id}" aria-label="${treatEsc(t('treat_cancel'))}" title="${treatEsc(t('treat_cancel'))}">${X}</button></span></div>`; }).join('')}
        </div>` : ''}
        ${doneWeek.length ? `<div class="treat-stamps">${doneWeek.map(r => { const it = treatItems.find(x => x.id === r.item_id) || r; return `<span class="treat-stamp-wrap"><span class="treat-stamp" title="${treatEsc(treatName(it))}"><span aria-hidden="true">${treatEsc(it.icon || '💛')}</span> ${treatEsc(t('treat_enjoyed'))}</span><button type="button" class="treat-undo" data-undo="${r.id}" aria-label="${treatEsc(t('treat_undo'))}: ${treatEsc(treatName(it))}" title="${treatEsc(t('treat_undo'))}">↺</button></span>`; }).join('')}</div>` : ''}
        ${histHtml}
        ${TREAT_SIZES.map(size => `<section class="treat-sec">
            <h4 class="treat-sec-h"><span>${treatEsc(t(sizeLabel[size]))}</span></h4>
            <ul class="treat-list">${treatItems.filter(it => it.size === size).map(row).join('')}</ul>
            ${treatEditing ? `<form class="treat-add" data-size="${size}" autocomplete="off"><input type="text" class="treat-in" maxlength="80" placeholder="${treatEsc(t('treat_add_ph'))}" aria-label="${treatEsc(t('treat_add_ph'))}"><button type="submit" class="treat-add-btn" aria-label="${treatEsc(t('treat_add'))}">＋</button></form>
            ${ideas(size).length ? `<div class="treat-ideas" role="group" aria-label="${treatEsc(t('treat_ideas'))}">${ideas(size).map(([k, ic]) => `<button type="button" class="treat-idea" data-idea="${k}" data-size="${size}"><span aria-hidden="true">＋ ${ic}</span> ${treatEsc(t('treat_' + k))}</button>`).join('')}</div>` : ''}` : ''}
        </section>`).join('')}
        <p class="treat-foot">${treatEsc(t('treat_weeks').replace('{n}', treatWeeksDone()))}</p>`;
    card.querySelector('.treat-close').onclick = closeTreatMenu;
    card.querySelector('.treat-edit').onclick = () => { treatEditing = !treatEditing; treatIconFor = null; treatRender(); };
    card.onclick = e => {
        const o = e.target.closest('[data-order]');
        if (o && !o.disabled) { treatOrder(o.dataset.order); return; }
        const d = e.target.closest('[data-done]');
        if (d) { treatDone(d.dataset.done); return; }
        const u = e.target.closest('[data-undo]');
        if (u) { treatUndo(u.dataset.undo); return; }
        const c = e.target.closest('[data-cancel]');
        if (c) { treatCancel(c.dataset.cancel); return; }
        const idea = e.target.closest('[data-idea]');
        if (idea) { treatAddIdea(idea.dataset.size, idea.dataset.idea); return; }
        const ib = e.target.closest('[data-icon-for]');
        if (ib) { treatIconFor = treatIconFor === ib.dataset.iconFor ? null : ib.dataset.iconFor; treatRender(); return; }
        const si = e.target.closest('[data-set-icon]');
        if (si) { treatSetIcon(treatIconFor, si.dataset.setIcon); return; }
        const rm = e.target.closest('[data-remove]');
        if (rm) treatRemove(rm.dataset.remove);
    };
    card.querySelectorAll('.treat-add').forEach(f => { f.onsubmit = e => { e.preventDefault(); treatAdd(f.dataset.size, f.querySelector('.treat-in')); }; });
}

async function treatOrder(itemId) {
    const it = treatItems.find(x => x.id === itemId);
    if (!it) return;
    const { data, error } = await supabaseClient.from('treat_log').insert({ user_id: currentUserId, item_id: it.id, tkey: it.tkey || null, name: it.tkey ? null : it.name, icon: it.icon || null, week_start: treatWeekStart() }).select().single();
    if (error || !data) { showAppToast(t('nm_save_error'), 'error'); return; }
    treatLog.push(data);
    treatRender();
    treatHomeRender();
}

// מסמן שהפינוק נעשה (מהתפריט או מהפתק במסך הבית). מחזיר true כשנשמר
async function treatMarkDone(logId) {
    const r = treatLog.find(x => x.id === logId);
    if (!r || r.done_on) return false;
    const today = getLocalDateString();
    const { error } = await supabaseClient.from('treat_log').update({ done_on: today }).eq('id', logId).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return false; }
    r.done_on = today;
    return true;
}
async function treatDone(logId) {
    if (!await treatMarkDone(logId)) return;
    treatRender();
    const card = document.getElementById('treat-card');
    const stamp = card && card.querySelector('.treat-stamp:last-child');
    if (stamp) stamp.classList.add('is-new');
    if (card && typeof spawnGentleConfettiBurst === 'function') spawnGentleConfettiBurst(card, 30, undefined, undefined, ['#f4c95d', '#ffd1dc', '#c9a2ff', '#ffffff']);
    treatHomeRender();
    // 🏅 שבוע עם פינוק - אולי נפתח הישג קטן חדש של היעדים השבועיים
    if (typeof glibWeeklyAfterAchieved === 'function') glibWeeklyAfterAchieved();
}

// 🧾 ההזמנה של השבוע - פתק קטן שמרחף במסך הבית (בקשתה 2026-12-05: "עדיף למעלה כפתק כזה או משהו מרחף כמו אוכל שהזמינו"):
// מתחת לצ'יפים של התאריך, עד שנוגעים ב"עשיתי ✓" - ואז חותמת "נהניתי!" והפתק עף. נגיעה בשם פותחת את התפריט
let treatHomeLoading = false;
// 🏠 מתג בשורה של תפריט הפינוקים ב"בשבילי" - בלי הפתק במסך הבית (בקשתה 2026-12-07: "שיהיה לו מתג לכבות גם אם מישהו לא רוצה
// שזה יהיה על המסך הראשי ממש שם שהמתג יהיה"). נשמר בחשבון (calPrefs.treatHome; בלי ערך = דלוק)
function treatHomeOn() { return !(typeof calPrefs !== 'undefined' && calPrefs && calPrefs.treatHome === false); }
async function treatSetHome(on) {
    if (typeof calLoadServerPrefs === 'function') await calLoadServerPrefs();
    if (typeof calSavePrefs === 'function') calSavePrefs({ treatHome: !!on });
    treatHomeRender();
}
async function treatHomeRender() {
    const box = document.getElementById('home-treat-ticket');
    if (!box || box.classList.contains('is-stamped')) return;
    const hide = () => { box.classList.add('hidden'); box.innerHTML = ''; };
    if (!currentUserId || !supabaseClient || !treatHomeOn()) { hide(); return; }
    if (treatLoadedFor !== currentUserId && treatLogFor !== currentUserId) {
        hide();
        if (treatHomeLoading) return;
        treatHomeLoading = true;
        try { await treatLoadLog(); } catch {} finally { treatHomeLoading = false; }
        if (treatLoadedFor !== currentUserId && treatLogFor !== currentUserId) return;
    }
    const open = treatThisWeek().filter(r => !r.done_on);
    if (!open.length) { hide(); return; }
    const r = open[0];
    const it = treatItems.find(x => x.id === r.item_id) || r;
    box.innerHTML = `<button type="button" class="htt-main" aria-label="${treatEsc(t('treat_title'))}: ${treatEsc(treatName(it))}">
            <span class="htt-eyebrow"><span aria-hidden="true">☕</span> ${treatEsc(t('treat_ordered'))}${open.length > 1 ? ` <b class="htt-more">+${open.length - 1}</b>` : ''}</span>
            <span class="htt-name"><span aria-hidden="true">${treatEsc(it.icon || '💛')}</span> ${treatEsc(treatName(it))}</span>
        </button>
        <button type="button" class="htt-done">${treatEsc(t('treat_done_btn'))}</button>`;
    box.querySelector('.htt-main').onclick = () => openTreatMenu();
    box.querySelector('.htt-done').onclick = () => treatHomeDone(r.id);
    box.classList.remove('hidden');
}
async function treatHomeDone(logId) {
    const box = document.getElementById('home-treat-ticket');
    const btn = box && box.querySelector('.htt-done');
    if (btn) btn.disabled = true;
    if (!await treatMarkDone(logId)) { if (btn) btn.disabled = false; return; }
    if (!box) return;
    box.classList.add('is-stamped');
    const stamp = document.createElement('span');
    stamp.className = 'htt-stamp';
    stamp.setAttribute('role', 'status');
    stamp.textContent = t('treat_enjoyed');
    box.appendChild(stamp);
    // ↺ נלחץ בטעות? כמה שניות אפשר לבטל, לפני שהפתק עף
    const undo = document.createElement('button');
    undo.type = 'button';
    undo.className = 'htt-undo';
    undo.textContent = '↺ ' + t('treat_undo_short');
    undo.setAttribute('aria-label', t('treat_undo'));
    box.appendChild(undo);
    if (typeof spawnGentleConfettiBurst === 'function') spawnGentleConfettiBurst(box, 24, undefined, undefined, ['#f4c95d', '#ffd1dc', '#c9a2ff', '#ffffff']);
    if (typeof glibWeeklyAfterAchieved === 'function') glibWeeklyAfterAchieved();
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let leaveT = null;
    const timer = setTimeout(() => {
        undo.disabled = true;
        box.classList.add('is-leaving');
        leaveT = setTimeout(() => { box.classList.remove('is-stamped', 'is-leaving'); treatHomeRender(); }, reduce ? 0 : 650);
    }, 4000);
    undo.onclick = async () => {
        clearTimeout(timer);
        if (leaveT) return;
        undo.disabled = true;
        if (!await treatUnmarkDone(logId)) { box.classList.remove('is-stamped'); treatHomeRender(); return; }
        box.classList.remove('is-stamped', 'is-leaving');
        treatHomeRender();
        if (document.getElementById('treat-card')) treatRender();
    };
}

// ➕ פינוק משלי - חכם יותר (בקשתה 2026-12-05): אימוג'י בתחילת השם הופך לאייקון, אחרת נבחר אייקון מתאים לפי המילים;
// שם של פינוק מוכן (בשפה הנוכחית) נשמר כפינוק המוכן (מתורגם); ופינוק שכבר בתפריט לא נכנס פעמיים - הוא מהבהב
async function treatAdd(size, input) {
    let name = String(input && input.value || '').replace(/\s+/g, ' ').trim();
    let icon = null;
    const em = name.match(/^(\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*)\s*/u);
    if (em) { icon = em[1]; name = name.slice(em[0].length).trim(); }
    name = name.slice(0, 80);
    if (!name) { if (input) input.focus(); return; }
    const norm = treatNorm(name);
    const dup = treatItems.find(x => treatNorm(treatName(x)) === norm);
    if (dup) { treatFlash(dup.id); if (input) { input.value = ''; input.focus(); } return; }
    const known = treatAllKnown().find(k => treatNorm(t('treat_' + k.tkey)) === norm);
    if (known && !icon) { await treatAddIdea(size, known.tkey); if (input) input.value = ''; return; }
    if (!icon) icon = treatGuessIcon(name);
    const data = await treatInsert({ name, icon, size });
    if (!data) return;
    treatRender();
    const again = document.querySelector(`.treat-add[data-size="${size}"] .treat-in`);
    if (again) again.focus();
}
// 💡 רעיון מוכן → לתפריט, בחלק שבו נגעו בו
async function treatAddIdea(size, tkey) {
    if (treatItems.some(x => x.tkey === tkey)) { treatFlash(treatItems.find(x => x.tkey === tkey).id); return; }
    const k = treatAllKnown().find(x => x.tkey === tkey);
    if (!k) return;
    if (await treatInsert({ tkey, icon: k.icon, size: TREAT_SIZES.includes(size) ? size : k.size })) treatRender();
}
async function treatInsert(row) {
    const sort = treatItems.filter(x => x.size === row.size).reduce((m, x) => Math.max(m, Number(x.sort_order) || 0), 0) + 10;
    const { data, error } = await supabaseClient.from('treat_items').insert({ user_id: currentUserId, ...row, sort_order: sort }).select().single();
    if (error || !data) { showAppToast(t('error_adding_item') + (error ? error.message : ''), 'error'); return null; }
    treatItems.push(data);
    return data;
}
// פינוק שכבר בתפריט - מהבהב, כדי שיראו שהוא כבר שם
function treatFlash(itemId) {
    const el = document.querySelector(`#treat-card [data-order="${itemId}"]`);
    const li = el && el.closest('.treat-row');
    if (!li) return;
    li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    li.classList.remove('is-flash');
    void li.offsetWidth;
    li.classList.add('is-flash');
    setTimeout(() => li.classList.remove('is-flash'), 1600);
}
async function treatSetIcon(itemId, icon) {
    const it = treatItems.find(x => x.id === itemId);
    if (!it || !TREAT_ICONS.includes(icon)) return;
    const { error } = await supabaseClient.from('treat_items').update({ icon }).eq('id', itemId).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    it.icon = icon;
    treatIconFor = null;
    treatRender();
}
// ↺ "עשיתי" שנלחץ בטעות - חוזר להזמנה (בקשתה 2026-12-05: "שתהיה אפשרות להוריד פינוק שבטעות לחצתי עשיתי")
async function treatUnmarkDone(logId) {
    const r = treatLog.find(x => x.id === logId);
    if (!r || !r.done_on) return false;
    const { error } = await supabaseClient.from('treat_log').update({ done_on: null }).eq('id', logId).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return false; }
    r.done_on = null;
    return true;
}
async function treatUndo(logId) {
    if (!await treatUnmarkDone(logId)) return;
    treatRender();
    treatHomeRender();
}
// ✕ הזמנה שלא רוצים - יורדת (הפינוק נשאר בתפריט)
async function treatCancel(logId) {
    const { error } = await supabaseClient.from('treat_log').delete().eq('id', logId).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    treatLog = treatLog.filter(x => x.id !== logId);
    treatRender();
    treatHomeRender();
}

async function treatRemove(itemId) {
    const { error } = await supabaseClient.from('treat_items').delete().eq('id', itemId).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    treatItems = treatItems.filter(x => x.id !== itemId);
    treatRender();
}
