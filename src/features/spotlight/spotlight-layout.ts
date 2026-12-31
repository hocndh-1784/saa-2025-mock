// Both coordinates lie between 0 and 1, inclusive.
export type SpotlightNode = { name: string; x: number; y: number };

const cellMargin = 0.1;

// mulberry32: the same seed always gives the same sequence of numbers in [0, 1).
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffledCells(count: number, random: () => number): number[] {
  const cells = Array.from({ length: count }, (_, index) => index);
  for (let last = cells.length - 1; last > 0; last -= 1) {
    const pick = Math.floor(random() * (last + 1));
    [cells[last], cells[pick]] = [cells[pick], cells[last]];
  }
  return cells;
}

export function spotlightLayout(names: readonly string[], seed: number): SpotlightNode[] {
  const distinctNames = [...new Set(names)];
  if (distinctNames.length === 0) {
    return [];
  }

  const columns = Math.ceil(Math.sqrt(distinctNames.length));
  const rows = Math.ceil(distinctNames.length / columns);
  const random = seededRandom(seed);
  const cells = shuffledCells(columns * rows, random);
  const offsetInCell = () => cellMargin + random() * (1 - 2 * cellMargin);

  return distinctNames.map((name, index) => {
    const column = cells[index] % columns;
    const row = Math.floor(cells[index] / columns);
    const x = (column + offsetInCell()) / columns;
    const y = (row + offsetInCell()) / rows;
    return { name, x, y };
  });
}
