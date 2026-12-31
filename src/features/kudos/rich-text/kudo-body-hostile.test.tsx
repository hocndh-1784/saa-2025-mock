// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  attributesIn,
  docOf,
  linkedKudoBody,
  malformedLinkMarks,
  mentionNode,
  paragraphOf,
  syntheticMentionId,
  textNode,
  unsafeLinkHrefs,
} from "./hostile-kudo-bodies";
import { KudoBody } from "./kudo-body";

afterEach(cleanup);

describe("KudoBody renders a document that never went through the schema (KC-14)", () => {
  it.each([...unsafeLinkHrefs])("shows the text of the unsafe link %j without an anchor", (href) => {
    const { container } = render(<KudoBody body={linkedKudoBody(href)} />);

    expect(container.textContent).toContain("unsafe link text");
    expect(container.querySelector("a")).toBeNull();
  });

  it.each(malformedLinkMarks)("shows the text of a link mark with %s without an anchor", (_label, mark) => {
    const { container } = render(<KudoBody body={docOf(paragraphOf(textNode("unsafe link text", [mark])))} />);

    expect(container.textContent).toContain("unsafe link text");
    expect(container.querySelector("a")).toBeNull();
  });

  it("forces _blank and noopener noreferrer on a link that carries its own target and rel", () => {
    const link = { type: "link", attrs: { href: "https://example.test/page", target: "_self", rel: "opener" } };
    const { container } = render(<KudoBody body={docOf(paragraphOf(textNode("own values", [link])))} />);
    const anchor = container.querySelector("a");
    const relTokens = (anchor?.getAttribute("rel") ?? "").split(/\s+/);

    expect(anchor?.getAttribute("href")).toBe("https://example.test/page");
    expect(anchor?.getAttribute("target")).toBe("_blank");
    expect(relTokens).toEqual(expect.arrayContaining(["noopener", "noreferrer"]));
    expect(relTokens).not.toContain("opener");
  });

  it("drops an unknown node and keeps the paragraphs around it", () => {
    const body = docOf(
      paragraphOf(textNode("kept before")),
      { type: "image", attrs: { src: "https://example.test/picture.png" } },
      paragraphOf(textNode("kept after")),
    );
    const { container } = render(<KudoBody body={body} />);

    expect(container.textContent).toContain("kept before");
    expect(container.textContent).toContain("kept after");
    expect(container.querySelector("img")).toBeNull();
  });

  it("drops an unknown node together with the text inside it", () => {
    const body = docOf(
      paragraphOf(textNode("kept before")),
      { type: "iframe", content: [paragraphOf(textNode("inside frame"))] },
      paragraphOf(textNode("kept after")),
    );
    const { container } = render(<KudoBody body={body} />);

    expect(container.textContent).toContain("kept before");
    expect(container.textContent).toContain("kept after");
    expect(container.textContent).not.toContain("inside frame");
  });

  it("drops an unknown mark and keeps the text it covered", () => {
    const body = docOf(paragraphOf(textNode("underlined words", [{ type: "underline" }])));
    const { container } = render(<KudoBody body={body} />);

    expect(container.textContent).toContain("underlined words");
    expect(container.querySelector("u")).toBeNull();
  });

  it("never passes an extra attribute to the DOM", () => {
    const body = docOf({
      type: "paragraph",
      attrs: { onclick: "alert(1)", style: "color:red", srcdoc: "<p>x</p>" },
      content: [textNode("attribute text")],
    });
    const { container } = render(<KudoBody body={body} />);
    const attributes = attributesIn(container);

    expect(container.textContent).toContain("attribute text");
    expect(attributes.filter((a) => a.name.startsWith("on") || a.name === "style" || a.name === "srcdoc")).toEqual([]);
    expect(attributes.some((a) => a.value.includes("alert(1)"))).toBe(false);
  });

  it("shows a mention whose label holds markup as text, with no anchor", () => {
    const label = '<a href="javascript:alert(1)">x</a>';
    const { container } = render(<KudoBody body={docOf(paragraphOf(mentionNode(syntheticMentionId, label)))} />);

    expect(container.textContent).toContain(`@${label}`);
    expect(container.querySelector("a")).toBeNull();
  });
});
