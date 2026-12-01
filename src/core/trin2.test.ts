import { describe, expect, it } from 'vitest';
import {
  ABILITIES, BOUNTY_CHAIN, DUNGEON_UNLOCKS, RARE, SAVE_VERSION, SHOP,
  abilitiesUnlocked, bossScrolls, bountiesUnlocked, equipAbility, fromSave, gainScrolls, grantAbility, guardScrolls, newGame, offlineProgress, shopCost, shopDef,
  shopEffect, shopShown, toSave, unlockFloor, upgradeAbility, OLD_UNLOCK_FLOORS,
  type ShopId,
} from './index';

// Trin 2 af "Liv i zonerne" (25. nov. 2026): shoppens få, store trin, Abilities før Elites og Golden Mobs, og gemmets version 11.

describe('Trin 2: shoppen', () => {
  it('har få, store trin med de samme lofter som før', () => {
    const top = (id: ShopId) => shopEffect(id, shopDef(id).max);
    expect(top('stride')).toBeCloseTo(2);
    expect(top('rest')).toBeCloseTo(0.2);
    expect(top('bounty')).toBeCloseTo(1);
    expect(top('sharpen')).toBeCloseTo(0.3);
    expect(top('toughen')).toBeCloseTo(0.3);
    // Scout er sekunder mellem to kister (25. nov. 2026): fem trin tager 15 minutter ned til 7,5.
    expect(top('scout')).toBe(450);
    expect(top('haul')).toBeCloseTo(1);
    expect(top('tracker')).toBeCloseTo(1 / 4000);
    for (const d of SHOP.filter(x => !x.loop2)) expect(d.max).toBeLessThanOrEqual(10);
  });

  it('de to første trin er hurtige, og fra det tredje vokser prisen med sin egen faktor', () => {
    const s = newGame();
    const prices = (id: ShopId) => Array.from({ length: shopDef(id).max }, (_, n) => { s.shop[id] = n; return shopCost(s, id); });
    const sharpen = prices('sharpen');
    expect(sharpen.slice(0, 2)).toEqual([60, 1620]);
    expect(sharpen[2]! / sharpen[1]!).toBeCloseTo(12.96, 1);
    expect(sharpen[4]! / sharpen[3]!).toBeCloseTo(12.96, 1);
    expect(sharpen[4]).toBeGreaterThan(3e6);
    // Det første trin koster som før, også hvor trinnet er blevet dobbelt så stort.
    expect(prices('bounty')[0]).toBe(30);
    expect(prices('rest')[0]).toBe(40);
    for (const d of SHOP.filter(x => x.section !== 'unlocks')) {
      const p = prices(d.id);
      for (let i = 1; i < p.length; i++) expect(p[i]!, d.id).toBeGreaterThan(p[i - 1]!);
    }
  });

  it('Elites viser sig, når Abilities er åbne, og Golden Mobs, når Elites er købt', () => {
    const s = newGame();
    s.dungeon.record = unlockFloor('abilities') - 1;
    expect([shopShown(s, 'elites'), shopShown(s, 'goldens'), shopShown(s, 'stride')]).toEqual([false, false, true]);
    s.dungeon.record = unlockFloor('abilities');
    expect([shopShown(s, 'elites'), shopShown(s, 'goldens')]).toEqual([true, false]);
    s.shop.elites = 1;
    expect(shopShown(s, 'goldens')).toBe(true);
    expect([shopDef('elites').cost, shopDef('goldens').cost, RARE.golden.gold]).toEqual([400, 2500, 15]);
  });
});

describe('Trin 2: rækkefølgen', () => {
  it('Abilities åbner før Bounties (Floor 2 og 4; i den gamle model floor 5 og 10)', () => {
    expect(unlockFloor('abilities')).toBe(2);
    expect(unlockFloor('bounties')).toBe(4);
    expect([OLD_UNLOCK_FLOORS.abilities, OLD_UNLOCK_FLOORS.bounties]).toEqual([5, 10]);
    expect(DUNGEON_UNLOCKS.find(u => u.id === 'abilities')?.built).toBe(true);
    const s = newGame();
    s.dungeon.record = 2;
    expect([abilitiesUnlocked(s), bountiesUnlocked(s)]).toEqual([true, false]);
  });

  it('kæden starter, hvor helten står, når tavlen åbner, og fører forbi Abilities, Elites og dungeonen', () => {
    expect(BOUNTY_CHAIN).toHaveLength(12);
    expect(BOUNTY_CHAIN.map(x => x.kind)).toEqual(['kills', 'abilities', 'level', 'merges', 'mob', 'buys', 'floor', 'elites', 'bossreq', 'attempts', 'elites', 'level']);
    for (const step of BOUNTY_CHAIN) expect(step.abs).toBe(true);
  });
});

describe('Trin 2: gemmets version 11', () => {
  const old = (edit: (st: Record<string, any>) => void) => {
    const file = JSON.parse(JSON.stringify(toSave(newGame(1), 0)));
    file.v = 10;
    delete file.state.abilities;
    for (const h of file.state.heroes) delete h.abilities;
    edit(file.state);
    return fromSave(file)!.state;
  };

  it('et nyt trin er to gamle, og et halvt rundes op', () => {
    expect(SAVE_VERSION).toBe(15);
    const s = old(st => { Object.assign(st.shop, { stride: 5, recovery: 4, rest: 10, bounty: 20, sharpen: 5, toughen: 1, scout: 0, haul: 9, tracker: 10 }); });
    expect(s.shop).toMatchObject({ stride: 5, recovery: 4, rest: 5, bounty: 10, sharpen: 3, toughen: 1, scout: 0, haul: 5, tracker: 5 });
  });

  it('et gammelt gem får Scrolls for sine vogtere og bosser, og de abilities, de giver', () => {
    const s = old(st => { st.dungeon.record = 35; st.defeated = ['meadow-boss']; });
    const want = guardScrolls(10) + guardScrolls(20) + guardScrolls(30) + bossScrolls('meadow-boss');
    expect(s.abilities.scrolls).toBe(want);
    expect(s.abilities.earned).toBe(want);
    expect(s.abilities.from).toMatchObject({ guard: want - bossScrolls('meadow-boss'), boss: bossScrolls('meadow-boss') });
    expect(s.abilities.level).toMatchObject({ power: 1, wind: 1, flurry: 0, bash: 0, lust: 0 });
    expect(s.heroes[0]!.abilities[0]).toBe('power');
    // Under floor 5 er der intet.
    const early = old(st => { st.dungeon.record = 4; });
    expect(early.abilities.level.power).toBe(0);
    expect(early.heroes[0]!.abilities).toEqual([null, null, null]);
  });

  it('Bounties bliver åben i et gem, der har åbnet den på floor 5', () => {
    const s = old(st => {
      st.dungeon.record = 6;
      st.bounties.slots[0] = { kind: 'kills', need: 10, base: 0, marks: 1, chain: 0, abs: true };
    });
    expect(s.dungeon.record).toBeLessThan(unlockFloor('bounties'));
    expect(bountiesUnlocked(s)).toBe(true);
    expect(bountiesUnlocked(old(st => { st.dungeon.record = 6; }))).toBe(false);
  });

  it('Scrolls, level og heltens slots gemmes', () => {
    const s = newGame(2), h = s.heroes[0]!;
    s.dungeon.record = unlockFloor('ascension'); s.dungeon.seen = true;
    grantAbility(s, 'power'); grantAbility(s, 'flurry');
    h.ascensions = 3;
    expect(equipAbility(s, h, 1, 'flurry')).toBe(true);
    expect(equipAbility(s, h, 0, 'flurry')).toBe(true);
    gainScrolls(s, 10, 'chest');
    expect(upgradeAbility(s, 'power')).toBe(true);
    const back = fromSave(JSON.stringify(toSave(s, 0)))!.state;
    expect(back.abilities).toEqual(s.abilities);
    expect(back.heroes[0]!.abilities).toEqual(['flurry', 'power', null]);
    // En ability, der ikke er låst op, kan ikke sidde i et slot, og en ukendt ryddes.
    const file = JSON.parse(JSON.stringify(toSave(s, 0)));
    file.state.heroes[0].abilities = ['lust', 'nope', 'power'];
    expect(fromSave(file)!.state.heroes[0]!.abilities.filter(Boolean).sort()).toEqual(['flurry', 'power']);
    expect(ABILITIES.map(a => a.id)).toContain('lust');
  });
});

describe('Trin 2: While you were away', () => {
  it('tæller Scrolls, kister, Elites og Golden Mobs hver for sig', () => {
    const s = newGame(3), h = s.heroes[0]!;
    s.dungeon.record = unlockFloor('ascension'); s.dungeon.seen = true;
    h.level = 16;
    s.gear.weapon.best = 2; s.gear.armor.best = 2;
    s.shop.elites = 1; s.shop.goldens = 1;
    grantAbility(s, 'power');
    const r = offlineProgress(s, 2 * 3600);
    expect(r.chests).toBeGreaterThan(0);
    expect(r.chestsBy.reduce((a, b) => a + b, 0) + r.chestsOver).toBe(r.chests);
    expect(r.elites.n).toBeGreaterThan(0);
    expect(r.elites.drops).toBeGreaterThanOrEqual(r.elites.n);
    expect(r.goldens.n).toBeGreaterThan(0);
    expect(r.goldens.gold).toBeGreaterThan(0);
    // Kister og Elites giver ikke længere Scrolls direkte: de giver Shards, og Scrolls kommer, når en kiste åbnes.
    expect(Object.values(r.shards).reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
    expect(r.scrolls.total).toBe(r.scrolls.chest + r.scrolls.elite + r.scrolls.guard + r.scrolls.boss);
    expect(r.scrolls.total).toBe(s.abilities.earned);
    // Guldet fra de sjældne møder er en del af det hele. Kisterne ligger på lageret og har ikke givet noget endnu.
    expect(r.gold.toNumber()).toBeGreaterThan(r.goldens.gold);
    expect(s.lifetime.chestGold).toBe(0);
  });
});
