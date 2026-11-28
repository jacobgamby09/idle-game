// Endless Dungeon som enkelt-bosser (runde 1 af planen fra 27. nov. 2026): et Floor er én boss-kamp uden rum foran.
// Det er spillets egen model siden 28. nov. 2026 (The Spire). Kontakten DUNGEON.floors.solo.on kan slukkes af simulatoren (--rooms).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  DUNGEON, addPoint, advance, chestTuning, dungeonReach, dungeonRunner, enterDungeon, floorAnchor, floorClear, floorDef, floorInfo, floorPower, floorRooms,
  mountTuning, newGame, roomKey, setSoloModel, startOpening, type GameEvent, type GameState,
} from './index';

const play = (s: GameState, ev: GameEvent[] = []): number => {
  let t = 0;
  for (; dungeonRunner(s) && t < 300; t += 0.05) advance(s, 0.05, 0.05, ev);
  return t;
};

describe('enkelt-bosser i Endless Dungeon', () => {
  const mount = mountTuning.chance;
  beforeEach(() => { mountTuning.chance = 0; chestTuning.on = false; });
  afterEach(() => { setSoloModel(true); mountTuning.chance = mount; chestTuning.on = true; });

  it('er tændt i spillet, og med kontakten slukket har et Floor sine rum igen', () => {
    expect(DUNGEON.floors.solo.on).toBe(true);
    expect([floorRooms(1), floorRooms(3)]).toEqual([1, 1]);
    setSoloModel(false);
    expect([floorRooms(1), floorRooms(3)]).toEqual([5, 10]);
  });

  it('et Floor er én kamp mod en boss på Guardianens power, med Floor\'ets liv og skade', () => {
    setSoloModel(false);
    const before = floorDef(roomKey(7, 1));
    setSoloModel(true);
    expect([floorRooms(1), floorRooms(7), floorRooms(20)]).toEqual([1, 1, 1]);
    const boss = floorDef(roomKey(7, 1)), t = DUNGEON.floors.solo.tune[7]!;
    expect(boss.guard).toBe(true);
    // Samme power som dagens Guardian: livet er en mob på den power gange Floor'ets faktor, og skaden ligeså.
    const mobHp = 28 * 1.5 ** floorPower(floorAnchor(7)), mobDmg = 3.5 * 1.5 ** floorPower(floorAnchor(7));
    expect(boss.hp).toBeCloseTo(mobHp * t.hp, 6);
    expect(boss.dmg).toBeCloseTo(mobDmg * t.dmg, 6);
    // Kontakten rydder de fjender, der er regnet ud, så rummene ikke hænger ved.
    expect(boss.hp).not.toBe(before.hp);
    setSoloModel(false);
    expect(floorDef(roomKey(7, 1)).hp).toBe(before.hp);
  });

  it('bossen har temaets egenskaber, en mobs Regenerating er sat ned, og Floor 20 er stadig Warden\'s Shade', () => {
    setSoloModel(true);
    // Floor 8 har Treant som tema (Regenerating 3 % pr. sekund hos mobben).
    expect(floorDef(roomKey(8, 1)).regen).toBeCloseTo(0.03 * DUNGEON.floors.solo.regen, 9);
    expect(floorDef(roomKey(9, 1)).swift).toBe(true);
    const last = floorDef(roomKey(20, 1));
    expect([last.name, last.look, last.enrage, last.armor > 0]).toEqual(["Warden's Shade", 'warden-1', true, true]);
    expect(floorInfo(6).unlock?.id).toBe('ascension');
  });

  it('åbningen ligger fast: helten på Lv 1 falder til Floor 1\'s boss efter 12 til 15 sekunder', () => {
    setSoloModel(true);
    for (let seed = 1; seed <= 40; seed++) {
      const s = newGame(seed), ev: GameEvent[] = [];
      expect(startOpening(s)).toBe(true);
      const t = play(s, ev);
      const end = ev.find(e => e.t === 'dungeonEnd');
      expect(end).toMatchObject({ room: 0, from: 1, record: false });
      expect(end).not.toHaveProperty('won');
      expect(s.dungeon.record).toBe(0);
      expect(t).toBeGreaterThan(12);
      expect(t).toBeLessThan(15);
    }
  });

  it('Floor 1 falder på Lv 3 med to points, og et vundet Floor giver Gold og XP én gang', () => {
    setSoloModel(true);
    for (let seed = 1; seed <= 20; seed++) {
      const s = newGame(seed), h = s.heroes[0]!, ev: GameEvent[] = [];
      s.dungeon.seen = true;
      h.level = 3;
      addPoint(h, 'might'); addPoint(h, 'might');
      enterDungeon(s, h);
      play(s, ev);
      expect(s.dungeon.record).toBe(1);
      const won = ev.find(e => e.t === 'floor');
      expect(won).toMatchObject({ floor: 1, first: true });
      expect((won as { gold: number }).gold).toBeGreaterThan(0);
    }
  });

  it('READY bruger enkelt-bossernes egen margin', () => {
    setSoloModel(true);
    const s = newGame(1), h = s.heroes[0]!;
    s.dungeon.seen = true;
    // Find et level, hvor skønnet ligger mellem de to marginer: nok til rummenes 20 %, ikke til bossernes 30 %.
    for (let level = 1; level <= 12; level++) {
      h.level = level;
      const left = floorClear(s, h, 1).left;
      expect(dungeonReach(s, h) === 1).toBe(left >= DUNGEON.floors.solo.margin);
    }
  });
});
