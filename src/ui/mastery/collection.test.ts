import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { addMastery, advance, masteryTotals, setAtlas, setCards, setRuns } from '../../core/index';
import { masteryDemo } from '../../../art/stjerneatlas/mastery';
import { gains, huntingGround, medalBook, progress, remaining, reward } from './collection';

beforeEach(() => setAtlas(true));
afterEach(() => { setAtlas(false); setCards(false); setRuns(false); });

describe('Mastery i Monument og Tracker', () => {
  it('lader den første kamp give en synlig bonus og holder ukendte monstre ude af listen', () => {
    const s = masteryDemo('start');
    const book = medalBook(s);
    expect(book.active).toHaveLength(0);
    expect(book.pending[0]!.name).toBe('Slime');
    expect(book.visible.some(t => t.name === 'Wraith')).toBe(false);
    expect(book.rings[0]!.members).toHaveLength(4);
    expect(book.rings[0]!.members.some(m => !m.visible)).toBe(true);
    advance(s,90);
    expect(medalBook(s).active[0]?.text).toBe('+5% Gold');
  });

  it('viser marginal bonus, samlet effekt og begge sæt før og efter et samtidigt løft', () => {
    const s = masteryDemo();
    const before = medalBook(s);
    const wolf = before.pending[0]!;
    expect(progress(wolf)).toBe('976 / 1,000 kills');
    expect(remaining(wolf)).toBe('24 more kills');
    expect(reward(wolf)).toBe('+2.5% Damage');
    expect(wolf.linked.map(d => d.id)).toEqual(['set:meadow','set:world-1']);
    expect(gains([wolf.def,...wolf.linked])).toBe('+7.5% Damage · +5% Health');
    expect(before.rings.map(r => r.members.length)).toEqual([4,3,2]);
    expect(progress(before.worlds[0]!)).toBe('8 / 9 at Bronze');
    advance(s,50);
    const after = medalBook(s);
    expect(after.earned).toBe(before.earned + 3);
    expect(after.byId.get(wolf.id)!.linked).toHaveLength(0);
    expect(after.active.map(a => a.text)).toEqual(expect.arrayContaining(['+30.5% Damage','+23% Health']));
    expect(after.active.find(a => a.text.endsWith('Health'))!.sources.map(t => t.name)).toContain('Ring 1 set');
    expect(after.earned).toBe(masteryTotals(s).earned);
  });

  it('tilskriver kun et sæt til et monster, der selv kan fuldende det', () => {
    const s = masteryDemo();
    s.mastery.kills.bat = 95;
    expect(medalBook(s).byId.get('mob:wolf')!.linked.map(d => d.id)).toEqual(['set:meadow']);
    expect(medalBook(s).byId.get('mob:bat')!.linked.map(d => d.id)).toEqual(['set:caves','set:world-1']);
    addMastery(s,'mob:bat',undefined,5);
    expect(medalBook(s).byId.get('mob:bat')!.linked.map(d => d.id)).toEqual(['set:caves']);
  });

  it('finder kun åbne steder med samme monster og lader ruten ligge', () => {
    const s = masteryDemo();
    const h = s.heroes[0]!;
    const book = medalBook(s);
    h.queue = ['glen'];
    expect(huntingGround(s,book.byId.get('mob:wolf')!)?.id).toBe('sunny');
    expect(huntingGround(s,book.byId.get('mob:slime')!)?.id).toBe('glade');
    expect(huntingGround(masteryDemo('start'),book.byId.get('mob:wraith')!)).toBeUndefined();
    expect(h.target).toBe('sunny');
    expect(h.queue).toEqual(['glen']);
  });

  it('tæller de tilgængelige trin helt til Gold og medtager gemte Ascensions', () => {
    const s = masteryDemo('late');
    advance(s,50);
    const book = medalBook(s);
    expect(book.pending).toHaveLength(0);
    expect(book.gold).toHaveLength(book.size);
    expect(book.earned).toBe(book.total);
    expect(book.counts.every(c => c.count === book.size)).toBe(true);
    expect(book.worlds[0]!.have).toBe(9);
    s.mastery.ascensions = 1;
    const legacy = medalBook(s);
    expect(legacy.total).toBe(masteryTotals(s).total);
    expect(legacy.earned).toBe(masteryTotals(s).earned);
    expect(legacy.pending[0]!.def.group).toBe('ascension');
  });
});
