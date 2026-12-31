import { expect, type Locator, type Page } from "@playwright/test";

export const homepageUrl = /^https?:\/\/[^/]+\/$/;

export function loginButton(page: Page): Locator {
  return page.getByRole("button", { name: "LOGIN With Google" });
}

export async function openDemoProvider(page: Page): Promise<void> {
  await page.goto("/login");
  await expect(loginButton(page)).toBeVisible();
  await loginButton(page).click();
  await expect(page).toHaveURL(/\/auth\/demo-provider$/);
  await expect(page.getByText(/local stand-in/i)).toBeVisible();
}

export async function signInAs(page: Page, email: string): Promise<void> {
  await openDemoProvider(page);
  await page.getByRole("button", { name: email, exact: true }).click();
  await expect(page).toHaveURL(homepageUrl);
}
