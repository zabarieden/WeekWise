// ---------- 🏦 הכרטיסים שלי (בקשתה 2026-12-17: "באיזה כרטיס? שישמור רק את 4 הספרות האחרונות ... שהם יוכלו לראות כמה
// מקום יש להם כמו בבנק ... מתוך מסגרת של ככה וככה נשאר ככה וככה ... שהם יוכלו להוסיף ידנית במידה ואין כרטיס את ה-4 ספרות") ----------
// לכל הוצאה קבועה (recurring_expenses.card_last4) נשמרות רק 4 הספרות האחרונות של הכרטיס - אף פעם לא המספר המלא:
// "📷 מתמונות" קורא אותן לבד כשהן מופיעות, ואם לא - "+ כרטיס" בשורה, השדה בטופס, או השדה המשותף בחלון הייבוא.
// בטבלה payment_cards (שורה לכל כרטיס של המשתמש) - שם לא חובה ומסגרת אשראי שמקלידים ביד. בכרטיס "🏦 הכרטיסים שלי"
// רואים לכל כרטיס כמה נוצל ו"מתוך מסגרת של X נשארו Y": נספר מה שנשאר לשלם בתשלומים (כמו "נשארו" בשורה) והוראות
// הקבע הפעילות של החודש. לכולם, גם בלי פרימיום (מה שנוסף מ"📷 מתמונות" נשאר ומוצג)
// 🔒 המתג: דלוק מ-2026-12-17 (אישרה: הטבלה payment_cards והעמודה card_last4 נוספו למסד, scan-recurring-photo עלתה מחדש).
// כבוי: בלי הכרטיס "הכרטיסים שלי", בלי "+ כרטיס" בשורות ובלי השדות בטפסים, בלי השאלה בשאלות ותשובות ובלי הצעד בסיור
let FC_ON = true;
// 📷 כרטיסים מתמונות (בקשתה 2026-12-17: "רציתי את זה בתמונה של AI ... אפילו כמה כרטיסים בשורה עם כל ההסברים שיכניסו ישר
// ובהמשך אם יש קצת דברים אז אפשר ידני אבל בכללי עם תמונה שהכל יהיה קל"): 1–10 צילומי מסך / תמונות / PDF של מסך הכרטיסים
// באפליקציית הבנק או חברת האשראי. ה-AI (scan-recurring-photo, mode "cards") קורא לכל כרטיס שם, רק 4 ספרות אחרונות ומסגרת,
// ונפתחת רשימה לבדיקה: מסמנים, מתקנים, משלימים ספרות שחסרות, "הוספה". אותם שני ניסיונות חינם של קריאת התמונות בתקציב
// (recurring-photos.js), ואחריהם פרימיום. התמונות לא נשמרות
// 🔒 המתג: דלוק מ-2026-12-17 (אישרה: "כן מאשרת" - scan-recurring-photo עלתה מחדש עם mode "cards")
let FC_SCAN_ON = true;
let fcScanList = [];     // [{ name, last4, limit, checked }] - מה שנקרא, לבדיקה לפני השמירה
let fcScanSeq = 0;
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
    // 📷 קודם מתמונות ("בכללי עם תמונה שהכל יהיה קל"), ואחריו "+ כרטיס" ביד
    const scan = FC_SCAN_ON ? `<button type="button" class="btn-secondary ai-photo-btn" onclick="fcScanPick()"><span>${escapeHtmlForReport(t('finance_recurring_photo_btn'))}</span>${typeof SPARK_ICON !== 'undefined' ? SPARK_ICON : ''}</button>` : '';
    if (FC_SCAN_ON && typeof rpLoadUsed === 'function') rpLoadUsed();
    box.innerHTML = (list.length
        ? `<div class="fc-list">${list.map(fcItemHtml).join('')}</div>`
        : `<p class="monthly-goal-empty">${escapeHtmlForReport(t('fin_card_empty'))}</p>`)
        + `<div class="preset-manager-grid fc-actions${scan ? ' fc-actions-2' : ''}">${scan}<button type="button" class="btn-secondary" onclick="fcEditOpen()">${escapeHtmlForReport(t('fin_card_add'))}</button></div>`;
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

// ---- 📷 מה שנקרא בתמונות של הוראות הקבע והתשלומים: כרטיס חדש שהבנק / הכרטיס שלו נקרא נכנס לבד ל"הכרטיסים שלי" עם השם ----
async function fcAutoAdd(pairs) {
    if (!FC_ON || !supabaseClient || !currentUserId || !Array.isArray(pairs)) return;
    await fcLoad();
    const rows = [];
    pairs.forEach(p => {
        const l4 = fcClean(p && p.last4);
        const name = String((p && p.name) || '').trim().slice(0, 40);
        if (fcValid(l4) && name && !fcCard(l4) && !rows.some(r => r.last4 === l4)) rows.push({ user_id: currentUserId, last4: l4, name, updated_at: new Date().toISOString() });
    });
    if (!rows.length) return;
    try { await supabaseClient.from('payment_cards').upsert(rows, { onConflict: 'user_id,last4', ignoreDuplicates: true }); } catch { /* הכרטיסים עדיין מוצגים לפי ההוצאות */ }
}

// ---- 📷 כרטיסים מתמונות ----
function fcScanPick() {
    if (typeof rpFreeUsedUp === 'function' && rpFreeUsedUp() && !(rpPacks > 0)) { rpLimitFree(); return; }
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*,application/pdf';
    inp.multiple = true;
    inp.style.display = 'none';
    inp.addEventListener('change', () => { const files = [...(inp.files || [])]; inp.remove(); if (files.length) fcScanRun(files); });
    document.body.appendChild(inp);
    inp.click();
}
function fcScanStep(step) {
    document.getElementById('fin-card-scan-reading').classList.toggle('hidden', step !== 'reading');
    document.getElementById('fin-card-scan-review').classList.toggle('hidden', step !== 'review');
}
function fcScanCancel() {
    fcScanSeq++;
    closeModal('modal-fin-card-scan');
}
async function fcScanRun(fileList) {
    if (!supabaseClient || !currentUserId) { showAppToast(t('error_not_connected'), 'error'); return; }
    let files = fileList.filter(f => f && (/^image\//.test(f.type || '') || f.type === 'application/pdf'));
    if (!files.length) { showAppToast(t('wl_scan_bad_file'), 'error'); return; }
    if (files.length > RP_MAX) { showAppToast(t('wl_scan_max').replace('{n}', RP_MAX)); files = files.slice(0, RP_MAX); }
    if (files.some(f => f.type === 'application/pdf' && f.size > RP_PDF_MAX)) { showAppToast(t('wl_scan_too_big'), 'error'); return; }
    const seq = ++fcScanSeq;
    fcScanList = [];
    fcScanStep('reading');
    openModal('modal-fin-card-scan');
    let res = null, out = {};
    try {
        const payload = [];
        for (const f of files) payload.push(f.type === 'application/pdf' ? await fileToBase64(f) : await downscaleImageToBase64(f, 1600, 0.85));
        const { data: sessionData } = await supabaseClient.auth.getSession();
        const token = sessionData && sessionData.session ? sessionData.session.access_token : null;
        if (!token) throw new Error('no session');
        const send = () => fetch(`${SUPABASE_URL}/functions/v1/scan-recurring-photo`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ mode: 'cards', files: payload.map(p => ({ base64: p.base64, mediaType: p.mediaType })), language: currentLang }),
        });
        res = await send().catch(() => null);
        if (seq === fcScanSeq && (!res || res.status >= 500)) res = await send().catch(() => null);
        out = res ? await res.json().catch(() => ({})) : {};
    } catch (e) {
        out = { error: 'failed' };
    }
    const modal = document.getElementById('modal-fin-card-scan');
    if (seq !== fcScanSeq || !modal || !modal.classList.contains('open')) return;
    const fail = (key, kind) => { closeModal('modal-fin-card-scan'); showAppToast(t(key), kind); };
    if (res && (res.status === 402 || out.error === 'limit_reached')) {
        closeModal('modal-fin-card-scan');
        if (out.scope === 'free_lifetime') rpLimitFree();
        else if (typeof openAiTopupSheet === 'function') openAiTopupSheet();
        else showAppToast(t('ai_monthly_limit_reached'), 'error');
        return;
    }
    if (out.error === 'too_big' || (res && res.status === 413)) { fail('wl_scan_too_big', 'error'); return; }
    if (out.error === 'no_cards') { fail('fin_card_photo_none', 'error'); return; }
    if (!res || !res.ok || !out.ok || !Array.isArray(out.cards)) { fail('finance_recurring_photo_failed', 'error'); return; }
    if (out.triesUsed != null) rpUsed = out.triesUsed;
    if (typeof loadAiUsage === 'function') loadAiUsage().catch(() => {});
    await fcLoad();
    fcScanList = out.cards.map(c => {
        const l4 = fcClean(c.last4);
        const lim = Number(c.credit_limit);
        return { name: String(c.name || '').slice(0, 40), last4: fcValid(l4) ? l4 : '', limit: isFinite(lim) && lim > 0 ? Math.round(lim * 100) / 100 : '', checked: fcValid(l4) };
    }).filter(c => c.name || c.last4);
    if (!fcScanList.length) { fail('fin_card_photo_none', 'error'); return; }
    fcScanStep('review');
    fcScanRender();
}
function fcScanRender() {
    const list = document.getElementById('fin-card-scan-list');
    if (!list) return;
    const esc = escapeHtmlForReport;
    list.innerHTML = fcScanList.map((c, i) => `
        <li class="fc-scan-row" data-i="${i}">
            <input type="checkbox" class="import-review-checkbox" ${c.checked ? 'checked' : ''} aria-label="${esc(c.name || ('••' + c.last4))}" data-f="checked">
            <div class="fc-scan-fields">
                <input type="text" maxlength="40" autocomplete="off" value="${esc(c.name)}" placeholder="${esc(t('fin_card_name_short'))}" aria-label="${esc(t('fin_card_name_ph'))}" data-f="name">
                <div class="fc-scan-pair">
                    <input type="text" class="fc-digits" inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="${esc(c.last4)}" placeholder="${esc(t('fin_card_last4_ph'))}" aria-label="${esc(t('fin_card_last4_ph'))}" data-f="last4">
                    <input type="number" inputmode="decimal" min="0" value="${c.limit === '' ? '' : esc(String(c.limit))}" placeholder="${esc(t('fin_card_limit_short'))}" aria-label="${esc(t('fin_card_limit_ph'))}" data-f="limit">
                </div>
            </div>
        </li>`).join('');
    fcScanLabel();
}
// עדכון מהשדות של הרשימה (קישור אחד לכל הרשימה)
document.addEventListener('input', e => {
    const el = e.target;
    const row = el && el.closest && el.closest('#fin-card-scan-list .fc-scan-row');
    if (!row) return;
    const c = fcScanList[+row.dataset.i];
    if (!c) return;
    const f = el.dataset.f;
    if (f === 'checked') c.checked = el.checked;
    else if (f === 'name') c.name = el.value;
    else if (f === 'limit') c.limit = el.value;
    else if (f === 'last4') {
        c.last4 = fcClean(el.value);
        // 4 ספרות שהושלמו ביד - הכרטיס מסומן לבד
        if (fcValid(c.last4) && !c.checked) { c.checked = true; const cb = row.querySelector('[data-f="checked"]'); if (cb) cb.checked = true; }
    }
    fcScanLabel();
});
document.addEventListener('change', e => {
    const el = e.target;
    if (el && el.dataset && el.dataset.f === 'checked' && el.closest('#fin-card-scan-list')) {
        const c = fcScanList[+el.closest('.fc-scan-row').dataset.i];
        if (c) { c.checked = el.checked; fcScanLabel(); }
    }
});
function fcScanLabel() {
    const btn = document.getElementById('fin-card-scan-save');
    if (btn) btn.textContent = `${t('finance_recurring_photo_add_btn')} (${fcScanList.filter(c => c.checked).length})`;
}
async function fcScanSave() {
    if (!supabaseClient || !currentUserId) return;
    const picked = fcScanList.filter(c => c.checked);
    if (!picked.length) { closeModal('modal-fin-card-scan'); return; }
    if (picked.some(c => !fcValid(c.last4))) { showAppToast(t('fin_card_bad_last4'), 'error'); return; }
    const rows = [];
    picked.forEach(c => {
        if (rows.some(r => r.last4 === c.last4)) return;
        const old = fcCard(c.last4);
        let lim = parseFloat(c.limit);
        lim = isFinite(lim) && lim > 0 ? Math.min(Math.round(lim * 100) / 100, 100000000) : null;
        rows.push({ user_id: currentUserId, last4: c.last4, name: String(c.name || '').trim().slice(0, 40) || (old && old.name) || null,
            credit_limit: lim != null ? lim : (old && Number(old.credit_limit) > 0 ? Number(old.credit_limit) : null), updated_at: new Date().toISOString() });
    });
    const { error } = await supabaseClient.from('payment_cards').upsert(rows, { onConflict: 'user_id,last4' });
    if (error) { showAppToast(t('finance_recurring_add_failed'), 'error'); return; }
    closeModal('modal-fin-card-scan');
    fcScanList = [];
    showAppToast(t('fin_card_photo_added'));
    await loadRecurringExpenses();
}
