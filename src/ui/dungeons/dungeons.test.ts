import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  ZDUNGEONS, advance, autoOpen, enterDelve, fromSave, leaveDelve, setAtlas, setAuto, setCards, setRuns, toSave,
  zdCollected, zdOpen, zdWait, type GameEvent,
} from '../../core/index';
import { dungeonDemo } from '../../../art/stjerneatlas/dungeons';
import { activity, destinations, entryBlock, landmark, trophies } from './dungeons';

beforeEach(() => setAtlas(true));
afterEach(() => { setAtlas(false); setCards(false); setRuns(false); });

describe('Dungeons i Stjerneatlas', () => {
  it('viser kun åbne steder med manglende fund og bevarer den rigtige Atlas-indgang', () => {
    const s = dungeonDemo(true);
    expect(destinations(s,false)).toEqual(ZDUNGEONS);
    expect(destinations(s,true).map(x => x.id)).toEqual(['burrow']);
    for (const d of ZDUNGEONS) {
      expect(landmark(d.id).opens).toBe(d.id);
      expect(zdOpen(s,d.id)).toBe(d.id === 'burrow');
    }
    expect(entryBlock(s,s.heroes[0]!,'vault')).toBe('Locked');
  });

  it('bygger Hunt og Drop Table af de samme unikke drops og egne bedste fund', () => {
    const s = dungeonDemo();
    const before = structuredClone(s.zd);
    expect(destinations(s,true).map(x => x.id)).toEqual(['crypt','grove','vault']);
    const all = ZDUNGEONS.flatMap(d => trophies(s,d.id));
    expect(all).toHaveLength(10);
    expect(all.filter(x => x.owned)).toHaveLength(5);
    for (const d of ZDUNGEONS) {
      expect(trophies(s,d.id).filter(x => x.owned)).toHaveLength(zdCollected(s,d.id));
    }
    expect(trophies(s,'crypt').find(x => !x.owned)).toMatchObject({name:'Momentum Strike',chance:.07,stone:true});
    expect(trophies(s,'burrow')[0]).toMatchObject({owned:true,line:'+10%'});
    expect(s.zd).toEqual(before);
  });

  it('fjerner den fulde samling fra Missing only og bevarer alle fund i Portal efter genindlæsning', () => {
    const s = dungeonDemo();
    s.zd.keystones.momentum = true;
    s.zd.roll.momentum = .72;
    expect(destinations(s,true).map(x => x.id)).toEqual(['grove','vault']);
    const copy = fromSave(toSave(s,Date.now()))!.state;
    expect(destinations(copy,true)).toEqual(destinations(s,true));
    expect(destinations(copy,false)).toEqual(ZDUNGEONS);
    expect(trophies(copy,'crypt')).toEqual(trophies(s,'crypt'));
    expect(trophies(copy,'crypt').every(t => t.owned)).toBe(true);
    for (const h of copy.heroes) expect(h.dungeonAbilities).toEqual(h.abilities);
  });

  it('skelner mellem en reserveret Key og et tomt lager, også fra minen', () => {
    const s = dungeonDemo();
    const [a,b] = s.heroes;
    s.zd.keys = 1;
    expect(activity(b!)).toBe('Mining');
    expect(enterDelve(s,a!,'crypt')).toBe(true);
    expect(entryBlock(s,b!,'grove')).toBe('All Keys in use');
    expect(leaveDelve(s,a!)).toBe(true);
    expect(s.zd.keys).toBe(1);
    expect(entryBlock(s,b!,'crypt')).toBe('');
    expect(enterDelve(s,b!,'crypt')).toBe(true);
    expect(activity(b!)).toBe('Crypt · Room 1');
    advance(s,30);
    expect(entryBlock(s,a!,'crypt')).toBe('No Keys');
  });

  it('lader den første gratis sejr åbne Auto-Repeat og sætte en pause', () => {
    const s = dungeonDemo(true), h = s.heroes[0]!;
    const ev: GameEvent[] = [];
    expect(setAuto(s,h,'burrow')).toBe(false);
    expect(enterDelve(s,h,'burrow')).toBe(true);
    advance(s,30,undefined,ev);
    expect(ev.find(e => e.t === 'delve')).toMatchObject({won:true, free:true, scrolls:20});
    expect(autoOpen(s,'burrow')).toBe(true);
    expect(zdWait(s,'burrow')).toBeGreaterThan(0);
    expect(entryBlock(s,h,'burrow')).toBe('On cooldown');
    expect(s.zd.keys).toBe(0);
  });

  it('bruger kun en Key ved sejr og fjerner en ordre ved tilbagetog', () => {
    const s = dungeonDemo(), h = s.heroes[0]!;
    expect(setAuto(s,h,'crypt')).toBe(true);
    expect(enterDelve(s,h,'crypt')).toBe(true);
    expect(leaveDelve(s,h)).toBe(true);
    expect(h.auto).toBeNull();
    expect(s.zd.keys).toBe(8);
    expect(enterDelve(s,h,'crypt')).toBe(true);
    advance(s,12);
    expect(s.zd.keys).toBe(7);
  });
});
