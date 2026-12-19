// ===== 🤝 אתגר עם חבר =====
// בחירתה 2026-12-19 (רעיון 30 "אתגר עם חבר – הזמנה קצרה ואישית לשלוח לחבר שרוצה להצטרף לאתגר"), ובהמשך: "אני רוצה שתפתח
// יותר שזו תהיה אפליקציה שיתופית ואני לא רוצה שתראה יותר מידי מהנוריש"; ובשאלה מי יכול להצטרף: "כל מי שיש לו את האפליקציה".
//
// איך זה עובד:
// • מי שבאתגר של NOT10 Nourish+ לוחץ/ת בגיליון האתגר על "אתגר עם חבר": בוחרים שם שכולם יראו, ההזמנה כתובה מראש
//   (ואפשר לבקש הזמנה אישית עם AI - פעולת AI אחת, friend-invite-ai), ושולחים קישור app.not10.ai/?fc=TOKEN.
// • מי שפותח/ת את הקישור (גם בלי Nourish+) - אחרי ההתחברות רואה מי הזמין/ה, את שם האתגר והימים, בוחר/ת שם ומצטרף/ת.
// • מה רואים: רק את שם האתגר, הימים, השמות שכל אחד בחר וה-✓ של כל אחד. שום דבר אחר מ-Nourish+.
// • מי שהצטרף/ה: שורה ב"היום שלי" (בלשונית "הכול") עם ✓ להיום, ו-ⓘ פותח את כולם. מי שיצר/ה - רואה את החברים בגיליון
//   האתגר ובכרטיס שלו ב-Nourish+, וה-✓ שלו/ה מגיע לבד מהסימון באתגר (טריגר בשרת).
// הטבלאות: friend_challenges / friend_challenge_members / friend_challenge_days (supabase/sql/2026-12-19_friend_challenge.sql)

const FRC_PENDING_KEY = 'not10_pending_fc';
const FRC_TOKEN_RE = /^[A-Za-z0-9_-]{20,64}$/;
const FRC_MAX_MEMBERS = 10;
const FRC_TASK_KEYS = { no_sugar_21: 'no_sugar_5' };
const FRC_CHECK_SVG = '<svg class="frc-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// קישור עם ?fc= נשמר עד אחרי ההתחברות (כמו קישור קוד ההטבה)
(function frcCaptureLink() {
    try {
        const p = new URLSearchParams(window.location.search).get('fc');
        if (p && FRC_TOKEN_RE.test(p)) localStorage.setItem(FRC_PENDING_KEY, p);
    } catch (e) { /* בלי אחסון - פשוט בלי הקישור */ }
})();

let frcList = [];            // האתגרים המשותפים שאני בהם: { ...friend_challenges, members: [], marks: [] }
let frcLoadedFor = null;     // לאיזה חשבון נטענו
let frcLoadedAt = 0;
let frcLoading = null;
let frcSheetRefresh = null;  // גיליון "כולם" פתוח - מתרענן אחרי כל שינוי

function frcEsc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function frcFmt(n) { try { return Number(n).toLocaleString(currentLang); } catch { return String(n); } }
function frcDate(d) { return new Date(`${d}T12:00:00`); }
function frcAddDays(d, n) { const x = frcDate(d); x.setDate(x.getDate() + n); return getLocalDateString(x); }
function frcDaysBetween(a, b) { return Math.round((frcDate(b) - frcDate(a)) / 864e5); }
function frcShortDate(d) { try { return frcDate(d).toLocaleDateString(currentLang, { day: 'numeric', month: 'short' }); } catch { return d; } }
function frcKeyText(key, fallback) { const v = key ? t(key) : ''; return v && v !== key ? v : fallback; }
function frcTitle(fc) { return fc.challenge_key ? frcKeyText(`nm_ch_${fc.challenge_key}_title`, fc.title) : fc.title; }
function frcTask(fc) { const k = FRC_TASK_KEYS[fc.challenge_key] || fc.challenge_key; return k ? frcKeyText(`nm_ch_${k}_task`, frcTitle(fc)) : frcTitle(fc); }
function frcEnd(fc) { return frcAddDays(fc.start_date, fc.days - 1); }
function frcState(fc) {
    const today = getLocalDateString();
    const end = frcEnd(fc);
    const scheduled = today < fc.start_date;
    return { today, end, scheduled, ended: today > end, active: !scheduled && today <= end, dayN: scheduled ? 0 : Math.min(fc.days, frcDaysBetween(fc.start_date, today) + 1) };
}
function frcIsOwner(fc) { return fc.owner_id === currentUserId; }
function frcOwnerName(fc) { const m = fc.members.find(x => x.user_id === fc.owner_id); return m ? m.name : ''; }
function frcMyName(fc) { const m = fc.members.find(x => x.user_id === currentUserId); return m ? m.name : ''; }
// ה-✓ של מישהו. לי, כשאני יצרתי את האתגר והוא פעיל אצלי ב-Nourish+ - ישר מהסימון שם (מיד, בלי לחכות לטעינה מחדש)
function frcMarks(fc, uid) {
    if (uid === currentUserId && frcIsOwner(fc) && fc.challenge_id && typeof nmChallengesLoaded !== 'undefined' && nmChallengesLoaded
        && typeof nmChallenges !== 'undefined' && nmChallenges.some(c => c.id === fc.challenge_id && c.status === 'active')) {
        return new Set(nmChallengeDays.filter(d => d.challenge_id === fc.challenge_id && d.state === 'done').map(d => d.day));
    }
    return new Set(fc.marks.filter(d => d.user_id === uid).map(d => d.day));
}

// ---------- נתונים ----------
async function frcLoad() {
    if (!supabaseClient || !currentUserId) return;
    if (frcLoading) return frcLoading;
    const uid = currentUserId;
    frcLoading = (async () => {
        const { data: mine, error } = await supabaseClient.from('friend_challenge_members').select('challenge_id').eq('user_id', uid);
        if (error) return;
        const ids = (mine || []).map(r => r.challenge_id);
        let list = [];
        if (ids.length) {
            // מה שהסתיים לפני יותר מחודשיים - כבר לא מעניין (האתגר הכי ארוך 60 יום)
            const since = frcAddDays(getLocalDateString(), -61);
            const { data: chs, error: e2 } = await supabaseClient.from('friend_challenges')
                .select('id, owner_id, challenge_id, challenge_key, title, icon, start_date, days, token')
                .in('id', ids).gte('start_date', since);
            if (e2) return;
            const live = (chs || []).map(c => c.id);
            if (live.length) {
                const [mem, days] = await Promise.all([
                    supabaseClient.from('friend_challenge_members').select('challenge_id, user_id, name, joined_at').in('challenge_id', live).order('joined_at', { ascending: true }),
                    supabaseClient.from('friend_challenge_days').select('challenge_id, user_id, day').in('challenge_id', live),
                ]);
                if (mem.error || days.error) return;
                list = chs.map(c => ({ ...c, members: mem.data.filter(m => m.challenge_id === c.id), marks: days.data.filter(d => d.challenge_id === c.id) }));
            }
        }
        if (uid !== currentUserId) return;
        frcList = list;
        frcLoadedFor = uid;
        frcLoadedAt = Date.now();
    })();
    try { await frcLoading; } finally { frcLoading = null; }
}

// אחרי ההתחברות: טוענים, מעדכנים את "היום שלי" אם יש מה להראות, ואז קישור הזמנה שחיכה (?fc=)
async function frcAfterLogin() {
    await frcLoad();
    if (frcList.some(fc => !frcIsOwner(fc) && frcState(fc).active) && typeof loadTodayTasks === 'function') loadTodayTasks();
    setTimeout(frcHandleLink, 1200);
}
// חוזרים לאפליקציה - ה-✓ של החברים מתעדכנים (לכל היותר פעם בדקה)
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !frcList.length || Date.now() - frcLoadedAt < 60000) return;
    frcLoad().then(frcAfterChange);
});
// גיליון האתגר ב-Nourish+ נפתח - טעינה מחדש ברקע (לכל היותר פעם בחצי דקה, גם כשהטעינה נכשלת - בלי לולאה)
let frcTriedAt = 0;
function frcRefreshSoon() {
    if (frcLoading || Date.now() - Math.max(frcLoadedAt, frcTriedAt) < 30000) return;
    frcTriedAt = Date.now();
    frcLoad().then(frcAfterChange);
}
// אחרי שינוי: גיליון "כולם" (אם פתוח), Nourish+ (הגיליון והכרטיס - אם נטען) ו"היום שלי"
function frcAfterChange() {
    if (frcSheetRefresh) frcSheetRefresh();
    if (typeof nmAfterChallengeChange === 'function' && typeof nmChallengesLoaded !== 'undefined' && nmChallengesLoaded) nmAfterChallengeChange();
    else if (typeof loadTodayTasks === 'function') loadTodayTasks();
}

// ✓ להיום (או ביטול) - רק למי שהצטרף/ה; מי שיצר/ה מסמן/ת באתגר עצמו ב-Nourish+
async function frcMark(id, day, on) {
    const fc = frcList.find(x => x.id === id);
    if (!fc || frcIsOwner(fc)) return;
    const had = fc.marks.some(d => d.user_id === currentUserId && d.day === day);
    if (!!on === had) return;
    if (on) {
        const { error } = await supabaseClient.from('friend_challenge_days').insert({ challenge_id: id, user_id: currentUserId, day });
        if (error && error.code !== '23505') { showAppToast(t('error_not_connected'), 'error'); frcAfterChange(); return; }
        fc.marks.push({ challenge_id: id, user_id: currentUserId, day });
    } else {
        const { error } = await supabaseClient.from('friend_challenge_days').delete().eq('challenge_id', id).eq('user_id', currentUserId).eq('day', day);
        if (error) { showAppToast(t('error_not_connected'), 'error'); frcAfterChange(); return; }
        fc.marks = fc.marks.filter(d => !(d.user_id === currentUserId && d.day === day));
    }
    frcAfterChange();
    // כולם סימנו היום - מילה קטנה
    if (on && fc.members.length > 1 && fc.members.every(m => frcMarks(fc, m.user_id).has(day))) showAppToast(t('frc_all_today'));
}

// ---------- "היום שלי": שורה לכל אתגר משותף שהצטרפתי אליו (בלשונית "הכול") ----------
function getPeekFriendChallengeItems() {
    if (frcLoadedFor !== currentUserId) return [];
    return frcList.filter(fc => !frcIsOwner(fc)).map(fc => {
        const st = frcState(fc);
        if (!st.active) return null;
        return {
            icon: fc.icon || '🤝',
            text: frcTask(fc),
            tag: `${t('frc_tag_with').replace('{name}', frcOwnerName(fc))} · ${t('nm_ch_day_of').replace('{n}', frcFmt(st.dayN)).replace('{total}', frcFmt(fc.days))}`,
            done: frcMarks(fc, currentUserId).has(st.today),
            toggle: checked => frcMark(fc.id, st.today, checked),
            info: () => frcOpenGroup(fc.id),
            infoLabel: t('frc_see_all'),
            wrapTag: true,
        };
    }).filter(Boolean);
}

// ---------- גיליון תחתון (אותו מראה כמו הגיליונות של Nourish+, בלי לטעון אותו) ----------
function frcOpenSheet(html, cls, onClose) {
    const ov = document.createElement('div');
    ov.className = 'nm-sheet-overlay frc-overlay';
    ov.innerHTML = `<div class="nm-sheet frc-sheet${cls ? ' ' + cls : ''}" role="dialog" aria-modal="true">${html}</div>`;
    ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-close]')) { ov.remove(); if (onClose) onClose(); } });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    return ov;
}
function frcHeadHtml(icon, kind, title) {
    return `
        <span class="nm-sheet-grip" aria-hidden="true"></span>
        <div class="nm-ch-sheet-head">
            <span class="nm-ch-icon big frc-icon" aria-hidden="true">${frcEsc(icon || '🤝')}</span>
            <div><span class="nm-ch-kind">${frcEsc(kind)}</span><h4>${frcEsc(title)}</h4></div>
        </div>`;
}
function frcCap(s) { return s ? s.charAt(0).toLocaleUpperCase(currentLang) + s.slice(1) : s; }
function frcDaysLine(start, days) {
    return `${t('nm_ch_days_n').replace('{n}', frcFmt(days))} · ${frcShortDate(start)} – ${frcShortDate(frcAddDays(start, days - 1))}`;
}

// ---------- כולם: השם וה-✓ של כל אחד ----------
function frcMemberHtml(fc, m, st) {
    const marks = frcMarks(fc, m.user_id);
    const me = m.user_id === currentUserId;
    const done = Array.from(marks).filter(d => d >= fc.start_date && d <= st.end).length;
    const cells = Array.from({ length: fc.days }, (_, i) => {
        const d = frcAddDays(fc.start_date, i);
        const on = marks.has(d);
        const cls = on ? 'done' : d > st.today ? 'future' : d === st.today ? 'open' : 'past';
        return `<span class="frc-dot ${cls}${d === st.today ? ' today' : ''}" title="${frcEsc(frcShortDate(d))}">${on ? FRC_CHECK_SVG : ''}</span>`;
    }).join('');
    return `
        <div class="frc-member${me ? ' is-me' : ''}">
            <div class="frc-member-head">
                <b class="frc-name"><bdi>${frcEsc(m.name)}</bdi>${me ? `<span class="frc-me"> · ${frcEsc(t('frc_me'))}</span>` : ''}</b>
                <span class="frc-count"><bdi dir="ltr">${frcFmt(done)}/${frcFmt(fc.days)}</bdi></span>
            </div>
            <div class="frc-dots" aria-label="${frcEsc(t('nm_ch_progress_line').replace('{done}', frcFmt(done)).replace('{needed}', frcFmt(fc.days)))}">${cells}</div>
        </div>`;
}

function frcOpenGroup(id) {
    let confirmLeave = false;
    const ov = frcOpenSheet('', 'frc-group-sheet', () => { frcSheetRefresh = null; });
    const sheet = ov.querySelector('.nm-sheet');
    const render = () => {
        const fc = frcList.find(x => x.id === id);
        if (!fc) { ov.remove(); frcSheetRefresh = null; return; }
        const st = frcState(fc);
        const owner = frcIsOwner(fc);
        const rank = m => (m.user_id === currentUserId ? 0 : m.user_id === fc.owner_id ? 1 : 2);
        const members = fc.members.slice().sort((a, b) => rank(a) - rank(b));
        const doneToday = frcMarks(fc, currentUserId).has(st.today);
        const task = frcTask(fc);
        const when = st.ended ? t('frc_ended') : st.scheduled ? frcCap(t('nm_ch_starts_on').replace('{date}', frcShortDate(fc.start_date))) : t('nm_ch_day_of').replace('{n}', frcFmt(st.dayN)).replace('{total}', frcFmt(fc.days));
        sheet.innerHTML = `
            ${frcHeadHtml(fc.icon, t('frc_kind'), frcTitle(fc))}
            ${task !== frcTitle(fc) ? `<p class="frc-task">${frcEsc(task)}</p>` : ''}
            <div class="nm-ch-facts">
                <span>📅 ${frcEsc(frcDaysLine(fc.start_date, fc.days))}</span>
                <span>⏳ ${frcEsc(when)}</span>
            </div>
            <div class="frc-members">${members.map(m => frcMemberHtml(fc, m, st)).join('')}</div>
            ${!owner && st.active ? `<button type="button" class="nm-btn-primary frc-today-btn${doneToday ? ' is-on' : ''}" data-frc-today aria-pressed="${doneToday}">${doneToday ? `${FRC_CHECK_SVG} ${frcEsc(t('frc_marked_today'))}` : frcEsc(t('frc_mark_today'))}</button>` : ''}
            ${owner && !st.ended && fc.members.length < FRC_MAX_MEMBERS ? `<button type="button" class="nm-row-btn" data-frc-more>🤝 ${frcEsc(t('frc_invite_more'))}</button>` : ''}
            ${confirmLeave
                ? `<p class="nm-soft-warn">${frcEsc(t(owner ? 'frc_stop_confirm' : 'frc_leave_confirm'))}</p>
                   <button type="button" class="nm-row-btn nm-danger" data-frc-leave-yes>${frcEsc(t(owner ? 'frc_stop' : 'frc_leave'))}</button>`
                : `<button type="button" class="nm-row-btn nm-danger" data-frc-leave>${frcEsc(t(owner ? 'frc_stop' : 'frc_leave'))}</button>`}
            <button type="button" class="nm-btn-ghost" data-close>${frcEsc(t('close_btn'))}</button>`;
        const tb = sheet.querySelector('[data-frc-today]');
        if (tb) tb.addEventListener('click', async () => { tb.disabled = true; await frcMark(fc.id, st.today, !doneToday); });
        const mb = sheet.querySelector('[data-frc-more]');
        if (mb) mb.addEventListener('click', () => frcShareLink(fc));
        const lb = sheet.querySelector('[data-frc-leave]');
        if (lb) lb.addEventListener('click', () => { confirmLeave = true; render(); });
        const ly = sheet.querySelector('[data-frc-leave-yes]');
        if (ly) ly.addEventListener('click', async () => {
            ly.disabled = true;
            const q = owner
                ? supabaseClient.from('friend_challenges').delete().eq('id', fc.id).eq('owner_id', currentUserId)
                : supabaseClient.from('friend_challenge_members').delete().eq('challenge_id', fc.id).eq('user_id', currentUserId);
            const { error } = await q;
            if (error) { ly.disabled = false; showAppToast(t('error_not_connected'), 'error'); return; }
            frcList = frcList.filter(x => x.id !== fc.id);
            ov.remove();
            frcSheetRefresh = null;
            showAppToast(t(owner ? 'frc_stopped' : 'frc_left'));
            frcAfterChange();
        });
    };
    frcSheetRefresh = () => { if (!ov.isConnected) { frcSheetRefresh = null; return; } render(); };
    render();
}

// ---------- מי שיצר/ה (בתוך Nourish+): בגיליון האתגר ובכרטיס שלו ----------
function frcForChallenge(challengeId) { return frcLoadedFor === currentUserId ? frcList.find(x => x.challenge_id === challengeId && frcIsOwner(x)) || null : null; }
// בגיליון האתגר הפעיל: החברים (שם + כמה ✓) ו"לראות את כולם", או "אתגר עם חבר" כשעוד לא שותף
function frcOwnerBlockHtml(c) {
    frcRefreshSoon();
    const fc = frcForChallenge(c.id);
    if (!fc) return `<button type="button" class="nm-row-btn frc-invite-btn" data-frc-invite>🤝 ${frcEsc(t('frc_invite_btn'))}</button>`;
    const st = frcState(fc);
    const others = fc.members.filter(m => m.user_id !== currentUserId);
    const chips = others.length
        ? others.map(m => { const on = frcMarks(fc, m.user_id).has(st.today); return `<span class="frc-chip${on ? ' on' : ''}"><bdi>${frcEsc(m.name)}</bdi>${on ? FRC_CHECK_SVG : ''}</span>`; }).join('')
        : `<span class="frc-wait">${frcEsc(t('frc_waiting'))}</span>`;
    return `
        <div class="frc-owner">
            <div class="frc-owner-head"><span>🤝 ${frcEsc(t('frc_kind'))}</span><button type="button" class="nm-link-btn" data-frc-open>${frcEsc(t('frc_see_all'))}</button></div>
            <div class="frc-chips">${chips}</div>
        </div>`;
}
function frcBindOwner(root, c) {
    const ib = root.querySelector('[data-frc-invite]');
    if (ib) ib.addEventListener('click', () => frcOpenInvite(c));
    const ob = root.querySelector('[data-frc-open]');
    if (ob) ob.addEventListener('click', () => { const fc = frcForChallenge(c.id); if (fc) frcOpenGroup(fc.id); });
}
// בכרטיס האתגר (המסך של Nourish+): צ'יפ קטן "🤝 2" - רק כשכבר הצטרפו חברים
function frcCardChipHtml(c) {
    const fc = frcForChallenge(c.id);
    const n = fc ? fc.members.length - 1 : 0;
    if (n < 1) return '';
    return `<button type="button" class="nm-chip frc-card-chip" onclick="frcOpenGroup('${fc.id}')" aria-label="${frcEsc(t('frc_see_all'))}" title="${frcEsc(t('frc_see_all'))}">🤝 <bdi dir="ltr">${frcFmt(n)}</bdi></button>`;
}

// ---------- ההזמנה ----------
async function frcDefaultName() {
    try {
        const { data } = await supabaseClient.auth.getSession();
        const meta = data && data.session && data.session.user ? data.session.user.user_metadata || {} : {};
        return String(meta.full_name || meta.name || '').trim().split(/\s+/)[0].slice(0, 30);
    } catch { return ''; }
}
function frcInviteTemplate(title, days) {
    return t('frc_invite_msg').replace('{title}', title).replace('{n}', frcFmt(days));
}
async function frcOpenInvite(c) {
    const existing = frcForChallenge(c.id);
    // a challenge in the person's own words (key ai_…) has its name in the row, not in the translations
    const title = typeof nmChTitle === 'function' ? nmChTitle(c.challenge_key) : frcKeyText(`nm_ch_${c.challenge_key}_title`, c.challenge_key);
    const def = typeof nmChDef === 'function' ? nmChDef(c.challenge_key) : null;
    const icon = def ? def.icon : '🤝';
    const name = (existing && frcMyName(existing)) || await frcDefaultName();
    const ov = frcOpenSheet(`
        ${frcHeadHtml(icon, t('frc_kind'), title)}
        <div class="nm-ch-facts"><span>📅 ${frcEsc(frcDaysLine(c.start_date, c.days))}</span></div>
        <label class="nm-sheet-label" for="frc-name">${frcEsc(t('frc_name_label'))}</label>
        <input type="text" id="frc-name" class="frc-input" maxlength="30" autocomplete="given-name" value="${frcEsc(name)}">
        <label class="nm-sheet-label" for="frc-msg">${frcEsc(t('frc_msg_label'))}</label>
        <textarea id="frc-msg" class="frc-input frc-msg" rows="4" maxlength="400">${frcEsc(frcInviteTemplate(title, c.days))}</textarea>
        <button type="button" class="nm-chip frc-ai-btn" data-frc-ai>${typeof SPARK_ICON !== 'undefined' ? SPARK_ICON : ''} ${frcEsc(t('frc_ai_btn'))}</button>
        <button type="button" class="nm-btn-primary" data-frc-send>${frcEsc(t('frc_send_btn'))}</button>
        <button type="button" class="nm-btn-ghost" data-close>${frcEsc(t('close_btn'))}</button>`, 'frc-invite-sheet');
    const nameIn = ov.querySelector('#frc-name');
    const msgIn = ov.querySelector('#frc-msg');
    const aiBtn = ov.querySelector('[data-frc-ai]');
    aiBtn.addEventListener('click', () => frcAiInvite(aiBtn, msgIn, { title, task: frcTask({ challenge_key: c.challenge_key, title }), days: c.days, startsToday: c.start_date <= getLocalDateString(), name: nameIn.value.trim() }));
    const send = ov.querySelector('[data-frc-send]');
    send.addEventListener('click', async () => {
        const nm = nameIn.value.trim().slice(0, 30);
        if (!nm) { nameIn.focus(); nameIn.classList.add('frc-need'); setTimeout(() => nameIn.classList.remove('frc-need'), 900); return; }
        if (send.disabled) return;
        send.disabled = true;
        const { data: token, error } = await supabaseClient.rpc('friend_challenge_create', { p_challenge_id: c.id, p_name: nm, p_title: title, p_icon: icon });
        if (error || !FRC_TOKEN_RE.test(String(token || ''))) { send.disabled = false; showAppToast(t('error_not_connected'), 'error'); return; }
        const text = msgIn.value.trim() || frcInviteTemplate(title, c.days);
        ov.remove();
        await frcLoad();
        frcAfterChange();
        frcShareText(text, token, title);
    });
}
function frcShareText(text, token, subject) {
    openSharePicker(`${text}\n\n📲 https://${SHARE_APP_HOST}/?fc=${token}`, { footer: 'none', subject });
}
// "להזמין עוד" מגיליון "כולם": אותו קישור, עם ההזמנה המוכנה
function frcShareLink(fc) {
    frcShareText(frcInviteTemplate(frcTitle(fc), fc.days), fc.token, frcTitle(fc));
}

// ✍️ הזמנה אישית עם AI (פעולת AI אחת): מה שכבר כתוב בתיבה נשלח כטיוטה, והתשובה נכנסת לתיבה - אפשר לערוך לפני השליחה
async function frcAiInvite(btn, msgIn, ctx) {
    if (btn.disabled) return;
    btn.disabled = true;
    btn.classList.add('is-busy');
    try {
        const { data: sessionData } = await supabaseClient.auth.getSession();
        const token = sessionData && sessionData.session ? sessionData.session.access_token : null;
        if (!token) { showAppToast(t('error_not_connected'), 'error'); return; }
        const draft = msgIn.value.trim();
        const res = await fetch(`${SUPABASE_URL}/functions/v1/friend-invite-ai`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ ...ctx, draft: draft === frcInviteTemplate(ctx.title, ctx.days) ? '' : draft, lang: currentLang }),
        }).catch(() => null);
        const out = res ? await res.json().catch(() => ({})) : {};
        if (res && (res.status === 402 || out.error === 'limit_reached')) {
            if (typeof openAiTopupSheet === 'function') openAiTopupSheet();
            else showAppToast(t('ai_monthly_limit_reached'), 'error');
            return;
        }
        if (!res || !res.ok || !out.ok || !out.text) { showAppToast(t('frc_ai_fail'), 'error'); return; }
        msgIn.value = String(out.text).slice(0, 400);
        if (typeof loadAiUsage === 'function') loadAiUsage();
    } finally {
        btn.disabled = false;
        btn.classList.remove('is-busy');
    }
}

// ---------- מי שקיבל/ה קישור: הצצה והצטרפות ----------
async function frcHandleLink() {
    let tok = '';
    try { tok = localStorage.getItem(FRC_PENDING_KEY) || ''; localStorage.removeItem(FRC_PENDING_KEY); } catch (e) { return; }
    const params = new URLSearchParams(window.location.search);
    if (params.has('fc')) {
        params.delete('fc');
        window.history.replaceState({}, '', window.location.pathname + (params.toString() ? `?${params.toString()}` : '') + window.location.hash);
    }
    if (!FRC_TOKEN_RE.test(tok) || !supabaseClient || !currentUserId) return;
    const { data, error } = await supabaseClient.rpc('friend_challenge_peek', { p_token: tok });
    if (error || !data) { showAppToast(t('frc_link_bad'), 'error'); return; }
    if (data.mine || data.joined) { await frcLoad(); frcOpenGroup(data.id); return; }
    if (data.ended) { showAppToast(t('frc_link_ended')); return; }
    if (Number(data.members) >= FRC_MAX_MEMBERS) { showAppToast(t('frc_full')); return; }
    frcOpenJoin(tok, data);
}
async function frcOpenJoin(tok, p) {
    const fc = { challenge_key: p.key || '', title: p.title || '' };
    const title = frcTitle(fc);
    const task = frcTask(fc);
    const name = await frcDefaultName();
    const ov = frcOpenSheet(`
        ${frcHeadHtml(p.icon, t('frc_invite_from').replace('{name}', p.owner || ''), title)}
        ${task !== title ? `<p class="frc-task">${frcEsc(task)}</p>` : ''}
        <div class="nm-ch-facts">
            <span>📅 ${frcEsc(frcDaysLine(p.start, p.days))}</span>
            <span>🤝 ${frcEsc(t('frc_members_n').replace('{n}', frcFmt(p.members)))}</span>
        </div>
        <label class="nm-sheet-label" for="frc-join-name">${frcEsc(t('frc_name_label'))}</label>
        <input type="text" id="frc-join-name" class="frc-input" maxlength="30" autocomplete="given-name" value="${frcEsc(name)}">
        <button type="button" class="nm-btn-primary" data-frc-join>${frcEsc(t('frc_join_btn'))}</button>
        <button type="button" class="nm-btn-ghost" data-close>${frcEsc(t('nm_ch_not_now'))}</button>`, 'frc-join-sheet');
    const nameIn = ov.querySelector('#frc-join-name');
    const jb = ov.querySelector('[data-frc-join]');
    jb.addEventListener('click', async () => {
        const nm = nameIn.value.trim().slice(0, 30);
        if (!nm) { nameIn.focus(); nameIn.classList.add('frc-need'); setTimeout(() => nameIn.classList.remove('frc-need'), 900); return; }
        if (jb.disabled) return;
        jb.disabled = true;
        const { data: id, error } = await supabaseClient.rpc('friend_challenge_join', { p_token: tok, p_name: nm });
        if (error) {
            jb.disabled = false;
            const msg = String(error.message || '');
            showAppToast(t(msg.includes('full') ? 'frc_full' : msg.includes('ended') ? 'frc_link_ended' : 'error_not_connected'), 'error');
            return;
        }
        ov.remove();
        await frcLoad();
        frcAfterChange();
        showAppToast(t('frc_joined').replace('{myday}', t('today_tasks_title')));
        if (id) frcOpenGroup(id);
    });
}
