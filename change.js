// --- 🔄 "מה מפריע לי" (לפי בקשה מפורשת, 2026-11-18: "לעשות קטגוריה ביעדים של מה מפריע לך ומה תרצה לשנות? בוא נעשה
// צעדים ושיהיה באמת ממש חכם ועוזר"; ההחלטות שלה: AI - שניהם, כפתור משלו ב"היעדים שלי", השם "מה מפריע לי"; נוספו
// נראות, בדידות וחברים ועוד נושאים).
// 🫧 העיצוב - כיוון 3 "כפתור לרגע הקשה" (הבחירה שלה 2026-12-06: "מה מפריע לי - אפשרות 3"), עם הגופן Rubik Dirt
// בכותרות ובשאלות (בחירתה 2026-12-05) וציורים במקום אימוג'י:
// 1. בחירה - עיגולים עם ציור לכל נושא (10 ראשונים + "עוד 9" + "במילים שלי"), והעוזר שבונה מהמילים שלי.
// 2. מה יעזור באותו רגע - כרטיסים, עד 6 (עד 2026-12-16 עד 2; 1 = העיקרי, והוא ה"במקום" של העץ), ו"אחר".
// 3. מתי - רק הרגעים שמתאימים לעיקרי (העץ שאישרה), השעה, למה זה חשוב, "ואם בכל זאת?" והתוכנית - ו"ליצור כפתור לרגע הזה".
// נוצר יעד רגיל (vision_goals, track 'steps') עם הצעד הקטן היומי, ✓ ב"השגרה שלי" בשעה של הרגע, ו-change_plan
// (הרגע, השעה, מה עוזר, תוכנית ב׳, השלב בסולם, הבדיקות השבועיות, הכפתור). כל שבוע: "איך הלך השבוע?" - בדיוק → שלב
// הבא, קל מדי → מדלגים שלב, קשה → נשארים. ובמסך הבית - כפתור לרגע הקשה: דקה של נשימה, ואז מה שבחרו שיעזור.
// time: null - נושא שאין לו שעה (בקשתה 2026-12-02: "נגיד שאין חברים זה שואל באיזה שעה - ואין קשר לשעה - תעבור אחד אחד"):
// בלי שורת השעה, ה-✓ בשגרה נכנס ל"בלי שעה"
// 🌳 עץ הגיוני לכל "במקום" (בקשתה 2026-12-03: "צריך לעבוד על עץ הגיוני לכל יעד", ואישרה את כל העץ): קודם בוחרים מה
// במקום, ורק אז הרגעים שמתאימים לו. לכל "במקום": סוג (m - ברגע שזה קורה, d - כל יום, w - פעם בשבוע), מתי (רגעים;
// '*' בסוף - גם הרגעים של הנושא; 'day' - יום בשבוע; '' - בלי רגע), סולם (t - 3 פעמים / 5 רגעים / בכל פעם,
// d - 3 ימים / 5 / כל יום, c - סולם משלו chg_l_<id>_1..3), שעה (אם שונה מהשעה של הרגע), ו"אם קשה" משלו (chg_h_<id>)
// 🔎 מעבר על כל הנושאים (בקשתה 2026-12-06: "תעבור על כל הקטגוריות שלא יהיו דברים לא הגיונים כאלה יותר"): פעם בשבוע עם רגע
// (שיחה, להגיד כן, לא קונים הביתה) קבע את התזכורת ליום של היום - עכשיו בוחרים יום; הליכה של כל יום בלי "בסופ״ש";
// מיילים של מבצעים - רק "במייל"
// opt - שעה לא חובה (פעם בשבוע): מתג "לקבוע שעה", כבוי בהתחלה (בקשתה 2026-12-07: "בשיחת טלפון לא חייב להוסיף שעה")
const chgI = (id, k, when, lad, time, opt) => ({ id, k, when, lad, time: time || null, optTime: !!opt });
const CHG_TOPICS = [
    { id: 'phone_bed', icon: '📱', category: 'personal', time: '22:30', moments: ['bedtime', 'evening', 'bored'], insteads: [chgI('phone_out', 'd', 'before_sleep', 'c'), chgI('read10', 'd', 'bedtime', 'c'), chgI('calm_music', 'm', 'bedtime,bored', 't'), chgI('journal', 'd', 'before_sleep', 'c')] },
    { id: 'procrastination', icon: '⏳', category: 'career', time: '09:00', moments: ['morning', 'work', 'bored', 'tired'], insteads: [chgI('two_min', 'm', 'urge_delay*', 't'), chgI('one_task', 'd', 'morning', 'd', '08:30'), chgI('pomodoro', 'd', 'work', 'c'), chgI('list_evening', 'd', 'evening', 'd', '21:00')] },
    { id: 'snacking', icon: '🍪', category: 'health', time: '21:00', moments: ['evening', 'bored', 'tired', 'stressed'], insteads: [chgI('tea', 'm', 'urge_snack*', 't'), chgI('fruit', 'm', 'urge_snack*', 't'), chgI('kitchen_closed', 'd', 'evening', 'd', '20:00'), chgI('walk5', 'm', 'urge_snack,bored*', 't')] },
    { id: 'late_sleep', icon: '🌙', category: 'health', time: '22:30', moments: ['bedtime', 'evening'], insteads: [chgI('screens_off', 'd', 'hour_before_sleep', 'c'), chgI('alarm_bed', 'd', 'evening', 'd', '22:00'), chgI('same_time', 'd', 'evening', 'd', '22:30'), chgI('wind_down', 'd', 'hour_before_sleep', 'd')] },
    { id: 'looks', icon: '🪞', category: 'personal', time: null, moments: ['mirror', 'social', 'morning'], insteads: [chgI('kind_line', 'm', 'mirror', 't'), chgI('three_good', 'd', 'evening', 'd', '21:00'), chgI('comfy_clothes', 'd', 'dressing', 'd'), chgI('care10', 'd', 'evening,morning', 'd', '21:00'), chgI('unfollow', 'm', 'social', 'c')] },
    { id: 'lonely', icon: '🤝', category: 'relationships', time: null, moments: ['evening', 'weekend', 'alone'], insteads: [chgI('message_one', 'd', 'once_day', 'd'), chgI('class_group', 'w', 'day', 'c'), chgI('call', 'w', 'day', 'c', '18:00', 1), chgI('say_yes', 'w', 'day', 'c')] },
    { id: 'overthinking', icon: '🌀', category: 'personal', time: '21:30', moments: ['bedtime', 'stressed', 'alone'], insteads: [chgI('write_down', 'm', 'thoughts_start,bedtime', 't'), chgI('worry_time', 'd', 'set_time', 'd'), chgI('breaths', 'm', 'thoughts_start*', 't'), chgI('walk_out', 'm', 'stressed', 't'), chgI('name_it', 'm', 'thoughts_start*', 't'), chgI('ground5', 'm', 'thoughts_start*', 't'), chgI('busy_hands', 'm', 'thoughts_start,stressed', 't'), chgI('list_evening', 'd', 'evening', 'd', '21:00')] },
    { id: 'comparison', icon: '📲', category: 'personal', time: null, moments: ['social', 'morning', 'bedtime'], insteads: [chgI('app_limit', 'd', '', 'c'), chgI('unfollow', 'm', 'social', 'c'), chgI('no_phone_morning', 'd', 'morning', 'd', '07:30'), chgI('gratitude', 'd', 'before_sleep', 'd')] },
    { id: 'self_critic', icon: '🗣️', category: 'personal', time: null, moments: ['work', 'mirror', 'evening'], insteads: [chgI('friend_voice', 'm', 'critic_up*', 't'), chgI('hand_heart', 'm', 'critic_up*', 't'), chgI('fair_line', 'm', 'critic_up*', 't'), chgI('not_ten', 'm', 'work', 't'), chgI('small_win', 'd', 'evening', 'd', '21:00'), chgI('kind_note', 'd', 'morning', 'd')] },
    { id: 'anger', icon: '😤', category: 'relationships', time: null, moments: ['stressed', 'tired', 'work'], insteads: [chgI('breaths5', 'm', 'anger_up*', 't'), chgI('count10', 'm', 'anger_up*', 't'), chgI('step_out', 'm', 'anger_up*', 't'), chgI('say_feel', 'm', 'after_calm', 't')] },
    { id: 'spending', icon: '💸', category: 'finance', time: null, moments: ['shopping', 'social', 'bored', 'stressed'], insteads: [chgI('wait24', 'm', 'urge_buy*', 't'), chgI('list_only', 'm', 'shopping', 'c'), chgI('week_sum', 'w', 'day', 'c'), chgI('unsubscribe', 'm', 'email', 'c')] },
    { id: 'not_moving', icon: '🚶', category: 'health', time: '18:00', moments: ['morning', 'after_work', 'work'], insteads: [chgI('walk10', 'd', 'after_work', 'd'), chgI('stairs', 'm', 'work', 't'), chgI('stretch5', 'd', 'morning', 'd', '07:30'), chgI('dance', 'd', 'anytime', 'd')] },
    // 🍫 מתוקים - עוד רעיונות למה לאכול ומה לעשות (בקשתה 2026-12-07: "לבדוק מה אפשר לאכול שיש חשק למתוק או מה לעשות";
    // הבחירה שלה 2026-12-08: להרחיב כאן + כפתור "בא לי מתוק" בכרטיס האוכל של העוזר): תמרים, פרי קפוא, מים ולחכות,
    // ולצחצח שיניים אחרי ארוחת הערב (כל יום - סימן שהאוכל של היום נגמר)
    { id: 'sweets', icon: '🍫', category: 'health', time: null, moments: ['meals', 'evening', 'stressed', 'tired'], insteads: [chgI('fruit2', 'm', 'urge_sweet*', 't'), chgI('one_square', 'm', 'urge_sweet*', 't'), chgI('protein', 'm', 'urge_sweet*', 't'), chgI('dates2', 'm', 'urge_sweet*', 't'), chgI('frozen_fruit', 'm', 'urge_sweet*', 't'), chgI('water_wait', 'm', 'urge_sweet*', 't'), chgI('brush_teeth', 'd', 'evening', 'd', '20:30'), chgI('not_home', 'w', 'day', 'c')] },
    { id: 'low_energy', icon: '🔋', category: 'health', time: '08:00', moments: ['morning', 'after_work', 'tired'], insteads: [chgI('water_morning', 'd', 'morning', 'd', '07:30'), chgI('sun10', 'd', 'morning,noon', 'd', '10:00'), chgI('same_sleep', 'd', 'evening', 'd', '22:30'), chgI('short_walk', 'm', 'tired', 't')] },
    { id: 'messy_home', icon: '🧺', category: 'personal', time: '20:00', moments: ['evening', 'morning', 'weekend'], insteads: [chgI('tidy5', 'd', 'evening', 'd', '20:00'), chgI('dishes', 'm', 'meals', 't'), chgI('one_place', 'w', 'day', 'c'), chgI('one_drawer', 'w', 'day', 'c')] },
    { id: 'no_me_time', icon: '🌿', category: 'personal', time: '21:00', moments: ['evening', 'weekend', 'morning'], insteads: [chgI('me15', 'd', 'evening,morning', 'd', '21:00'), chgI('hobby_week', 'w', 'day', 'c'), chgI('walk_alone', 'd', 'evening', 'd', '19:00'), chgI('say_no', 'm', 'asked', 'c')] },
    { id: 'late', icon: '⏰', category: 'career', time: '07:30', moments: ['morning', 'work'], insteads: [chgI('leave10', 'd', 'morning', 'd', '07:30'), chgI('prep_evening', 'd', 'evening', 'd', '21:00'), chgI('alarm_early', 'd', 'morning', 'd', '06:45'), chgI('buffer', 'm', 'planning', 't')] },
    // 🌩️ חלומות רעים (בקשתה 2026-12-07: "חלומות רעים ולחפש פתרונות טובים"): לכתוב לחלום סוף חדש ולתרגל אותו ביום, להירגע ברגע
    // שמתעוררים, להרפות את הגוף לפני השינה, בלי תוכן מפחיד בשעה שלפני, ולכתוב את מה שמדאיג מוקדם בערב
    { id: 'bad_dreams', icon: '🌩️', category: 'health', time: '22:30', moments: ['bedtime', 'woke_up', 'evening'], insteads: [chgI('rewrite_dream', 'd', 'set_time', 'c'), chgI('wake_ground', 'm', 'woke_up', 't'), chgI('muscle_relax', 'd', 'bedtime', 'd'), chgI('no_scary', 'd', 'hour_before_sleep', 'd'), chgI('evening_worries', 'd', 'evening', 'd', '20:00')] },
    // עישון: "עם חברים" במקום "ברשתות" (תיקון שאישרה בעץ)
    { id: 'smoking', icon: '🚭', category: 'health', time: null, moments: ['stressed', 'meals', 'morning', 'friends'], insteads: [chgI('walk_instead', 'm', 'urge_smoke*', 't'), chgI('water_gum', 'm', 'urge_smoke*', 't'), chgI('one_less', 'd', '', 'c'), chgI('delay10', 'm', 'urge_smoke*', 't')] },
    // 🌙 אכילה בלילה ו-🍽️ רעב (בקשתה 2026-12-16: "פתרון לאכילה בלילה ולרעב"): ארוחת ערב משביעה וארוחת צהריים בלי לדלג
    // (מי שאוכל מעט ביום רעב בלילה), שתייה חמה או נשנוש קטן שתוכנן מראש ברגע עצמו, מטבח שנסגר וצחצוח שיניים, שינה קצת
    // יותר מוקדמת; ולרעב - חלבון בבוקר, כוס מים קודם, לאכול כל 3–4 שעות, נשנוש משביע מוכן, ירקות ולאכול לאט
    { id: 'night_eating', icon: '🌃', category: 'health', time: '22:00', moments: ['evening', 'bedtime', 'woke_night', 'stressed', 'tired'], insteads: [chgI('dinner_protein', 'd', 'evening', 'd', '19:30'), chgI('night_drink', 'm', 'urge_night,woke_night*', 't'), chgI('night_snack', 'm', 'urge_night*', 't'), chgI('kitchen_closed', 'd', 'evening', 'd', '20:00'), chgI('brush_teeth', 'd', 'evening', 'd', '20:30'), chgI('lunch_real', 'd', 'noon', 'd', '13:00'), chgI('sleep_earlier', 'd', 'hour_before_sleep', 'd')] },
    { id: 'hunger', icon: '🍽️', category: 'health', time: null, moments: ['morning', 'noon', 'after_work', 'work', 'stressed'], insteads: [chgI('protein_breakfast', 'd', 'morning', 'd', '08:00'), chgI('water_first', 'm', 'hungry*', 't'), chgI('every_3h', 'd', '', 'd'), chgI('ready_snack', 'm', 'hungry*', 't'), chgI('veg_first', 'd', 'noon,evening', 'd', '13:00'), chgI('slow_eat', 'm', 'hungry*', 't')] },
];
// מסך הבחירה: כל הנושאים בקבוצות לפי תחום, כל קבוצה בצבע משלה (אפשרות 2 שבחרה 2026-12-16). כל נושא בקבוצה אחת בדיוק
const CHG_GROUPS = [
    ['food', ['snacking', 'night_eating', 'hunger', 'sweets']],
    ['night', ['phone_bed', 'late_sleep', 'bad_dreams', 'comparison']],
    ['mind', ['overthinking', 'anger', 'self_critic', 'looks', 'lonely']],
    ['body', ['not_moving', 'low_energy', 'smoking']],
    ['life', ['procrastination', 'late', 'spending', 'messy_home', 'no_me_time']],
];

// ✏️ הציורים (קו אחד, בצבע של הנושא): t_* - 18 הנושאים מהלוח "הגופן והסמלים"; סמלי התוכנית מאותו לוח; והשאר -
// לרגעים ולמה שעוזר. כל ציור הוא תוכן של svg ב-viewBox 0 0 24 24
const CHG_DOT = ' style="stroke-width:2.4"';
const CHG_G = {
    t_phone_bed: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.4"/><path d="M10.5 18.5h3"/><path d="M15 9.5A3.2 3.2 0 1 1 11.5 6a2.5 2.5 0 0 0 3.5 3.5z"/>',
    t_procrastination: '<path d="M7 3h10M7 21h10M8 3v2.5c0 2.8 4 4 4 6.5s-4 3.7-4 6.5V21M16 3v2.5c0 2.8-4 4-4 6.5s4 3.7 4 6.5V21"/>',
    t_snacking: `<path d="M20.5 12.5A8.5 8.5 0 1 1 11.5 3.5a3 3 0 0 0 4 4 3 3 0 0 0 5 5z"/><path d="M8.5 9.5h.01M8 14.5h.01M12.5 12.5h.01M12 17h.01M16.5 16h.01"${CHG_DOT}/>`,
    t_late_sleep: '<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a7.5 7.5 0 0 0 10 10z"/><path d="M15 3.5h3.5L15 7.5h3.5"/>',
    t_looks: '<ellipse cx="12" cy="9.5" rx="5.5" ry="7"/><path d="M12 16.5V21M8.5 21h7M9.8 7l1.6-1.6M9.6 9.8l3.6-3.6"/>',
    t_lonely: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.6 3-5.6 6-5.6s5.4 2 6 5.6"/><circle cx="17.6" cy="8.6" r="2.4" opacity=".4"/><path d="M17.4 14.2c2.3.4 3.6 2.2 3.9 4.8" opacity=".4"/>',
    t_overthinking: '<path d="M10.8 12a1.2 1.2 0 0 1 2.4 0a2.4 2.4 0 0 1-4.8 0a3.6 3.6 0 0 1 7.2 0a4.8 4.8 0 0 1-9.6 0a6 6 0 0 1 12 0"/>',
    t_comparison: '<path d="M12 4v16M8.5 20h7M5 7h14"/><path d="M5 7l-2.5 6M5 7l2.5 6M19 7l-2.5 6M19 7l2.5 6"/><path d="M2.5 13h5a2.5 2.5 0 0 1-5 0zM16.5 13h5a2.5 2.5 0 0 1-5 0z"/>',
    t_self_critic: '<path d="M5 4.5h14a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2h-7.5L7 20.5V17H5a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2z"/><path d="M7.5 11.6l2-2.2 2 2.2 2-2.2 2 2.2 1.4-1.5"/>',
    t_anger: '<path d="M12 2.8c.6 3.4 5 5.6 5 10.2a5 5 0 0 1-10 0c0-2 .9-3.4 1.9-4.4.2 1.9 1.1 2.9 2.2 3.2-.4-3.5.2-6.4.9-9z"/>',
    t_spending: '<path d="M4 7.5h14.5A1.5 1.5 0 0 1 20 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z"/><path d="M4 7.5l9.5-3.4 1.3 3.4"/><path d="M16.3 13.8h.01" style="stroke-width:2.6"/><circle cx="19.2" cy="3.6" r="1.7"/>',
    t_not_moving: '<path d="M3 17.5v-3.2c0-.8.5-1.5 1.3-1.7L8.5 11l1.8-3.6 3.2 1.1.8 2.6 5 1.6c1 .3 1.7 1.3 1.7 2.4v2.4z"/><path d="M3 17.5h18M10.4 12.4l1.5.5M9.4 14.4l1.7.5"/>',
    t_sweets: '<circle cx="12" cy="12" r="4.2"/><path d="M9.1 9.1L4.2 6.8l2.6-2.6zM14.9 14.9l4.9 2.3-2.6 2.6zM10.3 14l3.6-4"/>',
    t_low_energy: '<rect x="2.5" y="7.5" width="16.5" height="9" rx="2"/><path d="M21.5 10.5v3"/><path d="M5.8 10.5v3" style="stroke-width:2.6"/>',
    t_messy_home: '<path d="M3.5 9.5h17l-1.6 9.2a2 2 0 0 1-2 1.8H7.1a2 2 0 0 1-2-1.8z"/><path d="M8 9.5l2.5-5.5M16 9.5l-2.5-5.5M7 13.5h10M8 17h8"/>',
    t_no_me_time: '<path d="M12 21v-8.5"/><path d="M12 12.5c0-4.4 3-7.5 8-7.5 0 4.9-3.1 7.5-8 7.5zM12 15c0-3.3-2.4-5.5-6.5-5.5 0 3.6 2.5 5.5 6.5 5.5z"/>',
    t_late: '<circle cx="12" cy="13" r="7"/><path d="M12 9.5V13l2.5 1.6M4 6l3-3M20 6l-3-3M7.5 19l-1.5 2M16.5 19l1.5 2"/>',
    t_bad_dreams: '<path d="M7 15.5a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 7.6a3.5 3.5 0 0 1 .5 7.9z"/><path d="M12.8 15.5l-2.3 3h3.2l-2.2 3"/>',
    t_smoking: '<rect x="2.5" y="13.5" width="16" height="4" rx="1"/><path d="M14.5 13.5v4M16.5 10c0-1.6 2-1.8 2-3.5s-2-1.9-2-3.5M20 10c0-1.2 1.4-1.5 1.4-2.8"/>',
    // 🌙 אכילה בלילה: ירח ומזלג; 🍽️ רעב: צלחת ריקה בין מזלג לסכין
    t_night_eating: '<path d="M15.5 17A7.5 7.5 0 1 1 9 4.2a6.2 6.2 0 0 0 6.5 12.8z"/><path d="M17.5 3.5v4a1.5 1.5 0 0 0 3 0v-4M19 9v11.5"/>',
    t_hunger: '<circle cx="12" cy="12.5" r="5.2"/><circle cx="12" cy="12.5" r="2.2"/><path d="M2.5 4v4.5a1.5 1.5 0 0 0 3 0V4M4 10v10.5M21.5 4c-1.5.6-2.4 2.5-2.4 5h2.4v11.5"/>',
    // סמלי התוכנית והכפתורים (מהלוח)
    repeat: '<path d="M17 3l3 3-3 3M4 12v-1.5A4.5 4.5 0 0 1 8.5 6H20M7 21l-3-3 3-3M20 12v1.5a4.5 4.5 0 0 1-4.5 4.5H4"/>',
    flag: '<path d="M5 21V4M5 4.5h11.5l-2.2 4 2.2 4H5"/>',
    checkBubble: '<path d="M5 4.5h14a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2h-7.5L7 20.5V17H5a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2z"/><path d="M8.5 11l2.3 2.3 4.7-4.6"/>',
    umbrella: '<path d="M12 3.5a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9zM12 12.5v5.5a2.2 2.2 0 0 0 4.4 0"/>',
    stairs: '<path d="M3.5 20h5v-5h5v-5h5V5h2"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    calendar: '<rect x="4" y="5" width="16" height="15" rx="2.2"/><path d="M4 9.5h16M9 3v4M15 3v4M8 13.5h3M8 16.5h6"/>',
    pencil: '<path d="M4 20l1-4.2L15.6 5.2a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.2 19z"/><path d="M14 6.8l3.2 3.2"/>',
    spark: '<path d="M12 3.5c.7 4.3 2.9 6.6 7.5 7.5-4.6.9-6.8 3.2-7.5 7.5-.7-4.3-2.9-6.6-7.5-7.5 4.6-.9 6.8-3.2 7.5-7.5z"/><path d="M19 3v3.4M17.3 4.7h3.4"/>',
    swap: '<path d="M7 4v14M3.5 14.5L7 18l3.5-3.5M17 20V6M13.5 9.5L17 6l3.5 3.5"/>',
    // כפתורים
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    // רגעים
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    moon: '<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a7.5 7.5 0 0 0 10 10z"/>',
    sunset: '<path d="M3 17h18M7 17a5 5 0 0 1 10 0M12 6.5V9M5.6 10.1l1.5 1.5M18.4 10.1l-1.5 1.5M7.5 20.5h9"/>',
    bubble: `<path d="M5 4.5h14a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2h-7.5L7 20.5V17H5a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01"${CHG_DOT}/>`,
    bolt: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>',
    person: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20.5c.8-4 3.5-6.2 7-6.2s6.2 2.2 7 6.2"/>',
    people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.6 3-5.6 6-5.6s5.4 2 6 5.6"/><circle cx="17.2" cy="8.6" r="2.4"/><path d="M17 14.2c2.3.4 3.6 2.2 3.9 4.8"/>',
    phoneHeart: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.4"/><path d="M10.5 18.5h3"/><path d="M12 13.4l-2.2-2.1a1.4 1.4 0 0 1 2.2-1.8 1.4 1.4 0 0 1 2.2 1.8z"/>',
    plate: '<circle cx="14" cy="12.5" r="6.5"/><circle cx="14" cy="12.5" r="3"/><path d="M4 3.5v5.5a1.5 1.5 0 0 0 3 0V3.5M5.5 10.5v10"/>',
    bag: '<path d="M5 8h14l-1.2 11.2a1.8 1.8 0 0 1-1.8 1.6H8a1.8 1.8 0 0 1-1.8-1.6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
    laptop: '<rect x="4.6" y="4.8" width="14.8" height="10.2" rx="1.8"/><path d="M3.2 15h17.6l1.3 3a.9.9 0 0 1-.8 1.3H2.7a.9.9 0 0 1-.8-1.3z"/><path d="M10.4 17.2h3.2"/>',
    shirt: '<path d="M8.5 3.5L4 6l-1.5 4.5 3 1.2v8.8h13v-8.8l3-1.2L20 6l-4.5-2.5a3.5 3.5 0 0 1-7 0z"/>',
    envelope: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
    waves: '<path d="M3 10c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 15.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
    // 🗼 מגדלור - הכפתור לרגע הקשה (בחירה 20 שלה, 2026-12-16: הרוח הייתה "נעימה מידי לשעת צרה")
    lighthouse: '<path d="M10 7.5h4l1.5 13h-7z"/><path d="M9.5 7.5l2.5-3.5 2.5 3.5M10.6 12h2.8M10.2 16h3.6M4 20.5h16M17 9l3.5-1.5M17 11.5l3.5 1M7 9L3.5 7.5M7 11.5l-3.5 1"/>',
    // מה שעוזר
    wind:'<path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h8"/>',
    phoneAway: '<rect x="3.5" y="3" width="10" height="18" rx="2.2"/><path d="M16 12h5.5M18.5 9l3 3-3 3"/>',
    book: '<path d="M12 6.5c-2-1.6-4.6-2-8-1.8v13c3.4-.2 6 .2 8 1.8 2-1.6 4.6-2 8-1.8v-13c-3.4-.2-6 .2-8 1.8zM12 6.5v13"/>',
    music: '<path d="M9 18V5.5l11-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5v-4M9.5 2.5h5M18.5 6.5L20 5"/>',
    list: `<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" style="stroke-width:2.6"/>`,
    cup: '<path d="M4.5 8.5h12v5a6 6 0 0 1-12 0z"/><path d="M16.5 10h1.5a2.5 2.5 0 0 1 0 5h-1.8M8 2.5c-.6 1.2.6 1.8 0 3M12 2.5c-.6 1.2.6 1.8 0 3"/>',
    apple: '<path d="M12 7.5c-1.5-1.2-5.5-1.5-6.8 2.2-1.1 3.2.6 8.3 3.3 9.8 1.4.8 2.5.2 3.5.2s2.1.6 3.5-.2c2.7-1.5 4.4-6.6 3.3-9.8C17.5 6 13.5 6.3 12 7.5z"/><path d="M12 7.5c0-2 .8-3.6 2.5-4.5"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5v-3a4 4 0 0 1 8 0v3M12 14.5V17"/>',
    walk: '<circle cx="13" cy="4.5" r="1.8"/><path d="M9.5 21l2.5-6.5 3 3.5 1 3M12 14.5l1-5.5-3.5 1.5-2 3M13 9l2.5 3 3 .8"/>',
    screenOff: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8 20.5h8M12 16.5v4M9.5 8l5 5M14.5 8l-5 5"/>',
    alarm: '<circle cx="12" cy="13" r="7"/><path d="M12 9.5V13l2.5 1.6M4 6l3-3M20 6l-3-3"/>',
    drop: '<path d="M12 3.5c3 3.8 6 7.2 6 10.5a6 6 0 0 1-12 0c0-3.3 3-6.7 6-10.5z"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
    unfollow: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.7-3.8 3.3-6 6.5-6s5.8 2.2 6.5 6M16 11h6"/>',
    phoneCall: '<path d="M5 3.5h3l1.5 4-2 1.3a11 11 0 0 0 5.7 5.7l1.3-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 3 5.5a2 2 0 0 1 2-2z"/>',
    note: '<path d="M5 3.5h14v12l-5 5H5z"/><path d="M14 20.5v-5h5M8.5 8h7M8.5 11.5h5"/>',
    door: `<path d="M14 3.5H6.5v17H14M14 3.5l5 1.5v14l-5 1.5z"/><path d="M11.5 12h.01"${CHG_DOT}/>`,
    coin: '<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.2a2.6 2.6 0 0 0-2.5-1.4c-1.4 0-2.5.8-2.5 2s1.1 1.6 2.5 1.9 2.5.8 2.5 2-1.1 2-2.5 2a2.7 2.7 0 0 1-2.6-1.5M12 6.3v1.5M12 16.2v1.5"/>',
    stretch: '<circle cx="12" cy="4.5" r="2"/><path d="M5 7l7 2.8L19 7M12 9.8v4.7l-3 6M12 14.5l3 6"/>',
    choco: '<rect x="6" y="3.5" width="12" height="17" rx="1.6"/><path d="M6 9.2h12M6 14.8h12M12 3.5v17"/>',
    home: '<path d="M4 11l8-6.5 8 6.5V20H4z"/><path d="M10 20v-5h4v5"/>',
    egg: '<path d="M12 3.5c3.5 0 6 5.5 6 9.5a6 6 0 0 1-12 0c0-4 2.5-9.5 6-9.5z"/>',
    drawer: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M10 8h4M10 16h4"/>',
    palette: `<path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.4 0 2-1 1.6-2.1-.5-1.3.4-2.4 1.8-2.4h2a3.1 3.1 0 0 0 3.1-3.1C20.5 7.3 16.7 3.5 12 3.5z"/><path d="M7.5 11.5h.01M10 7.5h.01M14.5 7.5h.01"${CHG_DOT}/>`,
    no: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
    minus: '<circle cx="12" cy="12" r="8.5"/><path d="M8 12h8"/>',
    eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    // מתוקים: תמרים, ענבים, כוס מים, מברשת שיניים, ויוגורט (ל"בא לי מתוק" בכרטיס האוכל)
    yogurt: '<path d="M5 9h14l-1.5 9.8a2 2 0 0 1-2 1.7h-7a2 2 0 0 1-2-1.7z"/><path d="M4 9h16M13 9l3.2-5.5"/>',
    dates: '<path d="M8.6 20.2c-2.6-1.3-3.4-5.4-1.7-9.1s5.4-5.9 8-4.6 3.4 5.4 1.7 9.1-5.4 5.9-8 4.6z"/><path d="M15 6.5c.3-1.6 1.2-2.7 2.6-3.2M9.7 12.4c.8-1.9 2.2-3.2 3.7-3.7"/>',
    grapes: '<circle cx="9" cy="9.5" r="2.5"/><circle cx="14.2" cy="9.5" r="2.5"/><circle cx="11.6" cy="13.8" r="2.5"/><circle cx="6.6" cy="13.8" r="2.4"/><circle cx="16.6" cy="13.8" r="2.4"/><circle cx="11.6" cy="18.3" r="2.4"/><path d="M11.6 7V3.5M11.6 5c1.4-1.6 3.4-1.9 5-1"/>',
    glass: '<path d="M6 3.5h12l-1.6 15.4a1.8 1.8 0 0 1-1.8 1.6H9.4a1.8 1.8 0 0 1-1.8-1.6z"/><path d="M7 9.5c1.7-.9 3.3-.9 5 0s3.3.9 5 0"/>',
    brush: '<path d="M3.5 20.5l9.8-9.8"/><path d="M12.2 11.8l3.5-3.5a1.4 1.4 0 0 1 2 0l2 2a1.4 1.4 0 0 1 0 2l-3.5 3.5z"/><path d="M15.3 7.4l1.8-1.8M17.4 9.5l1.8-1.8M19.5 11.6l1.6-1.6"/>',
};
const CHG_MOMENT_G = { morning: 'sun', dressing: 'shirt', noon: 'sun', work: 'laptop', after_work: 't_low_energy', set_time: 'clock', evening: 'sunset', hour_before_sleep: 'clock', before_sleep: 'moon', bedtime: 'moon', bored: 'bubble', stressed: 'bolt', tired: 't_low_energy', alone: 'person', social: 'phoneHeart', meals: 'plate', weekend: 'calendar', shopping: 'bag', mirror: 't_looks', urge_delay: 't_procrastination', urge_snack: 't_snacking', thoughts_start: 't_overthinking', critic_up: 't_self_critic', anger_up: 't_anger', after_calm: 'waves', urge_buy: 'bag', email: 'envelope', anytime: 'spark', urge_sweet: 't_sweets', asked: 'bubble', planning: 'calendar', urge_smoke: 't_smoking', friends: 'people', once_day: 'repeat', invite: 'envelope', every_day: 'repeat', woke_up: 'moon', urge_night: 't_night_eating', woke_night: 'moon', hungry: 't_hunger' };
const CHG_HELP_G = { phone_out: 'phoneAway', read10: 'book', calm_music: 'music', journal: 'pencil', two_min: 'timer', one_task: 'flag', pomodoro: 'timer', list_evening: 'list', tea: 'cup', fruit: 'apple', kitchen_closed: 'lock', walk5: 'walk', screens_off: 'screenOff', alarm_bed: 'alarm', same_time: 'moon', wind_down: 'drop', kind_line: 'heart', three_good: 'heart', comfy_clothes: 'shirt', care10: 'drop', unfollow: 'unfollow', message_one: 'bubble', class_group: 'people', call: 'phoneCall', say_yes: 'envelope', write_down: 'pencil', worry_time: 'clock', breaths: 'wind', walk_out: 'walk', app_limit: 'timer', no_phone_morning: 'sun', gratitude: 'heart', friend_voice: 'bubble', small_win: 'pencil', not_ten: 'heart', kind_note: 'note', breaths5: 'wind', count10: 'timer', step_out: 'door', say_feel: 'bubble', wait24: 'clock', list_only: 'list', week_sum: 'coin', unsubscribe: 'envelope', walk10: 'walk', stairs: 'stairs', stretch5: 'stretch', dance: 'music', fruit2: 'apple', one_square: 'choco', not_home: 'home', protein: 'egg', dates2: 'dates', frozen_fruit: 'grapes', water_wait: 'glass', brush_teeth: 'brush', water_morning: 'cup', sun10: 'sun', same_sleep: 'moon', short_walk: 'walk', tidy5: 't_messy_home', dishes: 'plate', one_place: 'home', one_drawer: 'drawer', me15: 't_no_me_time', hobby_week: 'palette', walk_alone: 'walk', say_no: 'no', leave10: 'door', prep_evening: 'list', alarm_early: 'alarm', buffer: 'calendar', walk_instead: 'walk', water_gum: 'cup', one_less: 'minus', delay10: 'timer', hand_heart: 'heart', fair_line: 'swap', name_it: 'bubble', ground5: 'eye', busy_hands: 'palette', rewrite_dream: 'pencil', wake_ground: 'wind', muscle_relax: 'stretch', no_scary: 'screenOff', evening_worries: 'note', dinner_protein: 'egg', night_drink: 'cup', night_snack: 'yogurt', lunch_real: 'plate', sleep_earlier: 'moon', protein_breakfast: 'egg', water_first: 'glass', every_3h: 'clock', ready_snack: 'bag', veg_first: 'apple', slow_eat: 'timer' };
// 🍎 הסמל של היעד = הסמל של מה שעוזר (העיקרי), לא של הנושא (בקשתה 2026-12-06: "למה יש פה עוגיה?... אם זה פרי או ירק
// בטח ובטח שלא יהיה שם עוגייה"). מה שנכתב במילים שלי - 🌱 (הרגל חדש)
const CHG_I_ICON = { phone_out: '🔌', read10: '📖', calm_music: '🎵', journal: '📓', two_min: '⏱️', one_task: '🎯', pomodoro: '⏲️', list_evening: '📝', tea: '🍵', fruit: '🍎', kitchen_closed: '🕗', walk5: '🚶', screens_off: '📵', alarm_bed: '⏰', same_time: '🛏️', wind_down: '🛁', kind_line: '💗', three_good: '🌟', comfy_clothes: '👕', care10: '🧴', unfollow: '🧹', message_one: '💬', class_group: '👥', call: '📞', say_yes: '💌', write_down: '✍️', worry_time: '🕰️', breaths: '🌬️', walk_out: '🌳', app_limit: '⌛', no_phone_morning: '🌅', gratitude: '💛', friend_voice: '🤗', small_win: '🏅', not_ten: '😌', kind_note: '💝', breaths5: '🌬️', count10: '🔟', step_out: '🚪', say_feel: '💬', wait24: '⏳', list_only: '📋', week_sum: '💰', unsubscribe: '📭', walk10: '🚶', stairs: '🪜', stretch5: '🧘', dance: '💃', fruit2: '🍓', one_square: '🍫', not_home: '🛒', protein: '🥚', dates2: '🌴', frozen_fruit: '🍇', water_wait: '💧', brush_teeth: '🪥', water_morning: '💧', sun10: '☀️', same_sleep: '🛏️', short_walk: '🚶', tidy5: '🧹', dishes: '🍽️', one_place: '📦', one_drawer: '🗄️', me15: '☕', hobby_week: '🎨', walk_alone: '🎧', say_no: '✋', leave10: '🏃', prep_evening: '🎒', alarm_early: '⏰', buffer: '📅', walk_instead: '🚶', water_gum: '💧', one_less: '📉', delay10: '⏳', hand_heart: '🤍', fair_line: '⚖️', name_it: '🏷️', ground5: '👀', busy_hands: '🧩', rewrite_dream: '📝', wake_ground: '🌬️', muscle_relax: '🧘', no_scary: '📺', evening_worries: '📓', dinner_protein: '🥚', night_drink: '🍵', night_snack: '🥣', lunch_real: '🍲', sleep_earlier: '😴', protein_breakfast: '🍳', water_first: '💧', every_3h: '⏰', ready_snack: '🥜', veg_first: '🥗', slow_eat: '🍽️' };
function chgGoalIcon(insteadId) { return (insteadId && CHG_I_ICON[insteadId]) || '🌱'; }
// 🏷️ השם של התוכנית = מה שמפריע, לא מה שעוזר (בקשתה 2026-12-07: "אל תרשום משהו עם חלבון - תרשום במקומו את מה שמפריע
// יותר חשוב - ברגע שמתחשק מתוק במקרה הזה - תחליף הכל"): רגע שהוא עצמו מה שמפריע ("ברגע שמתחשק מתוק") - הרגע; אחרת -
// הנושא ("גלילה במיטה"), או מה שכתבו במילים שלהם. "ברגע שמרגישים שזה עולה" לא אומר לבד מה עולה - שם הנושא (כעס).
// מה שעוזר נשאר ב"אז…", בתזכורת וב-✓ של השגרה
const CHG_NAME_MOMENTS = ['urge_delay', 'urge_snack', 'urge_sweet', 'urge_buy', 'urge_smoke', 'thoughts_start', 'critic_up', 'woke_up', 'urge_night', 'woke_night', 'hungry'];
function chgPlanName(momentKey, moment, bother, instead) {
    const m = String(moment || '').trim();
    if (momentKey && CHG_NAME_MOMENTS.includes(momentKey) && m) return m.slice(0, 80);
    return String(bother || '').trim().slice(0, 80) || m.slice(0, 80) || String(instead || '').trim();
}
// הרגע של תוכנית ישנה (בלי mk) - לפי הטקסט שלו בשפה של עכשיו
function chgMomentKeyOf(p) {
    if (p && p.mk) return p.mk;
    const m = String((p && p.moment) || '').trim();
    return m ? CHG_NAME_MOMENTS.find(k => t('chg_m_' + k) === m) || null : null;
}
function chgSvg(name, cls) {
    return `<svg class="chg-ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${CHG_G[name] || CHG_G.spark}</svg>`;
}
function chgTopicGlyph(id) { return CHG_G['t_' + id] ? 't_' + id : 'wind'; }
const CHG_BACK_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';

// השעה של רגע (ל"כל יום"). רגע בלי שעה (פעם ביום כשנוח, מתי שבא, בסופ"ש) - בלי שורת השעה
const CHG_MOMENT_TIME = { morning: '08:00', dressing: '07:30', noon: '13:00', work: '09:00', after_work: '18:00', set_time: '18:00', evening: '20:30', hour_before_sleep: '21:30', before_sleep: '22:00', bedtime: '22:30' };
const CHG_GENERIC_MOMENTS = ['morning', 'evening', 'bedtime', 'bored', 'stressed', 'tired'];
// מה שצריך לדעת על ה"במקום" שנבחר (= הדבר הראשון שעוזר): סוג, רגעים, סולם. מה שכתבו לבד - כל יום, הרגעים של הנושא והסולם הכללי
function chgSpec() {
    const tp = chgTopic();
    const it = tp && chg.insteadId ? tp.insteads.find(x => x.id === chg.insteadId) : null;
    if (!it) return { k: 'd', moments: tp ? tp.moments : CHG_GENERIC_MOMENTS, day: false, none: false, lad: 'old', time: tp ? tp.time : '21:00', item: null };
    const ctx = it.when.endsWith('*');
    const own = it.when.replace('*', '').split(',').filter(Boolean);
    const moments = it.when === 'day' ? [] : [...new Set(own.concat(ctx ? tp.moments : []))];
    return { k: it.k, moments, day: it.when === 'day', none: !it.when, lad: it.lad, time: it.time, item: it };
}
// השעה כשבוחרים רגע: ב"כל יום" - השעה של "במקום" (לרגע הראשון שלו) או של הרגע; ברגע שזה קורה / פעם בשבוע - בלי שעה
function chgTimeFor(spec, key) {
    if (spec.k !== 'd') return null;
    if (!spec.item) return spec.time;
    if (spec.time && key === spec.moments[0]) return spec.time;
    return CHG_MOMENT_TIME[key] || null;
}
// השעה של התוכנית: כל יום - השעה שנבחרה; פעם בשבוע עם "לקבוע שעה" (שיחת טלפון) - רק כשהמתג דלוק
function chgPlanTime(spec) {
    if (spec.k === 'd') return chg.time || null;
    if (spec.k === 'w' && spec.item && spec.item.optTime && chg.timeOn) return chg.time || spec.item.time || null;
    return null;
}
// ״3 דברים טובים מהיום״ כעיקרי (השוואה לאחרים) - מתג שמחבר לחלון של האפליקציה בשעה שבוחרים (calPrefs.gtAt, ר' home.js)
function chgIsGratitude(id) { return id === 'gratitude'; }
function chgWeekdayName(d, style) { return new Date(2026, 9, 4 + d).toLocaleDateString(currentLang, { weekday: style || 'long' }); }
function chgRungs(spec) {
    if (spec.lad === 't') return [1, 2, 3].map(n => t('chg_l_trig_' + n));
    if (spec.lad === 'd') return [1, 2, 3].map(n => t('chg_l_daily_' + n));
    if (spec.lad === 'c') return [1, 2, 3].map(n => t(`chg_l_${spec.item.id}_${n}`));
    return [t('chg_rung').replace('{week}', 1).replace('{n}', 3), t('chg_rung').replace('{week}', 2).replace('{n}', 5), t('chg_rung_daily').replace('{week}', 3)];
}
let chg = null;
function chgEsc(s) { return escapeHtmlForReport(s == null ? '' : String(s)); }
function chgTopic() { return chg && chg.topicId ? CHG_TOPICS.find(x => x.id === chg.topicId) || null : null; }
function chgAddMinutes(time, mins) {
    const [h, m] = String(time || '00:00').split(':').map(Number);
    const total = ((((h || 0) * 60 + (m || 0) + mins) % 1440) + 1440) % 1440;
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
// הטקסט של דבר שעוזר: מהרשימה - בשפה של עכשיו; מה שכתבו - כמו שכתבו
function chgHelpText(h) { return h ? (h.id ? t('chg_i_' + h.id) : (h.text || '')) : ''; }

// topicId - נפתח ישר ב"מה יעזור" של נושא (מ"בא לי מתוק" בכרטיס האוכל: sweets); "חזרה" מגיעה לבחירת הנושא כרגיל
function openChangeFlow(topicId) {
    chg = { step: 'topic', topicId: null, bother: '', helpers: [], moment: '', momentKey: null, time: '21:00', weekday: new Date().getDay(), instead: '', insteadId: null, why: '', planB: '', routine: true, own: false, timeOn: false, gt: null, len: '3w', lenWeeks: 5 };
    const tp0 = topicId ? CHG_TOPICS.find(x => x.id === topicId) : null;
    if (tp0) { chg.topicId = tp0.id; chg.bother = t('chg_t_' + tp0.id); chg.time = tp0.time; chg.step = 'help'; }
    chgArr = null;
    const layer = chgLayerEl();
    layer.setAttribute('aria-label', t('chg_title'));
    layer.classList.remove('hidden');
    chgRender();
}
// המסך המלא של "מה מפריע לי" - גם לבנייה וגם לחצים של מפת הפתרונות (openChgArrows)
function chgLayerEl() {
    let layer = document.getElementById('chg-layer');
    if (!layer) {
        layer = document.createElement('div');
        layer.id = 'chg-layer';
        layer.className = 'chg-layer';
        layer.setAttribute('role', 'dialog');
        layer.setAttribute('aria-modal', 'true');
        layer.addEventListener('keydown', e => { if (e.key === 'Escape') { if (chgArr) closeChgArrows(); else closeChangeFlow(); } });
        (document.querySelector('.phone-wrapper') || document.body).appendChild(layer);
    }
    return layer;
}
function closeChangeFlow() {
    if (typeof nmCloseTimePickers === 'function') nmCloseTimePickers();
    const layer = document.getElementById('chg-layer');
    if (layer) layer.classList.add('hidden');
    chg = null;
}
// בחירה → מה יעזור → מתי (והתוכנית). "במקום" בלי רגע (כל יום, בלי רגע מסוים) - בשלב "מתי" רק התוכנית
function chgSteps() { return ['topic', 'help', 'when']; }
function chgGo(step) {
    if (typeof nmCloseTimePickers === 'function') nmCloseTimePickers();
    if (step === 'when') chgPrepareWhen();
    chg.step = step;
    chgRender();
    const sheet = document.querySelector('#chg-layer .chg-sheet');
    if (sheet) sheet.scrollTop = 0;
}
function chgBack() { const s = chgSteps(); const i = s.indexOf(chg.step); if (i <= 0) closeChangeFlow(); else chgGo(s[i - 1]); }
// ברירת המחדל של "מתי" לעיקרי שנבחר: הרגע הראשון שמתאים לו (והשעה שלו), יום בשבוע, או "כל יום" כשאין רגע
function chgPrepareWhen() {
    const spec = chgSpec();
    if (spec.none) { chg.moment = t('chg_m_every_day'); chg.momentKey = 'every_day'; chg.time = null; chg.momentOther = false; return; }
    if (spec.day) { chg.momentKey = 'day'; chg.moment = t('chg_weekday_once').replace('{day}', chgWeekdayName(chg.weekday)); chg.time = null; chg.momentOther = false; return; }
    if (chg.momentKey && (spec.moments.includes(chg.momentKey) || chg.momentKey === 'own')) return;
    if (chg.momentOther && chg.moment) { chg.momentKey = 'own'; return; }
    const key = spec.moments[0];
    chg.momentKey = key || null;
    chg.moment = key ? t('chg_m_' + key) : '';
    chg.time = chgTimeFor(spec, key);
}
// הראשון ברשימה של מה שעוזר הוא העיקרי (ה"במקום" של העץ): כשהוא מתחלף - גם הרגע, השעה ו"אם קשה" מתחילים מחדש
function chgSyncMain() {
    const h1 = chg.helpers[0] || null;
    const id = h1 && h1.id ? h1.id : null;
    if (id !== chg.insteadId || !h1) chgResetWhen();
    chg.insteadId = id;
    chg.instead = chgHelpText(h1);
}

// צ'יפים לבחירה אחת, עם "אחר" שפותח שדה (כמו כל בחירה קבועה באפליקציה)
// options: [[key, label, glyph]]; noOther - בלי "אחר" (ימי השבוע - הרשימה שלמה); aria - השם של הקבוצה לקוראי מסך
function chgChips(name, options, current, otherOn, noOther, aria) {
    return `<div class="chg-chips" role="radiogroup"${aria ? ` aria-label="${chgEsc(aria)}"` : ''}>${options.map(([key, label, g]) => `<button type="button" class="chg-chip${!otherOn && current === key ? ' on' : ''}" role="radio" aria-checked="${!otherOn && current === key}" data-${name}="${chgEsc(key)}">${g ? chgSvg(g) : ''}<span>${chgEsc(label)}</span></button>`).join('')}${noOther ? '' : `<button type="button" class="chg-chip is-dashed${otherOn ? ' on' : ''}" role="radio" aria-checked="${!!otherOn}" data-${name}-other="1">${chgSvg('pencil')}<span>${chgEsc(t('nm_other'))}</span></button>`}</div>`;
}
function chgRender() {
    const layer = document.getElementById('chg-layer');
    if (!layer || !chg) return;
    const tp = chgTopic();
    const steps = chgSteps();
    const idx = steps.indexOf(chg.step);
    const dots = steps.map((s, i) => `<i class="${i < idx ? 'on' : i === idx ? 'on now' : ''}"></i>`).join('');
    const head = `<div class="chg-top"><button type="button" class="chg-icon-btn" data-act="back" aria-label="${chgEsc(t('gv_back'))}">${CHG_BACK_SVG}</button><span class="chg-dots" aria-hidden="true">${dots}</span><button type="button" class="chg-icon-btn" data-act="close" aria-label="${chgEsc(t('close_btn'))}">${chgSvg('x')}</button></div>`;
    let body = '';
    let nextLabel = t('chg_next');
    if (chg.step === 'topic') {
        // 🧩 אריחים לפי תחום (הבחירה שלה 2026-12-16, אפשרות 2): כל הנושאים בקבוצות, כל קבוצה בצבע רך משלה
        const tile = x => `<button type="button" class="chg-gtile${chg.topicId === x.id ? ' on' : ''}" data-topic="${x.id}" aria-pressed="${chg.topicId === x.id}"><span class="chg-gtile-ic">${chgSvg(chgTopicGlyph(x.id))}</span><span class="chg-gtile-t">${chgEsc(t('chg_t_' + x.id))}</span></button>`;
        body = `<h1 class="chg-title chg-dirt">${chgEsc(t('chg_title'))}</h1>
            <p class="chg-sub chg-dirt">${chgEsc(t('chg_q_topic'))}</p>
            <div class="chg-groups">${CHG_GROUPS.map(([g, ids]) => `<section class="chg-grp is-${g}" aria-labelledby="chg-grp-${g}"><h2 class="chg-grp-t" id="chg-grp-${g}">${chgEsc(t('chg_grp_' + g))}</h2><div class="chg-gtiles">${ids.map(id => CHG_TOPICS.find(x => x.id === id)).filter(Boolean).map(tile).join('')}</div></section>`).join('')}
            <button type="button" class="chg-gtile is-own${chg.own ? ' on' : ''}" data-topic="own" aria-pressed="${!!chg.own}"><span class="chg-gtile-ic">${chgSvg('pencil')}</span><span class="chg-gtile-t">${chgEsc(t('chg_own_words'))}</span></button></div>
            ${chg.own ? `<textarea class="chg-input chg-grow" id="chg-own" rows="1" maxlength="80" placeholder="${chgEsc(t('chg_own_ph'))}" aria-label="${chgEsc(t('chg_own_ph'))}">${chgEsc(chg.bother)}</textarea>` : ''}
            <button type="button" class="chg-ai-btn" data-act="ai">${chgSvg('spark')}<span>${chgEsc(t('chg_ai_btn'))}${isPremiumUser || cachedChangeAiLifetimeUsed < CHANGE_AI_FREE_LIFETIME_LIMIT ? '' : ' 🔒'}</span></button>`;
    } else if (chg.step === 'help') {
        const opts = tp ? tp.insteads : [];
        const ownIdx = chg.helpers.findIndex(h => !h.id);
        const badge = i => i >= 0 ? `<span class="chg-badge" aria-hidden="true">${i + 1}</span>` : '';
        const card = x => { const i = chg.helpers.findIndex(h => h.id === x.id); return `<button type="button" class="chg-help${i >= 0 ? ' on' : ''}" data-help="${x.id}" aria-pressed="${i >= 0}">${chgSvg(CHG_HELP_G[x.id] || 'spark')}<span class="chg-help-t">${chgEsc(t('chg_i_' + x.id))}</span>${badge(i)}</button>`; };
        body = `<h1 class="chg-title is-start chg-dirt">${chgEsc(t('chg_q_help'))}</h1>
            ${opts.length ? `<div class="chg-helps">${opts.map(card).join('')}<button type="button" class="chg-help is-dashed${ownIdx >= 0 ? ' on' : ''}" data-help-other="1" aria-pressed="${ownIdx >= 0}">${chgSvg('pencil')}<span class="chg-help-t">${chgEsc(t('nm_other'))}</span>${badge(ownIdx)}</button></div>` : ''}
            ${ownIdx >= 0 || !opts.length ? `<textarea class="chg-input chg-grow" id="chg-help-own" rows="1" maxlength="80" placeholder="${chgEsc(t('chg_instead_ph'))}" aria-label="${chgEsc(t('chg_instead_ph'))}">${chgEsc(ownIdx >= 0 ? chg.helpers[ownIdx].text : '')}</textarea>` : ''}`;
    } else {
        const spec = chgSpec();
        let when = '';
        const timeRow = () => `<div class="chg-time-row"><span class="chg-time-lbl">${chgSvg('clock')}<span>${chgEsc(t('chg_time_label'))}</span></span>${typeof nmTimeBtnHtml === 'function' ? nmTimeBtnHtml('chg-time', chg.time, t('chg_time_label'), chgTimePicked) : `<input type="time" id="chg-time-native" value="${chgEsc(chg.time)}">`}</div>`;
        if (spec.day) {
            const days = [0, 1, 2, 3, 4, 5, 6].map(d => [String(d), chgWeekdayName(d)]);
            when = `<h1 class="chg-title is-start chg-dirt">${chgEsc(t('chg_q_day'))}</h1>${chgChips('weekday', days, String(chg.weekday), false, true)}`;
            // ⏰ שעה לא חובה (שיחת טלפון): מתג "לקבוע שעה", ורק כשהוא דלוק - השעה
            if (spec.item && spec.item.optTime) when += `<label class="chg-switch"><input type="checkbox" id="chg-time-on"${chg.timeOn ? ' checked' : ''}><span>${chgEsc(t('chg_time_optional'))}</span></label>${chg.timeOn && chg.time ? timeRow() : ''}`;
        } else if (!spec.none) {
            const opts = spec.moments.map(k => [k, t('chg_m_' + k), CHG_MOMENT_G[k] || 'clock']);
            const other = chg.momentOther || chg.momentKey === 'own';
            when = `<h1 class="chg-title is-start chg-dirt">${chgEsc(t(spec.k === 'm' ? 'chg_q_moment' : 'chg_q_when_do'))}</h1>${chgChips('moment', opts, chg.momentKey, other)}
                ${other ? `<textarea class="chg-input chg-grow" id="chg-moment-own" rows="1" maxlength="60" placeholder="${chgEsc(t('chg_moment_ph'))}" aria-label="${chgEsc(t('chg_moment_ph'))}">${chgEsc(chg.momentKey === 'own' ? chg.moment : '')}</textarea>` : ''}
                ${chg.time && spec.k === 'd' ? timeRow() : ''}`;
        } else when = `<h1 class="chg-title is-start chg-dirt">${chgEsc(t('chg_plan_title'))}</h1>`;
        if (!chg.planB) chg.planB = spec.item ? t('chg_h_' + spec.item.id) : tp ? t('chg_b_' + tp.id) : '';
        const time = chgPlanTime(spec);
        const end = chgLenEnd(chg.len, chg.lenWeeks);
        const routineLabel = chgRoutineLabel(spec.k, time);
        // 🌙 "3 דברים טובים מהיום": המתג דלוק מההתחלה בפרימיום (בלי פרימיום - כבוי, ונגיעה פותחת את פרימיום)
        if (chg.gt === null) chg.gt = !!(typeof isPremiumUser !== 'undefined' && isPremiumUser);
        const gtSwitch = chgIsGratitude(chg.insteadId) && time ? `<label class="chg-switch"><input type="checkbox" id="chg-gt"${chg.gt ? ' checked' : ''}><span>${chgEsc(t('chg_gt_link'))}</span></label>` : '';
        body = `${when}
            <label class="chg-label">${chgEsc(t('chg_why_label'))}<textarea class="chg-input chg-grow" id="chg-why" rows="1" maxlength="120" placeholder="${chgEsc(t('chg_why_ph'))}">${chgEsc(chg.why)}</textarea></label>
            <div class="chg-card-in chg-ifthen"><span>${chgEsc(t('chg_if'))}</span><b>${chgEsc(chg.moment)}${time ? ` · <bdi dir="ltr">${chgEsc(time)}</bdi>` : ''}</b><span>${chgEsc(t('chg_then'))}</span><b>${chgEsc(chg.instead)}</b></div>
            <div class="chg-label chg-len"><span>${chgEsc(t('chg_len_q'))}</span>${chgLenChips('len', chg.len, chg.len === 'own', chg.lenWeeks, t('chg_len_q'))}</div>
            ${chgSummaryHtml(spec.k, time, chg.weekday, end, { rungs: chgRungs(spec), help2: chg.helpers.slice(1).map(chgHelpText).filter(Boolean), })}
            <label class="chg-label"><span class="chg-label-ic">${chgSvg('umbrella')}<span>${chgEsc(t('chg_planb_label'))}</span></span><textarea class="chg-input chg-grow" id="chg-planb" rows="1" maxlength="120">${chgEsc(chg.planB)}</textarea></label>
            <label class="chg-switch"><input type="checkbox" id="chg-routine" ${chg.routine ? 'checked' : ''}><span>${chgEsc(routineLabel)}</span></label>
            ${gtSwitch}`;
        nextLabel = t('chg_create_moment_btn');
    }
    layer.innerHTML = `<div class="chg-sheet">${head}<div class="chg-body">${body}</div><button type="button" class="chg-next" data-act="next">${chgEsc(nextLabel)}</button></div>`;
    chgWire(layer);
}
// שעה שנבחרה (השעון עדיין פתוח - בלי לצייר מחדש): מתעדכנים רק "כש… אז…", שורת "כל יום" והמתג של השגרה
function chgTimePicked(v) {
    if (!chg) return;
    chg.time = v;
    const layer = document.getElementById('chg-layer');
    if (!layer) return;
    const kind = chgSpec().k;
    const when = layer.querySelector('.chg-ifthen b');
    if (when) when.innerHTML = `${chgEsc(chg.moment)} · <bdi dir="ltr">${chgEsc(v)}</bdi>`;
    const first = layer.querySelector('.chg-sum li .chg-sum-t');
    if (first) first.innerHTML = `${chgEsc(chgHowText(kind, chg.weekday))} · <bdi dir="ltr">${chgEsc(v)}</bdi>`;
    const sw = layer.querySelector('#chg-routine + span');
    if (sw) sw.textContent = chgRoutineLabel(kind, v);
}
// "כל יום" / "יום ראשון · פעם בשבוע" / "בכל פעם שזה קורה", והמתג של "השגרה שלי" (עם השעה כשיש)
function chgHowText(kind, weekday) {
    return kind === 'w' ? t('chg_weekday_once').replace('{day}', chgWeekdayName(weekday)) : kind === 'm' ? t('chg_sum_each_time') : t('chg_m_every_day');
}
function chgRoutineLabel(kind, time) {
    if (kind === 'w') { const l = t('chg_routine_label_week').replace('{day}', chgWeekdayName(chg ? chg.weekday : new Date().getDay())); return time ? `${l} · ${time}` : l; }
    return time ? t('chg_routine_label').replace('{time}', time) : t('chg_routine_label_notime');
}
function chgReadFields() {
    const v = id => { const el = document.getElementById(id); return el ? el.value.trim() : null; };
    if (chg.step === 'topic' && chg.own) chg.bother = v('chg-own') || '';
    if (chg.step === 'help') {
        const own = v('chg-help-own');
        if (own !== null) {
            const i = chg.helpers.findIndex(h => !h.id);
            if (i >= 0) chg.helpers[i] = { id: null, text: own };
            else if (!chgTopic()) chg.helpers = own ? [{ id: null, text: own }] : [];
        }
        chgSyncMain();
    }
    if (chg.step === 'when') {
        const own = v('chg-moment-own'); if (own !== null) { chg.moment = own; chg.momentKey = 'own'; }
        const nat = v('chg-time-native'); if (nat) chg.time = nat;
        chg.why = v('chg-why') || '';
        const b = v('chg-planb'); if (b !== null) chg.planB = b;
        const sw = document.getElementById('chg-routine'); if (sw) chg.routine = sw.checked;
        const gt = document.getElementById('chg-gt'); if (gt) chg.gt = gt.checked;
        const lw = document.querySelector('#chg-layer [data-len-weeks]');
        if (lw && chg.len === 'own') { const n = chgLenWeeksOk(lw.value); if (n) chg.lenWeeks = n; }
    }
}
function chgWire(layer) {
    layer.querySelectorAll('[data-topic]').forEach(b => b.onclick = () => {
        chgReadFields();
        const id = b.dataset.topic;
        if (id === 'own') {
            if (!chg.own) { chg.helpers = []; chg.insteadId = null; chg.instead = ''; chgResetWhen(); }
            chg.own = true; chg.topicId = null; chgRender(); document.getElementById('chg-own')?.focus(); return;
        }
        if (chg.topicId !== id) { chg.helpers = []; chg.instead = ''; chg.insteadId = null; chgResetWhen(); chg.time = CHG_TOPICS.find(x => x.id === id).time; }
        chg.own = false; chg.topicId = id; chg.bother = t('chg_t_' + id);
        chgGo('help');
    });
    const on = (sel, fn) => layer.querySelectorAll(sel).forEach(b => b.onclick = () => { chgReadFields(); fn(b); chgRender(); });
    // עד 6 דברים שעוזרים (2026-12-16, בקשתה: "ואם בא לי לבחור ביותר מ-2?" - כמו מספר הפתרונות בכרטיס, CHG_ARROWS_MAX);
    // נגיעה במסומן מורידה אותו (והבאים בתור עולים מקום)
    on('[data-help]', b => {
        const id = b.dataset.help;
        const i = chg.helpers.findIndex(h => h.id === id);
        if (i >= 0) chg.helpers.splice(i, 1);
        else if (chg.helpers.length < CHG_ARROWS_MAX) chg.helpers.push({ id, text: '' });
        else { showAppToast(t('chg_help_max')); return; }
        chgSyncMain();
    });
    on('[data-help-other]', () => {
        const i = chg.helpers.findIndex(h => !h.id);
        if (i >= 0) chg.helpers.splice(i, 1);
        else if (chg.helpers.length < CHG_ARROWS_MAX) chg.helpers.push({ id: null, text: '' });
        else { showAppToast(t('chg_help_max')); return; }
        chgSyncMain();
    });
    on('[data-moment]', b => { const k = b.dataset.moment; chg.momentKey = k; chg.moment = t('chg_m_' + k); chg.momentOther = false; chg.time = chgTimeFor(chgSpec(), k); });
    on('[data-moment-other]', () => { if (chg.momentKey !== 'own') chg.moment = ''; chg.momentKey = 'own'; chg.momentOther = true; });
    on('[data-weekday]', b => { chg.weekday = Number(b.dataset.weekday); chg.momentKey = 'day'; chg.moment = t('chg_weekday_once').replace('{day}', chgWeekdayName(chg.weekday)); });
    // ⏳ כמה זמן לנסות; "אחר" - מספר שבועות, והתאריך של "עד…" מתעדכן תוך כדי הקלדה
    on('[data-len]', b => { chg.len = b.dataset.len; });
    on('[data-len-other]', () => { chg.len = 'own'; if (!chgLenWeeksOk(chg.lenWeeks)) chg.lenWeeks = 5; });
    layer.querySelectorAll('[data-len-other]').forEach(b => b.addEventListener('click', () => setTimeout(() => layer.querySelector('[data-len-weeks]')?.select(), 0)));
    const lenIn = layer.querySelector('[data-len-weeks]');
    if (lenIn) {
        lenIn.addEventListener('input', () => { const n = chgLenWeeksOk(lenIn.value); if (n && chg) { chg.lenWeeks = n; chgShowEnd(layer); } });
        lenIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); lenIn.blur(); } });
    }
    layer.querySelectorAll('[data-help-other]').forEach(b => b.addEventListener('click', () => setTimeout(() => document.getElementById('chg-help-own')?.focus(), 0)));
    layer.querySelectorAll('[data-moment-other]').forEach(b => b.addEventListener('click', () => setTimeout(() => document.getElementById('chg-moment-own')?.focus(), 0)));
    layer.querySelectorAll('.chg-grow').forEach(el => {
        const fit = () => { el.style.height = 'auto'; el.style.height = (el.scrollHeight + 2) + 'px'; };
        fit(); el.addEventListener('input', fit);
        el.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
    });
    // ⏰ "לקבוע שעה" (פעם בשבוע) - דלוק: השעה מופיעה (ברירת המחדל של "במקום"); כבוי - בלי שעה
    const timeOn = layer.querySelector('#chg-time-on');
    if (timeOn) timeOn.onchange = () => { chgReadFields(); chg.timeOn = timeOn.checked; if (chg.timeOn && !chg.time) { const sp = chgSpec(); chg.time = (sp.item && sp.item.time) || '18:00'; } chgRender(); };
    // 🌙 "3 דברים טובים מהיום" - בלי פרימיום: המתג חוזר לכבוי ונפתח המסך של פרימיום
    const gtSw = layer.querySelector('#chg-gt');
    if (gtSw) gtSw.onchange = () => {
        if (gtSw.checked && !(typeof isPremiumUser !== 'undefined' && isPremiumUser)) { gtSw.checked = false; chg.gt = false; if (typeof openPremiumUpgradeModal === 'function') openPremiumUpgradeModal(); return; }
        chg.gt = gtSw.checked;
    };
    // השם של מה שעוזר שנכתב לבד - מתעדכן ב"כש… אז…" בלי לצייר מחדש
    const ownHelp = layer.querySelector('#chg-help-own');
    if (ownHelp) ownHelp.addEventListener('input', () => chgReadFields());
    layer.querySelector('[data-act="back"]').onclick = () => { chgReadFields(); chgBack(); };
    layer.querySelector('[data-act="close"]').onclick = closeChangeFlow;
    const ai = layer.querySelector('[data-act="ai"]');
    if (ai) ai.onclick = () => chgOpenAi();
    layer.querySelector('[data-act="next"]').onclick = e => chgNext(e.currentTarget);
}
function chgNext(btn) {
    chgReadFields();
    if (chg.step === 'topic') {
        if (!chg.topicId && (!chg.own || !chg.bother)) { showAppToast(t('chg_need_topic'), 'error'); return; }
        chgGo('help');
    } else if (chg.step === 'help') {
        chg.helpers = chg.helpers.filter(h => h.id || (h.text || '').trim());
        chgSyncMain();
        if (!chg.helpers.length) { showAppToast(t('chg_need_help'), 'error'); chgRender(); return; }
        chgGo('when');
    } else {
        if (!chg.moment) { showAppToast(t('chg_need_moment'), 'error'); return; }
        chgCreate(btn);
    }
}
function chgResetWhen() { chg.moment = ''; chg.momentKey = null; chg.momentOther = false; chg.planB = ''; }
// 🗓️ כמה פעמים, עד מתי והבדיקה השבועית - כתוב בתוכנית ובכרטיס של היעד (לפי בקשה מפורשת, 2026-12-05: "מתי זה נגמר? פעם בשבוע?
// לא היה רשום סיום, אני רוצה שהכל יהיה"). שלב אחד מהסולם בכל שבוע
// ⏳ כמה זמן לנסות - בוחרים (בקשתה 2026-12-07: "אולי עדיף שהמשתמש יחליט לכל מה שמפריע לו לנסות ולראות לדוגמא שבוע שבועיים
// וכך הלאה"): שבוע, שבועיים, 3 שבועות (כמו עד עכשיו, ברירת המחדל), חודש, או "אחר" עם מספר שבועות (1–52)
const CHG_LENS = ['1w', '2w', '3w', '1m'];
const CHG_LEN_WEEKS = { '1w': 1, '2w': 2, '3w': 3 };
function chgLenWeeksOk(n) { const x = Math.round(Number(n)); return x >= 1 && x <= 52 ? x : null; }
// היום האחרון של התקופה: X שבועות מהיום, וחודש - אותו תאריך בחודש הבא (31 בינואר → הסוף של פברואר)
function chgLenEnd(len, weeks, from) {
    const d = new Date(`${from || getLocalDateString()}T00:00:00`);
    if (len === '1m') {
        const day = d.getDate();
        d.setDate(1);
        d.setMonth(d.getMonth() + 1);
        d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
    } else d.setDate(d.getDate() + 7 * (len === 'own' ? (chgLenWeeksOk(weeks) || 3) : (CHG_LEN_WEEKS[len] || 3)));
    return getLocalDateString(d);
}
function chgDateText(dateStr) { return new Date(`${String(dateStr).slice(0, 10)}T00:00:00`).toLocaleDateString(currentLang, { day: 'numeric', month: 'long' }); }
// הצ'יפים של "כמה זמן": בבנייה ("כמה זמן לנסות?", מסומן), ובכרטיס של התוכנית - "להמשיך עוד?" כשהתקופה נגמרה ו"להתחיל שוב?"
// אחרי "זה כבר לא מפריע לי". "אחר" פותח מספר שבועות (בכרטיס - עם "שמירה")
function chgLenChips(name, cur, otherOn, weeks, aria, withSave) {
    const unit = t('chg_len_unit');
    return `${chgChips(name, CHG_LENS.map(k => [k, t('chg_len_' + k)]), cur, otherOn, false, aria)}<div class="chg-len-own${otherOn ? '' : ' hidden'}" data-${name}-own><input type="number" class="chg-input" inputmode="numeric" min="1" max="52" step="1" data-${name}-weeks value="${chgLenWeeksOk(weeks) || 5}" aria-label="${chgEsc(`${aria} (${unit})`)}"><span>${chgEsc(unit)}</span>${withSave ? `<button type="button" class="chg-chip on" data-${name}-save>${chgEsc(t('vision_goal_save_btn'))}</button>` : ''}</div>`;
}
// "עד…" בתוכנית מתעדכן כשמקלידים מספר שבועות (בלי לצייר הכל מחדש)
function chgShowEnd(layer) {
    const el = layer && layer.querySelector('.chg-sum-end .chg-sum-t');
    if (el && chg) el.textContent = t('chg_sum_end').replace('{date}', chgDateText(chgLenEnd(chg.len, chg.lenWeeks)));
}
// extra: rungs (הסולם), planB (בכרטיס של היעד), help2 (שאר הדברים שעוזרים - מחרוזת או רשימה; מ-2026-12-16 עד 5)
function chgSummaryHtml(kind, time, weekday, endDate, extra) {
    const x = extra || {};
    const help2 = (Array.isArray(x.help2) ? x.help2 : [x.help2]).filter(Boolean);
    const how = chgHowText(kind, weekday);
    const until = endDate ? chgDateText(endDate) : '';
    const row = (g, html, cls) => `<li${cls ? ` class="${cls}"` : ''}><span class="chg-sum-ic" aria-hidden="true">${chgSvg(g)}</span><span class="chg-sum-t">${html}</span></li>`;
    return `<ul class="chg-card-in chg-sum">
        ${row('repeat', `${chgEsc(how)}${kind !== 'm' && time ? ` · <bdi dir="ltr">${chgEsc(time)}</bdi>` : ''}`)}
        ${until ? row('flag', chgEsc(t('chg_sum_end').replace('{date}', until)), 'chg-sum-end') : ''}
        ${row('checkBubble', chgEsc(t('chg_sum_check')))}
        ${x.rungs ? row('stairs', `<b>${chgEsc(t('chg_ladder_title'))}</b><ol class="chg-ladder">${x.rungs.map((r, i) => `<li class="${i === 0 ? 'now' : ''}">${chgEsc(r)}</li>`).join('')}</ol>`) : ''}
        ${x.planB ? row('umbrella', `<b>${chgEsc(t('chg_planb_label'))}</b> ${chgEsc(x.planB)}`) : ''}
        ${help2.length ? row('swap', chgEsc(t(help2.length > 1 ? 'chg_also_helps' : 'chg_also_help').replace('{h}', help2.join(' · ')))) : ''}
    </ul>`;
}

// "ליצור כפתור לרגע הזה": יעד עם 3 שלבים, הצעד הקטן היומי, ✓ בשגרה בשעה של הרגע (בכל טאב שהוא שגרה של כל יום),
// change_plan עם מה שעוזר - והכפתור לרגע הקשה במסך הבית (button: true)
async function chgCreate(btn) {
    if (!supabaseClient || !currentUserId) { showAppToast(t('error_not_connected'), 'error'); return; }
    if (btn) btn.disabled = true;
    const tp = chgTopic();
    const spec = chgSpec();
    const time = chgPlanTime(spec);
    const gtOn = !!(chgIsGratitude(chg.insteadId) && time && chg.gt && typeof isPremiumUser !== 'undefined' && isPremiumUser);
    const today = getLocalDateString();
    const end = chgLenEnd(chg.len, chg.lenWeeks, today);
    const helpers = chg.helpers.slice(0, CHG_ARROWS_MAX).map(h => ({ id: h.id || null, text: chgHelpText(h) }));
    // ic: 1 - הסמל כבר של מה שעוזר, nm: 1 - השם כבר של מה שמפריע (chgFixIcons לא נוגע); mk - הרגע; len / weeks - כמה זמן
    const plan = { v: 3, topic: tp ? tp.id : 'own', instead_id: chg.insteadId || null, kind: spec.k, bother: chg.bother, moment: chg.moment, mk: chg.momentKey || null, time, weekday: spec.k === 'w' ? chg.weekday : null, instead: chg.instead, helpers, plan_b: chg.planB, level: 1, week_start: today, checkins: [], button: true, uses: [], ic: 1, nm: 1, len: chg.len, ...(chg.len === 'own' ? { weeks: chg.lenWeeks } : {}), ...(gtOn ? { gt: true } : {}) };
    // פעם בשבוע - הצעד הקטן ביום שנבחר (או היום), וה-✓ בשגרה רק ביום הזה. השם - מה שמפריע; מה שעוזר - בתזכורת וב-✓
    const payload = {
        user_id: currentUserId, title: chgPlanName(chg.momentKey, chg.moment, chg.bother, chg.instead), icon: chgGoalIcon(chg.insteadId), category: tp ? tp.category : 'personal', track_type: 'steps',
        reminder_freq: spec.k === 'w' ? 'weekly' : 'daily', reminder_weekday: spec.k === 'w' ? chg.weekday : null, reminder_text: chg.instead,
        template_key: `change:${plan.topic}`, target_date: end, why: chg.why || null, change_plan: plan,
    };
    const { data: goal, error } = await supabaseClient.from('vision_goals').insert(payload).select().single();
    if (error || !goal) { if (btn) btn.disabled = false; showAppToast(t('error_adding_item') + (error ? error.message : ''), 'error'); return; }
    const rungs = chgRungs(spec);
    await supabaseClient.from('vision_goal_milestones').insert(rungs.map((title, i) => ({ goal_id: goal.id, user_id: currentUserId, title, is_done: false, sort_order: (i + 1) * 10 })));
    // ✓ ב"השגרה שלי" - גם לתוכנית של פעם בשבוע (2026-12-05: "כמו עזרה ליום יום, כמו משימה שבועית"): רק ביום שנבחר
    // (days_of_week), בטאבים שהיום הזה שלהם או בטאב הכללי
    if (chg.routine && typeof glibRoutineTabs === 'function') {
        const all = await glibRoutineTabs();
        let tabs = glibTargetTabs(all);
        if (spec.k === 'w') {
            const onDay = tabs.filter(tb => { const d = routineTabWeekdays(tb); return !d.length || d.includes(chg.weekday); });
            tabs = onDay.length ? onDay : tabs.slice(0, 1);
        }
        if (tabs.length) await supabaseClient.from('routine_items').insert(tabs.map(tb => ({ tab_id: tb.id, user_id: currentUserId, title: `🎯 ${chg.instead}`, time, kind: 'scheduled', vision_goal_id: goal.id, ...(spec.k === 'w' ? { days_of_week: String(chg.weekday) } : {}) })));
    }
    if (gtOn) chgGtLink(time);
    closeChangeFlow();
    visionSelectedGoalId = goal.id;
    visionAnimatePath = true;
    try { localStorage.setItem(VISION_SELECTED_KEY, goal.id); } catch {}
    // 🧭 הכפתור הראשון: סיור קצר במסך הבית שמראה איפה הוא (בקשתה 2026-12-06: "לא מובן שזה נמצא שם - שמוסיפים את זה
    // לראשונה שיהיה סיור של זה"). היעד החדש מחכה ב"היעדים שלי" (עם השביל שמתמלא בפתיחה הבאה)
    if (!chgBtnTourSeen() && typeof openAppTour === 'function' && !(typeof appTourActive !== 'undefined' && appTourActive)) {
        await loadVisionGoals();
        if (typeof loadTodayTasks === 'function') loadTodayTasks();
        chgRenderHomeBtn();
        if (chgBtnTour()) return;
    }
    if (!isGoalsViewOpen()) openGoalsVisionDrawer(goal.id);
    else await loadVisionGoals();
    if (typeof loadTodayTasks === 'function') loadTodayTasks();
    chgRenderHomeBtn();
    showAppToast(t('chg_created_btn'));
}

// הסיור של הכפתור - פעם אחת לחשבון (calPrefs.tourSeen, כמו כל שלב של סיור), וגם במכשיר עד שזה נשמר
const CHG_BTN_TOUR_ID = 'chg_btn';
function chgBtnTourKey() { return `weekwise_chg_btn_tour_${currentUserId || 'x'}`; }
function chgBtnTourSeen() {
    if (typeof appTourSeenSet === 'function' && appTourSeenSet().has(CHG_BTN_TOUR_ID)) return true;
    try { return localStorage.getItem(chgBtnTourKey()) === '1'; } catch { return false; }
}
function chgBtnTour() {
    const btn = document.getElementById('btn-home-moment');
    if (!btn || btn.classList.contains('hidden')) return false;
    try { localStorage.setItem(chgBtnTourKey(), '1'); } catch {}
    openAppTour(false, null, { steps: [
        { id: CHG_BTN_TOUR_ID, ch: 'home', ctx: 'home', icon: chgSvg('lighthouse'), target: '#btn-home-moment', titleKey: 'chg_tour_btn_title', text: 'chg_tour_btn_text' },
    ] });
    return true;
}

// 🔄 בכרטיס של היעד: התוכנית, הכפתור לרגע הקשה (דלוק / כבוי, "לנסות עכשיו") ופעם בשבוע "איך הלך השבוע?"
function chgDaysSince(dateStr) {
    if (!dateStr) return 0;
    const a = new Date(`${dateStr}T00:00:00`), b = new Date(`${getLocalDateString()}T00:00:00`);
    return Math.round((b - a) / 86400000);
}
function chgPlanCard(goal, milestones) {
    const p = goal.change_plan;
    if (!p || typeof p !== 'object') return null;
    const card = document.createElement('section');
    card.className = 'chg-card';
    const due = !goal.is_achieved && chgDaysSince(p.week_start) >= 7;
    const helps = chgPlanHelpers(goal);
    // 🗺️ מפת הפתרונות, כמה זה מפריע והניסוי של 3 ימים (2026-12-15, ר' למטה)
    const arrows = chgArrowsOf(goal);
    const focus = chgFocusKey(goal, arrows);
    const sev = chgSevOf(p);
    const lastSev = sev.length ? sev[sev.length - 1] : null;
    const sevQ = goal.is_achieved ? null : !lastSev ? 'chg_sev_q_now' : chgDaysSince(lastSev.d) >= 7 ? 'chg_sev_q_week' : null;
    // ⏳ התקופה נגמרה - שום דבר לא נסגר (בקשתה 2026-12-07: "מה קורה ששבוע נגמר וזה נגמר? תהיה אפשרות להמשיך? ... אני לא רוצה
    // שתיסגר"): "להמשיך עוד?" עם כמה זמן, או "זה כבר לא מפריע לי". ותוכנית שסומן שהיא כבר לא מפריעה - "להתחיל שוב?"
    const ended = !goal.is_achieved && !!goal.target_date && getLocalDateString() > String(goal.target_date).slice(0, 10);
    const lenBox = (name, q) => `<div class="chg-check chg-end" data-chg-len-box="${name}"><b>${chgEsc(q)}</b>${chgLenChips(name, null, false, 5, q, true)}${name === 'more' ? `<button type="button" class="chg-try chg-end-done" data-chg-done>${chgSvg('check')}<span>${chgEsc(t('chg_end_done'))}</span></button>` : ''}</div>`;
    card.innerHTML = `<h4>${chgSvg('swap')}<span>${chgEsc(t('chg_plan_title'))}</span></h4>
        ${ended ? lenBox('more', t('chg_end_q')) : ''}
        ${goal.is_achieved ? lenBox('restart', t('chg_restart_q')) : ''}
        ${chgMapHtml(goal, arrows, focus)}
        <div class="chg-sev-slot" data-chg-sev-slot>${sevQ ? chgSevBoxHtml(t(sevQ), null) : ''}</div>
        ${goal.is_achieved ? '' : chgTrialHtml(goal, arrows, focus)}
        <div class="chg-ifthen"><span>${chgEsc(t('chg_if'))}</span><b>${chgEsc(p.moment)}${p.time ? ` · <bdi dir="ltr">${chgEsc(p.time)}</bdi>` : ''}</b><span>${chgEsc(t('chg_then'))}</span><b>${chgEsc((helps[0] && helps[0].text) || p.instead || goal.title)}</b></div>
        ${chgSummaryHtml(p.kind || 'd', p.time, Number.isInteger(p.weekday) ? p.weekday : new Date().getDay(), goal.target_date || null, { planB: p.plan_b || '' })}
        ${!goal.is_achieved && chgIsGratitude(p.instead_id) && p.time ? `<label class="chg-switch"><input type="checkbox" data-chg-gt${p.gt ? ' checked' : ''}><span>${chgEsc(t('chg_gt_link_at').replace('{time}', p.time))}</span></label>` : ''}
        ${goal.is_achieved ? '' : `<label class="chg-switch"><input type="checkbox" data-chg-btn${p.button === true ? ' checked' : ''}><span>${chgEsc(t('chg_home_switch'))}</span></label>
        <button type="button" class="chg-try" data-chg-try>${chgSvg('lighthouse')}<span>${chgEsc(t('chg_pause_try'))}</span></button>`}
        ${chgHistHtml(p)}
        ${due ?`<div class="chg-check"><b>${chgEsc(t('chg_check_q'))}</b><div class="chg-chips">${['easy', 'just', 'hard'].map(a => `<button type="button" class="chg-chip" data-check="${a}">${chgEsc(t('chg_check_' + a))}</button>`).join('')}</div></div>` : ''}`;
    card.querySelectorAll('[data-check]').forEach(b => b.onclick = () => { card.querySelectorAll('[data-check]').forEach(x => { x.disabled = true; }); chgWeekly(goal, milestones, b.dataset.check); });
    const sw = card.querySelector('[data-chg-btn]');
    if (sw) sw.onchange = () => chgSetButton(goal, sw.checked, sw);
    const tryBtn = card.querySelector('[data-chg-try]');
    if (tryBtn) tryBtn.onclick = () => chgOpenPause(goal.id);
    const gtSw = card.querySelector('[data-chg-gt]');
    if (gtSw) gtSw.onchange = () => chgSetGt(goal, gtSw.checked, gtSw);
    // "להמשיך עוד?" / "להתחיל שוב?": נגיעה בזמן - ממשיכים מהיום; "אחר" פותח מספר שבועות עם "שמירה"
    ['more', 'restart'].forEach(name => {
        const box = card.querySelector(`[data-chg-len-box="${name}"]`);
        if (!box) return;
        box.querySelectorAll(`[data-${name}]`).forEach(b => b.onclick = () => chgExtend(goal, b.dataset[name], null, b));
        const own = box.querySelector(`[data-${name}-own]`);
        const other = box.querySelector(`[data-${name}-other]`);
        const inp = box.querySelector(`[data-${name}-weeks]`);
        const save = box.querySelector(`[data-${name}-save]`);
        if (other && own) other.onclick = () => {
            const on = !own.classList.toggle('hidden');
            other.classList.toggle('on', on);
            other.setAttribute('aria-checked', String(on));
            if (on && inp) inp.select();
        };
        const go = () => { const n = chgLenWeeksOk(inp && inp.value); if (!n) { if (inp) inp.focus(); return; } chgExtend(goal, 'own', n, save); };
        if (save) save.onclick = go;
        if (inp) inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
    });
    const doneBtn = card.querySelector('[data-chg-done]');
    if (doneBtn) doneBtn.onclick = async () => {
        doneBtn.disabled = true;
        if (typeof setVisionGoalAchieved === 'function') await setVisionGoalAchieved(goal.id);
        chgRenderHomeBtn();
    };
    chgWireMap(card, goal, sevQ, lastSev);
    return card;
}

// 🗺️ מפת הפתרונות, ניסוי של 3 ימים והבעיה שמתכווצת (הבחירה שלה 2026-12-15 מתוך 10 רעיונות ל"מה מפריע לי": 1, 2, 3, 7, 8 -
// "כן תוסיף ותבנה הכל"):
// 1. מה שמפריע בעיגול באמצע, ועד 6 חצים יוצאים ממנו - כל חץ פתרון קטן. נגיעה בחץ מדליקה אותו ("בזה מתמקדים עכשיו"), והשאר
//    מתעמעמים אבל נשארים במקום. החץ הדולק הוא ה"אז…" של התוכנית והראשון בכפתור לרגע הקשה.
// 2. ניסוי של 3 ימים לכל חץ שנדלק: מ-17:00 "איך זה עבד היום?" - עזר / קצת / לא (וערב שנשכח - "ואיך זה עבד אתמול?" למחרת).
//    אחרי 3 סימונים - "להמשיך עם זה" או "החץ הבא"; בלי בחירה עד סוף היום שאחרי - החץ הבא נדלק לבד (chgTrialAutoAll).
// 3. "כמה זה מפריע" מ-1 עד 10: בהתחלה, פעם בשבוע, ובכל זמן בנגיעה בעיגול. העיגול באמת קטן (64 + 6 פיקסלים לכל נקודה),
//    וכשהוא יורד מ-3 ומעלה ל-2 ומטה - מתפוצץ לנצנצים והתוכנית מסומנת כהושגה (עם הגביע).
// 7. "עצה לחבר קרוב" - התשובה הופכת לחץ. 8. "העוזר ממלא חצים" - 5 פתרונות קטנים (עד 5 דקות כל אחד), בוחרים אילו נכנסים.
// change_plan: arrows [{k, id, text, src: list|own|friend|ai|other}], focus (k), trial {k, from, marks [{d, a: yes|some|no}],
// kept}, trials (ניסויים קודמים, 20 אחרונים), sev [{d, v}] (40 אחרונים, אחד ליום)
const CHG_ARROWS_MAX = 6, CHG_TRIAL_DAYS = 3, CHG_TRIAL_ASK_HOUR = 17;
// העוזר ממלא חצים (change-plan-ai, mode: 'arrows')
const CHG_ARROWS_AI = true;
function chgNewKey() { return 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function chgSameText(a, b) { return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase(); }
// החצים של תוכנית; תוכנית מלפני המפה - מה שבחרו שיעזור (עד 2 עד 2026-12-16, מאז עד 6)
function chgArrowsOf(goal) {
    const p = (goal && goal.change_plan) || {};
    if (Array.isArray(p.arrows) && p.arrows.length) return p.arrows.filter(a => a && a.k && (a.id || a.text)).slice(0, CHG_ARROWS_MAX);
    const list = Array.isArray(p.helpers) && p.helpers.length ? p.helpers : [{ id: p.instead_id || null, text: p.instead || (goal && goal.title) }];
    return list.slice(0, CHG_ARROWS_MAX).map((h, i) => ({ k: h.id || `h${i}`, id: h.id || null, text: h.id ? '' : String(h.text || '').slice(0, 80), src: h.id ? 'list' : 'own' })).filter(a => a.id || a.text);
}
function chgArrowText(a) { return a ? (a.id ? t('chg_i_' + a.id) : String(a.text || '')) : ''; }
function chgArrowGlyph(a) { return a.id ? (CHG_HELP_G[a.id] || 'spark') : ({ friend: 'people', ai: 'spark', other: 'heart' })[a.src] || 'pencil'; }
function chgFocusKey(goal, arrows) {
    const list = arrows || chgArrowsOf(goal);
    const f = goal && goal.change_plan ? goal.change_plan.focus : null;
    return list.some(a => a.k === f) ? f : (list[0] ? list[0].k : null);
}
function chgSevOf(p) { return (Array.isArray(p && p.sev) ? p.sev : []).filter(s => s && /^\d{4}-\d{2}-\d{2}$/.test(s.d || '') && Number(s.v) >= 1 && Number(s.v) <= 10); }
let chgSevAnim = null;   // { id, from } - אחרי סימון העיגול מתכווץ (או גדל) מהגודל הקודם
let chgSevOpenId = null; // נגיעה בעיגול פתחה את "כמה זה מפריע עכשיו?" (נשאר פתוח גם כשהכרטיס מצויר מחדש)
// הניסוי של החץ הדולק; חץ שעוד לא התחיל - ניסוי חדש מהיום (נשמר בסימון הראשון)
function chgTrialOf(goal, focus) {
    const tr = goal.change_plan && goal.change_plan.trial;
    if (tr && tr.k === focus && Array.isArray(tr.marks)) return { k: tr.k, from: /^\d{4}-\d{2}-\d{2}$/.test(tr.from || '') ? tr.from : getLocalDateString(), marks: tr.marks.filter(m => m && /^\d{4}-\d{2}-\d{2}$/.test(m.d || '') && ['yes', 'some', 'no'].includes(m.a)).slice(0, CHG_TRIAL_DAYS), kept: !!tr.kept };
    return { k: focus, from: getLocalDateString(), marks: [], kept: false };
}
function chgDayBefore(dateStr) { const d = new Date(`${dateStr}T12:00:00`); d.setDate(d.getDate() - 1); return getLocalDateString(d); }
// על איזה יום שואלים עכשיו: היום - מ-17:00; אתמול - כשנשכח (ורק אם הניסוי כבר היה אתמול); null - אין שאלה
function chgTrialAskDay(tr) {
    if (tr.kept || tr.marks.length >= CHG_TRIAL_DAYS) return null;
    const today = getLocalDateString();
    const last = tr.marks.length ? tr.marks[tr.marks.length - 1].d : '';
    if (new Date().getHours() >= CHG_TRIAL_ASK_HOUR && last < today) return today;
    const yday = chgDayBefore(today);
    return tr.from <= yday && last < yday ? yday : null;
}
// החץ הבא: הראשון אחרי הדולק שעוד לא נוסה, ואם כולם נוסו - פשוט הבא בתור
function chgNextArrow(arrows, focus, p) {
    const i = arrows.findIndex(a => a.k === focus);
    const order = arrows.slice(i + 1).concat(arrows.slice(0, Math.max(0, i))).filter(a => a.k !== focus);
    const tried = new Set((Array.isArray(p.trials) ? p.trials : []).map(x => x && x.k));
    return order.find(a => !tried.has(a.k)) || order[0] || null;
}
function chgArchiveTrial(p, tr) {
    if (!tr || !tr.marks || !tr.marks.length) return;
    p.trials = (Array.isArray(p.trials) ? p.trials : []).concat([{ k: tr.k, from: tr.from, marks: tr.marks }]).slice(-20);
}
// כמה ימים עזר החץ בניסוי השלם האחרון שלו (null - עוד לא נוסה 3 ימים)
function chgArrowRes(p, k) {
    const full = x => x && x.k === k && Array.isArray(x.marks) && x.marks.length >= CHG_TRIAL_DAYS;
    const tr = full(p.trial) ? p.trial : (Array.isArray(p.trials) ? p.trials : []).filter(full).pop();
    return tr ? tr.marks.filter(m => m.a === 'yes').length : null;
}
async function chgSavePlan(goal, p, quiet) {
    if (!supabaseClient || !currentUserId) { if (!quiet) showAppToast(t('error_not_connected'), 'error'); return false; }
    const { error } = await supabaseClient.from('vision_goals').update({ change_plan: p }).eq('id', goal.id).eq('user_id', currentUserId);
    if (error) { if (!quiet) showAppToast(t('error_not_connected'), 'error'); return false; }
    goal.change_plan = p;
    const cached = (typeof visionGoalsCache !== 'undefined' ? visionGoalsCache : []).find(g => g.id === goal.id);
    if (cached && cached !== goal) cached.change_plan = p;
    return true;
}
function chgRefreshCard() { if (typeof renderVisionGoalsList === 'function' && typeof isGoalsViewOpen === 'function' && isGoalsViewOpen()) renderVisionGoalsList(); }

// 🎯 הכרטיס (הבחירה שלה 2026-12-16, אפשרות 2 "אריחים לפי תחום"): כרטיס צבעוני גדול עם טבעת של הימים השבוע - בכמה ימים
// השבוע עבדו על זה (✓ של היום ביעד, "עזר" בכפתור לרגע הקשה, או "עזר" / "קצת" בניסוי) - ומה שמתמקדים בו עכשיו. מתחת: הפתרונות
// כרשימה לסימון (נגיעה בפתרון = מתמקדים בו, ניסוי חדש של 3 ימים), ופס "כמה זה מפריע" שמתקצר כשהמספר יורד
function chgWeekStart() {
    const fd = typeof calPrefs !== 'undefined' && calPrefs && Number.isInteger(calPrefs.firstDay) ? calPrefs.firstDay : (['he', 'ar'].includes(currentLang) ? 0 : 1);
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() - fd + 7) % 7));
    return getLocalDateString(d);
}
function chgWeekDays(goal) {
    const p = (goal && goal.change_plan) || {};
    const from = chgWeekStart(), today = getLocalDateString();
    const days = new Set();
    const add = d => { if (typeof d === 'string' && d >= from && d <= today) days.add(d); };
    try { if (typeof visionGoalDayDates === 'function') visionGoalDayDates(goal).forEach(add); } catch { /* בלי ✓ ביעד */ }
    (Array.isArray(p.uses) ? p.uses : []).forEach(u => { if (u && u.a === 'did') add(u.d); });
    [p.trial].concat(Array.isArray(p.trials) ? p.trials : []).forEach(tr => (tr && Array.isArray(tr.marks) ? tr.marks : []).forEach(m => { if (m && (m.a === 'yes' || m.a === 'some')) add(m.d); }));
    return Math.min(7, days.size);
}
function chgSevW(v) { return `${Math.max(4, Math.min(100, Number(v) * 10))}%`; }
function chgMapHtml(goal, arrows, focus) {
    const p = goal.change_plan;
    const done = !!goal.is_achieved;
    const sev = chgSevOf(p);
    const v = sev.length ? Number(sev[sev.length - 1].v) : null;
    const v0 = sev.length > 1 ? Number(sev[0].v) : null;
    const anim = chgSevAnim && chgSevAnim.id === goal.id ? chgSevAnim.from : null;
    const lit = arrows.find(a => a.k === focus) || null;
    const n = chgWeekDays(goal);
    const ring = `<span class="chg-ring" style="--chg-ring:${Math.round(n / 7 * 100)}%" role="img" aria-label="${chgEsc(t('chg_ring_aria').replace('{n}', n))}"><span class="chg-ring-in" aria-hidden="true"><b>${n}</b><small dir="ltr">/7</small></span></span>`;
    const hero = `<div class="chg-hero">${ring}<div class="chg-hero-t">${lit && !done ? `<small>${chgEsc(t('chg_map_focus'))}</small>` : ''}<b>${chgEsc(lit ? chgArrowText(lit) : (p.instead || goal.title || ''))}</b>${p.moment ? `<span>${chgEsc(p.moment)}${p.time ? ` · <bdi dir="ltr">${chgEsc(p.time)}</bdi>` : ''}</span>` : ''}</div></div>`;
    const item = a => {
        const on = a.k === focus;
        const res = chgArrowRes(p, a.k);
        return `<button type="button" class="chg-li${on ? ' on' : ''}" data-arrow="${chgEsc(a.k)}" aria-pressed="${on}"${done ? ' disabled' : ''}><span class="chg-li-box" aria-hidden="true">${on ? chgSvg('check') : ''}</span><span class="chg-arrow-ic" aria-hidden="true">${chgSvg(chgArrowGlyph(a))}</span><span class="chg-li-main"><span class="chg-arrow-t">${chgEsc(chgArrowText(a))}</span>${res !== null ? `<span class="chg-arrow-res">${chgSvg('check')}<span>${chgEsc(t('chg_trial_res').replace('{n}', res))}</span></span>` : ''}</span></button>`;
    };
    const label = v ? t('chg_sev_aria').replace('{v}', v) : t('chg_sev_q_now');
    const trend = v0 !== null && v0 !== v ? `<small class="chg-meter-trend" dir="ltr">${v0} → ${v}</small>` : '';
    const meter = v ? `<button type="button" class="chg-meter" data-chg-core aria-label="${chgEsc(label)}"${done ? ' disabled' : ''}><span class="chg-meter-q">${chgEsc(t('chg_sev_label'))}</span><span class="chg-meter-row"><span class="chg-meter-n"><b class="chg-meter-v">${v}</b></span><span class="chg-meter-bar" aria-hidden="true"><u style="width:${chgSevW(anim || v)}"></u></span>${trend}</span></button>` : '';
    return `${hero}
        <div class="chg-map-head">${chgSvg('list')}<span>${chgEsc(t('chg_map_title'))}</span></div>
        <div class="chg-list${done ? ' is-done' : ''}" data-chg-map>${arrows.map(item).join('')}</div>
        ${done ? '' : `<button type="button" class="chg-map-add" data-chg-arrows>${chgSvg(arrows.length < CHG_ARROWS_MAX ? 'plus' : 'pencil')}<span>${chgEsc(t(arrows.length < CHG_ARROWS_MAX ? 'chg_map_add' : 'chg_map_edit'))}</span></button>`}
        ${meter}`;
}
function chgSevBoxHtml(q, cur) {
    return `<div class="chg-check chg-sev"><b>${chgEsc(q)}</b><div class="chg-sev-grid" role="radiogroup" aria-label="${chgEsc(q)}">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<button type="button" class="chg-sev-n${cur === n ? ' on' : ''}" role="radio" aria-checked="${cur === n}" data-sev="${n}">${n}</button>`).join('')}</div><div class="chg-sev-ends" aria-hidden="true"><span>1 · ${chgEsc(t('chg_sev_low'))}</span><span>10 · ${chgEsc(t('chg_sev_high'))}</span></div></div>`;
}
function chgTrialHtml(goal, arrows, focus) {
    const p = goal.change_plan;
    const lit = arrows.find(a => a.k === focus);
    const tr = chgTrialOf(goal, focus);
    if (!lit || tr.kept) return '';
    const n = tr.marks.length;
    const dots = [0, 1, 2].map(i => `<i class="${tr.marks[i] ? 'is-' + tr.marks[i].a : i === n ? 'now' : ''}"></i>`).join('');
    const head = `<div class="chg-trial-head"><b>${chgSvg('flag')}<span>${chgEsc(t('chg_trial_title'))}</span></b><span class="chg-trial-dots" aria-hidden="true">${dots}</span></div>`;
    if (n >= CHG_TRIAL_DAYS) {
        const cnt = a => tr.marks.filter(m => m.a === a).length;
        const next = chgNextArrow(arrows, focus, p);
        return `<div class="chg-check chg-trial is-end">${head}<span class="chg-trial-day">${chgEsc(chgArrowText(lit))}</span><p class="chg-trial-sum">${['yes', 'some', 'no'].map(a => `<span class="is-${a}">${chgEsc(t('chg_trial_' + a))} <bdi>${cnt(a)}</bdi></span>`).join('')}</p><b class="chg-trial-q">${chgEsc(t('chg_trial_end'))}</b><div class="chg-chips"><button type="button" class="chg-chip" data-trial-keep>${chgSvg('check')}<span>${chgEsc(t('chg_trial_keep'))}</span></button>${next ? `<button type="button" class="chg-chip" data-trial-next>${chgSvg('swap')}<span>${chgEsc(t('chg_trial_next'))}</span></button>` : ''}</div></div>`;
    }
    const day = chgTrialAskDay(tr);
    return `<div class="chg-check chg-trial">${head}<span class="chg-trial-day">${chgEsc(t('chg_trial_day').replace('{n}', n + 1))} · ${chgEsc(chgArrowText(lit))}</span>${day ? `<b class="chg-trial-q">${chgEsc(t(day === getLocalDateString() ? 'chg_trial_q_today' : 'chg_trial_q_yday'))}</b><div class="chg-chips">${['yes', 'some', 'no'].map(a => `<button type="button" class="chg-chip" data-trial="${a}" data-day="${day}">${chgEsc(t('chg_trial_' + a))}</button>`).join('')}</div>` : ''}</div>`;
}
function chgWireMap(card, goal, sevQ, lastSev) {
    // אחרי "כמה זה מפריע" - הפס עובר מהאורך הקודם לחדש
    if (chgSevAnim && chgSevAnim.id === goal.id) {
        const v = chgSevOf(goal.change_plan).pop();
        chgSevAnim = null;
        const bar = card.querySelector('.chg-meter-bar u');
        if (bar && v) requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = chgSevW(v.v); }));
    }
    card.querySelectorAll('[data-arrow]').forEach(b => b.onclick = () => chgLightArrow(goal, b.dataset.arrow, b));
    const slot = card.querySelector('[data-chg-sev-slot]');
    const wireSev = () => card.querySelectorAll('[data-sev]').forEach(b => b.onclick = () => chgSetSev(goal, Number(b.dataset.sev), b));
    const core = card.querySelector('[data-chg-core]');
    const openSev = focusIt => {
        slot.innerHTML = chgSevBoxHtml(t('chg_sev_q_now'), lastSev ? Number(lastSev.v) : null);
        wireSev();
        if (focusIt) (slot.querySelector('.chg-sev-n.on') || slot.querySelector('.chg-sev-n'))?.focus({ preventScroll: true });
    };
    if (slot && !sevQ && chgSevOpenId === goal.id) openSev(false);
    if (core && slot) core.onclick = () => {
        if (sevQ) { slot.querySelector('.chg-sev-n')?.focus({ preventScroll: true }); return; }
        if (chgSevOpenId === goal.id) { chgSevOpenId = null; slot.innerHTML = ''; return; }
        chgSevOpenId = goal.id;
        openSev(true);
    };
    wireSev();
    card.querySelectorAll('[data-trial]').forEach(b => b.onclick = () => chgTrialMark(goal, b.dataset.day, b.dataset.trial, b));
    const keep = card.querySelector('[data-trial-keep]');
    if (keep) keep.onclick = () => chgTrialChoose(goal, true, keep);
    const next = card.querySelector('[data-trial-next]');
    if (next) next.onclick = () => chgTrialChoose(goal, false, next);
    const add = card.querySelector('[data-chg-arrows]');
    if (add) add.onclick = () => openChgArrows(goal.id);
}
function chgLock(btn, sel, on) { const box = btn && btn.closest(sel); if (box) box.querySelectorAll('button').forEach(x => { x.disabled = on; }); }
// נגיעה בחץ: הוא נדלק ומתחיל ניסוי חדש של 3 ימים (הניסוי של החץ הקודם נשמר בהיסטוריה)
async function chgLightArrow(goal, k, btn) {
    if (goal.is_achieved) return;
    const arrows = chgArrowsOf(goal);
    const focus = chgFocusKey(goal, arrows);
    if (!arrows.some(a => a.k === k) || focus === k) return;
    chgLock(btn, '.chg-list', true);
    const p = { ...goal.change_plan, arrows };
    chgArchiveTrial(p, chgTrialOf(goal, focus));
    p.focus = k;
    p.trial = { k, from: getLocalDateString(), marks: [] };
    if (!(await chgSavePlan(goal, p))) { chgLock(btn, '.chg-list', false); return; }
    showAppToast(t('chg_arrow_lit'));
    chgRefreshCard();
}
async function chgSetSev(goal, v, btn) {
    if (!(v >= 1 && v <= 10)) return;
    chgLock(btn, '.chg-sev', true);
    const p = { ...goal.change_plan };
    const today = getLocalDateString();
    const prev = chgSevOf(p);
    const last = prev.length ? Number(prev[prev.length - 1].v) : null;
    p.sev = prev.filter(s => s.d !== today).concat([{ d: today, v }]).slice(-40);
    if (!(await chgSavePlan(goal, p))) { chgLock(btn, '.chg-sev', false); return; }
    chgSevOpenId = null;
    if (v <= 2 && last !== null && last > 2 && !goal.is_achieved) { chgSevWin(goal, btn, v); return; }
    chgSevAnim = last !== null && last !== v ? { id: goal.id, from: last } : null;
    showAppToast(t('chg_sev_saved').replace('{v}', v));
    chgRefreshCard();
}
// 🎆 מ-3 ומעלה ל-2 ומטה: הפס מתקצר למספר החדש, המספר מתפוצץ לנצנצים (ציור, לא אימוג'י), ואז התוכנית מסומנת כהושגה - החגיגה והגביע
function chgSevWin(goal, btn, v) {
    const card = btn && btn.closest('.chg-card');
    const c = card && card.querySelector('.chg-meter-v');
    if (c && v) { c.textContent = v; const bar = card.querySelector('.chg-meter-bar u'); if (bar) bar.style.width = chgSevW(v); }
    if (c && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        c.classList.add('is-pop');
        for (let i = 0; i < 14; i++) {
            const s = document.createElement('span');
            const ang = (i / 14) * Math.PI * 2 + Math.random() * .4, dist = 56 + Math.random() * 52;
            s.className = 'chg-spark' + (i % 3 ? '' : ' is-alt');
            s.style.setProperty('--dx', `${(Math.cos(ang) * dist).toFixed(0)}px`);
            s.style.setProperty('--dy', `${(Math.sin(ang) * dist).toFixed(0)}px`);
            s.style.animationDelay = `${Math.round(Math.random() * 140)}ms`;
            s.innerHTML = chgSvg('spark');
            c.parentElement.appendChild(s);
        }
    }
    showAppToast(t('chg_sev_win'));
    setTimeout(async () => {
        if (typeof setVisionGoalAchieved === 'function') await setVisionGoalAchieved(goal.id);
        chgRenderHomeBtn();
    }, 1100);
}
async function chgTrialMark(goal, d, a, btn) {
    const arrows = chgArrowsOf(goal);
    const focus = chgFocusKey(goal, arrows);
    const tr = chgTrialOf(goal, focus);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '') || !['yes', 'some', 'no'].includes(a) || tr.marks.length >= CHG_TRIAL_DAYS) return;
    chgLock(btn, '.chg-trial', true);
    const marks = tr.marks.filter(m => m.d !== d).concat([{ d, a }]).sort((x, y) => x.d.localeCompare(y.d));
    const p = { ...goal.change_plan, arrows, focus, trial: { k: focus, from: tr.from, marks } };
    if (!(await chgSavePlan(goal, p))) { chgLock(btn, '.chg-trial', false); return; }
    showAppToast(t('chg_trial_saved').replace('{n}', marks.length));
    chgRefreshCard();
}
// אחרי 3 ימים: "להמשיך עם זה" (החץ נשאר דולק, בלי ניסוי) או "החץ הבא" (ניסוי חדש מהיום)
async function chgTrialChoose(goal, keep, btn) {
    const arrows = chgArrowsOf(goal);
    const focus = chgFocusKey(goal, arrows);
    const tr = chgTrialOf(goal, focus);
    const p = { ...goal.change_plan, arrows };
    if (keep) { p.focus = focus; p.trial = { k: focus, from: tr.from, marks: tr.marks, kept: true }; }
    else {
        const nx = chgNextArrow(arrows, focus, p);
        if (!nx) return;
        chgArchiveTrial(p, tr);
        p.focus = nx.k;
        p.trial = { k: nx.k, from: getLocalDateString(), marks: [] };
    }
    chgLock(btn, '.chg-trial', true);
    if (!(await chgSavePlan(goal, p))) { chgLock(btn, '.chg-trial', false); return; }
    showAppToast(t(keep ? 'chg_trial_kept' : 'chg_arrow_lit'));
    chgRefreshCard();
}
// לא בחרו עד סוף היום שאחרי הסימון השלישי - החץ הבא נדלק לבד (ואם אין עוד חץ - ממשיכים עם זה)
function chgTrialAutoPlan(goal) {
    if (!goal || goal.is_achieved || !goal.change_plan || typeof goal.change_plan !== 'object') return null;
    const arrows = chgArrowsOf(goal);
    const focus = chgFocusKey(goal, arrows);
    if (!focus) return null;
    const tr = chgTrialOf(goal, focus);
    if (tr.kept || tr.marks.length < CHG_TRIAL_DAYS || chgDaysSince(tr.marks[tr.marks.length - 1].d) < 2) return null;
    const p = { ...goal.change_plan, arrows };
    const nx = chgNextArrow(arrows, focus, p);
    if (nx) { chgArchiveTrial(p, tr); p.focus = nx.k; p.trial = { k: nx.k, from: getLocalDateString(), marks: [] }; }
    else { p.focus = focus; p.trial = { k: focus, from: tr.from, marks: tr.marks, kept: true }; }
    return p;
}
let chgAutoBusy = false;
async function chgTrialAutoAll() {
    if (chgAutoBusy || !supabaseClient || !currentUserId) return;
    const list = (typeof visionGoalsCache !== 'undefined' ? visionGoalsCache : []).map(g => [g, chgTrialAutoPlan(g)]).filter(x => x[1]);
    if (!list.length) return;
    chgAutoBusy = true;
    let changed = false;
    try { for (const [g, p] of list) if (await chgSavePlan(g, p, true)) changed = true; } catch { /* בפעם הבאה */ } finally { chgAutoBusy = false; }
    if (changed) chgRefreshCard();
}

// ➕ החצים: רעיונות מוכנים של הנושא, "לכתוב בעצמי", "עצה לחבר קרוב" ו"העוזר ממלא חצים"; ✕ מוריד חץ (לא את האחרון)
let chgArr = null;
function chgArrGoal() { return chgArr ? (typeof visionGoalsCache !== 'undefined' ? visionGoalsCache : []).find(g => g.id === chgArr.goalId) || null : null; }
function openChgArrows(goalId) {
    const goal = (typeof visionGoalsCache !== 'undefined' ? visionGoalsCache : []).find(g => g.id === goalId);
    if (!goal || !goal.change_plan) return;
    chg = null;
    chgArr = { goalId, mode: null, text: '', ai: null, pick: [], busy: false };
    const layer = chgLayerEl();
    layer.setAttribute('aria-label', t('chg_map_title'));
    layer.classList.remove('hidden');
    chgArrRender();
    setTimeout(() => layer.querySelector('[data-act="close"]')?.focus({ preventScroll: true }), 60);
}
function closeChgArrows() {
    const layer = document.getElementById('chg-layer');
    if (layer) layer.classList.add('hidden');
    chgArr = null;
    chgRefreshCard();
}
function chgArrRender() {
    const layer = document.getElementById('chg-layer');
    const goal = chgArrGoal();
    if (!layer || !goal) return;
    const p = goal.change_plan;
    const tp = CHG_TOPICS.find(x => x.id === p.topic) || null;
    const arrows = chgArrowsOf(goal);
    const focus = chgFocusKey(goal, arrows);
    const full = arrows.length >= CHG_ARROWS_MAX;
    const ideas = tp ? tp.insteads.filter(it => !arrows.some(a => a.id === it.id || chgSameText(chgArrowText(a), t('chg_i_' + it.id)))) : [];
    const m = chgArr.mode;
    const list = `<ul class="chg-arr-list">${arrows.map(a => `<li class="${a.k === focus ? 'on' : ''}"><span class="chg-arrow-ic" aria-hidden="true">${chgSvg(chgArrowGlyph(a))}</span><span class="chg-arr-t">${chgEsc(chgArrowText(a))}</span>${arrows.length > 1 ? `<button type="button" class="chg-arr-del" data-arr-del="${chgEsc(a.k)}" aria-label="${chgEsc(`${t('chg_arr_remove')}: ${chgArrowText(a)}`)}">${chgSvg('x')}</button>` : ''}</li>`).join('')}</ul>`;
    const ways = [['own', 'pencil', 'chg_arr_own'], ['friend', 'people', 'chg_arr_friend']].concat(CHG_ARROWS_AI ? [['ai', 'spark', 'chg_arr_ai']] : []);
    let form = '';
    if (m === 'own' || m === 'friend') {
        const q = t(m === 'friend' ? 'chg_arr_friend_q' : 'chg_arr_own');
        form = `<div class="chg-arr-form">${m === 'friend' ? `<b class="chg-arr-q">${chgEsc(q)}</b>` : ''}<textarea class="chg-input chg-grow" id="chg-arr-in" rows="1" maxlength="80" aria-label="${chgEsc(q)}"${m === 'own' ? ` placeholder="${chgEsc(t('chg_instead_ph'))}"` : ''}>${chgEsc(chgArr.text)}</textarea><button type="button" class="chg-chip on" data-arr-save>${chgSvg('plus')}<span>${chgEsc(t('chg_arr_add'))}</span></button></div>`;
    } else if (m === 'ai') {
        const ai = chgArr.ai;
        const lock = (typeof isPremiumUser !== 'undefined' && isPremiumUser) || cachedChangeAiLifetimeUsed < CHANGE_AI_FREE_LIFETIME_LIMIT ? '' : ' 🔒';
        form = `<div class="chg-arr-form"><b class="chg-arr-q">${chgEsc(t('chg_ai_q'))}</b><textarea class="chg-input chg-arr-ai-in" id="chg-arr-ai" rows="3" maxlength="600" aria-label="${chgEsc(t('chg_ai_q'))}">${chgEsc(chgArr.text)}</textarea>
            ${ai ? `<div class="chg-helps chg-arr-sugs">${ai.list.map((s, i) => { const on = chgArr.pick.includes(i); return `<button type="button" class="chg-help${on ? ' on' : ''}" data-arr-sug="${i}" aria-pressed="${on}">${chgSvg('spark')}<span class="chg-help-t">${chgEsc(s)}</span></button>`; }).join('')}</div>${ai.note ? `<p class="chg-arr-note">${chgSvg('heart')}<span>${chgEsc(ai.note)}</span></p>` : ''}<button type="button" class="chg-chip on" data-arr-ai-add${chgArr.pick.length ? '' : ' disabled'}>${chgSvg('plus')}<span>${chgEsc(t('chg_arr_ai_add').replace('{n}', chgArr.pick.length))}</span></button>`
                : `<button type="button" class="chg-ai-btn" data-arr-ai-go>${chgSvg('spark')}<span>${chgEsc(t('chg_arr_ai_go'))}${lock}</span></button>`}</div>`;
    }
    const body = `<h1 class="chg-title is-start chg-dirt">${chgEsc(t('chg_map_title'))}</h1>
        ${list}
        ${full ? '' : `${ideas.length ? `<div class="chg-label"><span>${chgEsc(t('chg_arr_ideas'))}</span><div class="chg-chips">${ideas.map(it => `<button type="button" class="chg-chip" data-arr-idea="${it.id}">${chgSvg(CHG_HELP_G[it.id] || 'plus')}<span>${chgEsc(t('chg_i_' + it.id))}</span></button>`).join('')}</div></div>` : ''}
        <div class="chg-helps chg-arr-ways">${ways.map(([k, g, key]) => `<button type="button" class="chg-help${m === k ? ' on' : ''}" data-arr-way="${k}" aria-pressed="${m === k}">${chgSvg(g)}<span class="chg-help-t">${chgEsc(t(key))}</span></button>`).join('')}</div>
        ${form}`}`;
    layer.innerHTML = `<div class="chg-sheet"><div class="chg-top"><span></span><span></span><button type="button" class="chg-icon-btn" data-act="close" aria-label="${chgEsc(t('close_btn'))}">${chgSvg('x')}</button></div><div class="chg-body">${body}</div><button type="button" class="chg-next" data-act="close">${chgEsc(t('close_btn'))}</button></div>`;
    chgArrWire(layer);
}
function chgArrWire(layer) {
    layer.querySelectorAll('[data-act="close"]').forEach(b => b.onclick = closeChgArrows);
    const readText = () => { const el = layer.querySelector('#chg-arr-in, #chg-arr-ai'); if (el && chgArr) chgArr.text = el.value; };
    layer.querySelectorAll('[data-arr-way]').forEach(b => b.onclick = () => {
        readText();
        const k = b.dataset.arrWay;
        if (chgArr.mode === k) { chgArr.mode = null; chgArrRender(); return; }
        if (k === 'ai' && !(typeof isPremiumUser !== 'undefined' && isPremiumUser) && cachedChangeAiLifetimeUsed >= CHANGE_AI_FREE_LIFETIME_LIMIT && !chgArr.ai) { showAiFreeLimitReached('feature_name_change_ai', CHANGE_AI_FREE_LIFETIME_LIMIT); return; }
        const goal = chgArrGoal();
        chgArr.text = k === 'ai' ? (chgArr.mode === 'ai' ? chgArr.text : String((goal && (goal.title || goal.change_plan.bother)) || '')) : '';
        chgArr.mode = k;
        chgArrRender();
        setTimeout(() => { const el = layer.querySelector('#chg-arr-in, #chg-arr-ai'); if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest' }); } }, 40);
    });
    layer.querySelectorAll('[data-arr-idea]').forEach(b => b.onclick = async () => {
        readText();
        b.disabled = true;
        if (await chgArrAdd([{ id: b.dataset.arrIdea, src: 'list' }])) chgArrRender(); else b.disabled = false;
    });
    layer.querySelectorAll('[data-arr-del]').forEach(b => b.onclick = () => { readText(); chgArrDel(b.dataset.arrDel, b); });
    const save = layer.querySelector('[data-arr-save]');
    const inp = layer.querySelector('#chg-arr-in');
    if (save && inp) {
        const go = async () => {
            const text = inp.value.trim();
            if (!text) { inp.focus(); return; }
            save.disabled = true;
            if (await chgArrAdd([{ text, src: chgArr.mode === 'friend' ? 'friend' : 'own' }])) { chgArr.text = ''; chgArr.mode = null; chgArrRender(); } else save.disabled = false;
        };
        save.onclick = go;
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    }
    layer.querySelectorAll('.chg-grow').forEach(el => {
        const fit = () => { el.style.height = 'auto'; el.style.height = (el.scrollHeight + 2) + 'px'; };
        fit(); el.addEventListener('input', fit);
    });
    const aiGo = layer.querySelector('[data-arr-ai-go]');
    if (aiGo) aiGo.onclick = () => chgArrAiGo(aiGo);
    layer.querySelectorAll('[data-arr-sug]').forEach(b => b.onclick = () => {
        readText();
        const i = Number(b.dataset.arrSug);
        const goal = chgArrGoal();
        const room = CHG_ARROWS_MAX - (goal ? chgArrowsOf(goal).length : 0);
        if (chgArr.pick.includes(i)) chgArr.pick = chgArr.pick.filter(x => x !== i);
        else if (chgArr.pick.length >= room) { showAppToast(t('chg_arr_max')); return; }
        else chgArr.pick.push(i);
        chgArrRender();
    });
    const aiAdd = layer.querySelector('[data-arr-ai-add]');
    if (aiAdd) aiAdd.onclick = async () => {
        if (!chgArr.ai || !chgArr.pick.length) return;
        aiAdd.disabled = true;
        const items = chgArr.pick.slice().sort((a, b) => a - b).map(i => ({ text: chgArr.ai.list[i], src: 'ai' }));
        if (await chgArrAdd(items)) { chgArr.mode = null; chgArr.ai = null; chgArr.pick = []; chgArrRender(); } else aiAdd.disabled = false;
    };
}
// מוסיף חצים (בלי כפולים, עד 6). true - נשמר
async function chgArrAdd(items) {
    const goal = chgArrGoal();
    if (!goal || chgArr.busy) return false;
    const arrows = chgArrowsOf(goal);
    const room = CHG_ARROWS_MAX - arrows.length;
    if (room <= 0) { showAppToast(t('chg_arr_max')); return false; }
    const have = arrows.map(chgArrowText);
    const add = [];
    items.forEach(it => {
        const text = it.id ? '' : String(it.text || '').trim().slice(0, 80);
        const shown = it.id ? t('chg_i_' + it.id) : text;
        if (!shown || have.some(h => chgSameText(h, shown))) return;
        have.push(shown);
        add.push({ k: chgNewKey(), id: it.id || null, text, src: it.src || 'own' });
    });
    if (!add.length) { showAppToast(t('chg_arr_added')); return true; }
    if (add.length > room) { showAppToast(t('chg_arr_max')); add.length = room; }
    chgArr.busy = true;
    const p = { ...goal.change_plan, arrows: arrows.concat(add), focus: chgFocusKey(goal, arrows) };
    const ok = await chgSavePlan(goal, p);
    if (chgArr) chgArr.busy = false;
    if (ok) showAppToast(t('chg_arr_added'));
    return ok;
}
async function chgArrDel(k, btn) {
    const goal = chgArrGoal();
    if (!goal || chgArr.busy) return;
    const arrows = chgArrowsOf(goal);
    if (arrows.length <= 1 || !arrows.some(a => a.k === k)) return;
    const left = arrows.filter(a => a.k !== k);
    const focus = chgFocusKey(goal, arrows);
    const p = { ...goal.change_plan, arrows: left };
    if (focus === k) { chgArchiveTrial(p, chgTrialOf(goal, focus)); p.focus = left[0].k; p.trial = { k: left[0].k, from: getLocalDateString(), marks: [] }; }
    else p.focus = focus;
    if (btn) btn.disabled = true;
    chgArr.busy = true;
    const ok = await chgSavePlan(goal, p);
    if (chgArr) chgArr.busy = false;
    if (ok) chgArrRender(); else if (btn) btn.disabled = false;
}
// "העוזר ממלא חצים": מה שכתבו → 5 פתרונות קטנים; אותם 5 ניסיונות חינם של "לבנות תוכנית מהמילים שלי", ובפרימיום - המכסה
async function chgArrAiGo(btn) {
    if (!CHG_ARROWS_AI) return;
    if (!(typeof isPremiumUser !== 'undefined' && isPremiumUser) && cachedChangeAiLifetimeUsed >= CHANGE_AI_FREE_LIFETIME_LIMIT) { showAiFreeLimitReached('feature_name_change_ai', CHANGE_AI_FREE_LIFETIME_LIMIT); return; }
    const goal = chgArrGoal();
    const inp = document.getElementById('chg-arr-ai');
    const text = (inp && inp.value || '').trim();
    if (!goal || !text) { if (inp) inp.focus(); showAppToast(t('chg_need_topic'), 'error'); return; }
    chgArr.text = text;
    btn.disabled = true;
    const span = btn.querySelector('span');
    const label = span ? span.textContent : '';
    if (span) span.textContent = t('chg_ai_working');
    try {
        const { data: s } = await supabaseClient.auth.getSession();
        const token = s && s.session ? s.session.access_token : null;
        const res = await fetch(`${SUPABASE_URL}/functions/v1/change-plan-ai`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ mode: 'arrows', text, lang: currentLang, have: chgArrowsOf(goal).map(chgArrowText) }) });
        const r = await res.json().catch(() => ({}));
        if (r.error === 'limit_reached') {
            if (r.scope === 'free_lifetime') { cachedChangeAiLifetimeUsed = Math.max(cachedChangeAiLifetimeUsed, CHANGE_AI_FREE_LIFETIME_LIMIT); showAiFreeLimitReached('feature_name_change_ai', CHANGE_AI_FREE_LIFETIME_LIMIT); }
            else if (typeof openAiTopupSheet === 'function') openAiTopupSheet();
            else showAppToast(t('routine_ai_limit'), 'error');
            return;
        }
        const list = Array.isArray(r.arrows) ? r.arrows.map(x => String(x || '').trim().slice(0, 80)).filter(Boolean).slice(0, 5) : [];
        if (!res.ok || !list.length) { showAppToast(t('chg_arr_ai_failed'), 'error'); return; }
        if (!(typeof isPremiumUser !== 'undefined' && isPremiumUser)) cachedChangeAiLifetimeUsed++;
        if (!chgArr || chgArr.goalId !== goal.id) return;
        chgArr.ai = { list, note: String(r.note || '').trim().slice(0, 200) };
        chgArr.pick = [];
        chgArrRender();
    } catch {
        showAppToast(t('chg_arr_ai_failed'), 'error');
    } finally {
        if (btn.isConnected) { btn.disabled = false; if (span) span.textContent = label; }
    }
}
// ⏳ "להמשיך עוד" / "להתחיל שוב": תאריך סיום חדש מהיום, והכל נשאר - הסולם, הרגעים הקשים, השם. תוכנית שנסגרה נפתחת שוב
// עם הכפתור לרגע הקשה במסך הבית, ו"איך הלך השבוע?" בעוד שבוע
async function chgExtend(goal, len, weeks, btn) {
    if (!supabaseClient || !currentUserId || !goal || !goal.change_plan) return;
    const box = btn && btn.closest('.chg-end');
    const ctrls = box ? [...box.querySelectorAll('button, input')] : [];
    ctrls.forEach(x => { x.disabled = true; });
    const today = getLocalDateString();
    const end = chgLenEnd(len, weeks, today);
    const p = { ...goal.change_plan, len, ...(len === 'own' ? { weeks } : {}) };
    const upd = { target_date: end, change_plan: p };
    if (goal.is_achieved) { upd.is_achieved = false; upd.achieved_at = null; p.button = true; p.week_start = today; }
    const { error } = await supabaseClient.from('vision_goals').update(upd).eq('id', goal.id).eq('user_id', currentUserId);
    if (error) { ctrls.forEach(x => { x.disabled = false; }); showAppToast(t('error_not_connected'), 'error'); return; }
    Object.assign(goal, upd);
    const cached = (typeof visionGoalsCache !== 'undefined' ? visionGoalsCache : []).find(g => g.id === goal.id);
    if (cached && cached !== goal) Object.assign(cached, upd);
    showAppToast(t('chg_more_toast').replace('{date}', chgDateText(end)));
    await loadVisionGoals();
}
// 🕰️ הרגעים הקשים (בקשתה 2026-12-06: "זה נספר בהיסטוריה? ואיפה? וזה רושם מתי ובאיזה שעות?"): כל "עשיתי את זה" / "לא הפעם"
// נשמר עם היום והשעה (change_plan.uses). בכרטיס של היעד - רשימה סגורה שנפתחת בנגיעה, החדש למעלה, ומעליה השעה שבה זה
// קורה בדרך כלל (הממוצע בשעה העגולה שחוזרת הכי הרבה, מעוגל ל-5 דקות; מ-3 פעמים עם שעה)
// מה שנבחר באותו רגע ("פרי במקום"); רישום ישן או "משהו אחר" - "עשיתי את זה"
function chgUseText(u) {
    if (u.h && CHG_HELP_G[u.h]) return t('chg_i_' + u.h);
    return String(u.x || '').trim() || t('chg_pause_did');
}
function chgHistHtml(p) {
    const uses = (Array.isArray(p.uses) ? p.uses : []).filter(u => u && /^\d{4}-\d{2}-\d{2}$/.test(u.d || '') && (u.a === 'did' || u.a === 'skip'));
    if (!uses.length) return '';
    const hm = u => /^\d{2}:\d{2}$/.test(u.t || '') ? u.t : null;
    const rows = uses.slice().reverse().map(u => {
        const day = new Date(`${u.d}T00:00:00`).toLocaleDateString(currentLang, { weekday: 'short', day: 'numeric', month: 'short' });
        // 🕰️ השעה בקטן ליד התאריך (בקשתה 2026-12-07: "ברגעים הקשים תוסיף שעה בקטן ליד התאריך")
        const time = hm(u) ? `<small class="chg-hist-time"><bdi dir="ltr">${hm(u)}</bdi></small>` : '';
        return `<li class="${u.a === 'did' ? 'is-did' : 'is-skip'}"><span class="chg-hist-when">${chgEsc(day)}${time}</span><span class="chg-hist-a">${u.a === 'did' ? '✓ ' : ''}${chgEsc(u.a === 'did' ? chgUseText(u) : t('chg_pause_skip'))}</span></li>`;
    }).join('');
    const byHour = {};
    uses.forEach(u => { const x = hm(u); if (x) (byHour[x.slice(0, 2)] = byHour[x.slice(0, 2)] || []).push(Number(x.slice(3))); });
    const timed = Object.values(byHour).reduce((s, l) => s + l.length, 0);
    const top = Object.entries(byHour).sort((a, b) => b[1].length - a[1].length)[0];
    let peak = '';
    if (top && timed >= 3) {
        const total = Number(top[0]) * 60 + Math.round(top[1].reduce((s, m) => s + m, 0) / top[1].length / 5) * 5;
        const at = `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
        peak = `<p class="chg-hist-peak">${chgSvg('clock')}<span>${chgEsc(t('chg_hist_peak')).replace('{time}', `<bdi dir="ltr">${at}</bdi>`)}</span></p>`;
    }
    return `<details class="chg-hist"><summary><span class="chg-hist-t">${chgEsc(t('chg_hist_title'))}</span><span class="chg-hist-n">${uses.length}</span></summary>${peak}<ul class="chg-hist-list">${rows}</ul></details>`;
}
async function chgSetButton(goal, on, sw) {
    const p = { ...goal.change_plan, button: !!on };
    const { error } = await supabaseClient.from('vision_goals').update({ change_plan: p }).eq('id', goal.id).eq('user_id', currentUserId);
    if (error) { if (sw) sw.checked = !on; showAppToast(t('error_not_connected'), 'error'); return; }
    goal.change_plan = p;
    const cached = (typeof visionGoalsCache !== 'undefined' ? visionGoalsCache : []).find(g => g.id === goal.id);
    if (cached && cached !== goal) cached.change_plan = p;
    chgRenderHomeBtn();
    // תוכנית עם כפתור לא מופיעה ב"היום שלי" (getPeekGoalTaskItems) - מציירים מחדש
    if (typeof loadTodayTasks === 'function') loadTodayTasks();
}
// 🌙 החיבור ל״3 דברים טובים מהיום״: השעה נשמרת בחשבון (calPrefs.gtAt) - מהשעה הזאת החלון של האפליקציה מחכה במסך הבית
// (ר' goodThingsOpenNow ב-home.js), וכשכותבים את 3 הדברים - ✓ ביעד של היום (chgGratitudeSaved)
function chgGtLink(time) {
    if (typeof calSavePrefs === 'function') calSavePrefs({ gtAt: time || null });
    // מי שכיבה את ״3 דברים טובים״ בהגדרות - נדלק שוב (הבחירה עכשיו)
    if (time && typeof isGoodThingsOn === 'function' && !isGoodThingsOn()) {
        const tg = document.getElementById('good-things-toggle');
        if (tg && typeof toggleGoodThingsSetting === 'function') { tg.checked = true; toggleGoodThingsSetting(); }
    }
    if (typeof renderHomeChips === 'function') renderHomeChips();
}
async function chgSetGt(goal, on, sw) {
    if (on && !(typeof isPremiumUser !== 'undefined' && isPremiumUser)) { if (sw) sw.checked = false; if (typeof openPremiumUpgradeModal === 'function') openPremiumUpgradeModal(); return; }
    const p = { ...goal.change_plan, gt: !!on };
    const { error } = await supabaseClient.from('vision_goals').update({ change_plan: p }).eq('id', goal.id).eq('user_id', currentUserId);
    if (error) { if (sw) sw.checked = !on; showAppToast(t('error_not_connected'), 'error'); return; }
    goal.change_plan = p;
    const cached = (typeof visionGoalsCache !== 'undefined' ? visionGoalsCache : []).find(g => g.id === goal.id);
    if (cached && cached !== goal) cached.change_plan = p;
    chgGtLink(on ? p.time : (chgGtPlans().length ? chgGtPlans()[0].change_plan.time : null));
}
function chgGtPlans() {
    return (typeof visionGoalsCache !== 'undefined' ? visionGoalsCache : []).filter(g => !g.is_achieved && g.change_plan && typeof g.change_plan === 'object' && g.change_plan.gt && chgIsGratitude(g.change_plan.instead_id));
}
// נכתבו ״3 דברים טובים מהיום״ - הצעד של היום ביעד (ו-✓ בשגרה) מסומן לבד
function chgGratitudeSaved() {
    if (typeof visionCheckedToday !== 'function' || typeof toggleGoalReminderCheck !== 'function') return;
    chgGtPlans().forEach(g => { if (!visionCheckedToday(g.id, null)) toggleGoalReminderCheck(g.id, true); });
}
async function chgWeekly(goal, milestones, ans) {
    const p = { ...goal.change_plan };
    const today = getLocalDateString();
    p.checkins = (Array.isArray(p.checkins) ? p.checkins : []).concat([{ d: today, a: ans }]).slice(-30);
    p.week_start = today;
    const open = (milestones || []).filter(m => !m.is_done).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    const ids = (ans === 'easy' ? open.slice(0, 2) : ans === 'just' ? open.slice(0, 1) : []).map(m => m.id);
    p.level = Math.min(4, (Number(p.level) || 1) + ids.length);
    const { error } = await supabaseClient.from('vision_goals').update({ change_plan: p }).eq('id', goal.id).eq('user_id', currentUserId);
    if (error) { showAppToast(t('error_not_connected'), 'error'); return; }
    if (ids.length) await supabaseClient.from('vision_goal_milestones').update({ is_done: true }).in('id', ids).eq('user_id', currentUserId);
    showAppToast(t('chg_check_toast_' + ans));
    await loadVisionGoals();
}

// ✍️ "לכתוב במילים שלי" עם AI: כותבים מה מפריע, והעוזר מציע רגע, שעה, מה במקום ותוכנית ב׳ - ואז ממשיכים
// לשלב "מתי", עם הכל ממולא וניתן לשינוי. 5 ניסיונות חינם (מאז 2026-12-05: "לכל דבר יהיה 5 ניסיונות"), ואז פרימיום
function chgOpenAi() {
    if (!isPremiumUser && cachedChangeAiLifetimeUsed >= CHANGE_AI_FREE_LIFETIME_LIMIT) { showAiFreeLimitReached('feature_name_change_ai', CHANGE_AI_FREE_LIFETIME_LIMIT); return; }
    const layer = document.getElementById('chg-layer');
    if (!layer) return;
    layer.innerHTML = `<div class="chg-sheet"><div class="chg-top"><button type="button" class="chg-icon-btn" data-act="back" aria-label="${chgEsc(t('gv_back'))}">${CHG_BACK_SVG}</button><span></span><button type="button" class="chg-icon-btn" data-act="close" aria-label="${chgEsc(t('close_btn'))}">${chgSvg('x')}</button></div>
        <div class="chg-body"><h1 class="chg-title is-start chg-dirt">${chgEsc(t('chg_ai_q'))}</h1><textarea class="chg-input chg-ai-text" id="chg-ai-text" rows="5" maxlength="600" placeholder="${chgEsc(t('chg_ai_ph'))}" aria-label="${chgEsc(t('chg_ai_q'))}"></textarea></div>
        <button type="button" class="chg-next" data-act="go">${chgEsc(t('chg_ai_go'))}</button></div>`;
    layer.querySelector('[data-act="back"]').onclick = () => chgRender();
    layer.querySelector('[data-act="close"]').onclick = closeChangeFlow;
    layer.querySelector('[data-act="go"]').onclick = e => chgAiBuild(e.currentTarget);
    setTimeout(() => document.getElementById('chg-ai-text')?.focus(), 40);
}
async function chgAiBuild(btn) {
    const text = (document.getElementById('chg-ai-text')?.value || '').trim();
    if (!text) { showAppToast(t('chg_need_topic'), 'error'); return; }
    btn.disabled = true;
    const label = btn.textContent;
    btn.textContent = t('chg_ai_working');
    try {
        const { data: s } = await supabaseClient.auth.getSession();
        const token = s && s.session ? s.session.access_token : null;
        const res = await fetch(`${SUPABASE_URL}/functions/v1/change-plan-ai`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ text, lang: currentLang }) });
        const r = await res.json().catch(() => ({}));
        if (r.error === 'limit_reached') {
            if (r.scope === 'free_lifetime') { cachedChangeAiLifetimeUsed = Math.max(cachedChangeAiLifetimeUsed, CHANGE_AI_FREE_LIFETIME_LIMIT); showAiFreeLimitReached('feature_name_change_ai', CHANGE_AI_FREE_LIFETIME_LIMIT); }
            else if (typeof openAiTopupSheet === 'function') openAiTopupSheet();   // 🤖 נגמרו פעולות ה-AI (ai-topup.js)
            else showAppToast(t('routine_ai_limit'), 'error');
            return;
        }
        if (!res.ok || !r.plan) { showAppToast(t('chg_ai_failed'), 'error'); return; }
        if (!isPremiumUser) cachedChangeAiLifetimeUsed++;
        const p = r.plan;
        const topic = CHG_TOPICS.find(x => x.id === p.topic) || null;
        const instead = String(p.instead || '').slice(0, 80);
        chg = { ...chg, topicId: topic ? topic.id : null, own: !topic, bother: String(p.bother || text).slice(0, 80), moment: String(p.moment || '').slice(0, 60), momentOther: true, momentKey: 'own',
            time: /^\d{2}:\d{2}$/.test(p.time || '') ? p.time : (topic ? topic.time : chg.time), helpers: instead ? [{ id: null, text: instead }] : [], instead, insteadId: null,
            why: String(p.why || '').slice(0, 120), planB: String(p.plan_b || '').slice(0, 120) };
        chgGo(instead ? 'when' : 'help');
    } catch {
        showAppToast(t('chg_ai_failed'), 'error');
    } finally {
        if (btn.isConnected) { btn.disabled = false; btn.textContent = label; }
    }
}

// 🫧 הכפתור לרגע הקשה (כיוון 3): כפתור קטן עם ציור של נשימה במסך הבית, לכל תוכנית שהכפתור שלה דלוק.
// 👣 שני צעדים, דבר אחד בכל פעם (בחירתה 2026-12-14: אפשרות 2, "במקום דקה 30 שניות לנשום"). שם הרגע כתוב בגדול בשניהם:
// 1. רק לנשום - 30 שניות (עיגול שגדל ב"שואפים" וקטן ב"נושפים", 4 + 6 שניות), ולמה זה חשוב. נגמר - עוברים לבד לצעד 2
//    ("לבחור עכשיו" עובר קודם).
// 2. לבחור דבר אחד ממה שעוזר (או "משהו אחר עזר לי"). נגיעה בבחירה מסיימת: ✓ להיום ביעד ונספר ב"השבוע זה כבר עבד…".
//    "עוד 30 שניות לנשום" חוזר לצעד 1; "לא הפעם" - בלי ציון, ומופיעה הגרסה הקטנה ("ואם בכל זאת?").
// כל נגיעה נשמרת ב-change_plan.uses (60 אחרונות), עם מה שנבחר (h: מזהה, או x: הטקסט)
const CHG_BREATH_SECS = 30, CHG_BREATH_IN = 4, CHG_BREATH_CYCLE = 10;
let chgBreathTimer = 0;
// מה שעוזר = החצים של מפת הפתרונות: הדולק ראשון, ועד 4 (בכפתור לרגע הקשה וב"אז…" של התוכנית)
function chgPlanHelpers(goal) {
    const arrows = chgArrowsOf(goal);
    const f = chgFocusKey(goal, arrows);
    return arrows.filter(a => a.k === f).concat(arrows.filter(a => a.k !== f)).slice(0, 4)
        .map(a => ({ id: a.id || null, text: chgArrowText(a), g: chgArrowGlyph(a) })).filter(h => h.text);
}
function chgButtonGoals() {
    return (typeof visionGoalsCache !== 'undefined' ? visionGoalsCache : [])
        .filter(g => !g.is_achieved && g.change_plan && typeof g.change_plan === 'object' && g.change_plan.button === true)
        .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
}
function chgRenderHomeBtn() {
    const btn = document.getElementById('btn-home-moment');
    if (!btn) return;
    const has = chgButtonGoals().length > 0;
    btn.classList.toggle('hidden', !has);
    if (has && !btn.querySelector('[data-lh]')) btn.innerHTML = chgSvg('lighthouse').replace('<svg ', '<svg data-lh="1" ');
}
function openChangeMomentFromHome() {
    const list = chgButtonGoals();
    if (list.length === 1) chgOpenPause(list[0].id);
    else if (list.length > 1) chgOpenPicker(list);
}
function chgClosePause() {
    clearInterval(chgBreathTimer);
    document.querySelectorAll('#chg-pause').forEach(x => x.remove());
}
function chgPauseLayer(html) {
    chgClosePause();
    const layer = document.createElement('div');
    layer.id = 'chg-pause';
    layer.className = 'chg-pause';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('aria-label', t('chg_pause_title'));
    layer.innerHTML = `<div class="chg-pause-in"><div class="chg-pause-top"><span></span><span class="chg-pause-label">${chgEsc(t('chg_pause_title'))}</span><button type="button" class="chg-icon-btn" data-act="close" aria-label="${chgEsc(t('close_btn'))}">${chgSvg('x')}</button></div>${html}</div>`;
    layer.addEventListener('keydown', e => { if (e.key === 'Escape') chgClosePause(); });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(layer);
    setTimeout(() => layer.querySelector('[data-act="close"]')?.focus({ preventScroll: true }), 60);
    return layer;
}
// יותר מתוכנית אחת עם כפתור - קודם בוחרים איזה רגע
function chgOpenPicker(list) {
    const layer = chgPauseLayer(`<div class="chg-pick">${list.map(g => {
        const tp = CHG_TOPICS.find(x => x.id === g.change_plan.topic) || null;
        // אותו שם כמו בלשוניות - מה שמפריע (chgPlanName)
        return `<button type="button" class="chg-pick-btn" data-goal="${chgEsc(g.id)}"><span class="chg-pause-card-ic">${chgSvg(tp ? chgTopicGlyph(tp.id) : 'wind')}</span><span class="chg-pick-t">${chgEsc(g.title || (tp ? t('chg_t_' + tp.id) : g.change_plan.bother))}</span></button>`;
    }).join('')}</div>`);
    layer.addEventListener('click', e => {
        if (e.target.closest('[data-act="close"]')) { chgClosePause(); return; }
        const b = e.target.closest('[data-goal]');
        if (b) chgOpenPause(b.dataset.goal);
    });
}
function chgWeekUses(p) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    const startDay = ['he', 'ar'].includes(currentLang) ? 0 : 1;
    d.setDate(d.getDate() - ((d.getDay() - startDay + 7) % 7));
    const from = getLocalDateString(d);
    return (Array.isArray(p.uses) ? p.uses : []).filter(u => u && u.a === 'did' && u.d >= from).length;
}
function chgMomentName(goal) {
    const p = goal.change_plan || {};
    const tp = CHG_TOPICS.find(x => x.id === p.topic) || null;
    return String(goal.title || '').trim() || (tp ? t('chg_t_' + tp.id) : String(p.bother || ''));
}
function chgOpenPause(goalId) {
    const goal = (typeof visionGoalsCache !== 'undefined' ? visionGoalsCache : []).find(g => g.id === goalId);
    if (!goal || !goal.change_plan) return;
    const layer = chgPauseLayer(`
        <div class="chg-dots chg-step-dots" aria-hidden="true"><i></i><i></i></div>
        <h2 class="chg-step-t" tabindex="-1"></h2>
        <div class="chg-step"></div>`);
    layer.addEventListener('click', e => {
        const b = e.target.closest('[data-act]');
        if (!b) return;
        const a = b.dataset.act;
        if (a === 'close') chgClosePause();
        else if (a === 'again') chgStepBreathe(layer, goal);
        else if (a === 'pick') chgStepPick(layer, goal);
        else if (a === 'other') chgStepOther(layer, goal);
        else if (a === 'other-save') {
            const x = (layer.querySelector('#chg-other-in')?.value || '').trim();
            chgPauseDone(goal.id, 'did', b, x ? { x, arrow: true } : null);
        } else if (a === 'did' || a === 'skip') chgPauseDone(goal.id, a, b);
    });
    chgStepBreathe(layer, goal, true);
}
function chgStepShow(layer, n, title, html) {
    clearInterval(chgBreathTimer);
    layer.querySelectorAll('.chg-step-dots i').forEach((d, i) => { d.className = i === n ? 'on now' : ''; });
    layer.querySelector('.chg-step-t').innerHTML = title;
    const step = layer.querySelector('.chg-step');
    step.className = `chg-step is-${n + 1}`;
    step.innerHTML = html;
    layer.querySelector('.chg-pause-in').scrollTop = 0;
}
// צעד 1: רק לנשום
function chgStepBreathe(layer, goal, first) {
    const why = String(goal.why || '').trim();
    chgStepShow(layer, 0, chgEsc(chgMomentName(goal)), `
        <div class="chg-pause-gap"></div>
        <div class="chg-breath" role="timer">
            <span class="chg-breath-ring r1" aria-hidden="true"></span><span class="chg-breath-ring r2" aria-hidden="true"></span>
            <span class="chg-breath-core"><span class="chg-breath-word" aria-live="polite"></span><span class="chg-breath-time" dir="ltr"></span></span>
        </div>
        ${why ? `<div class="chg-pause-why">${chgSvg('heart')}<span>${chgEsc(why)}</span></div>` : ''}
        <div class="chg-pause-gap"></div>
        <div class="chg-pause-row is-one"><button type="button" data-act="pick">${chgEsc(t('chg_step_now'))}</button></div>`);
    if (!first) layer.querySelector('.chg-step-t').focus({ preventScroll: true });
    chgBreathStart(layer, goal);
}
// צעד 2: לבחור דבר אחד. נגיעה בבחירה מסיימת
function chgStepPick(layer, goal) {
    const p = goal.change_plan;
    const tp = CHG_TOPICS.find(x => x.id === p.topic) || null;
    const n = chgWeekUses(p);
    chgStepShow(layer, 1, `${chgEsc(chgMomentName(goal))}<span>${chgEsc(t('chg_step_pick'))}</span>`, `
        <div class="chg-pause-gap"></div>
        ${chgPlanHelpers(goal).map(h => `<button type="button" class="chg-pause-card" data-act="did"${h.id ? ` data-h="${chgEsc(h.id)}"` : ` data-x="${chgEsc(h.text)}"`}><span class="chg-pause-card-ic">${chgSvg(h.id ? h.g : (h.g === 'pencil' && tp ? chgTopicGlyph(tp.id) : h.g))}</span><span class="chg-pause-card-t">${chgEsc(h.text)}</span></button>`).join('')}
        <button type="button" class="chg-pause-card is-other" data-act="other"><span class="chg-pause-card-ic">${chgSvg('check')}</span><span class="chg-pause-card-t">${chgEsc(t('chg_step_other'))}</span></button>
        <div class="chg-pause-gap"></div>
        ${n ? `<div class="chg-pause-week">${chgSvg('check')}<span>${chgEsc(n === 1 ? t('chg_pause_week_one') : t('chg_pause_week').replace('{n}', n))}</span></div>` : ''}
        <div class="chg-pause-row"><button type="button" data-act="again">${chgEsc(t('chg_pause_more'))}</button><button type="button" data-act="skip">${chgEsc(t('chg_pause_skip'))}</button></div>`);
    layer.querySelector('.chg-step-t').focus({ preventScroll: true });
}
// ✍️ "משהו אחר עזר לי" (בקשתה 2026-12-15: "מה זה משהו אחר עזר לי?" - והסכימה לשדה): "מה עזר?" - נשמר ברגעים הקשים, ונוסף
// כחץ במפת הפתרונות (אם יש מקום ואם הוא עוד לא שם). "בלי לכתוב" - כמו קודם, רק "עשיתי את זה"
function chgStepOther(layer, goal) {
    chgStepShow(layer, 1, `${chgEsc(chgMomentName(goal))}<span>${chgEsc(t('chg_other_q'))}</span>`, `
        <div class="chg-pause-gap"></div>
        <textarea class="chg-input chg-other-in" id="chg-other-in" rows="3" maxlength="80" aria-label="${chgEsc(t('chg_other_q'))}"></textarea>
        <div class="chg-pause-gap"></div>
        <div class="chg-pause-row"><button type="button" data-act="other-save">${chgEsc(t('vision_goal_save_btn'))}</button><button type="button" data-act="did">${chgEsc(t('chg_other_skip'))}</button></div>`);
    const inp = layer.querySelector('#chg-other-in');
    if (!inp) return;
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); layer.querySelector('[data-act="other-save"]')?.click(); } });
    setTimeout(() => inp.focus({ preventScroll: true }), 60);
}
// מילה ארוכה בשפה אחרת (Einatmen, Hengitä sisään…) - קטנה עד שנכנסת לעיגול, בלי לחתוך באמצע מילה. בזמן הנשימה העיגול
// קטן עד 80% (בסוף הנשיפה) והמילה לא זזה - לכן היא נמוכה (עד 2 שורות קטנות)
function chgFitWord(el) {
    el.style.fontSize = '';
    const box = el.parentElement;
    if (!box || !box.clientWidth) return;
    const maxH = box.clientHeight * 0.36;
    let size = parseFloat(getComputedStyle(el).fontSize) || 31;
    while (size > 14 && (el.scrollWidth > el.clientWidth || el.offsetHeight > maxH)) { size -= 2; el.style.fontSize = size + 'px'; }
}
function chgBreathStart(layer, goal) {
    clearInterval(chgBreathTimer);
    const box = layer.querySelector('.chg-breath');
    const word = layer.querySelector('.chg-breath-word');
    const clock = layer.querySelector('.chg-breath-time');
    if (!box || !word || !clock) return;
    box.classList.add('is-running');
    const start = Date.now();
    let last = '';
    const tick = () => {
        if (!layer.isConnected) { clearInterval(chgBreathTimer); return; }
        const s = (Date.now() - start) / 1000;
        if (s >= CHG_BREATH_SECS) { chgStepPick(layer, goal); return; }
        const w = (s % CHG_BREATH_CYCLE) < CHG_BREATH_IN ? t('chg_breath_in') : t('chg_breath_out');
        if (w !== last) { word.textContent = w; last = w; chgFitWord(word); }
        clock.textContent = `00:${String(Math.ceil(CHG_BREATH_SECS - s)).padStart(2, '0')}`;
    };
    tick();
    chgBreathTimer = setInterval(tick, 200);
}
// extra: { x - מה שכתבו ב"מה עזר?", arrow - להוסיף אותו כחץ במפה }
async function chgPauseDone(goalId, a, btn, extra) {
    const goal = (typeof visionGoalsCache !== 'undefined' ? visionGoalsCache : []).find(g => g.id === goalId);
    if (!goal || !supabaseClient || !currentUserId) { chgClosePause(); return; }
    if (btn) btn.disabled = true;
    const p = { ...goal.change_plan };
    const now = new Date();
    const at = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const use = { d: getLocalDateString(now), t: at, a };
    const x = extra && extra.x ? String(extra.x).trim().slice(0, 80) : '';
    if (a === 'did' && x) use.x = x;
    else if (a === 'did' && btn && btn.dataset.h) use.h = btn.dataset.h;
    else if (a === 'did' && btn && btn.dataset.x) use.x = btn.dataset.x.slice(0, 80);
    p.uses = (Array.isArray(p.uses) ? p.uses : []).concat([use]).slice(-60);
    let added = false;
    if (a === 'did' && x && extra.arrow) {
        const arrows = chgArrowsOf(goal);
        if (arrows.length < CHG_ARROWS_MAX && !arrows.some(r => chgSameText(chgArrowText(r), x))) {
            p.arrows = arrows.concat([{ k: chgNewKey(), id: null, text: x, src: 'other' }]);
            p.focus = chgFocusKey(goal, arrows);
            added = true;
        }
    }
    const { error } = await supabaseClient.from('vision_goals').update({ change_plan: p }).eq('id', goal.id).eq('user_id', currentUserId);
    if (error) { if (btn) btn.disabled = false; showAppToast(t('error_not_connected'), 'error'); return; }
    goal.change_plan = p;
    chgClosePause();
    // הכרטיס של היעד פתוח ("לנסות עכשיו") - הרשימה של הרגעים הקשים מתעדכנת
    if (typeof renderVisionGoalsList === 'function' && typeof isGoalsViewOpen === 'function' && isGoalsViewOpen()) renderVisionGoalsList();
    if (a === 'did') {
        if (typeof visionCheckedToday === 'function' && typeof toggleGoalReminderCheck === 'function' && !visionCheckedToday(goal.id, null)) toggleGoalReminderCheck(goal.id, true);
        showAppToast(t(added ? 'chg_other_added' : 'chg_pause_did_toast'));
    } else {
        const b = String(p.plan_b || '').trim();
        if (b) chgShowSkipCard(b);
        else showAppToast(t('chg_pause_skip_toast'));
    }
}
// "לא הפעם" כשיש "ואם בכל זאת?": "זה בסדר. ואם קשה – …" נשאר על המסך כדקה, עם ספירה לאחור ופס שמתרוקן - שיהיה זמן
// לקרוא בנחת (בקשתה 2026-12-12: "ואם קשה (במה מפריע לי) שיהיה בערך דקה שם אפילו שיהיה אפשר לקרוא רגע"), ואז נסגר לבד.
// ✕ או "סגירה" סוגרים לפני
const CHG_SKIP_SECS = 60;
function chgShowSkipCard(b) {
    const layer = chgPauseLayer(`
        <div class="chg-skip">
            <div class="chg-pause-card chg-skip-card"><span class="chg-pause-card-ic">${chgSvg('heart')}</span><span class="chg-pause-card-t is-big">${chgEsc(t('chg_pause_skip_b').replace('{b}', b))}</span></div>
            <div class="chg-skip-time" role="timer"><span class="chg-skip-bar" aria-hidden="true"><i></i></span><span class="chg-skip-clock" dir="ltr">01:00</span></div>
        </div>
        <div class="chg-pause-gap"></div>
        <button type="button" class="chg-next" data-act="close">${chgEsc(t('close_btn'))}</button>`);
    layer.classList.add('is-skip');
    layer.addEventListener('click', e => { if (e.target.closest('[data-act="close"]')) chgClosePause(); });
    const clock = layer.querySelector('.chg-skip-clock');
    const bar = layer.querySelector('.chg-skip-bar i');
    const start = Date.now();
    const tick = () => {
        if (!layer.isConnected) { clearInterval(chgBreathTimer); return; }
        const s = (Date.now() - start) / 1000;
        if (s >= CHG_SKIP_SECS) { chgClosePause(); return; }
        const left = Math.ceil(CHG_SKIP_SECS - s);
        clock.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
        bar.style.transform = `scaleX(${Math.max(0, 1 - s / CHG_SKIP_SECS)})`;
    };
    tick();
    chgBreathTimer = setInterval(tick, 250);
}
// 🍎 פעם אחת לכל תוכנית: יעד שנוצר לפני התיקון עם הסמל של הנושא (🍪 ליד "פרי או ירק במקום") מקבל את הסמל של מה שעוזר.
// רק כשהסמל עוד של הנושא (מי שבחר סמל אחר - נשאר), ו-ic: 1 שלא יחזור
// 🏷️ וגם פעם אחת: תוכנית שהשם שלה עוד מה שעוזר ("משהו עם חלבון") מקבלת את השם של מה שמפריע ("ברגע שמתחשק מתוק",
// chgPlanName). רק כשהשם עוד בדיוק מה שעוזר (מי ששינה את השם בעצמו - נשאר), ו-nm: 1 שלא יחזור
let chgIconFixing = false;
async function chgFixIcons() {
    if (chgIconFixing || !supabaseClient || !currentUserId) return;
    const list = (typeof visionGoalsCache !== 'undefined' ? visionGoalsCache : []).filter(g => g && g.change_plan && typeof g.change_plan === 'object' && (!g.change_plan.ic || !g.change_plan.nm));
    if (!list.length) return;
    chgIconFixing = true;
    let changed = false;
    try {
        for (const g of list) {
            const p = g.change_plan;
            const upd = {};
            const np = { ...p, ic: 1, nm: 1 };
            if (!p.ic) {
                const tp = CHG_TOPICS.find(x => x.id === p.topic) || null;
                const main = p.instead_id || (Array.isArray(p.helpers) && p.helpers[0] && p.helpers[0].id) || null;
                const icon = g.icon === (tp ? tp.icon : '🔄') ? chgGoalIcon(main) : g.icon;
                if (icon !== g.icon) upd.icon = icon;
            }
            if (!p.nm) {
                const mk = chgMomentKeyOf(p);
                if (mk && !p.mk) np.mk = mk;
                const instead = String(p.instead || '').trim();
                const name = chgPlanName(mk, p.moment, p.bother, p.instead);
                if (name && instead && String(g.title || '').trim() === instead && name !== g.title) upd.title = name;
            }
            const { error } = await supabaseClient.from('vision_goals').update({ ...upd, change_plan: np }).eq('id', g.id).eq('user_id', currentUserId);
            if (error) continue;
            if (Object.keys(upd).length) changed = true;
            Object.assign(g, upd);
            g.change_plan = np;
        }
    } catch { /* בפעם הבאה */ } finally { chgIconFixing = false; }
    if (changed) loadVisionGoals();
}
// אחרי שהיעדים נטענים (פתיחת האפליקציה, שינוי ביעד) - הכפתור במסך הבית מתעדכן
if (typeof loadVisionGoals === 'function') {
    const chgOrigLoadGoals = loadVisionGoals;
    loadVisionGoals = async function () { const r = await chgOrigLoadGoals.apply(this, arguments); try { chgRenderHomeBtn(); chgFixIcons(); chgTrialAutoAll(); } catch {} return r; };
}
