import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { addItems, conquer, forge, mergeAll, newGame, openSlots, setAtlas, setCards, setRuns, slotStat } from '../../core/index';
import { prepareGear } from '../../../art/stjerneatlas/gear';
import { slotDef } from '../labels';
import { dropSource, stat, track } from './gear';

beforeEach(() => setAtlas(true));
afterEach(() => { setAtlas(false); setCards(false); setRuns(false); });

describe('Gear · Armory', () => {
  it('viser kun tilgængelige fundsteder og foretrækker en erobret node', () => {
    const s = newGame(29);
    expect(dropSource(s, 'weapon')?.id).toBe('glade');
    expect(dropSource(s, 'armor')).toBeUndefined();
    conquer(s, 'glade');
    expect(dropSource(s, 'armor')?.id).toBe('wolfrun');
    expect(dropSource(s, 'amulet')?.id).toBe('brook');
    expect(dropSource(s, 'shield')).toBeUndefined();
    conquer(s, 'hollow');
    expect(dropSource(s, 'armor')?.id).toBe('hollow');
  });

  it('forudsiger alle ni merges fra T1 til T10, også når de øvre tiers mangler en kopi', () => {
    const s = newGame(29);
    prepareGear(s, true);
    const weapon = track(s, slotDef('weapon'));
    expect(weapon.ready).toBe(9);
    expect(weapon.after).toBe(10);
    expect(weapon.tiers[8]).toMatchObject({ available: false, chain: true });
    expect(mergeAll(s, weapon.id)).toBe(weapon.ready);
    expect(s.gear.weapon.best).toBe(weapon.after);
    expect(s.gear.weapon.stash[10]).toBe(1);
  });

  it('viser det samlede resultat af kæder uden at bruge udstyr i forhåndsvisningen', () => {
    const s = newGame(29);
    prepareGear(s);
    const before = structuredClone(s.gear);
    const shown = openSlots(s).map(sl => track(s, sl));
    expect(s.gear).toEqual(before);
    expect(shown.map(t => [t.id, t.ready, t.after])).toEqual([
      ['weapon', 4, 5], ['armor', 1, 4], ['amulet', 1, 3], ['shield', 0, 5],
    ]);
    for (const item of shown) {
      expect(mergeAll(s, item.id)).toBe(item.ready);
      expect(s.gear[item.id].best).toBe(item.after);
      expect(track(s, item).ready).toBe(0);
    }
  });

  it('holder det aktuelle loft adskilt fra næste mulige Forge-bonus', () => {
    const s = newGame(29);
    prepareGear(s);
    const shield = slotDef('shield');
    const before = track(s, shield);
    const top = before.tiers[4]!;
    expect(top.blocked).toBe(true);
    expect(top.needsForge).toBe(6);
    const expected = stat(s, shield.id, 6, top.needsForge);
    expect(forge(s, shield.id)).toBe(true);
    const after = track(s, shield);
    expect(after.tiers.length).toBe(7);
    expect(after.after).toBe(6);
    expect(mergeAll(s, shield.id)).toBe(1);
    expect(expected).toBe('+' + slotStat(s, shield.id).toFixed(2));
  });

  it('respekterer tomme og fuldt opgraderede slots og forbruger aldrig T10', () => {
    const s = newGame(29);
    const item = slotDef('weapon');
    expect(track(s,item).best).toBe(0);
    s.mine.forge.weapon = 10;
    addItems(s, 'weapon', 10, 500);
    const top = track(s, item);
    expect(top.tiers).toHaveLength(10);
    expect(top.ready).toBe(0);
    expect(top.next).toBeNull();
    expect(top.tiers[9]!.needsForge).toBeUndefined();
  });
});
