import type { SupabaseClient } from "@supabase/supabase-js";

export type CurrentProfile = {
  id: string;
  fullName: string;
  avatarUrl: string;
  role: "user" | "admin";
};

/**
 * Who the caller is, or null. The identity comes from `getUser()`, which asks
 * the auth server, so a forged or stale cookie yields null. The role comes
 * from the caller's own `profiles` row, which no client role can write; auth
 * metadata is ignored. A session without a profile row counts as signed out.
 */
export async function loadCurrentProfile(client: SupabaseClient): Promise<CurrentProfile | null> {
  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError || !userData.user) {
    return null;
  }

  const { data: row, error: rowError } = await client
    .from("profiles")
    .select("id, full_name, avatar_path, role")
    .eq("id", userData.user.id)
    .maybeSingle();
  if (rowError || !row) {
    return null;
  }

  return {
    id: row.id,
    fullName: row.full_name,
    avatarUrl: row.avatar_path,
    role: row.role === "admin" ? "admin" : "user",
  };
}
