-- 💼 Work tasks (her picks 2026-12-03): days, due date, urgency, top 3, time estimate, sub-steps, project,
-- waiting for, note and link, repeat and carry-over - all kept in one jsonb per task (my_center_tasks, task_type 'work').
-- Additive only: existing rows keep work = null.
alter table public.my_center_tasks add column if not exists work jsonb;
alter table public.my_center_tasks drop constraint if exists my_center_tasks_work_shape;
alter table public.my_center_tasks add constraint my_center_tasks_work_shape
    check (work is null or (jsonb_typeof(work) = 'object' and pg_column_size(work) < 20000));
