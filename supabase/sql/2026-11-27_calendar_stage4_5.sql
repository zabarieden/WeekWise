-- 📅 Calendar stages 4 + 5 (her picks from the 45-item list, 2026-11-24; "תעשה את שלבים 4 + 5", 2026-11-27)
--   stage 4: holidays by country (30) - computed in the app (Israel) or via calendar-tools (Nager.Date), nothing stored;
--            birthdays (32) - the birthdays table below + yearly all-day events; weather by day (45) - the weather function.
--   stage 5: invites with RSVP (34), a calendar shared with family (35), ICS import/export (36 - in the app),
--            subscribing to an outside calendar (37), a feed for Apple / Outlook (38).
-- Every new public table: RLS + an explicit GRANT to authenticated (rule since 2026-10-30). New functions: search_path + revoke.

-- ---------- 32: birthdays ----------
create table if not exists public.birthdays (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    name text not null check (char_length(name) between 1 and 60),
    month smallint not null check (month between 1 and 12),
    day smallint not null check (day between 1 and 31),
    year smallint check (year is null or year between 1900 and 2100),
    group_id uuid,                       -- recurrence_group_id of its yearly calendar_events
    created_at timestamptz not null default now()
);
create index if not exists birthdays_user_idx on public.birthdays (user_id);
alter table public.birthdays enable row level security;
drop policy if exists birthdays_own on public.birthdays;
create policy birthdays_own on public.birthdays for all to authenticated
    using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.birthdays to authenticated;

-- ---------- 37: subscribed calendars + imported events ----------
alter table public.user_calendars
    add column if not exists source_url text check (source_url is null or char_length(source_url) <= 2000),
    add column if not exists last_synced_at timestamptz;
alter table public.calendar_events
    add column if not exists external_uid text check (external_uid is null or char_length(external_uid) <= 300);
create index if not exists calendar_events_calendar_idx on public.calendar_events (calendar_id) where calendar_id is not null;

-- ---------- 38: the private ICS feed (Apple Calendar / Outlook subscribe to it) ----------
create table if not exists public.calendar_feeds (
    user_id uuid primary key references auth.users(id) on delete cascade,
    token text not null unique check (token ~ '^[A-Za-z0-9_-]{24,64}$'),
    created_at timestamptz not null default now()
);
alter table public.calendar_feeds enable row level security;
drop policy if exists calendar_feeds_own on public.calendar_feeds;
create policy calendar_feeds_own on public.calendar_feeds for all to authenticated
    using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.calendar_feeds to authenticated;

-- ---------- 34: invite people to an event, see who is coming ----------
create table if not exists public.event_invites (
    id uuid primary key default gen_random_uuid(),
    event_id uuid not null unique references public.calendar_events(id) on delete cascade,
    owner_id uuid not null references auth.users(id) on delete cascade,
    token text not null unique check (token ~ '^[A-Za-z0-9_-]{24,64}$'),
    created_at timestamptz not null default now()
);
alter table public.event_invites enable row level security;
drop policy if exists event_invites_own on public.event_invites;
create policy event_invites_own on public.event_invites for all to authenticated
    using (owner_id = (select auth.uid()))
    with check (owner_id = (select auth.uid()) and event_id in (select id from public.calendar_events where user_id = (select auth.uid())));
grant select, insert, delete on public.event_invites to authenticated;

-- answers come only through the calendar-public function (service role); the owner reads and can delete them
create table if not exists public.event_rsvps (
    id uuid primary key default gen_random_uuid(),
    invite_id uuid not null references public.event_invites(id) on delete cascade,
    guest_key text not null check (guest_key ~ '^[A-Za-z0-9_-]{16,64}$'),
    name text not null check (char_length(name) between 1 and 60),
    status text not null check (status in ('yes', 'no', 'maybe')),
    note text check (note is null or char_length(note) <= 200),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (invite_id, guest_key)
);
alter table public.event_rsvps enable row level security;
drop policy if exists event_rsvps_owner_select on public.event_rsvps;
create policy event_rsvps_owner_select on public.event_rsvps for select to authenticated
    using (invite_id in (select id from public.event_invites where owner_id = (select auth.uid())));
drop policy if exists event_rsvps_owner_delete on public.event_rsvps;
create policy event_rsvps_owner_delete on public.event_rsvps for delete to authenticated
    using (invite_id in (select id from public.event_invites where owner_id = (select auth.uid())));
grant select, delete on public.event_rsvps to authenticated;

-- ---------- 35: a calendar shared with family ----------
create table if not exists public.calendar_members (
    calendar_id uuid not null references public.user_calendars(id) on delete cascade,
    user_id uuid not null references auth.users(id) on delete cascade,
    display_name text check (display_name is null or char_length(display_name) <= 60),
    created_at timestamptz not null default now(),
    primary key (calendar_id, user_id)
);
create index if not exists calendar_members_user_idx on public.calendar_members (user_id);
create table if not exists public.calendar_share_links (
    calendar_id uuid primary key references public.user_calendars(id) on delete cascade,
    owner_id uuid not null references auth.users(id) on delete cascade,
    token text not null unique check (token ~ '^[A-Za-z0-9_-]{24,64}$'),
    created_at timestamptz not null default now()
);

-- the calendars this user reaches through sharing: ones they joined + their own that have members
-- (security definer so the policies below never loop through each other's RLS)
create or replace function public.cal_shared_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
    select calendar_id from public.calendar_members where user_id = auth.uid()
    union
    select m.calendar_id from public.calendar_members m join public.user_calendars c on c.id = m.calendar_id where c.user_id = auth.uid()
$$;
revoke all on function public.cal_shared_ids() from public, anon;
grant execute on function public.cal_shared_ids() to authenticated;

alter table public.calendar_members enable row level security;
drop policy if exists calendar_members_select on public.calendar_members;
create policy calendar_members_select on public.calendar_members for select to authenticated
    using (calendar_id in (select public.cal_shared_ids()));
-- a member leaves, or the owner removes someone (joining is only through calendar-tools)
drop policy if exists calendar_members_delete on public.calendar_members;
create policy calendar_members_delete on public.calendar_members for delete to authenticated
    using (user_id = (select auth.uid()) or calendar_id in (select id from public.user_calendars where user_id = (select auth.uid())));
grant select, delete on public.calendar_members to authenticated;

alter table public.calendar_share_links enable row level security;
drop policy if exists calendar_share_links_own on public.calendar_share_links;
create policy calendar_share_links_own on public.calendar_share_links for all to authenticated
    using (owner_id = (select auth.uid()))
    with check (owner_id = (select auth.uid()) and calendar_id in (select id from public.user_calendars where user_id = (select auth.uid())));
grant select, insert, delete on public.calendar_share_links to authenticated;

-- members see the shared calendar itself (name, colour); only the owner changes or deletes it
drop policy if exists user_calendars_select_shared on public.user_calendars;
create policy user_calendars_select_shared on public.user_calendars for select to authenticated
    using (id in (select public.cal_shared_ids()));

-- everyone in a shared calendar sees, adds, edits and deletes its events (on top of "Users manage their own events")
drop policy if exists calendar_events_shared_select on public.calendar_events;
create policy calendar_events_shared_select on public.calendar_events for select to authenticated
    using (calendar_id in (select public.cal_shared_ids()));
drop policy if exists calendar_events_shared_update on public.calendar_events;
create policy calendar_events_shared_update on public.calendar_events for update to authenticated
    using (calendar_id in (select public.cal_shared_ids()))
    with check (calendar_id in (select public.cal_shared_ids()));
drop policy if exists calendar_events_shared_delete on public.calendar_events;
create policy calendar_events_shared_delete on public.calendar_events for delete to authenticated
    using (calendar_id in (select public.cal_shared_ids()));

-- an event can only be put in a calendar its author owns or is a member of (inserts go through the own-rows policy)
create or replace function public.calendar_events_check_calendar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if NEW.calendar_id is not null and (TG_OP = 'INSERT' or NEW.calendar_id is distinct from OLD.calendar_id) then
        if not exists (select 1 from public.user_calendars where id = NEW.calendar_id and user_id = NEW.user_id)
           and not exists (select 1 from public.calendar_members where calendar_id = NEW.calendar_id and user_id = NEW.user_id) then
            raise exception 'calendar not allowed' using errcode = '42501';
        end if;
    end if;
    return NEW;
end $$;
revoke all on function public.calendar_events_check_calendar() from public, anon, authenticated;
drop trigger if exists calendar_events_check_calendar_trg on public.calendar_events;
create trigger calendar_events_check_calendar_trg before insert or update on public.calendar_events
    for each row execute function public.calendar_events_check_calendar();
