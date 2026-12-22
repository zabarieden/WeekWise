// 📖 dream-journal.js - "יומן החלומות שלי" (בקשתה 2026-12-20: "לעשות עוד יומנים כאילו יומן אחד אבל בחזון ביחד וברגע שנגיד זה
// מתממש מתגשם אז היומן הזה הופך לזכוכית כזה והוא הופך להיות בהישג ואז מה החלום החדש / וגם רעיון יומן החלומות יהיה נגיד ברשימות").
// הבחירות שלה (כולן המומלצות): לכולם בתפריט ב"רשימות"; NOT10 Nourish+ פותח את הזכוכית ואת המדף במעבר הראשון למקום הבא במפה
// (עם זיקוקים, הסבר וסיור קצר); רשימת החלומות ב"בשבילי" (dream-diary.js) נשארת ומחוברת - יומן יכול להתחיל מחלום ברשימה, וכשהוא
// מתגשם הוא מסומן גם שם; שורה במסך הבית לפי בחירה. השם - "יומן החלומות שלי" (בחירתה).
// חלום אחד פתוח בכל פעם: איך זה ייראה, למה זה חשוב, צעדים קטנים, דפים מהדרך. "החלום התגשם" - היומן עובר למדף (לקריאה), ושואלים
// "מה החלום הבא?". נשמר בטבלה dream_journals (כל משתמש רואה רק את שלו)
'use strict';

const DJ_X = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';
const DJ_PEN = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
const DJ_CHECK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const DJ_BACK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const DJ_SHARE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5M7.5 8L12 3.5 16.5 8"/><path d="M5 12.5v6A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5v-6"/></svg>';
const DJ_MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
// הספר של היומן - אותו ציור כמו בפריט שבתפריט (סגול, כוכב זהב וניצוץ)
const DJ_BOOK_SVG = '<svg class="dj-book-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6.5 2.5h11A1.5 1.5 0 0 1 19 4v13.5H7a2 2 0 0 0-2 2V4a1.5 1.5 0 0 1 1.5-1.5z" fill="url(#mi-v)" stroke="#8a5cc4" stroke-width=".9" stroke-linejoin="round"/><path d="M5 19.5a2 2 0 0 1 2-2h12v4H7a2 2 0 0 1-2-2z" fill="url(#mi-g)" stroke="#8a5cc4" stroke-width=".9" stroke-linejoin="round"/><path d="M12 5.6l1.15 2.45 2.65.3-1.97 1.8.55 2.62L12 11.43l-2.38 1.34.55-2.62L8.2 8.35l2.65-.3z" fill="url(#mi-y)" stroke="#d99a1e" stroke-width=".6" stroke-linejoin="round"/><path d="M17.5 12.4Q17.75 13.55 18.9 13.8Q17.75 14.05 17.5 15.2Q17.25 14.05 16.1 13.8Q17.25 13.55 17.5 12.4z" fill="url(#mi-s)"/></svg>';

let djRows = null;          // כל היומנים של המשתמש (הפתוח וזה שהתגשמו), החדש קודם
let djLoadedFor = null;
let djBusy = false;
let djEditing = false;      // עריכת השם והקטגוריה של החלום הפתוח
let djNewCat = null;        // הקטגוריה שנבחרה לחלום חדש
let djNewItem = null;       // החלום מהרשימה שממנו מתחילים (dream_items.id)
let djAsk = '';             // 'true' | 'delete' - שאלת האישור שפתוחה במסך
let djReadId = null;        // יומן שהתגשם שפתוח לקריאה
let djSaveT = {};           // שמירה מושהית של שדות הכתיבה
let djUnsaved = new Set();  // 💾 fields written in since the last tap on "שמירה" (the bar stays until then)

function djEsc(s) { return escapeHtmlForReport(s == null ? '' : String(s)); }
function djUid() { return Math.random().toString(36).slice(2, 10); }
function djNorm(r) { r.steps = Array.isArray(r.steps) ? r.steps : []; r.entries = Array.isArray(r.entries) ? r.entries : []; return r; }
function djOpenRow() { return (djRows || []).find(r => !r.done_at) || null; }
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

// ---------- פתיחה / סגירה ----------
async function openDreamJournal(opts = {}) {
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
    djEditing = false; djAsk = ''; djReadId = null; djNewCat = null; djNewItem = opts.fromItem || null; djUnsaved = new Set();
    const [ok] = await Promise.all([djLoad(true), typeof dreamLoad === 'function' ? dreamLoad().catch(() => {}) : null]);
    if (!ov.isConnected) return;
    if (!ok && !djRows) { ov.querySelector('#dj-body').innerHTML = `<p class="dj-empty-line">${djEsc(t('nm_save_error'))}</p>`; return; }
    // מחלום ברשימה ("לפתוח לזה יומן" ב-dream-diary.js): כשאין יומן פתוח - השם והקטגוריה שלו מוכנים
    if (djNewItem && djOpenRow()) { showAppToast(t('dj_one_at_a_time')); djNewItem = null; }
    djRender();
    if (djNewItem) { const d = (typeof dreamItems !== 'undefined' ? dreamItems : []).find(x => x.id === djNewItem); if (d) djPickItem(d); }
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
    djHomeRender();
    if (typeof gvRenderDream === 'function') gvRenderDream();
}
function djBody() { return document.querySelector('.dj-ov:not(.dj-demo) #dj-body'); }

// ---------- המסך ----------
function djRender() {
    const body = djBody();
    if (!body) return;
    const read = djReadId && (djRows || []).find(r => r.id === djReadId && r.done_at);
    body.innerHTML = read ? djReadHtml(read) : `${djOpenRow() ? djJournalHtml(djOpenRow()) : djNewHtml()}${djShelfHtml()}`;
    djWire(body);
    body.querySelectorAll('textarea.dj-ta').forEach(djGrow);
    djSaveBarSync();
}
// ---------- 💾 "שמירה" + a gold glow (her pick 6 on the options page, 2026-12-22) ----------
// While writing in "how it will look" / "why", a "Save" bar stays at the bottom of the journal. A tap saves, the box glows
// gold for a moment and "Saved in the journal" shows under it, and the bar goes. The text is still kept by itself too
// (a pause in typing, leaving the box, closing the journal), so nothing written is ever lost
function djDirtyFields() {
    const r = djOpenRow();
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

// 🌱 אין חלום פתוח: "מה החלום שלך?" (או "מה החלום הבא?" כשכבר יש חלומות שהתגשמו)
function djNewHtml() {
    const items = (typeof dreamItems !== 'undefined' ? dreamItems : []).filter(d => !d.done_at && !String(d.category || '').startsWith('day:'));
    const used = new Set((djRows || []).map(r => r.dream_item_id).filter(Boolean));
    const chips = items.filter(d => !used.has(d.id)).slice(0, 8);
    const cats = typeof dreamCatPickerHtml === 'function' ? dreamCatPickerHtml(djNewCat, 'data-djcat') : '';
    return `<section class="dj-new">
        <div class="dj-new-art" aria-hidden="true">${DJ_BOOK_SVG}<i></i><i></i><i></i></div>
        <h3>${djEsc(t(djDoneRows().length ? 'dj_new_q_next' : 'dj_new_q_first'))}</h3>
        <div class="dj-in-wrap"><input type="text" id="dj-new-in" class="dj-in" maxlength="200" placeholder="${djEsc(t('dj_new_ph'))}" aria-label="${djEsc(t('dj_new_ph'))}" enterkeyhint="done">${djMicHtml('dj-new-in')}</div>
        ${cats}
        ${chips.length ? `<p class="dj-from">${djEsc(t('dj_from_list'))}</p><div class="dj-chips">${chips.map(d => `<button type="button" class="dj-chip${djNewItem === d.id ? ' is-on' : ''}" data-djitem="${d.id}" aria-pressed="${djNewItem === d.id}">${djCatIcon(d.category)}<span>${djEsc(d.text)}</span></button>`).join('')}</div>` : ''}
        <button type="button" class="dj-primary" data-djstart>${djEsc(t('dj_start'))}</button>
    </section>`;
}
function djPickItem(d) {
    const input = document.getElementById('dj-new-in');
    if (!input) return;
    djNewItem = d.id;
    djNewCat = typeof DREAM_CATS !== 'undefined' && DREAM_CATS.includes(d.category) ? d.category : null;
    input.value = d.text || '';
    document.querySelectorAll('.dj-chip').forEach(b => { const on = b.dataset.djitem === d.id; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
    document.querySelectorAll('.dj-new [data-djcat]').forEach(b => b.setAttribute('aria-pressed', b.dataset.djcat === djNewCat));
}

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
function djCoverHtml(r) {
    if (djEditing) {
        const cats = typeof dreamCatPickerHtml === 'function' ? dreamCatPickerHtml(r.category, 'data-djecat') : '';
        return `<section class="dj-cover is-edit">
            <input type="text" id="dj-edit-in" class="dj-in" maxlength="200" value="${djEsc(r.title)}" aria-label="${djEsc(t('dj_new_ph'))}">
            ${cats}
            <div class="dj-row-btns"><button type="button" class="dj-ghost" data-djeditcancel>${djEsc(t('cancel_btn'))}</button><button type="button" class="dj-primary is-small" data-djeditsave>${djEsc(t('save_generic'))}</button></div>
        </section>`;
    }
    return `<section class="dj-cover">
        <span class="dj-cover-ic" aria-hidden="true">${djCatIcon(r.category) || DJ_BOOK_SVG}</span>
        <div class="dj-cover-main"><h3 class="dj-title">${djEsc(r.title)}</h3><p class="dj-since">${djEsc(t('dj_since').replace('{date}', djDate(r.created_at)))}</p></div>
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
        const r = djOpenRow();
        const d = b.dataset;
        if (d.djcat !== undefined) { djNewCat = djNewCat === d.djcat ? null : d.djcat; body.querySelectorAll('[data-djcat]').forEach(x => x.setAttribute('aria-pressed', x.dataset.djcat === djNewCat)); return; }
        if (d.djecat !== undefined) { const on = b.getAttribute('aria-pressed') !== 'true'; body.querySelectorAll('[data-djecat]').forEach(x => x.setAttribute('aria-pressed', on && x === b)); return; }
        if (d.djitem) {
            if (djNewItem === d.djitem) { djNewItem = null; b.classList.remove('is-on'); b.setAttribute('aria-pressed', 'false'); return; }
            const it = (typeof dreamItems !== 'undefined' ? dreamItems : []).find(x => x.id === d.djitem);
            if (it) djPickItem(it);
            return;
        }
        if (d.djstart !== undefined) { djStart(); return; }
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
        if (d.djback !== undefined) { djReadId = null; djAsk = ''; djRender(); return; }
        if (d.djshare) { const row = (djRows || []).find(x => x.id === d.djshare); if (row) djShare(row); }
    };
    body.querySelectorAll('[data-djf]').forEach(el => {
        el.addEventListener('input', () => { djGrow(el); djUnsaved.add(el.dataset.djf); djSaveBarSync(true); clearTimeout(djSaveT[el.dataset.djf]); djSaveT[el.dataset.djf] = setTimeout(() => djSaveField(el), 900); });
        el.addEventListener('blur', () => djSaveField(el));
    });
    body.querySelectorAll('.dj-page-in').forEach(el => el.addEventListener('input', () => djGrow(el)));
    const stepIn = body.querySelector('#dj-step-in');
    if (stepIn) stepIn.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); djAddStep(); } });
    const newIn = body.querySelector('#dj-new-in');
    if (newIn) newIn.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); djStart(); } });
    const editIn = body.querySelector('#dj-edit-in');
    if (editIn) editIn.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); djSaveEdit(); } });
    const home = body.querySelector('[data-djhome]');
    if (home) home.addEventListener('change', async () => { const r = djOpenRow(); if (!r) return; if (!await djUpdate(r, { on_home: home.checked })) home.checked = !home.checked; djHomeRender(); });
}
function djScrollEnd() { const b = djBody(); const a = b && b.querySelector('.dj-ask'); if (a) a.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
function djSaveField(el, now) {
    const r = djOpenRow();
    const f = el && el.dataset.djf;
    if (!r || !f || !el.isConnected && !now) return Promise.resolve(true);
    const v = String(el.value || '').slice(0, f === 'vision' ? 3000 : 2000);
    if (v === (r[f] || '')) return Promise.resolve(true);
    clearTimeout(djSaveT[f]);
    const before = r[f];
    r[f] = v;
    return djUpdate(r, { [f]: v }, true).then(ok => { if (!ok) { r[f] = before; showAppToast(t('nm_save_error'), 'error'); } return ok; });
}

async function djStart() {
    const input = document.getElementById('dj-new-in');
    const title = String(input && input.value || '').trim().slice(0, 200);
    if (!title) { if (input) input.focus(); return; }
    if (djBusy) return;
    djBusy = true;
    const btn = document.querySelector('[data-djstart]');
    if (btn) btn.disabled = true;
    try {
        const { data, error } = await supabaseClient.from('dream_journals').insert({ user_id: currentUserId, title, category: djNewCat || null, dream_item_id: djNewItem || null }).select().single();
        if (error) {
            // יומן פתוח כבר נפתח במכשיר אחר (חלום אחד בכל פעם) - מראים אותו
            await djLoad(true);
            if (djOpenRow()) showAppToast(t('dj_one_at_a_time'));
            else showAppToast(t('nm_save_error'), 'error');
            djRender();
            return;
        }
        djRows = [djNorm(data), ...(djRows || [])];
        djNewCat = null; djNewItem = null;
        djRender();
        const b = djBody();
        if (b) b.scrollTop = 0;
        const v = document.getElementById('dj-vision');
        if (v) v.focus({ preventScroll: true });
    } finally {
        djBusy = false;
        if (btn && btn.isConnected) btn.disabled = false;
    }
}
async function djSaveEdit() {
    const r = djOpenRow();
    const input = document.getElementById('dj-edit-in');
    if (!r || !input) return;
    const title = String(input.value || '').trim().slice(0, 200);
    if (!title) { input.focus(); return; }
    const on = document.querySelector('[data-djecat][aria-pressed="true"]');
    const category = on ? on.dataset.djecat : null;
    if (!await djUpdate(r, { title, category })) return;
    djEditing = false;
    djRender();
    djHomeRender();
}
// ➕ צעד קטן: השורה מתרוקנת מיד (נגיעה כפולה לא מוסיפה פעמיים), ונשמר ברקע
function djAddStep() {
    const r = djOpenRow();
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
    const r = djOpenRow();
    const s = r && r.steps.find(x => x.id === id);
    if (!s) return;
    s.done = !s.done;
    if (s.done && btn && typeof spawnGentleConfettiBurst === 'function') spawnGentleConfettiBurst(btn.closest('.dj-step') || btn, 14, undefined, undefined, ['#f4c95d', '#ffe9a8', '#c9a2ff', '#ffffff']);
    djRender();
    djUpdate(r, { steps: r.steps });
}
function djAddPage() {
    const r = djOpenRow();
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
async function djDeleteJournal(id) {
    const r = (djRows || []).find(x => x.id === id);
    if (!r || djBusy) return;
    djBusy = true;
    try {
        const { error } = await supabaseClient.from('dream_journals').delete().eq('id', id).eq('user_id', currentUserId);
        if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
        djRows = (djRows || []).filter(x => x.id !== id);
        djAsk = ''; djReadId = null; djEditing = false;
        djRender();
        djHomeRender();
    } finally { djBusy = false; }
}

// ---------- 🌟 "החלום התגשם" ----------
async function djCameTrue() {
    const r = djOpenRow();
    if (!r || djBusy) return;
    djBusy = true;
    try {
        djFlush();
        const now = new Date().toISOString();
        if (!await djUpdate(r, { done_at: now, on_home: false })) return;
        // החלום מהרשימה ב"בשבילי" - מסומן שם כמתגשם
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
    cel.querySelector('[data-next]').addEventListener('click', () => {
        cel.remove();
        djReadId = null;
        djRender();
        const b = djBody();
        if (b) b.scrollTop = 0;
        const i = document.getElementById('dj-new-in');
        if (i) i.focus({ preventScroll: true });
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
async function djHomeRender() {
    const el = document.getElementById('home-dream-line');
    if (!el) return;
    if (!currentUserId) { el.classList.add('hidden'); return; }
    if (djLoadedFor !== currentUserId) await djLoad();
    const r = djOpenRow();
    if (!r || !r.on_home) { el.classList.add('hidden'); el.innerHTML = ''; return; }
    // her pick 11 (2026-12-22, "מה יותר מינימליסטי"): one line with the next small step and a circle that marks it done right
    // here; the text opens the journal. No step left (or none yet) → the dream's name, with the small book
    const next = r.steps.find(s => !s.done);
    el.innerHTML = next
        ? `<button type="button" class="hdl-check" data-hdlstep="${djEsc(next.id)}" aria-label="${djEsc(t('dj_step_done'))}: ${djEsc(next.t)}" title="${djEsc(t('dj_step_done'))}">${DJ_CHECK}</button><button type="button" class="hdl-open" onclick="openDreamJournal()"><b>${djEsc(t('dj_next_label'))}</b> <span>${djEsc(next.t)}</span></button>`
        : `<span class="hdl-ic" aria-hidden="true">${djCatIcon(r.category) || DJ_BOOK_SVG}</span><button type="button" class="hdl-open" onclick="openDreamJournal()"><b>${djEsc(t('dj_home_label'))}</b> <span>${djEsc(r.title)}</span></button>`;
    el.setAttribute('aria-label', t('dj_menu'));
    el.classList.toggle('is-step', !!next);
    el.classList.remove('hidden');
    const chk = el.querySelector('[data-hdlstep]');
    if (chk) chk.addEventListener('click', () => djHomeStepDone(chk.dataset.hdlstep, chk));
}
// ✓ from the home screen: the circle fills gold, a little sparkle, and after a moment the next step comes up
async function djHomeStepDone(id, btn) {
    const r = djOpenRow();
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

// מחלום ברשימה ("לפתוח לזה יומן" בעריכת חלום ב-dream-diary.js)
function openDreamJournalFromItem(id) {
    if (typeof closeDreamDiary === 'function') closeDreamDiary();
    openDreamJournal({ fromItem: id });
}
