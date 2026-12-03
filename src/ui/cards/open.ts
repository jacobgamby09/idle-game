// Cards-skærmenes fælles handlinger: køb af en Booster Pack (kernen giver kortene med det samme i buyPack, og resultatet lægges i ui.pack,
// så App viser åbningen på hele skærmen), den manuelle opgradering og et kort ind i eller ud af decket.
import { buyPack, cardDef, cardLevel, deck, deckLocked, equipCard, unequipCard, upgradeCard, type CardId, type PackId } from '../../core/index';
import { game, save, ui } from '../game.svelte';
import { toast } from '../toasts.svelte';

export const PACK_NAME: Record<PackId, string> = {
  starter: 'Starter Pack', standard: 'Standard Pack', offense: 'Offense Pack', survival: 'Survival Pack', fortune: 'Fortune Pack', mining: 'Mining Pack',
};

let seq = 0;
/** Køber og åbner en pack. Returnerer false, når den ikke kan købes. */
export function openPack(pack: PackId): boolean {
  const result = buyPack(game, pack);
  if (!result) return false;
  save();
  ui.card = null;
  ui.pack = { result, n: ++seq };
  return true;
}

/** Den manuelle opgradering. Beskeden springes over, når noget dækker skærmen (åbningen af en pack eller kortets ark), for dér ses det nye level på kortet. */
export function upgrade(id: CardId): boolean {
  if (!upgradeCard(game, id)) return false;
  save();
  if (!ui.pack && !ui.card) toast(`<b>${cardDef(id).name}</b> · Lv ${cardLevel(game, id)}`, 2600);
  return true;
}

/**
 * Et kort ind i eller ud af decket: sidder det der, tages det ud, og ellers sættes det i det første tomme slot.
 * 'locked' er et bossforsøg i gang, og 'full' er et deck uden tomme slots.
 */
export function toggleDeck(id: CardId): 'in' | 'out' | 'full' | 'locked' {
  if (deckLocked(game)) return 'locked';
  if (deck(game).includes(id)) { unequipCard(game, id); save(); return 'out'; }
  if (!equipCard(game, id)) return 'full';
  save();
  return 'in';
}
