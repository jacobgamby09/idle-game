import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { addMastery, advance, masteryTotals, setAtlas, setCards, setRuns, type GameEvent } from '../../core/index';
import { masteryDemo, masteryWhileAway } from '../../../art/stjerneatlas/mastery';
import { huntingGround, masteryView, medalBook, progress, remaining, reward } from './collection';
import { amount, defaultTarget, farming, impact, setHint, totalText } from './impact';

beforeEach(() => setAtlas(true));
afterEach(() => { setAtlas(false); setCards(false); setRuns(false); });

describe('Mastery, Forecast og Trophy Board', () => {
  it('starter med åbne ringe og uden mål i en ny session', () => {
    const view = masteryView();
    view.folded.push('set:meadow');
    view.pin = view.detail = view.forecast = 'mob:wolf';
    expect(masteryView()).toEqual({folded:[],pin:null,detail:null,forecast:null});
  });

  it('finder alle tre trofæer fra offline-rapporten med de nye bonusser', () => {
    const { state, report } = masteryWhileAway();
    const book = medalBook(state);
    expect(report.trophies.map(t => t.id)).toEqual(['mob:wolf','set:meadow','set:world-1']);
    for (const t of report.trophies) {
      expect(book.byId.get(t.id)).toMatchObject({visible:true, tier:t.tier, current:'Bronze'});
    }
    expect(impact(book).rows.map(totalText)).toEqual(expect.arrayContaining(['+30.5%','+23%']));
  });

  it('samler sættenes bidrag i de præcise tal, der vises som aktive', () => {
    const book = medalBook(masteryDemo());
    const { rows } = impact(book);
    expect(rows.map(r => [r.name,totalText(r)])).toEqual([
      ['Damage','+23%'],['Health','+18%'],['Armor','+20%'],['Pierce','+20%'],['Gold','+30%'],['Gear drops','+1%'],
    ]);
    for (const r of rows) {
      expect(r.sources.reduce((sum,t) => sum + t.tier*t.def.step,0)).toBeCloseTo(r.current);
      expect(r.gain).toBe(0);
    }
    expect(setHint(book.rings[0]!)).toBe('Wolf needs Bronze');
  });

  it('viser samme før og efter i prognosen og det faktiske løft af tre trofæer', () => {
    const s = masteryDemo();
    const book = medalBook(s);
    const target = defaultTarget(book)!;
    const result = impact(book,target);
    expect(result.changed).toHaveLength(3);
    const delta = (sums: ReturnType<typeof impact>) => sums.rows.filter(r => r.gain).map(r =>
      [r.name,amount(r.before,r.key),amount(r.after,r.key)]);
    expect(delta(result)).toEqual([['Damage','+23%','+30.5%'],['Health','+18%','+23%']]);
    const ids: string[] = [];
    const events: GameEvent[] = [];
    addMastery(s,target.id,events,24);
    for (const e of events) if (e.t === 'trophy') ids.push(e.id);
    const after = medalBook(s);
    expect(delta(impact(after,after.byId.get(target.id),ids))).toEqual(delta(result));
    expect(delta(impact(after,after.byId.get(target.id)))).toEqual([['Damage','+30.5%','+33%']]);
  });

  it('lader et valg af Merges vise den ene ændring uden at røre spilleren', () => {
    const s = masteryDemo();
    const book = medalBook(s);
    const forecast = impact(book,book.byId.get('gear:merges'));
    expect(forecast.rows.filter(r => r.gain).map(r => amount(r.after,r.key))).toEqual(['+35%']);
    expect(s.mastery.merges).toBe(163);
    expect(s.heroes[0]!.target).toBe('sunny');
    expect(farming(s,book.byId.get('mob:wolf')!)).toEqual(['Aric at Sunny Meadow']);
    expect(farming(s,book.byId.get('mob:slime')!)).toEqual([]);
    expect(farming(s,book.byId.get('gear:merges')!)).toEqual([]);
  });

  it('viser en bonus på vej fra nul og stopper prognosen ved Gold', () => {
    const start = medalBook(masteryDemo('start'));
    expect(impact(start).rows).toHaveLength(0);
    expect(impact(start,defaultTarget(start)).rows).toMatchObject([{key:'gold',before:0,after:.05}]);
    const s = masteryDemo('late');
    advance(s,50);
    const full = medalBook(s);
    expect(impact(full,defaultTarget(full)).changed).toHaveLength(0);
  });

  it('lader den første kamp give en synlig bonus og holder ukendte monstre ude af listen', () => {
    const s = masteryDemo('start');
    const book = medalBook(s);
    expect(impact(book).rows).toHaveLength(0);
    expect(book.pending[0]!.name).toBe('Slime');
    expect(book.visible.some(t => t.name === 'Wraith')).toBe(false);
    expect(book.rings[0]!.members).toHaveLength(4);
    expect(book.rings[0]!.members.some(m => !m.visible)).toBe(true);
    advance(s,90);
    expect(impact(medalBook(s)).rows).toMatchObject([{name:'Gold',current:.05}]);
  });

  it('viser marginal bonus, samlet effekt og begge sæt før og efter et samtidigt løft', () => {
    const s = masteryDemo();
    const before = medalBook(s);
    const wolf = before.pending[0]!;
    expect(progress(wolf)).toBe('976 / 1,000 kills');
    expect(remaining(wolf)).toBe('24 more kills');
    expect(reward(wolf)).toBe('+2.5% Damage');
    expect(wolf.linked.map(d => d.id)).toEqual(['set:meadow','set:world-1']);
    expect(impact(before,wolf).rows.filter(r => r.gain).map(r => amount(r.gain,r.key))).toEqual(['+7.5%','+5%']);
    expect(before.rings.map(r => r.members.length)).toEqual([4,3,2]);
    expect(progress(before.worlds[0]!)).toBe('8 / 9 at Bronze');
    advance(s,50);
    const after = medalBook(s);
    expect(after.earned).toBe(before.earned + 3);
    expect(after.byId.get(wolf.id)!.linked).toHaveLength(0);
    const rows = impact(after).rows;
    expect(rows.map(r => [r.name,totalText(r)])).toEqual(expect.arrayContaining([['Damage','+30.5%'],['Health','+23%']]));
    expect(rows.find(r => r.key === 'health')!.sources.map(t => t.name)).toContain('Ring 1 set');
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
