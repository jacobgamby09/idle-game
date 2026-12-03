// Perks: det, Marks fra Bounties køber. Der er ingen fast rækkefølge: Marks bruges frit på de perks, der er åbne,
// og level n koster grundprisen gange n² (som traits).
// En perk viser sig, når den kan bruges (PerkDef.opens). Perks og Marks er permanente.
// Her ligger køb og effekter, så kampen kan bruge dem uden at kende tavlen (bounty.ts). Tallene ligger i PERKS og BOUNTY i data.ts.
import { cardFx, shopLevel } from './cards';
import { BOSSES, BOUNTY, CARDS, BOUNTY_CHAIN, LOOP2, OFFLINE_CAP, PERKS, RUNS, shopStep, unlockFloor, zoneDef, type PerkDef, type PerkId } from './data';
import type { GameState } from './state';

const BY = new Map(PERKS.map(p => [p.id, p]));

export function perkDef(id: PerkId): PerkDef {
  const d = BY.get(id);
  if (!d) throw new Error('Unknown perk: ' + id);
  return d;
}

export const perkLevel = (s: GameState, id: PerkId): number => s.bounties.perks[id] ?? 0;
export const perkMaxed = (s: GameState, id: PerkId): boolean => perkLevel(s, id) >= perkDef(id).max;

/** Om den første boss kan udfordres (eller har kunnet det): kill-kravet er opfyldt, den er prøvet, eller en boss er slået. */
export function bossSeen(s: GameState): boolean {
  if (s.lifetime.bossAttempts > 0 || Object.keys(s.defeated).length > 0) return true;
  const first = BOSSES[0];
  // 20-mobs runs: bossen kan udfordres, når zonens sidste mob er klaret 20/20.
  if (RUNS.on) return !!first && (s.runs.clears[zoneDef(first.zone).mobs.at(-1)!.id] ?? 0) > 0;
  return !!first && first.req.every(r => (s.kills[r.mob] ?? 0) >= r.kills);
}

/**
 * Om en perk kan købes. Den viser sig, når den kan bruges: Boss damage, når den første boss kan udfordres,
 * og tavlens egne perks (Swap, Fourth slot) og Lure, når kæden i starten er slut. En perk, der er købt, bliver ved med at være åben.
 */
export function perkOpen(s: GameState, id: PerkId): boolean {
  if (s.dungeon.record < unlockFloor('bounties') && s.bounties.claimed === 0) return false;
  if (perkLevel(s, id) > 0) return true;
  const opens = perkDef(id).opens;
  return opens === 'start' || (opens === 'boss' ? bossSeen(s) : s.bounties.chain >= BOUNTY_CHAIN.length);
}

/** Prisen i Marks for et bestemt level (1 er det første). */
export const perkPrice = (id: PerkId, level: number): number => perkDef(id).cost * level ** 2;
/** Prisen i Marks for det næste level. */
export const perkCost = (s: GameState, id: PerkId): number => perkPrice(id, perkLevel(s, id) + 1);
export const canBuyPerk = (s: GameState, id: PerkId): boolean =>
  perkOpen(s, id) && !perkMaxed(s, id) && s.bounties.marks >= perkCost(s, id);

export function buyPerk(s: GameState, id: PerkId): boolean {
  if (!canBuyPerk(s, id)) return false;
  s.bounties.marks -= perkCost(s, id);
  s.bounties.perks[id] = perkLevel(s, id) + 1;
  // Swap gælder også de opgaver, der allerede hænger på tavlen.
  if (id === 'swap') s.bounties.swaps = s.bounties.swaps.map(n => n + 1);
  return true;
}

/** Antal perks, der er råd til lige nu. */
export const perksAffordable = (s: GameState): number => PERKS.filter(p => canBuyPerk(s, p.id)).length;

// ---------- effekterne ----------
/** Den samlede effekt af en perk på et bestemt level, fx 0,15 for Boss damage på level 3. */
export const perkEffect = (id: PerkId, level: number): number => perkDef(id).step * level;
// I Core Loop 2.0 ligger Bounties på hylden, så perks virker ikke. Boss damage og offline-tid købes i shoppen i stedet (Boss Slayer og Offline Cap).
const effect = (s: GameState, id: PerkId): number => (LOOP2.on ? 0 : perkEffect(id, perkLevel(s, id)));

/** Hvad heltens slag ganges med i et bossforsøg. */
export const bossDamageMult = (s: GameState): number => 1 + effect(s, 'boss') + shopStep('slayer') * shopLevel(s, 'slayer') + cardFx(s).boss;
/** Loftet på offline-tid i sekunder. */
// Cards & Booster Packs: Offline Cap findes ikke som køb, og alle har 24 timer (CARDS.offline).
export const offlineCap = (s: GameState): number =>
  (CARDS.on ? CARDS.offline : OFFLINE_CAP + effect(s, 'offline') + shopStep('offline') * (s.shop.offline ?? 0));
/** Chancen for, at en bounty giver dobbelt. */
export const gildedChance = (s: GameState): number => effect(s, 'gilded');
/** Chancen for, at et drop bliver til to. */
export const doubleDropChance = (s: GameState): number => effect(s, 'double') + shopStep('ddrop') * shopLevel(s, 'ddrop') + cardFx(s).ddrop;
/** Tillæg til chancen for at møde et mount. */
export const lureChance = (s: GameState): number => effect(s, 'lure');
/** Pladser på tavlen. */
export const bountySlots = (s: GameState): number => BOUNTY.slots + perkLevel(s, 'slot');
/** Udskiftninger pr. opgave. */
export const swapsPerBounty = (s: GameState): number => 1 + perkLevel(s, 'swap');
