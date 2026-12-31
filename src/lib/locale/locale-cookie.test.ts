import { describe, expect, it } from "vitest";

import { defaultLocale, localeCookieName, parseLocaleCookie } from "./locale-cookie";

describe("parseLocaleCookie (AC-A-06)", () => {
  it("names the cookie NEXT_LOCALE and defaults to Vietnamese", () => {
    expect(localeCookieName).toBe("NEXT_LOCALE");
    expect(defaultLocale).toBe("vi");
  });

  it.each(["vi", "en"])("keeps the supported value %s", (value) => {
    expect(parseLocaleCookie(value)).toBe(value);
  });

  it.each([
    ["the menu label VN", "VN"],
    ["an unsupported language", "fr"],
    ["a region tag", "en-US"],
    ["another letter case", "EN"],
    ["padding around a supported value", " en "],
    ["a supported value followed by a line break", "en\n"],
    ["an empty value", ""],
    ["an oversized value", "en".repeat(5000)],
    ["a missing cookie", undefined],
  ])("falls back to vi for %s", (_label, value) => {
    expect(parseLocaleCookie(value)).toBe("vi");
  });
});
