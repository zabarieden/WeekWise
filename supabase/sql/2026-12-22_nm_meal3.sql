-- Nourish+: optional third main meal ("3 meals + 2 snacks").
-- meal3 exists only when the user picks that day shape (flag 'three' in hidden_slots).
-- Its dish choice is stored like the other slots; null = the app picks a dinner by itself.

alter table public.new_me_profile
  add column if not exists choice_meal3 text,
  add column if not exists choice2_meal3 text;

alter table public.new_me_checkins drop constraint if exists new_me_checkins_slot_check;
alter table public.new_me_checkins add constraint new_me_checkins_slot_check
  check (slot = any (array['meal1','snack1','meal2','snack2','meal3']));

alter table public.new_me_days drop constraint if exists new_me_days_free_slot_check;
alter table public.new_me_days add constraint new_me_days_free_slot_check
  check (free_slot = any (array['meal1','snack1','meal2','snack2','meal3']));

alter table public.new_me_reminders drop constraint if exists new_me_reminders_slot_check;
alter table public.new_me_reminders add constraint new_me_reminders_slot_check
  check (slot = any (array['meal1','snack1','meal2','snack2','meal3','late']));

-- five meal reminders + the evening one = positions 1..6
alter table public.new_me_reminders drop constraint if exists new_me_reminders_position_check;
alter table public.new_me_reminders add constraint new_me_reminders_position_check
  check ("position" >= 1 and "position" <= 6);
