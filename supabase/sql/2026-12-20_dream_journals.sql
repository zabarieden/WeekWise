-- 📖 "יומן החלומות שלי" (2026-12-20, בקשתה: "יומן אחד אבל בחזון ביחד וברגע שנגיד זה מתממש מתגשם אז היומן הזה הופך לזכוכית...
-- ואז מה החלום החדש"; ובשאלות: לכולם ב"רשימות", הרשימה של "בשבילי" נשארת ומחוברת, טבלה חדשה - "כן, מאשרת").
-- כל חלום = שורה אחת: הכותרת, הקטגוריה (אותן קטגוריות כמו רשימת החלומות), החלום מהרשימה שממנו התחיל (אם יש), איך זה ייראה,
-- למה זה חשוב, צעדים קטנים (steps) ודפים מהדרך (entries). חלום אחד פתוח בכל פעם; "החלום התגשם" = done_at, והיומן עובר למדף.
-- on_home = שורה במסך הבית לפי בחירה. הכול נמחק עם החשבון (on delete cascade)
create table if not exists public.dream_journals (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    title text not null check (char_length(title) between 1 and 200),
    category text check (category is null or char_length(category) <= 20),
    dream_item_id uuid references public.dream_items(id) on delete set null,
    vision text not null default '' check (char_length(vision) <= 3000),
    why text not null default '' check (char_length(why) <= 2000),
    steps jsonb not null default '[]'::jsonb check (jsonb_typeof(steps) = 'array' and octet_length(steps::text) <= 30000),
    entries jsonb not null default '[]'::jsonb check (jsonb_typeof(entries) = 'array' and octet_length(entries::text) <= 200000),
    on_home boolean not null default false,
    done_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
-- חלום אחד פתוח בכל פעם
create unique index if not exists dream_journals_one_open on public.dream_journals (user_id) where done_at is null;
create index if not exists dream_journals_user_created on public.dream_journals (user_id, created_at desc);
alter table public.dream_journals enable row level security;
drop policy if exists "Users read own dream journals" on public.dream_journals;
create policy "Users read own dream journals" on public.dream_journals for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Users add own dream journals" on public.dream_journals;
create policy "Users add own dream journals" on public.dream_journals for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Users update own dream journals" on public.dream_journals;
create policy "Users update own dream journals" on public.dream_journals for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "Users delete own dream journals" on public.dream_journals;
create policy "Users delete own dream journals" on public.dream_journals for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.dream_journals from public, anon, authenticated;
grant select, insert, update, delete on public.dream_journals to authenticated;
grant select, insert, update, delete on public.dream_journals to service_role;
