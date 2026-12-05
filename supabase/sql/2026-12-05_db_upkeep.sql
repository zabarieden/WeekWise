-- 2026-12-05: database upkeep before launch (approved by the owner on 2026-12-05).
-- 1) The pg_cron run log (cron.job_run_details) kept every run since July: ~2,900 runs a day (reminders and the
--    Google Calendar outbox run every minute) = 292 MB of the 321 MB database. The free plan stops writes at 500 MB.
--    Keep 3 days of history, cleaned every night.
select cron.schedule(
    'purge-cron-run-log-daily',
    '15 3 * * *',
    $$delete from cron.job_run_details where end_time < now() - interval '3 days'$$
);
delete from cron.job_run_details where end_time < now() - interval '3 days';
-- run on its own (not inside a transaction) to give the space back:
-- vacuum full cron.job_run_details;

-- 2) Every request filters by the signed-in user (RLS: auth.uid() = user_id). These 5 tables had no index that
--    starts with user_id, so each request read the whole table.
create index if not exists calendar_sync_outbox_user_id_idx on public.calendar_sync_outbox (user_id);
create index if not exists custom_sport_types_user_id_idx on public.custom_sport_types (user_id);
create index if not exists goal_shares_user_id_idx on public.goal_shares (user_id);
create index if not exists schedule_completions_user_id_idx on public.schedule_completions (user_id);
create index if not exists vision_goal_notes_user_id_idx on public.vision_goal_notes (user_id);
