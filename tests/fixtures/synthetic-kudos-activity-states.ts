const boxId = (n: number) => `00000000-0000-4000-a000-${String(n).padStart(12, "0")}`;
const pad = (n: number) => String(n).padStart(2, "0");

// Account numbers, not ids: the seed builds the star rows from these.
export const seededStarLevels: ReadonlyArray<{ account: number; level: 1 | 2 | 3; reachedAt: string }> = [
  { account: 1, level: 1, reachedAt: "2025-12-02T10:00:00+07:00" },
  { account: 2, level: 1, reachedAt: "2025-12-03T10:00:00+07:00" },
  { account: 3, level: 1, reachedAt: "2025-12-04T10:00:00+07:00" },
  { account: 6, level: 1, reachedAt: "2025-12-05T10:00:00+07:00" },
  { account: 7, level: 1, reachedAt: "2025-12-06T10:00:00+07:00" },
  { account: 8, level: 1, reachedAt: "2025-12-07T10:00:00+07:00" },
  { account: 9, level: 1, reachedAt: "2025-12-08T10:00:00+07:00" },
  { account: 10, level: 1, reachedAt: "2025-12-09T10:00:00+07:00" },
  { account: 11, level: 1, reachedAt: "2025-12-10T10:00:00+07:00" },
  { account: 1, level: 2, reachedAt: "2025-12-15T10:00:00+07:00" },
  { account: 2, level: 2, reachedAt: "2025-12-16T10:00:00+07:00" },
  { account: 1, level: 3, reachedAt: "2025-12-22T10:00:00+07:00" },
];

// Ten newest star-level changes, newest first, as [account number, level].
export const seededStarLevelTenNewest: ReadonlyArray<readonly [number, 1 | 2 | 3]> = [
  [1, 3],
  [2, 2],
  [1, 2],
  [11, 1],
  [10, 1],
  [9, 1],
  [8, 1],
  [7, 1],
  [6, 1],
  [3, 1],
];

export const seededPrizeRows: ReadonlyArray<{ account: number; description: string; awardedAt: string }> =
  Array.from({ length: 12 }, (_, index) => ({
    account: index + 1,
    description: `Synthetic prize ${pad(index + 1)}`,
    awardedAt: `2025-12-${pad(index + 1)}T10:00:00+07:00`,
  }));

// The ten newest prize rows are accounts 12 down to 3. Accounts 1 and 2 hold the two oldest.
export const seededPrizeTenNewestAccounts: ReadonlyArray<number> = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3];

export const seededSecretBoxes: ReadonlyArray<{
  id: string;
  owner: number;
  status: "unopened" | "opened";
  badgeId: number | null;
  openedAt: string | null;
}> = [
  { id: boxId(1), owner: 1, status: "unopened", badgeId: null, openedAt: null },
  { id: boxId(2), owner: 1, status: "unopened", badgeId: null, openedAt: null },
  { id: boxId(3), owner: 1, status: "unopened", badgeId: null, openedAt: null },
  { id: boxId(4), owner: 1, status: "opened", badgeId: 1, openedAt: "2025-12-21T20:00:00+07:00" },
  { id: boxId(5), owner: 1, status: "opened", badgeId: 5, openedAt: "2025-12-23T20:00:00+07:00" },
  { id: boxId(6), owner: 5, status: "unopened", badgeId: null, openedAt: null },
];

export const seededStats: Readonly<
  Record<
    number,
    { kudosReceived: number; kudosSent: number; heartsReceived: number; boxesOpened: number; boxesUnopened: number }
  >
> = {
  1: { kudosReceived: 50, kudosSent: 12, heartsReceived: 32, boxesOpened: 2, boxesUnopened: 3 },
  3: { kudosReceived: 14, kudosSent: 4, heartsReceived: 3, boxesOpened: 0, boxesUnopened: 0 },
  39: { kudosReceived: 0, kudosSent: 0, heartsReceived: 0, boxesOpened: 0, boxesUnopened: 0 },
};
