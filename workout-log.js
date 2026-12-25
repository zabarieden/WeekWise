// 🏋️ workout-log.js - "יומן המתאמנים" (הבחירה שלה 2026-11-26: 1-9, 11, 12, 14-17; ההחלטה על מסד הנתונים - אישרה).
// אימון עם תרגילים: לכל תרגיל סטים (משקל × חזרות / שניות), "בפעם הקודמת", סוג סט, שיא חדש, טיימר מנוחה, סופרסט,
// מחשבון צלחות (עם משקל המוט), כתיבה מהירה ("סקוואט 3×10 40"), "כמו בפעם הקודמת", תבניות לפי שם (מחפשים, מתחילים
// עותק, משנים, ובסוף "לעדכן גם את התבנית?"), גרף לכל תרגיל וסיכום בסוף. נשמר ב-sport_sessions.sets (jsonb), התבניות
// ב-workout_templates. מסך מלא, המסך לא נכבה באמצע. נטען אחרי workouts.js.
'use strict';

const WL_EX = [
    ['squat', 'legs'], ['lunge', 'legs', 'bw'], ['bulgarian_split_squat', 'legs'], ['deadlift', 'legs'], ['romanian_deadlift', 'legs'],
    ['leg_press', 'legs'], ['leg_extension', 'legs'], ['leg_curl', 'legs'], ['hip_thrust', 'legs'], ['bridge', 'legs', 'bw'],
    ['calf_raise', 'legs'], ['step_up', 'legs'],
    ['pullup', 'back', 'bw'], ['lat_pulldown', 'back'], ['seated_row', 'back'], ['barbell_row', 'back'], ['dumbbell_row', 'back'],
    ['back_extension', 'back', 'bw'], ['face_pull', 'back'],
    ['bench_press', 'chest'], ['incline_press', 'chest'], ['dumbbell_press', 'chest'], ['pushup', 'chest', 'bw'], ['chest_fly', 'chest'], ['dips', 'chest', 'bw'],
    ['overhead_press', 'shoulders'], ['lateral_raise', 'shoulders'], ['front_raise', 'shoulders'], ['rear_delt_fly', 'shoulders'], ['shrug', 'shoulders'],
    ['biceps_curl', 'arms'], ['hammer_curl', 'arms'], ['triceps_pushdown', 'arms'], ['triceps_extension', 'arms'], ['skull_crusher', 'arms'], ['close_grip_bench', 'arms'],
    ['plank', 'core', 'bw', 'timed'], ['side_plank', 'core', 'bw', 'timed'], ['crunch', 'core', 'bw'], ['leg_raise', 'core', 'bw'], ['russian_twist', 'core', 'bw'],
    ['mountain_climber', 'core', 'bw'], ['dead_bug', 'core', 'bw'], ['ab_wheel', 'core', 'bw'],
    ['burpee', 'full', 'bw'], ['kettlebell_swing', 'full'], ['jumping_jack', 'full', 'bw'], ['jump_rope', 'full', 'bw', 'timed'], ['box_jump', 'full', 'bw'],
    ['thruster', 'full'], ['battle_ropes', 'full', 'bw', 'timed'], ['rowing_machine', 'full', 'bw', 'timed'],
].map(([k, g, ...f]) => ({ k, g, bw: f.includes('bw'), timed: f.includes('timed') }));
const WL_GROUPS = ['legs', 'back', 'chest', 'shoulders', 'arms', 'core', 'full'];
const WL_TYPES = ['n', 'w', 'f', 'd']; // רגיל / חימום / עד כשל / דרופ
const WL_LB = 0.45359237;
// אייקון סגול קטן לכל קבוצת שרירים (מצויר, לא אימוג'י)
const WL_GROUP_ICON = {
    legs: '<path d="M9 3v7l-2 11M15 3v7l2 11M9 10h6" />',
    back: '<path d="M12 3v18M7 6c2 2 3 3 5 3s3-1 5-3M7 13c2 1.5 3 2 5 2s3-.5 5-2" />',
    chest: '<path d="M4 8c3-3 5-3 8 0 3-3 5-3 8 0M5 9c1 4 3 6 7 6s6-2 7-6" />',
    shoulders: '<path d="M4 15c0-5 3-8 8-8s8 3 8 8M8 7V4M16 7V4" />',
    arms: '<path d="M5 18c2-6 4-9 7-9 2 0 3 1 3 3 0 2-2 3-4 3M15 12c2-1 4 0 4 3" />',
    core: '<rect x="7" y="4" width="10" height="16" rx="3"/><path d="M7 9h10M7 14h10M12 4v16" />',
    full: '<circle cx="12" cy="5" r="2.2"/><path d="M12 8v6m0 0-3.5 6M12 14l3.5 6M6 10.5h12" />',
};
function wlIcon(g) { return `<svg class="wl-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${WL_GROUP_ICON[g] || WL_GROUP_ICON.full}</svg>`; }
function wlEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function wlExInfo(key) { return WL_EX.find(e => e.k === key) || null; }
// תרגיל משלי לפי זמן (למשל "ישיבה על הקיר 3×45″" מדף אימון שצולם, 2026-12-13) - timed: true, ונרשם בשניות כמו פלאנק
function wlInfoOf(ex) { return wlExInfo(ex && ex.key) || (ex && ex.timed ? { k: null, g: 'full', bw: true, timed: true } : null); }
function wlTimedSave(ex) { return ex && ex.timed && !ex.key ? { timed: true } : {}; }
function wlExName(ex) { return ex.key ? t('workout_ex_' + ex.key) : (ex.name || ''); }
function wlNorm(s) { return String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); }
// אותו תרגיל בהיסטוריה: לפי המפתח, ובלי מפתח - לפי השם
function wlSameEx(a, b) { return a.key ? a.key === b.key : (!b.key && wlNorm(a.name) === wlNorm(b.name)); }
// 🚶 חימום לפני / שחרור אחרי (לפי בקשה מפורשת, 2026-12-05: "חימום/הליכה לפני... מדרגות וכמה זמן, וגם אחרי, לבחירה"). באימון הפתוח -
// wl.warm = { pre: { act, name, min }, post: {…} }; בשמירה נכנסים לאותה רשימה של התרגילים (sport_sessions.sets) עם wu: 'pre' / 'post',
// ובכל מקום שקורא תרגילים הם מסוננים החוצה (wlExOnly)
const WL_WARM_ACTS = ['walk', 'stairs', 'treadmill', 'bike', 'elliptical', 'rowing', 'rope', 'stretch'];
const WL_WARM_MINS = [5, 10, 15, 20];
function wlIsWarm(e) { return !!(e && (e.wu === 'pre' || e.wu === 'post')); }
function wlExOnly(list) { return (list || []).filter(e => e && !wlIsWarm(e)); }
function wlWarmOf(list) {
    const o = {};
    (list || []).forEach(e => { if (wlIsWarm(e)) o[e.wu] = { act: e.act || 'other', name: e.name || '', min: Math.max(0, Number(e.min) || 0), done: !(e.sets && e.sets[0] && e.sets[0].done === false) }; });
    return o;
}
// לאימון חדש (מתבנית / מאימון קודם): אותו חימום ושחרור, עוד בלי ✓
function wlWarmFresh(list) { const o = wlWarmOf(list); Object.values(o).forEach(w => { w.done = false; }); return o; }
function wlWarmText(w) {
    if (!w) return '';
    const act = w.act === 'other' ? (w.name || t('nm_other')) : t('wl_act_' + w.act);
    return w.min ? `${act} · ${w.min} ${t('sport_minutes_unit')}` : act;
}
function wlWarmRows(warm) {
    return ['pre', 'post'].filter(k => warm && warm[k]).map(k => ({ wu: k, act: warm[k].act, name: warm[k].act === 'other' ? String(warm[k].name || '').slice(0, 40) : null, min: warm[k].min || null, sets: [{ t: 'n', w: null, r: null, s: (warm[k].min || 0) * 60, done: !!warm[k].done }] }));
}

// ---------- העדפות (במכשיר): ק״ג / lb ומנוחה אחרי סט ----------
function wlPrefKey(k) { return `weekwise_wl_${k}_${typeof currentUserId !== 'undefined' ? currentUserId : ''}`; }
function wlUnit() { try { return localStorage.getItem(wlPrefKey('unit')) === 'lb' ? 'lb' : 'kg'; } catch { return 'kg'; } }
function wlRestDefault() { try { return Number(localStorage.getItem(wlPrefKey('rest'))) || 90; } catch { return 90; } }
function wlToShow(kg) { if (kg == null || kg === '') return ''; const v = wlUnit() === 'lb' ? kg / WL_LB : kg; return String(Math.round(v * 4) / 4).replace(/\.0+$/, ''); }
function wlToKg(v) { const n = parseFloat(String(v).replace(',', '.')); if (!Number.isFinite(n) || n < 0) return null; return wlUnit() === 'lb' ? Math.round(n * WL_LB * 100) / 100 : n; }
// יחידת המשקל בשפה של האפליקציה (ק״ג / kg / lb) - מ-Intl, בלי מחרוזת לכל שפה
function wlUnitLabel(u) {
    const unit = (u || wlUnit()) === 'lb' ? 'pound' : 'kilogram';
    try { const p = new Intl.NumberFormat(currentLang, { style: 'unit', unit, unitDisplay: 'short' }).formatToParts(1).find(x => x.type === 'unit'); if (p && p.value.trim()) return p.value.trim(); } catch {}
    return unit === 'pound' ? 'lb' : 'kg';
}
// התג הקצר של סוג הסט (חימום / עד כשל / דרופ) = האות הראשונה של השם המלא
function wlFmtNum(n) { try { return Number(n).toLocaleString(currentLang, { maximumFractionDigits: 1 }); } catch { return String(n); } }

// ---------- המצב: האימון הפתוח (נשמר במכשיר כטיוטה - סגירה לא מאבדת כלום) ----------
let wl = null;          // { name, kind, templateId, startedAt, exercises: [{ key, name, ss, rest, sets: [{ t, w, r, s, done, pr }] }] }
let wlHist = null;      // [{ id, session_date, created_at, sets }] - האימונים הקודמים עם תרגילים
let wlTpls = null;      // התבניות
let wlRestT = null;     // { end, total, timer }
let wlWake = null;
function wlDraftKey() { return wlPrefKey('draft'); }
function wlSaveDraft() { try { if (wl && wl.tpl) return; if (wl) localStorage.setItem(wlDraftKey(), JSON.stringify(wl)); else localStorage.removeItem(wlDraftKey()); } catch {} }
function wlLoadDraft() { try { const d = JSON.parse(localStorage.getItem(wlDraftKey()) || 'null'); return d && Array.isArray(d.exercises) ? d : null; } catch { return null; } }

async function wlLoadHist(force) {
    if (wlHist && !force) return wlHist;
    if (!supabaseClient || !currentUserId) return [];
    const { data } = await supabaseClient.from('sport_sessions').select('id, session_date, created_at, sets, custom_type_name, duration_minutes, source_workout_id')
        .eq('user_id', currentUserId).not('sets', 'is', null).order('session_date', { ascending: false }).order('created_at', { ascending: false }).limit(200);
    wlHist = (data || []).filter(r => Array.isArray(r.sets) && r.sets.length);
    return wlHist;
}
async function wlLoadTpls(force) {
    if (wlTpls && !force) return wlTpls;
    if (!supabaseClient || !currentUserId) return [];
    const { data } = await supabaseClient.from('workout_templates').select('*').eq('user_id', currentUserId).order('last_used_at', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false });
    wlTpls = data || [];
    return wlTpls;
}
// "בפעם הקודמת": הסטים של התרגיל הזה באימון האחרון שבו הוא נעשה (מה שנשמר כ"לא עשיתי" - לא נחשב)
function wlPrevSets(ex) {
    for (const s of wlHist || []) {
        const hit = wlExOnly(s.sets).find(e => wlSameEx(ex, e) && wlExDone(e));
        if (hit) return (hit.sets || []).map(st => (st.done ? st : null));
    }
    return [];
}
// השיא עד היום (לפני האימון הזה): הכי כבד, ובתרגיל בלי משקל - הכי הרבה חזרות / שניות
function wlBest(ex) {
    let w = 0, r = 0;
    (wlHist || []).forEach(s => wlExOnly(s.sets).filter(e => wlSameEx(ex, e)).forEach(e => (e.sets || []).forEach(st => {
        if (st.t === 'w' || !st.done) return;
        if ((st.w || 0) > w) w = st.w || 0;
        const rr = st.s || st.r || 0;
        if (!st.w && rr > r) r = rr;
    })));
    return { w, r };
}
function wlExDone(e) { return (e.sets || []).some(st => st.done); }
function wlSetLabel(st, info) {
    if (!st) return '';
    if (info && info.timed) return `${st.s || 0}″`;
    return st.w ? `${wlToShow(st.w)}×${st.r || 0}` : `${st.r || 0}`;
}

// ---------- הכרטיס במסך הספורט ----------
function wlRenderCard() {
    const box = document.getElementById('workout-log-card-body');
    if (!box) return;
    const draft = wl || wlLoadDraft();
    wlScanGateLoad();
    wlResumeRest();
    box.innerHTML = `
        ${draft ? `<button type="button" class="btn-primary wl-big-btn" data-wl-card="resume">${wlEsc(t('wl_resume'))} · ${wlEsc(draft.name || t('wl_default_name'))}</button>` : `<button type="button" class="btn-primary wl-big-btn" data-wl-card="start">${wlEsc(t('wl_start'))}</button>`}
        ${WL_SCAN_ON ? `<button type="button" class="wl-scan-btn" data-wl-card="scan">${WL_CAM_SVG}<span>${wlEsc(t('wl_scan_btn'))}</span>${typeof SPARK_ICON !== 'undefined' ? SPARK_ICON : ''}</button>` : ''}
        <div class="wl-card-row">
            <button type="button" class="wk-more-btn" data-wl-card="last">${wlEsc(t('wl_start_last'))}</button>
            <button type="button" class="wk-more-btn" data-wl-card="tpl">${wlEsc(t('wl_tpl_title'))}</button>
            <button type="button" class="wk-more-btn" data-wl-card="hist">${wlEsc(t('wl_hist_btn'))}</button>
        </div>`;
    box.onclick = e => {
        const b = e.target.closest('[data-wl-card]');
        if (!b) return;
        const a = b.dataset.wlCard;
        if (a === 'resume') { wl = wl || wlLoadDraft(); wlOpen(); }
        else if (a === 'start') wlStart(null);
        else if (a === 'scan') wlScanPick();
        else if (a === 'last') wlStartLast();
        else if (a === 'tpl') wlOpenTemplates();
        else if (a === 'hist') wlOpenHistory();
    };
}

// ---------- 📷 דף אימון מוכן → אימון (בקשתה 2026-12-13: "למי שיש מוכן שפשוט יצלם את הדף או יסרוק והכל כבר יהיה בנוי
// בלי לכתוב הכל בעל פה") ----------
// מצלמים / בוחרים תמונות או PDF (עד 4 עמודים של אותה תוכנית), ה-AI (scan-workout-photo) קורא כל אימון בדף עם התרגילים,
// הסטים, החזרות / השניות, המשקל והמנוחה. לפני שמשהו נשמר רואים מה נקרא: משנים שם או מספרים, מורידים תרגיל ב-✕, ואז
// "להתחיל אימון" או "לשמור כתבנית" (כמה אימונים בדף - כל אחד לחוד, או "לשמור את כולם"). פעולת AI אחת לסריקה.
// בחינם: סריקה אחת לכל החיים, ומהשנייה פרימיום (בקשתה 2026-12-14: "ניסיון אחד זה מספיק"). הקבצים עצמם לא נשמרים
let WL_SCAN_ON = true;   // דולק אחרי שהפונקציה scan-workout-photo בשרת
const WL_SCAN_MAX = 4;
const WL_SCAN_PDF_MAX = 10 * 1024 * 1024;
const WL_CAM_SVG = '<svg class="wl-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l1.6-2.4h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/></svg>';
let wlScanSeq = 0;
const WL_SCAN_FREE = 1;
// בלי פרימיום ואחרי הסריקה החינמית: אפשר להמשיך רק עם חבילת פעולות AI שנקנתה. נבדק מראש פעם אחת, כדי שהנגיעה בכפתור
// תפתח מיד את הבחירה (או את ההסבר) בלי לחכות לרשת
let wlScanPacks = null;   // null = לא ידוע, אחרת כמה פעולות נשארו בחבילות
function wlScanFreeUsed() { return typeof isPremiumUser !== 'undefined' && !isPremiumUser && typeof cachedWorkoutScanLifetimeUsed !== 'undefined' && cachedWorkoutScanLifetimeUsed >= WL_SCAN_FREE; }
function wlScanGateLoad(force) {
    if (!wlScanFreeUsed() || (wlScanPacks != null && !force) || typeof aiqLoad !== 'function') return;
    wlScanPacks = 0;
    aiqLoad().then(st => { wlScanPacks = st ? st.packs.reduce((n, p) => n + p.left, 0) : 0; }).catch(() => {});
}
// onAdd: נפתח מתוך "אימון חדש" - אימון מהדף נכנס לתוכו (ר' wkFillPaint ב-workouts.js)
function wlScanPick(onAdd) {
    if (wlScanFreeUsed() && !(wlScanPacks > 0)) { wlScanLimitFree(); return; }
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*,application/pdf';
    inp.multiple = true;
    inp.style.display = 'none';
    inp.addEventListener('change', () => { const files = [...(inp.files || [])]; inp.remove(); if (files.length) wlScanRun(files, onAdd); });
    document.body.appendChild(inp);
    inp.click();
}
// "3×10 40" - אותו פורמט של הכתיבה המהירה (wlParseLine), כך שאפשר לשנות כאן ולקרוא בחזרה
function wlScanNums(ex) {
    const info = wlInfoOf(ex);
    const work = ex.sets.filter(s => s.t !== 'w');
    const n = work.length || 1, f = work[0] || {};
    if (info && info.timed) return `${n}×${f.s || 0}″`;
    const base = f.r ? `${n}×${f.r}` : `${n}×`;
    return f.w ? `${base} ${wlToShow(f.w)}` : base;
}
function wlScanSetNums(ex, text) {
    const timed = !!(wlInfoOf(ex) || {}).timed;
    const m = String(text || '').replace(/″|"|''/g, '').match(/(\d+)\s*[x×*]\s*(\d+)?(?:\s+(\d+(?:[.,]\d+)?))?/i);
    if (!m) return false;
    const sets = Math.max(1, Math.min(20, +m[1]));
    const reps = m[2] ? +m[2] : null;
    const w = m[3] && !timed ? wlToKg(m[3]) : null;
    ex.sets = Array.from({ length: sets }, () => ({ t: 'n', w, r: timed ? null : reps, s: timed ? reps : null, done: false }));
    return true;
}
// התשובה של השרת → תרגילים של היומן (מפתח מהספרייה רק כשהוא באמת קיים; משקל ב-lb → ק״ג; סופרסט → אותו ss)
function wlScanToWorkout(w, seq) {
    const ss = {};
    const exercises = (w.exercises || []).map(e => {
        const info = e.key ? wlExInfo(e.key) : null;
        const timed = info ? info.timed : (e.seconds > 0 && !(e.reps > 0));
        const ex = { key: info ? e.key : null, name: info ? '' : String(e.name || '').slice(0, 60), ss: null, rest: e.rest_seconds || null };
        if (!info && timed) ex.timed = true;
        if (e.superset) ex.ss = ss[e.superset] = ss[e.superset] || `s${seq}${e.superset}`;
        const unitLb = e.weight_unit ? e.weight_unit === 'lb' : wlUnit() === 'lb';
        const kg = timed || e.weight == null ? null : (unitLb ? Math.round(e.weight * WL_LB * 100) / 100 : e.weight);
        const per = timed ? (e.seconds || null) : (e.reps || null);
        ex.sets = Array.from({ length: Math.max(1, Math.min(20, e.sets || 3)) }, () => ({ t: 'n', w: kg, r: timed ? null : per, s: timed ? per : null, done: false }));
        return ex;
    }).filter(ex => ex.key || ex.name);
    // ss שנשאר לתרגיל אחד בלבד - לא סופרסט
    exercises.forEach(ex => { if (ex.ss && exercises.filter(x => x.ss === ex.ss).length < 2) ex.ss = null; });
    const warm = {};
    ['warmup', 'cooldown'].forEach((k, i) => {
        const v = w[k];
        if (v && v.activity) warm[i ? 'post' : 'pre'] = { act: WL_WARM_ACTS.includes(v.activity) ? v.activity : 'other', name: v.activity === 'other' ? (v.name || '') : '', min: v.minutes || 0 };
    });
    return { name: String(w.name || '').slice(0, 60), exercises, warm };
}
function wlScanLimitFree() {
    if (typeof cachedWorkoutScanLifetimeUsed !== 'undefined') cachedWorkoutScanLifetimeUsed = Math.max(cachedWorkoutScanLifetimeUsed, WL_SCAN_FREE);
    showAppToast(t('wl_scan_free_used'));
    if (typeof openPremiumUpgradeModal === 'function') openPremiumUpgradeModal();
}
async function wlScanRun(fileList, onAdd) {
    if (typeof supabaseClient === 'undefined' || !supabaseClient || !currentUserId) { showAppToast(t('error_not_connected'), 'error'); return; }
    let files = fileList.filter(f => f && (/^image\//.test(f.type || '') || f.type === 'application/pdf'));
    if (!files.length) { showAppToast(t('wl_scan_bad_file'), 'error'); return; }
    if (files.length > WL_SCAN_MAX) { showAppToast(t('wl_scan_max').replace('{n}', WL_SCAN_MAX)); files = files.slice(0, WL_SCAN_MAX); }
    if (files.some(f => f.type === 'application/pdf' && f.size > WL_SCAN_PDF_MAX)) { showAppToast(t('wl_scan_too_big'), 'error'); return; }
    const seq = ++wlScanSeq;
    const wait = wlPop(`<div class="wl-scan-wait" role="status" aria-live="polite"><span class="wl-scan-glow" aria-hidden="true">${WL_CAM_SVG}</span><p>${wlEsc(t('wl_scan_reading'))}</p></div>
        <button type="button" class="btn-clear-specific" data-pop-close>${wlEsc(t('cancel_btn'))}</button>`, 'is-scan-wait');
    // ביטול = התשובה לא תיפתח
    wait.addEventListener('click', e => { if (e.target === wait || e.target.closest('[data-pop-close]')) wlScanSeq++; });
    let res = null, out = {};
    try {
        const payload = [];
        for (const f of files) payload.push(f.type === 'application/pdf' ? await fileToBase64(f) : await downscaleImageToBase64(f, 1600, 0.85));
        const { data: sessionData } = await supabaseClient.auth.getSession();
        const token = sessionData && sessionData.session ? sessionData.session.access_token : null;
        if (!token) throw new Error('no session');
        const send = () => fetch(`${SUPABASE_URL}/functions/v1/scan-workout-photo`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ files: payload.map(p => ({ base64: p.base64, mediaType: p.mediaType })), language: currentLang }),
        });
        res = await send().catch(() => null);
        // תקלה רגעית ברשת או אצל ה-AI - עוד ניסיון אחד
        if (seq === wlScanSeq && (!res || res.status >= 500)) res = await send().catch(() => null);
        out = res ? await res.json().catch(() => ({})) : {};
    } catch (e) {
        out = { error: 'failed' };
    }
    if (seq !== wlScanSeq) return;
    wait.remove();
    if (res && (res.status === 402 || out.error === 'limit_reached')) {
        if (out.scope === 'free_lifetime') wlScanLimitFree();
        else if (typeof openAiTopupSheet === 'function') openAiTopupSheet();   // 🤖 נגמרו פעולות ה-AI (ai-topup.js)
        else showAppToast(t('ai_monthly_limit_reached'), 'error');
        return;
    }
    if (out.error === 'too_big' || (res && res.status === 413)) { showAppToast(t('wl_scan_too_big'), 'error'); return; }
    if (out.error === 'no_workout') { showAppToast(t('wl_scan_none'), 'error'); return; }
    if (!res || !res.ok || !out.ok) { showAppToast(t('wl_scan_failed'), 'error'); return; }
    if (typeof loadAiUsage === 'function') loadAiUsage().then(() => wlScanGateLoad(true)).catch(() => {});
    const workouts = (Array.isArray(out.workouts) ? out.workouts : []).map((w, i) => wlScanToWorkout(w, `${seq}${i}`)).filter(w => w.exercises.length);
    if (!workouts.length) { showAppToast(t('wl_scan_none'), 'error'); return; }
    await wlLoadHist();
    workouts.forEach(w => w.exercises.forEach(wlFillMachine));
    wlScanReview(workouts, onAdd);
}
// מה נקרא מהדף: לכל אימון - השם (אפשר לשנות), התרגילים (שם ו"3×10 40" - אפשר לשנות, ✕ מוריד), ולמטה להתחיל / לשמור
// onAdd: "להוסיף לאימון הזה" במקום "להתחיל אימון". בלי זה - גם "להוסיף לטבלת האימונים"
function wlScanReview(workouts, onAdd) {
    const unit = wlUnitLabel();
    const ta = (cls, val, aria, ph) => `<textarea class="${cls}" rows="1" maxlength="60" aria-label="${wlEsc(aria)}"${ph ? ` placeholder="${wlEsc(ph)}"` : ''}>${wlEsc(val)}</textarea>`;
    const exRow = (ex, wi, i) => `<div class="wl-scan-ex" data-w="${wi}" data-i="${i}">
            <span class="wl-ex-ic">${wlIcon((wlInfoOf(ex) || {}).g || 'full')}</span>
            ${ta('wl-scan-name', wlExName(ex), t('wl_scan_ex_aria').replace('{n}', i + 1))}
            <span class="wl-scan-numwrap"><input type="text" class="wl-scan-nums" dir="ltr" inputmode="text" value="${wlEsc(wlScanNums(ex))}" aria-label="${wlEsc(t('wl_scan_nums_aria').replace('{unit}', unit))}">${(wlInfoOf(ex) || {}).timed ? '' : `<span class="wl-scan-unit" aria-hidden="true">${wlEsc(unit)}</span>`}</span>
            <button type="button" class="wl-scan-x" data-scan="x" aria-label="${wlEsc(t('wl_menu_remove'))}: ${wlEsc(wlExName(ex))}">✕</button>
        </div>`;
    const warmLine = w => ['pre', 'post'].filter(k => w.warm[k]).map(k => `<p class="wl-scan-warm"><span>${wlEsc(t(k === 'pre' ? 'wl_warm_pre' : 'wl_warm_post'))}</span> ${wlEsc(wlWarmText(w.warm[k]))}</p>`).join('');
    const block = (w, wi) => `<section class="wl-scan-w" data-w="${wi}">
            ${ta('wl-scan-wname', w.name, t('wl_name_ph'), workouts.length > 1 ? `${t('wl_default_name')} ${wi + 1}` : t('wl_default_name'))}
            ${warmLine(w)}
            <div class="wl-scan-list">${w.exercises.map((ex, i) => exRow(ex, wi, i)).join('')}</div>
            <div class="wl-scan-acts">
                ${onAdd ? `<button type="button" class="btn-primary" data-scan="into" data-w="${wi}">${wlEsc(t('wl_scan_into'))}</button>` : `<button type="button" class="btn-primary" data-scan="start" data-w="${wi}">${wlEsc(t('wl_start'))}</button>`}
                <button type="button" class="btn-secondary" data-scan="tpl" data-w="${wi}">${wlEsc(t('wl_scan_save_tpl'))}</button>
                ${onAdd ? '' : `<button type="button" class="btn-secondary" data-scan="plan" data-w="${wi}">${wlEsc(t('wl_tpl_to_plan'))}</button>`}
            </div>
        </section>`;
    const pop = wlPop(`<h3>${wlEsc(t('wl_scan_title'))}</h3>
        <div class="wl-scan-body">${workouts.map(block).join('')}</div>
        ${workouts.length > 1 ? `<button type="button" class="btn-secondary wl-scan-all" data-scan="all">${wlEsc(t('wl_scan_save_all').replace('{n}', workouts.length))}</button>` : ''}
        <button type="button" class="btn-clear-specific" data-pop-close>${wlEsc(t('close_btn'))}</button>`, 'is-picker is-scan');
    const grow = el => { el.style.height = 'auto'; el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`; };
    const growAll = () => pop.querySelectorAll('textarea').forEach(grow);
    requestAnimationFrame(growAll);
    const nameOf = (w, wi) => (w.name || '').trim() || (workouts.length > 1 ? `${t('wl_default_name')} ${wi + 1}` : t('wl_default_name'));
    pop.addEventListener('input', e => {
        const el = e.target;
        if (el.tagName === 'TEXTAREA') grow(el);
        const sec = el.closest('.wl-scan-w');
        if (!sec) return;
        const w = workouts[+sec.dataset.w];
        if (el.classList.contains('wl-scan-wname')) { w.name = el.value.replace(/\s*\n\s*/g, ' ').trim().slice(0, 60); return; }
        const row = el.closest('.wl-scan-ex');
        if (!row) return;
        const ex = w.exercises[+row.dataset.i];
        if (el.classList.contains('wl-scan-name')) {
            const v = el.value.replace(/\s*\n\s*/g, ' ').trim();
            // שם שונה משם הספרייה = תרגיל משלי בשם הזה
            if (v && v !== wlExName(ex)) { const info = wlInfoOf(ex); ex.name = v.slice(0, 60); if (ex.key) { if (info && info.timed) ex.timed = true; ex.key = null; } }
        }
    });
    pop.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'TEXTAREA') { e.preventDefault(); e.target.blur(); } });
    // המספרים נקראים כשיוצאים מהשדה; משהו שלא מובן - חוזר למה שהיה
    pop.addEventListener('focusout', e => {
        const el = e.target;
        if (!el.classList || !el.classList.contains('wl-scan-nums')) return;
        const row = el.closest('.wl-scan-ex');
        const ex = workouts[+row.dataset.w].exercises[+row.dataset.i];
        wlScanSetNums(ex, el.value);
        el.value = wlScanNums(ex);
    });
    const toTemplate = w => {
        const exercises = w.exercises.map(ex => ({ key: ex.key || null, name: ex.key ? null : ex.name, ss: ex.ss || null, rest: ex.rest || null, ...wlMachineSave(ex), ...wlTimedSave(ex),
            sets: ex.sets.map(s => ({ t: s.t, w: s.w ?? null, r: s.r ?? null, s: s.s ?? null })) }));
        const warmRows = wlWarmRows(w.warm);
        exercises.unshift(...warmRows.filter(r => r.wu === 'pre'));
        exercises.push(...warmRows.filter(r => r.wu === 'post'));
        return exercises;
    };
    const saveTpl = async (w, wi) => {
        if (w.saved) return true;
        const { error } = await supabaseClient.from('workout_templates').insert({ user_id: currentUserId, name: nameOf(w, wi).slice(0, 60), kind: 'strength', exercises: toTemplate(w), updated_at: new Date().toISOString() });
        if (error) { showAppToast(t('nm_save_error'), 'error'); return false; }
        w.saved = true;
        wlTpls = null;
        return true;
    };
    const markSaved = wi => { const b = pop.querySelector(`[data-scan="tpl"][data-w="${wi}"]`); if (b) { b.disabled = true; b.textContent = `✓ ${t('wl_tpl_saved')}`; } };
    pop.addEventListener('click', async e => {
        const b = e.target.closest('[data-scan]');
        if (!b) return;
        const act = b.dataset.scan;
        if (act === 'x') {
            const row = b.closest('.wl-scan-ex');
            const wi = +row.dataset.w;
            workouts[wi].exercises.splice(+row.dataset.i, 1);
            const sec = pop.querySelector(`.wl-scan-w[data-w="${wi}"]`);
            if (!workouts[wi].exercises.length) { workouts[wi].removed = true; sec.remove(); }
            else sec.querySelector('.wl-scan-list').innerHTML = workouts[wi].exercises.map((ex, i) => exRow(ex, wi, i)).join('');
            requestAnimationFrame(growAll);
            if (workouts.every(w => w.removed)) pop.remove();
            return;
        }
        if (act === 'into' || act === 'plan') {
            const wi = +b.dataset.w, w = workouts[wi];
            // מספר שנכתב ועוד לא יצאו מהשדה שלו
            pop.querySelectorAll(`.wl-scan-w[data-w="${wi}"] .wl-scan-nums`).forEach(el => wlScanSetNums(w.exercises[+el.closest('.wl-scan-ex').dataset.i], el.value));
            const one = { name: (w.name || '').trim(), kind: 'strength', exercises: toTemplate(w) };
            pop.remove();
            if (act === 'into') onAdd(one); else wlTemplateToPlan(one);
            return;
        }
        if (act === 'start') {
            const wi = +b.dataset.w, w = workouts[wi];
            if (wl || wlLoadDraft()) { pop.remove(); wl = wl || wlLoadDraft(); wlOpen(); showAppToast(t('wl_hist_busy')); return; }
            wlNewSession(nameOf(w, wi), w.exercises.map(ex => ({ ...ex, sets: ex.sets.map(s => ({ ...s, done: false })) })), null, 'strength');
            wl.warm = w.warm;
            wlSaveDraft();
            pop.remove();
            wlOpen();
            return;
        }
        if (act === 'tpl') {
            b.disabled = true;
            if (await saveTpl(workouts[+b.dataset.w], +b.dataset.w)) markSaved(+b.dataset.w); else b.disabled = false;
            return;
        }
        if (act === 'all') {
            b.disabled = true;
            let ok = true;
            for (let wi = 0; wi < workouts.length; wi++) {
                if (workouts[wi].removed) continue;
                if (await saveTpl(workouts[wi], wi)) markSaved(wi); else { ok = false; break; }
            }
            if (ok) b.textContent = `✓ ${t('wl_tpl_saved')}`; else b.disabled = false;
        }
    });
}

// ---------- ⏱️ "סיימת את האימון?" (בקשתה 2026-12-19: "זה נתקע וממש על מיליון שניות שלא יקרה ואחרי שעה וחצי שישאל
// אם סיימתי אימון אפילו אם אני במסך הבית שזה יסגר... ואם המשתמש אומר לא ולא מסיים אז שעה אחרי לשאול") ----------
// אחרי שעה וחצי מתחילת האימון - שאלה בכל מסך: כן = נשמר (או נסגר, אם לא סומן בו כלום); עוד לא = שואלים שוב בעוד שעה.
// אותו דבר לשעון הרגיל של האימון בטבלה (wkLongTimerCheck ב-workouts.js)
const WL_ASK_AFTER = 90 * 60000, WL_ASK_AGAIN = 60 * 60000;
function wlIsLong(d) { return !!(d && d.startedAt && Date.now() - d.startedAt >= WL_ASK_AFTER && Date.now() >= (d.askAt || 0)); }
// אימון שכבר פתוח: ממשיכים בו. ואם הוא פתוח כבר יותר משעה וחצי - קודם שואלים אם הסתיים
function wlResumeDraft() {
    const d = wl || wlLoadDraft();
    if (!d) return false;
    wl = d;
    if (wlIsLong(d)) wlAskFinished(true); else wlOpen();
    return true;
}
function wlWhenText(ms) {
    const d = new Date(ms);
    let time;
    try { time = d.toLocaleTimeString(currentLang, { hour: '2-digit', minute: '2-digit' }); } catch { time = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; }
    if (getLocalDateString(d) === getLocalDateString()) return time;
    let day;
    try { day = d.toLocaleDateString(currentLang, { weekday: 'long', day: 'numeric', month: 'numeric' }); } catch { day = getLocalDateString(d); }
    return `${day} ${time}`;
}
// החלון עצמו - בלי סגירה בנגיעה ברקע (רק כן / עוד לא), מעל כל מסך
function wlAskPop(name, startedAt, onYes, onNo) {
    document.querySelectorAll('.wl-long-pop').forEach(x => x.remove());
    const pop = document.createElement('div');
    pop.className = 'wl-pop is-top wl-long-pop';
    pop.innerHTML = `<div class="wl-pop-card" role="alertdialog" aria-modal="true" aria-labelledby="wl-long-q">
        <h3 id="wl-long-q">${wlEsc(t('wl_long_q'))}</h3>
        <p class="wl-long-sub"><b>${wlEsc(name)}</b><span>${wlEsc(t('wl_long_since').replace('{when}', wlWhenText(startedAt)))}</span></p>
        <div class="action-buttons-wrap is-stacked">
            <button type="button" class="btn-primary" data-long="yes">${wlEsc(t('wl_long_yes'))}</button>
            <button type="button" class="btn-secondary" data-long="no">${wlEsc(t('wl_long_no'))}</button>
        </div></div>`;
    pop.addEventListener('click', async e => {
        const b = e.target.closest('[data-long]');
        if (!b || b.disabled) return;
        pop.querySelectorAll('[data-long]').forEach(x => { x.disabled = true; });
        const keep = b.dataset.long === 'yes' ? await onYes() : (onNo(), false);
        if (keep) { pop.querySelectorAll('[data-long]').forEach(x => { x.disabled = false; }); return; }
        pop.remove();
    });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(pop);
    const yes = pop.querySelector('[data-long="yes"]');
    if (yes) yes.focus({ preventScroll: true });
    return pop;
}
function wlAskFinished(openOnNo) {
    wl = wl || wlLoadDraft();
    if (!wl) return;
    wlAskPop(wl.name || t('wl_default_name'), wl.startedAt, async () => {
        document.querySelectorAll('#wl-body .wl-in').forEach(el => wlOnChange({ target: el }));
        const sum = wlSummary();
        const warm = wl.warm || {};
        if (!sum.done.length && !Object.values(warm).some(w => w && w.done)) {
            // לא סומן בו כלום - אין מה לשמור: האימון נסגר
            wl = null;
            wlSaveDraft();
            wlStopRest();
            wlClose();
            showAppToast(t('wl_long_closed'));
            return false;
        }
        const ok = await wlSave(sum);
        if (!ok) return true;
        wlAfterSave(sum);
        return false;
    }, () => {
        wl.askAt = Date.now() + WL_ASK_AGAIN;
        wlSaveDraft();
        showAppToast(t('wl_long_later'));
        if (openOnNo) wlOpen();
    });
}
function wlLongCheck() {
    if (typeof currentUserId === 'undefined' || !currentUserId || document.hidden) return;
    if (document.querySelector('.wl-long-pop, .wl-pop')) return;
    const lo = document.getElementById('login-overlay');
    if (lo && lo.style.display !== 'none' && getComputedStyle(lo).display !== 'none') return;
    const d = wl || wlLoadDraft();
    if (wlIsLong(d)) { wl = d; wlAskFinished(false); return; }
    if (typeof wkLongTimerCheck === 'function') wkLongTimerCheck();
}
setInterval(wlLongCheck, 60000);
setTimeout(wlLongCheck, 6000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(wlLongCheck, 1500); });

// ---------- להתחיל ----------
function wlNewSession(name, exercises, templateId, kind) {
    wl = { name: name || t('wl_default_name'), kind: kind || 'strength', templateId: templateId || null, startedAt: Date.now(), exercises: exercises || [] };
    wlSaveDraft();
}
function wlCopyExercises(list) {
    return wlExOnly(list).map(e => ({ key: e.key || null, name: e.key ? '' : (e.name || ''), ss: e.ss || null, rest: e.rest || null, machine: e.machine || null, spot: e.spot || null, ...wlTimedSave(e),
        sets: (e.sets && e.sets.length ? e.sets : [{ t: 'n' }]).map(st => ({ t: st.t || 'n', w: st.w ?? null, r: st.r ?? null, s: st.s ?? null, done: false })) }));
}
// 📍 מספר המכשיר ואיפה הוא (בקשתה 2026-12-03): בכותרת התרגיל, נערך מ-⋯. תרגיל שכבר נעשה - מקבל את המכשיר מהפעם הקודמת
function wlLastMachine(ex) {
    for (const s of wlHist || []) {
        const hit = wlExOnly(s.sets).find(e => wlSameEx(ex, e) && (e.machine || e.spot));
        if (hit) return { machine: hit.machine || null, spot: hit.spot || null };
    }
    return { machine: null, spot: null };
}
function wlFillMachine(ex) { if (!ex.machine && !ex.spot) Object.assign(ex, wlLastMachine(ex)); return ex; }
const WL_PENCIL = '<svg class="wl-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
const WL_PIN = '<svg class="wl-pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/></svg>';
// נשמר רק כשיש (שלא יגדיל את השורה)
function wlMachineSave(ex) { const o = {}; if (ex.machine) o.machine = String(ex.machine).slice(0, 12); if (ex.spot) o.spot = String(ex.spot).slice(0, 40); return o; }
function wlMachineText(ex) { return [ex.machine ? t('workout_ex_machine_n').replace('{n}', ex.machine) : '', ex.spot || ''].filter(Boolean).join(' · '); }
// ⏱️ (her ask 2026-12-25: "בונה תבנית עם אימוני כח זה לא אומר שאני מתחילה אימון אז שישאל לפני שמפעיל את הטיימר"): "להתחיל אימון"
// and a template from the list first ask - yes = the workout and its clock start; no = only build a new template or fix this one
// (wlTplEdit: the same screen with no clock, no ✓ and no rest, and "שמירה" saves the template)
async function wlStart(template, go) {
    if (wlResumeDraft()) return;
    if (!go) { wlAskStart(template); return; }
    await wlLoadHist();
    if (template) {
        wlNewSession(template.name, wlCopyExercises(template.exercises), template.id, template.kind);
        wl.warm = wlWarmFresh(template.exercises);
        wlSaveDraft();
        supabaseClient.from('workout_templates').update({ last_used_at: new Date().toISOString() }).eq('id', template.id).then(() => {}, () => {});
    } else wlNewSession(null, []);
    wlOpen();
}
function wlAskStart(template) {
    const p = wlPop(`<h3>${wlEsc(t('wl_ask_start_q'))}</h3>
        ${template ? `<p class="wl-long-sub"><b>${wlEsc(template.name)}</b></p>` : ''}
        <div class="action-buttons-wrap is-stacked">
            <button type="button" class="btn-primary" data-st="go">${wlEsc(t('wl_ask_start_go'))}</button>
            <button type="button" class="btn-secondary" data-st="tpl">${wlEsc(t(template ? 'wl_ask_start_edit' : 'wl_ask_start_build'))}</button>
            <button type="button" class="btn-clear-specific" data-pop-close>${wlEsc(t('close_btn'))}</button>
        </div>`, 'is-top');
    p.addEventListener('click', e => {
        const b = e.target.closest('[data-st]');
        if (!b) return;
        p.remove();
        if (b.dataset.st === 'go') wlStart(template, true); else wlTplEdit(template);
    });
}
// 📋 only the template: new (tp = null) or an existing one - nothing here is a workout, so no draft is kept
function wlTplEdit(tp) {
    if ((wl && !wl.tpl) || wlLoadDraft()) { showAppToast(t('wl_hist_busy')); return; }
    wl = { tpl: true, name: tp ? tp.name : '', kind: (tp && tp.kind) || 'strength', templateId: tp ? tp.id : null, startedAt: null, exercises: tp ? wlCopyExercises(tp.exercises) : [] };
    if (tp) wl.warm = wlWarmFresh(tp.exercises);
    wlOpen();
}
// the exercises as a template keeps them: sets without ✓, warm-up first and cool-down last
function wlTplExercises() {
    const exercises = wl.exercises.map(ex => ({ key: ex.key || null, name: ex.key ? null : ex.name, ss: ex.ss || null, rest: ex.rest || null, ...wlMachineSave(ex), ...wlTimedSave(ex),
        sets: ex.sets.map(s => ({ t: s.t, w: s.w ?? null, r: s.r ?? null, s: s.s ?? null })) }));
    const warmRows = wlWarmRows(wl.warm);
    exercises.unshift(...warmRows.filter(r => r.wu === 'pre'));
    exercises.push(...warmRows.filter(r => r.wu === 'post'));
    return exercises;
}
async function wlTplSave(btn) {
    document.querySelectorAll('#wl-body .wl-in').forEach(el => wlOnChange({ target: el }));
    const exercises = wlTplExercises();
    if (!wlExOnly(exercises).length) { showAppToast(t('wl_no_ex'), 'error'); return; }
    if (btn) btn.disabled = true;
    const name = (String(wl.name || '').trim() || t('wl_default_name')).slice(0, 60);
    const payload = { name, kind: wl.kind || 'strength', exercises, updated_at: new Date().toISOString() };
    const { error } = wl.templateId
        ? await supabaseClient.from('workout_templates').update(payload).eq('id', wl.templateId)
        : await supabaseClient.from('workout_templates').insert({ ...payload, user_id: currentUserId });
    if (error) { if (btn) btn.disabled = false; showAppToast(t('nm_save_error'), 'error'); return; }
    wlTpls = null;
    wl = null;
    wlClose();
    showAppToast(t('wl_tpl_saved'));
}
function wlTplExitAsk() {
    if (!wl.exercises.length && !Object.keys(wl.warm || {}).length) { wl = null; wlClose(); return; }
    const p = wlPop(`<h3>${wlEsc(t('wl_tpl_exit_q'))}</h3>
        <div class="action-buttons-wrap is-stacked">
            <button type="button" class="btn-primary" data-tx="save">${wlEsc(t('wl_yes_save'))}</button>
            <button type="button" class="btn-secondary" data-tx="no">${wlEsc(t('wl_exit_nosave'))}</button>
            <button type="button" class="btn-clear-specific" data-pop-close>${wlEsc(t('wl_tpl_keep_edit'))}</button>
        </div>`, 'is-top');
    p.addEventListener('click', e => {
        const b = e.target.closest('[data-tx]');
        if (!b) return;
        p.remove();
        if (b.dataset.tx === 'save') wlTplSave(null); else { wl = null; wlClose(); }
    });
}
// ↺ כמו בפעם הקודמת: אותם תרגילים, סטים ומשקלים כמו באימון האחרון - רק לסמן ✓ או לשנות
async function wlStartLast() {
    const hist = await wlLoadHist(true);
    if (!hist.length) { showAppToast(t('wl_last_none')); return; }
    const last = hist[0];
    if (wlResumeDraft()) return;
    wlNewSession(last.custom_type_name || null, wlCopyExercises(last.sets));
    wl.warm = wlWarmFresh(last.sets);
    wlSaveDraft();
    wlOpen();
}
// ↺ שכפול להיום: אותם תרגילים, סטים, משקלים וחימום - ומשנים מה שרוצים (למשל משקל)
async function wlAgain(sessionId) {
    const hist = await wlLoadHist(true);
    const row = hist.find(r => r.id === sessionId);
    if (!row) return;
    if (wlResumeDraft()) { showAppToast(t('wl_hist_busy')); return; }
    wlNewSession(row.custom_type_name || null, wlCopyExercises(row.sets));
    wl.warm = wlWarmFresh(row.sets);
    wlSaveDraft();
    wlOpen();
}

// 🏋️ מהאימון של היום בטבלה (כוח / פונקציונלי / שחייה עם תרגילים): נפתח ביומן עם התרגילים והסטים שלו, ו"בפעם
// הקודמת" ממלא משקלים. השמירה מסמנת ✓ באימון בטבלה (source_workout_id)
async function wlFromPlan(id) {
    const w = (typeof workoutPlan !== 'undefined' ? workoutPlan : []).find(x => x.id === id);
    if (!w) return;
    if (wlResumeDraft()) return;
    await wlLoadHist();
    const exs = (w.exercises || []).filter(e => e && e.name).map(e => {
        const n = wlNorm(e.name);
        const hit = WL_EX.find(x => wlNorm(t('workout_ex_' + x.k)) === n);
        const ex = { key: hit ? hit.k : null, name: hit ? '' : e.name, ss: null, rest: null, machine: e.machine || null, spot: e.spot || null };
        wlFillMachine(ex);
        const prev = wlPrevSets(ex);
        const reps = parseInt(String(e.reps || ''), 10);
        const count = Math.max(1, Math.min(20, parseInt(e.sets, 10) || prev.length || 3));
        const timed = !!(hit && hit.timed);
        // המשקל מהתוכנית (גם טווח כמו 10-12 - המספר הראשון), כשאין "בפעם הקודמת"
        const planKg = e.kg ? wlToKg(String(e.kg).match(/\d+(?:[.,]\d+)?/)?.[0] || '') : null;
        ex.sets = Array.from({ length: count }, (_, i) => {
            const p = prev[i] || {};
            const plan = Number.isFinite(reps) ? reps : null;
            return { t: 'n', w: timed ? null : (p.w ?? planKg), r: timed ? null : (p.r ?? plan), s: timed ? (p.s ?? plan) : null, done: false };
        });
        return ex;
    });
    // 🏋️ אימון כוח בלי תרגילים בתוכנית (בקשתה 2026-12-19: "לחצתי על הכוכב להתחיל וזה לא עשה שום דבר"): נפתח אותו מסך
    // אימון, ואם האימון הזה כבר נעשה - עם התרגילים, הסטים והמשקלים מהפעם הקודמת
    const prevRow = exs.length ? null : (wlHist || []).find(r => r.source_workout_id === w.id);
    wlNewSession(typeof wkName === 'function' ? wkName(w) : null, prevRow ? wlCopyExercises(prevRow.sets) : exs, null, w.kind);
    if (prevRow) wl.warm = wlWarmFresh(prevRow.sets);
    wl.planId = w.id;
    // ⏱️ שעון רגיל שכבר רץ לאימון הזה - המסך ממשיך מאותו רגע, והשעון הרגיל נעצר
    const tm = typeof workoutTimer === 'function' ? workoutTimer() : null;
    if (tm && tm.id === w.id) {
        wl.startedAt = Date.now() - workoutTimerElapsed(tm);
        cancelWorkoutTimer();
    }
    wlSaveDraft();
    wlOpen();
}
document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-wl-from-plan]');
    if (b) { e.preventDefault(); wlFromPlan(b.dataset.wlFromPlan); }
});

// ---------- המסך המלא ----------
function wlOpen() {
    if (!wl) return;
    // 🏋️ נפתח מתוך החלון "האימון של היום" - החלון נסגר, כדי שמסך האימון לא ייפתח מאחוריו (2026-12-19: "זה נתקע ולא עושה שום דבר")
    const todaySheet = document.getElementById('modal-workout-today');
    if (todaySheet && todaySheet.classList.contains('open') && typeof closeModal === 'function') closeModal('modal-workout-today');
    document.querySelectorAll('.wl-ov').forEach(x => x.remove());
    wlOpenI = null;
    const ov = document.createElement('div');
    ov.className = 'wl-ov' + (wl.tpl ? ' is-tpl' : '');
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', t('wl_card_title'));
    ov.innerHTML = `<div class="wl-sheet">
        <div class="wl-head">
            <button type="button" class="wl-x" data-wl="close" aria-label="${wlEsc(t('close_btn'))}">✕</button>
            <input type="text" class="wl-name" id="wl-name" maxlength="60" value="${wlEsc(wl.name)}" aria-label="${wlEsc(t('wl_name_ph'))}" placeholder="${wlEsc(t('wl_name_ph'))}">
            <span class="wl-clock${wl.tpl ? ' is-tpl' : ''}" id="wl-clock" aria-live="off">${wl.tpl ? wlEsc(t('wl_tpl_tag')) : ''}</span>
            <button type="button" class="wl-menu-btn" data-wl="settings" aria-label="${wlEsc(t('settings_title'))}">⋯</button>
            <button type="button" class="btn-primary wl-finish" data-wl="finish">${wlEsc(t(wl.tpl ? 'wl_tpl_save_btn' : 'wl_finish'))}</button>
        </div>
        <div class="wl-body" id="wl-body"></div>
    </div>`;
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    ov.querySelector('#wl-name').addEventListener('input', e => { wl.name = e.target.value; wlSaveDraft(); });
    ov.addEventListener('click', wlOnClick);
    ov.addEventListener('change', wlOnChange);
    ov.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'wl-quick') { e.preventDefault(); wlQuickAdd(); } });
    Promise.all([wlLoadHist(), wlLoadTpls(), wlvLoad()]).then(() => wlRender()).catch(() => {});
    wlRender();
    if (wl.tpl) return;
    wlTick();
    wlKeepAwake(true);
    wlResumeRest();
    if (wlRestT) wlRestDraw();   // the bar moves back into the workout screen
}
function wlClose() {
    document.querySelectorAll('.wl-ov, .wl-pop').forEach(x => x.remove());
    wlKeepAwake(false);
    // ⏱️ closing the workout (also by mistake) doesn't stop the rest: the bar stays at the bottom of every screen until it ends.
    // Only a saved or deleted workout stops it
    if (!wl) wlStopRest(); else if (wlRestT) wlRestDraw();
    wlRenderCard();
}
// 🧭 הדגמה בסיור האימונים (2026-12-20, בקשתה: "לעשות סיור של האימונים כולל אימוני כח"): מסך האימון האמיתי עם אימון
// כוח לדוגמה - רק לתצוגה: לא נשמר, אי אפשר לגעת בו, ואימון אמיתי שבאמצע (wl והטיוטה) לא משתנה. part = 'sets' | 'head'.
// נסגר מ-ndStep (discover.js) בכל שלב בלי wlDemo ובסגירת הסיור
function wlTourDemo(part) {
    let ov = document.querySelector('.wl-ov.wl-demo');
    if (!ov) {
        if (document.querySelector('.wl-ov')) return null;   // אימון אמיתי פתוח - לא מסתירים אותו
        const keep = wl;
        const st = (w, r, done, pr) => ({ t: 'n', w, r, s: null, done: !!done, pr: !!pr });
        wl = {
            name: t('dt_sport_wl_demo_name'), kind: 'strength', startedAt: Date.now() - 754000,
            exercises: [
                { key: 'squat', name: '', sets: [st(40, 10, true), st(45, 10, true, true), st(45, 8)] },
                { key: 'romanian_deadlift', name: '', sets: [st(30, 12), st(30, 12), st(30, 12)] },
                { key: 'lat_pulldown', name: '', machine: '7', sets: [st(35, 10), st(35, 10), st(35, 10)] },
            ],
        };
        ov = document.createElement('div');
        ov.className = 'wl-ov wl-demo';
        ov.inert = true;
        ov.setAttribute('aria-hidden', 'true');
        ov.innerHTML = `<div class="wl-sheet">
            <div class="wl-head">
                <button type="button" class="wl-x" tabindex="-1">✕</button>
                <input type="text" class="wl-name" value="${wlEsc(wl.name)}" tabindex="-1" readonly>
                <span class="wl-clock">12:34</span>
                <button type="button" class="wl-menu-btn" tabindex="-1">⋯</button>
                <button type="button" class="btn-primary wl-finish" tabindex="-1">${wlEsc(t('wl_finish'))}</button>
            </div>
            <span class="wl-demo-tag">${wlEsc(t('hf_block_demo'))}</span>
            <div class="wl-body" id="wl-body"></div>
            <div class="wl-rest wl-demo-rest"><button type="button" class="wl-rest-main" tabindex="-1"><span class="wl-rest-label">${wlEsc(t('wl_rest'))}</span><b><bdi class="wl-rest-time">1:12</bdi></b></button><span class="wl-rest-acts"><button type="button" class="wl-rest-btn" tabindex="-1"><bdi>+15″</bdi></button><span class="wl-rest-sep" aria-hidden="true">·</span><button type="button" class="wl-rest-btn" tabindex="-1">${wlEsc(t('wl_rest_skip'))}</button></span><i class="wl-rest-bar" style="width:80%"></i></div>
        </div>`;
        (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
        const keepOpen = wlOpenI;
        try { wlvDemo = true; wlOpenI = null; wlRender(); } finally { wl = keep; wlvDemo = false; wlOpenI = keepOpen; }
        const body = ov.querySelector('#wl-body');
        if (body) body.removeAttribute('id');
        ov.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
        ov.querySelectorAll('input, button').forEach(i => { i.readOnly = true; i.tabIndex = -1; });
    }
    const el = part === 'head' ? ov.querySelector('.wl-head') : part === 'vid' ? ov.querySelector('.wl-ex .wl-ex-head') : ov.querySelector('.wl-ex');
    return el && typeof appTourVisible === 'function' ? appTourVisible(el) : el;
}
function wlTourDemoClear() { document.querySelectorAll('.wl-ov.wl-demo').forEach(x => x.remove()); }

// ⏱️ כמה זמן עבר מתחילת האימון
let wlClockTimer = null;
function wlTick() {
    clearInterval(wlClockTimer);
    const draw = () => {
        const el = document.getElementById('wl-clock');
        if (!el || !wl || wl.tpl) { clearInterval(wlClockTimer); return; }
        const sec = Math.max(0, Math.floor((Date.now() - wl.startedAt) / 1000));
        // מעל שעה - שעות:דקות:שניות (לא "7639:33")
        const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), p2 = n => String(n).padStart(2, '0');
        el.textContent = h ? `${h}:${p2(m)}:${p2(sec % 60)}` : `${m}:${p2(sec % 60)}`;
    };
    draw();
    wlClockTimer = setInterval(draw, 1000);
}
// המסך לא נכבה באמצע האימון (כשהדפדפן מאפשר)
async function wlKeepAwake(on) {
    try {
        if (!on) { if (wlWake) await wlWake.release(); wlWake = null; return; }
        if ('wakeLock' in navigator) wlWake = await navigator.wakeLock.request('screen');
    } catch { wlWake = null; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && document.querySelector('.wl-ov') && !(wl && wl.tpl)) wlKeepAwake(true); });

// 📋 "אחד פתוח, השאר בשורה" (הבחירה שלה 2026-12-25, אפשרות 2): רק התרגיל של עכשיו פתוח; מה שנגמר - שורה אחת עם וי
// וסיכום, ומה שמחכה - שורה עם מה שצריך לעשות. נגיעה בשורה פותחת אותה (wlOpenI), ואחרי הסט האחרון של התרגיל הפתוח
// חוזרים לבחירה האוטומטית = התרגיל הבא שיש בו סט בלי ✓
let wlOpenI = null;
function wlOpenIndex() {
    const n = wl.exercises.length;
    if (wlOpenI != null && wlOpenI < n) return wlOpenI;
    const cur = wlCurSet();
    return cur ? cur.i : n - 1;
}
const WL_CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg>';
function wlLineSummary(ex, info, allDone) {
    const timed = !!(info && info.timed);
    const work = ex.sets.filter(st => st.t !== 'w');
    const src = (allDone ? (work.length ? work : ex.sets).filter(st => st.done) : (work.length ? work : ex.sets));
    const top = src.slice().sort((a, b) => (b.w || 0) - (a.w || 0) || (b.s || b.r || 0) - (a.s || a.r || 0))[0] || {};
    const amt = timed ? (top.s ? `${top.s}″` : '') : (top.r ? String(top.r) : '');
    const parts = [];
    if (src.length) parts.push(amt ? `<bdi>${src.length} × ${wlEsc(amt)}</bdi>` : wlEsc(t('wl_line_sets').replace('{n}', src.length)));
    if (!timed && top.w) parts.push(`<bdi>${wlEsc(wlToShow(top.w))}</bdi> ${wlEsc(wlUnitLabel())}`);
    if (ex.sets.some(st => st.pr)) parts.push('⭐ ' + wlEsc(t('wl_pr')));
    const m = wlMachineText(ex);
    if (m) parts.push(wlEsc(m));
    return parts.join(' · ');
}
function wlRender() {
    const body = document.getElementById('wl-body');
    if (!body || !wl) return;
    const unit = wlUnitLabel();
    const cur = wlCurSet();
    const openI = wlOpenIndex();
    const cards = wl.exercises.map((ex, i) => {
        const info = wlInfoOf(ex);
        if (i !== openI) {
            const ssWithPrevL = i > 0 && ex.ss && wl.exercises[i - 1].ss === ex.ss;
            const allDone = ex.sets.length > 0 && ex.sets.every(st => st.done);
            const sum = wlLineSummary(ex, info, allDone);
            return `<section class="wl-ex is-line${allDone ? ' is-done' : ''}${ex.ss ? ' is-ss' : ''}${ssWithPrevL ? ' is-ss-next' : ''}" data-i="${i}">
                ${ex.ss && !ssWithPrevL ? `<span class="wl-ss-tag">${wlEsc(t('wl_superset'))}</span>` : ''}
                <div class="wl-line">
                    ${wlvBtn(ex, i)}
                    <button type="button" class="wl-line-main" data-wl="openex" data-i="${i}" aria-expanded="false">
                        <span class="wl-line-t"><b>${wlEsc(wlExName(ex))}</b>${sum ? `<small>${sum}</small>` : ''}</span>
                        <span class="${allDone ? 'wl-line-ok' : 'wl-line-chev'}">${allDone ? WL_CHECK : WL_CHEV}</span>
                    </button>
                </div>
            </section>`;
        }
        const timed = !!(info && info.timed);
        const prev = wlPrevSets(ex);
        const ssWithPrev = i > 0 && ex.ss && wl.exercises[i - 1].ss === ex.ss;
        const hasPr = ex.sets.some(st => st.pr);
        // 📋 every set is one line: [box] "Set 2 · 60 kg · 8 reps" - the numbers are typed right inside the line, the name of the
        // set opens the set type (warm-up / failure / drop), and the set to do now has a soft highlight
        const rows = ex.sets.map((st, j) => {
            const num = ex.sets.slice(0, j + 1).filter(x => x.t !== 'w').length;
            const label = st.t === 'w' ? t('wl_type_w') : t('wl_set_n').replace('{n}', num);
            const isCur = !!(cur && cur.i === i && cur.j === j);
            const wPart = timed ? '' : `<span class="wl-part"><input type="text" inputmode="decimal" class="wl-in wl-num" data-f="w" data-i="${i}" data-j="${j}" value="${wlEsc(wlToShow(st.w))}" placeholder="${info && info.bw ? '–' : '0'}" aria-label="${wlEsc(label + ' · ' + unit)}"><span class="wl-u">${wlEsc(unit)}</span></span><span class="wl-dot" aria-hidden="true">·</span>`;
            const rPart = `<span class="wl-part"><input type="text" inputmode="numeric" class="wl-in wl-num" data-f="${timed ? 's' : 'r'}" data-i="${i}" data-j="${j}" value="${wlEsc(timed ? (st.s ?? '') : (st.r ?? ''))}" placeholder="0" aria-label="${wlEsc(label + ' · ' + t(timed ? 'wl_col_sec' : 'workout_ex_reps_ph'))}"><span class="wl-u">${wlEsc(t(timed ? 'wl_sec_unit' : 'wl_reps_unit'))}</span></span>`;
            return `<div class="wl-ln${st.done ? ' is-done' : ''}${st.pr ? ' is-pr' : ''}${isCur ? ' is-cur' : ''}" data-j="${j}">
                <button type="button" class="wl-box" data-wl="ok" data-i="${i}" data-j="${j}" aria-pressed="${!!st.done}" aria-label="${wlEsc(label)}">${WL_CHECK}</button>
                <span class="wl-ln-t"><button type="button" class="wl-ln-k" data-wl="tag" data-i="${i}" data-j="${j}" aria-label="${wlEsc(t('wl_set_type_title') + ': ' + label)}">${wlEsc(label)}</button><span class="wl-dot" aria-hidden="true">·</span>${wPart}${rPart}${st.t === 'f' || st.t === 'd' ? `<button type="button" class="wl-row-type wl-type-${st.t}" data-wl="tag" data-i="${i}" data-j="${j}">${wlEsc(t('wl_type_' + st.t))}</button>` : ''}</span>
            </div>`;
        }).join('');
        // "בפעם הקודמת" ליד השם: הסט הכי כבד מהפעם הקודמת, ונגיעה מעתיקה את כל המספרים לסטים שעוד לא סומנו
        const prevTop = prev.filter(p => p && p.t !== 'w').sort((a, b) => (b.w || 0) - (a.w || 0) || (b.s || b.r || 0) - (a.s || a.r || 0))[0];
        return `<section class="wl-ex is-open${ex.ss ? ' is-ss' : ''}${ssWithPrev ? ' is-ss-next' : ''}" data-i="${i}">
            ${ex.ss && !ssWithPrev ? `<span class="wl-ss-tag">${wlEsc(t('wl_superset'))}</span>` : ''}
            <div class="wl-ex-head">
                ${wlvBtn(ex, i)}
                <button type="button" class="wl-ex-name" data-wl="graph" data-i="${i}">${wlEsc(wlExName(ex))}</button>
                ${hasPr ? `<span class="wl-pr">⭐ ${wlEsc(t('wl_pr'))}</span>` : ''}
                ${prevTop ? `<button type="button" class="wl-prev-all" data-wl="prevall" data-i="${i}">${wlEsc(t('wl_col_prev'))} <bdi>${wlEsc(wlSetLabel(prevTop, info))}</bdi></button>` : ''}
                <button type="button" class="wl-ex-more" data-wl="exmenu" data-i="${i}" aria-label="${wlEsc(t('workout_more_aria'))}">⋯</button>
            </div>
            ${wlMachineText(ex) ? `<button type="button" class="wl-mach" data-wl="mach" data-i="${i}" aria-label="${wlEsc(t('wl_menu_machine'))}: ${wlEsc(wlMachineText(ex))}">${WL_PIN}<span>${wlEsc(wlMachineText(ex))}</span></button>` : ''}
            ${rows}
            <button type="button" class="wl-add-set" data-wl="addset" data-i="${i}">${wlEsc(t('wl_add_set'))}</button>
        </section>`;
    }).join('');
    // 🚶 חימום לפני (למעלה) ושחרור אחרי (למטה) - לא חובה: "＋" קטן, ואחרי בחירה שורה עם מה וכמה זמן
    const warm = wl.warm || {};
    const warmRow = k => warm[k]
        ? `<div class="wl-warm is-set${warm[k].done ? ' is-done' : ''}"><button type="button" class="wl-warm-main" data-wl="warm" data-k="${k}"><span class="wl-warm-k">${wlEsc(t(k === 'pre' ? 'wl_warm_pre' : 'wl_warm_post'))}</span><span>${wlEsc(wlWarmText(warm[k]))}</span></button><button type="button" class="wl-ok wl-warm-ok" data-wl="warmok" data-k="${k}" aria-pressed="${!!warm[k].done}" aria-label="✓ ${wlEsc(t(k === 'pre' ? 'wl_warm_pre' : 'wl_warm_post'))}">✓</button><button type="button" class="wl-warm-x" data-wl="warmdel" data-k="${k}" aria-label="${wlEsc(t('wl_warm_remove'))}" title="${wlEsc(t('wl_warm_remove'))}">✕</button></div>`
        : `<button type="button" class="wl-warm-add" data-wl="warm" data-k="${k}">＋ ${wlEsc(t(k === 'pre' ? 'wl_warm_pre' : 'wl_warm_post'))}</button>`;
    // תרגיל 2 מתוך 4 + פס של כמה תרגילים נגמרו (מתרגיל שני ומעלה)
    const nEx = wl.exercises.length;
    const doneEx = wl.exercises.filter(ex => ex.sets.length && ex.sets.every(st => st.done)).length;
    const prog = nEx > 1 ? `<div class="wl-prog"><span>${wlEsc(t('wl_prog').replace('{n}', openI + 1).replace('{t}', nEx))}</span><span class="wl-prog-track" aria-hidden="true"><i style="width:${Math.round(doneEx / nEx * 100)}%"></i></span></div>` : '';
    body.innerHTML = `
        <div class="wl-quick"><input type="text" id="wl-quick" class="wl-quick-in" placeholder="${wlEsc(t('wl_quick_ph'))}" aria-label="${wlEsc(t('wl_quick_ph'))}"><button type="button" class="wl-quick-btn" data-wl="quick">${wlEsc(t('sport_new_type_save_btn'))}</button></div>
        ${prog}
        ${warmRow('pre')}
        ${wl.exercises.length ? cards : `<p class="wl-empty">${wlEsc(t('wl_no_ex'))}</p>${wlFromHtml()}`}
        <button type="button" class="btn-secondary wl-add-ex" data-wl="addex">${wlEsc(t('wl_add_ex'))}</button>
        ${warmRow('post')}
        ${typeof WK_PRO_NOTE === 'function' ? WK_PRO_NOTE() : ''}`;
}
// 📋 אימון ריק (גם מהכוכב / "להתחיל" באימון של היום): התבניות, אימון קודם וצילום דף - ישר בתוך מסך האימון
// (בקשתה 2026-12-19: "אפשרות לתבנית שמוכנה לא נמצאת וגם צילום צריך להיות שם או אימון קודם")
function wlFromHtml() {
    const tpls = wlTpls || [];
    const recent = wlRecentWorkouts(4);
    const chip = (attr, label, cls) => `<button type="button" class="wk-fill-chip${cls || ''}" data-wl="from" ${attr}>${label}</button>`;
    const day = r => (typeof formatSportDayLabel === 'function' ? ` <small><bdi>${wlEsc(formatSportDayLabel(r.session_date))}</bdi></small>` : '');
    return `<div class="wl-from">
        <span class="wk-fill-label">${wlEsc(t('wk_fill_tpl'))}</span>
        <div class="wk-fill-row">${tpls.slice(0, 4).map(tp => chip(`data-tpl="${wlEsc(tp.id)}"`, wlEsc(tp.name))).join('')}${!tpls.length ? chip('data-k="tpls"', wlEsc(t('wl_tpl_title')), ' is-more') : tpls.length > 4 ? chip('data-k="tpls"', `${wlEsc(t('wl_pick_all'))} (${tpls.length})`, ' is-more') : ''}</div>
        ${recent.length ? `<span class="wk-fill-label">${wlEsc(t('wk_fill_last'))}</span>
        <div class="wk-fill-row">${recent.map(r => chip(`data-sess="${wlEsc(r.id)}"`, wlEsc(wlSessName(r)) + day(r), ' is-last')).join('')}</div>` : ''}
        ${WL_SCAN_ON ? `<div class="wk-fill-row is-tools"><button type="button" class="wk-fill-tool" data-wl="from" data-k="scan">${WL_CAM_SVG}<span>${wlEsc(t('wl_scan_btn'))}</span></button></div>` : ''}
    </div>`;
}
// התרגילים נכנסים לאימון הפתוח (באימון ריק - גם השם)
function wlAddFrom(name, list, warm, tplId) {
    if (!wl) return;
    const was = wl.exercises.length;
    wl.exercises = wl.exercises.concat((list || []).map(wlFillMachine));
    if (!was && name) { wl.name = name; const n = document.getElementById('wl-name'); if (n) n.value = name; }
    Object.entries(warm || {}).forEach(([k, w]) => { if (w && !(wl.warm && wl.warm[k])) { wl.warm = wl.warm || {}; wl.warm[k] = w; } });
    if (tplId && !wl.templateId && !wl.tpl) wl.templateId = tplId;
    wlSaveDraft();
    wlRender();
}
function wlUseTpl(tp) {
    wlAddFrom(tp.name, wlCopyExercises(tp.exercises), wlWarmFresh(tp.exercises), tp.id);
    if (tp.id) supabaseClient.from('workout_templates').update({ last_used_at: new Date().toISOString() }).eq('id', tp.id).then(() => {}, () => {});
}
function wlFromPick(b) {
    if (b.dataset.tpl) { const tp = (wlTpls || []).find(x => String(x.id) === b.dataset.tpl); if (tp) wlUseTpl(tp); return; }
    if (b.dataset.sess) { const r = (wlHist || []).find(x => String(x.id) === b.dataset.sess); if (r) wlAddFrom(wlSessName(r), wlCopyExercises(r.sets), wlWarmFresh(r.sets)); return; }
    if (b.dataset.k === 'tpls') { wlOpenTemplates(wlUseTpl); return; }
    if (b.dataset.k === 'scan') wlScanPick(w => wlAddFrom(w.name, wlCopyExercises(w.exercises), wlWarmFresh(w.exercises)));
}
// ✕ / סיום בלי ✓: אפשר תמיד לצאת בלי לשמור (בקשתה 2026-12-19: "ואם רוצים לצאת בלי לשמור גם שיהיה אפשר")
function wlTicked() { return !!wl && (wl.exercises.some(wlExDone) || Object.values(wl.warm || {}).some(w => w && w.done)); }
function wlDiscardNow() { wl = null; wlSaveDraft(); wlClose(); }
function wlExitNoSave() {
    if (wlTicked()) showDangerConfirm(t('wl_exit_nosave'), t('wl_discard_q'), wlDiscardNow, t('wl_exit_nosave'));
    else wlDiscardNow();
}
function wlExitAsk() {
    if (!wl) { wlClose(); return; }
    // אימון שעוד אין בו כלום - פשוט נסגר
    if (!wl.exercises.length && !Object.keys(wl.warm || {}).length) { wlDiscardNow(); return; }
    const pop = wlPop(`<h3>${wlEsc(t('wl_exit_q'))}</h3>
        <div class="action-buttons-wrap is-stacked">
            <button type="button" class="btn-primary" data-exit="later">${wlEsc(t('wl_exit_later'))}</button>
            <button type="button" class="btn-secondary" data-exit="nosave">${wlEsc(t('wl_exit_nosave'))}</button>
        </div>
        <button type="button" class="btn-clear-specific" data-pop-close>${wlEsc(t('wl_keep_going'))}</button>`, 'is-top');
    pop.addEventListener('click', e => {
        const b = e.target.closest('[data-exit]');
        if (!b) return;
        pop.remove();
        if (b.dataset.exit === 'later') { wlSaveDraft(); wlClose(); } else wlExitNoSave();
    });
}

// ---------- נגיעות ----------
function wlOnChange(e) {
    const el = e.target;
    if (!el.classList || !el.classList.contains('wl-in')) return;
    const st = wl.exercises[+el.dataset.i]?.sets[+el.dataset.j];
    if (!st) return;
    const f = el.dataset.f;
    if (f === 'w') st.w = wlToKg(el.value);
    else { const n = parseInt(el.value, 10); st[f] = Number.isFinite(n) && n >= 0 ? n : null; }
    wlSaveDraft();
}
function wlOnClick(e) {
    const b = e.target.closest('[data-wl]');
    if (!b) return;
    const a = b.dataset.wl, i = +b.dataset.i, j = +b.dataset.j;
    const ex = wl && wl.exercises[i];
    if (a === 'close') { if (wl && wl.tpl) wlTplExitAsk(); else wlExitAsk(); return; }
    if (a === 'from') { wlFromPick(b); return; }
    if (a === 'finish') { if (wl && wl.tpl) wlTplSave(b); else wlFinish(); return; }
    if (wl && wl.tpl && (a === 'ok' || a === 'warmok')) return;
    if (a === 'settings') { wlOpenSettings(); return; }
    if (a === 'addex') { wlOpenPicker(); return; }
    if (a === 'warm') { wlOpenWarm(b.dataset.k); return; }
    if (a === 'warmok') { const w = wl.warm && wl.warm[b.dataset.k]; if (w) { w.done = !w.done; if (w.done) wl.lastAt = Date.now(); wlSaveDraft(); wlRender(); } return; }
    if (a === 'warmdel') { if (wl.warm) delete wl.warm[b.dataset.k]; wlSaveDraft(); wlRender(); return; }
    if (a === 'quick') { wlQuickAdd(); return; }
    if (a === 'addset' && ex) {
        const last = ex.sets[ex.sets.length - 1];
        ex.sets.push({ t: 'n', w: last ? last.w : null, r: last ? last.r : null, s: last ? last.s : null, done: false });
        wlSaveDraft(); wlRender(); return;
    }
    if (a === 'tag' && ex) { wlOpenSetType(i, j); return; }
    if (a === 'prevall' && ex) {
        const prev = wlPrevSets(ex);
        ex.sets.forEach((st, k) => { const p = prev[k]; if (p && !st.done) Object.assign(st, { w: p.w ?? null, r: p.r ?? null, s: p.s ?? null }); });
        wlSaveDraft(); wlRender(); return;
    }
    if (a === 'ok' && ex) { wlToggleSet(i, j); return; }
    if (a === 'graph' && ex) { wlOpenGraph(ex); return; }
    if (a === 'exmenu' && ex) { wlOpenExMenu(i); return; }
    if (a === 'mach' && ex) { wlOpenMachine(i); return; }
    if (a === 'vid' && ex) { wlvOpen(ex); return; }
    if (a === 'openex' && ex) {
        wlOpenI = i;
        wlRender();
        const sec = document.querySelector(`#wl-body .wl-ex[data-i="${i}"]`);
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
    }
}
// 🚶 חימום / שחרור: מה עושים (עם "אחר") וכמה זמן (עם "אחר")
function wlOpenWarm(k) {
    if (k !== 'pre' && k !== 'post') return;
    const cur = (wl.warm && wl.warm[k]) || { act: 'walk', name: '', min: 10 };
    let act = cur.act, min = cur.min;
    const minOther = !WL_WARM_MINS.includes(min);
    const pop = wlPop(`<h3>${wlEsc(t(k === 'pre' ? 'wl_warm_pre' : 'wl_warm_post'))}</h3>
        <span class="wl-label">${wlEsc(t('wl_warm_q_act'))}</span>
        <div class="wl-pick-groups wl-warm-acts">${WL_WARM_ACTS.map(a => `<button type="button" class="wl-chip${act === a ? ' is-on' : ''}" data-act="${a}">${wlEsc(t('wl_act_' + a))}</button>`).join('')}<button type="button" class="wl-chip${act === 'other' ? ' is-on' : ''}" data-act="other">${wlEsc(t('nm_other'))}</button></div>
        <input type="text" class="wl-pick-search${act === 'other' ? '' : ' hidden'}" id="wl-warm-name" maxlength="40" value="${wlEsc(cur.name || '')}" placeholder="${wlEsc(t('wl_warm_other_ph'))}" aria-label="${wlEsc(t('wl_warm_other_ph'))}">
        <span class="wl-label">${wlEsc(t('wl_warm_q_min'))}</span>
        <div class="wl-pick-groups wl-warm-mins">${WL_WARM_MINS.map(m => `<button type="button" class="wl-chip${!minOther && min === m ? ' is-on' : ''}" data-min="${m}"><bdi>${m}</bdi> ${wlEsc(t('sport_minutes_unit'))}</button>`).join('')}<button type="button" class="wl-chip${minOther ? ' is-on' : ''}" data-min="other">${wlEsc(t('nm_other'))}</button></div>
        <input type="number" inputmode="numeric" min="1" max="240" class="wl-pick-search${minOther ? '' : ' hidden'}" id="wl-warm-min" value="${minOther && min ? min : ''}" placeholder="${wlEsc(t('sport_minutes_unit'))}" aria-label="${wlEsc(t('sport_minutes_unit'))}">
        <div class="action-buttons-wrap is-stacked">
            <button type="button" class="btn-primary" data-warm-save>${wlEsc(t('save_generic'))}</button>
            <button type="button" class="btn-clear-specific" data-pop-close>${wlEsc(t('close_btn'))}</button>
        </div>`);
    const nameIn = pop.querySelector('#wl-warm-name'), minIn = pop.querySelector('#wl-warm-min');
    pop.addEventListener('click', e => {
        const a = e.target.closest('[data-act]');
        if (a) { act = a.dataset.act; pop.querySelectorAll('[data-act]').forEach(x => x.classList.toggle('is-on', x === a)); nameIn.classList.toggle('hidden', act !== 'other'); if (act === 'other') nameIn.focus(); return; }
        const m = e.target.closest('[data-min]');
        if (m) { const other = m.dataset.min === 'other'; min = other ? (parseInt(minIn.value, 10) || null) : Number(m.dataset.min); pop.querySelectorAll('[data-min]').forEach(x => x.classList.toggle('is-on', x === m)); minIn.classList.toggle('hidden', !other); if (other) minIn.focus(); return; }
        if (e.target.closest('[data-warm-save]')) {
            if (!minIn.classList.contains('hidden')) min = Math.min(240, Math.max(1, parseInt(minIn.value, 10) || 0)) || null;
            const name = nameIn.value.trim().slice(0, 40);
            if (act === 'other' && !name) { nameIn.focus(); return; }
            wl.warm = { ...(wl.warm || {}), [k]: { act, name: act === 'other' ? name : '', min: min || 0, done: !!cur.done } };
            wlSaveDraft();
            pop.remove();
            wlRender();
        }
    });
}
// 📍 מספר מכשיר ואיפה הוא - לא חובה
function wlOpenMachine(i) {
    const ex = wl.exercises[i];
    const pop = wlPop(`<h3>${wlEsc(wlExName(ex))}</h3>
        <span class="wl-label">${wlEsc(t('workout_ex_machine_ph'))}</span>
        <input type="text" class="wl-pick-search" id="wl-mach-n" maxlength="12" value="${wlEsc(ex.machine || '')}" aria-label="${wlEsc(t('workout_ex_machine_ph'))}">
        <span class="wl-label">${wlEsc(t('workout_ex_spot_ph'))}</span>
        <input type="text" class="wl-pick-search" id="wl-mach-spot" maxlength="40" value="${wlEsc(ex.spot || '')}" aria-label="${wlEsc(t('workout_ex_spot_ph'))}">
        <div class="action-buttons-wrap is-stacked">
            <button type="button" class="btn-primary" data-mach-save>${wlEsc(t('save_generic'))}</button>
            <button type="button" class="btn-clear-specific" data-pop-close>${wlEsc(t('close_btn'))}</button>
        </div>`);
    const save = () => {
        ex.machine = pop.querySelector('#wl-mach-n').value.trim().slice(0, 12) || null;
        ex.spot = pop.querySelector('#wl-mach-spot').value.trim().slice(0, 40) || null;
        pop.remove();
        wlSaveDraft();
        wlRender();
    };
    pop.querySelector('[data-mach-save]').addEventListener('click', save);
    pop.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
    setTimeout(() => pop.querySelector('#wl-mach-n')?.focus(), 80);
}
// ✓ על סט: שיא חדש? ואז טיימר מנוחה
function wlToggleSet(i, j) {
    // מה שהוקלד ולא "יצא" מהשדה - נקלט קודם
    document.querySelectorAll('#wl-body .wl-in').forEach(el => { if (+el.dataset.i === i && +el.dataset.j === j) wlOnChange({ target: el }); });
    const ex = wl.exercises[i];
    const st = ex.sets[j];
    st.done = !st.done;
    st.pr = false;
    if (st.done) wl.lastAt = Date.now();   // ⏱️ ה-✓ האחרון - ר' wlSummary
    // ✓ על סט ריק: לוקחים את המספרים מ"בפעם הקודמת", ואם אין - מהסט שלפניו
    if (st.done && st.w == null && st.r == null && st.s == null) {
        const src = wlPrevSets(ex)[j] || ex.sets.slice(0, j).reverse().find(x => x.w != null || x.r != null || x.s != null);
        if (src) Object.assign(st, { w: src.w ?? null, r: src.r ?? null, s: src.s ?? null });
    }
    if (st.done && st.t !== 'w') {
        const best = wlBest(ex);
        const others = ex.sets.filter((x, k) => k !== j && x.done && x.t !== 'w');
        const todayW = Math.max(0, ...others.map(x => x.w || 0));
        const todayR = Math.max(0, ...others.filter(x => !x.w).map(x => x.s || x.r || 0));
        if ((st.w || 0) > 0 && st.w > best.w && st.w > todayW && (best.w > 0 || (wlHist || []).length)) st.pr = true;
        else if (!st.w && (st.s || st.r || 0) > best.r && (st.s || st.r || 0) > todayR && best.r > 0) st.pr = true;
    }
    // הסט האחרון של תרגיל שנפתח ביד - חוזרים לבחירה האוטומטית (התרגיל הבא נפתח, וזה נסגר לשורה עם וי)
    if (st.done && wlOpenI === i && ex.sets.every(x => x.done)) wlOpenI = null;
    wlSaveDraft();
    wlRender();
    if (st.pr) {
        const row = document.querySelector(`#wl-body .wl-ex[data-i="${i}"] .wl-ln[data-j="${j}"]`) || document.querySelector(`#wl-body .wl-ex[data-i="${i}"]`);
        if (row && typeof spawnGentleConfettiBurst === 'function') {
            const burst = document.createElement('div');
            burst.className = 'wl-burst';
            row.appendChild(burst);
            spawnGentleConfettiBurst(burst, 12, burst.clientWidth / 2, 10);
            setTimeout(() => burst.remove(), 1600);
        }
    }
    // סופרסט: מנוחה רק אחרי התרגיל האחרון בקבוצה
    const next = wl.exercises[i + 1];
    if (st.done && !(ex.ss && next && next.ss === ex.ss)) wlStartRest(ex.rest || wlRestDefault());
}

// ---------- ⏱️ טיימר מנוחה ----------
// פס כהה למטה (המנוחה של מראה 2, בקשתה 2026-12-19: "16 ועם התוספת של 2 עם המנוחה... וגם שאם בטעות סוגרים אז את המנוחה
// (שאנחנו קובעים) אנחנו רואים"): בתוך מסך האימון הוא בתחתית, ואחרי סגירה הוא נשאר בתחתית כל מסך - גם במצב פוקוס - עד
// שהמנוחה נגמרת. נגיעה בו מחזירה לאימון. זמן הסיום נשמר בטיוטה, כך שגם אחרי רענון הוא ממשיך מאותו מקום
const WL_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5.5 12.5l4.2 4.2L18.5 7.8"/></svg>';
// the next set to do: the first one without ✓
function wlCurSet() {
    if (!wl) return null;
    for (let i = 0; i < wl.exercises.length; i++) {
        const j = wl.exercises[i].sets.findIndex(st => !st.done);
        if (j >= 0) return { i, j };
    }
    return null;
}
function wlRestBox() {
    let box = document.getElementById('wl-rest');
    if (!box) {
        box = document.createElement('div');
        box.id = 'wl-rest';
        box.className = 'wl-rest hidden';
        box.setAttribute('role', 'status');
        box.addEventListener('click', wlRestClick);
    }
    const sheet = document.querySelector('.wl-ov:not(.wl-demo) .wl-sheet');
    const host = sheet || document.querySelector('.phone-wrapper') || document.body;
    if (box.parentNode !== host) host.appendChild(box);
    box.classList.toggle('is-float', !sheet);
    return box;
}
function wlRestDraw() {
    if (!wlRestT) return;
    const left = Math.max(0, Math.round((wlRestT.end - Date.now()) / 1000));
    if (left <= 0) {
        try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch {}
        wlStopRest();
        return;
    }
    const box = wlRestBox();
    const float = box.classList.contains('is-float');
    if (box.dataset.built !== currentLang + (float ? 'f' : 's')) {
        box.dataset.built = currentLang + (float ? 'f' : 's');
        box.innerHTML = `<button type="button" class="wl-rest-main" data-rest="open"${float ? ` aria-label="${wlEsc(t('wl_rest') + ' · ' + t('wl_resume'))}"` : ' tabindex="-1"'}>${float ? wlIcon('full') : ''}<span class="wl-rest-label">${wlEsc(t('wl_rest'))}</span><b><bdi class="wl-rest-time"></bdi></b></button>
            <span class="wl-rest-acts"><button type="button" class="wl-rest-btn" data-rest="15"><bdi>+15″</bdi></button><span class="wl-rest-sep" aria-hidden="true">·</span><button type="button" class="wl-rest-btn" data-rest="skip">${wlEsc(t('wl_rest_skip'))}</button></span>
            <i class="wl-rest-bar"></i>`;
    }
    box.classList.remove('hidden');
    box.querySelector('.wl-rest-time').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    box.querySelector('.wl-rest-bar').style.width = `${(100 * left / wlRestT.total).toFixed(1)}%`;
}
function wlRestClick(e) {
    const b = e.target.closest('[data-rest]');
    if (!b || !wlRestT) return;
    const a = b.dataset.rest;
    if (a === 'skip') { wlStopRest(); return; }
    if (a === 'open') { if (!document.querySelector('.wl-ov')) { wl = wl || wlLoadDraft(); if (wl) wlOpen(); } return; }
    wlRestT.end += 15000; wlRestT.total += 15;
    if (wl) { wl.rest = { end: wlRestT.end, total: wlRestT.total }; wlSaveDraft(); }
    wlRestDraw();
}
function wlStartRest(sec) {
    wlStopRest();
    wlRestT = { end: Date.now() + sec * 1000, total: sec };
    if (wl) { wl.rest = { end: wlRestT.end, total: sec }; wlSaveDraft(); }
    wlRestDraw();
    if (wlRestT) wlRestT.timer = setInterval(wlRestDraw, 500);
}
// after a refresh: the rest that was running goes on from where it was
function wlResumeRest() {
    if (wlRestT) return;
    const d = wl || wlLoadDraft();
    if (!d || !d.rest || !(d.rest.end > Date.now() + 1000)) return;
    wl = wl || d;
    wlRestT = { end: d.rest.end, total: d.rest.total || 90 };
    wlRestDraw();
    if (wlRestT) wlRestT.timer = setInterval(wlRestDraw, 500);
}
function wlStopRest() {
    if (wlRestT && wlRestT.timer) clearInterval(wlRestT.timer);
    wlRestT = null;
    if (wl && wl.rest) { delete wl.rest; wlSaveDraft(); }
    const box = document.getElementById('wl-rest');
    if (box) box.remove();
}

// ---------- ✍️ כתיבה מהירה: "סקוואט 3×10 40", "פלאנק 3×30", "שכיבות סמיכה 20" (גם מהכתבה). בלי AI ----------
function wlParseLine(line) {
    const s = String(line || '').trim();
    if (!s) return null;
    const firstNum = s.search(/\d/);
    const namePart = (firstNum < 0 ? s : s.slice(0, firstNum)).replace(/[-–:·,]+$/, '').trim();
    if (!namePart) return null;
    const rest = firstNum < 0 ? '' : s.slice(firstNum);
    let sets = 1, reps = null, w = null;
    const m = rest.match(/(\d+)\s*[x×*]\s*(\d+)(?:\s*[x×*]\s*(\d+(?:[.,]\d+)?))?/i);
    let left = rest;
    if (m) { sets = Math.min(20, +m[1]); reps = +m[2]; if (m[3]) w = parseFloat(m[3].replace(',', '.')); left = rest.replace(m[0], ' '); }
    if (w == null) {
        const wm = left.match(/(\d+(?:[.,]\d+)?)\s*(kg|ק"ג|ק״ג|קג|lb|lbs)?/i);
        if (wm) { const v = parseFloat(wm[1].replace(',', '.')); if (reps == null && !wm[2]) reps = Math.round(v); else w = v; }
    }
    const norm = wlNorm(namePart);
    const hit = WL_EX.find(e => { const n = wlNorm(t('workout_ex_' + e.k)); return n && (n === norm || norm.includes(n) || n.includes(norm)); });
    const ex = { key: hit ? hit.k : null, name: hit ? '' : namePart.slice(0, 40), ss: null, rest: null, sets: [] };
    const timed = !!(hit && hit.timed);
    const kg = w != null ? (wlUnit() === 'lb' ? Math.round(w * WL_LB * 100) / 100 : w) : null;
    for (let k = 0; k < sets; k++) ex.sets.push({ t: 'n', w: timed ? null : kg, r: timed ? null : reps, s: timed ? reps : null, done: false });
    return ex;
}
function wlQuickAdd() {
    const inp = document.getElementById('wl-quick');
    if (!inp || !wl) return;
    const lines = inp.value.split(/[\n;]+/).map(wlParseLine).filter(Boolean);
    if (!lines.length) { showAppToast(t('wl_quick_none')); return; }
    lines.forEach(ex => {
        const same = wl.exercises.find(x => wlSameEx(x, ex));
        if (same) same.sets.push(...ex.sets); else wl.exercises.push(wlFillMachine(ex));
    });
    inp.value = '';
    wlSaveDraft();
    wlRender();
}

// ---------- חלונות קטנים (נפתחים מעל המסך) ----------
function wlPop(html, cls) {
    document.querySelectorAll('.wl-pop').forEach(x => x.remove());
    const pop = document.createElement('div');
    // נפתח מתוך חלון אחר (אימון חדש) - מעליו
    pop.className = 'wl-pop' + (document.querySelector('.apple-modal.open') ? ' is-top' : '') + (cls ? ' ' + cls : '');
    pop.innerHTML = `<div class="wl-pop-card" role="dialog" aria-modal="true">${html}</div>`;
    pop.addEventListener('click', e => { if (e.target === pop || e.target.closest('[data-pop-close]')) pop.remove(); });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(pop);
    return pop;
}
// 🏷️ סוג הסט: שמות מלאים ומה כל אחד אומר, במקום אות שמתחלפת בלחיצה (בקשתה 2026-12-08: "מזה האותיות האלה בהוספת סטים?...
// תשנה את זה פשוט לשמות שלוחצים")
function wlOpenSetType(i, j) {
    const st = wl && wl.exercises[i] && wl.exercises[i].sets[j];
    if (!st) return;
    const pop = wlPop(`<h3>${wlEsc(t('wl_set_type_title'))}</h3>
        <div class="wl-menu">${WL_TYPES.map(k => `<button type="button" class="wl-type-opt wl-type-${k}${st.t === k ? ' is-on' : ''}" data-type="${k}" aria-pressed="${st.t === k}"><b>${wlEsc(t('wl_type_' + k))}</b><small>${wlEsc(t('wl_type_' + k + '_d'))}</small></button>`).join('')}</div>
        <button type="button" class="btn-clear-specific" data-pop-close>${wlEsc(t('close_btn'))}</button>`);
    pop.addEventListener('click', e => {
        const b = e.target.closest('[data-type]');
        if (!b) return;
        st.t = WL_TYPES.includes(b.dataset.type) ? b.dataset.type : 'n';
        pop.remove();
        wlSaveDraft();
        wlRender();
    });
}
// ➕ ספריית התרגילים: חיפוש, קבוצות שרירים, ו"תרגיל אחר" בסוף כל רשימה - גם בלי חיפוש (בקשתה 2026-12-08: "שיהיה מקום לאחר
// בכל מקום במידה ואין את התרגיל הזה"); עם חיפוש - "להוסיף את ״…״" עם מה שנכתב
function wlOpenPicker() {
    let group = '';
    const pop = wlPop(`<h3>${wlEsc(t('wl_pick_title'))}</h3>
        <input type="search" class="wl-pick-search" id="wl-pick-search" placeholder="${wlEsc(t('wl_pick_search'))}" aria-label="${wlEsc(t('wl_pick_search'))}">
        <div class="wl-pick-groups">${['', ...WL_GROUPS].map(g => `<button type="button" class="wl-chip${g === '' ? ' is-on' : ''}" data-g="${g}">${wlEsc(t(g ? 'wl_g_' + g : 'wl_pick_all'))}</button>`).join('')}</div>
        <div class="wl-pick-list" id="wl-pick-list"></div>
        <button type="button" class="btn-clear-specific" data-pop-close>${wlEsc(t('close_btn'))}</button>`, 'is-picker');
    const list = pop.querySelector('#wl-pick-list');
    const search = pop.querySelector('#wl-pick-search');
    const draw = () => {
        const q = wlNorm(search.value);
        const hits = WL_EX.filter(e => (!group || e.g === group) && (!q || wlNorm(t('workout_ex_' + e.k)).includes(q)))
            .sort((a, b) => t('workout_ex_' + a.k).localeCompare(t('workout_ex_' + b.k), currentLang));
        const typed = search.value.trim();
        list.innerHTML = hits.map(e => `<button type="button" class="wl-pick-item" data-k="${e.k}">${wlIcon(e.g)}<span>${wlEsc(t('workout_ex_' + e.k))}</span></button>`).join('')
            + (typed ? `<button type="button" class="wl-pick-item is-other" data-other="1">${wlIcon('full')}<span>${wlEsc(t('wl_pick_other').replace('{name}', typed))}</span></button>`
                : `<button type="button" class="wl-pick-item is-other" data-own="1">${WL_PENCIL}<span>${wlEsc(t('wl_pick_other_btn'))}</span></button>`);
    };
    // "תרגיל אחר" בלי חיפוש: שדה לשם התרגיל במקום השורה, עם "הוספה"
    const ownAdd = () => {
        const inp = list.querySelector('#wl-pick-own');
        const name = inp ? inp.value.trim().slice(0, 40) : '';
        if (!name) { if (inp) inp.focus(); return; }
        addEx({ key: null, name });
    };
    pop.addEventListener('click', e => {
        const g = e.target.closest('[data-g]');
        if (g) { group = g.dataset.g; pop.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('is-on', x === g)); draw(); return; }
        if (e.target.closest('[data-own-add]')) { ownAdd(); return; }
        const it = e.target.closest('.wl-pick-item');
        if (!it) return;
        if (it.dataset.own) {
            const row = document.createElement('div');
            row.className = 'wl-quick wl-pick-own';
            row.innerHTML = `<input type="text" class="wl-quick-in" id="wl-pick-own" maxlength="40" placeholder="${wlEsc(t('wl_pick_own_ph'))}" aria-label="${wlEsc(t('wl_pick_own_ph'))}"><button type="button" class="wl-quick-btn" data-own-add="1">${wlEsc(t('sport_new_type_save_btn'))}</button>`;
            it.replaceWith(row);
            const inp = row.querySelector('input');
            inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); ownAdd(); } });
            inp.focus();
            return;
        }
        addEx(it.dataset.other ? { key: null, name: search.value.trim().slice(0, 40) } : { key: it.dataset.k, name: '' });
    });
    function addEx(ex) {
        const info = wlExInfo(ex.key);
        // "בפעם הקודמת" - מתחילים מאותם מספרים, אחרת 3 סטים ריקים
        const prev = wlPrevSets(ex);
        ex.sets = (prev.length ? prev : [{ t: 'n' }, { t: 'n' }, { t: 'n' }]).map(p => p || { t: 'n' }).map(p => ({ t: p.t || 'n', w: info && info.timed ? null : (p.w ?? null), r: p.r ?? null, s: p.s ?? null, done: false }));
        ex.ss = null; ex.rest = null;
        wlFillMachine(ex);
        wl.exercises.push(ex);
        wlOpenI = wl.exercises.length - 1;   // the new exercise opens
        wlSaveDraft();
        pop.remove();
        wlRender();
        setTimeout(() => document.querySelector(`#wl-body .wl-ex[data-i="${wl.exercises.length - 1}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
    }
    search.addEventListener('input', draw);
    draw();
    setTimeout(() => search.focus(), 80);
}
// ⋯ של תרגיל: גרף, סופרסט, מחשבון צלחות, מנוחה, מחיקת סט / תרגיל
function wlOpenExMenu(i) {
    const ex = wl.exercises[i];
    const info = wlInfoOf(ex);
    const hasNext = i < wl.exercises.length - 1;
    const linked = ex.ss && wl.exercises[i + 1] && wl.exercises[i + 1].ss === ex.ss;
    const rest = ex.rest || wlRestDefault();
    const pop = wlPop(`<h3>${wlEsc(wlExName(ex))}</h3>
        <div class="wl-menu">
            <button type="button" data-m="graph">${wlEsc(t('wl_menu_graph'))}</button>
            <button type="button" data-m="mach">${wlEsc(t('wl_menu_machine'))}</button>
            ${wlvOn() ? `<button type="button" data-m="vid">${wlEsc(t('wlv_label'))}</button>` : ''}
            ${hasNext || linked ? `<button type="button" data-m="ss">${wlEsc(t(linked ? 'wl_menu_ss_off' : 'wl_menu_ss_on'))}</button>` : ''}
            ${info && info.timed ? '' : `<button type="button" data-m="plates">${wlEsc(t('wl_menu_plates'))}</button>`}
            <button type="button" data-m="rest">${wlEsc(t('wl_menu_rest').replace('{n}', rest))}</button>
            ${ex.sets.length > 1 ? `<button type="button" data-m="delset">${wlEsc(t('wl_menu_del_set'))}</button>` : ''}
            <button type="button" data-m="remove">${wlEsc(t('wl_menu_remove'))}</button>
        </div>
        <button type="button" class="btn-clear-specific" data-pop-close>${wlEsc(t('close_btn'))}</button>`);
    pop.addEventListener('click', e => {
        const b = e.target.closest('[data-m]');
        if (!b) return;
        const m = b.dataset.m;
        pop.remove();
        if (m === 'graph') { wlOpenGraph(ex); return; }
        if (m === 'mach') { wlOpenMachine(i); return; }
        if (m === 'vid') { wlvOpen(ex); return; }
        if (m === 'plates') { const last = [...ex.sets].reverse().find(s => s.w); wlOpenPlates(last ? last.w : null); return; }
        if (m === 'ss') {
            if (linked) { const id = ex.ss; wl.exercises.forEach(x => { if (x.ss === id) x.ss = null; }); }
            else { const id = ex.ss || ('s' + Date.now()); ex.ss = id; wl.exercises[i + 1].ss = id; }
        }
        if (m === 'rest') { const opts = [60, 90, 120, 180]; ex.rest = opts[(opts.indexOf(rest) + 1) % opts.length]; }
        if (m === 'delset') ex.sets.pop();
        if (m === 'remove') { wl.exercises.splice(i, 1); wlOpenI = null; }
        wlSaveDraft();
        wlRender();
    });
}
// ⋯ של האימון: ק״ג / lb, מנוחה אחרי סט, מחיקת האימון
function wlOpenSettings() {
    const unit = wlUnit(), rest = wlRestDefault();
    const pop = wlPop(`<h3>${wlEsc(t('settings_title'))}</h3>
        <span class="wl-label">${wlEsc(t('wl_settings_unit'))}</span>
        <div class="wl-seg">${['kg', 'lb'].map(u => `<button type="button" class="wl-chip${u === unit ? ' is-on' : ''}" data-unit="${u}">${wlEsc(wlUnitLabel(u))}</button>`).join('')}</div>
        <span class="wl-label">${wlEsc(t('wl_settings_rest'))}</span>
        <div class="wl-seg">${[60, 90, 120, 180].map(s => `<button type="button" class="wl-chip${s === rest ? ' is-on' : ''}" data-rest="${s}"><bdi>${s}″</bdi></button>`).join('')}</div>
        <button type="button" class="btn-clear-specific wl-discard" data-discard="1">${wlEsc(t('wl_discard'))}</button>
        <button type="button" class="btn-secondary" data-pop-close>${wlEsc(t('close_btn'))}</button>`);
    pop.addEventListener('click', e => {
        const u = e.target.closest('[data-unit]');
        if (u) { try { localStorage.setItem(wlPrefKey('unit'), u.dataset.unit); } catch {} pop.remove(); wlRender(); return; }
        const r = e.target.closest('[data-rest]');
        if (r) { try { localStorage.setItem(wlPrefKey('rest'), r.dataset.rest); } catch {} pop.remove(); return; }
        if (e.target.closest('[data-discard]')) {
            pop.remove();
            showDangerConfirm(t('wl_discard'), t('wl_discard_q'), () => { wl = null; wlSaveDraft(); wlClose(); }, t('wl_discard'));
        }
    });
}
// 🧮 מחשבון צלחות - עם משקל המוט בנפרד (20 / 15 / 10 / משלך / בלי מוט): מה לשים בכל צד
function wlOpenPlates(kg) {
    const lb = wlUnit() === 'lb';
    const plates = lb ? [45, 35, 25, 10, 5, 2.5] : [25, 20, 15, 10, 5, 2.5, 1.25];
    const bars = lb ? [45, 35, 0] : [20, 15, 10, 0];
    let bar = bars[0];
    const unit = wlUnitLabel();
    const pop = wlPop(`<h3>${wlEsc(t('wl_plates_title'))}</h3>
        <label class="wl-label" for="wl-pl-total">${wlEsc(t('wl_plates_total').replace('{unit}', unit))}</label>
        <input type="text" inputmode="decimal" id="wl-pl-total" class="wl-pl-input" value="${wlEsc(kg ? wlToShow(kg) : '')}">
        <span class="wl-label">${wlEsc(t('wl_plates_bar'))}</span>
        <div class="wl-seg">${bars.map(b => `<button type="button" class="wl-chip${b === bar ? ' is-on' : ''}" data-bar="${b}">${b ? `<bdi>${b}</bdi>` : wlEsc(t('wl_bar_none'))}</button>`).join('')}<button type="button" class="wl-chip" data-bar="own">${wlEsc(t('wl_bar_own'))}</button></div>
        <input type="text" inputmode="decimal" id="wl-pl-own" class="wl-pl-input hidden" placeholder="${wlEsc(t('wl_plates_bar'))} (${wlEsc(unit)})">
        <div class="wl-pl-out" id="wl-pl-out" aria-live="polite"></div>
        <button type="button" class="btn-secondary" data-pop-close>${wlEsc(t('close_btn'))}</button>`);
    const out = pop.querySelector('#wl-pl-out'), total = pop.querySelector('#wl-pl-total'), own = pop.querySelector('#wl-pl-own');
    const draw = () => {
        const tot = parseFloat(String(total.value).replace(',', '.')) || 0;
        const b = bar === 'own' ? (parseFloat(String(own.value).replace(',', '.')) || 0) : bar;
        let side = (tot - b) / 2;
        if (tot <= 0 || side < 0) { out.innerHTML = ''; return; }
        const used = [];
        plates.forEach(p => { while (side >= p - 1e-9) { used.push(p); side = Math.round((side - p) * 1000) / 1000; } });
        out.innerHTML = `<span class="wl-label">${wlEsc(t('wl_plates_side'))}</span>
            <div class="wl-plates">${used.map(p => `<span class="wl-plate" style="--h:${Math.round(26 + (p / plates[0]) * 44)}px"><bdi>${wlFmtNum(p)}</bdi></span>`).join('') || '–'}</div>
            ${side > 0.001 ? `<p class="wl-pl-rest">${wlEsc(t('wl_plates_rest').replace('{n}', wlFmtNum(side * 2)).replace('{unit}', unit))}</p>` : ''}`;
    };
    pop.addEventListener('click', e => {
        const b = e.target.closest('[data-bar]');
        if (!b) return;
        bar = b.dataset.bar === 'own' ? 'own' : Number(b.dataset.bar);
        pop.querySelectorAll('[data-bar]').forEach(x => x.classList.toggle('is-on', x === b));
        own.classList.toggle('hidden', bar !== 'own');
        draw();
    });
    total.addEventListener('input', draw);
    own.addEventListener('input', draw);
    draw();
}
// 📈 גרף לכל תרגיל: הכי כבד בכל אימון (או הכי הרבה חזרות / שניות בלי משקל), והפעמים האחרונות
function wlOpenGraph(ex) {
    const info = wlInfoOf(ex);
    const pts = [];
    (wlHist || []).slice().reverse().forEach(s => {
        const e = wlExOnly(s.sets).find(x => wlSameEx(ex, x) && wlExDone(x));
        if (!e) return;
        const done = (e.sets || []).filter(st => st.done && st.t !== 'w');
        if (!done.length) return;
        const top = done.reduce((a, st) => ((st.w || 0) > (a.w || 0) || (!a.w && !st.w && (st.s || st.r || 0) > (a.s || a.r || 0)) ? st : a), done[0]);
        pts.push({ d: s.session_date, v: top.w || top.s || top.r || 0, st: top });
    });
    const last = pts.slice(-20);
    let svg = '';
    if (last.length) {
        const W = 300, H = 120, P = 14;
        const max = Math.max(...last.map(p => p.v)), min = Math.min(...last.map(p => p.v));
        const x = k => (last.length === 1 ? W / 2 : P + (k * (W - 2 * P)) / (last.length - 1));
        const y = v => (max === min ? H / 2 : H - P - ((v - min) * (H - 2 * P)) / (max - min));
        svg = `<svg class="wl-graph" viewBox="0 0 ${W} ${H}" role="img" aria-label="${wlEsc(wlExName(ex))}"><polyline points="${last.map((p, k) => `${x(k).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${last.map((p, k) => `<circle cx="${x(k).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="${k === last.length - 1 ? 5 : 3.5}" fill="currentColor"/>`).join('')}</svg>`;
    }
    const best = pts.reduce((a, p) => (!a || p.v > a.v ? p : a), null);
    const fmtD = d => { try { const [yy, mm, dd] = d.split('-').map(Number); return new Date(yy, mm - 1, dd).toLocaleDateString(currentLang, { day: 'numeric', month: 'short' }); } catch { return d; } };
    wlPop(`<h3>${wlIcon(info ? info.g : 'full')} ${wlEsc(wlExName(ex))}</h3>
        ${pts.length ? `${svg}<p class="wl-graph-best">${wlEsc(t('wl_graph_best').replace('{v}', wlSetLabel(best.st, info)))}</p>
        <ul class="wl-graph-list">${pts.slice(-5).reverse().map(p => `<li><span>${wlEsc(fmtD(p.d))}</span><bdi>${wlEsc(wlSetLabel(p.st, info))}</bdi></li>`).join('')}</ul>` : `<p class="wl-empty">${wlEsc(t('wl_graph_empty'))}</p>`}
        <button type="button" class="btn-secondary" data-pop-close>${wlEsc(t('close_btn'))}</button>`);
}
// 📋 התבניות: חיפוש לפי שם, להתחיל עותק, להוסיף לתוכנית האימונים, למחוק. onPick: בחירה של תבנית לתוך "אימון חדש"
async function wlOpenTemplates(onPick) {
    const tpls = await wlLoadTpls(true);
    const pop = wlPop(`<h3>${wlEsc(t('wl_tpl_title'))}</h3>
        <input type="search" class="wl-pick-search" id="wl-tpl-search" placeholder="${wlEsc(t('wl_tpl_search'))}" aria-label="${wlEsc(t('wl_tpl_search'))}">
        ${onPick ? '' : `<button type="button" class="wl-tpl-new" data-tplnew>＋ ${wlEsc(t('wl_tpl_new'))}</button>`}
        <div class="wl-pick-list" id="wl-tpl-list"></div>
        <button type="button" class="btn-clear-specific" data-pop-close>${wlEsc(t('close_btn'))}</button>`, 'is-picker');
    const list = pop.querySelector('#wl-tpl-list'), search = pop.querySelector('#wl-tpl-search');
    const draw = () => {
        const q = wlNorm(search.value);
        const hits = tpls.filter(tp => !q || wlNorm(tp.name).includes(q));
        list.innerHTML = hits.length ? hits.map(tp => `<div class="wl-tpl-row">
            <button type="button" class="wl-pick-item" data-tpl="${tp.id}">${wlIcon('full')}<span><b>${wlEsc(tp.name)}</b><small>${wlEsc(t('workout_ex_count').replace('{n}', wlExOnly(tp.exercises).length))}</small></span></button>
            ${onPick ? '' : `<button type="button" class="wl-tpl-act" data-plan="${tp.id}" aria-label="${wlEsc(t('wl_tpl_to_plan'))}" title="${wlEsc(t('wl_tpl_to_plan'))}">📅</button>
            <button type="button" class="wl-tpl-act" data-del="${tp.id}" aria-label="${wlEsc(t('workout_delete_btn'))}" title="${wlEsc(t('workout_delete_btn'))}">✕</button>`}</div>`).join('')
            : `<p class="wl-empty">${wlEsc(t('wl_tpl_empty'))}</p>`;
    };
    pop.addEventListener('click', async e => {
        if (e.target.closest('[data-tplnew]')) { pop.remove(); wlTplEdit(null); return; }
        const s = e.target.closest('[data-tpl]');
        if (s) { const tp = tpls.find(x => x.id === s.dataset.tpl); pop.remove(); if (tp) { if (onPick) onPick(tp); else wlStart(tp); } return; }
        const p = e.target.closest('[data-plan]');
        if (p) { const tp = tpls.find(x => x.id === p.dataset.plan); pop.remove(); if (tp) wlTemplateToPlan(tp); return; }
        const d = e.target.closest('[data-del]');
        if (d) {
            const tp = tpls.find(x => x.id === d.dataset.del);
            if (!tp) return;
            showDangerConfirm(t('workout_delete_btn'), tp.name, async () => {
                await supabaseClient.from('workout_templates').delete().eq('id', tp.id);
                tpls.splice(tpls.indexOf(tp), 1);
                wlTpls = tpls;
                draw();
            }, t('workout_delete_btn'));
        }
    });
    search.addEventListener('input', draw);
    draw();
}
// ↺ האימונים האחרונים עם תרגילים, אחד מכל שם - ל"אימון חדש" (בקשתה 2026-12-14: "לקחת מהתבנית או מהאימון הקודם")
function wlRecentWorkouts(max) {
    const seen = new Set();
    return (wlHist || []).filter(r => {
        const n = wlNorm(wlSessName(r));
        if (seen.has(n) || !wlExOnly(r.sets).length) return false;
        seen.add(n);
        return true;
    }).slice(0, max || 4);
}
// 📅 תבנית → אימון קבוע בתוכנית האימונים (עם ימים, ומשם לשגרה ולתזכורות): נפתח "אימון חדש" עם התרגילים
function wlTemplateToPlan(tp) {
    if (typeof openWorkoutEditor !== 'function') return;
    openWorkoutEditor(null);
    if (typeof workoutDraft === 'undefined' || !workoutDraft) return;
    wkFillAdd(wlPlanExercises(tp.exercises), tp.id ? 'tpl:' + tp.id : 'scan', tp.name, tp.kind);
}
// תרגילים של תבנית / דף שנסרק → התרגילים של תוכנית האימונים (שם, סטים, חזרות, משקל, מכשיר)
function wlPlanExercises(list) {
    return wlExOnly(list).map(e => {
        const work = (e.sets || []).filter(s => s.t !== 'w');
        const w = work.find(s => s.w);
        return { name: e.key ? t('workout_ex_' + e.key) : (e.name || ''), sets: work.length || '', reps: work[0] ? String(work[0].s ? work[0].s + '″' : (work[0].r || '')) : '',
            kg: w ? wlToShow(w.w) : '', machine: e.machine || '', spot: e.spot || '' };
    });
}

// ---------- ✓ סיום: סיכום, שמירה, ותבנית ----------
// מה שלא סומן ✓ לא נמחק - נשאר בסיכום, בהיסטוריה וב-PDF בתור "לא עשיתי" (בקשתה 2026-12-14). סך הק״ג ירד מכל מקום
function wlSummary() {
    const done = [];
    let sets = 0;
    const prs = [];
    wl.exercises.forEach(ex => {
        const d = ex.sets.filter(s => s.done);
        if (!d.length) return;
        done.push({ ex, d });
        d.forEach(s => { if (s.t !== 'w') sets++; if (s.pr) prs.push({ ex, s }); });
    });
    // ⏱️ הזמן: עד ה-✓ האחרון ועוד 5 דקות, ולא עד הנגיעה ב"סיום" - אימון שנשאר פתוח אחרי שנגמר לא נספר כאילו נמשך עוד
    // (בקשתה 2026-12-15: "הקלוריות גבוהות מדי")
    const end = wl.lastAt ? Math.min(Date.now(), wl.lastAt + 5 * 60000) : Date.now();
    // אימון שנשכח פתוח בלי ✓ - לא יותר מ-4 שעות
    return { done, sets, prs, minutes: Math.max(1, Math.min(240, Math.round((end - wl.startedAt) / 60000))) };
}
// התרגיל בחלקים: מה נעשה (בלי סטים של חימום), ומה לא סומן. סט בלי מספרים נקרא "סט 2"
function wlExParts(e, label) {
    const info = wlInfoOf(e), txt = label || (s => wlSetLabel(s, info));
    const done = [], miss = [];
    let n = 0;
    (e.sets || []).forEach(s => {
        if (s.t === 'w') return;
        n++;
        if (s.done) done.push(txt(s));
        else miss.push(s.w || s.r || s.s ? txt(s) : `${t('wl_col_set')} ${n}`);
    });
    // נעשה רק סט חימום
    if (!done.length && wlExDone(e)) done.push(t('wl_type_w'));
    return { done, miss };
}
const wlBdi = list => list.map(x => `<bdi>${wlEsc(x)}</bdi>`).join(' · ');
function wlSumLi(e, cls) {
    const p = wlExParts(e);
    const val = p.done.length
        ? `${wlBdi(p.done)}${p.miss.length ? `<small class="wl-miss">${wlEsc(t('wl_not_done'))}: ${wlBdi(p.miss)}</small>` : ''}`
        : `<em class="wl-miss">${wlEsc(t('wl_not_done'))}</em>`;
    return `<li class="${cls || ''}${p.done.length ? '' : ' is-miss'}"><span>${wlEsc(wlExName(e))}</span><div class="wl-sum-v">${val}</div></li>`;
}
function wlWarmLi(warm, k) {
    const w = warm && warm[k];
    return w ? `<li class="is-warm${w.done ? '' : ' is-miss'}"><span>${wlEsc(t(k === 'pre' ? 'wl_warm_pre' : 'wl_warm_post'))}</span><div class="wl-sum-v"><bdi>${wlEsc(wlWarmText(w))}</bdi>${w.done ? '' : `<small class="wl-miss">${wlEsc(t('wl_not_done'))}</small>`}</div></li>` : '';
}
function wlFinish() {
    document.querySelectorAll('#wl-body .wl-in').forEach(el => wlOnChange({ target: el }));
    const sum = wlSummary();
    const warm = wl.warm || {};
    // גם חימום / שחרור שסומן לבד הוא אימון
    // עוד לא סומן כלום: חזרה לאימון, או לצאת בלי לשמור (ולא רק הודעה שאי אפשר)
    if (!sum.done.length && !Object.values(warm).some(w => w && w.done)) {
        const p = wlPop(`<h3>${wlEsc(t('wl_finish_empty'))}</h3>
            <div class="action-buttons-wrap is-stacked">
                <button type="button" class="btn-primary" data-pop-close>${wlEsc(t('wl_keep_going'))}</button>
                <button type="button" class="btn-secondary" data-exit="nosave">${wlEsc(t('wl_exit_nosave'))}</button>
            </div>`, 'is-top');
        p.addEventListener('click', e => { if (e.target.closest('[data-exit]')) { p.remove(); wlDiscardNow(); } });
        return;
    }
    const pop = wlPop(`<h3>${wlEsc(t('wl_sum_title'))}</h3>
        <div class="wl-sum">
            <div><b><bdi>${sum.minutes}</bdi></b><span>${wlEsc(t('sport_minutes_unit'))}</span></div>
            <div><b><bdi>${sum.sets}</bdi></b><span>${wlEsc(t('workout_ex_sets_ph'))}</span></div>
        </div>
        ${sum.prs.length ? `<p class="wl-sum-prs">⭐ ${wlEsc(t('wl_sum_prs'))}: ${sum.prs.map(p => `${wlEsc(wlExName(p.ex))} <bdi>${wlEsc(wlSetLabel(p.s, wlInfoOf(p.ex)))}</bdi>`).join(' · ')}</p>` : ''}
        <ul class="wl-sum-list">${wlWarmLi(warm, 'pre')}${wl.exercises.filter(ex => ex.sets.length).map(ex => wlSumLi(ex)).join('')}${wlWarmLi(warm, 'post')}</ul>
        <div class="action-buttons-wrap is-stacked">
            <button type="button" class="btn-primary" data-sum="save">${wlEsc(t('sport_add_btn'))}</button>
            <button type="button" class="btn-secondary" data-pop-close>${wlEsc(t('wl_keep_going'))}</button>
        </div>`);
    pop.addEventListener('click', async e => {
        const b = e.target.closest('[data-sum="save"]');
        if (!b) return;
        b.disabled = true;
        const ok = await wlSave(sum);
        if (!ok) { b.disabled = false; return; }
        pop.remove();
        wlAfterSave(sum);
    });
}
async function wlSave(sum) {
    if (!supabaseClient || !currentUserId) return false;
    if (typeof burnWeightKg !== 'undefined' && burnWeightKg == null && typeof refreshBurnWeight === 'function') await refreshBurnWeight();
    const sets = wl.exercises.map(ex => ({ key: ex.key || null, name: ex.key ? null : ex.name, ss: ex.ss || null, rest: ex.rest || null, ...wlMachineSave(ex), ...wlTimedSave(ex),
        sets: ex.sets.map(s => ({ t: s.t, w: s.w ?? null, r: s.r ?? null, s: s.s ?? null, done: !!s.done, pr: !!s.pr })) })).filter(ex => ex.sets.length);
    // 🚶 החימום והשחרור - באותה רשימה, מסומנים wu
    const warmRows = wlWarmRows(wl.warm);
    sets.unshift(...warmRows.filter(r => r.wu === 'pre'));
    sets.push(...warmRows.filter(r => r.wu === 'post'));
    const row = {
        user_id: currentUserId, username: currentUsername, sport_type: 'custom', custom_type_name: (wl.name || t('wl_default_name')).slice(0, 60),
        // נרשם ליום שבו האימון התחיל (גם כשנשמר רק למחרת, אחרי "סיימת את האימון?")
        duration_minutes: sum.minutes, distance_km: null, motivation: null, session_date: getLocalDateString(new Date(wl.startedAt || Date.now())), notes: null, photo_url: null,
        calories_burned: sportBurnKcal(SPORT_LOG_MET, sum.minutes), sets,
    };
    // נפתח מהאימון של היום בטבלה - נרשם כ-✓ שלו
    if (wl.planId) row.source_workout_id = wl.planId;
    const { error } = await supabaseClient.from('sport_sessions').insert(row);
    if (error) { showAppToast(t('sport_add_failed'), 'error'); return false; }
    wlHist = null;
    if (typeof afterSportChanged === 'function') afterSportChanged();
    if (typeof workoutsAfterSportChanged === 'function') workoutsAfterSportChanged();
    if (typeof renderSportHistory === 'function') renderSportHistory();
    if (typeof renderSportSummary === 'function') renderSportSummary();
    return true;
}
// התבנית מול האימון של היום: אותם תרגילים, סטים, מספרים, חימום ושם? (בלי תלות בסדר השדות)
function wlTplKey(name, list) {
    const num = v => (v == null || v === '' ? null : Number(v));
    return JSON.stringify([String(name || '').trim(), (list || []).map(e => (wlIsWarm(e) ? [e.wu, e.act || 'other', e.name || '', num(e.min) || 0]
        : [e.key || '', e.key ? '' : wlNorm(e.name), e.ss || '', num(e.rest) || 0, e.machine || '', e.spot || '', (e.sets || []).map(s => [s.t || 'n', num(s.w), num(s.r), num(s.s)])]))]);
}
// אחרי השמירה: לשתף, ולשמור כתבנית. התחלנו מתבנית - שואלים רק אם משהו השתנה, ובמילים פשוטות: "לשמור את השינויים גם
// לפעם הבאה?" כן / לא, רק היום (היא שאלה 2026-12-14 "מה זה אומר?" על הניסוח הקודם)
async function wlAfterSave(sum) {
    const name = wl.name || t('wl_default_name');
    const tplId = wl.templateId;
    // התבנית זוכרת גם את החימום והשחרור
    const exercises = wlTplExercises();
    const kind = wl.kind || 'strength';
    const shareText = wlShareText(sum);
    wl = null;
    wlSaveDraft();
    wlClose();
    if (typeof waterOfferAfterWorkout === 'function') setTimeout(waterOfferAfterWorkout, 1500);
    const tpl = tplId ? ((await wlLoadTpls()) || []).find(x => x.id === tplId) : null;
    const same = !!tpl && wlTplKey(tpl.name, tpl.exercises) === wlTplKey(name, exercises);
    const pop = wlPop(`<h3>✓ ${wlEsc(t('sport_add_success'))}</h3>
        ${same ? '' : `<p class="wl-tpl-q">${wlEsc(t(tplId ? 'wl_tpl_update_q' : 'wl_tpl_save_q').replace('{name}', (tpl && tpl.name) || name))}</p>`}
        <div class="action-buttons-wrap is-stacked">
            ${same ? '' : `<button type="button" class="btn-primary" data-after="tpl">${wlEsc(t(tplId ? 'wl_yes_update' : 'wl_yes_save'))}</button>`}
            ${tplId && !same ? `<button type="button" class="btn-secondary" data-pop-close data-tpl-no>${wlEsc(t('wl_tpl_keep'))}</button>` : ''}
            <button type="button" class="btn-secondary" data-after="share">${wlEsc(t('workout_share_btn'))}</button>
            ${tplId && !same ? '' : `<button type="button" class="btn-clear-specific" data-pop-close>${wlEsc(t('close_btn'))}</button>`}
        </div>`);
    pop.addEventListener('click', async e => {
        const b = e.target.closest('[data-after]');
        if (!b) return;
        if (b.dataset.after === 'share') { if (typeof openSharePicker === 'function') openSharePicker(shareText, { subject: name }); return; }
        b.disabled = true;
        const payload = { name: name.slice(0, 60), kind, exercises, updated_at: new Date().toISOString(), last_used_at: new Date().toISOString() };
        const { error } = tplId
            ? await supabaseClient.from('workout_templates').update(payload).eq('id', tplId)
            : await supabaseClient.from('workout_templates').insert({ ...payload, user_id: currentUserId });
        if (error) { b.disabled = false; showAppToast(t('nm_save_error'), 'error'); return; }
        wlTpls = null;
        b.textContent = `✓ ${t('wl_tpl_saved')}`;
        const no = pop.querySelector('[data-tpl-no]');
        if (no) no.textContent = t('close_btn');
    });
}
function wlShareText(sum) {
    const lines = [`🏋️ ${typeof shareBold === 'function' ? shareBold(wl.name || t('wl_default_name')) : (wl.name || '')}`,
        `⏱️ ${sum.minutes} ${t('sport_minutes_unit')} · ${sum.sets} ${t('workout_ex_sets_ph')}`];
    if (sum.prs.length) lines.push(`⭐ ${t('wl_sum_prs')}: ${sum.prs.map(p => `${wlExName(p.ex)} ${wlSetLabel(p.s, wlInfoOf(p.ex))}`).join(', ')}`);
    const warm = wl.warm || {};
    lines.push('', ...(warm.pre && warm.pre.done ? [`• ${t('wl_warm_pre')}: ${wlWarmText(warm.pre)}`] : []),
        ...sum.done.map(({ ex, d }) => `• ${wlExName(ex)}: ${wlExParts({ ...ex, sets: d }).done.join(' · ')}`),
        ...(warm.post && warm.post.done ? [`• ${t('wl_warm_post')}: ${wlWarmText(warm.post)}`] : []));
    lines.push('', '💪');
    return lines.join('\n');
}

// ---------- בהיסטוריה של הספורט: מה נעשה, ו"לעשות שוב" ----------
function wlHistoryLine(row) {
    if (!row || !Array.isArray(row.sets) || !row.sets.length) return '';
    const n = wlExOnly(row.sets).filter(wlExDone).length;
    return `${n ? `<span class="finance-history-note wl-hist-line">${wlEsc(t('workout_ex_count').replace('{n}', n))}</span>` : ''}
        <button type="button" class="wl-again-btn" onclick="wlAgain('${row.id}')">↺ ${wlEsc(t('wl_again'))}</button>`;
}

// ---------- 📜 היסטוריית האימונים - מקום משלה (לפי בקשה מפורשת, 2026-12-05: "היסטוריה לאימונים במקום אחר... לראות כמה
// משקולות הרמתי אתמול או לפני שבוע, ולשכפל את זה באותה מידה להיום ולשנות את המשקל"): כל אימון עם התרגילים והסטים
// (משקל × חזרות), היום / אתמול / התאריך, חיפוש לפי תרגיל, ו"שכפול להיום" ----------
function wlHistDayLabel(dateStr) {
    const d = new Date(`${dateStr}T00:00:00`), now = new Date();
    now.setHours(0, 0, 0, 0);
    const diff = Math.round((now - d) / 86400000);
    const date = d.toLocaleDateString(currentLang, { weekday: 'short', day: 'numeric', month: 'short' });
    if (diff >= 0 && diff < 7) {
        try { const rel = new Intl.RelativeTimeFormat(currentLang, { numeric: 'auto' }).format(-diff, 'day'); return `${rel} · ${date}`; } catch {}
    }
    return date;
}
// 📜 כל האימונים (בקשתה 2026-12-14: "שתהיה היסטוריה להכל"): גם ריצה, שחייה וכל אימון שנרשם בלי תרגילים, בלי הגבלת כמות
async function wlLoadAll() {
    if (!supabaseClient || !currentUserId) return [];
    const { data } = await fetchAllRows(supabaseClient.from('sport_sessions').select('id, session_date, created_at, sets, sport_type, custom_type_name, duration_minutes, distance_km, notes')
        .eq('user_id', currentUserId).order('session_date', { ascending: false }).order('created_at', { ascending: false }));
    return data || [];
}
function wlSessName(r) {
    const n = typeof sportTypeLabel === 'function' ? sportTypeLabel(r) : (r.custom_type_name || '');
    return String((typeof splitLeadingEmoji === 'function' ? splitLeadingEmoji(n, '')[1] : n) || n || t('wl_default_name')).trim();
}
function wlSessMeta(r) {
    return [r.duration_minutes ? `${r.duration_minutes} ${t('sport_minutes_unit')}` : '', r.distance_km ? `${wlFmtNum(r.distance_km)} ${t('sport_km_unit')}` : ''].filter(Boolean);
}
const WL_HIST_PAGE = 40;
async function wlOpenHistory() {
    const pop = wlPop(`<h3>${wlEsc(t('wl_hist_title'))}</h3>
        <input type="search" class="wl-pick-search" id="wl-hist-search" placeholder="${wlEsc(t('wl_hist_search_ph'))}" aria-label="${wlEsc(t('wl_hist_search_ph'))}" autocomplete="off">
        <div class="wl-hist-list" id="wl-hist-list"><p class="wl-empty">…</p></div>
        <div class="wl-hist-foot">
            <button type="button" class="btn-primary" data-hist-pdf disabled>${WL_PDF_SVG}<span>${wlEsc(t('wl_pdf_btn'))}</span></button>
            <button type="button" class="btn-clear-specific" data-pop-close>${wlEsc(t('close_btn'))}</button>
        </div>`, 'is-picker is-hist');
    const hist = await wlLoadAll();
    const list = pop.querySelector('#wl-hist-list'), search = pop.querySelector('#wl-hist-search'), pdfBtn = pop.querySelector('[data-hist-pdf]');
    pdfBtn.disabled = !hist.length;
    let shown = WL_HIST_PAGE, total = 0;
    const draw = () => {
        const q = wlNorm(search.value);
        const rows = hist.filter(r => !q || wlNorm(wlSessName(r)).includes(q) || wlExOnly(r.sets).some(e => wlNorm(wlExName(e)).includes(q)));
        total = rows.length;
        list.innerHTML = rows.length ? rows.slice(0, shown).map(r => {
            const warm = wlWarmOf(r.sets), exs = wlExOnly(r.sets);
            const lis = wlWarmLi(warm, 'pre') + exs.map(e => wlSumLi(e, q && wlNorm(wlExName(e)).includes(q) ? 'is-hit' : '')).join('') + wlWarmLi(warm, 'post');
            return `<section class="wl-hist-card">
                <div class="wl-hist-head"><b>${wlEsc(wlSessName(r))}</b><span>${[wlHistDayLabel(r.session_date), ...wlSessMeta(r)].map(x => `<bdi>${wlEsc(x)}</bdi>`).join(' · ')}</span></div>
                ${lis ? `<ul class="wl-sum-list">${lis}</ul>` : ''}
                ${exs.length ? `<button type="button" class="wl-hist-copy" data-copy="${wlEsc(r.id)}">↺ ${wlEsc(t('wl_hist_copy'))}</button>` : ''}
            </section>`;
        }).join('') : `<p class="wl-empty">${wlEsc(t(hist.length ? 'wl_hist_none_found' : 'wl_hist_empty'))}</p>`;
    };
    // עוד אימונים נטענים לבד כשמגיעים לסוף הרשימה
    list.addEventListener('scroll', () => { if (shown < total && list.scrollTop + list.clientHeight > list.scrollHeight - 300) { shown += WL_HIST_PAGE; draw(); } }, { passive: true });
    pop.addEventListener('click', e => {
        if (e.target.closest('[data-hist-pdf]')) { wlOpenPdf(hist); return; }
        const c = e.target.closest('[data-copy]');
        if (!c) return;
        pop.remove();
        wlAgain(c.dataset.copy);
    });
    search.addEventListener('input', () => { shown = WL_HIST_PAGE; draw(); });
    draw();
}

// ---------- 📄 ההיסטוריה כ-PDF (בקשתה 2026-12-14): מתג "הכל" מוריד את הכל; כשהוא כבוי בוחרים שנים / חודשים / מתאריך עד תאריך,
// ואילו אימונים ----------
const WL_PDF_SVG = '<svg class="wl-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M5 19h14"/></svg>';
const WL_CAL_SVG = '<svg class="date-picker-field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"></rect><line x1="3" y1="10" x2="21" y2="10"></line><line x1="8" y1="3" x2="8" y2="7"></line><line x1="16" y1="3" x2="16" y2="7"></line></svg>';
function wlMonthName(m) { return new Date(2026, m - 1, 1).toLocaleDateString(currentLang, { month: 'long' }); }
function wlOpenPdf(hist) {
    if (!hist.length) return;
    const years = [...new Set(hist.map(r => r.session_date.slice(0, 4)))].sort().reverse();
    const count = new Map();
    hist.forEach(r => { const n = wlSessName(r); count.set(n, (count.get(n) || 0) + 1); });
    const names = [...count.keys()].sort((a, b) => count.get(b) - count.get(a) || a.localeCompare(b));
    const s = { all: true, mode: 'year', years: new Set([years[0]]), my: years[0], months: new Set([hist[0].session_date.slice(0, 7)]),
        from: hist[hist.length - 1].session_date, to: getLocalDateString(), names: new Set() };
    const pop = wlPop(`<h3>${wlEsc(t('wl_hist_title'))} · PDF</h3>
        <label class="settings-toggle-row wl-pdf-all"><span>${wlEsc(t('rcp_f_all'))}</span><span class="switch"><input type="checkbox" id="wl-pdf-all" checked><span class="switch-slider"></span></span></label>
        <div class="wl-pdf-opts hidden" id="wl-pdf-opts"></div>
        <p class="wl-pdf-n" id="wl-pdf-n" aria-live="polite"></p>
        <div class="action-buttons-wrap is-stacked">
            <button type="button" class="btn-primary" data-pdf-go>${wlEsc(t('wl_pdf_btn'))}</button>
            <button type="button" class="btn-clear-specific" data-pop-close>${wlEsc(t('close_btn'))}</button>
        </div>`, 'is-scan is-pdf');
    const box = pop.querySelector('#wl-pdf-opts');
    const rows = () => hist.filter(r => {
        if (s.all) return true;
        const d = r.session_date;
        const inTime = s.mode === 'year' ? s.years.has(d.slice(0, 4)) : s.mode === 'month' ? s.months.has(d.slice(0, 7)) : (d >= (s.from < s.to ? s.from : s.to) && d <= (s.from < s.to ? s.to : s.from));
        return inTime && (!s.names.size || s.names.has(wlSessName(r)));
    });
    const chip = (attr, val, label, on) => `<button type="button" class="wl-chip${on ? ' is-on' : ''}" data-${attr}="${wlEsc(val)}" aria-pressed="${!!on}"><bdi>${wlEsc(label)}</bdi></button>`;
    const field = k => `<div class="rcp-field"><span class="rcp-label" id="wl-pdf-${k}-label">${wlEsc(t('rcp_' + k))}</span>
        <button type="button" class="date-picker-field-trigger" aria-labelledby="wl-pdf-${k}-label wl-pdf-${k}-display" data-date="wl-pdf-${k}">${WL_CAL_SVG}<span id="wl-pdf-${k}-display" data-placeholder=""></span></button>
        <input type="date" id="wl-pdf-${k}" class="date-picker-hidden-input" value="${wlEsc(s[k])}"></div>`;
    const draw = () => {
        box.classList.toggle('hidden', s.all);
        if (!s.all) {
            const has = new Set(hist.filter(r => r.session_date.startsWith(s.my)).map(r => Number(r.session_date.slice(5, 7))));
            box.innerHTML = `<span class="wl-label">${wlEsc(t('rcp_period'))}</span>
                <div class="wl-seg">${chip('mode', 'year', t('rcp_period_year'), s.mode === 'year')}${chip('mode', 'month', t('calv_view_month'), s.mode === 'month')}${chip('mode', 'range', t('rcp_period_range'), s.mode === 'range')}</div>
                ${s.mode === 'year' ? `<div class="wl-pick-groups is-sub">${years.map(y => chip('year', y, y, s.years.has(y))).join('')}</div>` : ''}
                ${s.mode === 'month' ? `${years.length > 1 ? `<div class="wl-pick-groups is-sub">${years.map(y => chip('my', y, y, s.my === y)).join('')}</div>` : ''}
                    <div class="wl-pick-groups is-sub">${[...has].sort((a, b) => a - b).map(m => { const k = `${s.my}-${String(m).padStart(2, '0')}`; return chip('month', k, wlMonthName(m), s.months.has(k)); }).join('')}</div>` : ''}
                ${s.mode === 'range' ? `<div class="rcp-two">${field('from')}${field('to')}</div>` : ''}
                <span class="wl-label">${wlEsc(t('wl_pdf_which'))}</span>
                <div class="wl-pick-groups">${chip('name', '', t('rcp_f_all'), !s.names.size)}${names.map(n => chip('name', n, n, s.names.has(n))).join('')}</div>`;
            if (s.mode === 'range') ['from', 'to'].forEach(k => { updateDateFieldDisplay('wl-pdf-' + k); box.querySelector('#wl-pdf-' + k).addEventListener('change', e => { if (e.target.value) s[k] = e.target.value; draw(); }); });
        }
        const n = rows().length;
        pop.querySelector('#wl-pdf-n').textContent = n ? t('wl_pdf_n').replace('{n}', wlFmtNum(n)) : t('wl_pdf_none');
        pop.querySelector('[data-pdf-go]').disabled = !n;
    };
    const flip = (set, v) => { if (set.has(v)) set.delete(v); else set.add(v); };
    pop.querySelector('#wl-pdf-all').addEventListener('change', e => { s.all = e.target.checked; draw(); });
    pop.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        const d = b.dataset;
        if ('mode' in d) s.mode = d.mode;
        else if ('year' in d) flip(s.years, d.year);
        else if ('my' in d) s.my = d.my;
        else if ('month' in d) flip(s.months, d.month);
        else if ('name' in d) { if (d.name) flip(s.names, d.name); else s.names.clear(); }
        else if ('date' in d) { openDateFieldPicker(d.date); return; }
        else if ('pdfGo' in d) { wlPrintHistory(rows(), s); return; }
        else return;
        draw();
    });
    draw();
}
// מה נבחר, במילים - לשורה שמתחת לכותרת של ה-PDF
function wlPdfPeriod(s, rows) {
    const long = d => { const [y, m, dd] = d.split('-').map(Number); return new Date(y, m - 1, dd).toLocaleDateString(currentLang, { day: 'numeric', month: 'short', year: 'numeric' }); };
    if (s.all || s.mode === 'range') {
        const a = s.all ? rows[rows.length - 1].session_date : (s.from < s.to ? s.from : s.to), b = s.all ? rows[0].session_date : (s.from < s.to ? s.to : s.from);
        return a === b ? long(a) : `${long(a)} – ${long(b)}`;
    }
    if (s.mode === 'year') return [...s.years].sort().join(', ');
    return [...s.months].sort().map(k => formatMonthLabel(k)).join(', ');
}
function wlPrintHistory(rows, s) {
    if (!rows.length || typeof scPrintPage !== 'function') return;
    const unit = wlUnitLabel();
    const bdi = list => list.map(x => `<bdi>${wlEsc(x)}</bdi>`).join(' · ');
    const not = wlEsc(t('wl_not_done'));
    const warmTr = (w, k) => (w ? `<tr class="${w.done ? '' : 'miss'}"><td>${wlEsc(t(k === 'pre' ? 'wl_warm_pre' : 'wl_warm_post'))}</td><td><bdi>${wlEsc(wlWarmText(w))}</bdi>${w.done ? '' : ` – ${not}`}</td></tr>` : '');
    let month = '';
    const body = rows.map(r => {
        const mk = r.session_date.slice(0, 7);
        const head = mk !== month ? `<h2>${wlEsc(formatMonthLabel(mk))}</h2>` : '';
        month = mk;
        const [y, m, d] = r.session_date.split('-').map(Number);
        const date = new Date(y, m - 1, d).toLocaleDateString(currentLang, { weekday: 'long', day: 'numeric', month: 'long' });
        const warm = wlWarmOf(r.sets);
        const trs = warmTr(warm.pre, 'pre') + wlExOnly(r.sets).map(e => {
            const info = wlInfoOf(e);
            const p = wlExParts(e, st => (info && info.timed ? `${st.s || 0}″` : st.w ? `${wlToShow(st.w)} ${unit} × ${st.r || 0}` : String(st.r || 0)));
            return `<tr class="${p.done.length ? '' : 'miss'}"><td>${wlEsc(wlExName(e))}</td><td>${p.done.length ? bdi(p.done) + (p.miss.length ? `<div class="no">${not}: ${bdi(p.miss)}</div>` : '') : not}</td></tr>`;
        }).join('') + warmTr(warm.post, 'post');
        return `${head}<section class="wk"><div class="hd"><b>${wlEsc(wlSessName(r))}</b><span>${bdi([date, ...wlSessMeta(r)])}</span></div>${trs ? `<table>${trs}</table>` : ''}${r.notes ? `<p class="nt">${wlEsc(r.notes)}</p>` : ''}</section>`;
    }).join('');
    const which = s.all || !s.names.size ? '' : [...s.names].join(', ');
    scPrintPage(() => ({
        title: t('wl_hist_title'),
        sub: [wlPdfPeriod(s, rows), which, t('wl_pdf_n').replace('{n}', wlFmtNum(rows.length))].filter(Boolean).join(' · '),
        body,
        css: `.wk { border: 1px solid #eadff5; border-radius: 12px; padding: 10px 14px; margin: 0 0 10px; break-inside: avoid; }
            .wk .hd { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 2px 14px; }
            .wk .hd b { color: #3a2e4d; overflow-wrap: anywhere; } .wk .hd span { color: #8a8399; font-size: 0.86rem; }
            .wk table { margin-top: 6px; font-size: 0.9rem; } .wk td { border-bottom: 1px solid #f3ecfa; padding: 5px 4px; overflow-wrap: anywhere; } .wk td:first-child { width: 38%; font-weight: 600; }
            .wk tr:last-child td { border-bottom: none; } .wk .miss td, .wk .no { color: #a79fb5; font-weight: 400; } .wk .nt { margin: 6px 0 0; color: #6b6478; font-size: 0.86rem; }`,
    }));
}

// 🎬 סרטון לכל תרגיל (בקשתה 2026-12-25: "שליד כל תרגיל יהיה אפשרות לסרטון וידאו שהמשתמש יצלם פעם אחת ויסביר איך עושים אותו"):
// מצלמים פעם אחת, עד 2 דקות (בקשתה: "תעשה עד 2 דק שיהיה הפרש") - בתוך האפליקציה, באיכות שלא מנפחת את הקובץ (בערך 12MB
// לדקה) - או בוחרים סרטון מהטלפון (ארוך / גדול מדי - חלון שמסביר איך לקצר בגלריה, או לצלם כאן).
// הסרטון שייך לתרגיל ולא לאימון, אז הוא מופיע בכל אימון שיש בו את התרגיל. נשמר בענן בתיקייה של המשתמש
// (exercise-videos/<user>/<תרגיל>.mp4) ורק הוא רואה אותו (קישור זמני לצפייה)
const WLV_BUCKET = 'exercise-videos';
const WLV_MAX_S = 120;
const WLV_MAX_MB = 50;
const WLV_PLAY = '<svg class="wl-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.2v13.6L19 12z" fill="currentColor"/></svg>';
const WLV_CAM = '<svg class="wl-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="2.5" y="6" width="13.5" height="12" rx="3"/><path d="M16 10.5l5.5-3.2v9.4L16 13.5z"/></svg>';
const WLV_PICK = '<svg class="wl-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M10 9.5v5l4-2.5z" fill="currentColor"/></svg>';
const WLV_SAVE = '<svg class="wl-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 4v11"/><path d="M7.5 10.5L12 15l4.5-4.5"/><path d="M5 19h14"/></svg>';
const WLV_FLIP = '<svg class="wl-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5"/><path d="M20 4v4.5h-4.5"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5"/><path d="M4 20v-4.5h4.5"/></svg>';
let wlvFiles = null, wlvUid = null, wlvLoadP = null, wlvDemo = false;
const wlvUrls = {};
// פתוח לכולם (מחיקת חשבון מוחקת גם את הסרטונים - delete-account, USER_PHOTO_BUCKETS). כאן נשאר מקום אחד לכבות
function wlvOn() { return true; }
function wlvSlug(ex) {
    if (ex.key) return 'k-' + String(ex.key).replace(/[^a-z0-9_]/gi, '');
    let h = 2166136261;
    for (const ch of String(ex.name || '').trim().toLowerCase()) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; }
    return 'c-' + h.toString(36);
}
function wlvLoad(force) {
    if (!wlvOn() || typeof supabaseClient === 'undefined' || !supabaseClient || !currentUserId) return Promise.resolve(null);
    if (wlvFiles && wlvUid === currentUserId && !force) return Promise.resolve(wlvFiles);
    if (wlvLoadP) return wlvLoadP;
    const uid = currentUserId;
    wlvLoadP = supabaseClient.storage.from(WLV_BUCKET).list(uid, { limit: 1000 }).then(({ data, error }) => {
        if (error) return null;
        const m = {};
        (data || []).forEach(f => { if (f && f.name && !f.name.startsWith('.')) m[f.name.replace(/\.[a-z0-9]+$/i, '')] = f.name; });
        wlvFiles = m; wlvUid = uid;
        return m;
    }, () => null).finally(() => { wlvLoadP = null; });
    return wlvLoadP;
}
function wlvFile(ex) { return wlvFiles && wlvUid === currentUserId ? wlvFiles[wlvSlug(ex)] || null : null; }
function wlvHas(ex) { return wlvDemo ? ex.key === 'squat' : !!wlvFile(ex); }
// הכפתור בראש התרגיל: עם סרטון - ריבוע צבעוני עם משולש; בלי - מסגרת עם מצלמה
function wlvBtn(ex, i) {
    if (!wlvOn()) return '';
    const has = wlvHas(ex);
    return `<button type="button" class="wl-vid${has ? ' has' : ''}" data-wl="vid" data-i="${i}" aria-label="${wlEsc(t('wlv_label') + ': ' + wlExName(ex))}">${has ? WLV_PLAY : WLV_CAM}</button>`;
}
function wlvCanRecord() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== 'undefined'); }
async function wlvOpen(ex) {
    if (!wlvOn() || !ex) return;
    if (!wlvFiles) await wlvLoad();
    if (wlvHas(ex)) wlvPlay(ex); else wlvAsk(ex);
}
function wlvAsk(ex) {
    const pop = wlPop(`<h3>${wlEsc(wlExName(ex))}</h3>
        <div class="wlv-acts">
            <button type="button" class="btn-primary" data-v="rec">${WLV_CAM}<span>${wlEsc(t('wlv_record'))}</span></button>
            <button type="button" class="btn-secondary" data-v="pick">${WLV_PICK}<span>${wlEsc(t('wlv_pick'))}</span></button>
        </div>
        <button type="button" class="btn-clear-specific" data-pop-close>${wlEsc(t('close_btn'))}</button>`, 'wlv-pop');
    pop.addEventListener('click', e => {
        const b = e.target.closest('[data-v]');
        if (!b) return;
        pop.remove();
        // הבחירה מהטלפון חייבת לקרות מיד בנגיעה (אחרת הדפדפן חוסם) - גם כשאין צילום בתוך האפליקציה
        if (b.dataset.v === 'rec' && wlvCanRecord()) wlvStudio(ex); else wlvPickFile(ex);
    });
}
function wlvPickFile(ex) {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'video/*';
    inp.addEventListener('change', async () => {
        const f = inp.files && inp.files[0];
        if (!f) return;
        if (!/^video\//.test(f.type || '') && !/\.(mp4|m4v|mov|webm|3gp)$/i.test(f.name || '')) { showAppToast(t('wlv_err'), 'error'); return; }
        if (f.size > WLV_MAX_MB * 1048576) { wlvTooPop(ex, 'big'); return; }
        const dur = await wlvDuration(f);
        if (dur > WLV_MAX_S + 1.5) { wlvTooPop(ex, 'long'); return; }
        wlvStudio(ex, f);
    });
    inp.click();
}
// סרטון מהטלפון ארוך מ-2 דקות / גדול מדי: איך לקצר בגלריה, ומיד "לצלם כאן" (יוצא קטן) או "לבחור שוב"
function wlvTooPop(ex, kind) {
    const long = kind === 'long';
    const pop = wlPop(`<h3>${wlEsc(t(long ? 'wlv_too_long' : 'wlv_too_big'))}</h3>
        <p class="wlv-why">${wlEsc(t(long ? 'wlv_long_text' : 'wlv_big_text'))}</p>
        <div class="wlv-acts">
            ${wlvCanRecord() ? `<button type="button" class="btn-primary" data-v="rec">${WLV_CAM}<span>${wlEsc(t('wlv_record'))}</span></button>` : ''}
            <button type="button" class="btn-secondary" data-v="pick">${WLV_PICK}<span>${wlEsc(t('wlv_pick_again'))}</span></button>
        </div>
        <button type="button" class="btn-clear-specific" data-pop-close>${wlEsc(t('close_btn'))}</button>`, 'wlv-pop');
    pop.addEventListener('click', e => {
        const b = e.target.closest('[data-v]');
        if (!b) return;
        pop.remove();
        if (b.dataset.v === 'rec') wlvStudio(ex); else wlvPickFile(ex);
    });
}
// כמה זמן הסרטון (0 = לא ידוע - אז רק הגודל שומר)
function wlvDuration(blob) {
    return new Promise(res => {
        const v = document.createElement('video');
        const url = URL.createObjectURL(blob);
        let over = false;
        const done = d => { if (over) return; over = true; URL.revokeObjectURL(url); v.removeAttribute('src'); res(Number.isFinite(d) ? d : 0); };
        v.preload = 'metadata';
        v.muted = true;
        v.onloadedmetadata = () => {
            if (v.duration !== Infinity) { done(v.duration || 0); return; }
            v.ontimeupdate = () => { v.ontimeupdate = null; done(v.duration); };
            v.currentTime = 1e7;
        };
        v.onerror = () => done(0);
        setTimeout(() => done(0), 8000);
        v.src = url;
    });
}
function wlvMime() {
    const list = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    return list.find(m => { try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; } }) || '';
}
const wlvClock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let wlvSt = null;   // { ov, stream, rec, chunks, t0, timer, facing, blob, url, ex }
function wlvStopStream() {
    if (!wlvSt) return;
    clearInterval(wlvSt.timer);
    if (wlvSt.rec && wlvSt.rec.state !== 'inactive') { wlvSt.rec.onstop = null; try { wlvSt.rec.stop(); } catch (e) { /* */ } }
    if (wlvSt.stream) wlvSt.stream.getTracks().forEach(tr => tr.stop());
    wlvSt.stream = null; wlvSt.rec = null;
}
function wlvClose() {
    wlvStopStream();
    if (wlvSt && wlvSt.url) URL.revokeObjectURL(wlvSt.url);
    if (wlvSt && wlvSt.ov) wlvSt.ov.remove();
    wlvSt = null;
    document.removeEventListener('visibilitychange', wlvOnHide);
}
function wlvOnHide() { if (document.hidden && wlvSt && wlvSt.rec && wlvSt.rec.state === 'recording') wlvSt.rec.stop(); }
// 🎥 מסך הצילום והתצוגה: blob = סרטון שנבחר מהטלפון (ישר לתצוגה), בלי = מצלמה
function wlvStudio(ex, blob) {
    if (wlvSt) wlvClose();
    const ov = document.createElement('div');
    ov.className = 'wlv-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', wlExName(ex));
    ov.innerHTML = `<div class="wlv-stage"><video class="wlv-live" playsinline muted autoplay></video><video class="wlv-play hidden" playsinline controls></video></div>
        <div class="wlv-top">
            <button type="button" class="wlv-x" data-v="close" aria-label="${wlEsc(t('close_btn'))}">✕</button>
            <b class="wlv-name">${wlEsc(wlExName(ex))}</b>
            <button type="button" class="wlv-flip" data-v="flip" aria-label="${wlEsc(t('wlv_flip'))}">${WLV_FLIP}</button>
        </div>
        <div class="wlv-bottom">
            <span class="wlv-time"><bdi>0:00 / ${wlvClock(WLV_MAX_S)}</bdi></span>
            <button type="button" class="wlv-rec" data-v="rec" aria-label="${wlEsc(t('wlv_start'))}"><i></i></button>
            <div class="wlv-after hidden">
                <button type="button" class="btn-secondary" data-v="again">${wlEsc(t(blob ? 'wlv_pick' : 'wlv_retake'))}</button>
                <button type="button" class="btn-primary" data-v="save">${wlEsc(t('save_generic'))}</button>
            </div>
        </div>
        <i class="wlv-bar" aria-hidden="true"></i>`;
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    wlvSt = { ov, ex, facing: 'user', chunks: [] };
    document.addEventListener('visibilitychange', wlvOnHide);
    ov.addEventListener('click', e => {
        const b = e.target.closest('[data-v]');
        if (!b || !wlvSt) return;
        const v = b.dataset.v;
        if (v === 'close') { wlvClose(); return; }
        if (v === 'flip') { wlvSt.facing = wlvSt.facing === 'user' ? 'environment' : 'user'; wlvCamera(); return; }
        if (v === 'rec') { if (wlvSt.rec && wlvSt.rec.state === 'recording') wlvSt.rec.stop(); else wlvStartRec(); return; }
        if (v === 'again') { if (blob) { wlvClose(); wlvPickFile(ex); } else wlvCamera(); return; }
        if (v === 'save') wlvSave(b);
    });
    if (blob) wlvShowTake(blob); else wlvCamera();
}
async function wlvCamera() {
    const st = wlvSt;
    if (!st) return;
    wlvStopStream();
    if (st.url) { URL.revokeObjectURL(st.url); st.url = null; }
    st.blob = null;
    const ov = st.ov;
    ov.classList.remove('is-take', 'is-rec');
    ov.querySelector('.wlv-play').classList.add('hidden');
    ov.querySelector('.wlv-play').removeAttribute('src');
    ov.querySelector('.wlv-after').classList.add('hidden');
    ov.querySelector('.wlv-rec').classList.remove('hidden');
    ov.querySelector('.wlv-time bdi').textContent = `0:00 / ${wlvClock(WLV_MAX_S)}`;
    ov.querySelector('.wlv-bar').style.width = '0';
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: st.facing, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } },
            audio: { echoCancellation: true, noiseSuppression: true },
        });
        if (wlvSt !== st) { stream.getTracks().forEach(tr => tr.stop()); return; }
        st.stream = stream;
        const live = ov.querySelector('.wlv-live');
        live.classList.remove('hidden');
        live.classList.toggle('is-mirror', st.facing === 'user');
        live.srcObject = stream;
        live.play().catch(() => {});
    } catch (e) {
        if (wlvSt !== st) return;
        wlvClose();
        showAppToast(t('wlv_cam_err'), 'error');
    }
}
function wlvStartRec() {
    const st = wlvSt;
    if (!st || !st.stream) return;
    const mime = wlvMime();
    let rec;
    try { rec = new MediaRecorder(st.stream, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: 1500000, audioBitsPerSecond: 64000 }); } catch (e) {
        try { rec = new MediaRecorder(st.stream); } catch (e2) { showAppToast(t('wlv_err'), 'error'); return; }
    }
    st.rec = rec;
    st.chunks = [];
    rec.ondataavailable = e => { if (e.data && e.data.size) st.chunks.push(e.data); };
    rec.onstop = () => {
        clearInterval(st.timer);
        const type = (rec.mimeType || mime || 'video/mp4').split(';')[0];
        const blob = new Blob(st.chunks, { type });
        if (st.stream) st.stream.getTracks().forEach(tr => tr.stop());
        st.stream = null; st.rec = null;
        if (wlvSt === st && blob.size) wlvShowTake(blob);
    };
    rec.start(1000);
    st.t0 = Date.now();
    st.ov.classList.add('is-rec');
    st.ov.querySelector('.wlv-rec').setAttribute('aria-label', t('wlv_stop'));
    const time = st.ov.querySelector('.wlv-time bdi'), bar = st.ov.querySelector('.wlv-bar');
    st.timer = setInterval(() => {
        const s = Math.min(WLV_MAX_S, (Date.now() - st.t0) / 1000);
        time.textContent = `${wlvClock(s)} / ${wlvClock(WLV_MAX_S)}`;
        bar.style.width = (s / WLV_MAX_S * 100) + '%';
        if (s >= WLV_MAX_S && rec.state === 'recording') rec.stop();
    }, 250);
}
function wlvShowTake(blob) {
    const st = wlvSt;
    if (!st) return;
    st.blob = blob;
    st.url = URL.createObjectURL(blob);
    const ov = st.ov;
    ov.classList.remove('is-rec');
    ov.classList.add('is-take');
    ov.querySelector('.wlv-rec').setAttribute('aria-label', t('wlv_start'));
    ov.querySelector('.wlv-live').classList.add('hidden');
    ov.querySelector('.wlv-rec').classList.add('hidden');
    ov.querySelector('.wlv-after').classList.remove('hidden');
    const play = ov.querySelector('.wlv-play');
    play.classList.remove('hidden');
    play.src = st.url;
}
async function wlvSave(btn) {
    const st = wlvSt;
    if (!st || !st.blob || btn.disabled) return;
    if (typeof supabaseClient === 'undefined' || !supabaseClient || !currentUserId) { showAppToast(t('error_not_connected'), 'error'); return; }
    if (st.blob.size > WLV_MAX_MB * 1048576) { showAppToast(t('wlv_too_big'), 'error'); return; }
    let type = (st.blob.type || 'video/mp4').split(';')[0];
    if (!/^video\/(mp4|webm|quicktime|3gpp)$/.test(type)) type = 'video/mp4';
    const ext = { 'video/webm': 'webm', 'video/quicktime': 'mov', 'video/3gpp': '3gp' }[type] || 'mp4';
    const ex = st.ex, slug = wlvSlug(ex), name = `${slug}.${ext}`, uid = currentUserId;
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = t('wlv_saving');
    st.ov.querySelectorAll('.wlv-after button').forEach(b => { b.disabled = true; });
    const { error } = await supabaseClient.storage.from(WLV_BUCKET).upload(`${uid}/${name}`, st.blob, { upsert: true, contentType: type, cacheControl: '3600' });
    if (error) {
        if (wlvSt === st) { st.ov.querySelectorAll('.wlv-after button').forEach(b => { b.disabled = false; }); btn.textContent = label; }
        showAppToast(t('wlv_err'), 'error');
        return;
    }
    // סרטון קודם בסוג אחר (mov ← mp4) - יוצא, שלא יישארו שניים לאותו תרגיל
    const old = wlvFile(ex);
    if (old && old !== name) supabaseClient.storage.from(WLV_BUCKET).remove([`${uid}/${old}`]).then(() => {}, () => {});
    if (wlvUid !== uid || !wlvFiles) { wlvFiles = {}; wlvUid = uid; }
    wlvFiles[slug] = name;
    delete wlvUrls[`${uid}/${name}`];
    wlvClose();
    showAppToast(t('wlv_saved'));
    wlRender();
}
async function wlvUrl(path) {
    const c = wlvUrls[path];
    if (c && Date.now() - c.at < 50 * 60000) return c.url;
    const { data, error } = await supabaseClient.storage.from(WLV_BUCKET).createSignedUrl(path, 3600);
    if (error || !data || !data.signedUrl) return null;
    wlvUrls[path] = { url: data.signedUrl, at: Date.now() };
    return data.signedUrl;
}
// ▶ צפייה: הסרטון בחלון, ואפשר להחליף או למחוק (מחיקה - בנגיעה שנייה)
async function wlvPlay(ex) {
    const file = wlvFile(ex);
    if (!file) { wlvAsk(ex); return; }
    const path = `${currentUserId}/${file}`;
    const pop = wlPop(`<h3>${wlEsc(wlExName(ex))}</h3>
        <div class="wlv-player"><video class="wlv-video" playsinline controls preload="metadata"></video></div>
        <a class="btn-secondary wlv-dl hidden" href="#" download>${WLV_SAVE}<span>${wlEsc(t('wlv_download'))}</span></a>
        <div class="wlv-row">
            <button type="button" class="btn-secondary" data-v="replace">${wlEsc(t('wlv_replace'))}</button>
            <button type="button" class="btn-secondary wlv-del" data-v="del">${wlEsc(t('wlv_delete'))}</button>
        </div>
        <button type="button" class="btn-clear-specific" data-pop-close>${wlEsc(t('close_btn'))}</button>`, 'wlv-pop');
    let sure = 0;
    pop.addEventListener('click', async e => {
        const b = e.target.closest('[data-v]');
        if (!b) return;
        if (b.dataset.v === 'replace') { pop.remove(); wlvAsk(ex); return; }
        if (b.dataset.v !== 'del' || b.disabled) return;
        if (!sure) { sure = setTimeout(() => { sure = 0; b.textContent = t('wlv_delete'); b.classList.remove('is-sure'); }, 4000); b.textContent = t('wlv_delete_sure'); b.classList.add('is-sure'); return; }
        clearTimeout(sure);
        b.disabled = true;
        const { error } = await supabaseClient.storage.from(WLV_BUCKET).remove([path]);
        if (error) { b.disabled = false; showAppToast(t('wlv_err'), 'error'); return; }
        if (wlvFiles) delete wlvFiles[wlvSlug(ex)];
        delete wlvUrls[path];
        pop.remove();
        showAppToast(t('wlv_deleted'));
        wlRender();
    });
    const url = await wlvUrl(path);
    const v = pop.querySelector('.wlv-video');
    if (!v || !pop.isConnected) return;
    if (!url) { pop.remove(); showAppToast(t('wlv_err'), 'error'); return; }
    v.src = url;
    // 📥 לשמור בטלפון (בקשתה: "שלפני שהוא יוכל להוריד את זה לנייד שלו") - קישור חתום שמוריד את הקובץ עצמו
    const dl = await wlvDlUrl(path, file);
    const a = pop.querySelector('.wlv-dl');
    if (dl && a && pop.isConnected) { a.href = dl; a.setAttribute('download', file); a.classList.remove('hidden'); }
}
async function wlvDlUrl(path, file) {
    const { data, error } = await supabaseClient.storage.from(WLV_BUCKET).createSignedUrl(path, 3600, { download: file });
    return error || !data ? null : data.signedUrl;
}
// 🗑️ מחיקת חשבון: אם יש סרטוני תרגילים - שורה בחלון האישור, ולכל סרטון קישור לשמירה בטלפון לפני המחיקה
async function wlvDeleteOffer() {
    const modal = document.getElementById('modal-delete-account-confirm');
    const sub = modal && modal.querySelector('.modal-subtitle');
    if (!sub) return;
    modal.querySelectorAll('.wlv-del-acct').forEach(x => x.remove());
    if (!wlvOn()) return;
    const files = await wlvLoad(true);
    const list = Object.entries(files || {});
    if (!list.length || !modal.classList.contains('open')) return;
    const names = {};
    try {
        const [hist, tpls] = await Promise.all([wlLoadHist(), wlLoadTpls()]);
        [...(hist || []).flatMap(r => wlExOnly(r.sets)), ...(tpls || []).flatMap(tp => wlExOnly(tp.exercises))].forEach(e => { if (e.key || e.name) names[wlvSlug(e)] = wlExName(e); });
    } catch (e) { /* בלי שמות - מספרים */ }
    const links = await Promise.all(list.map(async ([slug, file], k) => {
        const url = await wlvDlUrl(`${currentUserId}/${file}`, file);
        const name = names[slug] || (slug.startsWith('k-') ? wlExName({ key: slug.slice(2), name: '' }) : `${t('wlv_label')} ${k + 1}`);
        return url ? `<a class="wlv-dl-chip" href="${wlEsc(url)}" download="${wlEsc(file)}">${WLV_SAVE}<span>${wlEsc(name)}</span></a>` : '';
    }));
    if (!modal.classList.contains('open')) return;
    const box = document.createElement('div');
    box.className = 'wlv-del-acct';
    box.innerHTML = `<p>${wlEsc(t('wlv_del_acct').replace('{n}', list.length))}</p><div class="wlv-del-list">${links.join('')}</div>`;
    sub.after(box);
}

document.addEventListener('DOMContentLoaded', wlRenderCard);
if (document.readyState !== 'loading') wlRenderCard();
