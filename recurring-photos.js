// ---------- 📷 הוראות קבע ותשלומים מתמונות (בקשתה 2026-12-17: "אולי לשים ai בתקציב מתמונה אחת עד 10 תמונות של
// לדוגמא הוראות קבע או תשלומים קבועים וככה זה יהיה מהר יותר ... לכל אחד 2 נסיונות") ----------
// "📷 מתמונות" בכרטיסי "תשלומים" ו"הוראות קבע": בוחרים 1–10 תמונות / צילומי מסך / PDF, ה-AI (scan-recurring-photo) קורא
// כל שורה - שם, סכום חודשי, ובתשלומים "X מתוך Y" - והרשימה נפתחת בחלון הייבוא הקיים (modal-import-recurring-expenses):
// מבטלים סימון, מתקנים שם או סכום, תווית מקור, "הוספה". שני ניסיונות בחינם לכל החיים לכל אחד, גם בלי פרימיום
// (בחירתה 2026-12-17: "גם בלי פרימיום" - מה שנוסף נשאר ומוצג), ואחריהם פרימיום כרגיל ("ואז פשוט לשלם פרימיום כרגיל") -
// פעולת AI אחת לקריאה. התמונות עצמן לא נשמרות
let RP_SCAN_ON = true;   // דולק - הפונקציה scan-recurring-photo עלתה לשרת (2026-12-17)
const RP_MAX = 10;
const RP_FREE = 2;
const RP_PDF_MAX = 10 * 1024 * 1024;
let rpUsed = null;     // כמה מהקריאות החינמיות נוצלו (null = עוד לא ידוע)
let rpUsedUid = null;
let rpPacks = null;    // פעולות שנשארו בחבילות שנקנו - נבדק רק אחרי ששתי הקריאות נוצלו
let rpSeq = 0;

function rpFreeUsedUp() { return !isPremiumUser && rpUsed != null && rpUsed >= RP_FREE; }
// נטען מראש כשהכרטיסים מצוירים, כדי שהנגיעה בכפתור תפתח מיד את בחירת הקבצים (או את הסבר הפרימיום) בלי לחכות לרשת
function rpLoadUsed() {
    if (isPremiumUser || !supabaseClient || !currentUserId) return;
    if (rpUsedUid === currentUserId && rpUsed != null) return;
    rpUsedUid = currentUserId; rpUsed = 0; rpPacks = null;
    if (typeof devSimFreshAccount === 'function' && devSimFreshAccount()) return;
    supabaseClient.from('user_ai_usage').select('recurring_scan_lifetime_used').eq('user_id', currentUserId).maybeSingle()
        .then(({ data }) => { rpUsed = data ? (data.recurring_scan_lifetime_used || 0) : 0; if (rpFreeUsedUp()) rpLoadPacks(); })
        .catch(() => {});
}
function rpLoadPacks() {
    if (rpPacks != null || typeof aiqLoad !== 'function') return;
    rpPacks = 0;
    aiqLoad().then(st => { rpPacks = st ? st.packs.reduce((n, p) => n + p.left, 0) : 0; }).catch(() => {});
}
function rpButtonHtml() {
    if (!RP_SCAN_ON) return '';
    rpLoadUsed();
    return `<button type="button" class="btn-secondary ai-photo-btn" onclick="rpPick()"><span>${escapeHtmlForReport(t('finance_recurring_photo_btn'))}</span>${typeof SPARK_ICON !== 'undefined' ? SPARK_ICON : ''}</button>`;
}
function rpLimitFree() {
    rpUsed = Math.max(rpUsed || 0, RP_FREE);
    showAppToast(t('finance_recurring_photo_free_used'));
    if (typeof openPremiumUpgradeModal === 'function') openPremiumUpgradeModal();
}
function rpPick() {
    if (rpFreeUsedUp() && !(rpPacks > 0)) { rpLimitFree(); return; }
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*,application/pdf';
    inp.multiple = true;
    inp.style.display = 'none';
    inp.addEventListener('change', () => { const files = [...(inp.files || [])]; inp.remove(); if (files.length) rpRun(files); });
    document.body.appendChild(inp);
    inp.click();
}
// החלון של הייבוא - כאן "קוראים את התמונות…" ואחר כך הרשימה
function rpShowStep(step) {
    const title = document.getElementById('recurring-import-title');
    if (title) title.textContent = t('finance_recurring_photo_title');
    [['recurring-import-step1', 'file'], ['recurring-import-reading', 'reading'], ['recurring-import-step2', 'review']].forEach(([id, s]) => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('hidden', s !== step);
    });
}
function rpCancel() {
    rpSeq++;
    closeModal('modal-import-recurring-expenses');
}
async function rpRun(fileList) {
    if (!supabaseClient || !currentUserId) { showAppToast(t('error_not_connected'), 'error'); return; }
    let files = fileList.filter(f => f && (/^image\//.test(f.type || '') || f.type === 'application/pdf'));
    if (!files.length) { showAppToast(t('wl_scan_bad_file'), 'error'); return; }
    if (files.length > RP_MAX) { showAppToast(t('wl_scan_max').replace('{n}', RP_MAX)); files = files.slice(0, RP_MAX); }
    if (files.some(f => f.type === 'application/pdf' && f.size > RP_PDF_MAX)) { showAppToast(t('wl_scan_too_big'), 'error'); return; }
    const seq = ++rpSeq;
    recurringImportFromPhoto = true;
    recurringImportCandidates = [];
    document.getElementById('recurring-import-source-input').value = '';
    document.getElementById('recurring-import-card-input').value = '';
    rpShowStep('reading');
    openModal('modal-import-recurring-expenses');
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
            body: JSON.stringify({ files: payload.map(p => ({ base64: p.base64, mediaType: p.mediaType })), language: currentLang }),
        });
        res = await send().catch(() => null);
        // תקלה רגעית ברשת או אצל ה-AI - עוד ניסיון אחד
        if (seq === rpSeq && (!res || res.status >= 500)) res = await send().catch(() => null);
        out = res ? await res.json().catch(() => ({})) : {};
    } catch (e) {
        out = { error: 'failed' };
    }
    // ביטול, או שהחלון נסגר בינתיים - התשובה לא נפתחת
    const modal = document.getElementById('modal-import-recurring-expenses');
    if (seq !== rpSeq || !modal || !modal.classList.contains('open')) return;
    const fail = (key, kind) => { closeModal('modal-import-recurring-expenses'); showAppToast(t(key), kind); };
    if (res && (res.status === 402 || out.error === 'limit_reached')) {
        closeModal('modal-import-recurring-expenses');
        if (out.scope === 'free_lifetime') rpLimitFree();
        else if (typeof openAiTopupSheet === 'function') openAiTopupSheet();   // 🤖 נגמרו פעולות ה-AI (ai-topup.js)
        else showAppToast(t('ai_monthly_limit_reached'), 'error');
        return;
    }
    if (out.error === 'too_big' || (res && res.status === 413)) { fail('wl_scan_too_big', 'error'); return; }
    if (out.error === 'no_items') { fail('finance_recurring_photo_none', 'error'); return; }
    if (!res || !res.ok || !out.ok || !Array.isArray(out.items)) { fail('finance_recurring_photo_failed', 'error'); return; }
    if (out.triesUsed != null) rpUsed = out.triesUsed;
    if (typeof loadAiUsage === 'function') loadAiUsage().catch(() => {});
    const today = getLocalDateString();
    const candidates = out.items.map(x => {
        const inst = x.kind === 'installment' && x.installment_total >= 2;
        const current = inst ? Math.min(x.installment_current || 1, x.installment_total) : null;
        const left = inst ? x.installment_total - current : 0;
        const amount = Number(x.amount) > 0 ? Math.round(Number(x.amount) * 100) / 100 : 0;
        return {
            name: String(x.name || '').slice(0, 60), amount, checked: amount > 0, fromPhoto: true,
            category: x.category || null,
            installmentCurrent: current, installmentTotal: inst ? x.installment_total : null,
            endDate: inst && left > 0 ? addMonthsToDateString(today, left) : null,
            source: x.source || null,
            cardLast4: typeof FC_ON !== 'undefined' && FC_ON && typeof x.card_last4 === 'string' && /^\d{4}$/.test(x.card_last4) ? x.card_last4 : null,   // 🏦 רק 4 הספרות האחרונות (fin-cards.js)
        };
    }).filter(c => c.name);
    if (!candidates.length) { fail('finance_recurring_photo_none', 'error'); return; }
    // כשכל מה שנקרא מאותו בנק / כרטיס - התווית שלו כבר ממולאת (אפשר לשנות או למחוק)
    const sources = [...new Set(candidates.map(c => c.source).filter(Boolean))];
    if (sources.length === 1 && candidates.every(c => c.source)) document.getElementById('recurring-import-source-input').value = sources[0];
    recurringImportCandidates = candidates;
    rpShowStep('review');
    renderRecurringImportReviewList();
}
