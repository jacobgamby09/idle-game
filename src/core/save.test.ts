import { describe, expect, it } from 'vitest';
import {
  Decimal, MAX_TIER, MOBS, OFFLINE_CAP, SAVE_VERSION, ZONES, addPoint,
  addItems, advance, challenge, cloneState, fromSave, mobOpen, newGame, offlineProgress, openMobs, toSave, unlockFloor, type GameState,
} from './index';

/** Gemmer og læser igen gennem tekst, som UI'et gør. */
const roundTrip = (s: GameState, at = 1000) => fromSave(JSON.stringify(toSave(s, at)))!;

/** Et spil, der har kørt lidt, så der er noget at gemme. */
function played(seconds = 900): GameState {
  const s = newGame(7);
  addItems(s, 'weapon', 2);
  advance(s, seconds);
  return s;
}

describe('gemning', () => {
  it('giver samme tilstand tilbage', () => {
    const s = played();
    const hero = s.heroes[0]!;
    hero.ascensions = 2; hero.level = Math.max(hero.level, 6);
    addPoint(hero, 'might', 2); addPoint(hero, 'precision');
    hero.build.last = ['might', 'vigor', 'might']; hero.build.queue = ['vigor']; hero.build.repeat = true;
    s.mastery.merges = 4;
    s.defeated[ZONES[0]!.boss.id] = true;
    const r = roundTrip(s, 123456);

    expect(r.at).toBe(123456);
    expect(r.state.gold.eq(s.gold)).toBe(true);
    expect(r.state.time).toBe(s.time);
    expect(r.state.seed).toBe(s.seed);
    expect(r.state.kills).toEqual(s.kills);
    expect(r.state.gear).toEqual(s.gear);
    expect(r.state.defeated).toEqual(s.defeated);
    expect(r.state.mastery).toEqual(s.mastery);
    expect(r.state.lifetime).toEqual(s.lifetime);
    const a = r.state.heroes[0]!, b = s.heroes[0]!;
    expect([a.id, a.name, a.level, a.xp, a.target]).toEqual([b.id, b.name, b.level, b.xp, b.target]);
    expect(a.ascensions).toBe(2);
    expect(a.build).toEqual(b.build);
  });

  it('gemmer store tal i Gold', () => {
    const s = newGame();
    s.gold = new Decimal('1e400');
    expect(roundTrip(s).state.gold.eq('1e400')).toBe(true);
  });

  it('gemmer ikke kampen: et bossforsøg er afbrudt, og helten starter mod sin mob', () => {
    const s = played();
    const boss = ZONES[0]!.boss;
    for (const req of boss.req) s.kills[req.mob] = req.kills;
    expect(challenge(s, s.heroes[0]!, boss.id)).toBe(true);
    const f = roundTrip(s).state.heroes[0]!.fight;
    expect(f.mode).toBe('farm');
    expect(f.boss).toBeNull();
    expect(f.enemy).toBeNull();
  });

  it('sender NEW-mærkerne videre', () => {
    const r = fromSave(JSON.stringify(toSave(newGame(), 5, ['mastery'])))!;
    expect(r.fresh).toEqual(['mastery']);
  });

  it('afviser det, der ikke er et gem', () => {
    expect(fromSave('')).toBeNull();
    expect(fromSave('not json')).toBeNull();
    expect(fromSave('[1,2]')).toBeNull();
    expect(fromSave({ v: 1 })).toBeNull();
    expect(fromSave(null)).toBeNull();
  });

  it('afviser et gem fra en nyere version, så det ikke bliver læst forkert', () => {
    const file = toSave(newGame(), 5);
    file.v = SAVE_VERSION + 1;
    expect(fromSave(file)).toBeNull();
  });

  it('fylder ud med et nyt spil, når felter mangler', () => {
    const r = fromSave({ v: 1, at: 5, state: { gold: '250', heroes: [{ level: 9 }] } })!;
    const fresh = newGame();
    expect(r.state.gold.eq(250)).toBe(true);
    expect(r.state.heroes[0]!.level).toBe(9);
    expect(r.state.heroes[0]!.target).toBe(MOBS[0]!.id);
    expect(r.state.gear).toEqual(fresh.gear);
    expect(r.state.kills).toEqual(fresh.kills);
    expect(r.state.mastery).toEqual(fresh.mastery);
    // Mekanikker, der er låst op af level, bliver ved med at være åbne.
    expect(r.state.lifetime.maxLevel).toBe(9);
  });

  it('retter værdier, der ikke giver mening', () => {
    const file = toSave(played(), 5);
    file.state.gold = 'NaN';
    file.state.heroes[0]!.level = -3;
    file.state.heroes[0]!.xp = Number.NaN;
    // Flere points, end level og loft tillader, og en skill, der ikke findes.
    file.state.heroes[0]!.build.order = [...Array(40).fill('might'), 'nonsense'];
    file.state.gear.weapon = { best: 99, stash: [5, -2] };
    const s = fromSave(JSON.parse(JSON.stringify(file)))!.state;
    expect(s.gold.eq(0)).toBe(true);
    expect(s.heroes[0]!.level).toBe(1);
    expect(s.heroes[0]!.xp).toBe(0);
    // Level er rettet til 1, så der er ingen points at sætte.
    expect(s.heroes[0]!.build.points.might).toBe(0);
    expect(s.heroes[0]!.build.order).toEqual([]);
    expect(s.gear.weapon.best).toBe(MAX_TIER);
    expect(s.gear.weapon.stash).toHaveLength(MAX_TIER + 1);
    expect(s.gear.weapon.stash.every(n => n === 0)).toBe(true);
  });

  it('lader alt i de åbne zoner være åbent i et gem fra før mob-kravene, og gemmer det', () => {
    const s = newGame();
    s.defeated[ZONES[0]!.boss.id] = true;
    s.heroes[0]!.target = 'boar';
    const file = JSON.parse(JSON.stringify(toSave(s, 0)));
    file.v = 8;
    delete file.state.mobsOpen;
    const r = fromSave(file)!.state;
    // Meadow og Forest var åbne, så alle deres mobs er åbne uden kills. Caves følger de nye krav, når den åbner.
    expect(openMobs(r).map(m => m.id)).toEqual([...ZONES[0]!.mobs, ...ZONES[1]!.mobs].map(m => m.id));
    expect(r.heroes[0]!.target).toBe('boar');
    expect(mobOpen(r, 'golem')).toBe(false);
    expect(openMobs(roundTrip(r).state).length).toBe(6);
    // Et nyt gem har ingen mobs åbne uden om kravene, og en helt på en lukket mob går hjem.
    const fresh = toSave(s, 0);
    expect(fresh.state.mobsOpen).toEqual([]);
    expect(fromSave(fresh)!.state.heroes[0]!.target).toBe(MOBS[0]!.id);
  });

  it('flytter en helt hjem, hvis dens mob er ukendt eller står i en lukket zone', () => {
    const file = toSave(newGame(), 5);
    file.state.heroes[0]!.target = 'dragon';
    expect(fromSave(file)!.state.heroes[0]!.target).toBe(MOBS[0]!.id);
    file.state.heroes[0]!.target = ZONES[1]!.mobs[0]!.id;
    expect(fromSave(file)!.state.heroes[0]!.target).toBe(MOBS[0]!.id);
    file.state.defeated = [ZONES[0]!.boss.id];
    expect(fromSave(file)!.state.heroes[0]!.target).toBe(ZONES[1]!.mobs[0]!.id);
  });
});

describe('cloneState', () => {
  it('giver en selvstændig kopi med kampen i gang', () => {
    const s = played(901.3);
    const c = cloneState(s);
    expect(c.heroes[0]!.fight).toEqual(s.heroes[0]!.fight);
    expect(c.heroes[0]!.fight).not.toBe(s.heroes[0]!.fight);
    advance(s, 300);
    advance(c, 300);
    expect(JSON.stringify(toSave(c, 0))).toBe(JSON.stringify(toSave(s, 0)));
    advance(c, 60);
    expect(c.lifetime.kills).toBeGreaterThan(s.lifetime.kills);
  });
});

describe('offline-tid', () => {
  it('giver det samme som at spille tiden', () => {
    const a = roundTrip(played()).state, b = roundTrip(played()).state;
    offlineProgress(a, 1800);
    advance(b, 1800);
    expect(JSON.stringify(toSave(a, 0))).toBe(JSON.stringify(toSave(b, 0)));
  });

  it('fortæller, hvad der skete imens', () => {
    const s = roundTrip(played(60)).state;
    const before = { gold: s.gold, kills: s.lifetime.kills, level: s.heroes[0]!.level, drops: s.lifetime.drops };
    const r = offlineProgress(s, 900);

    expect(r.away).toBe(900);
    expect(r.seconds).toBe(900);
    expect(r.capped).toBe(false);
    expect(r.kills).toBe(s.lifetime.kills - before.kills);
    expect(r.kills).toBeGreaterThan(100);
    expect(r.gold.eq(s.gold.sub(before.gold))).toBe(true);
    expect(r.heroes[0]).toMatchObject({ from: before.level, to: s.heroes[0]!.level });
    expect(r.heroes[0]!.to).toBeGreaterThan(before.level);
    expect(r.heroes[0]!.xp).toBeGreaterThan(0);
    expect(r.drops.reduce((n, d) => n + d.n, 0)).toBe(s.lifetime.drops - before.drops);
    // 100 kills på den første mob giver Wood.
    expect(r.trophies).toContainEqual({ id: 'mob:' + MOBS[0]!.id, tier: 1 });
  });

  it('melder, når en mekanik låses op imens', () => {
    const s = newGame(3);
    s.dungeon.record = unlockFloor('bounties');
    const r = offlineProgress(s, 120);
    expect(r.unlocked).toContain('bounties');
    expect(r.unlocked).not.toContain('mastery');
    expect(r.newBest.length + r.drops.length).toBeGreaterThanOrEqual(0);
  });

  it('stopper ved loftet', () => {
    const s = newGame(3);
    const r = offlineProgress(s, OFFLINE_CAP * 3);
    expect(r.capped).toBe(true);
    expect(r.away).toBe(OFFLINE_CAP * 3);
    expect(r.seconds).toBe(OFFLINE_CAP);
    expect(s.time).toBeCloseTo(OFFLINE_CAP, 3);
  });

  it('gør ingenting uden tid', () => {
    const s = newGame(3);
    for (const away of [0, -50, Number.NaN]) {
      const r = offlineProgress(s, away);
      expect([r.seconds, r.kills, r.capped]).toEqual([0, 0, false]);
    }
    expect(s.time).toBe(0);
  });
});
