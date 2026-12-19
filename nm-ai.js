// 🤖 NOT10 Nourish+ - the small AI helpers (her picks 2026-12-19 from the 100-ideas page; 1 AI action per answer, and an
// answer that was already given comes back for free - edge function nourish-ai + table nm_ai_cache).
// In this file (idea numbers from the ideas page):
//   "Help for today" on the day screen (naiOpenDayHelp): a craving for something sweet (4), "I ate something else" (10),
//   an event tonight (9), a tired morning (54), a busy day in the calendar (55 - also a small row on the day screen when the
//   calendar is full), a holiday / fast / big family meal (56), not feeling well (57, with "this is not medical advice"),
//   travelling (58), converting amounts (93) and "explain it to me" (92 - shared by everyone, so it never costs again).
//   Inside "Swap" → AI tab of a meal (naiSwapToolsHtml / naiBindSwapTools): what is in my fridge (2, words or a photo), a
//   restaurant menu (3, a photo or words), a cheaper version (94), vegan / gluten-free / lactose-free (95), and the mic (91).
//   📸 on a meal card (naiPlate, idea 1): a photo of the plate → the foods → the size by a tap (or grams) → nothing is
//   recorded until "Record" is tapped (her rule).
// Voice (91, her rule "edit, fix and confirm before saving"): the mic only writes into the box - the words can be fixed, and
// the meal is saved only after the usual check screen.
// Names: nai / NAI_ / .nai- / nai_ (checked free; fc belongs to fin-cards.js - see friend-challenge.js).

const NAI_MIC_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const NAI_DOT_SVG = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1.2Q6.8 5.2 10.8 6 6.8 6.8 6 10.8 5.2 6.8 1.2 6 5.2 5.2 6 1.2z" fill="currentColor"/></svg>';
// [mode, emoji (drawn by nm-icons.js), label key, placeholder key (a box to write in) or '' , the words are needed]
const NAI_DAY_MODES = [
    ['sweet', '🍫', 'nai_m_sweet', 'nai_ph_more', false],
    ['other', '✏️', 'nai_m_other', '', false],
    ['event', '🎉', 'nai_m_event', 'nai_ph_event', true],
    ['tired', '😴', 'nai_m_tired', 'nai_ph_more', false],
    ['busy', '📅', 'nai_m_busy', 'nai_ph_more', false],
    ['holiday', '🕯️', 'nai_m_holiday', 'nai_ph_holiday', true],
    ['sick', '🍵', 'nai_m_sick', 'nai_ph_more', false],
    ['travel', '🎒', 'nai_m_travel', 'nai_ph_travel', true],
    ['convert', '⚖️', 'nai_m_convert', 'nai_ph_convert', true],
    ['explain', '💡', 'nai_m_explain', 'nai_ph_explain', true],
];
const NAI_VARIANTS = [['vegan', '🌱', 'nai_v_vegan'], ['gluten_free', '🍞', 'nai_v_gluten_free'], ['lactose_free', '🥛', 'nai_v_lactose_free']];

// ---------- the call ----------
async function naiCall(mode, payload) {
    try {
        const call = async () => {
            const { data } = await supabaseClient.auth.getSession();
            const token = data && data.session ? data.session.access_token : null;
            const ctl = new AbortController();
            const timer = setTimeout(() => ctl.abort(), 45000);
            try {
                return await fetch(`${SUPABASE_URL}/functions/v1/nourish-ai`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({ mode, lang: currentLang, ...payload }),
                    signal: ctl.signal,
                });
            } finally { clearTimeout(timer); }
        };
        let res = await call();
        if (res.status === 401) { await supabaseClient.auth.refreshSession().catch(() => {}); res = await call(); }
        const j = await res.json().catch(() => ({}));
        naiCall.limit = res.status === 402 || j.error === 'limit_reached';
        if (naiCall.limit) { if (typeof openAiTopupSheet === 'function') openAiTopupSheet(); return null; }
        if (!res.ok || !j.ok || !j.result) { showAppToast(t('nai_fail'), 'error'); return null; }
        if (!j.cached && typeof loadAiUsage === 'function') loadAiUsage();
        return j.result;
    } catch {
        showAppToast(t('nai_fail'), 'error');
        return null;
    }
}
// today's numbers and meals (names and kcal only)
function naiCtx(extra) {
    const meals = nmActiveOrder().map(s => {
        const it = nmIsFree(s) ? null : nmItemInfo(nmTodayKey(s));
        return { slot: nmSlotName(s), item: it ? nmItemShort(it) : t('nm_free_meal'), kcal: nmSlotShownKcal(s), done: !!nmTodayCheckins[s] };
    });
    return { plan: nmGoal(), eaten: Math.round(nmEatenToday().kcal), room: nmMenuRoom(), meals, ...(extra || {}) };
}
const naiNorm = s => String(s || '').trim().toLocaleLowerCase(currentLang).replace(/\s+/g, ' ').slice(0, 150);

// the last answer of each helper today (this device) - reopening shows it at once
function naiLastKey() { return `weekwise_nai_last_${currentUserId || ''}`; }
function naiLast(mode) {
    try {
        const v = JSON.parse(localStorage.getItem(naiLastKey()) || 'null');
        return v && v.date === getLocalDateString() && v.items && v.items[mode] ? v.items[mode] : null;
    } catch { return null; }
}
function naiSaveLast(mode, text, result) {
    try {
        const today = getLocalDateString();
        let v = JSON.parse(localStorage.getItem(naiLastKey()) || 'null');
        if (!v || v.date !== today) v = { date: today, items: {} };
        v.items[mode] = { text, result };
        localStorage.setItem(naiLastKey(), JSON.stringify(v));
    } catch { /* not important */ }
}

// ---------- small pieces ----------
function naiMicHtml(id) {
    if (!(typeof homeSpeechSupported === 'function' && homeSpeechSupported())) return '';
    return `<button type="button" class="dictate-btn nai-mic" onclick="toggleDictation('${id}', this)" aria-pressed="false" aria-label="${nmEsc(t('dictation_btn_aria'))}" title="${nmEsc(t('dictation_btn_aria'))}">${NAI_MIC_SVG}</button>`;
}
function naiBoxHtml(id, ph, value, rows) {
    return `<div class="nai-box"><textarea id="${id}" class="nm-ai-input nai-input" rows="${rows || 2}" maxlength="300" placeholder="${nmEsc(t(ph))}" aria-label="${nmEsc(t(ph))}">${nmEsc(value || '')}</textarea>${naiMicHtml(id)}</div>`;
}
function naiStopMic() { if (typeof stopDictation === 'function') stopDictation(); }
function naiLinesHtml(lines) {
    return `<ul class="nai-lines">${lines.map(l => `<li><span class="nai-dot">${NAI_DOT_SVG}</span><span>${nmEsc(l)}</span></li>`).join('')}</ul>`;
}
function naiMealHtml(m, i, btnKey) {
    return `
        <div class="nm-swap-pick nai-meal">
            <span class="nm-option-name">${SPARK_ICON} ${nmEsc(m.name)}</span>
            ${m.description ? `<span class="nm-option-text">${nmEsc(m.description)}</span>` : ''}
            ${m.how ? `<span class="nai-how">💡 ${nmEsc(m.how)}</span>` : ''}
            <span class="nm-option-meta">${nmMeta({ kcal: m.kcal, protein: Math.round(m.protein || 0) })}</span>
            ${btnKey ? `<button type="button" class="nm-btn-primary" data-nai-pick="${i}">${nmEsc(t(btnKey))}</button>` : ''}
        </div>`;
}
// a photo from the camera or the gallery → a small JPEG in base64
function naiPickPhoto() {
    return new Promise(resolve => {
        const inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = 'image/*';
        inp.className = 'hidden';
        let done = false;
        const finish = v => { if (done) return; done = true; inp.remove(); resolve(v); };
        inp.addEventListener('cancel', () => finish(null));
        inp.addEventListener('change', async () => {
            const f = inp.files && inp.files[0];
            if (!f) { finish(null); return; }
            try {
                const blob = await nmCompressImage(f, 1280, 0.8);
                const b64 = await new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = bad; r.readAsDataURL(blob); });
                finish(b64 ? { image: b64, media_type: 'image/jpeg', url: URL.createObjectURL(blob) } : null);
            } catch {
                showAppToast(t('nai_photo_fail'), 'error');
                finish(null);
            }
        });
        document.body.appendChild(inp);
        inp.click();
    });
}

// ---------- 🌟 "Help for today" (the day screen) ----------
function naiHelpBtnHtml() {
    return `<button type="button" class="nm-hunger-btn nai-help-btn" onclick="naiOpenDayHelp()">${SPARK_ICON} ${nmEsc(t('nai_help_btn'))}</button>`;
}
function naiOpenDayHelp(startMode) {
    const ov = nmOpenSheet('', 'nai-sheet', naiStopMic);
    const sheet = ov.querySelector('.nm-sheet');
    const grip = '<span class="nm-sheet-grip" aria-hidden="true"></span>';
    const renderMenu = () => {
        naiStopMic();
        sheet.innerHTML = `${grip}
            <h4>${SPARK_ICON} ${nmEsc(t('nai_help_title'))}</h4>
            <div class="nai-grid">${NAI_DAY_MODES.map(([m, icon, label]) => `<button type="button" class="nai-tile" data-mode="${m}"><span class="nai-tile-icon" aria-hidden="true">${icon}</span><span class="nai-tile-text">${nmEsc(t(label))}</span></button>`).join('')}</div>
            <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('close_btn'))}</button>`;
        sheet.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => openMode(b.dataset.mode)));
        sheet.scrollTop = 0;
    };
    const openMode = mode => {
        if (mode === 'other') { renderOther(); return; }
        const def = NAI_DAY_MODES.find(x => x[0] === mode);
        const last = naiLast(mode);
        let text = last ? last.text : '', result = last ? last.result : null, busy = false, times = null;
        const render = () => {
            naiStopMic();
            const [, icon, label, ph, needsText] = def;
            sheet.innerHTML = `${grip}
                <h4><span aria-hidden="true">${icon}</span> ${nmEsc(t(label))}</h4>
                ${mode === 'busy' && times != null && !result ? `<p class="nai-busy-line"><span aria-hidden="true">📅</span> ${nmEsc(times.length ? t('nai_busy_n').replace('{n}', nmFmt(times.length)) : t('nai_busy_none'))}</p>` : ''}
                ${result ? '' : ph ? naiBoxHtml('nai-day-input', ph, text, needsText ? 2 : 1) : ''}
                ${result ? '' : `<button type="button" class="nm-btn-primary" data-go ${busy || (mode === 'busy' && times == null) ? 'disabled' : ''}>${nmEsc(t(busy ? 'nm_swap_ai_busy' : 'nai_go'))}</button>`}
                ${result ? resultHtml(mode, result) : ''}
                ${result && mode === 'sick' ? `<p class="nai-medical">${nmEsc(t('nai_not_medical'))}</p>` : ''}
                ${result ? `<button type="button" class="nm-btn-ghost" data-again>↻ ${nmEsc(t('nai_again'))}</button>` : ''}
                <button type="button" class="nm-btn-ghost" data-back>${nmEsc(t('nm_back'))}</button>`;
            const ta = sheet.querySelector('#nai-day-input');
            if (ta) ta.addEventListener('input', () => { text = ta.value; });
            const go = sheet.querySelector('[data-go]');
            if (go) go.addEventListener('click', async () => {
                naiStopMic();
                const words = (ta ? ta.value : text).trim();
                text = words;
                if (needsText && words.length < 2) { showAppToast(t('quick_add_missing_text'), 'error'); if (ta) ta.focus(); return; }
                busy = true; render();
                const ctx = naiCtx(mode === 'busy' ? { times: times || [] } : mode === 'sweet' ? { candidates: naiSweetCandidates() } : {});
                const ckey = mode === 'explain' ? naiNorm(words) : mode === 'convert' ? naiNorm(words)
                    : `${getLocalDateString()}|${mode === 'sweet' ? Math.round(nmMenuRoom() / 25) + '|' + nmActiveOrder().filter(s => !nmTodayCheckins[s]).join(',') + '|' : ''}${naiNorm(words)}`;
                const r = await naiCall(mode, { text: words, ctx: mode === 'explain' || mode === 'convert' ? {} : ctx, ckey });
                busy = false;
                if (!ov.isConnected) return;
                if (r) { result = r; naiSaveLast(mode, words, r); }
                render();
            });
            const again = sheet.querySelector('[data-again]');
            if (again) again.addEventListener('click', () => { result = null; render(); });
            sheet.querySelector('[data-back]').addEventListener('click', renderMenu);
            if (result) bindResult(mode, result, render);
            sheet.scrollTop = 0;
        };
        render();
        if (mode === 'busy') naiBusyTimes().then(list => { times = list; if (ov.isConnected) render(); });
    };
    // ✏️ "I ate something else" (idea 10): which meal → the meal's AI box (write or say it → the day balances by itself)
    const renderOther = () => {
        const slots = nmActiveOrder().filter(s => !nmIsFree(s));
        sheet.innerHTML = `${grip}
            <h4><span aria-hidden="true">✏️</span> ${nmEsc(t('nai_m_other'))}</h4>
            <div class="nm-sheet-label">${nmEsc(t('nai_which_meal'))}</div>
            <div class="nai-slot-list">${slots.map(s => `<button type="button" class="nm-row-btn nai-slot" data-slot="${s}"><b>${nmEsc(nmSlotName(s))}</b><span>${nmEsc(nmItemShort(nmItemInfo(nmTodayKey(s))))}</span></button>`).join('')}</div>
            <button type="button" class="nm-btn-ghost" data-back>${nmEsc(t('nm_back'))}</button>`;
        sheet.querySelectorAll('[data-slot]').forEach(b => b.addEventListener('click', () => { ov.remove(); naiStopMic(); nmOpenSwap(b.dataset.slot, 'ai', { other: true }); }));
        sheet.querySelector('[data-back]').addEventListener('click', renderMenu);
        sheet.scrollTop = 0;
    };
    const resultHtml = (mode, r) => {
        if (r.lines) return naiLinesHtml(r.lines);
        if (r.text) return `<p class="nai-answer">${nmEsc(r.text)}</p>`;
        if (r.ways) return `<div class="nai-ways">${r.ways.map((w, i) => naiWayHtml(w, i)).join('')}</div>`;
        return '';
    };
    const bindResult = (mode, r, render) => {
        if (!r.ways) return;
        sheet.querySelectorAll('[data-way]').forEach(b => b.addEventListener('click', async () => {
            const w = r.ways[Number(b.dataset.way)];
            if (!w) return;
            b.disabled = true;
            if (w.kind === 'swap') {
                const p = nmParseItem(w.key);
                if (!p || nmTodayCheckins[p.slot] || !nmActiveOrder().includes(p.slot)) { showAppToast(t('nai_way_gone'), 'error'); b.disabled = false; return; }
                ov.remove();
                await nmApplySwap(p.slot, w.key, 'today');
            } else if (w.kind === 'extra') {
                if (await nmAddExtraFood({ name: w.name, kcal: w.kcal, protein: w.protein || 0 })) { showAppToast(t('nm_add_food_done')); b.textContent = t('nai_added'); }
                else b.disabled = false;
            }
        }));
    };
    if (startMode) openMode(startMode); else renderMenu();
}
// 🍫 the sweet options of the program that can replace a snack today (the AI picks from these)
function naiSweetCandidates() {
    const plan = nmProfile.plan;
    const out = [];
    nmActiveOrder().filter(s => /^snack/.test(s) && !nmTodayCheckins[s] && !nmIsFree(s)).forEach(s => {
        nmSlotOptsAll(plan, s).forEach(opt => {
            const key = nmItemKey(plan, s, opt);
            if (key === nmTodayKey(s) || out.some(c => c.key === key)) return;
            const it = nmItemInfo(key);
            if (it) out.push({ key, name: nmItemShort(it), kcal: it.kcal, slot: nmSlotName(s) });
        });
    });
    return out.slice(0, 14);
}
function naiWayHtml(w, i) {
    if (w.kind === 'swap') {
        const p = nmParseItem(w.key), it = p && nmItemInfo(w.key);
        if (!it) return '';
        return `
            <div class="nm-swap-pick nai-way">
                <span class="nm-option-name">${nmEsc(nmItemShort(it))}</span>
                <span class="nm-option-meta">${nmMeta(it)} · ${nmEsc(t('nai_instead_of').replace('{slot}', nmSlotName(p.slot)))}</span>
                ${w.why ? `<span class="nai-why">${nmEsc(w.why)}</span>` : ''}
                <button type="button" class="nm-btn-primary" data-way="${i}">${nmEsc(t('nai_swap_today'))}</button>
            </div>`;
    }
    if (w.kind === 'extra') {
        return `
            <div class="nm-swap-pick nai-way">
                <span class="nm-option-name">${nmEsc(w.name)}</span>
                <span class="nm-option-meta">${nmMeta({ kcal: w.kcal, protein: Math.round(w.protein || 0) })}</span>
                ${w.why ? `<span class="nai-why">${nmEsc(w.why)}</span>` : ''}
                <button type="button" class="nm-btn-primary" data-way="${i}">${nmEsc(t('nai_add_today'))}</button>
            </div>`;
    }
    return `
        <div class="nm-swap-pick nai-way">
            ${w.name ? `<span class="nm-option-name">${nmEsc(w.name)}</span>` : ''}
            ${w.why ? `<span class="nai-why">${nmEsc(w.why)}</span>` : ''}
        </div>`;
}

// ---------- 📅 a busy day (idea 55): the hours of today's timed events (only the hours go to the AI) ----------
let naiBusyCache = null;
async function naiBusyTimes() {
    const today = getLocalDateString();
    if (naiBusyCache && naiBusyCache.date === today && naiBusyCache.uid === currentUserId && Date.now() - naiBusyCache.at < 10 * 60000) return naiBusyCache.list;
    let list = [];
    try {
        const { data } = await supabaseClient.from('calendar_events').select('event_time, end_time, source').eq('user_id', currentUserId).eq('event_date', today).limit(60);
        const hm = v => String(v || '').slice(0, 5);
        list = (data || []).filter(e => /^\d\d:\d\d/.test(hm(e.event_time)) && !/^(note_task|today_celebrated)$/.test(e.source || ''))
            .map(e => ({ from: hm(e.event_time), to: /^\d\d:\d\d/.test(hm(e.end_time)) ? hm(e.end_time) : '' }))
            .sort((a, b) => a.from.localeCompare(b.from));
    } catch { list = []; }
    naiBusyCache = { date: today, uid: currentUserId, at: Date.now(), list };
    return list;
}
// a small row on the day screen when the calendar is full today (3 or more timed events) - tapping it opens the helper
function naiBusyRowHtml() { return '<div id="nai-busy-slot"></div>'; }
async function naiBusyFill() {
    const slot = document.getElementById('nai-busy-slot');
    if (!slot || !nmProfile) return;
    const list = await naiBusyTimes();
    const el = document.getElementById('nai-busy-slot');
    if (!el || list.length < 3 || nmActiveOrder().every(s => nmTodayCheckins[s])) return;
    el.innerHTML = `<button type="button" class="nm-hunger-btn nai-busy-row" onclick="naiOpenDayHelp('busy')"><span aria-hidden="true">📅</span> ${nmEsc(t('nai_busy_row'))}</button>`;
}

// ---------- 🔄 inside "Swap" → AI tab of a meal ----------
function naiSwapToolsHtml() {
    return `
        <div class="nai-tools">
            <button type="button" class="nm-chip" data-nai-tool="fridge"><span aria-hidden="true">🥦</span> ${nmEsc(t('nai_t_fridge'))}</button>
            <button type="button" class="nm-chip" data-nai-tool="restaurant"><span aria-hidden="true">🍽️</span> ${nmEsc(t('nai_t_restaurant'))}</button>
            <button type="button" class="nm-chip" data-nai-tool="cheaper"><span aria-hidden="true">💰</span> ${nmEsc(t('nai_t_cheaper'))}</button>
            ${NAI_VARIANTS.map(([v, icon, key]) => `<button type="button" class="nm-chip" data-nai-tool="diet" data-variant="${v}"><span aria-hidden="true">${icon}</span> ${nmEsc(t(key))}</button>`).join('')}
        </div>`;
}
// o = { slot, cur (the meal now), budget, back() (the AI tab again), confirm(key) (the swap's check screen) }
function naiBindSwapTools(sheet, o) {
    sheet.querySelectorAll('[data-nai-tool]').forEach(b => b.addEventListener('click', () => naiSwapTool(sheet, o, b.dataset.naiTool, b.dataset.variant)));
}
function naiSwapTool(sheet, o, tool, variant) {
    let text = '', photo = null, busy = false, result = null;
    const title = tool === 'fridge' ? 'nai_t_fridge' : tool === 'restaurant' ? 'nai_t_restaurant' : tool === 'cheaper' ? 'nai_t_cheaper' : (NAI_VARIANTS.find(x => x[0] === variant) || [])[2];
    const icon = tool === 'fridge' ? '🥦' : tool === 'restaurant' ? '🍽️' : tool === 'cheaper' ? '💰' : (NAI_VARIANTS.find(x => x[0] === variant) || [])[1];
    const usesInput = tool === 'fridge' || tool === 'restaurant';
    const run = async () => {
        naiStopMic();
        const ta = sheet.querySelector('#nai-swap-input');
        if (ta) text = ta.value.trim();
        if (usesInput && !photo && text.length < 2) { showAppToast(t('nai_need_words_or_photo'), 'error'); return; }
        busy = true; render();
        const cur = { name: nmItemShort(o.cur), text: nmItemFull(o.cur), kcal: o.cur.kcal, protein: o.cur.protein };
        const ctx = naiCtx({ slot: nmSlotName(o.slot), budget: Math.round(o.budget), ...(usesInput ? {} : { current: cur }), ...(tool === 'diet' ? { variant } : {}) });
        const payload = { text, ctx };
        if (photo) { payload.image = photo.image; payload.media_type = photo.media_type; }
        if (!usesInput) payload.ckey = `${o.cur.key}|${Math.round(o.budget / 25)}|${variant || ''}`;
        const r = await naiCall(tool, payload);
        busy = false;
        if (r) result = r;
        if (sheet.isConnected) render();
    };
    const render = () => {
        naiStopMic();
        sheet.innerHTML = `
            <span class="nm-sheet-grip" aria-hidden="true"></span>
            <h4><span aria-hidden="true">${icon}</span> ${nmEsc(t(title))} · ${nmEsc(nmSlotName(o.slot))}</h4>
            ${!usesInput ? `<div class="nm-swap-current"><span>${nmEsc(t('nm_swap_now'))}</span> <b>${nmEsc(nmItemShort(o.cur))}</b> · <bdi dir="ltr">~${o.cur.kcal}</bdi> ${nmEsc(t('calories_unit'))}</div>` : ''}
            ${usesInput && !result ? `
                ${naiBoxHtml('nai-swap-input', tool === 'fridge' ? 'nai_ph_fridge' : 'nai_ph_restaurant', text, 2)}
                <div class="nai-photo-row">
                    ${photo ? `<span class="nai-thumb"><img src="${photo.url}" alt=""><button type="button" class="nai-thumb-x" data-unphoto aria-label="${nmEsc(t('nai_photo_remove'))}" title="${nmEsc(t('nai_photo_remove'))}">✕</button></span>` : ''}
                    <button type="button" class="nm-chip" data-photo><span aria-hidden="true">📸</span> ${nmEsc(t(photo ? 'nai_photo_again' : 'nai_photo_btn'))}</button>
                </div>` : ''}
            ${!result ? `<button type="button" class="nm-btn-primary" data-go ${busy ? 'disabled' : ''}>${nmEsc(t(busy ? 'nm_swap_ai_busy' : 'nai_go'))}</button>` : ''}
            ${result ? `${result.meals.map((m, i) => naiMealHtml(m, i, 'nai_pick')).join('')}${result.note ? `<p class="nai-answer">${nmEsc(result.note)}</p>` : ''}
                <button type="button" class="nm-btn-ghost" data-again>↻ ${nmEsc(t('nai_again'))}</button>` : ''}
            <button type="button" class="nm-btn-ghost" data-back>${nmEsc(t('nm_back'))}</button>`;
        const ta = sheet.querySelector('#nai-swap-input');
        if (ta) ta.addEventListener('input', () => { text = ta.value; });
        const go = sheet.querySelector('[data-go]');
        if (go) go.addEventListener('click', run);
        const ph = sheet.querySelector('[data-photo]');
        if (ph) ph.addEventListener('click', async () => {
            if (ta) text = ta.value;
            const p = await naiPickPhoto();
            if (p) { if (photo && photo.url) URL.revokeObjectURL(photo.url); photo = p; }
            if (sheet.isConnected) render();
        });
        const un = sheet.querySelector('[data-unphoto]');
        if (un) un.addEventListener('click', () => { if (photo && photo.url) URL.revokeObjectURL(photo.url); photo = null; render(); });
        const again = sheet.querySelector('[data-again]');
        if (again) again.addEventListener('click', () => { result = null; render(); });
        sheet.querySelectorAll('[data-nai-pick]').forEach(b => b.addEventListener('click', async () => {
            const m = result && result.meals[Number(b.dataset.naiPick)];
            if (!m) return;
            b.disabled = true;
            const key = await nmCreateCustomMeal({ name: m.name, description: [m.description, m.how].filter(Boolean).join(' · ') || null, kcal: m.kcal, protein: m.protein, source: 'ai' });
            if (key && sheet.isConnected) o.confirm(key); else b.disabled = false;
        }));
        sheet.querySelector('[data-back]').addEventListener('click', () => { if (photo && photo.url) URL.revokeObjectURL(photo.url); naiStopMic(); o.back(); });
        sheet.scrollTop = 0;
    };
    // cheaper / a diet version: the meal is already known - ask at once (cached answers come back free)
    render();
    if (!usesInput) run();
}

// ---------- 📸 a photo of the plate (idea 1) ----------
function naiPlateBtnHtml(slot) {
    return `<button type="button" class="nm-chip nm-chip-icon nai-plate-btn" onclick="naiPlate('${slot}')" title="${nmEsc(t('nai_plate_btn'))}" aria-label="${nmEsc(t('nai_plate_btn'))}">📸</button>`;
}
async function naiPlate(slot) {
    if (!nmProfile || nmTodayCheckins[slot]) return;
    const photo = await naiPickPhoto();
    if (!photo) return;
    const SIZES = ['s', 'm', 'l', 'g'];
    let foods = null, busy = true;
    const ov = nmOpenSheet('', 'nai-sheet nai-plate-sheet', () => URL.revokeObjectURL(photo.url));
    const sheet = ov.querySelector('.nm-sheet');
    const kcalOf = f => f.off ? 0 : f.size === 'g' ? Math.round(f.m * (Number(f.g) || 0) / Math.max(1, f.grams || 100)) : f[f.size];
    const proteinOf = f => f.off ? 0 : Math.round(f.protein * (kcalOf(f) / Math.max(1, f.m)) * 10) / 10;
    const totals = () => (foods || []).reduce((a, f) => ({ kcal: a.kcal + kcalOf(f), protein: a.protein + proteinOf(f) }), { kcal: 0, protein: 0 });
    const head = `<span class="nm-sheet-grip" aria-hidden="true"></span>
        <h4><span aria-hidden="true">📸</span> ${nmEsc(nmSlotName(slot))} · ${nmEsc(t('nai_plate_title'))}</h4>
        <div class="nai-plate-photo"><img src="${photo.url}" alt=""></div>`;
    const render = () => {
        if (busy) {
            sheet.innerHTML = `${head}<div class="nm-loading-inline" aria-hidden="true"></div><p class="nai-answer">${nmEsc(t('nm_swap_ai_busy'))}</p>
                <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_back'))}</button>`;
            return;
        }
        if (!foods || !foods.length) {
            sheet.innerHTML = `${head}<p class="nai-answer">${nmEsc(t(foods ? 'nai_plate_none' : 'nai_fail'))}</p>
                <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_back'))}</button>`;
            return;
        }
        const tot = totals();
        sheet.innerHTML = `${head}
            <div class="nai-foods">${foods.map((f, i) => `
                <div class="nai-food${f.off ? ' is-off' : ''}" data-i="${i}">
                    <div class="nai-food-top">
                        <span class="nai-food-name">${nmEsc(f.name)}</span>
                        <span class="nai-food-kcal"><bdi dir="ltr">~${nmFmt(kcalOf(f))}</bdi></span>
                        <button type="button" class="nai-food-x" data-off="${i}" aria-pressed="${!!f.off}" aria-label="${nmEsc(t(f.off ? 'nai_food_back' : 'nai_food_remove'))}" title="${nmEsc(t(f.off ? 'nai_food_back' : 'nai_food_remove'))}">${f.off ? '↩' : '✕'}</button>
                    </div>
                    ${f.off ? '' : `<div class="nai-sizes" role="group" aria-label="${nmEsc(f.name)}">${SIZES.map(sz => `<button type="button" class="nai-size${f.size === sz ? ' on' : ''}" data-size="${sz}" data-i="${i}" aria-pressed="${f.size === sz}">${nmEsc(t('nai_size_' + sz))}</button>`).join('')}</div>
                    ${f.size === 'g' ? `<label class="nai-grams"><input type="number" inputmode="numeric" dir="ltr" min="1" max="2000" value="${nmEsc(f.g)}" data-grams="${i}" aria-label="${nmEsc(t('nai_size_g'))}"><span>${nmEsc(t('nai_size_g'))}</span></label>` : ''}`}
                </div>`).join('')}</div>
            <div class="nai-total">${nmEsc(t('nai_plate_total').replace('{kcal}', nmFmt(Math.round(tot.kcal))).replace('{p}', nmFmt(Math.round(tot.protein))))}</div>
            <button type="button" class="nm-btn-primary" data-log ${tot.kcal > 0 ? '' : 'disabled'}>${nmEsc(t('nai_plate_log'))}</button>
            <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('nm_back'))}</button>`;
        sheet.querySelectorAll('[data-size]').forEach(b => b.addEventListener('click', () => { const f = foods[Number(b.dataset.i)]; f.size = b.dataset.size; if (f.size === 'g' && !f.g) f.g = f.grams || 100; render(); }));
        sheet.querySelectorAll('[data-off]').forEach(b => b.addEventListener('click', () => { const f = foods[Number(b.dataset.off)]; f.off = !f.off; render(); }));
        sheet.querySelectorAll('[data-grams]').forEach(inp => inp.addEventListener('change', () => { foods[Number(inp.dataset.grams)].g = Math.max(1, Math.min(2000, Math.round(Number(inp.value) || 0))); render(); }));
        const log = sheet.querySelector('[data-log]');
        log.addEventListener('click', async () => {
            const kept = foods.filter(f => !f.off && kcalOf(f) > 0);
            if (!kept.length || nmTodayCheckins[slot]) return;
            log.disabled = true;
            const t2 = totals();
            const name = kept.map(f => f.name).join(', ').slice(0, 120);
            const key = await nmLogAiMeal(slot, { text: name, calories: Math.round(t2.kcal), protein: Math.round(t2.protein * 10) / 10 });
            if (key) { ov.remove(); URL.revokeObjectURL(photo.url); showAppToast(t('nai_plate_done')); } else log.disabled = false;
        });
    };
    render();
    const r = await naiCall('plate', { image: photo.image, media_type: photo.media_type, ctx: { slot: nmSlotName(slot) } });
    busy = false;
    // out of AI actions: the top-up window is open - this one closes
    if (!r && naiCall.limit) { ov.remove(); URL.revokeObjectURL(photo.url); return; }
    foods = r ? (r.foods || []).map(f => ({ ...f, size: 'm', g: f.grams || 100, off: false })) : null;
    if (ov.isConnected) render();
}
