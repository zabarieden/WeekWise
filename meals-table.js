// --- 🍽️ מעקב ארוחות יומי כטבלה (בחירה 8 שלה, 2026-12-16: "צריך לסדר את הארוחות היומי שלא יראה ככה שתהיה טבלה מסודרת
// יותר"): שורה לכל ארוחה - מה אכלתי · קלוריות · חלבון, ולמטה הסכום של היום. השורות האמיתיות (.meal-row) נשארות בדף כמו
// שהן (מוסתרות): נגיעה בשורה בטבלה מעבירה את השורה האמיתית לחלון קטן (#modal-meal-edit), וכשהחלון נסגר - בכל דרך
// (סגירה, שמירה, חלון אחר שנפתח מעליו כמו "ארוחה קבועה" או 🔍) - היא חוזרת בדיוק למקום שלה. כך השמירה, ההשלמה של
// הקלוריות, הארוחות הקבועות, "שכפול מיום קודם" ו"חוזר כל יום" עובדים על אותן שורות בלי שינוי ---
let mtEditRow = null, mtMark = null, mtSig = '', mtTpl = null;
// ➕ בקשתה 2026-12-16: "אם אוכלים יותר זה פשוט מוסיף שורה ככה זה יהיה מסודר... עד 200 שורות ביום" - "הוספת שורה" מתחת לטבלה
// פותחת שורה נוספת (meal_type = add_1, add_2…, התווית "פריט N"). גם הוספה מהירה כשכל השורות מלאות נכנסת לשורה חדשה
// (getTodayEmptyMealSlot), במקום להתחבר לנשנוש האחרון. + "PDF" מעל הטבלה - הארוחות של היום כדף להדפסה / שמירה
const MT_MAX_ROWS = 200;
function mtEsc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function mtBox() { return document.querySelector('#nutrition-section .meals-container'); }
function mtMenuMode() { return typeof fdMenuModeActive === 'function' && fdMenuModeActive(); }
function mtExtraLabel(n) { return t('meal_label_more').replace('{n}', n); }
// השורות לפי הסדר בדף; שורה שנמצאת עכשיו בחלון נספרת במקום שלה (הסימן שהשאירה). בתפריט הקבוע ("חוזר כל יום") אין שורות נוספות,
// ו"כמה ארוחות / נשנושים להציג" קובע את השורות שלו. ביום רגיל ("מנה 1, מנה 2…") כל השורות משמשות, גם אלה שההגדרה מסתירה
function mtList() {
    const box = mtBox();
    if (!box) return [];
    const out = [], menu = mtMenuMode();
    box.childNodes.forEach(n => {
        const r = n === mtMark ? mtEditRow : n;
        if (r && r.nodeType === 1 && r.classList.contains('meal-row') && !(menu && (r.dataset.extra || r.classList.contains('hidden')))) out.push(r);
    });
    return out;
}
function mtVals(r) {
    const v = sel => ((r.querySelector(sel) || {}).value || '').trim();
    const label = r.dataset.extra ? mtExtraLabel(r.dataset.extra) : ((r.querySelector('.meal-label') || {}).textContent || '').trim();
    return { key: r.dataset.meal, label, food: v('.food-input'), kcal: v('.calories-input'), prot: v('.protein-input'), miss: !!r.querySelector('.ff-missing .ff-miss') };
}
function mtFilled(x) { return !!(x.food || x.kcal || x.prot); }
function mtDishLabel(n) { return typeof mealDishLabel === 'function' ? mealDishLabel(n) : t('meal_label_dish').replace('{n}', n); }
// 🍽️ בקשתה 2026-12-16: "2 פיתה זה לא נשנוש, למחוק את הארוחות ונשנושים ופשוט לרשום מנה... לפי סדר כרונולוגי שרשמתי" -
// בטבלה רק השורות שמולאו, לפי הזמן שנרשמו (data-at: created_at מהשמירה, או הרגע שהשורה מולאה כאן), עם "מנה 1, מנה 2…".
// השורות הריקות לא מוצגות - "הוספת שורה" פותחת את הפנויה הבאה. בתפריט הקבוע ("חוזר כל יום") הכול נשאר לפי הארוחות
function mtRows() {
    const items = mtList().map((r, i) => ({ r, i, v: mtVals(r) }));
    if (mtMenuMode()) return items;
    const now = Date.now();
    items.forEach(o => { if (mtFilled(o.v)) { if (!o.r.dataset.at) o.r.dataset.at = String(now); } else delete o.r.dataset.at; });
    const filled = items.filter(o => mtFilled(o.v)).sort((a, b) => (Number(a.r.dataset.at) || 0) - (Number(b.r.dataset.at) || 0) || a.i - b.i);
    filled.forEach((o, k) => { o.v.label = mtDishLabel(k + 1); });
    return filled;
}
// התווית של שורה (לכותרת החלון): שורה ממולאת - המקום שלה; שורה ריקה - המנה הבאה
function mtLabelOf(row) {
    const rows = mtRows();
    const hit = rows.find(o => o.r === row);
    if (hit) return hit.v.label;
    return mtMenuMode() ? mtVals(row).label : mtDishLabel(rows.length + 1);
}
function mtRender(force) {
    const tb = document.getElementById('meals-table');
    if (!tb) return;
    const menu = mtMenuMode();
    // בתפריט הקבוע השורות הנוספות של היום יוצאות מהטופס (כשהוא נסגר - הטעינה של היום מחזירה אותן)
    if (menu) {
        const extra = [...document.querySelectorAll('.meal-row[data-extra]')].filter(r => r !== mtEditRow);
        if (extra.length) { extra.forEach(r => r.remove()); if (typeof fdUpdateMenuTotal === 'function') fdUpdateMenuTotal(); }
    }
    const list = mtRows().map(o => ({ ...o.v, time: menu ? '' : mtTimeOf(o.r) }));
    const sig = (typeof currentLang !== 'undefined' ? currentLang : '') + '|' + menu + '|' + JSON.stringify(list);
    if (!force && sig === mtSig) return;
    mtSig = sig;
    let k = 0, p = 0;
    list.forEach(x => { k += parseInt(x.kcal, 10) || 0; p += parseFloat(x.prot) || 0; });
    const num = v => v ? `<bdi dir="ltr">${mtEsc(v)}</bdi>` : '<span class="mt-dash" aria-hidden="true">–</span>';
    const fmt = n => Math.round(n).toLocaleString('en-US');
    // תווית ארוכה (למשל "Snack 4" בשפות עם מילה ארוכה) נשברת רק במסך צר; קצרה - תמיד בשורה אחת
    tb.innerHTML = `<thead><tr><th scope="col" aria-label="${mtEsc(t('meal_tbl_meal'))}"></th><th scope="col">${mtEsc(t('meal_tbl_food'))}</th><th scope="col" class="mt-n">${mtEsc(t('meal_tbl_kcal'))}</th><th scope="col" class="mt-n">${mtEsc(t('meal_tbl_prot'))}</th></tr></thead>`
        + `<tbody>${list.map(x => `<tr class="mt-row${x.food || x.kcal ? '' : ' is-empty'}" data-mt="${mtEsc(x.key)}" tabindex="0" role="button" aria-label="${mtEsc(x.label + (x.food ? ': ' + x.food : ''))}"><th scope="row" class="mt-lbl${x.label.length > 10 ? ' is-long' : ''}">${mtEsc(x.label)}${x.time ? `<span class="mt-time"><bdi dir="ltr">${mtEsc(x.time)}</bdi></span>` : ''}</th><td class="mt-food">${x.food ? mtEsc(x.food) : `<span class="mt-add">＋ ${mtEsc(t('meal_tbl_add'))}</span>`}</td><td class="mt-n">${num(x.kcal)}${x.miss ? '<i class="mt-miss" aria-hidden="true"></i>' : ''}</td><td class="mt-n">${num(x.prot)}</td></tr>`).join('')}`
        + (menu ? '' : `<tr class="mt-addrow"><td colspan="4"><button type="button" class="mt-addrow-btn" data-mt-add>＋ ${mtEsc(t('meal_tbl_add_row'))}</button></td></tr>`) + `</tbody>`
        + `<tfoot><tr><th scope="row">${mtEsc(t('meal_tbl_total'))}</th><td></td><td class="mt-n"><bdi dir="ltr">${fmt(k)}</bdi></td><td class="mt-n"><bdi dir="ltr">${fmt(p)}</bdi></td></tr></tfoot>`;
}
// 🕐 בקשתה 2026-12-17: "שתהיה השעה שלהם פה רק פה לא בשגרה שלי שאדע מתי אכלתי" - ליד "מנה N" השעה שבה נרשמה
// (created_at מהשמירה, או הרגע שמולאה כאן - גם מהעוזר, מהשכפול ומ"עוד פעם עכשיו"). רק בטבלה הזאת ובדף ה-PDF שלה
function mtTimeOf(row) {
    const at = Number(row && row.dataset.at) || 0;
    if (!at) return '';
    try { return new Date(at).toLocaleTimeString(typeof currentLang !== 'undefined' ? currentLang : undefined, { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; }
}
// שורה פנויה להוספה: קודם שורה ריקה מהשורות שכבר בדף, ורק אחר כך שורה נוספת חדשה (עד 200 ביום)
function mtFreeRow(skip) {
    const free = mtList().find(r => r !== skip && r !== mtEditRow && !mtFilled(mtVals(r)));
    if (free) return free;
    if (mtList().length >= MT_MAX_ROWS) return null;
    const max = Math.max(0, ...[...document.querySelectorAll('.meal-row[data-extra]')].map(r => Number(r.dataset.extra) || 0));
    return mtMakeRow('add_' + (max + 1));
}
function mtFillRow(row, food, kcal, prot, at) {
    row.querySelector('.food-input').value = food || '';
    row.querySelector('.calories-input').value = kcal === 0 || kcal ? kcal : '';
    row.querySelector('.protein-input').value = prot === 0 || prot ? prot : '';
    row.dataset.at = String(at);
    row.dataset.touched = 'true';
}
// ➕ בקשתה 2026-12-17: "שיהיה אפשר להוסיף כפול זה כאילו עוד פעם אותו דבר להיום - לדוגמא עכשיו אני רוצה קפה" -
// בחלון של מנה: "＋ עוד פעם עכשיו" מוסיף את אותו דבר כשורה חדשה עם השעה של עכשיו, ושומר
function mtAgainNow() {
    const src = mtEditRow;
    if (!src || mtMenuMode()) return;
    const v = mtVals(src);
    if (!mtFilled(v)) return;
    closeModal('modal-meal-edit');
    if (mtEditRow) mtRestore();
    const row = mtFreeRow(src);
    if (!row) { showAppToast(t('meal_tbl_max').replace('{n}', MT_MAX_ROWS), 'error'); return; }
    mtFillRow(row, v.food, v.kcal, v.prot, Date.now());
    mtRender(true);
    if (typeof updateLiveCaloriesToday === 'function') updateLiveCaloriesToday();
    document.getElementById('btn-save-nutrition')?.click();
}
// 📋 בקשתה 2026-12-17: "או שכפול מהיום הקודם או כמה דברים לבחור מהיום הקודם... ואז בוחרים ויש ממש אפשר ללחוץ על כמה" -
// "שכפול התפריט מיום קודם" פותח חלון: היום האחרון שנרשם בו משהו (‹ › ליום אחר, עד 60 יום אחורה), נגיעה בפריטים בוחרת
// כמה שרוצים. בלי בחירה הכפתור משכפל את כל היום. הפריטים נכנסים כשורות חדשות (לא דורסים את מה שכבר נרשם) ונשמרים מיד
// 🗂️ בקשתה 2026-12-17 (סבב 2): "ליד שכפל יום קודם עוד טאב של לבחור כמה פריטים... שיהיה יפה יותר ויותר מסודר" + "אהבתי
// שאפשר לבחור יום" - שני כפתורים מתחת לתאריך: "שכפול יום קודם" (mode 'all': רואים את היום ומשכפלים הכל) ו"בחירת פריטים"
// (mode 'pick': אותו יום מסודר לפי חלקי היום - בוקר / צהריים / אחר הצהריים / ערב - עם השעה והקלוריות, "בחירת הכל").
// בשניהם ‹ › בוחרים יום
let mcDays = [], mcIdx = 0, mcMode = 'all';
const mcSel = new Set();
async function mcOpen(mode) {
    mcMode = mode === 'pick' ? 'pick' : 'all';
    if (typeof supabaseClient === 'undefined' || !supabaseClient || mtMenuMode()) return;
    const cur = (document.getElementById('selected-date') || {}).value;
    if (!cur) return;
    const from = new Date(cur + 'T00:00:00'); from.setDate(from.getDate() - 60);
    const fromStr = typeof getLocalDateString === 'function' ? getLocalDateString(from) : from.toISOString().slice(0, 10);
    const { data, error } = await supabaseClient.from('calorie_tracker').select('date, meal_type, food_description, calories, protein_grams, created_at')
        .eq('user_id', currentUserId).lt('date', cur).gte('date', fromStr).order('date', { ascending: false }).limit(2000);
    if (error) { showAppToast(t('nutrition_copy_not_found'), 'error'); return; }
    const by = new Map();
    (data || []).forEach(it => {
        if (/^nm_/.test(it.meal_type || '') || !(String(it.food_description || '').trim() || Number(it.calories))) return;
        if (!by.has(it.date)) by.set(it.date, []);
        by.get(it.date).push(it);
    });
    const sortDay = list => typeof mealDaySorted === 'function' ? mealDaySorted(list) : list.sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
    mcDays = [...by.keys()].sort().reverse().map(date => ({ date, items: sortDay(by.get(date)) }));
    if (!mcDays.length) { showAppToast(t('nutrition_copy_not_found'), 'error'); return; }
    mcIdx = 0; mcSel.clear();
    mcRender();
    openModal('modal-meal-copy');
}
function mcRender() {
    const day = mcDays[mcIdx], list = document.getElementById('mc-list');
    if (!day || !list) return;
    const lang = typeof currentLang !== 'undefined' ? currentLang : undefined;
    const lbl = document.getElementById('mc-day-label');
    if (lbl) lbl.textContent = new Date(day.date + 'T00:00:00').toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long' });
    document.querySelectorAll('#modal-meal-copy [data-mc-nav]').forEach(b => {
        b.disabled = b.dataset.mcNav === 'older' ? mcIdx >= mcDays.length - 1 : mcIdx <= 0;
    });
    const pick = mcMode === 'pick';
    const ttl = document.getElementById('mc-title');
    if (ttl) ttl.textContent = t(pick ? 'meal_copy_pick_btn' : 'meal_copy_day_btn');
    const kcalTxt = n => `<bdi dir="ltr">${Math.round(n).toLocaleString('en-US')}</bdi> ${mtEsc(t('meal_tbl_kcal'))}`;
    // חלקי היום לפי השעה שבה נרשם כל פריט (כמו "לפי חלקי היום" בבלוקים: עד 12 בוקר, עד 15 צהריים, עד 18 אחר הצהריים, ואחר כך ערב)
    const GROUPS = [['morning', 'routine_block_morning'], ['noon', 'routine_block_noon'], ['afternoon', 'routine_block_afternoon'], ['evening', 'routine_block_evening']];
    const partOf = it => {
        const d = it.created_at ? new Date(it.created_at) : null;
        const h = d && !isNaN(d) ? d.getHours() : 12;
        return h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 15 ? 'noon' : h >= 15 && h < 18 ? 'afternoon' : 'evening';
    };
    const timeOf = it => {
        const d = it.created_at ? new Date(it.created_at) : null;
        if (!d || isNaN(d)) return '';
        try { return d.toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; }
    };
    const row = (it, i) => {
        const on = mcSel.has(i), kc = Number(it.calories) || 0, tm = timeOf(it);
        // בסוף השורה: הקלוריות, ומתחתן השעה בקטן - כך לשם של המנה נשאר כמה שיותר מקום (גם בשפות עם מילים ארוכות)
        const inner = `${pick ? '<span class="mc-box" aria-hidden="true"></span>' : ''}<span class="mc-food">${mtEsc(it.food_description || '–')}</span><span class="mc-meta">${kc ? `<span class="mc-kc">${kcalTxt(kc)}</span>` : ''}${tm ? `<span class="mc-time"><bdi dir="ltr">${mtEsc(tm)}</bdi></span>` : ''}</span>`;
        return pick
            ? `<button type="button" class="mc-item${on ? ' on' : ''}" role="checkbox" aria-checked="${on}" data-mc-i="${i}">${inner}</button>`
            : `<div class="mc-item is-view" role="listitem">${inner}</div>`;
    };
    const parts = new Map(GROUPS.map(([k]) => [k, []]));
    day.items.forEach((it, i) => parts.get(partOf(it)).push([it, i]));
    list.setAttribute('role', pick ? 'group' : 'list');
    list.innerHTML = GROUPS.filter(([k]) => parts.get(k).length).map(([k, key]) => {
        const items = parts.get(k);
        return `<section class="mc-group"><h4 class="mc-group-h"><span>${mtEsc(t(key))}</span><span class="mc-group-n"><bdi dir="ltr">${items.length}</bdi></span></h4><div class="mc-group-list">${items.map(([it, i]) => row(it, i)).join('')}</div></section>`;
    }).join('');
    // שורה קטנה מעל הרשימה: בבחירה - "בחירת הכל / ניקוי" + כמה נבחרו וכמה קלוריות; בשכפול - הסכום של היום
    const bar = document.getElementById('mc-bar');
    const sum = arr => arr.reduce((s, it) => s + (Number(it.calories) || 0), 0);
    if (bar) {
        if (pick) {
            const all = mcSel.size === day.items.length;
            const chosen = day.items.filter((_, i) => mcSel.has(i));
            bar.innerHTML = `<button type="button" class="mc-all-btn" data-mc-all>${mtEsc(t(all ? 'meal_copy_clear' : 'meal_copy_select_all'))}</button><span class="mc-bar-sum">${mtEsc(t('routine_blocks_picked').replace('{n}', mcSel.size))}${mcSel.size ? ` · ${kcalTxt(sum(chosen))}` : ''}</span>`;
        } else {
            bar.innerHTML = `<span class="mc-bar-sum">${mtEsc(t('meal_tbl_total'))} · ${kcalTxt(sum(day.items))}</span>`;
        }
    }
    const go = document.getElementById('mc-go');
    if (go) {
        go.textContent = pick ? t('meal_copy_some').replace('{n}', mcSel.size) : t('meal_copy_all').replace('{n}', day.items.length);
        go.disabled = pick && !mcSel.size;
    }
}
function mcCopy() {
    const day = mcDays[mcIdx];
    if (!day) return;
    const pick = mcMode === 'pick' ? day.items.filter((_, i) => mcSel.has(i)) : day.items;
    if (!pick.length) return;
    closeModal('modal-meal-copy');
    const stamp = Date.now();
    let n = 0;
    for (const it of pick) {
        const row = mtFreeRow();
        if (!row) { showAppToast(t('meal_tbl_max').replace('{n}', MT_MAX_ROWS), 'error'); break; }
        mtFillRow(row, it.food_description, it.calories, it.protein_grams, stamp + n);
        n++;
    }
    mtRender(true);
    if (typeof updateLiveCaloriesToday === 'function') updateLiveCaloriesToday();
    if (n) document.getElementById('btn-save-nutrition')?.click();
}
(function mcInit() {
    const m = document.getElementById('modal-meal-copy');
    if (!m) return;
    document.getElementById('btn-copy-pick')?.addEventListener('click', () => mcOpen('pick'));
    m.addEventListener('click', e => {
        const it = e.target.closest('[data-mc-i]');
        if (it) { const i = Number(it.dataset.mcI); if (mcSel.has(i)) mcSel.delete(i); else mcSel.add(i); mcRender(); return; }
        if (e.target.closest('[data-mc-all]')) {
            const day = mcDays[mcIdx];
            if (day) { if (mcSel.size === day.items.length) mcSel.clear(); else day.items.forEach((_, i) => mcSel.add(i)); mcRender(); }
            return;
        }
        const nav = e.target.closest('[data-mc-nav]');
        if (nav && !nav.disabled) { mcIdx += nav.dataset.mcNav === 'older' ? 1 : -1; mcSel.clear(); mcRender(); }
    });
})();
// ➕ שורה נוספת: עותק נקי של שורת נשנוש (נלקח כשהדף נטען, לפני שמשהו מולא) עם אותם שדות וכפתורים
function mtMakeRow(key) {
    const n = typeof mealExtraNum === 'function' ? mealExtraNum(key) : 0;
    const box = mtBox();
    if (!n || !box || !mtTpl) return null;
    const had = document.querySelector(`.meal-row[data-meal="${CSS.escape(key)}"]`);
    if (had) return had;
    const row = mtTpl.cloneNode(true);
    row.dataset.meal = key;
    row.dataset.extra = String(n);
    const lbl = row.querySelector('.meal-label');
    if (lbl) { lbl.removeAttribute('data-i18n'); lbl.textContent = mtExtraLabel(n); }
    const trig = row.querySelector('.preset-select-trigger');
    if (trig) trig.setAttribute('data-category', 'all');
    const food = row.querySelector('.food-input'), kc = row.querySelector('.calories-input'), pr = row.querySelector('.protein-input');
    if (food) { food.setAttribute('data-i18n-placeholder', 'food_input_placeholder'); food.placeholder = t('food_input_placeholder'); }
    // אותם מאזינים שהשורות הקבועות מקבלות בטעינה: הסכום החי, "נגעו בשורה" (ההגנה בשמירה), והערך לפני עריכה (השלמת הקלוריות)
    [kc, pr].forEach(i => i && i.addEventListener('input', () => { if (typeof updateLiveCaloriesToday === 'function') updateLiveCaloriesToday(); }));
    [food, kc, pr].forEach(i => i && i.addEventListener('input', () => { row.dataset.touched = 'true'; }));
    if (food) food.addEventListener('focus', () => { food.dataset.valueBeforeEdit = food.value.trim(); });
    // אחרי השורה הנוספת האחרונה לפי המספר (ולא לפני שורה שנמצאת עכשיו בחלון)
    const after = [...box.querySelectorAll('.meal-row[data-extra]')].filter(r => Number(r.dataset.extra) < n).pop();
    if (after) after.after(row); else box.appendChild(row);
    return row;
}
// אחרי טעינה של יום: השורות הנוספות נבנות מחדש בדיוק לפי מה שנשמר (שורה שנפתחה ולא נשמרה - נעלמת, כמו כל טופס שנטען מחדש)
function mtSyncExtraRows(items) {
    if (mtEditRow && mtEditRow.dataset.extra) { if (typeof closeModal === 'function') closeModal('modal-meal-edit'); mtRestore(); }
    document.querySelectorAll('.meal-row[data-extra]').forEach(r => r.remove());
    (items || []).map(it => it.meal_type).filter(mt => typeof mealExtraNum === 'function' && mealExtraNum(mt))
        .sort((a, b) => mealExtraNum(a) - mealExtraNum(b))
        .forEach(mt => { const r = mtMakeRow(mt); if (r) r.dataset.saved = '1'; });
    mtRender(true);
}
// הוספה מהירה (העוזר, ארוחה קבועה, צילום) כשכל השורות של היום מלאות: המפתח הבא, עד 200 שורות ביום
function mtNextExtraKey(used, visibleCount) {
    let max = 0, cnt = 0;
    (used || []).forEach(mt => { const n = mealExtraNum(mt); if (n) { cnt++; if (n > max) max = n; } });
    if ((visibleCount || 0) + cnt >= MT_MAX_ROWS) return null;
    return 'add_' + (max + 1);
}
function mtAddRow() {
    if (mtMenuMode()) return;
    // קודם שורה פנויה מהשורות שכבר בדף (הן מוסתרות בטבלה כשהן ריקות), ורק אחר כך שורה חדשה
    const free = mtList().find(r => !mtFilled(mtVals(r)));
    if (free) { mtOpen(free.dataset.meal); return; }
    if (mtList().length >= MT_MAX_ROWS) { showAppToast(t('meal_tbl_max').replace('{n}', MT_MAX_ROWS), 'error'); return; }
    const max = Math.max(0, ...[...document.querySelectorAll('.meal-row[data-extra]')].map(r => Number(r.dataset.extra) || 0));
    const row = mtMakeRow('add_' + (max + 1));
    if (!row) return;
    mtRender(true);
    mtOpen(row.dataset.meal);
}
// 📄 הארוחות של היום כדף PDF (אותו חלון הדפסה כמו שאר הדפים באפליקציה - share-cards.js)
function mtPdf() {
    const rows = mtRows().map(o => ({ ...o.v, time: mtMenuMode() ? '' : mtTimeOf(o.r) })).filter(mtFilled);
    if (!rows.length) { showAppToast(t('meal_tbl_pdf_empty')); return; }
    if (typeof scPrintPage !== 'function') return;
    const dv = (document.getElementById('selected-date') || {}).value || '';
    const d = dv ? new Date(dv + 'T00:00:00') : new Date();
    const sub = d.toLocaleDateString(typeof currentLang !== 'undefined' ? currentLang : undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    let k = 0, p = 0;
    rows.forEach(x => { k += parseInt(x.kcal, 10) || 0; p += parseFloat(x.prot) || 0; });
    const fmt = n => Math.round(n * 10) / 10;
    const n = v => v ? `<bdi dir="ltr">${mtEsc(v)}</bdi>` : '<span class="muted">–</span>';
    const body = `<table class="mt-p"><thead><tr><th></th><th>${mtEsc(t('meal_tbl_food'))}</th><th class="n">${mtEsc(t('meal_tbl_kcal'))}</th><th class="n">${mtEsc(t('meal_tbl_prot'))}</th></tr></thead><tbody>`
        + rows.map(x => `<tr><td class="l">${mtEsc(x.label)}${x.time ? `<br><span class="muted"><bdi dir="ltr">${mtEsc(x.time)}</bdi></span>` : ''}</td><td>${x.food ? mtEsc(x.food) : '<span class="muted">–</span>'}</td><td class="n">${n(x.kcal)}</td><td class="n">${n(x.prot)}</td></tr>`).join('')
        + `</tbody><tfoot><tr><td class="l">${mtEsc(t('meal_tbl_total'))}</td><td></td><td class="n"><bdi dir="ltr">${fmt(k).toLocaleString('en-US')}</bdi></td><td class="n"><bdi dir="ltr">${fmt(p).toLocaleString('en-US')}</bdi></td></tr></tfoot></table>`;
    scPrintPage(() => ({
        title: t('meal_tbl_food'), sub, body,
        css: `.mt-p td { overflow-wrap: anywhere; } .mt-p .l { white-space: nowrap; font-weight: 600; color: #4c3b63; width: 1%; padding-inline-end: 14px; }
            .mt-p .n { text-align: center; white-space: nowrap; width: 1%; padding-inline: 10px; }
            .mt-p tfoot td { border-top: 2px solid #efe3fb; border-bottom: none; font-weight: 700; color: #7c3aed; }`,
    }));
}
function mtOpen(key) {
    if (mtEditRow) mtRestore();
    const box = mtBox();
    const row = box && box.querySelector(`.meal-row[data-meal="${CSS.escape(key)}"]`);
    const slot = document.getElementById('meal-edit-slot');
    if (!row || !slot) return;
    // כותרות קטנות לשדות המספרים (בחלון בלבד; data-i18n - מתחלפות עם השפה)
    const wrap = row.querySelector('.meal-inputs-wrap');
    if (wrap && !wrap.querySelector('.mt-cap')) {
        const cap = (cls, key, before) => { const s = document.createElement('span'); s.className = 'mt-cap ' + cls; s.dataset.i18n = key; s.textContent = t(key); s.setAttribute('aria-hidden', 'true'); if (before) wrap.insertBefore(s, before); };
        cap('is-k', 'meal_tbl_kcal', wrap.querySelector('.calories-input'));
        cap('is-p', 'meal_tbl_prot', wrap.querySelector('.protein-input'));
    }
    mtMark = document.createComment('meal-row');
    row.before(mtMark);
    // שורה שההגדרה "כמה ארוחות להציג" מסתירה - נראית בחלון, והסימון חוזר כשהיא חוזרת למקום
    if (row.classList.contains('hidden')) { row.classList.remove('hidden'); row.dataset.mtHid = '1'; }
    slot.appendChild(row);
    mtEditRow = row;
    const filled = mtFilled(mtVals(row)), tm = filled && !mtMenuMode() ? mtTimeOf(row) : '';
    document.getElementById('meal-edit-title').textContent = mtLabelOf(row) + (tm ? ' · ' + tm : '');
    const again = document.getElementById('mt-again-btn');
    if (again) again.classList.toggle('hidden', !filled || mtMenuMode());
    openModal('modal-meal-edit');
    if (!mtVals(row).food) setTimeout(() => { const f = row.querySelector('.food-input'); if (f && mtEditRow === row) f.focus(); }, 280);
}
// השורה חוזרת למקום שלה (ואם הסימן נעלם מסיבה כלשהי - לסוף הרשימה, כדי שאף פעם לא תלך לאיבוד)
function mtRestore() {
    const row = mtEditRow, mark = mtMark;
    mtEditRow = null; mtMark = null;
    if (row) {
        if (mark && mark.parentNode) mark.replaceWith(row);
        else { const box = mtBox(); if (box) box.appendChild(row); }
        if (row.dataset.mtHid) { delete row.dataset.mtHid; row.classList.add('hidden'); }
        // ➕ שורה נוספת שנפתחה ונסגרה ריקה (ועוד לא נשמרה) - לא נשארת בטבלה
        if (row.dataset.extra && !row.dataset.saved && !mtVals(row).food && !mtVals(row).kcal && !mtVals(row).prot) row.remove();
    } else if (mark && mark.parentNode) mark.remove();
    mtRender(true);
}
// "שמירה" בחלון = אותה שמירה כמו הכפתור הגדול. קודם יוצאים מהשדה (כדי שהקלוריות יחושבו), ומחכים להערכה שרצה ברקע
async function mtSave() {
    const row = mtEditRow;
    if (document.activeElement && row && row.contains(document.activeElement)) document.activeElement.blur();
    for (let i = 0; row && i < 40 && row.querySelector('.ai-estimating'); i++) await new Promise(r => setTimeout(r, 200));
    closeModal('modal-meal-edit');
    if (mtEditRow) mtRestore();
    document.getElementById('btn-save-nutrition')?.click();
}
(function mtInit() {
    const box = mtBox(), tb = document.getElementById('meals-table'), modal = document.getElementById('modal-meal-edit');
    if (!box || !tb || !modal) return;
    box.classList.add('mt-on');
    // התבנית לשורה נוספת - עותק של שורת הנשנוש האחרונה עכשיו, לפני שמשהו מולא בה
    const src = box.querySelector('.meal-row[data-meal="snack_extra3"]') || box.querySelector('.meal-row:last-of-type');
    if (src) {
        mtTpl = src.cloneNode(true);
        mtTpl.classList.remove('hidden');
        ['touched', 'saved', 'fdItem'].forEach(k => delete mtTpl.dataset[k]);
        mtTpl.querySelectorAll('input').forEach(i => { i.value = ''; i.removeAttribute('value'); });
        mtTpl.querySelectorAll('.mt-cap, .ff-missing').forEach(x => x.remove());
    }
    tb.addEventListener('click', e => {
        if (e.target.closest('[data-mt-add]')) { mtAddRow(); return; }
        const r = e.target.closest('.mt-row'); if (r) mtOpen(r.dataset.mt);
    });
    tb.addEventListener('keydown', e => { const r = e.target.closest('.mt-row'); if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); mtOpen(r.dataset.mt); } });
    new MutationObserver(() => { if (!modal.classList.contains('open') && mtEditRow) mtRestore(); }).observe(modal, { attributes: true, attributeFilter: ['class'] });
    // הערכים מתמלאים מהרבה מקומות (טעינה, שכפול, ארוחה קבועה, העוזר, NOT10 Nourish+) - הטבלה מתעדכנת כשהיא על המסך
    setInterval(() => { if (tb.offsetParent && document.visibilityState === 'visible') mtRender(); }, 500);
    document.addEventListener('input', e => { if (e.target.closest && e.target.closest('.meal-row')) mtRender(); });
    mtRender(true);
})();
