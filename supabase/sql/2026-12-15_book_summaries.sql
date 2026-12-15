-- 📚 "ספרים מומלצים": מה כתוב בגב של כל ספר, בכל שפה (בקשתה 2026-12-15). נכתב פעם אחת לכל ספר ושפה בפונקציה book-summary,
-- משותף לכולם ובלי שום פרט של משתמש. רק השרת קורא וכותב (כמו food_lookup_cache)
create table if not exists public.book_summaries (
    book_key text not null check (char_length(book_key) between 3 and 400),
    lang text not null check (lang ~ '^[a-z]{2}$'),
    summary text not null default '' check (char_length(summary) <= 700),
    created_at timestamptz not null default now(),
    primary key (book_key, lang)
);
alter table public.book_summaries enable row level security;
revoke all on public.book_summaries from public, anon, authenticated;
grant select, insert, update, delete on public.book_summaries to service_role;
