"use client";

import type { KudoActionResult } from "../../../features/kudos/kudo-action-result";
import type { HeartState } from "../../../features/kudos/toggle-heart";
import { HeartIcon } from "./kudo-card-icons";
import { cardFocusRing } from "./kudo-card-styles";
import { useKudoHeart } from "./use-kudo-heart";

export type KudoCardHeartButtonProps = {
  kudoId: string;
  heartedByViewer: boolean;
  heartCount: number;
  /** False on a kudos the viewer sent: the button shows the count and does nothing. */
  canHeart: boolean;
  onToggleHeart: (kudoId: string) => Promise<KudoActionResult<HeartState>>;
};

export function KudoCardHeartButton({
  kudoId,
  heartedByViewer,
  heartCount,
  canHeart,
  onToggleHeart,
}: KudoCardHeartButtonProps) {
  const heart = useKudoHeart({ id: kudoId, heartedByViewer, heartCount }, onToggleHeart);

  return (
    <button
      type="button"
      aria-pressed={heart.hearted}
      disabled={!canHeart || heart.isPending}
      onClick={() => void heart.toggle()}
      className={`flex h-14 items-center gap-1 rounded-(--saa-radius-4) text-(length:--saa-type-24-size) leading-(--saa-type-24-line) disabled:cursor-not-allowed ${canHeart ? "" : "opacity-60"} ${cardFocusRing}`}
    >
      {heart.count}
      <HeartIcon className={heart.hearted ? "text-[#d4271d]" : "text-(--saa-color-text-secondary-2)"} />
    </button>
  );
}
