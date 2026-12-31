import type {
  KudoBodyBlock,
  KudoBodyInline,
  KudoBodyJson,
  KudoBodyListItem,
  KudoBodyMark,
} from "../../../features/kudos/rich-text/kudo-body-rules";
import { kudoBodyToPlainText } from "../../../features/kudos/rich-text/kudo-body-to-plain-text";
import { isSafeLinkHref } from "../../../features/kudos/rich-text/safe-link-href";

export type SerializedEditorBody = { body: KudoBodyJson | null; text: string };

type Marks = { bold: boolean; italic: boolean; strike: boolean; href: string | null };
type Container = { blocks: KudoBodyBlock[]; line: KudoBodyInline[] | null };

const blockTags = new Set(["DIV", "P", "UL", "LI", "H1", "H2", "H3", "H4", "H5", "H6", "PRE", "SECTION", "ARTICLE"]);
const noBreakSpace = new RegExp(String.fromCharCode(0xa0), "g");
const noMarks: Marks = { bold: false, italic: false, strike: false, href: null };

function marksWithin(element: HTMLElement, outer: Marks): Marks {
  const marks = { ...outer };
  const tag = element.tagName;
  const { fontWeight, fontStyle, textDecoration, textDecorationLine } = element.style;
  if (tag === "B" || tag === "STRONG" || fontWeight === "bold" || Number(fontWeight) >= 600) {
    marks.bold = true;
  }
  if (fontWeight === "normal" || (fontWeight !== "" && Number(fontWeight) < 600)) {
    marks.bold = false;
  }
  if (tag === "I" || tag === "EM" || fontStyle === "italic") {
    marks.italic = true;
  }
  if (fontStyle === "normal") {
    marks.italic = false;
  }
  if (tag === "S" || tag === "STRIKE" || tag === "DEL" || `${textDecoration} ${textDecorationLine}`.includes("line-through")) {
    marks.strike = true;
  }
  const href = tag === "A" ? element.getAttribute("href") : null;
  if (marks.href === null && isSafeLinkHref(href)) {
    marks.href = href;
  }
  return marks;
}

function markList(marks: Marks): KudoBodyMark[] {
  const list: KudoBodyMark[] = [];
  if (marks.bold) {
    list.push({ type: "bold" });
  }
  if (marks.italic) {
    list.push({ type: "italic" });
  }
  if (marks.strike) {
    list.push({ type: "strike" });
  }
  if (marks.href !== null) {
    list.push({ type: "link", attrs: { href: marks.href } });
  }
  return list;
}

function addText(into: Container, text: string, marks: Marks): void {
  if (text === "") {
    return;
  }
  const line = (into.line ??= []);
  const list = markList(marks);
  const last = line[line.length - 1];
  if (last?.type === "text" && JSON.stringify(last.marks ?? []) === JSON.stringify(list)) {
    last.text += text;
  } else {
    line.push(list.length > 0 ? { type: "text", text, marks: list } : { type: "text", text });
  }
}

function endLine(into: Container, keepEmpty: boolean): void {
  if (into.line !== null && into.line.length > 0) {
    into.blocks.push({ type: "paragraph", content: into.line });
  } else if (keepEmpty) {
    into.blocks.push({ type: "paragraph" });
  }
  into.line = null;
}

const isBlank = (block: KudoBodyBlock | undefined) => block?.type === "paragraph" && block.content === undefined;

/** Ends the open line and drops the blank lines at both ends, or all of them inside a list item or a quote. */
function closed(container: Container, keepInnerBlanks: boolean): KudoBodyBlock[] {
  endLine(container, false);
  const blocks = keepInnerBlanks ? container.blocks : container.blocks.filter((block) => !isBlank(block));
  while (isBlank(blocks[0])) {
    blocks.shift();
  }
  while (isBlank(blocks[blocks.length - 1])) {
    blocks.pop();
  }
  return blocks;
}

function blocksOf(parent: Node): KudoBodyBlock[] {
  const inner: Container = { blocks: [], line: null };
  parent.childNodes.forEach((child) => walk(child, noMarks, inner));
  return closed(inner, false);
}

function addList(list: HTMLElement, into: Container): void {
  const items: KudoBodyListItem[] = [];
  list.childNodes.forEach((child) => {
    if (child instanceof HTMLElement && child.tagName === "LI") {
      const content = blocksOf(child);
      if (content.length > 0) {
        items.push({ type: "listItem", content });
      }
    }
  });
  if (items.length > 0) {
    into.blocks.push({ type: "orderedList", content: items });
  }
}

function walk(node: Node, marks: Marks, into: Container): void {
  if (node.nodeType === Node.TEXT_NODE) {
    const lines = (node.nodeValue ?? "").replace(noBreakSpace, " ").split("\n");
    lines.forEach((text, index) => {
      if (index > 0) {
        endLine(into, true);
      }
      addText(into, text, marks);
    });
    return;
  }
  if (!(node instanceof HTMLElement)) {
    return;
  }
  const { mentionId, mentionLabel } = node.dataset;
  if (mentionId && mentionLabel) {
    (into.line ??= []).push({ type: "mention", attrs: { id: mentionId, label: mentionLabel } });
    return;
  }
  const tag = node.tagName;
  if (tag === "BR") {
    endLine(into, true);
  } else if (tag === "OL" || tag === "BLOCKQUOTE") {
    endLine(into, false);
    if (tag === "OL") {
      addList(node, into);
    } else {
      const content = blocksOf(node);
      if (content.length > 0) {
        into.blocks.push({ type: "blockquote", content });
      }
    }
  } else if (blockTags.has(tag)) {
    endLine(into, false);
    node.childNodes.forEach((child) => walk(child, marks, into));
    endLine(into, false);
  } else if (tag !== "SCRIPT" && tag !== "STYLE") {
    const inner = marksWithin(node, marks);
    node.childNodes.forEach((child) => walk(child, inner, into));
  }
}

/** Reads the editable region into the stored format. Elements it does not know give their text only. */
export function serializeEditorBody(root: Node): SerializedEditorBody {
  const doc: Container = { blocks: [], line: null };
  root.childNodes.forEach((child) => walk(child, noMarks, doc));
  const content = closed(doc, true);
  if (content.length === 0) {
    return { body: null, text: "" };
  }
  const body: KudoBodyJson = { type: "doc", content };
  return { body, text: kudoBodyToPlainText(body) };
}
