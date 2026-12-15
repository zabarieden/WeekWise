// 🎨 תצוגה מקדימה של ערכת צבעים (בקשתה 2026-12-15: "ליד כל ערכת צבעים שנפתחת... חלון קטן שמראה את האפליקציה ואת הצבעים
// בכהה וגם בבהיר... עדין כזה קטן כמו תצוגה מקדימה ואפשר גם לבחור כהה או בהיר ולהחליף בינהם... בערכה הרגילה ובפרימיום וגם
// כמובן בנוריש כל אחד לעצמו בנפרד").
// בכל אחת משלוש הקבוצות בהגדרות (צבעים / ערכות מיוחדות / הקסומות) - טלפון קטן בצבעים של הערכה שנגעו בה, ומתג בהיר / כהה
// שמחליף רק את התצוגה (את האפליקציה עצמה מחליף "מצב בהיר" שמעל). ערכה נעולה: נגיעה מראה אותה כאן במקום לקפוץ ישר לפרימיום,
// ו"לפתוח" שבתצוגה מוביל לפרימיום / ל-NOT10 Nourish+ (selectColorTheme, כמו קודם).
// הצבעים נלקחים מהכללים של theme.css עצמו: [data-color-theme] לכהה ו-html.light-mode[data-color-theme] לבהיר - בלי רשימה כפולה.
// נטען אחרי app.js
'use strict';

let tpvRules = null;
const tpvState = {};   // לכל קבוצה: { theme, light }
const TPV_SUN = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7L7 17M17 7l1.7-1.7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const TPV_MOON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20 14.6A8.3 8.3 0 0 1 9.4 4a8.3 8.3 0 1 0 10.6 10.6z" fill="currentColor"/></svg>';

// כמה "כבד" כל סלקטור (id / מחלקה-תכונה / תגית), כדי שהבהיר של הערכה ידרוס את הבסיס כמו באפליקציה עצמה
function tpvSpec(sel) {
    let b = 0;
    const s = sel.replace(/:where\([^)]*\)/g, '').replace(/:not\(([^)]*)\)/g, (m, x) => { b += (x.match(/[.[]/g) || []).length; return ''; });
    const a = (s.match(/#/g) || []).length;
    b += (s.match(/\.|\[|:(?!:)/g) || []).length;
    const c = (s.match(/^[a-z]+|[\s>+~][a-z]+/g) || []).length;
    return a * 10000 + b * 100 + c;
}
function tpvIndex() {
    if (tpvRules) return tpvRules;
    const out = [];
    let order = 0;
    for (const sheet of document.styleSheets) {
        let rules;
        try { rules = sheet.cssRules; } catch { continue; }
        if (!rules) continue;
        for (const r of rules) {
            order++;
            if (!(r instanceof CSSStyleRule) || !/data-color-theme|^:root|^html/.test(r.selectorText)) continue;
            const vars = [];
            for (let i = 0; i < r.style.length; i++) {
                const p = r.style[i];
                if (p.startsWith('--')) vars.push([p, r.style.getPropertyValue(p).trim()]);
            }
            if (vars.length) r.selectorText.split(',').forEach(s => out.push({ sel: s.trim(), order, vars }));
        }
    }
    // רק אחרי שקובץ העיצוב נטען עד הסוף - עד אז לא שומרים
    if (out.length) tpvRules = out;
    return out;
}
// ⚡ כל ערכה מחושבת פעם אחת (בקשתה 2026-12-15: "במובייל זה תקוע... גרסה קלה יותר")
const tpvVarsCache = new Map();
function tpvVars(theme, light) {
    const ck = theme + '|' + (light ? 1 : 0);
    if (tpvVarsCache.has(ck)) return tpvVarsCache.get(ck);
    const vars = tpvVarsCalc(theme, light);
    if (tpvRules) tpvVarsCache.set(ck, vars);
    return vars;
}
function tpvVarsCalc(theme, light) {
    const q = `[data-color-theme="${theme}"]`;
    // :root:where([data-color-theme]) - הגליון והזכוכית של כל ערכה כהה מהצבע שלה (בלי משקל, כמו :root)
    // ערכת ברירת המחדל - בלי data-color-theme על ה-html, אז בלי הכללים האלה
    const any = theme === 'default' ? [] : [':root:where([data-color-theme])', 'html:where([data-color-theme])', '[data-color-theme]', 'html[data-color-theme]', ':root[data-color-theme]'];
    const ok = new Set(light
        ? [':root', 'html', 'html.light-mode', q, 'html' + q, ':root' + q, 'html.light-mode' + q, ...any, 'html.light-mode[data-color-theme]']
        : [':root', 'html', 'html:not(.light-mode)', q, 'html' + q, ':root' + q, 'html:not(.light-mode)' + q, ...any, 'html:not(.light-mode)[data-color-theme]']);
    const hits = tpvIndex().filter(r => ok.has(r.sel)).map(r => ({ ...r, sp: tpvSpec(r.sel) }));
    hits.sort((x, y) => x.sp - y.sp || x.order - y.order);
    const vars = {};
    hits.forEach(h => h.vars.forEach(([p, v]) => { vars[p] = v; }));
    return vars;
}

function tpvLocked(theme) {
    if (typeof isMagicColorTheme === 'function' && isMagicColorTheme(theme)) return !(typeof hasNewMe !== 'undefined' && hasNewMe);
    return typeof FREE_COLOR_THEMES !== 'undefined' && !FREE_COLOR_THEMES.includes(theme) && !(typeof isPremiumUser !== 'undefined' && isPremiumUser);
}
function tpvNaturalLight(theme) { return !(typeof DARK_FIRST_THEMES !== 'undefined' && DARK_FIRST_THEMES.includes(theme)); }
function tpvSwatch(fold, theme) { return fold.querySelector(`.theme-swatch[data-theme="${theme}"]`); }

function tpvBuild(fold) {
    let pv = fold.querySelector('.tpv');
    if (pv) return pv;
    pv = document.createElement('div');
    pv.className = 'tpv';
    pv.innerHTML = `<div class="tpv-phone" aria-hidden="true"><span class="home-theme-pattern"></span><div class="tpv-ui">
            <i class="tpv-date"></i><b class="tpv-title"></b>
            <div class="tpv-card"><span class="tpv-row"><i></i><s></s></span><span class="tpv-row is-done"><i></i><s></s></span><span class="tpv-row"><i></i><s></s></span></div>
            <div class="tpv-chips"><span></span><span></span><span></span></div>
            <div class="tpv-card is-small"><span class="tpv-row"><i></i><s></s></span></div>
            <span class="tpv-fab"></span>
            <div class="tpv-tabs"><i></i><i class="is-on"></i><i></i><i></i></div>
        </div></div>
        <div class="tpv-side">
            <b class="tpv-name"></b>
            <div class="tpv-mode" role="group">
                <button type="button" class="tpv-m" data-m="light">${TPV_SUN}<span data-i18n="tpv_light">${escapeHtmlForReport(t('tpv_light'))}</span></button>
                <button type="button" class="tpv-m" data-m="dark">${TPV_MOON}<span data-i18n="tpv_dark">${escapeHtmlForReport(t('tpv_dark'))}</span></button>
            </div>
            <button type="button" class="tpv-open" hidden></button>
        </div>`;
    const grid = fold.querySelector('.theme-picker-grid');
    fold.insertBefore(pv, grid);
    pv.querySelectorAll('.tpv-m').forEach(b => b.addEventListener('click', () => {
        const st = tpvState[fold.dataset.themeFold];
        if (!st) return;
        st.light = b.dataset.m === 'light';
        tpvPaint(fold);
    }));
    pv.querySelector('.tpv-open').addEventListener('click', () => {
        const st = tpvState[fold.dataset.themeFold];
        if (st && typeof selectColorTheme === 'function') selectColorTheme(st.theme, tpvSwatch(fold, st.theme));
    });
    return pv;
}
function tpvPaint(fold) {
    const st = tpvState[fold.dataset.themeFold];
    if (!st) return;
    const pv = tpvBuild(fold);
    const phone = pv.querySelector('.tpv-phone');
    // הצבעים מתחלפים רק כשהערכה או המצב באמת השתנו - בלי לחשב ולצבוע שוב על כל נגיעה
    const was = phone.dataset.pv, now = st.theme + '|' + (st.light ? 1 : 0);
    if (was !== now) {
        phone.dataset.pv = now;
        phone.setAttribute('data-color-theme', st.theme);
        phone.removeAttribute('style');
        Object.entries(tpvVars(st.theme, st.light)).forEach(([p, v]) => phone.style.setProperty(p, v));
        phone.classList.toggle('is-light', st.light);
    }
    const sw = tpvSwatch(fold, st.theme);
    const nameKey = sw && sw.getAttribute('data-i18n-title');
    const name = pv.querySelector('.tpv-name');
    if (nameKey) { name.setAttribute('data-i18n', nameKey); name.textContent = t(nameKey); } else { name.removeAttribute('data-i18n'); name.textContent = sw ? sw.title : ''; }
    pv.querySelector('.tpv-mode').setAttribute('aria-label', name.textContent);
    pv.querySelectorAll('.tpv-m').forEach(b => { const on = (b.dataset.m === 'light') === st.light; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); });
    const locked = tpvLocked(st.theme);
    const open = pv.querySelector('.tpv-open');
    open.hidden = !locked;
    if (locked) {
        const magic = typeof isMagicColorTheme === 'function' && isMagicColorTheme(st.theme);
        const key = magic ? 'tpv_open_magic' : 'tpv_open_premium';
        open.setAttribute('data-i18n', key);
        open.textContent = t(key);
    }
    fold.querySelectorAll('.theme-swatch.is-pv').forEach(x => x.classList.remove('is-pv'));
    if (sw) sw.classList.add('is-pv');
    tpvFit(fold);
}
// שם ארוך במילה אחת (Middernachtindigo, Kirsebærblomst) או "Deblochează" בכפתור - גופן קצת יותר קטן במקום שבירה באמצע מילה
function tpvFit(fold) {
    const pv = fold.querySelector('.tpv');
    if (!pv || !fold.open || typeof longWordNeed !== 'function') return;
    const els = [pv.querySelector('.tpv-name'), pv.querySelector('.tpv-open'), ...pv.querySelectorAll('.tpv-m span')];
    // מודדים רק כשמשהו מהטקסטים או השפה השתנה (המדידה מכריחה את הדפדפן לחשב את המסך)
    const key = (currentLang || '') + '|' + els.map(el => (el.hidden ? '' : el.textContent)).join('|');
    if (pv.dataset.fit === key) return;
    pv.dataset.fit = key;
    els.forEach(el => {
        el.style.fontSize = '';
        if (el.hidden || FIT_WORDS_SKIP_LANGS.test(currentLang || '')) return;
        // קצת מרווח (0.9) - בגופן העבה המדידה יוצאת על הגבול, ואז לפעמים המילה עוד נשברת
        const n = longWordNeed(el);
        if (n > 0.9) el.style.fontSize = `${(parseFloat(getComputedStyle(el).fontSize) * Math.max(0.7, 0.9 / n)).toFixed(2)}px`;
    });
}
// החלפת שפה כשהמסך פתוח (בחירת השפה נמצאת באותו מסך) - השמות מתחלפים לבד (data-i18n), רק מתאימים שוב את הגודל
new MutationObserver(() => document.querySelectorAll('.theme-fold[data-theme-fold]').forEach(tpvFit))
    .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
function tpvShow(fold, theme, light) {
    const id = fold.dataset.themeFold;
    const prev = tpvState[id];
    if (prev && prev.theme === theme && light == null) { tpvPaint(fold); return; }
    tpvState[id] = { theme, light: light == null ? tpvNaturalLight(theme) : light };
    tpvPaint(fold);
}
// כשקבוצה נפתחת: הערכה הנוכחית אם היא בקבוצה הזו (במצב שבו האפליקציה עכשיו), אחרת הראשונה בקבוצה
function tpvOpenFold(fold) {
    if (!fold.open) return;
    const id = fold.dataset.themeFold;
    if (tpvState[id]) { tpvPaint(fold); return; }
    const cur = typeof currentColorThemeName === 'function' ? currentColorThemeName() : '';
    if (cur && tpvSwatch(fold, cur)) tpvShow(fold, cur, document.documentElement.classList.contains('light-mode'));
    else {
        const first = fold.querySelector('.theme-swatch[data-theme]');
        if (first) tpvShow(fold, first.dataset.theme);
    }
}
document.querySelectorAll('.theme-fold[data-theme-fold]').forEach(fold => fold.addEventListener('toggle', () => tpvOpenFold(fold)));
// נגיעה בצבע: מופיע בתצוגה. ערכה נעולה - רק בתצוגה (בלי לקפוץ לפרימיום); פתוחה - גם נצבעת באפליקציה, כמו תמיד
document.addEventListener('click', e => {
    const sw = e.target.closest && e.target.closest('.theme-fold .theme-swatch[data-theme]');
    if (!sw) return;
    const fold = sw.closest('.theme-fold');
    const theme = sw.dataset.theme;
    if (tpvLocked(theme)) {
        e.stopPropagation();
        e.preventDefault();
        tpvShow(fold, theme);
        return;
    }
    tpvShow(fold, theme);
}, true);
