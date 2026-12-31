# Code standards

## Files

- Code files stay under 200 lines. Split by responsibility when one grows past that.
- File names are kebab-case and say what the file holds, for example `server-env.ts` or `generate-placeholder-assets.mjs`. Framework file names such as `page.tsx` and `layout.tsx` keep the framework's convention.
- Comments are for what the code cannot show, such as a constraint from a dependency. No commented-out code.

## Folders and ownership

| Path | Holds | Owner |
|---|---|---|
| `src/app/` | routes and layouts | shared, wired in integration phases |
| `src/components/<area>/` | presentational components | Track A (UI phases) |
| `src/features/<domain>/` | queries, server actions, validation schemas | Track B (behaviour phases) |
| `src/lib/` | cross-cutting helpers: env parsing, Supabase clients, locale, time | Track B |
| `src/styles/design-tokens.css` | design tokens | Phase 1, extended by UI phases |
| `messages/` | `vi.json`, `en.json` UI strings | shared |
| `supabase/` | config, migrations, seed, database tests | Track B |
| `tests/e2e/`, `tests/fixtures/` | Playwright specs, shared synthetic fixtures | tester |
| `public/placeholders/` | generated placeholder images | generator script only, never edited by hand |
| `scripts/` | project scripts run with Node | Phase 1 |

## Design values

Visual values come from MoMorph node styles. A new token goes into `src/styles/design-tokens.css` together with a row in `docs/design-tokens-source.md` naming its source node. A value MoMorph does not return is listed there as missing. It is not guessed.

## Synthetic data only

Every person, email, avatar, kudos text and prize row in seeds, fixtures and tests is generated. Names that appear in design frames are not reused. Emails use the `example.test` domain. Images are generated placeholders marked as such. Spec-defined reference lists (award names, hashtag names, badge names) count as product content.

## Secrets

- `.env.local` holds local values and is git-ignored. `.env.example` lists names only.
- No key, token or connection string goes into code, docs, logs, test output or commit messages.
- Env parsing errors name the variable and never include its value.
- The Supabase service-role key is read by server code and test setup only.
- The Figma file key is not written anywhere in the repo. Screens are referenced by `screenId` and node id.

## Tests

- New behaviour starts with a test that fails on an assertion, then the code that makes it pass.
- Unit tests sit next to the code as `*.test.ts`. Database tests need the local Supabase stack and are never replaced by mocks. Browser tests run against a production build.
- A test result is reported with its real command and exit code. A check that did not run is reported as not run.
- A test title carries the id of the criterion it proves, for example `(KB-7)`. A provisional criterion says so in the title.
- A browser test that writes data uses its own marker and removes its rows. It never compares an unfiltered total with a fixture number.
- A full database run signs in close to 30 times, which is the limit for five minutes. A new test file with its own sign-in needs a look at that budget first.
- The unit run has no `@/` alias. A module that a unit test loads uses relative imports.

## Server code

- A server action checks the caller, runs a core function and returns `{ ok: true, data }` or `{ ok: false, error }`. It takes no user id or role from its input.
- Identity comes from `getUser()` and the caller's `profiles` row, never from the session object or auth metadata.
- App code uses the anon key and the visitor's session. A unit test guards this.
- Redirect targets are constants. No `next` or `redirect` parameter is read.

## Database changes

- A new table starts with row level security on and every privilege revoked. Grants are given back one by one.
- A `security definer` function has an empty `search_path`, names each object with its schema and takes the caller from `auth.uid()`.
- Anything that shows a kudos, a count or a list is checked for what it says about an anonymous sender. A number that changes when an anonymous kudos arrives can be a leak as well.
- Migrations, access rules and [kudos-database-rules.md](kudos-database-rules.md) change together, and `pnpm db:types` runs afterwards.

## Text and rich content

- A user-facing string goes into both message files. English stays marked as unreviewed until a person has read it.
- User content is drawn as React elements. `dangerouslySetInnerHTML` is not used.
- Links are http or https and are checked when stored and again when drawn.
