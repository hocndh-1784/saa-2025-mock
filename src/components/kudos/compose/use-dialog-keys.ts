import { useEffect, useRef, type RefObject } from "react";

const focusableSelector = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[contenteditable="true"]',
  "[tabindex]",
].join(",");

const openDialogs: symbol[] = [];

function tabStopsIn(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(focusableSelector)).filter(
    (element) => element.tabIndex >= 0 && !element.hasAttribute("hidden"),
  );
}

function keepTabInside(container: HTMLElement, event: KeyboardEvent): void {
  const stops = tabStopsIn(container);
  if (stops.length === 0) {
    event.preventDefault();
    container.focus();
    return;
  }
  const first = stops[0];
  const last = stops[stops.length - 1];
  const active = document.activeElement;
  const isInside = active instanceof HTMLElement && active !== container && container.contains(active);
  if (event.shiftKey) {
    if (!isInside || active === first) {
      event.preventDefault();
      last.focus();
    }
  } else if (!isInside || active === last) {
    event.preventDefault();
    first.focus();
  }
}

/**
 * Escape and Tab for a modal dialog. The listeners are native: React listens
 * at the document, which is too late to keep Escape from the layers below.
 * Only the dialog opened last answers.
 */
export function useDialogKeys(ref: RefObject<HTMLElement | null>, onEscape: () => void): void {
  const latestOnEscape = useRef(onEscape);

  useEffect(() => {
    latestOnEscape.current = onEscape;
  }, [onEscape]);

  useEffect(() => {
    const container = ref.current;
    if (!container) {
      return;
    }
    const id = Symbol("dialog");
    openDialogs.push(id);

    const handle = (event: KeyboardEvent) => {
      if (openDialogs[openDialogs.length - 1] !== id) {
        return;
      }
      if (event.key === "Escape") {
        event.stopPropagation();
        latestOnEscape.current();
      } else if (event.key === "Tab") {
        keepTabInside(container, event);
      }
    };
    const handleOutside = (event: KeyboardEvent) => {
      if (!(event.target instanceof Node) || !container.contains(event.target)) {
        handle(event);
      }
    };

    container.addEventListener("keydown", handle);
    document.addEventListener("keydown", handleOutside);
    return () => {
      container.removeEventListener("keydown", handle);
      document.removeEventListener("keydown", handleOutside);
      const index = openDialogs.indexOf(id);
      if (index >= 0) {
        openDialogs.splice(index, 1);
      }
    };
  }, [ref]);
}

/** Escape for a list inside a dialog: it closes the list and goes no further. */
export function usePopupEscape(ref: RefObject<HTMLElement | null>, isOpen: boolean, onEscape: () => void): void {
  useEffect(() => {
    const element = ref.current;
    if (!isOpen || !element) {
      return;
    }
    const handle = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onEscape();
      }
    };
    element.addEventListener("keydown", handle);
    return () => element.removeEventListener("keydown", handle);
  }, [ref, isOpen, onEscape]);
}

/** A press anywhere outside the element. */
export function useOutsidePress(ref: RefObject<HTMLElement | null>, isOpen: boolean, onOutside: () => void): void {
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handle = (event: MouseEvent) => {
      const element = ref.current;
      if (element && event.target instanceof Node && !element.contains(event.target)) {
        onOutside();
      }
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [ref, isOpen, onOutside]);
}
