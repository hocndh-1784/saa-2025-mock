import { expect, test } from "@playwright/test";

import { loginButton } from "./support/sign-in-as";

test("a signed-out visit to the root page ends on a working login page", async ({ page }) => {
  const response = await page.goto("/");

  expect(response?.status()).toBe(200);
  await expect(page).toHaveURL(/\/login$/);
  await expect(page).toHaveTitle(/SAA 2025/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(loginButton(page)).toBeEnabled();
});
