import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  ATLAS, ATLAS_NODES, atlasNear, conquer, conquered, fromSave, newGame, nodeOpen,
  nodeState, setAtlas, setCards, setRuns, toSave,
} from '../core/index';
import { atlasLocation, currentRing, goalNode, ringBosses, routeTo } from './goal';

beforeEach(() => setAtlas(true));
afterEach(() => { setAtlas(false); setCards(false); setRuns(false); });

describe('Tracked goal', () => {
  it('placerer en helt ved dens aktuelle aktivitet uden at flytte farm-målet', () => {
    const h = newGame(23).heroes[0]!;
    expect(atlasLocation(h).id).toBe(ATLAS.start);
    h.fight.mode = 'mine';
    expect(atlasLocation(h).id).toBe('mine');
    h.fight.mode = 'dungeon';
    h.fight.delve = 'burrow';
    expect(atlasLocation(h).id).toBe('burrow');
    h.fight.mode = 'boss';
    h.fight.boss = 'meadow-boss';
    expect(atlasLocation(h).id).toBe('brute');
    expect(h.target).toBe(ATLAS.start);
  });
  it('følger ringens boss, også efter et gem, men respekterer et valg til farming', () => {
    const s = newGame(23);
    expect(goalNode(s, null)?.id).toBe('brute');
    expect(currentRing(s)).toBe(1);
    conquer(s, ATLAS.start);
    conquer(s, 'brute');
    const copy = fromSave(toSave(s, 1000))!.state;
    expect(currentRing(copy)).toBe(2);
    expect(goalNode(copy, null)?.id).toBe('elder');
    expect(goalNode(copy, ATLAS.start)?.id).toBe(ATLAS.start);
  });

  it('ignorerer skjulte og ukendte mål og tillader synlige Landmarks', () => {
    const s = newGame(7);
    expect(nodeState(s, 'sunny')).toBe('fog');
    expect(goalNode(s, 'sunny')?.id).toBe('brute');
    expect(goalNode(s, 'removed')?.id).toBe('brute');
    expect(goalNode(s, 'hero2')?.id).toBe('hero2');
    expect(routeTo(s, 'removed')).toEqual([]);
  });

  it('giver en sammenhængende vej til hver boss uden at ændre kø eller save', () => {
    const s = newGame(7);
    for (const boss of ringBosses) {
      const before = JSON.stringify(toSave(s, 1000));
      const path = routeTo(s, boss.id);
      expect(path.at(-1)).toBe(boss.id);
      for (let i = 1; i < path.length; i++) expect(atlasNear(path[i - 1]!)).toContain(path[i]);
      expect(JSON.stringify(toSave(s, 1000))).toBe(before);
      const first = path.find(id => !conquered(s, id))!;
      expect(nodeOpen(s, first)).toBe(true);
      for (const id of path) {
        if (!conquered(s, id)) expect(nodeOpen(s, id)).toBe(true);
        conquer(s, id);
      }
      expect(routeTo(s, boss.id)).toEqual([boss.id]);
    }
  });

  it('giver et sidste mål efter The Warden og lader et fuldt kort være færdigt', () => {
    const s = newGame(7);
    for (const n of ATLAS_NODES) if (n.id !== 'brook') conquer(s, n.id);
    expect(goalNode(s, null)?.id).toBe('brook');
    conquer(s, 'brook');
    expect(goalNode(s, null)).toBeUndefined();
    expect(currentRing(s)).toBe(4);
  });
});
