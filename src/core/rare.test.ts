import { afterEach, describe, expect, it } from 'vitest';
import {
  BOUNTY_CHAIN, Decimal, MOUNT_CHANCE, RARE, SAVE_VERSION, SHOP, bountyCount, buyShop, chestTuning, fromSave, heroStats, isRareKind, masteryUnlocked, mobDef, mountTuning,
  newGame, rareChance, rareUnlocked, respawnTime, setTarget, shopCost, shopSectionOpen, soak, tick, toSave, walkTime,
  type GameEvent, type GameState, type RareKind, shopShown, unlockFloor,
} from './index';

const BASE = { elite: { ...RARE.elite }, golden: { ...RARE.golden } };
afterEach(() => {
  Object.assign(RARE.elite, BASE.elite);
  Object.assign(RARE.golden, BASE.golden);
  chestTuning.on = true;
  mountTuning.chance = MOUNT_CHANCE;
});

type Kill = GameEvent & { t: 'kill' };

/** Et spil, hvor Elites og Golden Mobs er købt. */
function bought(seed: number): GameState {
  const s = newGame(seed);
  s.shop.elites = 1; s.shop.goldens = 1;
  return s;
}

/** Tvinger en ny tur, hvor det næste møde er `kind` (eller heltens almindelige mob), og spiller, til mobben er død, eller helten er. */
function fight(s: GameState, kind: RareKind | null, ev: GameEvent[] = []): GameEvent[] {
  chestTuning.on = false; mountTuning.chance = 0;
  RARE.elite.chance = kind === 'elite' ? 1 : 0;
  RARE.golden.chance = kind === 'golden' ? 1 : 0;
  const h = s.heroes[0]!, from = ev.length;
  h.fight = { ...h.fight, phase: 'dead', timer: 0, enemy: null, next: null };
  tick(s, 0.001, ev);
  RARE.elite.chance = 0; RARE.golden.chance = 0;
  for (let i = 0; i < 4000 && !ev.slice(from).some(e => e.t === 'kill' || e.t === 'death'); i++) tick(s, 0.05, ev);
  return ev;
}
const lastKill = (ev: GameEvent[]): Kill => ev.filter((e): e is Kill => e.t === 'kill').at(-1)!;

describe('Elites og Golden Mobs', () => {
  it('mødes ikke, før de er købt i shoppen', () => {
    expect(RARE.elite.chance).toBe(0.06);
    expect(RARE.golden.chance).toBe(0.04);
    const s = newGame(5), h = s.heroes[0]!;
    expect([rareChance(s, 'elite'), rareChance(s, 'golden')]).toEqual([0, 0]);
    for (let i = 0; i < 5000; i++) {
      h.fight = { ...h.fight, phase: 'dead', timer: 0, enemy: null, next: null };
      tick(s, 0.001);
      expect(isRareKind(h.fight.next)).toBe(false);
    }
  });

  it('er engangskøb øverst i shoppen: 400 og 2.500 Gold, og købet tænder chancen', () => {
    const s = newGame(5);
    expect(shopSectionOpen(s, 'unlocks')).toBe(true);
    expect(SHOP.filter(d => d.section === 'unlocks').map(d => [d.id, d.max, d.cost])).toEqual([['elites', 1, 400], ['goldens', 1, 2500]]);
    // Elites står først i shoppen, når Abilities er åbne, og Golden Mobs, når Elites er købt.
    s.gold = new Decimal(400 + 2500);
    expect([shopShown(s, 'elites'), shopShown(s, 'goldens')]).toEqual([false, false]);
    expect(buyShop(s, 'elites')).toBe(false);
    s.dungeon.record = unlockFloor('abilities');
    expect([shopShown(s, 'elites'), shopShown(s, 'goldens')]).toEqual([true, false]);
    expect(buyShop(s, 'goldens')).toBe(false);
    s.gold = new Decimal(399);
    expect(buyShop(s, 'elites')).toBe(false);
    s.gold = new Decimal(400 + 2500);
    expect(buyShop(s, 'elites')).toBe(true);
    expect([rareUnlocked(s, 'elite'), rareUnlocked(s, 'golden')]).toEqual([true, false]);
    expect([rareChance(s, 'elite'), rareChance(s, 'golden')]).toEqual([RARE.elite.chance, 0]);
    // Der er kun ét trin, og prisen stiger ikke.
    expect(buyShop(s, 'elites')).toBe(false);
    expect(shopCost(s, 'goldens')).toBe(2500);
    expect(buyShop(s, 'goldens')).toBe(true);
    expect(s.gold.toNumber()).toBe(0);
    expect(rareChance(s, 'golden')).toBe(RARE.golden.chance);
    // Købene gemmes med resten af shoppen.
    const back = fromSave(JSON.stringify(toSave(s, 0)))!.state;
    expect([back.shop.elites, back.shop.goldens]).toEqual([1, 1]);
  });

  it('kun i zonerne: ikke i et bossforsøg og ikke i dungeonen', () => {
    const s = bought(5), h = s.heroes[0]!;
    RARE.elite.chance = 1; chestTuning.on = false; mountTuning.chance = 0;
    for (const mode of ['boss', 'dungeon'] as const) {
      h.fight = { ...h.fight, mode, boss: mode === 'boss' ? 'meadow-boss' : null, floor: mode === 'dungeon' ? 1 : 0, phase: 'dead', timer: 0, enemy: null, next: null };
      tick(s, 0.001);
      expect(h.fight.next).toBeNull();
    }
  });

  it('dukker op så tit, som chancen siger (kister hænger ikke på terningen: de kommer på deres egen timer)', () => {
    const s = bought(7), h = s.heroes[0]!;
    mountTuning.chance = 0;
    s.chests.timer = Infinity;
    const seen = { elite: 0, golden: 0, chest: 0 }, N = 40000;
    for (let i = 0; i < N; i++) {
      h.fight = { ...h.fight, phase: 'dead', timer: 0, enemy: null, next: null };
      tick(s, 0.001);
      const next = h.fight.next;
      if (isRareKind(next)) seen[next]++;
      else if (next) seen.chest++;
    }
    expect(seen.elite / N).toBeGreaterThan(0.055);
    expect(seen.elite / N).toBeLessThan(0.065);
    expect(seen.golden / N).toBeGreaterThan(0.036);
    expect(seen.golden / N).toBeLessThan(0.044);
    expect(seen.chest).toBe(0);
  });

  it('en Elite er heltens mob med mere liv og hårdere slag', () => {
    const s = bought(2), h = s.heroes[0]!, m = mobDef('slime');
    chestTuning.on = false; mountTuning.chance = 0; RARE.elite.chance = 1;
    h.fight = { ...h.fight, phase: 'dead', timer: 0, enemy: null, next: null };
    tick(s, 0.001);
    expect(h.fight.next).toBe('elite');
    const ev: GameEvent[] = [];
    for (let i = 0; i < 400 && !ev.some(e => e.t === 'hurt'); i++) tick(s, 0.05, ev);
    expect(h.fight.enemy).toMatchObject({ id: 'slime', rare: 'elite', maxHp: m.hp * RARE.elite.hp });
    const hurt = ev.find(e => e.t === 'hurt');
    expect(hurt && hurt.t === 'hurt' && hurt.dmg).toBeCloseTo(soak(m.dmg * RARE.elite.dmg, heroStats(s, h).block));
  });

  it('en Elite giver altid et drop, tre gange så meget XP og Gold, og tæller som tre kills', () => {
    const s = bought(3), h = s.heroes[0]!;
    // Et højt level, så helten vinder sikkert og ikke stiger i level imens.
    h.level = 12;
    const plain = lastKill(fight(s, null));
    const kills = s.kills.slime!, mastery = s.mastery.kills.slime!, total = s.lifetime.kills;
    expect(s.lifetime.elites).toBe(0);
    const elite = lastKill(fight(s, 'elite'));
    expect([s.lifetime.elites, s.lifetime.goldens]).toEqual([1, 0]);
    expect(h.level).toBe(12);
    expect(plain.rare).toBeUndefined();
    expect(elite.rare).toBe('elite');
    expect(elite.drop).not.toBeNull();
    expect(elite.gold).toBeCloseTo(plain.gold * RARE.elite.gold);
    expect(elite.xp).toBeCloseTo(plain.xp * RARE.elite.xp);
    expect(s.kills.slime).toBe(kills + RARE.elite.kills);
    expect(s.mastery.kills.slime).toBe(mastery + RARE.elite.kills);
    expect(s.lifetime.kills).toBe(total + RARE.elite.kills);
  });

  it('åbner zonens næste mob, også når en Elite springer forbi kravet', () => {
    const s = bought(4), h = s.heroes[0]!, need = mobDef('wolf').unlock;
    h.level = 12;
    s.kills.slime = need - 1;
    const ev = fight(s, 'elite');
    expect(s.kills.slime).toBe(need - 1 + RARE.elite.kills);
    expect(ev.filter(e => e.t === 'mobOpen')).toEqual([{ t: 'mobOpen', mob: 'wolf' }]);
    // Kun krydsningen melder det.
    expect(fight(s, 'elite', []).some(e => e.t === 'mobOpen')).toBe(false);
  });

  it('en Golden Mob giver kun mere Gold: ét kill, samme XP og intet sikkert drop', () => {
    const s = bought(6), h = s.heroes[0]!;
    h.level = 12;
    const plain = lastKill(fight(s, null));
    const kills = s.kills.slime!;
    let drops = 0;
    const N = 60;
    for (let i = 0; i < N; i++) {
      const k = lastKill(fight(s, 'golden', []));
      expect(k.rare).toBe('golden');
      expect(k.gold).toBeCloseTo(plain.gold * RARE.golden.gold);
      expect(k.xp).toBeCloseTo(plain.xp);
      if (k.drop) drops++;
    }
    expect(s.kills.slime).toBe(kills + N);
    expect([s.lifetime.elites, s.lifetime.goldens]).toEqual([0, N]);
    expect(drops).toBeLessThan(N / 2);
  });

  it('en Elite, der fælder helten, er væk bagefter', () => {
    const s = bought(8), h = s.heroes[0]!;
    RARE.elite.dmg = 1000;
    const ev = fight(s, 'elite');
    expect(ev.find(e => e.t === 'death')).toEqual({ t: 'death', hero: h.id, rare: 'elite' });
    expect(h.fight.enemy).toBeNull();
    expect(h.fight.next).toBeNull();
    // Det næste møde afgøres forfra (her med chancen på 0).
    const next = lastKill(fight(s, null, []));
    expect(next.rare).toBeUndefined();
  });

  it('en Elite går tabt, hvis helten sendes til en anden mob', () => {
    const s = bought(9), h = s.heroes[0]!;
    s.kills.slime = mobDef('wolf').unlock;
    chestTuning.on = false; mountTuning.chance = 0; RARE.elite.chance = 1;
    h.fight = { ...h.fight, phase: 'dead', timer: 0, enemy: null, next: null };
    tick(s, 0.001);
    RARE.elite.chance = 0;
    for (let i = 0; i < 400 && h.fight.phase !== 'fight'; i++) tick(s, 0.05);
    expect(h.fight.enemy?.rare).toBe('elite');
    expect(setTarget(s, h, 'wolf')).toBe(true);
    expect(h.fight.enemy).toBeNull();
    expect(h.fight.next).toBeNull();
  });
});

describe('Trin 1: tempo, Mastery og gemmets version 10', () => {
  it('Stride er fem trin fra 3,0 til 1,0 sekunder, og Recovery er fire trin fra 6 til 2 sekunder', () => {
    const s = newGame(), h = s.heroes[0]!;
    expect([walkTime(s, h), respawnTime(s)]).toEqual([3, 6]);
    s.shop.stride = 1; s.shop.recovery = 1;
    expect(walkTime(s, h)).toBeCloseTo(2.6);
    expect(respawnTime(s)).toBe(5);
    s.shop.stride = 5; s.shop.recovery = 4;
    expect(walkTime(s, h)).toBeCloseTo(1);
    expect(respawnTime(s)).toBe(2);
  });

  it('kædens trin om et trofæ er skiftet ud med en Elite', () => {
    expect(BOUNTY_CHAIN.map(x => x.kind)).not.toContain('trophies');
    const step = BOUNTY_CHAIN[7]!;
    expect(step).toMatchObject({ text: 'Defeat an Elite', kind: 'elites', need: 1, abs: true });
    const s = bought(3);
    s.heroes[0]!.level = 12;
    expect(bountyCount(s, 'elites')).toBe(0);
    fight(s, 'elite');
    expect(bountyCount(s, 'elites')).toBe(1);
  });

  it('et gem fra version 9 beholder Mastery, sin ventetid efter død og mindst sit tempo', () => {
    const old = (edit: (st: Record<string, any>) => void) => {
      const file = JSON.parse(JSON.stringify(toSave(newGame(1), 0)));
      file.v = 9;
      delete file.state.mastery.open;
      edit(file.state);
      return fromSave(file)!.state;
    };
    expect(SAVE_VERSION).toBe(15);
    // Mastery lå på det gamle floor 10: en rekord fra 10 til 29 har åbnet den, og den lukker ikke igen (heller ikke nu, hvor rekorden regnes om til Floors).
    expect(masteryUnlocked(old(st => { st.dungeon.record = 9; }))).toBe(false);
    expect(masteryUnlocked(old(st => { st.dungeon.record = 10; }))).toBe(true);
    expect(masteryUnlocked(old(st => { st.dungeon.record = 29; }))).toBe(true);
    // Stride: to gamle trin er ét nyt, og et halvt rundes op. Recovery: de første fire gamle trin er nu grundtallet.
    const levels = (stride: number, recovery: number) => { const s = old(st => { st.shop.stride = stride; st.shop.recovery = recovery; }); return [s.shop.stride, s.shop.recovery]; };
    expect(levels(0, 0)).toEqual([0, 0]);
    expect(levels(3, 3)).toEqual([2, 0]);
    expect(levels(4, 6)).toEqual([2, 2]);
    expect(levels(10, 8)).toEqual([5, 4]);
    // Kædens trin, der hænger på tavlen, følger kæden, som den er nu: det gamle trin 10 er blevet til bossforsøget.
    const mid = old(st => {
      st.bounties.chain = 9; st.bounties.claimed = 9;
      st.bounties.slots[0] = { kind: 'trophies', need: 1, base: 0, marks: 2, chain: 9, abs: true };
    });
    expect(mid.bounties.slots[0]).toMatchObject({ kind: 'attempts', need: 1, chain: 9, marks: 2, abs: true });
  });
});
