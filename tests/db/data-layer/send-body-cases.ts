import { describe, expect, it } from "vitest";

import { sendKudo } from "../../../src/features/kudos/send-kudo";
import type { SendKudoInput } from "../../../src/features/kudos/send-kudo-schema";
import { syntheticAccountId } from "../../fixtures/synthetic-accounts";
import { writtenRows } from "../support/data-layer-writes";
import { writer } from "../support/data-layer-viewers";
import type { LocalSupabaseTestClients } from "../support/local-supabase-test-clients";
import { signedInAs } from "../support/kudos-db-support";

const scriptBody = { type: "doc", content: [{ type: "script", content: [{ type: "text", text: "alert(1)" }] }] };

export function registerSendBodyCases(getClients: () => LocalSupabaseTestClients): void {
  describe("sending refuses a body the rich-text schema refuses (AC-S-05, KC-11)", () => {
    it("refuses a body with a script node as body_not_allowed and writes nothing", async () => {
      const clients = getClients();
      const client = await signedInAs(clients, writer);
      const before = await writtenRows(clients);
      const input: SendKudoInput = {
        receiverId: syntheticAccountId(6),
        title: null,
        body: scriptBody,
        hashtagIds: [1],
        imagePaths: [],
        isAnonymous: false,
        nickname: null,
      };

      expect(await sendKudo(client, input)).toEqual({ ok: false, error: "body_not_allowed" });
      expect(await writtenRows(clients)).toEqual(before);
    });
  });
}
