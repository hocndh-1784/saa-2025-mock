# Demo outline

A plan for one local recording in two states: the site locked before the event, and the site open. The recording itself is not made, and nothing is uploaded or shared.

A smoke check on 2026-12-31 at 07:28 ICT touched parts of part 2 and passed: the route guard, sign-in as `sunner-01`, homepage, awards, board, avatar hover, the compose form, the unopened gift box, and the profile after a reload. Its 21 second video is `.takumi/state/final-live-evidence/local-demo-smoke.webm`. It sends no kudos, opens no gift and skips part 1, so it cannot replace this recording. What to capture as evidence is in [grading-evidence-checklist.md](grading-evidence-checklist.md).

## Before recording

1. Stop any running app or browser test, then run `pnpm db:reset`.
2. Use a clean browser profile with no autofill, bookmarks or work accounts, and a window 1440 pixels wide.
3. Keep `.env.local`, terminals with keys and other projects off the screen.
4. Say at the start that this is a local mock with synthetic people and placeholder artwork, and that the sign-in page is a stand-in for Google.

## Part 1: the site is locked

Start the app with a start a few minutes ahead. Replace the time with one of your own:

```
PRELAUNCH_GATE_ENABLED=true EVENT_START_AT=<today>T<a few minutes from now>:00+07:00 pnpm dev
```

| Step | Show | Criteria |
|---|---|---|
| 1 | open `/` and `/kudos`; both lead to the countdown | CD-1 |
| 2 | the title, the three blocks and no header or footer | CD-2 |
| 3 | `/api/event-start` answers with the start and the server time only | CD-3 |
| 4 | at zero the page leaves for the homepage and the sign-in guard sends the visitor to `/login` | CD-4 |

Step 4 is worth recording. The tests prove the page and the gate separately, and this shows them together. If it does not work, record that as a finding.

## Part 2: the site is open

Stop the server and run `pnpm dev` without the two values.

| Step | Account | Show | Criteria |
|---|---|---|---|
| 1 | none | `/kudos` leads to `/login`; change the language; cancel one sign-in and see the message | CM-7, LG-5, LG-8 |
| 2 | `sunner-01` | sign in, homepage, an award card that opens its award, the award menu | LG-4, HP-4, AW-2 |
| 3 | `sunner-01` | the board: Highlight arrows, two filters, a heart that survives a reload, Copy Link | KB-2, KB-3, KB-7, KB-9, KB-10 |
| 4 | `sunner-01` | write a kudos with bold text, a link, two hashtags and a generated picture; it is first in the feed | KC-4 to KC-10 |
| 5 | `sunner-01` | send an anonymous kudos without attaching a picture at any point (R-1 in the known gaps) | KC-8 |
| 6 | `sunner-02` | in a second profile, the anonymous kudos shows no sender | KB-22 |
| 7 | `sunner-01` | open a secret box on the board, then see the badge and the numbers on the profile | SB-2, PF-2, PF-8 |
| 8 | `sunner-01` | the rules panel, and from it the compose form | RL-1, RL-3 |
| 9 | `admin-01` | Dashboard in the menu, which announces "coming soon" | CM-12 |
| 10 | any | log out and open `/profile` again | CM-6 |

Use a picture made for the demo, never a photo.

## Say these limits aloud

- Google sign-in was never tried, and accounts outside the seed are refused.
- An anonymous kudos with a picture is refused. This is a provisional rule that protects the sender.
- The profile has no hero badge, because its number could reveal an anonymous sender.
- Pictures and logos are placeholders, and the English text is unreviewed.
- This is no production system. [known-gaps.md](known-gaps.md) lists the security limits.

## Afterwards

Watch the whole recording for keys, real names and private windows. Ask the owner before it goes anywhere.
