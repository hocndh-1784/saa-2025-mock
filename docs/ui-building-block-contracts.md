# UI building block contracts (preparatory)

Written 2026-12-29 while the database stage is blocked. These are isolated presentational components with tests written first. The components are stubs that render nothing, so the tests are expected to fail. No real UI is written until that RED run is observed.

This is not the work of any UI phase. It covers no auth, no persistence, no navigation, no route. The production placeholder route and the existing tests are unchanged.

Content rule: a string is used only when the finished spec row quotes it and the design frame does not contradict it. Images are the generated placeholders in `public/placeholders/`.

## Contracts

### `LoginIntro` · `src/components/login/login-intro.tsx`

Source: screen `GzbNeVGJHz` (Login), spec rows 1.1, 2.2, 2.2.1 and 3.

Props: `logoSrc: string`.

| Output | Source |
|---|---|
| Image named "Sun* Annual Awards 2025" using `logoSrc` | row 1.1 describes the logo by that name |
| Text "Bắt đầu hành trình của bạn cùng SAA 2025." | row 2.2 subtitle |
| Text "Đăng nhập để khám phá!" | row 2.2 tagline |
| One button named "LOGIN With Google", `type="button"`, no handler | row 2.2.1 label |
| Text "Bản quyền thuộc về Sun* © 2025" | row 3, same as frame node `I662:14447;342:1413` |

Left out on purpose: the "ROOT FURTHER" title (row 2.2 names it as a title, the frame draws it as artwork in `662:14395`, and no placeholder exists for it), the language selector (row 1.2, behaviour), the OAuth flow, loading state, error message and the `/todo` redirect (row 2.2.1, behaviour and an open decision).

### `AwardsSectionHeading` · `src/components/homepage/awards-section-heading.tsx`

Source: screen `i87tDx10uM` (Homepage SAA), spec row C1, frame nodes `2167:9070` and `2167:9073`.

No props.

| Output | Source |
|---|---|
| Heading "Hệ thống giải thưởng" | row C1, frame `2167:9073` |
| Text "Sun* annual awards 2025" | row C1, frame `2167:9070` |

Left out: the sub-description "Các hạng mục sẽ được trao giải theo TOP những người xuất sắc nhất." Row C1 quotes it, but the frame's heading block holds only the two text nodes above.

### `AwardCardList` · `src/components/homepage/award-card-list.tsx`

Source: screen `i87tDx10uM`, spec rows C2, C2.1, C2.1.1 to C2.1.3 and C2.2.

Props: `awards: { title: string; imageSrc: string; description?: string }[]`.

| Output | Source |
|---|---|
| A list with one item per award, in the given order | row C2 |
| In each item, a heading with the award title | rows C2.1.2, C2.2 |
| In each item, an image using `imageSrc` | row C2.1.1 |
| The description, only when one is given | row C2.1.3; rows C2.2 to C2.6 quote none |

The tests pass "Top Talent" with the description "Vinh danh top cá nhân xuất sắc trên mọi phương diện" (row C2.1.3, frame `I2167:9075;214:1022`), and "Top Project" with no description (row C2.2).

One choice here is ours: the image's accessible name is the award title. The spec gives no alt text for the thumbnails.

Left out: the "Chi tiết" link and every click target (the hash format is undecided), hover effects, the column count per breakpoint (rows C2 disagree), and the six-award data set itself. In the frame all six cards carry the "Top Talent" sample text, and the spec names the sixth award both "MVP" and "MVP (Most Valuable Person)".

## Extended on 2026-12-30 by the UI phases

The three components keep the outputs above when used with the old props, and their nine tests are unchanged. The screens pass these optional props:

| Component | New optional props | Effect |
|---|---|---|
| `LoginIntro` | `keyVisualSrc`, `copy`, `languageMenu`, `signIn`, `errorMessage` | background picture with the two frame gradients; text in the current language; the language menu in the header; the working sign-in form in place of the inert button; the failure message under the button. It also renders the "ROOT FURTHER" heading as text now, because the artwork is not available (D-67) |
| `AwardsSectionHeading` | `caption`, `title`, `headingLevel` | text in the current language; level 1 on the awards page, where it is the page heading |
| `AwardCardList` | `href` on each award, `detailLabel` | with `href` the whole card is one link and shows the `detailLabel` line; without it the card is plain content as before |

The label and style of the login button live in `src/components/login/login-button-face.ts`, a plain module, so the server component and the client button can share them.

## Deferred screens and parts

- Homepage event summary (screen `i87tDx10uM`, row B2). No reliable content. The spec row quotes "18h30" and "Nhà hát nghệ thuật quân đội", the plan's adopted decisions Q4 and Q13 use different values, and the frame's text layers in that block (`2167:9056` to `2167:9061`) are all named "Comming soon", so the frame cannot settle it from the data read. Nothing was written for it.
- Homepage countdown (rows B1 to B1.3.3). Time-driven behaviour, not static content.
- Awards detail list (screen `zFYDgyj_pD`, rows D.1 to D.6). Four of the six cards in the frame repeat the "Top Talent" sample title, description and values, and on the Top Talent card itself the quantity unit differs between spec ("10 Đơn vị") and frame ("Cá nhân" on `I313:8467;214:3532`). Only the Signature card (`313:8478` onwards) has its own text. Nothing was written for it.

## Test setup notes

- Each test file selects jsdom with a `// @vitest-environment jsdom` line, so `vitest.config.ts` and the env tests keep the Node environment.
- `cleanup` runs in `afterEach` in each file, because Vitest globals are off.
- Assertions use plain `expect`. `@testing-library/jest-dom` is not installed.
- The tests import `@testing-library/react`, which needs its peer `@testing-library/dom` to resolve.

## Expected RED

Run: `pnpm test`. The 13 env tests should stay green. The 9 tests below should fail because the stubs render nothing.

| Test file | Tests | Expected failure |
|---|---|---|
| `src/components/login/login-intro.test.tsx` | 4 | Testing Library cannot find the image "Sun* Annual Awards 2025", the two texts, any button, and the copyright text |
| `src/components/homepage/awards-section-heading.test.tsx` | 2 | cannot find the heading "Hệ thống giải thưởng" or the caption text |
| `src/components/homepage/award-card-list.test.tsx` | 3 | cannot find a list (first test), the image "Top Talent" (second), any list item (third) |

A failure that mentions an import, JSX transform or environment error is a setup problem, not the intended RED.
