import { expect, test } from "@playwright/test";

import enMessages from "../../messages/en.json";
import viMessages from "../../messages/vi.json";
import { expectRedirectToLogin } from "./support/milestone-journey-steps";

// Milestone 1 gate, the security line of the Phase 8 plan: a signed-out
// request gets no page, and that includes the server component payload the
// client router asks for on a navigation. No browser and no sign-in are needed.

const signedInOnlyTexts = [
  viMessages.awards.quantityLabel,
  enMessages.awards.quantityLabel,
  viMessages.home.awardsTitle,
  enMessages.home.awardsTitle,
  "Top Talent",
];

for (const path of ["/", "/awards"]) {
  test(`a signed-out request for the payload of ${path} is redirected to the login page (CM-7)`, async ({
    request,
    baseURL,
  }) => {
    if (!baseURL) {
      throw new Error("The Playwright config sets no baseURL.");
    }
    const payload = await request.get(path, { maxRedirects: 0, headers: { RSC: "1" } });

    expectRedirectToLogin(payload, baseURL, `${path} asked for as a server component payload`);
    const body = await payload.text();
    for (const text of signedInOnlyTexts) {
      expect(body, `the answer carries no "${text}"`).not.toContain(text);
    }
  });
}
