// The Chest & Shards, Fase 1 (Jacobs plan med Gemini, 25. nov. 2026; målt som en model i simulatoren, før det blev bygget).
// En kiste kommer på en fælles timer og dukker op i banen hos en helt i en zone. Ét slag lægger den på lageret,
// og dens rarity (Normal til Mythic) rulles i samme øjeblik. Den åbnes ikke af sig selv: spilleren sætter Shards i kistens slots
// og åbner den på skærmen Chests. Er lageret fuldt, giver kisten kun et dryp af Chest XP, så et fuldt lager er grunden til at kigge forbi.
// Chest Level (fra Chest XP) giver flere slots, et større lager og bedre chance for de sjældne kister. Tallene ligger i CHEST i data.ts.
import { abilitiesUnlocked, gainScrolls } from './ability';
import { atCap, xpBoost } from './ascension';
import type { GameEvent } from './combat';
import { CHEST, LOOP2, RARITIES, SHARDS, SHOP, ZONES, mobDef, xpMult, type MobDef, type RareKind, type ShardId, type SlotId } from './data';
import { addItems } from './gear';
import { gainXp } from './hero';
import { masteryBonus } from './mastery';
import { rand } from './rng';
import { chestSpeed } from './relics';
import { goldMult, shardMult, stashSlots, studyMult } from './shop';
import { autoFill } from './skills';
import type { GameState, Hero } from './state';
import { openMobs } from './zones';

const step = (id: string): number => SHOP.find(d => d.id === id)?.step ?? 0;
const sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0);

/** Kisten i banen er et møde som et mount: et fjende-id, der står stille og tager ét slag. */
export const CHEST_PREFIX = 'chest:';
export const CHEST_ENEMY = CHEST_PREFIX + 'chest';
export const isChestEnemy = (enemyId: string): boolean => enemyId.startsWith(CHEST_PREFIX);

/** En kontakt til simulatoren og tests, som kan slukke kisterne (--nochest). */
export const chestTuning = { on: true };

// ---------- lager, level og chancer ----------
/** Kister fundet i alt under dette system (også dem, der ikke var plads til). */
export const chestsFound = (s: GameState): number => sum(s.chests.gotBy);
/** Skærmen Chests åbner, når den første kiste er fundet. */
export const chestsUnlocked = (s: GameState): boolean => chestsFound(s) > 0;
/** Kister på lageret lige nu. */
export const chestsStored = (s: GameState): number => sum(s.chests.stock);
/** Lagerets pladser på et Chest Level. */
export const chestCapAt = (level: number): number => CHEST.cap + CHEST.capPer * (level - 1);
export const chestCap = (s: GameState): number => chestCapAt(s.chests.level) + stashSlots(s);
/** Hvor mange af kistens slots der er åbne på et Chest Level. */
export const chestSlotsAt = (level: number): number => CHEST.slots.filter(l => level >= l).length;
export const chestSlots = (s: GameState): number => chestSlotsAt(s.chests.level);
/** Chest XP fra dette level til det næste. */
export const chestXpNeed = (level: number): number => Math.round(CHEST.xpBase * Math.pow(CHEST.xpGrow, level - 1));
/** Sekunder mellem to kister. Scout i shoppen gør tiden kortere. */
export const chestEvery = (s: GameState): number => Math.max(CHEST.minEvery, CHEST.every - step('scout') * s.shop.scout);
/** Hvad Gold i kister ganges med. Haul i shoppen hæver det. */
export const chestGoldMult = (s: GameState): number => 1 + step('haul') * s.shop.haul;

/** Chancen for hver rarity (Normal til Mythic), når en kiste findes. Chest Level flytter den mod de sjældne. */
export function rarityOdds(level: number): number[] {
  const rare = CHEST.odds.map((p, i) => Math.min(CHEST.oddsMax[i]!, p + CHEST.oddsPer[i]! * (level - 1)));
  return [1 - sum(rare), ...rare];
}
function rollRarity(s: GameState): number {
  const odds = rarityOdds(s.chests.level);
  let r = rand(s);
  // De sjældne først, så en høj terning aldrig bliver til en Mythic ved en afrunding.
  for (let i = odds.length - 1; i > 0; i--) {
    if (r < odds[i]!) return i;
    r -= odds[i]!;
  }
  return 0;
}

/** Lægger Chest XP til og løfter Chest Level. Returnerer antallet af levels, det gav. */
function gainChestXp(s: GameState, n: number): number {
  const c = s.chests;
  let levels = 0;
  c.xp += n;
  for (let need = chestXpNeed(c.level); c.xp >= need; need = chestXpNeed(c.level)) {
    c.xp -= need;
    c.level++;
    levels++;
  }
  return levels;
}

// ---------- kisten i banen ----------
/** Timeren går hele tiden, også under 0, mens kisten venter på en helt i en zone. */
export function tickChests(s: GameState, dt: number): void {
  // I Core Loop 2.0 er der ingen timer: kisten er en chance pr. møde (chestChance).
  if (chestTuning.on && !LOOP2.on) s.chests.timer -= dt * chestSpeed(s);
}
/** Om der står en kiste i en bane (eller er på vej ind). Der er højst én ad gangen. */
export const chestInLane = (s: GameState): boolean => s.heroes.some(h => h.fight.next === CHEST_ENEMY || h.fight.enemy?.id === CHEST_ENEMY);
/**
 * Core Loop 2.0: chancen for, at det næste møde i en zone er en kiste. Scout i shoppen lægger til, og Grove Dew ganger den op,
 * så kisterne følger tempoet: Stride, mount og to helte i zonerne giver flere.
 */
export const chestChance = (s: GameState): number =>
  chestTuning.on && LOOP2.on ? (LOOP2.chest.chance + step('scout') * s.shop.scout) * chestSpeed(s) : 0;
/** Core Loop 2.0: den allerførste kiste kommer med sikkerhed efter de første kills, så systemet viser sig tidligt. */
export const firstChestDue = (s: GameState): boolean =>
  chestTuning.on && LOOP2.on && !chestsUnlocked(s) && s.lifetime.kills >= LOOP2.chest.first;
/** Om den næste helt, der går mod et møde i en zone, møder en kiste. Der er højst én kiste i banerne ad gangen. */
export const chestDue = (s: GameState): boolean => chestTuning.on && !LOOP2.on && s.chests.timer <= 0 && !chestInLane(s);

/**
 * Helten har slået kisten op i banen: dens rarity rulles nu, og den lægges på lageret.
 * Er lageret fuldt, giver den kun et dryp af Chest XP. Timeren først startes forfra her, så en kiste i banen ikke går tabt, hvis spillet lukkes.
 */
export function collectChest(s: GameState, h: Hero, ev?: GameEvent[]): void {
  const c = s.chests, first = !chestsUnlocked(s);
  c.timer = Math.max(0, c.timer + chestEvery(s));
  const rarity = rollRarity(s);
  c.gotBy[rarity]!++;
  s.lifetime.chests++;
  const stored = chestsStored(s) < chestCap(s);
  if (stored) c.stock[rarity]!++;
  else { c.over++; gainChestXp(s, CHEST.xp * CHEST.drip); }
  if (first) startPack(s);
  const e: GameEvent & { t: 'chest' } = { t: 'chest', hero: h.id, rarity, stored };
  if (first) e.first = true;
  ev?.push(e);
  if (first) ev?.push({ t: 'unlock', feature: 'chests' });
}
/** Den allerførste kiste har en startpakke med og åbner skærmen (og Treasure i shoppen). */
function startPack(s: GameState): void {
  const c = s.chests;
  for (const d of SHARDS) findShard(s, d.id, CHEST.start[d.id] ?? 0);
  if (!s.heroes.some(x => x.id === c.hero)) c.hero = s.heroes[0]!.id;
}

/** En kiste som belønning (fx fra et Floor i dungeonen): den lægges på lageret med sin rarity, også når lageret er fuldt. */
export function grantChest(s: GameState, rarity: number, ev?: GameEvent[]): void {
  // Er det den allerførste kiste (før timeren har givet en), har den startpakken med og åbner skærmen.
  const first = !chestsUnlocked(s);
  s.chests.stock[rarity]!++;
  s.chests.gotBy[rarity]!++;
  s.lifetime.chests++;
  if (first) { startPack(s); ev?.push({ t: 'unlock', feature: 'chests' }); }
}

// ---------- Shards ----------
/** Lægger Shards på lageret og tæller dem som fundet. */
export function findShard(s: GameState, id: ShardId, n = 1): void {
  if (!(n > 0)) return;
  s.chests.shards[id] += n;
  s.chests.found[id] += n;
}
/** Shards fundet i alt, på tværs af slags. */
export const shardsFound = (s: GameState): number => sum(SHARDS.map(d => s.chests.found[d.id]));

/**
 * Shards fra et kill. De falder først, når den første kiste er fundet, så intet samler sig, før spilleren har set systemet.
 * Alle mobs kan give Chest XP og Gold Shards (en Golden Mob oftere), mobs uden for den første zone Hero XP Shards, og Elites Scroll, Gear og Echo Shards.
 */
export function shardDrops(s: GameState, h: Hero, m: MobDef, rare: RareKind | undefined, ev?: GameEvent[]): void {
  if (!chestTuning.on || !chestsUnlocked(s)) return;
  const R = CHEST.rate, more = shardMult(s);
  const roll = (id: ShardId, chance: number): void => {
    if (!(rand(s) < chance * more)) return;
    findShard(s, id);
    ev?.push({ t: 'shard', hero: h.id, id });
  };
  roll('cxp', R.cxp);
  roll('gold', rare === 'golden' ? R.golden : R.gold);
  if (m.zone !== ZONES[0]!.id) roll('hero', R.hero);
  if (rare === 'elite') {
    roll('scroll', R.scroll);
    roll('gear', R.gear);
    roll('echo', R.echo);
  }
}
/** Faste Shards: fra en vogter i dungeonen og fra en boss, første gang de falder. */
export function grantShards(s: GameState, pack: Partial<Record<ShardId, number>>): void {
  for (const d of SHARDS) findShard(s, d.id, pack[d.id] ?? 0);
}

/** Helten, Gear Shards og Hero XP Shards følger. */
export const chestHero = (s: GameState): Hero => s.heroes.find(h => h.id === s.chests.hero) ?? s.heroes[0]!;
export function setChestHero(s: GameState, heroId: string): boolean {
  if (!s.heroes.some(h => h.id === heroId)) return false;
  s.chests.hero = heroId;
  return true;
}

/** Det slot (0 og op), en Shard sidder i hos en rarity, eller -1. Kun åbne slots tæller. */
export function shardSlot(s: GameState, rarity: number, id: ShardId): number {
  const at = s.chests.load[rarity]?.indexOf(id) ?? -1;
  return at >= 0 && at < chestSlots(s) ? at : -1;
}
/**
 * Sætter en Shard i et af en raritys slots: det første ledige, eller det, der er valgt. Sidder den der allerede, flytter den.
 * Returnerer false, når alle slots er fyldt, og intet slot er valgt.
 */
export function equipShard(s: GameState, rarity: number, id: ShardId, slot?: number): boolean {
  const load = s.chests.load[rarity], n = chestSlots(s);
  if (!load || !(s.chests.found[id] > 0)) return false;
  const to = slot ?? load.slice(0, n).findIndex(x => !x);
  if (to < 0 || to >= n) return false;
  const cur = load.indexOf(id);
  if (cur >= 0) load[cur] = null;
  load[to] = id;
  return true;
}
export function unequipShard(s: GameState, rarity: number, id: ShardId): boolean {
  const load = s.chests.load[rarity], at = load?.indexOf(id) ?? -1;
  if (!load || at < 0) return false;
  load[at] = null;
  return true;
}

/**
 * Om en Shard kan bruges lige nu. En Hero XP Shard bruges ikke, mens helten står på sit loft for level (XP'en ville gå tabt),
 * og en Scroll Shard ikke, før Abilities er åbne. Så bliver den siddende i sit slot til næste kiste.
 */
export function shardUsable(s: GameState, id: ShardId): boolean {
  if (!(s.chests.shards[id] > 0)) return false;
  if (id === 'hero') return !atCap(chestHero(s));
  if (id === 'scroll') return abilitiesUnlocked(s);
  return true;
}

// ---------- åbningen ----------
/** Det, én åbning af en kiste giver. Et Echo giver det hele én gang til. */
export interface ChestLoot {
  gold: number;
  cxp: number;
  scrolls: number;
  /** Gear fra en Gear Shard: antal, og hvilket item. */
  items: number;
  slot?: SlotId;
  tier?: number;
  /** XP fra en Hero XP Shard, og helten, der fik den. */
  xp: number;
  hero?: string;
}
export interface ChestOpening {
  /** Den rarity, kisten lå på lageret med, og den, den åbnede som (ét trin højere efter et Upgrade). */
  from: number;
  rarity: number;
  /** De Shards, der blev brugt. */
  used: ShardId[];
  /** Én pr. åbning: den første, og én for hvert Echo. */
  pops: ChestLoot[];
  /** Chest Level før og efter. */
  level: { from: number; to: number };
}

/** Gold for ét kill på den bedste åbne mob, med alt det, der ganger Gold i en kiste. Kistens Gold måles i sådanne kills. */
export const chestGoldUnit = (s: GameState): number =>
  Math.max(...openMobs(s).map(m => m.gold)) * (1 + masteryBonus(s).gold) * goldMult(s) * chestGoldMult(s);
/** XP for ét kill på heltens mob, med reglen for XP efter level og heltens ascension. Hero XP Shards måles i sådanne kills. */
const heroXpUnit = (s: GameState, h: Hero): number => {
  const m = mobDef(h.target);
  return m.xp * xpMult(h.level, m.level) * xpBoost(h) * (1 + masteryBonus(s).xp) * studyMult(s);
};
/** Hvor mange items en Gear Shard giver i en kiste med denne faktor. */
const gearCount = (mult: number): number => Math.max(1, Math.round(CHEST.gear * mult));
const scrollCount = (mult: number): number => Math.round(CHEST.scrolls * mult);

/** Det, en kiste giver uden Shards i en rarity: Gold og Chest XP. */
export const chestBase = (s: GameState, rarity: number): { gold: number; cxp: number } => {
  const m = RARITIES[rarity]!.mult;
  return { gold: chestGoldUnit(s) * CHEST.gold * m, cxp: CHEST.xp * m };
};
/** Det, en Shard lægger til i en kiste af en rarity lige nu, som et tal (Echo: chancen for en genåbning). Til visning. */
export function shardValue(s: GameState, id: ShardId, rarity: number): number {
  const m = RARITIES[rarity]!.mult;
  switch (id) {
    case 'cxp': return CHEST.xp * m * (CHEST.xpShard - 1);
    case 'gold': return chestGoldUnit(s) * CHEST.goldShard * m;
    case 'scroll': return scrollCount(m);
    case 'gear': return gearCount(m);
    case 'hero': return heroXpUnit(s, chestHero(s)) * CHEST.heroXp * m;
    case 'echo': return CHEST.echo;
  }
}

/**
 * Åbner én kiste af en rarity fra lageret. Hvert åbent slot bruger én Shard, kistens rarity ganger alt,
 * et Upgrade kan rykke den ét trin op, lige før den åbner, og et Echo åbner den igen uden nye Shards.
 * Alt afgøres og gives med det samme. Resultatet fortæller, hvad der skete, så skærmen kan vise det.
 */
export function openChest(s: GameState, from: number, ev?: GameEvent[]): ChestOpening | null {
  const c = s.chests;
  if (!(c.stock[from]! > 0)) return null;
  c.stock[from]!--;
  c.opened++;
  // Shards: én fra hvert slot, der har en, som kan bruges.
  const used: ShardId[] = [];
  for (const id of c.load[from]!.slice(0, chestSlots(s))) {
    if (!id || !shardUsable(s, id)) continue;
    c.shards[id]--;
    used.push(id);
  }
  const has = (id: ShardId): boolean => used.includes(id);
  let rarity = from;
  if (rarity < RARITIES.length - 1 && rand(s) < CHEST.upgrade) rarity++;
  const m = RARITIES[rarity]!.mult, h = chestHero(s), level = c.level;
  const pops: ChestLoot[] = [];
  for (let k = 0; k < CHEST.echoMax; k++) {
    const loot: ChestLoot = { gold: chestGoldUnit(s) * (CHEST.gold + (has('gold') ? CHEST.goldShard : 0)) * m, cxp: CHEST.xp * m * (has('cxp') ? CHEST.xpShard : 1), scrolls: 0, items: 0, xp: 0 };
    s.gold = s.gold.add(loot.gold);
    s.lifetime.gold += loot.gold;
    s.lifetime.chestGold += loot.gold;
    gainChestXp(s, loot.cxp);
    if (has('scroll')) loot.scrolls = gainScrolls(s, scrollCount(m), 'chest');
    if (has('gear')) {
      // Droppet fra den mob, helten står på, så valget af mob efter slot stadig gælder.
      const d = mobDef(h.target).drop, before = s.gear[d.slot].best;
      loot.items = gearCount(m); loot.slot = d.slot; loot.tier = d.tier;
      addItems(s, d.slot, d.tier, loot.items);
      s.lifetime.drops += loot.items;
      if (s.gear[d.slot].best > before) ev?.push({ t: 'newTier', slot: d.slot, tier: d.tier });
    }
    if (has('hero') && !atCap(h)) {
      loot.xp = heroXpUnit(s, h) * CHEST.heroXp * m; loot.hero = h.id;
      const levels = gainXp(h, loot.xp);
      s.lifetime.levels += levels;
      if (levels > 0) autoFill(h);
      for (let i = levels - 1; i >= 0; i--) ev?.push({ t: 'levelUp', hero: h.id, level: h.level - i });
      if (h.level > s.lifetime.maxLevel) s.lifetime.maxLevel = h.level;
    }
    pops.push(loot);
    if (!(has('echo') && rand(s) < CHEST.echo)) break;
  }
  return { from, rarity, used, pops, level: { from: level, to: c.level } };
}

/** Åbner alle kister af en rarity. Shards bruges, så længe der er nogen. */
export function openAllChests(s: GameState, rarity: number, ev?: GameEvent[]): ChestOpening[] {
  const list: ChestOpening[] = [];
  for (let o = openChest(s, rarity, ev); o; o = openChest(s, rarity, ev)) list.push(o);
  return list;
}
