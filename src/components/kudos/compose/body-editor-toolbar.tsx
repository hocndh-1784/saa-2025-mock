import type { ReactNode } from "react";

import type { ComposeCopy } from "./compose-copy";
import { BoldIcon, ItalicIcon, LinkIcon, NumberedListIcon, QuoteIcon, StrikeIcon } from "./compose-icons";
import type { EditorState } from "./editor-commands";

export type EditorToolName = keyof EditorState | "link";

export type BodyEditorToolbarProps = {
  copy: Pick<ComposeCopy, "toolbar" | "bold" | "italic" | "strike" | "orderedList" | "link" | "quote">;
  state: EditorState;
  onTool: (tool: EditorToolName) => void;
};

const tools: readonly { name: EditorToolName; icon: ReactNode }[] = [
  { name: "bold", icon: <BoldIcon /> },
  { name: "italic", icon: <ItalicIcon /> },
  { name: "strike", icon: <StrikeIcon /> },
  { name: "orderedList", icon: <NumberedListIcon /> },
  { name: "link", icon: <LinkIcon /> },
  { name: "quote", icon: <QuoteIcon /> },
];

const cell = "-ml-px border border-(--saa-color-border) first:ml-0 first:rounded-tl-(--saa-radius-8)";

/** The six formats of row C. A press does not take the focus, so the caret stays in the body. */
export function BodyEditorToolbar({ copy, state, onTool }: BodyEditorToolbarProps) {
  return (
    <div role="toolbar" aria-label={copy.toolbar} className="flex">
      {tools.map(({ name, icon }) => {
        const isPressed = name === "link" ? undefined : state[name];
        return (
          <button
            key={name}
            type="button"
            aria-label={copy[name]}
            aria-pressed={isPressed}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onTool(name)}
            className={`focus-ring-inside flex h-10 items-center justify-center px-2 focus-visible:outline-(--saa-color-button-primary-text) sm:px-4 ${cell} ${isPressed ? "bg-(--saa-color-button-primary-bg)" : ""}`}
          >
            {icon}
          </button>
        );
      })}
      <div className={`min-w-0 flex-1 rounded-tr-(--saa-radius-8) ${cell}`} />
    </div>
  );
}
