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
function nmlSavedState() {
    let st = null;
    try { st = JSON.parse(localStorage.getItem(nmlKey()) || 'null'); } catch { st = null; }
    return nmlClean(st);
}
function nmlClean(st) {
    st = st && typeof st === 'object' ? st : {};
    const arr = (v, g) => (Array.isArray(v) ? v.filter(x => NML_LIKES[g].includes(x)) : []);
    return { p: arr(st.p, 'p'), c: arr(st.c, 'c'), f: arr(st.f, 'f'), v: arr(st.v, 'v'), s: arr(st.s, 's') };
}
// ✏️ in the questionnaire the likes are a draft (nmQuiz.likesDraft) - saved only when it is finished (nmlCommitDraft), so the
// menu in My Day / My Routine does not change while it is still being filled (her report 2026-12-22)
function nmlInQuiz() { return typeof nmQuizOnScreen === 'function' && nmQuizOnScreen(); }
function nmlState() {
    if (nmlInQuiz() && nmQuiz.likesDraft) return nmlClean(nmQuiz.likesDraft);
    return nmlSavedState();
}
function nmlSave(st) {
    if (nmlInQuiz()) { nmQuiz.likesDraft = nmlClean(st); if (typeof nmQuizSaveDraft === 'function') nmQuizSaveDraft(); return; }
    try { localStorage.setItem(nmlKey(), JSON.stringify(st)); } catch { /* private mode */ }
}
function nmlCommitDraft(q) {
    if (!q || !q.likesDraft) return;
    try { localStorage.setItem(nmlKey(), JSON.stringify(nmlClean(q.likesDraft))); } catch { /* private mode */ }
}

// ---------- the chips ----------
// p = protein, c = carbs, f = healthy fat, v = vegetables (her ask 2026-12-21: "maybe give more food options to choose").
// Meat and fish are hidden when "vegetarian" is on, and eggs / dairy too when "vegan" is on (and not counted)
// + s = sweet things and snacks (her ask 2026-12-24: "מעדנים משקאות חלבון וכו שתהיה בחירה גדולה - וגם אפשר פופקורן טבעי,
// במבה וכאלה") - what is liked here brings these snacks first in the snack meals
const NML_GROUPS = ['p', 'c', 'f', 'v', 's'];
const NML_LIKES = {
    p: ['chicken', 'turkey', 'beef', 'fish', 'salmon', 'tuna', 'eggs', 'cheese', 'yogurt', 'tofu', 'legumes', 'beans', 'edamame'],
    c: ['rice', 'quinoa', 'potato', 'mash', 'sweet_potato', 'pasta', 'couscous', 'buckwheat', 'corn', 'bread', 'pita', 'rice_cakes', 'oats', 'fruit'],
    f: ['olive_oil', 'tahini', 'avocado', 'nuts', 'peanut_butter', 'almond_butter', 'olives', 'seeds'],
    v: ['tomato', 'cucumber', 'pepper', 'carrot', 'leaves', 'broccoli', 'cauliflower', 'zucchini', 'eggplant', 'mushrooms'],
    s: ['protein_drink', 'protein_dessert', 'popcorn', 'peanut_puffs', 'dark_chocolate', 'ice_cream', 'cookie', 'protein_bar'],
};
const NML_GROUP_ICON = { p: '🥩', c: '🍞', f: '🌿', v: '🥗', s: '🍮' };
const NML_MEAT = ['chicken', 'turkey', 'beef', 'fish', 'salmon', 'tuna'];
const NML_ANIMAL = NML_MEAT.concat(['eggs', 'cheese', 'yogurt']);
function nmlHidden(id) {
    if (typeof nmcDietOn !== 'function') return false;
    return (nmcDietOn('vegan') && NML_ANIMAL.includes(id)) || (nmcDietOn('veg') && NML_MEAT.includes(id));
}
function nmlShown(g) { return NML_LIKES[g].filter(id => !nmlHidden(id)); }
// what is liked in a group (what is hidden right now does not count)
function nmlLiked(g, st) { const s = st || nmlState(); const shown = nmlShown(g); return s[g].filter(id => shown.includes(id)); }
function nmlAny() { const st = nmlState(); return NML_GROUPS.some(g => nmlLiked(g, st).length); }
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
// 'likes': the groups of tiles - since 12-25 her pick (option 21): three in a row, all the same size, no pictures,
// a chosen tile glows with a check (the pictured snack tiles of the same day were replaced)
function nmlLikesHtml() {
    const st = nmlState();
    return `<h3 class="nm-step-title">${nmEsc(t('nm_q_likes_title'))}</h3>
        ${NML_GROUPS.map(g => `<div class="nml-group" data-group="${g}">
            <div class="nm-sheet-label">${NML_GROUP_ICON[g]} ${nmEsc(t('nml_g_' + g))}</div>
            <div class="nml-g3" role="group" aria-label="${nmEsc(t('nml_g_' + g))}">${nmlShown(g).map(id => {
                const on = st[g].includes(id);
                return `<button type="button" class="nm-pick nml-t3${on ? ' on' : ''}" aria-pressed="${on}" data-like="${id}" onclick="nmlToggle('${g}', '${id}')">${on ? NML_CHECK : ''}<span>${nmEsc(t('nml_' + id))}</span></button>`;
            }).join('')}</div>
        </div>`).join('')}`;
}

// ---------- same calories, what you like (the swap) ----------
// an ingredient that can be swapped → [group, calories per unit (as in NEW_ME_INGREDIENTS), the likes it already is,
// the likes it may become (default: the main dish proteins / the carbs of a plate)]. Healthy fat: with something sweet
// (oats, bread with honey) only nuts / nut butters / seeds / tahini, on a savory plate also avocado / olives
const NML_PROT = ['chicken', 'turkey', 'beef', 'fish', 'salmon', 'tuna', 'eggs', 'cheese', 'tofu', 'legumes', 'beans', 'edamame'];
const NML_PLATE = ['rice', 'quinoa', 'potato', 'mash', 'sweet_potato', 'pasta', 'couscous', 'buckwheat', 'corn'];
const NML_SAVORY_FAT = ['avocado', 'tahini', 'olives', 'nuts', 'seeds'];
const NML_SWEET_FAT = ['peanut_butter', 'almond_butter', 'tahini', 'nuts', 'seeds'];
const NML_SRC = {
    chicken: ['p', 1.65, ['chicken', 'turkey']],
    tuna_or_chicken: ['p', 1.4, ['chicken', 'turkey', 'tuna']],
    salmon: ['p', 2.0, ['salmon', 'fish']],
    fish: ['p', 1.6, ['fish', 'salmon']],
    tofu: ['p', 1.45, ['tofu']],
    lean_beef_tofu: ['p', 1.7, ['beef', 'tofu']],
    rice_quinoa: ['c', 3.6, ['rice', 'quinoa']],
    rice_couscous_sweet_potato: ['c', 3.6, ['rice', 'couscous', 'sweet_potato']],
    quinoa_lentils: ['c', 3.6, ['quinoa', 'legumes', 'rice']],
    pasta: ['c', 3.6, ['pasta']],
    potato: ['c', 130, ['potato']],
    avocado: ['f', 224, ['avocado'], NML_SAVORY_FAT],
    tahini: ['f', 30, ['tahini'], NML_SAVORY_FAT],
    peanut_butter: ['f', 30, ['peanut_butter', 'almond_butter'], NML_SWEET_FAT],
    chia_flax: ['f', 20, ['seeds'], ['seeds', 'nuts']],
    almonds: ['f', 7, ['nuts'], ['nuts', 'peanut_butter', 'almond_butter']],
    walnuts_almonds: ['f', 10, ['nuts'], ['nuts', 'peanut_butter', 'almond_butter']],
};
// items that are a choice of several things in one ("X / Y / Z"): a liked part replaces the whole
const NML_COMBO = ['rice_quinoa', 'rice_couscous_sweet_potato', 'quinoa_lentils', 'tuna_or_chicken', 'lean_beef_tofu'];
// a like → [ingredient, calories per unit, unit]. Cooked weights for protein; dry for rice / quinoa / couscous / pasta / buckwheat
// (shown cooked in the grams line). lk_<id> = an ingredient named by its chip
const NML_TGT = {
    chicken: ['chicken', 1.65, 'g'], turkey: ['chicken', 1.65, 'g'], beef: ['lean_beef', 1.8, 'g'], fish: ['white_fish', 1.15, 'g'],
    salmon: ['salmon', 2.0, 'g'], tuna: ['lk_tuna', 1.16, 'g'], eggs: ['eggs', 72, 'pcs'], cheese: ['soft_cheese', 0.95, 'g'],
    tofu: ['tofu', 1.45, 'g'], legumes: ['chickpeas', 1.65, 'g'], beans: ['lk_beans', 1.3, 'g'], edamame: ['lk_edamame', 1.2, 'g'],
    rice: ['rice', 3.6, 'g'], quinoa: ['quinoa', 3.7, 'g'], potato: ['potato', 130, 'pcs'], mash: ['mash', 1.0, 'g'],
    sweet_potato: ['sweet_potato', 100, 'pcs'], pasta: ['pasta', 3.6, 'g'], couscous: ['couscous', 3.6, 'g'],
    buckwheat: ['lk_buckwheat', 3.4, 'g'], corn: ['lk_corn', 0.96, 'g'],
    avocado: ['avocado', 1.6, 'g'], tahini: ['tahini', 6.0, 'g'], nuts: ['lk_nuts', 6.2, 'g'], peanut_butter: ['peanut_butter', 5.9, 'g'],
    almond_butter: ['lk_almond_butter', 6.1, 'g'], olives: ['lk_olives', 1.45, 'g'], seeds: ['lk_seeds', 5.0, 'g'],
};
// vegetables: a general portion ("salad vegetables", "green vegetables") becomes the liked ones, up to 3, same grams
const NML_RAW = ['tomato', 'cucumber', 'pepper', 'carrot', 'leaves'];
const NML_COOK = ['broccoli', 'cauliflower', 'zucchini', 'eggplant', 'mushrooms', 'carrot', 'pepper'];
const NML_VEG_SRC = { salad_veg: [150, NML_RAW], veg_sticks: [1, ['cucumber', 'pepper', 'carrot']], green_veg: [150, NML_COOK], root_veg: [150, NML_COOK] };
function nmlHash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
function nmlVegSplit(ing, qty, seed) {
    const src = NML_VEG_SRC[ing];
    if (!src) return null;
    const liked = nmlLiked('v').filter(id => src[1].includes(id));
    if (!liked.length) return null;
    const at = nmlHash(String(seed || '') + ing) % liked.length;
    const pick = liked.slice(at).concat(liked.slice(0, at)).slice(0, 3);
    const each = Math.max(5, Math.round(qty * src[0] / pick.length / 5) * 5);
    return { items: pick.map(id => ['lk_' + id, each, 'g']), major: false };
}
// one ingredient: null = stays; else { items: [[new ingredient, amount, unit]], major }. seed (the option key) spreads two likes
// between meals
function nmlSwap(ing, qty, unit, seed) {
    const veg = nmlVegSplit(ing, qty, seed);
    if (veg) return veg;
    const src = NML_SRC[ing];
    if (!src) return null;
    const liked = nmlLiked(src[0]);
    if (!liked.length) return null;
    // a mixed item ("rice / ptitim / sweet potato", "tuna or chicken") with a liked part → just that part, named and weighed
    // (12-21: she picked potatoes / mash / sweet potato and still saw "rice / ptitim")
    const hit = src[2].filter(id => liked.includes(id));
    let pool;
    if (hit.length) {
        if (!NML_COMBO.includes(ing)) return null;
        pool = hit.filter(id => id !== 'legumes');
        if (!pool.length) return null;
    } else pool = liked.filter(id => (src[3] || (src[0] === 'p' ? NML_PROT : NML_PLATE)).includes(id));
    const tg = [...new Map(pool.filter(id => NML_TGT[id] && NML_TGT[id][0] !== ing).map(id => [NML_TGT[id][0], NML_TGT[id]])).values()];
    if (!tg.length) return null;
    // neighbouring options of one meal (…_A, …_B) take turns, so the two cards are not the same food
    const letter = /_([A-Za-z])$/.exec(String(seed || ''));
    const pick = letter ? letter[1].charCodeAt(0) + nmlHash(String(seed).replace(/_[A-Za-z]$/, '') + ing) : nmlHash(String(seed || '') + ing);
    const [ni, kc, nu] = tg[pick % tg.length];
    let q = qty * src[1] / kc;
    q = ni === 'eggs' ? Math.max(1, Math.round(q)) : nu === 'pcs' ? Math.max(0.5, Math.round(q * 2) / 2) : Math.max(5, Math.round(q / 5) * 5);
    // only a part of a mixed item that was already there → the meal keeps its name (the grams line says which part)
    return { items: [[ni, q, nu]], major: !hit.length, named: true };
}
function nmlActive() { const st = nmlState(); return NML_GROUPS.some(g => nmlLiked(g, st).length); }

// ---------- building the menu from the likes ----------
// which likes each ingredient of the menu is (for choosing the options that fit best)
const NML_ING = {
    chicken: ['chicken', 'turkey'], tuna_or_chicken: ['chicken', 'turkey', 'tuna'], salmon: ['salmon', 'fish'], fish: ['fish', 'salmon'],
    tofu: ['tofu'], lean_beef_tofu: ['beef', 'tofu'], tuna_can: ['tuna'], tuna_cheese_muffin: ['tuna', 'cheese'], eggs: ['eggs'],
    lentils: ['legumes'], quinoa_lentils: ['quinoa', 'legumes'], hummus: ['legumes'],
    soft_cheese: ['cheese'], yellow_cheese: ['cheese'], cheese28: ['cheese'], protein_yogurt: ['yogurt', 'protein_dessert'], protein_pudding: ['yogurt', 'protein_dessert'],
    rice_quinoa: ['rice', 'quinoa'], rice_couscous_sweet_potato: ['rice', 'couscous', 'sweet_potato'], pasta: ['pasta'], potato: ['potato'],
    root_veg: ['sweet_potato', 'potato'], bread: ['bread'], spelt_bread: ['bread'], spelt_pita: ['pita'], tortilla: ['pita'], rice_cakes: ['bread', 'rice_cakes'],
    oats: ['oats'], granola: ['oats'], cereal: ['oats'], fruit: ['fruit'], apple_pear: ['fruit'], berries: ['fruit'], medjool_date: ['fruit'],
    olive_oil: ['olive_oil'], tahini: ['tahini'], guacamole_tahini: ['avocado', 'tahini'], light_mayo_tahini: ['tahini'], avocado: ['avocado'],
    almonds: ['nuts'], walnuts_almonds: ['nuts'], peanut_butter: ['peanut_butter'], chia_flax: ['seeds'],
    // the sweet things and snacks
    protein_drink: ['protein_drink'], lf_protein_drink: ['protein_drink'], plant_protein_drink: ['protein_drink'],
    soy_pudding: ['protein_dessert'], lf_pudding: ['protein_dessert'], lf_yogurt: ['protein_dessert'], soy_yogurt: ['protein_dessert'],
    dark_chocolate: ['dark_chocolate'], popsicle: ['ice_cream'], protein_icecream: ['ice_cream', 'protein_dessert'],
    cookie: ['cookie'], gf_cookie: ['cookie'], nosugar_cookie: ['cookie'], protein_bar: ['protein_bar'], gf_protein_bar: ['protein_bar'], vegan_bar: ['protein_bar'],
    popcorn: ['popcorn'], peanut_puffs: ['peanut_puffs'], lk_edamame: ['edamame'],
    // the everyday sweets (2026-12-25)
    sw_softserve: ['ice_cream'], sw_icecream: ['ice_cream'], sw_chipcookie: ['cookie'], sw_sandwich: ['cookie'],
};
const NML_WEIGHT = { p: 3, c: 2, f: 1, v: 0, s: 2 };
// the main thing of a meal (so lunch and dinner are not the same dish)
const NML_MAIN = ['chicken', 'tuna_or_chicken', 'salmon', 'fish', 'tofu', 'lean_beef_tofu', 'tuna_can', 'eggs'];
function nmlScore(plan, slot, opt, st, diets, used) {
    const ings = NEW_ME_INGREDIENTS[nmItemKey(plan, slot, opt)] || [];
    const hit = new Set();
    let s = 0;
    ings.forEach(([ing]) => {
        (NML_ING[ing] || []).forEach(id => ['p', 'c', 'f', 's'].forEach(g => { if ((st[g] || []).includes(id)) hit.add(g + ':' + id); }));
        // the main protein is not one that was picked (her note 2026-12-21: "I did not pick salmon") - it is swapped, but a
        // meal with a picked protein comes first
        if (st.p.length && NML_MAIN.includes(ing) && !(NML_ING[ing] || []).some(id => st.p.includes(id))) s -= 2;
        // needs a diet swap - a meal that already fits comes first
        if (diets.some(d => typeof NMC_SWAPS !== 'undefined' && NMC_SWAPS[d] && NMC_SWAPS[d][ing])) s -= 1;
        if (used && used.has(ing) && NML_MAIN.includes(ing)) s -= 1.5;
    });
    hit.forEach(h => { s += NML_WEIGHT[h[0]]; });
    // 🍮 a sweet thing / a snack in a snack meal (since 2026-12-24 they are offered in every snack meal): after the usual snacks,
    // unless it is one of the sweet things that were liked - in "2 meals + something sweet" they are all sweet, so no change
    const O = NEW_ME_PLANS[plan] && NEW_ME_PLANS[plan][slot] && NEW_ME_PLANS[plan][slot].options[opt];
    if (O && (O.dessert || O.treat) && !(typeof nmDessertActive === 'function' && nmDessertActive()) && ![...hit].some(h => h[0] === 's')) s -= 1.5;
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
    const L = { p: nmlLiked('p', st), c: nmlLiked('c', st), f: nmlLiked('f', st), v: nmlLiked('v', st), s: nmlLiked('s', st) };
    const diets = typeof nmcState === 'function' ? nmcState().d : [];
    return opts.map(o => ({ o, s: nmlScore(plan, slot, o, L, diets, used) }))
        .sort((a, b) => b.s - a.s || all.indexOf(a.o) - all.indexOf(b.o)).map(x => x.o);
}
// what the menu was built from - when it changes in the quiz, the menu is built again
function nmlSig(q) {
    const st = nmlState();
    const d = typeof nmcState === 'function' ? nmcState().d.slice().sort() : [];
    // + the pictures picked for breakfast / lunch (nmlPicsHtml) - only once something was tapped there
    const pics = q && q.pics ? NML_PIC_SLOTS.map(s => (q.pics[s] || []).slice()) : null;
    return JSON.stringify([...NML_GROUPS.map(g => st[g].slice().sort()), d, q ? q.plan : null, pics]);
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
        // dinner of "3 meals + 2 snacks" is made of the lunch options - other dishes than lunch first (unless picked by hand)
        const src = typeof NEW_ME_SLOT_SRC !== 'undefined' && NEW_ME_SLOT_SRC[slot];
        const lunch = src ? [q.choices[src], q.choices2[src]].filter(Boolean) : [];
        const clash = src && !(q.touched && q.touched[slot]) && lunch.includes(cur);
        if (rebuild || !valid(cur) || clash) {
            let r = nmlRank(q.plan, slot, true, used);
            if (src) {
                const rest = r.filter(o => !lunch.includes(o));
                if (rest.length >= 2) r = rest.concat(r.filter(o => lunch.includes(o)));
            }
            // 🍽️ picked by their picture: these two are the cards ("this or this"); one picture → the best other one beside it
            const pk = nmlPicked(q, slot);
            if (pk.length) { q.choices[slot] = pk[0]; q.choices2[slot] = pk[1] || r.find(o => o !== pk[0]) || null; }
            else { if (r[0]) q.choices[slot] = r[0]; q.choices2[slot] = r[1] || null; }
        } else if (q.choices2[slot] && !valid(q.choices2[slot])) q.choices2[slot] = null;
        // a saved menu with one option in a meal: the second card is the best one that fits (two options in every meal)
        if (!q.choices2[slot]) { const r2 = nmlRank(q.plan, slot, true, used).filter(o => o !== q.choices[slot]); q.choices2[slot] = r2.find(o => !lunch.includes(o)) || r2[0] || null; }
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
        const ik = nmItemKey(q.plan, slot, key);
        // a meal that changed (another protein, vegan...) is named by what is on the plate, and its grams line is its text
        const built = typeof nmcTitle === 'function' ? nmcTitle(ik) : null;
        name = built || nmOptText(q.plan, slot, key, true);
        text = built ? '' : nmOptText(q.plan, slot, key);
        kcal = n.kcal; protein = n.protein;
        note = typeof nmcNoteHtml === 'function' ? nmcNoteHtml(ik) : '';
        const groups = nmOptPicks(q.plan, slot, key);
        if (groups.length) picks = nmPicksPanelHtml(groups, 'quiz', slot + '_' + key);
    } else return '';
    // 🍽️ the drawn picture (nm-plates.js) - only while the meal is as in the menu
    const pic = !cm && typeof nmpForKey === 'function' ? nmpForKey(nmItemKey(q.plan, slot, key)) : null;
    const nameText = `<span class="nm-option-name">${cm ? SPARK_ICON + ' ' : ''}${nmEsc(name)}</span>
        ${text && text !== name ? `<span class="nm-option-text">${nmEsc(text)}</span>` : ''}`;
    return `<div class="nml-card${pic ? ' has-pic' : ''}" data-opt="${nmEsc(key)}" data-idx="${idx}">
        ${pic ? nmpRowHtml(pic, nameText) : nameText}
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
    (q.touched = q.touched || {})[slot] = 1;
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
    const built = typeof nmcTitle === 'function' ? nmcTitle(nmItemKey(q.plan, slot, key)) : null;
    return built || nmOptText(q.plan, slot, key, true);
}
function nmlWords(slot, idx) {
    const q = typeof nmQuiz !== 'undefined' ? nmQuiz : null;
    if (!q) return;
    const key = idx ? q.choices2 && q.choices2[slot] : q.choices[slot];
    nmOwnMealOpen(slot, idx, nmlPlainText(q, slot, key));
}
// ---------- the lines above the menu ----------
// her asks 2026-12-21: "write somewhere that the order of the meals can be changed", "for someone who does not like one of the
// meals - write another meal you'd like and we'll count the calories together", "every time you swap, explain that you need to
// stick with the menu - and how? by eating things we love and enjoy"
function nmlMenuNotesHtml() {
    const line = (icon, txt) => `<p><span class="nml-note-ic" aria-hidden="true">${icon}</span><span>${nmEsc(txt)}</span></p>`;
    // 🏃 what was chosen to eat before training (nm-train.js, 2026-12-25)
    const train = typeof nmtMenuNoteText === 'function' ? nmtMenuNoteText() : '';
    return `<div class="nml-notes">${line('💜', t('nml_note_stay'))}${line('✍️', t('nml_note_other').replace('{words}', t('nml_words')))}${line('🕐', t('nml_note_order'))}${train ? line('🏃', train) : ''}</div>`;
}

// ---------- 🍽️ the pictures step ----------
// her ask 2026-12-22: "pictures of which meals are preferred for breakfast and lunch - an omelet on a plate or in a pita, if
// someone likes sandwiches more or setting a table - so the eyes and the stomach connect, not just a questionnaire".
// Breakfast (meal1) and lunch (meal2) only. Every option has its picture as it will really be on the plate (nmpForKey -
// a meal that a diet or a liked food changed is drawn by what is on it). Up to 2 per meal: they become the two cards of the
// menu ("this or this"); the other meals follow the likes. The step shows only when a meal has 2 pictures or more.
// Since 2026-12-22 (her ask: "if I choose 2 or 3 meals why only 2?" + her pick "everything, snacks too"): every meal of the
// day by its time, snacks included. A picked card opens and shows exactly what is eaten and how much (her ask: "every time
// something is tapped it shows exactly the grams and what is really eaten")
// + dinner of "3 meals + 2 snacks" (meal3, 2026-12-22) - the lunch pictures
const NML_PIC_SLOTS = ['meal1', 'meal2', 'snack1', 'snack2', 'meal3'];
const NML_PIC_MAX = 2;
const NML_CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// the options of a meal that have their picture, the liked ones first
// one drawing of the quiz asks for the same lists many times (the steps, the meals, every card) - each one costs ~90ms,
// so they are kept until that drawing ends (her 12-22: "it gets stuck" - a tap took over a second)
let nmlPicMemo = null;
function nmlPicOpts(q, slot) {
    if (typeof nmpForKey !== 'function' || !q || !NEW_ME_PLANS[q.plan] || !NEW_ME_PLANS[q.plan][slot]) return [];
    if (!nmlPicMemo) { nmlPicMemo = new Map(); Promise.resolve().then(() => { nmlPicMemo = null; }); }
    const k = JSON.stringify([q.plan, slot, nmlState(), typeof nmcState === 'function' ? nmcState().d : [], typeof nmDessertActive === 'function' ? nmDessertActive() : 0]);
    if (!nmlPicMemo.has(k)) nmlPicMemo.set(k, nmlRank(q.plan, slot, false).map(o => ({ o, id: nmpForKey(nmItemKey(q.plan, slot, o)) })).filter(x => x.id));
    return nmlPicMemo.get(k);
}
function nmlPicSlots(q) {
    const active = typeof nmQuizActive === 'function' ? nmQuizActive() : NML_PIC_SLOTS;
    return active.filter(s => NML_PIC_SLOTS.includes(s) && nmlPicOpts(q, s).length >= 2);
}
// inside a picked card: every food and how much of it, then calories and protein. A sweet thing or a snack also says what
// it is and how it is made (her ask 2026-12-25: "a baked apple with cinnamon - what does that even mean? how is it made, what
// size") - unless a diet made it another thing (then its own words would not fit)
function nmlPicGramsHtml(q, slot, o) {
    const ik = nmItemKey(q.plan, slot, o);
    const flat = typeof nmcFlat === 'function' ? nmcFlat(ik) : [];
    const n = nmOptNutrition(q.plan, slot, o);
    const meta = `<span class="nm-option-meta">${nmMeta({ kcal: n.kcal, protein: Math.round(Number(n.protein) || 0) })}</span>`;
    if (!flat.length) {
        const txt = nmOptText(q.plan, slot, o);
        return `<span class="nml-pic-more">${txt ? `<span class="nml-pic-txt">${nmEsc(txt)}</span>` : ''}${meta}</span>`;
    }
    const src = NEW_ME_PLANS[q.plan] && NEW_ME_PLANS[q.plan][nmSrcSlot(slot)];
    const so = src && src.options && src.options[o];
    const how = so && (so.dessert || so.treat) && !(typeof nmcMajor === 'function' && nmcMajor(ik)) ? nmOptText(q.plan, slot, o) : '';
    // things counted by the piece (eggs, a yogurt cup) show just the number, without "×"
    const amt = x => String(nmcAmount(x.ing, x.qty, x.unit)).replace(/^×\s*/, '');
    return `<span class="nml-pic-more">${how ? `<span class="nml-pic-txt">${nmEsc(how)}</span>` : ''}<span class="nml-pic-list">${flat.map(x => `<span class="nml-pic-it"><span>${nmEsc(nmcIngName(x.ing))}</span><bdi>${nmEsc(amt(x))}</bdi></span>`).join('')}</span>${meta}</span>`;
}
// a picked meal with seeds → one small question right under its card: with seeds, or without (the same calories of almonds)
function nmlSeedsHtml(q, slot, o) {
    if (typeof nmcHasSeeds !== 'function' || !nmcHasSeeds(nmItemKey(q.plan, slot, o))) return '';
    const no = typeof nmcDietOn === 'function' && nmcDietOn('noseeds');
    const chip = (v, key) => `<button type="button" class="nm-pick${v === no ? ' on' : ''}" aria-pressed="${v === no}" onclick="nmlSetNoSeeds(${v})">${nmEsc(t(key))}</button>`;
    return `<div class="nml-seeds" role="group" aria-label="${nmEsc(t('nm_seeds_q'))}"><span class="nml-seeds-q">${nmEsc(t('nm_seeds_q'))}</span>
        <span class="nm-chip-row nml-chips">${chip(false, 'nm_seeds_with')}${chip(true, 'nm_seeds_without')}</span></div>`;
}
// a picked protein drink → one small question under its card: a ready drink, or protein powder in a shaker (her pick
// 2026-12-25: picture 2 "כאבקת חלבון אם מישהו רוצה במקום")
function nmlPowderHtml(q, slot, o) {
    if (typeof nmcHasDrink !== 'function' || !nmcHasDrink(nmItemKey(q.plan, slot, o))) return '';
    const on = typeof nmcPowderOn === 'function' && nmcPowderOn();
    const chip = (v, key) => `<button type="button" class="nm-pick${v === on ? ' on' : ''}" aria-pressed="${v === on}" onclick="nmlSetPowder(${v})">${nmEsc(t(key))}</button>`;
    return `<div class="nml-seeds nml-powder" role="group" aria-label="${nmEsc(t('nm_powder_q'))}"><span class="nml-seeds-q">${nmEsc(t('nm_powder_q'))}</span>
        <span class="nm-chip-row nml-chips">${chip(false, 'nm_powder_ready')}${chip(true, 'nm_powder_shaker')}</span></div>`;
}
function nmlSetPowder(on) { nmlSetAsk('powder', on); }
// saved like a diet (a draft until the questionnaire ends); only the picked cards and the question change - no new drawing
// of the whole step, so the screen stays where it is
function nmlSetNoSeeds(on) { nmlSetAsk('noseeds', on); }
function nmlSetAsk(diet, on) {
    if (typeof nmcToggleDiet !== 'function') return;
    nmcToggleDiet(diet, 'sheet', !!on);
    const q = typeof nmQuiz !== 'undefined' ? nmQuiz : null;
    if (!q) return;
    ((typeof nmRoot === 'function' && nmRoot()) || document).querySelectorAll('.nml-pics-slot').forEach(box => {
        const slot = box.getAttribute('data-slot');
        const ids = new Map(nmlPicOpts(q, slot).map(x => [x.o, x.id]));
        box.querySelectorAll('.nml-pic.on').forEach(b => {
            const o = b.getAttribute('data-opt');
            const more = b.querySelector('.nml-pic-more');
            if (more) more.outerHTML = nmlPicGramsHtml(q, slot, o);
            const pic = b.querySelector('.nmp-pic');
            if (pic && ids.get(o)) pic.outerHTML = nmpPicHtml(ids.get(o), { still: true });
        });
        nmlSeedsRefresh(q, slot, box);
    });
}
// each question sits right after the first picked card it is about (seeds / a protein drink)
function nmlSeedsRefresh(q, slot, box) {
    box.querySelectorAll('.nml-seeds').forEach(x => x.remove());
    [nmlSeedsHtml, nmlPowderHtml].forEach(fn => {
        const first = [...box.querySelectorAll('.nml-pic.on')].find(b => fn(q, slot, b.getAttribute('data-opt')));
        if (first) first.insertAdjacentHTML('afterend', fn(q, slot, first.getAttribute('data-opt')));
    });
}
function nmlPicsOn(q) { return !!q && nmlPicSlots(q).length > 0; }
// what was picked and is still offered
function nmlPicked(q, slot) {
    const arr = q && q.pics && Array.isArray(q.pics[slot]) ? q.pics[slot] : [];
    if (!arr.length) return [];
    const offered = nmlPicOpts(q, slot).map(x => x.o);
    return arr.filter(o => offered.includes(o)).slice(0, NML_PIC_MAX);
}
function nmlPicsHtml(q) {
    return `<h3 class="nm-step-title">${nmEsc(t('nm_q_pics_title'))}</h3>
        ${nmlPicSlots(q).map(slot => {
            const on = nmlPicked(q, slot);
            const full = on.length >= NML_PIC_MAX;
            let seedsAsked = false, powderAsked = false;
            return `<div class="nml-pics-slot" data-slot="${slot}">
                <div class="nml-pics-head"><span class="nm-slot-name">${nmEsc(nmSlotName(slot))}</span><span class="nml-pics-max">${nmEsc(t('nm_pics_up_to').replace('{n}', nmFmt(NML_PIC_MAX)))}</span></div>
                <div class="nml-pics" role="group" aria-label="${nmEsc(nmSlotName(slot))}">${nmlPicOpts(q, slot).map(({ o, id }) => {
                    const sel = on.includes(o);
                    const ik = nmItemKey(q.plan, slot, o);
                    const name = (typeof nmcTitle === 'function' && nmcTitle(ik)) || nmOptText(q.plan, slot, o, true);
                    const lock = full && !sel;
                    return `<button type="button" class="nml-pic${sel ? ' on' : ''}${lock ? ' is-locked' : ''}" aria-pressed="${sel}"${lock ? ' aria-disabled="true"' : ''} data-opt="${o}" onclick="nmlPicToggle('${slot}', '${o}')">
                        ${nmpPicHtml(id, { still: true })}
                        <span class="nml-pic-body"><span class="nml-pic-name">${nmEsc(name)}</span>${sel ? nmlPicGramsHtml(q, slot, o) : ''}</span>
                        <span class="nml-pic-check" aria-hidden="true">${NML_CHECK}</span>
                    </button>${sel && !seedsAsked && (seedsAsked = !!nmlSeedsHtml(q, slot, o)) ? nmlSeedsHtml(q, slot, o) : ''}${sel && !powderAsked && (powderAsked = !!nmlPowderHtml(q, slot, o)) ? nmlPowderHtml(q, slot, o) : ''}`;
                }).join('')}</div>
            </div>`;
        }).join('')}`;
}
// a tap picks / lets go. Once the group is full the other pictures are locked (her 12-25):
// to swap, tap a picked one again to free its place; a tap on a locked one only nudges the picked ones
function nmlPicToggle(slot, opt) {
    const q = typeof nmQuiz !== 'undefined' ? nmQuiz : null;
    if (!q) return;
    q.pics = q.pics || {};
    const root = (typeof nmRoot === 'function' && nmRoot()) || document;
    const box = root.querySelector(`.nml-pics-slot[data-slot="${slot}"]`);
    // the cards on the screen are the offered ones (no need to work the list out again)
    const shown = box ? [...box.querySelectorAll('.nml-pic')].map(b => b.getAttribute('data-opt')) : null;
    let arr = shown ? (Array.isArray(q.pics[slot]) ? q.pics[slot] : []).filter(o => shown.includes(o)).slice(0, NML_PIC_MAX) : nmlPicked(q, slot);
    if (arr.includes(opt)) arr = arr.filter(x => x !== opt);
    else if (arr.length >= NML_PIC_MAX) {
        if (box) box.querySelectorAll('.nml-pic.on').forEach(b => { b.classList.remove('is-nudge'); void b.offsetWidth; b.classList.add('is-nudge'); setTimeout(() => b.classList.remove('is-nudge'), 600); });
        return;
    }
    else arr.push(opt);
    q.pics[slot] = arr;
    // only the cards that changed (her 12-22: drawing every picture again on each tap got stuck)
    if (box) {
        const full = arr.length >= NML_PIC_MAX;
        box.querySelectorAll('.nml-pic').forEach(b => {
            const o = b.getAttribute('data-opt');
            const sel = arr.includes(o);
            const lock = full && !sel;
            b.classList.toggle('is-locked', lock);
            if (lock) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
            if (b.classList.contains('on') === sel) return;
            b.classList.toggle('on', sel);
            b.setAttribute('aria-pressed', String(sel));
            const body = b.querySelector('.nml-pic-body');
            const more = body && body.querySelector('.nml-pic-more');
            if (more) more.remove();
            if (sel && body) body.insertAdjacentHTML('beforeend', nmlPicGramsHtml(q, slot, o));
        });
        nmlSeedsRefresh(q, slot, box);
        if (typeof nmQuizSaveDraft === 'function') nmQuizSaveDraft();
        return;
    }
    const sc = typeof nmScroller === 'function' ? nmScroller() : null;
    const top = sc ? sc.scrollTop : 0;
    nmRenderQuiz(nmRoot());
    if (sc) sc.scrollTop = top;
}
