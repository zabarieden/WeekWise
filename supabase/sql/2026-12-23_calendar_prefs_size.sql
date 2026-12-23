-- 🔄 the account settings (user_premium.calendar_prefs) reached the old 4,000-byte cap (checked on the UNcompressed value)
-- since the full device sync (ls) - every save failed silently from 2026-12-20: gifts and tours came back on another device.
-- Her OK 2026-12-23 ("כן, מאשרת"). New cap 64 KB - still a guard, with plenty of room.
alter table public.user_premium drop constraint if exists user_premium_calendar_prefs_size;
alter table public.user_premium add constraint user_premium_calendar_prefs_size
    check (calendar_prefs is null or (jsonb_typeof(calendar_prefs) = 'object' and pg_column_size(calendar_prefs) < 65536));
