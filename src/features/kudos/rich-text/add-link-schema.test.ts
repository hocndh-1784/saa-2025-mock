import { describe, expect, it } from "vitest";

import { addLinkIssueMessages } from "./hostile-kudo-bodies";
import { addLinkSchema } from "./add-link-schema";

const validUrl = "https://example.test/article";

describe("addLinkSchema text rule (AL-2, AC-S-04)", () => {
  it("accepts text of one character", () => {
    expect(addLinkSchema.safeParse({ text: "a", url: validUrl }).success).toBe(true);
  });

  it("accepts text of exactly 100 characters", () => {
    expect(addLinkSchema.safeParse({ text: "a".repeat(100), url: validUrl }).success).toBe(true);
  });

  it("reports link_text_required for empty text", () => {
    expect(addLinkIssueMessages({ text: "", url: validUrl })).toEqual(["link_text_required"]);
  });

  it.each(["   ", " \t "])("reports only link_text_required for text of only spaces %j", (text) => {
    expect(addLinkIssueMessages({ text, url: validUrl })).toEqual(["link_text_required"]);
  });

  it("reports only link_text_too_long for 101 characters", () => {
    expect(addLinkIssueMessages({ text: "a".repeat(101), url: validUrl })).toEqual(["link_text_too_long"]);
  });
});
