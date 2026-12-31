"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { useAppModals } from "@/features/modals/app-modal-context";
import { awaitArrivalAtTop } from "@/lib/navigation/arrival-at-top-of-page";
import { resolveDestination, type DestinationKey } from "@/lib/navigation/destination-table";
import { scrollToTopOfThisPage } from "@/lib/navigation/scroll-to-top-of-this-page";
import { useComingSoon } from "@/lib/navigation/use-coming-soon";

export type NavEntryProps = {
  destination: DestinationKey;
  children: ReactNode;
  className?: string;
  /** For an icon-only entry. */
  ariaLabel?: string;
  /** A navigation bar sets this, so the entry of the open page is announced and styled as current. */
  marksCurrentPage?: boolean;
};

/**
 * One entry of the navigation rule: a destination with a screen is a link, a
 * link to the page already open scrolls it to the top, a destination that is
 * a modal is a button that opens it, and a destination without a screen is a
 * button that shows the coming-soon toast.
 */
export function NavEntry({ destination, children, className, ariaLabel, marksCurrentPage = false }: NavEntryProps) {
  const pathname = usePathname();
  const showComingSoon = useComingSoon();
  const modals = useAppModals();
  const target = resolveDestination(destination);

  if (target.kind === "modal") {
    return (
      <button type="button" aria-label={ariaLabel} onClick={() => modals.open(target.name)} className={className}>
        {children}
      </button>
    );
  }

  if (target.kind === "coming-soon") {
    return (
      <button type="button" aria-label={ariaLabel} onClick={showComingSoon} className={className}>
        {children}
      </button>
    );
  }

  const isCurrentPage = pathname === target.href;
  return (
    <Link
      href={target.href}
      aria-label={ariaLabel}
      aria-current={isCurrentPage && marksCurrentPage ? "page" : undefined}
      onClick={isCurrentPage ? scrollToTopOfThisPage : undefined}
      onNavigate={isCurrentPage ? undefined : () => awaitArrivalAtTop(target.href)}
      className={className}
    >
      {children}
    </Link>
  );
}
