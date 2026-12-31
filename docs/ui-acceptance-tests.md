# UI acceptance tests for Login, app shell, Homepage and Awards

Written 2026-12-30 for Phases 4 to 7, before any of the four screens is built. The tests are expected to fail until the designed UI exists. Their author could not run a command, so nothing here is a result. Observed runs go into `docs/verification-status.md`.

Policy for all four phases is `e2e-red-first`. A valid failing run fails on an assertion about the screen, not on setup.

## What was written

| File | Tests | Covers |
|---|---|---|
| `tests/e2e/login.spec.ts` | 23 | LG-1, LG-2, LG-3, LG-5, LG-8, LG-9, Login layout at 1440x1024 |
| `tests/e2e/app-shell.spec.ts` | 34 | CM-1, CM-2, CM-4, CM-5, CM-6 through the menu, CM-8, CM-9, CM-10, CM-11, CM-13 |
| `tests/e2e/homepage.spec.ts` | 28 | HP-2 to HP-11 |
| `tests/e2e/awards.spec.ts` | 41 | AW-1 to AW-10 |
| `src/components/home/countdown-tiles.test.tsx` | 10 | HP-1, HP-2 with a fixed clock |
| `src/components/shell/language-menu.test.tsx` | 10 | CM-2, CM-8, CM-13 |
| `src/components/shell/account-menu.test.tsx` | 8 | CM-1, CM-4, CM-5, CM-6, CM-8, CM-13 |
| `src/components/awards/award-details.test.ts` | 11 | AW-1, AW-7, catalogue to content mapping |

That is 126 browser tests and 39 unit tests. Helpers: `tests/e2e/support/shell-locators.ts`, `layout-box.ts`, `page-scroll.ts`, `reuse-signed-in-session.ts` and `src/components/shell/disclosure-menu-test-queries.ts`.

An independent read-only review of the test code ran on 2026-12-30. It read the files and ran nothing. Its findings are applied (D-80).

Stubs, so that the unit tests fail on what is rendered and not on an import: `src/components/home/countdown-tiles.tsx`, `src/components/shell/language-menu.tsx`, `src/components/shell/account-menu.tsx` (each renders nothing) and `src/components/awards/award-details.ts` (an empty list). No page, layout, message file, config or existing test was changed.

## Commands for the failing run

The app server of the browser run needs `AUTH_MODE=demo`, the local Supabase stack and the seeded accounts, exactly as for the sign-in suite. `EVENT_START_AT` must be missing or in the past.

```
pnpm typecheck
pnpm lint
pnpm test
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e --workers 2
```

One spec at a time:

```
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e tests/e2e/login.spec.ts --workers 2
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e tests/e2e/app-shell.spec.ts --workers 2
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e tests/e2e/homepage.spec.ts --workers 2
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e tests/e2e/awards.spec.ts --workers 2
```

One unit file at a time:

```
pnpm test src/components/home/countdown-tiles.test.tsx
pnpm test src/components/shell/language-menu.test.tsx
pnpm test src/components/shell/account-menu.test.tsx
pnpm test src/components/awards/award-details.test.ts
```

## What the failing run should look like

`pnpm typecheck` and `pnpm lint` should exit 0. A non-zero exit there is a defect in the new files, not the expected failure.

`pnpm test` should exit 1 with the 240 existing tests passing and the 39 new ones failing:

| File | Expected failure |
|---|---|
| `countdown-tiles.test.tsx` | no element with the role `timer` |
| `language-menu.test.tsx`, `account-menu.test.tsx` | "No button with aria-expanded was rendered." |
| `award-details.test.ts` | an empty list compared with the six awards |

`pnpm test:e2e` should exit 1. The 17 existing tests in `auth-guard.spec.ts` and `smoke.spec.ts` should still pass. Of the 126 new tests, 125 should fail. One already passes, because the provisional login page already behaves that way: "the page without the error parameter shows no error message (LG-5)".

The local auth server accepts 30 sign-ins per five minutes from one address (`supabase/config.jsonc`). The new specs therefore sign in once per account per run and reuse the session, kept in the git-ignored `test-results/.signed-in-sessions/`, which Playwright empties when a run starts. A full run makes about 15 sign-ins. Two full runs started within five minutes of each other can still reach the limit; a sign-in that ends on `/login?error=auth` in every spec at once is that limit and not the expected failure.

Expected failure by spec:

| Spec | Expected failure |
|---|---|
| `login.spec.ts` | no `banner`, no language button, heading is "SAA 2025 mock" and not "ROOT FURTHER", the button has no icon and never becomes disabled |
| `app-shell.spec.ts` | no `banner` or `contentinfo`, no menus, no floating button |
| `homepage.spec.ts` | no "ROOT FURTHER" heading, no `timer`, no event text, no cards, no Kudos block |
| `awards.spec.ts` | heading is "Awards", no award menu, no award blocks |

Each test checks its key element before the first click, so a missing screen fails within about five seconds on an assertion. A test that ends in a 30 second action timeout, a build error or a failed sign-in is not the expected failure and should be reported.

## Contracts the tests rely on

These are test-side choices, recorded as D-65 to D-72 in the plan's `clarifications.md`. They are reversible.

| Element | How a test finds it |
|---|---|
| Header, footer, page body | roles `banner`, `contentinfo`, `main` |
| Logo | image named "Sun* Annual Awards 2025"; a link to `/` in the app header, not a link on Login |
| Header and footer entries | link or button with the exact visible name |
| Current page in the header | `aria-current="page"` |
| Language button | button with `aria-expanded` whose text is "VN" or "EN" |
| Bell, avatar, floating button | buttons named "Thông báo", "Tài khoản", "Thao tác nhanh" ("Notifications", "Account", "Quick actions" in English) |
| Close button of the floating menu | button named "Hủy" |
| Menu panel | the element named by the button's `aria-controls`, holding native buttons or links |
| Toast | role `status` with the text "Sắp ra mắt" or "Coming soon" |
| Countdown | role `timer`, text read as digits then label |
| Award card on the homepage | list item that holds the image `award-<slug>.svg` |
| Award block on the awards page | element with `id` equal to the slug |
| Award menu entry | link inside `main` with the menu name; selected when `aria-current` is `true` or `location` |
| Login loading state | `disabled` and `aria-busy="true"` |

## Values taken from the design data

Login frame `662:14387` (screen `GzbNeVGJHz`), read through MoMorph on 2026-12-30: header `662:14391` 1440x80 with padding 12px/144px and `rgba(11,15,18,0.8)`; logo 52x48; language button 108x56; intro text `662:14753` 20px/40px, weight 700, tracking 0.5px, white, with 16px left padding on its frame `662:14755`; login button `662:14425` 305x60 after a 24px gap; footer `662:14447` with padding 40px/90px, a 1px `#2E3940` top border and centred 16px/24px bold text; page background `#00101A`.

Homepage frame `2167:9026` (screen `i87tDx10uM`) and awards frame `313:8436` (screen `zFYDgyj_pD`): text nodes only. They give the order of header and footer entries, the labels of the countdown, the Kudos block text, the award labels and the side on which each award block places its text.

Tokens from `docs/design-tokens-source.md`: header colour `rgba(16,20,23,0.8)`, header height 80px, gold `#ffea9e`, award image 336x336.

MoMorph marks all of this data as an import that has not been checked against the Figma file since.

## Missing visuals and other gaps

No pixel parity is claimed. No frame image exists for any of the screens, so there is no picture comparison.

- Images are the generated placeholders in `public/placeholders/`: logo, key visuals, award images, avatars, the Kudos banner. The tests name the files `key-visual-login` and `award-<slug>`. Each placeholder is a grey box that says "PLACEHOLDER", so the screens do not look like the design wherever a picture carries it.
- There is no artwork for "ROOT FURTHER" (drawn as lettering on Login, the homepage hero and the homepage text block), the flags, the Google icon, the bell, the icons of the menus, awards and floating button, the award names drawn on the thumbnails, or the KUDOS logo. The screens show plain text or simple line drawings from `src/components/shared/placeholder-icons.tsx` and `src/components/shell/language-flag.tsx` in their place. The tests ask only that a picture is present, or that it changes with the language.
- Hover, normal and selected colours of links and the hover style of the two hero buttons were not sourced and are not tested.
- Font family is not tested and no font is loaded: Montserrat shows only where it is installed, and the countdown digits use a monospace font in place of "Digital Numbers". Text widths therefore differ from the frame.
- The frame gives the "Hoặc" text on the Signature award as `#2e3940`, which cannot be read on the dark page. The screen uses the design's secondary grey `#999999` for it; the designer should confirm the colour (D-95).
- Event facts follow the adopted decisions (26/12/2025, Âu Cơ Art Center), not spec row B2, which quotes other values.
- The English text in `messages/en.json` is a working translation that no person has reviewed.
- At the exact minute the event starts, the server and the browser can render different countdown digits for one frame; the browser value wins.
- Breakpoints 1024px and 768px are whiteboard proposals.
- Long award descriptions are checked for Top Talent and Signature only. Card descriptions are checked for Top Talent only. The homepage B4 paragraphs are not checked.
- Smooth scrolling is checked as "at least four different scroll positions on the way".

## Implementation of 2026-12-30

The four screens are written. Their author could run no command, so nothing below has been compiled, linted or tested by them. The run that counts is the one in "Commands for the passing run".

What exists now:

| Route or part | Files |
|---|---|
| `/login` | `src/app/(public)/login/page.tsx`, `src/components/login/` |
| Signed-in layout: header, footer, toast, floating button | `src/app/(app)/layout.tsx`, `src/components/shell/` |
| `/` | `src/app/(app)/page.tsx`, `src/components/home/`, `src/components/homepage/`, `src/components/shared/kudos-promo-block.tsx` |
| `/awards` | `src/app/(app)/awards/page.tsx`, `src/components/awards/` |
| Text in both languages | `messages/vi.json`, `messages/en.json` |

The provisional pages `src/app/page.tsx`, `src/app/awards/page.tsx`, `src/app/login/page.tsx` and the notice component are deleted.

One existing test changed. `tests/e2e/auth-guard.spec.ts`, test "ends the session on Logout and guards the homepage again (CM-6)", gained one line that opens the account menu before the click on "Logout", plus the import of `accountButton` and `openMenu`. Its assertions are the same. `docs/auth-session-contracts.md` had announced this step; the owner had not answered D-69 in words, so the line is easy to find and to take out again.

Behaviour that no spec row settles and that was built as a reversible default (D-81 to D-96 in the plan's `clarifications.md`):

- Both hero buttons are outlined at rest and filled gold on hover and on keyboard focus. The frame draws one of them filled.
- A homepage award card is one link. A card without a spec description shows none.
- Every award with a single value shows "cho mỗi giải thưởng" after it, as the frame does, also where the quantity is 01.
- The award menu marks the award whose top has passed 40% of the window height. A click holds the selection until the scroll ends.
- Below 1024px the award menu is a row that sticks under the header. Below 640px the header hides its three links; the footer and the hero buttons still carry them.
- Smooth scrolling is replaced by a jump when the system asks for reduced motion.

## Commands for the passing run

Same environment as the failing run: local Supabase running and seeded, `AUTH_MODE=demo`, `EVENT_START_AT` missing or in the past.

| Command | Expected |
|---|---|
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0 |
| `pnpm test` | exit 0, 279 passed (the 240 from before and the 39 that were failing) |
| `pnpm test:db` | exit 0, 29 passed, unchanged |
| `NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e --workers 2` | exit 0, 143 passed |

One spec at a time: add `tests/e2e/login.spec.ts`, `tests/e2e/app-shell.spec.ts`, `tests/e2e/homepage.spec.ts`, `tests/e2e/awards.spec.ts` or `tests/e2e/auth-guard.spec.ts` after `pnpm test:e2e`. Two full browser runs within five minutes can hit the sign-in limit described above.

## Follow-ups for the implementation run

- Done on 2026-12-30: `tests/e2e/auth-guard.spec.ts` opens the account menu before it clicks "Logout" (D-69), as described above.
- `tests/e2e/smoke.spec.ts` asks for a level-1 heading on `/login`; the "ROOT FURTHER" heading satisfies it.
- Logout in the account menu is a submit button inside a form. The menu must keep that form on the page until the submit event has run; a menu that removes its panel on click never signs out.
- Colours are compared as numbers read from a canvas, with a tolerance of 3 on a 0 to 255 scale, so a token written with an opacity modifier passes as long as it paints the same colour.
- The countdown drops a started minute (D-45), and each of the three event facts must be the whole text of its own element.
- Homepage components are still split between `src/components/home/` and `src/components/homepage/` (D-76). Moving files needed a shell command that this run was not allowed to use, so the two older components were extended where they are.

## Milestone 1 gate tests of 2026-12-30

Written after the passing run of Phases 4 to 7 and not run yet. They cross pages on purpose: each single behaviour already has its owner test above.

| File | Tests | Checks |
|---|---|---|
| `tests/e2e/milestone-1-journey.spec.ts` | 1 | One visitor from the signed-out redirect to Logout: language kept through sign-in and reload, a card to its award, the left menu, both languages on both pages, every destination without a screen, the guard after Logout |
| `tests/e2e/milestone-1-keyboard-journey.spec.ts` | 1 | The same flow with the keyboard alone, with a focus ring at each stop |
| `tests/e2e/milestone-1-responsive.spec.ts` | 18 | Three pages at 375, 768 and 1440px in both languages: no sideways scroll, no text past the edge, menus inside the window |
| `tests/e2e/milestone-1-signed-out-page-payload.spec.ts` | 2 | A signed-out request for a server component payload is redirected and carries no page text |
| `src/i18n/message-key-parity.test.ts` | 10 | Same keys, non-empty text and same placeholders in both message files; English marked unreviewed |
| `src/styles/design-token-contrast.test.ts` | 17 | WCAG 2.1 contrast of the colour token pairs |

Helpers added in `tests/e2e/support/`: `award-page-locators.ts`, `keyboard-walk.ts`, `milestone-journey-steps.ts`, `text-outside-page.ts`.

Commands, in the same environment as above:

| Command | Expected |
|---|---|
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0 |
| `pnpm test` | exit 0, 306 passed |
| `pnpm exec vitest run --project db tests/db/current-profile.db.test.ts tests/db/identity-access.db.test.ts tests/db/identity-seed-contents.db.test.ts tests/db/session-without-profile.db.test.ts` | exit 0, 29 passed |
| `pnpm build` | exit 0 |
| `NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e --workers 2` | exit 0, 165 passed |

The counts are arithmetic on the test files. The gate tests are expected to pass at once, since the behaviour exists; a failure is a finding and is written down, not tuned away. The database line names four files because `pnpm test:db` now also runs the Kudos tests of Phase 9, which fail until that schema exists (`docs/kudos-database-test-contracts.md`). A full browser run makes about 18 sign-ins and the full database run about 25, against a limit of 30 per five minutes, so leave five minutes between the two.

There is no automated accessibility scan (D-99) and no comparison with the design frames. Google sign-in, real artwork, fonts and the partial spec rows are as listed under "Missing visuals and other gaps".

## Arrival at the top of a page (repair of 2026-12-30, not run)

The first gate run found one fault: after an award was opened by its anchor and the language was changed, the logo opened the homepage at the old scroll offset. The router of Next 16.5.3 keeps the hash as a pending scroll target through the language change, and the next link to another page inherits it. This is read from the router source and no run has confirmed it.

A page reached through a `NavEntry` link (header, footer, logo) now starts at the top when the address has no hash. `TopOfPageOnArrival` in the `(app)` layout does this once per followed link and without animation. Back and Forward keep the position the browser restores, a link with a hash still lands on its target, and a link to the page already open still scrolls smoothly unless the visitor asked for reduced motion.

| File | Tests | Checks |
|---|---|---|
| `src/components/shell/top-of-page-on-arrival.test.tsx` | 8 | One scroll to the top on arrival through a followed link; none on first render, on Back or Forward, after `popstate`, with a hash in the address, or on arrival at another path |
| `tests/e2e/route-arrival-scroll.spec.ts` | 4 | After an award anchor and a language change: the logo opens the homepage at the top by click and by Enter, an award card still lands on its award, and Back returns to the earlier offset |

```
pnpm exec vitest run --project unit src/components/shell/top-of-page-on-arrival.test.tsx
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e --workers 2 tests/e2e/route-arrival-scroll.spec.ts tests/e2e/milestone-1-journey.spec.ts
```

The new spec signs in one more account, the third of the fixture.
