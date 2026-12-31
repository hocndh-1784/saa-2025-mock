"use client";

import { useState, useSyncExternalStore, type MouseEvent } from "react";

import { resolveAwardHash, type AwardSlug } from "@/lib/awards/award-catalog";
import { preferredScrollBehavior } from "@/lib/navigation/preferred-scroll-behavior";

import { TargetIcon } from "../shared/placeholder-icons";
import { createAwardSelectionStore } from "./award-selection-store";

export type AwardMenuEntry = {
  slug: AwardSlug;
  label: string;
};

export type AwardMenuProps = {
  entries: readonly AwardMenuEntry[];
  /** Names the navigation region for a screen reader. */
  label: string;
};

const awardAtTopOfPage = resolveAwardHash("");

const entryStyle =
  "focus-ring-inside flex items-center gap-1 rounded-(--saa-radius-4) border-b p-4 whitespace-nowrap lg:whitespace-normal";
const selectedStyle = "border-(--saa-color-text-primary-1) text-(--saa-color-text-primary-1) [text-shadow:var(--saa-shadow-selected-text)]";
const restingStyle = "border-transparent hover:bg-(--saa-color-button-secondary-bg)";

const isPlainLeftClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

export function AwardMenu({ entries, label }: AwardMenuProps) {
  const [store] = useState(() =>
    createAwardSelectionStore(
      entries.map((entry) => entry.slug),
      awardAtTopOfPage,
    ),
  );
  const selected = useSyncExternalStore(store.subscribe, store.getSelected, () => awardAtTopOfPage);

  function scrollToAward(event: MouseEvent<HTMLAnchorElement>, slug: AwardSlug) {
    const award = document.getElementById(slug);
    if (!award || !isPlainLeftClick(event)) {
      return;
    }
    event.preventDefault();
    // An award already in place does not scroll, so no scroll end would arrive to release the hold.
    const restingTop = Number.parseFloat(getComputedStyle(award).scrollMarginTop) || 0;
    if (Math.abs(award.getBoundingClientRect().top - restingTop) >= 1) {
      store.pin(slug);
    }
    window.history.replaceState(null, "", `#${slug}`);
    award.scrollIntoView({ behavior: preferredScrollBehavior(), block: "start" });
  }

  return (
    <nav
      aria-label={label}
      className="sticky top-(--saa-size-header-height) z-20 -mx-(--saa-space-page-gutter-fluid) bg-(--saa-color-page-bg) px-(--saa-space-page-gutter-fluid) py-2 lg:top-[calc(var(--saa-size-header-height)+24px)] lg:mx-0 lg:self-start lg:bg-transparent lg:p-0"
    >
      <ul className="flex gap-4 overflow-x-auto text-(length:--saa-type-14-size) leading-(--saa-type-14-line) tracking-(--saa-type-14-tracking-award-menu) lg:flex-col lg:items-start lg:overflow-x-visible">
        {entries.map((entry) => {
          const isSelected = entry.slug === selected;
          return (
            <li key={entry.slug} className="shrink-0">
              <a
                href={`#${entry.slug}`}
                aria-current={isSelected ? "true" : undefined}
                onClick={(event) => scrollToAward(event, entry.slug)}
                className={`${entryStyle} ${isSelected ? selectedStyle : restingStyle}`}
              >
                <TargetIcon className="shrink-0" />
                {entry.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
