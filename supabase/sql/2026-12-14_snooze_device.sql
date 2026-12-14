-- ⏰ "עוד 10 דק׳" בזמן גם כשמכשיר אחר פתוח (אושר 2026-12-14): באיזה מכשיר לחצו על הנודניק (אותו מזהה כמו ב-reminder_presence).
-- send-due-reminders מחכה למכשיר פתוח רק אם הוא המכשיר שלחצו בו; אחרת ההתראה נשלחת מיד. ריק = לחצו בהתראה עצמה - לא מחכים.
alter table public.reminder_snoozes add column if not exists device_id text;
