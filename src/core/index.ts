// Spillets kerne: ren TypeScript uden DOM. UI'et og simulatoren importerer herfra.
export { default as Decimal } from 'break_eternity.js';
export * from './data';
export * from './state';
export { rand, randRange } from './rng';
export { slotStat, addItems, canMerge, merge } from './gear';
export { heroStats, findHero, addHero, gainXp, type HeroStats } from './hero';
export {
  ascend, ascendGain, ascensionUnlocked, buyTrait, canAscend, canBuyTrait, traitCost, traitDef, traitMaxed, traitsAffordable, xpBoost,
} from './ascension';
export { tickHero, enemyStats, estimate, soak, type GameEvent, type Estimate, type Difficulty } from './combat';
export {
  zoneOpen, openZones, openSlots, slotOpen, reqProgress, bossStatus, canChallenge, challenge, setTarget, worldCleared,
  type ReqProgress, type BossStatus,
} from './zones';
export {
  MASTERY, TIER_NAMES, addMastery, masteryBonus, masteryCount, masteryDef, masteryTier, masteryTotals, masteryUnlocked, masteryVisible, setMobs,
  type BonusKind, type MasteryDef, type MasteryGroup,
} from './mastery';
export {
  SHOP_UNLOCK_GOLD, buyShop, canBuyShop, goldMult, respawnTime, shopAffordable, shopCost, shopDef, shopEffect, shopMaxed, shopUnlocked,
  walkHeal, walkTime,
} from './shop';
export { tick, advance, STEP } from './tick';
export { SAVE_VERSION, cloneState, fromSave, toSave, type SaveFile } from './save';
export { offlineProgress, type OfflineReport } from './offline';
export { fmt } from './format';
