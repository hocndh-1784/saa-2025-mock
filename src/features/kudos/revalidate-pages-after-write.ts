import { revalidatePath } from "next/cache";

/**
 * Refreshes the pages that show what a write just changed. It runs after the
 * database has committed, so a failure here must not be reported as a failed
 * write: the caller would retry and send a second kudos.
 */
export function revalidatePagesAfterWrite(paths: readonly ("/kudos" | "/profile")[]): void {
  for (const path of paths) {
    try {
      revalidatePath(path);
    } catch {
      continue;
    }
  }
}
