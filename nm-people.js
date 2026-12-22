// 💜 NOT10 Nourish+ - the people around (her ask 2026-12-22: "ask in the questionnaire whether people around make good eating
// harder (not necessarily on purpose) - something gentle - or not"; her pick: gentle tips now and then).
// One question in the full questionnaire, after the free day ('people' in nmQuizSteps). "Yes, sometimes" → about once a week
// Sky's bubble in the hall opens one small tip (being offered food, family meals, events...), each time the next one.
// No pressure: "no more of these tips" inside the tip turns them off, and the questionnaire can turn them back on.
// Saved per user and synced to the account (SYNC_LS_KEYS 'weekwise_nm_people_{u}'): { a: 'yes' | 'no', at, last, n }

const NMPE_TIPS = ['offer', 'family', 'event', 'comment', 'home', 'tell', 'bring', 'love'];
// two small figures and a heart (drawn - no emoji in Sky's bubbles)
const NMPE_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="10.5" cy="10" r="4" fill="#f7c9a8" stroke="#a0603a" stroke-width="1.3"/><path d="M3.5 26c0-5 3.2-8.5 7-8.5s7 3.5 7 8.5z" fill="#b9a4ec" stroke="#6b4fb8" stroke-width="1.3"/><circle cx="21.5" cy="11.5" r="3.6" fill="#f2d2b0" stroke="#a0603a" stroke-width="1.3"/><path d="M15.5 26c0-4.4 2.7-7.4 6-7.4s6 3 6 7.4z" fill="#f4b6cf" stroke="#c0337f" stroke-width="1.3"/><path d="M16 7.6s-2.6-1.6-2.6-3.4a1.4 1.4 0 0 1 2.6-.6 1.4 1.4 0 0 1 2.6.6c0 1.8-2.6 3.4-2.6 3.4z" fill="#e2558f"/></svg>';
// the first tip a couple of days after the answer, then once a week
const NMPE_FIRST_DAYS = 2;
const NMPE_EVERY_DAYS = 7;

function nmpeKey() { return `weekwise_nm_people_${typeof currentUserId !== 'undefined' && currentUserId ? currentUserId : 'x'}`; }
function nmpeState() {
    try { const v = JSON.parse(localStorage.getItem(nmpeKey()) || 'null'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}
function nmpeSave(v) { try { localStorage.setItem(nmpeKey(), JSON.stringify(v)); } catch { /* private mode */ } }
function nmpeOn() { return nmpeState().a === 'yes'; }

// ---------- the question ----------
function nmpeAnswer(a) {
    if (a !== 'yes' && a !== 'no') return;
    const v = nmpeState();
    if (v.a !== a) { v.a = a; v.at = getLocalDateString(); }
    nmpeSave(v);
    if (typeof nmQuiz !== 'undefined' && nmQuiz) nmRenderQuiz(nmRoot());
}
function nmpeStepHtml() {
    const a = nmpeState().a;
    const opt = (v, key) => `<button type="button" role="radio" class="nm-option${a === v ? ' selected' : ''}" aria-checked="${a === v}" data-people="${v}" onclick="nmpeAnswer('${v}')"><span class="nm-option-name">${nmEsc(t(key))}</span></button>`;
    return `<h3 class="nm-step-title">${nmEsc(t('nm_q_people_title'))}</h3>
        <div class="nm-free-day-ans nmpe-ans" role="radiogroup" aria-label="${nmEsc(t('nm_q_people_title'))}">${opt('yes', 'nm_people_yes')}${opt('no', 'nm_people_no')}</div>
        ${a === 'yes' ? `<p class="nm-fine nmpe-line">${nmEsc(t('nm_people_yes_line'))}</p>` : ''}`;
}

// ---------- Sky's bubble in the hall (nm-ai.js naiSkyBubbleKind) ----------
function nmpeDue() {
    if (typeof nmProfile === 'undefined' || !nmProfile) return false;
    const v = nmpeState();
    if (v.a !== 'yes') return false;
    const today = getLocalDateString();
    if (v.last) return nmDaysBetween(v.last, today) >= NMPE_EVERY_DAYS;
    return nmDaysBetween(v.at || today, today) >= NMPE_FIRST_DAYS;
}
function nmpeOpen() {
    const v = nmpeState();
    const n = Math.max(0, Number(v.n) || 0);
    const k = NMPE_TIPS[n % NMPE_TIPS.length];
    v.n = n + 1;
    v.last = getLocalDateString();
    nmpeSave(v);
    const av = typeof naiSkyAvatar === 'function' ? naiSkyAvatar() : '';
    const ov = nmOpenSheet(`
        <h4 class="nmpe-h">${av || `<span class="nmpe-ic">${NMPE_SVG}</span>`}<span>${nmEsc(t('nm_people_title'))}</span></h4>
        <div class="nai-sky-say nmpe-tip" data-tip="${k}">
            <p class="nmpe-tip-t">${nmEsc(t('nm_pt_' + k + '_t'))}</p>
            <p class="nai-answer">${nmEsc(t('nm_pt_' + k))}</p>
        </div>
        <div class="nm-celebrate-actions">
            <button type="button" class="nm-btn-primary" data-close>${nmEsc(t('close_btn'))}</button>
            <button type="button" class="nm-btn-ghost nmpe-off" data-off>${nmEsc(t('nm_people_off'))}</button>
        </div>`, 'nmpe-sheet');
    const off = ov.querySelector('[data-off]');
    if (off) off.addEventListener('click', () => {
        const s = nmpeState();
        s.a = 'no';
        s.at = getLocalDateString();
        nmpeSave(s);
        ov.remove();
    });
}
