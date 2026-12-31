import { expect, test, type Page, type Route } from "@playwright/test";

import enMessages from "../../messages/en.json";
import { syntheticAccounts } from "../fixtures/synthetic-accounts";
import {
  bottomOf,
  boxOf,
  centreXOf,
  centreYOf,
  expectColour,
  expectNear,
  isSameColour,
  paintedBackgroundOf,
  rightOf,
  type Rgba,
} from "./support/layout-box";
import { jumpToBottom, scrollTop } from "./support/page-scroll";
import {
  choicesIn,
  copyrightVi,
  expectMenuClosed,
  footer,
  header,
  languageButton,
  logoName,
  main,
  openMenu,
  provisionalNoticeText,
  quickActionsButton,
  tabTo,
  waitForHydration,
} from "./support/shell-locators";
import { loginButton, signInAs } from "./support/sign-in-as";

// Screen GzbNeVGJHz (Login), frame node 662:14387. Strings are quoted from
// spec rows 1 to 3; sizes and colours from the frame nodes named beside them.

const account = syntheticAccounts[5];
const subtitle = "Bắt đầu hành trình của bạn cùng SAA 2025.";
const tagline = "Đăng nhập để khám phá!";
const signInFailed = "Đăng nhập không thành công. Vui lòng thử lại.";
const providerPage = /\/auth\/demo-provider$/;
const white: Rgba = [255, 255, 255, 255];
const pageBackground: Rgba = [0, 16, 26, 255];

const exactLoginButton = (page: Page) => page.getByRole("button", { name: "LOGIN With Google", exact: true });
const rootFurther = (page: Page) => page.getByRole("heading", { level: 1, name: "ROOT FURTHER", exact: true });
const logo = (page: Page) => header(page).getByRole("img", { name: logoName, exact: true });
const keyVisual = (page: Page) => page.locator('img[src*="key-visual-login"]');

async function holdSignInPosts(page: Page) {
  const held: Route[] = [];
  let posts = 0;
  await page.route("**/login", async (route) => {
    if (route.request().method() !== "POST") {
      await route.continue();
      return;
    }
    posts += 1;
    held.push(route);
  });
  return {
    posts: () => posts,
    async release() {
      for (const route of held.splice(0)) {
        await route.continue();
      }
    },
  };
}

test.describe("what the login screen shows (LG-1)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
  });

  test("a header with the logo and the language button set to VN", async ({ page }) => {
    await expect(header(page)).toBeVisible();
    await expect(logo(page)).toBeVisible();
    await expect(languageButton(page)).toHaveText("VN");
    await expect(languageButton(page)).toHaveAttribute("aria-expanded", "false");
  });

  test("the key visual as a decorative image and ROOT FURTHER as the page heading", async ({ page }) => {
    await expect(rootFurther(page)).toBeVisible();
    await expect(keyVisual(page)).toHaveCount(1);
    await expect(keyVisual(page)).toHaveAttribute("alt", "");
  });

  test("the subtitle and the tagline in Vietnamese", async ({ page }) => {
    await expect(main(page).getByText(subtitle, { exact: true })).toBeVisible();
    await expect(main(page).getByText(tagline, { exact: true })).toBeVisible();
  });

  test("one login button named exactly LOGIN With Google that carries the Google icon", async ({ page }) => {
    const button = exactLoginButton(page);

    await expect(button).toBeEnabled();
    await expect(main(page).getByRole("button")).toHaveCount(1);
    await expect(button.locator("img, svg")).toHaveCount(1);
  });

  test("the copyright line in the footer", async ({ page }) => {
    await expect(footer(page)).toHaveText(copyrightVi);
  });

  test("no provisional notice, no floating button and no account controls", async ({ page }) => {
    await expect(header(page)).toBeVisible();
    await expect(page.getByText(provisionalNoticeText)).toHaveCount(0);
    await expect(quickActionsButton(page)).toHaveCount(0);
    await expect(header(page).getByRole("button")).toHaveCount(1);
    await expect(header(page).getByRole("link")).toHaveCount(0);
  });
});

test.describe("starting the sign-in", () => {
  test("the button shows loading and is disabled until the provider page opens (LG-2)", async ({ page }) => {
    await page.goto("/login");
    const button = loginButton(page);
    await waitForHydration(button);
    const signIn = await holdSignInPosts(page);

    await button.click();

    await expect(button).toBeDisabled();
    await expect(button).toHaveAttribute("aria-busy", "true");
    await expect.poll(signIn.posts).toBe(1);
    await signIn.release();
    await expect(page).toHaveURL(providerPage);
  });

  test("a second click while loading sends no second request (LG-3)", async ({ page }) => {
    await page.goto("/login");
    const button = loginButton(page);
    await waitForHydration(button);
    const signIn = await holdSignInPosts(page);

    await button.click();
    await expect(button).toBeDisabled();
    await button.click({ force: true });

    await expect.poll(signIn.posts).toBe(1);
    await signIn.release();
    await expect(page).toHaveURL(providerPage);
    expect(signIn.posts()).toBe(1);
  });

  test("a failed sign-in shows the message under the button and leaves the button usable (LG-5)", async ({ page }) => {
    await page.goto("/login?error=auth");

    const message = page.getByRole("alert").filter({ hasText: signInFailed });
    const button = exactLoginButton(page);
    await expect(message).toHaveText(signInFailed);
    await expect(button).toBeEnabled();
    await expect(button).not.toHaveAttribute("aria-busy", "true");

    const [buttonBox, messageBox, footerBox] = [await boxOf(button), await boxOf(message), await boxOf(footer(page))];
    expect(messageBox.y).toBeGreaterThanOrEqual(bottomOf(buttonBox));
    expect(bottomOf(messageBox)).toBeLessThanOrEqual(footerBox.y);
  });

  test("the page without the error parameter shows no error message (LG-5)", async ({ page }) => {
    await page.goto("/login");

    await expect(loginButton(page)).toBeEnabled();
    await expect(page.getByText(signInFailed)).toHaveCount(0);
  });
});

test.describe("language on the login screen", () => {
  test("the menu offers exactly VN and EN (row 1.2)", async ({ page }) => {
    await page.goto("/login");

    const panel = await openMenu(languageButton(page));

    await expect(choicesIn(panel)).toHaveText(["VN", "EN"]);
  });

  test("choosing EN changes every text at once, keeps the two fixed labels and survives sign-in (LG-8)", async ({
    page,
    context,
  }) => {
    await page.goto("/login");
    const trigger = languageButton(page);
    const panel = await openMenu(trigger);

    await choicesIn(panel).filter({ hasText: "EN" }).click();

    await expect(trigger).toHaveText("EN");
    await expectMenuClosed(trigger, panel);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(main(page).getByText(enMessages.login.subtitle, { exact: true })).toBeVisible();
    await expect(main(page).getByText(enMessages.login.tagline, { exact: true })).toBeVisible();
    await expect(footer(page)).toHaveText(enMessages.login.copyright);
    await expect(page.getByText(subtitle)).toHaveCount(0);
    await expect(page.getByText(tagline)).toHaveCount(0);
    await expect(rootFurther(page)).toBeVisible();
    await expect(exactLoginButton(page)).toBeEnabled();
    const localeCookie = (await context.cookies()).find((cookie) => cookie.name === "NEXT_LOCALE");
    expect(localeCookie?.value).toBe("en");

    await page.reload();
    await expect(languageButton(page)).toHaveText("EN");
    await expect(main(page).getByText(enMessages.login.subtitle, { exact: true })).toBeVisible();

    await signInAs(page, account.email);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(languageButton(page)).toHaveText("EN");
  });

  test("choosing VN again brings the Vietnamese text back (LG-8)", async ({ page, context, baseURL }) => {
    if (!baseURL) {
      throw new Error("The Playwright config sets no baseURL.");
    }
    await context.addCookies([{ name: "NEXT_LOCALE", value: "en", url: baseURL }]);
    await page.goto("/login");
    const trigger = languageButton(page);
    await expect(trigger).toHaveText("EN");

    const panel = await openMenu(trigger);
    await choicesIn(panel).filter({ hasText: "VN" }).click();

    await expect(trigger).toHaveText("VN");
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
    await expect(main(page).getByText(subtitle, { exact: true })).toBeVisible();
    await expect(footer(page)).toHaveText(copyrightVi);
  });

  test("the menu opens with Enter, closes with Esc and gives the focus back", async ({ page }) => {
    await page.goto("/login");
    const trigger = languageButton(page);
    await waitForHydration(trigger);

    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");

    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toBeFocused();
  });

  test("the menu closes on a click outside it and changes nothing", async ({ page }) => {
    await page.goto("/login");
    const trigger = languageButton(page);
    const panel = await openMenu(trigger);

    await rootFurther(page).click();

    await expectMenuClosed(trigger, panel);
    await expect(trigger).toHaveText("VN");
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  });
});

test("the logo is not a link and takes no keyboard focus (LG-9)", async ({ page }) => {
  await page.goto("/login");

  await expect(logo(page)).toBeVisible();
  const interactiveWrapper = logo(page).locator(
    "xpath=ancestor-or-self::*[self::a or self::button or @tabindex or @role='link' or @role='button']",
  );
  await expect(interactiveWrapper).toHaveCount(0);

  await tabTo(page, languageButton(page));
  const focusIsOnLogo = await logo(page).evaluate((image) => {
    const focused = document.activeElement;
    return focused !== null && focused !== document.body && focused.contains(image);
  });
  expect(focusIsOnLogo).toBe(false);
});

test.describe("layout at the frame size 1440x1024, values from the frame nodes", () => {
  test.use({ viewport: { width: 1440, height: 1024 } });

  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
  });

  test("the header is an 80px bar across the top (node 662:14391)", async ({ page }) => {
    const bar = await boxOf(header(page));

    expectNear(bar.x, 0);
    expectNear(bar.y, 0);
    expectNear(bar.width, 1440);
    expectNear(bar.height, 80);
    await expectColour(header(page), "background-color", [11, 15, 18, 204]);
  });

  test("the logo sits at the 144px left gutter and the language button at the right one", async ({ page }) => {
    const [logoBox, languageBox] = [await boxOf(logo(page)), await boxOf(languageButton(page))];

    expectNear(logoBox.x, 144);
    expectNear(logoBox.width, 52);
    expectNear(logoBox.height, 48);
    expectNear(centreYOf(logoBox), 40);
    expectNear(rightOf(languageBox), 1440 - 144);
    expectNear(languageBox.width, 108);
    expectNear(languageBox.height, 56);
    expectNear(centreYOf(languageBox), 40);
  });

  test("the intro text is left-aligned 16px inside the gutter in the 20px bold style (node 662:14753)", async ({
    page,
  }) => {
    const subtitleText = main(page).getByText(subtitle, { exact: true });
    const taglineText = main(page).getByText(tagline, { exact: true });
    const [headingBox, subtitleBox, taglineBox] = [
      await boxOf(rootFurther(page)),
      await boxOf(subtitleText),
      await boxOf(taglineText),
    ];

    expectNear(subtitleBox.x, 144 + 16);
    expectNear(taglineBox.x, 144 + 16);
    expect(bottomOf(headingBox)).toBeLessThanOrEqual(subtitleBox.y);
    expect(bottomOf(subtitleBox)).toBeLessThanOrEqual(taglineBox.y + 1);
    for (const text of [subtitleText, taglineText]) {
      await expect(text).toHaveCSS("font-size", "20px");
      await expect(text).toHaveCSS("line-height", "40px");
      await expect(text).toHaveCSS("font-weight", "700");
      await expect(text).toHaveCSS("letter-spacing", "0.5px");
      await expectColour(text, "color", white);
    }
  });

  test("the login button is 305x60, 24px under the tagline, in the primary colours (node 662:14425)", async ({
    page,
  }) => {
    const button = exactLoginButton(page);
    const [buttonBox, taglineBox] = [await boxOf(button), await boxOf(main(page).getByText(tagline, { exact: true }))];

    expectNear(buttonBox.width, 305);
    expectNear(buttonBox.height, 60);
    expectNear(buttonBox.x, 144 + 16);
    expectNear(buttonBox.y - bottomOf(taglineBox), 24);
    await expectColour(button, "background-color", [255, 234, 158, 255]);
    await expectColour(button, "color", pageBackground);
  });

  test("the footer spans the page with a 1px divider and centred text (node 662:14447)", async ({ page }) => {
    const footerBox = await boxOf(footer(page));
    const text = footer(page).getByText(copyrightVi, { exact: true });

    expectNear(footerBox.x, 0);
    expectNear(footerBox.width, 1440);
    await expect(footer(page)).toHaveCSS("border-top-width", "1px");
    await expect(footer(page)).toHaveCSS("border-top-style", "solid");
    await expectColour(footer(page), "border-top-color", [46, 57, 64, 255]);
    expectNear(centreXOf(await boxOf(text)), 720, 2);
    await expect(text).toHaveCSS("font-size", "16px");
    await expect(text).toHaveCSS("line-height", "24px");
    await expect(text).toHaveCSS("font-weight", "700");
    await expectColour(text, "color", white);
  });

  test("the page is painted in the frame background colour", async ({ page }) => {
    expect(isSameColour(await paintedBackgroundOf(footer(page)), pageBackground)).toBe(true);
  });
});

test("the header stays at the top of a short window while the page scrolls (row 1)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 500 });
  await page.goto("/login");
  await expect(header(page)).toBeVisible();

  await jumpToBottom(page);

  expect(await scrollTop(page)).toBeGreaterThan(0);
  expectNear((await boxOf(header(page))).y, 0);
});
