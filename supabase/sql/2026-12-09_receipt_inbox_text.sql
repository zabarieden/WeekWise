-- ✉️ מייל שהגיע בלי קובץ (אושר 2026-12-08: "כן, לבנות עכשיו"): הטקסט שלו נשמר בשורה של "הגיעו במייל", כדי שאפשר
-- יהיה לקרוא אותו באפליקציה, ו"מילוי אוטומטי מהמסמך" יוכל לקרוא אותו בלחיצה. במייל עם קובץ הטקסט לא נשמר.
-- נמחק יחד עם השורה ("הוספה" ו"שמירה", או ✕). עד 20,000 תווים.
-- Run with: ./supabase.exe db query --linked -f supabase/sql/2026-12-09_receipt_inbox_text.sql
alter table public.receipt_inbox add column if not exists body_text text;
alter table public.receipt_inbox drop constraint if exists receipt_inbox_body_len;
alter table public.receipt_inbox add constraint receipt_inbox_body_len check (body_text is null or char_length(body_text) <= 20000);
