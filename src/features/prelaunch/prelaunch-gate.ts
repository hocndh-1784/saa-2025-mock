import { parseEventStart } from "../../lib/event/event-start";

export type PrelaunchSettings = {
  /** True only when PRELAUNCH_GATE_ENABLED is the literal "true" and the start is valid. */
  enabled: boolean;
  /** The event start, read whatever the flag says; null when EVENT_START_AT is missing or malformed. */
  startsAt: Date | null;
};

export type PrelaunchAccessDecision = { kind: "continue" } | { kind: "redirect"; to: "/countdown" | "/" };

export const eventStartPath = "/api/event-start";

const countdownPath = "/countdown";
const pathsOpenWhileLocked = new Set<string>([countdownPath, eventStartPath, "/favicon.ico"]);
const staticAssetPrefixes = ["/placeholders/", "/_next/static/"];

/** Locked only when enabled, the start is a valid instant and now is strictly before it. */
export function isPrelaunchLocked(now: Date, startsAt: Date | null, enabled: boolean): boolean {
  if (!enabled || startsAt === null) {
    return false;
  }
  // An invalid Date has the time NaN, and no comparison with NaN is true, so it never locks.
  return now.getTime() < startsAt.getTime();
}

export function readPrelaunchSettings(source: Record<string, string | undefined>): PrelaunchSettings {
  const startsAt = parseEventStart(source.EVENT_START_AT);
  return { enabled: source.PRELAUNCH_GATE_ENABLED === "true" && startsAt !== null, startsAt };
}

/**
 * A path is compared as it arrives: a trailing slash, another case or an
 * encoded form is a different path and is not exempt. Redirect targets are the
 * two constants in the return type and are never derived from the path.
 */
export function decidePrelaunchAccess(pathname: string, locked: boolean): PrelaunchAccessDecision {
  if (!locked) {
    return pathname === countdownPath ? { kind: "redirect", to: "/" } : { kind: "continue" };
  }
  const isOpenWhileLocked =
    pathsOpenWhileLocked.has(pathname) || staticAssetPrefixes.some((prefix) => pathname.startsWith(prefix));
  return isOpenWhileLocked ? { kind: "continue" } : { kind: "redirect", to: countdownPath };
}
