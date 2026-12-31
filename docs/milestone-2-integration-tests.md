# Milestone 2 integration tests, data check and screenshot capture

**Update of 2026-12-31: these tests have been run and passed.** The verifier recorded a targeted run at 06:26 (19 of 19) and the full gate at 06:41: 953 unit, 296 database, 285 regular browser and 18 prelaunch tests, with every command at exit 0. The data check read 470 text files and 40 accounts and found nothing. The new tests passed on their first run, so no failing run of them exists, and nothing under `src/` had to change. The screenshots were taken twice. The second run passed 68 tests with 174 pictures and is recorded at 07:24. These 68 are not part of the 1,552 functional tests above. What the first run showed and what changed is under [Screenshots](#screenshots).

The rest of this page was written before those runs. Its counts were expectations and its open list describes the state at that time. The current state is in [known-gaps.md](known-gaps.md) and in the plan's `reports/milestone-2-criteria-test-map.md`.

## What was added

| File | Tests | What it checks |
|---|---|---|
| `tests/e2e/milestone-2-journey.spec.ts` | 1 | F17.1 as one visitor in one session: two filters, a heart that keeps them, Copy Link, a kudos sent with a link and an image, its row and file on the server, first place in the feed, the changed numbers on the board and the profile, a heart from a second account, a box opened on the board and its badge on the profile, rules to compose on `/awards`, Logout |
| `tests/e2e/admin-menu-journey.spec.ts` | 1 | F17.2: three menu items for the admin on the homepage, the board and the profile, coming soon behind Dashboard, Logout |
| `tests/e2e/milestone-2-keyboard-journey.spec.ts` | 1 | A kudos with a link written, sent and filtered without the mouse, then rules to compose, with the place of the focus after each step |
| `tests/e2e/milestone-2-responsive.spec.ts` | 12 | Board, compose, hashtag list, link dialog, rules, profile and secret box at 375, 768 and 1440px in both languages |
| `scripts/check-synthetic-only.test.mjs` | 15 | The rules of the data check, with bad values built in memory or in a temporary folder |

`kudo-compose-submit.spec.ts` keeps its title and every earlier expectation. The double-click test now also reads the table while the request is held (no row) and at least ten more times after the modal has closed (one row each time). This answers the point D-186 left open for the time the test watches, about 2.5 seconds after the modal has closed. A duplicate that arrives later would not be seen.

The keyboard journey sets the focus on the floating button once with a script, because dozens of stops lie before it. Everything else after the sign-in is Tab, Shift+Tab, Enter, Escape and typing.

## Accounts and cleanup

| Account | Used for | Left behind |
|---|---|---|
| 16 | Visitor of the journey. The seed gives it no box and no received kudos, and no other test signs it in | Its kudos, image files and boxes are removed before and after the test |
| 17 | Receives the kudos of account 16 and sends the one that gets a heart | Removed with the kudos |
| 28 | Receives the kudos that gets a heart | Removed with the kudos |
| 29 | Gives the second heart | The heart goes with the kudos |
| 33, 34 | Keyboard journey, shared with the compose tests | The kudos is removed by its own marker |
| 1 | Responsive tests | Nothing is written |
| 40 | Admin journey, in a session of its own | Nothing is written |

Numbers of an account are compared by their change. A run that is stopped half-way can leave rows; `pnpm db:reset` removes them.

## Commands

The browser runs need `AUTH_MODE=demo`, the local Supabase stack and the prelaunch gate off. Wait five minutes between two commands that sign in. All Playwright configs build into `.next`, so run one at a time.

```
pnpm db:reset
pnpm typecheck
pnpm lint
pnpm test
pnpm check:synthetic
pnpm test:db
```

First the new browser tests alone, then the changed double-click test:

```
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e --grep "@phase-17" --workers 2
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e kudo-compose-submit --workers 2
```

Then everything:

```
pnpm db:reset
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e --workers 2
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm exec playwright test --config playwright.prelaunch.config.ts
```

| Run | Before | Expected now |
|---|---|---|
| Unit | 938 | 953 |
| Database | 296 | 296 |
| Regular browser | 270 | 285 |
| `@phase-17` alone | 0 | 15 |
| Prelaunch browser | 18 | 18 |

"Expected" is the number of tests, not a promise that they pass. These are the first tests across the finished screens, so a failure may be a real fault. No fix was prepared in advance.

The full browser run is estimated at 26 to 29 sign-ins against a limit of 30 in five minutes. A test that stops on `/login` or on the stand-in provider late in the run points at this limit first.

## Synthetic data check

`pnpm check:synthetic` reads text files under `src`, `tests`, `scripts`, `messages`, `docs` and `supabase/migrations`, looks for photo files by name there and in `public`, and checks the 40 accounts the seed builds. It exits 1 when it finds:

- an email outside `example.test` in seed scripts, fixtures, messages, docs or migrations, or outside the reserved `.test` domains elsewhere
- a "Sunner" or "Admin" name whose given name is not in `scripts/lib/synthetic-names.mjs`
- an avatar of a built account that is not a placeholder, or a bitmap file such as `.jpg`, `.png` or `.webp` outside `docs/local-demo-evidence/`, which holds screenshots of the app
- a forbidden name given at run time

It prints file, line and rule, never the text it found. It does not read hidden files, environment files, git data or the plan folder.

The plan asks for a search for the sample name on the profile frame. That name is not recorded in this repository and was not written into the script. To include it, pass it for one run; without it the script prints `NOT CHECKED`:

```
SYNTHETIC_CHECK_FORBIDDEN_NAMES="<name on the frame>" pnpm check:synthetic
```

The check knows names only in the seed's own form. It cannot recognise a real person's name in free text or a face inside a PNG. It is also no search for keys, which stays a separate step of the gate.

## Screenshots

Two configs take the pictures on this machine only. Both servers listen on 127.0.0.1 only. The configs set the event start and the gate flag and no secret, and they record no trace. The pages sign in through the local stand-in provider, every request of a page to another host is stopped, and no kudos is sent. The only rows changed are the secret boxes of account 5, through a client that refuses any address but the local stack; the last step puts one unopened box back. The route in the page cannot see requests the server makes, so the app must be configured for the local stack, as for every browser run. They are not part of `pnpm test:e2e`.

```
pnpm db:reset
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm exec playwright test --config playwright.screenshots.config.ts
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm exec playwright test --config playwright.prelaunch-screenshots.config.ts
```

The first has 62 tests and writes 162 pictures, the second 6 tests and 12 pictures. They go to `.takumi/state/milestone-2-screenshots/<width>/<language>/`, which git ignores; a later run replaces them. `docs/local-demo-evidence/` is not touched.

Each of the six combinations of width (1440, 768, 375) and language holds these pictures:

- `login`, `homepage-before-the-event`, `homepage-after-the-event`, `awards`, `board`, `board-empty`, `profile`
- `menu-language`, `menu-account-user`, `menu-account-admin`, `menu-floating-button`, `toast-coming-soon`
- `board-filter-hashtag`, `board-filter-department`, `board-image-viewer`
- `compose-empty`, `compose-recipient-list`, `compose-hashtag-list`, `compose-filled-anonymous`, `compose-actions`, `link-dialog`, `link-dialog-errors`
- `rules`, `rules-all-text`, `secret-box-before`, `secret-box-after`, `secret-box-none-left`
- `countdown-before-the-event`, `countdown-start-unknown`

The event start and the browser clock are fixed. The badge in `secret-box-after` is drawn at random and differs between runs. At zero the countdown page leaves for the homepage, so its "00" state is taken with an unreadable start; `homepage-after-the-event` shows the site once the event has begun. Attached images in the compose form and a running upload are not photographed.

A green capture run only means that the pictures were taken. Someone still has to look at them and compare them with the frames.

### First run and what changed after it

The first run passed all 66 tests and wrote 168 pictures. The verifier looked at all 28 states at three widths in two languages and found two faults in the pictures:

- The middle of every `secret-box-before` was empty. The gift box is a lazy image that starts to load when the dialog opens. The capture waited for the heading and the fonts only, so it came too early. The later two states show the box.
- Far down the profile, avatars were missing. The capture measured the page once, and the list then grew by ten cards that it never scrolled to.

The changes are in the capture only, and no file under `src/` was touched:

- Before every picture the capture waits up to ten seconds until each image in the window is loaded and decoded. An image that is missing or broken fails the test.
- For the secret box and the image viewer it also requires the image to be visible and inside the window.
- A long page is scrolled window by window, with the same wait at each stop. The picture ends at 15,000 pixels, because the list keeps growing. The long `board` and `profile` pictures can therefore end before the footer.
- `compose-actions` is new. It shows the end of the form in a window of normal height, after checking that "Hủy" and "Gửi" can be reached and are not covered. The end of the hashtag list is checked too.
- `picture-readiness.spec.ts` holds back and then breaks a test image to show that the wait can fail.

### Second run

Recorded on 2026-12-31 at 07:24 ICT, every run at exit 0:

| Run | Tests |
|---|---|
| 1440 pixels, with the two readiness tests | 22 |
| 768 pixels | 20 |
| 375 pixels | 20 |
| Countdown, site locked | 6 |
| Total | 68, with 174 pictures |

The verifier looked at contact sheets of all six combinations. The gift box is visible in all six `secret-box-before` pictures. Avatars are loaded at the lower end of the profile and board in Vietnamese at all three widths. `compose-actions` shows both buttons at 375 pixels in both languages. The gift box loaded within the wait, so the app was left as it is.

The original artwork, the fonts, exact positions against the frames and the translation were not checked.

On a phone-sized window the floating button covers part of the page, for example the numbers on the profile. The page can be scrolled to free them. This is a known limit and the pictures show it as it is.

## Destination flips, checked by reading

`src/lib/navigation/destination-table.ts` was compared with the table in `acceptance-criteria.md` and with both coming-soon ledgers. They agree and nothing else changed:

| Destination | Now |
|---|---|
| Logo, About SAA 2025 | `/` |
| Awards Information, ABOUT AWARDS | `/awards` |
| Sun* Kudos, ABOUT KUDOS, "Chi tiết" of the Kudos block | `/kudos` |
| "Viết KUDOS" | compose modal |
| Profile | `/profile` |
| "Thể lệ" | rules panel |
| Bell, Tiêu chuẩn chung, Dashboard | coming soon |

`destination-table.test.ts` states the same table and was part of the passing run at 05:26.

## Unresolved and provisional

D-179 is unresolved. The hero badge on the profile needs the number of distinct senders, which can reveal an anonymous sender. The page shows no badge, and no test expects one. It needs a privacy and product decision.

These choices are in the build and no product owner has confirmed them:

- Anonymous kudos with images are refused, and the form shows the refusal only after "Gửi" (D-112, D-164).
- The server accepts a repeated send as a second kudos; only the screen prevents it. Other open server risks, such as the readable image bucket, are in D-156 and D-167.
- The editor is built without Tiptap, a server action accepts up to 6 MB, and image addresses are signed for one hour (D-170 to D-172).
- Spotlight has no dragging or wheel zoom, and some frame texts give way to the spec (D-173, D-174).
- The number in "Đã gửi (n)", the state of a box opened elsewhere, a brief old box count, and the focus after the last box follow D-181, D-189, D-197 and D-198.
- Badge names come from a fixed list and all badge, box and logo pictures are placeholders (D-193).
- Card hashtags wrap below 1024px (D-199).
- Main-session and general agents built the screens instead of the MoMorph agents (D-175, D-196), and ten unit tests were written with or after their code (D-195, D-197).
- The English texts are unreviewed translations.
- OQ-01 to OQ-07 are unanswered and run on their defaults (OQ-08 is decided). Under OQ-03 nothing in the app earns a secret box, so the tests insert theirs. KB-18, KC-15 and PF-6 are provisional criteria.

Google sign-in was never tried. The match with the frames, browsers other than Chromium and the spread of the badge draw over many openings are unproven.

## Criteria that stay open after these runs

This list was written before the runs. KB-21 has since been seen in the running app, the full gate and the search for secrets have run, and the criteria map is written. The current verdicts are in the plan's `reports/milestone-2-criteria-test-map.md`.

| Criterion | What was missing |
|---|---|
| PF-1 | The hero badge (D-179). The department code is shown |
| LG-2, LG-4, LG-5 | Shown with the stand-in provider only, never with Google |
| KB-18, KC-15, PF-6 | Provisional criteria |
| KB-8, KB-11, KB-22, KB-23, KC-8, KC-9, PF-5 | Tested against the defaults of OQ-01, OQ-02, OQ-04, OQ-06 and OQ-07 |
| KB-21 and the look of every screen | Visual review |
| XC-1 | The sample name of the profile frame, until it is passed to the check, and what the screenshots show |
| XC-2 | The final search for secrets |
| XC-4 | The full gate on the finished tree |

## Seen while reading, not fixed

On the homepage picture before the event, the server renders the state after the start and the browser, with its fixed clock, the state before it. React should report a hydration difference and draw the page again. This comes from the fixed clock of the screenshots. A visitor could meet it only when the start passes between the server's render and the browser's.

After Escape closes the hashtag list with the focus on one of its rows, the row disappears and the focus falls to the page. The next Tab goes to the first field of the form. The keyboard journey can still finish, so it does not fail on this. A fix would return the focus to "+ Hashtag".
