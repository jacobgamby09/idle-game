import { describe, expect, it } from 'vitest';
import {
  RESPAWN_TIME, addHero, addItems, advance, ascend, bossStatus, canAscend, canChallenge, canMerge, challenge,
  ASCENSION, BREAKPOINTS, Decimal, HERO_BASE, SKILLS, STAR, STAR_MAX, addMastery, addPoint, addStar, ascensionPending, ascensionPowerAt, ascensionUnlocked, atCap, autoFill, canAddPoint, levelCap, skillDef, skillMax, starsFree,
  canRespec, estimate, fromSave, gainXp, pointsFree, pointsToPlace, pointsTotal, respec, respecCost, setRepeat, skillOpen, toSave, xpBoost,
  MASTERY, MOBS, mobGate, mobOpen, openMobs, masteryBonus, masteryDef, masteryTier, masteryTotals, masteryUnlocked, masteryVisible, gearStat, heroStats, levelMult, merge, mergeAll, mergeCost, mergesReady, mobDef, newGame, reqProgress, setTarget, tick, unlockFloor, xpMult, xpToNext, zoneLevels, zoneDef, zoneOpen,
  type GameEvent, type GameState, type Hero,
} from './index';

/** En helt på højt level. Level giver faste tal, så den er stærk nok til Meadow-bossen. */
function strong(s: GameState, level = 60) {
  const h = s.heroes[0]!;
  h.level = level;
  return h;
}
/** Sætter helten på sit loft for level, så den kan ascende. */
function earn(h: Hero) {
  h.level = levelCap(h.ascensions);
  h.xp = 0;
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

  it('Merge all merger nedefra og op og lader resten ligge', () => {
    const s = newGame();
    // 11 T1 giver 3 T2 (2 T1 tilbage), og med 2 T2 i forvejen er der 5 T2: ét T3.
    addItems(s, 'weapon', 1, 11);
    addItems(s, 'weapon', 2, 2);
    addItems(s, 'armor', 1, 2);
    expect(mergeCost(1)).toBe(3);
    expect(mergeCost(2)).toBe(5);
    expect(mergesReady(s, 'weapon')).toBe(4);
    expect(mergesReady(s, 'armor')).toBe(0);
    const before = s.mastery.merges;
    expect(mergeAll(s, 'weapon')).toBe(4);
    expect(s.gear.weapon.stash[1]).toBe(2);
    expect(s.gear.weapon.stash[2]).toBe(0);
    expect(s.gear.weapon.stash[3]).toBe(1);
    expect(s.gear.weapon.best).toBe(3);
    expect(s.mastery.merges).toBe(before + 4);
    expect(mergesReady(s, 'weapon')).toBe(0);
    expect(mergeAll(s, 'armor')).toBe(0);
    expect(s.gear.armor.stash[1]).toBe(2);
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
    s.kills.bat = mobDef('golem').unlock; s.kills.golem = mobDef('wraith').unlock;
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
  it('helten har et loft for sit level, og XP ved loftet går tabt', () => {
    expect([0, 1, 2, 3, 9].map(levelCap)).toEqual([ASCENSION.cap, ASCENSION.capNext, ASCENSION.capNext + ASCENSION.capStep, ASCENSION.capNext + 2 * ASCENSION.capStep, 60]);
    const s = newGame();
    const h = s.heroes[0]!;
    expect(atCap(h)).toBe(false);
    expect(canAscend(h)).toBe(false);
    expect(ascend(s, h)).toBe(false);
    // Helten stiger til loftet og ikke længere, uanset hvor meget XP den får.
    expect(gainXp(h, 1e9)).toBe(ASCENSION.cap - 1);
    expect(h.level).toBe(ASCENSION.cap);
    expect(h.xp).toBe(0);
    const total = h.ascXp;
    expect(gainXp(h, 500)).toBe(0);
    expect(h.level).toBe(ASCENSION.cap);
    expect(h.xp).toBe(0);
    expect(h.ascXp).toBe(total);
    expect(atCap(h)).toBe(true);
    expect(ascensionPending(h)).toBe(1);
    // Ved loftet kan helten ascende: level starter forfra, og loftet er højere.
    expect(ascend(s, h)).toBe(true);
    expect(h.ascensions).toBe(1);
    expect(h.level).toBe(1);
    expect(levelCap(h.ascensions)).toBe(ASCENSION.capNext);
    expect(canAscend(h)).toBe(false);
    // Én ascension ad gangen: der er ikke noget at indløse flere af.
    expect(ascend(s, h)).toBe(false);
    expect(s.mastery.ascensions).toBe(1);
    // Repeat last build slås til ved heltens første ascension.
    expect(h.build.repeat).toBe(true);
  });

  it('er låst, til dens floor i dungeonen er klaret, og bliver ved med at være åben', () => {
    const s = newGame(2);
    const h = s.heroes[0]!;
    expect(ascensionUnlocked(s)).toBe(false);
    // Heltens level åbner den ikke.
    h.level = levelCap(0);
    expect(ascensionUnlocked(s)).toBe(false);
    s.dungeon.record = unlockFloor('ascension');
    expect(ascensionUnlocked(s)).toBe(true);
    h.level = 1;
    expect(ascensionUnlocked(s)).toBe(true);
    // En helt, der har ascendet, holder den åben.
    s.dungeon.record = 0;
    h.ascensions = 1;
    expect(ascensionUnlocked(s)).toBe(true);
  });

  it('nulstiller heltens level og points, sender den til worldens første mob og lader gear og zoner være', () => {
    const s = newGame();
    const h = strong(s, 30);
    addItems(s, 'weapon', 3);
    s.defeated['meadow-boss'] = true;
    s.kills.spider = mobDef('bear').unlock;
    expect(setTarget(s, h, 'bear')).toBe(true);
    addPoint(h, 'might', 3); addPoint(h, 'vigor', 2);
    expect(ascend(s, earn(h))).toBe(true);
    expect(h.level).toBe(1);
    expect(h.xp).toBe(0);
    expect(h.ascensions).toBe(1);
    expect(h.build.points.might).toBe(0);
    expect(h.build.order).toEqual([]);
    // Uden det ville helten stå på en mob, den ikke kan klare på level 1.
    expect(h.target).toBe('slime');
    expect(s.gear.weapon.best).toBe(3);
    expect(zoneOpen(s, 'forest')).toBe(true);
    // Gearet giver stadig sine faste tal på level 1, ganget med ascensionens bonus.
    expect(heroStats(s, h).damage).toBeCloseTo((HERO_BASE.damage + gearStat('weapon', 3)) * ASCENSION.power);
  });

  it('kan ikke ascende midt i et bossforsøg', () => {
    const s = newGame();
    const h = earn(strong(s, 30));
    s.kills.wolf = 100; s.kills.boar = 50;
    tick(s, 0.05);
    expect(canAscend(h)).toBe(true);
    challenge(s, h, 'meadow-boss');
    expect(canAscend(h)).toBe(false);
  });

  it('er heltens egen: XP, Damage, Health og loftet følger helten selv', () => {
    const s = newGame(5);
    s.dungeon.record = unlockFloor('ascension');
    s.mastery.open = true;
    const h = strong(s, 30), other = addHero(s);
    const before = heroStats(s, other);
    ascend(s, earn(h));
    expect(xpBoost(h)).toBeCloseTo(1 + ASCENSION.xp);
    expect(xpBoost(other)).toBe(1);
    expect(heroStats(s, other).damage).toBeCloseTo(before.damage);
    expect(heroStats(s, other).maxHp).toBeCloseTo(before.maxHp);
    // Den anden helt er ikke nulstillet og har sit eget loft og sine egne stjerner.
    expect(other.ascensions).toBe(0);
    expect(levelCap(other.ascensions)).toBe(ASCENSION.cap);
    expect(ascensionPending(other)).toBe(0);
    expect(starsFree(other)).toBe(0);
    // Hver ascension ganger Damage og Health og lægger til XP.
    expect(ascensionPowerAt(2)).toBeCloseTo(ASCENSION.power ** 2);
    expect(ascensionPowerAt(0)).toBe(1);
    const ev: GameEvent[] = [];
    advance(s, 10, undefined, ev);
    const xpOf = (id: string) => {
      const kill = ev.find(e => e.t === 'kill' && e.hero === id);
      if (kill?.t !== 'kill') throw new Error('ingen kills');
      return kill.xp;
    };
    // Level 1 mod Slime (Lv 1) giver fuld XP, ganget med heltens eget boost. Trofæet for ascensions giver ikke XP oveni.
    expect(masteryBonus(s).xp).toBe(0);
    expect(xpOf(h.id)).toBeCloseTo(mobDef('slime').xp * (1 + ASCENSION.xp));
    expect(xpOf(other.id)).toBeCloseTo(mobDef('slime').xp);
    // Trofæet tæller alle heltes ascensions og giver alle flere gear drops: en andel af mobbens dropchance, ikke procentpoint.
    expect(masteryBonus(s).loot).toBeCloseTo(0.02);
    expect(heroStats(s, other).lootMult).toBeCloseTo(1.02);
  });

  it('breakpoints åbner nye skills', () => {
    const s = newGame(), h = s.heroes[0]!;
    expect(SKILLS.filter(k => skillOpen(h, k.id)).map(k => k.id)).toEqual(['might', 'vigor', 'haste']);
    expect(BREAKPOINTS.map(b => [b.at, b.name])).toEqual([[1, 'Precision'], [2, 'Ferocity'], [4, 'Fortune']]);
    h.ascensions = 1;
    expect(skillOpen(h, 'precision')).toBe(true);
    expect(skillOpen(h, 'ferocity')).toBe(false);
    // Der er ingen points fra start mere: stjernerne har overtaget den rolle.
    h.ascensions = 12;
    expect(pointsTotal(h)).toBe(0);
    expect(SKILLS.every(k => skillOpen(h, k.id))).toBe(true);
    // En anden helt har sine egne breakpoints.
    const other = addHero(s);
    expect(skillOpen(other, 'precision')).toBe(false);
  });
});

describe('skill points', () => {
  it('hvert level giver ét point, og en skill har et loft', () => {
    const s = newGame(), h = s.heroes[0]!;
    expect(pointsFree(h)).toBe(0);
    h.level = 4;
    expect(pointsFree(h)).toBe(3);
    const base = heroStats(s, h);
    expect(addPoint(h, 'might')).toBe(1);
    expect(heroStats(s, h).damage).toBeCloseTo(base.damage * 1.05);
    expect(addPoint(h, 'haste', 5)).toBe(2);
    expect(heroStats(s, h).speed).toBeCloseTo(base.speed + 0.06);
    expect(pointsFree(h)).toBe(0);
    expect(canAddPoint(h, 'vigor')).toBe(false);
    // En skill, der ikke er åben endnu, kan ikke få points.
    h.level = 40;
    expect(addPoint(h, 'precision')).toBe(0);
    expect(addPoint(h, 'haste', 99)).toBe(3);
    expect(h.build.points.haste).toBe(5);
    expect(heroStats(s, h).speed).toBeCloseTo(base.speed + 0.15);
  });

  it('points er heltens egne', () => {
    const s = newGame(), a = strong(s, 10), b = addHero(s, 'Hero 2');
    addPoint(a, 'might', 5);
    expect(b.build.points.might).toBe(0);
    expect(heroStats(s, b).damage).toBe(HERO_BASE.damage);
  });

  it('Repeat last build sætter points i samme rækkefølge efter en ascension', () => {
    const s = newGame(3), h = strong(s, 14);
    const order = ['might', 'vigor', 'haste', 'might', 'vigor'] as const;
    for (const id of order) addPoint(h, id);
    ascend(s, earn(h));
    // Første gang slås den til af sig selv.
    expect(h.build.repeat).toBe(true);
    expect(h.build.queue).toEqual([...order]);
    advance(s, 240);
    expect(h.level).toBeGreaterThan(3);
    expect(h.build.order).toEqual(order.slice(0, Math.min(order.length, h.level - 1)));
    expect(pointsFree(h)).toBe(Math.max(0, h.level - 1 - order.length));
    // Slået fra sætter den intet, og slået til igen fortsætter den, hvor den slap.
    const t = newGame(), g = strong(t, 14);
    for (const id of order) addPoint(g, id);
    ascend(t, earn(g));
    setRepeat(g, false);
    g.level = 3;
    expect(autoFill(g)).toBe(0);
    expect(pointsToPlace(g)).toBe(2);
    setRepeat(g, true);
    expect(g.build.order).toEqual(['might', 'vigor']);
  });

  it('Reset points koster Gold, giver alle points tilbage og slår Repeat last build fra', () => {
    const s = newGame(), h = strong(s, 6);
    addPoint(h, 'might', 5);
    expect(respecCost(h)).toBe(ASCENSION.respec * 5);
    expect(canRespec(s, h)).toBe(false);
    s.gold = new Decimal(60);
    h.build.repeat = true;
    expect(respec(s, h)).toBe(true);
    expect(s.gold.toNumber()).toBe(10);
    expect(pointsFree(h)).toBe(5);
    expect(h.build.points.might).toBe(0);
    expect(h.build.repeat).toBe(false);
    expect(respec(s, h)).toBe(false);
  });
});

describe('stjerner', () => {
  it('hver ascension giver én stjerne, som er stærkere end et point og aldrig nulstilles', () => {
    const s = newGame(), h = s.heroes[0]!;
    expect(starsFree(h)).toBe(0);
    expect(addStar(h, 'might')).toBe(false);
    ascend(s, earn(h));
    expect(starsFree(h)).toBe(1);
    const base = heroStats(s, h).damage;
    expect(addStar(h, 'might')).toBe(true);
    expect(heroStats(s, h).damage).toBeCloseTo(base * (1 + STAR.might.value));
    for (const k of SKILLS) expect(STAR[k.id].value, k.id).toBeGreaterThan(k.step);
    // Der er kun én at sætte pr. ascension.
    expect(starsFree(h)).toBe(0);
    expect(addStar(h, 'vigor')).toBe(false);
    // Den står der stadig efter den næste ascension, hvor points er væk.
    addPoint(earn(h), 'might', 4);
    ascend(s, h);
    expect(h.build.points.might).toBe(0);
    expect(h.stars.might).toBe(1);
    expect(heroStats(s, h).damage).toBeCloseTo(HERO_BASE.damage * (1 + STAR.might.value) * ASCENSION.power ** 2);
    expect(starsFree(h)).toBe(1);
  });

  it('en stjerne hæver skillens loft, og chancer og fart får mindst', () => {
    const s = newGame(), h = s.heroes[0]!;
    h.ascensions = 9;
    expect(skillMax(h, 'might')).toBe(skillDef('might').max);
    addStar(h, 'might');
    expect(skillMax(h, 'might')).toBe(skillDef('might').max + STAR.might.max);
    h.level = 60;
    expect(addPoint(h, 'might', 99)).toBe(skillDef('might').max + STAR.might.max);
    expect(STAR.haste.max).toBe(1);
    expect(STAR.precision.max).toBe(1);
    expect(STAR.fortune.max).toBe(1);
    expect(STAR.might.max).toBeGreaterThan(STAR.precision.max);
    // Fortune har sit eget tal: to points ville kun være 2 % af dropchancen.
    addStar(h, 'fortune');
    expect(heroStats(s, h).lootMult).toBeCloseTo(1 + STAR.fortune.value);
    expect(STAR.fortune.value).toBeGreaterThanOrEqual(0.1);
    // Selv med alle stjerner i Precision og alle points når crit chance ikke i nærheden af 100 %.
    for (let i = 0; i < STAR_MAX; i++) addStar(h, 'precision');
    addPoint(h, 'precision', 99);
    expect(heroStats(s, h).critChance).toBeLessThan(0.5);
  });

  it('der kan højst stå tre stjerner i én skill, og kun i en skill, der er åben', () => {
    const s = newGame(), h = s.heroes[0]!;
    h.ascensions = 3;
    // Fortune åbner først senere.
    expect(addStar(h, 'fortune')).toBe(false);
    for (let i = 0; i < STAR_MAX; i++) expect(addStar(h, 'might')).toBe(true);
    h.ascensions = 9;
    expect(starsFree(h)).toBe(6);
    expect(addStar(h, 'might')).toBe(false);
    expect(h.stars.might).toBe(STAR_MAX);
    expect(addStar(h, 'fortune')).toBe(true);
    // Der er plads til alle de stjerner, en helt får i World 1.
    expect(SKILLS.length * STAR_MAX).toBeGreaterThanOrEqual(9);
    // Stjernerne gemmes sammen med helten.
    const back = fromSave(JSON.stringify(toSave(s, 0)))!.state.heroes[0]!;
    expect(back.stars).toEqual(h.stars);
    expect(starsFree(back)).toBe(starsFree(h));
  });
});

describe('gamle gem og ascension', () => {
  const to = (level: number) => { let xp = 0; for (let l = 1; l < level; l++) xp += xpToNext(l); return xp; };

  it('et gem med Essence og traits får sine ascensions og frie points', () => {
    const old = (count: number, level: number, top: number) => {
      const file = JSON.parse(JSON.stringify(toSave(newGame(), 0)));
      file.v = 3;
      delete file.state.ascension;
      const h = file.state.heroes[0];
      delete h.ascensions; delete h.build; delete h.stars; delete h.ascXp;
      h.level = level;
      h.ascension = { count, essence: 40, earned: 90, traits: { might: 4, vigor: 2 } };
      file.state.lifetime.maxLevel = top;
      return fromSave(file)!.state.heroes[0]!;
    };
    // Tre gamle ascensions bliver til færre af de nye, og points er frie.
    const h = old(3, 9, 24);
    expect(h.ascensions).toBeGreaterThanOrEqual(1);
    expect(h.ascensions).toBeLessThanOrEqual(3);
    expect(h.build.points.might).toBe(0);
    expect(pointsFree(h)).toBe(8);
    expect(starsFree(h)).toBe(h.ascensions);
    // En helt uden ascensions, men på højt level, får nok til, at loftet kan rumme dens level.
    const high = old(0, 30, 30);
    expect(high.level).toBe(30);
    expect(levelCap(high.ascensions)).toBeGreaterThanOrEqual(30);
  });

  it('et gem fra dengang ascension var fælles giver den til helten', () => {
    const file = JSON.parse(JSON.stringify(toSave(newGame(), 0)));
    file.v = 4;
    file.state.ascension = 3;
    delete file.state.heroes[0].ascXp; delete file.state.heroes[0].stars;
    file.state.heroes[0].ascensions = 5;
    file.state.heroes[0].level = 4;
    file.state.heroes[0].build.order = ['precision', 'ferocity', 'fortune'];
    const h = fromSave(file)!.state.heroes[0]!;
    expect(h.ascensions).toBe(2);
    // Precision og Ferocity er åbne ved ascension 2, Fortune er ikke.
    expect(h.build.order).toEqual(['precision', 'ferocity']);
  });

  it('et gem fra kurven (version 7) får sine ascension levels regnet om, og stjernerne er frie', () => {
    const old = (ascensions: number, ascXp: number, level: number) => {
      const file = JSON.parse(JSON.stringify(toSave(newGame(), 0)));
      file.v = 7;
      const o = file.state.heroes[0];
      delete o.stars;
      Object.assign(o, { ascensions, ascXp, level, xp: 3 });
      return fromSave(file)!.state.heroes[0]!;
    };
    // 19 gamle levels svarer til 9 nye, så styrken er nogenlunde den samme som før.
    const late = old(19, 4e6, 50);
    expect(late.ascensions).toBe(9);
    expect(late.level).toBe(50);
    expect(late.stars).toEqual({ might: 0, vigor: 0, haste: 0, precision: 0, ferocity: 0, fortune: 0 });
    expect(starsFree(late)).toBe(9);
    // Levels, der ventede på Ascend, tæller med.
    expect(old(0, 776 * (1 + 1.5 + 1.5 ** 2 + 1.5 ** 3) + 1, 12).ascensions).toBe(2);
    // En helt, der lige er startet, har ingen.
    const fresh = old(0, to(10), 10);
    expect(fresh.ascensions).toBe(0);
    expect(fresh.level).toBe(10);
    expect(fresh.xp).toBe(3);
    // En helt over sit nye loft får de ascensions, der skal til, og står så på loftet uden XP mod det næste level.
    const tall = old(2, 3000, 30);
    expect(levelCap(tall.ascensions)).toBe(30);
    expect(tall.level).toBe(30);
    expect(tall.xp).toBe(0);
    expect(canAscend(tall)).toBe(true);
  });
});

describe('mastery', () => {
  it('viser sig, når dens floor i dungeonen er klaret, og tæller kills for sig fra start', () => {
    const s = newGame(4);
    expect(masteryUnlocked(s)).toBe(false);
    const ev: GameEvent[] = [];
    advance(s, 30, undefined, ev);
    expect(masteryUnlocked(s)).toBe(false);
    expect(s.mastery.kills.slime).toBe(s.kills.slime);
    expect(s.mastery.kills.slime).toBeGreaterThan(0);
    // Før den er åben, tælles der i stilhed, og trofæerne giver intet.
    addMastery(s, 'mob:wolf', ev, 100);
    expect(ev.some(e => e.t === 'trophy')).toBe(false);
    expect(masteryBonus(s).damage).toBe(0);
    s.dungeon.record = unlockFloor('mastery');
    expect(masteryUnlocked(s)).toBe(true);
    expect(masteryBonus(s).damage).toBeCloseTo(masteryDef('mob:wolf').step);
  });

  it('giver et trin pr. tærskel, og hvert trin giver bonus', () => {
    const s = newGame();
    s.dungeon.record = unlockFloor('mastery');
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
    s.dungeon.record = unlockFloor('mastery');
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
    s.dungeon.record = unlockFloor('mastery');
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
    s.gear.weapon.best = 3; s.gear.armor.best = 3;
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
    s.mastery.open = true;
    const h = strong(s, 30);
    expect(masteryVisible(s, masteryDef('mob:bear'))).toBe(false);
    expect(masteryVisible(s, masteryDef('gear:merges'))).toBe(true);
    expect(masteryVisible(s, masteryDef('ascension:count'))).toBe(false);
    addItems(s, 'weapon', 1, 3);
    merge(s, 'weapon', 1);
    expect(s.mastery.merges).toBe(1);
    const ev: GameEvent[] = [];
    ascend(s, earn(h), ev);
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
    s.gear.weapon.best = 3; s.gear.armor.best = 3;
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
    // Den nye zones første mob er åben med det samme. Resten har deres krav.
    expect(setTarget(s, h, 'bear')).toBe(false);
    expect(setTarget(s, h, 'spider')).toBe(true);
  });

  it('åbner kun zonens første mob fra start, og kills åbner den næste', () => {
    const s = newGame(3), h = s.heroes[0]!;
    expect(openMobs(s).map(m => m.id)).toEqual(['slime']);
    expect(mobGate(s, 'slime')).toBeNull();
    expect(mobGate(s, 'wolf')).toEqual({ mob: 'slime', kills: 0, need: mobDef('wolf').unlock });
    expect(setTarget(s, h, 'wolf')).toBe(false);
    expect(h.target).toBe('slime');

    // Det kill, der klarer kravet, melder mobben åben, og kun det.
    s.kills.slime = mobDef('wolf').unlock - 1;
    expect(mobOpen(s, 'wolf')).toBe(false);
    const ev: GameEvent[] = [];
    for (let i = 0; i < 4000 && s.kills.slime! < mobDef('wolf').unlock + 2; i++) tick(s, 0.05, ev);
    expect(ev.filter(e => e.t === 'mobOpen')).toEqual([{ t: 'mobOpen', mob: 'wolf' }]);
    expect(mobOpen(s, 'wolf')).toBe(true);
    expect(mobOpen(s, 'boar')).toBe(false);
    expect(setTarget(s, h, 'wolf')).toBe(true);
  });

  it('holder en mob åben, når helten ascender, og kravene ligger under bossens', () => {
    const s = newGame(), h = earn(s.heroes[0]!);
    s.kills.slime = mobDef('wolf').unlock; s.kills.wolf = mobDef('boar').unlock;
    setTarget(s, h, 'boar');
    expect(ascend(s, h)).toBe(true);
    expect(h.target).toBe('slime');
    expect(setTarget(s, h, 'boar')).toBe(true);
    // Hver mob med et krav har en mob før sig i samme zone, og bossens eget krav til den mob er større, så bossen aldrig er klar før zonens mobs.
    for (const m of MOBS.filter(x => x.unlock > 0)) {
      const z = zoneDef(m.zone), prev = z.mobs[z.mobs.indexOf(m) - 1]!;
      expect(prev).toBeDefined();
      const req = z.boss.req.find(r => r.mob === prev.id);
      if (req) expect(req.kills).toBeGreaterThan(m.unlock);
    }
    for (const z of [zoneDef('meadow'), zoneDef('forest'), zoneDef('caves')]) expect(z.mobs[0]!.unlock).toBe(0);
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
