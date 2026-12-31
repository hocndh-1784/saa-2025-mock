# SAA 2025 web grading evidence (local checklist)

Draft of 2026-12-30, status updated 2026-12-31 ICT. This is a recording plan, not a submitted report or a claim that later phases pass. The authoritative implementation trace is the Takumi screen map and acceptance criteria; the observed test results are in [verification-status.md](verification-status.md).

## Delivery and privacy
- [Oct 15 trainer/organizer reply](https://sun-asterisk.enterprise.slack.com/archives/C0AJMR7F90W/p1792029922357659): Vercel or a detailed required-feature recording was permitted in that web demo conversation. Verify applicability to Hendrix's current track and deadline against the [current rubric](https://docs.google.com/spreadsheets/d/18zWwtrlYuzK_wExzLS8JPgh2nsHT8x6KFzVujA0JkCQ/edit?gid=1517961581) before relying on video-only. The rubric needs authentication; deadline not verified.
- [Oct 19 submission checklist](https://sun-asterisk.enterprise.slack.com/archives/C0AJMR7F90W/p1792385523658679) explicitly forbids a public/external repository. Named trainer accounts are chienpv-3590, binhpt-3177, daolq-2712; invitation expiry was seven days. Form's public-repo wording was flagged as misleading. Create/share a private repo and internal Sun* Drive recording only after owner approves exact destination/audience. No upload, repo share or [final report](https://docs.google.com/forms/d/e/1FAIpQLSd4oL7TJOWPuZSrqeeENX2TwfwTLtWHZzeheBaghe8U7DqnnA/viewform) submission yet.
- Use only synthetic users/data; avoid recording secrets, browser autofill, session tokens, work accounts, internal unrelated material. Mark local demo provider versus real Google OAuth, placeholder visuals versus original design. Do not weaken access or change production prelaunch settings for review.

## One evidence recording, in two deterministic local states

"Tests pass" below means the full local run of 2026-12-31, 06:41 ICT. Every state also has screenshots from the 07:24 run at three widths in two languages. The detailed recording this table describes is not made.

| State or shot | Mapped acceptance | Show and verify | Status on 2026-12-31 |
|---|---|---|---|
| Sign-in, locale, shell | LG-1–9, CM-2–6, CM-11 | Seeded local sign-in, VN/EN, refresh, protected-route denial and logout; real Google callback not configured | Tests pass with the stand-in provider. LG-6 (any account) not met, Google never tried |
| Homepage and Awards | HP-1–11, AW-1–10 | Navigation, anchors, whole-page scroll on return, browse awards; show 375/768/1440 if useful | Tests pass; visual assets synthetic |
| Prelaunch state | CD-1–6 | Gate enabled with supported future local fixture, countdown, safe endpoint and route denial, then post-launch access with separate supported local config. No fake production launch | Gate, API and countdown tests pass (18 in the locked state). The countdown and the real gate were not tested together at the start time |
| Kudos live board | KB-1–24 | Highlight, stored rows, filter (hashtag/department), paging, react/unreact and persist after reload, anonymous sender stays private; use synthetic data | Tests pass. Avatar hover (KB-21) seen in the running app at 07:28; the star-level list (KB-18) is provisional |
| Compose | KC-1–15, AL-1–5 | Named kudos, links, tags, supported image upload, validation and pending submit; verify stored item after reload; anonymous text only until product decision | Tests pass. Anonymous kudos with pictures are refused (provisional). A removed picture can point at an anonymous sender (R-1, open) |
| Own Profile and role menu | PF-1–8, CM-12 | Own activity and stats, role-specific menu and appropriate denial, flag incomplete spec instead of inventing behavior | Tests pass. Hero badge missing on purpose (D-179, open). Avatars load in the new pictures |
| Rules/Secret Box | RL-1–4, SB-1–7 | Rules modal to compose; eligible synthetic account opens box once and state persists, no duplicate award | Tests pass. The unopened box shows in all six new pictures |
| Final gate | Phase 17 | Full test summaries, reproducible local build, review of security/privacy, missing artwork/requirements/defaults, human review required before external sharing | Local demo ready for handoff. For production or a submission: decisions on R-1, R-2 and D-179, real Google sign-in, comparison with the frames, and the rubric check |

## Evidence of engineering process
- Capture the actual original RED for the Awards-to-Homepage navigation: scrollTop 2914 rather than 0 (14:50 ICT). Explain targeted route-arrival fix; final integrated 169/169 Chromium pass (15:52 ICT). Do not label a test-only correction as a product bug.
- Capture the Phase 10 readiness-probe issue: root redirects to not-yet-built countdown (404), public event-start endpoint 200, corrected only Playwright setup and 11/11 prelaunch pass. No weakening of assertions. 
- Latest verified suite, 2026-12-31 06:41 ICT: 953 unit, 296 on the real local Supabase, 285 regular Chromium and 18 prelaunch Chromium, with typecheck, lint and production build at exit 0. Coverage of all instrumented code is 89.05% of lines and 78.87% of branches; changed code was not measured on its own.
- That suite is 1,552 functional tests. The 68 capture tests below are counted separately.
- Screenshots, 2026-12-31: the first run passed 66 tests with 168 pictures, and looking at them showed an empty gift box and missing avatars. The capture was changed to wait for images. The rerun recorded at 07:24 ICT passed 68 tests with 174 pictures, and both are visible. They are in `.takumi/state/milestone-2-screenshots/`.
- Live smoke check, 07:28 ICT: production build on `127.0.0.1:3000`, 11 pictures and a 21 second video in `.takumi/state/final-live-evidence/`, zero page errors. It is no feature recording for the rubric.
- TDD actual RED and GREEN evidence in verification-status; document test changes, reviewer findings, unresolved D-156 and provisional assumptions. Record only real effort and actual observed outputs; user reviews final report before submission.

## Before any delivery
- Confirm current web-track rubric, deadline and video option; verify all required features in the recording. If live demo required, a clean reviewer browser must access sign-in and post-launch routes. Do not assume seeded login qualifies as real OAuth.
- Review recording, report, source repository and access scope; ask user for explicit approval before any sharing, upload, public deployment or form submission. 
