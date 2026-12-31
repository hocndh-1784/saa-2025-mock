import { useCallback, useRef, useState } from "react";

import type { Hashtag } from "../../../features/kudos/reference-list-queries";
import { sendKudoLimits } from "../../../features/kudos/send-kudo-schema";
import { CloseIcon } from "../../shared/placeholder-icons";
import { CheckIcon, PlusIcon } from "../compose/compose-icons";
import {
  composeAddButton,
  composeFieldText,
  composeFocusRing,
  composeListRow,
  composeListSurface,
} from "../compose/compose-styles";
import { useOutsidePress, usePopupEscape } from "../compose/use-dialog-keys";

export type HashtagPickerProps = {
  /** The list of the database, in the order it is shown. */
  hashtags: readonly Hashtag[];
  selectedIds: readonly number[];
  labels: {
    add: string;
    limit: string;
    list: string;
    remove: (hashtagName: string) => string;
  };
  onChange: (selectedIds: number[]) => void;
};

const chip = `flex h-12 max-w-full items-center gap-2 rounded-(--saa-radius-8) border border-(--saa-color-border) bg-white py-1 pr-2 pl-3 ${composeFieldText}`;

export function HashtagPicker({ hashtags, selectedIds, labels, onChange }: HashtagPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setIsOpen(false), []);
  useOutsidePress(rootRef, isOpen, close);
  usePopupEscape(rootRef, isOpen, close);

  const isFull = selectedIds.length >= sendKudoLimits.hashtagsMax;
  const selected = selectedIds
    .map((id) => hashtags.find((hashtag) => hashtag.id === id))
    .filter((hashtag): hashtag is Hashtag => hashtag !== undefined);
  const without = (id: number) => selectedIds.filter((selectedId) => selectedId !== id);

  const toggle = (id: number) => {
    if (selectedIds.includes(id)) {
      onChange(without(id));
    } else if (!isFull) {
      onChange([...selectedIds, id]);
    }
  };

  return (
    <div ref={rootRef} className="relative flex min-w-0 flex-1 flex-wrap items-center gap-2">
      {selected.map((hashtag) => (
        <span key={hashtag.id} className={chip}>
          <span className="min-w-0 break-words">#{hashtag.name}</span>
          <button
            type="button"
            aria-label={labels.remove(hashtag.name)}
            onClick={() => onChange(without(hashtag.id))}
            className={`flex size-6 shrink-0 items-center justify-center rounded-full ${composeFocusRing}`}
          >
            <CloseIcon className="size-4" />
          </button>
        </span>
      ))}
      <button
        type="button"
        aria-label={labels.add}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((wasOpen) => !wasOpen)}
        className={composeAddButton}
      >
        <PlusIcon />
        <span className="flex flex-col">
          <span>{labels.add.replace(/^\+\s*/, "")}</span>
          <span>{labels.limit}</span>
        </span>
      </button>
      {isOpen ? (
        <div
          role="listbox"
          aria-label={labels.list}
          aria-multiselectable="true"
          className={`absolute top-full left-0 z-10 mt-1 w-[318px] max-w-full ${composeListSurface}`}
        >
          {hashtags.map((hashtag) => {
            const isSelected = selectedIds.includes(hashtag.id);
            const isLocked = isFull && !isSelected;
            return (
              <button
                key={hashtag.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                aria-disabled={isLocked ? "true" : undefined}
                onClick={() => toggle(hashtag.id)}
                className={`focus-ring-inside ${composeListRow} ${isSelected ? "bg-(--saa-color-menu-item-selected-bg)" : ""} ${isLocked ? "cursor-not-allowed opacity-50" : ""}`}
              >
                <span className="min-w-0 break-words">#{hashtag.name}</span>
                {isSelected ? <CheckIcon className="shrink-0" /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
