export type OwnRecord = Readonly<Record<string, unknown>>;

export function toRecord(value: unknown): OwnRecord | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as OwnRecord) : null;
}

export function hasOwnKey(record: OwnRecord, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, key);
}

export function ownValue(record: OwnRecord, key: string): unknown {
  return hasOwnKey(record, key) ? record[key] : undefined;
}

export function hasOnlyKeys(
  record: OwnRecord,
  required: readonly string[],
  optional: readonly string[] = [],
): boolean {
  const keys = Object.keys(record);
  return (
    keys.length <= required.length + optional.length &&
    required.every((key) => hasOwnKey(record, key)) &&
    keys.every((key) => required.includes(key) || optional.includes(key))
  );
}
