import { describe, it } from "vitest";

import {
  docOf,
  expectRefused,
  mentionNode,
  paragraphOf,
  syntheticMentionId,
  textNode,
} from "./hostile-kudo-bodies";

describe("kudoBodySchema checks text, mark placement and nesting (AC-S-05)", () => {
  it.each([
    ["a number", 5],
    ["null", null],
    ["an array", ["list"]],
    ["an empty string", ""],
  ])("refuses a text node whose text is %s", (_label, text) => {
    expectRefused(docOf(paragraphOf({ type: "text", text })));
  });

  it("refuses marks on a paragraph, which only text nodes carry", () => {
    expectRefused(docOf({ type: "paragraph", marks: [{ type: "bold" }], content: [textNode("x")] }));
  });

  it("refuses marks on a mention", () => {
    expectRefused(
      docOf(
        paragraphOf({
          type: "mention",
          attrs: { id: syntheticMentionId, label: "Synthetic Sunner 01" },
          marks: [{ type: "bold" }],
        }),
      ),
    );
  });

  it("refuses the same mark twice on one text node", () => {
    expectRefused(docOf(paragraphOf(textNode("twice", [{ type: "bold" }, { type: "bold" }]))));
  });

  it("refuses a paragraph inside a paragraph", () => {
    expectRefused(docOf(paragraphOf(paragraphOf(textNode("nested")))));
  });

  it("refuses a text node placed directly under doc", () => {
    expectRefused(docOf(textNode("loose text")));
  });

  it("refuses a list item outside an ordered list", () => {
    expectRefused(docOf({ type: "listItem", content: [paragraphOf(textNode("item"))] }));
  });

  it("refuses a mention placed outside a paragraph", () => {
    expectRefused(docOf(mentionNode(syntheticMentionId, "Synthetic Sunner 01")));
  });

  it("refuses a document with no block content", () => {
    expectRefused({ type: "doc", content: [] });
  });
});
