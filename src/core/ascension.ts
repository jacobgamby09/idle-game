// Ascension: al XP, helten tjener, tæller også mod dens ascension level på en kurve, der aldrig nulstilles.
// Optjente levels venter, til helten ascender: så starter den forfra på level 1, får sine skill points tilbage, og alle levels, der venter, indløses.
// Ascensionen er heltens egen og et tal, ikke en valuta: hvert level ganger heltens Damage og Health og lægger til dens XP,
// og bestemte levels (breakpoints) åbner nye skills for den. Der er intet level-krav, og det koster ikke noget at vente.
// Zoner, bosser, gear og de andre helte røres ikke. Account prestige nulstiller det hele senere.
import { ASCENSION, ZONES, mobDef, unlockFloor, zoneDef } from './data';
import { isChestEnemy } from './chest';
import type { GameEvent } from './combat';
import { addMastery } from './mastery';
import { isMountEnemy } from './mount';
import { walkTime } from './shop';
import { autoFill } from './skills';
import { emptyPoints, type GameState, type Hero } from './state';

/**
 * Om ascension er låst op: dens floor i dungeonen er klaret. Floorets styrke er sat, så det nås lige før det første ascension level er optjent.
 * Når den først er låst op, bliver den ved med at være det, også når helten starter forfra på level 1.
 */
export const ascensionUnlocked = (s: GameState): boolean =>
  s.dungeon.record >= unlockFloor('ascension') || s.heroes.some(h => h.ascensions > 0);

/** XP, ascension level `n` koster (1 er det første). */
export const ascensionCost = (n: number): number => ASCENSION.base * ASCENSION.growth ** (n - 1);
/** XP i alt for de første `n` ascension levels. */
export function ascensionTotal(n: number): number {
  let sum = 0;
  for (let i = 1; i <= n; i++) sum += ascensionCost(i);
  return sum;
}
/** Hvor mange ascension levels `xp` rækker til. */
export function ascensionEarned(xp: number): number {
  let n = 0;
  for (let sum = ascensionCost(1); sum <= xp; sum += ascensionCost(n + 1)) n++;
  return n;
}
/** Ascension levels, helten har optjent, men ikke indløst endnu. */
export const ascensionPending = (h: Hero): number => Math.max(0, ascensionEarned(h.ascXp) - h.ascensions);
/** Heltens vej mod det næste ascension level, den ikke har optjent endnu: XP inde i levellet, og hvad det koster. */
export function ascensionProgress(h: Hero): { level: number; have: number; need: number } {
  const earned = ascensionEarned(h.ascXp);
  return { level: earned + 1, have: h.ascXp - ascensionTotal(earned), need: ascensionCost(earned + 1) };
}

/** En helt kan ascende, når mindst ét ascension level venter, og den ikke er midt i et bossforsøg eller i dungeonen. */
export const canAscend = (h: Hero): boolean => h.fight.mode === 'farm' && ascensionPending(h) > 0;

/** Hvad al XP ganges med på et bestemt ascension level. */
export const xpBoostAt = (ascension: number): number => 1 + ASCENSION.xp * ascension;
export const xpBoost = (h: Hero): number => xpBoostAt(h.ascensions);
/** Hvad Damage og Health ganges med på et bestemt ascension level, fx 1,47 på level 5. */
export const ascensionPowerAt = (ascension: number): number => ASCENSION.power ** ascension;
export const ascensionPower = (h: Hero): number => ascensionPowerAt(h.ascensions);

/** Den første mob i den world, helten står i. Dér starter helten forfra, så den ikke står på en mob, den ikke kan klare på level 1. */
export function homeMob(h: Hero): string {
  const world = zoneDef(mobDef(h.target).zone).world;
  return (ZONES.find(z => z.world === world) ?? ZONES[0]!).mobs[0]!.id;
}

/** Ascender helten og indløser alle de ascension levels, der venter. Returnerer false, hvis det ikke kunne lade sig gøre. */
export function ascend(s: GameState, h: Hero, ev?: GameEvent[]): boolean {
  if (!canAscend(h)) return false;
  const b = h.build, f = h.fight, gained = ascensionPending(h), first = h.ascensions === 0;
  h.ascensions += gained;
  // Rækkefølgen gemmes, så Repeat last build kan sætte de samme points igen. Første gang slås den til af sig selv.
  b.last = b.order;
  b.queue = b.last.slice();
  b.order = [];
  b.points = emptyPoints();
  if (first) b.repeat = true;
  h.level = 1;
  h.xp = 0;
  h.target = homeMob(h);
  // Et mount eller en kiste i banen går ikke tabt: det bliver stående som det næste møde.
  const special = f.enemy && (isMountEnemy(f.enemy.id) || isChestEnemy(f.enemy.id)) ? f.enemy.id : f.next;
  // Helten går frem mod en ny fjende med fuldt liv (hp sættes til max ved næste tick).
  h.fight = { mode: 'farm', boss: null, floor: 0, phase: 'walk', timer: walkTime(s, h), hp: Infinity, atk: 0, enemy: null, next: special };
  // Points fra Head start sættes med det samme, hvis Repeat last build er slået til.
  autoFill(h);
  // Trofæet tæller alle heltes ascension levels sammen, for mastery er fælles.
  addMastery(s, 'ascension:count', ev, gained);
  return true;
}
