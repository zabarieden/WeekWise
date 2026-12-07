// Shared helpers for the Google Calendar sync feature.
//
// Imported by google-calendar-oauth-callback, google-calendar-webhook,
// google-calendar-reconcile, google-calendar-renew-channels, and
// google-calendar-outbox-drain - deliberately factored out (this repo's other
// edge functions are normally self-contained) because duplicating OAuth
// token-refresh logic across several files is a real bug-surface risk here: a
// refresh bug means silent, hard-to-notice sync death for the user.
//
// Multi-calendar: a user's Google account can have several calendars (their
// own primary one, plus any shared/subscribed ones like a booking app's
// calendar) - discovered live because there's no way to know in advance which
// ones a given user has. google_calendar_connections stores ONE row per user
// (the OAuth tokens, which are account-level, not per-calendar).
// google_calendar_watches stores ONE row per (connection, calendar) - each
// calendar needs its own sync_token (Events.list delta cursor) and its own
// push channel (Events.watch is per-calendar, not account-wide).
//
// See supabase/functions/google-calendar-*/DEPLOY.md for setup/deploy steps.

import { createClient, SupabaseClient } from "npm:@supabase/supabase-js@2";

export const GOOGLE_CLIENT_ID = Deno.env.get("GOOGLE_CLIENT_ID")!;
export const GOOGLE_CLIENT_SECRET = Deno.env.get("GOOGLE_CLIENT_SECRET")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const WEBHOOK_URL = `${SUPABASE_URL}/functions/v1/google-calendar-webhook`;

export function serviceClient(): SupabaseClient {
    return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
}

export interface GoogleConnection {
    id: string;
    user_id: string;
    username: string | null;
    google_calendar_id: string;
    access_token: string;
    refresh_token: string;
    token_expiry: string;
    is_connected: boolean;
}

export interface GoogleCalendarWatch {
    id: string;
    connection_id: string;
    google_calendar_id: string;
    calendar_summary: string | null;
    sync_token: string | null;
    channel_id: string | null;
    channel_resource_id: string | null;
    channel_token: string | null;
    channel_expiration: string | null;
    last_full_sync_at: string | null;
}

// מרעננת access_token רק אם הוא כבר פג/עומד לפוג ב-2 הדקות הקרובות - בלי
// לקרוא ל-Google בכל קריאה מיותרת. מעדכנת את השורה ב-DB עם הטוקן/תפוגה
// החדשים ומחזירה טוקן תקף לשימוש מיידי
export async function getValidAccessToken(supabase: SupabaseClient, conn: GoogleConnection): Promise<string> {
    const expiry = new Date(conn.token_expiry).getTime();
    if (expiry - Date.now() > 2 * 60 * 1000) return conn.access_token;

    const res = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
            client_id: GOOGLE_CLIENT_ID,
            client_secret: GOOGLE_CLIENT_SECRET,
            refresh_token: conn.refresh_token,
            grant_type: "refresh_token",
        }),
    });
    if (!res.ok) throw new Error(`token refresh failed: ${await res.text()}`);
    const data = await res.json();
    const newExpiry = new Date(Date.now() + data.expires_in * 1000).toISOString();
    await supabase.from("google_calendar_connections").update({
        access_token: data.access_token,
        token_expiry: newExpiry,
        updated_at: new Date().toISOString(),
    }).eq("id", conn.id);
    conn.access_token = data.access_token;
    conn.token_expiry = newExpiry;
    return data.access_token;
}

// מוצאת את כל היומנים שיש למשתמשת בחשבון גוגל שלה (לא רק primary - כל יומן
// משותף/מנוי כמו יומן של אפליקציית שיעורים) ומוודאת ששורת google_calendar_watches
// קיימת לכל אחד מהם. לא נוגעת ביומנים שכבר יש להם שורה (לא מאפסת sync_token
// קיים) - רק מוסיפה חדשים שנמצאו. נקראת גם ב-oauth-callback (חיבור ראשוני)
// וגם ב-reconcile (כדי לתפוס יומן שנוסף לחשבון גוגל אחרי החיבור הראשוני,
// בלי שהמשתמשת תצטרך להתנתק ולהתחבר מחדש)
export async function discoverCalendarWatches(supabase: SupabaseClient, conn: GoogleConnection, accessToken: string): Promise<GoogleCalendarWatch[]> {
    const res = await fetch("https://www.googleapis.com/calendar/v3/users/me/calendarList", {
        headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) throw new Error(`calendarList fetch failed: ${res.status} ${await res.text()}`);
    const data = await res.json();
    // הפריט עם primary:true הוא היומן הראשי של המשתמשת - ה-id "האמיתי" שלו
    // בפועל הוא כתובת המייל שלה, לא המילה "primary". מנרמלים אותו כאן ל-
    // google_calendar_id="primary" (אותו מזהה קבוע שכבר משמש לדחיפת אירועים
    // חדשים ב-outbox-drain) כדי שגם היומן הראשי יקבל שורת watch משלו ויסונכרן
    // דו-כיווני, במקום להיות מסונן החוצה לגמרי (באג קודם: הוא היה מתגלה שוב
    // תחת המייל האמיתי שלו ונמשך פעמיים במקביל עם שני google_calendar_id שונים
    // לאותם אירועים בפועל - זה מה שגרם למחיקה הכפולה/תקרית המחיקה ההמונית -
    // נירמול לאותו מזהה קבוע תמיד, ולא סינון מוחלט, הוא התיקון הנכון: מונע את
    // הכפילות בלי לאבד את הסנכרון של היומן הראשי)
    const calendars: any[] = (data.items || []).map((c: any) => (c.primary ? { ...c, id: "primary" } : c));

    const { data: existingWatches } = await supabase.from("google_calendar_watches")
        .select("*").eq("connection_id", conn.id);
    const existingIds = new Set((existingWatches || []).map((w: any) => w.google_calendar_id));

    const newOnes = calendars.filter((c) => !existingIds.has(c.id));
    if (newOnes.length > 0) {
        await supabase.from("google_calendar_watches").insert(
            newOnes.map((c) => ({
                connection_id: conn.id,
                google_calendar_id: c.id,
                calendar_summary: c.summary || null,
            })),
        );
    }

    const { data: allWatches } = await supabase.from("google_calendar_watches")
        .select("*").eq("connection_id", conn.id);
    return (allWatches || []) as GoogleCalendarWatch[];
}

// פותחת ערוץ Push (Events.watch) ליומן ספציפי אחד - כל יומן צריך ערוץ נפרד,
// אין "ערוץ אחד לכל היומנים". channel_token אקראי הוא מנגנון-האימות היחיד
// של google-calendar-webhook (גוף ה-Push עצמו תמיד ריק) - חייב סוד לפני
// שמזמינים ערוץ, לא אחרי
export async function openWatchChannel(supabase: SupabaseClient, watch: GoogleCalendarWatch, accessToken: string): Promise<void> {
    const channelId = crypto.randomUUID();
    const channelToken = crypto.randomUUID();
    const res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(watch.google_calendar_id)}/events/watch`,
        {
            method: "POST",
            headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
            body: JSON.stringify({ id: channelId, type: "web_hook", address: WEBHOOK_URL, token: channelToken }),
        },
    );
    if (!res.ok) throw new Error(`Events.watch failed: ${res.status} ${await res.text()}`);
    const watchData = await res.json();
    await supabase.from("google_calendar_watches").update({
        channel_id: channelId,
        channel_resource_id: watchData.resourceId,
        channel_token: channelToken,
        channel_expiration: watchData.expiration ? new Date(Number(watchData.expiration)).toISOString() : null,
        updated_at: new Date().toISOString(),
    }).eq("id", watch.id);
}

function mapGoogleEventToRow(userId: string, username: string | null, calendarId: string, ev: any) {
    // אירוע יום-שלם (all-day) מגיע עם date בלבד (לא dateTime) - אין שעה
    const startDate = ev.start?.date || (ev.start?.dateTime ? ev.start.dateTime.slice(0, 10) : null);
    const startTime = ev.start?.dateTime ? ev.start.dateTime.slice(11, 16) : null;
    // יומן שלב 2: אירוע של כמה ימים. ביום-שלם גוגל שולחת את יום הסיום "לא כולל" (היום שאחרי)
    let endDate: string | null = null;
    if (startDate && ev.end?.date && !ev.start?.dateTime) {
        const [y, m, d] = ev.end.date.split("-").map(Number);
        const last = new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
        if (last > startDate) endDate = last;
    } else if (startDate && ev.end?.dateTime) {
        const endDay = ev.end.dateTime.slice(0, 10);
        const endsAtMidnight = ev.end.dateTime.slice(11, 16) === "00:00";
        const [y, m, d] = endDay.split("-").map(Number);
        const dayBefore = new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
        const realEnd = endsAtMidnight ? dayBefore : endDay;
        if (realEnd > startDate) endDate = realEnd;
    }
    return {
        user_id: userId,
        username,
        event_title: ev.summary || "(No title)",
        event_date: startDate,
        event_time: startTime,
        end_date: endDate,
        // "פנוי" בגוגל (transparent) = "פנוי" באפליקציה - לא נחשב חפיפה
        is_free: ev.transparency === "transparent",
        source: "calendar",
        recurrence_group_id: null,
        google_event_id: ev.id,
        google_calendar_id: calendarId,
        google_etag: ev.etag || null,
        google_updated: ev.updated || null,
        google_synced_at: new Date().toISOString(),
    };
}

const dayOf = (t: any): string | null => t?.date || (t?.dateTime ? String(t.dateTime).slice(0, 10) : null);
const timeOf = (t: any): string | null => t?.dateTime ? String(t.dateTime).slice(11, 16) : null;
const hhmm = (v: unknown): string | null => v ? String(v).slice(0, 5) : null;

// סדרה חוזרת שהאפליקציה עצמה שלחה לגוגל נשלחת כאירוע חוזר אחד, וכל השורות שלה באפליקציה
// שומרות את המזהה של הסדרה כולה (ר' google-calendar-outbox-drain). גוגל מחזירה כל מופע
// במזהה משלו (מזהה-הסדרה_תאריך) עם recurringEventId ו-originalStartTime - ולכן ההתאמה
// הרגילה לפי ev.id לא מצאה אותן, וכל מופע נוסף שוב כמשימה נפרדת בלי התזכורת (כך נוצרה
// ההתראה הכפולה). כאן מוצאים את השורה של המופע לפי היום המקורי שלו (העוגן שלא זז),
// ואם המופע כבר הוזז - לפי היום שבו הוא נמצא עכשיו (לא במחיקה: שם רק לפי העוגן, כדי
// שלא תימחק בטעות שורה של מופע אחר שהוזז לאותו יום).
// known = יש באפליקציה סדרה עם המזהה הזה (גם אם לא נמצאה שורה למופע הספציפי)
async function findAppSeriesOccurrence(supabase: SupabaseClient, conn: GoogleConnection, watch: GoogleCalendarWatch, ev: any, allowMoved = true): Promise<{ known: boolean; row: any; origDate: string | null; origTime: string | null }> {
    const origDate = dayOf(ev.originalStartTime);
    const origTime = timeOf(ev.originalStartTime);
    if (!ev.recurringEventId) return { known: false, row: null, origDate, origTime };
    const { data } = await supabase.from("calendar_events")
        .select("id, updated_at, event_date, event_time, recurrence_original_date, recurrence_original_time, google_calendar_id")
        .eq("user_id", conn.user_id).eq("google_event_id", ev.recurringEventId).not("recurrence_group_id", "is", null);
    const rows = (data ?? []).filter((r: any) => r.google_calendar_id === watch.google_calendar_id
        || (!r.google_calendar_id && watch.google_calendar_id === conn.google_calendar_id));
    if (!rows.length) return { known: false, row: null, origDate, origTime };
    const byAnchor = origDate ? rows.filter((r: any) => (r.recurrence_original_date || r.event_date) === origDate) : [];
    let row: any = byAnchor.find((r: any) => !origTime || hhmm(r.recurrence_original_time || r.event_time) === origTime) || byAnchor[0] || null;
    const nowDate = dayOf(ev.start);
    if (!row && nowDate && allowMoved) {
        const nowTime = timeOf(ev.start);
        const byNow = rows.filter((r: any) => r.event_date === nowDate);
        row = byNow.find((r: any) => !nowTime || hhmm(r.event_time) === nowTime) || byNow[0] || null;
    }
    return { known: true, row, origDate, origTime };
}

// מבצעת משיכת-דלתא אחת (delta pull) עבור יומן ספציפי אחד (לא כל היומנים
// ביחד): Events.list עם ה-sync_token השמור על אותו watch (או, אם אין/פג -
// חלון-זמן חסום ל-90 יום אחורה כזריעה מחדש), מתאימה כל אירוע-שהוחזר לפי
// google_event_id (בשילוב עם google_calendar_id, כי אותו google_event_id
// יכול תיאורטית להתקיים בשני יומנים שונים), מכניסה/מעדכנת/מוחקת בהתאם.
// "מנצח-לפי-כתיבה-אחרונה": Google מנצח רק אם updated שלו מאוחר מ-updated_at
// המקומי - אחרת רק שדות-המעקב (google_*) מתעדכנים, לא תוכן האירוע
export async function pullDeltaForWatch(supabase: SupabaseClient, conn: GoogleConnection, watch: GoogleCalendarWatch, accessToken: string): Promise<{ checked: number; applied: number }> {
    let checked = 0, applied = 0;
    let pageToken: string | undefined;
    let syncToken = watch.sync_token || undefined;
    let newSyncToken: string | undefined;
    let needsReseed = false;
    // אימונים שהאפליקציה עצמה שלחה ליומן (google-calendar-workouts) - לא מייבאים אותם בחזרה כאירועים.
    // מזוהים לפי extendedProperties.private.not10Workout, או לפי המזהה ששמור ב-workout_plan (גם מופע של
    // סדרה חוזרת, וגם אירוע שבוטל - שם גוגל לא תמיד שולחת את ה-extendedProperties)
    const { data: workoutRows } = await supabase.from("workout_plan").select("google_event_id").eq("user_id", conn.user_id).not("google_event_id", "is", null);
    const workoutEventIds = new Set((workoutRows ?? []).map((r: { google_event_id: string }) => r.google_event_id));
    const isWorkoutEvent = (ev: { id?: string; recurringEventId?: string; extendedProperties?: { private?: Record<string, string> } }) =>
        !!(ev.extendedProperties && ev.extendedProperties.private && ev.extendedProperties.private.not10Workout)
        || (!!ev.id && workoutEventIds.has(ev.id)) || (!!ev.recurringEventId && workoutEventIds.has(ev.recurringEventId));

    do {
        const params = new URLSearchParams({ singleEvents: "true", maxResults: "250" });
        if (pageToken) params.set("pageToken", pageToken);
        if (syncToken) params.set("syncToken", syncToken);
        else {
            const timeMin = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
            params.set("timeMin", timeMin);
        }
        const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(watch.google_calendar_id)}/events?${params}`;
        const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });

        if (res.status === 410) {
            // sync_token פג/לא תקף יותר - זריעה מחדש עם חלון-זמן חסום
            needsReseed = true;
            syncToken = undefined;
            pageToken = undefined;
            continue;
        }
        if (!res.ok) throw new Error(`Events.list failed for calendar ${watch.google_calendar_id}: ${res.status} ${await res.text()}`);
        const data = await res.json();

        for (const ev of data.items || []) {
            checked++;
            if (isWorkoutEvent(ev)) continue;
            if (ev.status === "cancelled") {
                // RPC (לא .delete() ישיר) - מגדירה דגל בתוך הטרנזקציה שהטריגר על
                // calendar_events בודק כדי *לא* להכניס מחיקה-הד לתור-היציאה.
                // בלי זה: המחיקה המקומית הזו הייתה מפעילה את הטריגר, שהיה דוחף
                // מחיקה חזרה לגוגל על אירוע שגוגל כבר ידעה שנמחק - מיותר במקרה
                // הרגיל, אבל מסוכן בפועל (ר' התקרית ב-DEPLOY.md - זה בדיוק מה
                // שמחק אירועים אמיתיים בטעות)
                await supabase.rpc("delete_calendar_event_internal", {
                    p_user_id: conn.user_id, p_google_event_id: ev.id, p_google_calendar_id: watch.google_calendar_id,
                });
                // מופע אחד שבוטל בגוגל מתוך סדרה של האפליקציה - השורות שלה שומרות את מזהה-הסדרה,
                // אז הקריאה למעלה לא מוצאת אותו. נמחקת רק השורה של המופע הזה, גם היא בלי הד לגוגל
                if (ev.recurringEventId) {
                    const occ = await findAppSeriesOccurrence(supabase, conn, watch, ev, false);
                    if (occ.row) {
                        await supabase.rpc("delete_calendar_event_row_internal", { p_user_id: conn.user_id, p_event_id: occ.row.id });
                    }
                }
                applied++;
                continue;
            }
            let { data: existing } = await supabase.from("calendar_events")
                .select("id, updated_at")
                .eq("user_id", conn.user_id).eq("google_event_id", ev.id).eq("google_calendar_id", watch.google_calendar_id).maybeSingle();
            // שורות ישנות שסונכרנו לפני שהייתה עמודת google_calendar_id (היא ריקה אצלן) - בלי
            // ההתאמה הזו כל משיכה מה-primary יצרה עותק כפול שלהן (כך נוצרו "חתונה עמית",
            // "חינה" ו"טומי מגיע" פעמיים). מאמצים את השורה הקיימת ומשלימים לה את היומן
            if (!existing && watch.google_calendar_id === conn.google_calendar_id) {
                const { data: legacy } = await supabase.from("calendar_events")
                    .select("id, updated_at")
                    .eq("user_id", conn.user_id).eq("google_event_id", ev.id).is("google_calendar_id", null).maybeSingle();
                if (legacy) {
                    await supabase.from("calendar_events").update({ google_calendar_id: watch.google_calendar_id, google_synced_at: new Date().toISOString() }).eq("id", legacy.id);
                    existing = legacy;
                }
            }

            const row = mapGoogleEventToRow(conn.user_id, conn.username, watch.google_calendar_id, ev);

            // מופע מתוך סדרה של האפליקציה (ר' findAppSeriesOccurrence): מעדכנים את השורה שכבר יש לו
            // ולא מוסיפים עוד אחת. מזהה-הסדרה, הקבוצה, היומן והתזכורת נשארים - רק התוכן מתעדכן
            if (!existing && ev.recurringEventId) {
                const occ = await findAppSeriesOccurrence(supabase, conn, watch, ev);
                if (occ.known) {
                    if (occ.row) {
                        const tracking = { google_etag: row.google_etag, google_updated: row.google_updated, google_synced_at: row.google_synced_at };
                        const googleUpdated = ev.updated ? new Date(ev.updated).getTime() : 0;
                        const localUpdated = occ.row.updated_at ? new Date(occ.row.updated_at).getTime() : 0;
                        if (googleUpdated > localUpdated) {
                            await supabase.from("calendar_events").update({
                                event_title: row.event_title, event_date: row.event_date, event_time: row.event_time,
                                end_date: row.end_date, is_free: row.is_free,
                                // העוגן נשמר גם כשהמופע זז - בלעדיו לא היה אפשר למצוא אותו בפעם הבאה
                                recurrence_original_date: occ.row.recurrence_original_date || occ.origDate || occ.row.event_date,
                                recurrence_original_time: occ.row.recurrence_original_time || occ.origTime || occ.row.event_time,
                                ...tracking,
                            }).eq("id", occ.row.id);
                        } else {
                            await supabase.from("calendar_events").update(tracking).eq("id", occ.row.id);
                        }
                    }
                    // סדרה מוכרת בלי שורה למופע הזה (למשל מופע שנמחק באפליקציה, והמחיקה עוד לא
                    // הגיעה לגוגל) - לא מוסיפים אותו שוב
                    applied++;
                    continue;
                }
            }

            if (!existing) {
                await supabase.from("calendar_events").insert(row);
                applied++;
            } else {
                const googleUpdated = ev.updated ? new Date(ev.updated).getTime() : 0;
                const localUpdated = existing.updated_at ? new Date(existing.updated_at).getTime() : 0;
                if (googleUpdated > localUpdated) {
                    // בלי source: שורה קיימת שומרת על הסוג שלה - פתק שנגרר לתאריך (note_task)
                    // לא הופך לאירוע יומן רגיל רק כי נערך בגוגל
                    const { source: _source, ...updateRow } = row;
                    await supabase.from("calendar_events").update(updateRow).eq("id", existing.id);
                } else {
                    // המקומי מנצח - רק שדות-מעקב, לא תוכן (הגרסה המקומית תידחף
                    // חזרה לגוגל דרך תור-היציאה, ר' google-calendar-outbox-drain)
                    await supabase.from("calendar_events").update({
                        google_etag: row.google_etag, google_updated: row.google_updated, google_synced_at: row.google_synced_at,
                    }).eq("id", existing.id);
                }
                applied++;
            }
        }
        pageToken = data.nextPageToken;
        if (data.nextSyncToken) newSyncToken = data.nextSyncToken;
    } while (pageToken);

    await supabase.from("google_calendar_watches").update({
        sync_token: newSyncToken || null,
        last_full_sync_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
    }).eq("id", watch.id);

    if (needsReseed && !newSyncToken) {
        console.error(`No nextSyncToken returned after reseed for watch ${watch.id} (calendar ${watch.google_calendar_id})`);
    }

    return { checked, applied };
}

// עוברת על כל היומנים של החיבור (מגלה חדשים קודם, כדי שיומן שנוסף בגוגל
// אחרי החיבור הראשוני ייתפס גם הוא) ומושכת דלתא לכל אחד בנפרד - כשל ביומן
// אחד לא עוצר את השאר
export async function pullDeltaForConnection(supabase: SupabaseClient, conn: GoogleConnection): Promise<{ checked: number; applied: number; calendars: number }> {
    const accessToken = await getValidAccessToken(supabase, conn);
    const watches = await discoverCalendarWatches(supabase, conn, accessToken);

    let checked = 0, applied = 0;
    for (const watch of watches) {
        try {
            const result = await pullDeltaForWatch(supabase, conn, watch, accessToken);
            checked += result.checked;
            applied += result.applied;
        } catch (err) {
            console.error(`Pull failed for watch ${watch.id} (calendar ${watch.google_calendar_id}, connection ${conn.id}): ${err}`);
        }
    }
    return { checked, applied, calendars: watches.length };
}
