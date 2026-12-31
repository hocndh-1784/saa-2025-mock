-- Who may do what with the Kudos objects. The earlier migrations revoked every
-- privilege on each table, view and function they created, so the grants below
-- are the whole list. The anonymous role gets nothing.

-- A signed-in user reads the three reference lists.
create policy hashtags_read on public.hashtags for select to authenticated using (true);
create policy badges_read on public.badges for select to authenticated using (true);
create policy special_days_read on public.special_days for select to authenticated using (true);

grant select on table public.hashtags, public.badges, public.special_days to authenticated;

-- A signed-in user reads the activity through the views only.
grant select on table
  public.kudo_cards,
  public.spotlight_receivers,
  public.my_stats,
  public.my_badges,
  public.profile_stars,
  public.latest_prize_recipients,
  public.latest_star_level_changes
to authenticated;

-- A signed-in user writes through these three functions only.
grant execute on function public.send_kudo(uuid, text, jsonb, text, integer[], text[], boolean, text) to authenticated;
grant execute on function public.toggle_heart(uuid) to authenticated;
grant execute on function public.open_secret_box() to authenticated;

-- The service role is used by the local seed and the database tests, never by
-- a browser. It bypasses row level security and holds these privileges.
grant select on table public.hashtags, public.badges, public.star_levels to service_role;
grant select, insert, update, delete on table
  public.special_days,
  public.kudos,
  public.kudo_hashtags,
  public.kudo_images,
  public.kudo_hearts,
  public.secret_boxes,
  public.prize_draw_results,
  public.star_level_events
to service_role;
grant select on table
  public.kudo_heart_credit_owners,
  public.kudo_cards,
  public.spotlight_receivers,
  public.my_stats,
  public.my_badges,
  public.profile_stars,
  public.latest_prize_recipients,
  public.latest_star_level_changes
to service_role;
grant execute on function public.pick_badge(double precision) to service_role;
grant execute on function public.heart_credit_owner(uuid) to service_role;

-- Pictures of a kudos. The bucket is private: a file is read with a signed-in
-- session, never by a public link. 5 MB is read as 5 MiB (decision D-113).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kudo-images', 'kudo-images', false, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Every signed-in user reads every picture in the bucket, as the plan and the
-- frozen storage tests ask. See docs/kudos-database-rules.md for what that
-- leaves open (decision D-124).
create policy kudo_images_read
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'kudo-images');

-- A user adds, replaces and removes files only directly inside the folder
-- named after their own id, which is the path shape send_kudo accepts. A file
-- cannot be named "." or "..", which a file system reads as a folder.
create policy kudo_images_upload_own
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'kudo-images'
    and name ~ ('^' || (select auth.uid())::text || '/[^/]+$')
    and name !~ '/\.{1,2}$'
  );

create policy kudo_images_replace_own
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'kudo-images'
    and name ~ ('^' || (select auth.uid())::text || '/[^/]+$')
    and name !~ '/\.{1,2}$'
  )
  with check (
    bucket_id = 'kudo-images'
    and name ~ ('^' || (select auth.uid())::text || '/[^/]+$')
    and name !~ '/\.{1,2}$'
  );

create policy kudo_images_delete_own
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'kudo-images'
    and name ~ ('^' || (select auth.uid())::text || '/[^/]+$')
    and name !~ '/\.{1,2}$'
  );
