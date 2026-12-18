-- 2026-12-18 (pick 8): the gift at the end of NOT10 Nourish+ - 200 free AI actions, once, after all 22 challenges;
-- and the dreams journal ("did all the dreams come true? and if not - what is the next dream?")
alter table public.ai_credit_packs drop constraint if exists ai_credit_packs_kind_check;
alter table public.ai_credit_packs add constraint ai_credit_packs_kind_check
    check (kind = any (array['topup_100'::text, 'topup_1000'::text, 'topup_5000'::text, 'nourish_onetime'::text, 'promo_100'::text, 'gift_200'::text]));

alter table public.new_me_profile add column if not exists dreams_done text;
alter table public.new_me_profile add column if not exists dreams_next text;
alter table public.new_me_profile add column if not exists dreams_at timestamptz;
alter table public.new_me_profile drop constraint if exists new_me_profile_dreams_len;
alter table public.new_me_profile add constraint new_me_profile_dreams_len
    check ((dreams_done is null or char_length(dreams_done) <= 4000) and (dreams_next is null or char_length(dreams_next) <= 4000));

create or replace function public.claim_nourish_gift_ai()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
    v_user uuid := auth.uid();
    v_done integer;
    v_order text;
    v_rows integer;
begin
    if v_user is null then
        return jsonb_build_object('error', 'auth');
    end if;
    if not exists (select 1 from public.user_premium where user_id = v_user and coalesce(new_me_purchased, false)) then
        return jsonb_build_object('error', 'no_nourish');
    end if;
    -- the 22 challenges (12 big + 10 mini); the weekly growth challenges (kind 'week') don't count
    select count(distinct challenge_key) into v_done
      from public.new_me_challenges
     where user_id = v_user and status = 'done' and kind in ('big', 'mini');
    if v_done < 22 then
        return jsonb_build_object('error', 'not_done', 'done', v_done);
    end if;
    v_order := 'nmgift:' || v_user::text;
    insert into public.ai_credit_packs (user_id, kind, credits, used, expires_at, order_id)
        values (v_user, 'gift_200', 200, 0, null, v_order)
    on conflict (order_id) do nothing;
    get diagnostics v_rows = row_count;
    return jsonb_build_object('ok', true, 'credits', 200, 'already', v_rows = 0);
end;
$fn$;

revoke all on function public.claim_nourish_gift_ai() from public;
revoke all on function public.claim_nourish_gift_ai() from anon;
grant execute on function public.claim_nourish_gift_ai() to authenticated;
