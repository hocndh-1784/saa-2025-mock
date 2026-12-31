import { describe, expect, it } from "vitest";

import {
  docOf,
  documentWithSerializedBytes,
  expectRefused,
  mentionNode,
  paragraphOf,
  paragraphTextDocument,
  paragraphWithNodeCount,
  quoteDepthDocument,
  syntheticMentionId,
  textNode,
  utf8ByteLength,
} from "./hostile-kudo-bodies";
import {
  kudoBodyMaxDepth,
  kudoBodyMaxNodes,
  kudoBodyMaxSerializedBytes,
  kudoBodyMentionLabelMaxLength,
  kudoBodySchema,
} from "./kudo-body-schema";

describe("kudoBodySchema bounds depth, size and mention fields (AC-S-05)", () => {
  it("accepts nested lists and quotes at depth 8", () => {
    const body = docOf({
      type: "orderedList",
      content: [
        {
          type: "listItem",
          content: [
            {
              type: "orderedList",
              content: [
                {
                  type: "listItem",
                  content: [
                    { type: "blockquote", content: [paragraphOf(textNode("deep but allowed"))] },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });
    expect(kudoBodySchema.safeParse(body).success).toBe(true);
  });

  it("accepts a document exactly at the depth limit", () => {
    expect(kudoBodySchema.safeParse(quoteDepthDocument(kudoBodyMaxDepth - 3)).success).toBe(true);
  });

  it("refuses a document one level deeper than the limit", () => {
    expectRefused(quoteDepthDocument(kudoBodyMaxDepth - 2));
  });

  it("accepts a document of exactly the node limit", () => {
    expect(kudoBodySchema.safeParse(paragraphWithNodeCount(kudoBodyMaxNodes)).success).toBe(true);
  });

  it("refuses a document one node over the limit", () => {
    expectRefused(paragraphWithNodeCount(kudoBodyMaxNodes + 1));
  });

  it("accepts a text node of 5000 characters", () => {
    expect(kudoBodySchema.safeParse(docOf(paragraphOf(textNode("a".repeat(5000))))).success).toBe(true);
  });

  it("accepts a body of exactly the serialized byte limit, split over several text nodes", () => {
    const body = documentWithSerializedBytes(kudoBodyMaxSerializedBytes);
    expect(utf8ByteLength(body)).toBe(kudoBodyMaxSerializedBytes);
    expect(kudoBodySchema.safeParse(body).success).toBe(true);
  });

  it("refuses a body one byte over the serialized byte limit", () => {
    const body = documentWithSerializedBytes(kudoBodyMaxSerializedBytes + 1);
    expect(utf8ByteLength(body)).toBe(kudoBodyMaxSerializedBytes + 1);
    expectRefused(body);
  });

  it("counts UTF-8 bytes: multi-byte text under the character limit but over the byte limit is refused", () => {
    const body = paragraphTextDocument(Array.from({ length: 6 }, () => "ệ".repeat(5000)));
    expectRefused(body);
  });

  it("accepts multi-byte text whose byte count is under the limit", () => {
    const body = paragraphTextDocument(Array.from({ length: 4 }, () => "ệ".repeat(5000)));
    expect(utf8ByteLength(body)).toBeLessThan(kudoBodyMaxSerializedBytes);
    expect(kudoBodySchema.safeParse(body).success).toBe(true);
  });

  it("accepts a mention with a uuid id and a label", () => {
    const body = docOf(paragraphOf(mentionNode(syntheticMentionId, "Synthetic Sunner 01")));
    expect(kudoBodySchema.safeParse(body).success).toBe(true);
  });

  it.each(["not-a-uuid", "1", "3f1c9a52-6b7e-4d2a-9c1e", ""])("refuses a mention id of %j", (id) => {
    expectRefused(docOf(paragraphOf(mentionNode(id, "Synthetic Sunner 01"))));
  });

  it("accepts a mention label of exactly the label limit", () => {
    const label = "a".repeat(kudoBodyMentionLabelMaxLength);
    expect(kudoBodySchema.safeParse(docOf(paragraphOf(mentionNode(syntheticMentionId, label)))).success).toBe(
      true,
    );
  });

  it("refuses a mention label one character over the limit", () => {
    const label = "a".repeat(kudoBodyMentionLabelMaxLength + 1);
    expectRefused(docOf(paragraphOf(mentionNode(syntheticMentionId, label))));
  });

  it("refuses an empty mention label", () => {
    expectRefused(docOf(paragraphOf(mentionNode(syntheticMentionId, ""))));
  });
});
