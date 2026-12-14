-- 🍽️ המאכלים של כל משתמש (2026-12-14, "בלי להמציא קלוריות"): מאכל שלא זוהה, ונבחר מההצעות או הוזן ידנית, נשמר כאן
-- ומזוהה לבד בפעם הבאה בכל המכשירים. כל שורה של המשתמש נשמרת כ"עוד לא נבדקה"; רק אחרי בדיקה (status = 'verified',
-- מהשרת בלבד) המאכל - בלי פרטי מי שהוסיף - מזוהה גם אצל משתמשים אחרים.
create table if not exists public.user_foods (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    name text not null check (char_length(btrim(name)) between 2 and 80),
    name_key text not null check (char_length(name_key) between 1 and 80),
    basis text not null default 'g100' check (basis in ('g100', 'unit')),
    unit_g numeric check (unit_g is null or (unit_g > 0 and unit_g <= 5000)),
    kcal numeric not null check (kcal >= 0 and kcal <= 5000),
    protein numeric check (protein is null or (protein >= 0 and protein <= 500)),
    carbs numeric check (carbs is null or (carbs >= 0 and carbs <= 1000)),
    fat numeric check (fat is null or (fat >= 0 and fat <= 500)),
    source text not null default 'manual' check (source in ('manual', 'pick', 'tzameret', 'usda', 'openfoodfacts', 'web')),
    source_url text check (source_url is null or char_length(source_url) <= 500),
    status text not null default 'needs_verification' check (status in ('user_created', 'pending_review', 'needs_verification', 'verified', 'rejected')),
    lang text not null default 'he' check (char_length(lang) between 2 and 5),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (user_id, name_key),
    check (basis <> 'g100' or kcal <= 905)
);
create index if not exists user_foods_verified_idx on public.user_foods (updated_at desc) where status = 'verified';
alter table public.user_foods enable row level security;
drop policy if exists "Users read own foods" on public.user_foods;
create policy "Users read own foods" on public.user_foods for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Users add own foods" on public.user_foods;
create policy "Users add own foods" on public.user_foods for insert to authenticated with check (user_id = (select auth.uid()) and status <> 'verified');
drop policy if exists "Users update own foods" on public.user_foods;
create policy "Users update own foods" on public.user_foods for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and status <> 'verified');
drop policy if exists "Users delete own foods" on public.user_foods;
create policy "Users delete own foods" on public.user_foods for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.user_foods from public, anon, authenticated;
grant select, insert, update, delete on public.user_foods to authenticated;
grant select, insert, update, delete on public.user_foods to service_role;

-- מאכלים שנבדקו, בלי מזהה של מי שהוסיף
create or replace function public.verified_foods(p_lang text)
returns table (name text, basis text, unit_g numeric, kcal numeric, protein numeric, carbs numeric, fat numeric, source text, status text, lang text)
language sql stable security definer set search_path = public, pg_temp
as $$
    select f.name, f.basis, f.unit_g, f.kcal, f.protein, f.carbs, f.fat, f.source, f.status, f.lang
    from public.user_foods f where f.status = 'verified' and f.lang = p_lang order by f.updated_at desc limit 500;
$$;
revoke all on function public.verified_foods(text) from public, anon, authenticated;
grant execute on function public.verified_foods(text) to authenticated;

-- תשובות של חיפוש מאכל (מאגרי מוצרים / רשת), משותף לכולם ובלי שום פרט של משתמש. רק השרת קורא וכותב
create table if not exists public.food_lookup_cache (
    cache_key text primary key check (char_length(cache_key) <= 200),
    results jsonb not null default '[]'::jsonb,
    created_at timestamptz not null default now()
);
alter table public.food_lookup_cache enable row level security;
revoke all on public.food_lookup_cache from public, anon, authenticated;
grant select, insert, update, delete on public.food_lookup_cache to service_role;
