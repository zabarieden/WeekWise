// ☕ תפריט הפינוקים (בקשתה 2026-12-02: "טבלה של מה עושה לי טוב ונעים ולעשות את זה לפחות פעם בשבוע - אולי לקשר את זה
// איכשהוא לדברים הקטנים של השבועיים"; הבחירה שלה: רעיון 4 - "תפריט פינוקים"). כרטיס כמו תפריט של בית קפה: קטנים (5 דקות),
// בינוניים (חצי שעה) וגדולים (יום). כל שבוע "מזמינים" פינוק (נגיעה בשורה) ומסמנים "עשיתי" - חותמת "נהניתי!". שבוע עם פינוק
// נספר בהישגים הקטנים של היעדים השבועיים (goals-library.js GLIB_WK_BADGES). הכפתור - בראש "היעדים שלי", ליד יומן החלומות.
// treat_items = התפריט האישי (בפעם הראשונה - 15 פינוקים מוכנים, tkey = טקסט מתורגם); treat_log = הזמנות השבוע (done_on = נעשה)
const TREAT_SIZES = ['small', 'medium', 'big'];
const TREAT_DEFAULTS = {
    small: [['song', '🎶'], ['tea', '🍵'], ['sun', '🌤️'], ['stretch', '🧘'], ['scent', '🌸']],
    medium: [['bath', '🛁'], ['nature', '🌳'], ['book', '📖'], ['coffee', '☕'], ['nap', '😴']],
    big: [['sea', '🌊'], ['spa', '💆'], ['trip', '🚗'], ['free_day', '🏖️'], ['movies', '🎬']],
};
let treatItems = [];
let treatLog = [];
let treatLoadedFor = null;
let treatEditing = false;

function treatEsc(s) { return escapeHtmlForReport(s == null ? '' : String(s)); }
function treatName(x) { return x && x.tkey ? t('treat_' + x.tkey) : String((x && x.name) || ''); }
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
function closeTreatMenu() { document.querySelectorAll('.treat-ov').forEach(x => x.remove()); }

function treatRender() {
    const card = document.getElementById('treat-card');
    if (!card) return;
    const week = treatThisWeek();
    const doneWeek = week.filter(r => r.done_on);
    const open = week.filter(r => !r.done_on);
    const sizeLabel = { small: 'treat_small', medium: 'treat_medium', big: 'treat_big' };
    const orderedIds = new Set(open.map(r => r.item_id));
    const row = it => `<li class="treat-row${orderedIds.has(it.id) ? ' is-ordered' : ''}">
        ${treatEditing ? `<button type="button" class="treat-x" data-remove="${it.id}" aria-label="${treatEsc(t('treat_remove'))}" title="${treatEsc(t('treat_remove'))}">${typeof DREAM_X !== 'undefined' ? DREAM_X : '✕'}</button>` : ''}
        <button type="button" class="treat-item" data-order="${it.id}" ${treatEditing || orderedIds.has(it.id) ? 'disabled' : ''}>
            <span class="treat-ic" aria-hidden="true">${treatEsc(it.icon || '💛')}</span>
            <span class="treat-name">${treatEsc(treatName(it))}</span>
            <span class="treat-dots" aria-hidden="true"></span>
            <span class="treat-pill">${treatEsc(t(orderedIds.has(it.id) ? 'treat_in_order' : 'treat_order'))}</span>
        </button>
    </li>`;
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
            ${open.map(r => { const it = treatItems.find(x => x.id === r.item_id) || r; return `<div class="treat-receipt-row"><span>${treatEsc(it.icon || '💛')} ${treatEsc(treatName(it))}</span><button type="button" class="treat-done-btn" data-done="${r.id}">${treatEsc(t('treat_done_btn'))}</button></div>`; }).join('')}
        </div>` : ''}
        ${doneWeek.length ? `<div class="treat-stamps">${doneWeek.map(r => { const it = treatItems.find(x => x.id === r.item_id) || r; return `<span class="treat-stamp" title="${treatEsc(treatName(it))}"><span aria-hidden="true">${treatEsc(it.icon || '💛')}</span> ${treatEsc(t('treat_enjoyed'))}</span>`; }).join('')}</div>` : ''}
        ${TREAT_SIZES.map(size => `<section class="treat-sec">
            <h4 class="treat-sec-h"><span>${treatEsc(t(sizeLabel[size]))}</span></h4>
            <ul class="treat-list">${treatItems.filter(it => it.size === size).map(row).join('')}</ul>
            ${treatEditing ? `<form class="treat-add" data-size="${size}" autocomplete="off"><input type="text" class="treat-in" maxlength="80" placeholder="${treatEsc(t('treat_add_ph'))}" aria-label="${treatEsc(t('treat_add_ph'))}"><button type="submit" class="treat-add-btn" aria-label="${treatEsc(t('treat_add'))}">＋</button></form>` : ''}
        </section>`).join('')}
        <p class="treat-foot">${treatEsc(t('treat_weeks').replace('{n}', treatWeeksDone()))}</p>`;
    card.querySelector('.treat-close').onclick = closeTreatMenu;
    card.querySelector('.treat-edit').onclick = () => { treatEditing = !treatEditing; treatRender(); };
    card.onclick = e => {
        const o = e.target.closest('[data-order]');
        if (o && !o.disabled) { treatOrder(o.dataset.order); return; }
        const d = e.target.closest('[data-done]');
        if (d) { treatDone(d.dataset.done); return; }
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
async function treatHomeRender() {
    const box = document.getElementById('home-treat-ticket');
    if (!box || box.classList.contains('is-stamped')) return;
    const hide = () => { box.classList.add('hidden'); box.innerHTML = ''; };
    if (!currentUserId || !supabaseClient) { hide(); return; }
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
    if (typeof spawnGentleConfettiBurst === 'function') spawnGentleConfettiBurst(box, 24, undefined, undefined, ['#f4c95d', '#ffd1dc', '#c9a2ff', '#ffffff']);
    if (typeof glibWeeklyAfterAchieved === 'function') glibWeeklyAfterAchieved();
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => {
        box.classList.add('is-leaving');
        setTimeout(() => { box.classList.remove('is-stamped', 'is-leaving'); treatHomeRender(); }, reduce ? 0 : 650);
    }, 1500);
}

async function treatAdd(size, input) {
    const name = String(input && input.value || '').trim().slice(0, 80);
    if (!name) { if (input) input.focus(); return; }
    const sort = treatItems.filter(x => x.size === size).reduce((m, x) => Math.max(m, Number(x.sort_order) || 0), 0) + 10;
    const { data, error } = await supabaseClient.from('treat_items').insert({ user_id: currentUserId, name, icon: '💛', size, sort_order: sort }).select().single();
    if (error || !data) { showAppToast(t('error_adding_item') + (error ? error.message : ''), 'error'); return; }
    treatItems.push(data);
    treatRender();
    const again = document.querySelector(`.treat-add[data-size="${size}"] .treat-in`);
    if (again) again.focus();
}

async function treatRemove(itemId) {
    const { error } = await supabaseClient.from('treat_items').delete().eq('id', itemId).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    treatItems = treatItems.filter(x => x.id !== itemId);
    treatRender();
}
