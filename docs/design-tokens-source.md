# Design token sources

The values in `src/styles/design-tokens.css` were read from MoMorph node styles on 2026-12-29 and 2026-12-30 through the read-only project key. The few that are this project's own choice are listed as such below. Screens are referenced by `screenId` and nodes by Figma node id. Token names are this project's own; MoMorph variable names, where a node carried one, are in the last column.

Things to know before trusting a value:

- The design data is a MoMorph V1 import that was never re-synced with Figma. Each read returned that warning. If Figma differs, Figma wins.
- On text nodes this import reports the text colour under `backgroundColor`. Newer-style nodes use `color: var(--Details-…, #hex)`. Both are read here as text colour. That reading is an assumption and has not been checked against Figma.
- Alpha values arrive as floats such as `0.800000011920929`. They are written as `0.8`. Tracking `0.15000000596046448px` is written as `0.15px`.
- Colours given as `rgba(r, g, b, 1)` are written as hex.

## Screens read

| Screen | screenId | Frame node |
|---|---|---|
| Login | `GzbNeVGJHz` | `662:14387` |
| Homepage SAA | `i87tDx10uM` | `2167:9026` |
| Hệ thống giải | `zFYDgyj_pD` | `313:8436` |
| Sun* Kudos live board | `MaZUn5xHXZ` | `2940:13431` |

## Colour

| Token | Value | Source nodes | MoMorph variable |
|---|---|---|---|
| `--saa-color-page-bg` | `#00101a` | frame background on `662:14387`, `2167:9026`, `313:8436`, `2940:13431` | none |
| `--saa-color-header-bg` | `rgba(16, 20, 23, 0.8)` | `313:8440` (Hệ thống giải), `2940:13433` (Kudos board) | none |
| `--saa-color-header-bg-login` | `rgba(11, 15, 18, 0.8)` | `662:14391` (Login) | none |
| `--saa-color-text-primary-1` | `#ffea9e` | `2167:9073`, `313:8457`, `2940:13457`, `I313:8467;214:2530`; border on `I313:8467;214:2525;81:2442` | `--Details-Text-Primary-1` |
| `--saa-color-text-secondary-1` | `#ffffff` | `3204:10161`, `662:14753`, `2167:9070`, `313:8454`, `I313:8467;214:2531` | `--Details-Text-Secondary-1` |
| `--saa-color-text-secondary-2` | `#999999` | `2940:13473` | `--Details-Text-Secondary-2` |
| `--saa-color-divider` | `#2e3940` | `662:14447` and `354:4323` (footer top border), `2167:9071`, `313:8455`, `2940:13455` | `--Details-Divider` |
| `--saa-color-border` | `#998c5f` | `I2167:9091;186:1597`, `2940:13449`, `2940:13459` | `--Details-Border` |
| `--saa-color-button-primary-bg` | `#ffea9e` | `662:14426` (Login button), `I5022:15169;214:3839` (floating button) | none |
| `--saa-color-button-primary-text` | `#00101a` | `I662:14426;186:1568` | none |
| `--saa-color-button-secondary-bg` | `rgba(255, 234, 158, 0.1)` | `2940:13449`, `2940:13450`, `2940:13459` | `--Details-SecondaryButton-Normal` |

The same header component (`186:1602`) has two backgrounds across frames, so both are kept. The Homepage header `2167:9091` was not read for its background.

## Type

`--saa-font-family` and `--saa-font-weight-bold` come from the text nodes in the table below: every one of them uses `Montserrat` at weight `700`. The reads of 2026-12-30 found weight 400 on the award card title and description and three more families, listed under "Missing, not invented". The `sans-serif` fallback in `--saa-font-family` is a CSS fallback added by this project.

| Token group | Size / line / tracking | Source nodes |
|---|---|---|
| `--saa-type-57-*` | 57px / 64px / -0.25px | `2167:9073`, `313:8457`, `2940:13457` |
| `--saa-type-28-*` | 28px / 36px / not given | `2940:13473` |
| `--saa-type-24-*` | 24px / 32px / 0 | `2167:9070`, `313:8454`, `2940:13454`, `3204:10156`, `I313:8467;214:2530` |
| `--saa-type-22-*` | 22px / 28px / 0 | `I662:14426;186:1568` |
| `--saa-type-20-size`, `--saa-type-20-line` | 20px / 32px / not given | `3204:10161` |
| `--saa-type-20-line-login`, `--saa-type-20-tracking-login` | 20px / 40px / 0.5px | `662:14753` |
| `--saa-type-16-size`, `--saa-type-16-line`, `--saa-type-16-tracking-body` | 16px / 24px / 0.5px | `I313:8467;214:2531` |
| `--saa-type-16-tracking-label` | 16px / 24px / 0.15px | `I662:14391;186:1696;186:1821;186:1439`, `I2940:13459;186:2760` |

## Layout and spacing

| Token | Value | Source nodes |
|---|---|---|
| `--saa-size-frame-width` | 1440px | `662:14387`, `313:8436`, `2940:13431`. Homepage `2167:9026` is 1512px wide |
| `--saa-size-content-width` | 1152px | `313:8453`, `2940:13453`, `3204:10152` |
| `--saa-size-header-height` | 80px | `662:14391`, `313:8440`, `2940:13433` |
| `--saa-space-page-gutter` | 144px | horizontal padding on `662:14391`, `662:14393`, `313:8449` |
| `--saa-space-page-padding-y` | 96px | vertical padding on `662:14393`, `313:8449` |
| `--saa-space-section-gap` | 120px | gap on `662:14393`, `313:8449`, `2940:13434` |
| `--saa-space-header-padding-y` | 12px | `662:14391` |
| `--saa-space-footer-padding-y`, `--saa-space-footer-padding-x` | 40px, 90px | `662:14447`, `354:4323` |

Smaller gaps seen on nodes (2, 4, 8, 10, 16, 24, 32, 40, 64 and 80px) are not tokenised. They sit on Tailwind's 4px scale, except 2px and 10px, and each UI phase reads the exact gap from its own nodes.

## Radius and shadow

| Token | Value | Source nodes |
|---|---|---|
| `--saa-radius-4` | 4px | `I662:14391;186:1696;186:1821`, `I2167:9091;186:1597`, `2940:13459` |
| `--saa-radius-8` | 8px | `662:14426`, `3204:10152` |
| `--saa-radius-16` | 16px | `I313:8467;214:2526`, `I3390:10349;313:8416` |
| `--saa-radius-24` | 24px | `I313:8467;214:2525;81:2442` |
| `--saa-radius-68` | 68px | `2940:13449`, `2940:13450` |
| `--saa-radius-100` | 100px | `I5022:15169;214:3839`, `I2167:9091;186:2101;186:2089` |
| `--saa-shadow-award-thumb` | `0 4px 4px 0 rgba(0, 0, 0, 0.25), 0 0 6px 0 #fae287` | `I313:8467;214:2525` |

## Values added on 2026-12-30 for the login, shell, homepage and awards screens

Read the same way, through the read-only key. The dropdown and floating-button screens are separate small frames, so they are named by `screenId`.

| Token | Value | Source |
|---|---|---|
| `--saa-color-container-2` | `#00070c` | dropdown panel background on `hUyaaugye2` and `z4sCl3_Qtk`, variable `--Details-Container-2` |
| `--saa-color-menu-item-selected-bg` | `rgba(255, 234, 158, 0.2)` | selected language item on `hUyaaugye2` |
| `--saa-color-close-button-bg` | `#d4271d` | close button on `Sv7DFwBw1h` |
| `--saa-color-kudos-block-bg` | `#0f0f0f` | `3390:10349` on `i87tDx10uM` |
| `--saa-gradient-login-left` | `linear-gradient(90deg, #00101a 0%, #00101a 25.41%, rgba(0, 16, 26, 0) 100%)` | `662:14392` |
| `--saa-gradient-login-bottom` | `linear-gradient(0deg, #00101a 22.48%, rgba(0, 19, 32, 0) 51.74%)` | `662:14390` |
| `--saa-gradient-countdown-tile` | `linear-gradient(180deg, rgba(255, 255, 255, 0.5) 0%, rgba(255, 255, 255, 0.05) 100%)` | tile rectangle inside `2167:9035`. The node gives `linear-gradient(180deg, #fff 0%, rgba(255, 255, 255, 0.1) 100%)` at opacity 0.5; the token is that gradient with the opacity multiplied in, so the digit on top stays opaque |
| `--saa-type-49-size` | 49px | countdown digit inside `2167:9035`, given as 49.152px and rounded |
| `--saa-type-36-*` | 36px / 44px / 0 | `I313:8467;214:2538` (quantity), and the prize amount of the same block |
| `--saa-type-14-*` | 14px / 20px / 0.1px | `I2167:9091;186:1593;186:1439` (header link), `313:8499` |
| `--saa-type-14-tracking-award-menu` | 0.25px | `I313:8460;186:1502` |
| `--saa-shadow-selected-text` | `0 4px 4px rgba(0, 0, 0, 0.25), 0 0 6px #fae287` | text shadow on `I313:8460;186:1502` |
| `--saa-size-content-width-homepage` | 1224px | `3390:10349` and the header content of `2167:9091` (1512px frame, 144px padding each side) |
| `--saa-size-kudos-block-width` | 1120px | block inside `3390:10349` |
| `--saa-size-award-thumb` | 336px | `2167:9075`, `I313:8467;214:2525` |
| `--saa-size-award-menu-width` | 178px | `313:8459` |

Values used straight from nodes without a token: header groups (`2167:9091`: gaps 64, 24 and 16px, link padding 16px, selected link `border-bottom: 1px solid #ffea9e` on `I2167:9091;186:1579`, account button 40x40 with a 1px border, language button 108x56); dropdown panels (padding 6px, radius 8px, items 56px high); countdown (`2167:9035`: units 40px apart, tiles 51x82, 14px apart, radius 8px, border 0.5px); event info (`2167:9053`: gap 8px, 60px between the two facts); hero buttons (`2167:9062`: 40px apart, padding 16px 24px, radius 8px); award card (`2167:9075`: gap 24px, text gap 4px, title and description at weight 400); Kudos block (content 457px wide, gaps 32 and 16px); footer (`5001:14800`: logo 69x64, groups 80 and 48px apart); floating button (`5022:15169`: 64px high, `right: 19px`; open state on `Sv7DFwBw1h`: 20px apart, actions 64px high, close 56x56); awards page (`313:8458`: menu at x 144, list at x 443 and 853px wide; `313:8459` gap 16px; `313:8460` padding 16px, gap 4px, selected `border-bottom: 1px solid #ffea9e`; `313:8466` and `313:8467` gap 80px; `I313:8467;214:2803` gap 40px; `313:8498` gap 8px). The "Hoặc" text `313:8499` is given as `#2e3940`; the screen uses `--saa-color-text-secondary-2` for it because that value cannot be read on the page background (D-95).

Project choices, not read from any node:

| Token or value | Value | Why |
|---|---|---|
| `--saa-space-page-gutter-fluid` | `clamp(16px, 10vw, 144px)` | 144px at the 1440px frame, smaller on narrower windows. No narrow frame exists |
| `--saa-space-footer-padding-x-fluid` | `clamp(16px, 6.25vw, 90px)` | 90px at 1440px, same reason |
| `--saa-size-footer-content-width` | 1332px | the 1512px homepage frame less 90px on each side |
| floating button `bottom` | 42px | the frame gives only its place in a 1024px tall view (y 918 to 982) |
| header link gap in the footer row | 8px minimum | the frame's wider gaps return from `justify-between` at 1440px; a larger minimum would wrap the row |
| award picture below 1280px | 240px wide from 768px, full width up to 336px below 768px | no narrow frame exists |
| award menu scroll offset | 104px from 1024px, 176px below | header height plus room for the sticky menu row |
| line that decides the award in view | 40% of the window height | behaviour choice for AW-5 |

## Missing, not invented

- Breakpoints. Only desktop frames exist (1440px and 1512px wide) and no spec gives a breakpoint value. No breakpoint token is defined. The UI uses Tailwind's 640, 768, 1024 and 1280px steps; 768 and 1024 are the whiteboard proposals of HP-7 and AW-10 (D-78).
- File-level variables. `list_file_variables` needs the Figma file key, which is masked in this environment, so only the variable names that appear inside node styles are known.
- Fonts. Montserrat is named by almost every text node and is not loaded, so the browser falls back to its sans-serif font unless Montserrat is installed on the machine. Three more families were seen and are not loaded either: "Digital Numbers" on the countdown digits (a monospace stand-in is used), "Montserrat Alternates" on the homepage footer copyright and "SVN-Gotham" inside the KUDOS logo artwork. Loading any of them needs either a download at build time or a font file in the repository, and neither was approved.
- Hover, focus, pressed and disabled colours. No node read here carried a state variant, except that the frame draws one hero button filled. The hover fill `rgba(255, 234, 158, 0.1)` on links and menu items, the 2px gold focus outline and the 70% opacity of the pending login button are project choices.
- Cover gradients on the homepage and awards key visuals (`313:8439` and the homepage cover). Only the two login gradients were read.
- The award picture on the awards page: node `I313:8467;214:2525` gives the shadow and `mix-blend-mode: screen`. Border and 24px radius are taken from its inner node `I313:8467;214:2525;81:2442`, read on 2026-12-29. The blend mode is not applied to the placeholder.
- Icons and artwork. MoMorph returns no image bytes: see "Missing visuals" in `ui-acceptance-tests.md`.

## Placeholder asset sizes

Used by `scripts/generate-placeholder-assets.mjs`. MoMorph returns no image bytes, so each file is a generated SVG marked "PLACEHOLDER".

| Asset | Size | Source node |
|---|---|---|
| `logo.svg` | 52x48 | `I662:14391;178:1033` on `GzbNeVGJHz` |
| `key-visual-login.svg` | 1441x1022 | `662:14388` on `GzbNeVGJHz` |
| `key-visual-homepage.svg` | 1512x1392 | `2167:9028` on `i87tDx10uM` |
| `key-visual-awards.svg` | 1440x547 | `313:8437` on `zFYDgyj_pD` |
| `key-visual-kudos.svg` | 1440x512 | `2940:13432` on `MaZUn5xHXZ` |
| `kudos-banner.svg` | 1120x500 | `I3390:10349;313:8416` on `i87tDx10uM` |
| `award-<slug>.svg`, six files | 336x336 | `I313:8467;214:2525;81:2442` on `zFYDgyj_pD`. Only the Top Talent thumbnail was read; the other five reuse its size |
| `avatar-NN.svg`, eight files | 64x64, round | `I2940:13464;335:9443;256:4734` on `MaZUn5xHXZ` |

Not generated yet: the badge set. On `b1Filzi9i6` the badge instances measure 80x88 (`3204:6082`) and 80x104 (`3204:6087`) including their caption, and the image node inside was not read. The count of eight avatars is this project's choice.
