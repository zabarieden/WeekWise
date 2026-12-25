// 🎨 סגנון האייקונים (בקשתה 2026-12-23): "מה שיש היום להשאיר כמובן", ובפרימיום עוד 5 לבחירה - 1, 8, 6, 5, 9
// (קו נקי, כחול לילה, זהב זוהר, ניאון ורוד וסגול, מתכת כהה), בהגדרות אחד לפני הסמל של העוזר.
// המראה חל על כל האייקונים המצוירים (.mi) - בתפריט ☰, בכל תת-רשימה ובהגדרות - דרך משתני --il-* ב-theme.css:
// html.il-on.il-N. הבחירה נשמרת במכשיר לכל משתמש (weekwise_icon_look_{u}) ועוברת לכל המכשירים (SYNC_LS_KEYS).
// weekwise_last_icon_look = מה שהוחל בפעם האחרונה, כדי שהסקריפט הקטן בראש index.html יחיל אותו לפני הציור.
// בלי פרימיום (או כשהוא נגמר) - המראה של היום, בשקט; הבחירה עצמה נשארת שמורה לפעם הבאה
const ICON_LOOKS = ['0', '1', '8', '6', '5', '9'];
// one icon of the ☰ menu in each small row (her ask 12-24: "הכל בקטן" - the mini menu page beside it shows the rest)
const ICON_LOOK_SAMPLE = ['mi-goals'];
// 👀 the preview list above the cards (her ask 12-23: "רשימה תצוגה קדמית כזו שיראו איך זה נראה") - real ☰ menu rows
// since 12-25 (her ask: "שיראה כמו ההמבורגר שיבינו מזה"): a small ☰ menu across the whole width, 4 rows like the real menu cards
const ICON_LOOK_PREVIEW = ['m-vision', 'm-books', 'm-sport', 'm-routine'];
function iconLookEsc(v) { return String(v).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }
function iconLookName(n) { return typeof t === 'function' ? t('icon_look_' + n) : n; }
function iconLookSampleHtml() { return ICON_LOOK_SAMPLE.map(c => document.querySelector(`.hamburger-drawer svg.${c}`)).filter(Boolean).map(svg => svg.outerHTML).join(''); }
// a locked look shown only in the preview (before Premium) - never applied to the app
let iconLookPeek = null;

function iconLookKey() { return 'weekwise_icon_look_' + (typeof currentUserId !== 'undefined' && currentUserId ? currentUserId : ''); }
function iconLookSaved() {
    try { const v = localStorage.getItem(iconLookKey()); return ICON_LOOKS.includes(v) ? v : '0'; } catch { return '0'; }
}
function iconLookAllowed(id) { return id === '0' || (typeof isPremiumUser !== 'undefined' && !!isPremiumUser); }

function applyIconLook(id) {
    id = ICON_LOOKS.includes(id) ? id : '0';
    const h = document.documentElement;
    ICON_LOOKS.forEach(n => h.classList.remove('il-' + n));
    h.classList.toggle('il-on', id !== '0');
    if (id !== '0') h.classList.add('il-' + id);
    try { localStorage.setItem('weekwise_last_icon_look', id); } catch { /* blocked storage */ }
    document.querySelectorAll('.icon-look-swatch').forEach(b => {
        const on = b.dataset.iconLook === id;
        b.classList.toggle('selected', on);
        b.setAttribute('aria-pressed', String(on));
    });
    renderIconLookPreview();
}

function iconLookCurrent() {
    const h = document.documentElement;
    return h.classList.contains('il-on') ? (ICON_LOOKS.find(n => n !== '0' && h.classList.contains('il-' + n)) || '0') : '0';
}

function selectIconLook(id) {
    if (!ICON_LOOKS.includes(id)) return;
    // locked: show it in the preview list first; the Premium button is right under it
    if (!iconLookAllowed(id)) { iconLookPeek = id; renderIconLookPreview(); return; }
    iconLookPeek = null;
    try { if (id === '0') localStorage.removeItem(iconLookKey()); else localStorage.setItem(iconLookKey(), id); } catch { /* blocked storage */ }
    applyIconLook(id);
}

async function loadIconLookSetting() {
    // before the premium check ends - keep what the little boot script already put on (no flash back to today's look)
    const known = typeof premiumStatusKnown === 'undefined' || !!premiumStatusKnown;
    if (known) { const id = iconLookSaved(); applyIconLook(iconLookAllowed(id) ? id : '0'); }
    if (iconLookPeek && iconLookAllowed(iconLookPeek)) iconLookPeek = null;
    renderIconLookPicker();
}

// the preview list: the same rows as the ☰ menu (icon + name), drawn in the chosen look - or in a locked look being peeked at
function renderIconLookPreview() {
    const box = document.getElementById('icon-look-preview');
    if (!box) return;
    const n = iconLookPeek || iconLookCurrent();
    const rows = ICON_LOOK_PREVIEW.map(tour => {
        const item = document.querySelector(`.hamburger-drawer [data-tour="${tour}"]`);
        const ic = item && item.querySelector('.hamburger-drawer-item-icon');
        const ti = item && item.querySelector('.hamburger-drawer-item-title');
        if (!ic || !ti) return '';
        const icon = ic.cloneNode(true);
        // ⏰ or the drawn clock - by the look shown HERE (the page rule follows the whole app's look)
        icon.querySelectorAll(n === '0' ? '.il-only' : '.il-emoji').forEach(x => x.remove());
        icon.querySelectorAll('.il-only, .il-emoji').forEach(x => x.classList.remove('il-only', 'il-emoji'));
        icon.className = 'icon-look-prev-ic';
        const key = ti.getAttribute('data-i18n');
        const name = iconLookEsc(ti.textContent.trim());
        return `<div class="icon-look-prev-row">${icon.outerHTML}<span class="icon-look-prev-name"${key ? ` data-i18n="${key}"` : ''}>${name}</span></div>`;
    }).join('');
    box.className = `icon-look-preview il-on il-${n}`;
    // the head of the ☰ menu: three lines + the name of the look shown
    box.innerHTML = `<div class="icon-look-prev-head"><span class="icon-look-prev-burger"><i></i><i></i><i></i></span><span class="icon-look-prev-title" data-i18n="icon_look_${n}">${iconLookEsc(iconLookName(n))}</span></div>${rows}`;
    // the closed fold shows the applied look: its icon + its name
    const cur = iconLookCurrent();
    const foldIc = document.getElementById('icon-look-fold-ic');
    if (foldIc) { foldIc.className = `settings-fold-dots icon-look-fold-ic il-on il-${cur}`; foldIc.innerHTML = iconLookSampleHtml(); }
    const foldName = document.getElementById('icon-look-fold-name');
    if (foldName) { foldName.setAttribute('data-i18n', 'icon_look_' + cur); foldName.textContent = iconLookName(cur); }
    const unlock = document.getElementById('icon-look-unlock');
    if (unlock) unlock.classList.toggle('hidden', !iconLookPeek);
    document.querySelectorAll('.icon-look-swatch').forEach(b => b.classList.toggle('peek', !!iconLookPeek && b.dataset.iconLook === iconLookPeek));
}

// the cards: the same drawings as the menu, each card in its own look (il-on il-N on the card itself)
function renderIconLookPicker() {
    const grid = document.getElementById('icon-look-grid');
    if (!grid) return;
    const icons = iconLookSampleHtml();
    const cur = iconLookCurrent();
    const locked = !(typeof isPremiumUser !== 'undefined' && isPremiumUser);
    grid.innerHTML = ICON_LOOKS.map(n => {
        // circles (her ask 12-25) - the name is in the tooltip / screen reader and in the ☰ head under them
        const esc = iconLookEsc(iconLookName(n));
        return `<button type="button" class="theme-swatch icon-look-swatch il-on il-${n}${n === cur ? ' selected' : ''}" data-icon-look="${n}" aria-pressed="${n === cur}" title="${esc}" aria-label="${esc}" data-i18n-title="icon_look_${n}" data-i18n-aria-label="icon_look_${n}" onclick="selectIconLook('${n}')">`
            + `<span class="icon-look-icons" aria-hidden="true">${icons}</span>`
            + (n === '0' ? '' : `<span class="theme-swatch-lock${locked ? '' : ' hidden'}">🔒</span>`) + '</button>';
    }).join('');
    renderIconLookPreview();
}

// (the names follow the language by themselves - data-i18n)
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderIconLookPicker); else renderIconLookPicker();
