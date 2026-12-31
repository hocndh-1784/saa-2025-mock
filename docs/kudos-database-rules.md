# Kudos database rules

This page states what the Kudos part of the local database allows, and where each rule is enforced. The SQL is in `supabase/migrations/2026123015*.sql`. The tests that hold the rules are listed in `docs/kudos-database-test-contracts.md`. Keep this page in step with the migrations.

Status on 2026-12-31: the migrations and the seed run on the local stack, and all 296 database tests passed at the final gate (`docs/verification-status.md`).

All data is synthetic. The database is the local Supabase stack on `127.0.0.1` and nothing here is deployed.

## Who may do what

No client role can read or write a Kudos table directly. Row level security is on for every table and every privilege is revoked from `public`, `anon`, `authenticated` and `service_role` when the table is created. The last migration, `20261230150600_kudos_access_and_storage.sql`, gives back only what is listed here.

| Role | May read | May write |
|---|---|---|
| not signed in | nothing | nothing |
| signed in | the tables `hashtags`, `badges`, `special_days`; the views `kudo_cards`, `spotlight_receivers`, `my_stats`, `my_badges`, `profile_stars`, `latest_prize_recipients`, `latest_star_level_changes` | only through `send_kudo`, `toggle_heart` and `open_secret_box` |
| service role (seed and tests, server only) | every table and view | `special_days` and the seven activity tables; it may also call `pick_badge` and `heart_credit_owner` |

The views run with the rights of their owner, so a view shows its own columns and rows and nothing else of a table. A view calls no function except `auth.uid()`, because a function inside a view is checked against the user who queries the view.

Every function is `security definer` with an empty `search_path`, names each object with its schema, takes the caller from `auth.uid()` and never from an argument, and has its default execute privilege revoked. A refusal is an exception whose message is the name of the error, for example `cannot_send_to_self`.

## Anonymous kudos

The sender of an anonymous kudos is shown to nobody but the sender.

`kudo_cards` blanks the sender before it joins the profile, so `sender_id`, the name, the avatar and the department are empty for every other viewer, and a filter or a sort on `sender_id` sees the blank as well. `spotlight_receivers` has no sender column. The base table `kudos` and the internal view `kudo_heart_credit_owners` hold the real sender and are closed to clients. `heart_credit_owner` returns the sender and is closed to clients for the same reason.

### Anonymous kudos have no images (provisional)

A storage path starts with the id of the user who uploaded the file. On an anonymous kudos that id is the hidden sender, so an image path would name them.

Until the product owner decides otherwise, an anonymous kudos with images is refused. This is a local default that fails closed (decision D-112 and D-121 in the plan's `clarifications.md`). It is not approved product behaviour.

The rule is enforced in four places, so a row written outside `send_kudo` cannot break it:

1. `send_kudo` raises `anonymous_images_not_supported` and writes nothing.
2. A trigger on `kudo_images` refuses an image row on an anonymous kudos, for every role.
3. A trigger on `kudos` refuses a switch to anonymous while the kudos has image rows, and refuses any change of the sender.
4. `kudo_cards` returns an empty `image_paths` for an anonymous kudos whatever the tables hold.

A named kudos keeps up to five images.

The other ways to settle this are a path that does not carry the uploader's id, or image addresses that the server signs per viewer. Either would need the storage rules below to be decided again.

## Sending a kudos

`send_kudo` checks in this order and stops at the first failure: signed in, has a profile, receiver given, receiver is not the caller, body present, body at most 5000 characters (and the rich body at most 64 KiB), title at most 100, nickname at most 50, one to five different hashtags that all exist, at most five images, no images when anonymous, every image path of the shape `{caller id}/{file name}`, receiver exists.

A file name cannot contain a slash and cannot be `.` or `..`.

The function does not check that the file exists in the bucket (D-123). The frozen tests send paths of files that were never uploaded. A kudos can therefore point at a missing file, and the owner of a file can replace or delete it later. Code that signs image addresses has to treat a missing file as a normal case.

## Hearts

A user holds at most one heart per kudos and none on a kudos they sent. A heart is given only to a published kudos; a hidden kudos and a missing one give the same error, `kudo_unavailable`. A heart is worth 2 when the day in Asia/Ho_Chi_Minh is in `special_days`, otherwise 1, and keeps that value. Hearts are credited to the sender of the kudos (open question OQ-01), and that choice is written in one place, the view `kudo_heart_credit_owners`.

## Star levels

`star_levels` holds the thresholds: 10, 20 and 50 published kudos received. `profile_stars` works the level out from the count. `send_kudo` writes one row in `star_level_events` for every level the new count has reached and skips the rows that exist.

## Secret boxes

`open_secret_box` opens the caller's oldest unopened box and draws a badge with `pick_badge`, which maps a number from 0 to 100 onto the badge weights. The weights add up to 100.

## Calls at the same moment

| Function | Lock | Effect |
|---|---|---|
| `toggle_heart` | the kudos row, `for no key update` | two toggles on one kudos run one after the other, so two calls by one user leave no heart and never two |
| `open_secret_box` | the chosen box, `for update skip locked` | two calls never open one box; a call that finds no free box gets `no_unopened_box` |
| `send_kudo` | the receiver's profile row, `for no key update` | two kudos for one receiver are counted one after the other, so no star level is missed |

These lock modes do not block the foreign key checks of other statements. The trigger on `kudo_images` takes a share lock on its kudos, so an image insert and a switch to anonymous cannot pass each other.

## Image storage

The bucket `kudo-images` is private. It accepts PNG, JPEG and WebP up to 5,242,880 bytes (5 MB read as 5 MiB, D-113).

A signed-in user adds, replaces and deletes files only at `{own id}/{file name}`. Every signed-in user may read every file in the bucket. A request without a session reads nothing.

The open read is what the plan and a frozen test ask for, and it leaves three things open (D-124): a signed-in user can list every folder and see who uploaded files and when; the image of a kudos that was hidden later can still be read by its path; and the declared content type of an upload is trusted. While anonymous kudos have no images, no path attached to a kudos names a hidden sender. If that changes, this rule has to change with it.

A file that belongs to no kudos can still point at one. A picture removed from the form stays in the bucket, in the uploader's folder and with its time. When an anonymous kudos follows shortly after, any signed-in user can connect the two (finding R-1 in [known-gaps.md](known-gaps.md), open).

## Seed

`pnpm db:reset` rebuilds the database, then runs the accounts seed and `scripts/seed-synthetic-kudos.mjs`. `pnpm db:seed` runs the two seeds on the database as it is.

The Kudos seed refuses any address other than the local stack before it reads a key. It empties the activity tables and `special_days`, then writes the same rows on every run: 162 kudos (160 published, 2 hidden), their hashtags and hearts, the star, prize and box rows, and fifteen generated PNG files for the three kudos that have five images each. The rows come from `scripts/lib/build-synthetic-kudos.mjs`, which is checked against the fixtures in `tests/fixtures/` by a unit test. No text in the seed names a person, and no picture was downloaded.

## Department list and Sunner search

The migration `20261230180000_department_read_and_sunner_search.sql` adds two read paths for signed-in users. It gives the anonymous role nothing and gives no client role a write privilege.

A signed-in user may now read the table `departments`. The migration grants `select` to `authenticated` and adds the policy `departments_read`, for `select`, to `authenticated`, with `using (true)`. The table holds a code and a sort order and nothing about a person, and the department filter of the Kudos board has to list it. This is the change the "Known gaps" section of `docs/identity-access-rules.md` asked for, and that page now names it.

A signed-in user may also call `search_sunners(term)`, which returns the id, name and avatar path of at most ten people whose name contains the term, ordered by name and then id, without the caller. It is the fourth function a client may call, after `send_kudo`, `toggle_heart` and `open_secret_box`, and the only one of the four that is `security invoker` and not `security definer`, which is the exception to the sentence about functions under "Who may do what". It runs with the rights of its caller and reads only the view `profile_public`, which every signed-in user may already read in full, so it shows nothing that a plain read of that view does not. Its `search_path` is empty and every object it names carries its schema. Execute is revoked from `public`, `anon`, `authenticated` and `service_role` and then granted to `authenticated` alone.

The search ignores case and diacritics. The name and the term are folded the same way: decomposed with `normalize(..., NFD)`, the combining marks U+0300 to U+036F removed, `đ` mapped to `d`, then lower case. No extension is needed. The term is compared with `strpos`, so `%`, `_` and `*` are ordinary characters and no `LIKE` or regular expression pattern is built from what a user typed. A term that is empty after trimming, longer than 50 characters, or empty after folding returns no row. The caller is left out by `auth.uid()`, so a call without a signed-in user returns no row either.
