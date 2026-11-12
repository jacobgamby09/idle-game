import { describe, expect, it } from 'vitest';
import {
  RESPAWN_TIME, addHero, addItems, advance, ascend, bossStatus, buyTrait, canAscend, canBuyTrait, canChallenge, canMerge, challenge,
  essenceFor, traitCost, traitMaxed, traitsAffordable, xpBoost,
  ASCENSION_UNLOCK_LEVEL, ESSENCE, HERO_BASE, addMastery, ascensionUnlocked, estimate, gainXp,
  MASTERY, MOBS, masteryBonus, masteryDef, masteryTier, masteryTotals, masteryUnlocked, masteryVisible, gearStat, heroStats, levelMult, merge, mergeCost, mobDef, newGame, reqProgress, setTarget, tick, xpMult, xpToNext, zoneLevels, zoneDef, zoneOpen,
  type GameEvent, type GameState,
} from './index';

/** En helt på højt level. Level giver faste tal, så den er stærk nok til Meadow-bossen. */
function strong(s: GameState, level = 60) {
  const h = s.heroes[0]!;
  h.level = level;
  return h;
}

describe('gear-spor', () => {
  it('giver faste tal, der vokser pr. tier', () => {
    expect(gearStat('weapon', 0)).toBe(0);
    const dmg = [1, 2, 3, 4].map(t => gearStat('weapon', t));
    expect(dmg).toEqual([...dmg].sort((a, b) => a - b));
    expect(dmg[0]).toBeGreaterThan(0);
    expect(gearStat('armor', 2)).toBeGreaterThan(gearStat('armor', 1));
    // Amuletten vokser med et fast trin, så attack speed ikke stikker af.
    expect(gearStat('amulet', 4) - gearStat('amulet', 3)).toBeCloseTo(gearStat('amulet', 2) - gearStat('amulet', 1));
  });

  it('lader level gange gearets tal op', () => {
    const s = newGame();
    const h = s.heroes[0]!;
    addItems(s, 'weapon', 2);
    const atOne = heroStats(s, h).damage;
    expect(atOne).toBe(HERO_BASE.damage + gearStat('weapon', 2));
    h.level = 11;
    expect(heroStats(s, h).damage).toBeCloseTo(atOne * levelMult(11));
    expect(levelMult(11)).toBeGreaterThan(1);
    expect(levelMult(1)).toBe(1);
  });

  it('merger til 1 af næste tier, og prisen stiger med tier', () => {
    expect(mergeCost(1)).toBe(3);
    expect(mergeCost(2)).toBeGreaterThan(mergeCost(1));
    expect(mergeCost(5)).toBeGreaterThan(mergeCost(4));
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
    addItems(s, 'armor', 2, mergeCost(2));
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
    expect(heroStats(s, s.heroes[0]!).damage).toBe(HERO_BASE.damage + gearStat('weapon', 3));
    expect(heroStats(s, b).damage).toBe(before + gearStat('weapon', 3));
  });
});

describe('kamp og belønninger', () => {
  it('giver XP, guld og loot med det samme og stiger i level undervejs', () => {
    const s = newGame(7);
    const ev: GameEvent[] = [];
    advance(s, 900, undefined, ev);
    const h = s.heroes[0]!;
    expect(s.kills.slime).toBeGreaterThan(60);
    expect(s.gold.gt(0)).toBe(true);
    expect(h.level).toBeGreaterThan(1);
    // Sword T1 lægges til grundtallet, og heltens level ganger det op.
    expect(heroStats(s, h).damage).toBeCloseTo((HERO_BASE.damage + gearStat('weapon', 1)) * levelMult(h.level));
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
    while (h.fight.phase === 'dead') tick(s, 0.05);
    while ((h.fight.phase as string) !== 'dead') tick(s, 0.05);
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

describe('ascension', () => {
  it('giver Essence efter level og intet på lave levels', () => {
    expect([10, 13, 14].map(essenceFor)).toEqual([0, 0, 1]);
    // Kurven er stejl: ti levels mere giver mere og mere.
    expect(essenceFor(40) - essenceFor(30)).toBeGreaterThan(essenceFor(30) - essenceFor(20));
    const s = newGame();
    const h = s.heroes[0]!;
    h.level = 13;
    expect(canAscend(h)).toBe(false);
    expect(ascend(s, h)).toBe(0);
    expect(h.level).toBe(13);
  });

  it('er låst, til en helt når det første level med Essence, og bliver ved med at være åben', () => {
    const s = newGame(2);
    const h = s.heroes[0]!;
    expect(ascensionUnlocked(s)).toBe(false);
    h.level = ASCENSION_UNLOCK_LEVEL - 1;
    h.xp = xpToNext(h.level) - 0.01;
    const ev: GameEvent[] = [];
    advance(s, 30, undefined, ev);
    expect(h.level).toBeGreaterThanOrEqual(ASCENSION_UNLOCK_LEVEL);
    expect(ev.filter(e => e.t === 'unlock' && e.feature === 'ascension')).toEqual([{ t: 'unlock', feature: 'ascension' }]);
    expect(ascensionUnlocked(s)).toBe(true);
    h.level = 1;
    expect(ascensionUnlocked(s)).toBe(true);
  });

  it('nulstiller kun heltens level og lader gear og zoner være', () => {
    const s = newGame();
    const h = strong(s, 30);
    addItems(s, 'weapon', 3);
    s.defeated['meadow-boss'] = true;
    setTarget(s, h, 'bear');
    h.xp = 5;
    const gain = essenceFor(30);
    expect(gain).toBeGreaterThan(0);
    expect(ascend(s, h)).toBe(gain);
    expect(h.level).toBe(1);
    expect(h.xp).toBe(0);
    expect(h.ascension).toMatchObject({ count: 1, essence: gain, earned: gain });
    expect(h.target).toBe('bear');
    expect(s.gear.weapon.best).toBe(3);
    expect(zoneOpen(s, 'forest')).toBe(true);
    // Gearet giver stadig sine faste tal på level 1.
    expect(heroStats(s, h).damage).toBe(HERO_BASE.damage + gearStat('weapon', 3));
  });

  it('kan ikke ascende midt i et bossforsøg', () => {
    const s = newGame();
    const h = strong(s, 30);
    s.kills.wolf = 100; s.kills.boar = 50;
    tick(s, 0.05);
    challenge(s, h, 'meadow-boss');
    expect(canAscend(h)).toBe(false);
  });

  it('giver XP-boost efter optjent Essence, også når den er brugt', () => {
    const s = newGame(5);
    const h = strong(s, 30);
    ascend(s, h);
    const boost = 1 + ESSENCE.xpPerEssence * essenceFor(30);
    expect(xpBoost(h)).toBeCloseTo(boost);
    expect(buyTrait(h, 'might')).toBe(true);
    expect(xpBoost(h)).toBeCloseTo(boost);
    const ev: GameEvent[] = [];
    advance(s, 10, undefined, ev);
    const kill = ev.find(e => e.t === 'kill');
    if (kill?.t !== 'kill') throw new Error('ingen kills');
    // Level 1 mod Slime (Lv 1) giver fuld XP, ganget med boostet.
    expect(kill.xp).toBeCloseTo(mobDef('slime').xp * boost);
  });

  it('sælger traits til stigende pris og kun op til loftet', () => {
    const s = newGame();
    const h = s.heroes[0]!;
    h.ascension.essence = 1000;
    const base = heroStats(s, h);
    const first = traitCost(h, 'might');
    buyTrait(h, 'might');
    // Upgrade nr. n koster grundprisen gange n i anden.
    expect(traitCost(h, 'might')).toBe(first * 4);
    expect(h.ascension.essence).toBe(1000 - first);
    expect(heroStats(s, h).damage).toBeCloseTo(base.damage * 1.1);
    for (let i = 0; i < 20; i++) buyTrait(h, 'haste');
    expect(h.ascension.traits.haste).toBe(5);
    expect(traitMaxed(h, 'haste')).toBe(true);
    expect(heroStats(s, h).speed).toBeCloseTo(base.speed + 0.25);
    buyTrait(h, 'fortune'); buyTrait(h, 'vigor');
    expect(heroStats(s, h).lootMult).toBeCloseTo(1.01);
    expect(heroStats(s, h).maxHp).toBeCloseTo(base.maxHp * 1.1);
    h.ascension.essence = 2;
    expect(canBuyTrait(h, 'might')).toBe(false);
    expect(traitsAffordable(h)).toBe(0);
  });
});

describe('mastery', () => {
  it('viser sig efter det første kill og tæller kills for sig', () => {
    const s = newGame(4);
    expect(masteryUnlocked(s)).toBe(false);
    const ev: GameEvent[] = [];
    advance(s, 30, undefined, ev);
    expect(masteryUnlocked(s)).toBe(true);
    expect(ev.filter(e => e.t === 'unlock' && e.feature === 'mastery')).toHaveLength(1);
    expect(s.mastery.kills.slime).toBe(s.kills.slime);
  });

  it('giver et trin pr. tærskel, og hvert trin giver bonus', () => {
    const s = newGame();
    const wolf = masteryDef('mob:wolf');
    expect(masteryTier(s, wolf)).toBe(0);
    const base = heroStats(s, s.heroes[0]!).damage;
    const ev: GameEvent[] = [];
    addMastery(s, 'mob:wolf', ev, wolf.thresholds[0]! - 1);
    expect(ev).toEqual([]);
    addMastery(s, 'mob:wolf', ev);
    expect(ev).toEqual([{ t: 'trophy', id: 'mob:wolf', tier: 1 }]);
    expect(masteryBonus(s).damage).toBeCloseTo(wolf.step);
    expect(heroStats(s, s.heroes[0]!).damage).toBeCloseTo(base * (1 + wolf.step));
    addMastery(s, 'mob:wolf', ev, wolf.thresholds[3]!);
    expect(masteryTier(s, wolf)).toBe(4);
    expect(masteryBonus(s).damage).toBeCloseTo(wolf.step * 4);
  });

  it('giver et sæt, når alle tre mobs i en zone har samme trin', () => {
    const s = newGame();
    const set = masteryDef('set:meadow'), ev: GameEvent[] = [];
    addMastery(s, 'mob:slime', ev, 100);
    addMastery(s, 'mob:wolf', ev, 100);
    expect(masteryTier(s, set)).toBe(0);
    addMastery(s, 'mob:boar', ev, 100);
    expect(masteryTier(s, set)).toBe(1);
    expect(ev.at(-1)).toEqual({ t: 'trophy', id: 'set:meadow', tier: 1 });
    expect(masteryBonus(s).power).toBeCloseTo(set.step);
  });

  it('giver sættet for hele verdenen, når alle dens mobs har samme trin', () => {
    const s = newGame();
    const world = masteryDef('set:world-1'), ev: GameEvent[] = [];
    for (const m of MOBS.slice(0, -1)) addMastery(s, 'mob:' + m.id, ev, 100);
    expect(masteryTier(s, world)).toBe(0);
    addMastery(s, 'mob:' + MOBS.at(-1)!.id, ev, 100);
    expect(masteryTier(s, world)).toBe(1);
    expect(ev.filter(e => e.t === 'trophy' && e.id === 'set:world-1')).toHaveLength(1);
  });

  it('har ingen trofæer for bosser, fordi de kun kan slås én gang', () => {
    expect(MASTERY.some(d => d.id.startsWith('boss:'))).toBe(false);
    const s = newGame();
    const h = strong(s);
    s.kills.wolf = 1000; s.kills.boar = 1000;
    tick(s, 0.05);
    challenge(s, h, 'meadow-boss');
    const ev: GameEvent[] = [];
    advance(s, 120, undefined, ev);
    expect(s.defeated['meadow-boss']).toBe(true);
    expect(ev.some(e => e.t === 'trophy')).toBe(false);
    expect(s.mastery.bosses['meadow-boss']).toBe(1);
  });

  it('tæller merges og ascensions og viser kun det, der er låst op', () => {
    const s = newGame();
    const h = strong(s, 30);
    expect(masteryVisible(s, masteryDef('mob:bear'))).toBe(false);
    expect(masteryVisible(s, masteryDef('gear:merges'))).toBe(true);
    expect(masteryVisible(s, masteryDef('ascension:count'))).toBe(false);
    addItems(s, 'weapon', 1, 3);
    merge(s, 'weapon', 1);
    expect(s.mastery.merges).toBe(1);
    const ev: GameEvent[] = [];
    ascend(s, h, ev);
    expect(s.mastery.ascensions).toBe(1);
    expect(ev).toEqual([{ t: 'trophy', id: 'ascension:count', tier: 1 }]);
    expect(masteryVisible(s, masteryDef('ascension:count'))).toBe(true);
    s.defeated['meadow-boss'] = true;
    expect(masteryVisible(s, masteryDef('mob:bear'))).toBe(true);
    const totals = masteryTotals(s);
    expect(totals.earned).toBe(1);
    expect(totals.total).toBeGreaterThan(40);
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
    // Helten one-shotter, så det er turen mellem fjenderne, der sætter tempoet.
    expect(e.killsPerMinute).toBeGreaterThan(12);
  });
});
