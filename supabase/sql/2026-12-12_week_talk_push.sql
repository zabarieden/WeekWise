-- 🗣️ התראה בטלפון לשיחת סוף השבוע (בקשתה 2026-12-12): send-due-reminders מסמן את המסירה ב-reminder_deliveries
-- עם source_type = 'week_talk' (פעם אחת ביום השיחה). ה-CHECK הקיים מאפשר רק את הסוגים הקודמים - מוסיפים את החדש.
alter table public.reminder_deliveries drop constraint if exists reminder_deliveries_source_type_check;
alter table public.reminder_deliveries add constraint reminder_deliveries_source_type_check
    check (source_type ~ '^(schedule|event|workout|event_leave|event_r[0-9]{1,5}|cal_morning|cal_evening|water_s[0-9]{1,2}|week_talk)$');
