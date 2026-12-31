"use client";

import { useMemo, useState } from "react";

import { normalizeSearchTerm } from "@/features/sunners/normalize-search-term";

import { SpotlightCanvas } from "./spotlight-canvas";
import { spotlightFrameStyle } from "./spotlight-frame";
import { PanZoomIcon } from "./spotlight-icons";
import type { SpotlightBoardLayout } from "./spotlight-nodes";
import { SpotlightSearchForm } from "./spotlight-search-form";

export type SpotlightBoardLabels = {
  search: string;
  panZoom: string;
  canvas: string;
  empty: string;
  noMatch: string;
};

export type SpotlightBoardProps = {
  /** The total as it is printed, for example "388 KUDOS". */
  total: string;
  board: SpotlightBoardLayout;
  labels: SpotlightBoardLabels;
};

const noticeTextStyle =
  "text-(length:--saa-type-14-size) leading-(--saa-type-14-line) tracking-(--saa-type-14-tracking)";

export function SpotlightBoard({ total, board, labels }: SpotlightBoardProps) {
  const [isZoomed, setIsZoomed] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const foldedNames = useMemo(
    () => board.nodes.map((node) => ({ name: node.name, folded: normalizeSearchTerm(node.name) })),
    [board.nodes],
  );
  const matched = useMemo(() => {
    const names = new Set<string>();
    if (searchTerm !== "") {
      for (const entry of foldedNames) {
        if (entry.folded.includes(searchTerm)) {
          names.add(entry.name);
        }
      }
    }
    return names;
  }, [foldedNames, searchTerm]);
  const hasNodes = board.nodes.length > 0;

  return (
    <div className={spotlightFrameStyle}>
      <div className="grid shrink-0 grid-cols-1 items-center gap-3 px-6 pt-6 pb-3 sm:grid-cols-[1fr_auto_1fr]">
        <SpotlightSearchForm label={labels.search} onSearch={(text) => setSearchTerm(normalizeSearchTerm(text))} />
        <p className="text-center text-(length:--saa-type-36-size) leading-(--saa-type-36-line)">{total}</p>
      </div>
      {hasNodes ? (
        <SpotlightCanvas
          board={board}
          label={labels.canvas}
          isZoomed={isZoomed}
          searchTerm={searchTerm}
          matched={matched}
        />
      ) : (
        <p className={`flex flex-1 items-center justify-center px-6 text-center ${noticeTextStyle}`}>{labels.empty}</p>
      )}
      <div className="flex shrink-0 items-center justify-between gap-4 px-6 pt-3 pb-6">
        <p aria-live="polite" className={`min-w-0 ${noticeTextStyle}`}>
          {hasNodes && searchTerm !== "" && matched.size === 0 ? labels.noMatch : ""}
        </p>
        <button
          type="button"
          aria-label={labels.panZoom}
          aria-pressed={isZoomed}
          title={labels.panZoom}
          onClick={() => setIsZoomed((zoomed) => !zoomed)}
          className="flex size-10 shrink-0 items-center justify-center rounded-(--saa-radius-4) hover:bg-(--saa-color-button-secondary-bg) aria-pressed:bg-(--saa-color-menu-item-selected-bg) aria-pressed:text-(--saa-color-text-primary-1)"
        >
          <PanZoomIcon />
        </button>
      </div>
    </div>
  );
}
