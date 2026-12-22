-- 2026-12-22: one book for all dreams, a journal for each dream.
-- Several open journals are allowed now (one per dream), so the old one-open-per-user index goes.
drop index if exists public.dream_journals_one_open;
create unique index if not exists dream_journals_one_per_dream on public.dream_journals (dream_item_id) where dream_item_id is not null;
