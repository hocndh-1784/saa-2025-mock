-- The write paths of the Kudos feature other than send_kudo, which has its own
-- migration. The functions that write run with the rights of their owner,
-- because no client role may touch the tables; each one takes the caller from
-- auth.uid() and never from an argument. Names are resolved with an empty
-- search_path. An error the app shows carries its name as the message.
-- Every function is closed here; the grants are in the access migration.

-- Maps a roll from 0 up to, not including, 100 to a badge id. The bands follow
-- the weights in id order: under 30 Stay Gold, under 55 Flow to Horizon, under
-- 65 Beyond the Boundary, under 70 Root Further, under 90 Touch of Light, under
-- 100 Revival.
create function public.pick_badge(roll double precision)
returns integer
language plpgsql
stable
set search_path = ''
as $$
declare
  v_badge integer;
begin
  if roll is null or roll < 0 or roll >= 100 then
    raise exception 'roll_out_of_range' using errcode = '22003';
  end if;

  select b.id
    into v_badge
    from (select id, sum(weight) over (order by id) as upper_bound from public.badges) b
   where roll < b.upper_bound
   order by b.id
   limit 1;

  if v_badge is null then
    raise exception 'badge_weights_incomplete';
  end if;
  return v_badge;
end;
$$;

create function public.heart_credit_owner(kudo uuid)
returns uuid
language sql
stable
set search_path = ''
as $$
  select o.owner_id from public.kudo_heart_credit_owners o where o.kudo_id = heart_credit_owner.kudo;
$$;

-- Gives the caller's heart to a published kudos, or takes it back.
create function public.toggle_heart(kudo uuid)
returns table (hearted boolean, heart_count integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := (select auth.uid());
  v_sender uuid;
  v_status text;
  v_removed integer;
begin
  if v_caller is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles p where p.id = v_caller) then
    raise exception 'profile_required' using errcode = '42501';
  end if;

  -- One toggle at a time per kudos. Without this lock two calls of one user
  -- could both find no heart and both try to add one. The mode leaves foreign
  -- key checks on the kudos unblocked.
  select k.sender_id, k.status
    into v_sender, v_status
    from public.kudos k
   where k.id = toggle_heart.kudo
     for no key update;

  -- A hidden kudos answers like a missing one, so its existence stays unknown.
  if not found or v_status <> 'published' then
    raise exception 'kudo_unavailable';
  end if;
  if v_sender = v_caller then
    raise exception 'cannot_heart_own_kudo';
  end if;

  delete from public.kudo_hearts h where h.kudo_id = toggle_heart.kudo and h.user_id = v_caller;
  get diagnostics v_removed = row_count;

  if v_removed = 0 then
    insert into public.kudo_hearts (kudo_id, user_id, credit)
    values (
      toggle_heart.kudo,
      v_caller,
      case
        when exists (
          select 1 from public.special_days d where d.day = (now() at time zone 'Asia/Ho_Chi_Minh')::date
        ) then 2
        else 1
      end
    );
  end if;

  hearted := v_removed = 0;
  heart_count := (select count(*) from public.kudo_hearts h where h.kudo_id = toggle_heart.kudo);
  return next;
end;
$$;

-- Opens one unopened box of the caller.
create function public.open_secret_box()
returns table (badge_name text, boxes_left integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := (select auth.uid());
  v_box uuid;
  v_badge integer;
begin
  if v_caller is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  -- A box another call of the same user is opening is skipped, not waited for,
  -- so two calls never open one box and the count cannot go below zero.
  select s.id
    into v_box
    from public.secret_boxes s
   where s.owner_id = v_caller and s.status = 'unopened'
   order by s.created_at, s.id
   limit 1
     for update skip locked;

  if not found then
    raise exception 'no_unopened_box';
  end if;

  v_badge := public.pick_badge(random() * 100);

  update public.secret_boxes s
     set status = 'opened', badge_id = v_badge, opened_at = now()
   where s.id = v_box;

  badge_name := (select b.name from public.badges b where b.id = v_badge);
  boxes_left := (
    select count(*) from public.secret_boxes s where s.owner_id = v_caller and s.status = 'unopened'
  );
  return next;
end;
$$;

revoke all on function public.pick_badge(double precision) from public, anon, authenticated, service_role;
revoke all on function public.heart_credit_owner(uuid) from public, anon, authenticated, service_role;
revoke all on function public.toggle_heart(uuid) from public, anon, authenticated, service_role;
revoke all on function public.open_secret_box() from public, anon, authenticated, service_role;
