// --- 🏃 AI in the workouts (her picks 2026-12-19 from the 100-ideas page: 41 a workout by the energy, 46 a week of
// movement by the routine - her note: "אימונים קצרים שיהיה הגיוני", 48 "didn't happen today" → 5 minutes instead,
// 49 the weekly workouts summary). The workouts are for everyone in the app (not only NOT10 Nourish+), so this file
// does not use nm-ai.js (that one loads only with Nourish+). Same server function as the Nourish helpers (nourish-ai,
// modes quick / moveweek / movesum) and the same price: 1 AI action, and the same answer again is free.
// No emoji on the workouts screen (her rule there) - drawn icons only. Every workout from the AI shows the
// "consult a certified trainer" line (WK_PRO_NOTE, her request 2026-11-26).
// Nothing is saved without a tap: "I did it" logs the short workout, "Put it in my table" adds the chosen ones.
// Prefix: mvai / MVAI_ / .mvai- / mvai_ keys ---

const MVAI_ICONS = {
    bolt: '<svg class="wk-ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.4 2.4 5.3 13.3h5.4l-1.1 8.3 8.1-11h-5.4z"/></svg>',
    chart: '<svg class="wk-ico" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 19.5V13M10 19.5V8.5M15 19.5v-8M20 19.5V5"/></g></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    dot: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1.2Q6.8 5.2 10.8 6 6.8 6.8 6 10.8 5.2 6.8 1.2 6 5.2 5.2 6 1.2z" fill="currentColor"/></svg>',
};
const MVAI_ENERGY = ['low', 'mid', 'high'];
const MVAI_ENERGY_EN = { low: 'almost no energy', mid: 'some energy', high: 'full of energy' };
const MVAI_MINUTES = [5, 10, 15, 20];
const MVAI_PLACES = ['home', 'park', 'gym'];
const MVAI_PLACE_EN = { home: 'at home', park: 'outside', gym: 'at the gym' };
const MVAI_DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MVAI_GRIP = '<span class="nm-sheet-grip" aria-hidden="true"></span>';

// ---------- the server ----------
async function mvaiCall(mode, payload) {
    try {
        const call = async () => {
            const { data } = await supabaseClient.auth.getSession();
            const token = data && data.session ? data.session.access_token : null;
            const ctl = new AbortController();
            const timer = setTimeout(() => ctl.abort(), 45000);
            try {
                return await fetch(`${SUPABASE_URL}/functions/v1/nourish-ai`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({ mode, lang: currentLang, ...payload }),
                    signal: ctl.signal,
                });
            } finally { clearTimeout(timer); }
        };
        let res = await call();
        if (res.status === 401) { await supabaseClient.auth.refreshSession().catch(() => {}); res = await call(); }
        const j = await res.json().catch(() => ({}));
        if (res.status === 402 || j.error === 'limit_reached') { if (typeof openAiTopupSheet === 'function') openAiTopupSheet(); return null; }
        if (!res.ok || !j.ok || !j.result) { showAppToast(t('nai_fail'), 'error'); return null; }
        if (!j.cached && typeof loadAiUsage === 'function') loadAiUsage();
        return j.result;
    } catch {
        showAppToast(t('nai_fail'), 'error');
        return null;
    }
}
// a short "fingerprint" - the same data comes back free, new data asks again
function mvaiSig(lines) {
    let h = 0;
    const s = (lines || []).join('|');
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
}

// ---------- small pieces ----------
// a bottom sheet (the same look as the Nourish+ sheets, without loading Nourish+)
function mvaiOpenSheet(cls, onClose) {
    const ov = document.createElement('div');
    ov.className = 'nm-sheet-overlay mvai-overlay';
    ov.innerHTML = `<div class="nm-sheet mvai-sheet${cls ? ' ' + cls : ''}" role="dialog" aria-modal="true"></div>`;
    ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-close]')) { ov.remove(); if (onClose) onClose(); } });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    return ov;
}
function mvaiStopMic() { if (typeof stopDictation === 'function') stopDictation(); }
function mvaiBoxHtml(id, ph, value) {
    const mic = typeof homeSpeechSupported === 'function' && homeSpeechSupported()
        ? `<button type="button" class="dictate-btn nai-mic" onclick="toggleDictation('${id}', this)" aria-pressed="false" aria-label="${wkEsc(t('dictation_btn_aria'))}" title="${wkEsc(t('dictation_btn_aria'))}">${MVAI_ICONS.mic}</button>` : '';
    return `<div class="nai-box"><textarea id="${id}" class="nm-ai-input nai-input" rows="2" maxlength="300" placeholder="${wkEsc(t(ph))}" aria-label="${wkEsc(t(ph))}">${wkEsc(value || '')}</textarea>${mic}</div>`;
}
function mvaiGroupHtml(key, html) {
    return `<div class="nm-sheet-label">${wkEsc(t(key))}</div><div class="nai-tools nai-qs" role="group" aria-label="${wkEsc(t(key))}">${html}</div>`;
}
function mvaiRow0(r) { return r.kind === 'custom' ? { kind: 'custom', custom_name: r.title } : { kind: r.kind }; }
function mvaiAfterChange() {
    renderWorkoutPlan();
    renderMyDayWorkoutChip();
    const sheet = document.getElementById('modal-workout-today');
    if (sheet && sheet.classList.contains('open')) renderWorkoutTodaySheet();
}

// ---------- the entry points in the workouts card ----------
// a row of three small buttons under today's workout (and in the empty card: the first two)
function mvaiRowHtml(empty) {
    return `
        <div class="mvai-row" role="group" aria-label="AI">
            <span class="mvai-row-spark" aria-hidden="true">${WK_ICONS.spark}</span>
            <button type="button" class="mvai-chip" onclick="mvaiOpenQuick()">${MVAI_ICONS.bolt}<span>${wkEsc(t('mvai_quick_btn'))}</span></button>
            <button type="button" class="mvai-chip" onclick="mvaiOpenWeek()">${WK_ICONS.routine}<span>${wkEsc(t('mvai_week_btn'))}</span></button>
            ${empty ? '' : `<button type="button" class="mvai-chip" onclick="mvaiOpenSum()">${MVAI_ICONS.chart}<span>${wkEsc(t('mvai_sum_btn'))}</span></button>`}
        </div>`;
}
// 48: on today's workout that wasn't done yet
function mvaiSwapBtnHtml(w) {
    return `<button type="button" class="mvai-swap" onclick="mvaiOpenQuick('${wkEsc(w.id)}')">${WK_ICONS.clock}<span>${wkEsc(t('mvai_swap_btn'))}</span></button>`;
}

// ---------- 41 + 48: a short workout for right now ----------
function mvaiMoveHtml(r) {
    const row0 = mvaiRow0(r);
    return `
        <div class="mvai-card"${wkCVar(row0)}>
            <div class="mvai-card-top">${wkStar(row0, 'wk-star-inline')}<b>${wkEsc(r.title)}</b></div>
            <span class="mvai-meta">${wkEsc(`${r.minutes} ${t('sport_minutes_unit')}`)}${r.kind !== 'custom' ? ` · ${wkEsc(wkName(row0))}` : ''}${r.intensity ? ' ' + wkIntensityChip(r.intensity) : ''}</span>
            <ol class="mvai-moves">${r.moves.map(m => `<li><span class="mvai-move">${wkEsc(m.name)}</span>${m.amount ? `<span class="mvai-amt">${wkEsc(m.amount)}</span>` : ''}</li>`).join('')}</ol>
            ${r.note ? `<p class="mvai-note">${wkEsc(r.note)}</p>` : ''}
        </div>
        ${WK_PRO_NOTE()}`;
}
function mvaiOpenQuick(swapId) {
    const planned = swapId ? workoutPlan.find(w => w.id === swapId) || null : null;
    const st = { energy: '', minutes: planned ? 5 : 0, place: planned && MVAI_PLACES.includes(planned.place) ? planned.place : '', text: '', result: null, busy: false, variant: 0 };
    const ov = mvaiOpenSheet('mvai-quick', mvaiStopMic);
    const sheet = ov.querySelector('.nm-sheet');
    const chips = (field, vals, label) => vals.map(v => {
        const on = String(st[field]) === String(v);
        return `<button type="button" class="nm-chip${on ? ' on' : ''}" data-f="${field}" data-v="${v}" aria-pressed="${on}">${wkEsc(label(v))}</button>`;
    }).join('');
    const ready = () => !!(st.energy && st.minutes && st.place);
    const keepText = () => { const ta = sheet.querySelector('#mvai-input'); if (ta) st.text = ta.value; };
    const render = () => {
        mvaiStopMic();
        const r = st.result;
        sheet.innerHTML = `${MVAI_GRIP}
            <h4 class="mvai-title">${planned ? WK_ICONS.clock : MVAI_ICONS.bolt}<span>${wkEsc(t(planned ? 'mvai_swap_title' : 'mvai_quick_btn'))}</span></h4>
            ${r ? `
                ${mvaiMoveHtml(r)}
                <button type="button" class="nm-btn-primary mvai-did" data-did>${WK_ICONS.check}<span>${wkEsc(t('mvai_did'))}</span></button>
                <button type="button" class="nm-btn-ghost" data-again>↻ ${wkEsc(t('mvai_other'))}</button>` : `
                ${mvaiGroupHtml('mvai_q_energy', chips('energy', MVAI_ENERGY, v => t('mvai_e_' + v)))}
                ${planned ? '' : mvaiGroupHtml('mvai_q_time', chips('minutes', MVAI_MINUTES, v => `${v} ${t('sport_minutes_unit')}`))}
                ${mvaiGroupHtml('mvai_q_where', chips('place', MVAI_PLACES, v => wkPlaceLabel(v)))}
                ${mvaiBoxHtml('mvai-input', 'mvai_ph_quick', st.text)}
                <button type="button" class="nm-btn-primary" data-go ${ready() && !st.busy ? '' : 'disabled'}>${wkEsc(t(st.busy ? 'nm_swap_ai_busy' : 'nai_go'))}</button>`}
            <button type="button" class="nm-btn-ghost" data-close>${wkEsc(t('close_btn'))}</button>`;
        sheet.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => {
            keepText();
            st[b.dataset.f] = b.dataset.f === 'minutes' ? Number(b.dataset.v) : b.dataset.v;
            render();
        }));
        const ta = sheet.querySelector('#mvai-input');
        if (ta) ta.addEventListener('input', () => { st.text = ta.value; });
        const go = sheet.querySelector('[data-go]');
        if (go) go.addEventListener('click', run);
        const again = sheet.querySelector('[data-again]');
        if (again) again.addEventListener('click', () => { st.result = null; st.variant++; render(); });
        const did = sheet.querySelector('[data-did]');
        if (did) did.addEventListener('click', async () => {
            did.disabled = true;
            if (await mvaiLog(st.result, st.place)) { ov.remove(); mvaiStopMic(); }
            else did.disabled = false;
        });
        sheet.scrollTop = 0;
    };
    const run = async () => {
        if (st.busy || !ready()) return;
        mvaiStopMic();
        keepText();
        st.text = st.text.trim();
        st.busy = true;
        render();
        const facts = [`Energy right now: ${MVAI_ENERGY_EN[st.energy]}`, `Minutes: ${st.minutes}`, `Where: ${MVAI_PLACE_EN[st.place]}`];
        if (planned) facts.push(`It replaces today's planned workout that won't happen: ${planned.kind === 'custom' ? (planned.custom_name || 'a workout') : planned.kind}${planned.duration_minutes ? `, ${planned.duration_minutes} min` : ''} - exactly 5 minutes instead`);
        const r = await mvaiCall('quick', {
            text: st.text, ctx: { facts },
            ckey: `${getLocalDateString()}|${st.energy}|${st.minutes}|${st.place}|${planned ? planned.kind : ''}|${mvaiSig([st.text])}|${st.variant}`,
        });
        st.busy = false;
        if (!ov.isConnected) return;
        if (r && Array.isArray(r.moves) && r.moves.length) st.result = r;
        render();
    };
    render();
}
// "I did it" - logged like any workout (the star drops into the jar, the goal and the streak count it)
async function mvaiLog(r, place) {
    if (!supabaseClient || !currentUserId || !r) return false;
    if (burnWeightKg == null && typeof refreshBurnWeight === 'function') await refreshBurnWeight();
    const row0 = mvaiRow0(r);
    const info = wkKindInfo(row0);
    const minutes = Math.max(1, Math.round(Number(r.minutes) || 5));
    const intensity = WORKOUT_INTENSITIES.includes(r.intensity) ? r.intensity : null;
    const row = {
        user_id: currentUserId, username: currentUsername,
        sport_type: info && info.sport ? info.sport : 'custom', custom_type_name: info && info.sport ? null : (r.kind === 'custom' ? r.title : wkName(row0)),
        duration_minutes: minutes, distance_km: null, motivation: null, session_date: getLocalDateString(),
        notes: r.kind === 'custom' ? null : (r.title || null), photo_url: null, calories_burned: workoutKcal(row0, minutes, intensity),
        source_workout_id: null, intensity, place: WORKOUT_PLACES.includes(place) ? place : null,
    };
    const { data, error } = await supabaseClient.from('sport_sessions').insert(row).select().single();
    if (error || !data) { showAppToast(t('sport_add_failed'), 'error'); return false; }
    if (workoutWeekLoadedFor && workoutWeekLoadedFor === currentWeekStart()) workoutWeekSessions.push(data);
    showAppToast(t('workout_logged_toast'));
    mvaiAfterChange();
    if (typeof afterSportChanged === 'function') afterSportChanged();
    if (document.getElementById('sport-summary-next-btn') && typeof renderSportSummary === 'function') { renderSportSummary(); if (typeof renderSportHistory === 'function') renderSportHistory(); }
    // walking / cardio - the pace question first (workouts.js), then the glass of water
    if (typeof wkPaceAfterLog === 'function') wkPaceAfterLog(data);
    else if (typeof waterOfferAfterWorkout === 'function') setTimeout(waterOfferAfterWorkout, 1200);
    return true;
}

// ---------- 46: a week of movement - 3 short workouts in the free times of the routine ----------
// Only the TIMES of the routine are sent (not what the items are), and the workouts already in the table
async function mvaiWeekFacts() {
    const [itemsRes, tabsRes] = await Promise.all([
        supabaseClient.from('routine_items').select('time, days_of_week, tab_id').eq('user_id', currentUserId).eq('kind', 'scheduled'),
        supabaseClient.from('routine_tabs').select('*').eq('user_id', currentUserId),
    ]);
    const tabs = new Map(((tabsRes && tabsRes.data) || []).map(tb => [tb.id, tb]));
    const per = Array.from({ length: 7 }, () => new Set());
    ((itemsRes && itemsRes.data) || []).forEach(it => {
        const tm = String(it.time || '').slice(0, 5);
        if (!/^\d\d:\d\d$/.test(tm)) return;
        const tabDays = typeof routineTabWeekdays === 'function' ? routineTabWeekdays(tabs.get(it.tab_id)) : [];
        const days = typeof routineItemDays === 'function' ? routineItemDays(it) : [0, 1, 2, 3, 4, 5, 6];
        days.filter(d => !tabDays.length || tabDays.includes(d)).forEach(d => per[d].add(tm));
    });
    const out = [`Weekly workouts goal: ${workoutGoalValue()} ${workoutGoal.kind === 'minutes' ? 'minutes' : 'workouts'}`];
    for (let d = 0; d < 7; d++) {
        const items = wkOnDay(d);
        const wk = items.filter(w => !wkIsRest(w));
        out.push(`${MVAI_DAYS_EN[d]} (day ${d}): routine times ${per[d].size ? [...per[d]].sort().join(', ') : 'none'}; workouts already: ${wk.length ? wk.map(w => `${w.time || 'no time'} ${w.kind}${w.duration_minutes ? ` ${w.duration_minutes} min` : ''}`).join(', ') : 'none'}${items.some(wkIsRest) ? '; a rest day' : ''}`);
    }
    return out;
}
function mvaiOpenWeek() {
    const st = { text: '', result: null, busy: false, sel: null, variant: 0, adding: false };
    const ov = mvaiOpenSheet('mvai-week', mvaiStopMic);
    const sheet = ov.querySelector('.nm-sheet');
    const render = () => {
        mvaiStopMic();
        const r = st.result;
        sheet.innerHTML = `${MVAI_GRIP}
            <h4 class="mvai-title">${WK_ICONS.routine}<span>${wkEsc(t('mvai_week_btn'))}</span></h4>
            ${r ? `
                <div class="mvai-week">${r.items.map((x, i) => {
                    const row0 = x.kind === 'custom' ? { kind: 'custom', custom_name: x.name } : { kind: x.kind };
                    return `<label class="mvai-wk-item"${wkCVar(row0)}><input type="checkbox" data-i="${i}"${st.sel.has(i) ? ' checked' : ''}><span class="mvai-wk-text"><span class="mvai-wk-day">${wkEsc(t(weekdayShortKeys[x.day]))} · <bdi dir="ltr">${wkEsc(x.time)}</bdi> · ${wkEsc(`${x.minutes} ${t('sport_minutes_unit')}`)}</span><span class="mvai-wk-name">${wkStar(row0, 'wk-star-inline')}${wkEsc(x.name)}</span></span></label>`;
                }).join('')}</div>
                ${r.note ? `<p class="mvai-note">${wkEsc(r.note)}</p>` : ''}
                ${WK_PRO_NOTE()}
                <button type="button" class="nm-btn-primary" data-add ${st.sel.size && !st.adding ? '' : 'disabled'}>${wkEsc(t('workout_ai_apply'))}</button>
                <button type="button" class="nm-btn-ghost" data-again>↻ ${wkEsc(t('nai_again'))}</button>` : `
                ${mvaiBoxHtml('mvai-input', 'mvai_ph_week', st.text)}
                <button type="button" class="nm-btn-primary" data-go ${st.busy ? 'disabled' : ''}>${wkEsc(t(st.busy ? 'nm_swap_ai_busy' : 'nai_go'))}</button>`}
            <button type="button" class="nm-btn-ghost" data-close>${wkEsc(t('close_btn'))}</button>`;
        const ta = sheet.querySelector('#mvai-input');
        if (ta) ta.addEventListener('input', () => { st.text = ta.value; });
        const go = sheet.querySelector('[data-go]');
        if (go) go.addEventListener('click', run);
        sheet.querySelectorAll('[data-i]').forEach(cb => cb.addEventListener('change', () => {
            const i = Number(cb.dataset.i);
            if (cb.checked) st.sel.add(i); else st.sel.delete(i);
            const add = sheet.querySelector('[data-add]');
            if (add) add.disabled = !st.sel.size;
        }));
        const again = sheet.querySelector('[data-again]');
        if (again) again.addEventListener('click', () => { st.result = null; st.variant++; render(); });
        const add = sheet.querySelector('[data-add]');
        if (add) add.addEventListener('click', async () => {
            if (st.adding) return;
            st.adding = true;
            add.disabled = true;
            if (await mvaiWeekAdd(r.items.filter((x, i) => st.sel.has(i)))) { ov.remove(); mvaiStopMic(); }
            else { st.adding = false; add.disabled = false; }
        });
        sheet.scrollTop = 0;
    };
    const run = async () => {
        if (st.busy) return;
        mvaiStopMic();
        const ta = sheet.querySelector('#mvai-input');
        st.text = (ta ? ta.value : st.text).trim();
        st.busy = true;
        render();
        let facts = null;
        try { facts = await mvaiWeekFacts(); } catch { facts = null; }
        if (!ov.isConnected) return;
        if (!facts) { st.busy = false; showAppToast(t('nai_fail'), 'error'); render(); return; }
        const r = await mvaiCall('moveweek', { text: st.text, ctx: { facts }, ckey: `${currentWeekStart()}|${mvaiSig(facts)}|${mvaiSig([st.text])}|${st.variant}` });
        st.busy = false;
        if (!ov.isConnected) return;
        if (r && Array.isArray(r.items) && r.items.length) { st.result = r; st.sel = new Set(r.items.map((x, i) => i)); }
        render();
    };
    render();
}
// the chosen ones go into the table: each on its own day, easy, without changing what is already there
async function mvaiWeekAdd(list) {
    if (!supabaseClient || !currentUserId) return false;
    if (!list.length) { showAppToast(t('workout_pv_none'), 'error'); return false; }
    const base = workoutPlan.length;
    const rows = list.map((x, i) => ({
        user_id: currentUserId, kind: x.kind, custom_name: x.kind === 'custom' ? x.name : null, days: [x.day],
        time: x.time || null, duration_minutes: x.minutes || null, intensity: 'easy', place: null, exercises: null,
        notes: x.kind === 'custom' ? null : x.name, sort_order: base + i,
    }));
    const { error } = await supabaseClient.from('workout_plan').insert(rows);
    if (error) { showAppToast(t('sport_add_failed'), 'error'); return false; }
    showAppToast(t('workout_ready_applied'));
    await loadWorkoutPlan();
    await loadWorkoutStreak();
    mvaiAfterChange();
    if (typeof scheduleWorkoutGcalSync === 'function') scheduleWorkoutGcalSync();
    return true;
}

// ---------- 49: the week's summary - what got stronger, what stayed behind ----------
async function mvaiSumFacts() {
    const start = currentWeekStart();
    const prev = addDaysToDateStr(start, -7);
    const today = getLocalDateString();
    const { data } = await supabaseClient.from('sport_sessions').select('session_date, duration_minutes, sport_type, custom_type_name, intensity, source_workout_id')
        .eq('user_id', currentUserId).gte('session_date', prev).lte('session_date', addDaysToDateStr(start, 6));
    const rows = (data || []).slice().sort((a, b) => String(a.session_date).localeCompare(String(b.session_date)));
    if (!rows.length) return null;
    const name = s => {
        const w = s.source_workout_id ? workoutPlan.find(x => x.id === s.source_workout_id) : null;
        if (w) return w.kind === 'custom' ? (w.custom_name || 'other') : w.kind;
        return s.sport_type === 'custom' ? (s.custom_type_name || 'other') : s.sport_type;
    };
    const line = s => `${MVAI_DAYS_EN[wkDayIdxOf(s.session_date)]}: ${name(s)}, ${Number(s.duration_minutes) || 0} min${s.intensity ? `, ${s.intensity}` : ''}`;
    const thisWeek = rows.filter(s => s.session_date >= start);
    const lastWeek = rows.filter(s => s.session_date < start);
    const out = [
        `Weekly goal: ${workoutGoalValue()} ${workoutGoal.kind === 'minutes' ? 'minutes' : 'workouts'}; this week so far: ${workoutGoal.kind === 'minutes' ? thisWeek.reduce((n, s) => n + (Number(s.duration_minutes) || 0), 0) + ' minutes' : thisWeek.length + ' workouts'}`,
        `Weeks in a row that reached the goal: ${workoutStreak}`,
        `Today is ${MVAI_DAYS_EN[wkDayIdxOf(today)]}`,
        `This week (${thisWeek.length}):`, ...thisWeek.slice(0, 14).map(line),
        `Last week (${lastWeek.length}):`, ...lastWeek.slice(0, 14).map(line),
    ];
    // planned workouts this week, before today, that did not happen
    const missed = [];
    wkWeekDates().filter(ds => ds < today).forEach(ds => wkOnDay(wkDayIdxOf(ds)).filter(w => !wkIsRest(w) && !wkIsDone(w.id, ds)).forEach(w => missed.push(`${MVAI_DAYS_EN[wkDayIdxOf(ds)]} ${w.kind === 'custom' ? (w.custom_name || 'other') : w.kind}`)));
    out.push(`Planned but not done this week: ${missed.length ? missed.slice(0, 10).join(', ') : 'none'}`);
    return out;
}
function mvaiOpenSum() {
    const ov = mvaiOpenSheet('mvai-sum', null);
    const sheet = ov.querySelector('.nm-sheet');
    const paint = body => {
        sheet.innerHTML = `${MVAI_GRIP}
            <h4 class="mvai-title">${MVAI_ICONS.chart}<span>${wkEsc(t('mvai_sum_btn'))}</span></h4>
            ${body}
            <button type="button" class="nm-btn-ghost" data-close>${wkEsc(t('close_btn'))}</button>`;
    };
    paint(`<button type="button" class="nm-btn-primary" disabled>${wkEsc(t('nm_swap_ai_busy'))}</button>`);
    (async () => {
        let facts = null;
        try { facts = await mvaiSumFacts(); } catch { facts = null; }
        if (!ov.isConnected) return;
        if (!facts) { paint(`<p class="nai-answer">${wkEsc(t('mvai_sum_little'))}</p>`); return; }
        const r = await mvaiCall('movesum', { ctx: { facts }, ckey: `${currentWeekStart()}|${mvaiSig(facts)}` });
        if (!ov.isConnected) return;
        if (!r || !Array.isArray(r.lines)) { ov.remove(); return; }
        paint(`<ul class="nai-lines">${r.lines.map(l => `<li><span class="nai-dot">${MVAI_ICONS.dot}</span><span>${wkEsc(l)}</span></li>`).join('')}</ul>`);
    })();
}
