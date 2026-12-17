// 🎒 ספרים מומלצים בפינת הקריאה (בקשה מפורשת 2026-12-02, סעיף 8): תיק קטן שקופץ ליד הכותרת, ובתוכו מדף ספרים (הבחירה שלה
// 2026-12-16, אפשרות 5): 20 הנושאים כתגיות למעלה, ומתחת הספרים של הנושא עומדים על מדפי עץ, 3 בשורה - רבי מכר שעוזרים
// להתקדמות אישית (שם הספר המקורי ומי שכתב). ה-＋ על ספר מעביר אותו ל"לקנות" בפינת הקריאה. נגיעה בספר - הגב שלו (BREC_SUM)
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
    // השלושה הראשונים - בקשתה 2026-12-17 ("חשוב שיהיה"): בוגל, המכתבים של באפט, ו"לחשוב מהר, לחשוב לאט" (שנמצא גם ב"חשיבה")
    { id: 'money', icon: '💰', books: [
        ['The Little Book of Common Sense Investing', 'John C. Bogle'], ['Berkshire Hathaway Letters to Shareholders', 'Warren Buffett'], ['Thinking, Fast and Slow', 'Daniel Kahneman'],
        ['Rich Dad Poor Dad', 'Robert T. Kiyosaki'], ['The Psychology of Money', 'Morgan Housel'], ['The Intelligent Investor', 'Benjamin Graham'], ['I Will Teach You to Be Rich', 'Ramit Sethi'],
        ['The Total Money Makeover', 'Dave Ramsey'], ['The Richest Man in Babylon', 'George S. Clason'], ['Your Money or Your Life', 'Vicki Robin, Joe Dominguez'], ['The Millionaire Next Door', 'Thomas J. Stanley, William D. Danko'],
        ['A Random Walk Down Wall Street', 'Burton G. Malkiel'], ['The Simple Path to Wealth', 'JL Collins'], ['Die with Zero', 'Bill Perkins'],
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
    { id: 'stories', icon: '🌟', books: [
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

// ---------- המדף ----------
let brecCat = 0;             // הנושא שעל המדף (0..19) - נשאר כשסוגרים ופותחים שוב
let brecBusy = false;
const BREC_COVERS_KEY = 'weekwise_brec_covers';   // מזהה הכריכה לכל ספר (מידע ציבורי, לא של המשתמש)
const BREC_CHEV = d => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const BREC_PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 6v12M6 12h12" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>';
const BREC_CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 12.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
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
    if (!(brecCat >= 0 && brecCat < BOOK_RECS.length)) brecCat = 0;
    brecBusy = false;
    const ov = document.createElement('div');
    ov.className = 'brec-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', t('brec_title'));
    ov.innerHTML = `<div class="brec-case">
        <div class="brec-top"><b class="brec-title">${BREC_BAG_SVG}${brecEsc(t('brec_title'))}</b><button type="button" class="brec-x" aria-label="${brecEsc(t('close_btn'))}">${BREC_CHEV('M6.5 6.5l11 11M17.5 6.5l-11 11')}</button></div>
        <div class="brec-tags" role="tablist" aria-label="${brecEsc(t('brec_title'))}">${BOOK_RECS.map((c, i) => `<button type="button" class="brec-tag" role="tab" id="brec-tag-${i}" aria-controls="brec-shelves" data-brec-go="${i}"><span class="brec-tag-ic" aria-hidden="true">${c.icon}</span><span class="brec-tag-name">${brecEsc(t('brec_cat_' + c.id))}</span></button>`).join('')}</div>
        <div class="brec-page-wrap"><div class="brec-page" id="brec-shelves" role="tabpanel"></div></div>
    </div>`;
    (document.querySelector('.phone-wrapper') || document.body).appendChild(ov);
    const close = () => { ov.remove(); document.removeEventListener('keydown', key, true); };
    const key = e => {
        const back = document.querySelector('.brec-back');
        if (e.key === 'Escape') { e.preventDefault(); if (back) brecCloseBack(); else close(); }
        else if (back) return;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            // חצים: הנושא הבא לכיוון הקריאה; כשהמיקוד על התגיות - הוא עובר לתגית החדשה
            if (e.target.closest && e.target.closest('input, textarea')) return;
            e.preventDefault();
            brecStep((e.key === 'ArrowLeft') === brecRtl() ? 1 : -1, !!(e.target.closest && e.target.closest('.brec-tag')));
        }
    };
    document.addEventListener('keydown', key, true);
    ov.addEventListener('click', e => {
        if (e.target === ov || e.target.closest('.brec-x')) { close(); return; }
        if (e.target.closest('.brec-back-x')) { brecCloseBack(); return; }
        const go = e.target.closest('[data-brec-go]');
        if (go) { brecGo(Number(go.dataset.brecGo)); return; }
        const buy = e.target.closest('[data-brec-buy]');
        if (buy) { brecBuy(buy); return; }
        const open = e.target.closest('[data-brec-open]');
        if (open) brecShowBack(Number(open.dataset.brecOpen));
    });
    // החלקה על המדף: לכיוון הקריאה - הנושא הבא
    const wrap = ov.querySelector('.brec-page-wrap');
    let sx = 0, sy = 0, on = false;
    wrap.addEventListener('touchstart', e => { if (e.touches.length !== 1 || document.querySelector('.brec-back')) { on = false; return; } on = true; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    wrap.addEventListener('touchend', e => {
        if (!on) return;
        on = false;
        const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
        brecStep((dx < 0) !== brecRtl() ? 1 : -1);
    }, { passive: true });
    brecRender();
    brecTagIntoView(false);
    ov.querySelector('.brec-x').focus({ preventScroll: true });
}

function brecStep(dir, focusTag) {
    const n = brecCat + dir;
    if (n < 0 || n >= BOOK_RECS.length) return;
    brecGo(n, focusTag);
}
// מעבר נושא: המדף נעלם רגע ונכנס מהצד של הנושא החדש. בלי תנועה - ישר
function brecGo(n, focusTag) {
    if (brecBusy || n === brecCat || !BOOK_RECS[n]) return;
    const page = document.querySelector('.brec-page');
    if (!page) return;
    const fwd = n > brecCat;
    brecCat = n;
    brecMarkTags(focusTag);
    brecTagIntoView(!brecReduce());
    if (brecReduce()) { brecRender(); return; }
    brecBusy = true;
    page.classList.add('is-out');
    setTimeout(() => {
        brecRender();
        page.classList.remove('is-out');
        page.classList.add(fwd ? 'is-in-next' : 'is-in-prev');
        setTimeout(() => { page.classList.remove('is-in-next', 'is-in-prev'); brecBusy = false; }, 260);
    }, 110);
}
function brecMarkTags(focusTag) {
    document.querySelectorAll('.brec-tag').forEach((b, i) => {
        const on = i === brecCat;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
        if (on && focusTag) b.focus({ preventScroll: true });
    });
    document.querySelector('.brec-page')?.setAttribute('aria-labelledby', 'brec-tag-' + brecCat);
}
function brecTagIntoView(smooth) {
    const tag = document.getElementById('brec-tag-' + brecCat);
    if (tag) tag.scrollIntoView({ block: 'nearest', inline: 'center', behavior: smooth ? 'smooth' : 'auto' });
}
// שם ספר על כריכה בלי תמונה: הגופן קטן עד שהשם נכנס כולו (Supercommunicators על ספר צר), ורק אם עדיין לא - נשבר באמצע מילה
function brecFit(el) {
    if (!el || !el.isConnected || !el.clientWidth) return;
    el.style.fontSize = '';
    el.style.overflowWrap = '';
    let fs = parseFloat(getComputedStyle(el).fontSize) || 11;
    const over = () => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;
    for (let n = 0; over() && fs > 8 && n < 12; n++) { fs -= .5; el.style.fontSize = fs + 'px'; }
    if (over()) el.style.overflowWrap = 'anywhere';
}
function brecFitAll() { document.querySelectorAll('.brec-ov .brec-cover.is-fallback .brec-cover-title').forEach(brecFit); }
function brecCoverFailed(img) {
    const cover = img.parentNode;
    cover.classList.add('is-fallback');
    img.remove();
    brecFit(cover.querySelector('.brec-cover-title'));
}
function brecPlusHtml(b, i, have) {
    const lbl = have ? t('brec_added') : `+ ${t('books_tab_to_buy')}`;
    return `<button type="button" class="brec-plus${have ? ' is-added' : ''}" data-brec-buy="${i}" ${have ? 'disabled' : ''} aria-label="${brecEsc(`${lbl} – ${b[0]}`)}" title="${brecEsc(lbl)}">${have ? BREC_CHECK : BREC_PLUS}</button>`;
}

function brecRender() {
    const page = document.querySelector('.brec-page');
    if (!page) return;
    brecCloseBack(true);
    brecMarkTags(false);
    const cat = BOOK_RECS[brecCat];
    const covers = brecCovers();
    const rows = [];
    for (let k = 0; k < cat.books.length; k += 3) rows.push(cat.books.slice(k, k + 3).map((b, j) => [b, k + j]));
    page.innerHTML = `<div class="brec-shelves">${rows.map(r => `<div class="brec-shelf">${r.map(([b, i]) => {
        const id = covers[brecKey(b)];
        const hue = typeof bookHue === 'function' ? bookHue(b[0]) : 260;
        const face = `<span class="brec-cover${id ? '' : ' is-fallback'}" style="--book-hue:${hue}" data-brec-cover="${i}">${id ? `<img src="${brecEsc(`https://covers.openlibrary.org/b/id/${id}-M.jpg`)}" alt="" loading="lazy" onerror="brecCoverFailed(this)">` : ''}<span class="brec-cover-title" lang="en" aria-hidden="true">${brecEsc(b[0])}</span></span>`;
        const name = `${b[0]} – ${b[1]}`;
        return `<div class="brec-book">${BREC_SUM
            ? `<button type="button" class="brec-open" data-brec-open="${i}" aria-label="${brecEsc(name)}" lang="en">${face}</button>`
            : `<span class="brec-open" role="img" aria-label="${brecEsc(name)}" lang="en">${face}</span>`}${brecPlusHtml(b, i, brecHave(b[0]))}</div>`;
    }).join('')}</div>`).join('')}</div>`;
    page.scrollTop = 0;
    brecFitAll();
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
            if (!id || BOOK_RECS[brecCat] !== cat) return;
            const slot = document.querySelector(`.brec-page [data-brec-cover="${i}"]`);
            if (slot && !slot.querySelector('img')) {
                slot.classList.remove('is-fallback');
                slot.insertAdjacentHTML('afterbegin', `<img src="https://covers.openlibrary.org/b/id/${id}-M.jpg" alt="" loading="lazy" onerror="brecCoverFailed(this)">`);
            }
        }));
        if (BOOK_RECS[brecCat] !== cat) return;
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
// 📚 כתיבה מראש של התיאורים בעברית ובאנגלית (באישורה 2026-12-16: "רק בעברית ובאנגלית"; שאר השפות נכתבות בנגיעה הראשונה
// ונשמרות לכולם). רק בהגדרות המנהל. book-summary מחזירה מהטבלה בלי AI מה שכבר נכתב ושומרת כל מה שנכתב עכשיו - אז לחיצה
// נוספת (למשל אחרי שהמסך נכבה) ממשיכה מאיפה שעצרה. קצב: עד 18 קריאות בדקה (בשרת המגבלה 20 בדקה); 429 → מחכים ומנסים שוב
const BREC_PRE_LANGS = ['he', 'en'];
let brecPre = null;   // { done, total, fail, running }
function brecPrewriteLabel() {
    const he = currentLang === 'he';
    if (!brecPre) return he ? 'כתיבה מראש של תיאורי הספרים (עברית ואנגלית)' : 'Pre-write the book descriptions (Hebrew and English)';
    const p = `${brecPre.done}/${brecPre.total}` + (brecPre.fail ? (he ? ` · ${brecPre.fail} לא נכתבו` : ` · ${brecPre.fail} not written`) : '');
    if (brecPre.running) return (he ? 'כתיבת התיאורים… ' : 'Writing the descriptions… ') + p;
    return (he ? 'התיאורים מוכנים: ' : 'Descriptions ready: ') + p;
}
function brecPreShow() {
    const b = document.getElementById('settings-dev-brec');
    if (!b) return;
    b.textContent = '📚 ' + brecPrewriteLabel();
    b.disabled = !!(brecPre && brecPre.running);
}
async function brecPrewriteRun() {
    if (typeof isDevSuperuserAccount === 'undefined' || !isDevSuperuserAccount || !supabaseClient || typeof getSupabaseAccessToken !== 'function') return;
    if (brecPre && brecPre.running) return;
    const seen = new Set(), books = [];
    BOOK_RECS.forEach(c => c.books.forEach(b => { const k = brecKey(b); if (!seen.has(k)) { seen.add(k); books.push(b); } }));
    const jobs = [];
    BREC_PRE_LANGS.forEach(lang => books.forEach(b => jobs.push([b, lang])));
    brecPre = { done: 0, total: jobs.length, fail: 0, running: true };
    brecPreShow();
    let lock = null;
    try { if (navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); } catch {}
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const hits = [];
    const slot = async () => {
        for (;;) {
            const now = Date.now();
            while (hits.length && now - hits[0] > 61000) hits.shift();
            if (hits.length < 18) { hits.push(now); return; }
            await wait(61000 - (now - hits[0]) + 200);
        }
    };
    const one = async ([b, lang]) => {
        let errs = 0, busy = 0;
        while (errs < 2 && busy < 12) {
            await slot();
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 60000);
            try {
                const token = await getSupabaseAccessToken();
                if (!token) return false;
                const res = await fetch(`${SUPABASE_URL}/functions/v1/book-summary`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({ title: b[0], author: b[1], lang }),
                    signal: ctrl.signal,
                });
                if (res.status === 429) { busy++; await wait(20000); continue; }
                if (!res.ok) { errs++; await wait(3000); continue; }
                const j = await res.json();
                return typeof j.summary === 'string';
            } catch { errs++; await wait(3000); } finally { clearTimeout(timer); }
        }
        return false;
    };
    let i = 0;
    const worker = async () => {
        while (i < jobs.length) {
            const job = jobs[i++];
            const ok = await one(job);
            brecPre.done++;
            if (!ok) brecPre.fail++;
            brecPreShow();
        }
    };
    try { await Promise.all([worker(), worker()]); } finally {
        brecPre.running = false;
        brecPreShow();
        try { if (lock) await lock.release(); } catch {}
    }
}
function brecShowBack(i) {
    const cat = BOOK_RECS[brecCat];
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
            <span class="brec-cover brec-back-thumb${id ? '' : ' is-fallback'}" style="--book-hue:${hue}">${id ? `<img src="${brecEsc(`https://covers.openlibrary.org/b/id/${id}-M.jpg`)}" alt="" onerror="brecCoverFailed(this)">` : ''}<span class="brec-cover-title" lang="en">${brecEsc(b[0])}</span></span>
            <div class="brec-back-names"><b lang="en">${brecEsc(b[0])}</b><span lang="en">${brecEsc(b[1])}</span></div>
        </div>
        <p class="brec-back-sum" lang="${brecEsc(currentLang)}" aria-live="polite"><span class="brec-dots" role="img" aria-label="…"><i></i><i></i><i></i></span></p>
        <button type="button" class="brec-buy${have ? ' is-added' : ''}" data-brec-buy="${i}" ${have ? 'disabled' : ''}>${brecEsc(have ? t('brec_added') : `+ ${t('books_tab_to_buy')}`)}</button>
    </div>`;
    wrap.appendChild(back);
    brecFit(back.querySelector('.brec-cover.is-fallback .brec-cover-title'));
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
// גם ה-＋ שעל הספר במדף וגם "+ לקנות" שבגב הספר
function brecMarkAdded(i, title) {
    document.querySelectorAll(`.brec-ov [data-brec-buy="${i}"]`).forEach(x => {
        x.disabled = true;
        x.classList.add('is-added', 'is-just-added');
        if (x.classList.contains('brec-plus')) {
            x.innerHTML = BREC_CHECK;
            x.title = t('brec_added');
            x.setAttribute('aria-label', `${t('brec_added')} – ${title}`);
        } else x.textContent = t('brec_added');
    });
}
// "+ לקנות": הספר נכנס ל"לקנות" בפינת הקריאה, עם הכריכה
async function brecBuy(btn) {
    const cat = BOOK_RECS[brecCat];
    const b = cat && cat.books[Number(btn.dataset.brecBuy)];
    if (!b || btn.disabled) return;
    if (brecHave(b[0])) { brecMarkAdded(btn.dataset.brecBuy, b[0]); showAppToast(t('brec_have')); return; }
    if (!supabaseClient || !currentUserId) { showAppToast(t('error_not_connected'), 'error'); return; }
    btn.disabled = true;
    const id = brecCovers()[brecKey(b)];
    const list = typeof booksCache !== 'undefined' && Array.isArray(booksCache) ? booksCache : [];
    const maxOrder = list.reduce((m, x) => Math.max(m, x.sort_order || 0), 0);
    const row = { title: b[0].slice(0, 200), author: b[1].slice(0, 120), cover_url: id ? `https://covers.openlibrary.org/b/id/${id}-M.jpg` : null, user_id: currentUserId, status: 'to_buy', sort_order: maxOrder + 10 };
    const { data, error } = await supabaseClient.from('books').insert(row).select().single();
    if (error) { btn.disabled = false; showAppToast(t('error_adding_item') + error.message, 'error'); return; }
    if (Array.isArray(list)) list.push(data);
    brecMarkAdded(btn.dataset.brecBuy, b[0]);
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
