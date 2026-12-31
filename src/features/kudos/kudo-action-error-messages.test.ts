import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { kudoActionErrorCodes } from "./kudo-action-result";

type Locale = "vi" | "en";

function loadMessages(locale: Locale): unknown {
  return JSON.parse(readFileSync(resolve(process.cwd(), "messages", `${locale}.json`), "utf8"));
}

// Reads errors.<code> without indexing an unnarrowed object. A missing namespace or key gives false, never a thrown TypeError.
function hasVisibleMessage(locale: Locale, code: string): boolean {
  const messages = loadMessages(locale);
  const errors: unknown = typeof messages === "object" && messages !== null ? Reflect.get(messages, "errors") : undefined;
  const text: unknown = typeof errors === "object" && errors !== null ? Reflect.get(errors, code) : undefined;
  return typeof text === "string" && text.trim().length > 0;
}

describe("every kudos action error code has a message in both locales", () => {
  it.each(kudoActionErrorCodes)("errors.%s is a visible string in vi and en", (code) => {
    for (const locale of ["vi", "en"] as const) {
      expect(hasVisibleMessage(locale, code), `errors.${code} is missing or empty in messages/${locale}.json`).toBe(true);
    }
  });
});
