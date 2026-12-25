// 🌿 NOT10 Nourish+ - "Health & food" (her asks 2026-12-20: "options for gluten-free, lactose, keto (→ lower carb),
// pregnancy, PCOS... a gentle place for questions and answers... maybe consult a doctor", "not only ovaries - anything that
// can confuse the nutrition", "search everything"). Her decisions: inside Nourish+; what is marked is saved ON THIS DEVICE
// ONLY (never sent to the server - so NOT in SYNC_LS_KEYS); "lower carb" instead of full keto; a doctor line everywhere;
// pregnancy and breastfeeding = no weight-loss menu (no 1,300 / 1,500 - a balanced 2,000 or a number set with a doctor);
// questions to take to the doctor saved as a PDF; this week's menu + shopping list as a PDF. NO AI menu.
// The information is general (checked 2026-12-20 against public health sources) and never replaces medical advice.

// ---------- what is saved (this device only, per user) ----------
function nmcKey() { return `weekwise_nm_care_${typeof currentUserId !== 'undefined' && currentUserId ? currentUserId : 'x'}`; }
function nmcSavedState() {
    let st = null;
    try { st = JSON.parse(localStorage.getItem(nmcKey()) || 'null'); } catch { st = null; }
    st = st && typeof st === 'object' ? st : {};
    const arr = v => (Array.isArray(v) ? v.filter(x => typeof x === 'string') : []);
    return { c: arr(st.c), d: arr(st.d), q: arr(st.q), own: arr(st.own).map(x => x.slice(0, 200)) };
}
// ✏️ in the questionnaire the diets and pregnancy are a draft (nmQuiz.careDraft = { c, d }) - saved only when it is finished
// (nmcCommitDraft), so the menu outside the questionnaire does not change before that (her report 2026-12-22)
function nmcInQuiz() { return typeof nmQuizOnScreen === 'function' && nmQuizOnScreen(); }
function nmcState() {
    const st = nmcSavedState();
    if (nmcInQuiz() && nmQuiz.careDraft) { st.c = nmQuiz.careDraft.c.slice(); st.d = nmQuiz.careDraft.d.slice(); }
    return st;
}
function nmcSave(st) {
    if (nmcInQuiz()) { nmQuiz.careDraft = { c: st.c.slice(), d: st.d.slice() }; if (typeof nmQuizSaveDraft === 'function') nmQuizSaveDraft(); return; }
    try { localStorage.setItem(nmcKey(), JSON.stringify(st)); } catch { /* private mode - nothing to keep */ }
}
function nmcCommitDraft(q) {
    const d = q && q.careDraft;
    if (!d || !Array.isArray(d.c) || !Array.isArray(d.d)) return;
    const st = nmcSavedState();
    st.c = d.c.filter(x => typeof x === 'string');
    st.d = d.d.filter(x => typeof x === 'string');
    try { localStorage.setItem(nmcKey(), JSON.stringify(st)); } catch { /* private mode - nothing to keep */ }
}

// ---------- menu adjustments ----------
// order = the order the swaps run (lower carb first, then steady sugar, vegetarian, and gluten-free / lactose-free last,
// so a celiac-safe or lactose-free version always wins)
// 🌱 vegan (her ask 2026-12-21: "why is there no vegan here?") - everything vegetarian swaps, and also eggs / dairy / honey
const NMC_DIETS = [['gf', '🍞'], ['lf', '🥛'], ['lowgi', '🍎'], ['lowcarb', '🥗'], ['veg', '🥦'], ['vegan', '🌱']];
// 'noseeds' (her ask 2026-12-25: "if someone wants it without seeds - ask and swap") is not a diet chip: it is asked in the
// pictures step, next to a picked meal that has seeds, and swaps them for the same calories of almonds / nuts. Last, so it
// also catches the seeds that another swap brought
// 'powder' (her pick 2026-12-25: "כאבקת חלבון אם מישהו רוצה במקום"): also asked in the pictures step, next to a picked
// protein drink – a ready drink, or a portion of protein powder in a shaker
const NMC_ORDER = ['lowcarb', 'lowgi', 'veg', 'vegan', 'gf', 'lf', 'powder', 'noseeds'];
const NMC_SEEDS = ['chia_flax', 'lk_seeds', 'nuts_seeds'];
const NMC_DRINKS = ['protein_drink', 'lf_protein_drink', 'plant_protein_drink'];
// a swap by these changes what the meal is (its name is then built from what is on the plate - nmcTitle)
const NMC_MAJOR = ['lowcarb', 'veg', 'vegan'];
// ingredient → [[new ingredient, quantity × factor, unit (default: the same)]], or a function (quantity, unit) → the final
// items (null = stays). Calories stay close. The line under a meal shows what is on the plate in grams
// (nmcGramsHtml); when the meal itself changed, its name and text are built from that (nmcTitle / nmcPlain)
// "Lower carb" = only real, filling food (her asks 2026-12-21: "what is cauliflower rice? delete it" + "low-carb bread never
// fills you up - delete it, and change what is needed"): half the rice / pasta / potato, with green vegetables and a little
// olive oil next to it; bread, pita or a tortilla - half (one whole-grain slice instead of two) and an egg next to it
const nmcHalfCarb = (veg, oil) => (q, u) => [[null, q / 2, u], ['green_veg', q * veg, 'pcs'], ['olive_oil', q * oil, 'tsp']];
// min = from how many it is halved (slices: two; a pita / tortilla: one); less → one whole-grain slice, or stays
const nmcHalfBread = (to, min) => (q, u) => (q >= min
    ? [[to, q / 2, u], ['eggs', Math.max(1, Math.round(q / 2)), 'pcs']]
    : to === 'whole_bread' ? [[to, q, u]] : null);
const NMC_SWAPS = {
    lowcarb: {
        // per gram of dry rice / quinoa / couscous / pasta (~3.6 kcal): half of it ≈ green vegetables + olive oil
        rice_quinoa: nmcHalfCarb(1 / 60, 1 / 36), rice_couscous_sweet_potato: nmcHalfCarb(1 / 60, 1 / 36), pasta: nmcHalfCarb(1 / 60, 1 / 36),
        // per potato (~130 kcal) / sweet potato (~100 kcal) / gram of mash (~1 kcal)
        potato: nmcHalfCarb(0.5, 1.1), sweet_potato: nmcHalfCarb(0.5, 0.8), mash: nmcHalfCarb(1 / 320, 1 / 105),
        bread: nmcHalfBread('whole_bread', 2), spelt_bread: nmcHalfBread('spelt_bread', 2),
        spelt_pita: nmcHalfBread('spelt_pita', 1), tortilla: nmcHalfBread('tortilla', 1),
        granola: [['nuts_seeds', 0.75]],
        // what can come from "what do you like" (nm-likes.js)
        rice: nmcHalfCarb(1 / 60, 1 / 36), quinoa: nmcHalfCarb(1 / 60, 1 / 36), couscous: nmcHalfCarb(1 / 60, 1 / 36),
    },
    lowgi: {
        bread: [['whole_bread', 1]], rice_quinoa: [['brown_rice_quinoa', 1]], rice_couscous_sweet_potato: [['brown_rice_quinoa', 1]],
        cereal: [['nosugar_cereal', 1]], jam: [['nosugar_jam', 1]], rice_cakes: [['whole_crispbread', 1]], potato: [['sweet_potato', 1]],
        rice: [['brown_rice_quinoa', 1]], couscous: [['brown_rice_quinoa', 1]], mash: [['sweet_potato', 0.01, 'pcs']],
        // her ask 2026-12-25: "a cookie with steady sugar? maybe a cookie without sugar"
        cookie: [['nosugar_cookie', 1]],
    },
    veg: {
        chicken: [['tofu', 1]], tuna_or_chicken: [['tofu', 1]], salmon: [['tofu', 1]], fish: [['tofu', 1]],
        tuna_can: [['chickpeas', 100, 'g']], tuna_cheese_muffin: [['cheese_muffin', 1]],
        lean_beef: [['tofu', 1]], white_fish: [['tofu', 1]], lean_beef_tofu: [['tofu', 1]], lk_tuna: [['chickpeas', 0.7]],
    },
    // eggs → tofu (50 g for each egg, about the same calories), white cheese → hummus (same calories), yellow cheese → vegan cheese
    vegan: {
        chicken: [['tofu', 1]], tuna_or_chicken: [['tofu', 1]], salmon: [['tofu', 1]], fish: [['tofu', 1]], lean_beef: [['tofu', 1]],
        white_fish: [['tofu', 1]], lean_beef_tofu: [['tofu', 1]], tuna_can: [['chickpeas', 100, 'g']], lk_tuna: [['chickpeas', 0.7]],
        tuna_cheese_muffin: [['chickpeas', 60, 'g']], cheese_muffin: [['chickpeas', 60, 'g']],
        eggs: [['tofu', 50, 'g']], soft_cheese: [['hummus', 0.4]], lf_soft_cheese: [['hummus', 0.4]],
        yellow_cheese: [['vegan_cheese', 1]], cheese28: [['vegan_cheese', 1]],
        protein_yogurt: [['soy_yogurt', 1]], lf_yogurt: [['soy_yogurt', 1]], protein_pudding: [['soy_pudding', 1]], lf_pudding: [['soy_pudding', 1]],
        milk: [['plant_milk', 1]], lf_milk: [['plant_milk', 1]], honey_silan: [['silan', 1]], light_mayo_tahini: [['tahini', 0.5]],
        protein_bar: [['vegan_bar', 1]],
        // the new snacks (2026-12-24)
        protein_drink: [['plant_protein_drink', 1]], protein_icecream: [['popsicle', 1]],
    },
    gf: {
        bread: [['gf_bread', 1]], whole_bread: [['gf_bread', 1]], spelt_bread: [['gf_bread', 1]],
        spelt_pita: [['gf_pita', 1]], tortilla: [['gf_tortilla', 1]],
        granola: [['gf_granola', 1]], oats: [['gf_oats', 1]], cereal: [['gf_cereal', 1]], nosugar_cereal: [['gf_cereal', 1]],
        pasta: [['gf_pasta', 1]], cookie: [['gf_cookie', 1]], nosugar_cookie: [['gf_cookie', 1]], protein_bar: [['gf_protein_bar', 1]],
        rice_couscous_sweet_potato: [['rice_quinoa', 1]], tuna_cheese_muffin: [['gf_muffin', 1]], cheese_muffin: [['gf_muffin', 1]],
        couscous: [['rice', 1]],
    },
    lf: { milk: [['lf_milk', 1]], protein_yogurt: [['lf_yogurt', 1]], protein_pudding: [['lf_pudding', 1]], soft_cheese: [['lf_soft_cheese', 1]], protein_drink: [['lf_protein_drink', 1]], protein_icecream: [['popsicle', 1]] },
    // a teaspoon of chia / flax (~20 kcal) = 3 almonds; liked seeds / nuts and seeds = the same calories of nuts
    noseeds: { chia_flax: [['almonds', 3, 'pcs']], lk_seeds: [['lk_nuts', 0.8]], nuts_seeds: [['lk_nuts', 1]] },
    // one ready drink = a portion of powder (about 30 g, ~24 g protein) shaken with cold water
    powder: { protein_drink: [['protein_powder', 30, 'g']], lf_protein_drink: [['protein_powder', 30, 'g']], plant_protein_drink: [['plant_protein_powder', 30, 'g']] },
};
// the new ingredients in the shopping list groups
[['grains', ['gf_bread', 'gf_pita', 'gf_tortilla', 'gf_granola', 'gf_oats', 'gf_cereal', 'gf_pasta', 'whole_bread', 'brown_rice_quinoa', 'nosugar_cereal', 'whole_crispbread', 'rice', 'quinoa', 'couscous']],
    ['dairy', ['lf_milk', 'lf_yogurt', 'lf_pudding', 'lf_soft_cheese', 'soy_yogurt', 'soy_pudding', 'plant_milk', 'vegan_cheese']],
    ['produce', ['sweet_potato', 'mash', 'lk_corn', 'lk_tomato', 'lk_cucumber', 'lk_pepper', 'lk_carrot', 'lk_leaves',
        'lk_broccoli', 'lk_cauliflower', 'lk_zucchini', 'lk_eggplant', 'lk_mushrooms']],
    ['protein', ['chickpeas', 'cheese_muffin', 'gf_muffin', 'lean_beef', 'white_fish', 'lk_tuna', 'lk_beans', 'lk_edamame']],
    ['grains', ['lk_buckwheat']],
    ['pantry', ['nosugar_jam', 'nuts_seeds', 'silan', 'lk_nuts', 'lk_almond_butter', 'lk_olives', 'lk_seeds', 'protein_powder', 'plant_protein_powder']],
    ['other', ['gf_cookie', 'nosugar_cookie', 'gf_protein_bar', 'vegan_bar']]].forEach(([g, list]) => {
    if (typeof NEW_ME_SHOP_GROUPS !== 'undefined' && NEW_ME_SHOP_GROUPS[g]) list.forEach(x => { if (!NEW_ME_SHOP_GROUPS[g].includes(x)) NEW_ME_SHOP_GROUPS[g].push(x); });
});
function nmcDietOn(id) { return nmcState().d.includes(id); }
// does this meal have seeds (before "without seeds")? - then the pictures step asks
function nmcHasSeeds(key) {
    const ings = typeof NEW_ME_INGREDIENTS !== 'undefined' && NEW_ME_INGREDIENTS[key];
    if (!ings || !ings.length) return false;
    const d = nmcState().d.filter(x => x !== 'noseeds');
    return ings.some(([ing, q, u]) => nmcSwapOne(ing, q, u, d, key).items.some(([i]) => NMC_SEEDS.includes(i)));
}
// a protein drink in this meal (before "powder")? - then the pictures step asks: ready drink or powder
function nmcHasDrink(key) {
    const ings = typeof NEW_ME_INGREDIENTS !== 'undefined' && NEW_ME_INGREDIENTS[key];
    if (!ings || !ings.length) return false;
    const d = nmcState().d.filter(x => x !== 'powder');
    return ings.some(([ing, q, u]) => nmcSwapOne(ing, q, u, d, key).items.some(([i]) => NMC_DRINKS.includes(i)));
}
function nmcPowderOn() { return nmcDietOn('powder'); }
function nmcDietName(id) { return t('nmc_diet_' + id); }
function nmcDietIcon(id) { const d = NMC_DIETS.find(x => x[0] === id); return d ? d[1] : ''; }
// one ingredient through all the swaps that are on; by = the last adjustment that changed it (its icon goes next to the note).
// First what is liked (nm-likes.js, same calories - seed = the option key, so two likes spread between meals), then the
// diets, so a gluten-free / lactose-free / vegetarian version always wins
// major = the meal itself changed (another protein / carb / fat, or a vegetarian / vegan / lower-carb version) - not just
// a gluten-free bread or the vegetables that are liked. named = what replaced it is named in a built title (not the liked
// vegetables, which keep the general name)
function nmcSwapOne(ing, qty, unit, diets, seed) {
    let items = [[ing, qty, unit]], by = null, liked = false, major = false, named = false;
    const like = typeof nmlSwap === 'function' ? nmlSwap(ing, qty, unit, seed) : null;
    if (like) { items = like.items; by = 'like'; liked = true; major = !!like.major; named = major || !!like.named; }
    NMC_ORDER.forEach(f => {
        if (!diets.includes(f)) return;
        const map = NMC_SWAPS[f];
        items = items.flatMap(([i, q, u]) => {
            const fn = typeof map[i] === 'function';
            const s = fn ? map[i](q, u) : map[i];
            if (!s) return [[i, q, u]];
            by = f;
            named = true;
            if (NMC_MAJOR.includes(f)) major = true;
            // a function gives the final amounts (null = the same ingredient)
            return fn ? s.map(([ni, nq, nu]) => [ni || i, nq, nu || u]) : s.map(([ni, fac, nu]) => [ni, q * fac, nu || u]);
        });
    });
    return { items, by, liked, major, named };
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
    chicken: 'meat', lean_beef_tofu: 'meat', coffee: 'coffee', lean_beef: 'meat', white_fish: 'fish', lk_tuna: 'tuna',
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

// ---------- the line under a meal: what is on the plate in grams, and the pregnancy notes ----------
// (her asks 2026-12-21: "half an avocado is not clear - things to weigh, everything in grams" + "I did not pick salmon").
// What comes only from "what do you like" (a vegetable, a nut...) is named by its chip (lk_<id> → nml_<id>)
function nmIngLabel(ing) { return /^lk_/.test(ing) ? t('nml_' + ing.slice(3)) : t('nm_ing_' + ing); }
function nmcIngName(ing) { return nmIngLabel(ing).replace(/\s*[(（][^)）]*[)）]\s*$/, ''); }
// The replaced item sits mid-sentence, so it starts with a small letter (German nouns stay capitalized)
function nmcLc(s) {
    const lang = typeof currentLang !== 'undefined' ? currentLang : 'en';
    return lang !== 'de' && /^\p{Lu}(?!\p{Lu})/u.test(s) ? s.charAt(0).toLocaleLowerCase(lang) + s.slice(1) : s;
}
// grams of one unit: pcs = one piece / slice / portion, tsp = one teaspoon. Grains are kept dry in the data (that is what is
// bought) and shown cooked (that is what is weighed on the plate). Eggs and packaged things (a yogurt cup, a bar) keep the count
const NMC_PCS_G = {
    bread: 30, spelt_bread: 30, whole_bread: 30, gf_bread: 30, tortilla: 60, gf_tortilla: 45,
    spelt_pita: 40, gf_pita: 40, rice_cakes: 9, whole_crispbread: 10, tomatoes: 120, cucumber: 120, bell_pepper: 150,
    salad_veg: 150, green_veg: 150, root_veg: 150, baby_greens: 30, tomato_sauce: 100, potato: 150, sweet_potato: 130,
    avocado: 140, tuna_can: 110, apple_pear: 150, fruit: 130, medjool_date: 24, almonds: 1.2, walnuts_almonds: 1.8,
};
const NMC_TSP_G = { olive_oil: 4.5, tahini: 5, peanut_butter: 5, honey_silan: 7, silan: 7, jam: 7, nosugar_jam: 7, chia_flax: 4, spread: 5, guacamole_tahini: 5, light_mayo_tahini: 5 };
const NMC_COOKED = { rice_quinoa: 2.9, rice_couscous_sweet_potato: 2.9, quinoa_lentils: 2.9, lentils: 2.9, brown_rice_quinoa: 2.7, rice: 2.9, quinoa: 3, couscous: 3, lk_buckwheat: 3, pasta: 2.3, gf_pasta: 2.3 };
function nmcGramsTxt(g) { return g < 10 ? `${nmFmt(Math.max(1, Math.round(g)))} ${t('nm_unit_g')}` : nmFmtQty(g, 'g'); }
function nmcAmount(ing, qty, unit) {
    if (unit === 'ml') return nmFmtQty(qty, 'ml');
    const g = unit === 'g' ? qty : unit === 'tsp' ? qty * (NMC_TSP_G[ing] || 5) : NMC_PCS_G[ing] ? qty * NMC_PCS_G[ing] : 0;
    if (!g) return `×${nmFrac(qty)}`;
    return NMC_COOKED[ing] ? t('nmc_g_cooked').replace('{qty}', nmcGramsTxt(g * NMC_COOKED[ing])) : nmcGramsTxt(g);
}
// grams of protein in one unit as the menu counts it (per g / ml / piece / tsp) - so a meal that changed (chicken → eggs,
// cheese → hummus) shows, and writes to the food log, the protein that is really on the plate. Unknown on either side → no change
const NMC_PROT = {
    chicken: 0.31, tuna_or_chicken: 0.28, salmon: 0.22, fish: 0.2, white_fish: 0.2, tofu: 0.13, lean_beef_tofu: 0.22, lean_beef: 0.26,
    tuna_can: 25, lk_tuna: 0.25, eggs: 6.3, soft_cheese: 0.1, lf_soft_cheese: 0.1, yellow_cheese: 0.3, cheese28: 0.25, vegan_cheese: 0.01,
    protein_yogurt: 20, lf_yogurt: 20, soy_yogurt: 6, protein_pudding: 20, lf_pudding: 20, soy_pudding: 4, protein_bar: 15, vegan_bar: 12,
    milk: 0.033, lf_milk: 0.033, plant_milk: 0.03, chickpeas: 0.09, hummus: 0.08, lk_beans: 0.08, lk_edamame: 0.11,
    rice_quinoa: 0.09, rice_couscous_sweet_potato: 0.08, quinoa_lentils: 0.18, pasta: 0.12, potato: 3, rice: 0.07, quinoa: 0.14,
    mash: 0.02, sweet_potato: 2, couscous: 0.13, lk_buckwheat: 0.13, lk_corn: 0.033, green_veg: 3, olive_oil: 0,
    bread: 2.7, whole_bread: 3.5, spelt_bread: 3, spelt_pita: 4, tortilla: 5,
    avocado: 0.02, tahini: 0.17, peanut_butter: 0.25, lk_almond_butter: 0.21, lk_nuts: 0.2, lk_olives: 0.01, lk_seeds: 0.2,
    almonds: 0.25, walnuts_almonds: 0.3, chia_flax: 0.7,
    protein_drink: 25, lf_protein_drink: 25, plant_protein_drink: 20, protein_icecream: 12, popcorn: 0.12, peanut_puffs: 0.15,
    protein_powder: 0.8, plant_protein_powder: 0.7,
};
function nmcProteinDelta(key) {
    const ings = typeof NEW_ME_INGREDIENTS !== 'undefined' && NEW_ME_INGREDIENTS[key];
    if (!ings || !ings.length) return 0;
    const d = nmcState().d;
    let delta = 0;
    ings.forEach(([ing, q0, unit]) => {
        const r = nmcSwapOne(ing, q0, unit, d, key);
        if (!r.by || NMC_PROT[ing] == null || r.items.some(([i]) => NMC_PROT[i] == null)) return;
        delta += r.items.reduce((a, [i, q]) => a + q * NMC_PROT[i], 0) - q0 * NMC_PROT[ing];
    });
    return delta;
}
// one option after the likes and the diets: [{ from, items: [[ing, qty, unit]], major }]
function nmcParts(key) {
    const ings = typeof NEW_ME_INGREDIENTS !== 'undefined' && NEW_ME_INGREDIENTS[key];
    if (!ings || !ings.length) return [];
    const d = nmcState().d;
    // one drawing asks for the same meal many times (its name, its picture, its grams) - kept until that drawing ends (12-22)
    if (!nmcPartsMemo) { nmcPartsMemo = new Map(); Promise.resolve().then(() => { nmcPartsMemo = null; }); }
    const mk = key + '|' + d.join(',') + '|' + (typeof nmlState === 'function' ? JSON.stringify(nmlState()) : '');
    let out = nmcPartsMemo.get(mk);
    if (!out) {
        out = ings.map(([ing, q0, unit]) => { const r = nmcSwapOne(ing, q0, unit, d, key); return { from: ing, items: r.items, major: r.major, named: r.named }; });
        nmcPartsMemo.set(mk, out);
    }
    return out;
}
let nmcPartsMemo = null;
// the same ingredient twice in one meal (oil in two places) → one line
function nmcFlat(key) {
    const out = [];
    nmcParts(key).forEach(p => p.items.forEach(([ing, qty, unit]) => {
        const x = out.find(o => o.ing === ing && o.unit === unit);
        if (x) x.qty += qty; else out.push({ ing, qty, unit });
    }));
    return out;
}
function nmcMajor(key) { return nmcParts(key).some(p => p.major); }
// the name of a meal that changed: what is on the plate (up to 3 things, without the oil / spices / spread)
const NMC_MINOR = ['olive_oil', 'coffee', 'honey_silan', 'silan', 'jam', 'nosugar_jam', 'spread', 'chia_flax', 'light_mayo_tahini', 'guacamole_tahini', 'baby_greens', 'tomato_sauce', 'tahini'];
function nmcTitle(key) {
    const parts = nmcParts(key);
    if (!parts.some(p => p.major)) return null;
    const names = [];
    parts.forEach(p => {
        if (NMC_MINOR.includes(p.from)) return;
        (p.named ? p.items.filter(i => !NMC_MINOR.includes(i[0])).map(i => nmcIngName(i[0])) : [nmcIngName(p.from)])
            .forEach(n => { if (n && !names.includes(n)) names.push(n); });
    });
    return names.slice(0, 3).map((n, i) => (i ? nmcLc(n) : n)).join(' + ') || null;
}
// the text of a meal that changed (and the ✍️ / PDF / share text): "Tofu 120 g · Quinoa 130 g cooked · …"
function nmcPlain(key) { return nmcFlat(key).map(x => `${nmcIngName(x.ing)} ${nmcAmount(x.ing, x.qty, x.unit)}`).join(' · '); }
function nmcGramsHtml(key) {
    const flat = nmcFlat(key);
    if (!flat.length) return '';
    return `<span class="nmc-grams"><span class="nmc-g-ic" aria-hidden="true">⚖️</span><span class="nmc-g-list">${flat.map(x => `<span class="nmc-g-it">${nmEsc(nmcIngName(x.ing))}&nbsp;<bdi>${nmEsc(nmcAmount(x.ing, x.qty, x.unit))}</bdi></span>`).join('<span class="nmc-g-sep" aria-hidden="true"> · </span>')}</span></span>`;
}
function nmcNoteHtml(key) {
    const flat = nmcFlat(key);
    if (!flat.length) return '';
    const st = nmcState();
    const lines = [];
    if (st.c.includes('preg') || st.c.includes('bf')) {
        const notes = [...new Set(flat.map(x => NMC_PREG_NOTES[x.ing]).filter(Boolean))];
        if (notes.length) lines.push(`<span class="nmc-note-line is-preg"><span class="nmc-note-ic" aria-hidden="true">💗</span><span>${nmEsc(notes.map(k => t('nmc_pn_' + k)).join(' · '))}</span></span>`);
    }
    return `<span class="nmc-note">${nmcGramsHtml(key)}${lines.join('')}</span>`;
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
            const txt = nmcPlain(key);
            if (txt) notes.set(nmItemShort(it), txt);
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
        return `<h3>${nmEsc(t('nm_shop_group_' + g))}</h3><ul class="check">${list.map(x => `<li><span class="box"></span> ${nmEsc(nmIngLabel(x.ing))} – <bdi>${nmEsc(nmFmtQty(x.qty, x.unit))}</bdi></li>`).join('')}</ul>`;
    }).join('') + (aiLines.length ? `<ul class="check">${aiLines.map(l => `<li><span class="box"></span> ${nmEsc(l)}</li>`).join('')}</ul>` : '');
    const diets = NMC_DIETS.filter(([id]) => st.d.includes(id)).map(([id]) => nmcDietName(id));
    const noteList = [...notes.entries()];
    const sub = `${nmShortDate(today)} – ${nmShortDate(nmAddDays(today, 6))}`;
    const body = `<table class="wk"><thead>${head}</thead><tbody>${rows}</tbody></table>
        ${diets.length ? `<h2>${nmEsc(t('nmc_diet_title'))}: ${nmEsc(diets.join(' · '))}</h2>` : ''}
        ${noteList.length ? `<h2>${nmEsc(t('nmc_g_title'))}</h2>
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
