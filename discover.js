// 🎁 discover.js - "מסע הגילויים" (הבחירה שלה 2026-12-02 מתוך 21 רעיונות: 1 + 4 + 8 + 12 + 14 + 17 + 18 + 19 + 20 + 21).
// כל יום-יומיים מוצג עוד דבר שכבר קיים באפליקציה - שום דבר לא ננעל, הכול זמין מהיום הראשון:
//  1  בועת "חדש" שמצביעה על המקום עצמו (במסך הבית - על הדבר, ומה שבתפריט - על ☰), עם "לנסות" / "לא עכשיו"
//  4 + 20  לוח של 21 חלונות שהוא גם האלבום של מה שנפתח (נגיעה בחלון פתוח מביאה לשם)
//  8  אותו מסלול לכולם, ומה שכבר בשימוש מדולג (הבא בתור עולה במקומו)
//  12 שבוע ראשון - כל יום, ואחר כך כל יומיים. סופרים ימים שנכנסו בהם לאפליקציה (app_opens), לא ימים בלוח
//  14 התיק - בלי "חדש": תיק קטן שמתנדנד עם שאלה
//  17 דבר אחד ביום לכל היותר · 18 "לא עכשיו" (חוזר ביום אחר) + מתג בהגדרות · 19 גם לוותיקים (כל אחד מתחיל מהיום שלו)
//  21 לא ביום של סיור, ולא כשפתוחים הזמנת המים, חגיגה או חלון אחר - מחכים ליום הבא
// המצב נשמר בחשבון (calendar_prefs.disc) - אותו מסע בכל המכשירים. נטען אחרי app.js, home.js, water.js ו-progress.js
'use strict';

// 🎁 מתנה סגולה מצוירת במקום האימוג'י (לפי בקשה מפורשת, 2026-12-02: "האייקון של המתנות שיהיה בצבע סגול וחמוד וקופץ שנוגעים בו
// כמו הפח") - אותה זכוכית סגולה כמו הפח (#bin-glass), והמכסה עם הפפיון קופץ בנגיעה (is-pop) ובמעבר עכבר
const GIFT_SVG = '<svg class="ic-gift" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect class="gift-body" x="4.6" y="11.2" width="14.8" height="9.6" rx="2"/><path class="gift-rib" d="M12 11.2v9.6"/><path class="gift-shine" d="M6.8 13.4v4.4"/><g class="gift-lid"><rect x="3.4" y="7.7" width="17.2" height="3.9" rx="1.5"/><path d="M12 7.7v3.9"/><path class="gift-bow" d="M12 7.5c-1.5-2.8-5-3.2-5-1.2 0 1.2 1.7 1.4 5 1.2zM12 7.5c1.5-2.8 5-3.2 5-1.2 0 1.2-1.7 1.4-5 1.2z"/></g></svg>';
// 🎨 פלטה סגולה מצוירת במקום האימוג'י של הערכות (2026-12-05)
// 🃏 הציור של "הקלף של היום" (אותו ציור כמו בשורה שב"בשבילי") - האימוג'י של קלף הוא ג'וקר
const DISC_CARD_SVG = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="4.5" width="11" height="15" rx="2.8" fill="currentColor" fill-opacity=".2"/><path d="M6.2 7.2 4.3 8A2.4 2.4 0 0 0 3 11.1l3.1 7.4a2.4 2.4 0 0 0 1.7 1.4"/><path d="M14.5 14.8c-1.7-1.2-2.6-2.1-2.6-3.2a1.3 1.3 0 0 1 2.6-.5 1.3 1.3 0 0 1 2.6.5c0 1.1-.9 2-2.6 3.2Z"/></svg>';
const DISC_PALETTE_SVG = '<svg class="ic-palette" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H16a5 5 0 0 0 5-5c0-4-4-7.2-9-7.2z"/><circle cx="7.5" cy="11" r="1.3" fill="currentColor"/><circle cx="10" cy="7" r="1.3" fill="currentColor"/><circle cx="14.5" cy="7" r="1.3" fill="currentColor"/><circle cx="17" cy="10.5" r="1.3" fill="currentColor"/></svg>';
function discGiftPop(root) {
    const ic = root && (root.classList && root.classList.contains('ic-gift') ? root : root.querySelector && root.querySelector('.ic-gift'));
    if (!ic) return;
    ic.classList.remove('is-pop');
    void ic.getBoundingClientRect();
    ic.classList.add('is-pop');
}
document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('button, a, [role="button"]'); if (b) discGiftPop(b); }, true);
document.addEventListener('DOMContentLoaded', () => { document.querySelectorAll('.gift-slot').forEach(s => { s.innerHTML = GIFT_SVG; }); });
// 🔄 גרסת המסע: 2 = מתחילים מחדש מהיום (לפי בקשה מפורשת, 2026-12-02: "ותתחיל את מסע הגילויים מעכשיו כאילו רק פתחתי")
const DISC_V = 2;

function discEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function discQ(sel) { const el = document.querySelector(sel); return el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' ? el : null; }
function discMenuBtn() { return discQ('#btn-hamburger-menu') || discQ('#btn-categories-menu'); }
async function discHas(table, filter) {
    try {
        let q = supabaseClient.from(table).select('id').eq('user_id', currentUserId);
        if (filter) q = filter(q);
        const { data, error } = await q.limit(1);
        return !error && !!(data && data.length);
    } catch { return false; }
}
const discNo = async () => false;
// המסלול: 21 תחנות. at = על מה הבועה מצביעה במסך הבית (בלי at - על ☰), go = לאן "לנסות" מביא
const DISC_STEPS = [
    { id: 'notes', icon: '📝', title: 'notes_title', at: () => discQ('#home-note-line'), go: () => { const i = document.getElementById('home-note-input'); if (i) i.focus(); }, used: () => discHas('my_center_tasks', q => q.in('task_type', ['important', 'weekly'])) },
    { id: 'weather', icon: '⛅', title: 'disc_t_weather', kind: 'weather', at: () => discQ('.home-greeting-row.home-greeting-center'), used: async () => typeof isHomeWeatherOn === 'function' && isHomeWeatherOn() },
    { id: 'water', icon: '💧', title: 'water_title', kind: 'water', at: () => discQ('#myday-water-tile'), used: async () => (typeof waterP === 'function' && !!waterP().invite) || discHas('water_logs') },
    { id: 'routine', icon: '⏰', title: 'daily_board_title', go: () => openDailyBoardModal(), used: () => discHas('routine_items') },
    { id: 'focus', icon: '◎', title: 'home_focus_label', at: () => discQ('#myday-bar'), go: () => { if (typeof toggleHomeFocus === 'function') toggleHomeFocus(true); }, used: discNo },
    { id: 'sport', icon: '🏋️', title: 'hamburger_sport_tracking_label', go: () => navigateFromMenu('sport-section'), used: () => discHas('workout_plan') },
    { id: 'goals', icon: '🎯', title: 'vision_board_menu_label', go: () => openGoalsVisionDrawer(), used: () => discHas('vision_goals') },
    { id: 'bag', icon: '🎒', title: 'study_menu_label', kind: 'bag', go: () => openNotebooksSection(), used: () => discHas('project_notebooks') },
    { id: 'recipes', icon: '🍲', title: 'nav_recipes', go: () => navigateFromMenu('nutrition-section', 'recipes'), used: () => discHas('recipes') },
    { id: 'calendar', icon: '📅', title: 'nav_myweek', go: () => navigateFromMenu('schedule-section'), used: () => discHas('calendar_events') },
    { id: 'budget', icon: '💰', title: 'bottom_tab_finance', go: () => navigateFromMenu('finance-section'), used: () => discHas('budget_tracker') },
    { id: 'books', icon: '📚', title: 'books_menu_label', go: () => openBooksSection(), used: () => discHas('books') },
    { id: 'shopping', icon: '🛒', title: 'general_title', go: () => navigateFromMenu('my-center-section', 'shopping'), used: () => discHas('my_center_tasks', q => q.eq('task_type', 'general')) },
    { id: 'receipts', icon: '🧾', title: 'receipts_entry_title', go: () => navigateFromMenu('receipts-section'), used: () => discHas('receipts') },
    { id: 'meals', icon: '🍽️', title: 'nutrition_daily_tracker_title', go: () => navigateFromMenu('nutrition-section', 'meals'), used: () => discHas('calorie_tracker') },
    // 🌿 "בשבילי" - הלשונית השנייה ב"היעדים שלי" (2026-12-07, במקום "הישגים"); "מה מפריע לי" פותח ישר את הבחירה
    { id: 'me', icon: '🌿', title: 'gv_tab_me', go: () => { openGoalsVisionDrawer(); if (typeof gvShowTab === 'function') gvShowTab('me'); }, used: discNo },
    { id: 'change', icon: '🔄', title: 'chg_title', go: () => { openGoalsVisionDrawer(); if (typeof gvShowTab === 'function') gvShowTab('me'); setTimeout(() => { if (typeof openChangeFlow === 'function') openChangeFlow(); }, 450); }, used: discNo },
    { id: 'themes', icon: DISC_PALETTE_SVG, title: 'disc_t_themes', go: () => { openSettingsDrawer(); setTimeout(() => { if (typeof openSettingsSubscreen === 'function') openSettingsSubscreen('appearance'); }, 320); }, used: async () => /sparkle/.test(document.documentElement.getAttribute('data-color-theme') || '') },
    { id: 'notelook', icon: '🗒️', title: 'disc_t_notelook', go: () => navigateFromMenu('my-center-section', 'notes'), used: discNo },
    { id: 'ai', icon: '🌟', title: 'ai_brain_fab_title', at: () => discQ('#btn-ai-brain-fab'), go: () => { if (typeof openAiChat === 'function') openAiChat(); }, used: discNo },
    { id: 'all', icon: GIFT_SVG, title: 'disc_t_all', kind: 'all', used: discNo },
];
// 🧭 "לסיור קצר" לכל גילוי (בקשה מפורשת 2026-12-02: "וכל הסבר אחרי יום או יומיים שיהיה סיור... סיור של כל הדברים הבסיסיים"):
// השלב מהסיור של האפליקציה שמראה איפה זה בתפריט (מחרוזת = id של שלב קיים), ואז פנימה - הדברים הבסיסיים במסך עצמו
// (ctx 'section' ב-appTourEnsureContext: section + sub, או open). בסוף הסיור נשארים במסך, כדי לנסות מיד
function discEl(sel, up) {
    const el = typeof sel === 'string' ? document.querySelector(sel) : sel;
    const x = el && up ? el.closest(up) : el;
    // 🃏 a target inside a card that was folded by a tap on its title opens the card first - otherwise the spotlight lands on
    // an empty strip across the screen (her screenshot 2026-12-20: "עזרה מ-AI באימונים" with "האימונים שלי" folded on a computer)
    const card = x && x.closest('.card:not(.expanded)');
    if (card && card !== x && card.querySelector(':scope > .collapsible-header') && !x.closest('.collapsible-header')) card.classList.add('expanded');
    return x && typeof appTourVisible === 'function' ? appTourVisible(x) : null;
}
// קבוצת ערכות בהגדרות: נפתחת בשלב שלה (והאחרות נסגרות, כדי שהמסך לא יתארך), ומודגשת כולה - או אריח אחד בתוכה
function discFold(name, inner) {
    const all = document.querySelectorAll('#settings-subscreen-appearance [data-theme-fold]');
    const d = [...all].find(x => x.dataset.themeFold === name);
    if (!d) return null;
    all.forEach(x => { x.open = x === d; });
    return discEl((inner && d.querySelector(inner)) || d) || discEl(d);
}
// צבעי הטקסט - נבנים אם עוד לא, והקבוצה הסגורה שלהם נפתחת (וקבוצות הערכות נסגרות, כדי שהמסך לא יתארך).
// בלי צבעים מודגשת הכותרת שלהם
function discTextColors() {
    const w = document.getElementById('global-text-color-swatches');
    if (w && !w.children.length && typeof renderGlobalTextColorSwatches === 'function') renderGlobalTextColorSwatches();
    const fold = document.getElementById('text-color-fold');
    if (fold) {
        document.querySelectorAll('#settings-subscreen-appearance [data-theme-fold]').forEach(x => { x.open = false; });
        fold.open = true;
    }
    return discEl(w) || discEl(fold) || discEl(document.querySelector('#settings-subscreen-appearance [data-i18n="settings_text_color_label"]'));
}
const DISC_TOUR = {
    notes: ['noteline', 'm_notes',
        { id: 'x_notes_add', section: 'my-center-section', sub: 'notes', icon: '➕', target: () => discEl('#my-center-section [data-subview="notes"] .btn-floating-add:not(#btn-notes-look)'), titleKey: 'dt_notes_add_title', text: 'dt_notes_add_text' },
        // 📝 הדגמה אמיתית (בקשתה 2026-12-12): ארבעה פתקים לדוגמה, שלושה נגררים - והרביעי נשאר; אחר כך רואים לאן הגיעו
        { id: 'x_notes_triage', section: 'my-center-section', sub: 'notes', icon: '📅', target: () => ndNotesTarget(), titleKey: 'dt_notes_triage_title', text: 'dt_notes_demo_text', noteDemo: 'notes', raise: 'low' },
        { id: 'x_notes_to_today', ctx: 'myday', soft: true, icon: '🗓️', target: () => ndTodayTarget(), titleKey: 'today_tasks_title', text: 'dt_notes_today_text', textVars: () => ndTextVars(), noteDemo: 'today' },
        { id: 'x_notes_to_cal', section: 'schedule-section', soft: true, icon: '📅', target: () => ndCalTarget(), titleKey: 'nav_myweek', text: 'dt_notes_cal_text', textVars: () => ndTextVars(), noteDemo: 'cal' }],
    notelook: ['m_notes', { id: 'x_notes_look', section: 'my-center-section', sub: 'notes', icon: '🎨', target: () => discEl('#btn-notes-look'), titleKey: 'notes_look_title', text: 'dt_notes_look_text' }],
    // ⛅ a longer weather tour (her ask 2026-12-25: "הסיור של המזג אוויר ממש קצר להראות עוד על המתג ועוד"): with / without in the sky,
    // the switch in ☰ (night = off, sunrise = on), the same switch in the settings and the choices under it - the place and the
    // degrees (show, side, °C / °F) - shown even when the weather is off (wxRows: only on the screen, back after the step), and
    // the degrees on the home screen when they are there
    weather: ['wx', 'm_weather',
        { id: 'x_wx_settings', ctx: 'settings_sub', sub: 'personalization', icon: '⛅', target: () => discEl('#home-weather-toggle', '.settings-toggle-row'), titleKey: 'settings_weather_label', text: 'dt_wx_settings_text', wxRows: true },
        { id: 'x_wx_place', ctx: 'settings_sub', sub: 'personalization', icon: '📍', target: () => discEl('#home-wx-place-row'), titleKey: 'weather_place_label', text: 'dt_wx_place_text', wxRows: true },
        { id: 'x_wx_temp', ctx: 'settings_sub', sub: 'personalization', icon: '🌡️', target: () => discEl('#home-wx-temp-row'), titleKey: 'weather_unit_label', text: 'dt_wx_temp_text', wxRows: true },
        { id: 'x_wx_chip', ctx: 'home', soft: true, when: () => typeof isHomeWeatherOn === 'function' && isHomeWeatherOn() && homeWxTempOn(), icon: '🌡️', target: () => discQ('#home-chips .home-chip-wx'), titleKey: 'weather_unit_label', text: 'dt_wx_chip_text' }],
    water: ['m_water',
        { id: 'x_water_lake', section: 'nutrition-section', sub: 'water', icon: '💧', target: () => discEl('#water-lake'), titleKey: 'dt_water_lake_title', text: 'dt_water_lake_text' },
        { id: 'x_water_cups', section: 'nutrition-section', sub: 'water', icon: '🥛', target: () => discEl('#water-cups'), titleKey: 'dt_water_cups_title', text: 'dt_water_cups_text' },
        { id: 'x_water_quiz', section: 'nutrition-section', sub: 'water', icon: '💧', target: () => discEl('#water-quiz'), titleKey: 'water_quiz_title', text: 'dt_water_quiz_text' }],
    sport: ['m_sport',
        { id: 'x_sport_plan', section: 'sport-section', icon: '📋', target: () => discEl('#workout-plan-card'), titleKey: 'workout_plan_title', text: 'dt_sport_plan_text' },
        // 🏋️ סיור האימונים המלא (בקשתה 2026-12-20: "לעשות סיור של האימונים כולל אימוני כח ומה שיש לי עכשיו זה ממש יפה"):
        // האימון של היום (התחלה / הכוכב / ✓), עזרת ה-AI, שלוש הנקודות, ומסך אימון הכוח עצמו על אימון לדוגמה (wlTourDemo)
        { id: 'x_sport_today', deep: true, soft: true, section: 'sport-section', icon: '⏱️', target: () => discEl('#workout-plan-card .wk-today:not(.is-none):not(.is-rest)'), titleKey: 'dt_sport_today_title', text: 'dt_sport_today_text' },
        { id: 'x_sport_ai', deep: true, soft: true, section: 'sport-section', icon: '🌟', target: () => discEl('#workout-plan-card .mvai-row'), titleKey: 'dt_sport_ai_title', text: 'dt_sport_ai_text' },
        { id: 'x_sport_more', deep: true, soft: true, section: 'sport-section', icon: '⚙️', target: () => discEl('#btn-workout-more'), titleKey: 'dt_sport_more_title', text: 'dt_sport_more_text' },
        // the card is closed by default (her ask 2026-12-13) - the tour opens it so its buttons are seen
        { id: 'x_sport_log', section: 'sport-section', icon: '🏋️', target: () => { const c = document.getElementById('workout-log-card'); if (c) c.classList.add('expanded'); return discEl(c); }, titleKey: 'wl_card_title', text: 'dt_sport_log_text' },
        { id: 'x_sport_wl_sets', section: 'sport-section', wlDemo: true, icon: '🏋️', target: () => (typeof wlTourDemo === 'function' ? wlTourDemo('sets') : null), titleKey: 'dt_sport_wl_title', text: 'dt_sport_wl_sets_text' },
        // 🎬 סרטון לכל תרגיל (בקשתה 2026-12-25: "תוסיף את זה לסיור") - הריבוע בראש התרגיל באימון לדוגמה
        { id: 'x_sport_wl_vid', section: 'sport-section', wlDemo: true, icon: '🎬', when: () => typeof wlvOn === 'function' && wlvOn(), target: () => (typeof wlTourDemo === 'function' ? wlTourDemo('vid') : null), titleKey: 'wlv_label', text: 'dt_sport_wl_vid_text' },
        { id: 'x_sport_wl_head', deep: true, section: 'sport-section', wlDemo: true, icon: '⏱️', target: () => (typeof wlTourDemo === 'function' ? wlTourDemo('head') : null), titleKey: 'dt_sport_wl_title', text: 'dt_sport_wl_head_text' },
        { id: 'x_sport_add', deep: true, section: 'sport-section', icon: '🏃', target: () => discEl(document.getElementById('sport-type-picker')?.closest('.card')?.querySelector('.card-title-row')), titleKey: 'sport_add_title', text: 'dt_sport_add_text' }],
    recipes: ['m_recipes',
        { id: 'x_rec_add', section: 'nutrition-section', sub: 'recipes', icon: '➕', target: () => discEl(document.querySelector('#nutrition-section .recipes-top-btn.is-add')?.parentElement), titleKey: 'dt_rec_add_title', text: 'dt_rec_add_text' },
        { id: 'x_rec_search', section: 'nutrition-section', sub: 'recipes', icon: '🔎', target: () => discEl('#recipes-search-input'), titleKey: 'dt_rec_search_title', text: 'dt_rec_search_text' },
        // 🌟 מתכון גם מהעוזר האישי (בקשתה 2026-12-17: "הסיור על המתכון שלי תראה שהוא גם בעוזר האישי בתוך הסיור"):
        // העוזר נפתח בתוך הסיור, והכלי "הוספת מתכון" מודגש. אחרון - כדי שלא יקפצו הלוך ושוב בין המתכונים לעוזר
        { id: 'x_rec_ai', ctx: 'ai', tab: 'photo', icon: '🌟', target: '#ai-chat .ai-chat-tool[data-tool="photo"]', titleKey: 'dt_rec_ai_title', text: 'dt_rec_ai_text' }],
    // 🌍 deep = שלב של "העולם" של התכונה (בקשתה 2026-12-12: "וכל פיצר זה עולם ומלואו... היומן תרחיב עליו יותר חשוב - והקניות"):
    // מופיע בסיור של התכונה ובסיור המלא (APP_TOUR_WORLDS ב-app.js), ולא בסיור הקצר של הגילוי היומי. soft = מדלגים כשאין
    // את הדבר במסך (רשימה ריקה); modal = חלון שהשלב פותח (modalOpen) ונסגר כשעוברים לשלב אחר
    // 📅 בקשתה 2026-12-19 ("יותר הסברים על התאריך וגם תראה שאפשר להכנס גם דרך התאריך במסך הבית - חשוב מאוד"): אחרי התפריט -
    // התאריך בראש מסך הבית, ואז היומן נפתח בדיוק כמו בנגיעה בתאריך (openQuickDatePeek): היום מסומן ומה שיש בו מתחתיו
    calendar: ['m_myweek',
        // 2026-12-26: התאריך עבר לראש "השגרה שלי" (בחירתה "איפה התאריך - 1") - הדלת ליומן משם
        { id: 'x_cal_date', ctx: 'routine', icon: '👆', target: () => discEl('#daily-board-date'), titleKey: 'dt_cal_date_title', text: 'dt_cal_date_text' },
        { id: 'x_cal_today', section: 'schedule-section', open: () => { if (typeof openQuickDatePeek === 'function') openQuickDatePeek(); }, icon: '📅', target: () => discEl('#monthly-calendar-day-detail') || discEl('#schedule-section .monthly-calendar-cell.selected') || discEl('#cal-alt-view'), titleKey: 'dt_cal_today_title', text: 'dt_cal_today_text' },
        { id: 'x_cal_views', section: 'schedule-section', icon: '🗓️', target: () => discEl('#cal-view-chips'), titleKey: 'calv_views_aria', text: 'dt_cal_views_text' },
        { id: 'x_cal_grid', deep: true, section: 'schedule-section', icon: '👆', target: () => discEl('#monthly-calendar-grid') || discEl('#cal-alt-view'), titleKey: 'dt_cal_grid_title', text: 'dt_cal_grid_text' },
        { id: 'x_cal_add', section: 'schedule-section', icon: '➕', target: () => discEl('#schedule-section .monthly-calendar-card .btn-floating-add'), titleKey: 'dt_cal_add_title', text: 'dt_cal_add_text' },
        { id: 'x_cal_form', deep: true, section: 'schedule-section', modal: 'modal-add-calendar-event', modalOpen: () => { if (typeof resetCalendarEventModal === 'function') resetCalendarEventModal(); openModal('modal-add-calendar-event'); if (typeof calxPhotoSync === 'function') calxPhotoSync(); }, icon: '📝', target: () => discEl('#calx-photo-btn') || discEl('#modal-add-calendar-event .modal-sheet'), titleKey: 'dt_cal_form_title', text: 'dt_cal_form_text' },
        { id: 'x_cal_free', deep: true, section: 'schedule-section', icon: '⏰', target: () => discEl('#schedule-section .cal-tool[onclick^="calOpenFreeTime"]'), titleKey: 'calv_free', text: 'dt_cal_free_text' },
        { id: 'x_cal_search', deep: true, section: 'schedule-section', icon: '🔎', target: () => discEl('#cal-tool-search'), titleKey: 'calv_search', text: 'dt_cal_search_text' },
        { id: 'x_cal_share', deep: true, section: 'schedule-section', icon: '📤', target: () => discEl('#schedule-section .cal-tool[onclick^="scShareCalendar"]'), titleKey: 'share_picker_title', text: 'dt_cal_share_text' },
        { id: 'x_cal_settings', deep: true, section: 'schedule-section', icon: '⚙️', target: () => discEl('#schedule-section .cal-tool[onclick^="calOpenSettings"]'), titleKey: 'calv_settings', text: 'dt_cal_settings_text' },
        { id: 'x_cal_cals', deep: true, section: 'schedule-section', modal: 'modal-cal-settings', modalOpen: () => calOpenSettings(), icon: '🎨', target: () => discEl('#calx-cals-open-btn') || discEl('#cal-settings-body'), titleKey: 'calx_cals_title', text: 'dt_cal_cals_text' },
        { id: 'x_cal_more', deep: true, section: 'schedule-section', modal: 'modal-cal-settings', modalOpen: () => calOpenSettings(), icon: '🎂', target: () => discEl('#cal-settings-body .calxt-set') || discEl('#cal-settings-body'), titleKey: 'dt_cal_more_title', text: 'dt_cal_more_text' },
        { id: 'x_cal_week', deep: true, section: 'schedule-section', icon: '🗓️', target: () => discEl('#weekly-table-card .card-title-row'), titleKey: 'weekly_table_title', text: 'dt_cal_week_text' },
        { id: 'x_cal_all', deep: true, section: 'schedule-section', icon: '📋', target: () => discEl('#schedule-section .calendar-glance-card .card-title-row'), titleKey: 'calendar_glance_title', text: 'dt_cal_all_text' },
        { id: 'x_cal_meetings', deep: true, section: 'schedule-section', icon: '🤝', target: () => discEl('#schedule-section .meetings-card .card-title-row'), titleKey: 'meetings_card_title', text: 'dt_cal_meetings_text' }],
    budget: ['m_budget',
        { id: 'x_fin_add', section: 'finance-section', icon: '💸', target: () => discEl('#finance-amount-input', '.card'), titleKey: 'finance_add_title', text: 'dt_fin_add_text' },
        { id: 'x_fin_month', section: 'finance-section', icon: '📊', target: () => discEl('#finance-summary-month-label', '.card'), titleKey: 'finance_summary_title', text: 'dt_fin_month_text' },
        // 💰 יום המשכורת / ירידת החיובים - בוחרים כאן, בתוך הסיור (בקשתה 2026-12-12: "ושיבחרו בסיור חשוב"; app.js finCycleTourMount)
        { id: 'x_fin_cycle', section: 'finance-section', icon: '🗓️', target: () => discEl('#finance-summary-month-label', '.card'), titleKey: 'settings_finance_cycle_label', text: 'dt_fin_cycle_text', finCyclePick: true },
        { id: 'x_fin_cats', deep: true, section: 'finance-section', icon: '🗂️', target: () => discEl(document.getElementById('finance-cat-list')?.closest('.card')?.querySelector('.card-title-row')), titleKey: 'finance_cat_budget_title', text: 'dt_fin_cats_text' },
        { id: 'x_fin_inst', deep: true, section: 'finance-section', target: () => discEl(document.getElementById('recurring-installments-content')?.closest('.card')?.querySelector('.card-title-row')), titleKey: 'finance_installments_title', text: 'dt_fin_inst_text' },
        // 📥 הדבר החכם בתקציב (גם בסיור הקצר, 2026-12-25): את התשלומים לא מקלידים - מצלמים או מייבאים את הרשימה מהבנק
        { id: 'x_fin_import', deep: true, section: 'finance-section', icon: '📥', target: () => { const b = document.getElementById('recurring-installments-content'); const c = b && b.closest('.card'); if (c) c.classList.add('expanded'); return discEl(b && b.querySelector('.preset-manager-grid')); }, titleKey: 'dt_fin_import_title', text: 'dt_fin_import_text' },
        { id: 'x_fin_standing', deep: true, section: 'finance-section', target: () => discEl(document.getElementById('recurring-standing-content')?.closest('.card')?.querySelector('.card-title-row')), titleKey: 'finance_standing_orders_title', text: 'dt_fin_standing_text' },
        // 🏦 הכרטיסים שלי - 4 הספרות האחרונות ומה שנשאר במסגרת (בקשתה 2026-12-17; fin-cards.js)
        { id: 'x_fin_cards', deep: true, section: 'finance-section', when: () => typeof FC_ON !== 'undefined' && FC_ON, target: () => discEl(document.getElementById('finance-cards-content')?.closest('.card')?.querySelector('.card-title-row')), titleKey: 'fin_cards_title', text: 'dt_fin_cards_text' },
        { id: 'x_fin_history', deep: true, section: 'finance-section', icon: '📜', target: () => discEl(document.getElementById('finance-history-list')?.closest('.card')?.querySelector('.card-title-row')), titleKey: 'finance_history_title', text: 'dt_fin_history_text' },
        // 💰 המתג "התקציב שלי בעוזר" בתחתית הדף - כבוי כברירת מחדל, רק למי שרוצה (בקשתה 2026-12-05)
        { id: 'x_fin_ai', section: 'finance-section', target: () => discEl('#finance-ai-budget-row'), titleKey: 'ai_chat_tool_money', text: 'dt_fin_ai_text' }],
    books: ['m_books',
        { id: 'x_books_add', section: 'books-section', open: () => openBooksSection(), icon: '📚', target: () => discEl('#books-section .books-add-btn'), titleKey: 'dt_books_add_title', text: 'dt_books_add_text' },
        { id: 'x_books_tabs', section: 'books-section', open: () => openBooksSection(), icon: '📖', target: () => discEl('#books-tabs'), titleKey: 'dt_books_tabs_title', text: 'dt_books_tabs_text' },
        // 📚 הסיור המלא של פינת הקריאה (בקשתה 2026-12-19): ספר בקריאה, הבית, "סיימתי", המדף, המספרים והיעד - עם הדגמה
        // כשאין ספר אמיתי בלשונית (bkDemoTarget)
        { id: 'x_books_reading', bookDemo: true, section: 'books-section', open: () => openBooksSection(), icon: '📖', target: () => bkDemoTarget('reading', '.book-card'), titleKey: 'books_tab_reading', text: 'dt_books_reading_text' },
        { id: 'x_books_home', deep: true, bookDemo: true, section: 'books-section', open: () => openBooksSection(), icon: '🏠', target: () => bkDemoTarget('reading', '.book-home-pin'), titleKey: 'books_home_pin', text: 'dt_books_home_text' },
        { id: 'x_books_finish', deep: true, bookDemo: true, section: 'books-section', open: () => openBooksSection(), icon: '⭐', target: () => bkDemoTarget('reading', '.book-finish-btn'), titleKey: 'books_finish_btn', text: 'dt_books_finish_text' },
        { id: 'x_books_shelf', deep: true, bookDemo: true, section: 'books-section', open: () => openBooksSection(), icon: '📚', target: () => bkDemoTarget('read', '.book-shelf-wrap'), titleKey: 'books_tab_read', text: 'dt_books_shelf_text' },
        { id: 'x_books_stats', deep: true, soft: true, section: 'books-section', open: () => openBooksSection(), icon: '🔥', target: () => discEl('#books-stats'), titleKey: 'dt_books_stats_title', text: 'dt_books_stats_text' },
        { id: 'x_books_goal', deep: true, soft: true, section: 'books-section', open: () => openBooksSection(), icon: '🎯', target: () => discEl('#books-goal-chip'), titleKey: 'books_goal_link_btn', text: 'dt_books_goal_text' },
        { id: 'x_books_quotes', deep: true, soft: true, section: 'books-section', open: () => openBooksSection(), icon: '💬', target: () => discEl('#books-section .books-quotes-chip'), titleKey: 'books_quotes_chip', text: 'dt_books_quotes_text' },
        { id: 'x_books_bag', section: 'books-section', open: () => openBooksSection(), icon: '🎒', target: () => discEl('#books-section .brec-bag-btn'), titleKey: 'brec_title', text: 'dt_books_bag_text' }],
    shopping: ['m_shopping',
        { id: 'x_shop_add', deep: true, section: 'my-center-section', sub: 'shopping', icon: '➕', target: () => discEl('#my-center-section [data-subview="shopping"] .btn-floating-add'), titleKey: 'dt_shop_add_title', text: 'dt_shop_add_text' },
        // 📤 sending to a friend is in the SHORT tour too (her ask 2026-12-25: show what people would not find alone - sharing, and
        // the new 'anything not to send?' step); adding an item is clear by itself, so it stays for the full tour only
        { id: 'x_shop_share', soft: true, reveal: ['#shop-btn-share'], section: 'my-center-section', sub: 'shopping', icon: '📤', target: () => discEl('#shop-btn-share'), titleKey: 'shop_share_btn', text: 'dt_shop_share_text' },
        { id: 'x_shop_list', deep: true, soft: true, section: 'my-center-section', sub: 'shopping', icon: '🛒', target: () => discEl(document.querySelector('#general-list > li') ? '#general-list' : null), titleKey: 'dt_shop_list_title', text: 'dt_shop_list_text' },
        { id: 'x_shop_basics', deep: true, soft: true, section: 'my-center-section', sub: 'shopping', icon: '🧺', target: () => discEl('#shop-basics'), titleKey: 'shop_basics_title', text: 'dt_shop_basics_text' },
        { id: 'x_shop_order', section: 'my-center-section', sub: 'shopping', icon: '🚚', target: () => discEl('#shop-btn-order'), titleKey: 'shop_order_btn', text: 'dt_shop_order_text' },
        { id: 'x_shop_holiday', deep: true, soft: true, section: 'my-center-section', sub: 'shopping', icon: '🎉', target: () => discEl('#shop-btn-holiday'), titleKey: 'shop_hol_btn', text: 'dt_shop_holiday_text' },
        { id: 'x_shop_again', deep: true, soft: true, section: 'my-center-section', sub: 'shopping', icon: '↺', target: () => discEl('#shop-again-toggle'), titleKey: 'shop_again_title', text: 'dt_shop_again_text' }],
    // 💻 משימות לעבודה, 🔗 קישורים, 📋 הרשימות שלי, ⭐ ארוחות קבועות, 🔥 מדדי קלוריות, 🗓️ "היום שלי" - רק בעולמות של הסיור (אין להם גילוי)
    work: ['m_work',
        { id: 'x_work_quick', section: 'my-center-section', sub: 'work', icon: '✍️', target: () => discEl('#wk2-quick', '.wk2-quick'), titleKey: 'dt_work_quick_title', text: 'dt_work_quick_text' },
        { id: 'x_work_new', section: 'my-center-section', sub: 'work', icon: '➕', target: () => discEl('#my-center-section [data-subview="work"] .wk2-new-btn'), titleKey: 'work_new_btn', text: 'dt_work_new_text' },
        { id: 'x_work_week', section: 'my-center-section', sub: 'work', target: () => discEl('#my-center-section [data-subview="work"] .wk2-row'), titleKey: 'work_week_btn', text: 'dt_work_week_text' },
        { id: 'x_work_top', section: 'my-center-section', sub: 'work', target: () => discEl('#work-list'), titleKey: 'work_sec_top', text: 'dt_work_top_text' },
        { id: 'x_work_link', soft: true, section: 'my-center-section', sub: 'work', icon: '⏰', target: () => discEl('#my-center-section [data-subview="work"] .wk2-foot'), titleKey: 'work_link_label', text: 'dt_work_link_text' }],
    links: ['m_links',
        { id: 'x_links_add', section: 'my-center-section', sub: 'links', icon: '➕', target: () => discEl('#my-center-section [data-subview="links"] .wk2-new-btn'), titleKey: 'links_add', text: 'dt_links_add_text' },
        { id: 'x_links_list', section: 'my-center-section', sub: 'links', icon: '🔎', target: () => discEl('#my-center-section [data-subview="links"] .card-body'), titleKey: 'dt_links_list_title', text: 'dt_links_list_text' }],
    // 💗 אהבתי, שמרתי (keep.js, 2026-12-14)
    keep: ['m_keep',
        { id: 'x_keep_add', section: 'my-center-section', sub: 'keep', icon: '📷', target: () => discEl('#my-center-section .keep-cam-wrap:not([hidden]) .keep-cam') || discEl('#my-center-section .keep-first'), titleKey: 'keep_add', text: 'dt_keep_add_text' }],
    mylists: [
        { id: 'x_myl_settings', ctx: 'settings_sub', sub: 'personalization', icon: '📋', target: () => discEl('#settings-subscreen-personalization .myl-settings-btn'), titleKey: 'mylists_title', text: 'dt_myl_settings_text' }],
    presets: ['m_presets',
        { id: 'x_presets_search', section: 'nutrition-section', sub: 'presets', open: () => openSavedMealsPage(), icon: '🔎', target: () => discEl('#nutrition-section .saved-meals-search'), titleKey: 'dt_presets_search_title', text: 'dt_presets_search_text' },
        { id: 'x_presets_tabs', soft: true, section: 'nutrition-section', sub: 'presets', open: () => openSavedMealsPage(), icon: '🕐', target: () => discEl('#saved-meals-tabs'), titleKey: 'dt_presets_tabs_title', text: 'dt_presets_tabs_text' },
        { id: 'x_presets_add', section: 'nutrition-section', sub: 'presets', open: () => openSavedMealsPage(), icon: '➕', target: () => discEl('#nutrition-section .saved-meals-add-btn'), titleKey: 'preset_modal_title', text: 'dt_presets_add_text' }],
    calories: ['m_calories',
        { id: 'x_kcal_stats', section: 'nutrition-section', sub: 'calories', icon: '📊', target: () => discEl('#nutrition-section [data-subview="calories"] .stats-grid'), titleKey: 'dt_kcal_stats_title', text: 'dt_kcal_stats_text' },
        { id: 'x_kcal_goal', section: 'nutrition-section', sub: 'calories', icon: '🎯', target: () => discEl(document.getElementById('calorie-daily-goal-input')?.parentElement), titleKey: 'calorie_daily_goal_label', text: 'dt_kcal_goal_text', kcalPick: true, raise: true },
        { id: 'x_kcal_month', section: 'nutrition-section', sub: 'calories', icon: '📅', target: () => discEl(document.getElementById('calorie-monthly-calendar-grid')?.closest('.card')?.querySelector('.card-title-row')), titleKey: 'calorie_monthly_view_title', text: 'dt_kcal_month_text' },
        { id: 'x_kcal_weight', section: 'nutrition-section', sub: 'calories', icon: '⚖️', target: () => discEl('#nutrition-section [data-subview="calories"] .calories-weight-link'), titleKey: 'weight_title', text: 'dt_kcal_weight_text' }],
    myday: [
        { id: 'x_myday_tabs', ctx: 'myday', soft: true, icon: '🗂️', target: () => discEl('#myday-filters'), titleKey: 'dt_myday_tabs_title', text: 'dt_myday_tabs_text' },
        { id: 'x_myday_add', ctx: 'myday', icon: '➕', target: () => discEl('#today-peek-content-panel .myday-head-btn.is-add'), titleKey: 'myday_add_today_lbl', text: 'dt_myday_add_text' },
        { id: 'x_myday_edit', ctx: 'myday', icon: '✏️', target: () => discEl('#today-peek-content-panel .myday-head-btn:not(.is-add)'), titleKey: 'myday_edit_routine', text: 'dt_myday_edit_text' }],
    receipts: ['m_receipts',
        { id: 'x_receipts', section: 'receipts-section', top: true, open: () => { navigateFromMenu('receipts-section'); closeSubView('receipts-section'); }, icon: '🧾', target: () => discEl('#receipts-section .sub-tile-grid'), titleKey: 'dt_receipts_title', text: 'dt_receipts_text' },
        // ✉️ חשבוניות מהמייל (בקשתה 2026-12-08: "גם תסביר בסיור סופר חשוב"): מ-2026-12-19 (הבחירה שלה A) הקופסה במסך הראשי,
        // מעל שלושת העיגולים - ולא בתוך הרשימה של "מסמכי העסק"
        // 🙈 2026-12-25: כשהכתובת האישית מוסתרת (RCP_MAIL_ADDR_ON ב-receipts.js) השלב מדבר על "חיבור ל-Gmail", ומופיע רק כשיש קופסה
        { id: 'x_receipts_mail', section: 'receipts-section', top: true, when: () => typeof rcpMailBoxOn !== 'function' || rcpMailBoxOn(), open: () => { navigateFromMenu('receipts-section'); closeSubView('receipts-section'); }, icon: '✉️', target: () => discEl('#receipts-section .rcp-inbox'), titleKey: 'rcp_mail_title', get text() { return typeof RCP_MAIL_ADDR_ON !== 'undefined' && !RCP_MAIL_ADDR_ON ? 'dt_receipts_gml_text' : 'dt_receipts_mail_text'; } },
        // 📥 Gmail והמיון (בקשתה 2026-12-25: "לחיצה על חיבור (בלי ההסבר) ומשם להראות את זה... וגם את תהליך המיון"):
        // הדגמה בלבד (gmlTourDemo ב-gmail-import.js) - שום דבר לא מתחבר ולא נשמר
        { id: 'x_gml_connect', section: 'receipts-section', top: true, gmlDemo: true, when: () => typeof gmlAvailable === 'function' && gmlAvailable(), open: () => { navigateFromMenu('receipts-section'); closeSubView('receipts-section'); }, modal: 'modal-rcp-mail', modalOpen: () => { if (typeof gmlTourDemo === 'function') gmlTourDemo('connect'); rcpOpenMail(); }, icon: '🔗', target: () => { if (typeof gmlTourDemo === 'function') gmlTourDemo('connect'); return discEl('#gml-card .gml-main'); }, titleKey: 'gml_connect', text: 'dt_gml_connect_text' },
        { id: 'x_gml_run', section: 'receipts-section', top: true, gmlDemo: true, when: () => typeof gmlAvailable === 'function' && gmlAvailable(), open: () => { navigateFromMenu('receipts-section'); closeSubView('receipts-section'); }, modal: 'modal-rcp-mail', modalOpen: () => { if (typeof gmlTourDemo === 'function') gmlTourDemo('run'); rcpOpenMail(); }, icon: '📥', target: () => { if (typeof gmlTourDemo === 'function') gmlTourDemo('run'); return discEl('#gml-card'); }, titleKey: 'gml_title', text: 'dt_gml_run_text' },
        { id: 'x_rtg_work', section: 'receipts-section', top: true, gmlDemo: true, when: () => typeof gmlAvailable === 'function' && gmlAvailable(), open: () => { navigateFromMenu('receipts-section'); closeSubView('receipts-section'); }, icon: '⏳', target: () => { if (typeof gmlTourDemo === 'function') gmlTourDemo('work'); return discEl('#rcp-mail-box'); }, titleKey: 'rcp_mail_title', text: 'dt_rtg_work_text' },
        { id: 'x_rtg_open', section: 'receipts-section', top: true, gmlDemo: true, when: () => typeof gmlAvailable === 'function' && gmlAvailable(), open: () => { navigateFromMenu('receipts-section'); closeSubView('receipts-section'); }, icon: '🗂️', target: () => { if (typeof gmlTourDemo === 'function') gmlTourDemo('done'); return discEl('#rcp-mail-box .rtg-open-btn') || discEl('#rcp-mail-box'); }, titleKey: 'rtg_open', text: 'dt_rtg_open_text' }],
    meals: ['m_meals',
        { id: 'x_meals_row', section: 'nutrition-section', sub: 'meals', icon: '🍽️', target: () => discEl(document.querySelector('#nutrition-section [data-subview="meals"] .food-input')?.parentElement), titleKey: 'dt_meals_row_title', text: 'dt_meals_row_text' },
        // 🎯 כמה קלוריות ביום + הקלוריות ב'היום שלי' - נשאלים בתוך השלב (kcalTourMount ב-app.js), השורה שמתחת לארוחות מתעדכנת מיד
        { id: 'x_meals_goal', section: 'nutrition-section', sub: 'meals', icon: '🎯', target: () => discEl('#daily-calorie-mini-indicator'), titleKey: 'dt_meals_goal_title', text: 'dt_meals_goal_text', kcalPick: true, raise: true },
        { id: 'x_meals_copy', section: 'nutrition-section', sub: 'meals', icon: '📋', target: () => discEl('#mc-btns') || discEl('#btn-copy-yesterday'), titleKey: 'dt_meals_copy_title', text: 'dt_meals_copy_text' },
        // 🔁 "חוזר כל יום" (2026-12-08): הטופס הופך לתפריט הקבוע - נכנס לבלוק האוכל בשגרה ומופיע כל יום בלשונית "תזונה" (food-day.js)
        { id: 'x_meals_repeat', section: 'nutrition-section', sub: 'meals', icon: '🔁', target: () => discEl('#nutrition-section .fd-repeat-row'), titleKey: 'fd_repeat_daily', text: 'dt_meals_repeat_text' }],
    // 🌿 "בשבילי": היעדים בתפריט, הלשונית, ואז כל שורה - מה מפריע לי, תפריט הפינוקים ויומן החלומות. משפט אחד בכל שלב
    me: ['m_vision', 'g_me',
        { id: 'x_me_card', ctx: 'goals', gvTab: 'me', icon: DISC_CARD_SVG, target: () => discEl('#gv-pane-me [data-vc-open]'), titleKey: 'vc_title', text: 'dt_me_card_text' },
        'g_change',
        { id: 'x_me_treat', ctx: 'goals', gvTab: 'me', icon: '☕', target: () => discEl('#gv-pane-me [data-me-toggle="treat"]'), titleKey: 'treat_title', text: 'dt_me_treat_text' },
        { id: 'x_me_dream', ctx: 'goals', gvTab: 'me', icon: '📔', target: () => discEl('#gv-pane-me [data-me-go="dream"]'), titleKey: 'dream_title', text: 'dt_me_dream_text' }],
    change: ['g_change'],
    // 🎨 הסיור של הערכות - ארוך יותר (בקשתה 2026-12-05: "הסיור של הערכות המיוחדות היה קצר, ולהחליף את האימוג'י"): מצב בהיר / כהה,
    // הערכות הרגילות, הנוצצות, העולמות המיוחדים, הקסומות של Nourish+ וצבע הטקסט. הקבוצה נפתחת בשלב שלה (discFold), והאייקון - פלטה מצוירת
    themes: ['s_appearance',
        { id: 'x_theme_light', ctx: 'settings_sub', sub: 'appearance', icon: DISC_PALETTE_SVG, target: () => discEl('#light-mode-toggle', '.settings-toggle-row'), titleKey: 'settings_light_mode_label', text: 'dt_theme_light_text' },
        { id: 'x_theme_basic', ctx: 'settings_sub', sub: 'appearance', icon: DISC_PALETTE_SVG, target: () => discFold('basic'), titleKey: 'theme_fold_basic', text: 'dt_theme_basic_text' },
        { id: 'x_themes', ctx: 'settings_sub', sub: 'appearance', icon: DISC_PALETTE_SVG, target: () => discFold('special', '.theme-swatch[data-theme*="sparkle"]'), titleKey: 'disc_t_themes', text: 'dt_themes_text' },
        { id: 'x_theme_worlds', ctx: 'settings_sub', sub: 'appearance', icon: DISC_PALETTE_SVG, target: () => discFold('special', '.theme-swatch[data-theme="space_rocket"]'), titleKey: 'theme_special_section_label', text: 'dt_theme_worlds_text' },
        { id: 'x_theme_magic', ctx: 'settings_sub', sub: 'appearance', icon: DISC_PALETTE_SVG, target: () => discFold('magic'), titleKey: 'theme_magic_section_label', text: 'dt_theme_magic_text' },
        { id: 'x_theme_text', ctx: 'settings_sub', sub: 'appearance', icon: DISC_PALETTE_SVG, target: () => discTextColors(), titleKey: 'settings_text_color_label', text: 'dt_theme_text_text' }],
    // 📖 יומן החלומות שלי (2026-12-20): איפה הוא בתפריט, ואז על יומן לדוגמה (djTourDemo) - היומן עצמו, ו"החלום התגשם" עם המדף.
    // גם הסיור הקצר אחרי שהזכוכית נפתחת ב-NOT10 Nourish+ (djShowGlassUnlock)
    dreamj: ['m_dreamj',
        { id: 'x_dreamj_book', ctx: 'home', djDemo: true, icon: '📖', target: () => (typeof djTourDemo === 'function' ? djTourDemo('book') : null), titleKey: 'dj_menu', text: 'dt_dreamj_book_text' },
        { id: 'x_dreamj_true', ctx: 'home', djDemo: true, icon: '🌟', target: () => (typeof djTourDemo === 'function' ? djTourDemo('true') : null), titleKey: 'dj_came_true', text: 'dt_dreamj_true_text' }],
};
function discTourSteps(step) {
    if (typeof APP_TOUR_STEPS === 'undefined') return null;
    const pick = f => { const list = APP_TOUR_STEPS.filter(f); return list.length ? list : null; };
    if (step.id === 'routine') return pick(s => s.ch === 'routine');
    // ◎ קודם איך נכנסים (הפס של "היום שלי" והכפתור עצמו), ואז מה יש בפנים ואיך יוצאים (בקשתה 2026-12-14)
    if (step.id === 'focus') return pick(s => s.id === 'focus' || s.id === 'f_enter' || s.ctx === 'focus');
    if (step.id === 'goals') return pick(s => s.ch === 'goals');
    if (step.id === 'bag') return pick(s => s.ctx === 'notebooks');
    if (step.id === 'ai') return pick(s => s.ch === 'ai');
    const plan = DISC_TOUR[step.id];
    if (!plan) return null;
    // 🌍 שלבי העומק (deep) - רק בסיור של התכונה ובסיור המלא; הגילוי היומי נשאר קצר ובסיסי
    const list = plan.filter(x => typeof x === 'string' || !x.deep).map(x => (typeof x === 'string' ? APP_TOUR_STEPS.find(s => s.id === x) : { ctx: 'section', ...x }))
        .filter(Boolean).map(s => ({ ...s, ch: 'disc', chKey: step.title }));
    return list.length ? list : null;
}

// ---------- 📝 הדגמת הפתקים בסיור ----------
// בקשתה 2026-12-12: "4 פתקים (רנדומלים)... גוררים לכל אחד, הפתק האחרון מין הסתם נשאר... לאן זה הולך ביומן והיום... ותאריך
// אחר לתאריך אחר... ממש תראה את הכל רק בסיור". ארבעה פתקים לדוגמה על המסך האמיתי של הפתקים (רק בתצוגה - לא נשמרים בשום
// מקום): שלושה "נגררים" לאזורים והרביעי נשאר; אחר כך הפתק של היום בתוך "היום שלי", ומחר והתאריך האחר מסומנים ביומן.
// כל מה שנוסף לתצוגה יורד כשעוברים לשלב אחר או סוגרים (ndClear מ-app.js)
let ndSet = null;
let ndTimers = [];
function ndLater(ms, fn) { ndTimers.push(setTimeout(() => { if (typeof appTourActive === 'undefined' || appTourActive) fn(); }, ms)); }
function ndStopTimers() { ndTimers.forEach(clearTimeout); ndTimers = []; }
// ארבעה פתקים אקראיים מתוך הדוגמאות של השפה, מחר, ותאריך אחר בעוד 3–8 ימים (באותו חודש כשאפשר - כדי שיופיע בלוח של החודש)
function ndGetSet() {
    if (ndSet) return ndSet;
    const pool = String(t('apptour_note_samples') || '').split('|').map(s => s.trim()).filter(Boolean);
    const notes = [];
    while (pool.length && notes.length < 4) notes.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    const today = getLocalDateString();
    const tomorrow = addDaysToDateStr(today, 1);
    const monthEnd = getLocalDateString(new Date(Number(today.slice(0, 4)), Number(today.slice(5, 7)), 0));
    let span = 6;
    for (let k = 8; k >= 3; k--) { if (addDaysToDateStr(today, k) <= monthEnd) { span = k - 2; break; } }
    const other = addDaysToDateStr(today, 3 + Math.floor(Math.random() * span));
    ndSet = { notes, today, tomorrow, other };
    return ndSet;
}
function ndDay(ds) {
    const [y, m, d] = ds.split('-').map(Number);
    try { return new Date(y, m - 1, d).toLocaleDateString(typeof currentLang !== 'undefined' ? currentLang : undefined, { day: 'numeric', month: 'numeric' }); } catch { return `${d}.${m}`; }
}
function ndTextVars() {
    const s = ndGetSet();
    return { a: s.notes[0] || '', b: s.notes[1] || '', c: s.notes[2] || '', date: ndDay(s.other) };
}
// 1) מסך הפתקים: הפתקים לדוגמה בראש הרשימה, והפתקים האמיתיים מוסתרים לרגע
function ndEnsureNotes(list) {
    if (list.querySelector('.nd-note')) return;
    const s = ndGetSet();
    const frag = document.createDocumentFragment();
    s.notes.forEach((txt, i) => {
        const li = document.createElement('li');
        li.className = 'note-paper nd-note';
        li.dataset.nd = String(i);
        li.innerHTML = `<span class="note-drag-handle" aria-hidden="true">⠿</span><span class="btn-complete-item" aria-hidden="true"></span><span class="center-list-item-text">${discEsc(txt)}</span>`;
        frag.appendChild(li);
    });
    list.classList.add('nd-on');
    list.prepend(frag);
}
function ndNotesTarget() {
    const list = document.getElementById('weekly-list');
    const body = list && list.closest('.card-body');
    if (!body || !discEl(body)) return null;
    ndEnsureNotes(list);
    return discEl(body);
}
function ndPlayNotes(round) {
    ndStopTimers();
    ndClearNotes();
    const list = document.getElementById('weekly-list');
    const body = list && list.closest('.card-body');
    const zonesRow = body && body.querySelector('.note-triage-zones');
    if (!zonesRow) return;
    ndEnsureNotes(list);
    const s = ndGetSet();
    const zones = ['today', 'tomorrow', 'otherdate'].map(k => document.getElementById(`note-triage-${k}-weekly`));
    // לאן כל אחד הלך - מתחת לאזור שלו: "היום שלי", והתאריכים ביומן
    const dest = document.createElement('div');
    dest.className = 'nd-dest';
    dest.setAttribute('aria-hidden', 'true');
    dest.innerHTML = [`🗓️ ${t('today_tasks_title')}`, `📅 ${ndDay(s.tomorrow)}`, `📅 ${ndDay(s.other)}`].map(l => `<span class="nd-chip">${discEsc(l)}</span>`).join('');
    zonesRow.after(dest);
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let at = 650;
    [0, 1, 2].forEach(i => { ndLater(at, () => ndCarry(list, i, zones[i], dest.children[i], reduce)); at += reduce ? 900 : 1900; });
    ndLater(at, () => {
        const last = list.querySelector('.nd-note[data-nd="3"]');
        if (last) last.classList.add('nd-stay');
        if (typeof appTourPosition === 'function') appTourPosition();
    });
    // חוזר מעצמו עוד פעמיים (בלי כפתור - הכרטיס נשאר קטן ולא מסתיר את האזורים)
    if (!reduce && (round || 1) < 3) ndLater(at + 3200, () => ndPlayNotes((round || 1) + 1));
}
function ndCarry(list, i, zone, chip, reduce) {
    const li = list.querySelector(`.nd-note[data-nd="${i}"]`);
    if (!li || !zone) return;
    const land = () => {
        zone.classList.remove('nd-hot');
        zone.classList.add('nd-got');
        if (chip) chip.classList.add('is-on');
        li.style.maxHeight = `${li.offsetHeight}px`;
        void li.offsetHeight;
        li.classList.add('nd-gone');
        ndLater(700, () => zone.classList.remove('nd-got'));
    };
    if (reduce) { land(); return; }
    const a = li.getBoundingClientRect();
    const z = zone.getBoundingClientRect();
    const finger = document.createElement('span');
    finger.className = 'nd-finger';
    finger.setAttribute('aria-hidden', 'true');
    li.appendChild(finger);
    li.classList.add('nd-carry');
    const dx = (z.left + z.width / 2) - (a.left + a.width / 2);
    const dy = (z.top + z.height / 2) - (a.top + a.height / 2);
    ndLater(220, () => { li.style.transform = `translate(${dx}px, ${dy}px) scale(.42) rotate(-4deg)`; });
    ndLater(800, () => zone.classList.add('nd-hot'));
    ndLater(1160, land);
}
// 2) "היום שלי": הפתק של היום בראש הרשימה (עם וי, כמו משימה אמיתית)
function ndTodayTarget() {
    const box = document.getElementById('today-tasks-list');
    if (!box || !discEl(box) || typeof myDayRow !== 'function') return null;
    let row = box.querySelector('.nd-today-row');
    if (!row) {
        row = myDayRow({ done: false, time: '', text: ndGetSet().notes[0] || '', onchange: () => {} });
        row.classList.add('nd-today-row');
        const wrap = document.createElement('div');
        wrap.className = 'myday-untimed nd-today-box';
        wrap.appendChild(row);
        const banner = box.querySelector('.daily-focus-banner');
        if (banner) banner.after(wrap); else box.prepend(wrap);
        box.classList.add('nd-today-on');
    }
    return discEl(row);
}
// 3) היומן: מחר והתאריך האחר מסומנים בלוח של החודש (רק בתצוגת חודש; אחרת השלב מדלג).
// כרטיס החודש מקופל כברירת מחדל - פותחים אותו רק להדגמה, ו-ndClearCal מקפל אותו בחזרה
function ndCalTarget() {
    const grid = document.getElementById('monthly-calendar-grid');
    const card = grid && grid.closest('.card');
    if (card && !card.classList.contains('expanded') && document.getElementById('cal-month-view') && !document.getElementById('cal-month-view').classList.contains('hidden')) {
        card.classList.add('expanded', 'nd-opened');
    }
    if (!grid || !discEl(grid) || (card && !card.classList.contains('expanded'))) return null;
    const s = ndGetSet();
    let any = false;
    [s.tomorrow, s.other].forEach(ds => {
        const cell = grid.querySelector(`.monthly-calendar-cell[data-date="${ds}"]`);
        if (!cell) return;
        any = true;
        if (!cell.querySelector('.nd-cal-tag')) {
            cell.classList.add('nd-cal');
            cell.insertAdjacentHTML('beforeend', '<span class="nd-cal-tag" aria-hidden="true"></span>');
        }
    });
    return any ? discEl(grid) : null;
}
function ndClearNotes() {
    document.querySelectorAll('.nd-note, .nd-dest').forEach(el => el.remove());
    const list = document.getElementById('weekly-list');
    if (list) list.classList.remove('nd-on');
    document.querySelectorAll('.note-triage-zone.nd-hot, .note-triage-zone.nd-got').forEach(z => z.classList.remove('nd-hot', 'nd-got'));
}
function ndClearToday() {
    document.querySelectorAll('.nd-today-box').forEach(el => el.remove());
    const box = document.getElementById('today-tasks-list');
    if (box) box.classList.remove('nd-today-on');
}
function ndClearCal() {
    document.querySelectorAll('.nd-cal-tag').forEach(el => el.remove());
    document.querySelectorAll('.monthly-calendar-cell.nd-cal').forEach(el => el.classList.remove('nd-cal'));
    document.querySelectorAll('.card.nd-opened').forEach(el => el.classList.remove('expanded', 'nd-opened'));
}
// נקרא מכל שלב בסיור (appTourRender): משאירים רק את החלק של השלב הזה. all = הסיור נסגר - גם הפתקים שנבחרו מתחלפים בפעם הבאה
function ndStep(step) {
    ndStopTimers();
    const k = step && step.noteDemo;
    if (!(step && step.bookDemo)) bkClear();
    // 🏋️ מסך אימון הכוח לדוגמה - רק בשלבים שלו
    if (!(step && step.wlDemo) && typeof wlTourDemoClear === 'function') wlTourDemoClear();
    // 📖 יומן החלומות לדוגמה - רק בשלבים שלו
    if (!(step && step.djDemo) && typeof djTourDemoClear === 'function') djTourDemoClear();
    // 📥 החיבור ל-Gmail והמיון לדוגמה - רק בשלבים שלהם
    if (!(step && step.gmlDemo) && typeof gmlTourDemoClear === 'function') gmlTourDemoClear();
    // 🎒 התיק לדוגמה - רק בשלבים של התיק (bag.js)
    if (!(step && step.bagDemo) && typeof bagTourDemoClear === 'function') bagTourDemoClear();
    if (k !== 'notes') ndClearNotes();
    if (k !== 'today') ndClearToday();
    if (k !== 'cal') ndClearCal();
    if (k === 'notes') ndPlayNotes();
}
function ndClear(all) {
    ndStep(null);
    if (all) ndSet = null;
}

// ---------- 📚 הדגמת פינת הקריאה בסיור ----------
// בקשתה 2026-12-19: "תעשה סיור בפינת קריאה גם ותסביר על הכל וגם על הציטוטים והתיק המוכן עם ההמלצות". כשאין ספר אמיתי
// בלשונית של השלב - ספר לדוגמה בקריאה, או מדף לדוגמה ב"קראתי" (רק בתצוגה, לא נשמרים בשום מקום, ואי אפשר לגעת בהם).
// ספרים אמיתיים בלשונית = מראים אותם. הלשונית שהייתה פתוחה חוזרת כשעוברים לשלב בלי הדגמה או סוגרים (bkClear מ-ndStep)
let bkPrevTab = null;
function bkDemoTitles() { return String(t('dt_books_demo_titles') || '').split('|').map(s => s.trim()).filter(Boolean); }
function bkDemoMark(el, tab) {
    el.classList.add('bk-demo');
    el.dataset.tab = tab;
    el.inert = true;
    el.setAttribute('aria-hidden', 'true');
    return el;
}
function bkDemoReading() {
    const titles = bkDemoTitles();
    const book = { id: 'bk-demo-0', title: titles[0] || '…', author: '', status: 'reading', total_pages: 240, current_page: 96, deadline: addDaysToDateStr(getLocalDateString(), 12) };
    return bkDemoMark(buildReadingBookCard(book), 'reading');
}
function bkDemoShelf() {
    const year = String(new Date().getFullYear());
    const pages = [180, 320, 240, 410, 150, 270], stars = [5, 4, 5, 3, 4, 5];
    const books = bkDemoTitles().slice(1, 7).map((title, i) => ({ id: 'bk-demo-s' + i, title, status: 'read', total_pages: pages[i], rating: stars[i], finished_at: `${year}-0${i + 1}-10` }));
    const wrap = buildBookShelf(books);
    const line = wrap.querySelector('.books-year-line span');
    if (line) line.textContent = t('books_year_line').replace('{year}', year).replace('{books}', bookFmt(books.length)).replace('{pages}', bookFmt(books.reduce((s, b) => s + b.total_pages, 0)));
    return bkDemoMark(wrap, 'read');
}
// הלשונית של השלב פתוחה, ובה ספרים אמיתיים או ההדגמה; מחזיר את מה שהשלב מצביע עליו
function bkDemoTarget(tab, sel) {
    if (typeof booksActiveTab === 'undefined' || typeof renderBooks !== 'function') return null;
    const list = document.getElementById('books-list');
    if (!list) return null;
    if (bkPrevTab === null) bkPrevTab = booksActiveTab;
    if (booksActiveTab !== tab) { booksActiveTab = tab; renderBooks(); }
    const real = (typeof booksCache !== 'undefined' ? booksCache : []).some(b => b.status === tab);
    const demo = list.querySelector('.bk-demo');
    if (!real && (!demo || demo.dataset.tab !== tab)) {
        list.innerHTML = '';
        list.appendChild(tab === 'read' ? bkDemoShelf() : bkDemoReading());
    }
    return discEl(list.querySelector(sel));
}
function bkClear() {
    if (bkPrevTab === null) return;
    const tab = bkPrevTab;
    bkPrevTab = null;
    document.querySelectorAll('.bk-demo').forEach(el => el.remove());
    if (typeof renderBooks === 'function') { booksActiveTab = tab; renderBooks(); }
}

// ---------- המצב ----------
function discState() { const d = typeof calPrefs !== 'undefined' && calPrefs && calPrefs.disc; return d && typeof d === 'object' && d.v === DISC_V ? d : {}; }
function discSave(patch) { if (typeof calSavePrefs === 'function') calSavePrefs({ disc: { ...discState(), ...patch, v: DISC_V } }); }
function discMark(id, val) { discSave({ shown: { ...(discState().shown || {}), [id]: val } }); }
// 🔄 שני מכשירים (calPushPrefs ב-calendar-views.js, בקשתה 2026-12-20): מה שכבר הוצג באחד - לא מוצג שוב בשני.
// לכל תחנה נשאר המצב ה"חזק" יותר (נוסה/נראה > דולג > חוזר מחר), "היום האחרון" - המאוחר מבין השניים.
// אחרי איפוס של המפתחת (fresh) - מה שנשמר לפני האיפוס במכשיר אחר לא חוזר
function discRank(v) { return !v ? 0 : String(v).startsWith('later:') ? 1 : v === 'had' ? 2 : v === 'tried' ? 4 : 3; }
function discMergeState(a, b) {
    const ok = x => x && typeof x === 'object' && x.v === DISC_V;
    if (!ok(a)) return b;
    if (!ok(b)) return a;
    // rid = מתי אופס (מספר); מה ששייך לאיפוס ישן יותר לא חוזר
    if ((Number(a.rid) || 0) !== (Number(b.rid) || 0)) return (Number(a.rid) || 0) > (Number(b.rid) || 0) ? a : b;
    if (!!a.fresh !== !!b.fresh) return a.fresh ? a : b;
    const shown = { ...(a.shown || {}) };
    Object.entries(b.shown || {}).forEach(([id, v]) => {
        const s = shown[id], ra = discRank(s), rb = discRank(v);
        if (rb > ra || (rb === 1 && ra === 1 && String(v) > String(s))) shown[id] = v;
    });
    const newer = String(b.last || '') >= String(a.last || '') ? b : a;
    return { ...a, ...b, shown, last: newer.last || '', lastId: newer.lastId || '', start: Number(a.start) || Number(b.start) || 0 };
}
// כמה תחנות כבר אפשר לראות ביום n של המסע: שבוע ראשון - כל יום, אחר כך כל יומיים
function discAllowed(n) { return n <= 7 ? n : 7 + Math.floor((n - 7) / 2); }
// "נראה" = הוצג (נוסה / לא עכשיו שכבר עבר / נסגר). 'had' = כבר היה בשימוש (או כבר נראה כולו בסיור) ודולג,
// 'later:<תאריך>' = חוזר מחר
function discWasShown(v) { return !!v && v !== 'had' && !String(v).startsWith('later:'); }
// 🧭 הסדר לפי התשובות לשאלות של הסיור הראשון (calPrefs.tourAns, בחירתה 2026-12-05: "2-3 שאלות שמעצבות את הסיור והגילויים"):
// התחנות של מה שנבחר - ראשונות (באותו סדר ביניהן), ואחריהן כל השאר. "הכול" תמיד אחרונה
const DISC_INTEREST = { day: ['routine', 'calendar', 'focus'], goals: ['goals', 'me', 'change', 'books'], food: ['recipes', 'meals', 'water'], sport: ['sport'], money: ['budget', 'receipts'], lists: ['notes', 'shopping', 'notelook', 'bag'] };
function discOrder() {
    const a = typeof calPrefs !== 'undefined' && calPrefs ? calPrefs.tourAns : null;
    const first = new Set();
    if (a && Array.isArray(a.int)) a.int.forEach(k => (DISC_INTEREST[k] || []).forEach(id => first.add(id)));
    if (a && (a.style === 'ai' || a.style === 'both')) first.add('ai');
    if (!first.size) return DISC_STEPS;
    return DISC_STEPS.filter(s => first.has(s.id)).concat(DISC_STEPS.filter(s => !first.has(s.id)));
}
// 🧭 גילוי שכל השלבים של הסיור הקצר שלו כבר נראו בסיור (הקצר / המלא / נושא - appTourSeenSet ב-app.js) כבר מוכר,
// ומדולג כמו מה שבשימוש. מזג האוויר והמים - לא (יש להם פעולה משלהם בפעם הראשונה)
function discKnownByTour(s) {
    if (s.kind === 'weather' || s.kind === 'water' || s.kind === 'all' || typeof appTourSeenSet !== 'function') return false;
    const steps = (discTourSteps(s) || []).filter(x => !x.when || x.when());
    if (!steps.length) return false;
    const seen = appTourSeenSet();
    return steps.every(x => seen.has(x.id));
}
async function discOpenDays() {
    try {
        const { count, error } = await supabaseClient.from('app_opens').select('day', { count: 'exact', head: true }).eq('user_id', currentUserId);
        return error ? null : (Number(count) || 0);
    } catch { return null; }
}
function discBusy() {
    if (typeof appTourActive !== 'undefined' && appTourActive) return true;
    if (document.querySelector('.app-tour-layer, .disc-gift-ov, .water-inv, .glass-ach-overlay, .apple-modal.open, .nm-story-overlay, .hamburger-drawer-overlay.open, .goals-view.open, .disc-pop, .disc-board-ov, .nm1-stage, .tab-content.active-tab')) return true;
    const today = getLocalDateString();
    try { if (localStorage.getItem(`weekwise_tour_day_${currentUserId || 'x'}`) === today) return true; } catch {}
    // הזמנת המים של היום השלישי כבר הופיעה היום
    try { if (typeof waterP === 'function' && String(waterP().invite || '').endsWith(today)) return true; } catch {}
    return false;
}

// ---------- הבדיקה היומית (מ"היום שלי" / מסך הבית, כמה שניות אחרי הפתיחה) ----------
let discChecking = false;
let discCheckedDay = '';
async function discMaybeShow() {
    if (discChecking || !supabaseClient || !currentUserId) return;
    const today = getLocalDateString();
    if (discCheckedDay === today) return;
    discChecking = true;
    try {
        // מה שכבר הופיע היום במכשיר אחר (טלפון / מחשב) - מהחשבון, לא מהמטמון של המכשיר
        if (typeof calRefreshServerPrefs === 'function') await calRefreshServerPrefs(true);
        else if (typeof calLoadServerPrefs === 'function') await calLoadServerPrefs();
        const st = discState();
        // בלי מתג (בקשתה 2026-12-02: "שלא תהיה להם בחירה להוריד את המתג הזה") - המסע תמיד פועל, גם למי שכיבה קודם
        if (st.last === today) { discCheckedDay = today; return; }
        const opens = await discOpenDays();
        if (opens === null) return;
        let start = Number(st.start) || 0;
        if (!start) { start = Math.max(1, opens); discSave({ start }); }
        const n = Math.max(1, opens - start + 1);
        const shown = { ...(st.shown || {}) };
        if (DISC_STEPS.filter(s => discWasShown(shown[s.id])).length >= discAllowed(n)) { discCheckedDay = today; return; }
        let step = null;
        for (const s of discOrder()) {
            const v = shown[s.id];
            if (discWasShown(v) || v === 'had') continue;
            // 🔒 מה שנסגר ב-✕ לפני 2026-12-20 ("חוזר מחר" הישן), והגילוי האחרון שהוצג ולא נרשם - כבר נראו, לא חוזרים
            if (String(v || '').startsWith('later:') || (st.lastId === s.id && st.last && !v)) { shown[s.id] = 'seen'; continue; }
            if (discKnownByTour(s)) { shown[s.id] = 'had'; continue; }
            // fresh = כמו בחשבון ריק (איפוס הסיורים של המפתחת, ר' devToursFreshStart ב-app.js): לא מדלגים על מה שכבר בשימוש
            if (s.id !== 'all' && !st.fresh && await s.used()) { shown[s.id] = 'had'; continue; }
            step = s;
            break;
        }
        if (JSON.stringify(shown) !== JSON.stringify(st.shown || {})) discSave({ shown });
        if (!step) { discCheckedDay = today; return; }
        // 21: רק כשהמסך רגוע - ואם לא, ננסה בפתיחה הבאה
        await new Promise(r => setTimeout(r, 1500));
        if (discBusy() || (typeof discCalm === 'function' && !discCalm())) return;
        discCheckedDay = today;
        discShow(step);
    } finally { discChecking = false; }
}

// ---------- הבועה (1) ----------
let discPopCleanup = null;
function discClosePop() { if (discPopCleanup) { const f = discPopCleanup; discPopCleanup = null; f(); } }
// opts.replay - חזרה לגילוי מהאלבום (לפי בקשה מפורשת, 2026-12-02: "כל פעם שלוחצים על משהו שכבר נפתח זה יכול להראות שוב את
// הסיור שלו"): אותה בועה בלי לשנות את מצב המסע, ומה שיש לו שלבים בסיור - "לסיור קצר" מריץ אותם
// 🎁 רגע הפתיחה (בקשתה 2026-12-05, במקום ההנפשה הקטנה ליד המקום: "שהמתנה תקפוץ והמשתמש יגע בה ואז זה ירשום מה זה -
// שממש תקפוץ באמצע המסך"): מתנה סגולה גדולה קופצת באמצע המסך ומחכה לנגיעה (בכל מקום במסך, או Enter / רווח / Esc).
// בנגיעה המכסה עף, נצנצים זהב מתפזרים, והמתנה עפה אל המקום שהגילוי מצביע עליו - ושם עולה הבועה עם מה שזה.
// בלי תנועה (prefers-reduced-motion) - אותה מתנה במרכז, בלי קפיצות ועפיפה
function discGiftCenter(target) {
    return new Promise(res => {
        let still = false;
        try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch {}
        document.querySelectorAll('.disc-gift-ov').forEach(x => x.remove());
        const ov = document.createElement('div');
        ov.className = 'disc-gift-ov';
        const sparks = [[-70, -60], [74, -66], [-88, 12], [86, 20], [0, -96], [-38, 74], [44, 78], [-14, -54], [24, -40], [60, 50]]
            .map(([x, y], i) => `<i class="disc-fx-sp" style="--dx:${x}px;--dy:${y}px;animation-delay:${(0.18 + i * 0.03).toFixed(2)}s"></i>`).join('');
        ov.innerHTML = `<button type="button" class="disc-gift-big" aria-label="${discEsc(t('disc_gift_tap'))}">${GIFT_SVG}</button><span class="disc-gift-sparks" aria-hidden="true">${sparks}</span>`;
        const btn = ov.querySelector('.disc-gift-big');
        let done = false;
        const open = () => {
            if (done) return;
            done = true;
            document.removeEventListener('keydown', onKey, true);
            if (still) { ov.remove(); res(); return; }
            ov.classList.add('is-open');
            setTimeout(() => {
                const g = btn.getBoundingClientRect();
                const r = target && target.isConnected ? target.getBoundingClientRect() : null;
                if (r && r.width) {
                    btn.style.setProperty('--fly-x', `${Math.round(r.left + r.width / 2 - (g.left + g.width / 2))}px`);
                    btn.style.setProperty('--fly-y', `${Math.round(r.top + r.height / 2 - (g.top + g.height / 2))}px`);
                }
                ov.classList.add('is-fly');
                setTimeout(() => { ov.remove(); res(); }, 480);
            }, 620);
        };
        const onKey = e => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); open(); } };
        ov.addEventListener('click', open);
        document.addEventListener('keydown', onKey, true);
        document.body.appendChild(ov);
        try { btn.focus({ preventScroll: true }); } catch {}
    });
}
async function discShow(step, opts = {}) {
    discClosePop();
    const today = getLocalDateString();
    const replay = !!opts.replay;
    // 🛠 preview - "הגדרות מנהל" (בקשתה 2026-12-07: "לראות איך כל יום נראה ומתי ואיך"): בדיוק כמו ביום עצמו (המתנה, "חדש",
    // "לסיור קצר" עם כל השלבים), אבל שום דבר לא נשמר - לא במסע ולא במה שכבר נראה בסיור
    const preview = !!opts.preview;
    const quiet = replay || preview;
    // 🧭 "לסיור קצר" גם בפעם הראשונה (חוץ ממזג האוויר והמים, שיש להם פעולה משלהם בפעם הראשונה)
    let tour = replay || (step.kind !== 'weather' && step.kind !== 'water') ? discTourSteps(step) : null;
    // 🧭 בפעם הראשונה - רק מה שעוד לא נראה בסיור (בחזרה מהאלבום ובתצוגה של המנהלת - הכול)
    if (tour && !quiet && typeof appTourSeenSet === 'function') {
        const seen = appTourSeenSet();
        const fresh = tour.filter(x => !seen.has(x.id));
        if (fresh.length) tour = fresh;
    }
    // בחזרה מהאלבום ובתצוגה - שום דבר לא נשמר במסע
    const mark = (id, val) => { if (!quiet) discMark(id, val); };
    // 🔒 נרשם כ"נראה" ברגע שהוא מופיע (בקשתה 2026-12-20: "מעקב ארוחות יומי" קפץ פעם אחת בטלפון ופעמיים בדפדפן): עד עכשיו
    // הסימון נשמר רק ב-✕ או ב"להראות לי", אז בועה שנשארה פתוחה כשהאפליקציה נסגרה (או נטענה מחדש) חזרה למחרת - ו-✕ עצמו
    // החזיר אותה עוד פעם אחת. עכשיו כל גילוי מופיע פעם אחת בלבד, בכל המכשירים, ונשאר באלבום של "מסע הגילויים"
    const seenNow = () => {
        if (quiet) return;
        const sh = discState().shown || {};
        discSave({ last: today, lastId: step.id, shown: { ...sh, [step.id]: sh[step.id] === 'tried' ? 'tried' : 'seen' } });
    };
    // 💧 המים - ההזמנה הקיימת של היום השלישי (כמה לשתות ואיפה מוסיפים)
    if (step.kind === 'water' && !replay) {
        const tile = step.at();
        if (tile && typeof waterInviteOpen === 'function') { seenNow(); await discGiftCenter(tile); waterInviteOpen(tile); return; }
    }
    const target = (step.at && step.at()) || discMenuBtn();
    if (!target) return;
    seenNow();
    if (!replay) await discGiftCenter(target);
    const pop = document.createElement('div');
    pop.className = 'disc-pop' + (replay ? '' : ' is-from-gift');
    pop.setAttribute('role', 'dialog');
    const title = t(step.title);
    pop.setAttribute('aria-label', title);
    const bag = step.kind === 'bag';
    // 🎁 אפשרות 1 שבחרה (2026-12-12): כפתור ראשי אחד ("להראות לי" = הסיור הקצר, שנגמר בדיוק במקום) ו-✕ בפינה.
    // בלי "חדש", בלי "לנסות", בלי "לא עכשיו" ובלי הקישור ל"מסע הגילויים" (הוא נשאר בהגדרות)
    const goLabel = tour ? t('disc_show') : step.kind === 'weather' ? t('disc_keep') : bag ? t('disc_peek') : step.kind === 'all' ? t('disc_album') : t('disc_try');
    pop.innerHTML = `<button type="button" class="disc-x" data-disc-later aria-label="${discEsc(t('close_btn'))}">✕</button>
        <p class="disc-title">${GIFT_SVG}<span>${discEsc(bag ? t('disc_bag_q') : title)}</span></p>
        <p class="disc-text">${discEsc(t('disc_x_' + step.id))}</p>
        <button type="button" class="disc-go" data-disc-go>${discEsc(goLabel)}</button>
        <i class="disc-arrow" aria-hidden="true"></i>`;
    // ⛅ מזג אוויר: השמיים מראים דוגמה כל עוד הבועה פתוחה
    const wxPreview = step.kind === 'weather' && typeof applyHomeWeather === 'function';
    if (wxPreview) applyHomeWeather({ sky: 'partly', day: true, preview: true });
    const place = () => {
        if (!target.isConnected) { cleanup(); return; }
        const r = target.getBoundingClientRect();
        const w = Math.min(300, innerWidth - 32);
        pop.style.width = w + 'px';
        const h = pop.offsetHeight;
        const cx = r.left + r.width / 2;
        const left = Math.min(Math.max(16, cx - w / 2), innerWidth - 16 - w);
        const above = r.top > h + 24 && !(r.top < innerHeight / 3);
        pop.style.left = left + 'px';
        pop.style.top = Math.max(8, above ? r.top - h - 14 : r.bottom + 14) + 'px';
        pop.classList.toggle('is-below', !above);
        pop.style.setProperty('--arrow-x', Math.min(Math.max(14, cx - left - 8), w - 30) + 'px');
    };
    // ✕ (או נגיעה מחוץ לבועה) - נסגר ונשאר באלבום של "מסע הגילויים", ולא חוזר (כבר נרשם כ"נראה" כשהופיע)
    const closeLater = () => cleanup();
    const outside = e => { if (!pop.contains(e.target)) closeLater(); };
    const cleanup = (keepWx) => {
        pop.remove();
        target.classList.remove('disc-ring');
        removeEventListener('resize', place);
        document.removeEventListener('scroll', place, true);
        document.removeEventListener('click', outside, true);
        if (wxPreview && !keepWx && typeof refreshHomeWeather === 'function') refreshHomeWeather(false);
        discPopCleanup = null;
    };
    discPopCleanup = cleanup;
    pop.addEventListener('click', async e => {
        if (e.target.closest('[data-disc-later]')) { closeLater(); return; }
        if (!e.target.closest('[data-disc-go]')) return;
        mark(step.id, 'tried');
        if (tour) {
            cleanup();
            const keep = step.id === 'routine';
            if (keep && typeof openDailyBoardModal === 'function') await openDailyBoardModal();
            if (typeof openAppTour === 'function') openAppTour(true, null, { steps: tour, keepScreen: keep, stay: true, noSeen: preview });
            return;
        }
        if (step.kind === 'water' && replay) { cleanup(); navigateFromMenu('nutrition-section', 'water'); return; }
        if (step.kind === 'weather') {
            cleanup(true);
            const tg = document.getElementById('home-weather-toggle');
            if (tg) tg.checked = true;
            if (typeof toggleHomeWeather === 'function') await toggleHomeWeather();
            return;
        }
        cleanup();
        if (step.kind === 'all') { discOpenBoard(); return; }
        try { if (step.go) step.go(); } catch {}
    });
    document.body.appendChild(pop);
    target.classList.add('disc-ring');
    place();
    addEventListener('resize', place);
    document.addEventListener('scroll', place, true);
    setTimeout(() => document.addEventListener('click', outside, true), 0);
}

// ---------- הלוח / האלבום (4 + 20) ----------
function discOpenBoard() {
    document.querySelectorAll('.disc-board-ov').forEach(x => x.remove());
    const ov = document.createElement('div');
    ov.className = 'disc-board-ov';
    const render = () => {
        const st = discState();
        const shown = st.shown || {};
        const today = getLocalDateString();
        ov.innerHTML = `<div class="disc-board" role="dialog" aria-modal="true" aria-label="${discEsc(t('disc_board_title'))}">
            <h3>${GIFT_SVG} ${discEsc(t('disc_board_title'))}</h3>
            <p class="disc-board-sub">${discEsc(t('disc_board_sub'))}</p>
            <div class="disc-grid">${discOrder().map((s, i) => {
                const v = shown[s.id];
                const open = discWasShown(v) || v === 'had';
                const isToday = open && st.last === today && st.lastId === s.id;
                return open
                    ? `<button type="button" class="disc-win is-open${isToday ? ' is-today' : ''}" data-disc-win="${s.id}"><span class="disc-win-ic" aria-hidden="true">${s.icon}</span><span class="disc-win-t">${discEsc(t(s.title))}</span></button>`
                    : `<span class="disc-win" aria-label="${discEsc(t('disc_soon'))}"><b><bdi>${i + 1}</bdi></b></span>`;
            }).join('')}</div>
            <button type="button" class="btn-clear-specific disc-board-close" data-disc-close>${discEsc(t('close_btn'))}</button>
        </div>`;
    };
    render();
    ov.addEventListener('click', e => {
        if (e.target === ov || e.target.closest('[data-disc-close]')) { ov.remove(); return; }
        const w = e.target.closest('[data-disc-win]');
        if (w) {
            // חלון שכבר נפתח - הבועה שלו מופיעה שוב במקום עצמו (ו"לסיור קצר" כשיש לו שלבים בסיור)
            const s = DISC_STEPS.find(x => x.id === w.dataset.discWin);
            if (!s || s.kind === 'all') return;
            ov.remove();
            const settings = document.getElementById('modal-settings-drawer');
            if (settings && settings.classList.contains('open')) { if (typeof backToSettingsMain === 'function') backToSettingsMain(); closeModal('modal-settings-drawer'); }
            if (typeof goHome === 'function') goHome();
            setTimeout(() => discShow(s, { replay: true }), 380);
        }
    });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
}

// ---------- 🛠 "הגדרות מנהל": כל יום במסע - מתי, על מה הוא מצביע, ואיך הוא נראה ----------
// (בקשתה 2026-12-07: "מתג של סיור בכל יום... רק לי למשתמש שלי לראות איך כל יום נראה ומתי ואיך"). רק לחשבון שלה, בעברית /
// אנגלית כמו מסך השימור. היום של כל תחנה לפי מה שכבר ידוע עכשיו: מה שדולג (כבר בשימוש) לא תופס יום, והבאות עולות במקומו.
// "לראות" = בדיוק כמו ביום עצמו (המתנה, "חדש", "לסיור קצר" עם כל השלבים), בלי לשמור כלום (discShow preview)
const DISC_ADMIN_TEXT = {
    he: { today: 'היום: יום {n} במסע · נפתחו {k} מתוך {all}', notStarted: 'המסע עוד לא התחיל בחשבון הזה', day: 'יום {n}',
        home: 'מצביע על המקום במסך הבית', menu: 'מצביע על ☰', tour: 'סיור קצר: {n} שלבים', water: 'ההזמנה של המים', weather: '״להשאיר״ מדליק את מזג האוויר',
        show: 'לראות', seen: '✓ נראה', had: 'דולג – כבר בשימוש', later: 'נסגר ב-✕ – חוזר למחרת ({d})', soon: 'עוד לא',
        rule: 'שבוע ראשון – כל יום, אחר כך כל יומיים (ימים שנכנסו בהם לאפליקציה). לא ביום של סיור. מה שכבר בשימוש מדולג. ״לראות״ לא שומר כלום.' },
    en: { today: 'Today: day {n} of the journey · {k} of {all} opened', notStarted: "The journey hasn't started on this account yet", day: 'Day {n}',
        home: 'Points at the spot on the home screen', menu: 'Points at ☰', tour: 'Short tour: {n} steps', water: 'The water invitation', weather: '"Keep" turns the weather on',
        show: 'Show', seen: '✓ Seen', had: 'Skipped – already in use', later: 'Closed with ✕ – back the next day ({d})', soon: 'Not yet',
        rule: 'First week – every day, then every other day (days the app was opened). Never on a tour day. What is already in use is skipped. "Show" saves nothing.' },
};
function discAdminRender(box) {
    if (!box || typeof isDevSuperuserAccount === 'undefined' || !isDevSuperuserAccount) return;
    const L = DISC_ADMIN_TEXT[currentLang === 'he' ? 'he' : 'en'];
    const st = discState();
    const shown = st.shown || {};
    let n = 0;
    const rows = discOrder().map(s => {
        const v = shown[s.id];
        let day = '';
        let status = L.had;
        if (v !== 'had') {
            n++;
            day = L.day.replace('{n}', n <= 7 ? n : 2 * n - 7);
            status = discWasShown(v) ? L.seen : String(v || '').startsWith('later:') ? L.later.replace('{d}', v.slice(6)) : L.soon;
        }
        const tour = s.kind === 'weather' || s.kind === 'water' ? null : discTourSteps(s);
        const how = s.kind === 'water' ? L.water : s.kind === 'weather' ? L.weather : tour ? L.tour.replace('{n}', tour.length) : '';
        const meta = [s.at ? L.home : L.menu, how, status].filter(Boolean).join(' · ');
        return `<div class="admin-disc-row${v === 'had' ? ' is-had' : ''}"><span class="admin-disc-ic" aria-hidden="true">${s.icon}</span>
            <span class="admin-disc-main"><b>${discEsc(day ? `${day} · ${t(s.title)}` : t(s.title))}</b><small>${discEsc(meta)}</small></span>
            <button type="button" class="admin-disc-show" data-disc-preview="${s.id}">${discEsc(L.show)}</button></div>`;
    }).join('');
    box.innerHTML = `<p class="admin-disc-today" aria-live="polite">…</p><p class="admin-disc-rule">${discEsc(L.rule)}</p><div class="admin-disc-list">${rows}</div>`;
    box.querySelectorAll('[data-disc-preview]').forEach(b => b.addEventListener('click', () => {
        const s = DISC_STEPS.find(x => x.id === b.dataset.discPreview);
        if (!s) return;
        if (typeof backToSettingsMain === 'function') backToSettingsMain();
        closeModal('modal-settings-drawer');
        if (typeof goHome === 'function') goHome();
        setTimeout(() => discShow(s, { preview: true }), 420);
    }));
    const head = box.querySelector('.admin-disc-today');
    const opened = DISC_STEPS.filter(s => discWasShown(shown[s.id]) || shown[s.id] === 'had').length;
    const start = Number(st.start) || 0;
    if (!start) { head.textContent = L.notStarted; return; }
    discOpenDays().then(opens => {
        if (!head.isConnected) return;
        head.textContent = opens === null ? '' : L.today.replace('{n}', Math.max(1, opens - start + 1)).replace('{k}', opened).replace('{all}', DISC_STEPS.length);
    });
}

// ⏳ המתנה קופצת רק אחרי 3 דקות באפליקציה באותו יום (גם בכמה כניסות קצרות - הזמן מצטבר), ורק כשהמסך רגוע: לא באמצע
// כתיבה, לא כש"היום שלי" או חלון אחר פתוחים, ולא מיד אחרי נגיעה. בקשתה 2026-12-12: "אני מנסה לעשות את הודעות הבוקר...
// הסיור מפריע... או שתחכה 3 דק ואז תביא את המתנה שתקפוץ". לפני כן - 6 שניות אחרי שמסך הבית נטען
const DISC_AFTER_SEC = 180;
const DISC_TICK_SEC = 10;
const DISC_QUIET_MS = 8000;
let discLastTouch = 0;
let discArmed = false;
let discNextTry = 0;
['pointerdown', 'keydown', 'input'].forEach(ev => document.addEventListener(ev, () => { discLastTouch = Date.now(); }, { capture: true, passive: true }));
function discTimeKey() { return `weekwise_disc_time_${currentUserId || 'x'}`; }
// כמה שניות היו היום באפליקציה (על המסך, לא ברקע)
function discTimeToday(add) {
    const today = getLocalDateString();
    let o = null;
    try { o = JSON.parse(localStorage.getItem(discTimeKey()) || 'null'); } catch {}
    if (!o || o.d !== today) o = { d: today, s: 0 };
    if (add) { o.s += add; try { localStorage.setItem(discTimeKey(), JSON.stringify(o)); } catch {} }
    return o.s;
}
function discCalm() {
    if (document.visibilityState !== 'visible' || discBusy()) return false;
    if (Date.now() - discLastTouch < DISC_QUIET_MS) return false;
    const a = document.activeElement;
    if (a && a !== document.body && a.matches('input, textarea, select, [contenteditable="true"]')) return false;
    const peek = document.getElementById('today-peek-content-panel');
    if (peek && peek.classList.contains('open')) return false;
    return true;
}
function discArm() {
    if (discArmed) return;
    discArmed = true;
    setInterval(() => {
        if (!currentUserId || document.visibilityState !== 'visible') return;
        if (discCheckedDay === getLocalDateString()) return;
        const secs = discTimeToday(DISC_TICK_SEC);
        if (secs < DISC_AFTER_SEC || Date.now() < discNextTry || !discCalm()) return;
        // לא בודקים מול השרת בכל 10 שניות כשמשהו מפריע - לכל היותר פעם בדקה
        discNextTry = Date.now() + 60000;
        discMaybeShow().catch(() => {});
    }, DISC_TICK_SEC * 1000);
}
if (typeof loadMyDayWater === 'function') {
    const discOrigLoadMyDayWater = loadMyDayWater;
    loadMyDayWater = async function () {
        const out = await discOrigLoadMyDayWater.apply(this, arguments);
        discArm();
        return out;
    };
}
