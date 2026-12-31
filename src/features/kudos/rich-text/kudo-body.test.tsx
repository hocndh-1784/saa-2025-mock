// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  attributesIn,
  docOf,
  mentionNode,
  paragraphOf,
  syntheticMentionId,
  textNode,
} from "./hostile-kudo-bodies";
import { KudoBody } from "./kudo-body";

afterEach(cleanup);

const forbiddenElements = "script, img, iframe, object, embed, style, svg, form";

function relTokensOf(anchor: Element): string[] {
  return (anchor.getAttribute("rel") ?? "").split(/\s+/);
}

describe("KudoBody renders the allowed document as elements (KC-14, AC-S-05)", () => {
  it("does not insert raw HTML in its source", () => {
    const source = readFileSync(resolve(process.cwd(), "src/features/kudos/rich-text/kudo-body.tsx"), "utf8");
    expect(source).not.toContain("dangerouslySetInnerHTML");
    expect(source).not.toContain("innerHTML");
  });

  it("shows script and image markup typed as text, with no script, image or event attribute", () => {
    const body = docOf(
      paragraphOf(textNode("<script>alert(1)</script>")),
      paragraphOf(textNode("<img src=x onerror=alert(1)>")),
    );
    const { container } = render(<KudoBody body={body} />);

    expect(container.textContent).toContain("<script>alert(1)</script>");
    expect(container.textContent).toContain("<img src=x onerror=alert(1)>");
    expect(container.querySelector(forbiddenElements)).toBeNull();
    const names = attributesIn(container).map((attribute) => attribute.name);
    expect(names.filter((name) => name.startsWith("on") || name === "style" || name === "srcdoc")).toEqual([]);
  });

  it("maps bold, italic and strike to strong, em and s", () => {
    const body = docOf(
      paragraphOf(
        textNode("bold words", [{ type: "bold" }]),
        textNode(" "),
        textNode("italic words", [{ type: "italic" }]),
        textNode(" "),
        textNode("struck words", [{ type: "strike" }]),
      ),
    );
    const { container } = render(<KudoBody body={body} />);

    expect(container.querySelector("strong")?.textContent).toBe("bold words");
    expect(container.querySelector("em")?.textContent).toBe("italic words");
    expect(container.querySelector("s")?.textContent).toBe("struck words");
  });

  it("nests bold and italic on one text node", () => {
    const body = docOf(paragraphOf(textNode("both", [{ type: "bold" }, { type: "italic" }])));
    const { container } = render(<KudoBody body={body} />);

    expect(container.querySelector("strong em, em strong")?.textContent).toBe("both");
  });

  it("maps paragraphs, ordered list items and blockquotes to p, li and blockquote", () => {
    const body = docOf(
      paragraphOf(textNode("intro")),
      { type: "orderedList", content: [{ type: "listItem", content: [paragraphOf(textNode("first item"))] }] },
      { type: "blockquote", content: [paragraphOf(textNode("quoted line"))] },
    );
    const { container } = render(<KudoBody body={body} />);

    expect(container.querySelector("p")?.textContent).toBe("intro");
    expect(container.querySelector("ol > li > p")?.textContent).toBe("first item");
    expect(container.querySelector("blockquote > p")?.textContent).toBe("quoted line");
  });

  it("renders http and https links with their address, a new tab and noopener noreferrer", () => {
    const body = docOf(
      paragraphOf(textNode("guide", [{ type: "link", attrs: { href: "https://example.test/guide" } }])),
      paragraphOf(textNode("docs", [{ type: "link", attrs: { href: "http://example.test/docs" } }])),
    );
    const { container } = render(<KudoBody body={body} />);
    const anchors = Array.from(container.querySelectorAll("a"));

    expect(anchors.map((anchor) => anchor.getAttribute("href"))).toEqual([
      "https://example.test/guide",
      "http://example.test/docs",
    ]);
    expect(anchors.map((anchor) => anchor.getAttribute("target"))).toEqual(["_blank", "_blank"]);
    for (const anchor of anchors) {
      expect(relTokensOf(anchor)).toEqual(expect.arrayContaining(["noopener", "noreferrer"]));
    }
  });

  it("shows a mention as @label text and never as a link", () => {
    const body = docOf(paragraphOf(textNode("Thanks "), mentionNode(syntheticMentionId, "Synthetic Sunner 01")));
    const { container } = render(<KudoBody body={body} />);

    expect(container.textContent).toBe("Thanks @Synthetic Sunner 01");
    expect(container.querySelector("a")).toBeNull();
  });
});
