import { parseEventStart } from "../../lib/event/event-start";

export type EventStartBody = {
  /** The configured start as an ISO instant in UTC, or null when the setting is missing or malformed. */
  startsAt: string | null;
  /** The injected clock as an ISO instant in UTC. */
  serverNow: string;
};

export function buildEventStartBody(source: Record<string, string | undefined>, now: Date): EventStartBody {
  return {
    startsAt: parseEventStart(source.EVENT_START_AT)?.toISOString() ?? null,
    serverNow: now.toISOString(),
  };
}
