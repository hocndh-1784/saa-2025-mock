# Draft course report

Draft of 2026-12-31. It has not been submitted. The owner has to read it, fill in the marked fields and approve it first.

| Field | Value |
|---|---|
| Participant | to be filled in by the owner |
| Track and deadline | to be checked against the current rubric |
| Time spent | to be filled in by the owner from their own record. No figure was measured |
| Repository and recording | none created or shared |

## What was built

A local web mock of SAA 2025, built from screen specs: Login, Homepage, the award page, the Sun* Kudos board, the compose form with its link dialog, the profile, the rules panel, the secret box and the countdown before the event. It uses Next.js, TypeScript, Tailwind CSS and a local Supabase stack. All data is synthetic.

## How AI was used

The work followed a written plan of 17 phases with 116 acceptance criteria. AI agents drafted the plan, the tests, the code and the reviews. Agents that could not run commands wrote the files. A separate verifier ran every command and kept the record of results. For most behaviour the failing tests were observed before the code was written. Some tests came later, and the plan marks them.

Three examples show what this found:

- The first journey over two pages showed that the logo opened the homepage at scroll position 2914 and not at the top. The cause was in the handling of award links, and the fix has its own tests.
- A review noticed that picture paths begin with the uploader's id, so an anonymous kudos with a picture would name its sender. The database now refuses that combination until someone decides on a better rule.
- Two checks at 375 pixels failed after a review by reading had found nothing. Card hashtags ran past the page edge. They now wrap on narrow windows, and the tests stayed as they were.

## Results

On 2026-12-31 at 06:41 ICT the full local run was recorded with exit code 0 for every command. It covers 1,552 functional tests.

| Check | Result |
|---|---|
| Unit and component tests | 953 of 953 |
| Database tests on a real local Supabase | 296 of 296 |
| Chromium tests, site open | 285 of 285 |
| Chromium tests, site locked | 18 of 18 |
| Coverage of the instrumented code | 89.05% of lines, 78.87% of branches |

Two further checks are not part of the 1,552:

- At 07:24, 68 screenshot tests passed and wrote 174 pictures: 29 states at three widths in two languages. They are in `.takumi/state/milestone-2-screenshots/`.
- At 07:28 the app was built and started on `127.0.0.1:3000`, and a smoke check walked through the main pages without a page error. It left 11 pictures and a 21 second video in `.takumi/state/final-live-evidence/`. The video does not show every required feature.

Of the 116 criteria, 86 passed, 17 are proven in part, 12 rest on unconfirmed defaults and one is not met. One of the 86, the ring on a hovered avatar, was checked in the running app and not by a test. The coverage figure is for all instrumented code. It does not show whether the plan's bar for changed code was reached.

## What is not done

- Real Google sign-in was never tried, and "any account can sign in" is not met.
- The artwork is synthetic. No screen was compared with its frame pixel by pixel.
- The recording for a submission is not made. The English texts and the sample name on the source frame were not checked.
- The hero badge is left out for privacy reasons.
- The last review found that a picture removed from the form stays in storage and can point at an anonymous sender. This is open.
- Known security limits make this unsuitable for production. They are in [known-gaps.md](known-gaps.md).

## Lessons

- A test that crosses pages finds faults that tests of single pages miss.
- A rule about anonymity has to cover paths, counts and lists as well as names.
- Reading code is no substitute for running it. The hashtag fault passed a review and failed in the browser.
- A passing screenshot run says little until someone looks at the pictures. The first run passed with an empty gift box in six of them, because it did not wait for the image.
- A gap written down early is easier to decide on than an invented answer.
