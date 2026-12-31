import { expect } from "vitest";

import type { KudoActionResult } from "../../../src/features/kudos/kudo-action-result";
import type { KudoCard } from "../../../src/features/kudos/kudo-card-types";

type Page = { items: KudoCard[]; nextCursor: string | null };

const maxPages = 40;

// Follows the cursor until it is null and returns every card in page order.
// A refused page fails the test on its own assertion, and the walk stops there.
export async function walkPages(fetchPage: (cursor: string | null) => Promise<KudoActionResult<Page>>): Promise<KudoCard[]> {
  const items: KudoCard[] = [];
  const seen = new Set<string>();
  let cursor: string | null = null;
  for (let page = 1; page <= maxPages; page += 1) {
    const result = await fetchPage(cursor);
    expect(result.ok, `page ${page} is served (${result.ok ? "ok" : result.error})`).toBe(true);
    if (!result.ok) return items;
    items.push(...result.data.items);
    if (result.data.nextCursor === null) return items;
    expect(seen.has(result.data.nextCursor), "a cursor never repeats").toBe(false);
    seen.add(result.data.nextCursor);
    cursor = result.data.nextCursor;
  }
  throw new Error(`the walk did not reach a null cursor within ${maxPages} pages`);
}

// Newest first by created_at, then by id, descending on a tie. The id order is provisional.
export function expectNewestFirst(items: KudoCard[]): void {
  for (let index = 1; index < items.length; index += 1) {
    const before = items[index - 1];
    const after = items[index];
    const newer = Date.parse(before.createdAt) - Date.parse(after.createdAt);
    const ordered = newer > 0 || (newer === 0 && before.id > after.id);
    expect(ordered, `cards ${index - 1} and ${index} are out of (created_at, id) order`).toBe(true);
  }
}

export function idsOf(items: KudoCard[]): string[] {
  return items.map((card) => card.id);
}
