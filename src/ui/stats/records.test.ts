import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { advance, cloneState, newGame, setAtlas, setCards, setRuns } from '../../core/index';
import { statsDemo } from '../../../art/stjerneatlas/stats';
import { changed, change, checkpoint, nextGoal, records } from './records';

beforeEach(() => setAtlas(true));
afterEach(() => { setAtlas(false); setCards(false); setRuns(false); });

describe('Stats · Chronicle og Logbook', () => {
  it('holder de låste systemer ude af begge visninger og målene', () => {
    const s = newGame(29);
    const book = records(s);
    expect(book.groups.map(g => g.name)).toEqual(['Adventure','World 1','Company']);
    expect(book.featured.map(r => r.key)).toEqual(['kills','gold','drops','levels']);
    for (const key of ['trophies','keys','wins','ore','forge','packs','scrolls']) {
      expect(book.byKey.has(key)).toBe(false);
      expect(book.goals.some(r => r.key === key)).toBe(false);
    }
  });

  it('viser samme total på tværs af ringe og lader ikke køb reducere optjent Gold eller Ore', () => {
    const { state:s } = statsDemo();
    const mark = checkpoint(s);
    s.gold = s.gold.minus(100);
    s.mine.ores[0] = 0;
    const book = records(s);
    expect(book.byKey.size).toBe(book.all.length);
    expect(book.byKey.get('nodes')).toMatchObject({
      value:book.atlas.reduce((n,r) => n + r.count,0), limit:book.atlas.reduce((n,r) => n + r.size,0),
    });
    expect(changed(book,mark)).toEqual([]);
    expect(book.featured.map(r => r.key)).toEqual(['kills','gold','wins','ore']);
  });

  it('sammenligner rigtig fremdrift med det valgte målepunkt og kan begynde forfra', () => {
    const { state, mark } = statsDemo();
    const s = cloneState(state);
    const start = checkpoint(s);
    const goal = nextGoal(s.lifetime.kills);
    expect(goal).toBe(50000);
    advance(s,600);
    const book = records(s);
    const wins = book.byKey.get('wins')!;
    expect(s.zd.wins).toEqual(state.zd.wins);
    expect(wins.lines!.reduce((n,line) => n + Number(line.value),0)).toBe(wins.value);
    expect(s.lifetime.kills).toBeGreaterThanOrEqual(goal);
    expect(change(book.byKey.get('kills')!,start)).toBe(s.lifetime.kills - state.lifetime.kills);
    expect(change(book.byKey.get('kills')!,mark)).toBeGreaterThan(s.lifetime.kills - state.lifetime.kills);
    const keys = changed(book,start).flatMap(g => g.rows.map(r => r.key));
    expect(keys).toEqual(expect.arrayContaining(['kills','gold','ore']));
    expect(keys).not.toContain('levels');
    expect(changed(book,checkpoint(s))).toEqual([]);
  });

  it('vælger det første runde mål, der stadig ligger foran spilleren', () => {
    expect([0,9,10,20,50,100,49999,50000].map(nextGoal)).toEqual([10,10,20,50,100,200,50000,100000]);
  });
});
