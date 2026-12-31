export const kudoBodyNodeTypes = [
  "doc",
  "paragraph",
  "text",
  "orderedList",
  "listItem",
  "blockquote",
  "mention",
] as const;

export const kudoBodyMarkTypes = ["bold", "italic", "strike", "link"] as const;

export const kudoBodyMaxDepth = 8;
export const kudoBodyMaxNodes = 1000;
export const kudoBodyMaxSerializedBytes = 65_536;
export const kudoBodyLinkHrefMaxLength = 2048;
export const kudoBodyMentionLabelMaxLength = 100;

export type KudoBodyMark =
  | { type: "bold" | "italic" | "strike" }
  | { type: "link"; attrs: { href: string } };

export type KudoBodyInline =
  | { type: "text"; text: string; marks?: KudoBodyMark[] }
  | { type: "mention"; attrs: { id: string; label: string } };

export type KudoBodyParagraph = { type: "paragraph"; content?: KudoBodyInline[] };

export type KudoBodyListItem = { type: "listItem"; content: KudoBodyBlock[] };

export type KudoBodyBlock =
  | KudoBodyParagraph
  | { type: "orderedList"; content: KudoBodyListItem[] }
  | { type: "blockquote"; content: KudoBodyBlock[] };

export type KudoBodyJson = { type: "doc"; content: KudoBodyBlock[] };
