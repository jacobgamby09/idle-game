// Billederne til Cards & Booster Packs (Batch 6A og 6B fra docs/ASSET_MANIFEST.md, produceret af Gemini): fem packs, fire kortrammer med et gennemsigtigt
// billedvindue, kortets bagside og de 24 illustrationer. De importeres statisk, så de bygges ind i dist/index.html som resten af grafikken (se hd.ts).
import type { CardId, PackId } from '../../core/index';
import cardBack from './assets/cards/card-back.webp';
import frameCommon from './assets/cards/card-frame-common.webp';
import frameRare from './assets/cards/card-frame-rare.webp';
import frameEpic from './assets/cards/card-frame-epic.webp';
import frameLegendary from './assets/cards/card-frame-legendary.webp';
import packStandard from './assets/cards/pack-standard.webp';
import packOffense from './assets/cards/pack-offense.webp';
import packSurvival from './assets/cards/pack-survival.webp';
import packFortune from './assets/cards/pack-fortune.webp';
import packMining from './assets/cards/pack-mining.webp';
import artSharpenedBlade from './assets/cards/art/card-sharpened-blade.webp';
import artQuickstep from './assets/cards/art/card-quickstep.webp';
import artKeenEye from './assets/cards/art/card-keen-eye.webp';
import artArmorBreaker from './assets/cards/art/card-armor-breaker.webp';
import artBossSlayer from './assets/cards/art/card-boss-slayer.webp';
import artArcaneFocus from './assets/cards/art/card-arcane-focus.webp';
import artIronHeart from './assets/cards/art/card-iron-heart.webp';
import artCampfireRest from './assets/cards/art/card-campfire-rest.webp';
import artSwiftStride from './assets/cards/art/card-swift-stride.webp';
import artSteelGuard from './assets/cards/art/card-steel-guard.webp';
import artVanguardShield from './assets/cards/art/card-vanguard-shield.webp';
import artFastTrack from './assets/cards/art/card-fast-track.webp';
import artGoldPouch from './assets/cards/art/card-gold-pouch.webp';
import artQuickStudy from './assets/cards/art/card-quick-study.webp';
import artClearSpoils from './assets/cards/art/card-clear-spoils.webp';
import artDungeonGreed from './assets/cards/art/card-dungeon-greed.webp';
import artScrollScavenger from './assets/cards/art/card-scroll-scavenger.webp';
import artRelicPolish from './assets/cards/art/card-relic-polish.webp';
import artOreCart from './assets/cards/art/card-ore-cart.webp';
import artHeavyPick from './assets/cards/art/card-heavy-pick.webp';
import artMinersStride from './assets/cards/art/card-miners-stride.webp';
import artVeinRadar from './assets/cards/art/card-vein-radar.webp';
import artForgeCraft from './assets/cards/art/card-forge-craft.webp';
import artMotherlode from './assets/cards/art/card-motherlode.webp';

/** Kortets bagside (til åbningen af en pack). */
export const CARD_BACK: string = cardBack;
/** Rammen pr. rarity (0 Common til 3 Legendary). Billedvinduet er gennemsigtigt, så illustrationen ligger bag rammen. */
export const CARD_FRAMES: readonly string[] = [frameCommon, frameRare, frameEpic, frameLegendary];
export const CARD_ART: Record<CardId, string> = {
  blade: artSharpenedBlade,
  quickstep: artQuickstep,
  keeneye: artKeenEye,
  breaker: artArmorBreaker,
  slayer: artBossSlayer,
  arcane: artArcaneFocus,
  heart: artIronHeart,
  campfire: artCampfireRest,
  swift: artSwiftStride,
  guard: artSteelGuard,
  vanguard: artVanguardShield,
  fasttrack: artFastTrack,
  pouch: artGoldPouch,
  study: artQuickStudy,
  spoils: artClearSpoils,
  greed: artDungeonGreed,
  scavenger: artScrollScavenger,
  polish: artRelicPolish,
  cart: artOreCart,
  pick: artHeavyPick,
  mstride: artMinersStride,
  radar: artVeinRadar,
  craft: artForgeCraft,
  motherlode: artMotherlode,
};
/** Packens billede. Starter-packen har Standard Packens. */
export const PACK_ART: Record<PackId, string> = { starter: packStandard, standard: packStandard, offense: packOffense, survival: packSurvival, fortune: packFortune, mining: packMining };
