import type { SupabaseClient } from "@supabase/supabase-js";

import type { KudoCard } from "./kudo-card-types";

const kudoImagesBucket = "kudo-images";
const signedAddressLifetimeSeconds = 3600;

// `<profile id>/<file name>`, the only shape the upload and the seed store.
const storedImagePathPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;

export type KudoCardWithImages = { card: KudoCard; imageUrls: string[] };

export type KudoFeedPageWithImages = { items: KudoCardWithImages[]; nextCursor: string | null };

/**
 * Pairs each card with addresses its pictures can be shown from, in the order
 * of `card.imagePaths`. Only paths the card mapping returned are signed, so an
 * anonymous card gets none, and they are signed through the caller's own
 * client for one hour, so a page left open still shows them. A path that cannot be signed is left out: a card
 * without one of its pictures is still a card. The addresses are not a
 * privacy boundary, because every signed-in user may read the bucket (D-124).
 */
export async function signKudoImageUrls(
  client: SupabaseClient,
  cards: readonly KudoCard[],
): Promise<KudoCardWithImages[]> {
  const paths = new Set(
    cards.flatMap((card) => card.imagePaths).filter((path) => storedImagePathPattern.test(path)),
  );
  const addressOfPath = new Map<string, string>();

  if (paths.size > 0) {
    try {
      const { data, error } = await client.storage
        .from(kudoImagesBucket)
        .createSignedUrls([...paths], signedAddressLifetimeSeconds);
      for (const entry of error ? [] : (data ?? [])) {
        if (!entry.error && entry.path && paths.has(entry.path) && entry.signedUrl) {
          addressOfPath.set(entry.path, entry.signedUrl);
        }
      }
    } catch {
      addressOfPath.clear();
    }
  }

  return cards.map((card) => ({
    card,
    imageUrls: card.imagePaths.flatMap((path) => {
      const address = addressOfPath.get(path);
      return address === undefined ? [] : [address];
    }),
  }));
}
