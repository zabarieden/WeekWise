// 🎒 ספרים מומלצים בפינת הקריאה (בקשה מפורשת 2026-12-02, סעיף 8 - הבחירה שלה 2 + 4): תיק קטן שקופץ ליד הכותרת, ובתוכו
// קלסר שמדפדפים בו - דף תוכן ודף לכל אחת מ-20 הקטגוריות שאישרה, בכל אחת רבי מכר שעוזרים להתקדמות אישית (שם הספר המקורי ומי
// שכתב). הכריכה - מחיפוש הספרים שכבר יש בפינת הקריאה. "+ לקנות" מעביר ספר ל"לקנות" בפינת הקריאה. נגיעה בספר - הגב שלו (BREC_SUM)
'use strict';
const BOOK_RECS = [
    { id: 'habits', icon: '🔁', books: [
        ['Atomic Habits', 'James Clear'], ['The Power of Habit', 'Charles Duhigg'], ['Tiny Habits', 'BJ Fogg'], ['Good Habits, Bad Habits', 'Wendy Wood'],
        ['The 7 Habits of Highly Effective People', 'Stephen R. Covey'], ['The Miracle Morning', 'Hal Elrod'], ['Mini Habits', 'Stephen Guise'], ['Better Than Before', 'Gretchen Rubin'],
        ['The Compound Effect', 'Darren Hardy'], ['Make Your Bed', 'William H. McRaven'], ['The 5 Second Rule', 'Mel Robbins'], ['Indistractable', 'Nir Eyal'],
    ] },
    { id: 'motivation', icon: '🚀', books: [
        ['Mindset', 'Carol S. Dweck'], ['Grit', 'Angela Duckworth'], ["Can't Hurt Me", 'David Goggins'], ['Think and Grow Rich', 'Napoleon Hill'],
        ['The Magic of Thinking Big', 'David J. Schwartz'], ['Awaken the Giant Within', 'Tony Robbins'], ['The Success Principles', 'Jack Canfield'], ['Outliers', 'Malcolm Gladwell'],
        ['The Let Them Theory', 'Mel Robbins'], ['Ego Is the Enemy', 'Ryan Holiday'], ['The Obstacle Is the Way', 'Ryan Holiday'], ['Relentless', 'Tim S. Grover'],
    ] },
    { id: 'confidence', icon: '💪', books: [
        ['The Six Pillars of Self-Esteem', 'Nathaniel Branden'], ['The Confidence Code', 'Katty Kay, Claire Shipman'], ['You Are a Badass', 'Jen Sincero'], ['Daring Greatly', 'Brené Brown'],
        ['The Courage to Be Disliked', 'Ichiro Kishimi, Fumitake Koga'], ['Self-Compassion', 'Kristin Neff'], ['The Confidence Gap', 'Russ Harris'], ['Presence', 'Amy Cuddy'],
        ['Quiet', 'Susan Cain'], ['Playing Big', 'Tara Mohr'], ['Feel the Fear and Do It Anyway', 'Susan Jeffers'], ['How to Be Yourself', 'Ellen Hendriksen'],
    ] },
    { id: 'money', icon: '💰', books: [
        ['Rich Dad Poor Dad', 'Robert T. Kiyosaki'], ['The Psychology of Money', 'Morgan Housel'], ['The Intelligent Investor', 'Benjamin Graham'], ['I Will Teach You to Be Rich', 'Ramit Sethi'],
        ['The Total Money Makeover', 'Dave Ramsey'], ['The Richest Man in Babylon', 'George S. Clason'], ['Your Money or Your Life', 'Vicki Robin, Joe Dominguez'], ['The Millionaire Next Door', 'Thomas J. Stanley, William D. Danko'],
        ['The Little Book of Common Sense Investing', 'John C. Bogle'], ['A Random Walk Down Wall Street', 'Burton G. Malkiel'], ['The Simple Path to Wealth', 'JL Collins'], ['Die with Zero', 'Bill Perkins'],
    ] },
    { id: 'couples', icon: '💞', books: [
        ['The 5 Love Languages', 'Gary Chapman'], ['Hold Me Tight', 'Sue Johnson'], ['The Seven Principles for Making Marriage Work', 'John M. Gottman, Nan Silver'], ['Attached', 'Amir Levine, Rachel Heller'],
        ['Men Are from Mars, Women Are from Venus', 'John Gray'], ['Mating in Captivity', 'Esther Perel'], ['Getting the Love You Want', 'Harville Hendrix'], ['Eight Dates', 'John Gottman, Julie Schwartz Gottman'],
        ['Love Sense', 'Sue Johnson'], ['How to Not Die Alone', 'Logan Ury'], ['Us', 'Terrence Real'], ['Fight Right', 'Julie Schwartz Gottman, John Gottman'],
    ] },
    { id: 'parenting', icon: '🧸', books: [
        ['How to Talk So Kids Will Listen & Listen So Kids Will Talk', 'Adele Faber, Elaine Mazlish'], ['The Whole-Brain Child', 'Daniel J. Siegel, Tina Payne Bryson'], ['No-Drama Discipline', 'Daniel J. Siegel, Tina Payne Bryson'], ['Siblings Without Rivalry', 'Adele Faber, Elaine Mazlish'],
        ['The Explosive Child', 'Ross W. Greene'], ['Good Inside', 'Becky Kennedy'], ['Hunt, Gather, Parent', 'Michaeleen Doucleff'], ['Positive Discipline', 'Jane Nelsen'],
        ['The Book You Wish Your Parents Had Read', 'Philippa Perry'], ['Peaceful Parent, Happy Kids', 'Laura Markham'], ['Unconditional Parenting', 'Alfie Kohn'], ['Raising an Emotionally Intelligent Child', 'John Gottman'],
    ] },
    { id: 'health', icon: '🥗', books: [
        ['How Not to Die', 'Michael Greger'], ['In Defense of Food', 'Michael Pollan'], ['Outlive', 'Peter Attia'], ['The Blue Zones', 'Dan Buettner'],
        ['Glucose Revolution', 'Jessie Inchauspé'], ['Food Rules', 'Michael Pollan'], ['The Obesity Code', 'Jason Fung'], ['Intuitive Eating', 'Evelyn Tribole, Elyse Resch'],
        ['Salt Sugar Fat', 'Michael Moss'], ['Ultra-Processed People', 'Chris van Tulleken'], ['The Body', 'Bill Bryson'], ['Spoon-Fed', 'Tim Spector'],
    ] },
    { id: 'sleep', icon: '🌙', books: [
        ['Why We Sleep', 'Matthew Walker'], ['The Sleep Revolution', 'Arianna Huffington'], ['The Power of When', 'Michael Breus'], ['Sleep Smarter', 'Shawn Stevenson'],
        ['Breath', 'James Nestor'], ['The Power of Full Engagement', 'Jim Loehr, Tony Schwartz'], ['Rest', 'Alex Soojung-Kim Pang'], ['The Nocturnal Brain', 'Guy Leschziner'],
        ['Burnout', 'Emily Nagoski, Amelia Nagoski'], ['The Sleep Solution', 'W. Chris Winter'], ['Fully Charged', 'Tom Rath'], ['Eat Move Sleep', 'Tom Rath'],
    ] },
    { id: 'calm', icon: '🧘', books: [
        ['The Power of Now', 'Eckhart Tolle'], ['Wherever You Go, There You Are', 'Jon Kabat-Zinn'], ['The Miracle of Mindfulness', 'Thich Nhat Hanh'], ['10% Happier', 'Dan Harris'],
        ['Full Catastrophe Living', 'Jon Kabat-Zinn'], ['Radical Acceptance', 'Tara Brach'], ['The Untethered Soul', 'Michael A. Singer'], ['A New Earth', 'Eckhart Tolle'],
        ['Peace Is Every Step', 'Thich Nhat Hanh'], ['Stillness Is the Key', 'Ryan Holiday'], ['Real Happiness', 'Sharon Salzberg'], ['Mindfulness: An Eight-Week Plan for Finding Peace in a Frantic World', 'Mark Williams, Danny Penman'],
    ] },
    { id: 'productivity', icon: '⏳', books: [
        ['Getting Things Done', 'David Allen'], ['Deep Work', 'Cal Newport'], ['Eat That Frog!', 'Brian Tracy'], ['Essentialism', 'Greg McKeown'],
        ['Four Thousand Weeks', 'Oliver Burkeman'], ['The ONE Thing', 'Gary Keller, Jay Papasan'], ['Make Time', 'Jake Knapp, John Zeratsky'], ['The 4-Hour Workweek', 'Timothy Ferriss'],
        ['Slow Productivity', 'Cal Newport'], ['Hyperfocus', 'Chris Bailey'], ['The Productivity Project', 'Chris Bailey'], ['Feel-Good Productivity', 'Ali Abdaal'],
    ] },
    { id: 'career', icon: '💼', books: [
        ['Start with Why', 'Simon Sinek'], ['Leaders Eat Last', 'Simon Sinek'], ['Dare to Lead', 'Brené Brown'], ['Lean In', 'Sheryl Sandberg'],
        ['Good to Great', 'Jim Collins'], ['The 21 Irrefutable Laws of Leadership', 'John C. Maxwell'], ['Radical Candor', 'Kim Scott'], ['The Five Dysfunctions of a Team', 'Patrick Lencioni'],
        ["What Got You Here Won't Get You There", 'Marshall Goldsmith'], ['Designing Your Life', 'Bill Burnett, Dave Evans'], ["So Good They Can't Ignore You", 'Cal Newport'], ['Extreme Ownership', 'Jocko Willink, Leif Babin'],
    ] },
    { id: 'communication', icon: '🗣️', books: [
        ['How to Win Friends and Influence People', 'Dale Carnegie'], ['Influence', 'Robert B. Cialdini'], ['Crucial Conversations', 'Kerry Patterson, Joseph Grenny, Ron McMillan, Al Switzler'], ['Never Split the Difference', 'Chris Voss'],
        ['Nonviolent Communication', 'Marshall B. Rosenberg'], ['Difficult Conversations', 'Douglas Stone, Bruce Patton, Sheila Heen'], ['Talk Like TED', 'Carmine Gallo'], ['Made to Stick', 'Chip Heath, Dan Heath'],
        ['Emotional Intelligence', 'Daniel Goleman'], ['Supercommunicators', 'Charles Duhigg'], ['Thanks for the Feedback', 'Douglas Stone, Sheila Heen'], ['Getting to Yes', 'Roger Fisher, William Ury'],
    ] },
    { id: 'creativity', icon: '🎨', books: [
        ['Big Magic', 'Elizabeth Gilbert'], ["The Artist's Way", 'Julia Cameron'], ['Steal Like an Artist', 'Austin Kleon'], ['The War of Art', 'Steven Pressfield'],
        ['The Creative Act', 'Rick Rubin'], ['Creativity, Inc.', 'Ed Catmull'], ['Show Your Work!', 'Austin Kleon'], ['Bird by Bird', 'Anne Lamott'],
        ['Keep Going', 'Austin Kleon'], ['Originals', 'Adam Grant'], ['Flow', 'Mihaly Csikszentmihalyi'], ['Lateral Thinking', 'Edward de Bono'],
    ] },
    { id: 'resilience', icon: '🌱', books: [
        ['Option B', 'Sheryl Sandberg, Adam Grant'], ['Resilient', 'Rick Hanson'], ['Emotional Agility', 'Susan David'], ['The Body Keeps the Score', 'Bessel van der Kolk'],
        ['Feeling Good', 'David D. Burns'], ['Rising Strong', 'Brené Brown'], ['The Happiness Trap', 'Russ Harris'], ['Lost Connections', 'Johann Hari'],
        ['What Happened to You?', 'Bruce D. Perry, Oprah Winfrey'], ['Atlas of the Heart', 'Brené Brown'], ['When Things Fall Apart', 'Pema Chödrön'], ['Maybe You Should Talk to Someone', 'Lori Gottlieb'],
    ] },
    { id: 'happiness', icon: '🌞', books: [
        ['The Happiness Project', 'Gretchen Rubin'], ['The Book of Joy', 'Dalai Lama, Desmond Tutu, Douglas Abrams'], ['Authentic Happiness', 'Martin E. P. Seligman'], ['The How of Happiness', 'Sonja Lyubomirsky'],
        ['The Happiness Advantage', 'Shawn Achor'], ['Stumbling on Happiness', 'Daniel Gilbert'], ['The Little Book of Hygge', 'Meik Wiking'], ['Joyful', 'Ingrid Fetell Lee'],
        ['Flourish', 'Martin E. P. Seligman'], ['The Art of Happiness', 'Dalai Lama, Howard C. Cutler'], ['Happier', 'Tal Ben-Shahar'], ['Happy Money', 'Elizabeth Dunn, Michael Norton'],
    ] },
    { id: 'thinking', icon: '🧠', books: [
        ['Thinking, Fast and Slow', 'Daniel Kahneman'], ['Sapiens', 'Yuval Noah Harari'], ['Think Again', 'Adam Grant'], ['Make It Stick', 'Peter C. Brown, Henry L. Roediger III, Mark A. McDaniel'],
        ['Ultralearning', 'Scott H. Young'], ['A Mind for Numbers', 'Barbara Oakley'], ['The Art of Thinking Clearly', 'Rolf Dobelli'], ['Range', 'David Epstein'],
        ['Peak', 'Anders Ericsson, Robert Pool'], ['Moonwalking with Einstein', 'Joshua Foer'], ['Factfulness', 'Hans Rosling'], ['Limitless', 'Jim Kwik'],
    ] },
    { id: 'startup', icon: '💡', books: [
        ['The Lean Startup', 'Eric Ries'], ['Zero to One', 'Peter Thiel'], ['The E-Myth Revisited', 'Michael E. Gerber'], ['Shoe Dog', 'Phil Knight'],
        ['The $100 Startup', 'Chris Guillebeau'], ['Rework', 'Jason Fried, David Heinemeier Hansson'], ['The Hard Thing About Hard Things', 'Ben Horowitz'], ['$100M Offers', 'Alex Hormozi'],
        ['Profit First', 'Mike Michalowicz'], ['Blue Ocean Strategy', 'W. Chan Kim, Renée Mauborgne'], ['Purple Cow', 'Seth Godin'], ['Company of One', 'Paul Jarvis'],
    ] },
    { id: 'minimalism', icon: '🧺', books: [
        ['The Life-Changing Magic of Tidying Up', 'Marie Kondo'], ['Goodbye, Things', 'Fumio Sasaki'], ['The More of Less', 'Joshua Becker'], ['Digital Minimalism', 'Cal Newport'],
        ['The Gentle Art of Swedish Death Cleaning', 'Margareta Magnusson'], ['Decluttering at the Speed of Life', 'Dana K. White'], ['How to Keep House While Drowning', 'KC Davis'], ['The Joy of Less', 'Francine Jay'],
        ['Minimalism: Live a Meaningful Life', 'Joshua Fields Millburn, Ryan Nicodemus'], ['Outer Order, Inner Calm', 'Gretchen Rubin'], ['Spark Joy', 'Marie Kondo'], ['Clutterfree with Kids', 'Joshua Becker'],
    ] },
    { id: 'stories', icon: '✨', books: [
        ['The Alchemist', 'Paulo Coelho'], ['Tuesdays with Morrie', 'Mitch Albom'], ['Educated', 'Tara Westover'], ['Becoming', 'Michelle Obama'],
        ['I Am Malala', 'Malala Yousafzai'], ['The Diary of a Young Girl', 'Anne Frank'], ['Unbroken', 'Laura Hillenbrand'], ['Born a Crime', 'Trevor Noah'],
        ['When Breath Becomes Air', 'Paul Kalanithi'], ['The Last Lecture', 'Randy Pausch'], ['The Boy, the Mole, the Fox and the Horse', 'Charlie Mackesy'], ['The Choice', 'Edith Eger'],
        ['Long Walk to Freedom', 'Nelson Mandela'], ['The Midnight Library', 'Matt Haig'],
    ] },
    { id: 'meaning', icon: '🧭', books: [
        ["Man's Search for Meaning", 'Viktor E. Frankl'], ['Ikigai', 'Héctor García, Francesc Miralles'], ['The Four Agreements', 'Don Miguel Ruiz'], ['The Road Less Traveled', 'M. Scott Peck'],
        ['The Top Five Regrets of the Dying', 'Bronnie Ware'], ['Siddhartha', 'Hermann Hesse'], ['The Second Mountain', 'David Brooks'], ['The Power of Meaning', 'Emily Esfahani Smith'],
        ['Being Mortal', 'Atul Gawande'], ['The Prophet', 'Kahlil Gibran'], ['A Man Called Ove', 'Fredrik Backman'], ['The Little Prince', 'Antoine de Saint-Exupéry'],
    ] },
];

// ---------- התיק: זכוכית ורודה עם סוגר זהב (בקשתה 2026-12-03: "תיק ורוד... זכוכיתי") ----------
const BREC_BAG_SVG = '<svg class="brec-bag-svg" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><defs><linearGradient id="brec-bag-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdf2f8" stop-opacity=".95"/><stop offset=".55" stop-color="#f9a8d4" stop-opacity=".8"/><stop offset="1" stop-color="#ec4899" stop-opacity=".7"/></linearGradient><linearGradient id="brec-bag-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f472b6" stop-opacity=".9"/><stop offset="1" stop-color="#db2777" stop-opacity=".8"/></linearGradient></defs><path d="M14.5 12.5a5.5 5.5 0 0 1 11 0" fill="none" stroke="#db2777" stroke-width="3" stroke-linecap="round"/><rect x="6.5" y="12" width="27" height="22" rx="6.5" fill="url(#brec-bag-g)" stroke="#db2777" stroke-width="1.2"/><path d="M6.5 18.5c0-3.6 2.9-6.5 6.5-6.5h14c3.6 0 6.5 2.9 6.5 6.5v.8c-4 3.9-8.4 5.9-13.5 5.9S10.5 23.2 6.5 19.3z" fill="url(#brec-bag-f)" stroke="#db2777" stroke-width="1"/><rect x="18" y="21.5" width="4" height="5" rx="1.2" fill="#fcd34d" stroke="#d97706" stroke-width=".8"/><path d="M10.2 22.5v7" stroke="#fff" stroke-opacity=".8" stroke-width="1.6" stroke-linecap="round"/><path d="M11 15.2c1-.9 2.2-1.3 3.6-1.3" stroke="#fff" stroke-opacity=".75" stroke-width="1.3" stroke-linecap="round" fill="none"/><path d="M31.5 5l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z" fill="#fcd34d"/></svg>';
document.querySelectorAll('.brec-bag-slot').forEach(s => { s.innerHTML = BREC_BAG_SVG; });

// ---------- הקלסר ----------
let brecPage = 0;            // 0 = תוכן, 1..20 = הקטגוריות
let brecBusy = false;
let brecAudio = null;
const BREC_COVERS_KEY = 'weekwise_brec_covers';   // מזהה הכריכה לכל ספר (מידע ציבורי, לא של המשתמש)
const BREC_CHEV = d => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function brecEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function brecCovers() { try { return JSON.parse(localStorage.getItem(BREC_COVERS_KEY) || '{}') || {}; } catch { return {}; } }
function brecKey(b) { return `${b[0]}|${b[1]}`.toLowerCase(); }
function brecHave(title) {
    const k = String(title || '').trim().toLowerCase();
    return (typeof booksCache !== 'undefined' && Array.isArray(booksCache) ? booksCache : []).some(b => String(b.title || '').trim().toLowerCase() === k);
}
function brecRtl() { return document.documentElement.dir === 'rtl'; }
function brecReduce() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } }

function openBookRecs() {
    document.querySelector('.brec-ov')?.remove();
    brecPage = 0;
    const ov = document.createElement('div');
    ov.className = 'brec-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', t('brec_title'));
    ov.innerHTML = `<div class="brec-binder">
        <div class="brec-rings" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <div class="brec-top"><b class="brec-title">${typeof BREC_BAG_SVG !== 'undefined' ? BREC_BAG_SVG : ''}${brecEsc(t('brec_title'))}</b><button type="button" class="brec-x" aria-label="${brecEsc(t('close_btn'))}">${BREC_CHEV('M6.5 6.5l11 11M17.5 6.5l-11 11')}</button></div>
        <div class="brec-page-wrap"><div class="brec-page"></div></div>
        <div class="brec-nav"><button type="button" class="brec-arrow" data-dir="-1" aria-label="${brecEsc(t('apptour_back'))}">${BREC_CHEV('M15 6l-6 6 6 6')}</button><span class="brec-count" aria-live="polite"></span><button type="button" class="brec-arrow" data-dir="1" aria-label="${brecEsc(t('apptour_next'))}">${BREC_CHEV('M9 6l6 6-6 6')}</button></div>
    </div>`;
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    const close = () => { ov.remove(); document.removeEventListener('keydown', key, true); };
    const key = e => {
        const back = document.querySelector('.brec-back');
        if (e.key === 'Escape') { e.preventDefault(); if (back) brecCloseBack(); else close(); }
        else if (back) return;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); brecTurn((e.key === 'ArrowLeft') === brecRtl() ? 1 : -1); }
    };
    document.addEventListener('keydown', key, true);
    ov.addEventListener('click', e => {
        if (e.target === ov || e.target.closest('.brec-x')) { close(); return; }
        if (e.target.closest('.brec-back-x')) { brecCloseBack(); return; }
        const arrow = e.target.closest('.brec-arrow');
        if (arrow) { brecTurn(Number(arrow.dataset.dir)); return; }
        const go = e.target.closest('[data-brec-go]');
        if (go) { brecGo(Number(go.dataset.brecGo), 1); return; }
        const open = e.target.closest('[data-brec-open]');
        if (open) { brecShowBack(Number(open.dataset.brecOpen)); return; }
        const buy = e.target.closest('[data-brec-buy]');
        if (buy) brecBuy(buy);
    });
    // החלקה כמו בקלסר: לכיוון הקריאה - הדף הבא
    const wrap = ov.querySelector('.brec-page-wrap');
    let sx = 0, sy = 0, on = false;
    wrap.addEventListener('touchstart', e => { if (e.touches.length !== 1 || document.querySelector('.brec-back')) { on = false; return; } on = true; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    wrap.addEventListener('touchend', e => {
        if (!on) return;
        on = false;
        const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
        brecTurn((dx < 0) !== brecRtl() ? 1 : -1);
    }, { passive: true });
    brecRender();
    ov.querySelector('.brec-x').focus({ preventScroll: true });
}

function brecTurn(dir) {
    const n = brecPage + dir;
    if (n < 0 || n > BOOK_RECS.length) return;
    brecGo(n, dir);
}
// דפדוף: הדף יוצא בסיבוב לצד הכריכה, והבא נכנס - עם קול קטן של דף. בלי תנועה - ישר לדף
function brecGo(n, dir) {
    if (brecBusy || n === brecPage) return;
    const page = document.querySelector('.brec-page');
    if (!page) return;
    brecFlipSound();
    if (brecReduce()) { brecPage = n; brecRender(); return; }
    brecBusy = true;
    const fwd = dir > 0;
    page.classList.add(fwd ? 'is-out-next' : 'is-out-prev');
    setTimeout(() => {
        brecPage = n;
        brecRender();
        page.classList.remove('is-out-next', 'is-out-prev');
        page.classList.add(fwd ? 'is-in-next' : 'is-in-prev');
        setTimeout(() => { page.classList.remove('is-in-next', 'is-in-prev'); brecBusy = false; }, 240);
    }, 170);
}
// קול רך של דף שמתהפך - רעש קצר ומסונן (בלי קובץ), רק אחרי נגיעה
function brecFlipSound() {
    try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        brecAudio = brecAudio || new AC();
        const ctx = brecAudio;
        const len = Math.floor(ctx.sampleRate * 0.16);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 2600;
        bp.Q.value = 0.8;
        const g = ctx.createGain();
        g.gain.value = 0.07;
        src.connect(bp).connect(g).connect(ctx.destination);
        src.start();
    } catch {}
}

function brecRender() {
    const page = document.querySelector('.brec-page');
    const count = document.querySelector('.brec-count');
    if (!page) return;
    brecCloseBack(true);
    const total = BOOK_RECS.length;
    if (count) count.innerHTML = brecPage ? `<bdi dir="ltr">${brecPage} / ${total}</bdi>` : '';
    document.querySelectorAll('.brec-arrow').forEach(b => { const d = Number(b.dataset.dir); b.disabled = brecPage + d < 0 || brecPage + d > total; });
    if (!brecPage) {
        page.innerHTML = `<h3 class="brec-cat">${brecEsc(t('brec_contents'))}</h3>
            <div class="brec-index">${BOOK_RECS.map((c, i) => `<button type="button" class="brec-tab" data-brec-go="${i + 1}" style="--tab-hue:${(i * 47) % 360}"><span class="brec-tab-ic" aria-hidden="true">${c.icon}</span><span class="brec-tab-name">${brecEsc(t('brec_cat_' + c.id))}</span></button>`).join('')}</div>`;
        page.scrollTop = 0;
        return;
    }
    const cat = BOOK_RECS[brecPage - 1];
    const covers = brecCovers();
    page.innerHTML = `<h3 class="brec-cat"><span aria-hidden="true">${cat.icon}</span> ${brecEsc(t('brec_cat_' + cat.id))}</h3>
        <div class="brec-grid">${cat.books.map((b, i) => {
            const id = covers[brecKey(b)];
            const have = brecHave(b[0]);
            const hue = typeof bookHue === 'function' ? bookHue(b[0]) : 260;
            const face = `<span class="brec-cover${id ? '' : ' is-fallback'}" style="--book-hue:${hue}" data-brec-cover="${i}">${id ? `<img src="${brecEsc(`https://covers.openlibrary.org/b/id/${id}-M.jpg`)}" alt="" loading="lazy" onerror="this.parentNode.classList.add('is-fallback');this.remove();">` : ''}<span class="brec-cover-title" lang="en">${brecEsc(b[0])}</span></span>
                <b class="brec-bt" lang="en">${brecEsc(b[0])}</b><span class="brec-ba" lang="en">${brecEsc(b[1])}</span>`;
            return `<div class="brec-book">
                ${BREC_SUM ? `<button type="button" class="brec-open" data-brec-open="${i}">${face}</button>` : face}
                <button type="button" class="brec-buy${have ? ' is-added' : ''}" data-brec-buy="${i}" ${have ? 'disabled' : ''}>${brecEsc(have ? t('brec_added') : `+ ${t('books_tab_to_buy')}`)}</button>
            </div>`;
        }).join('')}</div>`;
    page.scrollTop = 0;
    brecLoadCovers(cat);
}
// כריכות: חיפוש אחד לכל ספר שעוד אין לו (4 בכל פעם), ונשמר במכשיר - הפעם הבאה מיידית
async function brecLoadCovers(cat) {
    const covers = brecCovers();
    const todo = cat.books.map((b, i) => [b, i]).filter(([b]) => !(brecKey(b) in covers));
    for (let k = 0; k < todo.length; k += 4) {
        await Promise.all(todo.slice(k, k + 4).map(async ([b, i]) => {
            let id = 0;
            try {
                const ctrl = new AbortController();
                const timer = setTimeout(() => ctrl.abort(), 8000);
                const res = await fetch(`https://openlibrary.org/search.json?title=${encodeURIComponent(b[0])}&author=${encodeURIComponent(b[1].split(',')[0])}&limit=1&fields=cover_i`, { signal: ctrl.signal });
                clearTimeout(timer);
                if (res.ok) { const j = await res.json(); id = (j.docs && j.docs[0] && j.docs[0].cover_i) || 0; }
            } catch { return; }
            const all = brecCovers();
            all[brecKey(b)] = id;
            try { localStorage.setItem(BREC_COVERS_KEY, JSON.stringify(all)); } catch {}
            if (!id || BOOK_RECS[brecPage - 1] !== cat) return;
            const slot = document.querySelector(`[data-brec-cover="${i}"]`);
            if (slot && !slot.querySelector('img')) {
                slot.classList.remove('is-fallback');
                slot.insertAdjacentHTML('afterbegin', `<img src="https://covers.openlibrary.org/b/id/${id}-M.jpg" alt="" loading="lazy" onerror="this.parentNode.classList.add('is-fallback');this.remove();">`);
            }
        }));
        if (BOOK_RECS[brecPage - 1] !== cat) return;
    }
}
// ---------- 📖 הגב של הספר (בקשתה 2026-12-15: "שלחיצה על הספר... יתן תקציר על הספר או שפשוט תהיה הכריכה האחורית") ----------
// כריכה אחורית אמיתית אין בשום מקום, אז נגיעה בספר הופכת אותו לגב שלו: השם, מי שכתב, ומה הספר - בשפה של האפליקציה.
// הטקסט נכתב פעם אחת לכל ספר ושפה בפונקציה book-summary ונשמר בשרת לכולם; במכשיר נשמר מה שכבר נקרא (טקסט ציבורי, כמו הכריכות)
let BREC_SUM = true;      // הטבלה book_summaries והפונקציה book-summary בשרת מ-2026-12-15 (באישורה)
const BREC_SUM_KEY = 'weekwise_brec_sum';
function brecSums() { try { return JSON.parse(localStorage.getItem(BREC_SUM_KEY) || '{}') || {}; } catch { return {}; } }
// null = לא נטען עכשיו; '' = אין טקסט לספר הזה
async function brecLoadSummary(b) {
    const k = `${currentLang}|${brecKey(b)}`;
    const mine = brecSums();
    // רק תיאור אמיתי נשמר במכשיר; "אין תיאור" נשאל שוב בפעם הבאה (בשרת זה מהטבלה, בלי AI) - אחרת תשובה ריקה אחת
    // הייתה נשארת לתמיד (2026-12-15: "לכל הספרים אין בכלל תיאור")
    if (typeof mine[k] === 'string' && mine[k]) return mine[k];
    if (!supabaseClient || typeof getSupabaseAccessToken !== 'function') return null;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 25000);
    try {
        const token = await getSupabaseAccessToken();
        if (!token) return null;
        const res = await fetch(`${SUPABASE_URL}/functions/v1/book-summary`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ title: b[0], author: b[1], lang: currentLang }),
            signal: ctrl.signal,
        });
        if (!res.ok) return null;
        const j = await res.json();
        if (typeof j.summary !== 'string') return null;
        if (!j.summary) return '';
        const all = brecSums();
        if (Object.keys(all).length > 600) Object.keys(all).forEach(x => delete all[x]);
        all[k] = j.summary;
        try { localStorage.setItem(BREC_SUM_KEY, JSON.stringify(all)); } catch {}
        return j.summary;
    } catch { return null; } finally { clearTimeout(timer); }
}
function brecShowBack(i) {
    const cat = BOOK_RECS[brecPage - 1];
    const b = cat && cat.books[i];
    const wrap = document.querySelector('.brec-page-wrap');
    if (!b || !wrap) return;
    brecCloseBack(true);
    const id = brecCovers()[brecKey(b)];
    const hue = typeof bookHue === 'function' ? bookHue(b[0]) : 260;
    const have = brecHave(b[0]);
    const back = document.createElement('div');
    back.className = 'brec-back';
    back.setAttribute('role', 'group');
    back.setAttribute('aria-label', b[0]);
    back.style.setProperty('--book-hue', hue);
    back.innerHTML = `<div class="brec-back-card">
        <button type="button" class="brec-back-x" aria-label="${brecEsc(t('apptour_back'))}">${BREC_CHEV('M15 6l-6 6 6 6')}</button>
        <div class="brec-back-head">
            <span class="brec-cover brec-back-thumb${id ? '' : ' is-fallback'}" style="--book-hue:${hue}">${id ? `<img src="${brecEsc(`https://covers.openlibrary.org/b/id/${id}-M.jpg`)}" alt="" onerror="this.parentNode.classList.add('is-fallback');this.remove();">` : ''}<span class="brec-cover-title" lang="en">${brecEsc(b[0])}</span></span>
            <div class="brec-back-names"><b lang="en">${brecEsc(b[0])}</b><span lang="en">${brecEsc(b[1])}</span></div>
        </div>
        <p class="brec-back-sum" lang="${brecEsc(currentLang)}" aria-live="polite"><span class="brec-dots" role="img" aria-label="…"><i></i><i></i><i></i></span></p>
        <button type="button" class="brec-buy${have ? ' is-added' : ''}" data-brec-buy="${i}" ${have ? 'disabled' : ''}>${brecEsc(have ? t('brec_added') : `+ ${t('books_tab_to_buy')}`)}</button>
    </div>`;
    wrap.appendChild(back);
    if (brecReduce()) back.classList.add('is-on');
    else requestAnimationFrame(() => requestAnimationFrame(() => back.classList.add('is-on')));
    back.querySelector('.brec-back-x').focus({ preventScroll: true });
    brecLoadSummary(b).then(txt => {
        const p = back.isConnected && back.querySelector('.brec-back-sum');
        if (!p) return;
        p.textContent = txt || t(txt === '' ? 'brec_sum_none' : 'brec_sum_fail');
        p.classList.toggle('is-empty', !txt);
    });
}
function brecCloseBack(now) {
    const back = document.querySelector('.brec-back');
    if (!back) return;
    const i = back.querySelector('[data-brec-buy]')?.dataset.brecBuy;
    if (now || brecReduce()) back.remove();
    else { back.classList.remove('is-on'); setTimeout(() => back.remove(), 260); }
    if (!now && i != null) document.querySelector(`.brec-page [data-brec-open="${i}"]`)?.focus({ preventScroll: true });
}
// "+ לקנות": הספר נכנס ל"לקנות" בפינת הקריאה, עם הכריכה
async function brecBuy(btn) {
    const cat = BOOK_RECS[brecPage - 1];
    const b = cat && cat.books[Number(btn.dataset.brecBuy)];
    if (!b || btn.disabled) return;
    if (brecHave(b[0])) { btn.disabled = true; btn.classList.add('is-added'); btn.textContent = t('brec_added'); showAppToast(t('brec_have')); return; }
    if (!supabaseClient || !currentUserId) { showAppToast(t('error_not_connected'), 'error'); return; }
    btn.disabled = true;
    const id = brecCovers()[brecKey(b)];
    const list = typeof booksCache !== 'undefined' && Array.isArray(booksCache) ? booksCache : [];
    const maxOrder = list.reduce((m, x) => Math.max(m, x.sort_order || 0), 0);
    const row = { title: b[0].slice(0, 200), author: b[1].slice(0, 120), cover_url: id ? `https://covers.openlibrary.org/b/id/${id}-M.jpg` : null, user_id: currentUserId, status: 'to_buy', sort_order: maxOrder + 10 };
    const { data, error } = await supabaseClient.from('books').insert(row).select().single();
    if (error) { btn.disabled = false; showAppToast(t('error_adding_item') + error.message, 'error'); return; }
    if (Array.isArray(list)) list.push(data);
    // גם הכפתור שבגב הספר וגם זה שבדף
    document.querySelectorAll(`.brec-ov [data-brec-buy="${btn.dataset.brecBuy}"]`).forEach(x => { x.disabled = true; x.classList.add('is-added'); x.textContent = t('brec_added'); });
    showAppToast(t('brec_added_toast').replace('{tab}', t('books_tab_to_buy')));
    if (typeof isBooksSectionOpen === 'function' && isBooksSectionOpen() && typeof renderBooks === 'function') renderBooks();
}
// התיק קופץ בנגיעה
document.addEventListener('pointerdown', e => {
    const bag = e.target.closest && e.target.closest('.brec-bag-btn');
    if (!bag) return;
    bag.classList.remove('is-hop');
    void bag.offsetWidth;
    bag.classList.add('is-hop');
}, true);
