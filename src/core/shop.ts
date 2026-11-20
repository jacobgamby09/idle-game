// Gold-shoppen: Gold køber upgrades, der gælder alle helte. Hver upgrade har et maks, og prisen stiger for hvert level.
// Tempoet i Battle (tid mellem fjender, ventetid efter død, heling) starter langsomt og købes hurtigere her.
// Shoppen nulstilles ved prestige. Tallene ligger i SHOP i data.ts.
import { RESPAWN_TIME, SHOP, WALK_HEAL, WALK_TIME, type ShopDef, type ShopId } from './data';
import { mountWalkMult } from './mount';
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
  return Math.round(d.cost * Math.pow(d.growth, s.shop[id]));
};
export const shopMaxed = (s: GameState, id: ShopId): boolean => s.shop[id] >= shopDef(id).max;
/** En sektion viser sig, når dens system er låst op: Battle fra start og Treasure efter den første kiste. */
export const shopSectionOpen = (s: GameState, section: ShopDef['section']): boolean => section !== 'treasure' || s.lifetime.chests > 0;
export const canBuyShop = (s: GameState, id: ShopId): boolean =>
  shopSectionOpen(s, shopDef(id).section) && !shopMaxed(s, id) && s.gold.gte(shopCost(s, id));

export function buyShop(s: GameState, id: ShopId): boolean {
  if (!canBuyShop(s, id)) return false;
  s.gold = s.gold.sub(shopCost(s, id));
  s.shop[id]++;
  return true;
}

/** Antal upgrades, der er råd til lige nu. */
export const shopAffordable = (s: GameState): number => SHOP.filter(d => canBuyShop(s, d.id)).length;

/** Det Gold, der skal til, før shoppen viser sig: prisen på den billigste upgrade. */
export const SHOP_UNLOCK_GOLD = Math.min(...SHOP.filter(d => d.section === 'battle').map(d => d.cost));

/** Shoppen er skjult, til der er tjent Gold nok til den første upgrade. Derefter bliver den ved med at være åben. */
export const shopUnlocked = (s: GameState): boolean =>
  s.lifetime.gold >= SHOP_UNLOCK_GOLD || s.gold.gte(SHOP_UNLOCK_GOLD) || SHOP.some(d => s.shop[d.id] > 0);

// ---------- effekterne ----------
/** Sekunder, helten går mellem to kampe. Stride trækker fra, og heltens mount ganger turen kortere. */
export const walkTime = (s: GameState, h: Hero): number => (WALK_TIME - effect(s, 'stride')) * mountWalkMult(s, h);
/** Sekunder, før en død helt starter igen. */
export const respawnTime = (s: GameState): number => RESPAWN_TIME - effect(s, 'recovery');
/** Andel af max-liv, helten heler på én tur mellem to kampe, uanset hvor lang turen er. */
export const walkHeal = (s: GameState): number => WALK_HEAL + effect(s, 'rest');
/** Hvad Gold fra kills ganges med. */
export const goldMult = (s: GameState): number => 1 + effect(s, 'bounty');
/** Hvad heltenes Damage og Health ganges med. */
export const damageMult = (s: GameState): number => 1 + effect(s, 'sharpen');
export const healthMult = (s: GameState): number => 1 + effect(s, 'toughen');
