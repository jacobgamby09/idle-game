// Endless Dungeon: et forsøg, ikke et sted at farme. Én helt sendes ind på det næste Floor, og rekorden (det højeste Floor, der er klaret)
// er fælles for kontoen. Rekorden er målestokken for, hvor langt man er, og bestemte Floors åbner spillets systemer (DUNGEON_UNLOCKS i data.ts).
// Kampen er den samme som i zonerne (combat.ts): gear, level, skills, ascension, mastery, shoppen og mountet tæller alle.
// Et Floor er en mini-dungeon (siden 26. nov. 2026): 10 kampe på ét liv, 9 rum og en Floor Guardian, uden heling imellem og med en kort, fast tur mellem rummene.
// Et forsøg er ét Floor: det slutter med en sejr, når Guardianen falder, og helten går tilbage til sin mob. Kun hele Floors tæller,
// men det bedste rum på det næste Floor huskes (DungeonState.best). Helten bruger sit eget opsæt af abilities i dungeonen (Hero.dungeonAbilities).
// Et Floor giver kun Gold og XP første gang, det klares, og tæller ikke som et kill, så zonerne er stadig stedet, man farmer.
// Spillet starter i dungeonen: et nyt spil sender helten ind på Floor 1, den falder til dets Guardian, og så lander den på sin mob (se startOpening).
// Den gamle model (100 enkeltkampe med en vogter på hvert 10.) ligger bag kontakten DUNGEON.floors.on, som simulatoren kan slukke (--blocks).
import { loadout, windHeal } from './ability';
import { attemptStart, endAttempt, enemyStats, estimate, soak } from './combat';
import { ABILITY, DEPTHS, LOOP2, DUNGEON, DUNGEON_UNLOCKS, OLD_UNLOCK_FLOORS, enrageMult, floorAnchor, floorDef, floorEnemyId, floorRooms, resetFloors, roomKey, unlockFloor, type DungeonUnlock, type DungeonUnlockId, type FloorDef, type FloorReward } from './data';
import { addHero, heroStats } from './hero';
import { isMountEnemy } from './mount';
import { walkHeal, walkTime } from './shop';
import type { GameEvent } from './combat';
import type { GameState, Hero } from './state';

/** Det Floor, et forsøg starter på: det næste efter rekorden. (I den gamle model: det første efter den seneste vogter, der er klaret.) */
export const dungeonStart = (s: GameState): number =>
  DUNGEON.floors.on ? s.dungeon.record + 1 : Math.floor(s.dungeon.record / DUNGEON.guardEvery) * DUNGEON.guardEvery + 1;

/**
 * Tænder eller slukker Floor-modellen (DUNGEON.floors i data.ts): et Floor er 10 kampe på ét liv, og et forsøg er ét Floor.
 * De Floors, der åbner noget, flytter med. Spillet har den tændt: simulatoren kan slukke den for at måle mod den gamle model (--blocks).
 */
export function setFloorModel(on: boolean): void {
  DUNGEON.floors.on = on;
  for (const u of DUNGEON_UNLOCKS) (u as { floor: number }).floor = on ? DUNGEON.floors.unlocks[u.id] : OLD_UNLOCK_FLOORS[u.id];
  resetFloors();
}
/**
 * Tænder eller slukker enkelt-bosserne (DUNGEON.floors.solo i data.ts): et Floor er én boss-kamp uden rum foran.
 * Spillet har dem slukket indtil videre: simulatoren tænder dem for at måle (--bosses, runde 1 af planen fra 27. nov. 2026).
 */
export function setSoloModel(on: boolean): void {
  DUNGEON.floors.solo.on = on;
  resetFloors();
}
/** Det Floor, en rekord i den gamle model (100 enkeltkampe) svarer til: det højeste Floor, hvis Guardian lå på eller under det gamle floor. */
export function floorFromOld(old: number): number {
  let n = 0;
  while (n < 400 && floorAnchor(n + 1) <= old) n++;
  return n;
}
/** Hvor mange belønnings-kister Floors til og med `record` har givet. De må ligge over lagerets loft. */
export const rewardChests = (record: number): number =>
  Object.entries(DUNGEON.floors.rewards).filter(([n, rw]) => Number(n) <= record && rw.chest !== undefined).length;
/** Det, man skal vide om et Floor, før man går ind: rummene, temaet (fjenden i rummene), Guardianen, engangsbelønningen og det, Floor'et åbner. */
export interface FloorInfo { floor: number; rooms: number; theme: FloorDef; guard: FloorDef; reward: FloorReward | undefined; unlock: DungeonUnlock | undefined }
export function floorInfo(floor: number): FloorInfo {
  const rooms = floorRooms(floor);
  return {
    floor, rooms, theme: floorDef(roomKey(floor, 1)), guard: floorDef(roomKey(floor, rooms)),
    reward: DUNGEON.floors.rewards[floor], unlock: DUNGEON_UNLOCKS.find(u => u.floor === floor),
  };
}
/** Helten, der er i dungeonen lige nu. Kun én ad gangen. */
export const dungeonRunner = (s: GameState): Hero | undefined => s.heroes.find(h => h.fight.mode === 'dungeon' && !h.fight.delve);
/** Det floor, helten startede sit forsøg på. */
export const attemptFrom = (h: Hero): number => attemptStart.get(h.id) ?? h.fight.floor;

/** Om et floors mærke er nået. */
export const dungeonUnlocked = (s: GameState, id: DungeonUnlockId): boolean => s.dungeon.record >= unlockFloor(id);
/** Det næste floor, der åbner noget, eller undefined, når alle mærker er nået. */
export const nextUnlock = (s: GameState): DungeonUnlock | undefined => DUNGEON_UNLOCKS.find(u => u.floor > s.dungeon.record);

/** Om Hero 2 har sluttet sig til: dens floor er klaret. */
// I Core Loop 2.0 kommer Hero 2, når den første Mine Boss er faldet.
export const heroRecruited = (s: GameState): boolean => (LOOP2.on ? !!s.defeated[DEPTHS[0]!.boss.id] : dungeonUnlocked(s, 'hero'));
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
  // I Core Loop 2.0 er The Spire væk som mode.
  if (LOOP2.on || f.mode !== 'farm' || f.phase === 'dead' || dungeonRunner(s)) return false;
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
  f.room = 1;
  f.hp = heroStats(s, h).maxHp;
  f.enemy = null;
  f.next = null;
  f.atk = 0;
  f.phase = 'walk';
  f.timer = DUNGEON.floors.on ? DUNGEON.floors.walk : walkTime(s, h);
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
  // I Floor-modellen tæller kun et helt Floor, og mærket kræver en margin, så et READY sjældent fejler.
  if (DUNGEON.floors.on) return floorClear(s, h, from).left >= (DUNGEON.floors.solo.on ? DUNGEON.floors.solo.margin : DUNGEON.floors.margin) ? from : from - 1;
  const hs = heroStats(s, h), heal = hs.maxHp * walkHeal(s) * DUNGEON.rest;
  // Second Wind giver liv én gang pr. blok: når helten kommer under grænsen, eller midt i den kamp, der ellers ville fælde den.
  const ab = loadout(s, h, 'dungeon'), windAmt = ab?.wind ? hs.maxHp * windHeal(ab.wind) * (1 + hs.ap) : 0;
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
/**
 * Floor-modellen: hvordan helten står til at klare et Floor, regnet uden tilfældighed. `rooms` er de rum, den klarer (alle, når Floor'et falder),
 * og `left` er andelen af dens liv, der er tilbage bagefter (negativ, når den falder undervejs: jo lavere, jo længere fra).
 * Second Wind giver liv én gang pr. Floor.
 */
export function floorClear(s: GameState, h: Hero, floor = dungeonStart(s)): { rooms: number; left: number } {
  return runClear(s, h, Array.from({ length: floorRooms(floor) }, (_, i) => floorEnemyId(roomKey(floor, i + 1))));
}
/**
 * Det samme regnestykke for en række kampe på ét liv (et Floor, eller et run i en Zone Dungeon): den sidste fjende er bossen.
 * `rooms` er de kampe, helten klarer, og `left` er andelen af dens liv bagefter.
 */
export function runClear(s: GameState, h: Hero, ids: string[]): { rooms: number; left: number } {
  const hs = heroStats(s, h), n = ids.length;
  // Rummene er korte kampe, hvor det afgørende er, om et almindeligt slag fælder fjenden. Et gennemsnitsslag med crit regnet ind
  // tror for tit, at det gør (især mod Armor), og helt uden crit er skønnet for mørkt. Midt imellem ramte udfaldet i en prøve på Floor 20
  // (26. nov. 2026), så et rum regnes begge veje, og skaden er gennemsnittet. Guardianen er en lang kamp, hvor crit jævner sig ud.
  const plain = hs.critChance > 0 ? { ...hs, critChance: 0 } : null;
  const ab = loadout(s, h, 'dungeon'), windAmt = ab?.wind ? hs.maxHp * windHeal(ab.wind) * (1 + hs.ap) : 0;
  /** Skaden i én kamp, når fjendens sidste slag ikke falder, fordi helten slår først, hvis de to angrebsbjælker fyldes samtidig. */
  const takenBy = (id: string, d: { speed: number; dmg: number; enrage: boolean }, as: typeof hs): number => {
    const e = estimate(s, h, id, as), blows = e.timeToKill * d.speed;
    let taken = e.damageTaken;
    if (Number.isFinite(taken) && blows >= 1 && Math.abs(blows - Math.round(blows)) < 1e-6) taken -= soak(d.dmg * (d.enrage ? enrageMult(Math.round(blows) / d.speed) : 1), hs.block);
    return taken;
  };
  let hp = hs.maxHp, wind = windAmt > 0;
  for (let r = 1; r <= n; r++) {
    const id = ids[r - 1]!, d = enemyStats(id);
    let taken = takenBy(id, d, hs);
    if (plain && r < n) taken = (taken + takenBy(id, d, plain)) / 2;
    if (!(taken < hp)) {
      if (!wind || !(taken < hp + windAmt)) return { rooms: r - 1, left: Number.isFinite(taken) ? (hp + (wind ? windAmt : 0) - taken) / hs.maxHp - (n - r) : -(n - r + 1) };
      wind = false;
      hp += windAmt;
    } else if (wind && hp - taken < hs.maxHp * ABILITY.wind.below) {
      wind = false;
      hp += windAmt;
    }
    hp = Math.min(hs.maxHp, hp - taken);
  }
  return { rooms: n, left: hp / hs.maxHp };
}

/** Om en helt står til at slå rekorden, hvis den går ind nu. */
export const dungeonReady = (s: GameState): boolean => s.heroes.some(h => canEnterDungeon(s, h) && dungeonReach(s, h) > s.dungeon.record);

/**
 * Åbningen: et nyt spil starter i dungeonen. Helten klarer de første rum på Floor 1 og falder til dets Guardian,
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
