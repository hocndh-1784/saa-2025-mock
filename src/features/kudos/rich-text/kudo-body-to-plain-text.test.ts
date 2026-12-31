import { describe, expect, it } from "vitest";

import {
  docOf,
  mentionNode,
  paragraphOf,
  smallestKudoBody,
  syntheticMentionId,
  textNode,
} from "./hostile-kudo-bodies";
import { kudoBodyToPlainText } from "./kudo-body-to-plain-text";

describe("kudoBodyToPlainText derives the stored text (A-19, KC-14)", () => {
  it("returns the text of the smallest body", () => {
    expect(kudoBodyToPlainText(smallestKudoBody("Thanks for the review"))).toBe("Thanks for the review");
  });

  it("joins paragraphs with one newline", () => {
    const body = docOf(paragraphOf(textNode("First line")), paragraphOf(textNode("Second line")));
    expect(kudoBodyToPlainText(body)).toBe("First line\nSecond line");
  });

  it("writes list items in order without numbers, and keeps nested lists and quotes", () => {
    const body = docOf(
      {
        type: "orderedList",
        content: [
          { type: "listItem", content: [paragraphOf(textNode("alpha"))] },
          {
            type: "listItem",
            content: [
              paragraphOf(textNode("beta")),
              {
                type: "orderedList",
                content: [{ type: "listItem", content: [paragraphOf(textNode("gamma"))] }],
              },
            ],
          },
        ],
      },
      { type: "blockquote", content: [paragraphOf(textNode("quoted"))] },
    );
    expect(kudoBodyToPlainText(body)).toBe("alpha\nbeta\ngamma\nquoted");
  });

  it("writes a mention as @ followed by its label", () => {
    const body = docOf(paragraphOf(textNode("Thanks "), mentionNode(syntheticMentionId, "Synthetic Sunner 01")));
    expect(kudoBodyToPlainText(body)).toBe("Thanks @Synthetic Sunner 01");
  });

  it("drops the marks and keeps the words", () => {
    const body = docOf(
      paragraphOf(
        textNode("bold", [{ type: "bold" }]),
        textNode(" "),
        textNode("italic", [{ type: "italic" }]),
        textNode(" "),
        textNode("struck", [{ type: "strike" }]),
      ),
    );
    expect(kudoBodyToPlainText(body)).toBe("bold italic struck");
  });

  it("keeps the link text and leaves the address out", () => {
    const body = docOf(
      paragraphOf(textNode("the guide", [{ type: "link", attrs: { href: "https://example.test/guide" } }])),
    );
    expect(kudoBodyToPlainText(body)).toBe("the guide");
  });

  it("adds no blank line for an empty paragraph", () => {
    const body = docOf(paragraphOf(textNode("a")), { type: "paragraph" }, paragraphOf(textNode("b")));
    expect(kudoBodyToPlainText(body)).toBe("a\nb");
  });

  it("keeps text typed as HTML as literal text", () => {
    expect(kudoBodyToPlainText(smallestKudoBody("<script>alert(1)</script>"))).toBe("<script>alert(1)</script>");
  });

  it("adds nothing for an unknown node, its children included, and keeps its neighbours", () => {
    const body = docOf(
      paragraphOf(textNode("before")),
      { type: "iframe", content: [paragraphOf(textNode("hidden"))] },
      paragraphOf(textNode("after")),
    );
    expect(kudoBodyToPlainText(body)).toBe("before\nafter");
  });

  it("keeps the text of an unknown mark", () => {
    expect(kudoBodyToPlainText(docOf(paragraphOf(textNode("underlined", [{ type: "underline" }]))))).toBe(
      "underlined",
    );
  });

  it("returns an empty string for a document with no content, and still reads a valid body", () => {
    expect(kudoBodyToPlainText({ type: "doc", content: [] })).toBe("");
    expect(kudoBodyToPlainText(smallestKudoBody("control"))).toBe("control");
  });

  it.each([
    ["null", null],
    ["a plain string", "plain string"],
    ["a number", 42],
    ["an array", ["array"]],
  ])(
    "returns an empty string for %s without throwing, and still reads a valid body",
    (_label, value) => {
      expect(kudoBodyToPlainText(value)).toBe("");
      expect(kudoBodyToPlainText(smallestKudoBody("control"))).toBe("control");
    },
  );
});
