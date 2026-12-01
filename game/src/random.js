// Kebun Empat Musim — seeded random numbers. One job: deterministic
// randomness, so a screenshot seed always grows the same garden.

export function makeRng(seed) {
  let a = seed >>> 0;
  if (a === 0) a = 0x9e3779b9;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Whole number in [min, max] from a rng function.
export function intBetween(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

// Pick one element of an array with a rng function.
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
