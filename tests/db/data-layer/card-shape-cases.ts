import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import type { KudoCard } from "../../../src/features/kudos/kudo-card-types";
import { getKudoFeedPage } from "../../../src/features/kudos/kudo-feed-queries";
import { syntheticAccountId } from "../../fixtures/synthetic-accounts";
import { seededKudos } from "../../fixtures/synthetic-kudos-named-cases";
import {
  imagePathsInOrder,
  profileOf,
  publishedReceivedCount,
  starLevelFor,
} from "../support/data-layer-oracles";
import { noFilters, viewerOne, writer } from "../support/data-layer-viewers";
import { walkPages } from "../support/data-layer-walk";
import type { LocalSupabaseTestClients } from "../support/local-supabase-test-clients";
import { insertKudoAsService, signedInAs } from "../support/kudos-db-support";

// The card of one kudos as one viewer sees it on the board.
async function cardFor(client: SupabaseClient, kudoId: string): Promise<KudoCard> {
  const items = await walkPages((cursor) => getKudoFeedPage(client, noFilters, cursor));
  const card = items.find((item) => item.id === kudoId);
  if (card === undefined) {
    throw new Error(`kudos ${kudoId} is not on the board for this viewer`);
  }
  return card;
}

export function registerCardShapeCases(getClients: () => LocalSupabaseTestClients): void {
  describe("the card a viewer receives (KB-4, KB-12, KB-22, OQ-06)", () => {
    it("a named kudos carries both people with name, avatar, department and star level", async () => {
      const clients = getClients();
      const service = clients.serviceRole;
      const card = await cardFor(await signedInAs(clients, viewerOne), seededKudos.topFirst.id);
      const sender = await profileOf(service, seededKudos.topFirst.sender);
      const receiver = await profileOf(service, seededKudos.topFirst.receiver);

      expect(card.sender).toEqual({
        id: seededKudos.topFirst.sender,
        name: String(sender.full_name),
        avatarUrl: String(sender.avatar_path),
        departmentCode: String(sender.department_code),
        starLevel: starLevelFor(await publishedReceivedCount(service, seededKudos.topFirst.sender)),
      });
      expect(card.receiver).toEqual({
        id: seededKudos.topFirst.receiver,
        name: String(receiver.full_name),
        avatarUrl: String(receiver.avatar_path),
        departmentCode: String(receiver.department_code),
        starLevel: starLevelFor(await publishedReceivedCount(service, seededKudos.topFirst.receiver)),
      });
    });

    it("a named kudos carries its hashtags, heart count and the viewer's heart state", async () => {
      const card = await cardFor(await signedInAs(getClients(), writer), seededKudos.topFirst.id);

      expect([...card.hashtagIds].sort()).toEqual([1, 2]);
      expect(card.heartCount).toBe(9);
      expect(card.heartedByViewer, "the writer hearted it").toBe(true);
    });

    it("lists the five image paths of a named kudos in position order", async () => {
      const clients = getClients();
      const card = await cardFor(await signedInAs(clients, writer), seededKudos.longBodyOne.id);

      expect(card.imagePaths).toHaveLength(5);
      expect(card.imagePaths).toEqual(await imagePathsInOrder(clients.serviceRole, seededKudos.longBodyOne.id));
    });

    it("the sender of a kudos may not heart it, another user may", async () => {
      const clients = getClients();
      const asSender = await cardFor(await signedInAs(clients, viewerOne), seededKudos.topFirst.id);
      const asOther = await cardFor(await signedInAs(clients, writer), seededKudos.topFirst.id);

      expect(asSender.canHeart, "the sender").toBe(false);
      expect(asOther.canHeart, "another user").toBe(true);
    });

    it("an anonymous kudos read by another user shows its nickname and no sender", async () => {
      const card = await cardFor(await signedInAs(getClients(), viewerOne), seededKudos.anonWithNickname.id);

      expect(card).toMatchObject({ isAnonymous: true, anonymousNickname: "Synthetic nick", sender: null });
    });

    it("the serialized anonymous card holds neither the sender's id nor the sender's name", async () => {
      const clients = getClients();
      const card = await cardFor(await signedInAs(clients, viewerOne), seededKudos.anonWithNickname.id);
      const sender = await profileOf(clients.serviceRole, seededKudos.anonWithNickname.sender);
      const serialized = JSON.stringify(card);

      expect(serialized, "the sender's id").not.toContain(seededKudos.anonWithNickname.sender);
      expect(serialized, "the sender's name").not.toContain(String(sender.full_name));
    });

    it("an anonymous kudos without a nickname shows none", async () => {
      const card = await cardFor(await signedInAs(getClients(), viewerOne), seededKudos.anonPlain.id);

      expect(card).toMatchObject({ isAnonymous: true, anonymousNickname: null, sender: null });
    });

    it("the sender sees an anonymous kudos of their own without a sender id (provisional)", async () => {
      const clients = getClients();
      const kudoId = await insertKudoAsService(clients.serviceRole, {
        sender: writer.id,
        receiver: syntheticAccountId(6),
        anonymous: true,
        nickname: null,
      });

      const card = await cardFor(await signedInAs(clients, writer), kudoId);

      expect(card).toMatchObject({ isAnonymous: true, sender: null });
    });
  });
}
