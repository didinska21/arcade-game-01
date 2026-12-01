export function seededRandom(seed = 1741) {
  let state = Number(seed) >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function range(random, low, high) { return low + random() * (high - low); }
export function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
export function distanceSquared(a, b) { return (a.x - b.x) ** 2 + (a.y - b.y) ** 2; }
