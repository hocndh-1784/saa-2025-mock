-- Rules that span two tables, so a check constraint cannot hold them. They are
-- triggers and therefore bind every role, the service role included, which is
-- what keeps a row written outside send_kudo and toggle_heart inside the rules.

-- An image belongs to a named kudos and lies in the folder of its sender.
--
-- A storage path starts with the uploader's id. On an anonymous kudos that id
-- is the hidden sender, so such a kudos carries no image row at all. This is
-- the provisional local default of decision D-112, not approved product
-- behaviour.
create function public.kudo_images_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sender uuid;
  v_is_anonymous boolean;
begin
  -- The share lock makes a concurrent switch of the kudos to anonymous wait
  -- until this row is committed, so the other guard sees it.
  select k.sender_id, k.is_anonymous
    into v_sender, v_is_anonymous
    from public.kudos k
   where k.id = new.kudo_id
     for share;

  if not found then
    return new;
  end if;
  if v_is_anonymous then
    raise exception 'anonymous_images_not_supported' using errcode = '23514';
  end if;
  if new.storage_path !~ ('^' || v_sender::text || '/[^/]+$') or new.storage_path ~ '/\.{1,2}$' then
    raise exception 'image_path_not_owned' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger kudo_images_guard
  before insert or update on public.kudo_images
  for each row execute function public.kudo_images_guard();

-- The sender of a kudos never changes, and a kudos that has images cannot
-- become anonymous.
create function public.kudos_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.id <> old.id or new.sender_id <> old.sender_id then
    raise exception 'kudos_sender_is_fixed' using errcode = '23514';
  end if;
  if new.is_anonymous and not old.is_anonymous
     and exists (select 1 from public.kudo_images i where i.kudo_id = new.id) then
    raise exception 'anonymous_images_not_supported' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger kudos_guard
  before update on public.kudos
  for each row execute function public.kudos_guard();

-- Nobody holds a heart on a kudos they sent.
create function public.kudo_hearts_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.kudos k where k.id = new.kudo_id and k.sender_id = new.user_id) then
    raise exception 'cannot_heart_own_kudo' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger kudo_hearts_guard
  before insert or update on public.kudo_hearts
  for each row execute function public.kudo_hearts_guard();

revoke all on function public.kudo_images_guard() from public, anon, authenticated, service_role;
revoke all on function public.kudos_guard() from public, anon, authenticated, service_role;
revoke all on function public.kudo_hearts_guard() from public, anon, authenticated, service_role;
