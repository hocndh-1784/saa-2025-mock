const paragraphTags = new Set(["DIV", "P"]);
const wrappableTags = new Set(["DIV", "P", "OL", "UL"]);
const lineEndTags = new Set(["DIV", "P", "OL", "UL", "BLOCKQUOTE"]);

const isElement = (node: Node | null): node is HTMLElement => node instanceof HTMLElement;
const endsLine = (node: Node | null) => isElement(node) && lineEndTags.has(node.tagName);

function ancestorWithin(node: Node, editor: HTMLElement, matches: (element: HTMLElement) => boolean): HTMLElement | null {
  for (let current: Node | null = node; current !== null && current !== editor; current = current.parentNode) {
    if (isElement(current) && matches(current)) {
      return current;
    }
  }
  return null;
}

function childHolding(parent: Node, node: Node, offset: number): Node | null {
  if (node === parent) {
    return parent.childNodes[offset] ?? parent.lastChild;
  }
  let current = node;
  while (current.parentNode !== null && current.parentNode !== parent) {
    current = current.parentNode;
  }
  return current;
}

function emptyLine(): HTMLElement {
  const line = document.createElement("div");
  line.appendChild(document.createElement("br"));
  return line;
}

/** Gathers the unwrapped line around a child of the editor into one block. */
function lineAround(start: Node): HTMLElement {
  const line = document.createElement("div");
  let first = start;
  while (first.previousSibling !== null && !endsLine(first.previousSibling) && first.previousSibling.nodeName !== "BR") {
    first = first.previousSibling;
  }
  first.parentNode?.insertBefore(line, first);
  let next: Node | null = first;
  while (next !== null && !endsLine(next)) {
    const following: Node | null = next.nextSibling;
    line.appendChild(next);
    if (next.nodeName === "BR") {
      break;
    }
    next = following;
  }
  return line;
}

function wrapInQuote(editor: HTMLElement, anchor: Node, offset: number): Node | null {
  const nearest = ancestorWithin(anchor, editor, (element) => wrappableTags.has(element.tagName));
  let block = nearest;
  let caretTarget: Node | null = null;
  // A block that holds other blocks, such as a list above the caret, is not quoted as a whole.
  if (nearest === null || (paragraphTags.has(nearest.tagName) && Array.from(nearest.children).some(endsLine))) {
    const holder = nearest ?? editor;
    const child = childHolding(holder, anchor, offset);
    if (child === null) {
      block = holder.appendChild(emptyLine());
      caretTarget = block;
    } else if (isElement(child) && endsLine(child)) {
      block = child;
      caretTarget = block;
    } else {
      block = lineAround(child);
      caretTarget = anchor === holder ? block : null;
    }
  }
  if (block === null) {
    return null;
  }
  const quote = document.createElement("blockquote");
  block.parentNode?.insertBefore(quote, block);
  quote.appendChild(block);
  return caretTarget;
}

/** Takes the block of the caret out of its quote and leaves the blocks before and after it quoted. */
function liftOutOfQuote(quote: HTMLElement, anchor: Node, offset: number): Node | null {
  const parent = quote.parentNode;
  if (parent === null) {
    return null;
  }
  const child = childHolding(quote, anchor, offset);
  let caretTarget: Node | null = null;
  let lifted: Node;
  if (child === null) {
    lifted = emptyLine();
    caretTarget = lifted;
  } else if (endsLine(child)) {
    lifted = child;
    caretTarget = anchor === quote ? lifted : null;
  } else {
    lifted = lineAround(child);
    caretTarget = anchor === quote ? lifted : null;
  }
  const tail = quote.cloneNode(false);
  while (lifted.nextSibling !== null) {
    tail.appendChild(lifted.nextSibling);
  }
  parent.insertBefore(lifted, quote.nextSibling);
  if (tail.childNodes.length > 0) {
    parent.insertBefore(tail, lifted.nextSibling);
  }
  if (quote.childNodes.length === 0) {
    quote.remove();
  }
  return caretTarget;
}

/** Puts the block of the caret in a quote, or takes it out when it is in one. The caret stays where it was. */
export function toggleQuote(editor: HTMLElement): void {
  const selection = document.getSelection();
  const anchor = selection?.anchorNode ?? null;
  if (!selection || anchor === null || !editor.contains(anchor)) {
    return;
  }
  const offset = selection.anchorOffset;
  const quote = ancestorWithin(anchor, editor, (element) => element.tagName === "BLOCKQUOTE");
  const caretTarget = quote === null ? wrapInQuote(editor, anchor, offset) : liftOutOfQuote(quote, anchor, offset);
  if (caretTarget !== null) {
    selection.collapse(caretTarget, 0);
  } else if (anchor.isConnected) {
    selection.collapse(anchor, offset);
  }
}
