-- 🤖 The big AI pack (her pick 49, 2026-12-12): +5,000 AI actions for $169.99, valid 24 months - unused actions expire.
-- Offered only to accounts that already bought a pack before and ran out again (the app shows it only then, and
-- create-checkout-session refuses it for anyone else). Granted by lemonsqueezy-webhook only, like the other packs.
-- Run with: supabase db query --linked -f supabase/sql/2026-12-12_ai_pack_5000.sql

alter table public.ai_credit_packs drop constraint if exists ai_credit_packs_kind_check;
alter table public.ai_credit_packs add constraint ai_credit_packs_kind_check
    check (kind in ('topup_100', 'topup_1000', 'topup_5000', 'nourish_onetime'));
