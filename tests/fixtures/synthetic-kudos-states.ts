// Facts the seed must produce for the Kudos tables: totals, the published
// received count of each account, and the reference lists. The named edge-case
// kudos are in synthetic-kudos-named-cases.ts; stars, prizes, boxes and stats
// are in synthetic-kudos-activity-states.ts.

export const seededAccountNumbers = {
  mainDemo: 1,
  secondUser: 2,
  midTenStars: 3,
  nineKudosReceived: 37,
  noActivity: 39,
  singleBoxOwner: 5,
  anonymousSender: 20,
} as const;

export const seededHashtags: ReadonlyArray<{ id: number; name: string }> = [
  "Toàn diện",
  "Giỏi chuyên môn",
  "Hiệu suất cao",
  "Truyền cảm hứng",
  "Cống hiến",
  "Aim High",
  "Be Agile",
  "Wasshoi",
  "Hướng mục tiêu",
  "Hướng khách hàng",
  "Chuẩn quy trình",
  "Giải pháp sáng tạo",
  "Quản lý xuất sắc",
].map((name, index) => ({ id: index + 1, name }));

export const seededBadges: ReadonlyArray<{ id: number; name: string; weight: number }> = [
  { id: 1, name: "Stay Gold", weight: 30 },
  { id: 2, name: "Flow to Horizon", weight: 25 },
  { id: 3, name: "Beyond the Boundary", weight: 10 },
  { id: 4, name: "Root Further", weight: 5 },
  { id: 5, name: "Touch of Light", weight: 20 },
  { id: 6, name: "Revival", weight: 10 },
];

export const seededSpecialDay = { day: "2025-12-20", label: "Synthetic special day" } as const;

export const seededTotals = {
  profiles: 40,
  publishedKudos: 160,
  hiddenKudos: 2,
  anonymousPublishedKudos: 3,
  anonymousWithNickname: 1,
  kudosWithFiveImages: 3,
  specialDayHeartRows: 2,
  starLevelRows: 12,
  prizeRows: 12,
  secretBoxRows: 6,
} as const;

// Published kudos received per account number. Accounts missing from this map
// receive none. The values sum to publishedKudos.
export const seededPublishedReceived: Readonly<Record<number, number>> = {
  1: 50,
  2: 20,
  3: 14,
  6: 10,
  7: 10,
  8: 10,
  9: 10,
  10: 10,
  11: 10,
  12: 3,
  13: 2,
  14: 1,
  15: 1,
  37: 9,
};
