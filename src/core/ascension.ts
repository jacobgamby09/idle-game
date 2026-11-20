// Ascension: en helt starter forfra på level 1 og får sine skill points tilbage, og heltens ascension stiger med én.
// Ascensionen er heltens egen og et tal, ikke en valuta: hvert trin ganger heltens XP og lægger til dens Damage og Health,
// og bestemte trin (breakpoints) åbner nye skills for den. Kravet vokser for hver gang, så det kræver mere og mere XP at ascende.
// Zoner, bosser, gear og de andre helte røres ikke. Account prestige nulstiller det hele senere.
import { ASCENSION, ASCENSION_UNLOCK_LEVEL, ZONES, ascendLevel, mobDef, zoneDef } from './data';
import { isChestEnemy } from './chest';
import type { GameEvent } from './combat';
import { addMastery } from './mastery';
import { isMountEnemy } from './mount';
import { walkTime } from './shop';
import { autoFill } from './skills';
import { emptyPoints, type GameState, type Hero } from './state';

/**
 * Om ascension er låst op: en helt har nået det level, den første ascension kræver.
 * Når den først er låst op, bliver den ved med at være det, også når helten starter forfra på level 1.
 */
export const ascensionUnlocked = (s: GameState): boolean =>
  s.lifetime.maxLevel >= ASCENSION_UNLOCK_LEVEL || s.heroes.some(h => h.ascensions > 0 || h.level >= ASCENSION_UNLOCK_LEVEL);

/** Det level, helten skal nå for at ascende nu. Det vokser for hver af heltens ascensions. */
export const ascendReq = (h: Hero): number => ascendLevel(h.ascensions);

/** En helt kan ascende, når den har nået sit krav og ikke er midt i et bossforsøg. */
export const canAscend = (h: Hero): boolean => h.level >= ascendReq(h) && h.fight.mode !== 'boss';

/** Hvad al XP ganges med på et bestemt trin af ascensionen. */
export const xpBoostAt = (ascension: number): number => ASCENSION.xpMult ** ascension;
export const xpBoost = (h: Hero): number => xpBoostAt(h.ascensions);
/** Tillægget til Damage og Health på et bestemt trin, fx 0,15 på trin 5. */
export const ascensionPowerAt = (ascension: number): number => ASCENSION.power * ascension;
export const ascensionPower = (h: Hero): number => ascensionPowerAt(h.ascensions);

/** Den første mob i den world, helten står i. Dér starter helten forfra, så den ikke står på en mob, den ikke kan klare på level 1. */
export function homeMob(h: Hero): string {
  const world = zoneDef(mobDef(h.target).zone).world;
  return (ZONES.find(z => z.world === world) ?? ZONES[0]!).mobs[0]!.id;
}

/** Ascender helten. Returnerer false, hvis det ikke kunne lade sig gøre. */
export function ascend(s: GameState, h: Hero, ev?: GameEvent[]): boolean {
  if (!canAscend(h)) return false;
  const b = h.build, f = h.fight;
  h.ascensions++;
  // Rækkefølgen gemmes, så Repeat last build kan sætte de samme points igen. Første gang slås den til af sig selv.
  b.last = b.order;
  b.queue = b.last.slice();
  b.order = [];
  b.points = emptyPoints();
  if (h.ascensions === 1) b.repeat = true;
  h.level = 1;
  h.xp = 0;
  h.target = homeMob(h);
  // Et mount eller en kiste i banen går ikke tabt: det bliver stående som det næste møde.
  const special = f.enemy && (isMountEnemy(f.enemy.id) || isChestEnemy(f.enemy.id)) ? f.enemy.id : f.next;
  // Helten går frem mod en ny fjende med fuldt liv (hp sættes til max ved næste tick).
  h.fight = { mode: 'farm', boss: null, phase: 'walk', timer: walkTime(s, h), hp: Infinity, atk: 0, enemy: null, next: special };
  // Points fra Head start sættes med det samme, hvis Repeat last build er slået til.
  autoFill(h);
  // Trofæet tæller alle heltes ascensions sammen, for mastery er fælles.
  addMastery(s, 'ascension:count', ev);
  return true;
}
