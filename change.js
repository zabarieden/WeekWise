// --- 🔄 "מה מפריע לי" (לפי בקשה מפורשת, 2026-11-18: "לעשות קטגוריה ביעדים של מה מפריע לך ומה תרצה לשנות? בוא נעשה
// צעדים ושיהיה באמת ממש חכם ועוזר"; ההחלטות שלה: AI - שניהם, כפתור משלו ב"היעדים שלי", השם "מה מפריע לי"; נוספו
// נראות, בדידות וחברים ועוד נושאים).
// הזרימה: מה מפריע → מתי זה קורה (והשעה) → מה במקום ולמה זה חשוב → התוכנית: "כש… אז…", "ואם בכל זאת…", סולם של 3
// שלבים. נוצר יעד רגיל (vision_goals, track 'steps') עם הצעד הקטן היומי, ✓ ב"השגרה שלי" בשעה של הרגע, ו-change_plan
// (הרגע, השעה, ה"במקום", תוכנית ב׳, השלב בסולם, הבדיקות השבועיות). כל שבוע: "איך הלך השבוע?" - בדיוק → שלב הבא,
// קל מדי → מדלגים שלב, קשה → נשארים. ---
// time: null - נושא שאין לו שעה (בקשתה 2026-12-02: "נגיד שאין חברים זה שואל באיזה שעה - ואין קשר לשעה - תעבור אחד אחד"):
// בלי שורת השעה, ה-✓ בשגרה נכנס ל"בלי שעה"
// 🌳 עץ הגיוני לכל "במקום" (בקשתה 2026-12-03: "צריך לעבוד על עץ הגיוני לכל יעד", ואישרה את כל העץ): קודם בוחרים מה
// במקום, ורק אז הרגעים שמתאימים לו. לכל "במקום": סוג (m - ברגע שזה קורה, d - כל יום, w - פעם בשבוע), מתי (רגעים;
// '*' בסוף - גם הרגעים של הנושא; 'day' - יום בשבוע; '' - בלי רגע), סולם (t - 3 פעמים / 5 רגעים / בכל פעם,
// d - 3 ימים / 5 / כל יום, c - סולם משלו chg_l_<id>_1..3), שעה (אם שונה מהשעה של הרגע), ו"אם קשה" משלו (chg_h_<id>)
const chgI = (id, k, when, lad, time) => ({ id, k, when, lad, time: time || null });
const CHG_TOPICS = [
    { id: 'phone_bed', icon: '📱', category: 'personal', time: '22:30', moments: ['bedtime', 'evening', 'bored'], insteads: [chgI('phone_out', 'd', 'before_sleep', 'c'), chgI('read10', 'd', 'bedtime', 'c'), chgI('calm_music', 'm', 'bedtime,bored', 't'), chgI('journal', 'd', 'before_sleep', 'c')] },
    { id: 'procrastination', icon: '⏳', category: 'career', time: '09:00', moments: ['morning', 'work', 'bored', 'tired'], insteads: [chgI('two_min', 'm', 'urge_delay*', 't'), chgI('one_task', 'd', 'morning', 'd', '08:30'), chgI('pomodoro', 'd', 'work', 'c'), chgI('list_evening', 'd', 'evening', 'd', '21:00')] },
    { id: 'snacking', icon: '🍪', category: 'health', time: '21:00', moments: ['evening', 'bored', 'tired', 'stressed'], insteads: [chgI('tea', 'm', 'urge_snack*', 't'), chgI('fruit', 'm', 'urge_snack*', 't'), chgI('kitchen_closed', 'd', 'evening', 'd', '20:00'), chgI('walk5', 'm', 'urge_snack,bored*', 't')] },
    { id: 'late_sleep', icon: '🌙', category: 'health', time: '22:30', moments: ['bedtime', 'evening'], insteads: [chgI('screens_off', 'd', 'hour_before_sleep', 'c'), chgI('alarm_bed', 'd', 'evening', 'd', '22:00'), chgI('same_time', 'd', 'evening', 'd', '22:30'), chgI('wind_down', 'd', 'hour_before_sleep', 'd')] },
    { id: 'looks', icon: '🪞', category: 'personal', time: null, moments: ['mirror', 'social', 'morning'], insteads: [chgI('kind_line', 'm', 'mirror', 't'), chgI('three_good', 'd', 'evening', 'd', '21:00'), chgI('comfy_clothes', 'd', 'dressing', 'd'), chgI('care10', 'd', 'evening,morning', 'd', '21:00'), chgI('unfollow', 'm', 'social', 'c')] },
    { id: 'lonely', icon: '🤝', category: 'relationships', time: null, moments: ['evening', 'weekend', 'alone'], insteads: [chgI('message_one', 'd', 'once_day', 'd'), chgI('class_group', 'w', 'day', 'c'), chgI('call', 'w', 'evening,weekend', 'c'), chgI('say_yes', 'w', 'invite', 'c')] },
    { id: 'overthinking', icon: '🌀', category: 'personal', time: '21:30', moments: ['bedtime', 'stressed', 'alone'], insteads: [chgI('write_down', 'm', 'thoughts_start,bedtime', 't'), chgI('worry_time', 'd', 'set_time', 'd'), chgI('breaths', 'm', 'thoughts_start*', 't'), chgI('walk_out', 'm', 'stressed', 't')] },
    { id: 'comparison', icon: '📲', category: 'personal', time: null, moments: ['social', 'morning', 'bedtime'], insteads: [chgI('app_limit', 'd', '', 'c'), chgI('unfollow', 'm', 'social', 'c'), chgI('no_phone_morning', 'd', 'morning', 'd', '07:30'), chgI('gratitude', 'd', 'before_sleep', 'd')] },
    { id: 'self_critic', icon: '🗣️', category: 'personal', time: null, moments: ['work', 'mirror', 'evening'], insteads: [chgI('friend_voice', 'm', 'critic_up*', 't'), chgI('small_win', 'd', 'evening', 'd', '21:00'), chgI('not_ten', 'm', 'work', 't'), chgI('kind_note', 'd', 'morning', 'd')] },
    { id: 'anger', icon: '😤', category: 'relationships', time: null, moments: ['stressed', 'tired', 'work'], insteads: [chgI('breaths5', 'm', 'anger_up*', 't'), chgI('count10', 'm', 'anger_up*', 't'), chgI('step_out', 'm', 'anger_up*', 't'), chgI('say_feel', 'm', 'after_calm', 't')] },
    { id: 'spending', icon: '💸', category: 'finance', time: null, moments: ['shopping', 'social', 'bored', 'stressed'], insteads: [chgI('wait24', 'm', 'urge_buy*', 't'), chgI('list_only', 'm', 'shopping', 'c'), chgI('week_sum', 'w', 'day', 'c'), chgI('unsubscribe', 'm', 'social,email', 'c')] },
    { id: 'not_moving', icon: '🚶', category: 'health', time: '18:00', moments: ['morning', 'after_work', 'work'], insteads: [chgI('walk10', 'd', 'after_work', 'd'), chgI('stairs', 'm', 'work', 't'), chgI('stretch5', 'd', 'morning', 'd', '07:30'), chgI('dance', 'd', 'anytime', 'd')] },
    { id: 'sweets', icon: '🍫', category: 'health', time: null, moments: ['meals', 'evening', 'stressed', 'tired'], insteads: [chgI('fruit2', 'm', 'urge_sweet*', 't'), chgI('one_square', 'm', 'urge_sweet*', 't'), chgI('not_home', 'w', 'shopping', 'c'), chgI('protein', 'm', 'urge_sweet*', 't')] },
    { id: 'low_energy', icon: '🔋', category: 'health', time: '08:00', moments: ['morning', 'after_work', 'tired'], insteads: [chgI('water_morning', 'd', 'morning', 'd', '07:30'), chgI('sun10', 'd', 'morning,noon', 'd', '10:00'), chgI('same_sleep', 'd', 'evening', 'd', '22:30'), chgI('short_walk', 'm', 'tired', 't')] },
    { id: 'messy_home', icon: '🧺', category: 'personal', time: '20:00', moments: ['evening', 'morning', 'weekend'], insteads: [chgI('tidy5', 'd', 'evening', 'd', '20:00'), chgI('dishes', 'm', 'meals', 't'), chgI('one_place', 'w', 'day', 'c'), chgI('one_drawer', 'w', 'day', 'c')] },
    { id: 'no_me_time', icon: '🌿', category: 'personal', time: '21:00', moments: ['evening', 'weekend', 'morning'], insteads: [chgI('me15', 'd', 'evening,morning', 'd', '21:00'), chgI('hobby_week', 'w', 'day', 'c'), chgI('walk_alone', 'd', 'evening,weekend', 'd', '19:00'), chgI('say_no', 'm', 'asked', 'c')] },
    { id: 'late', icon: '⏰', category: 'career', time: '07:30', moments: ['morning', 'work'], insteads: [chgI('leave10', 'd', 'morning', 'd', '07:30'), chgI('prep_evening', 'd', 'evening', 'd', '21:00'), chgI('alarm_early', 'd', 'morning', 'd', '06:45'), chgI('buffer', 'm', 'planning', 't')] },
    // עישון: "עם חברים" במקום "ברשתות" (תיקון שאישרה בעץ)
    { id: 'smoking', icon: '🚭', category: 'health', time: null, moments: ['stressed', 'meals', 'morning', 'friends'], insteads: [chgI('walk_instead', 'm', 'urge_smoke*', 't'), chgI('water_gum', 'm', 'urge_smoke*', 't'), chgI('one_less', 'd', '', 'c'), chgI('delay10', 'm', 'urge_smoke*', 't')] },
];
// השעה של רגע (ל"כל יום"). רגע בלי שעה (פעם ביום כשנוח, מתי שבא, בסופ"ש) - בלי שורת השעה
const CHG_MOMENT_TIME = { morning: '08:00', dressing: '07:30', noon: '13:00', work: '09:00', after_work: '18:00', set_time: '18:00', evening: '20:30', hour_before_sleep: '21:30', before_sleep: '22:00', bedtime: '22:30' };
const CHG_GENERIC_MOMENTS = ['morning', 'evening', 'bedtime', 'bored', 'stressed', 'tired'];
// מה שצריך לדעת על ה"במקום" שנבחר: סוג, רגעים, סולם. "במקום" שכתבו לבד - כל יום, הרגעים של הנושא והסולם הכללי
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

function openChangeFlow() {
    chg = { step: 'topic', topicId: null, bother: '', moment: '', momentKey: null, time: '21:00', weekday: new Date().getDay(), instead: '', insteadId: null, why: '', planB: '', routine: true, own: false };
    let layer = document.getElementById('chg-layer');
    if (!layer) {
        layer = document.createElement('div');
        layer.id = 'chg-layer';
        layer.className = 'chg-layer';
        layer.setAttribute('role', 'dialog');
        layer.setAttribute('aria-modal', 'true');
        layer.addEventListener('keydown', e => { if (e.key === 'Escape') closeChangeFlow(); });
        (document.querySelector('.phone-wrapper') || document.body).appendChild(layer);
    }
    layer.setAttribute('aria-label', t('chg_title'));
    layer.classList.remove('hidden');
    chgRender();
}
function closeChangeFlow() {
    if (typeof nmCloseTimePickers === 'function') nmCloseTimePickers();
    const layer = document.getElementById('chg-layer');
    if (layer) layer.classList.add('hidden');
    chg = null;
}
// קודם מה במקום, ורק אז מתי (העץ שאישרה). "במקום" בלי רגע (כל יום, בלי רגע מסוים) - בלי שלב "מתי"
function chgSteps() { return chg && chg.insteadId && chgSpec().none ? ['topic', 'instead', 'plan'] : ['topic', 'instead', 'moment', 'plan']; }
function chgGo(step) {
    if (typeof nmCloseTimePickers === 'function') nmCloseTimePickers();
    if (step === 'moment' && chgSpec().none) step = 'plan';
    if (step === 'moment' || step === 'plan') chgPrepareWhen();
    chg.step = step;
    chgRender();
}
function chgBack() { const s = chgSteps(); const i = s.indexOf(chg.step); if (i <= 0) closeChangeFlow(); else chgGo(s[i - 1]); }
// ברירת המחדל של "מתי" ל"במקום" שנבחר: הרגע הראשון שמתאים לו (והשעה שלו), יום בשבוע, או "כל יום" כשאין רגע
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

// צ'יפים לבחירה אחת, עם "אחר" שפותח שדה (כמו כל בחירה קבועה באפליקציה)
// options: [[key, label]]; noOther - בלי "אחר" (ימי השבוע - הרשימה שלמה)
function chgChips(name, options, current, otherOn, noOther) {
    return `<div class="chg-chips" role="radiogroup">${options.map(([key, label]) => `<button type="button" class="chg-chip${!otherOn && current === key ? ' on' : ''}" role="radio" aria-checked="${!otherOn && current === key}" data-${name}="${chgEsc(key)}">${chgEsc(label)}</button>`).join('')}${noOther ? '' : `<button type="button" class="chg-chip${otherOn ? ' on' : ''}" role="radio" aria-checked="${!!otherOn}" data-${name}-other="1">${chgEsc(t('nm_other'))}</button>`}</div>`;
}
function chgRender() {
    const layer = document.getElementById('chg-layer');
    if (!layer || !chg) return;
    const tp = chgTopic();
    const steps = chgSteps();
    const idx = steps.indexOf(chg.step);
    const dots = steps.map((s, i) => `<i class="${i <= idx ? 'on' : ''}"></i>`).join('');
    const head = `<div class="chg-top"><button type="button" class="chg-icon-btn" data-act="back" aria-label="${chgEsc(t('gv_back'))}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button><span class="chg-dots" aria-hidden="true">${dots}</span><button type="button" class="chg-icon-btn" data-act="close" aria-label="${chgEsc(t('close_btn'))}">✕</button></div>`;
    let body = '';
    if (chg.step === 'topic') {
        body = `<h2 class="chg-q">${chgEsc(t('chg_q_topic'))}</h2>
            <div class="chg-topics">${CHG_TOPICS.map(x => `<button type="button" class="chg-topic${chg.topicId === x.id ? ' on' : ''}" data-topic="${x.id}"><span class="chg-topic-icon" aria-hidden="true">${x.icon}</span><span>${chgEsc(t('chg_t_' + x.id))}</span></button>`).join('')}
            <button type="button" class="chg-topic${chg.own ? ' on' : ''}" data-topic="own"><span class="chg-topic-icon" aria-hidden="true">✍️</span><span>${chgEsc(t('nm_other'))}</span></button></div>
            ${chg.own ? `<textarea class="chg-input chg-grow" id="chg-own" rows="1" maxlength="80" placeholder="${chgEsc(t('chg_own_ph'))}" aria-label="${chgEsc(t('chg_own_ph'))}">${chgEsc(chg.bother)}</textarea>` : ''}
            <button type="button" class="chg-ai-btn" data-act="ai">${typeof SPARK_ICON !== 'undefined' ? SPARK_ICON : ''} ${chgEsc(t('chg_ai_btn'))}${isPremiumUser || cachedChangeAiLifetimeUsed < CHANGE_AI_FREE_LIFETIME_LIMIT ? '' : ' 🔒'}</button>`;
    } else if (chg.step === 'moment') {
        const spec = chgSpec();
        if (spec.day) {
            const days = [0, 1, 2, 3, 4, 5, 6].map(d => [String(d), chgWeekdayName(d)]);
            body = `<h2 class="chg-q">${chgEsc(t('chg_q_day'))}</h2>${chgChips('weekday', days, String(chg.weekday), false, true)}`;
        } else {
            const opts = spec.moments.map(k => [k, t('chg_m_' + k)]);
            const other = chg.momentOther || chg.momentKey === 'own';
            body = `<h2 class="chg-q">${chgEsc(t(spec.k === 'm' ? 'chg_q_moment' : 'chg_q_when_do'))}</h2>${chgChips('moment', opts, chg.momentKey, other)}
                ${other ? `<textarea class="chg-input chg-grow" id="chg-moment-own" rows="1" maxlength="60" placeholder="${chgEsc(t('chg_moment_ph'))}" aria-label="${chgEsc(t('chg_moment_ph'))}">${chgEsc(chg.momentKey === 'own' ? chg.moment : '')}</textarea>` : ''}
                ${chg.time && spec.k === 'd' ? `<div class="chg-time-row"><span>${chgEsc(t('chg_time_label'))}</span>${typeof nmTimeBtnHtml === 'function' ? nmTimeBtnHtml('chg-time', chg.time, t('chg_time_label'), v => { chg.time = v; }) : `<input type="time" id="chg-time-native" value="${chgEsc(chg.time)}">`}</div>` : ''}`;
        }
    } else if (chg.step === 'instead') {
        const opts = tp ? tp.insteads.map(x => [x.id, t('chg_i_' + x.id)]) : [];
        const other = chg.insteadOther || !opts.length;
        body = `<h2 class="chg-q">${chgEsc(t('chg_q_instead'))}</h2>${opts.length ? chgChips('instead', opts, chg.insteadId, other) : ''}
            ${other ? `<textarea class="chg-input chg-grow" id="chg-instead-own" rows="1" maxlength="80" placeholder="${chgEsc(t('chg_instead_ph'))}" aria-label="${chgEsc(t('chg_instead_ph'))}">${chgEsc(chg.insteadId ? '' : chg.instead)}</textarea>` : ''}
            <label class="chg-label">${chgEsc(t('chg_why_label'))}<textarea class="chg-input chg-grow" id="chg-why" rows="1" maxlength="120" placeholder="${chgEsc(t('chg_why_ph'))}">${chgEsc(chg.why)}</textarea></label>`;
    } else {
        const spec = chgSpec();
        if (!chg.planB) chg.planB = spec.item ? t('chg_h_' + spec.item.id) : tp ? t('chg_b_' + tp.id) : '';
        const rungs = chgRungs(spec);
        const time = spec.k === 'd' ? chg.time : null;
        const end = new Date(); end.setDate(end.getDate() + CHG_PLAN_DAYS);
        const routineLabel = spec.k === 'w' ? t('chg_routine_label_week').replace('{day}', chgWeekdayName(chg.weekday))
            : time ? t('chg_routine_label').replace('{time}', time) : t('chg_routine_label_notime');
        body = `<h2 class="chg-q">${chgEsc(t('chg_plan_title'))}</h2>
            <div class="chg-card-in chg-ifthen"><span>${chgEsc(t('chg_if'))}</span><b>${chgEsc(chg.moment)}${time ? ` · <bdi dir="ltr">${chgEsc(time)}</bdi>` : ''}</b><span>${chgEsc(t('chg_then'))}</span><b>${chgEsc(chg.instead)}</b></div>
            ${chgSummaryHtml(spec.k, time, chg.weekday, getLocalDateString(end))}
            <label class="chg-label">${chgEsc(t('chg_planb_label'))}<textarea class="chg-input chg-grow" id="chg-planb" rows="1" maxlength="120">${chgEsc(chg.planB)}</textarea></label>
            <div class="chg-card-in"><b>${chgEsc(t('chg_ladder_title'))}</b><ol class="chg-ladder">${rungs.map((r, i) => `<li class="${i === 0 ? 'now' : ''}">${chgEsc(r)}</li>`).join('')}</ol></div>
            <label class="chg-switch"><input type="checkbox" id="chg-routine" ${chg.routine ? 'checked' : ''}><span>${chgEsc(routineLabel)}</span></label>`;
    }
    const nextLabel = chg.step === 'plan' ? t('chg_create_btn') : t('chg_next');
    layer.innerHTML = `<div class="chg-sheet">${head}<div class="chg-body">${body}</div><button type="button" class="chg-next" data-act="next">${chgEsc(nextLabel)}</button></div>`;
    chgWire(layer);
}
function chgReadFields() {
    const v = id => { const el = document.getElementById(id); return el ? el.value.trim() : null; };
    if (chg.step === 'topic' && chg.own) chg.bother = v('chg-own') || '';
    if (chg.step === 'moment') { const own = v('chg-moment-own'); if (own !== null) { chg.moment = own; chg.momentKey = 'own'; } const nat = v('chg-time-native'); if (nat) chg.time = nat; }
    if (chg.step === 'instead') { const own = v('chg-instead-own'); if (own !== null) { chg.instead = own; chg.insteadId = null; } chg.why = v('chg-why') || ''; }
    if (chg.step === 'plan') { chg.planB = v('chg-planb') || ''; const sw = document.getElementById('chg-routine'); if (sw) chg.routine = sw.checked; }
}
function chgWire(layer) {
    layer.querySelectorAll('[data-topic]').forEach(b => b.onclick = () => {
        chgReadFields();
        const id = b.dataset.topic;
        if (id === 'own') { chg.own = true; chg.topicId = null; chgRender(); document.getElementById('chg-own')?.focus(); return; }
        if (chg.topicId !== id) { chg.instead = ''; chg.insteadId = null; chg.insteadOther = false; chgResetWhen(); chg.time = CHG_TOPICS.find(x => x.id === id).time; }
        chg.own = false; chg.topicId = id; chg.bother = t('chg_t_' + id);
        chgGo('instead');
    });
    const on = (sel, fn) => layer.querySelectorAll(sel).forEach(b => b.onclick = () => { chgReadFields(); fn(b); chgRender(); });
    // "במקום" אחר - גם הרגעים, השעה, "אם קשה" והסולם מתחילים מחדש (כל "במקום" והעץ שלו)
    on('[data-instead]', b => { const id = b.dataset.instead; if (chg.insteadId !== id) chgResetWhen(); chg.insteadId = id; chg.instead = t('chg_i_' + id); chg.insteadOther = false; });
    on('[data-instead-other]', () => { if (chg.insteadId) { chg.insteadId = null; chg.instead = ''; chgResetWhen(); } chg.insteadOther = true; });
    on('[data-moment]', b => { const k = b.dataset.moment; chg.momentKey = k; chg.moment = t('chg_m_' + k); chg.momentOther = false; chg.time = chgTimeFor(chgSpec(), k); });
    on('[data-moment-other]', () => { if (chg.momentKey !== 'own') chg.moment = ''; chg.momentKey = 'own'; chg.momentOther = true; });
    on('[data-weekday]', b => { chg.weekday = Number(b.dataset.weekday); chg.momentKey = 'day'; chg.moment = t('chg_weekday_once').replace('{day}', chgWeekdayName(chg.weekday)); });
    ['instead', 'moment'].forEach(n => layer.querySelectorAll(`[data-${n}-other]`).forEach(b => b.addEventListener('click', () => setTimeout(() => document.getElementById(`chg-${n}-own`)?.focus(), 0))));
    layer.querySelectorAll('.chg-grow').forEach(el => {
        const fit = () => { el.style.height = 'auto'; el.style.height = (el.scrollHeight + 2) + 'px'; };
        fit(); el.addEventListener('input', fit);
        el.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
    });
    layer.querySelector('[data-act="back"]').onclick = () => { chgReadFields(); chgBack(); };
    layer.querySelector('[data-act="close"]').onclick = closeChangeFlow;
    const ai = layer.querySelector('[data-act="ai"]');
    if (ai) ai.onclick = () => chgOpenAi();
    layer.querySelector('[data-act="next"]').onclick = e => chgNext(e.currentTarget);
    const first = layer.querySelector('.chg-input:not([type=checkbox])') || layer.querySelector('.chg-chip.on, .chg-topic.on');
    if (first && chg.step !== 'topic') setTimeout(() => first.focus({ preventScroll: true }), 30);
}
function chgNext(btn) {
    chgReadFields();
    if (chg.step === 'topic') {
        if (!chg.own || !chg.bother) { showAppToast(t('chg_need_topic'), 'error'); return; }
        chgGo('instead');
    } else if (chg.step === 'instead') {
        if (!chg.instead) { showAppToast(t('chg_need_instead'), 'error'); return; }
        chgGo('moment');
    } else if (chg.step === 'moment') {
        if (!chg.moment) { showAppToast(t('chg_need_moment'), 'error'); return; }
        chgGo('plan');
    } else chgCreate(btn);
}
function chgResetWhen() { chg.moment = ''; chg.momentKey = null; chg.momentOther = false; chg.planB = ''; }
// 🗓️ כמה פעמים, עד מתי והבדיקה השבועית - כתוב בתוכנית ובכרטיס של היעד (לפי בקשה מפורשת, 2026-12-05: "מתי זה נגמר? פעם בשבוע?
// לא היה רשום סיום, אני רוצה שהכל יהיה"). התוכנית = 3 שבועות, שלב אחד מהסולם בכל שבוע
const CHG_PLAN_DAYS = 21;
function chgSummaryHtml(kind, time, weekday, endDate) {
    const how = kind === 'w' ? t('chg_weekday_once').replace('{day}', chgWeekdayName(weekday))
        : kind === 'm' ? t('chg_sum_each_time') : t('chg_m_every_day');
    const until = endDate ? new Date(`${endDate}T00:00:00`).toLocaleDateString(currentLang, { day: 'numeric', month: 'long' }) : '';
    const row = (icon, html) => `<li><span class="chg-sum-ic" aria-hidden="true">${icon}</span><span>${html}</span></li>`;
    return `<ul class="chg-card-in chg-sum">
        ${row('🔁', `${chgEsc(how)}${kind === 'd' && time ? ` · <bdi dir="ltr">${chgEsc(time)}</bdi>` : ''}`)}
        ${until ? row('🏁', chgEsc(t('chg_sum_end').replace('{date}', until))) : ''}
        ${row('💬', chgEsc(t('chg_sum_check')))}
    </ul>`;
}

// "ליצור את היעד": יעד עם 3 שלבים (השבוע הראשון 3 פעמים, השני 5, השלישי כל יום), הצעד הקטן היומי, ✓ בשגרה
// בשעה של הרגע (בכל טאב שהוא שגרה של כל יום), ו-change_plan
async function chgCreate(btn) {
    if (!supabaseClient || !currentUserId) { showAppToast(t('error_not_connected'), 'error'); return; }
    if (btn) btn.disabled = true;
    const tp = chgTopic();
    const spec = chgSpec();
    const time = spec.k === 'd' ? chg.time || null : null;
    const today = getLocalDateString();
    const end = new Date(); end.setDate(end.getDate() + CHG_PLAN_DAYS);
    const plan = { v: 2, topic: tp ? tp.id : 'own', instead_id: chg.insteadId || null, kind: spec.k, bother: chg.bother, moment: chg.moment, time, weekday: spec.k === 'w' ? chg.weekday : null, instead: chg.instead, plan_b: chg.planB, level: 1, week_start: today, checkins: [] };
    // פעם בשבוע - הצעד הקטן ביום שנבחר (או היום), וה-✓ בשגרה רק ביום הזה
    const payload = {
        user_id: currentUserId, title: chg.instead, icon: tp ? tp.icon : '🔄', category: tp ? tp.category : 'personal', track_type: 'steps',
        reminder_freq: spec.k === 'w' ? 'weekly' : 'daily', reminder_weekday: spec.k === 'w' ? chg.weekday : null, reminder_text: chg.instead,
        template_key: `change:${plan.topic}`, target_date: getLocalDateString(end), why: chg.why || null, change_plan: plan,
    };
    const { data: goal, error } = await supabaseClient.from('vision_goals').insert(payload).select().single();
    if (error || !goal) { if (btn) btn.disabled = false; showAppToast(t('error_adding_item') + (error ? error.message : ''), 'error'); return; }
    const rungs = chgRungs(spec);
    await supabaseClient.from('vision_goal_milestones').insert(rungs.map((title, i) => ({ goal_id: goal.id, user_id: currentUserId, title, is_done: false, sort_order: (i + 1) * 10 })));
    let routineAdded = false;
    // ✓ ב"השגרה שלי" - גם לתוכנית של פעם בשבוע (2026-12-05: "כמו עזרה ליום יום, כמו משימה שבועית"): רק ביום שנבחר
    // (days_of_week), בטאבים שהיום הזה שלהם או בטאב הכללי
    if (chg.routine && typeof glibRoutineTabs === 'function') {
        const all = await glibRoutineTabs();
        let tabs = glibTargetTabs(all);
        if (spec.k === 'w') {
            const onDay = tabs.filter(tb => { const d = routineTabWeekdays(tb); return !d.length || d.includes(chg.weekday); });
            tabs = onDay.length ? onDay : tabs.slice(0, 1);
        }
        if (tabs.length) {
            const { error: rErr } = await supabaseClient.from('routine_items').insert(tabs.map(tb => ({ tab_id: tb.id, user_id: currentUserId, title: `🎯 ${chg.instead}`, time, kind: 'scheduled', vision_goal_id: goal.id, ...(spec.k === 'w' ? { days_of_week: String(chg.weekday) } : {}) })));
            routineAdded = !rErr;
        }
    }
    closeChangeFlow();
    visionSelectedGoalId = goal.id;
    visionAnimatePath = true;
    try { localStorage.setItem(VISION_SELECTED_KEY, goal.id); } catch {}
    if (!isGoalsViewOpen()) openGoalsVisionDrawer(goal.id);
    else await loadVisionGoals();
    if (typeof loadTodayTasks === 'function') loadTodayTasks();
    showAppToast(t(routineAdded ? (spec.k === 'w' ? 'chg_created_routine_week' : 'chg_created_routine') : 'chg_created'));
}

// 🔄 בכרטיס של היעד: התוכנית, ופעם בשבוע "איך הלך השבוע?"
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
    card.innerHTML = `<h4>🔄 ${chgEsc(t('chg_plan_title'))}</h4>
        <div class="chg-ifthen"><span>${chgEsc(t('chg_if'))}</span><b>${chgEsc(p.moment)}${p.time ? ` · <bdi dir="ltr">${chgEsc(p.time)}</bdi>` : ''}</b><span>${chgEsc(t('chg_then'))}</span><b>${chgEsc(p.instead || goal.title)}</b></div>
        ${chgSummaryHtml(p.kind || 'd', p.time, Number.isInteger(p.weekday) ? p.weekday : new Date().getDay(), goal.target_date || null)}
        ${p.plan_b ? `<p class="chg-planb"><b>${chgEsc(t('chg_planb_label'))}</b> ${chgEsc(p.plan_b)}</p>` : ''}
        ${due ? `<div class="chg-check"><b>${chgEsc(t('chg_check_q'))}</b><div class="chg-chips">${['easy', 'just', 'hard'].map(a => `<button type="button" class="chg-chip" data-check="${a}">${chgEsc(t('chg_check_' + a))}</button>`).join('')}</div></div>` : ''}`;
    card.querySelectorAll('[data-check]').forEach(b => b.onclick = () => { card.querySelectorAll('[data-check]').forEach(x => { x.disabled = true; }); chgWeekly(goal, milestones, b.dataset.check); });
    return card;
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
// באותה זרימה, עם הכל ממולא וניתן לשינוי. 5 ניסיונות חינם (מאז 2026-12-05: "לכל דבר יהיה 5 ניסיונות"), ואז פרימיום
function chgOpenAi() {
    if (!isPremiumUser && cachedChangeAiLifetimeUsed >= CHANGE_AI_FREE_LIFETIME_LIMIT) { showAiFreeLimitReached('feature_name_change_ai', CHANGE_AI_FREE_LIFETIME_LIMIT); return; }
    const layer = document.getElementById('chg-layer');
    if (!layer) return;
    layer.innerHTML = `<div class="chg-sheet"><div class="chg-top"><button type="button" class="chg-icon-btn" data-act="back" aria-label="${chgEsc(t('gv_back'))}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button><span></span><button type="button" class="chg-icon-btn" data-act="close" aria-label="${chgEsc(t('close_btn'))}">✕</button></div>
        <div class="chg-body"><h2 class="chg-q">${chgEsc(t('chg_ai_q'))}</h2><textarea class="chg-input chg-ai-text" id="chg-ai-text" rows="5" maxlength="600" placeholder="${chgEsc(t('chg_ai_ph'))}" aria-label="${chgEsc(t('chg_ai_q'))}"></textarea></div>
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
            else showAppToast(t('routine_ai_limit'), 'error');
            return;
        }
        if (!res.ok || !r.plan) { showAppToast(t('chg_ai_failed'), 'error'); return; }
        if (!isPremiumUser) cachedChangeAiLifetimeUsed++;
        const p = r.plan;
        const topic = CHG_TOPICS.find(x => x.id === p.topic) || null;
        chg = { ...chg, topicId: topic ? topic.id : null, own: !topic, bother: String(p.bother || text).slice(0, 80), moment: String(p.moment || '').slice(0, 60), momentOther: true, momentKey: 'own',
            time: /^\d{2}:\d{2}$/.test(p.time || '') ? p.time : (topic ? topic.time : chg.time), instead: String(p.instead || '').slice(0, 80), insteadId: null, insteadOther: true,
            why: String(p.why || '').slice(0, 120), planB: String(p.plan_b || '').slice(0, 120) };
        chgGo('moment');
    } catch {
        showAppToast(t('chg_ai_failed'), 'error');
    } finally {
        if (btn.isConnected) { btn.disabled = false; btn.textContent = label; }
    }
}
