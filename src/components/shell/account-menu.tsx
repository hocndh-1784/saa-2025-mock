"use client";

import Image from "next/image";

import { useCloseOnComingSoon } from "../../lib/navigation/use-coming-soon";
import { ChevronRightIcon } from "../shared/placeholder-icons";
import { AccountMenuAdminItem, accountMenuItemStyle, AccountMenuProfileItem } from "./account-menu-items";
import { useDisclosureMenu } from "./use-disclosure-menu";

export type AccountMenuProps = {
  /** Accessible name of the avatar button, in the current language. */
  accountLabel: string;
  avatarSrc: string;
  /** From the verified profile row. It chooses what is drawn and grants nothing. */
  role: "user" | "admin";
  signOutAction: (formData: FormData) => void | Promise<void>;
};

export function AccountMenu({ accountLabel, avatarSrc, role, signOutAction }: AccountMenuProps) {
  const { wrapperRef, buttonRef, isOpen, panelId, toggle, closeKeepingFocus } = useDisclosureMenu();
  useCloseOnComingSoon(closeKeepingFocus);

  return (
    <div
      ref={wrapperRef}
      className="relative text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-label)"
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label={accountLabel}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={toggle}
        className="flex size-10 items-center justify-center rounded-(--saa-radius-4) border border-(--saa-color-border) hover:bg-(--saa-color-button-secondary-bg)"
      >
        <Image src={avatarSrc} alt="" width={24} height={24} unoptimized className="rounded-full" />
      </button>
      <div
        id={panelId}
        hidden={!isOpen}
        className="absolute top-full right-0 z-50 mt-1 flex min-w-[133px] flex-col rounded-(--saa-radius-8) border border-(--saa-color-border) bg-(--saa-color-container-2) p-1.5"
      >
        <AccountMenuProfileItem onChoose={closeKeepingFocus} />
        {role === "admin" ? <AccountMenuAdminItem /> : null}
        <form action={signOutAction}>
          <button type="submit" className={accountMenuItemStyle}>
            Logout
            <ChevronRightIcon />
          </button>
        </form>
      </div>
    </div>
  );
}
