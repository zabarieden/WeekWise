// --- 🍽️ מעקב ארוחות יומי כטבלה (בחירה 8 שלה, 2026-12-16: "צריך לסדר את הארוחות היומי שלא יראה ככה שתהיה טבלה מסודרת
// יותר"): שורה לכל ארוחה - מה אכלתי · קלוריות · חלבון, ולמטה הסכום של היום. השורות האמיתיות (.meal-row) נשארות בדף כמו
// שהן (מוסתרות): נגיעה בשורה בטבלה מעבירה את השורה האמיתית לחלון קטן (#modal-meal-edit), וכשהחלון נסגר - בכל דרך
// (סגירה, שמירה, חלון אחר שנפתח מעליו כמו "ארוחה קבועה" או 🔍) - היא חוזרת בדיוק למקום שלה. כך השמירה, ההשלמה של
// הקלוריות, הארוחות הקבועות, "שכפול מיום קודם" ו"חוזר כל יום" עובדים על אותן שורות בלי שינוי ---
let mtEditRow = null, mtMark = null, mtSig = '';
function mtEsc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function mtBox() { return document.querySelector('#nutrition-section .meals-container'); }
// השורות לפי הסדר בדף; שורה שנמצאת עכשיו בחלון נספרת במקום שלה (הסימן שהשאירה)
function mtList() {
    const box = mtBox();
    if (!box) return [];
    const out = [];
    box.childNodes.forEach(n => {
        const r = n === mtMark ? mtEditRow : n;
        if (r && r.nodeType === 1 && r.classList.contains('meal-row') && !r.classList.contains('hidden')) out.push(r);
    });
    return out;
}
function mtVals(r) {
    const v = sel => ((r.querySelector(sel) || {}).value || '').trim();
    return { key: r.dataset.meal, label: ((r.querySelector('.meal-label') || {}).textContent || '').trim(), food: v('.food-input'), kcal: v('.calories-input'), prot: v('.protein-input'), miss: !!r.querySelector('.ff-missing .ff-miss') };
}
function mtRender(force) {
    const tb = document.getElementById('meals-table');
    if (!tb) return;
    const list = mtList().map(mtVals);
    const sig = (typeof currentLang !== 'undefined' ? currentLang : '') + '|' + JSON.stringify(list);
    if (!force && sig === mtSig) return;
    mtSig = sig;
    let k = 0, p = 0;
    list.forEach(x => { k += parseInt(x.kcal, 10) || 0; p += parseFloat(x.prot) || 0; });
    const num = v => v ? `<bdi dir="ltr">${mtEsc(v)}</bdi>` : '<span class="mt-dash" aria-hidden="true">–</span>';
    const fmt = n => Math.round(n).toLocaleString('en-US');
    tb.innerHTML = `<thead><tr><th scope="col" aria-label="${mtEsc(t('meal_tbl_meal'))}"></th><th scope="col">${mtEsc(t('meal_tbl_food'))}</th><th scope="col" class="mt-n">${mtEsc(t('meal_tbl_kcal'))}</th><th scope="col" class="mt-n">${mtEsc(t('meal_tbl_prot'))}</th></tr></thead>`
        + `<tbody>${list.map(x => `<tr class="mt-row${x.food || x.kcal ? '' : ' is-empty'}" data-mt="${mtEsc(x.key)}" tabindex="0" role="button" aria-label="${mtEsc(x.label + (x.food ? ': ' + x.food : ''))}"><th scope="row" class="mt-lbl">${mtEsc(x.label)}</th><td class="mt-food">${x.food ? mtEsc(x.food) : `<span class="mt-add">＋ ${mtEsc(t('meal_tbl_add'))}</span>`}</td><td class="mt-n">${num(x.kcal)}${x.miss ? '<i class="mt-miss" aria-hidden="true"></i>' : ''}</td><td class="mt-n">${num(x.prot)}</td></tr>`).join('')}</tbody>`
        + `<tfoot><tr><th scope="row">${mtEsc(t('meal_tbl_total'))}</th><td></td><td class="mt-n"><bdi dir="ltr">${fmt(k)}</bdi></td><td class="mt-n"><bdi dir="ltr">${fmt(p)}</bdi></td></tr></tfoot>`;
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
    slot.appendChild(row);
    mtEditRow = row;
    document.getElementById('meal-edit-title').textContent = mtVals(row).label;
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
    tb.addEventListener('click', e => { const r = e.target.closest('.mt-row'); if (r) mtOpen(r.dataset.mt); });
    tb.addEventListener('keydown', e => { const r = e.target.closest('.mt-row'); if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); mtOpen(r.dataset.mt); } });
    new MutationObserver(() => { if (!modal.classList.contains('open') && mtEditRow) mtRestore(); }).observe(modal, { attributes: true, attributeFilter: ['class'] });
    // הערכים מתמלאים מהרבה מקומות (טעינה, שכפול, ארוחה קבועה, העוזר, NOT10 Nourish+) - הטבלה מתעדכנת כשהיא על המסך
    setInterval(() => { if (tb.offsetParent && document.visibilityState === 'visible') mtRender(); }, 500);
    document.addEventListener('input', e => { if (e.target.closest && e.target.closest('.meal-row')) mtRender(); });
    mtRender(true);
})();
