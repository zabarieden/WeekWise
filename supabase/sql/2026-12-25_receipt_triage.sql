-- 🗂️ מיון מהיר של חשבוניות מהמייל (אישרה 2026-12-25): סטטוס, הצעת AI, כפילויות, זיכוי / מעורב, ומה כבר יוצא.
-- receipt_inbox: כל פריט נשאר בטבלה גם אחרי אישור או דילוג - כך מייל שכבר נבדק לא חוזר (המפתח receipt_inbox_once).
--   status: pending_review (ממתין) / approved (אושר → receipt_id) / ignored (דולג, אפשר להחזיר)
--   suggested_scope + confidence + reason: ההצעה (עסק / בית / מעורב), class_source: מי קבע (AI / שינוי ידני / כלל קבוע לספק)
--   doc_kind: חשבונית / קבלה / זיכוי / החזר / אישור הזמנה / אחר; ai: מה שה-AI קרא (סכום, תאריך...); file_hash: SHA-256 של הקובץ
-- receipts: is_mixed (עסק שחלקו בית), is_credit (זיכוי / החזר - לא נספר כהוצאה רגילה), class_source, edited (נערך ידנית
--   לפני האישור), exported_at (כבר יוצא לרואה החשבון)

alter table public.receipt_inbox
    add column if not exists status text not null default 'pending_review',
    add column if not exists suggested_scope text,
    add column if not exists confidence text,
    add column if not exists reason text,
    add column if not exists class_source text,
    add column if not exists doc_kind text,
    add column if not exists ai jsonb,
    add column if not exists read_at timestamptz,
    add column if not exists file_hash text,
    add column if not exists dup_of text,
    add column if not exists receipt_id uuid,
    add column if not exists edited boolean not null default false,
    add column if not exists reviewed_at timestamptz;

alter table public.receipt_inbox
    add constraint receipt_inbox_status_chk check (status in ('pending_review', 'approved', 'ignored')),
    add constraint receipt_inbox_scope_chk check (suggested_scope is null or suggested_scope in ('business', 'home', 'mixed')),
    add constraint receipt_inbox_conf_chk check (confidence is null or confidence in ('high', 'medium', 'low')),
    add constraint receipt_inbox_src_chk check (class_source is null or class_source in ('ai_suggested', 'user_override', 'vendor_rule')),
    add constraint receipt_inbox_kind_chk check (doc_kind is null or doc_kind in ('invoice', 'receipt', 'credit_note', 'refund', 'order_confirmation', 'other')),
    add constraint receipt_inbox_triage_len check (coalesce(char_length(reason), 0) <= 300 and coalesce(char_length(file_hash), 0) <= 64
        and coalesce(char_length(dup_of), 0) <= 80 and (ai is null or pg_column_size(ai) <= 8000));

create index if not exists receipt_inbox_user_status on public.receipt_inbox (user_id, status, received_at desc);

grant select (status, suggested_scope, confidence, reason, class_source, doc_kind, ai, read_at, file_hash, dup_of, receipt_id, edited, reviewed_at)
    on public.receipt_inbox to authenticated;
grant update (status, suggested_scope, confidence, reason, class_source, doc_kind, ai, read_at, dup_of, receipt_id, edited, reviewed_at)
    on public.receipt_inbox to authenticated;
grant insert (file_hash) on public.receipt_inbox to authenticated;

create policy "Users update own receipt inbox" on public.receipt_inbox for update to authenticated
    using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.receipts
    add column if not exists is_mixed boolean not null default false,
    add column if not exists is_credit boolean not null default false,
    add column if not exists class_source text,
    add column if not exists edited boolean not null default false,
    add column if not exists exported_at timestamptz;

alter table public.receipts
    add constraint receipts_class_source_chk check (class_source is null or class_source in ('ai_suggested', 'user_override', 'vendor_rule'));

grant select (is_mixed, is_credit, class_source, edited, exported_at), insert (is_mixed, is_credit, class_source, edited, exported_at),
    update (is_mixed, is_credit, class_source, edited, exported_at) on public.receipts to authenticated;
