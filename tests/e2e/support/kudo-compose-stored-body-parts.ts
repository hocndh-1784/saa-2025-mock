// Reads a stored kudos body (the JSON of the column `body_json`) into flat
// lists, so a spec can say which nodes, marks and keys the editor produced.

export type StoredBodyParts = {
  nodeTypes: string[];
  markTypes: string[];
  /** Every property name used anywhere in the document. */
  keys: string[];
  /** The text that carries each mark, joined in document order. */
  textByMark: Record<string, string>;
  mentionIds: string[];
  linkHrefs: string[];
};

/** The property names of the rich-text whitelist (decision D-135). */
export const allowedBodyKeys = ["type", "content", "text", "marks", "attrs", "href", "id", "label"];

type Collected = {
  nodeTypes: Set<string>;
  markTypes: Set<string>;
  keys: Set<string>;
  textByMark: Record<string, string>;
  mentionIds: string[];
  linkHrefs: string[];
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

function recordOf(value: unknown, parts: Collected): Record<string, unknown> {
  if (!isRecord(value)) {
    return {};
  }
  Object.keys(value).forEach((key) => parts.keys.add(key));
  return value;
}

function visitMark(value: unknown, text: string, parts: Collected): void {
  const mark = recordOf(value, parts);
  const type = String(mark.type);
  parts.markTypes.add(type);
  parts.textByMark[type] = `${parts.textByMark[type] ?? ""}${text}`;
  const attrs = recordOf(mark.attrs, parts);
  if (typeof attrs.href === "string") {
    parts.linkHrefs.push(attrs.href);
  }
}

function visitNode(value: unknown, parts: Collected): void {
  const node = recordOf(value, parts);
  const type = String(node.type);
  parts.nodeTypes.add(type);
  const attrs = recordOf(node.attrs, parts);
  if (type === "mention" && typeof attrs.id === "string") {
    parts.mentionIds.push(attrs.id);
  }
  const text = typeof node.text === "string" ? node.text : "";
  listOf(node.marks).forEach((mark) => visitMark(mark, text, parts));
  listOf(node.content).forEach((child) => visitNode(child, parts));
}

export function storedBodyPartsOf(body: unknown): StoredBodyParts {
  const parts: Collected = {
    nodeTypes: new Set(),
    markTypes: new Set(),
    keys: new Set(),
    textByMark: {},
    mentionIds: [],
    linkHrefs: [],
  };
  visitNode(body, parts);
  return {
    ...parts,
    nodeTypes: [...parts.nodeTypes],
    markTypes: [...parts.markTypes],
    keys: [...parts.keys],
  };
}
