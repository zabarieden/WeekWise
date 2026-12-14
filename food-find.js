// 🔎 "לא מצאנו התאמה מדויקת" (2026-12-14, לפי בקשה מפורשת: "בלי להמציא קלוריות"). מאכל שלא זוהה לא נרשם עם מספר
// מנוחש: מציעים עד 5 מאכלים דומים, ואם אף אחד לא מתאים - טופס קצר להזנה ידנית. כל מאכל שנבחר או הוזן נשמר אצל
// המשתמש, ובפעם הבאה מזוהה לבד. food-calc.js עושה את החישוב; כאן רק המסך, השמירה והחיפוש החיצוני
let FF_DB = false;        // הטבלה user_foods (כל המכשירים של אותו חשבון)
let FF_LOOKUP = false;  // הפונקציה food-lookup: מאגרי מוצרים וברקוד, ואחריהם חיפוש ברשת
const ffEsc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ffNum = v => { if (v == null || String(v).trim() === '') return null; const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : null; };
const ffR1 = n => Math.round(n * 10) / 10;
const FF_STATUSES = ['user_created', 'pending_review', 'needs_verification', 'verified'];

// --- המאכלים של המשתמש: מטמון במכשיר לכל משתמש בנפרד, והטבלה בחשבון ---
let ffRows = [], ffRowsUid = null, ffPulledUid = null;
const ffKey = uid => 'weekwise_user_foods:' + uid;
function ffCleanRow(r) {
    if (!r || typeof r !== 'object') return null;
    const name = String(r.name || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    const kcal = ffNum(r.kcal);
    if (name.length < 2 || kcal == null || kcal > 5000) return null;
    const basis = r.basis === 'unit' ? 'unit' : 'g100';
    const opt = (v, max) => { const n = ffNum(v); return n != null && n <= max ? ffR1(n) : null; };
    return {
        ...(r.id ? { id: r.id } : {}), name, basis, kcal: ffR1(kcal), protein: opt(r.protein, 500), carbs: opt(r.carbs, 1000), fat: opt(r.fat, 500), unit_g: opt(r.unit_g, 5000) || null,
        source: String(r.source || 'manual').slice(0, 20), status: FF_STATUSES.includes(r.status) ? r.status : 'needs_verification', lang: String(r.lang || (typeof currentLang === 'undefined' ? 'he' : currentLang)).slice(0, 5),
        ...(/^https?:\/\//.test(r.source_url || '') ? { source_url: String(r.source_url).slice(0, 500) } : {}),
        ...(r.shared ? { shared: true } : {}), ...(r.up ? { up: 1 } : {}),
    };
}
const ffNameKey = name => fcNormalize(name).toLowerCase().slice(0, 80);
function ffStore() {
    try { if (ffRowsUid) localStorage.setItem(ffKey(ffRowsUid), JSON.stringify(ffRows)); } catch {}
    fcSetUserFoods(ffRows);
}
// טעינה למשתמש הנוכחי: קודם מה שבמכשיר (מיד), ואחר כך מהחשבון
function ffReady() {
    const uid = typeof currentUserId === 'undefined' ? null : currentUserId;
    if (uid !== ffRowsUid) {
        ffRowsUid = uid; ffRows = [];
        if (uid) { try { const a = JSON.parse(localStorage.getItem(ffKey(uid)) || '[]'); if (Array.isArray(a)) ffRows = a.map(ffCleanRow).filter(Boolean); } catch {} }
        fcSetUserFoods(ffRows);
    }
    if (FF_DB && uid && ffPulledUid !== uid) { ffPulledUid = uid; ffPull(uid); }
}
async function ffPull(uid) {
    if (!supabaseClient) { ffPulledUid = null; return; }
    try {
        // שלי + מאכלים שכבר נבדקו
        const [{ data, error }, shared] = await Promise.all([
            supabaseClient.from('user_foods').select('id,name,basis,kcal,protein,carbs,fat,unit_g,source,source_url,status,lang').eq('user_id', uid).order('updated_at', { ascending: false }).limit(1000),
            supabaseClient.rpc('verified_foods', { p_lang: currentLang }),
        ]);
        if (error || !Array.isArray(data) || uid !== currentUserId) { ffPulledUid = null; return; }
        const waiting = ffRows.filter(r => r.up);
        const mine = data.map(ffCleanRow).filter(Boolean);
        const others = (Array.isArray(shared.data) ? shared.data : []).map(r => ffCleanRow({ ...r, id: null, shared: true })).filter(Boolean);
        const seen = new Set(); ffRows = [];
        [...waiting, ...mine, ...others].forEach(r => { const k = ffNameKey(r.name); if (!seen.has(k)) { seen.add(k); ffRows.push(r); } });
        ffStore();
        for (const r of waiting) await ffPush(r);
    } catch { ffPulledUid = null; }
}
async function ffPush(r) {
    if (!FF_DB || !supabaseClient || !currentUserId) return;
    try {
        const { data, error } = await supabaseClient.from('user_foods').upsert({
            user_id: currentUserId, name: r.name, name_key: ffNameKey(r.name), basis: r.basis, kcal: r.kcal, protein: r.protein, carbs: r.carbs, fat: r.fat, unit_g: r.unit_g,
            source: r.source, source_url: r.source_url || null, status: r.status === 'verified' ? 'needs_verification' : r.status, lang: r.lang, updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id,name_key' }).select('id').single();
        if (error || !data) return;
        r.id = data.id; delete r.up; ffStore();
    } catch {}
}
function ffSave(row, oldName) {
    ffReady();
    const r = ffCleanRow(row); if (!r) return null;
    delete r.shared; r.up = 1;
    const keys = [ffNameKey(r.name), oldName ? ffNameKey(oldName) : ''];
    const old = ffRows.find(x => !x.shared && keys.includes(ffNameKey(x.name)));
    if (oldName && old && old.id && ffNameKey(old.name) !== keys[0]) ffDeleteRemote(old.id);
    ffRows = [r, ...ffRows.filter(x => !keys.includes(ffNameKey(x.name)))].slice(0, 1000);
    ffStore(); ffPush(r);
    return r;
}
async function ffDeleteRemote(id) { if (FF_DB && id && supabaseClient) { try { await supabaseClient.from('user_foods').delete().eq('id', id).eq('user_id', currentUserId); } catch {} } }
function ffRemove(name) {
    const k = ffNameKey(name); const old = ffRows.find(r => !r.shared && ffNameKey(r.name) === k);
    if (!old) return;
    ffRows = ffRows.filter(r => r !== old); ffStore(); ffDeleteRemote(old.id);
}
// מאכל מהמאגר (הצעה שנבחרה) > שורה של המשתמש בשם שהוא כתב
function ffRowFromItem(item, name, source) {
    const per = item.kcalPerUnit != null;
    const p = per ? item.proteinPerUnit : resolveProtein100g(item);
    return { name, basis: per ? 'unit' : 'g100', kcal: per ? item.kcalPerUnit : item.kcal100g, protein: p, unit_g: per ? item.unitG : item.unitGrams, source: source || 'pick', status: 'user_created' };
}

// --- המסך ---
function ffLayer(html, label, onClose) {
    document.querySelectorAll('.ff-layer').forEach(x => x.remove());
    const layer = document.createElement('div');
    layer.className = 'ff-layer';
    layer.innerHTML = `<div class="ff-card" role="dialog" aria-modal="true" aria-label="${ffEsc(label)}" tabindex="-1">${html}</div>`;
    layer.addEventListener('click', e => { if (e.target === layer) onClose(); });
    layer.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } });
    (document.querySelector('.phone-wrapper') || document.body).appendChild(layer);
    return layer;
}
const ffTpl = (key, name) => ffEsc(t(key)).replace('{name}', `<bdi>${ffEsc(name)}</bdi>`);
const FF_PENCIL_SVG = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
const FF_SEARCH_SVG = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>';
function ffItemLabel(item) { return item.user ? item.name : (typeof foodPickerName === 'function' && foodPickerName(item)) || item.name; }

// חלון אחד למאכל אחד שלא זוהה. מחזיר { calories, protein } / { skip: true } / null (נסגר)
function foodFindSheet(miss, opts = {}) {
    return new Promise(resolve => {
        let done = false, ext = [], extState = FF_LOOKUP ? 'idle' : 'off', stage = 'products';
        const finish = v => { if (done) return; done = true; layer.remove(); resolve(v); };
        const code = miss.barcode || null, local = (miss.suggestions || []).slice(0, 5);
        const name = miss.name;
        const layer = ffLayer('', t('ff_title').replace('{name}', name), () => finish(null));
        const card = layer.querySelector('.ff-card');
        const itemOf = row => { const it = { name: row.name, user: true }; if (row.basis === 'unit') { it.kcalPerUnit = row.kcal; it.proteinPerUnit = row.protein; it.unitG = row.unit_g || 0; } else { it.kcal100g = row.kcal; it.protein100g = row.protein; it.unitGrams = row.unit_g || 100; } return it; };
        const option = (item, label, i, kind) => {
            const m = foodMacrosFor(item, miss.text);
            const g = m.grams ? `${Math.round(m.grams)} ${t('food_picker_unit_grams')} · ` : '';
            return `<button type="button" class="ff-opt" data-k="${kind}" data-i="${i}"><span class="ff-opt-name">${ffEsc(label)}${kind === 'ext' ? `<small>${ffEsc(t('ff_ext_tag'))}</small>` : ''}</span><span class="ff-opt-kcal">${ffEsc(`${g}${Math.round(m.calories)} ${t('calories_unit')}`)}</span></button>`;
        };
        const render = () => {
            const any = local.length + ext.length > 0;
            card.innerHTML = `
                <button type="button" class="ff-x" aria-label="${ffEsc(t('close_btn'))}">✕</button>
                <h3 class="ff-title">${code && extState === 'busy' ? ffEsc(t('ff_searching')) : code && any ? ffEsc(t('ff_ask')) : ffTpl('ff_title', name)}${opts.n > 1 ? `<small>${opts.i + 1} / ${opts.n}</small>` : ''}</h3>
                ${any ? `${code ? '' : `<p class="ff-ask">${ffEsc(t('ff_ask'))}</p>`}
                <div class="ff-list">${local.map((it, i) => option(it, ffItemLabel(it), i, 'local')).join('')}${ext.map((r, i) => option(itemOf(r), r.name, i, 'ext')).join('')}</div>` : ''}
                ${extState === 'busy' && !code ? `<p class="ff-busy" role="status"><span class="chasing-dots-loader"><span></span><span></span><span></span></span>${ffEsc(t('ff_searching'))}</p>` : ''}
                ${extState === 'none' && !code ? `<p class="ff-busy" role="status">${ffEsc(t('ff_ext_none'))}</p>` : ''}
                ${extState === 'idle' || extState === 'none' || extState === 'some' ? (stage ? `<button type="button" class="btn-secondary ff-more">${FF_SEARCH_SVG}<span>${ffEsc(t(stage === 'web' ? 'ff_web' : 'ff_more'))}</span></button>` : '') : ''}
                <button type="button" class="${any ? 'btn-secondary' : 'btn-primary'} ff-manual">${ffEsc(t(any ? 'ff_none' : 'ff_manual'))}</button>
                ${opts.canSkip ? `<button type="button" class="ff-skip">${ffTpl('ff_skip', name)}</button>` : ''}`;
            card.querySelector('.ff-x').onclick = () => finish(null);
            card.querySelector('.ff-manual').onclick = async () => {
                const r = await foodManualForm({ name: code ? '' : name, text: miss.text }, layer);
                if (r) finish(r); else render();
            };
            const skip = card.querySelector('.ff-skip'); if (skip) skip.onclick = () => finish({ skip: true });
            const more = card.querySelector('.ff-more'); if (more) more.onclick = () => search(stage);
            card.querySelectorAll('.ff-opt').forEach(b => b.onclick = () => {
                const i = Number(b.dataset.i);
                const item = b.dataset.k === 'ext' ? itemOf(ext[i]) : local[i];
                // גם מה שנבחר נשמר בשם שנכתב - בפעם הבאה זה מזוהה לבד
                ffSave(b.dataset.k === 'ext' ? { ...ext[i], name: code ? ext[i].name : name, status: 'needs_verification' } : ffRowFromItem(item, name));
                const m = foodMacrosFor(item, miss.text);
                finish({ calories: m.calories, protein: m.protein, name: item.name });
            });
        };
        // מאגרי מוצרים (בלי AI) ואז חיפוש ברשת, רק בלחיצה. בזמן ההקלדה לא יוצאת שום בקשה
        const search = async st => {
            extState = 'busy'; render();
            const rows = await ffLookup(name, st);
            if (done) return;
            const have = new Set([...local.map(ffItemLabel), ...ext.map(r => r.name)].map(n => n.toLowerCase()));
            const fresh = rows.filter(r => !have.has(r.name.toLowerCase())).slice(0, 5);
            ext = ext.concat(fresh); extState = fresh.length ? 'some' : 'none';
            stage = st === 'products' && !code ? 'web' : null;
            if (card.querySelector('.ff-form')) return;
            render();
        };
        render();
        setTimeout(() => { if (!done) card.focus(); }, 60);
        if (FF_LOOKUP && (code || local.length < 3)) search('products');
    });
}
// מחזיר רק שורות מלאות והגיוניות; תקלה, תשובה חלקית או ריקה = בלי תוצאות
async function ffLookup(query, stage) {
    if (!FF_LOOKUP || !supabaseClient) return [];
    try {
        const { data: s } = await supabaseClient.auth.getSession(); const token = s && s.session ? s.session.access_token : null;
        if (!token) return [];
        const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), stage === 'web' ? 45000 : 12000);
        const res = await fetch(`${SUPABASE_URL}/functions/v1/food-lookup`, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ query, stage, language: currentLang, country: getUserCountry() }) });
        clearTimeout(tm);
        const out = await res.json().catch(() => ({}));
        // נגמרו הפעולות: אפשר להמשיך בהצעות ובהוספה הידנית, בלי לפתוח עוד חלון מעל
        if (out && out.error === 'limit_reached') showAppToast(out.scope === 'free_lifetime' ? t('ai_free_lifetime_limit_toast').replace('{limit}', '5').replace('{feature}', t('feature_name_food_text')) : t('ff_web_limit'), 'error');
        return res.ok && Array.isArray(out.results) ? out.results.map(ffCleanRow).filter(Boolean) : [];
    } catch { return []; }
}

// טופס הזנה ידנית. layer = בתוך החלון הפתוח (עם "כמה נאכל?"), בלי layer = עריכה של מאכל שמור
function foodManualForm(d, layer) {
    return new Promise(resolve => {
        const own = !layer; const row = d.row || null; let closed = false;
        const close = v => { if (closed) return; closed = true; if (own) layer.remove(); resolve(v); };
        if (own) layer = ffLayer('', t('ff_man_title'), () => close(null));
        const card = layer.querySelector('.ff-card');
        // הכמות שכבר כתובה בטקסט: "150 גרם מרק" / "2 חטיפים"
        const q = own ? null : fcQuantities(fcTokens(fcNormalize(d.text || ''))).find(x => x.t === 'q');
        const qG = q && q.u === 'g' ? q.n : null, qN = q && q.u !== 'g' && q.n != null ? q.n : null;
        let basis = row ? (row.basis === 'unit' ? 'unit' : 'g100') : (q && !qG && (!q.u || q.u === 'piece') ? 'unit' : 'g100');
        let touched = false;
        const num = (cls, label, v, req) => `<label class="ff-num"><span>${ffEsc(label)}</span><input type="number" inputmode="decimal" min="0" step="any" class="rdn-input ${cls}" value="${v == null ? '' : ffEsc(v)}"${req ? ' required' : ` placeholder="${ffEsc(t('ff_optional'))}"`}></label>`;
        card.innerHTML = `<form class="ff-form" novalidate>
            <button type="button" class="ff-x" aria-label="${ffEsc(t('close_btn'))}">✕</button>
            <h3 class="ff-title">${ffEsc(t('ff_man_title'))}</h3>
            <label class="ff-num"><span>${ffEsc(t('ff_man_name'))}</span><input type="text" class="rdn-input ff-name" maxlength="80" value="${ffEsc(row ? row.name : d.name)}"></label>
            <div class="ff-basis" role="group" aria-label="${ffEsc(t('ff_basis'))}"><span>${ffEsc(t('ff_basis'))}</span>
                <button type="button" class="rdn-chip" data-b="g100">100 ${ffEsc(t('food_picker_unit_grams'))}</button>
                <button type="button" class="rdn-chip" data-b="unit">${ffEsc(t('ff_one_unit'))}</button>
                <button type="button" class="rdn-chip" data-b="other">${ffEsc(t('nm_other'))}</button>
            </div>
            <div class="ff-grid">
                ${num('ff-per-g', t('ff_per_g'), '', true)}
                ${num('ff-unit-g', t('ff_unit_g'), row && row.basis === 'unit' ? row.unit_g : null)}
                ${num('ff-kcal', t('calories_input_placeholder'), row ? row.kcal : null, true)}
                ${num('ff-protein', t('protein_input_placeholder'), row ? row.protein : null)}
                ${num('ff-carbs', t('ff_carbs'), row ? row.carbs : null)}
                ${num('ff-fat', t('ff_fat'), row ? row.fat : null)}
            </div>
            ${own ? '' : `<label class="ff-eaten"><span>${ffEsc(t('ff_eaten'))}</span><input type="number" inputmode="decimal" min="0" step="any" class="rdn-input ff-amount"><b class="ff-amount-u"></b><output class="ff-sum"></output></label>`}
            <div class="rdn-actions"><button type="submit" class="btn-primary ff-ok">${ffEsc(t(own ? 'save_generic' : 'ff_add'))}</button><button type="button" class="btn-secondary ff-back">${ffEsc(t(own ? 'close_btn' : 'recipe_back_btn'))}</button></div>
        </form>`;
        const $ = s => card.querySelector(s);
        const val = () => {
            const kcal = ffNum($('.ff-kcal').value), perG = basis === 'other' ? ffNum($('.ff-per-g').value) : 100, unitG = ffNum($('.ff-unit-g').value) || null;
            const k = basis === 'unit' ? 1 : perG > 0 ? 100 / perG : null;
            const s = v => { const n = ffNum(v); return n == null || k == null ? null : ffR1(n * k); };
            return { ok: kcal != null && k != null, kcal: kcal == null || k == null ? null : kcal * k, protein: s($('.ff-protein').value), carbs: s($('.ff-carbs').value), fat: s($('.ff-fat').value), unitG };
        };
        const amountOf = () => { const a = $('.ff-amount'); return a ? ffNum(a.value) : null; };
        const result = () => { const v = val(), a = amountOf(); if (!v.ok || a == null) return null; const f = basis === 'unit' ? a : a / 100; return { calories: v.kcal * f, protein: v.protein == null ? null : v.protein * f }; };
        const sync = () => {
            card.querySelectorAll('[data-b]').forEach(b => { const on = b.dataset.b === basis; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
            $('.ff-per-g').closest('label').hidden = basis !== 'other';
            $('.ff-unit-g').closest('label').hidden = basis !== 'unit';
            const a = $('.ff-amount'); if (!a) return;
            if (!touched) {
                const ug = ffNum($('.ff-unit-g').value);
                a.value = basis === 'unit' ? (qG && ug ? ffR1(qG / ug) : qN || 1) : (qG || (basis === 'other' && ffNum($('.ff-per-g').value)) || 100);
            }
            $('.ff-amount-u').textContent = t(basis === 'unit' ? 'food_picker_unit_count' : 'food_picker_unit_grams');
            const r = result(); $('.ff-sum').textContent = r ? `= ${Math.round(r.calories)} ${t('calories_unit')}` : '';
        };
        card.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { basis = b.dataset.b; sync(); if (basis === 'other') $('.ff-per-g').focus(); });
        card.querySelectorAll('input').forEach(i => i.addEventListener('input', () => { if (i.classList.contains('ff-amount')) touched = true; sync(); }));
        $('.ff-x').onclick = $('.ff-back').onclick = () => close(null);
        $('.ff-form').onsubmit = e => {
            e.preventDefault();
            const name = $('.ff-name').value.replace(/\s+/g, ' ').trim(); const v = val();
            const bad = (key, el) => { showAppToast(t(key), 'error'); el.focus(); };
            if (name.length < 2 || !/\p{L}/u.test(name)) return bad('ff_need_name', $('.ff-name'));
            if (!v.ok) return bad('ff_need_kcal', basis === 'other' && !(ffNum($('.ff-per-g').value) > 0) ? $('.ff-per-g') : $('.ff-kcal'));
            // ב-100 גרם של כל מאכל אין יותר מ-900 קלוריות (שומן נקי)
            const per100 = basis === 'unit' ? (v.unitG ? v.kcal / v.unitG * 100 : null) : v.kcal;
            if ((per100 != null && per100 > 905) || v.kcal > 5000) return bad('ff_high_kcal', $('.ff-kcal'));
            const r = own ? {} : result(); if (!r) return bad('ff_need_amount', $('.ff-amount'));
            const saved = ffSave({ name, basis: basis === 'unit' ? 'unit' : 'g100', kcal: v.kcal, protein: v.protein, carbs: v.carbs, fat: v.fat, unit_g: basis === 'unit' ? v.unitG : null, source: 'manual', status: 'needs_verification' }, row ? row.name : null);
            if (!saved) return bad('ff_need_kcal', $('.ff-kcal'));
            // נכתב "מרק הבית" והשם תוקן ל"מרק כתום" - גם השם שנכתב בהתחלה מזוהה בפעם הבאה
            close(own ? saved : { ...r, name });
        };
        sync();
        setTimeout(() => { if (!closed) $(row ? '.ff-name' : '.ff-kcal').focus(); }, 60);
    });
}

// --- מה שהאפליקציה קוראת לו ---
// טקסט > { calories, protein }. שואל רק על מה שלא זוהה; null = נסגר בלי בחירה (לא רושמים כלום)
const ffBarcode = text => { const s = String(text || '').trim(), d = s.replace(/\D/g, ''); return FF_LOOKUP && /^[\d\s-]+$/.test(s) && (d.length === 8 || (d.length >= 12 && d.length <= 14)) ? d : null; };
async function foodResolve(text) {
    ffReady();
    const code = ffBarcode(text);
    if (code) { const r = await foodFindSheet({ name: code, text: '', suggestions: [], barcode: code }, {}); return r && !r.skip ? { calories: r.calories, protein: r.protein, name: r.name, asked: true } : null; }
    const st = foodLookupStatus(text);
    if (st.status === 'ok') return { calories: st.calories, protein: st.protein, asked: false };
    if (!st.missing.length) return { calories: 0, protein: null, asked: false };
    let calories = st.calories, protein = st.items.length ? st.protein : null, added = 0; // null = החלבון לא ידוע (לא 0)
    for (let i = 0; i < st.missing.length; i++) {
        const r = await foodFindSheet(st.missing[i], { i, n: st.missing.length, canSkip: st.items.length > 0 || st.missing.length > 1 });
        if (!r) return null;
        if (r.skip) continue;
        added++; calories += r.calories; if (r.protein != null) protein = (protein || 0) + r.protein;
    }
    if (!added && !st.items.length) return null;
    return { calories, protein: protein == null ? null : ffR1(protein), asked: true };
}
// "הוספה מהירה" בלי AI (או כשה-AI לא זיהה / נגמרו הפעולות): notice = הודעה שמוצגת רק כשלא נפתח חלון
async function finishFoodLocal(text, notice) {
    ffReady();
    const ok = !ffBarcode(text) && foodLookupStatus(text).status === 'ok';
    if (ok && notice) showAppToast(notice, 'error');
    const r = ok ? estimateFreeTextMacros(text) : await foodResolve(text);
    if (!r) { if (typeof aiChatFoodCancelled === 'function') aiChatFoodCancelled(); return; }
    await finishFoodQuickAdd(r.name || text, r.calories, r.protein, null, !!(ok && notice));
}
// מאכלים שלא נספרו, ליד השדה ובלי לפתוח חלון לבד (שורת ארוחה, מתכון): נגיעה פותחת את החלון, והתוצאה מתווספת
function ffMissingChips(host, missing, onAdd) {
    if (!host) return;
    let box = host.querySelector(':scope > .ff-missing');
    if (!missing.length) { if (box) box.remove(); return; }
    if (!box) { box = document.createElement('div'); box.className = 'ff-missing'; host.appendChild(box); }
    box.innerHTML = missing.slice(0, 12).map((m, i) => `<button type="button" class="ff-miss" data-i="${i}">${ffTpl('ff_row', m.name)}</button>`).join('');
    box.querySelectorAll('.ff-miss').forEach(b => b.onclick = async () => {
        const r = await foodFindSheet(missing[Number(b.dataset.i)], {});
        if (!r) return;
        b.remove(); if (!box.querySelector('.ff-miss')) box.remove();
        onAdd(r);
    });
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') ffReady(); });
