// Shared by the prelaunch Playwright config and its specs, so the start is written once.
export const eventStartAt = "2099-12-31T18:30:00+07:00";
export const eventStartInstant = "2099-12-31T11:30:00.000Z";
export const prelaunchEnv: Record<string, string> = {
  PRELAUNCH_GATE_ENABLED: "true",
  EVENT_START_AT: eventStartAt,
};
export const redirectStatuses = [302, 303, 307, 308];
