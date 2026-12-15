import {
  ATLAS_NODES, CARD_LIST, CARDS, cardNeed, conquer, giveCard, openMine, openPack, setDeck,
  stockPack, upgradeCard, type CardId, type GameState,
} from '../../src/core/index';

/** Isoleret prøve. Alle levels og decks sættes med spillets egne handlinger. */
export function prepareCards(s: GameState, starter = false) {
  for (const n of ATLAS_NODES) if (n.at <= (starter ? 14 : 150)) conquer(s, n.id);
  s.mastery.open = true;
  stockPack(s, 'starter');
  if (starter) return;
  openPack(s, 'starter');
  openMine(s);
  // Boss Slayer er det sidste kort, der mangler Lv 3 for at hæve sættets bonus.
  const cards: Partial<Record<CardId, [number, number]>> = {
    blade: [4, 3], quickstep: [3, 4], keeneye: [3, 2], breaker: [3, 3], slayer: [2, 3], arcane: [3, 0],
    heart: [3, 3], campfire: [2, 2], guard: [1, 1], swift: [2, 4], vanguard: [1, 1],
    pouch: [2, 2], study: [2, 0], greed: [1, 1], spoils: [1, 0],
    pick: [3, 5], cart: [2, 1], radar: [1, 1], craft: [1, 0],
  };
  for (const { id } of CARD_LIST) {
    const row = cards[id];
    if (!row) continue;
    const [level, extra] = row;
    if (!s.cards.level[id]) giveCard(s, id);
    for (let lv = 1; lv < level; lv++) {
      giveCard(s, id, cardNeed(lv));
      upgradeCard(s, id);
    }
    if (extra) giveCard(s, id, extra);
  }
  setDeck(s, ['blade', 'quickstep', 'keeneye', 'heart'], 0);
  setDeck(s, ['guard', 'slayer', 'arcane'], 1);
  setDeck(s, ['pick', 'cart', 'radar', 'craft'], 2);
  stockPack(s, 'standard', 3 - s.cards.stock.standard);
  stockPack(s, 'offense', 2);
  stockPack(s, 'survival');
  stockPack(s, 'fortune');
  stockPack(s, 'mining', 2);
  // Gør statistikken for fundne packs konsistent med antallet af prøvekort.
  const copies = CARD_LIST.reduce((n, d) => n + s.cards.got[d.id], 0);
  s.cards.packs.standard = Math.ceil(copies / CARDS.size) - 1;
  s.cards.found += s.cards.packs.standard;
  s.cards.dry = CARDS.pity;
}
