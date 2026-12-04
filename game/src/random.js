// A small deterministic random source (mulberry32). Every random draw the
// game makes comes from an instance of this, seeded at world creation, so a
// fixed seed always builds the same VESKA-9 and the same screenshots.

/** Make a generator that yields numbers in [0, 1) from a 32-bit seed. */
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A value in [min, max) from a generator. */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** A coin flip from a generator. */
export function coin(rng) {
  return rng() > 0.5;
}
