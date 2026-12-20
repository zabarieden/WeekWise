// ===== 🎬 סרטון הדרכה (בקשתה 2026-12-17: "סרטון מגניב להגדרות הפיצרים באמת הכי הכי הכי חשובים שיסביר הכל גם לאנשים
// שקשה להם וגם לעשות כתוביות קטנות לכל השפות"). כדקה וחצי: הרובוט מסביר באנגלית את שורת הכתיבה וההקלטה (גם במחברות),
// "היום שלי", העוזר, התפריט, סימן השאלה של העזרה, ההגדרות ו-33 השפות - והכתוביות בשפת האפליקציה (video/subs/<lang>.vtt, כל 33 השפות).
// הסרטון נטען רק כשפותחים אותו (preload="none"), ונעצר כשהחלון נסגר בכל דרך שהיא
const VIDEO_GUIDE_V = 6;
const VIDEO_GUIDE_LANGS = ['en', 'he', 'es', 'fr', 'ar', 'ru', 'de', 'pt', 'ja', 'zh', 'hi', 'ko', 'tr', 'id', 'it', 'vi', 'pl', 'th', 'ur', 'bn', 'sw', 'uk', 'el', 'nl', 'ca', 'ro', 'yo', 'sv', 'nb', 'da', 'cs', 'hu', 'fi'];

function videoGuideLang() {
    const l = typeof currentLang === 'string' ? currentLang : 'en';
    return VIDEO_GUIDE_LANGS.includes(l) ? l : 'en';
}

// הכתוביות של השפה הנוכחית בלבד, דלוקות מההתחלה
function videoGuideShowSubs(v, lang) {
    if (videoCaptionsBind(v, document.getElementById('video-guide-caps'), lang)) return;
    for (const tr of v.textTracks) tr.mode = tr.language === lang ? 'showing' : 'disabled';
}

// 💬 הכתוביות מתחת לסרטון ולא עליו (בקשתה 2026-12-20: "מתחת לסרטון, בקופסה מעוגלת יפה, רקע יפה במקום השחור") - לכל
// הסרטונים באפליקציה (ההדרכה ו-Nourish+). ה-track נשאר 'hidden' (הכתוביות נטענות ו-cuechange עובד) והטקסט נכתב לקופסה;
// במסך מלא אין קופסה - אז הנגן מציג את הכתוביות שלו
function videoCaptionsBind(v, box, lang) {
    if (!v || !box) return false;
    box.setAttribute('dir', ['he', 'ar', 'ur'].includes(lang) ? 'rtl' : 'ltr');
    box.setAttribute('lang', lang);
    const full = () => document.fullscreenElement === v || document.webkitFullscreenElement === v || !!v.webkitDisplayingFullscreen;
    const render = () => {
        let txt = '';
        for (const tr of v.textTracks) { if (tr.language !== lang || !tr.activeCues) continue; const c = tr.activeCues[0]; if (c) txt = String(c.text || ''); }
        txt = txt.replace(/\s*\n\s*/g, ' ').trim();
        let span = box.querySelector('.vid-caps-t');
        if (!span) { span = document.createElement('span'); span.className = 'vid-caps-t'; box.appendChild(span); }
        if (txt) span.textContent = txt;   // the last line stays while it fades out
        box.classList.toggle('is-empty', !txt);
    };
    const mode = () => {
        const f = full();
        for (const tr of v.textTracks) {
            tr.mode = tr.language === lang ? (f ? 'showing' : 'hidden') : 'disabled';
            if (tr.language === lang) tr.oncuechange = render;
        }
        render();
    };
    v.__capsMode = mode;
    if (!v.__capsBound) {
        v.__capsBound = true;
        const again = () => { if (v.__capsMode) v.__capsMode(); };
        ['loadedmetadata', 'play', 'seeked', 'webkitbeginfullscreen', 'webkitendfullscreen'].forEach(ev => v.addEventListener(ev, again));
        document.addEventListener('fullscreenchange', () => { if (v.isConnected) again(); });
        document.addEventListener('webkitfullscreenchange', () => { if (v.isConnected) again(); });
        if (v.textTracks && v.textTracks.addEventListener) v.textTracks.addEventListener('addtrack', again);
        v.addEventListener('ended', () => box.classList.add('is-empty'));
    }
    mode();
    return true;
}

function openVideoGuide() {
    const v = document.getElementById('video-guide-player');
    if (!v) return;
    const lang = videoGuideLang();
    if (v.dataset.lang !== lang) {
        v.querySelectorAll('track').forEach(tr => tr.remove());
        const tr = document.createElement('track');
        tr.kind = 'subtitles';
        tr.srclang = lang;
        tr.label = lang.toUpperCase();
        tr.src = `video/subs/${lang}.vtt?v=${VIDEO_GUIDE_V}`;
        tr.default = true;
        v.appendChild(tr);
        v.dataset.lang = lang;
    }
    if (!v.getAttribute('src')) {
        v.poster = `video/guide-poster.jpg?v=${VIDEO_GUIDE_V}`;
        v.src = `video/guide.mp4?v=${VIDEO_GUIDE_V}`;
    }
    openModal('modal-video-guide');
    videoGuideShowSubs(v, lang);
    v.addEventListener('loadedmetadata', () => videoGuideShowSubs(v, lang), { once: true });
    try { v.currentTime = 0; } catch (e) { /* not loaded yet */ }
    const p = v.play();
    if (p && p.catch) p.catch(() => { /* the user can press play */ });
}

function closeVideoGuide() {
    const v = document.getElementById('video-guide-player');
    if (v && !v.paused) v.pause();
    closeModal('modal-video-guide');
}

// נסגר בגרירה למטה / בנגיעה מחוץ לחלון - גם אז הסרטון נעצר
(function () {
    const m = document.getElementById('modal-video-guide');
    if (!m || typeof MutationObserver === 'undefined') return;
    new MutationObserver(() => {
        if (m.classList.contains('open')) return;
        const v = document.getElementById('video-guide-player');
        if (v && !v.paused) v.pause();
    }).observe(m, { attributes: true, attributeFilter: ['class'] });
})();
