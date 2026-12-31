import { describe, expect, it } from "vitest";

import enMessages from "../../messages/en.json";
import viMessages from "../../messages/vi.json";

/** Every leaf of a message file, keyed by its dotted path. */
function leavesOf(value: unknown, path = "", into = new Map<string, unknown>()): Map<string, unknown> {
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) {
      leavesOf(child, path ? `${path}.${key}` : key, into);
    }
    return into;
  }
  into.set(path, value);
  return into;
}

const placeholdersOf = (message: unknown): string[] =>
  typeof message === "string"
    ? [...new Set([...message.matchAll(/\{\s*([A-Za-z0-9_]+)/g)].map((match) => match[1]))].sort()
    : [];

const vietnamese = leavesOf(viMessages);
const english = leavesOf(enMessages);

describe("message files of the two languages (XC-3)", () => {
  it("hold at least the strings of the first milestone", () => {
    expect(vietnamese.size).toBeGreaterThanOrEqual(50);
    expect(vietnamese.get("login.subtitle")).toBe("Bắt đầu hành trình của bạn cùng SAA 2025.");
    expect(english.get("common.comingSoon")).toBe("Coming soon");
  });

  it("have every Vietnamese key in English", () => {
    expect([...vietnamese.keys()].filter((key) => !english.has(key))).toEqual([]);
  });

  it("have no English key that Vietnamese lacks", () => {
    expect([...english.keys()].filter((key) => !vietnamese.has(key))).toEqual([]);
  });

  it.each([
    { language: "Vietnamese", leaves: vietnamese },
    { language: "English", leaves: english },
  ])("hold only non-empty text in $language", ({ leaves }) => {
    const notText = [...leaves].filter(([, value]) => typeof value !== "string" || value.trim() === "");
    expect(notText.map(([key]) => key)).toEqual([]);
  });

  it("take the same placeholders for the same key", () => {
    const different = [...vietnamese.keys()].filter(
      (key) => placeholdersOf(vietnamese.get(key)).join() !== placeholdersOf(english.get(key)).join(),
    );
    expect(different).toEqual([]);
  });

  it("mark Vietnamese as the source and English as not yet reviewed", () => {
    expect(viMessages._meta.review).toBe("source");
    expect(enMessages._meta.review).toBe("unreviewed");
  });

  it.each(["shell.aboutSaa", "shell.awardsInformation", "shell.sunKudos"])(
    "keep the navigation label %s the same in both languages",
    (key) => {
      expect(vietnamese.get(key)).toBeTruthy();
      expect(english.get(key)).toBe(vietnamese.get(key));
    },
  );
});
