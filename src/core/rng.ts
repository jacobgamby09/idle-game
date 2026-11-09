// Deterministisk tilfældighed (mulberry32). Seed'et ligger i tilstanden, så simuleringer og tests kan gentages.
export interface Seeded {
  seed: number;
}

/** Et tal i [0, 1). Fremskriver seed'et. */
export function rand(s: Seeded): number {
  let t = (s.seed = (s.seed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Et tal i [a, b). */
export function randRange(s: Seeded, a: number, b: number): number {
  return a + rand(s) * (b - a);
}
