const isoInstantWithZone = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;

/**
 * Reads the event start. Only an ISO date-time with an explicit zone is
 * accepted, so the result never depends on the zone of the server.
 */
export function parseEventStart(value: string | undefined): Date | null {
  const text = value?.trim();
  if (!text || !isoInstantWithZone.test(text)) {
    return null;
  }
  const time = Date.parse(text);
  return Number.isNaN(time) ? null : new Date(time);
}
