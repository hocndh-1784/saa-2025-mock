import { useEffect, type RefObject } from "react";

import { useDialogKeys } from "../kudos/compose/use-dialog-keys";

/**
 * What every modal of the app does while it is mounted: the page behind does
 * not scroll, the panel takes the focus and keeps Tab inside, Escape closes,
 * and the control that opened it gets the focus back.
 */
export function useModalDialog(panelRef: RefObject<HTMLElement | null>, onClose: () => void): void {
  useDialogKeys(panelRef, onClose);

  useEffect(() => {
    const opener = document.activeElement;
    const pageOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    return () => {
      document.body.style.overflow = pageOverflow;
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus();
        // A control that was disabled meanwhile takes no focus. Its nearest focusable container keeps the place.
        if (document.activeElement !== opener) {
          opener.closest<HTMLElement>("[tabindex]")?.focus();
        }
      }
    };
  }, [panelRef]);
}
