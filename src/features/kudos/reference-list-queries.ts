import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { KudoActionResult } from "./kudo-action-result";
import { readAsVerifiedCaller, readRows } from "./kudo-query-support";

export type Hashtag = { id: number; name: string };

export type Department = { code: string; sortOrder: number };

export type PrizeRecipient = {
  profileId: string;
  name: string;
  avatarUrl: string;
  description: string;
  awardedAt: string;
};

export type StarLevelChange = {
  profileId: string;
  name: string;
  avatarUrl: string;
  starLevel: number;
  reachedAt: string;
};

const sidebarListSize = 10;

const hashtagRowSchema = z.object({ id: z.number(), name: z.string() });
const departmentRowSchema = z.object({ code: z.string(), sort_order: z.number() });
const prizeRowSchema = z.object({
  profile_id: z.string(),
  full_name: z.string(),
  avatar_path: z.string(),
  description: z.string(),
  awarded_at: z.string(),
});
const starLevelChangeRowSchema = z.object({
  profile_id: z.string(),
  full_name: z.string(),
  avatar_path: z.string(),
  star_level: z.number(),
  reached_at: z.string(),
});

export async function getHashtags(client: SupabaseClient): Promise<KudoActionResult<Hashtag[]>> {
  return readAsVerifiedCaller<Hashtag[]>(client, async () => {
    const rows = await readRows(
      hashtagRowSchema,
      client.from("hashtags").select("id, name").order("id", { ascending: true }),
    );
    return { ok: true, data: rows.map((row) => ({ id: row.id, name: row.name })) };
  });
}

export async function getDepartments(client: SupabaseClient): Promise<KudoActionResult<Department[]>> {
  return readAsVerifiedCaller<Department[]>(client, async () => {
    const rows = await readRows(
      departmentRowSchema,
      client.from("departments").select("code, sort_order").order("code", { ascending: true }),
    );
    return { ok: true, data: rows.map((row) => ({ code: row.code, sortOrder: row.sort_order })) };
  });
}

// The ten newest prize rows, newest first.
export async function getLatestPrizeRecipients(
  client: SupabaseClient,
): Promise<KudoActionResult<PrizeRecipient[]>> {
  return readAsVerifiedCaller<PrizeRecipient[]>(client, async () => {
    const rows = await readRows(
      prizeRowSchema,
      client
        .from("latest_prize_recipients")
        .select("profile_id, full_name, avatar_path, description, awarded_at")
        .order("awarded_at", { ascending: false })
        .order("profile_id", { ascending: true })
        .limit(sidebarListSize),
    );
    return {
      ok: true,
      data: rows.map((row) => ({
        profileId: row.profile_id,
        name: row.full_name,
        avatarUrl: row.avatar_path,
        description: row.description,
        awardedAt: row.awarded_at,
      })),
    };
  });
}

// The ten newest star-level changes, newest first.
export async function getLatestStarLevelChanges(
  client: SupabaseClient,
): Promise<KudoActionResult<StarLevelChange[]>> {
  return readAsVerifiedCaller<StarLevelChange[]>(client, async () => {
    const rows = await readRows(
      starLevelChangeRowSchema,
      client
        .from("latest_star_level_changes")
        .select("profile_id, full_name, avatar_path, star_level, reached_at")
        .order("reached_at", { ascending: false })
        .order("profile_id", { ascending: true })
        .order("star_level", { ascending: false })
        .limit(sidebarListSize),
    );
    return {
      ok: true,
      data: rows.map((row) => ({
        profileId: row.profile_id,
        name: row.full_name,
        avatarUrl: row.avatar_path,
        starLevel: row.star_level,
        reachedAt: row.reached_at,
      })),
    };
  });
}
