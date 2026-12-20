// 🌿 NOT10 Nourish+ - "Health & food" (her asks 2026-12-20: "options for gluten-free, lactose, keto (→ lower carb),
// pregnancy, PCOS... a gentle place for questions and answers... maybe consult a doctor", "not only ovaries - anything that
// can confuse the nutrition", "search everything"). Her decisions: inside Nourish+; what is marked is saved ON THIS DEVICE
// ONLY (never sent to the server - so NOT in SYNC_LS_KEYS); "lower carb" instead of full keto; a doctor line everywhere;
// pregnancy and breastfeeding = no weight-loss menu (no 1,300 / 1,500 - a balanced 2,000 or a number set with a doctor);
// questions to take to the doctor saved as a PDF; this week's menu + shopping list as a PDF. NO AI menu.
// The information is general (checked 2026-12-20 against public health sources) and never replaces medical advice.

// ---------- what is saved (this device only, per user) ----------
function nmcKey() { return `weekwise_nm_care_${typeof currentUserId !== 'undefined' && currentUserId ? currentUserId : 'x'}`; }
function nmcState() {
    let st = null;
    try { st = JSON.parse(localStorage.getItem(nmcKey()) || 'null'); } catch { st = null; }
    st = st && typeof st === 'object' ? st : {};
    const arr = v => (Array.isArray(v) ? v.filter(x => typeof x === 'string') : []);
    return { c: arr(st.c), d: arr(st.d), q: arr(st.q), own: arr(st.own).map(x => x.slice(0, 200)) };
}
function nmcSave(st) { try { localStorage.setItem(nmcKey(), JSON.stringify(st)); } catch { /* private mode - nothing to keep */ } }

// ---------- menu adjustments ----------
// order = the order the swaps run (lower carb first, then steady sugar, vegetarian, and gluten-free / lactose-free last,
// so a celiac-safe or lactose-free version always wins)
const NMC_DIETS = [['gf', '🍞'], ['lf', '🥛'], ['lowgi', '🍎'], ['lowcarb', '🥗'], ['veg', '🥦']];
const NMC_ORDER = ['lowcarb', 'lowgi', 'veg', 'gf', 'lf'];
// ingredient → [[new ingredient, quantity × factor, unit (default: the same)]]. Calories stay close (the cauliflower rice /
// zucchini noodles get olive oil so the day still adds up); the menu text stays, a line under it says what to swap
const NMC_SWAPS = {
    lowcarb: {
        bread: [['lc_bread', 1]], spelt_bread: [['lc_bread', 1]], spelt_pita: [['lc_pita', 1]], tortilla: [['lc_tortilla', 1]],
        rice_quinoa: [['cauli_rice', 3.3], ['olive_oil', 0.067, 'tsp']], rice_couscous_sweet_potato: [['cauli_rice', 3.3], ['olive_oil', 0.067, 'tsp']],
        pasta: [['zucchini_noodles', 4], ['olive_oil', 0.075, 'tsp']], potato: [['cauli_rice', 150, 'g'], ['olive_oil', 2.5, 'tsp']],
        granola: [['nuts_seeds', 0.75]],
        // what can come from "what do you like" (nm-likes.js)
        rice: [['cauli_rice', 3.3], ['olive_oil', 0.067, 'tsp']], quinoa: [['cauli_rice', 3.3], ['olive_oil', 0.067, 'tsp']],
        couscous: [['cauli_rice', 3.3], ['olive_oil', 0.067, 'tsp']], mash: [['cauli_rice', 0.9], ['olive_oil', 0.019, 'tsp']],
        sweet_potato: [['cauli_rice', 150, 'g'], ['olive_oil', 1.6, 'tsp']],
    },
    lowgi: {
        bread: [['whole_bread', 1]], rice_quinoa: [['brown_rice_quinoa', 1]], rice_couscous_sweet_potato: [['brown_rice_quinoa', 1]],
        cereal: [['nosugar_cereal', 1]], jam: [['nosugar_jam', 1]], rice_cakes: [['whole_crispbread', 1]], potato: [['sweet_potato', 1]],
        rice: [['brown_rice_quinoa', 1]], couscous: [['brown_rice_quinoa', 1]], mash: [['sweet_potato', 0.01, 'pcs']],
    },
    veg: {
        chicken: [['tofu', 1]], tuna_or_chicken: [['tofu', 1]], salmon: [['tofu', 1]], fish: [['tofu', 1]],
        tuna_can: [['chickpeas', 100, 'g']], tuna_cheese_muffin: [['cheese_muffin', 1]],
        lean_beef: [['tofu', 1]], white_fish: [['tofu', 1]],
    },
    gf: {
        bread: [['gf_bread', 1]], whole_bread: [['gf_bread', 1]], lc_bread: [['gf_bread', 1]], spelt_bread: [['gf_bread', 1]],
        spelt_pita: [['gf_pita', 1]], lc_pita: [['gf_pita', 1]], tortilla: [['gf_tortilla', 1]], lc_tortilla: [['gf_tortilla', 1]],
        granola: [['gf_granola', 1]], oats: [['gf_oats', 1]], cereal: [['gf_cereal', 1]], nosugar_cereal: [['gf_cereal', 1]],
        pasta: [['gf_pasta', 1]], cookie: [['gf_cookie', 1]], protein_bar: [['gf_protein_bar', 1]],
        rice_couscous_sweet_potato: [['rice_quinoa', 1]], tuna_cheese_muffin: [['gf_muffin', 1]], cheese_muffin: [['gf_muffin', 1]],
        couscous: [['rice', 1]],
    },
    lf: { milk: [['lf_milk', 1]], protein_yogurt: [['lf_yogurt', 1]], protein_pudding: [['lf_pudding', 1]], soft_cheese: [['lf_soft_cheese', 1]] },
};
// the new ingredients in the shopping list groups
[['grains', ['gf_bread', 'gf_pita', 'gf_tortilla', 'gf_granola', 'gf_oats', 'gf_cereal', 'gf_pasta', 'whole_bread', 'brown_rice_quinoa', 'nosugar_cereal', 'whole_crispbread', 'lc_bread', 'lc_pita', 'lc_tortilla', 'rice', 'quinoa', 'couscous']],
    ['dairy', ['lf_milk', 'lf_yogurt', 'lf_pudding', 'lf_soft_cheese']],
    ['produce', ['sweet_potato', 'cauli_rice', 'zucchini_noodles', 'mash']],
    ['protein', ['chickpeas', 'cheese_muffin', 'gf_muffin', 'lean_beef', 'white_fish']],
    ['pantry', ['nosugar_jam', 'nuts_seeds']],
    ['other', ['gf_cookie', 'gf_protein_bar']]].forEach(([g, list]) => {
    if (typeof NEW_ME_SHOP_GROUPS !== 'undefined' && NEW_ME_SHOP_GROUPS[g]) list.forEach(x => { if (!NEW_ME_SHOP_GROUPS[g].includes(x)) NEW_ME_SHOP_GROUPS[g].push(x); });
});
function nmcDietOn(id) { return nmcState().d.includes(id); }
function nmcDietName(id) { return t('nmc_diet_' + id); }
function nmcDietIcon(id) { const d = NMC_DIETS.find(x => x[0] === id); return d ? d[1] : ''; }
// one ingredient through all the swaps that are on; by = the last adjustment that changed it (its icon goes next to the note).
// First what is liked (nm-likes.js, same calories - seed = the option key, so two likes spread between meals), then the
// diets, so a gluten-free / lactose-free / vegetarian version always wins
function nmcSwapOne(ing, qty, unit, diets, seed) {
    let items = [[ing, qty, unit]], by = null, liked = false;
    const like = typeof nmlSwap === 'function' ? nmlSwap(ing, qty, unit, seed) : null;
    if (like) { items = [like]; by = 'like'; liked = true; }
    NMC_ORDER.forEach(f => {
        if (!diets.includes(f)) return;
        const map = NMC_SWAPS[f];
        items = items.flatMap(([i, q, u]) => {
            const s = map[i];
            if (!s) return [[i, q, u]];
            by = f;
            return s.map(([ni, fac, nu]) => [ni, q * fac, nu || u]);
        });
    });
    return { items, by, liked };
}
// the ingredients of one menu option after the swaps (shopping list + weekly PDF); key = the option key
function nmcIngs(list, key) {
    const diets = nmcState().d;
    const likes = typeof nmlActive === 'function' && nmlActive();
    if ((!diets.length && !likes) || !Array.isArray(list)) return list || [];
    return list.flatMap(([ing, qty, unit]) => nmcSwapOne(ing, qty, unit, diets, key).items);
}

// ---------- pregnancy and breastfeeding ----------
const NMC_PREG_KCAL = 2000;
function nmcPreg() { const c = nmcState().c; return c.includes('preg') || c.includes('bf'); }
function nmcIsPregGoal(n) { return nmcPreg() && Number(n) === NMC_PREG_KCAL; }
// small notes next to the meals (eggs / meat / fish well cooked, pasteurized cheese, tuna and caffeine limits)
const NMC_PREG_NOTES = {
    eggs: 'eggs', tuna_or_chicken: 'tuna', tuna_can: 'tuna', tuna_cheese_muffin: 'tuna', salmon: 'fish', fish: 'fish',
    soft_cheese: 'cheese', lf_soft_cheese: 'cheese', yellow_cheese: 'cheese', cheese28: 'cheese', cheese_muffin: 'cheese',
    chicken: 'meat', lean_beef_tofu: 'meat', coffee: 'coffee', lean_beef: 'meat', white_fish: 'fish',
};
// the plan cards: instead of 1,300 / 1,500 - a balanced menu (her pick 2026-12-20: no weight loss in pregnancy)
function nmcPregCardHtml(on, action) {
    return `<button type="button" class="nm-plan-card nmc-preg-card${on ? ' selected' : ''}" aria-pressed="${!!on}" onclick="${action}">
        <span class="nm-plan-num">${nmFmt(NMC_PREG_KCAL)}</span>
        <span class="nm-plan-unit">${nmEsc(t('calories_unit'))}</span>
        <span class="nm-plan-desc"><b>${nmEsc(t('nmc_preg_card'))}</b>${nmEsc(t('nmc_preg_desc'))}</span>
    </button>`;
}
function nmcPregChipHtml(where) {
    const on = nmcPreg();
    return `<button type="button" class="nm-pick nmc-preg-chip${on ? ' on' : ''}" aria-pressed="${on}" onclick="nmcTogglePreg('${where}')">💗 ${nmEsc(t('nmc_preg_toggle'))}</button>`;
}
function nmcPregNoteHtml() {
    return `<div class="nm-custom-note nm-plan-care">
            <span class="nm-custom-note-ic" aria-hidden="true">🌿</span>
            <div><b>${nmEsc(t('nm_custom_note_title'))}</b><p>${nmEsc(t('nmc_preg_note').replace('{other}', t('nm_custom_card')))}</p></div>
        </div>`;
}
// on 1,300 / 1,500 while pregnancy or breastfeeding is marked - a gentle line and one button
function nmcPregSwitchHtml() {
    if (!nmcPreg() || typeof nmProfile === 'undefined' || !nmProfile || nmIsCustomGoal()) return '';
    return `<div class="nmc-preg-switch" role="note"><p>💗 ${nmEsc(t('nmc_preg_switch'))}</p>
        <button type="button" class="nm-btn-primary" onclick="nmcSwitchToBalanced(this)">${nmEsc(t('nmc_preg_switch_btn'))}</button></div>`;
}
async function nmcSwitchToBalanced(btn) {
    if (btn) btn.disabled = true;
    const saved = await nmChangePlan(nmBasePlan(NMC_PREG_KCAL), NMC_PREG_KCAL);
    if (saved) document.querySelectorAll('.nm-sheet-overlay').forEach(o => { if (o.querySelector('.nmc-cond-sheet')) o.remove(); });
    if (btn && btn.isConnected) btn.disabled = false;
    if (saved) nmStartMenuQuiz(nmView === 'care' ? 'care' : 'settings', true);
}
function nmQuizSetPreg() { if (!nmQuiz) return; Object.assign(nmQuiz, { custom: true, kcal: NMC_PREG_KCAL, plan: nmBasePlan(NMC_PREG_KCAL), fitAt: null }); nmRenderQuiz(nmRoot()); }
async function nmSettingsSetPreg() { if (nmIsCustomGoal() && Number(nmProfile.kcal_goal) === NMC_PREG_KCAL) return; await nmcSwitchToBalanced(null); }
function nmcTogglePreg(where) {
    const st = nmcState();
    const on = nmcPreg();
    st.c = on ? st.c.filter(x => x !== 'preg' && x !== 'bf') : st.c.concat('preg');
    nmcSave(st);
    if (where === 'quiz' && typeof nmQuiz !== 'undefined' && nmQuiz) {
        if (!on) Object.assign(nmQuiz, { custom: true, kcal: NMC_PREG_KCAL, plan: nmBasePlan(NMC_PREG_KCAL), fitAt: null });
        else if (nmQuiz.custom && Number(nmQuiz.kcal) === NMC_PREG_KCAL) Object.assign(nmQuiz, { custom: false, plan: 1300, fitAt: null });
        nmRenderQuiz(nmRoot());
        return;
    }
    nmRenderView(nmRoot());
}

// ---------- the line under a meal: what to swap, and the pregnancy notes ----------
function nmcIngName(ing) { return t('nm_ing_' + ing).replace(/\s*[(（][^)）]*[)）]\s*$/, ''); }
// The replaced item sits mid-sentence, so it starts with a small letter (German nouns stay capitalized)
function nmcLc(s) {
    const lang = typeof currentLang !== 'undefined' ? currentLang : 'en';
    return lang !== 'de' && /^\p{Lu}(?!\p{Lu})/u.test(s) ? s.charAt(0).toLocaleLowerCase(lang) + s.slice(1) : s;
}
// the swaps of one option: [{ txt: "{new} instead of {old}", icon }] + its ingredients after them. qty = with amounts for what
// comes from the likes ("mash (160 g)"); without them - for the ✍️ text, so the AI fits the amounts itself
function nmcSwapList(key, qty) {
    const st = nmcState();
    const ings = typeof NEW_ME_INGREDIENTS !== 'undefined' && NEW_ME_INGREDIENTS[key];
    const lines = [], seen = new Set(), after = [];
    if (!ings || !ings.length) return { lines, after };
    ings.forEach(([ing, q0, unit]) => {
        const r = nmcSwapOne(ing, q0, unit, st.d, key);
        after.push(...r.items);
        if (!r.by) return;
        const names = qty && r.liked && typeof nmFmtQty === 'function'
            ? r.items.map(x => `${nmcIngName(x[0])} (${nmFmtQty(x[1], x[2])})`)
            : [...new Set(r.items.map(x => nmcIngName(x[0])))];
        const txt = t('nmc_instead').replace('{new}', names.join(' + ')).replace('{old}', nmcLc(nmcIngName(ing)));
        if (seen.has(txt)) return;
        seen.add(txt);
        lines.push({ txt, icon: r.by === 'like' ? '💜' : nmcDietIcon(r.by) });
    });
    return { lines, after };
}
function nmcNoteHtml(key) {
    const st = nmcState();
    const preg = st.c.includes('preg') || st.c.includes('bf');
    const likes = typeof nmlActive === 'function' && nmlActive();
    if (!st.d.length && !preg && !likes) return '';
    const list = nmcSwapList(key, true);
    if (!list.after.length) return '';
    const after = list.after;
    const lines = list.lines.map(x => `<span class="nmc-note-line${x.icon === '💜' ? ' is-like' : ''}"><span class="nmc-note-ic" aria-hidden="true">${x.icon}</span><span>${nmEsc(x.txt)}</span></span>`);
    if (preg) {
        const notes = [...new Set(after.map(([i]) => NMC_PREG_NOTES[i]).filter(Boolean))];
        if (notes.length) lines.push(`<span class="nmc-note-line is-preg"><span class="nmc-note-ic" aria-hidden="true">💗</span><span>${nmEsc(notes.map(k => t('nmc_pn_' + k)).join(' · '))}</span></span>`);
    }
    return lines.length ? `<span class="nmc-note">${lines.join('')}</span>` : '';
}

// ---------- the chips (in the corner and in the menu step of the quiz) ----------
function nmcDietChipsHtml(where) {
    const st = nmcState();
    return `<div class="nmc-diets${where === 'quiz' ? ' is-quiz' : ''}">
        <div class="nm-sheet-label">🍽️ ${nmEsc(t('nmc_diet_title'))}</div>
        <div class="nm-chip-row" role="group" aria-label="${nmEsc(t('nmc_diet_title'))}">${NMC_DIETS.map(([id, icon]) => {
            const on = st.d.includes(id);
            return `<button type="button" class="nm-pick${on ? ' on' : ''}" aria-pressed="${on}" data-diet="${id}" onclick="nmcToggleDiet('${id}', '${where}')">${icon} ${nmEsc(nmcDietName(id))}</button>`;
        }).join('')}</div>
    </div>`;
}
function nmcToggleDiet(id, where, force) {
    if (!NMC_SWAPS[id]) return;
    const st = nmcState();
    const on = st.d.includes(id);
    const next = force === undefined ? !on : !!force;
    if (next === on) return;
    st.d = next ? st.d.concat(id) : st.d.filter(x => x !== id);
    nmcSave(st);
    if (where === 'quiz' && typeof nmQuiz !== 'undefined' && nmQuiz) { nmRenderQuiz(nmRoot()); return; }
    if (where !== 'sheet') nmRenderView(nmRoot());
}

// ---------- what can affect how you eat ----------
// icons = emoji that already have a drawing in nm-icons.js. diet = the menu adjustment it suggests; preg = the plan changes
const NMC_CONDS = [
    { id: 'diab', icon: '⚖️', diet: 'lowgi' },
    { id: 'pcos', icon: '🌼', diet: 'lowgi' },
    { id: 'thyroid', icon: '🦋' },
    { id: 'celiac', icon: '🍞', diet: 'gf' },
    { id: 'lactose', icon: '🥛', diet: 'lf' },
    { id: 'ibs', icon: '🫧' },
    { id: 'preg', icon: '💗', preg: true },
    { id: 'bf', icon: '🫶', preg: true },
    { id: 'heart', icon: '💜' },
    { id: 'kidney', icon: '💧' },
    { id: 'meds', icon: '⚕️' },
    { id: 'allergy', icon: '✋' },
    { id: 'food', icon: '💛' },
];
function nmcCondText(id, part) { return t(`nmc_c_${id}${part ? '_' + part : ''}`).replace('{swap}', t('nm_swap')); }
function nmcQText(qid) {
    const m = /^(\w+)_(q[12])$/.exec(qid);
    if (m && NMC_CONDS.some(c => c.id === m[1])) return nmcCondText(m[1], m[2]);
    return null;
}
// all the questions on the list: the ones added from a topic, then her own
function nmcQuestions() {
    const st = nmcState();
    return st.q.map(id => ({ id, text: nmcQText(id) })).filter(x => x.text).concat(st.own.map((text, i) => ({ id: 'own_' + i, text, own: true })));
}
function nmcToggleQ(qid) {
    const st = nmcState();
    st.q = st.q.includes(qid) ? st.q.filter(x => x !== qid) : st.q.concat(qid);
    nmcSave(st);
}
function nmcRemoveQ(id) {
    const st = nmcState();
    if (/^own_\d+$/.test(id)) st.own.splice(Number(id.slice(4)), 1);
    else st.q = st.q.filter(x => x !== id);
    nmcSave(st);
    nmcRefresh();
}
function nmcAddOwn(input) {
    const v = String(input.value || '').trim().slice(0, 200);
    if (v.length < 2) { input.focus(); return; }
    const st = nmcState();
    if (!st.own.includes(v)) st.own.push(v);
    nmcSave(st);
    input.value = '';
    nmcRefresh(true);
}
function nmcRefresh(focusOwn) {
    if (typeof nmView === 'undefined' || nmView !== 'care') return;
    const body = document.getElementById('nm-view-body');
    if (!body) return;
    const sc = typeof nmScroller === 'function' ? nmScroller() : null;
    const top = sc ? sc.scrollTop : 0;
    nmRenderCare(body);
    if (sc) sc.scrollTop = top;
    if (focusOwn) { const i = body.querySelector('.nmc-own input'); if (i) i.focus(); }
}

function nmcDoctorHtml() {
    return `<div class="nm-custom-note nmc-doctor">
            <span class="nm-custom-note-ic" aria-hidden="true">🌿</span>
            <div><b>${nmEsc(t('nm_custom_note_title'))}</b><p>${nmEsc(t('nmc_doctor'))}</p></div>
        </div>`;
}

// ---------- the view (tile 🌿 in the hall) ----------
function nmRenderCare(body) {
    const st = nmcState();
    const qs = nmcQuestions();
    body.innerHTML = `
        <div class="nmc-lock"><span aria-hidden="true">🔒</span> ${nmEsc(t('nmc_device'))}</div>
        ${nmcPregSwitchHtml()}
        <div class="nm-card nmc-sec">
            ${nmcDietChipsHtml('care')}
            <button type="button" class="nm-row-btn nmc-week-btn" onclick="nmcWeekPdf()">📄 ${nmEsc(t('nmc_week_btn'))}</button>
        </div>
        <div class="nm-card nmc-sec">
            <div class="nm-sheet-label">🌿 ${nmEsc(t('nmc_conds_title'))}</div>
            <div class="nmc-conds">${NMC_CONDS.map(c => {
                const mine = st.c.includes(c.id);
                return `<button type="button" class="nm-row-btn nmc-cond${mine ? ' is-mine' : ''}" data-cond="${c.id}" onclick="nmcOpenCond('${c.id}')">
                    <span class="nmc-cond-ic" aria-hidden="true">${c.icon}</span><span class="nmc-cond-name">${nmEsc(nmcCondText(c.id))}</span>
                    ${mine ? `<span class="nmc-mine-tag">✓ ${nmEsc(t('nmc_mine'))}</span>` : ''}</button>`;
            }).join('')}</div>
        </div>
        <div class="nm-card nmc-sec nmc-qbox">
            <div class="nm-sheet-label">⚕️ ${nmEsc(t('nmc_q_title'))}</div>
            ${qs.length ? `<ol class="nmc-qs">${qs.map(q => `<li><span class="nmc-q-text">${nmEsc(q.text)}</span><button type="button" class="nmc-q-x" onclick="nmcRemoveQ('${q.id}')" aria-label="${nmEsc(t('delete_btn'))}">✕</button></li>`).join('')}</ol>`
                : `<p class="nm-empty nmc-q-empty">${nmEsc(t('nmc_q_empty'))}</p>`}
            <div class="nmc-own">
                <input type="text" maxlength="200" placeholder="${nmEsc(t('nmc_q_own_ph'))}" aria-label="${nmEsc(t('nmc_q_own_ph'))}" onkeydown="if (event.key === 'Enter') { event.preventDefault(); nmcAddOwn(this); }">
                <button type="button" class="nm-chip nm-chip-icon" onclick="nmcAddOwn(this.previousElementSibling)" aria-label="${nmEsc(t('nmc_q_add'))}" title="${nmEsc(t('nmc_q_add'))}">➕</button>
            </div>
            <button type="button" class="nm-btn-primary" onclick="nmcQPdf()" ${qs.length ? '' : 'disabled'}>📄 ${nmEsc(t('nmc_pdf'))}</button>
        </div>
        ${nmcDoctorHtml()}`;
}

// one topic: two lines of general information, "this applies to me", the menu adjustment it suggests, two questions
function nmcOpenCond(id) {
    const c = NMC_CONDS.find(x => x.id === id);
    if (!c) return;
    const ov = nmOpenSheet('<div class="nmc-cond-body"></div>', 'nmc-cond-sheet', () => nmcRefresh());
    const box = ov.querySelector('.nmc-cond-body');
    const render = () => {
        const st = nmcState();
        const mine = st.c.includes(id);
        const dietOn = c.diet && st.d.includes(c.diet);
        box.innerHTML = `
            <h4><span aria-hidden="true">${c.icon}</span> ${nmEsc(nmcCondText(id))}</h4>
            <ul class="nmc-info"><li>${nmEsc(nmcCondText(id, 'i1'))}</li><li>${nmEsc(nmcCondText(id, 'i2'))}</li></ul>
            <label class="settings-toggle-row nmc-mine-row"><span>${nmEsc(t('nmc_mine'))}</span><span class="switch"><input type="checkbox" data-mine ${mine ? 'checked' : ''}><span class="switch-slider"></span></span></label>
            ${c.diet ? `<button type="button" class="nm-pick nmc-diet-btn${dietOn ? ' on' : ''}" data-diet-btn aria-pressed="${!!dietOn}">${nmcDietIcon(c.diet)} ${nmEsc(t(dietOn ? 'nmc_diet_active' : 'nmc_diet_add').replace('{diet}', nmcDietName(c.diet)))}</button>` : ''}
            ${c.preg && mine ? nmcPregSwitchHtml() : ''}
            <div class="nm-sheet-label">⚕️ ${nmEsc(t('nmc_q_title'))}</div>
            ${['q1', 'q2'].map(q => {
                const qid = `${id}_${q}`, on = st.q.includes(qid);
                return `<div class="nmc-q-row"><span>${nmEsc(nmcCondText(id, q))}</span><button type="button" class="nm-chip${on ? ' on' : ''}" data-q="${qid}" aria-pressed="${on}">${on ? '✓ ' + nmEsc(t('nmc_q_added')) : '➕ ' + nmEsc(t('nmc_q_add'))}</button></div>`;
            }).join('')}
            ${nmcDoctorHtml()}
            <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_back'))}</button>`;
        box.querySelector('[data-mine]').addEventListener('change', e => {
            const s = nmcState();
            s.c = e.target.checked ? s.c.concat(id).filter((x, i, a) => a.indexOf(x) === i) : s.c.filter(x => x !== id);
            nmcSave(s);
            render();
        });
        const db = box.querySelector('[data-diet-btn]');
        if (db) db.addEventListener('click', () => { nmcToggleDiet(c.diet, 'sheet'); render(); });
        box.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => { nmcToggleQ(b.dataset.q); render(); }));
    };
    render();
}

// ---------- 📄 the questions for the doctor (with room to write the answers) ----------
function nmcQPdf() {
    const qs = nmcQuestions();
    if (!qs.length || typeof scPrintPage !== 'function') return;
    const st = nmcState();
    const topics = NMC_CONDS.filter(c => st.c.includes(c.id)).map(c => nmcCondText(c.id));
    const sub = new Date().toLocaleDateString(currentLang, { day: 'numeric', month: 'long', year: 'numeric' });
    const body = `${topics.length ? `<p class="topics"><b>${nmEsc(t('nmc_q_topics'))}:</b> ${nmEsc(topics.join(' · '))}</p>` : ''}
        <ol class="qs">${qs.map(q => `<li><b>${nmEsc(q.text)}</b><div class="ans"></div><div class="ans"></div></li>`).join('')}</ol>`;
    scPrintPage(() => ({
        title: t('nmc_q_title'), sub, body,
        css: `.topics { color: #4c3b63; margin: 0 0 12px; } ol.qs { padding-inline-start: 22px; margin: 0; } ol.qs li { break-inside: avoid; margin-bottom: 16px; }
            .ans { border-bottom: 1px solid #d9cdea; height: 1.9em; }`,
    }));
}

// ---------- 📄 this week's menu + the shopping list ----------
function nmcWeekPdf() {
    if (typeof scPrintPage !== 'function' || !nmProfile) return;
    const today = getLocalDateString();
    const slots = nmActiveOrder();
    const noTimes = typeof nmNoTimesSaved === 'function' && nmNoTimesSaved();
    const st = nmcState();
    const notes = new Map();
    const cell = key => {
        const it = nmItemInfo(key);
        if (!it) return '–';
        if (!it.custom) {
            const html = nmcNoteHtml(key);
            if (html) notes.set(nmItemShort(it), html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
        }
        return `${nmEsc(nmItemShort(it))}<br><span class="muted"><bdi dir="ltr">~${nmFmt(it.kcal)}</bdi></span>`;
    };
    const rows = Array.from({ length: 7 }, (_, i) => {
        const ds = nmAddDays(today, i);
        const dayRow = (nmWeekDays || []).find(r => r.day === ds);
        const label = `<b>${nmEsc(nmWeekdayName(ds))}</b><br><span class="muted">${nmEsc(nmShortDate(ds))}</span>`;
        if (typeof nmIsFreeDay === 'function' && nmIsFreeDay(ds)) return `<tr><td class="d">${label}</td><td colspan="${slots.length}">${nmEsc(t('nmc_free_day'))}</td></tr>`;
        return `<tr><td class="d">${label}</td>${slots.map(slot => {
            if (dayRow && dayRow.free_slot === slot) return `<td>${nmEsc(t('nm_free_meal'))}</td>`;
            const ov = dayRow && dayRow.overrides && dayRow.overrides[slot];
            return `<td>${cell(nmValidKey(ov) ? ov : nmPermanentKey(slot))}</td>`;
        }).join('')}</tr>`;
    }).join('');
    const head = `<tr><th></th>${slots.map(s => `<th>${nmEsc(nmSlotName(s))}${noTimes ? '' : `<br><span class="muted"><bdi dir="ltr">${nmEsc(nmSlotReminderTime(s) || '')}</bdi></span>`}</th>`).join('')}</tr>`;
    const items = nmShopItems(7);
    const aiLines = typeof naiShopLines === 'function' ? naiShopLines() : [];
    const shop = Object.keys(NEW_ME_SHOP_GROUPS).map(g => {
        const list = items.filter(x => x.group === g);
        if (!list.length) return '';
        return `<h3>${nmEsc(t('nm_shop_group_' + g))}</h3><ul class="check">${list.map(x => `<li><span class="box"></span> ${nmEsc(t('nm_ing_' + x.ing))} – <bdi>${nmEsc(nmFmtQty(x.qty, x.unit))}</bdi></li>`).join('')}</ul>`;
    }).join('') + (aiLines.length ? `<ul class="check">${aiLines.map(l => `<li><span class="box"></span> ${nmEsc(l)}</li>`).join('')}</ul>` : '');
    const diets = NMC_DIETS.filter(([id]) => st.d.includes(id)).map(([id]) => nmcDietName(id));
    const noteList = [...notes.entries()];
    const sub = `${nmShortDate(today)} – ${nmShortDate(nmAddDays(today, 6))}`;
    const body = `<table class="wk"><thead>${head}</thead><tbody>${rows}</tbody></table>
        ${diets.length || noteList.length ? `<h2>${nmEsc(t('nmc_diet_title'))}${diets.length ? `: ${nmEsc(diets.join(' · '))}` : ''}</h2>
            <ul class="notes">${noteList.map(([n, txt]) => `<li><b>${nmEsc(n)}</b> – ${nmEsc(txt)}</li>`).join('')}</ul>` : ''}
        <h2>${nmEsc(t('nmc_shop_title'))}</h2>${shop || `<p class="muted">${nmEsc(t('nm_shop_empty'))}</p>`}
        <p class="doc">${nmEsc(t('nmc_doctor'))}</p>`;
    scPrintPage(() => ({
        title: t('nmc_week_title'), sub, body,
        css: `table.wk td, table.wk th { font-size: .85rem; overflow-wrap: anywhere; } table.wk .d { white-space: nowrap; width: 1%; padding-inline-end: 10px; }
            h3 { margin: 12px 0 4px; font-size: .95rem; color: #7c3aed; } ul.notes { margin: 0; padding-inline-start: 20px; } ul.notes li { margin-bottom: 4px; break-inside: avoid; }
            .doc { margin-top: 18px; color: #8a8399; font-size: .85rem; }`,
    }));
}
