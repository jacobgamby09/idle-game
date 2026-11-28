// Zone Dungeons (Jacobs plan 27. nov. 2026, runde 2: kun i simulatoren, `ZD.on` er slukket i spillet). Tre Dungeons i World 1, én pr. zone:
// Sunken Crypt (Meadow), Hollow Grove (Forest) og Wyrm's Vault (Caves). En Dungeon åbner, når zonens boss falder.
// Et run er fem svære rum og en Dungeon Boss på ét liv, uden heling imellem og med Second Wind én gang. Helten bruger sit dungeon-opsæt af abilities,
// det samme som i Endless Dungeon. Et run koster en Key, men Key'en bruges kun ved sejr. Keys dropper i zonerne, når den første Dungeon er åben.
// Hver Dungeon har tre Tiers: sejre på et Tier åbner det næste (ZD.runs), og én sejr åbner Auto-Repeat for det Tier.
// Auto-Repeat er en stående ordre på helten (Hero.auto): den går ind, hver gang der er en Key, også mens man er væk, og ordren stopper, hvis den dør derinde.
// Lootet og selve kampen ligger i combat.ts (startDelve, delveWin, endDelve), tallene i ZD, ZDUNGEONS og RELICS i data.ts, og Relics' virkning i relics.ts.
import { endDelve, startDelve } from './combat';
import { ZD, ZDUNGEONS, resetZd, zdDef, zdEnemyId, type ZdId } from './data';
import { runClear } from './dungeon';
import { isMountEnemy } from './mount';
import { walkTime } from './shop';
import type { GameEvent } from './combat';
import type { GameState, Hero } from './state';

/** Tænder eller slukker Zone Dungeons. Spillet har dem slukket indtil videre: simulatoren tænder dem (--dungeons). */
export function setZoneDungeons(on: boolean): void {
  ZD.on = on;
  resetZd();
}

/** Om en Dungeon er åben: zonens boss er faldet. */
export const zdOpen = (s: GameState, id: ZdId): boolean => ZD.on && !!s.defeated[zdDef(id).opens];
/** Om der er en Dungeon åben (så dropper Keys i zonerne). */
export const zdAnyOpen = (s: GameState): boolean => ZDUNGEONS.some(d => zdOpen(s, d.id));
/** Sejre på et Tier. */
export const zdWins = (s: GameState, id: ZdId, tier: number): number => s.zd.wins[id]?.[tier - 1] ?? 0;
/** Om et Tier er åbent: Tier 1 åbner med Dungeonen, og derfra åbner sejre på Tier'et under det næste. */
export function tierOpen(s: GameState, id: ZdId, tier: number): boolean {
  if (!zdOpen(s, id) || tier < 1 || tier > zdDef(id).tiers.length) return false;
  return tier === 1 || zdWins(s, id, tier - 1) >= (ZD.runs[tier - 2] ?? Infinity);
}
/** Det højeste Tier, der er åbent i en Dungeon (0, når den er lukket). */
export function topTier(s: GameState, id: ZdId): number {
  let t = 0;
  while (tierOpen(s, id, t + 1)) t++;
  return t;
}
/** Om Auto-Repeat er åben for et Tier: det er klaret mindst én gang. */
export const autoOpen = (s: GameState, id: ZdId, tier: number): boolean => tierOpen(s, id, tier) && zdWins(s, id, tier) >= 1;

/** Fjenderne i et run, rum for rum, med bossen sidst. */
export const zdRooms = (id: ZdId, tier: number): string[] => Array.from({ length: ZD.rooms + 1 }, (_, i) => zdEnemyId(id, tier, i + 1));
/** Hvordan helten står til at klare et run, regnet uden tilfældighed: de rum, den klarer, og andelen af dens liv bagefter (negativ, når den falder). */
export const zdClear = (s: GameState, h: Hero, id: ZdId, tier: number): { rooms: number; left: number } => runClear(s, h, zdRooms(id, tier));

/** Om en helt kan gå ind nu: Tier'et er åbent, den farmer og er i live, der er intet mount i banen, og der er en Key, som ingen anden helt er på vej til at bruge. */
export function canEnterDelve(s: GameState, h: Hero, id: ZdId, tier: number): boolean {
  const f = h.fight;
  if (!tierOpen(s, id, tier) || f.mode !== 'farm' || f.phase === 'dead') return false;
  if ((f.next && isMountEnemy(f.next)) || (f.enemy && isMountEnemy(f.enemy.id))) return false;
  return s.zd.keys > s.heroes.filter(x => x.fight.delve).length;
}
/** Starter et run. */
export const enterDelve = (s: GameState, h: Hero, id: ZdId, tier: number): boolean => canEnterDelve(s, h, id, tier) && startDelve(s, h, id, tier);

/** Sætter eller fjerner heltens stående ordre. Den kan kun sættes på et Tier, der er klaret én gang. */
export function setAuto(s: GameState, h: Hero, to: { id: ZdId; tier: number } | null): boolean {
  if (to && !autoOpen(s, to.id, to.tier)) return false;
  h.auto = to;
  return true;
}

/** Trækker helten ud af et run. Ingen Key er brugt, og helten går tilbage til sin mob. Den stående ordre stopper, som ved død. */
export function leaveDelve(s: GameState, h: Hero, ev?: GameEvent[]): boolean {
  const f = h.fight;
  if (!f.delve) return false;
  endDelve(s, h, ev);
  f.mode = 'farm';
  f.enemy = null;
  f.next = null;
  f.atk = 0;
  f.phase = 'walk';
  f.timer = walkTime(s, h);
  return true;
}
