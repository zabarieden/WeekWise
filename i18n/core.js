// נבנה אוטומטית מ-i18n.js (build-i18n.pl) - לא לערוך כאן
// --- מנוע תרגום ורב-לשוניות: מילון + לוגיקת RTL/LTR דינמית ---
// סדר אלפביתי לפי שם השפה באנגלית (Arabic, Bengali, Catalan...) - כדי שרשימת
// בורר השפה תוצג לפי סדר א"ב יציב, ולא לפי סדר ההוספה ההיסטורי של כל שפה
const SUPPORTED_LANGUAGES = ['ar', 'bn', 'ca', 'zh', 'cs', 'da', 'nl', 'en', 'fi', 'fr', 'de', 'el', 'he', 'hi', 'hu', 'id', 'it', 'ja', 'ko', 'nb', 'pl', 'pt', 'ro', 'ru', 'es', 'sw', 'sv', 'th', 'tr', 'uk', 'ur', 'vi', 'yo'];
const RTL_LANGUAGES = ['he', 'ar', 'ur'];
const LANGUAGE_NAMES = { en: 'English', he: 'עברית', es: 'Español', fr: 'Français', ar: 'العربية', ru: 'Русский', de: 'Deutsch', pt: 'Português', ja: '日本語', zh: '中文', hi: 'हिन्दी', ko: '한국어', tr: 'Türkçe', id: 'Bahasa Indonesia', it: 'Italiano', vi: 'Tiếng Việt', pl: 'Polski', th: 'ไทย', ur: 'اردو', bn: 'বাংলা', sw: 'Kiswahili', uk: 'Українська', el: 'Ελληνικά', nl: 'Nederlands', ca: 'Català', ro: 'Română', yo: 'Yorùbá', sv: 'Svenska', nb: 'Norsk', da: 'Dansk', cs: 'Čeština', hu: 'Magyar', fi: 'Suomi' };
// דגלים לבורר השפה החדש (חיפוש) - מפה נפרדת מ-LANGUAGE_NAMES כדי שהוספת שפה
// עתידית תדרוש רק שורה אחת נוספת כאן ובתרגומים, לא שינוי מבני
const LANGUAGE_FLAGS = { en: '🇺🇸', he: '🇮🇱', es: '🇪🇸', fr: '🇫🇷', ar: '🇸🇦', ru: '🇷🇺', de: '🇩🇪', pt: '🇧🇷', ja: '🇯🇵', zh: '🇨🇳', hi: '🇮🇳', ko: '🇰🇷', tr: '🇹🇷', id: '🇮🇩', it: '🇮🇹', vi: '🇻🇳', pl: '🇵🇱', th: '🇹🇭', ur: '🇵🇰', bn: '🇧🇩', sw: '🇰🇪', uk: '🇺🇦', el: '🇬🇷', nl: '🇳🇱', ca: '🇪🇸', ro: '🇷🇴', yo: '🇳🇬', sv: '🇸🇪', nb: '🇳🇴', da: '🇩🇰', cs: '🇨🇿', hu: '🇭🇺', fi: '🇫🇮' };

// בורר-חיפוש המדינה (openCountryPicker ב-app.js) - אותו רעיון בדיוק כמו
// LANGUAGE_NAMES/LANGUAGE_FLAGS למעלה. שמות המדינות נשארים באנגלית בכל שפת
// ממשק (לא מתורגמים) - כמו LANGUAGE_NAMES עצמו, כדי לא להוסיף עוד עשרות
// מפתחות תרגום פר-שפה רק בשביל שם מדינה בבורר. הרשימה כוללת כמה מדינות
// עיקריות לכל שפה נתמכת (לא רק אחת) - למשל אנגלית: ארה"ב/בריטניה/קנדה/
// אוסטרליה/אירלנד/ניו זילנד/דרום אפריקה, ספרדית: ספרד/מקסיקו/ארגנטינה/
// קולומביה/צ'ילה/פרו וכו' - לפי בקשה מפורשת. il/us ראשונות (ברירת המחדל
// הוותיקה), השאר לפי סדר א"ב של השם האנגלי
const COUNTRY_LIST = ['il', 'us', 'ar', 'au', 'at', 'bd', 'by', 'be', 'br', 'ca', 'cl', 'cn', 'co', 'cy', 'cz', 'dk', 'eg', 'fi', 'fr', 'de', 'gr', 'hk', 'hu', 'in', 'id', 'ie', 'it', 'jp', 'jo', 'kz', 'ke', 'mx', 'ma', 'nl', 'nz', 'ng', 'no', 'pk', 'pe', 'pl', 'pt', 'ro', 'ru', 'sa', 'sg', 'za', 'kr', 'es', 'se', 'ch', 'tw', 'tz', 'th', 'tr', 'ae', 'ua', 'gb', 'vn'];
const COUNTRY_NAMES = { il: 'Israel', us: 'United States', ar: 'Argentina', au: 'Australia', at: 'Austria', bd: 'Bangladesh', by: 'Belarus', be: 'Belgium', br: 'Brazil', ca: 'Canada', cl: 'Chile', cn: 'China', co: 'Colombia', cy: 'Cyprus', cz: 'Czechia', dk: 'Denmark', eg: 'Egypt', fi: 'Finland', fr: 'France', de: 'Germany', gr: 'Greece', hk: 'Hong Kong', hu: 'Hungary', in: 'India', id: 'Indonesia', ie: 'Ireland', it: 'Italy', jp: 'Japan', jo: 'Jordan', kz: 'Kazakhstan', ke: 'Kenya', mx: 'Mexico', ma: 'Morocco', nl: 'Netherlands', nz: 'New Zealand', ng: 'Nigeria', no: 'Norway', pk: 'Pakistan', pe: 'Peru', pl: 'Poland', pt: 'Portugal', ro: 'Romania', ru: 'Russia', sa: 'Saudi Arabia', sg: 'Singapore', za: 'South Africa', kr: 'South Korea', es: 'Spain', se: 'Sweden', ch: 'Switzerland', tw: 'Taiwan', tz: 'Tanzania', th: 'Thailand', tr: 'Turkey', ae: 'United Arab Emirates', ua: 'Ukraine', gb: 'United Kingdom', vn: 'Vietnam' };
const COUNTRY_FLAGS = { il: '🇮🇱', us: '🇺🇸', ar: '🇦🇷', au: '🇦🇺', at: '🇦🇹', bd: '🇧🇩', by: '🇧🇾', be: '🇧🇪', br: '🇧🇷', ca: '🇨🇦', cl: '🇨🇱', cn: '🇨🇳', co: '🇨🇴', cy: '🇨🇾', cz: '🇨🇿', dk: '🇩🇰', eg: '🇪🇬', fi: '🇫🇮', fr: '🇫🇷', de: '🇩🇪', gr: '🇬🇷', hk: '🇭🇰', hu: '🇭🇺', in: '🇮🇳', id: '🇮🇩', ie: '🇮🇪', it: '🇮🇹', jp: '🇯🇵', jo: '🇯🇴', kz: '🇰🇿', ke: '🇰🇪', mx: '🇲🇽', ma: '🇲🇦', nl: '🇳🇱', nz: '🇳🇿', ng: '🇳🇬', no: '🇳🇴', pk: '🇵🇰', pe: '🇵🇪', pl: '🇵🇱', pt: '🇵🇹', ro: '🇷🇴', ru: '🇷🇺', sa: '🇸🇦', sg: '🇸🇬', za: '🇿🇦', kr: '🇰🇷', es: '🇪🇸', se: '🇸🇪', ch: '🇨🇭', tw: '🇹🇼', tz: '🇹🇿', th: '🇹🇭', tr: '🇹🇷', ae: '🇦🇪', ua: '🇺🇦', gb: '🇬🇧', vn: '🇻🇳' };

let currentLang = 'en';

function isRTL(lang) { return RTL_LANGUAGES.includes(lang); }

// כל שפה בקובץ משלה (2026-10-21, "שיעבוד חלק גם בחיבור איטי"): הקובץ הזה הוא המקור, וממנו נבנים i18n/core.js
// (המנוע) ו-i18n/<lang>.js (שפה אחת). האפליקציה טוענת רק את השפה שבשימוש; שפה אחרת נטענת כשעוברים אליה
const i18nFiles = {};
// 🔄 קובץ שפה ישן (בקשתה 2026-11-26 - בחלון של נוריש הופיעו "nm_flow_q" במקום מילים): כשטוענים בדיוק בזמן עדכון, השרת יכול
// להחזיר את הקובץ הקודם תחת השם החדש. לכל קובץ שפה יש סימן גרסה (I18N_FILE_V, נכתב ב-build-i18n.pl); אם הוא לא תואם
// ל-I18N_V - מורידים את הקובץ שוב, עוקפים את המטמון, ורק אז מציגים את המילים
var I18N_FILE_V = typeof I18N_FILE_V !== 'undefined' ? I18N_FILE_V : {};
const i18nRefetches = {};
function i18nIsFresh(lang) { return typeof I18N_V === 'undefined' || I18N_FILE_V[lang] === I18N_V; }
function i18nRefetch(lang) {
    if (typeof document === 'undefined') return Promise.resolve(false);
    if (!i18nRefetches[lang]) {
        i18nRefetches[lang] = new Promise(resolve => {
            const s = document.createElement('script');
            s.src = `i18n/${lang}.js?v=${I18N_V}&r=${Date.now()}`;
            s.onload = () => resolve(i18nIsFresh(lang));
            s.onerror = () => resolve(false);
            document.head.appendChild(s);
        });
    }
    return i18nRefetches[lang];
}
function i18nLoad(lang) {
    if (translations[lang]) return i18nIsFresh(lang) ? Promise.resolve(true) : i18nRefetch(lang).then(() => true);
    if (!SUPPORTED_LANGUAGES.includes(lang) || typeof document === 'undefined') return Promise.resolve(false);
    if (!i18nFiles[lang]) {
        i18nFiles[lang] = new Promise(resolve => {
            const s = document.createElement('script');
            s.src = `i18n/${lang}.js?v=${typeof I18N_V !== 'undefined' ? I18N_V : '0'}`;
            s.onload = () => { if (!translations[lang]) { resolve(false); return; } if (i18nIsFresh(lang)) resolve(true); else i18nRefetch(lang).then(() => resolve(true)); };
            s.onerror = () => { delete i18nFiles[lang]; resolve(false); };
            document.head.appendChild(s);
        });
    }
    return i18nFiles[lang];
}
// ערך של מפתח בכל השפות (לזיהוי מילים שנכתבו בשפה אחרת) - גם כשרק שפה אחת טעונה (I18N_CROSS ב-i18n/core.js)
function i18nAllValues(key) {
    if (typeof I18N_CROSS !== 'undefined' && I18N_CROSS[key]) return Object.values(I18N_CROSS[key]);
    return Object.keys(translations).map(l => translations[l] && translations[l][key]).filter(Boolean);
}
// הכותרות המוכנות של "מה חשוב היום" בכל השפות (כותרת → מפתח), נטען רק כשצריך (i18n/focus.js)
let i18nFocusPromise = null;
function i18nFocusIndex() {
    if (typeof I18N_FOCUS !== 'undefined') return Promise.resolve(I18N_FOCUS);
    if (typeof document === 'undefined' || typeof I18N_V === 'undefined') return Promise.resolve(null);
    if (!i18nFocusPromise) {
        i18nFocusPromise = new Promise(resolve => {
            const s = document.createElement('script');
            s.src = `i18n/focus.js?v=${I18N_V}`;
            s.onload = () => resolve(typeof I18N_FOCUS !== 'undefined' ? I18N_FOCUS : null);
            s.onerror = () => { i18nFocusPromise = null; resolve(null); };
            document.head.appendChild(s);
        });
    }
    return i18nFocusPromise;
}
let i18nEnAsked = false;
let i18nApplied = false;   // שפה כבר הוחלה על המסך (setLanguage הגיעה עד הסוף)
let i18nWanted = null;     // השפה האחרונה שביקשו - בשתי החלפות מהירות רק האחרונה מוחלת
function t(key) {
    const cur = translations[currentLang];
    if (cur && cur[key] !== undefined) return cur[key];
    const en = translations.en;
    if (en && en[key] !== undefined) return en[key];
    // בכל קובץ שפה יש כל המפתחות (build-i18n.pl משלים מאנגלית), אז אנגלית נטענת רק כששום שפה לא הגיעה
    if (!cur && !en && !i18nEnAsked && !Object.keys(translations).length) { i18nEnAsked = true; i18nLoad('en'); }
    return key;
}
// השפות שהמשתמש השתמש בהן במכשיר הזה (רק אז שווה לטעון את הכותרות של כל השפות, i18n/focus.js)
function i18nLangsSeen() {
    try { return JSON.parse(localStorage.getItem('weekwise_langs_seen') || '[]'); } catch (e) { return []; }
}

// 🔁 קובץ השפה לא הגיע (חיבור חלש בפתיחה - בקשתה 2026-12-12: "למה פתחתי את האפליקציה והיא באנגלית פתאום?"): האנגלית רק
// בינתיים. מנסים שוב לבד - אחרי כמה שניות, כשהרשת חוזרת וכשחוזרים לאפליקציה - ומחליפים לשפה השמורה ברגע שהקובץ הגיע.
// בחירה של שפה ביד באמצע מבטלת את הניסיונות
let i18nRetry = null;
function i18nRetryLater(lang, opts) {
    if (typeof window === 'undefined' || typeof document === 'undefined' || (i18nRetry && i18nRetry.lang === lang)) return;
    const r = i18nRetry = { lang, n: 0, timer: null, busy: false };
    const stop = () => {
        if (r.timer) clearTimeout(r.timer);
        window.removeEventListener('online', tryNow);
        document.removeEventListener('visibilitychange', onVis);
        if (i18nRetry === r) i18nRetry = null;
    };
    const schedule = () => {
        if (r.timer) clearTimeout(r.timer);
        const waits = [3000, 8000, 20000, 45000, 90000, 180000];
        if (r.n < waits.length) r.timer = setTimeout(tryNow, waits[r.n++]);
    };
    const tryNow = () => {
        if (i18nRetry !== r) { stop(); return; }
        if (r.busy) return;
        r.busy = true;
        i18nLoad(lang).then(ok => {
            r.busy = false;
            if (i18nRetry !== r) { stop(); return; }
            if (!ok) { schedule(); return; }
            stop();
            if (i18nWanted === 'en' && currentLang === 'en') setLanguage(lang, opts);
        });
    };
    const onVis = () => { if (document.visibilityState === 'visible') tryNow(); };
    window.addEventListener('online', tryNow);
    document.addEventListener('visibilitychange', onVis);
    schedule();
}

function setLanguage(lang, opts) {
    if (!SUPPORTED_LANGUAGES.includes(lang)) lang = 'en';
    if (i18nRetry && !(opts && opts.i18nFallback)) i18nRetry = null;
    i18nWanted = lang;
    if (!translations[lang]) {
        // השפה עוד לא נטענה: טוענים את הקובץ שלה ואז מחליפים. אם הטעינה נכשלה ועוד אין שפה על המסך - אנגלית
        // בינתיים, בלי לשכוח את השפה השמורה (תקלה רגעית ברשת לא מחליפה למישהו את השפה), ומנסים שוב לבד
        return i18nLoad(lang).then(ok => {
            if (i18nWanted !== lang) return;
            if (ok) return setLanguage(lang, opts);
            if (lang !== 'en' && !i18nApplied) {
                i18nRetryLater(lang, opts);
                return setLanguage('en', { keepSaved: true, i18nFallback: true });
            }
        });
    }
    // 🔄 קובץ שפה ישן מהמטמון: מציגים בינתיים את מה שיש, מורידים את החדש ומחילים שוב (פעם אחת - i18nRefetches)
    if (!i18nIsFresh(lang) && !i18nRefetches[lang]) i18nRefetch(lang).then(() => { if (i18nWanted === lang) setLanguage(lang, opts); });
    currentLang = lang;
    i18nApplied = true;
    if (!(opts && opts.keepSaved)) {
        try {
            localStorage.setItem('weekwise_lang', lang);
            const seen = i18nLangsSeen();
            if (!seen.includes(lang)) localStorage.setItem('weekwise_langs_seen', JSON.stringify(seen.concat(lang)));
        } catch (e) { /* אין אחסון (גלישה פרטית) - השפה פשוט לא נשמרת */ }
    }
    document.documentElement.lang = lang;
    document.documentElement.dir = isRTL(lang) ? 'rtl' : 'ltr';
    applyTranslations();
    if (typeof onLanguageChanged === 'function') onLanguageChanged();
}

function loadSavedLanguage() {
    let saved = null;
    try { saved = localStorage.getItem('weekwise_lang'); } catch (e) { /* אין אחסון - אנגלית */ }
    return setLanguage(saved && SUPPORTED_LANGUAGES.includes(saved) ? saved : 'en');
}

// 🗑️ באפליקציה = פח הזכוכית הסגול המצויר, שהמכסה שלו נפתח בנגיעה (בחירה 2026-11-18: "סמל הפח החדש - 3 + מכסה שנפתח").
// כל טקסט עם 🗑️ (כפתורים, שאלות נפוצות, הסיור) מציג אותו במקום האימוג'י. הצבעים והגרדיאנט - ב-theme.css (.ic-bin)
// ו-#bin-glass ב-index.html
const BIN_SVG = '<svg class="ic-bin" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="bin-body" d="M6 7.4l1 11.6a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-11.6z"/><path class="bin-shine" d="M8.3 9.8l.6 7.6"/><g class="bin-lid"><rect x="3.5" y="5.4" width="17" height="2.4" rx="1.2"/><path d="M9.3 5.4v-.8c0-.6.4-1 1-1h3.4c.6 0 1 .4 1 1v.8"/></g></svg>';
function binHtml(text) {
    const esc = String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    return esc.replace(/🗑️?/g, BIN_SVG);
}
// ⏰ → שעון מעורר סגול מצויר, באותו סגנון זכוכית של הפח (בקשתה 2026-11-24: "תוריד את השעון הזה מכל התזכורות ובמקומו
// שעון סגול שמתאים לאפליקציה בכל המקומות" + "שעוברים מעליו עם העכבר או האצבע שיזוז כאילו הוא מצלצל"). כל טקסט שמגיע
// למסך עם ⏰ - מתרגום, הודעה, צ'אט או כרטיס - עובר כאן (MutationObserver), כך שאין צורך לגעת בכל מקום בנפרד.
// בתוך option / select / textarea אי אפשר לצייר, ושם השעון פשוט יורד. התראות של הטלפון נשארות עם האימוג'י (טקסט בלבד)
const CLOCK_SVG = '<svg class="ic-clock" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="clk-bell" d="M3.6 7.4a3.4 3.4 0 0 1 4.6-4.6M20.4 7.4a3.4 3.4 0 0 0-4.6-4.6"/><circle class="clk-body" cx="12" cy="13" r="7.3"/><path class="clk-shine" d="M7.9 11.2a4.6 4.6 0 0 1 2.6-2.9"/><path class="clk-hands" d="M12 9.3V13l2.7 1.7"/><path class="clk-legs" d="M7.4 19.4l-1.5 1.8M16.6 19.4l1.5 1.8"/></svg>';
const CLOCK_EMOJI_RE = /⏰️?/g;
function clockifyNode(root) {
    if (!root || typeof document === 'undefined') return;
    if (root.nodeType === 3) root = root.parentElement;
    if (!root || (root.textContent || '').indexOf('⏰') === -1) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: n => (n.nodeValue.indexOf('⏰') !== -1 && n.parentElement && !n.parentElement.closest('script, style, title, svg')) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(n => {
        if (n.parentElement.closest('option, select, textarea, [contenteditable="true"]')) { n.nodeValue = n.nodeValue.replace(CLOCK_EMOJI_RE, '').replace(/^\s+/, ''); return; }
        const parts = n.nodeValue.split(CLOCK_EMOJI_RE);
        const frag = document.createDocumentFragment();
        parts.forEach((p, i) => {
            if (p) frag.appendChild(document.createTextNode(p));
            if (i < parts.length - 1) { const box = document.createElement('span'); box.innerHTML = CLOCK_SVG; frag.appendChild(box.firstChild); }
        });
        n.parentNode.replaceChild(frag, n);
    });
}
if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
    const clockObserver = new MutationObserver(muts => {
        for (const m of muts) {
            if (m.type === 'characterData') { if ((m.target.nodeValue || '').indexOf('⏰') !== -1) clockifyNode(m.target); continue; }
            m.addedNodes.forEach(n => { if ((n.nodeType === 1 || n.nodeType === 3) && (n.textContent || '').indexOf('⏰') !== -1) clockifyNode(n); });
        }
    });
    const startClocks = () => { clockifyNode(document.body); clockObserver.observe(document.body, { childList: true, subtree: true, characterData: true }); };
    if (document.body) startClocks(); else document.addEventListener('DOMContentLoaded', startClocks);
    // 🔔 נגיעה באצבע (או לחיצה) - השעון מצלצל רגע; בעכבר זה קורה כבר במעבר מעליו (theme.css)
    document.addEventListener('pointerdown', e => {
        const hit = e.target && e.target.closest ? (e.target.closest('.ic-clock') || (e.target.closest('button, a, label, [role="button"], .reminder-toast') || { querySelector: () => null }).querySelector('.ic-clock')) : null;
        if (!hit) return;
        hit.classList.remove('is-ringing');
        void hit.getBoundingClientRect();
        hit.classList.add('is-ringing');
        setTimeout(() => hit.classList.remove('is-ringing'), 900);
    }, { passive: true });
}

// טקסט רגיל לאלמנט - ואם יש בו 🗑️, עם הפח המצויר
function setTextWithBins(el, text) {
    if (String(text).indexOf('🗑') === -1) el.textContent = text;
    else el.innerHTML = binHtml(text);
}

function applyTranslations() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
        let s = t(el.getAttribute('data-i18n'));
        // data-i18n-noemoji: האייקון מצויר ליד הטקסט (עזרה ושימוש, 2026-12-18) - בלי האימוג'י שבתחילת התרגום
        if (el.hasAttribute('data-i18n-noemoji')) s = String(s).replace(/^(?:[\p{Extended_Pictographic}\uFE0F\u200D]|\s)+/u, '');
        setTextWithBins(el, s);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        el.placeholder = t(el.getAttribute('data-i18n-placeholder'));
    });
    document.querySelectorAll('[data-i18n-title]').forEach(el => {
        el.title = t(el.getAttribute('data-i18n-title'));
    });
    // data-i18n-tooltip: מזין תוכן לתגית עצמאית (::after ב-theme.css, ר'
    // [data-tooltip]) בעיצוב האפליקציה, במקום ה-title הדפדפני הגנרי (לא ניתן
    // לעצב עם CSS בכלל). data-i18n-aria-label נפרד (לא title) לנגישות בלבד -
    // לא מציג תגית ויזואלית משלו, כדי לא ליצור שתי תגיות-רמז כפולות בו-זמנית
    document.querySelectorAll('[data-i18n-tooltip]').forEach(el => {
        el.setAttribute('data-tooltip', t(el.getAttribute('data-i18n-tooltip')));
    });
    document.querySelectorAll('[data-i18n-aria-label]').forEach(el => {
        el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria-label')));
    });
    const langSelect = document.getElementById('language-select');
    if (langSelect) langSelect.value = currentLang;
}

const I18N_V = '840';
const I18N_CROSS = {
    nm_pos_1: { en: "Breakfast", he: "ארוחת בוקר", es: "Desayuno", fr: "Petit-déjeuner", ar: "الفطور", ru: "Завтрак", de: "Frühstück", pt: "Café da manhã", ja: "朝食", zh: "早餐", hi: "नाश्ता", ko: "아침 식사", tr: "Kahvaltı", id: "Sarapan", it: "Colazione", vi: "Bữa sáng", pl: "Śniadanie", th: "มื้อเช้า", ur: "ناشتہ", bn: "সকালের নাশতা", sw: "Kifungua kinywa", uk: "Сніданок", el: "Πρωινό", nl: "Ontbijt", ca: "Esmorzar", ro: "Mic dejun", yo: "Oúnjẹ àárọ̀", sv: "Frukost", nb: "Frokost", da: "Morgenmad", cs: "Snídaně", hu: "Reggeli", fi: "Aamiainen" },
    nm_pos_2: { en: "Snack", he: "נשנוש", es: "Tentempié", fr: "Collation", ar: "وجبة خفيفة", ru: "Перекус", de: "Snack", pt: "Lanche", ja: "間食", zh: "加餐", hi: "स्नैक", ko: "간식", tr: "Ara öğün", id: "Camilan", it: "Spuntino", vi: "Bữa phụ", pl: "Przekąska", th: "ของว่าง", ur: "اسنیک", bn: "নাশতা", sw: "Kitafunio", uk: "Перекус", el: "Σνακ", nl: "Tussendoortje", ca: "Refrigeri", ro: "Gustare", yo: "Ìpanu", sv: "Mellanmål", nb: "Mellommåltid", da: "Mellemmåltid", cs: "Svačina", hu: "Nasi", fi: "Välipala" },
    nm_pos_3: { en: "Lunch", he: "ארוחת צהריים", es: "Almuerzo", fr: "Déjeuner", ar: "الغداء", ru: "Обед", de: "Mittagessen", pt: "Almoço", ja: "昼食", zh: "午餐", hi: "दोपहर का भोजन", ko: "점심 식사", tr: "Öğle yemeği", id: "Makan siang", it: "Pranzo", vi: "Bữa trưa", pl: "Obiad", th: "มื้อกลางวัน", ur: "دوپہر کا کھانا", bn: "দুপুরের খাবার", sw: "Chakula cha mchana", uk: "Обід", el: "Μεσημεριανό", nl: "Lunch", ca: "Dinar", ro: "Prânz", yo: "Oúnjẹ ọ̀sán", sv: "Lunch", nb: "Lunsj", da: "Frokost", cs: "Oběd", hu: "Ebéd", fi: "Lounas" },
    nm_pos_4: { en: "Evening snack", he: "נשנוש ערב", es: "Merienda", fr: "Collation du soir", ar: "وجبة خفيفة مسائية", ru: "Вечерний перекус", de: "Abendsnack", pt: "Lanche da noite", ja: "夜の間食", zh: "晚间加餐", hi: "शाम का स्नैक", ko: "저녁 간식", tr: "Akşam ara öğünü", id: "Camilan malam", it: "Spuntino serale", vi: "Bữa phụ tối", pl: "Wieczorna przekąska", th: "ของว่างตอนเย็น", ur: "شام کا اسنیک", bn: "সন্ধ্যার নাশতা", sw: "Kitafunio cha jioni", uk: "Вечірній перекус", el: "Βραδινό σνακ", nl: "Avondsnack", ca: "Refrigeri del vespre", ro: "Gustare de seară", yo: "Ìpanu ìrọ̀lẹ́", sv: "Kvällsmål", nb: "Kveldsmat", da: "Aftensnack", cs: "Večerní svačina", hu: "Esti nasi", fi: "Iltapala" },
    nm_pos_dinner: { en: "Light dinner", he: "ארוחת ערב קלה", es: "Cena ligera", fr: "Dîner léger", ar: "عشاء خفيف", ru: "Лёгкий ужин", de: "Leichtes Abendessen", pt: "Jantar leve", ja: "軽めの夕食", zh: "清淡晚餐", hi: "हल्का रात का खाना", ko: "가벼운 저녁 식사", tr: "Hafif akşam yemeği", id: "Makan malam ringan", it: "Cena leggera", vi: "Bữa tối nhẹ", pl: "Lekka kolacja", th: "มื้อเย็นเบาๆ", ur: "ہلکا رات کا کھانا", bn: "হালকা রাতের খাবার", sw: "Chakula chepesi cha jioni", uk: "Легка вечеря", el: "Ελαφρύ βραδινό", nl: "Licht avondeten", ca: "Sopar lleuger", ro: "Cină ușoară", yo: "Oúnjẹ alẹ́ fẹ́ẹ́rẹ́", sv: "Lätt middag", nb: "Lett middag", da: "Let aftensmad", cs: "Lehká večeře", hu: "Könnyű vacsora", fi: "Kevyt illallinen" },
    bag_ex_col_groceries: { en: "Have ingredients", he: "יש מצרכים", es: "Hay ingredientes", fr: "Ingrédients à la maison", ar: "المكوّنات متوفرة", ru: "Продукты есть", de: "Zutaten da", pt: "Tem ingredientes", ja: "材料あり", zh: "食材已备", hi: "सामान है", ko: "재료 있음", tr: "Malzeme var", id: "Bahan tersedia", it: "Ingredienti in casa", vi: "Có nguyên liệu", pl: "Składniki w domu", th: "มีวัตถุดิบ", ur: "سامان موجود ہے", bn: "উপকরণ আছে", sw: "Viungo vipo", uk: "Продукти є", el: "Υπάρχουν υλικά", nl: "Ingrediënten in huis", ca: "Tenim ingredients", ro: "Avem ingrediente", yo: "Èròjà wà", sv: "Har ingredienser", nb: "Har ingredienser", da: "Har ingredienser", cs: "Suroviny doma", hu: "Van hozzávaló", fi: "Ainekset kotona" },
    nm_food_words: { en: "food,eat,eating,meal,breakfast,lunch,dinner,supper,snack", he: "אוכל,לאכול,אכילה,ארוחה,ארוחת,נשנוש", es: "comida,comer,desayuno,almuerzo,cena,merienda", fr: "repas,manger,nourriture,déjeuner,dîner,goûter,collation", ar: "أكل,الأكل,طعام,الطعام,وجبة,فطور,الفطور,غداء,الغداء,عشاء,العشاء", ru: "еда,поесть,перекус,завтрак,обед,ужин", de: "essen,mahlzeit,frühstück,mittagessen,abendessen,snack", pt: "comida,comer,refeição,café da manhã,almoço,jantar,lanche", ja: "食事,ご飯,ごはん,朝食,昼食,夕食,朝ごはん,昼ごはん,晩ごはん,おやつ", zh: "吃饭,用餐,早餐,午餐,晚餐,早饭,午饭,晚饭,加餐", hi: "खाना,भोजन,नाश्ता", ko: "식사,밥,점심,간식,아침밥,저녁밥,아침 식사,저녁 식사", tr: "yemek,yemeği,kahvaltı,öğün,atıştırmalık", id: "makan,sarapan,camilan,makanan", it: "cibo,mangiare,pasto,colazione,pranzo,cena,spuntino", vi: "ăn,bữa ăn,bữa sáng,bữa trưa,bữa tối,đồ ăn", pl: "jedzenie,jeść,posiłek,śniadanie,obiad,kolacja,przekąska", th: "อาหาร,กินข้าว,มื้อ", ur: "کھانا,ناشتہ,ناشتا", bn: "খাবার,খাওয়া,খাওয়া,নাস্তা", sw: "chakula,kula,mlo,kifungua kinywa", uk: "їжа,їсти,поїсти,сніданок,обід,вечеря,перекус", el: "φαγητό,γεύμα,φαΐ,σνακ", nl: "eten,maaltijd,ontbijt,lunch,avondeten,tussendoortje", ca: "menjar,àpat,esmorzar,dinar,sopar,berenar", ro: "mâncare,mânca,prânz,cină,mic dejun,gustare", yo: "oúnjẹ,jẹun", sv: "mat,äta,måltid,frukost,lunch,middag,mellanmål", nb: "mat,spise,måltid,frokost,lunsj,middag,mellommåltid", da: "mad,spise,måltid,morgenmad,frokost,middag,mellemmåltid", cs: "jídlo,jíst,snídaně,oběd,večeře,svačina", hu: "étel,evés,enni,kaja,reggeli,ebéd,vacsora,uzsonna", fi: "ruoka,syödä,syöminen,ateria,aamupala,lounas,päivällinen,välipala,iltapala" },
    routine_block_food: { en: "Food", he: "אוכל", es: "Comida", fr: "Repas", ar: "الطعام", ru: "Еда", de: "Essen", pt: "Comida", ja: "食事", zh: "饮食", hi: "खाना", ko: "식사", tr: "Yemek", id: "Makan", it: "Pasti", vi: "Ăn uống", pl: "Jedzenie", th: "อาหาร", ur: "کھانا", bn: "খাবার", sw: "Chakula", uk: "Їжа", el: "Φαγητό", nl: "Eten", ca: "Menjar", ro: "Mâncare", yo: "Oúnjẹ", sv: "Mat", nb: "Mat", da: "Mad", cs: "Jídlo", hu: "Étkezés", fi: "Ruoka" },
};
const translations = {};
