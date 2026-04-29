/** sfc32 — fast, seedable, deterministic PRNG. Same seed = same level always. */
export function sfc32(seed) {
  let a = seed ^ 0xDEADBEEF;
  let b = seed ^ 0xCAFEBABE;
  let c = seed ^ 0xFEEDFACE;
  let d = seed ^ 0xBAADCAFE;
  // warm up
  for (let i = 0; i < 20; i++) tick();
  return tick;

  function tick() {
    a |= 0; b |= 0; c |= 0; d |= 0;
    const t = (a + b | 0) + d | 0;
    d = d + 1 | 0;
    a = b ^ b >>> 9;
    b = c + (c << 3) | 0;
    c = (c << 21 | c >>> 11);
    c = c + t | 0;
    return (t >>> 0) / 4294967296;
  }
}
