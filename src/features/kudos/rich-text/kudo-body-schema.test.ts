import { describe, expect, it } from "vitest";

import {
  docOf,
  expectRefused,
  mentionNode,
  paragraphOf,
  smallestKudoBody,
  syntheticMentionId,
  textNode,
  unknownMarkTypes,
  unknownNodeTypes,
} from "./hostile-kudo-bodies";
import { kudoBodyMarkTypes, kudoBodyNodeTypes, kudoBodySchema } from "./kudo-body-schema";

describe("kudoBodySchema accepts the documents the editor writes (AC-S-05)", () => {
  it("accepts the smallest body: one paragraph with one text node", () => {
    expect(kudoBodySchema.safeParse(smallestKudoBody("Thanks for the review")).success).toBe(true);
  });

  it("accepts an empty paragraph, which the editor writes as a bare line", () => {
    const body = docOf({ type: "paragraph" }, paragraphOf(textNode("after the gap")));
    expect(kudoBodySchema.safeParse(body).success).toBe(true);
  });

  it.each(["bold", "italic", "strike"])("accepts the %s mark on a text node", (mark) => {
    expect(kudoBodySchema.safeParse(docOf(paragraphOf(textNode("marked", [{ type: mark }])))).success).toBe(
      true,
    );
  });

  it("accepts every allowed node and mark in one document", () => {
    const body = docOf(
      paragraphOf(
        textNode("plain "),
        textNode("bold", [{ type: "bold" }]),
        textNode(" italic", [{ type: "italic" }]),
        textNode(" struck", [{ type: "strike" }]),
        textNode(" link", [{ type: "link", attrs: { href: "https://example.test/page" } }]),
        mentionNode(syntheticMentionId, "Synthetic Sunner 01"),
      ),
      { type: "orderedList", content: [{ type: "listItem", content: [paragraphOf(textNode("item"))] }] },
      { type: "blockquote", content: [paragraphOf(textNode("quote"))] },
    );
    expect(kudoBodySchema.safeParse(body).success).toBe(true);
  });

  it("publishes the node and mark lists that the editor shares with the schema", () => {
    expect(kudoBodyNodeTypes).toEqual([
      "doc",
      "paragraph",
      "text",
      "orderedList",
      "listItem",
      "blockquote",
      "mention",
    ]);
    expect(kudoBodyMarkTypes).toEqual(["bold", "italic", "strike", "link"]);
    expect(kudoBodySchema.safeParse(smallestKudoBody("control body")).success).toBe(true);
  });
});

describe("kudoBodySchema refuses types outside the whitelist (AC-S-05)", () => {
  it.each([...unknownNodeTypes])("refuses a %s node", (type) => {
    expectRefused(docOf(paragraphOf(textNode("kept")), { type, content: [paragraphOf(textNode("hidden"))] }));
  });

  it.each([...unknownMarkTypes])("refuses the %s mark", (type) => {
    expectRefused(docOf(paragraphOf(textNode("marked", [{ type }]))));
  });

  it("refuses a root that is not doc", () => {
    expectRefused({ type: "paragraph", content: [textNode("not a document")] });
  });
});
