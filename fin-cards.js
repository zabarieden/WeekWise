// ---------- 🏦 הכרטיסים שלי (בקשתה 2026-12-17: "באיזה כרטיס? שישמור רק את 4 הספרות האחרונות ... שהם יוכלו לראות כמה
// מקום יש להם כמו בבנק ... מתוך מסגרת של ככה וככה נשאר ככה וככה ... שהם יוכלו להוסיף ידנית במידה ואין כרטיס את ה-4 ספרות") ----------
// לכל הוצאה קבועה (recurring_expenses.card_last4) נשמרות רק 4 הספרות האחרונות של הכרטיס - אף פעם לא המספר המלא:
// "📷 מתמונות" קורא אותן לבד כשהן מופיעות, ואם לא - "+ כרטיס" בשורה, השדה בטופס, או השדה המשותף בחלון הייבוא.
// בטבלה payment_cards (שורה לכל כרטיס של המשתמש) - שם לא חובה ומסגרת אשראי שמקלידים ביד. בכרטיס "🏦 הכרטיסים שלי"
// רואים לכל כרטיס כמה נוצל ו"מתוך מסגרת של X נשארו Y": נספר מה שנשאר לשלם בתשלומים (כמו "נשארו" בשורה) והוראות
// הקבע הפעילות של החודש. לכולם, גם בלי פרימיום (מה שנוסף מ"📷 מתמונות" נשאר ומוצג)
// 🔒 כבוי עד שהטבלה payment_cards והעמודה card_last4 נוספו למסד והפונקציה scan-recurring-photo עלתה מחדש (מחכה לאישור שלה).
// כבוי: בלי הכרטיס "הכרטיסים שלי", בלי "+ כרטיס" בשורות ובלי השדות בטפסים, בלי השאלה בשאלות ותשובות ובלי הצעד בסיור
let FC_ON = false;
let fcCards = [];        // [{ id, last4, name, credit_limit }] של המשתמש הנוכחי
let fcCardsUid = null;
let fcEditing = null;    // 4 הספרות של הכרטיס שנערך בחלון (null = כרטיס חדש)
let fcPickId = null;     // ההוצאה הקבועה שבוחרים לה כרטיס

const FC_CARD_SVG = '<svg class="fc-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><line x1="2.5" y1="10" x2="21.5" y2="10"/><line x1="6" y1="15" x2="10" y2="15"/></svg>';

// ספרות בלבד, ורק 4 האחרונות (מספר מלא שהודבק נחתך מיד - לא נשמר בשום מקום)
function fcClean(v) { return String(v == null ? '' : v).replace(/\D/g, '').slice(-4); }
function fcValid(v) { return /^\d{4}$/.test(v || ''); }
// בשדות ה-4 ספרות (class="fc-digits"): הקלדה רגילה נעצרת ב-4, הדבקה של מספר ארוך משאירה את 4 האחרונות
document.addEventListener('input', e => {
    const el = e.target;
    if (!el || !el.classList || !el.classList.contains('fc-digits')) return;
    const d = String(el.value || '').replace(/\D/g, '');
    const v = d.length > 4 ? (String(e.inputType || '').startsWith('insertText') ? d.slice(0, 4) : d.slice(-4)) : d;
    if (v !== el.value) el.value = v;
});

function fcFmt(n) { return Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 }); }

// כשכבוי: השדות של 4 הספרות בטפסים מוסתרים (ריקים = בלי כרטיס)
function fcApplyOn() {
    ['recurring-card-input', 'recurring-import-card-input'].forEach(id => { const el = document.getElementById(id); if (el) el.classList.toggle('hidden', !FC_ON); });
    const card = document.getElementById('finance-cards-content')?.closest('.card');
    if (card) card.classList.toggle('hidden', !FC_ON);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fcApplyOn); else fcApplyOn();

async function fcLoad() {
    if (!FC_ON || !supabaseClient || !currentUserId) { fcCards = []; return; }
    if (fcCardsUid !== currentUserId) { fcCards = []; fcCardsUid = currentUserId; }
    try {
        const { data, error } = await supabaseClient.from('payment_cards').select('id, last4, name, credit_limit').eq('user_id', currentUserId).order('created_at', { ascending: true });
        if (!error) fcCards = data || [];
    } catch { /* בלי הטבלה - רק הכרטיסים שעל ההוצאות */ }
}

function fcCard(l4) { return fcCards.find(c => c.last4 === l4) || null; }
// כל הכרטיסים הידועים: מה ששמור ב"הכרטיסים שלי", ואחריו 4 ספרות שמופיעות רק על הוצאות
function fcKnown() {
    const out = fcCards.map(c => c.last4);
    (typeof cachedRecurringExpenses !== 'undefined' ? cachedRecurringExpenses : []).forEach(it => {
        if (fcValid(it.card_last4) && !out.includes(it.card_last4)) out.push(it.card_last4);
    });
    return out;
}
// "שם ••1234" (השם רק אם נבחר), עם <bdi> כדי שהנקודות יישארו לפני הספרות גם בעברית ובערבית
function fcLabelHtml(l4) {
    const c = fcCard(l4);
    return `${c && c.name ? `<bdi>${escapeHtmlForReport(c.name)}</bdi> ` : ''}<bdi class="fc-dig" dir="ltr">••${l4}</bdi>`;
}

// מה שנשאר לשלם בתשלום (בלי התשלום של החודש - כמו "תשלום X מתוך Y" ו"שולם" בשורה)
function fcInstallmentLeft(item, today) {
    if (!item.installment_total || isInstallmentFinished(item, today)) return 0;
    return Math.max(0, Number(item.amount) * (item.installment_total - liveInstallmentCurrent(item, today)));
}
function fcUsage(l4) {
    const today = getLocalDateString();
    let used = 0;
    cachedRecurringExpenses.forEach(it => {
        if (it.card_last4 !== l4 || !isRecurringExpenseActive(it)) return;
        if (it.installment_total) used += fcInstallmentLeft(it, today);
        else if (!it.is_paused) used += Number(it.amount) || 0;
    });
    return Math.round(used * 100) / 100;
}

function fcLine(key, vals) {
    let s = escapeHtmlForReport(t(key));
    Object.entries(vals).forEach(([k, v]) => { s = s.replace(`{${k}}`, () => v); });
    return s;
}

function fcItemHtml(l4) {
    const c = fcCard(l4);
    const used = fcUsage(l4);
    const lim = c && Number(c.credit_limit) > 0 ? Number(c.credit_limit) : null;
    const num = v => `<bdi>${fcFmt(v)}</bdi>`;
    const strong = v => `<b><bdi>${fcFmt(v)}</bdi></b>`;
    let line, pct = null, over = false;
    if (lim != null) {
        over = used > lim;
        line = over ? fcLine('fin_card_over_limit', { limit: num(lim), over: strong(used - lim) })
            : fcLine('fin_card_left_of_limit', { limit: num(lim), left: strong(lim - used) });
        pct = over ? 100 : Math.min(100, Math.max(0, used / lim * 100));
    } else {
        line = fcLine('fin_card_used', { used: strong(used) });
    }
    return `<div class="fc-item${over ? ' fc-over' : ''}" data-last4="${l4}">
        <div class="fc-head">
            <span class="fc-ic">${FC_CARD_SVG}</span>
            <span class="fc-name">${fcLabelHtml(l4)}</span>
            <button type="button" class="btn-edit-item" aria-label="${escapeHtmlForReport(t('edit_item_title'))}" onclick="fcEditOpen('${l4}')">${EDIT_ICON_SVG}</button>
        </div>
        <p class="fc-line">${line}</p>
        ${pct != null
            ? `<div class="fc-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><span style="width:${pct.toFixed(1)}%"></span></div>`
            : `<button type="button" class="fc-set-limit" onclick="fcEditOpen('${l4}', true)">${escapeHtmlForReport(t('fin_card_set_limit'))}</button>`}
    </div>`;
}

function fcRender() {
    const box = document.getElementById('finance-cards-content');
    fcApplyOn();
    if (!box || !FC_ON) return;
    const list = fcKnown();
    box.innerHTML = (list.length
        ? `<div class="fc-list">${list.map(fcItemHtml).join('')}</div>`
        : `<p class="monthly-goal-empty">${escapeHtmlForReport(t('fin_card_empty'))}</p>`)
        + `<div class="preset-manager-grid fc-actions"><button type="button" class="btn-secondary" onclick="fcEditOpen()">${escapeHtmlForReport(t('fin_card_add'))}</button></div>`;
}

// הכרטיס בשורת הוצאה קבועה: נגיעה מחליפה כרטיס; בלי כרטיס - "+ כרטיס" (לא בשורה שכבר הסתיימה)
function fcRowChipHtml(item, ended) {
    if (!FC_ON) return '';
    if (fcValid(item.card_last4)) {
        return ended
            ? `<span class="recurring-expense-source-tag fc-tag">${FC_CARD_SVG}${fcLabelHtml(item.card_last4)}</span>`
            : `<button type="button" class="recurring-expense-source-tag fc-tag" onclick="fcPickOpen('${item.id}')">${FC_CARD_SVG}${fcLabelHtml(item.card_last4)}</button>`;
    }
    if (ended) return '';
    return `<button type="button" class="recurring-expense-source-tag fc-tag fc-tag-add" onclick="fcPickOpen('${item.id}')">${escapeHtmlForReport(t('fin_card_add'))}</button>`;
}
// בחלון הייבוא: הכרטיס שזוהה בתמונה
function fcReviewTagHtml(l4) {
    return FC_ON && fcValid(l4) ? `<span class="recurring-expense-source-tag fc-tag">${FC_CARD_SVG}${fcLabelHtml(l4)}</span>` : '';
}

// ---- חלון כרטיס: שם (לא חובה), 4 ספרות, מסגרת (לא חובה) ----
function fcEditOpen(l4, focusLimit) {
    fcEditing = fcValid(l4) ? l4 : null;
    const c = fcEditing ? fcCard(fcEditing) : null;
    document.getElementById('fin-card-modal-title').textContent = t(fcEditing ? 'edit_item_title' : 'fin_card_new_title');
    document.getElementById('fin-card-name-input').value = c && c.name ? c.name : '';
    document.getElementById('fin-card-last4-input').value = fcEditing || '';
    document.getElementById('fin-card-limit-input').value = c && Number(c.credit_limit) > 0 ? Number(c.credit_limit) : '';
    document.getElementById('fin-card-delete-btn').classList.toggle('hidden', !fcEditing);
    openModal('modal-fin-card');
    if (focusLimit) setTimeout(() => { const el = document.getElementById('fin-card-limit-input'); if (el) el.focus(); }, 350);
}

async function fcSave() {
    if (!supabaseClient || !currentUserId) return;
    const l4 = fcClean(document.getElementById('fin-card-last4-input').value);
    if (!fcValid(l4)) { showAppToast(t('fin_card_bad_last4'), 'error'); return; }
    const name = document.getElementById('fin-card-name-input').value.trim().slice(0, 40) || null;
    let lim = parseFloat(document.getElementById('fin-card-limit-input').value);
    lim = isFinite(lim) && lim > 0 ? Math.min(Math.round(lim * 100) / 100, 100000000) : null;
    const old = fcEditing;
    closeModal('modal-fin-card');
    fcEditing = null;
    const { error } = await supabaseClient.from('payment_cards').upsert(
        { user_id: currentUserId, last4: l4, name, credit_limit: lim, updated_at: new Date().toISOString() },
        { onConflict: 'user_id,last4' });
    if (error) { showAppToast(t('finance_recurring_add_failed'), 'error'); return; }
    // 4 הספרות השתנו: ההוצאות של הכרטיס עוברות איתו, והשורה הישנה נמחקת
    if (old && old !== l4) {
        await supabaseClient.from('recurring_expenses').update({ card_last4: l4 }).eq('user_id', currentUserId).eq('card_last4', old);
        await supabaseClient.from('payment_cards').delete().eq('user_id', currentUserId).eq('last4', old);
    }
    showAppToast(t('fin_card_saved'));
    await loadRecurringExpenses();
}

function fcDelete() {
    const l4 = fcEditing;
    if (!l4) return;
    closeModal('modal-fin-card');
    showDangerConfirm(t('fin_card_delete_title'), t('fin_card_delete_confirm'), async () => {
        fcEditing = null;
        await supabaseClient.from('payment_cards').delete().eq('user_id', currentUserId).eq('last4', l4);
        await supabaseClient.from('recurring_expenses').update({ card_last4: null }).eq('user_id', currentUserId).eq('card_last4', l4);
        await loadRecurringExpenses();
    });
}

// ---- "באיזה כרטיס?" לשורה אחת: הכרטיסים הידועים, או 4 ספרות חדשות ----
function fcPickOpen(id) {
    const it = cachedRecurringExpenses.find(x => x.id === id);
    if (!it) return;
    fcPickId = id;
    const chips = fcKnown().map(l4 => `<button type="button" class="fc-chip${it.card_last4 === l4 ? ' on' : ''}" aria-pressed="${it.card_last4 === l4}" onclick="fcPickSet('${l4}')">${FC_CARD_SVG}<span class="fc-chip-label">${fcLabelHtml(l4)}</span></button>`).join('')
        + (fcValid(it.card_last4) ? `<button type="button" class="fc-chip fc-chip-none" onclick="fcPickSet(null)">${escapeHtmlForReport(t('fin_card_none'))}</button>` : '');
    const box = document.getElementById('fin-card-pick-chips');
    box.innerHTML = chips;
    box.classList.toggle('hidden', !chips);
    document.getElementById('fin-card-pick-input').value = '';
    openModal('modal-fin-card-pick');
}

function fcPickSave() {
    const l4 = fcClean(document.getElementById('fin-card-pick-input').value);
    if (!fcValid(l4)) { showAppToast(t('fin_card_bad_last4'), 'error'); return; }
    fcPickSet(l4);
}

async function fcPickSet(l4) {
    const id = fcPickId;
    closeModal('modal-fin-card-pick');
    fcPickId = null;
    if (!id || !supabaseClient) return;
    const { error } = await supabaseClient.from('recurring_expenses').update({ card_last4: fcValid(l4) ? l4 : null }).eq('id', id);
    if (error) { showAppToast(t('finance_recurring_add_failed'), 'error'); return; }
    await loadRecurringExpenses();
}
