import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  ABILITY, DAMAGE_SPREAD, MOBS, SCROLLS, STEP, unlockFloor,
  abilitiesUnlocked, abilityCost, abilitySlots, abilityTuning, advance, challenge, cloneState, dungeonReach, enterDungeon, equipAbility, estimate, flurryDmg,
  gainScrolls, grantAbility, syncAbilities, heroStats, loadout, newGame, powerMult, setTarget, tick, upgradeAbility, windHeal,
  type GameEvent, type GameState,
} from './index';

// abilityTuning.on er en kontakt til simulatoren. Testene sørger for, at den står tændt, som i spillet.
beforeEach(() => { abilityTuning.on = true; });
afterEach(() => { abilityTuning.on = false; });

/** Et spil, hvor Abilities er åbne, alle mobs kan vælges, og helten står klar til at slås mod en bestemt mob. */
function facing(mob: string, level = 1): GameState {
  const s = newGame();
  s.dungeon.record = unlockFloor('ascension'); s.dungeon.seen = true;
  s.defeated['meadow-boss'] = true;
  s.defeated['forest-boss'] = true;
  for (const m of MOBS) s.mobsOpen[m.id] = true;
  s.heroes[0]!.level = level;
  setTarget(s, s.heroes[0]!, mob);
  return s;
}
const hits = (ev: GameEvent[]) => ev.filter((e): e is GameEvent & { t: 'hit' } => e.t === 'hit');
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
/** Går frem, til helten står i en kamp mod sin mob. */
function toFight(s: GameState): void {
  for (let i = 0; i < 2000 && !(s.heroes[0]!.fight.phase === 'fight' && s.heroes[0]!.fight.enemy?.id === s.heroes[0]!.target); i++) tick(s, STEP);
}

describe('abilities: kontakten og oplåsning', () => {
  it('kan slås fra (simulatorens kontakt)', () => {
    abilityTuning.on = false;
    const s = facing('wolf'), h = s.heroes[0]!;
    s.abilities.level.power = 1; h.abilities[0] = 'power';
    expect(abilitiesUnlocked(s)).toBe(false);
    expect(loadout(s, h)).toBeNull();
    expect(gainScrolls(s, 5, 'chest')).toBe(0);
    expect(s.abilities.scrolls).toBe(0);
  });

  it('uden en ability i et slot er kampen præcis som før', () => {
    const run = (on: boolean) => {
      abilityTuning.on = on;
      const s = newGame(7), h = s.heroes[0]!;
      s.dungeon.seen = true; h.level = 12;
      // Rekorden er under det floor, der åbner Abilities, så ingen Scrolls falder.
      advance(s, 300);
      return { xp: h.xp, level: h.level, gold: s.gold.toString(), kills: s.lifetime.kills, seed: s.seed };
    };
    expect(run(true)).toEqual(run(false));
  });

  it('floor 5 giver Power Strike i det første slot', () => {
    const s = newGame(), h = s.heroes[0]!;
    s.dungeon.seen = true; s.dungeon.record = unlockFloor('abilities') - 1; h.level = 30;
    expect(enterDungeon(s, h)).toBe(true);
    for (let i = 0; i < 20000 && s.dungeon.record < unlockFloor('abilities'); i++) tick(s, STEP);
    expect(s.dungeon.record).toBeGreaterThanOrEqual(unlockFloor('abilities'));
    expect(s.abilities.level.power).toBe(1);
    expect(h.abilities[0]).toBe('power');
    expect(loadout(s, h)?.power).toBe(1);
  });

  it('en boss giver Scrolls og sin ability, første gang den falder', () => {
    const s = newGame(), h = s.heroes[0]!;
    s.dungeon.record = unlockFloor('ascension'); s.dungeon.seen = true; h.level = 60;
    s.gear.weapon.best = 5; s.gear.armor.best = 5;
    s.kills.wolf = 100; s.kills.boar = 50;
    tick(s, STEP);
    expect(challenge(s, h, 'meadow-boss')).toBe(true);
    for (let i = 0; i < 20000 && !s.defeated['meadow-boss']; i++) tick(s, STEP);
    expect(s.defeated['meadow-boss']).toBe(true);
    expect(s.abilities.from.boss).toBe(SCROLLS.boss[0]);
    expect(s.abilities.level.wind).toBe(1);
  });

  it('slots åbner ved bestemte ascensions, og en ability sidder kun ét sted', () => {
    const s = facing('wolf'), h = s.heroes[0]!;
    grantAbility(s, 'power'); grantAbility(s, 'flurry');
    expect(abilitySlots(h, s)).toBe(1);
    expect(h.abilities).toEqual(['power', null, null]);
    expect(equipAbility(s, h, 1, 'flurry')).toBe(false);
    h.ascensions = ABILITY.slots[1]!;
    expect(abilitySlots(h, s)).toBe(2);
    expect(equipAbility(s, h, 1, 'flurry')).toBe(true);
    // Flyttes Power Strike til slot 2, bytter de plads.
    expect(equipAbility(s, h, 1, 'power')).toBe(true);
    expect(h.abilities).toEqual(['flurry', 'power', null]);
    expect(equipAbility(s, h, 0, 'bash')).toBe(false);
    h.ascensions = ABILITY.slots[2]!;
    expect(abilitySlots(h, s)).toBe(3);
  });

  it('level koster Scrolls: 3 × n², og Flurry købes', () => {
    const s = facing('wolf');
    grantAbility(s, 'power');
    expect(abilityCost(s, 'power')).toBe(ABILITY.cost);
    expect(abilityCost(s, 'flurry')).toBe(ABILITY.buy);
    expect(abilityCost(s, 'wind')).toBe(Infinity);
    expect(upgradeAbility(s, 'power')).toBe(false);
    gainScrolls(s, ABILITY.cost + ABILITY.buy, 'guard');
    expect(upgradeAbility(s, 'power')).toBe(true);
    expect(s.abilities.level.power).toBe(2);
    expect(abilityCost(s, 'power')).toBe(ABILITY.cost * 4);
    expect(upgradeAbility(s, 'flurry')).toBe(true);
    expect(s.abilities.level.flurry).toBe(1);
    expect(s.abilities.scrolls).toBe(0);
    s.abilities.level.power = ABILITY.maxLevel;
    expect(abilityCost(s, 'power')).toBe(Infinity);
  });
});

describe('abilities i kampen', () => {
  it('Power Strike: hvert femte slag er hårdere', () => {
    const s = facing('bear', 60), h = s.heroes[0]!;
    grantAbility(s, 'power');
    const ev: GameEvent[] = [];
    advance(s, 600, undefined, ev);
    const all = hits(ev), strong = all.filter(e => e.ability === 'power'), plain = all.filter(e => !e.ability && !e.charge);
    expect(all.length).toBeGreaterThan(200);
    expect(Math.abs(strong.length - all.length / ABILITY.power.every)).toBeLessThanOrEqual(1);
    const ratio = mean(strong.map(e => e.dmg)) / mean(plain.map(e => e.dmg));
    expect(ratio).toBeGreaterThan(powerMult(1) * 0.95);
    expect(ratio).toBeLessThan(powerMult(1) * 1.05);
    expect(h.level).toBe(60);
  });

  it('Power Strike slår igennem Armor, og estimate regner med det', () => {
    const s = facing('golem', 40), h = s.heroes[0]!;
    const before = estimate(s, h, 'golem').timeToKill;
    grantAbility(s, 'power');
    s.abilities.level.power = ABILITY.maxLevel;
    expect(estimate(s, h, 'golem').timeToKill).toBeLessThan(before);
  });

  it('Flurry: to ekstra slag på en cooldown, og fjenden regenererer ikke bagefter', () => {
    const s = facing('treant', 40), h = s.heroes[0]!;
    grantAbility(s, 'flurry');
    expect(h.abilities[0]).toBe('flurry');
    toFight(s);
    const f = h.fight;
    // Cooldownen er lige ved at være gået.
    tick(s, STEP);
    f.ab!.flurry = ABILITY.flurry.cd;
    f.enemy!.hp = f.enemy!.maxHp;
    const ev: GameEvent[] = [];
    tick(s, STEP, ev);
    const extra = hits(ev).filter(e => e.ability === 'flurry');
    expect(extra.length).toBe(ABILITY.flurry.hits);
    const dmg = heroStats(s, h).damage;
    for (const e of extra) {
      expect(e.dmg).toBeGreaterThan(dmg * flurryDmg(1) * (1 - DAMAGE_SPREAD) - 1e-9);
      expect(e.dmg).toBeLessThan(dmg * flurryDmg(1) * (1 + DAMAGE_SPREAD) + 1e-9);
    }
    expect(f.enemy!.calm).toBe(ABILITY.flurry.pause);
    // Så længe pausen varer, heler Treant ikke: uden slag fra helten står dens liv stille.
    const hp = f.enemy!.hp;
    f.atk = -1000;
    tick(s, 1);
    expect(f.enemy!.hp).toBe(hp);
    f.enemy!.calm = 0;
    tick(s, 1);
    expect(f.enemy!.hp).toBeGreaterThan(hp);
  });

  it('Shield Bash: fjenden står stille og slår ikke imens', () => {
    const s = facing('bear', 40), h = s.heroes[0]!;
    grantAbility(s, 'bash');
    toFight(s);
    const f = h.fight;
    tick(s, STEP);
    f.ab!.bash = ABILITY.bash.cd;
    f.enemy!.hp = f.enemy!.maxHp = 1e9;
    const ev: GameEvent[] = [];
    tick(s, STEP, ev);
    expect(hits(ev).some(e => e.ability === 'bash')).toBe(true);
    expect(f.enemy!.stun).toBeGreaterThan(0);
    // Mens den står stille, går hverken dens angrebsbjælke eller Enrage-uret.
    const atk = f.enemy!.atk, t = f.enemy!.t;
    ev.length = 0;
    advance(s, 0.5, undefined, ev);
    expect(f.enemy!.atk).toBe(atk);
    expect(f.enemy!.t).toBe(t);
    expect(ev.some(e => e.t === 'hurt')).toBe(false);
    // Bagefter slår den igen.
    advance(s, 3, undefined, ev);
    expect(ev.some(e => e.t === 'hurt')).toBe(true);
  });

  it('Bloodlust: skaden vokser, jo længere kampen varer, og starter forfra i den næste kamp', () => {
    const s = facing('bear', 40), h = s.heroes[0]!;
    grantAbility(s, 'lust');
    toFight(s);
    const f = h.fight, dmg = heroStats(s, h).damage;
    tick(s, STEP);
    f.enemy!.hp = f.enemy!.maxHp = 1e9;
    // Efter 30 sekunder står Bloodlust på sit loft.
    f.ab!.lust = ABILITY.lust.every * ABILITY.lust.max;
    const ev: GameEvent[] = [];
    advance(s, 5, undefined, ev);
    const top = 1 + ABILITY.lust.dmg[0] * ABILITY.lust.max;
    for (const e of hits(ev)) {
      expect(e.dmg).toBeGreaterThan(dmg * top * (1 - DAMAGE_SPREAD) - 1e-9);
      expect(e.dmg).toBeLessThan(dmg * top * (1 + DAMAGE_SPREAD) + 1e-9);
    }
    expect(hits(ev).length).toBeGreaterThan(2);
    // En lang kamp går hurtigere med Bloodlust, og en kort er den samme.
    const long = facing('wolf', 40), lh = long.heroes[0]!;
    long.gear.weapon.best = 4;
    const slow = estimate(long, lh, 'forest-boss').timeToKill, quick = estimate(long, lh, 'slime').timeToKill;
    expect(slow).toBeGreaterThan(ABILITY.lust.every * 2);
    expect(Number.isFinite(slow)).toBe(true);
    grantAbility(long, 'lust');
    expect(estimate(long, lh, 'forest-boss').timeToKill).toBeLessThan(slow);
    expect(estimate(long, lh, 'slime').timeToKill).toBe(quick);
    f.enemy!.hp = 1;
    advance(s, 2);
    toFight(s);
    expect(f.ab!.lust).toBeLessThan(ABILITY.lust.every);
  });

  it('Second Wind: én gang i et bossforsøg', () => {
    const s = facing('wolf', 20), h = s.heroes[0]!;
    grantAbility(s, 'wind');
    s.kills.wraith = 1000;
    s.defeated['caves-boss'] = true;
    tick(s, STEP);
    expect(challenge(s, h, 'warden-1')).toBe(true);
    const f = h.fight, max = heroStats(s, h).maxHp;
    tick(s, STEP);
    f.hp = max * 0.3;
    f.enemy!.atk = -1000;
    tick(s, STEP);
    expect(f.hp).toBeCloseTo(max * (0.3 + windHeal(1)), 6);
    expect(f.ab!.windUsed).toBe(true);
    f.hp = max * 0.3;
    tick(s, STEP);
    expect(f.hp).toBeCloseTo(max * 0.3, 6);
  });

  it('Second Wind: på en cooldown i zonerne, og én gang pr. blok i dungeonReach', () => {
    const s = facing('wolf', 20), h = s.heroes[0]!;
    grantAbility(s, 'wind');
    toFight(s);
    const f = h.fight, max = heroStats(s, h).maxHp;
    tick(s, STEP);
    f.hp = max * 0.3;
    f.enemy!.atk = -1000;
    f.enemy!.hp = f.enemy!.maxHp = 1e9;
    tick(s, STEP);
    expect(f.hp).toBeCloseTo(max * (0.3 + windHeal(1)), 6);
    expect(f.ab!.wind).toBe(ABILITY.wind.cd);
    f.hp = max * 0.3;
    tick(s, STEP);
    expect(f.hp).toBeCloseTo(max * 0.3, 6);
    // Med Second Wind når helten mindst lige så langt i dungeonen.
    const a = facing('wolf', 20), ah = a.heroes[0]!;
    const without = dungeonReach(a, ah, 1);
    grantAbility(a, 'wind');
    a.abilities.level.wind = ABILITY.maxLevel;
    expect(dungeonReach(a, ah, 1)).toBeGreaterThanOrEqual(without);
  });

  it('en kopi af tilstanden får abilities med', () => {
    const s = facing('wolf', 20), h = s.heroes[0]!;
    grantAbility(s, 'power');
    // De to bosser, der er slået i dette spil, har givet deres abilities.
    syncAbilities(s);
    gainScrolls(s, 7, 'elite');
    toFight(s);
    advance(s, 3);
    const c = cloneState(s);
    expect(c.abilities).toEqual(s.abilities);
    expect(c.heroes[0]!.abilities).toEqual(h.abilities);
    c.abilities.level.power = 5;
    expect(s.abilities.level.power).toBe(1);
    if (h.fight.ab) expect(c.heroes[0]!.fight.ab).not.toBe(h.fight.ab);
  });
});
