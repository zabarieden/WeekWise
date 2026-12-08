-- 🤖 One monthly AI allowance (her decision 2026-12-08, built the same day).
--
-- Premium (and NOT10 Nourish+ monthly): 100 AI actions a month for ALL the AI tools together. They renew on the 1st of
-- every month (UTC) and do not carry over. They replace the separate monthly pools (schedule 60, images 50, food text 180,
-- table 40, smart split 30).
-- Food and drink logged BY TEXT has its own monthly pool (300 Premium, 600 NOT10 Nourish+; a cheaper model passed the
-- quality test on 2026-12-08). When it runs out, food logging continues from the regular AI actions.
-- Bought actions (ai_credit_packs): +100 ($4.99, valid 12 months), +1,000 ($39.99, valid 24 months), and the 2,000 actions of
-- NOT10 Nourish+ one-time payment (never expire). They are used only after the monthly actions run out, the pack that
-- expires first goes first. Granted by lemonsqueezy-webhook only.
-- Free accounts keep their 5 free tries per feature (the *_lifetime_used counters); bought actions also work for them.
--
-- Only the server functions (service role) change any of this. The app may READ its own usage row and its own packs.
-- Run with: supabase db query --linked -f supabase/sql/2026-12-08_ai_allowance.sql

alter table public.user_ai_usage
    add column if not exists ai_month_key text,
    add column if not exists ai_month_used integer not null default 0,
    add column if not exists food_month_key text,
    add column if not exists food_month_used integer not null default 0;

create table if not exists public.ai_credit_packs (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users (id) on delete cascade,
    kind text not null check (kind in ('topup_100', 'topup_1000', 'nourish_onetime')),
    credits integer not null check (credits > 0),
    used integer not null default 0 check (used >= 0),
    expires_at timestamptz,                  -- null = never expires
    order_id text unique,                    -- the Lemon Squeezy order (one pack per order)
    refunded boolean not null default false, -- a refunded order's actions can no longer be used
    created_at timestamptz not null default now(),
    constraint ai_credit_packs_used_le_credits check (used <= credits)
);
create index if not exists idx_ai_credit_packs_user on public.ai_credit_packs (user_id);

alter table public.ai_credit_packs enable row level security;
revoke all on table public.ai_credit_packs from public, anon, authenticated;
grant select on table public.ai_credit_packs to authenticated;
grant all on table public.ai_credit_packs to service_role;
drop policy if exists "Users read their own AI packs" on public.ai_credit_packs;
create policy "Users read their own AI packs" on public.ai_credit_packs
    for select to authenticated using (auth.uid() = user_id);

-- What is left right now (reads only). p_ai_limit = the plan's monthly actions (0 = none), p_food_limit = the food pool
-- for this call (0 when the call is not food logging).
create or replace function public.ai_allowance_status(p_user uuid, p_month_key text, p_ai_limit integer, p_food_limit integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
    u public.user_ai_usage%rowtype;
    month_used integer := 0;
    food_used integer := 0;
    packs integer := 0;
begin
    select * into u from public.user_ai_usage where user_id = p_user;
    if found then
        if u.ai_month_key = p_month_key then month_used := coalesce(u.ai_month_used, 0); end if;
        if u.food_month_key = p_month_key then food_used := coalesce(u.food_month_used, 0); end if;
    end if;
    select coalesce(sum(credits - used), 0) into packs
      from public.ai_credit_packs
     where user_id = p_user and not refunded and used < credits and (expires_at is null or expires_at > now());
    return jsonb_build_object(
        'month_used', month_used,
        'food_used', food_used,
        'packs_left', packs,
        'left', greatest(coalesce(p_food_limit, 0) - food_used, 0) + greatest(coalesce(p_ai_limit, 0) - month_used, 0) + packs
    );
end;
$$;

-- Spend ONE action, after the AI answered: the food pool first (food logging only), then the monthly actions, then the
-- bought pack that expires first. A per-user advisory lock makes two calls at the same moment count correctly.
create or replace function public.ai_allowance_spend(p_user uuid, p_month_key text, p_ai_limit integer, p_food_limit integer)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
    u public.user_ai_usage%rowtype;
    pack uuid;
begin
    perform pg_advisory_xact_lock(hashtext('ai_allowance:' || p_user::text));
    insert into public.user_ai_usage (user_id) values (p_user) on conflict (user_id) do nothing;
    select * into u from public.user_ai_usage where user_id = p_user for update;

    if coalesce(p_food_limit, 0) > 0 then
        if u.food_month_key is distinct from p_month_key then
            update public.user_ai_usage set food_month_key = p_month_key, food_month_used = 1 where user_id = p_user;
            return jsonb_build_object('ok', true, 'source', 'food');
        elsif coalesce(u.food_month_used, 0) < p_food_limit then
            update public.user_ai_usage set food_month_used = coalesce(food_month_used, 0) + 1 where user_id = p_user;
            return jsonb_build_object('ok', true, 'source', 'food');
        end if;
    end if;

    if coalesce(p_ai_limit, 0) > 0 then
        if u.ai_month_key is distinct from p_month_key then
            update public.user_ai_usage set ai_month_key = p_month_key, ai_month_used = 1 where user_id = p_user;
            return jsonb_build_object('ok', true, 'source', 'month');
        elsif coalesce(u.ai_month_used, 0) < p_ai_limit then
            update public.user_ai_usage set ai_month_used = coalesce(ai_month_used, 0) + 1 where user_id = p_user;
            return jsonb_build_object('ok', true, 'source', 'month');
        end if;
    end if;

    select id into pack
      from public.ai_credit_packs
     where user_id = p_user and not refunded and used < credits and (expires_at is null or expires_at > now())
     order by expires_at asc nulls last, created_at asc
     limit 1
     for update;
    if pack is not null then
        update public.ai_credit_packs set used = used + 1 where id = pack;
        return jsonb_build_object('ok', true, 'source', 'pack');
    end if;

    return jsonb_build_object('ok', false);
end;
$$;

revoke all on function public.ai_allowance_status(uuid, text, integer, integer) from public, anon, authenticated;
revoke all on function public.ai_allowance_spend(uuid, text, integer, integer) from public, anon, authenticated;
grant execute on function public.ai_allowance_status(uuid, text, integer, integer) to service_role;
grant execute on function public.ai_allowance_spend(uuid, text, integer, integer) to service_role;
