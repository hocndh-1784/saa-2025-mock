import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { addLinkValidationCodes } from "./add-link-schema";

type MessageFile = { validation?: Record<string, unknown> };

const messageFiles = {
  vi: new URL("../../../../messages/vi.json", import.meta.url),
  en: new URL("../../../../messages/en.json", import.meta.url),
};

function validationMessage(locale: keyof typeof messageFiles, code: string): unknown {
  const file = JSON.parse(readFileSync(messageFiles[locale], "utf8")) as MessageFile;
  return file.validation?.[code];
}

function isFilledText(value: unknown): boolean {
  return typeof value === "string" && value.trim() !== "";
}

describe("add-link validation messages (AL-2, AL-3)", () => {
  it.each([...addLinkValidationCodes])("has a filled message for %s in both locales", (code) => {
    expect(isFilledText(validationMessage("vi", code)), `vi validation.${code}`).toBe(true);
    expect(isFilledText(validationMessage("en", code)), `en validation.${code}`).toBe(true);
  });
});
