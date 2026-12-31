"use client";

import { useState } from "react";

import type { KudoActionResult } from "../../../features/kudos/kudo-action-result";
import type { HeartState } from "../../../features/kudos/toggle-heart";

type ShownHeart = { hearted: boolean; count: number };

type KudoHeartSource = { id: string; heartedByViewer: boolean; heartCount: number };

/**
 * The heart of one card. A click shows the new state at once and holds the
 * button until the request answers; a refusal or a failed request puts the
 * earlier state back. A newer card from the server replaces what is shown.
 */
export function useKudoHeart(
  card: KudoHeartSource,
  onToggleHeart: (kudoId: string) => Promise<KudoActionResult<HeartState>>,
) {
  const [received, setReceived] = useState<ShownHeart>({ hearted: card.heartedByViewer, count: card.heartCount });
  const [shown, setShown] = useState<ShownHeart>(received);
  const [isPending, setIsPending] = useState(false);

  if (!isPending && (received.hearted !== card.heartedByViewer || received.count !== card.heartCount)) {
    const fromServer = { hearted: card.heartedByViewer, count: card.heartCount };
    setReceived(fromServer);
    setShown(fromServer);
  }

  const toggle = async () => {
    if (isPending) {
      return;
    }
    const before = shown;
    setIsPending(true);
    setShown({ hearted: !before.hearted, count: Math.max(0, before.count + (before.hearted ? -1 : 1)) });
    try {
      const result = await onToggleHeart(card.id);
      setShown(result.ok ? { hearted: result.data.hearted, count: result.data.heartCount } : before);
    } catch {
      setShown(before);
    } finally {
      setIsPending(false);
    }
  };

  return { hearted: shown.hearted, count: shown.count, isPending, toggle };
}
