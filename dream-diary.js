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
// 📚 one book for all the dreams, a journal for each (her picks 2026-12-22): the menu opens this book too, and tapping a dream opens
// its own journal (dream-journal.js) on top - the name, small line, category and delete are there. ✓ here and "came true" there are one
const DREAM_X = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const DREAM_SPARKLES = '<span class="dream-sparkles" aria-hidden="true"><i></i><i></i><i></i></span>';
const DREAM_CATS = ['travel', 'home', 'health', 'love', 'career', 'learn', 'fun', 'spirit', 'self', 'other'];
// her 12-23 ("הכול"): food, look, home, car, travel, money and a part of her own were added, each in its place in the day
const DREAM_DAY_QS = ['morning', 'food', 'work', 'body', 'look', 'learn', 'people', 'home', 'car', 'travel', 'money', 'good', 'evening', 'own'];
let dreamItems = [];
let dreamLoadedFor = null;
let dreamTab = 'all';
let dreamPickCat = null;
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
    food: [['y', DRI_C(9.2, 10.4, 2.3) + DRI_C(13.6, 9.9, 2.7)], ['v', 'M3.2 11.6h17.6c0 4.9-3.9 8.6-8.8 8.6s-8.8-3.7-8.8-8.6z'], ['l', 'M2.4 11.6h19.2'], ['k', 'M8.6 2.8c-.9 1.1.9 2 0 3.2M12.4 2.4c-.9 1.1.9 2 0 3.2M16.2 2.8c-.9 1.1.9 2 0 3.2'], ['h', DRI_E(7.6, 14.6, 1.6, .9)]],
    look: [['p', DRI_R(10, 16, 2.4, 6.2, 1.1)], ['v', DRI_E(11.2, 9.4, 6.6, 7.2)], ['g', DRI_E(11.2, 9.4, 4.9, 5.5)], ['h', DRI_E(9.1, 7.2, 1.5, .9)], ['s', DRI_SP(19.8, 4.4, 1.9)]],
    car: [['p', 'M2.8 16.2v-3.1c0-.9.6-1.7 1.5-2l1.7-.6 2.1-3.5a2 2 0 0 1 1.7-1h5.1a2 2 0 0 1 1.6.8l2.7 3.7 1.6.6c.8.3 1.4 1.1 1.4 2v3.1a.9.9 0 0 1-.9.9H3.7a.9.9 0 0 1-.9-.9z'], ['g', 'M8.4 10.4l1.5-2.6a.8.8 0 0 1 .7-.4h1.8v3zM13.6 7.4h1.1a.8.8 0 0 1 .6.3l1.9 2.7h-3.6z'], ['v', DRI_C(7.2, 17.1, 2.4) + DRI_C(16.8, 17.1, 2.4)], ['h', DRI_C(7.2, 17.1, .8) + DRI_C(16.8, 17.1, .8)], ['y', DRI_E(19.6, 13, .9, .6)]],
    money: [['y', 'M2.8 17.4v1.9c0 1.2 2.6 2.2 5.8 2.2s5.8-1 5.8-2.2v-1.9'], ['y', DRI_E(8.6, 17.4, 5.8, 2.2)], ['y', 'M2.8 13.6v1.9c0 1.2 2.6 2.2 5.8 2.2s5.8-1 5.8-2.2v-1.9'], ['y', DRI_E(8.6, 13.6, 5.8, 2.2)], ['y', DRI_C(16.8, 8.6, 4.6)], ['l', DRI_C(16.8, 8.6, 3)], ['h', DRI_E(15.3, 6.8, 1.2, .7)], ['s', DRI_SP(21, 3.2, 1.5)]],
    self: [['p', DRI_PET(12, 12, 4.4, 3.4, 5)], ['y', DRI_C(12, 12, 2.3)], ['s', DRI_SP(20.3, 3.8, 1.5)]],
    other: [['y', DRI_ST(12, 12.6, 8.8, 3.9)], ['h', DRI_E(10, 10.5, 1.3, .8)]],
};
const DREAM_DAY_ICON = { morning: 'morning', food: 'food', work: 'career', body: 'health', look: 'look', learn: 'learn', people: 'love', home: 'home', car: 'car', travel: 'travel', money: 'money', good: 'self', evening: 'evening', own: 'other' };
// 👁 parts hidden with "My parts" (her 12-23: one button at the bottom) - the same on every device (sync-prefs.js). What was written
// in a hidden part stays saved; it only isn't shown. At least one part always stays
function dreamDayHideKey() { return 'weekwise_dream_day_hide_' + (currentUserId || ''); }
function dreamDayHidden() { try { const a = JSON.parse(localStorage.getItem(dreamDayHideKey()) || '[]'); return Array.isArray(a) ? a.filter(q => DREAM_DAY_QS.includes(q)) : []; } catch { return []; } }
let dreamPartsOpen = false;
// ✏️ the name of "a part of my own" (dream_items.note, up to 80): before anything is written in the part it waits here, and goes in with the text
function dreamOwnDraftKey() { return 'weekwise_dream_own_title_' + (currentUserId || ''); }
function dreamOwnDraft() { try { return localStorage.getItem(dreamOwnDraftKey()) || ''; } catch { return ''; } }
function dreamOwnTitle() { const row = dreamItems.find(d => d.category === 'day:own'); return String((row && row.note) || dreamOwnDraft() || '').trim(); }
// ✦ her picks 12-23 for the mirror: 35 a written part lights up in gold when it comes true (dream_items.done_at on the part's row),
// and when all the written parts are lit (at least 3) there are fireworks; 33 a written part opens the place in the app that helps
// make it real; 32 "AI writes with me" turns the short line into the day as if it is already happening (1 AI action, nothing changes
// without "Use this"); 34 "Share" makes a picture of the day that also fits as a phone wallpaper (share-cards.js scShareDreamDay)
const DREAM_DAY_GO = { morning: 'routine', food: 'meals', work: 'goals', body: 'sport', learn: 'goals', home: 'goals', car: 'goals', travel: 'budget', money: 'budget', evening: 'routine' };
const DREAM_GO_LABEL = { routine: 'daily_board_title', meals: 'nutrition_daily_tracker_title', goals: 'vision_board_menu_label', sport: 'hamburger_sport_tracking_label', budget: 'bottom_tab_finance' };
const DREAM_STAR = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${DRI_ST(12, 12.6, 9.4, 4.1)}" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
const DREAM_GO_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path class="dmr-go-arrow" d="M5 12h13M13 6.5 18.5 12 13 17.5"/></svg>';
const dreamAiSugg = {};
const dreamAiBusy = {};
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
    dreamTab = 'all';
    dreamPickCat = null;
    // גם היומנים (dream-journal.js) - השלט של חלום בעיר נדלק לפי הצעדים ביומן שלו; יומנים מלפני האיחוד מקבלים את החלום שלהם בספר
    await Promise.all([dreamLoad(), typeof djLoad === 'function' ? djLoad().catch(() => {}) : null]);
    if (typeof djLink === 'function') await djLink().catch(() => {});
    dreamRender();
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(open, reduce ? 0 : 750);
}
// סוגרים - גם השורה של החלומות ב"בשבילי" מתעדכנת (gvRenderDream ב-app.js). שדה פתוח של "יום החלומות" נשמר קודם
function closeDreamDiary() {
    const f = document.activeElement;
    if (f && f.classList && f.classList.contains('dream-dq-in')) dreamDaySave(f);
    if (f && f.matches && f.matches('[data-daytitle]')) dreamOwnTitleSave(f);
    const draft = dreamFlushDraft();
    Object.keys(dreamAiSugg).forEach(k => delete dreamAiSugg[k]);
    clearInterval(dreamClockT); dreamClockT = null;
    document.querySelectorAll('.dream-ov').forEach(x => x.remove());
    if (typeof gvRenderDream === 'function') { gvRenderDream(); if (draft) draft.then(() => gvRenderDream()); }
}

// שורת האייקונים לבחירת קטגוריה (ב"הכול" ובעריכה). נגיעה שנייה באותו אייקון מבטלת את הבחירה
function dreamCatPickerHtml(sel, attr) {
    return `<div class="dream-cats" role="group" aria-label="${dreamEsc(t('dream_cat_pick'))}">${DREAM_CATS.map(c => `<button type="button" class="dream-cat" ${attr}="${c}" aria-pressed="${sel === c}" aria-label="${dreamEsc(t('dream_cat_' + c))}" title="${dreamEsc(t('dream_cat_' + c))}">${dreamIcon(c)}</button>`).join('')}</div>`;
}

// a dream: ✓ (came true) and its name - a tap on the name opens the dream's journal
function dreamRowHtml(d) {
    const done = !!d.done_at;
    // ב"הכול" - האייקון של הקטגוריה לפני החלום
    const ic = dreamTab === 'all' && DREAM_CATS.includes(d.category) ? dreamIcon(d.category) : '';
    const book = typeof DJ_BOOK_SVG !== 'undefined' ? `<span class="dream-dj" data-open="${d.id}" aria-hidden="true">${DJ_BOOK_SVG}</span>` : '';
    return `<li class="dream-row${done ? ' is-done' : ''}" data-id="${d.id}">
        <button type="button" class="dream-check" data-check="${d.id}" aria-pressed="${done}" aria-label="${dreamEsc(t('dream_mark'))}"><span aria-hidden="true">✓</span></button>
        <button type="button" class="dream-text" data-open="${d.id}" aria-label="${dreamEsc(t('dj_glass_open'))}: ${dreamEsc(d.text)}">
            <span class="dream-line">${ic}${dreamEsc(d.text)}</span>
            ${d.note ? `<span class="dream-note">${dreamEsc(d.note)}</span>` : ''}
        </button>
        ${book}
    </li>`;
}

function dreamTabsHtml(list) {
    const counts = {};
    list.forEach(d => { const c = dreamCatOf(d); counts[c] = (counts[c] || 0) + 1; });
    const tab = (id, label, ic, n) => `<button type="button" class="dream-tab${dreamTab === id ? ' is-on' : ''}" role="tab" aria-selected="${dreamTab === id}" data-tab="${id}">${ic}<span>${dreamEsc(label)}</span>${n ? `<bdi class="dream-tab-n">${n}</bdi>` : ''}</button>`;
    return `<div class="dream-tabs" role="tablist" aria-label="${dreamEsc(t('dream_cat_pick'))}">${tab('all', t('dream_cat_all'), '', 0)}${tab('day', t('dream_day_tab'), dreamIcon('day'), 0)}${DREAM_CATS.map(c => tab(c, t('dream_cat_' + c), dreamIcon(c), counts[c] || 0)).join('')}</div>`;
}

// 🌃 "העיר של 2030" (הבחירה שלה 2026-12-21, מראה 50): בראש "הכול" - עיר עתידנית בלילה, ועל הבניינים שלטי ניאון עם החלומות.
// חלום שיש ביומן שלו צעדים קטנים - ראשון, והשלט שלו נדלק חזק יותר עם כל צעד שמסומן שם (dream-journal.js). עד 10 שלטים;
// בלי חלומות פתוחים - אלה שהתגשמו, בזהב; בלי חלומות בכלל - שתי הדוגמאות, חלשות. רק קישוט (החלומות עצמם ברשימה שמתחת)
const DREAM_NEON = ['#ffd88a', '#ff9fd2', '#8ee8ff', '#c9b5ff'];
// a few towers in the back only (her ask 2026-12-22: "מגדלים מאחורה אבל לא הרבה") - the dream signs stand out in front
const DREAM_TOWERS = [[3, 15, 64, 1], [27, 13, 92], [57, 16, 72, 1], [82, 14, 100]];
function dreamGlow(d) {
    if (d.done_at) return 1;
    const dj = typeof djForItem === 'function' && d.id ? djForItem(d.id) : null;
    const st = dj && Array.isArray(dj.steps) ? dj.steps : [];
    return st.length ? 0.5 + 0.5 * st.filter(s => s.done).length / st.length : 0.3;
}
function dreamCityHtml(list) {
    const open = list.filter(d => !d.done_at);
    // up to 10 dreams in the picture (her ask 2026-12-22: "עד 10 שיהיה בתמונה"), taken by the order of the tabs - travel, then
    // home, and so on (her ask 2026-12-22: "ומוחקים אחד להביא ולהוסיף מהמקום הבא... אם אין בטיולים אז מבית וכך הלאה"):
    // a dream that is deleted or comes true makes room for the next one in line; in each place the brighter signs first
    const rank = d => DREAM_CATS.indexOf(dreamCatOf(d));
    const signs = open.length ? open.slice().sort((a, b) => rank(a) - rank(b) || dreamGlow(b) - dreamGlow(a)).slice(0, 10)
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
function dreamDayRow(q) { const row = dreamItems.find(d => d.category === 'day:' + q); return row && String(row.text || '').trim() ? row : null; }
function dreamDayName(q) { return q === 'own' ? (dreamOwnTitle() || t('dream_day_q_own')) : t('dream_day_q_' + q); }
// a part: the heading (a label for the box; in my own part - its name), ☆ once something is written, the box, and under a written
// part its small buttons (a div and not a <label>, so the buttons inside are not part of the label)
function dreamDayPartHtml(q) {
    const row = dreamItems.find(d => d.category === 'day:' + q);
    const has = !!dreamDayRow(q);
    const lit = has && !!row.done_at;
    const id = 'dq-' + q;
    const own = q === 'own';
    const title = own ? dreamOwnTitle() : '';
    const head = own
        ? `<input type="text" class="dream-dq-title" data-daytitle maxlength="80" value="${dreamEsc(title)}" placeholder="${dreamEsc(t('dream_day_q_own'))}" aria-label="${dreamEsc(t('dream_day_own_title'))}" enterkeyhint="next">`
        : `<label for="${id}">${dreamEsc(t('dream_day_q_' + q))}</label>`;
    const star = has ? `<button type="button" class="dmr-star${lit ? ' is-on' : ''}" data-daystar="${q}" aria-pressed="${lit}" aria-label="${dreamEsc(t('dream_day_lit'))}" title="${dreamEsc(t('dream_day_lit'))}">${DREAM_STAR}</button>` : '';
    const go = DREAM_DAY_GO[q];
    const acts = has ? `<div class="dmr-acts"><button type="button" class="dmr-act is-ai${dreamAiBusy[q] ? ' is-busy' : ''}" data-dayai="${q}"${dreamAiBusy[q] ? ' aria-busy="true"' : ''}>${typeof SPARK_ICON !== 'undefined' ? SPARK_ICON : ''}<span>${dreamEsc(t('dream_ai_btn'))}</span></button>${go ? `<button type="button" class="dmr-act is-go" data-daygo="${go}">${DREAM_GO_ICON}<span>${dreamEsc(t(DREAM_GO_LABEL[go]))}</span></button>` : ''}</div>` : '';
    const sugg = dreamAiSugg[q];
    const ai = sugg ? `<div class="dmr-ai" role="group" aria-label="${dreamEsc(t('dream_ai_btn'))}"><p class="dmr-ai-text">${dreamEsc(sugg)}</p><div class="dmr-ai-btns"><button type="button" class="dmr-act is-use" data-aiuse="${q}">${dreamEsc(t('dream_ai_use'))}</button><button type="button" class="dmr-act" data-aikeep="${q}">${dreamEsc(t('dream_ai_keep'))}</button></div></div>` : '';
    return `<div class="dream-dq${own ? ' is-own' : ''}${lit ? ' is-lit' : ''}" data-dq="${q}">
            <span class="dream-dq-h">${dreamIcon(DREAM_DAY_ICON[q])}${head}${star}</span>
            <textarea class="dream-in dream-dq-in" id="${id}" data-day="${q}" rows="1" maxlength="200" placeholder="${dreamEsc(t('dream_day_ph_' + q))}"${own ? ` aria-label="${dreamEsc(title || t('dream_day_q_own'))}"` : ''}>${dreamEsc(row ? row.text : '')}</textarea>
            ${acts}${ai}
        </div>`;
}
// a part after its line was saved (☆ and the buttons come and go) - only around the box, so the typing goes on undisturbed
function dreamDayPartRefresh(q) {
    const box = document.querySelector(`.dmr .dream-dq[data-dq="${q}"]`);
    if (!box) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = dreamDayPartHtml(q);
    const fresh = tmp.firstElementChild;
    box.className = fresh.className;
    ['.dmr-star', '.dmr-acts', '.dmr-ai'].forEach(sel => { const o = box.querySelector(sel); if (o) o.remove(); });
    const star = fresh.querySelector('.dmr-star');
    if (star) box.querySelector('.dream-dq-h').appendChild(star);
    let after = box.querySelector('.dream-dq-in');
    ['.dmr-acts', '.dmr-ai'].forEach(sel => { const n = fresh.querySelector(sel); if (n && after) { after.after(n); after = n; } });
    dreamDayMirrorRefresh();
}
// the written parts that are shown; all of them lit (at least 3) = the whole day came true
function dreamDayWritten() { const hidden = dreamDayHidden(); return DREAM_DAY_QS.filter(q => !hidden.includes(q) && dreamDayRow(q)); }
function dreamDayAllLit() { const w = dreamDayWritten(); return w.length >= 3 && w.every(q => dreamDayRow(q).done_at); }
function dreamDayLitNoteHtml() { return dreamDayAllLit() ? `<p class="dmr-lit-note" role="status">${DREAM_STAR}<span>${dreamEsc(t('dream_day_all_lit'))}</span></p>` : ''; }
// the gold line in the glass and the "Share" button follow what is written and lit
function dreamDayMirrorRefresh() {
    const glass = document.querySelector('.dmr-glass');
    if (!glass) return;
    const old = glass.querySelector('.dmr-lit-note');
    const html = dreamDayLitNoteHtml();
    if (old && !html) old.remove();
    else if (!old && html) { const clock = glass.querySelector('.dmr-clock'); if (clock) clock.insertAdjacentHTML('afterend', html); }
    const sh = document.querySelector('[data-dayshare]');
    if (sh) sh.classList.toggle('hidden', !dreamDayWritten().length);
}
// ☆ → ★: the part came true. The double tap waits for the first one (disabled until it is saved)
async function dreamDayStar(q, btn) {
    const row = dreamDayRow(q);
    if (!row || !supabaseClient || !currentUserId || btn.disabled) return;
    const before = dreamDayAllLit();
    const doneAt = row.done_at ? null : new Date().toISOString();
    btn.disabled = true;
    const { error } = await supabaseClient.from('dream_items').update({ done_at: doneAt }).eq('id', row.id).eq('user_id', currentUserId);
    btn.disabled = false;
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    row.done_at = doneAt;
    dreamDayPartRefresh(q);
    const box = document.querySelector(`.dmr .dream-dq[data-dq="${q}"]`);
    if (box && doneAt) box.classList.add('is-lit-new');
    const nb = document.querySelector(`[data-daystar="${q}"]`);
    if (nb) nb.focus({ preventScroll: true });
    if (doneAt && !before && dreamDayAllLit()) dreamDayCelebrate();
}
// 🎆 the whole day is lit: fireworks inside the mirror and the gold line at the top of the glass
function dreamDayCelebrate() {
    const glass = document.querySelector('.dmr-glass');
    if (!glass) return;
    let field = glass.querySelector('.premium-sparkle-field');
    if (!field) { field = document.createElement('div'); field.className = 'premium-sparkle-field'; field.setAttribute('aria-hidden', 'true'); glass.appendChild(field); }
    if (typeof spawnUnlockFireworks === 'function') spawnUnlockFireworks(glass);
    const note = glass.querySelector('.dmr-lit-note');
    if (note) note.classList.add('is-new');
    showAppToast(t('dream_day_all_lit'));
}
// 🔗 to the place in the app (the book closes first; from inside "My Goals" the goals close too, so the place is not hidden under them)
function dreamDayGo(where) {
    const go = {
        routine: () => { if (typeof openDailyBoardModal === 'function') openDailyBoardModal(); },
        meals: () => navigateFromMenu('nutrition-section', 'meals'),
        goals: () => { if (typeof openGoalsVisionDrawer === 'function') openGoalsVisionDrawer(); },
        sport: () => navigateFromMenu('sport-section'),
        budget: () => navigateFromMenu('finance-section'),
    }[where];
    if (!go) return;
    closeDreamDiary();
    if (where !== 'goals' && typeof closeGoalsVisionDrawer === 'function') closeGoalsVisionDrawer();
    go();
}
// ✦ "AI writes with me": the same server helper as the rest of the app (nourish-ai, mode dreamday) - 1 AI action, the same line again is free
function dreamSig(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
async function dreamAiCall(payload) {
    try {
        const call = async () => {
            const { data } = await supabaseClient.auth.getSession();
            const token = data && data.session ? data.session.access_token : null;
            const ctl = new AbortController();
            const timer = setTimeout(() => ctl.abort(), 45000);
            try {
                return await fetch(`${SUPABASE_URL}/functions/v1/nourish-ai`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({ mode: 'dreamday', lang: currentLang, ...payload }),
                    signal: ctl.signal,
                });
            } finally { clearTimeout(timer); }
        };
        let res = await call();
        if (res.status === 401) { await supabaseClient.auth.refreshSession().catch(() => {}); res = await call(); }
        const j = await res.json().catch(() => ({}));
        if (res.status === 402 || j.error === 'limit_reached') { if (typeof openAiTopupSheet === 'function') openAiTopupSheet(); return null; }
        if (!res.ok || !j.ok || !j.result) { showAppToast(t('nai_fail'), 'error'); return null; }
        if (!j.cached && typeof loadAiUsage === 'function') loadAiUsage();
        return j.result;
    } catch {
        showAppToast(t('nai_fail'), 'error');
        return null;
    }
}
async function dreamDayAi(q, btn) {
    const ta = document.getElementById('dq-' + q);
    const text = String(ta && ta.value || '').trim().slice(0, 200);
    if (!text || dreamAiBusy[q]) return;
    if (!supabaseClient || !currentUserId) { showAppToast(t('error_not_connected'), 'error'); return; }
    dreamDaySave(ta);
    const name = dreamDayName(q);
    dreamAiBusy[q] = true;
    btn.classList.add('is-busy');
    btn.setAttribute('aria-busy', 'true');
    const res = await dreamAiCall({ text, ctx: { facts: [`The part of the dream day: ${name}`] }, ckey: `dd:${q}:${dreamSig(name + '|' + text)}` });
    delete dreamAiBusy[q];
    document.querySelectorAll(`[data-dayai="${q}"]`).forEach(b => { b.classList.remove('is-busy'); b.removeAttribute('aria-busy'); });
    const line = res && String(res.text || '').trim().slice(0, 200);
    if (!line) return;
    dreamAiSugg[q] = line;
    dreamDayPartRefresh(q);
    const use = document.querySelector(`[data-aiuse="${q}"]`);
    if (use) { use.focus({ preventScroll: true }); use.closest('.dmr-ai').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
}
function dreamDayAiUse(q) {
    const line = dreamAiSugg[q];
    delete dreamAiSugg[q];
    const ta = document.getElementById('dq-' + q);
    if (ta && line) { ta.value = line; dreamGrow(ta); dreamDaySave(ta); }
    dreamDayPartRefresh(q);
    if (ta) ta.focus({ preventScroll: true });
}
function dreamDayAiKeep(q) {
    delete dreamAiSugg[q];
    dreamDayPartRefresh(q);
    const b = document.querySelector(`[data-dayai="${q}"]`);
    if (b) b.focus({ preventScroll: true });
}
// 📤 the day as a picture (the parts that are shown and written, ★ on the ones that came true)
function dreamDayShare() {
    const f = document.activeElement;
    if (f && f.classList && f.classList.contains('dream-dq-in')) dreamDaySave(f);
    const parts = dreamDayWritten().map(q => { const r = dreamDayRow(q); return { name: dreamDayName(q), text: String(r.text).trim(), lit: !!r.done_at }; });
    if (!parts.length || typeof scShareDreamDay !== 'function') return;
    scShareDreamDay(t('dream_day_tab'), parts);
}
function dreamDayPartsHtml(hidden) {
    const share = typeof DJ_SHARE !== 'undefined' ? DJ_SHARE : '';
    return `<div class="dmr-btns"><button type="button" class="dmr-parts-btn" data-dayparts aria-expanded="${dreamPartsOpen}" aria-controls="dmr-parts">${dreamIcon('day')}<span>${dreamEsc(t('dream_day_parts'))}</span></button><button type="button" class="dmr-parts-btn dmr-share-btn${dreamDayWritten().length ? '' : ' hidden'}" data-dayshare>${share}<span>${dreamEsc(t('dj_share'))}</span></button></div>
        <div class="dmr-parts${dreamPartsOpen ? '' : ' hidden'}" id="dmr-parts" role="group" aria-label="${dreamEsc(t('dream_day_parts'))}">${DREAM_DAY_QS.map(q => {
        const on = !hidden.includes(q);
        const name = q === 'own' ? (dreamOwnTitle() || t('dream_day_q_own')) : t('dream_day_q_' + q);
        return `<button type="button" class="dmr-part${on ? ' is-on' : ''}" aria-pressed="${on}" data-daypart="${q}">${dreamIcon(DREAM_DAY_ICON[q])}<span>${dreamEsc(name)}</span></button>`;
    }).join('')}</div>`;
}
function dreamDayHtml() {
    const c = dreamClockText();
    const hidden = dreamDayHidden();
    return `<div class="dream-day dmr" role="tabpanel">
        <div class="dmr-glass">
            <div class="dmr-clock" aria-hidden="true"><bdi class="dmr-time">${dreamEsc(c.time)}</bdi><span class="dmr-date">${dreamEsc(c.date)}</span><span class="dmr-hi">${dreamEsc(c.hi)}</span></div>
            ${dreamDayLitNoteHtml()}
            <div class="dmr-ag">${DREAM_DAY_QS.filter(q => !hidden.includes(q)).map(dreamDayPartHtml).join('')}</div>
        </div>
        <span class="dmr-shelf" aria-hidden="true"></span>
        ${dreamDayPartsHtml(hidden)}
    </div>`;
}
// 👁 a part on/off; the open text box is saved first (the mirror is drawn again)
function dreamDayPartToggle(q) {
    const f = document.activeElement;
    if (f && f.classList && f.classList.contains('dream-dq-in')) dreamDaySave(f);
    if (f && f.matches && f.matches('[data-daytitle]')) dreamOwnTitleSave(f);
    let hidden = dreamDayHidden();
    if (hidden.includes(q)) hidden = hidden.filter(x => x !== q);
    else if (DREAM_DAY_QS.length - hidden.length > 1) hidden.push(q);
    else return;
    try { localStorage.setItem(dreamDayHideKey(), JSON.stringify(hidden)); } catch { }
    dreamRender();
    const b = document.querySelector(`[data-daypart="${q}"]`);
    if (b) b.focus({ preventScroll: true });
}
// ✏️ the name of my own part: on the row if there is one, otherwise it waits (dreamOwnDraft) for the first line
function dreamOwnTitleSave(el) {
    const title = String(el.value || '').trim().slice(0, 80);
    const row = dreamItems.find(d => d.category === 'day:own');
    const ta = document.querySelector('.dream-dq-in[data-day="own"]');
    if (ta) ta.setAttribute('aria-label', title || t('dream_day_q_own'));
    const chip = document.querySelector('[data-daypart="own"] span');
    if (chip) chip.textContent = title || t('dream_day_q_own');
    if (!row) { try { if (title) localStorage.setItem(dreamOwnDraftKey(), title); else localStorage.removeItem(dreamOwnDraftKey()); } catch { } return; }
    if ((row.note || '') === title) return;
    dreamDayBusy.own = (dreamDayBusy.own || Promise.resolve()).then(async () => {
        const { error } = await supabaseClient.from('dream_items').update({ note: title || null }).eq('id', row.id).eq('user_id', currentUserId);
        if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
        row.note = title || null;
        if (el.isConnected) { el.classList.add('is-saved'); setTimeout(() => el.classList.remove('is-saved'), 1400); }
    }).catch(() => {});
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
    page.querySelectorAll('[data-daytitle]').forEach(el => {
        el.addEventListener('change', () => dreamOwnTitleSave(el));
        el.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); const ta = page.querySelector('.dream-dq-in[data-day="own"]'); if (ta) ta.focus(); } });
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
        const pb = e.target.closest('[data-dayparts]');
        if (pb) { dreamPartsOpen = !dreamPartsOpen; pb.setAttribute('aria-expanded', String(dreamPartsOpen)); const box = page.querySelector('.dmr-parts'); if (box) { box.classList.toggle('hidden', !dreamPartsOpen); if (dreamPartsOpen) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } return; }
        const dp = e.target.closest('[data-daypart]');
        if (dp) { dreamDayPartToggle(dp.dataset.daypart); return; }
        const ds = e.target.closest('[data-daystar]');
        if (ds) { dreamDayStar(ds.dataset.daystar, ds); return; }
        const dg = e.target.closest('[data-daygo]');
        if (dg) { dreamDayGo(dg.dataset.daygo); return; }
        const da = e.target.closest('[data-dayai]');
        if (da) { dreamDayAi(da.dataset.dayai, da); return; }
        const au = e.target.closest('[data-aiuse]');
        if (au) { dreamDayAiUse(au.dataset.aiuse); return; }
        const ak = e.target.closest('[data-aikeep]');
        if (ak) { dreamDayAiKeep(ak.dataset.aikeep); return; }
        if (e.target.closest('[data-dayshare]')) { dreamDayShare(); return; }
        const tb = e.target.closest('[data-tab]');
        if (tb) { dreamFlushDraft(); dreamTab = tb.dataset.tab; dreamRender(); return; }
        const pc = e.target.closest('[data-pcat]');
        if (pc) { dreamPickCat = dreamPickCat === pc.dataset.pcat ? null : pc.dataset.pcat; page.querySelectorAll('[data-pcat]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pcat === dreamPickCat))); return; }
        const c = e.target.closest('[data-check]');
        if (c) { dreamFlushDraft(); dreamToggle(c.dataset.check, c); return; }
        // 📖 the dream's journal opens on top of the book (dream-journal.js); ✕ there comes back here
        const op = e.target.closest('[data-open]');
        if (op && typeof openDreamJournal === 'function' && !document.querySelector('.dj-ov:not(.dj-demo)')) { dreamFlushDraft(); openDreamJournal({ item: op.dataset.open }); }
    };
}

// a dream written and left there (another tab, ✕, a dream's journal) without "+" is saved anyway, like the answers of "my dream
// day" (her 12-22: "רשמתי חלומות בבית וכו וזה לא שמר"). Reads the fields at once, before the page changes
function dreamFlushDraft() {
    const t1 = document.getElementById('dream-new');
    if (!t1 || !String(t1.value || '').trim()) return null;
    return dreamAdd(true).then(() => {
        // the counts on the tabs and the city - but not while something new is being written on the page
        const a = document.activeElement;
        if (!(a && a.closest && a.closest('#dream-page') && /^(INPUT|TEXTAREA)$/.test(a.tagName))) dreamRender();
    });
}
async function dreamAdd(quiet) {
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
    if (quiet) return;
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
            const title = q === 'own' ? (String((document.querySelector('[data-daytitle]') || {}).value || '').trim() || dreamOwnDraft()).slice(0, 80) : '';
            const res = await supabaseClient.from('dream_items').insert({ user_id: currentUserId, text, category: cat, sort_order: 0, ...(title ? { note: title } : {}) }).select().single();
            error = res.error;
            if (!error && res.data) { dreamItems.push(res.data); if (q === 'own') try { localStorage.removeItem(dreamOwnDraftKey()); } catch { } }
        }
        if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
        if (el.isConnected) { el.classList.add('is-saved'); setTimeout(() => el.classList.remove('is-saved'), 1400); }
        // ☆ and the small buttons appear with the first line (and leave when the line is erased)
        if (!text) delete dreamAiSugg[q];
        if (el.isConnected) dreamDayPartRefresh(q);
    }).catch(() => {});
}

async function dreamToggle(id, btn) {
    const d = dreamItems.find(x => x.id === id);
    if (!d) return;
    const doneAt = d.done_at ? null : new Date().toISOString();
    const { error } = await supabaseClient.from('dream_items').update({ done_at: doneAt }).eq('id', id).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    d.done_at = doneAt;
    // its journal too: a dream that came true goes to the "Came true" shelf there, and leaves the home screen
    const dj = typeof djForItem === 'function' ? djForItem(id) : null;
    if (dj && typeof djUpdate === 'function') djUpdate(dj, doneAt ? { done_at: doneAt, on_home: false } : { done_at: null }, true).then(() => { if (typeof djHomeRender === 'function') djHomeRender(); });
    if (doneAt) {
        const page = document.getElementById('dream-page');
        if (page && typeof spawnGentleConfettiBurst === 'function') spawnGentleConfettiBurst(page, 34, undefined, undefined, ['#f4c95d', '#ffe9a8', '#c9a2ff', '#ffffff']);
        showAppToast(t('dream_came_true'));
    }
    dreamRender();
}
