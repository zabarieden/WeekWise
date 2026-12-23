// 📖 dream-journal.js - "יומן החלומות שלי" (בקשתה 2026-12-20: "לעשות עוד יומנים כאילו יומן אחד אבל בחזון ביחד וברגע שנגיד זה
// מתממש מתגשם אז היומן הזה הופך לזכוכית כזה והוא הופך להיות בהישג ואז מה החלום החדש / וגם רעיון יומן החלומות יהיה נגיד ברשימות").
// הבחירות שלה (כולן המומלצות): לכולם בתפריט ב"רשימות"; NOT10 Nourish+ פותח את הזכוכית ואת המדף במעבר הראשון למקום הבא במפה
// (עם זיקוקים, הסבר וסיור קצר); רשימת החלומות ב"בשבילי" (dream-diary.js) נשארת ומחוברת - יומן יכול להתחיל מחלום ברשימה, וכשהוא
// מתגשם הוא מסומן גם שם; שורה במסך הבית לפי בחירה. השם - "יומן החלומות שלי" (בחירתה).
// איך זה ייראה, למה זה חשוב, צעדים קטנים, דפים מהדרך. "החלום התגשם" - היומן עובר למדף (לקריאה), ושואלים "מה החלום הבא?".
// נשמר בטבלה dream_journals (כל משתמש רואה רק את שלו)
// 📚 one book for all the dreams, a journal for each dream (her picks 2026-12-22: "ספר אחד לכל החלומות" + "לכל חלום יומן משלו",
// "מעולה תחבר בינהם בצורה טובה"): the menu opens the book (dream-diary.js); tapping a dream there opens ITS journal on top, and ✕
// goes back to the book. A journal is made the first time its dream is opened (dream_item_id, one per dream). The name, the small
// line, the category, "came true" and delete are the same in both places. Several dreams can have open journals; the home line
// shows one of them (the one turned on last)
'use strict';

const DJ_X = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';
const DJ_PEN = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
const DJ_CHECK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const DJ_BACK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const DJ_SHARE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5M7.5 8L12 3.5 16.5 8"/><path d="M5 12.5v6A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5v-6"/></svg>';
const DJ_MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
// הספר של היומן - אותו ציור כמו בפריט שבתפריט (סגול, כוכב זהב וניצוץ)
const DJ_BOOK_SVG = '<svg class="dj-book-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6.5 2.5h11A1.5 1.5 0 0 1 19 4v13.5H7a2 2 0 0 0-2 2V4a1.5 1.5 0 0 1 1.5-1.5z" fill="url(#mi-v)" stroke="#8a5cc4" stroke-width=".9" stroke-linejoin="round"/><path d="M5 19.5a2 2 0 0 1 2-2h12v4H7a2 2 0 0 1-2-2z" fill="url(#mi-g)" stroke="#8a5cc4" stroke-width=".9" stroke-linejoin="round"/><path d="M12 5.6l1.15 2.45 2.65.3-1.97 1.8.55 2.62L12 11.43l-2.38 1.34.55-2.62L8.2 8.35l2.65-.3z" fill="url(#mi-y)" stroke="#d99a1e" stroke-width=".6" stroke-linejoin="round"/><path d="M17.5 12.4Q17.75 13.55 18.9 13.8Q17.75 14.05 17.5 15.2Q17.25 14.05 16.1 13.8Q17.25 13.55 17.5 12.4z" fill="url(#mi-s)"/></svg>';

let djRows = null;          // כל היומנים של המשתמש (הפתוחים ואלה שהתגשמו), החדש קודם
let djLoadedFor = null;
let djBusy = false;
let djEditing = false;      // עריכת השם, השורה הקטנה והקטגוריה של החלום
let djCurId = null;         // the dream's journal that is open in the sheet (dream_journals.id)
let djLinkedFor = null;     // journals from before the merge got their dream in the book (djLink), per user
let djAsk = '';             // 'true' | 'delete' - שאלת האישור שפתוחה במסך
let djReadId = null;        // יומן שהתגשם שפתוח לקריאה
let djSaveT = {};           // שמירה מושהית של שדות הכתיבה
let djUnsaved = new Set();  // 💾 fields written in since the last tap on "שמירה" (the bar stays until then)

function djEsc(s) { return escapeHtmlForReport(s == null ? '' : String(s)); }
function djUid() { return Math.random().toString(36).slice(2, 10); }
function djNorm(r) { r.steps = Array.isArray(r.steps) ? r.steps : []; r.entries = Array.isArray(r.entries) ? r.entries : []; return r; }
function djCur() { return djCurId ? (djRows || []).find(r => r.id === djCurId) || null : null; }
function djOpenCur() { const r = djCur(); return r && !r.done_at ? r : null; }
function djForItem(itemId) { return itemId ? (djRows || []).find(r => r.dream_item_id === itemId) || null : null; }
function djItemOf(r) { return r && r.dream_item_id && typeof dreamItems !== 'undefined' ? dreamItems.find(d => d.id === r.dream_item_id) || null : null; }
// the dreams on the home screen (up to 3), the oldest dream first
const DJ_HOME_MAX = 3;
function djHomeRows() {
    return (djRows || []).filter(r => r.on_home && !r.done_at).sort((a, b) => String(a.created_at || '').localeCompare(String(b.created_at || ''))).slice(0, DJ_HOME_MAX);
}
// 🩶 the look of the home line (her 12-23: a silver, futuristic option next to the colors - e.g. for men): 'silver' or 'color'.
// The same on every device (sync-prefs.js). In light mode the colors follow the theme (theme.css .home-dream-line)
const DJ_HOME_LOOKS = ['color', 'silver'];
function djHomeLookKey() { return 'weekwise_dj_home_look_' + (currentUserId || ''); }
function djHomeLook() { try { return localStorage.getItem(djHomeLookKey()) === 'silver' ? 'silver' : 'color'; } catch { return 'color'; } }
function djHomeLookHtml(r) {
    const cur = djHomeLook();
    return `<div class="dj-look-row${r.on_home ? '' : ' hidden'}" role="radiogroup" aria-label="${djEsc(t('dj_home_look'))}"><span class="dj-look-lbl">${djEsc(t('dj_home_look'))}</span><span class="dj-look-chips">${DJ_HOME_LOOKS.map(k => `<button type="button" class="dj-look-chip is-${k}${cur === k ? ' is-on' : ''}" role="radio" aria-checked="${cur === k}" data-djlook="${k}"><i aria-hidden="true"></i>${djEsc(t('dj_home_look_' + k))}</button>`).join('')}</span></div>`;
}
function djDoneRows() { return (djRows || []).filter(r => r.done_at).sort((a, b) => String(b.done_at).localeCompare(String(a.done_at))); }
function djDate(v) {
    if (!v) return '';
    const d = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(v + 'T12:00:00') : new Date(v);
    try { return d.toLocaleDateString(currentLang || undefined, { day: 'numeric', month: 'long', year: 'numeric' }); } catch { return String(v).slice(0, 10); }
}
// 🔮 הזכוכית והמדף - מתנה של NOT10 Nourish+ (נפתחת במעבר הראשון למקום הבא במפה, djGlassCheck). החשבון של המפתחת עם "הכול פתוח" - גם
function djGlassOn() { return !!(typeof calPrefs !== 'undefined' && calPrefs && calPrefs.djGlass) || (typeof devOpenAll === 'function' && devOpenAll()); }
function djCatIcon(c) { return typeof dreamIcon === 'function' && typeof DREAM_CATS !== 'undefined' && DREAM_CATS.includes(c) ? dreamIcon(c) : ''; }
function djMicHtml(id) {
    if (!(typeof homeSpeechSupported === 'function' && homeSpeechSupported())) return '';
    return `<button type="button" class="dictate-btn dj-mic" onclick="toggleDictation('${id}', this)" aria-pressed="false" aria-label="${djEsc(t('dictation_btn_aria'))}" title="${djEsc(t('dictation_btn_aria'))}">${DJ_MIC}</button>`;
}

// ---------- השרת ----------
async function djLoad(force) {
    if (typeof supabaseClient === 'undefined' || !supabaseClient || !currentUserId) return false;
    if (!force && djRows && djLoadedFor === currentUserId) return true;
    const { data, error } = await supabaseClient.from('dream_journals').select('*').eq('user_id', currentUserId).order('created_at', { ascending: false });
    if (error) return false;
    djRows = (data || []).map(djNorm);
    djLoadedFor = currentUserId;
    return true;
}
async function djUpdate(r, patch, quiet) {
    if (!r) return false;
    const row = { ...patch, updated_at: new Date().toISOString() };
    const { error } = await supabaseClient.from('dream_journals').update(row).eq('id', r.id).eq('user_id', currentUserId);
    if (error) { if (!quiet) showAppToast(t('nm_save_error'), 'error'); return false; }
    Object.assign(r, row);
    return true;
}
// the journal of a dream in the book - made the first time it's opened (a tap twice / another device: the one-per-dream index
// keeps it to one, and the one that's there is taken)
async function djEnsure(itemId) {
    const have = djForItem(itemId);
    if (have) return have;
    const it = typeof dreamItems !== 'undefined' ? dreamItems.find(x => x.id === itemId) : null;
    if (!it || !supabaseClient || !currentUserId) return null;
    const category = typeof DREAM_CATS !== 'undefined' && DREAM_CATS.includes(it.category) ? it.category : null;
    const title = String(it.text || '').trim().slice(0, 200) || t('dj_menu');
    const { data, error } = await supabaseClient.from('dream_journals').insert({ user_id: currentUserId, title, category, dream_item_id: it.id, done_at: it.done_at || null }).select().single();
    if (error || !data) { await djLoad(true); return djForItem(itemId); }
    djRows = [djNorm(data), ...(djRows || []).filter(r => r.id !== data.id)];
    return djRows[0];
}
// 🔗 journals from before the merge (2026-12-22, "no data loss"): each one gets its dream in the book - the dream with the same
// words if it's there, otherwise the dream is added to the book. "Came true" on either side is copied to the other. Once a visit
async function djLink() {
    if (!currentUserId || djLinkedFor === currentUserId || !djRows || djLoadedFor !== currentUserId) return;
    if (typeof dreamItems === 'undefined' || typeof dreamLoadedFor === 'undefined' || dreamLoadedFor !== currentUserId) return;
    djLinkedFor = currentUserId;
    const norm = s => String(s || '').trim().toLowerCase();
    try {
        for (const r of djRows.slice()) {
            let it = r.dream_item_id ? dreamItems.find(d => d.id === r.dream_item_id) : null;
            if (!it) {
                const used = new Set(djRows.map(x => x.dream_item_id).filter(Boolean));
                it = dreamItems.find(d => !String(d.category || '').startsWith('day:') && !used.has(d.id) && norm(d.text) === norm(r.title));
                if (!it) {
                    const sort = dreamItems.reduce((m, d) => Math.max(m, Number(d.sort_order) || 0), 0) + 10;
                    const category = typeof DREAM_CATS !== 'undefined' && DREAM_CATS.includes(r.category) ? r.category : null;
                    const { data, error } = await supabaseClient.from('dream_items').insert({ user_id: currentUserId, text: r.title, category, sort_order: sort, done_at: r.done_at || null }).select().single();
                    if (error || !data) { djLinkedFor = null; return; }
                    dreamItems.push(data);
                    it = data;
                }
                if (!await djUpdate(r, { dream_item_id: it.id }, true)) { djLinkedFor = null; return; }
            }
            if (r.done_at && !it.done_at) {
                const { error } = await supabaseClient.from('dream_items').update({ done_at: r.done_at }).eq('id', it.id).eq('user_id', currentUserId);
                if (!error) it.done_at = r.done_at;
            } else if (!r.done_at && it.done_at) await djUpdate(r, { done_at: it.done_at, on_home: false }, true);
        }
    } catch { djLinkedFor = null; }
}

// ---------- פתיחה / סגירה ----------
// { item } = a dream in the book (dream_items.id), { id } = a journal (the home line). Without either - the book itself
async function openDreamJournal(opts = {}) {
    if (!opts.item && !opts.id) { if (typeof openDreamDiary === 'function') openDreamDiary(); return; }
    document.querySelectorAll('.dj-ov:not(.dj-demo)').forEach(x => x.remove());
    if (typeof dreamIconDefs === 'function') dreamIconDefs();
    const ov = document.createElement('div');
    ov.className = 'dj-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', t('dj_menu'));
    ov.innerHTML = `<div class="dj-sheet">
        <header class="dj-top"><span class="dj-top-ic">${DJ_BOOK_SVG}</span><h2>${djEsc(t('dj_menu'))}</h2><button type="button" class="dj-x" aria-label="${djEsc(t('close_btn'))}">${DJ_X}</button></header>
        <div class="dj-body" id="dj-body"><div class="dj-loading" aria-hidden="true"></div></div>
        <div class="dj-savebar" hidden><button type="button" class="dj-primary dj-save-btn">${djEsc(t('save_generic'))}</button></div>
    </div>`;
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    ov.querySelector('.dj-x').addEventListener('click', closeDreamJournal);
    // 💾 "שמירה" (her pick 6, 2026-12-22): pressing it keeps the keyboard's text box focused until the save is done
    const saveBtn = ov.querySelector('.dj-save-btn');
    saveBtn.addEventListener('pointerdown', e => e.preventDefault());
    saveBtn.addEventListener('click', djSaveNow);
    ov.addEventListener('click', e => { if (e.target === ov) closeDreamJournal(); });
    ov.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); closeDreamJournal(); } });
    djEditing = false; djAsk = ''; djReadId = null; djCurId = null; djUnsaved = new Set();
    const [ok] = await Promise.all([djLoad(true), typeof dreamLoad === 'function' ? dreamLoad().catch(() => {}) : null]);
    if (!ov.isConnected) return;
    const fail = () => { const b = ov.querySelector('#dj-body'); if (b) b.innerHTML = `<p class="dj-empty-line">${djEsc(t('nm_save_error'))}</p>`; };
    if (!ok && !djRows) { fail(); return; }
    await djLink();
    const r = opts.id ? (djRows || []).find(x => x.id === opts.id) : await djEnsure(opts.item);
    if (!ov.isConnected) return;
    if (!r) { fail(); return; }
    djCurId = r.id;
    djRender();
}
function djFlush() {
    Object.keys(djSaveT).forEach(k => { clearTimeout(djSaveT[k]); });
    djSaveT = {};
    document.querySelectorAll('.dj-ov:not(.dj-demo) [data-djf]').forEach(el => djSaveField(el, true));
}
function closeDreamJournal() {
    if (typeof stopDictation === 'function') stopDictation();
    djFlush();
    djUnsaved = new Set();
    document.querySelectorAll('.dj-ov:not(.dj-demo)').forEach(x => x.remove());
    djCurId = null; djReadId = null; djAsk = ''; djEditing = false;
    djHomeRender();
    if (typeof gvRenderDream === 'function') gvRenderDream();
    // back in the book (when it's open under the journal) - the name, the glow of its sign and "came true" are up to date
    if (document.getElementById('dream-page') && typeof dreamRender === 'function') dreamRender();
}
function djBody() { return document.querySelector('.dj-ov:not(.dj-demo) #dj-body'); }

// ---------- המסך ----------
// the dream's journal (with the "Came true" shelf under it); a dream that came true - for reading
function djRender() {
    const body = djBody();
    if (!body) return;
    const cur = djCur();
    if (!cur) { closeDreamJournal(); return; }
    const read = djReadId && (djRows || []).find(r => r.id === djReadId && r.done_at);
    body.innerHTML = read ? djReadHtml(read) : cur.done_at ? djReadHtml(cur) : `${djJournalHtml(cur)}${djShelfHtml()}`;
    djWire(body);
    body.querySelectorAll('textarea.dj-ta').forEach(djGrow);
    djSaveBarSync();
}
// ---------- 💾 "שמירה" + a gold glow (her pick 6 on the options page, 2026-12-22) ----------
// While writing in "how it will look" / "why", a "Save" bar stays at the bottom of the journal. A tap saves, the box glows
// gold for a moment and "Saved in the journal" shows under it, and the bar goes. The text is still kept by itself too
// (a pause in typing, leaving the box, closing the journal), so nothing written is ever lost
function djDirtyFields() {
    const r = djOpenCur();
    return r ? [...document.querySelectorAll('.dj-ov:not(.dj-demo) [data-djf]')].filter(el => String(el.value || '') !== String(r[el.dataset.djf] || '') || djUnsaved.has(el.dataset.djf)) : [];
}
function djSaveBarSync(show) {
    const bar = document.querySelector('.dj-ov:not(.dj-demo) .dj-savebar');
    if (!bar) return;
    bar.hidden = !(show || djDirtyFields().length);
}
async function djSaveNow() {
    const fields = djDirtyFields();
    const btn = document.querySelector('.dj-ov:not(.dj-demo) .dj-save-btn');
    if (btn) btn.disabled = true;
    const results = await Promise.all(fields.map(el => djSaveField(el, true)));
    if (btn && btn.isConnected) btn.disabled = false;
    if (results.some(ok => ok === false)) return; // the error toast was shown
    fields.forEach(el => { djUnsaved.delete(el.dataset.djf); djSavedGlow(el); });
    const active = document.activeElement;
    if (active && active.matches && active.matches('[data-djf]')) active.blur();
    djSaveBarSync();
}
function djSavedGlow(el) {
    const wrap = el && el.closest('.dj-in-wrap');
    if (!wrap) return;
    wrap.classList.remove('is-saved'); void wrap.offsetWidth; wrap.classList.add('is-saved');
    setTimeout(() => wrap.classList.remove('is-saved'), 1700);
    let line = wrap.nextElementSibling;
    if (!line || !line.classList.contains('dj-saved-line')) {
        line = document.createElement('p');
        line.className = 'dj-saved-line';
        line.setAttribute('role', 'status');
        wrap.after(line);
    }
    line.innerHTML = `${DJ_CHECK}<span>${djEsc(t('dj_saved'))}</span>`;
    clearTimeout(line._t);
    line.classList.remove('is-out');
    line._t = setTimeout(() => { line.classList.add('is-out'); setTimeout(() => { if (line.classList.contains('is-out')) line.remove(); }, 450); }, 2600);
}
function djGrow(el) { el.style.height = 'auto'; el.style.height = `${Math.max(el.scrollHeight, 64)}px`; }

function djStepsHtml(r) {
    return r.steps.map(s => `<li class="dj-step${s.done ? ' is-done' : ''}" data-step="${djEsc(s.id)}">
        <button type="button" class="dj-step-check" data-djstep="${djEsc(s.id)}" aria-pressed="${!!s.done}" aria-label="${djEsc(t('dj_step_done'))}">${DJ_CHECK}</button>
        <span class="dj-step-t">${djEsc(s.t)}</span>
        <button type="button" class="dj-mini-x" data-djstepdel="${djEsc(s.id)}" aria-label="${djEsc(t('dj_step_del'))}" title="${djEsc(t('dj_step_del'))}">${DJ_X}</button>
    </li>`).join('');
}
function djPagesHtml(r, readOnly) {
    return r.entries.slice().sort((a, b) => String(b.d).localeCompare(String(a.d)) || String(b.at || '').localeCompare(String(a.at || ''))).map(p => `<li class="dj-page" data-page="${djEsc(p.id)}">
        <span class="dj-page-d">${djEsc(djDate(p.d))}</span>
        <p class="dj-page-t">${djEsc(p.t)}</p>
        ${readOnly ? '' : `<button type="button" class="dj-mini-x dj-page-x" data-djpagedel="${djEsc(p.id)}" aria-label="${djEsc(t('dj_page_del'))}" title="${djEsc(t('dj_page_del'))}">${DJ_X}</button>`}
    </li>`).join('');
}
// the dream's name, its small line from the book ("when / after what") and the category - one edit for both places
function djCoverHtml(r) {
    const it = djItemOf(r);
    const note = it && it.note ? String(it.note) : '';
    if (djEditing) {
        const cats = typeof dreamCatPickerHtml === 'function' ? dreamCatPickerHtml(r.category, 'data-djecat') : '';
        return `<section class="dj-cover is-edit">
            <input type="text" id="dj-edit-in" class="dj-in" maxlength="200" value="${djEsc(r.title)}" aria-label="${djEsc(t('dj_new_ph'))}">
            ${it ? `<input type="text" id="dj-edit-note" class="dj-in" maxlength="80" value="${djEsc(note)}" placeholder="${djEsc(t('dream_note_ph'))}" aria-label="${djEsc(t('dream_note_ph'))}">` : ''}
            ${cats}
            <div class="dj-row-btns"><button type="button" class="dj-ghost" data-djeditcancel>${djEsc(t('cancel_btn'))}</button><button type="button" class="dj-primary is-small" data-djeditsave>${djEsc(t('save_generic'))}</button></div>
        </section>`;
    }
    return `<section class="dj-cover">
        <span class="dj-cover-ic" aria-hidden="true">${djCatIcon(r.category) || DJ_BOOK_SVG}</span>
        <div class="dj-cover-main"><h3 class="dj-title">${djEsc(r.title)}</h3>${note ? `<p class="dj-note">${djEsc(note)}</p>` : ''}<p class="dj-since">${djEsc(t('dj_since').replace('{date}', djDate(r.created_at)))}</p></div>
        <button type="button" class="dj-icon-btn" data-djedit aria-label="${djEsc(t('dj_edit'))}" title="${djEsc(t('dj_edit'))}">${DJ_PEN}</button>
    </section>`;
}
function djJournalHtml(r) {
    const ask = djAsk === 'true'
        ? `<div class="dj-ask" role="group" aria-label="${djEsc(t('dj_true_q'))}"><p>${djEsc(t('dj_true_q'))}</p><div class="dj-row-btns"><button type="button" class="dj-ghost" data-djno>${djEsc(t('dj_not_yet'))}</button><button type="button" class="dj-gold" data-djyes>${djEsc(t('dj_true_yes'))}</button></div></div>`
        : djAsk === 'delete'
            ? `<div class="dj-ask" role="group" aria-label="${djEsc(t('dj_delete_q'))}"><p>${djEsc(t('dj_delete_q'))}</p><div class="dj-row-btns"><button type="button" class="dj-ghost" data-djno>${djEsc(t('dj_keep'))}</button><button type="button" class="dj-primary is-small" data-djdelyes>${djEsc(t('dj_delete_yes'))}</button></div></div>`
            : `<button type="button" class="dj-gold dj-came-true" data-djtrue>${djEsc(t('dj_came_true'))}</button>`;
    return `<div class="dj-journal" data-id="${r.id}">
        ${djCoverHtml(r)}
        <section class="dj-part"><h4><label for="dj-vision">${djEsc(t('dj_vision'))}</label></h4><div class="dj-in-wrap is-ta"><textarea id="dj-vision" class="dj-ta" data-djf="vision" maxlength="3000" rows="3" placeholder="${djEsc(t('dj_vision_ph'))}">${djEsc(r.vision)}</textarea>${djMicHtml('dj-vision')}</div></section>
        <section class="dj-part"><h4><label for="dj-why">${djEsc(t('dj_why'))}</label></h4><div class="dj-in-wrap is-ta"><textarea id="dj-why" class="dj-ta" data-djf="why" maxlength="2000" rows="2" placeholder="${djEsc(t('dj_why_ph'))}">${djEsc(r.why)}</textarea>${djMicHtml('dj-why')}</div></section>
        <section class="dj-part"><h4>${djEsc(t('dj_steps'))}${r.steps.length ? ` <bdi class="dj-count">${r.steps.filter(s => s.done).length}/${r.steps.length}</bdi>` : ''}</h4>
            <ul class="dj-steps">${djStepsHtml(r)}</ul>
            <div class="dj-add"><input type="text" id="dj-step-in" class="dj-in" maxlength="140" placeholder="${djEsc(t('dj_step_ph'))}" aria-label="${djEsc(t('dj_step_ph'))}" enterkeyhint="done"><button type="button" class="dj-plus" data-djstepadd aria-label="${djEsc(t('dj_step_add'))}" title="${djEsc(t('dj_step_add'))}">+</button></div>
        </section>
        <section class="dj-part"><h4><label for="dj-page-in">${djEsc(t('dj_pages'))}</label></h4>
            <div class="dj-in-wrap is-ta"><textarea id="dj-page-in" class="dj-ta dj-page-in" maxlength="1500" rows="2" placeholder="${djEsc(t('dj_page_ph'))}"></textarea>${djMicHtml('dj-page-in')}</div>
            <button type="button" class="dj-soft" data-djpageadd>${djEsc(t('dj_page_add'))}</button>
            <ol class="dj-pages">${djPagesHtml(r)}</ol>
        </section>
        <label class="dj-switch-row"><span>${djEsc(t('dj_on_home'))}</span><input type="checkbox" class="dj-switch" data-djhome role="switch" ${r.on_home ? 'checked' : ''}></label>
        ${djHomeLookHtml(r)}
        ${ask}
        ${djAsk ? '' : `<button type="button" class="dj-link" data-djdel>${djEsc(t('dj_delete'))}</button>`}
    </div>`;
}
// 📚 החלומות שהתגשמו: עם הזכוכית - ספרי זכוכית על מדף זכוכית; בלי - רשימה פשוטה. נגיעה פותחת לקריאה
function djShelfHtml() {
    const done = djDoneRows();
    if (!done.length) return '';
    const glass = djGlassOn();
    const books = done.map(r => glass
        ? `<button type="button" class="dj-gbook" data-djread="${r.id}"><span class="dj-gbook-ic" aria-hidden="true">${djCatIcon(r.category) || DJ_BOOK_SVG}</span><span class="dj-gbook-t">${djEsc(r.title)}</span><span class="dj-gbook-d">${djEsc(djDate(r.done_at))}</span></button>`
        : `<button type="button" class="dj-done-row" data-djread="${r.id}"><span class="dj-done-check" aria-hidden="true">${DJ_CHECK}</span><span class="dj-done-main"><span class="dj-done-t">${djEsc(r.title)}</span><span class="dj-done-d">${djEsc(t('dj_done_on').replace('{date}', djDate(r.done_at)))}</span></span></button>`).join('');
    return `<section class="dj-shelf-wrap${glass ? ' is-glass' : ''}"><h4>${djEsc(t('dj_shelf'))} <bdi class="dj-count">${done.length}</bdi></h4><div class="${glass ? 'dj-shelf' : 'dj-done-list'}">${books}</div></section>`;
}
// 📖 חלום שהתגשם - לקריאה בלבד (עם שיתוף, ומחיקה עם אישור)
function djReadHtml(r) {
    const glass = djGlassOn();
    const part = (key, text) => text ? `<section class="dj-part"><h4>${djEsc(t(key))}</h4><p class="dj-read-t">${djEsc(text)}</p></section>` : '';
    const steps = r.steps.length ? `<section class="dj-part"><h4>${djEsc(t('dj_steps'))}</h4><ul class="dj-steps is-read">${r.steps.map(s => `<li class="dj-step${s.done ? ' is-done' : ''}"><span class="dj-step-check" aria-hidden="true">${DJ_CHECK}</span><span class="dj-step-t">${djEsc(s.t)}</span></li>`).join('')}</ul></section>` : '';
    const pages = r.entries.length ? `<section class="dj-part"><h4>${djEsc(t('dj_pages'))}</h4><ol class="dj-pages">${djPagesHtml(r, true)}</ol></section>` : '';
    const ask = djAsk === 'delete'
        ? `<div class="dj-ask"><p>${djEsc(t('dj_delete_q'))}</p><div class="dj-row-btns"><button type="button" class="dj-ghost" data-djno>${djEsc(t('dj_keep'))}</button><button type="button" class="dj-primary is-small" data-djdelyes="${r.id}">${djEsc(t('dj_delete_yes'))}</button></div></div>`
        : `<button type="button" class="dj-link" data-djdel>${djEsc(t('dj_delete'))}</button>`;
    return `<div class="dj-read" data-id="${r.id}">
        <button type="button" class="dj-back" data-djback>${DJ_BACK}<span>${djEsc(t('dj_back'))}</span></button>
        <section class="dj-read-cover${glass ? ' is-glass' : ''}"><span class="dj-cover-ic" aria-hidden="true">${djCatIcon(r.category) || DJ_BOOK_SVG}</span><h3 class="dj-title">${djEsc(r.title)}</h3><p class="dj-since">${djEsc(t('dj_done_on').replace('{date}', djDate(r.done_at)))}</p><p class="dj-since">${djEsc(t('dj_since').replace('{date}', djDate(r.created_at)))}</p></section>
        ${part('dj_vision', r.vision)}${part('dj_why', r.why)}${steps}${pages}
        <button type="button" class="dj-soft dj-share-btn" data-djshare="${r.id}">${DJ_SHARE}<span>${djEsc(t('dj_share'))}</span></button>
        ${ask}
    </div>`;
}

// ---------- נגיעות ----------
function djWire(body) {
    body.onclick = async e => {
        const b = e.target.closest('button');
        if (!b || !body.contains(b)) return;
        const r = djOpenCur();
        const d = b.dataset;
        if (d.djecat !== undefined) { const on = b.getAttribute('aria-pressed') !== 'true'; body.querySelectorAll('[data-djecat]').forEach(x => x.setAttribute('aria-pressed', on && x === b)); return; }
        if (d.djedit !== undefined) { djEditing = true; djRender(); const i = document.getElementById('dj-edit-in'); if (i) i.focus(); return; }
        if (d.djeditcancel !== undefined) { djEditing = false; djRender(); return; }
        if (d.djeditsave !== undefined) { djSaveEdit(); return; }
        if (d.djstepadd !== undefined) { djAddStep(); return; }
        if (d.djstep) { djToggleStep(d.djstep, b); return; }
        if (d.djstepdel) { if (!r) return; r.steps = r.steps.filter(s => s.id !== d.djstepdel); djRender(); djUpdate(r, { steps: r.steps }); return; }
        if (d.djpageadd !== undefined) { djAddPage(); return; }
        if (d.djpagedel) {
            // נגיעה ראשונה - "למחוק?"; שנייה - נמחק (בלי חלון)
            if (!b.classList.contains('is-sure')) {
                b.classList.add('is-sure'); b.innerHTML = `<span>${djEsc(t('dj_page_del_sure'))}</span>`;
                setTimeout(() => { if (b.isConnected && b.classList.contains('is-sure')) { b.classList.remove('is-sure'); b.innerHTML = DJ_X; } }, 3500);
                return;
            }
            if (!r) return;
            r.entries = r.entries.filter(p => p.id !== d.djpagedel); djRender(); djUpdate(r, { entries: r.entries });
            return;
        }
        if (d.djtrue !== undefined) { djAsk = 'true'; djRender(); djScrollEnd(); return; }
        if (d.djdel !== undefined) { djAsk = 'delete'; djRender(); djScrollEnd(); return; }
        if (d.djno !== undefined) { djAsk = ''; djRender(); return; }
        if (d.djyes !== undefined) { djCameTrue(); return; }
        if (d.djdelyes !== undefined) { djDeleteJournal(d.djdelyes || (r && r.id)); return; }
        if (d.djread) { djReadId = d.djread; djAsk = ''; djRender(); body.scrollTop = 0; return; }
        // back: from a book on the shelf - to the dream's journal; from a dream that came true opened in the book - to the book
        if (d.djback !== undefined) { if (djReadId) { djReadId = null; djAsk = ''; djRender(); } else closeDreamJournal(); return; }
        if (d.djshare) { const row = (djRows || []).find(x => x.id === d.djshare); if (row) djShare(row); }
    };
    body.querySelectorAll('[data-djf]').forEach(el => {
        el.addEventListener('input', () => { djGrow(el); djUnsaved.add(el.dataset.djf); djSaveBarSync(true); clearTimeout(djSaveT[el.dataset.djf]); djSaveT[el.dataset.djf] = setTimeout(() => djSaveField(el), 900); });
        el.addEventListener('blur', () => djSaveField(el));
    });
    body.querySelectorAll('.dj-page-in').forEach(el => el.addEventListener('input', () => djGrow(el)));
    const stepIn = body.querySelector('#dj-step-in');
    if (stepIn) stepIn.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); djAddStep(); } });
    const editIn = body.querySelector('#dj-edit-in');
    if (editIn) editIn.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); djSaveEdit(); } });
    const home = body.querySelector('[data-djhome]');
    // up to DJ_HOME_MAX dreams on the home screen, each on its own line (her 12-22: "I put 2 dreams there and it shows only one")
    if (home) home.addEventListener('change', async () => {
        const r = djOpenCur();
        if (!r) return;
        if (home.checked && djHomeRows().filter(x => x.id !== r.id).length >= DJ_HOME_MAX) {
            home.checked = false;
            showAppToast(t('dj_home_max'));
            return;
        }
        if (!await djUpdate(r, { on_home: home.checked })) { home.checked = !home.checked; return; }
        const lookRow = body.querySelector('.dj-look-row');
        if (lookRow) lookRow.classList.toggle('hidden', !home.checked);
        djHomeRender();
    });
    body.querySelectorAll('[data-djlook]').forEach(b => b.addEventListener('click', () => {
        try { localStorage.setItem(djHomeLookKey(), b.dataset.djlook); } catch { }
        body.querySelectorAll('[data-djlook]').forEach(x => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', String(on)); });
        djHomeRender();
    }));
}
function djScrollEnd() { const b = djBody(); const a = b && b.querySelector('.dj-ask'); if (a) a.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
function djSaveField(el, now) {
    const r = djOpenCur();
    const f = el && el.dataset.djf;
    if (!r || !f || !el.isConnected && !now) return Promise.resolve(true);
    const v = String(el.value || '').slice(0, f === 'vision' ? 3000 : 2000);
    if (v === (r[f] || '')) return Promise.resolve(true);
    clearTimeout(djSaveT[f]);
    const before = r[f];
    r[f] = v;
    return djUpdate(r, { [f]: v }, true).then(ok => { if (!ok) { r[f] = before; showAppToast(t('nm_save_error'), 'error'); } return ok; });
}

async function djSaveEdit() {
    const r = djOpenCur();
    const input = document.getElementById('dj-edit-in');
    if (!r || !input) return;
    const title = String(input.value || '').trim().slice(0, 200);
    if (!title) { input.focus(); return; }
    const on = document.querySelector('.dj-ov:not(.dj-demo) [data-djecat][aria-pressed="true"]');
    const category = on ? on.dataset.djecat : null;
    const noteIn = document.getElementById('dj-edit-note');
    const it = djItemOf(r);
    if (!await djUpdate(r, { title, category })) return;
    // the same dream in the book - its name, small line and category
    if (it) {
        const patch = { text: title, category };
        if (noteIn) patch.note = String(noteIn.value || '').trim().slice(0, 80) || null;
        const { error } = await supabaseClient.from('dream_items').update(patch).eq('id', it.id).eq('user_id', currentUserId);
        if (error) showAppToast(t('nm_save_error'), 'error');
        else Object.assign(it, patch);
    }
    djEditing = false;
    djRender();
    djHomeRender();
}
// ➕ צעד קטן: השורה מתרוקנת מיד (נגיעה כפולה לא מוסיפה פעמיים), ונשמר ברקע
function djAddStep() {
    const r = djOpenCur();
    const input = document.getElementById('dj-step-in');
    const text = String(input && input.value || '').trim().slice(0, 140);
    if (!r || !text) { if (input) input.focus(); return; }
    input.value = '';
    if (r.steps.length >= 60) return;
    r.steps = [...r.steps, { id: djUid(), t: text, done: false }];
    djRender();
    const again = document.getElementById('dj-step-in');
    if (again) again.focus({ preventScroll: true });
    djUpdate(r, { steps: r.steps });
}
function djToggleStep(id, btn) {
    const r = djOpenCur();
    const s = r && r.steps.find(x => x.id === id);
    if (!s) return;
    s.done = !s.done;
    if (s.done && btn && typeof spawnGentleConfettiBurst === 'function') spawnGentleConfettiBurst(btn.closest('.dj-step') || btn, 14, undefined, undefined, ['#f4c95d', '#ffe9a8', '#c9a2ff', '#ffffff']);
    djRender();
    djUpdate(r, { steps: r.steps });
}
function djAddPage() {
    const r = djOpenCur();
    const input = document.getElementById('dj-page-in');
    const text = String(input && input.value || '').trim().slice(0, 1500);
    if (!r || !text) { if (input) input.focus(); return; }
    if (typeof stopDictation === 'function') stopDictation();
    input.value = '';
    if (r.entries.length >= 300) return;
    r.entries = [...r.entries, { id: djUid(), d: getLocalDateString(), at: new Date().toISOString(), t: text }];
    djRender();
    djUpdate(r, { entries: r.entries });
}
// "למחוק את החלום" - the journal and its dream in the book together (one dream, one place). The dream's own journal → back to
// the book; a book from the shelf → back to the journal it was opened from
async function djDeleteJournal(id) {
    const r = (djRows || []).find(x => x.id === id);
    if (!r || djBusy) return;
    djBusy = true;
    try {
        const { error } = await supabaseClient.from('dream_journals').delete().eq('id', id).eq('user_id', currentUserId);
        if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
        djRows = (djRows || []).filter(x => x.id !== id);
        if (r.dream_item_id) {
            const { error: e2 } = await supabaseClient.from('dream_items').delete().eq('id', r.dream_item_id).eq('user_id', currentUserId);
            if (!e2 && typeof dreamItems !== 'undefined') dreamItems = dreamItems.filter(x => x.id !== r.dream_item_id);
        }
        djAsk = ''; djEditing = false;
        if (id === djCurId) { closeDreamJournal(); return; }
        djReadId = null;
        djRender();
        djHomeRender();
    } finally { djBusy = false; }
}

// ---------- 🌟 "החלום התגשם" ----------
async function djCameTrue() {
    const r = djOpenCur();
    if (!r || djBusy) return;
    djBusy = true;
    try {
        djFlush();
        const now = new Date().toISOString();
        if (!await djUpdate(r, { done_at: now, on_home: false })) return;
        // the dream in the book - marked there as came true too
        if (r.dream_item_id) {
            const it = (typeof dreamItems !== 'undefined' ? dreamItems : []).find(x => x.id === r.dream_item_id);
            if (!it || !it.done_at) {
                const { error } = await supabaseClient.from('dream_items').update({ done_at: now }).eq('id', r.dream_item_id).eq('user_id', currentUserId);
                if (!error && it) it.done_at = now;
            }
        }
        djAsk = '';
        djHomeRender();
        djCelebrate(r);
    } finally { djBusy = false; }
}
// החגיגה: הספר הופך לזכוכית (כשהזכוכית פתוחה) או מקבל חותמת זהב, זיקוקים, ואז "לשתף" ו"מה החלום הבא?"
function djCelebrate(r) {
    const sheet = document.querySelector('.dj-ov:not(.dj-demo) .dj-sheet');
    if (!sheet) return;
    const glass = djGlassOn();
    sheet.querySelectorAll('.dj-cel').forEach(x => x.remove());
    const cel = document.createElement('div');
    cel.className = 'dj-cel' + (glass ? ' is-glass' : '');
    cel.setAttribute('role', 'alertdialog');
    cel.setAttribute('aria-label', t('dj_cel_title'));
    cel.innerHTML = `<div class="premium-sparkle-field" aria-hidden="true"></div>
        <div class="dj-cel-book" aria-hidden="true"><span class="dj-cel-cover">${djCatIcon(r.category) || DJ_BOOK_SVG}</span><span class="dj-cel-shine"></span>${glass ? '' : `<span class="dj-cel-stamp">${DJ_CHECK}</span>`}</div>
        <h3>${djEsc(t('dj_cel_title'))}</h3>
        <p class="dj-cel-name">${djEsc(r.title)}</p>
        <p class="dj-cel-sub">${djEsc(t(glass ? 'dj_cel_glass' : 'dj_cel_plain'))}</p>
        <div class="dj-cel-btns"><button type="button" class="dj-soft" data-share>${DJ_SHARE}<span>${djEsc(t('dj_share'))}</span></button><button type="button" class="dj-primary" data-next>${djEsc(t('dj_new_q_next'))}</button></div>`;
    sheet.appendChild(cel);
    requestAnimationFrame(() => cel.classList.add('is-in'));
    setTimeout(() => cel.classList.add('is-turned'), 900);
    if (typeof spawnUnlockFireworks === 'function') spawnUnlockFireworks(cel);
    if (typeof spawnGentleConfettiBurst === 'function') setTimeout(() => spawnGentleConfettiBurst(cel.querySelector('.dj-cel-book') || cel, 40, undefined, undefined, ['#f4c95d', '#ffe9a8', '#c9a2ff', '#ffffff', '#9fe7ff']), 950);
    cel.querySelector('[data-share]').addEventListener('click', () => djShare(r));
    // "מה החלום הבא?" - back in the book, on the line for a new dream (from the home line - the book opens)
    cel.querySelector('[data-next]').addEventListener('click', () => {
        cel.remove();
        const inBook = !!document.getElementById('dream-page');
        closeDreamJournal();
        if (!inBook) { if (typeof openDreamDiary === 'function') openDreamDiary(); return; }
        const i = document.getElementById('dream-new');
        if (i) { i.scrollIntoView({ block: 'center' }); i.focus({ preventScroll: true }); }
    });
    try { cel.querySelector('[data-next]').focus({ preventScroll: true }); } catch {}
}

// ---------- 💜 שיתוף "הגשמתי חלום" (כרטיס כתמונה + הודעה, דרך בורר השיתוף) ----------
async function djShareCard(r) {
    if (typeof scStart !== 'function' || typeof scStyle !== 'function') return null;
    try {
        await scFontsReady();
        const s0 = scStyle();
        const head = t('dj_share_title');
        const sub = t('dj_done_on').replace('{date}', djDate(r.done_at));
        const innerW = SC_W - SC_PAD * 2 - 96;
        const m = scMeasurer(scF(s0, 800, 64));
        const lines = scWrap(m, r.title, innerW);
        const boxH = 190 + lines.length * 78;
        const headH = scHeadHeight(s0, head, sub);
        const H = headH + boxH + 150;
        const { canvas, ctx, s } = scStart(H);
        let y = scHead(ctx, s, head, sub);
        const bx = SC_PAD, bw = SC_W - SC_PAD * 2;
        scGlass(ctx, s, bx, y, bw, boxH, 36);
        // ⭐ כוכב זהב באמצע למעלה
        const cx = SC_W / 2, cy = y + 78, R = 44;
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? R * 0.45 : R; ctx[i ? 'lineTo' : 'moveTo'](cx + rr * Math.cos(a), cy + rr * Math.sin(a)); }
        ctx.closePath();
        const g = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
        g.addColorStop(0, '#fff0b0'); g.addColorStop(1, '#f0a92a');
        ctx.fillStyle = g;
        ctx.shadowColor = 'rgba(240,169,42,.55)'; ctx.shadowBlur = 24;
        ctx.fill();
        ctx.restore();
        ctx.textAlign = 'center';
        ctx.fillStyle = s.ink;
        ctx.font = scF(s, 800, 64);
        let ty = y + 160;
        lines.forEach(l => { ctx.fillText(l, SC_W / 2, ty + 30); ty += 78; });
        scFoot(ctx, s, H);
        return canvas;
    } catch { return null; }
}
async function djShare(r) {
    const text = `${shareBold(t('dj_share_title'))} 💜\n\n📖 ${r.title}\n${t('dj_done_on').replace('{date}', djDate(r.done_at))}`;
    const canvas = await djShareCard(r);
    if (canvas && typeof scOpenShare === 'function') scOpenShare(canvas, text, 'dream.jpg', t('dj_share_title'));
    else openSharePicker(text, { subject: t('dj_share_title') });
}

// ---------- 🏠 השורה במסך הבית ----------
// her pick 3 (2026-12-22, neon text without a frame): a small pink neon star before "My dream:"
const DJ_HOME_STAR = '<svg viewBox="-10 -10 20 20" aria-hidden="true" focusable="false"><path d="M0 -10C1.2 -3.2 3.2 -1.2 10 0C3.2 1.2 1.2 3.2 0 10C-1.2 3.2 -3.2 1.2 -10 0C-3.2 -1.2 -1.2 -3.2 0 -10Z" fill="currentColor"/></svg>';
async function djHomeRender() {
    const el = document.getElementById('home-dream-line');
    if (!el) return;
    if (!currentUserId) { el.classList.add('hidden'); return; }
    if (djLoadedFor !== currentUserId) await djLoad();
    const rows = djHomeRows();
    if (!rows.length) { el.classList.add('hidden'); el.innerHTML = ''; return; }
    // her pick 11 (2026-12-22, "מה יותר מינימליסטי"): a line with the next small step and a circle that marks it done right
    // here; the text opens the journal. No step left (or none yet) → the dream's name, with the small star. A line per dream
    el.innerHTML = rows.map(r => {
        const next = r.steps.find(s => !s.done);
        return `<div class="hdl-row" data-dj="${djEsc(r.id)}">${next
            ? `<button type="button" class="hdl-check" data-hdlstep="${djEsc(next.id)}" aria-label="${djEsc(t('dj_step_done'))}: ${djEsc(next.t)}" title="${djEsc(t('dj_step_done'))}">${DJ_CHECK}</button><button type="button" class="hdl-open" data-hdlopen><b>${djEsc(t('dj_next_label'))}</b> <span>${djEsc(next.t)}</span></button>`
            : `<span class="hdl-ic hdl-star" aria-hidden="true">${DJ_HOME_STAR}</span><button type="button" class="hdl-open" data-hdlopen><b>${djEsc(t('dj_home_label'))}</b> <span>${djEsc(r.title)}</span></button>`}</div>`;
    }).join('');
    el.setAttribute('aria-label', t('dj_menu'));
    el.classList.toggle('is-silver', djHomeLook() === 'silver');
    el.classList.remove('hidden');
    el.querySelectorAll('.hdl-row').forEach(row => {
        const id = row.dataset.dj;
        row.querySelectorAll('[data-hdlopen]').forEach(b => b.addEventListener('click', () => openDreamJournal({ id })));
        const chk = row.querySelector('[data-hdlstep]');
        if (chk) chk.addEventListener('click', () => djHomeStepDone(id, chk.dataset.hdlstep, chk));
    });
}
// ✓ from the home screen: the circle fills gold, a little sparkle, and after a moment the next step comes up
async function djHomeStepDone(rowId, id, btn) {
    const r = djHomeRows().find(x => x.id === rowId);
    const s = r && r.steps.find(x => x.id === id);
    if (!s || s.done || btn.disabled) return;
    btn.disabled = true;
    btn.classList.add('is-done');
    if (typeof spawnGentleConfettiBurst === 'function') spawnGentleConfettiBurst(btn, 12, undefined, undefined, ['#f4c95d', '#ffe9a8', '#c9a2ff', '#ffffff']);
    s.done = true;
    const ok = await djUpdate(r, { steps: r.steps });
    if (!ok) { s.done = false; btn.disabled = false; btn.classList.remove('is-done'); return; }
    setTimeout(() => { djHomeRender(); if (typeof gvRenderDream === 'function') gvRenderDream(); }, 750);
}

// ---------- 🎁 NOT10 Nourish+: הזכוכית נפתחת במעבר הראשון למקום הבא במפה ----------
// (בקשתה: "הוא יפתח בנוריס אחרי האתגר הראשון... ומהעולם הראשון לעולם השני"; "וכל פעם שמקבלים משהו חדש מתנה זה מראה עם זיקוקים
// ומסביר, וגם עושה סיור במידת הצורך"). פעם אחת בחשבון (calPrefs.djGlass = היום) - לא חוזר במכשיר אחר. נקרא מ-new-me.js
let djGlassTries = 0;
async function djGlassCheck() {
    if (typeof hasNewMe === 'undefined' || !hasNewMe || typeof nmProfile === 'undefined' || !nmProfile) return;
    if (typeof calPrefs === 'undefined' || calPrefs.djGlass) return;
    if (typeof wmTotalGood !== 'function' || typeof WM_STONES === 'undefined') return;
    if (wmTotalGood() < WM_STONES[0]) return;
    // חגיגה אחרת / סיור / חלון פתוח - מחכים קצת (עד כמה פעמים), ואם לא - בכניסה הבאה
    const busy = document.querySelector('.sr-reveal, .nm1-stage, .app-tour-layer, .dj-ov, .dj-unlock-ov, #nmg-map, .disc-gift-ov, .disc-pop, .glass-ach-overlay, .gach-overlay, .nm-story-overlay, .apple-modal.open, .nmg-evolve')
        || (typeof appTourActive !== 'undefined' && appTourActive);
    if (busy) { if (djGlassTries++ < 8) setTimeout(djGlassCheck, 7000); return; }
    djGlassTries = 0;
    if (typeof calRefreshServerPrefs === 'function') await calRefreshServerPrefs(true);
    if (calPrefs.djGlass) return;
    calSavePrefs({ djGlass: getLocalDateString() });
    djShowGlassUnlock();
}
function djShowGlassUnlock() {
    document.querySelectorAll('.dj-unlock-ov').forEach(x => x.remove());
    const ov = document.createElement('div');
    ov.className = 'dj-unlock-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', t('dj_glass_title'));
    ov.innerHTML = `<div class="premium-sparkle-field" aria-hidden="true"></div>
        <div class="dj-unlock-card">
            <div class="dj-unlock-shelf" aria-hidden="true"><span class="dj-gbook is-art"><span class="dj-gbook-ic">${DJ_BOOK_SVG}</span></span><span class="dj-gbook is-art is-b"></span><span class="dj-gbook is-art is-c"></span></div>
            <h3>${djEsc(t('dj_glass_title'))}</h3>
            <p>${djEsc(t('dj_glass_text'))}</p>
            <div class="dj-cel-btns"><button type="button" class="dj-ghost" data-later>${djEsc(t('dj_later'))}</button><button type="button" class="dj-primary" data-open>${djEsc(t('dj_glass_open'))}</button></div>
        </div>`;
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    requestAnimationFrame(() => ov.classList.add('is-in'));
    if (typeof spawnUnlockFireworks === 'function') spawnUnlockFireworks(ov);
    const close = () => ov.remove();
    ov.querySelector('[data-later]').addEventListener('click', close);
    ov.querySelector('[data-open]').addEventListener('click', () => {
        close();
        // הסיור הקצר: איפה היומן בתפריט, היומן עצמו, ו"החלום התגשם" עם המדף
        const steps = typeof discTourSteps === 'function' ? discTourSteps({ id: 'dreamj', title: 'dj_menu' }) : null;
        if (steps && typeof openAppTour === 'function') openAppTour(true, null, { steps, stay: true });
        else openDreamJournal();
    });
    try { ov.querySelector('[data-open]').focus({ preventScroll: true }); } catch {}
}

// ---------- 🧭 הסיור: יומן לדוגמה (רק לתצוגה - אי אפשר לגעת בו, ושום דבר לא נשמר) ----------
function djTourDemo(part) {
    if (document.querySelector('.dj-ov:not(.dj-demo)')) return null;
    if (typeof dreamIconDefs === 'function') dreamIconDefs();
    let ov = document.querySelector('.dj-ov.dj-demo');
    if (!ov) {
        ov = document.createElement('div');
        ov.className = 'dj-ov dj-demo';
        ov.setAttribute('aria-hidden', 'true');
        ov.inert = true;
        const today = getLocalDateString();
        const day = n => (typeof addDaysToDateStr === 'function' ? addDaysToDateStr(today, -n) : today);
        const steps = String(t('dj_demo_steps') || '').split('|').map((x, i) => ({ id: 's' + i, t: x.trim(), done: i < 2 })).filter(s => s.t);
        const r = { id: 'dj-demo', title: t('dj_demo_title'), category: 'travel', created_at: day(40), vision: t('dj_demo_vision'), why: t('dj_demo_why'), steps, entries: [{ id: 'p1', d: day(3), t: t('dj_demo_page') }], on_home: true };
        const done = String(t('dj_demo_done') || '').split('|').map((x, i) => ({ id: 'd' + i, title: x.trim(), category: ['health', 'learn', 'home'][i % 3], done_at: day(60 + i * 45), created_at: day(200), steps: [], entries: [] })).filter(x => x.title);
        const keep = { rows: djRows, ask: djAsk, edit: djEditing };
        let html = '';
        try {
            djRows = [r, ...done]; djAsk = ''; djEditing = false;
            html = djJournalHtml(r) + djShelfHtml();
        } finally { djRows = keep.rows; djAsk = keep.ask; djEditing = keep.edit; }
        ov.innerHTML = `<div class="dj-sheet">
            <header class="dj-top"><span class="dj-top-ic">${DJ_BOOK_SVG}</span><h2>${djEsc(t('dj_menu'))}</h2><span class="dj-demo-tag">${djEsc(t('dj_demo_tag'))}</span></header>
            <div class="dj-body">${html}</div></div>`;
        ov.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
        ov.querySelectorAll('input, textarea, button').forEach(x => { x.tabIndex = -1; if ('readOnly' in x) x.readOnly = true; });
        (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
        ov.querySelectorAll('textarea').forEach(djGrow);
    }
    const body = ov.querySelector('.dj-body');
    if (part === 'true') {
        const tgt = ov.querySelector('.dj-came-true');
        const shelf = ov.querySelector('.dj-shelf-wrap');
        if (body && tgt) body.scrollTop = Math.max(0, tgt.offsetTop - 40);
        return shelf ? djTourBox(ov, [tgt, shelf]) : tgt;
    }
    if (body) body.scrollTop = 0;
    return ov.querySelector('.dj-journal');
}
// שלב שמצביע על שני דברים יחד ("החלום התגשם" והמדף שמתחתיו) - מסגרת שקופה סביב שניהם
function djTourBox(ov, els) {
    const sheet = ov.querySelector('.dj-sheet');
    const box = ov.querySelector('.dj-tour-box') || document.createElement('div');
    box.className = 'dj-tour-box';
    const sr = sheet.getBoundingClientRect();
    const rs = els.filter(Boolean).map(e => e.getBoundingClientRect());
    const top = Math.min(...rs.map(r => r.top)), bottom = Math.min(Math.max(...rs.map(r => r.bottom)), sr.bottom - 8);
    box.style.top = `${top - sr.top - 6}px`;
    box.style.height = `${bottom - top + 12}px`;
    if (!box.isConnected) sheet.appendChild(box);
    return box;
}
function djTourDemoClear() { document.querySelectorAll('.dj-ov.dj-demo').forEach(x => x.remove()); }
