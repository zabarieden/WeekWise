// 🗂️ rcp-triage.js - מיון מהיר של חשבוניות מהמייל, עם אישור קבוצתי (בקשתה ואישורה 2026-12-25). prefix rtg
//
// כל חשבונית שמגיעה (מ-Gmail או בהעברה לכתובת האישית) נכנסת ל-receipt_inbox בסטטוס pending_review. ה-AI קורא אותה
// לבד מיד כשהיא מגיעה (הבחירה שלה: אוטומטית, פעולת AI אחת לכל מסמך; כשהמכסה נגמרת - השאר ממתינות לקריאה עם
// "להמשיך") ומחזיר באותה קריאה: סכום, תאריך, מטבע, מספר, ספק, סוג (חשבונית / קבלה / זיכוי / החזר / אישור הזמנה),
// ו**הצעה** לעסק / בית / מעורב עם רמת ביטחון וסיבה קצרה (scan-receipt עם classify).
// ההצעה היא רק הצעה: שום דבר לא נשמר כמסמך ולא נכנס לייצוא לפני "אישור" מפורש. אישור = שורה ב-receipts (מעורב =
// בתוך "עסק" עם is_mixed - הבחירה שלה), והשורה ב-receipt_inbox נשארת בסטטוס approved, כך שמייל שכבר נבדק לא חוזר.
// "למיון בסוף" (היה "דילוג" - בקשתה 12-25: "מה זה דילוג?") = status ignored (לא נמחק, אפשר להחזיר); "מחיקה" = הפריט
// והקובץ שלו נמחקים (טופס ריק, תקנון...). class_source: ai_suggested / user_override / vendor_rule - בחירה של המשתמש
// (או כלל קבוע) תמיד קובעת את הקבוצה, גם כשחסר משהו (תיקון 12-25: "העברה לבית" חזרה ל"דורש בדיקה").
// 🎁 בלי פרימיום: ניסיון אחד - ה-AI קורא וממיין עד 100 חשבוניות מהמייל בחינם (השרת סופר), ואז כרטיס "פרימיום" -
// והמיון של מה שכבר נקרא נשאר פתוח, כדי שיראו את הערך קודם (בקשתה 12-25). בפרימיום הייבוא הראשון מ-Gmail לא נספר.
// ⏳ בזמן שהייבוא או הקריאה רצים - כרטיס גדול "רק רגע, ה-AI עדיין קורא וממיין" עם ספירה כוללת, במקום "למיון ואישור".
// כפילויות (הכלל שלה): מייל שכבר נבדק לא נכנס שוב (המפתח receipt_inbox_once); אותו קובץ בדיוק, או אותו ספק + אותו
// מספר חשבונית + אותו תאריך, סכום ומטבע = כפילות - עוברת ל"דולגו" עם הסימון "כפילות" (אפשר להחזיר). אותו ספק ואותו
// מספר עם פרטים אחרים = אזהרה "ייתכן שכפול". שתי חשבוניות שונות של אותו ספק באותו יום לא נחסמות אף פעם.
// "תמיד ככה לספק הזה" = כלל קבוע (weekwise_rcp_rules_{u}, מסונכרן בין המכשירים), עם עריכה והסרה ב"כללים קבועים לספקים".

const RTG_PAR = 2;                       // כמה מסמכים ה-AI קורא במקביל
// מה שנכנס לפני שהמיון עלה לא נקרא לבד (כדי לא לבזבז פעולות AI על טיוטות ישנות) - מחכה ל"להמשיך"
const RTG_AUTO_FROM = '2026-12-25T08:30:00Z';
const RTG_SCOPES = ['business', 'home', 'mixed'];
const RTG_KIND_KEY = { invoice: 'rtg_kind_invoice', receipt: 'rtg_kind_receipt', credit_note: 'rtg_kind_credit', refund: 'rtg_kind_credit', order_confirmation: 'rtg_kind_order', other: 'rtg_kind_other' };
const RTG_SCOPE_KEY = { business: 'rtg_to_business', home: 'rtg_to_home', mixed: 'rtg_to_mixed' };
const RTG_MOVE_KEY = { business: 'rtg_move_business', home: 'rtg_move_home', mixed: 'rtg_mark_mixed' };
const RTG_ICON = {
    check: '<svg class="rtg-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.2 4.2L19 7"/></svg>',
    skip: '<svg class="rtg-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5.5 14 12l-9 6.5z"/><path d="M18.5 5.5v13"/></svg>',
    mail: '<svg class="rtg-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4.2 7.2 7.8 6 7.8-6"/></svg>',
    pencil: '<svg class="rtg-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 19.5 5.4 15.6 15.8 5.2a1.9 1.9 0 0 1 2.7 0l.3.3a1.9 1.9 0 0 1 0 2.7L8.4 18.6z"/><path d="M13.9 7.1 16.9 10.1"/></svg>',
    gear: '<svg class="rtg-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/></svg>',
    back: '<svg class="rtg-ic rtg-flip" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
    undo: '<svg class="rtg-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7 4.5 11.5 9 16"/><path d="M5 11.5h9.5a5 5 0 0 1 0 10H11"/></svg>',
    stack: '<svg class="rtg-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="5" rx="1.6"/><rect x="4" y="10.5" width="16" height="5" rx="1.6"/><path d="M6.5 19.5h11"/></svg>',
    del: '<svg class="rtg-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>',
    star: '<svg class="rtg-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.6 2.5 5.3 5.8.7-4.3 4 1.1 5.8L12 16.6l-5.1 2.8 1.1-5.8-4.3-4 5.8-.7z"/></svg>',
};

// limitScope: 'free_triage' = נגמר הניסיון החינמי של 100 (בלי פרימיום); demo: הקופסה בהדגמה של הסיור (gmlTourDemo)
let rtg = { items: [], ignored: [], nIgnored: 0, group: 'business', view: 'list', sel: new Set(), open: null, q: null, limit: false, limitScope: '', busy: new Set(), rule: {}, demo: null, _w: false };

// ---------- כללים קבועים לספקים ----------
function rtgRulesKey() { return `weekwise_rcp_rules_${currentUserId || 'x'}`; }
function rtgRules() {
    try { const a = JSON.parse(localStorage.getItem(rtgRulesKey()) || '[]'); return Array.isArray(a) ? a.filter(r => r && r.k && RTG_SCOPES.includes(r.s)) : []; } catch { return []; }
}
function rtgSaveRules(list) { try { localStorage.setItem(rtgRulesKey(), JSON.stringify(list.slice(0, 200))); } catch { /* בלי אחסון */ } }
// שם ספק → מפתח: אותיות קטנות, בלי סימנים ובלי "בע״מ / Inc / Ltd..."
function rtgNorm(s) {
    return String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
        .replace(/["'`׳״.,()\[\]\-–—_/\\:#|]+/g, ' ')
        .replace(/\b(inc|llc|ltd|limited|pbc|pte|gmbh|co|corp|corporation|company|sa|bv|ab|oy|sas|srl|plc|sl|spa)\b/g, ' ')
        .replace(/בע\s*מ/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
}
function rtgDomain(it) {
    if (!/^gmail:/.test(String(it.email_id || ''))) return '';   // בהעברה - השולח הוא מי שהעביר, לא הספק
    const m = String(it.from_addr || '').toLowerCase().match(/@([a-z0-9.-]+\.[a-z]{2,})/);
    return m ? m[1].replace(/^(mail|email|e|billing|invoice|invoices|noreply|no-reply|info|news)\./, '') : '';
}
function rtgVendorKey(it) {
    const f = rtgF(it);
    return rtgNorm(f.party && f.party.value) || rtgDomain(it);
}
function rtgVendorName(it) {
    const f = rtgF(it);
    return String((f.party && f.party.value) || rtgDomain(it) || '').slice(0, 60);
}
function rtgRuleFor(it) { const k = rtgVendorKey(it); return k ? rtgRules().find(r => r.k === k) || null : null; }

// ---------- פרטי פריט ----------
function rtgF(it) { return (it && it.ai && it.ai.fields) || {}; }
function rtgV(it, k) { const f = rtgF(it)[k]; return f && f.value != null && f.value !== '' ? f.value : null; }
function rtgCredit(it) { return it.doc_kind === 'credit_note' || it.doc_kind === 'refund'; }
function rtgTitle(it) { return String(rtgV(it, 'party') || rcpMailSubject(it.subject) || it.file_name || it.from_addr || t('rcp_file')); }
function rtgMoney(it) {
    const v = rtgV(it, 'total'), c = rtgV(it, 'currency');
    if (v == null || !c) return '';
    return (rtgCredit(it) ? '−' : '') + rcpMoney(v, c);
}
// מה חסר או לא ברור - אזהרות (מעבירות ל"דורש בדיקה")
function rtgWarns(it) {
    if (!it.read_at) return [];
    if (it.ai && it.ai.error) return ['rtg_w_unread'];
    const w = [];
    if (!it.file_path && !it.body_text) w.push('rtg_w_file');
    if (rtgV(it, 'total') == null) w.push('rtg_w_amount');
    if (rtgV(it, 'date') == null) w.push('rtg_w_date');
    if (rtgV(it, 'currency') == null) w.push('rtg_w_cur');
    const f = rtgF(it);
    if (!w.length && ['total', 'date', 'currency'].some(k => f[k] && f[k].sure === false)) w.push('rtg_w_unsure');
    if (it.ai && it.ai.dupWarn) w.push('rtg_w_dup');
    if (rtgPaidRef(it)) w.push('rtg_w_paid');
    return w;
}
// קבלה (או זיכוי) שמשלמת חשבונית שכבר ברשימה או כבר נשמרה - כדי שלא ייספר פעמיים
function rtgPaidRef(it) {
    const ref = it.ai && it.ai.ref;
    if (!ref || it.doc_kind === 'invoice') return false;
    if (it.ai.paidSaved) return true;
    const k = rtgVendorKey(it), r = rtgNorm(ref);
    return rtg.items.some(o => o !== it && o.doc_kind !== 'receipt' && rtgNorm(rtgV(o, 'number')) === r && rtgVendorKey(o) === k);
}
// 🏠💼 חשבון Gmail שסומן "בית" / "עסק" (gmail-import.js, gmlToHtml) - כל חשבונית שהגיעה ממנו הולכת לשם (בקשתה 12-25:
// "מייל של העסק - תמיד לעסק"). רק מה שהגיע מ-Gmail; החשבון לפי התג בשם הקובץ (gmlEmailOf)
function rtgAcctScope(it) {
    if (!it || !String(it.email_id || '').startsWith('gmail:') || typeof gmlEmailOf !== 'function' || typeof gmlSlotOf !== 'function') return null;
    const email = gmlEmailOf(it.file_path);
    const s = email ? gmlSlotOf(email) : null;
    const to = s && s.st ? s.st.to : null;
    return to === 'home' || to === 'business' ? to : null;
}
// הבחירה השתנתה: מה שכבר נקרא ומחכה, מהחשבון הזה, ולא הועבר ביד - עובר עכשיו
async function rtgApplyAcct(email, to) {
    if (!RTG_SCOPES.includes(to) || typeof rtg === 'undefined' || !Array.isArray(rtg.items)) return;
    let n = 0;
    for (const o of rtg.items) {
        if (!o.read_at || o.class_source === 'user_override' || o.suggested_scope === to || !String(o.email_id || '').startsWith('gmail:') || gmlEmailOf(o.file_path) !== email) continue;
        if (await rtgUpdate(o, { suggested_scope: to, confidence: 'high', class_source: 'vendor_rule' })) n++;
    }
    if (n && typeof rtgPaint === 'function') rtgPaint();
}
function rtgUserSet(it) { return it.class_source === 'user_override' || it.class_source === 'vendor_rule'; }
function rtgGroup(it) {
    // הבחירה של המשתמש (או כלל קבוע שלו) קובעת - גם כשחסר סכום או שהמסמך לא נקרא
    if (rtgUserSet(it) && RTG_SCOPES.includes(it.suggested_scope)) return it.suggested_scope === 'home' ? 'home' : 'business';
    if (!it.read_at || !it.suggested_scope || rtgWarns(it).length) return 'check';
    if (!rtgUserSet(it) && (it.confidence === 'low' || ['order_confirmation', 'other'].includes(it.doc_kind))) return 'check';
    return it.suggested_scope === 'home' ? 'home' : 'business';
}
function rtgIsHigh(it) { return rtgGroup(it) !== 'check' && (it.confidence === 'high' || rtgUserSet(it)) && !rtgWarns(it).length; }
function rtgInGroup(g) { return rtg.items.filter(it => rtgGroup(it) === g); }

// ---------- טעינה ----------
async function rtgLoad() {
    if (!supabaseClient || !currentUserId) return;
    const { data, error } = await supabaseClient.from('receipt_inbox').select('*')
        .eq('user_id', currentUserId).eq('status', 'pending_review').order('received_at', { ascending: false }).range(0, 1999);
    if (error) return;
    rtg.items = data || [];
    rcpMail.items = rtg.items;   // לצפייה בקובץ / בטקסט ולטופס (rcpMailView / rcpMailText / rcpMailAdd)
    const ign = await supabaseClient.from('receipt_inbox').select('id', { count: 'exact', head: true }).eq('user_id', currentUserId).eq('status', 'ignored');
    rtg.nIgnored = ign && typeof ign.count === 'number' ? ign.count : 0;
    const ids = new Set(rtg.items.map(x => x.id));
    rtg.sel.forEach(id => { if (!ids.has(id)) rtg.sel.delete(id); });
    await rcpSign(rtg.items.filter(x => x.file_path && /^image\//.test(x.file_type || '')).map(x => x.file_path));
    rtgPaint();
    rtgQueueRun();
}
function rtgSheetOpen() { const m = document.getElementById('modal-rcp-triage'); return !!(m && m.classList.contains('open')); }
function rtgPaint() {
    if (typeof rcpMailRender === 'function') rcpMailRender();
    if (rtgSheetOpen()) rtgRender();
}

// ---------- קריאה אוטומטית ב-AI ----------
function rtgFresh(it) { const c = Date.parse(it.created_at || ''); return !isFinite(c) || c >= Date.parse(RTG_AUTO_FROM); }
function rtgTodo() { return rtg.items.filter(it => !it.read_at && !it._failed && !rtg.busy.has(it.id) && (it.file_path || it.body_text) && (rtg.manual || rtgFresh(it))); }
function rtgUnread() { return rtg.items.filter(it => !it.read_at).length; }
async function rtgQueueRun(force) {
    if (rtg.q || !RCP_AI_LIVE || !supabaseClient || !currentUserId) return;
    if (force) { rtg.manual = true; rtg.items.forEach(it => { delete it._failed; }); }
    if (!rtgTodo().length) return;
    rtg.limit = false; rtg.limitScope = '';
    const q = rtg.q = { done: 0, total: rtgTodo().length, stop: false, fails: 0, uid: currentUserId };
    rtgPaint();
    const worker = async () => {
        while (!q.stop && q.uid === currentUserId) {
            const it = rtgTodo()[0];
            if (!it) return;
            rtg.busy.add(it.id);
            try { await rtgReadOne(it); q.done++; q.fails = 0; }
            catch (e) {
                const m = e && e.message;
                if (m === 'limit') { rtg.limit = true; rtg.limitScope = (e && e.scope) || ''; rtg.limitN = (e && e.limit) || 0; q.stop = true; }
                else if (m === 'rate') await new Promise(r => setTimeout(r, 15000));
                else { it._failed = true; if (++q.fails >= 3) q.stop = true; }
            } finally { rtg.busy.delete(it.id); }
            rtgPaint();
        }
    };
    await Promise.all(Array.from({ length: RTG_PAR }, worker));
    if (rtg.q === q) rtg.q = null;
    rtgPaint();
}
// ⏳ עובדים: Gmail עוד מכניס חשבוניות או שה-AI עוד קורא (בהדגמה של הסיור - לפי ההדגמה)
function rtgWorking() {
    if (rtg.demo) return rtg.demo.mode === 'work';
    // עדכון שקט (בתוך השעה של המפתח) בלי חשבוניות חדשות - לא מחליף את הקופסה
    return !!rtg.q || (typeof gml !== 'undefined' && !!gml.run && (!gml.run.quiet || gml.run.n > 0));
}
// הספירה הכוללת (תיקון 12-25: "22 מתוך 22" כשיש 89): כמה מכל מה שממתין כבר נקרא - גם כש-Gmail עוד מוסיף
function rtgProgress() {
    if (rtg.demo) return { done: rtg.demo.n, total: rtg.demo.total };
    const todo = new Set(rtgTodo().map(it => it.id));
    const pool = rtg.items.filter(it => it.read_at || rtg.busy.has(it.id) || todo.has(it.id));
    return { done: pool.filter(it => it.read_at).length, total: pool.length };
}
// 🎁 סוף הניסיון החינמי: כמה ה-AI קרא בחינם (המספר מהשרת), כמה עוד מחכות, וכפתור לפרימיום
function rtgTrialHtml() {
    return `<div class="rtg-trial" role="status">
        <span class="rtg-trial-ic">${RTG_ICON.star}</span>
        <span class="rtg-trial-t">${rcpEsc(t('rtg_trial_done')).replace('{n}', `<bdi>${rtgNum(rtg.limitN || 100)}</bdi>`).replace('{left}', `<bdi>${rtgNum(rtgUnread())}</bdi>`)}</span>
        <button type="button" class="btn-primary rtg-trial-btn" onclick="rtgGoPremium()">${RTG_ICON.star}<span>${rcpEsc(t('settings_go_premium_btn').replace(/^\s*⭐\s*/, ''))}</span></button>
    </div>`;
}
function rtgNum(n) { return Number(n || 0).toLocaleString('en-US'); }
function rtgGoPremium() {
    if (rtgSheetOpen()) rtgClose();
    if (typeof openPremiumUpgradeModal === 'function') openPremiumUpgradeModal();
}
function rtgHints() {
    return rtgRules().slice(0, 30).map(r => ({ p: r.n || r.k, s: r.s }));
}
// 👯 אותו קובץ בדיוק כבר נמצא (נקרא, אושר, או נקרא עכשיו) - לפני ה-AI, כך שלא מתבזבזת פעולת AI (תיקון 12-25: אותו
// קובץ ״Terms of Use״ שהגיע בשני מיילים של הזמנה). dup_of 'kept' = המשתמש החזיר אותו בעצמו, ולא בודקים שוב
async function rtgHashDup(it) {
    if (!it.file_hash || it.dup_of === 'kept') return false;
    if (rtg.items.some(o => o !== it && o.file_hash === it.file_hash && (o.read_at || rtg.busy.has(o.id)))) return true;
    const { data } = await supabaseClient.from('receipt_inbox').select('id, read_at, status').eq('user_id', currentUserId).eq('file_hash', it.file_hash).neq('id', it.id).neq('status', 'ignored').limit(20);
    return (data || []).some(r => r.read_at || r.status === 'approved');
}
async function rtgReadOne(it) {
    if (await rtgHashDup(it)) {
        const now = new Date().toISOString();
        const upd = { status: 'ignored', dup_of: 'file', reviewed_at: now, read_at: now, ai: { dupFile: true } };
        const { error } = await supabaseClient.from('receipt_inbox').update(upd).eq('id', it.id);
        if (error) throw new Error('db');
        Object.assign(it, upd);
        rtg.items = rtg.items.filter(x => x !== it); rcpMail.items = rtg.items; rtg.sel.delete(it.id); rtg.nIgnored++;
        return;
    }
    const { data: sd } = await supabaseClient.auth.getSession();
    const token = sd && sd.session ? sd.session.access_token : null;
    if (!token) throw new Error('auth');
    let out;
    try {
        const res = await fetch(`${SUPABASE_URL}/functions/v1/scan-receipt`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ ...(it.file_path ? { path: it.file_path } : { inbox_id: it.id }), direction: 'in', classify: true, row_id: it.id, lang: currentLang, hints: rtgHints() }),
        });
        out = await res.json().catch(() => ({}));
        if (res.status === 429 || (out && out.error === 'rate_limited')) throw new Error('rate');
    } catch (e) { if (e && e.message === 'rate') throw e; throw new Error('net'); }
    if (out && out.error === 'limit_reached') { const e = new Error('limit'); e.scope = out.scope || ''; e.limit = Number(out.limit) || 0; throw e; }
    const now = new Date().toISOString();
    if (!out || out.error || !out.fields) {
        // מסמך שלא נקרא (ארוך מדי, סוג לא נתמך...) - לא מנסים שוב; נשאר ב"דורש בדיקה" עם "לא נקרא"
        if (['too_many_pages', 'too_big', 'unsupported_type', 'no_extraction', 'not_found'].includes(out && out.error)) {
            const upd = { ai: { error: String(out.error).slice(0, 30) }, read_at: now };
            await supabaseClient.from('receipt_inbox').update(upd).eq('id', it.id);
            Object.assign(it, upd);
            return;
        }
        throw new Error('net');
    }
    const sg = out.suggest || {};
    const ai = { fields: out.fields, ref: sg.ref_number || null, kind0: sg.kind || null };
    Object.assign(it, { ai, doc_kind: sg.kind || null });
    let scope = RTG_SCOPES.includes(sg.scope) ? sg.scope : null, conf = sg.confidence || null, src = 'ai_suggested', reason = sg.reason || null;
    const rule = rtgRuleFor(it);
    if (rule) { scope = rule.s; conf = 'high'; src = 'vendor_rule'; }
    // חשבון Gmail שסומן "בית" / "עסק" - תמיד לשם (גם לפני כלל של ספק)
    const acct = rtgAcctScope(it);
    if (acct) { scope = acct; conf = 'high'; src = 'vendor_rule'; }
    // הועבר ביד לפני שה-AI סיים - הבחירה של המשתמש נשארת
    if (it.class_source === 'user_override' && RTG_SCOPES.includes(it.suggested_scope)) { scope = it.suggested_scope; conf = 'high'; src = 'user_override'; }
    const upd = { ai, suggested_scope: scope, confidence: scope ? (conf || 'low') : null, reason, class_source: scope ? src : null, doc_kind: sg.kind || null, read_at: now };
    const dup = await rtgDupCheck(it);
    if (dup.of) { upd.status = 'ignored'; upd.dup_of = dup.of; upd.reviewed_at = now; }
    if (dup.warn) ai.dupWarn = true;
    if (dup.paidSaved) ai.paidSaved = true;
    const { error } = await supabaseClient.from('receipt_inbox').update(upd).eq('id', it.id);
    if (error) throw new Error('db');
    Object.assign(it, upd);
    if (dup.of) { rtg.items = rtg.items.filter(x => x !== it); rcpMail.items = rtg.items; rtg.sel.delete(it.id); rtg.nIgnored++; }
}
// 👯 כפילויות - רק התאמה חזקה. { of: 'file' | 'receipt:<id>' | 'inbox:<id>' } = אותו מסמך בדיוק; warn = אותו ספק ואותו
// מספר חשבונית אבל פרטים אחרים; paidSaved = קבלה על חשבונית שכבר נשמרה
async function rtgDupCheck(it) {
    const res = {};
    if (it.dup_of === 'kept') return res;
    if (it.file_hash) {
        // רק מול עותק שכבר נקרא או אושר - כך הראשון שנקרא נשאר, והעותק השני הוא שמדולג
        const { data } = await supabaseClient.from('receipt_inbox').select('id, read_at, status').eq('user_id', currentUserId).eq('file_hash', it.file_hash).neq('id', it.id).neq('status', 'ignored').limit(20);
        if ((data || []).some(r => r.read_at || r.status === 'approved')) { res.of = 'file'; return res; }
    }
    const num = rtgV(it, 'number'), vk = rtgVendorKey(it);
    const same = (o, date, amount, cur) => date === rtgV(it, 'date') && Number(amount) === Number(rtgV(it, 'total')) && String(cur || '').toUpperCase() === String(rtgV(it, 'currency') || '').toUpperCase();
    if (num && vk) {
        const { data } = await supabaseClient.from('receipts').select('id, party_name, receipt_date, amount, currency').eq('user_id', currentUserId).eq('doc_number', String(num)).limit(20);
        const hits = (data || []).filter(r => rtgNorm(r.party_name) === vk);
        const exact = hits.find(r => same(r, r.receipt_date, r.amount, r.currency));
        if (exact) { res.of = `receipt:${exact.id}`; return res; }
        if (hits.length) res.warn = true;
        const twin = rtg.items.find(o => o !== it && o.read_at && rtgV(o, 'number') && String(rtgV(o, 'number')) === String(num) && rtgVendorKey(o) === vk);
        if (twin) {
            if (same(twin, rtgV(twin, 'date'), rtgV(twin, 'total'), rtgV(twin, 'currency'))) { res.of = `inbox:${twin.id}`; return res; }
            res.warn = true;
        }
    }
    const ref = it.ai && it.ai.ref;
    if (ref && vk && it.doc_kind !== 'invoice') {
        const { data } = await supabaseClient.from('receipts').select('id, party_name').eq('user_id', currentUserId).eq('doc_number', String(ref)).limit(10);
        if ((data || []).some(r => rtgNorm(r.party_name) === vk)) res.paidSaved = true;
    }
    return res;
}

// ---------- הקופסה במסך הראשי ----------
// ⏳ הכרטיס הגדול בזמן העבודה (בקשתה 12-25: "כפתור גדול ויפה של לא לגעת, הוא עדיין קורא ומחלק - עד שהוא מסיים"):
// ניצוץ זוהר, "רק רגע - ה-AI עדיין קורא וממיין", פס התקדמות וספירה כוללת. בא במקום "למיון ואישור" עד הסוף
function rtgWorkHtml() {
    const spark = typeof SPARK_SVG !== 'undefined' ? SPARK_SVG : '';
    const { done, total } = rtgProgress();
    const pct = total ? Math.max(4, Math.round(done / total * 100)) : 4;
    const count = total ? rcpEsc(t('rtg_of')).replace('{n}', '<bdi>' + rtgNum(done) + '</bdi>').replace('{total}', '<bdi>' + rtgNum(total) + '</bdi>') : '';
    return '<div class="rtg-work" role="status" aria-live="polite">'
        + '<span class="rtg-work-ic" aria-hidden="true">' + spark + '</span>'
        + '<span class="rtg-work-t">' + rcpEsc(t('rtg_working')) + '</span>'
        + '<span class="rtg-work-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span>'
        + (count ? '<span class="rtg-work-n">' + count + '</span>' : '')
        + '</div>';
}
function rtgReadingHtml() {
    if (rtgWorking()) return rtgWorkHtml();
    if (rtg.demo) return '';
    const spark = typeof SPARK_SVG !== 'undefined' ? SPARK_SVG : '';
    const waiting = rtgUnread();
    if (waiting && rtg.limit && rtg.limitScope === 'free_triage') return rtgTrialHtml();
    if (waiting && (rtg.limit || rtg.items.some(it => !it.read_at && (it._failed || !rtgFresh(it))))) {
        return `<div class="rtg-reading is-wait">${spark}<span>${rcpEsc(t('rtg_wait_ai')).replace('{n}', `<bdi>${waiting}</bdi>`)}</span><button type="button" class="rcp-small-btn is-main" onclick="rtgContinue()">${rcpEsc(t('rtg_continue'))}</button></div>`;
    }
    return '';
}
// הקבוצות: בזמן העבודה - רק מה שכבר נקרא, ואי אפשר לפתוח עדיין; בהדגמה של הסיור - מספרים של הדגמה
function rtgGroupCounts(working) {
    const keys = ['business', 'home', 'check'];
    if (rtg.demo) {
        const n = rtg.demo.n, b = Math.round(n * 38 / 88), h = Math.round(n * 15 / 88);
        return [['business', b], ['home', h], ['check', Math.max(0, n - b - h)]];
    }
    return keys.map(k => [k, rtg.items.filter(it => (!working || it.read_at || rtgUserSet(it)) && rtgGroup(it) === k).length]);
}
function rtgBoxHtml() {
    const working = rtgWorking();
    if (!rtg.items.length && !working && !rtg.demo) return '';
    const g = rtgGroupCounts(working);
    const off = working || !!rtg.demo;
    const chips = g.map(([k, n]) => off
        ? '<span class="rtg-gchip is-' + k + ' is-off"><bdi class="rtg-gchip-n">' + n + '</bdi><span class="rtg-gchip-t">' + rcpEsc(t('rtg_g_' + k)) + '</span></span>'
        : '<button type="button" class="rtg-gchip is-' + k + '" onclick="rtgOpen(\'' + k + '\')"><bdi class="rtg-gchip-n">' + n + '</bdi><span class="rtg-gchip-t">' + rcpEsc(t('rtg_g_' + k)) + '</span></button>').join('');
    const open = working ? '' : rtg.demo
        ? '<span class="btn-primary rtg-open-btn" aria-hidden="true">' + RTG_ICON.stack + '<span>' + rcpEsc(t('rtg_open')) + '</span></span>'
        : '<button type="button" class="btn-primary rtg-open-btn" onclick="rtgOpen()">' + RTG_ICON.stack + '<span>' + rcpEsc(t('rtg_open')) + '</span></button>';
    rtg._w = working;
    return '<div class="rtg-box' + (working ? ' is-working' : '') + '">'
        + rtgReadingHtml()
        + '<div class="rtg-box-groups">' + chips + '</div>'
        + open
        + (rtgOwner() && !rtg.demo ? '<button type="button" class="rtg-reset-btn" onclick="rtgOwnerReset()">' + rcpEsc(t('rtg_reset')) + '</button>' : '')
        + '</div>';
}
function rtgContinue() {
    if (rtg.limit && rtg.limitScope === 'free_triage') { rtgGoPremium(); return; }
    if (rtg.limit) { rtg.limit = false; }
    rtgQueueRun(true).then(() => { if (rtg.limit && rtg.limitScope !== 'free_triage' && typeof openAiTopupSheet === 'function') openAiTopupSheet(); });
}

// ---------- חלון המיון ----------
function rtgOpen(group) {
    if (group) rtg.group = group;
    else {
        const first = ['business', 'home', 'check'].find(k => rtgInGroup(k).length);
        if (first) rtg.group = first;
    }
    rtg.view = 'list'; rtg.open = null; rtg.sel.clear();
    rtgRender();
    openModal('modal-rcp-triage');
}
function rtgClose() { closeModal('modal-rcp-triage'); }
function rtgHeadHtml(titleKey, back) {
    return `<div class="rcp-det-head rtg-head">
        ${back ? `<button type="button" class="rcp-icon-btn" onclick="rtgView('list')" aria-label="${rcpEsc(t('rcp_back'))}">${RTG_ICON.back}</button>` : ''}
        <h3 id="rtg-title">${rcpEsc(t(titleKey))}</h3>
        ${back ? '' : `<button type="button" class="settings-info-btn" aria-expanded="false" aria-controls="rtg-info" aria-label="${rcpEsc(t('rcp_info_aria'))}" onclick="toggleSettingsInfo(this)">i</button>
        <button type="button" class="rcp-icon-btn" onclick="rtgView('rules')" aria-label="${rcpEsc(t('rtg_rules'))}" title="${rcpEsc(t('rtg_rules'))}">${RTG_ICON.gear}</button>`}
        <button type="button" class="rcp-icon-btn" onclick="rtgClose()" aria-label="${rcpEsc(t('close_btn'))}">${RCP_SVG.x}</button>
    </div>${back ? '' : `<p class="settings-info-text hidden" id="rtg-info">${rcpEsc(t('rtg_info'))}</p>`}`;
}
function rtgView(v) { rtg.view = v; rtg.open = null; if (v !== 'list') rtg.sel.clear(); if (v === 'ignored') rtgLoadIgnored(); rtgRender(); }
function rtgRender() {
    const body = document.getElementById('rtg-body');
    if (!body) return;
    const scrollEl = body.closest('.modal-sheet');
    const keep = scrollEl ? scrollEl.scrollTop : 0;
    if (rtg.view === 'rules') body.innerHTML = rtgRulesHtml();
    else if (rtg.view === 'ignored') body.innerHTML = rtgIgnoredHtml();
    else body.innerHTML = rtgListHtml();
    if (scrollEl) scrollEl.scrollTop = keep;
}
function rtgListHtml() {
    const groups = ['business', 'home', 'check'];
    const high = rtg.items.filter(rtgIsHigh);
    const rows = rtgInGroup(rtg.group);
    const allOn = rows.length > 0 && rows.every(it => rtg.sel.has(it.id));
    const tabs = `<div class="rtg-tabs" role="tablist">${groups.map(g => {
        const n = rtgInGroup(g).length, on = g === rtg.group;
        return `<button type="button" role="tab" aria-selected="${on}" class="rtg-tab is-${g}${on ? ' is-on' : ''}" onclick="rtgSetGroup('${g}')"><span class="rtg-tab-t">${rcpEsc(t('rtg_g_' + g))}</span><bdi class="rtg-tab-n">${n}</bdi></button>`;
    }).join('')}</div>`;
    const highCard = high.length ? `<div class="rtg-high">
        <span class="rtg-high-t">${rcpEsc(t('rtg_high_n')).replace('{n}', `<bdi>${high.length}</bdi>`)}</span>
        <button type="button" class="btn-primary rtg-high-btn" onclick="rtgApproveHigh()">${RTG_ICON.check}<span>${rcpEsc(t('rtg_approve_high'))}</span></button>
    </div>` : '';
    const list = rows.length
        ? `<div class="rtg-tools"><label class="rtg-all"><input type="checkbox" ${allOn ? 'checked' : ''} onchange="rtgSelectAll(this.checked)"><span>${rcpEsc(t('rtg_select_all'))}</span></label></div>
           <ul class="rtg-list">${rows.map(rtgRowHtml).join('')}</ul>`
        : `<p class="rtg-empty">${rcpEsc(t(rtg.items.length ? 'rtg_empty_group' : 'rtg_empty'))}</p>`;
    const ignoredLink = rtg.nIgnored ? `<button type="button" class="rtg-ign-link" onclick="rtgView('ignored')">${RTG_ICON.skip}<span>${rcpEsc(t('rtg_g_ignored'))}</span><bdi>${rtg.nIgnored}</bdi></button>` : '';
    return rtgHeadHtml('rtg_title') + rtgReadingHtml() + highCard + tabs + list + ignoredLink + rtgBulkHtml();
}
function rtgBadges(it) {
    const out = [];
    if (!it.read_at) {
        out.push(`<span class="rtg-badge is-wait">${rcpEsc(t(rtg.busy.has(it.id) ? 'rcp_ai_reading' : 'rtg_unread'))}</span>`);
        return out.join('');
    }
    if (it.suggested_scope) {
        const conf = rtgUserSet(it) ? '' : `<i class="rtg-dot is-${it.confidence || 'low'}" aria-hidden="true"></i>`;
        out.push(`<span class="rtg-badge is-scope is-${it.suggested_scope}">${conf}${rcpEsc(t(RTG_SCOPE_KEY[it.suggested_scope]))}</span>`);
    }
    if (it.doc_kind && it.doc_kind !== 'invoice') out.push(`<span class="rtg-badge is-kind${rtgCredit(it) ? ' is-credit' : ''}">${rcpEsc(t(RTG_KIND_KEY[it.doc_kind]))}</span>`);
    rtgWarns(it).forEach(k => out.push(`<span class="rtg-badge is-warn">${rcpEsc(t(k))}</span>`));
    return out.join('');
}
function rtgThumb(it) {
    const isImg = /^image\//.test(it.file_type || '');
    const url = it.file_path ? (rcpSigned.get(it.file_path) || {}).url : '';
    if (it.file_path) return `<button type="button" class="rcp-thumb rtg-thumb${isImg && url ? '' : ' is-icon'}" onclick="rtgFileView('${it.id}')" aria-label="${rcpEsc(t('rcp_open'))}">${isImg && url ? `<img src="${rcpEsc(url)}" alt="" loading="lazy">` : RCP_SVG.doc}</button>`;
    // ברשימת "למיון בסוף" הטקסט לא נטען מראש (rcpMailText טוען אותו כשנוגעים)
    if (it.body_text || (it.status === 'ignored' && !it.file_path)) return `<button type="button" class="rcp-thumb rtg-thumb is-icon" onclick="rcpMailText('${it.id}')" aria-label="${rcpEsc(t('rcp_mail_text'))}">${RCP_MAIL_SVG}</button>`;
    return `<span class="rcp-thumb rtg-thumb is-icon">${RCP_MAIL_SVG}</span>`;
}
function rtgMeta(it) {
    const d = rtgV(it, 'date');
    const parts = [rcpEsc(d ? rcpDateLabel(d) : rcpMailDay(it))];
    const m = rtgMoney(it);
    if (m) parts.push(`<bdi class="rtg-amt">${rcpEsc(m)}</bdi>`);
    const num = rtgV(it, 'number');
    if (num) parts.push(`<bdi>${rcpEsc(String(num))}</bdi>`);
    return parts.join(' · ');
}
function rtgRowHtml(it) {
    const sel = rtg.sel.has(it.id), open = rtg.open === it.id;
    return `<li class="rtg-row${sel ? ' is-sel' : ''}${open ? ' is-open' : ''}" data-id="${it.id}">
        <div class="rtg-row-top">
            <label class="rtg-check"><input type="checkbox" ${sel ? 'checked' : ''} onchange="rtgSelect('${it.id}', this.checked)" aria-label="${rcpEsc(rtgTitle(it))}"></label>
            ${rtgThumb(it)}
            <button type="button" class="rtg-row-main" onclick="rtgToggle('${it.id}')" aria-expanded="${open}">
                <span class="rtg-name"><bdi>${rcpEsc(rtgTitle(it))}</bdi></span>
                <span class="rtg-meta">${rtgMeta(it)}</span>
                <span class="rtg-badges">${rtgBadges(it)}</span>
            </button>
        </div>
        ${open ? rtgPanelHtml(it) : ''}
    </li>`;
}
function rtgPanelHtml(it) {
    const byAcct = it.class_source === 'vendor_rule' && rtgAcctScope(it) === it.suggested_scope;
    const src = byAcct ? t('rtg_src_acct') : it.class_source === 'vendor_rule' ? t('rtg_src_rule') : it.class_source === 'user_override' ? t('rtg_src_user') : '';
    const conf = it.suggested_scope && !rtgUserSet(it) && it.confidence ? t('rtg_conf_' + it.confidence) : '';
    const why = [it.reason || '', conf, src].filter(Boolean).map(rcpEsc).join(' · ');
    const vk = rtgVendorKey(it), rule = rtgRuleFor(it);
    const ruleOn = rtg.rule[it.id] != null ? rtg.rule[it.id] : !!rule;
    const seg = `<div class="rcp-seg rtg-scope-seg" role="group" aria-label="${rcpEsc(t('rcp_cat_label'))}">${RTG_SCOPES.map(s => `<button type="button" aria-pressed="${it.suggested_scope === s}" class="${it.suggested_scope === s ? 'is-on' : ''}" onclick="rtgSetScope('${it.id}','${s}')">${rcpEsc(t(RTG_SCOPE_KEY[s]))}</button>`).join('')}</div>`;
    return `<div class="rtg-panel">
        ${why ? `<p class="rtg-why">${why}</p>` : ''}
        ${it.read_at ? seg : ''}
        <div class="rtg-panel-opts">
            ${vk && it.read_at ? `<label class="rtg-opt"><input type="checkbox" ${ruleOn ? 'checked' : ''} onchange="rtgRuleToggle('${it.id}', this.checked)"><span>${rcpEsc(t('rtg_rule'))}</span></label>` : ''}
            ${it.read_at ? `<label class="rtg-opt"><input type="checkbox" ${rtgCredit(it) ? 'checked' : ''} onchange="rtgSetCredit('${it.id}', this.checked)"><span>${rcpEsc(t('rtg_kind_credit'))}</span></label>` : ''}
        </div>
        <div class="rtg-panel-acts">
            <button type="button" class="btn-primary rtg-ok" onclick="rtgApproveOne('${it.id}')">${RTG_ICON.check}<span>${rcpEsc(t('rtg_approve'))}</span></button>
            <button type="button" class="rcp-small-btn" onclick="rtgEdit('${it.id}')">${RTG_ICON.pencil}<span>${rcpEsc(t('rtg_edit'))}</span></button>
            <button type="button" class="rcp-small-btn" onclick="rtgSkip(['${it.id}'])">${RTG_ICON.skip}<span>${rcpEsc(t('rtg_skip'))}</span></button>
            <button type="button" class="rcp-small-btn" onclick="rtgOrig('${it.id}')">${RTG_ICON.mail}<span>${rcpEsc(t('rtg_orig'))}</span></button>
            <button type="button" class="rcp-small-btn rtg-del-btn" onclick="rtgDelete(['${it.id}'])">${RTG_ICON.del}<span>${rcpEsc(t('rcp_delete'))}</span></button>
        </div>
    </div>`;
}
function rtgBulkHtml() {
    const n = rtg.sel.size;
    if (!n) return '';
    return `<div class="rtg-bulk" role="region" aria-label="${rcpEsc(t('rtg_selected').replace('{n}', n))}">
        <div class="rtg-bulk-head"><span class="rtg-bulk-n">${rcpEsc(t('rtg_selected')).replace('{n}', `<bdi>${n}</bdi>`)}</span>
            <button type="button" class="btn-primary rtg-bulk-ok" onclick="rtgApprove([...rtg.sel])">${RTG_ICON.check}<span>${rcpEsc(t('rtg_approve_sel'))}</span></button></div>
        <div class="rtg-bulk-acts">
            ${RTG_SCOPES.map(s => `<button type="button" class="rcp-small-btn" onclick="rtgBulkScope('${s}')">${rcpEsc(t(RTG_MOVE_KEY[s]))}</button>`).join('')}
            <button type="button" class="rcp-small-btn" onclick="rtgSkip([...rtg.sel])">${RTG_ICON.skip}<span>${rcpEsc(t('rtg_skip'))}</span></button>
            <button type="button" class="rcp-small-btn rtg-del-btn" onclick="rtgDelete([...rtg.sel])">${RTG_ICON.del}<span>${rcpEsc(t('rcp_delete'))}</span></button>
        </div>
    </div>`;
}
function rtgSetGroup(g) { rtg.group = g; rtg.open = null; rtg.sel.clear(); rtgRender(); }
function rtgToggle(id) { rtg.open = rtg.open === id ? null : id; rtgRender(); }
function rtgSelect(id, on) { if (on) rtg.sel.add(id); else rtg.sel.delete(id); rtgRender(); }
function rtgSelectAll(on) { rtgInGroup(rtg.group).forEach(it => { if (on) rtg.sel.add(it.id); else rtg.sel.delete(it.id); }); rtgRender(); }

// ---------- שינויים ----------
async function rtgUpdate(it, upd) {
    const { error } = await supabaseClient.from('receipt_inbox').update(upd).eq('id', it.id);
    if (error) { showAppToast(t('rcp_mail_err'), 'error'); return false; }
    Object.assign(it, upd);
    return true;
}
// שינוי ידני: הספק מקבל את הבחירה גם בפריטים האחרים שלו כשמסומן "תמיד ככה לספק הזה"
async function rtgSetScope(id, scope, quiet) {
    const it = rtg.items.find(x => x.id === id);
    if (!it || !RTG_SCOPES.includes(scope)) return;
    const ruleOn = rtg.rule[id] != null ? rtg.rule[id] : !!rtgRuleFor(it);
    if (!(await rtgUpdate(it, { suggested_scope: scope, class_source: 'user_override' }))) return;
    if (ruleOn) await rtgAddRule(it, scope);
    if (!quiet) rtgPaint();
}
async function rtgBulkScope(scope) {
    const ids = [...rtg.sel];
    for (const id of ids) await rtgSetScope(id, scope, true);
    rtg.sel.clear();
    rtg.group = scope === 'home' ? 'home' : 'business';
    showAppToast(t('rtg_moved_n').replace('{n}', ids.length));
    rtgPaint();
}
async function rtgRuleToggle(id, on) {
    const it = rtg.items.find(x => x.id === id);
    if (!it) return;
    rtg.rule[id] = on;
    if (on && it.suggested_scope) await rtgAddRule(it, it.suggested_scope);
    else if (!on) { const k = rtgVendorKey(it); rtgSaveRules(rtgRules().filter(r => r.k !== k)); }
    rtgPaint();
}
async function rtgAddRule(it, scope) {
    const k = rtgVendorKey(it);
    if (!k) return;
    const list = rtgRules().filter(r => r.k !== k);
    list.unshift({ k, n: rtgVendorName(it) || k, s: scope });
    rtgSaveRules(list);
    // אותו ספק בשאר הרשימה - לפי הכלל (רק מה שלא נבחר ידנית)
    for (const o of rtg.items) {
        if (o === it || !o.read_at || o.class_source === 'user_override' || rtgVendorKey(o) !== k) continue;
        await rtgUpdate(o, { suggested_scope: scope, confidence: 'high', class_source: 'vendor_rule' });
    }
}
async function rtgSetCredit(id, on) {
    const it = rtg.items.find(x => x.id === id);
    if (!it) return;
    const base = it.ai && it.ai.kind0 && !['credit_note', 'refund'].includes(it.ai.kind0) ? it.ai.kind0 : 'invoice';
    await rtgUpdate(it, { doc_kind: on ? (it.ai && it.ai.kind0 === 'refund' ? 'refund' : 'credit_note') : base });
    rtgPaint();
}
function rtgRemove(ids) {
    const set = new Set(ids);
    rtg.items = rtg.items.filter(x => !set.has(x.id));
    rcpMail.items = rtg.items;
    ids.forEach(id => rtg.sel.delete(id));
    if (set.has(rtg.open)) rtg.open = null;
}
// ⏭️ "למיון בסוף" (תיקון 12-25: "קצת נתקע ועבד בדילאי"): יוצא מהרשימה מיד, והשמירה בשרת אחר כך - בחלקים של 150
// (רשימה ארוכה של מזהים בבקשה אחת נתקעה). אם השמירה נכשלה - הפריטים חוזרים לרשימה
async function rtgSkip(ids) {
    const rows = ids.map(id => rtg.items.find(x => x.id === id)).filter(Boolean);
    if (!rows.length) return;
    ids = rows.map(r => r.id);
    const now = new Date().toISOString();
    rtgRemove(ids);
    rows.forEach(r => { r.status = 'ignored'; r.reviewed_at = now; });
    rtg.ignored = rows.concat(rtg.ignored.filter(x => !ids.includes(x.id)));
    rtg.nIgnored += ids.length;
    showAppToast(t('rtg_skipped_n').replace('{n}', ids.length));
    rtgPaint();
    const failed = [];
    for (let i = 0; i < ids.length; i += 150) {
        const part = ids.slice(i, i + 150);
        const { error } = await supabaseClient.from('receipt_inbox').update({ status: 'ignored', reviewed_at: now }).in('id', part).eq('user_id', currentUserId);
        if (error) failed.push(...part);
    }
    if (!failed.length) return;
    const back = rows.filter(r => failed.includes(r.id));
    back.forEach(r => { r.status = 'pending_review'; r.reviewed_at = null; });
    rtg.ignored = rtg.ignored.filter(x => !failed.includes(x.id));
    rtg.nIgnored = Math.max(0, rtg.nIgnored - back.length);
    rtg.items = back.concat(rtg.items);
    rcpMail.items = rtg.items;
    showAppToast(t('rcp_mail_err'), 'error');
    rtgPaint();
}

// ---------- אישור ----------
function rtgPayload(it) {
    const total = Number(rtgV(it, 'total')), date = String(rtgV(it, 'date') || ''), cur = String(rtgV(it, 'currency') || '').trim().toUpperCase();
    if (!(total > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^[A-Z]{3}$/.test(cur)) return null;
    if (!it.file_path && !it.body_text) return null;
    const scope = it.suggested_scope;
    if (!RTG_SCOPES.includes(scope)) return null;
    const num = k => { const v = rtgV(it, k); return v != null && isFinite(Number(v)) ? Math.round(Number(v) * 100) / 100 : null; };
    const str = (k, max) => { const v = rtgV(it, k); return v != null ? String(v).trim().slice(0, max) || null : null; };
    const type = RCP_TYPES.includes(rtgV(it, 'doc_type')) ? rtgV(it, 'doc_type') : null;
    const subj = rcpMailSubject(it.subject);
    return {
        direction: 'in', doc_type: type, doc_type_other: type === 'other' ? str('doc_type_other', 80) : null,
        party_name: str('party', 200), doc_number: str('number', 80), receipt_date: date,
        amount: Math.round(total * 100) / 100, amount_before_vat: num('net'), vat_amount: num('vat'), currency: cur.slice(0, 12),
        category: scope === 'home' ? 'home' : 'business', is_mixed: scope === 'mixed', is_credit: rtgCredit(it),
        class_source: it.class_source || 'ai_suggested', edited: false, tag: null,
        note: subj && !it.file_path ? subj.slice(0, 500) : null,
        file_path: it.file_path || null, file_name: it.file_path ? (it.file_name || null) : null, file_type: it.file_path ? (it.file_type || null) : null,
        image_url: null, warranty_until: null, return_until: null,
    };
}
// אושר: שורה ב-receipts, והשורה במייל נשארת approved (כך המייל לא חוזר)
async function rtgApproveItem(it) {
    const p = rtgPayload(it);
    if (!p) return 'need';
    const { data, error } = await supabaseClient.from('receipts').insert({ user_id: currentUserId, username: currentUsername, ...p }).select('id').single();
    if (error || !data) return 'err';
    await supabaseClient.from('receipt_inbox').update({ status: 'approved', receipt_id: data.id, reviewed_at: new Date().toISOString() }).eq('id', it.id);
    return 'ok';
}
async function rtgApprove(ids) {
    const list = ids.map(id => rtg.items.find(x => x.id === id)).filter(Boolean).filter(it => !rtg.busy.has(it.id));
    if (!list.length) return;
    let ok = 0, need = 0, err = 0;
    const done = [];
    for (const it of list) {
        rtg.busy.add(it.id);
        const r = await rtgApproveItem(it);
        rtg.busy.delete(it.id);
        if (r === 'ok') { ok++; done.push(it.id); } else if (r === 'need') need++; else err++;
    }
    rtgRemove(done);
    if (ok) showAppToast(t('rtg_approved_n').replace('{n}', ok));
    if (need) showAppToast(t('rtg_need_fix').replace('{n}', need), 'error');
    if (err && !ok) showAppToast(t('rcp_mail_err'), 'error');
    rtgPaint();
    rtgRefreshLists();
}
function rtgApproveHigh() { rtgApprove(rtg.items.filter(rtgIsHigh).map(x => x.id)); }
// אישור של פריט אחד: חסר סכום / תאריך / מטבע או שעוד לא נבחר עסק / בית - נפתח הטופס להשלמה
async function rtgApproveOne(id) {
    const it = rtg.items.find(x => x.id === id);
    if (!it) return;
    if (!rtgPayload(it)) { rtgEdit(id); return; }
    await rtgApprove([id]);
}
function rtgRefreshLists() {
    if (typeof currentReceiptCategory !== 'undefined' && currentReceiptCategory && document.querySelector('#receipts-section .subview-panel.open') && typeof loadReceipts === 'function') loadReceipts(currentReceiptCategory);
}
// ✏️ עריכה: הטופס הרגיל עם מה שה-AI קרא. "שמירה" שם = אישור, עם הסימון "נערך ידנית"
function rtgEdit(id) {
    const it = rtg.items.find(x => x.id === id);
    if (!it) return;
    const scope = it.suggested_scope || 'business';
    rtgClose();
    rcpMailAdd(id, scope === 'home' ? 'home' : 'business', it.ai && it.ai.fields ? it.ai.fields : null);
    if (!rcpDraft) return;
    rcpDraft.triage = { id, scope, source: it.class_source || null, group: rtg.group };
    rcpDraft.mixed = scope === 'mixed';
    rcpDraft.credit = rtgCredit(it);
    rcpRenderForm();
}
// אחרי "שמירה" בטופס שנפתח מהמיון (receipts.js submitReceiptEntry)
async function rtgFormSaved(inboxId, receiptId, triage) {
    await supabaseClient.from('receipt_inbox').update({ status: 'approved', receipt_id: receiptId || null, edited: true, reviewed_at: new Date().toISOString() }).eq('id', inboxId);
    rtgRemove([inboxId]);
    rtgPaint();
    if (triage && rtg.items.length) setTimeout(() => rtgOpen(triage.group), 350);
}

// הקובץ (גם של מה שדולג)
async function rtgFileView(id, row) {
    const it = row || rtg.items.find(x => x.id === id) || rtg.ignored.find(x => x.id === id);
    if (!it || !it.file_path) return;
    await rcpSign([it.file_path]);
    const url = (rcpSigned.get(it.file_path) || {}).url;
    if (!url) { showAppToast(t('receipt_photo_failed'), 'error'); return; }
    if (/^image\//.test(it.file_type || '')) openReceiptViewer('draft', [{ id: 'draft', localUrl: url }]);
    else window.open(url, '_blank', 'noopener');
}

// ---------- המייל המקורי ----------
function rtgOrig(id) {
    const it = rtg.items.find(x => x.id === id) || rtg.ignored.find(x => x.id === id);
    if (it) rtgOrigRow(it);
}
// ממסמך שכבר נשמר (מסך הפרטים): השורה שלו במייל נשארה "אושר", עם הקישור אליו
async function rtgOrigOfReceipt(receiptId) {
    if (!supabaseClient || !currentUserId) return;
    const { data } = await supabaseClient.from('receipt_inbox').select('id, email_id, subject, from_addr, received_at, file_name, file_path, file_type, body_text')
        .eq('user_id', currentUserId).eq('receipt_id', receiptId).limit(1);
    const it = data && data[0];
    if (!it) { showAppToast(t('rcp_mail_err'), 'error'); return; }
    if (!rcpMail.items.some(x => x.id === it.id)) rcpMail.items = rcpMail.items.concat([it]);   // לצפייה בקובץ / בטקסט
    rtgOrigRow(it);
}
function rtgOrigRow(it) {
    const id = it.id;
    const m = String(it.email_id || '').match(/^gmail:([0-9a-f]+)$/);
    if (m) {
        // כמה חשבונות Gmail: החשבון שממנו הקובץ הגיע (התג בשם הקובץ), אחרת הראשון
        const em = typeof gmlEmailOf === 'function' ? gmlEmailOf(it.file_path) : '';
        const url = em ? `https://mail.google.com/mail/?authuser=${encodeURIComponent(em)}#all/${m[1]}` : `https://mail.google.com/mail/u/0/#all/${m[1]}`;
        window.open(url, '_blank', 'noopener');
        return;
    }
    if (it.body_text) { rcpMailText(id); return; }
    rtgInfo(it);
}
// מייל שהועבר עם קובץ: מי שלח, הנושא והתאריך, ופתיחת הקובץ
function rtgInfo(it) {
    document.querySelectorAll('.rtg-info-ov').forEach(x => x.remove());
    const ov = document.createElement('div');
    ov.className = 'rcp-mailtext-ov rtg-info-ov';
    const line = (k, v) => v ? `<div class="rtg-info-line"><span class="rtg-info-k">${rcpEsc(t(k))}</span><bdi>${rcpEsc(v)}</bdi></div>` : '';
    ov.innerHTML = `<div class="rcp-mailtext" role="dialog" aria-modal="true" aria-labelledby="rtg-info-t">
        <div class="rcp-det-head"><h3 id="rtg-info-t">${rcpEsc(t('rtg_orig'))}</h3><button type="button" class="rcp-icon-btn" data-a="close" aria-label="${rcpEsc(t('close_btn'))}">${RCP_SVG.x}</button></div>
        <div class="rtg-info-body">${line('rtg_i_subject', rcpMailSubject(it.subject))}${line('rtg_i_from', it.from_addr)}${line('rtg_i_date', rcpMailDay(it))}${line('rtg_i_file', it.file_name)}</div>
        ${it.file_path ? `<div class="rcp-mailtext-file"><button type="button" class="btn-primary" data-a="file">${rcpEsc(t('rcp_open'))}</button></div>` : ''}
    </div>`;
    ov.addEventListener('click', e => {
        const a = e.target.closest('[data-a]');
        if (a && a.dataset.a === 'file') { ov.remove(); rtgFileView(it.id, it); }
        else if ((a && a.dataset.a === 'close') || e.target === ov) ov.remove();
    });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
}

// ---------- דולגו ----------
// בלי הטקסט המלא של המייל (body_text) - הוא הכבד, והרשימה הזאת לא צריכה אותו (טקסט נטען רק כשפותחים אותו)
const RTG_IGN_COLS = 'id, subject, from_addr, received_at, created_at, file_path, file_name, file_type, file_hash, dup_of, ai, doc_kind, read_at, status, suggested_scope, confidence, class_source, reason';
async function rtgLoadIgnored() {
    const uid = currentUserId;
    rtg.ignLoading = true;
    const { data, error } = await supabaseClient.from('receipt_inbox').select(RTG_IGN_COLS).eq('user_id', uid).eq('status', 'ignored').order('received_at', { ascending: false }).range(0, 499);
    rtg.ignLoading = false;
    if (uid !== currentUserId) return;
    if (!error) {
        rtg.ignored = data || [];
        rtg.nIgnored = rtg.ignored.length;
    }
    if (rtg.view === 'ignored') rtgRender();
    // תמונות קטנות - אחרי שהרשימה כבר על המסך
    const pics = rtg.ignored.filter(x => x.file_path && /^image\//.test(x.file_type || '')).slice(0, 60).map(x => x.file_path);
    if (pics.length) rcpSign(pics).then(() => { if (rtg.view === 'ignored' && rtgSheetOpen()) rtgRender(); });
}
function rtgIgnoredHtml() {
    const rows = rtg.ignored;
    if (!rows.length && rtg.ignLoading) return rtgHeadHtml('rtg_g_ignored', true) + `<ul class="rtg-list is-ignored" aria-busy="true">${'<li class="rtg-row rtg-skel" aria-hidden="true"><span></span></li>'.repeat(3)}</ul>`;
    return rtgHeadHtml('rtg_g_ignored', true) + (rows.length ? `<ul class="rtg-list is-ignored">${rows.map(it => `<li class="rtg-row">
        <div class="rtg-row-top">
            ${rtgThumb(it)}
            <div class="rtg-row-main is-static">
                <span class="rtg-name"><bdi>${rcpEsc(rtgTitle(it))}</bdi></span>
                <span class="rtg-meta">${rtgMeta(it)}</span>
                <span class="rtg-badges">${it.dup_of && it.dup_of !== 'kept' ? `<span class="rtg-badge is-warn">${rcpEsc(t('rtg_dup'))}</span>` : ''}</span>
            </div>
            <span class="rtg-ign-acts">
                <button type="button" class="rcp-small-btn" onclick="rtgRestore('${it.id}')">${RTG_ICON.undo}<span>${rcpEsc(t('rtg_restore'))}</span></button>
                <button type="button" class="btn-delete-slot" onclick="rtgDelete(['${it.id}'])" aria-label="${rcpEsc(t('rcp_delete'))}">✕</button>
            </span>
        </div></li>`).join('')}</ul>` : `<p class="rtg-empty">${rcpEsc(t('rtg_empty_group'))}</p>`);
}
async function rtgRestore(id) {
    const it = rtg.ignored.find(x => x.id === id);
    if (!it) return;
    // 'kept' = הוחזר ביד, ולא נבדק שוב ככפילות; עותק שסומן לפני הקריאה - נקרא עכשיו
    const upd = { status: 'pending_review', dup_of: 'kept', reviewed_at: null };
    if (it.ai && it.ai.dupFile) { upd.read_at = null; upd.ai = null; }
    // השורה המלאה חוזרת מהשרת (הרשימה של "למיון בסוף" נטענת בלי הטקסט של המייל)
    const { data: full, error } = await supabaseClient.from('receipt_inbox').update(upd).eq('id', id).eq('user_id', currentUserId).select('*').maybeSingle();
    if (error) { showAppToast(t('rcp_mail_err'), 'error'); return; }
    rtg.ignored = rtg.ignored.filter(x => x.id !== id);
    rtg.nIgnored = rtg.ignored.length;
    Object.assign(it, full || {}, upd);
    rtg.items.unshift(it);
    rcpMail.items = rtg.items;
    rtgPaint();
    rtgQueueRun();
}
// 🗑️ "מחיקה" (בקשתה 12-25: "סתם טופס ריק... אם אני רוצה למחוק?"): מהרשימה, מ"למיון בסוף" או כמה יחד.
// הקובץ נמחק רק אם אף מסמך שמור לא משתמש בו
async function rtgDelete(ids) {
    ids = [].concat(ids || []);
    const rows = ids.map(id => rtg.items.find(x => x.id === id) || rtg.ignored.find(x => x.id === id)).filter(Boolean);
    if (!rows.length) return;
    const one = rows.length === 1;
    const ok = await rcpConfirm({
        icon: RCP_SVG.x,
        title: one ? t('rcp_mail_del_q') : t('rtg_del_n_q').replace('{n}', rows.length),
        text: one ? t(rows[0].file_path ? 'rcp_mail_del_msg' : 'rcp_mail_del_text') : t('rtg_del_n_msg'),
        yes: t('rcp_delete'), tone: 'soft',
    });
    if (!ok) return;
    const del = rows.map(r => r.id);
    for (let i = 0; i < del.length; i += 200) {
        const { error } = await supabaseClient.from('receipt_inbox').delete().in('id', del.slice(i, i + 200)).eq('user_id', currentUserId);
        if (error) { showAppToast(t('rcp_mail_err'), 'error'); return; }
    }
    const paths = rows.map(r => r.file_path).filter(Boolean);
    if (paths.length) {
        const { data } = await supabaseClient.from('receipts').select('file_path').eq('user_id', currentUserId).in('file_path', paths).limit(500);
        const used = new Set((data || []).map(r => r.file_path));
        const gone = paths.filter(p => !used.has(p));
        if (gone.length) supabaseClient.storage.from(RCP_BUCKET).remove(gone).catch(() => {});
    }
    const set = new Set(del);
    rtgRemove(del);
    rtg.ignored = rtg.ignored.filter(x => !set.has(x.id));
    if (rtg.view === 'ignored') rtg.nIgnored = rtg.ignored.length;
    else rtg.nIgnored = Math.max(0, rtg.nIgnored - rows.filter(r => r.status === 'ignored').length);
    showAppToast(one ? t('rcp_deleted_toast') : t('rtg_deleted_n').replace('{n}', rows.length));
    rtgPaint();
}

// ---------- כללים קבועים לספקים ----------
function rtgRulesHtml() {
    const list = rtgRules();
    return rtgHeadHtml('rtg_rules', true) + (list.length ? `<ul class="rtg-rules">${list.map((r, i) => `<li class="rtg-rule-row">
        <span class="rtg-rule-name"><bdi>${rcpEsc(r.n || r.k)}</bdi></span>
        <div class="rcp-seg rtg-scope-seg is-small" role="group" aria-label="${rcpEsc(r.n || r.k)}">${RTG_SCOPES.map(s => `<button type="button" aria-pressed="${r.s === s}" class="${r.s === s ? 'is-on' : ''}" onclick="rtgRuleSet(${i},'${s}')">${rcpEsc(t(RTG_SCOPE_KEY[s]))}</button>`).join('')}</div>
        <button type="button" class="btn-delete-slot" onclick="rtgRuleDel(${i})" aria-label="${rcpEsc(t('rtg_rule_del'))}">✕</button>
    </li>`).join('')}</ul>` : `<p class="rtg-empty">${rcpEsc(t('rtg_rules_empty'))}</p>`);
}
async function rtgRuleSet(i, scope) {
    const list = rtgRules();
    if (!list[i] || !RTG_SCOPES.includes(scope)) return;
    list[i].s = scope;
    rtgSaveRules(list);
    for (const o of rtg.items) {
        if (!o.read_at || o.class_source === 'user_override' || rtgVendorKey(o) !== list[i].k) continue;
        await rtgUpdate(o, { suggested_scope: scope, confidence: 'high', class_source: 'vendor_rule' });
    }
    rtgPaint();
}
function rtgRuleDel(i) {
    const list = rtgRules();
    if (!list[i]) return;
    list.splice(i, 1);
    rtgSaveRules(list);
    rtgPaint();
}

// ---------- 🧪 איפוס לבדיקה (רק המנהלת): מוחק את מה שממתין במייל ומאפס את Gmail - מסמכים שמורים נשארים ----------
function rtgOwner() { return typeof DEV_SUPERUSER_EMAILS !== 'undefined' && DEV_SUPERUSER_EMAILS.includes(String(currentUsername || '').toLowerCase()); }
async function rtgOwnerReset() {
    if (!rtgOwner() || !supabaseClient || !currentUserId) return;
    const ok = await rcpConfirm({ icon: RCP_SVG.x, title: t('rtg_reset_q'), text: t('rtg_reset_msg'), yes: t('rtg_reset'), tone: 'soft' });
    if (!ok) return;
    if (typeof gml !== 'undefined' && gml.run) gml.run.stop = true;
    const { data } = await supabaseClient.from('receipt_inbox').select('id, file_path, status').eq('user_id', currentUserId).range(0, 4999);
    // מה שאושר נשאר (המסמך שלו שמור, וכך המייל שלו לא נכנס שוב כפול)
    const rows = (data || []).filter(r => r.status !== 'approved');
    const { data: kept } = await supabaseClient.from('receipts').select('file_path').eq('user_id', currentUserId).not('file_path', 'is', null).range(0, 9999);
    const used = new Set((kept || []).map(r => r.file_path));
    const files = rows.filter(r => r.file_path && !used.has(r.file_path)).map(r => r.file_path);
    for (let i = 0; i < files.length; i += 100) await supabaseClient.storage.from(RCP_BUCKET).remove(files.slice(i, i + 100)).catch(() => {});
    for (let i = 0; i < rows.length; i += 200) await supabaseClient.from('receipt_inbox').delete().in('id', rows.slice(i, i + 200).map(r => r.id)).eq('user_id', currentUserId);
    if (typeof gmlResetAll === 'function') gmlResetAll();   // כל חשבונות ה-Gmail (עד 3)
    // 🔌 בקשתה 2026-12-25 ("תוציא את החיבור למייל שאנסה מחדש"): גם ההרשאה אצל Google מתבטלת, כדי שהחיבור הבא יתחיל
    // מאפס - עם החלון המלא של Google. בלי מפתח פעיל אי אפשר לבטל מכאן, ואז בכרטיס מופיע הקישור לדף ההרשאות של Google
    if (typeof gml !== 'undefined' && typeof gmlLib === 'function' && typeof gmlTokenOk === 'function') {
        const oa = gmlLib(), had = !!(oa && gmlTokenOk());
        if (had) { try { oa.revoke(gml.token, () => {}); } catch { /* פג ממילא */ } }
        gml.discLink = !had;
    }
    if (typeof gmlDropToken === 'function') gmlDropToken();
    rtg.items = []; rtg.ignored = []; rtg.nIgnored = 0; rcpMail.items = []; rtg.limit = false; rtg.limitScope = '';
    showAppToast(t('rtg_reset_done'));
    if (typeof gmlRedraw === 'function') gmlRedraw();
    rtgPaint();
}
