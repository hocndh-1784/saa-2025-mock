# Kudos board and compose modal: acceptance tests written before the UI

Update of 2026-12-31: both screens are now written, and the compose modal has not been run. The sections below describe the state before the implementation and are kept as the record of the failing run. For the passing run use the commands under "Commands for the failing run" on a fresh reset, with the default timeouts. Expected: typecheck and lint exit 0, 907 unit tests pass, 240 browser tests pass. The prelaunch browser run (11 tests) should be repeated too, because the signed-in layout and `next.config.ts` changed. Decisions D-170 to D-177 hold the deviations: no Tiptap, a 6 MB body limit for every server action, signed picture addresses for one hour on a bucket every signed-in user can read, and a simplified Spotlight.

Written on 2026-12-30 for Phase 11 (the Sun* Kudos board at `/kudos`) and Phase 12 (the "Viết Kudo" compose modal). Nothing in this document was run by its authors: no test, typecheck, lint or build. Every count below is an expectation for the verifier to confirm or correct in `docs/verification-status.md`. No production behaviour exists yet for either phase, and both stay pending.

The decisions behind these tests are D-157 to D-169 in the plan's `clarifications.md`. The three author reports and the ledger are in the plan's `reports/` folder: `tester-261230-phase-11-kudos-board-red.md`, `tester-261230-phase-12-kudo-compose-red.md` and `tester-261230-phase-11-12-coming-soon-ledger.md`.

## What was written

Phase 11, board. Screens `MaZUn5xHXZ`, `JWpsISMAaM`, `WXK5AYB_rG`, `Bf5XiTE7AO`, `7zur22HAsh`.

| Kind | Files | Tests |
|---|---|---|
| Browser specs | `tests/e2e/kudos-board-{banner-and-shell,highlight,filters,all-kudos,spotlight-and-sidebar,heart,stored-rows}.spec.ts` | 39 |
| Browser support | `tests/e2e/support/kudos-board-{locators,steps,own-rows,seed-facts}.ts` | |
| Component tests | seven `*.test.tsx` files under `src/components/kudos/{card,filters,board,sidebar}/` | 25 |

Phase 12, compose. Screens `ihQ26W78P2`, `OyDLDuSGEa`, `p9zO-c4a4x`.

| Kind | Files | Tests |
|---|---|---|
| Browser specs | `tests/e2e/kudo-compose-{open-close,recipient,hashtags,editor,link-dialog,images,submit,after-send}.spec.ts` | 30 |
| Browser support | `tests/e2e/support/kudo-compose-{locators,form-steps,database,server-action-requests,stored-body-parts,png}.ts` | |
| Component tests | six `*.test.tsx` files under `src/components/kudos/{compose,hashtag-list,link-dialog}/` | 25 |

Shared by both: `tests/e2e/support/local-service-role-client.ts`, a service-role client for the Node side of a browser test that refuses every address but the local stack on port 54321.

Twelve stubs under `src/components/kudos/` return null, so a component test fails on what is rendered and not on an import (D-163). They are the only new files outside the tests. No page, route, layout, message file, config, migration, seed or dependency was changed, and Tiptap is not installed.

## Earlier tests that were changed

Four destinations stop being "coming soon", so the earlier tests that said so were changed, and only those. `sun-kudos`, `about-kudos` and `kudos-block-detail` lead to `/kudos` from Phase 11. `write-kudos` opens the compose modal from Phase 12. The ledger lists every site with the old and the new assertion.

| File | Change |
|---|---|
| `src/lib/navigation/destination-table.test.ts` | Three keys expect `{ kind: "route", href: "/kudos" }`. `write-kudos` has its own test, named with "Phase 12", expecting `{ kind: "modal", name: "compose" }`. The five other keys keep "coming soon". Still 13 tests. |
| `tests/e2e/app-shell.spec.ts` | Header and footer "Sun* Kudos" expect the board (`@phase-11`). "Viết KUDOS" on the homepage and on the awards page expects the modal (`@phase-12`). "Tiêu chuẩn chung" and "Thể lệ" keep "coming soon". Two toast checks that used "Sun* Kudos" as their trigger now click the bell. Two tests more than before. |
| `tests/e2e/awards.spec.ts`, `tests/e2e/homepage.spec.ts` | "Chi tiết" in the Kudos block (twice) and "ABOUT KUDOS" expect the board (`@phase-11`). |
| `tests/e2e/milestone-1-journey.spec.ts`, `milestone-1-keyboard-journey.spec.ts` | Each Sun* Kudos step expects the board and goes back, so the later steps keep their meaning. Both carry `@phase-11`. The "Viết KUDOS" step of the mouse journey moved to `app-shell.spec.ts`. |
| `tests/e2e/support/shell-locators.ts`, `milestone-journey-steps.ts` | Three helpers added. Existing exports are unchanged. |

Not asserted any more: that the floating button is visible again after "Viết KUDOS". No criterion says what the menu does while the modal is open.

## Commands for the failing run

The browser run needs what the earlier browser runs need: `AUTH_MODE=demo`, the local Supabase stack, a fresh seed, and `EVENT_START_AT` missing or in the past with the prelaunch gate off. The sign-in limit is 30 per five minutes, so wait five minutes between two commands that sign in.

```
pnpm db:reset
pnpm typecheck
pnpm lint
pnpm test
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e --workers 2
```

Narrower runs, when one part needs a second look:

```
pnpm test src/components/kudos src/lib/navigation/destination-table.test.ts
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e --grep "@phase-11" --workers 2
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e --grep "@phase-12" --workers 2
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e --grep-invert "@phase-1[12]" --workers 2
```

The database run (`pnpm test:db`) and the prelaunch run are not part of this step: no database test, migration, seed or gate file changed.

## What the failing run should look like

`pnpm typecheck` and `pnpm lint` should exit 0. A non-zero exit there is a defect in the new files and not the expected failure. Four read-only reviews read the files, the last one only for compile, lint and import errors, and found none. They ran nothing, so a first compile may still find something.

`pnpm test` should exit 1.

| Part | Tests | Pass | Fail |
|---|---|---|---|
| Unit tests that existed before, without the destination table | 844 | 844 | 0 |
| `destination-table.test.ts` | 13 | 9 | 4 (3 until Phase 11, 1 until Phase 12) |
| Board component tests | 25 | 0 | 25 |
| Compose component tests | 25 | 0 | 25 |
| Total | 907 | 853 | 54 |

Each component test should fail on an `expect`, because its stub renders nothing. A failure on an import, a missing symbol or a type is a defect.

The browser run should exit 1.

| Part | Tests | Pass | Fail |
|---|---|---|---|
| Earlier specs, untouched tests | 162 | 162 | 0 |
| Earlier specs, changed tests tagged `@phase-11` | 7 | 0 | 7 |
| Earlier specs, changed tests tagged `@phase-12` | 2 | 0 | 2 |
| Board specs, `@phase-11` | 39 | 0 | 39 |
| Compose specs, `@phase-12` | 30 | 0 | 30 |
| Total | 240 | 162 | 78 |

Where each group should fail, within the five-second assertion timeout:

- The board specs fail on the level-1 heading "Hệ thống ghi nhận lời cảm ơn" in `main`, in `openBoardAs` (`tests/e2e/support/kudos-board-steps.ts`). `/kudos` answers 404 today. Five of them write a row first and remove it afterwards.
- The compose specs fail on "the compose modal opens (KC-1)" in `openComposeModal`, after the floating button and "Viết KUDOS" were found. `kudo-compose-after-send.spec.ts` fails on the board heading while Phase 11 is not built.
- The changed earlier tests fail in `expectArrivalOnKudosBoard` on the address, or in `expectComposeModalOpen` on the dialog. The two journeys fail at their first Sun* Kudos step, after their sign-in.

A failure in a `beforeAll` of a spec that writes rows means the local stack or its service-role key is missing. That is a setup failure and no valid failing run.

With `--grep "@phase-11"` the run should show 46 failed. With `--grep "@phase-12"` it should show 32 failed. With `--grep-invert "@phase-1[12]"` it should show 162 passed.

## Gate of each phase, later

Phase 11 passes when `pnpm test:e2e --grep-invert "@phase-12" --workers 2` shows 208 passed, and the unit run shows only the 26 Phase 12 failures (25 compose component tests and the "Phase 12" test of the destination table). Phase 12 passes when the whole browser run and the whole unit run pass.

## Accounts, rows and sign-ins

Read-only board tests view as account 1. Board tests that change data view as account 29 and work on rows written with the service role from accounts 30 and 31 to account 28. Compose tests send as accounts 33 and 35 to accounts 34 and 36. Every row a test writes or sends carries "Synthetic e2e" in its text and is removed by that test. A board row left by a stopped run is swept after fifteen minutes by the next run; `pnpm db:reset` removes everything.

Three accounts sign in that did not before (29, 33, 35). Two workers can each sign the same account in before a stored session exists, so the estimate for a whole browser run is 22 to 25 sign-ins of the 30 allowed. That figure is not observed.

Read-only tests hold while the others write: the Spotlight total is compared with a live count, counters of a sending account are compared before and after, and "first in All Kudos" means no seeded card is ahead of the new one.

## Tests asked for by name

- Double submission: `kudo-compose-submit.spec.ts` holds the send request, clicks "Gửi" again, releases, waits for the page to settle and requires one send request and one stored row. This is the guard of the screen only. The server has no replay protection, so a second call of the action stores a second kudos (D-156 item 1).
- Five images: `kudo-compose-images.spec.ts` attaches five generated PNG files, sends as a named sender and requires five paths in the database row, all under the sender's id, each present in the bucket with its byte size. A sixth cannot be added.
- Full-size image: the same spec uploads a valid PNG of 5,240,000 bytes through the upload server action and requires the whole file in the bucket. The framework limit for a server action body is 1 MB by default, so this test stays failing until `experimental.serverActions.bodySizeLimit` in `next.config.ts` admits a full-size image, or another transport is chosen and the test changed with it (D-154, D-165). A file above 5,242,880 bytes and a file named `.png` whose bytes are no image are refused with their messages.
- Anonymous with an image: nothing is stored, the modal keeps its content and the message of `anonymous_images_not_supported` shows. This default fails closed and is provisional, not approved product behaviour (D-112, D-164).
- Stored hostile body: `kudos-board-stored-rows.spec.ts` writes a row with script-like text and a `javascript:` link mark past the app's validation and requires that nothing runs and no unsafe link is made.

## What these tests do not show

They describe what the screen, its server actions and the renderer do. They do not show that the application is secure for production, and no test title says so.

- A signed-in user can call the `send_kudo` database function and the storage API directly and skip the app's body, size and type checks. The hostile-body test proves the renderer, not the validation.
- Any signed-in user can read the private image bucket, including the images of a kudos hidden later (D-124). The hidden-kudos tests cover lists and totals only.
- There is no upload quota. A picture attached and then dropped may stay in the bucket.
- The twelve open items of D-156 stay open.

Left untested on purpose, with the reasons in D-168 and in the author reports: KB-8 and KC-11 (proven in the database and action tests), KB-21, the Spotlight tooltip and loading state, the compose modal opened from the rules modal, English and narrow layouts of the compose modal, JPEG and WebP uploads in the browser, and the line counts of the body cut on cards.

## Decisions the implementation has to take

- The body size limit of server actions (above).
- How a thumbnail of a private image reaches the page. The tests only ask that the browser decodes it.
- The attributes the editor stores. The server stores the value its parser rebuilt and refuses any other key, so the editor test passes only when a send with every format applied succeeds (D-156 item 12, D-166).
- A third kind of destination, `{ kind: "modal", name: "compose" }`, in `destination-table.ts` and `NavEntry`.
- The test-side contracts (roles, names, `aria-*`, the stub props) in the two locator files and the author reports. Each can be changed together with its test, with a note.
