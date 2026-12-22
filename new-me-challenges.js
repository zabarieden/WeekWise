// ===== New Me: אתגרים · מכתב מהעבר · המתנה בסוף =====
// לפי בקשה מפורשת: "משבצת חדשה בתוך ה-NEW ME" עם 22 אתגרים - 12 גדולים ו-10 מיני ("דברים
// קטנים שהופכים לשגרה"). כל אתגר שנבחר - שואלים מתי להתחיל; יום חופשי אחד על כל שבוע "כדי
// לא להישבר באתגר"; האתגר הפעיל מופיע בראש התפריט של היום ובהצצה להיום. במקביל רצים לכל היותר
// גדול אחד + מיני אחד (לפי בחירה מפורשת). מי שמסיים/ת את כל 22 - נפתחת מתנה: המכתב מהעבר
// (נכתב בתחילת הדרך ונחתם), תעודת הוקרה ומצב מתקדם.
//
// הכללים: באתגרי התזונה ימים חופשיים = floor(ימים / 7); באתגרי השבוע (התפתחות אישית) אין ימים חופשיים
// (2026-12-18, בקשה מפורשת: "לא צריך לזה יום חופשי"). יום שלא סומן עד שלשום נחשב יום חופשי (אפשר לסמן את
// היום וגם את אתמול). האתגר הושלם כשמספר הימים שבוצעו ≥ ימים − חופשיים; הסתיים (בלי אשמה -
// "זה קורה") כשנוצלו יותר ימים חופשיים מהמותר. השלמה נספרת פעם אחת לכל אתגר (22 שונים).
// אתגר שכבר התחיל שומר את הימים והימים החופשיים שנשמרו בשורה שלו.

// הסדר (2026-12-18, לפי בקשה מפורשת): הראשון "3 ימים בלי סוכר", השני "שבועיים לפי התפריט", ואז מהקל לקשה.
// המפתחות נשארים (no_sugar_5, menu_21) כדי שאתגרים שכבר הושלמו ייספרו - רק מספר הימים השתנה
const NEW_ME_CHALLENGES = [
    { key: 'no_sugar_5', kind: 'big', days: 3, icon: '🍬' },
    // צעדים (2026-12-18, בקשה מפורשת): "לאתגר ה-2 6 אלף צעדים בכל יום למשך שבוע", ו-10 אלף אחרי כמה אתגרים.
    // מסמנים ✓ ביד - נתוני הצעדים מהטלפון/שעון עוד לא מגיעים לאפליקציה
    { key: 'steps_6k_7', kind: 'big', days: 7, icon: '👟' },
    { key: 'menu_21', kind: 'big', days: 14, icon: '🍽️', auto: 'menu' },
    { key: 'sport_14', kind: 'big', days: 14, icon: '🏃', auto: 'sport' },
    { key: 'home_food_14', kind: 'big', days: 14, icon: '🏠' },
    { key: 'no_fried_14', kind: 'big', days: 14, icon: '🍟' },
    { key: 'steps_10k_7', kind: 'big', days: 7, icon: '⛰️' },
    { key: 'no_snacking_14', kind: 'big', days: 14, icon: '🙅' },
    { key: 'deficit_14', kind: 'big', days: 14, icon: '📉', budget: true },
    { key: 'no_sugar_21', kind: 'big', days: 21, icon: '🍭' },
    // "לרדת 5 קילו בחודש" = גירעון + ספורט + בלי סוכר (וכל אחד מהם גם כאתגר נפרד, למעלה)
    { key: 'lose5_month', kind: 'big', days: 30, icon: '🎯', budget: true, weight: true },
    // בלי פחמימות - אחרון ברשימה (לפי בקשה מפורשת): קשה לסדר שוב את התפריט מיד אחרי שרק התחלנו
    { key: 'no_carbs_7', kind: 'big', days: 7, icon: '🥖' },
    // המיני - לפי שעות היום, מהבוקר ועד הערב
    { key: 'water_first', kind: 'mini', days: 7, icon: '💧' },
    { key: 'morning_stretch', kind: 'mini', days: 7, icon: '🧘' },
    { key: 'cinnamon_coffee', kind: 'mini', days: 7, icon: '☕' },
    { key: 'veg_each_meal', kind: 'mini', days: 7, icon: '🥗' },
    { key: 'screen_free_meal', kind: 'mini', days: 7, icon: '📵' },
    { key: 'slow_meal', kind: 'mini', days: 7, icon: '🐢' },
    { key: 'walk_after_meal', kind: 'mini', days: 7, icon: '🚶' },
    { key: 'fruit_dessert', kind: 'mini', days: 7, icon: '🍓' },
    { key: 'no_soda', kind: 'mini', days: 7, icon: '🥤' },
    { key: 'kitchen_closed', kind: 'mini', days: 7, icon: '🌙' }
];
// 🏔️ after "a week of 10,000 steps" - 12,000 (her ask 2026-12-22: "להוסיף אתגר אחרי ה10 אלף צעדים אחר זמן מה 12 אלף", and
// "שבועיים אחרי"): an extra that opens 14 days after the 10,000 challenge was completed and stands right after it. It is not
// one of the 22 of the gift (the count, the shelf and the gift stay as they are); once started it stays in the list
const NEW_ME_CH_EXTRA = [
    { key: 'steps_12k_7', kind: 'big', days: 7, icon: '🏔️', after: 'steps_10k_7', wait: 14 },
];
function nmChExtraOpen(def) {
    if (nmChallenges.some(c => c.challenge_key === def.key)) return true;
    const prev = nmChLastDone(def.after);
    if (!prev || !prev.completed_at) return false;
    const d = new Date(prev.completed_at);
    return !Number.isNaN(d.getTime()) && nmDaysBetween(getLocalDateString(d), getLocalDateString()) >= def.wait;
}
// the tiles of a kind: the 22, and an extra that is open - right after the one it comes after
function nmChKindDefs(kind) {
    const out = [];
    NEW_ME_CHALLENGES.filter(c => c.kind === kind).forEach(c => {
        out.push(c);
        NEW_ME_CH_EXTRA.filter(x => x.after === c.key && nmChExtraOpen(x)).forEach(x => out.push(x));
    });
    return out;
}
// 🌱 התפתחות אישית - אתגר השבוע: אתגרים קטנים של שבוע, מחולקים לתחומים (עם עצמי, רוגע, בית ושגרה, ללמוד ולגדול,
// עם אחרים, אומץ - בסדר הזה מ-2026-12-18). כל אחד 7 ימים בלי יום חופשי; אחד בכל פעם (kind 'week'); כל אתגר שבוע
// שהסתיים = מפתח. נוסחו כאן במקור, מתוך רעיונות מוכרים של צמיחה אישית (לא מועתקים מאף מקום)
const NEW_ME_GROWTH_AREAS = [
    { id: 'self', icon: '💗' }, { id: 'calm', icon: '🌿' }, { id: 'home', icon: '🏡' },
    { id: 'mind', icon: '📚' }, { id: 'others', icon: '🤝' }, { id: 'brave', icon: '🦋' },
];
const NEW_ME_GROWTH = [
    // g_self_honest, g_brave_me - נוספו 2026-12-18 לפי בקשה מפורשת
    ['self', 'g_self_good', '✍️'], ['self', 'g_self_mirror', '🪞'], ['self', 'g_self_nocompare', '🙈'], ['self', 'g_self_no', '✋'],
    ['self', 'g_self_me_time', '🛋️'], ['self', 'g_self_feel', '💭'], ['self', 'g_self_honest', '🧭'], ['self', 'g_self_proud', '🏅'], ['self', 'g_self_forgive', '🕊️'],
    ['calm', 'g_calm_breath', '🌬️'], ['calm', 'g_calm_walk', '🌳'], ['calm', 'g_calm_three_good', '🌼'], ['calm', 'g_calm_sky', '☁️'],
    ['calm', 'g_calm_screen_night', '🕯️'], ['calm', 'g_calm_cup', '🍵'], ['calm', 'g_calm_song', '🎵'],
    ['home', 'g_home_bed', '🛏️'], ['home', 'g_home_sleep', '😴'], ['home', 'g_home_let_go', '📦'], ['home', 'g_calm_tidy', '🧺'], ['home', 'g_home_calm_morning', '🌄'],
    ['home', 'g_home_plant', '🪴'], ['home', 'g_home_sink', '🫧'], ['home', 'g_home_money', '💰'], ['home', 'g_home_sun', '☀️'],
    ['mind', 'read_2_pages', '📖', 'read'], ['mind', 'g_mind_word', '🔤'], ['mind', 'g_mind_learn', '🎧'], ['mind', 'g_mind_question', '❔'],
    ['mind', 'g_mind_journal', '📓'], ['mind', 'g_mind_hobby', '🎨'], ['mind', 'g_mind_slow_morning', '🌅'], ['mind', 'g_mind_plan', '📝'],
    ['others', 'g_oth_message', '💌'], ['others', 'g_oth_listen', '👂'], ['others', 'g_oth_thanks', '🙏'], ['others', 'g_oth_compliment', '💐'],
    ['others', 'g_oth_call', '📞'], ['others', 'g_oth_kind_act', '🤲'], ['others', 'g_oth_quality', '🫶'], ['others', 'g_oth_ask_help', '🙋'],
    ['brave', 'g_brave_new', '🌱'], ['brave', 'g_brave_start', '⏱️'], ['brave', 'g_brave_speak', '🗣️'], ['brave', 'g_brave_hello', '👋'],
    ['brave', 'g_brave_mistake', '🧩'], ['brave', 'g_brave_dream', '🌠'], ['brave', 'g_brave_alone', '🎟️'], ['brave', 'g_brave_ask', '💡'], ['brave', 'g_brave_me', '🌻'],
].map(([area, key, icon, auto]) => ({ key, kind: 'week', days: 7, area, icon, ...(auto ? { auto } : {}) }));
// 2026-12-19 (בקשה מפורשת: "שהאתגרים יהיו בצבע של העולם הקסום עם נצנצים"): כל אתגר מצויר בצבע של הקבוצה שלו -
// גדולים זהב של פנס, מיני טורקיז, ובאתגרי השבוע צבע לכל תחום. 6 אתגרים שחלקו ציור עם אתגר אחר קיבלו ציור משלהם
// (הליכה 🌳, בלי מסכים 🕯️, כיור 🫧, מחמאה 💐, לטעות 🧩, לבד 🎟️). הצבעים עצמם ב-theme.css ([data-chc])
function nmChPal(def) { return def ? (def.pal || def.area || def.kind) : ''; }
function nmChIco(def) { return def ? `<span class="nm-chi" data-chc="${nmChPal(def)}" aria-hidden="true">${def.icon}</span>` : ''; }
const NEW_ME_CH_SPORT_MIN = 20;      // "שבועיים של תנועה": אימון של 20 דקות לפחות מסמן את היום לבד
const NEW_ME_CH_START_AHEAD = 14;    // אפשר לתזמן התחלה עד שבועיים קדימה
// משימה יומית משותפת (ובמיני-אתגרים השם עצמו הוא המשימה)
const NEW_ME_CH_TASK_KEYS = { no_sugar_21: 'no_sugar_5' };
// ⓘ "מה בדיוק נחשב?" לכל אתגר (לפי בקשה מפורשת: "רשימה מפורטת בעזרה בכל אתגר... אפילו בהצצה היומית סמל קטן
// שאפשר לפתוח"). שורה שמתחילה ב-• היא פריט ברשימה; 21 יום בלי סוכר - אותה רשימה כמו 3 ימים
const NEW_ME_CH_HELP_KEYS = { no_sugar_21: 'no_sugar_5' };
function nmChHelpHtml(key) {
    // ✏️ an own-words challenge: its tips (what helps)
    const cd = nmChCustomData(key);
    if (cd) return `<div class="nm-ch-help"><ul class="nm-ch-help-list">${(cd.tips || []).map(l => `<li>${nmEsc(l)}</li>`).join('')}</ul></div>`;
    const lines = t(`nm_ch_${NEW_ME_CH_HELP_KEYS[key] || key}_help`).split('\n').map(s => s.trim()).filter(Boolean);
    let html = '';
    let list = [];
    const flush = () => { if (list.length) { html += `<ul class="nm-ch-help-list">${list.map(l => `<li>${nmEsc(l)}</li>`).join('')}</ul>`; list = []; } };
    lines.forEach(l => { if (l.startsWith('•')) list.push(l.replace(/^•\s*/, '')); else { flush(); html += `<p>${nmEsc(l)}</p>`; } });
    flush();
    return `<div class="nm-ch-help">${html}</div>`;
}
function nmOpenChallengeHelp(key) {
    const def = nmChDef(key);
    if (!def) return;
    nmOpenSheet(`
        <div class="nm-ch-sheet-head">
            <span class="nm-ch-icon big" data-chc="${nmChPal(def)}" aria-hidden="true">${def.icon}</span>
            <div><span class="nm-ch-kind">ⓘ ${nmEsc(t('nm_ch_help_btn'))}</span><h4>${nmEsc(nmChTitle(key))}</h4></div>
        </div>
        ${nmChHelpHtml(key)}
        <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('close_btn'))}</button>`, 'nm-ch-help-sheet');
}

let nmChallenges = [];          // new_me_challenges - כל ההיסטוריה
let nmChallengeDays = [];       // new_me_challenge_days של האתגרים הפעילים
let nmChallengesLoaded = false;

function nmChDef(key) { return NEW_ME_CHALLENGES.find(c => c.key === key) || NEW_ME_CH_EXTRA.find(c => c.key === key) || NEW_ME_GROWTH.find(c => c.key === key) || nmChCustomDef(key); }
// ✏️ "a challenge in my words" (AI idea 22, 2026-12-20): a week challenge that the AI built from what the person wrote and
// they fixed and confirmed. key 'ai_…'; its words live in the row itself (column custom: title, task, desc, tips, area,
// icon), so it works on every device and can be started again. Before the start - only here (nmChCustomPending)
let nmChCustomPending = {};
const NM_CH_CUSTOM_AREAS = ['self', 'calm', 'home', 'mind', 'others', 'brave'];
function nmChCustomData(key) {
    if (!String(key || '').startsWith('ai_')) return null;
    for (let i = nmChallenges.length - 1; i >= 0; i--) {
        const c = nmChallenges[i];
        if (c.challenge_key === key && c.custom && typeof c.custom === 'object' && c.custom.title) return c.custom;
    }
    return nmChCustomPending[key] || null;
}
function nmChCustomDef(key) {
    const d = nmChCustomData(key);
    if (!d) return null;
    const area = NM_CH_CUSTOM_AREAS.includes(d.area) ? d.area : null;
    // food → the turquoise of the small food challenges
    return { key, kind: 'week', days: 7, ...(area ? { area } : {}), pal: area || 'mini', icon: d.icon || '🌱', custom: d };
}
function nmChTitle(key) { const d = nmChCustomData(key); return d ? d.title : t('nm_ch_' + key + '_title'); }
function nmChDesc(key) { const d = nmChCustomData(key); return d ? (d.desc || '') : t('nm_ch_' + key + '_desc'); }
function nmChTask(key) {
    const cd = nmChCustomData(key);
    if (cd) return cd.task || cd.title;
    const k = 'nm_ch_' + (NEW_ME_CH_TASK_KEYS[key] || key) + '_task';
    const v = t(k);
    return v && v !== k ? v : nmChTitle(key);
}
// ימים חופשיים 🍕 - רק באתגרי התזונה (גדולים ומיני); באתגרי השבוע אין
function nmChFreeDays(def) { return def.kind === 'week' ? 0 : Math.floor(def.days / 7); }
function nmChEnd(c) { return nmAddDays(c.start_date, c.days - 1); }
function nmChKindLabel(kind) { return t(kind === 'big' ? 'nm_ch_big_one' : kind === 'week' ? 'nm_week_ch_label' : 'nm_ch_mini_one'); }
const NM_CH_KIND_ORDER = { week: 0, big: 1, mini: 2 };
function nmChActive() { return nmChallenges.filter(c => c.status === 'active' && nmChDef(c.challenge_key)).sort((a, b) => (NM_CH_KIND_ORDER[a.kind] ?? 3) - (NM_CH_KIND_ORDER[b.kind] ?? 3)); }
function nmChActiveOfKind(kind) { return nmChActive().find(c => c.kind === kind) || null; }
function nmChActiveOfKey(key) { return nmChActive().find(c => c.challenge_key === key) || null; }
function nmChDoneKeys() { return new Set(nmChallenges.filter(c => c.status === 'done' && nmChDef(c.challenge_key)).map(c => c.challenge_key)); }
// כל אתגר שהסתיים (גם אתגרי השבוע) = מפתח; "X/22" והמתנה בסוף - רק 22 האתגרים
function nmChDoneCount() { return nmChDoneKeys().size; }
function nmChDoneMainCount() { const d = nmChDoneKeys(); return NEW_ME_CHALLENGES.filter(c => d.has(c.key)).length; }
function nmChAllDone() { return nmChDoneMainCount() >= NEW_ME_CHALLENGES.length; }
function nmChAutoNoteKey(auto) { return auto === 'menu' ? 'nm_ch_auto_menu_note' : auto === 'read' ? 'nm_ch_auto_read_note' : 'nm_ch_auto_sport_note'; }
function nmChLastDone(key) {
    return nmChallenges.filter(c => c.challenge_key === key && c.status === 'done').sort((a, b) => String(b.completed_at || '').localeCompare(String(a.completed_at || '')))[0] || null;
}
function nmChFreeLine(free) {
    if (!free) return t('nm_ch_free_none');
    return free === 1 ? t('nm_ch_free_one') : t('nm_ch_free_many').replace('{n}', nmFmt(free));
}

// מצב אתגר ליום הנוכחי: כמה בוצעו, כמה ימים חופשיים נשארו, האם הושלם / כבר לא אפשרי
function nmChState(c) {
    const today = getLocalDateString();
    const yesterday = nmAddDays(today, -1);
    const end = nmChEnd(c);
    const marks = {};
    nmChallengeDays.filter(d => d.challenge_id === c.id).forEach(d => { marks[d.day] = d.state; });
    const vals = Object.values(marks);
    // 🌿 היום החופשי של השבוע (nmIsFreeDay) שלא סומן - לא הוחמץ, ונספר כאילו נעשה: אין הפסד באתגר (2026-12-19)
    const isFree = d => typeof nmIsFreeDay === 'function' && nmIsFreeDay(d);
    let excused = 0;
    for (let d = c.start_date; d <= end && d <= today; d = nmAddDays(d, 1)) if (!marks[d] && isFree(d)) excused++;
    const done = vals.filter(s => s === 'done').length + excused;
    const freeMarked = vals.filter(s => s === 'free').length;
    // ימים שכבר אי אפשר לסמן (עד שלשום) ולא סומנו - נחשבים ימים חופשיים
    const lastFinal = nmAddDays(today, -2);
    let missed = 0;
    for (let d = c.start_date; d <= end && d <= lastFinal; d = nmAddDays(d, 1)) if (!marks[d] && !isFree(d)) missed++;
    const needed = (Number(c.days) || 0) - (Number(c.free_days) || 0);
    const freeLeft = c.free_days - freeMarked - missed;
    const scheduled = today < c.start_date;
    const inWindow = d => d >= c.start_date && d <= end;
    return {
        today, yesterday, end, marks, done, freeMarked, missed, needed, freeLeft, scheduled,
        dayN: scheduled ? 0 : Math.min(c.days, nmDaysBetween(c.start_date, today) + 1),
        complete: done >= needed,
        broken: done < needed && freeLeft < 0,
        canToday: !scheduled && inWindow(today),
        canYesterday: inWindow(yesterday),
    };
}

// ---------- נתונים ----------
async function nmLoadChallenges() {
    if (!supabaseClient || !currentUserId) return;
    const { data, error } = await supabaseClient.from('new_me_challenges').select('*').eq('user_id', currentUserId).order('created_at', { ascending: true });
    if (error) return;
    nmChallenges = data || [];
    const ids = nmChallenges.filter(c => c.status === 'active').map(c => c.id);
    let days = [];
    if (ids.length) {
        const res = await supabaseClient.from('new_me_challenge_days').select('*').in('challenge_id', ids);
        days = res.data || [];
    }
    nmChallengeDays = days;
    nmChallengesLoaded = true;
    await nmSettleChallenges();
    if (typeof nmgRenderHud === 'function') nmgRenderHud();
}

// אתגר שכבר לא אפשרי להשלים (נוצלו יותר ימים חופשיים מהמותר) - מסומן "הסתיים"
async function nmSettleChallenges() {
    for (const c of nmChActive()) {
        const st = nmChState(c);
        if (st.complete) await nmSetChallengeStatus(c, 'done');
        else if (st.broken) await nmSetChallengeStatus(c, 'ended');
    }
}

async function nmSetChallengeStatus(c, status) {
    const fields = { status, completed_at: status === 'done' ? new Date().toISOString() : null };
    const { error } = await supabaseClient.from('new_me_challenges').update(fields).eq('id', c.id);
    if (error) return false;
    Object.assign(c, fields);
    return true;
}

// אחרי כל שינוי: המסך של New Me (אם פתוח), גיליון אתגר פתוח, וההצצה להיום
let nmChSheetRefresh = null;
function nmAfterChallengeChange() {
    const sec = document.getElementById('new-me-section');
    if (sec && sec.classList.contains('active-tab') && nmProfile && !nmQuiz && (nmView === 'home' || nmView === 'day' || nmView === 'challenges')) nmRenderView(nmRoot());
    if (nmChSheetRefresh) nmChSheetRefresh();
    if (typeof loadTodayTasks === 'function') loadTodayTasks();
}

// ✓ / 🍕 ליום (היום או אתמול). לחיצה נוספת על אותו מצב מבטלת אותו
async function nmMarkChallengeDay(id, day, state) {
    const c = nmChallenges.find(x => x.id === id);
    if (!c || c.status !== 'active') return;
    const st = nmChState(c);
    if (!((day === st.today && st.canToday) || (day === st.yesterday && st.canYesterday))) return;
    const prev = st.marks[day] || null;
    if (state === prev) state = null;
    if (state === 'free' && st.freeLeft <= 0) { showAppToast(t('nm_ch_no_free_left'), 'error'); return; }
    if (state) {
        const { data, error } = await supabaseClient.from('new_me_challenge_days').upsert({ challenge_id: id, user_id: currentUserId, day, state }, { onConflict: 'challenge_id,day' }).select().maybeSingle();
        if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
        nmChallengeDays = nmChallengeDays.filter(d => !(d.challenge_id === id && d.day === day)).concat(data || { challenge_id: id, day, state });
    } else {
        const { error } = await supabaseClient.from('new_me_challenge_days').delete().eq('challenge_id', id).eq('day', day);
        if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
        nmChallengeDays = nmChallengeDays.filter(d => !(d.challenge_id === id && d.day === day));
    }
    const done = nmChState(c).complete && await nmSetChallengeStatus(c, 'done');
    nmAfterChallengeChange();
    if (done) nmCelebrateChallenge(c);
}

function nmAskChallengeYesterday(id) {
    const c = nmChallenges.find(x => x.id === id);
    if (!c) return;
    const st = nmChState(c);
    const ov = nmOpenSheet(`
        <h4>${nmChIco(nmChDef(c.challenge_key))} ${nmEsc(nmChTitle(c.challenge_key))}</h4>
        <p class="nm-fine">${nmEsc(t('nm_ch_yesterday_q'))} · ${nmEsc(nmLongDate(st.yesterday))}</p>
        <button type="button" class="nm-btn-primary" data-y="done">${nmEsc(t('nm_ch_yesterday_done'))}</button>
        ${c.free_days ? `<button type="button" class="nm-btn-ghost" data-y="free" ${st.freeLeft > 0 ? '' : 'disabled'}>${nmEsc(t('nm_ch_yesterday_free'))}</button>` : ''}
        ${typeof naiOpenChYesterday === 'function' ? `<button type="button" class="nm-btn-ghost nai-y-btn" data-y-missed>🌙 ${nmEsc(t('naic_y_btn'))}</button>` : ''}
        <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_back'))}</button>`, 'nm-ch-yesterday-sheet');
    const mb = ov.querySelector('[data-y-missed]');
    if (mb) mb.addEventListener('click', () => { ov.remove(); naiOpenChYesterday(id); });
    ov.querySelectorAll('[data-y]').forEach(b => b.addEventListener('click', async () => { ov.remove(); await nmMarkChallengeDay(id, st.yesterday, b.dataset.y); }));
}

async function nmStartChallenge(key, startDate) {
    const def = nmChDef(key);
    if (!def || !supabaseClient || !currentUserId) return false;
    const today = getLocalDateString();
    if (!(startDate >= today && startDate <= nmAddDays(today, NEW_ME_CH_START_AHEAD))) { showAppToast(t('nm_ch_date_invalid'), 'error'); return false; }
    // גדול אחד + מיני אחד במקביל: אתגר חדש מאותו סוג מחליף את הקודם (האזהרה מוצגת לפני הלחיצה)
    const current = nmChActiveOfKind(def.kind);
    if (current && !(await nmSetChallengeStatus(current, 'cancelled'))) { showAppToast(t('nm_save_error'), 'error'); return false; }
    const row = { user_id: currentUserId, challenge_key: key, kind: def.kind, start_date: startDate, days: def.days, free_days: nmChFreeDays(def), status: 'active' };
    if (def.custom) { const d = def.custom; row.custom = { title: d.title, task: d.task, desc: d.desc || '', tips: (d.tips || []).slice(0, 3), area: d.area || 'self', icon: d.icon || '🌱' }; }
    const { data, error } = await supabaseClient.from('new_me_challenges').insert(row).select().single();
    if (error || !data) { showAppToast(t('nm_save_error'), 'error'); return false; }
    nmChallenges.push(data);
    delete nmChCustomPending[key];
    showAppToast(startDate === today ? t('nm_ch_started_toast') : t('nm_ch_scheduled_toast').replace('{date}', nmLongDate(startDate)));
    nmAfterChallengeChange();
    // אימון שכבר נרשם היום / ארוחות שכבר סומנו - נספרים מיד
    if (startDate === today && def.auto) nmChallengeAutoCheck(def.auto);
    return true;
}

async function nmCancelChallenge(id) {
    const c = nmChallenges.find(x => x.id === id);
    if (!c) return;
    if (!(await nmSetChallengeStatus(c, 'cancelled'))) { showAppToast(t('nm_save_error'), 'error'); return; }
    showAppToast(t('nm_ch_cancelled_toast'));
    nmAfterChallengeChange();
}

// ✓ לבד: אימון של 20 דקות לפחות היום ("שבועיים של תנועה"), או 3 ארוחות מהתפריט ("21 ימים
// לפי התפריט"). רק מסמנים - לא מורידים סימון (ביטול ✓ בארוחה לא מוחק את היום באתגר)
async function nmChallengeAutoCheck(trigger) {
    if (!nmChallengesLoaded || !supabaseClient || !currentUserId) return;
    const today = getLocalDateString();
    for (const c of nmChActive()) {
        const def = nmChDef(c.challenge_key);
        if (!def.auto || (trigger && def.auto !== trigger)) continue;
        const st = nmChState(c);
        if (!st.canToday || st.marks[today]) continue;
        let ok = false;
        if (def.auto === 'menu') ok = !!nmProfile && nmActiveOrder().filter(s => nmTodayCheckins[s]).length >= nmGoodDayChecks();
        else if (def.auto === 'read') {
            const { data } = await supabaseClient.from('book_reading_log').select('pages').eq('user_id', currentUserId).eq('log_date', today);
            ok = (data || []).reduce((a, r) => a + (Number(r.pages) || 0), 0) >= 2;
        }
        else if (def.auto === 'sport') {
            const { data } = await supabaseClient.from('sport_sessions').select('duration_minutes').eq('user_id', currentUserId).eq('session_date', today);
            ok = (data || []).reduce((a, r) => a + (Number(r.duration_minutes) || 0), 0) >= NEW_ME_CH_SPORT_MIN;
        }
        if (!ok) continue;
        await nmMarkChallengeDay(c.id, today, 'done');
        if (c.status === 'active') showAppToast(t('nm_ch_auto_toast').replace('{title}', nmChTitle(c.challenge_key)));
    }
}

// opts.n / opts.simulated: כפתור המפתח של מנהלת המוצר מציג בדיוק את אותה חגיגה ("כאילו הסתיים אתגר").
// אחרי הסגירה - חגיגת המפתח של החדר הסודי (ר' roomCheckNewKeys ב-secret-room.js)
function nmCelebrateChallenge(c, opts = {}) {
    const def = nmChDef(c.challenge_key);
    const week = c.kind === 'week';
    const n = opts.n != null ? opts.n : nmChDoneMainCount(), total = NEW_ME_CHALLENGES.length;
    const all = !week && !opts.simulated && n >= total;
    const afterClose = () => { if (typeof roomCheckNewKeys === 'function') setTimeout(roomCheckNewKeys, 260); };
    const ov = nmOpenSheet(`
        <div class="nm-celebrate-eyebrow">🏆 ${nmEsc(nmChKindLabel(c.kind))}</div>
        <div class="nm-medal big" data-chc="${nmChPal(def)}" aria-hidden="true"><span>${def.icon}</span></div>
        <h3 class="nm-celebrate-title">${nmEsc(t('nm_ch_complete_title'))}</h3>
        <p class="nm-celebrate-desc"><b>${nmEsc(nmChTitle(c.challenge_key))}</b></p>
        <p class="nm-celebrate-desc">${week ? `🔑 ${nmEsc(t('nm_week_done_desc'))}` : all ? nmEsc(t('nm_ch_all_done_desc')) : nmTpl('nm_ch_complete_desc', { n: nmFmt(n), total: nmFmt(total) })}</p>
        ${c.id && !opts.simulated ? `<button type="button" class="nm-row-btn" data-reflect>📝 ${nmEsc(t('nm_chj_reflect_btn'))}</button>` : ''}
        ${week ? `<button type="button" class="nm-row-btn" data-keep>📌 ${nmEsc(t('nm_week_keep_btn'))}</button>` : ''}
        <div class="nm-celebrate-actions">
            <button type="button" class="nm-btn-ghost" data-share>${nmEsc(t('nm_share'))}</button>
            <button type="button" class="nm-btn-primary" data-ok>${withDrawnHeart(nmEsc(all ? t('nm_gift_open') : t('nm_celebrate_ok')))}</button>
        </div>`, 'nm-celebrate', afterClose);
    const sheet = ov.querySelector('.nm-sheet');
    ov.querySelector('[data-share]').addEventListener('click', () => {
        ov.remove();
        openSharePicker(`${shareBold(t('nm_ch_share_text'))}\n\n${def.icon} ${nmChTitle(c.challenge_key)}${week ? '' : `\n🏆 ${t('nm_ch_complete_desc').replace('{n}', n).replace('{total}', total)}`}`);
    });
    ov.querySelector('[data-ok]').addEventListener('click', () => { ov.remove(); if (all) nmGo('gift'); else afterClose(); });
    const keep = ov.querySelector('[data-keep]');
    if (keep) keep.addEventListener('click', () => { ov.remove(); nmKeepAsDaily(c.challenge_key, afterClose); });
    // 📝 איך עבר - דף ביומן האתגרים; אחריו ממשיכים כרגיל (המפתח, או המתנה כשכל ה-20 הסתיימו)
    const reflect = ov.querySelector('[data-reflect]');
    if (reflect) reflect.addEventListener('click', () => { ov.remove(); nmOpenChallengeReflect(c.id, all ? () => nmGo('gift') : afterClose); });
    if (typeof spawnGentleConfettiBurst === 'function') {
        setTimeout(() => spawnGentleConfettiBurst(sheet, all ? 60 : 40), 150);
        setTimeout(() => spawnGentleConfettiBurst(sheet, all ? 40 : 24), 550);
    }
}

// ---------- יומן האתגרים: איך עבר כל אתגר שהסתיים ----------
// לפי בקשה מפורשת (2026-10-18): "בסוף כל אתגר… שירשם בהישגים פלוס שיפתח יומן צדדי חוץ מהיומן הרגיל שיהיה אפשר
// לשתף איך עבר האתגר ושישמר בהיסטוריה". הבחירות שלה: הדף נפתח מחגיגת הסיום (עם "אחר כך"), היומן - יהלום בתיק
// הקסום, ובדף דירוג + 3 שאלות קצרות (אף אחת לא חובה). נשמר בשורת האתגר עצמה (reflect_* ב-new_me_challenges)
const NM_CHJ_MOODS = ['😣', '😕', '😐', '🙂', '😄'];
function nmChDone() { return nmChallenges.filter(c => c.status === 'done' && nmChDef(c.challenge_key)).sort((a, b) => String(b.completed_at || '').localeCompare(String(a.completed_at || ''))); }
function nmChDoneDate(c) { return String(c.completed_at || '').slice(0, 10) || getLocalDateString(); }
function nmChReflected(c) { return !!(c && (c.reflect_mood || c.reflect_helped || c.reflect_hard || c.reflect_take)); }
const NM_CHJ_FIELDS = [['helped', 'nm_chj_helped', '💡'], ['hard', 'nm_chj_hard', '🪨'], ['take', 'nm_chj_take', '🌱']];

function nmOpenChallengeReflect(id, onClose) {
    const c = nmChallenges.find(x => x.id === id);
    if (!c || !nmChDef(c.challenge_key)) { if (onClose) onClose(); return; }
    const def = nmChDef(c.challenge_key);
    let mood = Number(c.reflect_mood) || 0;
    const ov = nmOpenSheet(`
        <div class="nm-chj-head">
            <span class="nm-medal" data-chc="${nmChPal(def)}" aria-hidden="true"><span>${def.icon}</span></span>
            <span class="nm-chj-head-text"><b>${nmEsc(nmChTitle(c.challenge_key))}</b><small>${nmEsc(t('nm_ch_done_on').replace('{date}', nmLongDate(nmChDoneDate(c))))}</small></span>
        </div>
        <h4>${nmEsc(t('nm_chj_q'))}</h4>
        <div class="nm-chj-moods" role="radiogroup" aria-label="${nmEsc(t('nm_chj_q'))}">${NM_CHJ_MOODS.map((m, i) => `<button type="button" class="nm-chj-mood${mood === i + 1 ? ' on' : ''}" data-mood="${i + 1}" role="radio" aria-checked="${mood === i + 1}" aria-label="${nmEsc(t('nm_chj_mood_' + (i + 1)))}">${m}</button>`).join('')}</div>
        ${NM_CHJ_FIELDS.map(([k, label, icon]) => `<label class="nm-field nm-chj-field"><span>${icon} ${nmEsc(t(label))}</span><textarea data-k="${k}" rows="2" maxlength="600">${nmEsc(c['reflect_' + k] || '')}</textarea></label>`).join('')}
        <button type="button" class="nm-btn-primary" data-save>${nmEsc(t('nm_chj_save'))}</button>
        <div class="nm-celebrate-actions">
            <button type="button" class="nm-btn-ghost" data-share>${nmEsc(t('nm_share'))}</button>
            <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_chj_later'))}</button>
        </div>`, 'nm-chj-sheet', onClose);
    const sheet = ov.querySelector('.nm-sheet');
    const vals = () => { const o = {}; sheet.querySelectorAll('[data-k]').forEach(el => { o[el.dataset.k] = el.value.trim(); }); return o; };
    sheet.querySelectorAll('[data-mood]').forEach(b => b.addEventListener('click', () => {
        mood = mood === Number(b.dataset.mood) ? 0 : Number(b.dataset.mood);
        sheet.querySelectorAll('[data-mood]').forEach(x => { const on = Number(x.dataset.mood) === mood; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
    }));
    sheet.querySelector('[data-save]').addEventListener('click', async e => {
        const btn = e.currentTarget;
        btn.disabled = true;
        const v = vals();
        const fields = { reflect_mood: mood || null, reflect_helped: v.helped || null, reflect_hard: v.hard || null, reflect_take: v.take || null, reflected_at: new Date().toISOString() };
        const { error } = await supabaseClient.from('new_me_challenges').update(fields).eq('id', c.id).eq('user_id', currentUserId);
        if (error) { btn.disabled = false; showAppToast(t('nm_save_error'), 'error'); return; }
        Object.assign(c, fields);
        showAppToast(t('nm_chj_saved'));
        ov.remove();
        if (onClose) onClose();
    });
    sheet.querySelector('[data-share]').addEventListener('click', () => {
        const v = vals();
        const lines = [`${def.icon} ${nmChTitle(c.challenge_key)}${mood ? ' ' + NM_CHJ_MOODS[mood - 1] : ''}`];
        NM_CHJ_FIELDS.forEach(([k, label, icon]) => { if (v[k]) lines.push(`${icon} ${t(label)}\n${v[k]}`); });
        openSharePicker(`${shareBold(t('nm_chj_share_text'))}\n\n${lines.join('\n\n')}`);
    });
}
// מתוך היומן או מההישגים - הדף של האתגר; אחרי שמירה/סגירה המסך מתרענן
document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-chj]');
    if (!b) return;
    nmOpenChallengeReflect(b.dataset.chj, () => { if (typeof nmView !== 'undefined' && (nmView === 'chjournal' || nmView === 'badges')) nmRenderView(nmRoot()); });
});
// 📓 יומן האתגרים (יהלום בתיק הקסום): כל האתגרים שהסתיימו, האחרון למעלה
function nmRenderChJournal(body) {
    const list = nmChDone();
    if (!list.length) { body.innerHTML = `<p class="nm-fine nm-chj-empty">${nmEsc(t('nm_chj_empty'))}</p>`; return; }
    body.innerHTML = `<div class="nm-chj-list">${list.map(c => {
        const def = nmChDef(c.challenge_key);
        const first = NM_CHJ_FIELDS.map(([k]) => c['reflect_' + k]).find(Boolean);
        const sub = nmChReflected(c)
            ? `${c.reflect_mood ? `<span class="nm-chj-row-mood">${NM_CHJ_MOODS[c.reflect_mood - 1]}</span>` : ''}${first ? `<span class="nm-chj-row-text">${nmEsc(first)}</span>` : ''}`
            : `<span class="nm-chj-row-write">📝 ${nmEsc(t('nm_chj_write'))}</span>`;
        return `<button type="button" class="nm-option nm-chj-row" data-chj="${c.id}">
            <span class="nm-medal" data-chc="${nmChPal(def)}" aria-hidden="true"><span>${def.icon}</span></span>
            <span class="nm-chj-row-main">
                <b>${nmEsc(nmChTitle(c.challenge_key))}</b>
                <small>${nmEsc(nmChKindLabel(c.kind))} · ${nmEsc(t('nm_ch_days_n').replace('{n}', nmFmt(c.days || 7)))} · ${nmEsc(nmShortDate(nmChDoneDate(c)))}</small>
                <span class="nm-chj-row-sub">${sub}</span>
            </span>
        </button>`;
    }).join('')}</div>`;
}
// 🏆 בהישגים: "אתגרים שהשלמתי" - מדליה לכל אתגר שהסתיים (נגיעה - הדף שלו ביומן האתגרים)
function nmChBadgesSectionHtml() {
    const list = nmChDone();
    if (!list.length) return '';
    return `<h3 class="nm-chj-badges-title">🏆 ${nmEsc(t('nm_badges_challenges'))}</h3>
        <div class="nm-badges-grid">${list.map(c => `
            <button type="button" class="nm-badge earned" data-chj="${c.id}">
                <span class="nm-medal" data-chc="${nmChPal(nmChDef(c.challenge_key))}" aria-hidden="true"><span>${nmChDef(c.challenge_key).icon}</span></span>
                <span class="nm-badge-title">${nmEsc(nmChTitle(c.challenge_key))}</span>
                <span class="nm-badge-sub">${nmEsc(nmShortDate(nmChDoneDate(c)))}</span>
            </button>`).join('')}</div>`;
}

// ---------- הצצה להיום / לוח השנה ----------
// כל פריט: { icon, text, tag, done, toggle(checked) } - אותה שורה כמו משימות היעדים (buildPeekGoalTaskRow)
function getPeekChallengeItems() {
    if (!hasNewMe || !nmChallengesLoaded) return [];
    return nmChActive().map(c => {
        const st = nmChState(c);
        if (!st.canToday) return null;
        const mark = st.marks[st.today];
        // ✦ אתגר השבוע (לפי בחירה מפורשת, 2026-12-19: "אתגר השבוע בתוך 'היום שלי' - א – שורה רגילה"): שורה רגילה גם ב"הכול",
        // ומתחת לשם - "אתגר השבוע · 2 מתוך 7 ימים" עם הניצוץ המצויר. week - כדי ש"היום שלי" ישים אותו גם ב"הכול" (ולא רק ב"תזונה")
        const week = c.kind === 'week';
        return {
            week,
            icon: nmChDef(c.challenge_key).icon,
            text: nmChTask(c.challenge_key) + (mark === 'free' ? ` · 🍕 ${t('nm_ch_free_btn')}` : ''),
            tag: week ? `${t('nm_week_ch_label')} · ${t('nm_ch_progress_line').replace('{done}', nmFmt(st.done)).replace('{needed}', nmFmt(st.needed))}` : nmChTitle(c.challenge_key),
            tagIcon: week ? SPARK_ICON : null,
            done: !!mark,
            toggle: checked => nmMarkChallengeDay(c.id, st.today, checked ? 'done' : null),
            info: c.kind === 'week' ? null : () => nmOpenChallengeHelp(c.challenge_key),
            infoLabel: t('nm_ch_help_btn'),
        };
    }).filter(Boolean);
}
// יום אחר בלוח השנה - לקריאה בלבד: מה סומן (עבר) / מה מתוכנן (עתיד) באתגרים הפעילים
function nmChallengeCalendarItems(dateStr) {
    if (!hasNewMe || !nmChallengesLoaded) return [];
    const today = getLocalDateString();
    return nmChActive().filter(c => dateStr >= c.start_date && dateStr <= nmChEnd(c)).map(c => {
        const mark = (nmChallengeDays.find(d => d.challenge_id === c.id && d.day === dateStr) || {}).state;
        if (dateStr < today && !mark) return null;
        return { icon: nmChDef(c.challenge_key).icon, text: nmChTask(c.challenge_key) + (mark === 'free' ? ` · 🍕 ${t('nm_ch_free_btn')}` : ''), tag: nmChTitle(c.challenge_key), done: !!mark, info: () => nmOpenChallengeHelp(c.challenge_key), infoLabel: t('nm_ch_help_btn') };
    }).filter(Boolean);
}

// ---------- המסך הראשי: האתגרים הפעילים בראש התפריט של היום ----------
// 🏔️ an extra that just opened (12,000 steps): a small card "a new challenge opened" until it is started or closed with ✕
function nmChSeenExtra() { try { return JSON.parse(localStorage.getItem('weekwise_nm_ch_seen_extra') || '[]'); } catch { return []; } }
function nmChExtraNotices() {
    const seen = nmChSeenExtra();
    return NEW_ME_CH_EXTRA.filter(x => !seen.includes(x.key) && !nmChallenges.some(c => c.challenge_key === x.key) && nmChExtraOpen(x));
}
function nmDismissExtraChallenge(key) {
    const seen = nmChSeenExtra().concat(key).slice(-20);
    try { localStorage.setItem('weekwise_nm_ch_seen_extra', JSON.stringify(seen)); } catch {}
    nmAfterChallengeChange();
}
function nmChallengeExtraHtml(def) {
    return `
        <div class="nm-ch-card kind-${def.kind} is-new">
            <div class="nm-ch-head">
                <span class="nm-ch-icon" data-chc="${nmChPal(def)}" aria-hidden="true">${def.icon}</span>
                <div class="nm-ch-head-text"><span class="nm-ch-kind">${nmEsc(t('nm_ch_new_open'))}</span><b class="nm-ch-title">${nmEsc(nmChTitle(def.key))}</b></div>
                <button type="button" class="nm-ch-x" onclick="nmDismissExtraChallenge('${def.key}')" aria-label="${nmEsc(t('close_btn'))}">✕</button>
            </div>
            <p class="nm-fine">${nmEsc(nmChDesc(def.key))}</p>
            <div class="nm-ch-actions"><button type="button" class="nm-chip" onclick="nmOpenChallenge('${def.key}')">${nmEsc(t('nm_ch_details'))}</button></div>
        </div>`;
}
function nmChallengeStripHtml() {
    if (!nmChallengesLoaded) return '';
    const cards = nmChActive().map(c => nmChallengeCardHtml(c, 'home')).concat(nmChEndedNotices().map(nmChallengeEndedHtml), nmChExtraNotices().map(nmChallengeExtraHtml));
    if (!cards.length) return nmChallengeInviteHtml();
    return `
        <div class="nm-ch-strip">
            <div class="nm-ch-strip-head">
                <span>🏆 ${nmEsc(t('nm_ch_active_title'))}</span>
                <button type="button" class="nm-link-btn" onclick="nmGo('challenges')">${nmEsc(t('nm_ch_all'))}</button>
            </div>
            ${cards.join('')}
        </div>`;
}

// mode: 'home' (קומפקטי, בראש התפריט) | 'view' (מסך האתגרים, עם לוח הימים) | 'sheet' (בתוך גיליון האתגר)
function nmChallengeCardHtml(c, mode) {
    const def = nmChDef(c.challenge_key);
    const st = nmChState(c);
    const title = nmChTitle(c.challenge_key);
    const task = nmChTask(c.challenge_key);
    const full = mode !== 'home';
    // בתוך הגיליון השם והאייקון כבר בכותרת שלו - בכרטיס רק היום והמשימה
    const head = sub => mode === 'sheet' ? `
        <div class="nm-ch-head">
            <div class="nm-ch-head-text">
                <span class="nm-ch-kind">${sub}</span>
                <b class="nm-ch-title">${nmEsc(task)}</b>
            </div>` : `
        <div class="nm-ch-head">
            <span class="nm-ch-icon" data-chc="${nmChPal(def)}" aria-hidden="true">${def.icon}</span>
            <button type="button" class="nm-ch-head-text" onclick="nmOpenChallenge('${c.challenge_key}')">
                <span class="nm-ch-kind">${sub}</span>
                <b class="nm-ch-title">${nmEsc(title)}</b>
            </button>`;
    if (st.scheduled) {
        const starts = nmDaysBetween(st.today, c.start_date) === 1 ? nmEsc(t('nm_ch_starts_tomorrow')) : nmEsc(t('nm_ch_starts_on').replace('{date}', nmLongDate(c.start_date)));
        return `
            <div class="nm-ch-card kind-${c.kind} is-scheduled" data-ch="${c.id}">
                ${head(`${nmEsc(nmChKindLabel(c.kind))} · ⏳ ${starts}`)}
                </div>
                <p class="nm-fine">${task !== title ? `${nmEsc(task)} · ` : ''}${nmEsc(t('nm_ch_days_n').replace('{n}', nmFmt(c.days)))}${c.free_days ? ` · 🍕 ${nmFmt(c.free_days)}` : ''}</p>
            </div>`;
    }
    const mark = st.marks[st.today];
    const pct = Math.min(100, Math.round((st.done / Math.max(1, st.needed)) * 100));
    const extra = [];
    if (def.budget && nmProfile && !full) {
        const left = nmGoal() - nmEatenToday().kcal;   // היעד קבוע - שריפה באימונים לא מוסיפה (2026-12-17)
        extra.push(`<div class="nm-ch-extra">${nmTpl(left >= 0 ? 'nm_ch_budget_left' : 'nm_ch_budget_over', { n: nmFmt(Math.abs(Math.round(left))) })}</div>`);
    }
    if (def.weight) {
        const w = nmChWeightChange(c);
        if (w) extra.push(`<div class="nm-ch-extra">⚖️ ${nmTpl('nm_ch_weight_line', { n: (w > 0 ? '+' : '−') + nmFmtNum(Math.abs(w), 1) })}</div>`);
    }
    if (def.auto && full) extra.push(`<div class="nm-ch-extra">🤖 ${nmEsc(t(nmChAutoNoteKey(def.auto)))}</div>`);
    const yesterdayOpen = st.canYesterday && !st.marks[st.yesterday];
    return `
        <div class="nm-ch-card kind-${c.kind}" data-ch="${c.id}">
            ${head(`${nmEsc(nmChKindLabel(c.kind))} · ${nmTpl('nm_ch_day_of', { n: nmFmt(st.dayN), total: nmFmt(c.days) })}`)}
                <button type="button" class="nm-check${mark === 'done' ? ' on' : ''}" onclick="nmMarkChallengeDay('${c.id}', '${st.today}', 'done')" aria-pressed="${mark === 'done'}" aria-label="${nmEsc(t('nm_ch_mark_today'))}" title="${nmEsc(t('nm_ch_mark_today'))}">${NM_CHECK_SVG}</button>
            </div>
            ${task !== title && mode !== 'sheet' ? `<div class="nm-ch-task">${nmEsc(task)}</div>` : ''}
            <div class="nm-ch-progress">
                <span class="nm-progress"><span style="width:${Math.max(3, pct)}%"></span></span>
                <span class="nm-ch-count" title="${nmEsc(t('nm_ch_progress_line').replace('{done}', st.done).replace('{needed}', st.needed))}"><bdi dir="ltr">${nmFmt(st.done)}/${nmFmt(st.needed)}</bdi></span>
            </div>
            ${full ? nmChGridHtml(c, st) : ''}
            ${extra.join('')}
            <div class="nm-ch-actions">
                ${c.free_days ? `<button type="button" class="nm-chip${mark === 'free' ? ' on' : ''}" onclick="nmMarkChallengeDay('${c.id}', '${st.today}', 'free')" ${st.freeLeft > 0 || mark === 'free' ? '' : 'disabled'} title="${nmEsc(t('nm_ch_free_left').replace('{n}', Math.max(0, st.freeLeft)))}">🍕 ${nmEsc(t('nm_ch_free_btn'))} · <bdi dir="ltr">${nmFmt(Math.max(0, st.freeLeft))}</bdi></button>` : ''}
                ${yesterdayOpen ? `<button type="button" class="nm-link-btn" onclick="nmAskChallengeYesterday('${c.id}')">${nmEsc(t('nm_ch_yesterday_q'))}</button>` : ''}
                ${mode !== 'sheet' && typeof frcCardChipHtml === 'function' ? frcCardChipHtml(c) : ''}
                ${full ? '' : `<button type="button" class="nm-link-btn nm-ch-more" onclick="nmOpenChallenge('${c.challenge_key}')">${nmEsc(t('nm_ch_details'))}</button>`}
            </div>
        </div>`;
}

// משקל: השקילה האחרונה עד תחילת האתגר מול השקילה האחרונה היום (מטבלת המשקל המשותפת)
function nmChWeightChange(c) {
    const list = (typeof nmWeights !== 'undefined' ? nmWeights : []).filter(w => Number(w.weight_value) > 0);
    if (!list.length) return 0;
    const before = list.filter(w => w.weight_date <= c.start_date).pop() || (nmProfile && nmProfile.start_weight ? { weight_value: nmProfile.start_weight } : null);
    const latest = list[list.length - 1];
    if (!before || latest.weight_date <= c.start_date) return 0;
    return Math.round((Number(latest.weight_value) - Number(before.weight_value)) * 10) / 10;
}

function nmChGridHtml(c, st) {
    const lastFinal = nmAddDays(st.today, -2);
    const cells = Array.from({ length: c.days }, (_, i) => {
        const d = nmAddDays(c.start_date, i);
        // היום החופשי של השבוע שלא סומן - נראה כמו יום חופשי
        const s = st.marks[d] || (d <= st.today && typeof nmIsFreeDay === 'function' && nmIsFreeDay(d) ? 'free' : undefined);
        const cls = s === 'done' ? 'done' : s === 'free' ? 'free' : d > st.today ? 'future' : d <= lastFinal ? 'missed' : 'open';
        return `<span class="nm-ch-cell ${cls}${d === st.today ? ' today' : ''}" title="${nmEsc(nmShortDate(d))}">${s === 'done' ? '✓' : s === 'free' ? '🍕' : nmFmt(i + 1)}</span>`;
    });
    // בלי ימים חופשיים - המקרא בלי "🍕 יום חופשי"
    const legend = c.free_days ? t('nm_ch_legend') : t('nm_ch_legend').split(' · ').filter(s => !s.includes('🍕')).join(' · ');
    return `<div class="nm-ch-grid" aria-hidden="true">${cells.join('')}</div><p class="nm-fine nm-ch-legend">${nmEsc(legend)}</p>`;
}

// אתגר שהסתיים בלי השלמה - הודעה עדינה פעם אחת (עד שסוגרים), עם התחלה מחדש
function nmChSeenEnded() { try { return JSON.parse(localStorage.getItem('weekwise_nm_ch_seen_ended') || '[]'); } catch { return []; } }
function nmChEndedNotices() {
    const seen = nmChSeenEnded();
    const recent = nmAddDays(getLocalDateString(), -14);
    return nmChallenges.filter(c => c.status === 'ended' && nmChDef(c.challenge_key) && !seen.includes(c.id) && nmChEnd(c) >= recent && !nmChActiveOfKey(c.challenge_key));
}
function nmDismissEndedChallenge(id) {
    const seen = nmChSeenEnded().concat(id).slice(-40);
    try { localStorage.setItem('weekwise_nm_ch_seen_ended', JSON.stringify(seen)); } catch {}
    nmAfterChallengeChange();
}
function nmChallengeEndedHtml(c) {
    const def = nmChDef(c.challenge_key);
    return `
        <div class="nm-ch-card kind-${c.kind} is-ended" data-ch="${c.id}">
            <div class="nm-ch-head">
                <span class="nm-ch-icon" data-chc="${nmChPal(def)}" aria-hidden="true">${def.icon}</span>
                <div class="nm-ch-head-text"><span class="nm-ch-kind">${nmEsc(t('nm_ch_ended_title'))}</span><b class="nm-ch-title">${nmEsc(nmChTitle(c.challenge_key))}</b></div>
                <button type="button" class="nm-ch-x" onclick="nmDismissEndedChallenge('${c.id}')" aria-label="${nmEsc(t('close_btn'))}">✕</button>
            </div>
            <p class="nm-fine">${nmEsc(t('nm_ch_ended_desc'))}</p>
            <div class="nm-ch-actions"><button type="button" class="nm-chip" onclick="nmOpenChallenge('${c.challenge_key}')">${nmEsc(t('nm_ch_restart'))}</button></div>
        </div>`;
}

// אין אתגר פעיל: הזמנה כללית לבחור אתגר - בלי להחליט במקום המשתמש/ת איזה (לפי בקשה מפורשת:
// "שהמשתמש יבחר איזה אתגר ומתי להתחיל"). פותחת את רשימת כל האתגרים; אפשר להסתיר עד השבוע הבא
function nmChallengeInviteHtml() {
    let hidden = null;
    try { hidden = localStorage.getItem('weekwise_nm_ch_suggest_hidden'); } catch {}
    if (hidden === nmWeekStart()) return '';
    return `
        <div class="nm-ch-suggest nm-ch-invite">
            <span class="nm-ch-icon" aria-hidden="true">🏆</span>
            <button type="button" class="nm-ch-suggest-text" onclick="nmGo('challenges')">
                <b>${nmEsc(t('nm_tile_challenges'))}</b>
                <span class="nm-fine">${nmEsc(t('nm_ch_choose_sub').replace('{n}', nmFmt(NEW_ME_CHALLENGES.length)))}</span>
                <span class="nm-ch-invite-btn">${nmEsc(t('nm_ch_choose_btn'))}</span>
            </button>
            <button type="button" class="nm-ch-x" onclick="nmHideChallengeSuggest()" aria-label="${nmEsc(t('nm_ch_not_now'))}" title="${nmEsc(t('nm_ch_not_now'))}">✕</button>
        </div>`;
}
function nmHideChallengeSuggest() {
    try { localStorage.setItem('weekwise_nm_ch_suggest_hidden', nmWeekStart()); } catch {}
    nmRenderView(nmRoot());
}

// ---------- מסך האתגרים ----------
function nmRenderChallenges(body) {
    const n = nmChDoneMainCount(), total = NEW_ME_CHALLENGES.length;
    const done = nmChDoneKeys();
    const active = nmChActive();
    const shelf = kind => NEW_ME_CHALLENGES.filter(c => c.kind === kind).map(c => `<span class="nm-ch-medal${done.has(c.key) ? ' on' : ''}" data-chc="${nmChPal(c)}" title="${nmEsc(nmChTitle(c.key))}">${c.icon}</span>`).join('');
    body.innerHTML = `
        <div class="nm-ch-hero${nmChAllDone() ? ' is-open' : ''}">
            <div class="nm-ch-hero-top">
                <span class="nm-ch-trophy" aria-hidden="true">🏆</span>
                <div class="nm-ch-hero-num"><b class="nm-num"><bdi dir="ltr">${nmFmt(n)}/${nmFmt(total)}</bdi></b><span>${nmEsc(t('nm_ch_completed_label'))}</span></div>
            </div>
            <div class="nm-ch-shelf" aria-hidden="true"><div>${shelf('big')}</div><div>${shelf('mini')}</div></div>
            <span class="nm-progress"><span style="width:${Math.max(3, Math.round((n / total) * 100))}%"></span></span>
            ${nmChAllDone()
                ? `<button type="button" class="nm-btn-primary nm-gift-btn" onclick="nmGo('gift')">🎁 ${nmEsc(t('nm_gift_open'))}</button>`
                : `<div class="nm-ch-gift-line"><span aria-hidden="true">🎁</span><span>${nmEsc(t('nm_ch_gift_locked'))} · <b>${nmEsc(t('nm_ch_gift_left').replace('{n}', nmFmt(total - n)))}</b></span></div>`}
        </div>
        ${active.length || nmChEndedNotices().length || nmChExtraNotices().length ? `
        <section class="nm-ch-section">
            <div class="nm-section-head"><h3>${nmEsc(t('nm_ch_active_title'))}</h3></div>
            ${active.map(c => nmChallengeCardHtml(c, 'home')).join('')}
            ${nmChEndedNotices().map(nmChallengeEndedHtml).join('')}
            ${nmChExtraNotices().map(nmChallengeExtraHtml).join('')}
        </section>` : ''}
        ${typeof naiChCardHtml === 'function' ? naiChCardHtml() : ''}
        <p class="nm-ch-list-hint">👆 ${nmEsc(t('nm_ch_list_hint'))}</p>
        ${['big', 'mini'].map(kind => `
        <section class="nm-ch-section">
            <div class="nm-section-head"><h3>${nmEsc(t(kind === 'big' ? 'nm_ch_kind_big' : 'nm_ch_kind_mini'))}</h3></div>
            <p class="nm-fine nm-ch-section-sub">${nmEsc(t(kind === 'big' ? 'nm_ch_kind_big_sub' : 'nm_ch_kind_mini_sub'))}</p>
            <div class="nm-ch-tiles">${nmChKindDefs(kind).map(nmChTileHtml).join('')}</div>
        </section>`).join('')}
        ${nmGrowthSectionHtml()}
        <p class="nm-fine nm-rule">${nmEsc(t('nm_ch_rule'))}</p>
        ${nmLetterCardHtml()}`;
}

// קובייה קטנה לבחירה (לפי בקשה מפורשת: "בקוביות קטנות לבחירה ולא כשורה"): אייקון, שם, מספר ימים;
// ✓ זהב בפינה לאתגר שהושלם, תווית קטנה לאתגר שרץ עכשיו / מתחיל בקרוב. הפרטים - בגיליון שנפתח
function nmChTileHtml(def) {
    const act = nmChActiveOfKey(def.key);
    const isDone = !!nmChLastDone(def.key);
    const status = act ? (nmChState(act).scheduled ? t('nm_ch_status_soon') : t('nm_ch_status_active')) : '';
    const title = nmChTitle(def.key);
    const days = t('nm_ch_days_n').replace('{n}', nmFmt(def.days));
    const label = [title, days, status || (isDone ? t('nm_ch_status_done') : '')].filter(Boolean).join(' · ');
    return `
        <button type="button" class="nm-ch-tile${isDone ? ' done' : ''}${act ? ' active' : ''}" data-ch="${def.key}" onclick="nmOpenChallenge('${def.key}')" aria-label="${nmEsc(label)}">
            ${isDone ? '<span class="nm-ch-tile-check" aria-hidden="true">✓</span>' : ''}
            <span class="nm-ch-tile-icon" data-chc="${nmChPal(def)}" aria-hidden="true">${def.icon}</span>
            <b class="nm-ch-tile-title">${nmEsc(title)}</b>
            <span class="nm-ch-tile-days">${nmEsc(days)}</span>
            ${status ? `<span class="nm-ch-tile-status">${nmEsc(status)}</span>` : ''}
        </button>`;
}

// גיליון אתגר: פרטים, ולפי המצב - התחלה (מתי מתחילים?) או התקדמות + הפסקה
function nmOpenChallenge(key) {
    const def = nmChDef(key);
    if (!def) return;
    const today = getLocalDateString();
    const tomorrow = nmAddDays(today, 1);
    const nextWeek = nmChNextWeekStart();
    // בלי יום התחלה שנבחר מראש - המשתמש/ת בוחר/ת מתי מתחילים (הכפתור נפתח רק אחרי הבחירה)
    let sel = null, other = false, otherDate = nmAddDays(today, 2), confirmCancel = false, helpOpen = false;
    const ov = nmOpenSheet('', 'nm-ch-sheet');
    const sheet = ov.querySelector('.nm-sheet');
    const render = () => {
        const act = nmChActiveOfKey(key);
        const last = nmChLastDone(key);
        const sameKind = act ? null : nmChActiveOfKind(def.kind);
        const free = nmChFreeDays(def);
        // באתגרי השבוע אין ימים חופשיים - גם לא שורת 🍕 (2026-12-18: "לא צריך לזה יום חופשי")
        const facts = `
            <div class="nm-ch-facts">
                <span>📅 ${nmEsc(t('nm_ch_days_n').replace('{n}', nmFmt(def.days)))}</span>
                ${def.kind === 'week' ? '' : `<span>🍕 ${nmEsc(nmChFreeLine(free))}</span>`}
                ${def.auto ? `<span>🤖 ${nmEsc(t(nmChAutoNoteKey(def.auto)))}</span>` : ''}
            </div>`;
        let main;
        if (act) {
            main = `
                ${nmChallengeCardHtml(act, 'sheet')}
                ${typeof frcOwnerBlockHtml === 'function' ? frcOwnerBlockHtml(act) : ''}
                ${confirmCancel
                    ? `<p class="nm-soft-warn">${nmEsc(t('nm_ch_cancel_confirm'))}</p>
                       <button type="button" class="nm-row-btn nm-danger" data-cancel-yes>${nmEsc(t('nm_ch_cancel'))}</button>`
                    : `<button type="button" class="nm-row-btn nm-danger" data-cancel>${nmEsc(t('nm_ch_cancel'))}</button>`}`;
        } else {
            const opts = [['today', today, t('nm_ch_start_today')], ['tomorrow', tomorrow, t('nm_ch_start_tomorrow')]];
            if (nextWeek > tomorrow) opts.push(['week', nextWeek, `${t('nm_ch_start_next_week')} · ${nmShortDate(nextWeek)}`]);
            main = `
                ${last ? `<p class="nm-fine nm-ch-done-before">✓ ${nmEsc(t('nm_ch_done_on').replace('{date}', nmLongDate(String(last.completed_at || '').slice(0, 10) || today)))}</p>` : ''}
                ${last && def.kind === 'week' ? `<button type="button" class="nm-row-btn" data-keep>📌 ${nmEsc(t('nm_week_keep_btn'))}</button>` : ''}
                <div class="nm-sheet-label">${nmEsc(t('nm_ch_start_title'))}</div>
                <div class="nm-chip-row">
                    ${opts.map(([k, d, label]) => `<button type="button" class="nm-pick${!other && sel === d ? ' on' : ''}" data-start-day="${d}">${nmEsc(label)}</button>`).join('')}
                    <button type="button" class="nm-pick${other ? ' on' : ''}" data-start-other>${nmEsc(t('nm_ch_start_other'))}</button>
                </div>
                ${other ? `<input type="date" class="nm-date" data-start-date value="${otherDate}" min="${today}" max="${nmAddDays(today, NEW_ME_CH_START_AHEAD)}" aria-label="${nmEsc(t('nm_ch_start_other'))}">` : ''}
                ${sameKind ? `<p class="nm-soft-warn">${nmEsc(t(def.kind === 'big' ? 'nm_ch_replace_big' : def.kind === 'week' ? 'nm_week_replace' : 'nm_ch_replace_mini').replace('{title}', nmChTitle(sameKind.challenge_key)))}</p>` : ''}
                <button type="button" class="nm-btn-primary" data-start ${other || sel ? '' : 'disabled'}>${nmEsc(t('nm_ch_start_btn'))}</button>`;
        }
        sheet.innerHTML = `
            <span class="nm-sheet-grip" aria-hidden="true"></span>
            <div class="nm-ch-sheet-head">
                <span class="nm-ch-icon big" data-chc="${nmChPal(def)}" aria-hidden="true">${def.icon}</span>
                <div><span class="nm-ch-kind">${nmEsc(nmChKindLabel(def.kind))}</span><h4>${nmEsc(nmChTitle(key))}</h4></div>
            </div>
            ${nmChDesc(key) ? `<p class="nm-ch-desc">${nmEsc(nmChDesc(key))}</p>` : ''}
            ${def.kind === 'week' && !(def.custom && (def.custom.tips || []).length) ? '' : `<details class="nm-ch-help-details"${helpOpen ? ' open' : ''}><summary>ⓘ ${nmEsc(t('nm_ch_help_btn'))}</summary>${nmChHelpHtml(key)}</details>`}
            ${key === 'lose5_month' ? `<p class="nm-soft-warn">💛 ${nmEsc(t('nm_ch_lose5_note'))}</p>` : ''}
            ${act ? '' : facts}
            ${main}
            <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_back'))}</button>`;
        const hd = sheet.querySelector('.nm-ch-help-details');
        if (hd) hd.addEventListener('toggle', () => { helpOpen = hd.open; });
        sheet.querySelectorAll('[data-start-day]').forEach(b => b.addEventListener('click', () => { sel = b.dataset.startDay; other = false; render(); }));
        const ob = sheet.querySelector('[data-start-other]');
        if (ob) ob.addEventListener('click', () => { other = true; render(); });
        const di = sheet.querySelector('[data-start-date]');
        if (di) di.addEventListener('change', () => { otherDate = di.value; });
        const sb = sheet.querySelector('[data-start]');
        if (sb) sb.addEventListener('click', async () => {
            sb.disabled = true;
            const ok = await nmStartChallenge(key, other ? otherDate : sel);
            if (ok) ov.remove(); else sb.disabled = false;
        });
        // 🤝 אתגר עם חבר (friend-challenge.js): ההזמנה / החברים
        if (act && typeof frcBindOwner === 'function') frcBindOwner(sheet, act);
        const kb = sheet.querySelector('[data-keep]');
        if (kb) kb.addEventListener('click', () => { ov.remove(); nmKeepAsDaily(key); });
        const cb = sheet.querySelector('[data-cancel]');
        if (cb) cb.addEventListener('click', () => { confirmCancel = true; render(); });
        const cy = sheet.querySelector('[data-cancel-yes]');
        if (cy) cy.addEventListener('click', async () => { ov.remove(); await nmCancelChallenge(nmChActiveOfKey(key).id); });
    };
    // סימון מתוך הגיליון (✓ / 🍕 / אתמול) - הגיליון נשאר פתוח ומתרענן; אתגר שהושלם - נסגר (חגיגה)
    const wasActive = !!nmChActiveOfKey(key);
    nmChSheetRefresh = () => {
        if (!ov.isConnected) { nmChSheetRefresh = null; return; }
        if (wasActive && !nmChActiveOfKey(key)) { ov.remove(); nmChSheetRefresh = null; return; }
        if (sheet.contains(document.activeElement) && document.activeElement.matches('input')) return;
        render();
    };
    render();
}

// ---------- 🌱 אתגר השבוע: קטגוריית התפתחות אישית ----------
let nmGrowthArea = 'self';
function nmGrowthAreaName(id) { return t('nm_growth_area_' + id); }
function nmChActiveWeek() { return nmChActiveOfKind('week'); }
function nmGrowthTabsHtml(cur, attr) {
    return `<div class="nm-growth-tabs" role="tablist">${NEW_ME_GROWTH_AREAS.map(a => `<button type="button" role="tab" class="nm-growth-tab${a.id === cur ? ' on' : ''}" aria-selected="${a.id === cur}" ${attr}="${a.id}"><span class="nm-chi" data-chc="${a.id}" aria-hidden="true">${a.icon}</span>${nmEsc(nmGrowthAreaName(a.id))}</button>`).join('')}</div>`;
}
// "בשבוע הבא" = היום הראשון בשבוע הבא לפי המדינה של המכשיר (ראשון בישראל ובארה״ב, שני באירופה…) - לפי בקשה
// מפורשת (2026-10-18): "כל אחד והמדינה שלו". השבוע של האתגר עצמו מתחיל ביום שבוחרים ונמשך 7 ימים
function nmChNextWeekStart() {
    let first = 7;
    try {
        const loc = new Intl.Locale(navigator.language || 'he-IL');
        const wi = typeof loc.getWeekInfo === 'function' ? loc.getWeekInfo() : loc.weekInfo;
        if (wi && wi.firstDay) first = wi.firstDay;
    } catch {}
    const d = new Date();
    let add = ((first % 7) - d.getDay() + 7) % 7;
    if (!add) add = 7;
    d.setDate(d.getDate() + add);
    return getLocalDateString(d);
}
function nmGrowthSectionHtml() {
    const list = NEW_ME_GROWTH.filter(c => c.area === nmGrowthArea);
    return `
        <section class="nm-ch-section nm-growth-section" id="nm-growth-section">
            <div class="nm-section-head"><h3>🌱 ${nmEsc(t('nm_growth_title'))}</h3></div>
            <p class="nm-fine nm-ch-section-sub">${nmEsc(t('nm_growth_sub'))}</p>
            ${nmGrowthTabsHtml(nmGrowthArea, 'data-growth-area')}
            <div class="nm-ch-tiles">${list.map(nmChTileHtml).join('')}</div>
        </section>`;
}
// לשונית אחרת במסך האתגרים - רק החלק הזה מתרענן (בלי לקפוץ לראש המסך)
document.addEventListener('click', e => {
    const b = e.target.closest('[data-growth-area]');
    if (!b) return;
    nmGrowthArea = b.dataset.growthArea;
    const sec = document.getElementById('nm-growth-section');
    if (!sec) return;
    const prevRow = sec.querySelector('.nm-growth-tabs');
    const keepLeft = prevRow ? prevRow.scrollLeft : 0;
    sec.outerHTML = nmGrowthSectionHtml();
    const row = document.querySelector('#nm-growth-section .nm-growth-tabs');
    if (row) row.scrollLeft = keepLeft;
});
// התחומים בשורה אחת שזזה לצדדים - בטלפון בהחלקה, ובמחשב גם בגלגלת ובגרירה עם העכבר (לפי בקשה מפורשת,
// 2026-10-18: "אני לא יכולה לראות מה יש עוד… שיהיה אפשר להזיז לצדדים"). גרירה לא נחשבת לחיצה על תחום
let nmTabsDrag = null, nmTabsDragEnd = 0;
document.addEventListener('wheel', e => {
    const row = e.target.closest && e.target.closest('.nm-growth-tabs');
    if (!row || row.scrollWidth <= row.clientWidth + 1 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    row.scrollBy({ left: (getComputedStyle(row).direction === 'rtl' ? -1 : 1) * e.deltaY });
}, { passive: false });
document.addEventListener('pointerdown', e => {
    const row = e.pointerType === 'mouse' && e.button === 0 && e.target.closest && e.target.closest('.nm-growth-tabs');
    if (row) nmTabsDrag = { row, x: e.clientX, left: row.scrollLeft, moved: false };
});
document.addEventListener('pointermove', e => {
    if (!nmTabsDrag) return;
    const dx = e.clientX - nmTabsDrag.x;
    if (Math.abs(dx) > 5) nmTabsDrag.moved = true;
    if (nmTabsDrag.moved) nmTabsDrag.row.scrollLeft = nmTabsDrag.left - dx;
});
document.addEventListener('pointerup', () => { if (nmTabsDrag) { if (nmTabsDrag.moved) nmTabsDragEnd = Date.now(); nmTabsDrag = null; } });
// הלחיצה שהדפדפן שולח בסוף גרירה - בשום מקום: לא על תחום, וגם לא על הרקע שמאחורי החלון (שם היא סגרה את החלון,
// כשהעכבר שוחרר מחוץ לשורה - 2026-10-18: "שאני גוררת הצידה זה נסגר")
document.addEventListener('click', e => {
    if (Date.now() - nmTabsDragEnd > 400) return;
    nmTabsDragEnd = 0;
    e.preventDefault(); e.stopPropagation();
}, true);
// "על מה רוצים לעבוד השבוע?" - התחומים, ובכל תחום האתגרים שלו; נגיעה - הגיליון של האתגר (מתי מתחילים)
function nmOpenGrowthPicker(area) {
    let cur = area || nmGrowthArea;
    const ov = nmOpenSheet('', 'nm-growth-sheet');
    const sheet = ov.querySelector('.nm-sheet');
    // שורת התחומים נשארת בדיוק איפה שהייתה כשבוחרים תחום (בלי לקפוץ חזרה להתחלה) - לפי בקשה מפורשת (2026-10-18)
    const render = () => {
        const done = nmChDoneKeys();
        const prevRow = sheet.querySelector('.nm-growth-tabs');
        const keepLeft = prevRow ? prevRow.scrollLeft : null;
        sheet.innerHTML = `
            <span class="nm-sheet-grip" aria-hidden="true"></span>
            <div class="nm-growth-eyebrow">${SPARK_ICON} ${nmEsc(t('nm_week_ch_label'))}</div>
            <h4>${nmEsc(t('nm_week_pick_q'))}</h4>
            ${nmGrowthTabsHtml(cur, 'data-pick-area')}
            <div class="nm-growth-list">${NEW_ME_GROWTH.filter(c => c.area === cur).map(c => `
                <button type="button" class="nm-option nm-growth-opt${done.has(c.key) ? ' is-done' : ''}" data-pick="${c.key}">
                    <span class="nm-growth-opt-icon" data-chc="${nmChPal(c)}" aria-hidden="true">${c.icon}</span>
                    <span class="nm-growth-opt-text"><b>${nmEsc(nmChTitle(c.key))}</b><span>${nmEsc(t('nm_ch_' + c.key + '_desc'))}</span></span>
                    ${done.has(c.key) ? '<span class="nm-growth-opt-done" aria-hidden="true">✓</span>' : ''}
                </button>`).join('')}</div>
            ${typeof naiOpenMyCh === 'function' ? `<button type="button" class="nm-row-btn nai-row-btn" data-mych><span aria-hidden="true">✏️</span> ${nmEsc(t('naic_mine_btn'))}</button>` : ''}
            <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_back'))}</button>`;
        const mc = sheet.querySelector('[data-mych]');
        if (mc) mc.addEventListener('click', () => { ov.remove(); naiOpenMyCh(); });
        if (keepLeft != null) { const row = sheet.querySelector('.nm-growth-tabs'); if (row) row.scrollLeft = keepLeft; }
        sheet.querySelectorAll('[data-pick-area]').forEach(b => b.addEventListener('click', () => { cur = b.dataset.pickArea; nmGrowthArea = cur; render(); sheet.scrollTop = 0; }));
        sheet.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => { ov.remove(); nmOpenChallenge(b.dataset.pick); }));
    };
    render();
}
// 📌 להשאיר כמשימה יומית קבועה: שורה ב"השגרה שלי" (בטאב הראשון, כל הימים, עם ✓ כמו כל שורה שם) - בשעה שבוחרים
function nmKeepAsDaily(key, after) {
    const ov = nmOpenSheet(`
        <h4>📌 ${nmEsc(t('nm_week_keep_btn'))}</h4>
        <p class="nm-ch-desc"><b>${nmEsc(nmChTask(key))}</b></p>
        <div class="nm-meal-time-row"><span>🕐 ${nmEsc(t('nm_week_keep_time'))}</span>${nmTimeBtnHtml('keep-time', '20:00', t('nm_week_keep_time'), () => {})}</div>
        <button type="button" class="nm-btn-primary" data-save>${nmEsc(t('nm_week_keep_save'))}</button>
        <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_back'))}</button>`, 'nm-keep-sheet', after);
    ov.querySelector('[data-save]').addEventListener('click', async e => {
        const btn = e.currentTarget;
        btn.disabled = true;
        const tb = ov.querySelector('.nm-time-btn[data-time-id="keep-time"]');
        const time = (tb && /^\d{2}:\d{2}$/.test(tb.textContent.trim())) ? tb.textContent.trim() : '20:00';
        const ok = await nmAddDailyRoutineItem(`${nmChDef(key).icon} ${nmChTask(key)}`, time);
        if (!ok) { btn.disabled = false; showAppToast(t('nm_save_error'), 'error'); return; }
        ov.remove();
        showAppToast(t('nm_week_keep_done'));
        if (typeof loadTodayTasks === 'function') loadTodayTasks();
        if (after) after();
    });
}
async function nmAddDailyRoutineItem(title, time) {
    if (!supabaseClient || !currentUserId) return false;
    let { data: tabs } = await supabaseClient.from('routine_tabs').select('id').eq('user_id', currentUserId).order('sort_order', { ascending: true }).order('created_at', { ascending: true }).limit(1);
    let tabId = tabs && tabs[0] && tabs[0].id;
    if (!tabId) {
        const { data: tab } = await supabaseClient.from('routine_tabs').insert({ user_id: currentUserId, username: currentUsername, name: t('daily_board_default_tab_daily'), sort_order: 0 }).select('id').single();
        tabId = tab && tab.id;
    }
    if (!tabId) return false;
    const { error } = await supabaseClient.from('routine_items').insert({ tab_id: tabId, user_id: currentUserId, title, time, days_of_week: '0,1,2,3,4,5,6' });
    return !error;
}

// ---------- מכתב מהעבר (רק למי שכבר כתב) ----------
// מ-2026-12-18 (בחירה 8 - המתנה בסוף) לא כותבים מכתב חדש: לא בשאלון ולא במסך האתגרים. מכתב שכבר נכתב ונחתם עדיין מחכה -
// בבקבוק מהים בחדר הסודי, ובמתנה בסוף כל האתגרים
// מעטפה: חתומה (חותם שעווה) או פתוחה עם דף שמציץ ממנה
function nmEnvelopeSvg(sealed) {
    if (sealed) return `<svg viewBox="0 0 64 48" aria-hidden="true"><rect x="2" y="4" width="60" height="40" rx="6" class="env-body"/><path d="M3.5 7.5L32 28 60.5 7.5" class="env-flap"/><circle cx="32" cy="28" r="7.5" class="env-seal"/><path d="M32 23.6l1.5 3 3.3.5-2.4 2.3.6 3.3-3-1.6-3 1.6.6-3.3-2.4-2.3 3.3-.5z" class="env-star"/></svg>`;
    return `<svg viewBox="0 0 64 56" aria-hidden="true"><rect x="2" y="22" width="60" height="32" rx="3" class="env-back"/><rect x="11" y="3" width="42" height="34" rx="3" class="env-paper"/><path d="M17 11h30M17 17h24M17 23h28" class="env-lines"/><path d="M2 22L32 42 62 22V51a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z" class="env-body"/><path d="M2 22L32 42 62 22" class="env-flap"/></svg>`;
}

function nmLetterCardHtml() {
    if (!(nmProfile && nmProfile.letter_written_at)) return '';
    const total = NEW_ME_CHALLENGES.length;
    const open = nmChAllDone();
    return `
        <${open ? `button type="button" onclick="nmGo('gift')"` : 'div'} class="nm-letter-card sealed${open ? ' ready' : ''}">
            <span class="nm-envelope">${nmEnvelopeSvg(true)}</span>
            <span class="nm-letter-text">
                <b>✉️ ${nmEsc(t('nm_letter_title'))}</b>
                <span class="nm-fine">${nmEsc(t('nm_letter_sealed_line').replace('{date}', nmLongDate(String(nmProfile.letter_written_at).slice(0, 10))).replace('{n}', nmFmt(total)))}</span>
            </span>
        </${open ? 'button' : 'div'}>`;
}

// השם מחשבון Google (אם יש) - ברירת מחדל לשם המלא בשאלון
let nmCertNameDefault = null;
async function nmCertDefaultName() {
    if (nmCertNameDefault != null) return nmCertNameDefault;
    nmCertNameDefault = '';
    try {
        const { data } = await supabaseClient.auth.getSession();
        const meta = data && data.session && data.session.user ? data.session.user.user_metadata || {} : {};
        nmCertNameDefault = String(meta.full_name || meta.name || '').trim().slice(0, 40);
    } catch {}
    return nmCertNameDefault;
}

// ---------- המתנה בסוף כל 22 האתגרים (בחירה 8, 2026-12-18) ----------
// לפי בקשה מפורשת: Sky בצורה האחרונה (זהב, כתר ומדליה - נשאר כך תמיד, ואי אפשר לקנות אותה, רק להגיע אליה), 200 פעולות AI
// במתנה ("שלא יעלה לנו הרבה כסף" - פעם אחת; claim_nourish_gift_ai בשרת בודק את 22 האתגרים ואת NOT10 Nourish+), משפט על Sky
// שגדל יחד עם המשתמש, ויומן משלו שנפתח: "האם כל החלומות התגשמו? ואם לא - מה החלום הבא?" (new_me_profile.dreams_*).
// התעודה והמצב המתקדם ירדו (לא סומנו להישאר בדף הבחירות), וגם כתיבת המכתב מהעבר
function nmGiftAiKey() { return `weekwise_nm_gift_ai_${currentUserId}`; }
function nmGiftAiTaken() { try { return localStorage.getItem(nmGiftAiKey()) === '1'; } catch { return false; } }
const NM_DREAMS_BOOK_SVG = '<svg viewBox="0 0 64 52" aria-hidden="true"><defs><linearGradient id="nmDreamsG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#f5c75a"/><stop offset="1" stop-color="#b97f1f"/></linearGradient></defs><rect x="8" y="4" width="48" height="44" rx="5" fill="#3b2366" stroke="url(#nmDreamsG)" stroke-width="2.4"/><rect x="8" y="4" width="8" height="44" rx="3" fill="#2a1750"/><path d="M36 14l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z" fill="url(#nmDreamsG)"/><path d="M24 36h24M27 41h18" stroke="url(#nmDreamsG)" stroke-width="2" stroke-linecap="round"/></svg>';
let nmDreamsOpen = false;

function nmRenderGift(body) {
    const total = NEW_ME_CHALLENGES.length;
    if (!nmChAllDone()) {
        body.innerHTML = `
            <div class="nm-gift-locked">
                <div class="nm-medal big locked" aria-hidden="true"><span>🎁</span></div>
                <p class="nm-celebrate-desc">${nmTpl('nm_gift_locked_view', { n: nmFmt(total), left: nmFmt(total - nmChDoneMainCount()) })}</p>
                <button type="button" class="nm-btn-ghost" onclick="nmGo('challenges')">🏆 ${nmEsc(t('nm_tile_challenges'))}</button>
            </div>`;
        return;
    }
    const p = nmProfile || {};
    const taken = nmGiftAiTaken();
    if (!taken) nmGiftAiCheck();
    const medal = typeof NMG_MEDAL_SVG === 'string' ? NMG_MEDAL_SVG : '';
    let letterHtml = '';
    if (p.letter_written_at && !p.letter_opened_at) letterHtml = `
        <div class="nm-gift-envelope" id="nm-gift-envelope">${nmEnvelopeSvg(true)}</div>
        <button type="button" class="nm-btn-primary nm-gold-btn" onclick="nmOpenLetter(this)">${nmEsc(t('nm_letter_open_btn'))}</button>`;
    else if (p.letter_written_at) letterHtml = `
        <div class="nm-letter-paper">
            <p class="nm-letter-body">${nmEsc(p.letter_text || '').replace(/\n/g, '<br>')}</p>
            <p class="nm-letter-date">${nmEsc(t('nm_letter_written_on').replace('{date}', nmLongDate(String(p.letter_written_at).slice(0, 10))))}</p>
        </div>`;
    body.innerHTML = `
        <div class="nm-gift-hero">
            <div class="nm-gift-sky" aria-hidden="true"><img src="world/3d/ava-me4.png" alt=""></div>
            <h3>${nmEsc(t('nm_gift_title'))}</h3>
            <p class="nm-gift-grew"><b>${nmEsc(t('nm_sky_grew_title'))}</b><span>${nmEsc(t('nm_sky_grew_text'))}</span></p>
        </div>
        <section class="nm-gift-card nm-gift-medal">
            <span class="nm-gift-medal-ic" aria-hidden="true">${medal}</span>
            <div class="nm-gift-medal-text"><h4>${nmEsc(t('nm_gift_medal_title'))}</h4><p class="nm-fine">${nmEsc(t('nm_gift_medal_text'))}</p></div>
        </section>
        <section class="nm-gift-card nm-gift-ai">
            <h4>${typeof SPARK_SVG === 'string' ? SPARK_SVG : ''} ${nmEsc(t('nm_gift_ai_title'))}</h4>
            <p class="nm-fine">${nmEsc(t('nm_gift_ai_text'))}</p>
            ${taken
                ? `<p class="nm-gift-ai-done">${NM_CHECK_SVG}<span>${nmEsc(t('nm_gift_ai_done'))}</span></p>`
                : `<button type="button" class="nm-btn-primary nm-gold-btn" onclick="nmClaimGiftAi(this)">${nmEsc(t('nm_gift_ai_btn'))}</button>`}
        </section>
        <section class="nm-gift-card nm-dreams${nmDreamsOpen || p.dreams_at ? ' is-open' : ''}">
            ${nmDreamsHtml(p)}
        </section>
        ${letterHtml ? `<section class="nm-gift-card"><h4>✉️ ${nmEsc(t('nm_letter_gift_title'))}</h4>${letterHtml}</section>` : ''}`;
}

// היומן: ספר סגור עם כפתור, ונפתח לשני דפים - מה התגשם, ומה החלום הבא. נשמר בחשבון (אפשר לחזור ולשנות)
function nmDreamsHtml(p) {
    if (!(nmDreamsOpen || p.dreams_at)) return `
        <div class="nm-dreams-closed">
            <span class="nm-dreams-book">${NM_DREAMS_BOOK_SVG}</span>
            <div><h4>${nmEsc(t('nm_dreams_title'))}</h4><p class="nm-fine">${nmEsc(t('nm_dreams_intro'))}</p></div>
        </div>
        <button type="button" class="nm-btn-primary nm-gold-btn" onclick="nmOpenDreams(this)">${nmEsc(t('nm_dreams_open'))}</button>`;
    return `
        <h4><span class="nm-dreams-book small">${NM_DREAMS_BOOK_SVG}</span>${nmEsc(t('nm_dreams_title'))}</h4>
        <div class="nm-dreams-pages">
            <label class="nm-dreams-page"><b>${nmEsc(t('nm_dreams_q1'))}</b>
                <textarea id="nm-dreams-done" rows="4" maxlength="4000" placeholder="${nmEsc(t('nm_dreams_ph1'))}">${nmEsc(p.dreams_done || '')}</textarea></label>
            <label class="nm-dreams-page"><b>${nmEsc(t('nm_dreams_q2'))}</b>
                <textarea id="nm-dreams-next" rows="4" maxlength="4000" placeholder="${nmEsc(t('nm_dreams_ph2'))}">${nmEsc(p.dreams_next || '')}</textarea></label>
        </div>
        <button type="button" class="nm-btn-primary nm-gold-btn" onclick="nmSaveDreams(this)">${nmEsc(t('nm_dreams_save'))}</button>`;
}
function nmOpenDreams(btn) {
    nmDreamsOpen = true;
    const card = btn && btn.closest('.nm-dreams');
    if (!card) { nmRenderView(nmRoot()); return; }
    card.classList.add('is-open', 'just-opened');
    card.innerHTML = nmDreamsHtml(nmProfile || {});
    const ta = card.querySelector('textarea');
    if (ta) setTimeout(() => ta.focus({ preventScroll: true }), 150);
    if (typeof spawnGentleConfettiBurst === 'function') spawnGentleConfettiBurst(card, 22);
}
async function nmSaveDreams(btn) {
    const done = String((document.getElementById('nm-dreams-done') || {}).value || '').trim().slice(0, 4000) || null;
    const next = String((document.getElementById('nm-dreams-next') || {}).value || '').trim().slice(0, 4000) || null;
    if (!done && !next) { showAppToast(t('nm_dreams_empty'), 'error'); return; }
    if (btn) btn.disabled = true;
    const fields = { dreams_done: done, dreams_next: next, dreams_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    const { error } = await supabaseClient.from('new_me_profile').update(fields).eq('user_id', currentUserId);
    if (btn) btn.disabled = false;
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    Object.assign(nmProfile, fields);
    showAppToast(t('nm_dreams_saved'));
}

let nmGiftAiChecked = false;
async function nmGiftAiCheck() {
    if (nmGiftAiChecked || !supabaseClient || !currentUserId) return;
    nmGiftAiChecked = true;
    const { data } = await supabaseClient.from('ai_credit_packs').select('id').eq('user_id', currentUserId).eq('kind', 'gift_200').limit(1);
    if (!(data && data.length)) return;
    try { localStorage.setItem(nmGiftAiKey(), '1'); } catch {}
    if (nmView === 'gift') nmRenderView(nmRoot());
}
// 200 הפעולות: השרת נותן אותן פעם אחת בלבד (גם נגיעה כפולה או מכשיר שני - לא מוסיפים עוד)
async function nmClaimGiftAi(btn) {
    if (btn) btn.disabled = true;
    let res = null;
    try {
        const { data, error } = await supabaseClient.rpc('claim_nourish_gift_ai');
        if (!error) res = data;
    } catch {}
    if (!res || !res.ok) {
        if (btn) btn.disabled = false;
        showAppToast(t('nm_gift_ai_err'), 'error');
        return;
    }
    try { localStorage.setItem(nmGiftAiKey(), '1'); } catch {}
    if (typeof aiqLoad === 'function') aiqLoad().catch(() => {});
    showAppToast(t('nm_gift_ai_done'));
    const card = btn && btn.closest('.nm-gift-ai');
    if (card && typeof spawnGentleConfettiBurst === 'function') spawnGentleConfettiBurst(card, 30);
    nmRenderView(nmRoot());
}

// פתיחת המכתב: המעטפה נפתחת (אנימציה קצרה), ואז הדף עם הטקסט. נרשם מתי נפתח לראשונה
async function nmOpenLetter(btn) {
    if (btn) btn.disabled = true;
    const env = document.getElementById('nm-gift-envelope');
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (env && !reduce) { env.classList.add('opening'); await new Promise(r => setTimeout(r, 900)); }
    const now = new Date().toISOString();
    const { error } = await supabaseClient.from('new_me_profile').update({ letter_opened_at: now }).eq('user_id', currentUserId);
    if (!error) nmProfile.letter_opened_at = now; else nmProfile.letter_opened_at = nmProfile.letter_opened_at || now;
    nmRenderView(nmRoot());
    const paper = document.querySelector('.nm-letter-paper');
    if (paper) {
        paper.classList.add('just-opened');
        if (typeof spawnGentleConfettiBurst === 'function') setTimeout(() => spawnGentleConfettiBurst(paper, 30), 200);
    }
}
