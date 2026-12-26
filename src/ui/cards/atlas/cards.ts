import {
  ATLAS, CARDS, CARD_LIST, CARD_SETS, PACKS, atlasNode, canUpgradeCard, cardDef, cardEffects, cardLevel, cardNeed,
  cardSetDef, deck, deckSlots, fxValue, setBonus, setOpen, setTier, zdDef,
  type CardId, type CardSetId, type CardStat, type GameState, type PackId,
} from '../../../core/index';
import { cardStatText } from '../../labels';

export const color: Record<PackId, string> = {
  starter: '#ffe2a1', standard: '#85eedb', offense: '#ff9380', survival: '#83c3ff', fortune: '#ffda90', mining: '#cba2ff',
};
export const scene: Record<PackId, string> = {
  starter: 'twilight-wide', standard: 'spire', offense: 'vault', survival: 'grove', fortune: 'twilight-wide', mining: 'caves',
};
export const short = (id: PackId) => id === 'standard' ? 'Standard' : id === 'starter' ? 'Starter' : cardSetDef(id).name.split(' ')[0];
export const shelf = (s: GameState) => PACKS.filter(p => p !== 'starter' || s.cards.stock[p] > 0);
export const odds = (id: PackId) => id === 'starter' ? [] : id === 'standard' ? CARDS.odds.standard : CARDS.odds.focused;
export const pct = (p: number) => +(p * 100).toFixed(1) + '%';
export const pool = (s: GameState, p: PackId) => p === 'starter' ? CARDS.starter.cards.map(cardDef)
  : CARD_LIST.filter(d => p === 'standard' ? setOpen(s, d.set) : d.set === p);
export function gate(s: GameState, p: PackId) {
  if (p === 'starter' || p === 'standard' || setOpen(s, p)) return '';
  const unlock = cardSetDef(p).opens;
  return 'dungeon' in unlock ? zdDef(unlock.dungeon).name : atlasNode('mine').name;
}

/** De tre trin viser den samlede bonus ved hvert mål, aldrig tre bonusser der skal lægges sammen. */
export function setProgress(s: GameState, id: CardSetId) {
  const set = cardSetDef(id);
  const items = CARD_LIST.filter(d => d.set === id);
  const tier = setTier(s, id);
  const steps = CARDS.setLevels.map((lv, k) => ({
    lv, got: items.filter(d => cardLevel(s, d.id) >= lv).length,
    value: set.bonus.value * CARDS.setTiers[k]!, done: tier > k, current: tier === k,
  }));
  return {
    ...set, items, steps, tier, active: setBonus(s, id), count: items.length, owned: steps[0]!.got,
    next: steps[tier], ready: items.filter(d => canUpgradeCard(s, d.id)).length,
  };
}
export type Progress = ReturnType<typeof setProgress>;
export const allSets = (s: GameState) => CARD_SETS.map(d => setProgress(s, d.id));

export function cardInfo(s: GameState, id: CardId) {
  const d = cardDef(id), level = cardLevel(s, id), copies = s.cards.copies[id], need = cardNeed(level);
  const set = setProgress(s, d.set);
  const milestone = set.next && set.next.lv === level + 1 && set.next.got === set.count - 1
    ? cardStatText(set.bonus.stat, set.next.value) : null;
  return {
    ...d, level, copies, need, milestone, effects: cardEffects(d, Math.max(1, level)),
    inDeck: deck(s).includes(id), ready: canUpgradeCard(s, id), maxed: level === CARDS.maxLevel,
  };
}

/** Forhåndsvis kun de aktive effekter som skiftes ud. De passive tal ændres aldrig af et bytte. */
export function trade(s: GameState, incoming: CardId, slot: number) {
  const outgoing = s.cards.presets[s.cards.preset]?.[slot];
  if (!outgoing || slot >= deckSlots(s) || !cardLevel(s, incoming) || deck(s).includes(incoming)) return null;
  const lines = (id: CardId) => cardDef(id).active.map(f => cardStatText(f.stat, fxValue(f, cardLevel(s, id))));
  return { outgoing, from: lines(outgoing), to: lines(incoming) };
}

/** De særlige enheder på fx Walk og Fast Track skal også vises i kolonnen med næste level. */
export function amount(stat: CardStat, value: number) {
  const text = cardStatText(stat, value);
  if (stat === 'fast' && !ATLAS.frontier) return text.split(' ').at(-1);
  return text.split(' ')[0] + (text.includes(' s ') ? ' s' : '');
}

/** Et valgt, tomt slot kan fyldes fra hele samlingen, uanset filtrene i listen bagved. */
export function availableCards(s: GameState) {
  const active = deck(s);
  return CARD_LIST.filter(d => cardLevel(s, d.id) > 0 && !active.includes(d.id));
}
