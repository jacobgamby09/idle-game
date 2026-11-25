import { describe, expect, it } from 'vitest';
import {
  CRIT, ENRAGE, MASTERY, MOBS, SKILLS,
  addItems, addPoint, advance, bossDef, challenge, enrageMult, estimate, fromSave, heroStats, masteryBonus, masteryDef, mobDef, newGame, setTarget, soak, toSave,
  type GameEvent, type GameState, type SkillId,
} from './index';

/** Et spil, hvor alle zoner er åbne, og helten står klar til at slås mod en bestemt mob. */
function facing(mob: string, level = 1): GameState {
  const s = newGame();
  // Dungeonens floors har åbnet systemerne (her til og med Ascension), så trofæer og skills virker.
  s.dungeon.record = 20; s.mastery.open = true;
  s.defeated['meadow-boss'] = true;
  s.defeated['forest-boss'] = true;
  // Alle mobs er åbne, uden om deres kill-krav.
  for (const m of MOBS) s.mobsOpen[m.id] = true;
  s.heroes[0]!.level = level;
  setTarget(s, s.heroes[0]!, mob);
  return s;
}

/** Fylder en skill helt op, uden at røre heltens level eller den fælles ascension. */
function max(s: GameState, id: SkillId) {
  s.heroes[0]!.build.points[id] = SKILLS.find(k => k.id === id)!.max;
}

describe('crit', () => {
  it('en helt uden points critter ikke', () => {
    const s = facing('bear', 25), h = s.heroes[0]!;
    expect(heroStats(s, h).critChance).toBe(CRIT.chance);
    expect(heroStats(s, h).critMult).toBe(CRIT.mult);
    const ev: GameEvent[] = [];
    advance(s, 60, undefined, ev);
    expect(ev.some(e => e.t === 'hit' && e.crit)).toBe(false);
  });

  it('Precision giver chancen, og Ferocity gør hvert crit større', () => {
    const s = newGame(), h = s.heroes[0]!;
    h.build.points.precision = 2; h.build.points.ferocity = 1;
    expect(heroStats(s, h).critChance).toBeCloseTo(0.04);
    expect(heroStats(s, h).critMult).toBeCloseTo(1.6);
    max(s, 'precision'); max(s, 'ferocity');
    expect(heroStats(s, h).critChance).toBeCloseTo(0.2);
    expect(heroStats(s, h).critMult).toBeCloseTo(2.5);
  });

  it('crits sker så tit, som chancen siger, og gør mere skade', () => {
    // En helt på højt level stiger ikke i level undervejs, og Spider dropper ikke våben, så skaden er den samme i hele forsøget.
    const s = facing('spider', 60), h = s.heroes[0]!;
    max(s, 'precision');
    const dmg = heroStats(s, h).damage;
    const ev: GameEvent[] = [];
    advance(s, 1500, undefined, ev);
    expect(h.level).toBe(60);
    const hits = ev.filter(e => e.t === 'hit');
    const crits = hits.filter(e => e.t === 'hit' && e.crit);
    expect(hits.length).toBeGreaterThan(200);
    expect(crits.length / hits.length).toBeGreaterThan(0.12);
    expect(crits.length / hits.length).toBeLessThan(0.28);
    for (const e of hits) if (e.t === 'hit') {
      if (e.crit) expect(e.dmg).toBeGreaterThan(dmg * 1.1);
      else expect(e.dmg).toBeLessThanOrEqual(dmg * 1.1 + 1e-9);
    }
  });

  it('et crit slår igennem Armor', () => {
    const s = facing('golem', 30), h = s.heroes[0]!;
    addItems(s, 'weapon', 3);
    const golem = mobDef('golem'), hs = heroStats(s, h);
    // Et almindeligt slag bliver næsten spist, men et crit på ×2,5 kommer igennem.
    const plain = soak(hs.damage, golem.armor), crit = soak(hs.damage * 2.5, golem.armor);
    expect(crit / plain).toBeGreaterThan(2.5);
    const before = estimate(s, h, 'golem').timeToKill;
    max(s, 'precision'); max(s, 'ferocity');
    expect(estimate(s, h, 'golem').timeToKill).toBeLessThan(before);
  });

  it('points i Precision og Ferocity gemmes, og en ny helt har 0 i hver skill', () => {
    const s = newGame(), h = s.heroes[0]!;
    // Ferocity åbner ved ascension 3, og Lv 10 giver 9 points.
    h.ascensions = 3; h.level = 10;
    expect(addPoint(h, 'precision')).toBe(1);
    expect(addPoint(h, 'ferocity', 2)).toBe(2);
    const r = fromSave(JSON.stringify(toSave(s, 1)))!.state.heroes[0]!;
    expect(r.build.points.precision).toBe(1);
    expect(r.build.points.ferocity).toBe(2);
    expect(r.build.order).toEqual(['precision', 'ferocity', 'ferocity']);
    for (const k of SKILLS) expect(newGame().heroes[0]!.build.points[k.id]).toBe(0);
  });
});

describe('Pierce og Block fra mastery', () => {
  it('trofæet giver svaret på mobbens egen egenskab', () => {
    expect(masteryDef('mob:boar').bonus).toBe('pierce');
    expect(masteryDef('mob:golem').bonus).toBe('pierce');
    expect(masteryDef('mob:spider').bonus).toBe('block');
    expect(masteryDef('mob:bat').bonus).toBe('block');
    // Hver mob har stadig sit eget trofæ.
    expect(MASTERY.filter(d => d.group === 'mob')).toHaveLength(9);
  });

  it('Pierce ignorerer en del af fjendens Armor', () => {
    const s = facing('golem', 40), h = s.heroes[0]!;
    addItems(s, 'weapon', 5);
    h.ascensions = 6;
    expect(heroStats(s, h).pierce).toBe(0);
    const before = estimate(s, h, 'golem').timeToKill;
    s.mastery.kills.boar = 1000;   // Bronze: to trin
    s.mastery.kills.golem = 100;   // Wood: ét trin
    expect(masteryBonus(s).pierce).toBeCloseTo(0.15);
    expect(heroStats(s, h).pierce).toBeCloseTo(0.15);
    expect(estimate(s, h, 'golem').timeToKill).toBeLessThan(before);
    // I kampen er slaget heltens skade minus den Armor, der er tilbage.
    const golem = mobDef('golem'), dmg = heroStats(s, h).damage;
    const ev: GameEvent[] = [];
    advance(s, 15, undefined, ev);
    const hits = ev.filter(e => e.t === 'hit');
    expect(hits.length).toBeGreaterThan(0);
    for (const e of hits) if (e.t === 'hit') {
      expect(e.dmg).toBeGreaterThanOrEqual(soak(dmg * 0.9, golem.armor * 0.85) - 1e-9);
      expect(e.dmg).toBeLessThanOrEqual(soak(dmg * 1.1, golem.armor * 0.85) + 1e-9);
    }
  });

  it('Block fra trofæer ganger Shield op', () => {
    const s = newGame(), h = s.heroes[0]!;
    s.dungeon.record = 20; s.mastery.open = true;
    addItems(s, 'shield', 2);
    const base = heroStats(s, h).block;
    s.mastery.kills.spider = 100;
    s.mastery.kills.bat = 100;
    expect(heroStats(s, h).block).toBeCloseTo(base * 1.1);
  });
});

describe('Enrage', () => {
  it('kun bosser har Enrage', () => {
    expect(bossDef('caves-boss').enrage).toBe(true);
    expect(bossDef('warden-1').enrage).toBe(true);
    expect(bossDef('meadow-boss').enrage).toBe(false);
    expect(mobDef('golem').enrage).toBe(false);
  });

  it('skaden stiger i trin, jo længere kampen varer', () => {
    expect(enrageMult(0)).toBe(1);
    expect(enrageMult(ENRAGE.every - 0.01)).toBe(1);
    expect(enrageMult(ENRAGE.every)).toBeCloseTo(1 + ENRAGE.step);
    expect(enrageMult(ENRAGE.every * 2.5)).toBeCloseTo(1 + ENRAGE.step * 2);
  });

  it('bossen slår hårdere og melder det undervejs', () => {
    const s = facing('golem', 60), h = s.heroes[0]!;
    addItems(s, 'armor', 9);
    s.kills.golem = 999; s.kills.wraith = 999;
    expect(challenge(s, h, 'caves-boss')).toBe(true);
    const wyrm = bossDef('caves-boss'), block = heroStats(s, h).block;
    const ev: GameEvent[] = [];
    advance(s, ENRAGE.every * 2 + 2, undefined, ev);
    expect(h.fight.mode).toBe('boss');
    expect(ev.filter(e => e.t === 'enrage').map(e => (e.t === 'enrage' ? e.stacks : 0))).toEqual([1, 2]);
    const hurts = ev.filter(e => e.t === 'hurt').map(e => (e.t === 'hurt' ? e.dmg : 0));
    expect(hurts[0]).toBeCloseTo(soak(wyrm.dmg, block));
    expect(hurts[hurts.length - 1]).toBeCloseTo(soak(wyrm.dmg * (1 + ENRAGE.step * 2), block));
  });

  it('vurderingen regner Enrage med', () => {
    const s = facing('golem', 60), h = s.heroes[0]!;
    addItems(s, 'weapon', 5);
    const wyrm = bossDef('caves-boss'), hs = heroStats(s, h), e = estimate(s, h, 'caves-boss');
    expect(e.timeToKill).toBeGreaterThan(ENRAGE.every);
    expect(e.damageTaken).toBeGreaterThan(Math.floor(e.timeToKill * wyrm.speed) * soak(wyrm.dmg, hs.block));
  });
});
