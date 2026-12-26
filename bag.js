// --- 🎒 התיק שלי (bag.js, נטען אחרי app.js): המחברות, הטבלאות והמשימות במקום אחד - לפי בקשה מפורשת,
// במקום "המחברות שלי" ו"טבלאות" הנפרדים. כל כיס הוא פרויקט (projects: שם, אייקון וצבע) ובו המחברות שלו
// (project_notebooks), הטבלאות (custom_tables.project_id) והמשימות (study_tasks.project_id). כיס נפתח
// כקלסר (#bag-binder): דף אחד עם כל מה שבכיס, וחוצצים צבעוניים בצד למעבר בין הכיסים. טבלה נפתחת במסך
// מלא (#table-view). כרטיס "✓ משימות" קבוע למעלה (חינם לכולם) פותח את מחברת המשימות. בכניסה הראשונה של
// מנוי/ת פרימיום התיק מקבל פעם אחת דוגמאות לבית ולמשפחה - לא בית ספר (bag_examples_seeded) ---

const BAG_POCKET_COLORS = ['#ff4f9a', '#a855f7', '#00b4d8', '#f59e0b', '#10b981', '#ef6c57', '#6366f1', '#84cc16'];
const BAG_FILTERS = [
    { id: 'all', icon: '🎒', key: 'bag_filter_all' },
    { id: 'notebooks', icon: '📓', key: 'bag_filter_notebooks' },
    { id: 'tables', icon: '▦', key: 'bag_filter_tables' },
    { id: 'tasks', icon: CHECK_ICON_SVG, key: 'bag_filter_tasks' },
];
const BAG_PLUS_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14"></path><path d="M5 12h14"></path></svg>';
const BAG_SEARCH_SVG = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg>';
const BAG_CLOSE_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12"></path><path d="M18 6L6 18"></path></svg>';
const BAG_CHEVRON_SVG = '<svg class="bag-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>';
const BAG_CHECK_SVG = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>';
// התיק עצמו: סאצ'ל מזכוכית בגוון של ערכת הנושא (לפי בחירה מפורשת, 2026-10-22: "התיק - 29"), כתמי צבע מאחוריו (קופצים
// בכניסה ובנגיעה), רצועות לבנות ואבזמי זהב. הצבעים - מערכת הנושא (theme.css, .bag-art)
const BAG_ART_SVG = `<svg class="bag-art" viewBox="0 0 300 150" aria-hidden="true">
<defs><linearGradient id="bagGlassBody" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="bag-art-stop-light" stop-opacity=".9"></stop><stop offset="1" class="bag-art-stop-main" stop-opacity=".38"></stop></linearGradient><linearGradient id="bagGlassFlap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="bag-art-stop-light" stop-opacity=".95"></stop><stop offset="1" class="bag-art-stop-main" stop-opacity=".55"></stop></linearGradient></defs>
<g class="bag-art-pop bag-art-pop-1"><circle class="bag-art-gold" cx="122" cy="116" r="22" opacity=".9"></circle></g>
<g class="bag-art-pop bag-art-pop-2"><circle class="bag-art-deep" cx="186" cy="92" r="24" opacity=".7"></circle></g>
<g class="bag-art-pop bag-art-pop-3"><circle cx="150" cy="70" r="14" fill="#ffffff" opacity=".6"></circle></g>
<path d="M134 52C134 34 166 34 166 52" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" opacity=".85"></path>
<rect x="82" y="50" width="136" height="94" rx="10" fill="url(#bagGlassBody)" stroke="#ffffff" stroke-opacity=".9" stroke-width="1.5"></rect>
<path d="M82 58a8 8 0 0 1 8-8h120a8 8 0 0 1 8 8v50a12 12 0 0 1-12 12H94a12 12 0 0 1-12-12z" fill="url(#bagGlassFlap)" stroke="#ffffff" stroke-opacity=".85" stroke-width="1.2"></path>
<rect x="110" y="86" width="12" height="52" rx="2" fill="#ffffff" fill-opacity=".55"></rect><rect x="178" y="86" width="12" height="52" rx="2" fill="#ffffff" fill-opacity=".55"></rect>
<rect class="bag-art-buckle" x="106" y="104" width="20" height="13" rx="2" fill="none" stroke-width="3"></rect><rect class="bag-art-buckle" x="174" y="104" width="20" height="13" rx="2" fill="none" stroke-width="3"></rect>
<path d="M92 62h30" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".8"></path>
</svg>`;

let bagFilter = 'all';
let bagQuery = '';
let bagSearchOpen = false;
let bagBinderPocketId = null;
// הכיס שממנו נפתחה הוספה (מהקלסר או מה-"+" שבכרטיס כיס) - ברירת המחדל בחלונות של טבלה/משימה
let bagPendingPocketId = null;
let bagPageCounts = {};
let bagRowCounts = {};
let bagSeedChecked = false;
let bagSeeding = false;
let bagArtIntro = false;

function bagEsc(s) { return escapeHtmlForReport(s == null ? '' : String(s)); }
function bagNum(n) { return Number(n || 0).toLocaleString(currentLang); }
// "דף אחד" / "4 דפים" לפי חוקי הרבים של השפה (ברוסית/פולנית/צ'כית/אוקראינית יש גם few/many)
function bagPlural(base, n) {
    let cat = 'other';
    try { cat = new Intl.PluralRules(currentLang).select(n); } catch { /* דפדפן ישן - "other" */ }
    const dict = translations[currentLang] || translations.en || {};
    const key = dict[`${base}_${cat}`] !== undefined ? `${base}_${cat}` : `${base}_other`;
    return t(key).replace('{n}', bagNum(n));
}
function bagPocket(id) { return id ? projectsCache.find(p => p.id === id) || null : null; }
function bagPocketLabel(p) { return p ? `${p.icon || '📁'} ${p.title}` : ''; }
// כיס בלי צבע שמור (נוצר לפני התיק) מקבל צבע קבוע לפי המקום שלו
function bagPocketColor(p) {
    if (p && /^#[0-9a-f]{6}$/i.test(p.color || '')) return p.color;
    const idx = Math.max(0, projectsCache.indexOf(p));
    return BAG_POCKET_COLORS[idx % BAG_POCKET_COLORS.length];
}
// טקסט כהה על צבע בהיר (טורקיז, כתום, ירוק, ליים) ולבן על צבע כהה
function bagInkOn(hex) {
    const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '');
    if (!m) return '#fff';
    const [r, g, b] = m.slice(1).map(h => { const c = parseInt(h, 16) / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.33 ? '#1c1c1e' : '#fff';
}
function bagItemsOf(pocketId) {
    return {
        notebooks: allNotebooksCache.filter(n => n.project_id === pocketId),
        tables: customTablesCache.filter(x => x.project_id === pocketId),
        tasks: studyTasksCache.filter(x => x.project_id === pocketId),
    };
}
// טבלאות ומשימות מלפני התיק (בלי כיס)
function bagLooseTables() { return customTablesCache.filter(x => !bagPocket(x.project_id)); }
function bagLooseTasks() { return studyTasksCache.filter(x => !bagPocket(x.project_id)); }
function bagSortTasks(tasks) { return [...tasks.filter(x => !x.is_completed), ...tasks.filter(x => x.is_completed)]; }
// "📓 2 · ▦ 1 · ✓ 2" - סמלים ומספרים, בלי צורות רבים
function bagMetaLine(items) {
    const parts = [];
    if (items.notebooks.length) parts.push(`📓 ${bagNum(items.notebooks.length)}`);
    if (items.tables.length) parts.push(`▦ ${bagNum(items.tables.length)}`);
    const open = items.tasks.filter(x => !x.is_completed).length;
    if (open) parts.push(`✓ ${bagNum(open)}`);
    return parts.join(' · ');
}

// --- כניסה וטעינה ---
function openBag(filter) {
    closeHamburgerMenu();
    bagFilter = BAG_FILTERS.some(f => f.id === filter) ? filter : 'all';
    bagQuery = '';
    bagSearchOpen = false;
    bagArtIntro = true;
    // תיק שכבר צויר בביקור קודם: הכניסה מתנגנת שוב כשהמסך מוצג מחדש
    const art = document.querySelector('#bag-root .bag-art-wrap');
    if (art) { art.classList.remove('wiggle'); art.classList.add('intro'); bagArtIntro = false; }
    switchToTab('notebooks-section');
    renderBag();
    loadNotebooksHome();
}
function openNotebooksSection() { openBag(); }
function openTablesSection() { openBag('tables'); }

async function bagFetchCounts() {
    try { return await supabaseClient.rpc('bag_item_counts'); } catch { return null; }
}
function bagApplyCounts(res) {
    const d = res && !res.error ? res.data : null;
    if (!d || typeof d !== 'object') return;
    bagPageCounts = d.pages && typeof d.pages === 'object' ? d.pages : {};
    bagRowCounts = d.rows && typeof d.rows === 'object' ? d.rows : {};
}

async function loadNotebooksHome() {
    if (!supabaseClient || !currentUserId) return;
    const uid = currentUserId;
    const [projectsRes, notebooksRes, tasksRes, tablesRes, countsRes] = await Promise.all([
        supabaseClient.from('projects').select('*').eq('user_id', uid).order('created_at', { ascending: true }),
        supabaseClient.from('project_notebooks').select('*').eq('user_id', uid).order('created_at', { ascending: true }),
        supabaseClient.from('study_tasks').select('*').eq('user_id', uid).order('created_at', { ascending: false }),
        supabaseClient.from('custom_tables').select('*').eq('user_id', uid).order('sort_order', { ascending: true, nullsFirst: false }).order('created_at', { ascending: true }),
        bagFetchCounts(),
    ]);
    if (uid !== currentUserId) return;
    if (!projectsRes.error) projectsCache = (projectsRes.data || []).slice().sort(nbSortByOrder);
    if (!notebooksRes.error) allNotebooksCache = (notebooksRes.data || []).slice().sort(nbSortByOrder);
    if (!tasksRes.error) studyTasksCache = tasksRes.data || [];
    if (!tablesRes.error) customTablesCache = tablesRes.data || [];
    bagApplyCounts(countsRes);
    renderBag();
    if (await bagMaybeSeedExamples()) await loadNotebooksHome();
}

// --- המסך הראשי של התיק ---
function renderNotebookShelves() { renderBag(); }
function renderBag() {
    bagRenderOverview();
    if (isBagBinderOpen()) renderBagBinder();
    if (isTableViewOpen()) renderTableViewHead();
}

function bagRenderOverview() {
    const root = document.getElementById('bag-root');
    if (!root) return;
    const searchFocused = bagSearchOpen && document.activeElement && document.activeElement.id === 'bag-search-input';
    // התיק המצויר נשאר במקומו בין רינדורים (רק שורת הסיכום מתעדכנת) - אחרת אנימציית הכניסה נקטעת
    // ברינדור השני, אחרי שהנתונים נטענים
    const keepHero = bagSearchOpen ? null : root.querySelector(':scope > .bag-hero');
    [...root.children].forEach(child => { if (child !== keepHero) child.remove(); });
    root.insertBefore(bagBuildHead(), root.firstChild);
    if (keepHero) bagFillTotals(keepHero);
    else root.appendChild(bagSearchOpen ? bagBuildSearch() : bagBuildHero());
    if (isPremiumUser) root.appendChild(bagBuildFilters());
    const content = document.createElement('div');
    content.id = 'bag-content';
    content.className = 'bag-content';
    root.appendChild(content);
    const emptyShown = bagFillContent(content);
    if (bagTourDemoOn) bagTourDemoTarget();
    if (isPremiumUser && !bagQuery.trim() && !emptyShown) {
        const add = document.createElement('button');
        add.type = 'button';
        add.className = 'bag-new-pocket';
        add.textContent = t('nb_add_shelf_btn');
        add.onclick = () => openAddShelfModal();
        root.appendChild(add);
    }
    if (searchFocused) document.getElementById('bag-search-input')?.focus();
}

function bagBuildHead() {
    const head = document.createElement('div');
    head.className = 'bag-head';
    head.innerHTML = `<h2 class="bag-title">${bagEsc(t('study_title'))}</h2>`;
    const actions = document.createElement('div');
    actions.className = 'bag-head-actions';
    if (isPremiumUser) {
        const search = document.createElement('button');
        search.type = 'button';
        search.className = 'gv-icon-btn bag-search-btn' + (bagSearchOpen ? ' active' : '');
        search.innerHTML = BAG_SEARCH_SVG;
        search.title = t('bag_search_title');
        search.setAttribute('aria-label', search.title);
        search.setAttribute('aria-pressed', bagSearchOpen ? 'true' : 'false');
        search.onclick = () => bagToggleSearch();
        actions.appendChild(search);
    }
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'bag-add-btn';
    add.innerHTML = BAG_PLUS_SVG;
    add.title = t('bag_new_title');
    add.setAttribute('aria-label', add.title);
    add.onclick = () => openBagAddMenu(null);
    actions.appendChild(add);
    head.appendChild(actions);
    return head;
}

function bagToggleSearch(force) {
    bagSearchOpen = typeof force === 'boolean' ? force : !bagSearchOpen;
    if (!bagSearchOpen) bagQuery = '';
    bagRenderOverview();
    if (bagSearchOpen) setTimeout(() => document.getElementById('bag-search-input')?.focus(), 30);
}
function bagBuildSearch() {
    const label = document.createElement('label');
    label.className = 'glib-search bag-search';
    label.innerHTML = BAG_SEARCH_SVG;
    const input = document.createElement('input');
    input.type = 'text';
    input.id = 'bag-search-input';
    input.inputMode = 'search';
    input.autocomplete = 'off';
    input.placeholder = t('bag_search_placeholder');
    input.value = bagQuery;
    input.setAttribute('enterkeyhint', 'search');
    // רק התוצאות מתרעננות - לא כל המסך, כדי שהמקלדת לא תיסגר בזמן ההקלדה
    input.oninput = () => { bagQuery = input.value; const content = document.getElementById('bag-content'); if (content) bagFillContent(content); };
    input.onkeydown = e => { if (e.key === 'Escape') bagToggleSearch(false); };
    label.appendChild(input);
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'bag-search-close';
    close.innerHTML = BAG_CLOSE_SVG;
    close.setAttribute('aria-label', t('close_btn'));
    close.onclick = e => { e.preventDefault(); bagToggleSearch(false); };
    label.appendChild(close);
    return label;
}

function bagBuildHero() {
    const hero = document.createElement('div');
    hero.className = 'bag-hero';
    const art = document.createElement('div');
    art.className = 'bag-art-wrap' + (bagArtIntro ? ' intro' : '');
    bagArtIntro = false;
    art.innerHTML = BAG_ART_SVG;
    // נגיעה בתיק - הוא מקפץ והדברים שבתוכו קופצים החוצה לרגע
    art.onclick = () => { art.classList.remove('intro', 'wiggle'); void art.offsetWidth; art.classList.add('wiggle'); };
    hero.appendChild(art);
    bagFillTotals(hero);
    return hero;
}
// "🗂️ 4 · 📓 5 · ▦ 3 · ✓ 2" מתחת לתיק
function bagFillTotals(hero) {
    const parts = [];
    if (isPremiumUser) {
        if (projectsCache.length) parts.push(`🗂️ ${bagNum(projectsCache.length)}`);
        if (allNotebooksCache.length) parts.push(`📓 ${bagNum(allNotebooksCache.length)}`);
        if (customTablesCache.length) parts.push(`▦ ${bagNum(customTablesCache.length)}`);
        const open = studyTasksCache.filter(x => !x.is_completed).length;
        if (open) parts.push(`✓ ${bagNum(open)}`);
    }
    let line = hero.querySelector('.bag-totals');
    if (!parts.length) { if (line) line.remove(); return; }
    if (!line) { line = document.createElement('p'); line.className = 'bag-totals'; hero.appendChild(line); }
    line.textContent = parts.join(' · ');
}

function bagBuildFilters() {
    const wrap = document.createElement('div');
    wrap.className = 'bag-filters';
    wrap.setAttribute('role', 'tablist');
    BAG_FILTERS.forEach(f => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'bag-filter' + (bagFilter === f.id ? ' active' : '');
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', bagFilter === f.id ? 'true' : 'false');
        b.innerHTML = `<span class="bag-filter-icon" aria-hidden="true">${f.icon}</span><span class="bag-filter-label">${bagEsc(t(f.key))}</span>`;
        b.onclick = () => { if (bagFilter === f.id) return; bagFilter = f.id; bagRenderOverview(); };
        wrap.appendChild(b);
    });
    return wrap;
}

// ממלא את רשימת הכיסים לפי המסנן והחיפוש. מחזיר true כשמוצג מצב "התיק ריק" (ואז בלי כפתור "כיס חדש" כפול)
function bagFillContent(content) {
    content.innerHTML = '';
    if (bagSeeding) content.appendChild(bagBuildSeedingCard());
    if (!isPremiumUser) {
        content.appendChild(bagBuildTasksCard());
        content.appendChild(bagBuildPremiumCard());
        return false;
    }
    const q = bagQuery.trim().toLowerCase();
    const has = s => String(s || '').toLowerCase().includes(q);
    if (bagFilter === 'tasks') { bagFillTasks(content, q, has); return false; }
    if (bagFilter === 'all' && !q) content.appendChild(bagBuildTasksCard());
    if (bagFilter === 'all' && !q && typeof hasNewMe !== 'undefined' && hasNewMe) content.appendChild(bagBuildNmPhotosCard());
    const filtered = bagFilter !== 'all' || !!q;
    let shown = 0;
    projectsCache.forEach(p => {
        const items = bagItemsOf(p.id);
        const whole = !q || has(p.title);
        let nbs = bagFilter === 'tables' ? [] : items.notebooks;
        let tbs = bagFilter === 'notebooks' ? [] : items.tables;
        let tasks = [];
        if (!whole) {
            nbs = nbs.filter(n => has(n.title));
            tbs = tbs.filter(x => has(x.name));
            if (bagFilter === 'all') tasks = items.tasks.filter(x => has(x.title));
        }
        if (filtered && !nbs.length && !tbs.length && !tasks.length && !(q && whole)) return;
        content.appendChild(bagBuildPocketCard(p, nbs, tbs, tasks, { addSlot: !q, emptyHint: !filtered }));
        shown++;
    });
    if (bagFilter !== 'notebooks') {
        const loose = bagLooseTables().filter(x => !q || has(x.name));
        if (loose.length) { content.appendChild(bagBuildLooseCard(loose)); shown++; }
    }
    if (q && bagFilter === 'all') {
        const looseTasks = bagLooseTasks().filter(x => has(x.title));
        if (looseTasks.length) { content.appendChild(bagBuildTaskGroup(null, bagSortTasks(looseTasks))); shown++; }
    }
    if (shown) return false;
    if (q) { content.appendChild(bagBuildEmpty('search')); return false; }
    content.appendChild(bagBuildEmpty(bagFilter));
    return bagFilter === 'all';
}

function bagBuildPocketCard(p, nbs, tbs, tasks, opts = {}) {
    const card = document.createElement('section');
    card.className = 'bag-pocket';
    card.style.setProperty('--pocket', bagPocketColor(p));
    card.dataset.pocketId = p.id;
    const head = document.createElement('button');
    head.type = 'button';
    head.className = 'bag-pocket-head';
    const meta = bagMetaLine(bagItemsOf(p.id));
    head.innerHTML = `<span class="bag-pocket-icon" aria-hidden="true">${bagEsc(p.icon || '📁')}</span><span class="bag-pocket-name">${bagEsc(p.title)}</span>${meta ? `<span class="bag-pocket-meta">${bagEsc(meta)}</span>` : ''}${BAG_CHEVRON_SVG}`;
    head.setAttribute('aria-label', t('bag_open_pocket').replace('{name}', p.title));
    head.onclick = () => openBagBinder(p.id);
    card.appendChild(head);
    if (nbs.length || tbs.length || opts.addSlot) {
        const row = document.createElement('div');
        row.className = 'bag-pocket-row';
        nbs.forEach(n => row.appendChild(buildNotebookCover(n)));
        tbs.forEach(x => row.appendChild(bagBuildTableCard(x)));
        if (opts.addSlot) row.appendChild(bagBuildAddSlot(p.id));
        if (!nbs.length && !tbs.length && opts.emptyHint) row.insertAdjacentHTML('beforeend', `<span class="bag-pocket-empty">${bagEsc(t('bag_pocket_empty'))}</span>`);
        // בלי חיפוש כל המחברות של הכיס כאן - אפשר לסדר אותן
        if (opts.addSlot && nbs.length > 1) bagInitNotebookReorder(row, '.nb-cover');
        card.appendChild(row);
    }
    if (tasks.length) card.appendChild(bagBuildTaskList(bagSortTasks(tasks)));
    return card;
}

// 📸 תמונות ההתקדמות של NOT10 Nourish+ - כיס משלהן בתיק, רק למי שיש לו Nourish+ ורק לתמונות (בקשתה 2026-12-25).
// התמונות עצמן נטענות מ-Nourish+ (nmBagPhotosFill ב-new-me.js); נגיעה פותחת את מסך התמונות
function bagBuildNmPhotosCard() {
    const card = document.createElement('section');
    card.className = 'bag-pocket bag-nm-photos';
    const head = document.createElement('button');
    head.type = 'button';
    head.className = 'bag-pocket-head';
    head.innerHTML = `<span class="bag-pocket-icon" aria-hidden="true">📸</span><span class="bag-pocket-name">${bagEsc(t('nm_tile_photos'))}</span>${BAG_CHEVRON_SVG}`;
    head.onclick = () => openNewMe('photos');
    card.appendChild(head);
    const row = document.createElement('div');
    row.className = 'bag-pocket-row bag-nm-photos-row';
    card.appendChild(row);
    if (typeof nourishCall === 'function') nourishCall('nmBagPhotosFill', row);
    return card;
}

function bagBuildTableCard(tb) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bag-table-card';
    btn.dataset.tableId = tb.id;
    const rows = bagRowCounts[tb.id];
    btn.innerHTML = `<span class="bag-table-card-name"><span class="bag-table-card-icon" aria-hidden="true">${tableIconHtml(tb.icon)}</span>${bagEsc(tb.name)}</span><span class="bag-table-card-lines" aria-hidden="true"><i></i><i></i><i></i></span>${rows != null ? `<span class="bag-table-card-foot" aria-hidden="true">▤ ${bagNum(rows)}</span>` : ''}`;
    btn.title = tb.name;
    btn.setAttribute('aria-label', rows != null ? `${tb.name} · ${bagPlural('bag_rows', rows)}` : tb.name);
    btn.onclick = () => openTableView(tb.id);
    return btn;
}

// "+" בסוף שורת הכיס: במסנן מחברות - מחברת חדשה, במסנן טבלאות - טבלה חדשה, ובשאר - תפריט ההוספה
function bagBuildAddSlot(pocketId) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bag-add-slot';
    btn.innerHTML = BAG_PLUS_SVG;
    const label = bagFilter === 'notebooks' ? t('notebooks_add_item_title') : bagFilter === 'tables' ? t('table_add_modal_title') : t('bag_add_in').replace('{name}', bagPocketLabel(bagPocket(pocketId)));
    btn.title = label;
    btn.setAttribute('aria-label', label);
    btn.onclick = () => {
        if (bagFilter === 'notebooks') { bagPendingPocketId = pocketId; openNotebookCoverModal(null, pocketId); }
        else if (bagFilter === 'tables') { bagPendingPocketId = pocketId; openAddTableModal(); }
        else openBagAddMenu(pocketId);
    };
    return btn;
}

function bagBuildLooseCard(tables) {
    const card = document.createElement('section');
    card.className = 'bag-pocket is-loose';
    card.innerHTML = `<div class="bag-pocket-head is-static"><span class="bag-pocket-icon" aria-hidden="true">📂</span><span class="bag-pocket-name">${bagEsc(t('bag_loose_title'))}</span></div>`;
    const row = document.createElement('div');
    row.className = 'bag-pocket-row';
    tables.forEach(x => row.appendChild(bagBuildTableCard(x)));
    card.appendChild(row);
    return card;
}

// כרטיס המשימות הקבוע (פתק צהוב): שתי המשימות הפתוחות הבאות + מספר הפתוחות; פותח את מחברת המשימות
function bagBuildTasksCard() {
    const open = studyTasksCache.filter(x => !x.is_completed);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bag-tasks-card';
    const lines = open.length
        ? open.slice(0, 2).map(x => `<span class="bag-tasks-line">${bagEsc(x.title)}</span>`).join('')
        : `<span class="bag-tasks-line is-calm">${bagEsc(t(studyTasksCache.length ? 'bag_tasks_all_done' : 'bag_empty_tasks'))}</span>`;
    btn.innerHTML = `<span class="bag-tasks-icon" aria-hidden="true">${CHECK_ICON_SVG}</span><span class="bag-tasks-body"><span class="bag-tasks-title">${bagEsc(t('nb_tasks_notebook_title'))}</span>${lines}</span>${open.length ? `<span class="bag-tasks-count">${bagNum(open.length)}</span>` : ''}${BAG_CHEVRON_SVG}`;
    btn.onclick = () => openTasksNotebook();
    return btn;
}

function bagFillTasks(content, q, has) {
    const groups = [{ pocket: null, tasks: bagLooseTasks() }, ...projectsCache.map(p => ({ pocket: p, tasks: studyTasksCache.filter(x => x.project_id === p.id) }))];
    let shown = 0;
    groups.forEach(g => {
        const whole = !q || (g.pocket && has(g.pocket.title));
        const tasks = whole ? g.tasks : g.tasks.filter(x => has(x.title));
        if (!tasks.length) return;
        content.appendChild(bagBuildTaskGroup(g.pocket, bagSortTasks(tasks)));
        shown++;
    });
    if (!shown) content.appendChild(bagBuildEmpty(q ? 'search' : 'tasks'));
}

function bagBuildTaskGroup(pocket, tasks) {
    const card = document.createElement('section');
    card.className = 'bag-pocket bag-task-group' + (pocket ? '' : ' is-general');
    if (pocket) card.style.setProperty('--pocket', bagPocketColor(pocket));
    const head = document.createElement('button');
    head.type = 'button';
    head.className = 'bag-pocket-head';
    head.innerHTML = pocket
        ? `<span class="bag-pocket-icon" aria-hidden="true">${bagEsc(pocket.icon || '📁')}</span><span class="bag-pocket-name">${bagEsc(pocket.title)}</span>${BAG_CHEVRON_SVG}`
        : `<span class="bag-pocket-name">${bagEsc(t('bag_tasks_general'))}</span>${BAG_CHEVRON_SVG}`;
    head.onclick = () => (pocket ? openBagBinder(pocket.id) : openTasksNotebook());
    card.appendChild(head);
    card.appendChild(bagBuildTaskList(tasks));
    return card;
}

function bagBuildTaskList(tasks) {
    const ul = document.createElement('ul');
    ul.className = 'bag-task-list';
    tasks.forEach(x => ul.appendChild(bagBuildTaskRow(x)));
    return ul;
}
function bagBuildTaskRow(x) {
    const li = document.createElement('li');
    li.className = 'bag-task' + (x.is_completed ? ' is-done' : '');
    li.dataset.taskId = x.id;
    const check = document.createElement('button');
    check.type = 'button';
    check.className = 'bag-task-check';
    check.setAttribute('aria-pressed', x.is_completed ? 'true' : 'false');
    check.setAttribute('aria-label', x.title);
    check.innerHTML = `<span class="bag-task-box" aria-hidden="true">${x.is_completed ? BAG_CHECK_SVG : ''}</span>`;
    check.onclick = () => bagToggleTask(x.id);
    const title = document.createElement('button');
    title.type = 'button';
    title.className = 'bag-task-title';
    title.textContent = x.title;
    title.onclick = () => openEditStudyItemModal(x.id);
    li.append(check, title);
    if (!x.is_completed) li.appendChild(bagBuildTodayBtn(x));
    return li;
}
// ☀️ "להיום" ליד כל משימה פתוחה (לפי בקשה מפורשת, 2026-10-21: "כן אפשר"): המשימה נכנסת ל"היום שלי" של היום. מה שכבר שם
// היום נבדק בחשבון (שורות note_task של היום) - כך שהכפתור לא מוסיף פעמיים גם ממכשיר אחר, וחוזר אם מחקו אותה מ"היום שלי"
const BAG_SUN_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"></path></svg>';
let bagTodayTitles = null;          // { day, at, set } - הכותרות שכבר ב"היום שלי" היום (מהחשבון)
let bagTodayLoading = null;
const bagTodayPending = new Set();  // נשמרות עכשיו (בין הלחיצה לתשובה מהשרת)
const bagTodayAddedAt = new Map();  // כותרת → מתי נוספה כאן (בדיקה שיצאה לפני ההוספה לא מוחקת אותה)
function bagTodayTitle(x) { return String((x && x.title) || '').trim(); }
function bagTodayHas(x) {
    const title = bagTodayTitle(x);
    if (bagTodayPending.has(title)) return true;
    return !!(bagTodayTitles && bagTodayTitles.day === getLocalDateString() && bagTodayTitles.set.has(title));
}
function bagTodayRefresh(force) {
    if (!supabaseClient || !currentUserId) return Promise.resolve();
    const day = getLocalDateString();
    if (!force && bagTodayTitles && bagTodayTitles.day === day && Date.now() - bagTodayTitles.at < 30000) return Promise.resolve();
    if (bagTodayLoading) return bagTodayLoading;
    const startedAt = Date.now();
    bagTodayLoading = Promise.resolve(supabaseClient.from('calendar_events').select('event_title').eq('user_id', currentUserId).eq('event_date', day).eq('source', 'note_task'))
        .then(res => {
            if (res && !res.error) {
                const set = new Set((res.data || []).map(r => String(r.event_title || '').trim()));
                bagTodayAddedAt.forEach((at, title) => { if (at >= startedAt) set.add(title); });
                bagTodayTitles = { day, at: Date.now(), set };
            }
            bagRepaintTodayBtns();
        })
        .catch(() => {})
        .finally(() => { bagTodayLoading = null; });
    return bagTodayLoading;
}
// כל העותקים של הכפתור (סקירה / תוך מחברת) - כולם מתעדכנים יחד
function bagRepaintTodayBtns() {
    document.querySelectorAll('.bag-task-today[data-id]').forEach(b => {
        const x = studyTasksCache.find(s => String(s.id) === b.dataset.id);
        if (x) bagPaintTodayBtn(b, bagTodayHas(x));
    });
}
function bagPaintTodayBtn(btn, on) {
    btn.classList.toggle('is-on', on);
    btn.disabled = on;
    btn.innerHTML = on ? `${BAG_CHECK_SVG}<span>${bagEsc(t('bag_task_today_on'))}</span>` : `${BAG_SUN_SVG}<span>${bagEsc(t('bag_task_today'))}</span>`;
    btn.setAttribute('aria-label', t(on ? 'bag_task_today_on' : 'bag_task_today_aria'));
}
function bagBuildTodayBtn(x) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bag-task-today';
    btn.dataset.id = String(x.id);
    bagPaintTodayBtn(btn, bagTodayHas(x));
    btn.onclick = () => bagTaskToToday(x, btn);
    bagTodayRefresh();
    return btn;
}
async function bagTaskToToday(x, btn) {
    if (!supabaseClient || !currentUserId || bagTodayHas(x)) return;
    const title = bagTodayTitle(x);
    const day = getLocalDateString();
    bagTodayPending.add(title);
    bagPaintTodayBtn(btn, true);
    bagRepaintTodayBtns();
    // אולי כבר נוסף היום ממכשיר אחר - אז לא מוסיפים שוב
    const had = await supabaseClient.from('calendar_events').select('id').eq('user_id', currentUserId).eq('event_date', day).eq('source', 'note_task').eq('event_title', x.title).limit(1);
    let error = had && had.error;
    if (!error && !(had.data && had.data.length)) {
        // source: 'note_task' - כמו פתק שעובר להיום: מופיע ב"היום שלי" ובלוח החודשי (ערך שכבר מותר ב-CHECK של הטבלה)
        ({ error } = await supabaseClient.from('calendar_events').insert({ username: currentUsername, user_id: currentUserId, event_title: x.title, event_date: day, source: 'note_task' }));
    }
    bagTodayPending.delete(title);
    if (error) {
        bagPaintTodayBtn(btn, false);
        bagRepaintTodayBtns();
        showAppToast(t('error_adding_item') + error.message, 'error');
        return;
    }
    if (!bagTodayTitles || bagTodayTitles.day !== day) bagTodayTitles = { day, at: Date.now(), set: new Set() };
    bagTodayTitles.set.add(title);
    bagTodayAddedAt.set(title, Date.now());
    bagRepaintTodayBtns();
    showAppToast(t('bag_task_today_toast'));
    if (typeof loadTodayTasks === 'function') loadTodayTasks();
    if (typeof loadMonthlyCalendarGrid === 'function') loadMonthlyCalendarGrid();
}
async function bagToggleTask(id) {
    const item = studyTasksCache.find(x => x.id === id);
    if (!item) return;
    const was = item.is_completed;
    item.is_completed = !was;
    renderBag();
    await toggleStudyTaskStatus(id, was);
}

function bagBuildEmpty(kind) {
    const box = document.createElement('div');
    box.className = 'bag-empty';
    if (kind === 'search') {
        box.textContent = t('bag_no_results').replace('{q}', bagQuery.trim());
        return box;
    }
    const conf = {
        all: { title: 'bag_empty_title', text: 'bag_empty_text', actions: [['', 'nb_add_shelf_btn', () => openAddShelfModal()]] },
        notebooks: { title: 'bag_empty_notebooks', actions: [['', 'nb_add_notebook_btn', () => openNotebookCoverModal()]] },
        tables: { title: 'bag_empty_tables', actions: [['▦', 'bag_add_table', () => { bagPendingPocketId = null; openAddTableModal(); }], ['🧠', 'bag_add_table_ai', () => { bagPendingPocketId = null; openAiBrainModal('table'); }]] },
        tasks: { title: 'bag_empty_tasks', actions: [['✓', 'bag_add_task', () => { bagPendingPocketId = null; openAddStudyItemModal(); }]] },
    }[kind] || { title: 'bag_empty_title', actions: [] };
    box.innerHTML = `<p class="bag-empty-title">${bagEsc(t(conf.title))}</p>${conf.text ? `<p class="bag-empty-text">${bagEsc(t(conf.text))}</p>` : ''}`;
    const row = document.createElement('div');
    row.className = 'bag-empty-actions';
    conf.actions.forEach(([icon, key, run]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'bag-chip-btn';
        b.textContent = icon ? `${icon} ${t(key)}` : t(key);
        b.onclick = run;
        row.appendChild(b);
    });
    if (conf.actions.length) box.appendChild(row);
    return box;
}

function bagBuildSeedingCard() {
    const box = document.createElement('div');
    box.className = 'bag-seeding';
    box.innerHTML = `<span class="bag-seeding-dot" aria-hidden="true"></span><span>${bagEsc(t('bag_seeding'))}</span>`;
    return box;
}

// למי שאינו/ה פרימיום: כרטיס המשימות פתוח לכולם, ומתחתיו הזמנה לכיסים, מחברות וטבלאות
// 🎒 התיק לדוגמה בסיור (בחירתה 2026-12-26: "תיק לדוגמה, רק לצפייה"; "שזה יראה מה זה יכול להיות"): כשהתיק ריק, או
// בלי פרימיום - ארבעת הכיסים של הדוגמאות (הבית, המשפחה, רעיונות, טיולים) עם המחברות והטבלאות שלהם, באותו מראה של
// התיק. רק לצפייה: אי אפשר לגעת, שום דבר לא נשמר, והכול נעלם כשעוברים לשלב בלי התיק או סוגרים את הסיור (ndStep)
function bagTourDemoNeeded() { return !isPremiumUser || !projectsCache.length; }
function bagTourDemoBuild() {
    const wrap = document.createElement('div');
    wrap.className = 'bag-demo';
    wrap.inert = true;
    wrap.setAttribute('aria-hidden', 'true');
    wrap.insertAdjacentHTML('beforeend', `<span class="bag-demo-tag">${bagEsc(t('dj_demo_tag'))}</span>`);
    BAG_EXAMPLES.forEach((ex, i) => {
        const p = { id: `bag-demo-${ex.key}`, title: t(`bag_ex_${ex.key}`), icon: ex.icon, color: ex.color };
        // עד 3 דברים בכיס - שכולם ייראו בשורה בלי לגלול (בדוגמה אי אפשר לגלול)
        const nbs = (ex.notebooks || []).slice(0, 2).map((nb, j) => ({ id: `bag-demo-nb-${i}-${j}`, title: t(`bag_ex_nb_${nb.key}`), cover_color: nb.color, cover_pattern: nb.pattern, cover_emoji: nb.emoji }));
        const tbs = (ex.tables || []).slice(0, 3 - nbs.length).map((tb, j) => ({ id: `bag-demo-tb-${i}-${j}`, name: t(`bag_ex_tb_${tb.key}`), icon: tb.icon }));
        const card = bagBuildPocketCard(p, nbs, tbs, [], {});
        card.querySelectorAll('button').forEach(b => { b.tabIndex = -1; b.onclick = null; });
        wrap.appendChild(card);
    });
    return wrap;
}
// מה שהשלב מצביע עליו: התיק לדוגמה (כשצריך), או התיק האמיתי. bagTourDemoOn - כדי שגם ציור מחדש של התיק באמצע
// השלב (הנתונים הגיעו) ישאיר את הדוגמה במקום
let bagTourDemoOn = false;
function bagTourDemoTarget() {
    bagTourDemoOn = true;
    const content = document.getElementById('bag-content');
    if (!content) return null;
    if (bagTourDemoNeeded()) {
        if (!content.querySelector(':scope > .bag-demo')) content.insertBefore(bagTourDemoBuild(), content.firstChild);
        content.classList.add('has-bag-demo');
        return content.querySelector(':scope > .bag-demo');
    }
    return content;
}
function bagTourDemoClear() {
    bagTourDemoOn = false;
    const content = document.getElementById('bag-content');
    if (!content || !content.classList.contains('has-bag-demo')) return;
    content.classList.remove('has-bag-demo');
    content.querySelectorAll(':scope > .bag-demo').forEach(x => x.remove());
}

function bagBuildPremiumCard() {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'nb-premium-card';
    card.innerHTML = `<span class="nb-premium-covers" aria-hidden="true"><span style="--nb-color:#ef8a80"></span><span style="--nb-color:#8ab4f8"></span><span style="--nb-color:#f3d36b"></span></span>
        <span class="nb-premium-text"><b>${bagEsc(t('nb_premium_title'))}</b><span>${bagEsc(t('nb_premium_text'))}</span></span>
        <span class="nb-premium-badge">⭐ ${bagEsc(t('home_premium_badge_label'))}</span>`;
    card.onclick = () => openPremiumUpgradeModal();
    return card;
}

// --- הקלסר: כיס פתוח. הטבעות בצד ה-start של הדף, החוצצים בצד ה-end ---
function isBagBinderOpen() {
    const view = document.getElementById('bag-binder');
    return !!(view && view.classList.contains('open'));
}
function bagSyncWrapper() {
    const wrapper = document.querySelector('.phone-wrapper');
    if (wrapper) wrapper.classList.toggle('bag-open', isBagBinderOpen() || isTableViewOpen());
}

function openBagBinder(pocketId) {
    if (!isPremiumUser) { openPremiumUpgradeModal(); return; }
    const view = document.getElementById('bag-binder');
    if (!view || !bagPocket(pocketId)) return;
    const switching = isBagBinderOpen() && bagBinderPocketId !== pocketId;
    bagBinderPocketId = pocketId;
    view.classList.add('open');
    view.setAttribute('aria-hidden', 'false');
    bagSyncWrapper();
    renderBagBinder({ fresh: true });
    const scroll = document.getElementById('bag-binder-scroll');
    if (scroll) scroll.scrollTop = 0;
    const sheet = document.getElementById('bag-binder-sheet');
    if (switching && sheet) { sheet.classList.remove('is-turning'); void sheet.offsetWidth; sheet.classList.add('is-turning'); }
}
function closeBagBinder() {
    const view = document.getElementById('bag-binder');
    if (view) { view.classList.remove('open'); view.setAttribute('aria-hidden', 'true'); }
    bagBinderPocketId = null;
    bagPendingPocketId = null;
    bagSyncWrapper();
    bagRenderOverview();
}

function renderBagBinder(opts = {}) {
    const view = document.getElementById('bag-binder');
    if (!view) return;
    const p = bagPocket(bagBinderPocketId);
    // הכיס נמחק (מחלון העריכה או ממכשיר אחר) - חוזרים לתיק
    if (!p) { closeBagBinder(); return; }
    const color = bagPocketColor(p);
    view.style.setProperty('--pocket', color);
    view.style.setProperty('--pocket-ink', bagInkOn(color));
    const crumb = document.getElementById('bag-binder-crumb');
    if (crumb) crumb.innerHTML = `<span class="bag-crumb-root">${bagEsc(t('study_title'))}</span><span class="bag-crumb-sep" aria-hidden="true">›</span><span class="bag-crumb-name"><span aria-hidden="true">${bagEsc(p.icon || '📁')}</span> ${bagEsc(p.title)}</span>`;
    const scroll = document.getElementById('bag-binder-scroll');
    if (scroll) {
        const keep = opts.fresh ? null : bagBinderInputState();
        const top = scroll.scrollTop;
        scroll.innerHTML = '';
        const items = bagItemsOf(p.id);
        const title = document.createElement('div');
        title.className = 'bag-page-title';
        title.innerHTML = `<span class="bag-page-mark" aria-hidden="true"></span><h3 class="bag-page-name"><span aria-hidden="true">${bagEsc(p.icon || '📁')}</span> ${bagEsc(p.title)}</h3>`;
        const edit = document.createElement('button');
        edit.type = 'button';
        edit.className = 'bag-page-edit';
        edit.innerHTML = EDIT_ICON_SVG;
        edit.title = t('nb_shelf_edit_title');
        edit.setAttribute('aria-label', edit.title);
        edit.onclick = () => openEditProjectModal(p.id);
        title.appendChild(edit);
        scroll.appendChild(title);
        const meta = bagMetaLine(items);
        scroll.insertAdjacentHTML('beforeend', `<p class="bag-page-meta${meta ? '' : ' hidden'}">${bagEsc(meta)}</p>`);
        if (items.notebooks.length || items.tables.length) {
            const list = document.createElement('div');
            list.className = 'bag-page-items';
            items.notebooks.forEach(n => list.appendChild(bagBuildNotebookRow(n)));
            items.tables.forEach(x => list.appendChild(bagBuildTableRow(x)));
            if (items.notebooks.length > 1) bagInitNotebookReorder(list, '.bag-item[data-notebook-id]', true, scroll);
            scroll.appendChild(list);
        } else {
            scroll.appendChild(bagBuildBinderEmpty(p.id));
        }
        scroll.appendChild(bagBuildBinderTasks(p.id, items.tasks));
        bagBinderInputRestore(keep);
        if (!opts.fresh) scroll.scrollTop = top;
    }
    renderBagBinderTabs();
}

// ↔️ סדר המחברות בכיס: לחיצה ארוכה על מחברת פותחת מצב סידור (גוררים או נוגעים כדי לערוך, עד "סיום"; בעכבר אפשר גם פשוט
// לגרור), בתיק ובכיס הפתוח. הסדר נשמר במחברות עצמן
// (sort_order) - אותו סדר בכל המכשירים (בקשתה 2026-12-13: "בתיק שלי שיהיה אפשר לסדר מחברות, גם להזיז אותן מי יהיה ראשון")
function bagInitNotebookReorder(row, sel, vertical, scroller) {
    if (typeof lpReorderInit !== 'function') return;
    row.classList.add('bag-nb-reorder');
    lpReorderInit(row, { sel, vertical: !!vertical, scroller, follow: true, arrange: { onTap: el => openEditNotebookModal(el.dataset.notebookId) }, onEnd: () => bagSaveNotebookOrder([...row.querySelectorAll(sel)].map(el => el.dataset.notebookId)) });
}
async function bagSaveNotebookOrder(ids) {
    if (!supabaseClient || !currentUserId || !ids.length) return;
    const updates = [];
    ids.forEach((id, i) => {
        const n = allNotebooksCache.find(x => x.id === id);
        if (!n) return;
        const patch = {};
        if (n.sort_order !== (i + 1) * 10) patch.sort_order = (i + 1) * 10;
        // מחברת בלי צבע שמור מקבלת צבע לפי המקום שלה בארון - שומרים אותו, שלא יתחלף כשהיא זזה
        if (!n.cover_color) patch.cover_color = nbCoverColor(n);
        if (!Object.keys(patch).length) return;
        updates.push([n, patch]);
    });
    updates.forEach(([n, patch]) => Object.assign(n, patch));
    allNotebooksCache.sort(nbSortByOrder);
    if (!updates.length) return;
    const res = await Promise.all(updates.map(([n, patch]) => supabaseClient.from('project_notebooks').update(patch).eq('id', n.id).eq('user_id', currentUserId)));
    if (res.some(r => r.error)) showAppToast(t('nm_save_error'), 'error');
}

function bagBuildNotebookRow(n) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bag-item';
    btn.dataset.notebookId = n.id;
    const pages = bagPageCounts[n.id];
    const meta = [t('bag_add_notebook'), pages != null ? bagPlural('bag_pages', pages) : null].filter(Boolean).join(' · ');
    btn.innerHTML = `<span class="bag-item-cover nb-pat-${nbCoverPattern(n)}" style="--nb-color:${bagEsc(nbCoverColor(n))}" aria-hidden="true">${bagEsc(n.cover_emoji || '📓')}</span><span class="bag-item-text"><span class="bag-item-name">${bagEsc(n.title)}</span><span class="bag-item-meta">${bagEsc(meta)}</span></span>${n.bookmark_page_id ? '<span class="bag-item-mark" aria-hidden="true">🔖</span>' : ''}${BAG_CHEVRON_SVG}`;
    btn.onclick = () => openNotebookView(n.id);
    return btn;
}
function bagBuildTableRow(x) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bag-item';
    btn.dataset.tableId = x.id;
    const rows = bagRowCounts[x.id];
    const meta = [t('bag_add_table'), rows != null ? bagPlural('bag_rows', rows) : null].filter(Boolean).join(' · ');
    btn.innerHTML = `<span class="bag-item-cover is-table" aria-hidden="true">${tableIconHtml(x.icon)}</span><span class="bag-item-text"><span class="bag-item-name">${bagEsc(x.name)}</span><span class="bag-item-meta">${bagEsc(meta)}</span></span>${BAG_CHEVRON_SVG}`;
    btn.onclick = () => openTableView(x.id);
    return btn;
}

function bagBuildBinderEmpty(pocketId) {
    const box = document.createElement('div');
    box.className = 'bag-page-empty';
    box.innerHTML = `<p>${bagEsc(t('bag_page_empty'))}</p>`;
    const chips = document.createElement('div');
    chips.className = 'bag-page-empty-chips';
    [
        ['📓', 'bag_add_notebook', () => openNotebookCoverModal(null, pocketId)],
        ['▦', 'bag_add_table', () => { bagPendingPocketId = pocketId; openAddTableModal(); }],
        ['🧠', 'bag_add_table_ai', () => { bagPendingPocketId = pocketId; openAiBrainModal('table'); }],
    ].forEach(([icon, key, run]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'bag-paper-chip';
        b.textContent = `${icon} ${t(key)}`;
        b.onclick = run;
        chips.appendChild(b);
    });
    box.appendChild(chips);
    return box;
}

// המשימות של הכיס - פתק צהוב בתחתית הדף, עם שורת הוספה מהירה
function bagBuildBinderTasks(pocketId, tasks) {
    const box = document.createElement('div');
    box.className = 'bag-page-tasks';
    box.innerHTML = `<div class="bag-page-tasks-head"><span aria-hidden="true">${CHECK_ICON_SVG}</span> ${bagEsc(t('nb_tasks_notebook_title'))}</div>`;
    if (tasks.length) box.appendChild(bagBuildTaskList(bagSortTasks(tasks)));
    const form = document.createElement('form');
    form.className = 'bag-task-add';
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 300;
    input.autocomplete = 'off';
    input.placeholder = t('bag_task_add_placeholder');
    input.setAttribute('aria-label', t('study_add_btn_title'));
    input.setAttribute('enterkeyhint', 'done');
    const add = document.createElement('button');
    add.type = 'submit';
    add.className = 'bag-task-add-btn';
    add.innerHTML = BAG_PLUS_SVG;
    add.setAttribute('aria-label', t('study_add_btn_title'));
    form.append(input, add);
    form.onsubmit = e => { e.preventDefault(); bagAddTaskFromBinder(pocketId, input); };
    box.appendChild(form);
    return box;
}
async function bagAddTaskFromBinder(pocketId, input) {
    const title = input.value.trim();
    if (!title || !supabaseClient || !currentUserId) return;
    input.value = '';
    const { data, error } = await supabaseClient.from('study_tasks').insert({ user_id: currentUserId, username: currentUsername, title, project_id: pocketId }).select().maybeSingle();
    if (error || !data) { input.value = title; showAppToast(t('error_adding_item') + (error ? error.message : ''), 'error'); return; }
    studyTasksCache.unshift(data);
    bagRenderOverview();
    bagRefreshBinderTasks();
}
// מחליפה רק את רשימת המשימות ואת שורת הסיכום - שורת ההוספה נשארת (והמקלדת לא נסגרת)
function bagRefreshBinderTasks() {
    const p = bagPocket(bagBinderPocketId);
    const box = document.querySelector('#bag-binder .bag-page-tasks');
    if (!p || !box) return;
    const items = bagItemsOf(p.id);
    const oldList = box.querySelector('.bag-task-list');
    const newList = items.tasks.length ? bagBuildTaskList(bagSortTasks(items.tasks)) : null;
    if (oldList && newList) oldList.replaceWith(newList);
    else if (oldList) oldList.remove();
    else if (newList) box.insertBefore(newList, box.querySelector('.bag-task-add'));
    const metaEl = document.querySelector('#bag-binder .bag-page-meta');
    if (metaEl) {
        const meta = bagMetaLine(items);
        metaEl.textContent = meta;
        metaEl.classList.toggle('hidden', !meta);
    }
}
function bagBinderInputState() {
    const input = document.querySelector('#bag-binder .bag-task-add input');
    return input ? { value: input.value, focused: document.activeElement === input } : null;
}
function bagBinderInputRestore(state) {
    if (!state) return;
    const input = document.querySelector('#bag-binder .bag-task-add input');
    if (!input) return;
    input.value = state.value;
    if (state.focused) input.focus();
}

function renderBagBinderTabs() {
    const tabs = document.getElementById('bag-binder-tabs');
    if (!tabs) return;
    tabs.innerHTML = '';
    projectsCache.forEach(p => {
        const color = bagPocketColor(p);
        const active = p.id === bagBinderPocketId;
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.className = 'bag-tab' + (active ? ' active' : '');
        tab.style.setProperty('--tab', color);
        tab.style.setProperty('--tab-ink', bagInkOn(color));
        // האייקון עומד (כתב אופקי) מעל השם - בכתב אנכי אימוג'י מורכב כמו 👨‍👩‍👧 מתפרק לכמה פרצופים
        tab.innerHTML = `<span class="bag-tab-icon" aria-hidden="true">${bagEsc(p.icon || '📁')}</span><span class="bag-tab-label">${bagEsc(p.title)}</span>`;
        tab.setAttribute('aria-label', p.title);
        if (active) tab.setAttribute('aria-current', 'true');
        tab.onclick = () => { if (!active) openBagBinder(p.id); };
        tabs.appendChild(tab);
    });
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'bag-tab bag-tab-add';
    add.innerHTML = BAG_PLUS_SVG;
    add.title = t('nb_shelf_add_title');
    add.setAttribute('aria-label', add.title);
    add.onclick = () => openAddShelfModal();
    tabs.appendChild(add);
    // החוצץ של הכיס הפתוח תמיד גלוי, גם כשיש הרבה כיסים
    const current = tabs.querySelector('.bag-tab.active');
    if (current) tabs.scrollTop = Math.max(0, current.offsetTop - tabs.offsetTop - (tabs.clientHeight - current.offsetHeight) / 2);
}

// כיס חדש (מ"+ כיס חדש" / מהחוצץ "+") - נפתח מיד, מוכן למלא
function bagOnPocketCreated(p) {
    if (!p || !isNotebooksSectionOpen()) return;
    openBagBinder(p.id);
}

// --- ＋ מה להוסיף: מחברת, טבלה, טבלה עם AI, משימה, כיס (בתוך כיס - בלי "כיס") ---
function openBagAddMenu(pocketId) {
    const p = bagPocket(pocketId);
    bagPendingPocketId = p ? p.id : null;
    const title = document.getElementById('bag-add-title');
    const grid = document.getElementById('bag-add-grid');
    if (!title || !grid) return;
    title.textContent = p ? t('bag_add_in').replace('{name}', bagPocketLabel(p)) : t('bag_add_title');
    grid.innerHTML = '';
    const options = [
        { icon: '📓', key: 'bag_add_notebook', desc: 'bag_add_notebook_desc', premium: true, run: () => openNotebookCoverModal(null, bagPendingPocketId) },
        { icon: '▦', key: 'bag_add_table', desc: 'bag_add_table_desc', premium: true, run: () => openAddTableModal() },
        { icon: '🧠', key: 'bag_add_table_ai', desc: 'bag_add_table_ai_desc', premium: true, run: () => openAiBrainModal('table') },
        { icon: CHECK_ICON_SVG, key: 'bag_add_task', desc: 'bag_add_task_desc', premium: false, run: () => openAddStudyItemModal() },
    ];
    if (!p) options.push({ icon: '🗂️', key: 'bag_add_pocket', desc: 'bag_add_pocket_desc', premium: true, run: () => openAddShelfModal() });
    options.forEach(o => {
        const locked = o.premium && !isPremiumUser;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bag-add-option' + (locked ? ' is-locked' : '');
        btn.innerHTML = `<span class="bag-add-option-icon" aria-hidden="true">${o.icon}</span><span class="bag-add-option-text"><span class="bag-add-option-name">${bagEsc(t(o.key))}</span><span class="bag-add-option-desc">${bagEsc(t(o.desc))}</span></span>${locked ? `<span class="glib-tag is-premium">⭐ ${bagEsc(t('home_premium_badge_label'))}</span>` : ''}`;
        btn.onclick = () => { closeModal('modal-bag-add'); if (locked) openPremiumUpgradeModal(); else o.run(); };
        grid.appendChild(btn);
    });
    openModal('modal-bag-add');
}

// --- בורר "כיס" בחלונות של טבלה ומשימה: הכיסים + "➕ כיס חדש…" (עם שם להקלדה), ואפשרות "בלי כיס"
// כשמעבירים לה noneLabel (משימות כלליות, או טבלה ישנה שעוד לא בכיס) ---
function bagFillPocketSelect(selectId, inputId, value, opts = {}) {
    const select = document.getElementById(selectId);
    const input = document.getElementById(inputId);
    if (!select) return;
    select.innerHTML = '';
    const addOption = (val, text) => { const o = document.createElement('option'); o.value = val; o.textContent = text; select.appendChild(o); };
    if (opts.noneLabel) addOption('', opts.noneLabel);
    projectsCache.forEach(p => addOption(p.id, bagPocketLabel(p)));
    addOption(NB_NEW_SHELF, t('nb_shelf_new_option'));
    let v = value == null ? '' : value;
    if (v === '' && !opts.noneLabel) v = projectsCache[0] ? projectsCache[0].id : NB_NEW_SHELF;
    if (v !== '' && v !== NB_NEW_SHELF && !bagPocket(v)) v = opts.noneLabel ? '' : (projectsCache[0] ? projectsCache[0].id : NB_NEW_SHELF);
    select.value = v;
    updateCustomSelectDisplay(selectId);
    if (input) {
        input.value = projectsCache.length ? '' : t('nb_default_shelf_name');
        input.classList.toggle('hidden', v !== NB_NEW_SHELF);
    }
}
function onBagPocketSelectChange(selectId, inputId) {
    const select = document.getElementById(selectId);
    const input = document.getElementById(inputId);
    if (!select || !input) return;
    input.classList.toggle('hidden', select.value !== NB_NEW_SHELF);
    if (select.value === NB_NEW_SHELF) setTimeout(() => input.focus(), 120);
}
// מחזירה את ה-id של הכיס שנבחר (יוצרת כיס חדש אם צריך), null = בלי כיס, false = יצירת הכיס נכשלה
async function bagResolvePocketSelect(selectId, inputId) {
    const select = document.getElementById(selectId);
    if (!select) return null;
    const v = select.value;
    if (v === '') return null;
    if (v !== NB_NEW_SHELF && bagPocket(v)) return v;
    const name = (document.getElementById(inputId)?.value || '').trim() || t('nb_default_shelf_name');
    const pocket = await bagCreatePocket(name);
    return pocket ? pocket.id : false;
}
async function bagCreatePocket(title, icon = '📁') {
    if (!supabaseClient || !currentUserId) return null;
    const color = BAG_POCKET_COLORS[projectsCache.length % BAG_POCKET_COLORS.length];
    const { data, error } = await supabaseClient.from('projects').insert({ user_id: currentUserId, username: currentUsername, title, icon, color }).select().maybeSingle();
    if (error || !data) { showAppToast(t('error_adding_item') + (error ? error.message : ''), 'error'); return null; }
    projectsCache.push(data);
    return data;
}
// טבלה חדשה נכנסת לכיס שממנו נפתחה ההוספה, אחרת לכיס הראשון. טבלה ישנה בלי כיס מקבלת גם "בלי כיס"
function bagPrepareTablePocketField(value, allowNone) {
    bagFillPocketSelect('table-pocket', 'table-new-pocket', value, { noneLabel: allowNone ? t('bag_pocket_none') : null });
}
// משימה: הכיס שממנו נפתחה ההוספה, או "משימות כלליות". בלי פרימיום אין כיסים - השדה מוסתר
function bagPrepareTaskPocketField(value) {
    document.querySelectorAll('#modal-add-study-item .bag-pocket-field').forEach(el => el.classList.toggle('hidden', !isPremiumUser));
    if (!isPremiumUser) { document.getElementById('study-item-new-pocket')?.classList.add('hidden'); return; }
    bagFillPocketSelect('study-item-pocket', 'study-item-new-pocket', value || '', { noneLabel: t('bag_tasks_general') });
}

// --- טבלה פתוחה (#table-view): מסך מלא מעל התיק והקלסר ---
function isTableViewOpen() {
    const view = document.getElementById('table-view');
    return !!(view && view.classList.contains('open'));
}
function openTableView(tableId) {
    if (!isPremiumUser) { openPremiumUpgradeModal(); return; }
    const view = document.getElementById('table-view');
    if (!view || !tableId) return;
    const same = isTableViewOpen() && currentOpenTableId === tableId;
    currentOpenTableId = tableId;
    if (!same) {
        // עד שהעמודות והשורות נטענות - מסך נקי (בלי "אין עמודות" שמהבהב)
        customTableColumnsCache = [];
        customTableRowsCache = [];
        ['tbl-body', 'tbl-tools'].forEach(id => { const el = document.getElementById(id); if (el) el.innerHTML = ''; });
        ['table-grid-empty', 'tbl-add-row', 'tbl-row-hint', 'tbl-sum-pill'].forEach(id => document.getElementById(id)?.classList.add('hidden'));
        if (typeof tblRenderModes === 'function') tblRenderModes();
        const scroll = document.getElementById('table-view-scroll');
        if (scroll) scroll.scrollTop = 0;
    }
    renderTableViewHead();
    view.classList.add('open');
    view.setAttribute('aria-hidden', 'false');
    bagSyncWrapper();
    return loadTableColumnsAndRows(tableId);
}
function closeTableView() {
    const view = document.getElementById('table-view');
    // תא שעדיין בעריכה נשמר ב-blur
    if (view && document.activeElement && view.contains(document.activeElement)) document.activeElement.blur();
    if (currentOpenTableId) bagRowCounts[currentOpenTableId] = customTableRowsCache.length;
    if (view) { view.classList.remove('open'); view.setAttribute('aria-hidden', 'true'); }
    currentOpenTableId = null;
    bagSyncWrapper();
    renderBag();
}
function renderTableViewHead() {
    const tb = customTablesCache.find(x => x.id === currentOpenTableId);
    const titleEl = document.getElementById('table-detail-title');
    if (titleEl && tb) titleEl.innerHTML = `<span class="tbl-title-icon" aria-hidden="true">${tableIconHtml(tb.icon)}</span><span class="tbl-title-name">${bagEsc(tb.name)}</span>`;
    const crumb = document.getElementById('table-view-crumb');
    if (crumb) {
        const p = tb ? bagPocket(tb.project_id) : null;
        crumb.textContent = p ? `${t('study_title')} › ${bagPocketLabel(p)}` : t('study_title');
    }
}
function openTableDetail(tableId) { openTableView(tableId); }
function showTablesListView() { closeTableView(); }

// יציאה מהתיק (בית / מסך אחר / סיור) סוגרת גם את הקלסר ואת הטבלה הפתוחה, בלי לרנדר מחדש
function bagCloseOverlays() {
    const table = document.getElementById('table-view');
    if (table && table.classList.contains('open')) {
        if (document.activeElement && table.contains(document.activeElement)) document.activeElement.blur();
        if (currentOpenTableId) bagRowCounts[currentOpenTableId] = customTableRowsCache.length;
        table.classList.remove('open');
        table.setAttribute('aria-hidden', 'true');
        currentOpenTableId = null;
    }
    const binder = document.getElementById('bag-binder');
    if (binder && binder.classList.contains('open')) {
        binder.classList.remove('open');
        binder.setAttribute('aria-hidden', 'true');
        bagBinderPocketId = null;
    }
    bagPendingPocketId = null;
    bagSyncWrapper();
}

// --- דוגמאות לתיק חדש: לבית, למשפחה, רעיונות וטיולים - לילדים ולהורים, אף פעם לא בית ספר. נכתבות פעם
// אחת בשפה של אותו רגע, ואפשר לשנות או למחוק אותן כמו כל דבר אחר ---
// 🎁 קטגוריות המתנות; 0–9 מגרסה 4, 10–14 מגרסה 5 (2026-11-08)
const BAG_GIFT_CATS = [['g_experience', '#a855f7'], ['g_home', '#f59e0b'], ['g_selfcare', '#f472b6'], ['g_books', '#60a5fa'], ['g_tech', '#22d3ee'], ['g_food', '#fb923c'], ['g_kids', '#34d399'], ['g_sport', '#84cc16'], ['g_fashion', '#c084fc'], ['g_handmade', '#eab308'],
    ['g_art', '#e879f9'], ['g_kitchen', '#b45309'], ['g_games', '#6366f1'], ['g_travel', '#0ea5e9'], ['g_small', '#2dd4bf']];
// [רעיון, קטגוריה] - 1–18 הרעיונות הראשונים, 19–48 מגרסה 4
const BAG_GIFTS_V4 = [
    [1, 3], [2, 2], [3, 8], [4, 4], [5, 0], [6, 1], [7, 9], [8, 6], [9, 6], [10, 4], [11, 5], [12, 1], [13, 0], [14, 0], [15, 1], [16, 0], [17, 8], [18, 2],
    [19, 0], [20, 0], [21, 0], [22, 0], [23, 1], [24, 1], [25, 1], [26, 2], [27, 2], [28, 2], [29, 3], [30, 3], [31, 3], [32, 4], [33, 4], [34, 4],
    [35, 5], [36, 5], [37, 5], [38, 6], [39, 6], [40, 6], [41, 7], [42, 7], [43, 7], [44, 8], [45, 8], [46, 8], [47, 9], [48, 9],
];
// גרסה 5 (לפי בקשה מפורשת, 2026-11-08: "עדכן והוסף אליה את הרשימה המעודכנת... אל תשתמש בסוגריים כלל"): 93 רעיונות,
// כל קבוצה [קטגוריה, מהרעיון, כמה]. 140–141 = 13 ו-21 בלי הסוגריים
const BAG_GIFTS_V5 = [[10, 49, 6], [11, 55, 8], [4, 63, 10], [2, 73, 9], [7, 82, 10], [3, 92, 8], [1, 100, 10], [12, 110, 10], [13, 120, 10], [14, 130, 10], [0, 140, 2]]
    .flatMap(([c, from, n]) => Array.from({ length: n }, (_, i) => [from + i, c]));
// רעיון חדש -> הרעיון הישן הדומה שהוא מחליף (בתיק חדש בא במקומו; בטבלה קיימת מעדכן את השורה הישנה אם היא עוד שם)
const BAG_GIFT_REPLACES = { 70: 33, 71: 25, 76: 2, 77: 27, 78: 12, 82: 43, 83: 41, 86: 42, 100: 6, 110: 40, 111: 8, 135: 36, 140: 13, 141: 21 };
function bagGiftRows() {
    const swap = Object.fromEntries(Object.entries(BAG_GIFT_REPLACES).map(([k, old]) => [old, +k]));
    const cat = Object.fromEntries(BAG_GIFTS_V5);
    return BAG_GIFTS_V4.map(([g, c]) => (swap[g] ? [swap[g], cat[swap[g]]] : [g, c]))
        .concat(BAG_GIFTS_V5.filter(([g]) => !BAG_GIFT_REPLACES[g]));
}

const BAG_EXAMPLES = [
    {
        key: 'home', icon: '🏠', color: '#ff4f9a',
        notebooks: [
            // דף "קניות" מחובר לרשימת הקניות של האפליקציה (אותה רשימה בשני מקומות) - בלי שורות דוגמה משלו
            { key: 'lists', emoji: '🛒', color: '#7fd1c1', pattern: 'dots', type: 'list', linked: 'shopping' },
            { key: 'recipes', emoji: '🍲', color: '#f6b26b', pattern: 'stripes', type: 'write' },
        ],
        tables: [{
            key: 'meals', icon: '🍽️',
            cols: [{ key: 'day', type: 'text' }, { key: 'dinner', type: 'text' }, { key: 'groceries', type: 'checkbox' }],
            rows: () => [[bagExDay(0), t('bag_ex_meal_1'), true], [bagExDay(1), t('bag_ex_meal_2'), true], [bagExDay(2), t('bag_ex_meal_3'), false], [bagExDay(3), t('bag_ex_meal_4'), false]],
        }],
        tasks: [['task_1', false], ['task_2', true]],
    },
    {
        key: 'family', icon: '👨‍👩‍👧', color: '#a855f7',
        notebooks: [
            { key: 'moments', emoji: '📸', color: '#b39ddb', pattern: 'plain', type: 'write' },
            // "להוסיף לפה מלא דברים" (לפי בקשה מפורשת, 2026-10-20) - השורות שמסומנות 2 נוספו בגרסה 2 (גם לתיק קיים)
            { key: 'birthday', emoji: '🎂', color: '#f48fb1', pattern: 'gingham', type: 'list', items: [['birthday_1', true], ['birthday_2', false], ['birthday_3', false]].concat(Array.from({ length: 13 }, (_, i) => [`birthday_${i + 4}`, false, 2])) },
        ],
        tables: [{
            key: 'activities', icon: '⚽',
            cols: [{ key: 'activity', type: 'text' }, { key: 'day', type: 'text' }, { key: 'time', type: 'text' }, { key: 'paid', type: 'checkbox' }],
            rows: () => [[t('bag_ex_act_1'), bagExDay(0, true), bagExTime(17, 0), true], [t('bag_ex_act_2'), bagExDay(2, true), bagExTime(16, 30), false]],
        }],
    },
    {
        key: 'ideas', icon: '💡', color: '#00b4d8',
        notebooks: [
            { key: 'weekend', emoji: '💡', color: '#f3d36b', pattern: 'grid', type: 'list', items: [['weekend_1', false], ['weekend_2', false], ['weekend_3', false], ['weekend_4', false]] },
        ],
        // 🎁 מתנות לפי קטגוריות (לפי בקשה מפורשת, 2026-10-22: "תוסיף עוד מתנות עוד לפחות 30... ובלי הלמי - טבלת מתנות לפי
        // קטגוריות"): רעיון + קטגוריה, 48 רעיונות. מחליפה את טבלת "רעיון + כמה קרוב" (v2) בתיקים חדשים; תיק קיים מקבל אותה פעם אחת
        tables: [{
            key: 'gifts_cat', icon: '🎁', v: 4,
            cols: [
                { key: 'idea', type: 'text' },
                { key: 'category', type: 'select', options: BAG_GIFT_CATS },
            ],
            rows: () => bagGiftRows().map(([g, c]) => [t(`bag_ex_gift_${g}`), c]),
        }, {

            // 🐷 מה לעשות עם כסף שחסכתי (לפי בקשה מפורשת, 2026-10-20: "לעשות טבלת רעיונות ברגע שאני חוסכת כסף מה לעשות איתו")
            key: 'savings', icon: '🐷', v: 3,
            cols: [
                { key: 'idea', type: 'text' },
                { key: 'cost', type: 'text' },
                { key: 'when', type: 'select', options: [['soon', '#34d399'], ['this_year', '#22d3ee'], ['dream', '#a855f7']] },
                { key: 'done', type: 'checkbox' },
            ],
            rows: () => Array.from({ length: 12 }, (_, i) => [t(`bag_ex_save_${i + 1}`), '', [0, 0, 1, 1, 0, 1, 2, 1, 2, 0, 1, 2][i], false]),
        }],
    },
    {
        key: 'trips', icon: '🧳', color: '#f59e0b',
        // 🏨 ציוד לבית מלון + ✈️ טיסה לחו״ל (לפי בקשה מפורשת, 2026-10-20)
        notebooks: [
            { key: 'hotel', emoji: '🏨', color: '#93c5fd', pattern: 'dots', type: 'list', v: 2, items: Array.from({ length: 15 }, (_, i) => [`hotel_${i + 1}`, false]) },
            { key: 'flight', emoji: '✈️', color: '#c4b5fd', pattern: 'grid', type: 'list', v: 2, items: Array.from({ length: 17 }, (_, i) => [`flight_${i + 1}`, false]) },
        ],
        tables: [{
            // 📍 מקומות לרשום - לאן רוצים ללכת (לפי בקשה מפורשת, 2026-10-20: "וגם מקומות לרשום")
            key: 'places', icon: '📍', v: 3,
            cols: [
                { key: 'place', type: 'text' },
                { key: 'where', type: 'text' },
                { key: 'kind', type: 'select', options: [['food', '#f59e0b'], ['nature', '#34d399'], ['culture', '#a855f7'], ['fun', '#22d3ee'], ['abroad', '#60a5fa']] },
                { key: 'visited', type: 'checkbox' },
            ],
            rows: () => Array.from({ length: 6 }, (_, i) => [t(`bag_ex_place_${i + 1}`), '', [0, 1, 2, 3, 4, 1][i], false]),
        }, {
            key: 'packing', icon: '🧳',
            cols: [{ key: 'item', type: 'text' }, { key: 'type', type: 'select', options: [['clothes', '#22d3ee'], ['gear', '#a855f7'], ['food', '#34d399']] }, { key: 'packed', type: 'checkbox' }],
            rows: () => [[t('bag_ex_pack_1'), 1, true], [t('bag_ex_pack_2'), 0, true], [t('bag_ex_pack_3'), 1, false], [t('bag_ex_pack_4'), 2, false]],
        }, {
            // 🍴 מקומות אוכל שווים (לפי בקשה מפורשת, 2026-12-12: "מחברת מקומות האוכל; כן תעשה"): שם, עיר, מה להזמין, דירוג,
            // קישור (נפתח בנגיעה - ר' tblValueHtml) ו"היינו שם". בלי שמות של מקומות אמיתיים - רק דוגמאות כלליות
            key: 'food_places', icon: '🍴', v: 6,
            cols: [
                { key: 'place', type: 'text' },
                { key: 'city', type: 'text' },
                { key: 'order', type: 'text' },
                { key: 'rating', type: 'select', options: [['must', '#f59e0b'], ['good', '#34d399'], ['try', '#60a5fa']] },
                { key: 'link', type: 'text' },
                { key: 'visited', type: 'checkbox' },
            ],
            rows: () => Array.from({ length: 4 }, (_, i) => [t(`bag_ex_food_${i + 1}`), '', t(`bag_ex_food_order_${i + 1}`), 2, '', false]),
        }],
    },
];
// 6 (2026-12-12) = מקומות אוכל שווים. הסימון של גרסה 6 נשמר בהגדרות החשבון (calPrefs.bagEx6) - בלי עמודה חדשה
const BAG_EXAMPLES_VERSION = 6;
// שמות ימים ושעות בפורמט של השפה; בעברית ובערבית השבוע מתחיל ביום ראשון
function bagExDay(i, fromMonday) {
    const start = !fromMonday && ['he', 'ar'].includes(currentLang) ? 4 : 5; // 4.1.2026 = יום ראשון
    return new Date(2026, 0, start + i).toLocaleDateString(currentLang, { weekday: 'long' });
}
function bagExTime(h, m) { return new Date(2026, 0, 5, h, m).toLocaleTimeString(currentLang, { hour: 'numeric', minute: '2-digit' }); }

async function bagMaybeSeedExamples() {
    if (!isPremiumUser || bagSeedChecked || bagSeeding || !supabaseClient || !currentUserId) return false;
    const uid = currentUserId;
    // גרסאות של הדוגמאות (2026-10-20): 2 = מתנות, בית מלון, טיסה, יום הולדת; 3 = מה לעשות עם כסף שחסכתי, מקומות;
    // 4 (2026-10-22) = מתנות לפי קטגוריות; 5 (2026-11-08) = 93 רעיונות מתנה ו-5 קטגוריות חדשות.
    // תיק שכבר קיבל גרסה קודמת מקבל פעם אחת רק את מה שחדש לו
    const localKey = `weekwise_bag_seeded${BAG_EXAMPLES_VERSION}_${uid}`;
    try { if (localStorage.getItem(localKey) === '1') { bagSeedChecked = true; return false; } } catch { /* פרטי */ }
    try {
        const { data, error } = await supabaseClient.from('user_premium').select('bag_examples_seeded, bag_examples_v2, bag_examples_v3, bag_examples_v4, bag_examples_v5').eq('user_id', uid).maybeSingle();
        if (error || uid !== currentUserId) return false;
        bagSeedChecked = true;
        // גרסה 6 נבדקת בהגדרות החשבון - בלי לדעת מה יש בחשבון (אין חיבור) לא מוסיפים כלום, וננסה שוב בפתיחה הבאה
        if (typeof calLoadServerPrefs === 'function') await calLoadServerPrefs();
        if (typeof calServerPrefsOk !== 'undefined' && calServerPrefsOk !== true) { bagSeedChecked = false; return false; }
        let level = !(data && data.bag_examples_seeded) ? 0 : data.bag_examples_v5 ? 5 : data.bag_examples_v4 ? 4 : data.bag_examples_v3 ? 3 : data.bag_examples_v2 ? 2 : 1;
        if (level === 5 && typeof calPrefs !== 'undefined' && calPrefs && calPrefs.bagEx6) level = 6;
        if (level >= BAG_EXAMPLES_VERSION) { try { localStorage.setItem(localKey, '1'); } catch { /* פרטי */ } return false; }
        if (typeof calSavePrefs === 'function') calSavePrefs({ bagEx6: true });
        // קודם הסימון ואז הדוגמאות - כדי ששני מכשירים שנפתחים באותו רגע לא ימלאו את התיק פעמיים
        const { error: flagError } = await supabaseClient.from('user_premium').upsert({ user_id: uid, username: currentUsername, bag_examples_seeded: true, bag_examples_v2: true, bag_examples_v3: true, bag_examples_v4: true, bag_examples_v5: true }, { onConflict: 'user_id' });
        if (flagError) return false;
        try { localStorage.setItem(localKey, '1'); } catch { /* פרטי */ }
        bagSeeding = true;
        bagRenderOverview();
        await bagSeedExamples(uid, level);
        showAppToast(t(level ? 'bag_examples_new_toast' : 'bag_examples_toast'));
        return true;
    } catch {
        return false;
    } finally {
        if (bagSeeding) { bagSeeding = false; bagRenderOverview(); }
    }
}

// גרסה 5 לטבלת מתנות שכבר קיימת: 5 הקטגוריות החדשות נוספות לעמודה, רעיון שמחליף רעיון ישן מעדכן את השורה שלו
// (רק אם היא עוד שם עם הטקסט המקורי), וכל השאר נוספים בסוף
async function bagGiftsUpgrade(uid) {
    const { data: tbls } = await supabaseClient.from('custom_tables').select('id').eq('user_id', uid).eq('name', t('bag_ex_tb_gifts_cat')).limit(1);
    const tb = tbls && tbls[0];
    if (!tb) return;
    const [{ data: cols }, { data: rows }] = await Promise.all([
        supabaseClient.from('custom_table_columns').select('id, type, sort_order, select_options').eq('table_id', tb.id).order('sort_order', { ascending: true }),
        supabaseClient.from('custom_table_rows').select('id, data, sort_order').eq('table_id', tb.id),
    ]);
    const textCol = (cols || []).find(c => c.type === 'text');
    const catCol = (cols || []).find(c => c.type === 'select');
    if (!textCol) return;
    let opts = (catCol && catCol.select_options) || [];
    if (catCol) {
        const added = BAG_GIFT_CATS.slice(10).filter(([key]) => !opts.some(o => o.label === t(`bag_ex_opt_${key}`)))
            .map(([key, color]) => ({ id: crypto.randomUUID(), label: t(`bag_ex_opt_${key}`), color }));
        if (added.length) {
            opts = opts.concat(added);
            await supabaseClient.from('custom_table_columns').update({ select_options: opts }).eq('id', catCol.id);
        }
    }
    // קטגוריה לפי השם שלה; קטגוריה ישנה ששמה שונה - לפי המקום המקורי שלה
    const optId = c => (opts.find(o => o.label === t(`bag_ex_opt_${BAG_GIFT_CATS[c][0]}`)) || (c < 10 ? opts[c] : null) || {}).id || null;
    const cell = (g, c) => ({ [textCol.id]: t(`bag_ex_gift_${g}`), ...(catCol ? { [catCol.id]: optId(c) } : {}) });
    const updates = [];
    const inserts = [];
    let sort = Math.max(0, ...(rows || []).map(r => r.sort_order || 0));
    BAG_GIFTS_V5.forEach(([g, c]) => {
        const old = BAG_GIFT_REPLACES[g];
        if (!old) { inserts.push({ table_id: tb.id, user_id: uid, data: cell(g, c), sort_order: ++sort }); return; }
        const row = (rows || []).find(r => r.data && r.data[textCol.id] === t(`bag_ex_gift_${old}`));
        if (row) updates.push(supabaseClient.from('custom_table_rows').update({ data: { ...row.data, ...cell(g, c) } }).eq('id', row.id));
    });
    await Promise.all([...updates, inserts.length ? supabaseClient.from('custom_table_rows').insert(inserts) : null]);
}

// 8 בקשות בסך הכול: כיסים, מחברות, דפים, שורות, טבלאות, עמודות, שורות טבלה ומשימות.
// level = הגרסה שהתיק כבר קיבל (0 = תיק חדש - הכל). אחרת רק מה שגרסתו (v, ובשורות - המספר השלישי) גבוהה ממנה: לכיס הקיים, או
// לכיס חדש אם הוא נמחק, ושורות חדשות למחברת קיימת
async function bagSeedExamples(uid, level = 0) {
    const onlyNew = level > 0;
    if (level === 4) await bagGiftsUpgrade(uid);
    const base = { user_id: uid, username: currentUsername };
    const isNew = x => (x.v || 1) > level;
    const newLines = nb => (nb.items || []).some(it => (it[2] || 1) > level);
    const exList = onlyNew ? BAG_EXAMPLES.filter(ex => (ex.notebooks || []).some(nb => isNew(nb) || newLines(nb)) || (ex.tables || []).some(isNew)) : BAG_EXAMPLES;
    const same = ex => p => p.title === t(`bag_ex_${ex.key}`) && p.icon === ex.icon;
    let pockets = [];
    if (onlyNew) {
        const { data: mine } = await supabaseClient.from('projects').select('id, title, icon').eq('user_id', uid);
        pockets = mine || [];
        const missing = exList.filter(ex => !pockets.some(same(ex)));
        if (missing.length) {
            const { data: made } = await supabaseClient.from('projects').insert(missing.map((ex, i) => ({ ...base, title: t(`bag_ex_${ex.key}`), icon: ex.icon, color: ex.color, sort_order: 100 + i }))).select();
            pockets = pockets.concat(made || []);
        }
    } else {
        const { data } = await supabaseClient.from('projects').insert(BAG_EXAMPLES.map((ex, i) => ({ ...base, title: t(`bag_ex_${ex.key}`), icon: ex.icon, color: ex.color, sort_order: i + 1 }))).select();
        pockets = data || [];
    }
    if (!pockets.length) return;
    const pocketOf = ex => pockets.find(same(ex));
    const nbDefs = [];
    exList.forEach(ex => { const p = pocketOf(ex); if (p) (ex.notebooks || []).forEach((nb, i) => { if (!onlyNew || isNew(nb)) nbDefs.push({ nb, p, sort: (onlyNew ? 50 : 0) + i + 1 }); }); });
    const tblDefs = [];
    exList.forEach(ex => { const p = pocketOf(ex); if (p) (ex.tables || []).forEach((tb, i) => { if (!onlyNew || isNew(tb)) tblDefs.push({ tb, p, sort: (onlyNew ? 50 : 0) + i + 1 }); }); });
    // השורות החדשות למחברת שכבר קיימת (יום הולדת) - לדף הראשון שלה, אם היא עוד שם
    const extraLines = [];
    if (onlyNew) {
        for (const ex of exList) {
            const p = pocketOf(ex);
            if (!p) continue;
            for (const nb of (ex.notebooks || []).filter(n => !isNew(n) && newLines(n))) {
                const { data: nbs } = await supabaseClient.from('project_notebooks').select('id, title').eq('project_id', p.id);
                const n = (nbs || []).find(x => x.title === t(`bag_ex_nb_${nb.key}`));
                if (!n) continue;
                const { data: pgs } = await supabaseClient.from('notebook_pages').select('id, sort_order').eq('notebook_id', n.id).order('sort_order', { ascending: true }).limit(1);
                const pg = pgs && pgs[0];
                if (pg) nb.items.filter(it => (it[2] || 1) > level).forEach(([key, done]) => extraLines.push({ ...base, notebook_id: n.id, page_id: pg.id, title: t(`bag_ex_li_${key}`), is_completed: done }));
            }
        }
    }
    const [nbRes, tblRes] = await Promise.all([
        nbDefs.length ? supabaseClient.from('project_notebooks').insert(nbDefs.map(d => ({ ...base, project_id: d.p.id, title: t(`bag_ex_nb_${d.nb.key}`), cover_color: d.nb.color, cover_pattern: d.nb.pattern, cover_emoji: d.nb.emoji, sort_order: d.sort }))).select() : { data: [] },
        tblDefs.length ? supabaseClient.from('custom_tables').insert(tblDefs.map(d => ({ ...base, project_id: d.p.id, name: t(`bag_ex_tb_${d.tb.key}`), icon: d.tb.icon, sort_order: d.sort }))).select() : { data: [] },
    ]);
    const notebooks = nbRes.data || [];
    const tables = tblRes.data || [];
    const tasks = [];
    if (!onlyNew) BAG_EXAMPLES.forEach(ex => { const p = pocketOf(ex); if (p) (ex.tasks || []).forEach(([key, done]) => tasks.push({ ...base, project_id: p.id, title: t(`bag_ex_${key}`), is_completed: done })); });
    const pageDefs = nbDefs.map(d => ({ d, n: notebooks.find(n => n.project_id === d.p.id && n.title === t(`bag_ex_nb_${d.nb.key}`)) })).filter(x => x.n);
    const colDefs = [];
    const tableOf = d => tables.find(x => x.project_id === d.p.id && x.name === t(`bag_ex_tb_${d.tb.key}`));
    tblDefs.forEach(d => {
        const tb = tableOf(d);
        if (!tb) return;
        d.tb.cols.forEach((c, i) => colDefs.push({
            table_id: tb.id, user_id: uid, name: t(`bag_ex_col_${c.key}`), type: c.type, sort_order: (i + 1) * 10,
            select_options: c.options ? c.options.map(([key, color]) => ({ id: crypto.randomUUID(), label: t(`bag_ex_opt_${key}`), color })) : null,
            // "יש מצרכים" בארוחות השבוע מחוברת לרשימת הקניות (🛒 בשורות שלא סומנו)
            shop_link: c.key === 'groceries' ? true : null,
        }));
    });
    const [pagesRes, colsRes] = await Promise.all([
        pageDefs.length ? supabaseClient.from('notebook_pages').insert(pageDefs.map(({ d, n }) => ({ ...base, notebook_id: n.id, title: t(`bag_ex_pg_${d.nb.key}`), sort_order: 0, canvas_data: [], page_type: d.nb.type, text_content: d.nb.type === 'write' ? t(`bag_ex_txt_${d.nb.key}`) : '', linked_list: d.nb.linked || null }))).select() : { data: [] },
        colDefs.length ? supabaseClient.from('custom_table_columns').insert(colDefs).select() : { data: [] },
        tasks.length ? supabaseClient.from('study_tasks').insert(tasks) : null,
    ]);
    const pages = pagesRes.data || [];
    const cols = colsRes.data || [];
    const lines = extraLines.slice();
    pageDefs.forEach(({ d, n }) => {
        const page = pages.find(pg => pg.notebook_id === n.id);
        if (page) (d.nb.items || []).forEach(([key, done]) => lines.push({ ...base, notebook_id: n.id, page_id: page.id, title: t(`bag_ex_li_${key}`), is_completed: done }));
    });
    const rows = [];
    tblDefs.forEach(d => {
        const tb = tableOf(d);
        if (!tb) return;
        const tableCols = cols.filter(c => c.table_id === tb.id).sort((a, b) => a.sort_order - b.sort_order);
        d.tb.rows().forEach((vals, ri) => {
            const data = {};
            vals.forEach((v, ci) => {
                const col = tableCols[ci];
                if (!col) return;
                data[col.id] = col.type === 'select' ? ((col.select_options || [])[v] || {}).id || null : v;
            });
            rows.push({ table_id: tb.id, user_id: uid, data, sort_order: ri + 1 });
        });
    });
    await Promise.all([
        lines.length ? supabaseClient.from('notebook_items').insert(lines) : null,
        rows.length ? supabaseClient.from('custom_table_rows').insert(rows) : null,
    ]);
}
