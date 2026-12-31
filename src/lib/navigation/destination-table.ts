export type DestinationKey =
  | "logo"
  | "about-saa"
  | "awards-information"
  | "about-awards"
  | "sun-kudos"
  | "about-kudos"
  | "kudos-block-detail"
  | "write-kudos"
  | "account-profile"
  | "rules"
  | "notifications"
  | "general-standards"
  | "dashboard";

export type Destination =
  | { kind: "route"; href: "/" | "/awards" | "/kudos" | "/profile" }
  | { kind: "modal"; name: "compose" | "rules" }
  | { kind: "coming-soon" };

const comingSoon: Destination = { kind: "coming-soon" };
const kudosBoard: Destination = { kind: "route", href: "/kudos" };

// A coming-soon entry is replaced when the phase that builds its screen ships.
const destinationTable: Record<DestinationKey, Destination> = {
  logo: { kind: "route", href: "/" },
  "about-saa": { kind: "route", href: "/" },
  "awards-information": { kind: "route", href: "/awards" },
  "about-awards": { kind: "route", href: "/awards" },
  "sun-kudos": kudosBoard,
  "about-kudos": kudosBoard,
  "kudos-block-detail": kudosBoard,
  "write-kudos": { kind: "modal", name: "compose" },
  "account-profile": { kind: "route", href: "/profile" },
  rules: { kind: "modal", name: "rules" },
  notifications: comingSoon,
  "general-standards": comingSoon,
  dashboard: comingSoon,
};

export function resolveDestination(key: DestinationKey): Destination {
  return destinationTable[key];
}
