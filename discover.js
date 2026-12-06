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
    { id: 'weather', icon: '⛅', title: 'disc_t_weather', kind: 'weather', at: () => discQ('#home-greeting-date'), used: async () => typeof isHomeWeatherOn === 'function' && isHomeWeatherOn() },
    { id: 'water', icon: '💧', title: 'water_title', kind: 'water', at: () => discQ('#myday-water-tile'), used: async () => (typeof waterP === 'function' && !!waterP().invite) || discHas('water_logs') },
    { id: 'routine', icon: '⏰', title: 'daily_board_title', go: () => openDailyBoardModal(), used: () => discHas('routine_items') },
    { id: 'focus', icon: '◎', title: 'home_focus_label', at: () => discQ('#btn-home-focus'), go: () => { if (typeof toggleHomeFocus === 'function') toggleHomeFocus(true); }, used: discNo },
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
    { id: 'ach', icon: '🏆', title: 'prog_tab_progress', go: () => { if (typeof openAchievements === 'function') openAchievements(); }, used: discNo },
    { id: 'change', icon: '🔄', title: 'chg_title', go: () => { openGoalsVisionDrawer(); setTimeout(() => { const b = document.getElementById('gv-change-btn'); if (b) b.click(); }, 500); }, used: discNo },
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
// צבעי הטקסט - נבנים אם עוד לא, ובלי צבעים מודגשת הכותרת שלהם
function discTextColors() {
    const w = document.getElementById('global-text-color-swatches');
    if (w && !w.children.length && typeof renderGlobalTextColorSwatches === 'function') renderGlobalTextColorSwatches();
    return discEl(w) || discEl(document.querySelector('#settings-subscreen-appearance [data-i18n="settings_text_color_label"]'));
}
const DISC_TOUR = {
    notes: ['noteline', 'm_notes',
        { id: 'x_notes_add', section: 'my-center-section', sub: 'notes', icon: '➕', target: () => discEl('#my-center-section [data-subview="notes"] .btn-floating-add:not(#btn-notes-look)'), titleKey: 'dt_notes_add_title', text: 'dt_notes_add_text' },
        { id: 'x_notes_triage', section: 'my-center-section', sub: 'notes', icon: '📅', target: () => discEl('#note-triage-today-weekly', '.note-triage-zones'), titleKey: 'dt_notes_triage_title', text: 'dt_notes_triage_text' }],
    notelook: ['m_notes', { id: 'x_notes_look', section: 'my-center-section', sub: 'notes', icon: '🎨', target: () => discEl('#btn-notes-look'), titleKey: 'notes_look_title', text: 'dt_notes_look_text' }],
    weather: ['m_weather'],
    water: ['m_water',
        { id: 'x_water_lake', section: 'nutrition-section', sub: 'water', icon: '💧', target: () => discEl('#water-lake'), titleKey: 'dt_water_lake_title', text: 'dt_water_lake_text' },
        { id: 'x_water_cups', section: 'nutrition-section', sub: 'water', icon: '🥛', target: () => discEl('#water-cups'), titleKey: 'dt_water_cups_title', text: 'dt_water_cups_text' },
        { id: 'x_water_quiz', section: 'nutrition-section', sub: 'water', icon: '💧', target: () => discEl('#water-quiz'), titleKey: 'water_quiz_title', text: 'dt_water_quiz_text' }],
    sport: ['m_sport',
        { id: 'x_sport_plan', section: 'sport-section', icon: '📋', target: () => discEl('#workout-plan-card'), titleKey: 'workout_plan_title', text: 'dt_sport_plan_text' },
        { id: 'x_sport_log', section: 'sport-section', icon: '🏋️', target: () => discEl('#workout-log-card'), titleKey: 'wl_card_title', text: 'dt_sport_log_text' }],
    recipes: ['m_recipes',
        { id: 'x_rec_add', section: 'nutrition-section', sub: 'recipes', icon: '➕', target: () => discEl(document.querySelector('#nutrition-section .recipes-top-btn.is-add')?.parentElement), titleKey: 'dt_rec_add_title', text: 'dt_rec_add_text' },
        { id: 'x_rec_search', section: 'nutrition-section', sub: 'recipes', icon: '🔎', target: () => discEl('#recipes-search-input'), titleKey: 'dt_rec_search_title', text: 'dt_rec_search_text' }],
    calendar: ['m_myweek',
        { id: 'x_cal_views', section: 'schedule-section', icon: '🗓️', target: () => discEl('#cal-view-chips'), titleKey: 'calv_views_aria', text: 'dt_cal_views_text' },
        { id: 'x_cal_add', section: 'schedule-section', icon: '➕', target: () => discEl('#schedule-section .monthly-calendar-card .btn-floating-add'), titleKey: 'dt_cal_add_title', text: 'dt_cal_add_text' }],
    budget: ['m_budget',
        { id: 'x_fin_add', section: 'finance-section', icon: '💸', target: () => discEl('#finance-amount-input', '.card'), titleKey: 'finance_add_title', text: 'dt_fin_add_text' },
        { id: 'x_fin_month', section: 'finance-section', icon: '📊', target: () => discEl('#finance-summary-month-label', '.card'), titleKey: 'finance_summary_title', text: 'dt_fin_month_text' },
        // 💰 המתג "התקציב שלי בעוזר" בתחתית הדף - כבוי כברירת מחדל, רק למי שרוצה (בקשתה 2026-12-05)
        { id: 'x_fin_ai', section: 'finance-section', target: () => discEl('#finance-ai-budget-row'), titleKey: 'ai_chat_tool_money', text: 'dt_fin_ai_text' }],
    books: ['m_books',
        { id: 'x_books_add', section: 'books-section', open: () => openBooksSection(), icon: '📚', target: () => discEl('#books-section .books-add-btn'), titleKey: 'dt_books_add_title', text: 'dt_books_add_text' },
        { id: 'x_books_tabs', section: 'books-section', open: () => openBooksSection(), icon: '📖', target: () => discEl('#books-tabs'), titleKey: 'dt_books_tabs_title', text: 'dt_books_tabs_text' },
        { id: 'x_books_bag', section: 'books-section', open: () => openBooksSection(), icon: '🎒', target: () => discEl('#books-section .brec-bag-btn'), titleKey: 'brec_title', text: 'dt_books_bag_text' }],
    shopping: ['m_shopping',
        { id: 'x_shop_add', section: 'my-center-section', sub: 'shopping', icon: '➕', target: () => discEl('#my-center-section [data-subview="shopping"] .btn-floating-add'), titleKey: 'dt_shop_add_title', text: 'dt_shop_add_text' },
        { id: 'x_shop_order', section: 'my-center-section', sub: 'shopping', icon: '🚚', target: () => discEl('#shop-btn-order'), titleKey: 'shop_order_btn', text: 'dt_shop_order_text' }],
    receipts: ['m_receipts', { id: 'x_receipts', section: 'receipts-section', icon: '🧾', target: () => discEl('#receipts-section .sub-tile-grid'), titleKey: 'dt_receipts_title', text: 'dt_receipts_text' }],
    meals: ['m_meals',
        { id: 'x_meals_row', section: 'nutrition-section', sub: 'meals', icon: '🍽️', target: () => discEl(document.querySelector('#nutrition-section [data-subview="meals"] .food-input')?.parentElement), titleKey: 'dt_meals_row_title', text: 'dt_meals_row_text' },
        { id: 'x_meals_copy', section: 'nutrition-section', sub: 'meals', icon: '📋', target: () => discEl('#btn-copy-yesterday'), titleKey: 'dt_meals_copy_title', text: 'dt_meals_copy_text' }],
    // 🏆 ההישגים מחוברים ליעדים (בקשתה 2026-12-03: "הסיור של ההישגים היה מאוד קצר תחבר אותו ליעדים"): היעדים בתפריט, השביל,
    // הצעדים של היום - ואז לשונית "הישגים": ימי ההתקדמות, הדרך, הרצף והתגים של השבוע. משפט אחד בכל שלב
    ach: ['m_vision', 'g_demo', 'g_today', 'g_progress',
        { id: 'x_ach_days', ctx: 'goals', gvTab: 'progress', icon: '🏆', target: () => discEl('#gv-progress .pg-hero'), titleKey: 'prog_days_label', text: 'dt_ach_days_text' },
        { id: 'x_ach_road', ctx: 'goals', gvTab: 'progress', icon: '🛤️', target: () => discEl('#gv-progress .pg-road'), titleKey: 'dt_ach_road_title', text: 'dt_ach_road_text' },
        { id: 'x_ach_run', ctx: 'goals', gvTab: 'progress', icon: '🔥', target: () => discEl('#gv-progress .pg-run'), titleKey: 'dt_ach_run_title', text: 'dt_ach_run_text' },
        { id: 'x_ach_badges', ctx: 'goals', gvTab: 'progress', icon: '🎖️', target: () => discEl('#gv-progress .pg-tiles'), titleKey: 'prog_badges_title', text: 'dt_ach_badges_text' }],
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
};
function discTourSteps(step) {
    if (typeof APP_TOUR_STEPS === 'undefined') return null;
    const pick = f => { const list = APP_TOUR_STEPS.filter(f); return list.length ? list : null; };
    if (step.id === 'routine') return pick(s => s.ch === 'routine');
    if (step.id === 'focus') return pick(s => s.ctx === 'focus');
    if (step.id === 'goals') return pick(s => s.ch === 'goals');
    if (step.id === 'bag') return pick(s => s.ctx === 'notebooks');
    if (step.id === 'ai') return pick(s => s.ch === 'ai');
    const plan = DISC_TOUR[step.id];
    if (!plan) return null;
    const list = plan.map(x => (typeof x === 'string' ? APP_TOUR_STEPS.find(s => s.id === x) : { ctx: 'section', ...x }))
        .filter(Boolean).map(s => ({ ...s, ch: 'disc', chKey: step.title }));
    return list.length ? list : null;
}

// ---------- המצב ----------
function discState() { const d = typeof calPrefs !== 'undefined' && calPrefs && calPrefs.disc; return d && typeof d === 'object' && d.v === DISC_V ? d : {}; }
function discSave(patch) { if (typeof calSavePrefs === 'function') calSavePrefs({ disc: { ...discState(), ...patch, v: DISC_V } }); }
function discMark(id, val) { discSave({ shown: { ...(discState().shown || {}), [id]: val } }); }
// כמה תחנות כבר אפשר לראות ביום n של המסע: שבוע ראשון - כל יום, אחר כך כל יומיים
function discAllowed(n) { return n <= 7 ? n : 7 + Math.floor((n - 7) / 2); }
// "נראה" = הוצג (נוסה / לא עכשיו שכבר עבר / נסגר). 'had' = כבר היה בשימוש (או כבר נראה כולו בסיור) ודולג,
// 'later:<תאריך>' = חוזר מחר
function discWasShown(v) { return !!v && v !== 'had' && !String(v).startsWith('later:'); }
// 🧭 הסדר לפי התשובות לשאלות של הסיור הראשון (calPrefs.tourAns, בחירתה 2026-12-05: "2-3 שאלות שמעצבות את הסיור והגילויים"):
// התחנות של מה שנבחר - ראשונות (באותו סדר ביניהן), ואחריהן כל השאר. "הכול" תמיד אחרונה
const DISC_INTEREST = { day: ['routine', 'calendar', 'focus'], goals: ['goals', 'ach', 'change', 'books'], food: ['recipes', 'meals', 'water'], sport: ['sport'], money: ['budget', 'receipts'], lists: ['notes', 'shopping', 'notelook', 'bag'] };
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
            if (String(v || '').startsWith('later:') && v.slice(6) >= today) continue;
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
        if (discBusy()) return;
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
    // 🧭 "לסיור קצר" גם בפעם הראשונה (חוץ ממזג האוויר והמים, שיש להם פעולה משלהם בפעם הראשונה)
    let tour = replay || (step.kind !== 'weather' && step.kind !== 'water') ? discTourSteps(step) : null;
    // 🧭 בפעם הראשונה - רק מה שעוד לא נראה בסיור (בחזרה מהאלבום - הכול)
    if (tour && !replay && typeof appTourSeenSet === 'function') {
        const seen = appTourSeenSet();
        const fresh = tour.filter(x => !seen.has(x.id));
        if (fresh.length) tour = fresh;
    }
    // בחזרה מהאלבום - שום דבר לא נשמר במסע
    const mark = (id, val) => { if (!replay) discMark(id, val); };
    if (!replay) discSave({ last: today, lastId: step.id });
    // 💧 המים - ההזמנה הקיימת של היום השלישי (כמה לשתות ואיפה מוסיפים)
    if (step.kind === 'water' && !replay) {
        const tile = step.at();
        if (tile && typeof waterInviteOpen === 'function') { mark(step.id, 'seen'); await discGiftCenter(tile); waterInviteOpen(tile); return; }
    }
    const target = (step.at && step.at()) || discMenuBtn();
    if (!target) { if (!replay) discSave({ last: '' }); return; }
    if (!replay) await discGiftCenter(target);
    const pop = document.createElement('div');
    pop.className = 'disc-pop' + (replay ? '' : ' is-from-gift');
    pop.setAttribute('role', 'dialog');
    const title = t(step.title);
    pop.setAttribute('aria-label', title);
    const bag = step.kind === 'bag';
    const goLabel = tour ? t('disc_tour') : step.kind === 'weather' ? t('disc_keep') : bag ? t('disc_peek') : step.kind === 'all' ? t('disc_album') : t('disc_try');
    pop.innerHTML = `${bag ? `<span class="disc-bag" aria-hidden="true">🎒</span>` : replay ? '' : `<span class="disc-new">${discEsc(t('water_inv_new'))}</span>`}
        <p class="disc-title">${bag ? '' : `<span aria-hidden="true">${step.icon}</span> `}${discEsc(bag ? t('disc_bag_q') : title)}</p>
        <p class="disc-text">${discEsc(t('disc_x_' + step.id))}</p>
        <div class="disc-btns"><button type="button" class="disc-go" data-disc-go>${discEsc(goLabel)}</button>${tour && step.go ? `<button type="button" class="disc-later disc-try" data-disc-try>${discEsc(t('disc_try'))}</button>` : ''}<button type="button" class="disc-later" data-disc-later>${discEsc(t('water_inv_no'))}</button></div>
        <button type="button" class="disc-album-link" data-disc-board>${GIFT_SVG} ${discEsc(t('disc_board_title'))}</button>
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
    const outside = e => { if (!pop.contains(e.target)) { mark(step.id, 'seen'); cleanup(); } };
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
        if (e.target.closest('[data-disc-later]')) { mark(step.id, `later:${today}`); cleanup(); return; }
        if (e.target.closest('[data-disc-board]')) { mark(step.id, 'seen'); cleanup(); discOpenBoard(); return; }
        // "לנסות" ליד "לסיור קצר" - ישר לשם, בלי סיור
        if (e.target.closest('[data-disc-try]')) { mark(step.id, 'tried'); cleanup(); try { step.go(); } catch {} return; }
        if (!e.target.closest('[data-disc-go]')) return;
        mark(step.id, 'tried');
        if (tour) {
            cleanup();
            const keep = step.id === 'routine';
            if (keep && typeof openDailyBoardModal === 'function') await openDailyBoardModal();
            if (typeof openAppTour === 'function') openAppTour(true, null, { steps: tour, keepScreen: keep, stay: true });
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

// מתחיל כמה שניות אחרי שמסך הבית נטען (אחרי שהסיור / הזמנת המים / החגיגות כבר החליטו אם להופיע)
if (typeof loadMyDayWater === 'function') {
    const discOrigLoadMyDayWater = loadMyDayWater;
    loadMyDayWater = async function () {
        const out = await discOrigLoadMyDayWater.apply(this, arguments);
        setTimeout(() => { discMaybeShow().catch(() => {}); }, 6000);
        return out;
    };
}
