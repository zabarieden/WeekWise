// --- 💻 משימות לעבודה (הבחירה שלה 2026-12-03 מדף האפשרויות: הכל חוץ מלוח ארבעת הריבועים) ---
// באילו ימים / היום / מחר / תאריך, משימה שחוזרת (כל שבוע בימים שבוחרים, כל חודש), מה שלא נגמר עובר ליום הבא,
// עד מתי + ביומן ותזכורת, דחיפות בשלוש דרגות, 3 החשובות של היום, כמה זמן זה לוקח, צעדים קטנים, פרויקט או לקוח,
// "מחכה ל", הערה וקישור, טבלה שבועית שנפתחת (גוררים משימה ליום אחר), טיימר פוקוס, סיכום שבוע, כתיבה חופשית
// ("דוח ללקוח עד שלישי, דחוף"). למטה - מתג (למי שרוצה): לחבר ל"השגרה שלי" את 3 החשובות או את כל משימות היום.
// הכל ב-my_center_tasks (task_type 'work'), והפרטים בעמודה work (jsonb, ר' supabase/sql/2026-12-05_work_tasks.sql)

// 💻 המחשב הנייד המצויר (הבחירה שלה 2026-12-06, אפשרות 2) - בתפריט, ב"היום שלי" ובכותרת בתוך "השגרה שלי".
// ביומן ובהודעות שיתוף אי אפשר ציור, ולכן שם 💻
const WORK_ICON = '<svg class="ic-work" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="4.6" y="4.8" width="14.8" height="10.2" rx="1.8"/><path d="M3.2 15h17.6l1.3 3a.9.9 0 0 1-.8 1.3H2.7a.9.9 0 0 1-.8-1.3z"/><path d="M10.4 17.2h3.2"/></svg>';
const WORK_EMOJI = '💻';
const WORK_URG = ['u', 'i', 'l'];
const WORK_EST = [5, 15, 30, 60, 240];
let workCache = [];
let workFilter = '';
let workWeekOpen = false;
let workShowDone = false;
let workShowSums = false;
let workFocusT = null;

function workEsc(s) { return escapeHtmlForReport(s == null ? '' : String(s)); }
function workToday() { return getLocalDateString(); }
function workW(item) { return item && item.work && typeof item.work === 'object' ? item.work : {}; }
function workDow(dateStr) { const [y, m, d] = String(dateStr).split('-').map(Number); return new Date(y, m - 1, d).getDay(); }
function workAddDays(dateStr, n) { return addDaysToDateStr(dateStr, n); }
function workIsRep(w) { return w.rep === 'w' || w.rep === 'm'; }
function workLink() { const v = typeof calPrefs !== 'undefined' && calPrefs ? calPrefs.workLink : ''; return v === 'top' || v === 'all' ? v : 'off'; }

// 🏠 כניסה מהירה מתפריט הפתקים במסך הבית (בקשתה 2026-12-05: "מי שרוצה שיהיה מתג") - כבוי עד שמדליקים,
// המתג גם כאן למטה וגם בהגדרות (catMirrorToggle), נשמר בחשבון (calPrefs.workHome) כך שזהה בכל המכשירים
function isHomeWorkShortcutOn() { return !!(typeof calPrefs !== 'undefined' && calPrefs && calPrefs.workHome); }
function workHomeRenderBtn() {
    const on = isHomeWorkShortcutOn();
    const btn = document.getElementById('home-lists-work');
    if (btn) btn.classList.toggle('hidden', !on);
    const tg = document.getElementById('home-work-toggle');
    if (tg) tg.checked = on;
    document.querySelectorAll('input[data-mirror="home-work-toggle"]').forEach(cb => { cb.checked = on; });
}
async function toggleHomeWorkShortcut() {
    // קודם קוראים את המתג - טעינת ההגדרות מהחשבון מציירת אותו מחדש
    const tg = document.getElementById('home-work-toggle');
    const on = !!(tg && tg.checked);
    if (typeof calLoadServerPrefs === 'function') { try { await calLoadServerPrefs(); } catch {} }
    if (typeof calSavePrefs === 'function') calSavePrefs({ workHome: on });
    workHomeRenderBtn();
}
document.addEventListener('DOMContentLoaded', () => { try { workHomeRenderBtn(); } catch {} });
if (typeof calLoadServerPrefs === 'function') {
    const workOrigLoad = calLoadServerPrefs;
    calLoadServerPrefs = async function () { const r = await workOrigLoad.apply(this, arguments); try { workHomeRenderBtn(); } catch {} return r; };
}

// ---------- מתי ----------
function workOnDate(item, dateStr) {
    const w = workW(item);
    if (w.rep === 'w') return Array.isArray(w.days) && w.days.includes(workDow(dateStr));
    if (w.rep === 'm') {
        const [y, m, d] = dateStr.split('-').map(Number);
        const last = new Date(y, m, 0).getDate();
        return d === Math.min(Number(w.mday) || 1, last);
    }
    return w.date === dateStr;
}
function workDoneOn(item, dateStr) {
    const w = workW(item);
    if (workIsRep(w)) return Array.isArray(w.doneOn) && w.doneOn.includes(dateStr);
    return !!item.is_completed;
}
// מה של היום: מתוכנן להיום, חשוב היום (⭐) או שהיום הוא היום האחרון
function workIsToday(item) {
    const w = workW(item), today = workToday();
    return workOnDate(item, today) || w.top === today || (!workIsRep(w) && !!w.due && w.due <= today && (!w.date || w.date <= today));
}
function workNextDate(item) {
    const w = workW(item), today = workToday();
    if (!workIsRep(w)) return w.date || null;
    for (let i = 0; i <= 62; i++) { const d = workAddDays(today, i); if (workOnDate(item, d)) return d; }
    return null;
}
function workFmtDate(dateStr) {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-').map(Number);
    try { return new Date(y, m - 1, d).toLocaleDateString(currentLang, { weekday: 'short', day: 'numeric', month: 'short' }); } catch { return dateStr; }
}
function workDayShort(i) { try { return new Date(2026, 9, 4 + i).toLocaleDateString(currentLang, { weekday: 'short' }).replace(/^יום\s+/u, ''); } catch { return String(i); } }
function workFmtMin(min) {
    const n = Number(min) || 0;
    if (!n) return '';
    if (n < 60) return t('work_est_min').replace('{n}', n);
    const h = Math.floor(n / 60), r = n % 60;
    return t('work_est_hour').replace('{n}', h) + (r ? ' ' + t('work_est_min').replace('{n}', r) : '');
}
function workUrgRank(w) { const i = WORK_URG.indexOf(w.urg); return i < 0 ? 3 : i; }
function workSort(a, b) {
    const wa = workW(a), wb = workW(b);
    return workUrgRank(wa) - workUrgRank(wb) || String(workNextDate(a) || '9').localeCompare(String(workNextDate(b) || '9'))
        || (a.sort_order ?? 1e9) - (b.sort_order ?? 1e9) || String(b.created_at || '').localeCompare(String(a.created_at || ''));
}
function workHue(name) { let h = 0; for (const ch of String(name)) h = (h * 31 + ch.codePointAt(0)) % 360; return h; }

// ---------- שמירה ----------
async function workUpdate(item, patch, workPatch) {
    const w = { ...workW(item), ...(workPatch || {}) };
    Object.keys(w).forEach(k => { if (w[k] === null || w[k] === '' || (Array.isArray(w[k]) && !w[k].length)) delete w[k]; });
    const row = { ...(patch || {}), work: Object.keys(w).length ? w : null };
    const { error } = await supabaseClient.from('my_center_tasks').update(row).eq('id', item.id).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return false; }
    Object.assign(item, row);
    return true;
}
async function workSetDone(item, done) {
    const w = workW(item), today = workToday();
    let ok;
    if (workIsRep(w)) {
        const doneOn = (w.doneOn || []).filter(d => d !== today);
        if (done) doneOn.push(today);
        // עד 120 ימים אחורה - מספיק לשלושה חודשים של סיכומי שבוע גם למשימה יומית
        ok = await workUpdate(item, null, { doneOn: doneOn.slice(-120) });
    } else ok = await workUpdate(item, { is_completed: !!done }, { doneAt: done ? new Date().toISOString() : null });
    if (!ok) return;
    workRefreshAll();
}
function workRefreshAll() {
    workRender();
    if (workLink() !== 'off') {
        if (typeof loadTodayTasks === 'function') loadTodayTasks();
        const board = document.getElementById('modal-daily-board');
        if (board && board.classList.contains('open') && typeof renderDailyBoard === 'function') renderDailyBoard();
    }
}

// ---------- מה שלא נגמר עובר הלאה ----------
async function workCarryOver(list) {
    const today = workToday();
    const late = list.filter(it => { const w = workW(it); return !it.is_completed && !workIsRep(w) && w.date && w.date < today; });
    for (const it of late) {
        const w = workW(it);
        await workUpdate(it, null, { date: today, carry: (Number(w.carry) || 0) + 1, top: w.top && w.top < today ? null : w.top });
    }
    return late.length;
}

// ---------- הרשימה (במקום הרשימה הכללית - loadCenterItems קורא לכאן) ----------
async function renderWorkList(data) {
    workCache = Array.isArray(data) ? data : [];
    const moved = await workCarryOver(workCache);
    workRender();
    workMeetingsLoad();
    if (moved || workLink() !== 'off') { if (typeof loadTodayTasks === 'function') loadTodayTasks(); }
}
function workRender() {
    const list = document.getElementById('work-list');
    if (!list) return;
    const host = list.parentElement;
    let tools = host.querySelector('.wk2-tools');
    if (!tools) {
        tools = document.createElement('div');
        tools.className = 'wk2-tools';
        host.insertBefore(tools, list);
        tools.addEventListener('click', workToolsClick);
        tools.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'wk2-quick') { e.preventDefault(); workQuickAdd(); } });
    }
    const today = workToday();
    const all = workCache.slice().sort(workSort);
    const projects = [...new Set(all.map(it => workW(it).proj).filter(Boolean))].sort((a, b) => a.localeCompare(b, currentLang));
    if (workFilter && !projects.includes(workFilter)) workFilter = '';
    const quickVal = tools.querySelector('#wk2-quick')?.value || '';
    // 🎤 להקליט במקום להקליד (לפי בקשה מפורשת, 2026-12-05): אותה הכתבה כמו בפתקים - מה שנאמר נכתב בשורה ומתפרש כרגיל
    const mic = `<button type="button" class="dictate-btn wk2-mic${typeof homeSpeechSupported === 'function' && homeSpeechSupported() ? '' : ' hidden'}" data-dictate="wk2-quick" onclick="toggleDictation('wk2-quick', this)" aria-pressed="false" aria-label="${workEsc(t('dictation_btn_aria'))}" title="${workEsc(t('dictation_btn_aria'))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>`;
    // 😊 אימוג'ים (emoji-pick.js, בקשתה 2026-12-12) - הלוח נפתח מתחת לשורה
    const emo = typeof emojiPickBtnHtml === 'function' ? emojiPickBtnHtml('wk2-quick', 'wk2-emo') : '';
    tools.innerHTML = `<div class="wk2-quick" data-emoji-host><input type="text" id="wk2-quick" maxlength="200" value="${workEsc(quickVal)}" placeholder="${workEsc(t('work_quick_ph'))}" aria-label="${workEsc(t('work_quick_ph'))}" autocomplete="off">${emo}${mic}<button type="button" class="wk2-quick-btn" data-wk2="quick">${workEsc(t('work_add_btn'))}</button></div>
        <div class="wk2-row">
            <button type="button" class="wk2-pill${workWeekOpen ? ' is-on' : ''}" data-wk2="week" aria-expanded="${workWeekOpen}">${workEsc(t('work_week_btn'))}</button>
            <button type="button" class="wk2-pill" data-wk2="summary">${workEsc(t('work_summary_btn'))}</button>
            ${projects.length ? `<span class="wk2-sep" aria-hidden="true"></span>${['', ...projects].map(p => `<button type="button" class="wk2-chip${workFilter === p ? ' is-on' : ''}" data-wk2-proj="${workEsc(p)}"${p ? ` style="--ph:${workHue(p)}"` : ''}>${workEsc(p || t('work_filter_all'))}</button>`).join('')}` : ''}
        </div>
        ${workWeekOpen ? workWeekHtml() : ''}`;
    const shown = all.filter(it => !workFilter || workW(it).proj === workFilter);
    // ✓ הושלמו - רק מה שהושלם היום; מהיום הבא זה עובר ל"היסטוריה" מקופלת (בקשתה 2026-12-05)
    const sec = { top: [], today: [], next: [], nodate: [], wait: [], done: [], hist: [] };
    shown.forEach(it => {
        const w = workW(it);
        if (!workIsRep(w) && it.is_completed) { (workDoneDate(it) === today ? sec.done : sec.hist).push(it); return; }
        if (w.wait) { sec.wait.push(it); return; }
        if (w.top === today) { sec.top.push(it); return; }
        if (workIsToday(it)) { sec.today.push(it); return; }
        if (w.date || workIsRep(w)) { sec.next.push(it); return; }
        sec.nodate.push(it);
    });
    sec.next.sort((a, b) => String(workNextDate(a) || '').localeCompare(String(workNextDate(b) || '')) || workSort(a, b));
    const todayMin = sec.top.concat(sec.today).filter(it => !workDoneOn(it, today)).reduce((s, it) => s + (Number(workW(it).est) || 0), 0);
    list.innerHTML = '';
    const head = (key, items, extra) => {
        const li = document.createElement('li');
        li.className = 'wk2-head';
        li.innerHTML = `<span>${workEsc(t('work_sec_' + key))}</span><small>${items.length}${extra ? ` · ${workEsc(extra)}` : ''}</small>`;
        list.appendChild(li);
    };
    // 🤝 הפגישות מהיום ועד שבוע קדימה - למעלה, לפני המשימות
    if (workMeetings.length) {
        const mh = document.createElement('li');
        mh.className = 'wk2-head wk2-meet-head';
        mh.innerHTML = `<span>${workEsc(t('work_sec_meet'))}</span><small>${workMeetings.length}</small>`;
        list.appendChild(mh);
        workMeetings.forEach(mt => list.appendChild(workMeetRow(mt)));
    }
    if (!all.length) {
        list.insertAdjacentHTML('beforeend', `<li class="wk2-empty">${workEsc(t('work_empty'))}</li>`);
    } else {
        if (sec.top.length) { head('top', sec.top); sec.top.forEach(it => list.appendChild(workRow(it))); }
        if (sec.today.length) { head('today', sec.today, workFmtMin(todayMin)); sec.today.forEach(it => list.appendChild(workRow(it))); }
        if (sec.next.length) { head('next', sec.next); sec.next.forEach(it => list.appendChild(workRow(it))); }
        if (sec.nodate.length) { head('nodate', sec.nodate); sec.nodate.forEach(it => list.appendChild(workRow(it))); }
        if (sec.wait.length) { head('wait', sec.wait); sec.wait.forEach(it => list.appendChild(workRow(it))); }
        if (sec.done.length) { head('done', sec.done); sec.done.forEach(it => list.appendChild(workRow(it))); }
        if (sec.hist.length) {
            sec.hist.sort((a, b) => String(workW(b).doneAt || '').localeCompare(String(workW(a).doneAt || '')));
            const li = document.createElement('li');
            li.className = 'wk2-head wk2-done-head';
            li.innerHTML = `<button type="button" data-wk2="done" aria-expanded="${workShowDone}"><span>${workEsc(t('sport_history_title'))}</span><small>${sec.hist.length}</small><span aria-hidden="true">${workShowDone ? '▴' : '▾'}</span></button>`;
            li.querySelector('button').onclick = () => { workShowDone = !workShowDone; workRender(); };
            list.appendChild(li);
            if (workShowDone) sec.hist.slice(0, 60).forEach(it => list.appendChild(workRow(it)));
        }
        // 🌟 סיכומי השבועות הקודמים - מקופל; נגיעה בשבוע פותחת את הסיכום שלו (תמונה ושיתוף, כמו של השבוע הזה)
        const weeks = workPastWeeks();
        if (weeks.length) {
            const li = document.createElement('li');
            li.className = 'wk2-head wk2-done-head wk2-sums-head';
            li.innerHTML = `<button type="button" aria-expanded="${workShowSums}"><span>${workEsc(t('work_sum_hist'))}</span><small>${weeks.length}</small><span aria-hidden="true">${workShowSums ? '▴' : '▾'}</span></button>`;
            li.querySelector('button').onclick = () => { workShowSums = !workShowSums; workRender(); };
            list.appendChild(li);
            const day = ds => typeof calFmtDateSafe === 'function' ? calFmtDateSafe(ds, { day: 'numeric', month: 'short' }) : workFmtDate(ds);
            if (workShowSums) weeks.forEach(wk => {
                const row = document.createElement('li');
                row.className = 'wk2-item wk2-sumrow';
                row.innerHTML = `<button type="button" class="wk2-main"><span class="wk2-title"><bdi>${workEsc(day(wk.start))} – ${workEsc(day(workAddDays(wk.start, 6)))}</bdi></span><span class="wk2-tags"><span class="wk2-tag">✓ ${wk.n}</span></span></button>`;
                row.querySelector('button').onclick = () => workSummary(wk.start);
                list.appendChild(row);
            });
        }
    }
    let foot = host.querySelector('.wk2-foot');
    if (!foot) { foot = document.createElement('div'); foot.className = 'wk2-foot'; list.after(foot); }
    const link = workLink();
    foot.innerHTML = `<span class="wk2-foot-label">${workEsc(t('work_link_label'))}</span><div class="wk2-seg" role="radiogroup" aria-label="${workEsc(t('work_link_label'))}">${['off', 'top', 'all'].map(k => `<button type="button" role="radio" aria-checked="${link === k}" class="wk2-chip${link === k ? ' is-on' : ''}" data-wk2-link="${k}">${workEsc(t('work_link_' + k))}</button>`).join('')}</div>`;
    foot.onclick = e => {
        const b = e.target.closest('[data-wk2-link]');
        if (!b) return;
        if (typeof calSavePrefs === 'function') calSavePrefs({ workLink: b.dataset.wk2Link });
        workRender();
        if (typeof loadTodayTasks === 'function') loadTodayTasks();
    };
    // 🏠 אותו מתג כמו בהגדרות: כניסה מהירה מתפריט הפתקים במסך הבית
    let homeRow = host.querySelector('.wk2-home-row');
    if (!homeRow) {
        homeRow = document.createElement('div');
        homeRow.className = 'cat-switch-row wk2-home-row';
        homeRow.innerHTML = `<span class="cat-switch-label"></span><label class="switch"><input type="checkbox" data-mirror="home-work-toggle" onchange="catMirrorToggle(this)"><span class="switch-slider"></span></label>`;
        foot.after(homeRow);
    }
    homeRow.querySelector('.cat-switch-label').textContent = t('work_home_label');
    homeRow.querySelector('input').checked = isHomeWorkShortcutOn();
    if (workWeekOpen) workBindWeekDrag(tools.querySelector('.wk2-week'));
}
function workRow(item) {
    const w = workW(item), today = workToday();
    const done = workDoneOn(item, today);
    const li = document.createElement('li');
    li.className = 'wk2-item' + (done ? ' is-done' : '') + (w.urg ? ` wk2-u-${w.urg}` : '');
    li.setAttribute('data-item-id', item.id);
    const tags = [];
    // מתי הושלמה - רק בחלון העריכה, לא בשורה (בקשתה 2026-12-05)
    if (w.urg) tags.push(`<span class="wk2-tag wk2-tag-u">${workEsc(t('work_urg_' + w.urg))}</span>`);
    const nd = workNextDate(item);
    if (nd && nd !== today && !(workIsToday(item))) tags.push(`<span class="wk2-tag">${workEsc(workFmtDate(nd))}</span>`);
    if (workIsRep(w)) tags.push(`<span class="wk2-tag">↻ ${workEsc(w.rep === 'w' ? (w.days || []).slice().sort().map(workDayShort).join(' ') : t('work_rep_mday').replace('{n}', w.mday || 1))}</span>`);
    if (w.carry) tags.push(`<span class="wk2-tag wk2-tag-carry" title="${workEsc(t('work_carry_title').replace('{n}', w.carry))}">↷ ${w.carry}</span>`);
    if (w.due) tags.push(`<span class="wk2-tag${w.due <= today && !done ? ' wk2-tag-due' : ''}">${workEsc(t('work_due_tag').replace('{date}', workFmtDate(w.due)))}</span>`);
    if (w.est) tags.push(`<span class="wk2-tag">⏱ ${workEsc(workFmtMin(w.est))}</span>`);
    if (w.proj) tags.push(`<span class="wk2-tag wk2-tag-proj" style="--ph:${workHue(w.proj)}">${workEsc(w.proj)}</span>`);
    if (w.wait) tags.push(`<span class="wk2-tag">⏳ ${workEsc(w.wait)}</span>`);
    if (Array.isArray(w.steps) && w.steps.length) tags.push(`<span class="wk2-tag">${w.steps.filter(s => s.d).length}/${w.steps.length}</span>`);
    if (w.cal) tags.push(`<span class="wk2-tag">📅</span>`);
    if (w.note) tags.push(`<span class="wk2-tag" aria-label="${workEsc(t('work_f_note'))}">📝</span>`);
    const isTop = w.top === today;
    const canStar = !(!workIsRep(w) && item.is_completed);
    li.innerHTML = `<button type="button" class="btn-complete-item${done ? ' checked' : ''}" aria-pressed="${done}" aria-label="✓ ${workEsc(item.content)}">${done ? '✓' : ''}</button>
        <button type="button" class="wk2-main"><span class="wk2-title">${workEsc(item.content)}</span>${tags.length ? `<span class="wk2-tags">${tags.join('')}</span>` : ''}${Array.isArray(w.steps) && w.steps.length ? `<span class="wk2-bar" aria-hidden="true"><i style="width:${Math.round(100 * w.steps.filter(s => s.d).length / w.steps.length)}%"></i></span>` : ''}</button>
        <button type="button" class="btn-edit-item wk2-edit" aria-label="${workEsc(t('edit_btn'))}: ${workEsc(item.content)}" title="${workEsc(t('edit_btn'))}">${EDIT_ICON_SVG}</button>
        ${w.link ? `<a class="wk2-link" href="${workEsc(workSafeUrl(w.link))}" target="_blank" rel="noopener" aria-label="${workEsc(t('work_f_link'))}">🔗</a>` : ''}
        ${canStar ? `<button type="button" class="wk2-star${isTop ? ' is-on' : ''}" aria-pressed="${isTop}" aria-label="${workEsc(t('work_sec_top'))}" title="${workEsc(t('work_sec_top'))}">${isTop ? '★' : '☆'}</button>` : ''}
        <button type="button" class="btn-delete-item" aria-label="${workEsc(t('workout_delete_btn'))}">✕</button>`;
    li.querySelector('.btn-complete-item').onclick = () => workSetDone(item, !done);
    li.querySelector('.wk2-main').onclick = () => workOpenEditor(item);
    // ✏️ עיפרון קטן בצד השורה, כמו בתחנות ב"היעדים שלי" (בקשתה 2026-12-05)
    li.querySelector('.wk2-edit').onclick = () => workOpenEditor(item);
    if (canStar) li.querySelector('.wk2-star').onclick = () => workToggleTop(item);
    li.querySelector('.btn-delete-item').onclick = () => workDelete(item);
    return li;
}
// ✕ - לסל (כמו כל רשימה), והאירוע ביומן של המשימה (אם נקבע) נמחק איתה
async function workDelete(item) {
    const c = workW(item).cal;
    if (c && c.id) {
        await supabaseClient.from('calendar_events').delete().eq('id', c.id).eq('user_id', currentUserId);
        await workUpdate(item, null, { cal: null });
        if (typeof loadCalendarEvents === 'function') loadCalendarEvents();
    }
    workCache = workCache.filter(it => it.id !== item.id);
    await deleteCenterItem(item.id, 'work');
    if (workLink() !== 'off' && typeof loadTodayTasks === 'function') loadTodayTasks();
}
function workSafeUrl(u) { const s = String(u || '').trim(); return /^https?:\/\//i.test(s) ? s : `https://${s.replace(/^\/+/, '')}`; }
async function workToggleTop(item) {
    const today = workToday(), w = workW(item);
    if (w.top === today) { await workUpdate(item, null, { top: null }); workRefreshAll(); return; }
    const count = workCache.filter(it => workW(it).top === today && !workDoneOn(it, today)).length;
    if (count >= 3) { showAppToast(t('work_top_max'), 'error'); return; }
    await workUpdate(item, null, { top: today });
    workRefreshAll();
}
function workToolsClick(e) {
    const mb = e.target.closest('[data-wk2-mid]');
    if (mb) { const mt = workMeetings.find(x => x.id === mb.dataset.wk2Mid); if (mt && typeof openEditCalendarEvent === 'function') openEditCalendarEvent(mt); return; }
    const b = e.target.closest('[data-wk2], [data-wk2-proj]');
    if (!b) return;
    if (b.dataset.wk2Proj !== undefined) { workFilter = b.dataset.wk2Proj; workRender(); return; }
    const a = b.dataset.wk2;
    if (a === 'quick') workQuickAdd();
    else if (a === 'week') { workWeekOpen = !workWeekOpen; workRender(); }
    else if (a === 'summary') workSummary();
}

// ---------- ✍️ כתיבה חופשית: "דוח ללקוח עד שלישי, דחוף", "#אקמה הצעת מחיר מחר 30 דק" ----------
function workWords(key) { return String(t(key) || '').split('|').map(s => s.trim().toLowerCase()).filter(Boolean); }
function workParse(text) {
    let s = ' ' + String(text || '').trim() + ' ';
    const w = {};
    const low = () => s.toLowerCase();
    const cut = (re) => { s = s.replace(re, ' '); };
    const escRe = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // #פרויקט
    const pm = s.match(/(^|\s)#([^\s#,]+)/u);
    if (pm) { w.proj = pm[2].slice(0, 40); cut(pm[0]); }
    // דחיפות (המילים מהתרגום, וגם "!" בסוף)
    const urgList = [['l', workWords('work_parse_later').concat(workWords('work_urg_l'))], ['u', workWords('work_parse_urgent').concat(workWords('work_urg_u'))], ['i', workWords('work_parse_important').concat(workWords('work_urg_i'))]];
    for (const [k, words] of urgList) {
        const hit = words.sort((a, b) => b.length - a.length).find(x => new RegExp(`(^|[\\s,،、，])${escRe(x)}(?=[\\s,،、，。!.]|$)`, 'iu').test(low()));
        if (hit) { w.urg = k; cut(new RegExp(`(^|[\\s,،、，])${escRe(hit)}(?=[\\s,،、，。!.]|$)`, 'iu')); break; }
    }
    if (!w.urg && /!\s*$/.test(s)) { w.urg = 'u'; s = s.replace(/!+\s*$/, ' '); }
    // זמן: "30 דק", "שעה", "2 שעות"
    // דקות - רק עם מספר ("30 דק"); שעות - "2 שעות", או המילה לבד ("שעה") כשהיא ארוכה מספיק כדי לא להיתפס בטעות
    const byLen = arr => arr.slice().sort((a, b) => b.length - a.length);
    const END = '(?=[\\s,،、，。.!]|$)';
    const minW = byLen(workWords('work_parse_min')), hourW = byLen(workWords('work_parse_hour'));
    // רק המילה הראשונה ברשימה יכולה לבוא בלי מספר ("שעה", "hour") - השאר רק עם מספר ("2 ש׳", "2h")
    const hourAlone = workWords('work_parse_hour')[0] || '';
    const mm = minW.length ? s.match(new RegExp(`(^|[\\s,،、，])(\\d+)\\s*(${minW.map(escRe).join('|')})${END}`, 'iu')) : null;
    if (mm) { w.est = Math.min(1440, Number(mm[2])); cut(mm[0]); }
    else if (hourW.length) {
        const hm = s.match(new RegExp(`(^|[\\s,،、，])(\\d+(?:[.,]5)?)?\\s*(${hourW.map(escRe).join('|')})${END}`, 'iu'));
        if (hm && (hm[2] || (hm[3].toLowerCase() === hourAlone && hourAlone.length >= 3))) { w.est = Math.min(1440, Math.round((Number(String(hm[2] || '1').replace(',', '.')) || 1) * 60)); cut(hm[0]); }
    }
    // יום: היום / מחר / שם יום בשבוע; "עד ..." = עד מתי. בעברית שם יום בלי "יום" ("שני", "שלישי") נקלט רק אחרי "עד" או
    // עם ב' ("בשלישי") - כדי ש"שלב שני" לא יהפוך ליום שני
    const untilAlt = workWords('work_parse_until').map(escRe).join('|') || '\\u0000';
    // מילה שבאה לפני יום ("ב" בעברית, צמודה: "בשלישי"; on / am / el...)
    const onAlt = workWords('work_parse_on').map(escRe).join('|') || '\\u0000';
    const today = workToday();
    const days = [0, 1, 2, 3, 4, 5, 6].map(i => {
        const names = [];
        ['long', 'short'].forEach(st => {
            try {
                const n = new Date(2026, 9, 4 + i).toLocaleDateString(currentLang, { weekday: st }).toLowerCase().replace(/[.,]$/, '');
                if (n.length >= 2 && !names.some(x => x.n === n)) names.push({ n, bare: false });
                const m = n.match(/^יום\s+(.+)$/u);
                if (m && m[1].length >= 2 && !names.some(x => x.n === m[1])) names.push({ n: m[1], bare: true });
            } catch {}
        });
        return { i, names: names.sort((a, b) => b.n.length - a.n.length) };
    });
    const dayRefs = [[today, byLen(workWords('work_parse_today').concat(workWords('work_today')))], [workAddDays(today, 1), byLen(workWords('work_parse_tomorrow').concat(workWords('work_tomorrow')))]];
    const findDay = () => {
        for (const [date, words] of dayRefs) for (const x of words) {
            const re = new RegExp(`(^|[\\s,،、，])((?:${untilAlt})\\s*)?${escRe(x)}${END}`, 'iu');
            const m = low().match(re); if (m) return { date, until: !!m[2], re };
        }
        for (const d of days) for (const { n, bare } of d.names) {
            const re = new RegExp(`(^|[\\s,،、，])((?:${untilAlt})\\s*(?:ה|יום\\s+)?)?((?:${onAlt})\\s*)?${escRe(n)}${END}`, 'iu');
            const m = low().match(re);
            if (!m || (bare && !m[2] && !m[3])) continue;
            let date = today;
            for (let k = 0; k < 7; k++) { const c = workAddDays(today, k); if (workDow(c) === d.i) { date = c; break; } }
            return { date, until: !!m[2], re };
        }
        return null;
    };
    const f = findDay();
    if (f) { if (f.until) w.due = f.date; else w.date = f.date; cut(f.re); }
    const content = s.replace(/[\s,،、，]+/g, ' ').replace(/^[\s\-–:,]+|[\s\-–:,]+$/g, '').trim();
    return { content: content || String(text || '').trim(), w };
}
// לחיצה כפולה / Enter כפול לא מוסיפים פעמיים (בקשתה 2026-12-06: "לחצתי הוספה כמה פעמים ונתקע"): השורה מתרוקנת מיד,
// כך שללחיצה נוספת אין מה להוסיף, ובזמן השמירה עוד לחיצה לא עושה כלום. אם השמירה נכשלה - הטקסט חוזר לשורה
let workQuickBusy = false;
async function workQuickAdd() {
    if (workQuickBusy) return;
    const inp = document.getElementById('wk2-quick');
    const text = inp ? inp.value.trim() : '';
    if (!text) { workOpenEditor(null); return; }
    workQuickBusy = true;
    if (inp) inp.value = '';
    try {
        const { content, w } = workParse(text);
        const ok = await workInsert(content.slice(0, 500), w);
        // הרשימה מצוירת מחדש אחרי השמירה - מחפשים את השורה מחדש
        const now = document.getElementById('wk2-quick');
        if (!ok && now && !now.value.trim()) now.value = text;
    } finally { workQuickBusy = false; }
}
async function workInsert(content, w) {
    if (!supabaseClient || !currentUserId) return false;
    const minOrder = workCache.reduce((m, it) => Math.min(m, it.sort_order ?? 0), 0);
    const { data, error } = await supabaseClient.from('my_center_tasks').insert({
        user_id: currentUserId, username: currentUsername, task_type: 'work', content, is_completed: false,
        sort_order: minOrder - 1, work: w && Object.keys(w).length ? w : null,
    }).select().single();
    if (error || !data) { showAppToast(t('error_adding_item') + (error ? error.message : ''), 'error'); return false; }
    workCache.unshift(data);
    workRefreshAll();
    return true;
}
// כמה משימות בבת אחת (פרויקט חדש) - לפי הסדר שנכתבו, כולן מעל הקיימות
async function workInsertMany(contents, w) {
    if (!supabaseClient || !currentUserId || !contents.length) return false;
    const minOrder = workCache.reduce((m, it) => Math.min(m, it.sort_order ?? 0), 0);
    const rows = contents.map((content, i) => ({
        user_id: currentUserId, username: currentUsername, task_type: 'work', content, is_completed: false,
        sort_order: minOrder - contents.length + i, work: { ...w },
    }));
    const { data, error } = await supabaseClient.from('my_center_tasks').insert(rows).select();
    if (error || !Array.isArray(data)) { showAppToast(t('error_adding_item') + (error ? error.message : ''), 'error'); return false; }
    workCache.unshift(...data);
    return true;
}

// ---------- ＋ חדש בכותרת: משימה חדשה / פרויקט חדש (במקום ➕ בלי מילים, בקשתה 2026-12-05) ----------
const WORK_ICO_TASK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4.5"/><path d="M8.6 12.3l2.3 2.3 4.6-4.9"/></svg>';
const WORK_ICO_PROJ = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 7.4a2 2 0 0 1 2-2h3.9l2.1 2.3h7a2 2 0 0 1 2 2v7.9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M8 12.6h8M8 15.8h5"/></svg>';
// 🤝 פגישות (בקשתה 2026-12-07: "האם משימות לעבודה יש שם פגישות? תסנכרן בינהם"): אותן פגישות בדיוק כמו בכרטיס הפגישות
// (calendar_events עם kind 'meeting') - בראש הרשימה מהיום ועד שבוע קדימה, בטבלה של השבוע, ו"פגישה" ב"＋ חדש".
// מה שנוסף או משתנה כאן מופיע שם ולהפך (כל רענון של כרטיס הפגישות מרענן גם כאן)
const WORK_ICO_MEET = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8.5" cy="8.3" r="3"/><circle cx="16.6" cy="9.4" r="2.5"/><path d="M3.4 19c.6-3.2 2.6-5 5.1-5s4.5 1.8 5.1 5M14.3 14.5c.7-.4 1.5-.6 2.3-.6 2 0 3.6 1.5 4 4.6"/></svg>';
let workMeetings = [];
let workMeetSeq = 0;
async function workMeetingsLoad() {
    if (!supabaseClient || !currentUserId) return;
    const seq = ++workMeetSeq;
    const from = workToday(), to = workAddDays(from, 6);
    const { data, error } = await supabaseClient.from('calendar_events').select('*').eq('user_id', currentUserId).eq('kind', 'meeting')
        .gte('event_date', from).lte('event_date', to).order('event_date', { ascending: true });
    if (seq !== workMeetSeq || error) return;
    workMeetings = (data || []).slice().sort((a, b) => `${a.event_date} ${a.event_time || '99'}`.localeCompare(`${b.event_date} ${b.event_time || '99'}`));
    if (document.getElementById('work-list')) workRender();
}
function workMeetTitle(mt) { return typeof stripLeadingTimeFromTitle === 'function' ? stripLeadingTimeFromTitle(mt.event_title || '') : (mt.event_title || ''); }
function workMeetTime(mt) {
    if (typeof meetingTimeRange === 'function') return meetingTimeRange(mt);
    const s = String(mt.event_time || '').slice(0, 5);
    return s && typeof calFmtTime === 'function' ? calFmtTime(s) : s;
}
function workMeetRow(mt) {
    const today = workToday();
    const li = document.createElement('li');
    li.className = 'wk2-item wk2-meet' + (mt.is_completed ? ' is-done' : '');
    const when = [mt.event_date !== today ? workFmtDate(mt.event_date) : '', workMeetTime(mt)].filter(Boolean).join(' · ');
    const tags = [];
    if (when) tags.push(`<span class="wk2-tag"><bdi>${workEsc(when)}</bdi></span>`);
    if (mt.meeting_with) tags.push(`<span class="wk2-tag">👤 ${workEsc(mt.meeting_with)}</span>`);
    const isLink = mt.location && typeof isMeetingLink === 'function' && isMeetingLink(mt.location);
    // סיכה מצוירת בצבע של הערכה (לא 📍 האדום)
    if (mt.location && !isLink) tags.push(`<span class="wk2-tag wk2-place">${typeof CALX_PIN_SVG !== 'undefined' ? CALX_PIN_SVG : ''}${workEsc(mt.location)}</span>`);
    li.innerHTML = `<span class="wk2-meet-ic" aria-hidden="true">${WORK_ICO_MEET}</span>
        <button type="button" class="wk2-main"><span class="wk2-title">${workEsc(workMeetTitle(mt))}</span>${tags.length ? `<span class="wk2-tags">${tags.join('')}</span>` : ''}</button>
        ${isLink && typeof meetingLinkHref === 'function' ? `<a class="wk2-link" href="${workEsc(meetingLinkHref(mt.location))}" target="_blank" rel="noopener" aria-label="${workEsc(t('meetings_join_link'))}" title="${workEsc(t('meetings_join_link'))}">🔗</a>` : ''}
        ${!isLink && typeof calxHasNav === 'function' && calxHasNav(mt.location) ? `<button type="button" class="wk2-nav" title="${workEsc(String(mt.location).trim())}" aria-label="${workEsc(calxNavAria(mt.location))}">${CALX_PIN_SVG}</button>` : ''}`;
    li.querySelector('.wk2-main').onclick = () => { if (typeof openEditCalendarEvent === 'function') openEditCalendarEvent(mt); };
    // 📍 Waze / מפות לפגישה עם כתובת (בקשתה 2026-12-17)
    const nav = li.querySelector('.wk2-nav');
    if (nav) nav.onclick = e => { e.stopPropagation(); calxOpenNav(mt.location); };
    return li;
}
if (typeof loadMeetingsWeek === 'function') {
    const workOrigMeet = loadMeetingsWeek;
    loadMeetingsWeek = async function () { const r = await workOrigMeet.apply(this, arguments); if (document.getElementById('work-list')) workMeetingsLoad(); return r; };
}
function workNewMenuOutside(e) { if (!e.target.closest('.wk2-new-menu, .wk2-new-btn')) workCloseNewMenu(); }
function workCloseNewMenu() {
    document.querySelectorAll('.wk2-new-menu').forEach(m => m.remove());
    document.querySelectorAll('.wk2-new-btn[aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false'));
    document.removeEventListener('click', workNewMenuOutside, true);
}
function workOpenNewMenu(btn) {
    if (document.querySelector('.wk2-new-menu')) { workCloseNewMenu(); return; }
    const m = document.createElement('div');
    m.className = 'wk2-new-menu';
    m.setAttribute('role', 'menu');
    m.innerHTML = `<button type="button" role="menuitem" data-new="task">${WORK_ICO_TASK}<span>${workEsc(t('work_new_title'))}</span></button><button type="button" role="menuitem" data-new="proj">${WORK_ICO_PROJ}<span>${workEsc(t('work_new_proj'))}</span></button>${typeof openAddMeeting === 'function' ? `<button type="button" role="menuitem" data-new="meet">${WORK_ICO_MEET}<span>${workEsc(t('work_new_meet'))}</span></button>` : ''}`;
    // הכותרת של הכרטיס מקפלת אותו בלחיצה - לחיצה בתפריט לא עוברת אליה
    m.addEventListener('click', e => {
        e.stopPropagation();
        const b = e.target.closest('[data-new]');
        if (!b) return;
        workCloseNewMenu();
        if (b.dataset.new === 'proj') workOpenProjectEditor();
        else if (b.dataset.new === 'meet') openAddMeeting();
        else workOpenEditor(null);
    });
    m.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); workCloseNewMenu(); btn.focus(); } });
    btn.parentElement.appendChild(m);
    btn.setAttribute('aria-expanded', 'true');
    setTimeout(() => document.addEventListener('click', workNewMenuOutside, true), 0);
    m.querySelector('button').focus();
}
// 📁 פרויקט חדש: שם, המשימות שבו (שורה לכל משימה) ועד מתי - כל המשימות נשמרות עם שם הפרויקט
function workOpenProjectEditor() {
    document.querySelectorAll('.wk2-ov').forEach(x => x.remove());
    const st = { name: '', tasks: ['', ''], due: '' };
    const projects = [...new Set(workCache.map(it => workW(it).proj).filter(Boolean))];
    const ov = document.createElement('div');
    ov.className = 'wk2-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', t('work_new_proj'));
    const draw = () => {
        ov.innerHTML = `<div class="wk2-sheet">
            <div class="wk2-sheet-top"><b>${workEsc(t('work_new_proj'))}</b><button type="button" class="wk2-x" data-e="close" aria-label="${workEsc(t('close_btn'))}">✕</button></div>
            <span class="wk2-label">${workEsc(t('work_proj_name'))}</span>
            <input type="text" class="wk2-in wk2-title-in" id="wk2-p-name" maxlength="40" list="wk2-pp-list" value="${workEsc(st.name)}" aria-label="${workEsc(t('work_proj_name'))}" autocomplete="off">
            <datalist id="wk2-pp-list">${projects.map(p => `<option value="${workEsc(p)}">`).join('')}</datalist>
            <span class="wk2-label">${workEsc(t('work_proj_tasks'))}</span>
            <div class="wk2-steps">${st.tasks.map((s, i) => `<div class="wk2-step"><input type="text" class="wk2-in" data-pt="${i}" maxlength="500" value="${workEsc(s)}" placeholder="${workEsc(t('work_title_ph'))}" aria-label="${workEsc(t('work_title_ph'))}" autocomplete="off">${st.tasks.length > 1 ? `<button type="button" class="wk2-x" data-pt-del="${i}" aria-label="${workEsc(t('workout_delete_btn'))}">✕</button>` : ''}</div>`).join('')}
                <button type="button" class="wk2-add-step" data-e="add">${workEsc(t('work_proj_add'))}</button></div>
            <span class="wk2-label">${workEsc(t('work_f_due'))}</span>
            <input type="date" class="wk2-in" id="wk2-p-due" value="${workEsc(st.due)}" aria-label="${workEsc(t('work_f_due'))}">
            <div class="action-buttons-wrap"><button type="button" class="btn-primary" data-e="save">${workEsc(t('save_generic'))}</button><button type="button" class="btn-clear-specific" data-e="close">${workEsc(t('cancel_btn'))}</button></div>
        </div>`;
    };
    const read = () => {
        const n = ov.querySelector('#wk2-p-name'); if (n) st.name = n.value;
        ov.querySelectorAll('[data-pt]').forEach(inp => { st.tasks[+inp.dataset.pt] = inp.value; });
        const du = ov.querySelector('#wk2-p-due'); if (du) st.due = du.value;
    };
    const focusRow = i => { const ins = ov.querySelectorAll('[data-pt]'); (ins[i] || ins[ins.length - 1])?.focus(); };
    const addRow = () => { read(); st.tasks.push(''); draw(); focusRow(st.tasks.length - 1); };
    draw();
    ov.addEventListener('click', async e => {
        if (e.target === ov) { ov.remove(); return; }
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.e === 'close') { ov.remove(); return; }
        if (b.dataset.e === 'add') { addRow(); return; }
        if (b.dataset.ptDel !== undefined) { read(); st.tasks.splice(+b.dataset.ptDel, 1); draw(); return; }
        if (b.dataset.e !== 'save') return;
        read();
        const name = st.name.trim().slice(0, 40);
        const tasks = st.tasks.map(s => s.trim().slice(0, 500)).filter(Boolean);
        if (!name) { showAppToast(t('work_proj_need_name'), 'error'); ov.querySelector('#wk2-p-name')?.focus(); return; }
        if (!tasks.length) { showAppToast(t('work_proj_need_task'), 'error'); focusRow(0); return; }
        b.disabled = true;
        const w = { proj: name };
        if (st.due) w.due = st.due;
        const ok = await workInsertMany(tasks, w);
        if (!ok) { b.disabled = false; return; }
        ov.remove();
        workFilter = name;
        workRefreshAll();
    });
    // Enter בשם עובר למשימה הראשונה, ובמשימה - שורה חדשה (בשורה האחרונה שכבר כתוב בה משהו)
    ov.addEventListener('keydown', e => {
        if (e.key === 'Escape') { ov.remove(); return; }
        if (e.key !== 'Enter' || e.isComposing) return;
        if (e.target.id === 'wk2-p-name') { e.preventDefault(); focusRow(0); return; }
        if (e.target.dataset && e.target.dataset.pt !== undefined) {
            e.preventDefault();
            const i = +e.target.dataset.pt;
            if (i < st.tasks.length - 1) focusRow(i + 1);
            else if (e.target.value.trim()) addRow();
        }
    });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    setTimeout(() => ov.querySelector('#wk2-p-name')?.focus(), 60);
}

// ---------- ✏️ חלון המשימה ----------
function workOpenEditor(item) {
    document.querySelectorAll('.wk2-ov').forEach(x => x.remove());
    const today = workToday();
    const d = item ? JSON.parse(JSON.stringify(workW(item))) : {};
    let content = item ? item.content : (document.getElementById('wk2-quick')?.value || '').trim();
    if (!item && content) { const p = workParse(content); content = p.content; Object.assign(d, p.w); }
    d.steps = Array.isArray(d.steps) ? d.steps : [];
    const cal = d.cal && typeof d.cal === 'object' ? { ...d.cal } : null;
    let calOn = !!cal;
    const calD = cal || { date: d.due || d.date || today, time: '09:00', rem: 10 };
    const ov = document.createElement('div');
    ov.className = 'wk2-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', t(item ? 'work_edit_title' : 'work_new_title'));
    const projects = [...new Set(workCache.map(it => workW(it).proj).filter(Boolean))];
    // ✓ מתי הושלמה - מוצג רק כאן, בחלון העריכה (בקשתה 2026-12-05)
    const doneDate = item && item.is_completed && !workIsRep(workW(item)) ? workDoneDate(item) : null;
    const draw = () => {
        const whenKey = workIsRep(d) ? 'rep' : d.date === today ? 'today' : d.date === workAddDays(today, 1) ? 'tomorrow' : d.date ? 'date' : 'none';
        const estOther = d.est && !WORK_EST.includes(Number(d.est));
        ov.innerHTML = `<div class="wk2-sheet">
            <div class="wk2-sheet-top"><b>${workEsc(t(item ? 'work_edit_title' : 'work_new_title'))}</b>${item ? `<button type="button" class="wk2-pill" data-e="focus">⏱ ${workEsc(t('work_focus_btn'))}</button>` : ''}<button type="button" class="wk2-x" data-e="close" aria-label="${workEsc(t('close_btn'))}">✕</button></div>
            ${doneDate ? `<span class="wk2-done-on">✓ ${workEsc(t('work_done_on').replace('{date}', workFmtDate(doneDate)))}</span>` : ''}
            <div class="wk2-title-wrap" data-emoji-host><textarea class="wk2-in wk2-title-in" id="wk2-e-title" rows="2" maxlength="500" placeholder="${workEsc(t('work_title_ph'))}" aria-label="${workEsc(t('work_title_ph'))}">${workEsc(content)}</textarea>${typeof emojiPickBtnHtml === 'function' ? emojiPickBtnHtml('wk2-e-title', 'wk2-emo') : ''}</div>
            <span class="wk2-label">${workEsc(t('work_f_when'))}</span>
            <div class="wk2-chips">${[['today', t('work_today')], ['tomorrow', t('work_tomorrow')], ['date', '📅 ' + t('work_date')], ['none', t('work_nodate')]].map(([k, l]) => `<button type="button" class="wk2-chip${whenKey === k ? ' is-on' : ''}" data-when="${k}">${workEsc(l)}</button>`).join('')}</div>
            ${whenKey === 'date' ? `<input type="date" class="wk2-in" id="wk2-e-date" value="${workEsc(d.date || today)}" aria-label="${workEsc(t('work_date'))}">` : ''}
            <span class="wk2-label">${workEsc(t('work_f_repeat'))}</span>
            <div class="wk2-chips">${[['', t('work_rep_none')], ['w', t('work_rep_w')], ['m', t('work_rep_m')]].map(([k, l]) => `<button type="button" class="wk2-chip${(d.rep || '') === k ? ' is-on' : ''}" data-rep="${k}">${workEsc(l)}</button>`).join('')}</div>
            ${d.rep === 'w' ? `<div class="wk2-chips wk2-days">${[0, 1, 2, 3, 4, 5, 6].map(i => `<button type="button" class="wk2-chip${(d.days || []).includes(i) ? ' is-on' : ''}" data-day="${i}" aria-pressed="${(d.days || []).includes(i)}">${workEsc(workDayShort(i))}</button>`).join('')}</div>` : ''}
            ${d.rep === 'm' ? `<label class="wk2-inline">${workEsc(t('work_rep_mday_label'))}<input type="number" class="wk2-in wk2-num" id="wk2-e-mday" min="1" max="31" value="${workEsc(d.mday || Number(today.slice(8)))}"></label>` : ''}
            <span class="wk2-label">${workEsc(t('work_f_urg'))}</span>
            <div class="wk2-chips">${WORK_URG.map(k => `<button type="button" class="wk2-chip wk2-urg-${k}${d.urg === k ? ' is-on' : ''}" data-urg="${k}">● ${workEsc(t('work_urg_' + k))}</button>`).join('')}</div>
            <span class="wk2-label">${workEsc(t('work_f_due'))}</span>
            <div class="wk2-inline-row"><input type="date" class="wk2-in" id="wk2-e-due" value="${workEsc(d.due || '')}" aria-label="${workEsc(t('work_f_due'))}">${d.due ? `<button type="button" class="wk2-x" data-e="nodue" aria-label="${workEsc(t('work_nodate'))}">✕</button>` : ''}</div>
            <label class="wk2-switch"><input type="checkbox" id="wk2-e-cal"${calOn ? ' checked' : ''}><span>📅 ${workEsc(t('work_f_cal'))}</span></label>
            ${calOn ? `<div class="wk2-inline-row"><input type="date" class="wk2-in" id="wk2-e-caldate" value="${workEsc(calD.date)}" aria-label="${workEsc(t('work_date'))}"><input type="time" class="wk2-in" id="wk2-e-caltime" value="${workEsc(calD.time)}" aria-label="${workEsc(t('work_cal_time'))}"></div>
                <div class="wk2-chips">${[[0, t('work_rem_none')], [10, t('work_rem_10')], [60, t('work_rem_60')], [1440, t('work_rem_1440')]].map(([m, l]) => `<button type="button" class="wk2-chip${Number(calD.rem) === m ? ' is-on' : ''}" data-rem="${m}">${workEsc(l)}</button>`).join('')}</div>` : ''}
            <span class="wk2-label">${workEsc(t('work_f_est'))}</span>
            <div class="wk2-chips">${WORK_EST.map(m => `<button type="button" class="wk2-chip${Number(d.est) === m ? ' is-on' : ''}" data-est="${m}">${workEsc(m === 240 ? t('work_est_half') : workFmtMin(m))}</button>`).join('')}<button type="button" class="wk2-chip${estOther || d.estOther ? ' is-on' : ''}" data-est="other">${workEsc(t('nm_other'))}</button></div>
            ${estOther || d.estOther ? `<input type="number" class="wk2-in wk2-num" id="wk2-e-est" min="1" max="1440" value="${workEsc(estOther ? d.est : '')}" placeholder="${workEsc(t('work_est_ph'))}" aria-label="${workEsc(t('work_est_ph'))}">` : ''}
            <span class="wk2-label">${workEsc(t('work_f_steps'))}</span>
            <div class="wk2-steps">${d.steps.map((s, i) => `<div class="wk2-step${s.d ? ' is-done' : ''}"><button type="button" class="btn-complete-item${s.d ? ' checked' : ''}" data-step="${i}" aria-pressed="${!!s.d}">${s.d ? '✓' : ''}</button><input type="text" class="wk2-in" data-step-t="${i}" maxlength="120" value="${workEsc(s.t)}" aria-label="${workEsc(t('work_step_ph'))}"><button type="button" class="wk2-x" data-step-del="${i}" aria-label="${workEsc(t('workout_delete_btn'))}">✕</button></div>`).join('')}
                <button type="button" class="wk2-add-step" data-e="step">${workEsc(t('work_step_add'))}</button></div>
            <span class="wk2-label">${workEsc(t('work_f_proj'))}</span>
            <input type="text" class="wk2-in" id="wk2-e-proj" maxlength="40" list="wk2-proj-list" value="${workEsc(d.proj || '')}" aria-label="${workEsc(t('work_f_proj'))}">
            <datalist id="wk2-proj-list">${projects.map(p => `<option value="${workEsc(p)}">`).join('')}</datalist>
            <span class="wk2-label">${workEsc(t('work_f_wait'))}</span>
            <input type="text" class="wk2-in" id="wk2-e-wait" maxlength="60" value="${workEsc(d.wait || '')}" aria-label="${workEsc(t('work_f_wait'))}">
            <span class="wk2-label">${workEsc(t('work_f_note'))}</span>
            <textarea class="wk2-in" id="wk2-e-note" rows="2" maxlength="1000" aria-label="${workEsc(t('work_f_note'))}">${workEsc(d.note || '')}</textarea>
            <span class="wk2-label">${workEsc(t('work_f_link'))}</span>
            <input type="url" class="wk2-in" id="wk2-e-link" maxlength="500" value="${workEsc(d.link || '')}" inputmode="url" dir="ltr" aria-label="${workEsc(t('work_f_link'))}">
            <div class="action-buttons-wrap"><button type="button" class="btn-primary" data-e="save">${workEsc(t('save_generic'))}</button><button type="button" class="btn-clear-specific" data-e="close">${workEsc(t('cancel_btn'))}</button></div>
        </div>`;
    };
    const read = () => {
        const v = id => { const el = ov.querySelector('#' + id); return el ? el.value.trim() : null; };
        if (v('wk2-e-title') !== null) content = v('wk2-e-title');
        if (v('wk2-e-date')) d.date = v('wk2-e-date');
        if (v('wk2-e-mday')) d.mday = Math.min(31, Math.max(1, Number(v('wk2-e-mday')) || 1));
        const due = v('wk2-e-due'); if (due !== null) d.due = due || null;
        const est = v('wk2-e-est'); if (est !== null) d.est = Number(est) > 0 ? Math.min(1440, Number(est)) : (d.estOther ? null : d.est);
        ['proj', 'wait', 'note', 'link'].forEach(k => { const x = v('wk2-e-' + k); if (x !== null) d[k] = x || null; });
        ov.querySelectorAll('[data-step-t]').forEach(inp => { const s = d.steps[+inp.dataset.stepT]; if (s) s.t = inp.value.trim(); });
        if (calOn) { const cd = v('wk2-e-caldate'), ct = v('wk2-e-caltime'); if (cd) calD.date = cd; if (ct) calD.time = ct; }
    };
    draw();
    ov.addEventListener('click', async e => {
        const b = e.target.closest('button');
        if (e.target === ov) { ov.remove(); return; }
        if (!b) return;
        read();
        if (b.dataset.when) {
            const k = b.dataset.when;
            d.rep = null; d.days = null;
            d.date = k === 'today' ? today : k === 'tomorrow' ? workAddDays(today, 1) : k === 'date' ? (d.date || today) : null;
        } else if (b.dataset.rep !== undefined) {
            d.rep = b.dataset.rep || null;
            if (d.rep === 'w' && !(d.days || []).length) d.days = [workDow(d.date || today)];
            if (d.rep === 'm' && !d.mday) d.mday = Number((d.date || today).slice(8));
            if (d.rep) d.date = null;
        } else if (b.dataset.day !== undefined) {
            const i = +b.dataset.day; const set = new Set(d.days || []); if (set.has(i)) set.delete(i); else set.add(i); d.days = [...set].sort();
        } else if (b.dataset.urg) d.urg = d.urg === b.dataset.urg ? null : b.dataset.urg;
        else if (b.dataset.rem !== undefined) calD.rem = Number(b.dataset.rem);
        else if (b.dataset.est) { if (b.dataset.est === 'other') { d.estOther = true; if (WORK_EST.includes(Number(d.est))) d.est = null; } else { d.estOther = false; d.est = Number(d.est) === Number(b.dataset.est) ? null : Number(b.dataset.est); } }
        else if (b.dataset.step !== undefined) { const s = d.steps[+b.dataset.step]; if (s) s.d = !s.d; }
        else if (b.dataset.stepDel !== undefined) d.steps.splice(+b.dataset.stepDel, 1);
        else if (b.dataset.e === 'step') { d.steps.push({ t: '', d: false }); draw(); const ins = ov.querySelectorAll('[data-step-t]'); ins[ins.length - 1]?.focus(); return; }
        else if (b.dataset.e === 'nodue') d.due = null;
        else if (b.dataset.e === 'close') { ov.remove(); return; }
        else if (b.dataset.e === 'focus') { ov.remove(); workFocus(item); return; }
        else if (b.dataset.e === 'save') {
            if (!content) { showAppToast(t('work_need_title'), 'error'); ov.querySelector('#wk2-e-title')?.focus(); return; }
            b.disabled = true;
            delete d.estOther;
            d.steps = d.steps.filter(s => s.t);
            if (d.rep === 'w' && !(d.days || []).length) d.rep = null;
            if (d.link) d.link = d.link.slice(0, 500);
            const saved = await workSave(item, content.slice(0, 500), d, calOn ? calD : null);
            // משימה חדשה שהתחילה בשורה המהירה - השורה מתרוקנת (אחרת נראה כאילו לא נוסף, ומוסיפים שוב)
            if (saved && !item) { const q = document.getElementById('wk2-quick'); if (q) q.value = ''; }
            if (saved) ov.remove(); else b.disabled = false;
            return;
        } else return;
        draw();
    });
    ov.addEventListener('change', e => { if (e.target.id === 'wk2-e-cal') { read(); calOn = e.target.checked; draw(); } });
    ov.addEventListener('keydown', e => { if (e.key === 'Escape') ov.remove(); });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    setTimeout(() => { const ti = ov.querySelector('#wk2-e-title'); if (ti && !item) ti.focus(); }, 60);
}
// שמירה: המשימה, ו"ביומן ותזכורת" - אירוע ביומן (נוצר / מתעדכן / נמחק) עם התזכורת שנבחרה
async function workSave(item, content, d, cal) {
    const old = item ? workW(item).cal : null;
    if (cal) {
        const row = { event_title: `${WORK_EMOJI} ${content}`, event_date: cal.date, event_time: cal.time || null, reminder_minutes: Number(cal.rem) || null };
        if (old && old.id) {
            const { error } = await supabaseClient.from('calendar_events').update(row).eq('id', old.id).eq('user_id', currentUserId);
            if (error) { showAppToast(t('nm_save_error'), 'error'); return false; }
            d.cal = { id: old.id, date: cal.date, time: cal.time, rem: Number(cal.rem) || 0 };
        } else {
            const { data, error } = await supabaseClient.from('calendar_events').insert({ ...row, username: currentUsername, user_id: currentUserId, source: 'calendar' }).select('id').single();
            if (error || !data) { showAppToast(t('nm_save_error'), 'error'); return false; }
            d.cal = { id: data.id, date: cal.date, time: cal.time, rem: Number(cal.rem) || 0 };
        }
    } else {
        if (old && old.id) await supabaseClient.from('calendar_events').delete().eq('id', old.id).eq('user_id', currentUserId);
        d.cal = null;
    }
    let ok;
    if (item) ok = await workUpdate(item, { content, content_updated_at: new Date().toISOString() }, d);
    else ok = await workInsert(content, Object.fromEntries(Object.entries(d).filter(([, v]) => v !== null && v !== '' && !(Array.isArray(v) && !v.length))));
    if (ok && item) workRefreshAll();
    if (ok && (cal || old) && typeof loadCalendarEvents === 'function') { loadCalendarEvents(); if (typeof loadMonthlyCalendarGrid === 'function') loadMonthlyCalendarGrid(); }
    return ok;
}

// ---------- 🗓️ הטבלה השבועית: גוררים משימה ליום אחר ----------
// תחילת השבוע (לפי היום הראשון בשבוע של היומן) של תאריך כלשהו; בלי תאריך - של השבוע הזה
function workWeekStart(dateStr) {
    const fd = typeof calPrefs !== 'undefined' && calPrefs ? Number(calPrefs.firstDay) || 0 : 0;
    const ref = dateStr || workToday();
    return workAddDays(ref, -((workDow(ref) - fd + 7) % 7));
}
function workWeekHtml() {
    // 7 הימים מהיום והלאה - לתכנן קדימה (גם בסוף השבוע רואים את הימים הבאים)
    const today = workToday(), start = today;
    const days = Array.from({ length: 7 }, (_, i) => workAddDays(start, i));
    const shown = workCache.filter(it => !workFilter || workW(it).proj === workFilter);
    return `<div class="wk2-week-wrap"><div class="wk2-week">${days.map(dt => {
        const its = shown.filter(it => workOnDate(it, dt)).sort(workSort);
        // 🤝 הפגישות של היום - לא נגררות; נגיעה פותחת את הפגישה
        const mts = workMeetings.filter(mt => mt.event_date === dt);
        const meetHtml = mts.map(mt => { const tm = String(mt.event_time || '').slice(0, 5); return `<button type="button" class="wk2-wchip is-meet${mt.is_completed ? ' is-done' : ''}" data-wk2-mid="${workEsc(mt.id)}">${tm ? `<bdi>${workEsc(typeof calFmtTime === 'function' ? calFmtTime(tm) : tm)}</bdi> ` : ''}${workEsc(workMeetTitle(mt))}</button>`; }).join('');
        return `<div class="wk2-day${dt === today ? ' is-today' : ''}" data-wk2-day="${dt}"><b>${workEsc(workDayShort(workDow(dt)))} <bdi>${Number(dt.slice(8))}</bdi></b><span class="wk2-day-items">${meetHtml}${its.map(it => {
            const w = workW(it); const done = workDoneOn(it, dt);
            return `<button type="button" class="wk2-wchip${w.urg ? ` wk2-u-${w.urg}` : ''}${done ? ' is-done' : ''}${workIsRep(w) ? ' is-rep' : ''}" data-wk2-wid="${workEsc(it.id)}">${workEsc(it.content)}</button>`;
        }).join('')}</span></div>`;
    }).join('')}</div></div>`;
}
function workBindWeekDrag(grid) {
    if (!grid) return;
    let drag = null;
    // משימה של פעם אחת - גוררים ליום אחר (גם באצבע: touch-action:none על הכפתור); משימה חוזרת - רק נגיעה (פותחת אותה)
    grid.addEventListener('pointerdown', e => {
        const chip = e.target.closest('[data-wk2-wid]');
        if (!chip || (e.pointerType === 'mouse' && e.button !== 0)) return;
        const it = workCache.find(x => x.id === chip.dataset.wk2Wid);
        drag = { chip, it, x: e.clientX, y: e.clientY, moving: false, ghost: null, canMove: !!it && !workIsRep(workW(it)) };
        try { chip.setPointerCapture(e.pointerId); } catch {}
    });
    const moveGhost = (x, y) => { if (drag && drag.ghost) { drag.ghost.style.left = (x - drag.ghost.offsetWidth / 2) + 'px'; drag.ghost.style.top = (y - 18) + 'px'; } };
    grid.addEventListener('pointermove', e => {
        if (!drag) return;
        if (!drag.moving) {
            if (Math.abs(e.clientX - drag.x) < 8 && Math.abs(e.clientY - drag.y) < 8) return;
            if (!drag.canMove) { drag.cancelled = true; return; }
            drag.moving = true;
            const g = drag.chip.cloneNode(true);
            g.classList.add('wk2-ghost');
            g.style.width = drag.chip.getBoundingClientRect().width + 'px';
            document.body.appendChild(g);
            drag.ghost = g;
            drag.chip.classList.add('is-lifted');
            try { navigator.vibrate && navigator.vibrate(15); } catch {}
        }
        e.preventDefault();
        moveGhost(e.clientX, e.clientY);
        const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('.wk2-day');
        grid.querySelectorAll('.wk2-day').forEach(c => c.classList.toggle('is-over', c === over));
    });
    const end = async e => {
        if (!drag) return;
        const d = drag; drag = null;
        if (d.ghost) d.ghost.remove();
        d.chip.classList.remove('is-lifted');
        grid.querySelectorAll('.wk2-day').forEach(c => c.classList.remove('is-over'));
        if (!d.moving) { if (e.type === 'pointerup' && !d.cancelled && d.it) { d.opened = true; workOpenEditor(d.it); } return; }
        const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('.wk2-day');
        const date = over && over.dataset.wk2Day;
        if (date && d.it && date !== workW(d.it).date) { await workUpdate(d.it, null, { date, carry: null }); workRefreshAll(); }
    };
    grid.addEventListener('pointerup', end);
    grid.addEventListener('pointercancel', end);
    // מקלדת (Enter / רווח) - פותחת את המשימה
    grid.addEventListener('click', e => {
        const chip = e.target.closest('[data-wk2-wid]');
        if (!chip || e.detail !== 0) return;
        const it = workCache.find(x => x.id === chip.dataset.wk2Wid);
        if (it) workOpenEditor(it);
    });
}

// ---------- ⏱️ טיימר פוקוס ----------
function workFocus(item) {
    if (!item) return;
    document.querySelectorAll('.wk2-fov').forEach(x => x.remove());
    clearInterval(workFocusT && workFocusT.timer);
    let total = 25 * 60, left = total, running = false, end = 0;
    const ov = document.createElement('div');
    ov.className = 'wk2-fov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', t('work_focus_btn'));
    const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const draw = () => {
        const pct = total ? (1 - left / total) : 0;
        ov.innerHTML = `<div class="wk2-fcard">
            <button type="button" class="wk2-x" data-f="close" aria-label="${workEsc(t('close_btn'))}">✕</button>
            <p class="wk2-ftitle">${workEsc(item.content)}</p>
            <div class="wk2-fring" style="--p:${(pct * 360).toFixed(1)}deg"><b aria-live="off"><bdi>${fmt(left)}</bdi></b></div>
            ${left > 0 ? `${running ? '' : `<div class="wk2-chips wk2-fmins">${[15, 25, 45].map(m => `<button type="button" class="wk2-chip${total === m * 60 ? ' is-on' : ''}" data-f-min="${m}">${workEsc(t('work_est_min').replace('{n}', m))}</button>`).join('')}</div>`}
                <div class="action-buttons-wrap"><button type="button" class="btn-primary" data-f="${running ? 'pause' : 'start'}">${workEsc(t(running ? 'work_focus_pause' : left < total ? 'work_focus_resume' : 'work_focus_start'))}</button>${left < total ? `<button type="button" class="btn-clear-specific" data-f="close">${workEsc(t('work_focus_stop'))}</button>` : ''}</div>`
            : `<p class="wk2-fq">${workEsc(t('work_focus_done_q'))}</p><div class="action-buttons-wrap"><button type="button" class="btn-primary" data-f="done">${workEsc(t('work_focus_yes'))}</button><button type="button" class="btn-clear-specific" data-f="close">${workEsc(t('work_focus_no'))}</button></div>`}
        </div>`;
    };
    const tick = () => {
        left = Math.max(0, Math.round((end - Date.now()) / 1000));
        if (left <= 0) { running = false; clearInterval(workFocusT.timer); try { navigator.vibrate && navigator.vibrate([250, 120, 250]); } catch {} }
        draw();
    };
    workFocusT = { timer: null };
    ov.addEventListener('click', async e => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.fMin) { total = left = Number(b.dataset.fMin) * 60; draw(); return; }
        const a = b.dataset.f;
        if (a === 'start') { running = true; end = Date.now() + left * 1000; clearInterval(workFocusT.timer); workFocusT.timer = setInterval(tick, 500); draw(); }
        else if (a === 'pause') { running = false; clearInterval(workFocusT.timer); left = Math.max(0, Math.round((end - Date.now()) / 1000)); draw(); }
        else if (a === 'close') { clearInterval(workFocusT.timer); ov.remove(); }
        else if (a === 'done') { clearInterval(workFocusT.timer); ov.remove(); await workSetDone(item, true); }
    });
    draw();
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
}

// ---------- 🌟 סיכום השבוע ----------
// דוח פשוט, בלי גביע ובלי "הישג" (בקשתה 2026-12-05: "שיהיה רק דוח שאפשר לשתף נגיד לתמונה או לשיתוף רגיל וזהו"):
// תמונה של הדוח בבורר השיתוף - שם שומרים אותה כתמונה או משתפים כטקסט
function workDoneDate(it) { const w = workW(it); return w.doneAt ? getLocalDateString(new Date(w.doneAt)) : null; }
// כל התאריכים שבהם משימה הושלמה (חוזרת - כל הימים שסומנו; של פעם אחת - היום שבו הושלמה)
function workDoneDates(it) {
    const w = workW(it);
    if (workIsRep(w)) return (w.doneOn || []).filter(Boolean);
    const d = it.is_completed ? workDoneDate(it) : null;
    return d ? [d] : [];
}
// 🗂️ היסטוריית סיכומי השבוע (בקשתה 2026-12-05: "תשאיר שם סיכומי שבוע + היסטוריה"): השבועות הקודמים שהושלם בהם משהו,
// מהחדש לישן - נגיעה בשבוע פותחת את הסיכום שלו
function workPastWeeks() {
    const cur = workWeekStart();
    const map = new Map();
    workCache.forEach(it => workDoneDates(it).forEach(d => {
        if (d >= cur) return;
        const ws = workWeekStart(d);
        map.set(ws, (map.get(ws) || 0) + 1);
    }));
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 12).map(([start, n]) => ({ start, n }));
}
async function workSummary(weekStart) {
    // שבוע קודם - מההתחלה שלו ועד הסוף; השבוע הזה - עד היום
    const past = !!weekStart && weekStart < workWeekStart();
    const start = past ? weekStart : workWeekStart(), end = past ? workAddDays(weekStart, 6) : workToday();
    const inWeek = d => d && d >= start && d <= end;
    const doneList = [];
    workCache.forEach(it => workDoneDates(it).filter(inWeek).forEach(d => doneList.push({ t: it.content, d })));
    doneList.sort((a, b) => a.d.localeCompare(b.d));
    const carried = workCache.filter(it => !it.is_completed && (Number(workW(it).carry) || 0) > 0).length;
    const open = workCache.filter(it => !workIsRep(workW(it)) && !it.is_completed).length;
    const title = t('work_sum_eyebrow');
    const range = `${workFmtDate(start)} – ${workFmtDate(end)}`;
    const line1 = t(past ? 'work_sum_done' : 'work_sum_title').replace('{n}', doneList.length);
    // כמה עברו ליום אחר / עוד פתוחות - רק על השבוע הזה (על שבוע שעבר אין לזה משמעות)
    const line2 = past ? '' : t('work_sum_desc').replace('{c}', carried).replace('{o}', open);
    const text = [`${WORK_EMOJI} ${typeof shareBold === 'function' ? shareBold(title) : title}`, range, '', line1, ...(line2 ? [line2] : []),
        ...(doneList.length ? ['', ...doneList.map(x => `✓ ${x.t}`)] : []), '', '💜'].join('\n');
    if (typeof scStart !== 'function' || typeof openSharePicker !== 'function') {
        if (typeof openSharePicker === 'function') openSharePicker(text, { subject: title });
        return;
    }
    await scFontsReady();
    const st = scStyle();
    const m = scMeasurer(scF(st, 600, 34));
    const rows = doneList.slice(0, 14).map(x => ({ lines: scWrap(m, x.t, SC_W - SC_PAD * 2 - 230, 2), d: x.d }));
    const statsH = line2 ? 196 : 120;
    const listH = rows.length ? 30 + rows.reduce((a, r) => a + r.lines.length * 46 + 18, 0) + 20 : 0;
    const H = Math.max(1080, scHeadHeight(st, title, range) + statsH + 24 + listH + 120);
    const { canvas, ctx, s } = scStart(H);
    let y = scHead(ctx, s, title, range);
    // שלושה מספרים: הושלמו / עברו ליום אחר / עוד פתוחות (בשבוע קודם - רק הושלמו)
    scGlass(ctx, s, SC_PAD, y, SC_W - SC_PAD * 2, statsH, 28);
    ctx.textAlign = 'start';
    const sx = s.rtl ? SC_W - SC_PAD - 36 : SC_PAD + 36;
    ctx.fillStyle = s.ink;
    ctx.font = scF(s, 800, 50);
    ctx.fillText(wkFitText(ctx, line1, SC_W - SC_PAD * 2 - 72), sx, y + 70);
    if (line2) {
        ctx.fillStyle = s.sub;
        ctx.font = scF(s, 600, 34);
        ctx.fillText(wkFitText(ctx, line2, SC_W - SC_PAD * 2 - 72), sx, y + 140);
    }
    y += statsH + 24;
    if (rows.length) {
        scGlass(ctx, s, SC_PAD, y, SC_W - SC_PAD * 2, listH, 28);
        let ly = y + 30 + 23;
        rows.forEach(r => {
            ctx.textAlign = 'start';
            ctx.fillStyle = wkRgba(s.pink, 1);
            ctx.font = scF(s, 800, 34);
            ctx.fillText('✓', sx, ly);
            ctx.fillStyle = s.ink;
            ctx.font = scF(s, 600, 34);
            r.lines.forEach((l, i) => ctx.fillText(l, s.rtl ? sx - 50 : sx + 50, ly + i * 46));
            ctx.fillStyle = s.sub;
            ctx.font = scF(s, 600, 28);
            ctx.textAlign = 'end';
            ctx.fillText(calFmtDateSafe(r.d, { weekday: 'short', day: 'numeric' }), s.rtl ? SC_PAD + 36 : SC_W - SC_PAD - 36, ly);
            ly += r.lines.length * 46 + 18;
        });
    }
    scFoot(ctx, s, H);
    await scOpenShare(canvas, text, 'not10-work-week.jpg', title);
}

// ---------- 🔗 "השגרה שלי" ו"היום שלי" (למי שבחר במתג למטה) ----------
function workLinkedToday() {
    const link = workLink();
    if (link === 'off') return [];
    const today = workToday();
    const items = workCache.filter(it => {
        const w = workW(it);
        if (!workIsRep(w) && it.is_completed && !(w.doneAt && getLocalDateString(new Date(w.doneAt)) === today)) return false;
        if (w.wait) return false;
        // "כל היום" = כל מה שברשימה של היום: 3 החשובות, היום, וגם המשימות בלי תאריך (בקשתה 2026-12-05: "אם זה כל היום אז שכל
        // המשימות באמת יהיו"). מה שמתוכנן ליום אחר ומה שבהמתנה - לא
        return link === 'top' ? w.top === today : (workIsToday(it) || (!workIsRep(w) && !w.date));
    });
    return items.sort(workSort).slice(0, link === 'top' ? 3 : 30);
}
// האירועים ביומן של המשימות המחוברות - "היום שלי" לא מציג אותם פעמיים
function workLinkedCalIds() {
    const today = workToday();
    return new Set(workLinkedToday().map(it => workW(it).cal).filter(c => c && c.id && c.date === today).map(c => c.id));
}
function workMyDayItems() {
    if (typeof myDayRow !== 'function') return [];
    const today = workToday();
    return workLinkedToday().map(it => {
        const done = workDoneOn(it, today);
        const w = workW(it);
        const time = w.cal && w.cal.date === today ? String(w.cal.time || '').slice(0, 5) : '';
        return {
            kind: 'task', group: 'tasks', minutes: time ? scheduleTimeToMinutes(time) : null, done, checkable: true, title: it.content,
            toggle: checked => workSetDone(it, checked),
            build: () => myDayRow({ done, time, text: it.content, icon: WORK_ICON, tag: t('calx_cal_s_work'), kindClass: 'work', onchange: checked => workSetDone(it, checked), onopen: () => workOpenEditor(it) }),
        };
    });
}
function workRoutineSection() {
    const items = workLinkedToday();
    if (!items.length) return null;
    const today = workToday();
    const sec = document.createElement('div');
    sec.className = 'daily-board-bucket-section wk2-routine';
    sec.innerHTML = `<div class="daily-board-bucket-header">${WORK_ICON} ${workEsc(t('work_title'))}</div>`;
    items.forEach(it => {
        const done = workDoneOn(it, today);
        const w = workW(it);
        const time = w.cal && w.cal.date === today ? String(w.cal.time || '').slice(0, 5) : '';
        const row = document.createElement('div');
        row.className = 'daily-board-item-row';
        row.innerHTML = `<button type="button" class="btn-complete-item daily-board-item-check${done ? ' checked' : ''}" aria-pressed="${done}" aria-label="✓ ${workEsc(it.content)}">${done ? '✓' : ''}</button><span class="daily-board-item-time">${workEsc(time)}</span><button type="button" class="daily-board-item-title">${w.top === today ? '★ ' : ''}${workEsc(it.content)}</button>`;
        row.querySelector('.daily-board-item-check').onclick = () => workSetDone(it, !done);
        row.querySelector('.daily-board-item-title').onclick = () => workOpenEditor(it);
        sec.appendChild(row);
    });
    return sec;
}

// ➕ בכותרת "משימות לעבודה" - החלון של המשימה (במקום חלון הפתק הכללי)
if (typeof openCenterAdder === 'function') {
    const workOrigAdder = openCenterAdder;
    openCenterAdder = function (type, ...rest) { if (type === 'work') { workOpenEditor(null); return; } return workOrigAdder.call(this, type, ...rest); };
}
