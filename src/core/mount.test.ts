import { afterEach, describe, expect, it } from 'vitest';
import {
  HERO_BASE, MOUNTS, MOUNT_CHANCE, WALK_TIME, WORLDS, advance, canChallenge, cloneState, estimate, fromSave, heroStats, isMountEnemy,
  addHero, canRide, challenge, heroMount, mountDef, mountEffect, mountFor, mountLevel, mountTuning, mountsUnlocked, newGame, offlineProgress, ride, rider,
  seatMounts, setTarget, tick, toSave, walkTime,
  type GameEvent,
} from './index';

const stag = mountDef('stag');
const warden = WORLDS[0]!.warden;

afterEach(() => { mountTuning.chance = MOUNT_CHANCE; });

/** Spiller, til helten har mødt og fanget et mount (chancen er sat til 1). */
function catchOne(s: ReturnType<typeof newGame>, ev: GameEvent[] = []): GameEvent[] {
  mountTuning.chance = 1;
  const before = mountLevel(s, 'stag');
  // Turen i gang er måske startet uden mount, så den tvinges om.
  s.heroes[0]!.fight = { ...s.heroes[0]!.fight, phase: 'dead', timer: 0, enemy: null, next: null };
  for (let i = 0; i < 4000 && mountLevel(s, 'stag') === before; i++) tick(s, 0.05, ev);
  mountTuning.chance = 0;
  return ev;
}

describe('mounts: tallene', () => {
  it('giver ingenting, før det er fundet', () => {
    const s = newGame(1), hs = heroStats(s, s.heroes[0]!);
    expect(mountsUnlocked(s)).toBe(false);
    expect(walkTime(s, s.heroes[0]!)).toBe(WALK_TIME);
    expect(hs.charge).toBe(1);
    expect(hs.damage).toBe(HERO_BASE.damage);
    expect(mountEffect(stag, 0)).toEqual({ walk: 0, charge: 1, power: 0 });
  });

  it('level 1 giver kortere tur, Charge og lidt Damage og Health', () => {
    const s = newGame(1);
    s.mounts.stag = 1; seatMounts(s);
    const hs = heroStats(s, s.heroes[0]!);
    expect(walkTime(s, s.heroes[0]!)).toBeCloseTo(WALK_TIME * 0.75);
    expect(hs.charge).toBe(2.5);
    expect(hs.damage).toBeCloseTo(HERO_BASE.damage * 1.1);
    expect(hs.maxHp).toBeCloseTo(HERO_BASE.health * 1.1);
  });

  it('at få mountet er springet: level 1 giver over halvdelen af level 10', () => {
    const first = mountEffect(stag, 1), last = mountEffect(stag, stag.maxLevel);
    expect(first.walk / last.walk).toBeGreaterThan(0.5);
    expect((first.charge - 1) / (last.charge - 1)).toBeGreaterThan(0.5);
    expect(first.power / last.power).toBeGreaterThan(0.5);
    // Hvert level derefter er stadig et skridt op.
    for (let l = 2; l <= stag.maxLevel; l++) expect(mountEffect(stag, l).charge).toBeGreaterThan(mountEffect(stag, l - 1).charge);
  });

  it('level 10 er loftet', () => {
    const e = mountEffect(stag, stag.maxLevel);
    expect(stag.maxLevel).toBe(10);
    expect(e.walk).toBeCloseTo(0.385);
    expect(e.charge).toBeCloseTo(3.85);
    expect(e.power).toBeCloseTo(0.19);
  });

  it('turen ganges kortere oven på Stride', () => {
    const s = newGame(1);
    s.shop.stride = 10;
    const base = walkTime(s, s.heroes[0]!);
    s.mounts.stag = 10; seatMounts(s);
    expect(walkTime(s, s.heroes[0]!)).toBeCloseTo(base * 0.615);
  });
});

describe('mounts: mødet i banen', () => {
  it('chancen er 1 ud af 4.000', () => {
    expect(MOUNT_CHANCE).toBe(1 / 4000);
  });

  it('dukker sjældent op: omkring 1 ud af 4.000 møder', () => {
    const s = newGame(7), h = s.heroes[0]!;
    let seen = 0;
    const N = 80000;
    for (let i = 0; i < N; i++) {
      // Hver død helt starter en ny tur, og det er dér, mødet afgøres.
      h.fight = { ...h.fight, phase: 'dead', timer: 0, enemy: null, next: null };
      tick(s, 0.001);
      if (h.fight.next && isMountEnemy(h.fight.next)) seen++;
    }
    expect(seen).toBeGreaterThan(8);
    expect(seen).toBeLessThan(40);
  });

  it('fanges med ét slag og slår ikke igen', () => {
    const s = newGame(1), h = s.heroes[0]!;
    const ev = catchOne(s);
    expect(mountLevel(s, 'stag')).toBe(1);
    expect(mountsUnlocked(s)).toBe(true);
    expect(ev.some(e => e.t === 'mountSeen' && e.mount === 'stag')).toBe(true);
    expect(ev.find(e => e.t === 'mount')).toEqual({ t: 'mount', hero: h.id, mount: 'stag', level: 1, from: 'battle' });
    expect(ev.some(e => e.t === 'unlock' && e.feature === 'mounts')).toBe(true);
    // Mountet gav ingen skade, kills eller Gold.
    expect(ev.some(e => e.t === 'hurt')).toBe(false);
    expect(s.lifetime.kills).toBe(0);
    expect(s.gold.toNumber()).toBe(0);
  });

  it('en ny fangst løfter level, og unlock meldes kun første gang', () => {
    const s = newGame(1);
    catchOne(s);
    const ev = catchOne(s);
    expect(mountLevel(s, 'stag')).toBe(2);
    expect(ev.find(e => e.t === 'mount')).toMatchObject({ level: 2, from: 'battle' });
    expect(ev.some(e => e.t === 'unlock')).toBe(false);
  });

  it('dukker ikke op, når mountet er på maks', () => {
    const s = newGame(1), h = s.heroes[0]!;
    s.mounts.stag = stag.maxLevel; seatMounts(s);
    expect(mountFor(s, h.target)).toBeNull();
    mountTuning.chance = 1;
    advance(s, 60);
    expect(mountLevel(s, 'stag')).toBe(stag.maxLevel);
    expect(s.lifetime.kills).toBeGreaterThan(0);
  });

  it('går ikke tabt, når helten skifter mob eller vil udfordre en boss', () => {
    const s = newGame(1), h = s.heroes[0]!;
    mountTuning.chance = 1;
    h.fight = { ...h.fight, phase: 'dead', timer: 0, enemy: null, next: null };
    for (let i = 0; i < 4000 && !(h.fight.enemy && isMountEnemy(h.fight.enemy.id)); i++) tick(s, 0.05);
    expect(isMountEnemy(h.fight.enemy!.id)).toBe(true);
    mountTuning.chance = 0;
    s.kills.slime = 9999; s.kills.wolf = 9999; s.kills.boar = 9999;
    expect(canChallenge(s, h, WORLDS[0]!.zones[0]!.boss.id)).toBe(false);
    expect(setTarget(s, h, 'wolf')).toBe(true);
    advance(s, 5);
    expect(mountLevel(s, 'stag')).toBe(1);
  });
});

describe('mounts: Charge', () => {
  it('det første slag i hver kamp er Charge, og de næste er almindelige', () => {
    const s = newGame(3), h = s.heroes[0]!;
    s.mounts.stag = 1; seatMounts(s);
    mountTuning.chance = 0;
    const ev: GameEvent[] = [];
    advance(s, 30, 0.05, ev);
    const hits = ev.filter(e => e.t === 'hit' || e.t === 'kill');
    // Efter hvert kill er det næste slag et Charge, og intet andet slag er det.
    let first = true;
    for (const e of hits) {
      if (e.t === 'kill') { first = true; continue; }
      expect(!!e.charge).toBe(first);
      first = false;
    }
    expect(hits.some(e => e.t === 'hit' && e.charge)).toBe(true);
    expect(h.level).toBeGreaterThanOrEqual(1);
  });

  it('Charge gør kampen kortere i estimatet', () => {
    const s = newGame(1), h = s.heroes[0]!;
    const without = estimate(s, h, 'wolf').timeToKill;
    s.mounts.stag = 1; seatMounts(s);
    const hs = { ...heroStats(s, h), damage: HERO_BASE.damage, maxHp: HERO_BASE.health };
    // Samme Damage som uden mount, så kun Charge tæller: mindst ét slag færre.
    expect(estimate(s, h, 'wolf', hs).timeToKill).toBeLessThanOrEqual(without - 1 / hs.speed + 1e-9);
  });
});

describe('mounts: The Warden', () => {
  function beatWarden(s: ReturnType<typeof newGame>, ev: GameEvent[] = []): GameEvent[] {
    const h = s.heroes[0]!;
    h.fight = { ...h.fight, mode: 'boss', boss: warden.id, phase: 'fight', atk: 0.999, enemy: { id: warden.id, hp: 0.001, maxHp: 1, atk: 0, t: 0, hits: 0 } };
    for (let i = 0; i < 200 && h.fight.mode === 'boss'; i++) tick(s, 0.05, ev);
    return ev;
  }

  it('giver worldens mount ved det første kill', () => {
    const s = newGame(1);
    mountTuning.chance = 0;
    const ev = beatWarden(s);
    expect(s.defeated[warden.id]).toBe(true);
    expect(mountLevel(s, 'stag')).toBe(1);
    expect(ev.find(e => e.t === 'mount')).toMatchObject({ mount: 'stag', level: 1, from: 'warden' });
  });

  it('løfter level, hvis man har mountet i forvejen', () => {
    const s = newGame(1);
    mountTuning.chance = 0;
    s.mounts.stag = 4; seatMounts(s);
    beatWarden(s);
    expect(mountLevel(s, 'stag')).toBe(5);
  });

  it('kun det første kill er sikkert', () => {
    const s = newGame(1);
    mountTuning.chance = 0;
    beatWarden(s);
    // Efter en prestige er bossen ikke slået i denne omgang, men tælleren husker det første kill.
    delete s.defeated[warden.id];
    const ev = beatWarden(s);
    expect(mountLevel(s, 'stag')).toBe(1);
    expect(ev.some(e => e.t === 'mount')).toBe(false);
  });
});

describe('mounts: gem og offline', () => {
  it('gemmes og læses igen', () => {
    const s = newGame(1);
    s.mounts.stag = 3; seatMounts(s);
    const back = fromSave(JSON.stringify(toSave(s, 0)))!.state;
    expect(back.mounts).toEqual({ stag: 3 });
    expect(cloneState(s).mounts).toEqual({ stag: 3 });
  });

  it('et gammelt gem uden mounts læses som ingen mounts', () => {
    const file = toSave(newGame(1), 0);
    delete file.state.mounts;
    expect(fromSave(file)!.state.mounts).toEqual({});
  });

  it('et gammelt gem med en slået warden har fået mountet', () => {
    const s = newGame(1);
    for (const b of [...WORLDS[0]!.zones.map(z => z.boss), warden]) s.defeated[b.id] = true;
    const file = toSave(s, 0);
    delete file.state.mounts;
    expect(fromSave(file)!.state.mounts).toEqual({ stag: 1 });
  });

  it('et ukendt mount og et level over loftet ryddes op', () => {
    const file = toSave(newGame(1), 0);
    file.state.mounts = { stag: 99, dragon: 3 };
    expect(fromSave(file)!.state.mounts).toEqual({ stag: MOUNTS[0]!.maxLevel });
  });

  it('en fangst, mens man er væk, står i rapporten', () => {
    const s = newGame(1);
    mountTuning.chance = 1;
    const r = offlineProgress(s, 600);
    expect(r.mounts[0]).toMatchObject({ id: 'stag', from: 0 });
    expect(r.mounts[0]!.to).toBeGreaterThan(0);
    expect(r.unlocked).toContain('mounts');
  });
});

describe('mounts: én rytter', () => {
  it('et nyt mount går til helten, der fandt det, og den anden helt er til fods', () => {
    const s = newGame(1), a = s.heroes[0]!, b = addHero(s);
    setTarget(s, a, 'slime');
    mountTuning.chance = 1;
    const ev = catchOne(s);
    const finder = s.heroes.find(h => h.id === ev.find(e => e.t === 'mount')!.hero)!, other = finder === a ? b : a;
    expect(rider(s, 'stag')).toBe(finder);
    expect(heroMount(s, finder)).toMatchObject({ level: 1 });
    expect(heroMount(s, other)).toBeNull();
    // Kun rytteren får Gallop, Charge og Bond.
    expect(walkTime(s, finder)).toBeCloseTo(WALK_TIME * 0.75);
    expect(walkTime(s, other)).toBe(WALK_TIME);
    expect(heroStats(s, finder).charge).toBe(2.5);
    expect(heroStats(s, other).charge).toBe(1);
    expect(heroStats(s, other).damage).toBe(HERO_BASE.damage);
  });

  it('kan flyttes frit mellem heltene, og en fangst løfter level, uanset hvem der fanger', () => {
    const s = newGame(1), a = s.heroes[0]!, b = addHero(s);
    s.mounts.stag = 1; seatMounts(s);
    expect(rider(s, 'stag')).toBe(a);
    expect(canRide(s, a, 'stag')).toBe(false);
    expect(ride(s, b, 'stag')).toBe(true);
    expect(rider(s, 'stag')).toBe(b);
    expect(a.mount).toBeNull();
    expect(heroStats(s, a).damage).toBe(HERO_BASE.damage);
    expect(heroStats(s, b).damage).toBeCloseTo(HERO_BASE.damage * 1.1);
    // En tur, der er i gang, følger den nye fart.
    a.fight = { ...a.fight, phase: 'walk', timer: walkTime(s, a) };
    ride(s, a, 'stag');
    expect(a.fight.timer).toBeCloseTo(walkTime(s, a));
    // Helten til fods fanger det næste: mountet stiger i level og bliver hos sin rytter.
    b.fight = { ...b.fight, phase: 'fight', atk: 0.999, enemy: { id: 'mount:stag', hp: 1, maxHp: 1, atk: 0, t: 0, hits: 0 } };
    tick(s, 0.05);
    expect(mountLevel(s, 'stag')).toBe(2);
    expect(rider(s, 'stag')).toBe(a);
  });

  it('kan ikke flyttes midt i et bossforsøg', () => {
    const s = newGame(1), a = s.heroes[0]!, b = addHero(s);
    s.mounts.stag = 1; seatMounts(s);
    s.kills.wolf = 100; s.kills.boar = 50;
    tick(s, 0.05);
    expect(challenge(s, a, 'meadow-boss')).toBe(true);
    expect(canRide(s, b, 'stag')).toBe(false);
    expect(ride(s, b, 'stag')).toBe(false);
    expect(rider(s, 'stag')).toBe(a);
  });

  it('rytteren gemmes, og et gem fra før mounts fik en rytter giver mountet til den første helt', () => {
    const s = newGame(1), b = addHero(s);
    s.mounts.stag = 3; seatMounts(s);
    ride(s, b, 'stag');
    const back = fromSave(JSON.stringify(toSave(s, 0)))!.state;
    expect(back.heroes.map(h => h.mount)).toEqual([null, 'stag']);
    expect(cloneState(s).heroes.map(h => h.mount)).toEqual([null, 'stag']);
    const file = JSON.parse(JSON.stringify(toSave(s, 0)));
    for (const h of file.state.heroes) delete h.mount;
    expect(fromSave(file)!.state.heroes.map(h => h.mount)).toEqual(['stag', null]);
    // To helte kan ikke ride det samme mount, og ingen kan ride et, der ikke er fundet.
    for (const h of file.state.heroes) h.mount = 'stag';
    expect(fromSave(file)!.state.heroes.map(h => h.mount)).toEqual(['stag', null]);
    file.state.mounts = {};
    expect(fromSave(file)!.state.heroes.map(h => h.mount)).toEqual([null, null]);
  });
});
