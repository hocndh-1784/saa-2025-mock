import { describe, expect, it } from "vitest";

import { syntheticAccountId } from "../../../tests/fixtures/synthetic-accounts";
import { getKudoFeedPage } from "./kudo-feed-queries";
import { createFakeKudoClient } from "./support/fake-kudo-client";

const viewer = syntheticAccountId(1);
const anonymousSender = syntheticAccountId(20);
const noFilters = { hashtagId: null, departmentCode: null };

// A row as the kudo_cards view could hand it back if it leaked the sender.
const anonymousRow = {
  id: "00000000-0000-4000-9000-000000000007",
  status: "published",
  is_anonymous: true,
  anonymous_nickname: null,
  title: null,
  body_text: "Synthetic anonymous text",
  body_json: { type: "doc", content: [] },
  created_at: "2025-12-09T10:00:00+07:00",
  sender_id: anonymousSender,
  sender_name: "Synthetic sender",
  sender_avatar_path: "/placeholders/avatar-01.svg",
  sender_department_code: "DEPT-05",
  receiver_id: viewer,
  receiver_name: "Synthetic receiver",
  receiver_avatar_path: "/placeholders/avatar-02.svg",
  receiver_department_code: "DEPT-01",
  hashtag_ids: [9],
  image_paths: null,
  heart_count: 0,
  hearted_by_viewer: false,
};

describe("getKudoFeedPage never gives another user the sender of an anonymous kudos", () => {
  it("hides the sender even when the row handed back by the database carries it", async () => {
    const fake = createFakeKudoClient({ user: { id: viewer }, tables: { kudo_cards: [anonymousRow] } });

    const result = await getKudoFeedPage(fake.client, noFilters, null);

    expect(result.ok, "the page is served").toBe(true);
    if (!result.ok) return;
    expect(result.data.items.map((card) => card.sender)).toEqual([null]);
    expect(JSON.stringify(result)).not.toContain(anonymousSender);
    expect(JSON.stringify(result)).not.toContain("Synthetic sender");
  });

  it("answers not_signed_in and reads no table when the auth server confirms no user", async () => {
    const fake = createFakeKudoClient({
      user: null,
      sessionUser: { id: viewer },
      tables: { kudo_cards: [anonymousRow] },
    });

    expect(await getKudoFeedPage(fake.client, noFilters, null)).toEqual({ ok: false, error: "not_signed_in" });
    expect(fake.calls.from).toEqual([]);
  });
});
