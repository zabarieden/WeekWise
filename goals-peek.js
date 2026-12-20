// 🎯 goals-peek.js - "היעדים שלי במבט מהיר" (לפי בקשה מפורשת, 2026-12-02: "שעל המסך יהיה גם היעדים שלי כפתור קטן שפותח אותם כמו
// מבט מהיר כזה למי שרוצה כמובן ואפשר לבחור יעדים אם יש כמה למרות שמומלץ יעד אחד בכל פעם"):
// מאז 2026-12-12 (הבחירה שלה 13: הדגל והפוקוס = כפתור אחד) נפתח מ"כל היעדים" בתוך הפוקוס. מאז 2026-12-20 (בקשתה) גם צנצנת
// במסך הבית - למי שמדליק את המתג בהגדרות (או בתחתית "היעדים שלי").
// כל יעד הוא צנצנת שמתמלאת (2026-12-06), כמה תחנות / ימים, והצעד הבא. "בחירת יעדים" - אילו יעדים מופיעים (ברירת מחדל: כולם). נשמר בחשבון (calendar_prefs.goalsPeek)
'use strict';

function gpEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function gpPrefs() { const p = typeof calPrefs !== 'undefined' && calPrefs && calPrefs.goalsPeek; return p && typeof p === 'object' ? p : { on: false, ids: [] }; }
function gpSave(patch) { if (typeof calSavePrefs === 'function') calSavePrefs({ goalsPeek: { ...gpPrefs(), ...patch } }); }
// בלי התוכניות של "מה מפריע לי" - הן בלשונית "בשבילי" ולא בין היעדים (בקשתה 2026-12-07: "זה אמור להיות בנפרד")
function gpActiveGoals() { return (typeof visionGoalsCache !== 'undefined' ? visionGoalsCache : []).filter(g => !g.is_achieved && !(typeof visionIsPlan === 'function' && visionIsPlan(g))); }
function gpChosen() {
    const all = gpActiveGoals();
    const ids = (gpPrefs().ids || []).filter(id => all.some(g => g.id === id));
    if (ids.length) return ids.map(id => all.find(g => g.id === id));
    // נפתח מ"כל היעדים" בפוקוס (הבחירה שלה 13, 2026-12-12) - בלי בחירה מראים את כל היעדים הפעילים
    return all;
}
// 🫙 הצנצנת חוזרת למסך הבית - למי שמדליק (בקשתה 2026-12-20: "ותחזיר את האפשרות עם המתג לצנצנת עם היעדים שלי במסך הבית...
// זה היה היפה - ולא רק בפוקוס"). מתג חדש (calPrefs.goalsJarHome, כבוי כברירת מחדל) - לא goalsPeek.on הישן, שהיה דלוק בחשבונות
// חדשים ולא היה מוצג מאז 2026-12-12. הצנצנת הקטנה מתמלאת לפי ההתקדמות הממוצעת (homeFocusJarSvg), ונגיעה פותחת את המבט המהיר
function gpHomeOn() { return !!(typeof calPrefs !== 'undefined' && calPrefs && calPrefs.goalsJarHome); }
function gpRenderBtn() {
    const on = gpHomeOn();
    const btn = document.getElementById('btn-home-goals');
    if (btn) {
        btn.classList.toggle('hidden', !on);
        if (on && typeof homeFocusJarSvg === 'function') btn.innerHTML = homeFocusJarSvg('hj-jar-clip');
    }
    document.querySelectorAll('#goals-jar-home-toggle, input[data-mirror="goals-jar-home-toggle"]').forEach(cb => { cb.checked = on; });
}
async function toggleGoalsJarHome() {
    // קודם קוראים את המתג - טעינת ההגדרות מהחשבון מציירת אותו מחדש (gpRenderBtn) ואחרת הנגיעה הייתה הולכת לאיבוד
    const tg = document.getElementById('goals-jar-home-toggle');
    const on = !!(tg && tg.checked);
    if (typeof calLoadServerPrefs === 'function') { try { await calLoadServerPrefs(); } catch {} }
    if (typeof calSavePrefs === 'function') calSavePrefs({ goalsJarHome: on });
    if (on && typeof loadVisionGoals === 'function' && (typeof visionGoalsCache === 'undefined' || !visionGoalsCache.length)) { try { await loadVisionGoals(); } catch {} }
    gpRenderBtn();
}

// 🫙 הצנצנות (הבחירה שלה 2026-12-06: "היעדים שלי - 10 צנצנת"): כל יעד הוא צנצנת שמתמלאת לפי ההתקדמות - מכסה, זכוכית,
// נוזל עם גל שזז לאט, בועות וברק. הצבעים מערכת הנושא (גם בהיר וגם כהה). נגיעה בצנצנת פותחת את היעד
let gpJarSeq = 0;
// הנוזל: גל קבוע (מחזור 42.5) שזז שמאלה בלולאה; גובה 0-100% בין תחתית הצנצנת (140.5) לכתפיים (31.5)
function gpJarSvg(pct, tone) {
    const id = "gpj" + (++gpJarSeq);
    const p = Math.max(0, Math.min(100, Number(pct) || 0));
    const top = 140.5 - 109 * p / 100;
    const amp = p > 0 && p < 100 ? 5 : 2.5;
    const wave = `M-42.5 ${top.toFixed(1)}q10.6 -${amp} 21.25 0` + "t21.25 0".repeat(7) + "V152H-42.5Z";
    const bubbles = p >= 14 ? [[40, 0.62, 3], [66, 0.8, 2.2], [84, 0.45, 2.6], [54, 0.3, 1.8]].map(([x, f, r], i) => {
        const y = top + 8 + (140.5 - top - 14) * f;
        return y < 136 ? `<circle class="gp-jar-bub" cx="${x}" cy="${y.toFixed(1)}" r="${r}" style="animation-delay:${(i * 0.9).toFixed(1)}s"/>` : "";
    }).join("") : "";
    const glass = "M38 20h44v8c14 6 22 18 22 34v58a22 22 0 0 1-22 22H38a22 22 0 0 1-22-22V62c0-16 8-28 22-34z";
    return `<svg class="gp-jar-svg gp-tone-${tone}" viewBox="0 0 120 150" aria-hidden="true" focusable="false">
        <defs><clipPath id="${id}"><path d="M38.5 21.5h43v7.6c14.2 6.1 21 17.9 21 32.9v58a20.5 20.5 0 0 1-20.5 20.5H38a20.5 20.5 0 0 1-20.5-20.5V62c0-15 6.8-26.8 21-32.9z"/></clipPath></defs>
        <path class="gp-jar-glass" d="${glass}"/>
        ${p > 0 ? `<g clip-path="url(#${id})"><g class="gp-jar-rise" style="--gp-rise:${(109 * p / 100).toFixed(1)}px"><path class="gp-jar-liq" d="${wave}"/>${bubbles}</g></g>` : ""}
        <path class="gp-jar-line" d="${glass}"/>
        <rect class="gp-jar-lid" x="34" y="6" width="52" height="14" rx="4"/>
        <path class="gp-jar-shine" d="M28 44c-3 8-3 16-2 22"/>
    </svg>`;
}
// מה כתוב מתחת לצנצנת: תחנות / ימים / מספר + אחוז
function gpMeta(g, prog) {
    const steps = (g.track_type || "steps") === "steps" ? visionMilestonesCache.filter(m => m.goal_id === g.id) : [];
    const text = steps.length ? t("gv_stations_progress").replace("{done}", steps.filter(m => m.is_done).length).replace("{total}", steps.length) : prog.label;
    // הנקודה והאחוז תמיד יחד (שלא תישאר "·" לבד בסוף שורה)
    return `${text ? gpEsc(text) + " " : ""}<span class="gp-jar-pct">${text ? "· " : ""}<bdi dir="ltr">${prog.pct}%</bdi></span>`;
}
function gpNextStep(g) {
    if ((g.track_type || "steps") !== "steps") return null;
    return visionMilestonesCache.filter(m => m.goal_id === g.id).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)).find(m => !m.is_done) || null;
}
function gpGlyph(g) { return (typeof visionGoalIconHtml === "function" && visionGoalIconHtml(g)) || ""; }
function gpJarHtml(g, i) {
    const prog = typeof visionGoalProgress === "function" ? visionGoalProgress(g) : { pct: 0, label: "" };
    return `<button type="button" class="gp-jar" data-gp-open="${gpEsc(g.id)}">
        ${gpJarSvg(prog.pct, i % 2 ? "b" : "a")}
        <span class="gp-jar-name">${gpGlyph(g)}<span>${gpEsc(g.title)}</span></span>
        <span class="gp-jar-meta">${gpMeta(g, prog)}</span>
    </button>`;
}
// שם יעד עם מילה ארוכה שלא נכנסת ליד הסמל (למשל בשתי צנצנות זו ליד זו במסך צר): הסמל עולה מעל השם,
// ואם עדיין לא נכנס - אות קצת קטנה יותר, כדי שאף מילה לא תישבר באמצע
function gpFitNames(root) {
    root.querySelectorAll('.gp-jar-name').forEach(n => {
        const span = n.lastElementChild;
        if (!span) return;
        n.classList.remove('is-stack', 'is-tight');
        span.style.overflowWrap = 'normal';
        const over = () => span.scrollWidth > Math.min(span.clientWidth, n.clientWidth) + 1;
        if (over()) n.classList.add('is-stack');
        if (over()) n.classList.add('is-tight');
        span.style.overflowWrap = '';
    });
}
const GP_TARGET_SVG ='<svg class="gp-head-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".9"/></svg>';
const GP_FLAG_SVG = '<svg class="gp-next-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 21V4M5 4.5h11.5l-2.2 4 2.2 4H5"/></svg>';
async function openGoalsPeek() {
    document.querySelectorAll('.gp-ov').forEach(x => x.remove());
    if ((typeof visionGoalsCache === 'undefined' || !visionGoalsCache.length) && typeof loadVisionGoals === 'function') await loadVisionGoals();
    const ov = document.createElement('div');
    ov.className = 'gp-ov';
    let picking = false;
    const render = () => {
        const all = gpActiveGoals();
        const chosen = gpChosen();
        const body = !all.length
            ? `<p class="gp-empty">${gpEsc(t('gp_empty'))}</p><button type="button" class="gp-open" data-gp-library>${gpEsc(t('glib_title'))}</button>`
            : picking
                ? `<p class="gp-tip">${gpEsc(t('gp_one_tip'))}</p><ul class="gp-pick">${all.map(g => `<li><label><input type="checkbox" data-gp-pick="${gpEsc(g.id)}"${chosen.some(c => c.id === g.id) ? ' checked' : ''}><span class="gp-pick-gl">${gpGlyph(g)}</span><span>${gpEsc(g.title)}</span></label></li>`).join('')}</ul><button type="button" class="gp-done" data-gp-done>${gpEsc(t('close_btn'))}</button>`
                : `<div class="gp-jars${chosen.length === 1 ? ' is-one' : ''}">${chosen.map(gpJarHtml).join('')}</div>${chosen.map(g => { const n = gpNextStep(g); return n ? `<button type="button" class="gp-next-box" data-gp-open="${gpEsc(g.id)}">${GP_FLAG_SVG}${chosen.length > 1 ? `<span class="gp-next-gl">${gpGlyph(g)}</span>` : ''}<span class="gp-next-text"><b>${gpEsc(t('gp_next'))}</b> ${gpEsc(n.title)}</span></button>` : ''; }).join('')}${all.length > 1 ? `<button type="button" class="gp-pick-btn" data-gp-pickmode>${gpEsc(t('gp_pick'))}</button>` : ''}`;
        ov.innerHTML = `<div class="gp-sheet" role="dialog" aria-modal="true" aria-label="${gpEsc(t('vision_board_menu_label'))}">
            <div class="gp-head"><h3>${GP_TARGET_SVG}<span>${gpEsc(t('vision_board_menu_label'))}</span></h3><button type="button" class="gp-x" data-gp-close aria-label="${gpEsc(t('close_btn'))}"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
            ${body}
        </div>`;
        if (ov.isConnected) gpFitNames(ov);
    };
    render();
    ov.addEventListener('click', e => {
        if (e.target === ov || e.target.closest('[data-gp-close]')) { ov.remove(); return; }
        const open = e.target.closest('[data-gp-open]');
        if (open) { ov.remove(); openGoalsVisionDrawer(open.dataset.gpOpen); return; }
        if (e.target.closest('[data-gp-library]')) { ov.remove(); openGoalsVisionDrawer(); setTimeout(() => { if (typeof openGoalsLibrary === 'function') openGoalsLibrary(); }, 400); return; }
        if (e.target.closest('[data-gp-pickmode]')) { picking = true; render(); return; }
        if (e.target.closest('[data-gp-done]')) { picking = false; render(); }
    });
    ov.addEventListener('change', e => {
        if (!e.target.matches('[data-gp-pick]')) return;
        const ids = [...ov.querySelectorAll('[data-gp-pick]:checked')].map(i => i.dataset.gpPick);
        gpSave({ ids });
    });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    gpFitNames(ov);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (ov.isConnected) gpFitNames(ov); });
}
document.addEventListener('DOMContentLoaded', () => { try { gpRenderBtn(); } catch {} });
// אחרי שההגדרות מהחשבון נטענות (מכשיר חדש) - הכפתור מתעדכן
if (typeof calLoadServerPrefs === 'function') {
    const gpOrigLoad = calLoadServerPrefs;
    calLoadServerPrefs = async function () { const r = await gpOrigLoad.apply(this, arguments); try { gpRenderBtn(); } catch {} return r; };
}
// אחרי כל טעינה של היעדים (התקדמות, תחנה שסומנה) - הנוזל בצנצנת שבמסך הבית מתעדכן
if (typeof loadVisionGoals === 'function') {
    const gpOrigGoals = loadVisionGoals;
    loadVisionGoals = async function () { const r = await gpOrigGoals.apply(this, arguments); try { if (gpHomeOn()) gpRenderBtn(); } catch {} return r; };
}
