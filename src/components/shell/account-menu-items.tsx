"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { awaitArrivalAtTop } from "../../lib/navigation/arrival-at-top-of-page";
import { resolveDestination } from "../../lib/navigation/destination-table";
import { scrollToTopOfThisPage } from "../../lib/navigation/scroll-to-top-of-this-page";
import { useComingSoon } from "../../lib/navigation/use-coming-soon";
import { ChevronRightIcon, UserIcon } from "../shared/placeholder-icons";

export const accountMenuItemStyle =
  "flex h-14 w-full items-center justify-between gap-1 rounded-(--saa-radius-4) p-4 whitespace-nowrap hover:bg-(--saa-color-button-secondary-bg)";

const profile = resolveDestination("account-profile");

export function AccountMenuProfileItem({ onChoose }: { onChoose: () => void }) {
  const pathname = usePathname();
  if (profile.kind !== "route") {
    return null;
  }

  const isCurrentPage = pathname === profile.href;
  return (
    <Link
      href={profile.href}
      aria-current={isCurrentPage ? "page" : undefined}
      onClick={(event) => {
        onChoose();
        if (isCurrentPage) {
          scrollToTopOfThisPage(event);
        }
      }}
      onNavigate={isCurrentPage ? undefined : () => awaitArrivalAtTop(profile.href)}
      className={`${accountMenuItemStyle} aria-[current=page]:bg-(--saa-color-menu-item-selected-bg)`}
    >
      Profile
      <UserIcon />
    </Link>
  );
}

/** Drawn for the role "admin" only. No admin screen is specified, so it shows the coming-soon toast. */
export function AccountMenuAdminItem() {
  const showComingSoon = useComingSoon();
  return (
    <button type="button" onClick={showComingSoon} className={accountMenuItemStyle}>
      Dashboard
      <ChevronRightIcon />
    </button>
  );
}
