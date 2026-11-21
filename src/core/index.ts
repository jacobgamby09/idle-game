// Spillets kerne: ren TypeScript uden DOM. UI'et og simulatoren importerer herfra.
export { default as Decimal } from 'break_eternity.js';
export * from './data';
export * from './state';
export { rand, randRange } from './rng';
export { slotStat, addItems, canMerge, merge } from './gear';
export { heroStats, findHero, addHero, gainXp, type HeroStats } from './hero';
export { ascend, ascensionCost, ascensionEarned, ascensionPending, ascensionPower, ascensionPowerAt, ascensionProgress, ascensionTotal, ascensionUnlocked, canAscend, homeMob, xpBoost, xpBoostAt } from './ascension';
export {
  addPoint, autoFill, canAddPoint, canRespec, headStart, pointsFree, pointsSpent, pointsToPlace, pointsTotal, respec, respecCost, setRepeat,
  skillDef, skillOpen, skillRoom,
} from './skills';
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
  SHOP_UNLOCK_GOLD, buyShop, canBuyShop, goldMult, respawnTime, shopAffordable, shopCost, shopDef, shopEffect, shopMaxed, shopSectionOpen, shopUnlocked,
  walkHeal, walkTime,
} from './shop';
export {
  MOUNT_PREFIX, canRide, gainMount, heroMount, isMountEnemy, mountChance, mountDef, mountEffect, mountFor, mountLevel, mountTuning, mountsUnlocked, ride, rider,
  seatMounts,
} from './mount';
export { CHEST_PREFIX, chestChance, chestDef, chestGoldMult, chestTuning, chestsUnlocked, isChestEnemy } from './chest';
export {
  bountiesReady, bountiesStarted, bountiesUnlocked, bountyCount, bountyDone, bountyProgress, bountySlotOpen, bountyText, canSwapBounty, chainDone,
  claimBounty, fillBounties, heroRecruited, rollBounty, swapBounty, syncRecruits, type Claim,
} from './bounty';
export {
  bossDamageMult, bountySlots, buyPerk, canBuyPerk, doubleDropChance, gildedChance, lureChance, offlineCap, perkCost, perkDef,
  perkEffect, perkLevel, perkMaxed, perkOpen, perkPrice, perksAffordable, swapsPerBounty,
} from './perks';
export { tick, advance, STEP } from './tick';
export { SAVE_VERSION, cloneState, fromSave, toSave, type SaveFile } from './save';
export { offlineProgress, type OfflineReport } from './offline';
export { fmt } from './format';
