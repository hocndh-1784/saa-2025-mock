# Local setup

From a fresh copy of the project to a signed-in homepage. The commands come from `package.json` and the scripts they call. They ran on the verifier's machine during the build, but nobody has followed this page from start to finish on a clean machine.

## What you need

- Node. The build was checked with v26.5.0.
- pnpm. The build was checked with 11.9.0.
- A running Docker daemon. The verifier used OrbStack.
- Free ports 3000 for the app and 54321 for the Supabase API. The browser tests use 3100 and 3101.

No global package is installed. The Supabase CLI and Playwright come with the project.

## 1. Install

```
pnpm install --frozen-lockfile --ignore-scripts
```

`--ignore-scripts` matches how the project was installed. The build scripts of two dependencies were never approved, and `pnpm-workspace.yaml` still holds pnpm's placeholder text for them.

## 2. Start the local Supabase stack

```
pnpm db:start
```

The first start downloads container images. The script creates a Docker network bound to `127.0.0.1` and stops if that network is bound to anything else.

## 3. Create `.env.local`

Copy the names, then fill in the values in your editor:

```
cp .env.example .env.local
```

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `http://127.0.0.1:54321` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the anon key of the local stack |
| `SUPABASE_SERVICE_ROLE_KEY` | the service role key of the local stack |
| `AUTH_MODE` | `demo` |
| `EVENT_START_AT` | leave empty for normal use |
| `PRELAUNCH_GATE_ENABLED` | `false` |
| `DEMO_ACCOUNT_PASSWORD` | a random value you generate yourself, for example with `openssl rand -hex 24` |

`pnpm exec supabase status` prints the local URL and keys. Run it in your own terminal and keep its output out of chats, logs and screenshots.

You must set `DEMO_ACCOUNT_PASSWORD` yourself. The seed stops and names the variable when it is missing. You never type this password in the app, because the server reads it.

Git ignores `.env.local`. Never commit it. The app does not use the service role key. The seed and the tests do.

## 4. Build the database and seed it

```
pnpm db:reset
```

This drops the local database, applies the migrations and writes the synthetic data. The seed scripts refuse any address except `http://127.0.0.1:54321` and `http://localhost:54321`. The last two lines should report 40 accounts and 162 kudos.

## 5. Open the app

```
pnpm dev
```

1. Open `http://127.0.0.1:3000`. You land on `/login`.
2. Click "LOGIN With Google". A page marked as a local stand-in lists the seeded accounts.
3. Choose `sunner-01@example.test`. You land on the homepage.

| Account | Good for |
|---|---|
| `sunner-01@example.test` | received 50 kudos, three secret boxes to open |
| `sunner-39@example.test` | no activity, so every number is zero |
| `admin-01@example.test` | the account menu with Dashboard |

## Run the tests

Install Chromium inside the project once:

```
PLAYWRIGHT_BROWSERS_PATH=0 pnpm exec playwright install chromium
```

Then:

```
pnpm typecheck
pnpm lint
pnpm test
pnpm check:synthetic
pnpm test:db
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm test:e2e --workers 2
NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=0 pnpm exec playwright test --config playwright.prelaunch.config.ts
```

Leave five minutes between the database run and the regular browser run. The local auth server accepts 30 sign-ins in five minutes and each run uses most of them. Run one Playwright config at a time, because all of them build into `.next`.

## See the countdown page

Values set on the command line win over `.env.local`:

```
PRELAUNCH_GATE_ENABLED=true EVENT_START_AT=2099-01-01T00:00:00+07:00 pnpm dev
```

Every page then leads to `/countdown`. Stop the server and start it without the two values to open the site again.

## When something fails

| What you see | Likely reason |
|---|---|
| "Docker network lookup failed" | the Docker daemon is not running |
| "Missing environment variables: ..." from the seed | the named value is empty in `.env.local` |
| "This local mock answers only on a loopback address." | the app was opened through another host name |
| The login button leaves for Google or ends in an error | `AUTH_MODE` is not exactly `demo` |
| A sign-in fails in a late test | the limit of 30 sign-ins was reached. Wait five minutes |
| Every page leads to `/countdown` | the gate is on and the start is in the future |
| Counts look wrong after a stopped test run | run `pnpm db:reset` |
