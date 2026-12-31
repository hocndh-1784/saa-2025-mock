# Kudos data layer and prelaunch gate: test contracts

This page lists the tests written for Phase 10 before any implementation, what they fix, and how to run them. The database rules underneath are in `docs/kudos-database-rules.md`.

Status on 2026-12-30: tests and contract skeletons are written. Nobody has run them. Every count here is counted from the files, and every "expected" is a prediction until the verifier records a run in `docs/verification-status.md`.

All data is synthetic and every address is `127.0.0.1`.

## What a skeleton is

Each module the tests import exists already, with its final exported names and types. Its body returns a neutral value (for example `{ ok: false, error: "unexpected" }`, `null` or an empty list), does no I/O and never throws. The first line of the file reads `// Contract only. The body is written in the implementation step.` The tests therefore fail on their own assertions, and none fails because of an import.

Not written yet, on purpose: the `"use server"` wrappers, the four `index.ts` files, `src/app/api/event-start/route.ts`, the countdown page, any migration and any message key.

## Files and counts

| Area | Test files | Tests | Written to fail today | Pass today |
|---|---|---|---|---|
| Pure rules | 12 under `src/features/kudos/`, `src/features/sunners/`, `src/features/spotlight/` | 156 | 156 | 0 |
| Rich text | 12 under `src/features/kudos/rich-text/` | 174 | 173 | 1 |
| Prelaunch, unit | `src/features/prelaunch/*.test.ts`, `src/proxy-prelaunch-gate.test.ts` | 92 | 89 | 3 |
| Queries and actions, unit | 8 under `src/features/kudos/`, `src/features/secret-box/`, `src/lib/supabase/` | 71 | 70 | 1 |
| Queries and actions, database | `tests/db/kudos-data-layer.db.test.ts` with 14 case modules in `tests/db/data-layer/` | 132 | 132 | 0 |
| Prelaunch, browser | `tests/e2e-prelaunch/prelaunch-gate.spec.ts` | 11 | 7 | 4 |

The tests that pass today are guards and are meant to stay green:

- the check that the renderer source holds no raw HTML insertion;
- the check that no file under `src/` outside `src/lib/env/` names the service role key;
- in the proxy test: a signed-out visit to `/` still goes to `/login` with the gate off, the control that shows a session cookie reaches the auth server with the gate off, and the static asset matcher;
- in the browser: a placeholder image is served, and three requests with a Host that is not loopback get 400.

## Contracts the tests fix

Sending a kudos takes `receiverId`, `title`, `body`, `hashtagIds`, `imagePaths`, `isAnonymous` and `nickname`. Any other key, or a value of the wrong shape, gives `invalid_input` before the database is asked. The sender is always the user the auth server confirms. The stored plain text comes from the body on the server.

Queries and actions answer `{ ok: true, data }` or `{ ok: false, error }`. The error is one of eight action codes (`not_signed_in`, `profile_required`, `invalid_input`, `kudo_unavailable`, `cannot_heart_own_kudo`, `no_unopened_box`, `upload_failed`, `unexpected`) or one of seventeen validation codes listed in `src/features/kudos/kudo-validation-codes.ts`. An unexpected database error becomes `unexpected`, and neither its message nor its code reaches the result. Each code needs a message at `errors.<code>` or `validation.<code>` in both languages; those tests fail until the keys exist.

Feed and "my kudos" pages hold ten cards, newest first, ordered by time and then id. The cursor of one page gives the next with no card repeated or skipped, also when several kudos share a timestamp across the page boundary. A malformed or forged cursor gives `invalid_input`. Both filters combine with AND; an unknown or hostile value gives an empty page.

Highlight returns at most five published kudos by heart count, the newer first on a tie. A hidden kudos never appears there, in the feed or in the spotlight, including the viewer's own.

A card of an anonymous kudos carries the nickname or nothing, and no sender id, name, avatar, department or image path, for every viewer.

An image is judged by its leading bytes: PNG, JPEG or WebP, not empty, at most 5,242,880 bytes, with a declared type that matches. It is stored at `<caller id>/<uuid>.<ext>`; the file name from the browser is never used.

An anonymous kudos with images is refused with `anonymous_images_not_supported` and nothing is written. This is a provisional default that fails closed (decisions D-112, D-121 and D-134 in the plan), not approved product behaviour.

The rich text allows the node types `doc`, `paragraph`, `text`, `orderedList`, `listItem`, `blockquote` and `mention`, and the marks `bold`, `italic`, `strike` and `link`. Everything else is refused by the schema and dropped by the renderer. A link is http or https only. Text typed as HTML is shown as text. A body the schema refuses gives `body_not_allowed`.

The prelaunch gate is on only when `PRELAUNCH_GATE_ENABLED` is exactly `true` and `EVENT_START_AT` is a valid instant in the future. It lifts at the start instant. While it is on, every path goes to `/countdown` except `/countdown`, `/api/event-start` and static assets. The Host check stays the first thing the proxy does, and the lock is decided before the session is read. `GET /api/event-start` returns `startsAt` and `serverNow` and nothing else.

Destinations for Sun* Kudos, the profile and "write kudos" stay "coming soon"; the existing destination test already holds that.

## Commands for the person who runs the tests

Run them in this order, one at a time, with the local stack up.

| # | Command | Expected, not yet observed |
|---|---|---|
| 1 | `pnpm typecheck` | exit 0 |
| 2 | `pnpm lint` | exit 0 |
| 3 | `pnpm test` | exit 1: 488 failed, 342 passed (337 existing and 5 guards) |
| 4 | `pnpm test:db tests/db/kudos-data-layer.db.test.ts` | exit 1: 132 failed, 3 sign-ins |
| 5 | wait five minutes, then `pnpm test:db` | exit 1: 132 failed, 164 passed, 29 sign-ins |
| 6 | wait five minutes, then `NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e --workers 2` | exit 0: 169 passed, unchanged |
| 7 | `NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm exec playwright test --config playwright.prelaunch.config.ts` | exit 1: 7 failed, 4 passed |

Narrower runs for one area:

```
pnpm exec vitest run --project unit src/features/kudos/rich-text
pnpm exec vitest run --project unit src/features/prelaunch src/proxy-prelaunch-gate.test.ts
pnpm exec vitest run --project unit src/features/kudos src/features/sunners src/features/spotlight src/features/secret-box
```

What to look at in the first run:

- A failure must be an assertion. A type error, a lint error, an import error or a failure inside a hook is a fault in the tests and should be reported as found.
- Command 7 sets the gate through its own process environment and uses port 3101. It builds into the same `.next` folder as command 6, so the two must not overlap. Its results go to `test-results/prelaunch` and `playwright-report/prelaunch`, which a later run of command 6 clears.
- In `src/proxy-prelaunch-gate.test.ts` the control test, which shows that a request with a session cookie reaches the auth server while the gate is off, must pass. If it fails, the session cookie built by the test is not the shape the Supabase client reads, and the test that proves "no auth call while locked" then proves nothing.
- The database run sits at 29 of the 30 sign-ins allowed in five minutes. A second run inside five minutes fails for that reason alone.
- A database run killed half-way can leave rows or uploaded files behind until `pnpm db:reset`.

After the implementation these existing tests have to pass unchanged: `tests/e2e/auth-guard.spec.ts`, `tests/e2e/milestone-1-signed-out-page-payload.spec.ts`, `src/proxy.test.ts` and `src/features/auth/route-access-rules.test.ts`.

## Known needs of the implementation

- Signed-in clients cannot read `departments` today. The department list test stays red until a migration gives them a way.
- Search without diacritics needs a database extension or a normalized column, which is also a migration.
- Thirty-one message keys in each language.
- `PRELAUNCH_GATE_ENABLED` in `.env.example`, name only.
- The route handler of `/api/event-start` has to be rendered on each request, or the clock freezes at build time.
- `/countdown` has no page until Phase 16, so a locked site shows the not-found page there.

## Not covered

- The `"use server"` wrappers and cache revalidation. They need the Next runtime and are left to the browser tests of Phases 11 to 13.
- The browser state "gate on, start in the past". The unit tests of the proxy hold it.
- The open read of the image bucket (decision D-124).
- A comparison with the design frames.

The readings the tests chose where the plan is silent are decisions D-131 to D-143 in the plan's `clarifications.md`. Two of them wait for the product owner: anonymous kudos with images, and the shortest link URL the link dialog accepts.

## Implementation of 2026-12-30 (written, not run)

The implementation was written after the verifier had observed the failing run. Nobody ran a command while writing it, so every number in this section is a count from the files and an expectation, and the phase stays pending. The decisions are D-144 to D-156 in the plan's `clarifications.md`.

What changed against the sections above:

- The needs listed under "Known needs of the implementation" are met by the migration `20261230180000_department_read_and_sunner_search.sql` (department read, search without diacritics and without an extension), by the 31 message keys, by `PRELAUNCH_GATE_ENABLED=false` in `.env.example`, and by a route handler that awaits `connection()`.
- `/countdown` still has no page. A locked site answers 404 there until Phase 16, so the gate is not ready for use.
- No frozen test was changed. Three test files were added: `src/features/kudos/authorize-kudo-caller.test.ts` (6 tests), `src/features/kudos/rich-text/kudo-body-schema-unstorable-text.test.ts` (14) and `src/features/kudos/send-kudo-schema-unstorable-text.test.ts` (7).
- The `"use server"` wrappers and their page refresh are still without tests. They were read by a security reviewer.
- A server action body is limited to 1 MB by the framework. An image up to 5,242,880 bytes passes the upload core in the database tests, and fails through the wrapper above about 1 MB until Phase 12 decides on `experimental.serverActions.bodySizeLimit`.
- Any signed-in user may read and list the private image bucket (D-124, provisional). Nothing in this phase changes that.

Commands for the verifier, in this order and never overlapping:

| # | Command | Expected, not observed |
|---|---|---|
| 1 | `pnpm db:reset` | exit 0; applies the new migration and reseeds |
| 2 | `pnpm db:types` | exit 0; the generated types gain `search_sunners` |
| 3 | `pnpm typecheck` | exit 0 |
| 4 | `pnpm lint` | exit 0 |
| 5 | `pnpm test` | exit 0: 857 passed (830 from the failing run and 27 added) |
| 6 | `pnpm test:coverage` | changed logic at 90% line and 80% branch |
| 7 | `pnpm test:db tests/db/kudos-data-layer.db.test.ts` | exit 0: 132 passed, 3 sign-ins |
| 8 | wait five minutes, then `pnpm test:db` | exit 0: 296 passed, 29 sign-ins |
| 9 | wait five minutes, then `NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e --workers 2` | exit 0: 169 passed, unchanged |
| 10 | `NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm exec playwright test --config playwright.prelaunch.config.ts` | exit 0: 11 passed |

Before commands 5 and 9, make sure the shell does not export `PRELAUNCH_GATE_ENABLED=true` and that the local environment file does not set it: neither `src/proxy.test.ts` nor the regular browser config pins the flag, and a locked site would fail them for that reason alone.

Narrow reruns when one area fails:

```
pnpm exec vitest run --project unit src/features/kudos/rich-text
pnpm exec vitest run --project unit src/features/prelaunch src/proxy-prelaunch-gate.test.ts src/proxy.test.ts src/features/auth/route-access-rules.test.ts
pnpm exec vitest run --project unit src/features/kudos src/features/sunners src/features/spotlight src/features/secret-box src/i18n
pnpm exec playwright test tests/e2e/auth-guard.spec.ts tests/e2e/milestone-1-signed-out-page-payload.spec.ts
```

Where a first failure is most likely, since none of this was run:

- The build, which type-checks the wrappers, the route handler and the `index.ts` files.
- The second page of "my kudos", which relies on PostgREST joining two `or` parameters with AND.
- The upload of raw bytes to the storage server with a content type taken from the bytes.
- The new function on a fresh database: `normalize(..., NFD)`, the range built with `chr(768)` and `chr(879)`, and the grants.
- The 27 added tests. The 21 that cover unstorable text were written together with their fix, so their failing run on the earlier code was never seen.
