// Atlas: ikonet inde i en node. En node viser kun det, den giver (bonus-ikonet), aldrig sin fjende: fjenden står i nodens ark.
// Ikonerne er de billeder, spillet har i forvejen (kortenes illustrationer fra art/cards.ts og ikonerne fra art/hd.ts), valgt efter talentets slags.
// En Landmark-node viser det, den åbner.
import type { AtlasNode, CardStat } from '../../core/index';
import { CARD_ART, CARD_BACK, PACK_ART } from '../art/cards';
import { hdHeroUrl, hdIconUrl } from '../art/hd';

const icon = (key: string): string => hdIconUrl(key) ?? CARD_ART.blade;

/** Billedet for et talent. Det, der ikke har sit eget, låner det nærmeste. */
const STAT_ART: Partial<Record<CardStat, string>> = {
  dmg: CARD_ART.blade, aspd: CARD_ART.quickstep, crit: CARD_ART.keeneye, critDmg: CARD_ART.keeneye, pierce: CARD_ART.breaker, boss: CARD_ART.slayer,
  cdr: CARD_ART.arcane, ap: CARD_ART.arcane, hp: CARD_ART.heart, rest: CARD_ART.campfire, walk: CARD_ART.swift, respawn: CARD_ART.swift,
  armor: CARD_ART.guard, shield: CARD_ART.vanguard, xp: CARD_ART.study, fast: CARD_ART.fasttrack, gold: CARD_ART.pouch, spoils: CARD_ART.spoils,
  tempo: CARD_ART.spoils, scrolls: CARD_ART.greed, keys: CARD_ART.greed, scav: CARD_ART.scavenger, ddrop: CARD_ART.scavenger, polish: CARD_ART.polish,
  freeRun: CARD_ART.polish, ore: CARD_ART.cart, mdmg: CARD_ART.pick, veinWalk: CARD_ART.mstride, swing: CARD_ART.mstride, rich: CARD_ART.radar,
  geode: CARD_ART.radar, forgeOre: CARD_ART.craft, forgeGold: CARD_ART.craft, dblOre: CARD_ART.motherlode, gemFloor: CARD_ART.motherlode,
  pcrit: CARD_ART.pick, wall: CARD_ART.motherlode, gemFind: CARD_ART.radar, pack: PACK_ART.standard,
};

/** Billedet inde i en node: talentets, eller det, en Landmark-node åbner (en boss, der er porten til det næste bånd, har Boss Slayers). */
export function nodeIcon(n: AtlasNode): string {
  if (n.size !== 'landmark') return STAT_ART[n.talent?.fx[0]?.[0] ?? 'dmg'] ?? CARD_ART.blade;
  switch (n.opens) {
    case undefined: return CARD_ART.slayer;
    case 'cards': return PACK_ART.standard;
    case 'mine': return icon('pick');
    case 'hero2': return hdHeroUrl(1);
    case 'deck': return CARD_BACK;
    case 'slot': return icon('ability-power');
    default: return icon('key');
  }
}

// ---------- billedcache til canvas ----------
const cache = new Map<string, HTMLImageElement>();
/** Billedet, når det er indlæst (ellers null, og det tegnes ved et senere frame). */
export function atlasImg(url: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = cache.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    cache.set(url, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}
