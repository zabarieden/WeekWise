-- 🌙 ערב לכל יום ביעד (בקשה מפורשת 2026-12-01: "לאכול לאט ובהתבוננות ובמקום נעים... לשים ליד כל יום הערב: איך היה -
-- ✓ / היה בסדר / הערה ושיפור, מה יכול לעזור, ושם אפשר לכתוב"). שורה אחת לכל יעד ויום ב-vision_goal_notes:
-- kind = 'day', note_date = היום, mood = good / ok / hard, worked = איך היה (הערה), next_step = מה יכול לעזור
alter table public.vision_goal_notes add column if not exists note_date date;
alter table public.vision_goal_notes add column if not exists mood text;

alter table public.vision_goal_notes drop constraint if exists vision_goal_notes_kind_check;
alter table public.vision_goal_notes add constraint vision_goal_notes_kind_check
    check (kind = any (array['review'::text, 'station'::text, 'day'::text]));

alter table public.vision_goal_notes drop constraint if exists vision_goal_notes_mood_check;
alter table public.vision_goal_notes add constraint vision_goal_notes_mood_check
    check (mood is null or mood = any (array['good'::text, 'ok'::text, 'hard'::text]));

-- יום אחד = שורה אחת לכל יעד
create unique index if not exists vision_goal_notes_day_uniq on public.vision_goal_notes (goal_id, note_date) where kind = 'day';
