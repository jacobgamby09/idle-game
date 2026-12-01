// Mounts: en sjælden mob i banen, ét pr. world. Det fanges med ét slag, og hver ny fangst løfter dets level.
// World 1's mount er til farming: kortere tur mellem fjender, Charge på det første slag i hver kamp og lidt Damage og Health.
// Bosserne skal kunne slås uden mount. The Warden giver worldens mount, første gang den falder.
// Man ejer et mount i fællesskab, men kun én helt rider det ad gangen, og det kan flyttes frit mellem heltene.
// Tallene ligger i MOUNTS i data.ts.
import { RUNS, MOUNTS, MOUNT_CHANCE, SHOP, WORLDS, mobDef, type MountCurve, type MountDef } from './data';
import { lureChance } from './perks';
import type { GameState, Hero } from './state';

const BY = new Map(MOUNTS.map(m => [m.id, m]));
/** Worldens mount pr. zone og pr. warden. */
const ZONE_MOUNT = new Map<string, MountDef>(), WARDEN_MOUNT = new Map<string, MountDef>();
for (const w of WORLDS) {
  const m = MOUNTS.find(x => x.world === w.id);
  if (!m) continue;
  for (const z of w.zones) ZONE_MOUNT.set(z.id, m);
  WARDEN_MOUNT.set(w.warden.id, m);
}

/** Et mount i banen har et fjende-id med dette foran, fx "mount:stag". */
export const MOUNT_PREFIX = 'mount:';
export const isMountEnemy = (enemyId: string): boolean => enemyId.startsWith(MOUNT_PREFIX);
export const mountEnemyId = (mountId: string): string => MOUNT_PREFIX + mountId;

export function mountDef(id: string): MountDef {
  const d = BY.get(id.startsWith(MOUNT_PREFIX) ? id.slice(MOUNT_PREFIX.length) : id);
  if (!d) throw new Error('Unknown mount: ' + id);
  return d;
}

export const mountLevel = (s: GameState, id: string): number => s.mounts[id] ?? 0;
/** Mounts viser sig i menuen, når det første er fundet. */
export const mountsUnlocked = (s: GameState): boolean => MOUNTS.some(m => mountLevel(s, m.id) > 0);

const at = (c: MountCurve, level: number): number => (level > 0 ? c.base + c.step * (level - 1) : 0);
/** Hvad et mount giver på et bestemt level. Level 0 giver ingenting. */
export function mountEffect(d: MountDef, level: number): { walk: number; charge: number; power: number } {
  return { walk: at(d.walk, level), charge: level > 0 ? at(d.charge, level) : 1, power: at(d.power, level) };
}

/** Det mount, helten rider, med dets level. null for en helt til fods. */
export function heroMount(s: GameState, h: Hero): { def: MountDef; level: number } | null {
  // 20-mobs runs: mounts er sat på pause. Et mount fra et ældre gem bliver liggende, men ingen rider det, og det giver intet.
  if (RUNS.on || !h.mount) return null;
  const level = mountLevel(s, h.mount);
  return level > 0 ? { def: mountDef(h.mount), level } : null;
}
/** Helten, der rider et mount, eller null. */
export const rider = (s: GameState, mountId: string): Hero | null => s.heroes.find(h => h.mount === mountId) ?? null;

const effect = (s: GameState, h: Hero) => {
  const m = heroMount(s, h);
  return m ? mountEffect(m.def, m.level) : null;
};
/** Hvad heltens tur mellem to fjender ganges med. */
export const mountWalkMult = (s: GameState, h: Hero): number => 1 - (effect(s, h)?.walk ?? 0);
/** Hvad heltens første slag i hver kamp ganges med. */
export const mountCharge = (s: GameState, h: Hero): number => effect(s, h)?.charge ?? 1;
/** Tillæg til heltens Damage og Health. */
export const mountPower = (s: GameState, h: Hero): number => effect(s, h)?.power ?? 0;

/** Om helten kan sætte sig op på et mount nu. Hverken helten eller den, der rider det, må være midt i et bossforsøg. */
export const canRide = (s: GameState, h: Hero, mountId: string): boolean =>
  mountLevel(s, mountId) > 0 && h.mount !== mountId && h.fight.mode === 'farm' && (rider(s, mountId)?.fight.mode ?? 'farm') === 'farm';

/** Flytter et mount til en helt. Red helten et andet, får den forrige rytter det, så de to bytter. */
export function ride(s: GameState, h: Hero, mountId: string): boolean {
  if (!canRide(s, h, mountId)) return false;
  const prev = rider(s, mountId), before = [h, prev].map(x => (x ? mountWalkMult(s, x) : 1));
  if (prev) prev.mount = h.mount;
  h.mount = mountId;
  // En tur, der er i gang, følger den nye fart, så helten ikke står stille eller springer frem.
  [h, prev].forEach((x, i) => {
    if (x && x.fight.phase === 'walk') x.fight.timer *= mountWalkMult(s, x) / before[i]!;
  });
  return true;
}

/** Et mount, ingen rider, går til den første helt til fods, så et mount aldrig står ubrugt, mens en helt går. */
export function seatMounts(s: GameState): void {
  for (const d of MOUNTS) {
    if (mountLevel(s, d.id) <= 0 || rider(s, d.id)) continue;
    const h = s.heroes.find(x => !x.mount);
    if (h) h.mount = d.id;
  }
}

/** Chancen kan skrues på af simulatoren og af tests. */
export const mountTuning = { chance: MOUNT_CHANCE };
const TRACKER = SHOP.find(d => d.id === 'tracker')?.step ?? 0;
/** Chancen for, at det næste møde er et mount. Tracker i shoppen og Lure fra Bounties hæver den. */
export const mountChance = (s: GameState): number =>
  (mountTuning.chance <= 0 ? 0 : Math.min(1, mountTuning.chance + TRACKER * s.shop.tracker + lureChance(s)));

/** Det mount, der kan dukke op, når helten farmer denne mob: worldens mount, så længe det kan stige i level. */
export function mountFor(s: GameState, mobId: string): MountDef | null {
  const m = ZONE_MOUNT.get(mobDef(mobId).zone);
  return m && mountLevel(s, m.id) < m.maxLevel ? m : null;
}
/** Det mount, en warden giver, første gang den falder. */
export const wardenMount = (bossId: string): MountDef | null => WARDEN_MOUNT.get(bossId) ?? null;

/**
 * Giver et mount (første gang) eller løfter dets level. Returnerer det nye level, eller 0, hvis det allerede er på maks.
 * Et nyt mount går til helten, der fandt det, hvis den er til fods, og ellers til den første helt uden mount.
 */
export function gainMount(s: GameState, id: string, finder?: Hero): number {
  const d = mountDef(id), level = mountLevel(s, d.id);
  if (level >= d.maxLevel) return 0;
  s.mounts[d.id] = level + 1;
  if (!level) {
    if (finder && !finder.mount) finder.mount = d.id;
    seatMounts(s);
  }
  return level + 1;
}
