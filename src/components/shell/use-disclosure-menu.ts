"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

/**
 * State of one dropdown: a button that shows or hides a panel. While open, the
 * panel closes on a click outside the wrapper and on Esc, and Esc hands the
 * focus back to the button. The component puts `wrapperRef` on the element
 * that holds both the button and the panel.
 */
export function useDisclosureMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const toggle = useCallback(() => setIsOpen((open) => !open), []);
  const closeAndFocusButton = useCallback(() => {
    setIsOpen(false);
    buttonRef.current?.focus();
  }, []);
  /** Closes for a reason outside the menu: the focus returns to the button only when the menu held it. */
  const closeKeepingFocus = useCallback(() => {
    const menuHeldFocus = wrapperRef.current?.contains(document.activeElement) ?? false;
    setIsOpen(false);
    if (menuHeldFocus) {
      buttonRef.current?.focus();
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const closeOnClickOutside = (event: MouseEvent) => {
      if (event.target instanceof Node && !wrapperRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeAndFocusButton();
      }
    };
    document.addEventListener("click", closeOnClickOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("click", closeOnClickOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen, closeAndFocusButton]);

  return { isOpen, toggle, closeAndFocusButton, closeKeepingFocus, panelId, wrapperRef, buttonRef };
}
