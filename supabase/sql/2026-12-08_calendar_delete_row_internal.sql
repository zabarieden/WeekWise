-- מופע אחד שבוטל בגוגל מתוך סדרה שהאפליקציה עצמה שלחה: כל השורות של הסדרה שומרות את
-- מזהה-הסדרה (לא את מזהה-המופע), אז delete_calendar_event_internal לא מוצאת אותו.
-- google-calendar-webhook / google-calendar-reconcile מוחקות כאן רק את השורה של המופע הזה,
-- בלי הד חזרה לגוגל (אותו דגל של הטריגר כמו ב-delete_calendar_event_internal). רק לשרת.
-- להריץ לפני פריסת הפונקציות של הסנכרון (הן קוראות לה).

create or replace function public.delete_calendar_event_row_internal(p_user_id uuid, p_event_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
begin
  perform set_config('app.skip_outbox_trigger', 'true', true);
  delete from calendar_events where user_id = p_user_id and id = p_event_id;
end;
$function$;

revoke all on function public.delete_calendar_event_row_internal(uuid, uuid) from public, anon, authenticated;
grant execute on function public.delete_calendar_event_row_internal(uuid, uuid) to service_role;
