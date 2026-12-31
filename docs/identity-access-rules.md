# Identity access rules

This file describes who can read and write the identity tables of the local mock. It mirrors `supabase/migrations/20261229171500_identity_schema.sql`. Change both together.

All data is synthetic. The stack runs only on the local machine and is reached at `http://127.0.0.1:54321`.

## Objects

| Object | Columns | Purpose |
|---|---|---|
| `public.departments` | `code`, `sort_order` | 50 synthetic codes, `DEPT-01` to `DEPT-50` |
| `public.profiles` | `id`, `full_name`, `avatar_path`, `department_code`, `title`, `role`, `is_synthetic`, `created_at` | one row per synthetic auth user |
| `public.profile_public` (view) | `id`, `full_name`, `avatar_path`, `department_code`, `title` | what any signed-in user may see of another person |

Constraints that carry a rule: `profiles.role` accepts only `user` or `admin`; `profiles.is_synthetic` accepts only `true`; `profiles.id` references `auth.users(id)` and is removed with it.

## Privileges

Row level security is enabled on both tables. The local stack grants new `public` objects to the API roles by default (`api.auto_expose_new_tables` is unset in `supabase/config.jsonc`, which means on), so the migration first revokes everything from `public`, `anon`, `authenticated` and `service_role`, then grants only the following.

| Role | `departments` | `profiles` | `profile_public` |
|---|---|---|---|
| `anon` | none | none | none |
| `authenticated` | `SELECT` (since `20261230180000_department_read_and_sunner_search.sql`) | `SELECT` | `SELECT` |
| `service_role` | `SELECT` | `SELECT`, `INSERT`, `UPDATE`, `DELETE` | `SELECT` |

There are two policies. `profiles_select_own` is for `SELECT`, to `authenticated`, with `(select auth.uid()) = id`. `departments_read`, added by the later migration named in the table, is for `SELECT`, to `authenticated`, with `using (true)`. No policy exists for insert, update or delete.

## What each role can do

| Role | Reads | Writes |
|---|---|---|
| `anon` (no session) | Nothing. Every request to the three objects is refused with `42501`. | Nothing. |
| `authenticated` (signed-in synthetic user, admin included) | Their own full `profiles` row, `role` included. Every row of `profile_public`, five columns only. Every row of `departments`, which holds a code and a sort order. | Nothing. Insert, update and delete on `profiles` and on `profile_public` are refused with `42501`, their own row included. |
| `service_role` | Everything above. This role bypasses row level security. | `profiles` rows. Used by `scripts/seed-synthetic-accounts.mjs` and the database tests only. The key never reaches the browser. |

Writes are blocked twice for client roles: there is no write privilege, and there is no write policy. Either one alone would be enough to stop the write.

`role` cannot be edited by a client. It lives only in `profiles`, which no client role can write. It is not copied into auth user metadata, and the seed sets it from the fixed account list.

The admin has no extra read or write right in this milestone. The admin reads only their own row, like any other user.

## Why the view runs with owner rights

`profile_public` is created with `security_invoker = false`. A view like this runs with the rights of its owner. The owner is the role that ran the migration, which also owns `profiles`, and a table owner is not subject to that table's row level security. That is the mechanism that lets a signed-in user list every person through the view while the table returns only their own row.

Consequences to keep in mind:

- Every column added to the view becomes readable by every signed-in user. `role`, emails and anything private must stay out.
- The view is simple enough for Postgres to treat it as updatable. Only the missing `INSERT`, `UPDATE` and `DELETE` privileges stop a write through it. Never grant them to a client role.
- `FORCE ROW LEVEL SECURITY` on `profiles` would change what the view returns. Revisit the view before adding it.
- Supabase's advisor reports definer-rights views as a warning. Here it is intended.

## Known gaps

- Local sign-up is enabled without email confirmation (`auth.enable_signup` is true in `supabase/config.jsonc`). An account created that way has no `profiles` row, yet it holds the `authenticated` role. It can read `profile_public` and, since the Kudos migrations, also the board views, the lists, the departments and the image bucket, and it can upload into its own folder. The app treats such a session as signed out, but the database does not. The data is synthetic and the stack is bound to loopback, so nothing real leaks. Open: require a profile row in the views and storage rules, or turn sign-up off (finding R-2 in [known-gaps.md](known-gaps.md)).
- `departments` was not readable by client roles in this migration. The Phase 10 migration `20261230180000_department_read_and_sunner_search.sql` adds the `SELECT` grant and the policy for signed-in users; `anon` still reads nothing. See `docs/kudos-database-rules.md`.

## Tests that hold these rules

`tests/db/identity-access.db.test.ts` checks every row of the two tables above against the real local stack, with an anonymous client, two signed-in users and the admin. `tests/db/identity-seed-contents.db.test.ts` checks the seeded rows. Run both with `pnpm test:db`.
