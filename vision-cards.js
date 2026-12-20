// ============================================================================================================
// 🃏 "הקלף של היום" (2026-12-14, הבחירות שלה: 16 + 19–24, 74, 76) - לוח החזון כחפיסת קלפים, ב"בשבילי" של "היעדים שלי", לכולם.
// פעם בשבוע בוחרים נושא (6 נושאים, או נושא אחר שכותבים), וכל הקלפים של אותו שבוע ממנו. על קלף: מילים, תמונה, או שניהם.
// כל קלף נשמר ב"החפיסה שלי", ואפשר להעביר אותו בנגיעה ל"היום שלי".
// שורה ב-my_center_tasks (task_type 'card'): content = המילים (או השאלה, כשיש רק תמונה), work = { c, n, q, i, d, nt, p, th, r, td }
//   c  הנושא (self / thanks / energy / attract / become / love / own)     n  השם של נושא אחר     q  השאלה כמו שהייתה     i  המספר שלה
//   d  היום     nt  בלי מילים     p / th / r  התמונה, הקטנה, והיחס (התיקייה הפרטית calendar-files)     td  היום שבו נוסף ל"היום שלי"
//   tu  היום האחרון שלו ב"היום שלי" (9999-12-31 = עד שמורידים; בלי tu - רק ביום td)
// ב"היום שלי" הקלף מופיע בלשונית "הכל" כקלף קטן (vcMyDayEl) - לא משימה ביומן (בקשתה 2026-12-15)
// הנושא של השבוע: weekwise_vc_week_{u} = { w: תחילת השבוע, c, n } - מסונכרן לכל המכשירים (sync-prefs.js)
// ============================================================================================================

const VC_CATS = ['self', 'thanks', 'energy', 'attract', 'become', 'love'];
const VC_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const VC_BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7"/></svg>';
const VC_DECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="8" y="4" width="12" height="16" rx="3"/><path d="M4.5 8v8.5A3 3 0 0 0 6 19"/></svg>';
let vcItems = [];
let vcLoadedFor = null;
let vcS = null;         // מה שפתוח עכשיו: { view, cat, name, order, at, txt, file, pic, item, filter, ownOn, busy }
let vcDraft = null;     // קלף שהתחילו ולא נשמר: נשאר עד שנשמר, גם אם סגרו באמצע

const vcEsc = s => escapeHtmlForReport(s == null ? '' : String(s));
const vcW = it => (it && it.work && typeof it.work === 'object' ? it.work : {});
// התמונות של הקלפים דרך keep.js - אם הקובץ עוד לא נטען (חיבור איטי, Sentry 2026-12-15: "keepFill is not defined") הקלף מופיע בלי התמונה ולא נשבר
const vcFill = el => { if (typeof keepFill === 'function') keepFill(el); };
const vcImg = (p, alt) => (typeof keepImg === 'function' ? keepImg(p, alt) : '');
const vcCatName = (c, n) => (c === 'own' ? String(n || '') : t('vc_c_' + c));
const vcQuestions = c => t('vc_q_' + c).split('\n').map(s => s.trim()).filter(Boolean);
const vcText = it => (vcW(it).nt ? '' : String((it && it.content) || ''));
const vcTodayItems = () => { const d = getLocalDateString(); return vcItems.filter(it => vcW(it).d === d); };

// ---------- הנושא של השבוע ----------
function vcWeekStart() {
    const d = getLocalDateString(), first = typeof calPrefs !== 'undefined' && calPrefs ? Number(calPrefs.firstDay) || 0 : 0;
    return addDaysToDateStr(d, -((new Date(d + 'T00:00:00').getDay() - first + 7) % 7));
}
const vcWeekKey = () => `weekwise_vc_week_${currentUserId}`;
function vcWeek() {
    try {
        const o = JSON.parse(localStorage.getItem(vcWeekKey()) || 'null');
        // השבוע נספר מיום השבוע הראשון שבהגדרות: אם הוא השתנה באמצע - הנושא נשאר עד שעוברים 7 ימים
        return o && o.w && o.w <= getLocalDateString() && addDaysToDateStr(o.w, 7) > vcWeekStart() && (VC_CATS.includes(o.c) || (o.c === 'own' && o.n)) ? o : null;
    } catch { return null; }
}
function vcSetWeek(c, n) { try { localStorage.setItem(vcWeekKey(), JSON.stringify(c === 'own' ? { w: vcWeekStart(), c, n } : { w: vcWeekStart(), c })); } catch {} }
// הקלפים של הנושא לפי הסדר: קודם מה שעוד לא נענה (ממשיך מיום ליום), ואחריו מה שנענה הכי מזמן
function vcOrder(c) {
    const qs = vcQuestions(c), n = qs.length, last = new Map();
    vcItems.forEach(it => { const w = vcW(it); if (w.c === c && (!last.has(w.i) || last.get(w.i) < w.d)) last.set(w.i, w.d || ''); });
    const start = Math.floor(Date.parse(getLocalDateString() + 'T12:00:00Z') / 86400000) % n;
    return qs.map((_, k) => (start + k) % n).sort((a, b) => String(last.get(a) || '').localeCompare(String(last.get(b) || '')));
}

// ---------- מהחשבון ----------
async function vcLoad(force) {
    if (!supabaseClient || !currentUserId) return false;
    if (!force && vcLoadedFor === currentUserId) return true;
    const uid = currentUserId;
    const { data, error } = await supabaseClient.from('my_center_tasks').select('id, content, created_at, work').eq('user_id', uid).eq('task_type', 'card').eq('is_deleted', false).order('created_at', { ascending: false }).limit(1000);
    if (error || uid !== currentUserId) return false;
    if (vcLoadedFor !== uid) vcDraft = null;
    vcItems = data || [];
    vcLoadedFor = uid;
    return true;
}
// השורה ב"בשבילי": מה שנכתב היום, ואם עוד לא - הנושא של השבוע
async function vcRow() {
    const sub = document.getElementById('gv-me-sub-card');
    if (!sub || !currentUserId) return;
    const paint = () => {
        const it = vcLoadedFor === currentUserId ? vcTodayItems()[0] : null, wk = vcWeek();
        sub.textContent = it ? `✓ ${vcCut(vcText(it) || vcW(it).q, 60)}` : wk ? vcCatName(wk.c, wk.n) : '';
    };
    paint();
    if (vcLoadedFor !== currentUserId && await vcLoad()) paint();
}
function vcCut(s, n) { const x = String(s || '').replace(/\s+/g, ' ').trim(); if (x.length <= n) return x; const c = x.slice(0, n); return c.slice(0, Math.max(c.lastIndexOf(' '), n - 20)) + '…'; }

// ---------- המסך ----------
// view: 'deck' = החפיסה, ועם id - הקלף עצמו (מהחיפוש). בלי כלום: הקלף של היום, או הבחירה של השבוע
async function openVisionCards(view, id) {
    if (!supabaseClient || !currentUserId) { showAppToast(t('error_not_connected'), 'error'); return; }
    closeVisionCards(true);
    const layer = document.createElement('div');
    layer.id = 'vc-layer';
    layer.className = 'chg-layer vc-layer';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('aria-label', t('vc_title'));
    layer.tabIndex = -1;
    layer.innerHTML = '<div class="chg-sheet vc-sheet"></div>';
    layer.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); vcBack(); } });
    layer.addEventListener('click', vcClick);
    (document.querySelector('.phone-wrapper') || document.body).appendChild(layer);
    layer.focus({ preventScroll: true });
    if (!await vcLoad(true) && vcLoadedFor !== currentUserId) { closeVisionCards(); showAppToast(t('nm_save_error'), 'error'); return; }
    if (!layer.isConnected) return;
    vcS = { filter: 'all' };
    const today = vcTodayItems()[0];
    const found = id && vcItems.find(x => x.id === id);
    if (found) vcGo('item', found);
    else if (view === 'deck') vcGo('deck');
    else if (today && !vcDraft) vcGo('saved', today);
    else if (vcWeek()) vcGo('card');
    else vcGo('pick');
}
function closeVisionCards(quiet) {
    const layer = document.getElementById('vc-layer');
    if (!layer) return;
    vcKeepDraft();
    if (vcS && vcS.url) URL.revokeObjectURL(vcS.url);
    layer.remove();
    vcS = null;
    if (!quiet) vcRow();
}
function vcKeepDraft() {
    if (!vcS || vcS.view !== 'card' || vcS.item) return;
    vcDraft = vcS.txt.trim() || vcS.file ? { c: vcS.cat, n: vcS.name, i: vcS.order[vcS.at], txt: vcS.txt, file: vcS.file } : null;
}
function vcBack() {
    if (!vcS) { closeVisionCards(); return; }
    if (vcS.view === 'edit') vcGo('item', vcS.item);
    else if (vcS.view === 'item') vcGo('deck');
    else if (vcS.view === 'deck' && vcS.from) vcGo(vcS.from, vcS.fromItem);
    else if (vcS.view === 'pick' && vcWeek()) vcGo('card');
    else closeVisionCards();
}
function vcGo(view, item) {
    const s = vcS;
    if (s.view === 'card') vcKeepDraft();
    if (view === 'deck' && (s.view === 'card' || s.view === 'saved')) { s.from = s.view; s.fromItem = s.item || null; }
    s.view = view;
    s.item = view === 'card' ? null : item || null;
    s.busy = false;
    s.howLong = false; s.forOther = false;
    if (view === 'card') {
        const d = vcDraft, wk = vcWeek();
        s.cat = d ? d.c : wk.c; s.name = d ? d.n : wk.n;
        s.order = vcOrder(s.cat);
        s.at = d ? Math.max(0, s.order.indexOf(d.i)) : 0;
        s.txt = d ? d.txt : ''; s.file = d ? d.file : null; s.dropPic = false;
    }
    if (view === 'edit') { s.txt = vcText(s.item); s.file = null; s.dropPic = false; }
    vcRender();
    const sheet = document.querySelector('#vc-layer .vc-sheet');
    if (sheet) sheet.scrollTop = 0;
}
// הקלף עצמו: נושא, שאלה, מילים ותמונה. front = בתוך החפיסה (עם שני קלפים מציצים מאחור)
function vcCardHtml(c, n, q, body, back) {
    return `<div class="vc-deck${back ? ' is-deck' : ''}" data-c="${c}">${back ? '<i aria-hidden="true"></i><i aria-hidden="true"></i>' : ''}<div class="vc-card">
        ${body.pick ? `<button type="button" class="vc-cat" data-vc="pick" aria-label="${vcEsc(`${vcCatName(c, n)} – ${t('vc_change')}`)}"><span dir="auto">${vcEsc(vcCatName(c, n))}</span>${VC_BACK}</button>` : `<span class="vc-cat" dir="auto">${vcEsc(vcCatName(c, n))}</span>`}
        <b class="vc-q" dir="auto">${vcEsc(q)}</b>${body.html}</div></div>`;
}
function vcPicHtml(s) {
    const w = vcW(s.item), old = s.item && w.p && !s.dropPic && !s.file;
    if (s.url) { URL.revokeObjectURL(s.url); s.url = ''; }
    if (s.file) s.url = URL.createObjectURL(s.file);
    return s.file || old ? `<div class="vc-pic">${s.file ? `<img src="${s.url}" alt="${vcEsc(t('vc_title'))}">` : vcImg(w.p, t('vc_title'))}<button type="button" class="vc-pic-x" data-vc="nopic" aria-label="${vcEsc(t('recipe_scan_remove_photo'))}" title="${vcEsc(t('recipe_scan_remove_photo'))}">${VC_X}</button></div>`
        : `<button type="button" class="vc-add-pic" data-vc="pic">${KEEP_CAM_SVG}<span>${vcEsc(t('nm_photo_add'))}</span></button>`;
}
const vcWriteHtml = s => `<textarea class="vc-in" rows="3" maxlength="600" dir="auto" placeholder="${vcEsc(t('vc_write'))}" aria-label="${vcEsc(t('vc_write'))}">${vcEsc(s.txt)}</textarea><div class="vc-pic-slot">${vcPicHtml(s)}</div>`;
// קלף שנשמר: המילים והתמונה שלו
function vcShown(it) {
    const w = vcW(it);
    return `${w.p ? `<div class="vc-pic" style="--kr:${Math.min(1.5, Math.max(.4, Number(w.r) || 1))}">${vcImg(w.p, t('vc_title'))}</div>` : ''}${vcText(it) ? `<p class="vc-txt" dir="auto">${vcEsc(vcText(it))}</p>` : ''}`;
}
function vcRender() {
    const sheet = document.querySelector('#vc-layer .vc-sheet'), s = vcS;
    if (!sheet || !s) return;
    const deckBtn = (s.view === 'card' || s.view === 'saved') && vcItems.length ? `<button type="button" class="vc-deck-btn" data-vc="deck">${VC_DECK}<span>${vcEsc(t('vc_deck'))}</span></button>` : '<span></span>';
    const back = ['edit', 'item'].includes(s.view) || (s.view === 'deck' && s.from) || (s.view === 'pick' && vcWeek());
    const top = `<div class="chg-top">${back ? `<button type="button" class="chg-icon-btn" data-act="back" data-vc="back" aria-label="${vcEsc(t('gv_back'))}">${VC_BACK}</button>` : deckBtn}<button type="button" class="chg-icon-btn" data-vc="close" aria-label="${vcEsc(t('close_btn'))}">${VC_X}</button></div>`;
    const title = x => `<h2 class="vc-title">${vcEsc(x)}</h2>`;
    let html = '';
    if (s.view === 'pick') {
        const wk = vcWeek();
        const tile = c => `<button type="button" class="vc-tile${wk && wk.c === c ? ' is-on' : ''}" data-c="${c}" data-vc="cat" aria-pressed="${!!(wk && wk.c === c)}"><span>${vcEsc(vcCatName(c))}</span></button>`;
        const ownOn = s.ownOn || (wk && wk.c === 'own');
        html = `${title(t('vc_pick'))}<div class="vc-tiles">${VC_CATS.map(tile).join('')}<button type="button" class="vc-tile is-own${ownOn ? ' is-on' : ''}" data-c="own" data-vc="own" aria-expanded="${!!ownOn}"><span>${vcEsc(t('nm_other'))}</span></button></div>
            ${ownOn ? `<form class="vc-own"><input type="text" class="wk2-in" maxlength="40" dir="auto" autocomplete="off" value="${vcEsc(wk && wk.c === 'own' ? wk.n : '')}" placeholder="${vcEsc(t('vc_own_ph'))}" aria-label="${vcEsc(t('vc_own_ph'))}"><button type="submit" class="chg-next">${vcEsc(t('save_generic'))}</button></form>` : ''}`;
    } else if (s.view === 'card') {
        const qs = vcQuestions(s.cat);
        html = `${title(t('vc_title'))}${vcCardHtml(s.cat, s.name, qs[s.order[s.at]], { pick: true, html: vcWriteHtml(s) }, true)}<span class="vc-gap"></span>
            <button type="button" class="chg-next" data-vc="save">${vcEsc(t('save_generic'))}</button><button type="button" class="vc-soft" data-vc="next">${vcEsc(t('vc_another'))}</button>`;
    } else if (s.view === 'saved') {
        const it = s.item, w = vcW(it);
        html = `${title(s.fresh ? t('vc_saved') : t('vc_title'))}${vcCardHtml(w.c, w.n, w.q, { html: vcShown(it) }, true)}<span class="vc-gap"></span>
            ${vcTodayHtml(it, s)}
            <div class="vc-acts"><button type="button" class="vc-soft" data-vc="more">${vcEsc(t('vc_more'))}</button>${s.fresh ? `<button type="button" class="vc-soft" data-vc="close">${vcEsc(t('shop_again_done'))}</button>` : ''}</div>`;
        s.fresh = false;
    } else if (s.view === 'deck') {
        const cats = VC_CATS.filter(c => vcItems.some(it => vcW(it).c === c)), own = [...new Set(vcItems.filter(it => vcW(it).c === 'own').map(it => vcW(it).n))];
        const keys = cats.map(c => [c, vcCatName(c)]).concat(own.map(n => ['own:' + n, n]));
        if (!keys.some(k => k[0] === s.filter)) s.filter = 'all';
        const chip = (k, l) => `<button type="button" class="wk2-chip${s.filter === k ? ' is-on' : ''}" data-vc="filter" data-k="${vcEsc(k)}" aria-pressed="${s.filter === k}"><span dir="auto">${vcEsc(l)}</span></button>`;
        const rows = vcItems.filter(it => { const w = vcW(it); return s.filter === 'all' || s.filter === (w.c === 'own' ? 'own:' + w.n : w.c); });
        html = `${title(t('vc_deck'))}${keys.length > 1 ? `<div class="wk2-chips vc-chips">${chip('all', t('myday_filter_all'))}${keys.map(k => chip(k[0], k[1])).join('')}</div>` : ''}
            ${rows.length ? `<ul class="vc-list">${rows.map(it => { const w = vcW(it); return `<li><button type="button" class="vc-mini" data-c="${vcEsc(w.c)}" data-vc="item" data-id="${vcEsc(it.id)}">${w.th ? vcImg(w.th, t('vc_title')) : ''}<span class="vc-mini-t"><b dir="auto">${vcEsc(vcCut(vcText(it) || w.q, 110))}</b><small><span dir="auto">${vcEsc(vcCatName(w.c, w.n))}</span><span>${vcEsc(vcDay(w.d))}</span></small></span></button></li>`; }).join('')}</ul>` : `<p class="vc-empty">${vcEsc(t('vc_empty'))}</p>`}`;
    } else if (s.view === 'item') {
        const it = s.item, w = vcW(it);
        html = `${title(vcDay(w.d))}${vcCardHtml(w.c, w.n, w.q, { html: vcShown(it) })}<span class="vc-gap"></span>
            ${vcTodayHtml(it, s)}
            <div class="vc-acts"><button type="button" class="vc-soft" data-vc="edit">${vcEsc(t('edit_btn'))}</button><button type="button" class="vc-soft" data-vc="del">${vcEsc(t('workout_delete_btn'))}</button></div>`;
    } else if (s.view === 'edit') {
        const w = vcW(s.item);
        html = `${title(t('edit_btn'))}${vcCardHtml(w.c, w.n, w.q, { html: vcWriteHtml(s) })}<span class="vc-gap"></span><button type="button" class="chg-next" data-vc="save">${vcEsc(t('save_generic'))}</button>`;
    }
    sheet.innerHTML = top + html;
    const ta = sheet.querySelector('.vc-in');
    if (ta) ta.addEventListener('input', () => { s.txt = ta.value; });
    const forOwn = sheet.querySelector('.vc-for-own');
    if (forOwn) forOwn.addEventListener('submit', e => {
        e.preventDefault();
        const inp = forOwn.querySelector('input'), n = Math.round(Number(inp.value));
        if (!(n >= 1 && n <= 365)) { inp.focus(); return; }
        vcToday(forOwn.querySelector('button'), n);
    });
    const own = sheet.querySelector('.vc-own');
    if (own) {
        own.addEventListener('submit', e => { e.preventDefault(); const n = own.querySelector('input').value.replace(/\s+/g, ' ').trim(); if (!n) { own.querySelector('input').focus(); return; } vcSetWeek('own', n); vcDraft = null; s.ownOn = false; vcGo('card'); });
        if (s.ownOn && s.focusOwn) { s.focusOwn = false; own.querySelector('input').focus(); }
    }
    vcFill(sheet);
}
function vcDay(d) {
    const today = getLocalDateString();
    if (d === today) return t('nm_today');
    return d ? keepDay(d + 'T12:00:00') : '';
}
function vcClick(e) {
    const b = e.target.closest('[data-vc]'), s = vcS;
    if (!b || !s || b.disabled || s.busy) return;
    const a = b.dataset.vc;
    if (a === 'close') closeVisionCards();
    else if (a === 'back') vcBack();
    else if (a === 'pick') vcGo('pick');
    else if (a === 'cat') { if (!vcWeek() || vcWeek().c !== b.dataset.c) vcDraft = null; vcSetWeek(b.dataset.c); s.ownOn = false; vcGo('card'); }
    else if (a === 'own') { s.ownOn = !s.ownOn; s.focusOwn = s.ownOn; vcRender(); }
    else if (a === 'deck') vcGo('deck');
    else if (a === 'filter') { s.filter = b.dataset.k; vcRender(); }
    else if (a === 'item') { const it = vcItems.find(x => String(x.id) === b.dataset.id); if (it) vcGo('item', it); }
    else if (a === 'edit') vcGo('edit', s.item);
    else if (a === 'next') { s.at = (s.at + 1) % s.order.length; vcFlip(); }
    else if (a === 'more') { if (vcWeek()) vcGo('card'); else vcGo('pick'); }
    else if (a === 'pic') keepPick(f => { if (vcS !== s) return; s.file = f; s.dropPic = false; vcPaintPic(); });
    else if (a === 'nopic') { if (s.file) s.file = null; else s.dropPic = true; vcPaintPic(); }
    else if (a === 'save') vcSave(b);
    else if (a === 'today') { s.howLong = true; vcRender(); const f = document.querySelector('#vc-layer .vc-for'); if (f) f.scrollIntoView({ block: 'nearest' }); }
    else if (a === 'for') vcToday(b, Number(b.dataset.n) || 0);
    else if (a === 'forother') { s.forOther = !s.forOther; vcRender(); const inp = document.querySelector('#vc-layer .vc-for-own input'); if (inp) { inp.focus(); inp.scrollIntoView({ block: 'nearest' }); } }
    else if (a === 'off') vcOff(b);
    else if (a === 'del') showDangerConfirm(t('nm_delete_confirm_title'), t('nm_delete_confirm_msg'), () => vcDelete(s.item));
}
function vcPaintPic() { const slot = document.querySelector('#vc-layer .vc-pic-slot'); if (slot) { slot.innerHTML = vcPicHtml(vcS); vcFill(slot); } }
// קלף אחר: הקלף שלמעלה מחליק הצידה, והבא נשאר במקומו. המילים שכבר נכתבו נשארות
function vcFlip() {
    const card = document.querySelector('#vc-layer .vc-card');
    const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    vcRender();
    const now = document.querySelector('#vc-layer .vc-card');
    if (!card || !now || still) return;
    const ghost = card.cloneNode(true);
    ghost.classList.add('is-out'); ghost.setAttribute('aria-hidden', 'true');
    ghost.querySelectorAll('textarea, button').forEach(x => { x.tabIndex = -1; });
    now.parentElement.appendChild(ghost);
    ghost.addEventListener('animationend', () => ghost.remove());
    setTimeout(() => ghost.remove(), 600);
}

// ---------- שמירה, "היום שלי" ומחיקה ----------
async function vcUpload(file) {
    const big = await keepShrink(file, 1600, 0.82), small = await keepShrink(file, 480, 0.8);
    const base = `${currentUserId}/card-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const p = base + '.jpg', th = base + '-t.jpg', box = supabaseClient.storage.from(KEEP_BUCKET);
    const up = (path, blob) => box.upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
    const [a, b] = await Promise.all([up(p, big.blob), up(th, small.blob)]);
    if (a.error || b.error) { box.remove([p, th]); return null; }
    return { p, th, r: await keepRatio(small.blob) };
}
const vcDropFiles = w => { if (w && w.p) supabaseClient.storage.from(KEEP_BUCKET).remove([w.p, w.th].filter(Boolean)).catch(() => {}); };
async function vcSave(btn) {
    const s = vcS, it = s.item, w0 = vcW(it), txt = s.txt.replace(/[ \t]+\n/g, '\n').trim().slice(0, 600);
    if (!txt && !s.file && !(w0.p && !s.dropPic)) { const ta = document.querySelector('#vc-layer .vc-in'); if (ta) ta.focus(); return; }
    s.busy = true; btn.setAttribute('aria-busy', 'true'); btn.classList.add('is-busy');
    let row = null;
    try {
        const pic = s.file ? await vcUpload(s.file) : null;
        if (!s.file || pic) {
            const q = it ? w0.q : vcQuestions(s.cat)[s.order[s.at]];
            const work = it ? { ...w0 } : { c: s.cat, q, i: s.order[s.at], d: getLocalDateString() };
            if (!it && s.cat === 'own') work.n = s.name;
            if (pic || s.dropPic) { delete work.p; delete work.th; delete work.r; }
            if (pic) Object.assign(work, pic);
            if (txt) delete work.nt; else work.nt = 1;
            const vals = { content: txt || q, work };
            const sb = supabaseClient.from('my_center_tasks');
            const { data, error } = it ? await sb.update({ ...vals, content_updated_at: new Date().toISOString() }).eq('id', it.id).eq('user_id', currentUserId).select('id, content, created_at, work').single()
                : await sb.insert({ user_id: currentUserId, username: currentUsername, task_type: 'card', is_completed: false, ...vals }).select('id, content, created_at, work').single();
            if (error || !data) { if (pic) vcDropFiles(pic); } else { row = data; if (it && (pic || s.dropPic)) vcDropFiles(w0); }
        }
    } catch (e) { console.error('card save', e); }
    if (vcS !== s) { if (row && !it) { vcItems.unshift(row); vcDraft = null; } vcRow(); return; }
    s.busy = false; btn.removeAttribute('aria-busy'); btn.classList.remove('is-busy');
    if (!row) { showAppToast(t('nm_save_error'), 'error'); return; }
    if (it) { Object.assign(it, row); vcGo('item', it); vcDayRefresh(it); return; }
    vcItems.unshift(row);
    vcDraft = null; s.view = ''; s.fresh = true;
    vcGo('saved', row);
    const deck = document.querySelector('#vc-layer .vc-deck');
    if (deck && typeof spawnGentleConfettiBurst === 'function') spawnGentleConfettiBurst(deck, 26, undefined, undefined, ['#f4c95d', '#ffd1dc', '#c9a2ff', '#ffffff']);
}
// ⏳ כמה זמן הקלף נשאר ב"היום שלי" (בקשתה 2026-12-15: "לכמה זמן או רק להיום? או לשאול את המשתמש"): בנגיעה ב"להוסיף" שואלים -
// רק היום / שבוע / חודש / עד שאוריד / אחר (מספר ימים). td = היום שבו נוסף, tu = היום האחרון (VC_ALWAYS = עד שמורידים).
// קלף שנוסף לפני כן (רק td) - רק באותו יום
const VC_ALWAYS = '9999-12-31';
const VC_FOR = [[1, 'nm_swap_today'], [7, 'chg_len_1w'], [30, 'chg_len_1m'], [0, 'vc_for_always']];
const vcUntil = w => (w.td ? w.tu || w.td : '');
const vcOnToday = w => { const d = getLocalDateString(); return !!w.td && w.td <= d && vcUntil(w) >= d; };
function vcTodayHtml(it, s) {
    const w = vcW(it);
    if (!vcText(it) && !w.p) return '';
    if (vcOnToday(w)) {
        const u = vcUntil(w), d = getLocalDateString();
        const when = u === VC_ALWAYS ? t('vc_for_always') : u === d ? t('nm_swap_today') : t('vc_on_until').replace('{date}', keepDay(u + 'T12:00:00'));
        return `<div class="vc-on"><span class="vc-on-t"><b>✓ ${vcEsc(t('bag_task_today_on'))}</b><small>${vcEsc(when)}</small></span><button type="button" class="vc-soft vc-off" data-vc="off">${vcEsc(t('vc_off'))}</button></div>`;
    }
    if (!s.howLong) return `<button type="button" class="chg-next" data-vc="today">${vcEsc(t('bag_task_today_aria'))}</button>`;
    return `<div class="vc-for" role="group" aria-label="${vcEsc(t('nm_swap_how_long'))}"><b class="vc-for-q">${vcEsc(t('nm_swap_how_long'))}</b>
        <div class="wk2-chips vc-for-chips">${VC_FOR.map(([n, k]) => `<button type="button" class="wk2-chip" data-vc="for" data-n="${n}">${vcEsc(t(k))}</button>`).join('')}<button type="button" class="wk2-chip${s.forOther ? ' is-on' : ''}" data-vc="forother" aria-expanded="${!!s.forOther}">${vcEsc(t('nm_other'))}</button></div>
        ${s.forOther ? `<form class="vc-for-own"><input type="number" class="wk2-in" min="1" max="365" step="1" inputmode="numeric" placeholder="${vcEsc(t('calendar_event_unit_days'))}" aria-label="${vcEsc(t('calendar_event_unit_days'))}"><button type="submit" class="chg-next">${vcEsc(t('save_generic'))}</button></form>` : ''}</div>`;
}
async function vcToday(btn, days) {
    const it = vcS.item, s = vcS, d = getLocalDateString();
    btn.disabled = true;
    const work = { ...vcW(it), td: d, tu: days > 0 ? addDaysToDateStr(d, days - 1) : VC_ALWAYS };
    const { error } = await supabaseClient.from('my_center_tasks').update({ work }).eq('id', it.id).eq('user_id', currentUserId);
    if (error) { btn.disabled = false; showAppToast(t('nm_save_error'), 'error'); return; }
    it.work = work;
    if (typeof loadTodayTasks === 'function') loadTodayTasks();
    showAppToast(t('bag_task_today_toast'));
    if (vcS === s && s.item === it) { s.howLong = false; s.forOther = false; vcRender(); }
}
async function vcOff(btn) {
    const it = vcS.item, s = vcS;
    btn.disabled = true;
    const { td, tu, ...work } = vcW(it);
    const { error } = await supabaseClient.from('my_center_tasks').update({ work }).eq('id', it.id).eq('user_id', currentUserId);
    if (error) { btn.disabled = false; showAppToast(t('nm_save_error'), 'error'); return; }
    it.work = work;
    if (typeof loadTodayTasks === 'function') loadTodayTasks();
    if (vcS === s && s.item === it) vcRender();
}
async function vcDelete(it) {
    const { error } = await supabaseClient.from('my_center_tasks').delete().eq('id', it.id).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    vcDropFiles(vcW(it));
    vcItems = vcItems.filter(x => x !== it);
    vcDayRefresh(it);
    if (vcS) { if (vcS.fromItem === it) { vcS.from = null; vcS.fromItem = null; } vcGo('deck'); }
}
// ---------- 🃏 ב"היום שלי" (בקשתה 2026-12-15: "קלף עם השאלה והתשובה בקטן, בצורת קלף, בטאב הכל") ----------
// הקלפים שנוספו להיום - קלף קטן בצבע של הנושא: השאלה למעלה, ומתחתיה מה שנכתב (או התמונה). לא משימה: בלי ✓ ולא נספר.
// נגיעה פותחת את הקלף מעל "היום שלי"; ✕ סוגרים וחוזרים לשם. renderMyDayTimeline (home.js) מצייר, loadTodayTasks טוען (vcLoadDay) -
// בכל טעינה מהחשבון, רק הקלפים של היום, כך שקלף שנוסף במכשיר אחר מופיע גם כאן
let vcDayItems = [], vcDayFor = '';
async function vcLoadDay() {
    if (!supabaseClient || !currentUserId) return;
    const uid = currentUserId, d = getLocalDateString();
    // מה שעוד בתוקף היום (tu), וגם קלף ישן שנוסף היום בלי tu
    const q = () => supabaseClient.from('my_center_tasks').select('id, content, created_at, work').eq('user_id', uid).eq('task_type', 'card').eq('is_deleted', false);
    const [a, b] = await Promise.all([q().gte('work->>tu', d), q().eq('work->>td', d)]);
    if (a.error || b.error || uid !== currentUserId) return;
    const seen = new Set();
    vcDayItems = [...(a.data || []), ...(b.data || [])].filter(it => !seen.has(it.id) && seen.add(it.id) && vcOnToday(vcW(it)))
        .sort((x, y) => String(vcW(x).td).localeCompare(String(vcW(y).td)) || String(x.created_at).localeCompare(String(y.created_at)));
    vcDayFor = uid + '|' + d;
}
// קלף שנמצא ב"היום שלי" ונערך / נמחק - "היום שלי" מצטייר מחדש
function vcDayRefresh(it) { if (vcOnToday(vcW(it)) && typeof loadTodayTasks === 'function') loadTodayTasks(); }
// 🃏 כמה קלפים = חפיסה שמעבירים בה (בקשתה 2026-12-20: "אם אפשר לשים ביום שלי כמה קלפים? שיהיה אפשר לעבור ביניהם - לערוך אותם
// רק בעריכה ממש בצד אבל שיהיה יותר נראות להסתכל יותר"): קלף אחד גדול בכל פעם, עם התמונה הגדולה והמילים. מחליקים הצידה או
// נוגעים בקלף - עוברים לקלף הבא (ובסוף חוזרים לראשון); הנקודות למטה מראות איפה נמצאים. העריכה רק בעיפרון הקטן בצד הקלף.
// הקלף שהיה פתוח נשמר (vcDayCur) - כשהרשימה מצטיירת מחדש לא קופצים להתחלה
let vcDayCur = '';
const VC_PEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 20h4L18.5 9.5a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>';
function vcMyDayEl() {
    const d = getLocalDateString();
    const list = vcDayFor === currentUserId + '|' + d ? vcDayItems.filter(it => vcOnToday(vcW(it))) : [];
    if (!list.length) return null;
    const n = list.length;
    const box = document.createElement('div');
    box.className = 'vc-day-list' + (n > 1 ? ' is-many' : '');
    const cards = list.map((it, i) => {
        const w = vcW(it), txt = vcText(it);
        const pic = w.p || w.th;
        return `<div class="vc-day${pic ? ' has-pic' : ''}" data-c="${vcEsc(w.c)}" data-id="${vcEsc(it.id)}" role="group" aria-label="${vcEsc(t('vc_title'))} ${i + 1} / ${n}"${n > 1 ? ' tabindex="0"' : ''}>`
            + (pic ? `<div class="vc-day-pic" style="--kr:${Math.min(1.5, Math.max(.4, Number(w.r) || 1))}">${vcImg(pic, t('vc_title'))}</div>` : '')
            + `<span class="vc-day-t"><small dir="auto">${vcEsc(w.q)}</small>${txt ? `<b dir="auto">${vcEsc(vcCut(txt, 220))}</b>` : ''}</span>`
            + `<button type="button" class="vc-day-edit" data-vc-edit aria-label="${vcEsc(t('edit_btn'))}" title="${vcEsc(t('edit_btn'))}">${VC_PEN}</button></div>`;
    }).join('');
    box.innerHTML = `<div class="vc-day-track">${cards}</div>`
        + (n > 1 ? `<div class="vc-day-dots" aria-hidden="true">${list.map((it, i) => `<i data-i="${i}"></i>`).join('')}</div>` : '');
    const track = box.firstElementChild;
    const els = [...track.children];
    const idx = () => Math.min(n - 1, Math.max(0, Math.round(Math.abs(track.scrollLeft) / Math.max(1, track.clientWidth))));
    const paint = () => { const k = idx(); vcDayCur = list[k].id; box.querySelectorAll('.vc-day-dots i').forEach((x, i) => x.classList.toggle('is-on', i === k)); };
    // לפי המיקום על המסך - עובד גם מימין לשמאל (שם scrollLeft שלילי)
    const go = (k, smooth) => {
        const el = els[(k + n) % n];
        if (!el) return;
        const a = el.getBoundingClientRect(), b = track.getBoundingClientRect();
        track.scrollTo({ left: track.scrollLeft + (a.left - b.left) - (b.width - a.width) / 2, behavior: smooth ? 'smooth' : 'auto' });
    };
    let raf = 0;
    track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); }, { passive: true });
    box.addEventListener('click', e => {
        const ed = e.target.closest('[data-vc-edit]');
        if (ed) { e.stopPropagation(); openVisionCards('deck', ed.closest('.vc-day').dataset.id); return; }
        if (n > 1 && e.target.closest('.vc-day')) { go(idx() + 1, true); return; }
        const dot = e.target.closest('.vc-day-dots i');
        if (dot) go(Number(dot.dataset.i), true);
    });
    box.addEventListener('keydown', e => {
        if (n < 2 || !e.target.classList.contains('vc-day')) return;
        const rtl = getComputedStyle(track).direction === 'rtl';
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(idx() + ((e.key === 'ArrowLeft') !== rtl ? 1 : -1), true); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(idx() + 1, true); }
    });
    vcFill(box);
    // אחרי שהחפיסה בפנים - חוזרים לקלף שהיה פתוח
    requestAnimationFrame(() => { if (!box.isConnected) return; const k = Math.max(0, list.findIndex(it => it.id === vcDayCur)); go(k, false); paint(); });
    return box;
}
document.getElementById('gv-pane-me')?.addEventListener('click', e => { if (e.target.closest('[data-vc-open]')) openVisionCards(); });
