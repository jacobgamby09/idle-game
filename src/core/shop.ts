// Gold-shoppen: Gold køber upgrades, der gælder alle helte. Hver upgrade har et maks, og prisen stiger for hvert level.
// Tempoet i Battle (tid mellem fjender, ventetid efter død, heling) starter langsomt og købes hurtigere her.
// Shoppen nulstilles ved prestige. Tallene ligger i SHOP i data.ts.
import { abilitiesUnlocked } from './ability';
import { BOSSES, LOOP2, RARE, RESPAWN_TIME, SHOP, WALK_HEAL, WALK_TIME, ZDUNGEONS, unlockFloor, type RareKind, type ShopDef, type ShopId } from './data';
import { gemBonus, mineOpen } from './forge';
import { mountWalkMult } from './mount';
import { bossSeen } from './perks';
import { zdOpenFor } from './relics';
import type { GameState, Hero } from './state';

const BY = new Map(SHOP.map(d => [d.id, d]));

export function shopDef(id: ShopId): ShopDef {
  const d = BY.get(id);
  if (!d) throw new Error('Unknown shop upgrade: ' + id);
  return d;
}

/** Den samlede effekt af en upgrade på et bestemt level, fx 0,6 (sekunder) for Stride på level 3. */
export const shopEffect = (id: ShopId, level: number): number => shopDef(id).step * level;
const effect = (s: GameState, id: ShopId): number => shopEffect(id, s.shop[id]);

/** Prisen for det næste level. */
export const shopCost = (s: GameState, id: ShopId): number => {
  const d = shopDef(id);
  const n = s.shop[id];
  if (d.late === undefined) return Math.round(d.cost * Math.pow(d.growth, n));
  return Math.round(d.cost * Math.pow(d.growth, Math.min(n, 1)) * Math.pow(d.late, Math.max(0, n - 1)));
};
export const shopMaxed = (s: GameState, id: ShopId): boolean => s.shop[id] >= shopDef(id).max;
/**
 * En sektion viser sig, når dens system er låst op: Unlocks og Battle fra start, Treasure, når den første kiste er fundet,
 * Dungeons & Loot, når den første Dungeon er åben, og Account sammen med shoppen (de to sidste kun i Core Loop 2.0).
 */
export const shopSectionOpen = (s: GameState, section: ShopDef['section']): boolean =>
  section === 'treasure' ? s.lifetime.chests > 0
  : section === 'dungeons' ? LOOP2.on && ZDUNGEONS.some(d => zdOpenFor(s, d))
  : section === 'account' ? LOOP2.on
  : true;
/** Mining-sektionen (Mining-opgraderingerne, der koster Gold) viser sig, når Mining er åben. */
export const shopMiningOpen = (s: GameState): boolean => mineOpen(s);
/**
 * Engangskøbene viser sig ét ad gangen: Elites, når Abilities er åbne (så Scrolls først drypper fra kister og vogtere),
 * og Golden Mobs, når Elites er købt. Det, der er købt, står der altid.
 */
export function shopShown(s: GameState, id: ShopId): boolean {
  if (shopDef(id).loop2 && !LOOP2.on) return false;
  if (s.shop[id] > 0) return true;
  if (id === 'elites') return LOOP2.on || abilitiesUnlocked(s);
  if (id === 'goldens') return s.shop.elites > 0;
  // Boss Slayer viser sig, når den første boss kan udfordres, og Fortify, når Shield er i brug (Forest er åben).
  if (id === 'slayer') return bossSeen(s);
  if (id === 'fortify') return s.gear.shield.best > 0 || !!s.defeated[BOSSES[0]!.id];
  return true;
}
export const canBuyShop = (s: GameState, id: ShopId): boolean =>
  shopSectionOpen(s, shopDef(id).section) && shopShown(s, id) && !shopMaxed(s, id) && s.gold.gte(shopCost(s, id));

export function buyShop(s: GameState, id: ShopId): boolean {
  if (!canBuyShop(s, id)) return false;
  s.gold = s.gold.sub(shopCost(s, id));
  s.shop[id]++;
  return true;
}

/** Antal upgrades, der er råd til lige nu. */
export const shopAffordable = (s: GameState): number => SHOP.filter(d => canBuyShop(s, d.id)).length;
/** Hvor mange trin shoppen har i alt lige nu (uden Mining-sektionen), og hvor mange der er købt. */
export const shopSteps = (s: GameState): { bought: number; total: number } => {
  const list = SHOP.filter(d => !d.loop2 || LOOP2.on);
  return { bought: list.reduce((n, d) => n + s.shop[d.id], 0), total: list.reduce((n, d) => n + d.max, 0) };
};

/** Shoppen er skjult, til dens floor i dungeonen er klaret. Derefter bliver den ved med at være åben. */
export const shopUnlocked = (s: GameState): boolean =>
  (LOOP2.on ? s.lifetime.kills >= LOOP2.shopKills : s.dungeon.record >= unlockFloor('shop')) || SHOP.some(d => s.shop[d.id] > 0);

// ---------- effekterne ----------
/** Om Elites eller Golden Mobs er købt (et engangskøb under Unlocks). */
export const rareUnlocked = (s: GameState, kind: RareKind): boolean => s.shop[RARE[kind].unlock] > 0;
/** Chancen for, at det næste møde i en zone er en Elite eller en Golden Mob. 0, til den er købt. */
export const rareChance = (s: GameState, kind: RareKind): number => (rareUnlocked(s, kind) ? RARE[kind].chance : 0);
/** Sekunder, helten går mellem to kampe. Stride trækker fra, og heltens mount ganger turen kortere. */
export const walkTime = (s: GameState, h: Hero): number => (WALK_TIME - effect(s, 'stride')) * mountWalkMult(s, h);
/** Ventetiden efter død uden upgrades. Simulatoren kan flytte den (--oldtempo). */
export const tempoTuning = { respawn: RESPAWN_TIME };
/** Sekunder, før en død helt starter igen. */
export const respawnTime = (s: GameState): number => tempoTuning.respawn - effect(s, 'recovery');
/** Andel af max-liv, helten heler på én tur mellem to kampe, uanset hvor lang turen er. */
export const walkHeal = (s: GameState): number => WALK_HEAL + effect(s, 'rest');
/** Hvad Gold fra kills ganges med. */
export const goldMult = (s: GameState): number => (1 + effect(s, 'bounty')) * (1 + gemBonus(s, 'amethyst'));
/** Hvad heltenes Damage og Health ganges med. */
export const damageMult = (s: GameState): number => 1 + effect(s, 'sharpen');
export const healthMult = (s: GameState): number => 1 + effect(s, 'toughen');
// Core Loop 2.0: de nye upgrades. Uden køb er de alle 1 (eller 0).
/** Fortify: hvad heltenes Armor ganges med. */
export const armorMult = (s: GameState): number => 1 + effect(s, 'fortify');
/** Keen Edge: tillæg til heltenes crit chance. */
export const critBonus = (s: GameState): number => effect(s, 'keen');
/** Lucky Find: tillæg til det, mobbens dropchance ganges med. */
export const lootBonus = (s: GameState): number => effect(s, 'lucky');
/** Keysmith: hvad chancen for en Key ganges med. */
export const keyMult = (s: GameState): number => 1 + effect(s, 'keysmith');
/** Shard Hunter: hvad chancen for en Shard ganges med. */
export const shardMult = (s: GameState): number => 1 + effect(s, 'shardhunter');
/** Chest Stash: ekstra pladser på kiste-lageret. */
export const stashSlots = (s: GameState): number => effect(s, 'stash');
/** Quick Study: hvad heltenes XP ganges med. */
export const studyMult = (s: GameState): number => 1 + effect(s, 'study');
