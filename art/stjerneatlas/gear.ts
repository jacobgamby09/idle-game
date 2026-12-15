import { addItems, Decimal, openMine, type GameState, type SlotId } from '../../src/core/index';

/** Tre T1 giver det sidste T2 til en hel kæde frem til T5. I den sene prøve går kæden helt til T10. */
export function prepareGear(s: GameState, late = false) {
  function stock(slot: SlotId, tiers: number[]) {
    s.gear[slot].best = 0;
    s.gear[slot].stash.fill(0);
    tiers.forEach((amount, i) => addItems(s, slot, i + 1, amount));
  }
  stock('weapon', late ? [3, 4, 7, 11, 17, 26, 39, 59, 89] : [3, 4, 7, 11]);
  stock('armor', [2, 3, 8]);
  stock('amulet', [5, 2, 4]);
  stock('shield', [1, 2, 3, 6, 18]);
  openMine(s);
  s.mine.depth = late ? 3 : 2;
  if (late) s.mine.forge.weapon = 10;
  s.mine.forge.shield = 5;
  s.mine.ores[1] = 220;
  s.gold = new Decimal(14820);
}
