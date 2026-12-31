export type Locale = "vi" | "en";

export const localeCookieName = "NEXT_LOCALE";
export const defaultLocale: Locale = "vi";

export function isLocale(value: unknown): value is Locale {
  return value === "vi" || value === "en";
}

export function parseLocaleCookie(value: string | undefined): Locale {
  return isLocale(value) ? value : defaultLocale;
}
