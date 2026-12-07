-- 🧾 "מילוי אוטומטי מהמסמך" (הפונקציה scan-receipt): מונה 5 הניסיונות בחינם לכל החיים, כמו בשאר תכונות ה-AI.
-- משתמשים רק קוראים את השורה שלהם ב-user_ai_usage (אין להם הרשאת עדכון), כך שרק הפונקציה בשרת מעדכנת את המונה.
-- Premium / Nourish+ משתמשים במכסה החודשית המשותפת של סריקת תמונות (premium_image_scans_month_*), שכבר קיימת.
alter table public.user_ai_usage add column if not exists receipt_ai_lifetime_used integer not null default 0;
