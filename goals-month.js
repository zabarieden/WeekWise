// --- 📅 לוח חודש גדול לכל יעד (בחירה 12 שלה, 2026-12-16: "טבלה חודשית יעדים יש? ואם כן אולי אחת יותר גדולה"): כפתור בראש
// "היעדים שלי" פותח לוח חודש עם ימים גדולים. בוחרים יעד בתגית למעלה, והימים שבהם עשו משהו ליעד צבועים - אותם ימים של
// 7 הימים ושל 12 השבועות בכרטיס היעד (visionGoalDayDates). למטה: כמה ימים בחודש והרצף הכי ארוך בו. חודש קודם / הבא,
// מהחודש שבו היעד נוצר ועד החודש הזה. רק מראה - הסימון עצמו נשאר ב"✓ עשיתי היום" ---
let gmGoalId = null, gmMonth = null;
const GM_CAL_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M7.5 13.8h.01M12 13.8h.01M16.5 13.8h.01M7.5 17.2h.01M12 17.2h.01" stroke-width="2.7"/></svg>';
function gmEsc(s) { return typeof visionEsc === 'function' ? visionEsc(s) : String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function gmGoals() {
    const all = typeof visionGoalsCache !== 'undefined' ? visionGoalsCache : [];
    return [...all.filter(g => !g.is_achieved), ...all.filter(g => g.is_achieved)];
}
function gmMonthKeyOf(dateStr) { return String(dateStr || '').slice(0, 7); }
function openGoalsMonth() {
    const list = gmGoals();
    const sel = typeof visionSelectedGoalId !== 'undefined' ? visionSelectedGoalId : null;
    if (!gmGoalId || !list.some(g => g.id === gmGoalId)) gmGoalId = (sel && list.some(g => g.id === sel)) ? sel : (list[0] ? list[0].id : null);
    gmMonth = currentMonthKey();
    gmRender();
    openModal('modal-goals-month');
}
function gmRender() {
    const body = document.getElementById('gm-body');
    if (!body) return;
    const list = gmGoals();
    if (!list.length) { body.innerHTML = `<p class="gm-empty">${gmEsc(t('gm_empty'))}</p>`; return; }
    const goal = list.find(g => g.id === gmGoalId) || list[0];
    gmGoalId = goal.id;
    const done = new Set(visionGoalDayDates(goal));
    const thisMonth = currentMonthKey();
    const startMonth = gmMonthKeyOf(goal.created_at) || thisMonth;
    if (gmMonth > thisMonth) gmMonth = thisMonth;
    if (gmMonth < startMonth) gmMonth = startMonth < thisMonth ? startMonth : thisMonth;
    const [y, m] = gmMonth.split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const daysIn = new Date(y, m, 0).getDate();
    const fd = (typeof calPrefs !== 'undefined' && calPrefs && Number.isInteger(calPrefs.firstDay)) ? calPrefs.firstDay : 0;
    const lead = (first.getDay() - fd + 7) % 7;
    const today = getLocalDateString();
    const created = String(goal.created_at || '').slice(0, 10);
    // שמות הימים הקצרים לפי השפה (1 בנובמבר 2026 = יום ראשון)
    const wd = [0, 1, 2, 3, 4, 5, 6].map(i => new Date(2026, 10, 1 + ((fd + i) % 7)).toLocaleDateString(currentLang, { weekday: 'narrow' }));
    let cells = '', count = 0, run = 0, best = 0;
    for (let i = 0; i < lead; i++) cells += '<span class="gm-cell is-pad"></span>';
    for (let d = 1; d <= daysIn; d++) {
        const ds = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const on = done.has(ds);
        if (on) { count++; run++; best = Math.max(best, run); } else run = 0;
        cells += `<span class="gm-cell${on ? ' is-done' : ''}${ds === today ? ' is-today' : ''}${ds > today || (created && ds < created) ? ' is-off' : ''}">${d}</span>`;
    }
    const trophy = g => g.is_achieved && typeof achTrophyHtml === 'function' ? achTrophyHtml('is-inline') : '';
    const icon = g => typeof visionGoalIconHtml === 'function' ? visionGoalIconHtml(g) : '';
    const monthLabel = formatMonthLabel(gmMonth);
    body.innerHTML = `<div class="gm-chips">${list.map(g => `<button type="button" class="gv-chip-goal${g.id === goal.id ? ' selected' : ''}" data-gm-goal="${gmEsc(g.id)}" aria-pressed="${g.id === goal.id}"><span aria-hidden="true">${icon(g)}</span><span class="gv-chip-name">${gmEsc(g.title)}</span>${trophy(g)}</button>`).join('')}</div>
        <div class="monthly-goal-nav gm-nav">
            <button type="button" class="monthly-goal-nav-btn" data-gm-nav="-1" title="${gmEsc(t('monthly_goal_prev_month'))}" aria-label="${gmEsc(t('monthly_goal_prev_month'))}"${gmMonth <= startMonth ? ' disabled' : ''}>‹</button>
            <span class="monthly-goal-month-label">${gmEsc(monthLabel)}</span>
            <button type="button" class="monthly-goal-nav-btn" data-gm-nav="1" title="${gmEsc(t('monthly_goal_next_month'))}" aria-label="${gmEsc(t('monthly_goal_next_month'))}"${gmMonth >= thisMonth ? ' disabled' : ''}>›</button>
        </div>
        <div class="gm-cal" role="img" aria-label="${gmEsc(`${goal.title} · ${monthLabel} · ${t('gm_days')}: ${count} · ${t('gm_streak')}: ${best}`)}">
            <div class="gm-week" aria-hidden="true">${wd.map(w => `<span>${gmEsc(w)}</span>`).join('')}</div>
            <div class="gm-grid" aria-hidden="true">${cells}</div>
        </div>
        <div class="gm-stats" aria-hidden="true">
            <div class="gm-stat"><b>${count}</b><span>${gmEsc(t('gm_days'))}</span></div>
            <div class="gm-stat"><b>${best}</b><span>${gmEsc(t('gm_streak'))}</span></div>
        </div>`;
}
document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#gm-body [data-gm-goal], #gm-body [data-gm-nav]');
    if (!b) return;
    if (b.dataset.gmGoal) { gmGoalId = b.dataset.gmGoal; gmMonth = currentMonthKey(); }
    else gmMonth = shiftMonthKey(gmMonth || currentMonthKey(), Number(b.dataset.gmNav));
    gmRender();
});
// הכפתור בראש "היעדים שלי" - הציור שלו (בלי אימוג'י)
(function gmInit() {
    const btn = document.getElementById('btn-goals-month');
    if (btn && !btn.querySelector('svg')) btn.innerHTML = GM_CAL_SVG;
})();
