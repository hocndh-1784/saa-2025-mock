# Auth, session, locale and navigation contracts

Phase 3, first written 2026-12-29 and updated 2026-12-30 when the implementation was added. The author of the code could not run any command, so nothing below is claimed as passing. The verification record is `docs/verification-status.md`.

Sources are cited by screen id and spec row only: Login `GzbNeVGJHz` rows 1.2 and 2.2.1, language menu `hUyaaugye2` A to A.2, account menu `z4sCl3_Qtk` A.2, Homepage `i87tDx10uM` B1 to B1.3.3. Criteria ids (LG, CM, HP, AW, AC-A) refer to the plan's acceptance criteria.

## How a request is handled

```
browser → src/proxy.ts
            Host is not localhost or 127.0.0.1      → 400
            prelaunch gate (Phase 10)               → redirect to /countdown while locked, or /countdown to / when open
            path is /api/event-start, or locked     → continue with no Supabase client
            Supabase client on the request cookies  → getUser() → own profiles row
            decideRouteAccess(path, signed in?)     → continue, or redirect to /login or /
        → page, server action or route handler, which checks the visitor again
```

`src/proxy.ts` is the Next.js 16 name for what used to be `middleware.ts`. It runs for every path except `_next/static`, `_next/image`, `favicon.ico` and `placeholders/`.

The prelaunch gate sits between the Host check and the session lookup. Its rules and the public `GET /api/event-start` endpoint are described in `docs/kudos-data-layer-test-contracts.md`. While the site is locked the proxy creates no Supabase client, so it neither reads nor refreshes a session.

"Signed in" has one meaning everywhere: the Supabase auth server confirmed the user through `getUser()`, and that user has a row in `profiles`. The session object read from the cookie is never used to decide who somebody is. A session without a profile row counts as signed out.

When Supabase rotates an expired session inside the proxy, `createSessionCookieCarrier` (`src/lib/supabase/refresh-session.ts`) puts the new cookies on the request that continues, on the response to the browser, and on a redirect if the guard sends one, together with the no-store headers Supabase asks for.

## Sign-in, sign-out

| Step | Where | What it does |
|---|---|---|
| Start | `startSignIn` in `src/features/auth/start-sign-in-action.ts` | Chooses the provider with `chooseSignInProvider`. Demo: redirect to `/auth/demo-provider`. Otherwise Google through `resolveGoogleSignInUrl` |
| Demo chooser | `src/app/auth/demo-provider/page.tsx` | Answers 404 unless the demo lock is open. Lists the 40 seeded addresses, "Cancel" and "Simulate failure" |
| Demo sign-in | `demoSignIn` in `src/app/auth/demo-provider/demo-sign-in-action.ts` | Checks the lock again, accepts only a seeded address, signs in with the shared password read on the server, then calls `completeSignIn` |
| Callback | `src/app/auth/callback/route.ts` | Exchanges a `code` if one is present, then calls `completeSignIn`. No other query value is read |
| Completion | `completeSignIn` in `src/features/auth/complete-sign-in.ts` | Verified user with a profile: `/`. Anything else: the session is ended in this browser and the answer is `/login?error=auth` |
| Sign-out | `signOut` in `src/features/auth/sign-out-action.ts` | Ends the session of this browser (`scope: "local"`) and redirects to `/login` |

Every redirect target is a constant in `src/features/auth/auth-paths.ts`. The one address that is built, the Google return address, is the fixed path `/auth/callback` on the loopback origin of the request.

The demo lock (`isDemoProviderEnabled`) opens only when three things hold together: `AUTH_MODE` is the literal `demo`, the Supabase URL is exactly `http://127.0.0.1:54321` or `http://localhost:54321`, and the request host is `localhost` or `127.0.0.1` with any port. The app reads `AUTH_MODE` as written, so a missing value does not open it. The browser sends the chosen address and never a password, and no role is taken from the browser at any point.

The app code under `src/` never loads the service-role key. It works with the anon key and the visitor's session, inside row level security.

The session cookies are set with `httpOnly`, so page scripts cannot read them (`src/lib/supabase/session-cookie-options.ts`). No Supabase client runs in the browser yet. A later phase that needs one has to revisit this.

The Host check alone does not keep other machines out, because a client that is not a browser can send any Host header. The `dev` and `start` scripts therefore start the server on `127.0.0.1` only, as the Playwright config already does.

## Contracts for the UI phases

| Contract | Module |
|---|---|
| `startSignIn()`, `signOut()` server actions, for `<form action>` | `src/features/auth/start-sign-in-action.ts`, `sign-out-action.ts` |
| `getCurrentProfile()` returns `{ id, fullName, avatarUrl, role }` or `null`; `requireCurrentProfile()` redirects to `/login` instead of returning `null` | `src/features/auth/get-current-profile.ts` |
| `setLocale(locale)` server action; `parseLocaleCookie`, `isLocale` | `src/lib/locale/set-locale-action.ts`, `locale-cookie.ts` |
| Messages per locale, loaded by `src/i18n/request.ts` through next-intl | `messages/vi.json`, `messages/en.json` |
| `resolveDestination(key)` | `src/lib/navigation/destination-table.ts` |
| `ComingSoonProvider`, `useComingSoon()`, `useCloseOnComingSoon(close)` | `src/lib/navigation/use-coming-soon.tsx` |
| `AppModalProvider`, `useAppModals()` | `src/features/modals/app-modal-context.tsx` |
| `computeCountdown`, `parseEventStart` | `src/lib/event/countdown-math.ts`, `event-start.ts` |
| `awardCatalog`, `resolveAwardHash` | `src/lib/awards/award-catalog.ts` |

`getCurrentProfile`, the server client and the lock reader import `server-only`, so a client component that imports them fails the build.

Neither provider is mounted in the layout yet. The app shell phase mounts them and passes the toast text from the messages.

## Provisional pages

Until 2026-12-30 `/login`, `/` and `/awards` were plain pages with a note saying they were provisional. The designed screens of Phases 4 to 7 have replaced them (see `ui-acceptance-tests.md`), and the Logout test now opens the account menu first, as the second point below said it would. The browser tests rely on these names, which are choices made here and come from no spec:

- The demo provider page shows text containing "local stand-in", one button per account named by its address, and buttons "Cancel" and "Simulate failure".
- The provisional homepage shows a button named "Logout". When the account menu of Phase 5 replaces it, the test opens the menu first.

There is no admin route. The mapped screens contain none, so the role check gets its browser test on the first real screen that differs by role (the account menu of Phase 13).

## Tests

Unit tests (`pnpm test`), 240 in total after this change: the 183 that existed at the failing run of 2026-12-30, plus 57 new ones.

| File | Tests | What it pins |
|---|---|---|
| `src/proxy.test.ts` | 6 | a host other than loopback gets 400; a signed-out visitor is redirected to `/login` on the same origin without the request's query; `/login` is let through. All signed out, so no network is used |
| `src/features/auth/trusted-app-origin.test.ts` | 14 | only a loopback host with a valid port yields an origin |
| `src/lib/supabase/refresh-session.test.ts` | 5 | rotated cookies and cache headers reach the continuing request, the browser and a redirect; a redirect is never cacheable |
| `src/features/auth/google-sign-in.test.ts` | 4 | the Google call carries the fixed callback; the address built by the installed Supabase client returns to it |
| `src/features/auth/demo-sign-in.test.ts` | 12 | Supabase is called only for a seeded address, an open lock and a present password |
| `src/features/auth/choose-sign-in-provider.test.ts` | 9 | anything short of the full demo lock goes to the real provider |
| `src/lib/navigation/use-coming-soon.test.tsx` | 5 | toast for three seconds, restart, menus close |
| `src/features/modals/app-modal-context.test.tsx` | 2 | one modal at a time |

Database tests (`pnpm test:db`), 29 in total: the 25 from before plus `tests/db/session-without-profile.db.test.ts` (4). That file creates one auth user without a profile row, with an id outside the seed range, and deletes it before and after its tests. It checks that such a session is real and still yields no profile, that the user cannot insert a profile row, that `completeSignIn` answers `/login?error=auth` and ends the session, and that a seeded account is sent to `/` with its session kept.

Browser tests (`pnpm test:e2e`), 17 in total: `tests/e2e/auth-guard.spec.ts` (16, unchanged) and `tests/e2e/smoke.spec.ts` (1). The smoke test used to open the scaffold placeholder at `/`. That page is now protected, so the test opens `/` signed out and expects to end on `/login` with status 200, the title, a level-one heading and an enabled login button.

The new unit tests for the coming-soon toast and the modal state were written together with their code and were not seen failing first.

## Provisional defaults and open points

These are reversible choices. None is confirmed by a person.

| Topic | Current behaviour | Why it is open |
|---|---|---|
| Google sign-in | The action and callback exist. A Google account ends on `/login?error=auth` | A profile row is required, the table accepts only synthetic rows, and nothing creates a row for a new account. LG-6 (any account can sign in) is therefore not met. The local Supabase config also lists no Google provider and no redirect address for `/auth/callback`, and it was not changed here |
| Local Supabase URL | `http://localhost:54321` opens the demo lock as well as `http://127.0.0.1:54321` | The existing unit test fixes both. The latest instruction names only the `127.0.0.1` form. The test was kept |
| Missing `AUTH_MODE` | The app treats it as not demo. `parseServerEnv` still defaults it to `demo` | The app reads the raw value, so the default in `server-env.ts` has no effect on sign-in. Its test was left alone |
| Host other than loopback | The proxy answers 400 | The app is a local mock. A deployment would need a configured public origin instead |
| Self sign-up | Still enabled in the local Supabase config | Such an account has no profile row and is treated as signed out. It can still read `profile_public`, the Kudos views, the lists and the image bucket directly through the Supabase API (R-2 in `known-gaps.md`). Turning sign-up off is a security setting and was not touched |
| Demo sign-in route | The action finishes through `completeSignIn` and redirects to `/` | The phase file sketched a redirect to `/auth/callback?demo=ok`. A server action that redirects to a route handler which redirects again leaves the browser on the first address, so the action uses the same completion rule directly |
| Message files | Hold only the strings this phase uses | The UI phases add theirs from the spec. English is marked unreviewed in `_meta` |
| Browser client factory | Not created | Nothing uses it yet |
| Countdown | A started minute is dropped. More than 99 days is not capped | AC-A-03 fixes only whole-minute cases, and the cap belongs to the countdown page phase |
| `EVENT_START_AT` | Listed in `.env.example`, read by nothing yet | The homepage phase reads it |

## Not proven by any test

- Rotation of a session that has really expired. The unit test proves where rotated cookies go, and the browser test proves a fresh session survives a reload.
- The demo provider answering 404 in Google mode in a running app. The lock is unit tested; a browser test would need a second server started in that mode.
- The round trip with Google, including one case the review raised and could not settle by reading: a session that goes stale between the login page and the Google callback may make Supabase drop the stored code verifier, which would fail that sign-in.
- The matcher pattern of the proxy as Next.js compiles it. The pages also call `requireCurrentProfile()`, so a gap in the matcher would not expose them.
- LG-3 (a second click sends no second request), which needs the designed login button.
- The `setLocale` action. The browser tests prove only that the cookie is read.

## What a run needs

The browser tests build the app and start it on `127.0.0.1:3100`. The server must see `AUTH_MODE=demo`, either from `.env.local` or from the environment of the command. Without it the login button goes to the Google branch and the demo tests fail at the first step.
