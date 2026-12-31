import { expect, test, type APIResponse } from "@playwright/test";

import { userA } from "../fixtures/synthetic-accounts";
import { readServerSecrets } from "./support/read-server-secrets";
import { accountButton, openMenu } from "./support/shell-locators";
import { loginButton, openDemoProvider, signInAs } from "./support/sign-in-as";

const loginFailedMessage = "Đăng nhập không thành công. Vui lòng thử lại.";
const loginFailedUrl = /\/login\?error=auth$/;
const redirectStatuses = [302, 303, 307, 308];
const unconfiguredOrigin = "http://base-url-not-configured.invalid";
const hostileCallbackQuery = "next=https://evil.test/&redirect=//evil.test/";

const appOriginOf = (baseURL: string | undefined) => new URL(baseURL ?? unconfiguredOrigin).origin;

function redirectTargetOf(response: APIResponse, baseURL: string | undefined): URL {
  expect(redirectStatuses).toContain(response.status());
  return new URL(response.headers()["location"] ?? "", `${appOriginOf(baseURL)}/no-location-header`);
}

function expectRedirect(response: APIResponse, baseURL: string | undefined, pathAndQuery: string) {
  const target = redirectTargetOf(response, baseURL);
  expect(target.origin).toBe(appOriginOf(baseURL));
  expect(`${target.pathname}${target.search}`).toBe(pathAndQuery);
}

test.describe("signed-out guard (CM-7)", () => {
  for (const path of ["/", "/awards", "/awards/top-talent", "/kudos", "/profile"]) {
    test(`the server redirects ${path} to /login`, async ({ request, baseURL }) => {
      expectRedirect(await request.get(path, { maxRedirects: 0 }), baseURL, "/login");
    });
  }
});

test.describe("login page", () => {
  test("is shown to a signed-out visitor, in Vietnamese by default (CM-3)", async ({ page }) => {
    const response = await page.goto("/login");

    expect(response?.status()).toBe(200);
    await expect(loginButton(page)).toBeEnabled();
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  });

  for (const [cookieValue, lang] of [
    ["en", "en"],
    ["fr", "vi"],
  ]) {
    test(`renders lang="${lang}" when NEXT_LOCALE is "${cookieValue}" (CM-3)`, async ({ page, context, baseURL }) => {
      await context.addCookies([{ name: "NEXT_LOCALE", value: cookieValue, url: appOriginOf(baseURL) }]);

      const response = await page.goto("/login");

      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
    });
  }
});

test.describe("demo sign-in", () => {
  test("signs a seeded account in and lands on the homepage (LG-2, LG-4, LG-7)", async ({ page, baseURL }) => {
    await signInAs(page, userA.email);

    const homepage = await page.request.get("/", { maxRedirects: 0 });
    expect(homepage.status()).toBe(200);
    expectRedirect(await page.request.get("/login", { maxRedirects: 0 }), baseURL, "/");
  });

  for (const control of ["Cancel", "Simulate failure"]) {
    test(`returns to the login page with the error after "${control}" (LG-5)`, async ({ page, baseURL }) => {
      await openDemoProvider(page);

      await page.getByRole("button", { name: control, exact: true }).click();

      await expect(page).toHaveURL(loginFailedUrl);
      await expect(page.getByText(loginFailedMessage)).toBeVisible();
      await expect(loginButton(page)).toBeEnabled();
      expectRedirect(await page.request.get("/", { maxRedirects: 0 }), baseURL, "/login");
    });
  }

  test("persists a seeded regular-user session across refresh and protected navigation", async ({ page, baseURL }) => {
    await signInAs(page, userA.email);
    await page.reload();
    await expect(page).toHaveURL(/^https?:\/\/[^/]+\/$/);
    expect((await page.goto("/awards"))?.status()).toBe(200);
    await expect(page).toHaveURL(/\/awards(?:\/)?$/);
    expectRedirect(await page.request.get("/login", { maxRedirects: 0 }), baseURL, "/");
  });

  test("ends the session on Logout and guards the homepage again (CM-6)", async ({ page, baseURL }) => {
    await signInAs(page, userA.email);

    await openMenu(accountButton(page));
    await page.getByRole("button", { name: "Logout", exact: true }).click();

    await expect(page).toHaveURL(/\/login$/);
    expectRedirect(await page.request.get("/", { maxRedirects: 0 }), baseURL, "/login");
  });
});

test.describe("callback (AC-A-02)", () => {
  test("signs nobody in and stays inside the app when opened without a session", async ({ request, baseURL }) => {
    const callback = await request.get(`/auth/callback?demo=ok&${hostileCallbackQuery}`, { maxRedirects: 0 });

    expectRedirect(callback, baseURL, "/login?error=auth");
    expectRedirect(await request.get("/", { maxRedirects: 0 }), baseURL, "/login");
  });

  test("ignores next and redirect parameters for a signed-in visitor", async ({ page, baseURL }) => {
    await signInAs(page, userA.email);

    const callback = await page.request.get(`/auth/callback?${hostileCallbackQuery}`, { maxRedirects: 0 });

    const target = redirectTargetOf(callback, baseURL);
    expect(target.origin).toBe(appOriginOf(baseURL));
    expect(["/", "/login"]).toContain(target.pathname);
  });
});

test.describe("server-only secrets", () => {
  // The secret values are only compared, never passed to expect, a title or a
  // log, so a failure names the place of the leak and not the secret.
  test("the demo password and the service-role key never reach the browser", async ({ page }) => {
    const secrets = readServerSecrets();
    expect(secrets.missingNames).toEqual([]);

    const exposures: string[] = [];
    const bodyChecks: Promise<void>[] = [];
    const holdsSecret = (text: string) => secrets.values.some((secret) => text.includes(secret));
    const pathOf = (url: string) => new URL(url).pathname;

    page.on("request", (request) => {
      const sent = [request.url(), JSON.stringify(request.headers()), request.postData() ?? ""].join("\n");
      if (holdsSecret(sent)) {
        exposures.push(`request to ${pathOf(request.url())}`);
      }
    });
    page.on("response", (response) => {
      if (holdsSecret(JSON.stringify(response.headers()))) {
        exposures.push(`response headers from ${pathOf(response.url())}`);
      }
      bodyChecks.push(
        response.text().then(
          (body) => {
            if (holdsSecret(body)) {
              exposures.push(`response body from ${pathOf(response.url())}`);
            }
          },
          () => undefined,
        ),
      );
    });

    await signInAs(page, userA.email);
    await page.waitForLoadState("networkidle");
    await Promise.all(bodyChecks);
    if (holdsSecret(await page.content())) {
      exposures.push("rendered homepage");
    }
    if (holdsSecret(JSON.stringify(await page.context().cookies()))) {
      exposures.push("cookies");
    }

    expect(exposures).toEqual([]);
  });
});
