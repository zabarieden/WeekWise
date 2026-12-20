// ===== New Me: החדר הסודי =====
// לפי בקשה מפורשת (2026-10-06): חדר פרטי בתוך New Me - "רק שלך, לא צריך לספר עליו לאף אחד".
// רואים קיר אחד בכל פעם (כמו משחקי חדר בריחה) וחצים מסובבים את החדר. כל אתגר שמסתיים = מפתח. עשרה שלבים
// (לפי בקשה מפורשת, 2026-10-11: "מצידי שיהיו רק עשר שלבי פתיחה... כל חדר שנפתח יש בו כבר הכל"): המפתח הראשון
// (✓ על ארוחה ב-3 ימים שונים) פותח את הדלת ואת כל החדר, ותשעה אתגרים פותחים את כל השאר - ר' ROOM_UNLOCKS.
// החדרים שמאחורי הדלתות במסדרון - ב-secret-places.js. ניצוץ (הבועה עם העיניים) גר בחדר.
// ברירת המחדל כהה ("לילה נעים"); "בוקר פסטל" ו"עליית גג" (נפתחת עם הסטודיו) - ב"לעצב את החדר".
// מנהלת המוצר (חשבון המפתחים) מקבלת כפתור מפתח בצד: כל לחיצה = "כאילו הסתיים אתגר", והפתיחה
// נראית בדיוק כמו אצל כולם (לפי בקשה מפורשת); "−" סוגר את האחרון כדי לראות את הפתיחה שוב.
// נשמר ב-new_me_room: אילו מפתחות כבר נחשפו, השיחה הראשונה עם ניצוץ, מראה החדר והשיא במשחק.

// מה פותח מה - 10 שלבים: 1 = הדלת וכל החדר (המחשב, המשחק, הפטיפון, הארון עם הספרייה, החתול והסטודיו);
// 2 = הגג (עם פנס המשאלות); 3 = המרפסת מול הים (עם הגשם); 4 = הגיטרה והיומן; 5 = חדר הנשימה (עם המקל בחול);
// 6 = שביל היער עם כל מה שבו והיוגה; 7 = המפל (עם בריכת המראה); 8 = הפתעה בגג - טלסקופ ותיבת אוצר; 9 = הטאבלט;
// 10 = בקבוק מגיע מהים עם המכתב מהעבר. n = כמה מפתחות צריך, וכל השורות של אותו n נפתחות יחד. place = המקום
// שבו נמצא הדבר החדש; wall = קיר בחדר הסודי; hatch = הפתח שבתקרה במסדרון; roof = על הגג; tool = כפתור בחדר.
// כשמשהו נפתח, חץ מוביל אליו (roomGuide) - לדבר הראשון בשלב החדש ביותר
const ROOM_UNLOCKS = [
    { n: 1, id: 'door', wall: 0 },
    { n: 1, id: 'computer', wall: 0 },
    { n: 1, id: 'game', wall: 2 },
    { n: 1, id: 'vinyl', wall: 2 },
    { n: 1, id: 'shelf', wall: 3 },
    { n: 2, id: 'roof', hatch: true },
    { n: 3, id: 'porch', place: 'porch' },
    { n: 4, id: 'music', place: 'music' },
    { n: 5, id: 'breath', place: 'breath' },
    { n: 6, id: 'outside', place: 'outside' },
    { n: 6, id: 'selfcare', place: 'outside' },
    { n: 6, id: 'yoga', place: 'yoga' },
    { n: 7, id: 'waterfall', place: 'waterfall' },
    { n: 8, id: 'telescope', roof: true },
    { n: 8, id: 'chest', roof: true },
    // הטאבלט במרפסת נמחק (לפי בקשה מפורשת, 2026-10-20: "למחוק את הטאבלט מהמרפסת... לגמרי לגמרי"), והבקבוק עלה למפתח 9;
    // מהמפתח ה-10 והלאה כל מפתח = כוכב בטלסקופ (בחירתה)
    { n: 9, id: 'bottle', place: 'porch' },
];
const ROOM_STAGES = 9;
const ROOM_STARTER_DAYS = 3;

const ROOM_WALLS = 4;
const ROOM_GAME_SECONDS = 60;
const ROOM_PUZZLE_PIECES = 12;
const ROOM_STYLES = {
    night: { wallA: '#22143a', wallB: '#3d2858', panelA: '#2b1a40', panelB: '#24152f', line: '#3b2752', trim: '#4a3266', ceil: '#120a1d', ceilLine: '#2a1a3a', floorA: '#3a2416', floorB: '#65412c', base: '#1a0f24', bg: '#140c1e' },
    pastel: { wallA: '#f7d3e3', wallB: '#eeb3cd', panelA: '#e59ec0', panelB: '#d98cb2', line: '#cf7fa8', trim: '#fbe4ee', ceil: '#fbe4ee', ceilLine: '#f3c6d8', floorA: '#d9b48a', floorB: '#c49668', base: '#f7cfe0', bg: '#f3dbe6' },
    attic: { wallA: '#5a3826', wallB: '#8a5a3c', panelA: '#4a2c1e', panelB: '#3e2418', line: '#2e1a10', trim: '#a87a50', ceil: '#2b1a12', ceilLine: '#4a2c1e', floorA: '#4a2c1e', floorB: '#6c442e', base: '#24150e', bg: '#24150e' },
};

const SR_KEY_SVG = '<svg class="sr-key-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="12" r="4.5" fill="currentColor"/><rect x="11" y="10.8" width="10" height="2.4" rx="1.2" fill="currentColor"/><rect x="17" y="12" width="2.2" height="4" rx="1" fill="currentColor"/><circle cx="8" cy="12" r="1.6" class="sr-key-hole"/></svg>';
const SR_KEY_OUTLINE_SVG = '<svg class="sr-key-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><circle cx="8" cy="12" r="4.5"/><path d="M12.5 12H21M18 12v3.5"/></svg>';
const SR_LOCK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';
const SR_CLOSE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const SR_CHEVRON = { next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>', prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>' };

let roomState = null;        // שורת new_me_room (או ברירת מחדל עד השמירה הראשונה)
let roomLoaded = false;
let roomWall = 0;
let roomGame = null;

function srEsc(s) { return escapeHtmlForReport(s == null ? '' : String(s)); }
function srFmt(n) { try { return Number(n).toLocaleString(currentLang); } catch { return String(n); } }
function srIsRtl() { return document.documentElement.dir === 'rtl'; }
function srStage() { return document.querySelector('#sr-overlay .sr-stage'); }
function srIsOpen() { return !!document.getElementById('sr-overlay'); }

// ---------- מפתחות ----------
// roomLadderAt = the key ladder itself. roomUnlockAt also asks the world map (her pick 7א, 2026-12-18): a place the map opened
// (good days, and for a gate its challenges - wmOpensApp) is open with no keys at all; what keys opened stays open
function roomLadderAt(id) { const u = ROOM_UNLOCKS.find(x => x.id === id); return u ? u.n : Infinity; }
function roomMapOpened(id) { return typeof wmOpensApp === 'function' && wmOpensApp(id); }
// חשבון הפיתוח עם "הכול פתוח" (devOpenAll) - הכול פתוח בלי מפתחות, תצוגה בלבד
function roomUnlockAt(id) { return (typeof devOpenAll === 'function' && devOpenAll()) || roomMapOpened(id) ? 0 : roomLadderAt(id); }
function roomIsUnlocked(id) { return roomKeys() >= roomUnlockAt(id); }
// האתגר הקטן הראשון: ימים שונים עם ✓ על ארוחה (מתוך סיכומי המסע של New Me)
function roomStarterDays() {
    const stats = typeof nmStats !== 'undefined' && Array.isArray(nmStats) ? nmStats : [];
    return Math.min(ROOM_STARTER_DAYS, stats.filter(r => Number(r.checks) > 0).length);
}
function roomRealKeys() {
    const starter = roomStarterDays() >= ROOM_STARTER_DAYS ? 1 : 0;
    return starter + (typeof nmChDoneCount === 'function' ? nmChDoneCount() : 0);
}
function roomIsDev() { return typeof isDevSuperuserAccount !== 'undefined' && !!isDevSuperuserAccount; }
function roomDevStoreKey() { return `weekwise_room_dev_keys_${currentUserId}`; }
// המפתחות של כפתור ה-PM נשמרים בחשבון (new_me_room.dev_keys) - אותו מספר בכל מכשיר. לפני כן נשמרו
// רק במכשיר, ובמכשיר אחר הדלת חזרה להיות נעולה; null = עוד לא נשמר → מה שיש במכשיר (ומועבר לחשבון ב-roomLoad)
function roomDevLocalDelta() {
    try { return parseInt(localStorage.getItem(roomDevStoreKey()), 10) || 0; } catch { return 0; }
}
function roomDevDelta() {
    if (!roomIsDev()) return 0;
    if (roomState && roomState.dev_keys != null) return parseInt(roomState.dev_keys, 10) || 0;
    return roomDevLocalDelta();
}
async function roomSetDevDelta(n) {
    try { localStorage.setItem(roomDevStoreKey(), String(n)); } catch {}
    await roomSave({ dev_keys: n });
}
function roomKeys() { return Math.max(0, roomRealKeys() + roomDevDelta()); }
// נכנסים לחדר: מפתח אחד לפחות, או "הכול פתוח" של חשבון הפיתוח
function roomCanEnter() { return roomKeys() >= 1 || (typeof devOpenAll === 'function' && devOpenAll()); }
function roomNextUnlock(keys) { return (typeof devOpenAll === 'function' && devOpenAll()) ? null : ROOM_UNLOCKS.find(u => u.n > keys && !roomMapOpened(u.id)) || null; }
function roomItemName(id) { return t('room_item_' + id); }
function roomKeysLeftText(left) { return left === 1 ? t('room_keys_left_one') : t('room_keys_left_many').replace('{n}', srFmt(left)); }

async function roomLoad() {
    if (!supabaseClient || !currentUserId) return;
    const { data } = await supabaseClient.from('new_me_room').select('*').eq('user_id', currentUserId).maybeSingle();
    // אין עדיין חדר בחשבון = מתחילים מההתחלה: גם מה שנשמר רק במכשיר (מפתחות ה-PM, המחשב, ההעדפות של המקומות) נמחק
    if (!data) { try { [roomDevStoreKey(), pcStoreKey(), typeof srpPrefKey === 'function' ? srpPrefKey() : ''].filter(Boolean).forEach(k => localStorage.removeItem(k)); } catch {} }
    roomState = data || { keys_seen: 0, style: 'night', wall_color: null, life_score: null, next_step: null, game_best: 0 };
    roomLoaded = true;
    // המשאלות - כדי שהצנצנת על המדף תראה פתק לכל משאלה (ר' srShelfJarSvg)
    if (typeof roomFetchWishes === 'function') await roomFetchWishes();
    // 📔 היומן בתפריט הראשי (ר' nmDiaryInMenu): מה שבחשבון גובר - גם במכשיר הזה
    if (data && typeof nmDiaryMenuKey === 'function') { try { if (data.diary_in_menu) localStorage.setItem(nmDiaryMenuKey(), '1'); else localStorage.removeItem(nmDiaryMenuKey()); } catch {} }
    if (typeof updateDiaryMenuItem === 'function') updateDiaryMenuItem();
    if (roomIsDev() && roomState.dev_keys == null) {
        const local = roomDevLocalDelta();
        if (local) roomSave({ dev_keys: local });
    }
    // מתנת חדר שלא הגיעה לשרת בפעם הקודמת (בלי חיבור)
    setTimeout(() => { roomRetryGifts().catch(() => {}); }, 1500);
}

async function roomSave(fields) {
    if (!roomState) roomState = { keys_seen: 0, style: 'night' };
    Object.assign(roomState, fields);
    if (!supabaseClient || !currentUserId) return false;
    const { error } = await supabaseClient.from('new_me_room').upsert({ user_id: currentUserId, ...fields, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    return !error;
}

// אחרי כל שינוי במפתחות: המסדרון של New Me (לוח המפתחות והדלת), הקיר הפתוח, וכפתור המפתח של מנהלת המוצר
function roomAfterKeysChange() {
    const sec = document.getElementById('new-me-section');
    if (sec && sec.classList.contains('active-tab') && typeof nmView !== 'undefined' && nmView === 'home' && nmProfile && !nmQuiz) {
        if (document.querySelector('#new-me-root .nmh')) nmRenderView(nmRoot());
    }
    if (srIsOpen()) srRenderWall();
    roomRenderDevKeys();
    // 🎮 הכפתורים הקבועים (מפתחות) והדמות (Me) - אם גדלה, המהפך
    if (typeof nmgRenderHud === 'function') { nmgRenderHud(); nmgCheckEvolve(); }
}

// מפתח חדש (או כמה) שעוד לא נחשף - חגיגת מפתח, ומשם ישר למה שנפתח. reason = 'meal' כשזה אחרי ✓ על ארוחה
let roomKeysChecking = false;
async function roomCheckNewKeys(reason) {
    if (typeof hasNewMe === 'undefined' || !hasNewMe || typeof nmProfile === 'undefined' || !nmProfile) return;
    if (roomKeysChecking) return;
    roomKeysChecking = true;
    try {
        if (!roomLoaded) await roomLoad();
        else await roomRefreshSeen();
        if (!roomState) return;
        const keys = roomKeys();
        const seen = Number(roomState.keys_seen) || 0;
        if (keys <= seen || document.querySelector('.sr-reveal')) return;
        roomShowKeyReveal(seen, keys, reason);
    } finally { roomKeysChecking = false; }
}
// מכשיר אחר אולי כבר הראה את המפתח (ושמר) - לפי בקשה מפורשת (2026-10-18): החגיגה הופיעה פעמיים. לוקחים מהחשבון
// כמה מפתחות כבר נחשפו, ואת מפתחות ה-PM
async function roomRefreshSeen() {
    if (!supabaseClient || !currentUserId || !roomState) return;
    const { data } = await supabaseClient.from('new_me_room').select('keys_seen, dev_keys').eq('user_id', currentUserId).maybeSingle();
    if (!data) return;
    if ((Number(data.keys_seen) || 0) > (Number(roomState.keys_seen) || 0)) roomState.keys_seen = data.keys_seen;
    if (data.dev_keys != null) roomState.dev_keys = data.dev_keys;
}

// ---------- חץ שמוביל למה שנפתח ----------
// לפי בקשה מפורשת (2026-10-09, במקום מפת הבית): "ברגע שמשהו נפתח - פשוט תוליך את המשתמש עם חץ לאן שצריך".
// אחרי חגיגת המפתח חוזרים למסדרון, וחץ מראה לאן ללכת - לדלת של המקום, לפתח שבתקרה או לחדר הסודי; בפנים חץ
// נוסף מצביע על הדבר עצמו. כל חץ נעלם כשנוגעים במה שהוא מצביע עליו
let roomGuide = null;   // { id, turned } - מה שנפתח ועוד לא הגיעו אליו
let roomArrowSeq = 0;   // כל חץ חדש מחליף את הקודם - נגיעה במטרה הישנה כבר לא מוחקת אותו
function roomGuideUnlock() { return roomGuide ? ROOM_UNLOCKS.find(u => u.id === roomGuide.id) || null : null; }
function roomGuideDone() { roomGuide = null; }
function roomClearArrow() {
    document.querySelectorAll('.room-guide-arrow').forEach(a => a.remove());
    document.querySelectorAll('.room-guide-target').forEach(el => el.classList.remove('room-guide-target'));
}
function roomShowArrow(container, target, onReach) {
    roomClearArrow();
    if (!container || !target) return;
    const c = container.getBoundingClientRect(), r = target.getBoundingClientRect();
    if (!r.width && !r.height) return;
    const up = r.top - c.top < 70;
    const arrow = document.createElement('div');
    arrow.className = 'room-guide-arrow' + (up ? ' is-up' : '');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v16M5 12l7 7 7-7"/></svg>';
    arrow.style.left = `${(r.left - c.left + r.width / 2).toFixed(1)}px`;
    arrow.style.top = `${(up ? r.bottom - c.top + 4 : r.top - c.top - 4).toFixed(1)}px`;
    container.appendChild(arrow);
    target.classList.add('room-guide-target');
    const seq = ++roomArrowSeq;
    target.addEventListener('click', () => { if (seq !== roomArrowSeq) return; roomClearArrow(); if (onReach) onReach(); }, { once: true });
}
function roomPlaceDoor(place) {
    const doors = typeof SRP_DOOR_PLACE !== 'undefined' ? SRP_DOOR_PLACE : {};
    const parents = typeof SRP_PLACE_PARENT !== 'undefined' ? SRP_PLACE_PARENT : {};
    while (parents[place]) place = parents[place];
    return Object.keys(doors).find(n => doors[n] === place) || '1';
}
// במסדרון: לדלת של המקום, לפתח שבתקרה (הגג ומה שעליו), או לדלת של החדר הסודי
function roomGuideHallway() {
    const u = roomGuideUnlock();
    const hall = document.querySelector('#new-me-root .nmh');
    if (!u || !hall) return;
    let target;
    if (u.place) target = hall.querySelector(`.nmh-door[data-door="${roomPlaceDoor(u.place)}"]`);
    else if (u.hatch || u.roof) target = hall.querySelector('.nmh-hatch-btn');
    else target = hall.querySelector('.nmh-door[data-door="1"]');
    roomShowArrow(hall, target);
}
// בחדר הסודי: פעם אחת מסתובבים לקיר הנכון, והחץ מצביע על מה שנפתח
function roomGuideRoom() {
    const u = roomGuideUnlock();
    const stage = srStage();
    if (!u || !stage) return;
    if (u.id === 'door') { roomGuideDone(); return; }
    if (!Number.isInteger(u.wall)) return;
    if (roomWall !== u.wall) {
        if (roomGuide.turned) return;
        roomGuide.turned = true;
        roomWall = u.wall;
        srRenderWall();
        return;
    }
    roomShowArrow(stage, stage.querySelector(`#sr-scene [data-hot="${u.id}"]`), roomGuideDone);
}

// ---------- כרטיס הדלת במסך של New Me ----------
function roomDoorSvg(open, withLight) {
    return `<svg class="sr-door-art" viewBox="0 0 200 250" aria-hidden="true">
        <defs>
            <linearGradient id="srDoorWood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a3626"/><stop offset="0.5" stop-color="#7a4b33"/><stop offset="1" stop-color="#5a3626"/></linearGradient>
            <radialGradient id="srDoorKey" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.9"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
            <radialGradient id="srDoorLight" cx="0.5" cy="0.6" r="0.6"><stop offset="0" stop-color="#ffe2a6"/><stop offset="1" stop-color="#ff9ecf" stop-opacity="0.2"/></radialGradient>
        </defs>
        <ellipse cx="100" cy="242" rx="92" ry="9" fill="#ffd27a" opacity="0.22"/>
        <path d="M28 238 V98 A72 72 0 0 1 172 98 V238 Z" fill="#3a2418"/>
        ${open || withLight ? '<path d="M38 238 V102 A62 62 0 0 1 162 102 V238 Z" fill="url(#srDoorLight)"/>' : ''}
        <g class="${open ? 'sr-door-leaf open' : 'sr-door-leaf'}">
            <path d="M38 238 V102 A62 62 0 0 1 162 102 V238 Z" fill="url(#srDoorWood)"/>
            <g stroke="#4a2c1e" stroke-width="2"><line x1="69" y1="52" x2="69" y2="238"/><line x1="100" y1="40" x2="100" y2="238"/><line x1="131" y1="52" x2="131" y2="238"/></g>
            <rect x="38" y="118" width="124" height="7" fill="#2b1a12"/><rect x="38" y="196" width="124" height="7" fill="#2b1a12"/>
            <circle cx="140" cy="158" r="7" fill="#e8b84f"/>
            ${open ? '' : '<circle class="sr-glow" cx="140" cy="178" r="16" fill="url(#srDoorKey)"/><circle cx="140" cy="175" r="3.4" fill="#ffd27a"/><path d="M138.4 176 h3.2 l1.2 7 h-5.6z" fill="#ffd27a"/>'}
        </g>
        <rect x="38" y="234" width="124" height="4" fill="#ffd27a" opacity="0.9"/>
        <circle cx="18" cy="70" r="2" fill="#ffd27a" opacity="0.7"/><circle cx="184" cy="54" r="1.6" fill="#ff9ecf" opacity="0.8"/><circle cx="178" cy="120" r="1.4" fill="#b9a8ff"/><circle cx="12" cy="150" r="1.4" fill="#ff9ecf"/>
    </svg>`;
}

function roomDoorCardHtml() {
    if (!roomLoaded || !roomState) return '';
    const keys = roomKeys();
    const open = keys >= 1;
    const starter = roomStarterDays();
    const slots = ROOM_UNLOCKS.slice(0, 5).map(u => {
        const on = keys >= u.n;
        return `<span class="sr-slot${on ? ' on' : ''}">${on ? SR_KEY_SVG : SR_KEY_OUTLINE_SVG}<span>${srEsc(roomItemName(u.id))}${on ? ' ✓' : ''}</span></span>`;
    }).join('');
    const next = roomNextUnlock(keys);
    const nextLine = open && next ? `<p class="sr-door-next">${srEsc(t('room_next_line').replace('{item}', roomItemName(next.id)).replace('{left}', roomKeysLeftText(next.n - keys)))}</p>` : '';
    const starterHtml = open ? '' : `
        <div class="sr-starter">
            <b>${srEsc(t('room_starter_title'))}</b>
            <span>${srEsc(t('room_starter_hint'))}</span>
            <span class="sr-starter-dots" aria-label="${srEsc(t('room_starter_progress').replace('{n}', srFmt(starter)))}">${Array.from({ length: ROOM_STARTER_DAYS }, (_, i) => `<i class="${i < starter ? 'on' : ''}"></i>`).join('')}</span>
        </div>`;
    return `
        <section class="sr-door-card${open ? ' open' : ''}">
            ${roomDoorSvg(open)}
            <h3>${srEsc(t('room_title'))}</h3>
            <p class="sr-door-tag">${srEsc(t('room_tagline'))}</p>
            ${open ? `<p class="sr-door-keys">${srEsc(t('room_keys_line'))}</p>` : starterHtml}
            <div class="sr-slots">${slots}</div>
            ${nextLine}
            <button type="button" class="sr-enter" onclick="openSecretRoom()" ${open ? '' : 'disabled'}>${open ? srEsc(t('room_enter_btn')) : `${SR_LOCK_SVG}${srEsc(t('room_locked_btn'))}`}</button>
        </section>`;
}

// דלת נעולה (עוד אין מפתח): שורה קצרה איך מקבלים את המפתח הראשון. החלון "חדר רק שלך" וה-i בדלת נמחקו
// (2026-12-18, בקשה מפורשת: "תמחק את זה") - לא להחזיר
function roomLockedHint() {
    if (typeof showAppToast === 'function') showAppToast(t('room_starter_hint'), 'success', 4000);
}

// ---------- מתנת חדר: 100 פעולות AI לכל חדר חדש (2026-12-20, באישורה) ----------
// כל חדר / מקום חדש שהמפתחות פותחים = 100 פעולות AI במתנה ל-30 יום, פעם אחת לכל חדר. השרת (claim_room_gift_ai)
// בודק שהחדר באמת פתוח במפתחות ושעוד לא ניתן. בחגיגה: שורה זוהרת עם השווי ("במקום לשלם") והתוקף, ועוד זיקוקים.
// בלי חיבור - נשמר במכשיר כ"מחכה" ונשלח בפעם הבאה שהחדר נטען (רק מה שנפתח מעכשיו, לא חדרים מלפני)
const ROOM_GIFT_ROOMS = ['door', 'roof', 'porch', 'music', 'breath', 'outside', 'waterfall'];
const ROOM_GIFT_AI = 100;
const SR_GIFT_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="9" width="17" height="4.2" rx="1.2" fill="currentColor"/><rect x="5" y="13.2" width="14" height="7.3" rx="1.4" fill="currentColor" opacity=".82"/><rect x="11" y="9" width="2" height="11.5" fill="#fff" opacity=".7"/><path d="M12 9c-1.2-2.6-3.6-4.2-5-3.1-1.3 1 .2 3.1 5 3.1zm0 0c1.2-2.6 3.6-4.2 5-3.1 1.3 1-.2 3.1-5 3.1z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
function roomGiftPendingKey() { return `weekwise_room_gift_pending_${currentUserId}`; }
function roomGiftPending() { try { const a = JSON.parse(localStorage.getItem(roomGiftPendingKey()) || '[]'); return Array.isArray(a) ? a.filter(r => ROOM_GIFT_ROOMS.includes(r)) : []; } catch { return []; } }
function roomGiftSetPending(list) { try { if (list.length) localStorage.setItem(roomGiftPendingKey(), JSON.stringify([...new Set(list)])); else localStorage.removeItem(roomGiftPendingKey()); } catch {} }
// מבקשים מהשרת את המתנה של כל חדר. מחזיר { credits, expires } של מה שניתן עכשיו (בלי מה שכבר ניתן קודם)
async function roomClaimGifts(rooms, keepLocked = true) {
    const out = { credits: 0, expires: null, preview: false };
    if (!rooms.length || typeof supabaseClient === 'undefined' || !supabaseClient || !currentUserId) return out;
    const keep = [];
    for (const room of rooms) {
        let res = null;
        for (let i = 0; i < 2; i++) {
            try {
                const { data, error } = await supabaseClient.rpc('claim_room_gift_ai', { p_room: room });
                res = error ? { error: 'net' } : data;
            } catch { res = { error: 'net' }; }
            // האתגר / הסימון אולי עוד נשמר ברגע זה - עוד ניסיון אחד קצת אחר כך
            if (res && res.error === 'locked' && i === 0) { await new Promise(r => setTimeout(r, 2200)); continue; }
            break;
        }
        if (res && res.ok && res.already && roomIsDev()) {
            out.credits += ROOM_GIFT_AI;
            out.preview = true;
        } else if (res && res.ok) {
            if (!res.already) {
                out.credits += Number(res.credits) || ROOM_GIFT_AI;
                const exp = res.expires_at ? new Date(res.expires_at) : null;
                if (exp && !isNaN(exp) && (!out.expires || exp > out.expires)) out.expires = exp;
            }
        } else if (res && res.error === 'locked' && roomIsDev()) {
            // כפתור המפתח של חשבון הפיתוח: החדר פתוח רק בתצוגה - השורה מופיעה כמו אצל כולם, בלי פעולות אמיתיות
            out.credits += ROOM_GIFT_AI;
            out.preview = true;
        } else if (!res || res.error === 'net' || (res.error === 'locked' && keepLocked)) {
            keep.push(room);
        }
    }
    const rest = roomGiftPending().filter(r => !rooms.includes(r));
    roomGiftSetPending(rest.concat(keep));
    if (out.credits && !out.preview && typeof aiqLoad === 'function') aiqLoad().catch(() => {});
    if (out.credits && !out.expires) out.expires = new Date(Date.now() + 30 * 86400000);
    return out;
}
function roomGiftWorthText(gift) {
    const price = '⁦$' + (gift.credits / 100 * 4.99).toFixed(2) + '⁩';
    const date = typeof aiqFullDate === 'function' ? aiqFullDate(gift.expires) : gift.expires.toISOString().slice(0, 10);
    return t('room_gift_ai_worth').replace('{price}', price).replace('{date}', date);
}
function roomGiftTitleText(gift) { return t('room_gift_ai').replace('{n}', srFmt(gift.credits)); }
// מה שלא הגיע לשרת בפעם הקודמת (בלי חיבור) - נשלח עכשיו, עם הודעה קטנה
async function roomRetryGifts() {
    const pending = roomGiftPending();
    if (!pending.length || document.querySelector('.sr-reveal')) return;
    const gift = await roomClaimGifts(pending, false);
    if (gift.credits && !gift.preview && typeof showAppToast === 'function') showAppToast(`${roomGiftTitleText(gift)} · ${roomGiftWorthText(gift)}`, 'success', 6000);
}

// ---------- חגיגת מפתח ("כאילו הסתיים אתגר" - אותו דבר בדיוק אצל כולם) ----------
// one short line of what there is in what opened (the same lines as the new-place card on the world map). computer / game /
// record player / shelf come with the door, the sign with the forest path, the chest with the telescope
const ROOM_WHAT = { door: 'wm_new_treehouse', roof: 'wm_new_treetop', porch: 'wm_new_dock', music: 'wm_new_music', breath: 'room_new_breath', outside: 'wm_new_forest', yoga: 'wm_new_yoga', waterfall: 'wm_new_waterfall', telescope: 'room_new_scope', bottle: 'room_new_bottle' };
// the world-map gates the challenges between key `from` and key `to` opened: only places the stones already reached, and not
// what the key ladder had opened before (keys = the first key + finished challenges, the gates count finished challenges)
function roomRevealGates(from, to) {
    if (typeof WM_PLACES === 'undefined' || typeof wmGateNeed !== 'function' || typeof wmTotalGood !== 'function') return [];
    const s = roomStarterDays() >= ROOM_STARTER_DAYS ? 1 : 0;
    const good = wmTotalGood();
    return WM_PLACES.map((p, i) => ({ p, i, need: wmGateNeed(i) })).filter(g => g.need && g.need > from - s && g.need <= to - s
        && good >= wmStonesTo(g.i) && roomLadderAt(g.p.app === 'room' ? 'door' : g.p.app) > from);
}
function roomShowKeyReveal(from, to, reason) {
    const opened = ROOM_UNLOCKS.filter(u => u.n > from && u.n <= to && !roomMapOpened(u.id));
    const next = roomNextUnlock(to);
    const many = to - from > 1;
    // המפתח הראשון (3 ימים עם ✓ על ארוחה) - גם כשמפתחות ה-PM דלוקים ו-from כבר לא 0, לא "אתגר הסתיים"
    const first = from === 0 || (reason === 'meal' && !many && roomRealKeys() === 1);
    const eyebrow = first ? t('room_reveal_first_eyebrow') : (many ? t('room_reveal_many_eyebrow').replace('{n}', srFmt(to - from)) : t('room_reveal_eyebrow'));
    const title = opened.some(u => u.id === 'door') ? t('room_reveal_door_title') : t('room_reveal_key_title').replace('{n}', srFmt(to));
    // 🚪 a gate on the world map that this challenge opened (the stones already reached it) - also something new
    const gates = roomRevealGates(from, to);
    const openedHtml = opened.filter(u => u.id !== 'door').map(u => `<li>${SR_KEY_SVG}<span>${srEsc(t('room_reveal_opened').replace('{item}', roomItemName(u.id)))}</span></li>`).join('')
        + gates.map(g => `<li>${SR_KEY_SVG}<span>${srEsc(t('room_reveal_opened').replace('{item}', wmPlaceName(g.p)))}</span></li>`).join('');
    // what there is in what just opened - one short line each (her rule 12-20: every new thing comes with fireworks + what it is)
    const whatKeys = [...new Set(opened.map(u => ROOM_WHAT[u.id]).concat(gates.map(g => 'wm_new_' + g.p.key)).filter(Boolean))].slice(0, 3);
    const whatHtml = whatKeys.map(k => `<p class="sr-reveal-what">${srEsc(t(k))}</p>`).join('');
    // אחרי השלב האחרון (הבקבוק) כל אתגר עדיין מביא מפתח - והוא מדליק כוכב חדש בטלסקופ שעל הגג (כל מפתח עושה משהו שרואים)
    const beyond = !opened.length && !gates.length && !next && roomIsUnlocked('telescope');
    const nextHtml = beyond ? `<p class="sr-reveal-next">${srEsc(t('room_reveal_star'))}</p>`
        : (!opened.length && !gates.length && next ? `<p class="sr-reveal-next">${srEsc(t('room_next_line').replace('{item}', roomItemName(next.id)).replace('{left}', roomKeysLeftText(next.n - to)))}</p>` : '');
    // a few keys at once = a long list: a smaller key and tighter rows, and the card scrolls on a short screen
    const busy = opened.filter(u => u.id !== 'door').length + gates.length > 3;
    const ov = document.createElement('div');
    ov.className = 'sr-reveal';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = `
        <div class="sr-reveal-card${busy ? ' busy' : ''}">
            <div class="sr-reveal-rays" aria-hidden="true"></div>
            <div class="sr-reveal-key" aria-hidden="true">${SR_KEY_SVG}</div>
            <p class="sr-reveal-eyebrow">${srEsc(eyebrow)}</p>
            <h3>${srEsc(title)}</h3>
            ${openedHtml ? `<ul class="sr-reveal-opened">${openedHtml}</ul>` : ''}
            ${whatHtml}
            ${nextHtml}
            <button type="button" class="sr-reveal-go">${srEsc(t(opened.length || gates.length || beyond ? (opened.some(u => u.id === 'door') ? 'room_enter_btn' : 'room_reveal_go') : 'room_reveal_enter'))}</button>
            <button type="button" class="sr-reveal-later">${srEsc(t('room_reveal_later'))}</button>
        </div>`;
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    const card = ov.querySelector('.sr-reveal-card');
    if (typeof spawnGentleConfettiBurst === 'function') {
        const gold = ['#ffd27a', '#ffe2a6', '#ff9ecf', '#f6b73c'];
        setTimeout(() => spawnGentleConfettiBurst(card, 34, undefined, undefined, gold), 650);
        setTimeout(() => spawnGentleConfettiBurst(card, 22, undefined, undefined, gold), 1050);
    }
    // מתנת החדר: השורה נכנסת כשהשרת מאשר (מעל כפתור ההמשך) עם עוד זיקוקים; אם החגיגה כבר נסגרה - הודעה קטנה
    const giftRooms = ROOM_UNLOCKS.filter(u => u.n > from && u.n <= to && ROOM_GIFT_ROOMS.includes(u.id)).map(u => u.id);
    if (giftRooms.length) {
        const shownAt = Date.now();
        roomGiftSetPending(roomGiftPending().concat(giftRooms));
        roomClaimGifts(giftRooms).then(async gift => {
            if (!gift.credits) return;
            const wait = 900 - (Date.now() - shownAt);
            if (wait > 0) await new Promise(r => setTimeout(r, wait));
            if (!ov.isConnected || ov.classList.contains('closing')) {
                if (!gift.preview && typeof showAppToast === 'function') showAppToast(`${roomGiftTitleText(gift)} · ${roomGiftWorthText(gift)}`, 'success', 6000);
                return;
            }
            const box = document.createElement('div');
            box.className = 'sr-reveal-gift';
            box.setAttribute('role', 'status');
            box.innerHTML = `<span class="sr-reveal-gift-ic">${SR_GIFT_SVG}</span><div><b>${srEsc(roomGiftTitleText(gift))}</b>${roomGiftWorthText(gift).split(' · ').map(p => `<span>${srEsc(p)}</span>`).join('')}</div>`;
            card.insertBefore(box, card.querySelector('.sr-reveal-go'));
            if (typeof spawnGentleConfettiBurst === 'function') setTimeout(() => spawnGentleConfettiBurst(box, 26, undefined, undefined, ['#ffd27a', '#ffe2a6', '#c8a2ff', '#f6b73c']), 120);
        }).catch(() => {});
    }
    const seen = roomSave({ keys_seen: to });
    const close = () => { ov.classList.add('closing'); setTimeout(() => ov.remove(), 220); };
    ov.querySelector('.sr-reveal-later').addEventListener('click', async () => { close(); await seen; roomAfterKeysChange(); });
    ov.querySelector('.sr-reveal-go').addEventListener('click', async () => {
        close();
        await seen;
        // לפי בקשה מפורשת: "ברגע שמשהו נפתח - פשוט תוליך את המשתמש עם חץ לאן שצריך" - חוזרים למסדרון,
        // וחץ מראה לאן ללכת (ר' roomGuideHallway); בפנים חץ נוסף מצביע על הדבר עצמו
        // החץ: לדבר הראשון בשלב החדש ביותר שנפתח (בשלב 1 - הדלת)
        const topN = opened.length ? Math.max(...opened.map(u => u.n)) : 0;
        const target = opened.find(u => u.n === topN);
        // only a gate opened: straight into that place (going in is the short tour)
        if (!target && gates.length && typeof nmgMapGo === 'function') { nmgMapGo(gates[gates.length - 1].p.app); return; }
        roomGuide = target ? { id: target.id } : (beyond ? { id: 'telescope' } : null);
        if (srIsOpen()) closeSecretRoom();
        if (typeof openNewMe === 'function') {
            const sec = document.getElementById('new-me-section');
            if (sec && sec.classList.contains('active-tab') && typeof nmGo === 'function') nmGo('home');
            else openNewMe('home');
        }
        setTimeout(roomGuideHallway, 450);
    });
    roomAfterKeysChange();
}

// ---------- החדר ----------
function openSecretRoom(opts = {}) {
    if (!roomLoaded || !roomState) { roomLoad().then(() => openSecretRoom(opts)); return; }
    if (!roomCanEnter()) { roomLockedHint(); return; }
    document.getElementById('sr-overlay')?.remove();
    roomWall = Number.isInteger(opts.wall) ? opts.wall : roomWall;
    const ov = document.createElement('div');
    ov.id = 'sr-overlay';
    ov.className = 'sr-overlay';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', t('room_title'));
    ov.innerHTML = `
        <div class="sr-stage">
            <div class="sr-scene" id="sr-scene"></div>
            <div class="sr-topfade" aria-hidden="true"></div>
            <button type="button" class="sr-btn sr-close" onclick="closeSecretRoom()" aria-label="${srEsc(t('room_close_aria'))}">${SR_CLOSE_SVG}</button>
            <span class="sr-title">${srEsc(t('room_title'))}</span>
            <button type="button" class="sr-arrow sr-arrow-next" onclick="roomTurn(1)" aria-label="${srEsc(t('room_turn_next'))}">${srIsRtl() ? SR_CHEVRON.prev : SR_CHEVRON.next}</button>
            <button type="button" class="sr-arrow sr-arrow-prev" onclick="roomTurn(-1)" aria-label="${srEsc(t('room_turn_prev'))}">${srIsRtl() ? SR_CHEVRON.next : SR_CHEVRON.prev}</button>
            <div class="sr-caption" id="sr-caption" aria-live="polite"></div><!-- מוסתר: רק לקורא מסך -->
            <div class="sr-tip hidden" id="sr-tip" role="status"></div>
        </div>`;
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    srApplyStyle();
    srRenderWall();
    srBindSwipe(ov.querySelector('.sr-scene'));
    if (typeof nmgRenderHud === 'function') nmgRenderHud();
    ov.addEventListener('keydown', e => { if (e.key === 'Escape') closeSecretRoom(); });
    // אחרי נגיעה - בלי קווים מקווקווים סביב מה שנגעו בו (לפי בקשה מפורשת, 2026-10-16); במקלדת יש הדגשה רכה
    ov.addEventListener('pointerdown', () => ov.classList.add('is-pointer'), true);
    ov.addEventListener('keydown', e => { if (e.key === 'Tab') ov.classList.remove('is-pointer'); }, true);
    roomRenderDevKeys();
    // פוקוס על החדר עצמו (בשביל Escape / קורא מסך) - בלי טבעת פוקוס על כפתור
    ov.tabIndex = -1;
    setTimeout(() => ov.focus({ preventScroll: true }), 50);
}

function closeSecretRoom() {
    roomStopGame();
    // הפטיפון שבחדר מנגן רק בזמן שהחדר פתוח
    if (typeof srpMusicStop === 'function') srpMusicStop();
    if (typeof srpCleanup === 'function') srpCleanup();
    pcClose();
    document.getElementById('sr-overlay')?.remove();
    roomRenderDevKeys();
    if (typeof nmgRenderHud === 'function') nmgRenderHud();
}

function roomTurn(dir) {
    roomWall = (roomWall + dir + ROOM_WALLS) % ROOM_WALLS;
    srRenderWall(dir);
}

function srBindSwipe(el) {
    let x0 = null, y0 = null;
    el.addEventListener('touchstart', e => { const p = e.touches[0]; x0 = p.clientX; y0 = p.clientY; }, { passive: true });
    el.addEventListener('touchend', e => {
        if (x0 == null) return;
        const p = e.changedTouches[0];
        const dx = p.clientX - x0, dy = p.clientY - y0;
        x0 = null;
        if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
        // מחליקים את החדר: החלקה שמאלה = הקיר הבא (כמו דפדוף), בעברית - הפוך
        const next = dx < 0 ? 1 : -1;
        roomTurn(srIsRtl() ? -next : next);
    }, { passive: true });
}

// עיצוב אחד לכולם (מאז 2026-10-16): לילה, בלי צבע קירות - גם אם נשמר פעם משהו אחר
function srCurrentStyle() {
    return { style: 'night', wallColor: null };
}

function srApplyStyle() {
    const stage = srStage();
    if (!stage) return;
    const { style, wallColor } = srCurrentStyle();
    const s = ROOM_STYLES[style];
    const vars = { '--sr-wall-a': s.wallA, '--sr-wall-b': s.wallB, '--sr-panel-a': s.panelA, '--sr-panel-b': s.panelB, '--sr-line': s.line, '--sr-trim': s.trim, '--sr-ceil': s.ceil, '--sr-ceil-line': s.ceilLine, '--sr-floor-a': s.floorA, '--sr-floor-b': s.floorB, '--sr-base': s.base, '--sr-bg': s.bg };
    if (wallColor) { vars['--sr-wall-a'] = `color-mix(in srgb, ${wallColor} 72%, #000)`; vars['--sr-wall-b'] = wallColor; }
    // הקירות המצוירים: צבע הקיר צובע את הציור בעדינות (.sr-tint)
    vars['--sr-tint'] = wallColor || 'transparent';
    Object.entries(vars).forEach(([k, v]) => stage.style.setProperty(k, v));
    stage.dataset.style = style;
}

const ROOM_WALL_IDS = ['window', 'board', 'game', 'shelf'];
function srRenderWall(dir) {
    const scene = document.getElementById('sr-scene');
    if (!scene) return;
    const keys = roomKeys();
    const walls = [srWallWindow, srWallBoard, srWallGame, srWallShelf];
    roomClearArrow();
    scene.innerHTML = `<svg class="sr-svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" style="direction:${srIsRtl() ? 'rtl' : 'ltr'}" role="group" aria-label="${srEsc(t('room_wall_' + ROOM_WALL_IDS[roomWall] + '_title'))}">${walls[roomWall](keys)}</svg>`;
    scene.classList.remove('turn-next', 'turn-prev');
    if (dir) { void scene.offsetWidth; scene.classList.add(dir > 0 ? 'turn-next' : 'turn-prev'); }
    // בלי כיתוב על הקיר (לפי בקשה מפורשת: "לא צריך להסביר כל דבר") - רק לקורא מסך, שם הקיר
    const cap = document.getElementById('sr-caption');
    if (cap) cap.textContent = t('room_wall_' + ROOM_WALL_IDS[roomWall] + '_title');
    srHideTip();
    srFitTexts(scene);
    // הציור של הקיר - רק כשהוא שלם, ונטען שוב אם נתקע (nmgHealArt ב-new-me-game.js)
    if (typeof nmgHealArt === 'function') nmgHealArt(scene);
    scene.querySelectorAll('[data-hot]').forEach(el => {
        // נקודה בתוך נקודה (הצנצנת על המדף בארון) - רק הפנימית מגיבה
        el.addEventListener('click', e => { if (e.target.closest('[data-hot]') !== el) return; srHotspot(el.dataset.hot, el); });
        el.addEventListener('keydown', e => { if (e.target !== el) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); srHotspot(el.dataset.hot, el); } });
    });
    roomGuideRoom();
}

// טקסט על שלט / פתק שארוך מדי בשפה מסוימת מתכווץ לרוחב שלו (data-fit) - קצר לא נמתח
function srFitTexts(root) {
    if (!root) return;
    root.querySelectorAll('text[data-fit]').forEach(el => {
        const max = Number(el.getAttribute('data-fit'));
        if (!max || typeof el.getComputedTextLength !== 'function') return;
        let len = 0;
        try { len = el.getComputedTextLength(); } catch { return; }
        if (len > max) { el.setAttribute('textLength', String(max)); el.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
    });
}

function srHotspot(id, el) {
    const locked = el && el.classList.contains('locked');
    if (locked) { srShowLockTip(id); return; }
    if (id === 'drawer') { const open = el.classList.toggle('is-open'); el.setAttribute('aria-pressed', open ? 'true' : 'false'); return; }
    if (id === 'computer') { roomOpenComputer(); return; }
    if (id === 'diary') { if (typeof srpOpenDiary === 'function') srpOpenDiary(); return; }
    if (id === 'game') { roomOpenGame(); return; }
    if (id === 'shelf') { roomOpenShelf(); return; }
    if (id === 'jar') { if (typeof roomOpenJar === 'function') roomOpenJar(); return; }
    if (id === 'vinyl') { if (typeof srpOpenRecords === 'function') srpOpenRecords(el); return; }
    if (id === 'add-challenge') { closeSecretRoom(); if (typeof nmGo === 'function') nmGo('challenges'); return; }
    if (id.startsWith('ch-')) { const key = id.slice(3); if (typeof nmOpenChallenge === 'function') nmOpenChallenge(key); return; }
}

function srShowLockTip(id) {
    const n = roomUnlockAt(id);
    const left = Math.max(1, n - roomKeys());
    srShowTip(`${t('room_locked_tip').replace('{item}', roomItemName(id)).replace('{n}', srFmt(n))} · ${roomKeysLeftText(left)}`);
}

let srTipTimer = null;
function srShowTip(text) {
    const tip = document.getElementById('sr-tip');
    if (!tip) return;
    tip.textContent = text;
    tip.classList.remove('hidden');
    clearTimeout(srTipTimer);
    srTipTimer = setTimeout(srHideTip, 3200);
}
function srHideTip() { const tip = document.getElementById('sr-tip'); if (tip) tip.classList.add('hidden'); }

function srLockShape() {
    return `<circle r="22" fill="rgba(10,6,16,0.78)" stroke="#ffd27a" stroke-opacity="0.7" stroke-width="1.5"/>
        <g transform="translate(-9 -12)" fill="none" stroke="#ffd27a" stroke-width="2.4" stroke-linecap="round">
            <rect x="1" y="10" width="16" height="12" rx="2.5"/>
            <path class="sr-shackle" d="M4.5 10 V6.5 a4.5 4.5 0 0 1 9 0 V10"/>
        </g>`;
}

// מנעול על חפץ נעול - עם "מפתח N" מתחתיו
function srLockBadge(x, y, id) {
    return `<g transform="translate(${x} ${y})" class="sr-lock-badge">${srLockShape()}<text y="38" text-anchor="middle" font-size="11.5" font-weight="800" fill="#ffe2a6">${srEsc(t('room_key_n').replace('{n}', srFmt(roomUnlockAt(id))))}</text></g>`;
}

// ---------- ציורי הקירות (מהעיצובים שאושרו על הקנבס, בצבעי "לעצב את החדר") ----------
// 🎨 2026-10-14 (לפי בקשה מפורשת: "יש את הציורים אתה יכול לשים אותם"): ארבעת הקירות של הבית בעץ הם ציורים -
// world/tree-desk.jpg (המחשב ליד החלון העגול), tree-bed.jpg (הלוח מעל המיטה - כמו שביקשה), tree-fun.jpg (מכונת המשחק,
// הפטיפון והכורסה), tree-shelf.jpg (המדף, והחתול על השטיח). מעל הציור: מה שזוהר, נפתח או נוגעים בו. העיצוב בסטודיו
// צובע את הציור בעדינות (sr-tint) ו"בוקר פסטל" / "עליית גג" משנים את האור שלו (theme.css, [data-style])
function srArtWall(name) {
    return `<image class="sr-art" href="world/${name}" x="-40.55" y="0" width="471.1" height="844" preserveAspectRatio="none" aria-hidden="true"/>
        <rect class="sr-tint" width="390" height="844" aria-hidden="true"/>`;
}
function srWallWindow(keys) {
    const p = 'srw0';
    const pcOpen = keys >= roomUnlockAt('computer');
    return `${srArtWall('tree-desk.jpg')}
        <defs>
            <!-- 🌿 המסך מבחוץ באותה זכוכית ירוקה כמו המחשב מבפנים (לפי בקשה מפורשת, 2026-12-19: "וגם המחשב מבחוץ שיראה ככה") -->
            <linearGradient id="${p}Screen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6fff8"/><stop offset="0.5" stop-color="#d6f2df"/><stop offset="1" stop-color="#a9e0bc"/></linearGradient>
            <radialGradient id="${p}Glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#9be3b4" stop-opacity="0.4"/><stop offset="1" stop-color="#9be3b4" stop-opacity="0"/></radialGradient>
            <radialGradient id="${p}Orb" cx="0.32" cy="0.35" r="0.75"><stop offset="0" stop-color="#ff86c6"/><stop offset="0.55" stop-color="#d45ddb"/><stop offset="1" stop-color="#8b4cf0"/></radialGradient>
        </defs>
        ${pcOpen ? `<circle cx="269" cy="484" r="80" fill="url(#${p}Glow)" aria-hidden="true"/>` : ''}
        <g class="sr-hot${pcOpen ? '' : ' locked'}" data-hot="computer" role="button" tabindex="0" aria-label="${srEsc(roomItemName('computer'))}">
            <rect x="${pcOpen ? 239 : 237}" y="457" width="${pcOpen ? 60 : 64}" height="49" rx="5" fill="${pcOpen ? `url(#${p}Screen)` : '#1a1424'}" opacity="${pcOpen ? 0.96 : 0.9}"${pcOpen ? ' stroke="#ffffff" stroke-opacity="0.9" stroke-width="1.2"' : ''}/>
            ${pcOpen ? `<text x="269" y="476" text-anchor="middle" font-size="8.5" font-weight="700" fill="#1f4a35" data-fit="52">${srEsc(t('room_pc_screen'))}</text>
            <text x="269" y="488" text-anchor="middle" font-size="6.5" fill="#1f4a35" opacity="0.75" data-fit="52">${srEsc(t('room_pc_screen_sub'))}</text>
            <rect class="sr-blink" x="266" y="493" width="5" height="7" rx="1" fill="#3f9a64"/>
            <circle class="sr-pulse" cx="269" cy="482" r="8" fill="none" stroke="#3f9a64" stroke-width="1.6"/>
            <g transform="translate(297 458)" aria-hidden="true">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-2.6" rx="1.6" ry="2.5" fill="#7fcf9a" transform="rotate(${a})"/>`).join('')}<circle r="1.3" fill="#fff6c2"/></g>` : srLockBadge(269, 478, 'computer')}
            <rect x="216" y="444" width="96" height="104" fill="transparent"/>
        </g>
        <!-- 📔 היומן הקסום על השולחן - מ-2026-10-20 תמונה של היומן שלה בתלת־ממד (world/3d/diary.png, לפי בקשה מפורשת: "הנה היומן החדש"); קודם הציור world/diary.png, ונגיעה פותחת את היומן האישי (לפי בקשה מפורשת, 2026-10-14) -->
        <g class="sr-hot sr-diary-art" data-hot="diary" role="button" tabindex="0" aria-label="${srEsc(t('room_diary_title'))}">
            <image href="world/3d/diary.png" x="176" y="479.3" width="48" height="68.8"/>
            <rect x="170" y="482" width="60" height="70" fill="transparent"/>
        </g>`;
}

// הפתקים על הלוח: האתגרים הפעילים (עד 3) + "＋ אתגר חדש". ניצוץ לא שואל שום דבר (לפי בקשה מפורשת, 2026-10-09)
function srBoardNotes() {
    const notes = [];
    const active = typeof nmChActive === 'function' ? nmChActive() : [];
    const palette = [['#fff1a8', '#4a3a10'], ['#ffd1e8', '#4a1d34'], ['#d4f7d9', '#1d4a26']];
    active.slice(0, 3).forEach((c, i) => {
        const st = typeof nmChState === 'function' ? nmChState(c) : null;
        notes.push({ hot: 'ch-' + c.challenge_key, color: palette[i][0], ink: palette[i][1], title: nmChTitle(c.challenge_key), line: '', sub: st ? t('room_note_day').replace('{d}', srFmt(Math.max(1, st.dayN))).replace('{n}', srFmt(c.days)) : '', progress: st ? Math.min(1, st.done / Math.max(1, c.days)) : null });
    });
    return notes;
}

function srWallBoard(keys) {
    const p = 'srw1';
    // לוח השעם שבציור: 89–301 × 316–457 - ארבעה מקומות (3 אתגרים + "＋ אתגר חדש")
    const slots = [{ x: 96, y: 324, w: 94, h: 60, rot: -3, pin: '#ff4fa3' }, { x: 202, y: 322, w: 94, h: 60, rot: 2.5, pin: '#60a5fa' }, { x: 98, y: 392, w: 94, h: 60, rot: 2, pin: '#ff4fa3' }];
    const notes = srBoardNotes();
    const notesSvg = notes.map((nt, i) => {
        const s = slots[i];
        const cx = s.x + s.w / 2;
        const wrap = srWrapText(nt.line || '', 15);
        return `<g class="sr-hot sr-note" data-hot="${srEsc(nt.hot)}" role="button" tabindex="0" aria-label="${srEsc(nt.title)}" transform="rotate(${s.rot} ${cx} ${s.y + s.h / 2})">
            <rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" fill="${nt.color}"/>
            <text x="${cx}" y="${s.y + 16}" text-anchor="middle" font-size="9.5" font-weight="800" fill="${nt.ink}" data-fit="${s.w - 10}">${srEsc(srClip(nt.title, 18))}</text>
            ${wrap.slice(0, 2).map((ln, j) => `<text x="${cx}" y="${s.y + 30 + j * 11}" text-anchor="middle" font-size="8.5" fill="${nt.ink}" data-fit="${s.w - 10}">${srEsc(ln)}</text>`).join('')}
            ${nt.progress != null && nt.hot.startsWith('ch-') ? `<rect x="${s.x + 10}" y="${s.y + 30}" width="${s.w - 20}" height="5" rx="2.5" fill="${nt.ink}" opacity="0.18"/><rect x="${s.x + 10}" y="${s.y + 30}" width="${Math.max(5, (s.w - 20) * nt.progress)}" height="5" rx="2.5" fill="${nt.ink}" opacity="0.7"/>` : ''}
            ${nt.sub ? `<text x="${cx}" y="${s.y + s.h - 9}" text-anchor="middle" font-size="8" fill="${nt.ink}" opacity="0.85" data-fit="${s.w - 10}">${srEsc(nt.sub)}</text>` : ''}
        </g><circle cx="${cx}" cy="${s.y + 2}" r="3" fill="${s.pin}"/>`;
    }).join('');
    return `${srArtWall('tree-bed.jpg')}
        <rect x="140" y="301" width="110" height="17" rx="3" fill="#fbf3e4" opacity="0.95"/>
        <text x="195" y="313.5" text-anchor="middle" font-size="9.5" font-weight="800" fill="#4a2c1e" data-fit="102">${srEsc(t('room_board_sign'))}</text>
        ${notesSvg}
        <!-- המכתב מהעבר לא כאן: הוא יחכה ל"חדר הים" שייפתח אחרי הרבה אתגרים (לפי בקשה מפורשת) -->
        <g class="sr-hot" data-hot="add-challenge" role="button" tabindex="0" aria-label="${srEsc(t('room_board_add'))}" transform="rotate(2 249 420)">
            <rect x="202" y="390" width="94" height="60" rx="4" fill="rgba(255,255,255,0.12)" stroke="#fff7e6" stroke-opacity="0.75" stroke-width="1.4"/>
            <text x="249" y="424" text-anchor="middle" font-size="9.5" font-weight="800" fill="#fff7e6" data-fit="84">${srEsc(t('room_board_add'))}</text>
        </g>`;
}

function srWallGame(keys) {
    const p = 'srw2';
    const gameOpen = keys >= roomUnlockAt('game');
    // הפאזל = התמונה הממוסגרת שעל הקיר (99–178 × 328–443): כל מפתח = חתיכה, וחתיכה שעוד חסרה - חור עם קו דק
    const filled = Math.min(ROOM_PUZZLE_PIECES, keys);
    const pw = (178.4 - 99.3) / 4, ph = (442.9 - 328) / 3;
    let holes = '';
    for (let i = filled; i < ROOM_PUZZLE_PIECES; i++) {
        const col = i % 4, row = Math.floor(i / 4);
        const x = 99.3 + col * pw, y = 328 + row * ph;
        holes += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}" fill="#24152f"/><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}" fill="none" stroke="#ffd27a" stroke-width="1" opacity="0.55"/>`;
    }
    return `${srArtWall('tree-fun.jpg')}
        <defs>
            <radialGradient id="${p}Screen" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#7dd3fc" stop-opacity="0.32"/><stop offset="1" stop-color="#7dd3fc" stop-opacity="0"/></radialGradient>
            <radialGradient id="${p}Orb" cx="0.32" cy="0.35" r="0.75"><stop offset="0" stop-color="#ff86c6"/><stop offset="0.55" stop-color="#d45ddb"/><stop offset="1" stop-color="#8b4cf0"/></radialGradient>
            <linearGradient id="${p}Gold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffe7a8"/><stop offset="0.5" stop-color="#ffd27a"/><stop offset="1" stop-color="#ffb8dc"/></linearGradient>
            <linearGradient id="${p}Night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1450"/><stop offset="1" stop-color="#4a2580"/></linearGradient>
            <radialGradient id="${p}Fly" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff"/><stop offset="0.35" stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient>
        </defs>
        <g aria-hidden="true">${holes}</g>
        <g class="sr-hot${gameOpen ? '' : ' locked'}" data-hot="game" role="button" tabindex="0" aria-label="${srEsc(roomItemName('game'))}">
            ${gameOpen ? `<circle cx="291" cy="455" r="74" fill="url(#${p}Screen)"/>
            <text class="sr-magic-script" x="281" y="379" text-anchor="middle" font-size="10.5" fill="url(#${p}Gold)" data-fit="80">${srEsc(t('room_game_marquee'))}</text>
            ${srSparkleField(281, 375, 48, 11, 6, 1.1, 3)}
            <rect x="256" y="423" width="72" height="64" rx="5" fill="url(#${p}Night)"/>
            <path d="M309 432 a7 7 0 1 0 5 12 a5.5 5.5 0 1 1 -5 -12z" fill="#ffe7a8" opacity="0.9"/>
            <g class="sr-game-stars" fill="#fff6d8"><circle cx="266" cy="433" r="0.9"/><circle cx="279" cy="429" r="0.7"/><circle cx="293" cy="437" r="0.8"/><circle cx="321" cy="458" r="0.7"/><circle cx="262" cy="452" r="0.6"/></g>
            <g class="sr-game-flies">
                <circle cx="272" cy="467" r="6" fill="url(#${p}Fly)" style="color:#ff86c6"/>
                <circle cx="296" cy="452" r="5" fill="url(#${p}Fly)" style="color:#ffd27a"/>
                <circle cx="313" cy="474" r="4.5" fill="url(#${p}Fly)" style="color:#a7f3d0"/>
            </g>
            <text x="318" y="485" text-anchor="middle" font-size="7" fill="#ffd27a">✦ ${srFmt(roomState.game_best || 0)}</text>
            <circle class="sr-pulse" cx="292" cy="455" r="8" fill="none" stroke="#ffd27a" stroke-width="1.4"/>` : `${typeof srpVeil === 'function' ? srpVeil(212, 346, 156, 306) : ''}${srLockBadge(289, 456, 'game')}`}
            <rect x="210" y="344" width="160" height="312" fill="transparent"/>
        </g>
        ${gameOpen ? roomDrawerSvg(p) : ''}
        ${roomTurntableSvg(keys >= roomUnlockAt('vinyl'))}`;
}

// 🗄️ הדלתית שבתחתית מכונת המשחק נפתחת (לפי בקשה מפורשת, 2026-10-16): הדלת המצוירת עצמה (עותק של הציור, חתוך לצורת
// הדלת) מסתובבת על הציר שבצד, ומאחוריה ארונית קטנה - בינתיים ריקה. נגיעה שוב סוגרת
function roomDrawerSvg(p) {
    return `<defs><clipPath id="${p}DoorClip"><rect x="248" y="556" width="61" height="76" rx="5"/></clipPath>
            <linearGradient id="${p}Cab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a170f"/><stop offset="1" stop-color="#4a2c1c"/></linearGradient></defs>
        <g class="sr-hot sr-drawer" data-hot="drawer" role="button" tabindex="0" aria-pressed="false" aria-label="${srEsc(t('room_drawer_aria'))}">
            <g class="sr-drawer-inside">
                <rect x="248" y="556" width="61" height="76" rx="5" fill="url(#${p}Cab)"/>
                <rect x="252" y="592" width="53" height="3" rx="1.5" fill="#6b4630"/>
                <rect x="248" y="556" width="61" height="76" rx="5" fill="none" stroke="#1a0d07" stroke-opacity="0.6" stroke-width="3"/>
            </g>
            <g class="sr-drawer-door"><g clip-path="url(#${p}DoorClip)">${srArtWall('tree-fun.jpg').split('\n')[0]}</g></g>
            <rect x="240" y="549" width="77" height="90" fill="transparent"/>
        </g>`;
}

// 🎵 הפטיפון - הפטיפון המצויר שעל הגדם שליד הכורסה, פתוח עם החדר (לפי בקשה מפורשת: "שהפטיפון כבר יהיה בחדר").
// נגיעה פותחת את התקליטים (srpOpenRecords ב-secret-places.js); כשמתנגן כאן לחן - התקליט מסתובב ותו קטן עולה
function roomTurntableSvg(open) {
    if (!open) return '';
    const on = typeof srpNowPlaying !== 'undefined' && typeof SRP_RECORDS !== 'undefined' && SRP_RECORDS[srpNowPlaying] ? srpNowPlaying : -1;
    return `<g class="sr-hot srp-vinyl sr-turntable${on >= 0 ? ' is-playing' : ''}" data-hot="vinyl" role="button" tabindex="0" aria-label="${srEsc(roomItemName('vinyl'))}" aria-pressed="${on >= 0}"${on >= 0 ? ` data-song="${on}"` : ''}>
            <g transform="translate(18 562) scale(1 0.36)"><g class="srp-record"><circle r="17" fill="#141014" opacity="0.55"/><circle r="12" fill="none" stroke="#c9c9d0" stroke-opacity="0.35" stroke-width="1.2"/><circle r="5.5" style="fill:var(--rec-color, #ff6aa5)" opacity="0.9"/><path d="M0 -15 A15 15 0 0 1 13 -7.5" stroke="#fff" stroke-opacity="0.5" stroke-width="1.6" fill="none"/></g></g>
            <g class="sr-turntable-note" aria-hidden="true"><path d="M30 538 v-9 l6 -1.5 v9" fill="none" stroke="#ffd27a" stroke-width="1.4"/><circle cx="28.5" cy="538.4" r="2" fill="#ffd27a"/><circle cx="34.5" cy="536.9" r="2" fill="#ffd27a"/></g>
            <rect class="sr-turntable-hit" x="0" y="506" width="74" height="96" fill="transparent"/>
        </g>`;
}

function srWallShelf(keys) {
    const p = 'srw3';
    const shelfOpen = keys >= roomUnlockAt('shelf');
    return `${srArtWall('tree-shelf.jpg')}
        <defs>
            <linearGradient id="${p}Sky" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#1f2c66"/><stop offset="0.6" stop-color="#4a3a8e"/><stop offset="1" stop-color="#7a5aa8"/></linearGradient>
            <radialGradient id="${p}Jar" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.55"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
            <radialGradient id="${p}Orb" cx="0.32" cy="0.35" r="0.75"><stop offset="0" stop-color="#ff86c6"/><stop offset="0.55" stop-color="#d45ddb"/><stop offset="1" stop-color="#8b4cf0"/></radialGradient>
        </defs>
        <!-- בתוך המסגרת שעל המדף - במקום הדיוקן שבציור, לילה קטן עם ירח וכוכבים (לפי בקשה מפורשת, 2026-10-20: "תמחק את התמונה הזו") -->
        <g aria-hidden="true">
            <rect x="285.2" y="407.8" width="23" height="21" rx="0.8" fill="url(#${p}Sky)"/>
            <path d="M301.5 412.5 a3.4 3.4 0 1 0 2.6 5.6 a2.7 2.7 0 1 1 -2.6 -5.6z" fill="#fff3c4"/>
            <g fill="#fff6d8"><circle cx="289" cy="411.5" r="0.55"/><circle cx="293.5" cy="415" r="0.4"/><circle cx="290.5" cy="420.5" r="0.5"/><circle cx="296.5" cy="410.5" r="0.35"/><circle cx="305" cy="424" r="0.45"/></g>
            <path d="M285.2 425 q6 -3.5 11.5 -1 t11.5 -0.5 v5.3 h-23z" fill="#2b1f4a" opacity="0.85"/>
        </g>
        <g class="sr-hot${shelfOpen ? '' : ' locked'}" data-hot="shelf" role="button" tabindex="0" aria-label="${srEsc(roomItemName('shelf'))}">
            ${shelfOpen ? `${srSparkleField(313, 472, 70, 132, 14, 1.4, 11)}<g transform="translate(261 420) scale(0.92) translate(-338 -228)">${srShelfJarSvg(p)}</g>` : `${typeof srpVeil === 'function' ? srpVeil(238, 330, 152, 286) : ''}${srLockBadge(312, 450, 'shelf')}`}
            <rect x="236" y="328" width="154" height="288" fill="transparent"/>
        </g>`;
}

function srClip(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

// ✨ נצנצים מרחפים (לפי בקשה מפורשת, 2026-10-14: "הצנצנת תשאיר אותה הקודמת... רק תוסיף בתוכה נצנצים מרחפים בתוך הארון
// ומסביבה"): כוכבונים קטנים שעולים לאט ונעלמים, כל אחד בזמן אחר. מקום קבוע לכל נצנוץ (לא אקראי בכל ציור)
function srSparkleField(cx, cy, rx, ry, n, size, seed = 1) {
    const colors = ['#ffd27a', '#fff6d8', '#ffb8dc', '#d8c8ff'];
    let s = seed * 9301 + 49297;
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const star = 'M0 -3 L0.8 -0.8 L3 0 L0.8 0.8 L0 3 L-0.8 0.8 L-3 0 L-0.8 -0.8 Z';
    let out = '';
    for (let i = 0; i < n; i++) {
        const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd());
        const x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r;
        const k = size * (0.55 + rnd() * 0.6);
        out += `<path class="sr-spk" d="${star}" fill="${colors[i % colors.length]}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(2)})" style="animation-delay:-${(rnd() * 4.2).toFixed(2)}s"/>`;
    }
    return `<g class="sr-sparkles" aria-hidden="true">${out}</g>`;
}

// הצנצנת הקטנה על המדף העליון בארון = צנצנת המשאלות (נגיעה פותחת אותה): פתק מקופל קטן לכל משאלה (עד 6),
// וגחליליות כשהיא עוד ריקה
function srShelfJarSvg(p) {
    const n = Math.min(6, Array.isArray(typeof roomWishes !== 'undefined' ? roomWishes : null) ? roomWishes.length : 0);
    const papers = typeof SR_JAR_PAPERS !== 'undefined' ? SR_JAR_PAPERS : ['#fff4d6', '#ffd1e3', '#ccf2df'];
    const spots = [[331, 241, -14], [339, 242, 10], [346, 240, -6], [334, 235, 18], [343, 235, -20], [338, 229, 6]];
    const notes = spots.slice(0, n).map(([x, y, r], i) => `<rect x="-3.8" y="-2.5" width="7.6" height="5" rx="0.7" fill="${papers[i % papers.length]}" transform="translate(${x} ${y}) rotate(${r})"/>`).join('');
    const flies = n ? '<circle cx="344" cy="222" r="1.6"/><circle cx="332" cy="226" r="1.8"/>' : '<circle cx="332" cy="226" r="2.2"/><circle cx="342" cy="232" r="2"/><circle cx="336" cy="238" r="2.2"/><circle cx="344" cy="222" r="1.6"/>';
    return `<g class="sr-hot sr-jar-hot" data-hot="jar" role="button" tabindex="0" aria-label="${srEsc(roomItemName('jar'))}">
        <rect x="316" y="194" width="44" height="56" fill="transparent"/>
        <circle cx="338" cy="232" r="14" fill="url(#${p}Jar)"/>${notes}
        <rect x="324" y="206" width="28" height="40" rx="8" fill="#ffffff" opacity="0.18"/><rect x="326" y="200" width="24" height="8" rx="3" fill="#c9a36b"/>
        <g fill="#ffd27a" class="sr-twinkle">${flies}</g>
        ${srSparkleField(338, 228, 10, 15, 6, 0.75, 3)}${srSparkleField(338, 224, 28, 32, 8, 1, 7)}
    </g>`;
}
function srWrapText(s, n) {
    const words = String(s || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = '';
    words.forEach(w => { if ((cur + ' ' + w).trim().length > n && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
    if (cur) lines.push(cur);
    if (lines.length > 2) lines[1] = srClip(lines.slice(1).join(' '), n);
    return lines;
}

// ---------- המחשב (מהמפתח הראשון): שיחה בעץ ----------
// שלושה מסלולים לפי התסריטים שנשלחו - יום טוב / עמוס / קשה - כל אחד עם ענפים, ובסוף משימה קטנה 🎯.
// בכל שלב: "↩ חזרה" (צעד אחורה, לענות אחרת) ו"שיחה חדשה". אחרי יום עמוס / קשה, מי שחוזר למחשב באותו
// יום מקבל "חזרתי..." עם תסריט ההמשך. נשמרות רק הבחירות (לא מה שנכתב), רק במכשיר הזה ועד סוף היום.
// צומת: say = שורות המחשב, ואז אחד מ: opts ([תשובה, הצומת הבא]), task (משימה קטנה → next),
// write (כתיבה חופשית → next; בלי שורות → empty), breathe (5 נשימות → next), when (באיזו שעה + תזכורת → next),
// go (ממשיך לבד), end (סוף השיחה)
const PCX = {
    welcome: { say: ['pcx_back_hi'] },
    root: { say: ['pcx_hi'], opts: [['pcx_o_good', 'a'], ['pcx_o_busy', 'b'], ['pcx_o_hard', 'c']] },
    // 🟢 יום טוב
    a: { say: ['pcx_a_q'], opts: [['pcx_a_o1', 'a1'], ['pcx_a_o2', 'a2'], ['pcx_a_o3', 'a3']] },
    a1: { say: ['pcx_a1_q'], opts: [['pcx_a1_o1', 'a1a'], ['pcx_a1_o2', 'a1b'], ['pcx_a1_o3', 'a1c']] },
    a1a: { say: ['pcx_a1a_q'], opts: [['pcx_a1a_r1', 'a1a_t'], ['pcx_a1a_r2', 'a1a_t']] },
    a1a_t: { say: ['pcx_a1a_s'], task: 'a1a', next: 'a_end' },
    a1b: { say: ['pcx_a1b_q'], opts: [['pcx_a1b_r1', 'a1b_t'], ['pcx_a1b_r2', 'a1b_t']] },
    a1b_t: { say: ['pcx_a1b_s'], task: 'a1b', next: 'a_end' },
    a1c: { say: ['pcx_a1c_q'], opts: [['pcx_a1c_r1', 'a1c_t1'], ['pcx_a1c_r2', 'a1c_t2']] },
    a1c_t1: { say: ['pcx_a1c_s1'], task: 'a1c', next: 'a_end' },
    a1c_t2: { say: ['pcx_a1c_s2'], task: 'a1c', next: 'a_end' },
    a2: { say: ['pcx_a2_q'], opts: [['pcx_a2_o1', 'a2a'], ['pcx_a2_o2', 'a2b']] },
    a2a: { say: ['pcx_a2a_q'], opts: [['pcx_a2a_r1', 'a2a_t'], ['pcx_a2a_r2', 'a2a_t']] },
    a2a_t: { say: ['pcx_a2a_s'], task: 'a2a', next: 'a_end' },
    a2b: { say: ['pcx_a2b_q'], opts: [['pcx_a2b_r1', 'a2b_t'], ['pcx_a2b_r2', 'a2b_t']] },
    a2b_t: { say: ['pcx_a2b_s'], task: 'a2b', next: 'a_end' },
    a3: { say: ['pcx_a3_q'], opts: [['pcx_a3_o1', 'a3a'], ['pcx_a3_o2', 'a3b']] },
    a3a: { say: ['pcx_a3a_q'], opts: [['pcx_a3a_r1', 'a3a_t'], ['pcx_a3a_r2', 'a3a_t']] },
    a3a_t: { say: ['pcx_a3a_s'], task: 'a3a', next: 'a_end' },
    a3b: { say: ['pcx_a3b_q'], opts: [['pcx_a3b_r1', 'a3b_t'], ['pcx_a3b_r2', 'a3b_t']] },
    a3b_t: { say: ['pcx_a3b_s'], task: 'a3b', next: 'a_end' },
    a_end: { say: ['pcx_a_end'], end: true },
    // 🟡 יום עמוס
    b: { say: ['pcx_b_q'], opts: [['pcx_b_o1', 'b1'], ['pcx_b_o2', 'b2'], ['pcx_b_o3', 'b3']] },
    b1: { say: ['pcx_b1_q'], opts: [['pcx_b1_o1', 'b1a'], ['pcx_b1_o2', 'b1b']] },
    b1a: { say: ['pcx_b1a_q'], opts: [['pcx_b1a_r1', 'b1a_t'], ['pcx_b1a_r2', 'b1a_t']] },
    b1a_t: { say: ['pcx_b1a_s'], task: 'b1a', next: 'b_end' },
    b1b: { say: ['pcx_b1b_q'], opts: [['pcx_b1b_r1', 'b1b_t'], ['pcx_b1b_r2', 'b1b_t']] },
    b1b_t: { say: ['pcx_b1b_s'], task: 'b1b', next: 'b_end' },
    b2: { say: ['pcx_b2_q'], opts: [['pcx_b2_o1', 'b2a'], ['pcx_b2_o2', 'b2b']] },
    b2a: { say: ['pcx_b2a_q'], opts: [['pcx_b2a_r1', 'b2a_t'], ['pcx_b2a_r2', 'b2a_t']] },
    b2a_t: { say: ['pcx_b2a_s'], task: 'b2a', next: 'b_end' },
    b2b: { say: ['pcx_b2b_q'], opts: [['pcx_b2b_r1', 'b2b_t']] },
    b2b_t: { say: ['pcx_b2b_s'], task: 'b2b', next: 'b2b_ask' },
    b2b_ask: { say: ['pcx_b2b_ask'], opts: [['pcx_b2b_yes', 'b2b_w'], ['pcx_b2b_no', 'b_end']] },
    b2b_w: { write: 'dump', next: 'b2b_wd', empty: 'b_end' },
    b2b_wd: { say: ['pcx_dump_done_s'], go: 'b_end' },
    b3: { say: ['pcx_b3_q'], opts: [['pcx_b3_o1', 'b3a'], ['pcx_b3_o2', 'b3b']] },
    b3a: { say: ['pcx_b3a_q'], opts: [['pcx_b3a_r1', 'b3a_t'], ['pcx_b3a_r2', 'b3a_t']] },
    b3a_t: { say: ['pcx_b3a_s'], task: 'b3a', next: 'b3a_when' },
    b3a_when: { say: ['pcx_b3a_ask'], when: true, next: 'b_end' },
    b3b: { say: ['pcx_b3b_q'], opts: [['pcx_b3b_r1', 'b3b_t']] },
    b3b_t: { say: ['pcx_b3b_s'], task: 'b3b', next: 'b_end' },
    b_end: { say: ['pcx_b_end1', 'pcx_b_end2'], end: true },
    // 🟡 חוזרים אחרי יום עמוס
    br: { say: ['pcx_br_q'], opts: [['pcx_br_o1', 'br1'], ['pcx_br_o2', 'br2'], ['pcx_br_o3', 'br3']] },
    br1: { say: ['pcx_br1_q'], opts: [['pcx_br1_r1', 'br1_t1'], ['pcx_br1_r2', 'br1_t2']] },
    br1_t1: { say: ['pcx_br1_s1'], task: 'br1', next: 'here_end' },
    br1_t2: { say: ['pcx_br1_s2'], task: 'br1', next: 'here_end' },
    br2: { say: ['pcx_br2_q'], opts: [['pcx_br2_r1', 'br2_t']] },
    br2_t: { say: ['pcx_br2_s'], task: 'br2', next: 'here_end' },
    br3: { say: ['pcx_br3_q'], opts: [['pcx_br3_r1', 'br3_t']] },
    br3_t: { say: ['pcx_br3_s'], task: 'br3', next: 'here_end' },
    // 🔴 יום קשה
    c: { say: ['pcx_c_q'], opts: [['pcx_c_o1', 'c1'], ['pcx_c_o2', 'c2'], ['pcx_c_o3', 'c3'], ['pcx_c_o4', 'c4']] },
    c1: { say: ['pcx_c1_q'], opts: [['pcx_c1_o1', 'c1a'], ['pcx_c1_o2', 'c1b']] },
    c1a: { say: ['pcx_c1a_q'], opts: [['pcx_c1a_r1', 'c1a_t'], ['pcx_c1a_r2', 'c1a_t']] },
    c1a_t: { say: ['pcx_c1a_s'], task: 'c1a', next: 'c_end' },
    c1b: { say: ['pcx_c1b_q'], opts: [['pcx_c1b_r1', 'c1b_t']] },
    c1b_t: { say: ['pcx_c1b_s'], task: 'c1b', next: 'c_end' },
    c2: { say: ['pcx_c2_q'], opts: [['pcx_c2_o1', 'c2a'], ['pcx_c2_o2', 'c2b']] },
    c2a: { say: ['pcx_c2a_q'], opts: [['pcx_c2a_r1', 'c2a_w'], ['pcx_c2a_r2', 'c2a_t']] },
    c2a_w: { write: 'vent', next: 'c2a_wt', empty: 'c2a_t' },
    c2a_wt: { say: ['pcx_vent_s'], task: 'c2a', next: 'c_end' },
    c2a_t: { say: ['pcx_c2a_s'], task: 'c2a', next: 'c_end' },
    c2b: { say: ['pcx_c2b_q'], opts: [['pcx_c2b_r1', 'c2b_t']] },
    c2b_t: { say: ['pcx_c2b_s'], task: 'c2b', next: 'c_end' },
    c3: { say: ['pcx_c3_q'], opts: [['pcx_c3_o1', 'c3a'], ['pcx_c3_o2', 'c3b']] },
    c3a: { say: ['pcx_c3a_q'], opts: [['pcx_c3a_r1', 'c3a_t']] },
    c3a_t: { say: ['pcx_c3a_s'], task: 'c3a', next: 'c_end' },
    c3b: { say: ['pcx_c3b_q'], opts: [['pcx_c3b_r1', 'c3b_t']] },
    c3b_t: { say: ['pcx_c3b_s'], task: 'c3b', next: 'c_end' },
    c4: { say: ['pcx_c4_q'], opts: [['pcx_c4_o1', 'c4a_t'], ['pcx_c4_o2', 'c4b_t']] },
    c4a_t: { say: ['pcx_c4a_s'], task: 'c4a', next: 'c_end' },
    c4b_t: { say: ['pcx_c4b_s'], task: 'c4b', next: 'c_end' },
    c_end: { say: ['pcx_c_end1', 'pcx_c_end2'], end: true },
    // 🔴 חוזרים אחרי יום קשה
    cr: { say: ['pcx_cr_q'], opts: [['pcx_cr_o1', 'cr1'], ['pcx_cr_o2', 'cr2'], ['pcx_cr_o3', 'cr3']] },
    cr1: { say: ['pcx_cr1_s'], go: 'here_end' },
    cr2: { say: ['pcx_cr2_s'], opts: [['pcx_cr2_o1', 'cr2_b'], ['pcx_cr2_o2', 'cr2_w']] },
    cr2_b: { breathe: true, next: 'cr2_bd' },
    cr2_bd: { say: ['pcx_breath_done'], go: 'here_end' },
    cr2_w: { write: 'three', next: 'cr2_wd', empty: 'here_end' },
    cr2_wd: { say: ['pcx_vent_s'], go: 'here_end' },
    cr3: { say: ['pcx_cr3_s'], go: 'here_end' },
    here_end: { say: ['pcx_here_end'], end: true },
    // 🤖 מה שנכתב חופשי ותשובת ה-AI (room-pc-ai): { node: 'ai', said, reply, task?, added? }
    ai: { ai: true },
};
const PCX_ROOT_PATHS = ['a', 'b', 'c'];
const PCX_WHEN = [0, 30, 60]; // "עכשיו" / "בעוד חצי שעה" / "בעוד שעה"
let pcState = null; // { el, lines, history: [{ node, pick, opts?, lines?, time? }], timers, busy, saved, writing }

// עד 2026-12-19 השיחה נשמרה רק במכשיר ועד סוף היום (המפתח הזה). נשאר רק כדי למחוק את מה שנשאר ממנו
function pcStoreKey() { return `weekwise_room_pc_${currentUserId || 'me'}`; }

// 💾 השיחות נשמרות בחשבון, בכל המכשירים (room_pc_chats; בקשתה 2026-12-19: "אפשר לשמור שיחות כמו בגמיני ויש היסטוריה
// בצד בקטן", ובשאלה: "בחשבון, בכל המכשירים"). כל שיחה = שורה אחת עם כל מה שבמסך. נשמרת רק שיחה שכבר ענו בה משהו,
// רגע אחרי כל שינוי. כל שיחה נמחקת לבד מ"השיחות שלי"
const PC_SAVE_DELAY = 700;
const PC_LIST_MAX = 60;
function pcCanSync() { return !!(supabaseClient && currentUserId); }
function pcAnswered(history) { return (history || []).some(e => e && (e.node === 'ai' || (e.pick !== undefined && e.pick !== null))); }
// הכותרת ברשימה: מה שנכתב ל-AI ראשון, אחר כך מה שנכתב חופשי (גם "טוב" שהתחבר לכפתור), ואם אין - התשובה
// הראשונה שנבחרה (מילים שלמות, לא חותכים באמצע)
function pcTitleOf(history) {
    const said = history.find(e => e.node === 'ai') || history.find(e => e.lines && e.lines.length) || history.find(e => e.said);
    let s = said ? (said.said || (said.lines && said.lines[0]) || '') : '';
    if (!s) { const e = history.find(x => x.node !== 'welcome' && x.pick !== undefined && x.pick !== null); s = e ? (pcMeText(e) || '') : ''; }
    s = pcNoEmoji(String(s).replace(/\s+/g, ' ')).trim();
    if (s.length > 70) { const cut = s.slice(0, 70); s = cut.slice(0, Math.max(cut.lastIndexOf(' '), 40)); }
    return s;
}
function pcSnapshot(st) {
    return st.history.map(e => {
        const o = { node: e.node };
        ['pick', 'opts', 'time', 'lines', 'said', 'reply', 'task', 'added'].forEach(k => { if (e[k] !== undefined && e[k] !== null) o[k] = e[k]; });
        return o;
    });
}
function pcSave() {
    if (!pcState) return;
    clearTimeout(pcState.saveTimer);
    pcState.saveTimer = setTimeout(() => pcSaveNow(), PC_SAVE_DELAY);
}
async function pcSaveNow(st = pcState) {
    if (!st || !pcCanSync()) return;
    clearTimeout(st.saveTimer);
    st.saveTimer = null;
    const history = pcSnapshot(st);
    // שיחה שחזרו בה עד ההתחלה (בלי שום תשובה) - נמחקת, לא נשארת ריקה ברשימה
    if (!pcAnswered(history)) {
        if (st.chatId) { const id = st.chatId; st.chatId = null; await supabaseClient.from('room_pc_chats').delete().eq('id', id).eq('user_id', currentUserId); pcListDrop(id); }
        return;
    }
    const row = { title: pcTitleOf(history), history, updated_at: new Date().toISOString() };
    // שמירה אחת בכל פעם: מה שהשתנה בזמן השמירה נשמר מיד אחריה (וכך שיחה חדשה לא נוצרת פעמיים)
    if (st.saving) { st.saveAgain = true; return; }
    st.saving = true;
    // seq משתנה כשעוברים לשיחה אחרת (חדשה / מהרשימה): המספר של שיחה שנוצרה עכשיו שייך רק לשיחה שממנה נשמרה
    const seq = st.seq;
    let id = st.chatId;
    try {
        if (id) {
            await supabaseClient.from('room_pc_chats').update(row).eq('id', id).eq('user_id', currentUserId);
        } else {
            const { data } = await supabaseClient.from('room_pc_chats').insert({ ...row, user_id: currentUserId }).select('id').single();
            id = data && data.id ? data.id : null;
            if (id && st.seq === seq) st.chatId = id;
        }
        if (id) pcListPut({ id, title: row.title, updated_at: row.updated_at });
    } catch { /* בפעם הבאה */ }
    st.saving = false;
    if (st.saveAgain) { st.saveAgain = false; pcSaveNow(st); }
}
// יוצאים מהמחשב (או מהחדר): מה שעוד לא נשמר נשמר עכשיו
function pcClose() {
    if (!pcState) return;
    const st = pcState;
    pcStopTimers();
    if (st.saveTimer) pcSaveNow(st);
    st.el.remove();
    pcState = null;
}
async function pcFetchList() {
    if (!pcCanSync()) return [];
    try {
        const { data } = await supabaseClient.from('room_pc_chats').select('id, title, updated_at').eq('user_id', currentUserId).order('updated_at', { ascending: false }).limit(PC_LIST_MAX);
        return data || [];
    } catch { return []; }
}
async function pcFetchChat(id) {
    if (!pcCanSync()) return null;
    try {
        const { data } = await supabaseClient.from('room_pc_chats').select('history').eq('id', id).eq('user_id', currentUserId).maybeSingle();
        const h = data && Array.isArray(data.history) ? data.history.filter(e => e && PCX[e.node]) : null;
        return h && h.length ? h : null;
    } catch { return null; }
}
function pcListPut(item) {
    if (!pcState) return;
    pcState.chats = [item, ...(pcState.chats || []).filter(c => c.id !== item.id)];
    pcHistRender();
}
function pcListDrop(id) {
    if (!pcState) return;
    pcState.chats = (pcState.chats || []).filter(c => c.id !== id);
    pcHistRender();
}
// באיזה מסלול השיחה (בשביל ההמשך כשחוזרים): לפי התשובה הראשונה, או לפי "חזרתי..."
function pcPathOf(history) {
    let path = null;
    (history || []).forEach(e => {
        if (e.node === 'root' && typeof e.pick === 'number') path = PCX_ROOT_PATHS[e.pick] || null;
        if (e.node === 'br') path = 'b';
        if (e.node === 'cr') path = 'c';
    });
    return path;
}
function pcLast() { return pcState.history[pcState.history.length - 1]; }
function pcOpts(entry) { return entry.opts || PCX[entry.node].opts || null; }
function pcStopTimers() {
    if (!pcState) return;
    pcState.timers.forEach(id => clearTimeout(id));
    pcState.timers = [];
    pcState.busy = false;
    pcState.lines.querySelectorAll('.sr-crt-typing, .sr-crt-breath-box').forEach(el => el.remove());
}
function pcLater(fn, ms) { const id = setTimeout(fn, ms); pcState.timers.push(id); return id; }
function pcReducedMotion() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
// השאלה שעניתי עליה נשארת בעין (לפי בקשה מפורשת: "הצהוב עולה למעלה והשאלה הקודמת מוסתרת"): מה שלפניה
// מתכווץ, והגלילה נעצרת על השאלה הקודמת כל עוד רואים גם את תחילת הכפתורים; אחרת - השאלה החדשה למעלה
function pcCondense() {
    const kids = Array.from(pcState.lines.children);
    let me = -1;
    kids.forEach((k, i) => { if (k.classList.contains('sr-crt-me')) me = i; });
    let i = (me < 0 ? kids.length : me) - 1;
    while (i >= 0 && !kids[i].classList.contains('sr-crt-bot')) i--;
    while (i > 0 && kids[i - 1].classList.contains('sr-crt-bot') && !kids[i - 1].classList.contains('sr-crt-meta')) i--;
    const anchor = me >= 0 && i >= 0 ? i : -1;
    kids.forEach((k, j) => k.classList.toggle('is-old', anchor > 0 && j < anchor && !k.classList.contains('sr-crt-meta')));
    pcState.anchor = anchor >= 0 ? kids[anchor] : null;
}
function pcScroll() {
    const l = pcState.lines;
    const bottom = Math.max(0, l.scrollHeight - l.clientHeight);
    const a = pcState.anchor;
    if (!a || !a.isConnected) { l.scrollTop = bottom; return; }
    const box = l.getBoundingClientRect();
    const rel = el => el.getBoundingClientRect().top - box.top + l.scrollTop;
    const top = Math.max(0, rel(a) - 6);
    if (top >= bottom) { l.scrollTop = bottom; return; }
    const ctrl = l.querySelector('.sr-crt-ctrl');
    if (!ctrl || rel(ctrl) + ctrl.offsetHeight - top <= l.clientHeight) { l.scrollTop = top; return; }
    const kids = Array.from(l.children);
    const meIdx = kids.map(k => k.classList.contains('sr-crt-me')).lastIndexOf(true);
    const newQ = kids.slice(meIdx + 1).find(k => k.classList.contains('sr-crt-bot') && !k.classList.contains('sr-crt-typing'));
    l.scrollTop = newQ ? Math.min(bottom, Math.max(0, rel(newQ) - 6)) : bottom;
}

// טקסט חופשי במקום כפתור (לפי בקשה מפורשת): מתחברים לתשובה הכי קרובה. מ-2026-12-19 רק לטקסט קצר (עד 3 מילים, כמו
// "טוב" / "בעוד שעה") - כל השאר נענה ב-AI (pcAsk). ההתאמה כאן במכשיר. מילים משותפות עם התשובה (עם ובלי ו/ה/ב/ל/מ/ש/כ בהתחלה, ובלי
// אותיות סופיות), ולשאלות הקצרות גם מילים נרדפות. אם אין שום רמז - שואלים מה הכי קרוב, והכפתורים נשארים
const PCX_HINTS = {
    pcx_o_good: 'טוב טובה טובים מעולה מצוין מצוינת נהדר נפלא שמח שמחה כיף אחלה סבבה בסדר אנרגיה פרודוקטיבי פרודוקטיבית מדהים מדהימה רגוע רגועה good great happy fine okay awesome amazing productive energy nice calm',
    pcx_o_busy: 'עמוס עמוסה לחוץ לחוצה לחץ הרבה מלא מלאה רץ רצה ריצות זמן משימות עבודה מטורף מטורפת בלגן טירוף שנייה busy stressed rushed hectic lot work tasks crazy time',
    pcx_o_hard: 'קשה רע רעה עצוב עצובה עייף עייפה תשוש תשושה מותש מותשת גמור גמורה שבור שבורה כבד כבדה בוכה בכיתי כועס כועסת מדוכא מדוכאת מבואס מבואסת גרוע נורא hard bad sad tired exhausted heavy cry cried angry down awful terrible',
    pcx_task_today: 'להוסיף תוסיף תוסיפי תכניס היום יומן רשימה add today list calendar',
    pcx_when_0: 'עכשיו מיד כבר now right away',
    pcx_when_1: 'חצי 30 half',
    pcx_when_2: 'שעה 60 hour',
    pcx_back_resume: 'להמשיך המשך נמשיך חזרה continue resume back',
    pcx_new: 'חדשה חדש מההתחלה new start over',
};
// מילים נרדפות בשאר 31 השפות (העברית והאנגלית שלמעלה נספרות תמיד, גם כי יש מי שכותבים באנגלית בכל שפה).
// n = מילות שלילה ("לא טוב" ≠ טוב), s = מילים בלי משמעות שלא נספרות. ביפנית, סינית ותאית אין רווחים - שם הרמזים
// נמצאים בתוך הטקסט ומילים מופרדות עם Intl.Segmenter
const PCX_HINT_KEYS = { pcx_o_good: 'good', pcx_o_busy: 'busy', pcx_o_hard: 'hard', pcx_task_today: 'today', pcx_when_0: 'now', pcx_when_1: 'half', pcx_when_2: 'hour', pcx_back_resume: 'resume', pcx_new: 'fresh' };
const PCX_HINTS_LANG = {
    es: { good: 'bien bueno buena genial excelente feliz contento contenta tranquilo tranquila productivo productiva energía increíble estupendo estupenda fenomenal guay', busy: 'ocupado ocupada estresado estresada agobiado agobiada lleno llena mucho muchas prisa corriendo trabajo tareas loco locura caos tiempo', hard: 'mal malo mala triste cansado cansada agotado agotada difícil duro dura pesado pesada horrible terrible fatal llorando lloré enfadado enfadada enojado enojada deprimido deprimida', today: 'añadir agregar hoy agenda lista calendario', now: 'ahora ya enseguida', half: 'media 30 mitad', hour: 'hora 60', resume: 'seguir continuar volver retomar', fresh: 'nueva nuevo empezar inicio', n: 'no nada nunca ni', s: 'el la los las un una unos unas de del y e o u que en al mi mis me te se es son fue era muy pero por para con sin lo le les su sus este esta esto eso día he ha estoy estaba estar soy poco' },
    fr: { good: 'bien bon bonne super génial excellent excellente heureux heureuse content contente calme serein sereine productif productive énergie top cool formidable', busy: 'occupé occupée chargé chargée stressé stressée débordé débordée plein pleine beaucoup course courir travail tâches fou folle chaos temps', hard: 'mal mauvais mauvaise triste fatigué fatiguée épuisé épuisée difficile dur dure lourd lourde horrible terrible pleure pleuré énervé énervée fâché fâchée déprimé déprimée nul', today: 'ajouter aujourd agenda liste calendrier', now: 'maintenant immédiatement direct', half: 'demi demie 30', hour: 'heure 60', resume: 'continuer reprendre retour revenir', fresh: 'nouvelle nouveau recommencer début', n: 'pas ne non jamais rien', s: 'le la les un une des de du et ou que qui en au aux mon ma mes me te se je tu il elle est suis était très mais pour par avec sans ce cet cette ça ai été être peu journée jour' },
    ar: { good: 'جيد جيدة جميل رائع رائعة ممتاز ممتازة سعيد سعيدة مبسوط مبسوطة تمام بخير منتج منتجة طاقة هادئ هادئة حلو حلوة كويس كويسة', busy: 'مشغول مشغولة مضغوط مضغوطة ضغط كثير مليء مزدحم زحمة ركض عمل شغل مهام مجنون فوضى وقت', hard: 'صعب صعبة سيء سيئة سيئ حزين حزينة تعبان تعبانة متعب متعبة مرهق مرهقة منهك منهكة ثقيل ثقيلة بكيت غاضب غاضبة زعلان زعلانة مكتئب مكتئبة فظيع', today: 'اضف أضف اضافة اليوم القائمة التقويم', now: 'الآن حالا فورا', half: 'نصف 30', hour: 'ساعة 60', resume: 'متابعة استمرار إكمال رجوع', fresh: 'جديد جديدة البداية', n: 'لا ليس لست مش مو غير', s: 'في من إلى على عن مع او أو ثم ان أن انا أنا انت أنت هو هي هذا هذه ذلك كان كانت يوم جدا لكن قد كل بعض شوية' },
    ru: { good: 'хорошо хороший хорошая отлично отличный отличная прекрасно супер класс счастлив счастлива рад рада доволен довольна спокойно спокоен спокойна продуктивно продуктивный энергия бодро бодрый', busy: 'занят занята загружен загружена много стресс напряжённо беготня бегаю работа работы задачи дела безумный безумие хаос время некогда', hard: 'плохо плохой плохая грустно грустный грустная устал устала усталость измотан измотана тяжело тяжёлый трудно ужасно плакала плакал плачу злой злая злюсь депрессия подавлен подавлена паршиво', today: 'добавить добавь сегодня список календарь', now: 'сейчас сразу немедленно', half: 'полчаса половина 30', hour: 'час 60', resume: 'продолжить продолжаем назад вернуться', fresh: 'новый новая заново сначала', n: 'не нет ни', s: 'и в во на с со по к ко от до у о об за из это что как но а или же бы был была было я ты он она мне меня мой моя очень так уже ещё день просто немного' },
    de: { good: 'gut super toll prima klasse glücklich froh zufrieden ruhig entspannt produktiv energie wunderbar großartig spitze', busy: 'beschäftigt voll stress gestresst hektisch viel viele arbeit aufgaben verrückt chaos zeit eilig gehetzt', hard: 'schlecht schlimm traurig müde erschöpft kaputt schwer schwierig furchtbar schrecklich geweint weine wütend sauer deprimiert niedergeschlagen mies', today: 'hinzufügen heute liste kalender eintragen', now: 'jetzt sofort gleich', half: 'halbe halb 30', hour: 'stunde 60', resume: 'weiter fortsetzen zurück', fresh: 'neu neues neuer neustart anfang', n: 'nicht kein keine nein nie', s: 'der die das den dem des ein eine einen einem und oder aber in im an am auf mit von zu zum zur ich du er sie es mir mich mein meine ist bin war sehr so schon noch tag einfach etwas bisschen' },
    pt: { good: 'bem bom boa ótimo ótima excelente feliz contente tranquilo tranquila produtivo produtiva energia incrível maravilhoso maravilhosa legal', busy: 'ocupado ocupada estressado estressada corrido corrida cheio cheia muito muita pressa correndo trabalho tarefas louco louca caos tempo', hard: 'mal ruim triste cansado cansada exausto exausta esgotado esgotada difícil pesado pesada horrível terrível chorei chorando bravo brava irritado irritada deprimido deprimida péssimo péssima', today: 'adicionar hoje agenda lista calendário', now: 'agora já', half: 'meia 30 metade', hour: 'hora 60', resume: 'continuar voltar retomar', fresh: 'nova novo recomeçar começo', n: 'não nada nunca nem', s: 'o a os as um uma de do da dos das e ou que em no na nos nas ao meu minha me te se é foi era mas por para com sem isso isto esse essa este esta dia estou estava sou pouco' },
    ja: { good: '良い 良かった 良く いい よかった よく 最高 楽しい 嬉しい うれしい 元気 順調 幸せ 穏やか 落ち着 はかど 充実 好調', busy: '忙し バタバタ 慌ただし 余裕がない 時間がない 仕事 タスク 追われ ストレス 大変 いっぱい', hard: '悪い 最悪 つらい 辛い 疲れ くたくた へとへと しんどい 重い 悲しい 泣 怒 落ち込 だるい ひどい 苦し', today: '追加 今日 予定 リスト カレンダー', now: '今 すぐ', half: '30 半', hour: '1時間 60 時間', resume: '続け 戻', fresh: '新しい 最初 はじめから', n: 'ない なかった じゃない ません', s: 'は が を に で と も の か よ ね な て た だ です ます でした した する ちょっと とても すごく' },
    zh: { good: '好 不错 很棒 棒 开心 高兴 快乐 顺利 轻松 平静 高效 精神 精力 满意 舒服', busy: '忙 忙碌 很多 事情多 压力 紧张 赶 工作 任务 没时间 时间不够 乱 疯狂', hard: '不好 糟糕 难过 伤心 累 疲惫 疲倦 辛苦 难 沉重 哭 生气 郁闷 抑郁 烦 崩溃 差', today: '添加 加入 今天 日程 清单 日历', now: '现在 马上 立刻', half: '半 30', hour: '小时 60', resume: '继续 返回 回到', fresh: '新的 重新 从头', n: '不 没 没有 别', s: '的 了 是 我 你 他 她 很 也 都 在 和 有 就 还 吧 吗 呢 啊 一 个 这 那' },
    hi: { good: 'अच्छा अच्छी बढ़िया शानदार खुश मज़ा मजा मस्त शांत ठीक उत्पादक ऊर्जा बेहतरीन', busy: 'व्यस्त भागदौड़ ज़्यादा ज्यादा तनाव दबाव काम टास्क कार्य समय पागल अफरातफरी', hard: 'बुरा बुरी खराब ख़राब दुखी उदास थका थकी थकान मुश्किल कठिन भारी रोया रोई गुस्सा परेशान निराश बेकार', today: 'जोड़ें जोड़ो आज सूची कैलेंडर', now: 'अभी तुरंत', half: 'आधा आधे 30', hour: 'घंटा घंटे 60', resume: 'जारी आगे वापस', fresh: 'नई नया शुरू', n: 'नहीं मत', s: 'है हैं था थी थे मैं मेरा मेरी मुझे तुम आप का की के को में से पर और या भी तो बहुत ही यह वह दिन' },
    ko: { good: '좋아 좋았 좋은 좋다 좋고 좋지 좋네 괜찮 최고 행복 기뻐 기쁘 즐거 신나 평온 차분 생산적 에너지 상쾌', busy: '바빠 바쁘 바빴 정신없 할일 많아 많았 스트레스 급해 시간없', hard: '힘들 힘든 나빠 나쁘 나빴 슬퍼 슬프 피곤 지쳐 지친 무거 우울 화나 화가 짜증 울었 최악 별로', today: '추가 오늘 목록 캘린더 일정', now: '지금 바로', half: '30 반', hour: '시간 60', resume: '계속 돌아', fresh: '새로 처음', n: '안 않 못 아니', s: '나 저 너 그 이 그리고 그런데 하지만 정말 너무 진짜 좀 조금 아주 그냥' },
    tr: { good: 'iyi güzel harika süper mutlu keyifli sakin huzurlu verimli enerji enerjik müthiş şahane', busy: 'yoğun meşgul koşturma koşuşturma stres stresli telaş iş işler görev görevler deli kaos zaman vakit', hard: 'kötü berbat üzgün mutsuz yorgun bitkin tükenmiş zor ağır ağladım ağlıyorum kızgın sinirli depresif moral bozuk', today: 'ekle bugün liste takvim', now: 'şimdi hemen', half: 'yarım 30', hour: 'saat 60', resume: 'devam geri', fresh: 'yeni baştan', n: 'değil yok hiç', s: 've veya ile ama ben sen bir bu şu da de çok gün biraz gibi için mi mı' },
    id: { good: 'baik bagus senang gembira hebat mantap asyik tenang santai produktif energi semangat keren', busy: 'sibuk padat stres tertekan banyak buru kerja pekerjaan tugas gila kacau waktu', hard: 'buruk jelek sedih capek lelah letih berat sulit susah parah menangis nangis marah kesal depresi', today: 'tambah tambahkan daftar kalender', now: 'sekarang langsung segera', half: 'setengah 30', hour: 'jam 60', resume: 'lanjut lanjutkan kembali', fresh: 'baru ulang awal', n: 'tidak tak bukan enggak nggak gak', s: 'dan atau tapi yang di ke dari ini itu aku saya kamu dia sangat sekali sudah juga hari agak' },
    it: { good: 'bene buono buona benissimo ottimo ottima felice contento contenta tranquillo tranquilla produttivo produttiva energia fantastico fantastica splendido splendida', busy: 'impegnato impegnata pieno piena stressato stressata tanto tanta tanti fretta correre corsa lavoro compiti pazzesco caos tempo', hard: 'male brutto brutta triste stanco stanca esausto esausta difficile duro dura pesante orribile terribile pianto piango arrabbiato arrabbiata depresso depressa giù', today: 'aggiungi aggiungere oggi agenda lista calendario', now: 'adesso subito', half: 'mezz mezza mezzo 30', hour: 'ora 60', resume: 'continuare continua riprendere tornare', fresh: 'nuova nuovo ricominciare inizio', n: 'non niente mai', s: 'il lo la gli le un uno una di del della e o che in al mi me ti si è sono era ero molto ma per con senza questo questa quello giornata giorno' },
    vi: { good: 'tốt tuyệt vui hạnh phúc ổn khỏe thoải mái bình yên năng suất năng lượng', busy: 'bận rộn căng thẳng áp lực nhiều việc vội gấp hỗn loạn thời gian', hard: 'tệ xấu buồn mệt mỏi kiệt sức khó nặng nề khóc giận bực chán', today: 'thêm hôm nay danh sách lịch', now: 'ngay liền bây', half: 'nửa 30 rưỡi', hour: 'tiếng giờ 60', resume: 'tiếp tục quay lại', fresh: 'mới đầu', n: 'không chẳng chưa', s: 'tôi mình bạn là của và hoặc nhưng thì có một những các rất quá đã đang này đó ngày hơi' },
    pl: { good: 'dobrze dobry dobra super świetnie świetny świetna szczęśliwy szczęśliwa zadowolony zadowolona spokojnie spokojny spokojna produktywnie produktywny energia wspaniale fajnie', busy: 'zajęty zajęta zabiegany zabiegana dużo stres zestresowany zestresowana napięty gonitwa praca pracy zadania szalony chaos czas', hard: 'źle zły zła smutno smutny smutna zmęczony zmęczona wyczerpany wyczerpana ciężko ciężki trudno okropnie strasznie płakałam płakałem płaczę wściekły wściekła przygnębiony przygnębiona kiepsko', today: 'dodaj dodać dzisiaj dziś lista kalendarz', now: 'teraz zaraz natychmiast', half: 'pół połowa 30', hour: 'godzina godzinę 60', resume: 'dalej kontynuuj wróć powrót', fresh: 'nowa nowy początek', n: 'nie nic nigdy', s: 'w we na z ze do od o u za po ale lub czy to że jak a ja ty mi mnie mój moja jest był była bardzo już jeszcze dzień trochę się' },
    th: { good: 'ดี สบาย มีความสุข สุข สนุก เยี่ยม สุดยอด ผ่อนคลาย สงบ มีพลัง ราบรื่น', busy: 'ยุ่ง วุ่น งานเยอะ เยอะ เครียด กดดัน รีบ งาน ไม่มีเวลา', hard: 'แย่ ไม่ดี เศร้า เหนื่อย เพลีย หมดแรง หนัก ยาก ร้องไห้ โกรธ หงุดหงิด ท้อ', today: 'เพิ่ม วันนี้ รายการ ปฏิทิน', now: 'ตอนนี้ เดี๋ยวนี้ ทันที', half: 'ครึ่ง 30', hour: 'ชั่วโมง 60', resume: 'ต่อ กลับ', fresh: 'ใหม่ เริ่ม', n: 'ไม่', s: '' },
    ur: { good: 'اچھا اچھی بہترین زبردست خوش مزہ مزے پرسکون سکون ٹھیک توانائی شاندار', busy: 'مصروف بھاگ دوڑ زیادہ دباؤ ٹینشن کام کاموں وقت پاگل افراتفری', hard: 'برا بری خراب اداس دکھی تھکا تھکی تھکن مشکل بھاری رویا روئی غصہ پریشان مایوس بیکار', today: 'شامل آج فہرست کیلنڈر', now: 'ابھی فوراً', half: 'آدھا آدھے 30', hour: 'گھنٹا گھنٹے 60', resume: 'جاری آگے واپس', fresh: 'نئی نیا شروع', n: 'نہیں نہ مت', s: 'ہے ہیں تھا تھی تھے میں میرا میری مجھے تم آپ کا کی کے کو سے پر اور یا بھی تو بہت ہی یہ وہ دن' },
    bn: { good: 'ভালো ভাল দারুণ চমৎকার খুশি আনন্দ মজা শান্ত ঠিক শক্তি অসাধারণ', busy: 'ব্যস্ত দৌড়ঝাঁপ অনেক চাপ টেনশন কাজ সময় পাগল বিশৃঙ্খল', hard: 'খারাপ দুঃখ দুঃখী ক্লান্ত কঠিন ভারী কেঁদেছি কান্না রাগ বিরক্ত হতাশ বাজে', today: 'যোগ আজ তালিকা ক্যালেন্ডার', now: 'এখন এখনই', half: 'আধা আধ 30', hour: 'ঘণ্টা 60', resume: 'চালিয়ে ফিরে', fresh: 'নতুন শুরু', n: 'না নয় নেই', s: 'আমি আমার আমাকে তুমি আপনি এবং বা কিন্তু এই সেই খুব ছিল আছে দিন একটু' },
    sw: { good: 'nzuri vizuri poa safi furaha nimefurahi mzuri tulivu salama nguvu bora', busy: 'shughuli mengi msongo haraka kazi majukumu wazimu fujo muda', hard: 'mbaya vibaya huzuni nimechoka uchovu choka ngumu mzito nzito nililia lia hasira nimekasirika', today: 'ongeza leo orodha kalenda', now: 'sasa hivi', half: 'nusu 30', hour: 'saa 60', resume: 'endelea rudi', fresh: 'mpya upya mwanzo', n: 'si sio hapana sikuwa haikuwa', s: 'na ya wa za la kwa ni katika mimi wewe yeye hii hiyo sana siku kidogo' },
    uk: { good: 'добре добрий добра чудово чудовий чудова супер клас щасливий щаслива радий рада задоволений задоволена спокійно спокійний спокійна продуктивно продуктивний енергія бадьоро', busy: 'зайнятий зайнята завантажений завантажена багато стрес напружено біганина робота роботи завдання справи шалений хаос час ніколи', hard: 'погано поганий погана сумно сумний сумна втомився втомилася втома виснажений виснажена важко важкий жахливо плакала плакав плачу злий зла злюся депресія пригнічений пригнічена', today: 'додати додай сьогодні список календар', now: 'зараз одразу негайно', half: 'півгодини половина 30', hour: 'година годину 60', resume: 'продовжити далі назад повернутися', fresh: 'новий нова заново спочатку', n: 'не ні', s: 'і й та в у на з із зі по до від о за це що як але а або ж б був була було я ти він вона мені мене мій моя дуже так вже ще день просто трохи' },
    el: { good: 'καλά καλή καλός ωραία υπέροχα υπέροχη χαρούμενος χαρούμενη ευτυχισμένος ευτυχισμένη ήρεμος ήρεμη παραγωγικός παραγωγική ενέργεια φανταστικά', busy: 'απασχολημένος απασχολημένη πιεσμένος πιεσμένη πολλά άγχος τρέξιμο τρέχω δουλειά δουλειές εργασίες τρελό χάος χρόνος', hard: 'άσχημα κακά κακή κακός λυπημένος λυπημένη στενοχωρημένος στενοχωρημένη κουρασμένος κουρασμένη εξαντλημένος εξαντλημένη δύσκολα δύσκολη βαρύ βαριά έκλαψα κλαίω θυμωμένος θυμωμένη θλίψη χάλια', today: 'πρόσθεσε προσθήκη σήμερα λίστα ημερολόγιο', now: 'τώρα αμέσως', half: 'μισή μισό 30', hour: 'ώρα 60', resume: 'συνέχεια συνέχισε πίσω', fresh: 'νέα νέο καινούργια αρχή', n: 'δεν όχι μην', s: 'ο η το οι τα τον την του της των ένα μια και ή αλλά σε στο στη στην με από για να που είναι ήταν είμαι εγώ εσύ μου σου πολύ ήδη μέρα λίγο' },
    nl: { good: 'goed prima super fijn top geweldig blij gelukkig tevreden rustig ontspannen productief energie heerlijk', busy: 'druk bezig vol stress gestrest gehaast veel werk taken gek chaos tijd hectisch', hard: 'slecht rot verdrietig moe uitgeput kapot zwaar moeilijk vreselijk verschrikkelijk gehuild huil boos kwaad somber depressief', today: 'toevoegen vandaag lijst agenda kalender', now: 'nu meteen direct', half: 'half halfuur 30', hour: 'uur 60', resume: 'verder doorgaan terug', fresh: 'nieuw nieuwe opnieuw begin', n: 'niet geen nee nooit', s: 'de het een en of maar in op aan met van voor naar ik jij je hij zij mij me mijn is ben was erg zo al nog dag gewoon beetje' },
    ca: { good: 'bé bo bona genial feliç content contenta tranquil productiu productiva energia increïble fantàstic fantàstica', busy: 'ocupat ocupada estressat estressada atabalat atabalada ple plena molta pressa corrent feina tasques boig boja caos temps', hard: 'malament mal dolent dolenta trist cansat cansada esgotat esgotada difícil dur dura pesat pesada horrible terrible plorant plorat enfadat enfadada deprimit deprimida fatal', today: 'afegir avui agenda llista calendari', now: 'ara seguida', half: 'mitja 30 meitat', hour: 'hora 60', resume: 'continuar seguir tornar', fresh: 'nova nou començar inici', n: 'no res mai ni', s: 'el la els les un una de del i o que en al em et es és era molt però per amb sense això aquest aquesta dia estic estava sóc mica' },
    ro: { good: 'bine bun bună super grozav minunat minunată fericit fericită mulțumit mulțumită liniștit liniștită productiv productivă energie excelent', busy: 'ocupat ocupată aglomerat stres stresat stresată mult multe grabă alergat muncă sarcini nebun haos timp', hard: 'rău rea prost proastă trist tristă obosit obosită epuizat epuizată greu grea groaznic teribil plâns plâng supărat supărată nervos deprimat deprimată', today: 'adaugă azi astăzi listă calendar', now: 'acum imediat', half: 'jumătate 30', hour: 'oră 60', resume: 'continuă înapoi', fresh: 'nouă nou început', n: 'nu nimic niciodată', s: 'și sau dar în la cu de din pe pentru că un o eu tu el ea mi mă meu mea este sunt era foarte deja zi puțin' },
    yo: { good: 'dára dáadáa ayọ̀ dídùn àlàáfíà agbára', busy: 'iṣẹ́ púpọ̀ wàhálà kíákíá àkókò', hard: 'burú búburú ìbànújẹ́ àárẹ̀ nira wúwo sunkún bínú', today: 'kún òní àkójọ kàlẹ́ńdà', now: 'nísinsìnyí báyìí', half: 'ààbọ̀ ìdajì 30', hour: 'wákàtí 60', resume: 'tẹ̀síwájú padà', fresh: 'tuntun ìbẹ̀rẹ̀', n: 'kò kì', s: 'mo mi ni ti àti tàbí ṣùgbọ́n wà sí fún pẹ̀lú yìí náà gan ọjọ́' },
    sv: { good: 'bra toppen super kul glad lycklig nöjd lugn avslappnad produktiv energi härlig underbar fantastisk', busy: 'upptagen stressad stressig hektisk fullt mycket jobb arbete uppgifter galet kaos tid bråttom', hard: 'dåligt dålig ledsen trött utmattad slut tungt tung svårt svår hemskt fruktansvärt grät gråter arg sur deppig nedstämd', today: 'lägg lägga idag lista listan kalender', now: 'nu direkt genast', half: 'halvtimme halv 30', hour: 'timme 60', resume: 'fortsätt fortsätta tillbaka', fresh: 'ny nytt början', n: 'inte ingen inget nej aldrig', s: 'och eller men på med av för till från jag du han hon mig mitt min är var väldigt så redan dag bara lite' },
    nb: { good: 'bra fint supert kjempebra glad lykkelig fornøyd rolig avslappet produktiv energi herlig fantastisk', busy: 'opptatt stresset hektisk fullt mye jobb arbeid oppgaver gal kaos tid travelt travel', hard: 'dårlig lei trist sliten utslitt tungt tung vanskelig fælt forferdelig gråt gråter sint deppa nedfor', today: 'legg legge idag liste listen kalender', now: 'nå straks', half: 'halvtime halv 30', hour: 'time 60', resume: 'fortsett tilbake', fresh: 'ny nytt start begynnelse', n: 'ikke ingen nei aldri', s: 'og eller men på med av for til fra jeg du han hun meg mitt min er var veldig så allerede dag bare litt' },
    da: { good: 'godt god fint super dejligt glad lykkelig tilfreds rolig afslappet produktiv energi skønt fantastisk', busy: 'travl travlt optaget stresset hektisk fuldt meget arbejde opgaver vildt kaos tid', hard: 'dårligt dårlig ked trist træt udmattet tungt tung svært hårdt forfærdeligt græd græder vred sur deprimeret nedtrykt', today: 'tilføj tilføje idag liste kalender', now: 'nu straks', half: 'halv halvtime 30', hour: 'time 60', resume: 'fortsæt tilbage', fresh: 'ny nyt start begyndelse', n: 'ikke ingen nej aldrig', s: 'og eller men på med af for til fra jeg du han hun mig mit min er var så allerede dag bare lidt' },
    cs: { good: 'dobře dobrý dobrá skvěle skvělý skvělá super šťastný šťastná spokojený spokojená klidný klidná produktivní energie výborně báječně', busy: 'zaneprázdněný zaneprázdněná vytížený vytížená hodně stres napjatý honička práce úkoly šílený chaos čas', hard: 'špatně špatný špatná smutně smutný smutná unavený unavená vyčerpaný vyčerpaná těžko těžký náročný hrozně strašně plakala plakal pláču naštvaný naštvaná deprese mizerně', today: 'přidat přidej dnes seznam kalendář', now: 'teď hned ihned', half: 'půl polovina 30', hour: 'hodina hodinu 60', resume: 'pokračovat zpět vrátit', fresh: 'nový nová znovu začátek', n: 'ne není nebyl nebyla nic nikdy', s: 'v ve na s se z ze do od o u za po ale nebo že jak to já ty mi mě můj moje je jsem byl byla velmi už ještě den trochu' },
    hu: { good: 'jó jól remek szuper nagyszerű boldog vidám elégedett nyugodt nyugis produktív energia csodás fantasztikus', busy: 'elfoglalt zsúfolt stressz stresszes rohanás rohanok sok munka feladat feladatok őrült káosz idő', hard: 'rossz szomorú fáradt kimerült nehéz borzasztó szörnyű sírtam sírok dühös ideges lehangolt depressziós pocsék', today: 'hozzáad hozzáadás lista naptár', now: 'most azonnal', half: 'fél 30', hour: 'óra 60', resume: 'folytat folytatás vissza', fresh: 'új újra kezdés', n: 'nem nincs sem', s: 'az egy és vagy de hogy is én te ő nekem engem nagyon már még nap kicsit' },
    fi: { good: 'hyvä hyvin mahtava loistava kiva iloinen onnellinen tyytyväinen rauhallinen tuottelias energia upea ihana', busy: 'kiireinen kiire stressi stressaava hektinen paljon työ töitä tehtävät hullu kaaos aika', hard: 'huono huonosti surullinen väsy väsynyt uupunut poikki raskas vaikea kamala kauhea itkin itken vihainen ärsyttää masentunut', today: 'lisää tänään lista kalenteri', now: 'nyt heti', half: 'puoli 30', hour: 'tunti tunnin 60', resume: 'jatka jatkaa takaisin', fresh: 'uusi alusta alku', n: 'ei en et eikä', s: 'ja tai mutta että on oli olen minä sinä hän minulle minua minun jo vielä päivä vähän' },
};
// ניקוי לפני השוואה: אותיות קטנות, בלי ניקוד/טעמים/סימני הטעמה (גם "dia" = "día"), אותיות סופיות בעברית וצורות האלף בערבית
function pcFold(s) {
    const low = String(s || '').toLowerCase();
    // וייטנאמית: הטונים הם חלק מהמילה ("bận" עמוס, "bạn" את/ה) - שם לא מוחקים אותם (ור' pcWordScore)
    const f = typeof currentLang !== 'undefined' && currentLang === 'vi' ? low.normalize('NFC') : pcStripMarks(low);
    return f.replace(/[\u0591-\u05C7]/g, '').replace(/ך/g, 'כ').replace(/ם/g, 'מ').replace(/ן/g, 'נ').replace(/ף/g, 'פ').replace(/ץ/g, 'צ')
        .replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
}
function pcStripMarks(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC'); }
const PCX_STOP = new Set(('אני את אתה אתם לי לך לו לה לנו זה זאת זו של שלי עם על אל גם כן רק כל היה היתה הייתה היו יש אבל או כי אז מה איך כמו עוד ממש קצת יותר מאוד הכי די פשוט ' +
    'the a an and or but to of in on at is am are was were be been it its this that i im my me you your so just very really quite some').split(' ').map(pcFold));
const PCX_DENSE = /[぀-ヿ㐀-鿿가-힯฀-๿]/;      // כתבים שבהם 2 תווים כבר מילה
const PCX_NOSPACE = /[぀-ヿ㐀-鿿฀-๿]/;                 // יפנית, סינית, תאית - בלי רווחים
const pcLangData = () => PCX_HINTS_LANG[currentLang] || {};
let pcStopLang = null, pcStopSet = PCX_STOP, pcKeepSet = new Set();
function pcStop() {
    if (pcStopLang !== currentLang) {
        pcStopLang = currentLang;
        const d = pcLangData();
        pcStopSet = new Set([...PCX_STOP, ...String(d.s || '').split(' ').map(pcFold).filter(Boolean)]);
        // רמז בשפה הזו לא נזרק גם כשהוא נראה כמו מילה בלי משמעות באנגלית ("iş" → "is", "bé" → "be")
        pcKeepSet = new Set(Object.values(PCX_HINT_KEYS).flatMap(k => String(d[k] || '').split(' ').map(pcFold)).filter(Boolean));
    }
    return pcStopSet;
}
function pcSplit(f) {
    if (PCX_NOSPACE.test(f) && typeof Intl !== 'undefined' && Intl.Segmenter) {
        try {
            return Array.from(new Intl.Segmenter(currentLang, { granularity: 'word' }).segment(f)).filter(x => x.isWordLike).map(x => x.segment.trim()).filter(Boolean);
        } catch (e) { /* בלי פילוח - נשארים עם החיפוש בתוך הטקסט */ }
    }
    return f.split(/\s+/);
}
function pcWords(s) {
    const stop = pcStop();
    return pcSplit(pcFold(s).replace(/[^\p{L}\p{N}\p{M}\s]/gu, ' ')).filter(w => (w.length > 1 || /[㐀-鿿]/.test(w)) && (!stop.has(w) || pcKeepSet.has(w)));
}
function pcVariants(w) {
    const v = [w];
    const pre = 'ובלמשהכ';
    if (/^[א-ת]/.test(w)) {
        if (w.length >= 4 && pre.includes(w[0])) v.push(w.slice(1));
        if (w.length >= 5 && pre.includes(w[0]) && pre.includes(w[1])) v.push(w.slice(2));
    }
    // ערבית: ו/ف בהתחלה, ואחריהם ال (גם بال/لل/كال)
    if (/^[ء-ي]/.test(w)) {
        let x = w;
        if (x.length >= 4 && /^[وف]/.test(x)) { x = x.slice(1); v.push(x); }
        if (x.length >= 5 && /^(ال|بال|لل|كال)/.test(x)) v.push(x.replace(/^(ال|بال|لل|كال)/, ''));
    }
    return v;
}
function pcWordScore(a, b) {
    const va = pcVariants(a), vb = pcVariants(b);
    if (va.some(x => vb.includes(x))) return 1;
    // וייטנאמית בלי טונים ("ban" = "bận") - קרוב, לא זהה
    if (currentLang === 'vi' && pcStripMarks(a) === pcStripMarks(b)) return 0.7;
    for (const x of va) for (const y of vb) {
        const [s, l] = x.length <= y.length ? [x, y] : [y, x];
        const dense = PCX_DENSE.test(s);
        // מילה של 3 אותיות - רק עם סיומת קצרה ("gut" / "gute", לא "bra" / "bråttom")
        if (l.startsWith(s) && (dense ? s.length >= 2 : s.length >= 4 || (s.length === 3 && l.length <= 5))) return 0.7;
        // אותו שורש עם סיומת אחרת: "cansado" / "cansada", "устал" / "усталость"
        if (!dense && s.length >= 5) {
            let p = 0;
            while (p < s.length && s[p] === l[p]) p++;
            if (p >= 4 && p >= s.length * 0.75) return 0.7;
        }
    }
    return 0;
}
// הרמזים נשארים שלמים: פילוח של יפנית/תאית יוצר חלקי מילים ("มี" מתוך "มีความสุข" = טוב, ואז "ไม่มีเวลา" נראה כמו "לא טוב")
function pcHintWords(key) {
    const raw = (PCX_HINTS[key] || '') + ' ' + (PCX_HINT_KEYS[key] ? pcLangData()[PCX_HINT_KEYS[key]] || '' : '');
    return pcFold(raw).replace(/[^\p{L}\p{N}\p{M}\s]/gu, ' ').split(/\s+/).filter(w => w.length > 1 || /[㐀-鿿]/.test(w));
}
// יפנית: "楽しい" נמצא גם ב-"楽しかった" (בלי הסיומת)
const pcStem = h => /^[぀-ヿ㐀-鿿]{2,}[いるたくだ]$/.test(h) ? h.slice(0, -1) : null;
// choices: [{ key, value }] → הערך של התשובה הכי קרובה, או null כשאין שום רמז
function pcMatch(text, choices) {
    const words = pcWords(text);
    const flat = pcFold(text).replace(/[^\p{L}\p{N}\p{M}]/gu, '');
    const nospace = PCX_NOSPACE.test(flat);
    // "よかった" לבד - הפילוח לא משאיר מילים, אבל החיפוש בתוך הטקסט כן מוצא
    if (!words.length && !(nospace && flat)) return null;
    const best1 = (list, w) => list.reduce((m, x) => Math.max(m, pcWordScore(w, x)), 0);
    // בלי רווחים: רמז שמופיע בתוך הטקסט נחשב מילה שנמצאה
    const inText = list => nospace ? new Set(list.filter(h => flat.includes(h) || (pcStem(h) && flat.includes(pcStem(h))))).size : 0;
    const negs = ['לא', 'not', 'no', ...String(pcLangData().n || '').split(' ').map(pcFold).filter(Boolean)];
    const goodHints = pcHintWords('pcx_o_good');
    // "不错" (לא רע = טוב) הוא רמז לטוב שיש בו מילת שלילה - לא סופרים אותו כשלילה
    let negText = flat;
    goodHints.filter(h => negs.some(n => h.includes(n))).forEach(h => { negText = negText.split(h).join(''); });
    const neg = words.some(w => negs.includes(w) || (currentLang === 'ko' && /^(않|못|아니)/.test(w))) || (nospace && negs.some(n => negText.includes(n)));
    const negGood = neg && (words.some(w => best1(goodHints, w) >= 0.7) || inText(goodHints.filter(h => !negs.some(n => h.includes(n)))) > 0);
    // מילה שמתאימה לכל התשובות לא אומרת כלום על הבחירה ("de", "la")
    const labels = choices.map(c => pcWords(t(c.key)));
    const shared = w => choices.length > 1 && labels.every(l => best1(l, w) > 0);
    const useful = words.filter(w => !shared(w));
    // הדירוג מחלק באורך התשובה (תשובה ארוכה לא מנצחת רק כי יש בה הרבה מילים); מספיקה מילה משותפת אחת
    let best = null, bestScore = 0, bestRaw = 0;
    choices.forEach((c, i) => {
        const label = labels[i];
        const hints = pcHintWords(c.key);
        let ls = 0, hs = 0;
        useful.forEach(w => { ls += best1(label, w); });
        words.forEach(w => { hs += best1(hints, w); });
        if (nospace) {
            ls = Math.max(ls, inText(label.filter(w => !shared(w))));
            hs = Math.max(hs, inText(hints));
        }
        let score = (label.length ? ls / Math.sqrt(label.length) : 0) + hs * 0.8;
        let raw = ls + hs;
        // "לא טוב" ≠ יום טוב
        if (negGood && c.key === 'pcx_o_good') { score -= 2; raw = 0; }
        if (negGood && c.key === 'pcx_o_hard') { score += 1.5; raw += 1; }
        if (score > bestScore + 1e-9) { best = c.value; bestScore = score; bestRaw = raw; }
    });
    return bestRaw >= 0.7 ? best : null;
}
// במחשב בלי אימוג'ים, ובכל כפתור לכל היותר 2 אפשרויות ("טוב / פרודוקטיבי", לא "עמוס / עמוס מדי / זורם") - לפי בקשה
// מפורשת, 2026-10-20: "להוריד במחשב את האימוגים - ולתת רק 2 אפשרויות מכל דבר". עובד על כל 33 השפות כמו שהן
const PC_EMOJI_RE = /(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|[\u{1F3FB}-\u{1F3FF}⃣️‍])+/gu;
function pcNoEmoji(s) { return String(s || '').replace(PC_EMOJI_RE, '').replace(/\s{2,}/g, ' ').replace(/\s+([!?.,،؟])/g, '$1').trim(); }
function pcTwo(s) { const parts = pcNoEmoji(s).split(/\s*[\/／]\s*/).filter(Boolean); return parts.slice(0, 2).join(' / '); }
function pcLine(text, who, cls) {
    const el = document.createElement('span');
    el.className = (who === 'me' ? 'sr-crt-me' : 'sr-crt-bot') + (cls ? ' ' + cls : '');
    // מראה הניאון: בועות - מי מדבר רואים לפי הצד והצבע, בלי חיצים
    el.textContent = pcNoEmoji(text) || text;
    pcState.lines.appendChild(el);
    return el;
}
// שורות המחשב אחת אחרי השנייה, עם "···" קצר לפני כל אחת (מיד, כשמבקשים פחות תנועה)
function pcSay(texts, done) {
    const list = (texts || []).filter(Boolean);
    if (!list.length) { if (done) done(); return; }
    pcState.busy = true;
    const step = i => {
        if (i >= list.length) { pcState.busy = false; if (done) done(); return; }
        const typing = pcLine('···', 'bot', 'sr-crt-typing');
        pcScroll();
        const wait = pcReducedMotion() ? 120 : Math.min(1100, 380 + list[i].length * 9);
        pcLater(() => { typing.remove(); pcLine(list[i], 'bot'); pcScroll(); step(i + 1); }, wait);
    };
    step(0);
}
function pcMeText(entry) {
    // מה שנכתב חופשי (וחובר לתשובה הקרובה) מוצג כמו שנכתב - רק בזמן השיחה, לא נשמר
    if (entry.said) return entry.said;
    const node = PCX[entry.node];
    const opts = pcOpts(entry);
    if (opts && typeof entry.pick === 'number' && opts[entry.pick]) return pcTwo(t(opts[entry.pick][0]));
    if (node.task && entry.pick) return t(entry.pick === 'today' ? 'pcx_task_today' : 'pcx_task_ok');
    if (node.when && typeof entry.pick === 'number') return t('pcx_when_' + entry.pick);
    return null;
}
// מה המחשב עונה מיד אחרי הבחירה (לפני הצומת הבא)
function pcAfterTexts(entry) {
    const node = PCX[entry.node];
    if (node.task && entry.pick) return [t('pcx_task_ack')];
    if (node.when && typeof entry.pick === 'number') return [entry.time ? t('pcx_when_remind').replace('{time}', entry.time) : t('pcx_when_now')];
    return [];
}
function pcTaskCard(id, live) {
    const card = document.createElement('div');
    card.className = 'sr-crt-task' + (live ? '' : ' is-done');
    card.innerHTML = `<b>${srEsc(t('pcx_task_label'))} · ${srEsc(t(`pcx_${id}_tn`))}</b><span>${srEsc(t(`pcx_${id}_t`))}</span>`;
    pcState.lines.appendChild(card);
    return card;
}

function roomOpenComputer() {
    const stage = srStage();
    if (!stage) return;
    pcClose();
    // 🌿 מ-2026-12-19 המחשב בזכוכית ירוקה בגופן של האפליקציה (לפי בחירה מפורשת: "זכוכית צבעי הערכה אבל ירוק"), אז הגופן
    // הקלאסי של השחור-זהב כבר לא נטען. שני ה-sr-crt-orn הם הפרחים בפינות (theme.css)
    const pc = document.createElement('div');
    pc.className = 'sr-pc';
    pc.innerHTML = `
        <div class="sr-sub-head"><button type="button" class="sr-sub-back">${SR_CHEVRON.prev}${srEsc(t('room_back_to_room'))}</button><b>${srEsc(roomItemName('computer'))}</b><span>${pcCanSync() ? `<button type="button" class="sr-pc-histbtn" aria-expanded="false" aria-label="${srEsc(t('room_pc_chats'))}" title="${srEsc(t('room_pc_chats'))}">${PC_CHATS_SVG}</button>` : ''}</span></div>
        <div class="sr-crt">
            <span class="sr-crt-orn o1" aria-hidden="true"></span><span class="sr-crt-orn o2" aria-hidden="true"></span>
            <div class="sr-crt-screen">
                <div class="sr-crt-on">
                    <div class="sr-crt-lines" aria-live="polite"></div>
                    <div class="sr-crt-nav">
                        <button type="button" class="sr-crt-navbtn" data-pc="back">${srEsc(t('pcx_back'))}</button>
                        <button type="button" class="sr-crt-navbtn" data-pc="new">☆ ${srEsc(t('pcx_new'))}</button>
                    </div>
                    <form class="sr-crt-input"><label aria-hidden="true">‹</label><input type="text" maxlength="600" placeholder="${srEsc(t('room_pc_input'))}" aria-label="${srEsc(t('room_pc_input'))}"><button type="submit" aria-label="${srEsc(t('room_pc_send'))}">↵</button></form>
                </div>
            </div>
            <div class="sr-crt-brand"><span>NOT10</span><button type="button" class="sr-crt-power" aria-pressed="true" aria-label="${srEsc(t('room_pc_power'))}" title="${srEsc(t('room_pc_power'))}"></button></div>
        </div>
        <p class="sr-crt-private">${SR_LOCK_SVG}${srEsc(t('room_pc_private'))}</p>`;
    stage.appendChild(pc);
    pcState = { el: pc, lines: pc.querySelector('.sr-crt-lines'), history: [], timers: [], busy: false, saved: null, writing: null, off: false, anchor: null, chatId: null, chats: null, seq: 0, saveTimer: null };
    // 🗂️ "השיחות שלי" - רשימה קטנה שנפתחת מהצד (כמו בגמיני)
    if (pcCanSync()) {
        pc.insertAdjacentHTML('beforeend', `<div class="sr-pc-hist-dim" hidden></div>
            <aside class="sr-pc-hist" hidden aria-label="${srEsc(t('room_pc_chats'))}">
                <div class="sr-pc-hist-head"><b>${PC_CHATS_SVG}${srEsc(t('room_pc_chats'))}</b><button type="button" class="sr-pc-hist-x" aria-label="${srEsc(t('close_btn'))}">✕</button></div>
                <button type="button" class="sr-pc-hist-new">☆ ${srEsc(t('pcx_new'))}</button>
                <div class="sr-pc-hist-list"></div>
            </aside>`);
        pc.querySelector('.sr-pc-histbtn').addEventListener('click', () => pcHistToggle());
        pc.querySelector('.sr-pc-hist-x').addEventListener('click', () => pcHistToggle(false));
        pc.querySelector('.sr-pc-hist-dim').addEventListener('click', () => pcHistToggle(false));
        pc.querySelector('.sr-pc-hist-new').addEventListener('click', () => { pcHistToggle(false); pcNew(); });
    }
    try { localStorage.removeItem(pcStoreKey()); } catch { /* פרטי */ }
    pcBoot();
    pc.querySelector('[data-pc="back"]').addEventListener('click', pcBack);
    pc.querySelector('[data-pc="new"]').addEventListener('click', pcNew);
    pc.querySelector('.sr-crt-input').addEventListener('submit', e => { e.preventDefault(); pcSubmitText(); });
    pc.querySelector('.sr-crt-power').addEventListener('click', pcPower);
    pc.querySelector('.sr-sub-back').addEventListener('click', pcClose);
}

// כמו להדליק את המחשב: אם הייתה שיחה היום → להמשיך אותה, "חזרתי..." (אחרי עמוס / קשה), או שיחה חדשה.
// השיחה האחרונה מגיעה מהחשבון (גם ממכשיר אחר) - בינתיים "···", ואחרי 2.5 שניות בלי תשובה מתחילים רגיל
async function pcBoot() {
    const st = pcState;
    st.saved = null;
    st.anchor = null;
    st.chatId = null;
    st.history = [{ node: 'root' }];
    const seq = ++st.seq;
    if (pcCanSync()) {
        st.lines.innerHTML = '';
        pcLine('···', 'bot', 'sr-crt-typing');
        st.busy = true;
        const timeout = new Promise(r => setTimeout(() => r(null), 2500));
        const list = await Promise.race([pcFetchList(), timeout]);
        if (pcState !== st || seq !== st.seq) return;
        if (list) { st.chats = list; pcHistRender(); }
        const last = list && list[0];
        if (last && pcIsToday(last.updated_at)) {
            const hist = await Promise.race([pcFetchChat(last.id), new Promise(r => setTimeout(() => r(null), 2500))]);
            if (pcState !== st || seq !== st.seq) return;
            if (hist && pcAnswered(hist)) {
                st.saved = { id: last.id, history: hist };
                const path = pcPathOf(hist);
                const opts = [['pcx_back_resume', '@resume']];
                if (path === 'b') opts.push(['pcx_br_me', 'br']);
                if (path === 'c') opts.push(['pcx_cr_me', 'cr']);
                opts.push(['pcx_new', '@new']);
                st.history = [{ node: 'welcome', opts }];
            }
        }
        st.busy = false;
    }
    pcRenderAll(true);
}
function pcIsToday(iso) {
    const d = new Date(iso);
    return !isNaN(d) && getLocalDateString(d) === getLocalDateString();
}

// ---------- 🗂️ השיחות שלי ----------
const SR_CHECK_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const PC_CHATS_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z"/><path d="M8 7.5h8M8 11h5"/></svg>';
// בכל שורה ברשימה: בועה קטנה עם פרח (כמו הפרחים בפינות המחשב)
const PC_CHAT_ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-7l-5 4v-4a3 3 0 0 1-3-3z" fill="#7fcf9a" opacity=".38"/><g fill="#3f9a64"><circle cx="12" cy="6.9" r="1.8"/><circle cx="15.2" cy="9.2" r="1.8"/><circle cx="14" cy="12.9" r="1.8"/><circle cx="10" cy="12.9" r="1.8"/><circle cx="8.8" cy="9.2" r="1.8"/></g><circle cx="12" cy="10.2" r="1.6" fill="#fff6c2"/></svg>';
function pcHistToggle(open) {
    if (!pcState) return;
    const panel = pcState.el.querySelector('.sr-pc-hist');
    if (!panel) return;
    const show = open === undefined ? panel.hidden : open;
    panel.hidden = !show;
    pcState.el.querySelector('.sr-pc-hist-dim').hidden = !show;
    pcState.el.querySelector('.sr-pc-histbtn')?.setAttribute('aria-expanded', String(show));
    if (show) {
        pcHistRender();
        // מה שנשמר ממכשיר אחר בינתיים
        pcFetchList().then(list => { if (pcState && list) { pcState.chats = list; pcHistRender(); } });
        setTimeout(() => panel.querySelector('.sr-pc-hist-x')?.focus(), 30);
    }
}
function pcChatWhen(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    if (pcIsToday(iso)) return new Intl.DateTimeFormat(currentLang, { hour: '2-digit', minute: '2-digit' }).format(d);
    const days = (Date.now() - d.getTime()) / 86400000;
    return new Intl.DateTimeFormat(currentLang, days < 6 ? { weekday: 'long' } : { day: 'numeric', month: 'short' }).format(d);
}
function pcHistRender() {
    if (!pcState) return;
    const box = pcState.el.querySelector('.sr-pc-hist-list');
    if (!box) return;
    const list = pcState.chats;
    if (!list) { box.innerHTML = '<span class="sr-pc-hist-wait" aria-hidden="true">···</span>'; return; }
    if (!list.length) { box.innerHTML = `<p class="sr-pc-hist-empty">${srEsc(t('room_pc_chats_empty'))}</p>`; return; }
    box.innerHTML = list.map(c => `<div class="sr-pc-chat${c.id === pcState.chatId ? ' is-on' : ''}" data-id="${srEsc(c.id)}">
            <button type="button" class="sr-pc-chat-open"${c.id === pcState.chatId ? ' aria-current="true"' : ''}>${PC_CHAT_ICO}<span><b>${srEsc(c.title || t('room_item_computer'))}</b><small>${srEsc(pcChatWhen(c.updated_at))}</small></span></button>
            <button type="button" class="sr-pc-chat-del" aria-label="${srEsc(t('recipe_delete_btn'))}">✕</button>
        </div>`).join('');
    box.querySelectorAll('.sr-pc-chat').forEach(row => {
        const id = row.dataset.id;
        row.querySelector('.sr-pc-chat-open').addEventListener('click', () => pcOpenChat(id));
        row.querySelector('.sr-pc-chat-del').addEventListener('click', () => pcDeleteChat(id));
    });
}
async function pcOpenChat(id) {
    if (!pcState || pcState.off) return;
    const st = pcState;
    if (id === st.chatId) { pcHistToggle(false); return; }
    if (st.saveTimer) pcSaveNow(st);
    const seq = ++st.seq;
    const hist = await pcFetchChat(id);
    if (pcState !== st || seq !== st.seq) return;
    if (!hist) { showAppToast(t('room_pc_try_again'), 'error'); return; }
    pcStopTimers();
    st.history = hist.map(e => ({ ...e }));
    st.chatId = id;
    st.saved = null;
    st.writing = null;
    pcHistToggle(false);
    pcRenderAll(false);
}
function pcDeleteChat(id) {
    showDangerConfirm(t('room_pc_chat_delete_title'), t('room_pc_chat_delete_confirm'), async () => {
        if (!pcCanSync()) return;
        const { error } = await supabaseClient.from('room_pc_chats').delete().eq('id', id).eq('user_id', currentUserId);
        if (error) { showAppToast(t('room_pc_try_again'), 'error'); return; }
        if (!pcState) return;
        // השיחה שפתוחה עכשיו נמחקה → מתחילים שיחה חדשה
        if (pcState.chatId === id) { clearTimeout(pcState.saveTimer); pcState.saveTimer = null; pcState.chatId = null; pcNew(); }
        if (pcState.saved && pcState.saved.id === id) pcState.saved = null;
        pcListDrop(id);
    }, t('recipe_delete_btn'));
}

// הנורה הירוקה = כפתור הדלקה (לפי בקשה מפורשת: "יסגור ויפתח את המחשב כאילו אמיתי"): המסך מתכווץ לפס
// ולנקודה ונכבה; בהדלקה הוא נפתח בחזרה, כמו מחשב שנדלק מחדש
function pcPower() {
    if (!pcState) return;
    const screen = pcState.el.querySelector('.sr-crt-screen');
    const btn = pcState.el.querySelector('.sr-crt-power');
    pcState.off = !pcState.off;
    btn.setAttribute('aria-pressed', String(!pcState.off));
    btn.classList.toggle('is-off', pcState.off);
    if (pcState.off) {
        pcStopTimers();
        pcState.writing = null;
        screen.classList.remove('pc-on');
        screen.classList.add('pc-off');
        return;
    }
    screen.classList.remove('pc-off');
    screen.classList.add('pc-on');
    pcBoot();
}

// כל השיחה מההתחלה (פתיחה / חזרה / המשך) - הכול מיד, ורק הצומת האחרון "מוקלד" כשפותחים
function pcRenderAll(animateLast) {
    pcStopTimers();
    const lines = pcState.lines;
    lines.innerHTML = '';
    const when = new Intl.DateTimeFormat(currentLang, { weekday: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date());
    const meta = document.createElement('span');
    meta.className = 'sr-crt-meta';
    meta.textContent = `${t('room_title')} · ${when}`;
    lines.appendChild(meta);
    const h = pcState.history;
    h.forEach((entry, i) => {
        const node = PCX[entry.node];
        const isLast = i === h.length - 1;
        if (node.ai) {
            pcLine(entry.said, 'me', 'is-free');
            pcLine(entry.reply, 'bot');
            if (entry.task) pcAiTask(entry);
            return;
        }
        if (isLast && animateLast) return;
        (node.say || []).forEach(k => pcLine(t(k), 'bot'));
        if (node.task) pcTaskCard(node.task, isLast && entry.pick === undefined);
        if (node.write && entry.pick !== undefined) {
            if (entry.lines) entry.lines.forEach(x => pcLine(x, 'me', 'is-free'));
            else if (entry.n) pcLine('✍️ ···', 'me', 'is-free');
        }
        if (entry.pick !== undefined && entry.pick !== null) {
            const me = pcMeText(entry);
            if (me) pcLine(me, 'me');
            pcAfterTexts(entry).forEach(x => pcLine(x, 'bot'));
        }
    });
    pcCondense();
    const last = pcLast();
    if (animateLast && !PCX[last.node].ai) pcEnter(last, true);
    else pcShowControls(last);
    pcScroll();
    pcUpdateNav();
}

// נכנסים לצומת: השורות שלו, ואז הכפתורים / המשימה / הכתיבה (או ממשיכים לבד)
function pcEnter(entry, fresh) {
    const node = PCX[entry.node];
    pcSay((node.say || []).map(k => t(k)), () => {
        if (node.task) { pcTaskCard(node.task, true); }
        if (node.go) { pcGo(node.go); return; }
        pcShowControls(entry);
        pcScroll();
    });
    if (!fresh) pcSave();
}
function pcGo(id) {
    pcState.history.push({ node: id });
    pcUpdateNav();
    pcEnter(pcLast());
}

function pcShowControls(entry) {
    pcState.lines.querySelector('.sr-crt-ctrl')?.remove();
    pcState.writing = null;
    if (entry.pick !== undefined && entry.pick !== null) return;
    const node = PCX[entry.node];
    if (node.ai) return;
    const box = document.createElement('div');
    box.className = 'sr-crt-ctrl';
    const btn = (label, onClick, cls) => {
        const b = document.createElement('button');
        b.type = 'button';
        if (cls) b.className = cls;
        b.textContent = pcNoEmoji(label) || label;
        b.addEventListener('click', onClick);
        box.appendChild(b);
        return b;
    };
    const opts = pcOpts(entry);
    if (opts) {
        opts.forEach(([key], i) => btn(pcTwo(t(key)), () => pcPick(i)));
    } else if (node.task) {
        btn(t('pcx_task_ok'), () => pcPick('ok'));
        btn(t('pcx_task_today'), async () => {
            if (pcState.busy) return;
            const ok = await pcAddTodayTask(t(`pcx_${node.task}_t`));
            if (ok) { showAppToast(t('pcx_task_added')); pcPick('today'); }
        });
    } else if (node.write) {
        pcState.writing = entry;
        box.classList.add('is-write');
        btn(t('pcx_write_done'), () => pcWriteDone(false));
        if (node.write === 'dump') btn(t('pcx_dump_save'), () => pcWriteDone(true), 'is-save');
        setTimeout(() => pcState && pcState.el.querySelector('.sr-crt-input input')?.focus(), 60);
    } else if (node.when) {
        PCX_WHEN.forEach((_, i) => btn(t('pcx_when_' + i), () => pcPickWhen(i)));
    } else if (node.breathe) {
        pcBreathe(entry);
        return;
    } else if (node.end) {
        box.classList.add('is-end');
        btn(`☆ ${t('pcx_new')}`, pcNew, 'is-new');
    }
    pcState.lines.appendChild(box);
}

function pcPick(value, said) {
    if (!pcState || pcState.busy || pcState.off) return;
    const entry = pcLast();
    if (entry.node === 'welcome') {
        const target = entry.opts[value][1];
        if (target === '@resume') { pcState.history = pcState.saved.history.map(e => ({ ...e })); pcState.chatId = pcState.saved.id; pcState.saved = null; pcRenderAll(false); pcHistRender(); return; }
        if (target === '@new') { pcNew(); return; }
    }
    pcState.lines.querySelector('.sr-crt-ctrl')?.remove();
    pcState.lines.querySelectorAll('.sr-crt-task:not(.is-done)').forEach(c => c.classList.add('is-done'));
    entry.pick = value;
    if (said) entry.said = said; else delete entry.said;
    const me = pcMeText(entry);
    if (me) pcLine(me, 'me', said ? 'is-free' : '');
    pcCondense();
    pcScroll();
    const node = PCX[entry.node];
    const opts = pcOpts(entry);
    const next = opts ? opts[value][1] : node.next;
    pcSave();
    pcUpdateNav();
    pcSay(pcAfterTexts(entry), () => { if (next) pcGo(next); });
}

// "באיזו שעה תהיה ההפסקה?" - בעוד חצי שעה / שעה נכנסת משימה עם תזכורת להיום שלי
async function pcPickWhen(i, said) {
    if (!pcState || pcState.busy) return;
    const entry = pcLast();
    if (PCX_WHEN[i]) {
        const d = new Date(Date.now() + PCX_WHEN[i] * 60000);
        d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5, 0, 0);
        const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        if (d.getDate() === new Date().getDate() && await pcAddTodayTask(t('pcx_break_title'), time)) entry.time = time;
    }
    pcPick(i, said);
}

async function pcAddTodayTask(title, time) {
    if (!supabaseClient || !currentUserId) { showAppToast(t('error_not_connected'), 'error'); return false; }
    const row = { username: currentUsername, user_id: currentUserId, event_title: title, event_date: getLocalDateString(), kind: 'task' };
    if (time) Object.assign(row, { event_time: time, reminder_minutes: 1 });
    const { error } = await supabaseClient.from('calendar_events').insert(row);
    if (error) { showAppToast(t('error_adding_item') + error.message, 'error'); return false; }
    if (typeof loadTodayTasks === 'function') loadTodayTasks();
    return true;
}

// כתיבה חופשית בתוך השיחה (פריקה / "מה שקרה" / 3 משפטים): כל שורה נכנסת, ו"סיימתי" ממשיך
function pcSubmitText() {
    if (!pcState || pcState.off) return;
    const input = pcState.el.querySelector('.sr-crt-input input');
    const text = input.value.trim();
    if (!text || pcState.busy) return;
    input.value = '';
    const entry = pcLast();
    const ctrl = pcState.lines.querySelector('.sr-crt-ctrl');
    if (pcState.writing === entry) {
        entry.lines = entry.lines || [];
        entry.lines.push(text);
        pcLine(text, 'me', 'is-free');
        if (ctrl) pcState.lines.appendChild(ctrl);
        pcScroll();
        if (entry.lines.length === 1) pcSay([t('pcx_write_more')], () => { const c = pcState && pcState.lines.querySelector('.sr-crt-ctrl'); if (c) { pcState.lines.appendChild(c); pcScroll(); } });
        return;
    }
    // 🤖 עם AI השיחה פשוט ממשיכה (גם בסוף שיחה). בלי חיבור - כמו קודם: בסוף שיחה (או בשלב שכבר נענה) מתחילים
    // שיחה חדשה, ומה שנכתב עונה על השאלה הראשונה
    if (!pcCanAsk() && (PCX[entry.node].end || PCX[entry.node].ai || (entry.pick !== undefined && entry.pick !== null))) {
        pcState.history = [{ node: 'root' }];
        pcState.saved = null;
        pcState.chatId = null;
        pcRenderAll(false);
    }
    pcFree(text);
}
function pcCanAsk() { return pcCanSync() && typeof SUPABASE_URL !== 'undefined'; }
function pcWordCount(text) { return pcSplit(pcFold(text).replace(/[^\p{L}\p{N}\p{M}\s]/gu, ' ')).filter(Boolean).length; }
// מה שנכתב חופשי: קצר (עד 3 מילים) ומתאים לאחת התשובות בשלב הזה ("טוב", "בעוד שעה") → כמו ללחוץ עליה, בלי AI.
// כל השאר → AI שמבין מה נכתב ועונה לזה (pcAsk). בלי חיבור - התשובה הכי קרובה, כמו קודם
function pcFree(text) {
    const entry = pcLast();
    const node = PCX[entry.node];
    const opts = pcOpts(entry);
    const open = !node.ai && !node.end && (entry.pick === undefined || entry.pick === null);
    const ask = pcCanAsk();
    let value = null;
    if (open && (!ask || pcWordCount(text) <= 3)) {
        if (opts) value = pcMatch(text, opts.map(([key], i) => ({ key, value: i })));
        else if (node.task) value = pcMatch(text, [{ key: 'pcx_task_today', value: 'today' }]) || 'ok';
        else if (node.when) value = pcMatch(text, PCX_WHEN.map((_, i) => ({ key: 'pcx_when_' + i, value: i })));
    }
    if (value === null && ask) { pcAsk(text); return; }
    if (value === null) {
        pcLine(text, 'me', 'is-free');
        pcCondense();
        pcScroll();
        pcSay([t('pcx_free_pick')], () => { const c = pcState && pcState.lines.querySelector('.sr-crt-ctrl'); if (c) { pcState.lines.appendChild(c); pcScroll(); } });
        return;
    }
    if (node.task && value === 'today') {
        pcAddTodayTask(t(`pcx_${node.task}_t`)).then(ok => { if (ok) { showAppToast(t('pcx_task_added')); pcPick('today', text); } });
        return;
    }
    if (node.when) { pcPickWhen(value, text); return; }
    pcPick(value, text);
}

// 🤖 AI עונה למה שנכתב (room-pc-ai; בחירתה 2026-12-19, רעיונות 31 + 34): המחשב "מקליד", ואז תשובה קצרה ורכה - ולפעמים
// צעד קטן אחד שאפשר להוסיף להיום שלי. כל תשובה = פעולת AI אחת. אם לא הצליח - מה שנכתב חוזר לשורת הכתיבה, ולא נספר
async function pcAsk(text) {
    const st = pcState;
    if (!st || st.busy) return;
    st.lines.querySelector('.sr-crt-ctrl')?.remove();
    st.lines.querySelectorAll('.sr-crt-note').forEach(el => el.remove());
    const convo = pcTranscript();
    const me = pcLine(text, 'me', 'is-free');
    pcCondense();
    const typing = pcLine('···', 'bot', 'sr-crt-typing');
    pcScroll();
    st.busy = true;
    const seq = st.seq;
    let res = null, out = {};
    try {
        const { data: sessionData } = await supabaseClient.auth.getSession();
        const token = sessionData && sessionData.session ? sessionData.session.access_token : null;
        if (!token) throw new Error('no session');
        res = await fetch(`${SUPABASE_URL}/functions/v1/room-pc-ai`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ text, history: convo, lang: currentLang }),
        });
        out = await res.json().catch(() => ({}));
    } catch (e) {
        out = { error: 'failed' };
    }
    // בינתיים יצאו מהמחשב / פתחו שיחה אחרת / כיבו - התשובה לא נכנסת לשום מקום
    if (pcState !== st || seq !== st.seq || !typing.isConnected) return;
    typing.remove();
    st.busy = false;
    const giveBack = () => {
        me.remove();
        const input = st.el.querySelector('.sr-crt-input input');
        if (input && !input.value) input.value = text;
        pcCondense();
        pcShowControls(pcLast());
        pcScroll();
    };
    if (res && (res.status === 402 || out.error === 'limit_reached')) {
        giveBack();
        if (typeof openAiTopupSheet === 'function') openAiTopupSheet();
        else showAppToast(t('ai_monthly_limit_reached'), 'error');
        return;
    }
    if (!res || !res.ok || !out.ok || !out.reply) {
        giveBack();
        pcLine(t('room_pc_ai_fail'), 'bot', 'sr-crt-note');
        pcScroll();
        return;
    }
    const entry = { node: 'ai', said: text, reply: String(out.reply) };
    if (out.task) entry.task = String(out.task);
    st.history.push(entry);
    pcLine(entry.reply, 'bot');
    if (entry.task) pcAiTask(entry);
    pcScroll();
    pcUpdateNav();
    pcSave();
    if (typeof loadAiUsage === 'function') loadAiUsage().catch(() => {});
}
// מה שבמסך עד עכשיו (המחשב / אני), השורות האחרונות - כדי שה-AI יבין את ההמשך
function pcTranscript() {
    const out = [];
    Array.from(pcState.lines.children).forEach(el => {
        if (el.classList.contains('sr-crt-meta') || el.classList.contains('sr-crt-typing') || el.classList.contains('sr-crt-note')) return;
        if (el.classList.contains('sr-crt-me')) { const x = el.textContent.trim(); if (x && x !== '✍️ ···') out.push({ who: 'me', text: x }); }
        else if (el.classList.contains('sr-crt-bot')) { const x = el.textContent.trim(); if (x) out.push({ who: 'bot', text: x }); }
        else if (el.classList.contains('sr-crt-task')) { const x = el.querySelector('span')?.textContent.trim(); if (x) out.push({ who: 'bot', text: x }); }
    });
    return out.slice(-24);
}
// הצעד הקטן שה-AI הציע: כרטיס עם "להיום שלי" (נכנס כמשימה להיום, פעם אחת)
function pcAiTask(entry) {
    const card = document.createElement('div');
    card.className = 'sr-crt-task sr-crt-aitask' + (entry.added ? ' is-done' : '');
    card.innerHTML = `<b>${srEsc(pcNoEmoji(t('pcx_task_label')))}</b><span>${srEsc(entry.task)}</span>`;
    if (entry.added) {
        card.insertAdjacentHTML('beforeend', `<em class="sr-crt-aitask-ok">${SR_CHECK_SVG}${srEsc(pcNoEmoji(t('pcx_task_added')))}</em>`);
    } else {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'sr-crt-aitask-add';
        b.textContent = pcNoEmoji(t('pcx_task_today'));
        b.addEventListener('click', async () => {
            if (b.disabled) return;
            b.disabled = true;
            const ok = await pcAddTodayTask(entry.task);
            if (!ok) { b.disabled = false; return; }
            entry.added = true;
            showAppToast(t('pcx_task_added'));
            card.classList.add('is-done');
            b.outerHTML = `<em class="sr-crt-aitask-ok">${SR_CHECK_SVG}${srEsc(pcNoEmoji(t('pcx_task_added')))}</em>`;
            pcSave();
        });
        card.appendChild(b);
    }
    pcState.lines.appendChild(card);
    return card;
}
async function pcWriteDone(saveNote) {
    if (!pcState || pcState.writing !== pcLast()) return;
    pcStopTimers();
    const entry = pcLast();
    const node = PCX[entry.node];
    const written = entry.lines || [];
    if (saveNote && written.length && typeof insertCenterItemDirect === 'function') {
        const ok = await insertCenterItemDirect('weekly', `🧠 ${written.join(' · ')}`, null, null, null, true);
        if (ok) showAppToast(t('pcx_dump_saved'));
    }
    pcState.writing = null;
    pcState.lines.querySelector('.sr-crt-ctrl')?.remove();
    entry.pick = 'done';
    pcSave();
    pcUpdateNav();
    pcGo(written.length ? node.next : (node.empty || node.next));
}

// 5 נשימות יחד: עיגול שגדל (שאיפה) וקטן (נשיפה)
function pcBreathe(entry) {
    const box = document.createElement('div');
    box.className = 'sr-crt-breath-box';
    box.innerHTML = '<span class="sr-crt-breath" aria-hidden="true"></span><span class="sr-crt-breath-label" aria-live="polite"></span>';
    pcState.lines.appendChild(box);
    pcScroll();
    const circle = box.querySelector('.sr-crt-breath');
    const label = box.querySelector('.sr-crt-breath-label');
    const half = pcReducedMotion() ? 2500 : 3500;
    pcState.busy = true;
    const cycle = n => {
        if (n > 5) {
            pcState.busy = false;
            box.remove();
            entry.pick = 'done';
            pcSave();
            pcGo(PCX[entry.node].next);
            return;
        }
        label.textContent = `${t('pcx_breath_in')} ${srFmt(n)}/${srFmt(5)}`;
        circle.classList.add('in');
        pcLater(() => {
            label.textContent = `${t('pcx_breath_out')} ${srFmt(n)}/${srFmt(5)}`;
            circle.classList.remove('in');
            pcLater(() => cycle(n + 1), half);
        }, half);
    };
    cycle(1);
}

// ↩ חזרה: מבטלים את התשובה האחרונה (וצמתים שעברו לבד), והבחירות של השלב חוזרות
function pcBack() {
    if (!pcState) return;
    pcStopTimers();
    const h = pcState.history;
    // תשובת AI: חזרה = מורידים אותה (ומה שנכתב לפניה), והשלב שלפניה חוזר כמו שהיה
    if (PCX[pcLast().node].ai) {
        h.pop();
        pcState.writing = null;
        pcRenderAll(false);
        pcSave();
        return;
    }
    const answered = e => e.pick !== undefined && e.pick !== null;
    if (!answered(pcLast())) {
        if (h.length <= 1) return;
        h.pop();
    }
    // צמתים שעוברים לבד (וגם הנשימות) - לא עוצרים בהם בדרך אחורה
    while (h.length > 1 && (PCX[pcLast().node].go || PCX[pcLast().node].breathe)) h.pop();
    const last = pcLast();
    delete last.pick; delete last.time; delete last.lines; delete last.n; delete last.said;
    pcState.writing = null;
    pcRenderAll(false);
    pcSave();
}
function pcNew() {
    if (!pcState || pcState.off) return;
    pcStopTimers();
    // השיחה הקודמת כבר שמורה (ונשארת ב"השיחות שלי") - החדשה תישמר כשיענו בה משהו
    if (pcState.saveTimer) pcSaveNow(pcState);
    pcState.seq++;
    pcState.history = [{ node: 'root' }];
    pcState.saved = null;
    pcState.chatId = null;
    pcState.writing = null;
    pcRenderAll(true);
    pcHistRender();
}
function pcUpdateNav() {
    if (!pcState) return;
    const h = pcState.history;
    const atStart = h.length === 1 && (h[0].pick === undefined || h[0].pick === null);
    const back = pcState.el.querySelector('[data-pc="back"]');
    if (back) back.disabled = atStart;
}

// ---------- המשחק (מהמפתח הראשון): לאסוף גחליליות, דקה אחת ----------
// (הבחירה שלה מעמוד האפשרויות, 2026-10-16: "משחק לאסוף גחליליות - לרשום בקטן: בדרך - עוצרים ליהנות"). גחליליות מרחפות
// ביער בלילה ויורדות לאט, ומזיזים את הצנצנת (אצבע / עכבר בכל השדה, או החצים) כדי לאסוף אותן. מה שנאסף נדלק בתוך הצנצנת
const ROOM_FF_MAX_DOTS = 18;
function roomJarSvg(cls = '') {
    return `<svg class="sr-ffjar-art ${cls}" viewBox="0 0 64 80" aria-hidden="true">
        <defs><linearGradient id="srFfGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity="0.32"/><stop offset="0.4" stop-color="#ffffff" stop-opacity="0.08"/><stop offset="1" stop-color="#ffffff" stop-opacity="0.24"/></linearGradient></defs>
        <rect x="18" y="2" width="28" height="10" rx="3" fill="#a0714a"/>
        <path d="M16 15 Q14 13 18 13 H46 Q50 13 48 15 Q56 23 56 38 V68 Q56 78 46 78 H18 Q8 78 8 68 V38 Q8 23 16 15 Z" fill="url(#srFfGlass)" stroke="#e7e0ff" stroke-opacity="0.75" stroke-width="1.6"/>
        <path d="M18 13 Q32 18 46 13" fill="none" stroke="#c9a77a" stroke-width="2"/>
        <g class="sr-ffjar-dots"></g>
        <path d="M14 34 Q12 54 15 70" fill="none" stroke="#fff" stroke-opacity="0.5" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`;
}
function roomOpenGame() {
    const stage = srStage();
    if (!stage) return;
    roomStopGame();
    const box = document.createElement('div');
    box.className = 'sr-game';
    box.innerHTML = `
        <div class="sr-sub-head"><button type="button" class="sr-sub-back">${SR_CHEVRON.prev}${srEsc(t('room_back_to_room'))}</button><b>${srEsc(t('room_game_title'))}</b><span class="sr-game-best">${srEsc(t('room_game_best').replace('{n}', srFmt(roomState.game_best || 0)))}</span></div>
        <div class="sr-game-hud"><span class="sr-game-score">${srEsc(t('room_game_score').replace('{n}', srFmt(0)))}</span><span class="sr-game-time">${srEsc(t('room_game_time').replace('{s}', srFmt(ROOM_GAME_SECONDS)))}</span></div>
        <div class="sr-game-field" tabindex="0">
            <div class="sr-game-intro">
                ${roomJarSvg('big')}
                <small class="sr-game-tag">${srEsc(t('room_game_tag'))}</small>
                <p>${srEsc(t('room_game_how'))}</p>
                <button type="button" class="sr-game-start">${srEsc(t('room_game_start'))}</button>
                ${typeof naiOpenTrivia === 'function' ? `<button type="button" class="sr-game-start is-ghost" data-trivia>${srEsc(t('nair_trivia_btn'))}</button>` : ''}
            </div>
        </div>`;
    stage.appendChild(box);
    box.querySelector('[data-trivia]')?.addEventListener('click', () => naiOpenTrivia(box));
    box.querySelector('.sr-sub-back').addEventListener('click', () => { roomStopGame(); box.remove(); srRenderWall(); });
    box.querySelector('.sr-game-start').addEventListener('click', () => roomStartGame(box));
}

function roomStartGame(box) {
    const field = box.querySelector('.sr-game-field');
    field.innerHTML = `<div class="sr-ff-layer"></div><div class="sr-ffjar">${roomJarSvg()}</div>`;
    const layer = field.querySelector('.sr-ff-layer');
    const jar = field.querySelector('.sr-ffjar');
    const dots = jar.querySelector('.sr-ffjar-dots');
    const w = () => field.clientWidth, h = () => field.clientHeight;
    const g = { score: 0, left: ROOM_GAME_SECONDS, timers: [], box, flies: [], jarX: w() / 2, jarW: 64, jarH: 80 };
    g.mouthY = () => h() - g.jarH - 8;
    roomGame = g;
    const scoreEl = box.querySelector('.sr-game-score');
    const timeEl = box.querySelector('.sr-game-time');
    const placeJar = x => { g.jarX = Math.max(g.jarW / 2, Math.min(w() - g.jarW / 2, x)); jar.style.left = `${g.jarX - g.jarW / 2}px`; };
    placeJar(g.jarX);
    // הצנצנת זזה עם האצבע / העכבר בכל השדה, ובחצים
    const toX = e => e.clientX - field.getBoundingClientRect().left;
    const onMove = e => { if (roomGame === g && (e.pointerType !== 'mouse' || e.buttons || e.type === 'pointerdown')) placeJar(toX(e)); };
    const onHover = e => { if (roomGame === g && e.pointerType === 'mouse') placeJar(toX(e)); };
    field.addEventListener('pointerdown', onMove);
    field.addEventListener('pointermove', e => { onMove(e); onHover(e); });
    field.addEventListener('keydown', e => {
        if (roomGame !== g) return;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); placeJar(g.jarX + (e.key === 'ArrowLeft' ? -28 : 28)); }
    });
    field.focus({ preventScroll: true });
    const colors = ['#ffe46b', '#fff3a6', '#ffd27a', '#c8ffb0'];
    const spawn = () => {
        if (roomGame !== g) return;
        const el = document.createElement('i');
        el.className = 'sr-ff';
        const c = colors[Math.floor(Math.random() * colors.length)];
        el.style.setProperty('--ff', c);
        layer.appendChild(el);
        const speed = 1 + (ROOM_GAME_SECONDS - g.left) / ROOM_GAME_SECONDS * 0.8;
        g.flies.push({ el, c, x: 20 + Math.random() * Math.max(20, w() - 40), y: -10 - Math.random() * 30, vx: (Math.random() - 0.5) * 50, vy: (34 + Math.random() * 30) * speed, ph: Math.random() * 6.28 });
        g.timers.push(setTimeout(spawn, Math.max(380, 760 - (ROOM_GAME_SECONDS - g.left) * 5)));
    };
    const catchFly = f => {
        g.score++;
        scoreEl.textContent = t('room_game_score').replace('{n}', srFmt(g.score));
        f.el.classList.add('caught');
        f.el.style.left = `${g.jarX}px`;
        f.el.style.top = `${h() - g.jarH / 2}px`;
        setTimeout(() => f.el.remove(), 380);
        if (g.score <= ROOM_FF_MAX_DOTS) {
            const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            dot.setAttribute('cx', String(16 + Math.random() * 32));
            dot.setAttribute('cy', String(72 - Math.random() * Math.min(50, 8 + g.score * 3)));
            dot.setAttribute('r', '2.6');
            dot.setAttribute('fill', f.c);
            dot.setAttribute('class', 'sr-ffjar-dot');
            dots.appendChild(dot);
        }
        jar.style.setProperty('--glow', String(Math.min(1, g.score / 14)));
    };
    let last = performance.now();
    const step = () => {
        if (roomGame !== g) return;
        const now = performance.now();
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        const W = w(), H = h(), mouth = g.mouthY();
        g.flies = g.flies.filter(f => {
            f.ph += dt * 3;
            f.x += (f.vx + Math.sin(f.ph) * 28) * dt;
            f.y += (f.vy + Math.cos(f.ph * 0.7) * 12) * dt;
            if (f.x < 8 || f.x > W - 8) { f.vx = -f.vx; f.x = Math.max(8, Math.min(W - 8, f.x)); }
            if (f.y >= mouth - 6 && f.y <= mouth + 26 && Math.abs(f.x - g.jarX) <= g.jarW / 2 - 4) { catchFly(f); return false; }
            if (f.y > H + 12) { f.el.remove(); return false; }
            f.el.style.left = `${f.x}px`;
            f.el.style.top = `${f.y}px`;
            return true;
        });
    };
    g.loop = setInterval(step, 33);
    spawn();
    g.clock = setInterval(() => {
        g.left--;
        timeEl.textContent = t('room_game_time').replace('{s}', srFmt(Math.max(0, g.left)));
        if (g.left <= 0) roomEndGame(g);
    }, 1000);
}

async function roomEndGame(g) {
    if (roomGame !== g) return;
    roomStopGame();
    const best = Math.max(Number(roomState.game_best) || 0, g.score);
    const record = g.score > (Number(roomState.game_best) || 0) && g.score > 0;
    const field = g.box.querySelector('.sr-game-field');
    field.innerHTML = `
        <div class="sr-game-intro">
            ${roomJarSvg('big is-full')}
            <h4>${srEsc(t('room_game_done').replace('{n}', srFmt(g.score)))}</h4>
            <p>${srEsc(record ? t('room_game_record') : t('room_game_best').replace('{n}', srFmt(best)))}</p>
            <button type="button" class="sr-game-start">${srEsc(t('room_game_again'))}</button>
        </div>`;
    field.querySelector('.sr-game-start').addEventListener('click', () => roomStartGame(g.box));
    g.box.querySelector('.sr-game-best').textContent = t('room_game_best').replace('{n}', srFmt(best));
    if (record) {
        if (typeof spawnGentleConfettiBurst === 'function') spawnGentleConfettiBurst(field, 30, undefined, undefined, ['#ffd27a', '#ffe46b', '#c8ffb0']);
        await roomSave({ game_best: best });
    }
}

function roomStopGame() {
    if (!roomGame) return;
    roomGame.timers.forEach(clearTimeout);
    clearInterval(roomGame.clock);
    clearInterval(roomGame.loop);
    roomGame = null;
}

// ---------- המדף (מהמפתח הראשון): הספרים, המחברות והזיכרונות ----------
// המדף (נגיעה בארון): לפי בקשה מפורשת, 2026-10-12: "נראות חדשה לכניסה לארון - לא נראה טוב... לעשות את זה כמו מדף
// והצנצנת פשוט תשב על המדף", בצבעים של עולם קסום (סגול, שזיף, זוהר ורוד וניצוצות זהב). נישה מעץ עם שרשרת אורות,
// ועל המדפים: הספרים והצנצנת (עם הפתקים והגחליליות שלה), כרטיסי ציטוטים ממוסגרים (תחילת הציטוטים האחרונים),
// המחברות והזיכרונות - ושלט נחושת קטן מתחת לכל אחד. הספרים = הספרייה (לפי בקשה מפורשת: "פשוט תחבר את זה לארון
// ההוא"); הספרייה, הציטוטים והצנצנת נפתחים כאן בחדר ו"חזרה" מחזירה למדף; המחברות = התרמיל, הזיכרונות = התמונות
function roomOpenShelf() {
    const stage = srStage();
    if (!stage) return;
    stage.querySelector('.sr-shelfview')?.remove();
    const box = document.createElement('div');
    box.className = 'sr-shelfview';
    stage.appendChild(box);
    srRenderShelfView(box);
    const loads = [typeof roomFetchWishes === 'function' ? roomFetchWishes() : null, typeof roomFetchQuotes === 'function' ? roomFetchQuotes() : null];
    Promise.all(loads).then(() => { if (box.isConnected) srRenderShelfView(box); }).catch(() => {}).then(() => { if (box.isConnected) srsTourMaybeStart(box); });
}
function srRefreshShelfView() {
    const stage = srStage();
    const box = stage && stage.querySelector('.sr-shelfview');
    if (box) srRenderShelfView(box);
}
function srRenderShelfView(box) {
    box.innerHTML = `
        <div class="sr-sub-head"><button type="button" class="sr-sub-back">${SR_CHEVRON.prev}${srEsc(t('room_back_to_room'))}</button><b>${srEsc(roomItemName('shelf'))}</b><span class="srs-tour-slot"><button type="button" class="srs-tour-again" aria-label="${srEsc(t('srs_tour_again'))}" title="${srEsc(t('srs_tour_again'))}">?</button></span></div>
        <div class="sr-shelf-scene">${srShelfSceneSvg()}</div>`;
    if (typeof srFitTexts === 'function') srFitTexts(box);
    // המדף מקרוב - רק כשהציור שלם (בקשתה 2026-12-19: "לתקן" - הוא נראה חצי טעון)
    if (typeof nmgHealArt === 'function') nmgHealArt(box);
    // חזרה לקיר - מצויר מחדש, כדי שהצנצנת הקטנה בארון תראה את הפתקים החדשים
    box.querySelector('.sr-sub-back').addEventListener('click', () => { box.remove(); if (srIsOpen()) srRenderWall(); });
    box.querySelectorAll('[data-go]').forEach(g => {
        const go = () => srShelfGo(g.dataset.go);
        g.addEventListener('click', go);
        g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
    box.querySelector('.srs-tour-again').addEventListener('click', () => srsTourShow(box, 0));
    // הציור התחלף (פתקים/ציטוטים נטענו) באמצע הסיור - הסיור ממשיך מאותו צעד
    if (box._tour != null) srsTourShow(box, box._tour);
}
// ---------- סיור קטן במדף (בקשתה 2026-12-19: "הקטע עם הארון שפותחים אותו אפשר לספר קצת כמו סיור ממש קטן") ----------
// בפעם הראשונה שהמדף נפתח: אור על כל דבר בתורו + בועה עם השם ומשפט אחד. "?" למעלה מראה אותו שוב
const srsTourKey = () => 'weekwise_shelf_tour_' + (typeof currentUserId !== 'undefined' && currentUserId ? currentUserId : 'x');
const SRS_TOUR = [
    { id: 'books', name: () => t('room_shelf_books'), line: () => t('srs_tour_books') },
    { id: 'jar', name: () => roomItemName('jar'), line: () => t('srs_tour_jar') },
    { id: 'quotes', name: () => t('room_shelf_quotes'), line: () => t('srs_tour_quotes') },
    { id: 'notebooks', name: () => t('room_shelf_notebooks'), line: () => t('srs_tour_notebooks').replace('{bag}', t('nm_tour_bag_title')) },
    { id: 'photos', name: () => t('room_shelf_memories'), line: () => t('srs_tour_photos') }
];
function srsTourSeen() { try { return !!localStorage.getItem(srsTourKey()); } catch (e) { return true; } }
function srsTourMaybeStart(box) {
    if (srsTourSeen() || box._tour != null) return;
    setTimeout(() => { if (box.isConnected && box._tour == null && !srsTourSeen()) srsTourShow(box, 0); }, 650);
}
function srsTourEnd(box) {
    box._tour = null;
    box.querySelector('.srs-tour')?.remove();
    try { localStorage.setItem(srsTourKey(), '1'); } catch (e) {}
}
function srsTourShow(box, i) {
    const step = SRS_TOUR[i];
    // כל הדבר עם השלט שלו (הקבוצה, לא רק המלבן השקוף)
    const hot = step && box.querySelector(`[data-go="${step.id}"]`);
    if (!hot) { srsTourEnd(box); return; }
    box._tour = i;
    let ov = box.querySelector('.srs-tour');
    if (!ov) {
        ov = document.createElement('div');
        ov.className = 'srs-tour';
        ov.setAttribute('role', 'dialog');
        ov.setAttribute('aria-modal', 'true');
        box.appendChild(ov);
    }
    // המדף יכול לגלול קצת בטלפון: הדבר עולה לתוך המסך, והשכבה מכסה את כל הגובה
    const r0 = hot.getBoundingClientRect(), b0 = box.getBoundingClientRect();
    if (r0.bottom > b0.bottom - 150 || r0.top < b0.top + 60) box.scrollTop += (r0.top + r0.height / 2) - (b0.top + b0.height / 2);
    const b = box.getBoundingClientRect(), r = hot.getBoundingClientRect();
    const full = Math.max(box.scrollHeight, box.clientHeight);
    ov.style.height = full + 'px';
    const pad = 6, top0 = box.scrollTop;
    const x = Math.max(4, r.left - b.left - pad), y = Math.max(4, r.top - b.top + top0 - pad);
    const w = Math.min(b.width - x - 4, r.width + pad * 2), h = r.height + pad * 2;
    const below = (r.top + r.height / 2) < (b.top + b.height / 2);
    const last = i === SRS_TOUR.length - 1;
    const dots = SRS_TOUR.map((s, k) => `<i class="${k === i ? 'is-on' : ''}"></i>`).join('');
    ov.innerHTML = `
        <div class="srs-tour-ring" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></div>
        <div class="srs-tour-bubble ${below ? 'is-below' : 'is-above'}" style="${below ? `top:${Math.round(y + h + 12)}px` : `bottom:${Math.round(full - y + 12)}px`}" aria-live="polite">
            <b class="srs-tour-name">${srEsc(step.name())}</b>
            <p class="srs-tour-line">${srEsc(step.line())}</p>
            <div class="srs-tour-foot">
                <span class="srs-tour-dots" aria-hidden="true">${dots}</span>
                ${last ? '' : `<button type="button" class="srs-tour-skip">${srEsc(t('wl_rest_skip'))}</button>`}
                <button type="button" class="srs-tour-next">${srEsc(t(last ? 'onboarding_finish_btn' : 'myday_next'))}</button>
            </div>
        </div>`;
    ov.querySelector('.srs-tour-next').addEventListener('click', () => (last ? srsTourEnd(box) : srsTourShow(box, i + 1)));
    ov.querySelector('.srs-tour-skip')?.addEventListener('click', () => srsTourEnd(box));
    ov.querySelector('.srs-tour-next').focus({ preventScroll: true });
}
function srShelfGo(id) {
    if (id === 'books') { roomOpenLibrary({ fromShelf: true }); return; }
    if (id === 'quotes') { roomOpenQuotes({ fromShelf: true }); return; }
    if (id === 'jar') { roomOpenJar({ fromShelf: true }); return; }
    closeSecretRoom();
    if (id === 'notebooks' && typeof openBag === 'function') openBag();
    else if (id === 'photos' && typeof nmGo === 'function') nmGo('photos');
}
// עד max שורות של עד n תווים בערך, והאחרונה מקוצרת עם … אם נשאר טקסט (לכרטיסי הציטוטים על המדף)
function srsWrap(s, n, max) {
    const words = String(s || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = '';
    words.forEach(w => { if ((cur + ' ' + w).trim().length > n && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
    if (cur) lines.push(cur);
    if (lines.length > max) { lines[max - 1] = srClip(lines.slice(max - 1).join(' '), n); lines.length = max; }
    return lines;
}
// 🎨 2026-10-14: המדף מקרוב הוא ציור (world/shelf-closeup.jpg) - הספרים על המדף העליון, המחברות והתמונות למטה, וקיסוס.
// מעליו: הצנצנת (עם הפתקים והגחליליות שלה) ליד הספרים, כרטיסי הציטוטים על המדף השלישי, ושלט נחושת לכל דבר. 390×780
function srShelfSceneSvg() {
    const p = 'srs';
    const wishes = typeof roomWishes !== 'undefined' && Array.isArray(roomWishes) ? roomWishes : [];
    const quotes = typeof roomQuotes !== 'undefined' && Array.isArray(roomQuotes) ? roomQuotes : [];
    const label = (cx, y, w, text) => `<g class="srs-label" aria-hidden="true"><rect x="${cx - w / 2}" y="${y}" width="${w}" height="20" rx="5" fill="url(#${p}Brass)"/><rect x="${cx - w / 2 + 2}" y="${y + 2}" width="${w - 4}" height="16" rx="4" fill="none" stroke="#fff3cf" stroke-opacity="0.5"/><text x="${cx}" y="${y + 14.5}" text-anchor="middle" font-size="11" font-weight="700" fill="#4a2d12" data-fit="${w - 14}">${srEsc(text)}</text></g>`;
    const hot = (id, name, box, inner) => `<g class="sr-hot srs-hot" data-go="${id}" role="button" tabindex="0" aria-label="${srEsc(name)}"><rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" fill="transparent"/>${inner}</g>`;
    // הציטוטים: כרטיסים ממוסגרים שעומדים על המדף השלישי (QY), עם תחילת הציטוטים האחרונים (או רק סימן ציטוט כשאין עדיין)
    const QY = 433;
    const frame = (x, w, h, tilt, q) => {
        const lines = q ? srsWrap(q.quote, Math.max(9, Math.round(w / 7.2)), 3) : [];
        return `<g transform="rotate(${tilt} ${x + w / 2} ${QY})"><rect x="${x + 3}" y="${QY - h + 4}" width="${w}" height="${h}" rx="3" fill="#000" opacity="0.22"/><rect x="${x}" y="${QY - h}" width="${w}" height="${h}" rx="3" fill="url(#${p}Frame)"/><rect x="${x + 6}" y="${QY - h + 6}" width="${w - 12}" height="${h - 12}" rx="1.5" fill="#fbf4e6"/>
            <text x="${x + 13}" y="${QY - h + 30}" font-family="Georgia, 'Times New Roman', serif" font-size="${q ? 22 : 34}" fill="#d9a648">“</text>
            ${lines.map((l, i) => `<text x="${x + w / 2}" y="${QY - h + 44 + i * 13}" text-anchor="middle" font-size="9.5" fill="#4a3826">${srEsc(l)}</text>`).join('')}
            ${q ? `<rect x="${x + w / 2 - 12}" y="${QY - 22}" width="24" height="1.6" rx="0.8" fill="#d9a648" opacity="0.7"/>` : ''}</g>`;
    };
    const recent = quotes.slice(-3).reverse();
    const frames = frame(46, 80, 90, -3, recent[0]) + frame(134, 88, 98, 2, recent[1]) + frame(228, 74, 86, -1.5, recent[2]);
    return `<svg class="srs-svg" viewBox="0 0 390 780" preserveAspectRatio="xMidYMid slice" role="group" aria-label="${srEsc(roomItemName('shelf'))}">
        <defs>
            <linearGradient id="${p}Brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7dfa0"/><stop offset="1" stop-color="#c9973f"/></linearGradient>
            <linearGradient id="${p}Frame" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a7795a"/><stop offset="1" stop-color="#6b4632"/></linearGradient>
        </defs>
        <image class="sr-art" href="world/shelf-closeup.jpg" x="-22.7" y="0" width="435.4" height="780" preserveAspectRatio="none" aria-hidden="true"/>
        ${srSparkleField(195, 390, 175, 320, 20, 2, 5)}
        ${hot('books', t('room_shelf_books'), [22, 106, 196, 150], label(118, 258, 110, t('room_shelf_books')))}
        ${hot('jar', roomItemName('jar'), [240, 100, 126, 156], srJarShelfSvg(wishes, 303, 230, 112) + srSparkleField(303, 236, 26, 34, 9, 1.5, 13) + srSparkleField(303, 214, 66, 66, 9, 1.9, 17) + label(303, 258, 104, roomItemName('jar')))}
        ${hot('quotes', t('room_shelf_quotes'), [40, 330, 270, 134], frames + label(178, 440, 96, t('room_shelf_quotes')))}
        ${hot('notebooks', t('room_shelf_notebooks'), [46, 556, 146, 86], label(118, 645, 96, t('room_shelf_notebooks')))}
        ${hot('photos', t('room_shelf_memories'), [208, 518, 152, 124], label(284, 645, 96, t('room_shelf_memories')))}
    </svg>`;
}

// ---------- הגג (שלב 2) ----------
// לפי בקשה מפורשת: כוכבים שהם לא מפתחות - פשוט יפים; נגיעה בכוכב = הוא נופל ככוכב נופל וחוזר למקום;
// עיר יפה מבצבצת מעל הרעפים, ובאופק הרחוק יער וים. וגם (מהבקשה על הגג): רעפים, מקום לשבת וחתול
const ROOF_STARS = 24;
// 🎨 2026-10-14 (לפי בקשה מפורשת: "יש את הציורים אתה יכול לשים אותם"): צמרת העץ - world/treetop.jpg (ירח, אגם, הרים
// ויער מלמטה, מרפסת עגולה עם תיבה, כרית וטלסקופ). הטלסקופ והתיבה מצוירים: עד שהם נפתחים - צעיף ומנעול. החתול הגזור
// (world/cat-*.png, "שמתי עוד תמונות של חתול כדי שתוכל לשים אותו בגג") יושב על הכרית. קואורדינטות: 390×780, הקבוצה
// הפנימית מוזזת 220 למטה (כמו קודם)
function roomRoofScene() {
    const scopeOpen = roomIsUnlocked('telescope'), chestOpen = roomIsUnlocked('chest');
    const veil = (x, y, w, h) => (typeof srpVeil === 'function' ? srpVeil(x, y, w, h) : '');
    return `
        <svg class="sr-roof-scene sr-roof-painted" viewBox="0 0 390 780" preserveAspectRatio="xMidYMax slice" role="group" aria-label="${srEsc(roomItemName('roof'))}">
            <image class="srp-art" href="world/treetop.jpg" x="-22.7" y="0" width="435.4" height="780" preserveAspectRatio="none" aria-hidden="true"/>
            <g transform="translate(0 220)">
            ${scopeOpen ? '' : `${veil(258, 284, 94, 166)}${srLockBadge(304, 352, 'telescope')}`}
            ${chestOpen ? '' : `${veil(48, 362, 92, 82)}${srLockBadge(93, 392, 'chest')}`}
            ${roomCatSvg()}
            ${scopeOpen ? roomScopeSvg() : ''}
            ${chestOpen ? roomChestSvg() : ''}
            </g>
        </svg>`;
}
// החתול על הגג (לפי בקשה מפורשת) - החתול המצויר יושב על הכרית. מאז 2026-10-16 רק ציור, בלי תנועות ובלי נגיעות (לפי בקשה
// מפורשת: "תמחק את כל מה שהוא עושה כי זה לא נראה טוב שיהיה בנתיים ציור עד שנבין איך לתקן את זה"). (0,0) = בין הכפות
function roomCatSvg() {
    return `<g class="sr-cat sr-cat-art" aria-hidden="true">
        <image class="sr-cat-sit" href="world/cat-sit.png" x="-32.2" y="-80" width="64.4" height="80"/>
    </g>`;
}
function roomOpenRoof(opts = {}) {
    const stage = srStage();
    if (!stage) return;
    let seed = 7;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    let stars = '';
    for (let i = 0; i < ROOF_STARS; i++) {
        const x = 6 + rnd() * 88, y = 5 + rnd() * 44;
        const size = rnd() < 0.3 ? 'is-big' : rnd() < 0.5 ? 'is-small' : '';
        stars += `<button type="button" class="sr-star ${size}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;animation-delay:${((i * 0.37) % 3).toFixed(2)}s" aria-label="${srEsc(t('room_star_aria'))}"></button>`;
    }
    // כוכבים מתיבת האוצר: כל כוכב שנמצא בתיבה נשאר בשמיים, גדול וזוהר
    for (let i = 0; i < roomChestStars(); i++) {
        const x = 10 + rnd() * 80, y = 6 + rnd() * 40;
        stars += `<button type="button" class="sr-star is-big is-gift" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;animation-delay:${((i * 0.53) % 3).toFixed(2)}s" aria-label="${srEsc(t('room_chest_star'))}"></button>`;
    }
    const box = document.createElement('div');
    box.className = 'sr-roof';
    box._opts = opts;
    box.innerHTML = `
        <div class="sr-sub-head"><button type="button" class="sr-sub-back">${SR_CHEVRON.prev}${srEsc(t('room_back_to_room'))}</button><b>${srEsc(roomItemName('roof'))}</b><span></span></div>
        <div class="sr-roof-sky">
            ${roomRoofScene()}
            ${stars}
        </div>`;
    stage.appendChild(box);
    const guided = roomGuideUnlock();
    if (guided && guided.id === 'roof') roomGuideDone();
    else if (guided && guided.roof) roomShowArrow(box, box.querySelector(`[data-roof-hot="${guided.id}"]`) || box.querySelector('.sr-wish'), roomGuideDone);
    box.querySelector('.sr-sub-back').addEventListener('click', () => { if (opts.fromHall) closeSecretRoom(); else box.remove(); });
    const sky = box.querySelector('.sr-roof-sky');
    // 🐈 החתול על הכרית בתלת־ממד, אם יש (world3d.js) - במקום הציור הישן
    if (typeof nmg3dUpgradeRoofCat === 'function') nmg3dUpgradeRoofCat(sky);
    box.querySelectorAll('.sr-star').forEach(s => s.addEventListener('click', () => roomStarFall(s)));
    // 🔭 הטלסקופ ו-🧰 תיבת האוצר (שלב 8)
    box.querySelectorAll('[data-roof-hot]').forEach(h => {
        const go = () => { if (h.dataset.roofHot === 'telescope') roomOpenTelescope(); else roomOpenChest(h); };
        h.addEventListener('click', go);
        h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
    // ומדי פעם כוכב נופל לבד, בלי לגעת
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const shoot = () => { if (!box.isConnected) return; roomShootingStar(sky); setTimeout(shoot, 11000 + Math.random() * 9000); };
    if (!reduce) setTimeout(shoot, 6000);
}
// ---------- 🔭 הטלסקופ ו-🧰 תיבת האוצר על הגג (שלב 8, לפי בחירה מפורשת: רעיונות לגג 2 ו-1) ----------
// הטלסקופ: מסתכלים דרכו ורואים קבוצת כוכבים שמצטיירת מהאתגרים שהסתיימו - כל אתגר הוא כוכב, ונגיעה בכוכב אומרת
// איזה אתגר זה היה. התיבה: נעולה; 3 ימים ברצף עם ✓ על ארוחה - והיא נפתחת: בפנים מכתב קטן, מדבקה למכסה או כוכב
// חדש לשמיים (לפי הסדר), ואז נסגרת ל-3 הימים הבאים. נשמר ב-new_me_room (chest_gifts, chest_opened_on)
function roomChestGifts() { return Math.max(0, Number(roomState && roomState.chest_gifts) || 0); }
function roomChestStars() { return Math.floor(roomChestGifts() / 3); }
// הטלסקופ והתיבה מצוירים בציור של הצמרת - כאן רק מה שזוהר ונוגעים בו (ניצוץ בעדשה; הילה כשהתיבה מוכנה, שלוש נקודות
// של הרצף מעליה והמדבקות שנאספו על החזית שלה)
function roomScopeSvg() {
    return `<g class="sr-roof-hot sr-scope" data-roof-hot="telescope" role="button" tabindex="0" aria-label="${srEsc(roomItemName('telescope'))}">
        <circle class="sr-scope-glint" cx="273" cy="296" r="3" fill="#fff3c4"/>
        <rect x="256" y="282" width="96" height="168" fill="transparent"/>
    </g>`;
}
const ROOM_CHEST_LID = 'M54 403 V382 Q54 369 70 369 H113 Q129 369 129 382 V403 Z';
function roomChestSvg() {
    return `<defs><clipPath id="srChestLidClip"><path d="${ROOM_CHEST_LID}"/></clipPath>
            <linearGradient id="srChestIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c0f08"/><stop offset="0.6" stop-color="#3a2214"/><stop offset="1" stop-color="#5a3620"/></linearGradient></defs>
        <g class="sr-roof-hot sr-chest" data-roof-hot="chest" role="button" tabindex="0" aria-pressed="false" aria-label="${srEsc(roomItemName('chest'))}">
            <g class="sr-chest-inside">
                <path d="${ROOM_CHEST_LID}" fill="url(#srChestIn)"/>
                <path d="M58 398 H125" stroke="#8a5a34" stroke-width="2" stroke-linecap="round"/>
                <path d="M58 403 H125" stroke="#c9a46a" stroke-width="2.4" stroke-linecap="round"/>
            </g>
            <g class="sr-chest-lid2"><g clip-path="url(#srChestLidClip)"><image href="world/treetop.jpg" x="-22.7" y="-220" width="435.4" height="780" preserveAspectRatio="none"/></g></g>
            <rect x="46" y="344" width="96" height="100" fill="transparent"/>
        </g>`;
}
// האתגרים שהסתיימו, לפי הסדר (כל אתגר פעם אחת). מנהלת המוצר בלי אתגרים אמיתיים (מפתחות PM) רואה איך זה
// ייראה - כוכב לכל מפתח שאחרי הדלת
function roomDoneChallenges() {
    const rows = typeof nmChallenges !== 'undefined' && Array.isArray(nmChallenges) ? nmChallenges : [];
    const seen = new Set();
    const done = rows.filter(c => c.status === 'done' && typeof nmChDef === 'function' && nmChDef(c.challenge_key))
        .sort((a, b) => String(a.completed_at || '').localeCompare(String(b.completed_at || '')))
        .filter(c => { if (seen.has(c.challenge_key)) return false; seen.add(c.challenge_key); return true; })
        .map(c => ({ title: nmChTitle(c.challenge_key), date: c.completed_at ? String(c.completed_at).slice(0, 10) : '' }));
    if (!done.length && roomIsDev() && typeof NEW_ME_CHALLENGES !== 'undefined') return NEW_ME_CHALLENGES.slice(0, Math.max(0, roomKeys() - 1)).map(c => ({ title: nmChTitle(c.key), date: '' }));
    return done;
}
// ספירלה בזווית הזהב: הכוכבים מתפזרים יפה, והקווים ביניהם מציירים "קבוצת כוכבים"
function roomScopePoint(i) {
    const a = i * 2.39996 + 0.6, r = 18 + 78 * Math.sqrt((i + 1) / 21);
    return { x: 120 + Math.cos(a) * r, y: 120 + Math.sin(a) * r };
}
// 🔭 מסתכלים דרך הטלסקופ (לפי בקשה מפורשת, 2026-10-16: "לעשות שיהיה אפשר לראות דרך זה"): העדשה העגולה מראה את שמי
// הלילה שבציור של הצמרת, מקרוב - גוררים כדי להסתכל מסביב (גם בחצים), וקבוצת הכוכבים של האתגרים שהסתיימו מעליהם
function roomOpenTelescope() {
    const stage = srStage();
    if (!stage) return;
    stage.querySelector('.sr-scopev')?.remove();
    const done = roomDoneChallenges();
    const pts = done.map((_, i) => roomScopePoint(i));
    const lines = pts.slice(1).map((p, i) => `<line x1="${pts[i].x.toFixed(1)}" y1="${pts[i].y.toFixed(1)}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}"/>`).join('');
    const stars = pts.map((p, i) => `<g class="sr-scope-star" data-i="${i}" role="button" tabindex="0" aria-label="${srEsc(done[i].title)}"><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="11" fill="transparent"/><circle class="sr-scope-dot" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.6" fill="#fff6d8"/><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="8" fill="url(#srScopevGlow)"/></g>`).join('');
    const twinkle = Array.from({ length: 22 }, (_, i) => `<i style="--x:${(i * 41) % 100}%;--y:${(i * 67) % 100}%;--d:${(i % 6) * 0.5}s"></i>`).join('');
    const box = document.createElement('div');
    box.className = 'sr-scopev';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', t('room_scope_title'));
    box.innerHTML = `
        <button type="button" class="sr-sub-back sr-scopev-back">${SR_CHEVRON.prev}${srEsc(t('nm_back'))}</button>
        <div class="sr-scopev-lens" tabindex="0" aria-label="${srEsc(t('room_scope_title'))}">
            <div class="sr-scopev-sky"></div>
            <div class="sr-scopev-twinkle" aria-hidden="true">${twinkle}</div>
            <svg class="sr-scopev-const" viewBox="0 0 240 240">
                <defs><radialGradient id="srScopevGlow"><stop offset="0" stop-color="#fff3c4" stop-opacity="0.85"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></radialGradient></defs>
                <g stroke="#cfe6ff" stroke-width="1" opacity="0.6" stroke-linecap="round">${lines}</g>
                ${stars}
            </svg>
        </div>
        <p class="sr-scopev-name" aria-live="polite">${srEsc(done.length ? t('room_scope_hint').replace('{n}', srFmt(done.length)) : t('room_scope_empty'))}</p>`;
    stage.appendChild(box);
    const lens = box.querySelector('.sr-scopev-lens');
    const sky = box.querySelector('.sr-scopev-sky');
    // מתחילים מול הירח; גוררים כדי להסתכל מסביב
    const pos = { x: 15, y: 40 };
    const paint = () => { sky.style.backgroundPosition = `${pos.x.toFixed(2)}% ${pos.y.toFixed(2)}%`; };
    paint();
    let drag = null;
    lens.addEventListener('pointerdown', e => { if (e.target.closest('.sr-scope-star')) return; drag = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y }; try { lens.setPointerCapture(e.pointerId); } catch {} });
    lens.addEventListener('pointermove', e => {
        if (!drag) return;
        const w = lens.clientWidth;
        pos.x = Math.max(0, Math.min(100, drag.px - (e.clientX - drag.x) / (w * 2.3) * 100));
        pos.y = Math.max(0, Math.min(62, drag.py - (e.clientY - drag.y) / (w * 4.1) * 100));
        paint();
    });
    ['pointerup', 'pointercancel'].forEach(ev => lens.addEventListener(ev, () => { drag = null; }));
    lens.addEventListener('keydown', e => {
        const step = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key];
        if (!step) return;
        e.preventDefault();
        pos.x = Math.max(0, Math.min(100, pos.x + step[0]));
        pos.y = Math.max(0, Math.min(62, pos.y + step[1]));
        paint();
    });
    const name = box.querySelector('.sr-scopev-name');
    box.querySelectorAll('.sr-scope-star').forEach(st => {
        const pick = () => {
            box.querySelectorAll('.sr-scope-star.on').forEach(x => x.classList.remove('on'));
            st.classList.add('on');
            const c = done[Number(st.dataset.i)];
            name.textContent = c.date && typeof nmShortDate === 'function' ? `${c.title} · ${nmShortDate(c.date)}` : c.title;
        };
        st.addEventListener('click', pick);
        st.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    });
    const close = () => box.remove();
    box.querySelector('.sr-scopev-back').addEventListener('click', close);
    box.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    setTimeout(() => lens.focus({ preventScroll: true }), 200);
}
// 🧳 התיבה בגג נפתחת (לפי בקשה מפורשת, 2026-10-16: "שהמזוודה תיפתח - לא יהיה פה עוד כלום, אבל בנתיים"): המכסה המצויר
// (עותק של הציור, חתוך לצורת המכסה) עולה ונוטה אחורה, ומבפנים - תיבה ריקה. נגיעה שוב סוגרת
function roomOpenChest(el) {
    const open = el.classList.toggle('is-open');
    el.setAttribute('aria-pressed', open ? 'true' : 'false');
}
// כוכב נופל (לפי בקשה מפורשת: "שייפלו ממש, שיהיה יפה"; ואחר כך: "הולכים אחורה במקום קדימה... קדימה, בלי
// הכמה נקודות"): הבזק ושובל ארוך וזוהר מאחוריו, תמיד קדימה - בכיוון הקריאה (שמאלה בעברית, ימינה ב-LTR) -
// ואז הכוכב חוזר למקומו
const ROOM_STAR_FALL_MS = 2100;
function roomStarFall(s) {
    if (s.classList.contains('falling') || s.classList.contains('back')) return;
    const forward = srIsRtl() ? 1 : -1;
    s.style.setProperty('--fall-x', `${forward * -280}px`);
    s.style.setProperty('--tail-a', forward > 0 ? '-41.5deg' : '-138.5deg');
    s.classList.add('falling');
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => { s.classList.remove('falling'); s.classList.add('back'); }, reduce ? 400 : ROOM_STAR_FALL_MS);
    setTimeout(() => s.classList.remove('back'), (reduce ? 400 : ROOM_STAR_FALL_MS) + 1300);
}
function roomShootingStar(sky) {
    if (!sky || !sky.isConnected) return;
    const el = document.createElement('i');
    el.className = 'sr-shoot' + (srIsRtl() ? '' : ' is-ltr');
    el.style.left = `${((srIsRtl() ? 35 : 10) + Math.random() * 55).toFixed(1)}%`;
    el.style.top = `${(4 + Math.random() * 20).toFixed(1)}%`;
    sky.appendChild(el);
    setTimeout(() => el.remove(), 1700);
}

// ---------- הספרייה (בתוך ארון הספרים): הספרים מפינת הקריאה ----------
async function roomOpenLibrary(opts = {}) {
    const stage = srStage();
    if (!stage) return;
    let books = [];
    if (supabaseClient && currentUserId) {
        const { data } = await supabaseClient.from('books').select('id, title').eq('user_id', currentUserId).order('created_at', { ascending: true }).limit(40);
        books = data || [];
    }
    const spines = ['#ff7ab8', '#93c5fd', '#fcd34d', '#86efac', '#c084fc', '#fda4af', '#7dd3fc', '#f59e0b'];
    const box = document.createElement('div');
    box.className = 'sr-library';
    box.innerHTML = `
        <div class="sr-sub-head"><button type="button" class="sr-sub-back">${SR_CHEVRON.prev}${srEsc(t(opts.fromShelf ? 'room_back_to_shelf' : 'room_back_to_room'))}</button><b>${srEsc(roomItemName('library'))}</b><span></span></div>
        <div class="sr-lib-shelves">
            ${books.length ? books.map((b, i) => `<button type="button" class="sr-book" style="--sr-book:${spines[i % spines.length]};height:${120 + ((i * 37) % 40)}px" title="${srEsc(b.title)}"><span>${srEsc(srClip(b.title, 26))}</span></button>`).join('') : `<p class="sr-lib-empty">${srEsc(t('room_library_empty'))}</p>`}
        </div>
        <button type="button" class="sr-lib-open">📚 ${srEsc(t('room_library_open'))}</button>`;
    stage.appendChild(box);
    box.querySelector('.sr-sub-back').addEventListener('click', () => box.remove());
    const open = () => { closeSecretRoom(); if (typeof openBooksSection === 'function') openBooksSection(); };
    box.querySelector('.sr-lib-open').addEventListener('click', open);
    box.querySelectorAll('.sr-book').forEach(b => b.addEventListener('click', open));
}

// ---------- כפתור המפתח של מנהלת המוצר (חשבון המפתחים בלבד) ----------
// לפי בקשה מפורשת: "כאילו אני אחרי אתגר... שיפתח כמו שיפתח כרגיל למשתמשים". + = אתגר הסתיים
// (חגיגת האתגר הרגילה ואז חגיגת המפתח, בדיוק כמו אצל כולם); − = סוגר את המפתח האחרון כדי לראות שוב
function roomRenderDevKeys() {
    let el = document.getElementById('sr-dev-keys');
    // לפי בקשה מפורשת (2026-10-14): רק בהגדרות של New Me ("המנעול שיש לי עכשיו רק שם") - העולמות והמסדרון נקיים
    const parent = roomIsDev() && roomLoaded ? document.querySelector('#new-me-root .nm-dev-keys-slot') : null;
    if (!parent) { if (el) el.remove(); return; }
    if (!el || el.parentNode !== parent) {
        if (el) el.remove();
        el = document.createElement('div');
        el.id = 'sr-dev-keys';
        el.className = 'sr-dev-keys';
        parent.appendChild(el);
    }
    el.classList.add('is-row');
    el.innerHTML = `
        <span class="sr-dev-tag">PM</span>
        <button type="button" class="sr-dev-add" onclick="roomDevAddKey()" title="${srEsc(t('room_dev_add'))}" aria-label="${srEsc(t('room_dev_add'))}">${SR_KEY_SVG}<b>+</b></button>
        <span class="sr-dev-count" aria-label="${srEsc(t('room_dev_count').replace('{n}', srFmt(roomKeys())))}">${srFmt(roomKeys())}</span>
        <button type="button" class="sr-dev-remove" onclick="roomDevRemoveKey()" title="${srEsc(t('room_dev_remove'))}" aria-label="${srEsc(t('room_dev_remove'))}" ${roomKeys() > 0 ? '' : 'disabled'}>−</button>`;
}

async function roomDevAddKey() {
    if (!roomIsDev()) return;
    if (!roomLoaded) await roomLoad();
    await roomSetDevDelta(roomDevDelta() + 1);
    const keys = roomKeys();
    roomRenderDevKeys();
    // המפתח הראשון מגיע מ-3 ימים עם New Me (בלי חגיגת אתגר) - שאר המפתחות אחרי חגיגת אתגר רגילה
    if (keys > 1 && typeof nmCelebrateChallenge === 'function' && typeof NEW_ME_CHALLENGES !== 'undefined') {
        const def = NEW_ME_CHALLENGES[(keys - 2) % NEW_ME_CHALLENGES.length];
        nmCelebrateChallenge({ challenge_key: def.key, kind: def.kind }, { n: Math.min(NEW_ME_CHALLENGES.length, keys - 1), simulated: true });
        return;
    }
    await roomCheckNewKeys();
}

async function roomDevRemoveKey() {
    if (!roomIsDev() || roomKeys() <= 0) return;
    if (!roomLoaded) await roomLoad();
    const before = roomKeys();
    await roomSetDevDelta(roomDevDelta() - 1);
    const keys = roomKeys();
    if ((Number(roomState.keys_seen) || 0) > keys) await roomSave({ keys_seen: keys });
    const closed = ROOM_UNLOCKS.find(u => u.n === before);
    showAppToast(closed ? t('room_dev_closed').replace('{item}', roomItemName(closed.id)) : t('room_dev_count').replace('{n}', srFmt(keys)));
    if (keys < 1 && !roomCanEnter() && srIsOpen()) closeSecretRoom();
    roomAfterKeysChange();
}
