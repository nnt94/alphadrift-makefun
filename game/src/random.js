// Alphadrift — random.js: a small seeded random source, so a screenshot
// scene (and a shared seed) always deals the same board.

/** Mulberry32: a tiny deterministic generator from a 32-bit seed. */
export function makeRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one item of `items` using `next` as the random source. */
export function pick(next, items) {
  return items[Math.floor(next() * items.length)];
}

/** An integer in [min, max] from `next`. */
export function intBetween(next, min, max) {
  return min + Math.floor(next() * (max - min + 1));
}
