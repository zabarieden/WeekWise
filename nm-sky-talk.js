// 💬 NOT10 Nourish+ - a talk with Sky every two weeks (her ask 2026-12-25: "לעשות אחרי חודש ממש שיחה עם SKY איך הלך החודש
// האחרון? מה היו הדפוסים?... ובשבועיים לאחר מכן SKY ממש פותח שיחה... פעם בשבועיים עם SKY למשך כל התהליך עד שמגיעים למטרה";
// her OK 2026-12-26 "כן תבני את כל שבועיים" + the opening "2": a glowing bubble above Sky and one push that morning).
// The tree (days counted from the start, or from a fresh start of the menu):
//   day 14  - "how was it to eat by the menu?" → hardly: what got in the way + building the plan again from day 1 (the map,
//             keys, Bag and badges stay) · otherwise: patterns that come back (14) → one small tip each + a week challenge
//   day 28, 56, 84... - the month talk: the month in numbers, the pattern / step from last time, one step for next month and
//             Sky's short summary (1 AI action, when tapped). Day 56: the photos side by side. Day 84: 3 months - what changed
//             and a letter to ourselves that comes back three months later
//   day 42, 70, 98... (in turn) - what is tasty / what got old (swap it), events coming up, sleep and water, patterns again
//   the goal reached - a special talk: keeping what was reached
// Answers are tapped (and "✏️ other" can be written). Sky never talks about weight. Saved in the account (sync-prefs
// 'weekwise_nm_talk_{u}'): { base, done: { k: {...} }, later, pats: [], step, letter: { text, k }, goal, rb }
// The push (send-due-reminders) reads the same value: on a talk day at 10:00, only with the Nourish+ reminders on.
// Names: nsk / NSK_ / .nsk- / nsk_ (checked free).

const NSK_EVERY = 14;
const NSK_PATTERNS = ['screen', 'noise', 'people', 'night', 'skip', 'emotion', 'fast', 'water', 'sleep', 'weekend', 'reach', 'shopping', 'allnothing', 'cycle'];
const NSK_ISSUES = ['taste', 'time', 'hungry', 'out', 'forgot', 'amounts', 'other'];
const NSK_STEPS = ['mark', 'water', 'veg', 'sit', 'prep', 'walk', 'bed', 'plan', 'slow', 'kind'];
// the step for next month that fits each pattern best
const NSK_PAT_STEP = { screen: 'sit', noise: 'slow', people: 'plan', night: 'bed', skip: 'prep', emotion: 'kind', fast: 'slow', water: 'water', sleep: 'bed', weekend: 'plan', reach: 'prep', shopping: 'prep', allnothing: 'kind', cycle: 'veg' };
const NSK_CHANGED = ['energy', 'sleep', 'clothes', 'mood', 'habits', 'notyet'];
// a talk bubble (drawn - no emoji in Sky's bubbles): two speech clouds
const NSK_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 7.5h14a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-7l-4.5 3.6V19.5H5a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3z" fill="#f4b6cf" stroke="#c0337f" stroke-width="1.4" stroke-linejoin="round"/><path d="M24.5 12.5H27a3 3 0 0 1 3 3v5.5a3 3 0 0 1-3 3h-1v3l-3.8-3H17a3 3 0 0 1-2.8-2" fill="#c9b4f4" stroke="#6b4fb8" stroke-width="1.4" stroke-linejoin="round"/><circle cx="8" cy="13.5" r="1.3" fill="#c0337f"/><circle cx="12" cy="13.5" r="1.3" fill="#c0337f"/><circle cx="16" cy="13.5" r="1.3" fill="#c0337f"/></svg>';

function nskKey() { return `weekwise_nm_talk_${typeof currentUserId !== 'undefined' && currentUserId ? currentUserId : 'x'}`; }
function nskState() {
    try {
        const v = JSON.parse(localStorage.getItem(nskKey()) || 'null');
        if (v && typeof v === 'object') { if (!v.done || typeof v.done !== 'object') v.done = {}; if (!Array.isArray(v.pats)) v.pats = []; return v; }
    } catch { /* a fresh one */ }
    return { done: {}, pats: [] };
}
function nskSave(v) { try { localStorage.setItem(nskKey(), JSON.stringify(v)); } catch { /* private mode */ } }
// the day the talks count from: the start, or the fresh start of the menu (never before the start)
function nskBase() {
    const start = nmStartDay(), b = nskState().base;
    return b && b > start ? b : start;
}
// for the adaptation week of a fresh start (new-me.js nmAdaptDayOf): days on or after the fresh start count from it
function nskBaseFor(ds) { const b = nskBase(); return ds && ds >= b ? b : nmStartDay(); }
function nskDay() { return Math.max(1, nmDaysBetween(nskBase(), getLocalDateString()) + 1); }

// which talk is waiting now: { k, kind } or null (only the latest one - a missed talk is not asked later)
function nskDue() {
    if (typeof nmProfile === 'undefined' || !nmProfile) return null;
    const st = nskState(), today = getLocalDateString();
    if (st.later === today) return null;
    // the goal was reached - one special talk
    if (nmBadges && nmBadges.goal_reached && !st.goal) return { k: 'goal', kind: 'goal' };
    const k = Math.floor(nskDay() / NSK_EVERY);
    if (k < 1 || st.done[k]) return null;
    return { k, kind: nskKindOf(k) };
}
function nskKindOf(k) {
    if (k === 1) return 'two';
    if (k % 2 === 0) return 'month';
    return ['taste', 'events', 'sleep', 'pats'][((k - 3) / 2) % 4];
}
function nskIsMonth(due) { return due && (due.kind === 'month'); }

// ---------- Sky's bubble in the hall (nm-ai.js naiSkyBubbleKind - it comes first) ----------
function nskBubbleText(due) { return t(due.kind === 'goal' ? 'nsk_bub_goal' : nskIsMonth(due) ? 'nsk_bub_month' : 'nsk_bub_two'); }
function nskTitle(due) { return t(due.kind === 'goal' ? 'nsk_title_goal' : nskIsMonth(due) ? 'nsk_title_month' : 'nsk_title_two'); }

// ---------- the numbers of the last 4 weeks ----------
function nskMonthFacts() {
    const today = getLocalDateString();
    const from = [nmAddDays(today, -27), nskBase()].sort().pop();
    const rows = (Array.isArray(nmStats) ? nmStats : []).filter(r => r.day >= from && r.day <= today);
    const total = nmDaysBetween(from, today) + 1;
    const marked = rows.filter(r => (Number(r.checks) || 0) > 0).length;
    const good = rows.filter(r => typeof nmIsGoodDay === 'function' && nmIsGoodDay({ ...r, checks: Number(r.checks) || 0, kcal: Number(r.kcal) || 0 })).length;
    let hungry = null;
    try { const hb = nmHbStats(); if (hb.ready) hungry = hb.rows.slice().sort((a, b) => b.avg - a.avg)[0].slot; } catch { hungry = null; }
    const chDone = (typeof nmChallenges !== 'undefined' ? nmChallenges : []).filter(c => c.status === 'done' && String(c.completed_at || '').slice(0, 10) >= from).length;
    return { from, total, marked, good, hungry, chDone };
}
function nskPatName(p) { return t('nsk_p_' + p); }
function nskFactsHtml(f, st) {
    const row = (label, val) => `<div class="nsk-fact"><span>${nmEsc(label)}</span><b>${nmEsc(val)}</b></div>`;
    const of = (n, tot) => t('nsk_f_of').replace('{n}', nmFmt(n)).replace('{t}', nmFmt(tot));
    return `<div class="nsk-facts" role="group" aria-label="${nmEsc(t('nsk_f_title'))}">
        <div class="nsk-facts-h">${nmEsc(t('nsk_f_title'))}</div>
        ${row(t('nsk_f_days'), of(f.marked, f.total))}
        ${row(t('nsk_f_good'), nmFmt(f.good))}
        ${f.hungry ? row(t('nsk_f_hungry'), nmSlotName(f.hungry)) : ''}
        ${st.pats.length ? row(t('nsk_f_pat'), nskPatName(st.pats[0])) : ''}
        ${f.chDone ? row(t('nsk_f_ch'), nmFmt(f.chDone)) : ''}
    </div>`;
}

// ---------- the steps of each talk ----------
// a step: { id, say: () => [lines], card: () => html, type: 'none' | 'one' | 'many' | 'btns' | 'text' | 'ai',
//           opts: () => [[value, label, { excl }]], when: () => bool, reply: value → [lines], act: value → 'next' | 'stop' }
function nskSteps(due, talk) {
    const st = talk.st;
    const k = due.k;
    const A = talk.ans;
    const lines = (...keys) => keys.filter(Boolean).map(x => t(x));
    const hello = due.kind === 'goal' ? 'nsk_hi_goal' : k === 1 ? 'nsk_hi_two' : k === 2 ? 'nsk_hi_month1' : k === 6 ? 'nsk_hi_three' : nskIsMonth(due) ? 'nsk_hi_month' : 'nsk_hi';
    const out = [{ id: 'hello', type: 'none', say: () => lines(hello) }];
    if (due.kind === 'goal') {
        out.push({ id: 'goaltips', type: 'none', card: () => naiLinesHtml(lines('nsk_goal_t1', 'nsk_goal_t2', 'nsk_goal_t3', 'nsk_goal_t4')) });
        out.push({ id: 'bye', type: 'none', say: () => lines('nsk_bye_goal') });
        return out;
    }
    const month = nskIsMonth(due);
    if (month) out.push({ id: 'facts', type: 'none', card: () => nskFactsHtml(talk.facts, st) });
    // the pattern from last time / the step from last month
    const fol = [['better', t('nsk_fol_better')], ['same', t('nsk_fol_same')], ['hard', t('nsk_fol_hard')]];
    out.push({
        id: 'fol', type: 'one', when: () => k > 1 && st.pats.length > 0, opts: () => fol,
        say: () => [t('nsk_fol_q').replace('{p}', st.pats.map(nskPatName).join(', '))],
        reply: v => v === 'hard' ? [t('nsk_fol_r_hard'), t('nsk_pt_' + st.pats[0])] : lines('nsk_fol_r_' + v),
    });
    out.push({
        id: 'sf', type: 'one', when: () => month && k > 2 && !!st.step && NSK_STEPS.includes(st.step), opts: () => fol,
        say: () => [t('nsk_sf_q').replace('{s}', t('nsk_s_' + st.step))],
        reply: v => lines('nsk_fol_r_' + v),
    });
    // how was it to eat by the menu? → hardly: what got in the way + building it again
    out.push({
        id: 'fit', type: 'one', say: () => lines('nsk_fit_q'),
        opts: () => [['most', t('nsk_fit_most')], ['some', t('nsk_fit_some')], ['little', t('nsk_fit_little')]],
        reply: v => v === 'little' ? [] : lines('nsk_fit_r_' + v),
    });
    out.push({
        id: 'iss', type: 'many', when: () => A.fit === 'little', say: () => lines('nsk_iss_q'),
        opts: () => NSK_ISSUES.map(x => [x, t('nsk_iss_' + x)]), other: 'other',
    });
    out.push({
        id: 'rb', type: 'btns', when: () => A.fit === 'little',
        say: () => lines('nsk_rb_1', 'nsk_rb_2', (A.iss || []).includes('forgot') ? 'nsk_rb_forgot' : ''),
        opts: () => [['yes', t('nsk_rb_yes'), { primary: true }], ...((A.iss || []).includes('forgot') ? [['rem', t('nsk_rb_rem')]] : []), ['no', t('nsk_rb_no')]],
        act: v => {
            if (v === 'yes') { nskRebuild(talk); return 'stop'; }
            if (v === 'rem') { nskFinish(talk); talk.close(); nmGo('reminders'); return 'stop'; }
            return 'next';
        },
    });
    // the month: three months - what changed + the letter; the letter from three months ago
    if (k === 6) {
        out.push({ id: 'chg', type: 'many', say: () => lines('nsk_three_q'), opts: () => NSK_CHANGED.map(x => [x, t('nsk_c3_' + x), { excl: x === 'notyet' }]), reply: v => lines(v.includes('notyet') ? 'nsk_three_r_notyet' : 'nsk_three_r') });
        out.push({ id: 'letter', type: 'text', say: () => lines('nsk_letter_q'), ph: 'nsk_letter_ph', save: 'nsk_letter_save', skip: 'nsk_letter_skip', reply: v => v ? lines('nsk_letter_saved') : [] });
    }
    if (month && st.letter && st.letter.text && k >= (Number(st.letter.k) || 0) + 6) {
        out.push({ id: 'letterback', type: 'none', say: () => lines('nsk_letterback'), card: () => `<blockquote class="nsk-letter" dir="auto">${nmEsc(st.letter.text)}</blockquote>` });
    }
    if (month && k === 4 && nmLastPhotoDay) {
        out.push({ id: 'photos', type: 'btns', say: () => lines('nsk_photos_say'), opts: () => [['go', t('nsk_photos_btn'), { primary: true }], ['no', t('nsk_ch_skip')]], act: v => { if (v === 'go') { nskFinish(talk); talk.close(); nmGo('photos'); return 'stop'; } return 'next'; } });
    }
    // what is tasty, and what got old (only the meals of the menu today)
    if (due.kind === 'taste') {
        const items = nskMenuItems();
        if (items.length >= 2) {
            out.push({ id: 'love', type: 'many', say: () => lines('nsk_love_q'), opts: () => items.map(x => [x.id, x.name]) });
            out.push({ id: 'tired', type: 'many', say: () => lines('nsk_tired_q'), opts: () => items.filter(x => !(A.love || []).includes(x.id)).map(x => [x.id, x.name]).concat([['none', t('nsk_tired_none'), { excl: true }]]), reply: v => v.includes('none') ? lines('nsk_taste_r') : [] });
            out.push({ id: 'swap', type: 'btns', when: () => (A.tired || []).some(x => x !== 'none'), say: () => lines('nsk_tired_say'), opts: () => [['go', t('nsk_tired_btn'), { primary: true }], ['no', t('nsk_rb_no')]], act: v => { if (v === 'go') { nskFinish(talk); talk.close(); nmStartMenuQuiz('day', 'pics'); return 'stop'; } return 'next'; } });
        }
    }
    if (due.kind === 'events') {
        out.push({ id: 'ev', type: 'one', say: () => lines('nsk_ev_q'), opts: () => [['yes', t('nsk_ev_yes')], ['no', t('nsk_ev_no')]], reply: v => v === 'yes' ? lines('nsk_ev_t1', 'nsk_ev_t2', 'nsk_ev_t3') : lines('nsk_ev_r_no') });
    }
    if (due.kind === 'sleep') {
        out.push({ id: 'sl', type: 'one', say: () => lines('nsk_sl_q'), opts: () => ['a', 'b', 'c', 'd'].map(x => [x, t('nsk_sl_' + x)]), reply: v => lines(v === 'a' || v === 'b' ? 'nsk_sl_tip_low' : 'nsk_sl_tip_ok') });
        out.push({ id: 'wa', type: 'one', say: () => lines('nsk_wa_q'), opts: () => ['a', 'b', 'c'].map(x => [x, t('nsk_wa_' + x)]), reply: v => lines(v === 'a' ? 'nsk_wa_tip_low' : 'nsk_wa_tip_ok') });
    }
    // the patterns: on day 14, in every month talk, and every 8 weeks in between
    if (k === 1 || month || due.kind === 'pats') {
        out.push({
            id: 'pats', type: 'many', say: () => lines(month ? 'nsk_pats_q_month' : 'nsk_pats_q'),
            opts: () => NSK_PATTERNS.map(x => [x, nskPatName(x)]).concat([['none', t('nsk_pats_none'), { excl: true }]]),
            reply: v => v.includes('none') ? lines('nsk_pats_r_none') : [],
        });
        out.push({
            id: 'tips', type: 'none', when: () => nskPicked(A.pats).length > 0, say: () => lines('nsk_tips_say'),
            card: () => naiLinesHtml(nskPicked(A.pats).slice(0, 3).map(p => t('nsk_pt_' + p))),
        });
        // a week challenge from the first pattern (not in the month talk - the step for next month is there)
        if (!month) {
            out.push({
                id: 'ch', type: 'btns', when: () => nskPicked(A.pats).length > 0,
                say: () => nskWeekChBusy() ? lines('nsk_ch_busy') : lines('nsk_ch_say'),
                card: () => nskWeekChBusy() ? '' : `<div class="nsk-ch"><span class="nsk-ch-ic">${NSK_SVG}</span><b>${nmEsc(t('nsk_pc_' + nskPicked(A.pats)[0]))}</b></div>`,
                opts: () => nskWeekChBusy() ? [] : [['take', t('nsk_ch_take'), { primary: true }], ['skip', t('nsk_ch_skip')]],
                act: v => { if (v === 'take') nskTakeChallenge(nskPicked(A.pats)[0], talk); return 'next'; },
            });
        }
    }
    if (month) {
        out.push({ id: 'step', type: 'one', say: () => lines('nsk_step_q'), opts: () => nskStepChoices(A, st, k).map(x => [x, t('nsk_s_' + x)]), reply: () => lines('nsk_step_r') });
        out.push({ id: 'ai', type: 'ai' });
    }
    out.push({ id: 'bye', type: 'none', say: () => lines('nsk_bye') });
    return out;
}
const nskPicked = v => (Array.isArray(v) ? v : []).filter(x => NSK_PATTERNS.includes(x));
function nskWeekChBusy() { return typeof nmChActiveOfKind === 'function' && !!nmChActiveOfKind('week'); }
// 3 steps: the one that fits the pattern, "mark right after eating" when the menu was hard, then others (another set each month)
function nskStepChoices(A, st, k) {
    const out = [];
    const add = x => { if (x && NSK_STEPS.includes(x) && !out.includes(x) && out.length < 3) out.push(x); };
    const pats = nskPicked(A.pats).length ? nskPicked(A.pats) : st.pats;
    pats.forEach(p => add(NSK_PAT_STEP[p]));
    if (A.fit && A.fit !== 'most') add('mark');
    for (let i = 0; out.length < 3 && i < NSK_STEPS.length; i++) add(NSK_STEPS[(k * 3 + i) % NSK_STEPS.length]);
    return out;
}
// the meals of today's menu (names only, the same meal once)
function nskMenuItems() {
    const seen = new Set(), out = [];
    try {
        nmActiveOrder().forEach(slot => {
            if (nmIsFree(slot)) return;
            const it = nmItemInfo(nmTodayKey(slot));
            if (!it) return;
            const name = String(nmItemShort(it) || '').trim();
            if (!name || seen.has(name)) return;
            seen.add(name);
            out.push({ id: slot, name });
        });
    } catch { /* no menu */ }
    return out.slice(0, 8);
}

// ---------- doing ----------
function nskTakeChallenge(p, talk) {
    if (typeof nmStartChallenge !== 'function' || typeof nmChCustomPending === 'undefined') return;
    const key = `ai_talk_${p}_${Date.now().toString(36)}`;
    nmChCustomPending[key] = { title: t('nsk_pc_' + p), task: t('nsk_pt_' + p), desc: t('nsk_ch_desc'), tips: [], area: 'self', icon: '🌱' };
    nmStartChallenge(key, getLocalDateString()).then(ok => { if (ok && talk.sky) talk.sky([t('nsk_ch_taken')]); });
}
// the menu again from day 1: the times, the names, what is loved, the pictures and the menu. The map, the keys, the Bag and the
// badges stay (the journey day stays too - only the talks and a new adaptation week count from today)
function nskRebuild(talk) {
    nskFinish(talk);
    const st = nskState();
    st.base = getLocalDateString();
    st.done = {};
    st.rb = (Number(st.rb) || 0) + 1;
    nskSave(st);
    talk.close();
    showAppToast(t('nsk_rb_toast'));
    nmStartMenuQuiz('day', 'times');
}
function nskFinish(talk) {
    if (talk.finished) return;
    talk.finished = true;
    const st = nskState(), A = talk.ans, due = talk.due;
    const rec = { at: getLocalDateString() };
    ['fit', 'iss', 'fol', 'sf', 'pats', 'step', 'chg', 'ev', 'sl', 'wa'].forEach(x => { if (A[x] !== undefined) rec[x] = A[x]; });
    if (due.kind === 'goal') st.goal = getLocalDateString();
    else st.done[due.k] = rec;
    if (A.pats !== undefined) st.pats = nskPicked(A.pats);
    if (A.step) st.step = A.step;
    if (A.letter) st.letter = { text: String(A.letter).slice(0, 600), k: due.k };
    delete st.later;
    nskSave(st);
    document.querySelectorAll('.nai-sky-bub[data-kind="talk"]').forEach(b => b.remove());
}

// ---------- the AI summary of the month (1 action, only when tapped) ----------
function nskAiFacts(talk) {
    const f = talk.facts, A = talk.ans, st = talk.st;
    const fitWords = { most: 'mostly', some: 'some of the time', little: 'hardly' };
    const folWords = { better: 'better', same: 'about the same', hard: 'hard' };
    const out = [
        `Month ${Math.max(1, talk.due.k / 2)} of the menu program`,
        `Days with meals marked in the last weeks: ${f.marked} of ${f.total}; good days: ${f.good}`,
    ];
    if (A.fit) out.push(`How eating by the menu went, in their words: ${fitWords[A.fit] || A.fit}`);
    if (st.pats.length) out.push(`The pattern they chose to notice last time: ${st.pats.map(nskPatName).join(', ')}${A.fol ? ` – how it went: ${folWords[A.fol]}` : ''}`);
    if (st.step && A.sf) out.push(`Last month's small step: ${t('nsk_s_' + st.step)} – how it went: ${folWords[A.sf]}`);
    if (nskPicked(A.pats).length) out.push(`Patterns they notice now: ${nskPicked(A.pats).map(nskPatName).join(', ')}`);
    if (f.hungry) out.push(`Hungriest before: ${nmSlotName(f.hungry)}`);
    if (f.chDone) out.push(`Challenges finished this month: ${f.chDone}`);
    if (A.chg && A.chg.length) out.push(`What changed since the start, in their words: ${A.chg.filter(x => x !== 'notyet').map(x => t('nsk_c3_' + x)).join(', ') || 'not much yet'}`);
    if (A.step) out.push(`The small step they picked for next month: ${t('nsk_s_' + A.step)}`);
    return out;
}

// ---------- the talk itself: a small chat in a sheet ----------
function nskOpen() {
    const due = nskDue();
    if (!due) return;
    document.querySelectorAll('.nai-sky-bub[data-kind="talk"]').forEach(b => b.remove());
    const st = nskState();
    const talk = { due, st, ans: {}, facts: nskMonthFacts(), finished: false };
    const steps = nskSteps(due, talk);
    const av = typeof naiSkyAvatar === 'function' ? naiSkyAvatar() : '';
    const ov = nmOpenSheet(`
        <h4 class="nmpe-h nsk-h">${av || `<span class="nmpe-ic">${NSK_SVG}</span>`}<span>${nmEsc(nskTitle(due))}</span></h4>
        <div class="nsk-chat" aria-live="polite"></div>
        <div class="nsk-ans"></div>
        <div class="nsk-foot"><button type="button" class="nm-btn-ghost" data-later>${nmEsc(t('nsk_later'))}</button></div>`, 'nsk-sheet', () => { if (!talk.finished) nskLater(); });
    const chat = ov.querySelector('.nsk-chat'), ans = ov.querySelector('.nsk-ans'), foot = ov.querySelector('.nsk-foot');
    const sheet = ov.querySelector('.nm-sheet');
    let n = 0;
    const scroll = () => { requestAnimationFrame(() => { sheet.scrollTop = sheet.scrollHeight; }); };
    const add = (cls, html) => { chat.insertAdjacentHTML('beforeend', `<div class="${cls}" style="--d:${(n++ % 4) * 0.12}s">${html}</div>`); scroll(); };
    talk.sky = arr => (arr || []).filter(Boolean).forEach(x => add('nai-sky-a nsk-a', nmEsc(x)));
    talk.me = text => { n = 0; add('nai-sky-q nsk-q', nmEsc(text)); };
    talk.close = () => ov.remove();
    foot.querySelector('[data-later]').addEventListener('click', () => { nskLater(); ov.remove(); });
    let i = -1;
    const next = () => {
        i++;
        while (i < steps.length && steps[i].when && !steps[i].when()) i++;
        if (i >= steps.length) { done(); return; }
        const s = steps[i];
        n = 0;
        talk.sky(s.say ? s.say() : []);
        const card = s.card ? s.card() : '';
        if (card) add('nsk-card', card);
        ans.innerHTML = '';
        if (s.type === 'none') { next(); return; }
        if (s.type === 'one') {
            ans.innerHTML = `<div class="nsk-picks" role="group">${s.opts().map(([v, label]) => `<button type="button" class="nm-review-pick nsk-pick" data-v="${nmEsc(v)}">${nmEsc(label)}</button>`).join('')}</div>`;
            ans.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => {
                const v = b.dataset.v;
                talk.ans[s.id] = v;
                talk.me(b.textContent);
                ans.innerHTML = '';
                talk.sky(s.reply ? s.reply(v) : []);
                next();
            }));
        } else if (s.type === 'many') {
            const picked = new Set();
            ans.innerHTML = `<div class="nsk-picks is-many" role="group">${s.opts().map(([v, label, o]) => `<button type="button" class="nm-review-pick nsk-pick" aria-pressed="false" data-v="${nmEsc(v)}"${o && o.excl ? ' data-excl="1"' : ''}>${nmEsc(label)}</button>`).join('')}</div>
                ${s.other ? `<div class="nsk-other" hidden>${naiBoxHtml('nsk-other-input', 'nsk_iss_ph', '', 2)}</div>` : ''}
                <button type="button" class="nm-btn-primary nsk-go" disabled>${nmEsc(t('nsk_next'))}</button>`;
            const go = ans.querySelector('.nsk-go'), other = ans.querySelector('.nsk-other');
            ans.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => {
                const v = b.dataset.v;
                if (picked.has(v)) picked.delete(v);
                else {
                    // "none" stands alone
                    if (b.dataset.excl) picked.clear(); else ans.querySelectorAll('[data-excl]').forEach(x => picked.delete(x.dataset.v));
                    picked.add(v);
                }
                ans.querySelectorAll('[data-v]').forEach(x => { const on = picked.has(x.dataset.v); x.classList.toggle('selected', on); x.setAttribute('aria-pressed', String(on)); });
                if (other) { other.hidden = !picked.has(s.other); if (!other.hidden) scroll(); }
                go.disabled = !picked.size;
            }));
            go.addEventListener('click', () => {
                const v = [...picked];
                talk.ans[s.id] = v;
                const words = other && !other.hidden ? String(ans.querySelector('#nsk-other-input').value || '').trim().slice(0, 200) : '';
                if (words) talk.ans[s.id + '_text'] = words;
                talk.me([...ans.querySelectorAll('[data-v].selected')].filter(x => x.dataset.v !== s.other || !words).map(x => x.textContent).concat(words ? [words] : []).join(' · '));
                ans.innerHTML = '';
                talk.sky(s.reply ? s.reply(v) : []);
                next();
            });
        } else if (s.type === 'btns') {
            const opts = s.opts();
            if (!opts.length) { next(); return; }
            ans.innerHTML = `<div class="nsk-btns">${opts.map(([v, label, o]) => `<button type="button" class="${o && o.primary ? 'nm-btn-primary' : 'nm-btn-ghost'}" data-v="${nmEsc(v)}">${nmEsc(label)}</button>`).join('')}</div>`;
            ans.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => {
                const v = b.dataset.v;
                talk.ans[s.id] = v;
                talk.me(b.textContent);
                ans.innerHTML = '';
                if ((s.act ? s.act(v) : 'next') === 'stop') return;
                talk.sky(s.reply ? s.reply(v) : []);
                next();
            }));
        } else if (s.type === 'text') {
            ans.innerHTML = `${naiBoxHtml('nsk-text-input', s.ph, '', 3)}
                <div class="nsk-btns"><button type="button" class="nm-btn-primary" data-save>${nmEsc(t(s.save))}</button><button type="button" class="nm-btn-ghost" data-skip>${nmEsc(t(s.skip))}</button></div>`;
            const box = ans.querySelector('#nsk-text-input');
            ans.querySelector('[data-save]').addEventListener('click', () => {
                const v = String(box.value || '').trim().slice(0, 600);
                if (v.length < 2) { box.focus(); return; }
                talk.ans[s.id] = v;
                talk.me(v.length > 90 ? v.slice(0, 88) + '…' : v);
                ans.innerHTML = '';
                talk.sky(s.reply ? s.reply(v) : []);
                next();
            });
            ans.querySelector('[data-skip]').addEventListener('click', () => { ans.innerHTML = ''; next(); });
        } else if (s.type === 'ai') {
            ans.innerHTML = `<button type="button" class="nm-btn-primary nai-help-btn nsk-ai-btn">${typeof SPARK_ICON !== 'undefined' ? SPARK_ICON : ''} ${nmEsc(t('nsk_ai_btn'))}</button>
                <button type="button" class="nm-btn-ghost" data-skip>${nmEsc(t('nsk_ch_skip'))}</button>`;
            const btn = ans.querySelector('.nsk-ai-btn');
            ans.querySelector('[data-skip]').addEventListener('click', () => { ans.innerHTML = ''; next(); });
            btn.addEventListener('click', async () => {
                if (btn.disabled) return;
                btn.disabled = true;
                btn.textContent = t('nm_swap_ai_busy');
                const facts = nskAiFacts(talk);
                const r = await naiCall('skymonth', { text: '', ctx: { facts }, ckey: `talk${due.k}|${nskBase()}|${naiSig(facts)}` });
                if (!ov.isConnected) return;
                ans.innerHTML = '';
                if (r && Array.isArray(r.lines) && r.lines.length) add('nsk-card nsk-ai', naiLinesHtml(r.lines.slice(0, 4)));
                next();
            });
        }
        scroll();
    };
    const done = () => {
        nskFinish(talk);
        if (due.k === 6 && typeof spawnGentleConfettiBurst === 'function') setTimeout(() => spawnGentleConfettiBurst(sheet, 36), 200);
        foot.innerHTML = `<button type="button" class="nm-btn-primary" data-close>${nmEsc(t('nsk_close'))}</button>`;
        scroll();
    };
    next();
    return ov;
}
// "later": the bubble waits until tomorrow
function nskLater() {
    const st = nskState();
    st.later = getLocalDateString();
    nskSave(st);
    document.querySelectorAll('.nai-sky-bub[data-kind="talk"]').forEach(b => b.remove());
}
