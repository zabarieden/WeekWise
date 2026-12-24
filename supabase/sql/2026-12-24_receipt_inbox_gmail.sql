-- 📥 2026-12-24 - "חיבור ל-Gmail" (gmail-import.js). אושר 12-24 ("כן, לאשר").
-- הדפדפן של המשתמש עצמו מכניס לטיוטות של "חשבוניות מהמייל" את הקבצים שמצא ב-Gmail שלו, ורק אותם:
--   - רק שורה של המשתמש עצמו, עם מזהה של Gmail (gmail:<hex>) וחלק של המייל (מספרים ונקודות)
--   - הקובץ רק בתיקייה הפרטית שלו (<uid>/mail-g...), ורק PDF / JPEG / PNG / WEBP עד 10MB
--   - אורכים מוגבלים לשם הקובץ, לנושא ולשולח; body_text (גוף המייל) לא ניתן לכתיבה בכלל
-- שורות של מיילים שהועברו לכתובת האישית ממשיכות להיכנס רק מהשרת (receipt-inbox).
-- אותו מייל + אותו חלק לא נכנס פעמיים: receipt_inbox_once.

drop policy if exists "Users add own gmail inbox" on public.receipt_inbox;

create policy "Users add own gmail inbox" on public.receipt_inbox
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and email_id ~ '^gmail:[0-9a-f]{6,32}$'
    and attachment_id ~ '^[0-9.]{1,40}$'
    and file_path is not null
    and file_path like ((select auth.uid())::text || '/mail-g%')
    and file_type in ('application/pdf', 'image/jpeg', 'image/png', 'image/webp')
    and length(coalesce(file_name, '')) <= 200
    and length(coalesce(subject, '')) <= 300
    and length(coalesce(from_addr, '')) <= 200
    and (file_size is null or file_size between 0 and 10485760)
  );

grant insert (user_id, email_id, attachment_id, file_path, file_name, file_type, file_size, from_addr, subject, received_at)
  on public.receipt_inbox to authenticated;
