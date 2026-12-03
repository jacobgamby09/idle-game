// Køb af en Booster Pack fra UI'et: kernen giver kortene med det samme (buyPack), og resultatet lægges i ui.pack, så App viser åbningen på hele skærmen.
import { buyPack, type PackId } from '../../core/index';
import { game, save, ui } from '../game.svelte';

export const PACK_NAME: Record<PackId, string> = {
  starter: 'Starter Pack', standard: 'Standard Pack', offense: 'Offense Pack', survival: 'Survival Pack', fortune: 'Fortune Pack', mining: 'Mining Pack',
};

let seq = 0;
/** Køber og åbner en pack. Returnerer false, når den ikke kan købes. */
export function openPack(pack: PackId): boolean {
  const result = buyPack(game, pack);
  if (!result) return false;
  save();
  ui.pack = { result, n: ++seq };
  return true;
}
