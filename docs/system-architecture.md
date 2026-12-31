# System architecture

State of 2026-12-31. The app is one Next.js server in front of a local Supabase stack. Both listen on `127.0.0.1` only. There is no deployment.

```mermaid
flowchart LR
  B[Browser] --> P[src/proxy.ts]
  P --> R[Pages, server actions, route handlers]
  R --> F[src/features: rules, queries, actions]
  F -->|anon key and the visitor's session| A[Supabase Auth]
  F -->|views and four functions| D[(Postgres with row level security)]
  F -->|private bucket| S[Storage]
  X[Seed scripts and tests] -->|service role key| D
```

The browser holds no Supabase client. Session cookies are `httpOnly`. A unit test fails when code under `src/` that belongs to the app mentions the service role key.

## A request

`src/proxy.ts` runs before pages, actions and route handlers:

1. A Host header other than `localhost` or `127.0.0.1` gets status 400.
2. The prelaunch gate compares `EVENT_START_AT` with the server clock. While the site is locked, every path except `/countdown`, `/api/event-start` and static files goes to `/countdown`, and no session is read.
3. Otherwise the session is refreshed and the visitor is checked with `getUser()` and their own `profiles` row. Without a row they count as signed out.
4. Signed-out visitors go to `/login`. Signed-in visitors who open `/login` go to `/`.

Pages and server actions check the visitor again, so the proxy is not the only guard.

## Sign-in

"LOGIN With Google" starts a server action. With `AUTH_MODE=demo`, the exact local Supabase address and a loopback host, it opens `/auth/demo-provider`. That page accepts seeded addresses only and signs in on the server with a shared password. In every other case the action goes to Google. That branch is written and unit tested but was never tried, and an account without a seeded profile would be refused. Details are in [auth-session-contracts.md](auth-session-contracts.md).

## Database access

No client can read or write an activity table directly. A signed-in user reads through views and changes data through three functions:

| Function | Guards |
|---|---|
| `send_kudo` | receiver, lengths, one to five hashtags, five images at most, no images when anonymous |
| `toggle_heart` | one heart per person, none on an own or hidden kudos, a lock per kudos |
| `open_secret_box` | only the caller's own box, a row lock so that two calls never open the same one |

A fourth function, `search_sunners`, only reads. The functions take the caller from the session and never from an argument. The rules are in [kudos-database-rules.md](kudos-database-rules.md) and [identity-access-rules.md](identity-access-rules.md).

## A kudos from the form to the board

1. The editor turns its content into a small JSON document of paragraphs, lists, quotes, mentions, links and three text styles.
2. Pictures go through a server action that checks the size and the leading bytes and stores them under the sender's folder in a private bucket.
3. The send action runs the document through a strict schema. An unknown node, mark or key is refused. The plain text is derived on the server.
4. `send_kudo` checks again and writes all rows in one transaction.
5. `/kudos` and `/profile` are rendered again. Cards draw the document as React elements, never as raw HTML, and each link is checked for http or https once more.

The schema of step 3 belongs to the app. Someone with a session can call the database function directly and skip it, which is why step 5 trusts nothing.

## Anonymous kudos

The database keeps the real sender. The view `kudo_cards` blanks the sender for everyone else before it joins the profile, and the card mapping drops it again for every viewer. Image paths start with the uploader's id, so anonymous kudos with images are refused. This is a provisional local rule. A picture that was attached and removed still stays in the bucket, which is an open finding (R-1). The hero badge is left out for a related reason. See [known-gaps.md](known-gaps.md).

## Countdown

`GET /api/event-start` is public and returns only the start and the server time. The page counts from the server's clock and asks for `/` once at zero. The server decides whether the lock is lifted.

## State on the client

Dialogs share one modal context. Filters live in the address, so a reload keeps them. There is no realtime channel: a screen changes after the visitor's own action or a new navigation.
