// 📥 gmail-import.js - "חיבור ל-Gmail" (אושר 2026-12-24, "בדרך הבטוחה... תבנה את זה בצורה הכי טובה").
// האפליקציה מחפשת ב-Gmail של המשתמש מיילים של חשבוניות וקבלות עם קובץ (PDF או צילום), ומכניסה רק את הקבצים
// לטיוטות של "חשבוניות מהמייל" (receipt_inbox) - בדיוק כמו מייל שהועבר לכתובת האישית, ושם ״לבית״ / ״לעסק״ שומרים.
// 🔒 הכול קורה בדפדפן: Google נותן מפתח קריאה בלבד לשעה אחת, הוא נשמר רק בזיכרון של הדף (לא באחסון, לא בשרת) ופג
// מעצמו. בשרת אין שום מפתח ל-Gmail, ולכן גם פריצה לשרת לא נותנת גישה למייל של אף אחד. גוף המייל לא נשמר - רק הקובץ,
// הנושא, השולח והתאריך. שום דבר לא נכנס לחשבוניות בלי בחירה של המשתמש.
// 🕰️ בחיבור הראשון בוחרים מאיזה זמן (שנה, שנתיים, 7 שנים, הכול), והחשבוניות נכנסות מהחדשה לישנה, עם ספירה על המסך.
// עצירה באמצע (או שהמפתח פג אחרי שעה) - בפעם הבאה ממשיכים מאותה נקודה. חשבוניות חדשות: נגיעה בשורה הזוהרת "חשבוניות
// חדשות מ-Gmail" (בחירתה 12-24 - הדפדפן לא מרשה לפתוח את החלון של Google בלי נגיעה); בתוך אותה שעה זה קורה לבד.
// ההתקדמות נשמרת בהעדפה המסונכרנת weekwise_gml_{u} (אותו דבר בכל מכשיר), וכל קובץ נכנס פעם אחת בלבד: הטבלה לא מקבלת
// את אותו מייל + אותו חלק פעמיים (receipt_inbox_once), ומה שכבר עבר לא נסרק שוב.
// 👥 עד 3 חשבונות Gmail (בקשתה 12-25): כל חשבון בתא משלו (weekwise_gml_{u}, _2, _3) עם ההתקדמות שלו; המפתח של
// Google הוא תמיד של חשבון אחד (tokEmail), ולשם הקובץ נוסף תג קצר של החשבון - ל"המייל המקורי" בחשבון הנכון.
// 🎁 בלי פרימיום ה-AI קורא וממיין בחינם עד 100 חשבוניות (פעם אחת); בפרימיום הייבוא הראשון (עד 1,000) לא נספר
// (scan-receipt, TRIAGE_FREE_LIMIT / FIRST_IMPORT_FREE).
// 🧪 עד האישור של Google רק חשבונות שהוגדרו כ"משתמשי בדיקה" יכולים להתחבר - ולכן הכפתור מופיע רק להם (GML_TEST_EMAILS
// והמנהלת). אחרי האישור: GML_PUBLIC = true. בלי GML_CLIENT_ID אין כפתור בכלל
'use strict';

const GML_CLIENT_ID = '378885407818-duehb4usej93sb441c91dlifcba0c1a5.apps.googleusercontent.com';   // פרויקט NOT10 Gmail (מזהה ציבורי, בלי סוד)
const GML_PUBLIC = false;
const GML_TEST_EMAILS = [];
const GML_SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';
const GML_API = 'https://gmail.googleapis.com/gmail/v1/users/me';
const GML_GOOGLE_PERMISSIONS = 'https://myaccount.google.com/connections';
const GML_TYPES = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const GML_EXT = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const GML_SINCE = [['1y', 1], ['2y', 2], ['7y', 7], ['all', 0]];
const GML_PAR = 3;                    // כמה מיילים במקביל
const GML_MIN_IMG = 30 * 1024;        // צילום קטן מזה = לוגו או חתימה, לא חשבונית
const GML_MAX_FILES = 10;             // קבצים ממייל אחד
const GML_AUTO_GAP = 10 * 60000;      // בתוך השעה של המפתח: עדכון לבד, לכל היותר פעם ב-10 דקות
const GML_ROW_GAP = 60 * 60000;       // השורה הזוהרת מופיעה שעה אחרי העדכון האחרון
const GML_OVERLAP = 600;              // החיפוש של "חדשות" חוזר 10 דקות אחורה (מייל שמגיע לחיפוש באיחור)
const GML_ICON = '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4.2 7.2 7.8 6 7.8-6"/><path d="M15.5 15.5h5M18 13v5"/></svg>';

const GML_MAX_ACCTS = 3;              // 👥 עד 3 חשבונות Gmail (בקשתה 2026-12-25: "מה קורה אם למישהו יש עוד מייל?")
// 📛 קבצים שהם לא חשבונית אף פעם (בשם הקובץ): תקנון, תנאי שימוש, מדיניות פרטיות, ניוזלטר, קטלוג... (תיקון 12-25:
// ״Terms of Use״ שהגיע עם אישורי הזמנה נכנס פעמיים)
const GML_NOT_INVOICE = /(^|[^a-z])(terms|conditions|t\s?&\s?cs?|privacy|policy|policies|gdpr|disclaimer|newsletter|brochure|catalog|catalogue|agb|cgv|datenschutz|widerruf)([^a-z]|$)|תקנון|תנאי.?שימוש|מדיניות|פרטיות/i;

// token + exp + uid + tokEmail: המפתח של Google (רק בזיכרון) ולאיזה חשבון הוא; run: הריצה שעכשיו (עם slot);
// since: הבחירה בכרטיס לפני החיבור; adding: הכרטיס של "חשבון Gmail נוסף" פתוח
let gml = { token: null, exp: 0, uid: null, tokEmail: '', run: null, since: '1y', lib: null, discLink: false, autoAt: 0, helpOpen: false, demo: null, adding: false };

function gmlClientId() { return window.__gmlClientId || GML_CLIENT_ID; }
function gmlMe() { return String(typeof currentUsername !== 'undefined' && currentUsername || '').toLowerCase(); }
function gmlAvailable() {
    if (!gmlClientId() || typeof currentUserId === 'undefined' || !currentUserId) return false;
    if (GML_PUBLIC || window.__gmlPublic) return true;
    const me = gmlMe();
    return (typeof DEV_SUPERUSER_EMAILS !== 'undefined' && DEV_SUPERUSER_EMAILS.includes(me)) || GML_TEST_EMAILS.includes(me);
}

// --- ההתקדמות (מסונכרנת): { email, since, top, low, done, n, last, off } - top/low/since בשניות ---
//   top = עד מתי נבדקו "החדשות"; low = עד לאן הגיעו אחורה; done = הגיעו עד since; n = כמה נכנסו; last = העדכון האחרון;
//   off = נותק. גם אחרי ניתוק ההתקדמות נשארת: חיבור מחדש של אותו חשבון ממשיך ממנה, כך שחשבונית שכבר נשמרה או נמחקה
//   לא חוזרת לטיוטות
// 👥 כל חשבון בתא משלו: תא 0 = weekwise_gml_{u} (כמו קודם), תא 1 = weekwise_gml_{u}_2, תא 2 = weekwise_gml_{u}_3
function gmlKey(slot) { const i = Number(slot) || 0; return `weekwise_gml_${currentUserId || 'x'}${i ? '_' + (i + 1) : ''}`; }
function gmlRaw(slot) {
    try {
        const s = JSON.parse(localStorage.getItem(gmlKey(slot)) || 'null');
        return s && typeof s === 'object' && s.email ? s : null;
    } catch { return null; }
}
function gmlState(slot) { const s = gmlRaw(slot); return s && !s.off ? s : null; }
function gmlSave(s, slot) {
    try { if (s) localStorage.setItem(gmlKey(slot), JSON.stringify(s)); else localStorage.removeItem(gmlKey(slot)); } catch { /* בלי אחסון */ }
}
// שמירה בזמן ריצה: אם בינתיים נותק (כאן או במכשיר אחר) - נשאר מנותק
function gmlKeep(st, slot) {
    const cur = gmlRaw(slot);
    if (cur && cur.off && cur.email === st.email) st.off = true;
    // "בית / עסק" של החשבון יכול להשתנות בזמן הריצה - נשאר מה שנבחר עכשיו
    if (cur && cur.email === st.email) { if (cur.to) st.to = cur.to; else delete st.to; }
    gmlSave(st, slot);
}
function gmlSlots() { return Array.from({ length: GML_MAX_ACCTS }, (_, i) => ({ i, st: gmlRaw(i) })); }
function gmlOn() { return gmlSlots().filter(x => x.st && !x.st.off); }   // החשבונות המחוברים
function gmlAnyOn() { return gmlOn().length > 0; }
function gmlSlotOf(email) { return gmlSlots().find(x => x.st && x.st.email === email) || null; }
// תא לחשבון חדש: ריק, ואם אין - של חשבון שנותק
function gmlFreeSlot() { const all = gmlSlots(); const f = all.find(x => !x.st) || all.find(x => x.st.off); return f ? f.i : null; }
// 🧪 איפוס של המנהלת: כל התאים (ערך בלי חשבון, כדי שגם המכשירים האחרים יתאפסו)
function gmlResetAll() {
    for (let i = 0; i < GML_MAX_ACCTS; i++) { try { localStorage.setItem(gmlKey(i), JSON.stringify({ reset: Date.now() })); } catch { /* */ } }
    gml.adding = false;
}
// 🏷️ תג קצר של החשבון בשם הקובץ (…-k<tag>.pdf), כדי ש"המייל המקורי" ייפתח בחשבון הנכון
function gmlTag(email) {
    let h = 0x811c9dc5;
    for (const ch of String(email || '').toLowerCase()) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(36).padStart(6, '0').slice(-6);
}
function gmlEmailOf(path) {
    const all = gmlSlots().filter(x => x.st);
    const m = String(path || '').match(/-k([0-9a-z]{6})\.[a-z]+$/);
    const hit = m && all.find(x => gmlTag(x.st.email) === m[1]);
    if (hit) return hit.st.email;
    const first = gmlRaw(0) || (all[0] && all[0].st);
    return first ? first.email : '';
}

// --- הספרייה של Google (נטענת רק למי שיש לו את הכפתור, ומראש - כדי שהנגיעה תפתח את החלון מיד) ---
function gmlLib() { return window.google && google.accounts && google.accounts.oauth2 ? google.accounts.oauth2 : null; }
function gmlLoadLib() {
    if (gmlLib()) return Promise.resolve(true);
    if (gml.lib) return gml.lib;
    gml.lib = new Promise(res => {
        const s = document.createElement('script');
        s.src = 'https://accounts.google.com/gsi/client';
        s.async = true;
        s.onload = () => res(!!gmlLib());
        s.onerror = () => { gml.lib = null; s.remove(); res(false); };
        document.head.appendChild(s);
    });
    return gml.lib;
}
function gmlPreload() { if (gmlAvailable()) gmlLoadLib(); }

// email: רק אם המפתח שייך לחשבון הזה
function gmlTokenOk(email) { return !!gml.token && gml.uid === currentUserId && Date.now() < gml.exp - 60000 && (!email || gml.tokEmail === email); }
function gmlDropToken() { gml.token = null; gml.exp = 0; gml.uid = null; gml.tokEmail = ''; }
// 👆 נקרא ישר מהנגיעה, בלי await לפני - אחרת הדפדפן חוסם את החלון של Google.
// opt.hint = החשבון שמבקשים (עדכון / חיבור מחדש); opt.pick = "חשבון Gmail נוסף" - Google מראה את רשימת החשבונות.
// then(email) - אחרי שהמפתח הגיע ונבדק של איזה חשבון הוא
function gmlAskToken(opt, then) {
    const oa = gmlLib();
    if (!oa) { gmlLoadLib(); showAppToast(t('gml_popup'), 'error'); return; }
    const uid = currentUserId;
    const hint = opt && opt.hint ? opt.hint : undefined;
    let client;
    try {
        client = oa.initTokenClient({
            client_id: gmlClientId(),
            scope: GML_SCOPE,
            login_hint: opt && opt.pick ? undefined : hint,
            hint: opt && opt.pick ? undefined : hint,
            callback: async r => {
                if (!r || r.error || !r.access_token) { if (r && r.error && r.error !== 'access_denied') showAppToast(t('gml_err'), 'error'); gmlShowHelp(); return; }
                if (!oa.hasGrantedAllScopes(r, GML_SCOPE)) { showAppToast(t('gml_need_box'), 'error'); gmlShowHelp(); return; }
                if (uid !== currentUserId) return;
                gml.token = r.access_token;
                gml.exp = Date.now() + (Number(r.expires_in) || 3600) * 1000;
                gml.uid = uid;
                gml.tokEmail = '';
                let email = '';
                try { const p = await gmlGet('/profile'); email = String(p && p.emailAddress || '').toLowerCase(); } catch (e) { /* למטה */ }
                if (!email || uid !== currentUserId) { if (uid === currentUserId) showAppToast(t('gml_err'), 'error'); return; }
                gml.tokEmail = email;
                then(email);
            },
            // נסגר בלי חיבור (למשל ״BACK TO SAFETY״) או שהחלון לא נפתח - ״לא מצליחים להתחבר?״ נפתח לבד
            error_callback: e => { if (e && e.type === 'popup_failed_to_open') showAppToast(t('gml_popup'), 'error'); gmlShowHelp(); },
        });
    } catch (e) { showAppToast(t('gml_err'), 'error'); return; }
    client.requestAccessToken({ prompt: opt && opt.pick ? 'select_account' : hint ? '' : 'consent' });
}

// --- Gmail (קריאה בלבד) ---
async function gmlGet(path, params) {
    const u = new URL(GML_API + path);
    Object.entries(params || {}).forEach(([k, v]) => { if (v != null && v !== '') u.searchParams.set(k, v); });
    for (let a = 0; a < 5; a++) {
        let r;
        try { r = await fetch(u, { headers: { Authorization: 'Bearer ' + gml.token } }); }
        catch (e) { if (a < 2) { await gmlSleep(1500); continue; } throw new Error('net'); }
        if (r.ok) return r.json();
        if (r.status === 401) { gmlDropToken(); throw new Error('auth'); }
        let reason = '';
        if (r.status === 403) { const j = await r.json().catch(() => null); reason = j && j.error && j.error.errors && j.error.errors[0] ? String(j.error.errors[0].reason || '') : ''; }
        if (r.status === 429 || r.status >= 500 || /rate|quota|backend/i.test(reason)) { await gmlSleep(1000 * (a + 1) * (a + 1)); continue; }
        throw new Error(r.status === 403 ? 'denied' : 'http');
    }
    throw new Error('busy');
}
function gmlSleep(ms) { return new Promise(z => setTimeout(z, ms)); }

// 🔎 מה מחפשים: מילים של חשבונית וקבלה בשפת האפליקציה + אנגלית (ועברית למי שבישראל) - אותן מילים כמו במסננים של
// ההעברה (RCP_MAIL_WORDS), עם קובץ PDF או צילום. בלי מילים של "תשלום" / "פירוט" - כדי שדפי חשבון לא ייכנסו
function gmlQuery(after, before) {
    const il = currentLang === 'he' || (typeof getUserCountry === 'function' && getUserCountry() === 'il');
    const words = typeof RCP_MAIL_WORDS === 'undefined' ? ['invoice', 'receipt']
        : [...new Set([currentLang, il ? 'he' : '', 'en'].filter(l => RCP_MAIL_WORDS[l]).flatMap(l => RCP_MAIL_WORDS[l][0] || []))];
    return `(${words.map(w => /\s/.test(w) ? `"${w}"` : w).join(' OR ')}) has:attachment (filename:pdf OR filename:jpg OR filename:jpeg OR filename:png) -in:chats`
        + (after > 0 ? ` after:${Math.floor(after)}` : '') + (before > 0 ? ` before:${Math.floor(before)}` : '');
}
function gmlHeader(msg, name) {
    const h = ((msg.payload && msg.payload.headers) || []).find(x => String(x.name || '').toLowerCase() === name);
    return h ? String(h.value || '') : '';
}
function gmlParts(p, out) {
    out = out || [];
    if (!p) return out;
    if (p.filename && p.body && p.body.attachmentId) out.push(p);
    (p.parts || []).forEach(c => gmlParts(c, out));
    return out;
}
function gmlFileType(p) {
    const ct = String(p.mimeType || '').toLowerCase();
    if (GML_TYPES[ct]) return ct;
    const ext = (String(p.filename || '').match(/\.([a-z0-9]{2,5})$/i) || [])[1];
    return (ext && GML_EXT[ext.toLowerCase()]) || '';
}
function gmlInline(p) {
    const cd = (p.headers || []).find(h => /^content-disposition$/i.test(h.name || ''));
    return !!cd && /^\s*inline/i.test(cd.value || '');
}
// הקובץ באמת PDF / JPEG / PNG / WEBP (ולא משהו אחר עם שם של PDF)
function gmlMagicOk(b, type) {
    if (b.length < 8) return false;
    if (type === 'application/pdf') return b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46;
    if (type === 'image/jpeg') return b[0] === 0xFF && b[1] === 0xD8;
    if (type === 'image/png') return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47;
    if (type === 'image/webp') return b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46;
    return false;
}
function gmlBytes(b64) {
    const s = atob(String(b64 || '').replace(/-/g, '+').replace(/_/g, '/'));
    const u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return u;
}
function gmlClean(s, max) { return String(s || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
function gmlFrom(s) {
    const m = String(s || '').match(/<([^<>\s]+@[^<>\s]+)>/) || String(s || '').match(/([^\s<>"]+@[^\s<>"]+)/);
    return m ? m[1].slice(0, 200) : null;
}
function gmlFileName(n) { return gmlClean(String(n || '').replace(/[\\/]+/g, ' '), 200) || null; }

// מה מהמיילים האלה כבר נמצא בטיוטות (מייל + חלק)
async function gmlHave(ids) {
    if (!ids.length) return new Set();
    const { data } = await supabaseClient.from('receipt_inbox').select('email_id, attachment_id')
        .eq('user_id', currentUserId).in('email_id', ids.map(i => 'gmail:' + i));
    return new Set((data || []).map(r => `${String(r.email_id).slice(6)}|${r.attachment_id}`));
}
// 👯 טביעת האצבע של הקובץ (SHA-256): אותו קובץ בדיוק שהגיע בשני מיילים = כפילות במיון (rcp-triage.js)
async function gmlHash(bytes) {
    try {
        const d = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
        return Array.from(d, b => b.toString(16).padStart(2, '0')).join('');
    } catch { return null; }
}
// מייל אחד: הקבצים המתאימים → התיקייה הפרטית + שורה בטיוטות. מחזיר כמה נכנסו ומתי המייל הגיע (שניות)
async function gmlTakeMessage(id, have) {
    const msg = await gmlGet(`/messages/${id}`, { format: 'full' });
    const when = Math.floor((Number(msg.internalDate) || Date.now()) / 1000);
    const parts = gmlParts(msg.payload).filter(p => {
        const ty = gmlFileType(p), size = Number((p.body && p.body.size) || 0);
        if (!ty || size > RCP_MAX_BYTES || GML_NOT_INVOICE.test(String(p.filename || ''))) return false;
        return !/^image\//.test(ty) || (!gmlInline(p) && size >= GML_MIN_IMG);
    }).slice(0, GML_MAX_FILES);
    let n = 0;
    for (const p of parts) {
        if (gml.run && gml.run.stop) break;
        const att = /^[0-9.]{1,40}$/.test(String(p.partId || '')) ? String(p.partId) : '0';
        if (have.has(`${id}|${att}`)) continue;
        const a = await gmlGet(`/messages/${id}/attachments/${encodeURIComponent(p.body.attachmentId)}`);
        const type = gmlFileType(p);
        const bytes = gmlBytes(a && a.data);
        if (!bytes.length || bytes.length > RCP_MAX_BYTES || !gmlMagicOk(bytes, type)) continue;
        const rnd = (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).replace(/-/g, '').slice(0, 10);
        const path = `${currentUserId}/mail-g${Date.now().toString(36)}-${rnd}-k${gmlTag(gml.run && gml.run.email)}.${GML_TYPES[type]}`;
        const up = await supabaseClient.storage.from(RCP_BUCKET).upload(path, new Blob([bytes], { type }), { contentType: type, upsert: false });
        if (up.error) throw new Error('upload');
        const { error } = await supabaseClient.from('receipt_inbox').insert({
            user_id: currentUserId,
            email_id: 'gmail:' + id,
            attachment_id: att,
            file_hash: await gmlHash(bytes),
            file_path: path,
            file_name: gmlFileName(p.filename),
            file_type: type,
            file_size: bytes.length,
            from_addr: gmlFrom(gmlHeader(msg, 'from')),
            subject: gmlClean(gmlHeader(msg, 'subject'), 200) || null,
            received_at: new Date(when * 1000).toISOString(),
        });
        if (error) {
            supabaseClient.storage.from(RCP_BUCKET).remove([path]).catch(() => {});
            if (error.code === '23505') continue;   // מכשיר אחר כבר הכניס אותו
            throw new Error('db');
        }
        have.add(`${id}|${att}`);
        n++;
    }
    return { id, n, when };
}
// רשימה אחת של מיילים (מהחדש לישן), בקבוצות של GML_PAR. אחרי כל קבוצה - onChunk(מה שנבדק: [{ id, n, when }])
async function gmlTakeList(ids, onChunk) {
    ids = ids.filter(i => /^[0-9a-f]{6,32}$/.test(i));   // בדיוק כמו בהרשאה של הטבלה
    if (!ids.length) return;
    const have = await gmlHave(ids);
    for (let i = 0; i < ids.length; i += GML_PAR) {
        if (gml.run.stop) return;
        // allSettled: גם כשאחד נכשל (המפתח פג) - מחכים לשאר, וכל קובץ שנכנס נספר
        const got = await Promise.allSettled(ids.slice(i, i + GML_PAR).map(id => gmlTakeMessage(id, have)));
        const res = got.filter(g => g.status === 'fulfilled').map(g => g.value);
        res.forEach(r => { gml.run.n += r.n; });
        const bad = got.find(g => g.status === 'rejected');
        if (bad) throw bad.reason;
        // נעצר באמצע (אולי באמצע מייל עם שני קבצים) - לא זזים, כדי שבפעם הבאה גם הקובץ שלא נכנס ייכנס
        if (gml.run.stop) { gmlPaint(); return; }
        if (onChunk) onChunk(res);
        gmlPaint();
        if (gml.run.n - gml.run.shown >= 20) { gml.run.shown = gml.run.n; gmlRefreshList(); }
    }
}
function gmlRefreshList() { if (typeof rcpMailLoad === 'function') rcpMailLoad(); }

// ▶️ ריצה: קודם מה שחדש מאז הפעם הקודמת, ואז ממשיכים אחורה עד התאריך שנבחר.
// 🔁 מייל שכבר נבדק לא נבדק שוב - גם אם החשבונית שלו כבר נשמרה ״לבית״ / ״לעסק״ ונמחקה מהטיוטות (אחרת היא הייתה חוזרת):
//   recent = המיילים של 10 הדקות האחרונות לפני top (החיפוש של "חדשות" חוזר 10 דקות אחורה, למייל שמגיע לחיפוש באיחור),
//   lowIds = המיילים מהשנייה של low (החיפוש אחורה מתחיל מהשנייה הזאת, כדי לא לדלג על מייל מאותה שנייה)
async function gmlRun(quiet, slot) {
    slot = Number(slot) || 0;
    const st = gmlState(slot);
    if (!st || gml.run || !gmlTokenOk(st.email) || !supabaseClient) return;
    gml.run = { n: 0, shown: 0, stop: false, quiet: !!quiet, slot, email: st.email };
    gmlPaint();
    const started = Math.floor(Date.now() / 1000);
    const pairs = v => (Array.isArray(v) ? v : []).filter(x => Array.isArray(x) && typeof x[0] === 'string' && x[1] > 0);
    let err = '';
    try {
        // 1) חדשות - מה שהגיע אחרי top
        if (st.top) {
            const prev = pairs(st.recent);
            const skip = new Set(prev.map(x => x[0]));
            const seen = [];
            let page = '';
            do {
                const list = await gmlGet('/messages', { q: gmlQuery(st.top - GML_OVERLAP, 0), maxResults: 100, pageToken: page || undefined });
                await gmlTakeList((list.messages || []).map(m => m.id).filter(id => !skip.has(id)), res => res.forEach(r => seen.push([r.id, r.when])));
                page = gml.run.stop ? '' : (list.nextPageToken || '');
            } while (page);
            if (!gml.run.stop) {
                st.top = started;
                st.recent = [...prev, ...seen].filter(x => x[1] > started - GML_OVERLAP).slice(-80);
                gmlKeep(st, slot);
            }
        }
        // 2) אחורה - מ-low עד since, מהחדש לישן. אחרי כל קבוצה low זז, כך שעצירה ממשיכה מאותה נקודה
        while (!st.done && !gml.run.stop) {
            const list = await gmlGet('/messages', { q: gmlQuery(st.since, st.low + 1), maxResults: 100 });
            const all = (list.messages || []).map(m => m.id);
            const atLow = new Set(Array.isArray(st.lowIds) ? st.lowIds : []);
            const ids = all.filter(id => !atLow.has(id));
            const last = !list.nextPageToken && all.length < 100;
            if (!ids.length) { if (last) st.done = true; else { st.low -= 1; st.lowIds = []; } gmlKeep(st, slot); continue; }
            const before = st.low;
            await gmlTakeList(ids, res => {
                const oldest = Math.min(...res.map(r => r.when));
                if (!(oldest > 0) || oldest > st.low) return;
                if (oldest < st.low) { st.low = oldest; st.lowIds = []; }
                res.forEach(r => { if (r.when === st.low && !st.lowIds.includes(r.id)) st.lowIds.push(r.id); });
                st.lowIds = st.lowIds.slice(-80);
                gmlKeep(st, slot);
            });
            if (gml.run.stop) break;
            // כל המיילים ברשימה מאותה שנייה של low ועוד יש אחריהם - יורדים שנייה כדי לא להיתקע
            if (st.low === before && !last) { st.low -= 1; st.lowIds = []; gmlKeep(st, slot); }
            if (last) st.done = true;
        }
    } catch (e) { err = String(e && e.message || 'x'); }
    const n = gml.run.n;
    const stopped = gml.run.stop;
    const cur = gmlRaw(slot);
    // בזמן הריצה Gmail נותק (גם ממכשיר אחר): ההתקדמות נשמרת, אבל הוא נשאר מנותק
    if (cur && cur.email === st.email) {
        if (cur.off) st.off = true;
        st.n = (Number(cur.n) || 0) + n;
        if (!err) st.last = Date.now();
        gmlSave(st, slot);
    }
    gml.run = null;
    gmlRefreshList();
    gmlPaint();
    if (err === 'auth') { if (n) showAppToast(t('gml_done').replace('{n}', gmlNum(n))); return; }
    if (err) { if (!quiet) showAppToast(t('gml_err'), 'error'); return; }   // עדכון לבד שלא הצליח - בשקט
    if (!stopped && (!quiet || n)) showAppToast(n ? t('gml_done').replace('{n}', gmlNum(n)) : t('gml_none'));
}
// מ-Gmail / ב-Google: התחילית לא נשארת לבד בסוף שורה (סימן חיבור בלתי נראה אחרי המקף)
function gmlTx(key) { return rcpEsc(t(key)).replace(/-(?=Gmail|Google)/g, '-\u2060'); }
function gmlNum(n) { return Number(n || 0).toLocaleString('en-US'); }

// --- פעולות מהמסך ---
function gmlPickSince(v) {
    if (!GML_SINCE.some(([k]) => k === v)) return;
    gml.since = v;
    document.querySelectorAll('.gml-since-chip').forEach(b => { const on = b.dataset.v === v; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
}
function gmlSinceSec(v) {
    const years = (GML_SINCE.find(([k]) => k === v) || GML_SINCE[0])[1];
    if (!years) return 0;
    const d = new Date();
    d.setFullYear(d.getFullYear() - years);
    return Math.floor(d.getTime() / 1000);
}
// "חיבור ל-Gmail": החלון של Google → הכתובת של החשבון → מתחילים. add = "חשבון Gmail נוסף" (עד 3): Google מראה
// את רשימת החשבונות; חשבון שכבר מחובר - הודעה קצרה; חשבון שחובר פעם ונותק - ממשיך מההתקדמות שלו
function gmlConnect(add) {
    if (!gmlAvailable() || gml.run) return;
    const on = gmlOn();
    if (add ? on.length >= GML_MAX_ACCTS : on.length) return;
    const since = gml.since;
    // חיבור ראשון: הרמז = החשבון שהיה מחובר אחרון (חיבור מחדש בלי לבחור שוב)
    const prev = add ? null : gmlSlots().filter(x => x.st).sort((x, y) => (Number(y.st.last) || 0) - (Number(x.st.last) || 0))[0];
    gmlAskToken({ hint: prev ? prev.st.email : '', pick: !!add }, email => {
        const have = gmlSlotOf(email);
        if (have && !have.st.off) { gml.adding = false; gmlRedraw(); showAppToast(t('gml_already')); return; }
        const slot = have ? have.i : gmlFreeSlot();
        if (slot == null) return;
        const now = Math.floor(Date.now() / 1000);
        const old = have ? have.st : null;
        const want = gmlSinceSec(since);
        let st;
        if (old) {
            // אותו חשבון שחובר פעם - ממשיכים מאיפה שהיה; בחירה של זמן רחוק יותר ממשיכה אחורה מאותה נקודה
            const further = want === 0 ? (old.since || 0) !== 0 : want < (old.since || 0);
            st = { ...old, off: false, since: further ? want : old.since, done: further ? false : !!old.done };
        } else {
            st = { email, since: want, top: now, low: now, done: false, n: 0, last: 0 };
        }
        gml.discLink = false;
        gml.adding = false;
        gmlSave(st, slot);
        gmlRedraw();
        gmlRun(false, slot);
    });
}
// "+ חשבון Gmail נוסף": פותח (או סוגר) את הבחירה מאיזה זמן ואת "חיבור ל-Gmail"
function gmlAddToggle() {
    if (gml.run || gmlOn().length >= GML_MAX_ACCTS) return;
    gml.adding = !gml.adding;
    gmlPaint();
}
// השורה הזוהרת / "להמשיך" / "עדכון מ-Gmail" - של חשבון אחד
function gmlSyncTap(slot) {
    slot = Number(slot) || 0;
    const st = gmlState(slot);
    if (!gmlAvailable() || gml.run || !st) return;
    if (gmlTokenOk(st.email)) { gmlRun(false, slot); return; }
    gmlAskToken({ hint: st.email }, email => {
        if (email === st.email) { gmlRun(false, slot); return; }
        // בחלון של Google נבחר חשבון אחר: אם גם הוא מחובר - מעדכנים אותו
        const other = gmlSlotOf(email);
        if (other && !other.st.off) { gmlRun(false, other.i); return; }
        showAppToast(t('gml_err'), 'error');
    });
}
function gmlStop() { if (gml.run) { gml.run.stop = true; gmlPaint(); } }
async function gmlDisconnect(slot) {
    slot = Number(slot) || 0;
    const st = gmlState(slot);
    if (!st) return;
    const ok = await rcpConfirm({ icon: GML_ICON, title: t('gml_disc_q'), text: t('gml_disc_msg'), yes: t('gml_disc'), tone: 'soft' });
    if (!ok) return;
    if (gml.run && gml.run.slot === slot) gml.run.stop = true;
    const oa = gmlLib();
    const had = gmlTokenOk(st.email) && oa;
    if (had) { try { oa.revoke(gml.token, () => {}); } catch (e) { /* פג ממילא */ } gmlDropToken(); }
    const raw = gmlRaw(slot);
    if (raw) gmlSave({ ...raw, off: true }, slot);
    // בלי מפתח פעיל אי אפשר לבטל את ההרשאה מכאן - קישור לדף ההרשאות של Google
    gml.discLink = !had;
    gmlRedraw();
    showAppToast(t('gml_disc_done'));
}

// --- ציור: הכרטיס בחלון ✉️ והשורה בקופסה "חשבוניות מהמייל" ---
// 💫 בזמן הייבוא (בקשתה 2026-12-25: "יותר יפה, צבעים יותר יפים", בלי הירוק): ניצוץ זוהר, הספירה, ופס שזורם
function gmlBusyHtml(demoN) {
    const spark = typeof SPARK_SVG !== 'undefined' ? SPARK_SVG : '';
    const n = demoN != null ? demoN : gml.run.n, stop = demoN == null && gml.run.stop;
    return `<div class="gml-busy" role="status"><span class="gml-busy-ic">${spark}</span><span class="gml-busy-t">${gmlTx('gml_running').replace('{n}', gmlNum(n))}</span>
        <span class="gml-flow" aria-hidden="true"><i></i></span>
        <button type="button" class="rcp-small-btn gml-stop" onclick="gmlStop()"${stop ? ' disabled' : ''}${demoN != null ? ' tabindex="-1"' : ''}>${gmlTx('gml_stop')}</button></div>`;
}
// 🛟 ״לא מצליחים להתחבר?״ (בקשתה 2026-12-25: "צעדים קטנים... יש כאלה שיעשו BACK TO SAFTY"): ארבעה צעדים קצרים, סגור;
// נפתח לבד כשהחיבור לא הצליח. השלב של ״Google hasn’t verified this app״ - רק עד האישור של Google (GML_PUBLIC)
function gmlHelpHtml() {
    const ltr = x => (typeof rcpLtrNames === 'function' ? rcpLtrNames(x) : x);
    const keys = ['gml_help_1', ...(GML_PUBLIC ? [] : ['gml_help_2']), 'gml_help_3', 'gml_help_4'];
    return `<details class="rcp-mail-help gml-help"${gml.helpOpen ? ' open' : ''} ontoggle="gml.helpOpen = this.open">
            <summary><span>${gmlTx('gml_help')}</span><svg class="rcp-ic rcp-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary>
            <ol class="rcp-step-list">${keys.map(k => `<li><span>${ltr(gmlTx(k))}</span></li>`).join('')}</ol>
        </details>`;
}
function gmlShowHelp() {
    gml.helpOpen = true;
    gmlPaint();
    const h = document.querySelector('#gml-card .gml-help');
    if (h && typeof rcpMailScrollTo === 'function') rcpMailScrollTo(h);
}
function gmlWhen(ms) {
    const d = new Date(ms);
    if (isNaN(d)) return '';
    const day = typeof getLocalDateString === 'function' ? rcpDateLabel(getLocalDateString(d)) : d.toLocaleDateString(currentLang);
    return `${day} ${d.toLocaleTimeString(currentLang, { hour: '2-digit', minute: '2-digit' })}`;
}
function gmlSinceHtml() {
    return `<div class="gml-since" role="group" aria-label="${gmlTx('gml_since_q')}"><span class="gml-since-q">${gmlTx('gml_since_q')}</span>
                <span class="gml-since-chips">${GML_SINCE.map(([k]) => `<button type="button" class="gml-since-chip${k === gml.since ? ' is-on' : ''}" data-v="${k}" aria-pressed="${k === gml.since}" onclick="gmlPickSince('${k}')">${gmlTx('gml_since_' + k)}</button>`).join('')}</span></div>`;
}
function gmlPermHtml() {
    return gml.discLink ? `<a class="rcp-small-btn gml-perm" href="${GML_GOOGLE_PERMISSIONS}" target="_blank" rel="noopener">${gmlTx('gml_disc_google')}</a>` : '';
}
// 🏠💼 לאן הולכות החשבוניות של חשבון (בקשתה 2026-12-25: "2 מיילים - כל אחד במקום שלו?"): ה-AI מחליט (ברירת המחדל),
// או תמיד בית / תמיד עסק - נשמר בתא של החשבון (to), מסונכרן, ו-rcp-triage.js (rtgAcctScope) שם כל חשבונית שלו שם
const GML_TO = [['', 'gml_to_ai'], ['home', 'rtg_to_home'], ['business', 'rtg_to_business']];
function gmlToHtml(i, st) {
    const cur = st.to === 'home' || st.to === 'business' ? st.to : '';
    return `<div class="gml-to" role="group" aria-label="${gmlTx('gml_to_q')}"><span class="gml-since-q">${gmlTx('gml_to_q')}</span>
            <span class="gml-to-chips">${GML_TO.map(([v, k]) => `<button type="button" class="gml-since-chip${v === cur ? ' is-on' : ''}" data-to="${v}" aria-pressed="${v === cur}" onclick="gmlSetTo(${i}, '${v}')">${gmlTx(k)}</button>`).join('')}</span></div>`;
}
async function gmlSetTo(slot, to) {
    const st = gmlRaw(slot);
    if (!st) return;
    if (to === 'home' || to === 'business') st.to = to; else delete st.to;
    gmlSave(st, slot);
    gmlPaint();
    // מה שכבר נקרא ומחכה למיון (ולא הועבר ביד) - עובר לשם עכשיו
    if (st.to && typeof rtgApplyAcct === 'function') await rtgApplyAcct(st.email, st.to);
}
// חשבון מחובר אחד: הכתובת, כמה נכנסו ומתי, לאן הולכות החשבוניות שלו, ו"עדכון" / "להמשיך" + "ניתוק"
function gmlAcctHtml({ i, st }) {
    const status = st.n || st.last ? `<span class="gml-status"><bdi>${gmlTx('gml_status').replace('{n}', gmlNum(st.n)).replace('{when}', st.last ? rcpEsc(gmlWhen(st.last)) : '')}</bdi></span>` : '';
    return `<div class="gml-acct-row"><span class="gml-acct"><bdi dir="ltr">${rcpEsc(st.email)}</bdi></span>${status}${gmlToHtml(i, st)}
            <span class="gml-acts"><button type="button" class="rcp-small-btn is-main" onclick="gmlSyncTap(${i})">${gmlTx(st.done ? 'gml_sync' : 'gml_resume')}</button>
            <button type="button" class="rcp-small-btn" onclick="gmlDisconnect(${i})">${gmlTx('gml_disc')}</button></span></div>`;
}
function gmlCardHtml() {
    if (!gmlAvailable()) return '';
    // 🎬 הדגמה בסיור (gmlTourDemo): 'connect' = כרטיס החיבור כמו בפעם הראשונה (בלי ההסבר), 'run' = הייבוא עם ספירה
    const demo = gml.demo && (gml.demo.mode === 'connect' || gml.demo.mode === 'run') ? gml.demo : null;
    const on = demo ? [] : gmlOn();
    let inner;
    if (demo && demo.mode === 'run') inner = gmlBusyHtml(demo.n);
    else if (gml.run && !demo) {
        // כמה חשבונות: איזה מהם מתעדכן עכשיו
        inner = (on.length > 1 ? `<span class="gml-acct"><bdi dir="ltr">${rcpEsc(gml.run.email)}</bdi></span>` : '') + gmlBusyHtml();
    } else if (!on.length) {
        inner = `${gmlSinceHtml()}
            <button type="button" class="btn-primary gml-main" onclick="gmlConnect()">${gmlTx('gml_connect')}</button>
            ${demo ? '' : gmlPermHtml() + gmlHelpHtml()}`;
    } else {
        // 👥 החשבונות המחוברים, ו"+ חשבון Gmail נוסף" (עד 3) - נפתח לבחירה מאיזה זמן ול"חיבור ל-Gmail"
        const add = on.length < GML_MAX_ACCTS ? `<button type="button" class="rcp-small-btn gml-add" aria-expanded="${gml.adding}" onclick="gmlAddToggle()">${gmlTx('gml_add')}</button>
            ${gml.adding ? `<div class="gml-add-box">${gmlSinceHtml()}<button type="button" class="btn-primary gml-main" onclick="gmlConnect(true)">${gmlTx('gml_connect')}</button>${gmlHelpHtml()}</div>` : ''}` : '';
        inner = on.map(gmlAcctHtml).join('') + gmlPermHtml() + add;
    }
    const busy = (gml.run && !demo) || (demo && demo.mode === 'run');
    return `<div class="gml-card${on.length ? ' is-on' : ''}${busy ? ' is-busy' : ''}${demo ? ' is-demo' : ''}" id="gml-card"${demo ? ' inert' : ''}><div class="gml-head">${GML_ICON}<span class="gml-title">${gmlTx('gml_title')}</span></div>${inner}</div>`;
}
// בקופסה של המסך הראשי: בזמן ריצה - הספירה; שעה אחרי העדכון האחרון (או כשנעצר באמצע) - שורה זוהרת לנגיעה, לחשבון
// הראשון שצריך. החשבון שהמפתח שלו עוד בתוקף - מתעדכן לבד, בלי שורה
function gmlRowHtml() {
    if (!gmlAvailable() || gml.demo || (typeof rtg !== 'undefined' && rtg.demo)) return '';
    const on = gmlOn();
    if (!on.length) return '';
    if (gml.run) return `<div class="gml-row is-busy">${gmlBusyHtml()}</div>`;
    let due = null;
    for (const x of on) {
        const age = Date.now() - (Number(x.st.last) || 0);
        if (gmlTokenOk(x.st.email)) {
            // autoAt: גם אם העדכון לא הצליח (אין רשת) - לא מנסים שוב לפני 10 דקות
            if (age > GML_AUTO_GAP && Date.now() - gml.autoAt > GML_AUTO_GAP) {
                gml.autoAt = Date.now();
                setTimeout(() => gmlRun(true, x.i), 400);
            }
            continue;
        }
        if (x.st.done && age < GML_ROW_GAP) continue;
        if (!due) due = x;
    }
    if (!due) return '';
    const who = on.length > 1 ? `<bdi dir="ltr" class="gml-row-acct">${rcpEsc(due.st.email)}</bdi>` : '';
    return `<button type="button" class="gml-row" onclick="gmlSyncTap(${due.i})">${GML_ICON}<span class="gml-row-txt"><span>${gmlTx(due.st.done ? 'gml_new_row' : 'gml_resume')}</span>${who}</span></button>`;
}
// חובר / נותק: כל החלון מצטייר מחדש - כי הכתובת וההוראות מתקפלות לשורה אחת כש-Gmail מחובר (ונפתחות כשמנותק)
function gmlRedraw() {
    if (typeof rcpMailSheet === 'function' && typeof rcpMail !== 'undefined' && (rcpMail.ready || rcpMail.token) && document.getElementById('rcp-mail-body')) rcpMailSheet();
    gmlPaint();
}
function gmlPaint() {
    const card = document.getElementById('gml-card');
    if (card) card.outerHTML = gmlCardHtml() || '<div id="gml-card" hidden></div>';
    const row = document.getElementById('gml-row-slot');
    if (row) row.innerHTML = gmlRowHtml();
    if (typeof rtgWorking === 'function' && typeof rtg !== 'undefined' && rtgWorking() !== !!rtg._w && typeof rtgPaint === 'function') rtgPaint();
}

// ---------- 🎬 הדגמה בסיור (בקשתה 2026-12-25: "לחיצה על חיבור... ומשם להראות את זה"): רק תצוגה, אי אפשר לגעת ----------
// connect = כרטיס החיבור; run = הייבוא עם ספירה שעולה; work = הקופסה בזמן שה-AI קורא וממיין; done = הקבוצות ו"למיון ואישור"
function gmlTourDemo(mode) {
    if (gml.demo && gml.demo.mode === mode) return;
    gmlTourDemoClear(true);
    gml.demo = { mode, n: mode === 'run' ? 3 : 0 };
    if (typeof rtg !== 'undefined') rtg.demo = mode === 'work' || mode === 'done' ? { mode, n: mode === 'done' ? 88 : 6, total: 88 } : null;
    if (mode === 'run' || mode === 'work') {
        gml.demo.timer = setInterval(() => {
            if (mode === 'run') { if (gml.demo.n >= 88) return; gml.demo.n += 1; gmlPaint(); }
            else if (rtg.demo && rtg.demo.n < 64) { rtg.demo.n += 1; if (typeof rcpMailRender === 'function') rcpMailRender(); }
        }, mode === 'run' ? 70 : 110);
    }
    gmlPaint();
    if (typeof rcpMailRender === 'function') rcpMailRender();
}
function gmlTourDemoClear(keep) {
    if (!gml.demo && !(typeof rtg !== 'undefined' && rtg.demo)) return;
    if (gml.demo) clearInterval(gml.demo.timer);
    gml.demo = null;
    if (typeof rtg !== 'undefined') rtg.demo = null;
    if (keep) return;
    gmlPaint();
    if (typeof rcpMailRender === 'function') rcpMailRender();
}
