// ============================================================================================================
// 🔗 קישורים + 📋 הרשימות שלי (בקשתה 2026-12-12)
// קישורים: "להוסיף מקום שיהיה לקישורים ולפי קטגוריות וגם חיפוש... וגם שיהיה אפשר לפתוח את הקישור משם (שיהיה בתור הרשימות)",
// "קטגוריה חדשה, והסדר יהיה - משימות לעבודה - קישורים - פתקים - רשימת קניות". נשמר ב-my_center_tasks (task_type 'link'),
// והפרטים בעמודה work (jsonb, כמו במשימות לעבודה): url, cat (קטגוריה מוכנה) או catx (קטגוריה שכתבו לבד). אפשר גם לשתף קישור
// מאפליקציה אחרת (אנדרואיד, share_target ב-manifest.json → sw.js → ?sharelink=)
// הרשימות שלי (במקום כספת סיסמאות - "להוסיף אפשרות בהגדרות של משהו כמו פתקים רק עיצוב משלהם ודברים משלהם והקטגוריה תהיה
// מה שהם יחליטו"): כל רשימה עם שם, אייקון, צבע ומראה משלה - ב-calPrefs.myLists (זהה בכל המכשירים). הפריטים ב-my_center_tasks
// (task_type 'custom', work.list = ה-id של הרשימה). נפתחות מהתפריט, אחרי רשימת הקניות
// ============================================================================================================

function lnkEsc(s) { return escapeHtmlForReport(s == null ? '' : String(s)); }
function lnkW(it) { return it && it.work && typeof it.work === 'object' ? it.work : {}; }
function lnkHue(s) { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.codePointAt(0)) % 360; return h; }

// ---------- 🔗 קישורים ----------
// 🔘 מתג "קישורים במסך הבית" (בקשתה 2026-12-12: "להוסיף פה מתג לקישורים אם רוצים... ושבהתחלה לא יהיה"): כבוי עד שמדליקים,
// ורק כשהוא דלוק הקישורים מופיעים גם בכפתור הרשימות הקטן במסך הבית. בתפריט ☰ ובחיפוש בבית הם תמיד - מיד אחרי "משימות
// לעבודה" (בקשתה 2026-12-12: "שהקישורים יהיו פה תמיד מתחת למחשב כמו שהיה"). נשמר בחשבון (calPrefs.linksOn) - זהה בכל
// המכשירים. המתג בהגדרות › התאמה אישית, בתחתית דף הקישורים וגם בשלב של הקישורים בסיור
function lnkIsOn() { return !!(typeof calPrefs !== 'undefined' && calPrefs && calPrefs.linksOn); }
function lnkApplyOn() {
    const on = lnkIsOn();
    document.querySelectorAll('#home-lists-links').forEach(el => el.classList.toggle('hidden', !on));
    document.querySelectorAll('#links-on-toggle, input[data-mirror="links-on-toggle"]').forEach(cb => { cb.checked = on; });
}
async function toggleLinksOn(on) {
    if (typeof on !== 'boolean') { const tg = document.getElementById('links-on-toggle'); on = !!(tg && tg.checked); }
    if (typeof calLoadServerPrefs === 'function') { try { await calLoadServerPrefs(); } catch {} }
    if (typeof calSavePrefs === 'function') calSavePrefs({ linksOn: on });
    lnkApplyOn();
}
// בסיור: כפתור אחד שמדליק / מכבה, ואז השלב מוצג שוב - עם הקישורים מודגשים בתפריט
function lnkTourMount(box) {
    if (!box) return;
    const on = lnkIsOn();
    box.innerHTML = `<button type="button" class="app-tour-opt${on ? ' is-on' : ''}" aria-pressed="${on}" data-lnk-on><span class="app-tour-opt-icon" aria-hidden="true">🔗</span><span class="app-tour-opt-name">${lnkEsc(t('links_on_label'))}</span></button>`;
    box.querySelector('[data-lnk-on]').onclick = async () => {
        await toggleLinksOn(!lnkIsOn());
        if (typeof appTourActive !== 'undefined' && appTourActive && typeof appTourShow === 'function') appTourShow();
        else lnkTourMount(box);
    };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { try { lnkApplyOn(); } catch {} });
else { try { lnkApplyOn(); } catch {} }
if (typeof calLoadServerPrefs === 'function') {
    const lnkOrigLoad = calLoadServerPrefs;
    calLoadServerPrefs = async function () { const r = await lnkOrigLoad.apply(this, arguments); try { lnkApplyOn(); } catch {} return r; };
}
const LNK_CATS =['recipes', 'life', 'health', 'work', 'learn', 'shop', 'ideas'];
let lnkCache = [];
let lnkQuery = '';
let lnkCat = '';   // '' = הכול; 'k:<מפתח>' קטגוריה מוכנה; 'x:<שם>' קטגוריה שכתבו לבד
function lnkUrl(u) { const s = String(u || '').trim(); if (!s) return ''; return /^https?:\/\//i.test(s) ? s : 'https://' + s.replace(/^\/+/, ''); }
function lnkValid(u) { try { const x = new URL(lnkUrl(u)); return /^https?:$/.test(x.protocol) && x.hostname.includes('.') && !/\s/.test(x.hostname); } catch { return false; } }
function lnkHost(u) { try { return new URL(lnkUrl(u)).hostname.replace(/^www\./, ''); } catch { return String(u || ''); } }
function lnkCatKey(w) { return w.cat && LNK_CATS.includes(w.cat) ? 'k:' + w.cat : w.catx ? 'x:' + w.catx : ''; }
function lnkCatName(key) { return key.startsWith('k:') ? t('links_cat_' + key.slice(2)) : key.slice(2); }
function lnkCatsInUse() {
    const keys = [...new Set(lnkCache.map(it => lnkCatKey(lnkW(it))).filter(Boolean))];
    const rank = k => k.startsWith('k:') ? LNK_CATS.indexOf(k.slice(2)) : 100;
    return keys.sort((a, b) => rank(a) - rank(b) || lnkCatName(a).localeCompare(lnkCatName(b), currentLang));
}

// loadCenterItems('link') קורא לכאן
function renderLinksList(data) { lnkCache = Array.isArray(data) ? data : []; lnkRender(); }
function lnkRender() {
    const list = document.getElementById('link-list');
    if (!list) return;
    const host = list.parentElement;
    let tools = host.querySelector('.lnk-tools');
    if (!tools) {
        tools = document.createElement('div');
        tools.className = 'lnk-tools';
        host.insertBefore(tools, list);
        tools.addEventListener('input', e => { if (e.target.id === 'lnk-q') { lnkQuery = e.target.value; lnkRenderRows(); } });
        tools.addEventListener('click', e => {
            const c = e.target.closest('[data-lnk-cat]');
            if (!c) return;
            lnkCat = lnkCat === c.dataset.lnkCat ? '' : c.dataset.lnkCat;
            lnkRender();
        });
    }
    // 🔘 אותו מתג כמו בהגדרות, בתחתית הדף
    let onRow = host.querySelector('.lnk-on-row');
    if (!onRow) {
        onRow = document.createElement('div');
        onRow.className = 'cat-switch-row lnk-on-row';
        onRow.innerHTML = `<span class="cat-switch-label"></span><label class="switch"><input type="checkbox" data-mirror="links-on-toggle" onchange="catMirrorToggle(this)"><span class="switch-slider"></span></label>`;
        host.appendChild(onRow);
    }
    onRow.querySelector('.cat-switch-label').textContent = t('links_on_label');
    onRow.querySelector('input').checked = lnkIsOn();
    const cats = lnkCatsInUse();
    if (lnkCat && !cats.includes(lnkCat)) lnkCat = '';
    const count = k => lnkCache.filter(it => lnkCatKey(lnkW(it)) === k).length;
    // בלי "הכול": אף קטגוריה לא בחורה = הכול, ונגיעה שנייה באותה קטגוריה מבטלת אותה
    tools.innerHTML = lnkCache.length ? `<label class="lnk-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><input type="search" id="lnk-q" maxlength="80" value="${lnkEsc(lnkQuery)}" placeholder="${lnkEsc(t('links_search_ph'))}" aria-label="${lnkEsc(t('links_search_ph'))}" autocomplete="off"></label>
        ${cats.length > 1 ? `<div class="wk2-chips lnk-cats">${cats.map(k => `<button type="button" class="wk2-chip${lnkCat === k ? ' is-on' : ''}" data-lnk-cat="${lnkEsc(k)}" aria-pressed="${lnkCat === k}">${lnkEsc(lnkCatName(k))} <small>${count(k)}</small></button>`).join('')}</div>` : ''}` : '';
    lnkRenderRows();
}
function lnkRenderRows() {
    const list = document.getElementById('link-list');
    if (!list) return;
    const q = lnkQuery.trim().toLowerCase();
    const rows = lnkCache.filter(it => {
        const w = lnkW(it), k = lnkCatKey(w);
        if (lnkCat && k !== lnkCat) return false;
        return !q || [it.content, w.url, k ? lnkCatName(k) : ''].some(s => String(s || '').toLowerCase().includes(q));
    });
    list.innerHTML = '';
    if (!lnkCache.length || !rows.length) {
        const li = document.createElement('li');
        li.className = 'lnk-empty';
        li.innerHTML = lnkCache.length ? `<span>${lnkEsc(t('links_none'))}</span>`
            : `<span>${lnkEsc(t('links_empty'))}</span><button type="button" class="wk2-pill" data-lnk-new>＋ ${lnkEsc(t('links_add'))}</button>`;
        const nb = li.querySelector('[data-lnk-new]');
        if (nb) nb.onclick = () => lnkOpenEditor();
        list.appendChild(li);
        return;
    }
    rows.forEach(it => list.appendChild(lnkRow(it)));
}
function lnkRow(it) {
    const w = lnkW(it), host = lnkHost(w.url), k = lnkCatKey(w);
    const li = document.createElement('li');
    li.className = 'lnk-item';
    li.dataset.itemId = it.id;
    const title = it.content || host;
    li.innerHTML = `<a class="lnk-main" href="${lnkEsc(lnkUrl(w.url))}" target="_blank" rel="noopener noreferrer">
            <span class="lnk-fav" style="--lh:${lnkHue(host)}" aria-hidden="true">${lnkEsc((host.replace(/[^\p{L}\p{N}]/gu, '')[0] || '#').toUpperCase())}</span>
            <span class="lnk-txt"><span class="lnk-title">${lnkEsc(title)}</span><span class="lnk-sub"><bdi class="lnk-host">${lnkEsc(host)}</bdi>${k ? `<span class="wk2-tag lnk-tag" style="--ph:${lnkHue(k)}">${lnkEsc(lnkCatName(k))}</span>` : ''}</span></span></a>
        <button type="button" class="btn-edit-item lnk-edit" aria-label="${lnkEsc(t('edit_btn'))}: ${lnkEsc(title)}" title="${lnkEsc(t('edit_btn'))}">${EDIT_ICON_SVG}</button>
        <button type="button" class="btn-delete-item" aria-label="${lnkEsc(t('workout_delete_btn'))}: ${lnkEsc(title)}">✕</button>`;
    li.querySelector('.lnk-edit').onclick = () => lnkOpenEditor(it);
    li.querySelector('.btn-delete-item').onclick = () => { lnkCache = lnkCache.filter(x => x.id !== it.id); deleteCenterItem(it.id, 'link'); };
    return li;
}

// חלון "קישור חדש" / "עריכת קישור" (אותו עיצוב כמו במשימות לעבודה). pre = { url, title } משיתוף מאפליקציה אחרת
function lnkOpenEditor(item, pre) {
    document.querySelectorAll('.wk2-ov').forEach(x => x.remove());
    const w0 = item ? lnkW(item) : {};
    let url = item ? (w0.url || '') : ((pre && pre.url) || '');
    let name = item ? (item.content && item.content !== lnkHost(w0.url) ? item.content : '') : ((pre && pre.title) || '');
    let cat = item ? lnkCatKey(w0) : (lnkCat || '');
    let other = cat.startsWith('x:');
    let otherText = other ? cat.slice(2) : '';
    if (other) cat = '';
    const customs = [...new Set(lnkCache.map(it => lnkW(it).catx).filter(Boolean))].sort((a, b) => a.localeCompare(b, currentLang));
    const ov = document.createElement('div');
    ov.className = 'wk2-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', t(item ? 'links_edit_title' : 'links_new_title'));
    const chip = (k, label) => `<button type="button" class="wk2-chip${cat === k ? ' is-on' : ''}" data-cat="${lnkEsc(k)}" aria-pressed="${cat === k}">${lnkEsc(label)}</button>`;
    const draw = () => {
        ov.innerHTML = `<div class="wk2-sheet">
            <div class="wk2-sheet-top"><b>${lnkEsc(t(item ? 'links_edit_title' : 'links_new_title'))}</b><button type="button" class="wk2-x" data-e="close" aria-label="${lnkEsc(t('close_btn'))}">✕</button></div>
            <span class="wk2-label">${lnkEsc(t('links_f_url'))}</span>
            <input type="url" class="wk2-in" id="lnk-e-url" dir="ltr" inputmode="url" maxlength="1000" value="${lnkEsc(url)}" placeholder="https://" aria-label="${lnkEsc(t('links_f_url'))}" autocomplete="off">
            <span class="wk2-label">${lnkEsc(t('links_f_name'))}</span>
            <input type="text" class="wk2-in" id="lnk-e-name" maxlength="200" value="${lnkEsc(name)}" placeholder="${lnkEsc(lnkValid(url) ? lnkHost(url) : '')}" aria-label="${lnkEsc(t('links_f_name'))}">
            <span class="wk2-label">${lnkEsc(t('links_f_cat'))}</span>
            <div class="wk2-chips">${LNK_CATS.map(k => chip('k:' + k, t('links_cat_' + k))).join('')}${customs.map(c => chip('x:' + c, c)).join('')}<button type="button" class="wk2-chip${other ? ' is-on' : ''}" data-cat="other" aria-pressed="${other}">${lnkEsc(t('nm_other'))}</button></div>
            ${other ? `<input type="text" class="wk2-in" id="lnk-e-other" maxlength="30" value="${lnkEsc(otherText)}" placeholder="${lnkEsc(t('links_cat_other_ph'))}" aria-label="${lnkEsc(t('links_cat_other_ph'))}">` : ''}
            <div class="action-buttons-wrap"><button type="button" class="btn-primary" data-e="save">${lnkEsc(t('save_generic'))}</button><button type="button" class="btn-clear-specific" data-e="close">${lnkEsc(t('cancel_btn'))}</button></div>
        </div>`;
    };
    const read = () => {
        const v = id => { const el = ov.querySelector('#' + id); return el ? el.value.trim() : null; };
        if (v('lnk-e-url') !== null) url = v('lnk-e-url');
        if (v('lnk-e-name') !== null) name = v('lnk-e-name');
        if (v('lnk-e-other') !== null) otherText = v('lnk-e-other');
    };
    draw();
    ov.addEventListener('click', async e => {
        if (e.target === ov) { ov.remove(); return; }
        const b = e.target.closest('button');
        if (!b) return;
        read();
        if (b.dataset.cat) {
            if (b.dataset.cat === 'other') { other = !other; cat = ''; }
            else { other = false; cat = cat === b.dataset.cat ? '' : b.dataset.cat; }
            draw();
            if (other) ov.querySelector('#lnk-e-other')?.focus();
            return;
        }
        if (b.dataset.e === 'close') { ov.remove(); return; }
        if (b.dataset.e !== 'save') return;
        if (!lnkValid(url)) { showAppToast(t('links_bad_url'), 'error'); ov.querySelector('#lnk-e-url')?.focus(); return; }
        b.disabled = true;
        const w = { url: lnkUrl(url).slice(0, 1000) };
        if (other && otherText) w.catx = otherText.slice(0, 30);
        else if (cat.startsWith('k:')) w.cat = cat.slice(2);
        else if (cat.startsWith('x:')) w.catx = cat.slice(2);
        const content = (name || lnkHost(url)).slice(0, 200);
        const ok = await lnkSave(item, content, w);
        if (ok) ov.remove(); else b.disabled = false;
    });
    ov.addEventListener('input', e => {
        // השם המוצע (הדומיין) מתעדכן בזמן שמדביקים כתובת
        if (e.target.id === 'lnk-e-url') { const n = ov.querySelector('#lnk-e-name'); if (n) n.placeholder = lnkValid(e.target.value) ? lnkHost(e.target.value) : ''; }
    });
    ov.addEventListener('keydown', e => { if (e.key === 'Escape') ov.remove(); });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    setTimeout(() => { const el = ov.querySelector(url ? '#lnk-e-name' : '#lnk-e-url'); if (el && !item) el.focus(); }, 60);
}
async function lnkSave(item, content, w) {
    if (item) {
        const row = { content, work: w, content_updated_at: new Date().toISOString() };
        const { error } = await supabaseClient.from('my_center_tasks').update(row).eq('id', item.id).eq('user_id', currentUserId);
        if (error) { showAppToast(t('nm_save_error'), 'error'); return false; }
        Object.assign(item, row);
    } else {
        const { data, error } = await supabaseClient.from('my_center_tasks').insert({
            user_id: currentUserId, username: currentUsername, task_type: 'link', content, is_completed: false, work: w,
        }).select().single();
        if (error || !data) { showAppToast(t('nm_save_error'), 'error'); return false; }
        lnkCache.unshift(data);
        // קישור חדש בקטגוריה אחרת מזו שמסוננת עכשיו - מראים את כולם, שלא ייראה כאילו לא נשמר
        if (lnkCat && lnkCatKey(w) !== lnkCat) lnkCat = '';
        lnkQuery = '';
    }
    lnkRender();
    return true;
}
function openLinksList() { if (typeof navigateFromMenu === 'function') navigateFromMenu('my-center-section', 'links'); }

// 📤 קישור ששותף מאפליקציה אחרת (?sharelink=, sw.js): נפתח "קישור חדש" עם הכתובת והשם - שום דבר לא נשמר בלי "שמירה"
function lnkShareCheck() {
    let params;
    try { params = new URLSearchParams(location.search); } catch { return; }
    const raw = params.get('sharelink');
    if (raw === null) return;
    const title = (params.get('sharetitle') || '').trim().slice(0, 200);
    try { params.delete('sharelink'); params.delete('sharetitle'); history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params : '') + location.hash); } catch { /* לא חשוב */ }
    const url = String(raw || '').trim();
    if (!lnkValid(url)) return;
    openLinksList();
    setTimeout(() => lnkOpenEditor(null, { url, title: title && title !== url ? title : '' }), 350);
}

// ---------- 📋 הרשימות שלי ----------
const MYL_MAX = 12;
const MYL_ICONS = ['📋', '💡', '🎬', '📚', '🎁', '✈️', '🏠', '💪', '🎵', '🌱', '⭐', '❤️', '🧺', '🍿', '🧩', '🐾'];
// ＋ עוד 20 אייקונים במקופל (בקשתה 2026-12-12: "תוסיף גם עוד אפשרויות נגיד עד 20 אפשרויות שונות אבל שיהיה מקופל ומי שרוצה
// שיפתח את זה"). נפתח לבד כשהאייקון של הרשימה הוא אחד מהם
const MYL_ICONS_MORE = ['🛒', '🍳', '🧁', '☕', '🍷', '🎮', '🎨', '📷', '🧳', '🗺️', '🏖️', '🚗', '💼', '💰', '🎓', '🩺', '💊', '🧸', '👶', '🌸'];
const MYL_ICONS_ALL = MYL_ICONS.concat(MYL_ICONS_MORE);
const MYL_COLORS = { pink: '#f472b6', purple: '#a78bfa', blue: '#60a5fa', teal: '#2dd4bf', green: '#4ade80', gold: '#fbbf24', orange: '#fb923c' };
// 🎨 מראות שונים באמת (בקשתה 2026-12-12: "פתקים שורות ומחברת נראה אותו הדבר... אחד עם סימן וי ליד... טבלאות... עוד כמה שונים"):
// check = ריבוע ✓ ליד כל שורה (המומלץ, ברירת המחדל), table = שתי עמודות עם שמות משלה (l.cols) + ✓, num = ממוספרת לפי סדר ההוספה,
// tiles = אריחים, sticky = פתקים דביקים, book = מחברת. ערכים ישנים: cards → check, lines → book
const MYL_LOOKS = ['check', 'table', 'num', 'tiles', 'sticky', 'book'];
const MYL_LOOK_OLD = { cards: 'check', lines: 'book' };
function mylLook(l) { const k = l && l.look; return MYL_LOOKS.includes(k) ? k : (MYL_LOOK_OLD[k] || 'check'); }
// שמות העמודות בטבלה (ברירת מחדל: "פריט" / "פרטים")
function mylCols(l) {
    const c = l && Array.isArray(l.cols) ? l.cols : [];
    return [String(c[0] || '').trim() || t('mylists_col_item'), String(c[1] || '').trim() || t('mylists_f_note')];
}
// ציור קטן של כל מראה בבחירה
function mylDemo(k) {
    const n = { check: 3, table: 9, num: 3, tiles: 4, sticky: 2, book: 3 }[k] || 3;
    return `<span class="myl-look-demo myl-demo-${k}" aria-hidden="true">${'<i></i>'.repeat(n)}</span>`;
}
let mylCache = [];
let mylOpenId = null;
function mylLists() {
    const v = typeof calPrefs !== 'undefined' && calPrefs && Array.isArray(calPrefs.myLists) ? calPrefs.myLists : [];
    return v.filter(l => l && typeof l === 'object' && l.id && l.name).slice(0, MYL_MAX);
}
function mylGet(id) { return mylLists().find(l => l.id === id) || null; }
function mylColor(l) { return MYL_COLORS[l && l.color] || MYL_COLORS.purple; }
function mylSaveLists(lists) {
    if (typeof calSavePrefs === 'function') calSavePrefs({ myLists: lists });
    mylMenusRender();
    if (mylOpenId) mylRender();
}

// בתפריט (קטע "רשימות") ובתפריט הרשימות הקטן במסך הבית - אחרי רשימת הקניות
function mylMenusRender() {
    const lists = mylLists();
    const shopItem = document.querySelector('.hamburger-drawer-item[data-tour="m-shopping"]');
    document.querySelectorAll('.myl-menu-item').forEach(x => x.remove());
    if (shopItem) {
        let after = shopItem;
        lists.forEach(l => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'hamburger-drawer-item myl-menu-item';
            b.innerHTML = `<span class="hamburger-drawer-item-icon">${lnkEsc(l.icon || '📋')}</span><span class="hamburger-drawer-item-title"></span>`;
            b.querySelector('.hamburger-drawer-item-title').textContent = l.name;
            b.onclick = () => mylOpenList(l.id);
            after.after(b);
            after = b;
        });
    }
    const homeShop = document.querySelector('#home-lists-menu [onclick="openHomeList(\'shopping\')"]');
    document.querySelectorAll('.myl-home-pick').forEach(x => x.remove());
    if (homeShop) {
        let after = homeShop;
        lists.forEach(l => {
            const b = document.createElement('button');
            b.type = 'button';
            b.setAttribute('role', 'menuitem');
            b.className = 'home-lists-pick myl-home-pick';
            b.title = l.name;
            b.setAttribute('aria-label', l.name);
            b.innerHTML = `<span class="myl-home-ic" aria-hidden="true">${lnkEsc(l.icon || '📋')}</span>`;
            b.onclick = () => { if (typeof closeHomeListsMenu === 'function') closeHomeListsMenu(); mylOpenList(l.id); };
            after.after(b);
            after = b;
        });
    }
    const n = document.getElementById('myl-settings-count');
    if (n) n.textContent = lists.length ? String(lists.length) : '';
}
document.addEventListener('DOMContentLoaded', () => { try { mylMenusRender(); } catch {} });
if (typeof calLoadServerPrefs === 'function') {
    const mylOrigLoad = calLoadServerPrefs;
    calLoadServerPrefs = async function () { const r = await mylOrigLoad.apply(this, arguments); try { mylMenusRender(); if (mylOpenId) mylRender(); } catch {} return r; };
}

function mylOpenList(id) {
    if (!mylGet(id)) return;
    mylOpenId = id;
    if (typeof navigateFromMenu === 'function') navigateFromMenu('my-center-section', 'mylist');
    mylRender();
    // 🗑️ הארכיון של הרשימה הזו (תמיד בתחתית, עם מספר כשיש בו משהו)
    if (typeof refreshNotesArchiveCount === 'function') refreshNotesArchiveCount('custom');
}
// loadCenterItems('custom') קורא לכאן
function renderMyListItems(data) { mylCache = Array.isArray(data) ? data : []; mylRender(); }
function mylRender() {
    const card = document.getElementById('myl-card');
    const list = document.getElementById('custom-list');
    if (!card || !list) return;
    const l = mylGet(mylOpenId);
    if (!l) { list.innerHTML = ''; return; }
    card.style.setProperty('--myl', mylColor(l));
    const look = mylLook(l);
    MYL_LOOKS.concat(Object.keys(MYL_LOOK_OLD)).forEach(k => card.classList.toggle('myl-look-' + k, look === k));
    const title = document.getElementById('myl-title');
    if (title) title.innerHTML = `<span class="myl-title-ic" aria-hidden="true">${lnkEsc(l.icon || '📋')}</span> ${lnkEsc(l.name)}`;
    const q = document.getElementById('myl-quick');
    if (q) { q.placeholder = t('mylists_add_ph'); q.setAttribute('aria-label', t('mylists_add_ph')); }
    // ממוספרת - לפי סדר ההוספה (הראשון = 1); השאר - החדש למעלה. מה שסומן ✓ - בסוף
    const byDate = (a, b) => look === 'num' ? String(a.created_at || '').localeCompare(String(b.created_at || '')) : String(b.created_at || '').localeCompare(String(a.created_at || ''));
    const items = mylCache.filter(it => lnkW(it).list === l.id)
        .sort((a, b) => look === 'num' ? byDate(a, b) : ((a.is_completed - b.is_completed) || byDate(a, b)));
    list.innerHTML = '';
    if (!items.length) { const li = document.createElement('li'); li.className = 'lnk-empty'; li.innerHTML = `<span>${lnkEsc(t('mylists_empty'))}</span>`; list.appendChild(li); return; }
    if (look === 'table') {
        const [c1, c2] = mylCols(l);
        const th = document.createElement('li');
        th.className = 'myl-th';
        th.setAttribute('aria-hidden', 'true');
        th.innerHTML = `<span class="myl-th-ok">✓</span><span>${lnkEsc(c1)}</span><span>${lnkEsc(c2)}</span><span></span>`;
        list.appendChild(th);
    }
    items.forEach((it, i) => list.appendChild(mylRow(it, look, l, i)));
}
function mylRow(it, look, l, i) {
    const li = document.createElement('li');
    li.className = 'myl-item' + (it.is_completed ? ' is-done' : '');
    li.dataset.itemId = it.id;
    const note = String(lnkW(it).note || '');
    const [, c2] = mylCols(l);
    li.innerHTML = `${look === 'num' ? `<span class="myl-num" aria-hidden="true">${i + 1}</span>` : ''}<button type="button" class="btn-complete-item${it.is_completed ? ' checked' : ''}" aria-pressed="${!!it.is_completed}" aria-label="✓ ${lnkEsc(it.content)}">${it.is_completed ? '✓' : ''}</button>
        <button type="button" class="myl-text"><span class="myl-main"></span>${look !== 'table' && note ? '<span class="myl-note"></span>' : ''}</button>
        ${look === 'table' ? `<button type="button" class="myl-text myl-c2" aria-label="${lnkEsc(c2)}: ${lnkEsc(note || '–')}"></button>` : ''}
        <button type="button" class="btn-delete-item" aria-label="${lnkEsc(t('workout_delete_btn'))}: ${lnkEsc(it.content)}">✕</button>`;
    li.querySelector('.myl-main').textContent = it.content;
    const noteEl = li.querySelector('.myl-note, .myl-c2');
    if (noteEl) noteEl.textContent = note;
    li.querySelector('.btn-complete-item').onclick = () => mylToggleDone(it);
    li.querySelectorAll('.myl-text').forEach(b => { b.onclick = () => mylEditItem(it, b.classList.contains('myl-c2')); });
    li.querySelector('.btn-delete-item').onclick = () => { mylCache = mylCache.filter(x => x.id !== it.id); deleteCenterItem(it.id, 'custom'); };
    return li;
}
// בטבלה: "פריט | פרטים" (או טאב, או " - ") בשורה אחת = שתי העמודות
function mylSplitLine(s, look) {
    if (look !== 'table') return { content: s, note: '' };
    const m = s.match(/^(.+?)\s*(?:\||\t|\s[-–—]\s)\s*(.+)$/);
    return m ? { content: m[1].trim(), note: m[2].trim() } : { content: s, note: '' };
}
async function mylQuickAdd() {
    const inp = document.getElementById('myl-quick');
    const l = mylGet(mylOpenId);
    if (!inp || !l) return;
    const lines = inp.value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 30);
    if (!lines.length) { inp.focus(); return; }
    // השורה מתרוקנת מיד (כמו בפתקים) - שלא ייראה כאילו לא נוסף ויוסיפו שוב
    inp.value = '';
    const look = mylLook(l);
    const rows = lines.map(s => { const { content, note } = mylSplitLine(s, look); return { user_id: currentUserId, username: currentUsername, task_type: 'custom', content: content.slice(0, 500), is_completed: false, work: note ? { list: l.id, note: note.slice(0, 300) } : { list: l.id } }; });
    const { data, error } = await supabaseClient.from('my_center_tasks').insert(rows).select();
    if (error || !data) { inp.value = lines.join('\n'); showAppToast(t('nm_save_error'), 'error'); return; }
    mylCache = data.concat(mylCache);
    mylRender();
    inp.focus();
}
async function mylToggleDone(it) {
    const v = !it.is_completed;
    const { error } = await supabaseClient.from('my_center_tasks').update({ is_completed: v }).eq('id', it.id).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    it.is_completed = v;
    mylRender();
}
// עריכה: הטקסט + "פרטים" (בטבלה - העמודה השנייה, עם השם שלה). toNote = נגעו בעמודה השנייה - מתחילים שם
function mylEditItem(it, toNote) {
    document.querySelectorAll('.wk2-ov').forEach(x => x.remove());
    const l = mylGet(mylOpenId);
    const table = mylLook(l) === 'table';
    const [c1, c2] = mylCols(l);
    const ov = document.createElement('div');
    ov.className = 'wk2-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', t('edit_btn'));
    ov.innerHTML = `<div class="wk2-sheet">
        <div class="wk2-sheet-top"><b>${lnkEsc(t('edit_btn'))}</b><button type="button" class="wk2-x" data-e="close" aria-label="${lnkEsc(t('close_btn'))}">✕</button></div>
        ${table ? `<span class="wk2-label">${lnkEsc(c1)}</span>` : ''}
        <textarea class="wk2-in" id="myl-e-text" rows="3" maxlength="500" aria-label="${lnkEsc(table ? c1 : t('edit_btn'))}"></textarea>
        <span class="wk2-label">${lnkEsc(table ? c2 : t('mylists_f_note'))}</span>
        <textarea class="wk2-in" id="myl-e-note" rows="2" maxlength="300" aria-label="${lnkEsc(table ? c2 : t('mylists_f_note'))}"></textarea>
        <div class="action-buttons-wrap"><button type="button" class="btn-primary" data-e="save">${lnkEsc(t('save_generic'))}</button><button type="button" class="btn-clear-specific" data-e="close">${lnkEsc(t('cancel_btn'))}</button></div>
    </div>`;
    const ta = ov.querySelector('#myl-e-text');
    const noteTa = ov.querySelector('#myl-e-note');
    ta.value = it.content || '';
    noteTa.value = String(lnkW(it).note || '');
    ov.addEventListener('click', async e => {
        if (e.target === ov) { ov.remove(); return; }
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.e === 'close') { ov.remove(); return; }
        if (b.dataset.e !== 'save') return;
        const content = ta.value.trim().slice(0, 500);
        if (!content) { ta.focus(); return; }
        b.disabled = true;
        const note = noteTa.value.trim().slice(0, 300);
        const work = { ...lnkW(it) };
        if (note) work.note = note; else delete work.note;
        const row = { content, work, content_updated_at: new Date().toISOString() };
        const { error } = await supabaseClient.from('my_center_tasks').update(row).eq('id', it.id).eq('user_id', currentUserId);
        if (error) { b.disabled = false; showAppToast(t('nm_save_error'), 'error'); return; }
        Object.assign(it, row);
        ov.remove();
        mylRender();
    });
    ov.addEventListener('keydown', e => { if (e.key === 'Escape') ov.remove(); });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    setTimeout(() => (toNote ? noteTa : ta).focus(), 60);
}

// בהגדרות: "הרשימות שלי" - כל הרשימות, ＋ רשימה חדשה, ✏️ עריכה (שם, אייקון, צבע, מראה) ו-✕ מחיקה
function mylOpenManager() {
    document.querySelectorAll('.wk2-ov').forEach(x => x.remove());
    const ov = document.createElement('div');
    ov.className = 'wk2-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', t('mylists_title'));
    let confirmId = null;
    let binOpen = false;
    // 🗑️ ארכיון הרשימות שנמחקו - מקופל בתחתית; לכל רשימה מתי נמחקה (תאריך ושעה), ↩️ מחזיר אותה עם כל מה שהיה בה, ✕ מוחק לגמרי
    const binHtml = () => {
        const bin = mylBin();
        if (!bin.length) return '';
        const yr = new Date().getFullYear();
        const when = iso => { const d = new Date(iso); try { return d.toLocaleString(currentLang, d.getFullYear() === yr ? { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'numeric', year: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
        return `<details class="settings-fold myl-bin"${binOpen ? ' open' : ''}><summary class="settings-fold-head"><span class="myl-bin-ic" aria-hidden="true">${typeof BIN_SVG !== 'undefined' ? BIN_SVG : '🗑️'}</span><span class="settings-fold-title">${lnkEsc(t('notes_archive_toggle_label'))}</span><span class="notes-archive-count-badge">${bin.length}</span><span class="settings-fold-chev" aria-hidden="true"></span></summary>
            <ul class="myl-mgr myl-bin-list">${bin.map(l => `<li class="myl-mgr-row is-binned" style="--myl:${mylColor(l)}"><span class="myl-mgr-open"><span class="myl-mgr-ic" aria-hidden="true">${lnkEsc(l.icon || '📋')}</span><span class="myl-bin-txt"><span class="myl-mgr-name">${lnkEsc(l.name)}</span><time class="archive-item-date" datetime="${lnkEsc(l.deletedAt)}">${lnkEsc(when(l.deletedAt))}</time></span></span><button type="button" class="btn-edit-item" data-restore="${lnkEsc(l.id)}" title="${lnkEsc(t('notes_archive_restore_btn'))}" aria-label="${lnkEsc(t('notes_archive_restore_btn'))}: ${lnkEsc(l.name)}">↩️</button><button type="button" class="btn-delete-item" data-purge="${lnkEsc(l.id)}" aria-label="${lnkEsc(t('workout_delete_btn'))}: ${lnkEsc(l.name)}">✕</button></li>`).join('')}</ul></details>`;
    };
    const draw = () => {
        const lists = mylLists();
        ov.innerHTML = `<div class="wk2-sheet">
            <div class="wk2-sheet-top"><b>${lnkEsc(t('mylists_title'))}</b><button type="button" class="wk2-x" data-e="close" aria-label="${lnkEsc(t('close_btn'))}">✕</button></div>
            ${lists.length ? `<ul class="myl-mgr">${lists.map(l => confirmId === l.id
                ? `<li class="myl-mgr-row is-confirm" style="--myl:${mylColor(l)}"><span class="myl-mgr-q">${lnkEsc(t('mylists_del_q').replace('{name}', l.name))}</span><span class="myl-mgr-btns"><button type="button" class="wk2-pill myl-del-yes" data-del-yes="${lnkEsc(l.id)}">${lnkEsc(t('workout_delete_btn'))}</button><button type="button" class="wk2-pill" data-del-no>${lnkEsc(t('cancel_btn'))}</button></span></li>`
                : `<li class="myl-mgr-row" style="--myl:${mylColor(l)}"><button type="button" class="myl-mgr-open" data-open="${lnkEsc(l.id)}"><span class="myl-mgr-ic" aria-hidden="true">${lnkEsc(l.icon || '📋')}</span><span class="myl-mgr-name">${lnkEsc(l.name)}</span></button><button type="button" class="btn-edit-item" data-edit="${lnkEsc(l.id)}" aria-label="${lnkEsc(t('edit_btn'))}: ${lnkEsc(l.name)}">${EDIT_ICON_SVG}</button><button type="button" class="btn-delete-item" data-del="${lnkEsc(l.id)}" aria-label="${lnkEsc(t('workout_delete_btn'))}: ${lnkEsc(l.name)}">✕</button></li>`).join('')}</ul>`
                : `<p class="lnk-empty-p">${lnkEsc(t('mylists_none'))}</p>`}
            ${lists.length < MYL_MAX ? `<button type="button" class="wk2-add-step myl-new" data-e="new">＋ ${lnkEsc(t('mylists_new'))}</button>` : `<p class="lnk-empty-p">${lnkEsc(t('mylists_max').replace('{n}', MYL_MAX))}</p>`}
            ${binHtml()}
        </div>`;
    };
    draw();
    ov.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('myl-bin')) binOpen = e.target.open; }, true);
    ov.addEventListener('click', async e => {
        if (e.target === ov) { ov.remove(); return; }
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.restore) { b.disabled = true; await mylRestoreList(b.dataset.restore); draw(); return; }
        if (b.dataset.purge) { b.disabled = true; await mylPurgeList(b.dataset.purge); draw(); return; }
        if (b.dataset.e === 'close') { ov.remove(); return; }
        if (b.dataset.e === 'new') { ov.remove(); mylOpenListEditor(null, true); return; }
        if (b.dataset.open) { ov.remove(); if (typeof closeModal === 'function' && document.getElementById('modal-settings-drawer')?.classList.contains('open')) closeModal('modal-settings-drawer'); mylOpenList(b.dataset.open); return; }
        if (b.dataset.edit) { ov.remove(); mylOpenListEditor(b.dataset.edit, true); return; }
        if (b.dataset.del) { confirmId = b.dataset.del; draw(); return; }
        if (b.dataset.delNo !== undefined) { confirmId = null; draw(); return; }
        if (b.dataset.delYes) { b.disabled = true; await mylDeleteList(b.dataset.delYes); confirmId = null; draw(); }
    });
    ov.addEventListener('keydown', e => { if (e.key === 'Escape') ov.remove(); });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
}
// רשימה חדשה / עריכה. back = לחזור ל"הרשימות שלי" אחרי שמירה
function mylOpenListEditor(id, back) {
    document.querySelectorAll('.wk2-ov').forEach(x => x.remove());
    const cur = id ? mylGet(id) : null;
    if (!cur && mylLists().length >= MYL_MAX) { showAppToast(t('mylists_max').replace('{n}', MYL_MAX), 'error'); return; }
    const d = cur ? { ...cur, look: mylLook(cur), cols: Array.isArray(cur.cols) ? cur.cols.slice(0, 2) : [] } : { icon: MYL_ICONS[0], color: 'purple', look: 'check', name: '', cols: [] };
    let moreOpen = MYL_ICONS_MORE.includes(d.icon);
    const icBtn = ic => `<button type="button" class="myl-ic${d.icon === ic ? ' is-on' : ''}" data-ic="${ic}" aria-pressed="${d.icon === ic}">${ic}</button>`;
    const ov = document.createElement('div');
    ov.className = 'wk2-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', t(cur ? 'mylists_edit' : 'mylists_new'));
    const draw = () => {
        ov.innerHTML = `<div class="wk2-sheet myl-editor" style="--myl:${mylColor(d)}">
            <div class="wk2-sheet-top"><b>${lnkEsc(t(cur ? 'mylists_edit' : 'mylists_new'))}</b><button type="button" class="wk2-x" data-e="close" aria-label="${lnkEsc(t('close_btn'))}">✕</button></div>
            <span class="wk2-label">${lnkEsc(t('mylists_f_name'))}</span>
            <input type="text" class="wk2-in" id="myl-e-name" maxlength="40" value="${lnkEsc(d.name)}" aria-label="${lnkEsc(t('mylists_f_name'))}">
            <span class="wk2-label">${lnkEsc(t('mylists_f_icon'))}</span>
            <div class="myl-icons">${MYL_ICONS.map(icBtn).join('')}</div>
            <button type="button" class="myl-more-btn" data-e="more" aria-expanded="${moreOpen}"><span>${lnkEsc(t('mylists_more_icons'))}</span><span class="settings-fold-chev" aria-hidden="true"></span></button>
            ${moreOpen ? `<div class="myl-icons myl-icons-more">${MYL_ICONS_MORE.map(icBtn).join('')}</div>` : ''}
            <span class="wk2-label">${lnkEsc(t('mylists_f_color'))}</span>
            <div class="myl-colors">${Object.entries(MYL_COLORS).map(([k, c]) => `<button type="button" class="myl-sw${d.color === k ? ' is-on' : ''}" data-color="${k}" style="--sw:${c}" aria-pressed="${d.color === k}" aria-label="${lnkEsc(t('mylists_f_color'))} ${Object.keys(MYL_COLORS).indexOf(k) + 1}"></button>`).join('')}</div>
            <span class="wk2-label">${lnkEsc(t('mylists_f_look'))}</span>
            <div class="myl-looks">${MYL_LOOKS.map(k => `<button type="button" class="myl-look${d.look === k ? ' is-on' : ''}" data-look="${k}" aria-pressed="${d.look === k}">${k === 'check' ? `<span class="myl-look-best">${lnkEsc(t('mylists_look_best'))}</span>` : ''}${mylDemo(k)}<span class="myl-look-name">${lnkEsc(t('mylists_look_' + k))}</span></button>`).join('')}</div>
            ${d.look === 'table' ? `<span class="wk2-label">${lnkEsc(t('mylists_f_cols'))}</span>
            <div class="myl-cols"><input type="text" class="wk2-in" id="myl-e-c1" maxlength="30" value="${lnkEsc(d.cols[0] || '')}" placeholder="${lnkEsc(t('mylists_col_item'))}" aria-label="${lnkEsc(t('mylists_f_cols'))} 1"><input type="text" class="wk2-in" id="myl-e-c2" maxlength="30" value="${lnkEsc(d.cols[1] || '')}" placeholder="${lnkEsc(t('mylists_f_note'))}" aria-label="${lnkEsc(t('mylists_f_cols'))} 2"></div>` : ''}
            <div class="action-buttons-wrap"><button type="button" class="btn-primary" data-e="save">${lnkEsc(t('save_generic'))}</button><button type="button" class="btn-clear-specific" data-e="close">${lnkEsc(t('cancel_btn'))}</button></div>
        </div>`;
    };
    const read = () => {
        const n = ov.querySelector('#myl-e-name');
        if (n) d.name = n.value.trim();
        const a = ov.querySelector('#myl-e-c1'), b = ov.querySelector('#myl-e-c2');
        if (a && b) d.cols = [a.value.trim(), b.value.trim()];
    };
    draw();
    ov.addEventListener('click', e => {
        if (e.target === ov) { ov.remove(); if (back) mylOpenManager(); return; }
        const b = e.target.closest('button');
        if (!b) return;
        read();
        if (b.dataset.ic) d.icon = b.dataset.ic;
        else if (b.dataset.color) d.color = b.dataset.color;
        else if (b.dataset.look) d.look = b.dataset.look;
        else if (b.dataset.e === 'more') moreOpen = !moreOpen;
        else if (b.dataset.e === 'close') { ov.remove(); if (back) mylOpenManager(); return; }
        else if (b.dataset.e === 'save') {
            if (!d.name) { showAppToast(t('mylists_need_name'), 'error'); ov.querySelector('#myl-e-name')?.focus(); return; }
            const row = { id: cur ? cur.id : 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: d.name.slice(0, 40), icon: MYL_ICONS_ALL.includes(d.icon) ? d.icon : MYL_ICONS[0], color: MYL_COLORS[d.color] ? d.color : 'purple', look: MYL_LOOKS.includes(d.look) ? d.look : 'check' };
            const cols = (d.cols || []).slice(0, 2).map(s => String(s || '').trim().slice(0, 30));
            if (cols.some(Boolean)) row.cols = cols;
            const lists = mylLists();
            mylSaveLists(cur ? lists.map(l => l.id === cur.id ? row : l) : lists.concat(row));
            ov.remove();
            if (back) mylOpenManager();
            return;
        } else return;
        draw();
    });
    ov.addEventListener('keydown', e => { if (e.key === 'Escape') { ov.remove(); if (back) mylOpenManager(); } });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    setTimeout(() => { if (!cur) ov.querySelector('#myl-e-name')?.focus(); }, 60);
}
// 🗑️ מחיקת רשימה (אחרי "למחוק?" באותו חלון): לא נמחקת לגמרי - היא עוברת לארכיון שבתחתית "הרשימות שלי" (calPrefs.myListsBin,
// עד MYL_BIN_MAX), והפריטים שלה מסומנים כמחוקים עם אותו deleted_at - כדי ש↩️ יחזיר בדיוק אותם (בקשתה 2026-12-12: "שיהיה
// אפשר להחזיר חשוב"). ✕ בארכיון מוחק לגמרי
const MYL_BIN_MAX = 20;
function mylBin() {
    const v = typeof calPrefs !== 'undefined' && calPrefs && Array.isArray(calPrefs.myListsBin) ? calPrefs.myListsBin : [];
    return v.filter(l => l && typeof l === 'object' && l.id && l.name && l.deletedAt);
}
async function mylPurgeItems(id) {
    return supabaseClient.from('my_center_tasks').delete().eq('user_id', currentUserId).eq('task_type', 'custom').contains('work', { list: id });
}
async function mylDeleteList(id) {
    const l = mylGet(id);
    const at = new Date().toISOString();
    const { error } = await supabaseClient.from('my_center_tasks').update({ is_deleted: true, deleted_at: at }).eq('user_id', currentUserId).eq('task_type', 'custom').eq('is_deleted', false).contains('work', { list: id });
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    mylCache = mylCache.filter(it => lnkW(it).list !== id);
    if (mylOpenId === id) mylOpenId = null;
    const bin = mylBin().filter(x => x.id !== id);
    if (l) bin.unshift({ ...l, deletedAt: at });
    // הארכיון מלא - הישנה ביותר נמחקת לגמרי
    for (const old of bin.slice(MYL_BIN_MAX)) { try { await mylPurgeItems(old.id); } catch {} }
    if (typeof calSavePrefs === 'function') calSavePrefs({ myLists: mylLists().filter(x => x.id !== id), myListsBin: bin.slice(0, MYL_BIN_MAX) });
    mylMenusRender();
}
async function mylRestoreList(id) {
    const b = mylBin().find(x => x.id === id);
    if (!b) return false;
    if (mylLists().length >= MYL_MAX) { showAppToast(t('mylists_max').replace('{n}', MYL_MAX), 'error'); return false; }
    const { error } = await supabaseClient.from('my_center_tasks').update({ is_deleted: false, deleted_at: null }).eq('user_id', currentUserId).eq('task_type', 'custom').eq('deleted_at', b.deletedAt).contains('work', { list: id });
    if (error) { showAppToast(t('nm_save_error'), 'error'); return false; }
    const { deletedAt, ...row } = b;
    if (typeof calSavePrefs === 'function') calSavePrefs({ myLists: mylLists().concat(row), myListsBin: mylBin().filter(x => x.id !== id) });
    mylMenusRender();
    if (typeof loadCenterItems === 'function') loadCenterItems('custom');
    showAppToast(t('notes_archive_restored'));
    return true;
}
async function mylPurgeList(id) {
    const { error } = await mylPurgeItems(id);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    if (typeof calSavePrefs === 'function') calSavePrefs({ myListsBin: mylBin().filter(x => x.id !== id) });
}
