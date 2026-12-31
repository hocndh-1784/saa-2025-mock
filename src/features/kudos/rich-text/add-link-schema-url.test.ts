import { describe, expect, it } from "vitest";

import { addLinkSchema } from "./add-link-schema";
import { addLinkIssueMessages, httpsUrlOfLength } from "./hostile-kudo-bodies";

describe("addLinkSchema URL rule (AL-3, AC-S-04)", () => {
  it.each(["http://a.b", "https://example.test/article?topic=thanks"])("accepts the address %s", (url) => {
    expect(addLinkSchema.safeParse({ text: "link", url }).success).toBe(true);
  });

  it("accepts an address of exactly 2048 characters", () => {
    const url = httpsUrlOfLength(2048);
    expect(url).toHaveLength(2048);
    expect(addLinkSchema.safeParse({ text: "link", url }).success).toBe(true);
  });

  it("reports only link_url_too_long for 2049 characters", () => {
    expect(addLinkIssueMessages({ text: "link", url: httpsUrlOfLength(2049) })).toEqual(["link_url_too_long"]);
  });

  it("reports only link_url_too_short for 4 characters", () => {
    expect(addLinkIssueMessages({ text: "link", url: "a.bc" })).toEqual(["link_url_too_short"]);
  });

  // Provisional: no valid http(s) address has 5 characters, so this reading makes the 5 lower bound admit nothing. The product owner must confirm it (AL-3, m10).
  it("reports only link_url_invalid for 5 characters", () => {
    expect(addLinkIssueMessages({ text: "link", url: "a.b.c" })).toEqual(["link_url_invalid"]);
  });

  it("reports only link_url_required for an empty address", () => {
    expect(addLinkIssueMessages({ text: "link", url: "" })).toEqual(["link_url_required"]);
  });

  it.each([
    "ftp://example.test/file",
    "javascript:alert(1)",
    "https://example.test/a b",
    "http://someone@example.test",
    "https://example.test/\n",
    "https://",
  ])("reports only link_url_invalid for %j", (url) => {
    expect(addLinkIssueMessages({ text: "link", url })).toEqual(["link_url_invalid"]);
  });
});
