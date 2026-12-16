import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { advance, cloneState, conquer, fromSave, newGame, offlineProgress, setAtlas, setCards, setRuns, stockPack, toSave } from '../../core/index';
import { statsDemo } from '../../../art/stjerneatlas/stats';
import { changed, change, checkpoint, nextGoal, records, statsView } from './records';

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

  it('tæller ikke fire utilgængelige Ascension-trin efter Meadow Brute og bevarer ældre trofæer', () => {
    const s = newGame(29);
    s.mastery.open = true;
    const before = records(s).byKey.get('trophies')!;
    s.defeated['meadow-boss'] = true;
    expect(records(s).byKey.get('trophies')!.limit).toBe(before.limit);
    s.mastery.ascensions = 1;
    expect(records(s).byKey.get('trophies')).toMatchObject({value:before.value+1, limit:before.limit!+4});
  });

  it('bevarer målepunktet gennem genindlæsning og tæller kun spillet offline-tid med', () => {
    const { state:s } = statsDemo();
    const mark = checkpoint(s);
    const raw = JSON.stringify({mark, goal:'ore', target:10000});
    const back = fromSave(toSave(s,1))!.state;
    const view = statsView(back,raw);
    expect(view).toMatchObject({mark,goal:'ore',target:10000,logbook:false,only:false});
    const report = offlineProgress(back,1800,600);
    expect(back.time - view.mark.time).toBeCloseTo(report.seconds);
    expect(change(records(back).byKey.get('kills')!,view.mark)).toBe(report.kills);
    expect(change(records(back).byKey.get('ore')!,view.mark)).toBeGreaterThan(0);
    expect(statsView(back,raw).mark).toEqual(mark);
  });

  it('skifter ikke selv mål ved en opnået milepæl eller et nyt målepunkt', () => {
    const s = newGame(29);
    advance(s,600);
    const mark = checkpoint(s);
    expect(mark.values.kills).toBeGreaterThan(10);
    const view = statsView(s,JSON.stringify({mark,goal:'kills',target:10}));
    expect(view.target).toBe(10);
    expect(changed(records(s),view.mark)).toEqual([]);
  });

  it('tæller fremgang fra nul for et system, der åbnede efter målepunktet', () => {
    const s = newGame(29);
    const mark = checkpoint(s);
    expect(mark.values.packs).toBeUndefined();
    conquer(s,'cards');
    stockPack(s,'starter');
    const view = statsView(s,JSON.stringify({mark,goal:'packs',target:10}));
    expect(view.goal).toBe('packs');
    expect(change(records(s).byKey.get('packs')!,view.mark)).toBe(1);
  });

  it('starter forfra ved nyt spil, et ulæseligt målepunkt eller tællere fra en nyere konto', () => {
    const s = newGame(29);
    const empty = statsView(s);
    const other = {mark:checkpoint(s), goal:'wins',target:50};
    other.mark.values.kills = 100;
    for (const raw of ['{','null','{}',JSON.stringify(other),JSON.stringify({mark:{time:1,values:{kills:0}}})]) {
      expect(statsView(s,raw)).toEqual(empty);
    }
    expect(statsView(s,JSON.stringify({...other,mark:checkpoint(s)}))).toEqual(empty);
  });
});
