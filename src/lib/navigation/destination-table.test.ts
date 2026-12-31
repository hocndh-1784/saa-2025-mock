import { describe, expect, it } from "vitest";

import { resolveDestination, type DestinationKey } from "./destination-table";

const homepageKeys: DestinationKey[] = ["logo", "about-saa"];
const awardsKeys: DestinationKey[] = ["awards-information", "about-awards"];
const kudosBoardKeys: DestinationKey[] = ["sun-kudos", "about-kudos", "kudos-block-detail"];
const stillComingSoon: DestinationKey[] = ["notifications", "general-standards", "dashboard"];

describe("resolveDestination, Milestone 1 table (AC-A-05)", () => {
  it.each(homepageKeys)("sends %s to the homepage", (key) => {
    expect(resolveDestination(key)).toEqual({ kind: "route", href: "/" });
  });

  it.each(awardsKeys)("sends %s to /awards", (key) => {
    expect(resolveDestination(key)).toEqual({ kind: "route", href: "/awards" });
  });

  it.each(kudosBoardKeys)("sends %s to /kudos (Phase 11)", (key) => {
    expect(resolveDestination(key)).toEqual({ kind: "route", href: "/kudos" });
  });

  it("opens the compose modal for write-kudos (Phase 12)", () => {
    expect(resolveDestination("write-kudos")).toEqual({ kind: "modal", name: "compose" });
  });

  it("sends account-profile to /profile (Phase 13)", () => {
    expect(resolveDestination("account-profile")).toEqual({ kind: "route", href: "/profile" });
  });

  it("opens the rules panel for rules (Phase 14)", () => {
    expect(resolveDestination("rules")).toEqual({ kind: "modal", name: "rules" });
  });

  it.each(stillComingSoon)("answers coming soon for %s", (key) => {
    expect(resolveDestination(key)).toEqual({ kind: "coming-soon" });
  });
});
