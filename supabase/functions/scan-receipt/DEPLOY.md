# Deploying "Fill in from the document" (scan-receipt)

Reads an invoice or receipt the user already attached (a photo or a PDF in the private `receipt-files` bucket) and
returns a draft for the form. It runs only when the user taps the button. Unclear values come back empty and the app
marks them for checking. Nothing is saved here.

## 1. Database change

`supabase/sql/2026-12-07_receipt_ai_counter.sql`. It adds `user_ai_usage.receipt_ai_lifetime_used`: 5 free tries for
life, the same as the other AI features. Premium and Nourish+ share the existing monthly image-scan pool
(`premium_image_scans_month_*`, 50 a month).

## 2. Deploy the function

```bash
supabase functions deploy scan-receipt
```

## 3. Secrets

Nothing new: it uses the same `ANTHROPIC_API_KEY` as the other AI functions (and `ANTHROPIC_MODEL` if it is set).

## 4. Turn it on in the app

In `receipts.js`, set `RCP_AI_LIVE = true`. In `app.js`, add `'receipts_ai'` to the finance group of `HELP_FAQ_GROUPS`.

## Limits and safety

- It only reads files from the caller's own folder (`<user id>/...`).
- Photos up to 5 MB (the app shrinks big photos before upload). PDFs up to 10 MB and about 10 pages.
- A try is counted only when the document was actually read.
- The answer is checked again on the server. A date that isn't a real day, a total that isn't a plain number or a
  currency that isn't a 3-letter code comes back empty and marked for checking.
- `delete-account` also empties `receipt-files` when an account is deleted.
