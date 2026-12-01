// Ascension: helten har ét level med et synligt loft (levelCap i data.ts). Ved loftet stiger den ikke mere, og så kan den ascende:
// den starter forfra på level 1, får sine skill points tilbage, loftet stiger, og den får én stjerne at sætte i en skill (skills.ts).
// Ascensionen er heltens egen og et tal, ikke en valuta: hver ascension ganger heltens Damage og Health og lægger til dens XP,
// og bestemte ascensions (breakpoints) åbner nye skills for den.
// Zoner, bosser, gear og de andre helte røres ikke. Account prestige nulstiller det hele senere.
import { ASCENSION, BOSSES, LOOP2, RUNS, ZONES, levelCap, mobDef, unlockFloor, zoneDef } from './data';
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
// 20-mobs runs: Ascension er sat på pause. Heltens level har intet loft, og alle skills er åbne fra start.
export const ascensionUnlocked = (s: GameState): boolean => !RUNS.on &&
  (LOOP2.on ? !!s.defeated[BOSSES[0]!.id] : s.dungeon.record >= unlockFloor('ascension')) || s.heroes.some(h => h.ascensions > 0);

/** Om helten står på sit loft for level. Så stiger den ikke mere, og XP går tabt, til den ascender. */
export const atCap = (h: Hero): boolean => h.level >= levelCap(h.ascensions);
/** Ascensions, der venter: én, når helten står på loftet, ellers ingen. */
export const ascensionPending = (h: Hero): number => (atCap(h) ? 1 : 0);

/** En helt kan ascende, når den står på sit loft og ikke er midt i et bossforsøg eller i dungeonen. */
export const canAscend = (h: Hero): boolean => !RUNS.on && h.fight.mode === 'farm' && atCap(h);

/** Hvad al XP ganges med efter et antal ascensions. */
export const xpBoostAt = (ascension: number): number => 1 + ASCENSION.xp * ascension;
export const xpBoost = (h: Hero): number => xpBoostAt(h.ascensions);
/** Hvad Damage og Health ganges med efter et antal ascensions, fx ×2,01 efter 5. */
export const ascensionPowerAt = (ascension: number): number => ASCENSION.power ** ascension;
export const ascensionPower = (h: Hero): number => ascensionPowerAt(h.ascensions);

/** Den første mob i den world, helten står i. Dér starter helten forfra, så den ikke står på en mob, den ikke kan klare på level 1. */
export function homeMob(h: Hero): string {
  const world = zoneDef(mobDef(h.target).zone).world;
  return (ZONES.find(z => z.world === world) ?? ZONES[0]!).mobs[0]!.id;
}

/** Ascender helten: level og points nulstilles, loftet stiger, og den får én stjerne at sætte. Returnerer false, hvis det ikke kunne lade sig gøre. */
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
  // Trofæet tæller alle heltes ascensions sammen, for mastery er fælles.
  addMastery(s, 'ascension:count', ev, gained);
  return true;
}
