import { enterNode, type KudoBodyParseBudget } from "./kudo-body-parse-budget";
import {
  kudoBodyMaxNodes,
  kudoBodyMaxSerializedBytes,
  type KudoBodyBlock,
  type KudoBodyJson,
  type KudoBodyListItem,
} from "./kudo-body-rules";
import { hasOnlyKeys, hasOwnKey, ownValue, type OwnRecord } from "./own-property-access";
import { parseInline } from "./parse-kudo-body-inline";

type NodeParser<Node> = (value: unknown, depth: number, budget: KudoBodyParseBudget) => Node | null;

const containerKeys = ["type", "content"] as const;

function parseChildren<Node>(
  value: unknown,
  depth: number,
  budget: KudoBodyParseBudget,
  parse: NodeParser<Node>,
): Node[] | null {
  if (!Array.isArray(value) || value.length > kudoBodyMaxNodes) {
    return null;
  }
  const items: unknown[] = value;
  const nodes: Node[] = [];
  for (const item of items) {
    const node = parse(item, depth, budget);
    if (node === null) {
      return null;
    }
    nodes.push(node);
  }
  return nodes;
}

function parseContainer<Node>(
  node: OwnRecord,
  depth: number,
  budget: KudoBodyParseBudget,
  parse: NodeParser<Node>,
): Node[] | null {
  if (!hasOnlyKeys(node, containerKeys)) {
    return null;
  }
  const content = parseChildren(ownValue(node, "content"), depth + 1, budget, parse);
  return content === null || content.length === 0 ? null : content;
}

function parseParagraph(node: OwnRecord, depth: number, budget: KudoBodyParseBudget): KudoBodyBlock | null {
  if (!hasOnlyKeys(node, ["type"], ["content"])) {
    return null;
  }
  if (!hasOwnKey(node, "content")) {
    return { type: "paragraph" };
  }
  const content = parseChildren(ownValue(node, "content"), depth + 1, budget, parseInline);
  return content === null ? null : { type: "paragraph", content };
}

function parseListItem(value: unknown, depth: number, budget: KudoBodyParseBudget): KudoBodyListItem | null {
  const node = enterNode(value, depth, budget);
  if (node === null || ownValue(node, "type") !== "listItem") {
    return null;
  }
  const content = parseContainer(node, depth, budget, parseBlock);
  return content === null ? null : { type: "listItem", content };
}

function parseBlock(value: unknown, depth: number, budget: KudoBodyParseBudget): KudoBodyBlock | null {
  const node = enterNode(value, depth, budget);
  if (node === null) {
    return null;
  }
  switch (ownValue(node, "type")) {
    case "paragraph":
      return parseParagraph(node, depth, budget);
    case "orderedList": {
      const content = parseContainer(node, depth, budget, parseListItem);
      return content === null ? null : { type: "orderedList", content };
    }
    case "blockquote": {
      const content = parseContainer(node, depth, budget, parseBlock);
      return content === null ? null : { type: "blockquote", content };
    }
    default:
      return null;
  }
}

function fitsSerializedLimit(body: KudoBodyJson): boolean {
  const serialized = JSON.stringify(body);
  return (
    serialized.length <= kudoBodyMaxSerializedBytes &&
    new TextEncoder().encode(serialized).length <= kudoBodyMaxSerializedBytes
  );
}

export function parseKudoBody(value: unknown): KudoBodyJson | null {
  const budget: KudoBodyParseBudget = { nodes: 0, characters: 0 };
  const doc = enterNode(value, 1, budget);
  if (doc === null || ownValue(doc, "type") !== "doc") {
    return null;
  }
  const content = parseContainer(doc, 1, budget, parseBlock);
  if (content === null) {
    return null;
  }
  const body: KudoBodyJson = { type: "doc", content };
  return fitsSerializedLimit(body) ? body : null;
}
