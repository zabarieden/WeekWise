-- 📷 "לצלם או לסרוק דף אימון" ב"אימון עם תרגילים" (הפונקציה scan-workout-photo): מונה 5 הניסיונות בחינם לכל החיים,
-- משלו - כמו בשאר תכונות ה-AI ("לכל דבר יהיה 5 ניסיונות"). משתמשים רק קוראים את השורה שלהם ב-user_ai_usage (אין להם
-- הרשאת עדכון), כך שרק הפונקציה בשרת מעדכנת את המונה. Premium / Nourish+ - פעולה אחת מהמכסה החודשית המשותפת.
alter table public.user_ai_usage add column if not exists workout_scan_lifetime_used integer not null default 0;
