export const searchTermMaxLength = 50;

// U+0300 to U+036F, built from code points so that no invisible combining character sits in this file.
const combiningMarks = new RegExp(`[${String.fromCharCode(0x0300)}-${String.fromCharCode(0x036f)}]`, "g");

export function normalizeSearchTerm(text: string): string {
  const plain = text
    .toLowerCase()
    .normalize("NFD")
    .replace(combiningMarks, "")
    // "đ" has no decomposed form, so NFD leaves it whole.
    .replace(/đ/g, "d")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(plain).slice(0, searchTermMaxLength).join("").trimEnd();
}
