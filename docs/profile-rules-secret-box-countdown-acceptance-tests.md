# Profile, rules, secret box and countdown: acceptance tests written before the UI

Written on 2026-12-31 for Phases 13 to 16. The authors ran nothing. Every count from "What was written" on is an expectation from before the run. Observed results are in `docs/verification-status.md`. The board and the compose modal are functionally passing only: their visual review, and that of every other screen, belongs to Phase 17.

Decisions D-178 to D-186 are in the plan's `clarifications.md`. The changed earlier assertions are in the plan's `reports/tester-261231-phase-13-16-coming-soon-ledger.md`.

## Update after the implementation

The verifier observed the failing run on 2026-12-31 at 03:56 with exactly the counts below. The four screens have been written since then. Their first run at 04:56 passed everything except two regular browser tests, the 375px checks in `profile.spec.ts` and `secret-box.spec.ts` (268 of 270). The card hashtags that caused both now wrap below 1024px (D-199). The verifier ran that fix at 05:26 and observed every count in the table below. The four phases are functionally verified, and their visual review is still open. The text from "What was written" on describes the state before the implementation. Later decisions are D-187 to D-199.

The commands are the same as for the failing run. Observed by the verifier at 05:26:

| Run | Tests | Pass |
|---|---|---|
| Unit | 938 | 938 |
| Regular browser | 270 | 270 |
| Prelaunch browser | 18 | 18 |

The unit total is the 928 below plus three files written after the failing run: `my-department-query.test.ts` 4, `use-secret-box-opening.test.ts` 3 and `my-stats-panel-focus.test.tsx` 3. No failing run was observed for these ten tests. The database has no new migration; its last observed run was 296 of 296.

## What was written

| Phase | Screen | Browser tests | Component tests |
|---|---|---|---|
| 13 | `3FoIx6ALVb`, `54rekaCHG1` | `profile.spec.ts` 10, `profile-account-menu.spec.ts` 3 | `badge-collection.test.tsx` 3, `account-menu.test.tsx` 2 new and 1 changed |
| 14 | `b1Filzi9i6` | `rules-modal.spec.ts` 7 | none |
| 15 | `J3-4YFIpMM` | `secret-box.spec.ts` 9 | `secret-box-dialog.test.tsx` 7 |
| 16 | `8PJQswPZmU` | `tests/e2e-prelaunch/countdown-page.spec.ts` 7, `tests/e2e/countdown-gate-off.spec.ts` 1 | `countdown-page-client.test.tsx` 9 |

Three support files are new: `profile-page-locators.ts`, `rules-panel-locators.ts` and `secret-box-locators.ts` in `tests/e2e/support/`. Three stubs return null so that a component test fails on what is rendered: `src/components/profile/badge-collection.tsx`, `src/components/secret-box/secret-box-dialog.tsx` and `src/components/countdown/countdown-page-client.tsx`. No page, route, message file, config, migration, seed, gate file or dependency was changed.

## Commands for the failing run

The regular browser run needs `AUTH_MODE=demo`, the local Supabase stack, a fresh seed and the prelaunch gate off. Wait five minutes between two commands that sign in. Run the prelaunch command alone, because both configs build into the same `.next` folder.

```
pnpm db:reset
pnpm typecheck
pnpm lint
pnpm test
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e --workers 2
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm exec playwright test --config playwright.prelaunch.config.ts
```

Narrower runs:

```
pnpm test src/components/profile src/components/secret-box src/components/countdown src/components/shell/account-menu.test.tsx src/lib/navigation/destination-table.test.ts
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e --grep "@phase-13" --workers 2
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e --grep "@phase-14" --workers 2
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e --grep "@phase-15" --workers 2
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e --grep-invert "@phase-1[345]" --workers 2
```

The database run is not part of this step. If it is repeated after a browser run that was stopped half-way, reset first: a stopped `secret-box.spec.ts` can leave account 5 with another number of boxes.

## Expected result

`pnpm typecheck` and `pnpm lint` exit 0. A failure there is a defect of the new files.

| Unit run | Tests | Pass | Fail |
|---|---|---|---|
| Existing tests, unchanged | 904 | 904 | 0 |
| `destination-table.test.ts`, 2 changed rows | 2 | 0 | 2 |
| `account-menu.test.tsx`, 1 changed and 2 new | 3 | 0 | 3 |
| `badge-collection.test.tsx` | 3 | 0 | 3 |
| `secret-box-dialog.test.tsx` | 7 | 0 | 7 |
| `countdown-page-client.test.tsx` | 9 | 0 | 9 |
| Total | 928 | 904 | 24 |

| Regular browser run | Tests | Pass | Fail |
|---|---|---|---|
| Existing tests, unchanged | 237 | 237 | 0 |
| `app-shell.spec.ts`, 2 changed | 2 | 0 | 2 |
| `milestone-1-journey.spec.ts` | 1 | 0 | 1 |
| `profile.spec.ts` and `profile-account-menu.spec.ts` | 13 | 0 | 13 |
| `rules-modal.spec.ts` | 7 | 0 | 7 |
| `secret-box.spec.ts` | 9 | 0 | 9 |
| `countdown-gate-off.spec.ts` | 1 | 1 | 0 |
| Total | 270 | 238 | 32 |

By tag: `@phase-13` 15 fail, `@phase-14` 9 fail (the journey counts in both), `@phase-15` 9 fail. Without the three tags: 238 pass.

The prelaunch run has 18 tests: the 11 existing ones pass and the 7 new ones fail.

Where they should fail: the profile tests on the level-1 heading with the person's name, except the first two of the account menu file, which fail on the address after Enter and on the list of choices; the rules tests on "the rules panel opens (RL-1)"; the secret box tests on "the secret box modal opens (SB-1)", and the one on the profile on the heading; the countdown tests on the status 200 or on the title. An error in a hook, an import or the service-role key is a setup failure and no valid failing run.

## How the tests keep out of each other's way

- Account 1 is only read. Account 39 has no kudos and account 40 is the admin; both are new sign-ins.
- `secret-box.spec.ts` really opens boxes, on account 5 only. It sets the number of boxes with the service role before each test and restores the seed at the end. The tests of the file run in order on one worker.
- The hidden kudos test writes two hidden rows for accounts 28, 29 and 31 and removes them. A hidden row never reaches the board.
- The countdown tests answer `/api/event-start` inside the page and move the clock of the page. The gate of the server stays locked throughout.

The estimate for a whole regular run is 24 to 27 sign-ins of the 30 allowed in five minutes. It is not observed.

## What these tests do not show

- The hero badge beside the name on the profile is not asserted. It depends on the number of distinct senders, and no data function returns that (D-179).
- At zero the countdown asks for `/`, and the test answers that request itself. Whether the real gate opens at that second is covered by the gate's own unit tests, not in the browser.
- English texts of the profile, rules and secret box, placeholder artwork and the exact layout are left to the visual review in Phase 17.
- The double-click test proves the guard of the screen. The database rule against opening one box twice is SB-5, proven in Phase 9.
