-- 🎟️ Promo codes (2026-12-18, the owner's request: "a promo code for people I want to bring - 50% and 100%";
-- her picks: 100% = Premium + 100 free AI actions, 50% = Premium monthly and yearly, both for 3 months,
-- typed in an "I have a code" field inside the app. Approved by the owner on 2026-12-18 with that pick).
--  * promo_codes       - the codes. No client access at all (RLS on, no policy): only the server reads them.
--  * promo_redemptions - who used which code, and until when the gift Premium lasts. The user can read only their own rows.
--  * redeem_promo_free - the whole 100% gift in ONE transaction (locks the code row): Premium (tier 'promo')
--                        + a pack of AI actions that ends with the gift. Once per account (any free code). Only the
--                        redeem-promo edge function (service role) may run it.
--  * expire_promo_premium - every hour: a gift that ended turns Premium off (only when the account still has
--                        tier 'promo' - a real paid plan bought meanwhile is never touched).
--  The 50% code is a Lemon Squeezy discount: the server only checks the code and passes ls_discount_code to the
--  checkout (create-checkout-session). Lemon Squeezy applies it and limits it.

create table if not exists public.promo_codes (
    code text primary key check (code ~ '^[A-Z0-9]{4,24}$'),
    kind text not null check (kind in ('premium_free', 'premium_half')),
    months integer not null default 3 check (months between 1 and 12),
    ai_credits integer not null default 0 check (ai_credits between 0 and 1000),
    ls_discount_code text check (ls_discount_code is null or ls_discount_code ~ '^[A-Za-z0-9]{3,64}$'),
    max_uses integer check (max_uses is null or max_uses > 0),
    uses integer not null default 0 check (uses >= 0),
    active boolean not null default true,
    expires_at timestamptz,
    note text,
    created_at timestamptz not null default now(),
    check (kind <> 'premium_half' or ls_discount_code is not null)
);
alter table public.promo_codes enable row level security;
revoke all on public.promo_codes from public, anon, authenticated;
grant select, insert, update, delete on public.promo_codes to service_role;

create table if not exists public.promo_redemptions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    code text not null references public.promo_codes(code) on update cascade,
    kind text not null check (kind in ('premium_free', 'premium_half')),
    premium_until timestamptz,
    created_at timestamptz not null default now(),
    unique (user_id, code)
);
-- one free gift per account, whatever the code
create unique index if not exists promo_redemptions_one_free_idx on public.promo_redemptions (user_id) where kind = 'premium_free';
create index if not exists promo_redemptions_until_idx on public.promo_redemptions (premium_until) where kind = 'premium_free';
alter table public.promo_redemptions enable row level security;
drop policy if exists "Users read own promo redemptions" on public.promo_redemptions;
create policy "Users read own promo redemptions" on public.promo_redemptions for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.promo_redemptions from public, anon, authenticated;
grant select on public.promo_redemptions to authenticated;
grant select, insert, update, delete on public.promo_redemptions to service_role;

-- the gift's AI actions are a pack like the bought ones (they end with the gift)
alter table public.ai_credit_packs drop constraint if exists ai_credit_packs_kind_check;
alter table public.ai_credit_packs add constraint ai_credit_packs_kind_check
    check (kind = any (array['topup_100', 'topup_1000', 'topup_5000', 'nourish_onetime', 'promo_100']));

create or replace function public.redeem_promo_free(p_user uuid, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
    c public.promo_codes%rowtype;
    p record;
    v_until timestamptz;
begin
    select * into c from public.promo_codes where code = p_code for update;
    if not found or not c.active or (c.expires_at is not null and c.expires_at <= now()) then
        return jsonb_build_object('error', 'bad_code');
    end if;
    if c.kind <> 'premium_free' then
        return jsonb_build_object('error', 'bad_code');
    end if;
    if exists (select 1 from public.promo_redemptions where user_id = p_user and kind = 'premium_free') then
        return jsonb_build_object('error', 'already_used');
    end if;
    if c.max_uses is not null and c.uses >= c.max_uses then
        return jsonb_build_object('error', 'used_up');
    end if;
    select is_premium, tier into p from public.user_premium where user_id = p_user;
    if found and coalesce(p.is_premium, false) and coalesce(p.tier, '') <> 'promo' then
        return jsonb_build_object('error', 'already_premium');
    end if;

    v_until := now() + make_interval(months => c.months);
    insert into public.promo_redemptions (user_id, code, kind, premium_until) values (p_user, c.code, 'premium_free', v_until);
    update public.promo_codes set uses = uses + 1 where code = c.code;
    insert into public.user_premium (user_id, is_premium, tier, subscription_status, current_period_end, upgraded_at)
        values (p_user, true, 'promo', 'promo', v_until, now())
    on conflict (user_id) do update
        set is_premium = true, tier = 'promo', subscription_status = 'promo', current_period_end = v_until,
            upgraded_at = coalesce(public.user_premium.upgraded_at, now());
    if c.ai_credits > 0 then
        insert into public.ai_credit_packs (user_id, kind, credits, used, expires_at, order_id)
            values (p_user, 'promo_100', c.ai_credits, 0, v_until, 'promo:' || c.code || ':' || p_user::text);
    end if;
    return jsonb_build_object('ok', true, 'until', v_until, 'ai', c.ai_credits, 'months', c.months);
end;
$$;
revoke all on function public.redeem_promo_free(uuid, text) from public, anon, authenticated;
grant execute on function public.redeem_promo_free(uuid, text) to service_role;

create or replace function public.expire_promo_premium()
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
    update public.user_premium up
       set is_premium = false, tier = null, subscription_status = 'promo_ended'
     where up.tier = 'promo' and up.is_premium
       and not exists (select 1 from public.promo_redemptions r
                        where r.user_id = up.user_id and r.kind = 'premium_free' and r.premium_until > now());
end;
$$;
revoke all on function public.expire_promo_premium() from public, anon, authenticated;

select cron.unschedule('expire-promo-premium-hourly') where exists (select 1 from cron.job where jobname = 'expire-promo-premium-hourly');
select cron.schedule('expire-promo-premium-hourly', '23 * * * *', $$select public.expire_promo_premium()$$);

-- the first codes (the owner can add more - see the steps she got on 2026-12-18)
insert into public.promo_codes (code, kind, months, ai_credits, max_uses, note)
    values ('NOT10GIFT', 'premium_free', 3, 100, 100, '100%: Premium 3 months + 100 AI actions')
    on conflict (code) do nothing;
insert into public.promo_codes (code, kind, months, ai_credits, ls_discount_code, max_uses, note)
    values ('NOT10HALF', 'premium_half', 3, 0, 'NOT10HALF', null, '50% on Premium for 3 months (Lemon Squeezy discount with the same code)')
    on conflict (code) do nothing;
