// Zone Dungeons, Keys, Relics og Keystones (planen fra 27. nov. 2026, uden Tiers, bygget ind i spillet 28. nov.). Kontakten ZD.on kan slukkes af simulatoren (--nodungeons).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  KEYSTONES, RELICS, ZD, ZDUNGEONS, addHero, addPoint, advance, autoOpen, boneMult, bossDef, canEnterDelve, challenge, chestSpeed, chestTuning, cooldownSpeed,
  enemyStats, enterDelve, equipKeystone, estimate, keystoneSlot, leaveDelve, mountTuning, newGame, relicValue, setAuto, setZoneDungeons, zdClear, zdCollected,
  fromSave, toSave, zdEnemy, zdEnemyId, zdOpen, zdRooms,
  type GameEvent, type GameState, type Hero,
} from './index';

/** En helt, der er stærk nok til Sunken Crypt, i et spil, hvor Meadow Brute er faldet. */
function strong(seed = 1): { s: GameState; h: Hero } {
  const s = newGame(seed), h = s.heroes[0]!;
  s.dungeon.seen = true;
  s.dungeon.record = 2;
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
/** Sætter Keys' chancer til nul, så en test selv bestemmer, hvor mange der er. */
function noDrops(): () => void {
  const was = { ...ZD.keys };
  ZD.keys.mob = 0; ZD.keys.elite = 0;
  return () => { Object.assign(ZD.keys, was); };
}

describe('Zone Dungeons', () => {
  const mount = mountTuning.chance;
  beforeEach(() => { mountTuning.chance = 0; chestTuning.on = false; });
  afterEach(() => { setZoneDungeons(true); mountTuning.chance = mount; chestTuning.on = true; });

  it('er tændt i spillet, og med kontakten slukket er ingen Dungeon åben, og der dropper ingen Keys', () => {
    expect(ZD.on).toBe(true);
    setZoneDungeons(false);
    const { s, h } = strong();
    expect(zdOpen(s, 'crypt')).toBe(false);
    const ev: GameEvent[] = [];
    for (let t = 0; t < 400; t += 0.1) advance(s, 0.1, 0.1, ev);
    expect(s.lifetime.kills).toBeGreaterThan(50);
    expect(s.zd.found).toBe(0);
    expect(ev.some(e => e.t === 'key')).toBe(false);
    expect(enterDelve(s, h, 'crypt')).toBe(false);
  });

  it('der er tre Dungeons uden Tiers, hver med to Relics og en Keystone på loot-tabellen, og hver er hårdere end den forrige', () => {
    expect(ZDUNGEONS.map(d => d.id)).toEqual(['crypt', 'grove', 'vault']);
    for (const d of ZDUNGEONS) {
      expect(d.relics).toHaveLength(2);
      expect(d.relics.every(r => RELICS.find(x => x.id === r)!.dungeon === d.id)).toBe(true);
      expect(KEYSTONES.find(k => k.id === d.keystone)!.dungeon).toBe(d.id);
    }
    for (let i = 1; i < ZDUNGEONS.length; i++) {
      expect(ZDUNGEONS[i]!.boss).toBeGreaterThan(ZDUNGEONS[i - 1]!.boss);
      expect(ZDUNGEONS[i]!.gear).toBeGreaterThan(ZDUNGEONS[i - 1]!.gear);
      expect(ZDUNGEONS[i]!.scrolls).toBeGreaterThan(ZDUNGEONS[i - 1]!.scrolls);
    }
  });

  it('en Dungeon åbner, når zonens boss falder, og én sejr åbner Auto-Repeat', () => {
    setZoneDungeons(true);
    const s = newGame(1);
    expect(ZDUNGEONS.map(d => zdOpen(s, d.id))).toEqual([false, false, false]);
    s.defeated['meadow-boss'] = true;
    expect(ZDUNGEONS.map(d => zdOpen(s, d.id))).toEqual([true, false, false]);
    expect(autoOpen(s, 'crypt')).toBe(false);
    s.zd.wins.crypt = 1;
    expect([autoOpen(s, 'crypt'), autoOpen(s, 'grove')]).toEqual([true, false]);
  });

  it('et run er fem rum, der stiger i power, og en boss med mere liv', () => {
    setZoneDungeons(true);
    const ids = zdRooms('crypt');
    expect(ids).toHaveLength(ZD.rooms + 1);
    const rooms = ids.slice(0, -1).map(zdEnemy), boss = zdEnemy(ids[ids.length - 1]!);
    for (let i = 1; i < rooms.length; i++) expect(rooms[i]!.power).toBeGreaterThan(rooms[i - 1]!.power);
    expect([rooms[0]!.guard, boss.guard]).toEqual([false, true]);
    expect(boss.power).toBeGreaterThan(rooms[rooms.length - 1]!.power);
    expect(boss.hp).toBeGreaterThan(rooms[rooms.length - 1]!.hp * 3);
    expect(rooms.every(r => r.armor > 0)).toBe(true);
    expect(zdEnemy(zdEnemyId('grove', 1)).swift).toBe(true);
    expect(enemyStats(ids[0]!).hp).toBe(rooms[0]!.hp);
  });

  it('en sejr bruger en Key og giver Gold, Scrolls og et gear-drop fra zonens slots', () => {
    setZoneDungeons(true);
    const { s, h } = strong();
    expect(zdClear(s, h, 'crypt').left).toBeGreaterThan(0.5);
    expect(enterDelve(s, h, 'crypt')).toBe(false);
    s.zd.keys = 2;
    const gold = Number(s.gold), items = s.lifetime.drops, scrolls = s.abilities.scrolls;
    expect(enterDelve(s, h, 'crypt')).toBe(true);
    expect(h.fight.mode).toBe('dungeon');
    const end = delves(play(s, h));
    expect(end).toHaveLength(1);
    expect(end[0]).toMatchObject({ id: 'crypt', won: true, room: ZD.rooms + 1 });
    expect([s.zd.keys, s.zd.used, s.zd.won, s.zd.wins.crypt]).toEqual([1, 1, 1, 1]);
    expect(Number(s.gold)).toBeGreaterThan(gold);
    expect(s.lifetime.drops).toBe(items + 1);
    expect(s.abilities.scrolls).toBeGreaterThanOrEqual(scrolls + 4);
    // Meadow har Weapon, Chest og Amulet, men ikke Shield. Sunken Crypt giver T2.
    expect(end[0]!.gear).toMatch(/^(weapon|armor|amulet):2$/);
    expect(h.fight.mode).toBe('farm');
    expect(h.fight.delve ?? null).toBeNull();
  });

  it('dør helten, er ingen Key brugt, og dens stående ordre stopper', () => {
    setZoneDungeons(true);
    const s = newGame(1), h = s.heroes[0]!;
    s.dungeon.seen = true;
    s.defeated['meadow-boss'] = true;
    s.zd.keys = 3;
    s.zd.wins.crypt = 1;
    expect(setAuto(s, h, 'crypt')).toBe(true);
    expect(zdClear(s, h, 'crypt').left).toBeLessThan(0);
    expect(enterDelve(s, h, 'crypt')).toBe(true);
    const end = delves(play(s, h));
    expect(end[0]).not.toHaveProperty('won');
    expect([s.zd.keys, s.zd.used, s.zd.lost, s.zd.wins.crypt]).toEqual([3, 0, 1, 1]);
    expect(h.auto).toBeNull();
  });

  it('Auto-Repeat er en stående ordre: helten kører, til Keys er brugt, og går ind igen, når en ny Key kommer', () => {
    setZoneDungeons(true);
    const restore = noDrops();
    try {
      const { s, h } = strong();
      // Ordren kan først sættes, når Dungeonen er klaret én gang.
      expect(setAuto(s, h, 'crypt')).toBe(false);
      s.zd.wins.crypt = 1;
      expect(setAuto(s, h, 'crypt')).toBe(true);
      s.zd.keys = 3;
      const ev: GameEvent[] = [];
      for (let t = 0; t < 600 && s.zd.won < 3; t += 0.1) advance(s, 0.1, 0.1, ev);
      expect([s.zd.won, s.zd.keys]).toEqual([3, 0]);
      // Uden Keys farmer helten sin mob, og ordren står.
      const kills = s.lifetime.kills;
      for (let t = 0; t < 60; t += 0.1) advance(s, 0.1, 0.1, ev);
      expect(h.fight.mode).toBe('farm');
      expect(s.lifetime.kills).toBeGreaterThan(kills);
      expect(h.auto).toBe('crypt');
      s.zd.keys = 1;
      for (let t = 0; t < 120 && s.zd.won < 4; t += 0.1) advance(s, 0.1, 0.1, ev);
      expect(s.zd.won).toBe(4);
    } finally { restore(); }
  });

  it('hver helt i en Dungeon skal have sin egen Key, og man kan trække sig uden at bruge den', () => {
    setZoneDungeons(true);
    const { s, h } = strong();
    const b = addHero(s);
    s.zd.keys = 1;
    expect(enterDelve(s, h, 'crypt')).toBe(true);
    expect(canEnterDelve(s, b, 'crypt')).toBe(false);
    expect(leaveDelve(s, h)).toBe(true);
    expect([s.zd.keys, s.zd.lost, h.fight.mode]).toEqual([1, 1, 'farm']);
    expect(canEnterDelve(s, b, 'crypt')).toBe(true);
  });

  it('Keys dropper i zonerne, når en Dungeon er åben, og Meadow Brute giver én første gang', () => {
    setZoneDungeons(true);
    const was = ZD.keys.mob;
    ZD.keys.mob = 0.5;
    try {
      const { s } = strong(3);
      const ev: GameEvent[] = [];
      for (let t = 0; t < 120; t += 0.1) advance(s, 0.1, 0.1, ev);
      expect(s.zd.found).toBeGreaterThan(5);
      expect(s.zd.keys).toBe(s.zd.found);
      expect(ev.filter(e => e.t === 'key')).toHaveLength(s.zd.found);
    } finally { ZD.keys.mob = was; }
    const restore = noDrops();
    try {
      const { s, h } = strong();
      delete s.defeated['meadow-boss'];
      for (const r of bossDef('meadow-boss').req) s.kills[r.mob] = r.kills;
      expect(challenge(s, h, 'meadow-boss')).toBe(true);
      for (let t = 0; t < 300 && h.fight.mode === 'boss'; t += 0.05) advance(s, 0.05, 0.05);
      expect(s.defeated['meadow-boss']).toBe(true);
      expect([s.zd.keys, s.zd.found]).toEqual([ZD.keys.gift, ZD.keys.gift]);
    } finally { restore(); }
  });

  it('en Relic giver mere for hvert level, op til sit loft', () => {
    const s = newGame(1);
    expect(RELICS).toHaveLength(6);
    expect(relicValue(s, 'bone')).toBe(0);
    s.zd.relics.bone = 1;
    expect(relicValue(s, 'bone')).toBeCloseTo(0.04, 9);
    s.zd.relics.bone = 5;
    expect(relicValue(s, 'bone')).toBeCloseTo(0.12, 9);
    s.zd.relics.bone = 9;
    expect(relicValue(s, 'bone')).toBeCloseTo(0.12, 9);
    // Bone Charm gælder kun mod Armor.
    expect(boneMult(s, 0)).toBe(1);
    expect(boneMult(s, 5)).toBeCloseTo(1.12, 9);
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

  it('Collection Log tæller en Dungeons tre unikke drops', () => {
    const s = newGame(1);
    expect(zdCollected(s, 'crypt')).toBe(0);
    s.zd.relics.bone = 3;
    s.zd.relics.signet = 1;
    expect(zdCollected(s, 'crypt')).toBe(2);
    s.zd.keystones.momentum = true;
    expect([zdCollected(s, 'crypt'), zdCollected(s, 'grove')]).toEqual([3, 0]);
  });
});

describe('Zone Dungeons: gemmets version 14', () => {
  it('Keys, sejre, Relics, Keystones og heltens ordre og slot overlever et gem', () => {
    const { s, h } = strong();
    s.zd.keys = 3; s.zd.found = 7; s.zd.wins.crypt = 4; s.zd.relics.bone = 2; s.zd.keystones.momentum = true;
    h.auto = 'crypt'; h.keystone = 'momentum';
    s.dungeon.bossLeft = 0.34;
    const back = fromSave(JSON.parse(JSON.stringify(toSave(s, 0))))!.state;
    expect(back.zd).toMatchObject({ keys: 3, found: 7, wins: { crypt: 4 }, relics: { bone: 2 }, keystones: { momentum: true, echo: false } });
    expect([back.heroes[0]!.auto, back.heroes[0]!.keystone, back.dungeon.bossLeft]).toEqual(['crypt', 'momentum', 0.34]);
  });

  it('et gem fra version 13 får en Key, hvis Meadow Brute er faldet, og en ordre eller Keystone, der ikke gælder, ryddes', () => {
    const old = (edit: (st: Record<string, any>) => void) => {
      const f = JSON.parse(JSON.stringify(toSave(newGame(1), 0)));
      f.v = 13;
      delete f.state.zd;
      edit(f.state);
      return fromSave(f)!.state;
    };
    expect(old(() => {}).zd.keys).toBe(0);
    const late = old(st => { st.defeated.push('meadow-boss'); st.dungeon.best = 6; st.heroes[0].auto = 'crypt'; st.heroes[0].keystone = 'echo'; });
    expect([late.zd.keys, late.zd.found, late.dungeon.best, late.dungeon.bossLeft]).toEqual([ZD.keys.gift, ZD.keys.gift, 0, 1]);
    expect([late.heroes[0]!.auto, late.heroes[0]!.keystone]).toEqual([null, null]);
  });
});

describe('Keystones', () => {
  const mount = mountTuning.chance;
  beforeEach(() => { mountTuning.chance = 0; chestTuning.on = false; });
  afterEach(() => { setZoneDungeons(true); mountTuning.chance = mount; chestTuning.on = true; });

  it('en Keystone skal være fundet, og den har én helt ad gangen', () => {
    const { s, h } = strong();
    const b = addHero(s);
    expect(keystoneSlot(s)).toBe(false);
    expect(equipKeystone(s, h, 'momentum')).toBe(false);
    s.zd.keystones.momentum = true;
    s.zd.keystones.echo = true;
    expect(keystoneSlot(s)).toBe(true);
    expect(equipKeystone(s, h, 'momentum')).toBe(true);
    expect(equipKeystone(s, b, 'echo')).toBe(true);
    // Tager Bryn den, Aric har, bytter de to.
    expect(equipKeystone(s, b, 'momentum')).toBe(true);
    expect([h.keystone, b.keystone]).toEqual(['echo', 'momentum']);
    expect(equipKeystone(s, h, null)).toBe(true);
    expect(h.keystone).toBeNull();
  });

  it('findes i sin Dungeon, kun én gang, og går i slottet hos helten, der fandt den', () => {
    setZoneDungeons(true);
    const restore = noDrops(), k = KEYSTONES.find(x => x.id === 'momentum') as { chance: number }, was = k.chance;
    k.chance = 1;
    try {
      const { s, h } = strong();
      s.zd.keys = 2;
      expect(enterDelve(s, h, 'crypt')).toBe(true);
      const first = delves(play(s, h));
      expect(first[0]!.keystone).toBe('momentum');
      expect([s.zd.keystones.momentum, h.keystone, zdCollected(s, 'crypt') >= 1]).toEqual([true, 'momentum', true]);
      expect(enterDelve(s, h, 'crypt')).toBe(true);
      expect(delves(play(s, h))[0]).not.toHaveProperty('keystone');
    } finally { k.chance = was; restore(); }
  });

  it('Momentum Strike giver et forspring efter et drab, så helten farmer hurtigere', () => {
    const run = (stone: 'momentum' | null): number => {
      const { s, h } = strong(2);
      h.keystone = stone;
      for (let t = 0; t < 600; t += 0.05) advance(s, 0.05, 0.05);
      return s.lifetime.kills;
    };
    expect(run('momentum')).toBeGreaterThan(run(null) * 1.03);
    const { s, h } = strong();
    const before = estimate(s, h, 'boar').timeToKill;
    h.keystone = 'momentum';
    expect(estimate(s, h, 'boar').timeToKill).toBeLessThan(before);
  });

  it('Overkill Echo sender hele overskuddet af et drab videre, og den næste fjende kan falde af det alene', () => {
    const { s, h } = strong(4);
    h.keystone = 'echo';
    let hurt = 0, dead = 0, seen: object | null = null;
    const ev: GameEvent[] = [];
    for (let t = 0; t < 300; t += 0.05) {
      advance(s, 0.05, 0.05, ev);
      const e = h.fight.enemy;
      if (!e || e === seen || e.hits > 0) continue;
      seen = e;
      if (e.hp < e.maxHp) hurt++;
      if (e.hp <= 0) dead++;
    }
    expect(hurt).toBeGreaterThan(10);
    // Helten slår langt hårdere end en Slimes liv, så overskuddet fælder flere i træk: der er flere drab end slag.
    expect(dead).toBeGreaterThan(10);
    expect(ev.filter(e => e.t === 'kill').length).toBeGreaterThan(ev.filter(e => e.t === 'hit').length);
  });

  it('Overkill Echo slår hårdere mod en fjende, der er næsten nede', () => {
    setZoneDungeons(true);
    const { s, h } = strong();
    const boss = zdEnemyId('crypt', ZD.rooms + 1), before = estimate(s, h, boss).timeToKill;
    h.keystone = 'echo';
    expect(estimate(s, h, boss).timeToKill).toBeLessThan(before);
  });

  it('Iron Thorns kaster heltens Armor tilbage for hvert slag, den får', () => {
    setZoneDungeons(true);
    const { s, h } = strong();
    const boss = zdEnemyId('grove', ZD.rooms + 1);
    const before = estimate(s, h, boss).timeToKill;
    h.keystone = 'thorns';
    expect(estimate(s, h, boss).timeToKill).toBeLessThan(before);
    // Uden Armor er der intet at kaste tilbage.
    s.gear.shield.best = 0;
    const bare = estimate(s, h, boss).timeToKill;
    h.keystone = null;
    expect(estimate(s, h, boss).timeToKill).toBe(bare);
  });
});
