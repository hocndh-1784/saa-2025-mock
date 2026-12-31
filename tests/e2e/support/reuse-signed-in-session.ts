import { existsSync, mkdirSync, readFileSync, renameSync } from "node:fs";
import path from "node:path";

import { expect, type Page } from "@playwright/test";

import { homepageUrl, signInAs } from "./sign-in-as";

// The local auth server accepts 30 sign-ins per five minutes from one address
// (supabase/config.jsonc), far fewer than there are browser tests. Each account
// therefore signs in once per run and later tests reuse its cookies. Playwright
// empties `test-results/` when a run starts, so a session never outlives its run.
const sessionFolder = path.join(process.cwd(), "test-results", ".signed-in-sessions");

type StoredCookies = Awaited<ReturnType<ReturnType<Page["context"]>["cookies"]>>;

const sessionFileOf = (email: string) => path.join(sessionFolder, `${email.replace(/[^a-z0-9]+/gi, "-")}.json`);

async function signInAndStore(page: Page, email: string): Promise<void> {
  await signInAs(page, email);
  mkdirSync(sessionFolder, { recursive: true });
  const sessionFile = sessionFileOf(email);
  const draftFile = `${sessionFile}.${process.pid}.draft`;
  await page.context().storageState({ path: draftFile });
  renameSync(draftFile, sessionFile);
}

function readStoredCookies(email: string): StoredCookies | null {
  const sessionFile = sessionFileOf(email);
  if (!existsSync(sessionFile)) {
    return null;
  }
  const stored: { cookies: StoredCookies } = JSON.parse(readFileSync(sessionFile, "utf8"));
  return stored.cookies;
}

/**
 * Leaves the page on the homepage, signed in as the account. A test that signs
 * out must not use this: it would end the session the other tests share.
 */
export async function openHomepageSignedInAs(page: Page, email: string): Promise<void> {
  const cookies = readStoredCookies(email);
  if (cookies) {
    await page.context().addCookies(cookies);
    await page.goto("/");
    if (homepageUrl.test(page.url())) {
      return;
    }
    await page.context().clearCookies();
  }
  await signInAndStore(page, email);
  await expect(page).toHaveURL(homepageUrl);
}
