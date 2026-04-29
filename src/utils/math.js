export const lerp    = (a, b, t) => a + (b - a) * t;
export const clamp   = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const randRange = (rng, lo, hi) => lo + rng() * (hi - lo);
export const randInt   = (rng, lo, hi) => Math.floor(randRange(rng, lo, hi + 1));
export const randChoice = (rng, arr) => arr[Math.floor(rng() * arr.length)];

export function aabbOverlap(a, b) {
  return a.minX < b.maxX && a.maxX > b.minX &&
         a.minZ < b.maxZ && a.maxZ > b.minZ;
}

/** Push a point out of an AABB. Returns mutated point. */
export function resolveAABB(pos, c, radius = 0.45) {
  const ex = { minX: c.minX - radius, maxX: c.maxX + radius,
               minZ: c.minZ - radius, maxZ: c.maxZ + radius };
  if (pos.x < ex.minX || pos.x > ex.maxX ||
      pos.z < ex.minZ || pos.z > ex.maxZ) return pos;

  const dL = pos.x - ex.minX;
  const dR = ex.maxX - pos.x;
  const dF = pos.z - ex.minZ;
  const dB = ex.maxZ - pos.z;
  const m  = Math.min(dL, dR, dF, dB);
  if (m === dL) pos.x = ex.minX;
  else if (m === dR) pos.x = ex.maxX;
  else if (m === dF) pos.z = ex.minZ;
  else pos.z = ex.maxZ;
  return pos;
}
