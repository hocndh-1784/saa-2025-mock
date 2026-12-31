# Synthetic data

Every person, email, kudos and picture in this project is generated. Nothing was copied from a real account or downloaded. The seed uses fixed constants, so two resets give the same rows.

## What the seed holds

| Data | Amount | Source |
|---|---|---|
| Accounts | 39 users and 1 admin | `scripts/lib/build-synthetic-accounts.mjs` |
| Departments | `DEPT-01` to `DEPT-50`, of which eight are used | a migration |
| Kudos | 160 published and 2 hidden, 3 of them anonymous | `scripts/lib/build-synthetic-kudos.mjs` |
| Pictures of kudos | 15 generated PNG files on three kudos | `scripts/lib/synthetic-image-files.mjs` |
| Secret boxes | 6, of which 4 are unopened | the named cases |
| Prize rows and star-level rows | 12 each | the named cases |

Emails end in `example.test`, a domain that cannot receive mail. Names combine "Sunner" or "Admin", a common given name from a fixed list, and a number. Avatars, badges, the gift box, the logo and the award pictures are placeholders.

The accounts share one password that lives in `.env.local`. It is never printed or sent to the browser.

## Taken from the specs

Award names and values, the 13 hashtags, the six badge names and the rules text are product content of the training specs. The 50 real department codes are not used. The owner asked for the `DEPT` codes instead. The sample person on the profile frame is not used either.

## The check

```
pnpm check:synthetic
```

It reads the text files under `src`, `tests`, `scripts`, `messages`, `docs` and `supabase/migrations` and builds the 40 accounts in memory. It fails on an email outside the reserved domains, a generated-style name that is not on the list, a real-looking avatar, or a bitmap in an unexpected folder.

On 2026-12-31 it read 470 files and 40 accounts and found nothing. The limits of that result:

- The sample name on the profile frame was not checked, because it is not recorded here. It can be passed for one run in `SYNTHETIC_CHECK_FORBIDDEN_NAMES`.
- A real name in free text would not be recognised.
- It cannot look inside a picture. A person has to view the screenshots.
- It does not read the root README, the plan folder or environment files, and it does not search for keys. The verifier ran a separate search for common key patterns over 518 files, which also found nothing.

## Rules for new data

1. Extend the builders in `scripts/lib` and the fixtures in `tests/fixtures` together. A unit test compares them.
2. Mark rows that a test writes and remove them afterwards.
3. Take screenshots from seeded accounts only.
4. Run the check before sharing anything.
