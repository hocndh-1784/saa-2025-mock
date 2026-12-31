export type AwardSlug =
  | "top-talent"
  | "top-project"
  | "top-project-leader"
  | "best-manager"
  | "signature-2025-creator"
  | "mvp";

export type AwardCatalogEntry = {
  slug: AwardSlug;
};

export const awardCatalog: readonly AwardCatalogEntry[] = [
  { slug: "top-talent" },
  { slug: "top-project" },
  { slug: "top-project-leader" },
  { slug: "best-manager" },
  { slug: "signature-2025-creator" },
  { slug: "mvp" },
];

const defaultAwardSlug: AwardSlug = "top-talent";

export function resolveAwardHash(hash: string): AwardSlug {
  const requested = hash.startsWith("#") ? hash.slice(1) : hash;
  return awardCatalog.find((award) => award.slug === requested)?.slug ?? defaultAwardSlug;
}
