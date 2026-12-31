import type { Hashtag } from "../../../features/kudos/reference-list-queries";
import { cardBodyText, cardFocusRing } from "./kudo-card-styles";

export type KudoCardHashtagsProps = {
  hashtagIds: readonly number[];
  /** The reference list the ids are named from. An id that is not in it is left out. */
  hashtags: readonly Hashtag[];
  onSelectHashtag: (hashtagId: number) => void;
};

/**
 * The hashtags of a card. From 1024px on they keep to one line and what does not fit is cut with "…"
 * (rows B.4.3 and C.3.7). A narrower card wraps them, so that each one can be read and tapped.
 */
export function KudoCardHashtags({ hashtagIds, hashtags, onSelectHashtag }: KudoCardHashtagsProps) {
  const shown = hashtagIds.flatMap((id) => hashtags.find((hashtag) => hashtag.id === id) ?? []);
  if (shown.length === 0) {
    return null;
  }

  return (
    <div className={`w-full wrap-anywhere text-[#d4271d] lg:truncate ${cardBodyText}`}>
      {shown.map((hashtag, index) => (
        <span key={hashtag.id}>
          {index > 0 ? " " : null}
          <button
            type="button"
            onClick={() => onSelectHashtag(hashtag.id)}
            className={`focus-ring-inside rounded-(--saa-radius-4) text-left hover:underline ${cardFocusRing}`}
          >
            {`#${hashtag.name}`}
          </button>
        </span>
      ))}
    </div>
  );
}
