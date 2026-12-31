# Tech stack

Last updated 2026-12-31. Test results are in [verification-status.md](verification-status.md).

## Stack

Next.js App Router with TypeScript and Tailwind CSS, a local Supabase stack (Postgres, Auth, Storage), Vitest, Playwright with Chromium, zod for input checks and next-intl for two languages. The choice is recorded as D-01 and D-02 in the plan's `clarifications.md`.

The message editor uses a `contenteditable` element and no editor library. The plan named Tiptap, but its versions could not be checked when the form was built (D-170). The editor relies on `document.execCommand`, which the web standards mark as obsolete.

## Versions

All versions are exact and locked in `pnpm-lock.yaml`.

| Package | Version |
|---|---|
| `next`, `eslint-config-next` | 16.5.3 |
| `react`, `react-dom` | 19.3.1 |
| `next-intl` | 4.17.5 |
| `@supabase/ssr` | 0.12.7 |
| `@supabase/supabase-js` | 2.121.0 |
| `supabase` (CLI) | 3.8.0 |
| `zod` | 4.6.7 |
| `tailwindcss`, `@tailwindcss/postcss` | 4.3.5 |
| `typescript` | 6.0.3 |
| `vitest`, `@vitest/coverage-v8` | 5.1.2 |
| `@playwright/test` | 1.66.1 |
| `@testing-library/react` | 16.3.3 |
| `@testing-library/user-event` | 14.6.15 |
| `jsdom` | 31.3.0 |
| `@vitejs/plugin-react` | 6.4.0 |
| `eslint` | 9.39.5 |
| `@types/node`, `@types/react`, `@types/react-dom` | 26.6.12, 19.3.4, 19.3.0 |

The verifier used Node v26.5.0, pnpm 11.9.0 and Docker 29.8.2 through OrbStack. Dependencies were installed with `--ignore-scripts`. ESLint 9 is deprecated upstream and stays because the Next.js config needs it.

## Scripts

| Script | What it runs | Needs |
|---|---|---|
| `dev`, `start` | Next.js on `127.0.0.1` only, because the demo sign-in trusts a loopback Host header | `.env.local`, stack |
| `build` | production build | install |
| `typecheck`, `lint` | `next typegen && tsc --noEmit`, `eslint .` | install |
| `test`, `test:watch`, `test:coverage` | the Vitest project `unit` | install |
| `test:db` | the Vitest project `db`, on the two local addresses only | stack, `.env.local` |
| `test:e2e` | builds, starts port 3100 and runs `tests/e2e` | stack, Chromium |
| `db:start`, `db:stop` | the stack on its own loopback network | Docker |
| `db:reset` | rebuilds the database and runs both seeds | stack, `.env.local` |
| `db:seed` | both seeds. It empties the Kudos activity tables first | stack, `.env.local` |
| `db:types` | writes `src/lib/supabase/database-types.ts` | stack |
| `check:synthetic` | the data check of [synthetic-data.md](synthetic-data.md) | install |
| `assets:placeholders` | draws the placeholder pictures | Node |

## Playwright configs

| Config | Port | State of the site |
|---|---|---|
| `playwright.config.ts` | 3100 | open |
| `playwright.prelaunch.config.ts` | 3101 | locked, start far in the future |
| `playwright.screenshots.config.ts` | 3100 | open, fixed clock, pictures only |
| `playwright.prelaunch-screenshots.config.ts` | 3101 | locked, pictures only |

All four build into `.next`, so run one at a time. Only the first is `pnpm test:e2e`.

## Settings worth knowing

- Server actions accept bodies up to 6 MB so that a 5 MB picture fits. Next.js has no limit per action, so this applies to every action (D-171).
- The local auth server accepts 30 sign-ins in five minutes.
- No web font is loaded, so text widths differ from the design (D-93).
- `pnpm-workspace.yaml` still holds pnpm's placeholder text for two build scripts that were never approved.
- You set `DEMO_ACCOUNT_PASSWORD` yourself. The seed stops when it is missing.

## Coverage

`pnpm test:coverage` reported 89.05% of lines and 78.87% of branches over all instrumented code on 2026-12-31. The plan asks for 90% and 80% on changed logic. This number does not isolate changed logic, so the bar is neither met nor missed. SQL is not measured. Code reached only by browser tests does not count.
