"use client";

import { useEffect, useRef, useState } from "react";

import { comingSoonToastMs } from "../../../lib/navigation/use-coming-soon";
import { LinkIcon } from "./kudo-card-icons";
import { cardActionButton, cardLabelText } from "./kudo-card-styles";

/** The toast of rows B.4.4 and C.4.2. The frame gives it in English only, so it is the same in every language. */
const linkCopiedText = "Link copied — ready to share!";

const kudoLinkPath = (kudoId: string) => `/kudos?kudo=${encodeURIComponent(kudoId)}`;

export type KudoCardCopyLinkProps = {
  kudoId: string;
  label: string;
};

const toastBase = `pointer-events-none absolute right-0 bottom-full z-10 mb-1 max-w-full rounded-(--saa-radius-8) text-(--saa-color-text-primary-1) ${cardLabelText}`;
const toastShown = `${toastBase} border border-(--saa-color-border) bg-(--saa-color-container-2) px-6 py-3`;

/**
 * "Copy Link" and its toast. The toast is a live region that stays in the page
 * while empty and sits above the nearest positioned ancestor, the action row.
 */
export function KudoCardCopyLink({ kudoId, label }: KudoCardCopyLinkProps) {
  const [isCopied, setIsCopied] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (hideTimer.current) {
        clearTimeout(hideTimer.current);
      }
    },
    [],
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${kudoLinkPath(kudoId)}`);
    } catch {
      return;
    }
    if (hideTimer.current) {
      clearTimeout(hideTimer.current);
    }
    setIsCopied(true);
    hideTimer.current = setTimeout(() => setIsCopied(false), comingSoonToastMs);
  };

  return (
    <>
      <button type="button" onClick={() => void copy()} className={cardActionButton}>
        {label}
        <LinkIcon />
      </button>
      <span role="status" className={isCopied ? toastShown : toastBase}>
        {isCopied ? linkCopiedText : null}
      </span>
    </>
  );
}
