/** Texts of the rules panel in the current language, read on the server and passed to the client. */

export const heroLevelKeys = ["new", "rising", "super", "legend"] as const;

export const rulesTextKeys = [
  "title",
  "receiverHeading",
  "receiverBody",
  "senderHeading",
  "senderBody",
  "collectionNote",
  "nationalHeading",
  "nationalBody",
  "close",
  "writeKudos",
] as const;

export type HeroLevelCopy = { name: string; condition: string; description: string };

export type RulesCopy = Record<(typeof rulesTextKeys)[number], string> & {
  /** From the fewest senders to the most. */
  heroLevels: readonly HeroLevelCopy[];
};
