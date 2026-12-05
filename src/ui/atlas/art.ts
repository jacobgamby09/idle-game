// Atlas: ikonet inde i en node. En lille node og en Notable viser det, de giver (bonus-ikonet), og en Landmark det, den åbner.
// Version 89 (Jacobs ønske efter den første store playtest): hver slags bonus har sit eget, tydelige billede, så man kan skelne dem på kortet.
// Hvor spillet har et rent ikon (art/hd.ts: Gold, Keys, Scrolls, gear, abilities, hakken, Gems), bruges det. Kortenes malerier (art/cards.ts) bruges kun,
// hvor de er talentets eget motiv (Iron Heart for Health, Campfire Rest for heling, Clear Spoils, Fast Track og så videre).
// En boss, der er porten til den næste ring, viser bossen selv.
import type { AtlasNode, CardStat } from '../../core/index';
import { CARD_ART, CARD_BACK, PACK_ART } from '../art/cards';
import { hdEnemyUrl, hdHeroUrl, hdIconUrl } from '../art/hd';

const icon = (key: string): string => hdIconUrl(key) ?? CARD_ART.blade;

/** Billedet for et talent. */
const STAT_ART: Partial<Record<CardStat, string>> = {
  // Kamp
  dmg: icon('gear-weapon'), aspd: icon('ability-flurry'), crit: CARD_ART.keeneye, critDmg: icon('ability-execute'), pierce: CARD_ART.breaker, boss: CARD_ART.slayer,
  cdr: icon('ability-lust'), ap: icon('ability-power'), hp: CARD_ART.heart, rest: CARD_ART.campfire, walk: icon('ability-rush'), respawn: icon('ability-wind'),
  armor: icon('gear-armor'), shield: icon('gear-shield'), xp: CARD_ART.study, fast: CARD_ART.fasttrack,
  // Gold og loot
  gold: icon('coin'), spoils: CARD_ART.spoils, tempo: CARD_ART.spoils, scrolls: icon('scroll'), keys: icon('key'), scav: icon('ability-plunder'), ddrop: icon('chest-rare'),
  polish: CARD_ART.polish, freeRun: icon('relic-keyring'), pack: PACK_ART.standard,
  // Mining
  ore: icon('pick'), mdmg: icon('pick'), swing: icon('pick'), veinWalk: CARD_ART.mstride, pcrit: CARD_ART.pick, rich: icon('gem-ruby'), geode: icon('gem-sapphire'),
  gemFind: icon('gem-topaz'), gemFloor: icon('gem-emerald'), forgeOre: CARD_ART.craft, forgeGold: CARD_ART.craft, dblOre: CARD_ART.motherlode, wall: CARD_ART.motherlode,
};

/** De billeder, der er rene ikoner eller figurer med luft omkring: de tegnes lidt mindre, så de står frit inde i noden. Malerierne fylder den ud. */
const LOOSE = new Set<string>();
for (const key of ['gear-weapon', 'gear-armor', 'gear-shield', 'ability-flurry', 'ability-execute', 'ability-lust', 'ability-power', 'ability-rush', 'ability-wind', 'ability-plunder',
  'coin', 'scroll', 'key', 'chest-rare', 'relic-keyring', 'pick', 'gem-ruby', 'gem-sapphire', 'gem-topaz', 'gem-emerald']) LOOSE.add(icon(key));

/** Om en Landmark-node åbner en Dungeon (Mossy Burrow, Sunken Crypt, Hollow Grove eller Wyrm's Vault). */
export const isDungeonNode = (n: AtlasNode): boolean => n.size === 'landmark' && !!n.opens && !['cards', 'mine', 'hero2', 'deck', 'slot'].includes(n.opens);
/** Om en Landmark-node er en af ringenes bosser (Meadow Brute, Elder Treant, Cave Wyrm og The Warden). */
export const isBossNode = (n: AtlasNode): boolean => n.size === 'landmark' && !!n.boss;

/** Billedet inde i en node: talentets, bossen selv, eller det, en Landmark-node åbner. */
export function nodeIcon(n: AtlasNode): string {
  if (n.size !== 'landmark') return STAT_ART[n.talent?.fx[0]?.[0] ?? 'dmg'] ?? icon('gear-weapon');
  if (n.boss) return hdEnemyUrl(n.boss) ?? CARD_ART.slayer;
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
/** Hvor meget af noden billedet fylder: et maleri fylder den ud (1), og et ikon eller en figur står frit inde i den. */
export function nodeIconFit(n: AtlasNode): number {
  if (isBossNode(n)) return 0.86;
  if (n.size === 'landmark') return n.opens === 'cards' || n.opens === 'deck' ? 0.8 : 0.7;
  return LOOSE.has(nodeIcon(n)) ? 0.74 : 1;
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
