// Object lists and write probes shared by the access tests. Each probe's insert
// would collide with a seeded row if a grant leaked, and its update and delete
// key matches nothing. A leaked grant therefore cannot change seeded state.

export const kudoActivityTables = [
  "kudos",
  "kudo_hashtags",
  "kudo_images",
  "kudo_hearts",
  "secret_boxes",
  "prize_draw_results",
  "star_level_events",
] as const;

export const kudoReferenceTables = ["hashtags", "badges", "special_days"] as const;

export const kudoViews = [
  "kudo_cards",
  "my_stats",
  "my_badges",
  "profile_stars",
  "spotlight_receivers",
  "latest_prize_recipients",
  "latest_star_level_changes",
] as const;

export type KudoObject =
  | (typeof kudoActivityTables)[number]
  | (typeof kudoReferenceTables)[number]
  | (typeof kudoViews)[number];

export type WriteProbe = {
  insert: Record<string, unknown>;
  update: Record<string, unknown>;
  key: string;
  absent: string | number;
};

const absentId = "00000000-0000-4000-8000-00000000ffff";
const absentDay = "1900-01-01";
const probeTimestamp = "2025-12-31T10:00:00+07:00";

export const kudoWriteProbes: Record<KudoObject, WriteProbe> = {
  kudos: {
    insert: { sender_id: absentId, receiver_id: absentId, body_text: "Probe", body_json: {}, status: "published" },
    update: { status: "hidden" },
    key: "id",
    absent: absentId,
  },
  kudo_hashtags: { insert: { kudo_id: absentId, hashtag_id: 1 }, update: { hashtag_id: 2 }, key: "kudo_id", absent: absentId },
  kudo_images: {
    insert: { kudo_id: absentId, position: 0, storage_path: "probe" },
    update: { storage_path: "probe" },
    key: "kudo_id",
    absent: absentId,
  },
  kudo_hearts: {
    insert: { kudo_id: absentId, user_id: absentId, credit: 1 },
    update: { credit: 2 },
    key: "kudo_id",
    absent: absentId,
  },
  secret_boxes: {
    insert: { owner_id: absentId, status: "unopened" },
    update: { status: "opened" },
    key: "id",
    absent: absentId,
  },
  prize_draw_results: {
    insert: { profile_id: absentId, description: "Probe", awarded_at: probeTimestamp },
    update: { description: "Probe" },
    key: "profile_id",
    absent: absentId,
  },
  star_level_events: {
    insert: { profile_id: absentId, star_level: 1, reached_at: probeTimestamp },
    update: { star_level: 2 },
    key: "profile_id",
    absent: absentId,
  },
  hashtags: { insert: { id: 1, name: "Probe" }, update: { name: "Probe" }, key: "id", absent: 9999 },
  badges: { insert: { id: 1, name: "Probe", weight: 0 }, update: { weight: 0 }, key: "id", absent: 9999 },
  special_days: {
    insert: { day: "2025-12-20", label: "Probe" },
    update: { label: "Probe" },
    key: "day",
    absent: absentDay,
  },
  // View probes use only columns the view tests already read, so they do not freeze other names.
  kudo_cards: { insert: {}, update: { is_anonymous: true }, key: "id", absent: absentId },
  my_stats: { insert: {}, update: { kudos_received: 0 }, key: "kudos_received", absent: -1 },
  my_badges: { insert: {}, update: { badge_name: "Probe" }, key: "badge_name", absent: "No such badge" },
  profile_stars: { insert: {}, update: { star_level: 0 }, key: "profile_id", absent: absentId },
  spotlight_receivers: { insert: {}, update: { kudo_id: absentId }, key: "kudo_id", absent: absentId },
  latest_prize_recipients: { insert: {}, update: { profile_id: absentId }, key: "profile_id", absent: absentId },
  latest_star_level_changes: { insert: {}, update: { star_level: 0 }, key: "profile_id", absent: absentId },
};
