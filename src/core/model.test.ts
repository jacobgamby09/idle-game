import { describe, expect, it } from 'vitest';
import {
  RESPAWN_TIME, addHero, addItems, advance, bossStatus, canChallenge, canMerge, challenge,
  estimate, gainXp, gearBonus, heroStats, merge, mobDef, newGame, reqProgress, setTarget, tick, xpMult, xpToNext, zoneLevels, zoneDef, zoneOpen,
  type GameEvent, type GameState,
} from './index';

/** En helt på højt level. Level giver faste tal, så den er stærk nok til Meadow-bossen. */
function strong(s: GameState, level = 60) {
  const h = s.heroes[0]!;
  h.level = level;
  return h;
}

describe('gear-spor', () => {
  it('fordobler bonussen pr. tier', () => {
    expect([0, 1, 2, 3, 4].map(gearBonus)).toEqual([0, 0.05, 0.1, 0.2, 0.4]);
  });

  it('merger 3 til 1 af næste tier', () => {
    const s = newGame();
    addItems(s, 'weapon', 1, 5);
    expect(canMerge(s, 'weapon', 1)).toBe(true);
    expect(merge(s, 'weapon', 1)).toBe(2);
    expect(s.gear.weapon.stash[1]).toBe(2);
    expect(s.gear.weapon.stash[2]).toBe(1);
    expect(canMerge(s, 'weapon', 1)).toBe(false);
    expect(merge(s, 'weapon', 1)).toBe(0);
  });

  it('beholder den højeste tier, selv når den merges væk', () => {
    const s = newGame();
    addItems(s, 'armor', 2, 3);
    expect(s.gear.armor.best).toBe(2);
    merge(s, 'armor', 2);
    expect(s.gear.armor.stash[2]).toBe(0);
    expect(s.gear.armor.best).toBe(3);
    s.gear.armor.stash[3] = 0;
    expect(s.gear.armor.best).toBe(3);
  });

  it('gælder for alle helte', () => {
    const s = newGame();
    const b = addHero(s, 'Brann');
    const before = heroStats(s, b).damage;
    addItems(s, 'weapon', 3);
    expect(heroStats(s, s.heroes[0]!).damage).toBeCloseTo(6 * 1.2);
    expect(heroStats(s, b).damage).toBeCloseTo(before * 1.2);
  });
});

describe('kamp og belønninger', () => {
  it('giver XP, guld og loot med det samme og stiger i level undervejs', () => {
    const s = newGame(7);
    const ev: GameEvent[] = [];
    advance(s, 300, undefined, ev);
    const h = s.heroes[0]!;
    expect(s.kills.slime).toBeGreaterThan(50);
    expect(s.gold.gt(0)).toBe(true);
    expect(h.level).toBeGreaterThan(1);
    // Hvert level giver faste tal (+3 Damage), og Sword T1 lægger 5 % oveni.
    expect(heroStats(s, h).damage).toBeCloseTo((6 + 3 * (h.level - 1)) * 1.05);
    expect(h.xp).toBeLessThan(xpToNext(h.level));
    expect(s.gear.weapon.stash[1]).toBe(s.lifetime.drops);
    expect(s.gear.weapon.best).toBe(1);
    expect(ev.filter(e => e.t === 'levelUp').map(e => e.t === 'levelUp' && e.level)).toEqual(
      Array.from({ length: h.level - 1 }, (_, i) => i + 2),
    );
    expect(ev.filter(e => e.t === 'newTier')).toEqual([{ t: 'newTier', slot: 'weapon', tier: 1 }]);
    const drops = ev.filter(e => e.t === 'kill' && e.drop).length;
    expect(drops).toBe(s.lifetime.drops);
  });

  it('giver flere levels på én gang ved meget XP', () => {
    const s = newGame();
    const h = s.heroes[0]!;
    expect(gainXp(h, xpToNext(1) + xpToNext(2))).toBe(2);
    expect(h.level).toBe(3);
    expect(h.xp).toBe(0);
  });

  it('giver mere XP under mobbens level og mindre over', () => {
    expect(xpMult(6, 6)).toBe(1);
    expect(xpMult(1, 6)).toBeCloseTo(1.5);
    // Bonussen har et loft.
    expect(xpMult(1, 46)).toBe(2);
    // De første tre levels over mobben koster ikke noget.
    expect(xpMult(9, 6)).toBe(1);
    expect(xpMult(12, 6)).toBeCloseTo(0.7);
    // Der er et gulv, så helten altid får lidt.
    expect(xpMult(60, 6)).toBeCloseTo(0.1);
    expect(zoneLevels(zoneDef('meadow'))).toEqual({ min: 1, max: 12 });
  });

  it('lader level-forskellen ramme XP, men ikke Gold', () => {
    const s = newGame(3);
    strong(s, 30);
    const ev: GameEvent[] = [];
    advance(s, 20, undefined, ev);
    const kill = ev.find(e => e.t === 'kill');
    const slime = mobDef('slime');
    expect(kill).toBeDefined();
    if (kill?.t !== 'kill') return;
    expect(kill.xp).toBeCloseTo(slime.xp * 0.1);
    expect(kill.gold).toBe(slime.gold);
  });

  it('dør mod en for stærk mob og starter igen efter en pause', () => {
    const s = newGame();
    const h = s.heroes[0]!;
    s.defeated['meadow-boss'] = true;
    s.defeated['forest-boss'] = true;
    expect(setTarget(s, h, 'wraith')).toBe(true);
    const ev: GameEvent[] = [];
    advance(s, 30, undefined, ev);
    expect(ev.some(e => e.t === 'death')).toBe(true);
    expect(s.kills.wraith).toBe(0);
    const deaths = s.lifetime.deaths;
    expect(deaths).toBeGreaterThan(0);
    // Respawn-pausen er RESPAWN_TIME sekunder.
    while (h.fight.phase !== 'dead') tick(s, 0.05);
    advance(s, RESPAWN_TIME - 0.2);
    expect(h.fight.phase).toBe('dead');
    advance(s, 0.3);
    expect(h.fight.phase).not.toBe('dead');
  });

  it('er deterministisk med samme seed', () => {
    const a = newGame(42), b = newGame(42);
    strong(a); strong(b);
    advance(a, 120); advance(b, 120);
    expect(a.kills).toEqual(b.kills);
    expect(a.lifetime.drops).toBe(b.lifetime.drops);
  });
});

describe('zoner og bosser', () => {
  it('åbner kun første zone fra start', () => {
    const s = newGame();
    expect(zoneOpen(s, 'meadow')).toBe(true);
    expect(zoneOpen(s, 'forest')).toBe(false);
    expect(setTarget(s, s.heroes[0]!, 'bear')).toBe(false);
  });

  it('kræver kills, før bossen kan udfordres', () => {
    const s = newGame();
    const h = s.heroes[0]!;
    expect(bossStatus(s, 'meadow-boss')).toBe('requirements');
    expect(canChallenge(s, h, 'meadow-boss')).toBe(false);
    s.kills.wolf = 100;
    expect(reqProgress(s, 'meadow-boss').map(r => r.done)).toEqual([true, false]);
    s.kills.boar = 50;
    expect(bossStatus(s, 'meadow-boss')).toBe('ready');
  });

  it('stopper et tabt forsøg, og et nyt forsøg er gratis', () => {
    const s = newGame();
    const h = s.heroes[0]!;
    s.kills.wolf = 100; s.kills.boar = 50;
    tick(s, 0.05);
    expect(challenge(s, h, 'meadow-boss')).toBe(true);
    const ev: GameEvent[] = [];
    advance(s, 60, undefined, ev);
    expect(ev.some(e => e.t === 'bossLose')).toBe(true);
    expect(s.defeated['meadow-boss']).toBeUndefined();
    expect(h.fight.mode).toBe('farm');
    while (h.fight.phase === 'dead') tick(s, 0.05);
    expect(canChallenge(s, h, 'meadow-boss')).toBe(true);
  });

  it('låser næste zone op, når bossen er klaret', () => {
    const s = newGame();
    const h = strong(s);
    s.kills.wolf = 100; s.kills.boar = 50;
    tick(s, 0.05);
    expect(estimate(s, h, 'meadow-boss').wins).toBe(true);
    challenge(s, h, 'meadow-boss');
    const ev: GameEvent[] = [];
    advance(s, 60, undefined, ev);
    expect(ev.some(e => e.t === 'bossWin')).toBe(true);
    expect(bossStatus(s, 'meadow-boss')).toBe('defeated');
    expect(canChallenge(s, h, 'meadow-boss')).toBe(false);
    expect(zoneOpen(s, 'forest')).toBe(true);
    expect(setTarget(s, h, 'bear')).toBe(true);
  });

  it('holder wardenen låst, til zonens boss er klaret', () => {
    const s = newGame();
    s.defeated['meadow-boss'] = true;
    s.defeated['forest-boss'] = true;
    s.kills.wraith = 1000;
    expect(bossStatus(s, 'warden-1')).toBe('locked');
    s.defeated['caves-boss'] = true;
    expect(bossStatus(s, 'warden-1')).toBe('ready');
  });

  it('vurderer sværhedsgraden', () => {
    const s = newGame();
    const h = s.heroes[0]!;
    expect(estimate(s, h, 'wraith').difficulty).toBe('deadly');
    strong(s);
    const e = estimate(s, h, 'slime');
    expect(e.difficulty).toBe('easy');
    expect(e.killsPerMinute).toBeGreaterThan(30);
  });
});
