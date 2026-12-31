// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  docOf,
  paragraphOf,
  quoteDepthDocument,
  smallestKudoBody,
  textNode,
  wrapInBlockquotes,
} from "./hostile-kudo-bodies";
import { KudoBody } from "./kudo-body";
import { kudoBodyMaxDepth, kudoBodyMaxNodes } from "./kudo-body-schema";

afterEach(cleanup);

describe("KudoBody survives malformed and oversized input (KC-14)", () => {
  it.each([
    ["null", null],
    ["a plain string", "plain string"],
    ["a number", 42],
    ["an array", ["array"]],
  ])(
    "renders nothing for %s, and a valid body beside it still renders",
    (_label, value) => {
      const { container } = render(<KudoBody body={value} />);
      expect(container.textContent).toBe("");

      const valid = render(<KudoBody body={smallestKudoBody("control body")} />);
      expect(valid.container.textContent).toContain("control body");
    },
  );

  it("shows the shallow text and drops content nested deeper than the depth limit", () => {
    const deep = wrapInBlockquotes(paragraphOf(textNode("deep text")), 5000);
    const { container } = render(<KudoBody body={docOf(paragraphOf(textNode("shallow text")), deep)} />);

    expect(container.textContent).toContain("shallow text");
    expect(container.textContent).not.toContain("deep text");
  });

  it("renders the text at exactly the depth limit", () => {
    const { container } = render(<KudoBody body={quoteDepthDocument(kudoBodyMaxDepth - 3, "edge text")} />);

    expect(container.textContent).toContain("edge text");
  });

  it("shows the first rows of a document over the node limit and drops the rest", () => {
    const rows = Array.from({ length: kudoBodyMaxNodes }, (_, index) => paragraphOf(textNode(`row ${index}`)));
    const { container } = render(<KudoBody body={docOf(...rows)} />);

    expect(container.textContent).toContain("row 0");
    expect(container.textContent).not.toContain("row 999");
  });
});
