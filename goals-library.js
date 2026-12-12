// --- 📚 ספריית יעדים (לפי בקשה מפורשת: "מלא מלא קטגוריות... קטגוריה בתוך קטגוריה"): 13 נושאים, בכל
// נושא תחומים, ובכל תחום תוכניות מוכנות - תחנות / אתגר ימים / ספירה / משקל - כל אחת עם צעד קטן יומי.
// 2 התוכניות הראשונות בכל נושא בחינם (רק תחנות או אתגר ימים, שאינם פרימיום ממילא), הכול בפרימיום ⭐.
// מסך מלא מעל "היעדים שלי" (z-index 1950, ר' theme.css). הטקסטים: glib_* ב-i18n.js ---

// hue/sat - צבע הנושא (אריחים, כותרת, תגיות). category - הקטגוריה הקיימת של היעד שנוצר
const GLIB_TOPICS = [
    // 🌈 יעדים שבועיים (בקשתה 2026-12-02: "קטגוריה של מטרות \ יעדים שבועיים... שבוע שלם שאני רק אופטימית... ועוד 50 מטרות
    // קטנות ושיהיה הישגים קטנים לזה במקום הזה ממש חמוד"; הבחירה שלה: שביל של 7 אבנים, ו-50 היעדים כפי שאושרו). ראשון -
    // שיראו אותו מיד. כל יעד = אתגר של 7 ימים בלי משימות (הסימון היומי הוא היעד עצמו), ההישגים הקטנים - glibWeeklyBadges
    { id: 'weekly', icon: '🌈', hue: 290, sat: 58, category: 'personal', subs: [['wk_mind', '🌞'], ['wk_body', '💪'], ['wk_people', '💛'], ['wk_home', '🏡'], ['wk_joy', '🌸']] },
    { id: 'health', icon: '💪', hue: 150, sat: 62, category: 'health', subs: [['health_move', '🚶'], ['health_body', '🧘'], ['health_check', '🩺']] },
    // 🌿 "אוכל וגוף" (הבחירה שלה 37, 2026-12-12): "לרדת" ו"לעלות" התאחדו ל"שינוי במשקל, בקצב שלי" - הכיוון נקבע בתוך היעד
    { id: 'weight', icon: '🌿', hue: 38, sat: 70, category: 'health', subs: [['weight_change', '🌱'], ['weight_eat', '🥗']] },
    { id: 'arts', icon: '🎵', hue: 275, sat: 60, category: 'personal', subs: [['arts_play', '🎸'], ['arts_sing', '🎤'], ['arts_create', '🎨']] },
    { id: 'learning', icon: '📚', hue: 195, sat: 70, category: 'learning', subs: [['learn_exams', '📝'], ['learn_lang', '🗣️'], ['learn_read', '📖'], ['learn_skills', '🧠']] },
    { id: 'career', icon: '💼', hue: 220, sat: 22, category: 'career', subs: [['career_job', '🔎'], ['career_grow', '📈'], ['career_skills', '🧩']] },
    { id: 'money', icon: '💰', hue: 100, sat: 50, category: 'finance', subs: [['money_save', '🐷'], ['money_budget', '📊'], ['money_debt', '💳']] },
    { id: 'buy', icon: '🛍️', hue: 330, sat: 65, category: 'finance', subs: [['buy_big', '🚗'], ['buy_wants', '🎁'], ['buy_smart', '🛒']] },
    { id: 'mind', icon: '🧘', hue: 172, sat: 55, category: 'personal', subs: [['mind_calm', '🌬️'], ['mind_screen', '📵'], ['mind_thanks', '🙏'], ['mind_conf', '🦋']] },
    { id: 'family', icon: '❤️', hue: 355, sat: 60, category: 'relationships', subs: [['family_time', '👨‍👩‍👧'], ['family_couple', '💑'], ['family_friends', '🤝']] },
    // 🤝 חברים וקרבה (לפי בקשה מפורשת, 2026-10-20: "להוסיף למצוא חברים או משהו יותר נעים ביעדים - שיהיה קטגוריה גם על זה").
    // book: כרטיס ספר מומלץ בנושא ובתוכניות שלו (נגיעה מוסיפה אותו לפינת הקריאה)
    { id: 'friends', icon: '🤝', hue: 42, sat: 72, category: 'relationships', book: true, subs: [['friends_new', '🌱'], ['friends_close', '💛'], ['friends_warm', '😊']] },
    { id: 'home', icon: '🏠', hue: 28, sat: 38, category: 'personal', subs: [['home_tidy', '🧹'], ['home_projects', '🛠️'], ['home_routine', '🗓️']] },
    { id: 'travel', icon: '✈️', hue: 222, sat: 65, category: 'travel', subs: [['travel_trips', '🧳'], ['travel_exp', '🌟']] },
    { id: 'habits', icon: '🌱', hue: 85, sat: 55, category: 'personal', subs: [['habits_morning', '🌅'], ['habits_quit', '🚭'], ['habits_kids', '🧒'], ['habits_daily', '📆']] },
];

// track: steps (stations=N תחנות, weeks=משך) / days (days=כמה ימים, tasks=N משימות יומיות) /
// number (target + unit) / weight (🌿 גוף ובריאות - מה מודדים ולאן אישי, אז נפתח חלון היעד; בלי צעד יומי).
// minutes - תגית "X דק׳ ביום". freq: 'weekly' - הצעד הקטן פעם בשבוע. kids: 'for' / 'with'.
// הסדר בתוך נושא קובע מה בחינם (2 הראשונות מסוג תחנות/ימים)
const GLIB_TEMPLATES = [
    // 🌈 50 היעדים השבועיים (שבוע = 7 ימים, הסימון היומי הוא היעד עצמו)
    ...[
        ['wk_mind', [['optimism', '🌞'], ['yes', '👍'], ['no_complain', '🤐'], ['smile', '😊'], ['thanks', '🙏'], ['kind_self', '💗'], ['patience', '🐢'], ['now', '⚡'], ['curious', '🔍'], ['brave', '🦁']]],
        ['wk_body', [['workout_smile', '🏋️'], ['water', '💧'], ['walk', '🚶'], ['sleep', '😴'], ['stretch', '🤸'], ['no_sweet', '🍬'], ['veggies', '🥦'], ['stairs', '🪜'], ['slow_eat', '🍽️'], ['posture', '🧍']]],
        ['wk_people', [['compliment', '💐'], ['listen', '👂'], ['how_are_you', '💬'], ['good_message', '📱'], ['family_time', '👨‍👩‍👧'], ['good_deed', '💝'], ['no_gossip', '🤫'], ['let_go', '🕊️'], ['no_phone_talk', '📵'], ['thank_aloud', '🗣️']]],
        ['wk_home', [['bed', '🛏️'], ['tidy10', '🧺'], ['sink', '🧽'], ['plan_tomorrow', '📝'], ['no_snooze', '⏰'], ['no_screen_bed', '🌙'], ['morning_no_phone', '🌅'], ['important_first', '🎯'], ['no_extra_buy', '🛍️'], ['log_spend', '🧾']]],
        ['wk_joy', [['feel_good', '🌷'], ['song', '🎶'], ['read10', '📖'], ['outside', '🌳'], ['breathe', '🌬️'], ['journal', '📓'], ['new_thing', '🌟'], ['laugh', '😂'], ['kind_no', '🛡️'], ['cook_self', '🍲']]],
    ].flatMap(([sub, list]) => list.map(([id, icon]) => ({ id: 'wk_' + id, sub, icon, track: 'days', days: 7, tasks: 0, week: true }))),
    { id: 'walk_daily', sub: 'health_move', icon: '🚶', track: 'days', days: 30, tasks: 1, minutes: 20, at: [18] },
    { id: 'run_5k', sub: 'health_move', icon: '🏃', track: 'steps', weeks: 8, stations: 4, minutes: 10, at: [18] },
    // 🌿 התחלה רגועה (לפי בקשה מפורשת, 2026-12-02: "3 הליכות של לפחות חצי שעה - 45 דק לבחירה, אם אפשר יוגה ואימון כח אחד בשבוע"):
    // בונים בהדרגה - קודם 3 הליכות בשבוע, אחר כך גם יוגה, ואז גם אימון כוח. pick = כמה דקות כל הליכה ({min} בטקסטים)
    { id: 'calm_start', sub: 'health_move', icon: '🌿', track: 'steps', weeks: 6, stations: 3, pick: [30, 45], freq: 'weekly' },
    { id: 'home_workout', sub: 'health_move', icon: '🏋️', track: 'steps', weeks: 6, stations: 3, minutes: 10 },
    { id: 'stretch', sub: 'health_body', icon: '🤸', track: 'days', days: 21, tasks: 1, minutes: 5 },
    { id: 'sleep_better', sub: 'health_body', icon: '😴', track: 'steps', weeks: 4, stations: 3, at: [22] },
    { id: 'water', sub: 'health_body', icon: '💧', track: 'days', days: 30, tasks: 1 },
    { id: 'checkups', sub: 'health_check', icon: '🩺', track: 'steps', weeks: 8, stations: 3 },

    // 🌿 "שינוי במשקל, בקצב שלי" ראשון בנושא (במקום "לרדת" ו"לעלות", הבחירה שלה 37) - בתוך היעד בוחרים מה למדוד
    // (משקל / היקף / איך מרגישים / אחר) ולאן; בכל מקום רואים רק כמה אחוז מהשביל
    { id: 'body_change', sub: 'weight_change', icon: '🌱', track: 'weight' },
    { id: 'less_sugar', sub: 'weight_change', icon: '🍬', track: 'days', days: 21, tasks: 2 },
    { id: 'more_veggies', sub: 'weight_eat', icon: '🥦', track: 'days', days: 30, tasks: 1 },
    { id: 'regular_meals', sub: 'weight_change', icon: '🍽️', track: 'days', days: 21, tasks: 3, at: [8, 13, 19] },
    { id: 'cook_home', sub: 'weight_eat', icon: '🍲', track: 'steps', weeks: 6, stations: 3 },
    // 🌿 לאכול לאט ובהתבוננות, במקום נעים (בקשה מפורשת 2026-12-01) - reflect: בכל ערב "איך היה?" (✓ / בסדר / קשה + מה יכול לעזור)
    { id: 'mindful_eating', sub: 'weight_eat', icon: '🌿', track: 'days', days: 21, tasks: 1, at: [20], reflect: true },

    { id: 'guitar', sub: 'arts_play', icon: '🎸', track: 'steps', weeks: 8, stations: 4, minutes: 15 },
    { id: 'piano', sub: 'arts_play', icon: '🎹', track: 'steps', weeks: 10, stations: 4, minutes: 15 },
    { id: 'drums', sub: 'arts_play', icon: '🥁', track: 'steps', weeks: 8, stations: 3, minutes: 10 },
    { id: 'old_instrument', sub: 'arts_play', icon: '🎻', track: 'days', days: 30, tasks: 1, minutes: 10 },
    { id: 'singing', sub: 'arts_sing', icon: '🎤', track: 'steps', weeks: 6, stations: 3, minutes: 5 },
    { id: 'draw_daily', sub: 'arts_create', icon: '🎨', track: 'days', days: 30, tasks: 1, minutes: 10 },
    { id: 'write_story', sub: 'arts_create', icon: '✍️', track: 'steps', weeks: 6, stations: 4 },
    { id: 'photos', sub: 'arts_create', icon: '📷', track: 'steps', weeks: 4, stations: 3 },

    { id: 'exam_prep', sub: 'learn_exams', icon: '📝', track: 'steps', weeks: 4, stations: 4, minutes: 25 },
    { id: 'driving_theory', sub: 'learn_exams', icon: '🚗', track: 'steps', weeks: 3, stations: 3 },
    { id: 'language', sub: 'learn_lang', icon: '🗣️', track: 'steps', weeks: 12, stations: 4, minutes: 10 },
    { id: 'vocabulary', sub: 'learn_lang', icon: '🔤', track: 'number', target: 300, unit: 'words' },
    { id: 'read_books', sub: 'learn_read', icon: '📚', track: 'number', target: 12, unit: 'books' },
    { id: 'read_kids', sub: 'learn_read', icon: '📖', track: 'days', days: 30, tasks: 1, kids: 'with', at: [20] },
    { id: 'online_course', sub: 'learn_skills', icon: '💻', track: 'steps', weeks: 6, stations: 3 },
    { id: 'typing', sub: 'learn_skills', icon: '⌨️', track: 'steps', weeks: 4, stations: 3, minutes: 10 },

    { id: 'new_job', sub: 'career_job', icon: '🔎', track: 'steps', weeks: 8, stations: 4 },
    { id: 'interview', sub: 'career_job', icon: '🎙️', track: 'steps', weeks: 2, stations: 3 },
    { id: 'raise', sub: 'career_grow', icon: '📈', track: 'steps', weeks: 4, stations: 3 },
    { id: 'side_business', sub: 'career_grow', icon: '🚀', track: 'steps', weeks: 12, stations: 4, minutes: 30 },
    { id: 'pro_skill', sub: 'career_skills', icon: '🧩', track: 'steps', weeks: 8, stations: 3, minutes: 20 },
    { id: 'portfolio', sub: 'career_skills', icon: '🗂️', track: 'steps', weeks: 6, stations: 3 },

    { id: 'emergency_fund', sub: 'money_save', icon: '🛟', track: 'steps', weeks: 24, stations: 4 },
    { id: 'save_trip', sub: 'money_save', icon: '🏝️', track: 'steps', weeks: 16, stations: 4 },
    { id: 'track_expenses', sub: 'money_budget', icon: '🧾', track: 'days', days: 30, tasks: 1 },
    { id: 'cut_expense', sub: 'money_budget', icon: '✂️', track: 'steps', weeks: 3, stations: 3 },
    // 💳 לצאת מהמינוס (לפי בקשה מפורשת, 2026-11-08: "ולהוסיף לצאת מהמינוס")
    { id: 'out_of_minus', sub: 'money_debt', icon: '🏦', track: 'steps', weeks: 12, stations: 4 },
    { id: 'pay_debt', sub: 'money_debt', icon: '💳', track: 'steps', weeks: 24, stations: 4 },

    { id: 'buy_car', sub: 'buy_big', icon: '🚗', track: 'steps', weeks: 24, stations: 4 },
    { id: 'save_home', sub: 'buy_big', icon: '🏡', track: 'steps', weeks: 52, stations: 4 },
    { id: 'buy_gadget', sub: 'buy_wants', icon: '💻', track: 'steps', weeks: 8, stations: 3 },
    { id: 'wishes', sub: 'buy_wants', icon: '🎁', track: 'number', target: 5, unit: 'wishes', freq: 'weekly' },
    { id: 'smart_shopping', sub: 'buy_smart', icon: '🛒', track: 'days', days: 30, tasks: 1 },

    { id: 'meditate', sub: 'mind_calm', icon: '🧘', track: 'days', days: 30, tasks: 1, minutes: 5 },
    { id: 'breathing', sub: 'mind_calm', icon: '🌬️', track: 'days', days: 21, tasks: 1 },
    { id: 'less_phone', sub: 'mind_screen', icon: '📵', track: 'steps', weeks: 4, stations: 3 },
    { id: 'gratitude', sub: 'mind_thanks', icon: '🙏', track: 'days', days: 30, tasks: 1 },
    { id: 'kindness', sub: 'mind_thanks', icon: '💝', track: 'days', days: 30, tasks: 1 },
    { id: 'confidence', sub: 'mind_conf', icon: '🦋', track: 'steps', weeks: 6, stations: 3 },

    { id: 'kid_time', sub: 'family_time', icon: '🤗', track: 'days', days: 30, tasks: 1, minutes: 15, kids: 'with', at: [17] },
    { id: 'talk_more', sub: 'family_couple', icon: '💬', track: 'days', days: 21, tasks: 1, minutes: 10 },
    { id: 'family_evening', sub: 'family_time', icon: '🎲', track: 'number', target: 12, unit: 'evenings', freq: 'weekly' },
    { id: 'date_night', sub: 'family_couple', icon: '💑', track: 'number', target: 6, unit: 'dates', freq: 'weekly' },
    { id: 'call_friend', sub: 'family_friends', icon: '📞', track: 'number', target: 12, unit: 'calls', freq: 'weekly' },

    { id: 'new_friends', sub: 'friends_new', icon: '🌱', track: 'steps', weeks: 8, stations: 4 },
    { id: 'listen_more', sub: 'friends_warm', icon: '👂', track: 'days', days: 21, tasks: 1 },
    { id: 'reconnect', sub: 'friends_close', icon: '💌', track: 'steps', weeks: 4, stations: 3 },
    { id: 'friends_meetups', sub: 'friends_close', icon: '🏡', track: 'number', target: 6, unit: 'meetups', freq: 'weekly' },
    { id: 'warm_words', sub: 'friends_warm', icon: '💬', track: 'days', days: 21, tasks: 1 },
    { id: 'smile_hello', sub: 'friends_warm', icon: '😊', track: 'days', days: 21, tasks: 1 },

    { id: 'declutter', sub: 'home_tidy', icon: '📦', track: 'steps', weeks: 8, stations: 4 },
    { id: 'daily_tidy', sub: 'home_tidy', icon: '🧺', track: 'days', days: 30, tasks: 1, minutes: 10 },
    { id: 'refresh_room', sub: 'home_projects', icon: '🖌️', track: 'steps', weeks: 4, stations: 3 },
    { id: 'plants', sub: 'home_projects', icon: '🪴', track: 'steps', weeks: 6, stations: 3 },
    { id: 'share_chores', sub: 'home_routine', icon: '🗂️', track: 'steps', weeks: 3, stations: 3, kids: 'with' },

    { id: 'family_trip', sub: 'travel_trips', icon: '🧳', track: 'steps', weeks: 8, stations: 4 },
    { id: 'weekend_away', sub: 'travel_trips', icon: '🏕️', track: 'steps', weeks: 3, stations: 3 },
    { id: 'new_things', sub: 'travel_exp', icon: '🌟', track: 'number', target: 12, unit: 'new_things', freq: 'weekly' },
    { id: 'explore_area', sub: 'travel_exp', icon: '🗺️', track: 'number', target: 10, unit: 'places', freq: 'weekly' },

    { id: 'wake_early', sub: 'habits_morning', icon: '⏰', track: 'steps', weeks: 4, stations: 3, at: [7] },
    { id: 'make_bed', sub: 'habits_morning', icon: '🛏️', track: 'days', days: 21, tasks: 1, at: [8] },
    { id: 'quit_smoking', sub: 'habits_quit', icon: '🚭', track: 'steps', weeks: 8, stations: 4 },
    { id: 'less_coffee', sub: 'habits_quit', icon: '☕', track: 'days', days: 21, tasks: 1 },
    { id: 'kids_teeth', sub: 'habits_kids', icon: '🪥', track: 'days', days: 21, tasks: 2, kids: 'for', at: [8, 20] },
    { id: 'kids_room', sub: 'habits_kids', icon: '🧸', track: 'days', days: 21, tasks: 1, kids: 'for', at: [19] },
    { id: 'one_line', sub: 'habits_daily', icon: '📓', track: 'days', days: 30, tasks: 1 },
];

const GLIB_SUB_TOPIC = {};
GLIB_TOPICS.forEach(tp => tp.subs.forEach(([sub]) => { GLIB_SUB_TOPIC[sub] = tp.id; }));
GLIB_TEMPLATES.forEach(tpl => { tpl.topic = GLIB_SUB_TOPIC[tpl.sub]; });

let glibState = { view: 'home', topic: null, sub: null, tpl: null, query: '', from: 'home', routineOn: true, routinePlan: null };

function glibTopic(id) { return GLIB_TOPICS.find(tp => tp.id === id) || null; }
function glibTopicTemplates(topicId) { return GLIB_TEMPLATES.filter(tpl => tpl.topic === topicId); }
// 2 התוכניות הראשונות בכל נושא שאינן מספר/משקל (שהם ממילא חלק מפרימיום) - בחינם
function glibIsFree(tpl) {
    if (tpl.track === 'number' || tpl.track === 'weight') return false;
    return glibTopicTemplates(tpl.topic).filter(x => x.track === 'steps' || x.track === 'days').slice(0, 2).includes(tpl);
}
function glibCanUse(tpl) { return isPremiumUser || glibIsFree(tpl); }
function glibEsc(s) { return escapeHtmlForReport(s == null ? '' : String(s)); }
function glibHueStyle(tp) { return `--h: ${tp.hue}; --s: ${tp.sat}%;`; }
function glibRange(n) { return Array.from({ length: n || 0 }, (_, i) => i + 1); }
// תוכנית עם בחירה (pick, למשל 30 / 45 דקות להליכה) - מה שנבחר בדף התוכנית, ובהתחלה הראשון
function glibPickMin(tpl) { return tpl.pick ? (tpl.pick.includes(glibState && glibState.pickMin) ? glibState.pickMin : tpl.pick[0]) : null; }
function glibFill(tpl, s) { return tpl.pick ? String(s).replace(/\{min\}/g, glibPickMin(tpl)) : s; }
function glibStationTitles(tpl) {
    if (tpl.track === 'steps') return glibRange(tpl.stations).map(i => glibFill(tpl, t(`glib_tpl_${tpl.id}_s${i}`)));
    if (tpl.track === 'days') return glibRange(tpl.tasks).map(i => glibFill(tpl, t(`glib_tpl_${tpl.id}_t${i}`)));
    return [];
}
// 🌿 ביעד גוף ובריאות אין צעד יומי מוכן - התזכורת כבויה עד שמדליקים אותה, ואז פעם בשבוע (הבחירה שלה 38)
function glibDailyText(tpl) { return tpl.track === 'days' || tpl.track === 'weight' ? null : glibFill(tpl, t(`glib_tpl_${tpl.id}_daily`)); }

// התגיות של תוכנית: משך / אתגר ימים / ספירה / משקל, דקות ביום, מספר תחנות, לילדים, פרימיום
function glibTagsHtml(tpl, withPremium) {
    const tags = [];
    if (tpl.track === 'steps') tags.push(['is-accent', t('glib_tag_weeks').replace('{n}', tpl.weeks)]);
    if (tpl.track === 'days') tags.push(['is-accent', t('glib_tag_challenge').replace('{n}', tpl.days)]);
    if (tpl.track === 'number') tags.push(['is-accent', t('glib_tag_count').replace('{n}', tpl.target.toLocaleString(currentLang))]);
    if (tpl.track === 'weight') tags.push(['is-accent', t('glib_tag_weight')]);
    if (tpl.minutes) tags.push(['', t('glib_tag_minutes').replace('{n}', tpl.minutes)]);
    if (tpl.track === 'steps') tags.push(['', t('glib_tag_stations').replace('{n}', tpl.stations)]);
    if (tpl.kids === 'for') tags.push(['is-kids', t('glib_tag_kids')]);
    if (tpl.kids === 'with') tags.push(['is-kids', t('glib_tag_with_kids')]);
    if (withPremium && !glibCanUse(tpl)) tags.push(['is-premium', t('glib_premium')]);
    return `<span class="glib-tags">${tags.map(([cls, txt]) => `<span class="glib-tag ${cls}">${glibEsc(txt)}</span>`).join('')}</span>`;
}

function openGoalsLibrary(topicId) {
    const view = document.getElementById('goals-library');
    if (!view) return;
    glibState = { view: topicId ? 'topic' : 'home', topic: topicId || null, sub: null, tpl: null, query: '', from: 'home', routineOn: true, routinePlan: null };
    view.classList.add('open');
    view.setAttribute('aria-hidden', 'false');
    renderGoalsLibrary();
}
function closeGoalsLibrary() {
    const view = document.getElementById('goals-library');
    if (!view) return;
    view.classList.remove('open');
    view.setAttribute('aria-hidden', 'true');
}
function isGoalsLibraryOpen() {
    const view = document.getElementById('goals-library');
    return !!(view && view.classList.contains('open'));
}
function glibGo(view, patch = {}) {
    glibState = { ...glibState, ...patch, view };
    renderGoalsLibrary();
    const scroll = document.getElementById('glib-scroll');
    if (scroll) scroll.scrollTop = 0;
}
function glibBack() {
    if (glibState.view === 'template') glibGo(glibState.from === 'topic' ? 'topic' : 'home');
    else if (glibState.view === 'topic') glibGo('home', { topic: null, sub: null });
    else closeGoalsLibrary();
}

function renderGoalsLibrary() {
    const scroll = document.getElementById('glib-scroll');
    if (!scroll) return;
    scroll.innerHTML = '';
    if (glibState.view === 'template' && glibState.tpl) scroll.appendChild(glibBuildTemplatePage(glibState.tpl));
    else if (glibState.view === 'topic' && glibTopic(glibState.topic)) scroll.appendChild(glibBuildTopicPage(glibTopic(glibState.topic)));
    else scroll.appendChild(glibBuildHomePage());
}

function glibBackButton(label) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gv-icon-btn glib-back';
    btn.title = label;
    btn.setAttribute('aria-label', label);
    btn.innerHTML = '<svg class="gv-back-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg>';
    btn.onclick = glibBack;
    return btn;
}

// 🟣 האייקונים של הספרייה (בקשתה 2026-12-03: "כן באותו סגנון"): כל אימוג'י של נושא, תחום, תוכנית והישג קטן מצויר
// בזכוכית הסגולה של "היעדים שלי" (GOAL_GLYPHS ב-app.js) - וכך גם יעד שנוצר מהספרייה מקבל את הציור שלו ב"היעדים שלי"
Object.assign(GOAL_GLYPHS, {
    '🌈': ['A', '<path class="gf" d="M2.5 18a9.5 9.5 0 0 1 19 0h-4a5.5 5.5 0 0 0-11 0z"/><path class="gl" d="M4.5 18a7.5 7.5 0 0 1 15 0"/><path class="gs" d="M5.2 13.6a8 8 0 0 1 3-3.4"/>'],
    '🎵': ['A', '<path class="gl" d="M9.5 17V6l10-2.5v11"/><path class="gf" d="M9.5 6l10-2.5v3.3l-10 2.5z"/><ellipse class="gf" cx="6.8" cy="17.3" rx="2.9" ry="2.3"/><ellipse class="gf" cx="16.8" cy="14.8" rx="2.9" ry="2.3"/>'],
    '🛍': ['A', '<path class="gf" d="M4.5 8.5h15l-1 12h-13z"/><path class="gl" d="M8.5 11V7a3.5 3.5 0 0 1 7 0v4"/><path class="gs" d="M7 11.5v5"/>'],
    '🤝': ['A', '<path class="gf" d="M2.5 9.5 6 8l4.5 1.5 3-1.5 4.5 1 3.5 1.5v4.5l-3 .3-4.6 4.1a1.6 1.6 0 0 1-2.2 0L5.6 14.6l-3.1-.6z"/><path class="gl" d="M13.5 8 9 12a1.3 1.3 0 0 0 1.8 1.9l2.9-2.4 4.4 4M12.4 17.3l-1.6-1.6M14.6 15.8l-1.7-1.7"/>'],
    '🚶': ['A', '<circle class="gf" cx="13.5" cy="4.6" r="2.3"/><path class="gf" d="M11.5 8.2h2.6a1.4 1.4 0 0 1 1.4 1.6l-.8 5.2h-4.3l-.3-5.1a1.6 1.6 0 0 1 1.4-1.7z"/><path class="gl" d="M10.6 15l-2.6 5.8M14.4 15l1.6 5.8M11 9.6 8 12.6M15.4 10.2l2.6 2.3"/>'],
    '🌿': ['A', '<path class="gl" d="M5 20.5C8 15 12 9.5 19.5 4"/><path class="gf" d="M9.8 13.2C8.2 10.3 8.8 7.6 11.3 6c1.5 2.8.9 5.5-1.5 7.2z"/><path class="gf" d="M13.6 9.6c.2-3 2-5.1 5-5.4-.1 3-2 5-5 5.4z"/><path class="gf" d="M9.4 14.8c3-.6 5.6.4 6.7 3-2.9.6-5.4-.4-6.7-3z"/><path class="gf" d="M6.6 18.2c-2.8-.8-4.3-3-4-5.8 2.7.8 4.2 3 4 5.8z"/>'],
    '🏋': ['A', '<rect class="gf" x="2.5" y="8.5" width="3" height="7" rx="1"/><rect class="gf" x="5.5" y="6.5" width="3" height="11" rx="1"/><rect class="gf" x="15.5" y="6.5" width="3" height="11" rx="1"/><rect class="gf" x="18.5" y="8.5" width="3" height="7" rx="1"/><path class="gl" d="M8.5 12h7"/>'],
    '🤸': ['A', '<circle class="gf" cx="12" cy="4.4" r="2.2"/><path class="gf" d="M10.3 8.3h3.4l.8 6.7h-5z"/><path class="gl" d="M10.3 8.6 5.5 5.5M13.7 8.6l4.8-3.1M10.2 15l-4 5.5M13.8 15l4 5.5"/>'],
    '🩺': ['A', '<path class="gl" d="M5.5 3.5v5a4.5 4.5 0 0 0 9 0v-5M10 13v2.5a4.5 4.5 0 0 0 9 0V13"/><circle class="gf" cx="19" cy="10.8" r="2.4"/><circle class="gf" cx="5.5" cy="3.5" r="1.1"/><circle class="gf" cx="14.5" cy="3.5" r="1.1"/>'],
    '🍬': ['A', '<path class="gf" d="M7.6 9.6 3 6.5v11l4.6-3.1z"/><path class="gf" d="M16.4 9.6 21 6.5v11l-4.6-3.1z"/><circle class="gf" cx="12" cy="12" r="5"/><path class="gl" d="M9.6 8.2 13 16.4M12.6 7.2l2.8 6.4"/>'],
    '🥦': ['A', '<path class="gf" d="M10.2 13.5h3.6l-.7 7h-2.2z"/><circle class="gf" cx="7.6" cy="10.2" r="3.3"/><circle class="gf" cx="16.4" cy="10.2" r="3.3"/><circle class="gf" cx="12" cy="7.4" r="3.8"/><path class="gs" d="M10.4 5.6a2.2 2.2 0 0 1 1.6-.6"/>'],
    '🍽': ['A', '<circle class="gf" cx="12" cy="12.5" r="6.2"/><circle class="gl" cx="12" cy="12.5" r="3.6"/><path class="gl" d="M2.6 4v4.5a1.2 1.2 0 0 0 2.4 0V4M3.8 9.8V20M21.4 4c-1.2 1.4-1.8 3.6-1.8 6.5h1.8V20"/>'],
    '🍲': ['A', '<path class="gf" d="M3.5 11h17v4a5 5 0 0 1-5 5h-7a5 5 0 0 1-5-5z"/><path class="gl" d="M2 11h20M8.5 4.2c-.8 1 .8 1.9 0 3M12 3.5c-.8 1 .8 1.9 0 3M15.5 4.2c-.8 1 .8 1.9 0 3"/><path class="gs" d="M6.2 13.5v2"/>'],
    '🥁': ['A', '<path class="gf" d="M4 10v6.5c0 1.7 3.6 3 8 3s8-1.3 8-3V10"/><ellipse class="gf" cx="12" cy="10" rx="8" ry="3"/><path class="gl" d="M8 12.8v6.3M16 12.8v6.3M12 13v6.5M3.5 3.5l7 5.5M20.5 3.5l-7 5.5"/>'],
    '🎻': ['A', '<path class="gf" d="M12 9c-2 0-3.4 1-3.4 2.6 0 1.1 1 1.6 1 2.4s-1.7 1.3-1.7 3C7.9 19.4 9.7 21 12 21s4.1-1.6 4.1-4c0-1.7-1.7-2.2-1.7-3s1-1.3 1-2.4C15.4 10 14 9 12 9z"/><path class="gl" d="M12 9V3.2M10.8 3.4h2.4M10.6 13.6v1.6M13.4 13.6v1.6M12 11v7.6M10.5 18.6h3"/>'],
    '🎤': ['A', '<path class="gf" d="M12.2 11.2 4.6 19.6a1.4 1.4 0 0 1-2-2l8.2-7.8z"/><circle class="gf" cx="15.6" cy="8.2" r="4.8"/><path class="gl" d="M12.4 4.8l6.6 6.6"/><path class="gs" d="M13.4 5.6a3 3 0 0 1 2.2-.8"/>'],
    '📷': ['A', '<path class="gf" d="M8 7.5 9.6 5h4.8L16 7.5h3.5a1.8 1.8 0 0 1 1.8 1.8v8.9a1.8 1.8 0 0 1-1.8 1.8h-15a1.8 1.8 0 0 1-1.8-1.8V9.3a1.8 1.8 0 0 1 1.8-1.8z"/><circle class="gl" cx="12" cy="13.3" r="3.6"/><path class="gs" d="M10.6 12a1.8 1.8 0 0 1 1.4-.6"/><path class="gl" d="M18 10.3h.01"/>'],
    '📝': ['A', '<path class="gf" d="M5 3.5h9.5l4 4v13H5z"/><path class="gl" d="M14.5 3.5v4h4M8 11h7M8 14h7M8 17h4.5"/>'],
    '🚗': ['A', '<path class="gf" d="M3 16.5v-4l2-4.6A2 2 0 0 1 6.8 6.7h10.4a2 2 0 0 1 1.8 1.2l2 4.6v4z"/><path class="gl" d="M5 11.8h14M3 16.5h18"/><circle class="gf" cx="7.2" cy="17" r="2.1"/><circle class="gf" cx="16.8" cy="17" r="2.1"/><path class="gs" d="M7 9.8l.6-1.3"/>'],
    '🔤': ['A', '<rect class="gf" x="2.5" y="4.5" width="19" height="15" rx="3"/><path class="gl" d="M5.5 16l3-8 3 8M6.6 13.4h3.8M14 8v8M14 13.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0"/>'],
    '💻': ['A', '<rect class="gf" x="4.5" y="4.5" width="15" height="11" rx="1.6"/><path class="gf" d="M2.5 17h19l-1.4 2.6H3.9z"/><path class="gs" d="M6.6 7v3"/>'],
    '⌨': ['A', '<rect class="gf" x="2.5" y="6.5" width="19" height="11" rx="2"/><path class="gl" d="M6 10h.01M9.3 10h.01M12.6 10h.01M15.9 10h.01M18 10h.01M6 13h.01M18 13h.01M9 14.5h6"/>'],
    '🔎': ['A', '<circle class="gf" cx="10.5" cy="10.5" r="6.2"/><path class="gl" d="M15 15l5.5 5.5"/><path class="gs" d="M7.6 9a3.3 3.3 0 0 1 2.3-2.2"/>'],
    '🎙': ['A', '<rect class="gf" x="8.5" y="2.8" width="7" height="11" rx="3.5"/><path class="gl" d="M5.8 10.8a6.2 6.2 0 0 0 12.4 0M12 17v4M8.5 21h7M8.5 7h2M8.5 9.5h2"/><path class="gs" d="M13.8 5.2v2.6"/>'],
    '📈': ['A', '<path class="gf" d="M6.5 15.5l4-4 3 3 5.5-6.5V19.5H6.5z"/><path class="gl" d="M3.5 3.5v16h17M6.5 15.5l4-4 3 3 5.5-6.5M15.5 8h3.5v3.5"/>'],
    '🚀': ['A', '<path class="gf" d="M12 2.5c3 2.2 4.4 5.6 4.4 9.6l-1.4 4H9l-1.4-4c0-4 1.4-7.4 4.4-9.6z"/><path class="gf" d="M7.6 12.2 4.8 15v3.2L9 16.1zM16.4 12.2l2.8 2.8v3.2L15 16.1z"/><circle class="gl" cx="12" cy="9" r="1.7"/><path class="gl" d="M10.3 18.5 12 21.5l1.7-3"/>'],
    '🧩': ['A', '<path class="gf" d="M4 7h4a2.2 2.2 0 1 1 4.4 0H17v4a2.2 2.2 0 1 1 0 4.4V20h-4.4a2.2 2.2 0 1 0-4.4 0H4z"/><path class="gs" d="M6 9.5v3"/>'],
    '🗂': ['A', '<path class="gl" d="M5 7V5.5h5l1.5 1.5"/><path class="gf" d="M3 8.5h6.5l1.5 2H21v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/><path class="gl" d="M3 13h18"/>'],
    '🛟': ['A', '<path class="gf" fill-rule="evenodd" d="M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17zm0 4.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/><path class="gl" d="M12 3.5V8M12 16v4.5M3.5 12H8M16 12h4.5"/>'],
    '🏝': ['A', '<path class="gf" d="M2.5 20c2-3 5.4-4.3 9.5-4.3s7.5 1.3 9.5 4.3z"/><path class="gl" d="M12.5 15.8c0-3.4-.7-6.3-2.4-8.8"/><path class="gf" d="M10 7c-1.7-2.3-4.5-3-6.8-1.6 2.5.4 4.6.9 6.8 1.6z"/><path class="gf" d="M10.1 7c.9-2.7 3.5-4.1 6.4-3.4-2.3 1.2-4.4 2.2-6.4 3.4z"/><path class="gf" d="M10 7c2.8-.6 5.4.6 6.5 3.2-2.4-1.1-4.5-2.2-6.5-3.2z"/>'],
    '🧾': ['A', '<path class="gf" d="M6 3h12v18l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3L6 21z"/><path class="gl" d="M9 8h6M9 11.5h6M9 15h3.5"/>'],
    '✂': ['A', '<circle class="gf" cx="6.3" cy="6.8" r="2.6"/><circle class="gf" cx="6.3" cy="17.2" r="2.6"/><path class="gl" d="M8.5 8.3 20.5 17M8.5 15.7 20.5 7"/>'],
    '🏦': ['A', '<path class="gf" d="M3 9.2 12 4l9 5.2z"/><path class="gl" d="M6 11.5v5.5M10 11.5v5.5M14 11.5v5.5M18 11.5v5.5"/><rect class="gf" x="3" y="18" width="18" height="2.6" rx=".8"/>'],
    '💳': ['A', '<rect class="gf" x="2.5" y="5.5" width="19" height="13" rx="2.2"/><path class="gl" d="M2.5 9.5h19M6 14.5h4"/><path class="gs" d="M4.5 12v-.5"/>'],
    '🏡': ['A', '<path class="gf" d="M2.5 11.8 9 6.3l6.5 5.5V20h-13z"/><path class="gl" d="M7.4 20v-4h3.2v4M1.5 20h21M19 14.3V20"/><circle class="gf" cx="19" cy="11.3" r="3"/>'],
    '🎁': ['A', '<rect class="gf" x="4" y="10.5" width="16" height="10" rx="1.2"/><rect class="gf" x="3" y="7" width="18" height="3.5" rx="1"/><path class="gl" d="M12 7v13.5M12 7C11 4.5 7.5 3.5 7.5 5.7S10 7 12 7zM12 7c1-2.5 4.5-3.5 4.5-1.3S14 7 12 7z"/>'],
    '🌬': ['A', '<path class="gf" d="M5.3 11.5a2.9 2.9 0 0 1 .3-5.8 3.9 3.9 0 0 1 7.3 1.1 2.4 2.4 0 0 1-.3 4.7z"/><path class="gl" d="M3 15h12a2.5 2.5 0 1 0-2.5-2.5M3 18.5h15a2.5 2.5 0 1 1-2.5 2.5M15.5 11h3.5a2 2 0 1 0-2-2"/>'],
    '📵': ['A', '<rect class="gf" x="7" y="3" width="10" height="18" rx="2.2"/><path class="gl" d="M10.5 5.5h3M3.5 3.5l17 17"/>'],
    '🙏': ['A', '<path class="gf" d="M11.6 4.2c-.9.2-1.4 1-1.6 2L8.8 13l-3.3 3.7 2.6 3.3 3.5-3.6z"/><path class="gf" d="M12.4 4.2c.9.2 1.4 1 1.6 2l1.2 6.8 3.3 3.7-2.6 3.3-3.5-3.6z"/><path class="gl" d="M12 5v11"/>'],
    '💝': ['A', '<path class="gf" d="M12 20.5s-7.5-4.6-7.5-10.3A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.8c0 5.7-7.5 10.3-7.5 10.3z"/><path class="gl" d="M12 7.4v13M4.6 12.2h14.8M12 7.4C11 5.4 8.4 4.8 8.4 6.4s2.3 1 3.6 1zM12 7.4c1-2 3.6-2.6 3.6-1S13.3 7.4 12 7.4z"/>'],
    '🦋': ['A', '<path class="gf" d="M11.5 11.5C9.5 7.5 5.5 5 3.8 6.3 2.5 8.5 4.6 12 11.5 11.5z"/><path class="gf" d="M12.5 11.5c2-4 6-6.5 7.7-5.2 1.3 2.2-.8 5.7-7.7 5.2z"/><path class="gf" d="M11.5 12.5c-4 0-6.4 2.3-5.4 4.3 1.3 1.6 4.2.4 5.4-4.3z"/><path class="gf" d="M12.5 12.5c4 0 6.4 2.3 5.4 4.3-1.3 1.6-4.2.4-5.4-4.3z"/><path class="gl" d="M12 8.5v9M12 8.5l-1.6-3M12 8.5l1.6-3"/>'],
    '🤗': ['A', '<circle class="gf" cx="12" cy="10.5" r="7.5"/><path class="gl" d="M8.4 9.6a1.3 1.3 0 0 1 2.4 0M13.2 9.6a1.3 1.3 0 0 1 2.4 0M9 13a3.6 3.6 0 0 0 6 0"/><ellipse class="gf" cx="5.6" cy="17.4" rx="2.7" ry="2.1"/><ellipse class="gf" cx="18.4" cy="17.4" rx="2.7" ry="2.1"/>'],
    '💬': ['A', '<path class="gf" d="M4 4.5h16a1.5 1.5 0 0 1 1.5 1.5v9.5A1.5 1.5 0 0 1 20 17h-8.5l-5 3.5V17H4a1.5 1.5 0 0 1-1.5-1.5V6A1.5 1.5 0 0 1 4 4.5z"/><path class="gl" d="M8 10.8h.01M12 10.8h.01M16 10.8h.01"/>'],
    '🎲': ['A', '<rect class="gf" x="4" y="4" width="16" height="16" rx="3.5"/><path class="gl" d="M8.3 8.3h.01M15.7 8.3h.01M12 12h.01M8.3 15.7h.01M15.7 15.7h.01"/>'],
    '💑': ['A', '<circle class="gf" cx="8" cy="9" r="2.4"/><circle class="gf" cx="16" cy="9" r="2.4"/><path class="gf" d="M3.5 20.5c0-3.6 2-6.3 4.5-6.3s4.5 2.7 4.5 6.3z"/><path class="gf" d="M11.5 20.5c0-3.6 2-6.3 4.5-6.3s4.5 2.7 4.5 6.3z"/><path class="gl" d="M12 5.6s-2.2-1.3-2.2-2.8a1.1 1.1 0 0 1 2.2-.4 1.1 1.1 0 0 1 2.2.4c0 1.5-2.2 2.8-2.2 2.8z"/>'],
    '📞': ['A', '<path class="gf" d="M6.6 3.5h3l1.5 4.2-2 1.3a11 11 0 0 0 5.9 5.9l1.3-2 4.2 1.5v3a2 2 0 0 1-2 2A16.5 16.5 0 0 1 4.6 5.5a2 2 0 0 1 2-2z"/><path class="gs" d="M6.3 6.2a10 10 0 0 0 1.2 3"/>'],
    '👂': ['A', '<path class="gf" d="M7.5 9a5 5 0 0 1 10 0c0 3-2.5 4-3 6.5-.4 2.2-1.8 3.5-3.6 3.5-2 0-3.4-1.4-3.4-3.4z"/><path class="gl" d="M10.5 9.5a2 2 0 0 1 4 0c0 1.4-1.5 2-1.5 3.2"/>'],
    '💌': ['A', '<rect class="gf" x="3" y="6" width="18" height="13" rx="2"/><path class="gl" d="M3.5 7 12 13.5 20.5 7"/><path class="gf" d="M12 18.3s-2.4-1.5-2.4-3.2a1.2 1.2 0 0 1 2.4-.6 1.2 1.2 0 0 1 2.4.6c0 1.7-2.4 3.2-2.4 3.2z"/>'],
    '😊': ['A', '<circle class="gf" cx="12" cy="12" r="8.5"/><path class="gl" d="M8.3 10.6a1.4 1.4 0 0 1 2.5 0M13.2 10.6a1.4 1.4 0 0 1 2.5 0M8.5 14a4 4 0 0 0 7 0"/><path class="gs" d="M6.6 8.4a6 6 0 0 1 2.2-2.4"/>'],
    '📦': ['A', '<path class="gf" d="M12 3 20.5 7.5v9L12 21l-8.5-4.5v-9z"/><path class="gl" d="M3.5 7.5 12 12l8.5-4.5M12 12v9M7.8 5.2l8.5 4.6"/>'],
    '🧺': ['A', '<path class="gl" d="M6.5 10a5.5 5.5 0 0 1 11 0"/><path class="gf" d="M3 10h18l-2.2 10H5.2z"/><path class="gl" d="M4.2 14h15.6M9 10l-.5 10M15 10l.5 10"/>'],
    '🖌': ['A', '<path class="gf" d="M19.4 2.8a1.4 1.4 0 0 1 2 2l-7.6 8.1-2.6-2.6z"/><path class="gf" d="M10.3 11.2l2.6 2.6c.2 3-1.6 5.8-5 6.6-1.4.3-3 .3-4.4-.2 1.2-.8 1.6-2 1.7-3.4.2-3.2 2.4-5.2 5.1-5.6z"/><path class="gs" d="M6.6 16.4a3 3 0 0 1 1.5-2"/>'],
    '🪴': ['A', '<path class="gf" d="M12 13c-.2-3.5-2.4-6-6-6.4.2 3.5 2.4 6 6 6.4z"/><path class="gf" d="M12 13c.2-4.2 2.6-7.2 6.6-8-.2 4.2-2.6 7.2-6.6 8z"/><path class="gf" d="M6 13h12l-1.6 7.5H7.6z"/><path class="gl" d="M5.5 13h13"/>'],
    '🧳': ['A', '<rect class="gf" x="4" y="7" width="16" height="12.5" rx="2.5"/><path class="gl" d="M9 7V4.8h6V7M8.5 7v12.5M15.5 7v12.5M7 19.5v1.3M17 19.5v1.3"/>'],
    '🏕': ['A', '<path class="gf" d="M12 4.5 3 20h18z"/><path class="gl" d="M12 4.5 10.2 2M12 4.5l1.8-2.5M12 11l-3 9M12 11l3 9M1.5 20h21"/>'],
    '🌟': ['A', '<path class="gf" d="M12 4.5l2.3 4.8 5.3.7-3.9 3.7.9 5.3L12 16.6 7.4 19l.9-5.3-3.9-3.7 5.3-.7z"/><path class="gl" d="M12 1v1.5M2.5 7l1.4.6M21.5 7l-1.4.6M4.6 21l1-1M19.4 21l-1-1"/><path class="gs" d="M10.8 9.8l.6-1.2"/>'],
    '🗺': ['A', '<path class="gf" d="M3 6.5l5.5-2 7 2 5.5-2v13l-5.5 2-7-2-5.5 2z"/><path class="gl" d="M8.5 4.5v13M15.5 6.5v13"/><path class="gs" d="M5 9v4"/>'],
    '⏰': ['A', '<circle class="gf" cx="5.6" cy="5.4" r="2.3"/><circle class="gf" cx="18.4" cy="5.4" r="2.3"/><circle class="gf" cx="12" cy="13" r="7"/><path class="gl" d="M12 9.3V13l2.6 1.6M7.5 19.5 6 21.2M16.5 19.5l1.5 1.7"/>'],
    '🛏': ['A', '<path class="gl" d="M2.5 7v13M21.5 13v7"/><rect class="gf" x="2.5" y="14" width="19" height="3.5" rx=".8"/><path class="gf" d="M4.5 10.5h4a1.5 1.5 0 0 1 0 3h-4z"/><path class="gf" d="M10.5 11h8.5a2.5 2.5 0 0 1 2.5 2.5v.5h-11z"/>'],
    '🚭': ['A', '<circle class="gl" cx="12" cy="12" r="9"/><rect class="gf" x="5" y="11" width="12" height="2.8" rx=".6"/><path class="gl" d="M14 11v2.8M18.3 9.2c-.8-1 .8-2 0-3M5.6 5.6l12.8 12.8"/>'],
    '🪥': ['A', '<path class="gf" d="M3 15.5h11.5v3H3a1.5 1.5 0 0 1 0-3z"/><path class="gf" d="M14.5 14.5h7v4.5h-7z"/><path class="gl" d="M15.6 14.5V10M17.8 14.5V10M20 14.5V10"/>'],
    '🧸': ['A', '<circle class="gf" cx="7.8" cy="4.8" r="1.9"/><circle class="gf" cx="16.2" cy="4.8" r="1.9"/><ellipse class="gf" cx="12" cy="16.5" rx="5.2" ry="4.6"/><circle class="gf" cx="12" cy="8.5" r="4.4"/><path class="gl" d="M10.4 7.8h.01M13.6 7.8h.01M11 10.3c.6.5 1.4.5 2 0"/>'],
    '📓': ['A', '<rect class="gf" x="5" y="3.5" width="14" height="17" rx="2"/><path class="gl" d="M8.5 3.5v17M11.5 8h4.5M11.5 11h4.5"/>'],
    '🎈': ['A', '<path class="gf" d="M12 3a6 6 0 0 1 6 6.4c0 3.6-3 6.6-6 6.6s-6-3-6-6.6A6 6 0 0 1 12 3z"/><path class="gf" d="M11 16h2l-1 1.4z"/><path class="gl" d="M12 17.4c-1.5 1.2 1.5 2.2 0 3.6"/><path class="gs" d="M9 8a3.4 3.4 0 0 1 2-2.4"/>'],
    '👍': ['A', '<rect class="gf" x="3" y="10" width="4" height="10" rx="1"/><path class="gf" d="M7.5 10.5 11 4c1.6 0 2.5 1.1 2.3 2.6l-.4 2.9h5.4a2 2 0 0 1 2 2.4L19 18.3a2 2 0 0 1-2 1.7H7.5z"/>'],
    '🍂': ['A', '<path class="gf" d="M4.5 19.5C3.5 13 7.5 6.5 19.5 4.5c-1 11-7.5 15-15 15z"/><path class="gl" d="M4.5 19.5 15 9M8.5 15.5h4M11.5 12.5V9"/>'],
    '🧁': ['A', '<path class="gf" d="M6 12.5h12l-1.5 8h-9z"/><path class="gf" d="M5 12.5a2.5 2.5 0 0 1 1.4-4.6 4 4 0 0 1 6.6-3.4 3.5 3.5 0 0 1 5.4 3.6 2.5 2.5 0 0 1 .6 4.4z"/><path class="gl" d="M9.6 12.5l.4 8M14.4 12.5l-.4 8"/><path class="gs" d="M8 9.8a2 2 0 0 1 1.8-1.3"/>'],
    '🌞': ['A', '<circle class="gf" cx="12" cy="12" r="5"/><path class="gl" d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4M10 13.4a2.4 2.4 0 0 0 4 0"/>'],
    '🌸': ['A', '<circle class="gf" cx="12" cy="7.4" r="3.2"/><circle class="gf" cx="16.4" cy="10.6" r="3.2"/><circle class="gf" cx="14.7" cy="15.8" r="3.2"/><circle class="gf" cx="9.3" cy="15.8" r="3.2"/><circle class="gf" cx="7.6" cy="10.6" r="3.2"/><circle class="gl" cx="12" cy="12" r="1.8"/>'],
    '⬇': ['A', '<path class="gf" d="M9.5 3.5h5V12H19l-7 8.5L5 12h4.5z"/><path class="gs" d="M11 5.5v4"/>'],
    '⬆': ['A', '<path class="gf" d="M9.5 20.5h5V12H19l-7-8.5L5 12h4.5z"/><path class="gs" d="M11 14.5v4"/>'],
    '🧠': ['A', '<path class="gf" d="M12 5.5a3 3 0 0 0-5.3 1A3.3 3.3 0 0 0 4.5 12a3.3 3.3 0 0 0 2 5.5A3.2 3.2 0 0 0 12 19z"/><path class="gf" d="M12 5.5a3 3 0 0 1 5.3 1 3.3 3.3 0 0 1 2.2 5.5 3.3 3.3 0 0 1-2 5.5A3.2 3.2 0 0 1 12 19z"/><path class="gl" d="M8.5 9.5a2 2 0 0 1 2 1.5M7 14a2.4 2.4 0 0 1 2.6-.6M15.5 9.5a2 2 0 0 0-2 1.5M17 14a2.4 2.4 0 0 0-2.6-.6"/>'],
    '🐷': ['A', '<path class="gf" d="M7.4 9 8.6 5.4l2.8 2.8"/><ellipse class="gf" cx="11.5" cy="13" rx="7.5" ry="5.5"/><ellipse class="gf" cx="19.6" cy="12.6" rx="1.6" ry="1.9"/><path class="gl" d="M10 8.2h3.5M7.5 18v2.5M15 18v2.5M15.5 11h.01"/>'],
    '📊': ['A', '<rect class="gf" x="4.5" y="12" width="3.6" height="7.5" rx=".8"/><rect class="gf" x="10.2" y="6" width="3.6" height="13.5" rx=".8"/><rect class="gf" x="15.9" y="9.5" width="3.6" height="10" rx=".8"/><path class="gl" d="M3 19.5h18"/>'],
    '🛠': ['A', '<path class="gf" d="M15.5 3.2a4.6 4.6 0 0 0-4.6 6L3.9 16.2a1.9 1.9 0 0 0 2.7 2.7l7-7a4.6 4.6 0 0 0 6-4.6l-2.8 2.2-2.4-.8-.6-2.4z"/><path class="gl" d="M4 4l6 6M3 6.2 6.2 3"/>'],
    '🗓': ['A', '<rect class="gf" x="3.5" y="5" width="17" height="15.5" rx="2.2"/><path class="gl" d="M3.5 9.5h17M8 3v4M16 3v4M8 13h.01M12 13h.01M16 13h.01M8 16.5h.01M12 16.5h.01"/>'],
    '🌅': ['A', '<path class="gf" d="M6.5 16a5.5 5.5 0 0 1 11 0z"/><path class="gl" d="M2.5 16h19M6 19.5h12M12 5v2.5M5.3 8.3l1.6 1.6M18.7 8.3l-1.6 1.6"/>'],
    '🧒': ['A', '<circle class="gf" cx="12" cy="8.3" r="4.6"/><path class="gf" d="M6.5 21c0-3.5 2.5-6 5.5-6s5.5 2.5 5.5 6z"/><path class="gl" d="M9.6 4.4c1.4-.9 3-.9 4.4 0M10.4 8.2h.01M13.6 8.2h.01M10.7 10.4c.8.6 1.8.6 2.6 0"/>'],
    '📆': ['A', '<rect class="gf" x="4" y="5" width="16" height="15.5" rx="2"/><path class="gf" d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2.5H4z"/><path class="gl" d="M8.5 3.5v3M15.5 3.5v3M9 13.5h6M9 16.5h4"/>'],
    '🤐': ['A', '<circle class="gf" cx="12" cy="12" r="8.5"/><path class="gl" d="M9 9.8h.01M15 9.8h.01M7.5 14.5h9M9.5 13.4v2.2M12 13.4v2.2M14.5 13.4v2.2"/>'],
    '💗': ['A', '<path class="gf" d="M12 20.5s-7.5-4.6-7.5-10.3A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.8c0 5.7-7.5 10.3-7.5 10.3z"/><path class="gl" d="M12 16.6s-3.6-2.3-3.6-5a1.9 1.9 0 0 1 3.6-.9 1.9 1.9 0 0 1 3.6.9c0 2.7-3.6 5-3.6 5z"/>'],
    '🐢': ['A', '<path class="gf" d="M5 16v2.2h2.5V16M14.5 16v2.2H17V16"/><circle class="gf" cx="20.2" cy="13.2" r="2"/><path class="gf" d="M3 16a8 8 0 0 1 16 0z"/><path class="gl" d="M7 16l1.5-4h5l1.5 4M8.5 12 11 8.2l2.5 3.8"/>'],
    '⚡': ['A', '<path class="gf" d="M13.5 2.5 5 13.5h6l-1.5 8 8.5-11h-6z"/><path class="gs" d="M11.2 6.5 9 9.5"/>'],
    '🦁': ['A', '<path class="gf" d="M12 3l2 1.6 2.5-.6 1 2.3 2.3 1-.6 2.5L20.8 12l-1.6 2 .6 2.5-2.3 1-1 2.3-2.5-.6L12 21l-2-1.6-2.5.6-1-2.3-2.3-1 .6-2.5L3.2 12l1.6-2-.6-2.5 2.3-1 1-2.3 2.5.6z"/><circle class="gf" cx="12" cy="12.4" r="4.8"/><path class="gl" d="M10.2 11h.01M13.8 11h.01M11 13.4h2l-1 1.1zM12 14.5v.8M10.8 16c.8.6 1.6.6 2.4 0"/>'],
    '🪜': ['A', '<rect class="gf" x="5.5" y="3" width="2.4" height="18" rx="1.2"/><rect class="gf" x="16.1" y="3" width="2.4" height="18" rx="1.2"/><path class="gl" d="M7.9 7h8.2M7.9 11h8.2M7.9 15h8.2M7.9 19h8.2"/>'],
    '🧍': ['A', '<circle class="gf" cx="12" cy="4.8" r="2.4"/><path class="gf" d="M9.3 8.8h5.4a1.6 1.6 0 0 1 1.6 1.6V15h-1.8v6H9.5v-6H7.7v-4.6a1.6 1.6 0 0 1 1.6-1.6z"/><path class="gl" d="M12 15.5V21"/>'],
    '💐': ['A', '<path class="gl" d="M8 9.5l3.2 3M12 7.6v4.4M16 9.5l-3.2 3"/><circle class="gf" cx="7.6" cy="7.4" r="2.6"/><circle class="gf" cx="12" cy="5" r="2.6"/><circle class="gf" cx="16.4" cy="7.4" r="2.6"/><path class="gf" d="M7 11.5h10l-3.6 9.5h-2.8z"/>'],
    '📱': ['A', '<rect class="gf" x="6.5" y="2.5" width="11" height="19" rx="2.4"/><path class="gl" d="M10.5 5h3M11 18.6h2"/><path class="gs" d="M8.8 7.5v4"/>'],
    '🤫': ['A', '<circle class="gf" cx="12" cy="11" r="8"/><path class="gl" d="M8.4 9.4a1.3 1.3 0 0 1 2.4 0M13.2 9.4a1.3 1.3 0 0 1 2.4 0M9 14h2M13 14h2"/><rect class="gf" x="10.8" y="11.5" width="2.4" height="9.5" rx="1.2"/>'],
    '🕊': ['A', '<path class="gf" d="M3.5 14c2.5.5 5-.2 7-2l3.5-3.2c1.5-1.4 3.5-1.6 5-.5l1.6-.3-.9 1.3c.6 4.4-3.4 8.7-9 8.7-3.4 0-5.6-1.6-7.2-4z"/><path class="gf" d="M9.6 12.6C8 9 8.4 5.6 10.6 3c2.4 2.4 3.4 5.6 2.6 8.6z"/><path class="gl" d="M3.5 14 1.8 12M3.6 14.2l-1.6 2.3M17.6 9.4h.01"/>'],
    '🧽': ['A', '<rect class="gf" x="3.5" y="8" width="17" height="10" rx="3"/><path class="gl" d="M7.5 11.5h.01M11 14.5h.01M14.5 11h.01M17 14.5h.01M7.5 15.5h.01"/><circle class="gl" cx="17.5" cy="4.5" r="1.4"/><circle class="gl" cx="14" cy="4" r=".9"/>'],
    '🌙': ['A', '<path class="gf" d="M15.5 3.5A8.5 8.5 0 1 0 20.5 16a7 7 0 0 1-5-12.5z"/><path class="gl" d="M18.5 4.5v3M17 6h3"/><path class="gs" d="M6.8 9.5a6 6 0 0 1 2.7-3.4"/>'],
    '🌷': ['A', '<path class="gl" d="M12 15v6"/><path class="gf" d="M12 19.5c-2.6 0-4.3-1.5-4.8-3.6 2.6 0 4.3 1.4 4.8 3.6z"/><path class="gf" d="M7 5l2.5 2L12 4l2.5 3L17 5v5a5 5 0 0 1-10 0z"/><path class="gs" d="M9 10v2"/>'],
    '🌳': ['A', '<path class="gf" d="M10.8 14h2.4v7h-2.4z"/><circle class="gf" cx="12" cy="9.5" r="6.5"/><path class="gl" d="M12 15v-4.5M12 13l-2.4-2M12 12l2.4-2"/><path class="gs" d="M7.8 8.3a4.5 4.5 0 0 1 2.4-2.6"/><path class="gl" d="M7 21h10"/>'],
    '😂': ['A', '<circle class="gf" cx="12" cy="11.5" r="8"/><path class="gl" d="M8 10a1.6 1.6 0 0 1 3 0M13 10a1.6 1.6 0 0 1 3 0"/><path class="gl" d="M7.6 13h8.8a4.4 4.4 0 0 1-8.8 0z"/><path class="gf" d="M3.2 13.5s-1.4 1.8-1.4 2.8a1.4 1.4 0 0 0 2.8 0c0-1-1.4-2.8-1.4-2.8zM20.8 13.5s-1.4 1.8-1.4 2.8a1.4 1.4 0 0 0 2.8 0c0-1-1.4-2.8-1.4-2.8z"/>'],
    '🛡': ['A', '<path class="gf" d="M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/><path class="gl" d="M8.5 12l2.4 2.4 4.6-4.8"/><path class="gs" d="M7 7.5v3"/>'],
});
// אימוג'ים שהציור שלהם כבר קיים
Object.entries({ '📖': '📚', '🔍': '🔎', '🎶': '🎵', '💛': '❤' }).forEach(([a, b]) => { GOAL_GLYPHS[a] = GOAL_GLYPHS[b]; });
// אייקון מהספרייה: הציור, ואם אין - האימוג'י עצמו
function glibGlyph(icon) { return (typeof goalGlyphHtml === 'function' && goalGlyphHtml(icon)) || glibEsc(icon); }
function glibTopicIcon(tp) { return glibGlyph(tp.icon); }
// אריח נושא - גם בספרייה וגם במצב הריק של "היעדים שלי"
function glibBuildTopicTile(tp, onClick) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'glib-tile';
    tile.style.cssText = glibHueStyle(tp);
    const count = glibTopicTemplates(tp.id).length;
    tile.innerHTML = `<span class="glib-tile-icon" aria-hidden="true">${glibTopicIcon(tp)}</span><span class="glib-tile-foot"><span class="glib-tile-name">${glibEsc(t('glib_cat_' + tp.id))}</span><span class="glib-tile-count">${glibEsc(t('glib_ideas_count').replace('{n}', count))}</span></span>`;
    tile.onclick = onClick || (() => glibGo('topic', { topic: tp.id, sub: null }));
    return tile;
}

function glibOwnGoalButton(category) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gv-own-goal-btn glib-own-btn';
    btn.textContent = t('glib_own_goal');
    btn.onclick = () => {
        closeGoalsLibrary();
        openVisionGoalModal();
        if (category) selectVisionGoalCategory(category);
    };
    return btn;
}

function glibBuildHomePage() {
    const page = document.createElement('div');
    page.className = 'glib-page';
    const top = document.createElement('div');
    top.className = 'glib-top';
    top.appendChild(glibBackButton(t('gv_back')));
    top.insertAdjacentHTML('beforeend', `<h2 class="glib-title">${glibEsc(t('glib_title'))}</h2>`);
    page.appendChild(top);
    page.insertAdjacentHTML('beforeend', `<p class="glib-sub">${glibEsc(t('glib_subtitle'))}</p>`);
    // ✏️ "יעד משלי" למעלה, רק המילים, בלי קווקוו (בקשתה 2026-12-12: "יעד משלי למטה תעביר אותו ללמעלה ותמחוק את כל מה
    // שרשום רק תרשום יעד משלי בלי הקווקוו הזה בלי קווים שיראה יותר יפה ונקי")
    const own = glibOwnGoalButton(null);
    own.classList.add('is-top');
    page.appendChild(own);

    const search = document.createElement('label');
    search.className = 'glib-search';
    search.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg>';
    const input = document.createElement('input');
    input.type = 'search';
    input.id = 'glib-search-input';
    input.placeholder = t('glib_search_ph');
    input.setAttribute('aria-label', t('glib_search_ph'));
    input.value = glibState.query;
    input.oninput = () => { glibState.query = input.value; glibRenderHomeResults(page); };
    search.appendChild(input);
    page.appendChild(search);
    if (!isPremiumUser) page.insertAdjacentHTML('beforeend', `<p class="glib-free-hint">${glibEsc(t('glib_free_hint'))}</p>`);

    const results = document.createElement('div');
    results.className = 'glib-home-results';
    page.appendChild(results);
    glibRenderHomeResults(page);
    return page;
}

// חיפוש: בשם התוכנית, בצעד הקטן, בתחנות, בשם הנושא והתחום (בשפה הנוכחית). בלי חיפוש - אריחי הנושאים
function glibNormalize(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-֑ͯ-ׇ]/g, ''); }
function glibSearch(query) {
    const q = glibNormalize(query).trim();
    if (!q) return [];
    const words = q.split(/\s+/).filter(Boolean);
    return GLIB_TEMPLATES.filter(tpl => {
        const hay = glibNormalize([t('glib_tpl_' + tpl.id), glibDailyText(tpl) || '', ...glibStationTitles(tpl), t('glib_cat_' + tpl.topic), t('glib_sub_' + tpl.sub)].join(' '));
        return words.every(w => hay.includes(w));
    });
}
function glibRenderHomeResults(page) {
    const results = page.querySelector('.glib-home-results');
    if (!results) return;
    results.innerHTML = '';
    const q = glibState.query.trim();
    if (!q) {
        const grid = document.createElement('div');
        grid.className = 'glib-grid';
        GLIB_TOPICS.forEach(tp => grid.appendChild(glibBuildTopicTile(tp)));
        results.appendChild(grid);
        return;
    }
    const found = glibSearch(q);
    if (!found.length) {
        results.insertAdjacentHTML('beforeend', `<p class="glib-empty">${glibEsc(t('glib_no_results'))}</p>`);
        return;
    }
    const list = document.createElement('div');
    list.className = 'glib-list';
    found.forEach(tpl => list.appendChild(glibBuildTemplateCard(tpl, 'home')));
    results.appendChild(list);
}

function glibBuildTopicPage(tp) {
    const page = document.createElement('div');
    page.className = 'glib-topic';
    page.style.cssText = glibHueStyle(tp);
    const all = glibTopicTemplates(tp.id);
    const hero = document.createElement('div');
    hero.className = 'glib-hero';
    const heroTop = document.createElement('div');
    heroTop.className = 'glib-hero-top';
    heroTop.appendChild(glibBackButton(t('gv_back')));
    heroTop.insertAdjacentHTML('beforeend', `<span class="glib-crumb">${glibEsc(t('glib_title'))}</span>`);
    hero.appendChild(heroTop);
    hero.insertAdjacentHTML('beforeend', `<div class="glib-hero-main"><span class="glib-hero-icon" aria-hidden="true">${glibTopicIcon(tp)}</span><div class="glib-hero-text"><h2 class="glib-hero-name">${glibEsc(t('glib_cat_' + tp.id))}</h2><span class="glib-hero-meta">${glibEsc(t('glib_topic_meta').replace('{n}', all.length).replace('{m}', tp.subs.length))}</span></div></div>`);
    const subs = document.createElement('div');
    subs.className = 'glib-subs';
    const addChip = (id, label, icon) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        const sel = (glibState.sub || null) === id;
        chip.className = 'glib-sub-chip' + (sel ? ' selected' : '');
        chip.setAttribute('aria-pressed', sel ? 'true' : 'false');
        chip.innerHTML = (icon ? glibGlyph(icon) + ' ' : '') + glibEsc(label);
        chip.onclick = () => { glibState.sub = id; renderGoalsLibrary(); };
        subs.appendChild(chip);
    };
    addChip(null, t('glib_all'));
    tp.subs.forEach(([sub, icon]) => addChip(sub, t('glib_sub_' + sub), icon));
    hero.appendChild(subs);
    page.appendChild(hero);
    // 🏅 ההישגים הקטנים - ממש כאן, בראש היעדים השבועיים (והפינוקים - אחרי שהשבועות שלהם נטענו)
    if (tp.id === 'weekly') {
        page.insertAdjacentHTML('beforeend', glibWeeklyBadgesHtml());
        if (typeof treatLoadLog === 'function') treatLoadLog().then(changed => {
            const old = page.querySelector('.glib-wk-badges');
            if (changed && old && old.isConnected) old.outerHTML = glibWeeklyBadgesHtml();
        });
    }

    const list = document.createElement('div');
    list.className = 'glib-list';
    all.filter(tpl => !glibState.sub || tpl.sub === glibState.sub).forEach(tpl => list.appendChild(glibBuildTemplateCard(tpl, 'topic')));
    page.appendChild(list);
    if (tp.book && !glibBookAdded()) page.appendChild(glibBookCard());
    const foot = document.createElement('div');
    foot.className = 'glib-foot';
    foot.appendChild(glibOwnGoalButton(tp.category));
    page.appendChild(foot);
    return page;
}

// 🏅 ההישגים הקטנים של היעדים השבועיים - נספרים מהיעדים השבועיים שהושלמו (template_key שמתחיל ב-wk_). נגיעה בהישג
// אומרת איך מקבלים אותו. הישג חדש - חגיגת זכוכית קטנה אחרי חגיגת היעד (glibWeeklyAfterAchieved)
const GLIB_WK_BADGES = [
    { id: 'first', icon: '🌱', ok: s => s.done >= 1 },
    { id: 'three', icon: '🌈', ok: s => s.done >= 3 },
    { id: 'five_kinds', icon: '🎨', ok: s => s.kinds >= 5 },
    { id: 'ten', icon: '🎈', ok: s => s.done >= 10 },
    { id: 'all_groups', icon: '💛', ok: s => s.groups >= 5 },
    { id: 'smile', icon: '😊', ok: s => s.keys.has('wk_smile') || s.keys.has('wk_workout_smile') },
    { id: 'yes', icon: '👍', ok: s => s.keys.has('wk_yes') },
    { id: 'season', icon: '🍂', ok: s => s.done >= 13 },
    // ☕ תפריט הפינוקים (treats.js): שבוע שבו נעשה פינוק מהתפריט
    { id: 'treat1', icon: '☕', ok: s => s.treats >= 1 },
    { id: 'treat4', icon: '🧁', ok: s => s.treats >= 4 },
];
function glibWeeklyStats() {
    const goals = (typeof visionGoalsCache !== 'undefined' ? visionGoalsCache : []).filter(g => g.is_achieved && /^wk_/.test(g.template_key || ''));
    const keys = new Set(goals.map(g => g.template_key));
    const groups = new Set([...keys].map(k => (GLIB_TEMPLATES.find(x => x.id === k) || {}).sub).filter(Boolean));
    const treats = typeof treatWeeksDone === 'function' ? treatWeeksDone() : 0;
    return { done: goals.length, kinds: keys.size, groups: groups.size, keys, treats };
}
function glibWeeklyUnlocked() { const s = glibWeeklyStats(); return GLIB_WK_BADGES.filter(b => b.ok(s)).map(b => b.id); }
function glibWeeklyBadgesHtml() {
    const on = glibWeeklyUnlocked();
    return `<div class="glib-wk-badges">
        <span class="glib-wk-badges-title">${glibEsc(t('glib_wk_badges'))} <bdi dir="ltr">${on.length}/${GLIB_WK_BADGES.length}</bdi></span>
        <div class="glib-wk-badge-row" role="list">${GLIB_WK_BADGES.map(b => `<button type="button" role="listitem" class="glib-wk-badge${on.includes(b.id) ? ' on' : ''}" onclick="showAppToast(this.dataset.how)" data-how="${glibEsc(t('glib_wkb_' + b.id + '_d'))}" aria-label="${glibEsc(t('glib_wkb_' + b.id))}"><span class="glib-wk-badge-ic" aria-hidden="true">${glibGlyph(b.icon)}</span><span class="glib-wk-badge-name">${glibEsc(t('glib_wkb_' + b.id))}</span></button>`).join('')}</div>
    </div>`;
}
// אחרי שיעד שבועי הושלם: הישג חדש - חגיגת זכוכית, אחרי שחלון החגיגה של היעד נסגר. מה שכבר נראה - במכשיר, לכל משתמש
function glibWeeklySeenKey() { return `weekwise_wk_badges_${currentUserId || 'x'}`; }
function glibWeeklyAfterAchieved() {
    let seen = [];
    try { seen = JSON.parse(localStorage.getItem(glibWeeklySeenKey()) || '[]'); } catch {}
    const fresh = glibWeeklyUnlocked().filter(id => !seen.includes(id));
    if (!fresh.length) return;
    try { localStorage.setItem(glibWeeklySeenKey(), JSON.stringify(seen.concat(fresh))); } catch {}
    let tries = 0;
    const show = () => {
        const modal = document.getElementById('modal-goal-celebration');
        if (modal && modal.classList.contains('open') && ++tries < 240) { setTimeout(show, 500); return; }
        if (typeof openGlassAchievement !== 'function') return;
        const [first, ...rest] = fresh;
        openGlassAchievement({
            eyebrow: t('glib_wk_badges'), title: t('glib_wkb_' + first), desc: t('glib_wkb_' + first + '_d'),
            more: rest.map(id => ({ title: t('glib_wkb_' + id) })), shareLabel: t('nm_share'),
        });
    };
    setTimeout(show, 900);
}

// 📖 ספר מומלץ לנושא: כרטיס קטן, ונגיעה מוסיפה אותו לפינת הקריאה (לקריאה) - פעם אחת, ואז הכרטיס נעלם מהיעדים
function glibBookKey() { return `weekwise_glib_book_${currentUserId || 'x'}`; }
function glibBookAdded() {
    try { if (localStorage.getItem(glibBookKey()) === '1') return true; } catch { /* פרטי */ }
    const title = t('glib_friends_book_title').trim().toLowerCase();
    return typeof booksCache !== 'undefined' && Array.isArray(booksCache) && booksCache.some(b => String(b.title || '').trim().toLowerCase() === title);
}
function glibBookDone(btn) {
    try { localStorage.setItem(glibBookKey(), '1'); } catch { /* פרטי */ }
    const card = btn && btn.closest('.glib-book');
    if (!card) return;
    card.classList.add('is-gone');
    setTimeout(() => card.remove(), 450);
}
function glibBookCard() {
    const card = document.createElement('div');
    card.className = 'glib-book';
    card.innerHTML = `<span class="glib-book-cover" aria-hidden="true">${glibGlyph('📖')}</span><span class="glib-book-text"><strong>${glibEsc(t('glib_friends_book_title'))}</strong><small>${glibEsc(t('glib_friends_book_author'))}</small></span>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'glib-book-add';
    btn.textContent = t('glib_book_add');
    btn.onclick = () => glibAddBook(btn);
    card.appendChild(btn);
    return card;
}
async function glibAddBook(btn) {
    if (!supabaseClient || !currentUserId) { showAppToast(t('error_not_connected'), 'error'); return; }
    const title = t('glib_friends_book_title');
    btn.disabled = true;
    const { data: have, error: readError } = await supabaseClient.from('books').select('id, title, sort_order').eq('user_id', currentUserId);
    if (readError) { btn.disabled = false; showAppToast(t('error_adding_item') + readError.message, 'error'); return; }
    if ((have || []).some(b => String(b.title || '').trim().toLowerCase() === title.toLowerCase())) {
        btn.textContent = `✓ ${t('glib_book_added_btn')}`;
        showAppToast(t('glib_book_already'));
        glibBookDone(btn);
        return;
    }
    const maxOrder = (have || []).reduce((max, b) => Math.max(max, b.sort_order || 0), 0);
    const { data, error } = await supabaseClient.from('books').insert({ user_id: currentUserId, title, author: t('glib_friends_book_author'), status: 'to_read', sort_order: maxOrder + 10 }).select().single();
    if (error) { btn.disabled = false; showAppToast(t('error_adding_item') + error.message, 'error'); return; }
    if (typeof booksCache !== 'undefined' && Array.isArray(booksCache) && booksCache.length && data) booksCache.push(data);
    btn.textContent = `✓ ${t('glib_book_added_btn')}`;
    showAppToast(t('glib_book_added'));
    glibBookDone(btn);
}

function glibBuildTemplateCard(tpl, from) {
    const tp = glibTopic(tpl.topic);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'glib-card' + (glibCanUse(tpl) ? '' : ' is-locked');
    card.style.cssText = glibHueStyle(tp);
    card.innerHTML = `<span class="glib-card-icon" aria-hidden="true">${glibGlyph(tpl.icon)}</span><span class="glib-card-body"><span class="glib-card-title">${glibEsc(t('glib_tpl_' + tpl.id))}</span>${glibTagsHtml(tpl, true)}</span><svg class="glib-card-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>`;
    card.onclick = () => glibGo('template', { tpl, topic: tpl.topic, from, routineOn: true, routinePlan: null });
    return card;
}

// טווח השבועות של תחנה i מתוך n בתוכנית של w שבועות ("שבועות 1–2")
function glibWeekRange(i, n, w) {
    const a = Math.floor(((i - 1) * w) / n) + 1;
    const b = Math.max(a, Math.floor((i * w) / n));
    return a === b ? t('glib_week_one').replace('{a}', a) : t('glib_week_range').replace('{a}', a).replace('{b}', b);
}

function glibBuildTemplatePage(tpl) {
    const tp = glibTopic(tpl.topic);
    const page = document.createElement('div');
    page.className = 'glib-template';
    page.style.cssText = glibHueStyle(tp);
    const hero = document.createElement('div');
    hero.className = 'glib-tpl-hero';
    hero.appendChild(glibBackButton(t('gv_back')));
    hero.insertAdjacentHTML('beforeend', `<span class="glib-tpl-emoji" aria-hidden="true">${glibGlyph(tpl.icon)}</span>`);
    page.appendChild(hero);

    const body = document.createElement('div');
    body.className = 'glib-tpl-body';
    body.insertAdjacentHTML('beforeend', `<h2 class="glib-tpl-title">${glibEsc(t('glib_tpl_' + tpl.id))}</h2>${glibTagsHtml(tpl, true)}`);
    // ⏱️ בחירה בתוך התוכנית (התחלה רגועה: 30 או 45 דקות כל הליכה) - הטקסטים של התחנות מתעדכנים
    if (tpl.pick) {
        const pick = document.createElement('div');
        pick.className = 'glib-pick';
        pick.setAttribute('role', 'group');
        pick.setAttribute('aria-label', t('glib_pick_label'));
        pick.innerHTML = `<span class="glib-pick-label">${glibEsc(t('glib_pick_label'))}</span>${tpl.pick.map(m => `<button type="button" class="glib-pick-chip${m === glibPickMin(tpl) ? ' on' : ''}" data-glib-pick="${m}" aria-pressed="${m === glibPickMin(tpl)}">${glibEsc(t('glib_min_n').replace('{n}', m))}</button>`).join('')}`;
        pick.onclick = (e) => { const b = e.target.closest('[data-glib-pick]'); if (!b) return; glibState.pickMin = Number(b.dataset.glibPick); renderGoalsLibrary(); };
        body.appendChild(pick);
    }

    const plan = document.createElement('div');
    plan.className = 'glib-plan';
    const titles = glibStationTitles(tpl);
    if (tpl.track === 'steps') {
        plan.insertAdjacentHTML('beforeend', `<span class="glib-plan-title">${glibEsc(t('gv_plan_title'))}</span>`);
        titles.forEach((title, i) => plan.insertAdjacentHTML('beforeend', `<div class="glib-plan-row"><span class="glib-plan-num">${i + 1}</span><span class="glib-plan-text"><span class="glib-plan-when">${glibEsc(glibWeekRange(i + 1, titles.length, tpl.weeks))}</span><span class="glib-plan-what">${glibEsc(title)}</span></span></div>`));
    } else if (tpl.week) {
        // 🌈 יעד שבועי: שביל של 7 אבנים - כל יום שעומדים ביעד מדליק אבן
        plan.insertAdjacentHTML('beforeend', `<span class="glib-plan-title">${glibEsc(t('gv_progress_title'))}</span><div class="glib-wk-stones" aria-hidden="true">${glibRange(7).map(() => '<i></i>').join('')}<span>${glibGlyph('🏁')}</span></div><span class="glib-plan-note">${glibEsc(t('glib_wk_note'))}</span>`);
    } else if (tpl.track === 'days') {
        plan.insertAdjacentHTML('beforeend', `<span class="glib-plan-title">${glibEsc(t('vision_days_tasks_title'))}</span>`);
        titles.forEach((title, i) => plan.insertAdjacentHTML('beforeend', `<div class="glib-plan-row"><span class="glib-plan-num">${i + 1}</span><span class="glib-plan-text"><span class="glib-plan-what">${glibEsc(title)}</span></span></div>`));
        plan.insertAdjacentHTML('beforeend', `<span class="glib-plan-note">${glibEsc(t('glib_days_note').replace('{n}', tpl.days))}</span>`);
    } else if (tpl.track === 'number') {
        plan.insertAdjacentHTML('beforeend', `<span class="glib-plan-title">${glibEsc(t('gv_progress_title'))}</span><span class="glib-plan-note">${glibEsc(t('glib_count_note').replace('{n}', tpl.target.toLocaleString(currentLang)).replace('{unit}', t('glib_unit_' + tpl.unit)))}</span>`);
    } else {
        plan.insertAdjacentHTML('beforeend', `<span class="glib-plan-title">${glibEsc(t('gv_progress_title'))}</span><span class="glib-plan-note">${glibEsc(t('glib_weight_note'))}</span>`);
    }
    body.appendChild(plan);

    const daily = glibDailyText(tpl);
    if (daily) {
        const when = tpl.freq === 'weekly' ? t('glib_weekly_label') : t('glib_daily_label');
        body.insertAdjacentHTML('beforeend', `<div class="glib-daily"><span class="glib-daily-icon" aria-hidden="true">👣</span><span><strong>${glibEsc(when)}</strong> ${glibEsc(daily)} <em>${glibEsc(t('glib_daily_counts'))}</em></span></div>`);
    }
    const tplTopic = glibTopic(tpl.topic);
    if (tplTopic && tplTopic.book && !glibBookAdded()) body.appendChild(glibBookCard());

    // ➕ לשגרה שלי: צעד קטן יומי (או המשימות היומיות של אתגר ימים) בשעה פנויה - לא במשקל ולא בצעד שבועי
    const canRoutine = glibCanUse(tpl) && tpl.track !== 'weight' && tpl.freq !== 'weekly';
    if (canRoutine) {
        const row = document.createElement('label');
        row.className = 'glib-routine hidden';
        row.innerHTML = `<span class="glib-routine-text"></span><span class="switch"><input type="checkbox" id="glib-routine-toggle"${glibState.routineOn ? ' checked' : ''}><span class="switch-slider"></span></span>`;
        row.querySelector('input').onchange = (e) => { glibState.routineOn = e.target.checked; };
        body.appendChild(row);
        glibPrepareRoutine(tpl).then(planInfo => {
            if (!planInfo || !row.isConnected || glibState.tpl !== tpl) return;
            glibRenderRoutineText(row.querySelector('.glib-routine-text'), tpl);
            row.classList.remove('hidden');
        });
    }

    const actions = document.createElement('div');
    actions.className = 'glib-actions';
    if (!glibCanUse(tpl)) {
        const unlock = document.createElement('button');
        unlock.type = 'button';
        unlock.className = 'glib-start-btn';
        unlock.textContent = t('glib_unlock_btn');
        unlock.onclick = () => openPremiumUpgradeModal();
        actions.appendChild(unlock);
    } else {
        const start = document.createElement('button');
        start.type = 'button';
        start.className = 'glib-start-btn';
        start.textContent = t(tpl.track === 'weight' ? 'glib_set_weight_btn' : 'glib_start_btn');
        start.onclick = () => (tpl.track === 'weight' ? glibEditFirst(tpl) : glibStartGoal(tpl, start));
        actions.appendChild(start);
        if (tpl.track !== 'weight') {
            const edit = document.createElement('button');
            edit.type = 'button';
            edit.className = 'glib-edit-btn';
            edit.textContent = t('glib_edit_first_btn');
            edit.onclick = () => glibEditFirst(tpl);
            actions.appendChild(edit);
        }
    }
    body.appendChild(actions);
    page.appendChild(body);
    return page;
}

// --- ➕ "להוסיף לשגרה שלי": לאיזה טאבים - טאבים של ימים (כל יום בטאב שלו), ואם הם לא מכסים את כל
// השבוע - גם הטאב הכללי הראשון; בלי טאבים של ימים - הטאב הראשון. לא יוצרים טאבים מכאן (מי שעוד לא
// פתח את "השגרה שלי" לא רואה את המתג). השעה: הפנויה הכי קרובה לשעה שמתאימה לתוכנית (tpl.at, ברירת
// מחדל 20:00 - ערב), ועדיף אותה שעה בכל הטאבים ---
function glibHourText(h) { return `${String(h).padStart(2, '0')}:00`; }
async function glibRoutineTabs() {
    if (dailyBoardTabs.length) return dailyBoardTabs;
    const { data } = await supabaseClient.from('routine_tabs').select('*').eq('user_id', currentUserId).order('sort_order', { ascending: true }).order('created_at', { ascending: true });
    return data || [];
}
function glibTargetTabs(tabs) {
    const dayTabs = tabs.filter(tb => routineTabWeekdays(tb).length);
    if (!dayTabs.length) return tabs.slice(0, 1);
    const covered = new Set(dayTabs.flatMap(tb => routineTabWeekdays(tb)));
    const general = tabs.find(tb => !routineTabWeekdays(tb).length);
    return covered.size >= 7 || !general ? dayTabs : [...dayTabs, general];
}
// השעות של טאב (כמו getDailyBoardCustomHours, אבל גם לטאב שלא נטען ל-dailyBoardTabs)
function glibTabHours(tab) {
    const saved = tab && tab.custom_hours && typeof tab.custom_hours === 'object' ? tab.custom_hours : {};
    const pick = b => (Array.isArray(saved[b]) ? saved[b] : DAILY_BOARD_DEFAULT_HOURS[b]);
    return [...new Set(['morning', 'noon', 'afternoon', 'evening'].flatMap(pick).map(Number))].sort((x, y) => x - y);
}
// לכל שעה רצויה - השעה הפנויה הכי קרובה (בשוויון - המאוחרת), בלי לחזור על שעה
function glibPickHours(free, desired) {
    const pool = [...free];
    const out = [];
    for (const want of desired) {
        if (!pool.length) return null;
        const best = pool.reduce((b, h) => {
            const d = Math.abs(h - want), bd = Math.abs(b - want);
            return d < bd || (d === bd && h > b) ? h : b;
        });
        out.push(best);
        pool.splice(pool.indexOf(best), 1);
    }
    return out.sort((x, y) => x - y);
}
async function glibPrepareRoutine(tpl) {
    if (!supabaseClient || !currentUserId) return null;
    const tabs = glibTargetTabs(await glibRoutineTabs());
    if (!tabs.length) return null;
    const need = tpl.track === 'days' ? Math.max(1, tpl.tasks || 1) : 1;
    const desired = tpl.at && tpl.at.length >= need ? tpl.at.slice(0, need) : Array(need).fill(20);
    const { data } = await supabaseClient.from('routine_items').select('tab_id, time').eq('user_id', currentUserId).eq('kind', 'scheduled').in('tab_id', tabs.map(tb => tb.id));
    const freeByTab = tabs.map(tab => {
        const used = new Set((data || []).filter(r => r.tab_id === tab.id).map(r => (r.time || '').slice(0, 5)));
        return { tabId: tab.id, free: glibTabHours(tab).filter(h => !used.has(glibHourText(h))) };
    });
    const common = freeByTab.reduce((acc, x) => acc.filter(h => x.free.includes(h)), freeByTab[0].free);
    const commonPick = glibPickHours(common, desired);
    const plans = freeByTab.map(x => ({ tabId: x.tabId, hours: commonPick || glibPickHours(x.free, desired) })).filter(p => p.hours);
    if (!plans.length) return null;
    // שעות שכבר יש בהן משהו באחד הטאבים - לא אפשריות בבחירת שעה אחרת
    const used = new Set((data || []).map(r => parseInt(String(r.time || '').slice(0, 2), 10)).filter(h => !Number.isNaN(h)));
    glibState.routinePlan = { tplId: tpl.id, plans, tabs, used, label: plans[0].hours.map(glibHourText).join(', ') };
    return glibState.routinePlan;
}

// "להוסיף ל'השגרה שלי' · 21:00" - השעה היא כפתור: לחיצה פותחת בחירת שעה אחרת (לפי בקשה מפורשת - לא רק
// השעה שהוצעה). באתגר עם כמה משימות ביום - כפתור לכל משימה
function glibRenderRoutineText(el, tpl) {
    const plan = glibState.routinePlan;
    if (!el || !plan) return;
    const text = t('glib_routine_toggle');
    const parts = text.includes('{time}') ? text.split('{time}') : [text + ' · ', ''];
    el.innerHTML = '';
    el.append(parts[0]);
    plan.plans[0].hours.forEach((h, i) => {
        if (i) el.append(', ');
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'glib-time-chip';
        chip.innerHTML = `<bdi dir="ltr">${glibHourText(h)}</bdi><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.6 19.4l1.35-3.75 8.35-8.35a1.7 1.7 0 0 1 2.4 2.4l-8.35 8.35z"></path></svg>`;
        chip.setAttribute('aria-label', `${t('glib_routine_time_title')} ${glibHourText(h)}`);
        // בתוך <label> של המתג - בלי preventDefault הלחיצה הייתה גם מדליקה/מכבה אותו
        chip.onclick = (e) => { e.preventDefault(); e.stopPropagation(); glibOpenHourPicker(tpl, i, () => glibRenderRoutineText(el, tpl)); };
        el.appendChild(chip);
    });
    el.append(parts[1]);
}

// בחירת שעה: 05:00 עד 23:00. שעה שכבר תפוסה בשגרה (או נבחרה למשימה אחרת של אותו אתגר) - מסומנת ולא
// לחיצה. שעה שעוד לא מופיעה בשעות של הטאב - תתווסף לטאב כשהיעד נשמר (ר' glibEnsureTabHours)
function glibOpenHourPicker(tpl, index, onDone) {
    const plan = glibState.routinePlan;
    if (!plan || plan.tplId !== tpl.id) return;
    const current = plan.plans[0].hours[index];
    const others = new Set(plan.plans[0].hours.filter((_, i) => i !== index));
    const ov = document.createElement('div');
    ov.className = 'glib-hour-overlay';
    ov.innerHTML = `<div class="glib-hour-sheet" role="dialog" aria-modal="true"><span class="glib-hour-grip" aria-hidden="true"></span><h3 class="glib-hour-title">${glibEsc(t('glib_routine_time_title'))}</h3><p class="glib-hour-hint">${glibEsc(t('glib_routine_time_hint'))}</p><div class="glib-hour-grid"></div></div>`;
    ov.querySelector('.glib-hour-sheet').setAttribute('aria-label', t('glib_routine_time_title'));
    const grid = ov.querySelector('.glib-hour-grid');
    for (let h = 5; h <= 23; h++) {
        const busy = h !== current && (plan.used.has(h) || others.has(h));
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'glib-hour' + (h === current ? ' is-current' : '') + (busy ? ' is-busy' : '');
        b.disabled = busy;
        b.innerHTML = `<bdi dir="ltr">${glibHourText(h)}</bdi>${busy ? `<small>${glibEsc(t('glib_routine_hour_busy'))}</small>` : ''}`;
        if (h === current) b.setAttribute('aria-pressed', 'true');
        b.onclick = () => {
            plan.plans.forEach(p => { p.hours[index] = h; });
            plan.label = plan.plans[0].hours.map(glibHourText).join(', ');
            ov.remove();
            onDone();
        };
        grid.appendChild(b);
    }
    ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    const cur = grid.querySelector('.is-current');
    if (cur) cur.focus();
}

// שעה שנבחרה ועוד לא מופיעה בשעות של הטאב - נוספת לבלוק המתאים (בוקר / צהריים / אחר הצהריים / ערב),
// אחרת הצעד לא היה מופיע ב"השגרה שלי" (הטאב מציג רק את השעות שלו)
async function glibEnsureTabHours(plan) {
    const updates = [];
    plan.plans.forEach(p => {
        const tab = (plan.tabs || []).find(tb => tb.id === p.tabId);
        if (!tab) return;
        const saved = tab.custom_hours && typeof tab.custom_hours === 'object' ? tab.custom_hours : {};
        const hours = {};
        ['morning', 'noon', 'afternoon', 'evening'].forEach(b => { hours[b] = (Array.isArray(saved[b]) ? saved[b] : DAILY_BOARD_DEFAULT_HOURS[b]).map(Number); });
        let changed = false;
        p.hours.forEach(h => {
            if (Object.values(hours).some(list => list.includes(h))) return;
            const bucket = Object.keys(DAILY_BOARD_BUCKET_RANGES).find(b => DAILY_BOARD_BUCKET_RANGES[b].includes(h));
            if (!bucket) return;
            hours[bucket] = [...hours[bucket], h].sort((a, b) => a - b);
            changed = true;
        });
        if (!changed) return;
        tab.custom_hours = hours;
        const cached = dailyBoardTabs.find(tb => tb.id === tab.id);
        if (cached) cached.custom_hours = hours;
        updates.push(supabaseClient.from('routine_tabs').update({ custom_hours: hours }).eq('id', tab.id));
    });
    if (updates.length) await Promise.all(updates);
}

// התוכנית → פריטים בשגרה: באתגר ימים - כל משימה יומית בשעה שלה (vision_milestone_id; בלי משימות -
// היעד עצמו), ובשאר - הצעד הקטן היומי (vision_goal_id). צעד שבועי / בלי צעד - לא נוסף
async function glibApplyRoutinePlan(goal, milestones, plan) {
    if (!plan || !goal || !supabaseClient || !currentUserId) return false;
    const items = [];
    const base = (tabId, hour, title) => ({ tab_id: tabId, user_id: currentUserId, title: `🎯 ${title}`, time: glibHourText(hour), kind: 'scheduled' });
    plan.plans.forEach(p => {
        if (goal.track_type === 'days') {
            if (milestones.length) milestones.forEach((m, i) => { if (p.hours[i] != null) items.push({ ...base(p.tabId, p.hours[i], m.title), vision_milestone_id: m.id }); });
            else items.push({ ...base(p.tabId, p.hours[0], goal.title), vision_goal_id: goal.id });
        } else if (goal.reminder_freq === 'daily' && goal.reminder_text) {
            items.push({ ...base(p.tabId, p.hours[0], goal.reminder_text), vision_goal_id: goal.id });
        }
    });
    if (!items.length) return false;
    await glibEnsureTabHours(plan);
    const { error } = await supabaseClient.from('routine_items').insert(items);
    if (error) { console.error('library routine items failed', error); return false; }
    const board = document.getElementById('modal-daily-board');
    if (board && board.classList.contains('open')) renderDailyBoard();
    return true;
}

// תוכנית → יעד בחלון היעד (לשינויים לפני השמירה) - אותו מבנה כמו "התחלה" אבל דרך openVisionGoalModal
function glibTemplateGoal(tpl) {
    const tp = glibTopic(tpl.topic);
    return {
        libId: tpl.id, title: t('glib_tpl_' + tpl.id), icon: tpl.icon, category: tp ? tp.category : null,
        track: tpl.track, target: tpl.track === 'days' ? tpl.days : (tpl.track === 'number' ? tpl.target : null),
        unit: tpl.unit ? t('glib_unit_' + tpl.unit) : null, milestoneTitles: glibStationTitles(tpl),
        daily: glibDailyText(tpl), freq: tpl.track === 'days' || tpl.track === 'weight' ? null : (tpl.freq || 'daily'),
        weeks: tpl.track === 'steps' ? tpl.weeks : null,
    };
}

// המתג "להוסיף לשגרה שלי" (אם הופיע והוא דלוק) - התוכנית שהוכנה לתבנית הזו
function glibActiveRoutinePlan(tpl) {
    const plan = glibState.routinePlan;
    return glibState.routineOn && plan && plan.tplId === tpl.id && tpl.track !== 'weight' && tpl.freq !== 'weekly' ? plan : null;
}

function glibEditFirst(tpl) {
    if (!glibCanUse(tpl)) { openPremiumUpgradeModal(); return; }
    const goal = { ...glibTemplateGoal(tpl), routine: glibActiveRoutinePlan(tpl) };
    closeGoalsLibrary();
    openVisionGoalModal(null, goal);
}

// "להתחיל את היעד": היעד נשמר מיד עם התחנות / המשימות היומיות, הצעד הקטן, תאריך יעד (תוכנית
// תחנות) וקישור לשגרה (אם הופעל). אחר כך נפתח השביל שלו
async function glibStartGoal(tpl, btn) {
    if (!glibCanUse(tpl)) { openPremiumUpgradeModal(); return; }
    if (!supabaseClient || !currentUserId) { showAppToast(t('error_not_connected'), 'error'); return; }
    if (btn) btn.disabled = true;
    const g = glibTemplateGoal(tpl);
    let targetDate = null;
    if (g.weeks) { const d = new Date(); d.setDate(d.getDate() + g.weeks * 7); targetDate = getLocalDateString(d); }
    const payload = {
        user_id: currentUserId, title: g.title, icon: g.icon, category: g.category, track_type: g.track,
        target_value: g.target, current_value: g.track === 'number' ? 0 : null, unit: g.unit,
        reminder_freq: g.freq, reminder_weekday: g.freq === 'weekly' ? new Date().getDay() : null, reminder_text: g.daily,
        template_key: tpl.id, target_date: targetDate,
    };
    const { data: goal, error } = await supabaseClient.from('vision_goals').insert(payload).select().single();
    if (error || !goal) { if (btn) btn.disabled = false; showAppToast(t('error_adding_item') + (error ? error.message : ''), 'error'); return; }
    let milestones = [];
    if (g.milestoneTitles.length) {
        const rows = g.milestoneTitles.map((title, i) => ({ goal_id: goal.id, user_id: currentUserId, title, is_done: false, sort_order: (i + 1) * 10 }));
        const { data } = await supabaseClient.from('vision_goal_milestones').insert(rows).select();
        milestones = (data || []).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    }
    const routineAdded = await glibApplyRoutinePlan(goal, milestones, glibActiveRoutinePlan(tpl));
    closeGoalsLibrary();
    visionSelectedGoalId = goal.id;
    visionAnimatePath = true;
    try { localStorage.setItem(VISION_SELECTED_KEY, goal.id); } catch {}
    if (!isGoalsViewOpen()) openGoalsVisionDrawer(goal.id);
    else await loadVisionGoals();
    showAppToast(t(routineAdded ? 'glib_started_routine_toast' : 'glib_started_toast'));
    const scroll = document.getElementById('goals-view-scroll');
    const panel = document.getElementById('gv-goal');
    if (scroll && panel) scroll.scrollTo({ top: Math.max(0, panel.offsetTop - 12), behavior: 'smooth' });
}
