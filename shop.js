// 🛒 רשימת קניות חכמה (2026-10-20, לפי בקשה מפורשת: "רשימת קניות לעשות חכם יותר כמו 2 כפתורים עם אחד מחיקה חד פעמית
// ואחת להשתמש אחר כך... אולי גם המשלוח בדרך הכל הגיע? ואם לא אז מה לא הגיע לרשום ואז זה חוזר לרשימה", ובחירתה:
// "✕ פעם אחת · ↺ לפעם הבאה", משלוח בדרך, מחלקות בסופר, כמות ושיתוף, הצעות חכמות).
// מצב כל פריט ב-my_center_tasks (task_type='general', is_deleted=false):
//   ברשימה     - is_completed=false, shop_state ריק
//   בדרך       - shop_state='transit' (+ transit_due = היום שבו המשלוח מגיע)
//   קונים שוב  - is_completed=true (shop_state='again'; גם פריט ישן שסומן ✓ לפני התכונה, או ✓ בעמוד מחברת מקושר)
// ✕ = נקנה ויוצא (לארכיון, כמו מחיקה עד היום); ↺ = נקנה ומחכה בשורת "קונים שוב" - נגיעה מחזירה אותו לרשימה

let shopItemsCache = [];
let shopAgainManage = false;
let shopAgainOpen = false;
let shopDueKey = '';
const SHOP_ICONS = {
    again: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4.5v4.2h4.2"/></svg>',
    once: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6.5h11v9h-11z"/><path d="M13.5 9.5h4l3 3.2v2.8h-7"/><circle cx="6.5" cy="17.2" r="1.7"/><circle cx="17" cy="17.2" r="1.7"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1"/></svg>',
    // ⭐ כוכב "לא לשכוח" - מצויר (ריק / מלא)
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.6l2.75 6.07 6.63.68-4.96 4.45 1.4 6.52L12 16.98 6.18 20.32l1.4-6.52L2.62 9.35l6.63-.68z"/></svg>',
    starOn: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.6l2.75 6.07 6.63.68-4.96 4.45 1.4 6.52L12 16.98 6.18 20.32l1.4-6.52L2.62 9.35l6.63-.68z"/></svg>',
};

function shopNorm(s) { return String(s || '').trim().replace(/\s+/g, ' ').toLowerCase(); }
function shopEsc(s) { return escapeHtmlForReport(String(s ?? '')); }
function shopIsAgain(it) { return !!it.is_completed; }
function shopIsTransit(it) { return !it.is_completed && it.shop_state === 'transit'; }
function shopIsActive(it) { return !it.is_completed && it.shop_state !== 'transit'; }
// ✓ בעגלה - קו על הפריט, והוא נשאר ברשימה (לפי בקשה מפורשת, 2026-11-18: "לעשות קו כאילו את זה קניתי כבר אבל כן
// רוצים להשאיר ברשימה"). "לנקות את מה שנקנה" מעביר את כולם ל"קונים שוב"
function shopIsCart(it) { return !it.is_completed && it.shop_state === 'cart'; }
function shopQtyOf(it) { return Math.max(1, Math.min(99, Number(it.quantity) || 1)); }

// ---------- המחלקות (shop-depts.js) ----------
// עברית ואנגלית בפנים; שאר השפות - shop-depts/<lang>.js, נטען רק כשהאפליקציה בשפה הזו (ואז הרשימה מתסדרת מחדש)
const shopDeptLoading = {};
function shopEnsureDeptLang(lang) {
    if (!lang || typeof SHOP_DEPT_WORDS === 'undefined' || SHOP_DEPT_WORDS[lang]) return Promise.resolve(true);
    if (!shopDeptLoading[lang]) {
        shopDeptLoading[lang] = new Promise(resolve => {
            const s = document.createElement('script');
            s.src = `shop-depts/${lang}.js?v=1`;
            s.onload = () => { delete shopDeptMatchers[lang]; resolve(!!SHOP_DEPT_WORDS[lang]); };
            s.onerror = () => resolve(false);
            document.head.appendChild(s);
        });
    }
    return shopDeptLoading[lang];
}
// אותיות שנכתבות בכמה דרכים: צורה אחידה (NFC), גרש אחד, İ טורקית, ş/ţ רומניות עם פסיק מתחת
function shopNormFor(s, lang) {
    let x = String(s || '').normalize('NFC').replace(/[’ʼ]/g, "'");
    x = (lang === 'tr' ? x.toLocaleLowerCase('tr') : x.toLowerCase()).replace(/̇/g, '');
    if (lang === 'ro') x = x.replace(/ş/g, 'ș').replace(/ţ/g, 'ț');
    return x.trim().replace(/\s+/g, ' ');
}
const shopDeptMatchers = {};
function shopDeptMatchersFor(lang) {
    if (shopDeptMatchers[lang]) return shopDeptMatchers[lang];
    const words = (typeof SHOP_DEPT_WORDS !== 'undefined' && SHOP_DEPT_WORDS[lang]) || null;
    const list = [];
    if (words) {
        const noSpaces = ['ja', 'zh', 'ko', 'th'].includes(lang);
        const pre = lang === 'he' ? '(?:[והבלמשכ]{0,2})' : (lang === 'ar' || lang === 'ur') ? '(?:و?(?:ال|ل|ب)?)' : '';
        SHOP_DEPTS.forEach((dept, rank) => {
            String(words[dept] || '').split('|').map(w => shopNormFor(w, lang)).filter(Boolean).forEach(w => {
                const esc = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const re = noSpaces ? new RegExp(esc, 'u') : new RegExp(`(?:^|[^\\p{L}\\p{N}])${pre}${esc}`, 'u');
                list.push({ re, dept, len: w.length, rank });
            });
        });
    }
    shopDeptMatchers[lang] = list;
    return list;
}
// 🏠 כלי לבית (SHOP_HOME_WORDS): "קופסה קטנה לבייגלה" היא קופסה, לא בייגלה. 2 = בטוח לבית; 1 = כלי בלי תוכן (מנצח רק כשאין מאכל)
const shopHomeRes = {};
function shopHomeResFor(lang) {
    if (shopHomeRes[lang] !== undefined) return shopHomeRes[lang];
    const w = typeof SHOP_HOME_WORDS !== 'undefined' ? SHOP_HOME_WORDS[lang] : null;
    if (!w) return (shopHomeRes[lang] = null);
    const cjk = ['ja', 'zh', 'ko', 'th'].includes(lang), alt = x => x.replace(/\*/g, '\\p{L}*');
    const L = cjk ? '' : '(?<![\\p{L}\\p{M}\\p{N}])' + (lang === 'he' ? '[וה]?' : lang === 'ar' ? '(?:و?(?:ال)?)' : ''), R = cjk ? '' : '(?![\\p{L}\\p{M}\\p{N}])';
    const gap = w.g ? `(?:\\s+(?:${w.g})${R})*` : `(?:\\s+${w.o ? `(?!(?:${w.o})${R})` : ''}[^\\s,+]+){0,2}`;
    const one = x => { try { return new RegExp(x, 'u'); } catch (e) { return null; } };
    const box = w.b ? `${L}(?:${alt(w.b)})${R}` : '';
    return (shopHomeRes[lang] = {
        sure: one(`${L}(?:${alt(w.a)})${R}`),
        // בשפות שבהן "בשביל" בא לפני הכלי (הינדי, טורקית, הונגרית...) בודקים גם את הסדר ההפוך
        boxFor: box ? one(`${box}${gap}\\s+(?:${w.f})`) : null,
        forBox: box && w.rev ? one(`(?:${w.f})${R}(?:\\s+[^\\s,+]+){0,3}\\s+(?:${alt(w.b)})\\s*(?:$|[,.+])`) : null,
        box: box ? one(box) : null,
    });
}
function shopHomeScore(text, langs) {
    let best = 0;
    langs.forEach(lang => {
        const r = shopHomeResFor(lang);
        if (!r) return;
        const s = shopNormFor(text, lang);
        if ((r.sure && r.sure.test(s)) || (r.boxFor && r.boxFor.test(s)) || (r.forBox && r.forBox.test(s))) best = 2;
        else if (!best && r.box && r.box.test(s)) best = 1;
    });
    return best;
}
// ההתאמה הארוכה ביותר מנצחת; שוויון - המחלקה שקודמת בסדר ההליכה בסופר
function shopAutoDept(text) {
    if (!shopNorm(text)) return 'other';
    let best = null;
    const langs = [...new Set([typeof currentLang !== 'undefined' ? currentLang : 'he', 'he', 'en'])];
    // אנגלית נבדקת כאן רק באנגלית ובשפות שלא נכתבות באותיות לטיניות ("pan" בספרדית הוא לחם)
    const home = shopHomeScore(text, langs.filter(l => l !== 'en' || ['en', 'he', 'ar', 'ru', 'ja', 'zh', 'hi', 'ko', 'th', 'ur', 'bn', 'uk', 'el'].includes(langs[0])));
    langs.forEach(lang => {
        const s = shopNormFor(text, lang);
        shopDeptMatchersFor(lang).forEach(m => {
            if ((!best || m.len > best.len || (m.len === best.len && m.rank < best.rank)) && m.re.test(s)) best = m;
        });
    });
    if (home === 2 && !(best && ['care', 'baby', 'pets'].includes(best.dept))) return 'cleaning';
    return best ? best.dept : home ? 'cleaning' : 'other';
}
function shopDeptOf(it) { return (it.shop_dept && String(it.shop_dept).trim()) || shopAutoDept(it.content); }
function shopDeptName(key) { return SHOP_DEPTS.includes(key) ? t(`shop_dept_${key}`) : key === 'other' ? t('shop_dept_other_name') : key; }
// סדר המחלקות: לפי סדר הסופר, מחלקה שכתבו בעצמם - אחריהן, ו"אחר" בסוף
function shopDeptRank(key) { const i = SHOP_DEPTS.indexOf(key); return i >= 0 ? i : key === 'other' ? 999 : 500; }
function shopGroups(items) {
    const groups = new Map();
    items.forEach(it => { const d = shopDeptOf(it); if (!groups.has(d)) groups.set(d, []); groups.get(d).push(it); });
    return [...groups.keys()].sort((a, b) => shopDeptRank(a) - shopDeptRank(b) || String(a).localeCompare(String(b))).map(d => ({ dept: d, items: groups.get(d) }));
}

// ---------- הציור ----------
// נקרא מ-loadCenterItems('general') עם כל הפריטים שלא נמחקו
function renderShoppingList(data) {
    shopItemsCache = data || [];
    shopStarPrune();
    shopStarRenderHome();
    const ul = document.getElementById('general-list');
    if (!ul) return;
    // מילות המחלקות של שפת האפליקציה עוד לא נטענו - מציירים עכשיו, ושוב כשהן מגיעות
    const lang = typeof currentLang !== 'undefined' ? currentLang : 'he';
    if (typeof SHOP_DEPT_WORDS !== 'undefined' && !SHOP_DEPT_WORDS[lang]) shopEnsureDeptLang(lang).then(ok => { if (ok) renderShoppingList(shopItemsCache); });
    const active = shopItemsCache.filter(shopIsActive);
    const groups = shopGroups(active);
    // כותרות מחלקה רק כשיש בהן משהו להגיד (לא כשהכול "אחר")
    const heads = groups.length > 1 || (groups.length === 1 && groups[0].dept !== 'other');
    ul.innerHTML = '';
    ul.classList.add('shop-list');
    groups.forEach(g => {
        if (heads) {
            const h = document.createElement('li');
            h.className = 'shop-dept-head';
            h.textContent = shopDeptName(g.dept);
            ul.appendChild(h);
        }
        g.items.forEach(it => ul.appendChild(shopRow(it)));
    });
    // מה שכבר בעגלה: כפתור אחד שמעביר את כולם ל"קונים שוב" (כמו ↺ לכל אחד)
    const inCart = active.filter(shopIsCart);
    if (inCart.length) {
        const li = document.createElement('li');
        li.className = 'shop-cart-clear';
        li.innerHTML = `<button type="button" onclick="shopClearCart()">${shopEsc(t('shop_cart_clear').replace('{n}', inCart.length.toLocaleString(currentLang)))}</button>`;
        ul.appendChild(li);
    }
    renderShopHoliday();
    renderShopTransit();
    renderShopAgain();
    renderShopBasics();
    document.getElementById('shop-btn-share')?.classList.toggle('hidden', !active.length);
    // המשאית תמיד שם (2026-10-20: "ונעלם המשלוח") - כשהרשימה ריקה ויש משהו בדרך, היא פותחת את "הגיע?"
    document.getElementById('shop-btn-order')?.classList.remove('hidden');
    // משלוח שהיום שלו הגיע - "המשלוח הגיע?" ב"היום שלי" (מרעננים את היום שלי רק כשזה משתנה)
    const due = shopDeliveryDue();
    const key = due ? `${due.length}:${due.map(x => x.id).join(',')}` : '';
    if (key !== shopDueKey) {
        shopDueKey = key;
        if (typeof todayTasksLoadedFor !== 'undefined' && todayTasksLoadedFor && typeof loadTodayTasks === 'function') loadTodayTasks();
    }
}
function shopRow(it) {
    const li = document.createElement('li');
    const cart = shopIsCart(it);
    li.className = 'shop-row' + (cart ? ' is-cart' : '');
    li.setAttribute('data-item-id', it.id);
    li.setAttribute('data-written-at', it.content_updated_at || it.created_at || '');
    // רק צבע טקסט אחד (לפי בקשה מפורשת, 2026-10-20: "שלא יהיה את כל הצבעים והזוהר והכל רק צבעים אחד השורה הראשונה")
    if (it.text_color) li.setAttribute('data-text-color', it.text_color);
    const style = [];
    if (it.text_color) style.push(`color: ${it.text_color}`);
    const q = shopQtyOf(it);
    const cartCheck = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const starred = shopIsStarred(it.id);
    const starKey = starred ? 'shop_star_remove' : 'shop_star_add';
    li.innerHTML = `
        <button type="button" class="shop-cart-btn${cart ? ' on' : ''}" onclick="shopToggleCart('${it.id}')" aria-pressed="${cart}" aria-label="${shopEsc(t(cart ? 'shop_cart_undo' : 'shop_cart_mark'))}: ${shopEsc(it.content)}">${cart ? cartCheck : ''}</button>
        <span class="center-list-item-text shop-text"${style.length ? ` style="${style.join('; ')};"` : ''} onclick="openCenterItemEditor(this, 'general')" role="button" tabindex="0">${shopEsc(it.content)}</span>
        <span class="shop-qty${q > 1 ? ' is-many' : ''}">
            ${q > 1 ? `<button type="button" class="shop-qty-btn" onclick="shopQty('${it.id}', -1)" aria-label="${shopEsc(t('shop_qty_less'))}">−</button><b class="shop-qty-n"><bdi dir="ltr">×${q.toLocaleString(currentLang)}</bdi></b>` : ''}
            <button type="button" class="shop-qty-btn" onclick="shopQty('${it.id}', 1)" aria-label="${shopEsc(t('shop_qty_more'))}" title="${shopEsc(t('shop_qty_more'))}">+</button>
        </span>
        <button type="button" class="shop-btn shop-btn-again" onclick="shopMarkAgain('${it.id}')" aria-label="${shopEsc(t('shop_btn_again'))}" title="${shopEsc(t('shop_btn_again'))}">${SHOP_ICONS.again}</button>
        <button type="button" class="shop-btn shop-btn-once" onclick="shopMarkOnce('${it.id}')" aria-label="${shopEsc(t('shop_btn_once'))}" title="${shopEsc(t('shop_btn_once'))}">${SHOP_ICONS.once}</button>
        <button type="button" class="shop-btn shop-btn-star${starred ? ' on' : ''}" onclick="shopToggleStar('${it.id}')" aria-pressed="${starred}" aria-label="${shopEsc(t(starKey))}: ${shopEsc(it.content)}" title="${shopEsc(t(starKey))}">${starred ? SHOP_ICONS.starOn : SHOP_ICONS.star}</button>`;
    li.querySelector('.shop-text').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCenterItemEditor(e.currentTarget, 'general'); } });
    return li;
}
function shopDueLabel(due) {
    if (!due) return '';
    const today = getLocalDateString();
    const d = new Date(`${today}T12:00:00`);
    d.setDate(d.getDate() + 1);
    const tomorrow = getLocalDateString(d);
    if (due === today) return t('shop_due_today');
    if (due === tomorrow) return t('shop_due_tomorrow');
    if (due < today) return t('shop_due_past');
    const nice = new Date(`${due}T12:00:00`).toLocaleDateString(currentLang, { weekday: 'short', day: 'numeric', month: 'numeric' });
    return t('shop_due_date').replace('{date}', nice);
}
function renderShopTransit() {
    const box = document.getElementById('shop-transit');
    if (!box) return;
    const transit = shopItemsCache.filter(shopIsTransit);
    box.classList.toggle('hidden', !transit.length);
    if (!transit.length) { box.innerHTML = ''; return; }
    const due = transit.map(x => x.transit_due).filter(Boolean).sort()[0] || '';
    const isDue = !due || due <= getLocalDateString();
    const win = (transit.find(x => x.transit_window) || {}).transit_window || '';
    // מסודר (2026-10-20): משאית, "בדרך", מתי ובאיזה שעות - ומתחת הפריטים כתגיות קטנות
    box.innerHTML = `
        <div class="shop-transit-head">
            <span class="shop-transit-icon" aria-hidden="true">${SHOP_ICONS.truck}</span>
            <span class="shop-transit-when"><b>${shopEsc(t('shop_transit_title'))}</b>${due ? `<span class="shop-transit-due${isDue ? ' is-due' : ''}">${shopEsc(shopDueLabel(due))}${win ? ` · <bdi dir="ltr">${shopEsc(win)}</bdi>` : ''}</span>` : ''}</span>
            <button type="button" class="shop-transit-btn" onclick="openShopArrival()">${shopEsc(t('shop_arrived_btn'))}</button>
        </div>
        <div class="shop-transit-tags">${transit.map(x => `<span>${shopEsc(x.content)}${shopQtyOf(x) > 1 ? ` <bdi dir="ltr">×${shopQtyOf(x)}</bdi>` : ''}</span>`).join('')}</div>`;
}
// 🧺 רשימה ריקה לגמרי (משתמש/ת חדש/ה): רשימה בסיסית להתחלה - נגיעה בפריט מוסיפה אותו, או "להוסיף הכל"
// (לפי בקשה מפורשת, 2026-10-20: "אפשר כהתחלה לעשות רשימות בסיסיות תחשוב שאני משתמשת חדשה")
function shopBasicItems() { return String(t('shop_basics_items') || '').split('|').map(s => s.trim()).filter(Boolean); }
function renderShopBasics() {
    const box = document.getElementById('shop-basics');
    if (!box) return;
    const empty = !shopItemsCache.length;
    box.classList.toggle('hidden', !empty);
    if (!empty) { box.innerHTML = ''; return; }
    box.innerHTML = `
        <p class="shop-basics-title">${shopEsc(t('shop_basics_title'))}</p>
        <div class="shop-basics-chips">${shopBasicItems().map((x, i) => `<button type="button" class="shop-chip" data-basic="${i}"><i aria-hidden="true">+</i><span>${shopEsc(x)}</span></button>`).join('')}</div>
        <button type="button" class="shop-basics-all" data-basics-all>${shopEsc(t('shop_basics_all'))}</button>`;
    box.querySelectorAll('[data-basic]').forEach(b => b.addEventListener('click', async () => {
        b.disabled = true;
        await shopAddSmart(shopBasicItems()[Number(b.dataset.basic)]);
        await loadCenterItems('general');
    }));
    box.querySelector('[data-basics-all]').addEventListener('click', async e => {
        e.currentTarget.disabled = true;
        await shopAddMany(shopBasicItems());
        await loadCenterItems('general');
    });
}
function toggleShopAgainPanel() { shopAgainOpen = !shopAgainOpen; if (!shopAgainOpen) shopAgainManage = false; renderShopAgain(); }
function renderShopAgain() {
    const box = document.getElementById('shop-again');
    if (!box) return;
    const again = shopItemsCache.filter(shopIsAgain)
        .sort((a, b) => (Number(b.bought_count) || 0) - (Number(a.bought_count) || 0) || String(b.last_bought_at || '').localeCompare(String(a.last_bought_at || '')));
    const toggle = document.getElementById('shop-again-toggle');
    if (toggle) {
        toggle.classList.toggle('hidden', !again.length);
        toggle.classList.toggle('is-open', shopAgainOpen && !!again.length);
        toggle.setAttribute('aria-expanded', shopAgainOpen ? 'true' : 'false');
        toggle.innerHTML = `${SHOP_ICONS.again}<span>${shopEsc(t('shop_again_title'))}</span><b><bdi dir="ltr">${again.length.toLocaleString(currentLang)}</bdi></b>`;
    }
    box.classList.toggle('hidden', !again.length || !shopAgainOpen);
    if (!again.length) { box.innerHTML = ''; shopAgainManage = false; shopAgainOpen = false; return; }
    box.classList.toggle('is-manage', shopAgainManage);
    box.innerHTML = `
        <div class="shop-again-head">
            <span></span>
            <button type="button" class="shop-again-manage" onclick="toggleShopAgainManage()">${shopEsc(t(shopAgainManage ? 'shop_again_done' : 'shop_again_manage'))}</button>
        </div>
        <div class="shop-again-chips">${again.map(it => shopAgainManage
            ? `<button type="button" class="shop-chip is-remove" onclick="shopRemoveFromAgain('${it.id}')" aria-label="${shopEsc(t('shop_again_remove'))}: ${shopEsc(it.content)}"><span>${shopEsc(it.content)}</span><i aria-hidden="true">✕</i></button>`
            : `<button type="button" class="shop-chip" onclick="shopRevive('${it.id}')"><i aria-hidden="true">+</i><span>${shopEsc(it.content)}</span></button>`).join('')}</div>`;
}
function toggleShopAgainManage() { shopAgainManage = !shopAgainManage; renderShopAgain(); }

// ---------- הפעולות ----------
function shopFind(id) { return shopItemsCache.find(x => String(x.id) === String(id)); }
async function shopUpdate(ids, patch) {
    const list = [].concat(ids);
    let q = supabaseClient.from('my_center_tasks').update(patch);
    q = list.length === 1 ? q.eq('id', list[0]) : q.in('id', list);
    const { error } = await q.eq('user_id', currentUserId);
    if (error) { showAppToast(t('error_adding_item') + error.message, 'error'); return false; }
    return true;
}
function shopRowOut(id) { document.querySelector(`#general-list li[data-item-id="${id}"]`)?.classList.add('is-removing'); }
function shopBoughtPatch(it) {
    return { is_completed: true, shop_state: 'again', transit_due: null, transit_window: null, quantity: 1, bought_count: (Number(it && it.bought_count) || 0) + 1, last_bought_at: new Date().toISOString() };
}
// ↺ נקנה - לשמור לפעם הבאה
async function shopMarkAgain(id) {
    const it = shopFind(id);
    shopRowOut(id);
    if (await shopUpdate(id, shopBoughtPatch(it))) await syncShopItemToTable(id, true);
    loadCenterItems('general');
}
// ✓ בעגלה / לבטל - הקו נשאר עד שמנקים (מיד על המסך, ואם השמירה נכשלה - חוזר)
async function shopToggleCart(id) {
    const it = shopFind(id);
    if (!it) return;
    const on = !shopIsCart(it);
    it.shop_state = on ? 'cart' : null;
    renderShoppingList(shopItemsCache);
    if (!(await shopUpdate(id, { shop_state: on ? 'cart' : null }))) { it.shop_state = on ? null : 'cart'; renderShoppingList(shopItemsCache); }
}
// לנקות את מה שבעגלה: כולם נקנו - ל"קונים שוב", כל אחד עם הספירה שלו
async function shopClearCart() {
    const items = shopItemsCache.filter(shopIsCart);
    if (!items.length) return;
    items.forEach(it => shopRowOut(it.id));
    await Promise.all(items.map(it => shopUpdate(it.id, shopBoughtPatch(it)).then(ok => (ok ? syncShopItemToTable(it.id, true) : null))));
    loadCenterItems('general');
}
// ✕ נקנה - למחוק (לארכיון, כמו מחיקה רגילה - למקרה של טעות)
function shopMarkOnce(id) { deleteCenterItem(id, 'general'); }
// מ"קונים שוב" חזרה לרשימה
async function shopRevive(id, quiet) {
    if (!(await shopUpdate(id, { is_completed: false, shop_state: null, transit_due: null, quantity: 1 }))) return false;
    await syncShopItemToTable(id, false);
    await loadCenterItems('general');
    if (!quiet) showAppToast(t('shop_revived'));
    return true;
}
async function shopRemoveFromAgain(id) {
    await deleteCenterItem(id, 'general');
}
async function shopQty(id, delta) {
    const it = shopFind(id);
    if (!it) return;
    const q = Math.max(1, Math.min(99, shopQtyOf(it) + delta));
    if (q === shopQtyOf(it)) return;
    it.quantity = q;
    renderShoppingList(shopItemsCache);
    if (!(await shopUpdate(id, { quantity: q }))) loadCenterItems('general');
}

// ---------- ⭐ "לא לשכוח" במסך הבית (בחירתה 2026-12-05: פתק נעוץ + ☆ בכל שורה ברשימה) ----------
// עד 2 דברים. נשמר בחשבון (calPrefs.shopStars) כך שזהה בכל המכשירים. נקנה (↺ / ✕ / נמחק) - הכוכב יורד;
// בעגלה (✓ עם קו) או בדרך - לא בפתק, ואם חוזר לרשימה - חוזר גם לפתק
const SHOP_STAR_MAX = 2;
let shopStarBusy = false;
function shopStarIds() {
    const v = typeof calPrefs !== 'undefined' && calPrefs ? calPrefs.shopStars : null;
    return Array.isArray(v) ? [...new Set(v.map(String))].slice(0, SHOP_STAR_MAX) : [];
}
function shopIsStarred(id) { return shopStarIds().includes(String(id)); }
function shopStarAlive(id) { const it = shopFind(id); return !!it && !it.is_completed; }
async function shopToggleStar(id) {
    if (shopStarBusy) return;
    shopStarBusy = true;
    try {
        // קודם מה שבחשבון (אולי סומן כוכב במכשיר אחר)
        if (typeof calRefreshServerPrefs === 'function') { try { await calRefreshServerPrefs(true); } catch {} }
        const key = String(id);
        let ids = shopStarIds().filter(shopStarAlive);
        if (ids.includes(key)) ids = ids.filter(x => x !== key);
        else {
            if (ids.length >= SHOP_STAR_MAX) { showAppToast(t('shop_star_max')); return; }
            ids.push(key);
            showAppToast(t('shop_star_on'));
        }
        if (typeof calSavePrefs === 'function') calSavePrefs({ shopStars: ids });
        renderShoppingList(shopItemsCache);
    } finally { shopStarBusy = false; }
}
// כוכב של משהו שכבר נקנה או נמחק - יורד (נקרא עם הרשימה המלאה מהשרת)
async function shopStarPrune() {
    if (shopStarIds().every(shopStarAlive)) return;
    if (typeof calRefreshServerPrefs === 'function') { try { await calRefreshServerPrefs(true); } catch {} }
    const ids = shopStarIds();
    const keep = ids.filter(shopStarAlive);
    if (keep.length !== ids.length && typeof calSavePrefs === 'function') calSavePrefs({ shopStars: keep });
    shopStarRenderHome();
}
function shopStarHomeItems() { return shopStarIds().map(shopFind).filter(it => it && shopIsActive(it) && !shopIsCart(it)); }
function shopStarRenderHome() {
    const box = document.getElementById('home-shop-star');
    if (!box) return;
    const items = shopStarHomeItems();
    if (!items.length) {
        if (box.classList.contains('hidden')) return;
        const done = () => { box.classList.add('hidden'); box.classList.remove('is-leaving'); box.innerHTML = ''; };
        if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { done(); return; }
        box.classList.add('is-leaving');
        setTimeout(() => { if (box.classList.contains('is-leaving')) done(); }, 520);
        return;
    }
    box.classList.remove('is-leaving');
    box.innerHTML = `<span class="hss-pin" aria-hidden="true"></span>
        <div class="hss-title"><span class="hss-star" aria-hidden="true">${SHOP_ICONS.starOn}</span><span>${shopEsc(t('shop_star_title'))}</span></div>
        ${items.map(it => `<div class="hss-row" data-id="${shopEsc(it.id)}">
            <button type="button" class="hss-check" aria-label="${shopEsc(t('shop_btn_again'))}: ${shopEsc(it.content)}" title="${shopEsc(t('shop_btn_again'))}"></button>
            <button type="button" class="hss-name">${shopEsc(it.content)}${shopQtyOf(it) > 1 ? ` <bdi dir="ltr">×${shopQtyOf(it).toLocaleString(currentLang)}</bdi>` : ''}</button>
        </div>`).join('')}`;
    box.querySelectorAll('.hss-row').forEach(row => {
        const id = row.dataset.id;
        row.querySelector('.hss-check').onclick = e => shopStarHomeBought(id, row, e.currentTarget);
        row.querySelector('.hss-name').onclick = () => { if (typeof openHomeList === 'function') openHomeList('shopping'); else navigateFromMenu('my-center-section', 'shopping'); };
    });
    box.classList.remove('hidden');
}
// העיגול בפתק = נקנה (כמו ↺ - נשמר ב"קונים שוב"): ✓ וקו, ואז יוצא מהפתק
async function shopStarHomeBought(id, row, btn) {
    if (btn.disabled) return;
    btn.disabled = true;
    row.classList.add('is-bought');
    await new Promise(r => setTimeout(r, 450));
    await shopMarkAgain(id);
}
// מסך נמוך או תאריך ארוך: הפתק לא מכסה את התאריך ואת שורת הכתיבה - מה שמתחתיו יורד קצת, ורק כשצריך
function shopStarFitHome() {
    const box = document.getElementById('home-shop-star');
    const hero = box && box.closest('.home-hero-panel');
    if (!hero) return;
    hero.style.removeProperty('--hss-push');
    if (box.classList.contains('hidden') || box.classList.contains('is-leaving') || !box.getClientRects().length) return;
    let push = 0;
    for (let i = 0; i < 4; i++) {
        // המקום הסופי בלי ההטיה ואנימציית הכניסה (transform), ועוד קצת לפינה שהנטייה מורידה
        const p = box.parentElement.getBoundingClientRect();
        const r = { left: p.left + box.offsetLeft, right: p.left + box.offsetLeft + box.offsetWidth, bottom: p.top + box.offsetTop + box.offsetHeight + 6 };
        let need = 0;
        hero.querySelectorAll('.home-greeting-center > *').forEach(el => {
            const e = el.getBoundingClientRect();
            if (!e.width || !e.height || e.right < r.left - 6 || e.left > r.right + 6) return;
            need = Math.max(need, r.bottom + 10 - e.top);
        });
        if (need <= 0.5) return;
        push += Math.ceil(need);
        hero.style.setProperty('--hss-push', `${push}px`);
    }
}
(function shopStarWatchHome() {
    let raf = 0;
    const fit = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { try { shopStarFitHome(); } catch {} }); };
    window.addEventListener('resize', fit);
    if (typeof ResizeObserver !== 'function') return;
    const ro = new ResizeObserver(fit);
    const watch = () => ['home-shop-star', 'home-greeting-date', 'home-chips', 'home-treat-ticket', 'home-note-line'].forEach(id => { const el = document.getElementById(id); if (el) ro.observe(el); });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
})();
// ההגדרות מהחשבון הגיעו (או התעדכנו כשחוזרים לאפליקציה) - הפתק לפי מה ששמור שם
['calLoadServerPrefs', 'calRefreshServerPrefs'].forEach(name => {
    if (typeof window[name] !== 'function') return;
    const orig = window[name];
    window[name] = async function () { const r = await orig.apply(this, arguments); try { shopStarRenderHome(); } catch {} return r; };
});

// ---------- הוספה חכמה: בלי כפילויות ----------
// מה שכבר ברשימה (או בדרך) - לא נוסף שוב (bump: הכמות עולה באחד); מה שמחכה ב"קונים שוב" - חוזר לרשימה; אחרת - שורה חדשה
async function shopFetchLive() {
    const { data } = await supabaseClient.from('my_center_tasks').select('id, content, is_completed, shop_state, quantity').eq('user_id', currentUserId).eq('task_type', 'general').eq('is_deleted', false);
    return data || [];
}
async function shopAddSmart(content, { bump = true, row = {} } = {}) {
    const k = shopNorm(content);
    if (!k) return { status: 'none' };
    const same = (await shopFetchLive()).filter(r => shopNorm(r.content) === k);
    const live = same.find(r => !r.is_completed);
    if (live) {
        if (!bump || live.shop_state === 'transit') return { status: 'exists' };
        const q = Math.min(99, (Number(live.quantity) || 1) + 1);
        return (await shopUpdate(live.id, { quantity: q })) ? { status: 'bumped', qty: q } : { status: 'error' };
    }
    const pool = same.find(r => r.is_completed);
    if (pool) return (await shopUpdate(pool.id, { is_completed: false, shop_state: null, transit_due: null, quantity: 1 })) ? { status: 'revived' } : { status: 'error' };
    const { error } = await supabaseClient.from('my_center_tasks').insert({ username: currentUsername, user_id: currentUserId, task_type: 'general', content: String(content).trim(), is_completed: false, is_deleted: false, ...row });
    if (error) { showAppToast(t('error_adding_item') + error.message, 'error'); return { status: 'error' }; }
    return { status: 'added' };
}
// כמה שורות בבת אחת (מתכון, New Me): מחזיר כמה נוספו / חזרו לרשימה
async function shopAddMany(lines, row = {}) {
    const live = await shopFetchLive();
    const byKey = new Map();
    live.forEach(r => { const k = shopNorm(r.content); if (!byKey.has(k) || !r.is_completed) byKey.set(k, r); });
    const toInsert = [];
    const revive = [];
    lines.forEach(line => {
        const k = shopNorm(line);
        if (!k) return;
        const hit = byKey.get(k);
        if (hit && !hit.is_completed) return;
        if (hit) { revive.push(hit.id); byKey.set(k, { ...hit, is_completed: false }); return; }
        byKey.set(k, { content: line, is_completed: false });
        toInsert.push({ username: currentUsername, user_id: currentUserId, task_type: 'general', content: String(line).trim(), is_completed: false, is_deleted: false, ...row });
    });
    if (revive.length && !(await shopUpdate(revive, { is_completed: false, shop_state: null, transit_due: null, quantity: 1 }))) return { added: 0, error: true };
    if (toInsert.length) {
        const { error } = await supabaseClient.from('my_center_tasks').insert(toInsert);
        if (error) { showAppToast(t('error_adding_item') + error.message, 'error'); return { added: revive.length, error: true }; }
    }
    return { added: toInsert.length + revive.length, error: false };
}

// ---------- 🍲 ממתכון לרשימה: רק הפריט הראשי, וכל שורה ניתנת לעריכה לפני ההוספה ----------
// (לפי בקשה מפורשת, 2026-11-02: "שירשום רק את הפריט הראשי... וכל פריט שיהיה אפשרות לערוך לפני העברה לרשימה")
// "2 כוסות קמח מנופה" ← "קמח": המילה המוכרת הראשונה ממילון המחלקות, ואלה שצמודות אליה ("שמן זית", "חזה עוף"); בלי
// כמות, יחידה ומה שאחרי פסיק / סוגריים. אין מילה מוכרת - השורה בלי הכמות והיחידה
const SHOP_UNITS = {
    he: 'כוס|כוסות|כף|כפות|כפית|כפיות|גרם|גר|גר\'|ג|ג\'|ק"ג|קג|קילו|ליטר|ל|מ"ל|מל|יחידה|יחידות|חבילה|חבילות|חבילת|קופסה|קופסת|קופסאות|פחית|פחיות|שקית|שקיות|צרור|צרורות|קורט|שן|שיני|פרוסה|פרוסות|חופן|מעט|קצת|חצי|רבע|בערך|כ',
    en: 'cup|cups|tablespoon|tablespoons|tbsp|tbs|teaspoon|teaspoons|tsp|gram|grams|kilo|kilos|liter|liters|litre|litres|ounce|ounces|pound|pounds|pinch|dash|clove|cloves|slice|slices|can|cans|tin|tins|jar|jars|package|packages|pack|packs|bunch|bunches|handful|piece|pieces|stick|sticks|of|a|an|about|half',
};
const SHOP_UNITS_ANY = 'g|gr|kg|mg|ml|l|dl|cl|oz|lb|lbs|tsp|tbsp|el|tl|cs|cc';
const SHOP_CJK_UNITS = '大さじ|小さじ|カップ|個|本|枚|杯|克|毫升|升|勺|汤匙|茶匙|개|큰술|작은술|컵|กรัม|ช้อนโต๊ะ|ช้อนชา|ถ้วย';
const shopItemMatchers = {};
function shopItemMatchersFor(lang) {
    if (shopItemMatchers[lang]) return shopItemMatchers[lang];
    const words = (typeof SHOP_DEPT_WORDS !== 'undefined' && SHOP_DEPT_WORDS[lang]) || null;
    const pre = lang === 'he' ? '([והבלמשכ]{0,2})' : (lang === 'ar' || lang === 'ur') ? '(و?(?:ال|ل|ب)?)' : '()';
    const list = [];
    if (words) SHOP_DEPTS.forEach(dept => String(words[dept] || '').split('|').map(w => shopNormFor(w, lang)).filter(Boolean).forEach(w => {
        list.push({ re: new RegExp(`^${pre}${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u'), words: w.split(' ').length, len: w.length });
    }));
    return (shopItemMatchers[lang] = list);
}
function shopMainItem(line) {
    const lang = typeof currentLang !== 'undefined' ? currentLang : 'he';
    const s = String(line || '').normalize('NFC').split(/[(（,，;:]| [-–—] /)[0].trim();
    if (['ja', 'zh', 'ko', 'th'].includes(lang)) {
        return s.replace(new RegExp(`(?:${SHOP_CJK_UNITS})?\\s*[\\d.,/½⅓⅔¼¾⅛]+\\s*(?:${SHOP_CJK_UNITS}|kg|g|ml|l|cc)?`, 'giu'), ' ').trim().replace(/\s+/g, ' ') || s;
    }
    const units = new Set(`${SHOP_UNITS[lang] || ''}|${SHOP_UNITS_ANY}`.split('|').filter(Boolean));
    const clean = tok => shopNormFor(tok, lang).replace(/״/g, '"').replace(/׳/g, '\'').replace(/[.,;:!]+$/, '');
    const keep = s.split(/\s+/).filter(tok => { const k = clean(tok); return k && !/[\d½⅓⅔¼¾⅛]/.test(k) && !units.has(k) && /\p{L}/u.test(k); });
    const norm = keep.map(clean);
    for (const L of [...new Set([lang, 'he', 'en'])]) {
        const list = shopItemMatchersFor(L);
        let start = -1, end = -1, pre = '';
        for (let i = 0; i < norm.length; i++) {
            const joined = norm.slice(i, i + 3).join(' ');
            let best = null;
            list.forEach(m => { const r = m.re.exec(joined); if (r && (!best || m.len > best.len)) best = { words: m.words, len: m.len, pre: r[1] || '' }; });
            if (!best) { if (start >= 0) break; continue; }
            if (start < 0) { start = i; pre = best.pre; }
            end = i + best.words - 1;
            i = end;
        }
        if (start >= 0) {
            const out = keep.slice(start, end + 1);
            if (pre && out[0].length > pre.length) out[0] = out[0].slice(pre.length);
            return out.join(' ').replace(/[.,;:!]+$/, '');
        }
    }
    return keep.join(' ').replace(/[.,;:!]+$/, '') || s;
}
async function openRecipeShopReview(recipe, lines) {
    await shopEnsureDeptLang(currentLang);
    const items = [...new Set(lines.map(shopMainItem).filter(Boolean))];
    const inList = new Set((await shopFetchLive()).filter(r => !r.is_completed).map(r => shopNorm(r.content)));
    const on = items.map(x => !inList.has(shopNorm(x)));
    const body = shopSheet(`
        <h3>${shopEsc(t('shop_hol_items_title').replace('{holiday}', recipe.title || t('general_title')))}</h3>
        <div class="shop-pick-list">${items.map((x, i) => `<div class="shop-pick shop-pick-edit" data-i="${i}"><button type="button" class="shop-pick-box">✓</button><input type="text" class="shop-pick-input" maxlength="80" enterkeyhint="done" value="${shopEsc(x)}"><small hidden>${shopEsc(t('shop_dup_hint'))}</small></div>`).join('')}</div>
        <div class="action-buttons-wrap">
            <button type="button" class="btn-primary" data-add></button>
            <button type="button" class="btn-clear-specific" onclick="closeShopSheet()">${shopEsc(t('cancel_btn'))}</button>
        </div>`);
    if (!body) return;
    const rows = [...body.querySelectorAll('.shop-pick-edit')];
    const add = body.querySelector('[data-add]');
    const value = i => rows[i].querySelector('input').value.trim();
    const isHave = i => inList.has(shopNorm(value(i)));
    const picked = () => rows.map((_, i) => i).filter(i => on[i] && value(i) && !isHave(i));
    const sync = () => {
        rows.forEach((row, i) => {
            const have = !!value(i) && isHave(i);
            const lit = on[i] && !!value(i) && !have;
            row.classList.toggle('on', lit);
            row.classList.toggle('is-have', have);
            row.querySelector('small').hidden = !have;
            const box = row.querySelector('.shop-pick-box');
            box.setAttribute('aria-pressed', lit ? 'true' : 'false');
            box.setAttribute('aria-label', value(i));
        });
        const n = picked().length;
        add.textContent = t('shop_hol_add').replace('{n}', n.toLocaleString(currentLang));
        add.disabled = !n;
    };
    rows.forEach((row, i) => {
        row.querySelector('.shop-pick-box').addEventListener('click', () => { on[i] = !on[i]; sync(); });
        const input = row.querySelector('input');
        // עריכה = רוצים את הפריט
        input.addEventListener('input', () => { on[i] = true; sync(); });
        input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); input.blur(); } });
    });
    add.addEventListener('click', async () => {
        const values = picked().map(value);
        if (!values.length) return;
        add.disabled = true;
        const res = await shopAddMany(values, { source_ref: `recipe:${recipe.id}` });
        if (res.error) { sync(); return; }
        closeShopSheet();
        showAppToast(res.added ? t('recipe_shopping_added').replace('{n}', res.added.toLocaleString(currentLang)) : t('tbl_shop_already'));
        if (typeof loadCenterItems === 'function') loadCenterItems('general');
    });
    sync();
}

// ---------- חלון ההוספה / העריכה (המשותף לפתקים) ----------
// בהוספה: הצעות ממה שכבר קנו ("קונים שוב") ו"כבר ברשימה"; בעריכה: המחלקה (כולל "אחר…" וכתיבה חופשית)
function shopModalOpen(type, editId) {
    const isShop = type === 'general';
    // ברשימת הקניות רק שורת צבע הטקסט - בלי זוהר ובלי צבע רקע
    ['center-item-glow-swatches', 'center-item-bg-swatches'].forEach(id => document.getElementById(id)?.classList.toggle('hidden', isShop));
    const sug = document.getElementById('center-item-shop-suggest');
    const dup = document.getElementById('center-item-shop-dup');
    const deptWrap = document.getElementById('center-item-dept-wrap');
    if (dup) dup.classList.add('hidden');
    if (sug) sug.classList.toggle('hidden', !isShop || !!editId);
    if (deptWrap) deptWrap.classList.toggle('hidden', !isShop || !editId);
    if (!isShop) return;
    if (editId) shopFillDeptSelect(shopFind(editId));
    else shopModalSync();
}
function shopFillDeptSelect(it) {
    const select = document.getElementById('center-item-dept');
    const custom = document.getElementById('center-item-dept-custom');
    if (!select || !it) return;
    const auto = shopAutoDept(it.content);
    select.innerHTML = [`<option value="">${shopEsc(t('shop_dept_auto').replace('{dept}', shopDeptName(auto)))}</option>`]
        .concat(SHOP_DEPTS.map(d => `<option value="${d}">${shopEsc(t(`shop_dept_${d}`))}</option>`))
        .concat(`<option value="custom">${shopEsc(t('shop_dept_other'))}</option>`).join('');
    const cur = (it.shop_dept || '').trim();
    select.value = !cur ? '' : SHOP_DEPTS.includes(cur) ? cur : 'custom';
    if (custom) { custom.value = cur && !SHOP_DEPTS.includes(cur) ? cur : ''; custom.classList.toggle('hidden', select.value !== 'custom'); }
    if (typeof updateCustomSelectDisplay === 'function') updateCustomSelectDisplay('center-item-dept');
}
// הערך לשמירה: '' = אוטומטי (null), מחלקה מוכרת, או השם שכתבו
function shopDeptFromModal() {
    const select = document.getElementById('center-item-dept');
    if (!select) return undefined;
    if (select.value === 'custom') { const v = (document.getElementById('center-item-dept-custom')?.value || '').trim().slice(0, 40); return v || null; }
    return select.value || null;
}
function shopModalSync() {
    if (typeof pendingCenterItemType === 'undefined' || pendingCenterItemType !== 'general' || editingCenterItemId) return;
    const input = document.getElementById('center-item-input');
    const sug = document.getElementById('center-item-shop-suggest');
    const dup = document.getElementById('center-item-shop-dup');
    const k = shopNorm(input ? input.value : '');
    const live = shopItemsCache.find(it => !it.is_completed && k && shopNorm(it.content) === k);
    if (dup) {
        dup.classList.toggle('hidden', !live);
        dup.textContent = live ? t('shop_dup_hint') : '';
    }
    const save = document.getElementById('btn-save-center-item');
    if (save) save.textContent = live && live.shop_state !== 'transit' ? t('shop_dup_add').replace('{n}', (shopQtyOf(live) + 1).toLocaleString(currentLang)) : t('add_btn');
    if (!sug) return;
    const pool = shopItemsCache.filter(shopIsAgain)
        .filter(it => !k || shopNorm(it.content).includes(k))
        .sort((a, b) => (Number(b.bought_count) || 0) - (Number(a.bought_count) || 0))
        .slice(0, 8);
    sug.classList.toggle('hidden', !pool.length);
    sug.innerHTML = pool.length ? `<span class="shop-suggest-label">${SHOP_ICONS.again}${shopEsc(t('shop_again_title'))}</span>${pool.map(it => `<button type="button" class="shop-chip" data-id="${it.id}"><i aria-hidden="true">+</i><span>${shopEsc(it.content)}</span></button>`).join('')}` : '';
    sug.querySelectorAll('[data-id]').forEach(b => b.addEventListener('click', async () => {
        closeModal('modal-add-center-item');
        await shopRevive(b.dataset.id);
    }));
}
document.addEventListener('input', e => { if (e.target && e.target.id === 'center-item-input') shopModalSync(); });

// ---------- 📤 שיתוף ----------
// העיצוב שנבחר (2026-11-18, "שיתוף הרשימה קניות: 18 + 19"): כותרת בתוך מסגרת דקה, סמל לכל מחלקה, ◦ לכל דבר -
// ובסוף "🚚 כבר בדרך - לא לקנות" עם מה שהוזמן ובדרך, שלא יקנו פעמיים
const SHOP_DEPT_EMOJI = { produce: '🥬', bakery: '🍞', dairy: '🥛', meat: '🍗', pantry: '🥫', frozen: '🧊', drinks: '🧃', snacks: '🍪', cleaning: '🧽', care: '🧴', baby: '🍼', pets: '🐾', other: '🛍️' };
// ✓ לפני השליחה (בקשתה 2026-12-25: "האם יש משהו שלא תרצה לסמן? ואז אפשר להוריד לפני השיתוף"): הכול מסומן, נגיעה מורידה
// את הסימון - ונשלח רק מה שמסומן. דבר אחד בלבד - ישר לשיתוף
function shareShoppingList() {
    const active = shopItemsCache.filter(shopIsActive);
    if (!active.length) return;
    const transit = shopItemsCache.filter(shopIsTransit);
    if (active.length + transit.length < 2) { shopShareSend(active, transit); return; }
    const picked = new Set(active.concat(transit).map(x => String(x.id)));
    const row = it => `<button type="button" class="shop-pick on" data-id="${it.id}" aria-pressed="true"><span class="shop-pick-box" aria-hidden="true">✓</span><span>${shopEsc(it.content)}${shopQtyOf(it) > 1 ? ` <bdi dir="ltr">×${shopQtyOf(it)}</bdi>` : ''}</span></button>`;
    const body = shopSheet(`
        <h3>${shopEsc(t('shop_share_pick_title'))}</h3>
        <div class="shop-pick-tools"><button type="button" data-all>${shopEsc(t('shop_order_all'))}</button><button type="button" data-clear>${shopEsc(t('shop_order_clear'))}</button></div>
        <div class="shop-pick-list">${active.map(row).join('')}</div>
        ${transit.length ? `<p class="settings-label shop-share-transit">🚚 ${shopEsc(String(t('shop_share_transit')).replace(/[:：]\s*$/, ''))}</p><div class="shop-pick-list">${transit.map(row).join('')}</div>` : ''}
        <div class="action-buttons-wrap">
            <button type="button" class="btn-primary" data-go></button>
            <button type="button" class="btn-clear-specific" data-cancel>${shopEsc(t('cancel_btn'))}</button>
        </div>`);
    if (!body) return;
    const go = body.querySelector('[data-go]');
    const n = () => active.filter(x => picked.has(String(x.id))).length;
    const sync = () => {
        body.querySelectorAll('.shop-pick').forEach(b => { const on = picked.has(b.dataset.id); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        go.textContent = t('shop_share_go').replace('{n}', n().toLocaleString(currentLang));
        go.disabled = !n();
    };
    body.querySelectorAll('.shop-pick').forEach(b => b.addEventListener('click', () => { picked.has(b.dataset.id) ? picked.delete(b.dataset.id) : picked.add(b.dataset.id); sync(); }));
    body.querySelector('[data-all]').addEventListener('click', () => { active.concat(transit).forEach(x => picked.add(String(x.id))); sync(); });
    body.querySelector('[data-clear]').addEventListener('click', () => { picked.clear(); sync(); });
    body.querySelector('[data-cancel]').addEventListener('click', closeShopSheet);
    go.addEventListener('click', () => {
        if (!n()) return;
        closeShopSheet();
        shopShareSend(active.filter(x => picked.has(String(x.id))), transit.filter(x => picked.has(String(x.id))));
    });
    sync();
}
function shopShareSend(active, transit) {
    if (!active.length) return;
    const groups = shopGroups(active);
    const heads = groups.length > 1 || (groups.length === 1 && groups[0].dept !== 'other');
    const qty = it => (shopQtyOf(it) > 1 ? ` ×${shopQtyOf(it)}` : '');
    const lines = ['╭──────────────╮', `      🛒 ${shareBold(t('general_title'))}`, '╰──────────────╯'];
    groups.forEach(g => {
        lines.push('');
        if (heads) lines.push(`${SHOP_DEPT_EMOJI[g.dept] || SHOP_DEPT_EMOJI.other} ${shareBold(shopDeptName(g.dept))}`);
        g.items.forEach(it => lines.push(shopIsCart(it) ? `   ◦ ~${it.content}${qty(it)}~` : `   ◦ ${it.content}${qty(it)}`));
    });
    if (transit.length) {
        lines.push('', `🚚 ${shareBold(t('shop_share_transit'))}`);
        transit.forEach(it => lines.push(`• ${it.content}${qty(it)}`));
    }
    // גם כתמונה מסודרת לפי מחלקות (share-cards.js, לפי בקשה מפורשת 2026-11-25) - לשלוח למי שהולך לקנות
    if (typeof scShopImage === 'function') {
        scShopImage(groups, transit, heads).catch(() => null).then(blob => openSharePicker(lines.join('\n'), { subject: `🛒 ${t('general_title')}`, imageBlob: blob, imageName: 'shopping-list.jpg' }));
        return;
    }
    openSharePicker(lines.join('\n'), { subject: `🛒 ${t('general_title')}` });
}

// ---------- 🚚 משלוח בדרך ----------
function shopSheet(html) {
    const body = document.getElementById('shop-sheet-body');
    if (!body) return null;
    body.innerHTML = html;
    openModal('modal-shop-sheet');
    return body;
}
function closeShopSheet() { closeModal('modal-shop-sheet'); }
const SHOP_WINDOWS = [['morning', '08:00', '12:00'], ['noon', '12:00', '16:00'], ['evening', '16:00', '21:00']];
function openShopOrder() {
    const active = shopItemsCache.filter(shopIsActive);
    if (!active.length) {
        if (shopItemsCache.some(shopIsTransit)) openShopArrival();
        else showAppToast(t('shop_order_empty'));
        return;
    }
    const today = getLocalDateString();
    const d = new Date(`${today}T12:00:00`);
    d.setDate(d.getDate() + 1);
    const st = { picked: new Set(active.map(x => String(x.id))), when: 'tomorrow', date: getLocalDateString(d), win: '', from: '08:00', to: '12:00' };
    const tomorrow = st.date;
    const body = shopSheet(`
        <h3>${shopEsc(t('shop_order_title'))}</h3>
        <div class="shop-pick-tools"><button type="button" data-all>${shopEsc(t('shop_order_all'))}</button><button type="button" data-clear>${shopEsc(t('shop_order_clear'))}</button></div>
        <div class="shop-pick-list">${active.map(it => `<button type="button" class="shop-pick on" data-id="${it.id}" aria-pressed="true"><span class="shop-pick-box" aria-hidden="true">✓</span><span>${shopEsc(it.content)}${shopQtyOf(it) > 1 ? ` <bdi dir="ltr">×${shopQtyOf(it)}</bdi>` : ''}</span></button>`).join('')}</div>
        <p class="settings-label">${shopEsc(t('shop_order_when'))}</p>
        <div class="shop-when">
            <button type="button" data-when="today">${shopEsc(t('shop_when_today'))}</button>
            <button type="button" data-when="tomorrow" class="on">${shopEsc(t('shop_when_tomorrow'))}</button>
            <button type="button" data-when="other">${shopEsc(t('shop_when_other'))}</button>
        </div>
        <p class="settings-label">${shopEsc(t('shop_order_hours'))}</p>
        <div class="shop-when shop-win">
            ${SHOP_WINDOWS.map(([k, a, b]) => `<button type="button" data-win="${k}"><span>${shopEsc(t('shop_win_' + k))}</span><small><bdi dir="ltr">${a}–${b}</bdi></small></button>`).join('')}
            <button type="button" data-win="other"><span>${shopEsc(t('shop_win_other'))}</span><small>&nbsp;</small></button>
        </div>
        <div class="shop-win-custom hidden">
            <span>${shopEsc(t('shop_win_from'))}</span>${typeof nmTimeBtnHtml === 'function' ? nmTimeBtnHtml('shop-win-from', st.from, t('shop_win_from'), v => { st.from = v; }) : ''}
            <span>${shopEsc(t('shop_win_to'))}</span>${typeof nmTimeBtnHtml === 'function' ? nmTimeBtnHtml('shop-win-to', st.to, t('shop_win_to'), v => { st.to = v; }) : ''}
        </div>
        <div class="action-buttons-wrap">
            <button type="button" class="btn-primary" data-go>${shopEsc(t('shop_order_go'))}</button>
            <button type="button" class="btn-clear-specific" data-cancel>${shopEsc(t('cancel_btn'))}</button>
        </div>`);
    if (!body) return;
    const sync = () => body.querySelectorAll('.shop-pick').forEach(b => { const on = st.picked.has(b.dataset.id); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    body.querySelectorAll('.shop-pick').forEach(b => b.addEventListener('click', () => { st.picked.has(b.dataset.id) ? st.picked.delete(b.dataset.id) : st.picked.add(b.dataset.id); sync(); }));
    body.querySelector('[data-all]').addEventListener('click', () => { active.forEach(x => st.picked.add(String(x.id))); sync(); });
    body.querySelector('[data-clear]').addEventListener('click', () => { st.picked.clear(); sync(); });
    const whenBtns = body.querySelectorAll('[data-when]');
    const markWhen = () => whenBtns.forEach(b => b.classList.toggle('on', b.dataset.when === st.when));
    whenBtns.forEach(b => b.addEventListener('click', () => {
        if (b.dataset.when === 'today') { st.when = 'today'; st.date = today; }
        else if (b.dataset.when === 'tomorrow') { st.when = 'tomorrow'; st.date = tomorrow; }
        else {
            openCustomDatePicker(st.when === 'other' ? st.date : tomorrow, value => {
                if (!value) return;
                st.when = 'other';
                st.date = value;
                b.textContent = new Date(`${value}T12:00:00`).toLocaleDateString(currentLang, { weekday: 'short', day: 'numeric', month: 'numeric' });
                markWhen();
            });
            return;
        }
        markWhen();
    }));
    // באיזה שעות (לא חובה): בוקר / צהריים / ערב, או "אחר…" - מ-… עד… בבורר השעה של האפליקציה. נגיעה שנייה מבטלת
    const winBtns = body.querySelectorAll('[data-win]');
    winBtns.forEach(b => b.addEventListener('click', () => {
        st.win = st.win === b.dataset.win ? '' : b.dataset.win;
        winBtns.forEach(x => x.classList.toggle('on', x.dataset.win === st.win));
        body.querySelector('.shop-win-custom').classList.toggle('hidden', st.win !== 'other');
    }));
    const windowText = () => {
        if (!st.win) return null;
        if (st.win === 'other') return st.from && st.to ? `${st.from}–${st.to}` : null;
        const w = SHOP_WINDOWS.find(x => x[0] === st.win);
        return w ? `${w[1]}–${w[2]}` : null;
    };
    body.querySelector('[data-cancel]').addEventListener('click', closeShopSheet);
    body.querySelector('[data-go]').addEventListener('click', async e => {
        const ids = [...st.picked];
        if (!ids.length) { showAppToast(t('shop_order_pick_one')); return; }
        e.currentTarget.disabled = true;
        if (await shopUpdate(ids, { shop_state: 'transit', transit_due: st.date, transit_window: windowText() })) closeShopSheet();
        else e.currentTarget.disabled = false;
        await loadCenterItems('general');
    });
}
// "המשלוח הגיע?" - הכל הגיע (הכל עובר ל"קונים שוב"), או משהו חסר: נוגעים במה שלא הגיע והוא חוזר לרשימה
function openShopArrival() {
    const transit = shopItemsCache.filter(shopIsTransit);
    if (!transit.length) return;
    const names = transit.map(x => shopEsc(x.content)).join(' · ');
    const body = shopSheet(`
        <h3>${shopEsc(t('shop_arrived_q'))}</h3>
        <p class="shop-transit-items">${names}</p>
        <div class="action-buttons-wrap">
            <button type="button" class="btn-primary" data-all>${shopEsc(t('shop_arrived_all'))}</button>
            <button type="button" class="btn-clear-specific" data-missing>${shopEsc(t('shop_arrived_missing'))}</button>
        </div>`);
    if (!body) return;
    body.querySelector('[data-all]').addEventListener('click', async e => {
        e.currentTarget.disabled = true;
        await shopApplyArrival(transit, new Set());
    });
    body.querySelector('[data-missing]').addEventListener('click', () => shopArrivalMissing(transit));
}
function shopArrivalMissing(transit) {
    const missing = new Set();
    const body = shopSheet(`
        <h3>${shopEsc(t('shop_missing_title'))}</h3>
        <div class="shop-pick-list">${transit.map(it => `<button type="button" class="shop-pick is-missing-pick" data-id="${it.id}" aria-pressed="false"><span class="shop-pick-box" aria-hidden="true">✕</span><span>${shopEsc(it.content)}</span></button>`).join('')}</div>
        <div class="action-buttons-wrap">
            <button type="button" class="btn-primary" data-return disabled></button>
            <button type="button" class="btn-clear-specific" data-back>${shopEsc(t('recipe_back_btn'))}</button>
        </div>`);
    if (!body) return;
    const ret = body.querySelector('[data-return]');
    const sync = () => {
        body.querySelectorAll('.shop-pick').forEach(b => { const on = missing.has(b.dataset.id); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        ret.textContent = t('shop_missing_return').replace('{n}', missing.size.toLocaleString(currentLang));
        ret.disabled = !missing.size;
    };
    body.querySelectorAll('.shop-pick').forEach(b => b.addEventListener('click', () => { missing.has(b.dataset.id) ? missing.delete(b.dataset.id) : missing.add(b.dataset.id); sync(); }));
    body.querySelector('[data-back]').addEventListener('click', openShopArrival);
    ret.addEventListener('click', async () => { ret.disabled = true; await shopApplyArrival(transit, missing); });
    sync();
}
async function shopApplyArrival(transit, missing) {
    const back = transit.filter(it => missing.has(String(it.id)));
    const came = transit.filter(it => !missing.has(String(it.id)));
    const results = await Promise.all(came.map(it => shopUpdate(it.id, shopBoughtPatch(it)))
        .concat(back.length ? [shopUpdate(back.map(x => x.id), { shop_state: null, transit_due: null, transit_window: null })] : []));
    closeShopSheet();
    await Promise.all(came.map(it => syncShopItemToTable(it.id, true)));
    await loadCenterItems('general');
    if (results.every(Boolean)) showAppToast(back.length ? t('shop_missing_toast').replace('{items}', back.map(x => x.content).join(', ')) : t('shop_arrived_toast'));
    if (typeof loadTodayTasks === 'function') loadTodayTasks();
}
// משלוח שהיום שלו הגיע (או בלי יום) - מה שעוד בדרך
function shopDeliveryDue() {
    const transit = shopItemsCache.filter(shopIsTransit);
    if (!transit.length) return null;
    const today = getLocalDateString();
    return transit.some(it => !it.transit_due || it.transit_due <= today) ? transit : null;
}
// שורה ב"היום שלי": "🚚 המשלוח הגיע?" - נגיעה פותחת את השאלה
function shopMyDayItems() {
    if (!shopDeliveryDue() || typeof myDayRow !== 'function') return [];
    const text = t('shop_myday_q');
    return [{
        kind: 'shop', group: 'tasks', minutes: null, done: false, checkable: false, title: text,
        build: () => myDayRow({ done: false, text: `🚚 ${text}`, kindClass: 'shop', onopen: openShopArrival }),
    }];
}

// ---------- 🎉 מה לקנות לחג (shop-holidays.js) ----------
// כפתור המתנה בכותרת: החגים של המדינה לפי הסדר; נגיעה בחג - רשימה מוכנה (הכל מסומן, מה שכבר ברשימה - לא), ו"להוסיף
// לרשימה". שבועיים לפני חג מופיע כרטיס קטן בראש הרשימה (✕ = לא עכשיו, עד החג הבא)
const SHOP_GIFT_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5v7.5h14v-7.5M12 8.5V20"/><path d="M12 8.5c-1.6-3.6-6-4-6-1.6 0 1.2 1.6 1.6 6 1.6zM12 8.5c1.6-3.6 6-4 6-1.6 0 1.2-1.6 1.6-6 1.6z"/></svg>';
const shopHolLoading = {};
function shopEnsureHolLang(lang) {
    if (!lang || typeof SHOP_HOLIDAY_TEXT === 'undefined' || SHOP_HOLIDAY_TEXT[lang]) return Promise.resolve(true);
    if (!shopHolLoading[lang]) {
        shopHolLoading[lang] = new Promise(resolve => {
            const s = document.createElement('script');
            s.src = `shop-holidays/${lang}.js?v=3`;
            s.onload = () => resolve(!!SHOP_HOLIDAY_TEXT[lang]);
            s.onerror = () => resolve(false);
            document.head.appendChild(s);
        });
    }
    return shopHolLoading[lang];
}
function shopHolLangText() { return (typeof SHOP_HOLIDAY_TEXT !== 'undefined' && (SHOP_HOLIDAY_TEXT[currentLang] || SHOP_HOLIDAY_TEXT.en)) || { names: {}, items: {} }; }
function shopHolName(id) { const L = shopHolLangText(); return (L.names && L.names[id]) || SHOP_HOLIDAY_TEXT.en.names[id] || id; }
function shopHolItems(id) { const L = shopHolLangText(); return String((L.items && L.items[id]) || SHOP_HOLIDAY_TEXT.en.items[id] || '').split('|').map(s => s.trim()).filter(Boolean); }
function shopHolWhen(date) {
    const today = getLocalDateString();
    const d = new Date(`${today}T12:00:00`);
    d.setDate(d.getDate() + 1);
    if (date === today) return t('shop_when_today');
    if (date === getLocalDateString(d)) return t('shop_when_tomorrow');
    return new Date(`${date}T12:00:00`).toLocaleDateString(currentLang, { weekday: 'short', day: 'numeric', month: 'numeric' });
}
function shopHolKey(id, date) { return `weekwise_shop_hol_${id}_${date}`; }
function shopHolDone(id, date) { try { return localStorage.getItem(shopHolKey(id, date)) === '1'; } catch { return false; } }
function shopHolMarkDone(id, date) { try { localStorage.setItem(shopHolKey(id, date), '1'); } catch {} }
function shopHolList() { return typeof shopHolidaysForCountry === 'function' ? shopHolidaysForCountry(typeof getUserCountry === 'function' ? getUserCountry() : 'il') : []; }
// החג הקרוב, אם הוא בעוד שבועיים לכל היותר ועוד לא טיפלו בו
function shopHolSoon() {
    const h = shopHolList()[0];
    if (!h) return null;
    const days = Math.round((new Date(`${h.date}T12:00:00`) - new Date(`${getLocalDateString()}T12:00:00`)) / 86400000);
    return days <= 14 && !shopHolDone(h.id, h.date) ? h : null;
}
function renderShopHoliday() {
    const box = document.getElementById('shop-holiday');
    if (!box) return;
    if (typeof SHOP_HOLIDAY_TEXT !== 'undefined' && !SHOP_HOLIDAY_TEXT[currentLang]) shopEnsureHolLang(currentLang).then(ok => { if (ok) renderShopHoliday(); });
    const h = shopHolSoon();
    box.classList.toggle('hidden', !h);
    if (!h) { box.innerHTML = ''; return; }
    box.innerHTML = `
        <button type="button" class="shop-hol-open" onclick="openShopHolidayItems('${h.id}', '${h.date}')">
            <span class="shop-hol-icon">${SHOP_GIFT_ICON}</span>
            <span class="shop-hol-text"><b>${shopEsc(shopHolName(h.id))}</b> · ${shopEsc(shopHolWhen(h.date))}<small>${shopEsc(t('shop_hol_btn'))}</small></span>
        </button>
        <button type="button" class="shop-hol-x" onclick="shopHolMarkDone('${h.id}', '${h.date}'); renderShopHoliday()" aria-label="${shopEsc(t('shop_hol_not_now'))}" title="${shopEsc(t('shop_hol_not_now'))}">${SHOP_ICONS.once}</button>`;
}
async function openShopHolidays() {
    await shopEnsureHolLang(currentLang);
    const list = shopHolList();
    shopSheet(`
        <h3>${shopEsc(t('shop_hol_btn'))}</h3>
        <div class="shop-hol-list">${list.map(h => `<button type="button" class="shop-hol-row" onclick="openShopHolidayItems('${h.id}', '${h.date}')"><b>${shopEsc(shopHolName(h.id))}</b><span>${shopEsc(shopHolWhen(h.date))}</span></button>`).join('')}</div>
        <div class="action-buttons-wrap"><button type="button" class="btn-clear-specific" onclick="closeShopSheet()">${shopEsc(t('close_btn'))}</button></div>`);
}
async function openShopHolidayItems(id, date) {
    await shopEnsureHolLang(currentLang);
    const inList = new Set(shopItemsCache.filter(it => !it.is_completed).map(it => shopNorm(it.content)));
    const items = shopHolItems(id);
    const picked = new Set(items.filter(x => !inList.has(shopNorm(x))));
    const body = shopSheet(`
        <h3>${shopEsc(t('shop_hol_items_title').replace('{holiday}', shopHolName(id)))}</h3>
        <div class="shop-pick-list">${items.map((x, i) => {
            const has = inList.has(shopNorm(x));
            return `<button type="button" class="shop-pick${has ? ' is-have' : ' on'}" data-i="${i}" aria-pressed="${has ? 'false' : 'true'}"${has ? ' disabled' : ''}><span class="shop-pick-box" aria-hidden="true">✓</span><span>${shopEsc(x)}</span>${has ? `<small>${shopEsc(t('shop_dup_hint'))}</small>` : ''}</button>`;
        }).join('')}</div>
        <div class="action-buttons-wrap">
            <button type="button" class="btn-primary" data-add></button>
            <button type="button" class="btn-clear-specific" data-back>${shopEsc(t('recipe_back_btn'))}</button>
        </div>`);
    if (!body) return;
    const add = body.querySelector('[data-add]');
    const sync = () => {
        body.querySelectorAll('.shop-pick:not(.is-have)').forEach(b => { const on = picked.has(items[b.dataset.i]); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        add.textContent = t('shop_hol_add').replace('{n}', picked.size.toLocaleString(currentLang));
        add.disabled = !picked.size;
    };
    body.querySelectorAll('.shop-pick:not(.is-have)').forEach(b => b.addEventListener('click', () => { const x = items[b.dataset.i]; picked.has(x) ? picked.delete(x) : picked.add(x); sync(); }));
    body.querySelector('[data-back]').addEventListener('click', openShopHolidays);
    add.addEventListener('click', async () => {
        add.disabled = true;
        const res = await shopAddMany(items.filter(x => picked.has(x)), { source_ref: `holiday:${id}` });
        if (res.error) { add.disabled = false; return; }
        shopHolMarkDone(id, date);
        closeShopSheet();
        await loadCenterItems('general');
        showAppToast(t('shop_hol_added').replace('{n}', res.added.toLocaleString(currentLang)));
    });
    sync();
}
