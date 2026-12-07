// 📔 יומן החלומות (בקשתה 2026-12-02: "רשימה של יעדים בתוך קטגוריית היעדים שלי - אם יהיה לי את הכסף לזה אז אני אוכל...
// אשמח שזה יראה כמו רשימה ביומן קטן נוצץ. שיתן לאנשים לראות את החלומות שלהם מול העיניים"; הבחירה שלה: רעיון 1 - יומן נוצץ
// שנפתח). כריכה מנצנצת שנפתחת לדפים עם שורות: שורה לכל חלום, ואם רוצים - "מתי / אחרי מה" קטן מתחתיו. ✓ זהב כשהחלום מתגשם,
// והוא עובר ל"התגשמו". מתחיל נקי: שתי דוגמאות אפורות עד החלום הראשון. השורה שלו - בלשונית "בשבילי" של "היעדים שלי". נשמר ב-dream_items
// (כל משתמש רואה רק את שלו)
// ✕ מצויר (התו לא יושב באמצע העיגול) ונצנצים חיים במקום האייקון (בקשתה 2026-12-02: "האיקס לא ממורכז - ובמקום האימוגי של הנצנצים תעשה נצנצים אמיתיים שנוצצים שם כל הזמן")
const DREAM_X = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const DREAM_SPARKLES = '<span class="dream-sparkles" aria-hidden="true"><i></i><i></i><i></i></span>';
let dreamItems = [];
let dreamLoadedFor = null;
let dreamEditId = null;

function dreamEsc(s) { return escapeHtmlForReport(s == null ? '' : String(s)); }

async function dreamLoad(force) {
    if (!supabaseClient || !currentUserId) return;
    if (!force && dreamLoadedFor === currentUserId) return;
    const { data, error } = await supabaseClient.from('dream_items').select('*').eq('user_id', currentUserId).order('sort_order', { ascending: true }).order('created_at', { ascending: true });
    if (error) return;
    dreamItems = data || [];
    dreamLoadedFor = currentUserId;
}

async function openDreamDiary() {
    document.querySelectorAll('.dream-ov').forEach(x => x.remove());
    const ov = document.createElement('div');
    ov.className = 'dream-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', t('dream_title'));
    const glitter = Array.from({ length: 16 }, (_, i) => `<i style="left:${(i * 41 + 9) % 92}%;top:${(i * 29 + 13) % 88}%;animation-delay:${(-(i * 0.37)).toFixed(2)}s"></i>`).join('');
    ov.innerHTML = `
        <div class="dream-book">
            <div class="dream-pages"><div class="dream-page" id="dream-page"></div></div>
            <button type="button" class="dream-cover" aria-label="${dreamEsc(t('dream_cover'))}">
                <span class="dream-cover-glitter" aria-hidden="true">${glitter}</span>
                <span class="dream-cover-title">${dreamEsc(t('dream_cover'))}</span>
                <span class="dream-cover-band" aria-hidden="true"></span>
            </button>
        </div>`;
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    const open = () => { if (ov.isConnected) ov.classList.add('is-open'); };
    ov.querySelector('.dream-cover').addEventListener('click', open);
    ov.addEventListener('click', e => { if (e.target === ov) closeDreamDiary(); });
    dreamEditId = null;
    await dreamLoad();
    dreamRender();
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(open, reduce ? 0 : 750);
}
// סוגרים - גם השורה של החלומות ב"בשבילי" מתעדכנת (gvRenderDream ב-app.js)
function closeDreamDiary() { document.querySelectorAll('.dream-ov').forEach(x => x.remove()); if (typeof gvRenderDream === 'function') gvRenderDream(); }

function dreamRowHtml(d) {
    const done = !!d.done_at;
    if (dreamEditId === d.id) {
        return `<li class="dream-row is-edit" data-id="${d.id}">
            <div class="dream-edit">
                <input type="text" class="dream-in" maxlength="200" value="${dreamEsc(d.text)}" aria-label="${dreamEsc(t('dream_add_ph'))}">
                <input type="text" class="dream-in dream-in-note" maxlength="80" value="${dreamEsc(d.note || '')}" placeholder="${dreamEsc(t('dream_note_ph'))}" aria-label="${dreamEsc(t('dream_note_ph'))}">
                <div class="dream-edit-actions">
                    <button type="button" class="dream-del" data-del="${d.id}" aria-label="${dreamEsc(t('dream_delete'))}" title="${dreamEsc(t('dream_delete'))}">${DREAM_X}</button>
                    <button type="button" class="dream-save" data-save="${d.id}">${dreamEsc(t('save_generic'))}</button>
                </div>
            </div>
        </li>`;
    }
    return `<li class="dream-row${done ? ' is-done' : ''}" data-id="${d.id}">
        <button type="button" class="dream-check" data-check="${d.id}" aria-pressed="${done}" aria-label="${dreamEsc(t('dream_mark'))}"><span aria-hidden="true">✓</span></button>
        <button type="button" class="dream-text" data-edit="${d.id}" aria-label="${dreamEsc(t('dream_edit'))}">
            <span class="dream-line">${dreamEsc(d.text)}</span>
            ${d.note ? `<span class="dream-note">${dreamEsc(d.note)}</span>` : ''}
        </button>
    </li>`;
}

function dreamRender() {
    const page = document.getElementById('dream-page');
    if (!page) return;
    const open = dreamItems.filter(d => !d.done_at);
    const done = dreamItems.filter(d => d.done_at);
    const examples = !dreamItems.length ? [['dream_ex1', 'dream_ex1_note', '✈️'], ['dream_ex2', null, '🌸']].map(([k, n, ic]) => `<li class="dream-row is-example"><span class="dream-check" aria-hidden="true"></span><span class="dream-text"><span class="dream-line">${ic} ${dreamEsc(t(k))}</span>${n ? `<span class="dream-note">${dreamEsc(t(n))}</span>` : ''}</span><span class="dream-ex-tag">${dreamEsc(t('dream_example'))}</span></li>`).join('') : '';
    page.innerHTML = `
        <div class="dream-head">
            <h3 class="dream-h">${DREAM_SPARKLES} ${dreamEsc(t('dream_cover'))}</h3>
            <button type="button" class="dream-close" aria-label="${dreamEsc(t('close_btn'))}" title="${dreamEsc(t('close_btn'))}">${DREAM_X}</button>
        </div>
        <ul class="dream-list">${examples}${open.map(dreamRowHtml).join('')}</ul>
        <form class="dream-add" autocomplete="off">
            <input type="text" class="dream-in" id="dream-new" maxlength="200" placeholder="${dreamEsc(t('dream_add_ph'))}" aria-label="${dreamEsc(t('dream_add_ph'))}">
            <input type="text" class="dream-in dream-in-note" id="dream-new-note" maxlength="80" placeholder="${dreamEsc(t('dream_note_ph'))}" aria-label="${dreamEsc(t('dream_note_ph'))}">
            <button type="submit" class="dream-add-btn">＋ ${dreamEsc(t('dream_add'))}</button>
        </form>
        ${done.length ? `<h4 class="dream-done-h">${DREAM_SPARKLES} ${dreamEsc(t('dream_done_title'))} <bdi dir="ltr">${done.length}</bdi></h4><ul class="dream-list is-done-list">${done.map(dreamRowHtml).join('')}</ul>` : ''}`;
    page.querySelector('.dream-close').onclick = closeDreamDiary;
    page.querySelector('.dream-add').onsubmit = e => { e.preventDefault(); dreamAdd(); };
    page.onclick = e => {
        const c = e.target.closest('[data-check]');
        if (c) { dreamToggle(c.dataset.check, c); return; }
        const ed = e.target.closest('[data-edit]');
        if (ed) { dreamEditId = ed.dataset.edit; dreamRender(); const inp = page.querySelector('.is-edit .dream-in'); if (inp) inp.focus(); return; }
        const sv = e.target.closest('[data-save]');
        if (sv) { dreamSaveEdit(sv.dataset.save); return; }
        const del = e.target.closest('[data-del]');
        if (del) dreamDelete(del.dataset.del);
    };
}

async function dreamAdd() {
    const t1 = document.getElementById('dream-new');
    const n1 = document.getElementById('dream-new-note');
    const text = String(t1 && t1.value || '').trim().slice(0, 200);
    const note = String(n1 && n1.value || '').trim().slice(0, 80) || null;
    if (!text) { if (t1) t1.focus(); return; }
    if (!supabaseClient || !currentUserId) { showAppToast(t('error_not_connected'), 'error'); return; }
    const sort = dreamItems.reduce((m, d) => Math.max(m, Number(d.sort_order) || 0), 0) + 10;
    const { data, error } = await supabaseClient.from('dream_items').insert({ user_id: currentUserId, text, note, sort_order: sort }).select().single();
    if (error || !data) { showAppToast(t('error_adding_item') + (error ? error.message : ''), 'error'); return; }
    dreamItems.push(data);
    dreamRender();
    const again = document.getElementById('dream-new');
    if (again) again.focus();
}

async function dreamToggle(id, btn) {
    const d = dreamItems.find(x => x.id === id);
    if (!d) return;
    const doneAt = d.done_at ? null : new Date().toISOString();
    const { error } = await supabaseClient.from('dream_items').update({ done_at: doneAt }).eq('id', id).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    d.done_at = doneAt;
    if (doneAt) {
        const page = document.getElementById('dream-page');
        if (page && typeof spawnGentleConfettiBurst === 'function') spawnGentleConfettiBurst(page, 34, undefined, undefined, ['#f4c95d', '#ffe9a8', '#c9a2ff', '#ffffff']);
        showAppToast(t('dream_came_true'));
    }
    dreamRender();
}

async function dreamSaveEdit(id) {
    const row = document.querySelector(`.dream-row.is-edit[data-id="${id}"]`);
    const d = dreamItems.find(x => x.id === id);
    if (!row || !d) return;
    const [ti, ni] = row.querySelectorAll('.dream-in');
    const text = String(ti.value || '').trim().slice(0, 200);
    const note = String(ni.value || '').trim().slice(0, 80) || null;
    if (!text) { ti.focus(); return; }
    const { error } = await supabaseClient.from('dream_items').update({ text, note }).eq('id', id).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    Object.assign(d, { text, note });
    dreamEditId = null;
    dreamRender();
}

async function dreamDelete(id) {
    const { error } = await supabaseClient.from('dream_items').delete().eq('id', id).eq('user_id', currentUserId);
    if (error) { showAppToast(t('nm_save_error'), 'error'); return; }
    dreamItems = dreamItems.filter(x => x.id !== id);
    dreamEditId = null;
    dreamRender();
}
