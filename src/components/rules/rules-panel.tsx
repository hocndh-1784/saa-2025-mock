import { useId, useRef } from "react";

import { CloseIcon, PencilIcon } from "../shared/placeholder-icons";
import { useModalDialog } from "../shared/use-modal-dialog";
import type { RulesCopy } from "./rules-copy";
import { RulesPanelBody } from "./rules-panel-body";

export type RulesPanelProps = {
  copy: RulesCopy;
  onClose: () => void;
  onWriteKudos: () => void;
};

const buttonStyle =
  "flex h-14 items-center justify-center gap-2 rounded-(--saa-radius-4) p-4 text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-label) whitespace-nowrap";

/**
 * The "Thể lệ" dialog at the right edge of the window (screen b1Filzi9i6).
 * Its texts scroll between the title and the two buttons, which stay in view.
 */
export function RulesPanel({ copy, onClose, onWriteKudos }: RulesPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useModalDialog(panelRef, onClose);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div aria-hidden="true" onClick={onClose} className="absolute inset-0 bg-[rgba(0,16,26,0.8)]" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative flex h-full w-full max-w-[553px] flex-col gap-6 bg-(--saa-color-container-2) px-4 pt-6 pb-6 text-(--saa-color-text-secondary-1) outline-none sm:gap-10 sm:px-10 sm:pb-10"
      >
        <h2
          id={titleId}
          className="shrink-0 text-(length:--saa-type-28-size) leading-(--saa-type-28-line) text-(--saa-color-text-primary-1) sm:text-[45px] sm:leading-[52px]"
        >
          {copy.title}
        </h2>
        <div
          role="region"
          aria-labelledby={titleId}
          tabIndex={0}
          className="focus-ring-inside min-h-0 flex-1 overflow-y-auto overscroll-contain"
        >
          <RulesPanelBody copy={copy} />
        </div>
        <div className="flex shrink-0 gap-4">
          <button
            type="button"
            onClick={onClose}
            className={`shrink-0 border border-(--saa-color-border) bg-(--saa-color-button-secondary-bg) hover:text-(--saa-color-text-primary-1) ${buttonStyle}`}
          >
            <CloseIcon />
            {copy.close}
          </button>
          <button
            type="button"
            onClick={onWriteKudos}
            className={`min-w-0 flex-1 bg-(--saa-color-button-primary-bg) text-(--saa-color-button-primary-text) hover:opacity-90 ${buttonStyle}`}
          >
            <PencilIcon />
            {copy.writeKudos}
          </button>
        </div>
      </div>
    </div>
  );
}
