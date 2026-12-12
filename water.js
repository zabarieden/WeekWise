// 💧 water.js - מעקב מים, סבב 2026-11-26 (בחירותיה: 1-13)
// 1 היעד נשמר בחשבון (user_premium.water_prefs) · 2 הכוסות שלי · 3 ביטול מהיר · 4 תזכורת לפי הקצב (send-due-reminders)
// 5 יעד מומלץ (משקל + יום אימון) · 6 סוגי משקאות - כולם נספרים ליעד, ומשקה עם קלוריות נרשם גם במעקב הארוחות
// 7 גרף שבוע · 8 האגם (בחירתה: 9 "אגם מלמעלה") במקום פס ההתקדמות · 9 טבלה לפי חודשים + פעם בחודש "המים של החודש"
// 10 מ״ל / אונקיות · 11 המים בסיכום הבוקר והערב (send-due-reminders) · 12 המפל בחדר הסודי (secret-places.js)
// 13 כוס מים אחרי אימון. נטען אחרי app.js ו-home.js ומחליף את פונקציות המים שלהם

// סוגי משקאות: קלוריות וחלבון ל-100 מ״ל (הערכה). 'other' - שם וקלוריות שכותבים לבד
// ☕ קפה על בסיס מים / על בסיס חלב (לפי בקשה מפורשת, 2026-12-02: "לבסיס חלב בסיס מים וגם קלוריות לוודא שזה נכון"):
// שחור / אמריקנו / נמס במים ≈ 1–2 קק״ל; הפוך / לאטה עם חלב 3% ≈ 45–54 קק״ל ל-100 מ״ל (טבלאות
// ערכים תזונתיים) - 50, וחלבון ≈ 2.9 (חלב 3% = 60 קק״ל ו-3.3 ג׳ חלבון). קודם היה 25 - חצי מהנכון
const WATER_DRINKS = [
    { k: 'water', ic: '💧', kcal: 0 }, { k: 'sparkling', ic: '🫧', kcal: 0 }, { k: 'tea', ic: '🍵', kcal: 0 },
    { k: 'coffee', ic: '☕', kcal: 2 }, { k: 'coffee_milk', ic: '☕', kcal: 50, p: 2.9 }, { k: 'milk', ic: '🥛', kcal: 60, p: 3.3 },
    { k: 'plant_milk', ic: '🌾', kcal: 35, p: 1 }, { k: 'juice', ic: '🧃', kcal: 45 }, { k: 'soda', ic: '🥤', kcal: 42 },
    { k: 'diet_soda', ic: '🥤', kcal: 0 }, { k: 'iced_tea', ic: '🧊', kcal: 30 }, { k: 'smoothie', ic: '🫐', kcal: 60, p: 1 },
    { k: 'cocoa', ic: '🍫', kcal: 80, p: 3 }, { k: 'soup', ic: '🍲', kcal: 35, p: 1.5 }, { k: 'sports', ic: '⚡', kcal: 25 },
    { k: 'coconut', ic: '🥥', kcal: 20 }, { k: 'other', ic: '✏️', kcal: null },
];
const WATER_OZ = 29.5735;
const WATER_PREFS_KEY = () => `weekwise_water_prefs_${currentUserId || 'x'}`;
let waterPrefs = null;
let waterPrefsFromServer = false;
let waterDrink = 'water';
let waterOther = { name: '', kcal: '' };

function waterEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function waterDefaults() {
    let legacy = 0;
    try { legacy = parseInt(localStorage.getItem(`weekwise_water_goal_${currentUserId}`)) || 0; } catch {}
    return { goal: legacy || 2000, cups: [], unit: 'ml', remind: { on: false, from: '08:00', to: '22:00' } };
}
function waterClean(p) {
    const d = waterDefaults();
    const o = { ...d, ...(p && typeof p === 'object' ? p : {}) };
    o.goal = Math.min(10000, Math.max(250, parseInt(o.goal) || d.goal));
    o.cups = Array.isArray(o.cups) ? o.cups.filter(c => c && c.ml > 0).slice(0, 8).map(c => ({ n: String(c.n || '').slice(0, 30), ml: Math.min(3000, Math.round(c.ml)) })) : [];
    o.unit = o.unit === 'oz' ? 'oz' : 'ml';
    const r = o.remind && typeof o.remind === 'object' ? o.remind : {};
    const okT = v => /^([01]\d|2[0-3]):[0-5]\d$/.test(v || '');
    o.remind = { on: !!r.on, from: okT(r.from) ? r.from : '08:00', to: okT(r.to) ? r.to : '22:00' };
    // 🍶 בקבוק במקום כוסות (בקשה מפורשת 2026-12-01): היעד בבקבוקים בגודל של הבקבוק שלי
    const b = o.bottle && typeof o.bottle === 'object' ? o.bottle : {};
    o.bottle = { on: !!b.on, ml: Math.min(3000, Math.max(100, Math.round(Number(b.ml) || 750))) };
    // 💧 "איך הולך?" אחרי שבוע - התשובה והתאריך ("great:2026-12-01"), נשאל פעם אחת
    o.checkin = typeof o.checkin === 'string' ? o.checkin.slice(0, 40) : '';
    // ✦ ה"חדש" של היום השלישי ("yes:2026-12-03" / "no:…" / "had" = כבר רשמו מים) - פעם אחת
    o.invite = typeof o.invite === 'string' ? o.invite.slice(0, 40) : '';
    // 💧 השאלון (waterQuizCalc): התשובות והיעד שיצא - נשמר בחשבון עד שממלאים שוב
    const qz = o.quiz && typeof o.quiz === 'object' ? o.quiz : null;
    o.quiz = qz && Number(qz.ml) > 0 ? {
        kg: Math.round(Number(qz.kg) * 10) / 10 || 0,
        move: [0, 1, 2, 3].includes(Number(qz.move)) ? Number(qz.move) : 0,
        heat: !!qz.heat,
        preg: [0, 1, 2].includes(Number(qz.preg)) ? Number(qz.preg) : 0,
        ml: Math.min(5000, Math.max(1500, Math.round(Number(qz.ml)))),
        at: String(qz.at || '').slice(0, 10),
    } : null;
    return o;
}
// 🍶 ההגדרות שמורות לכל משתמש. נקראו לפני שהיה ידוע מי מחובר (או אחרי החלפת חשבון) - קוראים שוב את של המשתמש הנכון.
// בלי זה, בחיבור חלש (בלי תשובה מהשרת) נשארו ברירות המחדל - כוסות במקום הבקבוקים (בקשתה 2026-12-12)
let waterPrefsFor = null;
function waterP() {
    const k = WATER_PREFS_KEY();
    if (waterPrefs && waterPrefsFor !== k) { waterPrefs = null; waterPrefsFromServer = false; }
    if (!waterPrefs) { waterPrefsFor = k; try { waterPrefs = waterClean(JSON.parse(localStorage.getItem(WATER_PREFS_KEY()) || 'null')); } catch { waterPrefs = waterClean(null); } }
    return waterPrefs;
}
async function waterLoadPrefs() {
    if (!supabaseClient || !currentUserId || waterPrefsFromServer) return waterP();
    try {
        const { data, error } = await supabaseClient.from('user_premium').select('water_prefs').eq('user_id', currentUserId).maybeSingle();
        if (error) return waterP();
        waterPrefsFromServer = true;
        if (data && data.water_prefs) {
            waterPrefs = waterClean(data.water_prefs);
            waterPrefsFor = WATER_PREFS_KEY();
            try { localStorage.setItem(WATER_PREFS_KEY(), JSON.stringify(waterPrefs)); } catch {}
        } else {
            // פעם ראשונה: היעד שנשמר עד היום רק במכשיר עובר לחשבון
            waterPrefs = waterClean(waterP());
            await waterSavePrefs({});
        }
    } catch {}
    return waterP();
}
async function waterSavePrefs(patch) {
    waterPrefs = waterClean({ ...waterP(), ...patch });
    try { localStorage.setItem(WATER_PREFS_KEY(), JSON.stringify(waterPrefs)); } catch {}
    if (supabaseClient && currentUserId) {
        await supabaseClient.from('user_premium').upsert({ user_id: currentUserId, username: currentUsername, water_prefs: waterPrefs }, { onConflict: 'user_id' }).then(() => {}, () => {});
    }
}

// ---------- 10. מ״ל / אונקיות ----------
function waterUnit() { return waterP().unit; }
function waterFmt(ml, opts = {}) {
    const oz = waterUnit() === 'oz';
    const v = oz ? ml / WATER_OZ : ml;
    try {
        return new Intl.NumberFormat(currentLang, { style: 'unit', unit: oz ? 'fluid-ounce' : 'milliliter', unitDisplay: 'short', maximumFractionDigits: oz ? 1 : 0 }).format(v);
    } catch { return `${oz ? Math.round(v * 10) / 10 : Math.round(v)} ${oz ? 'fl oz' : 'ml'}`; }
}
function waterNum(ml) {
    const oz = waterUnit() === 'oz';
    const v = oz ? ml / WATER_OZ : ml;
    try { return v.toLocaleString(currentLang, { maximumFractionDigits: oz ? 1 : 0 }); } catch { return String(Math.round(v)); }
}
function waterBig(ml) {
    // ליטרים (או אונקיות) - לסיכומים, לגרף ולטבלאות
    if (waterUnit() === 'oz') return waterFmt(ml);
    try { return new Intl.NumberFormat(currentLang, { style: 'unit', unit: 'liter', unitDisplay: 'short', maximumFractionDigits: 1 }).format(ml / 1000); } catch { return `${Math.round(ml / 100) / 10} L`; }
}
function waterUnitLabel() { return t(waterUnit() === 'oz' ? 'water_unit_oz_short' : 'water_ml_unit'); }
function waterToMl(v) { const n = parseFloat(v); if (!(n > 0)) return 0; return Math.round(waterUnit() === 'oz' ? n * WATER_OZ : n); }

// ---------- 1. היעד ----------
function getWaterDailyGoal() { return waterP().goal; }
function saveWaterDailyGoal() {
    const input = document.getElementById('water-daily-goal-input');
    const ml = waterToMl(input && input.value);
    if (!ml) return;
    waterSavePrefs({ goal: ml }).then(() => { loadWaterData(); if (typeof loadMyDayWater === 'function') loadMyDayWater(); });
}

// ---------- 6. מה שותים ----------
function waterDrinkInfo(k) { return WATER_DRINKS.find(d => d.k === k) || WATER_DRINKS[0]; }
function waterDrinkName(k) { return k === 'other' && waterOther.name ? waterOther.name : t('water_drink_' + k); }
// 6 הנפוצים גלויים, והשאר מאחורי "עוד" (נפתח לבד כשנבחר משקה מתוכם)
const WATER_DRINKS_SHORT = 6;
let waterDrinksOpen = false;
function waterDrinksHtml(scope) {
    const open = waterDrinksOpen || WATER_DRINKS.findIndex(d => d.k === waterDrink) >= WATER_DRINKS_SHORT;
    const list = open ? WATER_DRINKS : WATER_DRINKS.slice(0, WATER_DRINKS_SHORT);
    return list.map(d => `<button type="button" class="water-drink${waterDrink === d.k ? ' on' : ''}" data-water-drink="${d.k}" aria-pressed="${waterDrink === d.k}"><span aria-hidden="true">${d.ic}</span>${waterEsc(t('water_drink_' + d.k))}</button>`).join('')
        + (open ? '' : `<button type="button" class="water-drink water-drink-more" data-water-more>＋ ${waterEsc(t('water_drinks_more'))}</button>`)
        + `<div class="water-other${waterDrink === 'other' ? '' : ' hidden'}" data-scope="${scope}">
            <input type="text" maxlength="30" class="water-other-name" placeholder="${waterEsc(t('water_other_name_ph'))}" value="${waterEsc(waterOther.name)}">
            <input type="number" min="0" max="2000" inputmode="numeric" class="water-other-kcal" placeholder="${waterEsc(t('water_other_kcal_ph'))}" value="${waterEsc(waterOther.kcal)}">
        </div>`;
}
function waterBindDrinks(box) {
    if (!box) return;
    box.querySelectorAll('[data-water-drink]').forEach(b => b.addEventListener('click', () => { waterDrink = b.dataset.waterDrink; waterRenderControls(); }));
    box.querySelector('[data-water-more]')?.addEventListener('click', () => { waterDrinksOpen = true; waterRenderControls(); });
    box.querySelectorAll('.water-other-name').forEach(i => i.addEventListener('input', () => { waterOther.name = i.value.trim(); }));
    box.querySelectorAll('.water-other-kcal').forEach(i => i.addEventListener('input', () => { waterOther.kcal = i.value; }));
}

// ---------- 2. הכוסות שלי ----------
function waterCups() {
    const p = waterP();
    const oz = p.unit === 'oz';
    const list = p.cups.length ? p.cups : [{ n: t('water_cup_glass'), ml: oz ? Math.round(8 * WATER_OZ) : 200, def: true }, { n: t('water_cup_bottle'), ml: oz ? Math.round(16.9 * WATER_OZ) : 500, def: true }];
    // במצב בקבוק - "הבקבוק שלי" ראשון
    const b = waterBottle();
    return b ? [{ n: t('water_my_bottle'), ml: b.ml, def: true, bottle: true }, ...list.filter(c => c.ml !== b.ml)] : list;
}
// ---------- 🍶 בקבוק במקום כוסות ----------
const WATER_BOTTLE_SIZES = [500, 750, 1000, 1500];
function waterBottle() { const b = waterP().bottle; return b && b.on ? b : null; }
let waterBottleSeq = 0;
// בקבוק מצויר שמתמלא (fill 0..1)
function waterBottleSvg(fill, cls) {
    const id = 'wbclip' + (++waterBottleSeq);
    const f = Math.max(0, Math.min(1, fill || 0));
    const shape = 'M6 1.5h4v3.5l3 3v16.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8l3-3z';
    return `<svg class="water-bottle-ic${cls ? ' ' + cls : ''}" viewBox="0 0 16 28" aria-hidden="true"><defs><clipPath id="${id}"><path d="${shape}"/></clipPath></defs><rect x="0" y="${(26.5 - 21 * f).toFixed(2)}" width="16" height="${(21 * f + 1).toFixed(2)}" fill="#38bdf8" clip-path="url(#${id})"/><path d="${shape}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
}
function waterBottleCount(ml) { const b = waterBottle(); return b ? Math.round(ml / b.ml * 2) / 2 : 0; }
function waterBottleGoal() { const b = waterBottle(); return b ? Math.max(1, Math.round(getWaterDailyGoal() / b.ml)) : 0; }
// שורת הבקבוקים מתחת לאגם: כל בקבוק מתמלא לפי מה ששתיתי
function waterBottlesRowHtml(total) {
    const b = waterBottle();
    if (!b) return '';
    const n = waterBottleGoal();
    const done = total / b.ml;
    const icons = Array.from({ length: Math.min(n, 12) }, (_, i) => waterBottleSvg(done - i)).join('');
    return `<div class="water-bottles" role="img" aria-label="${waterEsc(t('water_bottles_of').replace('{n}', waterBottleCount(total).toLocaleString(currentLang)).replace('{goal}', n))}">${icons}<span><bdi>${waterEsc(waterBottleCount(total).toLocaleString(currentLang))} / ${n}</bdi></span></div>`;
}
function waterCupsHtml(closeId) {
    return waterCups().map((c, i) => `<button type="button" class="ai-brain-tab water-cup-btn" data-water-cup="${i}"${closeId ? ` data-close-modal="${closeId}"` : ''}><span aria-hidden="true">${waterDrinkInfo(waterDrink).ic}</span> +${waterEsc(waterNum(c.ml))}<small>${waterEsc(c.n)}</small></button>`).join('')
        + `<button type="button" class="ai-brain-tab water-cup-edit" data-water-cups-edit>＋ ${waterEsc(t('water_cups_mine'))}</button>`;
}
function waterBindCups(box) {
    if (!box) return;
    box.querySelectorAll('[data-water-cup]').forEach(b => b.addEventListener('click', () => {
        const c = waterCups()[Number(b.dataset.waterCup)];
        if (!c) return;
        if (b.dataset.closeModal) closeModal(b.dataset.closeModal);
        addWaterLog(c.ml);
    }));
    box.querySelector('[data-water-cups-edit]')?.addEventListener('click', waterOpenCups);
}
function waterOpenCups() {
    document.querySelectorAll('.water-cups-ov').forEach(x => x.remove());
    const ov = document.createElement('div');
    ov.className = 'water-cups-ov';
    const render = () => {
        const cups = waterCups();
        ov.innerHTML = `<div class="water-cups-sheet" role="dialog" aria-modal="true" aria-label="${waterEsc(t('water_cups_mine'))}">
            <h3>${waterEsc(t('water_cups_mine'))}</h3>
            <div class="water-cups-list">${cups.map((c, i) => `<div class="water-cups-row"><span>${waterEsc(c.n)}</span><b><bdi>${waterEsc(waterFmt(c.ml))}</bdi></b><button type="button" class="btn-delete-slot" data-rm="${i}" aria-label="${waterEsc(t('delete_btn') || '✕')}">✕</button></div>`).join('')}</div>
            <div class="water-cups-add">
                <input type="text" maxlength="30" id="water-cup-name" placeholder="${waterEsc(t('water_cup_name_ph'))}">
                <input type="number" min="1" inputmode="decimal" id="water-cup-amount" placeholder="${waterEsc(t('water_cup_amount_ph').replace('{unit}', waterUnitLabel()))}">
                <button type="button" class="btn-primary" data-add>${waterEsc(t('water_add_custom_btn'))}</button>
            </div>
            <button type="button" class="btn-clear-specific" data-close>${waterEsc(t('close_btn'))}</button>
        </div>`;
        ov.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', async () => {
            const list = waterCups().filter((_, i) => i !== Number(b.dataset.rm)).map(({ n, ml }) => ({ n, ml }));
            await waterSavePrefs({ cups: list.length ? list : [{ n: t('water_cup_glass'), ml: 200 }] });
            render(); waterRenderControls();
        }));
        ov.querySelector('[data-add]').addEventListener('click', async () => {
            const name = ov.querySelector('#water-cup-name').value.trim();
            const ml = waterToMl(ov.querySelector('#water-cup-amount').value);
            if (!ml) { showAppToast(t('water_missing_amount'), 'error'); return; }
            const list = waterCups().map(({ n, ml: m }) => ({ n, ml: m })).concat({ n: name || waterFmt(ml), ml });
            await waterSavePrefs({ cups: list.slice(-8) });
            render(); waterRenderControls();
        });
    };
    render();
    ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-close]')) ov.remove(); });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
}

// ---------- הוספה + 3. ביטול ----------
async function addWaterLog(amountMl, opts = {}) {
    if (!supabaseClient || !currentUserId || !(amountMl > 0)) return;
    const today = getLocalDateString();
    const drinkKey = opts.drink || waterDrink;
    const info = waterDrinkInfo(drinkKey);
    let kcal = info.kcal == null ? Math.max(0, parseInt(waterOther.kcal) || 0) : Math.round(info.kcal * amountMl / 100);
    const protein = info.p ? Math.round(info.p * amountMl / 100 * 10) / 10 : null;
    const { data: row, error } = await supabaseClient.from('water_logs').insert({ username: currentUsername, user_id: currentUserId, amount_ml: amountMl, log_date: today, drink: drinkKey === 'water' ? null : drinkKey, kcal: kcal || null }).select('id').single();
    if (error) { showAppToast(t('error_adding_item') + error.message, 'error'); return; }
    // 6. משקה עם קלוריות - גם במעקב הארוחות (כמו כל נשנוש)
    let food = null;
    if (kcal > 0 && typeof addQuickLogEntry === 'function') {
        await addQuickLogEntry(`${info.ic} ${waterDrinkName(drinkKey)} · ${waterFmt(amountMl)}`, kcal, 'snack', protein, null);
        food = typeof lastFoodQuickEntry !== 'undefined' && lastFoodQuickEntry ? { ...lastFoodQuickEntry, kcal, protein } : null;
    }
    const msg = kcal > 0 ? t('water_added_kcal').replace('{amount}', waterFmt(amountMl)).replace('{n}', kcal) : t('water_added').replace('{amount}', waterFmt(amountMl));
    if (typeof calShowUndo === 'function') calShowUndo(msg, () => waterUndo(row.id, food));
    else showAppToast(msg);
    // 🎆 מה שנוסף עכשיו - כדי לדעת אם הוא זה שחצה את היעד (ר' celebrateWaterGoalIfNeeded למטה)
    waterJustAddedMl = amountMl;
    loadWaterData();
    if (typeof loadMyDayWater === 'function') loadMyDayWater();
}
async function waterUndo(id, food) {
    await supabaseClient.from('water_logs').delete().eq('id', id).eq('user_id', currentUserId);
    if (food && food.id) {
        if (!food.merged) await supabaseClient.from('calorie_tracker').delete().eq('id', food.id).eq('user_id', currentUserId);
        else {
            const { data: r } = await supabaseClient.from('calorie_tracker').select('calories, protein_grams').eq('id', food.id).maybeSingle();
            if (r) await supabaseClient.from('calorie_tracker').update({ calories: Math.max(0, (r.calories || 0) - food.kcal), protein_grams: Math.max(0, (Number(r.protein_grams) || 0) - (food.protein || 0)) }).eq('id', food.id);
        }
    }
    loadWaterData();
    if (typeof loadMyDayWater === 'function') loadMyDayWater();
}
function addCustomWaterLog() {
    const input = document.getElementById('water-custom-amount-input');
    const ml = waterToMl(input && input.value);
    if (!ml) { showAppToast(t('water_missing_amount'), 'error'); return; }
    input.value = '';
    addWaterLog(ml);
}
function addCustomWaterLogFromFab() {
    const input = document.getElementById('water-quick-add-custom-input');
    const ml = waterToMl(input && input.value);
    if (!ml) { showAppToast(t('water_missing_amount'), 'error'); return; }
    input.value = '';
    closeModal('modal-water-quick-add');
    addWaterLog(ml);
}

// ---------- המסך ----------
function waterRenderControls() {
    ['water-cups', 'water-fab-cups'].forEach(id => { const box = document.getElementById(id); if (box) { box.innerHTML = waterCupsHtml(id === 'water-fab-cups' ? 'modal-water-quick-add' : ''); waterBindCups(box); } });
    ['water-drinks', 'water-fab-drinks'].forEach(id => { const box = document.getElementById(id); if (box) { box.innerHTML = waterDrinksHtml(id); waterBindDrinks(box); } });
    const ph = t('water_custom_ph_unit').replace('{unit}', waterUnitLabel());
    ['water-custom-amount-input', 'water-quick-add-custom-input'].forEach(id => { const i = document.getElementById(id); if (i) i.placeholder = ph; });
    const goalLabel = document.getElementById('water-goal-label');
    if (goalLabel) goalLabel.textContent = t('water_goal_label_unit').replace('{unit}', waterUnitLabel());
    waterRenderSettings();
}
function waterRenderSettings() {
    const box = document.getElementById('water-settings');
    if (!box) return;
    const p = waterP();
    // 💧 "להציג מים ב'היום שלי'" גם כאן, מתחת ליעד (בקשה מפורשת 2026-12-03: "לא כולם הולכים או חושבים ללכת להגדרות") -
    // אותו מתג כמו בהגדרות (toggleMyDayWater ב-home.js), והשניים תמיד מסונכרנים
    const mydayOn = typeof isMyDayWaterOn === 'function' ? isMyDayWaterOn() : true;
    box.innerHTML = `
        <label class="water-set-row" for="water-myday-on"><span>${waterEsc(t('myday_water_toggle_label'))}</span><span class="switch"><input type="checkbox" id="water-myday-on" ${mydayOn ? 'checked' : ''}><span class="switch-slider"></span></span></label>
        <div class="water-set-row" role="radiogroup" aria-label="${waterEsc(t('water_unit_title'))}"><span>${waterEsc(t('water_unit_title'))}</span>
            <span class="water-seg">${['ml', 'oz'].map(u => `<button type="button" role="radio" aria-checked="${p.unit === u}" class="${p.unit === u ? 'on' : ''}" data-water-unit="${u}">${waterEsc(t(u === 'oz' ? 'water_unit_oz' : 'water_ml_unit'))}</button>`).join('')}</span></div>
        <label class="water-set-row" for="water-remind-on"><span>${waterEsc(t('water_remind_label'))}</span><span class="switch"><input type="checkbox" id="water-remind-on" ${p.remind.on ? 'checked' : ''}><span class="switch-slider"></span></span></label>
        <div class="water-set-times${p.remind.on ? '' : ' hidden'}"><label>${waterEsc(t('water_remind_from'))} <input type="time" id="water-remind-from" value="${p.remind.from}"></label><label>${waterEsc(t('water_remind_to'))} <input type="time" id="water-remind-to" value="${p.remind.to}"></label></div>
        <label class="water-set-row" for="water-bottle-on"><span>${waterBottleSvg(0.6, 'is-inline')} ${waterEsc(t('water_bottle_toggle'))}</span><span class="switch"><input type="checkbox" id="water-bottle-on" ${p.bottle.on ? 'checked' : ''}><span class="switch-slider"></span></span></label>
        ${p.bottle.on ? `<div class="water-bottle-set">
            <span class="water-bottle-lbl">${waterEsc(t('water_bottle_size'))}</span>
            <div class="water-seg water-bottle-sizes">${WATER_BOTTLE_SIZES.map(ml => `<button type="button" class="${p.bottle.ml === ml ? 'on' : ''}" data-bottle-ml="${ml}"><bdi>${waterEsc(waterFmt(ml))}</bdi></button>`).join('')}<button type="button" class="${WATER_BOTTLE_SIZES.includes(p.bottle.ml) ? '' : 'on'}" data-bottle-ml="other">${waterEsc(t('calv_other'))}</button></div>
            <input type="number" min="1" inputmode="decimal" id="water-bottle-other" class="${WATER_BOTTLE_SIZES.includes(p.bottle.ml) ? 'hidden' : ''}" value="${WATER_BOTTLE_SIZES.includes(p.bottle.ml) ? '' : waterEsc(waterNum(p.bottle.ml))}" placeholder="${waterEsc(t('water_cup_amount_ph').replace('{unit}', waterUnitLabel()))}" aria-label="${waterEsc(t('water_bottle_size'))}">
            <span class="water-bottle-lbl">${waterEsc(t('water_bottle_per_day'))}</span>
            <div class="water-bottle-step"><button type="button" data-bottle-step="-1" aria-label="−">−</button><b><bdi>${waterBottleGoal()}</bdi></b><button type="button" data-bottle-step="1" aria-label="+">+</button><small><bdi>= ${waterEsc(waterFmt(waterBottleGoal() * p.bottle.ml))}</bdi></small></div>
        </div>` : ''}`;
    box.querySelector('#water-myday-on')?.addEventListener('change', e => {
        const tg = document.getElementById('myday-water-toggle');
        if (tg) tg.checked = e.target.checked;
        if (typeof toggleMyDayWater === 'function') toggleMyDayWater();
    });
    // 🍶 בקבוק: הדלקה (היעד מתעגל לבקבוקים שלמים), גודל (או "אחר"), וכמה בקבוקים ביום - היעד = בקבוקים × גודל
    const afterBottle = async patch => { await waterSavePrefs(patch); loadWaterData(); if (typeof loadMyDayWater === 'function') loadMyDayWater(); };
    box.querySelector('#water-bottle-on')?.addEventListener('change', async e => {
        const ml = waterP().bottle.ml;
        const count = Math.max(1, Math.round(getWaterDailyGoal() / ml));
        await afterBottle(e.target.checked ? { bottle: { on: true, ml }, goal: count * ml } : { bottle: { ...waterP().bottle, on: false } });
    });
    box.querySelectorAll('[data-bottle-ml]').forEach(b => b.addEventListener('click', async () => {
        if (b.dataset.bottleMl === 'other') { const inp = box.querySelector('#water-bottle-other'); inp.classList.remove('hidden'); inp.focus(); return; }
        const ml = Number(b.dataset.bottleMl);
        await afterBottle({ bottle: { on: true, ml }, goal: waterBottleGoal() * ml });
    }));
    box.querySelector('#water-bottle-other')?.addEventListener('change', async e => {
        const ml = waterToMl(e.target.value);
        if (ml >= 100) await afterBottle({ bottle: { on: true, ml }, goal: waterBottleGoal() * ml });
    });
    box.querySelectorAll('[data-bottle-step]').forEach(b => b.addEventListener('click', async () => {
        const n = Math.max(1, Math.min(12, waterBottleGoal() + Number(b.dataset.bottleStep)));
        await afterBottle({ goal: n * waterP().bottle.ml });
    }));
    box.querySelectorAll('[data-water-unit]').forEach(b => b.addEventListener('click', async () => { await waterSavePrefs({ unit: b.dataset.waterUnit }); waterRenderControls(); loadWaterData(); }));
    const on = box.querySelector('#water-remind-on');
    on.addEventListener('change', async () => {
        await waterSavePrefs({ remind: { ...waterP().remind, on: on.checked } });
        waterRenderSettings();
        if (on.checked && typeof Notification !== 'undefined' && Notification.permission !== 'granted' && typeof requestNotificationPermissionFromSettings === 'function') requestNotificationPermissionFromSettings();
    });
    ['from', 'to'].forEach(k => box.querySelector(`#water-remind-${k}`)?.addEventListener('change', e => { if (/^\d{2}:\d{2}$/.test(e.target.value)) waterSavePrefs({ remind: { ...waterP().remind, [k]: e.target.value } }); }));
}

// 8. האגם (בחירתה 9): מבט מלמעלה, אדוות, והאגם גדל עם כל כוס עד היעד
function waterLakeHtml(total, goal) {
    const p = goal > 0 ? Math.min(1, total / goal) : 0;
    const r = (16 + 58 * p).toFixed(1);
    return `<svg class="water-lake-svg" viewBox="0 0 160 160" role="img" aria-label="${waterEsc(`${waterFmt(total)} / ${waterFmt(goal)}`)}">
        <defs><radialGradient id="waterLakeG"><stop offset="0" stop-color="#7dd3fc"/><stop offset="1" stop-color="#14b8a6"/></radialGradient></defs>
        <circle cx="80" cy="80" r="76" fill="none" stroke="currentColor" stroke-opacity=".28" stroke-dasharray="4 6"/>
        <circle class="water-lake-fill" cx="80" cy="80" r="${r}" fill="url(#waterLakeG)"/>
        <circle class="water-ripple" cx="80" cy="80" r="14" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.5"/>
        <circle class="water-ripple" cx="80" cy="80" r="14" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.5" style="animation-delay:1s"/>
        <circle class="water-ripple" cx="80" cy="80" r="14" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.5" style="animation-delay:2s"/>
    </svg>
    <div class="water-lake-text"><b><bdi>${waterEsc(waterNum(total))}</bdi></b><span><bdi>/ ${waterEsc(waterFmt(goal))}</bdi></span></div>`;
}

// ---------- 5. יעד מומלץ: לפי המשקל (כ-33 מ״ל לק״ג), ועוד 500 מ״ל ביום אימון ----------
let waterSuggestCache = null;
async function waterSuggest() {
    if (waterSuggestCache && Date.now() - waterSuggestCache.at < 10 * 60000) return waterSuggestCache;
    const out = { at: Date.now(), ml: 0, why: [] };
    try {
        const dayIdx = new Date().getDay();
        const [{ data: w }, { data: plans }] = await Promise.all([
            supabaseClient.from('weight_tracker').select('weight_value').eq('user_id', currentUserId).order('weight_date', { ascending: false }).limit(1).maybeSingle(),
            supabaseClient.from('workout_plan').select('days').eq('user_id', currentUserId),
        ]);
        const kg = w && Number(w.weight_value);
        if (!(kg > 25 && kg < 400)) { waterSuggestCache = out; return out; }
        out.ml = Math.round(kg * 33 / 50) * 50;
        out.why.push('weight');
        if ((plans || []).some(p => Array.isArray(p.days) && p.days.map(Number).includes(dayIdx))) { out.ml += 500; out.why.push('workout'); }
        // יום חם - כשמזג האוויר בבית יודע את הטמפרטורה (cache.temp)
        let cache = null;
        try { cache = JSON.parse(localStorage.getItem('weekwise_weather_cache') || 'null'); } catch {}
        // הכי חם ב-12 השעות הקרובות (tmax), ואם אין - עכשיו (temp). 28° ומעלה = +500 מ״ל
        const hot = cache && Number.isFinite(Number(cache.tmax ?? cache.temp)) ? Number(cache.tmax ?? cache.temp) : null;
        if (hot !== null && hot >= 28 && Date.now() - (cache.at || 0) < 6 * 3600000) { out.ml += 500; out.why.push('hot'); }
        out.ml = Math.min(6000, Math.max(1500, out.ml));
    } catch {}
    waterSuggestCache = out;
    return out;
}
async function waterRenderSuggest(goal) {
    const box = document.getElementById('water-suggest');
    if (!box) return;
    // 💧 אחרי השאלון - היעד הוא מה שהשאלון קבע, בלי "יעד מומלץ להיום"
    if (waterQuizActive()) { box.innerHTML = ''; return; }
    const s = await waterSuggest();
    if (!s.ml || Math.abs(s.ml - goal) < 100) { box.innerHTML = ''; return; }
    box.innerHTML = `<span>${waterEsc(t('water_suggest').replace('{amount}', waterFmt(s.ml)))}</span><small>${s.why.map(k => waterEsc(t('water_suggest_' + k))).join(' · ')}</small><button type="button" class="water-suggest-use">${waterEsc(t('water_suggest_use'))}</button>`;
    box.querySelector('.water-suggest-use').addEventListener('click', async () => { await waterSavePrefs({ goal: s.ml }); loadWaterData(); if (typeof loadMyDayWater === 'function') loadMyDayWater(); });
}

// ---------- 💧 שאלון קטן ליעד מדויק (בקשה מפורשת 2026-12-02, סעיף 20): ממש למטה במעקב המים, למי שרוצה ----------
// משקל × 30 מ״ל (בין 1,500 ל-3,000), ועוד: תנועה ביום (כחצי שעה +350, כשעה +700, יותר משעה +1,000), חם או לח רוב
// הימים +500, הריון +300, הנקה +700. מעוגל ל-50, בין 1,500 ל-5,000. נשמר ב-water_prefs.quiz (בחשבון, בכל המכשירים),
// והיעד נשאר מה שהשאלון קבע - בלי "יעד מומלץ להיום" ובלי הזמנות - עד שממלאים שוב (או משנים את היעד ביד)
const WATER_QUIZ_MOVE = [0, 350, 700, 1000];
const WATER_QUIZ_PREG = [0, 300, 700];
const WATER_LB = 0.45359237;
let waterQuizOpen = false;
let waterQuizDraft = null;
function waterQuizCalc(q) {
    const kg = Number(q && q.kg);
    if (!(kg >= 25 && kg <= 400) || q.move == null || q.heat == null || q.preg == null) return 0;
    let ml = Math.min(3000, Math.max(1500, kg * 30));
    ml += WATER_QUIZ_MOVE[q.move] || 0;
    if (q.heat) ml += 500;
    ml += WATER_QUIZ_PREG[q.preg] || 0;
    return Math.min(5000, Math.max(1500, Math.round(ml / 50) * 50));
}
function waterQuizActive() { const p = waterP(); return !!(p.quiz && p.quiz.ml === p.goal); }
async function waterRenderQuiz() {
    const box = document.getElementById('water-quiz');
    if (!box) return;
    const p = waterP();
    if (!waterQuizOpen) {
        const done = waterQuizActive();
        box.innerHTML = `<button type="button" class="water-quiz-head${done ? ' is-done' : ''}" data-wq-open aria-expanded="false">
            <span class="water-quiz-ic" aria-hidden="true">💧</span>
            <span class="water-quiz-label">${waterEsc(done ? t('water_quiz_done').replace('{amount}', waterFmt(p.quiz.ml)) : t('water_quiz_title'))}</span>
            <span class="water-quiz-go">${done ? waterEsc(t('water_quiz_redo')) : '<span aria-hidden="true">›</span>'}</span>
        </button>`;
        box.querySelector('[data-wq-open]').addEventListener('click', () => { waterQuizOpen = true; waterQuizDraft = null; waterRenderQuiz(); });
        return;
    }
    if (!waterQuizDraft) {
        const prev = p.quiz;
        let kg = prev ? prev.kg : 0;
        if (!kg && supabaseClient && currentUserId) {
            try {
                const { data: w } = await supabaseClient.from('weight_tracker').select('weight_value').eq('user_id', currentUserId).order('weight_date', { ascending: false }).limit(1).maybeSingle();
                kg = Number(w && w.weight_value) || 0;
            } catch {}
        }
        waterQuizDraft = { kg, move: prev ? prev.move : null, heat: prev ? prev.heat : null, preg: prev ? prev.preg : null };
    }
    const d = waterQuizDraft;
    const lb = waterUnit() === 'oz';
    const shownW = d.kg ? (lb ? Math.round(d.kg / WATER_LB) : Math.round(d.kg * 10) / 10) : '';
    const chips = (key, labels) => `<div class="water-quiz-chips" role="radiogroup" aria-label="${waterEsc(t('water_quiz_' + key))}">${labels.map((lbl, i) => {
        const v = key === 'heat' ? !!i : i;
        const on = d[key] === v;
        return `<button type="button" role="radio" aria-checked="${on}" class="${on ? 'on' : ''}" data-wq="${key}" data-v="${i}">${waterEsc(t(lbl))}</button>`;
    }).join('')}</div>`;
    box.innerHTML = `<div class="water-quiz-card">
        <div class="water-quiz-top"><b><span aria-hidden="true">💧</span> ${waterEsc(t('water_quiz_title'))}</b><button type="button" class="water-quiz-x" data-wq-close aria-label="${waterEsc(t('close_btn'))}">✕</button></div>
        <label class="water-quiz-q" for="water-quiz-kg">${waterEsc(t('water_quiz_weight'))}</label>
        <div class="water-quiz-kg"><input type="number" id="water-quiz-kg" inputmode="decimal" min="1" step="any" value="${waterEsc(shownW)}"><span>${waterEsc(t(lb ? 'water_quiz_lb' : 'nm_unit_kg'))}</span></div>
        <div class="water-quiz-q">${waterEsc(t('water_quiz_move'))}</div>
        ${chips('move', ['water_quiz_move_0', 'water_quiz_move_1', 'water_quiz_move_2', 'water_quiz_move_3'])}
        <div class="water-quiz-q">${waterEsc(t('water_quiz_heat'))}</div>
        ${chips('heat', ['water_quiz_heat_0', 'water_quiz_heat_1'])}
        <div class="water-quiz-q">${waterEsc(t('water_quiz_preg'))}</div>
        ${chips('preg', ['water_quiz_preg_0', 'water_quiz_preg_1', 'water_quiz_preg_2'])}
        <div class="water-quiz-result" aria-live="polite"></div>
        <button type="button" class="water-quiz-save" data-wq-save disabled>${waterEsc(t('water_quiz_save'))}</button>
        <p class="water-quiz-note">${waterEsc(t('water_quiz_note'))}</p>
    </div>`;
    const result = box.querySelector('.water-quiz-result');
    const save = box.querySelector('[data-wq-save]');
    const refresh = () => {
        const ml = waterQuizCalc(d);
        result.innerHTML = ml ? `<span>${waterEsc(t('water_quiz_result'))}</span> <b><bdi>${waterEsc(waterFmt(ml))}</bdi></b>` : '';
        save.disabled = !ml;
    };
    refresh();
    box.querySelector('#water-quiz-kg').addEventListener('input', e => {
        const n = parseFloat(e.target.value);
        d.kg = n > 0 ? Math.round((lb ? n * WATER_LB : n) * 10) / 10 : 0;
        refresh();
    });
    box.querySelectorAll('[data-wq]').forEach(b => b.addEventListener('click', () => {
        const key = b.dataset.wq, i = Number(b.dataset.v);
        d[key] = key === 'heat' ? !!i : i;
        waterRenderQuiz();
    }));
    box.querySelector('[data-wq-close]').addEventListener('click', () => { waterQuizOpen = false; waterQuizDraft = null; waterRenderQuiz(); });
    save.addEventListener('click', async () => {
        const ml = waterQuizCalc(d);
        if (!ml) return;
        save.disabled = true;
        await waterSavePrefs({ goal: ml, quiz: { kg: d.kg, move: d.move, heat: !!d.heat, preg: d.preg, ml, at: getLocalDateString() } });
        waterQuizOpen = false;
        waterQuizDraft = null;
        showAppToast(t('water_quiz_saved').replace('{amount}', waterFmt(ml)));
        loadWaterData();
        if (typeof loadMyDayWater === 'function') loadMyDayWater();
    });
}

// ---------- 7. גרף שבוע ----------
function waterWeekHtml(rows, goal) {
    const first = typeof calPrefs !== 'undefined' ? calPrefs.firstDay || 0 : 0;
    const now = new Date();
    const back = (now.getDay() - first + 7) % 7;
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back);
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i); return { d, ds: getLocalDateString(d) }; });
    const today = getLocalDateString();
    const totals = days.map(x => rows.filter(r => r.log_date === x.ds).reduce((a, r) => a + (r.amount_ml || 0), 0));
    const max = Math.max(goal, ...totals, 1);
    const past = days.filter(x => x.ds <= today).length || 1;
    const avg = Math.round(totals.slice(0, past).reduce((a, v) => a + v, 0) / past);
    const bestI = totals.indexOf(Math.max(...totals));
    const keys = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    return `<div class="water-week-head"><b>${waterEsc(t('water_week_title'))}</b><span>${waterEsc(t('water_week_avg').replace('{amount}', waterBig(avg)))}${totals[bestI] > 0 ? ` · ${waterEsc(t('water_week_best').replace('{day}', t('weekday_short_' + keys[days[bestI].d.getDay()])))}` : ''}</span></div>
        <div class="water-week-bars" style="--goal:${(goal / max * 100).toFixed(1)}%">${days.map((x, i) => `<div class="water-week-col${x.ds === today ? ' is-today' : ''}${totals[i] >= goal ? ' is-goal' : ''}" title="${waterEsc(waterBig(totals[i]))}"><span class="water-week-bar" style="height:${(totals[i] / max * 100).toFixed(1)}%"></span><small>${waterEsc(t('weekday_short_' + keys[x.d.getDay()]))}</small></div>`).join('')}</div>`;
}

// ---------- 9. לפי חודשים (טבלה) + פעם בחודש "המים של החודש" ----------
function waterMonthStats(rows, key, goal) {
    const [y, m] = key.split('-').map(Number);
    const daysIn = new Date(y, m, 0).getDate();
    const today = getLocalDateString();
    const curKey = today.slice(0, 7);
    const elapsed = key === curKey ? Number(today.slice(8, 10)) : daysIn;
    const byDay = {};
    rows.filter(r => String(r.log_date).startsWith(key)).forEach(r => { byDay[r.log_date] = (byDay[r.log_date] || 0) + (r.amount_ml || 0); });
    const total = Object.values(byDay).reduce((a, v) => a + v, 0);
    const goalDays = Object.values(byDay).filter(v => v >= goal).length;
    return { key, total, avg: elapsed ? Math.round(total / elapsed) : 0, pct: elapsed ? Math.round(goalDays / elapsed * 100) : 0, elapsed };
}
function waterMonthName(key) { const [y, m] = key.split('-').map(Number); try { return new Date(y, m - 1, 1).toLocaleDateString(currentLang, { month: 'long', year: 'numeric' }); } catch { return key; } }
async function waterRenderMonths(goal) {
    const box = document.getElementById('water-months');
    const talk = document.getElementById('water-talk');
    if (!box && !talk) return;
    const now = new Date();
    const keys = Array.from({ length: 6 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; });
    const from = `${keys[keys.length - 1]}-01`;
    const { data } = await supabaseClient.from('water_logs').select('amount_ml, log_date').eq('user_id', currentUserId).gte('log_date', from);
    const rows = data || [];
    const stats = keys.map(k => waterMonthStats(rows, k, goal)).filter((s, i) => i === 0 || s.total > 0);
    if (box) {
        box.innerHTML = `<table class="water-months-table"><thead><tr><th>${waterEsc(t('water_months_col_month'))}</th><th>${waterEsc(t('water_months_col_total'))}</th><th>${waterEsc(t('water_months_col_avg'))}</th><th>${waterEsc(t('water_months_col_goal'))}</th></tr></thead>
            <tbody>${stats.map(s => `<tr><td>${waterEsc(waterMonthName(s.key))}</td><td><bdi>${waterEsc(waterBig(s.total))}</bdi></td><td><bdi>${waterEsc(waterBig(s.avg))}</bdi></td><td><bdi>${s.pct}%</bdi></td></tr>`).join('')}</tbody></table>`;
    }
    // פעם בחודש, בשבוע הראשון: החודש שעבר במשפט אחד (נסגר ב-✕ ולא חוזר עד החודש הבא)
    if (talk) {
        const prev = waterMonthStats(rows, keys[1], goal);
        const seenKey = `weekwise_water_talk_${currentUserId}_${keys[1]}`;
        let seen = false;
        try { seen = localStorage.getItem(seenKey) === '1'; } catch {}
        if (now.getDate() <= 7 && prev.total > 0 && !seen) {
            let line = t('water_month_talk').replace('{month}', waterMonthName(keys[1])).replace('{amount}', waterBig(prev.total)).replace('{pct}', prev.pct);
            try { line = line.charAt(0).toLocaleUpperCase(currentLang) + line.slice(1); } catch {}
            talk.innerHTML = `<span class="water-talk-ic" aria-hidden="true">💧</span><p>${waterEsc(line)}</p><button type="button" class="water-talk-x" aria-label="${waterEsc(t('close_btn'))}">✕</button>`;
            talk.classList.remove('hidden');
            talk.querySelector('.water-talk-x').addEventListener('click', () => { try { localStorage.setItem(seenKey, '1'); } catch {} talk.classList.add('hidden'); });
        } else talk.classList.add('hidden');
    }
}

// ---------- טעינת המסך (מחליף את loadWaterData של app.js) ----------
async function loadWaterData() {
    if (!supabaseClient || !currentUserId) return;
    await waterLoadPrefs();
    const goal = getWaterDailyGoal();
    const goalInput = document.getElementById('water-daily-goal-input');
    if (goalInput && document.activeElement !== goalInput) goalInput.value = waterUnit() === 'oz' ? Math.round(goal / WATER_OZ * 10) / 10 : goal;
    waterRenderControls();
    const now = new Date();
    const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 8);
    const today = getLocalDateString();
    const { data } = await supabaseClient.from('water_logs').select('*').eq('user_id', currentUserId).gte('log_date', getLocalDateString(from)).order('created_at', { ascending: false });
    const rows = data || [];
    const todayRows = rows.filter(r => r.log_date === today);
    const todayTotal = todayRows.reduce((s, r) => s + (r.amount_ml || 0), 0);
    const sunday = new Date(now); sunday.setDate(now.getDate() - now.getDay());
    const weekStart = getLocalDateString(sunday);
    const weeklyTotal = rows.filter(r => r.log_date >= weekStart).reduce((s, r) => s + (r.amount_ml || 0), 0);
    const todayEl = document.getElementById('water-today-total');
    if (todayEl) todayEl.textContent = waterNum(todayTotal);
    const weeklyEl = document.getElementById('water-weekly-total');
    if (weeklyEl) weeklyEl.textContent = waterBig(weeklyTotal);
    const lake = document.getElementById('water-lake');
    if (lake) lake.innerHTML = waterLakeHtml(todayTotal, goal) + waterBottlesRowHtml(todayTotal);
    const week = document.getElementById('water-week');
    if (week) week.innerHTML = waterWeekHtml(rows, goal);
    const list = document.getElementById('water-history-list');
    if (list) {
        list.innerHTML = todayRows.length ? '' : `<li class="finance-history-empty">${waterEsc(t('water_history_empty'))}</li>`;
        todayRows.forEach(row => {
            const li = document.createElement('li');
            li.className = 'finance-history-row';
            const d = waterDrinkInfo(row.drink || 'water');
            const time = typeof waterLogTime === 'function' ? waterLogTime(row) : '';
            li.innerHTML = `<div class="finance-history-main"><span class="finance-history-category"><span aria-hidden="true">${d.ic}</span> <bdi>${waterEsc(waterFmt(row.amount_ml || 0))}</bdi>${row.drink ? ` · ${waterEsc(t('water_drink_' + row.drink) || row.drink)}` : ''}${row.kcal ? ` · <bdi>${row.kcal}</bdi> ${waterEsc(t('calories_unit'))}` : ''}</span>${time ? `<span class="water-log-time"><bdi dir="ltr">${time}</bdi></span>` : ''}</div><button type="button" class="btn-delete-slot" aria-label="${waterEsc(t('delete_btn') || '✕')}">✕</button>`;
            li.querySelector('.btn-delete-slot').addEventListener('click', () => deleteWaterLog(row.id));
            list.appendChild(li);
        });
    }
    if (typeof celebrateWaterGoalIfNeeded === 'function') celebrateWaterGoalIfNeeded(todayTotal, goal, today);
    waterRenderSuggest(goal);
    waterRenderQuiz();
    waterRenderMonths(goal);
    const monthBody = document.getElementById('water-month-body');
    if (monthBody && !monthBody.classList.contains('hidden') && typeof renderWaterMonth === 'function') renderWaterMonth();
}
function toggleWaterMonths() {
    const box = document.getElementById('water-months');
    const chev = document.getElementById('water-months-chevron');
    if (!box) return;
    const hidden = box.classList.toggle('hidden');
    if (chev) chev.textContent = hidden ? '▶' : '▼';
}

// ---------- 13. כוס מים אחרי אימון ----------
function waterOfferAfterWorkout() {
    document.querySelectorAll('.water-offer').forEach(x => x.remove());
    const cup = waterCups()[0];
    const el = document.createElement('div');
    el.className = 'water-offer';
    el.setAttribute('role', 'status');
    el.innerHTML = `<span>${waterEsc(t('water_after_workout'))}</span><button type="button">💧 +${waterEsc(waterNum(cup.ml))}</button><button type="button" class="water-offer-x" aria-label="${waterEsc(t('close_btn'))}">✕</button>`;
    el.querySelector('button').addEventListener('click', () => { el.remove(); addWaterLog(cup.ml, { drink: 'water' }); });
    el.querySelector('.water-offer-x').addEventListener('click', () => el.remove());
    (document.querySelector('.phone-wrapper') || document.body).appendChild(el);
    setTimeout(() => el.remove(), 9000);
}

// סך המים של היום (למפל בחדר הסודי ולמקומות אחרים)
async function waterTodayTotal() {
    if (!supabaseClient || !currentUserId) return 0;
    const { data } = await supabaseClient.from('water_logs').select('amount_ml').eq('user_id', currentUserId).eq('log_date', getLocalDateString());
    return (data || []).reduce((a, r) => a + (r.amount_ml || 0), 0);
}

// ---------- 💦 זיקוקי מים כשמגיעים ליעד (בקשה מפורשת 2026-12-01: "זיקוקים של מים או משהו מגניב") ----------
// טיפות עולות מלמטה ומתפוצצות לרסס של טיפות כחולות עם אדוות - מכל מסך (גם מ"+" במסך הבית), פעם ביום
function waterFireworks() {
    if (document.querySelector('.water-fw')) return;
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cv = document.createElement('canvas');
    cv.className = 'water-fw';
    cv.setAttribute('aria-hidden', 'true');
    const W = window.innerWidth, H = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    document.body.appendChild(cv);
    const COLORS = ['#e0f2fe', '#bae6fd', '#7dd3fc', '#38bdf8', '#0ea5e9', '#5eead4', '#2dd4bf'];
    const rockets = [], drops = [], rings = [];
    const bursts = reduce ? 1 : 5;
    const t0 = performance.now();
    for (let i = 0; i < bursts; i++) rockets.push({ x: W * (0.15 + 0.7 * Math.random()), y: H + 12, vy: -(H / 70 + Math.random() * 3), top: H * (0.18 + 0.3 * Math.random()), at: reduce ? 0 : i * 420 + Math.random() * 120, done: false });
    const drop = (x, y, r, angle, color, alpha) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.7);
        ctx.quadraticCurveTo(r, -r * 0.1, 0, r);
        ctx.quadraticCurveTo(-r, -r * 0.1, 0, -r * 1.7);
        ctx.fillStyle = color;
        if (r > 3) { ctx.shadowColor = color; ctx.shadowBlur = 8; }
        ctx.fill();
        ctx.restore();
    };
    const explode = (x, y) => {
        const n = reduce ? 20 : 46;
        for (let i = 0; i < n; i++) {
            const a = (Math.PI * 2 * i) / n + Math.random() * 0.2, s = 2.6 + Math.random() * 4;
            drops.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, r: 3.2 + Math.random() * 3, life: 1, fade: 0.007 + Math.random() * 0.007, c: COLORS[Math.floor(Math.random() * COLORS.length)] });
        }
        rings.push({ x, y, r: 6, a: 0.85 }, { x, y, r: 2, a: 0.6 });
    };
    const frame = now => {
        const el = now - t0;
        ctx.clearRect(0, 0, W, H);
        rockets.forEach(k => {
            if (k.done || el < k.at) return;
            k.y += k.vy; k.vy *= 0.985;
            drop(k.x, k.y, 3.4, 0, '#7dd3fc', 1);
            if (Math.random() < 0.6) drops.push({ x: k.x + (Math.random() - 0.5) * 2, y: k.y + 6, vx: (Math.random() - 0.5) * 0.4, vy: 1, r: 1.4, life: 0.7, fade: 0.04, c: '#bae6fd' });
            if (k.y <= k.top) { k.done = true; explode(k.x, k.y); }
        });
        for (let i = drops.length - 1; i >= 0; i--) {
            const d = drops[i];
            d.vy += 0.09; d.vx *= 0.986; d.vy *= 0.986; d.x += d.vx; d.y += d.vy; d.life -= d.fade;
            if (d.life <= 0 || d.y > H + 20) { drops.splice(i, 1); continue; }
            drop(d.x, d.y, d.r, Math.atan2(d.vy, d.vx) - Math.PI / 2, d.c, d.life);
        }
        for (let i = rings.length - 1; i >= 0; i--) {
            const g = rings[i];
            g.r += 2.6; g.a -= 0.018;
            if (g.a <= 0) { rings.splice(i, 1); continue; }
            ctx.save(); ctx.globalAlpha = g.a; ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }
        if ((rockets.every(k => k.done) && !drops.length && !rings.length) || el > 6000) { cv.remove(); return; }
        requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
}
// 🎆 חגיגת מים בכל פעם שמגיעים ליעד של היום (בקשתה 2026-12-09: "באותו יום לא משנה כמה פעמים משתמשים משנים תמיד תהיה
// חגיגת מים"): כששתייה חוצה את היעד, או כשהיה "עוד לא" ועכשיו "הגעתי" (אחרי שינוי מספר הבקבוקים / היעד, או מחיקה
// והוספה) - חגיגה, גם כמה פעמים ביום. רק בפעם הראשונה שהאפליקציה רואה שהיעד כבר הושג (פתיחה / רענון) - חגיגה רק אם
// עוד לא הייתה היום במכשיר הזה, שלא תהיה חגיגה מכל רענון
let waterGoalWas = null, waterGoalWasDay = null, waterJustAddedMl = 0;
if (typeof celebrateWaterGoalIfNeeded === 'function') {
    celebrateWaterGoalIfNeeded = function (todayTotal, goal, today) {
        const reached = goal > 0 && todayTotal >= goal;
        const was = waterGoalWasDay === today ? waterGoalWas : null;
        const added = waterJustAddedMl;
        waterGoalWas = reached; waterGoalWasDay = today; waterJustAddedMl = 0;
        if (!reached) return;
        const crossedNow = added > 0 && todayTotal - added < goal;
        const key = `weekwise_water_celebrated_${today}`;
        let seenToday = false;
        try { seenToday = localStorage.getItem(key) === 'true'; localStorage.setItem(key, 'true'); } catch {}
        if (!crossedNow && was !== false && (was === true || seenToday)) return;
        waterFireworks();
        showAppToast(t('water_goal_reached'));
    };
}

// ---------- 💧 שבוע אחרי שמתחילים: "איך הולך?" (בקשה מפורשת 2026-12-01) ----------
// פעם אחת, שבוע אחרי הרישום הראשון: מצוין / ככה-ככה / קשה לי. בלא-מצוין - טיפים, ולחלקם כפתור שעושה את זה:
// בקבוק (ואם אין - לרשימת הקניות, "בקבוק שאוהבים ושיהיה כיף להיות גאים בו"), לספור בבקבוקים, תזכורות, יעד קטן יותר
const WATER_TIPS = [['bottle', 'shop'], ['count', 'count'], ['remind', 'remind'], ['wake', null], ['meal', null], ['flavor', null], ['drinks', null], ['smaller', 'smaller']];
let waterCheckinAsked = false;
async function waterCheckin() {
    if (waterCheckinAsked || !supabaseClient || !currentUserId) return;
    waterCheckinAsked = true;
    await waterLoadPrefs();
    if (waterP().checkin) return;
    try { const later = localStorage.getItem('weekwise_water_ci_later_' + currentUserId); if (later && later > getLocalDateString()) return; } catch {}
    const { data } = await supabaseClient.from('water_logs').select('log_date').eq('user_id', currentUserId).order('log_date', { ascending: true }).limit(1);
    const first = data && data[0] && data[0].log_date;
    if (!first) return;
    const days = Math.round((Date.parse(getLocalDateString() + 'T12:00:00') - Date.parse(String(first).slice(0, 10) + 'T12:00:00')) / 86400000);
    if (days < 7 || document.querySelector('.water-cups-ov, .apple-modal.open')) return;
    waterCheckinOpen();
}
function waterCheckinOpen() {
    document.querySelectorAll('.water-cups-ov').forEach(x => x.remove());
    const ov = document.createElement('div');
    ov.className = 'water-cups-ov water-ci-ov';
    const close = () => ov.remove();
    const save = answer => waterSavePrefs({ checkin: `${answer}:${getLocalDateString()}` });
    ov.innerHTML = `<div class="water-cups-sheet water-ci" role="dialog" aria-modal="true" aria-label="${waterEsc(t('water_ci_title'))}">
        <h3>${waterBottleSvg(0.7, 'is-inline')} ${waterEsc(t('water_ci_title'))}</h3>
        <div class="water-ci-answers">
            <button type="button" class="btn-primary" data-ci="great">${waterEsc(t('water_ci_great'))}</button>
            <button type="button" class="btn-secondary" data-ci="ok">${waterEsc(t('water_ci_ok'))}</button>
            <button type="button" class="btn-secondary" data-ci="hard">${waterEsc(t('water_ci_hard'))}</button>
        </div>
        <button type="button" class="btn-clear-specific" data-ci="later">${waterEsc(t('water_ci_later'))}</button>
    </div>`;
    ov.addEventListener('click', async e => {
        if (e.target === ov) { close(); return; }
        const b = e.target.closest('[data-ci]');
        if (b) {
            const a = b.dataset.ci;
            if (a === 'later') { try { localStorage.setItem('weekwise_water_ci_later_' + currentUserId, addDaysToDateStr(getLocalDateString(), 3)); } catch {} close(); return; }
            await save(a);
            if (a === 'great') { close(); waterFireworks(); showAppToast(t('water_ci_great_msg')); return; }
            waterCheckinTips(ov);
            return;
        }
        const act = e.target.closest('[data-tip-act]');
        if (!act) { if (e.target.closest('[data-ci-close]')) close(); return; }
        const k = act.dataset.tipAct;
        act.disabled = true;
        if (k === 'shop') {
            const r = typeof shopAddSmart === 'function' ? await shopAddSmart(t('water_ci_shop_item')) : null;
            act.textContent = r ? `✓ ${t('water_ci_shop_added')}` : act.textContent;
        } else if (k === 'count') {
            const ml = waterP().bottle.ml;
            await waterSavePrefs({ bottle: { on: true, ml }, goal: Math.max(1, Math.round(getWaterDailyGoal() / ml)) * ml });
            act.textContent = `✓ ${t('water_bottle_toggle')}`;
        } else if (k === 'remind') {
            await waterSavePrefs({ remind: { ...waterP().remind, on: true } });
            act.textContent = `✓ ${t('water_remind_label')}`;
            if (typeof Notification !== 'undefined' && Notification.permission !== 'granted' && typeof requestNotificationPermissionFromSettings === 'function') requestNotificationPermissionFromSettings();
        } else if (k === 'smaller') {
            const b2 = waterBottle();
            const goal = getWaterDailyGoal();
            const next = b2 ? Math.max(b2.ml, goal - b2.ml) : Math.max(1000, goal - 500);
            await waterSavePrefs({ goal: next });
            act.textContent = `✓ ${waterFmt(next)}`;
        }
        if (typeof loadWaterData === 'function') loadWaterData();
        if (typeof loadMyDayWater === 'function') loadMyDayWater();
    });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
}
function waterCheckinTips(ov) {
    const sheet = ov.querySelector('.water-ci');
    sheet.innerHTML = `<h3>${waterEsc(t('water_ci_tips_title'))}</h3>
        <ul class="water-ci-tips">${WATER_TIPS.filter(([k]) => !(k === 'count' && waterBottle()) && !(k === 'remind' && waterP().remind.on)).map(([k, act]) => `<li><span>${waterEsc(t('water_ci_tip_' + k))}</span>${act ? `<button type="button" class="water-ci-act" data-tip-act="${act}">${waterEsc(t('water_ci_act_' + act))}</button>` : ''}</li>`).join('')}</ul>
        <button type="button" class="btn-clear-specific" data-ci-close>${waterEsc(t('close_btn'))}</button>`;
}

// ---------- ✦ ביום השלישי באפליקציה: "חדש" שמצביע בדיוק על המים ב"היום שלי" (בקשה מפורשת 2026-12-01) ----------
// פעם אחת (water_prefs.invite), רק למי שעוד לא רשם מים: כמה רוצים לשתות ביום? 1.5 / 2 / 2.5 / 3 ליטר או "אחר".
// אחרי הבחירה - הבועה עוברת ל-"+" ומראה איפה מוסיפים
const WATER_INVITE_GOALS = [1500, 2000, 2500, 3000];
const WATER_CUP_MINI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4.5h12l-1.5 14.6a1.8 1.8 0 0 1-1.8 1.6H9.3a1.8 1.8 0 0 1-1.8-1.6z"/><path d="M6.6 10h10.8"/></svg>';
let waterInviteAsked = false;
// 🍶 כמה בקבוקים ביום - ישר מ"היום שלי" (לפי בקשה מפורשת, 2026-12-02: "ואם בא לי שיהיה 3 בקבוקים? ... או 4 או לא משנה כמה,
// בחירה שלי, כמו הכוסות"): נגיעה בספירה (1/2) פותחת בועה קטנה עם 1–6 או "אחר" - היעד = בקבוקים × גודל הבקבוק
function waterBottlePickOpen(anchor) {
    document.querySelectorAll('.water-bp').forEach(x => x.remove());
    const b = waterBottle();
    if (!b || !anchor) return;
    const cur = waterBottleGoal();
    const pop = document.createElement('div');
    pop.className = 'water-inv water-bp';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', t('water_bottle_per_day'));
    pop.innerHTML = `<p class="water-inv-q">${waterBottleSvg(0.6, 'is-inline')} ${waterEsc(t('water_bottle_per_day'))}</p>
        <div class="water-inv-goals">${[1, 2, 3, 4, 5, 6].map(n => `<button type="button" class="${n === cur ? 'on' : ''}" data-bp="${n}" aria-pressed="${n === cur}"><bdi>${n}</bdi></button>`).join('')}<button type="button" data-bp-other>${waterEsc(t('water_drink_other'))}</button></div>
        <form class="water-inv-own hidden"><input type="number" inputmode="numeric" min="1" max="20" step="1" aria-label="${waterEsc(t('water_bottle_per_day'))}"><button type="submit" class="btn-primary" aria-label="${waterEsc(t('water_bottle_per_day'))}">✓</button></form>
        <button type="button" class="water-bp-cups" data-bp-cups>${WATER_CUP_MINI}<span>${waterEsc(t('water_bp_to_cups'))}</span></button>
        <i class="water-inv-arrow" aria-hidden="true"></i>`;
    const place = () => {
        if (!anchor.isConnected) { done(); return; }
        const r = anchor.getBoundingClientRect();
        const w = Math.min(300, innerWidth - 32);
        pop.style.width = w + 'px';
        const h = pop.offsetHeight;
        const cx = r.left + r.width / 2;
        const left = Math.min(Math.max(16, cx - w / 2), innerWidth - 16 - w);
        const above = r.top > h + 24;
        pop.style.left = left + 'px';
        pop.style.top = (above ? r.top - h - 14 : r.bottom + 14) + 'px';
        pop.classList.toggle('is-below', !above);
        pop.style.setProperty('--arrow-x', Math.min(Math.max(14, cx - left - 8), w - 30) + 'px');
    };
    const outside = e => { if (!pop.contains(e.target) && e.target !== anchor) done(); };
    const done = () => { pop.remove(); removeEventListener('resize', place); document.removeEventListener('click', outside, true); };
    const choose = async n => {
        n = Math.round(Number(n));
        if (!(n >= 1 && n <= 20)) return;
        done();
        await waterSavePrefs({ goal: n * waterBottle().ml });
        if (typeof loadMyDayWater === 'function') await loadMyDayWater();
        if (typeof loadWaterData === 'function') loadWaterData();
    };
    // 🥛 "לספור בכוסות" - בעדינות בתחתית הבועה (בקשתה 2026-12-07: "שבפתיחה של זה כבר יהיה האפשרות לשנות לכוסות שיהיה עדין"):
    // מכבה את הבקבוק, היעד היומי נשאר אותו דבר
    const toCups = async () => {
        done();
        await waterSavePrefs({ bottle: { ...waterP().bottle, on: false } });
        if (typeof loadMyDayWater === 'function') await loadMyDayWater();
        if (typeof loadWaterData === 'function') loadWaterData();
    };
    pop.addEventListener('click', e => {
        if (e.target.closest('[data-bp-cups]')) { toCups(); return; }
        const c = e.target.closest('[data-bp]');
        if (c) { choose(c.dataset.bp); return; }
        if (e.target.closest('[data-bp-other]')) { const f = pop.querySelector('.water-inv-own'); f.classList.remove('hidden'); f.querySelector('input').focus(); place(); }
    });
    pop.querySelector('.water-inv-own').addEventListener('submit', e => { e.preventDefault(); choose(e.target.querySelector('input').value); });
    document.body.appendChild(pop);
    place();
    addEventListener('resize', place);
    setTimeout(() => document.addEventListener('click', outside, true), 0);
}
function waterAppDay() {
    if (!currentUserCreatedAt) return 0;
    const born = getLocalDateString(new Date(currentUserCreatedAt));
    return Math.round((Date.parse(getLocalDateString() + 'T12:00:00') - Date.parse(born + 'T12:00:00')) / 86400000) + 1;
}
async function waterInvite() {
    if (waterInviteAsked || !supabaseClient || !currentUserId) return;
    waterInviteAsked = true;
    if (waterAppDay() < 3) return;
    await waterLoadPrefs();
    if (waterP().invite || waterP().quiz) return;
    const { data, error } = await supabaseClient.from('water_logs').select('id').eq('user_id', currentUserId).limit(1);
    if (error) return;
    if (data && data.length) { await waterSavePrefs({ invite: 'had' }); return; }
    const tile = document.getElementById('myday-water-tile');
    if (!tile || tile.classList.contains('hidden') || !tile.getClientRects().length) return;
    if (document.querySelector('.tab-content.active-tab, .water-cups-ov, .apple-modal.open, .app-tour-spot, .water-inv')) return;
    waterInviteOpen(tile);
}
function waterInviteOpen(tile) {
    document.querySelectorAll('.water-inv').forEach(x => x.remove());
    const pop = document.createElement('div');
    pop.className = 'water-inv';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', t('water_inv_q'));
    let target = tile;
    const place = () => {
        if (!target.isConnected) { done(); return; }
        const r = target.getBoundingClientRect();
        const w = Math.min(320, innerWidth - 32);
        pop.style.width = w + 'px';
        const h = pop.offsetHeight;
        const cx = r.left + r.width / 2;
        const left = Math.min(Math.max(16, cx - w / 2), innerWidth - 16 - w);
        const above = r.top > h + 24;
        pop.style.left = left + 'px';
        pop.style.top = (above ? r.top - h - 14 : r.bottom + 14) + 'px';
        pop.classList.toggle('is-below', !above);
        pop.style.setProperty('--arrow-x', Math.min(Math.max(14, cx - left - 8), w - 30) + 'px');
    };
    const done = () => {
        pop.remove(); tile.classList.remove('water-inv-ring'); target.classList.remove('water-inv-ring');
        removeEventListener('resize', place); document.removeEventListener('scroll', place, true);
        document.removeEventListener('click', outside, true);
    };
    const outside = e => {
        if (pop.contains(e.target)) return;
        if (!pop.classList.contains('is-done')) waterSavePrefs({ invite: `no:${getLocalDateString()}` });
        done();
    };
    const choose = async ml => {
        if (!(ml >= 250)) return;
        await waterSavePrefs({ invite: `yes:${getLocalDateString()}`, goal: Math.min(10000, ml) });
        if (typeof loadMyDayWater === 'function') await loadMyDayWater();
        // שלב 2: הבועה עוברת ל-"+" - כאן מוסיפים
        target = tile.querySelector('.myday-water-add') || tile;
        tile.classList.remove('water-inv-ring'); target.classList.add('water-inv-ring');
        pop.classList.add('is-done');
        pop.innerHTML = `<p class="water-inv-q">${waterEsc(t('water_inv_plus').replace('{amount}', waterBig(getWaterDailyGoal())))}</p><i class="water-inv-arrow" aria-hidden="true"></i>`;
        place();
        setTimeout(done, 6000);
    };
    pop.innerHTML = `<span class="water-inv-new">${waterEsc(t('water_inv_new'))}</span>
        <p class="water-inv-q">${waterEsc(t('water_inv_q'))}</p>
        <div class="water-inv-goals">${WATER_INVITE_GOALS.map(ml => `<button type="button" data-inv-goal="${ml}">${waterEsc(waterBig(ml))}</button>`).join('')}<button type="button" data-inv-other>${waterEsc(t('water_drink_other'))}</button></div>
        <form class="water-inv-own hidden"><input type="number" inputmode="decimal" min="0" step="any" aria-label="${waterEsc(t('water_goal_label_unit').replace('{unit}', waterUnitLabel()))}" placeholder="${waterEsc(t('water_custom_ph_unit').replace('{unit}', waterUnitLabel()))}"><button type="submit" class="btn-primary" aria-label="${waterEsc(t('water_inv_q'))}">✓</button></form>
        <button type="button" class="water-inv-no" data-inv-no>${waterEsc(t('water_inv_no'))}</button>
        <i class="water-inv-arrow" aria-hidden="true"></i>`;
    pop.addEventListener('click', e => {
        const g = e.target.closest('[data-inv-goal]');
        if (g) { choose(Number(g.dataset.invGoal)); return; }
        if (e.target.closest('[data-inv-other]')) { const f = pop.querySelector('.water-inv-own'); f.classList.remove('hidden'); f.querySelector('input').focus(); place(); return; }
        if (e.target.closest('[data-inv-no]')) { waterSavePrefs({ invite: `no:${getLocalDateString()}` }); done(); return; }
        if (pop.classList.contains('is-done')) done();
    });
    pop.querySelector('.water-inv-own').addEventListener('submit', e => { e.preventDefault(); choose(waterToMl(e.target.querySelector('input').value)); });
    document.body.appendChild(pop);
    tile.classList.add('water-inv-ring');
    place();
    addEventListener('resize', place); document.addEventListener('scroll', place, true);
    setTimeout(() => document.addEventListener('click', outside, true), 0);
}

// 🍶 במסך הבית ("היום שלי"): במצב בקבוק - בקבוק שמתמלא, "1.5/4", ו"+" מוסיף בקבוק שלם
let myDayWaterCupHtml = null;
if (typeof loadMyDayWater === 'function') {
    const origLoadMyDayWater = loadMyDayWater;
    loadMyDayWater = async function () {
        const tile = document.getElementById('myday-water-tile');
        const b = waterBottle();
        // שבוע אחרי ההתחלה - פעם אחת, כמה שניות אחרי שהבית נטען
        if (!waterCheckinAsked) setTimeout(() => { waterCheckin().catch(() => {}); }, 4000);
        // ביום השלישי - "חדש" שמצביע על המים (רק למי שעוד לא רשם מים)
        if (!waterInviteAsked) setTimeout(() => { waterInvite().catch(() => {}); }, 2500);
        const icon = tile && tile.querySelector('svg');
        if (icon && myDayWaterCupHtml === null && !icon.classList.contains('water-bottle-ic')) myDayWaterCupHtml = icon.outerHTML;
        const tip = document.getElementById('myday-water-tip');
        const add = tile && tile.querySelector('.myday-water-add');
        // ⓘ רק בכוסות ("8 כוסות ≈ 2 ליטר"); בבקבוקים בלי הסבר - "2 בקבוקים של 750 = 1,500" ברור מאליו
        // (לפי בקשה מפורשת, 2026-12-02: "לא לרשום את זה את הבקבוקים זה ברור שזה 1500 מל")
        const info = document.querySelector('.myday-water-info');
        if (info) info.style.display = b ? 'none' : '';
        if (b && tip && !tip.classList.contains('hidden')) toggleMyDayWaterInfo();
        if (!b) {
            const v = document.getElementById('myday-water-value');
            if (v && v.classList.contains('water-bp-open')) { v.onclick = null; v.onkeydown = null; ['role', 'tabindex', 'aria-label'].forEach(a => v.removeAttribute(a)); v.classList.remove('water-bp-open'); }
            if (icon && icon.classList.contains('water-bottle-ic') && myDayWaterCupHtml) icon.outerHTML = myDayWaterCupHtml;
            if (tip) tip.textContent = t('myday_water_info');
            if (add) add.setAttribute('aria-label', t('myday_water_add_aria'));
            return origLoadMyDayWater.apply(this, arguments);
        }
        if (!tile || !supabaseClient || !currentUserId) return;
        const total = await waterTodayTotal();
        const goalN = waterBottleGoal();
        const value = document.getElementById('myday-water-value');
        if (value) {
            value.textContent = `${waterBottleCount(total).toLocaleString(currentLang)}/${goalN}`;
            // נגיעה בספירה - כמה בקבוקים ביום (1–6 או כל מספר)
            value.setAttribute('role', 'button');
            value.setAttribute('tabindex', '0');
            value.setAttribute('aria-label', t('water_bottle_per_day'));
            value.classList.add('water-bp-open');
            value.onclick = e => { e.stopPropagation(); waterBottlePickOpen(value); };
            value.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); waterBottlePickOpen(value); } };
        }
        const cur = tile.querySelector('svg');
        if (cur) cur.outerHTML = waterBottleSvg(total / (goalN * b.ml), 'is-tile');
        if (add) add.setAttribute('aria-label', t('water_bottle_add_aria'));
    };
}
if (typeof addMyDayWaterGlass === 'function') {
    const origAddGlass = addMyDayWaterGlass;
    addMyDayWaterGlass = async function (btn) {
        const b = waterBottle();
        if (!b) return origAddGlass.apply(this, arguments);
        if (btn) btn.disabled = true;
        try { await addWaterLog(b.ml); } finally { if (btn) btn.disabled = false; }
        await loadMyDayWater();
    };
}

document.addEventListener('DOMContentLoaded', () => { try { waterRenderControls(); } catch {} });
