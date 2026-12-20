-- 2026-12-20 (her OK): every new room / place that opens in NOT10 Nourish+ brings 100 AI actions, valid 30 days,
-- once per room. The server checks that the room is really open (the same keys as in the app: 1 for 3 different days
-- with a meal check, + 1 for every finished challenge) - a call for a room that is still locked gives nothing.
alter table public.ai_credit_packs drop constraint if exists ai_credit_packs_kind_check;
alter table public.ai_credit_packs add constraint ai_credit_packs_kind_check
    check (kind = any (array['topup_100'::text, 'topup_1000'::text, 'topup_5000'::text, 'nourish_onetime'::text, 'promo_100'::text, 'gift_200'::text, 'room_100'::text]));

create or replace function public.claim_room_gift_ai(p_room text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
    v_user uuid := auth.uid();
    v_need integer;
    v_keys integer;
    v_order text;
    v_rows integer;
    v_exp timestamptz;
begin
    if v_user is null then
        return jsonb_build_object('error', 'auth');
    end if;
    -- the rooms and the key each one opens at (ROOM_UNLOCKS in secret-room.js)
    v_need := case p_room
        when 'door' then 1 when 'roof' then 2 when 'porch' then 3 when 'music' then 4
        when 'breath' then 5 when 'outside' then 6 when 'waterfall' then 7 else null end;
    if v_need is null then
        return jsonb_build_object('error', 'room');
    end if;
    if not exists (select 1 from public.user_premium where user_id = v_user and coalesce(new_me_purchased, false)) then
        return jsonb_build_object('error', 'no_nourish');
    end if;
    select (case when (select count(distinct checkin_date) from public.new_me_checkins where user_id = v_user) >= 3 then 1 else 0 end)
         + (select count(distinct challenge_key) from public.new_me_challenges where user_id = v_user and status = 'done')
      into v_keys;
    if v_keys < v_need then
        return jsonb_build_object('error', 'locked', 'keys', v_keys);
    end if;
    v_order := 'nmroom:' || p_room || ':' || v_user::text;
    v_exp := now() + interval '30 days';
    insert into public.ai_credit_packs (user_id, kind, credits, used, expires_at, order_id)
        values (v_user, 'room_100', 100, 0, v_exp, v_order)
    on conflict (order_id) do nothing;
    get diagnostics v_rows = row_count;
    if v_rows = 0 then
        select expires_at into v_exp from public.ai_credit_packs where order_id = v_order;
    end if;
    return jsonb_build_object('ok', true, 'credits', 100, 'already', v_rows = 0, 'expires_at', v_exp);
end;
$fn$;

revoke all on function public.claim_room_gift_ai(text) from public;
revoke all on function public.claim_room_gift_ai(text) from anon;
grant execute on function public.claim_room_gift_ai(text) to authenticated;
