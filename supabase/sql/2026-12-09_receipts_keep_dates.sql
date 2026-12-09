-- 🏠 "הוצאות לבית" (בחירתה 2026-12-08): "אחריות עד" ו"אפשר להחזיר עד", עם תזכורת שבוע לפני (send-due-reminders).
-- warranty_reminded / return_reminded = התאריך שעליו כבר נשלחה תזכורת, כך שתאריך שהשתנה מקבל תזכורת משלו. רק השרת כותב אותם.
-- Run with: ./supabase.exe db query --linked -f supabase/sql/2026-12-09_receipts_keep_dates.sql
alter table public.receipts add column if not exists warranty_until date;
alter table public.receipts add column if not exists return_until date;
alter table public.receipts add column if not exists warranty_reminded date;
alter table public.receipts add column if not exists return_reminded date;
-- the reminder function looks only at a user's documents that have one of the dates
create index if not exists receipts_keep_dates_idx on public.receipts (user_id)
    where warranty_until is not null or return_until is not null;

-- the guard: when only the reminder marks change (the server, right after a reminder), it isn't an edit -
-- updated_at and the history stay as they were. Everything else is exactly as before
create or replace function public.receipts_guard() returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
    if tg_op = 'UPDATE'
        and (to_jsonb(new) - 'warranty_reminded' - 'return_reminded') = (to_jsonb(old) - 'warranty_reminded' - 'return_reminded') then
        return new;
    end if;
    new.updated_at := now();
    if tg_op = 'INSERT' then
        new.history := '[]'::jsonb;
        new.canceled_at := case when new.status = 'canceled' then now() else null end;
        return new;
    end if;

    if new.status = 'canceled' and old.status is distinct from 'canceled' then
        new.canceled_at := now();
    elsif new.status = 'active' then
        new.canceled_at := null;
    else
        new.canceled_at := old.canceled_at;
    end if;

    if old.direction = 'out' and (
        new.direction is distinct from old.direction
        or new.doc_type is distinct from old.doc_type
        or new.doc_type_other is distinct from old.doc_type_other
        or new.party_name is distinct from old.party_name
        or new.doc_number is distinct from old.doc_number
        or new.receipt_date is distinct from old.receipt_date
        or new.amount is distinct from old.amount
        or new.amount_before_vat is distinct from old.amount_before_vat
        or new.vat_amount is distinct from old.vat_amount
        or new.currency is distinct from old.currency
        or new.category is distinct from old.category
        or new.tag is distinct from old.tag
        or new.note is distinct from old.note
        or new.title is distinct from old.title
        or new.status is distinct from old.status
        or new.file_path is distinct from old.file_path
    ) then
        new.history := coalesce(old.history, '[]'::jsonb) || jsonb_build_array(
            (to_jsonb(old) - 'history' - 'user_id' - 'username' - 'id' - 'created_at')
            || jsonb_build_object('saved_at', now())
        );
    else
        new.history := coalesce(old.history, '[]'::jsonb);
    end if;
    return new;
end;
$$;
revoke all on function public.receipts_guard() from public, anon, authenticated;
