// 📔 יומן החלומות (בקשתה 2026-12-02: "רשימה של יעדים בתוך קטגוריית היעדים שלי - אם יהיה לי את הכסף לזה אז אני אוכל...
// אשמח שזה יראה כמו רשימה ביומן קטן נוצץ. שיתן לאנשים לראות את החלומות שלהם מול העיניים"; הבחירה שלה: רעיון 1 - יומן נוצץ
// שנפתח). כריכה מנצנצת שנפתחת לדפים עם שורות: שורה לכל חלום, ואם רוצים - "מתי / אחרי מה" קטן מתחתיו. ✓ זהב כשהחלום מתגשם,
// והוא עובר ל"התגשמו". מתחיל נקי: שתי דוגמאות אפורות עד החלום הראשון. השורה שלו - בלשונית "בשבילי" של "היעדים שלי". נשמר ב-dream_items
// (כל משתמש רואה רק את שלו)
// ✕ מצויר (התו לא יושב באמצע העיגול) ונצנצים חיים במקום האייקון (בקשתה 2026-12-02: "האיקס לא ממורכז - ובמקום האימוגי של הנצנצים תעשה נצנצים אמיתיים שנוצצים שם כל הזמן")
// 🗂️ לשוניות למעלה (בקשתה 2026-12-19: "לסדר את יומן החלומות לקטגוריות" + "לשוניות למעלה"; "אימוגים אחרים של האפליקציה ולהוסיף את 2
// הלשוניות"): הכול · יום החלומות שלי · טיולים · בית · בריאות · אהבה ומשפחה · קריירה וכסף · לימודים · כיף ויצירה · רוחניות · אני ועצמי · אחר.
// אייקונים מצוירים (זכוכית פסטלית) במקום אימוג'י. חלום שנוסף בתוך לשונית נכנס אליה; ב"הכול" בוחרים קטגוריה באייקונים הקטנים
// (בלי בחירה = "אחר"). העמודה dream_items.category (null = אחר)
// ☀️ "יום החלומות שלי" (בקשתה 2026-12-19: "איך היום שלי נראה אני קמה בבוקר מה אני עושה - מה עושה לי טוב, האם אני מתאמנת האם אני
// לומדת משהו שאני ממש רוצה... האם אני עצמאית ואם כן מה אני עושה - אפשר לעזור לפרק את זה"): 7 שאלות קצרות, שורה לכל אחת, נשמרת ביציאה
// מהשדה. כל תשובה היא שורה ב-dream_items עם category 'day:<key>' - והיא לא נספרת ולא מופיעה ברשימות החלומות
const DREAM_X = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const DREAM_SPARKLES = '<span class="dream-sparkles" aria-hidden="true"><i></i><i></i><i></i></span>';
const DREAM_CATS = ['travel', 'home', 'health', 'love', 'career', 'learn', 'fun', 'spirit', 'self', 'other'];
const DREAM_DAY_QS = ['morning', 'work', 'body', 'learn', 'people', 'good', 'evening'];
let dreamItems = [];
let dreamLoadedFor = null;
let dreamEditId = null;
let dreamTab = 'all';
let dreamPickCat = null;
let dreamEditCat = null;
const dreamDayBusy = {};

function dreamEsc(s) { return escapeHtmlForReport(s == null ? '' : String(s)); }
function dreamIsDay(d) { return String((d && d.category) || '').startsWith('day:'); }
// החלומות עצמם, בלי התשובות של "יום החלומות שלי" (גם gvRenderDream ב-app.js סופר רק אותם)
function dreamList() { return dreamItems.filter(d => !dreamIsDay(d)); }
function dreamCatOf(d) { return DREAM_CATS.includes(d && d.category) ? d.category : 'other'; }

// ---------- 🎨 האייקונים המצוירים (24×24: [סוג, צורה]) ----------
const DRI_N = v => +v.toFixed(2);
const DRI_C = (x, y, r) => `M${DRI_N(x + r)} ${y}a${r} ${r} 0 1 1-${DRI_N(2 * r)} 0 ${r} ${r} 0 0 1 ${DRI_N(2 * r)} 0z`;
const DRI_E = (x, y, rx, ry) => `M${DRI_N(x + rx)} ${y}a${rx} ${ry} 0 1 1-${DRI_N(2 * rx)} 0 ${rx} ${ry} 0 0 1 ${DRI_N(2 * rx)} 0z`;
const DRI_R = (x, y, w, h, r) => `M${DRI_N(x + r)} ${y}h${DRI_N(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${DRI_N(h - 2 * r)}a${r} ${r} 0 0 1-${r} ${r}h-${DRI_N(w - 2 * r)}a${r} ${r} 0 0 1-${r}-${r}v-${DRI_N(h - 2 * r)}a${r} ${r} 0 0 1 ${r}-${r}z`;
function DRI_ST(cx, cy, Ro, ri) { let d = ''; for (let i = 0; i < 10; i++) { const a = (-90 + i * 36) * Math.PI / 180, rr = i % 2 ? ri : Ro; d += `${i ? 'L' : 'M'}${DRI_N(cx + rr * Math.cos(a))} ${DRI_N(cy + rr * Math.sin(a))}`; } return d + 'z'; }
const DRI_PET = (cx, cy, dist, r, n) => Array.from({ length: n }, (_, i) => { const a = (-90 + i * 360 / n) * Math.PI / 180; return DRI_C(DRI_N(cx + dist * Math.cos(a)), DRI_N(cy + dist * Math.sin(a)), r); }).join('');
const DRI_SP = (x, y, r) => `M${x} ${DRI_N(y - r)}Q${DRI_N(x + r * .18)} ${DRI_N(y - r * .18)} ${DRI_N(x + r)} ${y}Q${DRI_N(x + r * .18)} ${DRI_N(y + r * .18)} ${x} ${DRI_N(y + r)}Q${DRI_N(x - r * .18)} ${DRI_N(y + r * .18)} ${DRI_N(x - r)} ${y}Q${DRI_N(x - r * .18)} ${DRI_N(y - r * .18)} ${x} ${DRI_N(y - r)}z`;
const DRI_H = (cx, cy, s) => `M${cx} ${DRI_N(cy + s * .9)}C${DRI_N(cx - s * 1.6)} ${DRI_N(cy - s * .1)} ${DRI_N(cx - s * .8)} ${DRI_N(cy - s * 1.2)} ${cx} ${DRI_N(cy - s * .45)}C${DRI_N(cx + s * .8)} ${DRI_N(cy - s * 1.2)} ${DRI_N(cx + s * 1.6)} ${DRI_N(cy - s * .1)} ${cx} ${DRI_N(cy + s * .9)}z`;
const DREAM_ICON_LAYERS = {
    day: [['k', 'M12 1.8v2.4M12 19.8v2.4M1.8 12h2.4M19.8 12h2.4M4.8 4.8l1.7 1.7M17.5 17.5l1.7 1.7M4.8 19.2l1.7-1.7M17.5 6.5l1.7-1.7'], ['y', DRI_C(12, 12, 5.4)], ['h', DRI_E(10.2, 10.2, 1.7, 1.1)]],
    morning: [['k', 'M12 3.5v2.2M4.5 8l1.6 1.4M19.5 8l-1.6 1.4'], ['y', 'M5.5 16.5a6.5 6.5 0 0 1 13 0z'], ['l', 'M2.5 17h19M6 20h12']],
    evening: [['y', 'M14.5 3a8.5 8.5 0 1 0 6.5 13.6A7 7 0 0 1 14.5 3z'], ['s', DRI_SP(17.5, 6, 1.8)], ['s', DRI_SP(20.5, 10.5, 1.1)]],
    travel: [['p', 'M12 2.5a6.5 6.5 0 0 1 6.5 6.5c0 3.6-3.2 6.3-4.6 8h-3.8c-1.4-1.7-4.6-4.4-4.6-8A6.5 6.5 0 0 1 12 2.5z'], ['v', 'M12 2.5c1.8 1.5 2.6 4 2.6 6.5 0 3.2-1.2 6-2.6 8-1.4-2-2.6-4.8-2.6-8 0-2.5.8-5 2.6-6.5z'], ['l', 'M10.1 17l.4 2.4M13.9 17l-.4 2.4'], ['y', DRI_R(10, 19.3, 4, 2.7, .8)], ['s', DRI_SP(20, 4, 1.5)]],
    home: [['g', 'M5 11l7-6 7 6v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z'], ['p', 'M3 11.5L12 3.5l9 8-1.3 1.4L12 6.1l-7.7 6.8z'], ['y', DRI_R(10.3, 14.8, 3.4, 6.2, 1)]],
    health: [['p', DRI_H(12, 12.6, 10)], ['W', 'M3.6 12.5h4.2l1.6-3 2.4 6 2-4.5h6.6']],
    love: [['v', DRI_H(15.2, 12.2, 6.2)], ['p', DRI_H(9.6, 13.6, 6.6)], ['h', DRI_E(7.4, 11, 1.1, .7)]],
    career: [['l', 'M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5'], ['v', DRI_R(3, 7.5, 18, 12.5, 2.5)], ['l', 'M3 12.5h18'], ['y', DRI_R(10.5, 11, 3, 3, .8)], ['s', DRI_SP(20.5, 4, 1.4)]],
    learn: [['g', 'M6 11.6v4c0 1.6 2.7 3 6 3s6-1.4 6-3v-4l-6 3z'], ['v', 'M12 4.5L2 9.5l10 5 10-5z'], ['k', 'M20 9.8v5'], ['y', DRI_C(20, 15.6, 1.2)]],
    fun: [['g', 'M12 3a9 9 0 0 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.2-1-1.6-1-2.6 0-1 .8-1.7 1.8-1.7h2.2A4.2 4.2 0 0 0 21 10.8C21 6.4 17 3 12 3z'], ['p', DRI_C(7.5, 11.5, 1.5)], ['y', DRI_C(9.6, 7.3, 1.5)], ['m', DRI_C(14.3, 6.8, 1.5)], ['v', DRI_C(17.3, 10, 1.5)]],
    spirit: [['v', 'M12 17c-1-3.6-3.9-6.4-7.8-6.8.2 4 3.4 7 7.8 6.8z'], ['v', 'M12 17c1-3.6 3.9-6.4 7.8-6.8-.2 4-3.4 7-7.8 6.8z'], ['p', 'M12 5.5c2.1 2.3 2.7 5.8 0 11.5-2.7-5.7-2.1-9.2 0-11.5z'], ['l', 'M4.5 19.5c4.2 1.4 10.8 1.4 15 0'], ['s', DRI_SP(19.5, 4, 1.5)]],
    self: [['p', DRI_PET(12, 12, 4.4, 3.4, 5)], ['y', DRI_C(12, 12, 2.3)], ['s', DRI_SP(20.3, 3.8, 1.5)]],
    other: [['y', DRI_ST(12, 12.6, 8.8, 3.9)], ['h', DRI_E(10, 10.5, 1.3, .8)]],
};
const DREAM_DAY_ICON = { morning: 'morning', work: 'career', body: 'health', learn: 'learn', people: 'love', good: 'self', evening: 'evening' };
const DRI_FILL = { g: 'url(#dri-g)', p: 'url(#dri-p)', v: 'url(#dri-v)', y: 'url(#dri-y)', m: 'url(#dri-m)' };
function dreamIcon(key) {
    const layers = DREAM_ICON_LAYERS[key];
    if (!layers) return '';
    return `<svg class="dri" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${layers.map(([k, d]) => {
        if (DRI_FILL[k]) return `<path d="${d}" fill="${DRI_FILL[k]}" stroke="#8a5cc4" stroke-width="1" stroke-linejoin="round"/>`;
        if (k === 'h') return `<path d="${d}" fill="rgba(255,255,255,.65)"/>`;
        if (k === 's') return `<path class="dri-glow" d="${d}" fill="url(#dri-s)"/>`;
        const [c, w] = { l: ['#8a5cc4', 1.3], k: ['#e9a92c', 1.8], W: ['#ffffff', 1.6] }[k];
        return `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }).join('')}</svg>`;
}
// הצבעים של האייקונים - פעם אחת במסמך (לא display:none, אחרת המעברים לא מצוירים בחלק מהדפדפנים)
function dreamIconDefs() {
    if (document.getElementById('dri-defs')) return;
    const g = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
    const wrap = document.createElement('div');
    wrap.innerHTML = `<svg id="dri-defs" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false"><defs>${g('dri-g', '#efe1ff', '#f9c6e4')}${g('dri-p', '#fbb6dc', '#e2569f')}${g('dri-v', '#d4c6ff', '#8b5cf6')}${g('dri-y', '#fff0b0', '#f0a92a')}${g('dri-m', '#c3f7e0', '#3cc99a')}<radialGradient id="dri-s"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ffd970"/></radialGradient></defs></svg>`;
    document.body.appendChild(wrap.firstChild);
}

async function dreamLoad(force) {
    if (!supabaseClient || !currentUserId) return;
    if (!force && dreamLoadedFor === currentUserId) return;
    const { data, error } = await supabaseClient.from('dream_items').select('*').eq('user_id', currentUserId).order('sort_order', { ascending: true }).order('created_at', { ascending: true });
    if (error) return;
    dreamItems = data || [];
    dreamLoadedFor = currentUserId;
}

async function openDreamDiary() {
    document.querySelectorAll('.dream-ov').forEach(x => x.remove());
    dreamIconDefs();
    const ov = document.createElement('div');
    ov.className = 'dream-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', t('dream_title'));
    const glitter = Array.from({ length: 16 }, (_, i) => `<i style="left:${(i * 41 + 9) % 92}%;top:${(i * 29 + 13) % 88}%;animation-delay:${(-(i * 0.37)).toFixed(2)}s"></i>`).join('');
    ov.innerHTML = `
        <div class="dream-book">
            <div class="dream-pages"><div class="dream-page" id="dream-page"></div></div>
            <button type="button" class="dream-cover" aria-label="${dreamEsc(t('dream_cover'))}">
                <span class="dream-cover-glitter" aria-hidden="true">${glitter}</span>
                <span class="dream-cover-title">${dreamEsc(t('dream_cover'))}</span>
                <span class="dream-cover-band" aria-hidden="true"></span>
            </button>
        </div>`;
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    const open = () => { if (ov.isConnected) ov.classList.add('is-open'); };
    ov.querySelector('.dream-cover').addEventListener('click', open);
    ov.addEventListener('click', e => { if (e.target === ov) closeDreamDiary(); });
    dreamEditId = null;
    dreamTab = 'all';
    dreamPickCat = null;
    // גם היומנים (dream-journal.js) - השלט של חלום עם יומן פתוח בעיר נדלק לפי הצעדים שלו
    await Promise.all([dreamLoad(), typeof djLoad === 'function' ? djLoad().catch(() => {}) : null]);
    dreamRender();
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(open, reduce ? 0 : 750);
}
// סוגרים - גם השורה של החלומות ב"בשבילי" מתעדכנת (gvRenderDream ב-app.js). שדה פתוח של "יום החלומות" נשמר קודם
function closeDreamDiary() {
    const f = document.activeElement;
    if (f && f.classList && f.classList.contains('dream-dq-in')) dreamDaySave(f);
    clearInterval(dreamClockT); dreamClockT = null;
    document.querySelectorAll('.dream-ov').forEach(x => x.remove());
    if (typeof gvRenderDream === 'function') gvRenderDream();
}

// שורת האייקונים לבחירת קטגוריה (ב"הכול" ובעריכה). נגיעה שנייה באותו אייקון מבטלת את הבחירה
function dreamCatPickerHtml(sel, attr) {
    return `<div class="dream-cats" role="group" aria-label="${dreamEsc(t('dream_cat_pick'))}">${DREAM_CATS.map(c => `<button type="button" class="dream-cat" ${attr}="${c}" aria-pressed="${sel === c}" aria-label="${dreamEsc(t('dream_cat_' + c))}" title="${dreamEsc(t('dream_cat_' + c))}">${dreamIcon(c)}</button>`).join('')}</div>`;
}

function dreamRowHtml(d) {
    const done = !!d.done_at;
    if (dreamEditId === d.id) {
        return `<li class="dream-row is-edit" data-id="${d.id}">
            <div class="dream-edit">
                <input type="text" class="dream-in" maxlength="200" value="${dreamEsc(d.text)}" aria-label="${dreamEsc(t('dream_add_ph'))}">
                <input type="text" class="dream-in dream-in-note" maxlength="80" value="${dreamEsc(d.note || '')}" placeholder="${dreamEsc(t('dream_note_ph'))}" aria-label="${dreamEsc(t('dream_note_ph'))}">
                ${dreamCatPickerHtml(dreamEditCat, 'data-ecat')}
                <div class="dream-edit-actions">
                    <button type="button" class="dream-del" data-del="${d.id}" aria-label="${dreamEsc(t('dream_delete'))}" title="${dreamEsc(t('dream_delete'))}">${DREAM_X}</button>
                    ${d.done_at || typeof openDreamJournalFromItem !== 'function' ? '' : `<button type="button" class="dream-to-dj" data-todj="${d.id}">${typeof DJ_BOOK_SVG !== 'undefined' ? DJ_BOOK_SVG : ''}<span>${dreamEsc(t('dj_from_item'))}</span></button>`}
                    <button type="button" class="dream-save" data-save="${d.id}">${dreamEsc(t('save_generic'))}</button>
                </div>
            </div>
        </li>`;
    }
    // ב"הכול" - האייקון של הקטגוריה לפני החלום
    const ic = dreamTab === 'all' && DREAM_CATS.includes(d.category) ? dreamIcon(d.category) : '';
    return `<li class="dream-row${done ? ' is-done' : ''}" data-id="${d.id}">
        <button type="button" class="dream-check" data-check="${d.id}" aria-pressed="${done}" aria-label="${dreamEsc(t('dream_mark'))}"><span aria-hidden="true">✓</span></button>
        <button type="button" class="dream-text" data-edit="${d.id}" aria-label="${dreamEsc(t('dream_edit'))}">
            <span class="dream-line">${ic}${dreamEsc(d.text)}</span>
            ${d.note ? `<span class="dream-note">${dreamEsc(d.note)}</span>` : ''}
        </button>
    </li>`;
}

function dreamTabsHtml(list) {
    const counts = {};
    list.forEach(d => { const c = dreamCatOf(d); counts[c] = (counts[c] || 0) + 1; });
    const tab = (id, label, ic, n) => `<button type="button" class="dream-tab${dreamTab === id ? ' is-on' : ''}" role="tab" aria-selected="${dreamTab === id}" data-tab="${id}">${ic}<span>${dreamEsc(label)}</span>${n ? `<bdi class="dream-tab-n">${n}</bdi>` : ''}</button>`;
    return `<div class="dream-tabs" role="tablist" aria-label="${dreamEsc(t('dream_cat_pick'))}">${tab('all', t('dream_cat_all'), '', 0)}${tab('day', t('dream_day_tab'), dreamIcon('day'), 0)}${DREAM_CATS.map(c => tab(c, t('dream_cat_' + c), dreamIcon(c), counts[c] || 0)).join('')}</div>`;
}

// 🌃 "העיר של 2030" (הבחירה שלה 2026-12-21, מראה 50): בראש "הכול" - עיר עתידנית בלילה, ועל הבניינים שלטי ניאון עם החלומות.
// חלום שיש לו "יומן החלומות שלי" פתוח - ראשון, והשלט שלו נדלק חזק יותר עם כל צעד קטן שמסומן שם (dream-journal.js). עד 4 שלטים;
// בלי חלומות פתוחים - אלה שהתגשמו, בזהב; בלי חלומות בכלל - שתי הדוגמאות, חלשות. רק קישוט (החלומות עצמם ברשימה שמתחת)
const DREAM_NEON = ['#ffd88a', '#ff9fd2', '#8ee8ff', '#c9b5ff'];
// a few towers in the back only (her ask 2026-12-22: "מגדלים מאחורה אבל לא הרבה") - the dream signs stand out in front
const DREAM_TOWERS = [[3, 15, 64, 1], [27, 13, 92], [57, 16, 72, 1], [82, 14, 100]];
function dreamGlow(d) {
    if (d.done_at) return 1;
    const dj = typeof djOpenRow === 'function' ? djOpenRow() : null;
    if (!dj || !d.id || dj.dream_item_id !== d.id) return 0.3;
    const st = Array.isArray(dj.steps) ? dj.steps : [];
    return st.length ? 0.5 + 0.5 * st.filter(s => s.done).length / st.length : 0.5;
}
function dreamCityHtml(list) {
    const open = list.filter(d => !d.done_at);
    // up to 10 dreams in the picture (her ask 2026-12-22: "עד 10 שיהיה בתמונה")
    const signs = open.length ? open.slice().sort((a, b) => dreamGlow(b) - dreamGlow(a)).slice(0, 10)
        : list.length ? list.filter(d => d.done_at).sort((a, b) => String(b.done_at).localeCompare(String(a.done_at))).slice(0, 10)
            : [{ text: t('dream_ex1'), category: 'travel' }, { text: t('dream_ex2'), category: 'self' }];
    const towers = DREAM_TOWERS.map(([x, w, h, dim]) => `<b class="dcity-b${dim ? ' is-dim' : ''}" style="--x:${x}%;--w:${w}%;--h:${h}%"></b>`).join('');
    const cars = [[34, 7, 0], [62, 9, -4], [20, 11, -7]].map(([y, s, d]) => `<i class="dcity-car" style="top:${y}px;--t:${s}s;--d:${d}s"></i>`).join('');
    const html = signs.map((d, i) => {
        const g = dreamGlow(d);
        const c = d.done_at ? DREAM_NEON[0] : DREAM_NEON[i % DREAM_NEON.length];
        return `<span class="dcity-sign${d.done_at ? ' is-done' : ''}" style="--c:${c};--g:${g.toFixed(2)};--d:${(-i * 1.7).toFixed(1)}s">${DREAM_CATS.includes(d.category) ? dreamIcon(d.category) : ''}<span>${dreamEsc(d.text)}</span></span>`;
    }).join('');
    return `<div class="dcity" aria-hidden="true"><span class="dcity-moon"></span>${cars}<span class="dcity-town">${towers}</span><span class="dcity-signs">${html}</span></div>`;
}

// ☀️ "יום החלומות שלי" - 7 שאלות, שורה לכל אחת. 🪞 נראה כמו מראה חכמה של בוקר (הבחירה שלה 2026-12-21, מראה 55 - "בלי העציצים
// למטה", ובמקום אחר מהעיר): שעה חיה, תאריך וברכה לפי השעה, ומתחת - היום שחולמים עליו כמו לוח של היום. כותבים ישר על המראה
let dreamClockT = null;
function dreamClockText() {
    const now = new Date();
    let time = '';
    try { time = now.toLocaleTimeString(currentLang || undefined, { hour: '2-digit', minute: '2-digit' }); } catch { time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`; }
    let date = '';
    try { date = now.toLocaleDateString(currentLang || undefined, { weekday: 'long', day: 'numeric', month: 'long' }); } catch { date = ''; }
    const h = now.getHours();
    const hi = t(h >= 5 && h < 12 ? 'daily_greeting_morning' : h >= 12 && h < 17 ? 'daily_greeting_afternoon' : h >= 17 && h < 21 ? 'daily_greeting_evening' : 'daily_greeting_night');
    return { time, date, hi };
}
function dreamClockTick() {
    const el = document.querySelector('.dmr-clock');
    if (!el) { clearInterval(dreamClockT); dreamClockT = null; return; }
    const c = dreamClockText();
    const set = (sel, v) => { const x = el.querySelector(sel); if (x && x.textContent !== v) x.textContent = v; };
    set('.dmr-time', c.time); set('.dmr-date', c.date); set('.dmr-hi', c.hi);
}
function dreamDayHtml() {
    const c = dreamClockText();
    return `<div class="dream-day dmr" role="tabpanel">
        <div class="dmr-glass">
            <div class="dmr-clock" aria-hidden="true"><bdi class="dmr-time">${dreamEsc(c.time)}</bdi><span class="dmr-date">${dreamEsc(c.date)}</span><span class="dmr-hi">${dreamEsc(c.hi)}</span></div>
            <div class="dmr-ag">${DREAM_DAY_QS.map(q => {
        const row = dreamItems.find(d => d.category === 'day:' + q);
        return `<label class="dream-dq">
            <span class="dream-dq-h">${dreamIcon(DREAM_DAY_ICON[q])}<span>${dreamEsc(t('dream_day_q_' + q))}</span></span>
            <textarea class="dream-in dream-dq-in" data-day="${q}" rows="1" maxlength="200" placeholder="${dreamEsc(t('dream_day_ph_' + q))}">${dreamEsc(row ? row.text : '')}</textarea>
        </label>`;
    }).join('')}</div>
        </div>
        <span class="dmr-shelf" aria-hidden="true"></span>
    </div>`;
}
function dreamGrow(el) { el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px`; }

// ↔ שורת הלשוניות נגררת לצדדים גם בעכבר (בקשתה 2026-12-19: "אי אפשר לגרור לצדדים"): לוחצים בכל מקום בשורה, גם על לשונית,
// וגוררים; גרירה שגללה לא בוחרת לשונית. גלגלת העכבר מגלגלת את השורה לצדדים עד הקצה, ואז את הדף. באצבע השורה נגללת לבד
function dreamTabsDrag(bar) {
    let st = null, moved = false;
    bar.addEventListener('pointerdown', e => {
        moved = false;
        st = e.pointerType === 'mouse' && e.button === 0 ? { x: e.clientX, left: bar.scrollLeft, id: e.pointerId } : null;
    });
    bar.addEventListener('pointermove', e => {
        if (!st || e.pointerId !== st.id) return;
        const dx = e.clientX - st.x;
        if (!moved && Math.abs(dx) < 6) return;
        if (!moved) {
            moved = true;
            bar.classList.add('is-drag');
            try { bar.setPointerCapture(e.pointerId); } catch { /* כבר לא לחוץ */ }
        }
        bar.scrollLeft = st.left - dx;
    });
    const end = () => { st = null; bar.classList.remove('is-drag'); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ty => bar.addEventListener(ty, end));
    bar.addEventListener('click', e => { if (moved) { moved = false; e.stopPropagation(); e.preventDefault(); } }, true);
    bar.addEventListener('wheel', e => {
        if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || bar.scrollWidth <= bar.clientWidth + 1) return;
        const before = bar.scrollLeft;
        bar.scrollLeft += e.deltaY * (getComputedStyle(bar).direction === 'rtl' ? -1 : 1);
        if (bar.scrollLeft !== before) e.preventDefault();
    }, { passive: false });
}

function dreamRender() {
    const page = document.getElementById('dream-page');
    if (!page) return;
    const list = dreamList();
    const inTab = dreamTab === 'all' || dreamTab === 'day' ? list : list.filter(d => dreamCatOf(d) === dreamTab);
    const open = inTab.filter(d => !d.done_at);
    const done = inTab.filter(d => d.done_at);
    const examples = dreamTab === 'all' && !list.length ? [['dream_ex1', 'dream_ex1_note', 'travel'], ['dream_ex2', null, 'self']].map(([k, n, ic]) => `<li class="dream-row is-example"><span class="dream-check" aria-hidden="true"></span><span class="dream-text"><span class="dream-line">${dreamIcon(ic)}${dreamEsc(t(k))}</span>${n ? `<span class="dream-note">${dreamEsc(t(n))}</span>` : ''}</span><span class="dream-ex-tag">${dreamEsc(t('dream_example'))}</span></li>`).join('') : '';
    const body = dreamTab === 'day' ? dreamDayHtml() : `
        ${dreamTab === 'all' ? dreamCityHtml(list) : ''}
        <ul class="dream-list">${examples}${open.map(dreamRowHtml).join('')}</ul>
        <form class="dream-add" autocomplete="off">
            <input type="text" class="dream-in" id="dream-new" maxlength="200" placeholder="${dreamEsc(t('dream_add_ph'))}" aria-label="${dreamEsc(t('dream_add_ph'))}">
            <input type="text" class="dream-in dream-in-note" id="dream-new-note" maxlength="80" placeholder="${dreamEsc(t('dream_note_ph'))}" aria-label="${dreamEsc(t('dream_note_ph'))}">
            ${dreamTab === 'all' ? dreamCatPickerHtml(dreamPickCat, 'data-pcat') : ''}
            <button type="submit" class="dream-add-btn">＋ ${dreamEsc(t('dream_add'))}</button>
        </form>
        ${done.length ? `<h4 class="dream-done-h">${DREAM_SPARKLES} ${dreamEsc(t('dream_done_title'))} <bdi dir="ltr">${done.length}</bdi></h4><ul class="dream-list is-done-list">${done.map(dreamRowHtml).join('')}</ul>` : ''}`;
    page.innerHTML = `
        <div class="dream-head">
            <h3 class="dream-h">${DREAM_SPARKLES} ${dreamEsc(t('dream_cover'))}</h3>
            <button type="button" class="dream-close" aria-label="${dreamEsc(t('close_btn'))}" title="${dreamEsc(t('close_btn'))}">${DREAM_X}</button>
        </div>
        ${dreamTabsHtml(list)}
        ${body}`;
    page.querySelector('.dream-close').onclick = closeDreamDiary;
    const form = page.querySelector('.dream-add');
    if (form) form.onsubmit = e => { e.preventDefault(); dreamAdd(); };
    page.querySelectorAll('.dream-dq-in').forEach(el => {
        dreamGrow(el);
        el.addEventListener('input', () => dreamGrow(el));
        el.addEventListener('change', () => dreamDaySave(el));
    });
    // הלשונית הפעילה נשארת בתוך השורה שנגללת
    const on = page.querySelector('.dream-tab.is-on');
    const bar = page.querySelector('.dream-tabs');
    if (on && bar) {
        const br = bar.getBoundingClientRect(), r = on.getBoundingClientRect();
        if (r.left < br.left || r.right > br.right) bar.scrollLeft += (r.left + r.width / 2) - (br.left + br.width / 2);
    }
    if (bar) dreamTabsDrag(bar);
    // 🪞 השעה במראה מתעדכנת כל עוד הלשונית פתוחה
    clearInterval(dreamClockT); dreamClockT = null;
    if (dreamTab === 'day') dreamClockT = setInterval(dreamClockTick, 15000);
    page.onclick = e => {
        const tb = e.target.closest('[data-tab]');
        if (tb) { dreamTab = tb.dataset.tab; dreamEditId = null; dreamRender(); return; }
        const pc = e.target.closest('[data-pcat]');
        if (pc) { dreamPickCat = dreamPickCat === pc.dataset.pcat ? null : pc.dataset.pcat; page.querySelectorAll('[data-pcat]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pcat === dreamPickCat))); return; }
        const ec = e.target.closest('[data-ecat]');
        if (ec) { dreamEditCat = dreamEditCat === ec.dataset.ecat ? null : ec.dataset.ecat; page.querySelectorAll('[data-ecat]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ecat === dreamEditCat))); return; }
        const c = e.target.closest('[data-check]');
        if (c) { dreamToggle(c.dataset.check, c); return; }
        const ed = e.target.closest('[data-edit]');
        if (ed) {
            dreamEditId = ed.dataset.edit;
            const d = dreamItems.find(x => x.id === dreamEditId);
            dreamEditCat = d && DREAM_CATS.includes(d.category) ? d.category : null;
            dreamRender();
            const inp = page.querySelector('.is-edit .dream-in');
            if (inp) inp.focus();
            return;
        }
        const sv = e.target.closest('[data-save]');
        if (sv) { dreamSaveEdit(sv.dataset.save); return; }
        const del = e.target.closest('[data-del]');
        if (del) { dreamDelete(del.dataset.del); return; }
        // 📖 "לפתוח לזה יומן" - יומן החלומות שלי מתחיל מהחלום הזה (dream-journal.js)
        const dj = e.target.closest('[data-todj]');
        if (dj && typeof openDreamJournalFromItem === 'function') openDreamJournalFromItem(dj.dataset.todj);
    };
}

async function dreamAdd() {
    const t1 = document.getElementById('dream-new');
    const n1 = document.getElementById('dream-new-note');
    const text = String(t1 && t1.value || '').trim().slice(0, 200);
    const note = String(n1 && n1.value || '').trim().slice(0, 80) || null;
    if (!text) { if (t1) t1.focus(); return; }
    if (!supabaseClient || !currentUserId) { showAppToast(t('error_not_connected'), 'error'); return; }
    // בתוך לשונית - הקטגוריה שלה; ב"הכול" - מה שנבחר באייקונים (בלי בחירה = "אחר")
    const category = DREAM_CATS.includes(dreamTab) ? dreamTab : dreamPickCat;
    // לא נשלח פעמיים בנגיעה כפולה (השדה מתרוקן מיד, כמו בשורות המהירות)
    if (t1) t1.value = '';
    if (n1) n1.value = '';
    const sort = dreamItems.reduce((m, d) => Math.max(m, Number(d.sort_order) || 0), 0) + 10;
    const { data, error } = await supabaseClient.from('dream_items').insert({ user_id: currentUserId, text, note, sort_order: sort, category }).select().single();
    if (error || !data) {
        if (t1 && !t1.value) t1.value = text;
        if (n1 && !n1.value && note) n1.value = note;
        showAppToast(t('error_adding_item') + (error ? error.message : ''), 'error');
        return;
    }
    dreamItems.push(data);
    dreamRender();
    const again = document.getElementById('dream-new');
    if (again) again.focus();
}

// ☀️ שמירה של תשובה ב"יום החלומות שלי": ריק = נמחק; אחד אחרי השני לכל שאלה (בלי כפילויות כשיוצאים מהשדה מהר)
function dreamDaySave(el) {
    const q = el && el.dataset.day;
    if (!q) return;
    const text = String(el.value || '').trim().slice(0, 200);
    const cat = 'day:' + q;
    dreamDayBusy[q] = (dreamDayBusy[q] || Promise.resolve()).then(async () => {
        if (!supabaseClient || !currentUserId) return;
        const row = dreamItems.find(d => d.category === cat);
        if ((row ? row.text : '') === text) return;
        let error = null;
        if (!text) {
            ({ error } = await supabaseClient.from('dream_items').delete().eq('id', row.id).eq('user_id', currentUserId));
            if (!error) dreamItems = dreamItems.filter(x => x.id !== row.id);
        } else if (row) {
            ({ error } = await supabaseClient.from('dream_items').update({ text }).eq('id', row.id).eq('user_id', currentUserId));
            if (!error) row.text = text;
        } else {
            const res = await supabaseClient.from('dream_items').insert({ user_id: currentUserId, text, category: cat, sort_order: 0 }).select().single();
            error = res.error;
            if (!error && res.data) dreamItems.push(res.data);
        }
        if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
        if (el.isConnected) { el.classList.add('is-saved'); setTimeout(() => el.classList.remove('is-saved'), 1400); }
    }).catch(() => {});
}

async function dreamToggle(id, btn) {
    const d = dreamItems.find(x => x.id === id);
    if (!d) return;
    const doneAt = d.done_at ? null : new Date().toISOString();
    const { error } = await supabaseClient.from('dream_items').update({ done_at: doneAt }).eq('id', id).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    d.done_at = doneAt;
    if (doneAt) {
        const page = document.getElementById('dream-page');
        if (page && typeof spawnGentleConfettiBurst === 'function') spawnGentleConfettiBurst(page, 34, undefined, undefined, ['#f4c95d', '#ffe9a8', '#c9a2ff', '#ffffff']);
        showAppToast(t('dream_came_true'));
    }
    dreamRender();
}

async function dreamSaveEdit(id) {
    const row = document.querySelector(`.dream-row.is-edit[data-id="${id}"]`);
    const d = dreamItems.find(x => x.id === id);
    if (!row || !d) return;
    const [ti, ni] = row.querySelectorAll('.dream-in');
    const text = String(ti.value || '').trim().slice(0, 200);
    const note = String(ni.value || '').trim().slice(0, 80) || null;
    if (!text) { ti.focus(); return; }
    const category = dreamEditCat;
    const { error } = await supabaseClient.from('dream_items').update({ text, note, category }).eq('id', id).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    Object.assign(d, { text, note, category });
    dreamEditId = null;
    dreamRender();
}

async function dreamDelete(id) {
    const { error } = await supabaseClient.from('dream_items').delete().eq('id', id).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    dreamItems = dreamItems.filter(x => x.id !== id);
    dreamEditId = null;
    dreamRender();
}
