"use server";

import { cookies } from "next/headers";

import { isLocale, localeCookieName, type Locale } from "./locale-cookie";

const oneYearInSeconds = 60 * 60 * 24 * 365;

/**
 * Stores the chosen language. It works signed out as well, because the login
 * page has the language menu. An argument of a server action comes from the
 * browser, so the value is checked again here and anything else is ignored.
 */
export async function setLocale(locale: Locale): Promise<void> {
  if (!isLocale(locale)) {
    return;
  }
  const cookieStore = await cookies();
  cookieStore.set(localeCookieName, locale, {
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    maxAge: oneYearInSeconds,
  });
}
