export type EventStart = {
  startsAt: Date;
  /** Added to the device clock, it gives the server's time. */
  clockOffsetMs: number;
};

function instantOf(value: unknown): number {
  return typeof value === "string" ? Date.parse(value) : Number.NaN;
}

/** The event start by the server's clock, or null when no usable answer came. It never throws. */
export async function readEventStart(): Promise<EventStart | null> {
  try {
    const response = await fetch("/api/event-start", { cache: "no-store" });
    if (!response.ok) {
      return null;
    }
    const body = (await response.json()) as { startsAt?: unknown; serverNow?: unknown } | null;
    const startTime = instantOf(body?.startsAt);
    const serverTime = instantOf(body?.serverNow);
    if (Number.isNaN(startTime) || Number.isNaN(serverTime)) {
      return null;
    }
    return { startsAt: new Date(startTime), clockOffsetMs: serverTime - Date.now() };
  } catch {
    return null;
  }
}
