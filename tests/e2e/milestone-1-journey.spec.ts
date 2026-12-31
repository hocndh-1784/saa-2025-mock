import { expect, test } from "@playwright/test";

import enMessages from "../../messages/en.json";
import viMessages from "../../messages/vi.json";
import { syntheticAccounts } from "../fixtures/synthetic-accounts";
import {
  awardMenuEntry,
  expectAwardTitleBelowHeader,
  expectOnlySelectedInAwardMenu,
} from "./support/award-page-locators";
import {
  chooseLanguage,
  clickHydrated,
  expectComingSoonAndStay,
  expectCurrentHeaderLink,
  expectKudosBoardAndGoBack,
  expectRedirectToLogin,
  localeCookieOf,
} from "./support/milestone-journey-steps";
import { scrollTop } from "./support/page-scroll";
import { closeRulesButton, openRulesPanel } from "./support/rules-panel-locators";
import {
  accountButton,
  bellButton,
  choicesIn,
  comingSoonEn,
  copyrightVi,
  expectMenuClosed,
  footer,
  header,
  kudosPromoBlock,
  languageButton,
  logoLink,
  main,
  navItem,
  openMenu,
} from "./support/shell-locators";
import { homepageUrl, loginButton, signInAs } from "./support/sign-in-as";

// Milestone 1 gate, F8.2 of the Phase 8 plan: one visitor, one browser, the
// whole first flow. Each step is already covered on its own by the specs of
// Phases 3 to 7; this file looks for faults that only show between pages
// (language across sign-in, the selected header link per route, the hash on a
// client-side navigation, the toast on every page, the end of the session).

// This journey ends its session, so no other spec uses this account.
const account = syntheticAccounts[7];
const awardsPage = /\/awards(#.*)?$/;

test.use({ viewport: { width: 1440, height: 1024 } });

test("one visitor signs in, walks both pages in both languages and signs out (F8.2)", { tag: ["@phase-11", "@phase-13", "@phase-14"] }, async ({
  page,
  context,
  request,
  baseURL,
}) => {
  if (!baseURL) {
    throw new Error("The Playwright config sets no baseURL.");
  }
  // Three toasts of three seconds each and four visits to the board are waited out on the way.
  test.setTimeout(150_000);

  await test.step("signed out, the root page leads to the login page in Vietnamese (CM-7, CM-3)", async () => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  });

  await test.step("English chosen on the login page survives the sign-in (LG-8, LG-4)", async () => {
    await chooseLanguage(page, "EN");
    await expect(main(page).getByText(enMessages.login.subtitle, { exact: true })).toBeVisible();

    await signInAs(page, account.email);

    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(languageButton(page)).toHaveText("EN");
    await expect(main(page).getByRole("heading", { name: enMessages.home.awardsTitle, exact: true })).toBeVisible();
    await expect(footer(page)).toContainText(enMessages.login.copyright);
    await expectCurrentHeaderLink(page, "About SAA 2025");
  });

  await test.step("a reload keeps the session and the language (CM-3)", async () => {
    await page.reload();
    await expect(page).toHaveURL(homepageUrl);
    await expect(languageButton(page)).toHaveText("EN");
    expect(await localeCookieOf(context)).toBe("en");
  });

  await test.step("Vietnamese chosen in the app header changes the homepage at once (CM-2)", async () => {
    await chooseLanguage(page, "VN");
    await expect(page).toHaveURL(homepageUrl);
    await expect(main(page).getByRole("heading", { name: viMessages.home.awardsTitle, exact: true })).toBeVisible();
    await expect(main(page).getByRole("heading", { name: enMessages.home.awardsTitle, exact: true })).toHaveCount(0);
    await expect(footer(page)).toContainText(copyrightVi);
    expect(await localeCookieOf(context)).toBe("vi");
  });

  await test.step("ABOUT KUDOS on the homepage opens the board, and Back returns to the homepage (HP-3)", async () => {
    await expectKudosBoardAndGoBack(page, () => clickHydrated(navItem(main(page), "ABOUT KUDOS")));
  });

  await test.step("a card opens its award with the menu and the header in step (HP-4, AW-3, AW-6)", async () => {
    const card = main(page)
      .getByRole("listitem")
      .filter({ has: page.locator('img[src*="award-best-manager."]') });
    await card.getByText(viMessages.home.cardDetail, { exact: true }).click();

    await expect(page).toHaveURL(/\/awards#best-manager$/);
    await expect(page.getByRole("heading", { level: 1, name: viMessages.awards.title, exact: true })).toBeVisible();
    await expectAwardTitleBelowHeader(page, "best-manager", "Best Manager");
    await expectOnlySelectedInAwardMenu(page, "Best Manager");
    await expectCurrentHeaderLink(page, "Awards Information");
  });

  await test.step("the left menu moves to another award (AW-2)", async () => {
    await clickHydrated(awardMenuEntry(page, "Signature 2025 - Creator"));

    await expectAwardTitleBelowHeader(page, "signature-2025-creator", "Signature 2025 - Creator");
    await expectOnlySelectedInAwardMenu(page, "Signature 2025 - Creator");
    await expect(page).toHaveURL(awardsPage);
  });

  await test.step("English and back on the awards page, without leaving it (CM-2, CM-1)", async () => {
    await chooseLanguage(page, "EN");
    await expect(page).toHaveURL(awardsPage);
    await expect(page.getByRole("heading", { level: 1, name: enMessages.awards.title, exact: true })).toBeVisible();
    await expect(main(page)).toContainText(enMessages.awards.quantityLabel);
    await expectComingSoonAndStay(page, () => bellButton(page, "en").click(), comingSoonEn);

    await chooseLanguage(page, "VN");
    await expect(page).toHaveURL(awardsPage);
    await expect(page.getByRole("heading", { level: 1, name: viMessages.awards.title, exact: true })).toBeVisible();
    await expectCurrentHeaderLink(page, "Awards Information");
  });

  await test.step("from the awards page, every Sun* Kudos entry opens the board and every destination without a screen announces coming soon (CM-1)", async () => {
    await expectKudosBoardAndGoBack(page, () => navItem(header(page), "Sun* Kudos").click());
    await expectComingSoonAndStay(page, () => clickHydrated(bellButton(page)));
    await expectKudosBoardAndGoBack(page, () => navItem(kudosPromoBlock(page), "Chi tiết").click());
    await expectKudosBoardAndGoBack(page, () => clickHydrated(navItem(footer(page), "Sun* Kudos")));
    await expectComingSoonAndStay(page, () => clickHydrated(navItem(footer(page), "Tiêu chuẩn chung")));
  });

  await test.step("the rules panel opens and closes over the awards page, and Profile opens the profile and Back returns (RL-1, RL-2, PF-7)", async () => {
    const rules = await openRulesPanel(page);
    await closeRulesButton(rules).click();
    await expect(rules).toBeHidden();

    const addressBefore = page.url();
    const trigger = accountButton(page);
    const panel = await openMenu(trigger);
    await choicesIn(panel).filter({ hasText: "Profile" }).click();
    await expect(page).toHaveURL(/\/profile$/);
    await expect(main(page).getByRole("heading", { level: 1 })).toBeVisible();
    await expectMenuClosed(trigger, panel);
    await page.goBack();
    await expect(page).toHaveURL(addressBefore);
  });

  await test.step("the logo returns to the top of the homepage and ABOUT AWARDS to the top of the awards (CM-9, HP-3, AW-4)", async () => {
    await logoLink(page).click();
    await expect(page).toHaveURL(homepageUrl);
    await expect.poll(() => scrollTop(page)).toBe(0);
    await expectCurrentHeaderLink(page, "About SAA 2025");

    await navItem(main(page), "ABOUT AWARDS").click();
    await expect(page).toHaveURL(/\/awards$/);
    await expect.poll(() => scrollTop(page)).toBe(0);
    await expectOnlySelectedInAwardMenu(page, "Top Talent");
    await expectCurrentHeaderLink(page, "Awards Information");
  });

  await test.step("Logout on the awards page goes straight to the login page and the session is over (CM-6, CM-7)", async () => {
    const panel = await openMenu(accountButton(page));
    const pathsAfterLogout: string[] = [];
    page.on("framenavigated", (frame) => {
      if (frame === page.mainFrame()) {
        pathsAfterLogout.push(new URL(frame.url()).pathname);
      }
    });

    await panel.getByRole("button", { name: "Logout", exact: true }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(loginButton(page)).toBeEnabled();
    // The fault looked for: the session ends on `/`, which then bounces to the login page.
    expect(pathsAfterLogout).not.toContain("/");
    expect(pathsAfterLogout[pathsAfterLogout.length - 1]).toBe("/login");
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");

    for (const path of ["/", "/awards"]) {
      const withBrowserCookies = await page.request.get(path, { maxRedirects: 0 });
      expectRedirectToLogin(withBrowserCookies, baseURL, `${path} with the cookies left in the browser`);
    }
    expectRedirectToLogin(await request.get("/awards", { maxRedirects: 0 }), baseURL, "/awards with no cookie");

    await page.goto("/awards#mvp");
    // A browser carries the original fragment over an HTTP redirect when
    // the Location header has no fragment. The server never receives it.
    // Verify the protected route still redirects to the exact login path
    // and displays the signed-out UI, regardless of that client-only hash.
    await expect(page).toHaveURL((url) => url.pathname === "/login" && url.search === "");
    await expect(loginButton(page)).toBeEnabled();
    await expect(page.getByRole("heading", { name: "Top Talent", exact: true })).toHaveCount(0);
  });
});
