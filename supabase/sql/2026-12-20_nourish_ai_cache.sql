-- 🤖 NOT10 Nourish+ AI helpers (her picks 2026-12-19, "1 per action; what is saved never costs again"):
-- answers the nourish-ai edge function already gave are kept here, so asking the same thing again is free.
-- Only the edge function (service role) reads and writes; a person can see and delete their own rows.
-- user_id null = a shared answer with no personal data in it (a one-line explanation of a word, idea 92).

create table if not exists public.nm_ai_cache (
    id uuid primary key default gen_random_uuid(),
    user_id uuid references auth.users(id) on delete cascade,
    mode text not null check (char_length(mode) between 1 and 30),
    lang text not null check (char_length(lang) between 2 and 5),
    ckey text not null check (char_length(ckey) between 1 and 200),
    result jsonb not null,
    created_at timestamptz not null default now()
);

create unique index if not exists nm_ai_cache_key
    on public.nm_ai_cache (coalesce(user_id, '00000000-0000-0000-0000-000000000000'::uuid), mode, lang, ckey);
create index if not exists nm_ai_cache_user_time on public.nm_ai_cache (user_id, created_at);

alter table public.nm_ai_cache enable row level security;

revoke all on public.nm_ai_cache from public, anon, authenticated;
grant select, delete on public.nm_ai_cache to authenticated;
grant all on public.nm_ai_cache to service_role;

drop policy if exists nm_ai_cache_read_own on public.nm_ai_cache;
create policy nm_ai_cache_read_own on public.nm_ai_cache
    for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists nm_ai_cache_delete_own on public.nm_ai_cache;
create policy nm_ai_cache_delete_own on public.nm_ai_cache
    for delete to authenticated using (user_id = (select auth.uid()));
