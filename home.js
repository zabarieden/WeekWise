// --- מסך הבית החדש (לפי בחירה מפורשת מבין 6 כיוונים: "ה – שקט, הכול למטה") ---
// מסך בית שקט: ברכה גדולה באמצע, פתק מהיר, העוזר והפינה שגדלה – וכל היום במגירה אחת למטה,
// "היום שלי" (#myday-bar), שנפתחת לציר זמן אחד (#today-peek-content-panel) – הצצה להיום והשגרה
// שלי ביחד ("ב – ציר זמן אחד", לפי בחירה מפורשת). בנוסף הרעיונות הקטנים שנבחרו: חיפוש בכל
// האפליקציה, מצב פוקוס, כוס מים בלחיצה, New Me במגירה (נעול למי שלא רכש/ה), לחיצה על העציץ
// ("מה כבר עשיתי היום"), לחיצה ארוכה על "פתק מהיר" (הקלטה / רשימת קניות), כוכב הפרימיום פעם
// בשבוע ופתק שבועי ריק שמתקפל לסיכה. לא נבחרו (לא לבנות): "מה עכשיו?", יעד החודש בבית, הספר
// שבקריאה, "+" אחד לכל דבר, החלקה למעלה מכל מקום במסך, ו"איך הבוקר?"

let myDayFilter = 'all';            // all | food | tasks (שגרה ופגישות - ב"הכול", 2026-12-17)
// 📌 בכל פתיחה של "היום שלי" - הלשונית הראשונה בסדר שלי (בקשתה 2026-12-12: "הגיוני שהתזונה יפתח... ולא הכל"),
// עד שנוגעים בלשונית אחרת. בלי סדר שמור הראשונה היא "הכול", כמו קודם
let myDayFilterAuto = true;
let myDayItems = [];                // כל הפריטים של הרינדור האחרון (למגירה, לפוקוס ולעציץ)
let myDayFocusItems = null;        // בועות "מה חשוב לך היום" של הרינדור האחרון (נשארות גם כשמחליפים סינון)
let myDayWaterState = { glasses: 0, goal: 8 };

function myDayEsc(s) { return escapeHtmlForReport(s == null ? '' : String(s)); }
function myDayNowMinutes() { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }

// --- השגרה של היום: הטאב שמשויך ליום הזה (ימים לטאב), ואם אין – הטאב הראשון שלא משויך לימים
// מסוימים (שגרה של כל יום). רק השעות שמוצגות בטאב (פריט בשעה שהוסרה מהטאב לא מוצג גם שם) ---
async function loadMyDayRoutine(todayStr) {
    const empty = { items: [], doneIds: new Set(), checksOn: false, tab: null };
    if (!supabaseClient || !currentUserId) return empty;
    try {
        let tabs = typeof dailyBoardTabs !== 'undefined' && dailyBoardTabs.length ? dailyBoardTabs : null;
        if (!tabs) {
            const { data } = await supabaseClient.from('routine_tabs').select('*').eq('user_id', currentUserId).order('sort_order', { ascending: true }).order('created_at', { ascending: true });
            tabs = data || [];
        }
        const todayIdx = new Date().getDay();
        // כל הטאבים של היום ביחד (לפי בקשה מפורשת, 2026-11-15: "אם זה היום שלו הוא צריך להתווסף ולרשום בקטן איזה טאב
        // זה"): טאב עם ימים - בימים שלו, טאב בלי ימים - כל יום (וכל פריט לפי הימים שלו). ביום חופש - רק טאב ימי החופש
        const dayOff = tabs.find(tb => tb.day_off && routineTabWeekdays(tb).includes(todayIdx));
        const todayTabs = dayOff ? [dayOff] : tabs.filter(tb => !tb.day_off && (!routineTabWeekdays(tb).length || routineTabWeekdays(tb).includes(todayIdx)));
        // ביום חופש הכל חופש - חוץ ממה שנקבע במפורש ליום הזה (📅 ימים לפריט שכוללים את היום, בכל טאב אחר).
        // לפי בקשה מפורשת, 2026-11-15: "שיהיה הכל חופש חוץ מהדבר היחיד הזה שכן קבעתי שיהיה באותו היום"
        const pinnedTabs = dayOff ? tabs.filter(tb => !tb.day_off) : [];
        const pinnedToday = it => {
            if (String(it.days_of_week || '').trim() === '' || typeof routineItemDays !== 'function') return false;
            const d = routineItemDays(it);
            return d.length < 7 && d.includes(todayIdx);
        };
        const queryTabs = todayTabs.concat(pinnedTabs);
        if (!queryTabs.length) return empty;
        const { data: rawRows } = await supabaseClient.from('routine_items').select('*').in('tab_id', queryTabs.map(tb => tb.id)).eq('user_id', currentUserId).eq('kind', 'scheduled');
        const rows = dayOff ? (rawRows || []).filter(it => it.tab_id === dayOff.id || pinnedToday(it)) : rawRows;
        // אימון מטבלת האימונים שנמצא גם בשגרה - כבר בצ'יפ ליד המים, לא פעמיים
        if (typeof workoutPlanLoaded !== 'undefined' && !workoutPlanLoaded && typeof loadWorkoutPlan === 'function') await loadWorkoutPlan();
        // כל פריט עם כותרת - גם בשעה מדויקת (16:10), בדיוק כמו בלוח של "השגרה שלי" (שם פריט לא נעלם לעולם).
        // ארוחות שהוסתרו כי הן כבר בתפריט של New Me - לא מופיעות פעמיים
        // ופריט עם ימים משלו (📅 ימים לפריט) - רק בימים שלו
        const tabOrder = new Map(tabs.map((tb, i) => [tb.id, i]));
        const seen = new Set();
        // 💪 אימון שנמצא בבלוק (בקשה מפורשת 2026-12-01: "לאפשר אימונים כחלק מבלוק") - כן מופיע, בתוך הבלוק שלו
        const inBlock = it => !!String(it.block_name || '').trim();
        const items = (rows || []).filter(it => (it.title || '').trim() && !(typeof routineItemInNewMe === 'function' && routineItemInNewMe(it)) && !(typeof routineItemIsWorkout === 'function' && routineItemIsWorkout(it) && !inBlock(it)) && (typeof routineItemOnDay !== 'function' || routineItemOnDay(it, todayIdx)))
            // אותו פריט בשני טאבים (טאב לכל יום "כהעתק") - פעם אחת, מהטאב הראשון
            .sort((a, b) => (tabOrder.get(a.tab_id) ?? 99) - (tabOrder.get(b.tab_id) ?? 99))
            .filter(it => { const k = `${String(it.time || '').slice(0, 5)}|${it.title.trim().toLowerCase()}`; if (seen.has(k)) return false; seen.add(k); return true; });
        const checksOn = isRoutineGoalsOn();
        let doneIds = new Set();
        // 🥗 גם כשהמעקב של השגרה כבוי - ארוחה מהתפריט מסומנת "אכלתי" (food-day.js), אז ה-✓ של היום נטענים תמיד
        if (items.length) {
            const { data: checks } = await supabaseClient.from('routine_item_checkins').select('item_id').in('item_id', items.map(it => it.id)).eq('checkin_date', todayStr);
            doneIds = new Set((checks || []).map(c => c.item_id));
        }
        // הערה ו"לא היום" ליד כל וי (2026-11-18)
        const notes = items.length ? await loadRoutineDayNotes(items.map(it => it.id), todayStr) : new Map();
        // שם הטאב בקטן - לכל טאב חוץ מהראשי (הראשון), כשיותר מטאב אחד מופיע היום
        const mainId = tabs[0] ? tabs[0].id : null;
        const names = new Map(queryTabs.map(tb => [tb.id, tb.name]));
        // ביום חופש - הדבר שנקבע ליום הזה מטאב אחר מראה את שם הטאב שלו
        const tabOf = it => (dayOff ? (it.tab_id !== dayOff.id ? names.get(it.tab_id) || null : null)
            : (todayTabs.length > 1 && it.tab_id !== mainId ? names.get(it.tab_id) || null : null));
        // 🍽️ בלוק אוכל שחובר ל-Nourish+ - הארוחות של Nourish+ בפוקוס בתוכו (כמו ב"השגרה שלי")
        let nmBlock = null;
        if (typeof routineNourishBlockName === 'function') {
            const todays = (rows || []).filter(it => typeof routineItemOnDay !== 'function' || routineItemOnDay(it, todayIdx)).sort((a, b) => (tabOrder.get(a.tab_id) ?? 99) - (tabOrder.get(b.tab_id) ?? 99));
            for (const tb of queryTabs) {
                const name = routineNourishBlockName(todays.filter(it => it.tab_id === tb.id));
                if (name) { nmBlock = { tabId: tb.id, name }; break; }
            }
        }
        return { items, doneIds, checksOn, tab: todayTabs[0], tabOf, notes, nmBlock };
    } catch (e) {
        console.error('my day routine failed', e);
        return empty;
    }
}
// ✓ על פריט שגרה מתוך "היום שלי" – אותו סימון בדיוק כמו ב"השגרה שלי" (routine_item_checkins), כולל
// הסנכרון ליעד המקושר (צעד / הצעד הקטן היומי)
async function myDayToggleRoutine(item, checked) {
    const todayStr = getLocalDateString();
    let error = null;
    if (checked) {
        const { data: existing } = await supabaseClient.from('routine_item_checkins').select('item_id').eq('item_id', item.id).eq('checkin_date', todayStr).limit(1);
        if (!existing || !existing.length) ({ error } = await supabaseClient.from('routine_item_checkins').insert({ item_id: item.id, user_id: currentUserId, checkin_date: todayStr }));
    } else {
        ({ error } = await supabaseClient.from('routine_item_checkins').delete().eq('item_id', item.id).eq('checkin_date', todayStr));
    }
    if (error) { console.error('routine checkin failed', error); showAppToast(t('error_not_connected'), 'error'); loadTodayTasks(); return; }
    // ✓ על פריט שסומן "לא היום" - כן נעשה, אז "לא היום" יורד (ההערה נשארת)
    if (checked) await routineClearSkip(item.id, todayStr);
    if (typeof syncWorkoutFromRoutineCheck === 'function') await syncWorkoutFromRoutineCheck(item.id, todayStr, checked);
    if (item.vision_milestone_id) await syncGoalFromRoutineCheck(item.vision_milestone_id, todayStr, checked);
    if (item.vision_goal_id) await syncGoalSmallStepFromRoutine(item.vision_goal_id, todayStr, checked);
    if (checked && typeof routineNudge !== 'undefined' && routineNudge && routineNudge.itemIds.includes(item.id)) { routineNudge = null; renderRoutineNudge(); }
    const board = document.getElementById('modal-daily-board');
    if (board && board.classList.contains('open')) renderDailyBoard();
    loadTodayTasks();
}

// --- 🔗 בלוקים בשגרה, והערה ו"לא היום" ליד כל וי (לפי בקשה מפורשת, 2026-11-18: "שכל 7 עד 7:30 יהיה ביחד... ואז זה
// יהיה וי אחד", "הערות בצד של כל וי בפוקוס ובשגרה"; נבחרה אפשרות 2 - בלוק שנפתח). בלוק = פריטים באותו טאב עם אותו
// routine_items.block_name. ההערה של היום ו"לא היום" - routine_item_day_notes (שורה רק כשיש משהו). "לא היום" לא
// נספר כנעשה וגם לא כנשאר; ✓ מוריד אותו ---
// 🥗 ובאותה שורה - "במקום…" של היום לארוחה מהתפריט (swap_*, food-day.js)
const routineDayNotesCache = new Map(); // `${item_id}|${date}` → { skipped, note, swap_title, swap_kcal, swap_protein }
async function loadRoutineDayNotes(ids, dateStr) {
    const map = new Map();
    if (!ids.length || !supabaseClient) return map;
    try {
        const { data, error } = await supabaseClient.from('routine_item_day_notes').select('item_id, skipped, note, swap_title, swap_kcal, swap_protein').in('item_id', ids).eq('note_date', dateStr);
        if (error) return map;
        ids.forEach(id => routineDayNotesCache.delete(`${id}|${dateStr}`));
        (data || []).forEach(r => {
            const v = { skipped: !!r.skipped, note: r.note || '', swap_title: r.swap_title || null, swap_kcal: r.swap_kcal, swap_protein: r.swap_protein };
            map.set(r.item_id, v);
            routineDayNotesCache.set(`${r.item_id}|${dateStr}`, v);
        });
    } catch { /* בלי הערות - הכל עובד כרגיל */ }
    return map;
}
async function saveRoutineDayNote(itemId, dateStr, skipped, note) {
    const text = String(note || '').trim().slice(0, 200);
    const key = `${itemId}|${dateStr}`;
    let res;
    // השורה נמחקת רק כשאין בה כלום - גם לא "במקום…" של היום
    const prev = routineDayNotesCache.get(key) || null;
    if (!skipped && !text && !(prev && prev.swap_title)) {
        res = await supabaseClient.from('routine_item_day_notes').delete().eq('item_id', itemId).eq('note_date', dateStr).eq('user_id', currentUserId);
        if (!res.error) routineDayNotesCache.delete(key);
    } else {
        res = await supabaseClient.from('routine_item_day_notes').upsert({ item_id: itemId, user_id: currentUserId, note_date: dateStr, skipped: !!skipped, note: text || null, updated_at: new Date().toISOString() }, { onConflict: 'item_id,note_date' });
        if (!res.error) routineDayNotesCache.set(key, { ...(prev || {}), skipped: !!skipped, note: text });
    }
    return res;
}
async function routineClearSkip(itemId, dateStr) {
    const cur = routineDayNotesCache.get(`${itemId}|${dateStr}`);
    if (cur && cur.skipped) await saveRoutineDayNote(itemId, dateStr, false, cur.note);
}
// ✓ לכל מה שנשאר בבלוק בבת אחת: שמירה אחת ורענון אחד (לא 5 רענונים)
async function myDayToggleRoutineMany(routineItems) {
    if (!routineItems.length) return;
    const todayStr = getLocalDateString();
    const ids = routineItems.map(it => it.id);
    const { data: existing } = await supabaseClient.from('routine_item_checkins').select('item_id').in('item_id', ids).eq('checkin_date', todayStr);
    const have = new Set((existing || []).map(r => r.item_id));
    const rows = routineItems.filter(it => !have.has(it.id)).map(it => ({ item_id: it.id, user_id: currentUserId, checkin_date: todayStr }));
    if (rows.length) {
        const { error } = await supabaseClient.from('routine_item_checkins').insert(rows);
        if (error) { console.error('routine block checkin failed', error); showAppToast(t('error_not_connected'), 'error'); loadTodayTasks(); return; }
    }
    let logged = false;
    for (const it of routineItems) {
        if (typeof syncWorkoutFromRoutineCheck === 'function') await syncWorkoutFromRoutineCheck(it.id, todayStr, true);
        if (it.vision_milestone_id) await syncGoalFromRoutineCheck(it.vision_milestone_id, todayStr, true);
        if (it.vision_goal_id) await syncGoalSmallStepFromRoutine(it.vision_goal_id, todayStr, true);
        // 🥗 ארוחה מהתפריט - נרשמת גם במעקב הארוחות (food-day.js)
        if (typeof fdIsMenuItem === 'function' && fdIsMenuItem(it)) { await fdLogMeal(it, true, todayStr); logged = true; }
    }
    if (logged && typeof fdAfterLog === 'function') fdAfterLog();
    if (typeof routineNudge !== 'undefined' && routineNudge && routineItems.some(it => routineNudge.itemIds.includes(it.id))) { routineNudge = null; renderRoutineNudge(); }
    const board = document.getElementById('modal-daily-board');
    if (board && board.classList.contains('open')) renderDailyBoard();
    loadTodayTasks();
}
// שמות מוכנים לבלוק (ותמיד גם "אחר" - שם חופשי)
// חלקי היום קודם (לפי בקשה מפורשת, 2026-11-18: "בוקר לבוקר וצהריים לצהריים"), ואחריהם לפני / אחרי העבודה
// 🍽️ ו"אוכל" (2026-12-05) - בלוק שאפשר לחבר ל-Nourish+ (ר' routineMakeFoodBlock ב-app.js)
function routineBlockPresetNames() { return ['routine_block_morning', 'routine_block_noon', 'routine_block_afternoon', 'routine_block_evening', 'routine_block_food', 'routine_block_before_work', 'routine_block_after_work'].map(k => t(k)); }
function routineBlockSuggestName(minutes) { return t(minutes < 12 * 60 ? 'routine_block_morning' : minutes < 15 * 60 ? 'routine_block_noon' : minutes < 18 * 60 ? 'routine_block_afternoon' : 'routine_block_evening'); }

// דף קטן מלמטה (בתוך מסגרת האפליקציה, מעל הפוקוס ו"השגרה שלי")
function routineSheet(html, label) {
    document.querySelectorAll('.rdn-layer').forEach(x => x.remove());
    const host = document.querySelector('.phone-wrapper') || document.body;
    const layer = document.createElement('div');
    layer.className = 'rdn-layer';
    layer.innerHTML = `<div class="rdn-card" role="dialog" aria-modal="true" aria-label="${myDayEsc(label)}">${html}</div>`;
    layer.addEventListener('click', e => { if (e.target === layer) layer.remove(); });
    layer.addEventListener('keydown', e => { if (e.key === 'Escape') layer.remove(); });
    host.appendChild(layer);
    return layer;
}
// ✏️ הערה להיום ליד וי: "לא היום" (מצב), בחירות מהירות לטקסט ("חלקית", "מאוחר יותר", "אחר" = כותבים לבד)
function openRoutineDayNote({ itemId, title, done, uncheck }) {
    const dateStr = getLocalDateString();
    const cur = routineDayNotesCache.get(`${itemId}|${dateStr}`) || { skipped: false, note: '' };
    let skipped = cur.skipped;
    const quick = ['routine_note_partly', 'routine_note_later'].map(k => t(k));
    const layer = routineSheet(`
        <h3 class="rdn-title">${myDayEsc(t('routine_note_title'))}<small>${myDayEsc(title)}</small></h3>
        <div class="rdn-chips">
            <button type="button" class="rdn-chip rdn-skip${skipped ? ' on' : ''}" aria-pressed="${skipped}">${myDayEsc(t('routine_skip_today'))}</button>
            ${quick.map(q => `<button type="button" class="rdn-chip rdn-quick" data-q="${myDayEsc(q)}" aria-pressed="false">${myDayEsc(q)}</button>`).join('')}
            <button type="button" class="rdn-chip rdn-other" aria-pressed="false">${myDayEsc(t('nm_other'))}</button>
        </div>
        <input type="text" class="rdn-input" maxlength="200" value="${myDayEsc(cur.note)}" placeholder="${myDayEsc(t('routine_note_ph'))}" aria-label="${myDayEsc(t('routine_note_title'))}">
        <div class="rdn-actions"><button type="button" class="btn-primary rdn-save">${myDayEsc(t('save_generic'))}</button><button type="button" class="btn-secondary rdn-close">${myDayEsc(t('close_btn'))}</button></div>`, t('routine_note_title'));
    const input = layer.querySelector('.rdn-input');
    const skipBtn = layer.querySelector('.rdn-skip');
    const markQuick = () => layer.querySelectorAll('.rdn-quick').forEach(b => { const on = input.value.trim() === b.dataset.q; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    skipBtn.onclick = () => { skipped = !skipped; skipBtn.classList.toggle('on', skipped); skipBtn.setAttribute('aria-pressed', String(skipped)); };
    layer.querySelectorAll('.rdn-quick').forEach(b => { b.onclick = () => { input.value = b.dataset.q; markQuick(); }; });
    layer.querySelector('.rdn-other').onclick = () => { input.value = ''; markQuick(); input.focus(); };
    input.addEventListener('input', markQuick);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); layer.querySelector('.rdn-save').click(); } });
    markQuick();
    layer.querySelector('.rdn-close').onclick = () => layer.remove();
    layer.querySelector('.rdn-save').onclick = async e => {
        e.currentTarget.disabled = true;
        const { error } = await saveRoutineDayNote(itemId, dateStr, skipped, input.value);
        if (error) { console.error('routine note failed', error); showAppToast(t('error_not_connected'), 'error'); e.currentTarget.disabled = false; return; }
        layer.remove();
        // "לא היום" על משהו שסומן ✓ - הוי יורד (אחד או השני)
        if (skipped && done && uncheck) { await uncheck(); return; }
        const board = document.getElementById('modal-daily-board');
        if (board && board.classList.contains('open')) renderDailyBoard();
        loadTodayTasks();
    };
    setTimeout(() => (skipped || cur.note ? input : skipBtn).focus(), 60);
}
// 🔗 שם לבלוק: השמות המוכנים, "אחר" (שם חופשי), ולבלוק קיים גם "לפרק" (הפריטים חוזרים להיות נפרדים, שום דבר לא נמחק)
function openRoutineBlockSheet({ current, suggested, onSave, onSplit }) {
    const names = [...new Set(routineBlockPresetNames().concat(current ? [current] : []))];
    let picked = current || suggested || names[0];
    const isPreset = n => names.includes(n);
    const layer = routineSheet(`
        <h3 class="rdn-title">${myDayEsc(t(current ? 'routine_block_edit_title' : 'routine_block_name_title'))}</h3>
        <div class="rdn-chips">${names.map(n => `<button type="button" class="rdn-chip rdn-name" data-n="${myDayEsc(n)}">${myDayEsc(n)}</button>`).join('')}<button type="button" class="rdn-chip rdn-other">${myDayEsc(t('nm_other'))}</button></div>
        <input type="text" class="rdn-input hidden" maxlength="40" placeholder="${myDayEsc(t('routine_block_name_ph'))}" aria-label="${myDayEsc(t('routine_block_name_ph'))}">
        <div class="rdn-actions"><button type="button" class="btn-primary rdn-save">${myDayEsc(t(current ? 'save_generic' : 'routine_block_join'))}</button>${onSplit ? `<button type="button" class="btn-secondary rdn-split">${myDayEsc(t('routine_block_split'))}</button>` : `<button type="button" class="btn-secondary rdn-close">${myDayEsc(t('close_btn'))}</button>`}</div>`, t('routine_block_name_title'));
    const input = layer.querySelector('.rdn-input');
    const sync = () => layer.querySelectorAll('.rdn-name').forEach(b => { const on = input.classList.contains('hidden') && b.dataset.n === picked; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    layer.querySelectorAll('.rdn-name').forEach(b => { b.onclick = () => { picked = b.dataset.n; input.classList.add('hidden'); layer.querySelector('.rdn-other').classList.remove('on'); sync(); }; });
    layer.querySelector('.rdn-other').onclick = e => { input.classList.remove('hidden'); e.currentTarget.classList.add('on'); sync(); input.focus(); };
    if (picked && !isPreset(picked)) { input.value = picked; input.classList.remove('hidden'); layer.querySelector('.rdn-other').classList.add('on'); }
    sync();
    const closeBtn = layer.querySelector('.rdn-close');
    if (closeBtn) closeBtn.onclick = () => layer.remove();
    const splitBtn = layer.querySelector('.rdn-split');
    if (splitBtn) splitBtn.onclick = async () => { splitBtn.disabled = true; await onSplit(); layer.remove(); };
    layer.querySelector('.rdn-save').onclick = async e => {
        const name = (input.classList.contains('hidden') ? picked : input.value).trim().slice(0, 40);
        if (!name) { input.focus(); return; }
        e.currentTarget.disabled = true;
        await onSave(name);
        layer.remove();
    };
    setTimeout(() => (layer.querySelector('.rdn-name.on') || layer.querySelector('button')).focus(), 60);
}
// שמירת שם הבלוק לכמה פריטים (null = לפרק)
async function setRoutineItemsBlock(ids, name) {
    if (!ids.length) return true;
    const { error } = await supabaseClient.from('routine_items').update({ block_name: name || null }).in('id', ids).eq('user_id', currentUserId);
    if (error) { console.error('routine block failed', error); showAppToast(t('error_not_connected'), 'error'); return false; }
    if (typeof dailyBoardItemsCache !== 'undefined') dailyBoardItemsCache.forEach(it => { if (ids.includes(it.id)) it.block_name = name || null; });
    const board = document.getElementById('modal-daily-board');
    if (board && board.classList.contains('open')) renderDailyBoard();
    loadTodayTasks();
    return true;
}

// --- ציר הזמן ---
// כל פריט: { kind: 'task'|'calendar'|'routine'|'newme', group: 'tasks'|'routine'|'food'|'calendar'|null, alsoGroup,
// minutes (או null = בלי שעה), done, checkable, title, toggle(checked), build() → שורה }.
// 🗂️ הלשוניות (בחירתה 2026-12-09, א'): "שגרה" = כל מה שחוזר (השגרה שלי, הלו"ז הקבוע, משימה חוזרת ביומן והצעדים של
// היעדים); "משימות" = רק מה שעושים פעם אחת (משימות להיום ומשימות לעבודה); אוכל - תמיד ב"תזונה"
// השורות נשארות .today-tasks-row עם צ'קבוקס אמיתי (ו-.today-tasks-time / .today-tasks-text /
// .today-goal-task-row כמו קודם) – רק המראה הוא ציר זמן
// אייקון רק כשהוא אומר משהו (עבודה 💼, אימון 🏋️‍♀️...) - בלי ה-⚡ הכללי, שהציר יישאר שקט
function myDayIcon(title) {
    const icon = getScheduleTaskIcon(title);
    return icon && icon !== '⚡' ? `${icon} ` : '';
}
// 🥗 "תזונה" ב"היום שלי" (בקשתה 2026-12-08: "זה לא במשימות משימות זה יותר עבודה או משימות או דברים לעשות מהיומן - תוסיף
// טאב של תזונה"; ול-Nourish+: הארוחות והאתגרים של היום). מה נכנס: תוכניות של "מה מפריע לי" על נשנושים ומתוקים, יעדי אוכל
// ומים מספריית היעדים, יעד שהשם שלו ארוחה או אוכל, הארוחות והאתגרים של Nourish+, ארוחות מהקבועים - ומהשגרה ארוחות ובלוק
// האוכל (רק כאן, ולא ב"שגרה": "אם זה בבלוק של האוכל שלא יהיה בבלוק של השגרה", 2026-12-08)
const MY_DAY_FOOD_TOPICS = ['snacking', 'sweets'];
const MY_DAY_FOOD_HELPS = ['water_morning'];
const MY_DAY_FOOD_GOALS = ['water', 'less_sugar', 'more_veggies', 'regular_meals', 'cook_home', 'mindful_eating', 'less_coffee', 'wk_water', 'wk_no_sweet', 'wk_veggies', 'wk_slow_eat', 'wk_cook_self'];
function myDayMealTitle(title, re) { return !!title && typeof nmIsMealTitle === 'function' && nmIsMealTitle(title, re); }
function myDayGoalIsFood(gi, re) {
    if (gi.food) return true;
    const g = gi.goalId && typeof visionGoalsCache !== 'undefined' ? visionGoalsCache.find(x => x.id === gi.goalId) : null;
    if (!g) return false;
    const p = g.change_plan;
    if (p && typeof p === 'object') return MY_DAY_FOOD_TOPICS.includes(p.topic) || MY_DAY_FOOD_HELPS.includes(p.instead_id) || myDayMealTitle(p.bother, re) || myDayMealTitle(p.instead, re);
    return MY_DAY_FOOD_GOALS.includes(g.template_key) || myDayMealTitle(g.title, re) || myDayMealTitle(gi.text, re);
}
function myDayRoutineIsFood(it, re) {
    return (typeof routineIsFoodBlockName === 'function' && routineIsFoodBlockName(it.block_name)) || myDayMealTitle(it.title, re);
}
// 🎯 "יעד החודש" מעל הציר. יעד של אוכל - רק בלשונית "תזונה", ככרטיס יעד (בקשתה 2026-12-08: "כל מה שקשור לתזונה יהיה בטאב
// של התזונה כיעד ולא בכל השגרה"); יעד אחר - בכל הלשוניות חוץ מ"תזונה". כששורת הלשוניות מוסתרת (סוג אחד של דברים היום) - תמיד
function myDayFocusGoal() {
    return typeof visionGoalsCache !== 'undefined' && typeof visionIsFocus === 'function' ? visionGoalsCache.find(visionIsFocus) || null : null;
}
function myDayFocusGoalIsFood(goal) {
    return !!goal && myDayGoalIsFood({ goalId: goal.id, text: String(goal.reminder_text || '').trim() || goal.title }, typeof nmMealWordsRe === 'function' ? nmMealWordsRe() : null);
}
function myDayFocusGoalShows(filter) {
    const goal = myDayFocusGoal();
    if (!goal) return false;
    const row = document.getElementById('myday-filters');
    if (!row || row.classList.contains('hidden')) return true;
    return myDayFocusGoalIsFood(goal) ? filter === 'food' : filter !== 'food';
}
function syncMyDayFocusGoal() {
    const el = document.getElementById('peek-focus-goal');
    // עוד לא צויר (renderPeekFocusGoal ב-app.js) - נשאר מוסתר
    if (!el || !el.innerHTML.trim()) return;
    el.classList.toggle('hidden', !myDayFocusGoalShows(myDayFilter));
}
function buildMyDayItems({ todayStr, schedule, completedScheduleIds, events, goalItems, routine, newMeItems }) {
    const items = [];
    const mealRe = typeof nmMealWordsRe === 'function' ? nmMealWordsRe() : null;
    schedule.forEach(row => {
        const done = completedScheduleIds.has(row.id);
        const meal = myDayMealTitle(row.task_title, mealRe);
        const open = typeof openGlanceTaskEditor === 'function' ? () => openGlanceTaskEditor(row.id, row.task_title, String(row.time_of_day || '').slice(0, 5), row.day_of_week, row.reminder_minutes, row.reminder_text, todayStr) : null;
        items.push({
            // הלו"ז הקבוע של השבוע חוזר כל שבוע - ב"שגרה" (בחירתה 2026-12-09); ארוחה קבועה - ב"תזונה"
            kind: 'task', group: meal ? 'food' : 'routine', foodRole: meal ? 'meal' : null, open, minutes: scheduleTimeToMinutes(row.time_of_day), done, checkable: true,
            title: row.task_title, toggle: checked => toggleScheduleCompletion(row.id, todayStr, checked),
            build: () => myDayRow({
                done, time: row.time_of_day || '', text: `${myDayIcon(row.task_title)}${row.task_title}`,
                // ⏱️ "16:00–18:00 · קבוע" כשיש שעת סיום (בחירתה 2026-12-05)
                tag: [row.end_time && row.time_of_day && String(row.end_time).slice(0, 5) > String(row.time_of_day).slice(0, 5) ? meetingTimeRange({ event_time: String(row.time_of_day).slice(0, 5), end_time: String(row.end_time).slice(0, 5) }) : '', t('myday_tag_fixed')].filter(Boolean).join(' · '),
                onchange: checked => toggleScheduleCompletion(row.id, todayStr, checked),
                // ✏️ גם פריט קבוע (שנוסף מהעוזר או מהאימונים) נפתח לעריכה מכאן (לפי בקשה מפורשת, 2026-12-05: "שתהיה לי
                // אפשרות לשנות גם דרך השגרה מאוד חשוב") - שם, שעה, יום ותזכורת
                onopen: open,
            }),
        });
    });
    events.forEach(ev => {
        const kind = calendarKindOf(ev);
        const isMeeting = kind === 'meeting';
        // בעמודת השעה - שעת ההתחלה; טווח הפגישה (10:00–11:00) בשורה הקטנה מתחת לשם - גם לאירוע עם שעת סיום (2026-12-05)
        const range = ev.end_time && ev.event_time && ev.end_time > ev.event_time ? meetingTimeRange(ev) : '';
        items.push({
            // כל משימה ביומן (גם כזו שחוזרת) - ב"משימות"; הלשונית "שגרה" הוסרה (2026-12-17)
            kind: kind === 'task' ? 'task' : 'calendar', group: kind === 'task' ? 'tasks' : 'calendar',
            minutes: scheduleTimeToMinutes(ev.event_time), done: !!ev.is_completed, checkable: true,
            title: ev.event_title, toggle: checked => toggleEventOccurrenceCompletion(ev.id, checked), place: ev.location || '',
            build: () => myDayRow({
                done: !!ev.is_completed, time: String(ev.event_time || '').slice(0, 5),
                text: `${calendarKindIcon(ev) ? calendarKindIcon(ev) + ' ' : ''}${ev.event_title}`,
                withName: isMeeting && ev.meeting_with ? ev.meeting_with : '',
                tag: range, place: ev.location || '',
                onchange: checked => toggleEventOccurrenceCompletion(ev.id, checked),
                onopen: () => openEditCalendarEvent(ev),
            }),
        });
    });
    // צעד של יעד שמקושר גם לשגרה (routine_items.vision_goal_id / vision_milestone_id) מופיע פעם אחת בלבד: שורת היעד, בשעה
    // שלו בשגרה (לפי בקשה מפורשת, 2026-10-21: "תשים אותו רק במקום אחד"). ✓ עליה מסמן גם בשגרה (הסנכרון של היעדים)
    const goalLinkKey = (goalId, milestoneId) => (milestoneId ? `m:${milestoneId}` : `g:${goalId}`);
    const goalKeys = new Set(goalItems.filter(gi => gi.goalId).map(gi => goalLinkKey(gi.goalId, gi.milestoneId)));
    // כמה שורות בשגרה לאותו צעד (שכפול לשונית / פריט): השעה המוקדמת ביותר
    const routineLinked = new Map();
    const routineTimeOf = it => String(it.time || '99:99');
    (routine.items || []).forEach(it => {
        const k = it.vision_milestone_id ? `m:${it.vision_milestone_id}` : it.vision_goal_id ? `g:${it.vision_goal_id}` : null;
        const cur = k && routineLinked.get(k);
        if (k && goalKeys.has(k) && (!cur || routineTimeOf(it) < routineTimeOf(cur))) routineLinked.set(k, it);
    });
    const routineLinkedIds = new Set((routine.items || []).filter(it => {
        const k = it.vision_milestone_id ? `m:${it.vision_milestone_id}` : it.vision_goal_id ? `g:${it.vision_goal_id}` : null;
        return k && routineLinked.has(k);
    }).map(it => it.id));
    goalItems.forEach(gi => {
        const linked = gi.goalId ? routineLinked.get(goalLinkKey(gi.goalId, gi.milestoneId)) : null;
        const linkedTime = linked ? String(linked.time || '').slice(0, 5) : '';
        const food = myDayGoalIsFood(gi, mealRe);
        // 🖍️ "מה מפריע לי" - לא חלק מהיעדים של היום (בקשתה 2026-12-08; בחירתה 2026-12-09: "2 מרקר"): checkable: false - לא נספר
        // ב"נעשו X מתוך Y", לא ב"עכשיו / הבא" ולא בחגיגה; optional - הציר והפוקוס מציירים אותו כשורת מרקר (בלי עיגול ✓)
        if (gi.optional) {
            const minutes = linkedTime ? scheduleTimeToMinutes(linkedTime) : (gi.time ? scheduleTimeToMinutes(gi.time) : null);
            const toggle = checked => gi.toggle(checked);
            items.push({
                kind: 'task', optional: true, group: food ? 'food' : 'routine', foodRole: food ? 'step' : null, alsoGroup: null,
                minutes, done: !!gi.done, checkable: false, title: gi.text, toggle,
                build: () => myDayMarkRow({ done: !!gi.done, time: linkedTime || gi.time || '', text: `${gi.icon} ${gi.text}`, toggle }),
            });
            return;
        }
        items.push({
            // הצעדים של היעדים חוזרים (כל יום / בשבוע) - ב"שגרה" (בחירתה 2026-12-09); צעד של אוכל - רק ב"תזונה", לא ב"שגרה"
            // (בקשתה 2026-12-08: "כל מה שקשור לתזונה יהיה בטאב של התזונה... ולא בכל השגרה")
            // ✦ אתגר השבוע של Nourish+ - ב"הכול" וגם ב"תזונה" כמו קודם (בחירתה 2026-12-19: "אתגר השבוע בתוך 'היום שלי' - א")
            kind: 'task', group: food ? 'food' : 'routine', foodRole: food || gi.week ? 'step' : null, alsoGroup: gi.week ? 'food' : null, minutes: linkedTime ? scheduleTimeToMinutes(linkedTime) : (gi.time ? scheduleTimeToMinutes(gi.time) : null), done: !!gi.done, checkable: true, title: gi.text, toggle: checked => gi.toggle(checked),
            build: () => {
                // אותה שורה של הצצה להיום (✓ / תגית היעד / ⓘ), מסודרת מחדש לעמודות של הציר:
                // [שעה] [נקודה] [טקסט + תגית] [ⓘ] [✓]
                const row = buildPeekGoalTaskRow(gi);
                row.classList.add('myday-row', 'myday-kind-task');
                if (gi.done) row.classList.add('is-done');
                const cb = row.querySelector('input.day-detail-checkbox');
                // 🌙 "איך היה היום?" (יעד עם ערב לכל יום) - באותה עמודה של ⓘ
                const info = row.querySelector('.today-goal-task-info') || row.querySelector('.today-goal-task-eve');
                const main = document.createElement('span');
                main.className = 'myday-main';
                row.querySelectorAll('.today-tasks-text, .today-goal-task-tag').forEach(el => main.appendChild(el));
                const time = document.createElement('span');
                time.className = 'myday-time';
                time.textContent = linkedTime;
                const dot = document.createElement('span');
                dot.className = 'myday-dot';
                dot.setAttribute('aria-hidden', 'true');
                row.replaceChildren(time, dot, main, ...(info ? [info] : []), cb);
                if (info) row.classList.add('has-info');
                return row;
            },
        });
    });
    (routine.items || []).forEach(it => {
        if (routineLinkedIds.has(it.id)) return;
        const time = String(it.time || '').slice(0, 5);
        // 🔗 הבלוק שלו, ו"לא היום" / הערה של היום (2026-11-18)
        const dn = (routine.notes && routine.notes.get(it.id)) || null;
        // ארוחה או פריט מבלוק האוכל - רק ב"תזונה", לא ב"שגרה" (בקשתה 2026-12-08)
        const food = myDayRoutineIsFood(it, mealRe);
        // 🥗 ארוחה מהתפריט: ✓ = "אכלתי" - נרשם גם במעקב הארוחות, עם הקלוריות ו"במקום…" של היום (food-day.js). תמיד עם ✓,
        // גם כשהמעקב של השגרה כבוי; ונחשבת שנאכלה גם כשנרשמה רק במעקב הארוחות
        const fd = food && typeof fdItemState === 'function' ? fdItemState(it, routine) : null;
        const checksOn = fd ? true : routine.checksOn;
        const done = fd ? fd.done : routine.doneIds.has(it.id);
        const skipped = !!(checksOn && dn && dn.skipped && !done);
        const title = fd ? fd.shown.title : it.title;
        const toggle = fd ? checked => fdEat(it, checked) : checked => myDayToggleRoutine(it, checked);
        // 🥗 ובתגית שלו - שם הבלוק (למשל "אוכל") ולא "שגרה", כדי שלא ייראה כאילו הוא עדיין בשגרה; ארוחה - גם הקלוריות
        const tabName = routine.tabOf ? routine.tabOf(it) : null;
        const block = food ? String(it.block_name || '').trim() : '';
        const baseTag = [block ? (tabName ? `${tabName} · ${block}` : block) : tabName ? `${t('myday_filter_routine')} · ${tabName}` : t('myday_filter_routine'),
            fd && fd.shown.kcal != null ? fdKcalText(fd.shown.kcal) : ''].filter(Boolean).join(' · ');
        items.push({
            kind: 'routine', group: food ? 'food' : 'routine', foodRole: food ? 'meal' : null, alsoGroup: null, minutes: scheduleTimeToMinutes(time), done: checksOn ? done : false, checkable: checksOn,
            title, toggle, fd, place: it.location || '',
            routineItem: it, tabId: it.tab_id, blockName: String(it.block_name || '').trim() || null, skipped, note: dn ? dn.note : '',
            build: () => {
                const row = myDayRow({
                    done: checksOn && done, time, text: `${myDayIcon(title)}${title}`,
                    tag: skipped ? `${t('routine_skip_today')}${dn.note ? ` · ${dn.note}` : ''}` : dn && dn.note ? `${baseTag} · ${dn.note}` : baseTag,
                    kindClass: 'routine', onchange: checksOn ? toggle : null, place: it.location || '',
                });
                if (skipped) row.classList.add('is-skipped');
                return row;
            },
        });
    });
    const nmBlock = routine && routine.nmBlock;
    (newMeItems || []).forEach(nm => {
        items.push({
            kind: 'newme', group: 'food', foodRole: 'meal', nmSlot: nm.slot, kcal: nm.kcal, minutes: scheduleTimeToMinutes(nm.time), done: !!nm.done, checkable: true, title: nm.text, toggle: checked => nm.toggle(checked),
            ...(nmBlock ? { tabId: nmBlock.tabId, blockName: nmBlock.name } : {}),
            build: () => myDayRow({
                // 💎 עם הקלוריות של הארוחה (בקשה מפורשת 2026-12-01: "הארוחה של Nourish+ עם הקלוריות שלה")
                done: !!nm.done, time: nm.time, text: nm.text, tag: nm.kcal ? `${NM_NAME} · ${Number(nm.kcal).toLocaleString(currentLang)} ${t('calories_unit')}` : NM_NAME, kindClass: 'newme', onchange: checked => nm.toggle(checked), hint: nm.full,
                onopen: typeof nmOpenMealDetails === 'function' ? () => nmOpenMealDetails(nm.slot) : null,
            }),
        });
    });
    // 📍 כתובת שכתובה בתוך השם (בלי שדה מקום) - סיכה גם במצב פוקוס (calendar-details.js)
    if (typeof calxGuessPlace === 'function') items.forEach(it => { if (!it.place && it.title) it.place = calxGuessPlace(it.title); });
    return items;
}

// שורה אחת בציר: [שעה] [נקודה] [טקסט + תגית] [✓]
// icon - ציור קבוע מהקוד (לא טקסט של המשתמש), למשל המחשב הנייד של משימות העבודה
function myDayRow({ done, time, text, withName, tag, kindClass, onchange, onopen, hint, icon, place }) {
    const row = document.createElement('div');
    row.className = `today-tasks-row myday-row myday-kind-${kindClass || 'task'}${done ? ' is-done' : ''}`;
    const timeEl = document.createElement('span');
    timeEl.className = 'today-tasks-time myday-time';
    timeEl.textContent = time || '';
    const dot = document.createElement('span');
    dot.className = 'myday-dot';
    dot.setAttribute('aria-hidden', 'true');
    const main = document.createElement(onopen ? 'button' : 'span');
    main.className = 'myday-main';
    if (onopen) { main.type = 'button'; main.onclick = onopen; }
    // מעבר עכבר - כל הטקסט (למשל בדיוק מה אוכלים בארוחה של New Me)
    if (hint) main.title = hint;
    const textEl = document.createElement('span');
    textEl.className = 'today-tasks-text' + (done ? ' completed' : '');
    textEl.textContent = text;
    if (icon) {
        const ic = document.createElement('span');
        ic.className = 'myday-ico';
        ic.setAttribute('aria-hidden', 'true');
        ic.innerHTML = icon;
        textEl.prepend(ic);
    }
    if (withName) {
        const w = document.createElement('span');
        w.className = 'today-tasks-with';
        w.textContent = `👤 ${withName}`;
        textEl.appendChild(w);
    }
    main.appendChild(textEl);
    if (tag) {
        const tagEl = document.createElement('span');
        tagEl.className = 'myday-tag';
        tagEl.textContent = tag;
        main.appendChild(tagEl);
    }
    row.appendChild(timeEl);
    row.appendChild(dot);
    row.appendChild(main);
    // 📍 אירוע / פגישה עם מקום: סיכה ל-Waze / מפות (calendar-details.js); בלי שדה מקום - כתובת מתוך השם עצמו
    // ("לנסוע לעבודה בדרך ארץ 35 חריש", בקשתה 2026-12-17: "משהו שאפשר ממש לנסוע לשם")
    if (!place && typeof calxGuessPlace === 'function') place = calxGuessPlace(text);
    if (place && typeof calxHasNav === 'function' && calxHasNav(place)) {
        const nav = document.createElement('button');
        nav.type = 'button';
        nav.className = 'myday-nav';
        nav.innerHTML = CALX_PIN_SVG;
        nav.title = String(place).trim();
        nav.setAttribute('aria-label', calxNavAria(place));
        nav.onclick = e => { e.stopPropagation(); calxOpenNav(place); };
        row.appendChild(nav);
        row.classList.add('has-nav');
    }
    if (onchange) {
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.className = 'day-detail-checkbox myday-check';
        cb.checked = !!done;
        cb.setAttribute('aria-label', t('myday_check_aria'));
        cb.onchange = () => onchange(cb.checked);
        row.appendChild(cb);
    }
    return row;
}
// 🖍️ שורת מרקר של "מה מפריע לי": [שעה] [נקודה] [טקסט]. בלי ✓ בצד - נגיעה בשורה צובעת את המילים כמו מרקר ורוד והנקודה
// מתמלאת; נגיעה נוספת מבטלת (בחירתה 2026-12-09, "2 מרקר")
function myDayMarkRow({ done, time, text, toggle }) {
    const row = document.createElement('div');
    row.className = `today-tasks-row myday-row myday-kind-task is-optional${done ? ' is-marked' : ''}`;
    const timeEl = document.createElement('span');
    timeEl.className = 'today-tasks-time myday-time';
    timeEl.textContent = time || '';
    const dot = document.createElement('span');
    dot.className = 'myday-dot';
    dot.setAttribute('aria-hidden', 'true');
    const main = document.createElement('button');
    main.type = 'button';
    main.className = 'myday-main myday-mark';
    main.setAttribute('aria-pressed', done ? 'true' : 'false');
    // המרקר על span פנימי (inline) - כך הוא עובר על כל שורה של המילים, גם כשהטקסט נשבר לשתי שורות
    const textEl = document.createElement('span');
    textEl.className = 'today-tasks-text myday-mark-text';
    const ink = document.createElement('span');
    ink.className = 'mark-ink';
    ink.textContent = text;
    textEl.appendChild(ink);
    main.appendChild(textEl);
    main.onclick = () => { main.disabled = true; toggle(!done); };
    row.append(timeEl, dot, main);
    return row;
}

// מה "עכשיו": הפריט עם שעה שעוד לא בוצע ושהשעה שלו כבר הגיעה (עד שעתיים אחורה), אחרת הבא בתור,
// אחרת משימה פתוחה בלי שעה
function myDayPickNow(items) {
    const now = myDayNowMinutes();
    const open = items.filter(it => !it.done && it.checkable && !it.skipped);
    const timed = open.filter(it => it.minutes !== null).sort((a, b) => a.minutes - b.minutes);
    const current = timed.filter(it => it.minutes <= now && now - it.minutes <= 120).pop();
    if (current) return { item: current, label: 'now' };
    const next = timed.find(it => it.minutes > now);
    if (next) return { item: next, label: 'next' };
    const untimed = open.find(it => it.minutes === null);
    if (untimed) return { item: untimed, label: 'later' };
    // נשאר רק מה שעבר מזמן ולא סומן - מראים אותו ("קודם"), ולא "סיימת הכול" (לפי בקשה מפורשת: "לא סיימתי את כל המשימות")
    const missed = timed.filter(it => it.minutes <= now).pop();
    if (missed) return { item: missed, label: 'earlier' };
    return null;
}

function myDayFormatMinutes(m) {
    if (m === null || m === undefined) return '';
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

// מצייר את ציר הזמן ל-#today-tasks-list (המגירה הפתוחה) לפי הסינון שנבחר
// ◎ הפוקוס עבר ממסך הבית ל"היום שלי" (הבחירה שלה 6, 2026-12-12). מאז 2026-12-18 - כפתור קטן "◎ פוקוס" בקצה שורת הלשוניות
// (בקשתה: "שים את המצב פוקוס משמאל לטאבים ... ושיהיה רק רשום פוקוס בלי המצב ועיצוב קצת אחר"), בכל הלשוניות.
// הכפתור עצמו ב-index.html (#myday-focus-btn); נגיעה סוגרת את "היום שלי" ופותחת את הפוקוס
function myDayFocusBtnShows(items) {
    // בסיור הפוקוס מראים את הכפתור גם ביום ריק (appTourFocusDemo ב-app.js)
    return items.length > 0 || (typeof appTourFocusDemo !== 'undefined' && appTourFocusDemo);
}
function myDayOpenFocus() {
    if (typeof closeTodayPeekPanel === 'function') closeTodayPeekPanel();
    toggleHomeFocus(true);
}
// הלשוניות + "פוקוס" בשורה אחת בכל שפה, בשלבים: קודם רווחים קטנים יותר בלשוניות, ואם עדיין לא נכנס - רק ה-◎ (השם נשאר
// לקוראי מסך), ובסוף גם הלשוניות עצמן קצת יותר קטנות
function myDayFocusChipFit() {
    const chip = document.getElementById('myday-focus-btn'), row = document.getElementById('myday-filters');
    const bar = row && row.parentElement;
    if (!chip || !row || !bar || !row.offsetWidth) return;
    const label = chip.querySelector('span');
    const set = lvl => {
        bar.classList.toggle('is-tight', lvl >= 1);
        chip.classList.toggle('is-icon', lvl >= 2);
        bar.classList.toggle('is-tighter', lvl >= 3);
        if (label) label.classList.toggle('sr-only', lvl >= 2);
        if (lvl >= 2 && label) chip.setAttribute('aria-label', label.textContent.trim()); else chip.removeAttribute('aria-label');
    };
    // בזמן המדידה בלי אנימציות (ללשוניות יש transition - אחרת נמדד הגודל הישן באמצע המעבר)
    bar.classList.add('is-fitting');
    set(0);
    if (chip.classList.contains('hidden')) { bar.getBoundingClientRect(); bar.classList.remove('is-fitting'); return; }
    // נכנס בשורה אחת? מודדים בלי ירידת שורה - אם הלשוניות רחבות מהשורה, לא נכנס
    // (מדויק עד שבר פיקסל - scrollWidth מעוגל ופספס חריגה של חצי פיקסל שבכל זאת הורידה שורה)
    const tooWide = () => {
        row.style.flexWrap = 'nowrap';
        const rr = row.getBoundingClientRect();
        const o = [...row.querySelectorAll('.myday-filter')].some(b => { const r = b.getBoundingClientRect(); return r.width && (r.right > rr.right + 0.01 || r.left < rr.left - 0.01); });
        row.style.flexWrap = '';
        return o;
    };
    for (let lvl = 1; lvl <= 3 && tooWide(); lvl++) set(lvl);
    bar.getBoundingClientRect();
    bar.classList.remove('is-fitting');
}
// 💜 הכול סומן היום → איזו הודעה (או null). אותו תנאי כמו החגיגה ב-loadTodayTasks (app.js); יום שכולו ארוחות של New Me - שורה שקטה
function myDayAllDoneKey(items) {
    const checkable = (items || []).filter(it => it.checkable);
    if (!checkable.length || !checkable.every(it => it.done)) return null;
    return checkable.every(it => it.kind === 'newme') ? 'myday_meals_all_done' : 'today_tasks_all_done_message';
}
function renderMyDayTimeline(container, items, focusItems) {
    container.innerHTML = '';
    // 🃏 הקלפים שנוספו ל"היום שלי" - רק ב"הכל", הכי למטה, אחרי כל מה שיש היום (בקשתה 2026-12-15: "והקלפים שיהיו הכי למטה")
    const vcEl = myDayFilter === 'all' && typeof vcMyDayEl === 'function' ? vcMyDayEl() : null;
    try { renderMyDayTimelineBody(container, items, focusItems); } finally { if (vcEl) container.appendChild(vcEl); }
}
function renderMyDayTimelineBody(container, items, focusItems) {
    const focusBtn = document.getElementById('myday-focus-btn');
    if (focusBtn) { focusBtn.classList.toggle('hidden', !myDayFocusBtnShows(items)); myDayFocusChipFit(); }
    // "הכיוון של היום" לא מוצג בלשונית "תזונה" (בקשתה 2026-12-14)
    if (focusItems && focusItems.length && myDayFilter !== 'food') container.appendChild(buildDailyFocusBanner(focusItems));
    // 🥗 כל האוכל רק ב"תזונה" - לא ב"הכול" (בקשתה 2026-12-18: "כל האוכל רק בתזונה אבל כן שיהיה בפוקוס"). הפוקוס בונה את
    // הרשימה שלו מכל myDayItems (renderHomeFocus), ולכן האוכל נשאר שם
    const inTab = it => (myDayFilter === 'all' ? it.group !== 'food' : it.group === myDayFilter || it.alsoGroup === myDayFilter);
    // "כל הכבוד, סיימת את כל המשימות להיום" - רק בתוך "היום שלי" הפתוח, באמצע ובראש הרשימה (בקשתה 2026-12-13:
    // "שיראו אותו באמצע אבל רק שפותחים את השגרה - אני מנסה שיהיה מנימליסטי ויעיל המסך"). בפס הסגור בבית - כלום (renderMyDayBar).
    // כאן ולא ב-loadTodayTasks, כי כל ציור מחדש של הציר (פתיחה, מעבר לשונית) מנקה את הרשימה.
    // רק ב"הכול" (בקשתה 2026-12-14: "שיהיה רק בהכל"), לפי מה שמופיע בו; ב"תזונה" יש הודעה משלה על היום באוכל (fdDayMood ב-food-day.js)
    const doneKey = myDayFilter === 'all' ? myDayAllDoneKey(items.filter(inTab)) : null;
    if (doneKey) {
        const msg = document.createElement('p');
        msg.className = 'today-tasks-celebration is-all-done';
        msg.innerHTML = withDrawnHeart(myDayEsc(t(doneKey)));
        container.appendChild(msg);
    }
    // 🥗 "תזונה" ביום בלי שום דבר של אוכל - הסיכום של האוכל (כמה נאכל מתוך היעד) ו-✎ לתפריט, במקום "אין כאן כלום"
    const foodEmpty = myDayFilter === 'food' && typeof fdRender === 'function' && !items.some(it => it.group === 'food' || it.alsoGroup === 'food');
    if (foodEmpty) { fdRender(container, []); return; }
    // ✓ "משימות" ריק: "אין משימות להיום" + "+ משימה" (בקשתה 2026-12-18) - במקום "אין כאן כלום"
    const tasksEmpty = () => {
        const box = document.createElement('div');
        box.className = 'myday-tasks-empty';
        // ה-+ מצויר ולפני המילה (ולא תו "+" בטקסט, שבעברית קפץ לצד השני)
        box.innerHTML = `<p class="today-tasks-empty">${myDayEsc(t('myday_tasks_empty'))}</p><button type="button" class="myday-tasks-add"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14"/></svg><span>${myDayEsc(t('myday_task_add_btn'))}</span></button>`;
        box.querySelector('button').addEventListener('click', () => openMyDayAddTask());
        container.appendChild(box);
    };
    if (!items.length) {
        if (myDayFilter === 'tasks') { tasksEmpty(); return; }
        container.insertAdjacentHTML('beforeend', `<p class="today-tasks-empty">${myDayEsc(t(myDayFilter === 'all' ? 'today_tasks_empty_hint' : 'myday_filter_empty'))}</p>`);
        return;
    }
    const shown = items.filter(inTab);
    if (!shown.length) {
        if (myDayFilter === 'tasks') { tasksEmpty(); return; }
        // רק כרטיס "יעד החודש" בלשונית (יעד של אוכל ב"תזונה") - בלי "אין כאן כלום" מתחתיו
        if (!myDayFocusGoalShows(myDayFilter)) container.insertAdjacentHTML('beforeend', `<p class="today-tasks-empty">${myDayEsc(t('myday_filter_empty'))}</p>`);
        return;
    }
    // 🥗 "תזונה" - הציר של היום באוכל: אכלתי מתוך התקציב, הארוחות, האימון (food-day.js)
    if (typeof fdRender === 'function' && myDayFilter === 'food') {
        fdRender(container, shown);
        return;
    }
    const untimed = shown.filter(it => it.minutes === null);
    const timed = shown.filter(it => it.minutes !== null).sort((a, b) => a.minutes - b.minutes);
    // "בלי שעה" בהתחלה או בסוף - לפי הבחירה ב-⚙️ של "השגרה שלי" (routineNoTimeLast ב-app.js)
    const untimedLast = typeof routineNoTimeLast === 'function' && routineNoTimeLast();
    let untimedBox = null;
    if (untimed.length) {
        untimedBox = document.createElement('div');
        untimedBox.className = 'myday-untimed' + (untimedLast ? ' is-last' : '');
        // בלי כותרת "בלי שעה" (לפי בקשה מפורשת: "לא צריך לרשום שם כלום") - רק הפריטים
        untimed.forEach(it => untimedBox.appendChild(it.build()));
        if (!untimedLast) container.appendChild(untimedBox);
    }
    if (timed.length) {
        const line = document.createElement('div');
        line.className = 'myday-line';
        const now = myDayNowMinutes();
        let nowPlaced = false;
        timed.forEach(it => {
            if (!nowPlaced && it.minutes > now) {
                line.appendChild(myDayNowMarker(now));
                nowPlaced = true;
            }
            const row = it.build();
            // שורת מרקר נשארת חיה גם כשהשעה עברה - המרקר הוא ההצלחה של הרגע
            if (it.minutes <= now && it.done && !it.optional) row.classList.add('is-past');
            line.appendChild(row);
        });
        if (!nowPlaced) line.appendChild(myDayNowMarker(now));
        container.appendChild(line);
    }
    if (untimedBox && untimedLast) container.appendChild(untimedBox);
}
function myDayNowMarker(now) {
    const el = document.createElement('div');
    el.className = 'myday-now';
    el.innerHTML = `<span class="myday-now-time">${myDayEsc(myDayFormatMinutes(now))}</span><span class="myday-now-dot" aria-hidden="true"></span><span class="myday-now-rule" aria-hidden="true"></span><span class="myday-now-label">${myDayEsc(t('myday_now'))}</span>`;
    return el;
}

// 🗂️ כל הלשוניות תמיד מוצגות - גם ביום שיש בו רק סוג אחד של דברים (בקשתה 2026-12-15: "אין את כל הטאבים איפה התזונה והכל",
// בטלפון ובמחשב). לשונית בלי כלום היום: "תזונה" - הסיכום של האוכל (כמה נאכל מתוך היעד, ✎ לתפריט); האחרות - "אין כאן כלום".
// בפתיחה (myDayFilterAuto) - תמיד הלשונית הראשונה לפי הסדר (2026-12-17)
let myDayGroups = new Set();
function syncMyDayFilterChips(items) {
    myDayTabsReady();
    const groups = new Set(items.flatMap(it => [it.group, it.alsoGroup]).filter(Boolean));
    // יעד החודש של אוכל נמצא ב"תזונה"
    if (myDayFocusGoalIsFood(myDayFocusGoal())) groups.add('food');
    myDayGroups = groups;
    let current = myDayFilter;
    const btns = [...document.querySelectorAll('#myday-filters .myday-filter')];
    btns.forEach(btn => btn.classList.remove('hidden'));
    if (myDayFilterAuto) {
        // בפתיחה - תמיד הלשונית הראשונה לפי הסדר שלה, גם כשאין בה כלום היום (בקשתה 2026-12-17: "אם התזונה זה הטאב הראשון
        // למה הכל עדיין נפתח בפתיחה", ואחר כך: "זה פשוט הטאב הראשון הוא תמיד זה שנפתח") - לא לפי השם ולא לפי מה שיש בה
        current = btns.length ? btns[0].dataset.filter : 'all';
    }
    if (current !== myDayFilter) {
        myDayFilter = current;
        btns.forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.filter === myDayFilter ? 'true' : 'false'));
    }
    const row = document.getElementById('myday-filters');
    if (row) row.classList.remove('hidden');
    myDayFocusChipFit();
}

// ↔️ סדר הלשוניות של "היום שלי": לחיצה ארוכה על לשונית וגרירה - בטלפון ובמחשב (בקשתה 2026-12-08: "בלחיצה ארוכה...
// להחליף לו מקום... גם במחשב וגם במובייל"). הסדר נשמר לכל משתמש וזהה בכל המכשירים (SYNC_LS_KEYS ב-sync-prefs.js)
const MY_DAY_TAB_HOLD_MS = 450;
function myDayTabOrderKey() {
    // מפתח חדש (2026-12-17): כשנשארו רק הכול · תזונה · משימות - כולם (וגם היא) מתחילים מהסדר החדש; הסדר הישן לא נקרא יותר
    return typeof currentUserId !== 'undefined' && currentUserId ? `weekwise_myday_tab_order2_${currentUserId}` : null;
}
function myDayTabOrderRead() {
    const k = myDayTabOrderKey();
    if (!k) return null;
    try {
        const v = JSON.parse(localStorage.getItem(k) || 'null');
        return Array.isArray(v) ? v.filter(x => typeof x === 'string') : null;
    } catch { return null; }
}
function applyMyDayTabOrder() {
    const row = document.getElementById('myday-filters');
    const order = myDayTabOrderRead();
    if (!row || !order) return;
    const btns = [...row.querySelectorAll('.myday-filter')];
    const keys = btns.map(b => b.dataset.filter);
    // לשונית שלא הייתה בסדר השמור (חדשה) - בסוף
    const want = order.filter(k => keys.includes(k));
    keys.forEach(k => { if (!want.includes(k)) want.push(k); });
    if (want.join() === keys.join()) return;
    want.forEach(k => row.appendChild(btns[keys.indexOf(k)]));
}
function saveMyDayTabOrder(row) {
    const k = myDayTabOrderKey();
    if (!k) return;
    try { localStorage.setItem(k, JSON.stringify([...row.querySelectorAll('.myday-filter')].map(b => b.dataset.filter))); } catch {}
}
// מזיזים את הלשוניות / הצ'יפים האחרים סביב זה שנגרר - הוא עצמו לא יוצא מהדף (אחרת האצבע/העכבר "משחררים" אותו באמצע
// הגרירה). ומעבר רך של מה שזז (FLIP). משותף ללשוניות של "היום שלי" ולצ'יפים של היעדים
function lpReorderMove(row, sel, moved, ref) {
    const all = [...row.querySelectorAll(sel)];
    const rest = all.filter(b => b !== moved);
    // ref שאינו מהפריטים (למשל טבלה או "＋" אחרי המחברת האחרונה) = לסוף הקבוצה
    const idx = ref && rest.includes(ref) ? rest.indexOf(ref) : rest.length;
    const want = [...rest.slice(0, idx), moved, ...rest.slice(idx)];
    const others = rest.filter(b => !b.classList.contains('hidden'));
    const before = new Map(others.map(b => [b, b.getBoundingClientRect()]));
    const at = want.indexOf(moved);
    want.slice(0, at).forEach(b => row.insertBefore(b, moved));
    let anchor = moved;
    want.slice(at + 1).forEach(b => { row.insertBefore(b, anchor.nextSibling); anchor = b; });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    others.forEach(b => {
        const a = before.get(b), n = b.getBoundingClientRect();
        const dx = a.left - n.left, dy = a.top - n.top;
        if (!dx && !dy) return;
        b.style.transition = 'none';
        b.style.transform = `translate(${dx}px, ${dy}px)`;
        requestAnimationFrame(() => { b.style.transition = 'transform 0.18s ease'; b.style.transform = ''; });
    });
}
function myDayTabsMove(row, moved, ref) { lpReorderMove(row, '.myday-filter', moved, ref); }
// לחיצה ארוכה (MY_DAY_TAB_HOLD_MS) על פריט ואז גרירה - בטלפון ובמחשב. בעכבר גם בלי לחכות: לוחצים וגוררים מיד (בקשתה 2026-12-13:
// "אפשר להזיז רק במובייל ולא בדפדפן" - בדפדפן לוחצים וגוררים, לא מחכים). opts.sel = הפריטים שאפשר לגרור, opts.onEnd = שמירת הסדר.
// בשורה שנגללת הצידה (הצ'יפים של היעדים) - קרוב לקצה השורה היא נגללת לבד. opts.vertical = רשימה לגובה (המחברות בכיס הפתוח),
// ואז opts.scroller (מה שנגלל) נגלל לבד קרוב למעלה / למטה.
// ↔️ opts.follow (המחברות, בקשתה 2026-12-14: "שההחלפה עצמה תהיה ברורה ורואים את הגרירה בפעולה עצמה"): הפריט נדבק לאצבע ונע איתה,
// במקום שאליו הוא ייכנס מופיעה מסגרת מקווקוות, והאחרים מחליקים ומפנים לו מקום. ההחלפה נקבעת לפי הקצה הקדמי של הפריט הנגרר.
// opts.arrange ("שלחיצה ארוכה יראה כאילו אפשר לערוך ולהחליף") = { onTap(btn) }: לחיצה ארוכה פותחת מצב סידור שנשאר פתוח -
// הפריטים מתנדנדים קלות עם עיפרון, גוררים בלי לחכות, נגיעה = עריכה, ו"סיום" / נגיעה בחוץ / Escape סוגרים
function lpReorderInit(row, opts) {
    const sel = opts.sel;
    let hold = null, drag = null, sx = 0, sy = 0, swallowClick = false, mouseDown = null, arranging = false;
    // המקום של הפריט בשורה בלי ההזזה שלו (row הוא ה-offsetParent, ר' .lp-follow ב-theme.css)
    const homeAt = btn => { const rr = row.getBoundingClientRect(); return { x: rr.left + row.clientLeft + btn.offsetLeft - row.scrollLeft, y: rr.top + row.clientTop + btn.offsetTop - row.scrollTop }; };
    const slotSync = () => {
        const b = drag.btn, s = drag.slot;
        s.style.left = `${b.offsetLeft}px`; s.style.top = `${b.offsetTop}px`; s.style.width = `${b.offsetWidth}px`; s.style.height = `${b.offsetHeight}px`;
    };
    const followSync = () => {
        const h = homeAt(drag.btn);
        drag.btn.style.translate = `${opts.vertical ? 0 : Math.round(drag.x - drag.gx - h.x)}px ${opts.vertical ? Math.round(drag.y - drag.gy - h.y) : 0}px`;
    };
    const followStart = () => {
        const h = homeAt(drag.btn);
        drag.gx = drag.x - h.x; drag.gy = drag.y - h.y;
        row.querySelectorAll('.lp-slot').forEach(s => s.remove());
        drag.slot = document.createElement('div');
        drag.slot.className = 'lp-slot';
        drag.slot.setAttribute('aria-hidden', 'true');
        row.appendChild(drag.slot);
        drag.btn.style.transition = '';
        slotSync();
        followSync();
        const d = drag;
        const tick = () => { if (drag !== d) return; if (followScroll()) followMove(); requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
    };
    // קרוב לקצה - מה שנגלל ממשיך להיגלל גם כשהאצבע עומדת במקום
    const followScroll = () => {
        const el = opts.vertical ? opts.scroller : row;
        if (!el) return false;
        const r = el.getBoundingClientRect();
        const near = opts.vertical ? (drag.y < r.top + 48 ? -7 : drag.y > r.bottom - 48 ? 7 : 0) : (drag.x < r.left + 34 ? -6 : drag.x > r.right - 34 ? 6 : 0);
        if (!near) return false;
        const k = opts.vertical ? 'scrollTop' : 'scrollLeft', was = el[k];
        el[k] += near;
        return el[k] !== was;
    };
    const followMove = () => {
        const rtl = !opts.vertical && getComputedStyle(row).direction === 'rtl';
        const mid = el => (opts.vertical ? el.offsetTop + el.offsetHeight / 2 : (el.offsetLeft + el.offsetWidth / 2) * (rtl ? -1 : 1));
        const h = homeAt(drag.btn);
        const at = mid(drag.btn) + (opts.vertical ? drag.y - drag.gy - h.y : (drag.x - drag.gx - h.x) * (rtl ? -1 : 1));
        const all = [...row.querySelectorAll(sel)].filter(b => !b.classList.contains('hidden'));
        const rest = all.filter(b => b !== drag.btn);
        // שכן מפנה מקום כשהקצה הקדמי של הנגרר עובר את האמצע שלו (כך גם פריטים בגבהים שונים לא "קופצים" הלוך וחזור)
        const half = (opts.vertical ? drag.btn.offsetHeight : drag.btn.offsetWidth) / 2, cur = all.indexOf(drag.btn);
        const idx = rest.filter((b, i) => (i < cur ? at - half >= mid(b) : at + half > mid(b))).length;
        if (idx !== cur) {
            lpReorderMove(row, sel, drag.btn, rest[idx] || null);
            slotSync();
            try { if (navigator.vibrate) navigator.vibrate(6); } catch {}
        }
        followSync();
    };
    const followEnd = d => {
        const btn = d.btn, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
        btn.style.transition = calm ? 'none' : 'translate .2s ease, transform .2s ease, box-shadow .2s ease';
        btn.style.translate = '0px 0px';
        setTimeout(() => { if (drag && drag.btn === btn) return; btn.style.translate = ''; btn.style.transition = ''; d.slot.remove(); }, calm ? 0 : 210);
    };
    // ✏️↔️ מצב הסידור
    let arrangeOff = null;
    const arrangeOn = () => {
        if (arranging || !opts.arrange) return;
        arranging = true;
        row.classList.add('is-arranging');
        row.querySelectorAll(sel).forEach(b => { if (!b.querySelector('.lp-pen')) b.insertAdjacentHTML('beforeend', `<span class="lp-pen" aria-hidden="true">${EDIT_ICON_SVG}</span>`); });
        document.querySelectorAll('.lp-done').forEach(x => x.remove());
        const done = document.createElement('button');
        done.type = 'button';
        done.className = 'lp-done';
        done.innerHTML = `${CHECK_ICON_SVG}<span>${myDayEsc(t('shop_again_done'))}</span>`;
        (document.querySelector('.phone-wrapper') || document.body).appendChild(done);
        const outside = e => { if (!e.target.closest || (!done.contains(e.target) && !(row.contains(e.target) && e.target.closest(sel)))) off(); };
        const key = e => { if (e.key === 'Escape') { e.stopPropagation(); off(); } };
        // המסך צויר מחדש או נסגר (למשל "אחורה" בטלפון) - המצב נסגר איתו
        const watch = setInterval(() => { if (!row.isConnected || !row.offsetParent) off(); }, 400);
        const off = () => {
            if (!arranging) return;
            arranging = false;
            clearInterval(watch);
            document.removeEventListener('pointerdown', outside, true);
            document.removeEventListener('keydown', key, true);
            row.classList.remove('is-arranging');
            row.querySelectorAll('.lp-pen').forEach(x => x.remove());
            done.remove();
        };
        arrangeOff = off;
        done.addEventListener('click', off);
        document.addEventListener('pointerdown', outside, true);
        document.addEventListener('keydown', key, true);
    };
    const cancelHold = () => { if (hold) { clearTimeout(hold); hold = null; } };
    const lift = (btn, pointerId) => {
        drag = { btn, pointerId, x: sx, y: sy };
        try { btn.setPointerCapture(pointerId); } catch {}
        btn.classList.add('is-lifted');
        row.classList.add('is-reordering');
        if (opts.follow) followStart();
        try { if (navigator.vibrate) navigator.vibrate(12); } catch {}
    };
    if (opts.follow) row.classList.add('lp-follow');
    row.addEventListener('pointerdown', e => {
        const btn = e.target.closest(sel);
        if (!btn || btn.parentNode !== row || drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
        sx = e.clientX; sy = e.clientY;
        cancelHold();
        const pointerId = e.pointerId;
        // במצב סידור - גם באצבע גוררים מיד, בלי לחכות
        mouseDown = e.pointerType === 'mouse' || arranging ? { btn, pointerId } : null;
        if (arranging) return;
        hold = setTimeout(() => { hold = null; mouseDown = null; arrangeOn(); lift(btn, pointerId); }, MY_DAY_TAB_HOLD_MS);
    });
    row.addEventListener('pointermove', e => {
        // עכבר: לוחצים וגוררים - הגרירה מתחילה מיד כשזזים
        if (mouseDown && !drag && e.pointerId === mouseDown.pointerId && Math.hypot(e.clientX - sx, e.clientY - sy) > 6) {
            cancelHold();
            const m = mouseDown;
            mouseDown = null;
            lift(m.btn, m.pointerId);
        }
        // אצבע: תזוזה לפני שהלחיצה הארוכה הבשילה = גלילה רגילה, לא גרירה
        if (hold && Math.hypot(e.clientX - sx, e.clientY - sy) > 8) cancelHold();
        if (!drag || e.pointerId !== drag.pointerId) return;
        e.preventDefault();
        if (opts.follow) { drag.x = e.clientX; drag.y = e.clientY; followMove(); return; }
        if (!opts.vertical && row.scrollWidth > row.clientWidth + 2) {
            const rr = row.getBoundingClientRect();
            if (e.clientX < rr.left + 34) row.scrollLeft -= 10;
            else if (e.clientX > rr.right - 34) row.scrollLeft += 10;
        }
        if (opts.vertical && opts.scroller) {
            const sr = opts.scroller.getBoundingClientRect();
            if (e.clientY < sr.top + 40) opts.scroller.scrollTop -= 10;
            else if (e.clientY > sr.bottom - 40) opts.scroller.scrollTop += 10;
        }
        const over = document.elementsFromPoint(e.clientX, e.clientY)
            .map(el => el.closest(sel))
            .find(el => el && el !== drag.btn && el.parentNode === row && !el.classList.contains('hidden'));
        if (!over) return;
        const r = over.getBoundingClientRect();
        const rtl = getComputedStyle(row).direction === 'rtl';
        const after = opts.vertical ? e.clientY > r.top + r.height / 2 : rtl ? e.clientX < r.left + r.width / 2 : e.clientX > r.left + r.width / 2;
        const ref = after ? over.nextElementSibling : over;
        if (ref === drag.btn || ref === drag.btn.nextElementSibling) return;
        lpReorderMove(row, sel, drag.btn, ref);
    });
    const end = e => {
        cancelHold();
        mouseDown = null;
        if (!drag || (e && e.pointerId !== drag.pointerId)) return;
        const d = drag;
        drag = null;
        d.btn.classList.remove('is-lifted');
        row.classList.remove('is-reordering');
        if (opts.follow) followEnd(d);
        try { d.btn.releasePointerCapture(d.pointerId); } catch {}
        // השחרור אחרי לחיצה ארוכה לא בוחר
        swallowClick = true;
        setTimeout(() => { swallowClick = false; }, 450);
        if (opts.onEnd) opts.onEnd(d.btn);
    };
    row.addEventListener('pointerup', end);
    row.addEventListener('pointercancel', end);
    // באצבע הדפדפן "תופס" קודם את מה שמתחתיה בתוך הפריט; כשהפריט עצמו תופס אותה במקומו זו לא סוף הגרירה
    row.addEventListener('lostpointercapture', e => { if (drag && e.target === drag.btn) end(e); });
    row.addEventListener('click', e => {
        const tapped = arranging && !swallowClick ? e.target.closest(sel) : null;
        if (!swallowClick && !tapped) return;
        swallowClick = false;
        e.stopPropagation();
        e.preventDefault();
        if (tapped) { arrangeOff(); opts.arrange.onTap(tapped); }
    }, true);
    row.addEventListener('contextmenu', e => { if (drag || hold || arranging) e.preventDefault(); });
    // בזמן גרירה המגירה לא נגללת
    row.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });
}
function initMyDayTabReorder(row) {
    lpReorderInit(row, { sel: '.myday-filter', onEnd: () => saveMyDayTabOrder(row) });
}
function myDayTabsReady() {
    const row = document.getElementById('myday-filters');
    if (!row) return;
    if (!row.dataset.reorderReady) {
        row.dataset.reorderReady = '1';
        initMyDayTabReorder(row);
        // "◎ פוקוס" נמדד מחדש כשהשורה מופיעה באמת על המסך (כשהמגירה סגורה אין מה למדוד) או כשהרוחב משתנה
        if (typeof ResizeObserver === 'function') {
            let lastW = 0;
            new ResizeObserver(() => {
                const w = row.clientWidth;
                if (!w) { lastW = 0; return; }
                if (w !== lastW) { lastW = w; myDayFocusChipFit(); }
            }).observe(row);
        }
    }
    applyMyDayTabOrder();
}

// נקרא בפתיחת המגירה (openTodayPeekPanel ב-app.js)
function myDayFilterToFirst() {
    myDayFilterAuto = true;
    if (!myDayItems.length) return;
    syncMyDayFilterChips(myDayItems);
    const container = document.getElementById('today-tasks-list');
    if (container) renderMyDayTimeline(container, myDayItems, myDayFocusItems);
    syncMyDayFocusGoal();
}
function setMyDayFilter(filter) {
    myDayFilterAuto = false;
    myDayFilter = ['all', 'food', 'tasks'].includes(filter) ? filter : 'all';
    document.querySelectorAll('#myday-filters .myday-filter').forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.filter === myDayFilter ? 'true' : 'false'));
    const container = document.getElementById('today-tasks-list');
    if (container) renderMyDayTimeline(container, myDayItems, myDayFocusItems);
    syncMyDayFocusGoal();
}

// --- המגירה הסגורה בתחתית הבית: כמה בוצע ומה עכשיו (עם ✓); המים - צ'יפ קטן ליד הכותרת ---
function renderMyDayBar(items) {
    const countEl = document.getElementById('myday-bar-count');
    // "לא היום" לא נספר - לא כנעשה ולא כנשאר
    const total = items.filter(it => it.checkable && !it.skipped).length;
    const done = items.filter(it => it.checkable && it.done).length;
    // כמה בוצע - רק כשפותחים את "היום שלי" (לפי בקשה מפורשת, 2026-10-20: המספרים בפס הסגור התנגשו עם האימון)
    const sheetCount = document.getElementById('myday-sheet-count');
    if (sheetCount) sheetCount.textContent = total ? t('myday_count').replace('{done}', done).replace('{total}', total) : '';
    const fill = document.getElementById('myday-progress-fill');
    if (fill) fill.style.width = total ? `${Math.round((done / total) * 100)}%` : '0%';
    syncMyDayProgress();
    if (countEl) countEl.textContent = '';
    const nextEl = document.getElementById('myday-bar-next');
    if (!nextEl) return;
    const pick = myDayPickNow(items);
    nextEl.classList.remove('hidden');
    if (!pick) {
        // הכול סומן היום - הפס הסגור נשאר נקי, בלי שורה בכלל; "כל הכבוד..." מופיע רק בתוך "היום שלי" הפתוח
        // (בקשתה 2026-12-13: "רק שפותחים את השגרה - אני מנסה שיהיה מנימליסטי"; ר' renderMyDayTimeline)
        if (total) { nextEl.innerHTML = ''; nextEl.classList.add('hidden'); return; }
        nextEl.innerHTML = `<span class="myday-bar-empty">${withDrawnHeart(myDayEsc(t('myday_bar_empty')))}</span>`;
        return;
    }
    const label = t(pick.label === 'now' ? 'myday_now' : pick.label === 'next' ? 'myday_next' : pick.label === 'earlier' ? 'myday_earlier' : 'myday_later');
    nextEl.innerHTML = `
        <span class="myday-bar-when"><span class="myday-bar-when-label">${myDayEsc(label)}</span><span class="myday-bar-when-time">${myDayEsc(myDayFormatMinutes(pick.item.minutes))}</span></span>
        <span class="myday-bar-what">${myDayEsc(pick.item.title)}</span>
        <button type="button" class="myday-bar-check" aria-label="${myDayEsc(t('myday_check_aria'))}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
    nextEl.querySelector('.myday-bar-check').onclick = e => {
        e.stopPropagation();
        e.currentTarget.disabled = true;
        pick.item.toggle(true);
    };
}

// 📊 פס ההתקדמות מתחת לכותרת "היום שלי" (הבחירה שלה 2026-12-19, רעיון 2): מופיע כשיש מה לסמן היום או כשתג הקלוריות
// דלוק; בלי מה לסמן - רק תג הקלוריות, בלי הפס. נקרא גם מ-updateHomeCalorieBadge
function syncMyDayProgress() {
    const box = document.getElementById('myday-progress');
    if (!box) return;
    const count = document.getElementById('myday-sheet-count');
    const hasCount = !!(count && count.textContent);
    const badge = document.getElementById('home-calorie-badge');
    const hasBadge = !!(badge && !badge.classList.contains('hidden'));
    box.classList.toggle('hidden', !hasCount && !hasBadge);
    box.classList.toggle('no-count', !hasCount);
}

// נקרא מ-loadTodayTasks בכל רענון: מצייר את הציר, המגירה, והפוקוס (אם פתוח)
function renderMyDay(container, items, focusItems) {
    myDayItems = items;
    myDayFocusItems = focusItems;
    syncMyDayFilterChips(items);
    syncMyDayFocusGoal();
    renderMyDayTimeline(container, items, focusItems);
    renderMyDayBar(items);
    if (document.body.classList.contains('home-focus-on')) renderHomeFocus();
    // הרצף כולל את היום ברגע שיש ✓ ראשון
    if (typeof renderHomeChips === 'function') renderHomeChips();
}

function openMyDayAddTask() {
    resetCalendarEventModal();
    setCalendarEventKind('task');
    document.getElementById('calendar-event-date-input').value = getLocalDateString();
    updateDateFieldDisplay('calendar-event-date-input');
    openModal('modal-add-calendar-event');
}
function openMyDayRoutineEditor() {
    closeTodayPeekPanel();
    openDailyBoardModal();
}

// החלקה למטה על הידית/הכותרת של המגירה הפתוחה סוגרת אותה, ולמעלה על המגירה הסגורה פותחת
// (רק על המגירה עצמה – לא "החלקה למעלה מכל מקום במסך", שלא נבחרה)
function initMyDaySwipes() {
    const bar = document.getElementById('myday-bar');
    const sheetHead = document.querySelector('#today-peek-content-panel .today-peek-content-header');
    const watch = (el, onSwipe) => {
        if (!el) return;
        let startY = null;
        el.addEventListener('touchstart', e => { startY = e.touches[0].clientY; }, { passive: true });
        el.addEventListener('touchend', e => {
            if (startY === null) return;
            const dy = e.changedTouches[0].clientY - startY;
            startY = null;
            onSwipe(dy);
        });
    };
    watch(bar, dy => { if (dy < -40) openTodayPeekPanel(); });
    watch(sheetHead, dy => { if (dy > 50) closeTodayPeekPanel(); });
    watch(document.querySelector('#today-peek-content-panel .myday-sheet-top'), dy => { if (dy > 50) closeTodayPeekPanel(); });
}

// --- 💧 כוס מים בלחיצה (250 מ"ל), מתוך היעד היומי של מעקב המים ---
const MY_DAY_GLASS_ML = 250;
async function loadMyDayWater() {
    const tile = document.getElementById('myday-water-tile');
    if (!tile || !supabaseClient || !currentUserId) return;
    const { data } = await supabaseClient.from('water_logs').select('amount_ml').eq('user_id', currentUserId).eq('log_date', getLocalDateString());
    const totalMl = (data || []).reduce((sum, r) => sum + (Number(r.amount_ml) || 0), 0);
    // כוסות בגודל שנבחר ב"הגדרות המים" (water.js); מי שסופר במ״ל - "0.75/2 ל׳"
    const cup = typeof waterCupMl === 'function' ? waterCupMl() : MY_DAY_GLASS_ML, goalMl = getWaterDailyGoal();
    myDayWaterState = { glasses: Math.round(totalMl / cup), goal: Math.max(1, Math.round(goalMl / cup)) };
    const value = document.getElementById('myday-water-value');
    const count = typeof waterCount === 'function' && waterCount() === 'ml' ? waterPair(totalMl, goalMl) : `${myDayWaterState.glasses}/${myDayWaterState.goal}`;
    if (value) value.textContent = count;
    myDayWaterFill(totalMl / goalMl);
    tile.setAttribute('aria-label', t('myday_water_tap_aria').replace('{count}', count));
    myDayWaterBind();
}
// 💧 הטיפה מתמלאת מלמטה לפי כמה ששתו מהיעד (0–1)
function myDayWaterFill(frac) {
    const r = document.querySelector('#myday-water-tile .mwd-fill');
    if (r) r.setAttribute('y', String(+(19.9 - 17.1 * Math.max(0, Math.min(1, frac || 0))).toFixed(2)));
}
// 💧 נגיעה = עוד כוס; נגיעה ארוכה (חצי שנייה בלי להזיז את האצבע), קליק ימני או מקש התפריט = עמוד המים (הבחירה שלה 1, 2026-12-12)
let myDayWaterLongT = null;
let myDayWaterLongDone = false;
function myDayWaterOpenPage() {
    try { if (navigator.vibrate) navigator.vibrate(12); } catch {}
    navigateFromMenu('nutrition-section', 'water');
}
function myDayWaterBind() {
    const tile = document.getElementById('myday-water-tile');
    if (!tile || tile.dataset.mwBound) return;
    tile.dataset.mwBound = '1';
    let x0 = 0, y0 = 0, down = false;
    const stop = () => { clearTimeout(myDayWaterLongT); myDayWaterLongT = null; };
    tile.addEventListener('pointerdown', e => {
        if (e.button > 0) return;
        down = true;
        myDayWaterLongDone = false;
        x0 = e.clientX; y0 = e.clientY;
        stop();
        myDayWaterLongT = setTimeout(() => { myDayWaterLongT = null; myDayWaterLongDone = true; myDayWaterOpenPage(); }, 550);
    });
    tile.addEventListener('pointermove', e => { if (myDayWaterLongT && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) stop(); });
    // הקליק שאחרי שחרור של נגיעה ארוכה מגיע מיד - אחרי רגע הדגל מתאפס, כדי שהנגיעה הבאה כן תוסיף
    const up = () => { down = false; stop(); if (myDayWaterLongDone) setTimeout(() => { myDayWaterLongDone = false; }, 400); };
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => tile.addEventListener(ev, up));
    tile.addEventListener('contextmenu', e => {
        e.preventDefault();
        if (myDayWaterLongDone) return;
        stop();
        // נגיעה ארוכה בטלפון (האצבע עוד למטה) - הקליק של השחרור לא יוסיף כוס; קליק ימני / מקש התפריט - בלי קליק אחריו
        if (down) myDayWaterLongDone = true;
        myDayWaterOpenPage();
    });
}
function myDayWaterTap(e) {
    // הקליק שמגיע אחרי נגיעה ארוכה לא מוסיף כוס
    if (myDayWaterLongDone) { myDayWaterLongDone = false; return; }
    addMyDayWaterGlass(e && e.currentTarget);
}
// מתג "הצגת המים ב'היום שלי'" בהגדרות > התאמה אישית ויומן (לפי בקשה מפורשת, 2026-10-14) - דלוק כברירת מחדל,
// נשמר ב-user_premium.myday_water_enabled כדי שיהיה אותו דבר בכל המכשירים
function isMyDayWaterOn() {
    try { return localStorage.getItem('weekwise_myday_water') !== 'false'; } catch (e) { return true; }
}
function applyMyDayWaterSetting() {
    const on = isMyDayWaterOn();
    const tile = document.getElementById('myday-water-tile');
    if (tile) tile.classList.toggle('hidden', !on);
    const toggle = document.getElementById('myday-water-toggle');
    if (toggle) toggle.checked = on;
}
async function loadMyDayWaterSetting() {
    if (!supabaseClient || !currentUserId) return;
    const { data } = await supabaseClient.from('user_premium').select('myday_water_enabled').eq('user_id', currentUserId).maybeSingle();
    if (!data || data.myday_water_enabled === null || data.myday_water_enabled === undefined) return;
    try { localStorage.setItem('weekwise_myday_water', String(data.myday_water_enabled)); } catch (e) { /* בלי אחסון מקומי - רק מה-DB */ }
    applyMyDayWaterSetting();
}
async function toggleMyDayWater() {
    const enabled = document.getElementById('myday-water-toggle').checked;
    try { localStorage.setItem('weekwise_myday_water', String(enabled)); } catch (e) { /* כנ"ל */ }
    applyMyDayWaterSetting();
    if (supabaseClient && currentUserId) {
        await supabaseClient.from('user_premium').upsert({ user_id: currentUserId, username: currentUsername, myday_water_enabled: enabled }, { onConflict: 'user_id' });
    }
}
// ⓘ קטן ליד "מים": כמה זה 8 כוסות (לפי בקשה מפורשת - "משהו שפותחים")
function toggleMyDayWaterInfo(e) {
    if (e) e.stopPropagation();
    const tip = document.getElementById('myday-water-tip');
    if (!tip) return;
    const show = tip.classList.contains('hidden');
    tip.classList.toggle('hidden', !show);
    const btn = document.querySelector('.myday-water-info');
    if (btn) btn.setAttribute('aria-expanded', String(show));
}
async function addMyDayWaterGlass(btn) {
    if (btn) btn.disabled = true;
    try { await addWaterLog(typeof waterCupMl === 'function' ? waterCupMl() : MY_DAY_GLASS_ML); } finally { if (btn) btn.disabled = false; }
    await loadMyDayWater();
}

// --- ◎ מצב פוקוס: מסתיר הכול חוץ מהדבר האחד של עכשיו (ופתק מהיר) ---
// המראה = 46 "מהצד בניאון" (בחירה 2026-11-02): כרטיס זכוכית עם קו ניאון, ומה שבא אחריו מציץ מהצד.
// הכרטיסים שמאחור הם חפיסה: נגיעה בהם, החלקה של הכרטיס הצידה או חץ במקלדת מביאים את הבא קדימה, ואחרי
// האחרון חוזרים לעכשיו (לפי שאלה מפורשת: "איך אני רואה את הכרטיסיה הבאה?")
let homeFocusShownKey = '';
let homeFocusPeekKey = '';   // הכרטיס שהובא קדימה בדפדוף ('' = הדבר של עכשיו)
let homeFocusDeck = [];
let homeFocusDonePrev = null;   // null = עוד לא צויר מאז שנפתח (פתיחה כשהכל כבר סומן לא חוגגת שוב)
function homeFocusKey(item) { return `${item.title}|${item.minutes}`; }
function isHomeFocusOn() { return document.body.classList.contains('home-focus-on'); }
// [x, y, רדיוס, השהיה בשניות, זהב] - הכוכבים של מצב המנוחה בפוקוס
const HOME_FOCUS_STARS = [[40, 40, 2.2, 0], [200, 30, 2.2, 0.9], [180, 150, 2.2, 1.7], [60, 150, 2.2, 0.9], [120, 24, 2.2, 1.7], [90, 96, 3, 0, true], [150, 80, 2.6, 0.9, true], [132, 120, 2, 1.7]];
// persist=false: פתיחה/סגירה רגעית (הסיור, מעבר ליעד מתוך הפוקוס) שלא משנה את הבחירה. הבחירה נשמרת במכשיר (localStorage,
// לא sessionStorage) - כך שהפוקוס נשאר גם אחרי יציאה מהאפליקציה וכניסה חזרה, עד שלוחצים ✕ (לפי בקשה מפורשת, 2026-11-17)
const HOME_FOCUS_KEY = 'weekwise_home_focus';
function homeFocusSaved() { try { return localStorage.getItem(HOME_FOCUS_KEY) === '1'; } catch { return false; } }
function homeFocusRestore() { if (homeFocusSaved() && !isHomeFocusOn()) toggleHomeFocus(true, false); }
function toggleHomeFocus(force, persist = true) {
    const on = typeof force === 'boolean' ? force : !isHomeFocusOn();
    document.body.classList.toggle('home-focus-on', on);
    if (persist) { try { localStorage.setItem(HOME_FOCUS_KEY, on ? '1' : '0'); } catch {} }
    const layer = document.getElementById('home-focus-layer');
    if (layer) layer.classList.toggle('hidden', !on);
    if (on) { homeFocusShownKey = ''; homeFocusPeekKey = ''; homeFocusDonePrev = null; renderHomeFocus(); }
}
// ◎ פוקוס = רשימה של היום (לפי בקשה מפורשת, 2026-11-17: "שיהיה כמו רשימה - מה שסיימתי ממש בקטן עם וי ומה שנשאר יראה
// כמובן", ולמעלה "מטרה קטנה לסוף השנה... עד 2 מטרות"). מה שסומן קטן ודהוי עם ✓, מה שנשאר בגודל מלא עם עיגול לסימון,
// והדבר של עכשיו מודגש. המטרות: מה שבחרו (עד 2, נשמר במכשיר), ואם לא בחרו - היעדים שהתאריך שלהם עד סוף השנה
const HOME_FOCUS_GOALS_MAX = 2;
function homeFocusGoalsKey() { return `weekwise_focus_goals_${currentUserId}`; }
function homeFocusChosenGoalIds() {
    try { const v = JSON.parse(localStorage.getItem(homeFocusGoalsKey()) || 'null'); return Array.isArray(v) ? v : null; } catch { return null; }
}
// ☁️ בכל המכשירים (לפי בקשה מפורשת, 2026-11-18: "הוספתי מטרה לסוף שנה בפוקוס ולא ראיתי אותה במובייל ובדפדפן כן"):
// הבחירה נשמרת גם ב-user_premium.focus_goals, והמכשיר שומר עותק (כדי שהפוקוס ייפתח מיד גם בלי רשת)
async function loadHomeFocusGoals() {
    if (!supabaseClient || !currentUserId) return;
    try {
        const { data, error } = await supabaseClient.from('user_premium').select('focus_goals').eq('user_id', currentUserId).maybeSingle();
        if (error || !data) return;
        if (Array.isArray(data.focus_goals)) {
            localStorage.setItem(homeFocusGoalsKey(), JSON.stringify(data.focus_goals.slice(0, HOME_FOCUS_GOALS_MAX)));
            if (isHomeFocusOn()) renderHomeFocus();
        } else {
            // עוד לא נשמר בענן - מה שיש במכשיר הזה עולה לשם (פעם אחת)
            const local = homeFocusChosenGoalIds();
            if (local) saveHomeFocusGoals(local);
        }
    } catch { /* בלי רשת - העותק במכשיר */ }
}
async function saveHomeFocusGoals(list) {
    try { localStorage.setItem(homeFocusGoalsKey(), JSON.stringify(list)); } catch {}
    if (!supabaseClient || !currentUserId) return;
    try { await supabaseClient.from('user_premium').upsert({ user_id: currentUserId, username: currentUsername, focus_goals: list }, { onConflict: 'user_id' }); } catch {}
}
// בלי התוכניות של "מה מפריע לי" - הן בלשונית "בשבילי" ולא בין היעדים (בקשתה 2026-12-07: "זה אמור להיות בנפרד")
function homeFocusActiveGoals() { return (typeof visionGoalsCache !== 'undefined' ? visionGoalsCache : []).filter(g => !g.is_achieved && !(typeof visionIsPlan === 'function' && visionIsPlan(g))); }
// הבחירה נשמרת כרשימה: מזהה של יעד מ"היעדים שלי", או { t: 'טקסט' } - מטרה שנכתבה ביד (לפי בקשה מפורשת, 2026-11-17:
// "2 מטרות שאפשר לרשום ידנית - עד 2 מטרות עיקריות"). בסך הכל עד 2
function homeFocusGoals() {
    const goals = homeFocusActiveGoals();
    const saved = homeFocusChosenGoalIds();
    if (saved) {
        return saved.map(x => (x && typeof x === 'object' && x.t ? { own: true, title: String(x.t) } : goals.find(g => g.id === x))).filter(Boolean).slice(0, HOME_FOCUS_GOALS_MAX);
    }
    if (typeof visionHorizon !== 'function' || typeof visionEffectiveDeadline !== 'function') return [];
    return goals.filter(g => visionHorizon(g) !== 'life')
        .sort((x, y) => String(visionEffectiveDeadline(x)).localeCompare(String(visionEffectiveDeadline(y))))
        .slice(0, HOME_FOCUS_GOALS_MAX);
}
function homeFocusDaysTo(dateStr) {
    const end = new Date(dateStr + 'T00:00:00'), now = new Date();
    now.setHours(0, 0, 0, 0);
    return Math.max(0, Math.round((end - now) / 86400000));
}
// clipId: לצנצנת שבמסך הבית (goals-peek.js) מזהה משלה, כדי ששתי צנצנות לא יחלקו אותו id
function homeFocusJarSvg(clipId = 'hf-jar-clip') {
    const list = homeFocusActiveGoals();
    const avg = list.length && typeof visionGoalProgress === 'function'
        ? list.reduce((n, g) => n + Math.max(0, Math.min(100, Number(visionGoalProgress(g).pct) || 0)), 0) / list.length : 0;
    const top = 20.6 - 11.6 * Math.max(.12, Math.min(1, avg / 100)); // תמיד יש קצת בתחתית, שתיראה כמו צנצנת ולא כמו קופסה
    const body = 'M8.1 6v.9c0 .8-.4 1.4-1.1 2C5.7 10 5 11.1 5 12.7v5.2a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-5.2c0-1.6-.7-2.7-2-3.8-.7-.6-1.1-1.2-1.1-2V6';
    return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true" focusable="false"><defs><clipPath id="${clipId}"><path d="${body}z"/></clipPath></defs><g clip-path="url(#${clipId})"><g transform="translate(0 ${top.toFixed(2)})"><path class="hf-jar-liq" d="M-12 .5q3-1.5 6 0t6 0 6 0 6 0 6 0 6 0 6 0 6 0V24H-12z"/></g><circle class="hf-jar-bub" cx="9.6" cy="18.6" r=".75"/><circle class="hf-jar-bub is-2" cx="13.8" cy="19.2" r=".55"/></g><path d="${body}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><rect x="6.9" y="2.9" width="10.2" height="3.1" rx="1.2" stroke="currentColor" stroke-width="1.8"/></svg>`;
}
function homeFocusGoalsHtml() {
    const goals = homeFocusGoals();
    const yearEnd = `${new Date().getFullYear()}-12-31`;
    // בלי "עד סוף השנה · עוד N ימים" בכותרת (לפי בקשה מפורשת, 2026-11-26: "עד סוף השנה זה מלחיץ") - רק "המטרות שלי".
    // כמה שיותר נקי (לפי בקשה מפורשת, 2026-12-05): בלי אימוג'י ובלי אחוזים, והעיפרון קטן למטה מתחת למטרות
    // בלי הכותרת "המטרות שלי" (לפי בקשה מפורשת, 2026-12-05: "שלא יהיה רשום המטרות שלי שיהיה רק עיפרון קטן")
    const label = myDayEsc(t('home_focus_goals_title'));
    // 🫙 "כל היעדים" = המבט המהיר (הבחירה שלה 13, 2026-12-12) - רק כשיש יעדים. בלי מילים: צנצנת קטנה וזוהרת כמו ה-◎ והפתק,
    // שמתמלאת לפי ההתקדמות הממוצעת ביעדים - אותן צנצנות שנפתחות ממנה (הבחירה שלה 2026-12-14: "צנצנת שמתמלאת")
    const allBox = document.getElementById('home-focus-all');
    const all = typeof openGoalsPeek === 'function' && homeFocusActiveGoals().length
        ? `<button type="button" class="hf-all-goals" onclick="openGoalsPeek()" aria-label="${myDayEsc(t('hf_all_goals'))}" title="${myDayEsc(t('hf_all_goals'))}">${homeFocusJarSvg()}</button>` : '';
    if (allBox && allBox.innerHTML !== all) allBox.innerHTML = all; // ליד ה-◎ ולא בתוך הרשימה (בקשתה 2026-12-14)
    if (!goals.length) return `<section class="hf-goals is-empty" aria-label="${label}"><div class="hf-goals-head"><button type="button" class="hf-goals-pick" onclick="openHomeFocusGoalPicker()">${myDayEsc(t('home_focus_goals_choose'))}</button></div></section>`;
    const edit = `<button type="button" class="hf-goals-pick hf-goals-edit" onclick="openHomeFocusGoalPicker()" aria-label="${myDayEsc(t('home_focus_goals_change'))}" title="${myDayEsc(t('home_focus_goals_change'))}">${HF_PENCIL}</button>`;
    const rows = goals.map(g => {
        // מטרה שנכתבה ביד: השם וכמה ימים עד סוף השנה; נגיעה פותחת את הבחירה
        // 🏮 "פנס" (בחירה 2026-11-18, רעיון 12: "תזכורת המטרה - פנס"): בלי יד ובלי קופסה - רק המילים עם הילה רכה
        // מאחוריהן, בצבע של הערכה (אף פעם לא צהוב קבוע ביעדים)
        if (g.own) return `<button type="button" class="hf-goal is-own is-lantern" onclick="openHomeFocusGoalPicker()"><span class="hf-goal-title">${myDayEsc(g.title)}</span></button>`;
        const p = typeof visionGoalProgress === 'function' ? visionGoalProgress(g) : { pct: 0, label: '' };
        const deadline = typeof visionEffectiveDeadline === 'function' ? visionEffectiveDeadline(g) : null;
        const meta = [p.label || '', deadline && deadline <= yearEnd ? t('home_focus_days_left').replace('{n}', homeFocusDaysTo(deadline)) : ''].filter(Boolean).join(' · ');
        return `<button type="button" class="hf-goal" onclick="toggleHomeFocus(false, false); openGoalsVisionDrawer('${g.id}')">
            <span class="hf-goal-top"><span class="hf-goal-title">${myDayEsc(g.title)}</span></span>
            <span class="hf-goal-bar" role="img" aria-label="${p.pct}%"><i style="width:${p.pct}%"></i></span>
            ${meta ? `<span class="hf-goal-meta">${myDayEsc(meta)}</span>` : ''}
        </button>`;
    }).join('');
    return `<section class="hf-goals" aria-label="${label}">${rows}${edit}</section>`;
}
// ↕️ המטרות למעלה או למטה בפוקוס (לפי בקשה מפורשת, 2026-12-05: "שיהיה בעריכה אפשרות ללמטה או למעלה") - נשמר בחשבון
// (calendar_prefs.hfGoalsPos) ועותק במכשיר. ברירת המחדל: למטה
function homeFocusGoalsPos() {
    const acc = typeof calPrefs !== 'undefined' && calPrefs ? calPrefs.hfGoalsPos : null;
    if (acc === 'top' || acc === 'bottom') return acc;
    try { const v = localStorage.getItem(`weekwise_hf_goals_pos_${currentUserId}`); if (v === 'top' || v === 'bottom') return v; } catch {}
    return 'bottom';
}
async function setHomeFocusGoalsPos(pos) {
    if (pos !== 'top' && pos !== 'bottom') return;
    try { localStorage.setItem(`weekwise_hf_goals_pos_${currentUserId}`, pos); } catch {}
    if (typeof calPrefs !== 'undefined' && calPrefs) calPrefs.hfGoalsPos = pos;
    if (typeof calLoadServerPrefs === 'function' && typeof calSavePrefs === 'function') {
        try { await calLoadServerPrefs(); calSavePrefs({ hfGoalsPos: pos }); } catch {}
    }
}
function openHomeFocusGoalPicker() {
    const layer = document.getElementById('home-focus-layer');
    if (!layer) return;
    layer.querySelectorAll('.hf-pick').forEach(x => x.remove());
    const goals = homeFocusActiveGoals();
    const current = homeFocusGoals();
    const chosen = new Set(current.filter(g => !g.own).map(g => g.id));
    const own = current.filter(g => g.own).map(g => g.title).concat(['', '']).slice(0, HOME_FOCUS_GOALS_MAX);
    let pos = homeFocusGoalsPos();
    const box = document.createElement('div');
    box.className = 'hf-pick';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', t('home_focus_goals_title'));
    box.innerHTML = `<div class="hf-pick-card"><h3>${myDayEsc(t('home_focus_goals_pick_title'))}</h3>
        ${goals.length ? `<div class="hf-pick-list">${goals.map(g => `<button type="button" class="hf-pick-item${chosen.has(g.id) ? ' is-on' : ''}" data-id="${g.id}" aria-pressed="${chosen.has(g.id)}"><span class="hf-pick-box" aria-hidden="true"></span><span>${myDayEsc(g.title)}</span></button>`).join('')}</div>` : ''}
        <div class="hf-pick-own-head">${myDayEsc(t(goals.length ? 'home_focus_goals_own' : 'home_focus_goals_own_only'))}</div>
        <div class="hf-pick-own">${own.map((v, i) => `<input type="text" class="hf-pick-input" data-i="${i}" maxlength="80" value="${myDayEsc(v)}" placeholder="${myDayEsc(t('home_focus_goal_own_ph'))}" aria-label="${myDayEsc(t('home_focus_goal_own_ph'))}">`).join('')}</div>
        <div class="hf-pick-pos"><span class="hf-pick-own-head" id="hf-pick-pos-l">${myDayEsc(t('hf_goals_pos_label'))}</span><div class="wx-unit-seg hf-pos-seg" role="radiogroup" aria-labelledby="hf-pick-pos-l">${['top', 'bottom'].map(k => `<button type="button" role="radio" data-pos="${k}" class="${pos === k ? 'is-on' : ''}" aria-checked="${pos === k}">${myDayEsc(t('hf_goals_pos_' + k))}</button>`).join('')}</div></div>
        <div class="hf-pick-actions"><button type="button" class="btn-primary hf-pick-save">${myDayEsc(t('home_focus_goals_save'))}</button><button type="button" class="btn-secondary hf-pick-close">${myDayEsc(t('close_btn'))}</button></div></div>`;
    const inputs = [...box.querySelectorAll('.hf-pick-input')];
    // בסך הכל עד 2: כשכבר יש 2 (יעדים מסומנים + מה שנכתב) - השאר ננעלים עד שמורידים אחד
    const sync = () => {
        const written = inputs.filter(x => x.value.trim()).length;
        const full = chosen.size + written >= HOME_FOCUS_GOALS_MAX;
        box.querySelectorAll('.hf-pick-item').forEach(b => {
            const on = chosen.has(b.dataset.id);
            b.classList.toggle('is-on', on);
            b.setAttribute('aria-pressed', String(on));
            b.disabled = full && !on;
        });
        inputs.forEach(x => { x.disabled = full && !x.value.trim(); });
    };
    box.querySelectorAll('.hf-pick-item').forEach(b => b.addEventListener('click', () => {
        if (chosen.has(b.dataset.id)) chosen.delete(b.dataset.id);
        else if (chosen.size + inputs.filter(x => x.value.trim()).length < HOME_FOCUS_GOALS_MAX) chosen.add(b.dataset.id);
        sync();
    }));
    inputs.forEach(x => x.addEventListener('input', sync));
    box.querySelectorAll('[data-pos]').forEach(b => b.addEventListener('click', () => {
        pos = b.dataset.pos;
        box.querySelectorAll('[data-pos]').forEach(x => { const on = x.dataset.pos === pos; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', String(on)); });
    }));
    sync();
    box.querySelector('.hf-pick-close').onclick = () => box.remove();
    box.addEventListener('click', e => { if (e.target === box) box.remove(); });
    box.querySelector('.hf-pick-save').onclick = () => {
        const list = [...chosen].concat(inputs.map(x => x.value.trim()).filter(Boolean).map(text => ({ t: text }))).slice(0, HOME_FOCUS_GOALS_MAX);
        saveHomeFocusGoals(list);
        if (pos !== homeFocusGoalsPos()) setHomeFocusGoalsPos(pos);
        box.remove();
        renderHomeFocus();
    };
    layer.appendChild(box);
    (box.querySelector('.hf-pick-item:not(:disabled)') || inputs.find(x => !x.disabled) || box.querySelector('button')).focus();
}
// 🔗 בלוקים בפוקוס (בחירה 2026-11-18, אפשרות 2 "בלוק שנפתח"): פריטי שגרה מאותו טאב עם אותו שם בלוק (לפחות 2 היום) -
// כרטיס אחד במקום הראשון שלהם. סגור: עיגול אחד מסמן את כל מה שנשאר; נגיעה בשם פותחת - וי לכל דבר, ✏️ הערה ו"לא היום".
// כשהכל נעשה (או "לא היום") - שורה קטנה אחת "5 מתוך 5". הספירה למעלה סופרת כל דבר בנפרד
const homeFocusOpenBlocks = new Set();
const HF_CHECK = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const HF_DASH = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M6 12h12" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>';
const HF_PENCIL = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/></svg>';
const HF_CHEV = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
const HF_LINK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>';
function homeFocusBlocks(items) {
    const map = new Map();
    items.forEach(it => {
        // 💎 גם ארוחה של Nourish+ - כשבלוק האוכל חובר (blockName מ-loadMyDayRoutine)
        if (!it.blockName || !((it.kind === 'routine' && it.routineItem) || it.kind === 'newme')) return;
        const key = `${it.tabId}|${it.blockName}`;
        if (!map.has(key)) map.set(key, { key, name: it.blockName, items: [] });
        map.get(key).items.push(it);
    });
    const list = [...map.values()].filter(b => b.items.length >= 2);
    const byItem = new Map();
    list.forEach((b, idx) => { b.idx = idx; b.items.forEach(it => byItem.set(it, b)); });
    return { list, byItem };
}
// בסיור, בתוך הפוקוס: בלוק לדוגמה כשעוד אין בלוקים (לפי בקשה מפורשת, 2026-11-18: "שתהיה דוגמא וגם את הסיור")
function homeFocusDemoOn() { return typeof appTourActive !== 'undefined' && appTourActive && typeof appTourCtx !== 'undefined' && appTourCtx === 'focus'; }
function homeFocusRange(its) {
    const mins = its.map(x => x.minutes).filter(m => m !== null && m !== undefined);
    return mins.length ? `${myDayFormatMinutes(Math.min(...mins))}–${myDayFormatMinutes(Math.max(...mins))}` : '';
}
function homeFocusBlockHtml(b, items, pick, demo) {
    const its = b.items;
    const total = its.length, done = its.filter(x => x.done).length, skip = its.filter(x => x.skipped).length;
    const checkable = !!its[0].checkable;
    const rest = its.filter(x => x.checkable && !x.done && !x.skipped);
    const range = homeFocusRange(its);
    const rangeHtml = range ? `<bdi dir="ltr">${range}</bdi>` : '';
    const meta = [checkable ? t('hf_block_count').replace('{done}', done).replace('{total}', total) : t('hf_block_things').replace('{n}', total), skip ? t('hf_block_skipped').replace('{n}', skip) : ''].filter(Boolean).join(' · ');
    const open = demo || homeFocusOpenBlocks.has(b.key);
    const name = myDayEsc(b.name);
    const at = demo ? '' : ` data-b="${b.idx}"`;
    if (checkable && !rest.length && !open) {
        const dots = its.map(x => `<i${x.done ? '' : ' class="off"'}></i>`).join('');
        return `<li class="hf-row is-done hf-block-done"><button type="button" class="hf-undo" data-hf="toggle"${at} aria-expanded="false" aria-label="${myDayEsc(t('hf_block_open_aria').replace('{name}', b.name))}">${HF_CHECK}</button>${range ? `<span class="hf-time">${rangeHtml}</span>` : ''}<span class="hf-title">${name} · ${myDayEsc(meta)}</span><span class="hf-dots" aria-hidden="true">${dots}</span>${its.some(x => x.note) ? `<span class="hf-note-mark" aria-hidden="true">${HF_PENCIL}</span>` : ''}</li>`;
    }
    const isNow = !demo && pick && its.includes(pick.item) && (pick.label === 'now' || pick.label === 'next');
    const tag = demo ? `<span class="hf-tag">${myDayEsc(t('hf_block_demo'))}</span>` : isNow ? `<span class="hf-tag">${myDayEsc(t(pick.label === 'now' ? 'myday_now' : 'myday_next'))}</span>` : '';
    const ringPct = total ? (done + skip) / total : 0;
    const ring = `<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><circle cx="16" cy="16" r="13" class="hf-ring-bg"/><circle cx="16" cy="16" r="13" class="hf-ring-fg" stroke-dasharray="${(ringPct * 81.7).toFixed(1)} 82" transform="rotate(-90 16 16)"/></svg>`;
    const inner = x => {
        const i = items.indexOf(x);
        const di = demo ? '' : ` data-i="${i}"`;
        const icon = x.done ? HF_CHECK : x.skipped ? HF_DASH : '';
        const label = x.done ? t('home_focus_undo_aria').replace('{item}', x.title) : x.skipped ? t('hf_unskip_aria').replace('{item}', x.title) : `${t('home_focus_done_aria')}: ${x.title}`;
        const mini = x.checkable ? `<button type="button" class="hf-mini${x.done ? ' on' : x.skipped ? ' skip' : ''}" data-hf="mini"${di} aria-label="${myDayEsc(label)}">${icon}</button>` : '<span class="hf-dot" aria-hidden="true"></span>';
        const noteBtn = x.checkable && x.routineItem ? `<button type="button" class="hf-note-btn${x.note || x.skipped ? ' has' : ''}" data-hf="note"${di} aria-label="${myDayEsc(t('routine_note_title'))}: ${myDayEsc(x.title)}">${HF_PENCIL}</button>` : '';
        const noteLine = x.skipped || x.note ? `<li class="hf-in-note">${x.skipped ? `<span class="hf-skip-tag">${myDayEsc(t('routine_skip_today'))}</span>` : ''}${x.note ? `<span>${myDayEsc(x.note)}</span>` : ''}</li>` : '';
        // 📍 פריט בבלוק עם מקום - גם כאן הסיכה של Waze / מפות
        const navB = !demo && x.place && typeof calxHasNav === 'function' && calxHasNav(x.place)
            ? `<button type="button" class="hf-nav-btn" data-hf="nav"${di} title="${myDayEsc(String(x.place).trim())}" aria-label="${myDayEsc(calxNavAria(x.place))}">${CALX_PIN_SVG}</button>` : '';
        return `<li class="hf-in${x.done ? ' is-done' : ''}${x.skipped ? ' is-skip' : ''}">${mini}<span class="hf-time">${myDayFormatMinutes(x.minutes)}</span><span class="hf-title">${myDayEsc(x.title)}</span>${navB}${noteBtn}</li>${noteLine}`;
    };
    return `<li class="hf-block${isNow ? ' is-now' : ''}${open ? ' is-open' : ''}${demo ? ' is-demo' : ''}"${demo ? ' inert' : ''}>
        <div class="hf-block-head">
            ${checkable ? `<button type="button" class="hf-ring${rest.length ? '' : ' is-full'}" data-hf="all"${at} ${rest.length ? '' : 'disabled '}aria-label="${myDayEsc(t('hf_block_mark_rest'))}: ${name}">${ring}</button>` : '<span class="hf-dot" aria-hidden="true"></span>'}
            <button type="button" class="hf-block-main" data-hf="toggle"${at} aria-expanded="${open}"><span class="hf-block-name">${name}</span><span class="hf-block-meta">${[rangeHtml].concat(meta.split(' · ').map(myDayEsc)).filter(Boolean).map(p => `<span class="hf-nw">${p}</span>`).join(' · ')}</span></button>
            ${tag}
            <button type="button" class="hf-block-chev" data-hf="toggle"${at} aria-expanded="${open}" aria-label="${myDayEsc(t(open ? 'hf_block_close_aria' : 'hf_block_open_aria').replace('{name}', b.name))}">${HF_CHEV}</button>
        </div>
        ${open ? `<ul class="hf-block-in">${its.map(inner).join('')}</ul>${checkable && rest.length ? `<button type="button" class="hf-block-all" data-hf="all"${at}>${myDayEsc(t('hf_block_mark_rest'))}</button>` : ''}` : `<p class="hf-block-items">${its.map(x => myDayEsc(x.title)).join(' · ')}</p>`}
    </li>`;
}
// הבלוק לדוגמה של הסיור: חמשת הדברים הראשונים של "יום עבודה + ספורט" בשפה של האפליקציה
function homeFocusDemoBlock() {
    const lines = typeof parseRoutineTemplateItems === 'function' ? parseRoutineTemplateItems(t('routine_tpl_work_sport_items')).slice(0, 5) : [];
    if (lines.length < 2) return null;
    const its = lines.map((l, k) => {
        const [h, m] = l.time.split(':').map(Number);
        return { kind: 'routine', checkable: true, minutes: h * 60 + m, title: l.title, done: k < 2, skipped: k === 2, note: k === 2 ? t('routine_note_later') : '' };
    });
    return { key: 'demo', name: t('routine_block_morning'), items: its };
}
// 🔗 הצעה בפוקוס: 3 דברים ומעלה ברצף מאותו טאב (עד 20 דקות בין אחד לשני) שעוד לא בבלוק - "לחבר לבלוק אחד?".
// פעם אחת לכל רצף: "לא" לא שואל שוב על אותם דברים. אף פעם לא מחבר לבד
function homeFocusSuggestKey() { return `weekwise_block_no_${currentUserId}`; }
function homeFocusSuggestRun(items) {
    let no = [];
    try { no = JSON.parse(localStorage.getItem(homeFocusSuggestKey()) || '[]'); } catch {}
    const byTab = new Map();
    items.filter(it => it.kind === 'routine' && it.routineItem && !it.blockName && it.minutes !== null)
        .forEach(it => { if (!byTab.has(it.tabId)) byTab.set(it.tabId, []); byTab.get(it.tabId).push(it); });
    for (const list of byTab.values()) {
        list.sort((a, b) => a.minutes - b.minutes);
        let run = [];
        for (let k = 0; k <= list.length; k++) {
            const cur = list[k];
            if (cur && run.length && cur.minutes - run[run.length - 1].minutes <= 20) { run.push(cur); continue; }
            if (run.length >= 3) {
                const id = run.map(x => x.routineItem.id).sort().join(',');
                if (!no.includes(id)) return { items: run, id };
            }
            run = cur ? [cur] : [];
        }
    }
    return null;
}
function renderHomeFocus() {
    const body = document.getElementById('home-focus-body');
    if (!body) return;
    homeFocusDeck = [];
    const goalsHtml = homeFocusGoalsHtml();
    const withGoals = inner => homeFocusGoalsPos() === 'top' ? goalsHtml + inner : inner + goalsHtml;
    // השגרה בפנים, מצומצמת (לפי בקשה מפורשת, 2026-11-17: "לשים גם את השגרה ביותר צמצום")
    // "בלי שעה" בהתחלה או בסוף - לפי הבחירה ב-⚙️ של "השגרה שלי"
    const noTimeAt = typeof routineNoTimeLast === 'function' && !routineNoTimeLast() ? -1 : 1e4;
    // 🖍️ גם שורות המרקר של "מה מפריע לי" (optional) - בלי ✓ ובלי "עכשיו"
    const items = myDayItems.filter(it => it.checkable || it.kind === 'routine' || it.optional)
        .slice().sort((x, y) => (x.minutes === null ? noTimeAt : x.minutes) - (y.minutes === null ? noTimeAt : y.minutes));
    const demoBlock = homeFocusDemoOn() && !homeFocusBlocks(items).list.length ? homeFocusDemoBlock() : null;
    const demoHtml = demoBlock ? homeFocusBlockHtml(demoBlock, [], null, true) : '';
    if (!items.length) {
        // אין כלום היום: מנוחה - כוכבים שמנצנצים בשקט (בחירה 2026-11-08, אפשרות 8), והמטרות למעלה
        const stars = HOME_FOCUS_STARS.map(([x, y, r, d, gold]) => {
            const sz = r * 2.6;
            return `<path d="M${x} ${y - sz}Q${x} ${y} ${x + sz} ${y}Q${x} ${y} ${x} ${y + sz}Q${x} ${y} ${x - sz} ${y}Q${x} ${y} ${x} ${y - sz}Z" class="hf-star${gold ? ' is-gold' : ''}" style="animation-delay:${d}s"/>`;
        }).join('');
        body.innerHTML = withGoals(demoHtml ? `<section class="hf-today"><ul class="hf-list">${demoHtml}</ul></section>`
            : `<div class="home-focus-rest" role="img" aria-label="${myDayEsc(t('home_focus_empty'))}"><svg viewBox="0 0 240 190" aria-hidden="true">${stars}</svg></div>`);
        return;
    }
    const pick = myDayPickNow(myDayItems);
    const { list: blocks, byItem } = homeFocusBlocks(items);
    const sugg = demoBlock || homeFocusDemoOn() ? null : homeFocusSuggestRun(items);
    const noteBtn = (it, i) => (it.kind === 'routine' && it.routineItem && it.checkable
        ? `<button type="button" class="hf-note-btn${it.note || it.skipped ? ' has' : ''}" data-hf="note" data-i="${i}" aria-label="${myDayEsc(t('routine_note_title'))}: ${myDayEsc(it.title)}">${HF_PENCIL}</button>` : '');
    // 📍 אירוע / פגישה עם מקום - Waze / מפות גם בפוקוס (בקשתה 2026-12-17: "וגם בפוקוס כי עכשיו אין")
    const navBtn = (it, i) => (it.place && typeof calxHasNav === 'function' && calxHasNav(it.place)
        ? `<button type="button" class="hf-nav-btn" data-hf="nav" data-i="${i}" title="${myDayEsc(String(it.place).trim())}" aria-label="${myDayEsc(calxNavAria(it.place))}">${CALX_PIN_SVG}</button>` : '');
    const rowHtml = (it, i) => {
        const time = myDayFormatMinutes(it.minutes);
        const noteSmall = it.note ? `<span class="hf-row-note">${myDayEsc(it.note)}</span>` : '';
        if (it.optional) {
            return `<li class="hf-row is-optional${it.done ? ' is-marked' : ''}"><span class="hf-dot${it.done ? ' is-on' : ''}" aria-hidden="true"></span>${time ? `<span class="hf-time">${time}</span>` : ''}<button type="button" class="hf-mark" data-hf="mark" data-i="${i}" aria-pressed="${it.done ? 'true' : 'false'}"><span class="hf-mark-text"><span class="mark-ink">${myDayEsc(it.title)}</span></span></button></li>`;
        }
        if (it.skipped) {
            return `<li class="hf-row is-done is-routine is-skip"><button type="button" class="hf-undo is-skip" data-hf="mini" data-i="${i}" aria-label="${myDayEsc(t('hf_unskip_aria').replace('{item}', it.title))}">${HF_DASH}</button>${time ? `<span class="hf-time">${time}</span>` : ''}<span class="hf-title">${myDayEsc(it.title)}</span><span class="hf-skip-tag">${myDayEsc(t('routine_skip_today'))}</span>${noteSmall}${noteBtn(it, i)}</li>`;
        }
        if (it.done) {
            return `<li class="hf-row is-done${it.kind === 'routine' ? ' is-routine' : ''}"><button type="button" class="hf-undo" data-i="${i}" aria-label="${myDayEsc(t('home_focus_undo_aria').replace('{item}', it.title))}">${HF_CHECK}</button>${time ? `<span class="hf-time">${time}</span>` : ''}<span class="hf-title">${myDayEsc(it.title)}</span>${noteSmall}${navBtn(it, i)}${noteBtn(it, i)}</li>`;
        }
        if (!it.checkable) return `<li class="hf-row is-routine is-plain"><span class="hf-dot" aria-hidden="true"></span>${time ? `<span class="hf-time">${time}</span>` : ''}<span class="hf-title">${myDayEsc(it.title)}</span>${navBtn(it, i)}</li>`;
        const isNow = pick && pick.item === it && (pick.label === 'now' || pick.label === 'next');
        // שורה עם סיכה: "עכשיו / הבא" עובר לשורה קטנה מתחת לשם, כדי שלשם יישאר מקום (גם בשפות עם מילים ארוכות)
        const nav = navBtn(it, i);
        const tag = isNow ? `<span class="hf-tag${nav ? ' is-in' : ''}">${myDayEsc(t(pick.label === 'now' ? 'myday_now' : 'myday_next'))}</span>` : '';
        return `<li class="hf-row${it.kind === 'routine' ? ' is-routine' : ''}${isNow ? ' is-now' : ''}"><button type="button" class="hf-check" data-i="${i}" aria-label="${myDayEsc(t('home_focus_done_aria'))}: ${myDayEsc(it.title)}"></button>${time ? `<span class="hf-time">${time}</span>` : ''}<span class="hf-title">${myDayEsc(it.title)}${it.note ? `<small class="hf-row-note">${myDayEsc(it.note)}</small>` : ''}${nav ? tag : ''}</span>${nav ? '' : tag}${nav}${noteBtn(it, i)}</li>`;
    };
    const shown = new Set();
    let rows = demoHtml;
    items.forEach((it, i) => {
        if (sugg && sugg.items[0] === it) {
            const range = myDayEsc(t('hf_block_suggest')).replace('{range}', `<bdi dir="ltr">${homeFocusRange(sugg.items)}</bdi>`);
            rows += `<li class="hf-suggest"><p>${HF_LINK}<span>${range}</span></p><div class="hf-suggest-acts"><button type="button" class="btn-primary" data-hf="sug-yes">${myDayEsc(t('routine_block_join'))}</button><button type="button" class="btn-secondary" data-hf="sug-no">${myDayEsc(t('hf_block_suggest_no'))}</button></div></li>`;
        }
        const b = byItem.get(it);
        if (b) { if (!shown.has(b.key)) { shown.add(b.key); rows += homeFocusBlockHtml(b, items, pick, false); } return; }
        rows += rowHtml(it, i);
    });
    // 🎆 הכל סומן בפוקוס - אותה שורה של "היום שלי" (עם הלב) בראש הרשימה, וזיקוקים ברגע שהאחרון מסומן (בקשתה 2026-12-25:
    // "הפוקוס פה אם אני מסיימת את כל המשימות גם שיהיה את הזיקוקים ומה שרשום"). "לא היום" נחשב כמו סומן; יום של ארוחות בלבד -
    // השורה השקטה, בלי זיקוקים (כמו ב"היום שלי")
    const checks = items.filter(x => x.checkable && !x.optional);
    const allDone = !demoBlock && !homeFocusDemoOn() && checks.length > 0 && checks.every(x => x.done || x.skipped) && checks.some(x => x.done);
    const mealsOnly = allDone && checks.every(x => x.kind === 'newme');
    const doneLine = allDone ? `<p class="hf-all-done" role="status">${withDrawnHeart(myDayEsc(t(mealsOnly ? 'myday_meals_all_done' : 'today_tasks_all_done_message')))}</p>` : '';
    // בלי "נעשו · נשארו" ובלי אחוזים למעלה (לפי בקשה מפורשת, 2026-12-05) - רק הרשימה עצמה
    body.innerHTML = withGoals(`
        <section class="hf-today">
            ${doneLine}<ul class="hf-list">${rows}</ul>
        </section>`);
    if (allDone && !mealsOnly && homeFocusDonePrev === false && typeof triggerAllDoneSparkles === 'function') {
        const line = body.querySelector('.hf-all-done');
        requestAnimationFrame(() => triggerAllDoneSparkles(line));
    }
    homeFocusDonePrev = allDone;
    body.querySelectorAll('.hf-check[data-i]').forEach(btn => { btn.onclick = () => { btn.disabled = true; btn.classList.add('is-ticking'); items[Number(btn.dataset.i)].toggle(true); }; });
    body.querySelectorAll('.hf-undo[data-i]:not([data-hf])').forEach(btn => { btn.onclick = () => { btn.disabled = true; items[Number(btn.dataset.i)].toggle(false); }; });
    // הבלוקים, ההערות וההצעה - לחיצה אחת שמטפלת בכולם (data-hf)
    body.onclick = async e => {
        const el = e.target.closest('[data-hf]');
        if (!el || !body.contains(el) || el.disabled) return;
        const act = el.dataset.hf;
        const b = el.dataset.b !== undefined ? blocks[Number(el.dataset.b)] : null;
        const it = el.dataset.i !== undefined ? items[Number(el.dataset.i)] : null;
        if (act === 'toggle' && b) {
            if (homeFocusOpenBlocks.has(b.key)) homeFocusOpenBlocks.delete(b.key); else homeFocusOpenBlocks.add(b.key);
            renderHomeFocus();
            const again = body.querySelector(`.hf-block-main[data-b="${b.idx}"], .hf-undo[data-b="${b.idx}"]`);
            if (again) again.focus({ preventScroll: true });
        } else if (act === 'all' && b) {
            const rest = b.items.filter(x => x.checkable && !x.done && !x.skipped);
            if (!rest.length) return;
            el.disabled = true;
            el.classList.add('is-ticking');
            homeFocusOpenBlocks.delete(b.key);
            for (const x of rest.filter(x => !x.routineItem)) await x.toggle(true);
            await myDayToggleRoutineMany(rest.filter(x => x.routineItem).map(x => x.routineItem));
        } else if (act === 'mini' && it) {
            el.disabled = true;
            if (it.done) it.toggle(false);
            else if (it.skipped) { await routineClearSkip(it.routineItem.id, getLocalDateString()); loadTodayTasks(); }
            else { el.classList.add('on'); it.toggle(true); }
        } else if (act === 'mark' && it) {
            el.disabled = true;
            it.toggle(!it.done);
        } else if (act === 'nav' && it) {
            calxOpenNav(it.place);
        } else if (act === 'note' && it) {
            openRoutineDayNote({ itemId: it.routineItem.id, title: it.title, done: it.done, uncheck: () => it.toggle(false) });
        } else if (act === 'sug-yes' && sugg) {
            openRoutineBlockSheet({ suggested: routineBlockSuggestName(sugg.items[0].minutes), onSave: name => setRoutineItemsBlock(sugg.items.map(x => x.routineItem.id), name) });
        } else if (act === 'sug-no' && sugg) {
            let no = [];
            try { no = JSON.parse(localStorage.getItem(homeFocusSuggestKey()) || '[]'); } catch {}
            no.push(sugg.id);
            try { localStorage.setItem(homeFocusSuggestKey(), JSON.stringify(no.slice(-50))); } catch {}
            renderHomeFocus();
        }
    };
    const nowRow = body.querySelector('.hf-row.is-now, .hf-block.is-now');
    if (nowRow) requestAnimationFrame(() => { try { nowRow.scrollIntoView({ block: 'nearest' }); } catch {} });
}
function homeFocusStep(dir) {
    const n = homeFocusDeck.length;
    if (n < 2) return;
    const at = Math.max(0, homeFocusDeck.findIndex(it => homeFocusKey(it) === homeFocusPeekKey));
    const to = (at + dir + n) % n;
    homeFocusPeekKey = to === 0 ? '' : homeFocusKey(homeFocusDeck[to]);
    renderHomeFocus();
}
// במחשב: החץ לכיוון שממנו הכרטיסים מציצים מביא את הבא (שמאלה בעברית, ימינה באנגלית), והחץ השני חוזר
document.addEventListener('keydown', e => {
    if (!isHomeFocusOn() || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    if (e.target && e.target.closest && e.target.closest('input, textarea, select, [contenteditable="true"], .modal.open')) return;
    const rtl = document.documentElement.dir === 'rtl';
    homeFocusStep((e.key === 'ArrowLeft') === rtl ? 1 : -1);
});

// --- 🔍 חיפוש בכל האפליקציה: פתקים, רשימת קניות, יומן, מתכונים, מחברות, יעדים, טבלאות וספרים ---
let homeSearchTimer = 0;
let homeSearchSeq = 0;
function openHomeSearch() {
    const layer = document.getElementById('home-search-layer');
    if (!layer) return;
    layer.classList.remove('hidden');
    const input = document.getElementById('home-search-input');
    if (input) { input.value = ''; setTimeout(() => input.focus(), 30); }
    renderHomeSearchResults(null, '');
}
function closeHomeSearch() {
    const layer = document.getElementById('home-search-layer');
    if (layer) layer.classList.add('hidden');
}
function onHomeSearchInput(value) {
    clearTimeout(homeSearchTimer);
    homeSearchTimer = setTimeout(() => runHomeSearch(value), 250);
}
// ilike בטוח: בלי % ו-_ שהמשתמש/ת הקלידו (שלא יהפכו לתווים כלליים)
function homeSearchPattern(q) { return `%${q.replace(/[%_\\]/g, ' ')}%`; }
async function runHomeSearch(raw) {
    const q = String(raw || '').trim();
    const seq = ++homeSearchSeq;
    if (q.length < 2 || !supabaseClient || !currentUserId) { renderHomeSearchResults(null, q); return; }
    const pat = homeSearchPattern(q);
    const safe = p => p.then(r => r.data || []).catch(() => []);
    const uid = currentUserId;
    const [notes, events, recipes, notebooks, pages, goals, tables, books] = await Promise.all([
        safe(supabaseClient.from('my_center_tasks').select('id, content, task_type, work').eq('user_id', uid).eq('is_deleted', false).ilike('content', pat).limit(8)),
        safe(supabaseClient.from('calendar_events').select('id, event_title, event_date, source').eq('user_id', uid).ilike('event_title', pat).order('event_date', { ascending: false }).limit(8)),
        safe(supabaseClient.from('recipes').select('id, title').eq('user_id', uid).ilike('title', pat).limit(6)),
        safe(supabaseClient.from('project_notebooks').select('id, title').eq('user_id', uid).ilike('title', pat).limit(6)),
        safe(supabaseClient.from('notebook_pages').select('id, notebook_id, title, text_content').eq('user_id', uid).ilike('text_content', pat).limit(6)),
        safe(supabaseClient.from('vision_goals').select('id, title').eq('user_id', uid).ilike('title', pat).limit(6)),
        safe(supabaseClient.from('custom_tables').select('id, name').eq('user_id', uid).ilike('name', pat).limit(6)),
        safe(supabaseClient.from('books').select('id, title').eq('user_id', uid).ilike('title', pat).limit(6)),
    ]);
    if (seq !== homeSearchSeq) return;
    const hiddenSources = new Set(['today_celebrated', 'daily_focus_dismissed', 'daily_focus']);
    const groups = [
        { key: 'notes', items: notes.filter(n => n.task_type === 'weekly' || n.task_type === 'important').map(n => ({ text: n.content, open: () => navigateFromMenu('my-center-section', 'notes') })) },
        { key: 'shopping', items: notes.filter(n => n.task_type === 'general').map(n => ({ text: n.content, open: () => navigateFromMenu('my-center-section', 'shopping') })) },
        // 💼 משימות לעבודה, 🔗 קישורים ו-📋 הרשימות שלי (2026-12-12) - כל אחד בקבוצה משלו, עם השם שלו
        { key: 'work', label: t('work_title'), items: notes.filter(n => n.task_type === 'work').map(n => ({ text: n.content, open: () => navigateFromMenu('my-center-section', 'work') })) },
        { key: 'links', label: t('links_title'), items: notes.filter(n => n.task_type === 'link').map(n => ({ text: n.content, open: () => navigateFromMenu('my-center-section', 'links') })) },
        // 💗 אהבתי, שמרתי - לפי השם וגם לפי המילים שבתמונה (keep.js)
        { key: 'keep', label: t('keep_title'), items: typeof keepHomeSearch === 'function' ? keepHomeSearch(q) : [] },
        // 🃏 הקלפים של "הקלף של היום" (vision-cards.js)
        { key: 'cards', label: t('vc_title'), items: typeof openVisionCards === 'function' ? notes.filter(n => n.task_type === 'card').map(n => ({ text: n.content, open: () => openVisionCards('deck', n.id) })) : [] },
        ...(typeof mylLists === 'function' ? mylLists() : []).map(l => ({ key: 'myl', label: l.name, items: notes.filter(n => n.task_type === 'custom' && n.work && n.work.list === l.id).map(n => ({ text: n.content, open: () => mylOpenList(l.id) })) })),
        { key: 'calendar', items: events.filter(e => !hiddenSources.has(e.source)).map(e => ({ text: e.event_title, sub: formatEventDateBadge(e.event_date), open: () => { switchToTab('schedule-section'); selectCalendarDay(e.event_date); } })) },
        { key: 'recipes', items: recipes.map(r => ({ text: r.title, open: () => navigateFromMenu('nutrition-section', 'recipes') })) },
        { key: 'notebooks', items: notebooks.map(n => ({ text: n.title, open: () => homeSearchOpenNotebook(n.id) })).concat(pages.map(p => ({ text: homeSearchSnippet(p.text_content, q) || p.title, open: () => homeSearchOpenNotebook(p.notebook_id) }))) },
        { key: 'goals', items: goals.map(g => ({ text: g.title, open: () => openGoalsVisionDrawer(g.id) })) },
        { key: 'tables', items: tables.map(tb => ({ text: tb.name, open: () => { openNotebooksSection(); openTableView(tb.id); } })) },
        { key: 'books', items: books.map(b => ({ text: b.title, open: () => openBooksSection() })) },
    ].filter(g => g.items.length);
    renderHomeSearchResults(groups, q);
}
function homeSearchSnippet(text, q) {
    const s = String(text || '').replace(/\s+/g, ' ').trim();
    const i = s.toLowerCase().indexOf(q.toLowerCase());
    if (i < 0) return s.slice(0, 60);
    const start = Math.max(0, i - 20);
    return (start ? '…' : '') + s.slice(start, i + q.length + 30) + (i + q.length + 30 < s.length ? '…' : '');
}
function homeSearchOpenNotebook(id) {
    openNotebooksSection();
    if (typeof allNotebooksCache !== 'undefined' && allNotebooksCache.some(n => n.id === id)) openNotebookView(id);
}
function renderHomeSearchResults(groups, q) {
    const box = document.getElementById('home-search-results');
    if (!box) return;
    box.innerHTML = '';
    if (groups === null) {
        box.innerHTML = `<p class="home-search-hint">${myDayEsc(t('home_search_hint'))}</p>`;
        return;
    }
    if (!groups.length) {
        box.innerHTML = `<p class="home-search-hint">${myDayEsc(t('home_search_empty').replace('{q}', q))}</p>`;
        return;
    }
    groups.forEach(g => {
        const head = document.createElement('span');
        head.className = 'home-search-group';
        head.textContent = g.label || t('home_search_g_' + g.key);
        box.appendChild(head);
        g.items.forEach(it => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'home-search-item';
            btn.innerHTML = `<span class="home-search-item-text">${myDayEsc(it.text)}</span>${it.sub ? `<span class="home-search-item-sub">${myDayEsc(it.sub)}</span>` : ''}`;
            btn.onclick = () => { closeHomeSearch(); it.open(); };
            box.appendChild(btn);
        });
    });
}

// --- הכתבה: שפות הדיבור ---
const HOME_SPEECH_LANGS = { he: 'he-IL', en: 'en-US', es: 'es-ES', fr: 'fr-FR', ar: 'ar-SA', ru: 'ru-RU', de: 'de-DE', pt: 'pt-BR', ja: 'ja-JP', zh: 'zh-CN', hi: 'hi-IN', ko: 'ko-KR', tr: 'tr-TR', id: 'id-ID', it: 'it-IT', vi: 'vi-VN', pl: 'pl-PL', th: 'th-TH', ur: 'ur-PK', bn: 'bn-BD', sw: 'sw-KE', uk: 'uk-UA', el: 'el-GR', nl: 'nl-NL', ca: 'ca-ES', ro: 'ro-RO', yo: 'yo-NG', sv: 'sv-SE', nb: 'nb-NO', da: 'da-DK', cs: 'cs-CZ', hu: 'hu-HU', fi: 'fi-FI' };
function homeSpeechSupported() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
// הודעה לכל סוג תקלה של ההכתבה (Web Speech API)
const DICTATION_ERROR_KEYS = {
    'not-allowed': 'dictation_mic_denied',
    'service-not-allowed': 'dictation_service_off',
    'audio-capture': 'dictation_no_mic',
    'network': 'dictation_network',
    'no-speech': 'dictation_no_speech',
    'language-not-supported': 'dictation_lang',
};
// --- הכתבה: מדברים והמילים נכתבות תוך כדי (Chrome / אנדרואיד / ספארי באייפון) ---
// לפי בקשה מפורשת ("שיהיה ממש אפשר לדבר וזה יכתוב במילים"): כפתור מיקרופון בשורת הכתיבה במסך הבית, בפתק המהיר
// בעמוד כתיבה במחברת ובפתק השבועי. לחיצה מתחילה, לחיצה נוספת עוצרת; הטקסט נכנס במקום הסמן,
// בשפת האפליקציה. באנדרואיד - משפט אחד בכל לחיצה (ההקשבה הרציפה שם משכפלת מילים)
let dictationSession = null;
function initDictationButtons() {
    document.querySelectorAll('.dictate-btn').forEach(b => b.classList.toggle('hidden', !homeSpeechSupported()));
}
// עוצרים הקשבה פתוחה (סגירת חלון, מעבר עמוד במחברת) - שלא תמשיך לכתוב לשדה שכבר לא מול העיניים
function stopDictation() {
    const s = dictationSession;
    if (!s) return;
    s.user = true;
    try { s.rec.abort(); } catch {}
    s.finish();
}
function toggleDictation(targetId, btn) {
    if (dictationSession && dictationSession.input.id === targetId) {
        dictationSession.user = true;
        try { dictationSession.rec.stop(); } catch { dictationSession.finish(); }
        return;
    }
    startDictation(document.getElementById(targetId), btn);
}
// 🎙️ הקלטה ארוכה (בקשתה 2026-12-20: "דיברתי ואני ברכב ובאמצע הקלטה זה פשוט עצר... שזה יעשה עד 10 דקות שזה לא יכול
// להיסגר"): הדפדפן עוצר את ההקשבה אחרי שקט קצר (ובאייפון גם אחרי כדקה) - אז מתחילים מיד עוד קטע, עם אותו כפתור דולק,
// עד שלוחצים לעצור, עד 10 דקות, או אחרי 90 שניות בלי מילה. בזמן ההקלטה המסך לא נכבה (Wake Lock, כשהדפדפן מאפשר)
const DICTATION_MAX_MS = 10 * 60 * 1000;
const DICTATION_IDLE_MS = 90 * 1000;
function startDictation(input, btn) {
    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Rec || !input) { showAppToast(t('quick_note_voice_failed'), 'error'); return; }
    stopDictation();
    const max = () => (input.maxLength > 0 ? input.maxLength : Infinity);
    let heard = false;
    let flush = () => {};   // מה שכבר מופיע בשדה ועוד לא "סופי" - נשאר גם כשעוצרים באמצע (למשל לוחצים "שלח")
    const placeholder = input.placeholder;
    input.placeholder = t('quick_note_listening');
    input.classList.add('is-listening');
    if (btn) { btn.classList.add('listening'); btn.setAttribute('aria-pressed', 'true'); }
    const began = Date.now();
    const session = { rec: null, input, btn, user: false, hard: false, parts: 0, lastHeard: began, wake: null, finish: () => {} };
    session.finish = () => {
        if (dictationSession !== session) return;
        dictationSession = null;
        clearTimeout(session.next);
        try { if (session.wake) session.wake.release(); } catch {}
        session.wake = null;
        input.placeholder = placeholder;
        input.classList.remove('is-listening');
        if (btn) { btn.classList.remove('listening'); btn.setAttribute('aria-pressed', 'false'); }
        if (heard && input.isConnected) { flush(); input.dispatchEvent(new Event('change', { bubbles: true })); }
    };
    dictationSession = session;
    try { if (navigator.wakeLock && navigator.wakeLock.request) navigator.wakeLock.request('screen').then(l => { if (dictationSession === session) session.wake = l; else l.release(); }).catch(() => {}); } catch {}
    // קטע אחד של הקשבה: המילים נכנסות במקום הסמן (מחושב מחדש בכל קטע - אם בינתיים נערך משהו בשדה)
    const listen = () => {
        if (dictationSession !== session) return;
        if (!input.isConnected) { session.finish(); return; }
        const rec = new Rec();
        session.rec = rec;
        session.parts++;
        rec.lang = HOME_SPEECH_LANGS[currentLang] || currentLang;
        rec.interimResults = true;
        // באנדרואיד ההקשבה הרציפה משכפלת מילים - שם כל קטע הוא משפט אחד, והקטע הבא מתחיל לבד
        rec.continuous = !/Android/i.test(navigator.userAgent);
        rec.maxAlternatives = 1;
        const start = typeof input.selectionStart === 'number' ? input.selectionStart : input.value.length;
        const end = typeof input.selectionEnd === 'number' ? input.selectionEnd : start;
        const before = input.value.slice(0, start), after = input.value.slice(end);
        const sep = before && !/\s$/.test(before) ? ' ' : '';
        let finalText = '', lastInterim = '';
        const render = interim => {
            const spoken = [finalText, interim].map(s => s.trim()).filter(Boolean).join(' ');
            if (!spoken || !input.isConnected) return;
            heard = true;
            const head = (before + sep + spoken).slice(0, max());
            input.value = (head + (after && !/^\s/.test(after) ? ' ' : '') + after).slice(0, max());
            try { input.setSelectionRange(head.length, head.length); } catch {}
            input.dispatchEvent(new Event('input', { bubbles: true }));
        };
        flush = () => render(lastInterim);
        rec.onresult = e => {
            let interim = '';
            for (let i = e.resultIndex || 0; i < e.results.length; i++) {
                const r = e.results[i];
                if (r.isFinal) finalText = [finalText, r[0].transcript].map(s => s.trim()).filter(Boolean).join(' ');
                else interim += r[0].transcript;
            }
            lastInterim = interim;
            session.lastHeard = Date.now();
            render(interim);
        };
        rec.onerror = ev => {
            const code = ev && ev.error;
            // שקט / הפסקה קצרה - לא תקלה: הקטע הבא מתחיל לבד ב-onend
            if (code === 'no-speech' || code === 'aborted') return;
            session.hard = true;
            session.finish();
            // אחרי קטע ראשון שעבד - חסימה בהתחלה מחדש היא של הדפדפן ולא "המיקרופון חסום"; לא מבהילים
            if (session.parts > 1 && (code === 'not-allowed' || code === 'service-not-allowed')) return;
            // לכל תקלה אחרת - הודעה שאומרת בדיוק מה קרה ומה לעשות (לפי דיווח מפורש, 2026-10-13: "ההקלטה... לא עובד מהמחשב -
            // כי הוא כן עובד מהנייד"): במחשב זה בדרך כלל מיקרופון שאין / שחסום, או דפדפן שההכתבה בו לא עובדת
            showAppToast(t(DICTATION_ERROR_KEYS[code] || 'quick_note_voice_failed'), 'error');
        };
        rec.onend = () => {
            if (dictationSession !== session) return;
            if (lastInterim) { finalText = [finalText, lastInterim].map(s => s.trim()).filter(Boolean).join(' '); lastInterim = ''; render(''); }
            if (session.user || session.hard || !input.isConnected) { session.finish(); return; }
            const now = Date.now();
            if (now - began >= DICTATION_MAX_MS) { session.finish(); showAppToast(t('dictation_max')); return; }
            if (now - session.lastHeard >= DICTATION_IDLE_MS) {
                session.finish();
                if (!heard) showAppToast(t('dictation_no_speech'), 'error');
                return;
            }
            session.next = setTimeout(listen, 120);
        };
        try { rec.start(); } catch {
            session.finish();
            if (session.parts === 1) showAppToast(t('quick_note_voice_failed'), 'error');
        }
    };
    listen();
}

// --- ⭐ כוכב הפרימיום בבית – רק ביום אחד בשבוע (היום הראשון שבו נפתחת האפליקציה בכל שבוע) ---
function homePremiumBadgeDay() {
    const today = getLocalDateString();
    const week = currentWeekStart();
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem('weekwise_premium_badge_day') || 'null'); } catch {}
    if (!saved || saved.week !== week) {
        saved = { week, day: today };
        try { localStorage.setItem('weekwise_premium_badge_day', JSON.stringify(saved)); } catch {}
    }
    return saved.day === today;
}

// סגירת החלוניות הקטנות בלחיצה בחוץ
function initHomeV2() {
    initMyDaySwipes();
    initDictationButtons();
    document.addEventListener('click', e => {
        if (!e.target.closest('#home-note-line')) homeNoteHideSuggest();
        const tip = document.getElementById('myday-water-tip');
        if (tip && !tip.classList.contains('hidden') && !e.target.closest('.myday-water-info, #myday-water-tip')) toggleMyDayWaterInfo();
    });
    try { if (localStorage.getItem(HOME_FOCUS_KEY) === '1' || sessionStorage.getItem('weekwise_home_focus') === '1') toggleHomeFocus(true); } catch {}
}

// ===================== שלב 2: נגיעות אישיות =====================
// לפי הרעיונות שנבחרו במפורש: 3 רצף ימים, 12 ספירה לאחור,
// 5 "3 דברים טובים" בערב, 14 השבועות הקודמים של הפתק השבועי, 9 מזג אוויר בשמיים

const HOME_FLAME_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.2 1-3.6 2.2-4.8.2 1.6 1 2.6 2 3 0-2.6-.6-5.4.8-8.2z"/></svg>';
const HOME_HOURGLASS_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/></svg>';
const HOME_MOON_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>';

function homeDaysBetween(a, b) {
    return Math.round((Date.parse(`${b}T12:00:00`) - Date.parse(`${a}T12:00:00`)) / 86400000);
}


// --- ⏳ ספירה לאחור לאירוע הקרוב שסומן ⭐ ביומן (עד 100 יום קדימה) ---
let homeCountdown = null;
async function loadHomeCountdown() {
    if (!supabaseClient || !currentUserId) return;
    const today = getLocalDateString();
    const { data } = await supabaseClient.from('calendar_events').select('id, event_title, event_date, is_completed').eq('user_id', currentUserId).eq('is_starred', true).gte('event_date', today).order('event_date', { ascending: true }).limit(10);
    const next = (data || []).find(ev => !ev.is_completed && (ev.event_title || '').trim());
    const days = next ? homeDaysBetween(today, next.event_date) : null;
    homeCountdown = next && days <= 100 ? { date: next.event_date, title: next.event_title.trim(), days } : null;
    renderHomeChips();
}
function homeCountdownText(cd) {
    if (cd.days <= 0) return t('home_countdown_today').replace('{title}', cd.title);
    if (cd.days === 1) return t('home_countdown_tomorrow').replace('{title}', cd.title);
    return t('home_countdown_days').replace('{n}', cd.days).replace('{title}', cd.title);
}
function openHomeCountdown() {
    if (!homeCountdown) return;
    switchToTab('schedule-section');
    selectCalendarDay(homeCountdown.date);
}

// --- 🌙 "3 דברים טובים מהיום" - בערב (18:00 עד 04:00; אחרי חצות זה עדיין היום שעבר) ---
const GOOD_THINGS_KEY = 'weekwise_good_things_enabled';
function isGoodThingsOn() { try { return localStorage.getItem(GOOD_THINGS_KEY) !== 'false'; } catch { return true; } }
function isHomeEvening() { const h = new Date().getHours(); return h >= 18 || h < 4; }
function goodThingsDay() {
    const d = new Date();
    if (d.getHours() < 4) d.setDate(d.getDate() - 1);
    return getLocalDateString(d);
}
let goodThingsToday = null;
let goodThingsLoadedFor = null;
async function loadGoodThingsToday() {
    if (!supabaseClient || !currentUserId) return;
    const day = goodThingsDay();
    const { data } = await supabaseClient.from('good_things').select('items').eq('user_id', currentUserId).eq('day', day).maybeSingle();
    goodThingsToday = data && Array.isArray(data.items) ? data.items : null;
    goodThingsLoadedFor = day;
    renderHomeChips();
}
function goodThingsSaved() { return !!(goodThingsToday && goodThingsToday.some(x => String(x || '').trim())); }
// רק בפרימיום, ושבוע אחרי שהפרימיום נפתח (לפי בקשה מפורשת, 2026-11-18: "3 דברים טובים מהיום התווסף רק אחרי שמוסיפים
// פרימיום! וגם זה אחרי שבוע שהפרימיום נפתח מציעים את זה ומראים שאפשר לסגור את זה דרך ההגדרות כמו סיור קטן").
// מתי נפתח: user_premium.upgraded_at, ואם אין - הפעם הראשונה שהמכשיר הזה ראה פרימיום
let goodThingsPremiumSince = null;
function goodThingsPremiumDays() {
    if (typeof isRealPremiumUser === 'undefined' || !isRealPremiumUser) return -1;
    let since = goodThingsPremiumSince;
    if (!since) {
        const key = `weekwise_premium_seen_${currentUserId}`;
        try { since = localStorage.getItem(key); if (!since) { since = new Date().toISOString(); localStorage.setItem(key, since); } } catch { return -1; }
    }
    return Math.floor((Date.now() - new Date(since).getTime()) / 86400000);
}
// 🔄 מי שחיבר/ה את זה לתוכנית ב"מה מפריע לי" (השוואה לאחרים, בקשתה 2026-12-07: "מתג שקשור ל3 דברים אבל הבן אדם מחליט באיזה
// שעה") - נפתח כבר עכשיו, מהשעה שנבחרה (calPrefs.gtAt) ועד 04:00. בלי חיבור - מ-18:00
function goodThingsLinkedAt() {
    const at = typeof calPrefs !== 'undefined' && calPrefs ? calPrefs.gtAt : null;
    return typeof at === 'string' && /^\d{2}:\d{2}$/.test(at) && typeof isPremiumUser !== 'undefined' && isPremiumUser ? at : null;
}
function goodThingsOpenNow() {
    const at = goodThingsLinkedAt();
    if (!at) return isHomeEvening();
    const d = new Date();
    const [h, m] = at.split(':').map(Number);
    return d.getHours() * 60 + d.getMinutes() >= h * 60 + m || d.getHours() < 4;
}
function goodThingsUnlocked() { return goodThingsPremiumDays() >= 7 || !!goodThingsLinkedAt(); }
// 🌙 פעם אחת, כשזה נפתח: סיור קטן - הצ'יפ, ואיפה מכבים אותו בהגדרות
function maybeIntroGoodThings() {
    const key = `weekwise_good_things_intro_${currentUserId}`;
    try { if (localStorage.getItem(key)) return; } catch { return; }
    if (typeof appTourActive !== 'undefined' && appTourActive) return;
    if (document.querySelector('.apple-modal.open') || !document.querySelector('.home-chip-good')) return;
    try { localStorage.setItem(key, '1'); } catch {}
    openAppTour(false, null, { steps: [
        { id: 'gt_new', ch: 'home', ctx: 'home', icon: '🌙', target: '.home-chip-good', titleKey: 'good_things_new_title', text: 'good_things_new_text' },
        { id: 'gt_off', ch: 'settings', ctx: 'settings_sub', sub: 'personalization', icon: '⚙️', target: '#good-things-toggle', titleKey: 'settings_good_things_label', text: 'good_things_off_text' },
    ] });
}
function goodThingsChipVisible() {
    if (!isGoodThingsOn() || !goodThingsOpenNow() || !goodThingsUnlocked()) return false;
    let skipped = null;
    try { skipped = localStorage.getItem(`weekwise_good_things_skip_${currentUserId}`); } catch {}
    return goodThingsSaved() || skipped !== goodThingsDay();
}
function openGoodThings() {
    const items = goodThingsToday || [];
    document.querySelectorAll('#good-things-inputs input').forEach((input, i) => { input.value = items[i] || ''; });
    const past = document.getElementById('good-things-past');
    if (past) past.open = false;
    openModal('modal-good-things');
}
async function saveGoodThings() {
    if (!supabaseClient || !currentUserId) return;
    const items = [...document.querySelectorAll('#good-things-inputs input')].map(input => input.value.trim()).filter(Boolean);
    const day = goodThingsDay();
    const prev = goodThingsToday, hadSaved = goodThingsSaved();
    // the window closes at once and the chip shows the result; the server catches up behind (her report 2026-11-15:
    // "נתקע ל-2 שניות על המסך אחרי שכבר... סגרתי" - it used to wait for the save before closing). On an error it goes back
    goodThingsToday = items.length ? items : null;
    goodThingsLoadedFor = day;
    closeModal('modal-good-things');
    if (items.length) showAppToast(t('good_things_saved_toast'));
    renderHomeChips();
    // 🔄 תוכנית של "מה מפריע לי" שמחוברת לזה - ✓ של היום
    if (items.length && typeof chgGratitudeSaved === 'function') chgGratitudeSaved();
    let error = null;
    try {
        if (items.length) {
            ({ error } = await supabaseClient.from('good_things').upsert({ user_id: currentUserId, day, items, updated_at: new Date().toISOString() }, { onConflict: 'user_id,day' }));
        } else if (hadSaved) {
            ({ error } = await supabaseClient.from('good_things').delete().eq('user_id', currentUserId).eq('day', day));
        }
    } catch (e) { error = e; }
    if (error) {
        goodThingsToday = prev;
        renderHomeChips();
        showAppToast(t('error_adding_item') + (error.message || ''), 'error');
    }
}
function skipGoodThingsTonight() {
    try { localStorage.setItem(`weekwise_good_things_skip_${currentUserId}`, goodThingsDay()); } catch {}
    closeModal('modal-good-things');
    renderHomeChips();
}
async function renderGoodThingsPast() {
    const box = document.getElementById('good-things-past-list');
    if (!box || !supabaseClient || !currentUserId) return;
    const { data } = await supabaseClient.from('good_things').select('day, items').eq('user_id', currentUserId).lt('day', goodThingsDay()).order('day', { ascending: false }).limit(14);
    const rows = (data || []).filter(r => Array.isArray(r.items) && r.items.some(Boolean));
    if (!rows.length) { box.innerHTML = `<p class="good-things-past-empty">${myDayEsc(t('good_things_past_empty'))}</p>`; return; }
    box.innerHTML = rows.map(r => {
        const [y, m, d] = r.day.split('-').map(Number);
        const label = new Date(y, m - 1, d).toLocaleDateString(currentLang, { weekday: 'short', day: 'numeric', month: 'short' });
        return `<div class="good-things-past-day"><span class="good-things-past-date">${myDayEsc(label)}</span><ul>${r.items.filter(Boolean).map(x => `<li>${myDayEsc(x)}</li>`).join('')}</ul></div>`;
    }).join('');
}
function applyGoodThingsSetting() {
    const toggle = document.getElementById('good-things-toggle');
    if (toggle) toggle.checked = isGoodThingsOn();
    renderHomeChips();
}
async function loadGoodThingsSetting() {
    if (!supabaseClient || !currentUserId) return;
    const { data } = await supabaseClient.from('user_premium').select('good_things_enabled, upgraded_at').eq('user_id', currentUserId).maybeSingle();
    goodThingsPremiumSince = data && data.upgraded_at ? data.upgraded_at : null;
    if (data && data.good_things_enabled !== null && data.good_things_enabled !== undefined) {
        try { localStorage.setItem(GOOD_THINGS_KEY, String(data.good_things_enabled)); } catch {}
    }
    applyGoodThingsSetting();
}
async function toggleGoodThingsSetting() {
    const enabled = document.getElementById('good-things-toggle').checked;
    try { localStorage.setItem(GOOD_THINGS_KEY, String(enabled)); } catch {}
    applyGoodThingsSetting();
    if (supabaseClient && currentUserId) {
        await supabaseClient.from('user_premium').upsert({ user_id: currentUserId, username: currentUsername, good_things_enabled: enabled }, { onConflict: 'user_id' });
    }
}

// 🧑‍🍳 קיצור דרך למתכונים - רק למי שמדליק/ה אותו בהגדרות (כבוי כברירת מחדל, נשמר במכשיר)
const HOME_RECIPES_KEY = 'weekwise_home_recipes';
function isHomeRecipesShortcutOn() { try { return localStorage.getItem(HOME_RECIPES_KEY) === 'true'; } catch { return false; } }
function toggleHomeRecipesShortcut() {
    const toggle = document.getElementById('home-recipes-toggle');
    const on = toggle ? toggle.checked : !isHomeRecipesShortcutOn();
    try { localStorage.setItem(HOME_RECIPES_KEY, String(on)); } catch {}
    renderHomeChips();
}

// --- הצ'יפים הקטנים מתחת לברכה: רצף, ספירה לאחור, ובערב "3 דברים טובים" ---
function renderHomeChips() {
    const box = document.getElementById('home-chips');
    if (!box) return;
    const chips = [];
    // 🌡️ המעלות עכשיו (בקשתה 2026-12-05): בצד ימין או שמאל (calPrefs.wxSide), או בכלל לא (calPrefs.wxTemp).
    // מ-2026-12-26 התאריך בראש "השגרה שלי", והמעלות לבד בשורה העליונה - בקצה של הצד שנבחר
    const wx = homeWxChipHtml();
    const slot = document.getElementById('home-wx-slot');
    if (slot) {
        slot.innerHTML = wx;
        slot.classList.toggle('hidden', !wx);
        const rtl = document.documentElement.dir === 'rtl';
        const row = slot.parentElement;
        if (row) {
            row.classList.toggle('hidden', !wx);
            row.style.justifyContent = (homeWxSide() === 'right') === rtl ? 'flex-start' : 'flex-end';
        }
    } else if (wx) chips.push(wx);
    const recipesToggle = document.getElementById('home-recipes-toggle');
    if (recipesToggle) recipesToggle.checked = isHomeRecipesShortcutOn();
    if (isHomeRecipesShortcutOn()) {
        chips.push(`<button type="button" class="home-chip home-chip-recipes" onclick="navigateFromMenu('nutrition-section', 'recipes')"><span aria-hidden="true">🧑‍🍳</span><span>${myDayEsc(t('nav_recipes'))}</span></button>`);
    }
    // הרצף (🔥 X ימים ברצף) כבר לא במסך הראשי - לפי בקשה מפורשת: "לא נראה טוב ולא קשור"
    if (homeCountdown) {
        chips.push(`<button type="button" class="home-chip home-chip-countdown" onclick="openHomeCountdown()">${HOME_HOURGLASS_SVG}<span>${myDayEsc(homeCountdownText(homeCountdown))}</span></button>`);
    }
    if (typeof bookHomeChipHtml === 'function') { const bc = bookHomeChipHtml(); if (bc) chips.push(bc); }
    if (goodThingsChipVisible()) {
        // באותו מקום, אבל קודם שאלה (לפי בקשה מפורשת, 2026-11-02): "כן" פותח את החלון, "לא" סוגר עד מחר
        if (goodThingsSaved()) {
            chips.push(`<button type="button" class="home-chip home-chip-good is-saved" onclick="openGoodThings()">${HOME_MOON_SVG}<span>${myDayEsc(t('good_things_chip_done'))}</span></button>`);
        } else {
            chips.push(`<div class="home-chip home-chip-good home-chip-ask" role="group" aria-label="${myDayEsc(t('good_things_ask'))}">${HOME_MOON_SVG}<span>${myDayEsc(t('good_things_ask'))}</span><button type="button" class="home-chip-ask-btn is-yes" onclick="openGoodThings()">${myDayEsc(t('good_things_yes'))}</button><button type="button" class="home-chip-ask-btn" onclick="skipGoodThingsTonight()">${myDayEsc(t('good_things_no'))}</button></div>`);
        }
    }
    box.innerHTML = chips.join('');
    box.classList.toggle('hidden', !chips.length);
    if (box.querySelector('.home-chip-good')) setTimeout(maybeIntroGoodThings, 1200);
    // 🧾 הפינוק שהוזמן השבוע - פתק מרחף מתחת לצ'יפים (treats.js)
    if (typeof treatHomeRender === 'function') treatHomeRender();
    // 📖 "החלום שלי: ..." - כשבחרו להציג אותו במסך הבית (dream-journal.js)
    if (typeof djHomeRender === 'function') djHomeRender();
}

// --- 🌦️ מזג אוויר בשמיים: כבוי כברירת מחדל (צריך אישור מיקום). המיקום המשוער (מעוגל לכקילומטר)
// נשמר רק במכשיר; הבדיקה עצמה דרך פונקציית השרת weather. מתעדכן כל 40 דקות לכל היותר ---
const HOME_WEATHER_KEY = 'weekwise_weather_on';
const HOME_WEATHER_COORDS_KEY = 'weekwise_weather_coords';
// v2 (2026-12-05): השמיים מחושבים אחרת בשרת (גשם רק כשבאמת יורד) - בודקים מחדש מיד, בלי לחכות 40 דקות
const HOME_WEATHER_CACHE_KEY = 'weekwise_weather_cache_v2';
try { localStorage.removeItem('weekwise_weather_cache'); } catch {}
function isHomeWeatherOn() { try { return localStorage.getItem(HOME_WEATHER_KEY) === 'true'; } catch { return false; } }
// 📍 המקום: שם העיר לפי המיקום, או עיר שנבחרה ביד בהגדרות (לפי בקשה מפורשת, 2026-12-05: "לשים מעלות כל עיר/ארץ" ו"בהגדרות
// יהיה אפשר לשנות מיקום ידני"). עיר שנבחרה ביד נשמרת בחשבון (calendar_prefs.wxPlace = { n, lat, lon }) - כך היא זהה בכל
// המכשירים ולא צריך בכלל אישור מיקום; המיקום של המכשיר עצמו ממשיך להישאר רק במכשיר
function homeWxManualPlace() {
    const p = typeof calPrefs !== 'undefined' && calPrefs ? calPrefs.wxPlace : null;
    if (!p || typeof p.n !== 'string' || !p.n.trim()) return null;
    const lat = Number(p.lat), lon = Number(p.lon);
    return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { n: p.n.trim().slice(0, 80), lat, lon } : null;
}
function homeWxCoords() {
    const m = homeWxManualPlace();
    if (m) return { lat: m.lat, lon: m.lon };
    try { return JSON.parse(localStorage.getItem(HOME_WEATHER_COORDS_KEY) || 'null'); } catch { return null; }
}
function homeWeatherLocate() {
    return new Promise(resolve => {
        if (!navigator.geolocation) { resolve(null); return; }
        navigator.geolocation.getCurrentPosition(
            pos => resolve({ lat: Math.round(pos.coords.latitude * 100) / 100, lon: Math.round(pos.coords.longitude * 100) / 100 }),
            () => resolve(null),
            { enableHighAccuracy: false, timeout: 12000, maximumAge: 6 * 3600 * 1000 },
        );
    });
}
// ☁️ מסונכרן עם החשבון (לפי בקשה מפורשת, 2026-12-02: "ששמים מזג אוויר הוא לא נשאר... שישאר בסגירה ופתיחה של האפליקציה ושיהיה
// מסונכרן עם הדפדפן"): ההדלקה נשמרת גם ב-calendar_prefs.homeWx - כך היא זהה באפליקציה המותקנת, בדפדפן ובכל מכשיר (לאפליקציה
// המותקנת ולדפדפן יש אחסון נפרד במכשיר). המיקום עצמו נשאר רק במכשיר: במכשיר שעוד אין בו מיקום - בקשת אישור מיקום פעם אחת
let homeWxSynced = false;
async function homeWeatherSaveAccount(on) {
    if (typeof calLoadServerPrefs !== 'function' || typeof calSavePrefs !== 'function') return;
    await calLoadServerPrefs();
    homeWxSynced = true;
    calSavePrefs({ homeWx: !!on });
}
async function homeWeatherSyncFromAccount() {
    if (homeWxSynced || typeof calLoadServerPrefs !== 'function' || !currentUserId) return;
    homeWxSynced = true;
    await calLoadServerPrefs();
    const acc = typeof calPrefs !== 'undefined' && calPrefs ? calPrefs.homeWx : undefined;
    // 🔒 ההדלקה במכשיר שייכת למשתמש מסוים - משתמש אחר באותו מכשיר לא יורש אותה (וגם לא מעביר אותה לחשבון שלו)
    let owner = null;
    try { owner = localStorage.getItem('weekwise_weather_uid'); localStorage.setItem('weekwise_weather_uid', currentUserId); } catch {}
    if (owner && owner !== currentUserId) {
        try { localStorage.setItem(HOME_WEATHER_KEY, 'false'); localStorage.removeItem(HOME_WEATHER_CACHE_KEY); } catch {}
    }
    const local = isHomeWeatherOn();
    // פעם ראשונה: מה שהיה רק במכשיר עובר לחשבון
    if (acc === undefined || acc === null) { if (local) calSavePrefs({ homeWx: true }); return; }
    if (!!acc === local) return;
    if (!acc) {
        try { localStorage.setItem(HOME_WEATHER_KEY, 'false'); localStorage.removeItem(HOME_WEATHER_COORDS_KEY); localStorage.removeItem(HOME_WEATHER_CACHE_KEY); } catch {}
        return;
    }
    if (homeWxManualPlace()) { try { localStorage.setItem(HOME_WEATHER_KEY, 'true'); } catch {} return; }
    // 🧭 בקשת המיקום מחכה לסוף הסיור של הכניסה (בקשתה 2026-12-07: "לדחות את בקשת המיקום בחשבון חדש עד אחרי הסיור") -
    // ואז מזג האוויר מתעדכן לבד. בלי סיור - שואלים מיד, כמו קודם
    if (typeof appTourAfter === 'function' && appTourAfter(async () => { if (await homeWeatherAskOnce()) refreshHomeWeather(true); })) return;
    await homeWeatherAskOnce();
}
// 📍 בקשת אישור המיקום - פעם אחת לכל משתמש במכשיר. מחזיר true כשאושר (ומזג האוויר נדלק במכשיר)
async function homeWeatherAskOnce() {
    if (!currentUserId) return false;
    try {
        if (localStorage.getItem(`weekwise_weather_asked_${currentUserId}`) === '1') return false;
        localStorage.setItem(`weekwise_weather_asked_${currentUserId}`, '1');
    } catch {}
    const coords = await homeWeatherLocate();
    if (!coords) return false;
    try { localStorage.setItem(HOME_WEATHER_KEY, 'true'); localStorage.setItem(HOME_WEATHER_COORDS_KEY, JSON.stringify(coords)); } catch {}
    return true;
}
async function toggleHomeWeather() {
    const toggle = document.getElementById('home-weather-toggle');
    const on = toggle ? toggle.checked : !isHomeWeatherOn();
    // ⚡ מהיר (בקשתה 2026-12-19: "לוקח למזג אוויר מלא זמן לעבוד"): בכיבוי המיקום והתחזית האחרונה נשארים במכשיר (רק של אותו
    // משתמש), כך שהדלקה מראה מיד את מה שידוע ומעדכנת ברקע - בלי לחכות שוב לאישור מיקום (עד 12 שניות במחשב) ולשרת
    if (!on) {
        try { localStorage.setItem(HOME_WEATHER_KEY, 'false'); } catch {}
        applyHomeWeather(null);
        homeWeatherSaveAccount(false);
        return;
    }
    if (typeof calLoadServerPrefs === 'function') { try { await calLoadServerPrefs(); } catch {} }
    const manual = homeWxManualPlace();
    let owner = null;
    try { owner = localStorage.getItem('weekwise_weather_uid'); } catch {}
    if (owner && owner !== currentUserId) { try { localStorage.removeItem(HOME_WEATHER_COORDS_KEY); localStorage.removeItem(HOME_WEATHER_CACHE_KEY); } catch {} }
    let known = null;
    if (!manual) { try { known = JSON.parse(localStorage.getItem(HOME_WEATHER_COORDS_KEY) || 'null'); } catch {} }
    const coords = manual || known ? null : await homeWeatherLocate();
    if (!coords && !manual && !known) {
        if (toggle) toggle.checked = false;
        // 📍 בלי אישור מיקום - אפשר לבחור עיר ביד
        showAppToast(t('weather_location_denied'), 'error');
        openWxPlacePicker();
        return;
    }
    try { localStorage.setItem(HOME_WEATHER_KEY, 'true'); if (coords) localStorage.setItem(HOME_WEATHER_COORDS_KEY, JSON.stringify(coords)); localStorage.setItem('weekwise_weather_uid', currentUserId); } catch {}
    homeWeatherSaveAccount(true);
    await refreshHomeWeather(false);
    // המקום הקודם הוצג מיד; אם עברנו מקום - מעדכנים ברקע
    if (known) homeWeatherLocate().then(c => {
        if (!c || !isHomeWeatherOn() || homeWxManualPlace() || (c.lat === known.lat && c.lon === known.lon)) return;
        try { localStorage.setItem(HOME_WEATHER_COORDS_KEY, JSON.stringify(c)); } catch {}
        refreshHomeWeather(true);
    });
}
// ⛅ המתג בתפריט, מתחת להגדרות (בקשתה 2026-12-03) - מפעיל את אותו מתג שבהגדרות, וחוזר למצב האמיתי (למשל אם לא אושר מיקום)
async function toggleMenuWeather(cb) {
    const tg = document.getElementById('home-weather-toggle');
    if (tg) tg.checked = cb.checked;
    await toggleHomeWeather();
    cb.checked = isHomeWeatherOn();
    if (tg) tg.checked = cb.checked;
}
function syncMenuWeatherToggle() {
    const cb = document.getElementById('menu-weather-toggle');
    if (cb) cb.checked = isHomeWeatherOn();
}
async function refreshHomeWeather(force) {
    if (homeWeatherPreview) { applyHomeWeather(homeWeatherPreview); return; }
    if (!homeWxSynced) { try { await homeWeatherSyncFromAccount(); } catch {} }
    if (!isHomeWeatherOn()) { applyHomeWeather(null); return; }
    let cache = null;
    try { cache = JSON.parse(localStorage.getItem(HOME_WEATHER_CACHE_KEY) || 'null'); } catch {}
    const manual = homeWxManualPlace();
    const coords = homeWxCoords();
    const coordsKey = coords ? `${coords.lat},${coords.lon}` : '';
    const placeKey = `${coordsKey}|${currentLang}`;
    const placeOk = manual || (cache && cache.placeKey === placeKey);
    if (!force && cache && Date.now() - cache.at < 40 * 60000 && cache.key === coordsKey && placeOk) { applyHomeWeather(cache); return; }
    if (!coords || !supabaseClient) { applyHomeWeather(cache); return; }
    const needPlace = !manual && !(cache && cache.placeKey === placeKey && cache.place);
    try {
        const { data: s } = await supabaseClient.auth.getSession();
        const token = s && s.session && s.session.access_token;
        if (!token) { applyHomeWeather(cache); return; }
        const res = await fetch(`${SUPABASE_URL}/functions/v1/weather`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ lat: coords.lat, lon: coords.lon, v: 2, ...(needPlace ? { place: true, lang: currentLang } : {}) }),
        });
        const out = await res.json();
        if (!res.ok || !out.sky) throw new Error(out.error || 'weather');
        // temp / tmax (°C) - ל"יום חם" ביעד המים המומלץ (water.js); place - שם העיר בשפה של האפליקציה
        const keepPlace = cache && cache.placeKey === placeKey ? cache.place : '';
        const place = manual ? manual.n : (typeof out.place === 'string' && out.place ? out.place.slice(0, 80) : keepPlace);
        const next = { sky: out.sky, day: !!out.day, at: Date.now(), key: coordsKey, ...(place ? { place } : {}), placeKey: manual ? '' : (out.place ? placeKey : (keepPlace ? placeKey : '')), ...(Number.isFinite(out.temp) ? { temp: out.temp } : {}), ...(Number.isFinite(out.tmax) ? { tmax: out.tmax } : {}), ...(Array.isArray(out.tline) ? { tline: out.tline.slice(0, 8) } : {}) };
        try { localStorage.setItem(HOME_WEATHER_CACHE_KEY, JSON.stringify(next)); } catch {}
        applyHomeWeather(next);
    } catch (e) {
        applyHomeWeather(cache);
        if (force) showAppToast(t('weather_failed'), 'error');
    }
}
// מה מצויר בשמיים בכל מצב - לפי מזג האוויר האמיתי במיקום (לפי בקשה מפורשת: "לפי מזג האוויר ומיקום של מי שנמצא בו",
// ושיעבוד בכל הערכות): שמש (ובלילה ירח וכוכבים), עננים אמיתיים (כהים בגשם ובסערה), טיפות, פתיתים, ברק, ערפל
// 🌨️ sleet = גשם מעורב בשלג (2026-12-05). גשם / שלג / סערה מגיעים מהשרת רק כשבאמת יורד במקום - לא בממטרים קלים מסביב
const HOME_WEATHER_EMOJI = { clear: '☀️', night: '🌙', partly: '⛅', clouds: '☁️', rain: '🌧️', sleet: '🌨️', snow: '❄️', storm: '⛈️', fog: '🌫️' };
// 🌡️ המעלות עכשיו במקום שבו נמצאים (לפי בקשה מפורשת, 2026-12-05: "מעלות לכל עיר/ארץ... פרנהייט או צלזיוס"): צ'יפ קטן מתחת
// לתאריך כשמזג האוויר דלוק; נגיעה בו מחליפה בין °C ל-°F. ברירת המחדל לפי האזור של המכשיר, והבחירה נשמרת בחשבון (calendar_prefs.wxUnit)
let homeWxState = null;
let homeWxChipKey = '';
function homeWxDefaultUnit() {
    let region = '';
    try { region = new Intl.Locale(navigator.language || 'en').maximize().region || ''; } catch {}
    return ['US', 'LR', 'MM', 'BS', 'BZ', 'KY', 'PW', 'FM', 'MH'].includes(region) ? 'F' : 'C';
}
function homeWxUnit() {
    const acc = typeof calPrefs !== 'undefined' && calPrefs ? calPrefs.wxUnit : null;
    if (acc === 'C' || acc === 'F') return acc;
    let local = null;
    try { local = localStorage.getItem(`weekwise_wx_unit_${currentUserId}`); } catch {}
    return local === 'C' || local === 'F' ? local : homeWxDefaultUnit();
}
// 🌡️ המעלות של הרגע הזה (בקשתה 2026-12-19: "המעלות תמיד מראה מעלה אחת פחות"): השרת שולח את המעלות של השעות הקרובות
// (tline: [דקות מ-1970, °C]), וכאן מחשבים בין שתי השעות לפי השעה עכשיו - גם כשמזג האוויר נשמר במכשיר עד 40 דקות
function homeWxTempNow(st) {
    if (!st) return null;
    const line = Array.isArray(st.tline) ? st.tline : null;
    if (line && line.length > 1) {
        const m = Date.now() / 60000;
        for (let i = 0; i < line.length - 1; i++) {
            const [m1, c1] = line[i], [m2, c2] = line[i + 1];
            if (m >= m1 && m <= m2 && m2 > m1) return c1 + (c2 - c1) * (m - m1) / (m2 - m1);
        }
    }
    return st.temp;
}
function homeWxTempText(c) {
    const n = Number(c);
    if (c === null || c === undefined || !Number.isFinite(n)) return '';
    return homeWxUnit() === 'F' ? `${Math.round(n * 9 / 5 + 32)}°F` : `${Math.round(n)}°C`;
}
async function setHomeWxUnit(u) {
    if (u !== 'C' && u !== 'F') return;
    try { localStorage.setItem(`weekwise_wx_unit_${currentUserId}`, u); } catch {}
    if (typeof calPrefs !== 'undefined' && calPrefs) calPrefs.wxUnit = u;
    homeWxSyncUnitRow();
    renderHomeChips();
    if (homeWxState) applyHomeWeather(homeWxState);
    if (typeof calLoadServerPrefs === 'function' && typeof calSavePrefs === 'function') {
        try { await calLoadServerPrefs(); calSavePrefs({ wxUnit: u }); } catch {}
    }
}
function toggleHomeWxUnit() { setHomeWxUnit(homeWxUnit() === 'F' ? 'C' : 'F'); }
function homeWxSyncUnitRow() {
    const row = document.getElementById('home-wx-unit-row');
    if (!row) return;
    row.classList.toggle('hidden', !isHomeWeatherOn());
    const u = homeWxUnit();
    row.querySelectorAll('[data-unit]').forEach(b => { const on = b.dataset.unit === u; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', String(on)); });
    const tempRow = document.getElementById('home-wx-temp-row');
    if (tempRow) tempRow.classList.toggle('hidden', !isHomeWeatherOn());
    const tg = document.getElementById('home-wx-temp-toggle');
    if (tg) tg.checked = homeWxTempOn();
    const sideRow = document.getElementById('home-wx-side-row');
    if (sideRow) {
        sideRow.classList.toggle('hidden', !isHomeWeatherOn() || !homeWxTempOn());
        const side = homeWxSide();
        sideRow.querySelectorAll('[data-side]').forEach(b => { const on = b.dataset.side === side; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', String(on)); });
    }
    homeWxSyncPlaceRow();
}
function homeWxSyncPlaceRow() {
    const row = document.getElementById('home-wx-place-row');
    if (!row) return;
    row.classList.toggle('hidden', !isHomeWeatherOn());
    const btn = document.getElementById('home-wx-place-btn');
    const m = homeWxManualPlace();
    if (btn) btn.innerHTML = `<span aria-hidden="true">📍</span><span>${myDayEsc(m ? m.n : t('weather_place_auto'))}</span>`;
}
// 📍 חלון בחירת המקום: "לפי המיקום שלי" או חיפוש עיר בשם (בשפה של האפליקציה). החיפוש - בלחיצה על 🔍 / Enter בלבד
function openWxPlacePicker() {
    document.querySelectorAll('.wxp-ov').forEach(x => x.remove());
    const m = homeWxManualPlace();
    const ov = document.createElement('div');
    ov.className = 'wxp-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', t('weather_place_label'));
    ov.innerHTML = `<div class="wxp-card">
        <div class="wxp-head"><h3>${myDayEsc(t('weather_place_label'))}</h3><button type="button" class="wxp-x" aria-label="${myDayEsc(t('close_btn'))}">✕</button></div>
        <button type="button" class="wxp-auto${m ? '' : ' is-on'}" aria-pressed="${!m}"><span aria-hidden="true">📍</span><span>${myDayEsc(t('weather_place_auto'))}</span></button>
        <form class="wxp-form" autocomplete="off"><input type="search" class="wxp-in" maxlength="80" enterkeyhint="search" placeholder="${myDayEsc(t('weather_place_ph'))}" aria-label="${myDayEsc(t('weather_place_ph'))}" value="${myDayEsc(m ? m.n : '')}"><button type="submit" class="wxp-go" aria-label="${myDayEsc(t('weather_place_search'))}" title="${myDayEsc(t('weather_place_search'))}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg></button></form>
        <ul class="wxp-list"></ul>
        <p class="wxp-msg" role="status"></p>
    </div>`;
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    const close = () => ov.remove();
    const msg = ov.querySelector('.wxp-msg');
    const list = ov.querySelector('.wxp-list');
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    ov.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    ov.querySelector('.wxp-x').onclick = close;
    ov.querySelector('.wxp-auto').onclick = async () => {
        msg.textContent = '';
        const coords = await homeWeatherLocate();
        if (!coords) { msg.textContent = t('weather_location_denied'); return; }
        try { localStorage.setItem(HOME_WEATHER_COORDS_KEY, JSON.stringify(coords)); } catch {}
        close();
        await setHomeWxPlace(null);
    };
    ov.querySelector('.wxp-form').onsubmit = async e => {
        e.preventDefault();
        const q = ov.querySelector('.wxp-in').value.trim();
        if (q.length < 2) return;
        msg.textContent = '';
        list.innerHTML = '';
        ov.classList.add('is-busy');
        let places = null;
        try {
            const { data: sd } = await supabaseClient.auth.getSession();
            const token = sd && sd.session && sd.session.access_token;
            if (token) {
                const res = await fetch(`${SUPABASE_URL}/functions/v1/weather`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ action: 'search', q, lang: currentLang }) });
                const out = await res.json();
                if (res.ok && Array.isArray(out.places)) places = out.places;
            }
        } catch {}
        ov.classList.remove('is-busy');
        if (!places) { msg.textContent = t('weather_failed'); return; }
        if (!places.length) { msg.textContent = t('weather_place_none'); return; }
        list.innerHTML = places.map((p, i) => `<li><button type="button" class="wxp-pick" data-i="${i}"><b>${myDayEsc(p.name)}</b>${p.area ? `<small>${myDayEsc(p.area)}</small>` : ''}</button></li>`).join('');
        list.querySelectorAll('.wxp-pick').forEach(b => { b.onclick = async () => { const p = places[Number(b.dataset.i)]; close(); await setHomeWxPlace({ n: String(p.name).slice(0, 80), lat: Number(p.lat), lon: Number(p.lon) }); }; });
    };
    setTimeout(() => { const i = ov.querySelector('.wxp-in'); if (i) i.focus(); }, 60);
}
// עיר ביד (או null = לפי המיקום של המכשיר): נשמר בחשבון, מדליק את מזג האוויר אם היה כבוי, ומרענן
async function setHomeWxPlace(place) {
    if (typeof calLoadServerPrefs === 'function') { try { await calLoadServerPrefs(); } catch {} }
    if (typeof calPrefs !== 'undefined' && calPrefs) calPrefs.wxPlace = place;
    if (typeof calSavePrefs === 'function') { try { calSavePrefs({ wxPlace: place }); } catch {} }
    try { localStorage.removeItem(HOME_WEATHER_CACHE_KEY); } catch {}
    if (!isHomeWeatherOn()) {
        try { localStorage.setItem(HOME_WEATHER_KEY, 'true'); localStorage.setItem('weekwise_weather_uid', currentUserId); } catch {}
        homeWeatherSaveAccount(true);
    }
    const tg = document.getElementById('home-weather-toggle');
    if (tg) tg.checked = true;
    if (typeof syncMenuWeatherToggle === 'function') syncMenuWeatherToggle();
    homeWxSyncUnitRow();
    await refreshHomeWeather(true);
    if (typeof calwLoad === 'function') { try { calwLoad(true); } catch {} }
}
// 🌡️ להראות את המעלות (ברירת מחדל: כן) ובאיזה צד (ברירת מחדל: ימין) - נשמר בחשבון (בקשתה 2026-12-05)
function homeWxTempOn() { return !(typeof calPrefs !== 'undefined' && calPrefs && calPrefs.wxTemp === false); }
function homeWxSide() { return typeof calPrefs !== 'undefined' && calPrefs && calPrefs.wxSide === 'left' ? 'left' : 'right'; }
async function setHomeWxTemp(on) {
    if (typeof calPrefs !== 'undefined' && calPrefs) calPrefs.wxTemp = !!on;
    homeWxSyncUnitRow();
    renderHomeChips();
    if (typeof calLoadServerPrefs === 'function' && typeof calSavePrefs === 'function') {
        try { await calLoadServerPrefs(); calSavePrefs({ wxTemp: !!on }); } catch {}
    }
    homeWxSyncUnitRow();
    renderHomeChips();
}
async function setHomeWxSide(side) {
    if (side !== 'right' && side !== 'left') return;
    if (typeof calPrefs !== 'undefined' && calPrefs) calPrefs.wxSide = side;
    homeWxSyncUnitRow();
    renderHomeChips();
    if (typeof calLoadServerPrefs === 'function' && typeof calSavePrefs === 'function') {
        try { await calLoadServerPrefs(); calSavePrefs({ wxSide: side }); } catch {}
    }
    homeWxSyncUnitRow();
    renderHomeChips();
}
function homeWxChipHtml() {
    const st = homeWxState;
    if (!st || st.preview || !isHomeWeatherOn() || !homeWxTempOn()) return '';
    const text = homeWxTempText(homeWxTempNow(st));
    if (!text) return '';
    const icon = HOME_WEATHER_EMOJI[st.sky === 'clear' && st.day === false ? 'night' : st.sky] || '';
    const place = homeWxManualPlace() ? homeWxManualPlace().n : (st.place || '');
    const label = (place ? place + ' · ' : '') + t('weather_temp_aria').replace('{t}', text).replace('{u}', homeWxUnit() === 'F' ? '°C' : '°F');
    return `<button type="button" class="home-chip home-chip-wx" onclick="toggleHomeWxUnit()" aria-label="${myDayEsc(label)}" title="${myDayEsc(label)}"><span aria-hidden="true">${icon}</span>${place ? `<span class="home-chip-wx-place">${myDayEsc(place)}</span>` : ''}<bdi dir="ltr">${text}</bdi></button>`;
}
function homeWeatherParts(sky, night) {
    const light = night ? '<i class="wx-moon"></i><i class="wx-stars"></i>' : '<i class="wx-sun"></i>';
    const clouds = (n, dark) => [1, 2, 3].slice(0, n).map(i => `<i class="wx-cloud wx-c${i}${dark ? ' wx-dark' : ''}"></i>`).join('');
    if (sky === 'clear') return light;
    if (sky === 'partly') return light + clouds(2);
    if (sky === 'clouds') return clouds(3);
    if (sky === 'rain') return clouds(3, true) + '<i class="wx-drops"></i>';
    if (sky === 'sleet') return clouds(3, true) + '<i class="wx-drops"></i><i class="wx-flakes"></i>';
    if (sky === 'storm') return clouds(3, true) + '<i class="wx-drops"></i><i class="wx-bolt"></i>';
    if (sky === 'snow') return clouds(2) + '<i class="wx-flakes"></i>';
    if (sky === 'fog') return '<i class="wx-mist"></i><i class="wx-mist wx-mist2"></i>';
    return '';
}
// on = הזכוכית; drips = הטיפות שמחליקות על הקצה (רק בגשם ובסערה)
function homeWeatherGlass(on, drips) {
    const box = document.querySelector('.home-greeting-row.home-greeting-center');
    if (!box) return;
    box.classList.toggle('wx-glass', !!on);
    box.querySelectorAll(':scope > .wx-glass-drip').forEach(d => { if (!on || !drips) d.remove(); });
    if (on && drips && !box.querySelector(':scope > .wx-glass-drip')) {
        [16, 41, 67, 88].forEach((x, i) => {
            const d = document.createElement('i');
            d.className = 'wx-glass-drip';
            d.setAttribute('aria-hidden', 'true');
            d.style.cssText = `left:${x}%;animation-delay:${(i * 0.8).toFixed(1)}s`;
            box.appendChild(d);
        });
    }
}
function applyHomeWeather(state) {
    const sky = state && (state.preview || isHomeWeatherOn()) ? state.sky : null;
    const night = !!(sky && state.day === false);
    const layer = document.getElementById('home-weather');
    if (layer) {
        // מציירים מחדש רק כשמשהו השתנה - שהעננים לא יקפצו להתחלה בכל רענון
        const key = sky ? `${sky}-${night ? 'night' : 'day'}` : '';
        if (layer.dataset.wx !== key) {
            layer.dataset.wx = key;
            layer.className = 'home-weather' + (sky ? ` wx-${sky}${night ? ' wx-night' : ''}` : '');
            layer.innerHTML = sky ? homeWeatherParts(sky, night) : '';
        }
    }
    // ☔ כיפת זכוכית (הבחירה שלה, 2026-12-02: 1 "כיפת זכוכית" + "ששום דבר לא יצא מהצדדים... שיהיה הכל תמיד בתוך הזכוכית",
    // ואחר כך "אני רוצה את הזכוכית הזו תמיד בכל מזג אוויר"): התאריך, הצ'יפים ושורת הפתק בתוך זכוכית אחת בכל מזג אוויר
    // כשמזג האוויר מוצג - מה שבשמיים עובר מאחוריה מטושטש. בגשם ובסערה גם טיפות קטנות מחליקות על הקצה התחתון
    homeWeatherGlass(!!sky, sky === 'rain' || sky === 'sleet' || sky === 'storm');
    // בהגדרות, מתחת למתג: מה יש עכשיו בחוץ - כדי שיהיה ברור למה בשמיים יש, למשל, גם שמש וגם עננים (מעונן חלקית)
    const nowEl = document.getElementById('home-weather-now');
    const real = !!(sky && !(state && state.preview));
    if (nowEl) {
        nowEl.classList.toggle('hidden', !real);
        const temp = real ? homeWxTempText(homeWxTempNow(state)) : '';
        if (real) nowEl.textContent = t('weather_now').replace('{sky}', `${HOME_WEATHER_EMOJI[sky === 'clear' && night ? 'night' : sky] || ''} ${t('weather_sky_' + sky)}${temp ? ` · ${temp}` : ''}`.trim());
    }
    // 🌡️ הצ'יפ של המעלות במסך הבית - מתעדכן רק כשהחום או השמיים השתנו
    const wxKey = real ? `${sky}|${night}|${Math.round(Number(homeWxTempNow(state)))}|${state.place || ''}` : '';
    const prevKey = homeWxChipKey;
    homeWxChipKey = wxKey;
    homeWxState = real ? state : null;
    homeWxSyncUnitRow();
    if (wxKey !== prevKey) renderHomeChips();
    // כשמזג האוויר פעיל הוא מצייר את השמיים בעצמו - השמש / הכוכבים הכלליים של הערכה מוסתרים (theme.css)
    const scene = document.querySelector('.home-sky-scene');
    if (scene) scene.classList.toggle('wx-on', !!sky);
    const toggle = document.getElementById('home-weather-toggle');
    if (toggle) toggle.checked = isHomeWeatherOn();
    renderHomeDevWx();
}

// --- 🛠️ למנהלת המוצר בלבד: פס קטן במסך הבית - כל מזג אוויר, יום / לילה, ובכל ערכת עיצוב, בלי להיכנס להגדרות
// (לפי בקשה מפורשת, 2026-10-12: "תעשה לי רק לי אפשרות לשנות את הנראות שאני אראה איך זה נראה בכל מקום וכל מזג
// אוויר"). הכול רק לתצוגה - לא נשמר; ✕ מחזיר את מזג האוויר האמיתי, את הערכה השמורה ואת מצב היום / הלילה השמור
const HOME_DEV_SKIES = [['clear', '☀️'], ['partly', '⛅'], ['clouds', '☁️'], ['rain', '🌧️'], ['storm', '⛈️'], ['sleet', '🌨️'], ['snow', '❄️'], ['fog', '🌫️']];
let homeDevWxOpen = false;
let homeDevWxDay = true;
function homeDevThemes() { return [...new Set([...document.querySelectorAll('.theme-swatch[data-theme]')].map(el => el.dataset.theme))]; }
function homeDevCurrentTheme() { return document.documentElement.getAttribute('data-color-theme') || 'default'; }
function renderHomeDevWx() {
    const isDev = typeof isDevSuperuserAccount !== 'undefined' && isDevSuperuserAccount;
    // לפי בקשה מפורשת (2026-10-14: "והPM תמחק לי מהמסך הראשי תשים איפה שהכפתורים של הNEW ME והפרימיום"): בהגדרות,
    // בלוח ה-PM שליד המתגים של New Me והפרימיום - לא על מסך הבית
    // מאז 2026-12-07 - בתוך "הגדרות מנהל", מתחת לכותרת שלו
    const host = document.getElementById('admin-wx-host') || document.getElementById('settings-dev-panel');
    let bar = document.getElementById('home-dev-wx');
    if (!isDev || !host) { if (bar) bar.remove(); return; }
    if (!bar) { bar = document.createElement('div'); bar.id = 'home-dev-wx'; bar.className = 'home-dev-wx'; host.appendChild(bar); }
    const cur = homeWeatherPreview;
    const theme = homeDevCurrentTheme();
    const sw = document.querySelector(`.theme-swatch[data-theme="${theme}"]`);
    const night = !document.documentElement.classList.contains('light-mode');
    // 🔘 מתג (בקשתה 2026-12-13: "תעשה שיהיה מתג - כי אני לוחצת שם כדי לראות משהו ואז רוצה להחזיר... ואין אפשרות"):
    // דלוק = הכפתורים של התצוגה; כיבוי מחזיר מיד את מזג האוויר האמיתי (עם המעלות), את הערכה השמורה ואת בהיר / כהה השמור.
    // דולק לבד כל עוד משהו לתצוגה מוצג - כך שתמיד רואים שיש מה לכבות
    const on = homeDevWxOpen || !!cur || homeDevWxChanged();
    const sLabel = currentLang === 'he' ? 'תצוגה מקדימה' : 'Preview';
    bar.classList.toggle('open', on);
    bar.innerHTML = `
        <div class="settings-toggle-row hdw-switch-row">
            <span class="settings-label">🌦️ ${escapeHtmlForReport(sLabel)}</span>
            <label class="switch"><input type="checkbox" data-hdw-switch ${on ? 'checked' : ''} aria-label="${escapeHtmlForReport(sLabel)}"><span class="switch-slider"></span></label>
        </div>
        <div class="hdw-panel">
            <div class="hdw-row">${HOME_DEV_SKIES.map(([sky, icon]) => `<button type="button" data-sky="${sky}" class="${cur && cur.sky === sky ? 'on' : ''}" aria-label="${sky}">${icon}</button>`).join('')}
                <button type="button" data-daynight aria-label="day / night">${homeDevWxDay ? '🌞' : '🌜'}</button></div>
            <div class="hdw-row"><button type="button" data-theme-step="-1" aria-label="previous theme">‹</button><span class="hdw-theme">${escapeHtmlForReport((sw && sw.getAttribute('title')) || theme)}</span><button type="button" data-theme-step="1" aria-label="next theme">›</button>
                <button type="button" data-mode aria-label="light / dark">${night ? '🌙' : '☀️'}</button><button type="button" data-reset aria-label="reset">✕</button></div>
        </div>`;
    bar.querySelector('[data-hdw-switch]').addEventListener('change', e => {
        if (e.target.checked) { homeDevWxOpen = true; renderHomeDevWx(); return; }
        homeDevWxOpen = false;
        homeDevWxRestore();
    });
    bar.querySelectorAll('[data-sky]').forEach(b => b.addEventListener('click', () => previewHomeWeather(b.dataset.sky, homeDevWxDay)));
    bar.querySelector('[data-daynight]').addEventListener('click', () => {
        homeDevWxDay = !homeDevWxDay;
        if (homeWeatherPreview) previewHomeWeather(homeWeatherPreview.sky, homeDevWxDay); else renderHomeDevWx();
    });
    bar.querySelectorAll('[data-theme-step]').forEach(b => b.addEventListener('click', () => {
        const list = homeDevThemes();
        if (!list.length) return;
        const i = list.indexOf(homeDevCurrentTheme());
        applyColorTheme(list[(i + Number(b.dataset.themeStep) + list.length) % list.length]);
        homeDevWxTouched = true;
        renderHomeDevWx();
    }));
    bar.querySelector('[data-mode]').addEventListener('click', () => { applyLightMode(document.documentElement.classList.contains('light-mode') ? false : true); homeDevWxTouched = true; renderHomeDevWx(); });
    bar.querySelector('[data-reset]').addEventListener('click', () => {
        homeDevWxOpen = false;
        homeDevWxRestore();
    });
}
// הערכה ובהיר / כהה השמורים (מה שהתצוגה משנה לא נשמר)
function homeDevWxSaved() {
    let theme = null, light = false;
    try { theme = localStorage.getItem(colorThemeKey()); light = localStorage.getItem('weekwise_light_mode') === 'true'; } catch {}
    return { theme: theme || 'cherry_blossom', light };
}
// ערכה או בהיר / כהה הוחלפו מהתצוגה (‹ › / 🌙) ועוד לא הוחזרו
let homeDevWxTouched = false;
function homeDevWxChanged() { return homeDevWxTouched; }
// כיבוי המתג / ✕: הכול חוזר לאמיתי - בלי לסגור את ההגדרות (רואים את המתג נכבה)
function homeDevWxRestore() {
    if (homeDevWxTouched) {
        const s = homeDevWxSaved();
        try { applyColorTheme(s.theme); applyLightMode(s.light); if (typeof magicThemeGuard === 'function') magicThemeGuard(); } catch {}
    }
    homeDevWxTouched = false;
    homeDevWxDay = true;
    homeWeatherPreview = null;
    refreshHomeWeather(false);
    renderHomeDevWx();
}

// --- 🛠️ למנהלת המוצר בלבד (חשבון הפיתוח): תצוגה מקדימה של כל סוגי מזג האוויר בשמיים, בלי מיקום.
// נשארת עד שבוחרים ✕ (או רענון של הדף) ---
let homeWeatherPreview = null;
function previewHomeWeather(sky, day) {
    if (typeof isDevSuperuserAccount === 'undefined' || !isDevSuperuserAccount) return;
    homeWeatherPreview = sky ? { sky, day: day !== false, preview: true } : null;
    if (homeWeatherPreview) applyHomeWeather(homeWeatherPreview);
    else refreshHomeWeather(false);
    closeModal('modal-settings-drawer');
    if (typeof goHome === 'function') goHome();
}

// --- הפעלה אחרי הכניסה, ורענון קטן כל 10 דקות (ברכה לפי השעה, ערב, יום חדש, מזג אוויר) ---
let homePhase2Timer = 0;
let homePhase2Day = null;
function initHomePhase2() {
    homePhase2Day = getLocalDateString();
    loadHomeCountdown();
    loadGoodThingsSetting();
    loadHomeFocusGoals();
    loadGoodThingsToday();
    refreshHomeWeather(false);
    if (homePhase2Timer) return;
    homePhase2Timer = setInterval(() => {
        renderHomeGreeting();
        const today = getLocalDateString();
        if (today !== homePhase2Day) {
            homePhase2Day = today;
            loadHomeCountdown();
        }
        if (goodThingsLoadedFor !== goodThingsDay()) loadGoodThingsToday();
        else renderHomeChips();
        refreshHomeWeather(false);
    }, 10 * 60000);
}

// --- ✏️ שורת הכתיבה במסך הבית (עיצוב 2, לפי בחירה מפורשת, 2026-10-11) - במקום כפתור "פתק מהיר":
// כותבים ושולחים (➤ / Enter) ישר לפתקים. 📝 בתחילת השורה מחליף ל-🛒 רשימת הקניות ובחזרה ---
// 🍎 (ארוחה קבועה) - שלישי בסבב, אלא אם הוסתר בהגדרות ("הצגת ה-🍎"): מקלידים ומה שמתאים עולה כמו חיפוש
let homeNoteDest = 'weekly';
let homeNoteSaving = false;
let homeNotePresets = null;
function homeNoteModes() { return ['weekly', 'general'].concat(typeof isQuickNoteAppleOn !== 'function' || isQuickNoteAppleOn() ? ['meal'] : []); }
function setHomeNoteDest(dest = homeNoteDest) {
    homeNoteDest = homeNoteModes().includes(dest) ? dest : 'weekly';
    const shopping = homeNoteDest === 'general', meal = homeNoteDest === 'meal';
    const btn = document.getElementById('home-note-dest');
    if (btn) {
        const label = t(shopping ? 'quick_note_dest_shopping' : meal ? 'preset_fab_title' : 'quick_note_dest_notes');
        btn.classList.toggle('is-shopping', shopping);
        btn.classList.toggle('is-meal', meal);
        btn.title = label;
        btn.setAttribute('aria-label', label);
    }
    // 📝🛒 הלשוניות מעל השורה (בחירתה 2026-12-26, עיצוב 3): הנבחרת מודגשת, ו"ארוחה" מופיעה רק כשה-🍎 מוצג בהגדרות
    const modes = homeNoteModes();
    document.querySelectorAll('#home-note-tabs .home-note-tab').forEach(tab => {
        const on = tab.dataset.dest === homeNoteDest;
        tab.classList.toggle('is-on', on);
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
        tab.classList.toggle('hidden', !modes.includes(tab.dataset.dest));
    });
    const input = document.getElementById('home-note-input');
    if (input && !input.classList.contains('is-listening')) input.placeholder = t(shopping ? 'notes_ai_placeholder_shopping' : meal ? 'home_note_meal_ph' : 'notes_ai_placeholder');
    if (meal) homeNoteLoadPresets().then(homeNoteSuggest);
    else homeNoteHideSuggest();
}
function toggleHomeNoteDest() { const modes = homeNoteModes(); setHomeNoteDest(modes[(modes.indexOf(homeNoteDest) + 1) % modes.length]); }
async function homeNoteLoadPresets() {
    if (!supabaseClient || !currentUserId) return;
    const { data } = await supabaseClient.from('meal_presets').select('*').eq('user_id', currentUserId);
    homeNotePresets = data || [];
}
function homeNoteMatches() {
    const input = document.getElementById('home-note-input');
    const q = ((input && input.value) || '').trim().toLowerCase();
    return (homeNotePresets || []).filter(p => String(p.food_name || '').toLowerCase().includes(q)).slice(0, 6);
}
function homeNoteHideSuggest() { const box = document.getElementById('home-note-suggest'); if (box) box.classList.add('hidden'); }
// הרשימה עולה רק אחרי שמתחילים לכתוב (לפי בקשה מפורשת: "אל תפתח ישר את הארוחות הקבועות שמשתמש יכתוב ואז זה יקפוץ לפי התאמה").
// ובלי התאמה - שורה קצרה ורגילה ("אין ארוחה קבועה כזו") וכפתור לחשב עם AI (לפי בקשה מפורשת: "שלא תהיה הודעת השגיאה הזו")
function homeNoteSuggest() {
    const box = document.getElementById('home-note-suggest');
    if (!box || homeNoteDest !== 'meal' || !homeNotePresets) { homeNoteHideSuggest(); return; }
    const input = document.getElementById('home-note-input');
    const typed = ((input && input.value) || '').trim();
    if (!typed) { homeNoteHideSuggest(); return; }
    const list = homeNoteMatches();
    box.innerHTML = list.length
        ? list.map(p => `<button type="button" class="home-note-sugg" role="option" data-id="${myDayEsc(p.id)}"><span>${myDayEsc(p.food_name)}</span><b><bdi dir="ltr">${Number(p.calories) || 0}</bdi> ${myDayEsc(t('calories_unit'))}</b></button>`).join('')
        : `<p class="home-note-sugg-empty">${myDayEsc(t('home_note_meal_none'))}</p><button type="button" class="home-note-sugg home-note-sugg-ai" data-ai>${myDayEsc(t('home_note_meal_ai'))}</button>`;
    box.querySelectorAll('[data-id]').forEach(b => b.addEventListener('click', () => homeNoteLogPreset(b.dataset.id)));
    const ai = box.querySelector('[data-ai]');
    if (ai) ai.addEventListener('click', () => homeNoteAskAi(typed));
    box.classList.remove('hidden');
}
function homeNoteInput() { homeNoteGlow(true); if (homeNoteDest === 'meal') homeNoteSuggest(); }
// 🌈 הזוהר בצבעי הערכה סביב שורת הכתיבה (בקשתה 2026-12-17, theme.css .hn-glow / .hn-typed): נדלק בנגיעה (גם בכפתורים -
// באייפון כפתור לא מקבל פוקוס), מהבהב קצת בכל אות, ונכבה כשהפוקוס יוצא מהשורה
let homeNoteGlowTimer = null;
function homeNoteGlow(typed) {
    const line = document.getElementById('home-note-line');
    if (!line) return;
    line.classList.add('hn-glow');
    if (typed) { line.classList.remove('hn-typed'); void line.offsetWidth; line.classList.add('hn-typed'); }
    clearTimeout(homeNoteGlowTimer);
    homeNoteGlowTimer = setTimeout(() => {
        line.classList.remove('hn-typed');
        if (!line.contains(document.activeElement)) line.classList.remove('hn-glow');
    }, typed ? 260 : 1400);
}
(function () {
    const line = document.getElementById('home-note-line');
    if (!line) return;
    line.addEventListener('pointerdown', () => homeNoteGlow(false), { passive: true });
    line.addEventListener('focusout', () => setTimeout(() => {
        if (!line.contains(document.activeElement)) { clearTimeout(homeNoteGlowTimer); line.classList.remove('hn-glow', 'hn-typed'); }
    }, 0));
})();
// אין ארוחה קבועה כזו: העוזר מחשב את מה שנכתב (לשונית "מזון" בצ'אט) ורושם אותו להיום
function homeNoteAskAi(text) {
    if (typeof stopDictation === 'function') stopDictation();
    const input = document.getElementById('home-note-input');
    if (input) { input.value = ''; input.blur(); }
    homeNoteHideSuggest();
    if (typeof openAiChat !== 'function') return;
    openAiChat('food');
    setTimeout(() => {
        const field = document.querySelector('#ai-chat .ai-chat-input input');
        if (!field || !text) return;
        field.value = text;
        if (typeof aiChatSend === 'function') aiChatSend();
    }, 150);
}
async function homeNoteLogPreset(id) {
    if (homeNoteSaving) return;
    homeNoteSaving = true;
    try {
        cachedPresets = homeNotePresets || [];
        await logPresetQuickAdd(id);
        const input = document.getElementById('home-note-input');
        if (input) { input.value = ''; input.blur(); }
        homeNoteHideSuggest();
    } finally { homeNoteSaving = false; }
}
async function saveHomeNoteLine() {
    const input = document.getElementById('home-note-input');
    if (!input || homeNoteSaving) return;
    if (typeof stopDictation === 'function') stopDictation();
    if (homeNoteDest === 'meal') { const typed = input.value.trim(); const first = typed && homeNoteMatches()[0]; if (first) homeNoteLogPreset(first.id); else if (typed) homeNoteAskAi(typed); else input.focus(); return; }
    const text = input.value.trim();
    if (!text) { input.focus(); return; }
    homeNoteSaving = true;
    const send = document.getElementById('home-note-send');
    if (send) send.disabled = true;
    try {
        const ok = await insertCenterItemDirect(homeNoteDest, text, null, null, null, true);
        if (!ok) return;
        showAppToast(t(homeNoteDest === 'general' ? 'notes_ai_added_shopping' : 'notes_ai_added'));
        input.value = '';
        input.blur();
    } finally {
        homeNoteSaving = false;
        if (send) send.disabled = false;
    }
}

// 🎬 הסרטון הקטן של 🍎 ב-ⓘ בהגדרות (בקשתה 2026-12-07: "שיהיה סרטון קצר שמסביר ממש קטן למי שרוצה או אולי בהגדרות עדיף"):
// ▶ מראה את השורה של הבית - נגיעה: 📝 ← 🛒 ← 🍎, כותבים את תחילת השם, הארוחה הקבועה עולה, נגיעה בה - ו"נוסף". נעצר וחוזר
// להתחלה כשה-ⓘ או ההגדרות נסגרים, או כש-▶ נלחץ שוב
let qnaDemoRun = 0;
function qnaDemoReset(demo) {
    demo.classList.remove('is-playing', 'is-cart', 'is-meal', 'is-typing', 'show-sugg', 'show-toast', 'is-picked');
    const ph = demo.querySelector('.qna-ph');
    if (ph) ph.textContent = t('notes_ai_placeholder');
    const typed = demo.querySelector('.qna-typed');
    if (typed) typed.textContent = '';
    const tap = demo.querySelector('.qna-tap');
    if (tap) tap.classList.remove('is-on');
}
async function qnaDemoPlay(btn) {
    const demo = btn && btn.closest('.qna-demo');
    const stage = demo && demo.querySelector('.qna-stage');
    if (!stage) return;
    const run = ++qnaDemoRun;
    const alive = () => run === qnaDemoRun && demo.isConnected && demo.offsetParent !== null;
    const step = ms => new Promise((ok, stop) => setTimeout(() => (alive() ? ok() : stop()), ms));
    const tap = stage.querySelector('.qna-tap');
    const tapOn = async el => {
        const s = stage.getBoundingClientRect(), r = el.getBoundingClientRect();
        tap.style.left = `${r.left - s.left + r.width / 2}px`;
        tap.style.top = `${r.top - s.top + r.height / 2}px`;
        tap.classList.remove('is-on');
        void tap.offsetWidth;
        tap.classList.add('is-on');
        setTimeout(() => tap.classList.remove('is-on'), 560);
        await step(300);
    };
    // 📝🛒 מאז 2026-12-26 (עיצוב 3) נוגעים בלשוניות שמעל השורה: "קניות" ואז "ארוחה" (כמו במסך הבית)
    const tabShop = stage.querySelector('.qna-tab-shop'), tabMeal = stage.querySelector('.qna-tab-meal');
    const ph = stage.querySelector('.qna-ph'), typed = stage.querySelector('.qna-typed');
    qnaDemoReset(demo);
    demo.classList.add('is-playing');
    try {
        await step(500);
        await tapOn(tabShop);
        demo.classList.add('is-cart');
        ph.textContent = t('notes_ai_placeholder_shopping');
        await step(900);
        await tapOn(tabMeal);
        demo.classList.replace('is-cart', 'is-meal');
        ph.textContent = t('home_note_meal_ph');
        await step(900);
        // תחילת השם: המילה הראשונה (3-10 אותיות), ובלי רווחים (יפנית, סינית, תאית) - 4 התווים הראשונים
        const name = Array.from(t('nm_demo_saved_2'));
        const sp = name.indexOf(' ');
        const n = sp >= 3 && sp <= 10 ? sp : Math.min(name.length, 4);
        demo.classList.add('is-typing');
        for (let i = 1; i <= n; i++) {
            typed.textContent = name.slice(0, i).join('');
            await step(160);
        }
        demo.classList.add('show-sugg');
        await step(1100);
        await tapOn(stage.querySelector('.qna-sugg'));
        demo.classList.add('is-picked');
        await step(250);
        demo.classList.remove('show-sugg', 'is-typing', 'is-picked');
        typed.textContent = '';
        demo.classList.add('show-toast');
        await step(2400);
    } catch { /* ה-ⓘ נסגר באמצע */ }
    if (run === qnaDemoRun) qnaDemoReset(demo);
}

// 📝🛒 הכפתור הקטן ליד הפוקוס: תפריט קטן - פתקים / רשימת קניות (לפי בקשה מפורשת, 2026-10-20)
function toggleHomeListsMenu(e) {
    if (e) e.stopPropagation();
    const menu = document.getElementById('home-lists-menu');
    const btn = document.getElementById('btn-home-lists');
    if (!menu || !btn) return;
    const open = menu.classList.contains('hidden');
    menu.classList.toggle('hidden', !open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { const first = menu.querySelector('button:not(.hidden)'); if (first) first.focus({ preventScroll: true }); }
}
function closeHomeListsMenu() {
    const menu = document.getElementById('home-lists-menu');
    if (menu && !menu.classList.contains('hidden')) { menu.classList.add('hidden'); document.getElementById('btn-home-lists')?.setAttribute('aria-expanded', 'false'); }
}
function openHomeList(which) {
    closeHomeListsMenu();
    navigateFromMenu('my-center-section', ['shopping', 'work', 'links', 'keep'].includes(which) ? which : 'notes');
}
// 📝🛒 בחירתה 6 (2026-12-26): "פתקים" ו"קניות" הם שני כפתורים עם שם בראש מסך הבית. אייקון הרשימות נשאר רק כשיש בתפריט
// שלו עוד משהו (משימות לעבודה / קישורים / אהבתי, שמרתי), וכשאין מקום ליד ☰ שני הכפתורים מציגים רק את הציור
function homeListsSync() {
    const btn = document.getElementById('btn-home-lists');
    if (!btn) return;
    const any = !!document.querySelector('#home-lists-menu > button:not(.hidden)');
    if (btn.classList.contains('hidden') === !any) return;
    btn.classList.toggle('hidden', !any);
    if (!any) closeHomeListsMenu();
}
// 📝🛒 מאז בחירתה 2026-12-26 (עיצוב 3) "פתק" ו"קניות" הן לשוניות מעל שורת הכתיבה, אז בראש המסך נשאר רק אייקון הרשימות
// (כמו בציור של עיצוב 3): הפתקים והקניות בתוך התפריט שלו, ליד משימות לעבודה / קישורים / אהבתי, שמרתי.
// (עד אז היו שלוש דרגות לפי המקום ליד ☰ - שני כפתורים עם שם / רק ציורים / בתוך האייקון; הכפתורים נשארו בקוד, מוסתרים)
function homeToolsFit() {
    const tools = document.querySelector('.home-top-tools');
    if (!tools) return;
    tools.classList.remove('pills-compact');
    tools.querySelectorAll('.home-pill-btn').forEach(b => b.classList.add('hidden'));
    document.querySelectorAll('#home-lists-menu > .home-lists-main').forEach(b => b.classList.remove('hidden'));
    homeListsSync();
}
(function homeToolsWatch() {
    const menu = document.getElementById('home-lists-menu');
    const tools = document.querySelector('.home-top-tools');
    if (!menu || !tools) return;
    homeListsSync();
    new MutationObserver(homeListsSync).observe(menu, { subtree: true, attributes: true, attributeFilter: ['class'] });
    let raf = 0;
    const fit = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(homeToolsFit); };
    if (typeof ResizeObserver === 'function') new ResizeObserver(fit).observe(tools);
    window.addEventListener('resize', fit);
})();
document.addEventListener('click', e => { if (!e.target.closest || !e.target.closest('#home-lists-menu, #btn-home-lists')) closeHomeListsMenu(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeHomeListsMenu(); });
