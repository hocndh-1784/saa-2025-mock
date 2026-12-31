import { createSeededRandom, pickFrom } from "./seeded-random.mjs";
import { syntheticGivenNames, syntheticTitles } from "./synthetic-names.mjs";

const seed = 2025;
const sunnerCount = 39;
const departmentCount = 50;
const departmentsWithProfiles = 8;
const placeholderAvatarCount = 8;

const twoDigits = (value) => String(value).padStart(2, "0");

export const departmentCodes = Array.from(
  { length: departmentCount },
  (_, index) => `DEPT-${twoDigits(index + 1)}`,
);

/**
 * @typedef {object} SyntheticAccount
 * @property {string} id
 * @property {string} email
 * @property {"user" | "admin"} role
 * @property {string} fullName
 * @property {string} avatarPath
 * @property {string} departmentCode
 * @property {string} title
 */

/**
 * The 40 synthetic accounts, 39 users then one admin. The result depends only
 * on the constants above, so every call and every reset gives the same people.
 *
 * @returns {SyntheticAccount[]}
 */
export function buildSyntheticAccounts() {
  const nextRandom = createSeededRandom(seed);

  return Array.from({ length: sunnerCount + 1 }, (_, index) => {
    const accountNumber = index + 1;
    const isAdmin = accountNumber > sunnerCount;
    const label = isAdmin ? "Admin" : "Sunner";
    const serial = twoDigits(isAdmin ? 1 : accountNumber);
    const givenName = pickFrom(nextRandom, syntheticGivenNames);
    const title = pickFrom(nextRandom, syntheticTitles);

    return {
      id: `00000000-0000-4000-8000-${String(accountNumber).padStart(12, "0")}`,
      email: `${label.toLowerCase()}-${serial}@example.test`,
      role: isAdmin ? "admin" : "user",
      fullName: `${label} ${givenName} ${serial}`,
      avatarPath: `/placeholders/avatar-${twoDigits((index % placeholderAvatarCount) + 1)}.svg`,
      departmentCode: departmentCodes[index % departmentsWithProfiles],
      title,
    };
  });
}
