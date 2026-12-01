import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  BOSSES, BURROW, DEPTHS, LOOP2, MOBS, RELICS, RUNS, SHOP, SKILLS, ZDUNGEONS,
  abilitiesUnlocked, abilitySlots, accountPower, advance, ascensionUnlocked, bossStatus, buyShop, canAscend, canBuyMineUp, canBuyShop, challenge,
  challengeMineBoss, cooldownSpeed, forgeCost, geodeChance, heroStats, levelCap, masteryUnlocked, mineOpen, mineWalkTime, mobGate, mobOpen, newGame,
  openMobs, oreYield, rareChance, relicValue, richChance, runDmg, runEstimate, runHp, runLevel, runReward, runStart, setAuto, setRuns, setTarget,
  shopSectionOpen, shopShown, shopSteps, shopUnlocked, skillMax, skillOpen, totalHeroLevels, walkHeal, xpMult, zdOpen,
  SAVE_VERSION, fromSave, heroMount, offlineProgress, toSave,
  type GameEvent, type GameState, type Hero,
} from './index';

// 20-mobs runs (Jacobs plan 1. dec. 2026): modellen ligger bag sin egen kontakt, som spillet har slukket. Her er den tændt.
beforeEach(() => setRuns(true));
afterEach(() => setRuns(false));

/** Et spil, hvor helten er stærk nok til at fælde alt i Meadow med ét slag. */
function strong(seed = 1): { s: GameState; h: Hero } {
  const s = newGame(seed), h = s.heroes[0]!;
  h.level = 40;
  s.gear.weapon.best = 5;
  s.gear.armor.best = 5;
  return { s, h };
}
/** Lader tiden gå, til `done` er sandt (højst `max` sekunder), og samler hændelserne. */
function until(s: GameState, done: (ev: GameEvent[]) => boolean, max = 600): GameEvent[] {
  const ev: GameEvent[] = [];
  for (let t = 0; t < max && !done(ev); t += 0.05) advance(s, 0.05, undefined, ev);
  return ev;
}
const of = <T extends GameEvent['t']>(ev: GameEvent[], t: T) => ev.filter(e => e.t === t) as (GameEvent & { t: T })[];

describe('kontakten', () => {
  it('tænder Core Loop 2.0 og lægger sin egen kurve, og alt står som før, når den slukkes', () => {
    setRuns(false);
    const snap = () => JSON.stringify([MOBS, BOSSES, SHOP, ZDUNGEONS, BURROW, DEPTHS, RELICS, LOOP2]);
    const before = snap();
    setRuns(true);
    expect(RUNS.on && LOOP2.on).toBe(true);
    expect(MOBS.map(m => m.power)).toEqual(RUNS.mobs);
    BOSSES.forEach((b, i) => expect(b.power).toBeCloseTo(MOBS.filter(m => m.zone === b.zone).at(-1)!.power + RUNS.boss[i]!, 6));
    expect(ZDUNGEONS[0]).toBe(BURROW);
    expect(BURROW.boss).toBe(RUNS.zd.burrow![2]);
    expect(DEPTHS.map(d => d.boss.power)).toEqual(RUNS.mine);
    setRuns(false);
    expect(RUNS.on || LOOP2.on).toBe(false);
    expect(snap()).toBe(before);
  });
});

describe('åbningen', () => {
  it('helten fælder Lv 1 Slime (1/20), får sit første Weapon og falder på 2/20, på alle seeds', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = newGame(seed), h = s.heroes[0]!;
      const ev = until(s, e => e.some(x => x.t === 'death'), 60);
      const kills = of(ev, 'kill'), death = of(ev, 'death')[0]!;
      expect(kills.length, 'seed ' + seed).toBe(1);
      expect(kills[0]).toMatchObject({ mob: 'slime', lv: 1, step: 1, drop: 'weapon:1' });
      expect(death.step, 'seed ' + seed).toBe(2);
      expect(s.gear.weapon.best).toBe(1);
      expect(s.time).toBeLessThan(20);
      // Med våbnet fra start når den længere i det næste run.
      const next = until(s, e => e.some(x => x.t === 'death'), 120);
      expect(of(next, 'death')[0]!.step!, 'seed ' + seed).toBeGreaterThanOrEqual(3);
      expect(s.runs.best.slime).toBeGreaterThanOrEqual(2);
      expect(h.fight.run).toBe(0);
    }
  });
  it('shoppen åbner efter de første kills, og der er noget at købe', () => {
    const s = newGame(3);
    expect(shopUnlocked(s)).toBe(false);
    const ev = until(s, e => e.some(x => x.t === 'unlock' && x.feature === 'shop'), 300);
    expect(of(ev, 'kill').length).toBe(RUNS.shopKills);
    expect(shopUnlocked(s)).toBe(true);
    expect(s.time).toBeLessThan(150);
    expect(SHOP.some(d => canBuyShop(s, d.id))).toBe(false);
    until(s, () => SHOP.some(d => canBuyShop(s, d.id)), 60);
    expect(SHOP.some(d => canBuyShop(s, d.id))).toBe(true);
  });
});

describe('et run', () => {
  it('mobben stiger et level for hvert andet møde, med mere liv, skade, Gold og XP', () => {
    expect([1, 2, 3, 4, 19, 20].map(runLevel)).toEqual([1, 1, 2, 2, 10, 10]);
    expect(runHp(10) / runHp(1)).toBeCloseTo(RUNS.hp ** 9, 6);
    expect(runDmg(10) / runDmg(1)).toBeCloseTo(RUNS.dmg ** 9, 6);
    const { s } = strong();
    const kills = of(until(s, e => e.some(x => x.t === 'clear')), 'kill');
    expect(kills.map(k => k.step)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(kills.map(k => k.lv)).toEqual(Array.from({ length: 20 }, (_, i) => Math.ceil((i + 1) / 2)));
    expect(kills[19]!.gold / kills[0]!.gold).toBeCloseTo(runReward(10), 6);
    expect(kills[19]!.xp / kills[0]!.xp).toBeCloseTo(runReward(10), 6);
  });
  it('fjendens liv og slag følger dens level i runnet', () => {
    const { s, h } = strong();
    h.level = 1; s.gear.weapon.best = 0; s.gear.armor.best = 8;
    h.fight.run = 7;
    until(s, () => !!h.fight.enemy, 10);
    const e = h.fight.enemy!, m = MOBS[0]!;
    expect(e.lv).toBe(4);
    expect(e.maxHp).toBeCloseTo(m.hp * runHp(4), 6);
    const hurt = of(until(s, ev => ev.some(x => x.t === 'hurt'), 10), 'hurt')[0]!;
    expect(hurt.dmg).toBeCloseTo(m.dmg * runDmg(4), 6);
  });
  it('20/20 heler helten, giver en Clear Bonus og starter et nyt run', () => {
    const { s, h } = strong();
    const ev = until(s, e => e.some(x => x.t === 'clear'));
    const clear = of(ev, 'clear')[0]!, gold = of(ev, 'kill').reduce((n, k) => n + k.gold, 0), drops = of(ev, 'kill').filter(k => k.drop).length;
    expect(clear).toMatchObject({ mob: 'slime', first: true, drop: 'weapon:1' });
    expect(clear.gold).toBeCloseTo(MOBS[0]!.gold * runReward(10) * RUNS.clear.gold, 6);
    expect(Number(s.gold)).toBeCloseTo(gold + clear.gold, 6);
    expect(s.lifetime.drops).toBe(drops + 1);
    expect(s.runs).toMatchObject({ best: { slime: 20 }, clears: { slime: 1 }, total: 1 });
    expect(h.fight.hp).toBe(heroStats(s, h).maxHp);
    const next = of(until(s, e => e.some(x => x.t === 'kill'), 20), 'kill')[0]!;
    expect(next).toMatchObject({ step: 1, lv: 1 });
    expect(of(until(s, e => e.some(x => x.t === 'clear')), 'clear')[0]!.first).toBeUndefined();
  });
  it('dør helten, starter runnet forfra på 1/20 med fuldt liv, og det bedste trin huskes', () => {
    const s = newGame(5), h = s.heroes[0]!;
    h.level = 6; s.gear.weapon.best = 2;
    const death = of(until(s, e => e.some(x => x.t === 'death')), 'death')[0]!;
    expect(death.step).toBeGreaterThan(2);
    expect(s.runs.best.slime).toBe(death.step! - 1);
    expect(h.fight).toMatchObject({ phase: 'dead', run: 0 });
    const kill = of(until(s, e => e.some(x => x.t === 'kill'), 30), 'kill')[0]!;
    expect(kill.step).toBe(1);
    expect(s.runs.best.slime).toBe(death.step! - 1);
  });
  it('en helt, der sendes til en anden mob, starter et nyt run med det liv, den har', () => {
    const { s, h } = strong();
    s.runs.clears.slime = 1;
    until(s, e => of(e, 'kill').length >= 5);
    h.fight.hp = 100;
    expect(setTarget(s, h, 'wolf')).toBe(true);
    expect(h.fight.run).toBe(0);
    const kill = of(until(s, e => e.some(x => x.t === 'kill'), 20), 'kill')[0]!;
    expect(kill).toMatchObject({ mob: 'wolf', step: 1 });
    expect(h.fight.hp).toBeLessThan(heroStats(s, h).maxHp);
  });
  it('der er ingen kister, mounts, Elites eller Golden Mobs i banen, og ingen Shards', () => {
    const { s, h } = strong(9);
    s.shop.elites = 1; s.shop.goldens = 1;
    expect(rareChance(s, 'elite')).toBe(0);
    const ev = until(s, e => of(e, 'clear').length >= 3, 900);
    expect(of(ev, 'kill').every(k => k.mob === 'slime' && !k.rare)).toBe(true);
    expect(ev.some(e => e.t === 'chest' || e.t === 'shard' || e.t === 'mount' || e.t === 'mountSeen')).toBe(false);
    expect(s.lifetime.chests + s.lifetime.elites + s.lifetime.goldens).toBe(0);
    expect(h.mount).toBeNull();
  });
  it('Auto-Repeat venter, til runnet er slut: helten går først ind i sin Dungeon mellem to runs', () => {
    const { s, h } = strong();
    s.defeated['meadow-boss'] = true;
    s.zd.wins.crypt = 1;
    until(s, e => of(e, 'kill').length >= 3);
    s.zd.keys = 1;
    expect(setAuto(s, h, 'crypt')).toBe(true);
    const ev = until(s, () => !!h.fight.delve);
    expect(h.fight.delve).toBe('crypt');
    expect(of(ev, 'kill').at(-1)!.step).toBe(20);
    expect(of(ev, 'clear').length).toBe(1);
  });
  it('skønnet over et run følger kampen: en svag helt falder tidligt, og en stærk klarer det', () => {
    const weak = newGame(2);
    weak.gear.weapon.best = 1;
    const w = runEstimate(weak, weak.heroes[0]!, 'slime');
    expect(w).toMatchObject({ clears: false, kills: 2, fallsAt: 3 });
    expect(w.left).toBeLessThan(0);
    const { s, h } = strong();
    const e = runEstimate(s, h, 'slime');
    expect(e).toMatchObject({ clears: true, kills: 20, fallsAt: 0, left: 1 });
    const t0 = s.time, ev = until(s, x => x.some(y => y.t === 'clear'));
    expect(Math.abs(s.time - t0 - e.time)).toBeLessThan(5);
    expect(e.gold).toBeCloseTo(of(ev, 'kill').reduce((n, k) => n + k.gold, 0) + of(ev, 'clear')[0]!.gold, 4);
  });
});

describe('det, et clear åbner', () => {
  it('Slime 20/20 åbner Wolf og Mastery, Wolf åbner Boar og Mossy Burrow, og Boar gør Meadow Brute klar', () => {
    const { s, h } = strong();
    expect(openMobs(s).map(m => m.id)).toEqual(['slime']);
    expect(mobGate(s, 'wolf')).toEqual({ mob: 'slime', kills: 0, need: 20 });
    expect(masteryUnlocked(s)).toBe(false);
    let ev = until(s, e => e.some(x => x.t === 'clear'));
    expect(ev).toContainEqual({ t: 'mobOpen', mob: 'wolf' });
    expect(ev).toContainEqual({ t: 'unlock', feature: 'mastery' });
    expect(masteryUnlocked(s) && mobOpen(s, 'wolf') && !mobOpen(s, 'boar')).toBe(true);
    expect(zdOpen(s, 'burrow')).toBe(false);
    expect(shopSectionOpen(s, 'dungeons')).toBe(false);

    setTarget(s, h, 'wolf');
    ev = until(s, e => e.some(x => x.t === 'clear'));
    expect(ev).toContainEqual({ t: 'mobOpen', mob: 'boar' });
    expect(ev).toContainEqual({ t: 'zdOpen', id: 'burrow' });
    expect(ev).toContainEqual({ t: 'unlock', feature: 'dungeons' });
    expect(zdOpen(s, 'burrow') && shopSectionOpen(s, 'dungeons')).toBe(true);
    expect(bossStatus(s, 'meadow-boss')).toBe('requirements');

    setTarget(s, h, 'boar');
    until(s, e => e.some(x => x.t === 'clear'));
    expect(bossStatus(s, 'meadow-boss')).toBe('ready');
    expect(bossStatus(s, 'forest-boss')).toBe('locked');
  });
  it('Mossy Burrow åbner Abilities (ikke Mining), og Meadow Brute åbner Mining, Forest og Sunken Crypt', () => {
    const { s, h } = strong();
    h.level = 60;
    for (const id of ['slime', 'wolf', 'boar']) s.runs.clears[id] = 1;
    h.fight.delve = null;
    // Den stående ordre kan først sættes, når Dungeonen er klaret én gang, så det første run startes i hånden.
    expect(setAuto(s, h, 'burrow')).toBe(false);
    h.fight.mode = 'dungeon'; h.fight.delve = 'burrow'; h.fight.room = 1; h.fight.phase = 'walk'; h.fight.timer = 0;
    let ev = until(s, e => e.some(x => x.t === 'delve'));
    expect(of(ev, 'delve')[0]!.won).toBe(true);
    expect(abilitiesUnlocked(s)).toBe(true);
    expect(s.abilities.level.power).toBe(1);
    expect(mineOpen(s)).toBe(false);
    expect(ev.some(e => e.t === 'mineOpen')).toBe(false);

    expect(challenge(s, h, 'meadow-boss')).toBe(true);
    ev = until(s, e => e.some(x => x.t === 'bossWin' || x.t === 'bossLose'));
    expect(s.defeated['meadow-boss']).toBe(true);
    expect(ev.some(e => e.t === 'mineOpen')).toBe(true);
    expect(ev.some(e => e.t === 'unlock' && e.feature === 'ascension')).toBe(false);
    expect(ev.some(e => e.t === 'mount' || e.t === 'shard')).toBe(false);
    expect(mineOpen(s) && mobOpen(s, 'spider') && zdOpen(s, 'crypt')).toBe(true);
    expect(shopSectionOpen(s, 'mining')).toBe(true);
    expect(s.heroes.length).toBe(1);
  });
  it('Copper Crusher giver Hero 2 og åbner bonussen fra Total Hero Levels, og bosserne åbner slots til abilities', () => {
    const { s, h } = strong();
    h.level = 80;
    s.mine.open = true;
    s.mine.veins[0] = DEPTHS[0]!.veins;
    s.mine.up.pick = 15;
    expect(accountPower(s)).toBe(1);
    expect(challengeMineBoss(s, h, 1)).toBe(true);
    until(s, e => e.some(x => x.t === 'mineBoss'));
    expect(s.defeated[DEPTHS[0]!.boss.id]).toBe(true);
    expect(s.heroes.length).toBe(2);
    expect(totalHeroLevels(s)).toBe(81);
    expect(accountPower(s)).toBeCloseTo(1 + RUNS.thl.power * 81, 6);
    const before = heroStats(s, h).damage;
    s.heroes[1]!.level = 21;
    expect(heroStats(s, h).damage / before).toBeCloseTo((1 + RUNS.thl.power * 101) / (1 + RUNS.thl.power * 81), 6);

    expect(abilitySlots(h, s)).toBe(1);
    s.defeated['forest-boss'] = true;
    expect(abilitySlots(h, s)).toBe(2);
    s.defeated['caves-boss'] = true;
    expect(s.heroes.map(x => abilitySlots(x, s))).toEqual([3, 3]);
  });
});

describe('sat på pause', () => {
  it('heltens level har intet loft, Ascension er lukket, og alle seks skills er åbne med høje lofter', () => {
    const s = newGame(), h = s.heroes[0]!;
    expect(levelCap(0)).toBe(Infinity);
    h.level = 90;
    expect(canAscend(h)).toBe(false);
    s.defeated['meadow-boss'] = true;
    expect(ascensionUnlocked(s)).toBe(false);
    expect(SKILLS.every(k => skillOpen(h, k.id))).toBe(true);
    expect(SKILLS.map(k => skillMax(h, k.id))).toEqual(SKILLS.map(k => RUNS.skillMax[k.id]));
    expect(xpMult(90, 1)).toBe(1);
  });
  it('shoppen har fire sektioner: Unlocks og Treasure er lukket, og de upgrades, der er sat på pause, kan ikke købes', () => {
    const s = newGame();
    s.gold = s.gold.add(1e12);
    s.lifetime.kills = 100; s.lifetime.chests = 5;
    expect(shopSectionOpen(s, 'unlocks') || shopSectionOpen(s, 'treasure')).toBe(false);
    expect(shopSectionOpen(s, 'battle') && shopSectionOpen(s, 'account')).toBe(true);
    for (const id of RUNS.hidden) expect(shopShown(s, id) || canBuyShop(s, id), id).toBe(false);
    s.mine.open = true;
    for (const id of ['gpick', 'gswing', 'gyield', 'ggem'] as const) expect(canBuyMineUp(s, id)).toBe(false);
    const steps = shopSteps(s);
    expect(steps.total).toBe(SHOP.filter(d => !RUNS.hidden.includes(d.id)).reduce((n, d) => n + d.max, 0));
    expect(SHOP.filter(d => !RUNS.hidden.includes(d.id)).length).toBe(27);
  });
});

describe('Gold Shop 2.0', () => {
  it('en upgrade viser sig, når det, den handler om, er mødt', () => {
    const s = newGame();
    s.gold = s.gold.add(1e9);
    s.lifetime.kills = 100;
    expect(['focus', 'scavenger', 'tempo', 'spoils', 'fasttrack', 'slayer', 'fortify'].filter(id => shopShown(s, id as never))).toEqual([]);
    expect(buyShop(s, 'vanguard') && buyShop(s, 'quickness') && buyShop(s, 'pierce') && buyShop(s, 'study')).toBe(true);
    s.runs.total = 1; s.mastery.open = true; s.zd.wins.burrow = 1;
    expect(['focus', 'tempo', 'spoils', 'fasttrack'].every(id => shopShown(s, id as never))).toBe(true);
    expect(canBuyShop(s, 'scavenger')).toBe(false);
    s.runs.clears.slime = 1; s.runs.clears.wolf = 1;
    expect(canBuyShop(s, 'scavenger') && canBuyShop(s, 'greed') && canBuyShop(s, 'ddrop')).toBe(true);
    expect(canBuyShop(s, 'cart')).toBe(false);
    s.mine.open = true;
    expect(['mstride', 'craft', 'radar', 'cart'].every(id => canBuyShop(s, id as never))).toBe(true);
  });
  it('Quickness, Armor Piercing, Focus og Total Hero Levels virker i heltens tal', () => {
    const s = newGame(), h = s.heroes[0]!, base = heroStats(s, h);
    s.shop.quickness = 5; s.shop.pierce = 10; s.shop.focus = 5;
    const hs = heroStats(s, h);
    expect(hs.speed - base.speed).toBeCloseTo(0.1, 6);
    expect(hs.pierce - base.pierce).toBeCloseTo(0.1, 6);
    expect(cooldownSpeed(s)).toBeCloseTo(1.1, 6);
  });
  it('Vanguard giver et skjold ved runnets start, som tager slagene først', () => {
    const s = newGame(4), h = s.heroes[0]!;
    s.shop.vanguard = 10;
    until(s, e => e.some(x => x.t === 'death'), 60);
    until(s, () => h.fight.phase !== 'dead', 30);
    const max = heroStats(s, h).maxHp;
    expect(h.fight.shield).toBeCloseTo(0.2 * max, 6);
    const hurt = of(until(s, e => e.some(x => x.t === 'hurt'), 30), 'hurt')[0]!;
    expect(h.fight.hp).toBe(max);
    expect(h.fight.shield).toBeCloseTo(0.2 * max - hurt.dmg, 6);
  });
  it('Clear Spoils, Scroll Scavenger, Double Drop og Mastery Tempo virker ved et clear', () => {
    const { s } = strong();
    s.zd.wins.burrow = 1;
    s.shop.spoils = 5; s.shop.scavenger = 30; s.shop.ddrop = 30; s.shop.tempo = 20;
    const ev = until(s, e => e.some(x => x.t === 'clear'));
    const clear = of(ev, 'clear')[0]!;
    expect(clear.gold).toBeCloseTo(MOBS[0]!.gold * runReward(10) * RUNS.clear.gold * 1.5, 6);
    // 30 trin à 2 % er 60 %: over mange clears giver det Scrolls og dobbelte drops, og Mastery Tempo på 100 % tæller hvert kill dobbelt.
    expect(s.mastery.kills.slime).toBe(40);
    const more = of(until(s, e => of(e, 'clear').length >= 30, 4000), 'clear');
    expect(more.filter(c => c.scrolls === 1).length).toBeGreaterThan(8);
    expect(more.filter(c => c.double).length).toBeGreaterThan(8);
    expect(s.abilities.from.zone).toBe([clear, ...more].filter(c => c.scrolls).length);
  });
  it('Fast Track starter et run længere inde, men kun på en mob, der er klaret 20/20', () => {
    const { s, h } = strong();
    s.shop.fasttrack = 3;
    expect(runStart(s, 'slime')).toBe(1);
    let kills = of(until(s, e => e.some(x => x.t === 'clear')), 'kill');
    expect(kills.length).toBe(20);
    expect(runStart(s, 'slime')).toBe(4);
    kills = of(until(s, e => e.some(x => x.t === 'clear')), 'kill');
    expect(kills.map(k => k.step)).toEqual(Array.from({ length: 17 }, (_, i) => i + 4));
    expect(runStart(s, 'wolf')).toBe(1);
    expect(h.fight.run).toBe(0);
  });
  it("Miner's Stride, Forge Craft, Vein Radar og Ore Cart virker i minen", () => {
    const s = newGame();
    s.mine.open = true;
    const walk = mineWalkTime(s), ore = forgeCost(s, 'weapon')!.amount, rich = richChance(s), geode = geodeChance(s), yieldBefore = oreYield(s);
    s.shop.mstride = 5; s.shop.craft = 5; s.shop.radar = 10; s.shop.cart = 10;
    expect(walk - mineWalkTime(s)).toBeCloseTo(1, 6);
    expect(forgeCost(s, 'weapon')!.amount).toBe(Math.ceil(ore * 0.7));
    expect(richChance(s) - rich).toBeCloseTo(0.05, 6);
    expect(geodeChance(s)).toBeGreaterThan(geode);
    expect(oreYield(s) - yieldBefore).toBeCloseTo(0.5, 6);
  });
});

describe('Relics, der har fået en ny virkning', () => {
  it('Grove Dew giver mere heling mellem kampe, og Crypt Signet flere Keys fra clears', () => {
    const { s } = strong(11);
    const heal = walkHeal(s);
    s.zd.relics.dew = 1; s.zd.roll.dew = 1;
    expect(relicValue(s, 'dew')).toBeCloseTo(RUNS.relics.dew![1], 6);
    expect(walkHeal(s) / heal).toBeCloseTo(1 + RUNS.relics.dew![1], 6);
    // Keys dropper først, når en Dungeon, der koster en Key, er åben.
    let clears = of(until(s, e => of(e, 'clear').length >= 10, 2000), 'clear');
    expect(clears.some(c => c.key) || s.zd.keys > 0).toBe(false);
    s.defeated['meadow-boss'] = true;
    const was = RUNS.clear.key;
    RUNS.clear.key = 1 / (1 + RUNS.relics.signet![1]);
    s.zd.relics.signet = 1; s.zd.roll.signet = 1;
    clears = of(until(s, e => of(e, 'clear').length >= 5, 1000), 'clear');
    RUNS.clear.key = was;
    expect(clears.every(c => c.key)).toBe(true);
    expect(s.zd.keys).toBeGreaterThanOrEqual(5);
  });
});

describe('gemmets version 16 og offline-tid', () => {
  it('gemmer det bedste trin og antal clears pr. mob, og det, der er åbnet, er stadig åbent efter en genindlæsning', () => {
    const { s, h } = strong();
    until(s, e => e.some(x => x.t === 'clear'));
    setTarget(s, h, 'wolf');
    until(s, e => of(e, 'kill').length >= 7);
    const file = JSON.parse(JSON.stringify(toSave(s, 0)));
    expect(file.v).toBe(SAVE_VERSION);
    const back = fromSave(file)!.state;
    expect(back.runs).toEqual({ best: { slime: 20, wolf: s.runs.best.wolf }, clears: { slime: 1 }, total: 1 });
    expect(back.heroes[0]!.target).toBe('wolf');
    expect(mobOpen(back, 'wolf') && !mobOpen(back, 'boar') && masteryUnlocked(back)).toBe(true);
  });
  it('et gem fra version 15 regnes om, så intet lukker igen, og det, der er sat på pause, hverken ses eller virker', () => {
    setRuns(false);
    const old = newGame(3), a = old.heroes[0]!;
    old.kills = { ...old.kills, slime: 400, wolf: 120, boar: 60, spider: 55, bear: 10 };
    old.defeated['meadow-boss'] = true;
    old.mounts.stag = 3; a.mount = 'stag';
    a.ascensions = 2; a.level = 22;
    old.shop = { ...old.shop, sharpen: 10, toughen: 5, slayer: 5, study: 5, lucky: 4, elites: 1, bounty: 6 };
    const file = JSON.parse(JSON.stringify(toSave(old, 0)));
    file.v = 15;
    delete file.state.runs;
    setRuns(true);
    const s = fromSave(file)!.state, h = s.heroes[0]!;
    // Mobs, kills havde åbnet, er åbne, og de, hvis næste trin var åbent, regnes som klaret 20/20.
    expect(openMobs(s).map(m => m.id)).toEqual(['slime', 'wolf', 'boar', 'spider', 'bear']);
    expect(s.runs.clears).toEqual({ slime: 1, wolf: 1, boar: 1, spider: 1 });
    expect(s.runs.best.bear ?? 0).toBe(0);
    expect(bossStatus(s, 'meadow-boss')).toBe('defeated');
    expect(bossStatus(s, 'forest-boss')).toBe('requirements');
    expect(masteryUnlocked(s)).toBe(true);
    // Shoppens trin giver det samme som før, og Lucky Find er blevet til Double Drop.
    expect(s.shop).toMatchObject({ sharpen: 6, toughen: 3, slayer: 4, study: 2, ddrop: 4, bounty: 6 });
    // Level har intet loft, heltens ascensions tæller stadig i dens styrke, og mountet giver intet.
    expect(h.level).toBe(22);
    expect(h.ascensions).toBe(2);
    expect(heroMount(s, h)).toBeNull();
    expect(rareChance(s, 'elite')).toBe(0);
    expect(heroStats(s, h).charge).toBe(1);
  });
  it('offline-rapporten tæller runs klaret 20/20 og de mobs, der blev klaret første gang', () => {
    const { s } = strong(6);
    const r = offlineProgress(s, 600);
    expect(r.runs.clears).toBe(s.runs.total);
    expect(r.runs.clears).toBeGreaterThan(3);
    expect(r.runs.by).toEqual([{ mob: 'slime', n: s.runs.total }]);
    expect(r.runs.first).toEqual(['slime']);
    expect(r.mobs).toEqual(['wolf']);
    expect(r.unlocked).toContain('mastery');
    expect(r.heroes[0]!.capped).toBe(false);
  });
});
