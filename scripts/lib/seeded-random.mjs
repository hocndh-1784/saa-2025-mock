/**
 * Mulberry32: a small deterministic generator. The same seed always yields the
 * same sequence, which is what keeps two database resets identical.
 *
 * @param {number} seed
 * @returns {() => number} next value in [0, 1)
 */
export function createSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * @template T
 * @param {() => number} nextRandom
 * @param {readonly T[]} items
 * @returns {T}
 */
export function pickFrom(nextRandom, items) {
  return items[Math.floor(nextRandom() * items.length)];
}
