import { addItems, Decimal, openMine, type GameState, type SlotId } from '../../src/core/index';

/** Samme udgangspunkt i de to prøver. Tre T1 giver det sidste T2 til en hel kæde frem til T5. */
export function prepareGear(s: GameState) {
  function stock(slot: SlotId, tiers: number[]) {
    s.gear[slot].best = 0;
    s.gear[slot].stash.fill(0);
    tiers.forEach((amount, i) => addItems(s, slot, i + 1, amount));
  }
  stock('weapon', [3, 4, 7, 11]);
  stock('armor', [2, 3, 8]);
  stock('amulet', [5, 2, 4]);
  stock('shield', [1, 2, 3, 6, 18]);
  openMine(s);
  s.mine.depth = 2;
  s.mine.forge.shield = 5;
  s.mine.ores[1] = 220;
  s.gold = new Decimal(14820);
}
