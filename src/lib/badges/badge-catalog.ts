/** The six badges a secret box can hold, in the order of the `badges` table of the database. */
export const badgeNames = [
  "Stay Gold",
  "Flow to Horizon",
  "Beyond the Boundary",
  "Root Further",
  "Touch of Light",
  "Revival",
] as const;

export type BadgeName = (typeof badgeNames)[number];

/** The order in which the rules panel draws them (screen b1Filzi9i6). */
export const badgeNamesInRulesOrder: readonly BadgeName[] = [
  "Revival",
  "Touch of Light",
  "Stay Gold",
  "Flow to Horizon",
  "Beyond the Boundary",
  "Root Further",
];

/** The picture of a badge. The files are synthetic stand-ins, named after the badge. */
export function badgeImageSrc(badgeName: string): string {
  return `/placeholders/badge-${badgeName.toLowerCase().replace(/[^a-z]+/g, "-")}.svg`;
}
