// 📅 calendar-extras.js - "הגדרות מיומנים רגילים", שלבים 4 + 5 (הבחירה שלה 2026-11-24; "תעשה את שלבים 4 + 5" 2026-11-27):
//   30 חגים לפי מדינה (ישראל מחושבת כאן מלוח השנה העברי של הדפדפן, שאר המדינות דרך calendar-tools ← Nager.Date),
//   32 ימי הולדת (טבלת birthdays + אירועים שנתיים של כל היום ביומן "ימי הולדת", תזכורת יום לפני),
//   45 מזג אוויר ליד כל יום (הפונקציה weather מחזירה daily),
//   34 הזמנת אנשים לאירוע ומי מגיע (event_invites / event_rsvps + invite.html + calendar-public),
//   35 יומן משותף עם המשפחה (calendar_members / calendar_share_links, הצטרפות דרך calendar-tools),
//   36 ייבוא וייצוא קובץ יומן (.ics), 37 מנוי ליומן חיצוני בקישור, 38 קישור ל-Apple Calendar / Outlook (calendar_feeds).
// לא נבחרו (ולא להוסיף): 31 תאריך עברי, 33 כניסת שבת. נטען אחרי calendar-details.js ומתחבר לתצוגות הקיימות.
'use strict';

const CALXT_TOOLS = () => `${SUPABASE_URL}/functions/v1/calendar-tools`;
const CALXT_PUBLIC = () => `${SUPABASE_URL}/functions/v1/calendar-public`;
const CALXT_APP = 'https://app.not10.ai/';
function calxtEsc(s) { return escapeHtmlForReport(s == null ? '' : String(s)); }
function calxtToken(len = 32) {
    const a = new Uint8Array(len);
    crypto.getRandomValues(a);
    return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '').slice(0, len);
}
function calxtLs(key, val) {
    try {
        if (val === undefined) return JSON.parse(localStorage.getItem(key) || 'null');
        if (val === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(val));
    } catch { return null; }
    return null;
}
async function calxtCall(action, payload = {}) {
    const token = typeof getSupabaseAccessToken === 'function' ? await getSupabaseAccessToken() : null;
    if (!token) return { error: 'auth' };
    try {
        const res = await fetch(CALXT_TOOLS(), { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ action, ...payload }) });
        const out = await res.json().catch(() => ({}));
        return res.ok ? out : { error: out.error || 'failed' };
    } catch { return { error: 'network' }; }
}
// חלון קטן מעל היומן ומעל חלונות ההגדרות (z 2550: מעל חלונות רגילים, מתחת לאישור מחיקה)
function calxtPop(html, cls) {
    document.querySelectorAll('.calxt-pop').forEach(x => x.remove());
    const pop = document.createElement('div');
    pop.className = 'calxt-pop' + (cls ? ' ' + cls : '');
    pop.innerHTML = `<div class="calxt-pop-card" role="dialog" aria-modal="true">${html}</div>`;
    pop.addEventListener('click', e => { if (e.target === pop || e.target.closest('[data-pop-close]')) pop.remove(); });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(pop);
    return pop;
}
const calxtClose = () => `<button type="button" class="btn-clear-specific calxt-close" data-pop-close>${calxtEsc(t('close_btn'))}</button>`;
function calxtFmtDate(ds, opts) { const [y, m, d] = ds.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(currentLang, opts || { weekday: 'long', day: 'numeric', month: 'long' }); }

// =====================================================================================================
// 30 🎉 חגים
// =====================================================================================================
// ישראל - מלוח השנה העברי של הדפדפן (Intl, בלי שרת): החגים והמועדים הלאומיים, עם הדחיות של ימי הזיכרון והעצמאות
const CALH_MEMORIAL = new Set(['yom_kippur', 'yom_hashoah', 'yom_hazikaron', 'tisha_bav']);
function calhIsraelYear(year) {
    const memo = calhIsraelYear.cache || (calhIsraelYear.cache = {});
    if (memo[year]) return calhNamed(memo[year]);
    let fmt;
    try { fmt = new Intl.DateTimeFormat('en-u-ca-hebrew', { day: 'numeric', month: 'long' }); } catch { return (memo[year] = []); }
    const heb = new Map();   // "Month|day" → "YYYY-MM-DD"
    const pad = n => String(n).padStart(2, '0');
    for (let d = new Date(year, 0, 1); d.getFullYear() === year; d.setDate(d.getDate() + 1)) {
        const parts = fmt.formatToParts(d);
        const month = (parts.find(p => p.type === 'month') || {}).value || '';
        const day = Number((parts.find(p => p.type === 'day') || {}).value);
        heb.set(`${month}|${day}`, `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
    }
    const at = (m, d) => heb.get(`${m}|${d}`);
    const wd = ds => { const [y, m, d] = ds.split('-').map(Number); return new Date(y, m - 1, d).getDay(); };
    const add = (ds, n) => addDaysToDateStr(ds, n);
    const out = [];
    const push = (key, ds) => { if (ds && ds.startsWith(String(year))) out.push({ date: ds, key }); };
    push('rosh_hashana', at('Tishri', 1)); push('rosh_hashana', at('Tishri', 2));
    push('yom_kippur', at('Tishri', 10));
    push('sukkot', at('Tishri', 15));
    push('simchat_torah', at('Tishri', 22));
    // חנוכה - 8 ימים מכ"ה בכסלו (גם כשהם עוברים לשנה הלועזית הבאה, נבדקים בשנה הנוכחית)
    const h1 = at('Kislev', 25);
    if (h1) for (let i = 0; i < 8; i++) push('hanukkah', add(h1, i));
    // חנוכה שהתחיל בדצמבר של השנה הקודמת
    const prev = calhKislev25(year - 1);
    if (prev) for (let i = 0; i < 8; i++) push('hanukkah', add(prev, i));
    push('tu_bishvat', at('Shevat', 15));
    push('purim', at('Adar II', 14) || at('Adar', 14));
    push('pesach', at('Nisan', 15));
    push('pesach_end', at('Nisan', 21));
    let shoah = at('Nisan', 27);
    if (shoah) { if (wd(shoah) === 5) shoah = add(shoah, -1); else if (wd(shoah) === 0) shoah = add(shoah, 1); push('yom_hashoah', shoah); }
    let atz = at('Iyar', 5);
    if (atz) {
        const w = wd(atz);
        if (w === 5) atz = add(atz, -1); else if (w === 6) atz = add(atz, -2); else if (w === 1) atz = add(atz, 1);
        push('yom_hazikaron', add(atz, -1)); push('yom_haatzmaut', atz);
    }
    push('lag_baomer', at('Iyar', 18));
    push('yom_yerushalayim', at('Iyar', 28));
    push('shavuot', at('Sivan', 6));
    let av = at('Av', 9);
    if (av) { if (wd(av) === 6) av = add(av, 1); push('tisha_bav', av); }
    const seen = new Set();
    memo[year] = out.filter(h => { const k = h.date + h.key; if (seen.has(k)) return false; seen.add(k); return true; });
    return calhNamed(memo[year]);
}
// השם מתורגם בכל פעם (המטמון שומר רק תאריך + מפתח - כך החלפת שפה מחליפה גם את שמות החגים)
function calhNamed(list) { return list.map(h => ({ date: h.date, key: h.key, name: t('calh_' + h.key), memorial: CALH_MEMORIAL.has(h.key) })); }
function calhKislev25(year) {
    try {
        const fmt = new Intl.DateTimeFormat('en-u-ca-hebrew', { day: 'numeric', month: 'long' });
        for (let d = new Date(year, 11, 1); d.getMonth() === 11; d.setDate(d.getDate() + 1)) {
            const p = fmt.formatToParts(d);
            if ((p.find(x => x.type === 'month') || {}).value === 'Kislev' && Number((p.find(x => x.type === 'day') || {}).value) === 25) return getLocalDateString(new Date(d));
        }
    } catch {}
    return null;
}
// 'auto' → ישראל לפי אזור הזמן / עברית, אחרת לפי האזור בשפת הדפדפן (en-US → US)
function calhCountry() {
    const p = typeof calPrefs !== 'undefined' ? calPrefs.hol : 'auto';
    if (p !== 'auto') return p || '';
    let tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch {}
    if (tz === 'Asia/Jerusalem' || tz === 'Asia/Tel_Aviv' || currentLang === 'he') return 'IL';
    const region = ((navigator.language || '').split('-')[1] || '').toUpperCase();
    return /^[A-Z]{2}$/.test(region) ? region : '';
}
const calhPending = new Map();
async function calhYear(country, year) {
    if (!country) return [];
    if (country === 'IL') return calhIsraelYear(year);
    const key = `weekwise_calh_${country}_${year}`;
    const hit = calxtLs(key);
    if (hit && Array.isArray(hit.list) && Date.now() - hit.at < 20 * 86400000) return hit.list;
    if (!supabaseClient || !currentUserId) return hit ? hit.list : [];
    const pk = country + year;
    if (!calhPending.has(pk)) calhPending.set(pk, calxtCall('holidays', { country, year }).then(out => {
        calhPending.delete(pk);
        if (!out || !Array.isArray(out.holidays)) return hit ? hit.list : [];
        const list = out.holidays.map(h => ({ date: h.date, name: h.local || h.name, en: h.name }));
        calxtLs(key, { at: Date.now(), list });
        return list;
    }));
    return calhPending.get(pk);
}
async function calhRange(start, end) {
    const country = calhCountry();
    if (!country) return [];
    const years = [];
    for (let y = Number(start.slice(0, 4)); y <= Number(end.slice(0, 4)) && years.length < 4; y++) years.push(y);
    const lists = await Promise.all(years.map(y => calhYear(country, y).catch(() => [])));
    return lists.flat().filter(h => h.date >= start && h.date <= end);
}
function calhOnDate(list, ds) { return list.filter(h => h.date === ds); }
// חגים כ"אירועים" לתצוגה בלבד (לא נשמרים): כל היום, בלי עריכה - בשבוע / 3 ימים / יום / שנה / רשימה
async function calxtHolidayRows(start, end) {
    const list = await calhRange(start, end);
    return list.map((h, i) => ({ id: `hol:${h.date}:${i}`, event_title: h.name, event_date: h.date, end_date: null, all_day: true, source: 'holiday', kind: 'event', icon: h.memorial ? '🕯️' : '🎉', calendar_id: null, is_completed: false, _hol: h }));
}

// =====================================================================================================
// 45 ☀️ מזג אוויר ליד כל יום (המיקום המשוער ששמור למזג האוויר במסך הבית, או בקשה כאן)
// =====================================================================================================
// v2 (2026-12-05): יום גשום רק כשבאמת יורד באותו יום (השרת - daySky), ו-🌨️ גשם מעורב בשלג; בודקים מחדש מיד
const CALW_KEY = 'weekwise_cal_wx_v2';
const CALW_ICON = { clear: '☀️', partly: '⛅', clouds: '☁️', rain: '🌧️', sleet: '🌨️', snow: '❄️', storm: '⛈️', fog: '🌫️' };
try { localStorage.removeItem('weekwise_cal_wx_v1'); } catch {}
let calwDays = (calxtLs(CALW_KEY) || {}).days || {};
let calwLoading = null;
// 📍 עיר שנבחרה ביד בהגדרות (homeWxCoords ב-home.js) גוברת על המיקום של המכשיר (2026-12-05)
function calwCoords() { if (typeof homeWxCoords === "function") return homeWxCoords(); try { return JSON.parse(localStorage.getItem(typeof HOME_WEATHER_COORDS_KEY !== 'undefined' ? HOME_WEATHER_COORDS_KEY : 'weekwise_weather_coords') || 'null'); } catch { return null; } }
function calwOn() { return typeof calPrefs !== 'undefined' && calPrefs.wx !== false && !!calwCoords(); }
// 📍 השמור במכשיר שייך למקום שלו - עיר אחרת (או משתמש אחר באותו מכשיר עם עיר אחרת) בודקת מחדש
function calwPlaceKey() { const c = calwCoords(); return c ? `${c.lat},${c.lon}` : ''; }
async function calwLoad(force) {
    if (!calwOn() || !supabaseClient) return calwDays;
    const cache = calxtLs(CALW_KEY);
    if (!force && cache && cache.key === calwPlaceKey() && Date.now() - cache.at < 3 * 3600000) { calwDays = cache.days || {}; return calwDays; }
    if (calwLoading) return calwLoading;
    calwLoading = (async () => {
        try {
            const token = typeof getSupabaseAccessToken === 'function' ? await getSupabaseAccessToken() : null;
            if (!token) return calwDays;
            let tz = '';
            try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch {}
            const res = await fetch(`${SUPABASE_URL}/functions/v1/weather`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ ...calwCoords(), tz, v: 2 }) });
            const out = await res.json().catch(() => ({}));
            if (res.ok && Array.isArray(out.daily)) {
                // היום: התחזית מתחילה מהשעה הנוכחית, אז בערב "הכי גבוהה" הייתה יורדת - שומרים את מה שכבר נראה היום, באותו מקום
                const prev = cache && cache.key === calwPlaceKey() ? cache.days || {} : {};
                const today = typeof getLocalDateString === 'function' ? getLocalDateString() : '';
                calwDays = {};
                out.daily.forEach(d => { if (d && d.d) calwDays[d.d] = { hi: d.hi, lo: d.lo, sky: d.sky }; });
                const was = prev[today], now = calwDays[today];
                if (was && now && Number.isFinite(was.hi) && Number.isFinite(was.lo)) { now.hi = Math.max(now.hi, was.hi); now.lo = Math.min(now.lo, was.lo); }
                calxtLs(CALW_KEY, { at: Date.now(), days: calwDays, key: calwPlaceKey() });
            }
        } catch {}
        return calwDays;
    })().finally(() => { calwLoading = null; });
    return calwLoading;
}
function calwFor(ds) { return calwOn() ? calwDays[ds] || null : null; }
function calwMini(ds, withLo) {
    const w = calwFor(ds);
    if (!w) return '';
    const label = `${t('calxt_wx_label')}: ${w.hi}° / ${w.lo}°`;
    return `<span class="calw" title="${calxtEsc(label)}" aria-label="${calxtEsc(label)}"><i aria-hidden="true">${CALW_ICON[w.sky] || '☀️'}</i><b aria-hidden="true"><bdi dir="ltr">${w.hi}°${withLo ? `<small>/${w.lo}°</small>` : ''}</bdi></b></span>`;
}

// ---------- החיבור לתצוגות ----------
let calxtHolCache = { key: '', list: [] };
async function calxtMonthHolidays() {
    const grid = document.getElementById('monthly-calendar-grid');
    const cells = grid ? [...grid.querySelectorAll('.monthly-calendar-cell[data-date]')] : [];
    if (!cells.length) return [];
    const first = cells[0].dataset.date, last = cells[cells.length - 1].dataset.date;
    const key = `${calhCountry()}|${first}|${last}|${currentLang}`;
    if (calxtHolCache.key !== key) calxtHolCache = { key, list: await calhRange(first, last) };
    return calxtHolCache.list;
}
async function calxtDecorateMonth() {
    const grid = document.getElementById('monthly-calendar-grid');
    if (!grid) return;
    const [hols] = await Promise.all([calxtMonthHolidays(), calwLoad()]);
    grid.querySelectorAll('.monthly-calendar-cell[data-date]').forEach(cell => {
        const ds = cell.dataset.date;
        cell.querySelectorAll('.calh-mark, .calw').forEach(x => x.remove());
        const h = calhOnDate(hols, ds);
        cell.classList.toggle('calh-day', !!h.length);
        if (h.length) {
            cell.insertAdjacentHTML('beforeend', `<span class="calh-mark${h.some(x => x.memorial) ? ' is-memorial' : ''}" aria-hidden="true"></span>`);
            cell.setAttribute('title', h.map(x => x.name).join(' · '));
        } else cell.removeAttribute('title');
        const w = calwMini(ds, false);
        if (w) cell.insertAdjacentHTML('beforeend', w);
    });
}
// מתחת לכותרת היום שנבחר: מזג האוויר והחגים של היום
async function calxtDecorateDay() {
    const detail = document.getElementById('monthly-calendar-day-detail');
    if (!detail || typeof selectedCalendarDay === 'undefined' || !selectedCalendarDay) return;
    const ds = selectedCalendarDay;
    const [hols] = await Promise.all([calhRange(ds, ds), calwLoad()]);
    detail.querySelectorAll('.calxt-dayinfo').forEach(x => x.remove());
    const w = calwFor(ds);
    if (!hols.length && !w) return;
    const html = `<div class="calxt-dayinfo">${w ? `<span class="calxt-wx-day">${CALW_ICON[w.sky] || '☀️'} <bdi dir="ltr">${w.hi}° / ${w.lo}°</bdi></span>` : ''}${hols.map(h => `<span class="calh-chip${h.memorial ? ' is-memorial' : ''}"><span aria-hidden="true">${h.memorial ? '🕯️' : '🎉'}</span> ${calxtEsc(h.name)}</span>`).join('')}</div>`;
    const title = detail.querySelector('.monthly-calendar-day-title');
    if (title) title.insertAdjacentHTML('afterend', html); else detail.insertAdjacentHTML('afterbegin', html);
}
async function calxtDecorateAlt() {
    const alt = document.getElementById('cal-alt-view');
    if (!alt) return;
    await calwLoad();
    alt.querySelectorAll('.cal-tg-dayhead[data-cal-day]').forEach(b => { b.querySelectorAll('.calw').forEach(x => x.remove()); b.insertAdjacentHTML('beforeend', calwMini(b.dataset.calDay, false)); });
    alt.querySelectorAll('.cal-list-date[data-cal-day]').forEach(b => { b.querySelectorAll('.calw').forEach(x => x.remove()); b.insertAdjacentHTML('beforeend', calwMini(b.dataset.calDay, true)); });
    alt.querySelectorAll('[data-cal-item^="event:hol:"]').forEach(b => b.classList.add('calh-item'));
}
// חג שנוגעים בו: רק השם והתאריך (אין מה לערוך)
function calxtHolidayPop(row) {
    calxtPop(`<h3>${row.icon} ${calxtEsc(row.event_title)}</h3><p class="calxt-muted">${calxtEsc(calxtFmtDate(row.event_date))}</p>${calxtClose()}`);
}

// =====================================================================================================
// 37 אירוע מיומן חיצוני - לקריאה בלבד
// =====================================================================================================
function calxtReadOnlyPop(row) {
    const cal = typeof calxCalOf === 'function' ? calxCalOf(row) : null;
    const time = row.all_day || !row.event_time ? t('calv_allday') : `${row.event_time}${row.end_time ? '–' + row.end_time : ''}`;
    calxtPop(`<h3>${calxtEsc(String(row.event_title || '').replace(/^\d{1,2}:\d{2}\s+/, ''))}</h3>
        <p class="calxt-muted">${calxtEsc(calxtFmtDate(row.event_date))} · <bdi dir="ltr">${calxtEsc(time)}</bdi></p>
        ${row.location ? `<p>📍 ${calxtEsc(row.location)}</p>` : ''}${row.notes ? `<p class="calxt-notes">${calxtEsc(row.notes)}</p>` : ''}
        ${cal ? `<p class="calxt-from" style="--calx-c:${calxtEsc(cal.color)}"><i class="calx-dot" aria-hidden="true"></i>${calxtEsc(t('calxt_sub_from').replace('{name}', cal.name))}</p>` : ''}
        ${calxtClose()}`);
}

// =====================================================================================================
// 32 🎂 ימי הולדת
// =====================================================================================================
let calbList = [];
const CALB_YEARS = 20;
async function calbLoad() {
    if (!supabaseClient || !currentUserId) return [];
    const { data, error } = await supabaseClient.from('birthdays').select('*').eq('user_id', currentUserId).order('month').order('day');
    calbList = error ? [] : (data || []);
    return calbList;
}
function calbDateIn(year, b) { const dim = new Date(year, b.month, 0).getDate(); return `${year}-${String(b.month).padStart(2, '0')}-${String(Math.min(b.day, dim)).padStart(2, '0')}`; }
function calbNext(b) {
    const today = getLocalDateString();
    const y = Number(today.slice(0, 4));
    const ds = calbDateIn(y, b) >= today ? calbDateIn(y, b) : calbDateIn(y + 1, b);
    return { ds, days: calxDaysBetween(today, ds), age: b.year ? Number(ds.slice(0, 4)) - b.year : null };
}
async function calbCalendarId() {
    if (typeof calxLoadCalendars === 'function') await calxLoadCalendars();
    const name = t('calb_cal_name');
    const own = (typeof calxCalendars !== 'undefined' ? calxCalendars : []).filter(c => c.user_id === currentUserId);
    const saved = calxtLs('weekwise_calb_cal_' + currentUserId);
    const hit = own.find(c => c.id === saved) || own.find(c => c.name.trim().toLowerCase() === name.toLowerCase());
    if (hit) { calxtLs('weekwise_calb_cal_' + currentUserId, hit.id); return hit.id; }
    const { data } = await supabaseClient.from('user_calendars').insert({ user_id: currentUserId, name, color: '#f472b6', sort_order: own.length }).select().maybeSingle();
    if (!data) return null;
    calxCalendars.push(data);
    calxtLs('weekwise_calb_cal_' + currentUserId, data.id);
    return data.id;
}
async function calbAdd(name, day, month, year) {
    name = String(name || '').trim().slice(0, 60);
    if (!name || !(day >= 1 && day <= 31) || !(month >= 1 && month <= 12)) { showAppToast(t('calb_missing'), 'error'); return false; }
    if (year && !(year >= 1900 && year <= new Date().getFullYear())) year = null;
    const calId = await calbCalendarId();
    const group = crypto.randomUUID();
    const b = { name, day, month, year: year || null };
    const thisYear = new Date().getFullYear();
    const rows = Array.from({ length: CALB_YEARS }, (_, i) => {
        const yy = thisYear + i;
        const ds = calbDateIn(yy, b);
        const age = b.year ? yy - b.year : null;
        const title = (age && age > 0 ? t('calb_event_age') : t('calb_event')).replace('{name}', name).replace('{n}', age);
        return {
            username: currentUsername, user_id: currentUserId, event_title: title, event_date: ds, event_time: null,
            recurrence_group_id: group, recurrence_original_date: ds, recurrence_original_time: null,
            all_day: true, kind: 'event', icon: '🎂', calendar_id: calId, is_free: true, extra_reminders: [1440],
        };
    });
    const { error } = await supabaseClient.from('calendar_events').insert(rows);
    if (error) { showAppToast(t('error_adding_item') + error.message, 'error'); return false; }
    const { error: e2 } = await supabaseClient.from('birthdays').insert({ user_id: currentUserId, ...b, group_id: group });
    if (e2) { await supabaseClient.from('calendar_events').delete().eq('recurrence_group_id', group).eq('user_id', currentUserId); showAppToast(t('error_adding_item') + e2.message, 'error'); return false; }
    return true;
}
async function calbDelete(b) {
    if (b.group_id) await supabaseClient.from('calendar_events').delete().eq('recurrence_group_id', b.group_id).eq('user_id', currentUserId);
    await supabaseClient.from('birthdays').delete().eq('id', b.id);
}
async function calbOpen() {
    await calbLoad();
    let month = new Date().getMonth() + 1;
    const monthName = m => new Date(2000, m - 1, 1).toLocaleDateString(currentLang, { month: 'short' });
    const listHtml = () => {
        const sorted = calbList.map(b => ({ b, n: calbNext(b) })).sort((x, y) => x.n.days - y.n.days);
        return sorted.length ? sorted.map(({ b, n }) => `<li class="calb-row">
            <span class="calb-ic" aria-hidden="true">🎂</span>
            <span class="calb-main"><b>${calxtEsc(b.name)}</b><small>${calxtEsc(calxtFmtDate(n.ds, { day: 'numeric', month: 'long' }))} · ${calxtEsc(n.days === 0 ? t('calv_rel_today') : n.days === 1 ? t('calv_rel_tomorrow') : t('calb_in_days').replace('{n}', n.days))}${n.age ? ` · ${calxtEsc(t('calb_turns').replace('{n}', n.age))}` : ''}</small></span>
            <button type="button" class="calb-del" data-calb-del="${calxtEsc(b.id)}" aria-label="${calxtEsc(t('delete_btn'))}">${typeof BIN_SVG !== 'undefined' ? BIN_SVG : '✕'}</button></li>`).join('')
            : `<li class="calxt-muted calb-empty">${calxtEsc(t('calb_empty'))}</li>`;
    };
    const pop = calxtPop(`<h3>🎂 ${calxtEsc(t('calb_title'))}</h3>
        <ul class="calb-list" id="calb-list">${listHtml()}</ul>
        <div class="calb-form">
            <span class="cal-set-label">${calxtEsc(t('calb_add'))}</span>
            <input type="text" id="calb-name" maxlength="60" placeholder="${calxtEsc(t('calb_name_ph'))}" aria-label="${calxtEsc(t('calb_name_ph'))}">
            <div class="calb-months" role="radiogroup" aria-label="${calxtEsc(t('calb_month'))}">${Array.from({ length: 12 }, (_, i) => `<button type="button" class="cal-chip${i + 1 === month ? ' on' : ''}" data-calb-month="${i + 1}" role="radio" aria-checked="${i + 1 === month}">${calxtEsc(monthName(i + 1))}</button>`).join('')}</div>
            <div class="calb-nums">
                <label><span>${calxtEsc(t('calb_day'))}</span><input type="number" id="calb-day" min="1" max="31" inputmode="numeric"></label>
                <label><span>${calxtEsc(t('calb_year'))}</span><input type="number" id="calb-year" min="1900" max="${new Date().getFullYear()}" inputmode="numeric" placeholder="${calxtEsc(t('calb_year_ph'))}"></label>
            </div>
            <button type="button" class="btn-primary" id="calb-save">${calxtEsc(t('calb_save'))}</button>
        </div>
        ${calxtClose()}`, 'is-tall');
    pop.addEventListener('click', async e => {
        const mb = e.target.closest('[data-calb-month]');
        if (mb) { month = Number(mb.dataset.calbMonth); pop.querySelectorAll('[data-calb-month]').forEach(x => { const on = x === mb; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); }); return; }
        const del = e.target.closest('[data-calb-del]');
        if (del) {
            const b = calbList.find(x => x.id === del.dataset.calbDel);
            if (!b) return;
            pop.remove();
            showDangerConfirm(t('calb_title'), t('calb_delete_q').replace('{name}', b.name), async () => { await calbDelete(b); calRefreshAll(); calbOpen(); }, t('delete_btn'));
            return;
        }
        if (e.target.closest('#calb-save')) {
            const btn = pop.querySelector('#calb-save');
            btn.disabled = true;
            const ok = await calbAdd(pop.querySelector('#calb-name').value, parseInt(pop.querySelector('#calb-day').value, 10), month, parseInt(pop.querySelector('#calb-year').value, 10) || null);
            btn.disabled = false;
            if (!ok) return;
            showAppToast(t('calb_added'));
            await calbLoad();
            pop.querySelector('#calb-list').innerHTML = listHtml();
            pop.querySelector('#calb-name').value = ''; pop.querySelector('#calb-day').value = ''; pop.querySelector('#calb-year').value = '';
            calRefreshAll();
        }
    });
}

// =====================================================================================================
// 36 / 37 קבצי יומן (.ics): קריאה, פריסת חזרות (RRULE), כתיבה
// =====================================================================================================
function calxtTzOffset(tz, utcMs) {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(utcMs));
    const g = k => Number((p.find(x => x.type === k) || {}).value);
    return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour') % 24, g('minute'), g('second')) - utcMs;
}
// ערך של DTSTART / DTEND → { date: 'YYYY-MM-DD', time: 'HH:MM' | null } בזמן המקומי של המכשיר
function calxtIcsTime(value, params) {
    const m = String(value || '').match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/);
    if (!m) return null;
    const [, y, mo, d, hh, mi, , z] = m;
    if (!hh || /VALUE=DATE(?!-)/i.test(params || '')) return { date: `${y}-${mo}-${d}`, time: null };
    let local;
    if (z) local = new Date(Date.UTC(+y, +mo - 1, +d, +hh, +mi));
    else {
        const tz = ((params || '').match(/TZID=("?)([^";:]+)\1/i) || [])[2];
        let ok = false;
        if (tz) {
            try {
                const guess = Date.UTC(+y, +mo - 1, +d, +hh, +mi);
                let utc = guess - calxtTzOffset(tz, guess);
                const off2 = calxtTzOffset(tz, utc);
                utc = guess - off2;
                local = new Date(utc); ok = true;
            } catch { ok = false; }
        }
        if (!ok) local = new Date(+y, +mo - 1, +d, +hh, +mi);
    }
    const pad = n => String(n).padStart(2, '0');
    return { date: getLocalDateString(local), time: `${pad(local.getHours())}:${pad(local.getMinutes())}` };
}
const calxtUnesc = s => String(s || '').replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1').trim();
function calxtParseIcs(text) {
    const lines = String(text || '').replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
    const events = [];
    let cur = null, calName = '';
    for (const line of lines) {
        if (/^BEGIN:VEVENT/i.test(line)) { cur = { exdates: new Set() }; continue; }
        if (/^END:VEVENT/i.test(line)) { if (cur && cur.start && !/CANCELLED/i.test(cur.status || '')) events.push(cur); cur = null; continue; }
        const idx = line.indexOf(':');
        if (idx < 0) continue;
        const head = line.slice(0, idx), value = line.slice(idx + 1);
        const name = head.split(';')[0].toUpperCase(), params = head.slice(name.length);
        if (!cur) { if (name === 'X-WR-CALNAME') calName = calxtUnesc(value); continue; }
        if (name === 'UID') cur.uid = value.trim().slice(0, 200);
        else if (name === 'SUMMARY') cur.title = calxtUnesc(value);
        else if (name === 'LOCATION') cur.location = calxtUnesc(value);
        else if (name === 'DESCRIPTION') cur.notes = calxtUnesc(value);
        else if (name === 'STATUS') cur.status = value;
        else if (name === 'TRANSP') cur.free = /TRANSPARENT/i.test(value);
        else if (name === 'DTSTART') { cur.start = calxtIcsTime(value, params); cur.allDay = !!cur.start && !cur.start.time; }
        else if (name === 'DTEND') cur.end = calxtIcsTime(value, params);
        else if (name === 'DURATION') cur.duration = value;
        else if (name === 'RRULE') cur.rrule = value;
        else if (name === 'EXDATE') value.split(',').forEach(v => { const x = calxtIcsTime(v, params); if (x) cur.exdates.add(x.date); });
        else if (name === 'RECURRENCE-ID') cur.recurId = calxtIcsTime(value, params);
    }
    return { events, name: calName };
}
const CALXT_WD = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
// תאריכי ההופעות של אירוע חוזר בתוך החלון (עד 500)
function calxtExpand(ev, winStart, winEnd) {
    const start = ev.start.date;
    if (!ev.rrule) return start >= winStart && start <= winEnd ? [start] : (ev.end && ev.end.date >= winStart && start <= winEnd ? [start] : []);
    const r = {};
    ev.rrule.split(';').forEach(p => { const [k, v] = p.split('='); r[k.toUpperCase()] = v; });
    const freq = r.FREQ, step = Math.max(1, parseInt(r.INTERVAL, 10) || 1);
    const count = parseInt(r.COUNT, 10) || 0;
    const until = r.UNTIL ? (calxtIcsTime(r.UNTIL, '') || {}).date : null;
    const last = until && until < winEnd ? until : winEnd;
    const byday = (r.BYDAY || '').split(',').filter(Boolean).map(x => { const mm = x.match(/^([+-]?\d+)?([A-Z]{2})$/); return mm ? { n: mm[1] ? Number(mm[1]) : 0, wd: CALXT_WD[mm[2]] } : null; }).filter(Boolean);
    const bymd = (r.BYMONTHDAY || '').split(',').map(Number).filter(Boolean);
    const out = [];
    let made = 0;
    const take = ds => {
        if (ds < start) return true;
        made++;
        if (count && made > count) return false;
        if (ds > last) return false;
        if (ds >= winStart && !ev.exdates.has(ds)) out.push(ds);
        return out.length < 500;
    };
    const [sy, sm, sd] = start.split('-').map(Number);
    const ymd = (y, m, d) => getLocalDateString(new Date(y, m - 1, d));
    const dim = (y, m) => new Date(y, m, 0).getDate();
    let guard = 0;
    if (freq === 'DAILY') {
        for (let ds = start; guard++ < 4000; ds = addDaysToDateStr(ds, step)) if (!take(ds)) break;
    } else if (freq === 'WEEKLY') {
        const days = byday.length ? byday.map(b => b.wd).sort((a, b) => a - b) : [new Date(sy, sm - 1, sd).getDay()];
        const ws = addDaysToDateStr(start, -new Date(sy, sm - 1, sd).getDay());
        outer: for (let w = 0; guard++ < 2000; w += step) {
            for (const d of days) { const ds = addDaysToDateStr(ws, w * 7 + d); if (!take(ds)) break outer; }
            if (addDaysToDateStr(ws, w * 7) > last) break;
        }
    } else if (freq === 'MONTHLY') {
        outer2: for (let k = 0; guard++ < 1200; k += step) {
            const base = new Date(sy, sm - 1 + k, 1);
            const y = base.getFullYear(), m = base.getMonth() + 1;
            if (ymd(y, m, 1) > last) break;
            let list = [];
            if (byday.length) byday.forEach(b => {
                if (!b.n) { for (let d = 1; d <= dim(y, m); d++) if (new Date(y, m - 1, d).getDay() === b.wd) list.push(d); return; }
                if (b.n > 0) { let d = 1; while (new Date(y, m - 1, d).getDay() !== b.wd) d++; d += (b.n - 1) * 7; if (d <= dim(y, m)) list.push(d); }
                else { let d = dim(y, m); while (new Date(y, m - 1, d).getDay() !== b.wd) d--; d += (b.n + 1) * 7; if (d >= 1) list.push(d); }
            });
            else if (bymd.length) list = bymd.map(d => (d < 0 ? dim(y, m) + d + 1 : d)).filter(d => d >= 1 && d <= dim(y, m));
            else list = [Math.min(sd, dim(y, m))];
            for (const d of list.sort((a, b) => a - b)) if (!take(ymd(y, m, d))) break outer2;
        }
    } else if (freq === 'YEARLY') {
        for (let k = 0; guard++ < 200; k += step) {
            const y = sy + k;
            if (ymd(y, 1, 1) > last) break;
            if (!take(ymd(y, sm, Math.min(sd, dim(y, sm))))) break;
        }
    } else if (start >= winStart && start <= winEnd) out.push(start);
    return out;
}
// אירועי הקובץ → שורות ל-calendar_events בחלון התאריכים (חזרות נפרסות; מופע ששונה בקובץ מחליף את המקורי)
function calxtIcsRows(parsed, winStart, winEnd, extra) {
    const overrides = new Map();
    parsed.events.filter(e => e.recurId).forEach(e => overrides.set(`${e.uid}|${e.recurId.date}`, e));
    const rows = [];
    for (const ev of parsed.events) {
        if (ev.recurId) continue;
        const span = ev.end ? Math.max(0, calxDaysBetween(ev.start.date, ev.end.date) - (ev.allDay ? 1 : 0)) : 0;
        for (const ds of calxtExpand(ev, winStart, winEnd)) {
            const o = overrides.get(`${ev.uid}|${ds}`) || null;
            const e = o || ev;
            const date = o ? o.start.date : ds;
            const sp = o ? (o.end ? Math.max(0, calxDaysBetween(o.start.date, o.end.date) - (o.allDay ? 1 : 0)) : 0) : span;
            const time = e.allDay ? null : e.start.time;
            const endTime = !e.allDay && e.end && e.end.date === e.start.date ? e.end.time : null;
            rows.push({
                event_title: String(e.title || '').trim().slice(0, 300) || '•', event_date: date, event_time: time, end_time: endTime,
                end_date: sp > 0 ? addDaysToDateStr(date, sp) : null, all_day: !!e.allDay || sp > 0 && !time, kind: 'event',
                location: e.location ? e.location.slice(0, 500) : null, notes: e.notes ? e.notes.slice(0, 2000) : null,
                is_free: !!e.free, external_uid: `${(ev.uid || '').slice(0, 200)}|${ds}`.slice(0, 300), ...extra,
            });
            if (rows.length >= 3000) return rows;
        }
    }
    return rows;
}
// כתיבה (ייצוא): השעות "צפות" - אותה שעה על השעון בכל מכשיר, כמו באפליקציה
function calxtIcsText(events, name) {
    const esc = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
    const enc = new TextEncoder();
    const fold = line => { if (enc.encode(line).length <= 74) return line; const out = []; let cur = '', n = 0; for (const ch of line) { const b = enc.encode(ch).length; if (n + b > 73) { out.push(cur); cur = ''; n = 0; } cur += ch; n += b; } out.push(cur); return out.join('\r\n '); };
    const ymd = d => d.replace(/-/g, '');
    const pad = n => String(n).padStart(2, '0');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//NOT10.ai//Calendar//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${esc(name)}`];
    events.forEach(e => {
        const title = String(e.event_title || '').replace(/^\d{1,2}:\d{2}\s+/, '').trim() || '•';
        const tm = String(e.event_time || '').match(/^(\d{1,2}):(\d{2})/);
        L.push('BEGIN:VEVENT', `UID:${e.id}@not10.ai`, `DTSTAMP:${stamp}`, `SUMMARY:${esc(title)}`);
        if (e.all_day || !tm) {
            const lastDay = e.end_date && e.end_date > e.event_date ? e.end_date : e.event_date;
            L.push(`DTSTART;VALUE=DATE:${ymd(e.event_date)}`, `DTEND;VALUE=DATE:${ymd(addDaysToDateStr(lastDay, 1))}`);
        } else {
            const sMin = Number(tm[1]) * 60 + Number(tm[2]);
            const et = String(e.end_time || '').match(/^(\d{1,2}):(\d{2})/);
            let eMin = et ? Number(et[1]) * 60 + Number(et[2]) : sMin + 60;
            let eDate = e.end_date && e.end_date > e.event_date ? e.end_date : e.event_date;
            if (eDate === e.event_date && eMin <= sMin) eMin = sMin + 60;
            if (eMin >= 1440) { eDate = addDaysToDateStr(eDate, 1); eMin -= 1440; }
            L.push(`DTSTART:${ymd(e.event_date)}T${pad(Math.floor(sMin / 60))}${pad(sMin % 60)}00`, `DTEND:${ymd(eDate)}T${pad(Math.floor(eMin / 60))}${pad(eMin % 60)}00`);
        }
        if (e.location) L.push(`LOCATION:${esc(e.location)}`);
        if (e.notes) L.push(`DESCRIPTION:${esc(e.notes)}`);
        if (e.is_free) L.push('TRANSP:TRANSPARENT');
        L.push('END:VEVENT');
    });
    L.push('END:VCALENDAR');
    return L.map(fold).join('\r\n') + '\r\n';
}

// ---------- 36 ייצוא ----------
async function calxtExport() {
    if (!supabaseClient || !currentUserId) return;
    const rows = [];
    for (let from = 0; from < 20000; from += 1000) {
        const { data, error } = await supabaseClient.from('calendar_events').select('*').eq('user_id', currentUserId)
            .not('source', 'in', '(today_celebrated,daily_focus,daily_focus_dismissed,ics_sub)').order('event_date').range(from, from + 999);
        if (error) break;
        rows.push(...(data || []));
        if (!data || data.length < 1000) break;
    }
    if (!rows.length) { showAppToast(t('calxt_export_empty'), 'error'); return; }
    const file = new File([calxtIcsText(rows, 'NOT10')], 'not10-calendar.ics', { type: 'text/calendar' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'NOT10' }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url; a.download = file.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showAppToast(t('calxt_export_done').replace('{n}', rows.length));
}

// ---------- 36 ייבוא ----------
function calxtPickImport() {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.ics,text/calendar';
    inp.onchange = async () => {
        const f = inp.files && inp.files[0];
        if (!f) return;
        if (f.size > 5 * 1024 * 1024) { showAppToast(t('calxt_file_big'), 'error'); return; }
        const parsed = calxtParseIcs(await f.text());
        const today = getLocalDateString();
        const rows = calxtIcsRows(parsed, addDaysToDateStr(today, -365), addDaysToDateStr(today, 730), {});
        if (!rows.length) { showAppToast(t('calxt_import_none'), 'error'); return; }
        calxtImportPreview(rows, parsed.name || f.name.replace(/\.ics$/i, ''));
    };
    inp.click();
}
function calxtImportPreview(rows, name) {
    if (typeof calxLoadCalendars === 'function') calxLoadCalendars();
    let calId = '';
    const own = (typeof calxCalendars !== 'undefined' ? calxCalendars : []).filter(c => c.user_id === currentUserId && !c.source_url);
    const pop = calxtPop(`<h3>${calxtEsc(t('calxt_import_title'))}</h3>
        <p>${calxtEsc(t('calxt_import_found').replace('{n}', rows.length))}</p>
        ${own.length ? `<span class="cal-set-label">${calxtEsc(t('calxt_import_to'))}</span><div class="calx-row">${[{ id: '', name: t('calxt_no_calendar'), color: '' }, ...own].map(c => `<button type="button" class="calx-chip${c.id === calId ? ' on' : ''}" data-calxt-imcal="${calxtEsc(c.id)}"${c.color ? ` style="--calx-c:${calxtEsc(c.color)}"` : ''}>${c.color ? '<i class="calx-dot" aria-hidden="true"></i>' : ''}${calxtEsc(c.name)}</button>`).join('')}</div>` : ''}
        <button type="button" class="btn-primary" id="calxt-import-go">${calxtEsc(t('calxt_import_go'))}</button>
        ${calxtClose()}`);
    pop.addEventListener('click', async e => {
        const c = e.target.closest('[data-calxt-imcal]');
        if (c) { calId = c.dataset.calxtImcal; pop.querySelectorAll('[data-calxt-imcal]').forEach(x => x.classList.toggle('on', x === c)); return; }
        if (!e.target.closest('#calxt-import-go')) return;
        const btn = pop.querySelector('#calxt-import-go');
        btn.disabled = true;
        // מה שכבר יובא פעם (אותו מזהה מהקובץ) או זהה (כותרת + תאריך + שעה) - לא נכנס שוב
        const dates = rows.map(r => r.event_date).sort();
        const { data: have } = await supabaseClient.from('calendar_events').select('event_title, event_date, event_time, external_uid').eq('user_id', currentUserId).gte('event_date', dates[0]).lte('event_date', dates[dates.length - 1]).limit(10000);
        const uids = new Set((have || []).map(h => h.external_uid).filter(Boolean));
        const sig = new Set((have || []).map(h => `${h.event_title}|${h.event_date}|${h.event_time || ''}`));
        const fresh = rows.filter(r => !uids.has(r.external_uid) && !sig.has(`${r.event_title}|${r.event_date}|${r.event_time || ''}`))
            .map(r => ({ ...r, user_id: currentUserId, username: currentUsername, calendar_id: calId || null }));
        let added = 0;
        for (let i = 0; i < fresh.length; i += 400) {
            const { error } = await supabaseClient.from('calendar_events').insert(fresh.slice(i, i + 400));
            if (error) { showAppToast(t('error_adding_item') + error.message, 'error'); break; }
            added += Math.min(400, fresh.length - i);
        }
        pop.remove();
        showAppToast(t('calxt_import_done').replace('{n}', added));
        calRefreshAll();
    });
}

// ---------- 37 מנוי ליומן חיצוני בקישור ----------
const calxtSyncing = new Set();
async function calxtSyncSub(cal, quiet) {
    if (!cal || !cal.source_url || calxtSyncing.has(cal.id)) return false;
    calxtSyncing.add(cal.id);
    try {
        const out = await calxtCall('ics', { url: cal.source_url });
        if (!out || !out.text) { if (!quiet) showAppToast(t('calxt_sub_failed'), 'error'); return false; }
        const today = getLocalDateString();
        const rows = calxtIcsRows(calxtParseIcs(out.text), addDaysToDateStr(today, -30), addDaysToDateStr(today, 365),
            { user_id: currentUserId, username: currentUsername, calendar_id: cal.id, source: 'ics_sub' });
        await supabaseClient.from('calendar_events').delete().eq('user_id', currentUserId).eq('calendar_id', cal.id).eq('source', 'ics_sub');
        for (let i = 0; i < rows.length; i += 400) await supabaseClient.from('calendar_events').insert(rows.slice(i, i + 400));
        cal.last_synced_at = new Date().toISOString();
        await supabaseClient.from('user_calendars').update({ last_synced_at: cal.last_synced_at }).eq('id', cal.id);
        if (!quiet) showAppToast(t('calxt_sub_synced').replace('{n}', rows.length));
        return true;
    } finally { calxtSyncing.delete(cal.id); }
}
// מתעדכן לבד: כשהיומן נטען ועברו 6 שעות מהעדכון האחרון
let calxtSubChecked = false;
async function calxtAutoSync() {
    if (calxtSubChecked || typeof calxCalendars === 'undefined') return;
    calxtSubChecked = true;
    const due = calxCalendars.filter(c => c.source_url && c.user_id === currentUserId && (!c.last_synced_at || Date.now() - Date.parse(c.last_synced_at) > 6 * 3600000));
    let any = false;
    for (const c of due) any = (await calxtSyncSub(c, true)) || any;
    if (any) calRefreshAll();
}
function calxtOpenSubscribe() {
    const pop = calxtPop(`<h3>${calxtEsc(t('calxt_sub_title'))}</h3>
        <input type="url" id="calxt-sub-url" inputmode="url" placeholder="${calxtEsc(t('calxt_sub_url_ph'))}" aria-label="${calxtEsc(t('calxt_sub_url_ph'))}" dir="ltr">
        <input type="text" id="calxt-sub-name" maxlength="60" placeholder="${calxtEsc(t('calxt_sub_name_ph'))}" aria-label="${calxtEsc(t('calxt_sub_name_ph'))}">
        <button type="button" class="btn-primary" id="calxt-sub-go">${calxtEsc(t('calxt_sub_go'))}</button>
        ${calxtClose()}`);
    pop.querySelector('#calxt-sub-go').addEventListener('click', async () => {
        const url = pop.querySelector('#calxt-sub-url').value.trim();
        if (!/^(https?|webcals?):\/\/\S+$/i.test(url)) { showAppToast(t('calxt_sub_bad_url'), 'error'); return; }
        const btn = pop.querySelector('#calxt-sub-go');
        btn.disabled = true;
        const test = await calxtCall('ics', { url });
        if (!test || !test.text) { btn.disabled = false; showAppToast(t(test && test.error === 'too_big' ? 'calxt_file_big' : 'calxt_sub_failed'), 'error'); return; }
        const parsed = calxtParseIcs(test.text);
        const name = (pop.querySelector('#calxt-sub-name').value.trim() || parsed.name || t('calxt_sub_default')).slice(0, 60);
        await calxLoadCalendars();
        const { data: cal, error } = await supabaseClient.from('user_calendars').insert({ user_id: currentUserId, name, color: CALX_COLORS[calxCalendars.length % CALX_COLORS.length], sort_order: calxCalendars.length, source_url: url.slice(0, 2000) }).select().maybeSingle();
        if (error || !cal) { btn.disabled = false; showAppToast(t('error_adding_item') + (error ? error.message : ''), 'error'); return; }
        calxCalendars.push(cal);
        await calxtSyncSub(cal, false);
        pop.remove();
        calRefreshAll();
        if (document.getElementById('modal-calx-cals')?.classList.contains('open')) calxRenderCalendars();
    });
}

// ---------- 38 קישור ל-Apple Calendar / Outlook ----------
async function calxtOpenFeed() {
    if (!supabaseClient || !currentUserId) return;
    const { data } = await supabaseClient.from('calendar_feeds').select('token').eq('user_id', currentUserId).maybeSingle();
    const draw = token => {
        const https = token ? `${CALXT_PUBLIC()}?feed=${token}` : '';
        const webcal = https.replace(/^https:/, 'webcal:');
        const pop = calxtPop(`<h3>${calxtEsc(t('calxt_feed_title'))}</h3>
            ${token ? `<input type="text" readonly class="calxt-link" value="${calxtEsc(https)}" aria-label="${calxtEsc(t('calxt_feed_title'))}" dir="ltr">
                <div class="calx-row calxt-actions">
                    <button type="button" class="calx-chip" data-feed="copy">${calxtEsc(t('calxt_copy'))}</button>
                    <a class="calx-chip" href="${calxtEsc(webcal)}">${calxtEsc(t('calxt_feed_open'))}</a>
                    <button type="button" class="calx-chip" data-feed="new">${calxtEsc(t('calxt_feed_new'))}</button>
                    <button type="button" class="calx-chip" data-feed="off">${calxtEsc(t('calxt_feed_off'))}</button>
                </div>
                <p class="calxt-muted">${calxtEsc(t('calxt_feed_note'))}</p>`
                : `<button type="button" class="btn-primary" data-feed="make">${calxtEsc(t('calxt_feed_make'))}</button>`}
            ${calxtClose()}`);
        pop.addEventListener('click', async e => {
            const b = e.target.closest('[data-feed]');
            if (!b) return;
            const a = b.dataset.feed;
            if (a === 'copy') { const inp = pop.querySelector('.calxt-link'); try { await navigator.clipboard.writeText(inp.value); showAppToast(t('calxt_copied')); } catch { inp.select(); } return; }
            if (a === 'off') { await supabaseClient.from('calendar_feeds').delete().eq('user_id', currentUserId); pop.remove(); showAppToast(t('calxt_feed_stopped')); return; }
            const tok = calxtToken(32);
            if (a === 'new') await supabaseClient.from('calendar_feeds').delete().eq('user_id', currentUserId);
            const { error } = await supabaseClient.from('calendar_feeds').insert({ user_id: currentUserId, token: tok });
            if (error) { showAppToast(t('error_adding_item') + error.message, 'error'); return; }
            draw(tok);
        });
    };
    draw(data && data.token);
}

// =====================================================================================================
// 35 👨‍👩‍👧 יומן משותף
// =====================================================================================================
let calxtShared = { ids: [], members: [], loaded: false };
function calxtSharingOn() { return calxtShared.ids.length > 0; }
async function calxtLoadShared() {
    if (!supabaseClient || !currentUserId) return;
    const { data, error } = await supabaseClient.from('calendar_members').select('calendar_id, user_id, display_name');
    const before = calxtShared.ids.join(',');
    calxtShared = { ids: error ? [] : [...new Set((data || []).map(m => m.calendar_id))], members: error ? [] : (data || []), loaded: true };
    // הפעם הראשונה שמתגלה יומן משותף - מציירים שוב עם האירועים שלו
    if (calxtShared.ids.join(',') !== before && typeof calRefreshAll === 'function') calRefreshAll();
}
// נקרא מ-calxLoadCalendars: יומן ששיתפו איתי - ההסתרה שלו נשמרת במכשיר (אין הרשאה לשנות את היומן של מי ששיתף)
function calxtAfterCalendars() {
    const hidden = new Set(calxtLs('weekwise_calxt_hidden_' + currentUserId) || []);
    (typeof calxCalendars !== 'undefined' ? calxCalendars : []).forEach(c => { if (c.user_id !== currentUserId) c.is_visible = !hidden.has(c.id); });
    if (!calxtShared.loaded) calxtLoadShared();
    setTimeout(calxtAutoSync, 1500);
}
function calxtRememberShared(id) {
    const c = calxCalendars.find(x => x.id === id);
    if (!c || c.user_id === currentUserId) return;
    const hidden = new Set(calxtLs('weekwise_calxt_hidden_' + currentUserId) || []);
    // נקרא לפני ההחלפה של המצב בלחיצה - המצב החדש הפוך מהנוכחי
    if (c.is_visible === false) hidden.delete(id); else hidden.add(id);
    calxtLs('weekwise_calxt_hidden_' + currentUserId, [...hidden]);
}
document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-calx-eye], [data-calx-filter]');
    if (b) calxtRememberShared(b.dataset.calxEye || b.dataset.calxFilter);
}, true);
async function calxtOpenShare(calId) {
    const cal = calxCalendars.find(c => c.id === calId);
    if (!cal) return;
    const [{ data: link }] = await Promise.all([supabaseClient.from('calendar_share_links').select('token').eq('calendar_id', calId).maybeSingle(), calxtLoadShared()]);
    const members = calxtShared.members.filter(m => m.calendar_id === calId && m.user_id !== currentUserId);
    const pop = calxtPop(`<h3 style="--calx-c:${calxtEsc(cal.color)}"><i class="calx-dot" aria-hidden="true"></i> ${calxtEsc(t('calsh_title').replace('{name}', cal.name))}</h3>
        <span class="cal-set-label">${calxtEsc(t('calsh_members'))}</span>
        <ul class="calsh-members">${members.length ? members.map(m => `<li><span>${calxtEsc(m.display_name || t('calsh_member'))}</span><button type="button" class="calb-del" data-calsh-remove="${calxtEsc(m.user_id)}" aria-label="${calxtEsc(t('calsh_remove'))}">✕</button></li>`).join('') : `<li class="calxt-muted">${calxtEsc(t('calsh_none'))}</li>`}</ul>
        <button type="button" class="btn-primary" data-calsh="share">${calxtEsc(t('calsh_invite'))}</button>
        ${link ? `<button type="button" class="btn-clear-specific" data-calsh="stop">${calxtEsc(t('calsh_stop_link'))}</button>` : ''}
        ${calxtClose()}`);
    pop.addEventListener('click', async e => {
        const rm = e.target.closest('[data-calsh-remove]');
        if (rm) { await supabaseClient.from('calendar_members').delete().eq('calendar_id', calId).eq('user_id', rm.dataset.calshRemove); await calxtLoadShared(); calxtOpenShare(calId); return; }
        const b = e.target.closest('[data-calsh]');
        if (!b) return;
        if (b.dataset.calsh === 'stop') { await supabaseClient.from('calendar_share_links').delete().eq('calendar_id', calId); pop.remove(); showAppToast(t('calsh_link_stopped')); return; }
        let token = link && link.token;
        if (!token) {
            token = calxtToken(32);
            const { error } = await supabaseClient.from('calendar_share_links').insert({ calendar_id: calId, owner_id: currentUserId, token });
            if (error) { showAppToast(t('error_adding_item') + error.message, 'error'); return; }
        }
        pop.remove();
        const text = `📅 ${typeof shareBold === 'function' ? shareBold(cal.name) : cal.name}\n${t('calsh_share_text')}\n${CALXT_APP}?joincal=${token}`;
        if (typeof openSharePicker === 'function') openSharePicker(text, { subject: cal.name, footer: 'link' });
    });
}
async function calxtLeave(calId) {
    const cal = calxCalendars.find(c => c.id === calId);
    if (!cal) return;
    document.getElementById('modal-calx-cals')?.classList.remove('open');
    showDangerConfirm(t('calsh_leave'), t('calsh_leave_q').replace('{name}', cal.name), async () => {
        await supabaseClient.from('calendar_members').delete().eq('calendar_id', calId).eq('user_id', currentUserId);
        await calxLoadCalendars(true);
        await calxtLoadShared();
        calxRenderFilter();
        calRefreshAll();
    }, t('calsh_leave'));
}
// קישור הצטרפות (?joincal=…) - נשמר עד שיש משתמש מחובר, ואז שואלים אם להצטרף
const CALXT_JOIN_KEY = 'weekwise_joincal';
(function calxtCatchJoin() {
    try {
        const p = new URLSearchParams(location.search);
        const tok = p.get('joincal');
        if (tok && /^[A-Za-z0-9_-]{24,64}$/.test(tok)) {
            sessionStorage.setItem(CALXT_JOIN_KEY, tok);
            p.delete('joincal');
            history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : '') + location.hash);
        }
    } catch {}
})();
let calxtJoinTries = 0;
const calxtJoinTimer = setInterval(async () => {
    let tok = null;
    try { tok = sessionStorage.getItem(CALXT_JOIN_KEY); } catch {}
    if (!tok || ++calxtJoinTries > 240) { clearInterval(calxtJoinTimer); return; }
    if (typeof supabaseClient === 'undefined' || !supabaseClient || typeof currentUserId === 'undefined' || !currentUserId) return;
    clearInterval(calxtJoinTimer);
    try { sessionStorage.removeItem(CALXT_JOIN_KEY); } catch {}
    const peek = await calxtCall('cal_peek', { token: tok });
    if (!peek || !peek.name) { showAppToast(t('calsh_link_dead'), 'error'); return; }
    if (peek.own) { showAppToast(t('calsh_own')); return; }
    const pop = calxtPop(`<h3 style="--calx-c:${calxtEsc(peek.color || '#a78bfa')}"><i class="calx-dot" aria-hidden="true"></i> ${calxtEsc(t('calsh_join_q').replace('{name}', peek.name))}</h3>
        <input type="text" id="calsh-myname" maxlength="60" value="${calxtEsc(currentUsername || '')}" placeholder="${calxtEsc(t('calsh_myname_ph'))}" aria-label="${calxtEsc(t('calsh_myname_ph'))}">
        <button type="button" class="btn-primary" id="calsh-join">${calxtEsc(t('calsh_join'))}</button>
        ${calxtClose()}`);
    pop.querySelector('#calsh-join').addEventListener('click', async () => {
        const out = await calxtCall('cal_join', { token: tok, name: pop.querySelector('#calsh-myname').value });
        pop.remove();
        if (!out || !out.calendar_id) { showAppToast(t(out && out.error === 'full' ? 'calsh_full' : 'calsh_link_dead'), 'error'); return; }
        showAppToast(t('calsh_joined').replace('{name}', out.name));
        if (typeof calxLoadCalendars === 'function') await calxLoadCalendars(true);
        await calxtLoadShared();
        if (typeof calxRenderFilter === 'function') calxRenderFilter();
        calRefreshAll();
    });
}, 500);

// בניהול היומנים: 👥 שיתוף ליומן שלי, "לעזוב" ליומן ששיתפו איתי, ↻ ליומן בקישור, ו"מנוי ליומן בקישור"
function calxtDecorateCalendars() {
    const box = document.getElementById('calx-cals-body');
    if (!box) return;
    box.querySelectorAll('.calx-cal-row').forEach(row => {
        const id = (row.querySelector('[data-calx-name]') || {}).dataset?.calxName;
        const cal = id && calxCalendars.find(c => c.id === id);
        if (!cal || row.querySelector('.calxt-row-act')) return;
        const own = cal.user_id === currentUserId;
        const del = row.querySelector('[data-calx-del]');
        if (!own) {
            row.querySelector('[data-calx-name]').readOnly = true;
            row.querySelector('[data-calx-swatch]')?.setAttribute('disabled', '');
            if (del) del.outerHTML = `<button type="button" class="calxt-row-act calxt-leave" data-calxt-leave="${calxtEsc(id)}">${calxtEsc(t('calsh_leave'))}</button>`;
            row.classList.add('is-shared-in');
            return;
        }
        const n = calxtShared.members.filter(m => m.calendar_id === id && m.user_id !== currentUserId).length;
        const btn = cal.source_url
            ? `<button type="button" class="calxt-row-act" data-calxt-sync="${calxtEsc(id)}" aria-label="${calxtEsc(t('calxt_sub_refresh'))}" title="${calxtEsc(t('calxt_sub_refresh'))}">↻</button>`
            : `<button type="button" class="calxt-row-act${n ? ' is-on' : ''}" data-calxt-share="${calxtEsc(id)}" aria-label="${calxtEsc(t('calsh_btn'))}" title="${calxtEsc(t('calsh_btn'))}">${CALXT_PEOPLE_SVG}${n ? `<b>${n}</b>` : ''}</button>`;
        del?.insertAdjacentHTML('beforebegin', btn);
    });
    if (!box.querySelector('#calxt-sub-open')) box.insertAdjacentHTML('beforeend', `<button type="button" class="calx-cals-open calxt-sub-open" id="calxt-sub-open"><span aria-hidden="true">🔗</span><span>${calxtEsc(t('calxt_sub_title'))}</span><span aria-hidden="true">›</span></button>`);
}
const CALXT_PEOPLE_SVG = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2c2.6.2 4.6 1.8 5.1 4.6"/></svg>';
document.addEventListener('click', e => {
    const sh = e.target.closest && e.target.closest('[data-calxt-share]');
    if (sh) { calxtOpenShare(sh.dataset.calxtShare); return; }
    const lv = e.target.closest && e.target.closest('[data-calxt-leave]');
    if (lv) { calxtLeave(lv.dataset.calxtLeave); return; }
    const sy = e.target.closest && e.target.closest('[data-calxt-sync]');
    if (sy) { const c = calxCalendars.find(x => x.id === sy.dataset.calxtSync); sy.disabled = true; calxtSyncSub(c, false).then(ok => { sy.disabled = false; if (ok) calRefreshAll(); }); return; }
    if (e.target.closest && e.target.closest('#calxt-sub-open')) calxtOpenSubscribe();
});

// =====================================================================================================
// 34 👥 הזמנת אנשים לאירוע (בחלון האירוע, רק לאירוע שלי שכבר נשמר)
// =====================================================================================================
const CALXT_RSVP_ICON = { yes: '✓', maybe: '?', no: '✕' };
async function calxtRenderInvite(row) {
    const box = document.getElementById('calxt-invite');
    if (!box) return;
    const ok = row && row.id && row.user_id === currentUserId && !['ics_sub', 'holiday'].includes(row.source) && calendarKindOf(row) !== 'task';
    box.classList.toggle('hidden', !ok);
    if (!ok) { box.innerHTML = ''; return; }
    box.innerHTML = `<button type="button" class="calxt-invite-btn" data-inv="share">${CALXT_PEOPLE_SVG}<span>${calxtEsc(t('inv_btn'))}</span></button>`;
    const { data: inv } = await supabaseClient.from('event_invites').select('id, token').eq('event_id', row.id).maybeSingle();
    let rsvps = [];
    if (inv) { const { data } = await supabaseClient.from('event_rsvps').select('name, status, note').eq('invite_id', inv.id).order('updated_at'); rsvps = data || []; }
    const c = { yes: 0, maybe: 0, no: 0 };
    rsvps.forEach(r => { c[r.status] = (c[r.status] || 0) + 1; });
    box.innerHTML = `<div class="calxt-invite-head"><button type="button" class="calxt-invite-btn" data-inv="share">${CALXT_PEOPLE_SVG}<span>${calxtEsc(t(inv ? 'inv_btn_again' : 'inv_btn'))}</span></button>
        ${inv ? `<span class="calxt-rsvp-sum"><b class="is-yes">✓ ${c.yes}</b><b class="is-maybe">? ${c.maybe}</b><b class="is-no">✕ ${c.no}</b></span>` : ''}</div>
        ${rsvps.length ? `<ul class="calxt-rsvps">${rsvps.map(r => `<li class="is-${calxtEsc(r.status)}"><span class="calxt-rsvp-ic" aria-label="${calxtEsc(t('inv_' + r.status))}">${CALXT_RSVP_ICON[r.status] || ''}</span><span>${calxtEsc(r.name)}${r.note ? `<small>${calxtEsc(r.note)}</small>` : ''}</span></li>`).join('')}</ul>` : ''}
        ${inv ? `<button type="button" class="calxt-invite-off" data-inv="off">${calxtEsc(t('inv_stop'))}</button>` : ''}`;
    box.onclick = async e => {
        const b = e.target.closest('[data-inv]');
        if (!b) return;
        if (b.dataset.inv === 'off') {
            closeModal('modal-add-calendar-event');
            showDangerConfirm(t('inv_stop'), t('inv_stop_q'), async () => { await supabaseClient.from('event_invites').delete().eq('id', inv.id); showAppToast(t('inv_stopped')); }, t('inv_stop'));
            return;
        }
        let token = inv && inv.token;
        if (!token) {
            token = calxtToken(32);
            const { error } = await supabaseClient.from('event_invites').insert({ event_id: row.id, owner_id: currentUserId, token });
            if (error) { showAppToast(t('error_adding_item') + error.message, 'error'); return; }
        }
        const title = String(row.event_title || '').replace(/^\d{1,2}:\d{2}\s+/, '');
        const when = calxtFmtDate(row.event_date) + (row.event_time && !row.all_day ? ` · ${row.event_time}${row.end_time ? '–' + row.end_time : ''}` : '');
        const icon = (typeof calendarKindIcon === 'function' && calendarKindIcon(row)) || '📅';
        const text = [`${icon} ${typeof shareBold === 'function' ? shareBold(title) : title}`, `🗓️ ${when}`, row.location ? `📍 ${row.location}` : '', '', t('inv_share_ask'), `${CALXT_APP}invite.html?t=${token}`].filter((x, i) => x || i === 3).join('\n');
        if (typeof openSharePicker === 'function') openSharePicker(text, { subject: title, footer: 'link' });
    };
}

// =====================================================================================================
// ⚙️ הגדרות היומן: חגים, מזג אוויר, ימי הולדת, סנכרון ושיתוף
// =====================================================================================================
let calxtCountries = calxtLs('weekwise_calh_countries') || null;
async function calxtLoadCountries() {
    if (calxtCountries && Date.now() - (calxtCountries.at || 0) < 30 * 86400000) return calxtCountries.list;
    const out = await calxtCall('countries');
    if (out && Array.isArray(out.countries)) { calxtCountries = { at: Date.now(), list: out.countries.map(c => c.code) }; calxtLs('weekwise_calh_countries', calxtCountries); }
    return calxtCountries ? calxtCountries.list : [];
}
function calxtCountryName(code) { try { return new Intl.DisplayNames([currentLang], { type: 'region' }).of(code) || code; } catch { return code; } }
function calxtSettingsHtml() {
    const cc = calhCountry();
    const hol = calPrefs.hol;
    const wxOn = calwOn();
    return `<div class="calxt-set">
        <div class="cal-set-label">${calxtEsc(t('calxt_hol_label'))}</div>
        <div class="cal-chip-row">
            <button type="button" class="cal-chip${hol === 'auto' ? ' on' : ''}" data-calxt-hol="auto" aria-pressed="${hol === 'auto'}">${calxtEsc(t('calxt_hol_auto'))}${hol === 'auto' && cc ? ` · ${calxtEsc(calxtCountryName(cc))}` : ''}</button>
            ${hol && hol !== 'auto' ? `<button type="button" class="cal-chip on" data-calxt-hol="${calxtEsc(hol)}" aria-pressed="true">${calxtEsc(calxtCountryName(hol))}</button>` : ''}
            <button type="button" class="cal-chip${hol === '' ? ' on' : ''}" data-calxt-hol="" aria-pressed="${hol === ''}">${calxtEsc(t('calxt_hol_none'))}</button>
        </div>
        <label class="cal-search-field">${typeof CAL_SEARCH_ICON !== 'undefined' ? CAL_SEARCH_ICON : ''}<input type="search" id="calxt-country-search" placeholder="${calxtEsc(t('calxt_hol_search'))}" aria-label="${calxtEsc(t('calxt_hol_search'))}" autocomplete="off"></label>
        <div id="calxt-country-results" class="cal-tz-results"></div>
        <div class="settings-toggle-row cal-set-toggle">
            <label class="settings-label" for="calxt-wx-toggle">${calxtEsc(t('calxt_wx_toggle'))}</label>
            <label class="switch"><input type="checkbox" id="calxt-wx-toggle" ${wxOn ? 'checked' : ''}><span class="switch-slider"></span></label>
        </div>
        <button type="button" class="calx-cals-open" data-calxt-open="bday"><span aria-hidden="true">🎂</span><span>${calxtEsc(t('calb_title'))}</span><span aria-hidden="true">›</span></button>
        <div class="cal-set-label">${calxtEsc(t('calxt_sync_label'))}</div>
        <button type="button" class="calx-cals-open" data-calxt-open="feed"><span aria-hidden="true">🗓️</span><span>${calxtEsc(t('calxt_feed_title'))}</span><span aria-hidden="true">›</span></button>
        <button type="button" class="calx-cals-open" data-calxt-open="sub"><span aria-hidden="true">🔗</span><span>${calxtEsc(t('calxt_sub_title'))}</span><span aria-hidden="true">›</span></button>
        <div class="calx-row calxt-actions">
            <button type="button" class="calx-chip" data-calxt-open="import">${calxtEsc(t('calxt_import_btn'))}</button>
            <button type="button" class="calx-chip" data-calxt-open="export">${calxtEsc(t('calxt_export_btn'))}</button>
        </div>
    </div>`;
}
function calxtBindSettings(box) {
    box.querySelectorAll('[data-calxt-hol]').forEach(b => b.addEventListener('click', () => { calSavePrefs({ hol: b.dataset.calxtHol }); calxtHolCache.key = ''; calRenderSettings(); }));
    const search = box.querySelector('#calxt-country-search');
    search?.addEventListener('input', async () => {
        const q = search.value.trim().toLowerCase();
        const out = box.querySelector('#calxt-country-results');
        if (!q) { out.innerHTML = ''; return; }
        const list = [...new Set(['IL', ...(await calxtLoadCountries())])];
        const hits = list.map(c => ({ c, n: calxtCountryName(c) })).filter(x => x.n.toLowerCase().includes(q) || x.c.toLowerCase() === q).slice(0, 12);
        out.innerHTML = hits.map(x => `<button type="button" class="cal-chip" data-calxt-pick="${x.c}">${calxtEsc(x.n)}</button>`).join('') || `<span class="calxt-muted">${calxtEsc(t('calxt_hol_nohit'))}</span>`;
        out.querySelectorAll('[data-calxt-pick]').forEach(b => b.addEventListener('click', () => { calSavePrefs({ hol: b.dataset.calxtPick }); calxtHolCache.key = ''; calRenderSettings(); }));
    });
    box.querySelector('#calxt-wx-toggle')?.addEventListener('change', async e => {
        if (!e.target.checked) { calSavePrefs({ wx: false }); return; }
        if (!calwCoords()) {
            const coords = typeof homeWeatherLocate === 'function' ? await homeWeatherLocate() : null;
            if (!coords) { e.target.checked = false; showAppToast(t('weather_location_denied'), 'error'); return; }
            try { localStorage.setItem(typeof HOME_WEATHER_COORDS_KEY !== 'undefined' ? HOME_WEATHER_COORDS_KEY : 'weekwise_weather_coords', JSON.stringify(coords)); } catch {}
        }
        calSavePrefs({ wx: true });
        calwLoad(true);
    });
    box.querySelectorAll('[data-calxt-open]').forEach(b => b.addEventListener('click', () => {
        const k = b.dataset.calxtOpen;
        if (k === 'bday') calbOpen();
        else if (k === 'feed') calxtOpenFeed();
        else if (k === 'sub') calxtOpenSubscribe();
        else if (k === 'import') calxtPickImport();
        else if (k === 'export') calxtExport();
    }));
}

// =====================================================================================================
// החיבורים לקוד הקיים (עוטפים, לא משנים)
// =====================================================================================================
(function calxtHook() {
    if (typeof calFetchRange === 'function') {
        const orig = calFetchRange;
        calFetchRange = async function (start, end) {
            const d = await orig(start, end);
            try { d.events = d.events.concat(await calxtHolidayRows(start, end)); } catch {}
            return d;
        };
    }
    if (typeof calOpenItem === 'function') {
        const orig = calOpenItem;
        calOpenItem = function (it) {
            if (it && it.row && it.row.source === 'holiday') return calxtHolidayPop(it.row);
            if (it && it.row && it.row.source === 'ics_sub') return calxtReadOnlyPop(it.row);
            return orig(it);
        };
    }
    if (typeof openEditCalendarEvent === 'function') {
        const orig = openEditCalendarEvent;
        openEditCalendarEvent = async function (item) {
            if (item && item.source === 'ics_sub') return calxtReadOnlyPop(item);
            if (item && item.source === 'holiday') return calxtHolidayPop(item);
            const r = await orig.apply(this, arguments);
            calxtRenderInvite(item).catch(() => {});
            return r;
        };
    }
    if (typeof resetCalendarEventModal === 'function') {
        const orig = resetCalendarEventModal;
        resetCalendarEventModal = function () { const r = orig.apply(this, arguments); const box = document.getElementById('calxt-invite'); if (box) { box.classList.add('hidden'); box.innerHTML = ''; } return r; };
    }
    if (typeof loadMonthlyCalendarGrid === 'function') {
        const orig = loadMonthlyCalendarGrid;
        loadMonthlyCalendarGrid = async function () {
            const r = await orig.apply(this, arguments);
            if (typeof calActiveView !== 'function' || calActiveView() === 'month') calxtDecorateMonth().catch(() => {});
            return r;
        };
    }
    if (typeof renderSelectedCalendarDay === 'function') {
        const orig = renderSelectedCalendarDay;
        renderSelectedCalendarDay = async function () { const r = await orig.apply(this, arguments); calxtDecorateDay().catch(() => {}); return r; };
    }
    if (typeof calRenderAlt === 'function') {
        const orig = calRenderAlt;
        calRenderAlt = async function () { const r = await orig.apply(this, arguments); calxtDecorateAlt().catch(() => {}); return r; };
    }
    if (typeof calRenderSettings === 'function') {
        const orig = calRenderSettings;
        calRenderSettings = function () {
            orig.apply(this, arguments);
            const box = document.getElementById('cal-settings-body');
            if (!box) return;
            const anchor = box.querySelector('.cal-set-label');
            const wrap = document.createElement('div');
            wrap.innerHTML = calxtSettingsHtml();
            const node = wrap.firstElementChild;
            if (anchor) box.insertBefore(node, anchor); else box.appendChild(node);
            calxtBindSettings(node);
        };
    }
    if (typeof calxRenderCalendars === 'function') {
        const orig = calxRenderCalendars;
        calxRenderCalendars = function () { orig.apply(this, arguments); calxtDecorateCalendars(); };
    }
})();
