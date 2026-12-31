import { describe, expect, it } from "vitest";

import {
  docOf,
  expectRefused,
  linkedKudoBody,
  mentionNode,
  paragraphOf,
  smallestKudoBody,
  syntheticMentionId,
} from "./hostile-kudo-bodies";
import { kudoBodySchema } from "./kudo-body-schema";

// Postgres text and jsonb hold neither U+0000 nor half of a surrogate pair. A body
// carrying one would pass every other rule and then fail inside send_kudo.
const unstorable: Array<[string, string]> = [
  ["a NUL character", "a\u0000b"],
  ["a lone high surrogate", "a\ud800b"],
  ["a lone low surrogate", "a\udc00b"],
  ["a surrogate pair in the wrong order", "\udc00\ud800"],
];

describe("kudoBodySchema refuses text the database cannot store", () => {
  it.each(unstorable)("refuses a text node holding %s", (_label, text) => {
    expectRefused(smallestKudoBody(text));
  });

  it.each(unstorable)("refuses a mention label holding %s", (_label, label) => {
    expectRefused(docOf(paragraphOf(mentionNode(syntheticMentionId, label))));
  });

  it.each(unstorable)("refuses a link address holding %s", (_label, text) => {
    expectRefused(linkedKudoBody(`https://example.test/${text}`));
  });

  it("accepts an emoji, which is a complete surrogate pair", () => {
    const body = docOf(paragraphOf({ type: "text", text: "Thanks 🎉" }, mentionNode(syntheticMentionId, "Sunner 🎉")));

    expect(kudoBodySchema.safeParse(body).success).toBe(true);
  });
});

describe("kudoBodySchema answers a refusal, never an exception", () => {
  it("refuses an object whose property read throws", () => {
    const hostile = Object.defineProperty({ type: "doc" }, "content", {
      enumerable: true,
      get: () => {
        throw new Error("synthetic getter failure");
      },
    });

    expect(() => kudoBodySchema.safeParse(hostile)).not.toThrow();
    expectRefused(hostile);
  });
});
