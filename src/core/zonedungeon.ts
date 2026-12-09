// Zone Dungeons (Jacobs plan 27. nov. 2026, lagt om 28. nov.: ingen Tiers. Kun i simulatoren indtil videre: `ZD.on` er slukket i spillet).
// Tre hårde Dungeons i World 1, én pr. zone: Sunken Crypt (Meadow), Hollow Grove (Forest) og Wyrm's Vault (Caves). En Dungeon åbner, når zonens boss falder.
// Et run er fem svære rum og en Dungeon Boss på ét liv, uden heling imellem og med Second Wind én gang. Helten bruger sit dungeon-opsæt af abilities,
// det samme som i Endless Dungeon. Et run koster en Key, men Key'en bruges kun ved sejr. Keys er sjældne: de dropper i zonerne, når den første Dungeon er åben.
// Én sejr i en Dungeon åbner Auto-Repeat for den: en stående ordre på helten (Hero.auto), som går ind, hver gang der er en Key, også mens man er væk.
// Ordren stopper, hvis helten dør derinde. Hver Dungeon har tre unikke drops fra start: to Relics (fælles for kontoen, Lv 1 til 5) og en Keystone (1/1).
// En Keystone sidder i heltens ene Keystone-slot og har én helt ad gangen, som et mount. Slottet findes, når den første Keystone er fundet.
// Lootet og selve kampen ligger i combat.ts (startDelve, delveWin, endDelve), tallene i ZD, ZDUNGEONS, RELICS og KEYSTONES i data.ts, og Relics' virkning i relics.ts.
import { endDelve, startDelve } from './combat';
import { ATLAS, ATLAS_NODES, ZD, ZDUNGEONS, bossDef, mobDef, resetZd, zdDef, zdEnemyId, zdRoomCount, type KeystoneId, type ZdId } from './data';
import { runClear } from './dungeon';
import { leaveMine } from './mining';
import { isMountEnemy } from './mount';
import { zdOpenFor } from './relics';
import { walkTime } from './shop';
import type { GameEvent } from './combat';
import type { GameState, Hero } from './state';

/** Tænder eller slukker Zone Dungeons. Spillet har dem slukket indtil videre: simulatoren tænder dem (--dungeons). */
export function setZoneDungeons(on: boolean): void {
  ZD.on = on;
  resetZd();
}

/** Om en Dungeon er åben: zonens boss er faldet. */
export const zdOpen = (s: GameState, id: ZdId): boolean => zdOpenFor(s, zdDef(id));
/** Om et run i Dungeonen er gratis: intro-dungeonen koster aldrig en Key. */
export const zdFree = (id: ZdId): boolean => !!zdDef(id).free;
/** Sekunder, til Dungeonen kan køres igen (intro-dungeonen har en pause efter en sejr). 0, når den er klar. */
export const zdWait = (s: GameState, id: ZdId): number => Math.max(0, (s.zd.cool[id] ?? 0) - s.time);
/** Navnet på det, der åbner en Dungeon: zonens boss, eller (intro-dungeonen) den mob, der skal være åben. */
export function zdGateName(id: ZdId): string {
  // Atlas: en Dungeon åbnes af sin egen Landmark-node på kortet (den hedder som Dungeonen).
  if (ATLAS.on) return ATLAS_NODES.find(n => n.opens === id)?.name ?? zdDef(id).name;
  const d = zdDef(id);
  return d.opens ? bossDef(d.opens).name : d.mob ? mobDef(d.mob).name : '';
}
/** Om der er en Dungeon åben (så dropper Keys i zonerne). */
export const zdAnyOpen = (s: GameState): boolean => ZDUNGEONS.some(d => zdOpen(s, d.id));
/** Sejre i en Dungeon. */
export const zdWins = (s: GameState, id: ZdId): number => s.zd.wins[id] ?? 0;
/** Om Auto-Repeat er åben for en Dungeon: den er klaret mindst én gang. */
export const autoOpen = (s: GameState, id: ZdId): boolean => zdOpen(s, id) && zdWins(s, id) >= 1;

/** Fjenderne i et run, rum for rum, med bossen sidst. */
export const zdRooms = (id: ZdId): string[] => Array.from({ length: zdRoomCount(id) + 1 }, (_, i) => zdEnemyId(id, i + 1));
/** Hvordan helten står til at klare et run, regnet uden tilfældighed: de rum, den klarer, og andelen af dens liv bagefter (negativ, når den falder). */
export const zdClear = (s: GameState, h: Hero, id: ZdId): { rooms: number; left: number } => runClear(s, h, zdRooms(id));

/** Om helten hakker på årer i minen (ikke i et forsøg mod en Mine Boss) og altså kan sendes videre direkte derfra. */
const mining = (h: Hero): boolean => h.fight.mode === 'mine' && !h.fight.boss;
/**
 * Om en helt kan gå ind nu: Dungeonen er åben, helten farmer (eller hakker på årer i minen) og er i live, der er intet mount i banen, og der er en Key,
 * som ingen anden helt er på vej til at bruge. Kun et forsøg mod en Mine Boss, et bossforsøg og en anden Dungeon holder helten tilbage.
 */
export function canEnterDelve(s: GameState, h: Hero, id: ZdId): boolean {
  const f = h.fight;
  if (!zdOpen(s, id) || !(f.mode === 'farm' || mining(h)) || f.phase === 'dead') return false;
  if ((f.next && isMountEnemy(f.next)) || (f.enemy && isMountEnemy(f.enemy.id))) return false;
  if (zdFree(id)) return zdWait(s, id) <= 0;
  return s.zd.keys > s.heroes.filter(x => x.fight.delve && !zdFree(x.fight.delve)).length;
}
/** Starter et run. En helt i minen forlader den først (version 93: før skulle den kaldes tilbage), og går til sin node på kortet, når runnet er slut. */
export function enterDelve(s: GameState, h: Hero, id: ZdId): boolean {
  if (!canEnterDelve(s, h, id)) return false;
  if (mining(h)) leaveMine(s, h);
  return startDelve(s, h, id);
}

/** Sætter eller fjerner heltens stående ordre. Den kan kun sættes på en Dungeon, der er klaret én gang. */
export function setAuto(s: GameState, h: Hero, to: ZdId | null): boolean {
  if (to && !autoOpen(s, to)) return false;
  h.auto = to;
  return true;
}

/** Trækker helten ud af et run. Ingen Key er brugt, og helten går tilbage til sin mob. Den stående ordre stopper, som ved død. */
export function leaveDelve(s: GameState, h: Hero, ev?: GameEvent[]): boolean {
  const f = h.fight;
  if (!f.delve) return false;
  endDelve(s, h, ev);
  f.mode = 'farm';
  f.run = 0;
  f.enemy = null;
  f.next = null;
  f.atk = 0;
  f.phase = 'walk';
  f.timer = walkTime(s, h);
  return true;
}

/** Om heltene har et Keystone-slot: det findes, når den første Keystone er fundet. */
export const keystoneSlot = (s: GameState): boolean => Object.values(s.zd.keystones).some(Boolean);
/**
 * Sætter en Keystone i heltens slot, eller tømmer det (null). Den skal være fundet, og helten må ikke være midt i et bossforsøg eller en dungeon.
 * En Keystone har én helt ad gangen: sidder den hos en anden helt, bytter de to.
 */
export function equipKeystone(s: GameState, h: Hero, id: KeystoneId | null): boolean {
  if (h.fight.mode !== 'farm') return false;
  if (id === null) { h.keystone = null; return true; }
  if (!s.zd.keystones[id]) return false;
  const other = s.heroes.find(x => x !== h && x.keystone === id);
  if (other) {
    if (other.fight.mode !== 'farm') return false;
    other.keystone = h.keystone;
  }
  h.keystone = id;
  return true;
}
