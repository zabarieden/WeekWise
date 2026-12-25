// 🏃 NOT10 Nourish+ - training and what to eat before it (her ask 2026-12-25: "אם מישהי מתאמנת תשאל איזה אימון ותמליץ מה
// וכמה זמן לפני והיא תבחר - גם בהתחלה של הנוריש תוסיף עוד שאלון").
// One step in the questionnaire ('train' in nmQuizSteps, right before the meal times, also in "build the menu"):
// which training (several, or "not now"), when usually, and what to eat before it - three choices, one marked recommended
// by the kind and the time (a hard workout in the morning → a small light snack; later in the day → a regular meal two to
// three hours before; only light training → nothing special). The choice is written above the menu (nmtMenuNoteHtml,
// in nmlMenuNotesHtml). After strength training - a meal with protein in the two hours after; a protein drink fits before or after.
// Saved per user and synced to the account (SYNC_LS_KEYS 'weekwise_nm_train_{u}'): { k: ['walk', ...] | ['none'], w, p }

const NMT_KINDS = ['walk', 'run', 'strength', 'yoga', 'hiit', 'none'];
const NMT_HARD = ['run', 'strength', 'hiit'];
const NMT_WHEN = ['morning', 'noon', 'evening', 'varies'];
const NMT_PRE = ['meal', 'snack', 'none'];

function nmtKey() { return `weekwise_nm_train_${typeof currentUserId !== 'undefined' && currentUserId ? currentUserId : 'x'}`; }
function nmtState() {
    try {
        const v = JSON.parse(localStorage.getItem(nmtKey()) || 'null');
        if (!v || typeof v !== 'object') return { k: [] };
        return { k: Array.isArray(v.k) ? v.k.filter(x => NMT_KINDS.includes(x)) : [], w: NMT_WHEN.includes(v.w) ? v.w : null, p: NMT_PRE.includes(v.p) ? v.p : null };
    } catch { return { k: [] }; }
}
function nmtSave(v) { try { localStorage.setItem(nmtKey(), JSON.stringify(v)); } catch { /* private mode */ } }
function nmtActive(v) { return (v || nmtState()).k.some(k => k !== 'none'); }
function nmtRecommend(v) {
    if (!v.k.some(k => NMT_HARD.includes(k))) return 'none';
    return v.w === 'morning' ? 'snack' : 'meal';
}
function nmtRerender() { if (typeof nmQuiz !== 'undefined' && nmQuiz) nmRenderQuiz(nmRoot()); }
function nmtToggleKind(k) {
    if (!NMT_KINDS.includes(k)) return;
    const v = nmtState();
    if (k === 'none') v.k = v.k.includes('none') ? [] : ['none'];
    else v.k = v.k.includes(k) ? v.k.filter(x => x !== k) : v.k.filter(x => x !== 'none').concat(k);
    // what to eat before follows the kind: a choice that no longer fits goes back to the recommended one on the next tap
    if (!nmtActive(v)) { v.w = null; v.p = null; }
    nmtSave(v);
    nmtRerender();
}
function nmtSetWhen(w) {
    if (!NMT_WHEN.includes(w)) return;
    const v = nmtState();
    v.w = w;
    nmtSave(v);
    nmtRerender();
}
function nmtSetPre(p) {
    if (!NMT_PRE.includes(p)) return;
    const v = nmtState();
    v.p = p;
    nmtSave(v);
    nmtRerender();
}
function nmtCanContinue() {
    const v = nmtState();
    return v.k.length > 0 && (!nmtActive(v) || (!!v.w && !!v.p));
}

function nmtStepHtml() {
    const v = nmtState();
    const on = nmtActive(v);
    const kinds = NMT_KINDS.map(k => {
        const sel = v.k.includes(k);
        return `<button type="button" class="nm-pick${sel ? ' on' : ''}" aria-pressed="${sel}" data-train="${k}" onclick="nmtToggleKind('${k}')">${nmEsc(t('nm_train_k_' + k))}</button>`;
    }).join('');
    let more = '';
    if (on) {
        const when = NMT_WHEN.map(w => `<button type="button" role="radio" class="nm-pick${v.w === w ? ' on' : ''}" aria-checked="${v.w === w}" data-train-w="${w}" onclick="nmtSetWhen('${w}')">${nmEsc(t('nm_train_w_' + w))}</button>`).join('');
        more += `<div class="nm-sheet-label nmt-label">${nmEsc(t('nm_train_when'))}</div>
            <div class="nm-chip-row nml-chips nmt-when" role="radiogroup" aria-label="${nmEsc(t('nm_train_when'))}">${when}</div>`;
        if (v.w) {
            const rec = nmtRecommend(v);
            const pre = NMT_PRE.map(p => `<button type="button" role="radio" class="nm-option nmt-pre${v.p === p ? ' selected' : ''}" aria-checked="${v.p === p}" data-train-p="${p}" onclick="nmtSetPre('${p}')">
                    <span class="nm-option-top"><span class="nm-option-name">${nmEsc(t('nm_train_p_' + p))}</span>${p === rec ? `<span class="nmt-rec">${nmEsc(t('nm_train_rec'))}</span>` : ''}</span>
                    <span class="nm-option-text">${nmEsc(t('nm_train_p_' + p + '_d'))}</span></button>`).join('');
            more += `<div class="nm-sheet-label nmt-label">${nmEsc(t('nm_train_pre'))}</div>
                <div class="nmt-pres" role="radiogroup" aria-label="${nmEsc(t('nm_train_pre'))}">${pre}</div>`;
            if (v.k.some(k => k === 'strength' || k === 'hiit')) more += `<p class="nm-fine nmt-after">${nmEsc(t('nm_train_after'))}</p>`;
        }
    }
    return `<h3 class="nm-step-title">🏃 ${nmEsc(t('nm_q_train_title'))}</h3>
        <div class="nm-chip-row nml-chips nmt-kinds" role="group" aria-label="${nmEsc(t('nm_q_train_title'))}">${kinds}</div>
        ${more}`;
}

// the line above the menu (nmlMenuNotesHtml): what was chosen to eat before training
function nmtMenuNoteText() {
    const v = nmtState();
    if (!nmtActive(v) || !v.p) return '';
    return t('nm_train_note').replace('{what}', `${t('nm_train_p_' + v.p)} (${t('nm_train_p_' + v.p + '_d')})`);
}
