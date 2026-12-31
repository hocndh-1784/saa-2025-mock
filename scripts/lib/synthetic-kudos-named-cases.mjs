// The fixed part of the Kudos seed: the sixteen named edge cases and the star,
// prize and box rows. tests/fixtures/synthetic-kudos-*.ts states the same facts
// on their own, and build-synthetic-kudos.test.mjs compares the two.

const twoDigits = (value) => String(value).padStart(2, "0");
const onDecember = (day, hour = 10) => `2025-12-${twoDigits(day)}T${twoDigits(hour)}:00:00+07:00`;

export const specialDay = { day: "2025-12-20", label: "Synthetic special day" };
export const specialDayHeartTime = "2025-12-20T12:00:00+07:00";

/**
 * Kudos 1 to 16 by account number. `hearters` lists who hearted the kudos and
 * `specialHearter` the one of them whose heart was given on the special day.
 */
export const namedKudos = [
  { n: 1, sender: 1, receiver: 6, tags: [1, 2], day: 3, hearters: [2, 3, 4, 5, 12, 13, 14, 15, 16], specialHearter: 2 },
  { n: 2, sender: 1, receiver: 7, tags: [3], day: 4, hearters: [2, 3, 4, 5, 6, 7, 8, 9] },
  { n: 3, sender: 1, receiver: 8, tags: [4, 6], day: 6, hearters: [2, 3, 4, 5, 6, 7, 9], specialHearter: 3 },
  { n: 4, sender: 1, receiver: 9, tags: [7], day: 7, hearters: [2, 3, 4, 5, 6, 7] },
  { n: 5, sender: 4, receiver: 10, tags: [8], day: 5, hearters: [1, 2, 3, 5, 6] },
  { n: 6, sender: 4, receiver: 11, tags: [1, 2], day: 18, hearters: [1, 2, 3, 5, 6] },
  { n: 7, sender: 20, receiver: 1, tags: [9], day: 9, anonymous: true, nickname: "Synthetic nick" },
  { n: 8, sender: 21, receiver: 6, tags: [10], day: 11, anonymous: true },
  { n: 9, sender: 22, receiver: 3, tags: [7], day: 12, anonymous: true },
  { n: 10, sender: 23, receiver: 12, tags: [11, 12], day: 13, images: 5, lines: 7 },
  { n: 11, sender: 24, receiver: 13, tags: [11], day: 14, images: 5, lines: 7 },
  { n: 12, sender: 25, receiver: 14, tags: [12], day: 15, images: 5, lines: 7 },
  { n: 13, sender: 26, receiver: 3, tags: [5, 1], day: 16 },
  { n: 14, sender: 27, receiver: 11, tags: [5], day: 17 },
  { n: 15, sender: 20, receiver: 12, tags: [2], day: 2, hidden: true, hearters: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  { n: 16, sender: 11, receiver: 13, tags: [3], day: 2, hour: 11, hidden: true },
].map((kudo) => ({ ...kudo, createdAt: onDecember(kudo.day, kudo.hour) }));

/** Published kudos each account receives in all, named and generated together. */
export const publishedReceived = { 1: 50, 2: 20, 3: 14, 6: 10, 7: 10, 8: 10, 9: 10, 10: 10, 11: 10, 12: 3, 13: 2, 14: 1, 15: 1, 37: 9 };

/** Generated kudos each of these accounts sends, with the hearts on each one. */
export const generatedSenders = [
  { account: 1, hearts: [0, 0, 0, 0, 0, 0, 0, 0] },
  { account: 3, hearts: [2, 1, 0, 0] },
];

/** No generated kudos to a receiver in the department carries the hashtag. */
export const hashtagsKeptOutOfDepartments = [
  { hashtagId: 5, departmentCode: "DEPT-03" },
  { hashtagId: 13, departmentCode: "DEPT-08" },
];

export const starLevels = [
  ...[1, 2, 3, 6, 7, 8, 9, 10, 11].map((account, index) => ({ account, level: 1, reachedAt: onDecember(index + 2) })),
  { account: 1, level: 2, reachedAt: onDecember(15) },
  { account: 2, level: 2, reachedAt: onDecember(16) },
  { account: 1, level: 3, reachedAt: onDecember(22) },
];

export const prizeRows = Array.from({ length: 12 }, (_, index) => ({
  account: index + 1,
  description: `Synthetic prize ${twoDigits(index + 1)}`,
  awardedAt: onDecember(index + 1),
}));

export const secretBoxes = [
  { n: 1, owner: 1 },
  { n: 2, owner: 1 },
  { n: 3, owner: 1 },
  { n: 4, owner: 1, badgeId: 1, openedAt: onDecember(21, 20) },
  { n: 5, owner: 1, badgeId: 5, openedAt: onDecember(23, 20) },
  { n: 6, owner: 5 },
];
