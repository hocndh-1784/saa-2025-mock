"use client";

import Image from "next/image";
import { useId, useRef } from "react";

import { badgeImageSrc } from "../../lib/badges/badge-catalog";
import { CloseIcon } from "../shared/placeholder-icons";
import { useModalDialog } from "../shared/use-modal-dialog";

export type SecretBoxDialogLabels = {
  titleBefore: string;
  titleAfter: string;
  instructionBefore: string;
  instructionAfter: string;
  unopenedCount: string;
  /** Accessible name of the box, which the design draws as a picture only. */
  box: string;
  close: string;
};

export type SecretBoxDialogProps = {
  boxesLeft: number;
  /** The badge of the latest opening, or null when none has succeeded since the modal opened. */
  receivedBadge: string | null;
  isOpening: boolean;
  errorMessage: string | null;
  labels: SecretBoxDialogLabels;
  onOpenBox: () => void;
  onClose: () => void;
};

const smallText = "text-[13px] leading-[19px] tracking-[0.4px]";
const divider = "h-px w-full border-0 bg-(--saa-color-divider)";

export function SecretBoxDialog({
  boxesLeft,
  receivedBadge,
  isOpening,
  errorMessage,
  labels,
  onOpenBox,
  onClose,
}: SecretBoxDialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useModalDialog(panelRef, onClose);

  const isAfterOpening = receivedBadge !== null;
  const canOpen = boxesLeft > 0 && !isOpening;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-x-hidden overflow-y-auto bg-[rgba(0,16,26,0.8)] p-4">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="my-auto flex w-full max-w-[652px] flex-col items-center gap-[22px] rounded-[13px] bg-(--saa-color-page-bg) px-3 py-6 text-(--saa-color-text-secondary-1) outline-none"
      >
        <div className="flex w-full items-center gap-2">
          <h2
            id={titleId}
            className="min-w-0 flex-1 pl-10 text-center text-(length:--saa-type-20-size) leading-(--saa-type-20-line) text-(--saa-color-text-primary-1) sm:text-[25px]"
          >
            {isAfterOpening ? labels.titleAfter : labels.titleBefore}
          </h2>
          <button
            type="button"
            aria-label={labels.close}
            onClick={onClose}
            className="flex size-8 shrink-0 items-center justify-center rounded-(--saa-radius-4) hover:text-(--saa-color-text-primary-1)"
          >
            <CloseIcon />
          </button>
        </div>
        <hr className={divider} />
        {boxesLeft > 0 ? (
          <p className={smallText}>{isAfterOpening ? labels.instructionAfter : labels.instructionBefore}</p>
        ) : null}
        <div className="relative aspect-square w-full max-w-[min(557px,55dvh)]">
          {/* aria-disabled keeps the focus on the box, which a disabled button would drop. */}
          <button
            type="button"
            aria-label={labels.box}
            aria-disabled={!canOpen}
            aria-busy={isOpening}
            onClick={canOpen ? onOpenBox : undefined}
            className="block size-full rounded-(--saa-radius-16) hover:brightness-110 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:brightness-100"
          >
            <Image
              src="/placeholders/secret-box.svg"
              alt=""
              width={557}
              height={557}
              unoptimized
              className="size-full"
            />
          </button>
          {/* Outside the button, so the badge is an image of its own and is announced when it arrives. */}
          <div aria-live="polite" className="pointer-events-none absolute inset-0 flex items-center justify-center">
            {receivedBadge !== null ? (
              <Image
                src={badgeImageSrc(receivedBadge)}
                alt={receivedBadge}
                width={240}
                height={240}
                unoptimized
                className="size-2/5 drop-shadow-[0_0_24px_#fae287]"
              />
            ) : null}
          </div>
        </div>
        {errorMessage !== null ? (
          <p role="alert" className="text-center text-[#ff7875]">
            {errorMessage}
          </p>
        ) : null}
        <hr className={divider} />
        <p aria-live="polite" className={`flex flex-wrap items-center justify-center gap-1.5 ${smallText}`}>
          <span>{labels.unopenedCount}</span>{" "}
          <span className="text-[29px] leading-[35px] tracking-normal text-(--saa-color-text-primary-1)">
            {String(boxesLeft).padStart(2, "0")}
          </span>
        </p>
      </div>
    </div>
  );
}
