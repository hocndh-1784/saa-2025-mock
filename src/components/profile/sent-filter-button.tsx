"use client";

import { useComingSoon } from "@/lib/navigation/use-coming-soon";

import { ChevronDownIcon } from "../shared/placeholder-icons";

/** Row C.3. What the button filters by is an open question (OQ-07), so it shows the coming-soon toast. */
export function SentFilterButton({ label }: { label: string }) {
  const showComingSoon = useComingSoon();
  return (
    <button
      type="button"
      onClick={showComingSoon}
      className="flex shrink-0 items-center gap-2 rounded-(--saa-radius-4) border border-(--saa-color-border) bg-(--saa-color-button-secondary-bg) px-6 py-4 text-(length:--saa-type-16-size) leading-(--saa-type-16-line) tracking-(--saa-type-16-tracking-label) hover:text-(--saa-color-text-primary-1)"
    >
      {label}
      <ChevronDownIcon />
    </button>
  );
}
