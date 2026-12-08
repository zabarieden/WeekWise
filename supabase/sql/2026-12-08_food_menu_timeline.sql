-- 🥗 The "Nutrition" day line in My Day + the fixed daily menu (her pick 2026-12-08, option 3: a timeline of the day).
-- A meal in the routine's food block now carries its own numbers, so a ✓ ("I ate it") logs the calories and protein of
-- that day, and one saved alternative per meal. "Instead…" swaps a meal for TODAY only - kept with the day's note row.
-- Run once (idempotent). RLS of both tables already limits every row to its owner; no new table, no new function.

-- 1) routine_items: the meal's numbers, its place in the day (the meal tracker's row), and one alternative
alter table public.routine_items add column if not exists kcal integer;
alter table public.routine_items add column if not exists protein numeric(6,1);
alter table public.routine_items add column if not exists meal_slot text;
alter table public.routine_items add column if not exists alt_title text;
alter table public.routine_items add column if not exists alt_kcal integer;
alter table public.routine_items add column if not exists alt_protein numeric(6,1);

alter table public.routine_items drop constraint if exists routine_items_kcal_range;
alter table public.routine_items add constraint routine_items_kcal_range check (
    (kcal is null or (kcal >= 0 and kcal <= 5000)) and (alt_kcal is null or (alt_kcal >= 0 and alt_kcal <= 5000))
    and (protein is null or (protein >= 0 and protein <= 500)) and (alt_protein is null or (alt_protein >= 0 and alt_protein <= 500)));
alter table public.routine_items drop constraint if exists routine_items_meal_text_len;
alter table public.routine_items add constraint routine_items_meal_text_len check (
    (meal_slot is null or char_length(meal_slot) between 1 and 40) and (alt_title is null or char_length(alt_title) between 1 and 200));

-- 2) routine_item_day_notes: "instead of this meal - only today" (the row now also stays when only a swap is set)
alter table public.routine_item_day_notes add column if not exists swap_title text;
alter table public.routine_item_day_notes add column if not exists swap_kcal integer;
alter table public.routine_item_day_notes add column if not exists swap_protein numeric(6,1);

alter table public.routine_item_day_notes drop constraint if exists routine_item_day_notes_swap_check;
alter table public.routine_item_day_notes add constraint routine_item_day_notes_swap_check check (
    (swap_title is null or char_length(swap_title) between 1 and 200)
    and (swap_kcal is null or (swap_kcal >= 0 and swap_kcal <= 5000))
    and (swap_protein is null or (swap_protein >= 0 and swap_protein <= 500)));
