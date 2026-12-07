-- 🧾 שדרוג החשבוניות – שלב 1 (אישרה: "כן, להתחיל", 2026-12-07)
-- 1. עמודות חדשות לכל מסמך: כיוון (התקבל/הוצא), סוג מסמך, שם ספק או לקוח, מספר מסמך, סכום לפני מע"מ, מע"מ,
--    מטבע, תיוג, הערות, סטטוס (פעיל/מבוטל), קובץ מצורף בתיקייה הפרטית, וגרסאות קודמות.
-- 2. הכותרת הישנה (title) כבר לא חובה – בטופס החדש יש שם ספק או לקוח.
-- 3. מסמך שהוצא לא נמחק, גם לא ישירות מול השרת. במקום מחיקה: סטטוס "מבוטל".
-- 4. כל שינוי במסמך שהוצא שומר את הגרסה הקודמת ב-history. האפליקציה לא יכולה לשכתב את ההיסטוריה.
-- 5. תיקייה פרטית לקבצים (receipt-files): כל אחד רק בתיקייה של עצמו, עד 10MB, תמונות ו-PDF.

-- 1 + 2 -----------------------------------------------------------------------
alter table public.receipts
    add column if not exists direction text not null default 'in',
    add column if not exists doc_type text,
    add column if not exists doc_type_other text,
    add column if not exists party_name text,
    add column if not exists doc_number text,
    add column if not exists amount_before_vat numeric(14,2),
    add column if not exists vat_amount numeric(14,2),
    add column if not exists currency text not null default 'ILS',
    add column if not exists tag text,
    add column if not exists note text,
    add column if not exists status text not null default 'active',
    add column if not exists canceled_at timestamptz,
    add column if not exists file_path text,
    add column if not exists file_name text,
    add column if not exists file_type text,
    add column if not exists updated_at timestamptz not null default now(),
    add column if not exists history jsonb not null default '[]'::jsonb;

alter table public.receipts alter column title drop not null;

alter table public.receipts drop constraint if exists receipts_direction_check;
alter table public.receipts add constraint receipts_direction_check check (direction in ('in', 'out'));
alter table public.receipts drop constraint if exists receipts_doc_type_check;
alter table public.receipts add constraint receipts_doc_type_check
    check (doc_type is null or doc_type in ('invoice', 'receipt', 'tax_invoice', 'tax_invoice_receipt', 'other'));
alter table public.receipts drop constraint if exists receipts_status_check;
alter table public.receipts add constraint receipts_status_check check (status in ('active', 'canceled'));
alter table public.receipts drop constraint if exists receipts_currency_check;
alter table public.receipts add constraint receipts_currency_check check (char_length(btrim(currency)) between 1 and 12);
alter table public.receipts drop constraint if exists receipts_text_len_check;
alter table public.receipts add constraint receipts_text_len_check check (
    coalesce(char_length(party_name), 0) <= 200
    and coalesce(char_length(doc_number), 0) <= 80
    and coalesce(char_length(doc_type_other), 0) <= 80
    and coalesce(char_length(tag), 0) <= 80
    and coalesce(char_length(note), 0) <= 2000
    and coalesce(char_length(file_name), 0) <= 255
);
alter table public.receipts drop constraint if exists receipts_file_path_check;
alter table public.receipts add constraint receipts_file_path_check
    check (file_path is null or split_part(file_path, '/', 1) = user_id::text);

-- 3 ---------------------------------------------------------------------------
-- במקום מדיניות אחת לכל הפעולות: קריאה, הוספה ועריכה של המסמכים שלי, ומחיקה רק של מסמך שהתקבל.
-- מחיקת חשבון רצה עם service role ולכן לא נחסמת.
drop policy if exists "Users manage their own receipts" on public.receipts;
drop policy if exists "Users read own receipts" on public.receipts;
drop policy if exists "Users add own receipts" on public.receipts;
drop policy if exists "Users update own receipts" on public.receipts;
drop policy if exists "Users delete own received receipts" on public.receipts;
create policy "Users read own receipts" on public.receipts for select to authenticated
    using ((select auth.uid()) = user_id);
create policy "Users add own receipts" on public.receipts for insert to authenticated
    with check ((select auth.uid()) = user_id);
create policy "Users update own receipts" on public.receipts for update to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);
create policy "Users delete own received receipts" on public.receipts for delete to authenticated
    using ((select auth.uid()) = user_id and direction = 'in');

-- 4 ---------------------------------------------------------------------------
create or replace function public.receipts_guard() returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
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
drop trigger if exists receipts_guard on public.receipts;
create trigger receipts_guard before insert or update on public.receipts
    for each row execute function public.receipts_guard();

-- 5 ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipt-files', 'receipt-files', false, 10485760,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif', 'application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "Users read own receipt files" on storage.objects;
drop policy if exists "Users upload own receipt files" on storage.objects;
drop policy if exists "Users update own receipt files" on storage.objects;
drop policy if exists "Users delete own receipt files" on storage.objects;
create policy "Users read own receipt files" on storage.objects for select to authenticated
    using (bucket_id = 'receipt-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users upload own receipt files" on storage.objects for insert to authenticated
    with check (bucket_id = 'receipt-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users update own receipt files" on storage.objects for update to authenticated
    using (bucket_id = 'receipt-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete own receipt files" on storage.objects for delete to authenticated
    using (bucket_id = 'receipt-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
