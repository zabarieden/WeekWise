// 🔄 sync-prefs.js - אותו דבר בכל מכשיר (בקשתה 2026-12-05: "הכל הכל הכל", למשל "המתכונים שלי" שהופיעו במסך הבית בדפדפן
// ולא בנייד). הגדרות שנשמרו עד עכשיו רק במכשיר (localStorage) נשמרות עכשיו גם בחשבון - בתוך calPrefs.ls, כלומר
// user_premium.calendar_prefs שכבר מסונכרן (בלי טבלה ובלי עמודה חדשה). לכל ערך זמן שינוי: כששני מכשירים שינו, האחרון מנצח.
// לא כאן: מה שכבר נשמר בחשבון בדרך משלו (ערכה, גופן, מצב בהיר, שפה, מים, מזג אוויר, צליל תזכורות...), מטמונים, טיוטות,
// המיקום של המכשיר, הרשאת התראות ודגלים של המכשיר עצמו. נטען אחרי calendar-views.js
'use strict';

// {u} = המזהה של המשתמש המחובר
const SYNC_LS_KEYS = [
    // 🏠 מסך הבית: קיצור הדרך למתכונים, מצב פוקוס, הצעות "לא עכשיו" בבלוק
    'weekwise_home_recipes', 'weekwise_home_focus', 'weekwise_block_no_{u}',
    // 🌍 המדינה (ערכי קלוריות של רשתות, היום של שיחת סוף השבוע)
    'weekwise_user_country_{u}',
    // 🗓️ לוח השבוע: שעות ומשבצות; יומנים ששיתפו איתי והוסתרו
    'weekwise_default_hours_{u}', 'weekwise_day_slots_{u}', 'weekwise_calxt_hidden_{u}',
    // 💰 התקציב: אילו כרטיסים מוצגים; 🍽️ כמה ארוחות ונשנושים
    'weekwise_finance_cards_{u}', 'weekwise_meal_count', 'weekwise_snack_count',
    // 💪 אימונים
    'weekwise_workout_view', 'weekwise_workout_ex_ticks', 'weekwise_workout_ai_answers', 'weekwise_wl_unit_{u}', 'weekwise_wl_rest_{u}',
    'weekwise_wk_exmore_{u}', 'weekwise_sport_last_type_{u}',
    // 🃏 הנושא של השבוע ב"הקלף של היום"
    'weekwise_vc_week_{u}',
    // 🎯 יעדים וספרייה (השורות של "בשבילי" תמיד נפתחות סגורות - לא נשמר, 2026-12-15)
    'weekwise_goals_horizon', 'weekwise_wk_badges_{u}', 'weekwise_glib_book_{u}',
    // ♿ נגישות
    'weekwise_ui_scale', 'weekwise_high_contrast', 'weekwise_color_filter',
    // 🎨 הערכה שהייתה לפני הקסומה
    'weekwise_theme_before_magic_{u}',
    // 🧭 מה שכבר ראו פעם אחת - לא חוזר במכשיר אחר
    'weekwise_tour_day_{u}', 'weekwise_routine_tour_v1_{u}', 'weekwise_cam_ok_{u}', 'weekwise_good_things_intro_{u}', 'weekwise_good_things_skip_{u}',
    'weekwise_premium_seen_{u}', 'weekwise_prog_init_{u}',
    // NOT10 Nourish+
    'weekwise_nm_tour_seen', 'weekwise_nm_tour_at', 'weekwise_nm_me1_intro_seen', 'weekwise_nm_photo_nudge_week', 'weekwise_nm_photo_nudge_month', 'weekwise_nm_ch_suggest_hidden',
    'weekwise_nm_ch_seen_ended', 'weekwise_nm_ch_seen_extra', 'weekwise_nm_week_check_{u}', 'weekwise_magic_offered_{u}', 'weekwise_nm_kcal_confirm_{u}', 'weekwise_nm_tips_seen_{u}',
    // 🗺️ מפת העולם: חגיגת היעד הגדול והשאלה על מסע חדש - פעם אחת, לא שוב במכשיר אחר
    'weekwise_wm_goal_{u}', 'weekwise_wm_done_{u}',
    // 🔓 חשבון הפיתוח: 'הכול פתוח' - אותו מצב בכל מכשיר
    'weekwise_dev_open_all',
    // 🏡 החדר הסודי
    'weekwise_room_prefs_{u}', 'weekwise_room_care_{u}', 'weekwise_shelf_tour_{u}',
    // ⏰ "תזכיר לי עוד מעט": מספר הדקות האחרון שנבחר
    'weekwise_snooze_min',
    // ↔️ סדר הלשוניות של "היום שלי" וסדר הצ'יפים של היעדים
    'weekwise_myday_tab_order2_{u}', 'weekwise_gv_goal_order_{u}',
    // 💜 NOT10 Nourish+: מה אוהבים לאכול (התפריט נבנה מזה - nm-likes.js)
    'weekwise_nm_likes_{u}',
    // 💜 Nourish+: people around make good eating harder? "yes" = a gentle tip about once a week (nm-people.js)
    'weekwise_nm_people_{u}',
    'weekwise_nm_train_{u}',
    // 🌱 Nourish+: the adaptation week - the day's tip was seen today, and that it was seen at all (new-me.js nmAdapt*)
    'weekwise_nm_adapt_{u}',
    // 🚶 the pace after a walk / cardio: the usual pace per kind ("this is my usual pace") + the numbers of the last 40 workouts (workouts.js wkPace*)
    'weekwise_wk_pace_{u}',
    // 📥 Gmail connection: which Gmail account, from when, how far back it got, how many came in (gmail-import.js) - never the Google key
    'weekwise_gml_{u}',
    // 👥 the 2nd and 3rd Gmail accounts (up to 3), same shape
    'weekwise_gml_{u}_2',
    'weekwise_gml_{u}_3',
    // 🗂️ invoice triage: "always for this supplier" rules – supplier → business / home / mixed (rcp-triage.js rtgRules)
    'weekwise_rcp_rules_{u}',
    // 🍽️ Nourish+: hunger before each meal (1–5) + when Sky last told what it shows (new-me.js nmHb*)
    'weekwise_nm_hunger_{u}',
    // 🔄 Nourish+: the swap of the week was answered this week / swaps declined lately; 🌱 the new food of the week (new-me.js nmSw* / nmNf*)
    'weekwise_nm_swapweek_{u}', 'weekwise_nm_newfood_{u}',
    // 💬 Nourish+: the talk with Sky every two weeks - which talks were done, the patterns, the step, the letter (nm-sky-talk.js);
    // the push on a talk day reads it too (send-due-reminders)
    'weekwise_nm_talk_{u}',
    // 🎨 icon style (Premium, icon-looks.js)
    'weekwise_icon_look_{u}',
    // 🩶 the look of the home dream line: the colors or silver (dream-journal.js djHomeLook)
    'weekwise_dj_home_look_{u}',
    // 🪞 my dream day: parts hidden with "My parts", and the name of my own part before its first line (dream-diary.js)
    'weekwise_dream_day_hide_{u}', 'weekwise_dream_own_title_{u}',
];
// מה צריך להתעדכן על המסך כשערך הגיע ממכשיר אחר (כל השאר נקרא מחדש בציור הבא)
const SYNC_LS_REFRESH = {
    'weekwise_home_recipes': () => { if (typeof renderHomeChips === 'function') renderHomeChips(); },
    'weekwise_user_country_{u}': () => { if (typeof applyUserCountrySetting === 'function') applyUserCountrySetting(); },
    'weekwise_ui_scale': () => { if (typeof applyUiScale === 'function') applyUiScale(getUiScale()); },
    'weekwise_high_contrast': () => { if (typeof applyHighContrast === 'function') applyHighContrast(isHighContrastOn()); },
    'weekwise_color_filter': () => { if (typeof applyColorFilter === 'function') applyColorFilter(getSavedColorFilter()); },
    'weekwise_default_hours_{u}': () => { if (typeof loadCustomDefaultHours === 'function') loadCustomDefaultHours(); },
    'weekwise_day_slots_{u}': () => { if (typeof loadDaySlotsConfig === 'function') loadDaySlotsConfig(); },
    'weekwise_meal_count': () => { if (typeof applyMealRowCounts === 'function') applyMealRowCounts(); },
    'weekwise_snack_count': () => { if (typeof applyMealRowCounts === 'function') applyMealRowCounts(); },
    'weekwise_myday_tab_order2_{u}': () => { if (typeof applyMyDayTabOrder === 'function') applyMyDayTabOrder(); },
    'weekwise_icon_look_{u}': () => { if (typeof loadIconLookSetting === 'function') loadIconLookSetting(); },
    'weekwise_dj_home_look_{u}': () => { if (typeof djHomeRender === 'function') djHomeRender(); },
    'weekwise_gml_{u}': () => { if (typeof gmlPaint === 'function') gmlPaint(); },
    'weekwise_gml_{u}_2': () => { if (typeof gmlPaint === 'function') gmlPaint(); },
    'weekwise_gml_{u}_3': () => { if (typeof gmlPaint === 'function') gmlPaint(); },
    'weekwise_rcp_rules_{u}': () => { if (typeof rtgPaint === 'function') rtgPaint(); },
    'weekwise_dream_day_hide_{u}': () => { if (typeof dreamRender === 'function' && typeof dreamTab !== 'undefined' && dreamTab === 'day' && !document.activeElement?.closest?.('.dmr')) dreamRender(); },
    'weekwise_gv_goal_order_{u}': () => { if (document.getElementById('vision-drawer-overlay')?.classList.contains('open') && typeof renderVisionGoalsList === 'function') renderVisionGoalsList(); },
};
// בכניסה המסך עוד לא צויר (הכול נקרא אחרי הטעינה) - מרעננים רק את מה שכבר הוחל לפני הכניסה
const SYNC_LS_BOOT_REFRESH = ['weekwise_ui_scale', 'weekwise_high_contrast', 'weekwise_color_filter'];
// 🔒 של מי ההגדרות שבמכשיר: רק המשתמש של המכשיר מעביר את מה שכבר היה בו לחשבון שלו. משתמש אחר באותו מכשיר לא יורש
// אותן - מה שאין לו בחשבון חוזר אצלו לברירת המחדל
const SYNC_LS_UID_KEY = 'weekwise_sync_ls_uid';

let syncLsApplying = false;
let syncLsBooting = false;
let syncLsPending = {};
let syncLsTimer = null;
let syncLsMap = null, syncLsMapUid = null;

function syncLsUid() { return typeof currentUserId !== 'undefined' && currentUserId ? currentUserId : null; }
function syncLsLocalKey(id) { return id.replace('{u}', syncLsUid()); }
function syncLsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function syncLsKeyMap() {
    const uid = syncLsUid();
    if (!uid) return null;
    if (!syncLsMap || syncLsMapUid !== uid) { syncLsMap = new Map(SYNC_LS_KEYS.map(id => [id.replace('{u}', uid), id])); syncLsMapUid = uid; }
    return syncLsMap;
}
// הרשומות שבחשבון: { id: [ערך או null (נמחק), זמן השינוי] }
function syncLsObj() {
    const o = typeof calPrefs !== 'undefined' && calPrefs ? calPrefs.ls : null;
    return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
}

// ✍️ כל כתיבה / מחיקה של אחד המפתחות ברשימה - נרשמת, ואחרי רגע נשמרת בחשבון
(function () {
    try {
        const proto = Storage.prototype;
        const set = proto.setItem, rem = proto.removeItem;
        proto.setItem = function (k, v) {
            set.call(this, k, v);
            if (!syncLsApplying && this === window.localStorage) syncLsNote(k, String(v));
        };
        proto.removeItem = function (k) {
            rem.call(this, k);
            if (!syncLsApplying && this === window.localStorage) syncLsNote(k, null);
        };
    } catch { /* בלי אחסון - אין מה לסנכרן */ }
})();
function syncLsNote(k, v) {
    const map = syncLsKeyMap();
    const id = map && map.get(k);
    if (!id) return;
    syncLsPending[id] = [v, Date.now()];
    clearTimeout(syncLsTimer);
    syncLsTimer = setTimeout(syncLsFlush, 1200);
}
function syncLsFlush() {
    clearTimeout(syncLsTimer);
    syncLsTimer = null;
    const ids = Object.keys(syncLsPending);
    if (!ids.length || typeof calSavePrefs !== 'function' || !syncLsUid()) return;
    const ls = { ...syncLsObj() };
    ids.forEach(id => { ls[id] = syncLsPending[id]; });
    syncLsPending = {};
    calSavePrefs({ ls });
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') syncLsFlush(); });
window.addEventListener('pagehide', syncLsFlush);

// 📥 אחרי כל טעינה מהחשבון: מה שהשתנה כאן ועוד לא הגיע לחשבון - נשלח; מה שבחשבון חדש יותר - נכתב למכשיר.
// serverLacked: בחשבון עוד אין בכלל רשומות (מה שנשמר כאן כשלא היה חיבור - נשלח עכשיו)
function syncLsAfterLoad(before, serverLacked) {
    const uid = syncLsUid();
    if (!uid || typeof calPrefs === 'undefined' || !calPrefs || typeof calSavePrefs !== 'function') return;
    const merged = { ...syncLsObj() };
    let push = !!serverLacked;
    const take = (id, e) => {
        if (!Array.isArray(e) || !SYNC_LS_KEYS.includes(id)) return;
        const s = merged[id];
        if (!Array.isArray(s) || (Number(e[1]) || 0) > (Number(s[1]) || 0)) { merged[id] = e; push = true; }
    };
    Object.entries(before || {}).forEach(([id, e]) => take(id, e));
    Object.entries(syncLsPending).forEach(([id, e]) => take(id, e));
    syncLsPending = {};
    // פעם ראשונה במכשיר של המשתמש: מה שכבר היה בו (ואין לו ערך בחשבון) עובר לחשבון. זמן 1 - כל שינוי אמיתי מנצח אותו.
    // מכשיר של משתמש אחר: מה שהיה בו בלי שם של משתמש (נגישות, מצב פוקוס...) ואין לו ערך בחשבון - חוזר לברירת המחדל
    const owner = syncLsGet(SYNC_LS_UID_KEY);
    SYNC_LS_KEYS.forEach(id => {
        if (merged[id] !== undefined) return;
        if (!owner || owner === uid) {
            const v = syncLsGet(syncLsLocalKey(id));
            if (v !== null) { merged[id] = [v, 1]; push = true; }
        } else if (!id.includes('{u}') && syncLsGet(id) !== null) { merged[id] = [null, 1]; push = true; }
    });
    syncLsApplying = true;
    try { localStorage.setItem(SYNC_LS_UID_KEY, uid); } catch {}
    const changed = [];
    try {
        SYNC_LS_KEYS.forEach(id => {
            const e = merged[id];
            if (!Array.isArray(e)) return;
            const k = syncLsLocalKey(id), v = e[0] == null ? null : String(e[0]);
            if (syncLsGet(k) === v) return;
            try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); changed.push(id); } catch {}
        });
    } finally { syncLsApplying = false; }
    if (push) calSavePrefs({ ls: merged });
    changed.forEach(id => {
        if (syncLsBooting && !SYNC_LS_BOOT_REFRESH.includes(id)) return;
        try { if (SYNC_LS_REFRESH[id]) SYNC_LS_REFRESH[id](); } catch {}
    });
}
// עוטפים את שתי הטעינות מהחשבון (בפתיחה, ובכל חזרה לאפליקציה - לכל היותר פעם בדקה). רק כשבאמת נטען משהו מהשרת
['calLoadServerPrefs', 'calRefreshServerPrefs'].forEach(name => {
    const orig = window[name];
    if (typeof orig !== 'function') return;
    window[name] = async function () {
        if (typeof calEnsureOwner === 'function') calEnsureOwner();
        const at = typeof calServerPrefsAt !== 'undefined' ? calServerPrefsAt : 0;
        const ref = typeof calPrefs !== 'undefined' && calPrefs ? calPrefs.ls : undefined;
        const before = { ...syncLsObj() };
        const r = await orig.apply(this, arguments);
        if (typeof calServerPrefsAt !== 'undefined' && calServerPrefsAt !== at) {
            try { syncLsAfterLoad(before, calPrefs.ls === ref && Object.keys(before).length > 0); } catch {}
        }
        return r;
    };
});
// בכניסה (initAppAfterAuth): לפני שמשהו במסך קורא את ההגדרות
async function syncLsInit() {
    syncLsBooting = true;
    try { if (typeof calLoadServerPrefs === 'function') await calLoadServerPrefs(); } catch {} finally { syncLsBooting = false; }
}
