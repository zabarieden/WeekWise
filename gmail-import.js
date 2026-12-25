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

// token + exp + uid: המפתח של Google (רק בזיכרון); run: הריצה שעכשיו; since: הבחירה בכרטיס לפני החיבור
let gml = { token: null, exp: 0, uid: null, run: null, since: '1y', lib: null, discLink: false, autoAt: 0 };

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
function gmlKey() { return `weekwise_gml_${currentUserId || 'x'}`; }
function gmlRaw() {
    try {
        const s = JSON.parse(localStorage.getItem(gmlKey()) || 'null');
        return s && typeof s === 'object' && s.email ? s : null;
    } catch { return null; }
}
function gmlState() { const s = gmlRaw(); return s && !s.off ? s : null; }
function gmlSave(s) {
    try { if (s) localStorage.setItem(gmlKey(), JSON.stringify(s)); else localStorage.removeItem(gmlKey()); } catch { /* בלי אחסון */ }
}
// שמירה בזמן ריצה: אם בינתיים נותק (כאן או במכשיר אחר) - נשאר מנותק
function gmlKeep(st) {
    const cur = gmlRaw();
    if (cur && cur.off && cur.email === st.email) st.off = true;
    gmlSave(st);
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

function gmlTokenOk() { return !!gml.token && gml.uid === currentUserId && Date.now() < gml.exp - 60000; }
function gmlDropToken() { gml.token = null; gml.exp = 0; gml.uid = null; }
// 👆 נקרא ישר מהנגיעה, בלי await לפני - אחרת הדפדפן חוסם את החלון של Google
function gmlAskToken(then) {
    const oa = gmlLib();
    if (!oa) { gmlLoadLib(); showAppToast(t('gml_popup'), 'error'); return; }
    const uid = currentUserId;
    const was = gmlRaw();
    let client;
    try {
        client = oa.initTokenClient({
            client_id: gmlClientId(),
            scope: GML_SCOPE,
            login_hint: was ? was.email : undefined,
            hint: was ? was.email : undefined,
            callback: r => {
                if (!r || r.error || !r.access_token) { if (r && r.error && r.error !== 'access_denied') showAppToast(t('gml_err'), 'error'); return; }
                if (!oa.hasGrantedAllScopes(r, GML_SCOPE)) { showAppToast(t('gml_need_box'), 'error'); return; }
                if (uid !== currentUserId) return;
                gml.token = r.access_token;
                gml.exp = Date.now() + (Number(r.expires_in) || 3600) * 1000;
                gml.uid = uid;
                then();
            },
            error_callback: e => { if (e && e.type === 'popup_failed_to_open') showAppToast(t('gml_popup'), 'error'); },
        });
    } catch (e) { showAppToast(t('gml_err'), 'error'); return; }
    client.requestAccessToken({ prompt: was ? '' : 'consent' });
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
        if (!ty || size > RCP_MAX_BYTES) return false;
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
        const path = `${currentUserId}/mail-g${Date.now().toString(36)}-${rnd}.${GML_TYPES[type]}`;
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
async function gmlRun(quiet) {
    const st = gmlState();
    if (!st || gml.run || !gmlTokenOk() || !supabaseClient) return;
    gml.run = { n: 0, shown: 0, stop: false };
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
                gmlKeep(st);
            }
        }
        // 2) אחורה - מ-low עד since, מהחדש לישן. אחרי כל קבוצה low זז, כך שעצירה ממשיכה מאותה נקודה
        while (!st.done && !gml.run.stop) {
            const list = await gmlGet('/messages', { q: gmlQuery(st.since, st.low + 1), maxResults: 100 });
            const all = (list.messages || []).map(m => m.id);
            const atLow = new Set(Array.isArray(st.lowIds) ? st.lowIds : []);
            const ids = all.filter(id => !atLow.has(id));
            const last = !list.nextPageToken && all.length < 100;
            if (!ids.length) { if (last) st.done = true; else { st.low -= 1; st.lowIds = []; } gmlKeep(st); continue; }
            const before = st.low;
            await gmlTakeList(ids, res => {
                const oldest = Math.min(...res.map(r => r.when));
                if (!(oldest > 0) || oldest > st.low) return;
                if (oldest < st.low) { st.low = oldest; st.lowIds = []; }
                res.forEach(r => { if (r.when === st.low && !st.lowIds.includes(r.id)) st.lowIds.push(r.id); });
                st.lowIds = st.lowIds.slice(-80);
                gmlKeep(st);
            });
            if (gml.run.stop) break;
            // כל המיילים ברשימה מאותה שנייה של low ועוד יש אחריהם - יורדים שנייה כדי לא להיתקע
            if (st.low === before && !last) { st.low -= 1; st.lowIds = []; gmlKeep(st); }
            if (last) st.done = true;
        }
    } catch (e) { err = String(e && e.message || 'x'); }
    const n = gml.run.n;
    const stopped = gml.run.stop;
    const cur = gmlRaw();
    // בזמן הריצה Gmail נותק (גם ממכשיר אחר): ההתקדמות נשמרת, אבל הוא נשאר מנותק
    if (cur && cur.email === st.email) {
        if (cur.off) st.off = true;
        st.n = (Number(cur.n) || 0) + n;
        if (!err) st.last = Date.now();
        gmlSave(st);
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
// "חיבור ל-Gmail": החלון של Google → הכתובת של החשבון → מתחילים
function gmlConnect() {
    if (!gmlAvailable() || gml.run) return;
    const since = gml.since;
    gmlAskToken(async () => {
        let email = '';
        try { const p = await gmlGet('/profile'); email = String(p && p.emailAddress || '').toLowerCase(); } catch (e) { /* למטה */ }
        if (!email) { showAppToast(t('gml_err'), 'error'); return; }
        const now = Math.floor(Date.now() / 1000);
        const old = gmlRaw();
        const want = gmlSinceSec(since);
        let st;
        if (old && old.email === email) {
            // אותו חשבון שחובר פעם - ממשיכים מאיפה שהיה; בחירה של זמן רחוק יותר ממשיכה אחורה מאותה נקודה
            const further = want === 0 ? (old.since || 0) !== 0 : want < (old.since || 0);
            st = { ...old, off: false, since: further ? want : old.since, done: further ? false : !!old.done };
        } else {
            st = { email, since: want, top: now, low: now, done: false, n: 0, last: 0 };
        }
        gml.discLink = false;
        gmlSave(st);
        gmlRedraw();
        gmlRun();
    });
}
// השורה הזוהרת / "להמשיך" / "עדכון מ-Gmail"
function gmlSyncTap() {
    if (!gmlAvailable() || gml.run || !gmlState()) return;
    if (gmlTokenOk()) { gmlRun(); return; }
    gmlAskToken(gmlRun);
}
function gmlStop() { if (gml.run) { gml.run.stop = true; gmlPaint(); } }
async function gmlDisconnect() {
    const st = gmlState();
    if (!st) return;
    const ok = await rcpConfirm({ icon: GML_ICON, title: t('gml_disc_q'), text: t('gml_disc_msg'), yes: t('gml_disc'), tone: 'soft' });
    if (!ok) return;
    if (gml.run) gml.run.stop = true;
    const oa = gmlLib();
    const had = gmlTokenOk() && oa;
    if (had) { try { oa.revoke(gml.token, () => {}); } catch (e) { /* פג ממילא */ } }
    gmlDropToken();
    const raw = gmlRaw();
    if (raw) gmlSave({ ...raw, off: true });
    // בלי מפתח פעיל אי אפשר לבטל את ההרשאה מכאן - קישור לדף ההרשאות של Google
    gml.discLink = !had;
    gmlRedraw();
    showAppToast(t('gml_disc_done'));
}

// --- ציור: הכרטיס בחלון ✉️ והשורה בקופסה "חשבוניות מהמייל" ---
function gmlBusyHtml() {
    const spark = typeof SPARK_SVG !== 'undefined' ? SPARK_SVG : '';
    return `<div class="gml-busy" role="status">${spark}<span>${gmlTx('gml_running').replace('{n}', gmlNum(gml.run.n))}</span>
        <button type="button" class="rcp-small-btn" onclick="gmlStop()"${gml.run.stop ? ' disabled' : ''}>${gmlTx('gml_stop')}</button></div>`;
}
function gmlWhen(ms) {
    const d = new Date(ms);
    if (isNaN(d)) return '';
    const day = typeof getLocalDateString === 'function' ? rcpDateLabel(getLocalDateString(d)) : d.toLocaleDateString(currentLang);
    return `${day} ${d.toLocaleTimeString(currentLang, { hour: '2-digit', minute: '2-digit' })}`;
}
function gmlCardHtml() {
    if (!gmlAvailable()) return '';
    const st = gmlState();
    let inner;
    if (gml.run) inner = gmlBusyHtml();
    else if (!st) {
        inner = `<div class="gml-since" role="group" aria-label="${gmlTx('gml_since_q')}"><span class="gml-since-q">${gmlTx('gml_since_q')}</span>
                <span class="gml-since-chips">${GML_SINCE.map(([k]) => `<button type="button" class="gml-since-chip${k === gml.since ? ' is-on' : ''}" data-v="${k}" aria-pressed="${k === gml.since}" onclick="gmlPickSince('${k}')">${gmlTx('gml_since_' + k)}</button>`).join('')}</span></div>
            <button type="button" class="btn-primary gml-main" onclick="gmlConnect()">${gmlTx('gml_connect')}</button>
            ${gml.discLink ? `<a class="rcp-small-btn gml-perm" href="${GML_GOOGLE_PERMISSIONS}" target="_blank" rel="noopener">${gmlTx('gml_disc_google')}</a>` : ''}`;
    } else {
        const status = st.n || st.last ? `<span class="gml-status"><bdi>${gmlTx('gml_status').replace('{n}', gmlNum(st.n)).replace('{when}', st.last ? rcpEsc(gmlWhen(st.last)) : '')}</bdi></span>` : '';
        inner = `<span class="gml-acct"><bdi dir="ltr">${rcpEsc(st.email)}</bdi></span>${status}
            <span class="gml-acts"><button type="button" class="rcp-small-btn is-main" onclick="gmlSyncTap()">${gmlTx(st.done ? 'gml_sync' : 'gml_resume')}</button>
            <button type="button" class="rcp-small-btn" onclick="gmlDisconnect()">${gmlTx('gml_disc')}</button></span>`;
    }
    return `<div class="gml-card${st ? ' is-on' : ''}" id="gml-card"><div class="gml-head">${GML_ICON}<span class="gml-title">${gmlTx('gml_title')}</span></div>${inner}</div>`;
}
// בקופסה של המסך הראשי: בזמן ריצה - הספירה; שעה אחרי העדכון האחרון (או כשנעצר באמצע) - שורה זוהרת לנגיעה.
// כשהמפתח עוד בתוקף - מתעדכן לבד, בלי שורה
function gmlRowHtml() {
    if (!gmlAvailable()) return '';
    const st = gmlState();
    if (!st) return '';
    if (gml.run) return `<div class="gml-row is-busy">${gmlBusyHtml()}</div>`;
    const age = Date.now() - (Number(st.last) || 0);
    if (gmlTokenOk()) {
        // autoAt: גם אם העדכון לא הצליח (אין רשת) - לא מנסים שוב לפני 10 דקות
        if (age > GML_AUTO_GAP && Date.now() - gml.autoAt > GML_AUTO_GAP) {
            gml.autoAt = Date.now();
            setTimeout(() => gmlRun(true), 400);
        }
        return '';
    }
    if (st.done && age < GML_ROW_GAP) return '';
    return `<button type="button" class="gml-row" onclick="gmlSyncTap()">${GML_ICON}<span>${gmlTx(st.done ? 'gml_new_row' : 'gml_resume')}</span></button>`;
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
}
