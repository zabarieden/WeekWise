-- 👭 אתגר עם חבר (2026-12-19, בקשתה: "ואת 30 אני רוצה שתפתח יותר שזו תהיה אפליקציה שיתופית ואני לא רוצה שתראה יותר
-- מידי מהנוריש"; ובשאלה מי יכול להצטרף: "כל מי שיש לו את האפליקציה").
-- מי שבאתגר של Nourish+ שולח/ת קישור (?fc=TOKEN). מי שפותח/ת את הקישור עם חשבון באפליקציה - מצטרף/ת עם שם שבוחרים.
-- מה רואים: רק את שם האתגר, הימים, השמות שכל אחד בחר וה-✓ של כל אחד. שום דבר אחר מ-Nourish+ (לא תפריט, לא משקל).
-- ה-✓ של מי שיצר/ה את האתגר מגיע לבד מהסימון שלו/ה באתגר עצמו (טריגר על new_me_challenge_days).
-- הכול נמחק עם החשבון (on delete cascade), ומי שעוזב/ת - נמחקים גם ה-✓ שלו/ה.

create table if not exists public.friend_challenges (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references auth.users(id) on delete cascade,
    challenge_id uuid references public.new_me_challenges(id) on delete set null,
    challenge_key text not null default '' check (char_length(challenge_key) <= 60),
    title text not null check (char_length(title) between 1 and 80),
    icon text not null default '' check (char_length(icon) <= 16),
    start_date date not null,
    days integer not null check (days between 1 and 60),
    token text not null unique check (token ~ '^[A-Za-z0-9_-]{20,64}$'),
    created_at timestamptz not null default now()
);
alter table public.friend_challenges add column if not exists icon text not null default '' check (char_length(icon) <= 16);
create unique index if not exists friend_challenges_challenge on public.friend_challenges (challenge_id) where challenge_id is not null;
create index if not exists friend_challenges_owner on public.friend_challenges (owner_id);

create table if not exists public.friend_challenge_members (
    challenge_id uuid not null references public.friend_challenges(id) on delete cascade,
    user_id uuid not null references auth.users(id) on delete cascade,
    name text not null check (char_length(btrim(name)) between 1 and 30),
    joined_at timestamptz not null default now(),
    primary key (challenge_id, user_id)
);
create index if not exists friend_challenge_members_user on public.friend_challenge_members (user_id);

create table if not exists public.friend_challenge_days (
    challenge_id uuid not null,
    user_id uuid not null,
    day date not null,
    created_at timestamptz not null default now(),
    primary key (challenge_id, user_id, day),
    foreign key (challenge_id, user_id) references public.friend_challenge_members(challenge_id, user_id) on delete cascade
);

-- חבר/ה באתגר? (security definer - כדי שהמדיניות של טבלת החברים לא תקרא לעצמה)
create or replace function public.is_friend_challenge_member(cid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
    select exists (select 1 from public.friend_challenge_members m where m.challenge_id = cid and m.user_id = (select auth.uid()));
$$;
revoke all on function public.is_friend_challenge_member(uuid) from public, anon;
grant execute on function public.is_friend_challenge_member(uuid) to authenticated;

alter table public.friend_challenges enable row level security;
alter table public.friend_challenge_members enable row level security;
alter table public.friend_challenge_days enable row level security;

drop policy if exists "Members read friend challenge" on public.friend_challenges;
create policy "Members read friend challenge" on public.friend_challenges for select to authenticated
    using (owner_id = (select auth.uid()) or public.is_friend_challenge_member(id));
drop policy if exists "Owner stops friend challenge" on public.friend_challenges;
create policy "Owner stops friend challenge" on public.friend_challenges for delete to authenticated
    using (owner_id = (select auth.uid()));

drop policy if exists "Members read members" on public.friend_challenge_members;
create policy "Members read members" on public.friend_challenge_members for select to authenticated
    using (public.is_friend_challenge_member(challenge_id));
drop policy if exists "Member renames self" on public.friend_challenge_members;
create policy "Member renames self" on public.friend_challenge_members for update to authenticated
    using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "Member leaves" on public.friend_challenge_members;
create policy "Member leaves" on public.friend_challenge_members for delete to authenticated
    using (user_id = (select auth.uid()));

drop policy if exists "Members read days" on public.friend_challenge_days;
create policy "Members read days" on public.friend_challenge_days for select to authenticated
    using (public.is_friend_challenge_member(challenge_id));
-- ✓ רק לעצמי, רק בימים של האתגר, ורק היום או אתמול (יום אחד לכל כיוון בגלל אזורי זמן)
drop policy if exists "Member marks own day" on public.friend_challenge_days;
create policy "Member marks own day" on public.friend_challenge_days for insert to authenticated
    with check (
        user_id = (select auth.uid())
        and public.is_friend_challenge_member(challenge_id)
        and day between current_date - 2 and current_date + 1
        and exists (select 1 from public.friend_challenges f where f.id = friend_challenge_days.challenge_id
                    and friend_challenge_days.day between f.start_date and f.start_date + (f.days - 1))
    );
drop policy if exists "Member unmarks own day" on public.friend_challenge_days;
create policy "Member unmarks own day" on public.friend_challenge_days for delete to authenticated
    using (user_id = (select auth.uid()));

revoke all on public.friend_challenges from public, anon, authenticated;
revoke all on public.friend_challenge_members from public, anon, authenticated;
revoke all on public.friend_challenge_days from public, anon, authenticated;
grant select, delete on public.friend_challenges to authenticated;
grant select, delete on public.friend_challenge_members to authenticated;
grant update (name) on public.friend_challenge_members to authenticated;
grant select, insert, delete on public.friend_challenge_days to authenticated;
grant select, insert, update, delete on public.friend_challenges to service_role;
grant select, insert, update, delete on public.friend_challenge_members to service_role;
grant select, insert, update, delete on public.friend_challenge_days to service_role;

-- יצירת הקישור (או החזרת הקישור הקיים) לאתגר של Nourish+ שלי + השם שלי בו + ה-✓ שכבר סימנתי
drop function if exists public.friend_challenge_create(uuid, text, text);
create or replace function public.friend_challenge_create(p_challenge_id uuid, p_name text, p_title text, p_icon text)
returns text language plpgsql security definer set search_path = '' as $$
declare
    uid uuid := (select auth.uid());
    c public.new_me_challenges%rowtype;
    fid uuid;
    tok text;
    nm text := left(btrim(coalesce(p_name, '')), 30);
    ttl text := left(btrim(coalesce(p_title, '')), 80);
    ico text := left(btrim(coalesce(p_icon, '')), 16);
begin
    if uid is null then raise exception 'auth'; end if;
    if char_length(nm) < 1 then raise exception 'name'; end if;
    select * into c from public.new_me_challenges where id = p_challenge_id and user_id = uid;
    if not found then raise exception 'challenge'; end if;
    if char_length(ttl) < 1 then ttl := c.challenge_key; end if;
    select f.id, f.token into fid, tok from public.friend_challenges f where f.challenge_id = c.id;
    if fid is null then
        tok := replace(pg_catalog.gen_random_uuid()::text, '-', '');
        insert into public.friend_challenges (owner_id, challenge_id, challenge_key, title, icon, start_date, days, token)
            values (uid, c.id, c.challenge_key, ttl, ico, c.start_date, least(greatest(c.days, 1), 60), tok)
            returning id into fid;
    end if;
    insert into public.friend_challenge_members (challenge_id, user_id, name) values (fid, uid, nm)
        on conflict (challenge_id, user_id) do update set name = excluded.name;
    insert into public.friend_challenge_days (challenge_id, user_id, day)
        select fid, uid, d.day from public.new_me_challenge_days d
        where d.challenge_id = c.id and d.user_id = uid and d.state = 'done'
        on conflict do nothing;
    return tok;
end $$;
revoke all on function public.friend_challenge_create(uuid, text, text, text) from public, anon;
grant execute on function public.friend_challenge_create(uuid, text, text, text) to authenticated;

-- הצצה בקישור לפני ההצטרפות: שם האתגר, הימים, השם של מי שהזמין/ה וכמה כבר בפנים
create or replace function public.friend_challenge_peek(p_token text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
    uid uuid := (select auth.uid());
    f public.friend_challenges%rowtype;
begin
    if uid is null or p_token is null or p_token !~ '^[A-Za-z0-9_-]{20,64}$' then return null; end if;
    select * into f from public.friend_challenges where token = p_token;
    if not found then return null; end if;
    return jsonb_build_object(
        'id', f.id, 'title', f.title, 'icon', f.icon, 'key', f.challenge_key, 'start', f.start_date, 'days', f.days,
        'owner', (select m.name from public.friend_challenge_members m where m.challenge_id = f.id and m.user_id = f.owner_id),
        'members', (select count(*) from public.friend_challenge_members m where m.challenge_id = f.id),
        'joined', exists (select 1 from public.friend_challenge_members m where m.challenge_id = f.id and m.user_id = uid),
        'mine', f.owner_id = uid,
        'ended', current_date > f.start_date + (f.days - 1)
    );
end $$;
revoke all on function public.friend_challenge_peek(text) from public, anon;
grant execute on function public.friend_challenge_peek(text) to authenticated;

-- הצטרפות עם שם (עד 10 בכל אתגר)
create or replace function public.friend_challenge_join(p_token text, p_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
    uid uuid := (select auth.uid());
    f public.friend_challenges%rowtype;
    nm text := left(btrim(coalesce(p_name, '')), 30);
begin
    if uid is null then raise exception 'auth'; end if;
    if p_token is null or p_token !~ '^[A-Za-z0-9_-]{20,64}$' then raise exception 'token'; end if;
    if char_length(nm) < 1 then raise exception 'name'; end if;
    select * into f from public.friend_challenges where token = p_token;
    if not found then raise exception 'token'; end if;
    if exists (select 1 from public.friend_challenge_members m where m.challenge_id = f.id and m.user_id = uid) then
        update public.friend_challenge_members set name = nm where challenge_id = f.id and user_id = uid;
        return f.id;
    end if;
    if current_date > f.start_date + (f.days - 1) then raise exception 'ended'; end if;
    if (select count(*) from public.friend_challenge_members m where m.challenge_id = f.id) >= 10 then raise exception 'full'; end if;
    insert into public.friend_challenge_members (challenge_id, user_id, name) values (f.id, uid, nm);
    return f.id;
end $$;
revoke all on function public.friend_challenge_join(text, text) from public, anon;
grant execute on function public.friend_challenge_join(text, text) to authenticated;

-- ה-✓ של מי שיצר/ה: כל סימון 'done' באתגר של Nourish+ מגיע לאתגר המשותף, וביטול - יורד ממנו.
-- אף פעם לא מפיל את הסימון עצמו (כל תקלה כאן נבלעת)
create or replace function public.friend_challenge_mirror_day()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
    begin
        if tg_op in ('DELETE', 'UPDATE') then
            delete from public.friend_challenge_days d using public.friend_challenges f
                where f.challenge_id = old.challenge_id and d.challenge_id = f.id and d.user_id = old.user_id and d.day = old.day;
        end if;
        if tg_op in ('INSERT', 'UPDATE') and new.state = 'done' then
            insert into public.friend_challenge_days (challenge_id, user_id, day)
                select f.id, new.user_id, new.day from public.friend_challenges f
                join public.friend_challenge_members m on m.challenge_id = f.id and m.user_id = new.user_id
                where f.challenge_id = new.challenge_id
                on conflict do nothing;
        end if;
    exception when others then
        null;
    end;
    return null;
end $$;
revoke all on function public.friend_challenge_mirror_day() from public, anon, authenticated;
drop trigger if exists friend_challenge_mirror on public.new_me_challenge_days;
create trigger friend_challenge_mirror after insert or update or delete on public.new_me_challenge_days
    for each row execute function public.friend_challenge_mirror_day();
