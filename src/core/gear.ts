import { MAX_TIER, gearStat, mergeCost, type SlotId } from './data';
import type { GameEvent } from './combat';
import { forgeMult, mergeCap } from './forge';
import { addMastery } from './mastery';
import type { GameState } from './state';

/** Tallet fra den bedste tier i en slot, fx Damage fra Weapon. 0 uden gear. */
export function slotStat(s: GameState, slot: SlotId): number {
  // The Forge (Core Loop 2.0) ganger alt gear i slottet op. Uden den er faktoren 1.
  return gearStat(slot, s.gear[slot].best) * forgeMult(s, slot);
}

/** Lægger items i stashen og løfter den bedste tier, hvis det er en ny. */
export function addItems(s: GameState, slot: SlotId, tier: number, n = 1): void {
  if (n <= 0 || tier < 1 || tier > MAX_TIER) return;
  const g = s.gear[slot];
  g.stash[tier] = (g.stash[tier] ?? 0) + n;
  if (tier > g.best) g.best = tier;
}

export function canMerge(s: GameState, slot: SlotId, tier: number): boolean {
  // I Core Loop 2.0 har slottet et loft for, hvor højt der kan merges, som The Forge hæver (mergeCap).
  return tier >= 1 && tier < Math.min(MAX_TIER, mergeCap(s, slot)) && (s.gear[slot].stash[tier] ?? 0) >= mergeCost(tier);
}

/** Et antal ens af en tier (se mergeCost) bliver til 1 af næste tier. Returnerer den nye tier eller 0, hvis det ikke kunne lade sig gøre. */
export function merge(s: GameState, slot: SlotId, tier: number, ev?: GameEvent[]): number {
  if (!canMerge(s, slot, tier)) return 0;
  const g = s.gear[slot];
  g.stash[tier] = (g.stash[tier] ?? 0) - mergeCost(tier);
  addItems(s, slot, tier + 1);
  addMastery(s, 'gear:merges', ev);
  return tier + 1;
}

/** Så mange merges kan et slot lave lige nu, når hvert nyt item går videre til næste tier (det, Merge all gør). */
export function mergesReady(s: GameState, slot: SlotId): number {
  const top = Math.min(MAX_TIER, mergeCap(s, slot));
  let n = 0, carry = 0;
  for (let t = 1; t < top; t++) {
    carry = Math.floor(((s.gear[slot].stash[t] ?? 0) + carry) / mergeCost(t));
    n += carry;
  }
  return n;
}

/** Merge all for ét slot: merger nedefra og op, til intet mere kan merges. Resten under prisen bliver liggende. Returnerer antal merges. */
export function mergeAll(s: GameState, slot: SlotId, ev?: GameEvent[]): number {
  let n = 0;
  for (let t = 1; t < MAX_TIER; t++) while (merge(s, slot, t, ev)) n++;
  return n;
}
