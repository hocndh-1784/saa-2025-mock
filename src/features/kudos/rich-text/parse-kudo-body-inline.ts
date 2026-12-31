import { enterNode, spendCharacters, type KudoBodyParseBudget } from "./kudo-body-parse-budget";
import {
  kudoBodyMarkTypes,
  kudoBodyMentionLabelMaxLength,
  type KudoBodyInline,
  type KudoBodyMark,
} from "./kudo-body-rules";
import { hasOnlyKeys, hasOwnKey, ownValue, toRecord, type OwnRecord } from "./own-property-access";
import { isSafeLinkHref } from "./safe-link-href";
import { isStorableText } from "./storable-text";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuidLength = 36;

function parseMark(value: unknown, budget: KudoBodyParseBudget): KudoBodyMark | null {
  const mark = toRecord(value);
  if (mark === null) {
    return null;
  }
  const type = ownValue(mark, "type");
  if (type === "bold" || type === "italic" || type === "strike") {
    return hasOnlyKeys(mark, ["type"]) ? { type } : null;
  }
  if (type !== "link" || !hasOnlyKeys(mark, ["type", "attrs"])) {
    return null;
  }
  const attrs = toRecord(ownValue(mark, "attrs"));
  if (attrs === null || !hasOnlyKeys(attrs, ["href"])) {
    return null;
  }
  const href = ownValue(attrs, "href");
  if (!isSafeLinkHref(href) || !spendCharacters(budget, href.length)) {
    return null;
  }
  return { type: "link", attrs: { href } };
}

function parseMarks(value: unknown, budget: KudoBodyParseBudget): KudoBodyMark[] | null {
  if (!Array.isArray(value) || value.length > kudoBodyMarkTypes.length) {
    return null;
  }
  const items: unknown[] = value;
  const marks: KudoBodyMark[] = [];
  for (const item of items) {
    const mark = parseMark(item, budget);
    if (mark === null || marks.some((seen) => seen.type === mark.type)) {
      return null;
    }
    marks.push(mark);
  }
  return marks;
}

function parseText(node: OwnRecord, budget: KudoBodyParseBudget): KudoBodyInline | null {
  if (!hasOnlyKeys(node, ["type", "text"], ["marks"])) {
    return null;
  }
  const text = ownValue(node, "text");
  if (typeof text !== "string" || text === "" || !spendCharacters(budget, text.length) || !isStorableText(text)) {
    return null;
  }
  if (!hasOwnKey(node, "marks")) {
    return { type: "text", text };
  }
  const marks = parseMarks(ownValue(node, "marks"), budget);
  return marks === null ? null : { type: "text", text, marks };
}

function parseMention(node: OwnRecord): KudoBodyInline | null {
  if (!hasOnlyKeys(node, ["type", "attrs"])) {
    return null;
  }
  const attrs = toRecord(ownValue(node, "attrs"));
  if (attrs === null || !hasOnlyKeys(attrs, ["id", "label"])) {
    return null;
  }
  const id = ownValue(attrs, "id");
  const label = ownValue(attrs, "label");
  if (typeof id !== "string" || id.length !== uuidLength || !uuidPattern.test(id)) {
    return null;
  }
  if (typeof label !== "string" || label === "" || label.length > kudoBodyMentionLabelMaxLength) {
    return null;
  }
  if (!isStorableText(label)) {
    return null;
  }
  return { type: "mention", attrs: { id, label } };
}

export function parseInline(value: unknown, depth: number, budget: KudoBodyParseBudget): KudoBodyInline | null {
  const node = enterNode(value, depth, budget);
  if (node === null) {
    return null;
  }
  switch (ownValue(node, "type")) {
    case "text":
      return parseText(node, budget);
    case "mention":
      return parseMention(node);
    default:
      return null;
  }
}
