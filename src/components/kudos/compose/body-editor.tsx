import { useCallback, useEffect, useId, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";

import type { AddLinkInput, AddLinkValidationCode } from "../../../features/kudos/rich-text/add-link-schema";
import type { SunnerHit } from "../../../features/sunners/search-sunners-query";
import { bodyEditorRegion } from "./body-editor-styles";
import { BodyEditorToolbar, type EditorToolName } from "./body-editor-toolbar";
import type { ComposeActionHandlers, ComposeCopy } from "./compose-copy";
import { composeHintText } from "./compose-styles";
import {
  focusEditor,
  idleEditorState,
  insertLink,
  insertMention,
  insertPlainText,
  mentionQueryAt,
  rangeIn,
  readEditorState,
  sameEditorState,
  toggleMark,
  toggleOrderedList,
} from "./editor-commands";
import { EditorLinkDialog } from "./editor-link-dialog";
import { toggleQuote } from "./editor-quote";
import { serializeEditorBody, type SerializedEditorBody } from "./serialize-editor-body";
import { SunnerOptionList, sunnerOptionId } from "./sunner-option-list";
import { usePopupEscape } from "./use-dialog-keys";
import { useSunnerSearch } from "./use-sunner-search";

export type BodyEditorProps = {
  copy: ComposeCopy;
  linkMessages: Record<AddLinkValidationCode, string>;
  search: ComposeActionHandlers["searchSunners"];
  onChange: (value: SerializedEditorBody) => void;
};

/** The body of a kudos: a contenteditable region read by `serializeEditorBody` (decision D-170). */
export function BodyEditor({ copy, linkMessages, search, onChange }: BodyEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const lastRange = useRef<Range | null>(null);
  const lastTerm = useRef<string | null>(null);
  const listId = useId();
  const [state, setState] = useState(idleEditorState);
  const [isEmpty, setIsEmpty] = useState(true);
  const [linkRange, setLinkRange] = useState<{ range: Range | null } | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const { hits, request, clear } = useSunnerSearch(search);
  const active = Math.min(activeIndex, hits.length - 1);
  usePopupEscape(wrapperRef, hits.length > 0, clear);

  const refresh = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) {
      return;
    }
    lastRange.current = rangeIn(editor) ?? lastRange.current;
    const next = readEditorState(editor);
    setState((previous) => (sameEditorState(previous, next) ? previous : next));
    const term = mentionQueryAt(editor)?.term ?? null;
    if (term !== lastTerm.current) {
      lastTerm.current = term;
      setActiveIndex(0);
      if (term === null) {
        clear();
      } else {
        request(term);
      }
    }
  }, [clear, request]);

  const sync = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) {
      return;
    }
    const value = serializeEditorBody(editor);
    setIsEmpty(value.text === "" && editor.querySelector("ol, blockquote") === null && editor.querySelectorAll("br").length <= 1);
    onChange(value);
    refresh();
  }, [onChange, refresh]);

  useEffect(() => {
    document.addEventListener("selectionchange", refresh);
    return () => document.removeEventListener("selectionchange", refresh);
  }, [refresh]);

  const runTool = (tool: EditorToolName) => {
    const editor = editorRef.current;
    if (!editor) {
      return;
    }
    if (tool === "link") {
      setLinkRange({ range: rangeIn(editor) ?? lastRange.current });
      return;
    }
    if (document.activeElement !== editor) {
      focusEditor(editor, lastRange.current);
    }
    if (tool === "orderedList") {
      toggleOrderedList();
    } else if (tool === "quote") {
      toggleQuote(editor);
    } else {
      toggleMark(tool);
    }
    sync();
    if (tool !== "orderedList" && tool !== "quote") {
      setState({ ...readEditorState(editor), [tool]: !state[tool] });
    }
  };

  const closeLink = (link: AddLinkInput | null) => {
    const editor = editorRef.current;
    if (editor && linkRange) {
      if (link === null) {
        focusEditor(editor, linkRange.range);
      } else {
        insertLink(editor, linkRange.range, link);
      }
    }
    setLinkRange(null);
    sync();
  };

  const closeMentions = () => {
    lastTerm.current = null;
    clear();
  };

  const chooseMention = (sunner: SunnerHit) => {
    const editor = editorRef.current;
    const query = editor ? mentionQueryAt(editor) : null;
    if (editor && query) {
      insertMention(editor, query.range, sunner);
    }
    closeMentions();
    sync();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.nativeEvent.isComposing) {
      return;
    }
    const key = event.key.toLowerCase();
    if (hits.length > 0 && (key === "arrowdown" || key === "arrowup" || key === "enter")) {
      event.preventDefault();
      if (key === "enter") {
        chooseMention(hits[active]);
      } else {
        setActiveIndex((active + (key === "arrowdown" ? 1 : hits.length - 1)) % hits.length);
      }
    } else if ((event.ctrlKey || event.metaKey) && !event.altKey && (key === "b" || key === "i" || key === "u")) {
      event.preventDefault();
      if (key !== "u") {
        runTool(key === "b" ? "bold" : "italic");
      }
    }
  };

  const onPaste = (event: ClipboardEvent<HTMLDivElement>) => {
    event.preventDefault();
    insertPlainText(event.clipboardData.getData("text/plain"));
  };

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div ref={wrapperRef} className="relative flex flex-col">
        <BodyEditorToolbar copy={copy} state={state} onTool={runTool} />
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          tabIndex={0}
          aria-multiline="true"
          aria-label={copy.bodyLabel}
          aria-placeholder={copy.bodyPlaceholder}
          aria-controls={hits.length > 0 ? listId : undefined}
          aria-activedescendant={hits.length > 0 ? sunnerOptionId(listId, active) : undefined}
          data-placeholder={copy.bodyPlaceholder}
          data-empty={isEmpty}
          onInput={sync}
          onBlur={closeMentions}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onDrop={(event) => event.preventDefault()}
          className={bodyEditorRegion}
        />
        {hits.length > 0 ? (
          <SunnerOptionList id={listId} label={copy.mentionList} hits={hits} activeIndex={active} onChoose={chooseMention} />
        ) : null}
      </div>
      <p className={composeHintText}>{copy.mentionHint}</p>
      {linkRange === null ? null : <EditorLinkDialog copy={copy} messages={linkMessages} onClose={closeLink} />}
    </div>
  );
}
