import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, beforeEach } from "vitest";

import { checkedRows, expectNoError, readRows, type Row } from "./kudos-db-support";

export type KudosSnapshot = {
  kudoIds: Set<string> | null;
  starKeys: Set<string> | null;
  specialDays: Set<string> | null;
  boxes: Row[] | null;
};

const starKey = (row: Row) => `${String(row.profile_id)}:${String(row.star_level)}`;
const missingTableCodes = new Set(["PGRST205", "42P01"]);

// A table missing at snapshot time gives null, so its restore step is skipped
// and each test fails on its own assertion. Any other read error throws, so a
// snapshot never silently drops a table and lets leftovers reach the next test.
async function snapshotTable(service: SupabaseClient, table: string, columns: string): Promise<Row[] | null> {
  const { data, error } = await service.from(table).select(columns);
  if (error) {
    if (error.code && missingTableCodes.has(error.code)) {
      return null;
    }
    throw new Error(`snapshot of ${table} failed: ${error.message}`);
  }
  return checkedRows(data, `snapshot of ${table}`);
}

export async function takeKudosSnapshot(service: SupabaseClient): Promise<KudosSnapshot> {
  const kudos = await snapshotTable(service, "kudos", "id");
  const stars = await snapshotTable(service, "star_level_events", "profile_id, star_level");
  const days = await snapshotTable(service, "special_days", "day");
  const boxes = await snapshotTable(service, "secret_boxes", "id, owner_id, status, badge_id, opened_at");
  return {
    kudoIds: kudos ? new Set(kudos.map((row) => String(row.id))) : null,
    starKeys: stars ? new Set(stars.map(starKey)) : null,
    specialDays: days ? new Set(days.map((row) => String(row.day))) : null,
    boxes,
  };
}

export async function restoreKudosSnapshot(service: SupabaseClient, snapshot: KudosSnapshot): Promise<void> {
  if (snapshot.kudoIds) {
    await removeKudosCreatedSince(service, snapshot.kudoIds);
  }
  if (snapshot.starKeys) {
    await removeStarRowsCreatedSince(service, snapshot.starKeys);
  }
  if (snapshot.specialDays) {
    await removeSpecialDaysCreatedSince(service, snapshot.specialDays);
  }
  if (snapshot.boxes) {
    await restoreSecretBoxRows(service, snapshot.boxes);
  }
}

export async function restoreSecretBoxRows(service: SupabaseClient, boxes: Row[]): Promise<void> {
  const current = await readRows(service, "secret_boxes", "id, status, badge_id, opened_at");
  const now = new Map(current.map((row) => [String(row.id), row]));
  for (const box of boxes) {
    const row = now.get(String(box.id));
    const unchanged =
      row !== undefined && row.status === box.status && row.badge_id === box.badge_id && row.opened_at === box.opened_at;
    if (unchanged) {
      continue;
    }
    const { error } = await service
      .from("secret_boxes")
      .update({ status: box.status, badge_id: box.badge_id, opened_at: box.opened_at })
      .eq("id", String(box.id));
    expectNoError(error, `restore secret box ${String(box.id)} to its seeded state`);
  }
}

// Registers a snapshot before every test and a restore after it, so each test
// starts from the seeded state and leaves it as it found it.
export function isolateKudosState(service: () => SupabaseClient): void {
  let snapshot: KudosSnapshot | null = null;
  beforeEach(async () => {
    snapshot = await takeKudosSnapshot(service());
  });
  afterEach(async () => {
    const taken = snapshot;
    snapshot = null;
    if (taken) {
      await restoreKudosSnapshot(service(), taken);
    }
  });
}

async function removeKudosCreatedSince(service: SupabaseClient, snapshotIds: Set<string>): Promise<void> {
  const current = await readRows(service, "kudos", "id");
  const created = current.map((row) => String(row.id)).filter((id) => !snapshotIds.has(id));
  if (created.length === 0) {
    return;
  }
  for (const table of ["kudo_hearts", "kudo_hashtags", "kudo_images"]) {
    const { error } = await service.from(table).delete().in("kudo_id", created);
    expectNoError(error, `remove the ${table} rows of a test kudos`);
  }
  const { error } = await service.from("kudos").delete().in("id", created);
  expectNoError(error, "remove a test kudos row (table kudos)");
}

async function removeStarRowsCreatedSince(service: SupabaseClient, snapshotKeys: Set<string>): Promise<void> {
  const current = await readRows(service, "star_level_events", "profile_id, star_level");
  for (const row of current) {
    if (!snapshotKeys.has(starKey(row))) {
      const { error } = await service
        .from("star_level_events")
        .delete()
        .match({ profile_id: String(row.profile_id), star_level: Number(row.star_level) });
      expectNoError(error, "remove a test star-level row (table star_level_events)");
    }
  }
}

async function removeSpecialDaysCreatedSince(service: SupabaseClient, snapshotDays: Set<string>): Promise<void> {
  const current = await readRows(service, "special_days", "day");
  for (const row of current) {
    if (!snapshotDays.has(String(row.day))) {
      const { error } = await service.from("special_days").delete().eq("day", String(row.day));
      expectNoError(error, "remove a test special day (table special_days)");
    }
  }
}
