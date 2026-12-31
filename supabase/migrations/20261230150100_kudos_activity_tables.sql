-- Activity tables of the Kudos feature. No client role reads or writes them:
-- reads go through the views and writes through send_kudo, toggle_heart and
-- open_secret_box. Every table is closed here; the grants are in the access
-- migration.

create table public.kudos (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles (id),
  receiver_id uuid not null references public.profiles (id),
  title text check (title is null or (btrim(title) <> '' and char_length(title) <= 100)),
  body_json jsonb not null check (jsonb_typeof(body_json) = 'object'),
  body_text text not null check (btrim(body_text) <> '' and char_length(body_text) <= 5000),
  is_anonymous boolean not null default false,
  anonymous_nickname text check (
    anonymous_nickname is null or (btrim(anonymous_nickname) <> '' and char_length(anonymous_nickname) <= 50)
  ),
  status text not null default 'published' check (status in ('published', 'hidden')),
  created_at timestamptz not null default now(),
  constraint kudos_sender_is_not_receiver check (sender_id <> receiver_id),
  constraint kudos_nickname_only_when_anonymous check (anonymous_nickname is null or is_anonymous)
);

create index kudos_feed_idx on public.kudos (status, created_at desc);
create index kudos_receiver_idx on public.kudos (receiver_id, status);
create index kudos_sender_idx on public.kudos (sender_id, status);

create table public.kudo_hashtags (
  kudo_id uuid not null references public.kudos (id) on delete cascade,
  hashtag_id integer not null references public.hashtags (id),
  primary key (kudo_id, hashtag_id)
);

create index kudo_hashtags_hashtag_idx on public.kudo_hashtags (hashtag_id, kudo_id);

-- A path is the uploader's id, a slash and a file name. The guard in the next
-- migration ties it to the sender of the kudos.
create table public.kudo_images (
  kudo_id uuid not null references public.kudos (id) on delete cascade,
  "position" integer not null check ("position" between 0 and 4),
  storage_path text not null check (btrim(storage_path) <> '' and char_length(storage_path) <= 300),
  primary key (kudo_id, "position")
);

-- The credit is stored with the heart, so taking the heart back removes what it
-- gave, whatever day it is by then.
create table public.kudo_hearts (
  kudo_id uuid not null references public.kudos (id) on delete cascade,
  user_id uuid not null references public.profiles (id),
  credit integer not null check (credit in (1, 2)),
  created_at timestamptz not null default now(),
  primary key (kudo_id, user_id)
);

create index kudo_hearts_user_idx on public.kudo_hearts (user_id);

create table public.secret_boxes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id),
  status text not null default 'unopened' check (status in ('unopened', 'opened')),
  badge_id integer references public.badges (id),
  opened_at timestamptz,
  created_at timestamptz not null default now(),
  constraint secret_boxes_opened_with_badge check (
    (status = 'unopened' and badge_id is null and opened_at is null)
    or (status = 'opened' and badge_id is not null and opened_at is not null)
  )
);

create index secret_boxes_owner_idx on public.secret_boxes (owner_id, status);

create table public.prize_draw_results (
  profile_id uuid not null references public.profiles (id),
  description text not null check (btrim(description) <> ''),
  awarded_at timestamptz not null,
  primary key (profile_id, awarded_at)
);

create index prize_draw_results_newest_idx on public.prize_draw_results (awarded_at desc);

create table public.star_level_events (
  profile_id uuid not null references public.profiles (id),
  star_level integer not null references public.star_levels (level),
  reached_at timestamptz not null default now(),
  primary key (profile_id, star_level)
);

create index star_level_events_newest_idx on public.star_level_events (reached_at desc);

alter table public.kudos enable row level security;
alter table public.kudo_hashtags enable row level security;
alter table public.kudo_images enable row level security;
alter table public.kudo_hearts enable row level security;
alter table public.secret_boxes enable row level security;
alter table public.prize_draw_results enable row level security;
alter table public.star_level_events enable row level security;

revoke all on table public.kudos from public, anon, authenticated, service_role;
revoke all on table public.kudo_hashtags from public, anon, authenticated, service_role;
revoke all on table public.kudo_images from public, anon, authenticated, service_role;
revoke all on table public.kudo_hearts from public, anon, authenticated, service_role;
revoke all on table public.secret_boxes from public, anon, authenticated, service_role;
revoke all on table public.prize_draw_results from public, anon, authenticated, service_role;
revoke all on table public.star_level_events from public, anon, authenticated, service_role;
