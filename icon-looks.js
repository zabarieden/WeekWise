// 🎨 סגנון האייקונים (בקשתה 2026-12-23): "מה שיש היום להשאיר כמובן", ובפרימיום עוד 5 לבחירה - 1, 8, 6, 5, 9
// (קו נקי, כחול לילה, זהב זוהר, ניאון ורוד וסגול, מתכת כהה), בהגדרות אחד לפני הסמל של העוזר.
// המראה חל על כל האייקונים המצוירים (.mi) - בתפריט ☰, בכל תת-רשימה ובהגדרות - דרך משתני --il-* ב-theme.css:
// html.il-on.il-N. הבחירה נשמרת במכשיר לכל משתמש (weekwise_icon_look_{u}) ועוברת לכל המכשירים (SYNC_LS_KEYS).
// weekwise_last_icon_look = מה שהוחל בפעם האחרונה, כדי שהסקריפט הקטן בראש index.html יחיל אותו לפני הציור.
// בלי פרימיום (או כשהוא נגמר) - המראה של היום, בשקט; הבחירה עצמה נשארת שמורה לפעם הבאה
const ICON_LOOKS = ['0', '1', '8', '6', '5', '9'];
// three icons of the ☰ menu in each card
const ICON_LOOK_SAMPLE = ['mi-goals', 'mi-reading', 'mi-drop'];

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
}

function selectIconLook(id) {
    if (!ICON_LOOKS.includes(id)) return;
    if (!iconLookAllowed(id)) { if (typeof openPremiumUpgradeModal === 'function') openPremiumUpgradeModal(); return; }
    try { if (id === '0') localStorage.removeItem(iconLookKey()); else localStorage.setItem(iconLookKey(), id); } catch { /* blocked storage */ }
    applyIconLook(id);
}

async function loadIconLookSetting() {
    // before the premium check ends - keep what the little boot script already put on (no flash back to today's look)
    const known = typeof premiumStatusKnown === 'undefined' || !!premiumStatusKnown;
    if (known) { const id = iconLookSaved(); applyIconLook(iconLookAllowed(id) ? id : '0'); }
    renderIconLookPicker();
}

// the cards: the same drawings as the menu, each card in its own look (il-on il-N on the card itself)
function renderIconLookPicker() {
    const grid = document.getElementById('icon-look-grid');
    if (!grid) return;
    const icons = ICON_LOOK_SAMPLE.map(c => document.querySelector(`.hamburger-drawer svg.${c}`)).filter(Boolean).map(svg => svg.outerHTML).join('');
    const cur = document.documentElement.classList.contains('il-on') ? (ICON_LOOKS.find(n => document.documentElement.classList.contains('il-' + n) && n !== '0') || '0') : '0';
    const locked = !(typeof isPremiumUser !== 'undefined' && isPremiumUser);
    grid.innerHTML = ICON_LOOKS.map(n => {
        const name = typeof t === 'function' ? t('icon_look_' + n) : n;
        const esc = String(name).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
        return `<button type="button" class="theme-swatch icon-look-swatch il-on il-${n}${n === cur ? ' selected' : ''}" data-icon-look="${n}" aria-pressed="${n === cur}" onclick="selectIconLook('${n}')">`
            + `<span class="icon-look-icons" aria-hidden="true">${icons}</span><span class="icon-look-name" data-i18n="icon_look_${n}">${esc}</span>`
            + (n === '0' ? '' : `<span class="theme-swatch-lock${locked ? '' : ' hidden'}">🔒</span>`) + '</button>';
    }).join('');
}

// (the names follow the language by themselves - data-i18n)
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderIconLookPicker); else renderIconLookPicker();
