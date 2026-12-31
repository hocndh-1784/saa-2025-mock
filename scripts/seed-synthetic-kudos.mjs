import { setTimeout as delay } from "node:timers/promises";

import { createClient } from "@supabase/supabase-js";

import { buildSyntheticAccounts } from "./lib/build-synthetic-accounts.mjs";
import { buildSyntheticKudos } from "./lib/build-synthetic-kudos.mjs";
import { readLocalSeedEnv, withoutSecrets } from "./lib/read-local-seed-env.mjs";
import { buildSyntheticPng } from "./lib/synthetic-image-files.mjs";

const imageBucket = "kudo-images";
const badgeCount = 6;
const schemaReadyAttempts = 20;
const schemaReadyDelayMs = 500;

// Children before parents. Each table is emptied through a column that is never null.
const tablesToEmpty = [
  ["kudo_hearts", "kudo_id"],
  ["kudo_hashtags", "kudo_id"],
  ["kudo_images", "kudo_id"],
  ["star_level_events", "profile_id"],
  ["prize_draw_results", "profile_id"],
  ["secret_boxes", "id"],
  ["kudos", "id"],
  ["special_days", "day"],
];

async function countRows(supabase, table) {
  const { count, error } = await supabase.from(table).select("*", { count: "exact", head: true });
  return error ? null : count;
}

async function waitForKudosSchema(supabase) {
  for (let attempt = 1; attempt <= schemaReadyAttempts; attempt += 1) {
    if ((await countRows(supabase, "badges")) === badgeCount) {
      return;
    }
    await delay(schemaReadyDelayMs);
  }
  throw new Error(`The Kudos schema is not ready: expected ${badgeCount} badges. Run the local reset first.`);
}

async function requireSeededAccounts(supabase) {
  const expected = buildSyntheticAccounts().length;
  const found = await countRows(supabase, "profiles");
  if (found !== expected) {
    throw new Error(`Expected ${expected} synthetic profiles and found ${found ?? "none"}. Seed the accounts first.`);
  }
}

async function emptyActivityTables(supabase) {
  for (const [table, column] of tablesToEmpty) {
    const { error } = await supabase.from(table).delete().not(column, "is", null);
    if (error) {
      throw new Error(`Could not empty ${table}: ${error.message}`);
    }
  }
}

async function insertRows(supabase, table, rows) {
  const { error } = await supabase.from(table).insert(rows);
  if (error) {
    throw new Error(`Could not seed ${table}: ${error.message}`);
  }
}

async function uploadImages(supabase, images) {
  for (const image of images) {
    const { error } = await supabase.storage
      .from(imageBucket)
      .upload(image.storage_path, buildSyntheticPng(image.kudoNumber, image.position), {
        contentType: "image/png",
        upsert: true,
      });
    if (error) {
      throw new Error(`Could not store the synthetic image ${image.storage_path}: ${error.message}`);
    }
  }
}

async function main() {
  const { url, secrets } = readLocalSeedEnv(["SUPABASE_SERVICE_ROLE_KEY"]);
  const supabase = createClient(url, secrets.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const seed = buildSyntheticKudos();

  await waitForKudosSchema(supabase);
  await requireSeededAccounts(supabase);
  await emptyActivityTables(supabase);

  await insertRows(supabase, "special_days", seed.specialDays);
  await insertRows(supabase, "kudos", seed.kudos);
  await insertRows(supabase, "kudo_hashtags", seed.hashtags);
  await insertRows(supabase, "kudo_hearts", seed.hearts);
  await insertRows(supabase, "star_level_events", seed.starLevels);
  await insertRows(supabase, "prize_draw_results", seed.prizes);
  await insertRows(supabase, "secret_boxes", seed.boxes);
  await uploadImages(supabase, seed.images);
  await insertRows(
    supabase,
    "kudo_images",
    seed.images.map(({ kudo_id, position, storage_path }) => ({ kudo_id, position, storage_path })),
  );

  console.log(
    `Seeded ${seed.kudos.length} synthetic kudos, ${seed.hearts.length} hearts, ${seed.images.length} images, ` +
      `${seed.boxes.length} secret boxes, ${seed.prizes.length} prize rows and ${seed.starLevels.length} star-level rows.`,
  );
}

main().catch((error) => {
  console.error(withoutSecrets(error instanceof Error ? error.message : "Seeding failed."));
  process.exitCode = 1;
});
