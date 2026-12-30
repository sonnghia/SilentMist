// Deterministic PRNG (Mulberry32) for Silent Mist procedural generation

export class SeededRandom {
  constructor(seed = 1337) {
    let h = 2166136261 >>> 0;
    if (typeof seed === 'string') {
      for (let i = 0; i < seed.length; i++) {
        h ^= seed.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
    } else {
      const n = (Number(seed) || 1337) >>> 0;
      h = (n ^ 0x9e3779b9) >>> 0;
    }
    this._state = h || 0x6d2b79f5;
  }

  /** Returns a deterministic float in [0, 1). */
  next() {
    let t = (this._state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Returns a deterministic float in [min, max). */
  range(min, max) {
    return min + this.next() * (max - min);
  }

  /** Returns a deterministic integer in [min, max] inclusive. */
  int(min, max) {
    const lo = Math.ceil(Math.min(min, max));
    const hi = Math.floor(Math.max(min, max));
    return lo + Math.floor(this.next() * (hi - lo + 1));
  }

  /** Returns a random element from arr, or undefined if empty. */
  pick(arr) {
    if (!arr || arr.length === 0) return undefined;
    return arr[Math.floor(this.next() * arr.length)];
  }

  /** Returns a new shuffled shallow copy of arr without mutating the input. */
  shuffle(arr) {
    const copy = Array.isArray(arr) ? arr.slice() : [];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  /** Returns true with probability p in [0, 1]. */
  chance(p) {
    return this.next() < p;
  }
}
