import { countRows } from "./kudos-db-support";
import type { LocalSupabaseTestClients } from "./local-supabase-test-clients";

// Row counts of every table a send writes, read through the service role.
export async function writtenRows(clients: LocalSupabaseTestClients): Promise<Record<string, number>> {
  const service = clients.serviceRole;
  return {
    kudos: await countRows(service, "kudos"),
    kudo_hashtags: await countRows(service, "kudo_hashtags"),
    kudo_images: await countRows(service, "kudo_images"),
    star_level_events: await countRows(service, "star_level_events"),
  };
}
