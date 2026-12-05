-- 🤖 5 free tries for EVERY AI feature (her rule 2026-12-05: "לכל דבר יהיה 5 ניסיונות ואז יצטרכו לקנות את הפרימיום").
-- Before: the assistant, My Routine AI, the workout plan AI and the change-plan AI shared ONE pool of 5
-- (schedule_ai_lifetime_used). Now each has its own counter; the assistant keeps schedule_ai_lifetime_used.
-- Money-from-text gets its own counter too (it was Premium-only).
alter table public.user_ai_usage
    add column if not exists routine_ai_lifetime_used integer not null default 0,
    add column if not exists workout_ai_lifetime_used integer not null default 0,
    add column if not exists change_ai_lifetime_used integer not null default 0,
    add column if not exists finance_ai_lifetime_used integer not null default 0;

-- The counters can only go up. Before, the "manage your own row" policy let any signed-in person rewrite (reset)
-- their own counters through the API. Now the app may only READ its row; the server functions write with the
-- service role, and the two counters the app counts itself go through bump_ai_usage (+1, never down).
drop policy if exists "Users manage their own usage row" on public.user_ai_usage;
drop policy if exists "Users read their own usage row" on public.user_ai_usage;
create policy "Users read their own usage row" on public.user_ai_usage
    for select to authenticated using (auth.uid() = user_id);
revoke insert, update, delete, truncate on public.user_ai_usage from anon, authenticated;
grant select on public.user_ai_usage to authenticated;

create or replace function public.bump_ai_usage(p_kind text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
    uid uuid := auth.uid();
    n integer;
begin
    if uid is null then
        raise exception 'not signed in';
    end if;
    if p_kind = 'recipe_parse' then
        insert into public.user_ai_usage as u (user_id, recipe_ai_parses_used) values (uid, 1)
        on conflict (user_id) do update set recipe_ai_parses_used = coalesce(u.recipe_ai_parses_used, 0) + 1
        returning u.recipe_ai_parses_used into n;
    elsif p_kind = 'finance' then
        insert into public.user_ai_usage as u (user_id, finance_ai_lifetime_used) values (uid, 1)
        on conflict (user_id) do update set finance_ai_lifetime_used = u.finance_ai_lifetime_used + 1
        returning u.finance_ai_lifetime_used into n;
    else
        raise exception 'unknown kind';
    end if;
    return n;
end;
$$;
revoke all on function public.bump_ai_usage(text) from public, anon;
grant execute on function public.bump_ai_usage(text) to authenticated;
