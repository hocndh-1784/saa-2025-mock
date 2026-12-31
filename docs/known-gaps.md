# Known gaps

State of 2026-12-31, after the local functional gate, the second screenshot run and the live smoke check passed. The local demo is ready for handoff with the gaps below. The design for closing R-1 and R-2 is in the plan's `reports/proposal-261231-r1-r2-access-mitigation-design.md`. Nothing of it is built. The numbers with `D`, `OQ` and `A` point to `clarifications.md` in the plan folder. R-1 and R-2 are in the plan's `reports/reviewer-261231-phase-17-whole-change-security-review.md`.

This is a training mock for one machine. Do not deploy it or put real data into it.

## Decisions that block production or a submission

They do not stop a demo on this machine with synthetic data.

| Gap | What is needed |
|---|---|
| R-1: a picture that was attached and then removed stays in a bucket every signed-in user can list. Its folder and time can point at the sender of an anonymous kudos | a fix, or the owner's acceptance for the local demo |
| R-2: an account that signs itself up has no profile, but can read all published kudos, lists and pictures through the Supabase API | a profile check in the database, or sign-up turned off |
| D-179, D-188: the hero badge on the profile is missing. It needs the number of different senders, which can reveal an anonymous one | a privacy and product decision. A proposal is in the plan's reports |
| The course rubric, its deadline and the audience are not confirmed | the owner checks them before anything is submitted or shared |

## Security and privacy limits

- Anonymous kudos with pictures are refused. This provisional rule protects the sender and is not approved product behaviour (D-112, D-164).
- Every signed-in user can read and list every picture, including those of a kudos hidden later (D-124).
- The screen prevents a double send, but the server stores a repeated request as a second kudos (D-156).
- A signed-in user can call the database function and the storage API directly and skip the checks of the app. The renderer does not trust stored content for this reason (D-156, D-167).
- There is no upload quota, and dropped pictures are never cleaned up.
- Every server action accepts a body of up to 6 MB (D-171). A signed picture link works for one hour without a session (D-172).
- A few paths that begin like static files skip the proxy. Nothing is served there today (D-156).
- A mention shows the label the sender's browser sent, without a check against the profile. Text made only of invisible characters counts as a message (D-156).
- An impossible date in `EVENT_START_AT`, such as 30 February, rolls forward (D-156).

## Not met or never tried

- Google sign-in was never tried. The local Supabase has no Google provider, and an account without a seeded profile is refused, so "any account can sign in" (LG-6) is not met.
- An expired session was never observed being renewed.
- Only Chromium was used. There was no load test, no screen reader check and no automated accessibility scan.
- The spread of the badge draw over many openings was not measured. The bands of the weights are tested.
- The countdown page and the real gate were tested separately and not together at the moment of the start.

## Product defaults nobody has confirmed

| Question | What the build does |
|---|---|
| OQ-01 Who gets credit for a heart? | the sender of the kudos |
| OQ-02 Which hashtag list is real? | the 13 names of the filter |
| OQ-03 What earns a secret box? | nothing. Boxes come from the seed only |
| OQ-04 When does the form show errors? | "Gửi" stays disabled until the required fields are filled |
| OQ-05 Is "Danh hiệu" a real field? | yes, optional, 100 characters |
| OQ-06 How does an anonymous kudos look? | a nickname or "Ẩn danh", no department, no stars |
| OQ-07 What does the profile list? | kudos sent and received. The number on "Đã gửi (n)" counts sent ones only (D-189) |

OQ-08 is decided: departments are `DEPT-01` to `DEPT-50`. The star-level list (KB-18), "Danh hiệu" (KC-15) and the profile list (PF-6) are provisional as a whole. The lower limit of five characters for a link has no valid example (D-136). Error texts are project wording.

## Differences from the design

No screen was compared with its frame pixel by pixel. The design tool returned no pictures of the frames and no artwork, and its data is an old import that may be out of date.

- Key visuals, logo, award pictures, badges, gift box, flags and avatars are placeholders. The Kudos logo is text.
- No font of the design is loaded.
- Where frame and spec disagree, the spec was followed: the board title, "Mở quà" where the frame says "Mở Secret Box", and no "Tìm kiếm sunner" pill (D-174).
- Spotlight has no dragging and no wheel zoom. Names stand in a fixed layout (D-173).
- Four awards have no description, because the frame holds none.
- Below 1024px the hashtags of a card wrap (D-199). Below 640px the header hides its links, and between 640px and about 900px they scroll sideways (D-86, D-106). None of this has a design.
- Hover and selected colours of several links were not in the design data (D-74).
- The kudos detail, other people's profiles, notifications, the admin area and custom error pages are not built. Their links say "Sắp ra mắt", and a copied kudos link opens the board.

## Smaller faults

- Escape in the hashtag list drops the keyboard focus to the page.
- The text of a card in the feed opens "coming soon" by mouse only.
- After a heart, the pages loaded by scrolling can disappear when someone else added a kudos in between, and older cards keep old heart counts (D-176).
- "Hủy" during a running send closes the form without stopping the send (D-177).
- The secret box can show an old count for a moment. The database refuses the extra opening (D-198).
- The board does not update by itself. There is no realtime channel.
- On a phone-sized window the floating button covers part of the content under it, for example the numbers on the profile. Scrolling the page moves the content out from under it.
- The picture of the gift box starts to load when the dialog opens, so it can appear a moment after the text.

## Limits of the evidence

- Coverage is 89.05% of lines and 78.87% of branches over all instrumented code. The plan's bar of 90% and 80% is for changed logic, which was not measured. SQL is not measured.
- The screenshots were looked at on contact sheets, with close-ups of some. The lower ends of the long pages were checked closely in Vietnamese only. Board and profile pictures end at 15,000 pixels and can lack the footer.
- The ring on a hovered avatar (KB-21) was measured on one avatar of the active Highlight card at 1440 pixels. It is gold on a cream card and hard to see in the picture.
- The live smoke check took one account through the main pages in Vietnamese at 1440 pixels. It sent no kudos and opened no gift.
- The double-send test watches the table for about 2.5 seconds after the form closes.
- Ten unit tests from Phases 13 to 16 and some earlier ones were written with or after their code. The Phase 17 tests passed on their first run.
- The data check and the key search recognise patterns only. The sample name on the profile frame was not checked.
- There is no commit yet, so no history could be checked.
- The editor uses an outdated browser command, and general agents built the later screens instead of the design agents the rules ask for (D-170, D-175, D-196).
- The English texts are unreviewed.
