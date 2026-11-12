import Decimal from 'break_eternity.js';
import { MAX_TIER, MOBS, SHOP, SLOTS, TRAITS, type ShopId, type SlotId, type TraitId } from './data';

// Hele spillets tilstand. Kernen kender ikke til DOM'en, så den kan køre i både browser og Node.
// Gold er Decimal, fordi den kan vokse sig stor. Kamptal er almindelige tal indtil videre.
// XP, guld og loot tæller med det samme. Der er ingen taske og ingen Collect.

/** Et item, fx "weapon:2" for Weapon T2. */
export type ItemKey = `${SlotId}:${number}`;
export const itemKey = (slot: SlotId, tier: number): ItemKey => `${slot}:${tier}`;
export function parseItem(key: ItemKey): { slot: SlotId; tier: number } {
  const [slot, tier] = key.split(':');
  return { slot: slot as SlotId, tier: Number(tier) };
}

export interface Enemy {
  /** Mob- eller boss-id. */
  id: string;
  hp: number;
  maxHp: number;
  /** Angrebsbjælken, 0 til 1. */
  atk: number;
  /** Sekunder, kampen har varet. Driver Enrage. */
  t: number;
}

export interface Fight {
  /** 'farm' kæmper mod heltens valgte mob, 'boss' er et bossforsøg. */
  mode: 'farm' | 'boss';
  boss: string | null;
  phase: 'walk' | 'fight' | 'dead';
  /** Nedtælling for 'walk' og 'dead'. */
  timer: number;
  hp: number;
  /** Heltens angrebsbjælke, 0 til 1. */
  atk: number;
  enemy: Enemy | null;
}

export interface Ascension {
  /** Antal gange helten har ascended. */
  count: number;
  /** Essence, der kan bruges på traits. */
  essence: number;
  /** Essence optjent i alt. Giver heltens XP-boost, også når den er brugt. */
  earned: number;
  /** Antal upgrades pr. trait. */
  traits: Record<TraitId, number>;
}

export interface Hero {
  id: string;
  name: string;
  level: number;
  /** XP mod næste level. */
  xp: number;
  ascension: Ascension;
  /** Mob-id, helten farmer. */
  target: string;
  fight: Fight;
}

export interface GearTrack {
  /** Højeste tier, man nogensinde har haft. Den gælder for alle helte og kan ikke gå tabt. */
  best: number;
  /** Antal pr. tier. Indeks 0 bruges ikke. */
  stash: number[];
}

export interface Lifetime {
  kills: number;
  deaths: number;
  drops: number;
  bossAttempts: number;
  /** Gold tjent i alt. Låser Gold-shoppen op. */
  gold: number;
  /** Det højeste level, en helt har nået. Låser mekanikker op (fx ascension) og falder ikke igen ved en ascension. */
  maxLevel: number;
}

/** Tællere til mastery. De ligger for sig, så de kan overleve en prestige. */
export interface MasteryCounts {
  /** Kills pr. mob-id, talt for altid. */
  kills: Record<string, number>;
  /** Hvor mange gange hver boss er slået. */
  bosses: Record<string, number>;
  merges: number;
  ascensions: number;
}

export interface GameState {
  version: 1;
  /** Simuleret tid i sekunder. */
  time: number;
  /** RNG-seed. Fremskrives af rand(). */
  seed: number;
  gold: Decimal;
  heroes: Hero[];
  gear: Record<SlotId, GearTrack>;
  /** Kills pr. mob-id. Driver bossernes indgangskrav. */
  kills: Record<string, number>;
  /** Klarede bosser og wardens (id → true). */
  defeated: Record<string, true>;
  /** Levels pr. upgrade i Gold-shoppen. Nulstilles ved prestige. */
  shop: Record<ShopId, number>;
  mastery: MasteryCounts;
  lifetime: Lifetime;
}

export function newHero(id: string, name: string, target = MOBS[0]!.id): Hero {
  return {
    id, name,
    level: 1, xp: 0,
    ascension: { count: 0, essence: 0, earned: 0, traits: Object.fromEntries(TRAITS.map(t => [t.id, 0])) as Record<TraitId, number> },
    target,
    // hp sættes til max-liv ved første tick.
    fight: { mode: 'farm', boss: null, phase: 'walk', timer: 0, hp: Infinity, atk: 0, enemy: null },
  };
}

export function newGame(seed = 1): GameState {
  const gear = {} as Record<SlotId, GearTrack>;
  for (const s of SLOTS) gear[s.id] = { best: 0, stash: new Array<number>(MAX_TIER + 1).fill(0) };
  return {
    version: 1,
    time: 0,
    seed,
    gold: new Decimal(0),
    heroes: [newHero('hero-1', 'Aric')],
    gear,
    kills: Object.fromEntries(MOBS.map(m => [m.id, 0])),
    defeated: {},
    shop: Object.fromEntries(SHOP.map(d => [d.id, 0])) as Record<ShopId, number>,
    mastery: { kills: {}, bosses: {}, merges: 0, ascensions: 0 },
    lifetime: { kills: 0, deaths: 0, drops: 0, bossAttempts: 0, gold: 0, maxLevel: 1 },
  };
}
