import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  CARD_LIST, CARDS, canOpenPack, cardBreakdown, cardLevel, cardsOwned, cardsReady, deck, deckSlots, equipCard,
  fromSave, newGame, openPack, packsStored, setAtlas, setBonus, setCards, setDeckPreset, setRuns, setTier, toSave, upgradeCard,
} from '../../../core/index';
import { prepareCards } from '../../../../art/stjerneatlas/cards';
import { amount, availableCards, cardInfo, gate, pool, setProgress, shelf, trade } from './cards';

beforeEach(() => setAtlas(true));
afterEach(() => { setAtlas(false); setCards(false); setRuns(false); });

describe('Cards i Stjerneatlas', () => {
  it('respekterer startpakken, sets og puljen af åbne kort', () => {
    const s = newGame(29);
    prepareCards(s,true);
    expect(deckSlots(s)).toBe(3);
    expect(gate(s, 'fortune')).toBe('Mossy Burrow');
    expect(gate(s, 'mining')).toBe('The Deep Mine');
    expect(pool(s,'standard')).toHaveLength(12);
    expect(pool(s,'starter').map(d => d.id)).toEqual(CARDS.starter.cards);
    expect(shelf(s).filter(id => canOpenPack(s,id))).toEqual(['starter']);
    expect(openPack(s,'starter')!.cards.every(c => c.isNew)).toBe(true);
    expect(cardsOwned(s)).toBe(3);
    expect(shelf(s)).not.toContain('starter');
    expect(packsStored(s)).toBe(0);
  });

  it('viser de rigtige puljer, kopier og garantier i Packs og Collection', () => {
    const s = newGame(29);
    prepareCards(s);
    expect(pool(s,'standard')).toEqual(CARD_LIST);
    expect(pool(s,'mining').every(d => d.set === 'mining')).toBe(true);
    expect(cardsOwned(s)).toBe(19);
    expect(packsStored(s)).toBe(9);
    expect(cardsReady(s)).toEqual(['slayer','swift','pick']);
    const result = openPack(s,'standard')!;
    expect(result.pity).toBe(true);
    expect(result.cards.at(-1)!.rarity).toBeGreaterThan(0);
    expect(packsStored(s)).toBe(8);
  });

  it('forudsiger det sidste løft til en sætbonus uden at bruge kopier', () => {
    const s = newGame(29);
    prepareCards(s);
    const original = structuredClone(s.cards);
    expect(setProgress(s,'offense').next).toMatchObject({lv: 3, got: 5});
    expect(cardInfo(s,'slayer').milestone).toBe('+30% Crit damage');
    expect(cardInfo(s,'swift').milestone).toBeNull();
    expect(s.cards).toEqual(original);
    expect(upgradeCard(s,'slayer')).toBe(true);
    expect(cardLevel(s,'slayer')).toBe(3);
    expect(setTier(s,'offense')).toBe(2);
    expect(setBonus(s,'offense')).toBeCloseTo(.3);
    expect(cardInfo(s,'slayer').milestone).toBeNull();
  });

  it('viser kun de to aktive effektsæt i et bytte og lader andre decks være i fred', () => {
    const s = newGame(29);
    prepareCards(s);
    const previous = structuredClone(s.cards), bonuses = cardBreakdown(s);
    expect(trade(s, 'arcane', 2)).toEqual({
      outgoing: 'keeneye', from: ['+5% Crit chance', '+21% Crit damage'],
      to: ['+26% Cooldown speed', '+21% Ability power'],
    });
    expect(trade(s,'arcane',4)).toBeNull();
    expect(trade(s,'blade',1)).toBeNull();
    expect(trade(s,'motherlode',1)).toBeNull();
    expect(s.cards).toEqual(previous);
    expect(equipCard(s,'arcane',2)).toBe(true);
    expect(deck(s)).toEqual(['blade','quickstep','arcane','heart']);
    expect(s.cards.presets.slice(1)).toEqual(previous.presets.slice(1));
    expect(cardBreakdown(s).passive).toEqual(bonuses.passive);
    expect(cardBreakdown(s).sets).toEqual(bonuses.sets);
  });

  it('fylder det valgte slot og viser kun ledige kort fra det aktuelle deck', () => {
    const s = newGame(29);
    prepareCards(s,true);
    expect(availableCards(s)).toEqual([]);
    openPack(s, 'starter');
    const card = CARDS.starter.cards[0]!;
    expect(availableCards(s)).toHaveLength(3);
    expect(equipCard(s, card, 2)).toBe(true);
    expect(s.cards.presets[0]!.slice(0, 3)).toEqual([null, null, card]);
    expect(availableCards(s).map(d => d.id)).not.toContain(card);
    setDeckPreset(s, 1);
    expect(availableCards(s)).toHaveLength(3);
  });

  it('bevarer packens indhold, sætløft, kortbytte og valgt deck i et gem', () => {
    const s = newGame(29);
    prepareCards(s);
    expect(openPack(s, 'standard')).not.toBeNull();
    expect(upgradeCard(s, 'slayer')).toBe(true);
    expect(equipCard(s, 'arcane', 2)).toBe(true);
    expect(setDeckPreset(s, 1)).toBe(true);
    const copy = fromSave(toSave(s, 0))!.state;
    expect(copy.cards.stock).toEqual(s.cards.stock);
    expect(copy.cards.copies).toEqual(s.cards.copies);
    expect(copy.cards.level).toEqual(s.cards.level);
    expect(copy.cards.presets).toEqual(s.cards.presets);
    expect(copy.cards.preset).toBe(1);
    expect(setTier(copy, 'offense')).toBe(2);
    expect(cardBreakdown(copy)).toEqual(cardBreakdown(s));
  });

  it('bevarer enheder og fortegn på særlige effekter', () => {
    expect(amount('walk',.15)).toBe('−0.15 s');
    expect(amount('fast',3)).toBe('3/20');
    setAtlas(true, 'frontier');
    expect(amount('fast',3)).toBe('+15%');
    expect(amount('forgeGold',.15)).toBe('−15%');
    expect(amount('shield',.2)).toBe('20%');
  });
});
