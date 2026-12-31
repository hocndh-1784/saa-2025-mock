-- send_kudo: the only way a client writes a kudos. Everything is checked before
-- the first row is written, and the function is one transaction, so a refused
-- call leaves nothing behind. The sender is auth.uid(), never an argument.
--
-- An anonymous kudos with images is refused (anonymous_images_not_supported).
-- That is the provisional local default of decision D-112, not approved
-- product behaviour: a storage path starts with the uploader's id, so showing
-- the image would name the sender.
--
-- An image path is checked against the caller's folder only. Whether a file is
-- stored under it is not checked here (decision D-123).
create function public.send_kudo(
  receiver uuid,
  title text,
  body_json jsonb,
  body_text text,
  hashtag_ids integer[],
  image_paths text[],
  is_anonymous boolean,
  nickname text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_variable
declare
  v_caller uuid := (select auth.uid());
  v_title text := nullif(btrim(title), '');
  v_is_anonymous boolean := coalesce(is_anonymous, false);
  v_nickname text := nullif(btrim(nickname), '');
  v_hashtags integer[] := coalesce(hashtag_ids, '{}');
  v_images text[] := coalesce(image_paths, '{}');
  v_kudo uuid;
  v_received integer;
begin
  if v_caller is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles p where p.id = v_caller) then
    raise exception 'profile_required' using errcode = '42501';
  end if;

  if receiver is null then
    raise exception 'recipient_required';
  end if;
  if receiver = v_caller then
    raise exception 'cannot_send_to_self';
  end if;

  if body_text is null or btrim(body_text) = '' or body_json is null or jsonb_typeof(body_json) <> 'object' then
    raise exception 'body_required';
  end if;
  if char_length(body_text) > 5000 or octet_length(body_json::text) > 65536 then
    raise exception 'body_too_long';
  end if;
  if char_length(v_title) > 100 then
    raise exception 'title_too_long';
  end if;
  if char_length(v_nickname) > 50 then
    raise exception 'nickname_too_long';
  end if;

  if cardinality(v_hashtags) = 0 then
    raise exception 'hashtag_required';
  end if;
  if (select count(distinct tag.id) from unnest(v_hashtags) as tag (id)) > 5 then
    raise exception 'too_many_hashtags';
  end if;
  if exists (
    select 1
      from unnest(v_hashtags) as tag (id)
     where tag.id is null or not exists (select 1 from public.hashtags h where h.id = tag.id)
  ) then
    raise exception 'unknown_hashtag';
  end if;

  if cardinality(v_images) > 5 then
    raise exception 'too_many_images';
  end if;
  if v_is_anonymous and cardinality(v_images) > 0 then
    raise exception 'anonymous_images_not_supported';
  end if;
  if exists (
    select 1
      from unnest(v_images) as image (path)
     where image.path is null
        or char_length(image.path) > 300
        or image.path !~ ('^' || v_caller::text || '/[^/]+$')
        or image.path ~ '/\.{1,2}$'
  ) then
    raise exception 'image_path_not_owned';
  end if;

  -- The lock makes two kudos for one receiver count one after the other, so
  -- the kudos that reaches a star level is never missed. The mode leaves
  -- foreign key checks on the profile unblocked.
  perform 1 from public.profiles p where p.id = receiver for no key update;
  if not found then
    raise exception 'unknown_recipient';
  end if;

  insert into public.kudos (sender_id, receiver_id, title, body_json, body_text, is_anonymous, anonymous_nickname)
  values (
    v_caller,
    receiver,
    v_title,
    body_json,
    body_text,
    v_is_anonymous,
    case when v_is_anonymous then v_nickname end
  )
  returning id into v_kudo;

  insert into public.kudo_hashtags (kudo_id, hashtag_id)
  select v_kudo, tag.id
    from (select distinct chosen.id from unnest(v_hashtags) as chosen (id)) tag;

  insert into public.kudo_images (kudo_id, "position", storage_path)
  select v_kudo, (image.place - 1)::integer, image.path
    from unnest(v_images) with ordinality as image (path, place);

  select count(*)
    into v_received
    from public.kudos k
   where k.receiver_id = receiver and k.status = 'published';

  -- A row for every level the count has reached. The key leaves a level that
  -- is already recorded as it is.
  insert into public.star_level_events (profile_id, star_level)
  select receiver, l.level
    from public.star_levels l
   where l.kudos_required <= v_received
  on conflict (profile_id, star_level) do nothing;

  return v_kudo;
end;
$$;

revoke all on function public.send_kudo(uuid, text, jsonb, text, integer[], text[], boolean, text)
  from public, anon, authenticated, service_role;
