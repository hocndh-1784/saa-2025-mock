import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { kudoValidationCodes } from "./kudo-validation-codes";

type MessageFile = { validation?: Record<string, unknown> };

function readValidationMessages(relativePath: string): Record<string, unknown> {
  const parsed = JSON.parse(readFileSync(new URL(relativePath, import.meta.url), "utf8")) as MessageFile;
  return parsed.validation ?? {};
}

function hasText(value: unknown): boolean {
  return typeof value === "string" && value.trim() !== "";
}

const viMessages = readValidationMessages("../../../messages/vi.json");
const enMessages = readValidationMessages("../../../messages/en.json");

describe("kudo validation messages (A-13)", () => {
  it.each(kudoValidationCodes)("has a non-empty message at validation.%s in vi and en", (code) => {
    expect(hasText(viMessages[code]), `vi: validation.${code} is missing or empty`).toBe(true);
    expect(hasText(enMessages[code]), `en: validation.${code} is missing or empty`).toBe(true);
  });
});
