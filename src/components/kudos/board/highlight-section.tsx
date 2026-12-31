"use client";

import { useId } from "react";

import type { KudoFilters } from "@/features/kudos/kudo-filters";
import type { Department, Hashtag } from "@/features/kudos/reference-list-queries";
import type { KudoCardWithImages } from "@/features/kudos/sign-kudo-image-urls";

import type { KudoCardLabels } from "../card/kudo-card-view";
import { KudoFilterDropdown } from "../filters/kudo-filter-dropdown";
import type { HighlightLabels } from "./board-labels";
import { BoardNotice } from "./board-notice";
import { BoardSectionHeading } from "./board-section-heading";
import { HighlightDeck } from "./highlight-deck";
import { useKudoFilterNavigation } from "./use-kudo-filter-navigation";

export type HighlightSectionProps = {
  cards: readonly KudoCardWithImages[];
  /** The read failed, which is not the same as no kudos. */
  loadFailed: boolean;
  filters: KudoFilters;
  hashtags: readonly Hashtag[];
  departments: readonly Department[];
  viewerId: string;
  labels: HighlightLabels;
  cardLabels: KudoCardLabels;
};

/**
 * The Highlight region (rows B and B.1): its heading, the two filters and the
 * carousel. A filter value is written to the address; the carousel is keyed by
 * the filters, so a change puts it back on its first card.
 */
export function HighlightSection({
  cards,
  loadFailed,
  filters,
  hashtags,
  departments,
  viewerId,
  labels,
  cardLabels,
}: HighlightSectionProps) {
  const titleId = useId();
  const { selectHashtag, selectDepartment, isPending } = useKudoFilterNavigation(filters);
  const hashtagOptions = hashtags.map((hashtag) => ({ value: String(hashtag.id), label: `#${hashtag.name}` }));
  const departmentOptions = departments.map((department) => ({ value: department.code, label: department.code }));

  return (
    <section aria-labelledby={titleId} aria-busy={isPending} className="flex flex-col gap-10">
      <BoardSectionHeading titleId={titleId} caption={labels.caption} title={labels.title}>
        <div className="flex flex-wrap items-center gap-2">
          <KudoFilterDropdown
            label={labels.hashtagFilter}
            options={hashtagOptions}
            selected={filters.hashtagId === null ? null : String(filters.hashtagId)}
            onSelect={(value) => selectHashtag(value === null ? null : Number(value))}
          />
          <KudoFilterDropdown
            label={labels.departmentFilter}
            options={departmentOptions}
            selected={filters.departmentCode}
            onSelect={selectDepartment}
          />
        </div>
      </BoardSectionHeading>
      {cards.length === 0 ? (
        <BoardNotice text={loadFailed ? labels.loadError : labels.noKudos} isError={loadFailed} />
      ) : (
        <HighlightDeck
          key={`${filters.hashtagId ?? ""}|${filters.departmentCode ?? ""}`}
          cards={cards}
          viewerId={viewerId}
          hashtags={hashtags}
          previousLabel={labels.previousCard}
          nextLabel={labels.nextCard}
          cardLabels={cardLabels}
          onSelectHashtag={selectHashtag}
        />
      )}
    </section>
  );
}
