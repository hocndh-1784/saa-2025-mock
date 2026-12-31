import { expect, test } from "@playwright/test";

import { syntheticAccountId } from "../fixtures/synthetic-accounts";
import { boardTexts } from "./support/kudos-board-locators";
import {
  hashtagUnusedInDepartment,
  insertOwnKudo,
  ownRowAccounts,
  ownRowDepartment,
  removeOwnKudos,
  removeStaleOwnKudos,
  viewer,
  type OwnKudo,
  type OwnKudoInput,
} from "./support/kudos-board-own-rows";
import { fullNameOf, fullNameOfAccount } from "./support/kudos-board-seed-facts";
import { boardViewport, filterSearch, openBoardAs, revealFeedCard } from "./support/kudos-board-steps";

// Each test writes one row with the service role and removes it again. The
// board is opened under a hashtag that no seeded kudos of the receiver's
// department carries, so the page lists rows of the tests and nothing else.

test.use({ viewport: boardViewport });

const markerPrefix = "Synthetic e2e board stored";
const nickname = "Synthetic e2e nick";
const unsafeLinkText = "Synthetic e2e unsafe link";
const scriptText = `<script>window.kudoBoardProbe = "script"</script><img src=x onerror="window.kudoBoardProbe = 'img'">`;

type ProbeWindow = Window & { kudoBoardProbe?: string };

const hostileBody = (marker: string): unknown => ({
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [
        { type: "text", text: `${marker} ${scriptText} ` },
        {
          type: "text",
          text: unsafeLinkText,
          marks: [{ type: "link", attrs: { href: "javascript:window.kudoBoardProbe='link'" } }],
        },
      ],
    },
    { type: "script", content: [{ type: "text", text: "window.kudoBoardProbe = 'node'" }] },
  ],
});

const created: string[] = [];
let hashtagId = 0;
let ownBoard = "";

async function storeRow(input: Omit<OwnKudoInput, "markerPrefix" | "hashtagId">): Promise<OwnKudo> {
  const row = await insertOwnKudo({ markerPrefix, hashtagId, ...input });
  created.push(row.id);
  return row;
}

test.describe("Sun* Kudos board: rows stored outside the app", { tag: "@phase-11" }, () => {
  test.beforeAll(async () => {
    await removeStaleOwnKudos();
    const hashtag = await hashtagUnusedInDepartment(ownRowDepartment);
    hashtagId = hashtag.id;
    ownBoard = filterSearch({ hashtagId, departmentCode: ownRowDepartment });
  });

  test.afterEach(async () => {
    await removeOwnKudos(created.splice(0));
  });

  // The row skips the app's body checks, as a signed-in user calling send_kudo directly can (D-156).
  // What holds here is the renderer and React's escaping. The validation is not the boundary.
  test("a stored body with script text and a javascript: link runs nothing and links nowhere (D-156)", async ({
    page,
  }) => {
    const hostile = await storeRow({
      sender: ownRowAccounts.namedSender,
      extraText: `${scriptText} ${unsafeLinkText}`,
      bodyJson: hostileBody,
    });
    await openBoardAs(page, viewer.email, ownBoard);
    const card = await revealFeedCard(page, hostile.marker);

    await expect(card).toContainText("<script>");
    await expect(card).toContainText(unsafeLinkText);
    await expect(card.locator("script, iframe, img[onerror]")).toHaveCount(0);
    await expect(card.locator("a").filter({ hasText: unsafeLinkText })).toHaveCount(0);
    const addresses = await page
      .locator("a[href]")
      .evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
    expect(addresses.filter((address) => /^\s*javascript:/i.test(address))).toEqual([]);
    expect(await page.evaluate(() => (window as ProbeWindow).kudoBoardProbe ?? null)).toBeNull();
  });

  // OQ-06 is a provisional default. Account 31 also sends named kudos in the seed, so its id is on
  // other board pages by right. On this page its only kudos is the anonymous one.
  test("an anonymous kudos shows its nickname, and the page carries neither the id nor the name of its sender (KB-22, OQ-06)", async ({
    page,
  }) => {
    const senderId = syntheticAccountId(ownRowAccounts.hiddenSender);
    const senderName = await fullNameOf(senderId);
    const anonymous = await storeRow({ sender: ownRowAccounts.hiddenSender, nickname });
    await openBoardAs(page, viewer.email, ownBoard);
    const card = await revealFeedCard(page, anonymous.marker);

    await expect(card.getByText(nickname, { exact: true })).toBeVisible();
    await expect(card.getByText(boardTexts.anonymous, { exact: true })).toHaveCount(0);
    await expect(card.getByRole("button", { name: nickname })).toHaveCount(0);
    await expect(card.getByRole("link")).toHaveCount(0);
    await expect(card).not.toContainText(senderName);

    const html = await (await page.request.get(page.url())).text();
    expect(html, "the document is the board with the anonymous row").toContain(anonymous.marker);
    expect(html, "names are written as they are").toContain(await fullNameOfAccount(ownRowAccounts.receiver));
    expect(html).not.toContain(senderId);
    expect(html).not.toContain(senderName);
    const payload = await (await page.request.get(page.url(), { headers: { RSC: "1" } })).text();
    expect(payload, "the payload is the board with the anonymous row").toContain(anonymous.marker);
    expect(payload).not.toContain(senderId);
    expect(payload).not.toContain(senderName);
    expect(await page.content()).not.toContain(senderId);
  });
});
