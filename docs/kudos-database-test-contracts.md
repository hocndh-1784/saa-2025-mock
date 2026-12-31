# Kudos database test contracts

This file says what the Phase 9 database tests check. The tests were written before the schema exists. They fail today, and they are the target the implementer builds against. The file has three parts: what a test asserts (the contract), what is only a suggestion the tests do not check, and the open questions that the product owner or planner must answer before the implementer freezes a choice.

Status: tests written and reviewed by reading, not run. The author ran no command. The first real run is the RED evidence, and it belongs to the person who runs the suite.

## Files

Every file lives under `tests/db/` and uses the `*.db.test.ts` suffix, so the `db` Vitest project runs it.

| File | Tests | Sign-ins | What it proves |
|---|---|---|---|
| `kudos-access.db.test.ts` | 25 | 2 | Direct reads of the seven activity tables are refused (AC-K-01, AC-K-02). Insert, update and delete on the activity tables and the reference tables are refused with SQLSTATE 42501 for a signed-in user and for anon, and change no row. On the views, a client write must return some refusal (see the views section). Another user cannot read a secret box (SB-7). |
| `kudos-function-and-view-access.db.test.ts` | 16 | 1 | The three client functions and the two internal functions are refused to anon. `pick_badge` and `heart_credit_owner` are refused to a signed-in user. Every view is closed to anon and open to a signed-in user. Reference tables read as the spec says. |
| `kudo-image-storage.db.test.ts` | 9 | 1 | Bucket `kudo-images` rules of F9.5 and A-16, through the storage API, with positive controls before each refusal. A signed-in user cannot overwrite or delete another user's image. |
| `send-kudo.db.test.ts` | 18 | 1 | `send_kudo` accepts valid input, the limits and an anonymous kudos with the real sender stored. It refuses each KC-11 case with a named error and writes nothing (AC-K-03). It creates the star-level row at 10, 20 and 50 received kudos (AC-K-04). |
| `toggle-heart.db.test.ts` | 10 | 2 | Heart refusals for the sender, a sender of an anonymous kudos, a hidden kudos, a missing kudos and anon. Credit 1 and 2, the exact revoke after the special day, parallel toggles, heart credit owner (AC-K-05, OQ-01). |
| `open-secret-box.db.test.ts` | 15 | 3 | `pick_badge` at the twelve boundaries, called through the service role (AC-K-06). One open counts down, stores the badge and shows it in `my_badges`. Another user with no box is refused. Six simultaneous opens with one box left, repeated three times (AC-K-07, SB-5, SB-7). |
| `kudos-board-views.db.test.ts` | 11 | 3 | `kudo_cards` hides hidden kudos (AC-K-08, KB-23). It blanks the sender of an anonymous kudos, also through a filter on the real sender, and `spotlight_receivers` never carries that sender id (AC-K-01, KB-22). Highlight order, hashtag and department pairs, spotlight count (KB-2, KB-10, KB-14, KB-19). |
| `kudos-profile-views.db.test.ts` | 7 | 3 | `my_stats` for three accounts with hand-counted numbers (AC-K-08, KB-16, PF-3). `my_badges`, `profile_stars` (including receivers of hidden kudos), the two sidebar lists (KB-6, KB-17, KB-18, PF-2). |
| `kudos-seed-contents.db.test.ts` | 11 | 0 | The seed totals and fixed ids (AC-K-09 inside one run), hearts, tags, images, star rows, prize rows and boxes. Reads only, through the service role. |
| `kudos-table-constraints.db.test.ts` | 6 | 0 | Table constraints through one service-role insert each: sender differs from receiver, credit is 1 or 2, image position is 0 to 4, one image per position per kudos, one star-level row per level per profile. |

Total: 128 new tests in 10 files. Sign-ins for the new files: 16. With the 9 sign-ins of the existing four db files, one `pnpm test:db` run uses 25 of the 30 allowed per five minutes per address. The limit for the run is 26. Sign-ins are counted once per account per file, because `signInOnce` memoizes them, so reusing an account already in a file costs nothing. A new file that signs in must remove one elsewhere or the run exceeds 26.

Shared helpers live in `tests/db/support/`:
- `kudos-db-support.ts`: sign-in, row counts, refusal assertions, the Ho Chi Minh date, and service-role kudos inserts.
- `kudos-db-snapshot.ts`: a snapshot of each table before each test and a restore after it.
- `kudos-db-objects.ts`: the object lists (activity tables, reference tables, views) and the write probes.

Seeded facts live in three fixture modules: `tests/fixtures/synthetic-kudos-states.ts` (accounts, reference lists, totals, received counts), `tests/fixtures/synthetic-kudos-named-cases.ts` (the sixteen named kudos and their ids) and `tests/fixtures/synthetic-kudos-activity-states.ts` (star levels, prizes, boxes, stats).

## Commands for the person who runs the tests

Run from the repository root. The author did not run any of them.

```
pnpm typecheck
pnpm lint
pnpm build
pnpm test:db
pnpm test:db tests/db/kudos-access.db.test.ts
pnpm test:db tests/db/kudos-function-and-view-access.db.test.ts
pnpm test:db tests/db/kudo-image-storage.db.test.ts
pnpm test:db tests/db/send-kudo.db.test.ts
pnpm test:db tests/db/toggle-heart.db.test.ts
pnpm test:db tests/db/open-secret-box.db.test.ts
pnpm test:db tests/db/kudos-board-views.db.test.ts
pnpm test:db tests/db/kudos-profile-views.db.test.ts
pnpm test:db tests/db/kudos-seed-contents.db.test.ts
pnpm test:db tests/db/kudos-table-constraints.db.test.ts
```

Expected, not yet observed: `pnpm typecheck`, `pnpm lint` and `pnpm build` exit 0, because the new files add no type or lint error against the untyped Supabase client. `pnpm test:db` exits non-zero with 128 failed and 0 passed among the new files. The existing 29 db tests must stay green.

Wait at least five minutes between two full `pnpm test:db` runs. One run needs 25 sign-ins, so a second run inside the same window exceeds 30 and fails at sign-in, which is not a test result.

## Expected failure per file

Before the schema exists, no test passes, and no hook fails. The snapshot helper returns no table state for a missing table, so each test runs its body and fails on its own assertion. The failure text names the missing object. Vitest and PostgREST wording may vary slightly.

| File | Expected first failure |
|---|---|
| access (tables) | `expected SQLSTATE 42501, got: Could not find the table 'public.kudos'` (similar for each table and view) |
| access (writes) | `insert into <object> by the signed-in user (expected SQLSTATE 42501 ...)` for tables. For views, `signed-in read of <view> before its write probes` with `Could not find the table`. |
| functions and views | `expected SQLSTATE 42501, got: Could not find the function` for each function, and `Could not find the table` for each view |
| storage | `positive control: an upload into the own folder is accepted` with a bucket-not-found message |
| send-kudo | `count rows of kudos: Could not find the table` before the call. Once the table exists, `send_kudo must refuse with the named error <name>`. |
| toggle-heart | `toggle_heart on the sender's own kudos` with the expected name, or the insert message `insert a test kudos row ... (table kudos)` when the table is missing |
| open-secret-box | `pick_badge(<roll>)` with `Could not find the function` |
| board and profile views | `read kudo_cards ...` or `read my_stats ...` with `Could not find the table` |
| seed contents | `count rows of profiles` or `read id, sender_id ... from kudos` with the table message |
| table constraints | `insert a test kudos row ...` or `expected SQLSTATE 23514, got: ...` |

## What the tests assert

These are the checks the tests make. The implementer must meet each one.

### Schema

Reference tables, readable by signed-in users and refused to anon:

| Table | Checked |
|---|---|
| `hashtags` | 13 rows, ids 1 to 13 in spec order, `name` without `#`. Read through `id, name`. |
| `badges` | 6 rows, ids 1 to 6 in spec order, `name` and `weight`. Weights sum to 100. |
| `special_days` | Readable by signed-in users. Contains `2025-12-20` (`toContain`). |

Activity tables, refused to clients (SQLSTATE 42501 for signed-in and anon): `kudos`, `kudo_hashtags`, `kudo_images`, `kudo_hearts`, `secret_boxes`, `prize_draw_results`, `star_level_events`. Columns the tests name: `kudos` has `id`, `sender_id`, `receiver_id`, `title`, `body_json`, `body_text`, `is_anonymous`, `anonymous_nickname`, `status` (`published` or `hidden`), `created_at`. `kudo_images` has `kudo_id`, `position`, `storage_path`. `kudo_hearts` has `kudo_id`, `user_id`, `credit`. `secret_boxes` has `id`, `owner_id`, `status`, `badge_id`, `opened_at`. `star_level_events` has `profile_id`, `star_level`, `reached_at`. `prize_draw_results` has `profile_id`, `description`, `awarded_at`.

Constraints, each checked by one service-role insert that must fail with the stated SQLSTATE:
- `kudos` with sender equal to receiver: 23514.
- `kudo_hearts` with credit 0 or 3: 23514.
- `kudo_images` with position 5: 23514.
- `kudo_images` with a second row at position 0 for one kudos: 23505.
- `star_level_events` with a second level-1 row for one profile: 23505.

The service role must hold select, insert, update and delete on the tables the tests write through, and execute on `heart_credit_owner`. Minimum list from the tests:
- Insert and delete: `kudos`, `kudo_hearts`, `kudo_images`, `kudo_hashtags`, `star_level_events`, `special_days`.
- Update: `secret_boxes`.
- Select: all activity tables, `hashtags`, `badges`, `special_days`, `profiles`.
- Execute: `heart_credit_owner`, and `pick_badge` (the box tests call it through the service role).

### Views

| View | Checked |
|---|---|
| `kudo_cards` | Published kudos for everyone, hidden kudos for their sender only. Columns the tests read: `id`, `sender_id`, `sender_name`, `sender_avatar_path`, `sender_department_code`, `receiver_department_code`, `anonymous_nickname`, `is_anonymous`, `hashtag_ids`, `heart_count`, `hearted_by_viewer`, `created_at`. For an anonymous kudos, the four sender columns are null for every viewer except the sender, and no field carries the sender's id or name. A filter on `sender_id` returns no anonymous kudos to another user. |
| `my_stats` | Columns `kudos_received`, `kudos_sent`, `hearts_received`, `boxes_opened`, `boxes_unopened`. Counts published kudos only. `hearts_received` is the credit sum on the kudos the account sent, because the heart credit owner is the sender. |
| `my_badges` | `badge_name`, one row per opened box of the caller. |
| `profile_stars` | `profile_id`, `star_level`, `received_count`. One row per profile, 40 in all. `received_count` counts published kudos only, so hidden kudos do not count. |
| `spotlight_receivers` | `kudo_id`, one row per published kudos, anonymous ones included, hidden ones absent. No row carries a sender id of an anonymous kudos. |
| `latest_prize_recipients` | `profile_id`, `description`, `awarded_at`. The ten newest, newest first. |
| `latest_star_level_changes` | `profile_id`, `star_level`, `reached_at`. The ten newest, newest first. |

All seven views refuse anon with 42501 and serve a signed-in user. Client writes to the views must fail with some error that is not a missing-object answer (PGRST205 or 42P01). The test does not require 42501 here, because PostgreSQL refuses a write to a view it cannot update (joins, aggregates) before any grant is checked, and PostgREST may report that with its own code. A leaked write grant still shows up, because the update and delete probes match no row and would return no error. The base tables never accept a write from a client.

The view write probes use only columns the view tests already read: `kudo_cards.is_anonymous` and `id`, `my_stats.kudos_received`, `my_badges.badge_name`, `profile_stars.profile_id` and `star_level`, `spotlight_receivers.kudo_id`, `latest_prize_recipients.profile_id`, `latest_star_level_changes.profile_id` and `star_level`.

### Functions

| Function | Asserted |
|---|---|
| `send_kudo` | Eight parameters: `receiver`, `title`, `body_json`, `body_text`, `hashtag_ids`, `image_paths`, `is_anonymous`, `nickname`. Returns the new kudos id (a uuid). Refuses with the named errors below and changes no row in `kudos`, `kudo_hashtags`, `kudo_images` or `star_level_events`. |
| `toggle_heart` | `(kudo)`. Returns a row with `hearted` (boolean) and `heart_count`. Raises `cannot_heart_own_kudo` for the sender of any kudos, anonymous or not. Raises `kudo_unavailable` for a hidden kudos and for a kudos that does not exist. |
| `heart_credit_owner` | `(kudo)`. Returns the sender id, also for an anonymous kudos. Executable by the service role, refused to anon and to signed-in users. |
| `open_secret_box` | `()`. Returns `badge_name` and `boxes_left`. Stores the box as opened, with a badge id and an open time. Raises `no_unopened_box` when the caller has none. |
| `pick_badge` | `(roll)`. Called through the service role. Returns the badge name or the badge id (see open question 1). Refused to anon and to signed-in users. |

Named errors, each raised with the message equal to the name: `recipient_required`, `unknown_recipient`, `cannot_send_to_self`, `body_required`, `body_too_long`, `title_too_long`, `nickname_too_long`, `hashtag_required`, `too_many_hashtags`, `unknown_hashtag`, `too_many_images`, `image_path_not_owned`, `cannot_heart_own_kudo`, `kudo_unavailable`, `no_unopened_box`. The tests compare `error.message` only. The SQLSTATE of these errors is not checked.

Limits asserted by `send_kudo`: body accepted at exactly 5000 characters and refused at 5001. Title accepted at 100 and refused at 101. A nickname of 50 characters accepted and 51 refused, on an anonymous kudos. One to five hashtags. At most five images. An image path outside the caller's folder is refused.

Client execute rights: the anon role holds no execute on `send_kudo`, `toggle_heart`, `open_secret_box`, `pick_badge` or `heart_credit_owner`. A signed-in user holds execute on the first three only. Refusals are SQLSTATE 42501.

Star levels: a level-1 row appears when the tenth published kudos arrives, and no second level-1 row appears for the eleventh. A level-2 row appears when the twentieth arrives, and a level-3 row when the fiftieth arrives. The 20 and 50 tests check that exactly one row of the new level exists after the send. They do not check whether lower levels are back-filled.

Heart credit: 1 on an ordinary day, 2 when `special_days` lists today in Ho Chi Minh time. Removing the heart takes back the credit stored on that row, even if the special day has since been removed. Two toggles sent at the same time from one user alternate: over three rounds of four simultaneous calls, two calls heart and two remove, and no heart remains.

Box race: over three rounds of six simultaneous `open_secret_box` calls on an account with one box, exactly one succeeds and five return `no_unopened_box`, and no unopened box remains.

`pick_badge` bands: rolls 0 and 29.999 give Stay Gold, 30 and 54.999 Flow to Horizon, 55 and 64.999 Beyond the Boundary, 65 and 69.999 Root Further, 70 and 89.999 Touch of Light, 90 and 99.999 Revival. Each result is checked as a name or an id.

### Storage

Bucket `kudo-images` (asserted, bucket listed through the service role):
- Private (`public` is false).
- `file_size_limit` is 5,000,000 or 5,242,880 (open question 4).
- Allowed types are `image/png`, `image/jpeg` and `image/webp`, and nothing else.

Object rules (asserted through the storage API):
- A signed-in user uploads into `{own user id}/...` and reads the file back. The anon client cannot read it.
- Upload into another user's folder is refused with HTTP 403, after the same user's own upload succeeds.
- Upload by anon is refused with HTTP 403, after a signed-in upload succeeds.
- A `text/plain` file is refused with HTTP 415.
- A file of 5,242,881 bytes is refused with HTTP 413.
- A file of 4,000,000 bytes is accepted.
- A signed-in user reads an object another user uploaded.
- A signed-in user cannot overwrite another user's object (HTTP 403 expected) and cannot delete it (the remove returns no object, and the object keeps its bytes).

Refusal codes 403, 413 and 415 are assumptions from the storage API (see the assumptions list).

### Seed

The seed must produce these facts. Accounts are numbered 1 to 40 with the ids of `tests/fixtures/synthetic-accounts.ts`. The department of account `n` is `DEPT-` plus `((n - 1) mod 8) + 1`, as in `scripts/lib/build-synthetic-accounts.mjs`.

Totals, asserted: 40 profiles. 160 published kudos (exact). 2 hidden kudos. 3 anonymous published kudos, one with a nickname. Three kudos with five images, 15 image rows in all, and no kudos with more than five. Every published kudos has one to five hashtags. 12 star-level rows. 12 prize rows. 6 secret boxes. Two credit-2 heart rows, on `topFirst` and `topThird`. The special day `2025-12-20` is listed.

Published kudos received per account, all others 0: account 1 gets 50, account 2 gets 20, account 3 gets 14, accounts 6 to 11 get 10 each, account 12 gets 3, account 13 gets 2, account 14 gets 1, account 15 gets 1, account 37 gets 9. The sum is 160.

Star levels follow the received counts at 10, 20 and 50. Account 1 has levels 1, 2 and 3. Account 2 has levels 1 and 2. Accounts 3 and 6 to 11 have level 1. The ten newest star changes and the ten newest prize rows are pinned in the fixtures.

Boxes: account 1 has 3 unopened and 2 opened (badges Stay Gold and Touch of Light). Account 5 has one unopened box. Account 39 has none.

Stats, asserted for accounts 1, 3 and 39: account 1 has 50 received, 12 sent, 32 hearts received, 2 boxes opened and 3 unopened. Account 3 has 14 received, 4 sent, 3 hearts received and no boxes. Account 39 has one row of zeros.

Named kudos (fixed ids `00000000-0000-4000-9000-` plus the number padded to 12 digits, numbers 1 to 16). The seed test asserts id, sender, receiver, status and anonymity for each. The heart count per kudos is asserted, and no one hearts their own kudos.

| No. | Name | Sender to receiver | Status | Hearts | Hashtags | Notes |
|---|---|---|---|---|---|---|
| 1 | topFirst | 1 to 6 | published | 9, one with credit 2 | 1, 2 | Hearted by 2, 3, 4, 5, 12, 13, 14, 15, 16 |
| 2 | topSecond | 1 to 7 | published | 8 | 3 | |
| 3 | topThird | 1 to 8 | published | 7, one with credit 2 | 4, 6 | |
| 4 | topFourth | 1 to 9 | published | 6 | 7 | |
| 5 | tieOlder | 4 to 10 | published | 5 | 8 | Created 2025-12-05 |
| 6 | tieNewer | 4 to 11 | published | 5 | 1, 2 | Created 2025-12-18 |
| 7 | anonWithNickname | 20 to 1 | published, anonymous | 0 | 9 | Nickname `Synthetic nick` |
| 8 | anonPlain | 21 to 6 | published, anonymous | 0 | 10 | No nickname |
| 9 | anonPlainSecond | 22 to 3 | published, anonymous | 0 | 7 | No nickname |
| 10 | longBodyOne | 23 to 12 | published, 5 images | 0 | 11, 12 | Body over 5 lines |
| 11 | longBodyTwo | 24 to 13 | published, 5 images | 0 | 11 | Body over 5 lines |
| 12 | longBodyThree | 25 to 14 | published, 5 images | 0 | 12 | Body over 5 lines |
| 13 | pairOne | 26 to 3 | published | 0 | 5, 1 | Pair with pairTwo |
| 14 | pairTwo | 27 to 11 | published | 0 | 5 | Pair with pairOne |
| 15 | hiddenMostHearts | 20 to 12 | hidden | 11 | 2 | Most hearts of all, never shown to others |
| 16 | hiddenPlain | 11 to 13 | hidden | 0 | 3 | |

Derived facts, asserted through the views:
- Highlight order (five most hearted published kudos, newer first on a tie): topFirst, topSecond, topThird, topFourth, tieNewer. tieOlder is the sixth.
- Hashtag 5 with department `DEPT-03` matches exactly pairOne and pairTwo.
- Hashtag 13 with department `DEPT-08` matches nothing.
- Hidden kudos do not count in `profile_stars` for receivers 12 and 13. Each of them receives published kudos as well as one hidden one, so a count that includes hidden kudos fails.

Account 3 sends four kudos and receives 14. Account 5 gives a heart on `topFirst` and owns one unopened box. Account 39 has no kudos sent or received, no hearts, no boxes, no prize and no star row.

Prize rows: account `n` for `n` from 1 to 12, awarded on December `n` at 10:00 Ho Chi Minh time. The newest ten are accounts 12 down to 3.

Boxes: `00000000-0000-4000-a000-` plus the number padded to 12 digits. Numbers 1 to 3 belong to account 1 and are unopened. Numbers 4 and 5 belong to account 1 and are opened (badges 1 and 5). Number 6 belongs to account 5 and is unopened.

Generic kudos (numbers 17 to 162, ids in the same pattern) fill the rest of the totals. Their text, dates in December 2025 and receivers are the seed's choice, provided the facts above hold.

## What the tests do not assert

These values appear in the fixtures or in older notes, but no test checks them. The implementer may choose them, and the seed must still satisfy the asserted facts.

- Column names beyond those listed above. Examples: `image_paths` and `receiver_avatar_path` on `kudo_cards`, `body_json` on views, `received_count` naming on `profile_stars` beyond the test's own select.
- The sender of the credit-2 heart on `topFirst`. The fixture says account 16, but the test checks only that the credit-2 rows sit on `topFirst` and `topThird`.
- The creation dates of the named kudos, except the tie. The highlight order test checks the tie, and no other date is pinned.
- The hashtags of `topSecond` through `topFourth`, `tieOlder`, the anonymous kudos, the long-body kudos and the hidden ones. They are seed facts only.
- Which heart rows of the named kudos belong to which accounts, beyond `topFirst`'s heart list (`heartedBy`), which is asserted to be a subset.
- Heart dates. The special-day test does not read them.
- The statistical spread of `random()`, as the plan says.

## Access to view rows: assumptions

The tests rely on these behaviours. Each is recorded here as an assumption, not as a confirmed fact.
- PostgREST answers SQLSTATE 42501 for a call or read the role has no grant for, on functions, tables and views. A missing function answers PGRST202 and a missing table PGRST205. If the stack answers PGRST202 for a function the anon role may not execute, the refusal test would need a service-role call that proves the function exists.
- `my_stats` returns one row of zeros for an account with no activity. A `group by` view would return no row. The heart helper treats a missing row as zero, and the no-activity test asserts the single zero row.
- An error object from `raise exception 'name'` carries the name as `message`.
- Anon's refusal on the reference tables is inferred from the signed-in read being allowed. It is not stated by the plan.
- Time-zone faults only show at certain hours. An implementation that uses the UTC date instead of the Ho Chi Minh date passes the special-day tests between 07:00 and 24:00 Ho Chi Minh time and fails between 00:00 and 07:00. The tests do not prove the zone on their own.

## Reference data

Hashtags, in id order: Toàn diện, Giỏi chuyên môn, Hiệu suất cao, Truyền cảm hứng, Cống hiến, Aim High, Be Agile, Wasshoi, Hướng mục tiêu, Hướng khách hàng, Chuẩn quy trình, Giải pháp sáng tạo, Quản lý xuất sắc.

Badges, in id order with weights: Stay Gold 30, Flow to Horizon 25, Beyond the Boundary 10, Root Further 5, Touch of Light 20, Revival 10.

Roll boundaries tested for `pick_badge`: 0, 29.999, 30, 54.999, 55, 64.999, 65, 69.999, 70, 89.999, 90, 99.999. A value of exactly 30 means Flow to Horizon, so a `<=` in the wrong place fails the test.

## Open questions before implementation

The planner or product owner answers these. Until then, the implementer should follow the tests as written, and must not treat the answer as settled.

1. Return type of `pick_badge`: badge name or badge id. The tests accept either. A wrong band still fails.
2. Execute rights on `pick_badge` and `heart_credit_owner` for clients. The plan's Access paragraph gives clients three functions, so the tests refuse these two to every client role. Confirm that reading.
3. Anonymous kudos and image paths. Storage paths start with the uploader's id. An anonymous kudos with an image therefore reveals its sender through `image_paths` on `kudo_cards`. No test covers this, because the plan does not say whether anonymous kudos may carry images. Decide before the implementer freezes `image_paths`.
4. Size limit: 5 MB as decimal (5,000,000) or binary (5,242,880). The tests accept a 4,000,000 byte file and refuse a 5,242,881 byte file, which agree under both readings, and accept either limit.
5. Cap of ten on the sidebar lists. The tests ask for ten rows with `.limit(10)`. Whether the views cap themselves is open. The tests pass either way.
6. Return shape of `toggle_heart` and `open_secret_box`: a set (`returns table`) or a single object (OUT parameters). The tests accept both.
7. Seed band arithmetic. The plan asks for one account at 50 or more, one at 20 to 49, one at 10 to 19, and 12 star rows. One account per band gives at most six star rows, because an account holds at most three. The fixture therefore puts seven accounts in the 10 to 19 band, and the seed test pins that choice. The fixture also pins exactly 160 published kudos, where the plan says about 160. Planner to confirm both.
8. Special days: the plan says "seeded synthetic dates" in the plural, and the seed test checks that `2025-12-20` is listed, not that it is the only day.
9. `my_stats` for an account with no activity: one row of zeros, or no row. The no-activity test assumes one row of zeros.
10. A sender's own hidden kudos in `my_stats`: not pinned by any test. The plan is silent.
11. Star rows at 20 and 50: whether a send back-fills the lower levels when it crosses a threshold. The tests check only that the new level has one row.
12. Whitespace-only bodies: whether they count as empty. The plan does not say, so the tests do not check them.
13. Storage update and delete by a non-owner: the tests expect HTTP 403 for an overwrite and an empty result for a delete. The plan says only "write only under the uploader's own folder".

## Test accounts and cleanup

The tests use these accounts, besides the seeded ones named above: account 30 as writer and account 31 as the other user of the send and heart tests, account 32 as a receiver in the constraint tests, and account 38 as a plain receiver with no pinned numbers.

Every test that writes starts from a snapshot of the kudos, star-level, special-day and box state and restores it afterwards. Tests create kudos through `send_kudo` or through a service-role insert with a random id. The restore removes new kudos with their tags, images and hearts, any new star-level row, any new special day, and puts each changed box back to its snapshot values. Two files hold no snapshot at all: `kudos-access` and `kudos-function-and-view-access`. Their write probes use an absent key, and a leaked grant cannot change seeded state, so they need no restore. `kudos-seed-contents` only reads. `kudos-board-views` and `kudos-profile-views` snapshot anyway, which costs little and guards against a test that writes by mistake. The storage test removes its own objects. A missing table at snapshot time is skipped at restore time. Any other snapshot read error stops the test.

Tests do not depend on order across files. Files run one at a time (`fileParallelism` is off).

Concurrency: the box test repeats the six-way open three times and restores the box between rounds. The heart test repeats the four-way toggle three times. One round can pass by chance, so repeated rounds make a missing lock more likely to show.

## Not covered, and why

- Hidden kudos are not counted for their receiver in `my_stats`, beyond the `profile_stars` count for receivers 12 and 13. The receiver of a hidden kudos would need a fourth sign-in.
- Image paths against anonymity: open question 3. Not tested until decided.
- Whitespace-only bodies: open question 12.
- The statistical spread of `random()`, as the plan says.
- UI, server actions and the seed script's own unit tests belong to other phases.
- The two-reset comparison of AC-K-09 (see the manual step below).

## Manual step and concerns

The two-reset comparison of AC-K-09 is manual. Run `pnpm db:reset` twice, and compare row counts and fixture ids between the two resets. The seed test checks the fixed ids and totals inside one run only.

A run killed in the middle of a test leaves kudos, boxes, star rows or a special day behind until `pnpm db:reset`. The next snapshot then adopts them as the seeded state.

Concerns for the implementer and the runner:
- The sign-in budget is 25 per run against a limit of 30 per five minutes. Do not add a sign-in to a file without removing one elsewhere.
- `heart_credit_owner` and `pick_badge` are called through the service role. If execute is revoked from `service_role`, those tests fail for a reason that is not the rule under test.
- The seeded star-level rows, prize rows and boxes have no ids of their own. The tests identify them by key.
- The plan's file list (phase file, line 80) names files the tests do not use, such as `kudos-views.db.test.ts`. The plan file is outside the test author's ownership, so the orchestrator must update it.

## Implementation of 2026-12-30 (written, not run)

The verifier observed the failing run: 29 identity tests passed and 128 Kudos tests failed on missing objects. The implementation was written after that and nobody has run it. The rules it follows are in `docs/kudos-database-rules.md`.

Where the tests accept two answers, the implementation gives these: the bucket limit is 5,242,880 bytes; `pick_badge` returns the badge id; `toggle_heart` and `open_secret_box` return a one-row set; the two sidebar views cap themselves at ten rows.

An anonymous kudos with images is refused with `anonymous_images_not_supported`. This is a provisional default, not approved product behaviour.

One test file was added after the review of the implementation, `tests/db/kudos-internal-view-and-image-file-names.db.test.ts` (5 tests). It holds the internal view `kudo_heart_credit_owners` closed to clients and has `send_kudo` and the table refuse an image file named `.` or `..`. It makes one sign-in, so a full database run now makes about 26 of the 30 allowed in five minutes. The margin is four, and the note above about adding sign-ins applies more strictly from here.

The seed has unit tests that need no database: `scripts/lib/build-synthetic-kudos.test.mjs`, `scripts/lib/synthetic-image-files.test.mjs` and `scripts/seed-synthetic-kudos.test.mjs`.

Commands, with the local stack up, in this order:

| # | Command | Expected, not yet observed |
|---|---|---|
| 1 | `pnpm db:reset` | exit 0; the seed prints its counts: 162 kudos, 15 images |
| 2 | `pnpm db:reset` | exit 0 with the same counts and ids (AC-K-09) |
| 3 | `pnpm db:seed` | exit 0, same counts, on the database as it is |
| 4 | `pnpm db:types` | exit 0; `src/lib/supabase/database-types.ts` gains the Kudos tables, views and functions |
| 5 | `pnpm typecheck` | exit 0 |
| 6 | `pnpm lint` | exit 0 |
| 7 | `pnpm test` | exit 0 |
| 8 | `pnpm test:db` | exit 0; the identity tests and every Kudos test pass |
| 9 | `pnpm test:coverage` | exit 0 |
| 10 | `pnpm build` | exit 0 |

One file at a time, for a failure: `pnpm test:db tests/db/send-kudo.db.test.ts`.

If command 1 stops in `20261230150600_kudos_access_and_storage.sql` with a missing relation or an ownership error on `storage.objects`, the bucket and its rules have to move to a step that runs after the storage service is up. Report the message as it is.

Leave five minutes between `pnpm test:db` and a full browser run.
