// 🧾 חשבוניות וקבלות - השדרוג (אישרה את התוכנית וההדמיה, 2026-12-07): כל מסמך הוא "התקבל" או "הוצא", עם סוג מסמך,
// שם ספק או לקוח, מספר, סכום כולל, מע"מ (לא חובה), מטבע, תיוג, הערות וקובץ (צילום או PDF) בתיקייה פרטית.
// מסמך שהוצא לא נמחק - רק מבוטל (גם השרת חוסם מחיקה שלו), ועריכה שלו שואלת קודם; הגרסה הקודמת נשמרת בשרת (history).
// "סיכום וייצוא": שנה או טווח תאריכים, כיוון וקטגוריה; ZIP עם קובץ סיכום (13 עמודות, UTF-8 עם BOM) וכל הקבצים בשמות
// שזהים לעמודה "שם קובץ", ו-PDF מסודר כמו קודם. "מילוי אוטומטי מהמסמך" רק בלחיצה (הבחירה שלה), והתוצאה היא טיוטה:
// מה שלא ברור נשאר ריק ומסומן "לבדיקה", ושום דבר לא נשמר בלי "שמירה". החליף את הקוד הישן של הקבלות ב-app.js.
// חינמי כמו קודם (רק המילוי האוטומטי נספר במכסת ה-AI)

const RCP_BUCKET = 'receipt-files';
const RCP_LEGACY_BUCKET = 'receipt-photos';
const RCP_TYPES = ['invoice', 'receipt', 'tax_invoice', 'tax_invoice_receipt', 'other'];
const RCP_CURS = ['ILS', 'USD', 'EUR'];
const RCP_CUR_SIGN = { ILS: '₪', USD: '$', EUR: '€' };
const RCP_MAX_BYTES = 10 * 1024 * 1024;
const RCP_AI_FREE_LIMIT = 5;
// המילוי האוטומטי דולק - הפונקציה scan-receipt עלתה לשרת באישור שלה (2026-12-07)
const RCP_AI_LIVE = true;

let currentReceiptCategory = null;
let editingReceiptId = null;
let cachedReceiptsRows = [];
let rcpFilter = { dir: 'all', year: 'all' };
let rcpDraft = null;
let rcpDetailsId = null;
let rcvIndex = 0;
let rcvRows = [];
const rcpSigned = new Map();

const RCP_SVG = {
    in: '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 7 7 17M7 9v8h8"/></svg>',
    out: '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>',
    doc: '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h8l4 4v13H6z"/><path d="M14 3.5v4h4"/><path d="M8.5 13h7M8.5 16.5h5"/></svg>',
    img: '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m20 15-4.5-4.5L7 19"/></svg>',
    lock: '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>',
    export: '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="17" height="4.6" rx="1.2"/><path d="M5 8.6v9.9A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V8.6"/><path d="M12 11.5v5M9.8 14.4 12 16.6l2.2-2.2"/></svg>',
    zip: '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h8l4 4v13H6z"/><path d="M14 3.5v4h4"/><path d="M10 3.5v1.6M10 6.7v1.6M10 9.9v1.6"/><rect x="8.6" y="13.2" width="2.8" height="3.4" rx=".7"/></svg>',
    cancel: '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="m6 6 12 12"/></svg>',
    restore: '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/></svg>',
    history: '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5M12 8v4.5l3 2"/></svg>',
    eye: '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
    zoom: '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4M11 8.5v5M8.5 11h5"/></svg>',
    clip: '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5 12.3 19.2a5 5 0 0 1-7-7L13 4.5a3.4 3.4 0 0 1 4.8 4.8l-7.7 7.7a1.7 1.7 0 0 1-2.4-2.4l7-7"/></svg>',
    pencil: '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/></svg>',
    x: '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    download: '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M5 19.5h14"/></svg>',
    bell: '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 2h-14z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>',
    cal: '<svg class="date-picker-field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"></rect><line x1="3" y1="10" x2="21" y2="10"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="16" y1="2" x2="16" y2="6"></line></svg>',
};

function rcpEsc(s) { return escapeHtmlForReport(s == null ? '' : String(s)); }
function rcpIsOut(r) { return r && r.direction === 'out'; }
function rcpIsCanceled(r) { return r && r.status === 'canceled'; }
function rcpDirLabel(dir) { return t(dir === 'out' ? 'rcp_dir_out' : 'rcp_dir_in'); }
function rcpTypeLabel(r) {
    if (!r || !r.doc_type) return '';
    if (r.doc_type === 'other') return (r.doc_type_other || '').trim() || t('rcp_type_other');
    return t('rcp_type_' + r.doc_type);
}
function rcpName(r) { return (r.party_name || '').trim() || (r.title || '').trim() || rcpTypeLabel(r) || t('rcp_untitled'); }
function rcpCatLabel(cat) { return t(cat === 'business' ? 'rcp_cat_business' : 'rcp_cat_home'); }
function rcpDateLabel(iso, long) {
    if (!iso) return '';
    const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(currentLang, long ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'short', year: 'numeric' });
}
function rcpMoney(n, cur) {
    const v = Number(n);
    if (!isFinite(v)) return '';
    const code = String(cur || 'ILS').trim();
    if (/^[A-Z]{3}$/.test(code)) {
        // ₪ / $ / € בכל השפות, במקום ובמרווח של אותה שפה (בלי זה חלק מהשפות כותבות "ILS" ארוך); מטבע אחר נשאר עם הסימן המלא שלו (CA$, A$)
        try {
            const nf = new Intl.NumberFormat(currentLang, { style: 'currency', currency: code, minimumFractionDigits: 2, maximumFractionDigits: 2 });
            if (!RCP_CUR_SIGN[code]) return nf.format(v);
            return nf.formatToParts(v).map(p => p.type === 'currency' ? RCP_CUR_SIGN[code] : p.value).join('');
        } catch (e) { /* קוד מטבע לא מוכר - כמו טקסט */ }
    }
    return `${v.toLocaleString(currentLang, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${code}`;
}
// "1,170.50" / "1.170,50" / "1170,5" / "₪ 99" → מספר; ריק → null; לא מספר → NaN
function rcpParseNum(s) {
    let v = String(s == null ? '' : s).replace(/[^\d.,\-]/g, '');
    if (!v) return null;
    const lastDot = v.lastIndexOf('.'), lastComma = v.lastIndexOf(',');
    if (lastDot >= 0 && lastComma >= 0) {
        const dec = lastDot > lastComma ? '.' : ',';
        v = v.split(dec === '.' ? ',' : '.').join('').replace(dec, '.');
    } else if (lastComma >= 0) {
        const parts = v.split(',');
        v = (parts.length === 2 && parts[1].length && parts[1].length <= 2) ? parts.join('.') : parts.join('');
    } else if ((v.match(/\./g) || []).length > 1) {
        v = v.split('.').join('');
    }
    const n = Number(v);
    return isFinite(n) ? Math.round(n * 100) / 100 : NaN;
}
function rcpNumStr(n) { return n == null || !isFinite(Number(n)) ? '' : (Math.round(Number(n) * 100) / 100).toFixed(2); }
function rcpFileType(r) { return r.file_path ? (r.file_type || '') : (r.image_url ? 'image/legacy' : ''); }
function rcpIsImage(r) { return /^image\//.test(rcpFileType(r)); }
function rcpHasFile(r) { return !!(r.file_path || r.image_url); }
function rcpLegacyPath(url) {
    const m = String(url || '').match(/\/receipt-photos\/(.+?)(\?|$)/);
    return m ? decodeURIComponent(m[1]) : null;
}

// --- קישורים חתומים לקבצים בתיקייה הפרטית (שעה), במטמון כדי שהרשימה לא תבקש שוב ושוב ---
async function rcpSign(paths) {
    const now = Date.now();
    const need = [...new Set(paths.filter(p => p && !(rcpSigned.get(p) && rcpSigned.get(p).exp > now + 60000)))];
    if (need.length && supabaseClient) {
        try {
            const { data } = await supabaseClient.storage.from(RCP_BUCKET).createSignedUrls(need, 3600);
            (data || []).forEach(d => { if (d && d.signedUrl && d.path) rcpSigned.set(d.path, { url: d.signedUrl, exp: now + 3500 * 1000 }); });
        } catch (e) { /* בלי קישור - הקובץ פשוט לא מוצג */ }
    }
}
function rcpUrlNow(r) {
    if (r.file_path) { const s = rcpSigned.get(r.file_path); return s ? s.url : ''; }
    return r.image_url || '';
}
async function rcpUrl(r) {
    if (r.file_path) { await rcpSign([r.file_path]); return rcpUrlNow(r); }
    return r.image_url || '';
}

// =================== המסך הראשי והרשימה ===================
function openReceiptCategory(category) {
    currentReceiptCategory = category;
    rcpFilter = { dir: 'all', year: 'all' };
    const title = document.getElementById('receipts-list-title');
    if (title) title.textContent = rcpCatTitle(category);
    openSubTile('receipts-section', 'list');
    return loadReceipts(category);
}
// 🛡️ נגיעה בתזכורת של אחריות / החזרה (send-due-reminders → sw.js → ?open=receipt): נפתחים הרשימה והמסמך עצמו
async function rcpOpenFromReminder(id, cat) {
    const okId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id || ''));
    for (let i = 0; i < 40 && !(supabaseClient && currentUserId); i++) await new Promise(r => setTimeout(r, 250));
    if (!supabaseClient || !currentUserId) return;
    if (typeof navigateFromMenu === 'function') navigateFromMenu('receipts-section');
    await openReceiptCategory(cat === 'business' ? 'business' : 'home');
    if (okId && cachedReceiptsRows.some(r => r.id === id)) openReceiptDetails(id);
}
function rcpCatTitle(cat) { return t(cat === 'business' ? 'receipt_category_business' : 'receipt_category_home'); }

async function loadReceipts(category) {
    if (!supabaseClient || !currentUserId) return;
    const { data } = await supabaseClient.from('receipts').select('*')
        .eq('user_id', currentUserId).eq('category', category || currentReceiptCategory)
        .order('receipt_date', { ascending: false }).order('created_at', { ascending: false });
    cachedReceiptsRows = data || [];
    await rcpSign(cachedReceiptsRows.map(r => r.file_path).filter(Boolean));
    renderReceiptsList();
    if (rcpDetailsId && document.getElementById('modal-receipt-details')?.classList.contains('open')) rcpRenderDetails();
}

function rcpYears(rows) {
    return [...new Set(rows.map(r => String(r.receipt_date || '').slice(0, 4)).filter(Boolean))].sort((a, b) => b.localeCompare(a));
}
function rcpFiltered() {
    return cachedReceiptsRows.filter(r => (rcpFilter.dir === 'all' || (r.direction || 'in') === rcpFilter.dir)
        && (rcpFilter.year === 'all' || String(r.receipt_date || '').startsWith(rcpFilter.year)));
}
function rcpSetFilter(kind, value) {
    rcpFilter[kind] = value;
    renderReceiptsList();
}

function renderReceiptsFilters() {
    const box = document.getElementById('receipts-filters');
    if (!box) return;
    const years = rcpYears(cachedReceiptsRows);
    if (rcpFilter.year !== 'all' && !years.includes(rcpFilter.year)) rcpFilter.year = 'all';
    const chip = (kind, value, label) => `<button type="button" class="rcp-chip${rcpFilter[kind] === value ? ' is-on' : ''}" aria-pressed="${rcpFilter[kind] === value}" onclick="rcpSetFilter('${kind}','${value}')">${label}</button>`;
    const hasOut = cachedReceiptsRows.some(rcpIsOut);
    const dirRow = (hasOut || rcpFilter.dir !== 'all') ? `<div class="rcp-chips" role="group" aria-label="${rcpEsc(t('rcp_direction_aria'))}">${chip('dir', 'all', rcpEsc(t('rcp_f_all')))}${chip('dir', 'in', RCP_SVG.in + rcpEsc(t('rcp_dir_in')))}${chip('dir', 'out', RCP_SVG.out + rcpEsc(t('rcp_dir_out')))}</div>` : '';
    const yearRow = years.length > 1 ? `<div class="rcp-chips rcp-years">${chip('year', 'all', rcpEsc(t('rcp_year_all')))}${years.map(y => chip('year', y, `<bdi>${y}</bdi>`)).join('')}</div>` : '';
    box.innerHTML = dirRow + yearRow;
    box.classList.toggle('hidden', !dirRow && !yearRow);
}

function rcpThumbHtml(r, cls) {
    const url = rcpIsImage(r) ? rcpUrlNow(r) : '';
    if (url) return `<span class="${cls}"><img src="${rcpEsc(url)}" alt="" loading="lazy"></span>`;
    return `<span class="${cls} is-icon">${rcpHasFile(r) ? RCP_SVG.doc : RCP_SVG.doc}</span>`;
}
function rcpBadges(r, withTag) {
    const dir = r.direction === 'out' ? 'out' : 'in';
    // ב"הוצאות לבית" כל מסמך "התקבל", אז התגית מופיעה שם רק על מסמך ישן שסומן "הוצא"
    let html = r.category === 'home' && dir === 'in' ? '' : `<span class="rcp-badge is-${dir}">${RCP_SVG[dir]}${rcpEsc(rcpDirLabel(dir))}</span>`;
    if (rcpIsCanceled(r)) html += `<span class="rcp-badge is-canceled">${rcpEsc(t('rcp_canceled'))}</span>`;
    html += rcpKeepBadges(r);
    if (withTag && r.tag) html += `<span class="rcp-tag">${rcpEsc(r.tag)}</span>`;
    return html;
}
// 🛡️ אחריות / החזרה שנגמרות בשבוע הקרוב (כולל היום): תגית על המסמך - גם בלי התראות בטלפון רואים את זה ברשימה
function rcpShortDay(iso) {
    const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(currentLang, { day: 'numeric', month: 'short' });
}
function rcpDaysUntil(iso) {
    const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
    const [ty, tm, td] = getLocalDateString().split('-').map(Number);
    return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 86400000);
}
function rcpKeepBadges(r) {
    if (r.category !== 'home' || rcpIsCanceled(r)) return '';
    return [['return_until', 'rcp_keep_r_on'], ['warranty_until', 'rcp_keep_w_on']]
        .filter(([k]) => r[k] && rcpDaysUntil(r[k]) >= 0 && rcpDaysUntil(r[k]) <= 7)
        .map(([k, key]) => `<span class="rcp-badge is-soon">${RCP_SVG.bell}<span>${rcpEsc(t(key)).replace('{date}', `<bdi>${rcpEsc(rcpShortDay(r[k]))}</bdi>`)}</span></span>`).join('');
}
function rcpMeta(r) {
    const parts = [];
    const type = rcpTypeLabel(r);
    if (type && type !== rcpName(r)) parts.push(rcpEsc(type));
    if (r.doc_number) parts.push(`<bdi>${rcpEsc(r.doc_number)}</bdi>`);
    parts.push(rcpEsc(rcpDateLabel(r.receipt_date)));
    return parts.join(' · ');
}

function renderReceiptsList() {
    const list = document.getElementById('receipts-list');
    if (!list) return;
    renderReceiptsFilters();
    const rows = rcpFiltered();
    if (!rows.length) {
        list.innerHTML = `<li class="finance-history-empty">${rcpEsc(t(cachedReceiptsRows.length ? 'rcp_empty_filter' : 'receipts_empty_hint'))}</li>`;
        return;
    }
    list.innerHTML = rows.map(r => {
        const out = rcpIsOut(r), canceled = rcpIsCanceled(r);
        const lastBtn = out
            ? `<button type="button" class="rcp-icon-btn is-lock" onclick="openReceiptDetails('${r.id}')" aria-label="${rcpEsc(t('rcp_locked_aria'))}" title="${rcpEsc(t('rcp_locked_aria'))}">${RCP_SVG.lock}</button>`
            : `<button type="button" class="btn-delete-slot" onclick="deleteReceipt('${r.id}')" aria-label="${rcpEsc(t('rcp_delete'))}">✕</button>`;
        return `<li class="rcp-row${canceled ? ' is-canceled' : ''}">
            <button type="button" class="rcp-row-main" onclick="openReceiptDetails('${r.id}')">
                ${rcpThumbHtml(r, 'rcp-thumb')}
                <span class="rcp-row-text">
                    <span class="rcp-row-name">${rcpEsc(rcpName(r))}</span>
                    <span class="rcp-row-meta">${rcpMeta(r)}</span>
                    <span class="rcp-badges">${rcpBadges(r, true)}</span>
                </span>
            </button>
            <span class="rcp-row-end">
                <span class="rcp-row-amt"><bdi>${rcpEsc(rcpMoney(r.amount, r.currency))}</bdi></span>
                <span class="rcp-row-acts">
                    <button type="button" class="btn-edit-item" onclick="openEditReceiptModal('${r.id}')" aria-label="${rcpEsc(t('rcp_edit'))}">${EDIT_ICON_SVG}</button>
                    ${lastBtn}
                </span>
            </span>
        </li>`;
    }).join('');
}

// =================== חלון אישור משלנו (בלי "ביטול" ליד "ביטול המסמך") ===================
// alt: כפתור שלישי (מחזיר 'alt'). בלי alt - true / false כמו תמיד
function rcpConfirm({ icon, title, text, yes, tone, alt }) {
    return new Promise(resolve => {
        document.querySelectorAll('.rcp-confirm-ov').forEach(x => x.remove());
        const ov = document.createElement('div');
        ov.className = 'rcp-confirm-ov';
        ov.innerHTML = `<div class="rcp-confirm" role="alertdialog" aria-modal="true" aria-labelledby="rcp-confirm-t" aria-describedby="rcp-confirm-d">
            <span class="rcp-confirm-icon is-${tone || 'soft'}">${icon || RCP_SVG.cancel}</span>
            <h3 id="rcp-confirm-t">${rcpEsc(title)}</h3>
            <p id="rcp-confirm-d">${rcpEsc(text)}</p>
            <button type="button" class="rcp-confirm-yes is-${tone || 'soft'}" data-a="yes">${rcpEsc(yes)}</button>
            ${alt ? `<button type="button" class="rcp-confirm-alt" data-a="alt">${rcpEsc(alt)}</button>` : ''}
            <button type="button" class="rcp-confirm-back" data-a="back">${rcpEsc(t('rcp_back'))}</button>
        </div>`;
        const done = v => { ov.remove(); document.removeEventListener('keydown', onKey); resolve(v); };
        const onKey = e => { if (e.key === 'Escape') done(false); };
        ov.addEventListener('click', e => {
            const a = e.target.closest('[data-a]');
            if (a) done(a.dataset.a === 'alt' ? 'alt' : a.dataset.a === 'yes');
            else if (e.target === ov) done(false);
        });
        document.addEventListener('keydown', onKey);
        (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
        setTimeout(() => { const b = ov.querySelector('[data-a="yes"]'); if (b) b.focus(); }, 30);
    });
}

// =================== פרטי מסמך ===================
function openReceiptDetails(id) {
    rcpDetailsId = id;
    rcpRenderDetails();
    openModal('modal-receipt-details');
}
function rcpRenderDetails() {
    const body = document.getElementById('receipt-details-body');
    const r = cachedReceiptsRows.find(x => x.id === rcpDetailsId);
    if (!body) return;
    if (!r) { closeModal('modal-receipt-details'); return; }
    const out = rcpIsOut(r), canceled = rcpIsCanceled(r);
    const kv = (label, value, cls) => value === '' || value == null ? '' : `<div class="rcp-kv${cls ? ' ' + cls : ''}"><dt>${rcpEsc(label)}</dt><dd>${value}</dd></div>`;
    const money = n => n == null ? '' : `<bdi>${rcpEsc(rcpMoney(n, r.currency))}</bdi>`;
    const fileName = r.file_name || (r.image_url ? (rcpLegacyPath(r.image_url) || '').split('/').pop() : '');
    const fileCard = rcpHasFile(r) ? `<div class="rcp-file">
            ${rcpThumbHtml(r, 'rcp-file-thumb')}
            <div class="rcp-file-main">
                <span class="rcp-file-name"><bdi>${rcpEsc(fileName || t('rcp_file'))}</bdi></span>
                <div class="rcp-file-acts">
                    <button type="button" class="rcp-small-btn" onclick="rcpOpenFile('${r.id}')">${RCP_SVG.eye}<span>${rcpEsc(t('rcp_open'))}</span></button>
                    <button type="button" class="rcp-small-btn" onclick="rcpShareFile('${r.id}')">${typeof SPORT_SHARE_ICON !== 'undefined' ? SPORT_SHARE_ICON : ''}<span>${rcpEsc(t('workout_share_btn'))}</span></button>
                    <button type="button" class="rcp-small-btn" onclick="rcpDownloadFile('${r.id}')">${RCP_SVG.download}<span>${rcpEsc(t('receipt_download'))}</span></button>
                </div>
            </div>
        </div>` : '';
    const hist = Array.isArray(r.history) ? r.history : [];
    const catTag = rcpEsc(rcpCatLabel(r.category)) + (r.tag ? ` · ${rcpEsc(r.tag)}` : '');
    const actions = [`<button type="button" class="rcp-act is-main" onclick="openEditReceiptModal('${r.id}')">${RCP_SVG.pencil}<span>${rcpEsc(t('rcp_edit'))}</span></button>`];
    if (out && !canceled) actions.push(`<button type="button" class="rcp-act is-soft" onclick="rcpCancelDoc('${r.id}')">${RCP_SVG.cancel}<span>${rcpEsc(t('rcp_cancel_doc'))}</span></button>`);
    else if (canceled) actions.push(`<button type="button" class="rcp-act is-soft" onclick="rcpRestoreDoc('${r.id}')">${RCP_SVG.restore}<span>${rcpEsc(t('rcp_restore'))}</span></button>`);
    else actions.push(`<button type="button" class="rcp-act is-soft" onclick="deleteReceipt('${r.id}')"><span aria-hidden="true">✕</span><span>${rcpEsc(t('rcp_delete'))}</span></button>`);
    body.innerHTML = `
        <div class="rcp-det-head">
            <h3 id="rcp-det-title">${rcpEsc(rcpTypeLabel(r) || rcpName(r))}</h3>
            <button type="button" class="rcp-icon-btn" onclick="closeModal('modal-receipt-details')" aria-label="${rcpEsc(t('close_btn'))}">${RCP_SVG.x}</button>
        </div>
        <div class="rcp-badges">${rcpBadges(r)}${canceled ? '' : `<span class="rcp-badge is-active">${rcpEsc(t('rcp_status_active'))}</span>`}</div>
        ${fileCard}
        <dl class="rcp-dl">
            ${kv(t('rcp_date_label'), rcpEsc(rcpDateLabel(r.receipt_date, true)))}
            ${kv(t(out ? 'rcp_party_out' : 'rcp_party_in'), r.party_name || r.title ? rcpEsc((r.party_name || r.title).trim()) : '')}
            ${kv(t('rcp_number_label'), r.doc_number ? `<bdi>${rcpEsc(r.doc_number)}</bdi>` : '')}
            ${kv(t('rcp_before_vat'), money(r.amount_before_vat))}
            ${kv(t('rcp_vat'), money(r.vat_amount))}
            ${kv(t('rcp_total_label'), money(r.amount), 'is-total')}
            ${r.category === 'home' ? kv(t('rcp_warranty_label'), r.warranty_until ? rcpEsc(rcpDateLabel(r.warranty_until, true)) : '') : ''}
            ${r.category === 'home' ? kv(t('rcp_return_label'), r.return_until ? rcpEsc(rcpDateLabel(r.return_until, true)) : '') : ''}
            ${kv(t('rcp_cat_label'), catTag)}
            ${kv(t('rcp_note_label'), r.note ? rcpEsc(r.note) : '')}
        </dl>
        ${hist.length ? `<button type="button" class="rcp-hist-btn" aria-expanded="false" onclick="rcpToggleHistory(this)">${RCP_SVG.history}<span>${rcpEsc(t('rcp_history_btn').replace('{n}', hist.length))}</span></button><div class="rcp-hist hidden" id="rcp-hist"></div>` : ''}
        <div class="rcp-det-actions">${actions.join('')}</div>`;
}
function rcpToggleHistory(btn) {
    const box = document.getElementById('rcp-hist');
    const r = cachedReceiptsRows.find(x => x.id === rcpDetailsId);
    if (!box || !r) return;
    const open = box.classList.toggle('hidden') === false;
    btn.setAttribute('aria-expanded', String(open));
    if (!open) return;
    const hist = (Array.isArray(r.history) ? r.history : []).slice().reverse();
    box.innerHTML = hist.map(h => {
        const when = h.saved_at ? new Date(h.saved_at).toLocaleString(currentLang, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
        const bits = [rcpTypeLabel(h), (h.party_name || h.title || '').trim(), h.doc_number ? h.doc_number : '', rcpDateLabel(h.receipt_date),
            rcpMoney(h.amount, h.currency), h.direction ? rcpDirLabel(h.direction) : '', h.status === 'canceled' ? t('rcp_canceled') : ''].filter(Boolean);
        return `<div class="rcp-hist-item"><div class="rcp-hist-when"><bdi>${rcpEsc(when)}</bdi></div><div class="rcp-hist-what">${bits.map(b => `<bdi>${rcpEsc(b)}</bdi>`).join(' · ')}</div>${h.note ? `<div class="rcp-hist-note">${rcpEsc(h.note)}</div>` : ''}</div>`;
    }).join('');
}

async function rcpOpenFile(id) {
    const r = cachedReceiptsRows.find(x => x.id === id);
    if (!r) return;
    if (rcpIsImage(r)) { openReceiptViewer(id); return; }
    const url = await rcpUrl(r);
    if (!url) { showAppToast(t('receipt_photo_failed'), 'error'); return; }
    window.open(url, '_blank', 'noopener');
}
async function rcpFileObj(r, name) {
    const url = await rcpUrl(r);
    if (!url) throw new Error('nourl');
    const res = await fetch(url);
    if (!res.ok) throw new Error('fetch');
    const blob = await res.blob();
    const type = blob.type || r.file_type || 'image/jpeg';
    return new File([blob], name || rcpNiceFileName(r, type), { type });
}
function rcpExt(type, fileName) {
    const fromName = String(fileName || '').match(/\.([A-Za-z0-9]{2,5})$/);
    if (fromName) return fromName[1].toLowerCase().replace('jpeg', 'jpg');
    if (/pdf/.test(type)) return 'pdf';
    const sub = (String(type).split('/')[1] || 'jpg').toLowerCase();
    return sub.replace('jpeg', 'jpg').replace('legacy', 'jpg');
}
function rcpNiceFileName(r, type) {
    const base = String(rcpName(r)).replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'document';
    return `${base}-${r.receipt_date}.${rcpExt(type, r.file_name)}`;
}
async function rcpShareFile(id) {
    const r = cachedReceiptsRows.find(x => x.id === id);
    if (!r) return;
    let file;
    try { file = await rcpFileObj(r); } catch { showAppToast(t('receipt_photo_failed'), 'error'); return; }
    try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: rcpName(r) }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    if (!rcpIsImage(r)) { saveFileToDevice(file); return; }
    closeReceiptViewer();
    openSharePicker(`🧾 ${shareBold(rcpName(r))}\n${rcpDateLabel(r.receipt_date)} · ${rcpMoney(r.amount, r.currency)}`, { imageBlob: file, imageName: file.name, subject: rcpName(r) });
}
async function rcpDownloadFile(id) {
    const r = cachedReceiptsRows.find(x => x.id === id);
    if (!r) return;
    try { saveFileToDevice(await rcpFileObj(r)); } catch { showAppToast(t('receipt_photo_failed'), 'error'); }
}
function saveFileToDevice(file) {
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url; a.download = file.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// =================== תמונה בגדול (חצים / החלקה, שיתוף והורדה) ===================
function receiptPhotoRows() { return rcpFiltered().filter(r => rcpIsImage(r)); }
function openReceiptViewer(id, rowsOverride) {
    rcvRows = rowsOverride || receiptPhotoRows();
    rcvIndex = Math.max(0, rcvRows.findIndex(r => r.id === id));
    document.querySelectorAll('.rcv-ov').forEach(x => x.remove());
    const ov = document.createElement('div');
    ov.className = 'rcv-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    let x0 = null;
    ov.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    ov.addEventListener('touchend', e => {
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0;
        x0 = null;
        if (Math.abs(dx) > 50) receiptViewerStep((dx < 0) !== (document.documentElement.dir === 'rtl') ? 1 : -1);
    });
    ov.addEventListener('click', e => {
        const b = e.target.closest('[data-rcv]');
        if (!b) { if (e.target === ov) closeReceiptViewer(); return; }
        const a = b.dataset.rcv, r = rcvRows[rcvIndex];
        if (a === 'close') closeReceiptViewer();
        else if (a === 'prev') receiptViewerStep(-1);
        else if (a === 'next') receiptViewerStep(1);
        else if (a === 'share' && r) rcpShareFile(r.id);
        else if (a === 'download' && r) rcpDownloadFile(r.id);
    });
    document.addEventListener('keydown', receiptViewerKey);
    renderReceiptViewer();
}
function receiptViewerKey(e) {
    if (!document.querySelector('.rcv-ov')) { document.removeEventListener('keydown', receiptViewerKey); return; }
    const rtl = document.documentElement.dir === 'rtl';
    if (e.key === 'Escape') closeReceiptViewer();
    else if (e.key === 'ArrowRight') receiptViewerStep(rtl ? -1 : 1);
    else if (e.key === 'ArrowLeft') receiptViewerStep(rtl ? 1 : -1);
}
function closeReceiptViewer() {
    document.querySelectorAll('.rcv-ov').forEach(x => x.remove());
    document.removeEventListener('keydown', receiptViewerKey);
}
function receiptViewerStep(d) {
    const n = rcvRows.length;
    if (n < 2) return;
    rcvIndex = (rcvIndex + d + n) % n;
    renderReceiptViewer();
}
async function renderReceiptViewer() {
    const ov = document.querySelector('.rcv-ov');
    const r = rcvRows[rcvIndex];
    if (!ov || !r) { closeReceiptViewer(); return; }
    const url = r.localUrl || await rcpUrl(r);
    if (!document.querySelector('.rcv-ov')) return;
    const esc = rcpEsc;
    const n = rcvRows.length;
    const canAct = !!r.id && !r.localUrl;
    ov.innerHTML = `
        <div class="rcv-top"><button type="button" class="rcv-x" data-rcv="close" aria-label="${esc(t('close_btn'))}">✕</button>${n > 1 ? `<span class="rcv-count"><bdi dir="ltr">${rcvIndex + 1} / ${n}</bdi></span>` : ''}</div>
        <div class="rcv-stage"><img class="rcv-img" src="${esc(url)}" alt="${esc(r.localUrl ? '' : rcpName(r))}"></div>
        ${n > 1 ? `<button type="button" class="rcv-nav is-prev" data-rcv="prev" aria-label="${esc(t('calv_prev'))}">‹</button><button type="button" class="rcv-nav is-next" data-rcv="next" aria-label="${esc(t('calv_next'))}">›</button>` : ''}
        ${canAct ? `<div class="rcv-bar">
            <div class="rcv-cap"><b>${esc(rcpName(r))}</b><span>${esc(rcpDateLabel(r.receipt_date))} · <bdi>${esc(rcpMoney(r.amount, r.currency))}</bdi></span></div>
            <div class="rcv-acts">
                <button type="button" data-rcv="share">${typeof SPORT_SHARE_ICON !== 'undefined' ? SPORT_SHARE_ICON : ''}<span>${esc(t('workout_share_btn'))}</span></button>
                <button type="button" data-rcv="download">${RCP_SVG.download}<span>${esc(t('receipt_download'))}</span></button>
            </div>
        </div>` : ''}`;
}
async function shareAllReceiptPhotos() {
    const rows = receiptPhotoRows().slice(0, 60);
    if (!rows.length) { showAppToast(t('receipt_photos_none'), 'error'); return; }
    const files = (await Promise.all(rows.map(r => rcpFileObj(r).catch(() => null)))).filter(Boolean);
    if (!files.length) { showAppToast(t('receipt_photo_failed'), 'error'); return; }
    try {
        if (navigator.canShare && navigator.canShare({ files })) { await navigator.share({ files, title: document.getElementById('receipts-list-title')?.textContent || '' }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    for (const f of files) { saveFileToDevice(f); await new Promise(res => setTimeout(res, 350)); }
    showAppToast(t('receipt_photos_done').replace('{n}', files.length));
}

// =================== ביטול, החזרה ומחיקה ===================
async function rcpCancelDoc(id) {
    const ok = await rcpConfirm({ icon: RCP_SVG.cancel, title: t('rcp_cancel_q'), text: t('rcp_cancel_msg'), yes: t('rcp_cancel_yes'), tone: 'soft' });
    if (!ok) return;
    const { error } = await supabaseClient.from('receipts').update({ status: 'canceled' }).eq('id', id);
    if (error) { showAppToast(t('error_adding_item') + error.message, 'error'); return; }
    showAppToast(t('rcp_canceled_toast'));
    await loadReceipts(currentReceiptCategory);
}
async function rcpRestoreDoc(id) {
    const ok = await rcpConfirm({ icon: RCP_SVG.restore, title: t('rcp_restore_q'), text: t('rcp_restore_msg'), yes: t('rcp_restore'), tone: 'main' });
    if (!ok) return;
    const { error } = await supabaseClient.from('receipts').update({ status: 'active' }).eq('id', id);
    if (error) { showAppToast(t('error_adding_item') + error.message, 'error'); return; }
    showAppToast(t('rcp_restored_toast'));
    await loadReceipts(currentReceiptCategory);
}
async function deleteReceipt(id) {
    const r = cachedReceiptsRows.find(x => x.id === id);
    if (!r) return;
    if (rcpIsOut(r)) { openReceiptDetails(id); return; }
    const ok = await rcpConfirm({ icon: RCP_SVG.x, title: t('rcp_delete_q'), text: t(rcpHasFile(r) ? 'rcp_delete_msg_file' : 'rcp_delete_msg'), yes: t('rcp_delete'), tone: 'soft' });
    if (!ok) return;
    const { error } = await supabaseClient.from('receipts').delete().eq('id', id);
    if (error) { showAppToast(t('error_adding_item') + error.message, 'error'); return; }
    if (r.file_path) supabaseClient.storage.from(RCP_BUCKET).remove([r.file_path]).catch(() => {});
    const legacy = rcpLegacyPath(r.image_url);
    if (legacy) supabaseClient.storage.from(RCP_LEGACY_BUCKET).remove([legacy]).catch(() => {});
    if (rcpDetailsId === id) closeModal('modal-receipt-details');
    showAppToast(t('rcp_deleted_toast'));
    await loadReceipts(currentReceiptCategory);
}

// =================== טופס הוספה ועריכה ===================
function rcpEl(id) { return document.getElementById(id); }
function rcpNewDraft(row) {
    const cur = row ? String(row.currency || 'ILS') : 'ILS';
    return {
        direction: row ? (row.direction || 'in') : 'in',
        doc_type: row ? (row.doc_type || null) : null,
        currency: RCP_CURS.includes(cur) ? cur : 'other',
        category: row ? row.category : (currentReceiptCategory || 'home'),
        file: row && rcpHasFile(row) ? { path: row.file_path || null, name: row.file_name || '', type: rcpFileType(row), legacyUrl: row.file_path ? null : row.image_url, isNew: false } : null,
        removedFile: null,
        uploading: null,
        auto: {},
        flags: new Set(),
        aiBusy: false,
        // 🏠 אחריות / החזרה (רק ב"הוצאות לבית"). keepRel = נבחר "שנה" / "14 יום"... - זז יחד עם תאריך המסמך
        keep: { warranty: row ? (row.warranty_until || null) : null, ret: row ? (row.return_until || null) : null },
        keepRel: {},
        // מסמך קיים שסומן "הוצא": הטופס המלא נשאר (גם ב"הוצאות לבית"), כדי שהכיוון שלו לא ישתנה בלי שרואים
        legacyOut: !!(row && row.direction === 'out'),
    };
}
// 🏠 "הוצאות לבית": בלי "התקבל / הוצא" (תמיד התקבל), סוג המסמך, המספר והמע"מ ב"פרטים נוספים", ו"אחריות עד" / "אפשר להחזיר עד"
function rcpHomeMode(d) { return !!d && d.category === 'home' && !d.legacyOut; }
function rcpDir(d) { return rcpHomeMode(d) ? 'in' : (d && d.direction === 'out' ? 'out' : 'in'); }
function rcpLayout() {
    const d = rcpDraft;
    if (!d) return;
    const home = rcpHomeMode(d);
    const type = rcpEl('rcp-type-field'), num = rcpEl('rcp-number-field'), vat = rcpEl('rcp-vat');
    const dateRow = rcpEl('rcp-date-row'), amount = rcpEl('rcp-amount-field'), more = rcpEl('rcp-more-body');
    if (!type || !num || !vat || !dateRow || !amount || !more) return;
    rcpEl('rcp-dir-seg').classList.toggle('hidden', home);
    rcpEl('rcp-keep').classList.toggle('hidden', !home);
    rcpEl('rcp-more').classList.toggle('hidden', !home);
    if (home && type.parentElement !== more) {
        more.append(type, num, vat);
        vat.classList.add('is-flat');
        vat.open = true;
    } else if (!home && type.parentElement === more) {
        dateRow.before(type);
        dateRow.append(num);
        amount.after(vat);
        vat.classList.remove('is-flat');
        vat.open = !!(rcpEl('rcp-net').value.trim() || rcpEl('rcp-vat-amt').value.trim() || d.flags.has('net') || d.flags.has('vat'));
    }
}
const RCP_KEEP = {
    warranty: { label: 'rcp_warranty_label', rel: [['1y', 'rcp_keep_1y'], ['2y', 'rcp_keep_2y']], months: 12 },
    ret: { label: 'rcp_return_label', rel: [['14d', 'rcp_keep_14d'], ['30d', 'rcp_keep_30d']], months: 0 },
};
function rcpKeepBase() {
    const v = rcpEl('receipt-date-input').value;
    return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : getLocalDateString();
}
function rcpKeepCalc(rel, base) {
    const [y, m, d] = base.split('-').map(Number);
    const n = parseInt(rel, 10);
    let dt;
    if (rel.endsWith('y')) {
        dt = new Date(y + n, m - 1, d);
        if (dt.getMonth() !== m - 1) dt = new Date(y + n, m, 0);   // 29 בפברואר → 28 בפברואר
    } else dt = new Date(y, m - 1, d + n);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}
function rcpRenderKeep() {
    const d = rcpDraft;
    if (!d || !rcpHomeMode(d)) return;
    [['warranty', 'rcp-warranty-field'], ['ret', 'rcp-return-field']].forEach(([key, boxId]) => {
        const box = rcpEl(boxId);
        if (!box) return;
        const cfg = RCP_KEEP[key], v = d.keep[key], lid = `${boxId}-label`;
        const label = `<span class="rcp-label" id="${lid}"><span>${rcpEsc(t(cfg.label))}</span></span>`;
        box.innerHTML = v
            ? `${label}<div class="rcp-keep-set">
                    <button type="button" class="date-picker-field-trigger" aria-labelledby="${lid} ${boxId}-val" onclick="rcpKeepPick('${key}')">${RCP_SVG.cal}<span id="${boxId}-val">${rcpEsc(rcpDateLabel(v, true))}</span></button>
                    <button type="button" class="rcp-icon-btn" aria-label="${rcpEsc(t('vision_date_clear'))}" title="${rcpEsc(t('vision_date_clear'))}" onclick="rcpKeepSet('${key}', null)"><span aria-hidden="true">✕</span></button>
                </div>`
            : `${label}<div class="rcp-chips" role="group" aria-labelledby="${lid}">${cfg.rel.map(([rel, k]) => `<button type="button" class="rcp-chip" onclick="rcpKeepRel('${key}','${rel}')">${rcpEsc(t(k))}</button>`).join('')}<button type="button" class="rcp-chip" onclick="rcpKeepPick('${key}')">${RCP_SVG.pencil}${rcpEsc(t('rcp_keep_other'))}</button></div>`;
    });
}
function rcpKeepRel(key, rel) {
    if (!rcpDraft || !RCP_KEEP[key]) return;
    rcpDraft.keep[key] = rcpKeepCalc(rel, rcpKeepBase());
    rcpDraft.keepRel[key] = rel;
    rcpRenderKeep();
}
function rcpKeepSet(key, v) {
    if (!rcpDraft || !RCP_KEEP[key]) return;
    rcpDraft.keep[key] = /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? v : null;
    delete rcpDraft.keepRel[key];
    rcpRenderKeep();
}
function rcpKeepPick(key) {
    const d = rcpDraft;
    if (!d || !RCP_KEEP[key]) return;
    openCustomDatePicker(d.keep[key] || null, v => { if (rcpDraft === d) rcpKeepSet(key, v); });
    // בלי תאריך: הלוח נפתח בערך איפה שהאחריות / ההחזרה נגמרות (שנה אחרי המסמך / חודש המסמך)
    if (!d.keep[key] && typeof shiftMonthKey === 'function' && typeof renderCustomDatePickerGrid === 'function') {
        customDatePickerViewMonth = shiftMonthKey(rcpKeepBase().slice(0, 7), RCP_KEEP[key].months);
        renderCustomDatePickerGrid();
    }
}
// תאריך המסמך השתנה (ביד או במילוי האוטומטי): "שנה" / "14 יום" שנבחרו זזים איתו
function rcpKeepFollowDate() {
    const d = rcpDraft;
    if (!d || !rcpHomeMode(d)) return;
    let changed = false;
    Object.entries(d.keepRel).forEach(([key, rel]) => { d.keep[key] = rcpKeepCalc(rel, rcpKeepBase()); changed = true; });
    if (changed) rcpRenderKeep();
}
function openAddReceiptModal() {
    rcpDiscardDraftUpload();
    editingReceiptId = null;
    rcpDraft = rcpNewDraft(null);
    rcpFillForm(null);
    rcpEl('receipt-modal-title').textContent = t('receipts_add_btn');
    openModal('modal-add-receipt');
}
async function openEditReceiptModal(id) {
    const row = cachedReceiptsRows.find(r => r.id === id);
    if (!row) return;
    if (rcpIsOut(row)) {
        const ok = await rcpConfirm({ icon: RCP_SVG.pencil, title: t('rcp_edit_q'), text: t('rcp_edit_msg'), yes: t('rcp_edit'), tone: 'main' });
        if (!ok) return;
    }
    rcpDiscardDraftUpload();
    editingReceiptId = id;
    rcpDraft = rcpNewDraft(row);
    rcpFillForm(row);
    rcpEl('receipt-modal-title').textContent = t('rcp_edit_title');
    openModal('modal-add-receipt');
}
function rcpFillForm(row) {
    rcpEl('rcp-type-other').value = row && row.doc_type === 'other' ? (row.doc_type_other || '') : '';
    rcpEl('rcp-number').value = row ? (row.doc_number || '') : '';
    rcpEl('rcp-party').value = row ? (row.party_name || row.title || '') : '';
    rcpEl('receipt-amount-input').value = row ? rcpNumStr(row.amount) : '';
    rcpEl('rcp-cur-other').value = row && !RCP_CURS.includes(String(row.currency || 'ILS')) ? row.currency : '';
    rcpEl('rcp-net').value = row ? rcpNumStr(row.amount_before_vat) : '';
    rcpEl('rcp-vat-amt').value = row ? rcpNumStr(row.vat_amount) : '';
    rcpEl('rcp-tag').value = row ? (row.tag || '') : '';
    rcpEl('rcp-note').value = row ? (row.note || '') : '';
    const vatFold = rcpEl('rcp-vat');
    if (vatFold) vatFold.open = !!(row && (row.amount_before_vat != null || row.vat_amount != null));
    const moreFold = rcpEl('rcp-more');
    if (moreFold) moreFold.open = false;
    const dateInput = rcpEl('receipt-date-input');
    dateInput.value = row ? row.receipt_date : getLocalDateString();
    updateDateFieldDisplay('receipt-date-input');
    rcpEl('rcp-ai-banner').classList.add('hidden');
    rcpRenderForm();
}
function rcpRenderForm() {
    if (!rcpDraft) return;
    const d = rcpDraft;
    rcpLayout();
    document.querySelectorAll('#rcp-dir-seg [data-dir]').forEach(b => { const on = b.dataset.dir === d.direction; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); });
    document.querySelectorAll('#rcp-cat-seg [data-cat]').forEach(b => { const on = b.dataset.cat === d.category; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); });
    const partyLabel = rcpEl('rcp-party-label-text');
    if (partyLabel) { const k = rcpDir(d) === 'out' ? 'rcp_party_out' : 'rcp_party_in'; partyLabel.setAttribute('data-i18n', k); partyLabel.textContent = t(k); }
    rcpRenderKeep();
    const types = rcpEl('rcp-type-chips');
    types.innerHTML = RCP_TYPES.map(k => `<button type="button" class="rcp-chip${d.doc_type === k ? ' is-on' : ''}" aria-pressed="${d.doc_type === k}" onclick="rcpSetType('${k}')">${k === 'other' ? RCP_SVG.pencil : ''}${rcpEsc(t('rcp_type_' + k))}</button>`).join('');
    rcpEl('rcp-type-other').classList.toggle('hidden', d.doc_type !== 'other');
    const curs = rcpEl('rcp-cur-chips');
    curs.innerHTML = [...RCP_CURS, 'other'].map(c => `<button type="button" class="rcp-cur${d.currency === c ? ' is-on' : ''}" aria-pressed="${d.currency === c}" onclick="rcpSetCurrency('${c}')"${c === 'other' ? '' : ` aria-label="${c}"`}>${c === 'other' ? rcpEsc(t('rcp_cur_other')) : RCP_CUR_SIGN[c]}</button>`).join('');
    rcpEl('rcp-cur-other').classList.toggle('hidden', d.currency !== 'other');
    rcpRenderAttach();
    rcpApplyFlags();
}
function rcpSetDirection(dir) { if (!rcpDraft) return; rcpDraft.direction = dir === 'out' ? 'out' : 'in'; rcpRenderForm(); }
function rcpSetCategory(cat) { if (!rcpDraft) return; rcpDraft.category = cat === 'business' ? 'business' : 'home'; rcpRenderForm(); }
function rcpSetType(k) {
    if (!rcpDraft) return;
    rcpDraft.doc_type = rcpDraft.doc_type === k ? null : k;
    rcpDraft.flags.delete('type');
    rcpRenderForm();
    if (rcpDraft.doc_type === 'other') setTimeout(() => rcpEl('rcp-type-other').focus(), 30);
}
function rcpSetCurrency(c) {
    if (!rcpDraft) return;
    rcpDraft.currency = c;
    rcpDraft.flags.delete('currency');
    rcpRenderForm();
    if (c === 'other') setTimeout(() => rcpEl('rcp-cur-other').focus(), 30);
}

// --- מע"מ: כשממלאים שניים משלושת הסכומים, השלישי מחושב לבד (ומתעדכן כל עוד לא נגעו בו) ---
const RCP_VAT_IDS = ['receipt-amount-input', 'rcp-net', 'rcp-vat-amt'];
function rcpVatInput(id) {
    if (!rcpDraft) return;
    delete rcpDraft.auto[id];
    const [tot, net, vat] = RCP_VAT_IDS;
    const val = k => rcpParseNum(rcpEl(k).value);
    const typed = k => rcpEl(k).value.trim() !== '' && !rcpDraft.auto[k] && isFinite(val(k));
    const setAuto = (k, n) => { rcpEl(k).value = rcpNumStr(n); rcpDraft.auto[k] = true; rcpDraft.flags.delete(rcpFlagKey(k)); };
    const free = k => rcpEl(k).value.trim() === '' || rcpDraft.auto[k];
    if (typed(tot) && typed(net) && free(vat) && val(tot) - val(net) >= 0) setAuto(vat, val(tot) - val(net));
    else if (typed(tot) && typed(vat) && free(net) && val(tot) - val(vat) >= 0) setAuto(net, val(tot) - val(vat));
    else if (typed(net) && typed(vat) && free(tot)) setAuto(tot, val(net) + val(vat));
    else RCP_VAT_IDS.forEach(k => { if (rcpDraft.auto[k]) { rcpEl(k).value = ''; delete rcpDraft.auto[k]; } });
    rcpApplyFlags();
}

// --- שדות "לבדיקה" אחרי מילוי אוטומטי: מסגרת עדינה ותגית קטנה, ונעלמים כשנוגעים בשדה ---
const RCP_FLAG_FIELDS = { type: 'rcp-type-chips', date: 'receipt-date-input', number: 'rcp-number', party: 'rcp-party', total: 'receipt-amount-input', currency: 'rcp-cur-chips', net: 'rcp-net', vat: 'rcp-vat-amt' };
const RCP_FLAG_INPUTS = ['number', 'party', 'total', 'net', 'vat'];
function rcpFlagKey(id) { return Object.keys(RCP_FLAG_FIELDS).find(k => RCP_FLAG_FIELDS[k] === id) || id; }
function rcpApplyFlags() {
    if (!rcpDraft) return;
    // סכום ומטבע יושבים באותו שדה - השדה מסומן אם אחד מהם לבדיקה
    const fields = new Map();
    Object.entries(RCP_FLAG_FIELDS).forEach(([key, id]) => {
        const el = rcpEl(id);
        const field = el && el.closest('.rcp-field');
        if (!field) return;
        const on = rcpDraft.flags.has(key);
        fields.set(field, !!fields.get(field) || on);
        if (RCP_FLAG_INPUTS.includes(key)) el.placeholder = on ? t('rcp_ai_not_found') : '';
    });
    fields.forEach((on, field) => {
        field.classList.toggle('rcp-check', on);
        const label = field.querySelector('.rcp-label');
        if (!label) return;
        let pill = label.querySelector('.rcp-flag');
        if (on && !pill) { pill = document.createElement('span'); pill.className = 'rcp-flag'; label.appendChild(pill); }
        if (pill) { if (on) pill.textContent = t('rcp_ai_check'); else pill.remove(); }
    });
    const dateShow = rcpEl('receipt-date-input-display');
    if (dateShow) dateShow.setAttribute('data-placeholder', rcpDraft.flags.has('date') ? t('rcp_ai_not_found') : '');
    if (!rcpEl('receipt-date-input').value) updateDateFieldDisplay('receipt-date-input');
    if (rcpDraft.flags.has('net') || rcpDraft.flags.has('vat')) { const f = rcpEl('rcp-vat'); if (f) f.open = true; }
}
function rcpFieldTouched(id) {
    if (!rcpDraft) return;
    const key = rcpFlagKey(id);
    if (rcpDraft.flags.delete(key)) rcpApplyFlags();
}

// --- הקובץ: צילום או PDF עד 10MB, נכנס לתיקייה הפרטית כבר בבחירה (כדי שהמילוי האוטומטי יוכל לקרוא אותו) ---
function rcpRenderAttach() {
    const box = rcpEl('rcp-attach');
    if (!box || !rcpDraft) return;
    const f = rcpDraft.file;
    const attachBtn = `<button type="button" class="rcp-attach-btn" onclick="rcpPickFile()">${RCP_SVG.clip}<span>${rcpEsc(t('rcp_attach'))}</span></button>`;
    if (!f && rcpDraft.mailText) {
        // 📝 מייל שהגיע בלי קובץ: הטקסט שלו (נגיעה פותחת), "מילוי אוטומטי מהמסמך" קורא אותו, ואפשר עדיין לצרף קובץ
        const busy = rcpDraft.aiBusy;
        box.innerHTML = `<div class="rcp-attach-card rcp-mailtext-card">
                <div class="rcp-attach-row">
                    <span class="rcp-attach-doc">${RCP_MAIL_SVG}</span>
                    <span class="rcp-attach-name">${rcpEsc(t('rcp_mail_text'))}</span>
                    <button type="button" class="rcp-small-btn" onclick="rcpMailText('${rcpDraft.mailText.id}', true)">${rcpEsc(t('rcp_open'))}</button>
                </div>
                ${RCP_AI_LIVE ? `<button type="button" class="rcp-ai-btn" onclick="rcpAiFill()"${busy ? ' disabled aria-busy="true"' : ''}>${typeof SPARK_SVG !== 'undefined' ? SPARK_SVG : ''}<span>${rcpEsc(t(busy ? 'rcp_ai_reading' : 'rcp_ai_btn'))}</span></button>` : ''}
            </div>${attachBtn}`;
        return;
    }
    if (!f) {
        box.innerHTML = attachBtn;
        return;
    }
    const isImg = /^image\//.test(f.type || '');
    const url = f.localUrl || (f.path ? (rcpSigned.get(f.path) || {}).url : f.legacyUrl) || '';
    const preview = isImg && url
        ? `<button type="button" class="rcp-attach-preview" onclick="rcpZoomDraft()" aria-label="${rcpEsc(t('rcp_zoom'))}"><img src="${rcpEsc(url)}" alt=""><span class="rcp-zoom-chip" aria-hidden="true">${RCP_SVG.zoom}<span>${rcpEsc(t('rcp_zoom'))}</span></span></button>`
        : '';
    const aiOk = RCP_AI_LIVE && f.path && !rcpDraft.uploading && /^(image\/(jpeg|png|webp|gif)|application\/pdf)$/.test(f.type || '');
    box.innerHTML = `<div class="rcp-attach-card${preview ? ' has-img' : ''}">
            ${preview}
            <div class="rcp-attach-row">
                ${preview ? '' : `<span class="rcp-attach-doc">${isImg ? RCP_SVG.img : RCP_SVG.doc}</span>`}
                <span class="rcp-attach-name"><bdi>${rcpEsc(f.name || t('rcp_file'))}</bdi></span>
                ${rcpDraft.uploading ? `<span class="rcp-attach-busy" role="status">${rcpEsc(t('rcp_uploading'))}</span>` : ''}
                <button type="button" class="rcp-small-btn" onclick="rcpPickFile()">${rcpEsc(t('rcp_replace'))}</button>
                <button type="button" class="rcp-icon-btn" onclick="rcpRemoveFile()" aria-label="${rcpEsc(t('rcp_remove_file'))}">${RCP_SVG.x}</button>
            </div>
            ${aiOk ? `<button type="button" class="rcp-ai-btn" onclick="rcpAiFill()"${rcpDraft.aiBusy ? ' disabled aria-busy="true"' : ''}>${typeof SPARK_SVG !== 'undefined' ? SPARK_SVG : ''}<span>${rcpEsc(t(rcpDraft.aiBusy ? 'rcp_ai_reading' : 'rcp_ai_btn'))}</span></button>` : ''}
        </div>`;
}
function rcpPickFile() { const i = rcpEl('receipt-photo-input'); if (i) i.click(); }
function rcpZoomDraft() {
    const f = rcpDraft && rcpDraft.file;
    if (!f) return;
    const url = f.localUrl || (f.path ? (rcpSigned.get(f.path) || {}).url : f.legacyUrl);
    if (url) openReceiptViewer('draft', [{ id: 'draft', localUrl: url }]);
}
function rcpRemoveFile() {
    if (!rcpDraft || !rcpDraft.file) return;
    const f = rcpDraft.file;
    if (f.isNew && f.path) supabaseClient.storage.from(RCP_BUCKET).remove([f.path]).catch(() => {});
    else rcpDraft.removedFile = f;
    rcpDraft.file = null;
    rcpRenderAttach();
}
// טיוטה שנסגרה בלי שמירה - הקובץ שהועלה בשבילה לא נשאר בתיקייה (ואם היא באה משיתוף - שאר הקבצים ששותפו לא נפתחים)
function rcpDiscardDraftUpload() {
    const f = rcpDraft && rcpDraft.file;
    if (f && f.isNew && f.path && supabaseClient) supabaseClient.storage.from(RCP_BUCKET).remove([f.path]).catch(() => {});
    if (rcpDraft && rcpDraft.fromShare) rcpShareEnd();
    rcpDraft = null;
}
function rcpCloseForm() {
    rcpDiscardDraftUpload();
    closeModal('modal-add-receipt');
}
// צילום גדול → JPEG עד 2400 פיקסלים (קובץ קטן יותר, וגם ה-AI קורא אותו טוב יותר). אם הדפדפן לא מצליח לפתוח - הקובץ כמו שהוא
async function rcpShrinkImage(file) {
    if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type) || (file.size < 1.5 * 1024 * 1024 && file.type !== 'image/heic' && file.type !== 'image/heif')) return file;
    try {
        const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
        const scale = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
        const c = document.createElement('canvas');
        c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
        c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
        const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.86));
        if (!blob || blob.size >= file.size) return file;
        return new File([blob], String(file.name || 'photo').replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
    } catch (e) { return file; }
}
async function handleReceiptPhotoSelected(event) {
    const input = event.target;
    const file = input.files && input.files[0];
    input.value = '';
    await rcpAttachFile(file);
}
// קובץ לטופס - מהבחירה בטופס או משיתוף מאפליקציה אחרת (rcpShareNext): צילום גדול מתכווץ, והקובץ עולה לתיקייה הפרטית
async function rcpAttachFile(file) {
    if (!file || !rcpDraft || !supabaseClient || !currentUserId) return;
    if (!/^image\//.test(file.type) && file.type !== 'application/pdf') { showAppToast(t('rcp_file_type'), 'error'); return; }
    file = await rcpShrinkImage(file);
    if (file.size > RCP_MAX_BYTES) { showAppToast(t('rcp_file_too_big'), 'error'); return; }
    const prev = rcpDraft.file;
    if (prev && prev.isNew && prev.path) supabaseClient.storage.from(RCP_BUCKET).remove([prev.path]).catch(() => {});
    else if (prev && !prev.isNew) rcpDraft.removedFile = prev;
    const draft = rcpDraft;
    const ext = rcpExt(file.type, file.name);
    const path = `${currentUserId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    draft.file = { path: null, name: String(file.name || `document.${ext}`).slice(0, 200), type: file.type, localUrl: /^image\//.test(file.type) ? URL.createObjectURL(file) : null, isNew: true };
    const job = supabaseClient.storage.from(RCP_BUCKET).upload(path, file, { upsert: false, contentType: file.type }).then(({ error }) => !error);
    draft.uploading = job;
    rcpRenderAttach();
    const ok = await job.catch(() => false);
    if (draft.uploading === job) draft.uploading = null;
    if (rcpDraft !== draft) { if (ok) supabaseClient.storage.from(RCP_BUCKET).remove([path]).catch(() => {}); return; }
    if (!ok) { draft.file = null; showAppToast(t('receipt_photo_upload_failed'), 'error'); rcpRenderAttach(); return; }
    draft.file.path = path;
    rcpRenderAttach();
}

async function submitReceiptEntry() {
    if (!supabaseClient || !currentUserId || !rcpDraft) return;
    const d = rcpDraft;
    if (d.uploading) await d.uploading.catch(() => false);
    if (d.file && !d.file.path && !d.file.legacyUrl) { showAppToast(t('receipt_photo_upload_failed'), 'error'); return; }
    if (!rcpEl('receipt-date-input').value) { showAppToast(t('rcp_need_date'), 'error'); openDateFieldPicker('receipt-date-input'); return; }
    const amount = rcpParseNum(rcpEl('receipt-amount-input').value);
    if (amount == null || !isFinite(amount) || amount <= 0) { showAppToast(t('finance_invalid_amount'), 'error'); rcpEl('receipt-amount-input').focus(); return; }
    const net = rcpParseNum(rcpEl('rcp-net').value), vat = rcpParseNum(rcpEl('rcp-vat-amt').value);
    if ((net != null && !isFinite(net)) || (vat != null && !isFinite(vat))) { showAppToast(t('finance_invalid_amount'), 'error'); return; }
    let currency = d.currency === 'other' ? rcpEl('rcp-cur-other').value.trim() : d.currency;
    if (!currency) currency = 'ILS';
    if (/^[a-z]{3}$/i.test(currency)) currency = currency.toUpperCase();
    const txt = id => { const v = rcpEl(id).value.trim(); return v || null; };
    const home = rcpHomeMode(d);
    const payload = {
        direction: rcpDir(d),
        doc_type: d.doc_type,
        doc_type_other: d.doc_type === 'other' ? txt('rcp-type-other') : null,
        party_name: txt('rcp-party'),
        doc_number: txt('rcp-number'),
        receipt_date: rcpEl('receipt-date-input').value || getLocalDateString(),
        amount,
        amount_before_vat: net,
        vat_amount: vat,
        currency: currency.slice(0, 12),
        category: d.category,
        tag: txt('rcp-tag'),
        note: txt('rcp-note'),
        file_path: d.file && d.file.path ? d.file.path : null,
        file_name: d.file && d.file.path ? (d.file.name || null) : null,
        file_type: d.file && d.file.path ? (d.file.type || null) : null,
        image_url: d.file && d.file.legacyUrl ? d.file.legacyUrl : null,
        warranty_until: home ? d.keep.warranty : null,
        return_until: home ? d.keep.ret : null,
    };
    // קבלה מהגרסה הקודמת: הכותרת הישנה הופיעה בשדה השם, אז מה שנשמר עכשיו בשדה הוא השם, והכותרת הישנה מתפנה
    const old = editingReceiptId ? cachedReceiptsRows.find(r => r.id === editingReceiptId) : null;
    if (old && old.title) payload.title = null;
    let error;
    if (editingReceiptId) {
        ({ error } = await supabaseClient.from('receipts').update(payload).eq('id', editingReceiptId));
    } else {
        ({ error } = await supabaseClient.from('receipts').insert({ user_id: currentUserId, username: currentUsername, ...payload }));
    }
    if (error) { showAppToast(t('error_adding_item') + error.message, 'error'); return; }
    // קובץ שהוחלף או הוסר במסמך שהתקבל - נמחק. במסמך שהוצא הוא נשאר, כי הגרסה הקודמת מצביעה עליו
    const gone = d.removedFile;
    if (gone && old && !rcpIsOut(old)) {
        if (gone.path) supabaseClient.storage.from(RCP_BUCKET).remove([gone.path]).catch(() => {});
        const legacy = rcpLegacyPath(gone.legacyUrl);
        if (legacy) supabaseClient.storage.from(RCP_LEGACY_BUCKET).remove([legacy]).catch(() => {});
    }
    if (d.file) d.file.isNew = false;
    if (d.fromInbox && !editingReceiptId) rcpMailDone(d.fromInbox, payload.file_path);
    rcpDraft = null;
    const savedCat = payload.category;
    closeModal('modal-add-receipt');
    showAppToast(t(editingReceiptId ? 'rcp_saved_toast' : 'item_added_success'));
    editingReceiptId = null;
    if (currentReceiptCategory && savedCat !== currentReceiptCategory) showAppToast(t('rcp_moved_toast').replace('{name}', rcpCatTitle(savedCat)));
    await loadReceipts(currentReceiptCategory);
    // 📤 כמה קבצים ששותפו יחד: אחרי כל "שמירה" נפתח הבא
    if (d.fromShare) { if (rcpShare && rcpShare.files.length) rcpShareNext(); else rcpShareEnd(); }
}

// =================== מילוי אוטומטי מהמסמך (scan-receipt) ===================
async function rcpAiFill() {
    const d = rcpDraft;
    // קובץ שכבר עלה, או (בלי קובץ) הטקסט של מייל שנשמר בשרת - השרת קורא אותו מהשורה עצמה, לא מהאפליקציה
    const byText = !!(d && !d.file && d.mailText && d.mailText.id);
    if (!d || d.aiBusy || (!byText && (!d.file || !d.file.path))) return;
    if (!supabaseClient) return;
    const { data: sessionData } = await supabaseClient.auth.getSession();
    const token = sessionData && sessionData.session ? sessionData.session.access_token : null;
    if (!token) { showAppToast(t('error_not_connected'), 'error'); return; }
    d.aiBusy = true;
    rcpRenderAttach();
    // הכיוון קובע את מי לקרוא כ"ספק או לקוח": במסמך שהתקבל - מי שהוציא אותו; במסמך שהוצא - הלקוח
    const out = await rcpScan(token, byText ? { inbox_id: d.mailText.id } : { path: d.file.path }, rcpDir(d));
    d.aiBusy = false;
    if (rcpDraft !== d) return;
    rcpRenderAttach();
    if (out && out.error === 'limit_reached') {
        if (out.scope === 'free_lifetime' && typeof showAiFreeLimitReached === 'function') showAiFreeLimitReached('feature_name_receipt_ai', RCP_AI_FREE_LIMIT);
        else if (typeof openAiTopupSheet === 'function') openAiTopupSheet();   // 🤖 נגמרו פעולות ה-AI (ai-topup.js)
        else showAppToast(t('routine_ai_limit'), 'error');
        return;
    }
    // PDF ארוך מ-5 עמודים לא נשלח לקריאה (השרת עוצר אותו) - אומרים את זה במפורש, לא "לא נקרא"
    if (out && out.error === 'too_many_pages') { rcpAiBanner(t('rcp_ai_long')); return; }
    const f = out && out.fields;
    if (!f || out.error) { rcpAiBanner(t('rcp_ai_none')); return; }
    rcpApplyAi(f);
}
async function rcpScan(token, src, direction) {
    try {
        const res = await fetch(`${SUPABASE_URL}/functions/v1/scan-receipt`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ ...src, lang: currentLang, direction }),
        });
        return await res.json().catch(() => ({}));
    } catch (e) { return { error: 'network' }; }
}
// מה שזוהה בביטחון - נכנס; מה שלא ברור - נשאר ריק ומסומן. ערך שכבר נכתב ידנית לא נדרס
function rcpApplyAi(f) {
    const d = rcpDraft;
    if (!d) return;
    const sure = k => f[k] && f[k].value != null && f[k].value !== '' && f[k].sure !== false;
    const setText = (id, key, v) => { const el = rcpEl(id); if (!el.value.trim()) el.value = v; d.flags.delete(key); };
    const flag = key => d.flags.add(key);
    // הכיוון (התקבל/הוצא) נשאר תמיד הבחירה של מי שממלא - מהמסמך עצמו אי אפשר לדעת בוודאות
    if (d.doc_type) { /* כבר נבחר ידנית */ }
    else if (sure('doc_type') && RCP_TYPES.includes(f.doc_type.value)) { d.doc_type = f.doc_type.value; if (f.doc_type.value === 'other' && f.doc_type_other && f.doc_type_other.value) rcpEl('rcp-type-other').value = String(f.doc_type_other.value).slice(0, 80); }
    else flag('type');
    // תאריך: מה שנבחר ידנית (או של מסמך קיים) נשאר; תאריך ברירת המחדל (היום) מתחלף במה שזוהה, ואם לא זוהה - ריק ולבדיקה
    const dateEl = rcpEl('receipt-date-input');
    if (d.dateTouched || editingReceiptId) { /* נשאר */ }
    else if (sure('date') && /^\d{4}-\d{2}-\d{2}$/.test(f.date.value)) { dateEl.value = f.date.value; d.flags.delete('date'); }
    else { dateEl.value = ''; flag('date'); }
    updateDateFieldDisplay('receipt-date-input');
    if (sure('party')) setText('rcp-party', 'party', String(f.party.value).slice(0, 200)); else if (!rcpEl('rcp-party').value.trim()) flag('party');
    if (sure('number')) setText('rcp-number', 'number', String(f.number.value).slice(0, 80)); else if (!rcpEl('rcp-number').value.trim()) flag('number');
    if (sure('currency')) { const c = String(f.currency.value).toUpperCase(); if (RCP_CURS.includes(c)) d.currency = c; else { d.currency = 'other'; rcpEl('rcp-cur-other').value = c.slice(0, 12); } } else flag('currency');
    const num = k => sure(k) && isFinite(Number(f[k].value)) ? Number(f[k].value) : null;
    const tot = num('total'), net = num('net'), vat = num('vat');
    if (tot != null) setText('receipt-amount-input', 'total', rcpNumStr(tot)); else if (!rcpEl('receipt-amount-input').value.trim()) flag('total');
    if (net != null) setText('rcp-net', 'net', rcpNumStr(net)); else if (!rcpEl('rcp-net').value.trim()) flag('net');
    if (vat != null) setText('rcp-vat-amt', 'vat', rcpNumStr(vat)); else if (!rcpEl('rcp-vat-amt').value.trim()) flag('vat');
    // 🏠 ב"הוצאות לבית" סוג, מספר ומע"מ מקופלים ב"פרטים נוספים" - מה שזוהה נשמר שם, ומה שלא זוהה לא מסומן "לבדיקה"
    if (rcpHomeMode(d)) ['type', 'number', 'net', 'vat'].forEach(k => d.flags.delete(k));
    rcpKeepFollowDate();
    rcpRenderForm();
    rcpAiBanner(t(d.flags.size ? 'rcp_ai_done' : 'rcp_ai_all'));
}
function rcpAiBanner(text) {
    const b = rcpEl('rcp-ai-banner');
    if (!b) return;
    b.innerHTML = `${typeof SPARK_SVG !== 'undefined' ? SPARK_SVG : ''}<span>${rcpEsc(text)}</span>`;
    b.classList.remove('hidden');
}

// =================== ✉️ חשבוניות מהמייל ===================
// כתובת אישית <token>@inbox.not10.ai (נוצרת רק בשרת, inbound_address). מייל שנשלח או מועבר אליה - הקבצים המצורפים
// מגיעים לרשימה "הגיעו במייל" (הפונקציה inbound-email). "הוספה" פותחת את הטופס עם הקובץ, ושום דבר לא נשמר בלי "שמירה".
// העברה אוטומטית מ-Gmail: Gmail שולח קוד אישור לכתובת שלנו, והקוד מוצג כאן (בדיקה כל 5 שניות כשההוראות פתוחות)
const RCP_MAIL_DOMAIN = 'inbox.not10.ai';
const RCP_MAIL_GMAIL_URL = 'https://mail.google.com/mail/u/0/#settings/fwdandpop';
const RCP_MAIL_OUTLOOK_URL = 'https://outlook.live.com/mail/0/options/mail/rules';
const RCP_MAIL_SVG = '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4.2 7.2 7.8 6 7.8-6"/></svg>';
// step = השלב הפתוח בהוראות (0 = אף אחד, אחרי "סיום"); done = שלבים שעברו עם "לשלב הבא"
let rcpMail = { token: null, code: null, items: [], poll: null, autoOpen: false, otherOpen: false, step: 1, done: new Set(), busy: new Set() };
const RCP_STEP_CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.2 4.2L19 7"/></svg>';
// 🖼️ ציור קטן של המסך של Gmail בכל שלב (בקשתה 2026-12-19: "אני לא מבינה מזה כלום, תשנה את ההסבר שיהיה יותר מדויק את
// השלבים"): בדיוק מה רואים ב-Gmail ואיפה לוחצים - מה שלוחצים עליו מסומן בוורוד. השמות באנגלית, כמו ב-Gmail, ולכן אותו ציור
// בכל השפות (dir="ltr"); לקוראי מסך - רק הטקסט של השלב (aria-hidden)
const RCP_GM_GEAR = `<svg class="rcp-gm-ic" viewBox="0 0 24 24"><g fill="#5f6368">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<rect x="10.4" y="1.6" width="3.2" height="5" rx="1" transform="rotate(${a} 12 12)"/>`).join('')}<circle cx="12" cy="12" r="7"/></g><circle cx="12" cy="12" r="2.8" fill="#fff"/></svg>`;
const RCP_GM_LENS = '<svg class="rcp-gm-ic" viewBox="0 0 24 24" fill="none" stroke="#5f6368" stroke-width="2.4" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></svg>';
const RCP_GM_TUNE = '<svg class="rcp-gm-ic" viewBox="0 0 24 24" fill="none" stroke="#5f6368" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2.2" fill="#fff"/><circle cx="15.5" cy="12" r="2.2" fill="#fff"/><circle cx="8" cy="17" r="2.2" fill="#fff"/></svg>';
const RCP_GM = {
    // שלב 1: ההגדרות של Gmail - גלגל השיניים למעלה, ובשורת הלשוניות "Forwarding and POP/IMAP"
    s1: `<div class="rcp-gm-mock" dir="ltr" aria-hidden="true">
            <span class="rcp-gm-top"><b class="rcp-gm-h">Settings</b><span class="rcp-gm-hit is-round">${RCP_GM_GEAR}</span></span>
            <span class="rcp-gm-tabs"><span>General</span><span>Labels</span><span>Inbox</span><span>Accounts</span><span>Filters and Blocked Addresses</span><span class="rcp-gm-tab rcp-gm-hit">Forwarding and POP/IMAP</span></span>
        </div>`,
    // שלב 2: "Forwarding:" ← הכפתור, והחלון הקטן שנפתח: מדביקים ← Next
    s2: `<div class="rcp-gm-mock" dir="ltr" aria-hidden="true">
            <span class="rcp-gm-row"><b>Forwarding:</b><span class="rcp-gm-btn rcp-gm-hit">Add a forwarding address</span></span>
            <span class="rcp-gm-dlg"><span>Please enter a new forwarding email address:</span><span class="rcp-gm-input rcp-gm-hit"><i class="rcp-gm-caret"></i></span><span class="rcp-gm-acts"><span class="rcp-gm-btn">Cancel</span><span class="rcp-gm-btn is-blue rcp-gm-hit">Next</span></span></span>
            <span class="rcp-gm-acts is-start"><span class="rcp-gm-btn is-blue rcp-gm-hit">Proceed</span><span class="rcp-gm-arr">→</span><span class="rcp-gm-btn is-blue rcp-gm-hit">OK</span></span>
        </div>`,
    // שלב 3: באותו מקום ב-Gmail - התיבה של הקוד ו-Verify
    s3: `<div class="rcp-gm-mock" dir="ltr" aria-hidden="true">
            <span class="rcp-gm-row"><b>Forwarding:</b></span>
            <span class="rcp-gm-row is-wrap"><span>Verify</span><span class="rcp-gm-input rcp-gm-hit">confirmation code</span><span class="rcp-gm-btn rcp-gm-hit">Verify</span></span>
        </div>`,
    // שלב 5: תיבת החיפוש למעלה ← הסמל של הפסים בקצה שלה ← "Create filter" בתחתית החלון
    s5: `<div class="rcp-gm-mock" dir="ltr" aria-hidden="true">
            <span class="rcp-gm-search">${RCP_GM_LENS}<span class="rcp-gm-ph">Search mail</span><span class="rcp-gm-hit is-round">${RCP_GM_TUNE}</span></span>
            <span class="rcp-gm-dlg"><span class="rcp-gm-field">Has the words</span><span class="rcp-gm-field">Doesn't have</span><span class="rcp-gm-acts"><span class="rcp-gm-btn rcp-gm-hit">Create filter</span><span class="rcp-gm-btn is-blue">Search</span></span></span>
        </div>`,
};
const RCP_TICK_SVG = '<svg class="rcp-tick-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="m7.6 12.2 3 3 5.8-6"/></svg>';

// 🔎 3 מסננים מוכנים ל-Gmail (בקשתה 12-08), במילים של שפת האפליקציה + אנגלית (ועברית למי שבישראל):
//   1 = PDF + מילת חשבונית → העברה + תווית;  2 = שירותים ששולחים חשבונית כקישור, בלי PDF → תווית + חשוב (אין קובץ להעביר);
//   3 = שולחים מוכרים, בלי PDF → העברה + תווית.  1 ו-3 אף פעם לא תופסים אותו מייל (filename:pdf / -filename:pdf),
//   כך ששום מייל לא מועבר פעמיים. מסנן פועל רק על מיילים חדשים.
// לכל שפה: [מילים של חשבונית/קבלה (גם במסנן 2), מילים של תשלום/חיוב/פירוט, מילים רק למסנן 1]
const RCP_MAIL_WORDS = {
    he: [['חשבונית', 'חשבוניות', 'קבלה', 'קבלות'], ['חיוב', 'תשלום', 'פירוט'], ['הזמנה']],
    en: [['invoice', 'invoices', 'receipt', 'receipts'], ['billing', 'payment', 'statement'], ['tax']],
    es: [['factura', 'facturas', 'recibo', 'recibos', 'comprobante'], ['pago', 'cobro', 'extracto']],
    fr: [['facture', 'factures', 'reçu', 'reçus'], ['paiement', 'prélèvement', 'relevé']],
    ar: [['فاتورة', 'الفاتورة', 'فواتير', 'إيصال', 'الإيصال'], ['دفع', 'الدفع', 'سداد', 'كشف حساب']],
    ru: [['счёт', 'счет', 'чек', 'квитанция'], ['оплата', 'платёж', 'платеж', 'выписка']],
    de: [['Rechnung', 'Rechnungen', 'Quittung', 'Beleg'], ['Zahlung', 'Abbuchung', 'Kontoauszug']],
    pt: [['fatura', 'faturas', 'recibo', 'recibos', 'nota fiscal', 'comprovante'], ['pagamento', 'cobrança', 'extrato']],
    ja: [['請求書', '領収書', 'レシート'], ['支払', '明細']],
    zh: [['发票', '收据'], ['账单', '付款', '支付']],
    hi: [['बिल', 'चालान', 'रसीद'], ['भुगतान']],
    ko: [['청구서', '영수증', '세금계산서'], ['결제', '명세서']],
    tr: [['fatura', 'faturanız', 'makbuz'], ['ödeme', 'ekstre', 'dekont']],
    id: [['faktur', 'tagihan', 'kuitansi', 'kwitansi', 'struk'], ['pembayaran']],
    it: [['fattura', 'fatture', 'ricevuta', 'ricevute', 'scontrino'], ['pagamento', 'addebito', 'estratto conto']],
    vi: [['hóa đơn', 'hoá đơn', 'biên lai'], ['thanh toán', 'sao kê']],
    pl: [['faktura', 'faktury', 'fakturę', 'rachunek', 'paragon'], ['płatność', 'wyciąg']],
    th: [['ใบแจ้งหนี้', 'ใบเสร็จ', 'ใบเสร็จรับเงิน', 'ใบกำกับภาษี'], ['ชำระเงิน']],
    ur: [['انوائس', 'رسید', 'بل'], ['ادائیگی']],
    bn: [['চালান', 'রসিদ', 'বিল'], ['পেমেন্ট', 'পরিশোধ']],
    sw: [['ankara', 'risiti', 'bili'], ['malipo']],
    uk: [['рахунок', 'квитанція', 'чек'], ['оплата', 'платіж', 'виписка']],
    el: [['τιμολόγιο', 'τιμολόγια', 'απόδειξη', 'αποδείξεις', 'λογαριασμός'], ['πληρωμή', 'χρέωση']],
    nl: [['factuur', 'facturen', 'kwitantie', 'ontvangstbewijs'], ['betaling', 'afschrift']],
    ca: [['factura', 'factures', 'rebut', 'rebuts'], ['pagament', 'extracte']],
    ro: [['factură', 'factura', 'facturi', 'chitanță', 'chitanta', 'bon fiscal'], ['plată', 'plata', 'extras de cont']],
    yo: [['risiti'], []],
    sv: [['faktura', 'fakturor', 'kvitto', 'kvitton'], ['betalning', 'kontoutdrag']],
    nb: [['faktura', 'fakturaer', 'kvittering'], ['betaling', 'kontoutskrift']],
    da: [['faktura', 'fakturaer', 'kvittering'], ['betaling', 'kontoudtog']],
    cs: [['faktura', 'faktury', 'fakturu', 'účtenka', 'daňový doklad'], ['platba', 'výpis']],
    hu: [['számla', 'számlák', 'számlája', 'nyugta'], ['fizetés', 'befizetés', 'kivonat']],
    fi: [['lasku', 'laskut', 'laskusi', 'kuitti'], ['maksu', 'tiliote']],
};
// שירותים ששולחים את החשבונית כקישור (מסנן 2) ושולחים מוכרים (מסנן 3); בישראל - גם החברות המקומיות
const RCP_MAIL_LINK_IL = ['greeninvoice', 'morning', 'icount', 'ezcount', 'rivhit', 'meshulam', 'grow', 'cardcom', 'tranzila', 'bit', 'paybox', 'pango', 'cellopark'];
const RCP_MAIL_LINK = ['paypal', 'stripe', 'quickbooks', 'xero', 'freshbooks', 'zoho', 'sumup'];
const RCP_MAIL_FROM_IL = ['bezeq', 'partner', 'cellcom', 'hot', 'yes', 'pelephone', 'iec.co.il', 'mekorot', 'gov.il'];
const RCP_MAIL_FROM = ['apple.com', 'google.com', 'microsoft.com', 'meta.com', 'facebookmail.com', 'amazon', 'aliexpress.com', 'wix.com', 'monday.com'];
function rcpMailFilters() {
    const il = currentLang === 'he' || (typeof getUserCountry === 'function' && getUserCountry() === 'il');
    const langs = [...new Set([currentLang, il ? 'he' : '', 'en'])].filter(l => RCP_MAIL_WORDS[l]);
    const pick = i => [...new Set(langs.flatMap(l => RCP_MAIL_WORDS[l][i] || []))];
    const or = list => '(' + list.map(w => /\s/.test(w) ? `"${w}"` : w).join(' OR ') + ')';
    const docs = pick(0), money = pick(1);
    // fwd = לסמן "Forward it" + תווית "חשבוניות"; בלי fwd (מסנן 2) = תווית "חשבוניות בקישור" + "תמיד חשוב"
    return [
        { id: 'f1', title: t('rcp_mail_f1'), q: `${or([...docs, ...money, ...pick(2)])} filename:pdf`, fwd: true },
        { id: 'f2', title: t('rcp_mail_f2'), q: `${or(docs)} ${or(il ? RCP_MAIL_LINK_IL : RCP_MAIL_LINK)} -filename:pdf`, fwd: false },
        { id: 'f3', title: t('rcp_mail_f3'), q: `from:${or(il ? [...RCP_MAIL_FROM_IL, ...RCP_MAIL_FROM] : RCP_MAIL_FROM)} ${or([...docs, ...money])} -filename:pdf`, fwd: true },
    ];
}

async function rcpMailLoad() {
    if (!supabaseClient || !currentUserId) return;
    if (typeof gmlPreload === 'function') gmlPreload();
    const { data, error } = await supabaseClient.from('receipt_inbox').select('*')
        .eq('user_id', currentUserId).order('received_at', { ascending: false }).limit(100);
    rcpMail.items = error ? [] : (data || []);
    await rcpSign(rcpMail.items.map(x => x.file_path).filter(Boolean));
    rcpMailRender();
}
// "Fwd: חשבונית 12" → "חשבונית 12"
function rcpMailSubject(s) { return String(s || '').replace(/^\s*((fwd?|fw|re|tr|wg|aw|rv|enc|res|sv|vs|vb|doorst|השב|הועבר)\s*:\s*)+/i, '').trim(); }
function rcpMailDay(it) { const d = new Date(it.received_at || Date.now()); return rcpDateLabel(getLocalDateString(isNaN(d) ? new Date() : d)); }
// ✉️ הבחירה שלה A (2026-12-19): קופסה אחת במסך הראשי של חשבוניות וקבלות, מעל שלושת העיגולים. הכותרת ״חשבוניות מהמייל״
// פותחת את הכתובת וההוראות; מה שהגיע מחכה מתחתיה לבחירה (לא נשמר לבד), ו״לבית״ / ״לעסק״ שומרים בנגיעה אחת (rcpMailFile)
function rcpMailRender() {
    const n = rcpMail.items.length;
    const box = document.getElementById('rcp-mail-box');
    if (!box) return;
    box.classList.toggle('has-items', !!n);
    // 📥 "חיבור ל-Gmail" (gmail-import.js): מתחת לכותרת - הספירה בזמן שחשבוניות נכנסות, או השורה הזוהרת "חשבוניות חדשות מ-Gmail"
    const gmRow = typeof gmlRowHtml === 'function' ? `<div id="gml-row-slot">${gmlRowHtml()}</div>` : '';
    const head = `<button type="button" class="rcp-inbox-head" onclick="rcpOpenMail()">${RCP_MAIL_SVG}<span class="rcp-inbox-title">${rcpEsc(t('rcp_mail_title'))}</span>${n ? `<span class="rcp-mail-n"><bdi>${n > 99 ? '99+' : n}</bdi></span>` : ''}<svg class="rcp-ic rcp-inbox-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>` + gmRow;
    if (!n) { box.innerHTML = head; return; }
    box.innerHTML = head + `
        <ul class="rcp-mail-list">${rcpMail.items.map(it => {
            const isImg = /^image\//.test(it.file_type || '');
            const url = it.file_path ? (rcpSigned.get(it.file_path) || {}).url : '';
            const thumb = it.file_path
                ? `<button type="button" class="rcp-thumb rcp-mail-thumb${isImg && url ? '' : ' is-icon'}" onclick="rcpMailView('${it.id}')" aria-label="${rcpEsc(t('rcp_open'))}">${isImg && url ? `<img src="${rcpEsc(url)}" alt="" loading="lazy">` : RCP_SVG.doc}</button>`
                : it.body_text
                    // 📝 מייל בלי קובץ שהטקסט שלו נשמר - נגיעה פותחת את הטקסט
                    ? `<button type="button" class="rcp-thumb rcp-mail-thumb is-icon is-text" onclick="rcpMailText('${it.id}')" aria-label="${rcpEsc(t('rcp_mail_text'))}">${RCP_MAIL_SVG}</button>`
                    : `<span class="rcp-thumb rcp-mail-thumb is-icon">${RCP_MAIL_SVG}</span>`;
            const title = rcpMailSubject(it.subject) || it.file_name || it.from_addr || t('rcp_file');
            const meta = [
                it.file_path && it.file_name && it.file_name !== title ? `<bdi>${rcpEsc(it.file_name)}</bdi>` : '',
                it.file_path ? '' : rcpEsc(t(it.body_text ? 'rcp_mail_text' : 'rcp_mail_nofile')),
                rcpEsc(rcpMailDay(it)),
            ].filter(Boolean).join(' · ');
            // ״לבית״ / ״לעסק״ מתחת לנושא (ולא לידו) - כך לנושא יש את כל הרוחב גם בשפות עם מילים ארוכות על הכפתורים.
            // בזמן הקריאה - ״קריאת המסמך…״ במקום הכפתורים
            const acts = rcpMail.busy.has(it.id)
                ? `<span class="rcp-mail-busy" role="status">${typeof SPARK_SVG !== 'undefined' ? SPARK_SVG : ''}<span>${rcpEsc(t('rcp_ai_reading'))}</span></span>`
                : `<span class="rcp-mail-file">${['home', 'business'].map(c => `<button type="button" class="rcp-small-btn is-main" onclick="rcpMailFile('${it.id}', '${c}')">${rcpEsc(t(c === 'home' ? 'rcp_mail_to_home' : 'rcp_mail_to_business'))}</button>`).join('')}</span>`;
            return `<li class="rcp-mail-row${rcpMail.busy.has(it.id) ? ' is-busy' : ''}">${thumb}
                <div class="rcp-mail-text"><span class="rcp-mail-name"><bdi>${rcpEsc(title)}</bdi></span><span class="rcp-mail-meta">${meta}</span>${acts}</div>
                <button type="button" class="btn-delete-slot" onclick="rcpMailDel('${it.id}')" aria-label="${rcpEsc(t('calsh_remove'))}">✕</button>
            </li>`;
        }).join('')}</ul>`;
}
async function rcpMailView(id) {
    const it = rcpMail.items.find(x => x.id === id);
    if (!it || !it.file_path) return;
    await rcpSign([it.file_path]);
    const url = (rcpSigned.get(it.file_path) || {}).url;
    if (!url) { showAppToast(t('receipt_photo_failed'), 'error'); return; }
    if (/^image\//.test(it.file_type || '')) openReceiptViewer('draft', [{ id: 'draft', localUrl: url }]);
    else window.open(url, '_blank', 'noopener');
}
// הטופס הרגיל עם הקובץ מהמייל - כשהנגיעה ב״לבית״ / ״לעסק״ לא יכולה לשמור לבד (אין מה לקרוא, ה-AI לא מצא סכום ותאריך,
// או שנגמרה המכסה): הטופס נפתח במקום שנבחר, עם מה שזוהה. הקובץ לא נמחק אם סוגרים בלי לשמור
function rcpMailAdd(id, cat, fields, banner) {
    const it = rcpMail.items.find(x => x.id === id);
    if (!it) return;
    openAddReceiptModal();
    if (!rcpDraft) return;
    if (cat) rcpDraft.category = cat === 'business' ? 'business' : 'home';
    rcpDraft.fromInbox = { id: it.id, path: it.file_path || null };
    if (it.file_path) rcpDraft.file = { path: it.file_path, name: it.file_name || '', type: it.file_type || '', isNew: false };
    // 📝 בלי קובץ אבל עם הטקסט של המייל: כרטיס "טקסט המייל" בטופס, ו"מילוי אוטומטי מהמסמך" קורא אותו
    else if (it.body_text) rcpDraft.mailText = { id: it.id };
    const subj = rcpMailSubject(it.subject);
    if (subj && !it.file_path) rcpEl('rcp-note').value = subj.slice(0, 500);
    rcpRenderForm();
    if (fields) rcpApplyAi(fields);
    else if (banner) rcpAiBanner(banner);
}
// ״לבית״ / ״לעסק״: נגיעה אחת - ה-AI קורא את המסמך (רק עכשיו, בנגיעה - לא כשהוא מגיע), ואם נמצאו בביטחון סכום, תאריך
// ומטבע - המסמך נשמר מיד ברשימה שנבחרה. אחרת נפתח הטופס במקום הזה עם מה שזוהה, ושום דבר לא נשמר בלי ״שמירה״
async function rcpMailFile(id, cat) {
    const it = rcpMail.items.find(x => x.id === id);
    if (!it || rcpMail.busy.has(id) || !supabaseClient || !currentUserId) return;
    cat = cat === 'business' ? 'business' : 'home';
    const readable = it.file_path ? /^(image\/(jpeg|png|webp|gif)|application\/pdf)$/.test(it.file_type || '') : !!it.body_text;
    if (!RCP_AI_LIVE || !readable) { rcpMailAdd(id, cat); return; }
    const { data: sessionData } = await supabaseClient.auth.getSession();
    const token = sessionData && sessionData.session ? sessionData.session.access_token : null;
    if (!token) { showAppToast(t('error_not_connected'), 'error'); return; }
    rcpMail.busy.add(id);
    rcpMailRender();
    const out = await rcpScan(token, it.file_path ? { path: it.file_path } : { inbox_id: it.id }, 'in');
    rcpMail.busy.delete(id);
    rcpMailRender();
    if (!rcpMail.items.some(x => x.id === id)) return;
    if (out && out.error === 'limit_reached') {
        rcpMailAdd(id, cat, null, out.scope === 'free_lifetime'
            ? t('ai_free_lifetime_limit_toast').replace('{limit}', String(RCP_AI_FREE_LIMIT)).replace('{feature}', t('feature_name_receipt_ai'))
            : t('routine_ai_limit'));
        return;
    }
    if (out && out.error === 'too_many_pages') { rcpMailAdd(id, cat, null, t('rcp_ai_long')); return; }
    const f = out && !out.error ? out.fields : null;
    if (!f) { rcpMailAdd(id, cat, null, t('rcp_ai_none')); return; }
    const payload = rcpMailPayload(it, cat, f);
    if (!payload) { rcpMailAdd(id, cat, f); return; }
    // 👯 בקשתה 2026-12-25 ("שלא יעשה כפילויות"): כבר שמור מסמך עם אותו סכום, מטבע ותאריך - כנראה אותו תשלום (חשבונית
    // וקבלה עליו, או אותה חשבונית שהגיעה פעמיים). שואלים: להסיר מהרשימה / לשמור בכל זאת / חזרה (נשאר ברשימה)
    if (await rcpMailIsDup(payload)) {
        if (!rcpMail.items.some(x => x.id === id)) return;
        const ans = await rcpConfirm({ icon: RCP_SVG.doc, title: t('rcp_dup_q'), text: t('rcp_dup_msg'), yes: t('rcp_dup_remove'), alt: t('rcp_dup_keep'), tone: 'soft' });
        if (ans === true) { rcpMailDone({ id: it.id, path: it.file_path || null }, null); return; }
        if (ans !== 'alt' || !rcpMail.items.some(x => x.id === id)) return;
    }
    const { error } = await supabaseClient.from('receipts').insert({ user_id: currentUserId, username: currentUsername, ...payload });
    if (error) { rcpMailAdd(id, cat, f); return; }
    rcpMailDone({ id: it.id, path: it.file_path || null }, payload.file_path);
    showAppToast(t('rcp_mail_filed').replace('{name}', rcpCatTitle(cat)));
    if (currentReceiptCategory === cat && document.querySelector('#receipts-section .subview-panel.open')) loadReceipts(cat);
}
// מסמך שהתקבל עם אותו סכום, מטבע ותאריך כבר שמור? (בלי קשר לבית / עסק). שגיאה = לא עוצרים את השמירה
async function rcpMailIsDup(p) {
    try {
        const { data, error } = await supabaseClient.from('receipts').select('id').eq('user_id', currentUserId)
            .eq('direction', 'in').eq('receipt_date', p.receipt_date).eq('amount', p.amount).eq('currency', p.currency).limit(1);
        return !error && !!(data && data.length);
    } catch { return false; }
}
// מה שה-AI מצא → שורה לשמירה. בלי סכום, תאריך ומטבע בטוחים - null (ואז הטופס נפתח לבדיקה)
function rcpMailPayload(it, cat, f) {
    const sure = k => f[k] && f[k].value != null && f[k].value !== '' && f[k].sure !== false;
    const total = sure('total') && isFinite(Number(f.total.value)) ? Number(f.total.value) : null;
    const date = sure('date') && /^\d{4}-\d{2}-\d{2}$/.test(String(f.date.value)) ? String(f.date.value) : null;
    let cur = sure('currency') ? String(f.currency.value).trim().toUpperCase() : '';
    if (!(total > 0) || !date || !/^[A-Z]{3}$/.test(cur)) return null;
    const num = k => sure(k) && isFinite(Number(f[k].value)) ? Number(f[k].value) : null;
    const str = (k, max) => sure(k) ? String(f[k].value).trim().slice(0, max) || null : null;
    const type = sure('doc_type') && RCP_TYPES.includes(f.doc_type.value) ? f.doc_type.value : null;
    const subj = rcpMailSubject(it.subject);
    return {
        direction: 'in',
        doc_type: type,
        doc_type_other: type === 'other' && f.doc_type_other && f.doc_type_other.value ? String(f.doc_type_other.value).slice(0, 80) : null,
        party_name: str('party', 200),
        doc_number: str('number', 80),
        receipt_date: date,
        amount: Math.round(total * 100) / 100,
        amount_before_vat: num('net'),
        vat_amount: num('vat'),
        currency: cur.slice(0, 12),
        category: cat,
        tag: null,
        note: subj && !it.file_path ? subj.slice(0, 500) : null,
        file_path: it.file_path || null,
        file_name: it.file_path ? (it.file_name || null) : null,
        file_type: it.file_path ? (it.file_type || null) : null,
        image_url: null,
        warranty_until: null,
        return_until: null,
    };
}
// נשמר מ"הגיעו במייל": השורה יוצאת מהרשימה. הקובץ נשאר רק אם הוא הקובץ של המסמך שנשמר
function rcpMailDone(src, keptPath) {
    if (!src || !supabaseClient) return;
    supabaseClient.from('receipt_inbox').delete().eq('id', src.id).then(() => {}, () => {});
    if (src.path && src.path !== keptPath) supabaseClient.storage.from(RCP_BUCKET).remove([src.path]).catch(() => {});
    rcpMail.items = rcpMail.items.filter(x => x.id !== src.id);
    rcpMailRender();
}
async function rcpMailDel(id) {
    const it = rcpMail.items.find(x => x.id === id);
    if (!it || !supabaseClient) return;
    // שואלים רק כשיש מה לאבד: קובץ, או הטקסט של מייל בלי קובץ
    if (it.file_path || it.body_text) {
        const ok = await rcpConfirm({ icon: RCP_SVG.x, title: t('rcp_mail_del_q'), text: t(it.file_path ? 'rcp_mail_del_msg' : 'rcp_mail_del_text'), yes: t('calsh_remove'), tone: 'soft' });
        if (!ok) return;
    }
    const { error } = await supabaseClient.from('receipt_inbox').delete().eq('id', id);
    if (error) { showAppToast(t('rcp_mail_err'), 'error'); return; }
    if (it.file_path) supabaseClient.storage.from(RCP_BUCKET).remove([it.file_path]).catch(() => {});
    rcpMail.items = rcpMail.items.filter(x => x.id !== id);
    rcpMailRender();
}

// 📝 הטקסט של מייל שהגיע בלי קובץ: חלון קריאה מעל מה שפתוח - גם מעל הטופס, ולכן לא apple-modal (openModal סוגר את
// החלון שמתחת). לכל שורה כיוון משלה (dir="auto"), כך שקבלה בעברית עם שורות באנגלית נקראת נכון; קישורים נפתחים בלשונית חדשה.
// מהרשימה יש גם "הוספה"; מהטופס (fromForm) רק קוראים
async function rcpMailText(id, fromForm) {
    let it = rcpMail.items.find(x => x.id === id);
    if ((!it || !it.body_text) && supabaseClient && currentUserId) {
        const { data } = await supabaseClient.from('receipt_inbox').select('id, subject, from_addr, received_at, body_text')
            .eq('id', id).eq('user_id', currentUserId).maybeSingle();
        if (data) it = data;
    }
    if (!it || !it.body_text) { showAppToast(t('rcp_mail_err'), 'error'); return; }
    rcpMailTextClose();
    const subj = rcpMailSubject(it.subject);
    const meta = [it.from_addr ? `<bdi>${rcpEsc(it.from_addr)}</bdi>` : '', rcpEsc(rcpMailDay(it))].filter(Boolean).join(' · ');
    const lines = String(it.body_text).split('\n').map(l => l.trim() ? `<div dir="auto">${rcpLinkify(l)}</div>` : '<div class="is-gap"></div>').join('');
    const ov = document.createElement('div');
    ov.className = 'rcp-mailtext-ov';
    ov.innerHTML = `<div class="rcp-mailtext" role="dialog" aria-modal="true" aria-labelledby="rcp-mailtext-t">
            <div class="rcp-det-head">
                <h3 id="rcp-mailtext-t"><bdi>${rcpEsc(subj || t('rcp_mail_text'))}</bdi></h3>
                <button type="button" class="rcp-icon-btn" data-a="close" aria-label="${rcpEsc(t('close_btn'))}">${RCP_SVG.x}</button>
            </div>
            ${meta ? `<div class="rcp-mailtext-meta">${meta}</div>` : ''}
            <div class="rcp-mailtext-body" tabindex="0">${lines}</div>
            ${fromForm ? '' : `<div class="rcp-mailtext-file">${['home', 'business'].map(c => `<button type="button" class="btn-primary rcp-mailtext-add" data-a="${c}">${rcpEsc(t(c === 'home' ? 'rcp_mail_to_home' : 'rcp_mail_to_business'))}</button>`).join('')}</div>`}
        </div>`;
    ov.addEventListener('click', e => {
        const a = e.target.closest('[data-a]');
        if (a && (a.dataset.a === 'home' || a.dataset.a === 'business')) { rcpMailTextClose(); rcpMailFile(it.id, a.dataset.a); }
        else if ((a && a.dataset.a === 'close') || e.target === ov) rcpMailTextClose();
    });
    document.addEventListener('keydown', rcpMailTextKey);
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    setTimeout(() => { const b = ov.querySelector('[data-a="close"]'); if (b) b.focus(); }, 30);
}
function rcpMailTextKey(e) { if (e.key === 'Escape') rcpMailTextClose(); }
function rcpMailTextClose() {
    document.querySelectorAll('.rcp-mailtext-ov').forEach(x => x.remove());
    document.removeEventListener('keydown', rcpMailTextKey);
}
// כתובת http(s) בשורה → קישור (סימן פיסוק שצמוד לסוף לא נכנס לקישור); כל השאר טקסט רגיל
function rcpLinkify(line) {
    const s = String(line), out = [];
    let last = 0;
    s.replace(/https?:\/\/[^\s<>"']+/gi, (url, at) => {
        const u = url.replace(/[.,;:!?)\]}»”’״]+$/, '');
        out.push(rcpEsc(s.slice(last, at)), `<a href="${rcpEsc(u)}" target="_blank" rel="noopener noreferrer"><bdi dir="ltr">${rcpEsc(u)}</bdi></a>`);
        last = at + u.length;
        return url;
    });
    out.push(rcpEsc(s.slice(last)));
    return out.join('');
}

// --- החלון: הכתובת, העתקה, העברה אוטומטית (Gmail + Outlook) ו"כתובת חדשה" ---
function rcpMailAddr() { return rcpMail.token ? `${rcpMail.token}@${RCP_MAIL_DOMAIN}` : ''; }
async function rcpOpenMail() {
    if (!supabaseClient || !currentUserId) return;
    if (typeof gmlPreload === 'function') gmlPreload();
    rcpMailSheet('loading');
    openModal('modal-rcp-mail');
    const { data, error } = await supabaseClient.rpc('inbound_address', { p_reset: false });
    if (error || !data || !/^[a-z2-9]{12}$/.test(String(data))) { rcpMailSheet('error'); return; }
    rcpMail.token = String(data);
    await rcpMailCode();
    rcpMailSheet();
}
function rcpCloseMail() {
    clearInterval(rcpMail.poll);
    rcpMail.poll = null;
    closeModal('modal-rcp-mail');
}
// הקוד של Gmail (עד שבוע אחורה). מחזיר true אם השתנה
async function rcpMailCode() {
    const { data } = await supabaseClient.from('inbound_addresses').select('gmail_code, gmail_code_at').eq('user_id', currentUserId).maybeSingle();
    const fresh = data && data.gmail_code && data.gmail_code_at && Date.now() - Date.parse(data.gmail_code_at) < 7 * 86400000 ? String(data.gmail_code) : null;
    const changed = fresh !== rcpMail.code;
    rcpMail.code = fresh;
    return changed;
}
function rcpMailSheet(state) {
    const body = document.getElementById('rcp-mail-body');
    if (!body) return;
    const head = `<div class="rcp-det-head rcp-mail-top">
            <h3 id="rcp-mail-title">${rcpEsc(t('rcp_mail_title'))}</h3>
            <button type="button" class="settings-info-btn" aria-expanded="false" aria-controls="rcp-mail-info" aria-label="${rcpEsc(t('rcp_info_aria'))}" onclick="toggleSettingsInfo(this)">i</button>
            <button type="button" class="rcp-icon-btn" onclick="rcpCloseMail()" aria-label="${rcpEsc(t('close_btn'))}">${RCP_SVG.x}</button>
        </div>
        <p class="settings-info-text rcp-mail-info hidden" id="rcp-mail-info"><span class="rcp-mail-info-lead">${rcpEsc(t('rcp_mail_intro'))}</span>${rcpEsc(t('rcp_mail_info'))}</p>`;
    if (state === 'loading') { body.innerHTML = head + '<p class="rcp-mail-wait" role="status">…</p>'; return; }
    if (state === 'error') { body.innerHTML = head + `<p class="rcp-mail-wait" role="alert">${rcpEsc(t('rcp_mail_err'))}</p>`; return; }
    const open = url => `<a class="rcp-small-btn" href="${url}" target="_blank" rel="noopener">${rcpEsc(t('rcp_open'))}</a>`;
    const copy = (what, main) => `<button type="button" class="rcp-small-btn${main ? ' is-main' : ''}" onclick="rcpMailCopy('${what}')">${rcpEsc(t('calxt_copy'))}</button>`;
    const code = rcpMail.code
        ? `<span class="rcp-mail-code"><bdi>${rcpEsc(rcpMail.code)}</bdi></span>${copy('code')}`
        : `<span class="rcp-mail-wait" role="status">${rcpEsc(t('rcp_mail_wait'))}</span>`;
    // 🪜 ההוראות של Gmail (בקשתה 12-08: "תסביר ממש שלב שלב"): 5 שלבים, ורק אחד פתוח בכל פעם. השמות של Gmail באנגלית
    // במירכאות, ואחריהם הפירוש בשפת האפליקציה. בכל מסנן - מה מסמנים, אחד-אחד
    const line = (key, extra) => `<li><span>${rcpLtrNames(rcpEsc(t(key)))}</span>${extra || ''}</li>`;
    const tick = text => `<li>${RCP_TICK_SVG}<span>${rcpLtrNames(rcpEsc(text))}</span></li>`;
    const label = k => t('rcp_mail_t_label').replace('{label}', t(k));
    const filters = `<div class="rcp-mail-filters">${rcpMailFilters().map(f => `<div class="rcp-mail-filter">
            <div class="rcp-mail-f-head"><span class="rcp-mail-f-title">${rcpEsc(f.title)}</span>${copy(f.id)}</div>
            <code class="rcp-mail-words" dir="ltr" data-q="${f.id}">${rcpEsc(f.q).replace(/(\S*[-:]\S*)/g, '<span class="rcp-nw">$1</span>')}</code>
            <ul class="rcp-mail-ticks">${f.fwd ? tick(t('rcp_mail_t_fwd')) + tick(label('rcp_mail_lbl')) : tick(label('rcp_mail_lbl_link')) + tick(t('rcp_mail_t_imp'))}</ul>
        </div>`).join('')}</div>`;
    // 📱 בטלפון "פתיחה" לא מגיע להגדרה (באפליקציה של Gmail אין אותה, ובדפדפן Gmail נפתח בגרסה בלעדיה - בקשתה 2026-12-12:
    // "שישר יסביר אם זה דרך הנייד"): במקום הכפתור - שזה נעשה במחשב, ואיך בכל זאת בטלפון, עם ״Desktop site״
    const phone = rcpIsPhone();
    const steps = [
        ['rcp_mail_s1', phone
            ? `<li class="rcp-mail-phone"><span>${rcpLtrNames(rcpEsc(t('rcp_mail_s1m')))}</span></li>` + line('rcp_mail_s1n')
            : line('rcp_mail_s1a') + line('rcp_mail_s1b', ` ${open(RCP_MAIL_GMAIL_URL)}`) + line('rcp_mail_s1c'), RCP_GM.s1],
        ['rcp_mail_s2', line('rcp_mail_s2a') + line('rcp_mail_s2e') + line('rcp_mail_s2b') + line('rcp_mail_s2c', ` ${copy('addr')}`) + line('rcp_mail_s2d'), RCP_GM.s2],
        ['rcp_mail_s3', line('rcp_mail_g3', `<span class="rcp-mail-line" id="rcp-mail-code-row">${code}</span>`) + line('rcp_mail_s3b'), RCP_GM.s3],
        // 📮 בקשתה 2026-12-19 ("פה אין הסבר על כל זה... שיהיה היותר ברור"): אחרי האישור Gmail מסמן לפעמים לבד
        // "Forward a copy of incoming mail to" - אז כל הדואר עובר. ציור קטן של המסך של Gmail: איזה עיגול מסמנים, ו-Save Changes
        ['rcp_mail_s4', line('rcp_mail_s4a') + line('rcp_mail_s4b') + line('rcp_mail_s4c'), `<div class="rcp-gm-mock" dir="ltr" aria-hidden="true">
            <span class="rcp-gm-row is-on"><i class="rcp-gm-radio"></i><span>Disable forwarding</span><svg class="rcp-gm-ok" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>
            <span class="rcp-gm-row is-off"><i class="rcp-gm-radio"></i><span>Forward a copy of incoming mail to</span></span>
            <span class="rcp-gm-save">Save Changes</span>
        </div>`],
        ['rcp_mail_s5', line('rcp_mail_s5a') + line('rcp_mail_s5b') + line('rcp_mail_s5c'), RCP_GM.s5 + filters + `<p class="rcp-step-note">${rcpEsc(t('rcp_mail_s5d'))}</p>`],
    ];
    const stepsHtml = steps.map(([title, lines, more], i) => {
        const n = i + 1, done = rcpMail.done.has(n);
        return `<details class="rcp-step${done ? ' is-done' : ''}" data-step="${n}" name="rcp-mail-step"${n === rcpMail.step ? ' open' : ''} ontoggle="rcpStepToggle(this)">
            <summary><span class="rcp-step-n">${done ? RCP_STEP_CHECK : n}</span><span class="rcp-step-t">${rcpEsc(t(title))}</span><svg class="rcp-ic rcp-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary>
            <div class="rcp-step-body"><ul class="rcp-step-list">${lines}</ul>${more || ''}
                <button type="button" class="rcp-small-btn is-main rcp-step-next" onclick="rcpStepNext(${n})">${rcpEsc(t(n === steps.length ? 'rcp_mail_finish' : 'rcp_mail_next'))}</button></div>
        </details>`;
    }).join('');
    // ✉️ המשפט "מגדירים פעם אחת ב-Gmail..." גר בשורה הראשונה של ה-i שלמעלה (בקשתה 12-09: שיישאר, בקטן), ולא בכרטיס שנעלם.
    // 📥 מעל הכתובת: "חיבור ל-Gmail" (gmail-import.js) - למי שיש לו אותו
    const addr = `
        <div class="rcp-mail-addr"><span class="rcp-mail-email" dir="ltr">${rcpEsc(rcpMailAddr()).replace('@', '@<wbr>')}</span>${copy('addr', true)}</div>
        <details class="rcp-mail-auto"${rcpMail.autoOpen ? ' open' : ''} ontoggle="rcpMailAutoToggle(this)">
            <summary>${RCP_MAIL_SVG}<span>${rcpEsc(t('rcp_mail_auto'))}</span></summary>
            <p class="rcp-mail-keep">${rcpEsc(t('rcp_mail_keep'))}</p>
            <div class="rcp-steps">${stepsHtml}</div>
            ${rcpMailHelpHtml(line)}
            <p class="rcp-mail-outlook"><span>${rcpEsc(t('rcp_mail_outlook'))}</span> ${open(RCP_MAIL_OUTLOOK_URL)}</p>
        </details>
        <button type="button" class="rcp-mail-new" onclick="rcpMailNew()">${rcpEsc(t('rcp_mail_new'))}</button>`;
    // 🗂️ בקשתה 2026-12-25: כש-Gmail מחובר - הכתובת וההוראות מתקפלות לשורה אחת קטנה וסגורה, שאומרת למי היא
    // (אין Gmail: Outlook, iCloud, Yahoo...)
    const folded = typeof gmlAvailable === 'function' && gmlAvailable() && typeof gmlState === 'function' && !!gmlState();
    body.innerHTML = head + (typeof gmlCardHtml === 'function' ? gmlCardHtml() : '') + (folded
        ? `<details class="rcp-mail-other"${rcpMail.otherOpen ? ' open' : ''} ontoggle="rcpMail.otherOpen = this.open">
            <summary>${RCP_MAIL_SVG}<span class="rcp-mail-other-t"><span class="rcp-mail-other-h">${rcpEsc(t('rcp_mail_other'))}</span><span class="rcp-mail-other-s">${rcpEsc(t('rcp_mail_other_s'))}</span></span></summary>
            <div class="rcp-mail-other-body">${addr}</div>
        </details>`
        : addr);
}
// 📮 2026-12-23 (בקשתה: "כמו שרשמת לא עושים"): כשהכתובת כבר נוספה פעם ולא אושרה, ב-Gmail אין כפתור הוספה אלא רשימה עם
// הכתובת - s2e אומר להסיר אותה מהרשימה ולהוסיף מחדש, ו-h1/h3 מפנים לשם
// 🛟 "יש שגיאה? מה עושים" (בקשתה 2026-12-20: "ולרשום אם יש שגיאה מה אפשר לעשות"): נלחץ "Save Changes" לפני שהכתובת
// נוספה (= "Invalid forwarding address"), חלון "Proceed" שנחסם, קוד שלא מגיע - ודרך בלי שום הגדרה: פשוט להעביר חשבונית
function rcpMailHelpHtml(line) {
    return `<details class="rcp-mail-help">
            <summary><span>${rcpEsc(t('rcp_mail_help'))}</span><svg class="rcp-ic rcp-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary>
            <ul class="rcp-step-list">${line('rcp_mail_h1') + line('rcp_mail_h5') + line('rcp_mail_h2') + line('rcp_mail_h3') + line('rcp_mail_h4')}${typeof gmlAvailable === 'function' && gmlAvailable() ? line('rcp_mail_h6') : ''}</ul>
        </details>`;
}
// טלפון = מסך מגע קטן (טאבלט מקבל את Gmail המלא בדפדפן, ולכן נשאר עם ההוראות הרגילות)
function rcpIsPhone() {
    try {
        const touch = matchMedia('(pointer: coarse)').matches;
        return touch && Math.min(screen.width || 9999, screen.height || 9999) < 600;
    } catch { return false; }
}
// ↔️ בעברית, בערבית ובאורדו: שם אנגלי של כפתור ב-Gmail, עם המירכאות שלו, הוא יחידה אחת משמאל לימין. אחרת, כשהשורה
// נשברת באמצע השם, המירכאות נראות הפוכות. הזוגות נקראים לפי הסדר (בעברית אותו סימן פותח וסוגר)
const RCP_QUOTE_PAIRS = { '״': '״', '«': '»', '“': '”' };
function rcpLtrNames(html) {
    if (!/^(he|ar|ur)$/.test(currentLang)) return html;
    let out = '', i = 0;
    while (i < html.length) {
        const c = html[i], close = RCP_QUOTE_PAIRS[c];
        const j = close ? html.indexOf(close, i + 1) : -1;
        if (j < 0) { out += c; i++; continue; }
        const inner = html.slice(i + 1, j);
        out += /[A-Za-z]/.test(inner) && !/[֐-ۿ]/.test(inner) ? `<span class="rcp-q" dir="ltr">${c}${inner}${close}</span>` : c + inner + close;
        i = j + 1;
    }
    return out;
}
// --- 🪜 שלב אחד פתוח בכל פעם: פותחים ביד (הכותרת או "לשלב הבא"), והשלב שהיה פתוח נסגר לבד ---
function rcpStepToggle(el) {
    if (!el.open) { if (Number(el.dataset.step) === rcpMail.step && !el.parentElement.querySelector('.rcp-step[open]')) rcpMail.step = 0; return; }
    rcpMail.step = Number(el.dataset.step) || 1;
    el.parentElement.querySelectorAll('.rcp-step[open]').forEach(d => { if (d !== el) d.open = false; });
}
function rcpStepNext(n) {
    const wrap = document.querySelector('#rcp-mail-body .rcp-steps');
    if (!wrap) return;
    rcpMail.done.add(n);
    const cur = wrap.querySelector(`.rcp-step[data-step="${n}"]`);
    if (cur) { cur.classList.add('is-done'); cur.querySelector('.rcp-step-n').innerHTML = RCP_STEP_CHECK; }
    const next = wrap.querySelector(`.rcp-step[data-step="${n + 1}"]`);
    if (next) {
        next.open = true;
        if (cur) cur.open = false;
        rcpMail.step = n + 1;
        rcpMailScrollTo(next);
        return;
    }
    // "סיום": הכול נסגר, ומילה טובה
    if (cur) cur.open = false;
    rcpMail.step = 0;
    showAppToast(t('rcp_mail_done_toast'));
    const auto = wrap.closest('.rcp-mail-auto');
    if (auto) rcpMailScrollTo(auto);
}
// גלילה בתוך החלון בלבד (לא של כל מסגרת האפליקציה), כך שהשלב יתחיל בראש החלון
function rcpMailScrollTo(el) {
    const box = el && el.closest('.modal-sheet');
    if (!box) return;
    setTimeout(() => {
        const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 10;
        box.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }, 30);
}
function rcpMailAutoToggle(el) {
    rcpMail.autoOpen = el.open;
    clearInterval(rcpMail.poll);
    rcpMail.poll = null;
    if (!el.open || rcpMail.code) return;
    let ticks = 0;
    rcpMail.poll = setInterval(async () => {
        const modal = document.getElementById('modal-rcp-mail');
        if (++ticks > 120 || !modal || !modal.classList.contains('open')) { clearInterval(rcpMail.poll); rcpMail.poll = null; return; }
        if (await rcpMailCode() && rcpMail.code) {
            clearInterval(rcpMail.poll);
            rcpMail.poll = null;
            const row = document.getElementById('rcp-mail-code-row');
            if (row) row.innerHTML = `<span class="rcp-mail-code"><bdi>${rcpEsc(rcpMail.code)}</bdi></span><button type="button" class="rcp-small-btn" onclick="rcpMailCopy('code')">${rcpEsc(t('calxt_copy'))}</button>`;
        }
    }, 5000);
}
async function rcpMailCopy(what) {
    const f = /^f[123]$/.test(what) ? rcpMailFilters().find(x => x.id === what) : null;
    const text = what === 'code' ? rcpMail.code : f ? f.q : rcpMailAddr();
    if (!text) return;
    try { await navigator.clipboard.writeText(text); showAppToast(t('calxt_copied')); }
    catch (e) {
        // בלי הרשאה ללוח: הטקסט מסומן, אפשר להעתיק ידנית
        const el = document.querySelector(what === 'code' ? '.rcp-mail-code' : f ? `.rcp-mail-words[data-q="${what}"]` : '.rcp-mail-email');
        if (el) { const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    }
}
async function rcpMailNew() {
    const ok = await rcpConfirm({ icon: RCP_MAIL_SVG, title: t('rcp_mail_new_q'), text: t('rcp_mail_new_msg'), yes: t('rcp_mail_new'), tone: 'main' });
    if (!ok) return;
    const { data, error } = await supabaseClient.rpc('inbound_address', { p_reset: true });
    if (error || !data || !/^[a-z2-9]{12}$/.test(String(data))) { showAppToast(t('rcp_mail_err'), 'error'); return; }
    rcpMail.token = String(data);
    rcpMail.code = null;
    rcpMailSheet();
    showAppToast(t('rcp_mail_new_done'));
}

// =================== סיכום וייצוא ===================
let rcpExp = { mode: 'year', year: '', from: '', to: '', dir: 'all', cat: 'all', rows: [] };
function openReceiptsTotalModal() { openReceiptsExport(null); }
async function openReceiptsExport(cat) {
    if (!supabaseClient || !currentUserId) return;
    const { data } = await supabaseClient.from('receipts').select('*').eq('user_id', currentUserId)
        .order('receipt_date', { ascending: true }).order('created_at', { ascending: true });
    const rows = data || [];
    const years = rcpYears(rows);
    const thisYear = String(new Date().getFullYear());
    rcpExp = { mode: 'year', year: years.includes(thisYear) || !years.length ? thisYear : years[0], from: '', to: '', dir: 'all', cat: cat || 'all', rows };
    const fromEl = rcpEl('rcp-exp-from'), toEl = rcpEl('rcp-exp-to');
    if (fromEl) { fromEl.value = `${rcpExp.year}-01-01`; updateDateFieldDisplay('rcp-exp-from'); }
    if (toEl) { toEl.value = getLocalDateString(); updateDateFieldDisplay('rcp-exp-to'); }
    rcpRenderExport();
    openModal('modal-receipts-export');
}
function rcpExpSet(kind, value) { rcpExp[kind] = value; rcpRenderExport(); }
function rcpExpRange() {
    if (rcpExp.mode === 'year') return [`${rcpExp.year}-01-01`, `${rcpExp.year}-12-31`];
    let a = rcpEl('rcp-exp-from').value || '0000-01-01', b = rcpEl('rcp-exp-to').value || '9999-12-31';
    if (a > b) [a, b] = [b, a];
    return [a, b];
}
function rcpExpRows() {
    const [a, b] = rcpExpRange();
    return rcpExp.rows.filter(r => r.receipt_date >= a && r.receipt_date <= b
        && (rcpExp.dir === 'all' || (r.direction || 'in') === rcpExp.dir)
        && (rcpExp.cat === 'all' || r.category === rcpExp.cat));
}
function rcpRenderExport() {
    if (!rcpEl('rcp-exp-summary')) return;
    const chip = (kind, value, label) => `<button type="button" class="rcp-chip${String(rcpExp[kind]) === String(value) ? ' is-on' : ''}" aria-pressed="${String(rcpExp[kind]) === String(value)}" onclick="rcpExpSet('${kind}','${value}')">${label}</button>`;
    const years = rcpYears(rcpExp.rows);
    if (!years.includes(rcpExp.year)) years.unshift(rcpExp.year);
    years.sort((a, b) => b.localeCompare(a));
    rcpEl('rcp-exp-years').innerHTML = years.map(y => chip('year', y, `<bdi>${y}</bdi>`)).join('');
    document.querySelectorAll('#rcp-exp-mode [data-mode]').forEach(b => { const on = b.dataset.mode === rcpExp.mode; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); });
    rcpEl('rcp-exp-years').classList.toggle('hidden', rcpExp.mode !== 'year');
    rcpEl('rcp-exp-range').classList.toggle('hidden', rcpExp.mode !== 'range');
    rcpEl('rcp-exp-dir').innerHTML = chip('dir', 'all', rcpEsc(t('rcp_f_all'))) + chip('dir', 'in', RCP_SVG.in + rcpEsc(t('rcp_dir_in'))) + chip('dir', 'out', RCP_SVG.out + rcpEsc(t('rcp_dir_out')));
    rcpEl('rcp-exp-cat').innerHTML = chip('cat', 'all', rcpEsc(t('rcp_f_all'))) + chip('cat', 'home', rcpEsc(t('rcp_cat_home'))) + chip('cat', 'business', rcpEsc(t('rcp_cat_business')));
    const rows = rcpExpRows();
    const sums = dir => {
        const act = rows.filter(r => (r.direction || 'in') === dir && !rcpIsCanceled(r));
        const by = {};
        act.forEach(r => { const c = String(r.currency || 'ILS'); by[c] = (by[c] || 0) + (Number(r.amount) || 0); });
        const curs = Object.keys(by).sort((a, b) => (a === 'ILS' ? -1 : b === 'ILS' ? 1 : a.localeCompare(b)));
        return { n: act.length, lines: curs.map(c => rcpMoney(by[c], c)) };
    };
    const line = (dir, s) => `<div class="rcp-sum-row"><span class="rcp-badge is-${dir}">${RCP_SVG[dir]}${rcpEsc(rcpDirLabel(dir))}</span><span class="rcp-sum-n">${rcpEsc(t('rcp_docs_count').replace('{n}', s.n))}</span><span class="rcp-sum-amt">${s.lines.length ? s.lines.map((l, i) => `<bdi class="${i ? 'is-more' : ''}">${rcpEsc(l)}</bdi>`).join('') : '—'}</span></div>`;
    const canceled = rows.filter(rcpIsCanceled).length;
    const sIn = sums('in'), sOut = sums('out');
    const [a, b] = rcpExpRange();
    const periodLabel = rcpExp.mode === 'year' ? rcpExp.year : `${rcpDateLabel(a)} – ${rcpDateLabel(b)}`;
    rcpEl('rcp-exp-summary').innerHTML = rows.length ? `
        <div class="rcp-sum-head"><h4><bdi>${rcpEsc(periodLabel)}</bdi>${rcpExp.cat !== 'all' ? ` · ${rcpEsc(rcpCatLabel(rcpExp.cat))}` : ''}</h4><span class="rcp-sum-n">${rcpEsc(t('rcp_docs_count').replace('{n}', rows.length))}</span></div>
        ${rcpExp.dir !== 'out' ? line('in', sIn) : ''}
        ${rcpExp.dir !== 'in' ? line('out', sOut) : ''}
        ${canceled ? `<div class="rcp-sum-row"><span class="rcp-badge is-canceled">${rcpEsc(t('rcp_canceled'))}</span><span class="rcp-sum-n">${rcpEsc(t('rcp_docs_count').replace('{n}', canceled))}</span><span class="rcp-sum-amt is-muted">—</span></div>` : ''}`
        : `<p class="rcp-sum-empty">${rcpEsc(t('rcp_export_empty'))}</p>`;
    rcpEl('rcp-exp-zip').disabled = !rows.length;
    rcpEl('rcp-exp-pdf').disabled = !rows.length;
}

// --- קובץ הסיכום: 13 העמודות בסדר שביקשה, UTF-8 עם BOM. בעברית/אנגלית פסיק ונקודה עשרונית; בשפות עם פסיק עשרוני - ; ופסיק ---
function rcpCsvSep() {
    let decComma = false;
    try { decComma = (1.5).toLocaleString(currentLang).includes(','); } catch (e) {}
    return decComma ? { sep: ';', dec: ',' } : { sep: ',', dec: '.' };
}
function rcpCsv(rows, fileNames) {
    const { sep, dec } = rcpCsvSep();
    const num = n => n == null || !isFinite(Number(n)) ? '' : rcpNumStr(n).replace('.', dec);
    const cell = (v, isNum) => {
        let s = v == null ? '' : String(v);
        if (!isNum && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
        return /["\r\n]/.test(s) || s.includes(sep) || /^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const head = ['rcp_csv_date', 'rcp_csv_dir', 'rcp_csv_type', 'rcp_csv_party', 'rcp_csv_number', 'rcp_csv_net', 'rcp_csv_vat', 'rcp_csv_total', 'rcp_csv_cur', 'rcp_csv_tag', 'rcp_csv_note', 'rcp_csv_status', 'rcp_csv_file'].map(k => cell(t(k)));
    const lines = [head.join(sep)];
    rows.forEach((r, i) => {
        lines.push([
            cell(String(r.receipt_date || '').slice(0, 10)),
            cell(rcpDirLabel(r.direction)),
            cell(rcpTypeLabel(r)),
            cell((r.party_name || r.title || '').trim()),
            cell(r.doc_number || ''),
            cell(num(r.amount_before_vat), true),
            cell(num(r.vat_amount), true),
            cell(num(r.amount), true),
            cell(String(r.currency || 'ILS')),
            cell(rcpCatLabel(r.category) + (r.tag ? ' · ' + r.tag : '')),
            cell(r.note || ''),
            cell(t(rcpIsCanceled(r) ? 'rcp_canceled' : 'rcp_status_active')),
            cell(fileNames[i] || ''),
        ].join(sep));
    });
    return '﻿' + lines.join('\r\n') + '\r\n';
}

// --- ZIP בלי ספרייה: "store" (בלי דחיסה - צילומים ו-PDF כבר דחוסים), שמות ASCII, CRC32 ---
const RCP_CRC = (() => { const tb = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; tb[n] = c >>> 0; } return tb; })();
function rcpCrc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = RCP_CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function rcpZip(files) {
    const enc = new TextEncoder();
    const now = new Date();
    const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const parts = [], central = [];
    let offset = 0;
    files.forEach(f => {
        const name = enc.encode(f.name);
        const data = f.data;
        const crc = rcpCrc32(data);
        const lh = new DataView(new ArrayBuffer(30));
        lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
        lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true); lh.setUint32(14, crc, true);
        lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
        parts.push(new Uint8Array(lh.buffer), name, data);
        const ch = new DataView(new ArrayBuffer(46));
        ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
        ch.setUint16(12, dosTime, true); ch.setUint16(14, dosDate, true); ch.setUint32(16, crc, true);
        ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true);
        ch.setUint16(30, 0, true); ch.setUint16(32, 0, true); ch.setUint16(34, 0, true); ch.setUint16(36, 0, true); ch.setUint32(38, 0, true); ch.setUint32(42, offset, true);
        central.push(new Uint8Array(ch.buffer), name);
        offset += 30 + name.length + data.length;
    });
    const cdSize = central.reduce((a, p) => a + p.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
}
function rcpExpNames() {
    const [a, b] = rcpExpRange();
    const period = rcpExp.mode === 'year' ? rcpExp.year : `${a}_${b}`;
    const cat = rcpExp.cat === 'all' ? 'all' : rcpExp.cat;
    const dir = rcpExp.dir === 'in' ? '_received' : rcpExp.dir === 'out' ? '_issued' : '';
    return { zip: `NOT10_${period}_${cat}${dir}.zip`, csv: `summary_${period}.csv`, pdfTitle: period };
}
function rcpZipFileName(r, i) {
    if (!rcpHasFile(r)) return '';
    const num = String(r.doc_number || '').normalize('NFKD').replace(/[^A-Za-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'no-number';
    return `${String(i + 1).padStart(3, '0')}_${String(r.receipt_date).slice(0, 10)}_${rcpIsOut(r) ? 'issued' : 'received'}_${num}.${rcpExt(rcpFileType(r), r.file_name)}`;
}
async function rcpExportZip() {
    const rows = rcpExpRows();
    if (!rows.length) { showAppToast(t('rcp_export_empty'), 'error'); return; }
    const btn = rcpEl('rcp-exp-zip');
    if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); }
    showAppToast(t('rcp_zip_making'));
    try {
        const names = rows.map(rcpZipFileName);
        await rcpSign(rows.map(r => r.file_path).filter(Boolean));
        const files = [];
        let missing = 0;
        for (let i = 0; i < rows.length; i++) {
            if (!names[i]) continue;
            try {
                const url = rcpUrlNow(rows[i]) || await rcpUrl(rows[i]);
                const res = await fetch(url);
                if (!res.ok) throw new Error('fetch');
                files.push({ name: names[i], data: new Uint8Array(await res.arrayBuffer()) });
            } catch (e) { missing++; names[i] = ''; }
        }
        const n = rcpExpNames();
        files.unshift({ name: n.csv, data: new TextEncoder().encode(rcpCsv(rows, names)) });
        const zip = new File([rcpZip(files)], n.zip, { type: 'application/zip' });
        if (missing) showAppToast(t('rcp_zip_missing').replace('{n}', missing), 'error');
        const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        try {
            if (coarse && navigator.canShare && navigator.canShare({ files: [zip] })) { await navigator.share({ files: [zip], title: n.zip }); return; }
        } catch (e) { if (e && e.name === 'AbortError') return; }
        saveFileToDevice(zip);
        showAppToast(t('rcp_zip_done'));
    } catch (e) {
        showAppToast(t('settings_export_data_failed'), 'error');
    } finally {
        if (btn) { btn.disabled = false; btn.removeAttribute('aria-busy'); }
    }
}

// --- PDF מסודר (כמו קודם: חלון הדפסה עם HTML אמיתי), עכשיו לפי הסינון של הייצוא ---
async function rcpExportPdf() {
    const rows = rcpExpRows();
    if (!rows.length) { showAppToast(t('rcp_export_empty'), 'error'); return; }
    const printWindow = window.open('', '_blank');
    if (!printWindow) { showAppToast(t('settings_export_data_failed'), 'error'); return; }
    await rcpSign(rows.map(r => r.file_path).filter(Boolean));
    const isRtl = document.documentElement.dir === 'rtl';
    const esc = rcpEsc;
    const n = rcpExpNames();
    const sub = [n.pdfTitle, rcpExp.cat !== 'all' ? rcpCatLabel(rcpExp.cat) : '', rcpExp.dir !== 'all' ? rcpDirLabel(rcpExp.dir) : ''].filter(Boolean).join(' · ');
    const entries = rows.map(r => {
        const img = rcpIsImage(r) ? rcpUrlNow(r) : '';
        const meta = [rcpDateLabel(r.receipt_date), rcpTypeLabel(r), r.doc_number || '', rcpDirLabel(r.direction), r.tag || ''].filter(Boolean).map(esc).join(' · ');
        return `<div class="entry${rcpIsCanceled(r) ? ' canceled' : ''}">
            ${img ? `<img class="entry-img" src="${esc(img)}" alt="">` : ''}
            <div class="entry-text">
                <div class="entry-main">${esc(rcpName(r))}${rcpIsCanceled(r) ? ` <span class="tag">${esc(t('rcp_canceled'))}</span>` : ''}</div>
                <div class="entry-sub">${meta}</div>
                ${r.note ? `<div class="entry-sub">${esc(r.note)}</div>` : ''}
            </div>
            <div class="entry-value">${esc(rcpMoney(r.amount, r.currency))}</div>
        </div>`;
    }).join('');
    printWindow.document.write(`<!DOCTYPE html><html dir="${isRtl ? 'rtl' : 'ltr'}" lang="${esc(currentLang)}"><head><meta charset="utf-8"><title>NOT10.ai - ${esc(sub)}</title>
<style>
    body { font-family: 'Segoe UI', Arial, Tahoma, sans-serif; padding: 32px; color: #2b2438; background: #fff; }
    .header-banner { text-align: center; margin-bottom: 26px; }
    h1 { color: #a855f7; margin: 0; font-size: 2rem; letter-spacing: 1px; }
    .sub { color: #918da3; font-size: 0.9rem; margin-top: 4px; }
    .entry { display: flex; align-items: center; gap: 14px; background: linear-gradient(135deg, #fdf3ff, #fff0f7); border: 1px solid #f3d9f7; border-radius: 12px; padding: 12px 16px; margin-bottom: 10px; break-inside: avoid; }
    .entry.canceled { opacity: .6; }
    .entry.canceled .entry-value { text-decoration: line-through; }
    .entry-img { width: 64px; height: 64px; object-fit: cover; border-radius: 8px; flex-shrink: 0; }
    .entry-text { flex: 1; min-width: 0; }
    .entry-main { font-weight: 700; color: #3a2e4d; font-size: 0.95rem; }
    .entry-sub { color: #918da3; font-size: 0.8rem; margin-top: 2px; overflow-wrap: anywhere; }
    .entry-value { font-weight: 700; color: #a855f7; white-space: nowrap; unicode-bidi: isolate; }
    .tag { font-size: .72rem; font-weight: 700; color: #7c6a99; border: 1px solid #c9bde0; border-radius: 999px; padding: 1px 8px; }
    @media print { body { padding: 10px; } }
</style>
</head><body><div class="header-banner"><h1>NOT10.ai</h1><p class="sub">${esc(sub)}</p></div>${entries}</body></html>`);
    printWindow.document.close();
    setTimeout(() => { try { printWindow.focus(); printWindow.print(); } catch (err) {} }, 600);
}
// הכפתור הישן ב-HTML (📄 בכותרת הרשימה) - עכשיו פותח את סיכום וייצוא של הקטגוריה
function exportReceiptsCategoryPdf(category) { openReceiptsExport(category || currentReceiptCategory); }

// --- שדות הטופס: נגיעה בשדה מסומן מורידה את הסימון; מע"מ מחושב תוך כדי הקלדה ---
document.addEventListener('input', e => {
    const id = e.target && e.target.id;
    if (!id || !rcpDraft || !e.target.closest('#modal-add-receipt')) return;
    if (RCP_VAT_IDS.includes(id)) rcpVatInput(id);
    rcpFieldTouched(id);
});
document.addEventListener('change', e => {
    const id = e.target && e.target.id;
    if (id === 'receipt-date-input' && rcpDraft) { rcpDraft.dateTouched = true; rcpFieldTouched(id); rcpKeepFollowDate(); }
    if ((id === 'rcp-exp-from' || id === 'rcp-exp-to') && document.getElementById('modal-receipts-export')?.classList.contains('open')) rcpRenderExport();
});

// =================== 📤 שיתוף מאפליקציה אחרת (אנדרואיד, כשהאפליקציה מותקנת במסך הבית) ===================
// manifest.json share_target → sw.js שומר את הקבצים רגע במטמון של המכשיר ופותח את האפליקציה עם ?share=<id>.
// כאן: "לאן לשמור?" - "הוצאות לבית" / "מסמכי העסק" פותחים את הטופס הרגיל עם הקובץ (שום דבר לא נשמר בלי "שמירה"),
// ולצילום אחד גם "אירוע ביומן" (כמו "מילוי מתמונה"). עד 5 קבצים - אחרי כל "שמירה" נפתח הבא
const RCP_SHARE_CACHE = 'not10-share-v1';
const RCP_SHARE_MAX = 5;
let rcpShare = null;   // { files: File[], cat, busy, thumb }
const RCP_SHARE_IC = {
    home: '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.5 12 4.5l8.5 7"/><path d="M6 10v9.5h12V10"/><path d="M10.2 19.5v-5h3.6v5"/></svg>',
    business: '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="3.5" width="13" height="17" rx="1.6"/><path d="M9 7.5h1.4M13.6 7.5H15M9 11h1.4M13.6 11H15M9 14.5h1.4M13.6 14.5H15M10.5 20.5v-3h3v3"/></svg>',
    cal: '<svg class="rcp-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.2"/><path d="M3.5 9.5h17M8 3v4M16 3v4M8 13.5h2M14 13.5h2M8 17h2"/></svg>',
};
async function rcpShareCheck() {
    let params;
    try { params = new URLSearchParams(location.search); } catch { return; }
    const id = params.get('share');
    if (!id) return;
    // רענון של הדף לא ישאל שוב
    try { params.delete('share'); history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params : '') + location.hash); } catch { /* לא חשוב */ }
    let files = [];
    if (/^[a-z0-9]{4,40}$/.test(id) && id !== 'fail' && 'caches' in window) {
        try {
            const cache = await caches.open(RCP_SHARE_CACHE);
            const keys = (await cache.keys()).filter(r => r.url.includes(`/share-target/${id}/`))
                .sort((a, b) => a.url.localeCompare(b.url, 'en', { numeric: true }));
            for (const k of keys) {
                const res = await cache.match(k);
                if (!res) continue;
                const blob = await res.blob();
                let name = '';
                try { name = decodeURIComponent(res.headers.get('X-File-Name') || ''); } catch { /* שם לא תקין */ }
                files.push(new File([blob], name || 'document', { type: blob.type || res.headers.get('Content-Type') || '' }));
            }
            await Promise.all(keys.map(k => cache.delete(k)));
        } catch { files = []; }
    }
    const usable = files.filter(f => f.size > 0 && (/^image\//.test(f.type) || f.type === 'application/pdf')).slice(0, RCP_SHARE_MAX);
    if (!usable.length) { showAppToast(t(files.length ? 'rcp_file_type' : 'rcp_share_fail'), 'error', 5000); return; }
    rcpShareEnd();
    rcpShare = { files: usable, cat: null, busy: false, thumb: null };
    rcpShareSheet();
}
function rcpShareSheet() {
    const body = document.getElementById('rcp-share-body');
    if (!body || !rcpShare) return;
    const files = rcpShare.files, f = files[0], one = files.length === 1;
    const isImg = /^image\//.test(f.type);
    if (isImg && !rcpShare.thumb) rcpShare.thumb = URL.createObjectURL(f);
    const name = one ? (f.name || t('rcp_file')) : t('rcp_share_count').replace('{n}', Number(files.length).toLocaleString(currentLang));
    const opt = (fn, ic, key) => `<button type="button" class="rcp-share-opt" onclick="${fn}"><span class="rcp-share-opt-ic">${ic}</span><span class="rcp-share-opt-t">${rcpEsc(t(key))}</span></button>`;
    body.innerHTML = `<div class="rcp-det-head">
            <h3 id="rcp-share-title">${rcpEsc(t('rcp_share_title'))}</h3>
            <button type="button" class="rcp-icon-btn" onclick="rcpShareClose()" aria-label="${rcpEsc(t('close_btn'))}">${RCP_SVG.x}</button>
        </div>
        <div class="rcp-share-file">
            ${rcpShare.thumb ? `<img class="rcp-share-thumb" src="${rcpShare.thumb}" alt="">` : `<span class="rcp-share-doc">${RCP_SVG.doc}</span>`}
            <span class="rcp-share-name"><bdi>${rcpEsc(name).replace(/([_-])/g, '$1<wbr>')}</bdi></span>
        </div>
        <div class="rcp-share-opts">
            ${opt("rcpShareTo('home')", RCP_SHARE_IC.home, 'receipt_category_home')}
            ${opt("rcpShareTo('business')", RCP_SHARE_IC.business, 'receipt_category_business')}
            ${one && isImg ? opt('rcpShareCal()', RCP_SHARE_IC.cal, 'rcp_share_cal') : ''}
        </div>`;
    openModal('modal-rcp-share');
}
async function rcpShareTo(cat) {
    if (!rcpShare || rcpShare.busy) return;
    rcpShare.busy = true;
    rcpShare.cat = cat === 'business' ? 'business' : 'home';
    closeModal('modal-rcp-share');
    if (typeof navigateFromMenu === 'function') navigateFromMenu('receipts-section');
    openReceiptCategory(rcpShare.cat);
    await rcpShareNext();
}
async function rcpShareNext() {
    const s = rcpShare;
    if (!s || !s.files.length) { rcpShareEnd(); return; }
    const file = s.files.shift();
    openAddReceiptModal();
    if (!rcpDraft || rcpShare !== s) return;
    rcpDraft.category = s.cat || rcpDraft.category;
    rcpDraft.fromShare = true;
    rcpRenderForm();
    await rcpAttachFile(file);
}
function rcpShareEnd() {
    if (rcpShare && rcpShare.thumb) { try { URL.revokeObjectURL(rcpShare.thumb); } catch { /* כבר שוחרר */ } }
    rcpShare = null;
}
function rcpShareClose() { closeModal('modal-rcp-share'); rcpShareEnd(); }
// צילום אחד → "אירוע ביומן": חלון של אירוע חדש, והתמונה נקראת בדיוק כמו ב"מילוי מתמונה" (calendar-details.js)
function rcpShareCal() {
    if (!rcpShare || rcpShare.busy) return;
    const file = rcpShare.files[0];
    rcpShare.busy = true;
    closeModal('modal-rcp-share');
    rcpShareEnd();
    if (!file || typeof openAddEventForDate !== 'function' || typeof calxPhotoPicked !== 'function') return;
    openAddEventForDate(getLocalDateString());
    if (typeof setCalendarEventKind === 'function') setCalendarEventKind('event');
    calxPhotoPicked({ files: [file], value: '' });
}
