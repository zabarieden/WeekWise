-- 💳 הכרטיסים בתקציב (2026-12-17, בקשתה: "שישמור רק את 4 הספרות האחרונות... שהם יוכלו לראות כמה מקום יש להם כמו בבנק -
-- מתוך מסגרת של ככה וככה נשאר ככה וככה... להוסיף ידנית... את ה-4 ספרות"):
--  * recurring_expenses.card_last4 - על איזה כרטיס יורדת ההוצאה הקבועה: רק 4 ספרות, אף פעם לא מספר מלא (CHECK)
--  * payment_cards - לכל כרטיס (לפי 4 הספרות) שם לבחירה ומסגרת אשראי. מה שנוצל מחושב באפליקציה מההוצאות הקבועות
alter table public.recurring_expenses add column if not exists card_last4 text;
alter table public.recurring_expenses drop constraint if exists recurring_expenses_card_last4_check;
alter table public.recurring_expenses add constraint recurring_expenses_card_last4_check check (card_last4 is null or card_last4 ~ '^[0-9]{4}$');

create table if not exists public.payment_cards (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    last4 text not null check (last4 ~ '^[0-9]{4}$'),
    name text check (name is null or char_length(btrim(name)) between 1 and 40),
    credit_limit numeric check (credit_limit is null or (credit_limit >= 0 and credit_limit <= 100000000)),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (user_id, last4)
);
alter table public.payment_cards enable row level security;
drop policy if exists "Users read own cards" on public.payment_cards;
create policy "Users read own cards" on public.payment_cards for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Users add own cards" on public.payment_cards;
create policy "Users add own cards" on public.payment_cards for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Users update own cards" on public.payment_cards;
create policy "Users update own cards" on public.payment_cards for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "Users delete own cards" on public.payment_cards;
create policy "Users delete own cards" on public.payment_cards for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.payment_cards from public, anon, authenticated;
grant select, insert, update, delete on public.payment_cards to authenticated;
grant select, insert, update, delete on public.payment_cards to service_role;
