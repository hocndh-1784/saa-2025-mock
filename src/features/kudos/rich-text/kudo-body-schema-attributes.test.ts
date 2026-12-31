import { describe, expect, it } from "vitest";

import { docOf, expectRefused, paragraphOf, textNode } from "./hostile-kudo-bodies";

describe("kudoBodySchema refuses attributes and keys it does not name (AC-S-05)", () => {
  it.each(["onclick", "style", "class", "srcdoc"])("refuses a paragraph carrying the %s attribute", (name) => {
    expectRefused(docOf({ type: "paragraph", attrs: { [name]: "x" }, content: [textNode("text")] }));
  });

  it.each(["onclick", "style", "target", "rel"])("refuses a link mark carrying the %s attribute", (name) => {
    const link = { type: "link", attrs: { href: "https://example.test/page", [name]: "x" } };
    expectRefused(docOf(paragraphOf(textNode("link", [link]))));
  });

  it.each(["__proto__", "constructor"])("refuses a document with a %s key and leaves Object.prototype alone", (key) => {
    const body: unknown = JSON.parse(
      `{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"x"}]}],"${key}":{"polluted":true}}`,
    );
    expectRefused(body);
    expect(Object.prototype).not.toHaveProperty("polluted");
  });

  it.each(["__proto__", "constructor", "toString"])("refuses a node whose type is %s", (type) => {
    expectRefused(docOf({ type, content: [paragraphOf(textNode("x"))] }));
  });
});
