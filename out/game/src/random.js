// Seeded RNG — every random-looking thing in the race (crowd speckles,
// palm placement, smoke jitter) comes from a seed, so a shot renders the
// same way twice. Cover-freeze depends on this being deterministic.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickSeeded(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
