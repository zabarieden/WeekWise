// --- 🥗 "תזונה" ב"היום שלי" = הציר של היום באוכל ---
// הבחירה שלה (2026-12-08, אפשרות 3 מלוח העיצוב: "אני משנה את הטאב תזונה ל3 הציר של היום יותר טוב"):
// • למעלה: כמה אכלתי מתוך התקציב של היום - היעד + האימונים של אותו יום ("כן יעד יומי כל יום ליומו"), "נשארו X",
//   ובסוף היום (כל הארוחות סומנו) "גירעון היום: X", או "מעל היעד: X"
// • "היום שלי באוכל" + ✎ = התפריט הקבוע במעקב הארוחות
// • קו אנכי: ארוחה שנאכלה (✓), ארוחה שעוד לא (עיגול), והארוחה של עכשיו מודגשת עם "אכלתי" / "חלופה: X" / "במקום…" /
//   "עריכה". האימון - נקודה משלו בתוך היום ("~250 נשרפו"). מתחת לקו - הצעדים של היעדים (מה מפריע לי, מים...)
// התפריט הקבוע = הפריטים של בלוק האוכל בשגרה (routine_items: kcal, protein, meal_slot = השורה במעקב הארוחות, וחלופה אחת:
// alt_title / alt_kcal / alt_protein). "במקום…" - רק להיום (routine_item_day_notes.swap_*). ✓ "אכלתי" רושם במעקב הארוחות
// (calorie_tracker, meal_type = השורה של הארוחה, או rt_<id> לפריט בלי שורה) וגם ✓ בשגרה; ביטול - מוחק את שניהם.
// במעקב הארוחות: המתג "חוזר כל יום" הופך את הטופס לתפריט הקבוע ("שמירת התפריט הקבוע"), ו"הוספה" מכניסה אותו לבלוק
// ("שבלוק האוכל ופה שמירת התפריט יהיה ביחד... ואז שם עושים רק הוסף פעם אחת"). נטען אחרי app.js ו-home.js

// השורות של מעקב הארוחות, בסדר של היום (ארוחה 1, נשנושים 1, ארוחה 2...)
const FD_SLOTS = ['meal_1', 'meal_4', 'meal_2', 'snack', 'meal_3', 'snack_extra1', 'meal_extra1', 'snack_extra2', 'meal_extra2', 'snack_extra3'];
const FD_SLOT_LABEL = { meal_1: 'meal_label_1', meal_4: 'meal_label_4', meal_2: 'meal_label_2', snack: 'meal_label_snack', meal_3: 'meal_label_3', snack_extra1: 'meal_label_snack_3', meal_extra1: 'meal_label_meal_4', snack_extra2: 'meal_label_snack_4', meal_extra2: 'meal_label_meal_5', snack_extra3: 'meal_label_snack_5' };
// מקום בציר לארוחה בלי שעה - לפי השורה שלה (רק לסדר, לא מוצג)
const FD_SLOT_ORDER_MIN = { meal_1: 480, meal_4: 630, meal_2: 780, snack: 960, meal_3: 1140, snack_extra1: 1230, meal_extra1: 1260, snack_extra2: 1290, meal_extra2: 1320, snack_extra3: 1350 };
const FD_CHECK_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const FD_BOLT_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M13 2L5 13h6l-1 9 8-11h-6l1-9z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const FD_PEN_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M13.5 6.5l4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const FD_SEARCH_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16 16l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';

let fdDay = { date: null, tracker: [], sessions: [] };
let fdOpenKey = null;        // הנקודה שהכפתורים שלה פתוחים (null = הארוחה של עכשיו, '-' = אף אחת)
let fdMenuMode = false;      // המתג "חוזר כל יום" במעקב הארוחות - רק בזמן שעורכים את התפריט הקבוע (לא נשמר)
let fdWeightTried = false;
const fdBusy = new Set();

function fdEsc(s) { return escapeHtmlForReport(s == null ? '' : String(s)); }
function fdNum(n) { return Math.round(Number(n) || 0).toLocaleString(currentLang); }
function fdKcalText(n) { return `${fdNum(n)} ${t('calories_unit')}`; }
function fdSlotLabel(slot) { return FD_SLOT_LABEL[slot] ? t(FD_SLOT_LABEL[slot]) : ''; }
function fdMealType(it) { return it.meal_slot && FD_SLOTS.includes(it.meal_slot) ? it.meal_slot : `rt_${it.id}`; }
function fdIntOrNull(v) { const n = parseInt(v, 10); return Number.isFinite(n) && n >= 0 ? Math.min(5000, n) : null; }
function fdDecOrNull(v) { const n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) && n >= 0 ? Math.min(500, Math.round(n * 10) / 10) : null; }
// פריט של בלוק האוכל בשגרה = ארוחה בתפריט
function fdIsMenuItem(it) { return !!it && typeof routineIsFoodBlockName === 'function' && routineIsFoodBlockName(it.block_name); }

// --- מה נרשם היום ומה נשרף (נטען ביחד עם "היום שלי", ב-loadTodayTasks) ---
async function fdLoadDay(dateStr) {
    if (!supabaseClient || !currentUserId) return fdDay;
    try {
        // המשקל להערכת השריפה - פעם אחת (בלי משקל: 70 ק"ג, ולכן תמיד "~")
        if (!fdWeightTried && typeof burnWeightKg !== 'undefined' && burnWeightKg == null && typeof refreshBurnWeight === 'function') { fdWeightTried = true; await refreshBurnWeight(); }
        // ההגדרות מהחשבון (התשובה של היום ל"איך היה היום?" והיום החופשי השבועי) - פעם אחת
        if (typeof calLoadServerPrefs === 'function') await calLoadServerPrefs();
        const [tr, ss] = await Promise.all([
            supabaseClient.from('calorie_tracker').select('id, meal_type, food_description, calories, protein_grams, source').eq('user_id', currentUserId).eq('date', dateStr),
            supabaseClient.from('sport_sessions').select('id, sport_type, custom_type_name, duration_minutes, distance_km, calories_burned, source_workout_id, intensity, sets, created_at').eq('user_id', currentUserId).eq('session_date', dateStr),
        ]);
        if (!tr.error && !ss.error) fdDay = { date: dateStr, tracker: tr.data || [], sessions: ss.data || [] };
    } catch (e) { console.error('food day failed', e); }
    return fdDay;
}

// המצב של ארוחה מהתפריט היום: מה מתוכנן (או "במקום…" של היום), מה נרשם בפועל, והאם נאכלה (✓ בשגרה או רישום במעקב)
function fdItemState(it, routine) {
    const today = getLocalDateString();
    const dn = routine && routine.notes ? routine.notes.get(it.id) : null;
    const mealType = fdMealType(it);
    const logged = fdDay.date === today ? fdDay.tracker.find(r => r.meal_type === mealType) || null : null;
    const swap = dn && dn.swap_title ? { title: dn.swap_title, kcal: dn.swap_kcal, protein: dn.swap_protein } : null;
    const plan = swap || { title: it.title, kcal: it.kcal, protein: it.protein };
    const checked = !!(routine && routine.doneIds && routine.doneIds.has(it.id));
    const shown = logged ? { title: String(logged.food_description || '').trim() || plan.title, kcal: logged.calories, protein: logged.protein_grams } : plan;
    return { done: checked || !!logged, checked, logged, swap, plan, shown, mealType, skipped: !!(dn && dn.skipped) };
}

// ✓ על ארוחה מהתפריט - הרישום במעקב הארוחות בלבד (ה-✓ בשגרה נעשה במקום שקרא). מה שכבר נרשם לאותה ארוחה (למשל במעקב) -
// נשאר כמו שהוא; ביטול מוחק את הרישום (חוץ ממה ש-Nourish+ רשם, שיש לו ✓ משלו)
async function fdLogMeal(it, checked, dateStr) {
    if (!supabaseClient || !currentUserId) return { error: new Error('offline') };
    const date = dateStr || getLocalDateString();
    const mt = fdMealType(it);
    if (checked) {
        const dn = typeof routineDayNotesCache !== 'undefined' ? routineDayNotesCache.get(`${it.id}|${date}`) : null;
        const p = dn && dn.swap_title ? { title: dn.swap_title, kcal: dn.swap_kcal, protein: dn.swap_protein } : { title: it.title, kcal: it.kcal, protein: it.protein };
        if (p.kcal == null) return { ok: true };
        const { data: ex, error: e1 } = await supabaseClient.from('calorie_tracker').select('id').eq('user_id', currentUserId).eq('date', date).eq('meal_type', mt).limit(1);
        if (e1) return { error: e1 };
        if (ex && ex.length) return { ok: true };
        const { error } = await supabaseClient.from('calorie_tracker').insert({
            username: currentUsername, user_id: currentUserId, date, meal_type: mt, source: 'routine',
            food_description: String(p.title || it.title || '').slice(0, 300), calories: Math.round(Number(p.kcal) || 0), protein_grams: p.protein != null ? Number(p.protein) : null,
        });
        return error ? { error } : { ok: true };
    }
    const { error } = await supabaseClient.from('calorie_tracker').delete().eq('user_id', currentUserId).eq('date', date).eq('meal_type', mt).or('source.is.null,source.neq.new_me');
    return error ? { error } : { ok: true };
}
// אחרי רישום / מחיקה: מעקב הארוחות (אם הוא על היום), תג הקלוריות בבית והסיכומים
function fdAfterLog() {
    if (typeof refreshTodayNutritionViewIfOpen === 'function') refreshTodayNutritionViewIfOpen();
    if (typeof loadStats === 'function') loadStats();
}
// ✓ "אכלתי" מהציר, מהשורה ב"הכול", מהפס הסגור או מהפוקוס
async function fdEat(it, checked) {
    if (fdBusy.has(it.id)) return;
    fdBusy.add(it.id);
    try {
        const r = await fdLogMeal(it, checked);
        if (r.error) { console.error('food log failed', r.error); showAppToast(t('error_not_connected'), 'error'); loadTodayTasks(); return; }
        fdOpenKey = null;
        fdAfterLog();
        await myDayToggleRoutine(it, checked);
    } finally { fdBusy.delete(it.id); }
}

// "במקום…" / "חלופה" - רק להיום (השורה של היום ב-routine_item_day_notes; ההערה ו"לא היום" נשארים כמו שהם)
async function fdSaveSwap(it, swap) {
    const date = getLocalDateString();
    const key = `${it.id}|${date}`;
    const cur = routineDayNotesCache.get(key) || { skipped: false, note: '' };
    let res;
    if (!swap && !cur.skipped && !cur.note) {
        res = await supabaseClient.from('routine_item_day_notes').delete().eq('item_id', it.id).eq('note_date', date).eq('user_id', currentUserId);
        if (!res.error) routineDayNotesCache.delete(key);
    } else {
        const fields = { swap_title: swap ? String(swap.title || '').trim().slice(0, 200) || null : null, swap_kcal: swap ? fdIntOrNull(swap.kcal) : null, swap_protein: swap ? fdDecOrNull(swap.protein) : null };
        res = await supabaseClient.from('routine_item_day_notes').upsert({ item_id: it.id, user_id: currentUserId, note_date: date, skipped: !!cur.skipped, note: cur.note || null, ...fields, updated_at: new Date().toISOString() }, { onConflict: 'item_id,note_date' });
        if (!res.error) routineDayNotesCache.set(key, { ...cur, ...fields });
    }
    if (res.error) { console.error('food swap failed', res.error); showAppToast(t('error_not_connected'), 'error'); return false; }
    fdOpenKey = null;
    loadTodayTasks();
    return true;
}
// שמירה של הארוחה עצמה בתפריט (השם, הקלוריות, החלופה)
async function fdSaveItem(it, fields) {
    const { error } = await supabaseClient.from('routine_items').update(fields).eq('id', it.id).eq('user_id', currentUserId);
    if (error) { console.error('food item save failed', error); showAppToast(t('error_not_connected'), 'error'); return false; }
    Object.assign(it, fields);
    if (typeof dailyBoardItemsCache !== 'undefined') dailyBoardItemsCache.forEach(x => { if (x.id === it.id) Object.assign(x, fields); });
    const board = document.getElementById('modal-daily-board');
    if (board && board.classList.contains('open') && typeof renderDailyBoard === 'function') renderDailyBoard();
    return true;
}
// "חישוב": קלוריות וחלבון לטקסט - בפרימיום ה-AI, ובלעדיו המאגר; מה שלא זוהה - חלון עם הצעות או הזנה ידנית (food-find.js)
async function fdEstimate(text) {
    let kcal = 0, protein = null;
    if (typeof isPremiumUser !== 'undefined' && isPremiumUser && supabaseClient && typeof estimateFoodTextViaAI === 'function') {
        try {
            const { data } = await supabaseClient.auth.getSession();
            const token = data && data.session ? data.session.access_token : null;
            if (token) {
                let a = await estimateFoodTextViaAI(token, text);
                if (a.status === 'retry') a = await estimateFoodTextViaAI(token, text);
                if (a.status === 'estimate' && a.calories > 0) { kcal = a.calories; protein = a.proteinGrams; }
            }
        } catch {}
    }
    if (!kcal) { const r = await foodResolve(text); if (!r) return { cancelled: true }; kcal = r.calories; protein = r.protein; }
    return kcal > 0 ? { kcal: Math.round(kcal), protein: protein != null ? Math.round(Number(protein) * 10) / 10 : null } : null;
}
// כפתור "חישוב" ליד שדה טקסט: ממלא את הקלוריות והחלבון שלידו
function fdWireEstimate(btn, titleEl, kcalEl, proteinEl) {
    btn.onclick = async () => {
        const text = titleEl.value.trim();
        if (!text) { showAppToast(t('quick_add_missing_text'), 'error'); titleEl.focus(); return; }
        if (btn.disabled) return;
        btn.disabled = true;
        const label = btn.querySelector('span');
        if (label) label.textContent = t('nm_swap_ai_busy');
        try {
            const r = await fdEstimate(text);
            if (!btn.isConnected) return;
            if (r && r.cancelled) return;
            if (r) { kcalEl.value = r.kcal; if (r.protein != null) proteinEl.value = r.protein; }
            else showAppToast(t('quick_add_cant_estimate'), 'error');
        } finally {
            btn.disabled = false;
            if (label) label.textContent = t('nm_swap_ai_go');
        }
    };
}
function fdAiBtnHtml() {
    return `<button type="button" class="fd-ai-btn">${typeof SPARK_ICON !== 'undefined' ? SPARK_ICON : ''}<span>${fdEsc(t('nm_swap_ai_go'))}</span></button>`;
}
function fdNumsHtml(cls, kcal, protein) {
    return `<div class="fd-nums">
        <label class="fd-num"><span>${fdEsc(t('calories_input_placeholder'))}</span><input type="number" inputmode="numeric" min="0" max="5000" class="rdn-input ${cls}-kcal" value="${kcal != null ? fdEsc(kcal) : ''}"></label>
        <label class="fd-num"><span>${fdEsc(t('protein_input_placeholder'))}</span><input type="number" inputmode="decimal" min="0" max="500" step="0.1" class="rdn-input ${cls}-protein" value="${protein != null ? fdEsc(protein) : ''}"></label>
    </div>`;
}

// --- "במקום…": ארוחה אחרת רק להיום - מהארוחות הקבועות, או לכתוב לבד עם "חישוב"; ואפשר לשמור גם כחלופה קבועה ---
async function fdOpenInstead(it, st) {
    const original = it.title;
    const cur = st && st.swap ? st.swap : null;
    const head = t('fd_instead_title').replace('{name}', original);
    const layer = routineSheet(`
        <h3 class="rdn-title">${fdEsc(head)}</h3>
        <label class="fd-search">${FD_SEARCH_SVG}<input type="search" class="fd-search-input" placeholder="${fdEsc(t('fd_search_saved'))}" aria-label="${fdEsc(t('fd_search_saved'))}"></label>
        <div class="fd-saved-list"></div>
        <p class="fd-or"><span>${fdEsc(t('fd_or_write'))}</span></p>
        <div class="fd-write"><input type="text" class="rdn-input fd-w-title" maxlength="200" value="${cur ? fdEsc(cur.title) : ''}" placeholder="${fdEsc(t('fd_what_instead'))}" aria-label="${fdEsc(t('fd_what_instead'))}">${fdAiBtnHtml()}</div>
        ${fdNumsHtml('fd-w', cur ? cur.kcal : null, cur ? cur.protein : null)}
        <label class="fd-check-row"><input type="checkbox" class="fd-w-alt"><span>${fdEsc(t('fd_save_as_alt').replace('{name}', original))}</span></label>
        <div class="rdn-actions fd-actions-col"><button type="button" class="btn-primary fd-w-save">${fdEsc(t('fd_swap_today'))}</button><button type="button" class="btn-secondary rdn-close">${fdEsc(t('nm_ch_not_now'))}</button></div>`, head);
    const titleEl = layer.querySelector('.fd-w-title');
    const kcalEl = layer.querySelector('.fd-w-kcal');
    const proteinEl = layer.querySelector('.fd-w-protein');
    const search = layer.querySelector('.fd-search-input');
    const list = layer.querySelector('.fd-saved-list');
    fdWireEstimate(layer.querySelector('.fd-ai-btn'), titleEl, kcalEl, proteinEl);
    layer.querySelector('.rdn-close').onclick = () => layer.remove();
    let presets = typeof cachedPresets !== 'undefined' && Array.isArray(cachedPresets) ? cachedPresets.slice() : [];
    const renderList = () => {
        const q = search.value.trim().toLowerCase();
        const pool = presets.filter(p => p && p.food_name && (!q || String(p.food_name).toLowerCase().includes(q)))
            .sort((a, b) => String(b.last_used_at || '').localeCompare(String(a.last_used_at || '')) || String(a.food_name).localeCompare(String(b.food_name), currentLang));
        list.innerHTML = pool.slice(0, 5).map(p => `<button type="button" class="fd-saved-item" data-id="${fdEsc(p.id)}"><span class="fd-saved-name">${fdEsc(p.food_name)}</span><span class="fd-saved-kcal">${fdEsc(fdKcalText(p.calories))}</span></button>`).join('');
        list.classList.toggle('hidden', !pool.length);
        list.querySelectorAll('.fd-saved-item').forEach(b => {
            b.onclick = () => {
                const p = presets.find(x => String(x.id) === b.dataset.id);
                if (!p) return;
                titleEl.value = p.food_name;
                kcalEl.value = p.calories != null ? p.calories : '';
                proteinEl.value = p.protein_grams != null ? p.protein_grams : '';
                list.querySelectorAll('.fd-saved-item').forEach(x => x.classList.toggle('on', x === b));
                if (typeof markPresetUsed === 'function') markPresetUsed(p.id);
            };
        });
    };
    search.addEventListener('input', renderList);
    renderList();
    if (!presets.length && supabaseClient && currentUserId) {
        const { data } = await supabaseClient.from('meal_presets').select('*').eq('user_id', currentUserId);
        presets = data || [];
        if (typeof cachedPresets !== 'undefined' && !cachedPresets.length) cachedPresets = presets.slice();
        if (layer.isConnected) renderList();
    }
    layer.querySelector('.fd-w-save').onclick = async e => {
        const btn = e.currentTarget;
        if (btn.disabled) return;
        const title = titleEl.value.trim().slice(0, 200);
        if (!title) { showAppToast(t('quick_add_missing_text'), 'error'); titleEl.focus(); return; }
        btn.disabled = true;
        let kcal = fdIntOrNull(kcalEl.value), protein = fdDecOrNull(proteinEl.value);
        // בלי קלוריות - ההערכה המקומית (בלי AI; "חישוב" הוא ה-AI)
        if (kcal == null) { try { const m = foodLookupStatus(title); if (m.status === 'ok' && m.calories > 0) { kcal = Math.round(m.calories); if (protein == null && m.protein != null) protein = fdDecOrNull(m.protein); } } catch {} }
        if (layer.querySelector('.fd-w-alt').checked && !(await fdSaveItem(it, { alt_title: title, alt_kcal: kcal, alt_protein: protein }))) { btn.disabled = false; return; }
        if (await fdSaveSwap(it, { title, kcal, protein })) layer.remove();
        else btn.disabled = false;
    };
    setTimeout(() => (cur ? titleEl : search).focus(), 60);
}

// --- "עריכה": הארוחה בתפריט הקבוע (שם, קלוריות, חלבון) והחלופה הקבועה שלה, עם "חישוב" לכל אחת ---
function fdOpenEdit(it, focusAlt) {
    const slot = it.meal_slot && FD_SLOT_LABEL[it.meal_slot] ? fdSlotLabel(it.meal_slot) : '';
    const layer = routineSheet(`
        <h3 class="rdn-title">${fdEsc(t('fd_edit_title'))}${slot ? `<small>${fdEsc(slot)}</small>` : ''}</h3>
        <div class="fd-edit-sec">
            <label class="fd-field-label" for="fd-e-title">${fdEsc(t('fd_meal_name'))}</label>
            <div class="fd-write"><input id="fd-e-title" type="text" class="rdn-input fd-e-title" maxlength="200" value="${fdEsc(it.title)}">${fdAiBtnHtml()}</div>
            ${fdNumsHtml('fd-e', it.kcal, it.protein)}
        </div>
        <div class="fd-edit-sec fd-alt-sec">
            <label class="fd-field-label" for="fd-e-alt">${fdEsc(t('fd_alt_label'))}</label>
            <div class="fd-write"><input id="fd-e-alt" type="text" class="rdn-input fd-a-title" maxlength="200" value="${fdEsc(it.alt_title || '')}">${fdAiBtnHtml()}</div>
            ${fdNumsHtml('fd-a', it.alt_kcal, it.alt_protein)}
        </div>
        <div class="rdn-actions"><button type="button" class="btn-primary fd-e-save">${fdEsc(t('save_generic'))}</button><button type="button" class="btn-secondary rdn-close">${fdEsc(t('close_btn'))}</button></div>`, t('fd_edit_title'));
    const q = s => layer.querySelector(s);
    const [aiMain, aiAlt] = layer.querySelectorAll('.fd-ai-btn');
    fdWireEstimate(aiMain, q('.fd-e-title'), q('.fd-e-kcal'), q('.fd-e-protein'));
    fdWireEstimate(aiAlt, q('.fd-a-title'), q('.fd-a-kcal'), q('.fd-a-protein'));
    q('.rdn-close').onclick = () => layer.remove();
    q('.fd-e-save').onclick = async e => {
        const btn = e.currentTarget;
        if (btn.disabled) return;
        const title = q('.fd-e-title').value.trim().slice(0, 200);
        if (!title) { showAppToast(t('quick_add_missing_text'), 'error'); q('.fd-e-title').focus(); return; }
        const altTitle = q('.fd-a-title').value.trim().slice(0, 200);
        btn.disabled = true;
        const ok = await fdSaveItem(it, {
            title, kcal: fdIntOrNull(q('.fd-e-kcal').value), protein: fdDecOrNull(q('.fd-e-protein').value),
            alt_title: altTitle || null, alt_kcal: altTitle ? fdIntOrNull(q('.fd-a-kcal').value) : null, alt_protein: altTitle ? fdDecOrNull(q('.fd-a-protein').value) : null,
        });
        if (!ok) { btn.disabled = false; return; }
        layer.remove();
        fdOpenKey = null;
        loadTodayTasks();
    };
    setTimeout(() => (focusAlt ? q('.fd-a-title') : q('.fd-e-title')).focus(), 60);
}

// --- הציר עצמו (נקרא מ-renderMyDayTimeline ב-home.js בלשונית "תזונה") ---
function fdSortKey(it) {
    if (it.minutes !== null && it.minutes !== undefined) return it.minutes;
    const slot = it.routineItem ? it.routineItem.meal_slot : null;
    return slot && FD_SLOT_ORDER_MIN[slot] !== undefined ? FD_SLOT_ORDER_MIN[slot] : 3000;
}
function fdNodeKey(it, i) {
    if (it.routineItem) return `r:${it.routineItem.id}`;
    if (it.nmSlot) return `n:${it.nmSlot}`;
    return `t:${i}:${it.title}`;
}
function fdRefresh() { if (typeof setMyDayFilter === 'function') setMyDayFilter(myDayFilter); }
function fdActions(it) {
    const ate = { label: t('nm_hud_ate'), main: true, run: () => it.toggle(true) };
    const undo = { label: t('fd_undo'), run: () => it.toggle(false) };
    if (it.routineItem && it.fd) {
        const ri = it.routineItem, st = it.fd;
        const edit = { label: t('nm_edit'), run: () => fdOpenEdit(ri, false) };
        if (it.done) return [undo, edit];
        const alt = st.swap ? { label: t('fd_swap_undo'), run: () => fdSaveSwap(ri, null) }
            : ri.alt_title ? { label: t('fd_alt').replace('{name}', ri.alt_title), run: () => fdSaveSwap(ri, { title: ri.alt_title, kcal: ri.alt_kcal, protein: ri.alt_protein }) }
            : { label: t('fd_alt_add'), run: () => fdOpenEdit(ri, true) };
        return [ate, alt, { label: t('fd_instead'), run: () => fdOpenInstead(ri, st) }, edit];
    }
    if (it.nmSlot) {
        const refresh = () => { if (typeof nmRenderHomeTile === 'function') nmRenderHomeTile(); loadTodayTasks(); };
        const details = { label: t('fd_details'), run: () => (typeof nmOpenMealDetails === 'function' ? nmOpenMealDetails(it.nmSlot, refresh) : null) };
        if (it.done) return [undo, details];
        return [ate, { label: t('nm_swap'), run: () => (typeof nmOpenMealFromOutside === 'function' ? nmOpenMealFromOutside(it.nmSlot, refresh) : null) }, details];
    }
    const out = [it.done ? undo : ate];
    if (it.open) out.push({ label: t('nm_edit'), run: () => it.open() });
    return out;
}
function fdMealNode(it, key, state, expanded) {
    const li = document.createElement('li');
    li.className = `fd-node is-${state}${it.skipped && !it.done ? ' is-skipped' : ''}`;
    const row = document.createElement('div');
    row.className = 'fd-row';
    const name = it.fd ? it.fd.shown.title : it.title;
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'fd-dot';
    dot.setAttribute('aria-label', t(it.done ? 'fd_uneat_aria' : 'fd_eat_aria').replace('{name}', name));
    dot.setAttribute('aria-pressed', String(!!it.done));
    dot.innerHTML = `<span class="fd-dot-i" aria-hidden="true">${it.done ? FD_CHECK_SVG : ''}</span>`;
    dot.onclick = () => { if (dot.disabled) return; dot.disabled = true; it.toggle(!it.done); };
    // שם הארוחה (ארוחה 1 / השעה), מה אוכלים, ובקטן: "במקום X · רק היום", "לא היום", ההערה
    const time = it.minutes !== null && it.minutes !== undefined ? myDayFormatMinutes(it.minutes) : '';
    const slot = it.routineItem && it.routineItem.meal_slot ? fdSlotLabel(it.routineItem.meal_slot) : '';
    const label = [it.nmSlot && typeof NM_NAME !== 'undefined' ? NM_NAME : slot, time].filter(Boolean).join(' · ');
    const tags = [];
    if (it.fd && name !== it.routineItem.title) tags.push(t(it.fd.logged ? 'fd_logged_tag' : 'fd_swap_tag').replace('{name}', it.routineItem.title));
    if (it.skipped && !it.done) tags.push(t('routine_skip_today'));
    if (it.note) tags.push(it.note);
    const main = document.createElement('button');
    main.type = 'button';
    main.className = 'fd-main';
    main.setAttribute('aria-expanded', String(expanded));
    main.innerHTML = `${label ? `<span class="fd-label">${fdEsc(label)}</span>` : ''}<span class="fd-name">${fdEsc(name)}</span>${tags.length ? `<span class="fd-tag">${fdEsc(tags.join(' · '))}</span>` : ''}`;
    main.onclick = () => { fdOpenKey = expanded ? '-' : key; fdRefresh(); };
    row.append(dot, main);
    const kcal = it.fd ? it.fd.shown.kcal : it.kcal;
    if (kcal !== null && kcal !== undefined && kcal !== '') {
        const k = document.createElement('span');
        k.className = 'fd-kcal';
        k.textContent = fdKcalText(kcal);
        row.appendChild(k);
    }
    li.appendChild(row);
    if (expanded) {
        const grid = document.createElement('div');
        grid.className = 'fd-acts';
        fdActions(it).forEach(a => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'fd-act' + (a.main ? ' is-main' : '');
            b.textContent = a.label;
            b.onclick = async () => {
                if (b.disabled) return;
                b.disabled = true;
                try { await a.run(); } finally { if (b.isConnected) b.disabled = false; }
            };
            grid.appendChild(b);
        });
        li.appendChild(grid);
    }
    return li;
}
// 🏃 אימון של היום - נקודה משלו בתוך היום, עם הקלוריות שנשרפו (הן כבר בתקציב שלמעלה)
function fdBurnNode(s) {
    const li = document.createElement('li');
    li.className = 'fd-node is-burn';
    const kcal = typeof sportSessionKcal === 'function' ? sportSessionKcal(s) : Number(s.calories_burned) || 0;
    const name = typeof wkSessionName === 'function' ? wkSessionName(s) : (typeof sportTypeLabel === 'function' ? sportTypeLabel(s) : '');
    const mins = Number(s.duration_minutes) || 0;
    const what = [name, mins ? t('recipe_meta_minutes').replace('{n}', mins) : ''].filter(Boolean).join(' · ');
    li.innerHTML = `<div class="fd-row"><span class="fd-dot is-static"><span class="fd-dot-i" aria-hidden="true">${FD_BOLT_SVG}</span></span><span class="fd-main is-static"><span class="fd-label">${fdEsc(t('fd_workout'))}</span><span class="fd-name">${fdEsc(what)}</span></span>${kcal > 0 ? `<span class="fd-kcal">${fdEsc(t('fd_burned').replace('{n}', fdNum(kcal)))}</span>` : ''}</div>`;
    return li;
}
// המספרים של היום: הארוחות, מה נאכל, מה נשרף והיעד
function fdDayNums(shown) {
    const today = getLocalDateString();
    const meals = shown.filter(it => it.foodRole !== 'step');
    const sessions = fdDay.date === today ? fdDay.sessions : [];
    const burn = Math.round(sessions.reduce((s, r) => s + (typeof sportSessionKcal === 'function' ? sportSessionKcal(r) : Number(r.calories_burned) || 0), 0));
    const eaten = fdDay.date === today ? fdDay.tracker.reduce((s, r) => s + (Number(r.calories) || 0), 0) : 0;
    // יעד היום: עם Nourish+ בציר - היעד של Nourish+ (1,300 / 1,500 או המספר שנבחר), אחרת יעד הקלוריות של מעקב הארוחות
    const nm = meals.some(it => it.kind === 'newme') && typeof nmGoal === 'function';
    const goal = nm ? nmGoal() : (typeof getCalorieDailyGoal === 'function' ? getCalorieDailyGoal() : 2000);
    // היעד קבוע - מה שנשרף באימונים מוצג רק כמידע ולא מגדיל את התקציב (בקשתה 2026-12-17)
    return { meals, sessions, burn, eaten, nm, goal, budget: goal };
}

// --- 💜 ההודעה של היום באוכל, מתחת לסיכום (בקשתה 2026-12-14): הגענו ליעד / עד 50 מעל - "איזה יום נפלא" /
// מעל 50 - "חרגת קצת, מחר ממשיכים בכל הכוח" / 200 ומעלה - אותה הודעה ו"איך היה היום?" (הספים והנוסח עודכנו לפי בקשתה): שאלון קטן ועדין (אירוע, היום החופשי
// בשבוע, אכלתי בחוץ, היעד לא מספיק, נרשם משהו שלא נאכל, אחר), ומ-500 גם יום לא קל, דילגתי על ארוחה, לא ישנתי טוב ויום עמוס. בלי לשפוט ובלי לכתוב "אכילה רגשית".
// התשובות והיום החופשי השבועי נשמרים בחשבון: calPrefs.fdMood = { days: { תאריך: { a, txt, e: נאכל, g: היעד של אותו יום } }, free: 0-6 | null }
// כל התשובות נשארות (בקשתה 2026-12-14: "בשגרה שלי? בהיסטוריה? הכול הכול"), ורואים אותן בלוח החודשי של התזונה, ב-📅 של "השגרה שלי" ובשיחת סוף השבוע
const FD_OVER_BIT = 50, FD_OVER_ASK = 200, FD_OVER_MORE = 500, FD_AGAIN_DAYS = 14, FD_AGAIN_MIN = 2, FD_MOOD_KEEP = 1500;
const FD_GOAL_MIN = 1200, FD_GOAL_MAX = 4000, FD_GOAL_STEP = 50;
const FD_REASONS = ['party', 'free', 'out', 'goal', 'log', 'other'];
const FD_REASONS_MORE = ['hard', 'skip', 'sleep', 'busy'];   // רק מ-500 מעל היעד (או כשזו כבר התשובה של היום)
function fdReasons(n, ans) { return n.eaten - n.budget >= FD_OVER_MORE || (ans && FD_REASONS_MORE.includes(ans.a)) ? [...FD_REASONS_MORE, ...FD_REASONS] : FD_REASONS; }
function fdReasonLabel(a) { return a === 'other' ? t('nm_other') : t('fd_r_' + a); }
function fdMoodPrefs() {
    const p = typeof calPrefs !== 'undefined' && calPrefs && calPrefs.fdMood && typeof calPrefs.fdMood === 'object' ? calPrefs.fdMood : {};
    return { days: p.days && typeof p.days === 'object' ? p.days : {}, free: Number.isInteger(p.free) && p.free >= 0 && p.free <= 6 ? p.free : null };
}
function fdMoodSave(patch) {
    if (typeof calSavePrefs !== 'function') return;
    const cur = fdMoodPrefs();
    const next = { ...cur, ...patch };
    next.days = Object.fromEntries(Object.entries(next.days).sort(([a], [b]) => (a < b ? -1 : 1)).slice(-FD_MOOD_KEEP));
    calSavePrefs({ fdMood: next });
}
function fdMoodAnswer(a, txt, n) {
    const { days } = fdMoodPrefs();
    const row = txt ? { a, txt } : { a };
    if (n && n.eaten > 0) { row.e = Math.round(n.eaten); row.g = Math.round(n.budget); }
    fdMoodSave({ days: { ...days, [getLocalDateString()]: row } });
}
// --- 📅 התשובות בהיסטוריה ---
async function fdMoodReady() { if (typeof calLoadServerPrefs === 'function') { try { await calLoadServerPrefs(); } catch {} } return fdMoodPrefs().days; }
// לב קטן על היום בלוח
function fdMoodMark(dateStr) { return fdMoodPrefs().days[dateStr] ? `<span class="fd-cal-mood" aria-hidden="true">${withDrawnHeart('💜')}</span>` : ''; }
// 🗣️ שיחת סוף השבוע: הימים של השבוע שנענתה בהם התשובה
function fdMoodWeekHtml(start, end) {
    const days = fdMoodPrefs().days, rows = [];
    for (let ds = start; ds <= end; ds = addDaysToDateStr(ds, 1)) if (days[ds] && days[ds].a) rows.push([ds, days[ds]]);
    if (!rows.length) return '';
    return `<div class="rp-talk-q">${fdEsc(t('myday_filter_food'))}</div><div class="rp-talk-good">${rows.map(([ds, v]) => `<span dir="auto">${fdEsc(new Date(ds + 'T00:00:00').toLocaleDateString(currentLang, { weekday: 'long' }))}: ${fdEsc(fdMoodText(v))}</span>`).join('')}</div>`;
}
function fdMoodText(v) { return v.a === 'other' && v.txt ? v.txt : fdReasonLabel(v.a); }
// השורה של היום: מה נענה, וכמה נאכל מול היעד של אותו יום. ✕ = למחוק את התשובה (אפשר להחזיר)
function fdMoodRow(dateStr, refresh) {
    const v = fdMoodPrefs().days[dateStr];
    if (!v || !v.a) return null;
    const row = document.createElement('div');
    row.className = 'fd-hist-mood';
    row.innerHTML = `<span class="fd-hist-mood-ic" aria-hidden="true">${withDrawnHeart('💜')}</span><div><small>${fdEsc(t('fd_ask_btn'))}</small><b dir="auto">${fdEsc(fdMoodText(v))}</b>${v.e ? `<em>${fdNum(v.e)} / ${fdNum(v.g)}</em>` : ''}</div><button type="button" class="fd-hist-mood-x" aria-label="${fdEsc(t('workout_delete_btn'))}" title="${fdEsc(t('workout_delete_btn'))}">✕</button>`;
    row.querySelector('button').onclick = () => {
        const { [dateStr]: gone, ...rest } = fdMoodPrefs().days;
        fdMoodSave({ days: rest });
        const again = () => { if (refresh) refresh(); if (dateStr === getLocalDateString()) fdRefresh(); };
        again();
        if (typeof calShowUndo === 'function') calShowUndo(t('calv_deleted'), () => { fdMoodSave({ days: { ...fdMoodPrefs().days, [dateStr]: gone } }); again(); });
    };
    return row;
}
// איזו הודעה עכשיו: goal / bit / over / ask / free / meals (כל הארוחות סומנו) / null
function fdDayMood(n) {
    const allDone = n.meals.length > 0 && n.meals.every(it => it.done || it.skipped);
    const over = n.eaten - n.budget;
    if (over > 0) {
        const { days, free } = fdMoodPrefs();
        const today = days[getLocalDateString()];
        if (today ? today.a === 'free' : free === new Date().getDay()) return 'free';
        return over <= FD_OVER_BIT ? 'bit' : over < FD_OVER_ASK ? 'over' : 'ask';
    }
    if (n.eaten > 0 && n.budget > 0 && (n.eaten >= n.budget * 0.95 || (allDone && n.eaten >= n.budget * 0.85))) return 'goal';
    return allDone ? 'meals' : null;
}
function fdMoodNow(items) { return fdDayMood(fdDayNums(items)); }
const FD_MOOD_TEXT = { goal: 'fd_m_goal', bit: 'fd_m_bit', over: 'fd_m_over', ask: 'fd_m_over', free: 'fd_m_free', meals: 'myday_meals_all_done' };
function fdMoodNode(n) {
    const mood = fdDayMood(n);
    if (!mood) return null;
    const box = document.createElement('div');
    box.className = 'today-tasks-celebration is-all-done fd-mood';
    const text = fdEsc(t(FD_MOOD_TEXT[mood]));
    box.innerHTML = `<p class="fd-mood-txt">${typeof withDrawnHeart === 'function' ? withDrawnHeart(text) : text}</p>`;
    // "איך היה היום?" - רק ביום של 200 ומעלה מעל היעד; אחרי תשובה הכפתור הוא התשובה עצמה (נגיעה = לשנות)
    const ans = fdMoodPrefs().days[getLocalDateString()];
    if (n.eaten - n.budget >= FD_OVER_ASK || (mood === 'free' && ans)) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'fd-mood-btn' + (ans || mood === 'free' ? ' is-answered' : '');
        b.textContent = ans ? fdReasonLabel(ans.a) : mood === 'free' ? t('fd_r_free') : t('fd_ask_btn');
        b.setAttribute('aria-haspopup', 'dialog');
        b.onclick = () => fdOpenAsk(n);
        box.appendChild(b);
    }
    return box;
}
// כמה ימים כאלה היו בשבועיים האחרונים (לפי התשובות) - אם זה חוזר, מציעים בעדינות לבדוק את היעד
function fdMoodOften() {
    const from = getLocalDateString(new Date(Date.now() - (FD_AGAIN_DAYS - 1) * 86400000));
    return Object.entries(fdMoodPrefs().days).filter(([d, v]) => d >= from && v && v.a !== 'log' && v.a !== 'goal' && v.a !== 'free').length >= FD_AGAIN_MIN;
}
function fdOpenAsk(n) {
    const ans = fdMoodPrefs().days[getLocalDateString()];
    const layer = routineSheet(`
        <h3 class="rdn-title fd-ask-title">${fdEsc(t('fd_ask_btn'))}</h3>
        <div class="rdn-chips fd-ask-chips">${fdReasons(n, ans).map(a => `<button type="button" class="rdn-chip" data-a="${a}" aria-pressed="false">${fdEsc(fdReasonLabel(a))}</button>`).join('')}</div>
        <div class="fd-ask-reply" aria-live="polite"></div>
        <div class="rdn-actions"><button type="button" class="btn-secondary rdn-close">${fdEsc(t('close_btn'))}</button></div>`, t('fd_ask_btn'));
    const reply = layer.querySelector('.fd-ask-reply');
    const close = () => layer.remove();
    layer.querySelector('.rdn-close').onclick = close;
    const heart = k => { const s = fdEsc(t(k)); return typeof withDrawnHeart === 'function' ? withDrawnHeart(s) : s; };
    const goalHtml = () => `<div class="fd-goal-edit"><span class="fd-field-label">${fdEsc(t('calorie_daily_goal_label'))}</span><div class="fd-goal-row"><button type="button" class="fd-goal-step" data-d="-1" aria-label="−${FD_GOAL_STEP}">−</button><input type="number" inputmode="numeric" min="${FD_GOAL_MIN}" max="${FD_GOAL_MAX}" class="rdn-input fd-goal-in" aria-label="${fdEsc(t('calorie_daily_goal_label'))}" value="${Math.min(FD_GOAL_MAX, n.goal + 100)}"><button type="button" class="fd-goal-step" data-d="1" aria-label="+${FD_GOAL_STEP}">+</button></div><button type="button" class="btn-primary fd-goal-save">${fdEsc(t('save_generic'))}</button></div>`;
    const wireGoal = () => {
        const input = reply.querySelector('.fd-goal-in');
        const clamp = v => Math.max(FD_GOAL_MIN, Math.min(FD_GOAL_MAX, Math.round(Number(v) || n.goal)));
        reply.querySelectorAll('.fd-goal-step').forEach(b => { b.onclick = () => { input.value = clamp(clamp(input.value) + Number(b.dataset.d) * FD_GOAL_STEP); }; });
        reply.querySelector('.fd-goal-save').onclick = async e => {
            const btn = e.currentTarget;
            if (btn.disabled) return;
            btn.disabled = true;
            const ok = await fdSaveGoal(clamp(input.value), n.nm);
            if (!ok) { btn.disabled = false; return; }
            fdMoodAnswer('goal', '', n);
            close();
            fdRefresh();
        };
    };
    const show = a => {
        layer.querySelectorAll('.fd-ask-chips .rdn-chip').forEach(c => { const on = c.dataset.a === a; c.classList.toggle('on', on); c.setAttribute('aria-pressed', String(on)); });
        if (a === 'goal') { reply.innerHTML = goalHtml(); wireGoal(); return; }
        if (a === 'other') {
            const cur = fdMoodPrefs().days[getLocalDateString()];
            const txt = cur && cur.a === 'other' ? cur.txt || '' : '';
            reply.innerHTML = `<textarea class="rdn-input fd-ask-txt" rows="3" maxlength="300" aria-label="${fdEsc(t('nm_other'))}">${fdEsc(txt)}</textarea><button type="button" class="btn-primary fd-ask-save">${fdEsc(t('save_generic'))}</button>`;
            const ta = reply.querySelector('textarea');
            reply.querySelector('.fd-ask-save').onclick = () => {
                const v = ta.value.trim();
                if (!v) { ta.focus(); return; }
                fdMoodAnswer('other', v, n);
                fdRefresh();
                done('other');
            };
            ta.focus();
            return;
        }
        if (a === 'log') { fdMoodAnswer('log', '', n); close(); fdRefresh(); fdOpenTracker(); return; }
        fdMoodAnswer(a, '', n);
        fdRefresh();
        done(a);
    };
    // התשובה - משפט אחד טוב, ולפי העניין: היום החופשי הקבוע / רגע לנשום / הצעה לבדוק את היעד כשזה חוזר
    const done = a => {
        const day = new Date().toLocaleDateString(currentLang, { weekday: 'long' });
        const weekly = fdMoodPrefs().free === new Date().getDay();
        reply.innerHTML = `<p class="fd-ask-line">${heart('fd_a_' + a)}</p>
            ${a === 'free' ? `<label class="fd-check-row"><input type="checkbox" class="fd-free-weekly"${weekly ? ' checked' : ''}><span>${fdEsc(t('fd_free_weekly').replace('{day}', day))}</span></label>` : ''}
            ${a === 'hard' ? `<div class="fd-breath" role="img" aria-label="${fdEsc(t('chg_breath_in'))}, ${fdEsc(t('chg_breath_out'))}"><span class="fd-breath-ring"></span><span class="fd-breath-word">${fdEsc(t('chg_breath_in'))}</span></div>` : ''}
            ${a !== 'free' && fdMoodOften() ? `<div class="fd-again"><p>${fdEsc(t('fd_again'))}</p><button type="button" class="btn-secondary fd-again-btn">${fdEsc(t('fd_again_btn'))}</button></div>` : ''}`;
        const cb = reply.querySelector('.fd-free-weekly');
        if (cb) cb.onchange = () => { fdMoodSave({ free: cb.checked ? new Date().getDay() : null }); fdRefresh(); };
        const again = reply.querySelector('.fd-again-btn');
        if (again) again.onclick = () => show('goal');
        const ring = reply.querySelector('.fd-breath');
        if (ring) fdBreathe(ring);
    };
    layer.querySelectorAll('.fd-ask-chips .rdn-chip').forEach(c => { c.onclick = () => show(c.dataset.a); });
    if (ans && ans.a !== 'log') { if (ans.a === 'goal') return; show2(ans.a); }
    else if (!ans && fdMoodPrefs().free === new Date().getDay()) show2('free');
    // פתיחה מחדש אחרי תשובה: מה שנבחר מסומן, בלי לשמור שוב
    function show2(a) {
        if (a === 'other') { show('other'); return; }
        layer.querySelectorAll('.fd-ask-chips .rdn-chip').forEach(c => { const on = c.dataset.a === a; c.classList.toggle('on', on); c.setAttribute('aria-pressed', String(on)); });
        done(a);
    }
}
// רגע לנשום: 4 שניות פנימה, 6 החוצה - כל עוד החלון פתוח
function fdBreathe(box) {
    const word = box.querySelector('.fd-breath-word');
    let s = 0;
    const tick = () => {
        if (!box.isConnected) { clearInterval(timer); return; }
        const inn = (s % 10) < 4;
        box.classList.toggle('is-in', inn);
        word.textContent = t(inn ? 'chg_breath_in' : 'chg_breath_out');
        s++;
    };
    const timer = setInterval(tick, 1000);
    requestAnimationFrame(tick);
}
// היעד החדש: עם Nourish+ בציר - היעד של התוכנית (הארוחות גדלות אליו), אחרת היעד של מעקב הארוחות
async function fdSaveGoal(v, nm) {
    try {
        if (nm && typeof nmChangePlan === 'function' && typeof nmProfile !== 'undefined' && nmProfile) {
            const ok = await nmChangePlan(nmBasePlan(v), v);
            if (ok) loadTodayTasks();
            return ok;
        }
        const { error } = await supabaseClient.from('nutrition_goals').upsert({ user_id: currentUserId, username: currentUsername, calorie_goal: v, protein_goal: getProteinDailyGoal() }, { onConflict: 'user_id' });
        if (error) throw error;
        cachedCalorieGoal = v;
        try { localStorage.setItem(calorieDailyGoalKey(), String(v)); } catch {}
        const input = document.getElementById('calorie-daily-goal-input');
        if (input) input.value = v;
        if (typeof updateNutritionGoalProgress === 'function') updateNutritionGoalProgress();
        return true;
    } catch (e) { console.error('food goal save failed', e); showAppToast(t('error_not_connected'), 'error'); return false; }
}

function fdRender(container, shown) {
    const steps = shown.filter(it => it.foodRole === 'step');
    const nums = fdDayNums(shown);
    const { meals, sessions, burn, eaten, goal, budget } = nums;
    const ordered = meals.map((it, i) => ({ it, i })).sort((a, b) => {
        const d = fdSortKey(a.it) - fdSortKey(b.it);
        if (d) return d;
        const ca = a.it.routineItem ? String(a.it.routineItem.created_at || '') : '', cb = b.it.routineItem ? String(b.it.routineItem.created_at || '') : '';
        return ca < cb ? -1 : ca > cb ? 1 : a.i - b.i;
    }).map(x => x.it);
    const keys = ordered.map((it, i) => fdNodeKey(it, i));
    const nowIdx = ordered.findIndex(it => !it.done && !it.skipped && it.checkable);
    const openIdx = fdOpenKey === '-' ? -1 : fdOpenKey && keys.includes(fdOpenKey) ? keys.indexOf(fdOpenKey) : nowIdx;
    const allDone = ordered.length > 0 && ordered.every(it => it.done || it.skipped);
    const left = budget - eaten;
    const status = left < 0 ? t('fd_over').replace('{amount}', fdNum(-left))
        : allDone ? t('fd_deficit').replace('{amount}', fdNum(left))
        : t('daily_calorie_mini_remaining').replace('{amount}', fdNum(left));
    const pct = budget > 0 ? Math.min(100, Math.round((eaten / budget) * 100)) : 0;
    // הסיכום - נגיעה פותחת את מעקב הארוחות של היום
    const sum = document.createElement('button');
    sum.type = 'button';
    sum.className = 'fd-sum' + (left < 0 ? ' is-over' : allDone ? ' is-deficit' : '');
    sum.setAttribute('aria-label', `${fdNum(eaten)} / ${fdNum(budget)} ${t('calories_unit')} · ${status}`);
    sum.innerHTML = `
        <span class="fd-sum-top" aria-hidden="true"><span class="fd-sum-eaten"><b><bdi>${fdEsc(fdNum(eaten))}</bdi></b> / <bdi>${fdEsc(fdNum(budget))}</bdi></span><span class="fd-sum-status">${fdEsc(status)}</span></span>
        <span class="fd-bar" aria-hidden="true"><i style="width:${pct}%"></i></span>
        ${burn > 0 ? `<span class="fd-sum-note">🏃 ${fdEsc(t('kcal_burn_info').replace('{n}', fdNum(burn)))}</span>` : ''}`;
    sum.onclick = fdOpenTracker;
    container.appendChild(sum);
    const mood = fdMoodNode(nums);
    if (mood) container.appendChild(mood);
    const head = document.createElement('div');
    head.className = 'fd-head';
    head.innerHTML = `<h3 class="fd-head-title">${fdEsc(t('fd_title'))}</h3><button type="button" class="fd-edit-btn" aria-label="${fdEsc(t('fd_edit_menu'))}" title="${fdEsc(t('fd_edit_menu'))}">${FD_PEN_SVG}</button>`;
    head.querySelector('.fd-edit-btn').onclick = fdOpenMenuEditor;
    container.appendChild(head);
    if (ordered.length || sessions.length) {
        const line = document.createElement('ol');
        line.className = 'fd-line';
        // האימון - אחרי הארוחה האחרונה שנאכלה (מה שכבר היה היום), לפני מה שעוד לא
        let lastDone = -1;
        ordered.forEach((it, i) => { if (it.done) lastDone = i; });
        const burnAt = lastDone + 1;
        ordered.forEach((it, i) => {
            if (i === burnAt) sessions.forEach(s => line.appendChild(fdBurnNode(s)));
            const state = it.done ? 'done' : i === nowIdx ? 'now' : 'open';
            line.appendChild(fdMealNode(it, keys[i], state, i === openIdx));
        });
        if (burnAt >= ordered.length) sessions.forEach(s => line.appendChild(fdBurnNode(s)));
        container.appendChild(line);
    }
    if (steps.length) {
        const box = document.createElement('div');
        box.className = 'myday-untimed fd-steps';
        steps.forEach(it => box.appendChild(it.build()));
        container.appendChild(box);
    }
}
// נגיעה בסיכום: מעקב הארוחות של היום
function fdOpenTracker() {
    if (typeof closeTodayPeekPanel === 'function') closeTodayPeekPanel();
    if (fdMenuMode) fdSetMenuMode(false);
    navigateFromMenu('nutrition-section', 'meals');
    const today = getLocalDateString();
    const d = document.getElementById('selected-date');
    if (d && d.value !== today) {
        d.value = today;
        if (typeof updateDateFieldDisplay === 'function') updateDateFieldDisplay('selected-date');
        loadDailyNutrition(today);
    }
}
// ✎: התפריט הקבוע - מעקב הארוחות עם "חוזר כל יום" דלוק
function fdOpenMenuEditor() {
    if (typeof closeTodayPeekPanel === 'function') closeTodayPeekPanel();
    navigateFromMenu('nutrition-section', 'meals');
    fdSetMenuMode(true);
}

// --- במעקב הארוחות: "חוזר כל יום" = עריכת התפריט הקבוע ---
// דלוק: הטופס מראה את הארוחות של בלוק האוכל (כל אחת בשורה שלה; פריט בלי שורה - בשורה הפנויה הבאה), הכפתור הוא "שמירת
// התפריט הקבוע", ובמקום "היום" - הסכום של התפריט מול היעד. כבוי: מעקב רגיל של היום (התאריך שנבחר)
function fdMenuModeActive() { return fdMenuMode && !!document.getElementById('btn-save-nutrition'); }
function fdApplyMenuModeUi() {
    const on = fdMenuModeActive();
    const tg = document.getElementById('fd-repeat-toggle');
    if (tg) tg.checked = on;
    const btn = document.getElementById('btn-save-nutrition');
    if (btn) {
        btn.setAttribute('data-i18n', on ? 'fd_save_fixed' : 'nutrition_save_btn');
        btn.textContent = t(on ? 'fd_save_fixed' : 'nutrition_save_btn');
    }
    const dateInput = document.getElementById('selected-date');
    const datePick = dateInput ? dateInput.closest('.date-picker-container') : null;
    if (datePick) datePick.classList.toggle('hidden', on);
    const copyBtn = document.getElementById('mc-btns') || document.getElementById('btn-copy-yesterday');
    if (copyBtn) copyBtn.classList.toggle('hidden', on);
    const card = btn ? btn.closest('.card') : null;
    if (card) card.classList.toggle('fd-menu-mode', on);
    if (card) fdWaterQuick(card, on);
}
// 💧 בעריכה של טאב התזונה (✎): שורה קטנה למעלה - "💧 מים: כוסות | בקבוקים", נגיעה אחת מחליפה (בקשתה 2026-12-17: "בעריכה
// בטאב תזונה שיהיה אפשר לערוך את הכוסות מכוס לבקבוק ולהפך שיהיה מהיר יותר"; היא בחרה את השורה למעלה בעריכה)
function fdWaterQuickHtml() {
    const c = typeof waterCount === 'function' ? waterCount() : '';
    const b = (k, lbl) => `<button type="button" role="radio" aria-checked="${c === k}" class="${c === k ? 'on' : ''}" data-fd-water="${k}">${fdEsc(t(lbl))}</button>`;
    return `<span class="fd-wq-lbl">💧 ${fdEsc(t('myday_water'))}</span><span class="water-seg" role="radiogroup" aria-label="${fdEsc(t('water_count_title'))}">${b('cups', 'water_count_cups')}${b('bottles', 'water_count_bottles')}</span>`;
}
function fdWaterQuick(card, on) {
    let row = card.querySelector('.fd-water-quick');
    if (!on || typeof waterSetCount !== 'function') { if (row) row.classList.add('hidden'); return; }
    if (!row) {
        row = document.createElement('div');
        row.className = 'fd-water-quick';
        const body = card.querySelector('.card-body') || card;
        body.insertBefore(row, body.firstChild);
        row.addEventListener('click', async e => {
            const b = e.target.closest('[data-fd-water]');
            if (!b || b.classList.contains('on') || row.classList.contains('is-busy')) return;
            row.classList.add('is-busy');
            // מיד רואים את הבחירה, ואז שומרים
            row.querySelectorAll('[data-fd-water]').forEach(x => { const sel = x === b; x.classList.toggle('on', sel); x.setAttribute('aria-checked', String(sel)); });
            // נשמר מיד ולבד - בלי "שמירת התפריט הקבוע" ובלי קשר לאוכל (בקשתה 2026-12-17: "שיהיה את זה בנפרד לשמור ואת זה בנפרד")
            const kind = b.dataset.fdWater;
            let saved = false;
            try { saved = await waterSetCount(kind); } catch { saved = false; } finally { row.classList.remove('is-busy'); row.innerHTML = fdWaterQuickHtml(); }
            if (saved && typeof showAppToast === 'function') showAppToast(`💧 ${t(kind === 'bottles' ? 'water_count_bottles' : 'water_count_cups')} · ${t('body_saved')}`);
        });
    }
    row.innerHTML = fdWaterQuickHtml();
    row.classList.remove('hidden');
}
async function fdSetMenuMode(on) {
    fdMenuMode = !!on;
    fdApplyMenuModeUi();
    if (fdMenuMode) { await fdLoadMenuIntoForm(); return; }
    const d = document.getElementById('selected-date');
    if (typeof loadDailyNutrition === 'function') loadDailyNutrition((d && d.value) || getLocalDateString());
}
function fdUpdateMenuTotal() {
    const el = document.getElementById('daily-calorie-mini-indicator');
    if (!el) return;
    let total = 0;
    document.querySelectorAll('.meal-row .calories-input').forEach(input => { total += parseInt(input.value, 10) || 0; });
    el.textContent = t('fd_menu_total').replace('{total}', fdNum(total)).replace('{goal}', fdNum(typeof getCalorieDailyGoal === 'function' ? getCalorieDailyGoal() : 2000));
}
// בלוק האוכל בשגרה: זה שכבר יש בו את התפריט (ארוחה עם שורה), אחרת בלוק האוכל הראשון לפי סדר הטאבים, ואם אין -
// הטאב של כל יום (שם ייווצר הבלוק "אוכל")
async function fdFindFoodBlock() {
    let tabs = typeof dailyBoardTabs !== 'undefined' && dailyBoardTabs.length ? dailyBoardTabs : null;
    if (!tabs) {
        const { data, error } = await supabaseClient.from('routine_tabs').select('*').eq('user_id', currentUserId).order('sort_order', { ascending: true }).order('created_at', { ascending: true });
        if (error) throw error;
        tabs = data || [];
    }
    const { data: rows, error } = await supabaseClient.from('routine_items').select('id, tab_id, title, time, days_of_week, block_name, kcal, protein, meal_slot, alt_title, alt_kcal, alt_protein, hidden_by_new_me, created_at').eq('user_id', currentUserId).eq('kind', 'scheduled').not('block_name', 'is', null);
    if (error) throw error;
    const order = new Map(tabs.map((tb, i) => [tb.id, i]));
    const food = (rows || []).filter(it => tabs.some(tb => tb.id === it.tab_id) && fdIsMenuItem(it))
        .sort((a, b) => ((order.get(a.tab_id) ?? 99) - (order.get(b.tab_id) ?? 99)) || String(a.created_at || '').localeCompare(String(b.created_at || '')));
    const first = food.find(it => it.meal_slot && !it.hidden_by_new_me) || food.find(it => !it.hidden_by_new_me) || food[0];
    if (first) {
        const name = String(first.block_name).trim();
        return { tabId: first.tab_id, name, items: food.filter(it => it.tab_id === first.tab_id && String(it.block_name).trim() === name) };
    }
    const everyDay = tb => !tb.day_off && !(typeof routineTabWeekdays === 'function' && routineTabWeekdays(tb).length);
    const main = tabs.find(everyDay) || tabs.find(tb => !tb.day_off) || tabs[0] || null;
    return { tabId: main ? main.id : null, name: t('routine_block_food'), items: [] };
}
let fdMenuLoadSeq = 0;
async function fdLoadMenuIntoForm() {
    const seq = ++fdMenuLoadSeq;
    let blk = null;
    try { blk = await fdFindFoodBlock(); } catch (e) { console.error('menu load failed', e); }
    if (seq !== fdMenuLoadSeq || !fdMenuModeActive()) return;
    const items = blk ? blk.items.filter(it => !it.hidden_by_new_me) : [];
    const rows = [...document.querySelectorAll('.meal-row')];
    // אין עדיין תפריט בבלוק - מה שכבר כתוב בטופס הוא נקודת ההתחלה
    if (!items.length) { rows.forEach(r => { delete r.dataset.fdItem; }); fdUpdateMenuTotal(); return; }
    rows.forEach(r => {
        r.querySelector('.food-input').value = '';
        r.querySelector('.calories-input').value = '';
        r.querySelector('.protein-input').value = '';
        delete r.dataset.touched;
        delete r.dataset.fdItem;
    });
    const fill = (row, it) => {
        row.querySelector('.food-input').value = it.title || '';
        row.querySelector('.calories-input').value = it.kcal != null ? it.kcal : '';
        row.querySelector('.protein-input').value = it.protein != null ? it.protein : '';
        row.dataset.fdItem = it.id;
    };
    const bySlot = new Map();
    const loose = [];
    items.forEach(it => { if (it.meal_slot && FD_SLOTS.includes(it.meal_slot) && !bySlot.has(it.meal_slot)) bySlot.set(it.meal_slot, it); else loose.push(it); });
    bySlot.forEach((it, slot) => { const r = document.querySelector(`.meal-row[data-meal="${slot}"]`); if (r) fill(r, it); });
    const free = FD_SLOTS.map(s => document.querySelector(`.meal-row[data-meal="${s}"]`)).filter(r => r && !r.classList.contains('hidden') && !r.querySelector('.food-input').value);
    loose.forEach((it, i) => { if (free[i]) fill(free[i], it); });
    fdUpdateMenuTotal();
}
function fdMenuRows() {
    return FD_SLOTS.map(slot => document.querySelector(`.meal-row[data-meal="${slot}"]`)).filter(Boolean).map(row => ({
        slot: row.dataset.meal, title: row.querySelector('.food-input').value.trim().slice(0, 200),
        kcal: fdIntOrNull(row.querySelector('.calories-input').value), protein: fdDecOrNull(row.querySelector('.protein-input').value),
        itemId: row.dataset.fdItem || null,
    })).filter(r => r.title);
}
function fdMenuSame(rows, blk) {
    const cur = blk.items.filter(it => !it.hidden_by_new_me);
    if (cur.length !== rows.length) return false;
    const num = v => (v === null || v === undefined || v === '' ? null : Number(v));
    return rows.every(r => cur.some(it => it.meal_slot === r.slot && String(it.title || '').trim() === r.title && num(it.kcal) === num(r.kcal) && num(it.protein) === num(r.protein)));
}
// "הוספה": התפריט במקום מה שיש בבלוק - ארוחה שכבר בבלוק (לפי השורה, או זו שהוצגה בשורה) מתעדכנת במקום (וה-✓ שלה
// נשאר), חדשה נוספת, ומה שלא בתפריט יוצא. ארוחות שהוסתרו בשביל Nourish+ נשארות. הסדר בבלוק = הסדר של היום
async function fdWriteMenuToBlock(rows, blk) {
    let tabId = blk.tabId;
    if (!tabId) {
        const { data: tab, error } = await supabaseClient.from('routine_tabs').insert({ user_id: currentUserId, username: currentUsername, name: t('daily_board_default_tab_daily'), sort_order: 0 }).select('id').single();
        if (error || !tab) throw error || new Error('no tab');
        tabId = tab.id;
    }
    const cur = blk.items.filter(it => !it.hidden_by_new_me);
    const days = cur.length && cur[0].days_of_week ? cur[0].days_of_week : ROUTINE_ALL_DAYS.join(',');
    const bySlot = new Map();
    cur.forEach(it => { if (it.meal_slot && !bySlot.has(it.meal_slot)) bySlot.set(it.meal_slot, it); });
    const used = new Set();
    const base = Date.now();
    const ups = [], ins = [];
    rows.forEach((r, i) => {
        let ex = bySlot.get(r.slot) || null;
        if (ex && used.has(ex.id)) ex = null;
        if (!ex && r.itemId) ex = cur.find(it => it.id === r.itemId && !used.has(it.id)) || null;
        const fields = { title: r.title, kcal: r.kcal, protein: r.protein, meal_slot: r.slot, created_at: new Date(base + i * 1000).toISOString() };
        if (ex) { used.add(ex.id); ups.push({ id: ex.id, fields }); }
        else ins.push({ tab_id: tabId, user_id: currentUserId, kind: 'scheduled', time: null, days_of_week: days, block_name: blk.name, ...fields });
    });
    const del = cur.filter(it => !used.has(it.id)).map(it => it.id);
    for (const u of ups) {
        const { error } = await supabaseClient.from('routine_items').update(u.fields).eq('id', u.id).eq('user_id', currentUserId);
        if (error) throw error;
    }
    if (ins.length) { const { error } = await supabaseClient.from('routine_items').insert(ins); if (error) throw error; }
    if (del.length) { const { error } = await supabaseClient.from('routine_items').delete().in('id', del).eq('user_id', currentUserId); if (error) throw error; }
}
function fdMenuDone(name) {
    showAppToast(t('fd_added_toast').replace('{block}', name));
    fdSetMenuMode(false);
    const board = document.getElementById('modal-daily-board');
    if (board && board.classList.contains('open') && typeof renderDailyBoard === 'function') renderDailyBoard();
    loadTodayTasks();
}
// "שמירת התפריט הקבוע" (saveNutrition כשהמתג דלוק): אם התפריט שונה ממה שבבלוק - "להכניס את התפריט לבלוק ״אוכל״ בשגרה?"
async function fdSaveFixedMenu() {
    const rows = fdMenuRows();
    if (!rows.length) { showAppToast(t('fd_menu_empty'), 'error'); return; }
    const btn = document.getElementById('btn-save-nutrition');
    if (btn && btn.disabled) return;
    if (btn) btn.disabled = true;
    let blk;
    try { blk = await fdFindFoodBlock(); } catch (e) { console.error('menu block failed', e); showAppToast(t('error_not_connected'), 'error'); return; } finally { if (btn) btn.disabled = false; }
    if (fdMenuSame(rows, blk)) { fdMenuDone(blk.name); return; }
    const cur = blk.items.filter(it => !it.hidden_by_new_me).length;
    const title = t('fd_add_block_title').replace('{block}', blk.name);
    const desc = t(cur ? 'fd_add_block_desc' : 'fd_add_block_desc_new').replace('{n}', fdNum(rows.length)).replace('{m}', fdNum(cur)).replace('{tab}', t('myday_filter_food'));
    const layer = routineSheet(`
        <h3 class="rdn-title fd-ask-title">${fdEsc(title)}</h3>
        <p class="fd-ask-desc">${fdEsc(desc)}</p>
        <div class="rdn-actions fd-actions-col"><button type="button" class="btn-primary fd-ask-add">${fdEsc(t('fd_add'))}</button><button type="button" class="btn-secondary rdn-close">${fdEsc(t('nm_ch_not_now'))}</button></div>`, title);
    layer.querySelector('.rdn-close').onclick = () => layer.remove();
    layer.querySelector('.fd-ask-add').onclick = async e => {
        const b = e.currentTarget;
        if (b.disabled) return;
        b.disabled = true;
        try { await fdWriteMenuToBlock(rows, blk); } catch (err) { console.error('menu to block failed', err); showAppToast(t('error_not_connected'), 'error'); b.disabled = false; return; }
        layer.remove();
        fdMenuDone(blk.name);
    };
    setTimeout(() => layer.querySelector('.fd-ask-add').focus(), 60);
}
