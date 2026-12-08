-- ✉️ חשבוניות מהמייל (אושר בתוכנית 2026-12-08): לכל משתמש כתובת אישית <token>@inbox.not10.ai (12 תווים אקראיים).
-- מייל שמגיע אליה עובר דרך Resend לפונקציה inbound-email, שמכניסה את הקבצים המצורפים (צילום או PDF) לתיקייה הפרטית
-- receipt-files (שטוח: <user>/mail-..., כי delete-account מוחק את <user>/ בלי תת-תיקיות) ושורה ל-receipt_inbox.
-- שום דבר לא נכנס לחשבוניות בלי "הוספה" ו"שמירה" של המשתמש. גוף המייל לא נשמר.
-- קוד האישור של Gmail (כשמגדירים העברה אוטומטית) נשמר רק כדי להציג אותו באפליקציה.

-- הכתובת של כל משתמש: נוצרת רק בשרת (inbound_address), המשתמש רק קורא אותה
create table if not exists public.inbound_addresses (
    user_id uuid primary key references auth.users(id) on delete cascade,
    token text not null unique check (token ~ '^[a-z2-9]{12}$'),
    gmail_code text check (gmail_code is null or gmail_code ~ '^[0-9]{4,12}$'),
    gmail_code_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
alter table public.inbound_addresses enable row level security;
drop policy if exists "Users read own inbound address" on public.inbound_addresses;
create policy "Users read own inbound address" on public.inbound_addresses for select to authenticated
    using (user_id = (select auth.uid()));
revoke all on public.inbound_addresses from public, anon, authenticated;
grant select on public.inbound_addresses to authenticated;
grant select, insert, update, delete on public.inbound_addresses to service_role;

-- הכתובת הקיימת, או חדשה (p_reset = "כתובת חדשה": הקודמת מפסיקה לקבל מיד, והקוד של Gmail מתאפס)
create or replace function public.inbound_address(p_reset boolean default false)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
    uid uuid := auth.uid();
    tok text;
    abc constant text := 'abcdefghjkmnpqrstuvwxyz23456789';
    b bytea;
    tries int := 0;
begin
    if uid is null then
        raise exception 'not signed in' using errcode = '42501';
    end if;
    if not coalesce(p_reset, false) then
        select a.token into tok from public.inbound_addresses a where a.user_id = uid;
        if tok is not null then
            return tok;
        end if;
    end if;
    loop
        tries := tries + 1;
        b := extensions.gen_random_bytes(12);
        tok := '';
        for i in 0..11 loop
            tok := tok || substr(abc, 1 + (get_byte(b, i) % length(abc)), 1);
        end loop;
        begin
            insert into public.inbound_addresses (user_id, token) values (uid, tok)
            on conflict (user_id) do update
                set token = excluded.token, gmail_code = null, gmail_code_at = null, updated_at = now();
            return tok;
        exception when unique_violation then
            -- אותו token אצל משתמש אחר (כמעט בלתי אפשרי) - מגרילים שוב
            if tries >= 5 then
                raise;
            end if;
        end;
    end loop;
end;
$$;
revoke all on function public.inbound_address(boolean) from public, anon;
grant execute on function public.inbound_address(boolean) to authenticated;

-- מה שהגיע במייל ומחכה ל"הוספה" (או ל-✕). רק הפונקציה בשרת מוסיפה שורות; המשתמש קורא ומוחק את שלו
create table if not exists public.receipt_inbox (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    email_id text not null,
    attachment_id text not null default '',
    file_path text,
    file_name text,
    file_type text,
    file_size integer,
    from_addr text,
    subject text,
    received_at timestamptz not null default now(),
    created_at timestamptz not null default now(),
    constraint receipt_inbox_once unique (user_id, email_id, attachment_id),
    constraint receipt_inbox_own_file check (file_path is null or file_path like (user_id::text || '/mail-%'))
);
create index if not exists receipt_inbox_user_received_idx on public.receipt_inbox (user_id, received_at desc);
alter table public.receipt_inbox enable row level security;
drop policy if exists "Users read own receipt inbox" on public.receipt_inbox;
drop policy if exists "Users delete own receipt inbox" on public.receipt_inbox;
create policy "Users read own receipt inbox" on public.receipt_inbox for select to authenticated
    using (user_id = (select auth.uid()));
create policy "Users delete own receipt inbox" on public.receipt_inbox for delete to authenticated
    using (user_id = (select auth.uid()));
revoke all on public.receipt_inbox from public, anon, authenticated;
grant select, delete on public.receipt_inbox to authenticated;
grant select, insert, update, delete on public.receipt_inbox to service_role;
