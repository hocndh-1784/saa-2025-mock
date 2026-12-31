import { kudoBodyMaxDepth, kudoBodyMaxNodes } from "./kudo-body-rules";
import { ownValue, toRecord, type OwnRecord } from "./own-property-access";
import { isSafeLinkHref } from "./safe-link-href";

export type ReadableKudoText = {
  kind: "text";
  text: string;
  bold: boolean;
  italic: boolean;
  strike: boolean;
  href: string | null;
};

export type ReadableKudoInline = ReadableKudoText | { kind: "mention"; label: string };

export type ReadableKudoBlock =
  | { kind: "paragraph"; content: ReadableKudoInline[] }
  | { kind: "orderedList"; items: ReadableKudoBlock[][] }
  | { kind: "blockquote"; content: ReadableKudoBlock[] };

type Budget = { nodes: number };
type NodeReader<Node> = (node: OwnRecord, depth: number, budget: Budget) => Node | null;

const maxMarksRead = 16;

function attribute(node: OwnRecord, name: string): unknown {
  const attrs = toRecord(ownValue(node, "attrs"));
  return attrs === null ? undefined : ownValue(attrs, name);
}

function readChildren<Node>(node: OwnRecord, depth: number, budget: Budget, read: NodeReader<Node>): Node[] {
  const content = ownValue(node, "content");
  const children: Node[] = [];
  if (!Array.isArray(content) || depth > kudoBodyMaxDepth) {
    return children;
  }
  const items: unknown[] = content;
  for (let index = 0; index < items.length && budget.nodes < kudoBodyMaxNodes; index += 1) {
    budget.nodes += 1;
    const item = toRecord(items[index]);
    const child = item === null ? null : read(item, depth, budget);
    if (child !== null) {
      children.push(child);
    }
  }
  return children;
}

function readText(node: OwnRecord): ReadableKudoText | null {
  const text = ownValue(node, "text");
  if (typeof text !== "string" || text === "") {
    return null;
  }
  const readable: ReadableKudoText = { kind: "text", text, bold: false, italic: false, strike: false, href: null };
  const marks = ownValue(node, "marks");
  if (!Array.isArray(marks)) {
    return readable;
  }
  const items: unknown[] = marks;
  for (let index = 0; index < items.length && index < maxMarksRead; index += 1) {
    const mark = toRecord(items[index]);
    const type = mark === null ? undefined : ownValue(mark, "type");
    if (type === "bold") {
      readable.bold = true;
    } else if (type === "italic") {
      readable.italic = true;
    } else if (type === "strike") {
      readable.strike = true;
    } else if (type === "link" && mark !== null && readable.href === null) {
      const href = attribute(mark, "href");
      readable.href = isSafeLinkHref(href) ? href : null;
    }
  }
  return readable;
}

function readInline(node: OwnRecord): ReadableKudoInline | null {
  switch (ownValue(node, "type")) {
    case "text":
      return readText(node);
    case "mention": {
      const label = attribute(node, "label");
      return typeof label === "string" && label !== "" ? { kind: "mention", label } : null;
    }
    default:
      return null;
  }
}

function readListItem(node: OwnRecord, depth: number, budget: Budget): ReadableKudoBlock[] | null {
  if (ownValue(node, "type") !== "listItem") {
    return null;
  }
  const blocks = readChildren(node, depth + 1, budget, readBlock);
  return blocks.length === 0 ? null : blocks;
}

function readBlock(node: OwnRecord, depth: number, budget: Budget): ReadableKudoBlock | null {
  switch (ownValue(node, "type")) {
    case "paragraph":
      return { kind: "paragraph", content: readChildren(node, depth + 1, budget, readInline) };
    case "orderedList": {
      const items = readChildren(node, depth + 1, budget, readListItem);
      return items.length === 0 ? null : { kind: "orderedList", items };
    }
    case "blockquote": {
      const content = readChildren(node, depth + 1, budget, readBlock);
      return content.length === 0 ? null : { kind: "blockquote", content };
    }
    default:
      return null;
  }
}

export function readKudoBodyLeniently(body: unknown): ReadableKudoBlock[] {
  try {
    const doc = toRecord(body);
    if (doc === null || ownValue(doc, "type") !== "doc") {
      return [];
    }
    return readChildren(doc, 2, { nodes: 1 }, readBlock);
  } catch {
    return [];
  }
}
