import { afterEach, describe, expect, it } from 'vitest';
import {
  CHESTS, CHEST_CHANCE, MOUNT_CHANCE, SHOP, advance, buyShop, canBuyShop, chestChance, chestGoldMult, chestTuning, chestsUnlocked, fromSave,
  isChestEnemy, isMountEnemy, mobDef, mountChance, mountLevel, mountTuning, newGame, offlineProgress, setTarget, shopAffordable, shopSectionOpen,
  tick, toSave, Decimal, type GameEvent, type GameState,
} from './index';

afterEach(() => { chestTuning.chance = CHEST_CHANCE; mountTuning.chance = MOUNT_CHANCE; });

/** Tvinger en ny tur og spiller, til en kiste er åbnet (chancen er sat til 1). */
function openOne(s: GameState, ev: GameEvent[] = []): GameEvent[] {
  chestTuning.chance = 1; mountTuning.chance = 0;
  const before = s.lifetime.chests, h = s.heroes[0]!;
  h.fight = { ...h.fight, phase: 'dead', timer: 0, enemy: null, next: null };
  for (let i = 0; i < 4000 && s.lifetime.chests === before; i++) tick(s, 0.05, ev);
  chestTuning.chance = 0;
  return ev;
}

describe('kister: mødet i banen', () => {
  it('chancen er 2 % fra start', () => {
    expect(CHEST_CHANCE).toBe(0.02);
    expect(chestChance(newGame())).toBe(0.02);
  });

  it('dukker op i omkring 2 % af møderne, og mountet er stadig langt sjældnere', () => {
    const s = newGame(11), h = s.heroes[0]!;
    let chests = 0, mounts = 0;
    const N = 40000;
    for (let i = 0; i < N; i++) {
      h.fight = { ...h.fight, phase: 'dead', timer: 0, enemy: null, next: null };
      tick(s, 0.001);
      if (h.fight.next && isChestEnemy(h.fight.next)) chests++;
      if (h.fight.next && isMountEnemy(h.fight.next)) mounts++;
    }
    expect(chests / N).toBeGreaterThan(0.017);
    expect(chests / N).toBeLessThan(0.023);
    expect(mounts).toBeLessThan(30);
  });

  it('åbnes med ét slag, slår ikke igen og giver Gold med det samme', () => {
    const s = newGame(1), h = s.heroes[0]!;
    const ev = openOne(s);
    const open = ev.find(e => e.t === 'chest');
    expect(open).toMatchObject({ hero: h.id, chest: 'wooden', first: true });
    expect(s.lifetime.chests).toBe(1);
    expect(ev.some(e => e.t === 'hurt')).toBe(false);
    // Kisten er ikke et kill.
    expect(s.lifetime.kills).toBe(0);
    const gold = open && open.t === 'chest' ? open.rewards.reduce((n, r) => n + (r.kind === 'gold' ? r.amount : 0), 0) : 0;
    expect(gold).toBeGreaterThan(0);
    expect(s.gold.toNumber()).toBeCloseTo(gold);
    expect(s.lifetime.gold).toBeCloseTo(gold);
  });

  it('kun den første kiste er markeret som den første', () => {
    const s = newGame(1);
    openOne(s);
    const ev = openOne(s);
    expect(ev.find(e => e.t === 'chest')).not.toHaveProperty('first');
    expect(s.lifetime.chests).toBe(2);
  });

  it('en kiste i banen går ikke tabt, når helten skifter mob', () => {
    const s = newGame(1), h = s.heroes[0]!;
    chestTuning.chance = 1; mountTuning.chance = 0;
    h.fight = { ...h.fight, phase: 'dead', timer: 0, enemy: null, next: null };
    for (let i = 0; i < 4000 && !(h.fight.enemy && isChestEnemy(h.fight.enemy.id)); i++) tick(s, 0.05);
    chestTuning.chance = 0;
    s.kills.slime = mobDef('wolf').unlock;
    expect(setTarget(s, h, 'wolf')).toBe(true);
    advance(s, 5);
    expect(s.lifetime.chests).toBe(1);
  });

  it('med chancen sat til 0 dukker der ingen op', () => {
    const s = newGame(1);
    chestTuning.chance = 0; mountTuning.chance = 0;
    advance(s, 600);
    expect(s.lifetime.chests).toBe(0);
    expect(mountLevel(s, 'stag')).toBe(0);
    expect(s.lifetime.kills).toBeGreaterThan(20);
  });
});

describe('kister: indholdet', () => {
  it('loot-tabellen har kun Gold endnu, og hver linje har en vægt', () => {
    for (const c of CHESTS) {
      expect(c.loot.length).toBeGreaterThan(0);
      for (const e of c.loot) expect(e.weight).toBeGreaterThan(0);
    }
    expect(CHESTS[0]!.loot.map(e => e.kind)).toEqual(['gold']);
  });

  it('Gold følger den mob, helten står på: 6 til 12 kills', () => {
    const s = newGame(5);
    for (const mob of ['slime', 'wolf']) {
      s.heroes[0]!.target = mob;
      for (let i = 0; i < 20; i++) {
        const before = s.gold.toNumber();
        openOne(s);
        const got = s.gold.toNumber() - before, per = mobDef(mob).gold;
        expect(got).toBeGreaterThanOrEqual(per * 6 - 1e-9);
        expect(got).toBeLessThanOrEqual(per * 12 + 1e-9);
      }
    }
  });

  it('Haul og Bounty ganger Gold i kisten op', () => {
    const s = newGame(5);
    s.shop.haul = 5; s.shop.bounty = 10;
    expect(chestGoldMult(s)).toBeCloseTo(2);
    const before = s.gold.toNumber();
    openOne(s);
    // 6 kills × 2 (Haul) × 2 (Bounty) er det mindste, kisten kan give.
    expect(s.gold.toNumber() - before).toBeGreaterThanOrEqual(mobDef('slime').gold * 6 * 4 - 1e-9);
  });
});

describe('kister: Treasure i shoppen', () => {
  const treasure = SHOP.filter(d => d.section === 'treasure');

  it('har Scout, Haul og Tracker', () => {
    expect(treasure.map(d => d.id)).toEqual(['scout', 'haul', 'tracker']);
  });

  it('er lukket, til den første kiste er åbnet', () => {
    const s = newGame(1);
    s.gold = new Decimal(1e9);
    expect(chestsUnlocked(s)).toBe(false);
    expect(shopSectionOpen(s, 'treasure')).toBe(false);
    for (const d of treasure) { expect(canBuyShop(s, d.id)).toBe(false); expect(buyShop(s, d.id)).toBe(false); }
    // Kun Battle tæller som noget, der er råd til: engangskøbene viser sig først, når Abilities er åbne.
    expect(shopAffordable(s)).toBe(SHOP.filter(d => d.section === 'battle').length);
    s.lifetime.chests = 1;
    expect(shopSectionOpen(s, 'treasure')).toBe(true);
    for (const d of treasure) expect(buyShop(s, d.id)).toBe(true);
  });

  it('Scout tager chest chance fra 2 % til 4 %', () => {
    const s = newGame(1);
    s.shop.scout = 5;
    expect(chestChance(s)).toBeCloseTo(0.04);
  });

  it('Tracker tager mount chance fra 1 ud af 4.000 til 1 ud af 2.000', () => {
    const s = newGame(1);
    expect(1 / mountChance(s)).toBeCloseTo(4000);
    s.shop.tracker = 5;
    expect(1 / mountChance(s)).toBeCloseTo(2000);
  });
});

describe('kister: gem og offline', () => {
  it('antallet af åbnede kister gemmes', () => {
    const s = newGame(1);
    s.lifetime.chests = 7; s.shop.scout = 3;
    const back = fromSave(JSON.stringify(toSave(s, 0)))!.state;
    expect(back.lifetime.chests).toBe(7);
    expect(back.shop.scout).toBe(3);
  });

  it('et gammelt gem uden kister læses som nul', () => {
    const file = toSave(newGame(1), 0);
    delete file.state.lifetime.chests;
    delete file.state.shop!.scout;
    const back = fromSave(file)!.state;
    expect(back.lifetime.chests).toBe(0);
    expect(back.shop.scout).toBe(0);
  });

  it('kister, mens man er væk, står i rapporten', () => {
    const s = newGame(1);
    chestTuning.chance = 0.5; mountTuning.chance = 0;
    const r = offlineProgress(s, 600);
    expect(r.chests).toBeGreaterThan(5);
    expect(r.firstChest).toBe(true);
    expect(offlineProgress(s, 600).firstChest).toBe(false);
  });
});
