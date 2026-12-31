import { buildSyntheticAccounts } from "./build-synthetic-accounts.mjs";
import { createSeededRandom } from "./seeded-random.mjs";
import {
  generatedSenders,
  hashtagsKeptOutOfDepartments,
  namedKudos,
  prizeRows,
  publishedReceived,
  secretBoxes,
  specialDay,
  specialDayHeartTime,
  starLevels,
} from "./synthetic-kudos-named-cases.mjs";
import { kudosBodyJson, kudosBodyLines, kudosTitle } from "./synthetic-kudos-text.mjs";

const seed = 202512;
const hashtagCount = 13;
const firstGeneratedNumber = namedKudos.length + 1;
const firstGeneratedTime = Date.parse("2025-12-01T08:00:30+07:00");
const minutesBetweenGenerated = 233;
const hourInMs = 60 * 60 * 1000;
// Account 39 has no activity at all and account 40 is the admin.
const ordinarySenders = [2, ...range(4, 38)];
const hearterPool = range(2, 38);

function range(first, last) {
  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
}

const twelveDigits = (value) => String(value).padStart(12, "0");
const kudoId = (n) => `00000000-0000-4000-9000-${twelveDigits(n)}`;
const boxId = (n) => `00000000-0000-4000-a000-${twelveDigits(n)}`;
export const syntheticAccountId = (n) => `00000000-0000-4000-8000-${twelveDigits(n)}`;

function shuffled(items, nextRandom) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(nextRandom() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

/** One receiver per generated kudos: the totals of the fixture minus what the named kudos already give. */
function generatedReceivers(nextRandom) {
  const left = { ...publishedReceived };
  for (const kudo of namedKudos.filter((named) => !named.hidden)) {
    left[kudo.receiver] -= 1;
  }
  const receivers = Object.entries(left).flatMap(([account, count]) => Array(count).fill(Number(account)));
  return shuffled(receivers, nextRandom);
}

/** Picks, evenly spread, which generated kudos each account with a fixed number of them sends. */
function fixedSenders(receivers) {
  const senderAt = new Map();
  const heartsAt = new Map();
  for (const { account, hearts } of generatedSenders) {
    const free = receivers.flatMap((receiver, index) => (receiver !== account && !senderAt.has(index) ? [index] : []));
    if (free.length < hearts.length) {
      throw new Error(`Account ${account} cannot send ${hearts.length} generated kudos.`);
    }
    hearts.forEach((heartCount, order) => {
      const index = free[Math.floor((order * free.length) / hearts.length)];
      senderAt.set(index, account);
      heartsAt.set(index, heartCount);
    });
  }
  return { senderAt, heartsAt };
}

function generatedTags(index, receiverDepartment) {
  const keptOut = hashtagsKeptOutOfDepartments
    .filter((rule) => rule.departmentCode === receiverDepartment)
    .map((rule) => rule.hashtagId);
  const wanted = 1 + (index % 5);
  const tags = [];
  for (let step = 0; tags.length < wanted; step += 1) {
    const tag = ((index * 3 + step) % hashtagCount) + 1;
    if (!keptOut.includes(tag)) {
      tags.push(tag);
    }
  }
  return tags;
}

function generatedHearters(index, sender, count) {
  const others = hearterPool.filter((account) => account !== sender);
  return Array.from({ length: count }, (_, order) => others[(index * 7 + order) % others.length]);
}

function generatedKudos(departmentOf) {
  const receivers = generatedReceivers(createSeededRandom(seed));
  const { senderAt, heartsAt } = fixedSenders(receivers);
  let nextOrdinary = 0;

  return receivers.map((receiver, index) => {
    const n = firstGeneratedNumber + index;
    let sender = senderAt.get(index);
    while (sender === undefined || sender === receiver) {
      sender = ordinarySenders[nextOrdinary % ordinarySenders.length];
      nextOrdinary += 1;
    }
    return {
      n,
      sender,
      receiver,
      tags: generatedTags(index, departmentOf(receiver)),
      lines: 1 + (index % 6),
      title: kudosTitle(n),
      hearters: generatedHearters(index, sender, heartsAt.get(index) ?? n % 4),
      createdAt: new Date(firstGeneratedTime + index * minutesBetweenGenerated * 60_000).toISOString(),
    };
  });
}

function heartRows(kudo) {
  return (kudo.hearters ?? []).map((account, order) => {
    const onSpecialDay = account === kudo.specialHearter;
    return {
      kudo_id: kudoId(kudo.n),
      user_id: syntheticAccountId(account),
      credit: onSpecialDay ? 2 : 1,
      created_at: onSpecialDay
        ? specialDayHeartTime
        : new Date(Date.parse(kudo.createdAt) + (order + 1) * hourInMs).toISOString(),
    };
  });
}

function kudoRow(kudo) {
  const lines = kudosBodyLines(kudo.n, kudo.lines ?? 2);
  return {
    id: kudoId(kudo.n),
    sender_id: syntheticAccountId(kudo.sender),
    receiver_id: syntheticAccountId(kudo.receiver),
    title: kudo.title ?? null,
    body_json: kudosBodyJson(lines),
    body_text: lines.join("\n"),
    is_anonymous: kudo.anonymous ?? false,
    anonymous_nickname: kudo.nickname ?? null,
    status: kudo.hidden ? "hidden" : "published",
    created_at: kudo.createdAt,
  };
}

/**
 * Every row of the Kudos seed, in the shape of its table. The result depends
 * only on constants, so every call and every reset gives the same rows.
 */
export function buildSyntheticKudos() {
  const accounts = buildSyntheticAccounts();
  const departmentOf = (account) => accounts[account - 1].departmentCode;
  const all = [...namedKudos, ...generatedKudos(departmentOf)];

  return {
    specialDays: [specialDay],
    kudos: all.map(kudoRow),
    hashtags: all.flatMap((kudo) => kudo.tags.map((tag) => ({ kudo_id: kudoId(kudo.n), hashtag_id: tag }))),
    hearts: all.flatMap(heartRows),
    images: all.flatMap((kudo) =>
      Array.from({ length: kudo.images ?? 0 }, (_, position) => ({
        kudo_id: kudoId(kudo.n),
        position,
        storage_path: `${syntheticAccountId(kudo.sender)}/seed-kudos-${kudo.n}-image-${position + 1}.png`,
        kudoNumber: kudo.n,
      })),
    ),
    starLevels: starLevels.map(({ account, level, reachedAt }) => ({
      profile_id: syntheticAccountId(account),
      star_level: level,
      reached_at: reachedAt,
    })),
    prizes: prizeRows.map(({ account, description, awardedAt }) => ({
      profile_id: syntheticAccountId(account),
      description,
      awarded_at: awardedAt,
    })),
    boxes: secretBoxes.map(({ n, owner, badgeId, openedAt }) => ({
      id: boxId(n),
      owner_id: syntheticAccountId(owner),
      status: badgeId ? "opened" : "unopened",
      badge_id: badgeId ?? null,
      opened_at: openedAt ?? null,
    })),
  };
}
