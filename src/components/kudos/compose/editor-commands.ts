import type { AddLinkInput } from "../../../features/kudos/rich-text/add-link-schema";

export type EditorMark = "bold" | "italic" | "strike";
export type EditorState = Record<EditorMark | "orderedList" | "quote", boolean>;

export const idleEditorState: EditorState = {
  bold: false,
  italic: false,
  strike: false,
  orderedList: false,
  quote: false,
};

export const sameEditorState = (a: EditorState, b: EditorState) =>
  a.bold === b.bold && a.italic === b.italic && a.strike === b.strike && a.orderedList === b.orderedList && a.quote === b.quote;

const markCommands: Record<EditorMark, string> = { bold: "bold", italic: "italic", strike: "strikeThrough" };
const mentionPattern = /(?:^|\s)@([^\s@]+(?:[^\S\n][^\s@]+){0,3})$/;
const mentionTermMaxLength = 50;

export const mentionStyle =
  "rounded-[2px] bg-(--saa-color-menu-item-selected-bg) px-0.5 font-bold whitespace-nowrap";

function commandState(command: string): boolean {
  try {
    return document.queryCommandState(command);
  } catch {
    return false;
  }
}

function hasAncestor(node: Node, editor: HTMLElement, tagName: string): boolean {
  for (let current: Node | null = node; current !== null && current !== editor; current = current.parentNode) {
    if (current instanceof HTMLElement && current.tagName === tagName) {
      return true;
    }
  }
  return false;
}

/** The selection range when it lies in the editor. */
export function rangeIn(editor: HTMLElement): Range | null {
  const selection = document.getSelection();
  if (!selection || selection.rangeCount === 0 || !editor.contains(selection.anchorNode)) {
    return null;
  }
  return selection.getRangeAt(0).cloneRange();
}

export function readEditorState(editor: HTMLElement): EditorState {
  const anchor = document.getSelection()?.anchorNode ?? null;
  if (anchor === null || !editor.contains(anchor)) {
    return idleEditorState;
  }
  return {
    bold: commandState(markCommands.bold),
    italic: commandState(markCommands.italic),
    strike: commandState(markCommands.strike),
    orderedList: hasAncestor(anchor, editor, "OL"),
    quote: hasAncestor(anchor, editor, "BLOCKQUOTE"),
  };
}

/** Brings the caret back to the editor: to the given range, or to the end of the text. */
export function focusEditor(editor: HTMLElement, range: Range | null): void {
  editor.focus();
  const selection = document.getSelection();
  if (!selection) {
    return;
  }
  if (range !== null && editor.contains(range.commonAncestorContainer)) {
    selection.removeAllRanges();
    selection.addRange(range);
  } else {
    selection.selectAllChildren(editor);
    selection.collapseToEnd();
  }
}

export const toggleMark = (mark: EditorMark) => document.execCommand(markCommands[mark]);
export const toggleOrderedList = () => document.execCommand("insertOrderedList");
export const insertPlainText = (text: string) => document.execCommand("insertText", false, text);

function insertAtCaret(editor: HTMLElement, range: Range | null, node: Node): void {
  focusEditor(editor, range);
  const selection = document.getSelection();
  if (!selection || selection.rangeCount === 0) {
    return;
  }
  const target = selection.getRangeAt(0);
  target.deleteContents();
  const space = document.createTextNode(" ");
  target.insertNode(space);
  target.insertNode(node);
  selection.collapse(space, 1);
}

/** The link is built from an element and its text, never from markup. */
export function insertLink(editor: HTMLElement, range: Range | null, link: AddLinkInput): void {
  const anchor = document.createElement("a");
  anchor.setAttribute("href", link.url);
  anchor.setAttribute("rel", "noopener noreferrer");
  anchor.textContent = link.text;
  insertAtCaret(editor, range, anchor);
}

export type MentionQuery = { term: string; range: Range };

/** The "@name" that ends at the caret, with the range that holds it. */
export function mentionQueryAt(editor: HTMLElement): MentionQuery | null {
  const selection = document.getSelection();
  const node = selection?.anchorNode ?? null;
  if (!selection || !selection.isCollapsed || node === null || node.nodeType !== Node.TEXT_NODE) {
    return null;
  }
  if (!editor.contains(node)) {
    return null;
  }
  const before = (node.nodeValue ?? "").slice(0, selection.anchorOffset);
  const term = mentionPattern.exec(before)?.[1];
  if (term === undefined || term.length > mentionTermMaxLength) {
    return null;
  }
  const range = document.createRange();
  range.setStart(node, before.length - term.length - 1);
  range.setEnd(node, before.length);
  return { term, range };
}

export function insertMention(editor: HTMLElement, range: Range, sunner: { id: string; name: string }): void {
  const mention = document.createElement("span");
  mention.setAttribute("contenteditable", "false");
  mention.dataset.mentionId = sunner.id;
  mention.dataset.mentionLabel = sunner.name;
  mention.className = mentionStyle;
  mention.textContent = `@${sunner.name}`;
  insertAtCaret(editor, range, mention);
}
