import Image from "next/image";
import { getTranslations } from "next-intl/server";

import type { CurrentProfile } from "@/features/auth/load-current-profile";
import { signOut } from "@/features/auth/sign-out-action";
import type { Locale } from "@/lib/locale/locale-cookie";

import { BellIcon } from "../shared/placeholder-icons";
import { AccountMenu } from "./account-menu";
import { LocaleSwitcher } from "./locale-switcher";
import { NavEntry } from "./nav-entry";

export type AppHeaderProps = {
  locale: Locale;
  profile: Pick<CurrentProfile, "avatarUrl" | "role">;
};

const navEntryStyle =
  "focus-ring-inside flex shrink-0 items-center gap-1 rounded-(--saa-radius-4) border-b border-transparent p-4 whitespace-nowrap hover:bg-(--saa-color-button-secondary-bg) aria-[current=page]:rounded-none aria-[current=page]:border-(--saa-color-text-primary-1) aria-[current=page]:text-(--saa-color-text-primary-1)";

export async function AppHeader({ locale, profile }: AppHeaderProps) {
  const t = await getTranslations("shell");

  return (
    <header className="fixed inset-x-0 top-0 z-40 h-(--saa-size-header-height) bg-(--saa-color-header-bg) px-(--saa-space-page-gutter-fluid) py-(--saa-space-header-padding-y)">
      <div className="mx-auto flex h-full w-full max-w-(--saa-size-content-width-homepage) items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4 lg:gap-16">
          <NavEntry destination="logo" className="shrink-0">
            <Image src="/placeholders/logo.svg" alt="Sun* Annual Awards 2025" width={52} height={48} unoptimized />
          </NavEntry>
          <nav
            aria-label={t("primaryNav")}
            className="hidden min-w-0 items-center gap-2 overflow-x-auto text-(length:--saa-type-14-size) sm:flex leading-(--saa-type-14-line) tracking-(--saa-type-14-tracking) lg:gap-6"
          >
            <NavEntry destination="about-saa" marksCurrentPage className={navEntryStyle}>
              {t("aboutSaa")}
            </NavEntry>
            <NavEntry destination="awards-information" marksCurrentPage className={navEntryStyle}>
              {t("awardsInformation")}
            </NavEntry>
            <NavEntry destination="sun-kudos" marksCurrentPage className={navEntryStyle}>
              {t("sunKudos")}
            </NavEntry>
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          <NavEntry
            destination="notifications"
            ariaLabel={t("notifications")}
            className="flex size-10 items-center justify-center rounded-(--saa-radius-4) hover:bg-(--saa-color-button-secondary-bg)"
          >
            <BellIcon />
          </NavEntry>
          <LocaleSwitcher currentLocale={locale} />
          <AccountMenu
            accountLabel={t("account")}
            avatarSrc={profile.avatarUrl}
            role={profile.role}
            signOutAction={signOut}
          />
        </div>
      </div>
    </header>
  );
}
