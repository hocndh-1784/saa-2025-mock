"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useCloseOnComingSoon } from "@/lib/navigation/use-coming-soon";

import { CloseIcon, PencilIcon, RulesIcon } from "../shared/placeholder-icons";
import { NavEntry } from "./nav-entry";

export type QuickActionsButtonProps = {
  labels: { open: string; rules: string; writeKudos: string; close: string };
};

const actionStyle =
  "flex h-16 items-center gap-2 rounded-(--saa-radius-4) bg-(--saa-color-button-primary-bg) p-4 text-(length:--saa-type-24-size) leading-(--saa-type-24-line) whitespace-nowrap text-(--saa-color-button-primary-text) shadow-(--saa-shadow-award-thumb)";

/**
 * The floating button of every signed-in page. Opened, it is replaced by its
 * two actions and a close button; the focus follows it both ways.
 */
export function QuickActionsButton({ labels }: QuickActionsButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const focusOpenButtonOnceShown = useRef(false);

  const close = useCallback(() => {
    // The toast of another control also closes this menu, and must not pull the focus away from that control.
    focusOpenButtonOnceShown.current = containerRef.current?.contains(document.activeElement) ?? false;
    setIsOpen(false);
  }, []);
  useCloseOnComingSoon(close);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [isOpen, close]);

  useEffect(() => {
    if (!isOpen && focusOpenButtonOnceShown.current) {
      focusOpenButtonOnceShown.current = false;
      openButtonRef.current?.focus();
    }
  }, [isOpen]);

  return (
    <div ref={containerRef} className="fixed right-[19px] bottom-[42px] z-30 flex flex-col items-end gap-5">
      {isOpen ? (
        <>
          <NavEntry destination="rules" className={actionStyle}>
            <RulesIcon />
            {labels.rules}
          </NavEntry>
          <NavEntry destination="write-kudos" className={actionStyle}>
            <PencilIcon />
            {labels.writeKudos}
          </NavEntry>
          <button
            type="button"
            aria-label={labels.close}
            autoFocus
            onClick={close}
            className="flex size-14 items-center justify-center rounded-(--saa-radius-100) bg-(--saa-color-close-button-bg) text-(--saa-color-text-secondary-1)"
          >
            <CloseIcon />
          </button>
        </>
      ) : (
        <button
          ref={openButtonRef}
          type="button"
          aria-label={labels.open}
          onClick={() => setIsOpen(true)}
          className="flex h-16 w-[105px] items-center justify-center gap-2 rounded-(--saa-radius-100) bg-(--saa-color-button-primary-bg) text-(--saa-color-button-primary-text) shadow-(--saa-shadow-award-thumb)"
        >
          <PencilIcon />
          <RulesIcon />
        </button>
      )}
    </div>
  );
}
