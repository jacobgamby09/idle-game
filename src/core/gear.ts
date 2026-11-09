import { MAX_TIER, MERGE_COST, gearBonus, type SlotId } from './data';
import type { GameState } from './state';

/** Bonus fra den bedste tier i en slot, fx 0.2 for T3. */
export function slotBonus(s: GameState, slot: SlotId): number {
  return gearBonus(s.gear[slot].best);
}

/** Lægger items i stashen og løfter den bedste tier, hvis det er en ny. */
export function addItems(s: GameState, slot: SlotId, tier: number, n = 1): void {
  if (n <= 0 || tier < 1 || tier > MAX_TIER) return;
  const g = s.gear[slot];
  g.stash[tier] = (g.stash[tier] ?? 0) + n;
  if (tier > g.best) g.best = tier;
}

export function canMerge(s: GameState, slot: SlotId, tier: number): boolean {
  return tier >= 1 && tier < MAX_TIER && (s.gear[slot].stash[tier] ?? 0) >= MERGE_COST;
}

/** 3 af en tier bliver til 1 af næste tier. Returnerer den nye tier eller 0, hvis det ikke kunne lade sig gøre. */
export function merge(s: GameState, slot: SlotId, tier: number): number {
  if (!canMerge(s, slot, tier)) return 0;
  const g = s.gear[slot];
  g.stash[tier] = (g.stash[tier] ?? 0) - MERGE_COST;
  addItems(s, slot, tier + 1);
  return tier + 1;
}
