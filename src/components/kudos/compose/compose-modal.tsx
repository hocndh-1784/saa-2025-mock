import { useId, useRef } from "react";

import { useModalDialog } from "../../shared/use-modal-dialog";
import { ComposeForm, type ComposeFormProps } from "./compose-form";
import { composeMask, composePanel } from "./compose-styles";

export type ComposeModalProps = ComposeFormProps;

/**
 * The "Viết Kudo" dialog over the dimmed page. It is rendered only while open,
 * so each opening starts with an empty form. A press on the dimmed page does
 * not close it; "Hủy" and Escape do.
 */
export function ComposeModal(props: ComposeModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useModalDialog(panelRef, props.onCancel);

  return (
    <div className={`fixed inset-0 z-50 flex items-start justify-center overflow-x-hidden overflow-y-auto p-4 ${composeMask}`}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`my-auto ${composePanel}`}
      >
        <h2
          id={titleId}
          className="text-center text-(length:--saa-type-24-size) leading-(--saa-type-24-line) sm:text-[32px] sm:leading-10"
        >
          {props.copy.title}
        </h2>
        <ComposeForm {...props} />
      </div>
    </div>
  );
}
