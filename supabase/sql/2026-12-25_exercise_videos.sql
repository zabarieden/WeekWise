-- 🎬 A video for each exercise (her ask 2026-12-25, her OK for the cloud the same day): up to one minute, recorded in the app
-- (~12MB a minute) or picked from the phone. Private bucket, one folder per user: exercise-videos/<user id>/<exercise>.mp4
-- Only the owner reads, uploads, replaces and deletes; watching is through a short-lived signed link.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('exercise-videos', 'exercise-videos', false, 52428800,
        array['video/mp4', 'video/webm', 'video/quicktime', 'video/3gpp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "Users read own exercise videos" on storage.objects;
drop policy if exists "Users upload own exercise videos" on storage.objects;
drop policy if exists "Users update own exercise videos" on storage.objects;
drop policy if exists "Users delete own exercise videos" on storage.objects;
create policy "Users read own exercise videos" on storage.objects for select to authenticated
    using (bucket_id = 'exercise-videos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users upload own exercise videos" on storage.objects for insert to authenticated
    with check (bucket_id = 'exercise-videos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users update own exercise videos" on storage.objects for update to authenticated
    using (bucket_id = 'exercise-videos' and (storage.foldername(name))[1] = (select auth.uid())::text)
    with check (bucket_id = 'exercise-videos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete own exercise videos" on storage.objects for delete to authenticated
    using (bucket_id = 'exercise-videos' and (storage.foldername(name))[1] = (select auth.uid())::text);
