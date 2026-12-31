import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { NavEntry } from "./nav-entry";

const navEntryStyle =
  "flex items-center rounded-(--saa-radius-4) border-b border-transparent p-4 whitespace-nowrap hover:bg-(--saa-color-button-secondary-bg) aria-[current=page]:rounded-none aria-[current=page]:border-(--saa-color-text-primary-1) aria-[current=page]:text-(--saa-color-text-primary-1)";

export async function AppFooter() {
  const [t, copyright] = await Promise.all([
    getTranslations("shell"),
    getTranslations("login").then((login) => login("copyright")),
  ]);

  return (
    <footer className="border-t border-(--saa-color-divider) px-(--saa-space-footer-padding-x-fluid) py-(--saa-space-footer-padding-y) text-(length:--saa-type-16-size) leading-(--saa-type-16-line)">
      <div className="mx-auto flex w-full max-w-(--saa-size-footer-content-width) flex-wrap items-center justify-between gap-x-2 gap-y-6 xl:flex-nowrap">
        <div className="flex flex-wrap items-center gap-x-20 gap-y-4 xl:shrink-0 xl:flex-nowrap">
          <Image src="/placeholders/logo.svg" alt="Sun* Annual Awards 2025" width={69} height={64} unoptimized />
          <nav
            aria-label={t("footerNav")}
            className="flex flex-wrap items-center gap-x-12 gap-y-2 tracking-(--saa-type-16-tracking-label) xl:flex-nowrap"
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
            <NavEntry destination="general-standards" marksCurrentPage className={navEntryStyle}>
              {t("generalStandards")}
            </NavEntry>
          </nav>
        </div>
        <p>{copyright}</p>
      </div>
    </footer>
  );
}
