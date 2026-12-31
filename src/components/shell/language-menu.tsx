"use client";

import type { Locale } from "../../lib/locale/locale-cookie";
import { ChevronDownIcon } from "../shared/placeholder-icons";
import { LanguageFlag } from "./language-flag";
import { useDisclosureMenu } from "./use-disclosure-menu";

export type LanguageMenuProps = {
  currentLocale: Locale;
  onSelectLocale: (locale: Locale) => void | Promise<void>;
};

const languages: readonly { locale: Locale; code: string }[] = [
  { locale: "vi", code: "VN" },
  { locale: "en", code: "EN" },
];

const choiceStyle =
  "flex h-14 w-[108px] items-center gap-1 rounded-(--saa-radius-4) p-4 hover:bg-(--saa-color-button-secondary-bg) aria-[current=true]:bg-(--saa-color-menu-item-selected-bg)";

export function LanguageMenu({ currentLocale, onSelectLocale }: LanguageMenuProps) {
  const { wrapperRef, buttonRef, isOpen, panelId, toggle, closeAndFocusButton } = useDisclosureMenu();
  const current = languages.find((language) => language.locale === currentLocale) ?? languages[0];

  const choose = (locale: Locale) => {
    closeAndFocusButton();
    void onSelectLocale(locale);
  };

  return (
    <div
      ref={wrapperRef}
      className="relative text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-label)"
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={toggle}
        className="flex h-14 w-[108px] items-center justify-between gap-0.5 rounded-(--saa-radius-4) p-4 hover:bg-(--saa-color-button-secondary-bg)"
      >
        <span className="flex items-center gap-1">
          <LanguageFlag locale={current.locale} />
          {current.code}
        </span>
        <ChevronDownIcon />
      </button>
      <div
        id={panelId}
        hidden={!isOpen}
        className="absolute top-full right-0 z-50 mt-1 flex flex-col rounded-(--saa-radius-8) border border-(--saa-color-border) bg-(--saa-color-container-2) p-1.5"
      >
        {languages.map(({ locale, code }) => (
          <button
            key={locale}
            type="button"
            aria-current={locale === current.locale ? "true" : undefined}
            onClick={() => choose(locale)}
            className={choiceStyle}
          >
            <LanguageFlag locale={locale} />
            {code}
          </button>
        ))}
      </div>
    </div>
  );
}
