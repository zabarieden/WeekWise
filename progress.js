// 🏆 progress.js - "ההתקדמות שלי" (הישגים גרסה 3, הבחירה שלה 2026-11-26: שמות ב · תגים 1–4 + שבוע של התמדה).
// מאז 2026-12-07 בלי הלשונית "הישגים" (במקומה "בשבילי" - הבחירה שלה, רעיון 3) - נשארו רק החגיגות, עם שורה קטנה שאפשר לשתף
// רק עכשיו כי זה לא נשמר:
// - יום התקדמות = יום עם ✓ אחד לפחות (שגרה, משימה, צעד של יעד, הרגל, אימון, יעד המים, ארוחה של Nourish+). הספירה לא יורדת.
// - 9 דרגות לפי סך ימי ההתקדמות (1 · 3 · 7 · 14 · 30 · 60 · 100 · 200 · 365) - חגיגה בכל דרגה חדשה.
// - 4 תגים שבועיים שחוזרים כל שבוע: יום מלא 3, ימי מים 5, ימי תנועה 3 (או לפי תוכנית האימונים) - "ימים ליעדים" הוסר 2026-12-16,
//   שבוע של התמדה 6 מתוך 7. כל שבוע שמגיעים - ×1 נוסף (נשמר ב-user_badges כ-wb_<תג>_<תחילת השבוע>), ולא יורד לעולם.
// - עוד הישגים (הבחירות שלה 38–49, 2026-12-14; progExtras): חזרתי, הרגע הקשה עבר, יעד החודש, מנוחה גם נחשבת, חצי הדרך, אימונים,
//   ספרים, שבוע של דברים טובים, חודש בתוך התקציב, שנה ביחד. נשמרים ב-user_badges כ-x_<הישג>.
// כל חגיגה קופצת כשהיא קורית (הבחירה שלה 36): הבדיקה רצה אחרי כל שמירה של ✓ (progOnWrite), ואם קרו כמה - אחת אחרי השנייה.
// נטען אחרי app.js, home.js, water.js ו-workouts.js - ומחליף את הרמות לפי נקודות (ACH_LEVELS) ואת "ההישגים שלי".
'use strict';

const PROG_DAYS = [1, 3, 7, 14, 30, 60, 100, 200, 365];
const PROG_F = { routine: 1, goal: 2, habit: 4, task: 8, move: 16, water: 32, meal: 64, full: 128 };
const PROG_ANY = 1 | 2 | 4 | 8 | 16 | 32 | 64;
const PROG_BADGES = [
    { k: 'week', flag: PROG_ANY, target: () => 6 },
    { k: 'full', flag: PROG_F.full, target: () => 3 },
    // "ימים ליעדים" הוסר 2026-12-16 (לפי בקשתה: "זה לא הגיוני תמחק היעד הזה") - לא להחזיר
    { k: 'water', flag: PROG_F.water, target: () => 5 },
    { k: 'move', flag: PROG_F.move, target: progMoveTarget },
];
let progDays = null;          // Map: 'YYYY-MM-DD' → דגלים
let progLoading = null;
let progLoadedAt = 0;
let progEarned = new Map();   // תג → Set של תחילות שבוע שהושגו

function progEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function progCacheKey() { return `weekwise_prog_v1_${currentUserId}`; }
function progFirstDay() { return typeof calPrefs !== 'undefined' && calPrefs ? Number(calPrefs.firstDay) || 0 : 0; }
function progDow(dateStr) { const [y, m, d] = dateStr.split('-').map(Number); return new Date(y, m - 1, d).getDay(); }
function progWeekStart(dateStr) { const back = (progDow(dateStr) - progFirstDay() + 7) % 7; return addDaysToDateStr(dateStr, -back); }
// ימי תנועה בשבוע: כמה ימים יש בתוכנית האימונים (בלי ימי מנוחה), ואם אין תוכנית - 3
function progMoveTarget() {
    const plan = typeof workoutPlan !== 'undefined' && Array.isArray(workoutPlan) ? workoutPlan : [];
    const days = new Set();
    plan.filter(w => w && w.kind !== 'rest').forEach(w => (Array.isArray(w.days) ? w.days : []).forEach(d => days.add(Number(d))));
    return days.size ? Math.min(7, Math.max(1, days.size)) : 3;
}

// ---------- איסוף הימים מכל המקומות (עד 1000 שורות בכל בקשה - בדפים) ----------
async function progFetch(table, cols, dateCol, since) {
    const out = [];
    for (let from = 0; from < 60000; from += 1000) {
        const { data, error } = await supabaseClient.from(table).select(cols).eq('user_id', currentUserId).gte(dateCol, since).order(dateCol, { ascending: true }).range(from, from + 999);
        if (error) return out;
        out.push(...(data || []));
        if (!data || data.length < 1000) break;
    }
    return out;
}
// הפריטים של השגרה ביום מסוים - אותו היגיון כמו "היום שלי" (loadMyDayRoutine): טאב עם ימים - בימים שלו, בלי ימים - כל יום,
// ביום חופש רק הטאב שלו + מה שנקבע במפורש ליום הזה. פריט שנוסף אחרי התאריך לא נחשב לו
function progRoutineItemsFor(tabs, items, dateStr) {
    const d = progDow(dateStr);
    const wd = tb => (typeof routineTabWeekdays === 'function' ? routineTabWeekdays(tb) : []);
    const dayOff = tabs.find(tb => tb.day_off && wd(tb).includes(d));
    const ids = new Set((dayOff ? [dayOff] : tabs.filter(tb => !tb.day_off && (!wd(tb).length || wd(tb).includes(d)))).map(tb => tb.id));
    const pinned = it => { if (String(it.days_of_week || '').trim() === '') return false; const dd = routineItemDays(it); return dd.length < 7 && dd.includes(d); };
    const seen = new Set();
    return items.filter(it => (ids.has(it.tab_id) || (dayOff && it.tab_id !== dayOff.id && pinned(it)))
        && String(it.title || '').trim() && !it.hidden_by_new_me && routineItemOnDay(it, d) && String(it.created_at || '').slice(0, 10) <= dateStr)
        .filter(it => { const k = `${String(it.time || '').slice(0, 5)}|${it.title.trim().toLowerCase()}`; if (seen.has(k)) return false; seen.add(k); return true; });
}
async function progComputeSince(since) {
    const safe = p => p.then(r => (r && r.data) || r || []).catch(() => []);
    const [tabs, items, checks, notes, goalCk, habitCk, tasks, sport, water, meals] = await Promise.all([
        safe(supabaseClient.from('routine_tabs').select('id, name, weekdays, day_off').eq('user_id', currentUserId)),
        safe(supabaseClient.from('routine_items').select('id, tab_id, title, time, days_of_week, created_at, vision_milestone_id, vision_goal_id, hidden_by_new_me').eq('user_id', currentUserId).eq('kind', 'scheduled')),
        progFetch('routine_item_checkins', 'item_id, checkin_date', 'checkin_date', since),
        progFetch('routine_item_day_notes', 'item_id, note_date, skipped', 'note_date', since),
        progFetch('vision_goal_checkins', 'checkin_date', 'checkin_date', since),
        progFetch('habit_checkins', 'checkin_date', 'checkin_date', since),
        progFetch('schedule_completions', 'completion_date', 'completion_date', since),
        progFetch('sport_sessions', 'session_date', 'session_date', since),
        progFetch('water_logs', 'log_date, amount_ml', 'log_date', since),
        progFetch('new_me_checkins', 'checkin_date', 'checkin_date', since),
    ]);
    const days = new Map();
    const add = (date, f) => { if (!date) return; const k = String(date).slice(0, 10); days.set(k, (days.get(k) || 0) | f); };
    const goalItems = new Set(items.filter(it => it.vision_milestone_id || it.vision_goal_id).map(it => it.id));
    const doneBy = new Map();
    checks.forEach(c => {
        const k = String(c.checkin_date).slice(0, 10);
        add(k, PROG_F.routine);
        if (goalItems.has(c.item_id)) add(k, PROG_F.goal);
        if (!doneBy.has(k)) doneBy.set(k, new Set());
        doneBy.get(k).add(c.item_id);
    });
    goalCk.forEach(r => add(r.checkin_date, PROG_F.goal));
    habitCk.forEach(r => add(r.checkin_date, PROG_F.habit));
    tasks.forEach(r => add(r.completion_date, PROG_F.task));
    sport.forEach(r => add(r.session_date, PROG_F.move));
    meals.forEach(r => add(r.checkin_date, PROG_F.meal));
    if (typeof waterLoadPrefs === 'function') { try { await waterLoadPrefs(); } catch {} }
    const goal = typeof getWaterDailyGoal === 'function' ? Number(getWaterDailyGoal()) || 2000 : 2000;
    const ml = new Map();
    water.forEach(r => { const k = String(r.log_date).slice(0, 10); ml.set(k, (ml.get(k) || 0) + (Number(r.amount_ml) || 0)); });
    ml.forEach((v, k) => { if (v >= goal) add(k, PROG_F.water); });
    // ⭐ יום מלא: כל השגרה של היום - או כולה חוץ מפריט אחד (כשיש 3 פריטים ומעלה). "לא היום" לא נחשב
    const skipped = new Set(notes.filter(n => n.skipped).map(n => `${n.item_id}|${String(n.note_date).slice(0, 10)}`));
    doneBy.forEach((done, k) => {
        const need = progRoutineItemsFor(tabs, items, k).filter(it => !skipped.has(`${it.id}|${k}`));
        if (!need.length) return;
        const missing = need.filter(it => !done.has(it.id)).length;
        if (need.length >= 3 ? missing <= 1 : missing === 0) add(k, PROG_F.full);
    });
    return days;
}
// פעם ראשונה - כל ההיסטוריה; אחר כך רק 10 הימים האחרונים מחושבים מחדש (✓ יכול להתבטל), והשאר מהמכשיר
async function progLoad(force) {
    if (!supabaseClient || !currentUserId) return null;
    if (progDays && !force && Date.now() - progLoadedAt < 60000) return progDays;
    if (progLoading) return progLoading;
    progLoading = (async () => {
        let cache = null;
        try { cache = JSON.parse(localStorage.getItem(progCacheKey()) || 'null'); } catch {}
        const today = getLocalDateString();
        const since = cache && cache.through ? addDaysToDateStr(cache.through, -10) : '2000-01-01';
        const fresh = await progComputeSince(since);
        const days = new Map();
        if (cache && cache.days) Object.entries(cache.days).forEach(([k, v]) => { if (k < since) days.set(k, v); });
        fresh.forEach((v, k) => days.set(k, v));
        try { localStorage.setItem(progCacheKey(), JSON.stringify({ through: today, days: Object.fromEntries(days) })); } catch {}
        progDays = days;
        progLoadedAt = Date.now();
        return days;
    })().finally(() => { progLoading = null; });
    return progLoading;
}

// ---------- חישובים ----------
function progTotal(days) { let n = 0; days.forEach(v => { if (v & PROG_ANY) n++; }); return n; }
function progLevelIndex(total) { let i = -1; PROG_DAYS.forEach((d, j) => { if (total >= d) i = j; }); return i; }
function progLevelName(i) { return t(`prog_lvl_${i + 1}`); }
// כמה ימים בכל שבוע לכל תג → אילו שבועות הגיעו ליעד
function progWeekCounts(days) {
    const weeks = new Map();
    days.forEach((v, k) => {
        const ws = progWeekStart(k);
        if (!weeks.has(ws)) weeks.set(ws, {});
        const w = weeks.get(ws);
        PROG_BADGES.forEach(b => { if (v & b.flag) w[b.k] = (w[b.k] || 0) + 1; });
    });
    return weeks;
}
// שבועות שהגיעו ליעד נשמרים בחשבון (wb_<תג>_<תחילת שבוע>) - כך ה-×N לא יורד גם אם משהו נמחק בהמשך. מחזיר את מה שנוסף עכשיו
async function progSyncBadges(days, celebrate) {
    const weeks = progWeekCounts(days);
    const { data } = await supabaseClient.from('user_badges').select('badge').eq('user_id', currentUserId).like('badge', 'wb_%');
    progEarned = new Map(PROG_BADGES.map(b => [b.k, new Set()]));
    (data || []).forEach(r => { const m = String(r.badge).match(/^wb_([a-z]+)_(\d{4}-\d{2}-\d{2})$/); if (m && progEarned.has(m[1])) progEarned.get(m[1]).add(m[2]); });
    const fresh = [];
    weeks.forEach((w, ws) => PROG_BADGES.forEach(b => {
        if ((w[b.k] || 0) >= b.target() && !progEarned.get(b.k).has(ws)) { progEarned.get(b.k).add(ws); fresh.push({ b, ws }); }
    }));
    if (!fresh.length) return [];
    const { error } = await supabaseClient.from('user_badges').upsert(fresh.map(f => ({ user_id: currentUserId, badge: `wb_${f.b.k}_${f.ws}` })), { onConflict: 'user_id,badge', ignoreDuplicates: true });
    if (error) return [];
    // חגיגה רק על השבוע הזה, ורק אחרי הפעם הראשונה (מה שהיה לפני כן נכנס בשקט)
    const thisWeek = progWeekStart(getLocalDateString());
    let init = false;
    try { init = localStorage.getItem(`weekwise_prog_init_${currentUserId}`) === '1'; localStorage.setItem(`weekwise_prog_init_${currentUserId}`, '1'); } catch {}
    return celebrate && init ? fresh.filter(f => f.ws === thisWeek) : [];
}
// 🏆 דרגה חדשה (dlvl_N ב-user_badges): בפעם הראשונה נקבעת בשקט
async function progSyncLevel(total, celebrate) {
    const lvl = progLevelIndex(total) + 1;
    if (lvl < 1) return 0;
    const key = `weekwise_dlevel_${currentUserId}`;
    let known = 0;
    try { known = Number(localStorage.getItem(key)) || 0; } catch {}
    if (!known) {
        const { data } = await supabaseClient.from('user_badges').select('badge').eq('user_id', currentUserId).like('badge', 'dlvl_%');
        known = Math.max(0, ...(data || []).map(r => Number(String(r.badge).slice(5)) || 0));
        if (!known) { await supabaseClient.from('user_badges').upsert({ user_id: currentUserId, badge: `dlvl_${lvl}` }, { onConflict: 'user_id,badge', ignoreDuplicates: true }); known = lvl; celebrate = false; }
        try { localStorage.setItem(key, String(known)); } catch {}
    }
    if (lvl <= known) return 0;
    await supabaseClient.from('user_badges').upsert({ user_id: currentUserId, badge: `dlvl_${lvl}` }, { onConflict: 'user_id,badge', ignoreDuplicates: true });
    try { localStorage.setItem(key, String(lvl)); } catch {}
    return celebrate ? lvl : 0;
}
function progBadgeName(k) { return t(`prog_b_${k}`); }
// ---------- עוד הישגים ----------
const PROG_WORKOUTS = [10, 25].concat(Array.from({ length: 100 }, (_, i) => (i + 1) * 50)); // 10, 25, 50, 100, 150 … 5,000
const PROG_BOOKS = [1, 5, 10];
const PROG_MOMENTS = [1, 5, 20];
let progX = null, progXFor = null;      // מה שכבר הושג (x_…), ושל איזה חשבון
let progXDone = new Set();              // אילו בדיקות כבר רצו בביקור הזה (רצות שוב רק אחרי שמירה חדשה באותה טבלה)
let progXGoals = null;                  // החשבון שהיעדים שלו כבר נטענו
async function progExtras(days) {
    const uid = currentUserId, sb = supabaseClient;
    if (!progX || progXFor !== uid) {
        const { data, error } = await sb.from('user_badges').select('badge').eq('user_id', uid).like('badge', 'x_%');
        if (error) return [];
        progX = new Set((data || []).map(r => String(r.badge)));
        progXFor = uid;
        progXDone = new Set();
    }
    const today = getLocalDateString(), out = [];
    const add = (id, title, desc) => { if (!progX.has(id) && !out.some(x => x.id === id)) out.push({ id, title, desc }); };
    // כמה דרגות באותו סולם (אימונים, ספרים, רגעים) - כולן נשמרות, חוגגים רק את הגבוהה
    const ladder = (steps, n, id, title, desc) => { const got = steps.filter(x => x <= n && !progX.has(id(x))); got.forEach((x, i) => out.push({ id: id(x), title: title(x), desc: desc(x), quiet: i < got.length - 1 })); };
    const once = async (k, fn) => { if (progXDone.has(k)) return; progXDone.add(k); try { await fn(); } catch (e) { progXDone.delete(k); console.warn('achievement', k, e); } };

    // חזרתי: יום ראשון עם ✓ אחרי 3 ימים שקטים לפחות (למי שכבר היו כמה ימים לפני)
    const has = n => (days.get(addDaysToDateStr(today, -n)) || 0) & PROG_ANY;
    if (has(0) && !has(1) && !has(2) && !has(3) && progTotal(days) >= 4) add(`x_back_${today}`, t('ach_x_back'), t('ach_x_back_d'));

    // היעדים: חצי הדרך, יעד החודש, והרגע הקשה ("מה מפריע לי")
    if (typeof visionGoalsCache !== 'undefined') {
        if (!visionGoalsCache.length && progXGoals !== uid && typeof loadVisionGoals === 'function') await loadVisionGoals();
        progXGoals = uid;
        const helped = visionGoalsCache.reduce((n, g) => n + ((g.change_plan && Array.isArray(g.change_plan.uses)) ? g.change_plan.uses.filter(u => u && u.a === 'did').length : 0), 0);
        ladder(PROG_MOMENTS, helped, x => `x_moment_${x}`, () => t('ach_x_moment'), x => (x === 1 ? t('ach_x_moment_d1') : t('ach_x_moment_dn').replace('{n}', x)).replace('{btn}', t('chg_pause_did')));
        const goals = visionGoalsCache.filter(g => !visionIsPlan(g));
        const month = today.slice(0, 7);
        const done = goals.filter(g => g.is_achieved && g.achieved_at && getLocalDateString(new Date(g.achieved_at)).slice(0, 7) === month).sort((a, b) => new Date(b.achieved_at) - new Date(a.achieved_at))[0];
        if (done) add(`x_month_${month}`, t('ach_x_month'), t('ach_x_month_d').replace('{goal}', done.title));
        // רק יעד שיש בו ממה לעשות חצי: 4 תחנות / ימים ומעלה. לא היעדים השבועיים הקטנים - יש להם הישגים משלהם
        goals.filter(g => !g.is_achieved && !visionIsWeekGoal(g)).forEach(g => {
            const type = g.track_type || 'steps';
            const size = type === 'steps' ? visionMilestonesCache.filter(m => m.goal_id === g.id).length : type === 'weight' ? 4 : Number(g.target_value) || 0;
            const pct = size >= 4 ? visionGoalProgress(g).pct : 0;
            if (pct >= 50 && pct < 100) add(`x_half_${g.id}`, t('ach_x_half'), `${g.title}: ${gvGoalMetaText(g)}`);
        });
    }
    await Promise.all([
        once('sport_sessions', async () => {
            const { count, error } = await sb.from('sport_sessions').select('id', { count: 'exact', head: true }).eq('user_id', uid);
            if (error) throw error;
            const num = x => Number(x).toLocaleString(currentLang);
            ladder(PROG_WORKOUTS, count || 0, x => `x_work_${x}`, x => t('ach_x_work').replace('{n}', num(x)), x => t('ach_x_work_d').replace('{n}', num(x)));
        }),
        once('books', async () => {
            const y = today.slice(0, 4);
            const { data, error } = await sb.from('books').select('id').eq('user_id', uid).eq('status', 'read').gte('finished_at', `${y}-01-01`).limit(10);
            if (error) throw error;
            ladder(PROG_BOOKS, (data || []).length, x => `x_book_${y}_${x}`, x => (x === 1 ? t('ach_x_book1') : t('ach_x_books').replace('{n}', x)), x => (x === 1 ? t('ach_x_book1_d') : t('ach_x_books_d').replace('{n}', x)));
        }),
        // 7 ימים בסך הכול, לא חייבים ברצף
        progX.has('x_good_7') ? null : once('good_things', async () => {
            const { data, error } = await sb.from('good_things').select('items').eq('user_id', uid).limit(60);
            if (error) throw error;
            if ((data || []).filter(r => Array.isArray(r.items) && r.items.some(i => String(i || '').trim())).length >= 7) add('x_good_7', t('ach_x_good'), t('ach_x_good_d'));
        }),
        // יום חופש (לשונית "יום חופש" בשגרה) שעבר, ובלי ✓ על השגרה הרגילה. נבדק אתמול ושלשום
        once('rest:' + today, async () => {
            const { data: tabs, error } = await sb.from('routine_tabs').select('id, weekdays, day_off, created_at').eq('user_id', uid).eq('day_off', true);
            if (error) throw error;
            for (const back of [1, 2]) {
                const d = addDaysToDateStr(today, -back);
                const tab = (tabs || []).find(tb => routineTabWeekdays(tb).includes(progDow(d)) && String(tb.created_at || '').slice(0, 10) <= d);
                if (!tab || progX.has(`x_rest_${d}`)) continue;
                const [ck, it] = await Promise.all([
                    sb.from('routine_item_checkins').select('item_id').eq('user_id', uid).eq('checkin_date', d),
                    sb.from('routine_items').select('id').eq('user_id', uid).eq('tab_id', tab.id),
                ]);
                if (ck.error || it.error) throw ck.error || it.error;
                const own = new Set((it.data || []).map(x => x.id));
                if ((ck.data || []).some(c => !own.has(c.item_id))) continue;
                const n = [...progX].filter(b => b.startsWith('x_rest_')).length + 1;
                add(`x_rest_${d}`, t('ach_x_rest') + (n > 1 ? ` ×${n}` : ''), t('ach_x_rest_d'));
                break;
            }
        }),
        // החודש שנגמר (לפי יום תחילת החודש בתקציב), רק למי שקבע תקציב ורשם הוצאות. עד 10 ימים אחרי שנגמר
        once('budget:' + today, async () => {
            const cur = currentFinancePeriodKey(), [y, m] = cur.split('-').map(Number);
            const key = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
            const { start, end } = getFinancePeriodRange(key);
            if (progX.has(`x_budget_${key}`) || today > addDaysToDateStr(end, 10)) return;
            const [target, rows, fixed] = await Promise.all([
                sb.from('budget_monthly_targets').select('target_amount').eq('user_id', uid).lte('month_key', key).order('month_key', { ascending: false }).limit(1).maybeSingle(),
                sb.from('budget_tracker').select('entry_type, amount').eq('user_id', uid).gte('entry_date', start).lte('entry_date', end),
                sb.from('recurring_expenses').select('amount, start_date, end_date, is_paused, installment_current, installment_total').eq('user_id', uid).lte('start_date', end).or(`end_date.is.null,end_date.gte.${start}`),
            ]);
            if (target.error || rows.error || fixed.error) throw target.error || rows.error || fixed.error;
            const limit = Number(target.data && target.data.target_amount) || 0;
            const spent = (rows.data || []).filter(r => r.entry_type !== 'income');
            if (limit <= 0 || spent.length < 3) return;
            const sum = spent.reduce((n, r) => n + (Number(r.amount) || 0), 0) + (fixed.data || []).filter(r => !r.is_paused && !isInstallmentFinished(r, end)).reduce((n, r) => n + (Number(r.amount) || 0), 0);
            if (sum <= limit) add(`x_budget_${key}`, t('ach_x_budget'), t('ach_x_budget_d').replace('{month}', formatFinancePeriodLabel(key)));
        }),
        progX.has('x_year_1') ? null : once('year:' + today, async () => {
            const { data } = await sb.auth.getSession();
            const born = data && data.session && data.session.user && data.session.user.created_at;
            if (!born) return;
            const at = new Date(born);
            at.setFullYear(at.getFullYear() + 1);
            const day = getLocalDateString(at);
            if (day <= today && today <= addDaysToDateStr(day, 30)) add('x_year_1', t('ach_x_year'), t('ach_x_year_d'));
        }),
    ]);
    // הפעם הראשונה בחשבון: מה שכבר היה נכנס בשקט, בלי לחגוג את העבר
    const first = !progX.has('x_init');
    if (!out.length && !first) return [];
    const rows = out.map(x => ({ user_id: uid, badge: x.id })).concat(first ? [{ user_id: uid, badge: 'x_init' }] : []);
    // רק מה שבאמת נוסף עכשיו חוזר - כך הישג נחגג פעם אחת גם כשכמה מכשירים פתוחים
    const { data, error } = await sb.from('user_badges').upsert(rows, { onConflict: 'user_id,badge', ignoreDuplicates: true }).select('badge');
    if (error) { progX = null; return []; }
    rows.forEach(r => progX.add(r.badge));
    const fresh = new Set((data || []).map(r => r.badge));
    return first || uid !== currentUserId ? [] : out.filter(x => !x.quiet && fresh.has(x.id));
}
// 🎉 החגיגות נשארות בלי הלשונית (בקשתה 2026-12-07: "להשאיר בלי הלשוניות וגם לומר אם רוצים לשתף עכשיו בקטן כי זה לא נשמר"):
// שורה קטנה מתחת לכפתורים - prog_share_now_note
// כמה חגיגות יחד - אחת אחרי השנייה; ואם פתוח עכשיו חלון אחר (חגיגת יעד, דקה של נשימה, עריכה, סיור) - אחרי שהוא נסגר
const progQueue = [];
let progQueueT = 0;
function progScreenBusy() {
    if (document.hidden || (typeof appTourActive !== 'undefined' && appTourActive)) return true;
    return [...document.querySelectorAll('.glass-ach-overlay, .apple-modal.open, [role="dialog"][aria-modal="true"]')].some(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
}
function progShow(o) {
    progQueue.push({ o, uid: currentUserId });
    progShowNext();
}
function progShowNext() {
    if (progQueueT || !progQueue.length) return;
    progQueueT = setTimeout(() => {
        progQueueT = 0;
        if (progQueue[0].uid !== currentUserId) progQueue.length = 0;
        else if (!progScreenBusy()) openGlassAchievement(progQueue.shift().o);
        progShowNext();
    }, 600);
}
function progCelebrateExtra(x) {
    progShow({
        eyebrow: t('nm_badge_new'), icon: '🏆', title: x.title, desc: x.desc,
        shareText: `🏅 ${x.title}\n${x.desc}`, file: 'not10-achievement.png', shareLabel: t('nm_share'), note: t('prog_share_now_note'),
    });
}
function progCelebrateBadge(b) {
    const n = (progEarned.get(b.k) || new Set()).size;
    // מה בדיוק קרה השבוע (בקשתה 2026-12-18: "וי אחד לפחות איפה? זה לא מובן") - לא רק שם התג
    const what = t(`prog_bd_${b.k}`).replace('{t}', b.target());
    progShow({
        eyebrow: t('nm_badge_new'), icon: '🏆', title: `${progBadgeName(b.k)} ×${n}`,
        desc: what,
        shareText: `🏅 ${progBadgeName(b.k)} ×${n}\n${what}`, file: 'not10-badge.png', shareLabel: t('nm_share'), note: t('prog_share_now_note'),
    });
}
function progCelebrateLevel(lvl, total) {
    const name = progLevelName(lvl - 1);
    progShow({
        eyebrow: t('ach_level_up'), icon: '🏆', title: name, desc: total === 1 ? t('prog_level_desc_one') : t('prog_level_desc').replace('{n}', total),
        shareText: `🏅 ${t('prog_level_share').replace('{name}', name).replace('{n}', total)}`, file: 'not10-level.png', shareLabel: t('nm_share'), note: t('prog_share_now_note'),
    });
}
// בדיקה ברקע (מ"היום שלי" ומהיעדים): תג השבוע שהושג עכשיו או דרגה חדשה - כרטיס הזכוכית עם הנצנצים
let progCheckedAt = 0;
let progChecking = false;
async function progBackgroundCheck(force) {
    if (!supabaseClient || !currentUserId) return;
    if (!force && Date.now() - progCheckedAt < 90000) return;
    if (progChecking) { if (force) progKick(); return; }
    progChecking = true;
    progCheckedAt = Date.now();
    try {
        const days = await progLoad(true);
        if (!days) return;
        const total = progTotal(days);
        const [freshBadges, lvl, extras] = await Promise.all([progSyncBadges(days, true), progSyncLevel(total, true), progExtras(days)]);
        if (lvl) progCelebrateLevel(lvl, total);
        freshBadges.forEach(f => progCelebrateBadge(f.b));
        extras.forEach(progCelebrateExtra);
    } catch (e) { console.warn('progress check', e); } finally { progChecking = false; }
}
// אחרי שמירה של ✓, אימון, ספר, מים… (כל בקשה לשרת עוברת ב-fetch של שומר הלחיצות ב-app.js) - בדיקה אחת, קצת אחרי שהאצבע נחה
const PROG_WRITE_RE = /\/rest\/v1\/(routine_item_checkins|routine_item_day_notes|vision_goal_checkins|vision_goal_milestones|vision_goals|habit_checkins|schedule_completions|sport_sessions|water_logs|new_me_checkins|books|good_things)(?:\?|$)/;
let progKickT = 0;
function progKick() {
    clearTimeout(progKickT);
    progKickT = setTimeout(() => progBackgroundCheck(true), 1800);
}
function progOnWrite(url, promise) {
    const m = PROG_WRITE_RE.exec(String(url || ''));
    if (!m) return;
    promise.then(r => { if (!r || !r.ok) return; progXDone.delete(m[1]); progKick(); }, () => {});
}

// ---------- מה שמחליפים ב-app.js ----------
// בלי לשונית ובלי השבב של הדרגה - רק החגיגות
renderAchChip = function () {};
checkLevelUp = function (force) { return progBackgroundCheck(force); };
// "שבוע של התמדה" החד-פעמי הישן - עכשיו תג שבועי שחוזר (week). כש"היום שלי" נטען: בדיקה שקטה, לכל היותר פעם ב-10 דקות
// (יום חופש שעבר, חודש שנגמר, שנה ביחד - דברים שלא תלויים ב-✓ של עכשיו)
checkPremiumWeekBadge = function () { if (Date.now() - progCheckedAt > 10 * 60 * 1000) setTimeout(() => progBackgroundCheck(), 3500); };
// "ההישגים שלי" (קישורים ישנים) - פותח את "היעדים שלי"
openAchievements = function () {
    if (typeof openGoalsVisionDrawer === 'function') openGoalsVisionDrawer();
};
