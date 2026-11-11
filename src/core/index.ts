// Spillets kerne: ren TypeScript uden DOM. UI'et og simulatoren importerer herfra.
export { default as Decimal } from 'break_eternity.js';
export * from './data';
export * from './state';
export { rand, randRange } from './rng';
export { slotStat, addItems, canMerge, merge } from './gear';
export { heroStats, findHero, addHero, gainXp, type HeroStats } from './hero';
export {
  ascend, ascendGain, buyTrait, canAscend, canBuyTrait, traitCost, traitDef, traitMaxed, traitsAffordable, xpBoost,
} from './ascension';
export { tickHero, enemyStats, estimate, type GameEvent, type Estimate, type Difficulty } from './combat';
export {
  zoneOpen, openZones, reqProgress, bossStatus, canChallenge, challenge, setTarget, worldCleared,
  type ReqProgress, type BossStatus,
} from './zones';
export { tick, advance, STEP } from './tick';
export { fmt } from './format';
