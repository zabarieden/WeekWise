// ============================================================================
// 📚 הספרים שלי (לפי בקשה מפורשת): רשימת ספרים בארבעה טאבים - לקנות / מחכים לי /
// בקריאה / קראתי. ספר בקריאה: התקדמות בעמודים, דד-ליין ("לסיים עד") עם קצב עמודים
// ליום ומשימה יומית בהצצה להיום, ורצף ימי קריאה. ספרים שנקראו עומדים כשדרות על מדף,
// עם דירוג ⭐ ומשפט שאהבתי. סיום ספר מוסיף +1 ליעד קריאה מ"היעדים שלי" (אם חובר).
// בהוספה ובעריכה - חיפוש כריכה, סופר ומספר עמודים לפי שם הספר או הסופר/ת: Open Library, ו-Google
// Books כשלא נמצא מספיק; ספר שלא נמצא בכלל מקבל כריכה צבעונית מהשם.
// ============================================================================
const BOOK_STATUSES = [
    { key: 'to_buy', svg: 'bag', label: 'books_tab_to_buy' },
    { key: 'to_read', svg: 'hourglass', label: 'books_tab_to_read' },
    { key: 'reading', svg: 'open', label: 'books_tab_reading' },
    { key: 'read', svg: 'done', label: 'books_tab_read' },
];
// 🎨 סמלים מצוירים במקום אימוג'י (הבחירה שלה 2026-12-07, אפשרות 10): צבעי ערכת הנושא של היום, ו"קראתי" = סימנייה עם ✓
const BOOK_SVG_PATHS = {
    bag: '<path d="M5 8h14l-1.2 11.2a1.6 1.6 0 0 1-1.6 1.3H7.8a1.6 1.6 0 0 1-1.6-1.3z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
    hourglass: '<path d="M6.5 3.5h11M6.5 20.5h11"/><path d="M8 3.5c0 4.2 8 4.8 8 8.5s-8 4.3-8 8.5M16 3.5c0 4.2-8 4.8-8 8.5s8 4.3 8 8.5"/>',
    open: '<path d="M12 6.5c-2-1.6-4.8-2-8-1.6v13c3.2-.4 6 0 8 1.6 2-1.6 4.8-2 8-1.6v-13c-3.2-.4-6 0-8 1.6z"/><path d="M12 6.5v13"/>',
    done: '<path d="M7 3.5h10a1 1 0 0 1 1 1v16l-6-4-6 4v-16a1 1 0 0 1 1-1z"/><path d="M9.3 9.6l1.9 1.9 3.6-3.6"/>',
    quote: '<path d="M10 7c-3 .8-4.8 3-4.8 6.3V17h4.6v-4.4H7.4c.1-1.9 1.1-3.1 3-3.7zM18.8 7c-3 .8-4.8 3-4.8 6.3V17h4.6v-4.4h-2.4c.1-1.9 1.1-3.1 3-3.7z"/>',
    flame: '<path d="M12 2.8c.4 3.4 6 5.6 6 11.4a6 6 0 0 1-12 0c0-2.9 1.4-4.7 2.9-6.1.2 1.7 1 2.9 2.1 3.4-.2-3.2.1-6 1-8.7z"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.8"/><circle cx="12" cy="12" r="1.2"/>',
    calendar: '<rect x="4" y="5" width="16" height="15.5" rx="2.2"/><path d="M4 9.5h16M8.5 3v4M15.5 3v4"/>',
    pin: '<path d="M9 3.5h6l-1 5 3 3.5H7l3-3.5z"/><path d="M12 12v8.5"/>',
    shelf: '<path d="M3.5 20.5h17"/><rect x="5" y="6" width="3.6" height="14.5" rx=".9"/><rect x="9.8" y="3.5" width="3.6" height="17" rx=".9"/><path d="M14.8 7.3l3.4-.9 3.1 12.3-3.4.9z"/>',
    closed: '<path d="M5 18.5V5a1.5 1.5 0 0 1 1.5-1.5H19v15H6.5A1.5 1.5 0 0 0 5 20a1.5 1.5 0 0 0 1.5 1.5H19"/>',
};
function bookIcon(name, cls = '') { return `<svg class="book-ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${BOOK_SVG_PATHS[name] || ''}</svg>`; }
let booksCache = [];
let bookLogCache = [];      // עמודים שנקראו ביום (60 הימים האחרונים) - לרצף ולקצב היומי
let booksGoalId = null;     // יעד ספירה מ"היעדים שלי" שמקבל +1 על כל ספר שנגמר
let booksActiveTab = 'reading';
let editingBookId = null;
let bookModalStatus = 'to_read';
let bookFinishState = null;
let booksQuotesCount = 0;  // ציטוטים מספרים שאהבתי (room_quotes) - צ'יפ קטן בפינת הקריאה, לפי בקשה מפורשת

function bookEsc(s) { return escapeHtmlForReport(s == null ? '' : String(s)); }
function bookStatusMeta(key) { return BOOK_STATUSES.find(s => s.key === key) || BOOK_STATUSES[1]; }
function bookFmt(n) { return Number(n || 0).toLocaleString(currentLang); }

// 📖 הספרים במסך הבית: "איזה עמוד אני?" - נגיעה, מספר חדש, וזה עוקב. כמה ספרים יחד (לפי בקשה מפורשת, 2026-10-20) -
// כפתור קטן לכל אחד (user_premium.home_book_ids, בכל המכשירים; home_book_id = הראשון, לגרסאות ישנות)
let booksHomeIds = [];
// עד 3, אחד מתחת לשני (לפי בקשה מפורשת, 2026-11-08: "הספרים יהיו אחד מתחת לשני במסך הראשי... אפשר עד 3")
const BOOKS_HOME_MAX = 3;
function bookHomeBooks() { return booksHomeIds.map(id => booksCache.find(b => b.id === id && b.status === 'reading')).filter(Boolean).slice(0, BOOKS_HOME_MAX); }
function bookHomeChipHtml() {
    const chips = bookHomeBooks().map(b => {
        const page = t('books_home_chip').replace('{title}', b.title).replace('{page}', bookFmt(Number(b.current_page) || 0));
        return `<button type="button" class="home-chip home-chip-book" onclick="openBookPageQuick('${bookEsc(b.id)}')"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5z"/><path d="M12 6.5v13"/></svg><span>${bookEsc(page)}</span></button>`;
    }).join('');
    return chips ? `<div class="home-books">${chips}</div>` : '';
}
function openBookPageQuick(id) {
    const b = bookHomeBooks().find(x => x.id === id) || bookHomeBooks()[0];
    if (!b) return;
    // the sheet comes with NOT10 Nourish+, which loads only when needed (nourish-loader.js)
    if (typeof nmOpenSheet !== 'function') { if (typeof ensureNourish === 'function') ensureNourish().then(ok => { if (ok) openBookPageQuick(id); }); return; }
    const total = Number(b.total_pages) || 0;
    const ov = nmOpenSheet(`
        <h4 class="book-ic-title">${bookIcon('open')}<span>${bookEsc(b.title)}</span></h4>
        <label class="nm-sheet-label" for="book-quick-page">${bookEsc(t('books_home_q'))}</label>
        <div class="book-quick-row">
            <input type="number" id="book-quick-page" class="book-page-input book-quick-input" inputmode="numeric" min="0" ${total ? `max="${total}"` : ''} value="${Number(b.current_page) || 0}">
            ${total ? `<span class="book-quick-of">${bookEsc(t('books_home_of').replace('{total}', bookFmt(total)))}</span>` : ''}
        </div>
        <button type="button" class="nm-btn-primary" data-save>${bookEsc(t('books_home_save'))}</button>
        <button type="button" class="nm-btn-ghost" data-close>${bookEsc(t('close_btn'))}</button>`, 'book-quick-sheet');
    const input = ov.querySelector('#book-quick-page');
    const save = async () => { ov.remove(); await setBookPage(b.id, input.value); renderHomeChips(); };
    ov.querySelector('[data-save]').addEventListener('click', save);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
    setTimeout(() => { input.focus(); input.select(); }, 120);
}
async function toggleBookOnHome(bookId) {
    const on = !booksHomeIds.includes(bookId);
    if (on && bookHomeBooks().length >= BOOKS_HOME_MAX) { showAppToast(t('books_home_max')); return; }
    booksHomeIds = on ? [...booksHomeIds, bookId] : booksHomeIds.filter(id => id !== bookId);
    renderBooks();
    if (typeof renderHomeChips === 'function') renderHomeChips();
    showAppToast(t(on ? 'books_home_on_toast' : 'books_home_off_toast'));
    if (supabaseClient && currentUserId) await supabaseClient.from('user_premium').upsert({ user_id: currentUserId, username: currentUsername, home_book_ids: booksHomeIds.join(',') || null, home_book_id: booksHomeIds[0] || null }, { onConflict: 'user_id' });
}

async function loadBooks() {
    if (!supabaseClient || !currentUserId) return;
    const since = new Date();
    since.setDate(since.getDate() - 60);
    const [booksRes, logRes, prefRes, quotesRes] = await Promise.all([
        supabaseClient.from('books').select('*').eq('user_id', currentUserId).order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
        supabaseClient.from('book_reading_log').select('book_id, log_date, pages, source, created_at').eq('user_id', currentUserId).gte('log_date', getLocalDateString(since)).order('created_at', { ascending: true }),
        supabaseClient.from('user_premium').select('books_goal_id, home_book_id, home_book_ids').eq('user_id', currentUserId).maybeSingle(),
        supabaseClient.from('room_quotes').select('id').eq('user_id', currentUserId),
    ]);
    booksCache = booksRes.data || [];
    bookLogCache = logRes.data || [];
    booksGoalId = prefRes && prefRes.data ? prefRes.data.books_goal_id : null;
    const pref = prefRes && prefRes.data ? prefRes.data : {};
    booksHomeIds = pref.home_book_ids ? String(pref.home_book_ids).split(',').filter(Boolean) : (pref.home_book_id ? [pref.home_book_id] : []);
    if (typeof renderHomeChips === 'function') renderHomeChips();
    booksQuotesCount = quotesRes && Array.isArray(quotesRes.data) ? quotesRes.data.length : 0;
    if (isBooksSectionOpen()) renderBooks();
    // משימת הקריאה היומית מופיעה בהצצה להיום, ויום הסיום (📖) בלוח החודשי
    if (document.getElementById('today-tasks-list')) loadTodayTasks();
    if (typeof refreshCalendarDeadlineMarks === 'function') refreshCalendarDeadlineMarks();
}

function isBooksSectionOpen() {
    const section = document.getElementById('books-section');
    return !!(section && section.classList.contains('active-tab'));
}

function openBooksSection() {
    closeHamburgerMenu();
    switchToTab('books-section');
    renderBooks();
    loadBooks();
}

// --- חישובים ---
// עמודים שנקראו בספר ביום מסוים (לפי סדר הרישומים). הורדת העמוד - תיקון, או חזרה מ"סיימתי"
// בטעות - היא לא "קריאה שלילית": היא מאפסת את מה שנספר עד אז באותו יום, ומה שנקרא אחריה
// נספר מחדש. ככה תיקון לא מעלים את משימת הקריאה היומית ולא מקלקל את הקצב והרצף
function bookPagesReadOn(bookId, dateStr) {
    let read = 0;
    bookLogCache.forEach(l => {
        if (l.book_id === bookId && l.log_date === dateStr) read = Math.max(0, read + (Number(l.pages) || 0));
    });
    return read;
}
function bookPagesReadToday(bookId) { return bookPagesReadOn(bookId, getLocalDateString()); }

// סכום הרישומים של היום ממקור אחד - 'peek' = מה שה-✓ בהצצה הוסיף, כדי לבטל רק אותו
function bookLoggedToday(bookId, source) {
    const today = getLocalDateString();
    return bookLogCache.filter(l => l.book_id === bookId && l.log_date === today && l.source === source)
        .reduce((sum, l) => sum + (Number(l.pages) || 0), 0);
}

// כמה עמודים צריך לקרוא היום כדי לסיים עד הדד-ליין - לפי המצב בתחילת היום, כך שהמספר
// לא "בורח" תוך כדי קריאה. דד-ליין שעבר = כל מה שנשאר, היום
function bookDailyPace(book) {
    if (!book || book.status !== 'reading' || !book.deadline || !book.total_pages) return null;
    const startOfDay = Math.max(0, (Number(book.current_page) || 0) - bookPagesReadToday(book.id));
    const remaining = book.total_pages - startOfDay;
    if (remaining <= 0) return null;
    const daysLeft = Math.max(1, visionDaysLeft(book.deadline) + 1);
    return Math.ceil(remaining / daysLeft);
}

// רצף: ימים רצופים עם עמודים שנקראו (בכל הספרים), עד היום - או עד אתמול אם היום עוד לא נקרא
function bookReadingStreak() {
    const byDate = new Map();
    new Set(bookLogCache.map(l => `${l.log_date}|${l.book_id}`)).forEach(key => {
        const [date, bookId] = key.split('|');
        byDate.set(date, (byDate.get(date) || 0) + bookPagesReadOn(bookId, date));
    });
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    if (!((byDate.get(getLocalDateString(d)) || 0) > 0)) d.setDate(d.getDate() - 1);
    let n = 0;
    while ((byDate.get(getLocalDateString(d)) || 0) > 0) { n++; d.setDate(d.getDate() - 1); }
    return n;
}

function booksReadThisYear() {
    const year = String(new Date().getFullYear());
    return booksCache.filter(b => b.status === 'read' && (b.finished_at || '').startsWith(year));
}

// צבע קבוע לכל ספר לפי השם - לכריכה הצבעונית ולשדרה על המדף
function bookHue(title) {
    let h = 0;
    for (const ch of String(title || '')) h = (h * 31 + ch.codePointAt(0)) % 360;
    return h;
}

// 📕 השם על כריכה בלי תמונה: הגודל הכי גדול (עד הגודל הרגיל) שבו כל מילה נכנסת בשורה וכל השורות נכנסות בכריכה - שום מילה
// לא נשברת באמצע ושום שורה לא נחתכת, בכל שפה. סינית / יפנית / תאית נשברות בין אותיות כרגיל
const BOOK_COVER_BOX = { 'book-cover-sm': [40, 58, .58], 'book-cover-md': [64, 94, .7] };
const BOOK_COVER_ANYWHERE = /[฀-๿぀-ヿ㐀-鿿豈-﫿]/;
let bookCoverCtx = null;
function bookCoverFontPx(title, cls) {
    const [boxW, boxH, rem] = BOOK_COVER_BOX[cls] || BOOK_COVER_BOX['book-cover-sm'];
    const w = boxW - 8, h = boxH - 8;
    let root = 16, family = 'sans-serif';
    try { root = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; family = getComputedStyle(document.body).fontFamily || family; } catch {}
    const base = rem * root;
    const words = String(title || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return base;
    try { bookCoverCtx = bookCoverCtx || document.createElement('canvas').getContext('2d'); } catch { return base; }
    if (!bookCoverCtx) return base;
    for (let s = base; s >= 5; s -= .25) {
        bookCoverCtx.font = `800 ${s}px ${family}`;
        const space = bookCoverCtx.measureText(' ').width;
        let lines = 1, cur = 0, fits = true;
        for (const word of words) {
            const pieces = BOOK_COVER_ANYWHERE.test(word) ? Array.from(word) : [word];
            pieces.forEach((p, i) => {
                const pw = bookCoverCtx.measureText(p).width;
                if (pw > w) fits = false;
                const gap = cur && i === 0 ? space : 0;
                if (cur && cur + gap + pw > w) { lines++; cur = pw; } else cur += gap + pw;
            });
            if (!fits) break;
        }
        // 4px למטה ולמעלה כבר בחוץ (w, h); 1.15 = line-height
        if (fits && lines * s * 1.15 <= h) return s;
    }
    return 5;
}
function bookCoverHtml(book, cls) {
    const title = `<span class="book-cover-title" style="font-size:${bookCoverFontPx(book.title, cls).toFixed(2)}px">${bookEsc(book.title)}</span>`;
    if (book.cover_url) return `<span class="book-cover ${cls}"><img src="${bookEsc(book.cover_url)}" alt="" loading="lazy" onerror="this.parentNode.classList.add('book-cover-fallback');this.remove();">${title}</span>`;
    return `<span class="book-cover book-cover-fallback ${cls}" style="--book-hue:${bookHue(book.title)}">${title}</span>`;
}

// --- מסך הספרים ---
function renderBooks() {
    const list = document.getElementById('books-list');
    if (!list) return;
    renderBooksStats();
    renderBooksGoalChip();
    renderBooksTabs();
    const books = booksCache.filter(b => b.status === booksActiveTab);
    list.innerHTML = '';
    if (booksActiveTab === 'read' && books.length) {
        list.appendChild(buildBookShelf(books));
        return;
    }
    if (!books.length) {
        const empty = document.createElement('p');
        empty.className = 'books-empty';
        empty.innerHTML = `${bookIcon(bookStatusMeta(booksActiveTab).svg, 'books-empty-ic')}<span>${bookEsc(t('books_empty_' + booksActiveTab))}</span>`;
        list.appendChild(empty);
        return;
    }
    books.forEach(b => list.appendChild(booksActiveTab === 'reading' ? buildReadingBookCard(b) : buildBookRow(b)));
}

function renderBooksStats() {
    const el = document.getElementById('books-stats');
    if (!el) return;
    const reading = booksCache.filter(b => b.status === 'reading').length;
    const year = booksReadThisYear().length;
    const streak = bookReadingStreak();
    const chips = [];
    if (reading) chips.push(['open', t('books_stat_reading').replace('{n}', bookFmt(reading))]);
    chips.push(['done', t('books_stat_year').replace('{n}', bookFmt(year))]);
    if (streak) chips.push(['flame', t('books_stat_streak').replace('{n}', bookFmt(streak))]);
    el.innerHTML = chips.map(([ic, c]) => `<span class="books-stat-chip">${bookIcon(ic)}<span>${bookEsc(c)}</span></span>`).join('')
        // ציטוטים מספרים שאהבתי - "בקטן בפינת הקריאה" (אותם ציטוטים כמו בארון בחדר הסודי)
        + (typeof roomOpenQuotes === 'function' ? `<button type="button" class="books-stat-chip books-quotes-chip" onclick="roomOpenQuotes()">${bookIcon('quote')}<span>${bookEsc(t('books_quotes_chip'))}${booksQuotesCount ? ` · ${bookFmt(booksQuotesCount)}` : ''}</span></button>` : '');
}

function renderBooksGoalChip() {
    const chip = document.getElementById('books-goal-chip');
    if (!chip) return;
    const goal = booksGoalId ? visionGoalsCache.find(g => g.id === booksGoalId) : null;
    const anyCountGoal = visionGoalsCache.some(g => g.track_type === 'number' && !g.is_achieved);
    chip.classList.toggle('hidden', !goal && !anyCountGoal);
    chip.innerHTML = bookIcon('target') + `<span>${bookEsc(goal
        ? `${goal.title} · ${visionFmt(goal.current_value || 0)}/${visionFmt(goal.target_value || 0)}`
        : t('books_goal_link_btn'))}</span>`;
    chip.classList.toggle('is-linked', !!goal);
}

function renderBooksTabs() {
    const wrap = document.getElementById('books-tabs');
    if (!wrap) return;
    wrap.innerHTML = '';
    BOOK_STATUSES.forEach(st => {
        const count = booksCache.filter(b => b.status === st.key).length;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'books-tab' + (booksActiveTab === st.key ? ' active' : '');
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', booksActiveTab === st.key ? 'true' : 'false');
        btn.innerHTML = `${bookIcon(st.svg, 'books-tab-icon')}<span class="books-tab-label">${bookEsc(t(st.label))}</span>${count ? `<span class="books-tab-count">${bookFmt(count)}</span>` : ''}`;
        btn.onclick = () => { booksActiveTab = st.key; renderBooks(); };
        wrap.appendChild(btn);
    });
}

// שורת ספר בטאבים "לקנות" / "מחכים לי": כריכה, שם, סופר, ופעולה אחת ברורה להעברה הלאה
function buildBookRow(book) {
    const row = document.createElement('div');
    row.className = 'book-row';
    const meta = [book.author, book.total_pages ? t('books_pages_count').replace('{n}', bookFmt(book.total_pages)) : ''].filter(Boolean).join(' · ');
    row.innerHTML = `${bookCoverHtml(book, 'book-cover-sm')}
        <div class="book-row-main">
            <div class="book-title">${bookEsc(book.title)}</div>
            ${meta ? `<div class="book-meta">${bookEsc(meta)}</div>` : ''}
        </div>`;
    const action = document.createElement('button');
    action.type = 'button';
    action.className = 'book-action-btn';
    if (book.status === 'to_buy') {
        action.textContent = t('books_bought_btn');
        action.onclick = () => moveBook(book.id, 'to_read');
    } else {
        action.textContent = t('books_start_btn');
        action.onclick = () => moveBook(book.id, 'reading');
    }
    row.appendChild(action);
    row.appendChild(buildBookEditButton(book));
    // 📖 ב"לקנות": ספר מהמומלצים מראה מתחת גם את התיאור שלו (books-recs.js brecRowDesc, בקשתה 2026-12-17)
    if (book.status === 'to_buy' && typeof brecRowDesc === 'function') {
        const desc = brecRowDesc(book);
        if (desc) { row.classList.add('has-desc'); row.appendChild(desc); }
    }
    return row;
}

function buildBookEditButton(book) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'book-edit-btn';
    btn.innerHTML = EDIT_ICON_SVG;
    btn.title = t('books_edit_title');
    btn.setAttribute('aria-label', btn.title);
    btn.onclick = () => openBookModal(book.id);
    return btn;
}

// כרטיס ספר בקריאה: פס התקדמות, עמוד נוכחי, +10/+25, דד-ליין עם קצב יומי, "סיימתי"
function buildReadingBookCard(book) {
    const card = document.createElement('div');
    card.className = 'book-card';
    const total = Number(book.total_pages) || 0;
    const cur = Number(book.current_page) || 0;
    const pct = total ? Math.min(100, Math.round((cur / total) * 100)) : 0;
    let deadlineHtml = '';
    if (book.deadline) {
        const days = visionDaysLeft(book.deadline);
        const pace = bookDailyPace(book);
        const parts = [visionDaysLeftText(days)];
        if (pace) parts.push(t('books_pace').replace('{n}', bookFmt(pace)));
        deadlineHtml = `<button type="button" class="book-deadline-chip${days < 0 ? ' is-late' : ''}" data-act="deadline">${bookIcon('calendar')}<span>${bookEsc(parts.join(' · '))}</span></button>`;
    } else {
        deadlineHtml = `<button type="button" class="book-deadline-chip is-empty" data-act="deadline">${bookIcon('calendar')}<span>${bookEsc(t('books_add_deadline'))}</span></button>`;
    }
    card.innerHTML = `
        <div class="book-card-top">
            ${bookCoverHtml(book, 'book-cover-md')}
            <div class="book-card-main">
                <div class="book-title">${bookEsc(book.title)}</div>
                ${book.author ? `<div class="book-meta">${bookEsc(book.author)}</div>` : ''}
                ${total ? `<div class="book-progress"><span style="width:${pct}%"></span></div>
                <div class="book-progress-text">${bookEsc(t('books_progress').replace('{cur}', bookFmt(cur)).replace('{total}', bookFmt(total)))} · ${pct}%</div>` : ''}
                <div class="book-page-row">
                    <label class="book-page-label">${bookEsc(t('books_page_label'))}</label>
                    <input type="number" class="book-page-input" inputmode="numeric" min="0" ${total ? `max="${total}"` : ''} value="${cur}">
                    <button type="button" class="book-plus-btn" data-add="10">+10</button>
                    <button type="button" class="book-plus-btn" data-add="25">+25</button>
                </div>
                ${deadlineHtml}
            </div>
        </div>
        <div class="book-card-actions">
            <button type="button" class="book-finish-btn">${bookEsc(t('books_finish_btn'))}</button>
        </div>`;
    const input = card.querySelector('.book-page-input');
    input.onchange = () => setBookPage(book.id, input.value);
    input.onkeydown = (e) => { if (e.key === 'Enter') input.blur(); };
    card.querySelectorAll('.book-plus-btn').forEach(btn => { btn.onclick = () => addBookPages(book.id, Number(btn.dataset.add)); });
    card.querySelector('[data-act="deadline"]').onclick = () => openBookModal(book.id, true);
    card.querySelector('.book-finish-btn').onclick = () => openBookFinish(book.id);
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'book-home-pin' + (booksHomeIds.includes(book.id) ? ' on' : '');
    pin.setAttribute('aria-pressed', booksHomeIds.includes(book.id) ? 'true' : 'false');
    pin.innerHTML = `${bookIcon('pin')}<span>${bookEsc(t('books_home_pin'))}</span>`;
    pin.onclick = () => toggleBookOnHome(book.id);
    card.querySelector('.book-card-actions').appendChild(pin);
    card.querySelector('.book-card-actions').appendChild(buildBookEditButton(book));
    return card;
}

// טאב "קראתי": שדרות צבעוניות על מדפי עץ, ומעליהן כמה ספרים ועמודים השנה
function buildBookShelf(books) {
    const wrap = document.createElement('div');
    wrap.className = 'book-shelf-wrap';
    const year = booksReadThisYear();
    const pages = year.reduce((sum, b) => sum + (Number(b.total_pages) || 0), 0);
    const line = document.createElement('p');
    line.className = 'books-year-line';
    line.innerHTML = `${bookIcon('shelf')}<span>${bookEsc(t('books_year_line').replace('{year}', new Date().getFullYear()).replace('{books}', bookFmt(year.length)).replace('{pages}', bookFmt(pages)))}</span>`;
    // 🖼️ המדף כתמונה לשיתוף (share-cards.js, לפי בקשה מפורשת 2026-11-25)
    if (typeof scShareShelf === 'function') {
        const head = document.createElement('div');
        head.className = 'books-year-head';
        const share = document.createElement('button');
        share.type = 'button';
        share.className = 'books-shelf-share';
        share.innerHTML = `${typeof SPORT_SHARE_ICON !== 'undefined' ? SPORT_SHARE_ICON : ''}<span>${bookEsc(t('workout_share_btn'))}</span>`;
        share.onclick = () => scShareShelf();
        head.append(line, share);
        wrap.appendChild(head);
    } else wrap.appendChild(line);
    const sorted = books.slice().sort((a, b) => String(b.finished_at || '').localeCompare(String(a.finished_at || '')));
    const listEl = document.getElementById('books-list');
    const perRow = Math.max(5, Math.floor(((listEl && listEl.clientWidth) || 320) / 40));
    for (let i = 0; i < sorted.length; i += perRow) {
        const row = document.createElement('div');
        row.className = 'book-shelf-row';
        sorted.slice(i, i + perRow).forEach(book => {
            const pagesN = Number(book.total_pages) || 250;
            const spine = document.createElement('button');
            spine.type = 'button';
            spine.className = 'book-spine';
            spine.style.setProperty('--book-hue', bookHue(book.title));
            spine.style.height = `${Math.round(104 + Math.min(46, pagesN / 12))}px`;
            spine.style.width = `${Math.round(26 + Math.min(12, pagesN / 70))}px`;
            spine.title = book.title;
            spine.innerHTML = `<span class="book-spine-title">${bookEsc(book.title)}</span>${book.rating ? `<span class="book-spine-stars">${'★'.repeat(book.rating)}</span>` : ''}`;
            spine.onclick = () => openBookFinish(book.id);
            row.appendChild(spine);
        });
        wrap.appendChild(row);
    }
    requestAnimationFrame(() => bookFitSpines(wrap));
    return wrap;
}

// שם ארוך על גב הספר: קודם שורה אחת, אחר כך כמה שורות, ואז אות קטנה יותר - אף פעם לא חותכים
function bookFitSpines(root) {
    (root || document).querySelectorAll('.book-spine-title').forEach(el => {
        const spine = el.parentElement;
        if (!spine || !spine.clientHeight) return;
        el.classList.remove('is-wrap');
        el.style.fontSize = '';
        const fits = () => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1 && el.offsetWidth <= spine.clientWidth - 2;
        if (fits()) return;
        el.classList.add('is-wrap');
        let size = parseFloat(getComputedStyle(el).fontSize) || 10.5;
        while (!fits() && size > 6.5) { size -= .5; el.style.fontSize = `${size}px`; }
    });
}

// --- פעולות ---
async function moveBook(bookId, status) {
    const book = booksCache.find(b => b.id === bookId);
    if (!book || !supabaseClient) return;
    const patch = { status };
    if (status === 'reading' && !book.started_at) patch.started_at = getLocalDateString();
    if (status !== 'read') patch.finished_at = null;
    // חזרה מ"קראתי" מורידה את הספר מיעד הקריאה
    if (book.status === 'read' && status !== 'read' && book.goal_counted) {
        patch.goal_counted = false;
        await bumpBooksGoal(-1);
    }
    // ספר שחוזר ל"בקריאה" כשהוא בעמוד האחרון (למשל אחרי "סיימתי" בטעות או רק כדי לנסות) חוזר
    // לעמוד שבו היה לפני כן; כשזה לא ידוע - שואלים באיזה עמוד. ככה משימת הקריאה היומית חוזרת להצצה
    const total = Number(book.total_pages) || 0;
    const atLastPage = status === 'reading' && total > 0 && (Number(book.current_page) || 0) >= total;
    const backTo = atLastPage && book.page_before_finish != null && book.page_before_finish < total ? book.page_before_finish : null;
    if (status === 'reading') patch.page_before_finish = null;
    const { error } = await supabaseClient.from('books').update(patch).eq('id', bookId);
    if (error) { showAppToast(t('error_adding_item') + error.message, 'error'); return; }
    Object.assign(book, patch);
    if (backTo !== null) {
        await setBookPage(bookId, backTo);
        showAppToast(t('books_back_to_page_toast').replace('{n}', bookFmt(backTo)));
        return;
    }
    const meta = bookStatusMeta(status);
    showAppToast(t('books_moved_toast').replace('{tab}', t(meta.label)));
    renderBooks();
    loadTodayTasks();
    if (atLastPage) openBookPageAsk(bookId);
}

// רישום ביומן הקריאה של היום: כמה עמודים השתנו (שלילי = תיקון)
async function logBookPages(bookId, delta, source) {
    if (!delta) return;
    const { data } = await supabaseClient.from('book_reading_log')
        .insert({ user_id: currentUserId, book_id: bookId, log_date: getLocalDateString(), pages: delta, source })
        .select('book_id, log_date, pages, source, created_at').single();
    if (data) bookLogCache.push(data);
    // 📖 אתגר השבוע "לקרוא 2 עמודים ביום" (New Me) - היום מסומן לבד
    if (delta > 0 && typeof nmChallengeAutoCheck === 'function') nmChallengeAutoCheck('read');
}

async function setBookPage(bookId, newPage, source = 'manual') {
    const book = booksCache.find(b => b.id === bookId);
    if (!book || !supabaseClient || !currentUserId) return;
    const max = Number(book.total_pages) || 100000;
    const page = Math.max(0, Math.min(max, Math.round(Number(newPage) || 0)));
    const before = Number(book.current_page) || 0;
    const delta = page - before;
    if (!delta) { renderBooks(); return; }
    const { error } = await supabaseClient.from('books').update({ current_page: page }).eq('id', bookId);
    if (error) { showAppToast(t('error_adding_item') + error.message, 'error'); return; }
    book.current_page = page;
    await logBookPages(bookId, delta, source);
    renderBooks();
    if (typeof renderHomeChips === 'function') renderHomeChips();
    loadTodayTasks();
    // הגיע לעמוד האחרון - חגיגת "סיימתי" (עם העמוד שממנו הגיע, למקרה שיחזירו את הספר לקריאה)
    if (book.total_pages && page >= book.total_pages && delta > 0) openBookFinish(bookId, before);
}

function addBookPages(bookId, n) {
    const book = booksCache.find(b => b.id === bookId);
    if (book) setBookPage(bookId, (Number(book.current_page) || 0) + n);
}

// יעד הקריאה מ"היעדים שלי" (ספירה עד יעד) - +1 על כל ספר שנגמר, -1 כשמחזירים אותו
async function bumpBooksGoal(delta) {
    if (!booksGoalId) return false;
    if (!visionGoalsCache.length) await loadVisionGoals();
    const goal = visionGoalsCache.find(g => g.id === booksGoalId && g.track_type === 'number');
    if (!goal || goal.is_achieved) return false;
    await adjustVisionGoalNumber(goal.id, delta);
    return true;
}

// --- 🎉 סיימתי: דירוג ⭐ + משפט שאהבתי. גם מסך הפרטים של ספר מהמדף ---
function openBookFinish(bookId, pageBefore) {
    const book = booksCache.find(b => b.id === bookId);
    if (!book) return;
    const alreadyRead = book.status === 'read';
    // pageBefore: העמוד שבו הספר היה לפני "סיימתי" - נשמר כדי שחזרה ל"בקריאה" תחזיר אליו
    if (pageBefore == null && book.status === 'reading') pageBefore = Number(book.current_page) || 0;
    bookFinishState = { bookId, rating: book.rating || 0, alreadyRead, pageBefore: pageBefore == null ? null : pageBefore };
    const finishTitle = document.getElementById('book-finish-title');
    finishTitle.classList.toggle('book-ic-title', alreadyRead);
    if (alreadyRead) finishTitle.innerHTML = `${bookIcon('open')}<span>${bookEsc(book.title)}</span>`;
    else finishTitle.textContent = t('books_finish_title');
    const sub = document.getElementById('book-finish-subtitle');
    if (alreadyRead) {
        const parts = [];
        if (book.author) parts.push(book.author);
        if (book.finished_at) {
            const [y, m, d] = book.finished_at.split('-').map(Number);
            parts.push(t('books_finished_on').replace('{date}', new Date(y, m - 1, d).toLocaleDateString(currentLang, { day: 'numeric', month: 'long', year: 'numeric' })));
        }
        sub.textContent = parts.join(' · ');
    } else {
        sub.textContent = book.title;
    }
    document.getElementById('book-finish-note').value = book.note || '';
    document.getElementById('btn-book-read-again').classList.toggle('hidden', !alreadyRead);
    document.getElementById('btn-book-finish-edit').classList.toggle('hidden', !alreadyRead);
    renderBookFinishStars();
    openModal('modal-book-finish');
}

function renderBookFinishStars() {
    const wrap = document.getElementById('book-finish-stars');
    if (!wrap || !bookFinishState) return;
    wrap.innerHTML = '';
    for (let i = 1; i <= 5; i++) {
        const star = document.createElement('button');
        star.type = 'button';
        star.className = 'book-star' + (i <= bookFinishState.rating ? ' on' : '');
        star.textContent = i <= bookFinishState.rating ? '★' : '☆';
        star.setAttribute('aria-label', String(i));
        star.onclick = () => { bookFinishState.rating = bookFinishState.rating === i ? 0 : i; renderBookFinishStars(); };
        wrap.appendChild(star);
    }
}

async function saveBookFinish() {
    const st = bookFinishState;
    const book = st && booksCache.find(b => b.id === st.bookId);
    if (!book || !supabaseClient) return;
    const patch = {
        status: 'read',
        rating: st.rating || null,
        note: document.getElementById('book-finish-note').value.trim().slice(0, 500) || null,
    };
    if (!st.alreadyRead) {
        patch.finished_at = getLocalDateString();
        patch.page_before_finish = st.pageBefore;
        if (book.total_pages) patch.current_page = book.total_pages;
        if (!book.goal_counted && await bumpBooksGoal(1)) patch.goal_counted = true;
    }
    // הקפיצה לעמוד האחרון של ספר שהיה בקריאה נרשמת כקריאה של היום (וחזרה ל"בקריאה" מקזזת אותה)
    const finishJump = !st.alreadyRead && book.status === 'reading' && patch.current_page ? patch.current_page - (Number(book.current_page) || 0) : 0;
    const { error } = await supabaseClient.from('books').update(patch).eq('id', book.id);
    if (error) { showAppToast(t('error_adding_item') + error.message, 'error'); return; }
    Object.assign(book, patch);
    if (finishJump > 0) await logBookPages(book.id, finishJump, 'finish');
    closeModal('modal-book-finish');
    bookFinishState = null;
    renderBooks();
    loadTodayTasks();
    if (!st.alreadyRead) {
        const header = document.querySelector('#books-section .books-header');
        if (header && typeof spawnGentleConfettiBurst === 'function') spawnGentleConfettiBurst(header, 40);
        // 📚 "סיימתי את הספר!" (בקשתה 2026-12-03: "שזה בשיתוף אז לרשום סיימתי את הספר"): כרטיס זכוכית עם שיתוף -
        // תמונה וטקסט שאומרים "סיימתי את הספר" עם השם, הכותבים, הכוכבים והמשפט שאהבתי
        if (typeof openGlassAchievement === 'function') setTimeout(() => openGlassAchievement(bookDoneAchievement(book)), 600);
        else showAppToast(t('books_finished_toast'));
    }
}
function bookDoneAchievement(book) {
    const stars = book.rating ? '★'.repeat(Math.min(5, Number(book.rating) || 0)) : '';
    const by = [book.author, stars].filter(Boolean).join(' · ');
    const lines = [`📚 ${t('books_done_share')}`, `${book.title}${book.author ? ` – ${book.author}` : ''}${stars ? ` ${stars}` : ''}`];
    if (book.note) lines.push(`“${book.note}”`);
    return { eyebrow: t('books_done_share'), title: book.title, desc: by || t('books_finished_toast'), shareText: lines.join('\n'), shareLabel: t('workout_share_btn'), file: 'not10-book.png' };
}

async function readBookAgain() {
    const st = bookFinishState;
    if (!st) return;
    closeModal('modal-book-finish');
    const book = booksCache.find(b => b.id === st.bookId);
    if (book) { book.current_page = 0; await supabaseClient.from('books').update({ current_page: 0, started_at: getLocalDateString() }).eq('id', book.id); }
    bookFinishState = null;
    booksActiveTab = 'reading';
    await moveBook(st.bookId, 'reading');
}

function editBookFromFinish() {
    const st = bookFinishState;
    if (!st) return;
    closeModal('modal-book-finish');
    openBookModal(st.bookId);
}

// --- 📖 באיזה עמוד? ספר שחזר ל"בקריאה" מהעמוד האחרון, כשלא ידוע איפה עצרו ---
let bookPageAskId = null;
function openBookPageAsk(bookId) {
    const book = booksCache.find(b => b.id === bookId);
    if (!book) return;
    bookPageAskId = bookId;
    document.getElementById('book-page-ask-subtitle').textContent = book.title;
    const input = document.getElementById('book-page-ask-input');
    input.value = '';
    if (book.total_pages) input.max = book.total_pages; else input.removeAttribute('max');
    document.getElementById('book-page-ask-of').textContent = book.total_pages ? t('books_page_ask_of').replace('{total}', bookFmt(book.total_pages)) : '';
    openModal('modal-book-page-ask');
    setTimeout(() => input.focus(), 250);
}

async function saveBookPageAsk() {
    const input = document.getElementById('book-page-ask-input');
    if (!bookPageAskId || input.value === '') { input.focus(); return; }
    const bookId = bookPageAskId;
    bookPageAskId = null;
    closeModal('modal-book-page-ask');
    await setBookPage(bookId, input.value);
}

// --- ➕ הוספה / עריכה ---
function openBookModal(bookId = null, focusDeadline = false) {
    editingBookId = bookId;
    const book = bookId ? booksCache.find(b => b.id === bookId) : null;
    document.getElementById('book-modal-title').textContent = t(book ? 'books_modal_edit_title' : 'books_modal_add_title');
    document.getElementById('book-title-input').value = book ? book.title : '';
    document.getElementById('book-author-input').value = book ? (book.author || '') : '';
    document.getElementById('book-pages-input').value = book && book.total_pages ? book.total_pages : '';
    // ספר מ"קראתי": שדה העמוד מציע את העמוד שבו היה לפני "סיימתי" (למקרה שמחזירים אותו לקריאה)
    document.getElementById('book-current-input').value = !book ? ''
        : (book.status === 'read' && book.page_before_finish != null ? book.page_before_finish : (book.current_page || 0));
    document.getElementById('book-cover-url').value = book ? (book.cover_url || '') : '';
    document.getElementById('book-deadline-input').value = book ? (book.deadline || '') : '';
    const display = document.getElementById('book-deadline-input-display');
    if (display) display.setAttribute('data-placeholder', t('books_field_deadline'));
    updateDateFieldDisplay('book-deadline-input');
    onBookDeadlineChange();
    bookModalStatus = book ? book.status : booksActiveTab;
    renderBookStatusChips();
    hideBookLookup();
    const deleteBtn = document.getElementById('btn-delete-book');
    deleteBtn.classList.toggle('hidden', !book);
    deleteBtn.onclick = () => deleteBook(bookId);
    openModal('modal-book');
    if (focusDeadline) setTimeout(() => openDateFieldPicker('book-deadline-input'), 250);
}

function renderBookStatusChips() {
    const wrap = document.getElementById('book-status-chips');
    if (!wrap) return;
    wrap.innerHTML = '';
    BOOK_STATUSES.forEach(st => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'vision-goal-category-chip' + (bookModalStatus === st.key ? ' selected' : '');
        chip.classList.add('book-status-chip');
        chip.setAttribute('aria-pressed', bookModalStatus === st.key ? 'true' : 'false');
        chip.innerHTML = `${bookIcon(st.svg)}<span>${bookEsc(t(st.label))}</span>`;
        chip.onclick = () => { bookModalStatus = st.key; renderBookStatusChips(); };
        wrap.appendChild(chip);
    });
    document.getElementById('book-reading-fields').classList.toggle('hidden', bookModalStatus !== 'reading');
}

function onBookDeadlineChange() {
    const input = document.getElementById('book-deadline-input');
    const clearBtn = document.getElementById('book-deadline-clear');
    if (clearBtn) clearBtn.classList.toggle('hidden', !(input && input.value));
}
function clearBookDeadline() {
    document.getElementById('book-deadline-input').value = '';
    updateDateFieldDisplay('book-deadline-input');
    onBookDeadlineChange();
}

async function saveBook() {
    if (!supabaseClient || !currentUserId) { showAppToast(t('error_not_connected'), 'error'); return; }
    const title = document.getElementById('book-title-input').value.trim().slice(0, 200);
    if (!title) { showAppToast(t('books_title_required'), 'error'); return; }
    const pagesVal = parseInt(document.getElementById('book-pages-input').value, 10);
    const totalPages = pagesVal > 0 ? Math.min(20000, pagesVal) : null;
    const payload = {
        title,
        author: document.getElementById('book-author-input').value.trim().slice(0, 120) || null,
        total_pages: totalPages,
        cover_url: document.getElementById('book-cover-url').value || null,
        deadline: bookModalStatus === 'reading' ? (document.getElementById('book-deadline-input').value || null) : null,
    };
    const existing = editingBookId ? booksCache.find(b => b.id === editingBookId) : null;
    const newStatus = bookModalStatus;
    let pageDelta = 0;
    if (newStatus === 'reading') {
        const cur = Math.max(0, parseInt(document.getElementById('book-current-input').value, 10) || 0);
        payload.current_page = totalPages ? Math.min(totalPages, cur) : cur;
        // שינוי עמוד בספר שכבר נקרא נרשם ביומן הקריאה בדיוק כמו עדכון מהכרטיס (הורדה = תיקון)
        if (existing && (existing.status === 'reading' || existing.status === 'read')) pageDelta = payload.current_page - (Number(existing.current_page) || 0);
    }
    let bookId = editingBookId;
    if (existing) {
        const { error } = await supabaseClient.from('books').update(payload).eq('id', bookId);
        if (error) { showAppToast(t('error_adding_item') + error.message, 'error'); return; }
        Object.assign(existing, payload);
        if (pageDelta) await logBookPages(bookId, pageDelta, 'manual');
    } else {
        const maxOrder = booksCache.reduce((max, b) => Math.max(max, b.sort_order || 0), 0);
        const row = { ...payload, user_id: currentUserId, status: newStatus === 'read' ? 'to_read' : newStatus, sort_order: maxOrder + 10 };
        if (newStatus === 'reading') row.started_at = getLocalDateString();
        const { data, error } = await supabaseClient.from('books').insert(row).select().single();
        if (error) { showAppToast(t('error_adding_item') + error.message, 'error'); return; }
        booksCache.push(data);
        bookId = data.id;
    }
    closeModal('modal-book');
    const book = booksCache.find(b => b.id === bookId);
    booksActiveTab = newStatus;
    // מעבר ל"קראתי" עובר דרך החגיגה (דירוג + יעד הקריאה); מעבר אחר - רגיל
    if (newStatus === 'read' && book && book.status !== 'read') { renderBooks(); openBookFinish(bookId); return; }
    if (existing && book && book.status !== newStatus) { await moveBook(bookId, newStatus); return; }
    if (!existing) showAppToast(t('books_added_toast'));
    renderBooks();
    loadTodayTasks();
}

function deleteBook(bookId) {
    const book = booksCache.find(b => b.id === bookId);
    if (!book) return;
    showDangerConfirm(t('books_delete_title'), t('books_delete_confirm').replace('{title}', book.title), async () => {
        await supabaseClient.from('books').delete().eq('id', bookId);
        booksCache = booksCache.filter(b => b.id !== bookId);
        bookLogCache = bookLogCache.filter(l => l.book_id !== bookId);
        closeModal('modal-book');
        renderBooks();
        loadTodayTasks();
    });
}

// --- 🔎 חיפוש פרטי ספר תוך כדי הקלדה: לפי שם הספר, או לפי שם הסופר/ת (לפי בקשה מפורשת - "אם לא
// לפי הספר אז לפי הסופר") - כריכה, סופר, עמודים. מקור ראשון Open Library (חינמי, בלי מפתח); כשהוא
// לא מוצא מספיק (נפוץ בספרים בעברית) - גם Google Books, דרך פונקציית השרת book-lookup שמחזיקה את
// המפתח. תוצאה מ-Google מוצגת עם הלוגו "Powered by Google" וקישור לדף הספר ב-Google Books (דרישת
// התנאים שלהם). הקרדיט הכללי לשני המקורות - במדיניות הפרטיות, לא על המסך (לפי בקשה מפורשת) ---
let bookLookupTimer = null;
let bookLookupSeq = 0;
const BOOK_RTL_SCRIPT = /[֐-׿؀-ۿ]/;
function onBookTitleInput() { scheduleBookLookup('title'); }
function onBookAuthorInput() { scheduleBookLookup('author'); }
function scheduleBookLookup(mode) {
    clearTimeout(bookLookupTimer);
    const input = document.getElementById(mode === 'author' ? 'book-author-input' : 'book-title-input');
    const q = input ? input.value.trim() : '';
    if (q.length < 3) { hideBookLookup(); return; }
    bookLookupTimer = setTimeout(() => runBookLookup(q, mode), 650);
}
function hideBookLookup() {
    const box = document.getElementById('book-lookup-results');
    if (box) { box.innerHTML = ''; box.classList.add('hidden'); }
}
function bookLookupKey(b) { return `${b.title}|${b.author}`.toLowerCase().replace(/[^\p{L}\p{N}|]+/gu, ' ').trim(); }

async function fetchOpenLibraryBooks(q, mode, author) {
    const params = mode === 'author' ? `author=${encodeURIComponent(q)}`
        : author ? `title=${encodeURIComponent(q)}&author=${encodeURIComponent(author)}`
        : `q=${encodeURIComponent(q)}`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
        const res = await fetch(`https://openlibrary.org/search.json?${params}&limit=8&fields=title,author_name,number_of_pages_median,cover_i`, { signal: ctrl.signal });
        if (!res.ok) return [];
        const json = await res.json();
        return (json.docs || []).filter(d => d.title).map(d => ({
            title: d.title,
            author: (d.author_name || [])[0] || '',
            pages: d.number_of_pages_median || null,
            cover: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : '',
            thumb: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-S.jpg` : '',
            source: 'ol',
        }));
    } catch { return []; } finally { clearTimeout(timer); }
}

async function fetchGoogleBooks(q, mode, author) {
    if (!supabaseClient || typeof getSupabaseAccessToken !== 'function') return [];
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
        const token = await getSupabaseAccessToken();
        if (!token) return [];
        const res = await fetch(`${SUPABASE_URL}/functions/v1/book-lookup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ q, mode, author: author || '' }),
            signal: ctrl.signal,
        });
        if (!res.ok) return [];
        const json = await res.json();
        return (json.items || []).filter(b => b && b.title).map(b => ({ ...b, source: 'google' }));
    } catch { return []; } finally { clearTimeout(timer); }
}

// החיפוש עצמו - משותף לפינת הקריאה ולחלון "+ ציטוט" (secret-places.js). stale() = הוקלד כבר משהו
// חדש, אז מחזירים null ולא מציגים תוצאות ישנות
async function bookSearchOnline(q, mode, author, stale) {
    const ol = await fetchOpenLibraryBooks(q, mode, author);
    if (stale()) return null;
    // Open Library מצא מעט, או שמחפשים בעברית/ערבית (שם הוא חלש) - גם Google Books.
    // בעברית/ערבית - התוצאות של Google קודם
    const rtl = BOOK_RTL_SCRIPT.test(q + author);
    if (ol.length >= 3 && !rtl) return ol;
    const google = await fetchGoogleBooks(q, mode, author);
    if (stale()) return null;
    const merged = [];
    const seen = new Set();
    (rtl ? [...google, ...ol] : [...ol, ...google]).forEach(b => {
        const key = bookLookupKey(b);
        if (!seen.has(key)) { seen.add(key); merged.push(b); }
    });
    return merged;
}

async function runBookLookup(q, mode) {
    const seq = ++bookLookupSeq;
    const author = mode === 'title' ? document.getElementById('book-author-input').value.trim() : '';
    const results = await bookSearchOnline(q, mode, author, () => seq !== bookLookupSeq);
    if (results) renderBookLookup(results.slice(0, 6), mode);
}

// שורת תוצאה אחת (כריכה, שם, מי שכתב, עמודים) + קישור ל-Google Books בתוצאה משם (דרישת התנאים שלהם)
function bookLookupRow(doc, onPick) {
    const row = document.createElement('div');
    row.className = 'book-lookup-row';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'book-lookup-item';
    const meta = [doc.author, doc.pages ? t('books_pages_count').replace('{n}', bookFmt(doc.pages)) : ''].filter(Boolean).join(' · ');
    btn.innerHTML = `${doc.thumb ? `<img src="${bookEsc(doc.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="book-lookup-noimg">${bookIcon('closed')}</span>`}
        <span class="book-lookup-text"><span class="book-lookup-title">${bookEsc(doc.title)}</span><span class="book-lookup-meta">${bookEsc(meta)}</span></span>`;
    btn.onclick = () => onPick(doc);
    row.appendChild(btn);
    if (doc.source === 'google' && doc.link) {
        const link = document.createElement('a');
        link.className = 'book-lookup-link';
        link.href = doc.link;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Google Books ↗';
        row.appendChild(link);
    }
    return row;
}
function bookLookupPoweredHtml(docs) {
    return docs.some(d => d.source === 'google') ? '<div class="book-lookup-powered"><img src="powered-by-google.png" alt="Powered by Google" width="62" height="30"></div>' : '';
}

function renderBookLookup(docs, mode) {
    const box = document.getElementById('book-lookup-results');
    if (!box) return;
    // התוצאות מופיעות מתחת לשדה שמקלידים בו - שם הספר או הסופר/ת
    const anchor = document.getElementById(mode === 'author' ? 'book-author-input' : 'book-title-input');
    if (anchor && anchor.nextElementSibling !== box) anchor.insertAdjacentElement('afterend', box);
    const authorEmpty = !document.getElementById('book-author-input').value.trim();
    // לא נמצא לפי השם - מציעים לחפש לפי הסופר/ת (שם בעברית נמצא הרבה יותר בקלות)
    if (!docs.length) {
        if (mode !== 'title') { hideBookLookup(); return; }
        box.innerHTML = `<p class="book-lookup-hint">${bookEsc(t('books_lookup_none'))}</p>`;
        box.classList.remove('hidden');
        return;
    }
    box.innerHTML = `<p class="book-lookup-hint">${bookEsc(t(mode === 'author' ? 'books_lookup_hint_author' : 'books_lookup_hint'))}</p>`;
    docs.forEach(doc => box.appendChild(bookLookupRow(doc, d => applyBookLookup(d, mode))));
    if (mode === 'title' && authorEmpty) box.insertAdjacentHTML('beforeend', `<p class="book-lookup-more">${bookEsc(t('books_lookup_try_author'))}</p>`);
    box.insertAdjacentHTML('beforeend', bookLookupPoweredHtml(docs));
    box.classList.remove('hidden');
}

function applyBookLookup(doc, mode) {
    const titleInput = document.getElementById('book-title-input');
    const typed = titleInput.value.trim().toLowerCase();
    // חיפוש לפי סופר/ת: הספר שנבחר הוא השם. לפי שם: השם שהוקלד נשאר, אלא אם הוא חלק מהשם שנמצא
    if (mode === 'author' || !typed || doc.title.toLowerCase().includes(typed)) titleInput.value = doc.title;
    if (doc.author) document.getElementById('book-author-input').value = doc.author;
    if (doc.pages) document.getElementById('book-pages-input').value = doc.pages;
    document.getElementById('book-cover-url').value = doc.cover || '';
    hideBookLookup();
}

// --- 🎯 חיבור ליעד קריאה מ"היעדים שלי" ---
function openBooksGoalPicker() {
    const wrap = document.getElementById('books-goal-options');
    const hint = document.getElementById('books-goal-none-hint');
    if (!wrap) return;
    const goals = visionGoalsCache.filter(g => g.track_type === 'number' && (!g.is_achieved || g.id === booksGoalId));
    wrap.innerHTML = '';
    goals.forEach(goal => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'vision-goal-category-chip' + (goal.id === booksGoalId ? ' selected' : '');
        chip.classList.add('book-status-chip');
        chip.innerHTML = `${bookIcon('target')}<span>${bookEsc(`${goal.title} · ${visionFmt(goal.current_value || 0)}/${visionFmt(goal.target_value || 0)}`)}</span>`;
        chip.onclick = () => selectBooksGoal(goal.id);
        wrap.appendChild(chip);
    });
    const none = document.createElement('button');
    none.type = 'button';
    none.className = 'vision-goal-category-chip' + (!booksGoalId ? ' selected' : '');
    none.textContent = t('books_goal_none');
    none.onclick = () => selectBooksGoal(null);
    wrap.appendChild(none);
    hint.classList.toggle('hidden', goals.length > 0);
    openModal('modal-books-goal-picker');
}

async function selectBooksGoal(goalId) {
    booksGoalId = goalId;
    closeModal('modal-books-goal-picker');
    renderBooksGoalChip();
    if (supabaseClient && currentUserId) {
        await supabaseClient.from('user_premium').upsert({ user_id: currentUserId, username: currentUsername, books_goal_id: goalId }, { onConflict: 'user_id' });
    }
    if (goalId) showAppToast(t('books_goal_linked_toast'));
}

// --- 📖 משימת הקריאה היומית בהצצה להיום (ספר בקריאה עם דד-ליין) ---
// ✓ מוסיף את העמודים של היום לספר; ביטול ה-✓ מחזיר רק את מה שנוסף מההצצה
function getPeekBookTaskItems() {
    const items = booksCache.filter(b => b.status === 'reading' && b.deadline).map(book => {
        const pace = bookDailyPace(book);
        if (!pace) return null;
        return {
            icon: '📖', text: t('books_peek_task').replace('{n}', bookFmt(pace)), tag: book.title,
            done: bookPagesReadToday(book.id) >= pace,
            toggle: checked => toggleBookPeekTask(book.id, checked, pace),
        };
    }).filter(Boolean);
    // 💬 משפט לתרגול השבוע - כל יום משבעת הימים, ✓ = קראתי אותו היום
    const today = getLocalDateString();
    quotePracticeActive(today).forEach(p => items.push({
        icon: '💬', text: p.text, tag: t('quote_practice_tag').replace('{n}', quotePracticeDayOf(p, today)),
        done: (p.done || []).includes(today),
        toggle: checked => quotePracticeToggle(p.id, checked),
    }));
    return items;
}

// --- 💬 משפט מספר לתרגול שבוע (החלטתה 2026-12-12: משפט מהספר → ציטוט → "לתרגל השבוע" → "היום שלי" 7 ימים) ---
// נשמר בהגדרות החשבון (calPrefs.quotePractice - אותו דבר בכל המכשירים, בלי טבלה חדשה): [{ id (של הציטוט), text, book,
// from (התאריך שהתחיל), done: [תאריכים שסומנו] }]. עד 3 בבת אחת; אחרי 7 ימים הוא יורד לבד (ונמחק בשמירה הבאה)
const QUOTE_PRACTICE_DAYS = 7;
const QUOTE_PRACTICE_MAX = 3;
function quotePracticeDayOf(p, today = getLocalDateString()) {
    if (!p || !/^\d{4}-\d{2}-\d{2}$/.test(p.from || '')) return 0;
    return Math.round((new Date(`${today}T12:00:00`) - new Date(`${p.from}T12:00:00`)) / 864e5) + 1;
}
function quotePracticeActive(today = getLocalDateString()) {
    const list = typeof calPrefs !== 'undefined' && calPrefs && Array.isArray(calPrefs.quotePractice) ? calPrefs.quotePractice : [];
    return list.filter(p => {
        const n = p && p.id && p.text ? quotePracticeDayOf(p, today) : 0;
        return n >= 1 && n <= QUOTE_PRACTICE_DAYS;
    });
}
function quotePracticeOf(quoteId) { return quotePracticeActive().find(p => p.id === quoteId) || null; }
function quotePracticeSave(list) {
    if (typeof calSavePrefs === 'function') calSavePrefs({ quotePractice: list.map(p => ({ id: p.id, text: p.text, book: p.book || '', from: p.from, done: (p.done || []).slice(-QUOTE_PRACTICE_DAYS) })) });
    if (typeof loadTodayTasks === 'function') loadTodayTasks();
}
function quotePracticeStart(q) {
    if (!q || !q.id || !String(q.quote || '').trim()) return false;
    const active = quotePracticeActive();
    if (active.some(p => p.id === q.id)) return true;
    if (active.length >= QUOTE_PRACTICE_MAX) { showAppToast(t('quote_practice_max'), 'error'); return false; }
    quotePracticeSave(active.concat({ id: q.id, text: String(q.quote).trim().slice(0, 1500), book: q.book_title || '', from: getLocalDateString(), done: [] }));
    showAppToast(t('quote_practice_toast'), 'success');
    return true;
}
function quotePracticeStop(quoteId) {
    const active = quotePracticeActive();
    if (active.some(p => p.id === quoteId)) quotePracticeSave(active.filter(p => p.id !== quoteId));
}
// עריכת הציטוט מעדכנת גם את המשפט שבתרגול
function quotePracticeSync(q) {
    const active = quotePracticeActive();
    const p = q && active.find(x => x.id === q.id);
    if (!p) return;
    p.text = String(q.quote || '').trim().slice(0, 1500) || p.text;
    p.book = q.book_title || '';
    quotePracticeSave(active);
}
function quotePracticeToggle(quoteId, checked) {
    const today = getLocalDateString();
    const active = quotePracticeActive(today);
    const p = active.find(x => x.id === quoteId);
    if (!p) return;
    const done = new Set(Array.isArray(p.done) ? p.done : []);
    if (checked) done.add(today); else done.delete(today);
    p.done = [...done].filter(d => d >= p.from && d <= today).sort();
    quotePracticeSave(active);
}

async function toggleBookPeekTask(bookId, checked, pace) {
    const book = booksCache.find(b => b.id === bookId);
    if (!book || !supabaseClient) return;
    if (checked) {
        const need = Math.max(0, pace - bookPagesReadToday(bookId));
        if (need > 0) await setBookPage(bookId, (Number(book.current_page) || 0) + need, 'peek');
        else loadTodayTasks();
        return;
    }
    const today = getLocalDateString();
    const fromPeek = bookLoggedToday(bookId, 'peek');
    if (fromPeek) {
        await supabaseClient.from('book_reading_log').delete().eq('user_id', currentUserId).eq('book_id', bookId).eq('log_date', today).eq('source', 'peek');
        bookLogCache = bookLogCache.filter(l => !(l.book_id === bookId && l.log_date === today && l.source === 'peek'));
        book.current_page = Math.max(0, (Number(book.current_page) || 0) - fromPeek);
        await supabaseClient.from('books').update({ current_page: book.current_page }).eq('id', bookId);
    }
    if (isBooksSectionOpen()) renderBooks();
    loadTodayTasks();
}
