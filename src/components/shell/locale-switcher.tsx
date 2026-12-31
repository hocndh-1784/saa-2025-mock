"use client";

import { useTransition } from "react";

import type { Locale } from "@/lib/locale/locale-cookie";
import { setLocale } from "@/lib/locale/set-locale-action";

import { LanguageMenu } from "./language-menu";

/**
 * The language menu wired to the locale cookie. Setting a cookie in a server
 * action makes Next.js render the open page and its layouts again, so every
 * text changes without a reload.
 */
export function LocaleSwitcher({ currentLocale }: { currentLocale: Locale }) {
  const [, startTransition] = useTransition();

  const changeLocale = (locale: Locale) => {
    if (locale === currentLocale) {
      return;
    }
    startTransition(async () => {
      try {
        await setLocale(locale);
      } catch (error) {
        // The page keeps its language; an uncaught error here would replace the whole page with the error screen.
        console.error("The language could not be changed.", error);
      }
    });
  };

  return <LanguageMenu currentLocale={currentLocale} onSelectLocale={changeLocale} />;
}
