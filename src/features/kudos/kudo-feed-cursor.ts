const maxCursorLength = 128;
const separator = "|";
const base64UrlPattern = /^[A-Za-z0-9_-]+$/;

// A uuid as PostgreSQL prints it: lower case, hyphens in the usual places.
export const canonicalUuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// A timestamptz as PostgreSQL prints it in JSON: up to six fraction digits,
// none when they are all zero, and an offset with a colon.
const databaseTimestampPattern =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,6})?[+-](\d{2}):(\d{2})$/;

/**
 * The last row of a page, by the two columns the pages are ordered on. The
 * time is the text the database returned, never a Date: PostgreSQL keeps
 * microseconds, a Date keeps milliseconds, and a rounded time would skip or
 * repeat rows that share a millisecond. Make one with `toFeedPosition` only,
 * so that both values have passed the strict patterns before any use.
 */
export type FeedPosition = { readonly createdAt: string; readonly id: string; readonly checked: "feed-position" };

export function isCanonicalUuid(value: unknown): value is string {
  return typeof value === "string" && canonicalUuidPattern.test(value);
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 29 : 28;
  }
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}

function isDatabaseTimestamp(value: unknown): value is string {
  if (typeof value !== "string") {
    return false;
  }
  const match = databaseTimestampPattern.exec(value);
  if (match === null) {
    return false;
  }
  const [year, month, day, hour, minute, second, offsetHour, offsetMinute] = match.slice(1).map(Number);
  return (
    year >= 1 &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInMonth(year, month) &&
    hour <= 23 &&
    minute <= 59 &&
    second <= 59 &&
    offsetHour <= 15 &&
    offsetMinute <= 59
  );
}

export function toFeedPosition(createdAt: unknown, id: unknown): FeedPosition | null {
  if (!isDatabaseTimestamp(createdAt) || !isCanonicalUuid(id)) {
    return null;
  }
  return { createdAt, id, checked: "feed-position" };
}

export function encodeFeedCursor(position: FeedPosition): string {
  return btoa(`${position.createdAt}${separator}${position.id}`)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/**
 * Reads a cursor a client sent back. It is accepted only when it is exactly
 * what `encodeFeedCursor` would give for a valid position, so a cursor has one
 * spelling and anything forged, padded or re-encoded gives null.
 */
export function decodeFeedCursor(cursor: unknown): FeedPosition | null {
  if (typeof cursor !== "string" || cursor.length > maxCursorLength || !base64UrlPattern.test(cursor)) {
    return null;
  }
  const standard = cursor.replace(/-/g, "+").replace(/_/g, "/");
  let text: string;
  try {
    text = atob(standard.padEnd(Math.ceil(standard.length / 4) * 4, "="));
  } catch {
    return null;
  }
  const parts = text.split(separator);
  if (parts.length !== 2) {
    return null;
  }
  const position = toFeedPosition(parts[0], parts[1]);
  return position !== null && encodeFeedCursor(position) === cursor ? position : null;
}

/**
 * The PostgREST `or` filter for the rows that come after `position` when rows
 * are ordered by created_at and then id, both descending. It is the one place
 * where text is put into a filter string by hand. A FeedPosition holds only
 * digits, lower-case hex letters and `-`, `T`, `:`, `.`, `+`, and the double
 * quotes are what PostgREST asks for around a value that holds `:` or `.`.
 */
export function rowsAfterFilter(position: FeedPosition): string {
  const { createdAt, id } = position;
  return `created_at.lt."${createdAt}",and(created_at.eq."${createdAt}",id.lt."${id}")`;
}
