import { highlightPageLabel } from "../../../features/kudos/highlight-page-label";
import { ChevronRightIcon } from "../../shared/placeholder-icons";

export type HighlightPagerProps = {
  /** Position of the card in the centre, starting at 0. */
  index: number;
  total: number;
  previousLabel: string;
  nextLabel: string;
  onPrevious: () => void;
  onNext: () => void;
};

const arrowStyle =
  "flex size-12 items-center justify-center rounded-(--saa-radius-4) p-2.5 hover:bg-(--saa-color-button-secondary-bg) disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent";

/** The page control under the Highlight cards: previous arrow, `n/N`, next arrow (rows B.5.1 to B.5.3). */
export function HighlightPager({ index, total, previousLabel, nextLabel, onPrevious, onNext }: HighlightPagerProps) {
  const pageLabel = highlightPageLabel(index, total);

  return (
    <div className="flex items-center justify-center gap-8">
      <button
        type="button"
        aria-label={previousLabel}
        disabled={index <= 0}
        onClick={onPrevious}
        className={arrowStyle}
      >
        <ChevronRightIcon className="rotate-180" />
      </button>
      {pageLabel === null ? null : (
        <span
          aria-live="polite"
          className="text-(length:--saa-type-28-size) leading-(--saa-type-28-line) text-(--saa-color-text-secondary-2)"
        >
          {pageLabel}
        </span>
      )}
      <button
        type="button"
        aria-label={nextLabel}
        disabled={index >= total - 1}
        onClick={onNext}
        className={arrowStyle}
      >
        <ChevronRightIcon />
      </button>
    </div>
  );
}
