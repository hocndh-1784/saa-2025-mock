# SAA 2025 internal training web mock

A local practice build of the SAA 2025 web screens: Login, Homepage, the award list, the Sun* Kudos live board, the profile, and the countdown page, with their menus and dialogs. It was built from screen specs with Next.js and a local Supabase stack.

This is a training project. It runs on one machine, answers only on a loopback address, and is not meant for production. All people, emails, kudos and pictures in it are generated.

## Start here

1. Follow [docs/local-setup.md](docs/local-setup.md) to install, seed and open the app.
2. Click "LOGIN With Google". In demo mode this opens a local stand-in page with 40 synthetic accounts, not Google.
3. Choose `sunner-01@example.test` for an account with activity, or `admin-01@example.test` for the admin menu.

## State of the build on 2026-12-31

The local demo is ready for handoff. It is not a production release, and three decisions are still open.

The full local functional gate passed with 1,552 tests: 953 unit tests, 296 database tests against a real local Supabase, 285 regular browser tests and 18 countdown tests in Chromium, with typecheck, lint and the production build at exit 0. Separately, 68 screenshot tests passed and wrote 174 pictures, which were looked at. A smoke check of the running app at 07:28 passed too. The record is [docs/verification-status.md](docs/verification-status.md).

The evidence stays on this machine and is ignored by git:

- `.takumi/state/milestone-2-screenshots/` holds the 174 pictures.
- `.takumi/state/final-live-evidence/` holds 11 pictures and the 21 second video `local-demo-smoke.webm`.

These points are open:

- The last review found two privacy gaps that need a decision. One can point at the sender of an anonymous kudos. A design for both is written and not built.
- Google sign-in has never been tried. Any account outside the seed is turned away.
- The artwork is synthetic and nothing was compared with the original frames pixel by pixel.
- The hero badge on the profile is missing, because the number behind it could reveal an anonymous sender.
- Several product rules are defaults that no product owner has confirmed.

[docs/known-gaps.md](docs/known-gaps.md) has the full list, including security limits.

## Commands

| Command | What it does |
|---|---|
| `pnpm db:start`, `pnpm db:stop` | start and stop the local Supabase stack |
| `pnpm db:reset` | rebuild the local database and seed it |
| `pnpm dev` | run the app on `127.0.0.1:3000` |
| `pnpm typecheck`, `pnpm lint`, `pnpm test` | static checks and unit tests |
| `pnpm test:db`, `pnpm test:e2e` | database and browser tests, which need the running stack |
| `pnpm check:synthetic` | look for data that is not synthetic |

The countdown page has its own test config. See [docs/tech-stack.md](docs/tech-stack.md).

## Documentation

| Document | Read it for |
|---|---|
| [Local setup](docs/local-setup.md) | from a fresh copy to a signed-in homepage |
| [System architecture](docs/system-architecture.md) | how a request, a sign-in and a kudos travel through the system |
| [Codebase summary](docs/codebase-summary.md) | where things are |
| [Code standards](docs/code-standards.md) | rules for changes |
| [Synthetic data](docs/synthetic-data.md) | what the seed holds and how it is checked |
| [Known gaps](docs/known-gaps.md) | what is missing, provisional or unsafe outside a local machine |
| [Grading evidence checklist](docs/grading-evidence-checklist.md) | what to record before any submission |

The verification results above were recorded before the first private Git handoff. This snapshot is a local demo, not a deployment or a course submission. Local credentials, agent memory, and generated reports or videos under `.takumi/state/` stay out of Git.
