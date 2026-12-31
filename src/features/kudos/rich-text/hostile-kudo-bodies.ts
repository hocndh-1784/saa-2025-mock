// Test-only fixtures: hostile and boundary kudo bodies shared by the rich-text tests.
import { expect } from "vitest";

import { addLinkSchema } from "./add-link-schema";
import { kudoBodySchema } from "./kudo-body-schema";

export const syntheticMentionId = "3f1c9a52-6b7e-4d2a-9c1e-5a8b7d6e4f10";

export const unknownNodeTypes = [
  "script",
  "image",
  "iframe",
  "heading",
  "codeBlock",
  "table",
  "bulletList",
  "hardBreak",
] as const;

export const unknownMarkTypes = ["underline", "code", "textStyle"] as const;

export const unsafeLinkHrefs: readonly string[] = [
  "javascript:alert(1)",
  "JaVaScRiPt:alert(1)",
  "java\tscript:alert(1)",
  "&#106;avascript:alert(1)",
  "  https://example.test",
  "\thttps://example.test",
  "\u0000https://example.test",
  "data:text/html,<script>alert(1)</script>",
  "vbscript:msgbox(1)",
  "file:///etc/passwd",
  "ftp://example.test/file",
  "mailto:someone@example.test",
  "//evil.test",
  "/relative/path",
  "",
  "https://",
  "https://someone@example.test",
  "https://example.test/a\nb",
  "https://example.test/a b",
];

export const malformedLinkMarks: [string, unknown][] = [
  ["a null href", { type: "link", attrs: { href: null } }],
  ["a numeric href", { type: "link", attrs: { href: 1 } }],
  ["an object href", { type: "link", attrs: { href: {} } }],
  ["a missing href", { type: "link", attrs: {} }],
  ["no attrs", { type: "link" }],
];

export function docOf(...content: unknown[]): unknown {
  return { type: "doc", content };
}

export function paragraphOf(...content: unknown[]): unknown {
  return { type: "paragraph", content };
}

export function textNode(text: string, marks?: unknown[]): unknown {
  return marks === undefined ? { type: "text", text } : { type: "text", text, marks };
}

export function mentionNode(id: string, label: string): unknown {
  return { type: "mention", attrs: { id, label } };
}

export function smallestKudoBody(text: string): unknown {
  return docOf(paragraphOf(textNode(text)));
}

export function linkedKudoBody(href: unknown, text = "unsafe link text"): unknown {
  return docOf(paragraphOf(textNode(text, [{ type: "link", attrs: { href } }])));
}

export function httpsUrlOfLength(length: number): string {
  const prefix = "https://example.test/";
  return prefix + "a".repeat(length - prefix.length);
}

export function wrapInBlockquotes(inner: unknown, levels: number): unknown {
  let node = inner;
  for (let level = 0; level < levels; level += 1) {
    node = { type: "blockquote", content: [node] };
  }
  return node;
}

// Depth counts doc as 1, so the text inside N quote levels sits at depth N + 3.
export function quoteDepthDocument(levels: number, text = "depth text"): unknown {
  return docOf(wrapInBlockquotes(paragraphOf(textNode(text)), levels));
}

// Exactly `total` nodes, counting the doc, the paragraph and every text node.
export function paragraphWithNodeCount(total: number): unknown {
  const texts = Array.from({ length: total - 2 }, () => textNode("a"));
  return docOf(paragraphOf(...texts));
}

export function paragraphTextDocument(texts: string[]): unknown {
  return docOf(paragraphOf(...texts.map((text) => textNode(text))));
}

export function utf8ByteLength(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).length;
}

// ASCII text, so one character is one byte. The text is split over eight nodes so no single-node rule applies.
export function documentWithSerializedBytes(target: number): unknown {
  const chunkCount = 8;
  const emptyChunks = Array.from({ length: chunkCount }, () => "");
  const spare = target - utf8ByteLength(paragraphTextDocument(emptyChunks));
  const share = Math.floor(spare / chunkCount);
  const chunks = Array.from({ length: chunkCount }, (_, index) =>
    "a".repeat(share + (index < spare % chunkCount ? 1 : 0)),
  );
  return paragraphTextDocument(chunks);
}

// Each refusal also proves the schema is not refusing everything: a valid body must pass in the same test.
export function expectRefused(value: unknown): void {
  expect(
    kudoBodySchema.safeParse(smallestKudoBody("control body")).success,
    "a valid control body must be accepted",
  ).toBe(true);
  expect(kudoBodySchema.safeParse(value).success, "the hostile body must be refused").toBe(false);
}

export function addLinkIssueMessages(input: unknown): string[] {
  const result = addLinkSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

export function attributesIn(root: HTMLElement): { name: string; value: string }[] {
  return Array.from(root.querySelectorAll("*")).flatMap((element) =>
    Array.from(element.attributes, (attribute) => ({ name: attribute.name, value: attribute.value })),
  );
}
