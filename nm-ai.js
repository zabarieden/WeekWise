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
                if (needsText && words.length < 2) { showAppToast(t('nai_need_words'), 'error'); if (ta) ta.focus(); return; }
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
// 🍦 an everyday sweet (2026-12-25) is not offered with steady sugar
function nmCandyHidden(plan, slot, opt) { const P = NEW_ME_PLANS[plan] && NEW_ME_PLANS[plan][nmSrcSlot(slot)]; const o = P && P.options[opt]; return !!(o && o.candy && typeof nmCandyOff === 'function' && nmCandyOff()); }
// 🍫 the sweet options of the program that can replace a snack today (the AI picks from these)
function naiSweetCandidates() {
    const plan = nmProfile.plan;
    const out = [];
    nmActiveOrder().filter(s => /^snack/.test(s) && !nmTodayCheckins[s] && !nmIsFree(s)).forEach(s => {
        nmSlotOptsAll(plan, s).forEach(opt => {
            if (nmCandyHidden(plan, s, opt)) return;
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

// =====================================================================================================================
// Round 2 (ideas 8, 32, 37, 60, 62, 63, 65): one helper in its own small sheet - naiAsk
// o: { mode, icon, title (key), ph (placeholder key - '' = no box), needsText, intro (html above the button),
//      ready () → true when the button can be tapped, facts: async words → [lines] (null = not enough yet → o.empty key),
//      ckey: words → string, lastKey, render: result → html, bindResult (sheet, result, overlay), notMedical }
// =====================================================================================================================
function naiResultHtml(r) {
    if (r.lines) return naiLinesHtml(r.lines);
    if (r.text) return `<p class="nai-answer">${nmEsc(r.text)}</p>`;
    return '';
}
function naiAsk(o) {
    const ov = nmOpenSheet('', 'nai-sheet', naiStopMic);
    const sheet = ov.querySelector('.nm-sheet');
    const grip = '<span class="nm-sheet-grip" aria-hidden="true"></span>';
    const lk = o.lastKey || o.mode;
    const last = o.noLast ? null : naiLast(lk);
    let text = last ? last.text : '', result = last ? last.result : null, busy = false, empty = false;
    const render = () => {
        naiStopMic();
        const canGo = !busy && (!o.ready || o.ready());
        sheet.innerHTML = `${grip}
            <h4><span aria-hidden="true">${o.icon}</span> ${nmEsc(t(o.title))}</h4>
            ${result || empty ? '' : o.intro ? o.intro() : ''}
            ${result || empty || !o.ph ? '' : naiBoxHtml('nai-ask-input', o.ph, text, o.rows || 2)}
            ${result || empty ? '' : `<button type="button" class="nm-btn-primary" data-go ${canGo ? '' : 'disabled'}>${nmEsc(t(busy ? 'nm_swap_ai_busy' : (o.go || 'nai_go')))}</button>`}
            ${empty ? `<p class="nai-answer">${nmEsc(t(o.empty || 'nai_ins_little'))}</p>` : ''}
            ${result ? (o.render ? o.render(result) : naiResultHtml(result)) : ''}
            ${result && o.notMedical ? `<p class="nai-medical">${nmEsc(t('nai_not_medical'))}</p>` : ''}
            ${result && (o.ph || o.intro) ? `<button type="button" class="nm-btn-ghost" data-again>↻ ${nmEsc(t('nai_again'))}</button>` : ''}
            <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('close_btn'))}</button>`;
        const ta = sheet.querySelector('#nai-ask-input');
        if (ta) ta.addEventListener('input', () => { text = ta.value; });
        if (o.bindIntro && !result) o.bindIntro(sheet, render);
        if (o.bindResult && result) o.bindResult(sheet, result, ov);
        const go = sheet.querySelector('[data-go]');
        if (go) go.addEventListener('click', run);
        const again = sheet.querySelector('[data-again]');
        if (again) again.addEventListener('click', () => { result = null; render(); });
        sheet.scrollTop = 0;
    };
    const run = async () => {
        naiStopMic();
        const ta = sheet.querySelector('#nai-ask-input');
        const words = (ta ? ta.value : text).trim();
        text = words;
        if (o.needsText && words.length < 2) { showAppToast(t('nai_need_words'), 'error'); if (ta) ta.focus(); return; }
        busy = true; render();
        let facts = null;
        try { facts = o.facts ? await o.facts(words) : []; } catch { facts = null; }
        if (!ov.isConnected) return;
        if (o.facts && (!facts || !facts.length)) { busy = false; empty = true; render(); return; }
        const r = await naiCall(o.mode, { text: words, ctx: { ...(o.ctx ? o.ctx() : {}), facts: facts || [] }, ckey: o.ckey ? o.ckey(words, facts) : '' });
        busy = false;
        if (!ov.isConnected) return;
        if (r) { result = r; if (!o.noLast) naiSaveLast(lk, words, r); }
        render();
    };
    render();
    if (o.auto && !result) run();
    return ov;
}
// a short "fingerprint" of the facts - a new day of data asks again, the same data comes back free
function naiSig(lines) {
    let h = 0;
    const s = (lines || []).join('|');
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
}

// ---------- ⚖️ when the weight is not moving (idea 63 - her note: delicate) ----------
// Only how long it has stayed about the same and how the menu went are sent - never the weights themselves
function naiWeightBtnHtml() {
    if (!Array.isArray(nmWeights) || nmWeights.length < 2) return '';
    return `<button type="button" class="nm-row-btn nai-row-btn" onclick="naiOpenWeight()"><span aria-hidden="true">⚖️</span> ${nmEsc(t('nai_weight_btn'))}</button>`;
}
function naiWeightFacts() {
    const list = (nmWeights || []).filter(w => Number(w.weight_value) > 0);
    if (list.length < 2) return null;
    const lastW = list[list.length - 1];
    const latest = Number(lastW.weight_value);
    // going back while the weight stays within ±0.5 of the latest one
    let since = lastW.weight_date;
    for (let i = list.length - 2; i >= 0; i--) {
        if (Math.abs(Number(list[i].weight_value) - latest) > 0.5) break;
        since = list[i].weight_date;
    }
    const days = Math.max(0, nmDaysBetween(since, lastW.weight_date));
    const out = [
        `About the same weight for about ${Math.max(1, Math.round(days / 7))} week(s) (${list.length} weigh-ins in all)`,
        `Daily menu: about ${nmGoal()} kcal, day ${nmJourneyDay()} of the program`,
    ];
    // 🌱 the soft streak (2026-12-21): a weekly count that never "breaks" - so the AI does not talk about a broken run
    try { const st = nmStreaks(), sw = nmSoftWeek(); out.push(`Good days so far: ${st.good}; good days this week: ${sw.n} of 7 (a soft weekly count - a missed day erases nothing, every Sunday starts a clean week)`); } catch {}
    return out;
}
function naiOpenWeight() {
    naiAsk({
        mode: 'weight', icon: '⚖️', title: 'nai_weight_title', auto: true, lastKey: 'weight',
        facts: async () => naiWeightFacts(), empty: 'nai_ins_little',
        ckey: (w, f) => `${getLocalDateString().slice(0, 8)}${Math.floor(Number(getLocalDateString().slice(8)) / 7)}|${naiSig(f)}`,
    });
}

// ---------- 📊 insights of the month (ideas 37, 62, 65) - under the check-in table on the month screen ----------
function naiInsightsHtml() {
    return `
        <div class="nm-card nai-ins">
            <div class="nm-sheet-label">${SPARK_ICON} ${nmEsc(t('nai_ins_title'))}</div>
            <div class="nai-tools">
                <button type="button" class="nm-chip" onclick="naiOpenInsight('helped')"><span aria-hidden="true">🌟</span> ${nmEsc(t('nai_ins_helped'))}</button>
                <button type="button" class="nm-chip" onclick="naiOpenInsight('moodfood')"><span aria-hidden="true">💭</span> ${nmEsc(t('nai_ins_mood'))}</button>
                <button type="button" class="nm-chip" onclick="naiOpenInsight('protein')"><span aria-hidden="true">💪</span> ${nmEsc(t('nai_ins_protein'))}</button>
            </div>
        </div>`;
}
async function naiMonthFacts(mode) {
    const key = (typeof nmMonthKey === 'string' && nmMonthKey) || getLocalDateString().slice(0, 7);
    const [y, m] = key.split('-').map(Number);
    const today = getLocalDateString();
    const first = `${key}-01`;
    const lastDay = `${key}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`;
    if (first > today) return null;
    const { data } = await supabaseClient.rpc('new_me_day_stats', { p_from: first, p_to: lastDay < today ? lastDay : today });
    const rows = (data || []).filter(r => Number(r.checks) > 0 || Number(r.kcal) > 0 || r.mood != null);
    const withMood = rows.filter(r => r.mood != null);
    if (rows.length < 5 || (mode === 'moodfood' && withMood.length < 4)) return null;
    const wd = ds => { try { return new Intl.DateTimeFormat('en', { weekday: 'short' }).format(new Date(`${ds}T12:00:00`)); } catch { return ''; } };
    const meals = nmActiveOrder().length;
    return [`Meals in the menu each day: ${meals}; daily menu about ${nmGoal()} kcal`].concat(rows.slice(0, 31).map(r =>
        `${r.day} ${wd(r.day)}: meals marked ${Number(r.checks) || 0}/${meals}, ~${Math.round(Number(r.kcal) || 0)} kcal` +
        (r.mood != null ? `, mood ${r.mood}/5, energy ${r.energy}/5, hunger ${r.hunger}/5` : '') + (r.free ? ', planned free day' : '')));
}
async function naiProteinFacts() {
    const today = getLocalDateString();
    const from = nmAddDays(today, -6);
    const { data } = await supabaseClient.from('calorie_tracker').select('date, protein_grams').eq('user_id', currentUserId).gte('date', from).lte('date', today);
    const byDay = {};
    (data || []).forEach(r => { byDay[r.date] = (byDay[r.date] || 0) + (Number(r.protein_grams) || 0); });
    const days = Object.keys(byDay).sort();
    if (days.length < 3) return null;
    const goal = typeof getProteinDailyGoal === 'function' ? Math.round(Number(getProteinDailyGoal()) || 0) : 0;
    // the options in the person's menu with the most protein (by name - the AI names them)
    const plan = nmProfile.plan;
    const opts = [], seen = new Set();
    nmActiveOrder().filter(s => !nmIsFree(s)).forEach(s => nmSlotOptsAll(plan, s).forEach(opt => {
        if (nmCandyHidden(plan, s, opt)) return;
        // dinner in "3 meals + 2 snacks" uses the lunch dishes - each dish once
        const key = nmItemKey(plan, s, opt);
        if (seen.has(key)) return;
        seen.add(key);
        const it = nmItemInfo(key);
        if (it && it.protein) opts.push({ name: nmItemShort(it), slot: nmSlotName(s), protein: Number(it.protein) || 0, kcal: it.kcal });
    }));
    opts.sort((a, b) => b.protein - a.protein);
    return [goal ? `Daily protein goal: about ${goal} g` : 'Daily protein goal: not set']
        .concat(days.map(d => `${d}: about ${Math.round(byDay[d])} g protein`))
        .concat(opts.slice(0, 8).map(x => `Menu option (${x.slot}): ${x.name} – ~${Math.round(x.protein)} g protein, ~${x.kcal} kcal`));
}
function naiOpenInsight(mode) {
    const def = { helped: ['🌟', 'nai_ins_helped'], moodfood: ['💭', 'nai_ins_mood'], protein: ['💪', 'nai_ins_protein'] }[mode];
    if (!def) return;
    const month = (typeof nmMonthKey === 'string' && nmMonthKey) || getLocalDateString().slice(0, 7);
    naiAsk({
        mode, icon: def[0], title: def[1], auto: true, lastKey: mode === 'protein' ? 'protein' : `${mode}_${month}`,
        facts: async () => mode === 'protein' ? naiProteinFacts() : naiMonthFacts(mode), empty: 'nai_ins_little',
        ckey: (w, f) => `${mode === 'protein' ? getLocalDateString() : month}|${naiSig(f)}`,
    });
}

// ---------- 🥒 real or emotional hunger (idea 32) - three taps, then one gentle suggestion ----------
const NAI_HUNGER_QS = [['q1', ['a', 'b', 'c']], ['q2', ['a', 'b']], ['q3', ['a', 'b', 'c', 'd']]];
const NAI_HUNGER_EN = {
    q1: ['Last meal', { a: 'less than 2 hours ago', b: '2–4 hours ago', c: 'more than 4 hours ago' }],
    q2: ['The hunger came', { a: 'slowly, and any food would do', b: 'suddenly, for something specific' }],
    q3: ['Right now', { a: 'a regular day', b: 'stress or sadness', c: 'boredom', d: 'tiredness' }],
};
const NAI_CHOICE_ICON = { drink: '💧', wait: '⏳', eat: '🍽️' };
function naiHungerBtnHtml() {
    return `<button type="button" class="nm-btn-primary nai-hunger-go" onclick="naiOpenHunger()">${SPARK_ICON} ${nmEsc(t('nai_hunger_check'))}</button>`;
}
function naiOpenHunger() {
    const ans = {};
    naiAsk({
        mode: 'hunger', icon: '🥒', title: 'nai_hunger_check', lastKey: 'hunger',
        intro: () => NAI_HUNGER_QS.map(([q, opts]) => `
            <div class="nm-sheet-label">${nmEsc(t('nai_h' + q))}</div>
            <div class="nai-tools nai-qs" role="group" aria-label="${nmEsc(t('nai_h' + q))}">${opts.map(a => `<button type="button" class="nm-chip${ans[q] === a ? ' on' : ''}" data-q="${q}" data-a="${a}" aria-pressed="${ans[q] === a}">${nmEsc(t(`nai_h${q}_${a}`))}</button>`).join('')}</div>`).join(''),
        bindIntro: (sheet, render) => sheet.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => { ans[b.dataset.q] = b.dataset.a; render(); })),
        ready: () => NAI_HUNGER_QS.every(([q]) => ans[q]),
        facts: async () => {
            const now = new Date();
            const next = nmActiveOrder().find(s => !nmTodayCheckins[s] && !nmIsFree(s));
            return NAI_HUNGER_QS.map(([q]) => `${NAI_HUNGER_EN[q][0]}: ${NAI_HUNGER_EN[q][1][ans[q]]}`)
                .concat([`Time now: ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
                    `Room left today beyond the menu: about ${nmMenuRoom()} kcal`,
                    next ? `Next meal in the menu: ${nmSlotName(next)} – ${nmItemShort(nmItemInfo(nmTodayKey(next)))}` : 'All of today\'s meals are already eaten']);
        },
        ckey: () => `${getLocalDateString()}|${NAI_HUNGER_QS.map(([q]) => ans[q]).join('')}|${Math.round(nmMenuRoom() / 50)}`,
        render: r => `
            <div class="nai-choice">
                <span class="nai-choice-icon" aria-hidden="true">${NAI_CHOICE_ICON[r.choice] || '💧'}</span>
                <b>${nmEsc(t('nai_hc_' + r.choice))}</b>
            </div>
            <p class="nai-answer">${nmEsc(r.text)}</p>`,
    });
}

// ---------- 🕐 meal times for shifts / changing days (idea 60) - inside the meal-times window ----------
function naiTimesBtnHtml() {
    return `<button type="button" class="nm-row-btn nai-row-btn" onclick="naiOpenTimes()"><span aria-hidden="true">🕐</span> ${nmEsc(t('nai_times_btn'))}</button>`;
}
function naiOpenTimes() {
    naiAsk({
        mode: 'times', icon: '🕐', title: 'nai_times_btn', ph: 'nai_ph_times', needsText: true, rows: 3, lastKey: 'times',
        facts: async () => ['Meals in order: ' + nmActiveOrder().map(s => {
            const tm = typeof nmSlotReminderTime === 'function' ? nmSlotReminderTime(s) : '';
            return `${nmSlotName(s)}${tm ? ` (now ${tm})` : ''}`;
        }).join(', ')],
        ckey: w => naiNorm(w) + '|' + nmActiveOrder().join(','),
        render: r => `
            <div class="nai-days">${r.days.map(d => `<div class="nai-day"><b>${nmEsc(d.day)}</b><span>${nmEsc(d.line)}</span></div>`).join('')}</div>
            ${r.note ? `<p class="nai-why">${nmEsc(r.note)}</p>` : ''}`,
    });
}

// ---------- 🛒 the shopping list: the person's own meals have no ingredient list → the AI completes it (idea 8) ----------
let naiShopExtra = null;            // { sig, items: [{ name, amount, group, off }] }
function naiShopCustom(days) {
    const counts = {};
    const today = getLocalDateString();
    for (let i = 0; i < days; i++) {
        const ds = nmAddDays(today, i);
        const dayRow = nmWeekDays.find(r => r.day === ds);
        nmActiveOrder().forEach(slot => {
            if (dayRow && dayRow.free_slot === slot) return;
            if (i === 0 && nmTodayCheckins[slot]) return;
            const ov = dayRow && dayRow.overrides && dayRow.overrides[slot];
            const key = nmValidKey(ov) ? ov : nmPermanentKey(slot);
            if (NEW_ME_INGREDIENTS[key] || !nmCustomMeal(key)) return;
            counts[key] = (counts[key] || 0) + 1;
        });
    }
    return Object.entries(counts).map(([key, n]) => { const it = nmItemInfo(key); return { key, n, name: it ? it.name : '', text: it ? it.text : '' }; }).filter(x => x.name);
}
function naiShopSig(list) { return naiSig(list.map(x => `${x.key}:${x.n}`).sort()); }
function naiShopItemsOn() {
    if (!naiShopExtra || naiShopExtra.sig !== naiShopSig(naiShopCustom(nmShopDays))) return [];
    return naiShopExtra.items.filter(x => !x.off);
}
function naiShopCardHtml(days) {
    const list = naiShopCustom(days);
    if (!list.length) return '';
    const sig = naiShopSig(list);
    const have = naiShopExtra && naiShopExtra.sig === sig ? naiShopExtra.items : null;
    if (!have) {
        return `
            <div class="nm-card nai-shop">
                <p class="nai-answer">${nmEsc(t('nai_shop_custom').replace('{n}', nmFmt(list.length)))}</p>
                <button type="button" class="nm-btn-primary" onclick="naiShopFill(this)">${SPARK_ICON} ${nmEsc(t('nai_shop_fill'))}</button>
            </div>`;
    }
    const groups = Object.keys(NEW_ME_SHOP_GROUPS);
    return `
        <div class="nm-shop-group nai-shop-list">
            <div class="nm-sheet-label">${SPARK_ICON} ${nmEsc(t('nai_shop_ai_title'))}</div>
            ${groups.map(g => have.map((x, i) => x.group === g ? `<label class="nm-shop-item${x.off ? ' off' : ''}"><input type="checkbox" ${x.off ? '' : 'checked'} onchange="naiShopToggle(${i}, this.checked)"><span class="nm-shop-name">${nmEsc(x.name)}</span><span class="nm-shop-qty">${nmEsc(x.amount)}</span></label>` : '').join('')).join('')}
        </div>`;
}
function naiShopToggle(i, on) {
    if (!naiShopExtra || !naiShopExtra.items[i]) return;
    naiShopExtra.items[i].off = !on;
    nmRenderShop(document.getElementById('nm-view-body'));
}
async function naiShopFill(btn) {
    const list = naiShopCustom(nmShopDays);
    if (!list.length) return;
    btn.disabled = true;
    btn.textContent = t('nm_swap_ai_busy');
    const facts = list.map(x => `${x.name}${x.text ? ` (${x.text.slice(0, 140)})` : ''} – planned ${x.n} time(s)`);
    const sig = naiShopSig(list);
    const r = await naiCall('shop', { ctx: { facts }, ckey: `${sig}|${nmShopDays}` });
    if (r && r.items) naiShopExtra = { sig, items: r.items.map(x => ({ ...x, off: false })) };
    const body = document.getElementById('nm-view-body');
    if (body && nmView === 'shop') nmRenderShop(body);
}
function naiShopLines() { return naiShopItemsOn().map(x => x.amount ? `${x.name} — ${x.amount}` : x.name); }

// =====================================================================================================================
// 🏆 The challenges (ideas 21, 22, 23 - 2026-12-20)
//   🧭 "Which challenge fits me?" (21): the person's challenges so far (finished / stopped, how it felt, what helped or was
//      hard) → 2 challenges from the app's own list, each with one warm reason → "Details" opens its usual sheet.
//   ✏️ "A challenge in my words" (22): a few words ("stop snacking at night") → a week challenge: a name, ONE daily task,
//      a short description, tips, an icon. The name and the task can be fixed; nothing is saved until the start is chosen in
//      the challenge's usual sheet (new-me-challenges.js: nmChCustomPending → the row's column custom).
//   🌙 "What happened yesterday?" (23): in "Yesterday isn't marked yet" - one gentle question (what got in the way) →
//      a kind line and one small step for today. Nothing is marked and nothing is saved.
// =====================================================================================================================
function naiChCardHtml() {
    if (!nmChallengesLoaded) return '';
    const mine = [], seen = new Set();
    for (let i = nmChallenges.length - 1; i >= 0; i--) {
        const c = nmChallenges[i];
        if (!c.custom || seen.has(c.challenge_key)) continue;
        seen.add(c.challenge_key);
        const d = nmChDef(c.challenge_key);
        if (d && !nmChActiveOfKey(c.challenge_key)) mine.push(d);
    }
    return `
        <section class="nm-card nai-ch">
            <div class="nm-sheet-label">${SPARK_ICON} ${nmEsc(t('naic_title'))}</div>
            <div class="nai-tools">
                <button type="button" class="nm-chip" onclick="naiOpenNextCh()"><span aria-hidden="true">🧭</span> ${nmEsc(t('naic_next_btn'))}</button>
                <button type="button" class="nm-chip" onclick="naiOpenMyCh()"><span aria-hidden="true">✏️</span> ${nmEsc(t('naic_mine_btn'))}</button>
            </div>
            ${mine.length ? `<div class="nm-sheet-label nai-ch-mine-label">${nmEsc(t('naic_mine_list'))}</div><div class="nm-ch-tiles">${mine.slice(0, 6).map(nmChTileHtml).join('')}</div>` : ''}
        </section>`;
}

// ---------- 🧭 the next challenge that fits (21) ----------
const NAI_CH_STATUS = { done: 'finished', ended: 'ended before it was finished', cancelled: 'stopped', active: 'running now' };
const NAI_MOOD_EN = ['very hard', 'hard', 'okay', 'good', 'very good'];
function naiChHistory() {
    return nmChallenges.filter(c => NAI_CH_STATUS[c.status] && nmChDef(c.challenge_key)).slice(-14).map(c => {
        let line = `${nmChTitle(c.challenge_key)} (${c.kind}, ${c.days} days): ${NAI_CH_STATUS[c.status]}`;
        if (c.status === 'active') { const st = nmChState(c); line += st.scheduled ? ', starts soon' : `, day ${st.dayN}, ${st.done} done`; }
        if (c.reflect_mood) line += `; felt ${NAI_MOOD_EN[c.reflect_mood - 1] || ''}`;
        if (c.reflect_helped) line += `; helped: ${String(c.reflect_helped).slice(0, 50)}`;
        if (c.reflect_hard) line += `; hard: ${String(c.reflect_hard).slice(0, 50)}`;
        return line;
    });
}
function naiChOptions() {
    const act = new Set(nmChActive().map(c => c.challenge_key));
    return NEW_ME_CHALLENGES.concat(NEW_ME_GROWTH).filter(d => !act.has(d.key))
        .map(d => ({ key: d.key, name: nmChTitle(d.key), kind: d.kind, days: d.days, ...(d.area ? { area: d.area } : {}) }));
}
function naiOpenNextCh() {
    naiAsk({
        mode: 'nextch', icon: '🧭', title: 'naic_next_btn', auto: true, lastKey: 'nextch',
        facts: async () => { const h = naiChHistory(); return h.length ? h : ['No challenges yet - this will be the first one']; },
        ctx: () => ({ options: naiChOptions() }),
        ckey: (w, f) => `${getLocalDateString()}|${naiSig(f)}`,
        render: r => `<div class="nai-ch-picks">${(r.picks || []).map(p => {
            const d = nmChDef(p.key);
            return d ? `
                <div class="nai-ch-pick">
                    <div class="nai-ch-pick-head">
                        <span class="nm-ch-icon" data-chc="${nmChPal(d)}" aria-hidden="true">${d.icon}</span>
                        <div class="nai-ch-pick-text"><span class="nm-ch-kind">${nmEsc(nmChKindLabel(d.kind))} · ${nmEsc(t('nm_ch_days_n').replace('{n}', nmFmt(d.days)))}</span><b>${nmEsc(nmChTitle(p.key))}</b></div>
                    </div>
                    <p class="nai-answer">${nmEsc(p.why)}</p>
                    <button type="button" class="nm-btn-primary" data-nai-ch="${p.key}">${nmEsc(t('nm_ch_details'))}</button>
                </div>` : '';
        }).join('')}</div>`,
        bindResult: (sheet, r, ov) => sheet.querySelectorAll('[data-nai-ch]').forEach(b => b.addEventListener('click', () => { ov.remove(); nmOpenChallenge(b.dataset.naiCh); })),
    });
}

// ---------- ✏️ a challenge in my words (22) ----------
function naiMyChPal(r) { return NM_CH_CUSTOM_AREAS.includes(r.area) ? r.area : 'mini'; }
function naiOpenMyCh() {
    naiAsk({
        mode: 'mych', icon: '✏️', title: 'naic_mine_btn', ph: 'naic_ph_mine', needsText: true, rows: 3, lastKey: 'mych',
        ckey: w => naiNorm(w),
        render: r => `
            <div class="nai-mych">
                <div class="nm-ch-sheet-head">
                    <span class="nm-ch-icon big" data-chc="${naiMyChPal(r)}" aria-hidden="true">${r.icon}</span>
                    <span class="nm-ch-kind">${nmEsc(t('nm_week_ch_label'))} · ${nmEsc(t('nm_ch_days_n').replace('{n}', nmFmt(7)))}</span>
                </div>
                <label class="nm-sheet-label" for="nai-mych-title">${nmEsc(t('naic_f_title'))}</label>
                <input type="text" id="nai-mych-title" class="nm-ai-input nai-input nai-mych-in" maxlength="40" value="${nmEsc(r.title)}">
                <label class="nm-sheet-label" for="nai-mych-task">${nmEsc(t('naic_f_task'))}</label>
                <textarea id="nai-mych-task" class="nm-ai-input nai-input nai-mych-in" rows="2" maxlength="90">${nmEsc(r.task)}</textarea>
                ${r.desc ? `<p class="nm-ch-desc">${nmEsc(r.desc)}</p>` : ''}
                ${(r.tips || []).length ? `<div class="nm-sheet-label">💡 ${nmEsc(t('naic_tips'))}</div>${naiLinesHtml(r.tips)}` : ''}
                <button type="button" class="nm-btn-primary" data-mych-go>${nmEsc(t('naic_mych_next'))}</button>
            </div>`,
        bindResult: (sheet, r, ov) => {
            const go = sheet.querySelector('[data-mych-go]');
            if (!go) return;
            go.addEventListener('click', () => {
                const ti = sheet.querySelector('#nai-mych-title'), ta = sheet.querySelector('#nai-mych-task');
                const title = ti.value.trim().slice(0, 40), task = ta.value.trim().slice(0, 90);
                if (!title || !task) { showAppToast(t('nai_need_words'), 'error'); (title ? ta : ti).focus(); return; }
                const key = 'ai_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
                nmChCustomPending[key] = { title, task, desc: r.desc || '', tips: (r.tips || []).slice(0, 3), area: r.area || 'self', icon: r.icon || '🌱' };
                ov.remove();
                nmOpenChallenge(key);
            });
        },
    });
}

// ---------- 🌙 what happened yesterday? (23) ----------
const NAI_YDAY = ['tired', 'busy', 'event', 'forgot', 'mood', 'other'];
const NAI_YDAY_EN = { tired: 'tiredness', busy: 'a very busy day', event: 'an event or going out', forgot: 'simply forgot', mood: 'a hard day emotionally', other: 'something else' };
function naiOpenChYesterday(id) {
    const c = nmChallenges.find(x => x.id === id);
    if (!c || !nmChDef(c.challenge_key)) return;
    let why = null;
    naiAsk({
        mode: 'chyday', icon: '🌙', title: 'naic_y_title', ph: 'nai_ph_more', lastKey: `chyday_${id}`,
        intro: () => `
            <p class="nai-y-ch">${nmChIco(nmChDef(c.challenge_key))} <b>${nmEsc(nmChTitle(c.challenge_key))}</b></p>
            <div class="nm-sheet-label">${nmEsc(t('naic_y_q'))}</div>
            <div class="nai-tools nai-qs" role="group" aria-label="${nmEsc(t('naic_y_q'))}">${NAI_YDAY.map(k => `<button type="button" class="nm-chip${why === k ? ' on' : ''}" data-why="${k}" aria-pressed="${why === k}">${nmEsc(t('naic_y_' + k))}</button>`).join('')}</div>`,
        bindIntro: (sheet, render) => sheet.querySelectorAll('[data-why]').forEach(b => b.addEventListener('click', () => { why = b.dataset.why; render(); })),
        ready: () => !!why,
        facts: async () => {
            const st = nmChState(c);
            return [`Challenge: ${nmChTitle(c.challenge_key)} - each day: ${nmChTask(c.challenge_key)}`,
                `Day ${st.dayN} of ${c.days}; days done so far: ${st.done}`,
                `What got in the way yesterday: ${NAI_YDAY_EN[why] || 'something else'}`];
        },
        ckey: w => `${c.id}|${nmChState(c).yesterday}|${why}|${naiNorm(w)}`,
        render: r => `<p class="nai-answer">${nmEsc(r.text)}</p><div class="nai-step">${SPARK_ICON}<b>${nmEsc(r.step)}</b></div>`,
    });
}

// =====================================================================================================================
// 🐾 Sky talks (ideas 12, 13, 14 - 2026-12-20). Sky's lines never have emoji (the server removes them).
//   12 "A question for Sky": tap Sky in the hall → the window of the characters → a small chat, up to 3 questions a day
//      (this device; the questions and answers of today only - kept here, never in the account).
//   13 "How was today?": from 19:30 a thought bubble above Sky (the same cloud as the week's tip) → what went well today
//      and one small thing for tomorrow. Once a day; it can be opened again from Sky's window.
//   14 "I remembered something": once a day before the evening, when there is a wish in the jar or a goal - Sky mentions
//      one of them (the same one all day) and one tiny thing for today.
//   The week's tip comes first: the bubble shows only when there is no new tip.
// =====================================================================================================================
const NAI_MOON_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M20.5 4.5a11.5 11.5 0 1 0 7 20.6A10 10 0 0 1 20.5 4.5z" fill="#f6d27a" stroke="#b8863b" stroke-width="1.4"/><path d="M24 7l.8 1.8 1.8.8-1.8.8-.8 1.8-.8-1.8-1.8-.8 1.8-.8z" fill="#b8863b"/></svg>';
const NAI_NOTE_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="6" y="7" width="20" height="18" rx="3" fill="#ffd1e3" stroke="#c0337f" stroke-width="1.4" transform="rotate(-6 16 16)"/><path d="M16 21.5s-5-3-5-6.4a2.6 2.6 0 0 1 5-1 2.6 2.6 0 0 1 5 1c0 3.4-5 6.4-5 6.4z" fill="#c0337f"/></svg>';
const NAI_SKY_MAX = 3;
function naiSkyAvatar() { try { return `<img class="nai-sky-av" src="world/${nmgShownStage().img}" alt="">`; } catch { return ''; } }
// what was already shown today (this device)
function naiSkyKey() { return `weekwise_nai_sky_${currentUserId || ''}`; }
function naiSkyState() {
    const today = getLocalDateString();
    try { const v = JSON.parse(localStorage.getItem(naiSkyKey()) || 'null'); return v && v.date === today ? v : { date: today }; } catch { return { date: today }; }
}
function naiSkySet(k) { const v = naiSkyState(); v[k] = 1; try { localStorage.setItem(naiSkyKey(), JSON.stringify(v)); } catch { /* not important */ } }

// ---------- 14: the wishes in the jar and the written goals ----------
let naiSkyGoals = null, naiSkyLoading = false;
function naiSkyLoad() {
    if (naiSkyLoading || !supabaseClient || !currentUserId) return;
    naiSkyLoading = true;
    const jobs = [];
    if (typeof roomWishes !== 'undefined' && roomWishes === null && typeof roomFetchWishes === 'function') jobs.push(Promise.resolve(roomFetchWishes()).catch(() => {}));
    if (naiSkyGoals === null) jobs.push(Promise.resolve(supabaseClient.from('vision_goals').select('*').eq('user_id', currentUserId).limit(30)).then(({ data }) => { naiSkyGoals = data || []; }, () => { naiSkyGoals = []; }));
    Promise.all(jobs).then(() => { naiSkyLoading = false; naiSkyInsertBubble(); });
}
function naiSkyMemList() {
    const out = [];
    if (typeof roomWishes !== 'undefined' && Array.isArray(roomWishes)) roomWishes.forEach(w => { if (w && w.text) out.push(['wish', String(w.text)]); });
    (Array.isArray(naiSkyGoals) ? naiSkyGoals : []).forEach(g => {
        if (g && g.title && !(g.achieved || g.achieved_at || g.completed || g.completed_at || g.status === 'done' || g.archived || g.archived_at)) out.push(['goal', String(g.title)]);
    });
    return out;
}
// the same one all day (so the answer comes back free), another one tomorrow
function naiSkyMemPick() {
    const l = naiSkyMemList();
    if (!l.length) return null;
    const d = nmDaysBetween('2026-01-01', getLocalDateString());
    return l[((d % l.length) + l.length) % l.length];
}

// ---------- the bubble above Sky in the hall ----------
function naiSkyBubbleKind() {
    if (!nmProfile) return null;
    // 💬 the talk with Sky every two weeks comes first (nm-sky-talk.js, her pick 2026-12-26: a glowing bubble + a push)
    if (typeof nskDue === 'function' && nskDue()) return 'talk';
    // the adaptation week (days 1–7): the day's gentle tip, once a day (new-me.js nmAdapt*, no AI)
    if (typeof nmAdaptBubbleDue === 'function' && nmAdaptBubbleDue()) return 'adapt';
    // once a week: what the hunger-before-meals answers show (new-me.js nmHb*, no AI)
    if (typeof nmHbBubbleDue === 'function' && nmHbBubbleDue()) return 'hunger';
    // about once a week, for whoever said people around make good eating harder: a small gentle tip (nm-people.js, no AI)
    if (typeof nmpeDue === 'function' && nmpeDue()) return 'people';
    const st = naiSkyState();
    if (typeof nmCheckinOpen === 'function' && nmCheckinOpen()) return st.eve ? null : 'eve';
    if (st.mem) return null;
    if (naiSkyGoals === null || (typeof roomWishes !== 'undefined' && roomWishes === null)) { naiSkyLoad(); return null; }
    return naiSkyMemList().length ? 'mem' : null;
}
function naiSkyPos() { return (typeof nmgMePos !== 'undefined' && nmgMePos) || (typeof NMG_ME_HOME !== 'undefined' ? NMG_ME_HOME : { x: 195, y: 595 }); }
function naiSkyBubbleHtml() {
    const kind = naiSkyBubbleKind();
    if (!kind) return '';
    const a = nmTipAnchor(naiSkyPos());
    if (kind === 'talk') return `<button type="button" class="nmh-weektip nai-sky-bub nsk-bub" data-kind="talk" style="left:${nmhX(a.x)};top:${nmhY(a.y)}" onclick="naiOpenSky('talk')"><span class="nmh-weektip-ic">${NSK_SVG}</span><span class="nmh-weektip-t">${nmEsc(nskBubbleText(nskDue()))}</span></button>`;
    return `<button type="button" class="nmh-weektip nai-sky-bub" data-kind="${kind}" style="left:${nmhX(a.x)};top:${nmhY(a.y)}" onclick="naiOpenSky('${kind}')"><span class="nmh-weektip-ic">${kind === 'adapt' ? NM_SS_LEAF.replace('currentColor', '#5fbf86') : kind === 'hunger' ? NM_HB_SVG : kind === 'people' ? NMPE_SVG : kind === 'eve' ? NAI_MOON_SVG : NAI_NOTE_SVG}</span><span class="nmh-weektip-t">${nmEsc(t(kind === 'adapt' ? 'nm_adapt_bub' : kind === 'hunger' ? 'nm_hb_bub' : kind === 'people' ? 'nm_people_bub' : kind === 'eve' ? 'naisky_eve_bub' : 'naisky_mem_bub'))}</span></button>`;
}
function naiSkyInsertBubble() {
    const hall = document.querySelector('#new-me-root .nmh');
    if (!hall || hall.querySelector('.nmh-weektip')) return;
    const html = naiSkyBubbleHtml();
    if (!html) return;
    const tip = hall.querySelector('.nmh-tip');
    if (tip) tip.insertAdjacentHTML('beforebegin', html); else hall.insertAdjacentHTML('beforeend', html);
    nmTipFollow(naiSkyPos());
}
function naiOpenSky(kind) {
    document.querySelectorAll('.nai-sky-bub').forEach(b => b.remove());
    if (kind === 'talk') nskOpen();
    else if (kind === 'adapt') nmOpenAdaptTip();
    else if (kind === 'hunger') nmHbOpenSky();
    else if (kind === 'people') nmpeOpen();
    else if (kind === 'eve') naiOpenSkyEve(); else naiOpenSkyMem();
}

// ---------- 13: this evening's summary ----------
function naiSkyEveFacts() {
    const c = naiCtx();
    const out = [`Meals marked today: ${c.meals.filter(m => m.done).length} of ${c.meals.length}`];
    try { const sw = nmSoftWeek(); out.push(`Good days this week: ${sw.n} of 7 (a soft weekly count - never call it a broken streak)`); } catch { /* no count */ }
    if (typeof nmToday !== 'undefined' && nmToday && nmToday.checkin_at) out.push(`Evening check-in (1 to 5): mood ${nmToday.mood}, energy ${nmToday.energy}, hunger ${nmToday.hunger}`);
    try { const ch = getPeekChallengeItems(); if (ch.length) out.push(`Challenges marked today: ${ch.filter(i => i.done).length} of ${ch.length}`); } catch { /* no challenges */ }
    if (typeof nmIsFreeDay === 'function' && nmIsFreeDay(getLocalDateString())) out.push('Today is the planned free day of the week');
    return out;
}
function naiOpenSkyEve() {
    naiSkySet('eve');
    naiAsk({
        mode: 'skyeve', icon: naiSkyAvatar(), title: 'naisky_eve_title', auto: true, lastKey: 'skyeve',
        facts: async () => naiSkyEveFacts(), ctx: () => naiCtx(),
        ckey: (w, f) => `${getLocalDateString()}|${naiSig(f)}`,
        render: r => `
            <div class="nai-sky-say">
                <p class="nai-answer">${nmEsc(r.good)}</p>
                <div class="nm-sheet-label">${nmEsc(t('naisky_tomorrow'))}</div>
                <div class="nai-step">${NAI_MOON_SVG}<b>${nmEsc(r.tomorrow)}</b></div>
            </div>`,
    });
}

// ---------- 14: Sky remembers ----------
function naiOpenSkyMem() {
    naiSkySet('mem');
    const pick = naiSkyMemPick();
    if (!pick) return;
    naiAsk({
        mode: 'skymem', icon: naiSkyAvatar(), title: 'naisky_mem_bub', auto: true, lastKey: 'skymem',
        facts: async () => {
            const c = naiCtx();
            const h = new Date().getHours();
            return [`${pick[0] === 'wish' ? 'A wish the person put in their wish jar' : 'A goal the person wrote'}: ${pick[1].slice(0, 160)}`,
                `Time of day: ${h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'}`,
                `Meals marked today: ${c.meals.filter(m => m.done).length} of ${c.meals.length}`];
        },
        ckey: (w, f) => `${getLocalDateString()}|${naiSig(f.slice(0, 1))}`,
        render: r => `<p class="nai-answer nai-sky-mem">${nmEsc(r.text)}</p>`,
    });
}

// ---------- 12: a question for Sky (up to 3 a day) ----------
function naiSkyChatKey() { return `weekwise_nai_skychat_${currentUserId || ''}`; }
function naiSkyChat() {
    try { const v = JSON.parse(localStorage.getItem(naiSkyChatKey()) || 'null'); return v && v.date === getLocalDateString() && Array.isArray(v.items) ? v.items : []; } catch { return []; }
}
function naiSkyChatSave(items) { try { localStorage.setItem(naiSkyChatKey(), JSON.stringify({ date: getLocalDateString(), items })); } catch { /* not important */ } }
// in Sky's window (tap Sky in the hall): the question, and from 19:30 the evening summary too
function naiSkyMeRowHtml() {
    const talk = typeof nskDue === 'function' ? nskDue() : null;
    return `<div class="nai-tools nai-sky-row">
        ${talk ? `<button type="button" class="nm-chip nsk-chip" data-sky="talk"><span class="nsk-chip-ic">${NSK_SVG}</span> ${nmEsc(nskTitle(talk))}</button>` : ''}
        <button type="button" class="nm-chip" data-sky="ask"><span aria-hidden="true">💭</span> ${nmEsc(t('naisky_ask_btn'))}</button>
        ${typeof nmCheckinOpen === 'function' && nmCheckinOpen() ? `<button type="button" class="nm-chip" data-sky="eve"><span aria-hidden="true">🌙</span> ${nmEsc(t('naisky_eve_title'))}</button>` : ''}
    </div>`;
}
function naiSkyBindMeRow(ov) {
    ov.querySelectorAll('[data-sky]').forEach(b => b.addEventListener('click', () => { ov.remove(); if (b.dataset.sky === 'ask') naiOpenSkyAsk(); else naiOpenSky(b.dataset.sky === 'talk' ? 'talk' : 'eve'); }));
}
function naiOpenSkyAsk() {
    const ov = nmOpenSheet('', 'nai-sheet nai-sky-sheet', naiStopMic);
    const sheet = ov.querySelector('.nm-sheet');
    let busy = false, text = '';
    const render = () => {
        naiStopMic();
        const items = naiSkyChat();
        const left = Math.max(0, NAI_SKY_MAX - items.length);
        sheet.innerHTML = `<span class="nm-sheet-grip" aria-hidden="true"></span>
            <h4 class="nai-sky-h"><span aria-hidden="true">${naiSkyAvatar()}</span> ${nmEsc(t('naisky_ask_btn'))}</h4>
            <div class="nai-sky-chat">
                <div class="nai-sky-a">${nmEsc(t('naisky_hello'))}</div>
                ${items.map(it => `<div class="nai-sky-q">${nmEsc(it.q)}</div><div class="nai-sky-a">${nmEsc(it.a)}</div>`).join('')}
            </div>
            ${left ? `${naiBoxHtml('nai-sky-input', 'naisky_ph', text, 2)}
                <button type="button" class="nm-btn-primary" data-go ${busy ? 'disabled' : ''}>${nmEsc(t(busy ? 'nm_swap_ai_busy' : 'naisky_send'))}</button>
                <p class="nai-sky-left">${nmEsc(left === 1 ? t('naisky_left_one') : t('naisky_left_many').replace('{n}', nmFmt(left)))}</p>`
            : `<p class="nai-sky-left">${nmEsc(t('naisky_left_none'))}</p>`}
            <button type="button" class="nm-btn-ghost" data-close>${nmEsc(t('close_btn'))}</button>`;
        const ta = sheet.querySelector('#nai-sky-input');
        if (ta) ta.addEventListener('input', () => { text = ta.value; });
        const go = sheet.querySelector('[data-go]');
        if (go) go.addEventListener('click', send);
        const chat = sheet.querySelector('.nai-sky-chat');
        chat.scrollTop = chat.scrollHeight;
    };
    const send = async () => {
        naiStopMic();
        const ta = sheet.querySelector('#nai-sky-input');
        const q = (ta ? ta.value : text).trim().slice(0, 300);
        text = q;
        if (q.length < 2) { showAppToast(t('nai_need_words'), 'error'); if (ta) ta.focus(); return; }
        if (busy || naiSkyChat().length >= NAI_SKY_MAX) return;
        busy = true; render();
        const r = await naiCall('skyask', { text: q, ctx: naiCtx(), ckey: `${getLocalDateString()}|${naiSig([naiNorm(q)])}` });
        busy = false;
        if (r && r.text) { const items = naiSkyChat(); items.push({ q, a: r.text }); naiSkyChatSave(items); text = ''; }
        if (ov.isConnected) render();
    };
    render();
    return ov;
}

// =====================================================================================================================
// 🗝️ The secret room with AI (12-20, her picks 33, 35, 36, 39, 40, 71, 88)
//   33 the diary: "this week" - 3 lines on what came back in the pages of the last 7 days and what helped
//   36 the diary: "the good things letter" - the good things written this month as a small letter (only when there are)
//   35 the wish jar: "the worry jar" - a worry taken apart: what can be done (each one can go to My Day) and what can be
//      let go. Nothing is saved anywhere: no cache, no last answer
//   39 the genie: "3 small steps" for the wish; tapping one makes it the first step (the one that goes to My Day)
//   40 Flora: a box to write to her; she answers what was really written and may invite to a breathing pose. Not saved
//   71 the quotes: "a quote for today" - one quote from the person's own collection (never invented) and why
//   88 the game machine: 5 questions on what the weekly tips already taught; one set a week (the same set again is free)
// =====================================================================================================================
const naiChunks = (s, n = 170, max = 2) => {
    const out = [];
    let v = String(s || '').replace(/\s+/g, ' ').trim();
    while (v && out.length < max) { out.push(v.slice(0, n)); v = v.slice(n); }
    return out;
};
function naiRoomChip(key, icon, label) { return `<button type="button" class="nm-chip" data-nair="${key}"><span aria-hidden="true">${icon}</span> ${nmEsc(t(label))}</button>`; }

// ---------- 33 + 36: the diary ----------
function naiDiaryToolsHtml() { return `<div class="nai-tools nai-room-tools" data-nair-diary>${naiRoomChip('q', '💭', 'nair_q_btn')}${naiRoomChip('week', '📓', 'nair_week_btn')}</div>`; }
function naiDiaryBind(ov, pages) {
    const row = ov.querySelector('[data-nair-diary]');
    if (!row) return;
    row.querySelector('[data-nair="week"]').addEventListener('click', () => naiOpenDiaryWeek(pages));
    row.querySelector('[data-nair="q"]').addEventListener('click', e => naiDiaryAskQ(ov, pages, e.currentTarget));
    const open = naiDiaryQState().open;
    if (open) naiDiaryShowQ(ov, open);
    naiGoodMonthRows().then(rows => {
        if (!rows.length || !row.isConnected || row.querySelector('[data-nair="good"]')) return;
        row.insertAdjacentHTML('beforeend', naiRoomChip('good', '💌', 'nair_good_btn'));
        row.querySelector('[data-nair="good"]').addEventListener('click', () => naiOpenGoodMonth(rows));
    });
}
// 78 (her pick 12-20, instead of the letter to myself that was removed): "A question to write" - one gentle question from the
//   last pages (or an easy one about today). It stands above the page until it is saved (then it goes at the top of the page)
//   or removed with ✕. Today's questions stay on this device so the next tap gives a different one (1 AI each new question)
function naiDiaryQKey() { return `weekwise_nai_diaryq_${currentUserId || ''}`; }
function naiDiaryQState() {
    try {
        const v = JSON.parse(localStorage.getItem(naiDiaryQKey()) || 'null');
        if (v && v.date === getLocalDateString()) return { date: v.date, list: Array.isArray(v.list) ? v.list.slice(-8) : [], open: v.open || '' };
    } catch { /* fresh */ }
    return { date: getLocalDateString(), list: [], open: '' };
}
function naiDiaryQSave(v) { try { localStorage.setItem(naiDiaryQKey(), JSON.stringify(v)); } catch { /* not important */ } }
function naiDiaryShowQ(ov, q) {
    const ta = ov.querySelector('.srp-diary-input');
    if (!ta) return;
    let box = ov.querySelector('.nai-diary-q');
    if (!box) {
        (ta.closest('.srp-diary-box') || ta).insertAdjacentHTML('beforebegin', `<div class="nai-diary-q"><p class="nai-diary-q-text" dir="auto"></p><button type="button" class="nai-diary-q-x" aria-label="${nmEsc(t('nair_q_remove'))}" title="${nmEsc(t('nair_q_remove'))}">✕</button></div>`);
        box = ov.querySelector('.nai-diary-q');
        box.querySelector('.nai-diary-q-x').addEventListener('click', () => {
            box.remove();
            const v = naiDiaryQState(); v.open = ''; naiDiaryQSave(v);
        });
    }
    box.querySelector('.nai-diary-q-text').textContent = q;
}
async function naiDiaryAskQ(ov, pages, btn) {
    if (btn.disabled) return;
    const v = naiDiaryQState();
    const facts = [];
    (pages || []).slice(0, 6).reverse().forEach(p => {
        const d = new Date(p.created_at);
        naiChunks(p.body, 170, 2).forEach((c, i) => facts.push(`${isNaN(d) ? '' : getLocalDateString(d)}${i ? ' (more)' : ''}: ${c}`));
    });
    if (!facts.length) facts.push('(no pages yet)');
    v.list.forEach(q => facts.push(`Already given today: ${q.slice(0, 150)}`));
    facts.push(`Today: ${new Date().toLocaleDateString('en', { weekday: 'long' })}`);
    btn.disabled = true;
    btn.classList.add('is-busy');
    const r = await naiCall('diaryq', { ctx: { facts: facts.slice(-24) }, ckey: `${v.date}|${v.list.length}|${naiSig(facts)}` });
    btn.disabled = false;
    btn.classList.remove('is-busy');
    const q = r && r.text ? String(r.text).trim().slice(0, 200) : '';
    if (!q || !ov.isConnected) return;
    v.list.push(q); v.open = q; naiDiaryQSave(v);
    naiDiaryShowQ(ov, q);
    const ta = ov.querySelector('.srp-diary-input');
    if (ta) ta.focus();
}
// the save in the diary asks this: the open question (if any) goes at the top of the page, and then it is done
function naiDiaryQText(ov) {
    const el = ov && ov.querySelector('.nai-diary-q-text');
    return el ? el.textContent.trim() : '';
}
function naiDiaryQUsed() { const v = naiDiaryQState(); v.open = ''; naiDiaryQSave(v); }
function naiWeekStart() { return nmAddDays(getLocalDateString(), -6); }
function naiOpenDiaryWeek(pages) {
    return naiAsk({
        mode: 'diaryweek', icon: '📓', title: 'nair_week_title', auto: true, noLast: true, empty: 'nair_week_empty',
        facts: async () => {
            const from = naiWeekStart(), out = [];
            (pages || []).slice().reverse().forEach(p => {
                const d = new Date(p.created_at);
                if (isNaN(d) || getLocalDateString(d) < from) return;
                naiChunks(p.body).forEach((c, i) => out.push(`${getLocalDateString(d)}${i ? ' (more)' : ''}: ${c}`));
            });
            return out.slice(-40);
        },
        ckey: (w, f) => `${naiWeekStart()}|${naiSig(f)}`,
        render: r => naiLinesHtml(r.lines.slice(0, 3)),
    });
}
async function naiGoodMonthRows() {
    if (!supabaseClient || !currentUserId) return [];
    const from = getLocalDateString().slice(0, 8) + '01';
    try {
        const { data } = await supabaseClient.from('good_things').select('day, items').eq('user_id', currentUserId).gte('day', from).order('day', { ascending: true }).limit(31);
        return (data || []).map(r => ({ day: r.day, items: (Array.isArray(r.items) ? r.items : []).map(x => String(x || '').trim()).filter(Boolean) })).filter(r => r.items.length);
    } catch { return []; }
}
function naiOpenGoodMonth(rows) {
    return naiAsk({
        mode: 'goodmonth', icon: '💌', title: 'nair_good_title', auto: true, noLast: true,
        facts: async () => rows.map(r => `${r.day}: ${r.items.join('; ')}`.slice(0, 178)).slice(-31),
        ckey: (w, f) => `${getLocalDateString().slice(0, 7)}|${naiSig(f)}`,
        render: r => `<div class="nm-letter-paper nai-letter"><p class="nm-letter-body">${nmEsc(r.text).replace(/\n/g, '<br>')}</p></div>`,
    });
}

// ---------- 35: the worry jar (in the wish jar) ----------
function naiOpenWorry() {
    return naiAsk({
        mode: 'worry', icon: '🫙', title: 'nair_worry_btn', ph: 'nair_worry_ph', rows: 3, needsText: true, noLast: true, go: 'nair_worry_go',
        ckey: () => '',
        render: r => `
            ${r.line ? `<p class="nai-answer">${nmEsc(r.line)}</p>` : ''}
            ${r.can.length ? `<div class="nm-sheet-label">${nmEsc(t('nair_worry_can'))}</div>
                <div class="nai-worry-can">${r.can.map((c, i) => `<div class="nai-worry-row"><span class="nai-dot">${NAI_DOT_SVG}</span><span class="nai-worry-t">${nmEsc(c)}</span><button type="button" class="nai-worry-add" data-can="${i}">${nmEsc(t('pcx_task_today'))}</button></div>`).join('')}</div>` : ''}
            ${r.let.length ? `<div class="nm-sheet-label">${nmEsc(t('nair_worry_let'))}</div>
                <div class="nai-worry-let">${r.let.map(l => `<span class="nai-worry-leaf">${nmEsc(l)}</span>`).join('')}</div>
                <button type="button" class="nm-btn-primary" data-let>${nmEsc(t('nair_worry_release'))}</button>` : ''}`,
        bindResult: (sheet, r) => {
            sheet.querySelectorAll('[data-can]').forEach(b => b.addEventListener('click', async () => {
                b.disabled = true;
                const ok = typeof pcAddTodayTask === 'function' ? await pcAddTodayTask(r.can[Number(b.dataset.can)].slice(0, 200)) : false;
                if (ok) { showAppToast(t('pcx_task_added')); b.innerHTML = NM_CHECK_SVG; } else b.disabled = false;
            }));
            const go = sheet.querySelector('[data-let]');
            if (go) go.addEventListener('click', () => {
                const box = sheet.querySelector('.nai-worry-let');
                box.classList.add('is-gone');
                go.outerHTML = `<p class="nai-answer nai-worry-after">${nmEsc(t('nair_worry_after'))}</p>`;
            });
        },
    });
}

// ---------- 39: the genie - 3 small steps for the wish ----------
async function naiGenieSteps(a) {
    const wish = String(a.wish || '').trim();
    if (!wish) return null;
    const facts = [`The wish: ${wish.slice(0, 170)}`];
    if (String(a.feel || '').trim()) facts.push(`How it would feel: ${String(a.feel).trim().slice(0, 160)}`);
    if (String(a.step1 || '').trim()) facts.push(`The first step they wrote: ${String(a.step1).trim().slice(0, 150)}`);
    const r = await naiCall('genie', { text: wish.slice(0, 300), ctx: { facts }, ckey: `g|${naiSig([naiNorm(wish), naiNorm(a.feel), naiNorm(a.step1)])}` });
    return r && Array.isArray(r.lines) && r.lines.length ? r.lines.slice(0, 3) : null;
}

// ---------- 40: Flora answers what was written ----------
function naiFloraFacts() {
    const out = [];
    if (!ygState) return out;
    ygState.path.forEach(entry => {
        if (entry.id === 'ai') {
            out.push(`The person: ${String(entry.q || '').slice(0, 160)}`);
            if (entry.a) out.push(`Flora: ${String(entry.a).slice(0, 160)}`);
            return;
        }
        const node = YG_TREE[entry.id];
        if (!node) return;
        node.say.forEach(([who, key]) => out.push(`${who === 'g' ? 'Flora' : 'A forest friend'}: ${t(key).replace(/💛/g, '').slice(0, 160)}`));
        if (entry.pick) out.push(`The person tapped: ${String(entry.pick).slice(0, 120)}`);
    });
    return out.slice(-10);
}
async function naiFloraSend(input) {
    if (!ygState) return;
    const q = input.value.trim().slice(0, 300);
    if (q.length < 2) { showAppToast(t('nai_need_words'), 'error'); input.focus(); return; }
    const facts = naiFloraFacts();
    const entry = { id: 'ai', q, a: null, next: '' };
    ygState.path.push(entry);
    input.value = '';
    ygRender(false);
    const r = await naiCall('flora', { text: q, ctx: { facts: facts.length ? facts : ['(the talk just started)'] }, ckey: '' });
    if (!ygState || !ygState.path.includes(entry)) return;
    if (!r || !r.text) { ygState.path.splice(ygState.path.indexOf(entry), 1); input.value = q; ygRender(false); return; }
    entry.a = r.text;
    entry.next = YG_TREE[r.next] ? r.next : '';
    ygRender(false);
}

// ---------- 71: a quote for today, from the person's own quotes ----------
function naiQuoteTodayHtml(list) { return (list || []).length >= 2 ? `<div class="nai-tools nai-room-tools">${naiRoomChip('quote', '📖', 'nair_quote_btn')}</div>` : ''; }
function naiOpenQuoteToday(list) {
    const quotes = (list || []).filter(q => q && q.id && q.quote).slice(0, 60);
    return naiAsk({
        mode: 'quote', icon: '📖', title: 'nair_quote_title', auto: true, noLast: true,
        facts: async () => {
            const out = [`Today: ${new Date().toLocaleDateString('en', { weekday: 'long' })}`];
            try {
                const from = new Date(); from.setHours(0, 0, 0, 0);
                const { data } = await supabaseClient.from('new_me_diary').select('body, created_at').eq('user_id', currentUserId).gte('created_at', from.toISOString()).order('created_at', { ascending: true }).limit(10);
                (data || []).forEach(p => naiChunks(p.body).forEach(c => out.push(`Written in the diary today: ${c}`)));
            } catch { /* no diary */ }
            if (typeof nmToday !== 'undefined' && nmToday && nmToday.checkin_at) out.push(`Evening check-in (1 to 5): mood ${nmToday.mood}, energy ${nmToday.energy}`);
            return out.slice(0, 24);
        },
        ctx: () => ({ options: quotes.map(q => ({ key: String(q.id), name: String(q.quote).slice(0, 220), by: [q.book_title, q.author].filter(Boolean).join(' · ').slice(0, 60) })) }),
        ckey: (w, f) => `${getLocalDateString()}|${quotes.length}|${naiSig(f)}`,
        render: r => {
            const q = quotes.find(x => String(x.id) === r.key);
            if (!q) return `<p class="nai-answer">${nmEsc(t('nai_fail'))}</p>`;
            return `<figure class="nai-quote"><blockquote dir="auto">${nmEsc(q.quote)}</blockquote>${q.book_title || q.author ? `<figcaption dir="auto">${nmEsc([q.book_title, q.author].filter(Boolean).join(' · '))}</figcaption>` : ''}</figure>
                ${r.why ? `<p class="nai-answer">${nmEsc(r.why)}</p>` : ''}`;
        },
    });
}

// ---------- 88: the game machine - questions on what Nourish already taught ----------
function naiTriviaFacts() {
    const out = [];
    const n = typeof nmTipsOpen === 'function' ? nmTipsOpen() : 1;
    NM_TIPS.slice(0, n).forEach(k => { const c = nmStoryContent(k); naiChunks(`${c.title}: ${c.text}`).forEach(x => out.push(x)); });
    return out.slice(0, 44);
}
async function naiOpenTrivia(box) {
    const field = box.querySelector('.sr-game-field');
    if (!field) return;
    const week = typeof nmTipsOpen === 'function' ? nmTipsOpen() : 1;
    // the firefly score and clock are hidden, and the title says what is playing
    const head = box.querySelector('.sr-sub-head b'), oldTitle = head ? head.textContent : '';
    box.classList.add('is-trivia');
    if (head) head.textContent = t('nair_trivia_btn');
    field.innerHTML = `<div class="sr-game-intro nai-trivia"><p class="nai-trivia-wait">${nmEsc(t('nm_swap_ai_busy'))}</p></div>`;
    const facts = naiTriviaFacts();
    const r = facts.length ? await naiCall('trivia', { ctx: { facts }, ckey: `w${week}|${naiSig(facts)}` }) : null;
    if (!field.isConnected) return;
    if (!r || !Array.isArray(r.questions) || !r.questions.length) { box.remove(); roomOpenGame(); return; }
    const qs = r.questions;
    let i = 0, right = 0, picked = -1;
    const draw = () => {
        if (!field.isConnected) return;
        if (i >= qs.length) {
            field.innerHTML = `
                <div class="sr-game-intro nai-trivia">
                    ${roomJarSvg('big is-full')}
                    <h4>${nmEsc(t('nair_trivia_done').replace('{n}', nmFmt(right)).replace('{m}', nmFmt(qs.length)))}</h4>
                    <button type="button" class="sr-game-start" data-again>${nmEsc(t('room_game_again'))}</button>
                    <button type="button" class="sr-game-start is-ghost" data-ff>${nmEsc(t('room_game_title'))}</button>
                </div>`;
            if (right === qs.length && typeof spawnGentleConfettiBurst === 'function') spawnGentleConfettiBurst(field, 30, undefined, undefined, ['#ffd27a', '#ffe46b', '#c8ffb0']);
            field.querySelector('[data-again]').addEventListener('click', () => { i = 0; right = 0; picked = -1; draw(); });
            field.querySelector('[data-ff]').addEventListener('click', () => { box.classList.remove('is-trivia'); if (head) head.textContent = oldTitle; roomStartGame(box); });
            return;
        }
        const q = qs[i];
        field.innerHTML = `
            <div class="sr-game-intro nai-trivia">
                <small class="sr-game-tag">${nmEsc(t('nair_trivia_n').replace('{n}', nmFmt(i + 1)).replace('{m}', nmFmt(qs.length)))}</small>
                <p class="nai-trivia-q">${nmEsc(q.q)}</p>
                <div class="nai-trivia-opts">${q.options.map((o, j) => `<button type="button" class="nai-trivia-opt${picked >= 0 ? (j === q.answer ? ' is-right' : j === picked ? ' is-wrong' : '') : ''}" data-opt="${j}" ${picked >= 0 ? 'disabled' : ''}>${nmEsc(o)}</button>`).join('')}</div>
                ${picked >= 0 ? `<p class="nai-trivia-why"><b>${nmEsc(t(picked === q.answer ? 'nair_trivia_right' : 'nair_trivia_wrong'))}</b> ${nmEsc(q.why || '')}</p>
                    <button type="button" class="sr-game-start" data-next>${nmEsc(t('nm_continue'))}</button>` : ''}
            </div>`;
        field.querySelectorAll('[data-opt]').forEach(b => b.addEventListener('click', () => { picked = Number(b.dataset.opt); if (picked === q.answer) right++; draw(); }));
        const next = field.querySelector('[data-next]');
        if (next) next.addEventListener('click', () => { i++; picked = -1; draw(); });
    };
    draw();
}
