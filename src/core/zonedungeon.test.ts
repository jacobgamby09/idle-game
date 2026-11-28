// Zone Dungeons, Keys og Relics (runde 2 af planen fra 27. nov. 2026). Det hele ligger bag en slukket kontakt (ZD.on), som kun simulatoren tænder (--dungeons).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  RELICS, ZD, ZDUNGEONS, addHero, addPoint, advance, autoOpen, boneMult, canEnterDelve, chestSpeed, chestTuning, cooldownSpeed, enemyStats, enterDelve, estimate,
  leaveDelve, mountTuning, newGame, relicValue, setAuto, setZoneDungeons, tierOpen, topTier, zdClear, zdEnemy, zdEnemyId, zdOpen, zdRooms,
  type GameEvent, type GameState, type Hero,
} from './index';

/** En helt, der er stærk nok til Sunken Crypt Tier 1, i et spil, hvor Meadow Brute er faldet. */
function strong(seed = 1): { s: GameState; h: Hero } {
  const s = newGame(seed), h = s.heroes[0]!;
  s.dungeon.seen = true;
  s.defeated['meadow-boss'] = true;
  h.ascensions = 6; h.level = 30;
  for (let i = 0; i < 10; i++) { addPoint(h, 'might'); addPoint(h, 'vigor'); }
  s.gear.weapon.best = 4; s.gear.armor.best = 4; s.gear.amulet.best = 3; s.gear.shield.best = 3;
  return { s, h };
}
/** Spiller, til helten er ude af sin Dungeon igen (eller tiden er gået). */
function play(s: GameState, h: Hero, ev: GameEvent[] = [], max = 600): GameEvent[] {
  for (let t = 0; h.fight.delve && t < max; t += 0.05) advance(s, 0.05, 0.05, ev);
  return ev;
}
const delves = (ev: GameEvent[]) => ev.filter((e): e is GameEvent & { t: 'delve' } => e.t === 'delve');

describe('Zone Dungeons', () => {
  const mount = mountTuning.chance;
  beforeEach(() => { mountTuning.chance = 0; chestTuning.on = false; });
  afterEach(() => { setZoneDungeons(false); mountTuning.chance = mount; chestTuning.on = true; });

  it('er slukket i spillet: ingen Dungeon er åben, og der dropper ingen Keys', () => {
    expect(ZD.on).toBe(false);
    const { s, h } = strong();
    expect(zdOpen(s, 'crypt')).toBe(false);
    const ev: GameEvent[] = [];
    for (let t = 0; t < 400; t += 0.1) advance(s, 0.1, 0.1, ev);
    expect(s.lifetime.kills).toBeGreaterThan(50);
    expect(s.zd.found).toBe(0);
    expect(ev.some(e => e.t === 'key')).toBe(false);
    expect(enterDelve(s, h, 'crypt', 1)).toBe(false);
  });

  it('en Dungeon åbner, når zonens boss falder, og sejre åbner det næste Tier og Auto-Repeat', () => {
    setZoneDungeons(true);
    const s = newGame(1);
    expect(ZDUNGEONS.map(d => zdOpen(s, d.id))).toEqual([false, false, false]);
    s.defeated['meadow-boss'] = true;
    expect(ZDUNGEONS.map(d => zdOpen(s, d.id))).toEqual([true, false, false]);
    expect([tierOpen(s, 'crypt', 1), tierOpen(s, 'crypt', 2), topTier(s, 'crypt'), topTier(s, 'grove')]).toEqual([true, false, 1, 0]);
    expect(autoOpen(s, 'crypt', 1)).toBe(false);
    s.zd.wins.crypt[0] = 1;
    expect([autoOpen(s, 'crypt', 1), tierOpen(s, 'crypt', 2)]).toEqual([true, false]);
    s.zd.wins.crypt[0] = ZD.runs[0]!;
    expect([tierOpen(s, 'crypt', 2), tierOpen(s, 'crypt', 3)]).toEqual([true, false]);
    s.zd.wins.crypt[1] = ZD.runs[1]!;
    expect(topTier(s, 'crypt')).toBe(3);
  });

  it('et run er fem rum, der stiger i power, og en boss med mere liv. Enrage har kun bossen på Tier 3', () => {
    setZoneDungeons(true);
    const ids = zdRooms('crypt', 1);
    expect(ids).toHaveLength(ZD.rooms + 1);
    const rooms = ids.slice(0, -1).map(zdEnemy), boss = zdEnemy(ids[ids.length - 1]!);
    for (let i = 1; i < rooms.length; i++) expect(rooms[i]!.power).toBeGreaterThan(rooms[i - 1]!.power);
    expect([rooms[0]!.guard, boss.guard]).toEqual([false, true]);
    expect(boss.power).toBeGreaterThan(rooms[rooms.length - 1]!.power);
    expect(boss.hp).toBeGreaterThan(rooms[rooms.length - 1]!.hp * 3);
    expect(rooms.every(r => r.armor > 0)).toBe(true);
    expect([zdEnemy(zdEnemyId('crypt', 3, 1)).enrage, zdEnemy(zdEnemyId('crypt', 3, ZD.rooms + 1)).enrage]).toEqual([false, true]);
    expect(zdEnemy(zdEnemyId('grove', 1, 1)).swift).toBe(true);
    expect(enemyStats(ids[0]!).hp).toBe(rooms[0]!.hp);
    // Hvert Tier er hårdere end det forrige, i alle tre Dungeons.
    for (const d of ZDUNGEONS) for (let t = 1; t < d.tiers.length; t++) expect(d.tiers[t]!.boss).toBeGreaterThan(d.tiers[t - 1]!.boss);
  });

  it('en sejr bruger en Key og giver Gold, et gear-drop fra zonens slots og en sejr på Tier\'et', () => {
    setZoneDungeons(true);
    const { s, h } = strong();
    expect(zdClear(s, h, 'crypt', 1).left).toBeGreaterThan(0.5);
    expect(enterDelve(s, h, 'crypt', 1)).toBe(false);
    s.zd.keys = 2;
    const gold = Number(s.gold), items = s.lifetime.drops;
    expect(enterDelve(s, h, 'crypt', 1)).toBe(true);
    expect(h.fight.mode).toBe('dungeon');
    const end = delves(play(s, h));
    expect(end).toHaveLength(1);
    expect(end[0]).toMatchObject({ id: 'crypt', tier: 1, won: true, room: ZD.rooms + 1 });
    expect([s.zd.keys, s.zd.used, s.zd.won, s.zd.wins.crypt[0]]).toEqual([1, 1, 1, 1]);
    expect(Number(s.gold)).toBeGreaterThan(gold);
    expect(s.lifetime.drops).toBe(items + 1);
    // Meadow har Weapon, Chest og Amulet, men ikke Shield.
    expect(end[0]!.gear).toMatch(/^(weapon|armor|amulet):1$/);
    expect(h.fight.mode).toBe('farm');
    expect(h.fight.delve ?? null).toBeNull();
  });

  it('dør helten, er ingen Key brugt, og dens stående ordre stopper', () => {
    setZoneDungeons(true);
    const s = newGame(1), h = s.heroes[0]!;
    s.dungeon.seen = true;
    s.defeated['meadow-boss'] = true;
    s.zd.keys = 3;
    s.zd.wins.crypt[0] = 1;
    expect(setAuto(s, h, { id: 'crypt', tier: 1 })).toBe(true);
    expect(zdClear(s, h, 'crypt', 1).left).toBeLessThan(0);
    expect(enterDelve(s, h, 'crypt', 1)).toBe(true);
    const end = delves(play(s, h));
    expect(end[0]).not.toHaveProperty('won');
    expect([s.zd.keys, s.zd.used, s.zd.lost, s.zd.wins.crypt[0]]).toEqual([3, 0, 1, 1]);
    expect(h.auto).toBeNull();
  });

  it('Auto-Repeat er en stående ordre: helten kører, til Keys er brugt, og går ind igen, når en ny Key kommer', () => {
    setZoneDungeons(true);
    const { s, h } = strong();
    // Ordren kan først sættes, når Tier'et er klaret én gang.
    expect(setAuto(s, h, { id: 'crypt', tier: 1 })).toBe(false);
    s.zd.wins.crypt[0] = 1;
    expect(setAuto(s, h, { id: 'crypt', tier: 1 })).toBe(true);
    s.zd.keys = 3;
    ZD.keys.mob = 0; ZD.keys.elite = 0;
    try {
      const ev: GameEvent[] = [];
      for (let t = 0; t < 600 && s.zd.won < 3; t += 0.1) advance(s, 0.1, 0.1, ev);
      expect([s.zd.won, s.zd.keys]).toEqual([3, 0]);
      // Uden Keys farmer helten sin mob, og ordren står.
      const kills = s.lifetime.kills;
      for (let t = 0; t < 60; t += 0.1) advance(s, 0.1, 0.1, ev);
      expect(h.fight.mode).toBe('farm');
      expect(s.lifetime.kills).toBeGreaterThan(kills);
      expect(h.auto).toEqual({ id: 'crypt', tier: 1 });
      s.zd.keys = 1;
      for (let t = 0; t < 120 && s.zd.won < 4; t += 0.1) advance(s, 0.1, 0.1, ev);
      expect(s.zd.won).toBe(4);
    } finally { ZD.keys.mob = 0.004; ZD.keys.elite = 0.08; }
  });

  it('hver helt i en Dungeon skal have sin egen Key, og man kan trække sig uden at bruge den', () => {
    setZoneDungeons(true);
    const { s, h } = strong();
    const b = addHero(s);
    s.zd.keys = 1;
    expect(enterDelve(s, h, 'crypt', 1)).toBe(true);
    expect(canEnterDelve(s, b, 'crypt', 1)).toBe(false);
    expect(leaveDelve(s, h)).toBe(true);
    expect([s.zd.keys, s.zd.lost, h.fight.mode]).toEqual([1, 1, 'farm']);
    expect(canEnterDelve(s, b, 'crypt', 1)).toBe(true);
  });

  it('Keys dropper i zonerne, når en Dungeon er åben', () => {
    setZoneDungeons(true);
    const { s } = strong(3);
    ZD.keys.mob = 0.5;
    try {
      const ev: GameEvent[] = [];
      for (let t = 0; t < 120; t += 0.1) advance(s, 0.1, 0.1, ev);
      expect(s.zd.found).toBeGreaterThan(5);
      expect(s.zd.keys).toBe(s.zd.found);
      expect(ev.filter(e => e.t === 'key')).toHaveLength(s.zd.found);
    } finally { ZD.keys.mob = 0.004; }
  });

  it('en Relic giver mere for hvert level, op til sit loft', () => {
    const s = newGame(1);
    expect(RELICS).toHaveLength(6);
    expect(relicValue(s, 'bone')).toBe(0);
    s.zd.relics.bone = 1;
    expect(relicValue(s, 'bone')).toBeCloseTo(0.10, 9);
    s.zd.relics.bone = 5;
    expect(relicValue(s, 'bone')).toBeCloseTo(0.26, 9);
    s.zd.relics.bone = 9;
    expect(relicValue(s, 'bone')).toBeCloseTo(0.26, 9);
    // Bone Charm gælder kun mod Armor.
    expect(boneMult(s, 0)).toBe(1);
    expect(boneMult(s, 5)).toBeCloseTo(1.26, 9);
    s.zd.relics.dew = 2; s.zd.relics.cloak = 1;
    expect(chestSpeed(s)).toBeCloseTo(1.14, 9);
    expect(cooldownSpeed(s)).toBeCloseTo(1.12, 9);
  });

  it('Bone Charm gør kampen mod en pansret fjende kortere, og Hunter\'s Fang lader kills tælle dobbelt', () => {
    const { s, h } = strong();
    const before = estimate(s, h, 'meadow-boss').timeToKill, plain = estimate(s, h, 'slime').timeToKill;
    s.zd.relics.bone = 5;
    expect(estimate(s, h, 'meadow-boss').timeToKill).toBeLessThan(before);
    expect(estimate(s, h, 'slime').timeToKill).toBe(plain);
    s.zd.relics.fang = 5;
    const ev: GameEvent[] = [];
    for (let t = 0; t < 300; t += 0.1) advance(s, 0.1, 0.1, ev);
    const kills = ev.filter(e => e.t === 'kill').length;
    expect(kills).toBeGreaterThan(50);
    expect(s.lifetime.kills).toBeGreaterThan(kills * 1.1);
  });
});
