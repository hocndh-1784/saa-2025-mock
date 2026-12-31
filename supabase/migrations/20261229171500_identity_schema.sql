-- Identity schema for the local training mock. Access rules are described in
-- docs/identity-access-rules.md; keep that file in step with this migration.

create table public.departments (
  code text primary key check (btrim(code) <> ''),
  sort_order integer not null unique check (sort_order > 0)
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (btrim(full_name) <> ''),
  avatar_path text not null check (btrim(avatar_path) <> ''),
  department_code text not null references public.departments (code),
  title text not null check (btrim(title) <> ''),
  role text not null default 'user' check (role in ('user', 'admin')),
  is_synthetic boolean not null default true check (is_synthetic),
  created_at timestamptz not null default now()
);

create index profiles_department_code_idx on public.profiles (department_code);

alter table public.departments enable row level security;
alter table public.profiles enable row level security;

-- The local stack grants new public objects to the API roles by default
-- (api.auto_expose_new_tables), so every privilege is removed first and only
-- the intended ones are given back.
revoke all on table public.departments from public, anon, authenticated, service_role;
revoke all on table public.profiles from public, anon, authenticated, service_role;

grant select on table public.departments to service_role;
grant select, insert, update, delete on table public.profiles to service_role;
grant select on table public.profiles to authenticated;

-- The only policy: a signed-in user reads their own full row. There is no
-- insert, update or delete policy, and no write privilege, for any client role.
create policy profiles_select_own
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

-- Public projection of a profile. It runs with the rights of its owner, which
-- also owns public.profiles and is therefore not subject to that table's row
-- level security. That is what lets a signed-in user list every person while
-- the table itself returns only their own row. Do not add columns here without
-- checking that they are safe for every signed-in user, and do not set
-- FORCE ROW LEVEL SECURITY on public.profiles without revisiting this view.
create view public.profile_public
  with (security_invoker = false, security_barrier = true)
  as
  select id, full_name, avatar_path, department_code, title
  from public.profiles;

revoke all on table public.profile_public from public, anon, authenticated, service_role;
grant select on table public.profile_public to authenticated, service_role;
