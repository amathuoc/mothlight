// Seeded randomness: the sector, its names and every roll the game makes come from one stream,
// so a seed always rebuilds the same expanse and the same discoveries.

/** mulberry32: small, fast, good enough for a game, and identical on every browser. */
export function createRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + (hi - lo) * next(),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (p) => next() < p,
    shuffle(list) {
      for (let i = list.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    },
  };
}

/** A seed from a string (the URL's ?seed=), so names and numbers both work. */
export function seedFrom(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Smooth 2D value noise for planet surfaces and nebulae, built from a seeded lattice. */
export function createNoise(rng) {
  const size = 256;
  const values = new Float32Array(size * size);
  for (let i = 0; i < values.length; i += 1) values[i] = rng.next();
  const at = (x, y) => values[((y & (size - 1)) * size) + (x & (size - 1))];
  const smooth = (t) => t * t * (3 - 2 * t);
  const sample = (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const tx = smooth(x - xi);
    const ty = smooth(y - yi);
    const top = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * tx;
    const bottom = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * tx;
    return top + (bottom - top) * ty;
  };
  return {
    sample,
    fbm(x, y, octaves = 4) {
      let sum = 0;
      let amp = 0.5;
      let freq = 1;
      for (let o = 0; o < octaves; o += 1) {
        sum += amp * sample(x * freq, y * freq);
        freq *= 2;
        amp *= 0.5;
      }
      return sum;
    },
  };
}
