import { syntheticAccountId } from "./synthetic-accounts";

export type SeededKudo = {
  id: string;
  sender: string;
  receiver: string;
  status: "published" | "hidden";
  anonymous: boolean;
  nickname: string | null;
  hashtagIds: readonly number[];
  images: number;
  hearts: number;
  specialHearts: number;
  heartedBy: readonly number[];
  createdAt: string;
};

const kudoId = (n: number) => `00000000-0000-4000-9000-${String(n).padStart(12, "0")}`;
const accountId = (n: number) => syntheticAccountId(n);

type KudoDetails = Partial<Omit<SeededKudo, "id" | "sender" | "receiver">> & { createdAt: string };

function namedKudo(n: number, sender: number, receiver: number, details: KudoDetails): SeededKudo {
  return {
    id: kudoId(n),
    sender: accountId(sender),
    receiver: accountId(receiver),
    status: "published",
    anonymous: false,
    nickname: null,
    hashtagIds: [],
    images: 0,
    hearts: 0,
    specialHearts: 0,
    heartedBy: [],
    ...details,
  };
}

// Numbers 1 to 16 are the named edge cases. Numbers 17 to 162 are the generic
// kudos the seed generates to reach the totals in synthetic-kudos-states.ts.
export const seededKudos = {
  topFirst: namedKudo(1, 1, 6, {
    hashtagIds: [1, 2],
    hearts: 9,
    specialHearts: 1,
    heartedBy: [2, 3, 4, 5, 12, 13, 14, 15, 16],
    createdAt: "2025-12-03T10:00:00+07:00",
  }),
  topSecond: namedKudo(2, 1, 7, { hashtagIds: [3], hearts: 8, createdAt: "2025-12-04T10:00:00+07:00" }),
  topThird: namedKudo(3, 1, 8, {
    hashtagIds: [4, 6],
    hearts: 7,
    specialHearts: 1,
    createdAt: "2025-12-06T10:00:00+07:00",
  }),
  topFourth: namedKudo(4, 1, 9, { hashtagIds: [7], hearts: 6, createdAt: "2025-12-07T10:00:00+07:00" }),
  tieOlder: namedKudo(5, 4, 10, { hashtagIds: [8], hearts: 5, createdAt: "2025-12-05T10:00:00+07:00" }),
  tieNewer: namedKudo(6, 4, 11, { hashtagIds: [1, 2], hearts: 5, createdAt: "2025-12-18T10:00:00+07:00" }),
  anonWithNickname: namedKudo(7, 20, 1, {
    anonymous: true,
    nickname: "Synthetic nick",
    hashtagIds: [9],
    createdAt: "2025-12-09T10:00:00+07:00",
  }),
  anonPlain: namedKudo(8, 21, 6, {
    anonymous: true,
    hashtagIds: [10],
    createdAt: "2025-12-11T10:00:00+07:00",
  }),
  anonPlainSecond: namedKudo(9, 22, 3, {
    anonymous: true,
    hashtagIds: [7],
    createdAt: "2025-12-12T10:00:00+07:00",
  }),
  longBodyOne: namedKudo(10, 23, 12, { hashtagIds: [11, 12], images: 5, createdAt: "2025-12-13T10:00:00+07:00" }),
  longBodyTwo: namedKudo(11, 24, 13, { hashtagIds: [11], images: 5, createdAt: "2025-12-14T10:00:00+07:00" }),
  longBodyThree: namedKudo(12, 25, 14, { hashtagIds: [12], images: 5, createdAt: "2025-12-15T10:00:00+07:00" }),
  pairOne: namedKudo(13, 26, 3, { hashtagIds: [5, 1], createdAt: "2025-12-16T10:00:00+07:00" }),
  pairTwo: namedKudo(14, 27, 11, { hashtagIds: [5], createdAt: "2025-12-17T10:00:00+07:00" }),
  hiddenMostHearts: namedKudo(15, 20, 12, {
    status: "hidden",
    hashtagIds: [2],
    hearts: 11,
    createdAt: "2025-12-02T10:00:00+07:00",
  }),
  hiddenPlain: namedKudo(16, 11, 13, { status: "hidden", hashtagIds: [3], createdAt: "2025-12-02T11:00:00+07:00" }),
};

export const seededHighlightOrder = [
  seededKudos.topFirst,
  seededKudos.topSecond,
  seededKudos.topThird,
  seededKudos.topFourth,
  seededKudos.tieNewer,
].map((kudo) => kudo.id);

export const seededFilterPairs = {
  twoMatches: { hashtagId: 5, departmentCode: "DEPT-03", kudoIds: [seededKudos.pairOne.id, seededKudos.pairTwo.id] },
  noMatches: { hashtagId: 13, departmentCode: "DEPT-08" },
};

export const seededAnonymousKudos = [
  seededKudos.anonWithNickname,
  seededKudos.anonPlain,
  seededKudos.anonPlainSecond,
];
