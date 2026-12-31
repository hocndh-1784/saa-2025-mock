# SAA 2025 Mock — Demo evidence

This page is the demo entry point for the AI Driven Development Mock project submission. The application itself is a local training mock (Next.js + local Supabase, synthetic data only) and is not deployed to production; the screenshots below were captured from the running local app, and the full test evidence is recorded in [verification-status.md](verification-status.md).

## How to run the demo locally

1. Follow [local-setup.md](local-setup.md) to install, seed and start the local Supabase stack and the app on `127.0.0.1:3000`.
2. Click **LOGIN With Google**. In demo mode this opens a local stand-in page with 40 synthetic accounts, not Google.
3. Choose `sunner-01@example.test` for an account with activity, or `admin-01@example.test` for the admin menu.

## Screens

### Login

![Login EN 1440](local-demo-evidence/login-EN-1440.png)
![Login VN 375](local-demo-evidence/login-VN-375.png)

### Homepage

![Homepage EN 1440](local-demo-evidence/homepage-EN-1440.png)
![Homepage VN 375](local-demo-evidence/homepage-VN-375.png)

### Awards

![Awards EN 1440](local-demo-evidence/awards-EN-1440.png)
![Awards VN 375](local-demo-evidence/awards-VN-375.png)

More variants (EN/VN at 375/768/1440) are in [local-demo-evidence/](local-demo-evidence/).

## Verification summary (2026-12-31)

- 1,552 functional tests passed: 953 unit/component, 296 database tests on a real local Supabase, 285 Chromium browser tests with the site open, 18 countdown/prelaunch Chromium tests.
- Typecheck, lint and production build exit 0. Coverage of instrumented code: 89.05% lines, 78.87% branches.
- 68 screenshot tests passed, producing 174 pictures (29 states × 3 widths × 2 languages), visually inspected.
- Of 116 acceptance criteria: 86 passed, 17 partial, 12 based on unconfirmed defaults, 1 not met. Known limits are listed in [known-gaps.md](known-gaps.md); real Google sign-in was not tried and the artwork is synthetic.
