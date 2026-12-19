-- NOT10 Nourish+ - a week challenge made from the person's own words (AI idea 22, 2026-12-20).
-- The AI suggests a name, a daily task, a short description, a few tips, an icon and a colour group; the person can fix
-- the name and the task, and only then chooses when it starts. The challenge itself is a normal row (kind 'week',
-- challenge_key 'ai_' + a random id) - this column keeps its own words, so it works on every device and can be started
-- again later. Additive only: a new nullable column with a size limit; RLS and grants of the table stay as they are.
alter table public.new_me_challenges add column if not exists custom jsonb;

alter table public.new_me_challenges drop constraint if exists new_me_challenges_custom_check;
alter table public.new_me_challenges add constraint new_me_challenges_custom_check
    check (custom is null or (jsonb_typeof(custom) = 'object' and octet_length(custom::text) <= 2500));
