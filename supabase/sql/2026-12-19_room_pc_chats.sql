-- 💻 השיחות של המחשב בחדר הסודי (2026-12-19, בקשתה: "המחשב - אפשר לשמור שיחות כמו בגמיני ויש היסטוריה בצד בקטן שיהיה
-- ממש חמוד וזה גם AI"; ובשאלה: "בחשבון, בכל המכשירים"). כל שיחה = שורה אחת: כותרת קצרה (מה שנכתב / נבחר ראשון) וכל
-- השיחה כמו שהיא במסך (history - הצמתים, הבחירות, מה שנכתב חופשי ותשובות ה-AI). כל שיחה נמחקת לבד מההיסטוריה שבצד,
-- והכול נמחק עם החשבון (on delete cascade)
create table if not exists public.room_pc_chats (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    title text not null default '' check (char_length(title) <= 120),
    history jsonb not null default '[]'::jsonb check (jsonb_typeof(history) = 'array' and octet_length(history::text) <= 200000),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists room_pc_chats_user_updated on public.room_pc_chats (user_id, updated_at desc);
alter table public.room_pc_chats enable row level security;
drop policy if exists "Users read own pc chats" on public.room_pc_chats;
create policy "Users read own pc chats" on public.room_pc_chats for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Users add own pc chats" on public.room_pc_chats;
create policy "Users add own pc chats" on public.room_pc_chats for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Users update own pc chats" on public.room_pc_chats;
create policy "Users update own pc chats" on public.room_pc_chats for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "Users delete own pc chats" on public.room_pc_chats;
create policy "Users delete own pc chats" on public.room_pc_chats for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.room_pc_chats from public, anon, authenticated;
grant select, insert, update, delete on public.room_pc_chats to authenticated;
grant select, insert, update, delete on public.room_pc_chats to service_role;
