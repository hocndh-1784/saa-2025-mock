import type { Locator, Page } from "@playwright/test";

import { kudosBoardHeading, main } from "./shell-locators";

// Screen MaZUn5xHXZ with its state screens JWpsISMAaM, WXK5AYB_rG and 7zur22HAsh.
// `boardTexts` quotes the spec rows. Every role, name and attribute below that
// the design does not give is a test-side choice of Phase 11, kept here so one
// edit changes every spec.

export const boardPath = "/kudos";

export const boardTexts = {
  bannerTitle: kudosBoardHeading,
  composePill: "Hôm nay, bạn muốn gửi lời cảm ơn và ghi nhận đến ai?",
  highlightTitle: "HIGHLIGHT KUDOS",
  spotlightTitle: "SPOTLIGHT BOARD",
  allKudosTitle: "ALL KUDOS",
  hashtagFilter: "Hashtag",
  departmentFilter: "Phòng ban",
  noKudos: "Hiện tại chưa có Kudos nào.",
  copyLink: "Copy Link",
  linkCopied: "Link copied — ready to share!",
  viewDetail: "Xem chi tiết",
  anonymous: "Ẩn danh",
  openGift: "Mở quà",
  searchPlaceholder: "Tìm kiếm",
  panZoom: "Pan/Zoom",
  giftList: /10 SUNNER NHẬN QUÀ\s*MỚI NHẤT/,
  starList: /10 SUNNER CÓ SỰ THĂNG HẠNG\s*MỚI NHẤT/,
} as const;

export const statLabels = {
  kudosReceived: "Số Kudos bạn nhận được:",
  kudosSent: "Số Kudos bạn đã gửi:",
  heartsReceived: "Số tim bạn nhận được:",
  boxesOpened: "Số Secret Box bạn đã mở:",
  boxesUnopened: "Số Secret Box chưa mở:",
} as const;

// Row B.3.2 of the spec, the sentence shown for each star level.
export const starSentences = {
  1: "1 hoa thị: Sunner đã nhận được 10 Kudos và bắt đầu lan tỏa năng lượng ấm áp đến mọi người xung quanh.",
  2: "2 hoa thị: Sunner đã nhận được 20 Kudos và chứng minh sức ảnh hưởng của mình qua những hành động lan tỏa tích cực mỗi ngày.",
  3: "3 hoa thị: Sunner đã nhận được 50 Kudos và trở thành hình mẫu của sự công nhận, sẻ chia và lan tỏa tinh thần Sun*.",
} as const;

// Names of controls the design draws as icons only.
export const boardControlNames = {
  previousCard: "Kudos trước",
  nextCard: "Kudos tiếp theo",
  attachment: /^Ảnh đính kèm \d+$/,
} as const;

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const bannerTitle = (page: Page) =>
  main(page).getByRole("heading", { level: 1, name: boardTexts.bannerTitle, exact: true });
// A star image is named by a sentence of row B.3.2, which holds the word "Kudos" too. The logo is
// an image named after Kudos that is no star image and sits in no card.
const outsideCards = (page: Page) => main(page).locator("xpath=.//*[not(ancestor::article)]");
export const kudosLogo = (page: Page) =>
  main(page)
    .getByRole("img", { name: /^(?!\d hoa thị).*kudos/i })
    .and(outsideCards(page))
    .first();
export const composePill = (page: Page) =>
  main(page).getByRole("button", { name: boardTexts.composePill, exact: true });

// A section is a region named by its own heading.
const section = (page: Page, title: string) => main(page).getByRole("region", { name: title, exact: true });
export const highlightSection = (page: Page) => section(page, boardTexts.highlightTitle);
export const spotlightSection = (page: Page) => section(page, boardTexts.spotlightTitle);
export const allKudosSection = (page: Page) => section(page, boardTexts.allKudosTitle);
export const sidebar = (page: Page) => main(page).getByRole("complementary");

export const cardsIn = (scope: Locator) => scope.getByRole("article");
export const feedCards = (page: Page) => cardsIn(allKudosSection(page));
export const activeHighlightCard = (page: Page) => highlightSection(page).locator('article[aria-current="true"]');

// The two filter buttons are the only disclosure buttons of the Highlight header, Hashtag first (B.1.1, B.1.2).
const filterButtons = (page: Page) => highlightSection(page).locator("button[aria-expanded]");
export const hashtagFilter = (page: Page) => filterButtons(page).nth(0);
export const departmentFilter = (page: Page) => filterButtons(page).nth(1);
export const filterChoice = (panel: Locator, value: string) =>
  panel.locator("button").filter({ hasText: new RegExp(`^\\s*#?\\s*${escaped(value)}\\s*$`) });

// The side arrows (B.2.1, B.2.2) and the pager arrows (B.5.1, B.5.3) share these names.
export const previousCard = (page: Page) =>
  highlightSection(page).getByRole("button", { name: boardControlNames.previousCard, exact: true });
export const nextCard = (page: Page) =>
  highlightSection(page).getByRole("button", { name: boardControlNames.nextCard, exact: true });
export const pageLabel = (page: Page) => highlightSection(page).getByText(/^\d+\/\d+$/);

// The heart is a toggle button whose text is the heart count.
export const heartOf = (card: Locator) => card.locator("button[aria-pressed]");
export const copyLinkOf = (card: Locator) => card.getByRole("button", { name: boardTexts.copyLink, exact: true });
export const viewDetailOf = (card: Locator) => card.getByRole("button", { name: boardTexts.viewDetail, exact: true });
export const hashtagOn = (card: Locator, name: string) => card.getByRole("button", { name: `#${name}`, exact: true });
export const thumbnailsOf = (card: Locator) => card.getByRole("button", { name: boardControlNames.attachment });
export const timeOf = (card: Locator) => card.locator("time");

/** A person on a card: a link for the viewer, a button for anyone else, named by the full name. */
export const personOn = (card: Locator, fullName: string) =>
  card
    .getByRole("button", { name: fullName, exact: true })
    .or(card.getByRole("link", { name: fullName, exact: true }))
    .first();

/** The stars of one level: an image named by the sentence of that level. */
export const starsOf = (scope: Locator, level: 1 | 2 | 3) =>
  scope.getByRole("img", { name: new RegExp(`^${level} hoa thị`) });
export const anyStarsIn = (scope: Locator) => scope.getByRole("img", { name: /^\d hoa thị/ });

export const spotlightNode = (page: Page, receiverName: string) =>
  spotlightSection(page).getByRole("button", { name: receiverName, exact: true }).first();
export const spotlightSearch = (page: Page) => spotlightSection(page).getByPlaceholder(boardTexts.searchPlaceholder);
export const panZoomToggle = (page: Page) =>
  spotlightSection(page).getByRole("button", { name: boardTexts.panZoom, exact: true });

/** One row of the statistics: a single element whose whole text is the label and then the number. */
export const statRow = (page: Page, label: string, value?: number) =>
  sidebar(page).getByText(new RegExp(`^${escaped(label)}\\s*${value ?? "\\d+"}$`));
export const openGiftButton = (page: Page) =>
  sidebar(page).getByRole("button", { name: boardTexts.openGift, exact: true });
export const sidebarListItems = (page: Page, title: RegExp) =>
  sidebar(page).getByRole("list", { name: title }).getByRole("listitem");
