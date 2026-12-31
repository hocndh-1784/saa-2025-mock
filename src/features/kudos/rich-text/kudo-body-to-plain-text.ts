import {
  readKudoBodyLeniently,
  type ReadableKudoBlock,
  type ReadableKudoInline,
} from "./read-kudo-body-leniently";

function inlineText(inline: ReadableKudoInline): string {
  return inline.kind === "mention" ? `@${inline.label}` : inline.text;
}

function collectLines(blocks: ReadableKudoBlock[], lines: string[]): void {
  for (const block of blocks) {
    if (block.kind === "paragraph") {
      const line = block.content.map(inlineText).join("");
      if (line !== "") {
        lines.push(line);
      }
    } else if (block.kind === "orderedList") {
      for (const item of block.items) {
        collectLines(item, lines);
      }
    } else {
      collectLines(block.content, lines);
    }
  }
}

export function kudoBodyToPlainText(body: unknown): string {
  const lines: string[] = [];
  collectLines(readKudoBodyLeniently(body), lines);
  return lines.join("\n");
}
