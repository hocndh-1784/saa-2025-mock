import { describe, expect, it } from "vitest";

import {
  docOf,
  expectRefused,
  httpsUrlOfLength,
  linkedKudoBody,
  malformedLinkMarks,
  paragraphOf,
  textNode,
  unsafeLinkHrefs,
} from "./hostile-kudo-bodies";
import { kudoBodySchema } from "./kudo-body-schema";

describe("kudoBodySchema accepts only http and https link addresses (AC-S-05, A-18)", () => {
  it.each(["http://example.test", "https://example.test/path?topic=thanks"])(
    "accepts the link address %s",
    (href) => {
      expect(kudoBodySchema.safeParse(linkedKudoBody(href)).success).toBe(true);
    },
  );

  it.each([...unsafeLinkHrefs])("refuses the link address %j", (href) => {
    expectRefused(linkedKudoBody(href));
  });

  it.each(malformedLinkMarks)("refuses a link mark with %s", (_label, mark) => {
    expectRefused(docOf(paragraphOf(textNode("link text", [mark]))));
  });

  it("accepts a link address of exactly 2048 characters", () => {
    const href = httpsUrlOfLength(2048);
    expect(href).toHaveLength(2048);
    expect(kudoBodySchema.safeParse(linkedKudoBody(href)).success).toBe(true);
  });

  it("refuses a link address of 2049 characters", () => {
    expectRefused(linkedKudoBody(httpsUrlOfLength(2049)));
  });
});
