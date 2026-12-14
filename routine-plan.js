// =====================================================================================================================
// 🗓️ עוזר השגרה - שאלות לפני הבנייה (בקשה מפורשת 2026-12-01, סעיף 8: "לשאול איך את/ה רוצה שיראה השבוע שלך? מה המטרות
// שלך? איך תשיגי אותן באיזה צעדים בדיוק?" - הבחירה שלה מתוך הרעיונות: 1 + 2 + 4 + 7)
//   1 - אחרי שם השגרה: איך רוצים שהשבוע ייראה → מה המטרות → באילו צעדים בדיוק (ה-AI מציע, מסמנים ✓ מה נכנס)
//   2 - במטרות מופיעות המטרות מ"היעדים שלי"; צעד של מטרה כזו מחובר אליה (routine_items.vision_goal_id: ✓ בשגרה = ✓ ביעד)
//   4 - לפני ששומרים: השבוע ב-7 ימים - נגיעה בצעד מזיזה ימים / שעה או מוחקת, "יותר קל", "יום מנוחה"
//   7 - שיחת סוף שבוע: פעם בשבוע, ביום שבוחרים - מה עבד, מה לא, ומה לשנות לשבוע הבא בנגיעה (כרטיס בראש "השגרה שלי")
// ה-AI: parse-routine-request במצב 'plan' (אותה מכסה כמו עוזר השגרה). "לכתוב בעצמי" - הדרך הקודמת (טקסט חופשי) נשארת
// =====================================================================================================================
const RP_FEELS = ['calm', 'organized', 'me', 'move', 'family', 'sleep', 'learn'];
const RP_COLORS = ['#22c3e6', '#a78bfa', '#3ddc97', '#f3c969', '#f472b6', '#60a5fa', '#fb923c'];
let rp = null;
function rpEsc(s) { return escapeHtmlForReport(s == null ? '' : String(s)); }
function rpBox() { return document.getElementById('routine-ai-step-plan'); }
function rpDays() {
    const tab = rp && rp.tab;
    const d = tab ? routineTabWeekdays(tab) : [];
    const all = [0, 1, 2, 3, 4, 5, 6];
    const first = typeof calPrefs !== 'undefined' ? Number(calPrefs.firstDay) || 0 : 0;
    return (d.length ? d : all).slice().sort((a, b) => ((a - first + 7) % 7) - ((b - first + 7) % 7));
}
function rpDayShort(d) { return t(weekdayShortKeys[d]); }
// בראש עמודה צרה (7 ימים): הקיצור הרגיל, ואם הוא ארוך (למשל באורדו) - האות של היום (Intl)
function rpDayCol(d) {
    const s = rpDayShort(d);
    if (String(s).length <= 4) return s;
    try { return new Date(2024, 0, 7 + d).toLocaleDateString(currentLang, { weekday: 'narrow' }); } catch { return s; }
}

// --- "הבא" אחרי שם השגרה: במקום הטקסט החופשי - השאלות ---
if (typeof routineAiNext === 'function') {
    routineAiNext = function () {
        const nameInput = document.getElementById('routine-ai-name');
        const name = nameInput ? nameInput.value.trim() : '';
        if (!name) { showAppToast(t('routine_ai_q_name'), 'error'); if (nameInput) nameInput.focus(); return; }
        routineAiName = name;
        rpStart(name);
    };
}
if (typeof routineAiShowStep === 'function') {
    const rpOrigShowStep = routineAiShowStep;
    routineAiShowStep = function (step) {
        rpOrigShowStep(step);
        const box = rpBox();
        if (box) box.classList.toggle('hidden', step !== 'plan');
    };
}
// הדרך הקודמת: לכתוב בעצמי מה יש בשגרה (טקסט חופשי) - בדיוק כמו קודם
function rpWriteMyself() {
    document.getElementById('routine-ai-q-items').textContent = t('routine_ai_q_items').replace('{name}', routineAiName);
    const left = document.getElementById('routine-ai-left');
    if (left) {
        const n = Math.max(0, ROUTINE_AI_FREE_LIFETIME_LIMIT - cachedRoutineAiLifetimeUsed);
        left.textContent = isPremiumUser ? '' : t('routine_ai_left').replace('{n}', n);
        left.classList.toggle('hidden', !!isPremiumUser);
    }
    routineAiShowStep('text');
    setTimeout(() => { const ta = document.getElementById('routine-ai-text'); if (ta) ta.focus(); }, 60);
}

async function rpStart(name) {
    const tab = dailyBoardTabs.find(tb => !tb.day_off && tb.name.trim().toLowerCase() === name.toLowerCase()) || null;
    rp = { stage: 'feel', name, tab, feel: new Set(), feelOther: '', note: '', goals: [], steps: [], sel: null, busy: [] };
    routineAiShowStep('plan');
    rpRender();
    // המטרות מ"היעדים שלי" (פעילות) ומה שכבר יש בטאב (שהצעדים לא ייפלו על אותה שעה)
    if (supabaseClient && currentUserId) {
        const [{ data: goals }, items] = await Promise.all([
            supabaseClient.from('vision_goals').select('id, title, icon, is_achieved').eq('user_id', currentUserId).order('created_at', { ascending: true }),
            tab ? supabaseClient.from('routine_items').select('title, time').eq('tab_id', tab.id).eq('user_id', currentUserId).then(r => r.data || []) : Promise.resolve([]),
        ]);
        if (!rp) return;
        rp.goals = (goals || []).filter(g => !g.is_achieved && String(g.title || '').trim()).map(g => ({ key: 'g' + g.id, goalId: g.id, title: String(g.title).trim(), icon: g.icon || '🎯', on: false }));
        rp.busy = (items || []).filter(it => it.time).map(it => `${String(it.time).slice(0, 5)} ${it.title}`);
        if (rp.stage === 'goals') rpRender();
    }
}

function rpRender() {
    const box = rpBox();
    if (!box || !rp) return;
    if (typeof nmCloseTimePickers === 'function') nmCloseTimePickers();
    const stepN = { feel: 1, goals: 2, steps: 3, week: 3 }[rp.stage] || 1;
    const head = `<p class="rp-progress">${rpEsc(t('rp_progress').replace('{n}', stepN).replace('{total}', 3))}</p>`;
    if (rp.stage === 'feel') box.innerHTML = head + rpFeelHtml();
    else if (rp.stage === 'goals') box.innerHTML = head + rpGoalsHtml();
    else if (rp.stage === 'steps') box.innerHTML = head + rpStepsHtml();
    else box.innerHTML = rpWeekHtml();
    rpBind(box);
}

// --- 1. איך רוצים שהשבוע ייראה? ---
// ✏️ "או לכתוב בעצמי" - כפתור גדול וברור, לא קישור קטן (בקשתה 2026-12-08: "לעשות את זה ככפתור גדול ומובן שרואים הוא חשוב")
function rpFeelHtml() {
    const other = rp.feelOther !== null && rp.feel.has('other');
    return `<p class="routine-ai-bubble">${rpEsc(t('rp_q_feel'))}</p>
        <div class="rp-chips" role="group" aria-label="${rpEsc(t('rp_q_feel'))}">${RP_FEELS.map(k => `<button type="button" class="calendar-kind-chip rp-chip${rp.feel.has(k) ? ' on' : ''}" data-rp-feel="${k}" aria-pressed="${rp.feel.has(k)}">${rpEsc(t('rp_feel_' + k))}</button>`).join('')}<button type="button" class="calendar-kind-chip rp-chip${other ? ' on' : ''}" data-rp-feel="other" aria-pressed="${other}">✏️ ${rpEsc(t('nm_other'))}</button></div>
        <input type="text" class="routine-ai-name rp-other${other ? '' : ' hidden'}" id="rp-feel-other" maxlength="60" autocomplete="off" value="${rpEsc(rp.feelOther)}" placeholder="${rpEsc(t('rp_feel_other_ph'))}" aria-label="${rpEsc(t('rp_feel_other_ph'))}">
        <div class="action-buttons-wrap rp-actions">
            <button type="button" class="btn-primary" data-rp-go="goals">${rpEsc(t('apptour_next'))}</button>
            <button type="button" class="btn-clear-specific" data-rp-back="name">${rpEsc(t('apptour_back'))}</button>
        </div>
        <button type="button" class="rp-myself" data-rp-myself>${typeof chgSvg === 'function' ? chgSvg('pencil') : '✏️'}<span>${rpEsc(t('rp_write_myself'))}</span></button>`;
}
// --- 2. מה המטרות? (מ"היעדים שלי" + חדשות) ---
function rpGoalsHtml() {
    return `<p class="routine-ai-bubble">${rpEsc(t('rp_q_goals'))}</p>
        <div class="rp-chips" role="group" aria-label="${rpEsc(t('rp_q_goals'))}">${rp.goals.map(g => `<button type="button" class="calendar-kind-chip rp-chip rp-goal${g.on ? ' on' : ''}" data-rp-goal="${rpEsc(g.key)}" aria-pressed="${g.on}">${rpEsc(g.icon)} ${rpEsc(g.title)}</button>`).join('')}</div>
        <form class="rp-add-goal"><input type="text" class="routine-ai-name" id="rp-new-goal" maxlength="100" autocomplete="off" placeholder="${rpEsc(t('rp_goal_new_ph'))}" aria-label="${rpEsc(t('rp_goal_new_ph'))}"><button type="submit" class="btn-secondary" aria-label="${rpEsc(t('rp_goal_add'))}">＋</button></form>
        <div class="action-buttons-wrap rp-actions">
            <button type="button" class="btn-primary" data-rp-suggest>${rpEsc(t('rp_suggest_btn'))}</button>
            <button type="button" class="btn-clear-specific" data-rp-back="feel">${rpEsc(t('apptour_back'))}</button>
        </div>`;
}
// --- 3. באילו צעדים בדיוק? (מה שה-AI הציע, לכל מטרה) ---
function rpGoalOf(step) { return rp.chosenGoals[step.goal - 1] || null; }
function rpStepMeta(s) { return `${[...s.days].sort((a, b) => rpDays().indexOf(a) - rpDays().indexOf(b)).map(rpDayShort).join(' ')}${s.time ? ` · ${s.time}` : ''}`; }
function rpStepsHtml() {
    const groups = [];
    rp.chosenGoals.forEach((g, i) => groups.push({ idx: i + 1, title: `${g.icon || '🎯'} ${g.title}` }));
    groups.push({ idx: 0, title: t('rp_for_week') });
    const html = groups.map(gr => {
        const list = rp.steps.filter(s => s.goal === gr.idx);
        if (!list.length) return '';
        return `<div class="rp-group"><div class="rp-group-head" style="--rp-c:${RP_COLORS[gr.idx % RP_COLORS.length]}">${rpEsc(gr.title)}</div>${list.map(s => `
            <button type="button" class="rp-step${s.on ? ' on' : ''}" data-rp-step="${s.id}" aria-pressed="${s.on}">
                <span class="rp-check" aria-hidden="true">${s.on ? '✓' : ''}</span>
                <span class="rp-step-main"><b>${rpEsc(s.title)}</b><small><bdi>${rpEsc(rpStepMeta(s))}</bdi></small></span>
            </button>`).join('')}</div>`;
    }).join('');
    const n = rp.steps.filter(s => s.on).length;
    return `<p class="routine-ai-bubble">${rpEsc(t('rp_q_steps'))}</p>${html}
        <div class="action-buttons-wrap rp-actions">
            <button type="button" class="btn-primary" data-rp-go="week"${n ? '' : ' disabled'}>${rpEsc(t('rp_see_week').replace('{n}', n))}</button>
            <button type="button" class="btn-secondary" data-rp-suggest>${rpEsc(t('rp_more_ideas'))}</button>
            <button type="button" class="btn-clear-specific" data-rp-back="goals">${rpEsc(t('apptour_back'))}</button>
        </div>`;
}
// --- 4. ככה השבוע ייראה (לפני ששומרים) ---
function rpWeekHtml() {
    const days = rpDays();
    const on = rp.steps.filter(s => s.on);
    const cols = days.map(d => {
        const list = on.filter(s => s.days.has(d)).sort((a, b) => String(a.time || '99').localeCompare(String(b.time || '99')));
        // בלוק צבעוני לכל צעד (צבע = המטרה, כמו בעיצוב שנבחר) עם השעה בלבד - השם המלא בנגיעה (העורך למטה) ובמקרא
        return `<div class="rp-day"><b title="${rpEsc(t(dayNameKeys[d]))}">${rpEsc(rpDayCol(d))}</b>${list.map(s => `<button type="button" class="rp-blk${rp.sel === s.id ? ' sel' : ''}" style="--rp-c:${RP_COLORS[s.goal % RP_COLORS.length]}" data-rp-sel="${s.id}" title="${rpEsc(s.title)}" aria-label="${rpEsc(`${s.title} · ${t(dayNameKeys[d])}${s.time ? ' ' + s.time : ''}`)}"><bdi dir="ltr">${rpEsc(s.time || '·')}</bdi></button>`).join('') || '<span class="rp-free">—</span>'}</div>`;
    }).join('');
    const sel = rp.sel ? rp.steps.find(s => s.id === rp.sel) : null;
    const legend = rp.chosenGoals.map((g, i) => `<span><i style="--rp-c:${RP_COLORS[(i + 1) % RP_COLORS.length]}"></i>${rpEsc(g.title)}</span>`).join('')
        + (on.some(s => s.goal === 0) ? `<span><i style="--rp-c:${RP_COLORS[0]}"></i>${rpEsc(t('rp_for_week'))}</span>` : '');
    const editor = sel ? `<div class="rp-edit">
            <b class="rp-edit-title">${rpEsc(sel.title)}</b>
            <div class="daily-board-hours-chips rp-edit-days">${days.map(d => `<button type="button" class="board-hour-chip${sel.days.has(d) ? ' active' : ''}" data-rp-day="${d}" aria-pressed="${sel.days.has(d)}" aria-label="${rpEsc(t(dayNameKeys[d]))}">${rpEsc(rpDayShort(d))}</button>`).join('')}</div>
            <div class="rp-edit-row">${typeof nmTimeBtnHtml === 'function' ? nmTimeBtnHtml('rp-time', sel.time || '', t('workout_time_label'), v => { sel.time = v; rpRender(); }) : ''}
                <button type="button" class="btn-secondary rp-evening" data-rp-evening>🌙 ${rpEsc(t('rp_to_evening'))}</button>
                <button type="button" class="btn-clear-specific" data-rp-del>✕ ${rpEsc(t('workout_delete_btn'))}</button></div>
        </div>` : '';
    return `<p class="routine-ai-bubble">${rpEsc(t('rp_week_title'))}</p>
        <div class="rp-week" style="--rp-cols:${days.length}">${cols}</div>
        <div class="rp-legend">${legend}</div>
        ${editor}
        <div class="rp-chips rp-quick">
            <button type="button" class="calendar-kind-chip rp-chip" data-rp-lighter>${rpEsc(t('rp_lighter'))}</button>
            <button type="button" class="calendar-kind-chip rp-chip${rp.restPick ? ' on' : ''}" data-rp-rest aria-pressed="${!!rp.restPick}">${rpEsc(t('rp_rest_day'))}</button>
        </div>
        ${rp.restPick ? `<div class="daily-board-hours-chips rp-rest-days">${days.map(d => `<button type="button" class="board-hour-chip" data-rp-rest-day="${d}">${rpEsc(rpDayShort(d))}</button>`).join('')}</div>` : ''}
        <div class="action-buttons-wrap rp-actions">
            <button type="button" class="btn-primary" data-rp-save${on.length ? '' : ' disabled'}>${rpEsc(t('rp_save_week'))}</button>
            <button type="button" class="btn-clear-specific" data-rp-back="steps">${rpEsc(t('apptour_back'))}</button>
        </div>`;
}

function rpBind(box) {
    const q = s => box.querySelectorAll(s);
    q('[data-rp-back]').forEach(b => b.onclick = () => { rpCapture(); if (b.dataset.rpBack === 'name') { routineAiShowStep('name'); return; } rp.stage = b.dataset.rpBack; rp.sel = null; rp.restPick = false; rpRender(); });
    q('[data-rp-go]').forEach(b => b.onclick = () => { rpCapture(); rp.stage = b.dataset.rpGo; rp.sel = null; rpRender(); });
    q('[data-rp-myself]').forEach(b => b.onclick = rpWriteMyself);
    q('[data-rp-feel]').forEach(b => b.onclick = () => {
        rpCapture();
        const k = b.dataset.rpFeel;
        if (rp.feel.has(k)) rp.feel.delete(k); else rp.feel.add(k);
        rpRender();
        if (k === 'other' && rp.feel.has('other')) { const i = document.getElementById('rp-feel-other'); if (i) i.focus(); }
    });
    q('[data-rp-goal]').forEach(b => b.onclick = () => { const g = rp.goals.find(x => x.key === b.dataset.rpGoal); if (g) { g.on = !g.on; rpRender(); } });
    const add = box.querySelector('.rp-add-goal');
    if (add) add.onsubmit = e => {
        e.preventDefault();
        const inp = document.getElementById('rp-new-goal');
        const v = inp ? inp.value.trim() : '';
        if (!v) return;
        rp.goals.push({ key: 'n' + Date.now(), goalId: null, title: v.slice(0, 100), icon: '🎯', on: true });
        rpRender();
        const again = document.getElementById('rp-new-goal'); if (again) again.focus();
    };
    q('[data-rp-suggest]').forEach(b => b.onclick = () => rpSuggest(b));
    q('[data-rp-step]').forEach(b => b.onclick = () => { const s = rp.steps.find(x => x.id === b.dataset.rpStep); if (s) { s.on = !s.on; rpRender(); } });
    q('[data-rp-sel]').forEach(b => b.onclick = () => { rp.sel = rp.sel === b.dataset.rpSel ? null : b.dataset.rpSel; rp.restPick = false; rpRender(); });
    const sel = rp.sel ? rp.steps.find(s => s.id === rp.sel) : null;
    q('[data-rp-day]').forEach(b => b.onclick = () => {
        if (!sel) return;
        const d = Number(b.dataset.rpDay);
        if (sel.days.has(d)) { if (sel.days.size > 1) sel.days.delete(d); } else sel.days.add(d);
        rpRender();
    });
    q('[data-rp-evening]').forEach(b => b.onclick = () => { if (sel) { sel.time = rpFreeTime(sel, '19:00'); rpRender(); } });
    q('[data-rp-del]').forEach(b => b.onclick = () => { if (sel) { sel.on = false; rp.sel = null; rpRender(); } });
    // יותר קל: כל צעד שחוזר יותר מפעמיים יורד יום אחד; אם אין כזה - הצעד האחרון יוצא
    q('[data-rp-lighter]').forEach(b => b.onclick = () => {
        const on = rp.steps.filter(s => s.on);
        const many = on.filter(s => s.days.size > 2);
        if (many.length) many.forEach(s => { const last = rpDays().filter(d => s.days.has(d)).pop(); s.days.delete(last); });
        else if (on.length > 1) on[on.length - 1].on = false;
        showAppToast(t('rp_lighter_done'));
        rpRender();
    });
    q('[data-rp-rest]').forEach(b => b.onclick = () => { rp.restPick = !rp.restPick; rp.sel = null; rpRender(); });
    q('[data-rp-rest-day]').forEach(b => b.onclick = () => {
        const d = Number(b.dataset.rpRestDay);
        rp.steps.filter(s => s.on && s.days.has(d)).forEach(s => { s.days.delete(d); if (!s.days.size) s.on = false; });
        rp.restPick = false;
        showAppToast(t('rp_rest_done').replace('{day}', t(dayNameKeys[d])));
        rpRender();
    });
    q('[data-rp-save]').forEach(b => b.onclick = () => rpSave(b));
}
function rpCapture() {
    const o = document.getElementById('rp-feel-other');
    if (o && rp) rp.feelOther = o.value.trim().slice(0, 60);
}
// שעה פנויה (לא באותה שעה של צעד אחר באותו יום) - מ-19:00 והלאה בחצאי שעות
function rpFreeTime(step, from) {
    const taken = new Set(rp.steps.filter(s => s.on && s !== step && s.time).flatMap(s => [...s.days].filter(d => step.days.has(d)).map(() => s.time)));
    let [h, m] = from.split(':').map(Number);
    for (let i = 0; i < 8; i++) {
        const tm = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        if (!taken.has(tm)) return tm;
        m += 30; if (m >= 60) { m = 0; h++; }
        if (h > 22) break;
    }
    return from;
}

// --- ה-AI: הצעות לצעדים (parse-routine-request, mode 'plan') ---
async function rpSuggest(btn) {
    rpCapture();
    const chosen = rp.goals.filter(g => g.on);
    const feel = [...rp.feel].filter(k => k !== 'other').map(k => t('rp_feel_' + k)).concat(rp.feel.has('other') && rp.feelOther ? [rp.feelOther] : []);
    if (!chosen.length && !feel.length) { showAppToast(t('rp_pick_something'), 'error'); return; }
    if (!isPremiumUser && cachedRoutineAiLifetimeUsed >= ROUTINE_AI_FREE_LIFETIME_LIMIT) {
        showAiFreeLimitReached('feature_name_routine_ai', ROUTINE_AI_FREE_LIFETIME_LIMIT);
        return;
    }
    if (!supabaseClient || !currentUserId || !btn || btn.disabled) return;
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = t('routine_ai_working');
    try {
        const { data: sessionData } = await supabaseClient.auth.getSession();
        const token = sessionData && sessionData.session ? sessionData.session.access_token : null;
        if (!token) { showAppToast(t('error_not_connected'), 'error'); return; }
        const res = await fetch(`${SUPABASE_URL}/functions/v1/parse-routine-request`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ mode: 'plan', lang: currentLang, week: feel, goals: chosen.map(g => g.title), busy: rp.busy, weekdays: rp.tab ? routineTabWeekdays(rp.tab) : null }),
        });
        const result = await res.json().catch(() => ({}));
        if (result.error === 'limit_reached') {
            if (result.scope === 'free_lifetime') { cachedRoutineAiLifetimeUsed = Math.max(cachedRoutineAiLifetimeUsed, ROUTINE_AI_FREE_LIFETIME_LIMIT); showAiFreeLimitReached('feature_name_routine_ai', ROUTINE_AI_FREE_LIFETIME_LIMIT); }
            else if (typeof openAiTopupSheet === 'function') openAiTopupSheet();   // 🤖 נגמרו פעולות ה-AI (ai-topup.js)
            else showAppToast(t('routine_ai_limit'), 'error');
            return;
        }
        if (!res.ok || !Array.isArray(result.steps) || !result.steps.length) { showAppToast(t('routine_ai_failed'), 'error'); return; }
        if (!isPremiumUser) cachedRoutineAiLifetimeUsed++;
        if (!rp) return;
        rp.chosenGoals = chosen;
        rp.steps = result.steps.map((s, i) => ({
            id: 's' + Date.now() + '_' + i, goal: Number(s.goal) || 0, title: String(s.title || '').slice(0, 60),
            time: /^\d{2}:\d{2}$/.test(s.time || '') ? s.time : null, days: new Set((s.days || []).map(Number)), on: true,
        })).filter(s => s.title && s.days.size);
        rp.stage = 'steps';
        rp.sel = null;
        rpRender();
    } catch {
        showAppToast(t('routine_ai_failed'), 'error');
    } finally {
        if (btn.isConnected) { btn.disabled = false; btn.textContent = label; }
    }
}

// --- שמירה: לטאב הקיים בשם הזה, או לטאב חדש ---
async function rpSave(btn) {
    const on = rp.steps.filter(s => s.on && s.days.size);
    if (!on.length || !supabaseClient || !currentUserId) return;
    btn.disabled = true;
    const all = rpDays();
    const items = on.map(s => {
        const g = rpGoalOf(s);
        const days = all.filter(d => s.days.has(d));
        return { title: s.title, time: s.time, hour: s.time ? Number(s.time.slice(0, 2)) : null, days: days.length === all.length && !rp.tab ? null : days, goalId: g && g.goalId ? g.goalId : null };
    });
    let tab = rp.tab;
    let inserted = [];
    try {
        if (!tab) {
            const { data, error } = await supabaseClient.from('routine_tabs').insert({
                user_id: currentUserId, username: currentUsername, name: uniqueRoutineTabName(rp.name),
                sort_order: nextRoutineTabSortOrder(), weekdays: null, custom_hours: routineHoursForItems(items),
            }).select('*').single();
            if (error || !data) throw error || new Error('insert failed');
            dailyBoardTabs.push(data);
            tab = data;
        }
        inserted = await routineAddAiItems(tab, items);
    } catch (e) {
        btn.disabled = false;
        showAppToast(t('error_adding_item') + (e && e.message ? e.message : ''), 'error');
        return;
    }
    const existed = !!rp.tab;
    rp = null;
    await finishRoutineTabsChange(tab.id);
    showAppToast(existed ? t('routine_ai_added').replace('{n}', items.length).replace('{name}', tab.name) : t('routine_ai_done').replace('{name}', tab.name));
    if (typeof loadVisionGoals === 'function' && items.some(it => it.goalId)) loadVisionGoals();
    // 💪 לפני שסוגרים: לחבר אימון לשגרת האימונים? (כמו בדרך הרגילה)
    if (!(inserted.length && typeof routineAiAskWorkout === 'function' && routineAiAskWorkout(inserted))) closeModal('modal-routine-ai');
}

// =====================================================================================================================
// 7 · 🗣️ שיחת סוף שבוע: פעם בשבוע, ביום הראשון של סוף השבוע לפי המדינה שבהגדרות (בקשתה 2026-12-05: "בישראל שיהיה
// בשישי, בארה"ב שבת"). כרטיס בראש השגרה רק באותו יום - אם לא נפתח, למחרת הוא נסגר לבד: כמה ✓ השבוע, מה עבד, מה לא -
// ולכל מה שלא עבד שינוי בנגיעה: שעה אחרת / פחות ימים / להוריד. נשמר בחשבון יחד עם הגדרות היומן
// (calPrefs.weekTalkDay: ריק = לפי המדינה, 0-6 = היום שנבחר, -1 = כבוי; calPrefs.weekTalkDone).
// ב-⚙️ של "השגרה שלי" בוחרים את היום: חמישי / שישי / שבת / ראשון, או כבוי (בקשתה 2026-12-07: "תוסיף שבת וראשון שתהיה
// בחירה", "ואולי חמישי")
// =====================================================================================================================
// ⏰ מאז 2026-12-12 (בקשתה: "שכבר יבחרו איזה יום ובאיזה שעה יש להם כמה דק בנחת לענות על השבוע של עצמם ולשפר"): כל יום
// בשבוע, ושעה (calPrefs.weekTalkTime 'HH:MM'; ריק = מתחילת היום). הכרטיס מופיע מהשעה שנבחרה ונשאר 24 שעות. בוחרים גם בסיור,
// בשלב של השיחה (rpTalkPickMount), וגם ב-⚙️
function rpTalkDaysOrdered() {
    const f = Number(typeof calPrefs !== 'undefined' && calPrefs ? calPrefs.firstDay : 0) || 0;
    return Array.from({ length: 7 }, (_, i) => (f + i) % 7);
}
function rpTalkTime() {
    const v = typeof calPrefs !== 'undefined' && calPrefs ? calPrefs.weekTalkTime : '';
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(v || '') ? v : '';
}
// 🔔 התראה בטלפון כשהשיחה מתחילה (בקשתה 2026-12-12: "להוסיף התראה בטלפון בשעה שבחרת... ולשים כן בטח"): דלוקה כברירת
// מחדל (calPrefs.weekTalkPush === false = כבויה). השרת (send-due-reminders) שולח פעם אחת ביום ובשעה של השיחה; בלי שעה - ב-10:00.
// את ברירת המחדל של היום (לפי המדינה שבמכשיר) השרת לא יודע לבד - נשמרת ב-calPrefs.weekTalkAutoDay
function rpTalkPushOn() { return !(typeof calPrefs !== 'undefined' && calPrefs && calPrefs.weekTalkPush === false); }
let rpTalkAutoSynced = false;
async function rpTalkSyncAutoDay(force) {
    if ((rpTalkAutoSynced && !force) || typeof calSavePrefs !== 'function' || typeof calPrefs === 'undefined' || !calPrefs) return;
    if (typeof currentUserId === 'undefined' || !currentUserId) return;
    rpTalkAutoSynced = true;
    if (typeof calLoadServerPrefs === 'function') { try { await calLoadServerPrefs(); } catch { return; } }
    const v = calPrefs.weekTalkDay;
    if (!(v === null || v === undefined || v === '')) return;
    const d = rpWeekendStart();
    if (Number(calPrefs.weekTalkAutoDay) !== d) calSavePrefs({ weekTalkAutoDay: d });
}
if (typeof setUserCountry === 'function') {
    const rpOrigSetCountry = setUserCountry;
    setUserCountry = function () { const r = rpOrigSetCountry.apply(this, arguments); rpTalkSyncAutoDay(true); return r; };
}
// לחיצה על ההתראה (sw.js → ?open=talk): נפתחת "השגרה שלי", ואחרי שהיא נטענת - השיחה עצמה
async function rpOpenTalkFromPush() {
    if (typeof openDailyBoardModal === 'function') openDailyBoardModal();
    for (let i = 0; i < 30 && !(typeof dailyBoardTabs !== 'undefined' && (dailyBoardTabs || []).length); i++) await new Promise(r => setTimeout(r, 200));
    rpOpenTalk();
}
// מדינות שסוף השבוע בהן מתחיל ביום שישי; בכל השאר - שבת
const RP_WEEKEND_FRI = ['il', 'ps', 'sa', 'bh', 'kw', 'qa', 'om', 'jo', 'eg', 'iq', 'sy', 'ye', 'ly', 'dz', 'sd', 'bd', 'mv', 'ir', 'af', 'so', 'dj'];
function rpWeekendStart() {
    const c = typeof getUserCountry === 'function' ? String(getUserCountry() || '').toLowerCase() : 'il';
    return RP_WEEKEND_FRI.includes(c) ? 5 : 6;
}
function rpTalkOff() {
    const v = typeof calPrefs !== 'undefined' && calPrefs ? calPrefs.weekTalkDay : null;
    return v === -1 || v === '-1';
}
function rpTalkDay() {
    if (rpTalkOff()) return -1;
    const v = typeof calPrefs !== 'undefined' && calPrefs ? calPrefs.weekTalkDay : null;
    const d = v === null || v === undefined || v === '' ? NaN : Number(v);
    return Number.isInteger(d) && d >= 0 && d <= 6 ? d : rpWeekendStart();
}
// כבר פגשו את השיחה (דיברו, סגרו או כיבו) - הסיורים לא מראים אותה שוב
function rpTalkUsed() { return rpTalkOff() || !!(typeof calPrefs !== 'undefined' && calPrefs && calPrefs.weekTalkDone); }
// השבוע שהשיחה עליו - רק ביום השיחה עצמו (מתחילת השבוע של היומן ועד היום). כשיום השיחה הוא היום הראשון או השני של
// השבוע ביומן (למשל ראשון, כשהשבוע מתחיל בראשון) - השבוע שנגמר: 7 הימים עד אתמול
function rpTalkWeek() {
    const day = rpTalkDay();
    if (day < 0) return null;
    // ⏰ עם שעה: מהשעה ביום שנבחר ועד אותה שעה למחרת
    const now = new Date();
    const tm = rpTalkTime();
    const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const today = getLocalDateString();
    let ref = null;
    if (now.getDay() === day && (!tm || hm >= tm)) ref = today;
    else if (tm && (now.getDay() + 6) % 7 === day && hm < tm) ref = addDaysToDateStr(today, -1);
    if (!ref) return null;
    const first = Number(calPrefs.firstDay) || 0;
    const [y, m, d] = ref.split('-').map(Number);
    const back = (new Date(y, m - 1, d).getDay() - first + 7) % 7;
    if (back < 2) return { start: addDaysToDateStr(ref, -7), end: addDaysToDateStr(ref, -1) };
    const start = addDaysToDateStr(ref, -back);
    return { start, end: ref };
}
function rpTalkDue() {
    const wk = rpTalkWeek();
    return !!wk && (typeof calPrefs === 'undefined' || calPrefs.weekTalkDone !== wk.start);
}
async function rpTalkStats(wk) {
    const tabs = (dailyBoardTabs || []).filter(tb => !tb.day_off);
    if (!tabs.length) return { rows: [], done: 0, total: 0 };
    const { data: items } = await supabaseClient.from('routine_items').select('*').in('tab_id', tabs.map(tb => tb.id)).eq('user_id', currentUserId).eq('kind', 'scheduled');
    const list = (items || []).filter(it => String(it.title || '').trim() && !(typeof routineItemInNewMe === 'function' && routineItemInNewMe(it)));
    if (!list.length) return { rows: [], done: 0, total: 0 };
    const { data: checks } = await supabaseClient.from('routine_item_checkins').select('item_id, checkin_date').in('item_id', list.map(it => it.id)).gte('checkin_date', wk.start).lte('checkin_date', wk.end);
    const doneMap = new Map();
    (checks || []).forEach(c => doneMap.set(c.item_id, (doneMap.get(c.item_id) || 0) + 1));
    const dates = [];
    for (let ds = wk.start; ds <= wk.end; ds = addDaysToDateStr(ds, 1)) dates.push(ds);
    const rows = list.map(it => {
        const tab = tabs.find(tb => tb.id === it.tab_id);
        const tabDays = routineTabWeekdays(tab);
        const expected = dates.filter(ds => { const [y, m, d] = ds.split('-').map(Number); const wd = new Date(y, m - 1, d).getDay(); return (!tabDays.length || tabDays.includes(wd)) && routineItemOnDay(it, wd); }).length;
        const done = Math.min(expected, doneMap.get(it.id) || 0);
        return { it, expected, done, ratio: expected ? done / expected : 0 };
    }).filter(r => r.expected > 0);
    return { rows, done: rows.reduce((a, r) => a + r.done, 0), total: rows.reduce((a, r) => a + r.expected, 0) };
}
function rpTalkCard() {
    const card = document.createElement('div');
    card.className = 'rp-talk-card';
    card.innerHTML = `<span class="rp-talk-icon" aria-hidden="true">🗣️</span><div class="rp-talk-text"><b>${rpEsc(t('rp_talk_title'))}</b><span>${rpEsc(t('rp_talk_sub'))}</span></div>
        <button type="button" class="btn-primary rp-talk-go">${rpEsc(t('rp_talk_go'))}</button><button type="button" class="rp-talk-x" aria-label="${rpEsc(t('close_btn'))}">✕</button>`;
    card.querySelector('.rp-talk-go').onclick = () => rpOpenTalk();
    card.querySelector('.rp-talk-x').onclick = () => { const wk = rpTalkWeek(); if (wk && typeof calSavePrefs === 'function') calSavePrefs({ weekTalkDone: wk.start }); card.remove(); };
    return card;
}
// הכרטיס בראש השגרה בלי לבנות את כל הלוח מחדש (אחרי בחירת יום/שעה)
function rpTalkRefreshCard() {
    const body = document.getElementById('daily-board-body');
    if (!body) return;
    const has = body.querySelector('.rp-talk-card');
    const due = rpTalkDue() && (dailyBoardItemsCache || []).length;
    if (due && !has) body.prepend(rpTalkCard());
    if (!due && has) has.remove();
}
// בחירת היום והשעה - בשלב של הסיור (where = 'tour') וב-⚙️ (where = 'settings'). יום נשמר ומצייר מחדש את הבחירה; שעה רק
// נשמרת (הבורר נשאר פתוח עד שבוחרים דקות)
function rpTalkPickMount(box, where) {
    if (!box) return;
    const tour = where === 'tour';
    const cur = rpTalkDay();
    const tm = rpTalkTime();
    const cls = tour ? 'app-tour-opt rp-talk-day' : 'board-hour-chip';
    const on = tour ? ' is-on' : ' active';
    const chip = (val, label) => `<button type="button" class="${cls}${cur === val ? on : ''}" aria-pressed="${cur === val}" data-talk-day="${val}">${rpEsc(label)}</button>`;
    const days = rpTalkDaysOrdered().map(d => chip(d, tour ? rpDayShort(d) : t(dayNameKeys[d]))).join('') + chip(-1, t('rp_talk_off'));
    const time = cur < 0 || typeof nmTimeBtnHtml !== 'function' ? ''
        : `<div class="rp-talk-time-row"><span class="rp-talk-time-label">${rpEsc(t('nm_time_hour'))}</span>${nmTimeBtnHtml('rp-talk-at-' + where, tm || t('rp_talk_any_time'), t('nm_time_hour'), v => {
            calSavePrefs({ weekTalkTime: v });
            rpTalkRefreshCard();
        })}</div>`;
    const pushOn = rpTalkPushOn();
    const push = cur < 0 ? '' : tour
        ? `<button type="button" class="app-tour-opt kcal-tour-badge rp-talk-push${pushOn ? ' is-on' : ''}" aria-pressed="${pushOn}" data-talk-push><span class="app-tour-opt-icon" aria-hidden="true">🔔</span><span class="app-tour-opt-name">${rpEsc(t('rp_talk_push'))}</span></button>`
        : `<div class="rp-talk-push-row"><button type="button" class="board-hour-chip${pushOn ? ' active' : ''}" aria-pressed="${pushOn}" data-talk-push>🔔 ${rpEsc(t('rp_talk_push'))}</button></div>`;
    box.innerHTML = `<div class="rp-talk-pick${tour ? ' is-tour' : ''}"><div class="${tour ? 'rp-talk-days' : 'daily-board-hours-chips'}" role="group" aria-label="${rpEsc(t('rp_talk_title'))}">${days}</div>${time}${push}</div>`;
    const pushBtn = box.querySelector('[data-talk-push]');
    if (pushBtn) pushBtn.onclick = async () => {
        const next = !rpTalkPushOn();
        // ההרשאה של הטלפון - מיד בתוך הנגיעה (דפדפנים מציגים את החלון רק בתגובה לנגיעה אמיתית)
        if (next && 'Notification' in window && Notification.permission !== 'granted' && typeof requestNotificationPermissionFromSettings === 'function') requestNotificationPermissionFromSettings();
        if (typeof calLoadServerPrefs === 'function') await calLoadServerPrefs();
        calSavePrefs({ weekTalkPush: next });
        rpTalkPickMount(box, where);
        if (tour && typeof appTourPosition === 'function') appTourPosition();
    };
    // בסיור: בורר השעה מגדיל את הכרטיס - הכרטיס מתמקם מחדש
    if (tour) box.onclick = () => setTimeout(() => { if (typeof appTourActive !== 'undefined' && appTourActive && typeof appTourPosition === 'function') appTourPosition(); }, 30);
    box.querySelectorAll('[data-talk-day]').forEach(b => b.onclick = async () => {
        if (typeof calLoadServerPrefs === 'function') await calLoadServerPrefs();
        calSavePrefs({ weekTalkDay: Number(b.dataset.talkDay) });
        if (tour) {
            rpTalkPickMount(box, where);
            rpTalkRefreshCard();
            if (typeof appTourPosition === 'function') appTourPosition();
        } else {
            renderDailyBoardHourSettings();
            renderDailyBoard();
        }
    });
}
if (typeof renderDailyBoard === 'function') {
    const rpOrigRenderBoard = renderDailyBoard;
    renderDailyBoard = async function () {
        const r = await rpOrigRenderBoard.apply(this, arguments);
        const body = document.getElementById('daily-board-body');
        if (body && rpTalkDue() && !body.querySelector('.rp-talk-card') && (dailyBoardItemsCache || []).length) body.prepend(rpTalkCard());
        if ((dailyBoardItemsCache || []).length) rpTalkSyncAutoDay();
        return r;
    };
}
async function rpOpenTalk() {
    const wk = rpTalkWeek() || { start: addDaysToDateStr(getLocalDateString(), -6), end: getLocalDateString() };
    const stats = await rpTalkStats(wk);
    if (typeof fdMoodReady === 'function') await fdMoodReady();
    const checksOn = typeof isRoutineGoalsOn === 'function' && isRoutineGoalsOn();
    const good = checksOn ? stats.rows.filter(r => r.ratio >= 0.6) : [];
    const weak = checksOn ? stats.rows.filter(r => r.ratio < 0.5) : stats.rows;
    const picked = new Set();
    document.querySelectorAll('.rp-talk-ov').forEach(x => x.remove());
    const ov = document.createElement('div');
    ov.className = 'gv-eve-ov rp-talk-ov';
    const render = () => {
        const sheet = `<div class="gv-eve-sheet rp-talk-sheet" role="dialog" aria-modal="true" aria-label="${rpEsc(t('rp_talk_title'))}">
            <h3>🗣️ ${rpEsc(t('rp_talk_title'))}</h3>
            ${checksOn && stats.total ? `<p class="rp-talk-score">${rpEsc(t('rp_talk_score').replace('{done}', stats.done).replace('{total}', stats.total))}</p>` : ''}
            ${good.length ? `<div class="rp-talk-q">${rpEsc(t('rp_talk_worked'))}</div><div class="rp-talk-good">${good.map(r => `<span>✓ ${rpEsc(r.it.title)}</span>`).join('')}</div>` : ''}
            ${typeof fdMoodWeekHtml === 'function' ? fdMoodWeekHtml(wk.start, wk.end) : ''}
            <div class="rp-talk-q">${rpEsc(t('rp_talk_not'))}</div>
            ${weak.length ? `<div class="rp-chips">${weak.map(r => `<button type="button" class="calendar-kind-chip rp-chip${picked.has(r.it.id) ? ' on' : ''}" data-talk-pick="${rpEsc(r.it.id)}" aria-pressed="${picked.has(r.it.id)}">${rpEsc(r.it.title)}${checksOn ? ` <small>${r.done}/${r.expected}</small>` : ''}</button>`).join('')}</div>` : `<p class="rp-talk-none">${rpEsc(t('rp_talk_all_good'))}</p>`}
            ${[...picked].map(id => { const r = stats.rows.find(x => x.it.id === id); if (!r) return ''; const days = routineItemDays(r.it); return `<div class="rp-talk-fix" data-fix="${rpEsc(id)}">
                <b>${rpEsc(r.it.title)}</b><small><bdi>${rpEsc(days.map(rpDayShort).join(' '))}${r.it.time ? ' · ' + rpEsc(String(r.it.time).slice(0, 5)) : ''}</bdi></small>
                <div class="rp-talk-fix-acts">${r.it.time && typeof nmTimeBtnHtml === 'function' ? nmTimeBtnHtml('rp-talk-' + id, String(r.it.time).slice(0, 5), t('rp_talk_other_time'), v => rpTalkSetTime(r, v)) : ''}
                    ${days.length > 1 ? `<button type="button" class="btn-secondary" data-talk-fewer="${rpEsc(id)}">${rpEsc(t('rp_talk_fewer'))}</button>` : ''}
                    <button type="button" class="btn-clear-specific" data-talk-del="${rpEsc(id)}">✕ ${rpEsc(t('rp_talk_remove'))}</button></div>
            </div>`; }).join('')}
            <div class="gv-eve-actions"><button type="button" class="btn-primary" data-talk-done>${rpEsc(t('rp_talk_done'))}</button><button type="button" class="btn-clear-specific" data-talk-close>${rpEsc(t('close_btn'))}</button></div>
        </div>`;
        ov.innerHTML = sheet;
        ov.querySelectorAll('[data-talk-pick]').forEach(b => b.onclick = () => { const id = b.dataset.talkPick; if (picked.has(id)) picked.delete(id); else picked.add(id); render(); });
        ov.querySelectorAll('[data-talk-fewer]').forEach(b => b.onclick = async () => {
            const r = stats.rows.find(x => x.it.id === b.dataset.talkFewer);
            const days = routineItemDays(r.it);
            if (days.length < 2) return;
            // היום שהכי פחות נעשה בו: האחרון מבין הימים שלו
            const next = days.slice(0, -1);
            const { error } = await supabaseClient.from('routine_items').update({ days_of_week: next.join(',') }).eq('id', r.it.id).eq('user_id', currentUserId);
            if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
            r.it.days_of_week = next.join(',');
            showAppToast(t('rp_talk_fewer_done').replace('{days}', next.map(rpDayShort).join(' ')));
            render();
        });
        ov.querySelectorAll('[data-talk-del]').forEach(b => b.onclick = async () => {
            const id = b.dataset.talkDel;
            const { error } = await supabaseClient.from('routine_items').delete().eq('id', id).eq('user_id', currentUserId);
            if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
            if (typeof wkRoutineItemDeleted === 'function') await wkRoutineItemDeleted(id);
            stats.rows = stats.rows.filter(x => x.it.id !== id);
            picked.delete(id);
            const i = weak.findIndex(x => x.it.id === id); if (i >= 0) weak.splice(i, 1);
            showAppToast(t('rp_talk_removed'));
            render();
        });
        ov.querySelector('[data-talk-done]').onclick = () => {
            if (rpTalkWeek() && typeof calSavePrefs === 'function') calSavePrefs({ weekTalkDone: (rpTalkWeek() || wk).start });
            ov.remove();
            showAppToast(t('rp_talk_bye'));
            if (typeof renderDailyBoard === 'function') renderDailyBoard();
            if (typeof loadTodayTasks === 'function') loadTodayTasks();
        };
        ov.querySelector('[data-talk-close]').onclick = () => { ov.remove(); if (typeof renderDailyBoard === 'function') renderDailyBoard(); };
    };
    ov.addEventListener('click', e => { if (e.target === ov) { ov.remove(); } });
    render();
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
}
async function rpTalkSetTime(r, v) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v || '')) return;
    const { error } = await supabaseClient.from('routine_items').update({ time: v }).eq('id', r.it.id).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    r.it.time = v;
    if (typeof syncRoutineEditToWorkout === 'function') await syncRoutineEditToWorkout(r.it.id, { time: v, days_of_week: r.it.days_of_week });
    showAppToast(t('rp_talk_time_done').replace('{time}', v));
}
// ⚙️ בהגדרות של "השגרה שלי": חמישי / שישי / שבת / ראשון (מסומן היום שנבחר, ובלי בחירה - היום לפי המדינה) או כבוי -
// אחרי קבוצת "בלי שעה"
if (typeof renderDailyBoardHourSettings === 'function') {
    const rpOrigHourSettings = renderDailyBoardHourSettings;
    renderDailyBoardHourSettings = function () {
        const r = rpOrigHourSettings.apply(this, arguments);
        const notime = document.getElementById('board-notime-pos');
        const group = notime && notime.closest('.daily-board-hours-settings-group');
        if (group) {
            let box = document.getElementById('board-week-talk');
            if (!box) {
                box = document.createElement('div');
                box.className = 'daily-board-hours-settings-group';
                box.id = 'board-week-talk';
                group.after(box);
            }
            box.innerHTML = `<span class="daily-board-hours-settings-group-label">🗣️ ${rpEsc(t('rp_talk_title'))}</span><div class="rp-talk-pick-host"></div>`;
            rpTalkPickMount(box.querySelector('.rp-talk-pick-host'), 'settings');
        }
        return r;
    };
}
