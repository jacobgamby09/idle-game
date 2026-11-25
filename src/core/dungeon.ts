// Endless Dungeon: et forsøg, ikke et sted at farme. Én helt sendes ind og klatrer floor for floor, til den dør,
// og rekorden (det højeste floor, der er klaret) er fælles for kontoen. Rekorden er målestokken for, hvor langt man er,
// og bestemte floors åbner spillets systemer (DUNGEON_UNLOCKS i data.ts).
// Kampen er den samme som i zonerne (combat.ts): gear, level, skills, ascension, mastery, shoppen og mountet tæller alle.
// Én ting er anderledes: helten heler ikke mellem floors, så de ti floors mellem to vogtere skal klares på ét liv.
// Et forsøg starter efter den seneste vogter, der er klaret, med fuldt liv, og en vogter, der falder, heler helten helt.
// Et floor giver kun Gold og XP første gang, det klares, og tæller ikke som et kill, så zonerne er stadig stedet, man farmer.
// Spillet starter i dungeonen: et nyt spil sender helten ind, den dør på floor 2, og så lander den på sin mob (se startOpening).
import { loadout, windHeal } from './ability';
import { attemptStart, endAttempt, estimate, soak } from './combat';
import { ABILITY, DUNGEON, DUNGEON_UNLOCKS, enrageMult, floorDef, floorEnemyId, unlockFloor, type DungeonUnlock, type DungeonUnlockId } from './data';
import { addHero, heroStats } from './hero';
import { isMountEnemy } from './mount';
import { walkHeal, walkTime } from './shop';
import type { GameEvent } from './combat';
import type { GameState, Hero } from './state';

/** Det floor, et forsøg starter på: det første efter den seneste vogter, der er klaret. */
export const dungeonStart = (s: GameState): number => Math.floor(s.dungeon.record / DUNGEON.guardEvery) * DUNGEON.guardEvery + 1;
/** Helten, der er i dungeonen lige nu. Kun én ad gangen. */
export const dungeonRunner = (s: GameState): Hero | undefined => s.heroes.find(h => h.fight.mode === 'dungeon');
/** Det floor, helten startede sit forsøg på. */
export const attemptFrom = (h: Hero): number => attemptStart.get(h.id) ?? h.fight.floor;

/** Om et floors mærke er nået. */
export const dungeonUnlocked = (s: GameState, id: DungeonUnlockId): boolean => s.dungeon.record >= unlockFloor(id);
/** Det næste floor, der åbner noget, eller undefined, når alle mærker er nået. */
export const nextUnlock = (s: GameState): DungeonUnlock | undefined => DUNGEON_UNLOCKS.find(u => u.floor > s.dungeon.record);

/** Om Hero 2 har sluttet sig til: dens floor er klaret. */
export const heroRecruited = (s: GameState): boolean => dungeonUnlocked(s, 'hero');
/**
 * Hero 2 slutter sig til, når dens floor er klaret: på level 1 på worldens første mob, med det fælles gear.
 * Det sker i kampen, når floor'et falder. Her er det til indlæsning, så et gem med rekorden får helten. Returnerer helten, hvis den kom nu.
 */
export function syncRecruits(s: GameState): Hero | null {
  return heroRecruited(s) && s.heroes.length < 2 ? addHero(s) : null;
}

/** Om en helt kan gå ind nu: den farmer, er i live, har ikke et mount i banen, og ingen anden helt er derinde. */
export function canEnterDungeon(s: GameState, h: Hero): boolean {
  const f = h.fight;
  if (f.mode !== 'farm' || f.phase === 'dead' || dungeonRunner(s)) return false;
  // Et mount i banen skal fanges først, så det ikke går tabt.
  return !((f.next && isMountEnemy(f.next)) || (f.enemy && isMountEnemy(f.enemy.id)));
}

/** Starter et forsøg: helten går ind med fuldt liv på det første floor efter den seneste vogter. En kiste i banen går tabt. */
export function enterDungeon(s: GameState, h: Hero): boolean {
  if (!canEnterDungeon(s, h)) return false;
  const f = h.fight, from = dungeonStart(s);
  f.mode = 'dungeon';
  f.boss = null;
  f.floor = from;
  f.hp = heroStats(s, h).maxHp;
  f.enemy = null;
  f.next = null;
  f.atk = 0;
  f.phase = 'walk';
  f.timer = walkTime(s, h);
  attemptStart.set(h.id, from);
  s.dungeon.attempts++;
  return true;
}

/** Trækker helten ud af dungeonen, før den dør. Rekorden står, og helten går tilbage til sin mob. */
export function leaveDungeon(s: GameState, h: Hero, ev?: GameEvent[]): boolean {
  const f = h.fight;
  if (f.mode !== 'dungeon') return false;
  endAttempt(s, h, ev, true);
  f.mode = 'farm';
  f.enemy = null;
  f.next = null;
  f.atk = 0;
  f.phase = 'walk';
  f.timer = walkTime(s, h);
  return true;
}

/**
 * Hvor langt helten når i et forsøg, regnet uden tilfældighed: det sidste floor, den klarer, fra `from` med fuldt liv.
 * Bruges til mærket i menuen (helten er blevet stærk nok til at slå rekorden) og af simulatorens bot. Den rigtige kamp svinger lidt.
 */
export function dungeonReach(s: GameState, h: Hero, from = dungeonStart(s), max = 400): number {
  const hs = heroStats(s, h), heal = hs.maxHp * walkHeal(s) * DUNGEON.rest;
  // Second Wind giver liv én gang pr. blok: når helten kommer under grænsen, eller midt i den kamp, der ellers ville fælde den.
  const ab = loadout(s, h), windAmt = ab?.wind ? hs.maxHp * windHeal(ab.wind) : 0;
  let hp = hs.maxHp, f = from, wind = windAmt > 0;
  for (; f < from + max; f++) {
    const e = estimate(s, h, floorEnemyId(f), hs), d = floorDef(f);
    let taken = e.damageTaken;
    // Fyldes de to angrebsbjælker samtidig, slår helten først, så fjendens sidste slag aldrig falder. estimate() tæller det med.
    const blows = e.timeToKill * d.speed;
    if (Number.isFinite(taken) && blows >= 1 && Math.abs(blows - Math.round(blows)) < 1e-6) taken -= soak(d.dmg * (d.enrage ? enrageMult(Math.round(blows) / d.speed) : 1), hs.block);
    if (!(taken < hp)) {
      if (!wind || !(taken < hp + windAmt)) break;
      wind = false;
      hp += windAmt;
    } else if (wind && hp - taken < hs.maxHp * ABILITY.wind.below) {
      wind = false;
      hp += windAmt;
    }
    hp = Math.min(hs.maxHp, hp - taken + heal + (d.guard ? hs.maxHp * DUNGEON.guardHeal : 0));
    if (d.guard) wind = windAmt > 0;
  }
  return f - 1;
}
/** Om en helt står til at slå rekorden, hvis den går ind nu. */
export const dungeonReady = (s: GameState): boolean => s.heroes.some(h => canEnterDungeon(s, h) && dungeonReach(s, h) > s.dungeon.record);

/**
 * Åbningen: et nyt spil starter i dungeonen. Helten vinder lige akkurat floor 1 og dør på floor 2,
 * og når spilleren har set beskeden, lander helten på sin mob (endOpening). Kaldes af UI'et, når `seen` er false.
 */
export function startOpening(s: GameState): boolean {
  const h = s.heroes[0];
  if (s.dungeon.seen || !h) return false;
  if (h.fight.mode === 'dungeon') return true;
  h.fight.phase = 'walk';
  h.fight.mode = 'farm';
  h.fight.enemy = null;
  h.fight.next = null;
  return enterDungeon(s, h);
}

/** Åbningen er set: helten står op med fuldt liv og går mod sin mob uden at vente. */
export function endOpening(s: GameState): void {
  s.dungeon.seen = true;
  for (const h of s.heroes) {
    const f = h.fight;
    if (f.mode === 'dungeon') endAttempt(s, h);
    if (f.mode !== 'dungeon' && f.phase !== 'dead') continue;
    h.fight = { mode: 'farm', boss: null, floor: 0, phase: 'walk', timer: walkTime(s, h), hp: Infinity, atk: 0, enemy: null, next: null };
  }
}
