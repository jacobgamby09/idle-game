// Mining-tallene, The Forge og Gems (Core Loop 2.0, Jacobs plan 30. nov. 2026). Alt her er fælles for kontoen og regnes uden at kende kampen,
// så gear, helte og shoppen kan spørge uden at kende minen. Selve minen (årer, dybder og Mine Bosser) ligger i mining.ts, og tallene i data.ts
// (MINE, MINE_UPS, FORGE og GEMS). Intet af det virker, før LOOP2 er tændt og Mining er åben.
import { cardFx, shopLevel } from './cards';
import { CARDS, DEPTHS, FORGE, GEMS, LOOP2, MAX_TIER, MINE, MINE_UPS, RUNS, forgeOre, gemDef, mineUpDef, rollValue, shopStep, type GemId, type MineStat, type MineUpDef, type MineUpId, type SlotId } from './data';
import { rand } from './rng';
import type { Gem, GameState } from './state';

/** Om Mining er åben: intro-dungeonen er klaret første gang. */
export const mineOpen = (s: GameState): boolean => LOOP2.on && s.mine.open;

// ---------- kontoens Mining-tal ----------
/** Det samlede tillæg fra alle opgraderinger af én slags (Ore og Gold lagt sammen). Pickaxe Power ganges i stedet, se mineDamage. */
function added(s: GameState, stat: MineStat): number {
  let n = 0;
  for (const d of MINE_UPS) if (d.stat === stat) n += d.step * (s.mine.up[d.id] ?? 0);
  return n;
}
/** Total Ascensions: summen af alle heltes ascensions. Den giver hele kontoen styrke og Mining-skade (LOOP2.ta) og falder aldrig. */
export const totalAscensions = (s: GameState): number => s.heroes.reduce((n, h) => n + h.ascensions, 0);
/** Hvad Total Ascensions ganger alle heltes Damage og Health med. 1 uden Core Loop 2.0. */
export const accountPower = (s: GameState): number =>
  (RUNS.on ? 1 + RUNS.thl.power * accountLevels(s) : LOOP2.on ? 1 + LOOP2.ta.power * totalAscensions(s) : 1);
/** Total Hero Levels (20-mobs runs): summen af alle heltes levels. Den afløser Total Ascensions, mens Ascension er på pause. */
export const totalHeroLevels = (s: GameState): number => s.heroes.reduce((n, h) => n + h.level, 0);
/** Om kontoens bonus fra Total Hero Levels er åben: den kommer med Hero 2 (den første Mine Boss). */
export const accountOpen = (s: GameState): boolean => s.heroes.length > 1 || !!s.defeated[DEPTHS[0]!.boss.id];
/** De levels, kontoens bonus regnes af: 0, til den er åben. */
const accountLevels = (s: GameState): number => (accountOpen(s) ? totalHeroLevels(s) : 0);
/** Skade pr. hug: hvert level af Pickaxe Power ganger den, og Total Ascensions (eller Total Hero Levels) lægger til. */
export function mineDamage(s: GameState): number {
  let m = MINE.base.damage * (RUNS.on ? 1 + RUNS.thl.mining * accountLevels(s) : 1 + LOOP2.ta.mining * totalAscensions(s));
  for (const d of MINE_UPS) if (d.stat === 'power') m *= Math.pow(1 + d.step, s.mine.up[d.id] ?? 0);
  // Kort: Heavy Pick ganger skaden.
  return m * (1 + cardFx(s).mdmg);
}
/** Hug pr. sekund. */
export const mineSpeed = (s: GameState): number => (MINE.base.speed + added(s, 'speed')) * (1 + cardFx(s).swing);
/** Hvad en åres Ore ganges med. */
// Gold Shop 2.0: Ore Cart lægger til Ore Yield, og Vein Radar til chancen for Rich Veins og Geodes. Uden køb er tillæggene 0.
export const oreYield = (s: GameState): number => 1 + added(s, 'yield') + shopStep('cart') * shopLevel(s, 'cart') + cardFx(s).ore;
/** Chancen for, at den næste åre er en Rich Vein. */
export const richChance = (s: GameState): number => MINE.rich.chance + added(s, 'rich') + shopStep('radar') * shopLevel(s, 'radar') + cardFx(s).rich;
/** Chancen for, at den næste åre er en Crystal Geode. */
export const geodeChance = (s: GameState): number => (MINE.geode.chance + shopStep('radar') * RUNS.radarGeode * shopLevel(s, 'radar')) * (1 + cardFx(s).geode);
/** Sekunder mellem to årer. Miner's Stride gør turen kortere. */
export const mineWalkTime = (s: GameState): number =>
  (CARDS.on ? Math.max(CARDS.floor.veinWalk, MINE.walk - cardFx(s).veinWalk) : Math.max(0.1, MINE.walk - shopStep('mstride') * (s.shop.mstride ?? 0)));
/** Chancen for en Gem fra en almindelig åre. */
export const gemChance = (s: GameState): number => MINE.gem * (1 + added(s, 'gem')) * (1 + cardFx(s).gemFind);
/** Pickaxe Crit: chancen for et kritisk hug, og hvad det ganger med (faktoren vokser med opgraderingens level). */
export const mineCrit = (s: GameState): { chance: number; mult: number } =>
  ({ chance: Math.min(1, added(s, 'crit') + cardFx(s).pcrit), mult: MINE.crit.mult + MINE.crit.step * (s.mine.up.pcrit ?? 0) });
/** Double Ore: chancen for, at en åre giver dobbelt Ore. */
export const doubleOre = (s: GameState): number => Math.min(1, added(s, 'double') + cardFx(s).dblOre);
/** Barricade Breaker: hvad skaden ganges med mod årerne i en Mine Boss' barrikade. */
export const wallMult = (s: GameState): number => 1 + added(s, 'breaker') + cardFx(s).wall;
/** Gem Polish: gulvet under en Gems roll. Det gælder både nye fund og dem, man har. */
export const gemFloor = (s: GameState): number => Math.min(1, added(s, 'polish') + cardFx(s).gemFloor);
/** Skaden pr. hug i snit, med kritiske hug regnet ind. `wall` er mod en barrikade. */
export function mineHit(s: GameState, wall = false): number {
  const c = mineCrit(s);
  return mineDamage(s) * (1 + c.chance * (c.mult - 1)) * (wall ? wallMult(s) : 1);
}

// ---------- opgraderinger ----------
/** Prisen for det næste level: Ore (`ore` er 0 Copper, 1 Iron, 2 Deepstone) eller Gold (`ore` er -1). */
export const mineUpCost = (s: GameState, id: MineUpId): { ore: number; amount: number } => mineUpPrice(mineUpDef(id), s.mine.up[id] ?? 0);
/** Prisen for level n + 1 af en opgradering. Ore-priserne går i bånd: hvert bånd koster sin egen Ore og har sin egen faktor (MINE.bandCost). */
export function mineUpPrice(d: MineUpDef, n: number): { ore: number; amount: number } {
  if (d.pay === 'gold') {
    const late = d.late ?? d.growth;
    return { ore: -1, amount: Math.round(d.cost * Math.pow(d.growth, Math.min(n, 1)) * Math.pow(late, Math.max(0, n - 1))) };
  }
  const band = Math.floor(n / d.band!), i = n % d.band!;
  return { ore: band, amount: Math.round(d.cost * Math.pow(d.growth, i) * (MINE.bandCost[band] ?? Math.pow(d.bandGrowth ?? 1, band))) };
}
export const mineUpMaxed = (s: GameState, id: MineUpId): boolean => (s.mine.up[id] ?? 0) >= mineUpDef(id).max;
/** Et level, der koster en Ore fra en dybde, der ikke er åben endnu, kan ikke købes. */
export function canBuyMineUp(s: GameState, id: MineUpId): boolean {
  if (!mineOpen(s) || mineUpMaxed(s, id)) return false;
  // 20-mobs runs: Mining-sektionen i shoppen har sine egne fire upgrades, så dem, der kopierede Ore-opgraderingerne for Gold, kan ikke købes.
  if (RUNS.on && mineUpDef(id).pay === 'gold') return false;
  const c = mineUpCost(s, id);
  return c.ore < 0 ? s.gold.gte(c.amount) : c.ore < s.mine.depth && (s.mine.ores[c.ore] ?? 0) >= c.amount;
}
export function buyMineUp(s: GameState, id: MineUpId): boolean {
  if (!canBuyMineUp(s, id)) return false;
  const c = mineUpCost(s, id);
  if (c.ore < 0) s.gold = s.gold.sub(c.amount);
  else s.mine.ores[c.ore]! -= c.amount;
  s.mine.up[id] = (s.mine.up[id] ?? 0) + 1;
  return true;
}

// ---------- The Forge ----------
export const forgeLevel = (s: GameState, slot: SlotId): number => (LOOP2.on ? s.mine.forge[slot] ?? 0 : 0);
/** Hvad alt gear i slottet ganges med. */
export const forgeMult = (s: GameState, slot: SlotId): number => 1 + FORGE.step * forgeLevel(s, slot);
/** Den højeste tier, slottets gear kan merges til. Uden Core Loop 2.0 er der intet loft. */
export function mergeCap(s: GameState, slot: SlotId): number {
  if (!LOOP2.on) return MAX_TIER;
  const lv = forgeLevel(s, slot);
  let cap = FORGE.caps[0]![1];
  for (const [at, tier] of FORGE.caps) if (lv >= at) cap = tier;
  return cap;
}
/** Prisen for slottets næste Forge Level, eller null på loftet. */
export function forgeCost(s: GameState, slot: SlotId): { ore: number; amount: number; gold: number } | null {
  const lv = forgeLevel(s, slot);
  if (lv >= FORGE.max) return null;
  // Forge Craft (Gold Shop 2.0) gør Ore-prisen lavere.
  // Kort: Forge Craft tager en andel af Ore-prisen, og i decket også af Gold-prisen (med et loft, CARDS.cap.forge).
  const fx = cardFx(s);
  return { ore: forgeOre(lv + 1), amount: Math.ceil(FORGE.ore[lv]! * (1 - shopStep('craft') * shopLevel(s, 'craft') - fx.forgeOre)), gold: Math.ceil(FORGE.gold[lv]! * (1 - fx.forgeGold)) };
}
export function canForge(s: GameState, slot: SlotId): boolean {
  const c = mineOpen(s) ? forgeCost(s, slot) : null;
  return !!c && (s.mine.ores[c.ore] ?? 0) >= c.amount && s.gold.gte(c.gold);
}
export function forge(s: GameState, slot: SlotId): boolean {
  if (!canForge(s, slot)) return false;
  const c = forgeCost(s, slot)!;
  s.mine.ores[c.ore]! -= c.amount;
  s.gold = s.gold.sub(c.gold);
  s.mine.forge[slot] = forgeLevel(s, slot) + 1;
  return true;
}
/** Om slottets Gem Socket er åbent. */
export const socketOpen = (s: GameState, slot: SlotId): boolean => forgeLevel(s, slot) >= FORGE.socket;

// ---------- Gems ----------
/** Det, en Gem giver (fx 0,07 for +7 %). `floor` er gulvet under dens roll (Gem Polish). */
export const gemValue = (g: Gem, floor = 0): number =>
  rollValue(gemDef(g.id).tiers[Math.min(gemDef(g.id).tiers.length, Math.max(1, g.tier)) - 1]!, Math.max(g.q, floor));
/** Det, en slags Gem giver lige nu: kun når den sidder i et åbent Socket. */
export function gemBonus(s: GameState, id: GemId): number {
  if (!LOOP2.on) return 0;
  const g = s.mine.gems[id];
  if (!g) return 0;
  for (const slot of Object.keys(s.mine.sockets) as SlotId[]) if (s.mine.sockets[slot] === id && socketOpen(s, slot)) return gemValue(g, gemFloor(s));
  return 0;
}
/** Ruller en Gem af en tier: en tilfældig slags med en kvalitet på den vægtede kurve. */
export function rollGem(s: GameState, tier: number): Gem {
  const id = GEMS[Math.floor(rand(s) * GEMS.length)]!.id;
  const f = gemFloor(s);
  return { id, tier, q: f + (1 - f) * Math.pow(rand(s), LOOP2.curve) };
}
/**
 * Auto-Keep Best: en Gem gemmes, hvis den giver mere end den, man har af samme slags. Ellers bliver den til Ore fra sin dybde.
 * Returnerer, om den blev gemt.
 */
export function addGem(s: GameState, g: Gem): boolean {
  const m = s.mine, had = m.gems[g.id];
  m.found.gems++;
  if (!had || gemValue(g) > gemValue(had)) { m.gems[g.id] = g; return true; }
  m.found.salvaged++;
  m.ores[g.tier - 1] = (m.ores[g.tier - 1] ?? 0) + MINE.salvage;
  return false;
}
/** Sætter en slags Gem i et slots Socket (null tømmer det). En slags kan kun sidde ét sted: sad den i et andet slot, flytter den. */
export function socketGem(s: GameState, slot: SlotId, id: GemId | null): boolean {
  if (!socketOpen(s, slot)) return false;
  if (id) {
    if (!s.mine.gems[id]) return false;
    for (const other of Object.keys(s.mine.sockets) as SlotId[]) if (s.mine.sockets[other] === id) s.mine.sockets[other] = null;
  }
  s.mine.sockets[slot] = id;
  return true;
}
