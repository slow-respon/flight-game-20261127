// Seeded random numbers (mulberry32): the world is deterministic, so the same
// seed always grows the same volcano, terraces and clouds, and the screenshot
// scenes always stage the same frame.

export function createRandom(seed) {
  let state = seed >>> 0;
  return {
    /** Next float in [0, 1). */
    next() {
      state |= 0;
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** Next float in [min, max). */
    range(min, max) {
      return min + (max - min) * this.next();
    },
    /** Next integer in [min, max]. */
    int(min, max) {
      return Math.floor(this.range(min, max + 1));
    },
    /** Pick one element of an array. */
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
  };
}
