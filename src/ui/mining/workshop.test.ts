import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  DEPTHS, SLOTS, advance, buyMineUp, challengeMineBoss, forge, leaveMine, mineUpCost, sendToMine,
  setAtlas, setCards, setRuns, socketGem,
} from '../../core/index';
import { miningDemo } from '../../../art/stjerneatlas/mining';
import { floorInfo, floors, plan, seat, stationed } from './workshop';

beforeEach(() => setAtlas(true));
afterEach(() => { setAtlas(false); setCards(false); setRuns(false); });

describe('Mining og The Forge', () => {
  it('respekterer låste etager og skjuler køb med ukendt Ore', () => {
    const s = miningDemo('start');
    expect(floors(s).map(d => d.name)).toEqual(['Copper']);
    expect(floorInfo(s,DEPTHS[0]!)).toMatchObject({ status:'veins',count:109 });
    expect(sendToMine(s,s.heroes[0]!,2)).toBe(false);
    s.mine.forge.weapon = 3;
    expect(plan(s,SLOTS[0]!)).toMatchObject({ shut:true,can:false,socket:true });
  });

  it('viser samme minearbejdere efter flytning, hjemkald og køb', () => {
    const s = miningDemo(), h = s.heroes[1]!;
    expect(stationed(h,2)).toBe(true);
    expect(sendToMine(s,h,1)).toBe(true);
    expect(floorInfo(s,DEPTHS[0]!).miners).toEqual([h]);
    expect(floorInfo(s,DEPTHS[1]!).miners).toEqual([]);
    const c = mineUpCost(s,'pick'), before = s.mine.ores[c.ore]!;
    expect(buyMineUp(s,'pick')).toBe(true);
    expect(s.mine.ores[c.ore]).toBe(before-c.amount);
    expect(leaveMine(s,h)).toBe(true);
    expect(stationed(h,1)).toBe(false);
  });

  it('lader den foreslåede helt kæmpe gennem barrikaden og åbne den næste etage', () => {
    const s = miningDemo(), d = DEPTHS[1]!;
    const f = floorInfo(s,d);
    expect(f.status).toBe('ready');
    expect(f.best?.name).toBe('Aric');
    expect(challengeMineBoss(s,f.best!,2)).toBe(true);
    expect(floorInfo(s,d).fighter).toBe(f.best);
    expect(floorInfo(s,d).best).toBeUndefined();
    advance(s,180);
    expect(floorInfo(s,d).status).toBe('defeated');
    expect(floors(s)).toHaveLength(3);
  });

  it('viser næste milepæl, afstand og aktuel effekt på alle Forge-levels', () => {
    const s = miningDemo('late');
    for (let level = 0; level <= 10; level++) {
      s.mine.forge.weapon = level;
      const p = plan(s,SLOTS[0]!);
      const next = [3,6,10].find(at => at > level);
      expect(p.next?.at).toBe(next);
      expect(p.remaining).toBe(next ? next - level : 0);
      expect(p.socket).toBe(level >= 3);
      expect(p.cap).toBe(level < 6 ? 5 : level < 10 ? 7 : 10);
      expect(p.bonus).toBe(level * 4);
      expect(p.after).toBe(Math.min(10,level + 1) * 4);
    }
  });

  it('viser det næste tierloft og det korrekte forbrug af Gold og Ore', () => {
    for (const [phase,level,cap] of [['middle',6,7],['late',10,10]] as const) {
      const s = miningDemo(phase), slot = SLOTS[0]!;
      const preview = plan(s,slot);
      const c = preview.cost!, ore = s.mine.ores[c.ore]!, gold = s.gold;
      expect(preview.next?.at).toBe(level);
      expect(forge(s,slot.id)).toBe(true);
      expect(s.mine.ores[c.ore]).toBe(ore-c.amount);
      expect(s.gold.eq(gold.sub(c.gold))).toBe(true);
      expect(plan(s,slot)).toMatchObject({ level,cap,bonus:preview.after });
      if (level === 10) expect(plan(s,slot).cost).toBeNull();
    }
  });

  it('åbner en socket på level 3 og flytter en Gem uden at kopiere den', () => {
    const s = miningDemo();
    expect(socketGem(s,'amulet','ruby')).toBe(false);
    expect(seat(s,SLOTS,'ruby')?.id).toBe('weapon');
    expect(forge(s,'amulet')).toBe(true);
    expect(socketGem(s,'amulet','ruby')).toBe(true);
    expect(seat(s,SLOTS,'ruby')?.id).toBe('amulet');
    expect(plan(s,SLOTS[0]!).gem).toBeUndefined();
    expect(socketGem(s,'amulet',null)).toBe(true);
    expect(seat(s,SLOTS,'ruby')).toBeUndefined();
    expect(s.mine.gems.ruby).toBeDefined();
  });
});
