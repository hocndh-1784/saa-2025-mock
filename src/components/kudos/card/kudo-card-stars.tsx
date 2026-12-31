import { StarIcon } from "./kudo-card-icons";
import { cardFocusRing } from "./kudo-card-styles";

export type KudoCardStarsProps = {
  level: number;
  /** The sentence of each level, level 1 first. */
  sentences: readonly [string, string, string];
};

/**
 * The stars of one person: one image named by the sentence of its level. The
 * tooltip spans the nearest positioned ancestor, so it never reaches past the card.
 */
export function KudoCardStars({ level, sentences }: KudoCardStarsProps) {
  const shown = Math.min(Math.floor(level), sentences.length);
  if (!(shown >= 1)) {
    return null;
  }
  const sentence = sentences[shown - 1];

  return (
    <span className="group/stars inline-flex">
      <span
        role="img"
        aria-label={sentence}
        tabIndex={0}
        className={`inline-flex items-center gap-0.5 rounded-(--saa-radius-4) text-(--saa-color-button-primary-text) ${cardFocusRing}`}
      >
        {Array.from({ length: shown }, (_, index) => (
          <StarIcon key={index} />
        ))}
      </span>
      <span
        role="tooltip"
        className="absolute inset-x-0 top-full z-10 mt-1 hidden rounded-(--saa-radius-8) border border-(--saa-color-border) bg-(--saa-color-container-2) px-3 py-2 text-left text-(length:--saa-type-14-size) leading-(--saa-type-14-line) tracking-(--saa-type-14-tracking) text-(--saa-color-text-secondary-1) group-focus-within/stars:block group-hover/stars:block"
      >
        {sentence}
      </span>
    </span>
  );
}
