import { afterEach, describe, expect, it } from 'vitest';
import {
  BOSSES, CHEST, CHEST_ENEMY, MOUNT_CHANCE, RARITIES, SAVE_VERSION, SHARDS, SHOP, advance, buyShop, canBuyShop, chestBase, chestCap, chestCapAt, chestEvery, chestGoldMult, chestGoldUnit,
  chestHero, chestSlots, chestSlotsAt, chestTuning, chestXpNeed, chestsStored, chestsUnlocked, equipShard, findShard, fromSave, isChestEnemy, mobDef, mountChance, mountLevel, mountTuning,
  newGame, offlineProgress, openAllChests, openChest, rarityOdds, setChestHero, setTarget, shardSlot, shardUsable, shardValue, shopAffordable, shopSectionOpen, tick, toSave, unequipShard,
  bountyText, levelCap, addHero, Decimal, type GameEvent, type GameState, type ShardId,
} from './index';

const ODDS = { odds: [...CHEST.odds], oddsMax: [...CHEST.oddsMax], upgrade: CHEST.upgrade, echo: CHEST.echo, rate: { ...CHEST.rate } };
afterEach(() => {
  chestTuning.on = true; mountTuning.chance = MOUNT_CHANCE;
  Object.assign(CHEST, { odds: [...ODDS.odds], oddsMax: [...ODDS.oddsMax], upgrade: ODDS.upgrade, echo: ODDS.echo, rate: { ...ODDS.rate } });
});

/** Spiller, til den næste kiste er fundet i banen. */
function findOne(s: GameState, ev: GameEvent[] = []): GameEvent[] {
  mountTuning.chance = 0;
  const before = s.lifetime.chests;
  s.chests.timer = 0;
  for (let i = 0; i < 4000 && s.lifetime.chests === before; i++) tick(s, 0.05, ev);
  return ev;
}
/** Et spil med kisterne åbne og én kiste af en rarity på lageret, uden tilfældige Upgrades og Echoes. */
function withChest(rarity = 0, seed = 1): GameState {
  const s = newGame(seed);
  CHEST.upgrade = 0; CHEST.echo = 0;
  s.chests.gotBy[0] = 1;
  s.chests.stock[rarity] = 1;
  return s;
}
const give = (s: GameState, id: ShardId, n = 1, rarity = 0): void => { findShard(s, id, n); equipShard(s, rarity, id); };

describe('kister: timeren og mødet i banen', () => {
  it('den første kiste kommer efter et par minutter og derefter hvert kvarter', () => {
    const s = newGame(1);
    mountTuning.chance = 0;
    expect(s.chests.timer).toBe(CHEST.first);
    expect(chestEvery(s)).toBe(900);
    advance(s, CHEST.first - 5);
    expect(s.lifetime.chests).toBe(0);
    advance(s, 30);
    expect(s.lifetime.chests).toBe(1);
    // Timeren starter forfra, når kisten er samlet op.
    expect(s.chests.timer).toBeGreaterThan(chestEvery(s) - 30);
    advance(s, chestEvery(s) - 40);
    expect(s.lifetime.chests).toBe(1);
    advance(s, 60);
    expect(s.lifetime.chests).toBe(2);
  });

  it('samles op med ét slag, slår ikke igen og lægges på lageret uden at give Gold', () => {
    const s = newGame(1), h = s.heroes[0]!;
    const ev = findOne(s);
    const got = ev.find(e => e.t === 'chest');
    expect(got).toMatchObject({ hero: h.id, stored: true, first: true });
    expect(chestsStored(s)).toBe(1);
    expect(s.chests.gotBy.reduce((a, b) => a + b, 0)).toBe(1);
    // Kisten er ikke et kill, og den giver intet, før spilleren åbner den.
    const kills = ev.filter(e => e.t === 'kill');
    expect(s.gold.toNumber()).toBeCloseTo(kills.reduce((n, e) => n + (e.t === 'kill' ? e.gold : 0), 0));
    expect(ev.filter(e => e.t === 'hurt').length).toBeLessThanOrEqual(kills.length * 20);
  });

  it('den første kiste åbner skærmen og har en startpakke med', () => {
    const s = newGame(1);
    expect(chestsUnlocked(s)).toBe(false);
    const ev = findOne(s);
    expect(chestsUnlocked(s)).toBe(true);
    expect(ev.some(e => e.t === 'unlock' && e.feature === 'chests')).toBe(true);
    expect(s.chests.shards.cxp).toBe(3);
    expect(s.chests.shards.gold).toBe(3);
    const again = findOne(s);
    expect(again.find(e => e.t === 'chest')).not.toHaveProperty('first');
    expect(again.some(e => e.t === 'unlock')).toBe(false);
    expect(s.chests.shards.cxp + s.chests.shards.gold).toBeGreaterThanOrEqual(6);
  });

  it('der er højst én kiste i banerne ad gangen', () => {
    const s = newGame(1);
    addHero(s);
    mountTuning.chance = 0;
    s.chests.timer = 0;
    for (const h of s.heroes) h.fight = { ...h.fight, phase: 'dead', timer: 0, enemy: null, next: null };
    tick(s, 0.001);
    expect(s.heroes.filter(h => h.fight.next === CHEST_ENEMY).length).toBe(1);
  });

  it('en kiste i banen går ikke tabt, når helten skifter mob', () => {
    const s = newGame(1), h = s.heroes[0]!;
    mountTuning.chance = 0;
    s.chests.timer = 0;
    for (let i = 0; i < 4000 && !(h.fight.enemy && isChestEnemy(h.fight.enemy.id)); i++) tick(s, 0.05);
    s.kills.slime = mobDef('wolf').unlock;
    expect(setTarget(s, h, 'wolf')).toBe(true);
    advance(s, 5);
    expect(s.lifetime.chests).toBe(1);
  });

  it('slukket dukker der ingen op', () => {
    const s = newGame(1);
    chestTuning.on = false; mountTuning.chance = 0;
    advance(s, 600);
    expect(s.lifetime.chests).toBe(0);
    expect(mountLevel(s, 'stag')).toBe(0);
    expect(s.lifetime.kills).toBeGreaterThan(20);
  });

  it('Scout tager tiden mellem to kister fra 15 til 7,5 minut', () => {
    const s = newGame(1);
    s.shop.scout = 5;
    expect(chestEvery(s)).toBe(450);
  });
});

describe('kister: rarity, lager og Chest Level', () => {
  it('chancerne summer til 1 og flytter sig mod de sjældne med Chest Level', () => {
    for (const lv of [1, 5, 12, 20, 60]) {
      const o = rarityOdds(lv);
      expect(o.length).toBe(RARITIES.length);
      expect(o.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
      for (const p of o) expect(p).toBeGreaterThan(0);
    }
    const a = rarityOdds(1), b = rarityOdds(10);
    expect(a.slice(1)).toEqual([0.12, 0.03, 0.006, 0.001]);
    for (let i = 1; i < a.length; i++) expect(b[i]).toBeGreaterThan(a[i]!);
    expect(b[0]).toBeLessThan(a[0]!);
  });

  it('rarity rulles, når kisten findes', () => {
    const s = newGame(3);
    CHEST.odds = [0, 0, 0, 1]; CHEST.oddsMax = [0, 0, 0, 1];
    const ev = findOne(s);
    expect(ev.find(e => e.t === 'chest')).toMatchObject({ rarity: 4 });
    expect(s.chests.stock).toEqual([0, 0, 0, 0, 1]);
    expect(s.chests.gotBy[4]).toBe(1);
  });

  it('fordelingen følger chancerne', () => {
    const s = newGame(7);
    s.chests.level = 60;
    const N = 4000;
    for (let i = 0; i < N; i++) { s.chests.timer = 0; s.chests.stock = [0, 0, 0, 0, 0]; const h = s.heroes[0]!; h.fight = { ...h.fight, phase: 'fight', enemy: { id: CHEST_ENEMY, hp: 1, maxHp: 1, atk: 1, t: 0, hits: 0 }, atk: 1 }; tick(s, 0.001); }
    const o = rarityOdds(60);
    s.chests.gotBy.forEach((n, i) => expect(Math.abs(n / N - o[i]!)).toBeLessThan(0.03));
  });

  it('lageret har 10 pladser og 2 mere pr. Chest Level', () => {
    expect(chestCapAt(1)).toBe(10);
    expect(chestCapAt(5)).toBe(18);
    const s = newGame(1);
    s.chests.level = 3;
    expect(chestCap(s)).toBe(14);
  });

  it('et fuldt lager giver kun et dryp af Chest XP', () => {
    const s = newGame(1);
    s.chests.gotBy[0] = 10;
    s.chests.stock = [10, 0, 0, 0, 0];
    const ev = findOne(s);
    expect(ev.find(e => e.t === 'chest')).toMatchObject({ stored: false });
    expect(chestsStored(s)).toBe(10);
    expect(s.chests.over).toBe(1);
    expect(s.chests.xp).toBeCloseTo(CHEST.xp * CHEST.drip);
    // Kisten tæller stadig som fundet.
    expect(s.lifetime.chests).toBe(1);
  });

  it('slots åbner på level 1, 5 og 12', () => {
    expect([1, 4, 5, 11, 12, 30].map(chestSlotsAt)).toEqual([2, 2, 3, 3, 4, 4]);
    expect(chestSlots(newGame())).toBe(2);
  });

  it('Chest XP løfter level, og hvert level koster mere', () => {
    expect(chestXpNeed(1)).toBe(250);
    expect(chestXpNeed(2)).toBe(350);
    expect(chestXpNeed(5)).toBeGreaterThan(chestXpNeed(4));
    const s = withChest();
    s.chests.xp = 245;
    const o = openChest(s, 0)!;
    expect(o.level).toEqual({ from: 1, to: 2 });
    expect(s.chests.level).toBe(2);
    expect(s.chests.xp).toBeCloseTo(5);
  });
});

describe('kister: åbningen', () => {
  it('uden Shards giver en kiste Gold som 20 kills på den bedste åbne mob og 10 Chest XP', () => {
    const s = withChest();
    const o = openChest(s, 0)!;
    expect(o).toMatchObject({ from: 0, rarity: 0, used: [] });
    expect(o.pops.length).toBe(1);
    expect(o.pops[0]!.gold).toBeCloseTo(mobDef('slime').gold * 20);
    expect(o.pops[0]!.cxp).toBe(10);
    expect(s.gold.toNumber()).toBeCloseTo(o.pops[0]!.gold);
    expect(s.lifetime.chestGold).toBeCloseTo(o.pops[0]!.gold);
    expect(s.chests.xp).toBe(10);
    expect(s.chests.opened).toBe(1);
    expect(chestsStored(s)).toBe(0);
    // Der er ingen kiste at åbne mere.
    expect(openChest(s, 0)).toBeNull();
  });

  it('Gold følger den bedste mob, der er åben, og Haul og Bounty ganger det op', () => {
    const s = withChest();
    s.kills.slime = mobDef('wolf').unlock;
    expect(chestGoldUnit(s)).toBeCloseTo(mobDef('wolf').gold);
    s.shop.haul = 5; s.shop.bounty = 10;
    expect(chestGoldMult(s)).toBeCloseTo(2);
    expect(openChest(s, 0)!.pops[0]!.gold).toBeCloseTo(mobDef('wolf').gold * 20 * 4);
  });

  it('kistens rarity ganger alt', () => {
    for (let r = 0; r < RARITIES.length; r++) {
      const s = withChest(r);
      const p = openChest(s, r)!.pops[0]!;
      expect(p.gold).toBeCloseTo(mobDef('slime').gold * 20 * RARITIES[r]!.mult);
      expect(p.cxp).toBeCloseTo(10 * RARITIES[r]!.mult);
      expect(chestBase(withChest(r), r)).toEqual({ gold: p.gold, cxp: p.cxp });
    }
  });

  it('hvert åbent slot bruger én Shard', () => {
    const s = withChest();
    give(s, 'cxp', 2); give(s, 'gold', 1);
    const o = openChest(s, 0)!;
    expect(o.used).toEqual(['cxp', 'gold']);
    expect(s.chests.shards).toMatchObject({ cxp: 1, gold: 0 });
    expect(o.pops[0]!.cxp).toBe(100);
    expect(o.pops[0]!.gold).toBeCloseTo(mobDef('slime').gold * 100);
    // Den næste kiste bruger kun den Shard, der er flere af. Sharden uden flere bliver siddende i sit slot.
    s.chests.stock[0] = 1;
    expect(openChest(s, 0)!.used).toEqual(['cxp']);
    expect(shardSlot(s, 0, 'gold')).toBe(1);
  });

  it('en Scroll Shard giver Scrolls, når Abilities er åbne, og bruges ikke før', () => {
    const s = withChest(1);
    give(s, 'scroll', 2, 1);
    expect(shardUsable(s, 'scroll')).toBe(false);
    expect(openChest(s, 1)!.used).toEqual([]);
    expect(s.chests.shards.scroll).toBe(2);
    s.dungeon.record = 5;
    s.chests.stock[1] = 1;
    const o = openChest(s, 1)!;
    expect(o.pops[0]!.scrolls).toBe(Math.round(19 * 1.75));
    expect(s.abilities.scrolls).toBe(33);
    expect(s.abilities.from.chest).toBe(33);
  });

  it('en Gear Shard giver droppet fra den mob, helten står på', () => {
    const s = withChest(2);
    s.kills.slime = mobDef('wolf').unlock;
    setTarget(s, s.heroes[0]!, 'wolf');
    give(s, 'gear', 1, 2);
    const ev: GameEvent[] = [];
    const p = openChest(s, 2, ev)!.pops[0]!, d = mobDef('wolf').drop;
    expect(p).toMatchObject({ items: 15, slot: d.slot, tier: d.tier });
    expect(s.gear[d.slot].stash[d.tier]).toBe(15);
    expect(s.lifetime.drops).toBe(15);
    expect(ev.some(e => e.t === 'newTier' && e.slot === d.slot)).toBe(true);
  });

  it('en Hero XP Shard giver XP som 30 kills på heltens mob, og bruges ikke på loftet for level', () => {
    const s = withChest();
    const h = s.heroes[0]!;
    give(s, 'hero', 2);
    const ev: GameEvent[] = [];
    const p = openChest(s, 0, ev)!.pops[0]!;
    expect(p.hero).toBe(h.id);
    expect(p.xp).toBeCloseTo(mobDef('slime').xp * 30);
    expect(shardValue(withChest(), 'hero', 0)).toBeCloseTo(p.xp);
    expect(h.level).toBeGreaterThan(1);
    expect(ev.filter(e => e.t === 'levelUp').length).toBe(h.level - 1);
    h.level = levelCap(h.ascensions); h.xp = 0;
    s.chests.stock[0] = 1;
    expect(shardUsable(s, 'hero')).toBe(false);
    expect(openChest(s, 0)!.used).toEqual([]);
    expect(s.chests.shards.hero).toBe(1);
  });

  it('Gear og Hero XP følger den helt, der er valgt', () => {
    const s = withChest();
    const b = addHero(s);
    expect(chestHero(s).id).toBe('hero-1');
    expect(setChestHero(s, 'nobody')).toBe(false);
    expect(setChestHero(s, b.id)).toBe(true);
    give(s, 'hero');
    expect(openChest(s, 0)!.pops[0]!.hero).toBe(b.id);
    expect(b.level).toBeGreaterThan(1);
    expect(s.heroes[0]!.level).toBe(1);
  });

  it('et Upgrade rykker kisten ét trin op, og en Mythic kan ikke rykke længere', () => {
    const s = withChest(1);
    CHEST.upgrade = 1;
    const o = openChest(s, 1)!;
    expect(o).toMatchObject({ from: 1, rarity: 2 });
    expect(o.pops[0]!.cxp).toBeCloseTo(10 * RARITIES[2]!.mult);
    s.chests.stock[4] = 1;
    expect(openChest(s, 4)!).toMatchObject({ from: 4, rarity: 4 });
  });

  it('et Echo åbner kisten igen uden nye Shards, og kæden har et loft', () => {
    const s = withChest();
    give(s, 'echo', 3); give(s, 'cxp', 3);
    CHEST.echo = 1;
    const o = openChest(s, 0)!;
    expect(o.pops.length).toBe(CHEST.echoMax);
    expect(s.chests.shards).toMatchObject({ echo: 2, cxp: 2 });
    for (const p of o.pops) expect(p.cxp).toBe(100);
    // Uden en Echo Shard i et slot er der kun én åbning.
    unequipShard(s, 0, 'echo');
    s.chests.stock[0] = 1;
    expect(openChest(s, 0)!.pops.length).toBe(1);
  });

  it('Open All åbner alle kister af én rarity og lader resten ligge', () => {
    const s = withChest();
    s.chests.stock = [4, 2, 0, 0, 0];
    give(s, 'cxp', 3);
    const list = openAllChests(s, 0);
    expect(list.length).toBe(4);
    expect(list.map(o => o.used.length)).toEqual([1, 1, 1, 0]);
    expect(s.chests.stock).toEqual([0, 2, 0, 0, 0]);
    expect(s.chests.opened).toBe(4);
  });
});

describe('kister: Shards i slots', () => {
  it('en Shard sættes i det første ledige slot, og hver rarity husker sine egne', () => {
    const s = withChest();
    for (const d of SHARDS) findShard(s, d.id);
    expect(equipShard(s, 0, 'cxp')).toBe(true);
    expect(equipShard(s, 0, 'gold')).toBe(true);
    // Begge slots er fyldt: uden et valgt slot sker der intet.
    expect(equipShard(s, 0, 'echo')).toBe(false);
    expect(equipShard(s, 0, 'echo', 0)).toBe(true);
    expect(s.chests.load[0]!.slice(0, 2)).toEqual(['echo', 'gold']);
    expect(s.chests.load[3]!.slice(0, 2)).toEqual([null, null]);
    expect(equipShard(s, 3, 'scroll')).toBe(true);
    expect(shardSlot(s, 3, 'scroll')).toBe(0);
    expect(shardSlot(s, 0, 'scroll')).toBe(-1);
    // En Shard sidder kun ét sted pr. rarity: sættes den i et andet slot, flytter den.
    expect(equipShard(s, 0, 'gold', 0)).toBe(true);
    expect(s.chests.load[0]!.slice(0, 2)).toEqual(['gold', null]);
    expect(unequipShard(s, 0, 'gold')).toBe(true);
    expect(unequipShard(s, 0, 'gold')).toBe(false);
  });

  it('en Shard, der aldrig er fundet, kan ikke sættes i, og et lukket slot kan ikke bruges', () => {
    const s = withChest();
    expect(equipShard(s, 0, 'echo')).toBe(false);
    findShard(s, 'echo');
    expect(equipShard(s, 0, 'echo', 2)).toBe(false);
    s.chests.level = 5;
    expect(equipShard(s, 0, 'echo', 2)).toBe(true);
  });

  it('Shards falder fra kills, når den første kiste er fundet', () => {
    const s = newGame(2);
    mountTuning.chance = 0; chestTuning.on = true;
    CHEST.rate = { ...CHEST.rate, cxp: 1, gold: 1 };
    advance(s, 60);
    // Før den første kiste samler intet sig.
    expect(s.chests.found.cxp).toBe(0);
    const ev = findOne(s);
    const kills = s.lifetime.kills;
    ev.length = 0;
    for (let i = 0; i < 2000 && s.lifetime.kills < kills + 5; i++) tick(s, 0.05, ev);
    const got = s.lifetime.kills - kills;
    expect(s.chests.found.cxp).toBe(3 + got);
    expect(s.chests.found.gold).toBe(3 + got);
    // Hero XP Shards falder ikke i den første zone, og Elites' Shards kun fra Elites.
    expect(s.chests.found.hero + s.chests.found.scroll + s.chests.found.gear + s.chests.found.echo).toBe(0);
    expect(ev.filter(e => e.t === 'shard').length).toBe(got * 2);
  });
});

describe('kister: Treasure i shoppen', () => {
  const treasure = SHOP.filter(d => d.section === 'treasure' && !d.loop2);

  it('har Scout, Haul og Tracker', () => {
    expect(treasure.map(d => d.id)).toEqual(['scout', 'haul', 'tracker']);
  });

  it('er lukket, til den første kiste er fundet', () => {
    const s = newGame(1);
    s.gold = new Decimal(1e9);
    expect(shopSectionOpen(s, 'treasure')).toBe(false);
    for (const d of treasure) { expect(canBuyShop(s, d.id)).toBe(false); expect(buyShop(s, d.id)).toBe(false); }
    // Kun Battle tæller som noget, der er råd til: engangskøbene viser sig først, når Abilities er åbne.
    expect(shopAffordable(s)).toBe(SHOP.filter(d => d.section === 'battle' && !d.loop2).length);
    findOne(s);
    expect(shopSectionOpen(s, 'treasure')).toBe(true);
    for (const d of treasure) expect(buyShop(s, d.id)).toBe(true);
  });

  it('Tracker tager mount chance fra 1 ud af 4.000 til 1 ud af 2.000', () => {
    const s = newGame(1);
    expect(1 / mountChance(s)).toBeCloseTo(4000);
    s.shop.tracker = 5;
    expect(1 / mountChance(s)).toBeCloseTo(2000);
  });
});

describe('kister: gem og offline', () => {
  it('lageret, Shards, slots og Chest Level gemmes', () => {
    const s = newGame(1);
    findOne(s);
    s.chests.level = 6; s.chests.xp = 123; s.chests.stock = [3, 2, 1, 0, 1]; s.chests.timer = 321; s.chests.over = 4; s.chests.opened = 9;
    findShard(s, 'echo', 5); findShard(s, 'scroll', 2);
    equipShard(s, 4, 'echo'); equipShard(s, 4, 'scroll'); equipShard(s, 0, 'cxp', 2);
    const back = fromSave(JSON.stringify(toSave(s, 0)))!.state;
    expect(back.chests).toEqual(s.chests);
    expect(back.lifetime.chests).toBe(1);
  });

  it('et gem kan ikke have flere kister, end lageret rummer, og en Shard sidder kun i ét slot', () => {
    const file = JSON.parse(JSON.stringify(toSave(newGame(1), 0)));
    file.state.chests.stock = [50, 0, 0, 0, 3];
    file.state.chests.load[0] = ['cxp', 'cxp', 'nope', 'gold'];
    file.state.chests.hero = 'gone';
    const c = fromSave(file)!.state.chests;
    // De sjældne kister beholdes først.
    expect(c.stock).toEqual([7, 0, 0, 0, 3]);
    expect(c.load[0]).toEqual(['cxp', null, null, 'gold']);
    expect(c.hero).toBe('hero-1');
  });

  it('et gem fra før The Chest & Shards får et tomt lager, en kiste lige om hjørnet og Shards for sine vogtere og bosser', () => {
    const s = newGame(1);
    s.dungeon.record = 34; s.dungeon.seen = true;
    s.defeated[BOSSES[0]!.id] = true;
    s.lifetime.chests = 412;
    const file = JSON.parse(JSON.stringify(toSave(s, 0)));
    file.v = 11;
    delete file.state.chests;
    file.state.bounties.slots[1] = { kind: 'chests', need: 40, base: 400, marks: 6 };
    file.state.bounties.slots[2] = { kind: 'kills', need: 500, base: 0, marks: 40 };
    const back = fromSave(file)!.state;
    expect(SAVE_VERSION).toBe(19);
    expect(back.chests.timer).toBe(0);
    // Version 13 regner rekorden om til Floors (det gamle floor 34 er Floor 8) og giver de Floors' belønninger: en Rare og en Epic kiste
    // og to Scroll Shards. Det er gemmets første kister, så startpakken (3 Chest XP og 3 Gold Shards) er med.
    expect(back.dungeon.record).toBe(8);
    expect(chestsUnlocked(back)).toBe(true);
    expect(back.chests.stock).toEqual([0, 1, 1, 0, 0]);
    expect(back.chests.shards).toMatchObject({ scroll: 5, hero: 3, gear: 2, cxp: 3, gold: 3 });
    expect(back.chests.found.scroll).toBe(5);
    // Opgaven om kister var sat efter de gamle kister og er væk. Resten hænger der stadig.
    expect(back.bounties.slots[1]).toBeNull();
    expect(back.bounties.slots[2]).toMatchObject({ kind: 'kills', need: 500 });
    // Treasure i shoppen er stadig åben.
    expect(shopSectionOpen(back, 'treasure')).toBe(true);
  });

  it('kister og Shards, mens man er væk, står i rapporten, og intet åbnes af sig selv', () => {
    const s = newGame(1);
    mountTuning.chance = 0;
    s.dungeon.seen = true;
    const r = offlineProgress(s, 2 * 3600);
    expect(r.chests).toBe(8);
    expect(r.chestsBy.reduce((a, b) => a + b, 0)).toBe(8);
    expect(r.chestsOver).toBe(0);
    expect(r.firstChest).toBe(true);
    expect(r.unlocked).toContain('chests');
    expect(r.shards.cxp).toBeGreaterThanOrEqual(3);
    expect(chestsStored(s)).toBe(8);
    expect(s.chests.opened).toBe(0);
    // Lageret løber fuldt, og resten bliver til et dryp af Chest XP.
    const more = offlineProgress(s, 2 * 3600);
    expect(more.firstChest).toBe(false);
    expect(more.chests).toBe(8);
    expect(more.chestsBy.reduce((a, b) => a + b, 0)).toBe(2);
    expect(more.chestsOver).toBe(6);
    expect(chestsStored(s)).toBe(10);
  });

  it('en opgave om kister tæller dem, der er fundet', () => {
    expect(bountyText({ kind: 'chests', need: 2, base: 0, marks: 6 })).toBe('Find 2 chests');
  });
});
