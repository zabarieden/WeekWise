// 💜 NOT10 Nourish+ - "what do you like to eat" (her asks 2026-12-20: "ask at the start what they like to eat - chicken breast,
// a list of things they tap - and from that build what they want, rice or mash or potato... with vegetarian options...
// protein and this and this, and also healthy fat during the day" + "instead of all this mess, just ask what they like and
// build from it, and let them change it with AI in free words, with exact calories" + "before that, the vegetarian /
// celiac questions"). Her pick: NO long list of all the options any more - only the menu built from the likes,
// 🔄 "another" and ✍️ "change in words" (AI fit to the meal's calories).
// The quiz: 'fit' (diet chips from nm-care.js + pregnancy) → … → 'likes' (this file) → 'menu' (two options per meal).
// Likes are saved per user and synced to the account (SYNC_LS_KEYS 'weekwise_nm_likes_{u}') - unlike the health corner,
// they are not health data. A meal with something not picked shows a line under it: what to have instead, in an amount
// with the same calories ("mash (160 g) instead of rice") - the shopping list follows (nmcIngs / nmcNoteHtml in nm-care.js).

// ---------- what is saved ----------
function nmlKey() { return `weekwise_nm_likes_${typeof currentUserId !== 'undefined' && currentUserId ? currentUserId : 'x'}`; }
function nmlState() {
    let st = null;
    try { st = JSON.parse(localStorage.getItem(nmlKey()) || 'null'); } catch { st = null; }
    st = st && typeof st === 'object' ? st : {};
    const arr = (v, g) => (Array.isArray(v) ? v.filter(x => NML_LIKES[g].includes(x)) : []);
    return { p: arr(st.p, 'p'), c: arr(st.c, 'c'), f: arr(st.f, 'f') };
}
function nmlSave(st) { try { localStorage.setItem(nmlKey(), JSON.stringify(st)); } catch { /* private mode */ } }

// ---------- the chips ----------
// p = protein, c = carbs, f = healthy fat. Meat and fish are hidden when "vegetarian" is on (and not counted)
const NML_LIKES = {
    p: ['chicken', 'turkey', 'beef', 'fish', 'salmon', 'tuna', 'eggs', 'cheese', 'yogurt', 'tofu', 'legumes'],
    c: ['rice', 'quinoa', 'potato', 'mash', 'sweet_potato', 'pasta', 'couscous', 'bread', 'pita', 'oats', 'fruit'],
    f: ['olive_oil', 'tahini', 'avocado', 'nuts', 'peanut_butter', 'seeds'],
};
const NML_GROUP_ICON = { p: '🥩', c: '🍞', f: '🌿' };
const NML_MEAT = ['chicken', 'turkey', 'beef', 'fish', 'salmon', 'tuna'];
function nmlVeg() { return typeof nmcDietOn === 'function' && nmcDietOn('veg'); }
function nmlShown(g) { return NML_LIKES[g].filter(id => !(nmlVeg() && NML_MEAT.includes(id))); }
// what is liked in a group (what is hidden right now does not count)
function nmlLiked(g, st) { const s = st || nmlState(); const shown = nmlShown(g); return s[g].filter(id => shown.includes(id)); }
function nmlAny() { const st = nmlState(); return ['p', 'c', 'f'].some(g => nmlLiked(g, st).length); }
function nmlToggle(g, id) {
    if (!NML_LIKES[g] || !NML_LIKES[g].includes(id)) return;
    const st = nmlState();
    st[g] = st[g].includes(id) ? st[g].filter(x => x !== id) : st[g].concat(id);
    nmlSave(st);
    if (typeof nmQuiz !== 'undefined' && nmQuiz) nmRenderQuiz(nmRoot());
}

// ---------- the quiz steps ----------
// 'fit': the diets (saved on this device, nm-care.js) and - in the full questionnaire - pregnancy / breastfeeding
function nmlFitHtml(q) {
    const st = typeof nmcState === 'function' ? nmcState() : { d: [] };
    const chips = (typeof NMC_DIETS !== 'undefined' ? NMC_DIETS : []).map(([id, icon]) => {
        const on = st.d.includes(id);
        return `<button type="button" class="nm-pick${on ? ' on' : ''}" aria-pressed="${on}" data-diet="${id}" onclick="nmcToggleDiet('${id}', 'quiz')">${icon} ${nmEsc(nmcDietName(id))}</button>`;
    }).join('');
    return `<h3 class="nm-step-title">🍽️ ${nmEsc(t('nm_q_fit_title'))}</h3>
        <div class="nm-chip-row nml-chips nml-fit" role="group" aria-label="${nmEsc(t('nm_q_fit_title'))}">${chips}</div>
        ${!q.menuOnly && typeof nmcPregChipHtml === 'function' ? `<div class="nm-chip-row nml-chips nmc-preg-row">${nmcPregChipHtml('quiz')}</div>` : ''}`;
}
// 'likes': three groups of chips
function nmlLikesHtml() {
    const st = nmlState();
    return `<h3 class="nm-step-title">${nmEsc(t('nm_q_likes_title'))}</h3>
        ${['p', 'c', 'f'].map(g => `<div class="nml-group" data-group="${g}">
            <div class="nm-sheet-label">${NML_GROUP_ICON[g]} ${nmEsc(t('nml_g_' + g))}</div>
            <div class="nm-chip-row nml-chips" role="group" aria-label="${nmEsc(t('nml_g_' + g))}">${nmlShown(g).map(id => {
                const on = st[g].includes(id);
                return `<button type="button" class="nm-pick${on ? ' on' : ''}" aria-pressed="${on}" data-like="${id}" onclick="nmlToggle('${g}', '${id}')">${nmEsc(t('nml_' + id))}</button>`;
            }).join('')}</div>
        </div>`).join('')}`;
}

// ---------- same calories, what you like (the swap) ----------
// an ingredient that can be swapped → [group, calories per unit (as in NEW_ME_INGREDIENTS), the likes it already is]
const NML_SRC = {
    chicken: ['p', 1.65, ['chicken', 'turkey']],
    tuna_or_chicken: ['p', 1.4, ['chicken', 'turkey', 'tuna']],
    salmon: ['p', 2.0, ['salmon', 'fish']],
    fish: ['p', 1.6, ['fish', 'salmon']],
    tofu: ['p', 1.45, ['tofu', 'chicken', 'turkey']],
    lean_beef_tofu: ['p', 1.7, ['beef', 'tofu']],
    rice_quinoa: ['c', 3.6, ['rice', 'quinoa']],
    rice_couscous_sweet_potato: ['c', 3.6, ['rice', 'couscous', 'sweet_potato']],
    pasta: ['c', 3.6, ['pasta']],
    potato: ['c', 130, ['potato']],
};
// a like → [ingredient, calories per unit, unit]. Cooked weights for protein; dry for rice / quinoa / couscous / pasta
const NML_TGT = {
    chicken: ['chicken', 1.65, 'g'], turkey: ['chicken', 1.65, 'g'], beef: ['lean_beef', 1.8, 'g'], fish: ['white_fish', 1.15, 'g'],
    salmon: ['salmon', 2.0, 'g'], tofu: ['tofu', 1.45, 'g'], legumes: ['chickpeas', 1.65, 'g'],
    rice: ['rice', 3.6, 'g'], quinoa: ['quinoa', 3.7, 'g'], potato: ['potato', 130, 'pcs'], mash: ['mash', 1.0, 'g'],
    sweet_potato: ['sweet_potato', 100, 'pcs'], pasta: ['pasta', 3.6, 'g'], couscous: ['couscous', 3.6, 'g'],
};
function nmlHash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
// one ingredient: null = stays; else [new ingredient, amount, unit]. seed (the option key) spreads two likes between meals
function nmlSwap(ing, qty, unit, seed) {
    const src = NML_SRC[ing];
    if (!src) return null;
    const liked = nmlLiked(src[0]);
    if (!liked.length || src[2].some(id => liked.includes(id))) return null;
    const tg = [...new Set(liked.filter(id => NML_TGT[id]).map(id => NML_TGT[id][0]))].map(i => Object.values(NML_TGT).find(x => x[0] === i));
    if (!tg.length) return null;
    const [ni, kc, nu] = tg[nmlHash(String(seed || '') + ing) % tg.length];
    let q = qty * src[1] / kc;
    q = nu === 'pcs' ? Math.max(0.5, Math.round(q * 2) / 2) : Math.max(5, Math.round(q / 5) * 5);
    return [ni, q, nu];
}
function nmlActive() { const st = nmlState(); return ['p', 'c'].some(g => nmlLiked(g, st).length); }

// ---------- building the menu from the likes ----------
// which likes each ingredient of the menu is (for choosing the options that fit best)
const NML_ING = {
    chicken: ['chicken', 'turkey'], tuna_or_chicken: ['chicken', 'turkey', 'tuna'], salmon: ['salmon', 'fish'], fish: ['fish', 'salmon'],
    tofu: ['tofu'], lean_beef_tofu: ['beef', 'tofu'], tuna_can: ['tuna'], tuna_cheese_muffin: ['tuna', 'cheese'], eggs: ['eggs'],
    lentils: ['legumes'], quinoa_lentils: ['quinoa', 'legumes'], hummus: ['legumes'],
    soft_cheese: ['cheese'], yellow_cheese: ['cheese'], cheese28: ['cheese'], protein_yogurt: ['yogurt'], protein_pudding: ['yogurt'],
    rice_quinoa: ['rice', 'quinoa'], rice_couscous_sweet_potato: ['rice', 'couscous', 'sweet_potato'], pasta: ['pasta'], potato: ['potato'],
    root_veg: ['sweet_potato', 'potato'], bread: ['bread'], spelt_bread: ['bread'], spelt_pita: ['pita'], tortilla: ['pita'], rice_cakes: ['bread'],
    oats: ['oats'], granola: ['oats'], cereal: ['oats'], fruit: ['fruit'], apple_pear: ['fruit'], berries: ['fruit'], medjool_date: ['fruit'],
    olive_oil: ['olive_oil'], tahini: ['tahini'], guacamole_tahini: ['avocado', 'tahini'], light_mayo_tahini: ['tahini'], avocado: ['avocado'],
    almonds: ['nuts'], walnuts_almonds: ['nuts'], peanut_butter: ['peanut_butter'], chia_flax: ['seeds'],
};
const NML_WEIGHT = { p: 3, c: 2, f: 1 };
// the main thing of a meal (so lunch and dinner are not the same dish)
const NML_MAIN = ['chicken', 'tuna_or_chicken', 'salmon', 'fish', 'tofu', 'lean_beef_tofu', 'tuna_can', 'eggs'];
function nmlScore(plan, slot, opt, st, diets, used) {
    const ings = NEW_ME_INGREDIENTS[nmItemKey(plan, slot, opt)] || [];
    const hit = new Set();
    let s = 0;
    ings.forEach(([ing]) => {
        (NML_ING[ing] || []).forEach(id => ['p', 'c', 'f'].forEach(g => { if (st[g].includes(id)) hit.add(g + ':' + id); }));
        // needs a diet swap - a meal that already fits comes first
        if (diets.some(d => typeof NMC_SWAPS !== 'undefined' && NMC_SWAPS[d] && NMC_SWAPS[d][ing])) s -= 1;
        if (used && used.has(ing) && NML_MAIN.includes(ing)) s -= 1.5;
    });
    hit.forEach(h => { s += NML_WEIGHT[h[0]]; });
    return s;
}
// the options of a meal, best first. auto = without the small ones (they stay reachable with 🔄)
function nmlRank(plan, slot, auto, used) {
    const P = NEW_ME_PLANS[plan] && NEW_ME_PLANS[plan][slot];
    if (!P) return [];
    const all = nmSlotOpts(plan, slot);
    let opts = all;
    if (auto) { const big = all.filter(o => !P.options[o].small); if (big.length >= 2) opts = big; }
    const st = nmlState();
    const L = { p: nmlLiked('p', st), c: nmlLiked('c', st), f: nmlLiked('f', st) };
    const diets = typeof nmcState === 'function' ? nmcState().d : [];
    return opts.map(o => ({ o, s: nmlScore(plan, slot, o, L, diets, used) }))
        .sort((a, b) => b.s - a.s || all.indexOf(a.o) - all.indexOf(b.o)).map(x => x.o);
}
// what the menu was built from - when it changes in the quiz, the menu is built again
function nmlSig(q) {
    const st = nmlState();
    const d = typeof nmcState === 'function' ? nmcState().d.slice().sort() : [];
    return JSON.stringify([st.p.slice().sort(), st.c.slice().sort(), st.f.slice().sort(), d, q ? q.plan : null]);
}
function nmlBuildMenu(q, active) {
    q.choices2 = q.choices2 || {};
    const sig = nmlSig(q);
    const rebuild = q.likesBuilt !== sig;
    q.likesBuilt = sig;
    const used = new Set();
    active.forEach(slot => {
        const cur = q.choices[slot];
        const valid = k => (nmIsCustomKey(k) && nmCustomMeal(k)) || nmHasOpt(q.plan, slot, k);
        if (rebuild || !valid(cur)) {
            const r = nmlRank(q.plan, slot, true, used);
            if (r[0]) q.choices[slot] = r[0];
            q.choices2[slot] = r[1] || null;
        } else if (q.choices2[slot] && !valid(q.choices2[slot])) q.choices2[slot] = null;
        // a saved menu with one option in a meal: the second card is the best one that fits (two options in every meal)
        if (!q.choices2[slot]) q.choices2[slot] = nmlRank(q.plan, slot, true, used).find(o => o !== q.choices[slot]) || null;
        const k = q.choices[slot];
        if (nmHasOpt(q.plan, slot, k)) (NEW_ME_INGREDIENTS[nmItemKey(q.plan, slot, k)] || []).forEach(([ing]) => used.add(ing));
    });
}

// ---------- the menu step: two cards per meal ----------
function nmlCardHtml(q, slot, key, idx) {
    if (!key) return '';
    const cm = nmIsCustomKey(key) ? nmCustomMeal(key) : null;
    let name, text, kcal, protein, note = '', picks = '';
    if (cm) {
        const it = nmItemInfo(key);
        ({ name, text, kcal, protein } = it);
    } else if (nmHasOpt(q.plan, slot, key)) {
        const n = nmOptNutrition(q.plan, slot, key);
        name = nmOptText(q.plan, slot, key, true);
        text = nmOptText(q.plan, slot, key);
        kcal = n.kcal; protein = n.protein;
        note = typeof nmcNoteHtml === 'function' ? nmcNoteHtml(nmItemKey(q.plan, slot, key)) : '';
        const groups = nmOptPicks(q.plan, slot, key);
        if (groups.length) picks = nmPicksPanelHtml(groups, 'quiz', slot + '_' + key);
    } else return '';
    return `<div class="nml-card" data-opt="${nmEsc(key)}" data-idx="${idx}">
        <span class="nm-option-name">${cm ? SPARK_ICON + ' ' : ''}${nmEsc(name)}</span>
        ${text && text !== name ? `<span class="nm-option-text">${nmEsc(text)}</span>` : ''}
        ${note}
        <span class="nm-option-meta">${nmMeta({ kcal, protein: Math.round(Number(protein) || 0) })}</span>
        ${picks}
        <div class="nml-acts">
            <button type="button" class="nml-act" data-other onclick="nmlOther('${slot}', ${idx})">🔄 ${nmEsc(t('nml_other'))}</button>
            <button type="button" class="nml-act" data-words onclick="nmlWords('${slot}', ${idx})">✍️ ${nmEsc(t('nml_words'))}</button>
        </div>
    </div>`;
}
function nmlSlotCardsHtml(q, slot) {
    const a = q.choices[slot], b = q.choices2 && q.choices2[slot];
    return `<div class="nml-cards">${nmlCardHtml(q, slot, a, 0)}${b ? `<div class="nml-or" aria-hidden="true"><span>${nmEsc(t('nm_or'))}</span></div>${nmlCardHtml(q, slot, b, 1)}` : ''}</div>`;
}
// 🔄 the next option that fits (after the one on the card, never the one on the other card)
function nmlOther(slot, idx) {
    const q = typeof nmQuiz !== 'undefined' ? nmQuiz : null;
    if (!q) return;
    q.choices2 = q.choices2 || {};
    const cur = idx ? q.choices2[slot] : q.choices[slot];
    const other = idx ? q.choices[slot] : q.choices2[slot];
    const r = nmlRank(q.plan, slot, false);
    if (!r.length) return;
    let i = r.indexOf(cur);
    let next = null;
    for (let n = 1; n <= r.length; n++) { const k = r[(i + n + r.length) % r.length]; if (k !== other && k !== cur) { next = k; break; } }
    if (!next) return;
    if (idx) q.choices2[slot] = next; else q.choices[slot] = next;
    const sc = typeof nmScroller === 'function' ? nmScroller() : null;
    const top = sc ? sc.scrollTop : 0;
    nmRenderQuiz(nmRoot());
    if (sc) sc.scrollTop = top;
    const card = document.querySelector(`.nm-quiz-slot[data-slot="${slot}"] .nml-card[data-idx="${idx}"]`);
    if (card) { card.classList.remove('nml-new'); void card.offsetWidth; card.classList.add('nml-new'); }
}
// ✍️ change in words: the sheet of "my own meal" with the meal already written in it (without amounts, so the AI fits the
// amounts to exactly this meal's calories); the result takes the place of this card
function nmlPlainText(q, slot, key) {
    const cm = nmIsCustomKey(key) ? nmCustomMeal(key) : null;
    if (cm) return cm.name;
    if (!nmHasOpt(q.plan, slot, key)) return '';
    const name = nmOptText(q.plan, slot, key, true);
    const swaps = typeof nmcSwapList === 'function' ? nmcSwapList(nmItemKey(q.plan, slot, key), false).lines.map(x => x.txt) : [];
    return [name].concat(swaps).join(', ');
}
function nmlWords(slot, idx) {
    const q = typeof nmQuiz !== 'undefined' ? nmQuiz : null;
    if (!q) return;
    const key = idx ? q.choices2 && q.choices2[slot] : q.choices[slot];
    nmOwnMealOpen(slot, idx, nmlPlainText(q, slot, key));
}
