// Spillets kerne: ren TypeScript uden DOM. UI'et og simulatoren importerer herfra.
export { default as Decimal } from 'break_eternity.js';
export * from './data';
export * from './state';
export { rand, randRange } from './rng';
export { slotStat, addItems, canMerge, merge, mergeAll, mergesReady } from './gear';
export { heroStats, findHero, addHero, gainXp, type HeroStats } from './hero';
export { ascend, ascensionPending, ascensionPower, ascensionPowerAt, ascensionUnlocked, atCap, canAscend, homeMob, xpBoost, xpBoostAt } from './ascension';
export {
  addPoint, autoFill, canAddPoint, canRespec, pointsFree, pointsSpent, pointsToPlace, pointsTotal, respec, respecCost, setRepeat,
  addStar, canAddStar, skillDef, skillMax, skillOpen, skillRoom, starsFree, starsPlaced, starsTotal,
} from './skills';
export { tickHero, dungeonEnemyId, dungeonFoe, enemyStats, estimate, floorOf, killXp, clearKeyChance, notableShare, soak, type GameEvent, type Estimate, type Difficulty } from './combat';
export { autoOpen, canEnterDelve, enterDelve, equipKeystone, keystoneSlot, leaveDelve, setAuto, setZoneDungeons, zdAnyOpen, zdClear, zdFree, zdGateName, zdOpen, zdRooms, zdWait, zdWins } from './zonedungeon';
export { boneMult, chestSpeed, cooldownSpeed, keepRoll, relicValue, rollFloor, rollOf, rollQuality, stoneValue, zdCollected, zdOpenFor, zdUniques } from './relics';
export { setLoop2 } from './loop2';
export { runEstimate, runMilestones, setAtlas, setCards, setRuns, type RunEstimate } from './runs';
export {
  advanceQueue, routeFail, atlasAffordable, atlasConquered, atlasFrontier, atlasNear, atlasNode, atlasOpened, atlasSteps, canQueue, canUpgradeNode, clearQueue, conquer, conquered, isAtlasNode, keyDungeon, zdRing, nodeCost, nodeCostAt,
  nodeMax, nodeOfBoss, nodeOpen, nodeRank, nodeState, nodeTalent, nodeVisible, queueNode, talentFx, unqueueNode, upgradeNode, type NodeState, type TalentTotals,
} from './atlas';
export * from './trail';
export {
  accountPower, addGem, buyMineUp, canBuyMineUp, canForge, forge, forgeCost, forgeLevel, forgeMult, gemBonus, gemChance, gemValue, mergeCap, mineDamage, mineOpen, mineSpeed,
  accountOpen, doubleOre, gemFloor, geodeChance, mineCrit, mineHit, mineUpCost, mineWalkTime, totalHeroLevels, mineUpPrice, mineUpMaxed, oreYield, richChance, rollGem, socketGem, socketOpen, totalAscensions, wallMult,
} from './forge';
export {
  canChallengeMineBoss, canMine, challengeMineBoss, depthOpen, gemLabel, leaveMine, mineBossClear, mineBossStatus, openMine, sendToMine, type MineBossStatus,
} from './mining';
export {
  attemptFrom, canEnterDungeon, dungeonReach, dungeonReady, dungeonRunner, dungeonStart, dungeonUnlocked, endOpening, enterDungeon, heroRecruited,
  floorClear, runClear, floorFromOld, floorInfo, leaveDungeon, nextUnlock, rewardChests, setFloorModel, setSoloModel, startOpening, syncRecruits, type FloorInfo,
} from './dungeon';
export {
  zoneOpen, openZones, openSlots, slotOpen, reqProgress, bossStatus, canChallenge, challenge, setTarget, worldCleared, mobGate, mobOpen, openMobs,
  type ReqProgress, type BossStatus, type MobGate,
} from './zones';
export {
  MASTERY, TIER_NAMES, addMastery, hasMastery, masteryBonus, masteryCount, masteryDef, masteryTier, masteryTotals, masteryUnlocked, masteryVisible, masteryZone, setMobs,
  type BonusKind, type MasteryDef, type MasteryGroup,
} from './mastery';
export {
  buyShop, canBuyShop, goldMult, rareChance, rareUnlocked, respawnTime, shopAffordable, shopCost, shopCostAt, shopDef, shopEffect, shopMaxed, shopSectionOpen, shopShown, shopUnlocked,
  tempoTuning, walkHeal, walkTime, armorMult, critBonus, keyMult, lootBonus, shardMult, shopMiningOpen, shopSteps, stashSlots, studyMult,
  clearSpoils, dungeonGreed, masteryTempo, pierceBonus, quickness, runStart, scavengerChance, vanguardShield,
} from './shop';
export {
  MOUNT_PREFIX, canRide, gainMount, heroMount, isMountEnemy, mountChance, mountDef, mountEffect, mountFor, mountLevel, mountTuning, mountsUnlocked, ride, rider,
  seatMounts,
} from './mount';
export {
  CHEST_ENEMY, CHEST_PREFIX, chestBase, chestCap, chestChance, chestInLane, firstChestDue, chestCapAt, chestEvery, chestGoldMult, chestGoldUnit, chestHero, chestSlots, chestSlotsAt, chestTuning, chestXpNeed,
  chestsFound, chestsStored, chestsUnlocked, collectChest, equipShard, findShard, isChestEnemy, openAllChests, openChest, rarityOdds, setChestHero, shardSlot, shardUsable,
  grantChest, shardValue, shardsFound, unequipShard, type ChestLoot, type ChestOpening,
} from './chest';
export {
  bountiesReady, bountiesStarted, bountiesUnlocked, bountyCount, bountyDone, bountyProgress, bountySlotOpen, bountyText, canSwapBounty, chainDone,
  claimBounty, fillBounties, rollBounty, swapBounty, type Claim,
} from './bounty';
export {
  bossDamageMult, bossSeen, bountySlots, buyPerk, canBuyPerk, doubleDropChance, gildedChance, lureChance, offlineCap, perkCost, perkDef,
  perkEffect, perkLevel, perkMaxed, perkOpen, perkPrice, perksAffordable, swapsPerBounty,
} from './perks';
export {
  abilitiesAffordable, abilitiesUnlocked, abilityCost, abilityEquipped, abilityLevel, abilitySlots, abilityTuning, bashStun, canUpgradeAbility, slotWaiting, equipAbility, fillSlots, flurryDmg, gainScrolls,
  grantAbility, guardScrolls, bossScrolls, abilityRun, loadout, lustDmg, powerMult, syncAbilities, upgradeAbility, windHeal, activeSet, slotsOf, setsLinked, linkSets, type AbilitySet,
  abilityDef, abilityGate, abilityList, abilityOpen, abilityPrice, abilitiesOf, executeDmg, plunderDrops, plunderGold, rushWalk, skinArmor,
} from './ability';
export {
  buyPack, canBuyPack, canUpgradeCard, cardActive, cardBreakdown, cardEffects, cardFx, fxList, cardLevel, cardNeed, cardOwned, cardsOwned, cardsReady, cardsUnlocked, deck, deckLocked, deckSlots,
  equipCard, fxValue, giveCard, openSets, packOpen, packPrice, packPriceAt, packsAffordable, packsOpen, setBonus, setDeck, setDeckPreset, setOpen, setOwned, setTier,
  touchCards, unequipCard, upgradeCard, type CardTotals, type PackResult, type Pull,
  canOpenPack, dropPack, openPack, packChance, packsStored, stockPack,
} from './cards';
export { tick, advance, STEP } from './tick';
export { SAVE_VERSION, cloneState, fromSave, toSave, type SaveFile } from './save';
export { offlineProgress, type OfflineReport } from './offline';
export { fmt } from './format';
