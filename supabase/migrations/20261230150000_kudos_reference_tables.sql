-- Reference data of the Kudos feature. Access rules are described in
-- docs/kudos-database-rules.md; keep that file in step with these migrations.
-- Every table is closed here. The grants are in the access migration.

create table public.hashtags (
  id integer primary key check (id > 0),
  name text not null unique check (btrim(name) <> '')
);

insert into public.hashtags (id, name) values
  (1, 'Toàn diện'),
  (2, 'Giỏi chuyên môn'),
  (3, 'Hiệu suất cao'),
  (4, 'Truyền cảm hứng'),
  (5, 'Cống hiến'),
  (6, 'Aim High'),
  (7, 'Be Agile'),
  (8, 'Wasshoi'),
  (9, 'Hướng mục tiêu'),
  (10, 'Hướng khách hàng'),
  (11, 'Chuẩn quy trình'),
  (12, 'Giải pháp sáng tạo'),
  (13, 'Quản lý xuất sắc');

-- pick_badge reads the bands from the weights in id order, so the weights of
-- all rows must add up to 100.
create table public.badges (
  id integer primary key check (id > 0),
  name text not null unique check (btrim(name) <> ''),
  weight integer not null check (weight between 1 and 100)
);

insert into public.badges (id, name, weight) values
  (1, 'Stay Gold', 30),
  (2, 'Flow to Horizon', 25),
  (3, 'Beyond the Boundary', 10),
  (4, 'Root Further', 5),
  (5, 'Touch of Light', 20),
  (6, 'Revival', 10);

-- A heart given on one of these days, counted in Asia/Ho_Chi_Minh, is worth 2.
create table public.special_days (
  day date primary key,
  label text not null check (btrim(label) <> '')
);

-- Published kudos a person must have received to hold each star level. The
-- profile_stars view and send_kudo both read the thresholds from here.
create table public.star_levels (
  level integer primary key check (level between 1 and 3),
  kudos_required integer not null unique check (kudos_required > 0)
);

insert into public.star_levels (level, kudos_required) values (1, 10), (2, 20), (3, 50);

alter table public.hashtags enable row level security;
alter table public.badges enable row level security;
alter table public.special_days enable row level security;
alter table public.star_levels enable row level security;

revoke all on table public.hashtags from public, anon, authenticated, service_role;
revoke all on table public.badges from public, anon, authenticated, service_role;
revoke all on table public.special_days from public, anon, authenticated, service_role;
revoke all on table public.star_levels from public, anon, authenticated, service_role;
