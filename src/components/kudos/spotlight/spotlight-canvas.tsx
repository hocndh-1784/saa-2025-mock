"use client";

import { useEffect, useId, useRef } from "react";

import { useComingSoon } from "@/lib/navigation/use-coming-soon";

import type { SpotlightBoardLayout } from "./spotlight-nodes";

export type SpotlightCanvasProps = {
  board: SpotlightBoardLayout;
  /** Accessible name of the list of names. */
  label: string;
  isZoomed: boolean;
  /** The search in force, already folded. Empty when there is none. */
  searchTerm: string;
  /** Names the search in force matches. */
  matched: ReadonlySet<string>;
};

const cellMinWidthRem = 9.5;
const cellMinHeightRem = 3;

const nodeStyle = "focus-ring-inside block max-w-full truncate rounded-(--saa-radius-4) px-1.5 py-1";
const matchedStyle =
  "bg-(--saa-color-menu-item-selected-bg) text-(--saa-color-text-primary-1) [text-shadow:var(--saa-shadow-selected-text)]";
const restingStyle = "hover:bg-(--saa-color-button-secondary-bg)";
const tooltipStyle =
  "pointer-events-none absolute z-10 hidden w-max max-w-40 flex-col rounded-(--saa-radius-8) border border-(--saa-color-border) bg-(--saa-color-container-2) px-2 py-1 text-xs leading-4 group-focus-within:flex group-hover:flex";

export function SpotlightCanvas({ board, label, isZoomed, searchTerm, matched }: SpotlightCanvasProps) {
  const showComingSoon = useComingSoon();
  const timeIdBase = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const zoom = isZoomed ? 2 : 1;

  useEffect(() => {
    listRef.current
      ?.querySelector('[aria-current="true"]')
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [searchTerm]);

  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <ul
        ref={listRef}
        aria-label={label}
        className={`relative ${isZoomed ? "text-base leading-6" : "text-xs leading-4"}`}
        style={{
          width: `max(${zoom * 100}%, ${board.columns * cellMinWidthRem * zoom}rem)`,
          height: `max(${zoom * 100}%, ${board.rows * cellMinHeightRem * zoom}rem)`,
        }}
      >
        {board.nodes.map((node, index) => {
          const isMatch = matched.has(node.name);
          const timeId = `${timeIdBase}-${index}`;
          return (
            <li
              key={node.name}
              className="group absolute w-max focus-within:z-10 hover:z-10"
              style={{
                left: `${node.left}%`,
                top: `${node.top}%`,
                maxWidth: `${100 / board.columns}%`,
                translate: `${-node.shiftX * 100}% ${-node.shiftY * 100}%`,
              }}
            >
              <button
                type="button"
                aria-current={isMatch ? "true" : undefined}
                aria-describedby={timeId}
                onClick={showComingSoon}
                className={`${nodeStyle} ${isMatch ? matchedStyle : restingStyle} ${searchTerm !== "" && !isMatch ? "opacity-50" : ""}`}
              >
                {node.name}
              </button>
              <span
                role="tooltip"
                className={`${tooltipStyle} ${node.left < 50 ? "left-0" : "right-0"} ${node.top < 50 ? "top-full" : "bottom-full"}`}
              >
                <span className="break-words">{node.name}</span>
                <time id={timeId} dateTime={node.receivedAt || undefined}>
                  {node.receivedAtText}
                </time>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
