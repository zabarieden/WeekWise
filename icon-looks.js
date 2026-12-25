// 🎨 סגנון האייקונים (בקשתה 2026-12-23): "מה שיש היום להשאיר כמובן", ובפרימיום עוד 5 לבחירה - 1, 8, 6, 5, 9
// (קו נקי, כחול לילה, זהב זוהר, ניאון ורוד וסגול, מתכת כהה), בהגדרות אחד לפני הסמל של העוזר.
// המראה חל על כל האייקונים המצוירים (.mi) - בתפריט ☰, בכל תת-רשימה ובהגדרות - דרך משתני --il-* ב-theme.css:
// html.il-on.il-N. הבחירה נשמרת במכשיר לכל משתמש (weekwise_icon_look_{u}) ועוברת לכל המכשירים (SYNC_LS_KEYS).
// weekwise_last_icon_look = מה שהוחל בפעם האחרונה, כדי שהסקריפט הקטן בראש index.html יחיל אותו לפני הציור.
// בלי פרימיום (או כשהוא נגמר) - המראה של היום, בשקט; הבחירה עצמה נשארת שמורה לפעם הבאה
const ICON_LOOKS = ['0', '1', '8', '6', '5', '9'];
// one icon of the ☰ menu in each small row (her ask 12-24: "הכל בקטן" - the mini menu page beside it shows the rest)
const ICON_LOOK_SAMPLE = ['mi-goals'];
// 👀 the preview (her ask 12-23: "רשימה תצוגה קדמית כזו שיראו איך זה נראה") - since 12-25 a small phone with the ☰ menu (below)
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

// 📱 since 12-25 (her ask: "שיראה בדיוק כמו בערכות מיוחדות רק במקום זה שיראה את ההמבורגר ברשימה ויחליף כל פעם... מצד ימין
// (או שמאל באנגלית) את האייפון עצמו ומשמאל את הבהיר כהה ולמטה אפשרויות"): the same box as the theme preview (.tpv, theme-preview.js) -
// a small phone with the ☰ menu (three lines + menu cards, each with its icon drawn in the look shown), and beside it the look's name and
// a light / dark switch that changes only the phone (in the app's own theme colours). The circles stay under it.
const ICON_LOOK_PHONE = ['m-vision', 'm-books', 'm-sport', 'm-routine', 'm-shopping'];
let iconLookPvLight = null;   // null = like the app now
function iconLookIconHtml(tour, n) {
    const item = document.querySelector(`.hamburger-drawer [data-tour="${tour}"]`);
    const ic = item && item.querySelector('.hamburger-drawer-item-icon');
    if (!ic) return '';
    const icon = ic.cloneNode(true);
    // ⏰ or the drawn clock - by the look shown HERE (the page rule follows the whole app's look)
    icon.querySelectorAll(n === '0' ? '.il-only' : '.il-emoji').forEach(x => x.remove());
    icon.querySelectorAll('.il-only, .il-emoji').forEach(x => x.classList.remove('il-only', 'il-emoji'));
    icon.className = 'ilp-ic';
    return icon.outerHTML;
}
function iconLookBuildBox(box) {
    if (box.querySelector('.ilp-phone')) return;
    const tt = k => iconLookEsc(typeof t === 'function' ? t(k) : k);
    const sun = typeof TPV_SUN !== 'undefined' ? TPV_SUN : '';
    const moon = typeof TPV_MOON !== 'undefined' ? TPV_MOON : '';
    box.className = 'tpv icon-look-tpv';
    box.removeAttribute('aria-hidden');
    box.innerHTML = `<div class="tpv-phone ilp-phone" aria-hidden="true"><span class="home-theme-pattern"></span><div class="tpv-ui ilp-ui"></div></div>
        <div class="tpv-side">
            <b class="tpv-name"></b>
            <div class="tpv-mode" role="group">
                <button type="button" class="tpv-m" data-m="light">${sun}<span data-i18n="tpv_light">${tt('tpv_light')}</span></button>
                <button type="button" class="tpv-m" data-m="dark">${moon}<span data-i18n="tpv_dark">${tt('tpv_dark')}</span></button>
            </div>
            <button type="button" class="tpv-open" data-i18n="tpv_open_premium" hidden>${tt('tpv_open_premium')}</button>
        </div>`;
    box.querySelectorAll('.tpv-m').forEach(b => b.addEventListener('click', () => { iconLookPvLight = b.dataset.m === 'light'; iconLookPaintPhone(); }));
    box.querySelector('.tpv-open').addEventListener('click', () => { if (typeof openPremiumUpgradeModal === 'function') openPremiumUpgradeModal(); });
}
// the phone's colours: the app's theme, light or dark (only the phone changes)
function iconLookPaintPhone() {
    const box = document.getElementById('icon-look-preview');
    const phone = box && box.querySelector('.ilp-phone');
    if (!phone) return;
    const light = iconLookPvLight == null ? document.documentElement.classList.contains('light-mode') : iconLookPvLight;
    const theme = (typeof currentColorThemeName === 'function' && currentColorThemeName()) || 'default';
    const key = theme + '|' + (light ? 1 : 0);
    if (phone.dataset.pv !== key && typeof tpvVars === 'function') {
        const vars = tpvVars(theme, light);
        if (Object.keys(vars).length) {
            phone.dataset.pv = key;
            phone.setAttribute('data-color-theme', theme);
            phone.removeAttribute('style');
            Object.entries(vars).forEach(([p, v]) => phone.style.setProperty(p, v));
            phone.classList.toggle('is-light', light);
        }
    }
    box.querySelectorAll('.tpv-m').forEach(b => { const on = (b.dataset.m === 'light') === light; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); });
}
function renderIconLookPreview() {
    const box = document.getElementById('icon-look-preview');
    if (!box) return;
    const n = iconLookPeek || iconLookCurrent();
    iconLookBuildBox(box);
    const ui = box.querySelector('.ilp-ui');
    ui.className = `tpv-ui ilp-ui il-on il-${n}`;
    ui.innerHTML = `<div class="ilp-head"><span class="ilp-burger"><i></i><i></i><i></i></span><s></s></div>`
        + ICON_LOOK_PHONE.map(tp => `<div class="ilp-row">${iconLookIconHtml(tp, n)}<s></s></div>`).join('');
    const name = box.querySelector('.tpv-name');
    name.setAttribute('data-i18n', 'icon_look_' + n);
    name.textContent = iconLookName(n);
    box.querySelector('.tpv-mode').setAttribute('aria-label', name.textContent);
    box.querySelector('.tpv-open').hidden = !iconLookPeek;
    iconLookPaintPhone();
    iconLookFit();
    // the closed fold shows the applied look: its icon + its name
    const cur = iconLookCurrent();
    const foldIc = document.getElementById('icon-look-fold-ic');
    if (foldIc) { foldIc.className = `settings-fold-dots icon-look-fold-ic il-on il-${cur}`; foldIc.innerHTML = iconLookSampleHtml(); }
    const foldName = document.getElementById('icon-look-fold-name');
    if (foldName) { foldName.setAttribute('data-i18n', 'icon_look_' + cur); foldName.textContent = iconLookName(cur); }
    document.querySelectorAll('.icon-look-swatch').forEach(b => b.classList.toggle('peek', !!iconLookPeek && b.dataset.iconLook === iconLookPeek));
}
// a long word ("Întunecat") gets a slightly smaller font instead of breaking - the same fit as the theme preview (tpvFit)
function iconLookFit() {
    const f = document.getElementById('icon-look-fold');
    if (f && f.open && typeof tpvFit === 'function') tpvFit(f);
}
// opening the group, or changing the theme / light mode / language in the same screen - the phone follows
document.addEventListener('toggle', e => { if (e.target && e.target.id === 'icon-look-fold' && e.target.open) renderIconLookPreview(); }, true);
new MutationObserver(recs => {
    const f = document.getElementById('icon-look-fold');
    if (!f || !f.open) return;
    iconLookPaintPhone();
    if (recs.some(r => r.attributeName === 'lang')) setTimeout(iconLookFit, 0);
}).observe(document.documentElement, { attributes: true, attributeFilter: ['data-color-theme', 'class', 'lang'] });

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
