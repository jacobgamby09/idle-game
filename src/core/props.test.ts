import { describe, expect, it } from 'vitest';
import {
  CURVE, FAIR_HITS, MIN_HIT, MOBS, SLOTS, SWIFT,
  addItems, advance, ascensionPower, bossDef, estimate, fromSave, gearStat, heroStats, levelMult, mobDef, newGame, openSlots, setTarget, slotOpen, soak, tick, toSave,
  type GameEvent, type GameState,
} from './index';

/** Et spil, hvor alle zoner er åbne, og helten står klar til at slås mod en bestemt mob. */
function facing(mob: string, level = 1): GameState {
  const s = newGame();
  s.defeated['meadow-boss'] = true;
  s.defeated['forest-boss'] = true;
  // Alle mobs er åbne, uden om deres kill-krav.
  for (const m of MOBS) s.mobsOpen[m.id] = true;
  s.heroes[0]!.level = level;
  setTarget(s, s.heroes[0]!, mob);
  return s;
}

describe('fjendernes egenskaber', () => {
  it('et slag gør altid mindst en lille del af sin skade', () => {
    expect(soak(100, 30)).toBe(70);
    expect(soak(100, 500)).toBeCloseTo(100 * MIN_HIT);
    expect(soak(100, 0)).toBe(100);
  });

  it('Armor trækkes fra hvert af heltens slag', () => {
    const boar = mobDef('boar');
    // Armor måles i fair slag: en fjerdedel af det slag, der fælder Boar på FAIR_HITS slag.
    expect(boar.armor).toBeCloseTo(0.25 * boar.hp / FAIR_HITS);
    const s = facing('boar', 12), h = s.heroes[0]!, dmg = heroStats(s, h).damage;
    const ev: GameEvent[] = [];
    advance(s, 20, undefined, ev);
    const hits = ev.filter(e => e.t === 'hit');
    expect(hits.length).toBeGreaterThan(0);
    for (const e of hits) if (e.t === 'hit') {
      expect(e.dmg).toBeLessThanOrEqual(dmg * 1.1 - boar.armor + 1e-9);
      expect(e.dmg).toBeGreaterThanOrEqual(soak(dmg * 0.9, boar.armor) - 1e-9);
    }
    // Slime har ingen Armor.
    expect(mobDef('slime').armor).toBe(0);
  });

  it('for svage slag mod Armor er markeret og gør næsten ingenting', () => {
    const s = facing('golem'), h = s.heroes[0]!;
    const ev: GameEvent[] = [];
    advance(s, 12, undefined, ev);
    const hits = ev.filter(e => e.t === 'hit');
    expect(hits.length).toBeGreaterThan(0);
    for (const e of hits) if (e.t === 'hit') {
      expect(e.weak).toBe(true);
      expect(e.dmg).toBeLessThanOrEqual(heroStats(s, h).damage * 1.1 * MIN_HIT + 1e-9);
    }
    expect(estimate(s, h, 'golem').difficulty).toBe('deadly');
  });

  it('Armor gør hårde slag mere værd end attack speed', () => {
    const s = facing('golem', 30), h = s.heroes[0]!;
    addItems(s, 'weapon', 4);
    h.ascensions = 12;
    const hs = heroStats(s, h);
    const fast = estimate(s, h, 'golem', { ...hs, speed: hs.speed * 2 }).timeToKill;
    const hard = estimate(s, h, 'golem', { ...hs, damage: hs.damage * 2 }).timeToKill;
    expect(hard).toBeLessThan(fast);
  });

  it('Swift slår oftere med mindre skade pr. slag', () => {
    const spider = mobDef('spider'), bear = mobDef('bear');
    expect(spider.swift).toBe(true);
    expect(bear.swift).toBe(false);
    expect(spider.speed).toBeCloseTo(bear.speed * SWIFT.speed);
    // Skaden pr. slag er lavere end for en mob uden Swift med samme power.
    expect(spider.dmg).toBeCloseTo(CURVE.dmg * Math.pow(CURVE.dmgGrowth, spider.power) * SWIFT.dmg);
  });

  it('Regenerating heler fjenden, mens der kæmpes', () => {
    expect(mobDef('treant').regen).toBeGreaterThan(0);
    // En helt, der slår for svagt, får aldrig fjenden ned.
    const s = facing('treant'), h = s.heroes[0]!;
    expect(estimate(s, h, 'treant').wins).toBe(false);
    expect(estimate(s, h, 'treant').timeToKill).toBe(Infinity);
    advance(s, 120);
    expect(s.kills.treant).toBe(0);
    // Fjenden kommer aldrig over sit fulde liv, og en stærk helt får den ned.
    const s2 = facing('treant', 40), h2 = s2.heroes[0]!;
    addItems(s2, 'weapon', 4);
    h2.ascensions = 6;
    for (let i = 0; i < 600; i++) {
      tick(s2, 0.05);
      const e = h2.fight.enemy;
      if (e) expect(e.hp).toBeLessThanOrEqual(e.maxHp + 1e-9);
    }
    expect(s2.kills.treant).toBeGreaterThan(0);
  });

  it('en boss kan have flere egenskaber', () => {
    const elder = bossDef('forest-boss'), warden = bossDef('warden-1');
    expect(elder.armor).toBeGreaterThan(0);
    expect(elder.regen).toBeGreaterThan(0);
    expect(warden.swift && warden.armor > 0 && warden.regen > 0).toBe(true);
  });
});

describe('Block og Shield', () => {
  it('Shield giver Block, og level ganger den op', () => {
    const s = newGame(), h = s.heroes[0]!;
    expect(heroStats(s, h).block).toBe(0);
    addItems(s, 'shield', 2);
    expect(heroStats(s, h).block).toBe(gearStat('shield', 2));
    h.level = 11;
    expect(heroStats(s, h).block).toBeCloseTo(gearStat('shield', 2) * levelMult(11));
    expect(gearStat('shield', 3)).toBeGreaterThan(gearStat('shield', 2));
  });

  it('heltens ascension ganger også dens Armor op', () => {
    const s = newGame(), h = s.heroes[0]!;
    addItems(s, 'shield', 2);
    const before = heroStats(s, h).block;
    h.ascensions = 5;
    expect(heroStats(s, h).block).toBeCloseTo(before * ascensionPower(h));
    expect(ascensionPower(h)).toBeGreaterThan(1);
  });

  it('Block trækkes fra hvert slag, helten får', () => {
    const s = facing('spider', 20), h = s.heroes[0]!;
    addItems(s, 'shield', 1);
    const block = heroStats(s, h).block, spider = mobDef('spider');
    expect(block).toBeGreaterThan(0);
    const ev: GameEvent[] = [];
    advance(s, 20, undefined, ev);
    const hurts = ev.filter(e => e.t === 'hurt');
    expect(hurts.length).toBeGreaterThan(0);
    for (const e of hurts) if (e.t === 'hurt') expect(e.dmg).toBeCloseTo(soak(spider.dmg, block));
  });

  it('Block hjælper mest mod Swift', () => {
    const s = facing('spider', 20), h = s.heroes[0]!;
    const hs = heroStats(s, h);
    const cut = (mob: string) => soak(mobDef(mob).dmg, gearStat('shield', 2) * levelMult(20)) / soak(mobDef(mob).dmg, hs.block);
    expect(cut('spider')).toBeLessThan(cut('bear'));
  });

  it('Shield-slottet er skjult, til Forest er åben eller man har fundet et', () => {
    const s = newGame();
    expect(slotOpen(s, 'shield')).toBe(false);
    expect(openSlots(s).map(d => d.id)).toEqual(['weapon', 'armor', 'amulet']);
    s.defeated['meadow-boss'] = true;
    expect(slotOpen(s, 'shield')).toBe(true);
    const s2 = newGame();
    addItems(s2, 'shield', 1);
    expect(slotOpen(s2, 'shield')).toBe(true);
  });

  it('hvert slot har en mob, der dropper det', () => {
    for (const sl of SLOTS) expect(MOBS.some(m => m.drop.slot === sl.id)).toBe(true);
    expect(mobDef('spider').drop).toMatchObject({ slot: 'shield', tier: 1 });
  });

  it('et gem fra før Shield får et tomt Shield-spor', () => {
    const s = newGame();
    addItems(s, 'weapon', 2);
    const old = toSave(s, 1);
    delete (old.state.gear as Record<string, unknown>).shield;
    const r = fromSave(old)!.state;
    expect(r.gear.shield.best).toBe(0);
    expect(r.gear.weapon.best).toBe(2);
  });
});
