-- What a signed-in user may read of the Kudos tables. Each view runs with the
-- rights of its owner, which also owns the tables and is therefore not subject
-- to their row level security, so a view shows exactly its own columns and rows
-- and nothing else of a table. Do not set FORCE ROW LEVEL SECURITY on these
-- tables without revisiting the views. A view may call only functions that
-- every signed-in user may execute, which here is auth.uid() alone.
-- Every view is closed here; the grants are in the access migration.

-- Who is credited for the hearts on a kudos. The only place that holds the
-- answer to open question OQ-01 (the sender). Not readable by a client.
create view public.kudo_heart_credit_owners
  with (security_invoker = false, security_barrier = true)
  as
  select k.id as kudo_id, k.sender_id as owner_id, k.status
  from public.kudos k;

-- One row per kudos the viewer may see: every published one, and a hidden one
-- only for its sender.
--
-- The sender of an anonymous kudos is blanked before the profile is joined, so
-- no sender column of such a row can carry a value for anyone but the sender,
-- and a filter on sender_id sees the blank. An anonymous kudos shows no image
-- path either, because a path starts with the uploader's id.
create view public.kudo_cards
  with (security_invoker = false, security_barrier = true)
  as
  select
    k.id,
    shown.sender_id,
    sender.full_name as sender_name,
    sender.avatar_path as sender_avatar_path,
    sender.department_code as sender_department_code,
    k.receiver_id,
    receiver.full_name as receiver_name,
    receiver.avatar_path as receiver_avatar_path,
    receiver.department_code as receiver_department_code,
    k.title,
    k.body_json,
    k.body_text,
    k.is_anonymous,
    k.anonymous_nickname,
    k.status,
    coalesce(
      (select array_agg(t.hashtag_id order by t.hashtag_id) from public.kudo_hashtags t where t.kudo_id = k.id),
      '{}'::integer[]
    ) as hashtag_ids,
    case
      when k.is_anonymous then '{}'::text[]
      else coalesce(
        (select array_agg(i.storage_path order by i."position") from public.kudo_images i where i.kudo_id = k.id),
        '{}'::text[]
      )
    end as image_paths,
    (select count(*)::integer from public.kudo_hearts h where h.kudo_id = k.id) as heart_count,
    exists (
      select 1 from public.kudo_hearts h where h.kudo_id = k.id and h.user_id = (select auth.uid())
    ) as hearted_by_viewer,
    k.created_at
  from public.kudos k
  cross join lateral (
    select case when not k.is_anonymous or k.sender_id = (select auth.uid()) then k.sender_id end as sender_id
  ) shown
  left join public.profiles sender on sender.id = shown.sender_id
  join public.profiles receiver on receiver.id = k.receiver_id
  where k.status = 'published' or k.sender_id = (select auth.uid());

-- One node per published kudos. It has no sender column at all.
create view public.spotlight_receivers
  with (security_invoker = false, security_barrier = true)
  as
  select
    k.id as kudo_id,
    k.receiver_id,
    receiver.full_name as receiver_name,
    receiver.avatar_path as receiver_avatar_path,
    k.created_at
  from public.kudos k
  join public.profiles receiver on receiver.id = k.receiver_id
  where k.status = 'published';

-- The viewer's own numbers, always one row. Only published kudos count.
create view public.my_stats
  with (security_invoker = false, security_barrier = true)
  as
  select
    (select count(*)::integer from public.kudos k
      where k.receiver_id = me.id and k.status = 'published') as kudos_received,
    (select count(*)::integer from public.kudos k
      where k.sender_id = me.id and k.status = 'published') as kudos_sent,
    (select coalesce(sum(h.credit), 0)::integer
       from public.kudo_hearts h
       join public.kudo_heart_credit_owners o on o.kudo_id = h.kudo_id
      where o.owner_id = me.id and o.status = 'published') as hearts_received,
    (select count(*)::integer from public.secret_boxes s
      where s.owner_id = me.id and s.status = 'opened') as boxes_opened,
    (select count(*)::integer from public.secret_boxes s
      where s.owner_id = me.id and s.status = 'unopened') as boxes_unopened
  from (select (select auth.uid()) as id) me;

-- One row per box the viewer has opened.
create view public.my_badges
  with (security_invoker = false, security_barrier = true)
  as
  select b.id as badge_id, b.name as badge_name, s.opened_at
  from public.secret_boxes s
  join public.badges b on b.id = s.badge_id
  where s.owner_id = (select auth.uid()) and s.status = 'opened';

-- One row per profile: published kudos received and the star level they give.
create view public.profile_stars
  with (security_invoker = false, security_barrier = true)
  as
  select
    p.id as profile_id,
    coalesce(r.received_count, 0) as received_count,
    (select count(*)::integer from public.star_levels l
      where l.kudos_required <= coalesce(r.received_count, 0)) as star_level
  from public.profiles p
  left join (
    select k.receiver_id, count(*)::integer as received_count
    from public.kudos k
    where k.status = 'published'
    group by k.receiver_id
  ) r on r.receiver_id = p.id;

create view public.latest_prize_recipients
  with (security_invoker = false, security_barrier = true)
  as
  select r.profile_id, p.full_name, p.avatar_path, r.description, r.awarded_at
  from public.prize_draw_results r
  join public.profiles p on p.id = r.profile_id
  order by r.awarded_at desc, r.profile_id
  limit 10;

create view public.latest_star_level_changes
  with (security_invoker = false, security_barrier = true)
  as
  select e.profile_id, p.full_name, p.avatar_path, e.star_level, e.reached_at
  from public.star_level_events e
  join public.profiles p on p.id = e.profile_id
  order by e.reached_at desc, e.profile_id, e.star_level desc
  limit 10;

revoke all on table public.kudo_heart_credit_owners from public, anon, authenticated, service_role;
revoke all on table public.kudo_cards from public, anon, authenticated, service_role;
revoke all on table public.spotlight_receivers from public, anon, authenticated, service_role;
revoke all on table public.my_stats from public, anon, authenticated, service_role;
revoke all on table public.my_badges from public, anon, authenticated, service_role;
revoke all on table public.profile_stars from public, anon, authenticated, service_role;
revoke all on table public.latest_prize_recipients from public, anon, authenticated, service_role;
revoke all on table public.latest_star_level_changes from public, anon, authenticated, service_role;
