// ===== ❓ עזרה בתוך העוזר (בקשתה 2026-12-16: "לשים עזרה בעוזר - כמו שאלות ותשובות... תשים בצד בממש קטן את זה שאם מישהו
// צריך גם העוזר עונה לו על שאלות. תעשה את זה ממש חכם, שממש יעזור למי שצריך. וגם בסיור זה יהיה הדבר האחרון") =====
// כפתור קטן "עזרה" בצד של הכותרת של העוזר. שואלים במילים חופשיות, והעוזר מוצא את התשובה מתוך השאלות והתשובות של
// האפליקציה (HELP_FAQ_GROUPS, באותה שפה) - בלי AI, מיד, בחינם ובכל 33 השפות:
//  - חיפוש חכם: כל מילה נמצאת גם בצורות אחרות (תזכורת / תזכורות, reminder / reminders), בעברית גם עם ו/ה/ב/ל/מ/ש/כ בהתחלה,
//    בלי הסוף (ערכת / ערכות) ועם צורות אחרות של אותו פועל (להוסיף / מוסיפים), ומילים שאומרות אותו דבר (מטרה / יעד).
//    בסינית / יפנית / תאית - לפי צמדי אותיות. מילה נדירה שווה יותר ממילה שמופיעה בהרבה תשובות, ומילה בשאלה עצמה - יותר
//    מבתשובה. מילות שאלה ("איך", "how") לא נספרות, ומילה שלא מופיעה בשום מקום מורידה קצת את הביטחון
//  - שאלת המשך קצרה ("ואיך מוחקים?") ממשיכה את השאלה הקודמת
//  - עם התשובה: כפתור שפותח את המסך הנכון, ועד שתי שאלות קרובות
//  - בפתיחה: שאלות מוכנות לפי המסך שפתוח מאחורי העוזר
//  - לא נמצאה תשובה: השאלות הכי קרובות, וגם "לשלוח לנו את השאלה" (טופס יצירת קשר, עם השאלה כבר כתובה)
// גם בלי ללחוץ על "עזרה": שאלה שמתחילה ב"איך / איפה / למה / how / where..." ונמצאת לה תשובה טובה - נענית כאן
// ❔ סימן שאלה דק (הבחירה שלה 2026-12-17, רעיונות 1 + 16): בעיגול הקטן בראש העוזר ובשורה "עזרה ושאלות" מתחת לכפתורים
const AIH_Q_SVG = '<svg class="ai-help-q-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 9.2a3 3 0 1 1 4.1 2.8c-.7.3-1.1.9-1.1 1.6v.6"/><circle cx="12" cy="17.6" r=".9" fill="currentColor" stroke="none"/></svg>';
const AIH_OPEN_SVG ='<svg class="ai-chat-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg>';
let aihIdx = null;     // האינדקס של השאלות והתשובות בשפה הנוכחית
let aihPrev = '';      // השאלה הקודמת בשיחה (לשאלת המשך קצרה)

// ---------- מילים ----------
const AIH_CJK = /[぀-ヿ㐀-鿿豈-﫿฀-๿]/;
const AIH_HE_PRE1 = 'והבלמשכ';
const AIH_HE_PRE2 = ['וה', 'וב', 'ול', 'ומ', 'וש', 'שה', 'מה', 'לה', 'בה', 'כש', 'שב', 'של', 'שמ'];
// אותיות סופיות כמו רגילות ("מוסיף" ו"מוסיפים" - אותה התחלה)
const AIH_HE_FINAL = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
function aihNorm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-֑ͯ-ׇً-ْ]/g, '').normalize('NFC')
        .replace(/[ךםןףץ]/g, c => AIH_HE_FINAL[c]);
}
// מילות שאלה ומילים קטנות שיש כמעט בכל שאלה - לא עוזרות למצוא את התשובה
const AIH_STOP = new Set(aihNorm([
    'איך כיצד איפה היכן למה מדוע האם אפשר אפשרות שלך אני עובד עובדת עובדים עובדות works אנחנו זאת כמו הוא היא אתם להם שלו שלה אבל וגם כמה רוצה צריך יכול יכולה',
    'how what where why when which who does can could the and for with this that are you your there from into about have has want need make get',
    'como que donde por para los las una del con puedo puede cual comment est les des une pour avec quoi dans peut wie was warum kann ich die der das und mit ein eine',
    'come dove perche posso onde pode как что где почему можно это для كيف ماذا لماذا هل',
].join(' ')).split(/\s+/));
function aihTokens(s) {
    const out = [];
    // \p{M} - סימני תנועה שהם חלק מהמילה (הינדי, בנגלית, תאית); הניקוד והחריכאת כבר ירדו ב-aihNorm
    for (const m of aihNorm(s).matchAll(/[\p{L}\p{M}\p{N}]+/gu)) {
        const w = m[0];
        if (AIH_CJK.test(w)) { if (w.length === 1) out.push(w); for (let i = 0; i < w.length - 1; i++) out.push(w.slice(i, i + 2)); }
        // "לא" ו-"my" נשארים ("למה לא מגיעות התראות?", "My Day"). "ואיך" / "ולמה" - גם מילת שאלה
        else if ((w.length >= 3 || /^\d+$/.test(w) || w === 'לא' || w === 'my') && !AIH_STOP.has(w)
            && !(w.length >= 4 && AIH_HE_PRE1.includes(w[0]) && /^[א-ת]+$/.test(w) && AIH_STOP.has(w.slice(1)))) out.push(w);
    }
    return out;
}
// הצורות של מילה, כל אחת עם כמה היא קרובה למקור: בעברית בלי האותיות שבהתחלה ("והתזכורות" → "תזכורות")
// ובלי הסוף ("תזכורות" / "תזכורת" → "תזכור", "ערכות" / "ערכת" → "ערכ")
function aihVariants(w) {
    const v = [[w, 1]];
    if (/^[א-ת]+$/.test(w)) {
        if (w.length >= 4 && AIH_HE_PRE1.includes(w[0])) v.push([w.slice(1), 0.92]);
        if (w.length >= 5 && AIH_HE_PRE2.includes(w.slice(0, 2))) v.push([w.slice(2), 0.9]);
        v.slice().forEach(([x, k]) => {
            if (x.length >= 5 && /(ות|ימ)$/.test(x)) v.push([x.slice(0, -2), k * 0.9]);
            else if (x.length >= 4 && /[התי]$/.test(x)) v.push([x.slice(0, -1), k * 0.9]);
        });
    }
    return v;
}
// מילים שאומרות אותו דבר (צורות של אותו פועל בעברית, ומילים שונות לאותו דבר) - שוות קצת פחות ממילה זהה
const AIH_FAMILIES = [
    'להוסיף מוסיפים מוסיף הוספה הוספת', 'למחוק מוחקים מוחק מחיקה', 'לשנות משנים משנה שינוי לערוך עורכים עריכה', 'לשתף משתפים שיתוף',
    'לבטל מבטלים ביטול', 'לחבר מחברים חיבור להתחבר מתחברים סנכרון', 'לרשום רושמים רישום', 'לשמור שומרים שמירה', 'להעביר מעבירים העברה',
    'לסדר מסדרים סדר', 'לכבות מכבים כיבוי', 'להדליק מדליקים', 'לראות רואים', 'לפתוח פותחים', 'למצוא מוצאים',
    'לקבל מקבלים מקבלת מקבל מגיעות מגיעה מגיע מגיעים להגיע', 'להעלות מעלים מעלה העלאה',
    'לשאול שואלים שאלה שאלות לדבר מדברים',
    'לצלם מצלמים צילום תמונה מצלמה', 'מטרה מטרות יעד יעדים', 'קלנדר יומן calendar', 'גוגל google', 'עולה מחיר עלות',
    'סיסמה סיסמא', 'מנוי פרימיום', 'כהה לילה דארק', 'תזכורת תזכורות התראה התראות', 'אוכל אכלתי ארוחה ארוחות מזון לאכול אוכלים',
    'ספר ספרים קריאה לקרוא קוראים', 'מים שתיתי שתייה לשתות', 'אימון אימונים ספורט להתאמן', 'קניות לקנות', 'כסף תקציב הוצאות',
    'קבלה קבלות חשבונית חשבוניות', 'פתק פתקים', 'שגרה שגרת',
    'delete remove erase', 'add create upload','ask talk chat speak question questions','change edit switch', 'price cost costs pay', 'theme themes colors color',
    'reminder reminders notification notifications alert', 'goal goals target', 'cancel unsubscribe', 'sync connect',
    'dark night', 'photo picture image camera', 'login signin', 'record track', 'food meal meals eat ate', 'book books reading read',
    'water drink drank', 'workout workouts exercise training', 'shopping groceries', 'budget money expenses spending',
    'receipt receipts invoice invoices',
].map(f => aihNorm(f).split(/\s+/));
const AIH_SYN = new Map();
AIH_FAMILIES.forEach(f => f.forEach(w => AIH_SYN.set(w, [...new Set([...(AIH_SYN.get(w) || []), ...f.filter(x => x !== w)])])));
// פעולות ("מוסיפים", "מוחקים", "add", "delete") שוות פחות מהנושא עצמו ("תזכורת", "פתק") - "איך מוסיפים תזכורת?" מחפש קודם תזכורות
const AIH_VERBS = new Set(aihNorm([
    'להוסיף מוסיפים מוסיף הוספה הוספת למחוק מוחקים מוחק מחיקה לשנות משנים משנה שינוי לערוך עורכים עריכה לשתף משתפים',
    'לבטל מבטלים לחבר מחברים להתחבר מתחברים לרשום רושמים לשמור שומרים להעביר מעבירים לסדר מסדרים לכבות מכבים להדליק מדליקים',
    'לראות רואים לפתוח פותחים למצוא מוצאים לקבל מקבלים מקבלת להעלות מעלים לשאול שואלים לדבר מדברים עוברים לעבור מחזירים להחזיר',
    'add create upload delete remove erase change edit switch cancel connect record track ask talk see find open turn',
].join(' ')).split(/\s+/));
function aihVerbW(w) { return aihVariants(w).some(([v]) => AIH_VERBS.has(v)) ? 0.6 : 1; }
// כמה שתי מילים קרובות: זהות = 1, אותו שורש בסוף אחר (reminder / reminders) = 0.8, התחלה של מילה = 0.7
function aihMatch(q, d) {
    if (q === d) return 1;
    if (AIH_CJK.test(q) || AIH_CJK.test(d)) return 0;
    // בעברית ובערבית מילים קצרות ("היום" / "היומנים") - שם צריך לפחות 5 אותיות משותפות (הסופים כבר בצורות של המילה)
    const min = /[֐-ۿ]/.test(q) ? 5 : 4;
    const n = Math.min(q.length, d.length);
    if (n < min) return 0;
    let cp = 0;
    while (cp < n && q[cp] === d[cp]) cp++;
    if (cp >= min && cp >= n - 1) return 0.8;
    if (cp === q.length && q.length >= min) return 0.7;
    return 0;
}

// שתי מילים צמודות ("היום שלי", "מצב לילה") - בצורה הכי קצרה של כל מילה
function aihPairs(tokens) {
    const base = tokens.map(w => { const v = aihVariants(w); return v[v.length - 1][0]; });
    const out = new Set();
    for (let i = 0; i < base.length - 1; i++) out.add(base[i] + ' ' + base[i + 1]);
    return out;
}

// ---------- האינדקס ----------
function aihVisibleGroups() {
    if (typeof HELP_FAQ_GROUPS === 'undefined') return [];
    return HELP_FAQ_GROUPS.map(g => ({ ...g, ids: g.ids.filter(id => !HELP_FAQ_WHEN[id] || HELP_FAQ_WHEN[id]()) })).filter(g => g.ids.length);
}
function aihBuild() {
    const lang = typeof currentLang !== 'undefined' ? currentLang : '';
    const groups = aihVisibleGroups();
    const sig = lang + '|' + groups.reduce((n, g) => n + g.ids.length, 0);
    if (aihIdx && aihIdx.sig === sig) return aihIdx;
    const docs = [], vocab = new Map();
    groups.forEach(g => g.ids.forEach((id, gi) => {
        if (docs.some(d => d.id === id)) return;
        const q = t('faq_q_' + id), a = t('faq_a_' + id);
        if (!q || q === 'faq_q_' + id) return;
        const di = docs.length;
        const qt = aihTokens(q);
        // intro = השאלה הראשונה בנושא (בדרך כלל ההסבר הכללי: "מה יש ב'היום שלי'", "מה זאת 'השגרה שלי'"); kind = סוג השאלה
        docs.push({ id, head: g.head, tab: g.tab, q, a, qn: new Set(qt).size, pairs: aihPairs(qt), intro: gi === 0, kind: aihKind(q) });
        // q = הכי קרוב שהמילה מופיעה בשאלה עצמה (1 = בדיוק), h = בשם של הנושא ("ספרים"), a = כמה פעמים בתשובה
        const add = (w, field) => aihVariants(w).forEach(([v, k]) => {
            let e = vocab.get(v);
            if (!e) { e = new Map(); vocab.set(v, e); }
            let p = e.get(di);
            if (!p) { p = { q: 0, h: 0, a: 0 }; e.set(di, p); }
            if (field === 'a') p.a += k; else p[field] = Math.max(p[field], k);
        });
        qt.forEach(w => add(w, 'q'));
        aihTokens(t(g.head)).forEach(w => add(w, 'h'));
        aihTokens(a).forEach(w => add(w, 'a'));
    }));
    // מילים קרובות מתחילות באותן 4 אותיות - מחפשים רק ביניהן (מהיר גם עם אלפי מילים)
    const by4 = new Map();
    vocab.forEach((_, w) => { if (w.length >= 4 && !AIH_CJK.test(w)) { const k = w.slice(0, 4); if (!by4.has(k)) by4.set(k, []); by4.get(k).push(w); } });
    aihIdx = { sig, docs, vocab, by4 };
    return aihIdx;
}
// מילה אחת מהשאלה: כל הצורות שלה, וגם המילים שאומרות אותו דבר
function aihForms(w) {
    const out = new Map();
    const put = (v, k) => { if (!(out.get(v) >= k)) out.set(v, k); };
    const own = aihVariants(w);
    own.forEach(([v, k]) => put(v, k));
    own.forEach(([v, k0]) => (AIH_SYN.get(v) || []).forEach(s => aihVariants(s).forEach(([x, k]) => put(x, k * k0 * 0.85))));
    return out;
}
// מחזיר [{ id, score, cover, inQ }] מהכי מתאים. cover = כמה מהמילים של השאלה נמצאו בתשובה הזו
function aihSearch(text, extra) {
    const I = aihBuild();
    const N = I.docs.length || 1;
    const maxIdf = Math.log(1 + N);
    const qs = [...new Set(aihTokens(text))];
    const ex = extra ? [...new Set(aihTokens(extra))].filter(w => !qs.includes(w)) : [];
    const scores = new Map();
    let total = 0;
    const run = (w, weight) => {
        const best = new Map();
        let known = 0;
        aihForms(w).forEach((k, v) => {
            const cands = v.length >= 4 && !AIH_CJK.test(v) ? (I.by4.get(v.slice(0, 4)) || []) : (I.vocab.has(v) ? [v] : []);
            cands.forEach(d => {
                const m = aihMatch(v, d) * k;
                if (!m) return;
                const post = I.vocab.get(d);
                const idf = Math.log(1 + N / post.size);
                known = Math.max(known, idf * m);
                post.forEach((p, di) => {
                    const s = m * idf * (p.q * 3 + p.h + Math.min(p.a, 2) * 0.6);
                    const cur = best.get(di);
                    if (!cur || s > cur.s) best.set(di, { s, inQ: p.q >= 0.7, m: Math.max(m, cur ? cur.m : 0) });
                    else if (m > cur.m) cur.m = m;
                });
            });
        });
        // מילה שלא מופיעה בשום תשובה ("שקשוקה", שם, משהו שלא קשור לאפליקציה) - מורידה את הביטחון
        if (!known) { total += maxIdf * 0.9 * weight; return; }
        // כמה המילה חשובה (נדירה = חשובה), וכמה היא נמצאה בתשובה הזו (זהה = 1, צורה אחרת / מילה דומה = פחות)
        total += known * weight;
        best.forEach((b, di) => {
            const cur = scores.get(di) || { score: 0, cover: 0, inQ: 0 };
            cur.score += b.s * weight; cur.cover += known * b.m * weight; if (b.inQ) cur.inQ++;
            scores.set(di, cur);
        });
    };
    qs.forEach(w => run(w, aihVerbW(w)));
    ex.forEach(w => run(w, 0.4 * aihVerbW(w)));
    // שאלה קצרה שהמילים שנכתבו מכסות את רובה ("מה זה מצב פוקוס?") - לפני שאלה ארוכה שרק נוגעת בהן.
    // מילים שנכתבו צמודות ונמצאות צמודות גם בשאלה ("היום שלי") - עוד קצת
    // אותו סוג שאלה ("איך...?" ל"איך...?", "מה זה...?" להסבר "מה זה / מה יש...?") - עוד קצת. ההסבר הראשון בנושא - עוד קצת
    const qp = aihPairs(aihTokens(text));
    const kind = aihKind(text);
    return [...scores.entries()]
        .map(([di, s]) => {
            const d = I.docs[di];
            let pairs = 0;
            qp.forEach(p => { if (d.pairs.has(p)) pairs++; });
            const same = kind && d.kind === kind ? (kind === 'what' ? 1.25 : 1.12) : 1;
            const cover = total ? s.cover / total : 0;
            // תשובה שכל המילים שנכתבו נמצאות בה - לפני תשובה עם אותו ציון שרק חלק מהן
            const score = s.score * (0.75 + 0.5 * Math.min(1, s.inQ / Math.max(1, d.qn))) * (1 + 0.25 * Math.min(pairs, 2)) * same * (d.intro ? 1.08 : 1) * (0.5 + 0.5 * cover);
            return { id: d.id, score, cover, inQ: s.inQ };
        })
        .sort((a, b) => b.score - a.score);
}
// תשובה טובה מספיק: רוב המילים נמצאו, וגם בשאלה עצמה
function aihGood(r) { return !!(r && r.cover >= 0.5 && r.inQ >= 1); }
// התשובה: הראשונה אם היא טובה, אחרת אחת כמעט באותו ציון שכן טובה
function aihBest(res) {
    const top = res[0];
    if (!top) return null;
    return aihGood(top) ? top : res.slice(1, 4).find(r => aihGood(r) && r.score >= top.score * 0.8) || null;
}

// ---------- מתי זו שאלה על האפליקציה (בלי ללחוץ על "עזרה") ----------
// סוג השאלה (עברית ואנגלית)
const AIH_KINDS = [
    // "איך עובד X?" / "How does X work?" שואלים מה זה - כמו "מה זה X?"
    ['what', /^(מה זה|מה זאת|מה זו|מה יש|מה הם|מה הן|איך עובד|איך עובדת|איך עובדים|איך עובדות|what is\b|what's\b|what are\b|how does\b.*\bwork|how do\b(?!\s+i\b).*\bwork)/i],
    ['how', /^(איך|כיצד|how do\b|how can\b|how does\b|how to\b)/i],
    ['why', /^(למה|מדוע|why\b|how come\b)/i],
    ['where', /^(איפה|היכן|where\b)/i],
    ['can', /^(אפשר|האם אפשר|יש אפשרות|can i\b|can the\b|is it possible\b|is there\b)/i],
];
function aihKind(s) { const x = String(s || '').trim(); const k = AIH_KINDS.find(([, re]) => re.test(x)); return k ? k[0] : ''; }
const AIH_ASK_RE = /^(איך|כיצד|איפה|היכן|למה|מדוע|מה זה|מה זו|מה עושים|האם אפשר|אפשר ל|יש אפשרות|מה ההבדל|how\b|where\b|why\b|what is\b|what's\b|what does\b|can i\b|is there\b|is it possible\b|how come\b)/i;
function aihIsQuestion(text) {
    const s = String(text || '').trim();
    if (!AIH_ASK_RE.test(s) && !/[?？؟]$/.test(s)) return false;
    const res = aihSearch(s);
    // בלי מילת שאלה בהתחלה (רק סימן שאלה) - רק כשהתשובה ממש ברורה
    return AIH_ASK_RE.test(s) ? !!aihBest(res) : !!(res[0] && res[0].cover >= 0.7 && res[0].inQ >= 2);
}

// ---------- איזה מסך פותח את מה שהתשובה מדברת עליו ----------
function aihScreenFor(id) {
    const d = aihBuild().docs.find(x => x.id === id);
    if (!d) return null;
    const pre = p => id.startsWith(p);
    let tour = null;
    switch (d.head) {
        case 'faq_cat_routine': tour = 'm-routine'; break;
        case 'faq_cat_bag': tour = 'm-study'; break;
        case 'faq_cat_books': tour = 'm-books'; break;
        case 'faq_cat_myweek': case 'faq_cat_glance': tour = 'm-myweek'; break;
        case 'faq_cat_goals': tour = 'm-vision'; break;
        case 'faq_cat_sport_water': tour = pre('water') ? 'm-water' : 'm-sport'; break;
        case 'faq_cat_finance': tour = pre('receipt') ? 'm-receipts' : 'm-budget'; break;
        case 'faq_cat_notes':
            tour = pre('shop') ? 'm-shopping' : pre('work') ? 'm-work' : pre('links') ? 'm-links' : id === 'keep' ? 'm-keep' : id === 'my_lists' ? null : 'm-notes';
            break;
        case 'faq_cat_nutrition':
            tour = pre('recipe') ? 'm-recipes' : pre('water') ? 'm-water'
                : ['save_meal_preset', 'saved_meals_page', 'ai_save_preset', 'quick_add_preset_fab'].includes(id) ? 'm-presets'
                    : (pre('calorie') || id === 'weight_note' || id === 'daily_nutrition_goals') ? 'm-calories' : 'm-meals';
            break;
        default: if (d.tab === 'settings') tour = 'm-settings';
    }
    const btn = tour && document.querySelector(`[data-tour="${tour}"]`);
    if (!btn || btn.hidden || btn.classList.contains('hidden') || btn.closest('.hidden')) return null;
    const label = (btn.querySelector('.hamburger-drawer-item-title') || btn).textContent.replace(/\s+/g, ' ').trim();
    return label ? { btn, label } : null;
}
function aihOpenScreen(sc) {
    closeAiChat();
    setTimeout(() => sc.btn.click(), 120);
}
// כל השאלות והתשובות, פתוח על השאלה הזו
function aihOpenFaq(id) {
    closeAiChat();
    setTimeout(() => {
        openHelpFaqModal();
        if (!id) return;
        const item = document.querySelector(`.help-faq-item[data-faq-id="${CSS.escape(id)}"]`);
        if (!item) return;
        if (item.dataset.tab && typeof pickHelpFaqTab === 'function') pickHelpFaqTab(item.dataset.tab);
        item.classList.add('open');
        setTimeout(() => item.scrollIntoView({ block: 'start', behavior: 'smooth' }), 120);
    }, 200);
}
function aihWriteUs(question) {
    closeAiChat();
    setTimeout(() => {
        openContactUsModal();
        const sel = document.getElementById('contact-us-category'), ta = document.getElementById('contact-us-message');
        if (sel) sel.value = 'help';
        if (ta && question) ta.value = question;
    }, 200);
}
function aihAllLabel() { return t('ai_help_all'); }

// ---------- השיחה ----------
// 🔄 סבב שאלות (בקשתה 2026-12-20: "כל פעמיים שלוחצים 3 שאלות מתחלפות רנדומלית... שיעשה סיבוב לכל השאלות חוץ מהנוריש"):
// כל פתיחה שנייה של העזרה - 3 שאלות אחרות, בסדר אקראי שעובר על כל השאלות של המקום (במסך הבית - כל השאלות), ורק אחרי שכולן
// הופיעו מתחיל סבב חדש. השאלות של Nourish+ לא נכנסות (יש מי שלא יקנה אותו). המצב נשמר במכשיר, לכל משתמש בנפרד
function aihShuffle(a) { const o = a.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }
function aihRotate(key, pool) {
    pool = [...new Set(pool)];
    if (pool.length <= 3) return pool;
    const lsKey = `weekwise_aih_rot_${(typeof currentUserId !== 'undefined' && currentUserId) || 'x'}`;
    let all = {};
    try { all = JSON.parse(localStorage.getItem(lsKey) || '{}') || {}; } catch {}
    let r = all[key];
    // השאלות של המקום השתנו (שאלה חדשה, שפה) - סבב חדש
    if (!r || !Array.isArray(r.o) || r.o.length !== pool.length || !pool.every(id => r.o.includes(id))) r = { o: aihShuffle(pool), n: 0 };
    r.n = (Number(r.n) || 0) + 1;
    let set = Math.floor((r.n - 1) / 2);
    if (set * 3 >= r.o.length) {
        // הסבב נגמר - סדר חדש, בלי שהשאלות של הפעם הקודמת יפתחו אותו שוב
        const last = new Set(r.o.slice(Math.max(0, (set - 1) * 3), set * 3));
        let o = aihShuffle(pool);
        if (pool.length > 6) o = o.filter(id => !last.has(id)).concat(o.filter(id => last.has(id)));
        r = { o, n: 1 };
        set = 0;
    }
    all[key] = r;
    try { localStorage.setItem(lsKey, JSON.stringify(all)); } catch {}
    return [0, 1, 2].map(i => r.o[(set * 3 + i) % r.o.length]);
}
// שאלות מוכנות לפי המסך שמאחורי העוזר
function aihContextIds() {
    const groups = aihVisibleGroups().filter(g => g.tab !== 'new_me');
    const ids = head => ((groups.find(g => g.head === head) || {}).ids || []);
    const open = sel => { const el = document.querySelector(sel); return !!(el && el.classList.contains('open')); };
    let head = null;
    if (open('#vision-drawer-overlay')) head = 'faq_cat_goals';
    else if (open('#modal-daily-board')) head = 'faq_cat_routine';
    else if (open('#modal-settings-drawer')) return aihRotate('settings', groups.filter(g => g.tab === 'settings').flatMap(g => g.ids));
    else {
        const sec = document.querySelector('.tab-content.active-tab');
        head = { 'nutrition-section': 'faq_cat_nutrition', 'schedule-section': 'faq_cat_myweek', 'finance-section': 'faq_cat_finance', 'receipts-section': 'faq_cat_finance',
            'sport-section': 'faq_cat_sport_water', 'my-center-section': 'faq_cat_notes', 'notebooks-section': 'faq_cat_bag', 'books-section': 'faq_cat_books' }[sec && sec.id] || null;
    }
    if (!head) return aihRotate('all', groups.flatMap(g => g.ids));
    // ממסך הרשימות / התזונה - השאלות של הלשונית שפתוחה (קניות, מתכונים...), כשיש מהן לפחות 3
    let list = ids(head), key = head;
    const sub = document.querySelector('.tab-content.active-tab .subview-panel.open[data-subview]');
    const pre = sub && { recipes: 'recipe', water: 'water', calories: 'calorie', shopping: 'shop', work: 'work', links: 'links', keep: 'keep', notes: 'note', meals: 'meal' }[sub.dataset.subview];
    if (pre) { const first = list.filter(id => id.startsWith(pre)); if (first.length >= 3) { list = first; key = head + ':' + pre; } }
    return aihRotate(key, list);
}
function aihQChip(id) {
    return { label: t('faq_q_' + id), cls: 'ai-help-q-chip', onClick: () => { aiChatBubble(t('faq_q_' + id), 'me'); aihShow(id); } };
}
// 📋 "רשימה דקה" (הבחירה שלה 2026-12-17, אפשרות 1 מתוך 20): השאלות בכרטיס אחד, בשורות דקות עם קו ביניהן;
// המסך המתאים, "כל השאלות והתשובות" ו"לשלוח לנו" - קישורים קטנים מתחת, במקום כפתורים גדולים. בפתיחה "כל השאלות" היא השורה האחרונה ברשימה
const AIH_CHEV_SVG = '<svg class="ai-help-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg>';
const AIH_LIST_SVG = '<svg class="ai-help-lic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.5" cy="6.5" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="17.5" r="1"/></svg>';
function aihChips(chips, start) {
    const row = aiChatChips(chips);
    if (!row) return null;
    row.classList.add('is-help');
    const list = document.createElement('div');
    list.className = 'ai-help-list';
    const links = document.createElement('div');
    links.className = 'ai-help-links';
    [...row.children].forEach(b => {
        const all = b.classList.contains('ai-help-all');
        if (b.classList.contains('ai-help-q-chip') || (start && all)) {
            const sp = document.createElement('span');
            sp.textContent = b.textContent;
            b.textContent = '';
            b.appendChild(sp);
            b.insertAdjacentHTML('beforeend', all ? AIH_LIST_SVG : AIH_CHEV_SVG);
            list.appendChild(b);
        } else {
            if (all && !b.querySelector('svg')) b.insertAdjacentHTML('afterbegin', AIH_LIST_SVG);
            if (links.children.length) links.insertAdjacentHTML('beforeend', '<i aria-hidden="true">·</i>');
            links.appendChild(b);
        }
    });
    if (list.children.length) row.appendChild(list);
    if (links.children.length) row.appendChild(links);
    return row;
}
function aihStart() {
    if (!aiChatIsOpen()) return;
    if (typeof aiRecipeEnd === 'function') aiRecipeEnd();
    aiChatTool = 'help';
    aiChatSyncNote();
    aiChatHighlightTool('help');
    if (aiChatAsk) aiChatAsk.forEach(el => el.remove());
    aihPrev = '';
    const ask = aiChatBubble(t('ai_help_hi'), 'bot', 'is-ask is-waiting is-help');
    const chips = aihChips(aihContextIds().map(aihQChip).concat([{ label: aihAllLabel(), cls: 'ai-help-all', onClick: () => aihOpenFaq(null) }]), true);
    aiChatAsk = [ask, chips].filter(Boolean);
    aiChatFocusInput();
}
// התשובה עצמה: השאלה (קטנה, בראש הבועה) והתשובה, ואז המסך המתאים ועד שתי שאלות קרובות
function aihShow(id, related) {
    const b = aiChatBubble('', 'bot', 'is-help-answer');
    if (!b) return;
    const q = document.createElement('b');
    q.className = 'ai-help-q';
    q.textContent = t('faq_q_' + id);
    const a = document.createElement('div');
    a.className = 'ai-help-a';
    if (typeof setTextWithBins === 'function') setTextWithBins(a, t('faq_a_' + id)); else a.textContent = t('faq_a_' + id);
    b.append(q, a);
    const chips = [];
    const sc = aihScreenFor(id);
    if (sc) chips.push({ label: sc.label, icon: AIH_OPEN_SVG, cls: 'ai-chat-dest ai-help-open', onClick: () => aihOpenScreen(sc) });
    (related || []).slice(0, 2).forEach(r => chips.push(aihQChip(r)));
    // אותה שאלה ברשימה המלאה של השאלות והתשובות (2026-12-16, "תחבר את זה גם לשאלות שכבר יש בשאלות ותשובות")
    chips.push({ label: aihAllLabel(), cls: 'ai-help-all', onClick: () => aihOpenFaq(id) });
    aihChips(chips);
    aiChatScroll();
}
// שאלה שנכתבה. auto = בלי ללחוץ על "עזרה" (מחזיר false כשאין תשובה טובה - והבקשה ממשיכה כרגיל)
// מילה שמופיעה איפשהו בשאלות ובתשובות (בצורה כלשהי)
function aihKnown(w) {
    const I = aihBuild();
    for (const v of aihForms(w).keys()) {
        if (I.vocab.has(v)) return true;
        if (v.length >= 4 && !AIH_CJK.test(v) && (I.by4.get(v.slice(0, 4)) || []).some(d => aihMatch(v, d))) return true;
    }
    return false;
}
function aihAnswer(text, auto) {
    // שאלת המשך קצרה ("ואיך מוחקים?") - רק כשיש בה לפחות מילה אחת שמוכרת (ולא "qqq" שנצמד לשאלה הקודמת)
    const toks = aihTokens(text);
    const short = toks.length <= 3 && toks.some(aihKnown);
    const res = aihSearch(text, short && aihPrev ? aihPrev : '');
    const best = aihBest(res);
    if (auto && !best) return false;
    aihPrev = short && aihPrev ? aihPrev + ' ' + text : text;
    if (best) {
        // שאלות קרובות: כמעט באותו ציון, ורוב המילים נמצאו גם בהן
        const rel = res.slice(0, 6).filter(r => r !== best && r.inQ >= 1 && r.cover >= 0.4 && r.score >= best.score * 0.55).map(r => r.id);
        aihShow(best.id, rel);
        return true;
    }
    const close = res.filter(r => r.inQ >= 1 && r.cover >= 0.25).slice(0, 3).map(r => r.id);
    aiChatSay(t(close.length ? 'ai_help_close' : 'ai_help_none'));
    const chips = close.map(aihQChip);
    chips.push({ label: t('ai_help_write'), cls: 'ai-chat-dest', onClick: () => aihWriteUs(text) });
    chips.push({ label: aihAllLabel(), cls: 'ai-help-all', onClick: () => aihOpenFaq(null) });
    aihChips(chips);
    return true;
}
