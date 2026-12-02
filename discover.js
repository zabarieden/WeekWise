// 🎁 discover.js - "מסע הגילויים" (הבחירה שלה 2026-12-02 מתוך 21 רעיונות: 1 + 4 + 8 + 12 + 14 + 17 + 18 + 19 + 20 + 21).
// כל יום-יומיים מוצג עוד דבר שכבר קיים באפליקציה - שום דבר לא ננעל, הכול זמין מהיום הראשון:
//  1  בועת "חדש" שמצביעה על המקום עצמו (במסך הבית - על הדבר, ומה שבתפריט - על ☰), עם "לנסות" / "לא עכשיו"
//  4 + 20  לוח של 21 חלונות שהוא גם האלבום של מה שנפתח (נגיעה בחלון פתוח מביאה לשם)
//  8  אותו מסלול לכולם, ומה שכבר בשימוש מדולג (הבא בתור עולה במקומו)
//  12 שבוע ראשון - כל יום, ואחר כך כל יומיים. סופרים ימים שנכנסו בהם לאפליקציה (app_opens), לא ימים בלוח
//  14 התיק - בלי "חדש": תיק קטן שמתנדנד עם שאלה
//  17 דבר אחד ביום לכל היותר · 18 "לא עכשיו" (חוזר ביום אחר) + מתג בהגדרות · 19 גם לוותיקים (כל אחד מתחיל מהיום שלו)
//  21 לא ביום של סיור, ולא כשפתוחים הזמנת המים, חגיגה או חלון אחר - מחכים ליום הבא
// המצב נשמר בחשבון (calendar_prefs.disc) - אותו מסע בכל המכשירים. נטען אחרי app.js, home.js, water.js ו-progress.js
'use strict';

// 🎁 מתנה סגולה מצוירת במקום האימוג'י (לפי בקשה מפורשת, 2026-12-02: "האייקון של המתנות שיהיה בצבע סגול וחמוד וקופץ שנוגעים בו
// כמו הפח") - אותה זכוכית סגולה כמו הפח (#bin-glass), והמכסה עם הפפיון קופץ בנגיעה (is-pop) ובמעבר עכבר
const GIFT_SVG = '<svg class="ic-gift" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect class="gift-body" x="4.6" y="11.2" width="14.8" height="9.6" rx="2"/><path class="gift-rib" d="M12 11.2v9.6"/><path class="gift-shine" d="M6.8 13.4v4.4"/><g class="gift-lid"><rect x="3.4" y="7.7" width="17.2" height="3.9" rx="1.5"/><path d="M12 7.7v3.9"/><path class="gift-bow" d="M12 7.5c-1.5-2.8-5-3.2-5-1.2 0 1.2 1.7 1.4 5 1.2zM12 7.5c1.5-2.8 5-3.2 5-1.2 0 1.2-1.7 1.4-5 1.2z"/></g></svg>';
function discGiftPop(root) {
    const ic = root && (root.classList && root.classList.contains('ic-gift') ? root : root.querySelector && root.querySelector('.ic-gift'));
    if (!ic) return;
    ic.classList.remove('is-pop');
    void ic.getBoundingClientRect();
    ic.classList.add('is-pop');
}
document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('button, a, [role="button"]'); if (b) discGiftPop(b); }, true);
document.addEventListener('DOMContentLoaded', () => { document.querySelectorAll('.gift-slot').forEach(s => { s.innerHTML = GIFT_SVG; }); });
// 🔄 גרסת המסע: 2 = מתחילים מחדש מהיום (לפי בקשה מפורשת, 2026-12-02: "ותתחיל את מסע הגילויים מעכשיו כאילו רק פתחתי")
const DISC_V = 2;

function discEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function discQ(sel) { const el = document.querySelector(sel); return el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' ? el : null; }
function discMenuBtn() { return discQ('#btn-hamburger-menu') || discQ('#btn-categories-menu'); }
async function discHas(table, filter) {
    try {
        let q = supabaseClient.from(table).select('id').eq('user_id', currentUserId);
        if (filter) q = filter(q);
        const { data, error } = await q.limit(1);
        return !error && !!(data && data.length);
    } catch { return false; }
}
const discNo = async () => false;
// המסלול: 21 תחנות. at = על מה הבועה מצביעה במסך הבית (בלי at - על ☰), go = לאן "לנסות" מביא
const DISC_STEPS = [
    { id: 'notes', icon: '📝', title: 'notes_title', at: () => discQ('#home-note-line'), go: () => { const i = document.getElementById('home-note-input'); if (i) i.focus(); }, used: () => discHas('my_center_tasks', q => q.in('task_type', ['important', 'weekly'])) },
    { id: 'weather', icon: '⛅', title: 'disc_t_weather', kind: 'weather', at: () => discQ('#home-greeting-date'), used: async () => typeof isHomeWeatherOn === 'function' && isHomeWeatherOn() },
    { id: 'water', icon: '💧', title: 'water_title', kind: 'water', at: () => discQ('#myday-water-tile'), used: async () => (typeof waterP === 'function' && !!waterP().invite) || discHas('water_logs') },
    { id: 'routine', icon: '⏰', title: 'daily_board_title', go: () => openDailyBoardModal(), used: () => discHas('routine_items') },
    { id: 'focus', icon: '◎', title: 'home_focus_label', at: () => discQ('#btn-home-focus'), go: () => { if (typeof toggleHomeFocus === 'function') toggleHomeFocus(true); }, used: discNo },
    { id: 'sport', icon: '🏋️', title: 'hamburger_sport_tracking_label', go: () => navigateFromMenu('sport-section'), used: () => discHas('workout_plan') },
    { id: 'goals', icon: '🎯', title: 'vision_board_menu_label', go: () => openGoalsVisionDrawer(), used: () => discHas('vision_goals') },
    { id: 'bag', icon: '🎒', title: 'study_menu_label', kind: 'bag', go: () => openNotebooksSection(), used: () => discHas('project_notebooks') },
    { id: 'recipes', icon: '🍲', title: 'nav_recipes', go: () => navigateFromMenu('nutrition-section', 'recipes'), used: () => discHas('recipes') },
    { id: 'calendar', icon: '📅', title: 'nav_myweek', go: () => navigateFromMenu('schedule-section'), used: () => discHas('calendar_events') },
    { id: 'budget', icon: '💰', title: 'bottom_tab_finance', go: () => navigateFromMenu('finance-section'), used: () => discHas('budget_tracker') },
    { id: 'books', icon: '📚', title: 'books_menu_label', go: () => openBooksSection(), used: () => discHas('books') },
    { id: 'shopping', icon: '🛒', title: 'general_title', go: () => navigateFromMenu('my-center-section', 'shopping'), used: () => discHas('my_center_tasks', q => q.eq('task_type', 'general')) },
    { id: 'receipts', icon: '🧾', title: 'receipts_entry_title', go: () => navigateFromMenu('receipts-section'), used: () => discHas('receipts') },
    { id: 'meals', icon: '🍽️', title: 'nutrition_daily_tracker_title', go: () => navigateFromMenu('nutrition-section', 'meals'), used: () => discHas('calorie_tracker') },
    { id: 'ach', icon: '🏆', title: 'prog_tab_progress', go: () => { if (typeof openAchievements === 'function') openAchievements(); }, used: discNo },
    { id: 'change', icon: '🔄', title: 'chg_title', go: () => { openGoalsVisionDrawer(); setTimeout(() => { const b = document.getElementById('gv-change-btn'); if (b) b.click(); }, 500); }, used: discNo },
    { id: 'themes', icon: '🎨', title: 'disc_t_themes', go: () => { openSettingsDrawer(); setTimeout(() => { if (typeof openSettingsSubscreen === 'function') openSettingsSubscreen('appearance'); }, 320); }, used: async () => /sparkle/.test(document.documentElement.getAttribute('data-color-theme') || '') },
    { id: 'notelook', icon: '🗒️', title: 'disc_t_notelook', go: () => navigateFromMenu('my-center-section', 'notes'), used: discNo },
    { id: 'ai', icon: '🌟', title: 'ai_brain_fab_title', at: () => discQ('#btn-ai-brain-fab'), go: () => { if (typeof openAiChat === 'function') openAiChat(); }, used: discNo },
    { id: 'all', icon: GIFT_SVG, title: 'disc_t_all', kind: 'all', used: discNo },
];
// "לסיור קצר" כשחוזרים לגילוי מהאלבום: שלבי הסיור של האפליקציה ששייכים לו (אם יש)
function discTourSteps(step) {
    if (typeof APP_TOUR_STEPS === 'undefined') return null;
    const pick = f => { const list = APP_TOUR_STEPS.filter(f); return list.length ? list : null; };
    if (step.id === 'routine') return pick(s => s.ch === 'routine');
    if (step.id === 'focus') return pick(s => s.ctx === 'focus');
    if (step.id === 'goals') return pick(s => s.ch === 'goals');
    if (step.id === 'bag') return pick(s => s.ctx === 'notebooks');
    if (step.id === 'ai') return pick(s => s.ch === 'ai');
    return null;
}

// ---------- המצב ----------
function discState() { const d = typeof calPrefs !== 'undefined' && calPrefs && calPrefs.disc; return d && typeof d === 'object' && d.v === DISC_V ? d : {}; }
function discSave(patch) { if (typeof calSavePrefs === 'function') calSavePrefs({ disc: { ...discState(), ...patch, v: DISC_V } }); }
function discMark(id, val) { discSave({ shown: { ...(discState().shown || {}), [id]: val } }); }
// כמה תחנות כבר אפשר לראות ביום n של המסע: שבוע ראשון - כל יום, אחר כך כל יומיים
function discAllowed(n) { return n <= 7 ? n : 7 + Math.floor((n - 7) / 2); }
// "נראה" = הוצג (נוסה / לא עכשיו שכבר עבר / נסגר). 'had' = כבר היה בשימוש ודולג, 'later:<תאריך>' = חוזר מחר
function discWasShown(v) { return !!v && v !== 'had' && !String(v).startsWith('later:'); }
async function discOpenDays() {
    try {
        const { count, error } = await supabaseClient.from('app_opens').select('day', { count: 'exact', head: true }).eq('user_id', currentUserId);
        return error ? null : (Number(count) || 0);
    } catch { return null; }
}
function discBusy() {
    if (typeof appTourActive !== 'undefined' && appTourActive) return true;
    if (document.querySelector('.app-tour-layer, .water-inv, .glass-ach-overlay, .apple-modal.open, .nm-story-overlay, .hamburger-drawer-overlay.open, .goals-view.open, .disc-pop, .disc-board-ov, .nm1-stage, .tab-content.active-tab')) return true;
    const today = getLocalDateString();
    try { if (localStorage.getItem(`weekwise_tour_day_${currentUserId || 'x'}`) === today) return true; } catch {}
    // הזמנת המים של היום השלישי כבר הופיעה היום
    try { if (typeof waterP === 'function' && String(waterP().invite || '').endsWith(today)) return true; } catch {}
    return false;
}

// ---------- הבדיקה היומית (מ"היום שלי" / מסך הבית, כמה שניות אחרי הפתיחה) ----------
let discChecking = false;
let discCheckedDay = '';
async function discMaybeShow() {
    if (discChecking || !supabaseClient || !currentUserId) return;
    const today = getLocalDateString();
    if (discCheckedDay === today) return;
    discChecking = true;
    try {
        if (typeof calLoadServerPrefs === 'function') await calLoadServerPrefs();
        syncDiscSettingsToggle();
        const st = discState();
        if (st.off || st.last === today) { discCheckedDay = today; return; }
        const opens = await discOpenDays();
        if (opens === null) return;
        let start = Number(st.start) || 0;
        if (!start) { start = Math.max(1, opens); discSave({ start }); }
        const n = Math.max(1, opens - start + 1);
        const shown = { ...(st.shown || {}) };
        if (DISC_STEPS.filter(s => discWasShown(shown[s.id])).length >= discAllowed(n)) { discCheckedDay = today; return; }
        let step = null;
        for (const s of DISC_STEPS) {
            const v = shown[s.id];
            if (discWasShown(v) || v === 'had') continue;
            if (String(v || '').startsWith('later:') && v.slice(6) >= today) continue;
            if (s.id !== 'all' && await s.used()) { shown[s.id] = 'had'; continue; }
            step = s;
            break;
        }
        if (JSON.stringify(shown) !== JSON.stringify(st.shown || {})) discSave({ shown });
        if (!step) { discCheckedDay = today; return; }
        // 21: רק כשהמסך רגוע - ואם לא, ננסה בפתיחה הבאה
        await new Promise(r => setTimeout(r, 1500));
        if (discBusy()) return;
        discCheckedDay = today;
        discShow(step);
    } finally { discChecking = false; }
}

// ---------- הבועה (1) ----------
let discPopCleanup = null;
function discClosePop() { if (discPopCleanup) { const f = discPopCleanup; discPopCleanup = null; f(); } }
// opts.replay - חזרה לגילוי מהאלבום (לפי בקשה מפורשת, 2026-12-02: "כל פעם שלוחצים על משהו שכבר נפתח זה יכול להראות שוב את
// הסיור שלו"): אותה בועה בלי לשנות את מצב המסע, ומה שיש לו שלבים בסיור - "לסיור קצר" מריץ אותם
// 🎁 רגע הפתיחה (הבחירה שלה, 2026-12-02: "פתיחת גילוי: 1" מתוך 10): המתנה הסגולה מופיעה במקום, המכסה עף, נצנצים זהב
// מתפזרים - ואז הבועה עולה מתוך הקופסה. בלי תנועה (prefers-reduced-motion) - ישר לבועה
function discOpenFx(target) {
    return new Promise(res => {
        try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) { res(); return; } } catch {}
        const r = target.getBoundingClientRect();
        const fx = document.createElement('div');
        fx.className = 'disc-open-fx';
        fx.setAttribute('aria-hidden', 'true');
        fx.style.left = `${Math.min(Math.max(48, r.left + r.width / 2), innerWidth - 48)}px`;
        fx.style.top = `${Math.min(Math.max(70, r.top + r.height / 2), innerHeight - 90)}px`;
        const sparks = [[-52, -46], [54, -50], [-64, 10], [62, 16], [0, -72], [-28, 56], [32, 58], [-10, -40]]
            .map(([x, y], i) => `<i class="disc-fx-sp" style="--dx:${x}px;--dy:${y}px;animation-delay:${(0.36 + i * 0.03).toFixed(2)}s"></i>`).join('');
        fx.innerHTML = `<span class="disc-fx-gift">${GIFT_SVG}</span>${sparks}`;
        document.body.appendChild(fx);
        setTimeout(() => { fx.remove(); res(); }, 950);
    });
}
async function discShow(step, opts = {}) {
    discClosePop();
    const today = getLocalDateString();
    const replay = !!opts.replay;
    const tour = replay ? discTourSteps(step) : null;
    // בחזרה מהאלבום - שום דבר לא נשמר במסע
    const mark = (id, val) => { if (!replay) discMark(id, val); };
    if (!replay) discSave({ last: today, lastId: step.id });
    // 💧 המים - ההזמנה הקיימת של היום השלישי (כמה לשתות ואיפה מוסיפים)
    if (step.kind === 'water' && !replay) {
        const tile = step.at();
        if (tile && typeof waterInviteOpen === 'function') { mark(step.id, 'seen'); await discOpenFx(tile); waterInviteOpen(tile); return; }
    }
    const target = (step.at && step.at()) || discMenuBtn();
    if (!target) { if (!replay) discSave({ last: '' }); return; }
    if (!replay) await discOpenFx(target);
    const pop = document.createElement('div');
    pop.className = 'disc-pop' + (replay ? '' : ' is-from-gift');
    pop.setAttribute('role', 'dialog');
    const title = t(step.title);
    pop.setAttribute('aria-label', title);
    const bag = step.kind === 'bag';
    const goLabel = tour ? t('disc_tour') : step.kind === 'weather' ? t('disc_keep') : bag ? t('disc_peek') : step.kind === 'all' ? t('disc_album') : t('disc_try');
    pop.innerHTML = `${bag ? `<span class="disc-bag" aria-hidden="true">🎒</span>` : replay ? '' : `<span class="disc-new">${discEsc(t('water_inv_new'))}</span>`}
        <p class="disc-title">${bag ? '' : `<span aria-hidden="true">${step.icon}</span> `}${discEsc(bag ? t('disc_bag_q') : title)}</p>
        <p class="disc-text">${discEsc(t('disc_x_' + step.id))}</p>
        <div class="disc-btns"><button type="button" class="disc-go" data-disc-go>${discEsc(goLabel)}</button><button type="button" class="disc-later" data-disc-later>${discEsc(t('water_inv_no'))}</button></div>
        <button type="button" class="disc-album-link" data-disc-board>${GIFT_SVG} ${discEsc(t('disc_board_title'))}</button>
        <i class="disc-arrow" aria-hidden="true"></i>`;
    // ⛅ מזג אוויר: השמיים מראים דוגמה כל עוד הבועה פתוחה
    const wxPreview = step.kind === 'weather' && typeof applyHomeWeather === 'function';
    if (wxPreview) applyHomeWeather({ sky: 'partly', day: true, preview: true });
    const place = () => {
        if (!target.isConnected) { cleanup(); return; }
        const r = target.getBoundingClientRect();
        const w = Math.min(300, innerWidth - 32);
        pop.style.width = w + 'px';
        const h = pop.offsetHeight;
        const cx = r.left + r.width / 2;
        const left = Math.min(Math.max(16, cx - w / 2), innerWidth - 16 - w);
        const above = r.top > h + 24 && !(r.top < innerHeight / 3);
        pop.style.left = left + 'px';
        pop.style.top = Math.max(8, above ? r.top - h - 14 : r.bottom + 14) + 'px';
        pop.classList.toggle('is-below', !above);
        pop.style.setProperty('--arrow-x', Math.min(Math.max(14, cx - left - 8), w - 30) + 'px');
    };
    const outside = e => { if (!pop.contains(e.target)) { mark(step.id, 'seen'); cleanup(); } };
    const cleanup = (keepWx) => {
        pop.remove();
        target.classList.remove('disc-ring');
        removeEventListener('resize', place);
        document.removeEventListener('scroll', place, true);
        document.removeEventListener('click', outside, true);
        if (wxPreview && !keepWx && typeof refreshHomeWeather === 'function') refreshHomeWeather(false);
        discPopCleanup = null;
    };
    discPopCleanup = cleanup;
    pop.addEventListener('click', async e => {
        if (e.target.closest('[data-disc-later]')) { mark(step.id, `later:${today}`); cleanup(); return; }
        if (e.target.closest('[data-disc-board]')) { mark(step.id, 'seen'); cleanup(); discOpenBoard(); return; }
        if (!e.target.closest('[data-disc-go]')) return;
        mark(step.id, 'tried');
        if (tour) {
            cleanup();
            const keep = step.id === 'routine';
            if (keep && typeof openDailyBoardModal === 'function') await openDailyBoardModal();
            if (typeof openAppTour === 'function') openAppTour(true, null, { steps: tour, keepScreen: keep });
            return;
        }
        if (step.kind === 'water' && replay) { cleanup(); navigateFromMenu('nutrition-section', 'water'); return; }
        if (step.kind === 'weather') {
            cleanup(true);
            const tg = document.getElementById('home-weather-toggle');
            if (tg) tg.checked = true;
            if (typeof toggleHomeWeather === 'function') await toggleHomeWeather();
            return;
        }
        cleanup();
        if (step.kind === 'all') { discOpenBoard(); return; }
        try { if (step.go) step.go(); } catch {}
    });
    document.body.appendChild(pop);
    target.classList.add('disc-ring');
    place();
    addEventListener('resize', place);
    document.addEventListener('scroll', place, true);
    setTimeout(() => document.addEventListener('click', outside, true), 0);
}

// ---------- הלוח / האלבום (4 + 20) ----------
function discOpenBoard() {
    document.querySelectorAll('.disc-board-ov').forEach(x => x.remove());
    const ov = document.createElement('div');
    ov.className = 'disc-board-ov';
    const render = () => {
        const st = discState();
        const shown = st.shown || {};
        const today = getLocalDateString();
        ov.innerHTML = `<div class="disc-board" role="dialog" aria-modal="true" aria-label="${discEsc(t('disc_board_title'))}">
            <h3>${GIFT_SVG} ${discEsc(t('disc_board_title'))}</h3>
            <p class="disc-board-sub">${discEsc(t('disc_board_sub'))}</p>
            <div class="disc-grid">${DISC_STEPS.map((s, i) => {
                const v = shown[s.id];
                const open = discWasShown(v) || v === 'had';
                const isToday = open && st.last === today && st.lastId === s.id;
                return open
                    ? `<button type="button" class="disc-win is-open${isToday ? ' is-today' : ''}" data-disc-win="${s.id}"><span class="disc-win-ic" aria-hidden="true">${s.icon}</span><span class="disc-win-t">${discEsc(t(s.title))}</span></button>`
                    : `<span class="disc-win" aria-label="${discEsc(t('disc_soon'))}"><b><bdi>${i + 1}</bdi></b></span>`;
            }).join('')}</div>
            <label class="disc-switch-row"><span>${discEsc(t('disc_switch'))}</span><span class="switch"><input type="checkbox" data-disc-switch${st.off ? '' : ' checked'}><span class="switch-slider"></span></span></label>
            <button type="button" class="btn-clear-specific disc-board-close" data-disc-close>${discEsc(t('close_btn'))}</button>
        </div>`;
    };
    render();
    ov.addEventListener('click', e => {
        if (e.target === ov || e.target.closest('[data-disc-close]')) { ov.remove(); return; }
        const w = e.target.closest('[data-disc-win]');
        if (w) {
            // חלון שכבר נפתח - הבועה שלו מופיעה שוב במקום עצמו (ו"לסיור קצר" כשיש לו שלבים בסיור)
            const s = DISC_STEPS.find(x => x.id === w.dataset.discWin);
            if (!s || s.kind === 'all') return;
            ov.remove();
            const settings = document.getElementById('modal-settings-drawer');
            if (settings && settings.classList.contains('open')) { if (typeof backToSettingsMain === 'function') backToSettingsMain(); closeModal('modal-settings-drawer'); }
            if (typeof goHome === 'function') goHome();
            setTimeout(() => discShow(s, { replay: true }), 380);
        }
    });
    ov.addEventListener('change', e => {
        if (e.target.matches('[data-disc-switch]')) { discSave({ off: !e.target.checked }); syncDiscSettingsToggle(); }
    });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
}
// המתג בהגדרות (18)
function syncDiscSettingsToggle() { const tg = document.getElementById('disc-toggle'); if (tg) tg.checked = !discState().off; }
async function toggleDiscSetting() {
    // קודם קוראים את המתג, ואז טוענים מהחשבון (calSavePrefs שומר בשרת רק אחרי שההגדרות משם נטענו)
    const tg = document.getElementById('disc-toggle');
    const off = !(tg && tg.checked);
    if (typeof calLoadServerPrefs === 'function') await calLoadServerPrefs();
    discSave({ off });
    syncDiscSettingsToggle();
}

// מתחיל כמה שניות אחרי שמסך הבית נטען (אחרי שהסיור / הזמנת המים / החגיגות כבר החליטו אם להופיע)
if (typeof loadMyDayWater === 'function') {
    const discOrigLoadMyDayWater = loadMyDayWater;
    loadMyDayWater = async function () {
        const out = await discOrigLoadMyDayWater.apply(this, arguments);
        setTimeout(() => { discMaybeShow().catch(() => {}); }, 6000);
        return out;
    };
}
document.addEventListener('DOMContentLoaded', () => { try { syncDiscSettingsToggle(); } catch {} });
