// Cards-skærmenes fælles handlinger: køb af en Booster Pack (kernen giver kortene med det samme i buyPack, og resultatet lægges i ui.pack,
// så App viser åbningen på hele skærmen), den manuelle opgradering og et kort ind i eller ud af decket.
import { ATLAS, buyPack, openPack as openStocked, packsStored, PACKS, canOpenPack, cardDef, cardLevel, deck, deckLocked, equipCard, unequipCard, upgradeCard, type CardId, type PackId } from '../../core/index';
import { game, save, ui } from '../game.svelte';
import { toast } from '../toasts.svelte';

export const PACK_NAME: Record<PackId, string> = {
  starter: 'Starter Pack', standard: 'Standard Pack', offense: 'Offense Pack', survival: 'Survival Pack', fortune: 'Fortune Pack', mining: 'Mining Pack',
};

let seq = 0;
/**
 * Åbner en pack. Atlas: packen tages fra lageret (Booster Packs dropper og købes ikke). Før Atlas blev den købt for Gold.
 * Returnerer false, når den ikke kan åbnes.
 */
export function openPack(pack: PackId): boolean {
  const result = ATLAS.on ? openStocked(game, pack) : buyPack(game, pack);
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

/** Atlas: den næste pack på lageret, der kan åbnes (samme slags først), eller null, når lageret er tomt. Til "Open another" efter en åbning. */
export function nextStocked(after: PackId): PackId | null {
  if (canOpenPack(game, after)) return after;
  return PACKS.find(p => canOpenPack(game, p)) ?? null;
}
export const stocked = (): number => packsStored(game);
