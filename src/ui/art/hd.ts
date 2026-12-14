// High-Craft Pixel Art asset registry — komplet World 1 (Batches 1-4: alle 68 assets) og Batch 5A (Mining: minen, årerne, Mine Bosserne, Gems og de fire nye abilities).
// Importeret statisk som WebP og PNG, så Vite + vite-plugin-singlefile automatisk indlejrer dem i dist/index.html.
import { foeLook, type GemId, type RareKind, type ShardId, type ZdId } from '../../core/index';

import bgCaves from './assets/backgrounds/bg-caves.webp';
import bgForest from './assets/backgrounds/bg-forest.webp';
import bgHollowGrove from './assets/backgrounds/bg-hollow-grove.webp';
import bgMeadow from './assets/backgrounds/bg-starlit-meadow.png';
import bgTwilight from './assets/backgrounds/bg-twilight.png';
import bgMeadowWide from './assets/backgrounds/bg-starlit-meadow-wide.png';
import bgTwilightWide from './assets/backgrounds/bg-twilight-wide.png';
import bgMine from './assets/backgrounds/bg-mine.webp';
import bgSunkenCrypt from './assets/backgrounds/bg-sunken-crypt.webp';
import bgTheSpire from './assets/backgrounds/bg-the-spire.webp';
import bgWyrmsVault from './assets/backgrounds/bg-wyrms-vault.webp';

import heroAric from './assets/heroes/hero-aric.webp';
import heroBryn from './assets/heroes/hero-bryn.webp';
// Kun til visningsprøven med fire helte. Rekruttering styres fortsat af kernen.
import heroLuma from './assets/heroes/hero-luma.png';
import heroRowan from './assets/heroes/hero-rowan.png';

import heroAricStag from './assets/mounts/hero-aric-stag.webp';
import heroBrynStag from './assets/mounts/hero-bryn-stag.webp';
import mountStag from './assets/mounts/mount-stag.webp';
import mountStagWild from './assets/mounts/mount-stag-wild.webp';

import bossBoneBrute from './assets/bosses/boss-bone-brute.webp';
import bossBrambleLord from './assets/bosses/boss-bramble-lord.webp';
import bossCaveWyrm from './assets/bosses/boss-cave-wyrm.webp';
import bossCopperCrusher from './assets/bosses/boss-copper-crusher.webp';
import bossDeepstoneTyrant from './assets/bosses/boss-deepstone-tyrant.webp';
import bossIronColossus from './assets/bosses/boss-iron-colossus.webp';
import bossElderTreant from './assets/bosses/boss-elder-treant.webp';
import bossMeadowBrute from './assets/bosses/boss-meadow-brute.webp';
import bossVaultWyrm from './assets/bosses/boss-vault-wyrm.webp';
import bossWarden from './assets/bosses/boss-warden.webp';

import mobBat from './assets/mobs/mob-bat.webp';
import mobBear from './assets/mobs/mob-bear.webp';
import mobBoar from './assets/mobs/mob-boar.webp';
import mobCryptGhoul from './assets/mobs/mob-crypt-ghoul.webp';
import mobCryptSkeleton from './assets/mobs/mob-crypt-skeleton.webp';
import mobEmberDrake from './assets/mobs/mob-ember-drake.webp';
import mobGolem from './assets/mobs/mob-golem.webp';
import mobGroveHornet from './assets/mobs/mob-grove-hornet.webp';
import mobSlime from './assets/mobs/mob-slime.webp';
import mobSpider from './assets/mobs/mob-spider.webp';
import mobThornSpriggan from './assets/mobs/mob-thorn-spriggan.webp';
import mobTreant from './assets/mobs/mob-treant.webp';
import mobVaultSentinel from './assets/mobs/mob-vault-sentinel.webp';
import mobWolf from './assets/mobs/mob-wolf.webp';
import mobWraith from './assets/mobs/mob-wraith.webp';

// Batch 4 — alle 33 ikoner (Chests, Currencies, Shards, Relics, Keystones, Abilities, Gear)
import iconAbilityBash from './assets/icons/icon-ability-bash.webp';
import iconAbilityExecute from './assets/icons/icon-ability-execute.webp';
import iconAbilityIronSkin from './assets/icons/icon-ability-iron-skin.webp';
import iconAbilityPlunder from './assets/icons/icon-ability-plunder.webp';
import iconAbilityRush from './assets/icons/icon-ability-rush.webp';
import iconAbilityFlurry from './assets/icons/icon-ability-flurry.webp';
import iconAbilityLust from './assets/icons/icon-ability-lust.webp';
import iconAbilityPower from './assets/icons/icon-ability-power.webp';
import iconAbilityWind from './assets/icons/icon-ability-wind.webp';
import iconChestEpic from './assets/icons/icon-chest-epic.webp';
import iconChestEpicOpen from './assets/icons/icon-chest-epic-open.webp';
import iconChestLegendary from './assets/icons/icon-chest-legendary.webp';
import iconChestLegendaryOpen from './assets/icons/icon-chest-legendary-open.webp';
import iconChestMythic from './assets/icons/icon-chest-mythic.webp';
import iconChestMythicOpen from './assets/icons/icon-chest-mythic-open.webp';
import iconChestNormal from './assets/icons/icon-chest-normal.webp';
import iconChestNormalOpen from './assets/icons/icon-chest-normal-open.webp';
import iconChestRare from './assets/icons/icon-chest-rare.webp';
import iconChestRareOpen from './assets/icons/icon-chest-rare-open.webp';
import iconCurrencyGold from './assets/icons/icon-currency-gold.webp';
import iconCurrencyKey from './assets/icons/icon-currency-key.webp';
import iconCurrencyMark from './assets/icons/icon-currency-mark.webp';
import iconCurrencyScroll from './assets/icons/icon-currency-scroll.webp';
import iconGearAmulet from './assets/icons/icon-gear-amulet.webp';
import iconGearArmor from './assets/icons/icon-gear-armor.webp';
import iconGearShield from './assets/icons/icon-gear-shield.webp';
import iconGearWeapon from './assets/icons/icon-gear-weapon.webp';
import iconGemAmethyst from './assets/icons/icon-gem-amethyst.webp';
import iconGemEmerald from './assets/icons/icon-gem-emerald.webp';
import iconGemRuby from './assets/icons/icon-gem-ruby.webp';
import iconGemSapphire from './assets/icons/icon-gem-sapphire.webp';
import iconGemTopaz from './assets/icons/icon-gem-topaz.webp';
import iconPickaxe from './assets/icons/icon-pickaxe.webp';
import iconRelicTraveler from './assets/icons/icon-relic-traveler.webp';
import iconKeystoneEcho from './assets/icons/icon-keystone-echo.webp';
import iconKeystoneMomentum from './assets/icons/icon-keystone-momentum.webp';
import iconKeystoneThorns from './assets/icons/icon-keystone-thorns.webp';
import iconRelicBoneCharm from './assets/icons/icon-relic-bone-charm.webp';
import iconRelicCryptSignet from './assets/icons/icon-relic-crypt-signet.webp';
import iconRelicGroveDew from './assets/icons/icon-relic-grove-dew.webp';
import iconRelicHuntersFang from './assets/icons/icon-relic-hunters-fang.webp';
import iconRelicVaultKeyring from './assets/icons/icon-relic-vault-keyring.webp';
import iconRelicWyrmscaleCloak from './assets/icons/icon-relic-wyrmscale-cloak.webp';
import iconShardCxp from './assets/icons/icon-shard-cxp.webp';
import iconShardEcho from './assets/icons/icon-shard-echo.webp';
import iconShardGear from './assets/icons/icon-shard-gear.webp';
import iconShardGold from './assets/icons/icon-shard-gold.webp';
import iconShardHero from './assets/icons/icon-shard-hero.webp';
import iconShardScroll from './assets/icons/icon-shard-scroll.webp';

// Batch 5A — minens årer
import iconOreCopper from './assets/icons/icon-ore-copper.webp';
import iconOreDeepstone from './assets/icons/icon-ore-deepstone.webp';
import iconOreIron from './assets/icons/icon-ore-iron.webp';
import veinCopper from './assets/mining/vein-copper.webp';
import veinDeepstone from './assets/mining/vein-deepstone.webp';
import veinGeode from './assets/mining/vein-geode.webp';
import veinIron from './assets/mining/vein-iron.webp';
import veinRich from './assets/mining/vein-rich.webp';
import { PACK_ART } from './cards';

export type HdBgId = 'meadow' | 'twilight' | 'meadow-wide' | 'twilight-wide' | 'forest' | 'caves' | 'crypt' | 'grove' | 'vault' | 'spire' | 'mine';

const BG_URLS: Record<HdBgId, string> = {
  meadow: bgMeadow,
  twilight: bgTwilight,
  'meadow-wide': bgMeadowWide,
  'twilight-wide': bgTwilightWide,
  forest: bgForest,
  caves: bgCaves,
  crypt: bgSunkenCrypt,
  grove: bgHollowGrove,
  vault: bgWyrmsVault,
  spire: bgTheSpire,
  mine: bgMine,
};

const HERO_URLS: readonly string[] = [heroAric, heroBryn, heroLuma, heroRowan];

const MOUNT_URLS: Record<string, { ride: string; wild: string; mounted: readonly string[] }> = {
  stag: { ride: mountStag, wild: mountStagWild, mounted: [heroAricStag, heroBrynStag] },
};

const CHEST_RARITY_URLS: readonly string[] = [
  iconChestNormal,
  iconChestRare,
  iconChestEpic,
  iconChestLegendary,
  iconChestMythic,
];

const CHEST_OPEN_URLS: readonly string[] = [
  iconChestNormalOpen,
  iconChestRareOpen,
  iconChestEpicOpen,
  iconChestLegendaryOpen,
  iconChestMythicOpen,
];

const SHARD_URLS: Record<ShardId, string> = {
  cxp: iconShardCxp,
  gold: iconShardGold,
  scroll: iconShardScroll,
  gear: iconShardGear,
  hero: iconShardHero,
  echo: iconShardEcho,
};

const ENEMY_URLS: Record<string, string> = {
  // Zone 1 - Meadow
  slime: mobSlime,
  wolf: mobWolf,
  boar: mobBoar,
  'meadow-boss': bossMeadowBrute,
  // Zone 2 - Forest
  spider: mobSpider,
  bear: mobBear,
  treant: mobTreant,
  'forest-boss': bossElderTreant,
  // Zone 3 - Caves
  bat: mobBat,
  golem: mobGolem,
  wraith: mobWraith,
  'caves-boss': bossCaveWyrm,
  'warden-1': bossWarden,
  // Zone Dungeon 1 - Sunken Crypt
  'crypt-skeleton': mobCryptSkeleton,
  'crypt-ghoul': mobCryptGhoul,
  'crypt-boss': bossBoneBrute,
  // Zone Dungeon 2 - Hollow Grove
  'thorn-spriggan': mobThornSpriggan,
  'grove-hornet': mobGroveHornet,
  'grove-boss': bossBrambleLord,
  // Zone Dungeon 3 - Wyrm's Vault
  'ember-drake': mobEmberDrake,
  'vault-sentinel': mobVaultSentinel,
  'vault-boss': bossVaultWyrm,
  // Minen: Mine Bosserne og årerne (en åre er en fjende i banen, se veinLook)
  'mine-boss-1': bossCopperCrusher,
  'mine-boss-2': bossIronColossus,
  'mine-boss-3': bossDeepstoneTyrant,
  'vein-copper': veinCopper,
  'vein-iron': veinIron,
  'vein-deepstone': veinDeepstone,
  'vein-rich': veinRich,
  'vein-geode': veinGeode,
};
const VEIN_BY_DEPTH = ['vein-copper', 'vein-iron', 'vein-deepstone'] as const;
/** Billedet for en åre: Rich Vein og Geode har deres egne, og resten følger dybdens Ore (barrikaden foran en Mine Boss er dybdens åre). */
export const veinLook = (depth: number, kind: 'vein' | 'rich' | 'geode' | 'wall' = 'vein'): string =>
  (kind === 'rich' ? 'vein-rich' : kind === 'geode' ? 'vein-geode' : VEIN_BY_DEPTH[Math.max(1, Math.min(3, depth)) - 1]!);
/** Ore som materiale (Batch 7A): ikonerne til beholdning og priser, i samme rækkefølge som ORES (Copper, Iron, Deepstone). Årerne i minen er veinLook. */
const ORE_URLS = [iconOreCopper, iconOreIron, iconOreDeepstone] as const;
export const hdOreUrl = (ore: number): string => ORE_URLS[Math.max(0, Math.min(ORE_URLS.length - 1, ore))]!;
const GEM_URLS: Record<GemId, string> = { ruby: iconGemRuby, topaz: iconGemTopaz, emerald: iconGemEmerald, sapphire: iconGemSapphire, amethyst: iconGemAmethyst };
export const hdGemUrl = (id: GemId): string => GEM_URLS[id];

const BOSS_IDS = new Set([
  'meadow-boss', 'forest-boss', 'caves-boss', 'warden-1',
  'crypt-boss', 'grove-boss', 'vault-boss', 'mine-boss-1', 'mine-boss-2', 'mine-boss-3',
]);

export const ICON_URLS: Record<string, string> = {
  // Cards & Booster Packs: menuens felt er en Standard Pack.
  cards: PACK_ART.standard,
  // Chests
  'chest-normal': iconChestNormal,
  'chest-rare': iconChestRare,
  'chest-epic': iconChestEpic,
  'chest-legendary': iconChestLegendary,
  'chest-mythic': iconChestMythic,
  crate: iconChestLegendary,
  // Currencies
  coin: iconCurrencyGold,
  scroll: iconCurrencyScroll,
  mark: iconCurrencyMark,
  key: iconCurrencyKey,
  // Relics
  'relic-bone': iconRelicBoneCharm,
  'relic-signet': iconRelicCryptSignet,
  'relic-fang': iconRelicHuntersFang,
  'relic-dew': iconRelicGroveDew,
  'relic-cloak': iconRelicWyrmscaleCloak,
  'relic-keyring': iconRelicVaultKeyring,
  'relic-charm': iconRelicTraveler,
  // Keystones
  'keystone-momentum': iconKeystoneMomentum,
  'keystone-echo': iconKeystoneEcho,
  'keystone-thorns': iconKeystoneThorns,
  // Abilities (både AbilityId og IconName-nøgler)
  'ability-power': iconAbilityPower,
  'ability-flurry': iconAbilityFlurry,
  'ability-wind': iconAbilityWind,
  'ability-bash': iconAbilityBash,
  'ability-lust': iconAbilityLust,
  apower: iconAbilityPower,
  aflurry: iconAbilityFlurry,
  awind: iconAbilityWind,
  abash: iconAbilityBash,
  alust: iconAbilityLust,
  'ability-execute': iconAbilityExecute,
  'ability-rush': iconAbilityRush,
  'ability-skin': iconAbilityIronSkin,
  'ability-plunder': iconAbilityPlunder,
  aexecute: iconAbilityExecute,
  arush: iconAbilityRush,
  askin: iconAbilityIronSkin,
  aplunder: iconAbilityPlunder,
  // Mining og Gems
  pick: iconPickaxe,
  'ore-copper': iconOreCopper,
  'ore-iron': iconOreIron,
  'ore-deepstone': iconOreDeepstone,
  'gem-ruby': iconGemRuby,
  'gem-topaz': iconGemTopaz,
  'gem-emerald': iconGemEmerald,
  'gem-sapphire': iconGemSapphire,
  'gem-amethyst': iconGemAmethyst,
  // Gear slots (både SlotId og IconName-nøgler)
  'gear-weapon': iconGearWeapon,
  'gear-armor': iconGearArmor,
  'gear-amulet': iconGearAmulet,
  'gear-shield': iconGearShield,
  sword: iconGearWeapon,
  chest: iconGearArmor,
  amulet: iconGearAmulet,
  shield: iconGearShield,
  // Shards
  'shard-cxp': iconShardCxp,
  'shard-gold': iconShardGold,
  'shard-scroll': iconShardScroll,
  'shard-gear': iconShardGear,
  'shard-hero': iconShardHero,
  'shard-echo': iconShardEcho,
};

export interface DelveVisual {
  bg: HdBgId;
  boss: string;
  mobs: readonly [string, string];
}

export const DELVE_VISUALS: Record<ZdId, DelveVisual> = {
  // Mossy Burrow låner Meadows billeder, til den får sine egne.
  burrow: { bg: 'meadow', boss: 'boar', mobs: ['wolf', 'boar'] },
  crypt: { bg: 'crypt', boss: 'crypt-boss', mobs: ['crypt-skeleton', 'crypt-ghoul'] },
  grove: { bg: 'grove', boss: 'grove-boss', mobs: ['thorn-spriggan', 'grove-hornet'] },
  vault: { bg: 'vault', boss: 'vault-boss', mobs: ['ember-drake', 'vault-sentinel'] },
};

/** Visuel fjende-id for et rum i en Zone Dungeon (unikke dungeon-mobs & dungeon-boss). */
export function delveEnemyLook(id: ZdId, room: number, guard: boolean): string {
  const v = DELVE_VISUALS[id];
  return guard ? v.boss : v.mobs[(Math.max(1, room) - 1) % v.mobs.length]!;
}

export const isHdBoss = (id: string): boolean => BOSS_IDS.has(foeLook(id));
export const hdBgUrl = (id: string): string | null => (BG_URLS as Record<string, string>)[id] ?? null;
export const hdEnemyUrl = (id: string): string | null => ENEMY_URLS[foeLook(id)] ?? null;
export const hdHeroUrl = (variant: number): string => HERO_URLS[Math.max(0, variant) % HERO_URLS.length]!;
export const hdMountUrl = (id: string, kind: 'ride' | 'wild'): string | null => MOUNT_URLS[id]?.[kind] ?? null;
export const hdMountedHeroUrl = (mountId: string, variant: number): string | null => {
  const list = MOUNT_URLS[mountId]?.mounted;
  return list ? list[Math.max(0, variant) % list.length]! : null;
};
export const hdChestUrl = (rarity = 0, open = false): string => {
  const list = open ? CHEST_OPEN_URLS : CHEST_RARITY_URLS;
  return list[Math.max(0, Math.min(list.length - 1, rarity))]!;
};
export const hdShardUrl = (id: ShardId): string => SHARD_URLS[id];
export const hdIconUrl = (key: string): string | null => ICON_URLS[key] ?? null;

// ---------- billedcache (synkron opslag efter indlæsning) ----------
const imgCache = new Map<string, HTMLImageElement>();

function loadImg(url: string | null): HTMLImageElement | null {
  if (!url || typeof Image === 'undefined') return null;
  let img = imgCache.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    imgCache.set(url, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export const hdBg = (id: string): HTMLImageElement | null => loadImg(hdBgUrl(id));
export const hdHero = (variant: number): HTMLImageElement | null => loadImg(hdHeroUrl(variant));
export const hdMount = (id: string, kind: 'ride' | 'wild'): HTMLImageElement | null => loadImg(hdMountUrl(id, kind));
export const hdMountedHero = (mountId: string, variant: number): HTMLImageElement | null => loadImg(hdMountedHeroUrl(mountId, variant));
export const hdEnemy = (id: string): HTMLImageElement | null => loadImg(hdEnemyUrl(id));
export const hdChest = (rarity = 0, open = false): HTMLImageElement | null => loadImg(hdChestUrl(rarity, open));
export const hdShard = (id: ShardId): HTMLImageElement | null => loadImg(hdShardUrl(id));

/** Forudindlæs alle HD-assets i baggrunden ved opstart, så første frame aldrig blinker. */
export function preloadHdAssets(): void {
  if (typeof Image === 'undefined') return;
  for (const url of [
    ...Object.values(BG_URLS),
    ...HERO_URLS,
    ...Object.values(MOUNT_URLS).flatMap(m => [m.ride, m.wild, ...m.mounted]),
    ...Object.values(ENEMY_URLS),
    ...CHEST_RARITY_URLS,
    ...CHEST_OPEN_URLS,
    ...Object.values(SHARD_URLS),
    ...Object.values(ICON_URLS),
  ]) {
    loadImg(url);
  }
}

// ---------- afledte effekter (hit-flash, silhuet, Elite-aura, Golden-skær) ----------
const derivedCache = new Map<string, HTMLCanvasElement>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d')!;
  x.imageSmoothingEnabled = false;
  return [c, x];
}

/** Hvid hit-flash eller farvet silhuet (bruges til skade-blink og låste mobs). */
export function hdSolid(img: HTMLImageElement, color: string): HTMLCanvasElement {
  const key = `solid:${color}:${img.src.slice(-36)}`;
  let c = derivedCache.get(key);
  if (!c) {
    const [cv, x] = makeCanvas(img.naturalWidth, img.naturalHeight);
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = color;
    x.fillRect(0, 0, cv.width, cv.height);
    c = cv;
    derivedCache.set(key, c);
  }
  return c;
}

/** Udvidet kontur-glød bag en Elite- eller Golden-fjende. */
export function hdAura(img: HTMLImageElement, color: string): HTMLCanvasElement {
  const key = `aura:${color}:${img.src.slice(-36)}`;
  let c = derivedCache.get(key);
  if (!c) {
    const pad = 3;
    const solid = hdSolid(img, color);
    const [cv, x] = makeCanvas(img.naturalWidth + pad * 2, img.naturalHeight + pad * 2);
    for (let dy = -pad; dy <= pad; dy += 2) {
      for (let dx = -pad; dx <= pad; dx += 2) {
        if (dx === 0 && dy === 0) continue;
        x.drawImage(solid, pad + dx, pad + dy);
      }
    }
    c = cv;
    derivedCache.set(key, c);
  }
  return c;
}

/** Farvetone til Golden Mob (gylden glans) eller Elite (subtil lilla skær). */
export function hdRareSprite(img: HTMLImageElement, rare: RareKind): HTMLCanvasElement {
  const key = `rare:${rare}:${img.src.slice(-36)}`;
  let c = derivedCache.get(key);
  if (!c) {
    const [cv, x] = makeCanvas(img.naturalWidth, img.naturalHeight);
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'source-atop';
    if (rare === 'golden') {
      x.fillStyle = 'rgba(255, 214, 72, 0.52)';
      x.fillRect(0, 0, cv.width, cv.height);
    } else {
      x.fillStyle = 'rgba(182, 114, 255, 0.22)';
      x.fillRect(0, 0, cv.width, cv.height);
    }
    c = cv;
    derivedCache.set(key, c);
  }
  return c;
}

/**
 * Tegner en HD-baggrund på et canvas, så gulvlinjen
 * altid lander præcis på `floorY` uden forvrængning.
 * Med `scrollPx > 0` (zoner i bevægelse) ruller baggrunden sømløst ved spejlet gentagelse.
 */
export function drawHdBg(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  floorY: number,
  scrollPx = 0,
): void {
  const iw = img.naturalWidth, ih = img.naturalHeight;
  const scaleW = w / iw;
  const ground = img === imgCache.get(bgMeadow) || img === imgCache.get(bgTwilight) ? 216 / 254 : 0.825;
  const scaleTop = floorY / (ih * ground);
  const scaleBot = (h - floorY) / (ih * (1 - ground));
  const scale = Math.max(scaleW, scaleTop, scaleBot);
  const dw = Math.ceil(iw * scale);
  const dh = Math.ceil(ih * scale);
  const dy = Math.round(floorY - dh * ground);

  ctx.imageSmoothingEnabled = false;
  if (scrollPx === 0) {
    const dx = Math.round((w - dw) / 2);
    ctx.drawImage(img, dx, dy, dw, dh);
    return;
  }

  const period = dw * 2;
  const off = ((Math.floor(scrollPx) % period) + period) % period;
  for (let tile = -1; tile <= Math.ceil(w / dw) + 1; tile++) {
    const x = tile * dw - off;
    if (x + dw < 0 || x > w) continue;
    const flipped = ((tile % 2) + 2) % 2 === 1;
    if (flipped) {
      ctx.save();
      ctx.translate(x + dw, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0, dw, dh);
      ctx.restore();
    } else {
      ctx.drawImage(img, x, dy, dw, dh);
    }
  }
}
