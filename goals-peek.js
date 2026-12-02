// 🎯 goals-peek.js - "היעדים שלי במבט מהיר" (לפי בקשה מפורשת, 2026-12-02: "שעל המסך יהיה גם היעדים שלי כפתור קטן שפותח אותם כמו
// מבט מהיר בבנק כזה למי שרוצה כמובן ואפשר לבחור יעדים אם יש כמה למרות שמומלץ יעד אחד בכל פעם"):
// כפתור 🎯 קטן ליד ◎ במסך הבית - רק למי שמדליק בהגדרות. נגיעה פותחת כרטיס קטן: כל יעד שנבחר - השביל (פס), כמה תחנות, הצעד הבא,
// ו"פתיחה". "בחירת יעדים" - אילו יעדים מופיעים (ברירת מחדל: יעד החודש, ואם אין - היעד הראשון). נשמר בחשבון (calendar_prefs.goalsPeek)
'use strict';

function gpEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function gpPrefs() { const p = typeof calPrefs !== 'undefined' && calPrefs && calPrefs.goalsPeek; return p && typeof p === 'object' ? p : { on: false, ids: [] }; }
function gpSave(patch) { if (typeof calSavePrefs === 'function') calSavePrefs({ goalsPeek: { ...gpPrefs(), ...patch } }); }
function gpActiveGoals() { return (typeof visionGoalsCache !== 'undefined' ? visionGoalsCache : []).filter(g => !g.is_achieved); }
function gpChosen() {
    const all = gpActiveGoals();
    const ids = (gpPrefs().ids || []).filter(id => all.some(g => g.id === id));
    if (ids.length) return ids.map(id => all.find(g => g.id === id));
    const focus = all.find(g => typeof visionIsFocus === 'function' && visionIsFocus(g));
    return focus ? [focus] : all.slice(0, 1);
}
function gpRenderBtn() {
    const btn = document.getElementById('btn-home-goals');
    if (btn) btn.classList.toggle('hidden', !gpPrefs().on);
    const tg = document.getElementById('goals-peek-toggle');
    if (tg) tg.checked = !!gpPrefs().on;
}
async function toggleGoalsPeekSetting() {
    // קודם קוראים את המתג - טעינת ההגדרות מהחשבון מציירת אותו מחדש (gpRenderBtn) ואחרת הנגיעה הייתה הולכת לאיבוד
    const tg = document.getElementById('goals-peek-toggle');
    const on = !!(tg && tg.checked);
    if (typeof calLoadServerPrefs === 'function') await calLoadServerPrefs();
    gpSave({ on });
    gpRenderBtn();
}

function gpCardHtml(g) {
    const prog = typeof visionGoalProgress === 'function' ? visionGoalProgress(g) : { pct: 0, label: '' };
    const steps = (g.track_type || 'steps') === 'steps' ? visionMilestonesCache.filter(m => m.goal_id === g.id).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)) : [];
    const meta = steps.length ? t('gv_stations_progress').replace('{done}', steps.filter(m => m.is_done).length).replace('{total}', steps.length) : prog.label;
    const next = steps.find(m => !m.is_done);
    const icon = typeof visionGoalIcon === 'function' ? visionGoalIcon(g) : '🎯';
    return `<li class="gp-card">
        <div class="gp-card-top"><span class="gp-icon" aria-hidden="true">${gpEsc(icon)}</span><span class="gp-title">${gpEsc(g.title)}</span></div>
        <span class="gp-bar" aria-hidden="true"><span style="width:${prog.pct}%"></span></span>
        <div class="gp-meta"><span>${gpEsc(meta)}</span><span><bdi dir="ltr">${prog.pct}%</bdi></span></div>
        ${next ? `<p class="gp-next"><b>${gpEsc(t('gp_next'))}</b> ${gpEsc(next.title)}</p>` : ''}
        <button type="button" class="gp-open" data-gp-open="${gpEsc(g.id)}">${gpEsc(t('gp_open'))}</button>
    </li>`;
}
async function openGoalsPeek() {
    document.querySelectorAll('.gp-ov').forEach(x => x.remove());
    if ((typeof visionGoalsCache === 'undefined' || !visionGoalsCache.length) && typeof loadVisionGoals === 'function') await loadVisionGoals();
    const ov = document.createElement('div');
    ov.className = 'gp-ov';
    let picking = false;
    const render = () => {
        const all = gpActiveGoals();
        const chosen = gpChosen();
        const body = !all.length
            ? `<p class="gp-empty">${gpEsc(t('gp_empty'))}</p><button type="button" class="gp-open" data-gp-library>${gpEsc(t('glib_title'))}</button>`
            : picking
                ? `<p class="gp-tip">${gpEsc(t('gp_one_tip'))}</p><ul class="gp-pick">${all.map(g => `<li><label><input type="checkbox" data-gp-pick="${gpEsc(g.id)}"${chosen.some(c => c.id === g.id) ? ' checked' : ''}><span>${gpEsc(typeof visionGoalIcon === 'function' ? visionGoalIcon(g) : '')} ${gpEsc(g.title)}</span></label></li>`).join('')}</ul><button type="button" class="gp-done" data-gp-done>${gpEsc(t('close_btn'))}</button>`
                : `<ul class="gp-list">${chosen.map(gpCardHtml).join('')}</ul>${all.length > 1 ? `<button type="button" class="gp-pick-btn" data-gp-pickmode>${gpEsc(t('gp_pick'))}</button>` : ''}`;
        ov.innerHTML = `<div class="gp-sheet" role="dialog" aria-modal="true" aria-label="${gpEsc(t('vision_board_menu_label'))}">
            <div class="gp-head"><h3>🎯 ${gpEsc(t('vision_board_menu_label'))}</h3><button type="button" class="gp-x" data-gp-close aria-label="${gpEsc(t('close_btn'))}"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
            ${body}
        </div>`;
    };
    render();
    ov.addEventListener('click', e => {
        if (e.target === ov || e.target.closest('[data-gp-close]')) { ov.remove(); return; }
        const open = e.target.closest('[data-gp-open]');
        if (open) { ov.remove(); openGoalsVisionDrawer(open.dataset.gpOpen); return; }
        if (e.target.closest('[data-gp-library]')) { ov.remove(); openGoalsVisionDrawer(); setTimeout(() => { if (typeof openGoalsLibrary === 'function') openGoalsLibrary(); }, 400); return; }
        if (e.target.closest('[data-gp-pickmode]')) { picking = true; render(); return; }
        if (e.target.closest('[data-gp-done]')) { picking = false; render(); }
    });
    ov.addEventListener('change', e => {
        if (!e.target.matches('[data-gp-pick]')) return;
        const ids = [...ov.querySelectorAll('[data-gp-pick]:checked')].map(i => i.dataset.gpPick);
        gpSave({ ids });
    });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
}
document.addEventListener('DOMContentLoaded', () => { try { gpRenderBtn(); } catch {} });
// אחרי שההגדרות מהחשבון נטענות (מכשיר חדש) - הכפתור מתעדכן
if (typeof calLoadServerPrefs === 'function') {
    const gpOrigLoad = calLoadServerPrefs;
    calLoadServerPrefs = async function () { const r = await gpOrigLoad.apply(this, arguments); try { gpRenderBtn(); } catch {} return r; };
}
