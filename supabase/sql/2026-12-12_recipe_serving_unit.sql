-- 🧮 Recipes: what one of the "servings" is (2026-12-12, her ask: "כמה יחידות... לפי יחידה וחלבון ליחידה").
-- NULL = servings (the default), 'pieces', 'slices', or the user's own word from "✏️ Other" (e.g. "bourekas").
-- protein_grams (total protein of the whole recipe) already exists. Same table grants + RLS as the other columns.
alter table public.recipes add column if not exists serving_unit text;
alter table public.recipes drop constraint if exists recipes_serving_unit_len;
alter table public.recipes add constraint recipes_serving_unit_len check (serving_unit is null or char_length(serving_unit) between 1 and 30);
