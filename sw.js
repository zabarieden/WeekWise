// Service Worker: מאפשר קבלת Web Push והצגת התראות גם כשהאפליקציה סגורה/ברקע.
// לא עושה caching של האתר עצמו - רק דף אחד ל"אין אינטרנט" (ר' למטה), push, notificationclick וקבלת שיתוף (share-target).
// 📴 בלי חיבור (בחירתה 2026-11-26, מסך 8 - "הספר נח"): כשפותחים את האפליקציה ואין רשת, במקום דף השגיאה של הדפדפן מוצג
// offline.html - הספר שלנו נושם, שלוש נקודות זהב, וכפתור ↻. שמור במטמון משלו; כל שאר הבקשות הולכות לרשת כרגיל
const OFFLINE_CACHE = 'not10-offline-v1';
const OFFLINE_FILES = ['offline.html', 'splash-book.webp?v=3'];
self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(caches.open(OFFLINE_CACHE).then((c) => c.addAll(OFFLINE_FILES)).catch(() => { /* בפעם הבאה */ }));
});
self.addEventListener('activate', (event) => {
    event.waitUntil(Promise.all([
        self.clients.claim(),
        caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('not10-offline-') && k !== OFFLINE_CACHE).map((k) => caches.delete(k)))),
    ]));
});
// 📤 שיתוף מאפליקציה אחרת (manifest.json share_target - אנדרואיד, כשהאפליקציה מותקנת): הצילומים וקובצי ה-PDF נשמרים
// רגע במטמון של המכשיר, והאפליקציה נפתחת עם ?share=<id> ושואלת לאן לשמור (receipts.js, rcpShareCheck), ומוחקת אותם מיד
const SHARE_CACHE = 'not10-share-v1';
async function handleShareTarget(req) {
    const base = self.registration.scope;
    const back = (q) => Response.redirect(new URL(`./index.html?share=${q}`, base).href, 303);
    try {
        const form = await req.formData();
        const files = form.getAll('files').filter((f) => f && typeof f === 'object' && f.size > 0).slice(0, 5);
        if (!files.length) {
            // 🔗 קישור ששותף (בלי קובץ) - נפתח "קישור חדש" ב"קישורים" (lists.js, lnkShareCheck; 2026-12-12).
            // יש אפליקציות ששולחות את הכתובת ב-url, ויש ששמות אותה בתוך text
            const str = (k) => { const v = form.get(k); return typeof v === 'string' ? v.trim() : ''; };
            const link = str('url') || ((str('text').match(/https?:\/\/[^\s<>"']+/i) || [])[0] || '');
            if (!link) return back('fail');
            const title = str('title') || str('text').replace(link, '').trim();
            const q = `sharelink=${encodeURIComponent(link.slice(0, 1000))}` + (title ? `&sharetitle=${encodeURIComponent(title.slice(0, 200))}` : '');
            return Response.redirect(new URL(`./index.html?${q}`, base).href, 303);
        }
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        const cache = await caches.open(SHARE_CACHE);
        // שיתוף קודם שלא נפתח - לא נשאר במכשיר
        await Promise.all((await cache.keys()).map((k) => cache.delete(k)));
        await Promise.all(files.map((f, i) => cache.put(new URL(`share-target/${id}/${i}`, base).href, new Response(f, {
            headers: { 'Content-Type': f.type || 'application/octet-stream', 'X-File-Name': encodeURIComponent(String(f.name || '').slice(0, 200)) },
        }))));
        return back(id);
    } catch (e) {
        return back('fail');
    }
}
self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method === 'POST' && new URL(req.url).pathname.endsWith('/share-target')) {
        event.respondWith(handleShareTarget(req));
        return;
    }
    // פתיחה של דף (ניווט): אם הרשת נכשלה - הדף של "אין אינטרנט"
    if (req.mode === 'navigate') {
        event.respondWith(fetch(req).catch(() => caches.match('offline.html', { cacheName: OFFLINE_CACHE }).then((r) => r || Response.error())));
        return;
    }
    // תמונת הספר (במסך הפתיחה, במסך ↻ ובדף "אין אינטרנט"): קודם מהמטמון שבמכשיר - מיד ושלמה. מהרשת רק כשעוד לא שמורה
    // (בקשתה 2026-12-18: בפתיחה במחשב הספר נראה חתוך מלמטה - הוא הגיע מהרשת בחלקים כל פעם מחדש)
    if (req.method === 'GET' && /\/splash-book\.webp(\?|$)/.test(req.url)) {
        event.respondWith(caches.match('splash-book.webp?v=3', { cacheName: OFFLINE_CACHE })
            .then((hit) => hit || fetch(req).then((res) => {
                if (res && res.ok) { const copy = res.clone(); caches.open(OFFLINE_CACHE).then((c) => c.put('splash-book.webp?v=3', copy)).catch(() => {}); }
                return res;
            }))
            .catch(() => Response.error()));
    }
});

// ⏱️ התראה שהטלפון החזיק (חיסכון סוללה) ושוחררה יותר מחצי שעה אחרי שהשרת שלח אותה - כבר לא רלוונטית
// (לפי בקשה מפורשת, 2026-12-02: "זה הודיע לי שעתיים וחצי אחרי הזמן בתזכורות לסדר את זה"). sentAt מגיע מ-send-due-reminders.
// lateOk = תזכורת שלא קשורה לשעה (אחריות / החזרה שנגמרות בעוד שבוע) - מוצגת גם כשמגיעה באיחור
const PUSH_STALE_MS = 30 * 60 * 1000;
self.addEventListener('push', (event) => {
    let payload = { title: 'NOT10.ai', body: '' };
    if (event.data) {
        try { payload = event.data.json(); } catch { payload.body = event.data.text(); }
    }
    const title = payload.title || 'NOT10.ai';
    if (payload.sentAt && !payload.lateOk && Date.now() - Number(payload.sentAt) > PUSH_STALE_MS) {
        // בכל push חייבים להציג התראה (אחרת הדפדפן מציג הודעה כללית משלו) - מציגים בשקט וסוגרים מיד
        event.waitUntil(self.registration.showNotification(title, { tag: 'weekwise-stale', silent: true })
            .then(() => self.registration.getNotifications({ tag: 'weekwise-stale' }))
            .then((list) => list.forEach((n) => n.close()))
            .catch(() => {}));
        return;
    }
    const options = {
        body: payload.body || '',
        icon: 'icon-192.png',
        badge: 'icon-192.png',
        tag: payload.tag || 'weekwise-push-reminder'
    };
    // actions/data: כפתורי בוצע/עוד-לא ישירות על התראת-המערכת - מגיעים
    // מ-send-due-reminders (השרת שולח רק כשהאפליקציה לא פתוחה מול העיניים,
    // וכל תזכורת פעם אחת) - ר' notificationclick למטה לטיפול בלחיצה עליהם
    if (payload.actions) options.actions = payload.actions;
    if (payload.data) options.data = payload.data;
    // 🌙 תזכורת: באנדרואיד, כשפותחים את ההתראה - רצועה רחבה עם השעון הסגול על רקע לילה (הבחירה שלה, 2026-11-25:
    // "5 לאנדרואיד ולאייפון 1"). באייפון אין תמונות בהתראה, ושם נשאר הנקי (1)
    if (payload.data && payload.data.sourceType) options.image = 'reminder-banner.jpg?v=1';
    // תזכורת חזקה יותר (לפי בקשה מפורשת): רטט בטלפונים שתומכים, ותזכורת למשימה נשארת על המסך
    // עד שמגיבים (בוצע / עוד לא / החלקה) במקום להיעלם לבד. הצליל עצמו הוא צליל ההתראות של הטלפון
    options.vibrate = [400, 150, 400, 150, 700];
    options.silent = false;
    if (payload.data && payload.data.sourceType) options.requireInteraction = true;
    // נודניק: אותו tag כמו ההתראה הקודמת - renotify כדי שתצלצל/תרטוט שוב ולא תוחלף בשקט
    if (payload.renotify && options.tag) options.renotify = true;
    const work = [self.registration.showNotification(title, options)];
    // אם האפליקציה פתוחה - מציגים בה גם את פופאפ התזכורת (עם "בוצע" / "עוד לא" / "הבנתי")
    if (payload.data && payload.data.snooze) {
        work.push(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
            list.forEach((c) => c.postMessage({ type: 'weekwise-reminder-snooze', data: payload.data }));
        }));
    }
    event.waitUntil(Promise.all(work));
});

const MARK_DONE_URL = 'https://fncssznyigwlltoqlfwh.supabase.co/functions/v1/mark-reminder-done';

function focusOrOpenApp(path) {
    return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientsArr) => {
        const existing = clientsArr.find((c) => 'focus' in c);
        if (existing) {
            if ('navigate' in existing) return existing.navigate(path).then((c) => (c || existing).focus());
            return existing.focus();
        }
        return self.clients.openWindow(path);
    });
}

// פעולה על תזכורת בלי לפתוח את האפליקציה - ר' mark-reminder-done (אין session כאן בתוך
// ה-SW, לכן פונקציה נפרדת ללא אימות, שסומכת על sourceId כמזהה בלתי-ניחוש שהגיע רק דרך
// Push חתום-VAPID של השרת שלנו). action: done / snooze / dismiss
function reminderAction(data, action) {
    if (!data || !data.sourceType || !data.sourceId) return Promise.resolve();
    return fetch(MARK_DONE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, action }),
    }).catch(() => { /* לא קריטי - אפשר עדיין לסמן ידנית באפליקציה */ });
}

self.addEventListener('notificationclick', (event) => {
    const data = event.notification.data;
    event.notification.close();

    if (event.action === 'done' && data) {
        event.waitUntil(reminderAction(data, 'done'));
        return;
    }
    // "⏰ עוד לא" = נודניק: עוד התראה בעוד 5 דקות (וחוזר עד "בוצע" / "הבנתי") - לפי בקשה
    // מפורשת; קודם הכפתור רק סגר את ההתראה ולא עשה כלום
    if (event.action === 'not_done' && data) {
        event.waitUntil(reminderAction(data, 'snooze'));
        return;
    }

    // לחיצה על גוף ההתראה של תזכורת (לפי בקשה מפורשת, 2026-11-25: "לחצתי... וזה רק הביא אותי לשגרה... שיפתח גם מין
    // פתק כזה ששואל האם בוצע? או להזכיר עוד עשר דק"): האפליקציה נפתחת על הפתק של התזכורת - בוצע / להזכיר שוב בעוד
    // 10 / 30 / 60 / הבנתי. לא מסמנים כאן "הבנתי" - התשובה בפתק. אפליקציה שכבר פתוחה ברקע מקבלת הודעה (בלי טעינה מחדש)
    if (data && data.sourceType && data.sourceId) {
        const rem = { sourceType: data.sourceType, sourceId: data.sourceId, sourceDate: data.sourceDate, taskTitle: data.taskTitle || '', text: data.text || '' };
        event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
            const existing = list.find((c) => 'focus' in c);
            if (existing) {
                existing.postMessage({ type: 'weekwise-reminder-open', data: rem });
                return existing.focus();
            }
            return self.clients.openWindow(`./index.html?open=peek&rem=${encodeURIComponent(JSON.stringify(rem))}`);
        }));
        return;
    }
    // 📅 יומן שלב 3 (תזכורת נוספת / זמן לצאת / סיכום בוקר / "מה מחר"): היומן נפתח על היום של האירוע
    if (data && data.open === 'calendar') {
        const date = /^\d{4}-\d{2}-\d{2}$/.test(data.date || '') ? data.date : '';
        event.waitUntil(focusOrOpenApp(`./index.html?open=calendar${date ? `&date=${date}` : ''}`));
        return;
    }
    // 💧 תזכורת שתייה לפי הקצב (send-due-reminders): נפתח ישר מעקב המים
    if (data && data.open === 'water') {
        event.waitUntil(focusOrOpenApp('./index.html?open=water'));
        return;
    }
    // 🛡️ אחריות / החזרה שנגמרות בעוד שבוע (send-due-reminders): נפתח המסמך עצמו
    if (data && data.open === 'receipt') {
        const id = /^[0-9a-f-]{36}$/i.test(data.id || '') ? data.id : '';
        const cat = data.cat === 'business' ? 'business' : 'home';
        event.waitUntil(focusOrOpenApp(`./index.html?open=receipt${id ? `&id=${id}` : ''}&cat=${cat}`));
        return;
    }
    // 🗣️ שיחת סוף השבוע (send-due-reminders): נפתחת השיחה עצמה
    if (data && data.open === 'talk') {
        event.waitUntil(focusOrOpenApp('./index.html?open=talk'));
        return;
    }
    // תזכורת ארוחה של New Me (data.open = 'newme') פותחת ישר את התפריט של היום; אחרת - הצצה להיום
    const target = data && data.open === 'newme' ? 'newme' : 'peek';
    event.waitUntil(Promise.all([reminderAction(data, 'dismiss'), focusOrOpenApp(`./index.html?open=${target}`)]));
});

// סגירת ההתראה (החלקה הצידה / X) = "הבנתי" - לא להזכיר שוב (מבטל נודניק אם היה)
self.addEventListener('notificationclose', (event) => {
    event.waitUntil(reminderAction(event.notification.data, 'dismiss'));
});
