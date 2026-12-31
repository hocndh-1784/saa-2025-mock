import { formatKudoTime } from "../../../features/kudos/format-kudo-time";
import { spotlightLayout } from "../../../features/spotlight/spotlight-layout";
import type { SpotlightReceiver } from "../../../features/spotlight/spotlight-query";

export type SpotlightBoardNode = {
  name: string;
  /** ISO time of the newest kudos this person received, or "" when the database time cannot be read. */
  receivedAt: string;
  /** The same time as the cards print it. */
  receivedAtText: string;
  /** Percent of the canvas width and height. */
  left: number;
  top: number;
  /** Where the point sits inside its grid cell, from 0 to 1. The name is pulled back by this share of its own size. */
  shiftX: number;
  shiftY: number;
};

export type SpotlightBoardLayout = {
  columns: number;
  rows: number;
  nodes: SpotlightBoardNode[];
};

const layoutSeed = 2025;

const rounded = (value: number) => Math.round(value * 1000) / 1000;

function offsetInCell(position: number, cells: number): number {
  const scaled = position * cells;
  const cell = Math.min(cells - 1, Math.floor(scaled));
  return rounded(Math.min(1, Math.max(0, scaled - cell)));
}

function isoTime(databaseTime: string): string {
  const date = new Date(databaseTime);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

/**
 * One node per receiver name. The names are sorted before the layout, so a new
 * kudos to somebody already on the board moves nobody.
 */
export function buildSpotlightBoard(receivers: readonly SpotlightReceiver[]): SpotlightBoardLayout {
  // getSpotlight answers newest first, so the first entry of a name is its newest kudos.
  const newestByName = new Map<string, string>();
  for (const receiver of receivers) {
    if (!newestByName.has(receiver.receiverName)) {
      newestByName.set(receiver.receiverName, receiver.createdAt);
    }
  }

  const names = [...newestByName.keys()].sort();
  // spotlightLayout puts each name in its own cell of a grid with this many columns and rows.
  const columns = Math.max(1, Math.ceil(Math.sqrt(names.length)));
  const rows = Math.max(1, Math.ceil(names.length / columns));

  const nodes = spotlightLayout(names, layoutSeed).map(({ name, x, y }) => {
    const receivedAt = isoTime(newestByName.get(name) ?? "");
    return {
      name,
      receivedAt,
      receivedAtText: receivedAt === "" ? "" : formatKudoTime(new Date(receivedAt)),
      left: rounded(x * 100),
      top: rounded(y * 100),
      shiftX: offsetInCell(x, columns),
      shiftY: offsetInCell(y, rows),
    };
  });

  return { columns, rows, nodes };
}
