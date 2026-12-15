// ============================================================================================================
// 💗 "אהבתי, שמרתי" (2026-12-14, השם והמראה לפי הבחירות שלה: 50 + 69)
// מצלמים שלט, בית יפה או משהו לזכור - מהעוזר או מהדף - והכול נשמר במקום אחד: תמונות, ומילים שהוצאו מתמונה כפתק צבעוני.
// אפשר לקבל תזכורת ביום ושעה, לצרף ליעד (קיים או חדש, שנכתב באותו רגע), להתקשר / להעתיק / לשתף.
// שורה ב-my_center_tasks (task_type 'photo'): content = השם, work = { k, p, th, r, txt, goal, ev, at, nn }
//   k  'p' תמונה | 'n' פתק (המילים) | 'b' גם וגם       p / th  התמונה והתמונה הקטנה, בתיקייה הפרטית calendar-files
//   r  גובה חלקי רוחב     txt  המילים     goal  מזהה של יעד     ev / at  אירוע התזכורת ביומן ומתי     nn  בלי שם (רק תאריך)
// הקבצים: <user>/keep-<id>.jpg ו-<user>/keep-<id>-t.jpg - לא בתת-תיקייה, כדי שמחיקת חשבון תנקה גם אותם
// ============================================================================================================

// 📖 הוצאת המילים מהתמונה (הפונקציה scan-photo-text) - עלתה לשרת ב-2026-12-14 באישורה
const KEEP_READ = true;
const KEEP_BUCKET = 'calendar-files';
let keepCache = [];
let keepQuery = '';
let keepFilter = 'all';   // all / n (פתקים) / p (תמונות)
let keepLoadedFor = null;

const keepEsc = s => escapeHtmlForReport(s == null ? '' : String(s));
const keepW = it => (it && it.work && typeof it.work === 'object' ? it.work : {});
const keepHasPhoto = it => keepW(it).k !== 'n';
const keepHasWords = it => !!String(keepW(it).txt || '').trim();
const KEEP_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3.5" y="4.5" width="17" height="15" rx="3.4"/><path d="M12 15.9c-2.4-1.6-4.1-3-4.1-4.8a2.1 2.1 0 0 1 4.1-.8 2.1 2.1 0 0 1 4.1.8c0 1.8-1.7 3.2-4.1 4.8z"/></svg>';
const KEEP_CAM_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/></svg>';
const keepTitle = it => (keepW(it).nn ? '' : String((it && it.content) || ''));
// 🧴 בלי שם: מה לקרוא לה בתזכורת, בשיתוף ובארכיון
const keepName = it => keepTitle(it) || keepDay(it.created_at);

function keepDay(iso) {
    const d = iso ? new Date(iso) : new Date();
    const opt = d.getFullYear() === new Date().getFullYear() ? { day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long', year: 'numeric' };
    try { return d.toLocaleDateString(currentLang, opt); } catch { return d.toLocaleDateString(); }
}
function keepWhen(at) {
    const [ds, tm] = String(at || '').split('T');
    if (!ds || !tm) return '';
    const today = getLocalDateString();
    const d = new Date(ds + 'T00:00:00');
    let day;
    if (ds === today) day = t('nm_today');
    else if (ds === addDaysToDateStr(today, 1)) day = t('nm_tomorrow');
    else try { day = d.toLocaleDateString(currentLang, { weekday: 'long', day: 'numeric', month: 'numeric' }); } catch { day = ds; }
    return `${day}, ${tm.slice(0, 5)}`;
}
const keepIsPast = at => { const d = new Date(at); return !isNaN(d) && d.getTime() <= Date.now(); };

// 🕓 מתי צולם - רק בתוך הפריט (בקשתה 2026-12-15: "שנכנסים לזה ממש בפנים את השעה שזה צולם").
// work.tk = "YYYY-MM-DDTHH:MM" בשעון המקומי: השעה ששמורה בתוך הצילום עצמו, ואם אין - השעה של הקובץ, ואם גם זה לא - עכשיו.
// פריטים מלפני כן (בלי tk) - מתי נשמרו
const keepStamp = d => `${getLocalDateString(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
async function keepExifTime(file) {
    try {
        const buf = new DataView(await file.slice(0, 196608).arrayBuffer());
        if (buf.byteLength < 12 || buf.getUint16(0) !== 0xFFD8) return '';
        let o = 2;
        while (o + 10 <= buf.byteLength) {
            const mk = buf.getUint16(o), len = buf.getUint16(o + 2);
            if ((mk & 0xFF00) !== 0xFF00 || mk === 0xFFDA) return '';
            if (mk === 0xFFE1 && buf.getUint32(o + 4) === 0x45786966) {
                const tf = o + 10, le = buf.getUint16(tf) === 0x4949, end = buf.byteLength;
                const u16 = p => buf.getUint16(tf + p, le), u32 = p => buf.getUint32(tf + p, le);
                const ifd = (p, want) => {
                    const out = {};
                    if (tf + p + 2 > end) return out;
                    const n = Math.min(u16(p), 200);
                    for (let i = 0; i < n; i++) { const e = p + 2 + i * 12; if (tf + e + 12 > end) break; if (want.includes(u16(e))) out[u16(e)] = e; }
                    return out;
                };
                const str = e => {
                    const cnt = u32(e + 4), off = cnt > 4 ? u32(e + 8) : e + 8;
                    let s = '';
                    for (let i = 0; i < Math.min(cnt, 32) && tf + off + i < end; i++) { const c = buf.getUint8(tf + off + i); if (!c) break; s += String.fromCharCode(c); }
                    return s;
                };
                const i0 = ifd(u32(4), [0x8769, 0x0132]);
                let s = '';
                if (i0[0x8769] != null) { const ex = ifd(u32(i0[0x8769] + 8), [0x9003, 0x9004]); const e = ex[0x9003] != null ? ex[0x9003] : ex[0x9004]; if (e != null) s = str(e); }
                if (!s && i0[0x0132] != null) s = str(i0[0x0132]);
                const m = s.match(/^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2})/);
                if (!m) return '';
                const tk = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}`, d = new Date(tk);
                return !isNaN(d) && d.getFullYear() >= 1990 && d.getTime() <= Date.now() + 86400000 ? tk : '';
            }
            o += 2 + len;
        }
    } catch {}
    return '';
}
async function keepTakenAt(file) {
    const ex = await keepExifTime(file);
    if (ex) return ex;
    const lm = Number(file && file.lastModified), now = Date.now();
    return keepStamp(new Date(lm > 631152000000 && lm <= now + 60000 ? lm : now));
}
function keepTakenText(it) {
    const tk = keepW(it).tk;
    let d = tk ? new Date(tk) : new Date(it.created_at);
    if (isNaN(d)) return '';
    const hm = keepStamp(d).slice(11);
    return t('keep_taken_at').replace('{when}', `${keepDay(d.toISOString())}, ${hm}`);
}

// ---------- התמונות ----------
// נבחרת תמונה (בטלפון: מצלמה או גלריה; עם cam - ישר המצלמה של הטלפון). חייב להיקרא מתוך נגיעה
function keepPick(cb, cam) {
    document.querySelectorAll('.keep-file').forEach(x => x.remove());
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*'; inp.className = 'keep-file'; inp.hidden = true;
    if (cam) inp.setAttribute('capture', 'environment');
    inp.addEventListener('change', () => {
        const f = inp.files && inp.files[0];
        inp.remove();
        if (!f) return;
        if (!/^image\//.test(f.type || '')) { showAppToast(t('calx_photo_not_image'), 'error'); return; }
        cb(f);
    });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(inp);
    inp.click();
}
// 📷 "לצלם" - המצלמה נפתחת ישר (בקשתה 2026-12-15: "שיהיה אפשרות מהעוזר גם ישר למצלמה... כמובן לבקש אישור בפעם
// הראשונה מכל משתמש"). בפעם הראשונה כל משתמש מאשר בתוך השיחה, והאישור נשמר בחשבון (weekwise_cam_ok_{u} ב-sync-prefs).
// בטלפון נפתחת המצלמה של הטלפון; במחשב - חלון צילום קטן, והדפדפן עצמו שואל פעם אחת אם מותר
const KEEP_PIC_SVG = '<svg class="ai-chat-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="9.6" r="1.7"/><path d="M20.5 15.2l-4.6-4.6-9.4 8.9"/></svg>';
const keepCamKey = () => `weekwise_cam_ok_${currentUserId || 'x'}`;
function keepCamOk() { try { return localStorage.getItem(keepCamKey()) === '1'; } catch { return false; } }
function keepCamPhone() { try { return matchMedia('(pointer: coarse)').matches; } catch { return false; } }
// חייב להיקרא מתוך נגיעה
function keepShoot(cb) {
    if (keepCamPhone()) keepPick(cb, true);
    else keepShootWindow(cb);
}
async function keepShootWindow(cb) {
    document.querySelectorAll('.keep-shoot').forEach(x => x.remove());
    const ov = document.createElement('div');
    ov.className = 'keep-shoot';
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', t('keep_shoot'));
    ov.innerHTML = `<div class="keep-shoot-box"><video playsinline muted autoplay></video><div class="keep-shoot-bar"><button type="button" class="keep-shoot-x" aria-label="${keepEsc(t('close_btn'))}">✕</button><button type="button" class="keep-shoot-btn" aria-label="${keepEsc(t('keep_shoot'))}" disabled></button><span class="keep-shoot-sp"></span></div></div>`;
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    const video = ov.querySelector('video'), shot = ov.querySelector('.keep-shoot-btn');
    let stream = null;
    const close = () => { if (stream) stream.getTracks().forEach(tr => tr.stop()); stream = null; ov.remove(); };
    ov.querySelector('.keep-shoot-x').onclick = close;
    ov.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    ov.querySelector('.keep-shoot-x').focus({ preventScroll: true });
    try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
    } catch (e) { close(); showAppToast(t('keep_cam_fail'), 'error'); return; }
    if (!ov.isConnected) { stream.getTracks().forEach(tr => tr.stop()); stream = null; return; }
    video.srcObject = stream;
    try { await video.play(); } catch {}
    shot.disabled = false;
    shot.focus({ preventScroll: true });
    shot.onclick = () => {
        const w = video.videoWidth, h = video.videoHeight;
        if (!w || !h) return;
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(video, 0, 0, w, h);
        close();
        c.toBlob(b => { if (b) cb(new File([b], 'photo.jpg', { type: 'image/jpeg' })); }, 'image/jpeg', .92);
    };
}
// קידוד מחדש בדפדפן: קובץ קטן, והמיקום ששמור בתוך הצילום לא נשמר
async function keepShrink(file, max, q) {
    const r = await downscaleImageToBase64(file, max, q);
    const bin = atob(r.base64), arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return { blob: new Blob([arr], { type: r.mediaType }), base64: r.base64, mediaType: r.mediaType };
}
async function keepRatio(blob) {
    const url = URL.createObjectURL(blob);
    try {
        return await new Promise(res => { const im = new Image(); im.onload = () => res(im.naturalWidth ? Math.round(im.naturalHeight / im.naturalWidth * 100) / 100 : 1); im.onerror = () => res(1); im.src = url; });
    } finally { URL.revokeObjectURL(url); }
}
// כתובת חתומה לשבוע, שמורה במכשיר לכל משתמש - ככה התמונות לא יורדות מחדש בכל פתיחה
const KEEP_URL_TTL = 7 * 86400;
let keepUrlMap = null, keepUrlUid = null;
function keepUrls() {
    if (keepUrlUid !== currentUserId) { keepUrlUid = currentUserId; keepUrlMap = {}; try { keepUrlMap = JSON.parse(localStorage.getItem('weekwise_keep_urls_' + currentUserId)) || {}; } catch {} }
    return keepUrlMap;
}
async function keepSign(paths) {
    const map = keepUrls(), now = Date.now();
    const need = [...new Set(paths.filter(Boolean))].filter(p => !map[p] || map[p].x < now + 3600000);
    if (!need.length || !supabaseClient) return map;
    try {
        for (let i = 0; i < need.length; i += 100) {
            const { data } = await supabaseClient.storage.from(KEEP_BUCKET).createSignedUrls(need.slice(i, i + 100), KEEP_URL_TTL);
            (data || []).forEach(d => { if (d && d.signedUrl) map[d.path] = { u: d.signedUrl, x: now + KEEP_URL_TTL * 1000 }; });
        }
        const cards = typeof vcItems !== 'undefined' ? vcItems : [];   // 🃏 גם התמונות של "הקלף של היום"
        const live = new Set(keepCache.concat(cards).flatMap(it => [keepW(it).p, keepW(it).th]).concat(need, paths));
        Object.keys(map).forEach(p => { if (!live.has(p) || map[p].x < now) delete map[p]; });
        localStorage.setItem('weekwise_keep_urls_' + currentUserId, JSON.stringify(map));
    } catch {}
    return map;
}
// כל <img data-keep="path"> מקבל את הכתובת שלו
async function keepFill(root) {
    const imgs = [...root.querySelectorAll('img[data-keep]')].filter(x => !x.src);
    if (!imgs.length) return;
    const map = await keepSign(imgs.map(x => x.dataset.keep));
    imgs.forEach(x => {
        const m = map[x.dataset.keep];
        const bad = () => { x.classList.add('is-off'); x.removeAttribute('src'); };
        if (!m) { bad(); return; }
        x.onerror = () => { delete map[x.dataset.keep]; bad(); };
        x.src = m.u;
    });
}
const keepImg = (path, alt, cls) => `<img${cls ? ` class="${cls}"` : ''} data-keep="${keepEsc(path)}" alt="${keepEsc(alt || t('keep_title'))}" loading="lazy" draggable="false">`;

// ---------- הדף ----------
// loadCenterItems('photo') קורא לכאן
function renderKeepList(data) {
    keepCache = Array.isArray(data) ? data : [];
    keepLoadedFor = currentUserId;
    const homeBtn = document.getElementById('home-lists-keep');
    if (homeBtn) homeBtn.classList.toggle('hidden', !keepCache.length);
    keepRender();
}
function keepMatches(it, q) { return !q || [keepTitle(it), keepW(it).txt].some(s => String(s || '').toLowerCase().includes(q)); }
function keepRender() {
    const list = document.getElementById('photo-list');
    if (!list) return;
    const host = list.parentElement;
    let tools = host.querySelector('.keep-tools');
    if (!tools) {
        tools = document.createElement('div');
        tools.className = 'lnk-tools keep-tools';
        host.insertBefore(tools, list);
        tools.addEventListener('input', e => { if (e.target.id === 'keep-q') { keepQuery = e.target.value; keepRenderRows(); } });
        tools.addEventListener('click', e => { const c = e.target.closest('[data-keep-f]'); if (!c) return; keepFilter = c.dataset.keepF; keepRender(); });
        // 📷 הכפתור העגול נשאר בפינה גם כשגוללים
        const cam = document.createElement('div');
        cam.className = 'keep-cam-wrap';
        cam.innerHTML = `<button type="button" class="keep-cam">${KEEP_CAM_SVG}</button>`;
        cam.firstChild.onclick = () => keepPick(keepOpenNew);
        host.insertBefore(cam, list.nextSibling);
    }
    const cam = host.querySelector('.keep-cam');
    cam.setAttribute('aria-label', t('keep_add')); cam.title = t('keep_add');
    cam.parentElement.hidden = !keepCache.length;
    const notes = keepCache.filter(it => keepW(it).k === 'n').length;
    const mixed = notes > 0 && notes < keepCache.length;
    if (!mixed) keepFilter = 'all';
    const chip = (k, label) => `<button type="button" class="wk2-chip${keepFilter === k ? ' is-on' : ''}" data-keep-f="${k}" aria-pressed="${keepFilter === k}">${keepEsc(label)}</button>`;
    tools.innerHTML = keepCache.length ? `<label class="lnk-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><input type="search" id="keep-q" maxlength="80" value="${keepEsc(keepQuery)}" placeholder="${keepEsc(t('weather_place_search'))}" aria-label="${keepEsc(t('weather_place_search'))}" autocomplete="off"></label>
        ${mixed ? `<div class="wk2-chips">${chip('all', t('myday_filter_all'))}${chip('n', t('notes_title'))}${chip('p', t('keep_photos'))}</div>` : ''}` : '';
    keepRenderRows();
}
function keepRenderRows() {
    const list = document.getElementById('photo-list');
    if (!list) return;
    const q = keepQuery.trim().toLowerCase();
    const rows = keepCache.filter(it => (keepFilter === 'all' || (keepFilter === 'n') === (keepW(it).k === 'n')) && keepMatches(it, q));
    list.innerHTML = '';
    list.classList.toggle('is-empty', !rows.length);
    if (!rows.length) {
        const li = document.createElement('li');
        li.className = 'lnk-empty keep-empty';
        li.innerHTML = keepCache.length ? `<span>${keepEsc(t('links_none'))}</span>`
            : `<span class="keep-empty-ic">${KEEP_SVG}</span><span>${keepEsc(t('keep_empty'))}</span><button type="button" class="btn-primary keep-first">${KEEP_CAM_SVG}<span>${keepEsc(t('keep_add'))}</span></button>`;
        const b = li.querySelector('.keep-first');
        if (b) b.onclick = () => keepPick(keepOpenNew);
        list.appendChild(li);
        return;
    }
    rows.forEach(it => list.appendChild(keepCard(it)));
    keepFill(list);
}
// צבע הפתק קבוע לכל פריט
function keepTint(it) { let h = 0; for (const ch of String(it.id)) h = (h * 31 + ch.codePointAt(0)) % 997; return h % 4; }
function keepCut(s, n) { const x = String(s || '').trim(); if (x.length <= n) return x; const c = x.slice(0, n); return c.slice(0, Math.max(c.lastIndexOf(' '), n - 20)) + '…'; }
function keepCard(it) {
    const w = keepW(it), li = document.createElement('li'), title = keepTitle(it);
    li.className = 'keep-item';
    li.dataset.itemId = it.id;
    const bell = w.at && !keepIsPast(w.at) ? `<small class="keep-bell">${keepEsc(keepWhen(w.at))}</small>` : '';
    li.innerHTML = w.k === 'n'
        ? `<button type="button" class="keep-card is-note tint-${keepTint(it)}">${title ? `<b dir="auto">${keepEsc(title)}</b>` : ''}${keepHasWords(it) ? `<span class="keep-txt" dir="auto">${keepEsc(keepCut(w.txt, 160))}</span>` : ''}${bell}</button>`
        : `<button type="button" class="keep-card is-photo"${title ? '' : ` aria-label="${keepEsc(keepName(it))}"`}>${keepImg(w.th || w.p, title)}<span class="keep-cap">${title ? `<b dir="auto">${keepEsc(title)}</b>` : `<small>${keepEsc(keepDay(it.created_at))}</small>`}${keepHasWords(it) ? `<span class="keep-txt" dir="auto">${keepEsc(keepCut(w.txt, 70))}</span>` : ''}${bell}</span></button>`;
    li.firstChild.onclick = () => keepOpenItem(it);
    return li;
}
function openKeepPage(id) {
    if (typeof navigateFromMenu === 'function') navigateFromMenu('my-center-section', 'keep');
    const it = id && keepCache.find(x => x.id === id);
    if (it) setTimeout(() => keepOpenItem(it), 250);
}
// 🔍 החיפוש במסך הבית - לפי השם וגם לפי המילים
function keepHomeSearch(q) {
    const s = String(q || '').trim().toLowerCase();
    return s.length < 2 ? [] : keepCache.filter(it => keepMatches(it, s)).slice(0, 8).map(it => ({ text: keepTitle(it) || keepCut(keepW(it).txt, 60) || keepName(it), open: () => openKeepPage(it.id) }));
}

// ---------- להזכיר לי: יום ושעה ----------
function keepRemindEl(st, changed) {
    const box = document.createElement('div');
    box.className = 'keep-sub';
    const today = getLocalDateString();
    let other = false, otherT = false;
    const draw = () => {
        const days = [];
        if (new Date().getHours() < 21) days.push([today, t('nm_today')]);
        days.push([addDaysToDateStr(today, 1), t('nm_tomorrow')]);
        const d2 = addDaysToDateStr(today, 2);
        let n2 = d2; try { n2 = new Date(d2 + 'T00:00:00').toLocaleDateString(currentLang, { weekday: 'long' }); } catch {}
        days.push([d2, n2], [addDaysToDateStr(today, 7), t('nm_ch_start_next_week')]);
        const times = ['09:00', '18:00'];
        const isOther = other || !days.some(([d]) => d === st.remind.d), isOtherT = otherT || !times.includes(st.remind.t);
        const chip = (on, data, label, off) => `<button type="button" class="wk2-chip${on ? ' is-on' : ''}" ${data} aria-pressed="${on}"${off ? ' disabled' : ''}>${keepEsc(label)}</button>`;
        box.innerHTML = `<b class="keep-sub-t">${keepEsc(t('keep_when'))}</b>
            <div class="wk2-chips">${days.map(([d, l]) => chip(!isOther && st.remind.d === d, `data-d="${d}"`, l)).join('')}${chip(isOther, 'data-d="other"', t('nm_ch_start_other'))}</div>
            ${isOther ? `<input type="date" class="wk2-in keep-date" min="${today}" value="${keepEsc(st.remind.d)}" aria-label="${keepEsc(t('nm_ch_start_other'))}">` : ''}
            <div class="wk2-chips">${times.map(x => chip(!isOtherT && st.remind.t === x, `data-t="${x}"`, x, st.remind.d === today && keepIsPast(`${today}T${x}`))).join('')}${chip(isOtherT, 'data-t="other"', t('rp_talk_other_time'))}</div>
            ${isOtherT ? `<input type="time" class="wk2-in keep-time" value="${keepEsc(st.remind.t)}" aria-label="${keepEsc(t('rp_talk_other_time'))}">` : ''}`;
        box.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { other = b.dataset.d === 'other'; if (!other) st.remind.d = b.dataset.d; draw(); changed(); });
        box.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { otherT = b.dataset.t === 'other'; if (!otherT) st.remind.t = b.dataset.t; draw(); changed(); });
        const di = box.querySelector('.keep-date'), ti = box.querySelector('.keep-time');
        if (di) di.onchange = () => { if (di.value) { st.remind.d = di.value; other = true; changed(); } };
        if (ti) ti.onchange = () => { if (ti.value) { st.remind.t = ti.value.slice(0, 5); otherT = true; changed(); } };
    };
    draw();
    return box;
}
const keepRemindDefault = () => ({ d: addDaysToDateStr(getLocalDateString(), 1), t: '18:00' });
// התזכורת = אירוע ביומן בשעה הזאת, עם התמונה מצורפת. null = להוריד
async function keepSetReminder(it, remind) {
    const w = { ...keepW(it) };
    const sb = supabaseClient;
    if (!remind) {
        if (w.ev) await sb.from('calendar_events').delete().eq('id', w.ev).eq('user_id', currentUserId);
        delete w.ev; delete w.at;
    } else {
        const row = { event_title: keepName(it).slice(0, 200), event_date: remind.d, event_time: remind.t, extra_reminders: [0] };
        let id = null;
        if (w.ev) { const { data } = await sb.from('calendar_events').update(row).eq('id', w.ev).eq('user_id', currentUserId).select('id'); id = data && data[0] && data[0].id; }
        if (!id) {
            const { data, error } = await sb.from('calendar_events').insert({
                ...row, username: currentUsername, user_id: currentUserId, recurrence_group_id: null, icon: '📷',
                attachments: w.p ? [{ p: w.p, n: keepName(it).slice(0, 80), t: 'image/jpeg' }] : null,
            }).select('id').single();
            if (error || !data) return false;
            id = data.id;
        }
        w.ev = id; w.at = `${remind.d}T${remind.t}`;
    }
    const ok = await keepPatch(it, { work: w });
    if (typeof loadCalendarEvents === 'function') loadCalendarEvents();
    if (typeof loadMonthlyCalendarGrid === 'function') loadMonthlyCalendarGrid();
    if (typeof loadTodayTasks === 'function') loadTodayTasks();
    return ok;
}
async function keepPatch(it, row) {
    const { error } = await supabaseClient.from('my_center_tasks').update(row).eq('id', it.id).eq('user_id', currentUserId);
    if (error) return false;
    Object.assign(it, row);
    return true;
}

// ---------- לצרף ליעד (קיים או חדש) ----------
const keepGoals = () => (typeof homeFocusActiveGoals === 'function' ? homeFocusActiveGoals() : []);
const keepGoalOf = id => (typeof visionGoalsCache !== 'undefined' && id ? visionGoalsCache.find(g => g.id === id) : null) || null;
function keepGoalEl(st, changed) {
    const box = document.createElement('div');
    box.className = 'keep-sub';
    const draw = focus => {
        const goals = keepGoals(), isNew = st.goal === 'new';
        const row = (id, icon, label, on) => `<button type="button" class="keep-goal${on ? ' is-on' : ''}" data-goal="${keepEsc(id)}" aria-pressed="${on}"><span class="keep-goal-ic" aria-hidden="true">${icon}</span><span dir="auto">${keepEsc(label)}</span><em aria-hidden="true">${on ? '✓' : ''}</em></button>`;
        box.innerHTML = `<b class="keep-sub-t">${keepEsc(t('keep_goal_q'))}</b><div class="keep-goals">${goals.map(g => row(g.id, typeof visionGoalIconHtml === 'function' ? visionGoalIconHtml(g) : '', g.title, st.goal === g.id)).join('')}${row('new', '＋', t('keep_goal_new'), isNew)}</div>
            ${isNew ? `<input type="text" class="wk2-in keep-goal-name" maxlength="80" value="${keepEsc(st.goalName || '')}" placeholder="${keepEsc(t('keep_goal_ph'))}" aria-label="${keepEsc(t('keep_goal_ph'))}">` : ''}`;
        box.querySelectorAll('[data-goal]').forEach(b => b.onclick = () => { st.goal = st.goal === b.dataset.goal ? null : b.dataset.goal; draw(st.goal === 'new'); changed(); });
        const inp = box.querySelector('.keep-goal-name');
        if (inp) { inp.oninput = () => { st.goalName = inp.value; changed(true); }; if (focus) inp.focus(); }
    };
    draw();
    // היעדים עוד לא נטענו (נכנסו ישר לעוזר)
    if (!keepGoals().length && typeof loadVisionGoals === 'function' && typeof visionGoalsCache !== 'undefined' && !visionGoalsCache.length) loadVisionGoals().then(() => { if (box.isConnected && !box.contains(document.activeElement)) draw(); }).catch(() => {});
    return box;
}
// מחזיר את מזהה היעד: קיים, או יעד חדש שנוצר עכשיו רק עם השם (את השאר משלימים ביעדים)
async function keepGoalId(st) {
    if (st.goal !== 'new') return st.goal || null;
    const title = String(st.goalName || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!title) return null;
    const { data, error } = await supabaseClient.from('vision_goals').insert({ user_id: currentUserId, title, category: 'other', track_type: 'steps' }).select().single();
    if (error || !data) return undefined;
    if (typeof visionGoalsCache !== 'undefined') visionGoalsCache.push(data);
    st.goal = data.id;
    return data.id;
}

// ---------- הטופס: תמונה חדשה (בעוזר ובדף) / עריכה ----------
// o: { file, item, onDone(item), onCancel(), inChat }
function keepForm(o) {
    const it = o.item || null, w0 = keepW(it);
    const st = { k: it ? w0.k || 'p' : 'p', txt: w0.txt || '', name: it ? keepTitle(it) : '', remind: null, goal: null, goalName: '', read: 'idle', busy: false };
    const el = document.createElement('div');
    el.className = 'keep-form';
    const pic = o.file && !o.inChat ? URL.createObjectURL(o.file) : '';
    const reader = KEEP_READ && !it;
    el.innerHTML = `
        ${pic ? `<img class="keep-form-pic" src="${pic}" alt="${keepEsc(t('keep_title'))}">` : it && w0.p ? `<div class="keep-form-pic">${keepImg(w0.th || w0.p, st.name)}</div>` : ''}
        ${reader ? `<b class="keep-sub-t">${keepEsc(t('keep_q'))}</b><div class="wk2-chips keep-what">${[['p', 'keep_q_photo'], ['n', 'keep_q_words'], ['b', 'keep_q_both']].map(([k, key]) => `<button type="button" class="wk2-chip" data-k="${k}">${keepEsc(t(key))}</button>`).join('')}</div>` : ''}
        <label class="keep-f-words" hidden><span class="wk2-label">${keepEsc(t('keep_words'))}</span><textarea class="wk2-in" rows="4" maxlength="1500" dir="auto"></textarea><small class="keep-msg" role="status"></small></label>
        <label><span class="wk2-label">${keepEsc(t('keep_name'))}</span><input type="text" class="wk2-in keep-f-name" maxlength="120" dir="auto" autocomplete="off" value="${keepEsc(st.name)}" placeholder="${keepEsc(t('ff_optional'))}"></label>
        ${it ? '' : `<div class="wk2-chips keep-opts"><button type="button" class="wk2-chip" data-opt="remind"></button><button type="button" class="wk2-chip" data-opt="goal"></button></div><div class="keep-slot"></div>`}
        <div class="keep-acts"><button type="button" class="btn-primary keep-save">${keepEsc(t('save_generic'))}</button><button type="button" class="btn-secondary keep-cancel">${keepEsc(t('cancel_btn'))}</button></div>`;
    const $ = s => el.querySelector(s);
    const words = $('.keep-f-words'), ta = words.querySelector('textarea'), msg = $('.keep-msg'), name = $('.keep-f-name');
    ta.value = st.txt;
    name.oninput = () => { st.name = name.value; };
    ta.oninput = () => { st.txt = ta.value; };
    name.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('.keep-save').click(); } };
    let open = null;
    const paint = () => {
        el.querySelectorAll('[data-k]').forEach(b => { const on = b.dataset.k === st.k; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
        words.hidden = it ? !(KEEP_READ || st.txt || st.k !== 'p') : st.k === 'p';
        const rb = $('[data-opt="remind"]'), gb = $('[data-opt="goal"]');
        if (!rb) return;
        rb.textContent = st.remind ? `${t('keep_remind')}: ${keepWhen(`${st.remind.d}T${st.remind.t}`)}` : t('keep_remind');
        const g = st.goal === 'new' ? (st.goalName.trim() || t('keep_goal_new')) : (keepGoalOf(st.goal) || {}).title;
        gb.textContent = g ? `${t('keep_goal')}: ${g}` : t('keep_goal');
        [[rb, !!st.remind], [gb, !!g]].forEach(([b, on]) => { b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
    };
    // נגיעה ראשונה פותחת; נגיעה במה שכבר דלוק מכבה ומסתירה
    el.querySelectorAll('[data-opt]').forEach(b => b.onclick = () => {
        const k = b.dataset.opt, slot = $('.keep-slot');
        if (k === 'remind') { if (st.remind && open === 'remind') { st.remind = null; open = null; } else { st.remind = st.remind || keepRemindDefault(); open = 'remind'; } }
        else if (open === 'goal') { st.goal = null; open = null; } else open = 'goal';
        slot.innerHTML = '';
        if (open) slot.appendChild(open === 'remind' ? keepRemindEl(st, paint) : keepGoalEl(st, paint));
        paint();
        if (open) slot.scrollIntoView({ block: 'nearest' });
    });
    const read = async () => {
        if (st.read !== 'idle') return;
        // בזמן הקריאה - בתוך התיבה עצמה, שיראו שה-AI קורא (בקשתה 2026-12-15: "הוא צריך לעשות AI ולקחת את התמונה ולהעביר למילים")
        st.read = 'busy'; msg.textContent = t('calx_photo_reading'); ta.readOnly = true;
        if (!ta.value.trim()) ta.placeholder = t('calx_photo_reading');
        words.classList.add('is-reading');
        words.scrollIntoView({ block: 'nearest' });
        const r = await keepRead(o.file);
        ta.readOnly = false; ta.placeholder = ''; words.classList.remove('is-reading');
        if (!el.isConnected) return;
        if (!r.ok && !r.limit) requestAnimationFrame(() => msg.scrollIntoView({ block: 'nearest' }));
        st.read = r.ok ? 'done' : 'idle';
        msg.textContent = r.ok ? '' : r.limit ? '' : t(r.error === 'no_words' ? 'keep_no_words' : 'keep_read_failed');
        if (r.error === 'no_words') st.read = 'done';
        if (r.limit) { st.k = 'p'; paint(); return; }
        if (!r.ok) return;
        if (!ta.value.trim()) { ta.value = st.txt = r.text; }
        if (!name.value.trim() && r.title) { name.value = st.name = r.title; }
    };
    el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { st.k = b.dataset.k; paint(); if (st.k !== 'p') read(); });
    const end = () => { if (pic) URL.revokeObjectURL(pic); };
    $('.keep-cancel').onclick = () => { end(); o.onCancel(); };
    $('.keep-save').onclick = async () => {
        if (st.busy || st.read === 'busy') return;
        st.txt = ta.value.replace(/[ \t]+\n/g, '\n').trim();
        st.name = name.value.replace(/\s+/g, ' ').trim();
        if (!supabaseClient || !currentUserId) { showAppToast(t('error_not_connected'), 'error'); return; }
        if (st.remind && keepIsPast(`${st.remind.d}T${st.remind.t}`)) { showAppToast(t('keep_past'), 'error'); return; }
        st.busy = true;
        const btn = $('.keep-save'); btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.classList.add('is-busy');
        let done = null;
        try { done = it ? await keepSaveEdit(it, st) : await keepSaveNew(o.file, st); } catch (e) { console.error('keep save', e); }
        st.busy = false;
        if (!done) { btn.disabled = false; btn.removeAttribute('aria-busy'); btn.classList.remove('is-busy'); showAppToast(t(it ? 'nm_save_error' : 'keep_fail'), 'error'); return; }
        end(); o.onDone(done);
    };
    paint();
    if (it && w0.p) keepFill(el);
    return el;
}
// 📖 המילים מהתמונה. { ok, title, text } / { error } / { limit: true } (נגמרו הפעולות - כבר הוצג חלון)
async function keepRead(file) {
    try {
        const img = await keepShrink(file, 1600, 0.85);
        const { data: s } = await supabaseClient.auth.getSession();
        const token = s && s.session ? s.session.access_token : null;
        if (!token) return { error: 'session' };
        const send = () => fetch(`${SUPABASE_URL}/functions/v1/scan-photo-text`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ image: img.base64, media_type: img.mediaType }) }).catch(() => null);
        let res = await send();
        if (!res || res.status >= 500) res = await send();
        const out = res ? await res.json().catch(() => ({})) : {};
        if (res && (res.status === 402 || out.error === 'limit_reached')) {
            if (out.scope === 'free_lifetime') showAppToast(t('ai_free_lifetime_limit_toast').replace('{limit}', '5').replace('{feature}', t('feature_name_photo_words')), 'error');
            else if (typeof openAiTopupSheet === 'function') openAiTopupSheet();
            else showAppToast(t('ai_monthly_limit_reached'), 'error');
            return { limit: true };
        }
        if (typeof loadAiUsage === 'function' && out.ok) loadAiUsage();
        return res && res.ok && out.ok ? { ok: true, title: String(out.title || '').slice(0, 120), text: String(out.text || '').slice(0, 1500) } : { error: out.error || 'failed' };
    } catch { return { error: 'failed' }; }
}
const keepKind = (k, txt) => (txt ? (k === 'p' ? 'b' : k) : 'p');
async function keepSaveNew(file, st) {
    const [big, small] = [await keepShrink(file, 1600, 0.82), await keepShrink(file, 480, 0.8)];
    const ratio = await keepRatio(small.blob);
    const base = `${currentUserId}/keep-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const p = base + '.jpg', th = base + '-t.jpg', box = supabaseClient.storage.from(KEEP_BUCKET);
    const up = (path, blob) => box.upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
    const [a, b] = await Promise.all([up(p, big.blob), up(th, small.blob)]);
    if (a.error || b.error) { box.remove([p, th]); return null; }
    const goal = await keepGoalId(st);
    const work = { k: keepKind(st.k, st.txt), p, th, r: ratio, tk: await keepTakenAt(file) };
    if (st.txt) work.txt = st.txt;
    if (goal) work.goal = goal;
    if (!st.name) work.nn = 1;
    const { data, error } = await supabaseClient.from('my_center_tasks').insert({
        user_id: currentUserId, username: currentUsername, task_type: 'photo', content: st.name || keepDay(), is_completed: false, work,
    }).select().single();
    if (error || !data) { box.remove([p, th]); return null; }
    keepCache.unshift(data);
    if (st.remind) { if (!(await keepSetReminder(data, st.remind))) showAppToast(t('nm_save_error'), 'error'); }
    keepFilter = 'all'; keepQuery = '';
    renderKeepList(keepCache);
    keepGoalRefresh(goal);
    return data;
}
async function keepSaveEdit(it, st) {
    const w = { ...keepW(it), k: keepKind(keepW(it).k, st.txt) };
    if (st.txt) w.txt = st.txt; else delete w.txt;
    if (st.name) delete w.nn; else w.nn = 1;
    const was = keepName(it);
    if (!(await keepPatch(it, { content: st.name || keepDay(it.created_at), work: w, content_updated_at: new Date().toISOString() }))) return null;
    if (w.ev && keepName(it) !== was) await supabaseClient.from('calendar_events').update({ event_title: keepName(it).slice(0, 200) }).eq('id', w.ev).eq('user_id', currentUserId);
    keepRender();
    keepGoalRefresh(w.goal);
    return it;
}

// ---------- החלונות ----------
function keepOverlay(label) {
    document.querySelectorAll('.keep-ov').forEach(x => x.remove());
    const ov = document.createElement('div');
    ov.className = 'wk2-ov keep-ov';
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', label);
    ov.innerHTML = '<div class="wk2-sheet keep-sheet" tabindex="-1"></div>';
    ov.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); ov.remove(); } });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    setTimeout(() => { if (ov.isConnected && !ov.contains(document.activeElement)) ov.firstChild.focus({ preventScroll: true }); }, 40);
    return ov;
}
const keepTop = label => `<div class="wk2-sheet-top"><b>${keepEsc(label)}</b><button type="button" class="wk2-x" aria-label="${keepEsc(t('close_btn'))}">✕</button></div>`;
function keepOpenNew(file) {
    const ov = keepOverlay(t('keep_add')), sheet = ov.firstChild;
    sheet.innerHTML = keepTop(t('keep_add'));
    sheet.querySelector('.wk2-x').onclick = () => ov.remove();
    sheet.appendChild(keepForm({ file, onCancel: () => ov.remove(), onDone: () => { ov.remove(); showAppToast(t('keep_saved')); } }));
}
function keepEdit(it) {
    const ov = keepOverlay(t('edit_btn')), sheet = ov.firstChild;
    sheet.innerHTML = keepTop(t('edit_btn'));
    sheet.querySelector('.wk2-x').onclick = () => keepOpenItem(it);
    sheet.appendChild(keepForm({ item: it, onCancel: () => keepOpenItem(it), onDone: () => keepOpenItem(it) }));
}
const keepPhone = txt => { const m = String(txt || '').match(/(?:\+|\*)?\d[\d\s().\-–]{2,}\d/g); const ok = (m || []).map(x => x.trim()).find(x => { const d = x.replace(/\D/g, ''); return (d.length >= 8 && d.length <= 15) || (/^\*/.test(x) && d.length >= 3 && d.length <= 6); }); return ok ? ok.replace(/[^\d+*]/g, '') : ''; };
const keepLink = txt => { const m = String(txt || '').match(/(?:https?:\/\/|www\.)[^\s<>"']+/i); return m ? (/^http/i.test(m[0]) ? m[0] : 'https://' + m[0]) : ''; };
function keepOpenItem(it) {
    const w = keepW(it), title = keepTitle(it), all = `${it.content || ''}\n${w.txt || ''}`;
    const ov = keepOverlay(keepName(it)), sheet = ov.firstChild;
    const tel = keepPhone(all), link = keepLink(all), goal = keepGoalOf(w.goal), due = w.at && keepIsPast(w.at);
    const photo = w.p ? `<div class="keep-big" style="--kr:${Math.min(2.2, Math.max(.4, Number(w.r) || 1))}">${keepImg(w.p, title)}</div>` : '';
    const taken = w.p ? keepTakenText(it) : '';
    const takenEl = taken ? `<p class="keep-taken">${keepEsc(taken)}</p>` : '';
    const chip = (a, label, on) => `<button type="button" class="wk2-chip${on ? ' is-on' : ''}" data-a="${a}">${keepEsc(label)}</button>`;
    sheet.innerHTML = `${keepTop(w.k === 'n' ? t('keep_title') : keepName(it))}
        ${w.k === 'n' ? `<div class="keep-note tint-${keepTint(it)}">${title ? `<b dir="auto">${keepEsc(title)}</b>` : ''}<p dir="auto">${keepEsc(w.txt)}</p></div>${takenEl}
            ${w.p ? `<button type="button" class="keep-orig" aria-expanded="false">${keepImg(w.th || w.p, '')}<span>${keepEsc(t('keep_original'))}</span></button><div class="keep-orig-big" hidden></div>` : ''}`
        : `${photo}${takenEl}${keepHasWords(it) ? `<p class="keep-words" dir="auto">${keepEsc(w.txt)}</p>` : ''}`}
        ${due ? `<div class="keep-due"><b>${keepEsc(`${t('keep_remind')}: ${keepWhen(w.at)}`)}</b><div class="keep-acts"><button type="button" class="btn-primary" data-a="done">${keepEsc(t('home_focus_done_aria'))}</button><button type="button" class="btn-secondary" data-a="again">${keepEsc(t('keep_again'))}</button></div></div>` : ''}
        <div class="wk2-chips keep-actions">
            ${tel ? `<a class="wk2-chip" href="tel:${keepEsc(tel)}">${keepEsc(t('keep_call'))}</a>` : ''}
            ${link ? `<a class="wk2-chip" href="${keepEsc(link)}" target="_blank" rel="noopener noreferrer">${keepEsc(t('gp_open'))}</a>` : ''}
            ${keepHasWords(it) ? chip('copy', t('calxt_copy')) : ''}
            ${due ? '' : chip('remind', w.at ? `${t('keep_remind')}: ${keepWhen(w.at)}` : t('keep_remind'), !!w.at)}
            ${chip('goal', goal ? `${t('keep_goal')}: ${goal.title}` : t('keep_goal'), !!goal)}
            ${chip('share', t('nm_share'))}
        </div>
        <div class="keep-slot"></div>
        <div class="keep-acts keep-foot"><button type="button" class="btn-secondary" data-a="edit">${keepEsc(t('edit_btn'))}</button><button type="button" class="btn-secondary" data-a="del">${keepEsc(t('workout_delete_btn'))}</button></div>`;
    ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
    sheet.querySelector('.wk2-x').onclick = () => ov.remove();
    const og = sheet.querySelector('.keep-orig');
    if (og) og.onclick = () => { const b = sheet.querySelector('.keep-orig-big'); b.hidden = !b.hidden; og.setAttribute('aria-expanded', String(!b.hidden)); if (!b.innerHTML) { b.innerHTML = photo; keepFill(b); } };
    const again = () => keepOpenItem(it);
    const slot = sheet.querySelector('.keep-slot');
    const panel = (body, onSave, onOff, offLabel) => {
        slot.innerHTML = ''; slot.appendChild(body);
        const acts = document.createElement('div');
        acts.className = 'keep-acts';
        acts.innerHTML = `<button type="button" class="btn-primary">${keepEsc(t('save_generic'))}</button>${onOff ? `<button type="button" class="btn-secondary">${keepEsc(offLabel)}</button>` : ''}`;
        const [s, f] = acts.children;
        s.onclick = async () => { s.disabled = true; if (!(await onSave())) s.disabled = false; else again(); };
        if (f) f.onclick = async () => { f.disabled = true; await onOff(); again(); };
        slot.appendChild(acts);
        acts.scrollIntoView({ block: 'nearest' });
    };
    const bad = () => { showAppToast(t('nm_save_error'), 'error'); return false; };
    const setGoal = async id => { const nw = { ...keepW(it) }, old = nw.goal; if (id) nw.goal = id; else delete nw.goal; if (!(await keepPatch(it, { work: nw }))) return bad(); keepGoalRefresh(old); keepGoalRefresh(id); return true; };
    const act = {
        copy: async () => { try { await navigator.clipboard.writeText([title, w.txt].filter(Boolean).join('\n')); showAppToast(t('calxt_copied')); } catch { showAppToast(t('nm_save_error'), 'error'); } },
        remind: () => {
            const st = { remind: w.at ? { d: w.at.slice(0, 10), t: w.at.slice(11, 16) } : keepRemindDefault() };
            panel(keepRemindEl(st, () => {}), async () => { if (keepIsPast(`${st.remind.d}T${st.remind.t}`)) { showAppToast(t('keep_past'), 'error'); return false; } const ok = await keepSetReminder(it, st.remind); if (ok) keepRenderRows(); return ok || bad(); },
                w.at ? async () => { await keepSetReminder(it, null); keepRenderRows(); } : null, t('calsh_remove'));
        },
        goal: () => {
            const st = { goal: goal ? goal.id : null, goalName: '' };
            panel(keepGoalEl(st, () => {}), async () => { const id = await keepGoalId(st); if (id === undefined) return bad(); return setGoal(id); }, goal ? () => setGoal(null) : null, t('keep_goal_off'));
        },
        share: () => keepShare(it),
        done: async () => { await keepSetReminder(it, null); keepRenderRows(); again(); },
        again: async () => { const base = getLocalDateString(); const ok = await keepSetReminder(it, { d: addDaysToDateStr(base, 7), t: w.at.slice(11, 16) }); if (!ok) bad(); keepRenderRows(); again(); },
        edit: () => keepEdit(it),
        del: () => { ov.remove(); keepDelete(it); },
    };
    sheet.querySelectorAll('[data-a]').forEach(b => b.onclick = () => act[b.dataset.a]());
    keepFill(sheet);
}
async function keepShare(it) {
    const w = keepW(it), title = keepTitle(it);
    let blob = null;
    if (w.p && w.k !== 'n') { try { const map = await keepSign([w.p]); blob = await (await fetch(map[w.p].u)).blob(); } catch {} }
    document.querySelectorAll('.keep-ov').forEach(x => x.remove());   // חלון השיתוף נפתח מתחת לשכבה הזאת
    openSharePicker([title ? shareBold(title) : '', w.txt || ''].filter(Boolean).join('\n'), { subject: title || t('keep_title'), imageBlob: blob, imageName: 'not10-photo.jpg' });
}
// ✕ לארכיון (אפשר להחזיר משם). התזכורת שעוד לא הגיעה יורדת מהיומן
async function keepDelete(it) {
    const w = keepW(it);
    keepCache = keepCache.filter(x => x.id !== it.id);
    keepRenderRows();
    if (w.ev) { try { await keepSetReminder(it, null); } catch {} }
    await deleteCenterItem(it.id, 'photo');
    keepGoalRefresh(w.goal);
}

// ---------- בעוזר ----------
function keepChatStart() {
    if (!aiChatIsOpen()) return;
    aiRecipeEnd();
    aiShop = null; aiChatTool = null;
    aiChatSyncNote();
    aiChatHighlightTool('keep');
    if (aiChatAsk) aiChatAsk.forEach(el => el && el.remove());
    const ask = aiChatBubble(t('keep_empty'), 'bot', 'is-ask is-waiting');
    const row = aiChatChips(keepChatPickChips());
    aiChatAsk = [ask, row].filter(Boolean);
}
// "לצלם" (ישר המצלמה) ו"לבחור תמונה"
function keepChatPickChips() {
    return [
        { label: t('keep_shoot'), icon: AI_CHAT_SVG.camera, cls: 'ai-chat-dest', onClick: keepChatShoot },
        { label: t('keep_pick'), icon: KEEP_PIC_SVG, cls: 'ai-chat-dest', onClick: () => keepPick(keepChatPhoto) },
    ];
}
// בפעם הראשונה של כל משתמש - שאלה בשיחה לפני שהמצלמה נפתחת
function keepChatShoot() {
    if (keepCamOk()) { keepShoot(keepChatPhoto); return; }
    if (!aiChatIsOpen()) return;
    if (aiChatAsk) aiChatAsk.forEach(el => el && el.remove());
    const ask = aiChatBubble(t('keep_cam_ask'), 'bot', 'is-ask is-waiting keep-cam-ask');
    const row = aiChatChips([
        { label: t('keep_cam_yes'), icon: AI_CHAT_SVG.camera, cls: 'ai-chat-dest', onClick: () => {
            try { localStorage.setItem(keepCamKey(), '1'); } catch {}
            keepShoot(keepChatPhoto);
            keepChatStart();
        } },
        { label: t('apptour_later'), onClick: keepChatStart },
    ]);
    aiChatAsk = [ask, row].filter(Boolean);
}
function keepChatPhoto(file) {
    if (!aiChatIsOpen()) { keepOpenNew(file); return; }
    const body = aiChatBody();
    aiChatAskCalm();
    if (aiChatAsk) aiChatAsk.forEach(el => el && el.remove());
    aiChatAsk = null;
    body.querySelectorAll('.keep-chat').forEach(x => x.remove());
    aiFoodPhotoBubble(file);
    const im = body.querySelector('.ai-chat-msg.is-photo:last-child img');
    if (im) im.alt = t('keep_title');
    const card = document.createElement('div');
    card.className = 'ai-food-card keep-chat';
    card.appendChild(keepForm({
        file, inChat: true,
        onCancel: () => { card.remove(); aiChatSay(t('ai_chat_ask_more') || t('ai_chat_hi'), aiChatToolChips()); },
        onDone: it => {
            card.remove();
            if (!aiChatIsOpen()) return;
            aiChatHighlightTool(null);
            aiChatSay(t('keep_saved'), [
                { label: t('gp_open'), onClick: () => { closeAiChat(); openKeepPage(it.id); } },
                ...keepChatPickChips(),
            ], 'is-ok');
        },
    }));
    body.appendChild(card);
    setTimeout(() => card.scrollIntoView({ block: 'nearest' }), 60);
}

// ---------- בתוך היעד: התמונות שצורפו, בראש היעד ----------
function keepGoalStrip(goal, panel) {
    const rows = keepCache.filter(it => keepW(it).goal === goal.id);
    if (!rows.length) return;
    const box = document.createElement('div');
    box.className = 'keep-strip' + (rows.length === 1 ? ' is-one' : '');
    rows.forEach(it => {
        const w = keepW(it), f = document.createElement('figure');
        f.className = 'keep-fig';
        f.innerHTML = `<button type="button" class="keep-fig-b${w.k === 'n' ? ` is-note tint-${keepTint(it)}` : ''}" aria-label="${keepEsc(keepName(it))}">${w.k === 'n' ? `<b dir="auto">${keepEsc(keepTitle(it))}</b><span dir="auto">${keepEsc(keepCut(w.txt, 120))}</span>` : keepImg(rows.length === 1 ? w.p : (w.th || w.p), keepName(it))}</button>${keepTitle(it) && w.k !== 'n' ? `<figcaption dir="auto">${keepEsc(keepTitle(it))}</figcaption>` : ''}<button type="button" class="keep-fig-x" aria-label="${keepEsc(t('keep_goal_off'))}" title="${keepEsc(t('keep_goal_off'))}">✕</button>`;
        f.querySelector('.keep-fig-b').onclick = () => keepOpenItem(it);
        f.querySelector('.keep-fig-x').onclick = async () => { const nw = { ...w }; delete nw.goal; if (await keepPatch(it, { work: nw })) keepGoalRefresh(goal.id); else showAppToast(t('nm_save_error'), 'error'); };
        box.appendChild(f);
    });
    const head = panel.querySelector(':scope > .gv-dd') || panel.querySelector('.gv-goal-head');
    if (head) head.after(box); else panel.prepend(box);
    keepFill(box);
}
let keepPanelGoal = null;
function keepGoalRefresh(id) { if (id && keepPanelGoal && keepPanelGoal.id === id && document.getElementById('vision-drawer-overlay')?.classList.contains('open')) renderGoalPanel(keepGoalOf(id) || keepPanelGoal); }
if (typeof renderGoalPanel === 'function') {
    const keepOrigPanel = renderGoalPanel;
    renderGoalPanel = function (goal) {
        const r = keepOrigPanel.apply(this, arguments);
        keepPanelGoal = goal || null;
        const panel = document.getElementById('gv-goal');
        try { if (goal && panel) keepGoalStrip(goal, panel); } catch (e) { console.warn('keep strip', e); }
        return r;
    };
}

// ---------- התזכורת עם התמונה, והקובץ המצורף באירוע ----------
if (typeof showReminderPopup === 'function') {
    const keepOrigPopup = showReminderPopup;
    showReminderPopup = function (title, text, source) {
        const r = keepOrigPopup.apply(this, arguments);
        document.querySelectorAll('.keep-rem').forEach(x => x.remove());
        const it = source && source.sourceId ? keepCache.find(x => keepW(x).ev && keepW(x).ev === source.sourceId) : null;
        const h = document.getElementById('reminder-popup-title');
        if (it && h && keepW(it).p) {
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'keep-rem'; b.setAttribute('aria-label', keepName(it));
            b.innerHTML = keepImg(keepW(it).th || keepW(it).p, '');
            b.onclick = () => { closeModal('modal-reminder-popup'); openKeepPage(it.id); };
            h.before(b);
            keepFill(b);
        }
        return r;
    };
}
const keepIsFile = p => /\/keep-[^/]+$/.test(String(p || ''));
if (typeof calxOpenFile === 'function') {
    const keepOrigOpen = calxOpenFile;
    calxOpenFile = function (f) { const it = f && keepIsFile(f.p) ? keepCache.find(x => keepW(x).p === f.p) : null; if (it) { keepOpenItem(it); return Promise.resolve(); } return keepOrigOpen.apply(this, arguments); };
}
// האירוע נמחק מהיומן - התמונה עצמה נשארת כאן
if (typeof calxDropFileIfUnused === 'function') {
    const keepOrigDrop = calxDropFileIfUnused;
    calxDropFileIfUnused = async function (path) { if (keepIsFile(path)) return; return keepOrigDrop.apply(this, arguments); };
}

// ---------- הארכיון: התמונה הקטנה ליד השם, ומחיקה לצמיתות מוחקת גם את הקבצים ----------
function keepArchiveThumb(li, item) {
    const w = keepW(item);
    if (!w.p || w.k === 'n') return;
    const s = document.createElement('span');
    s.className = 'keep-arch';
    s.innerHTML = keepImg(w.th || w.p, '');
    li.appendChild(s);
    keepFill(s);
}
async function keepDropFiles(rows) {
    const paths = (rows || []).flatMap(r => [keepW(r).p, keepW(r).th]).filter(keepIsFile);
    for (let i = 0; i < paths.length; i += 100) { try { await supabaseClient.storage.from(KEEP_BUCKET).remove(paths.slice(i, i + 100)); } catch {} }
}
if (typeof permanentlyDeleteArchivedNote === 'function') {
    const keepOrigPerm = permanentlyDeleteArchivedNote;
    permanentlyDeleteArchivedNote = async function (id, type) {
        const rows = type === 'photo' ? (await supabaseClient.from('my_center_tasks').select('id, work').eq('id', id).eq('user_id', currentUserId)).data : null;
        const r = await keepOrigPerm.apply(this, arguments);
        if (rows) await keepDropFiles(rows);
        return r;
    };
}
if (typeof emptyNotesArchive === 'function') {
    const keepOrigEmpty = emptyNotesArchive;
    emptyNotesArchive = async function (type) {
        if (type !== 'photo') return keepOrigEmpty.apply(this, arguments);
        const q = () => supabaseClient.from('my_center_tasks').select('id, work').eq('user_id', currentUserId).eq('task_type', 'photo').eq('is_deleted', true);
        const before = (await q()).data || [];
        await keepOrigEmpty.apply(this, arguments);
        const left = new Set(((await q()).data || []).map(r => r.id));
        await keepDropFiles(before.filter(r => !left.has(r.id)));
    };
}
