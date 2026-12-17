-- 📷 "מתמונות" בהוצאות הקבועות (הפונקציה scan-recurring-photo): קריאת הוראות קבע ותשלומים מ-1 עד 10 תמונות.
-- שני ניסיונות בחינם לכל החיים לכל אחד (בקשתה 2026-12-17: "2 ניסיונות סך הכל ... ואז פשוט לשלם פרימיום כרגיל"),
-- ואחריהם Premium / Nourish+ - פעולה אחת מהמכסה החודשית המשותפת. משתמשים רק קוראים את השורה שלהם ב-user_ai_usage
-- (אין להם הרשאת עדכון), כך שרק הפונקציה בשרת מעדכנת את המונה.
alter table public.user_ai_usage add column if not exists recurring_scan_lifetime_used integer not null default 0;
