import type { Page, Request, Route } from "@playwright/test";

// A server action is a POST to the address of the open page with a
// `Next-Action` header. The helpers below watch, hold or fail such a request
// on the app's own origin. They are a local mock of the network and never
// stand in for the database.

export const isServerAction = (request: Request) =>
  request.method() === "POST" && request.headers()["next-action"] !== undefined;

/** The send of one test: its arguments carry the marker the test typed into the body. */
const isSendOf = (request: Request, marker: string) =>
  isServerAction(request) && (request.postData() ?? "").includes(marker);

/** An upload carries the file as form data. */
export const isImageUpload = (request: Request) =>
  isServerAction(request) && (request.headers()["content-type"] ?? "").startsWith("multipart/form-data");

/** Counts the send requests that leave the page from now on. */
export function watchSendRequests(page: Page, marker: string): () => number {
  let seen = 0;
  page.on("request", (request) => {
    if (isSendOf(request, marker)) {
      seen += 1;
    }
  });
  return () => seen;
}

/** Collects the upload requests that leave the page from now on. */
export function watchImageUploads(page: Page): () => Request[] {
  const seen: Request[] = [];
  page.on("request", (request) => {
    if (isImageUpload(request)) {
      seen.push(request);
    }
  });
  return () => seen;
}

export type HeldSendRequests = { count: () => number; release: () => void };

/** Keeps every send request of the test waiting until `release` is called. */
export async function holdSendRequests(page: Page, marker: string): Promise<HeldSendRequests> {
  let seen = 0;
  let open: () => void = () => undefined;
  const released = new Promise<void>((resolve) => {
    open = resolve;
  });
  await page.route("**/*", async (route) => {
    if (!isSendOf(route.request(), marker)) {
      await route.fallback();
      return;
    }
    seen += 1;
    await released;
    await route.continue();
  });
  return { count: () => seen, release: () => open() };
}

export type FailedSendRequests = { count: () => number; stop: () => Promise<void> };

/** Makes every send request of the test fail as a lost connection until `stop` is called. */
export async function failSendRequests(page: Page, marker: string): Promise<FailedSendRequests> {
  let seen = 0;
  const handler = async (route: Route) => {
    if (!isSendOf(route.request(), marker)) {
      await route.fallback();
      return;
    }
    seen += 1;
    await route.abort("failed");
  };
  await page.route("**/*", handler);
  return { count: () => seen, stop: () => page.unroute("**/*", handler) };
}
