import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  ATLAS, ATLAS_LINKS, ATLAS_NODES, BOSSES, BURROW, CARDS, MOBS, RUNS, ZDUNGEONS,
  abilitiesUnlocked, abilitySlots, advance, atlasBossId, atlasConquered, atlasFrontier, atlasNear, atlasNode, atlasPower, atlasSteps, bossDef, bossStatus, curveAt,
  buyPack, canBuyPack, canChallenge, canOpenPack, canUpgradeNode, cardFx, cardsUnlocked, challenge, cloneState, conquer, conquered, deckSlots, dropPack,
  heroStats, isBossId, masteryUnlocked, mineOpen, mobDef, mobOpen, newGame, nodeCost, nodeCostAt, nodeOpen, nodeRank, nodeState, openMobs, openPack, openSets,
  packChance, packsStored, runLen, runLevel, runStart, setAtlas, setCards, setRuns, setTarget, slotOpen, stockPack, talentFx, upgradeNode, zdOpen, Decimal,
  SAVE_VERSION, advanceQueue, canQueue, clearQueue, fromSave, offlineProgress, queueNode, toSave, unqueueNode,
  bossLevel, killXp, levelStep, mobLevel, mobLevels, powerLevel, routeFail,
  addPoint, autoLevels, clearKeyChance, idleMob, levelBonus, levelMult, nodeLen, pointsFree, pointsToPlace, runEstimate, starsFree,
  ABILITIES, abilitiesOf, abilityCost, abilityGate, abilityList, abilityOpen, canUpgradeAbility, equipAbility, keyDungeon, upgradeAbility, zdRing,
  canEnterDelve, challengeMineBoss, enterDelve, leaveMine, masteryDef, masteryVisible, masteryZone, openMine, sendToMine, setMobs,
  type AtlasNode, type GameEvent, type GameState, type Hero,
} from './index';

// Atlas (Jacobs plan 4. dec. 2026): modellen ligger bag sin egen kontakt, som spillet har slukket. Her er den tændt.
beforeEach(() => setAtlas(true));
afterEach(() => { setAtlas(false); setCards(false); setRuns(false); });

/** Et spil, hvor helten fælder alt i de første bånd med ét slag. */
function strong(seed = 1): { s: GameState; h: Hero } {
  const s = newGame(seed), h = s.heroes[0]!;
  h.level = 80;
  s.gear.weapon.best = 8;
  s.gear.armor.best = 8;
  return { s, h };
}
/** Lader tiden gå, til `done` er sandt (højst `max` sekunder), og samler hændelserne. */
function until(s: GameState, done: (ev: GameEvent[]) => boolean, max = 600): GameEvent[] {
  const ev: GameEvent[] = [];
  for (let t = 0; t < max && !done(ev); t += 0.05) advance(s, 0.05, undefined, ev);
  return ev;
}
const of = <T extends GameEvent['t']>(ev: GameEvent[], t: T) => ev.filter(e => e.t === t) as (GameEvent & { t: T })[];
/** Erobrer en node uden kamp (til opsætning). */
const take = (s: GameState, ...ids: string[]): void => { for (const id of ids) conquer(s, id); };
/** Slår en Landmark-nodes boss eller vogter med en stærk helt og returnerer hændelserne. */
function beat(s: GameState, h: Hero, node: string): GameEvent[] {
  const id = atlasBossId(atlasNode(node));
  expect(challenge(s, h, id), 'challenge ' + node).toBe(true);
  return until(s, e => e.some(x => x.t === 'bossWin' || x.t === 'bossLose'), 300);
}
const sizeOf = (size: AtlasNode['size']): AtlasNode[] => ATLAS_NODES.filter(n => n.size === size);

describe('kortet', () => {
  it('World 1 har ca. 70 noder: 42 små, 14 Notables og 15 Landmarks', () => {
    expect(ATLAS_NODES.length).toBe(71);
    expect(sizeOf('small').length).toBe(42);
    expect(sizeOf('notable').length).toBe(14);
    expect(sizeOf('landmark').length).toBe(15);
    expect(new Set(ATLAS_NODES.map(n => n.id)).size).toBe(ATLAS_NODES.length);
    // En nodes id må ikke ligne en af zonernes mobs eller bosser.
    for (const n of ATLAS_NODES) expect(MOBS.some(m => m.id === n.id) || BOSSES.some(b => b.id === n.id), n.id).toBe(false);
  });
  it('alle forbindelser peger på noder, der findes, og hele kortet hænger sammen fra Slime Glade', () => {
    for (const [a, b] of ATLAS_LINKS) { expect(() => atlasNode(a)).not.toThrow(); expect(() => atlasNode(b)).not.toThrow(); expect(a).not.toBe(b); }
    const seen = new Set([ATLAS.start]), queue = [ATLAS.start];
    while (queue.length) for (const x of atlasNear(queue.pop()!)) if (!seen.has(x)) { seen.add(x); queue.push(x); }
    expect(seen.size).toBe(ATLAS_NODES.length);
  });
  it('ingen noder ligger oven i hinanden på kortet', () => {
    for (const a of ATLAS_NODES) for (const b of ATLAS_NODES) {
      if (a.id >= b.id) continue;
      expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.id} og ${b.id}`).toBeGreaterThan(1);
    }
  });
  it('bosserne er portene mellem båndene: uden Meadow Brute, Elder Treant og Cave Wyrm kan næste bånd ikke nås', () => {
    const reach = (without: string): Set<string> => {
      const seen = new Set([ATLAS.start]), queue = [ATLAS.start];
      while (queue.length) for (const x of atlasNear(queue.pop()!)) if (x !== without && !seen.has(x)) { seen.add(x); queue.push(x); }
      return seen;
    };
    for (const [gate, band] of [['brute', 2], ['elder', 3], ['wyrm', 4]] as const) {
      const seen = reach(gate);
      for (const n of ATLAS_NODES) if (n.id !== gate) expect(seen.has(n.id), `${n.id} uden ${gate}`).toBe(n.band < band);
    }
    // The Warden står yderst: kun Warden's Gate fører dertil.
    expect(atlasNear('warden')).toEqual(['wardensgate']);
  });
  it('gear og talenter er blandet: alle fire slots og T1 til T4 findes, og tieren stiger med afstanden fra centrum', () => {
    const drops = ATLAS_NODES.filter(n => n.drop);
    for (const slot of ['weapon', 'armor', 'amulet', 'shield'] as const) {
      expect(new Set(drops.filter(n => n.drop!.slot === slot).map(n => n.band)).size, slot).toBeGreaterThanOrEqual(3);
    }
    expect(new Set(drops.map(n => n.drop!.tier))).toEqual(new Set([1, 2, 3, 4]));
    for (const n of drops) expect(n.drop!.tier, n.id).toBeLessThanOrEqual(n.band);
    // Ingen arm er ensfarvet: hvert bånd har mindst fem forskellige slags talenter og mindst to forskellige egenskaber hos fjenderne.
    for (const band of [1, 2, 3]) {
      const list = ATLAS_NODES.filter(n => n.band === band);
      expect(new Set(list.flatMap(n => n.talent?.fx.map(f => f[0]) ?? [])).size, 'talenter i bånd ' + band).toBeGreaterThanOrEqual(5);
      expect(new Set(list.flatMap(n => Object.keys(n.props))).size, 'egenskaber i bånd ' + band).toBeGreaterThanOrEqual(2);
    }
  });
  it('en nodes power læses af kurven for dens størrelse, og startnoden er en Slime på power 0', () => {
    expect(atlasPower(atlasNode('glade'))).toBe(0);
    expect(mobDef('glade')).toMatchObject({ power: 0, look: 'slime', len: 1 });
    for (const n of ATLAS_NODES) {
      if (n.size === 'landmark') expect(bossDef(atlasBossId(n)).power, n.id).toBeCloseTo(atlasPower(n), 6);
      else expect(mobDef(n.id).power, n.id).toBeCloseTo(atlasPower(n), 6);
    }
  });
});

describe('kontakten', () => {
  it('tænder Cards & Booster Packs og 20-mobs runs, og alt står som før, når den slukkes', () => {
    setAtlas(false); setCards(false); setRuns(false);
    const snap = () => JSON.stringify([MOBS, BOSSES, ZDUNGEONS, BURROW]);
    const before = snap();
    expect(() => mobDef('glade')).toThrow();
    setAtlas(true);
    expect(ATLAS.on && CARDS.on && RUNS.on).toBe(true);
    expect(isBossId('guard:cards')).toBe(true);
    expect(newGame(1).heroes[0]!.target).toBe('glade');
    setAtlas(false); setCards(false); setRuns(false);
    expect(ATLAS.on || CARDS.on || RUNS.on).toBe(false);
    expect(() => mobDef('glade')).toThrow();
    expect(isBossId('guard:cards')).toBe(false);
    expect(snap()).toBe(before);
    expect(newGame(1).heroes[0]!.target).toBe('slime');
  });
  it('uden kontakten giver Atlas intet', () => {
    setAtlas(false);
    const s = newGame(1);
    s.atlas.rank.glade = 4;
    expect(talentFx(s).dmg).toBe(0);
    expect(dropPack(s, 'landmark')).toBeNull();
    expect(openPack(s, 'standard')).toBeNull();
  });
});

describe('tågen', () => {
  it('fra start kan kun Slime Glade angribes, og Landmark-noderne lyser gennem tågen', () => {
    const s = newGame(1);
    expect(atlasFrontier(s).map(n => n.id)).toEqual(['glade']);
    for (const n of ATLAS_NODES) expect(nodeState(s, n.id), n.id).toBe(n.id === 'glade' ? 'open' : n.size === 'landmark' ? 'beacon' : 'fog');
    expect(openMobs(s).map(m => m.id)).toEqual(['glade']);
  });
  it('en erobret node åbner sine naboer, og resten ligger stadig i tågen', () => {
    const s = newGame(1);
    take(s, 'glade');
    expect(nodeState(s, 'glade')).toBe('conquered');
    expect(atlasFrontier(s).map(n => n.id).sort()).toEqual(['brook', 'glen', 'hollow', 'wolfrun']);
    expect(nodeState(s, 'sunny')).toBe('fog');
    expect(mobOpen(s, 'sunny')).toBe(false);
    expect(setTarget(s, s.heroes[0]!, 'sunny')).toBe(false);
    expect(setTarget(s, s.heroes[0]!, 'brook')).toBe(true);
    // En erobret node kan stadig farmes.
    expect(mobOpen(s, 'glade')).toBe(true);
  });
  it('Shield viser sig, når en node, der dropper det, kan ses', () => {
    const s = newGame(1);
    expect(slotOpen(s, 'shield')).toBe(false);
    take(s, 'glade', 'hollow', 'bramble');
    expect(nodeOpen(s, 'nook')).toBe(true);
    expect(slotOpen(s, 'shield')).toBe(true);
  });
});

describe('minut 0', () => {
  it('det første kill fælder Lv 1 Slime, giver det første Weapon og erobrer Slime Glade, på alle seeds', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = newGame(seed), h = s.heroes[0]!;
      const ev = until(s, e => e.some(x => x.t === 'kill'), 60);
      const kill = of(ev, 'kill')[0]!;
      expect(kill, 'seed ' + seed).toMatchObject({ mob: 'glade', lv: 1, drop: 'weapon:1' });
      // En lille node har intet run, så killet har intet trin.
      expect(kill.step).toBeUndefined();
      expect(s.time).toBeLessThan(10);
      expect(of(ev, 'conquer')).toEqual([{ t: 'conquer', hero: h.id, node: 'glade' }]);
      // Erobringen heler helten helt, og de fire naboer kan angribes.
      expect(h.fight.hp).toBeCloseTo(heroStats(s, h).maxHp, 6);
      expect(atlasFrontier(s).length).toBe(4);
      // Cards åbner først på sin Landmark-node.
      expect(cardsUnlocked(s)).toBe(false);
    }
  });
});

describe('erobring', () => {
  it('en lille node er ét mob på ét level uden run, og en Notable er en gauntlet, hvis længde følger ringen', () => {
    expect(runLen('glade')).toBe(1);
    expect(idleMob('brook')).toBe(true);
    expect(idleMob('lodge')).toBe(false);
    expect(runLen('lodge')).toBe(ATLAS.gauntlet[1]);
    expect(runLen('slayer')).toBe(ATLAS.gauntlet[2]);
    expect(runLen('smith')).toBe(ATLAS.gauntlet[3]);
    expect(ATLAS.gauntlet[1]!).toBeLessThan(ATLAS.gauntlet[3]!);
    for (const n of ATLAS_NODES) if (n.size !== 'landmark') expect(runLen(n.id), n.id).toBe(nodeLen(n));
    const { s, h } = strong();
    take(s, 'glade');
    setTarget(s, h, 'brook');
    const ev = until(s, e => of(e, 'kill').length >= 6);
    expect(of(ev, 'kill').every(k => k.lv === 1 && k.step === undefined)).toBe(true);
    expect(of(ev, 'clear')).toEqual([]);
    expect(of(ev, 'milestone')).toEqual([]);
    expect(h.fight.run ?? 0).toBe(0);
    // En Notable: mobben stiger et level for hvert andet møde, og milestones gives undervejs.
    take(s, 'wolfden');
    setTarget(s, h, 'lodge');
    const run = until(s, e => e.some(x => x.t === 'clear'));
    const lvs = of(run, 'kill').map(k => k.lv);
    expect(lvs.length).toBe(runLen('lodge'));
    expect(lvs).toEqual(lvs.map((_, i) => runLevel(i + 1)));
    expect(of(run, 'milestone').map(m => m.step)).toEqual(RUNS.milestones.at.filter(a => a < runLen('lodge')));
  });
  it('det første kill erobrer en lille node på 1/4: talentet virker, naboerne åbner, og Mastery åbner', () => {
    const { s, h } = strong();
    const before = heroStats(s, h).damage;
    expect(masteryUnlocked(s)).toBe(false);
    const ev = until(s, e => e.some(x => x.t === 'kill'));
    expect(of(ev, 'conquer')).toEqual([{ t: 'conquer', hero: h.id, node: 'glade' }]);
    expect(nodeRank(s, 'glade')).toBe(1);
    expect(talentFx(s).dmg).toBeCloseTo(0.03, 6);
    expect(heroStats(s, h).damage).toBeCloseTo(before * 1.03, 6);
    expect(atlasFrontier(s).length).toBe(4);
    expect(masteryUnlocked(s)).toBe(true);
    // De næste kills erobrer ikke igen: det samme mob kommer bare igen, og helten bliver stående.
    const more = until(s, e => of(e, 'kill').length >= 5);
    expect(of(more, 'conquer').length).toBe(0);
    expect(atlasConquered(s)).toBe(1);
    expect(h.target).toBe('glade');
  });
  it('kills på en node tæller mod trofæet for den figur, noden låner', () => {
    const { s } = strong();
    until(s, e => of(e, 'kill').length >= 10);
    expect(s.kills.glade).toBeGreaterThanOrEqual(10);
    expect(s.mastery.kills.slime).toBe(s.kills.glade);
  });
  it('en lille node giver hverken Clear Bonus, Keys eller Booster Packs, og dens gear dropper med sin chance pr. kill', () => {
    const { s, h } = strong();
    take(s, 'glade', 'brook', 'sunny', 'cards', 'skeletonroad', 'crypt');
    expect(zdOpen(s, 'crypt')).toBe(true);
    expect(mobDef('brook').drop.chance).toBe(ATLAS.idle.drop);
    expect(clearKeyChance(s, 'brook')).toBe(0);
    expect(clearKeyChance(s, 'lodge')).toBeGreaterThan(0);
    const keys = s.zd.keys, stock = packsStored(s);
    setTarget(s, h, 'brook');
    const ev = until(s, e => of(e, 'kill').length >= 400, 3000);
    expect(of(ev, 'clear')).toEqual([]);
    expect(of(ev, 'key')).toEqual([]);
    expect(of(ev, 'pack')).toEqual([]);
    expect(s.zd.keys).toBe(keys);
    expect(packsStored(s)).toBe(stock);
    const drops = of(ev, 'kill').filter(k => k.drop).length / of(ev, 'kill').length;
    expect(drops).toBeGreaterThan(ATLAS.idle.drop * 0.6);
    expect(drops).toBeLessThan(ATLAS.idle.drop * 1.6);
  });
  it('en Notables Clear Bonus følger gauntletens længde, og dens mobs giver mindre pr. kill og intet gear', () => {
    const k = ATLAS.notable.kill;
    expect(k.gold).toBeLessThan(1);
    expect(k.xp).toBeLessThan(1);
    expect(mobDef('lodge').drop.chance).toBe(k.drop);
    const { s, h } = strong();
    take(s, 'glade', 'wolfden');
    // Spillets allerførste kill giver altid sit drop, så det er taget.
    s.lifetime.kills = 1;
    setTarget(s, h, 'lodge');
    const f = 1 + cardFx(s).gold;
    const ev = until(s, e => e.some(x => x.t === 'clear'));
    const clear = of(ev, 'clear')[0]!, len = runLen('lodge');
    expect(clear.gold).toBeCloseTo(mobDef('lodge').gold * Math.pow(RUNS.reward, runLevel(len, 'lodge') - 1) * RUNS.clear.gold * (len / RUNS.len) * ATLAS.notable.gold * f, 4);
    // Gearet kommer fra milestones og Clear Bonus, ikke fra de enkelte kills.
    expect(of(ev, 'kill').every(x => !x.drop)).toBe(true);
    expect(clear.drop).toBe('weapon:1');
    expect(of(ev, 'conquer')).toEqual([{ t: 'conquer', hero: h.id, node: 'lodge' }]);
  });
  it('de små noder er stedet for XP og Gold: samme styrke giver mere pr. kill end en Notables mobs', () => {
    const power = 5;
    const at = (size: 'small' | 'notable') => ATLAS_NODES.filter(n => n.size === size).map(n => mobDef(n.id)).sort((a, b) => Math.abs(a.power - power) - Math.abs(b.power - power))[0]!;
    const sm = at('small'), nt = at('notable');
    const norm = (m: typeof sm, v: number, growth: number) => v / Math.pow(growth, m.power);
    expect(norm(sm, sm.xp, 1.5) / norm(nt, nt.xp, 1.5)).toBeCloseTo(ATLAS.idle.xp / ATLAS.notable.kill.xp, 6);
    expect(ATLAS.idle.xp / ATLAS.notable.kill.xp).toBeGreaterThan(1.3);
    expect(ATLAS.idle.gold / ATLAS.notable.kill.gold).toBeGreaterThan(2);
  });
});

describe('Gold på kortet', () => {
  it('en erobret node løftes fra 1/4 til 4/4 for Gold, og hvert trin lægger det samme til', () => {
    const { s } = strong();
    expect(canUpgradeNode(s, 'glade')).toBe(false);
    take(s, 'glade');
    const costs = [1, 2, 3].map(r => nodeCostAt(atlasNode('glade'), r));
    expect(costs[0]!).toBeLessThan(costs[1]!);
    expect(costs[1]!).toBeLessThan(costs[2]!);
    expect(nodeCostAt(atlasNode('glade'), 4)).toBe(Infinity);
    expect(canUpgradeNode(s, 'glade')).toBe(false);
    s.gold = new Decimal(costs[0]! + costs[1]! + costs[2]!);
    for (const r of [2, 3, 4]) {
      expect(upgradeNode(s, 'glade')).toBe(true);
      expect(nodeRank(s, 'glade')).toBe(r);
      expect(talentFx(s).dmg).toBeCloseTo(0.03 * r, 6);
    }
    expect(s.gold.toNumber()).toBeCloseTo(0, 6);
    expect(upgradeNode(s, 'glade')).toBe(false);
    expect(s.atlas.spent).toBe(costs[0]! + costs[1]! + costs[2]!);
  });
  it('en node, der ikke er erobret, kan ikke løftes, og en Landmark-node har ingen trin', () => {
    const { s } = strong();
    s.gold = new Decimal(1e9);
    expect(upgradeNode(s, 'brook')).toBe(false);
    take(s, 'glade', 'brook', 'sunny', 'cards');
    expect(nodeCost(s, 'cards')).toBe(Infinity);
    expect(upgradeNode(s, 'cards')).toBe(false);
  });
  it('en node med egenskaber har sit eget tillæg oven i kurven', () => {
    const w = atlasNode('warden'), plain = atlasNode('brook');
    expect(ATLAS.adj.warden).toBeLessThan(0);
    // Version 89: ringen har sit eget tillæg oven i (Ring 3 og 4 er lettet lidt), og Ring 1 har intet.
    expect(ATLAS.ring[w.band]).toBeLessThan(0);
    expect(ATLAS.ring[plain.band] ?? 0).toBe(0);
    expect(atlasPower(w)).toBeCloseTo(curveAt(ATLAS.curve.landmark, w.at) + ATLAS.adj.warden! + ATLAS.ring[w.band]!, 6);
    expect(ATLAS.adj[plain.id]).toBeUndefined();
    expect(atlasPower(plain)).toBeCloseTo(curveAt(ATLAS.curve.small, plain.at), 6);
    // Tillægget står kun på noder, der har egenskaber (eller en vogter), og på Notables med en kortere gauntlet end de 20, kurven er målt med.
    for (const id of Object.keys(ATLAS.adj)) { const n = atlasNode(id); expect(n.size === 'landmark' || Object.keys(n.props).length > 0 || (n.size === 'notable' && nodeLen(n) < RUNS.len), id).toBe(true); }
  });
  it('de sidste trin har et gulv, så en tidlig node ikke bliver gratis at fylde ud', () => {
    const g = atlasNode('glade');
    expect(nodeCostAt(g, 2)).toBeGreaterThanOrEqual(ATLAS.cost.floor.small[1]!);
    expect(nodeCostAt(g, 3)).toBeGreaterThanOrEqual(ATLAS.cost.floor.small[2]!);
    expect(nodeCostAt(atlasNode('lodge'), 2)).toBeGreaterThanOrEqual(ATLAS.cost.floor.notable[1]!);
  });
  it('en Notable har sine egne trin, og en node længere ude koster mere', () => {
    expect(atlasNode('lodge').talent!.max).toBe(3);
    expect(nodeCostAt(atlasNode('lodge'), 3)).toBe(Infinity);
    expect(atlasNode('slayer').talent!.max).toBe(4);
    expect(nodeCostAt(atlasNode('bearwoods'), 1)).toBeGreaterThan(nodeCostAt(atlasNode('glade'), 1) * 10);
    expect(nodeCostAt(atlasNode('vaultapproach'), 1)).toBeGreaterThan(nodeCostAt(atlasNode('bearwoods'), 1) * 5);
  });
  it('talenterne lægges ind sammen med kortenes effekter', () => {
    const { s } = strong();
    take(s, 'glade', 'brook', 'wolfrun');
    expect(cardFx(s)).toMatchObject({ dmg: 0.03, gold: 0.04, hp: 0.03 });
    s.atlas.rank.brook = 3;
    s.atlas.rev++;
    expect(cardFx(s).gold).toBeCloseTo(0.12, 6);
  });
  it('trinene tælles: købt, mulige på de erobrede noder, og på hele kortet', () => {
    const { s } = strong();
    expect(atlasSteps(s)).toEqual({ bought: 0, open: 0, total: 42 * 3 + 13 * 2 + 3 });
    take(s, 'glade', 'glen', 'wolfden', 'lodge');
    s.atlas.rank.glade = 3;
    expect(atlasSteps(s)).toMatchObject({ bought: 2, open: 3 + 3 + 3 + 2 });
  });
});

describe('Landmarks', () => {
  it('en boss står på sin node og kan udfordres, når noden kan angribes: der er ingen kill-krav', () => {
    const { s, h } = strong();
    expect(bossStatus(s, 'meadow-boss')).toBe('locked');
    expect(canChallenge(s, h, 'meadow-boss')).toBe(false);
    take(s, 'glade', 'wolfrun', 'thicket');
    expect(bossStatus(s, 'meadow-boss')).toBe('ready');
    const ev = beat(s, h, 'brute');
    expect(of(ev, 'bossWin').length).toBe(1);
    expect(conquered(s, 'brute')).toBe(true);
    expect(bossStatus(s, 'meadow-boss')).toBe('defeated');
    // Bossen er porten til det næste bånd, men åbner ikke selv Mining, Sunken Crypt eller et slot i decket.
    expect(atlasFrontier(s).map(n => n.id)).toEqual(expect.arrayContaining(['spiderhollow', 'skeletonroad']));
    expect(mineOpen(s)).toBe(false);
    expect(zdOpen(s, 'crypt')).toBe(false);
    expect(deckSlots(s)).toBe(3);
  });
  it('Cards & Packs åbner Cards og giver Starter Pack, som åbnes fra lageret', () => {
    const { s, h } = strong();
    take(s, 'glade', 'brook', 'sunny');
    expect(cardsUnlocked(s)).toBe(false);
    expect(bossStatus(s, 'guard:cards')).toBe('ready');
    const ev = beat(s, h, 'cards');
    expect(of(ev, 'unlock').map(e => e.feature)).toContain('shop');
    expect(cardsUnlocked(s)).toBe(true);
    expect(s.cards.stock.starter).toBe(1);
    expect(packsStored(s)).toBe(1);
    const r = openPack(s, 'starter')!;
    expect(r.cards.map(c => c.id)).toEqual(CARDS.starter.cards);
    expect(deckSlots(s)).toBe(3);
    expect(openPack(s, 'starter')).toBeNull();
  });
  it('Mossy Burrow åbner Dungeons og Abilities med Power Strike, og giver Scrolls og en Booster Pack', () => {
    const { s, h } = strong();
    take(s, 'glade', 'hollow', 'mouth');
    expect(zdOpen(s, 'burrow')).toBe(false);
    expect(abilitiesUnlocked(s)).toBe(false);
    const ev = beat(s, h, 'burrow');
    expect(of(ev, 'zdOpen').map(e => e.id)).toEqual(['burrow']);
    expect(of(ev, 'unlock').map(e => e.feature)).toEqual(expect.arrayContaining(['dungeons', 'abilities']));
    expect(zdOpen(s, 'burrow')).toBe(true);
    expect(abilitiesUnlocked(s)).toBe(true);
    expect(s.abilities.level.power).toBe(1);
    expect(h.abilities[0]).toBe('power');
    expect(s.abilities.scrolls).toBe(ATLAS.scrolls);
    expect(of(ev, 'pack').length).toBe(1);
    expect(packsStored(s)).toBe(1);
    // Fortune-sættet åbner sammen med Mossy Burrow.
    expect(openSets(s)).toContain('fortune');
  });
  it('The Deep Mine åbner Mining, Hero 2 kommer fra sin egen node, og slots til decket og abilities fra deres', () => {
    const { s, h } = strong();
    // De sene vogtere kræver en helt fra slutningen af World 1.
    h.level = 600;
    for (const n of ATLAS_NODES) if (n.size !== 'landmark') take(s, n.id);
    take(s, 'brute', 'elder', 'wyrm');
    expect(mineOpen(s)).toBe(false);
    beat(s, h, 'mine');
    expect(mineOpen(s)).toBe(true);
    expect(openSets(s)).toContain('mining');
    expect(s.heroes.length).toBe(1);
    const rec = beat(s, h, 'hero2');
    expect(of(rec, 'recruit').length).toBe(1);
    expect(s.heroes.length).toBe(2);
    expect(s.heroes[1]!.target).toBe('glade');
    expect(deckSlots(s)).toBe(3);
    beat(s, h, 'deck4');
    expect(deckSlots(s)).toBe(4);
    beat(s, h, 'deck5');
    expect(deckSlots(s)).toBe(5);
    take(s, 'burrow');
    expect(abilitySlots(h, s)).toBe(1);
    beat(s, h, 'slot2');
    expect(abilitySlots(h, s)).toBe(2);
    beat(s, h, 'slot3');
    expect(abilitySlots(h, s)).toBe(3);
  });
  it('den første Dungeon, der koster en Key, giver en Key med', () => {
    const { s, h } = strong();
    take(s, 'glade', 'wolfrun', 'thicket', 'brute', 'skeletonroad');
    expect(s.zd.keys).toBe(0);
    beat(s, h, 'crypt');
    expect(zdOpen(s, 'crypt')).toBe(true);
    expect(s.zd.keys).toBe(1);
  });
  it('en Landmark-node kan ikke farmes, og dens vogter kan ikke slås to gange', () => {
    const { s, h } = strong();
    take(s, 'glade', 'brook', 'sunny');
    expect(mobOpen(s, 'cards')).toBe(false);
    beat(s, h, 'cards');
    expect(canChallenge(s, h, 'guard:cards')).toBe(false);
    expect(openMobs(s).some(m => m.id === 'cards')).toBe(false);
  });
});

describe('Booster Packs som drops', () => {
  it('packs kan ikke købes for Gold', () => {
    const { s } = strong();
    take(s, 'glade', 'brook', 'sunny', 'cards');
    s.gold = new Decimal(1e9);
    expect(canBuyPack(s, 'standard')).toBe(false);
    expect(buyPack(s, 'standard')).toBeNull();
  });
  it('chancen følger kilden: ingen på en lille node, en chance pr. clear på en Notable, højere i en Dungeon og sikker på en Landmark-node', () => {
    const { s } = strong();
    expect(packChance(s, 'small')).toBe(0);
    expect(packChance(s, 'notable')).toBe(ATLAS.packs.notable);
    expect(packChance(s, 'dungeon')).toBeGreaterThan(packChance(s, 'notable'));
    expect(packChance(s, 'landmark')).toBe(1);
    // Et talent kan hæve chancen (Card Sharp's Table).
    take(s, 'cardsharp');
    expect(packChance(s, 'notable')).toBeCloseTo(ATLAS.packs.notable * 1.15, 6);
  });
  it('før Cards er åben, dropper der kun packs fra Landmark-noder, og de venter på lageret', () => {
    const { s } = strong();
    const was = ATLAS.packs.small;
    ATLAS.packs.small = 1;
    try {
      expect(dropPack(s, 'small')).toBeNull();
      expect(dropPack(s, 'landmark')).not.toBeNull();
      expect(packsStored(s)).toBe(1);
      expect(canOpenPack(s, 'standard') || canOpenPack(s, 'offense') || canOpenPack(s, 'survival')).toBe(false);
      take(s, 'cards');
      expect(dropPack(s, 'small')).not.toBeNull();
    } finally { ATLAS.packs.small = was; }
  });
  it('en pack er en Standard Pack tre ud af fire gange og ellers en Focused Pack fra et åbent sæt', () => {
    const { s } = strong(7);
    take(s, 'cards');
    const got: Record<string, number> = {};
    for (let i = 0; i < 4000; i++) { const p = dropPack(s, 'landmark')!; got[p] = (got[p] ?? 0) + 1; }
    expect(got.standard! / 4000).toBeGreaterThan(0.72);
    expect(got.standard! / 4000).toBeLessThan(0.78);
    // Kun Offense og Survival er åbne: Fortune og Mining kan ikke droppe endnu.
    expect(Object.keys(got).sort()).toEqual(['offense', 'standard', 'survival']);
    expect(s.cards.found).toBe(4000);
  });
  it('en pack åbnes fra lageret og giver tre kort, og Starter Pack åbnes først', () => {
    const { s } = strong();
    take(s, 'cards');
    stockPack(s, 'starter');
    stockPack(s, 'standard', 2);
    expect(canOpenPack(s, 'standard')).toBe(false);
    expect(openPack(s, 'starter')!.cards.length).toBe(3);
    const r = openPack(s, 'standard')!;
    expect(r.cards.length).toBe(CARDS.size);
    expect(r.price).toBe(0);
    expect(s.cards.stock.standard).toBe(1);
    expect(s.cards.packs.standard).toBe(1);
    expect(openPack(s, 'offense')).toBeNull();
  });
  it('et clear på en Notable kan droppe en pack, og chancen følger gauntletens længde', () => {
    const { s, h } = strong();
    take(s, 'glade', 'brook', 'sunny', 'cards', 'wolfden');
    setTarget(s, h, 'lodge');
    const was = { ...ATLAS.packs };
    // En gauntlet på 10 har halv chance pr. clear: med dobbelt chance er den sikker.
    ATLAS.packs.notable = RUNS.len / runLen('lodge');
    try {
      const ev = until(s, e => e.filter(x => x.t === 'clear').length >= 3);
      expect(of(ev, 'pack').length).toBe(3);
      expect(of(ev, 'pack')[0]).toMatchObject({ from: 'notable', hero: h.id });
      expect(packsStored(s)).toBe(3);
    } finally { Object.assign(ATLAS.packs, was); }
  });
});

describe('resten af spillet', () => {
  it('Fast Track lader højst en gauntlet starte 40 % inde, og en lille node har intet run at springe ind i', () => {
    const { s } = strong();
    take(s, 'glade', 'fasttrack');
    s.runs.clears.lodge = 1;
    s.runs.clears.smith = 1;
    expect(runStart(s, 'lodge')).toBe(2);
    s.atlas.rank.fasttrack = 3;
    s.atlas.rev++;
    expect(runStart(s, 'lodge')).toBe(Math.round(runLen('lodge') * ATLAS.fast));
    expect(runStart(s, 'smith')).toBe(6);
    // En node, der ikke er klaret, starter altid på 1.
    expect(runStart(s, 'gilded')).toBe(1);
  });
  it('en kopi af tilstanden har kortet og lageret med', () => {
    const { s } = strong();
    take(s, 'glade', 'brook');
    s.atlas.rank.glade = 3;
    s.atlas.spent = 72;
    stockPack(s, 'standard', 2);
    const c = cloneState(s);
    expect(c.atlas.rank).toEqual({ glade: 3, brook: 1 });
    expect(c.atlas.spent).toBe(72);
    expect(c.cards.stock.standard).toBe(2);
    expect(c.cards.found).toBe(2);
    expect(talentFx(c).dmg).toBeCloseTo(0.09, 6);
  });
});

// Version 84 (Jacobs grønne lys 4. dec. 2026): rute-køen, en blødere Slime Glade, Notables som farm-noder og gemmets version 19.
describe('version 84: Slime Glade og Notables', () => {
  it('et niveau af små noder har samme styrke, og det næste niveau er et tydeligt trin op', () => {
    const small = ATLAS_NODES.filter(n => n.size === 'small' && n.id !== ATLAS.start);
    const tiers = [...new Set(small.map(n => n.at))].sort((a, b) => a - b);
    // 41 noder i 13 niveauer: de fleste niveauer har tre eller fire noder.
    expect(tiers.length).toBeLessThanOrEqual(14);
    expect(small.filter(n => small.filter(x => x.at === n.at).length >= 2).length).toBeGreaterThanOrEqual(small.length - 2);
    const plain = (at: number) => small.filter(n => n.at === at && !Object.keys(n.props).length).map(n => mobDef(n.id).power);
    for (const at of tiers) for (const p of plain(at)) expect(p).toBeCloseTo(plain(at)[0]!, 6);
    // Uden egenskaber stiger styrken fra niveau til niveau.
    const steps = tiers.map(at => plain(at)[0]).filter((x): x is number => x !== undefined);
    for (let i = 1; i < steps.length; i++) expect(steps[i]!, 'niveau ' + i).toBeGreaterThan(steps[i - 1]!);
    expect(steps[1]! - steps[0]!).toBeGreaterThan(0.5);
  });
  it('ingen node har sin egen stige eller et XP-tillæg længere, heller ikke Slime Glade', () => {
    for (const n of ATLAS_NODES) if (n.size !== 'landmark') { expect(mobDef(n.id).per, n.id).toBeUndefined(); expect(mobDef(n.id).boost, n.id).toBeUndefined(); }
  });
  it('Keys og Booster Packs dropper kun på Notables: chancen pr. clear følger længden og Notablens tillæg', () => {
    const { s } = strong();
    take(s, 'glade', 'brook', 'sunny', 'cards', 'skeletonroad', 'crypt');
    expect(packChance(s, 'notable')).toBeGreaterThan(0);
    expect(packChance(s, 'small')).toBe(0);
    expect(ATLAS.notable.key).toBeGreaterThan(1);
    const full = RUNS.clear.key * ATLAS.notable.key;
    expect(clearKeyChance(s, 'smith')).toBeCloseTo(full, 9);
    expect(clearKeyChance(s, 'lodge')).toBeCloseTo(full * (runLen('lodge') / RUNS.len), 9);
    for (const n of ATLAS_NODES) if (n.size === 'small') expect(clearKeyChance(s, n.id), n.id).toBe(0);
  });
});

describe('version 84: rute-køen', () => {
  it('køen har plads til tre noder, og kun til noder, helten kan nå: åbne noder og naboer til det, der står foran i køen', () => {
    const { s, h } = strong();
    take(s, 'glade');
    expect(ATLAS.queue).toBe(3);
    // Erobret, heltens egen node, et Landmark og en node langt ude kan ikke lægges i kø.
    expect(canQueue(s, h, 'glade')).toBe(false);
    expect(canQueue(s, h, 'cards')).toBe(false);
    expect(canQueue(s, h, 'warden')).toBe(false);
    expect(canQueue(s, h, 'wolfden')).toBe(false);
    expect(queueNode(s, h, 'wolfden')).toBe(false);
    // Glen er åben (nabo til Slime Glade). Wolf Den ligger i tågen bag Glen og kan først lægges i kø efter den.
    expect(queueNode(s, h, 'glen')).toBe(true);
    expect(queueNode(s, h, 'glen')).toBe(false);
    expect(queueNode(s, h, 'wolfden')).toBe(true);
    expect(queueNode(s, h, 'lodge')).toBe(true);
    expect(h.queue).toEqual(['glen', 'wolfden', 'lodge']);
    // Køen er fuld.
    expect(canQueue(s, h, 'brook')).toBe(false);
  });
  it('en node, der tages ud, tager dem med, som kun kunne nås gennem den', () => {
    const { s, h } = strong();
    take(s, 'glade');
    queueNode(s, h, 'glen'); queueNode(s, h, 'wolfden'); queueNode(s, h, 'brook');
    expect(unqueueNode(s, h, 'glen')).toBe(true);
    // Wolf Den kunne kun nås gennem Glen. Mossy Brook er åben og bliver stående.
    expect(h.queue).toEqual(['brook']);
    expect(unqueueNode(s, h, 'glen')).toBe(false);
  });
  it('helten går selv videre til den næste node i køen, når noden er erobret, og køen er tom, når ruten er gået', () => {
    const { s, h } = strong();
    queueNode(s, h, 'glen');
    queueNode(s, h, 'wolfden');
    const ev = until(s, e => of(e, 'route').length >= 2, 900);
    const route = of(ev, 'route');
    expect(route.map(r => r.node)).toEqual(['glen', 'wolfden']);
    expect(route.map(r => r.left)).toEqual([1, 0]);
    expect(conquered(s, 'glade')).toBe(true);
    expect(conquered(s, 'glen')).toBe(true);
    expect(h.target).toBe('wolfden');
    expect(h.queue).toEqual([]);
    // På den sidste node bliver helten stående og farmer.
    until(s, e => of(e, 'clear').length >= 2, 600);
    expect(h.target).toBe('wolfden');
  });
  it('en node, en anden helt har erobret imens, springes over, og en node, der ikke kan angribes, standser ikke helten', () => {
    const { s, h } = strong();
    take(s, 'glade');
    queueNode(s, h, 'glen'); queueNode(s, h, 'brook');
    take(s, 'glen');
    expect(advanceQueue(s, h)).toBe('brook');
    expect(h.target).toBe('brook');
    expect(h.queue).toEqual([]);
    expect(advanceQueue(s, h)).toBeNull();
  });
  it('Send fra spilleren rydder køen, og køen kan også ryddes for sig', () => {
    const { s, h } = strong();
    take(s, 'glade');
    queueNode(s, h, 'glen'); queueNode(s, h, 'brook');
    expect(setTarget(s, h, 'hollow')).toBe(true);
    expect(h.queue).toEqual([]);
    queueNode(s, h, 'glen');
    clearQueue(h);
    expect(h.queue).toEqual([]);
  });
  it('køen går videre, mens man er væk, og rapporten viser noderne, skiftene og de packs, der blev fundet', () => {
    const { s, h } = strong();
    take(s, 'glade', 'brook', 'sunny', 'cards');
    queueNode(s, h, 'glen'); queueNode(s, h, 'wolfden'); queueNode(s, h, 'lodge');
    const r = offlineProgress(s, 3600);
    expect(r.atlas.conquered).toEqual(expect.arrayContaining(['glen', 'wolfden', 'lodge']));
    expect(r.atlas.route).toEqual([{ hero: h.id, moved: 3, left: 0 }]);
    expect(h.target).toBe('lodge');
    expect(r.atlas.found).toBe(r.atlas.packs.reduce((n, p) => n + p.n, 0));
    expect(packsStored(s)).toBeGreaterThanOrEqual(r.atlas.found);
  });
});

describe('version 84: gemmets version 19', () => {
  it('kortet, køen og lageret af packs gemmes og læses igen', () => {
    expect(SAVE_VERSION).toBe(20);
    const { s, h } = strong();
    take(s, 'glade', 'brook', 'sunny', 'cards');
    upgradeOnce(s, 'glade');
    setTarget(s, h, 'brook');
    queueNode(s, h, 'glen'); queueNode(s, h, 'wolfden');
    stockPack(s, 'standard', 2);
    const back = fromSave(JSON.parse(JSON.stringify(toSave(s, 1000))))!.state, bh = back.heroes[0]!;
    expect(back.atlas.rank).toEqual(s.atlas.rank);
    expect(nodeRank(back, 'glade')).toBe(2);
    expect(bh.target).toBe('brook');
    expect(bh.queue).toEqual(['glen', 'wolfden']);
    expect(back.cards.stock.standard).toBe(2);
  });
  it('en node i køen, som ikke findes eller er et Landmark, falder væk ved indlæsning', () => {
    const { s, h } = strong();
    take(s, 'glade');
    queueNode(s, h, 'glen');
    const file = JSON.parse(JSON.stringify(toSave(s, 1000)));
    file.state.heroes[0].queue = ['glen', 'nowhere', 'cards', 'glen'];
    expect(fromSave(file)!.state.heroes[0]!.queue).toEqual(['glen']);
  });
  it('et gem fra version 18 regnes om, så intet lukker igen: det, gemmet har åbnet, er erobret på kortet', () => {
    const { s } = strong();
    const file = JSON.parse(JSON.stringify(toSave(s, 1000)));
    // Et gem fra version 75 til 83: Slime og Wolf klaret 20/20, Mossy Burrow vundet, Meadow Brute slået, og helten står på Spider.
    file.v = 18;
    delete file.state.atlas;
    file.state.runs = { best: { slime: 20, wolf: 20, boar: 20 }, clears: { slime: 4, wolf: 2, boar: 1 }, total: 7 };
    file.state.defeated = ['meadow-boss'];
    file.state.zd = { ...(file.state.zd ?? {}), wins: { burrow: 1 } };
    file.state.mine = { ...(file.state.mine ?? {}), open: true };
    file.state.heroes[0].target = 'spider';
    delete file.state.heroes[0].queue;
    const back = fromSave(file)!.state, bh = back.heroes[0]!;
    // Hele bånd 1 er erobret, og Landmarks' vogtere er slået.
    for (const n of ATLAS_NODES.filter(x => x.band === 1)) expect(conquered(back, n.id), n.id).toBe(true);
    for (const id of ['mine', 'crypt', 'deck4']) expect(conquered(back, id), id).toBe(true);
    expect(conquered(back, 'hero2')).toBe(false);
    expect(conquered(back, 'elder')).toBe(false);
    // Det, gemmet havde åbnet, er stadig åbent.
    expect(cardsUnlocked(back)).toBe(true);
    expect(abilitiesUnlocked(back)).toBe(true);
    expect(mineOpen(back)).toBe(true);
    expect(masteryUnlocked(back)).toBe(true);
    expect(zdOpen(back, 'burrow')).toBe(true);
    expect(zdOpen(back, 'crypt')).toBe(true);
    expect(deckSlots(back)).toBe(4);
    // Helten står på en node, gemmet har erobret, i det bånd, der svarer til dens gamle zone, og køen er tom.
    expect(atlasNode(bh.target).size).toBe('small');
    expect(conquered(back, bh.target)).toBe(true);
    expect(atlasNode(bh.target).band).toBe(2);
    expect(bh.queue).toEqual([]);
    // Starter Pack var aldrig købt, så den ligger på lageret.
    expect(back.cards.stock.starter).toBe(1);
    // Fronten er åben: der er noget at angribe.
    expect(atlasFrontier(back).length).toBeGreaterThan(0);
  });
  it('et helt nyt gem fra version 18 starter på Slime Glade uden noget erobret', () => {
    const { s } = strong();
    const file = JSON.parse(JSON.stringify(toSave(newGame(3), 1000)));
    file.v = 18;
    delete file.state.atlas;
    file.state.heroes[0].target = 'slime';
    const back = fromSave(file)!.state;
    expect(atlasConquered(back)).toBe(0);
    expect(back.heroes[0]!.target).toBe(ATLAS.start);
    expect(s.heroes[0]!.target).toBe(ATLAS.start);
  });
});

/** Køber ét trin på en node med Gold nok på hånden. */
function upgradeOnce(s: GameState, id: string): void {
  s.gold = new Decimal(nodeCost(s, id));
  expect(upgradeNode(s, id)).toBe(true);
}

describe('version 85: ægte Mob Level', () => {
  const mobs = ATLAS_NODES.filter(n => n.size !== 'landmark');
  it('startnoden er Lv 1, en lille node har ét level, og en Notable spænder over gauntletens levels', () => {
    expect(mobLevel(ATLAS.start)).toBe(1);
    expect(mobLevels(ATLAS.start, runLen(ATLAS.start))).toEqual([1, 1]);
    expect(mobLevels('brook', runLen('brook'))).toEqual([mobLevel('brook'), mobLevel('brook')]);
    expect(mobLevel('gilded', 3)).toBe(mobLevel('gilded') + 2);
    expect(mobLevels('gilded', runLen('gilded'))[1] - mobLevels('gilded', runLen('gilded'))[0]).toBe(runLevel(runLen('gilded')) - 1);
    expect(mobLevels('smith', runLen('smith'))[1] - mobLevels('smith', runLen('smith'))[0]).toBe(runLevel(RUNS.len) - 1);
  });
  it('to mobs med samme level har samme liv og slag, og et højere level er altid stærkere', () => {
    for (const a of mobs) for (const b of mobs) {
      if (a.id >= b.id) continue;
      const la = mobLevel(a.id), lb = mobLevel(b.id), ha = mobDef(a.id).hp, hb = mobDef(b.id).hp;
      // Samme level: højst ét levels forskel i liv (afrundingen), altså under RUNS.hp.
      if (la === lb) expect(Math.max(ha, hb) / Math.min(ha, hb), `${a.id} og ${b.id}`).toBeLessThan(RUNS.hp + 1e-9);
      if (la > lb) expect(ha, `${a.id} over ${b.id}`).toBeGreaterThan(hb);
      if (la > lb + 1) expect(atlasPower(a), `${a.id} over ${b.id}`).toBeGreaterThan(atlasPower(b));
    }
  });
  it('ét trin i power er ca. seks levels, og level følger power', () => {
    expect(levelStep()).toBeGreaterThan(5.5);
    expect(levelStep()).toBeLessThan(6.5);
    expect(powerLevel(0)).toBe(1);
    expect(powerLevel(-3)).toBe(1);
    expect(powerLevel(2)).toBe(Math.round(1 + 2 * levelStep()));
    for (const n of mobs) expect(mobLevel(n.id), n.id).toBe(powerLevel(atlasPower(n)));
  });
  it('en vogter og en boss står over en mob med samme power, og The Warden er kortets højeste level', () => {
    const marks = ATLAS_NODES.filter(n => n.size === 'landmark');
    for (const n of marks) expect(bossLevel(bossDef(atlasBossId(n))), n.id).toBeGreaterThan(powerLevel(bossDef(atlasBossId(n)).power) + 5);
    const top = Math.max(...mobs.map(n => mobLevels(n.id, runLen(n.id))[1]));
    expect(bossLevel(bossDef('warden-1'))).toBeGreaterThan(top);
  });
});

describe('version 85: rute-køens sikkerhedsline', () => {
  /** En helt, der klarer Slime Glade let, men falder med det samme på Spider Nook og Burrow Mouth. */
  function weak(seed = 3): { s: GameState; h: Hero } {
    const s = newGame(seed), h = s.heroes[0]!;
    h.level = 8;
    s.gear.weapon.best = 2;
    s.gear.armor.best = 2;
    take(s, 'glade', 'hollow', 'bramble');
    return { s, h };
  }
  it('routeFail tæller fald i træk uden en ny Best, og en ny Best nulstiller tælleren', () => {
    const { s, h } = weak();
    h.target = 'nook';
    h.route = { node: 'nook', from: 'glade', fails: 0, best: 0 };
    for (let i = 0; i < ATLAS.retreat - 1; i++) expect(routeFail(s, h)).toBeNull();
    expect(h.route?.fails).toBe(ATLAS.retreat - 1);
    s.runs.best.nook = 3;
    expect(routeFail(s, h)).toBeNull();
    expect(h.route).toEqual({ node: 'nook', from: 'glade', fails: 0, best: 3 });
    for (let i = 0; i < ATLAS.retreat - 1; i++) expect(routeFail(s, h)).toBeNull();
    expect(routeFail(s, h)).toEqual({ node: 'nook', to: 'glade' });
    expect(h.target).toBe('glade');
    expect(h.route).toBeNull();
    expect(s.atlas.retreats).toEqual([{ hero: h.id, node: 'nook', to: 'glade', cut: 0 }]);
  });
  it('uden en rute sker der intet, og en node, der er erobret imens, slipper linen', () => {
    const { s, h } = weak();
    expect(routeFail(s, h)).toBeNull();
    h.target = 'nook';
    h.route = { node: 'nook', from: 'glade', fails: 4, best: 0 };
    take(s, 'nook');
    expect(routeFail(s, h)).toBeNull();
    expect(h.route).toBeNull();
    expect(h.target).toBe('nook');
  });
  it('helten går tilbage efter fem fald på en node fra køen, og den del af køen, der lå bag noden, ryddes', () => {
    const { s, h } = weak();
    // Gilded Hollow kan kun nås gennem Spider Nook. Burrow Mouth kan angribes for sig (den rører en erobret node).
    expect(queueNode(s, h, 'nook')).toBe(true);
    expect(queueNode(s, h, 'gilded')).toBe(true);
    expect(queueNode(s, h, 'mouth')).toBe(true);
    const ev = until(s, e => of(e, 'retreat').length >= 1, 1500);
    const at = ev.findIndex(e => e.t === 'route'), back = of(ev, 'retreat')[0]!;
    expect(of(ev, 'route')[0]).toMatchObject({ node: 'nook' });
    expect(back).toMatchObject({ hero: h.id, node: 'nook', to: 'glade' });
    expect(ev.slice(at).filter(e => e.t === 'death').length).toBeGreaterThanOrEqual(ATLAS.retreat);
    expect(h.target).toBe('glade');
    expect(h.queue).toEqual(['mouth']);
    expect(h.route).toBeNull();
    expect(conquered(s, 'nook')).toBe(false);
    // Helten farmer videre: efter det næste kill på Slime Glade går den til den næste node i køen.
    const more = until(s, e => of(e, 'route').length >= 1, 600);
    expect(of(more, 'kill').length).toBeGreaterThanOrEqual(1);
    expect(h.target).toBe('mouth');
  });
  it('en helt, spilleren selv har sendt, bliver ved med at prøve', () => {
    const { s, h } = weak();
    expect(setTarget(s, h, 'nook')).toBe(true);
    expect(h.route).toBeNull();
    const ev = until(s, e => of(e, 'death').length >= ATLAS.retreat + 3, 1500);
    expect(of(ev, 'retreat')).toEqual([]);
    expect(h.target).toBe('nook');
  });
  it('Send fra spilleren slipper linen, og linen gemmes og læses igen', () => {
    const { s, h } = weak();
    queueNode(s, h, 'nook');
    until(s, e => of(e, 'route').length >= 1, 600);
    expect(h.route).toMatchObject({ node: 'nook', from: 'glade' });
    const copy = fromSave(toSave(s, 0))!.state;
    expect(copy.heroes[0]!.route).toEqual(h.route);
    expect(cloneState(s).heroes[0]!.route).toEqual(h.route);
    expect(setTarget(s, h, 'glade')).toBe(true);
    expect(h.route).toBeNull();
  });
  it('mens man er væk, spildes tiden ikke på en for hård node, og rapporten siger, at helten gik tilbage', () => {
    const { s, h } = weak();
    queueNode(s, h, 'nook'); queueNode(s, h, 'gilded');
    const kills = s.lifetime.kills;
    const r = offlineProgress(s, 3600);
    expect(r.atlas.retreats).toEqual([{ hero: h.id, node: 'nook', to: 'glade' }]);
    // Skiftet til Spider Nook tæller, og Gilded Hollow, der røg ud af køen, gør ikke.
    expect(r.atlas.route).toEqual([{ hero: h.id, moved: 1, left: 0 }]);
    expect(h.target).toBe('glade');
    expect(h.queue).toEqual([]);
    // Resten af timen farmer helten Slime Glade.
    expect(s.lifetime.kills - kills).toBeGreaterThan(300);
  });
});

describe('version 87: killXp er den XP, et kill giver', () => {
  it('killXp rammer hvert kills XP gennem en gauntlet, og XP stiger med mobbens level', () => {
    const { s, h } = strong(5);
    take(s, 'glade', 'wolfden');
    expect(setTarget(s, h, 'lodge')).toBe(true);
    const kills = of(until(s, e => of(e, 'kill').length >= 6, 600), 'kill');
    expect(kills.length).toBeGreaterThanOrEqual(6);
    for (const k of kills) expect(k.xp, `trin ${k.step}`).toBe(killXp(s, h, 'lodge', k.lv));
    const last = runLevel(runLen('lodge'), 'lodge');
    expect(killXp(s, h, 'lodge', last)).toBeGreaterThan(killXp(s, h, 'lodge', 1));
  });
  it('en lille node giver ét tal pr. kill, før og efter erobringen', () => {
    const s = newGame(1), h = s.heroes[0]!;
    const before = killXp(s, h, ATLAS.start, 1);
    const first = of(until(s, e => of(e, 'kill').length >= 1, 60), 'kill')[0]!;
    expect(first.xp).toBe(before);
    expect(conquered(s, ATLAS.start)).toBe(true);
    expect(killXp(s, h, ATLAS.start, 1)).toBe(before);
    // De små noders XP har deres egen faktor oven i mobbens.
    expect(mobDef('brook').xp).toBeGreaterThan(0);
    expect(ATLAS.idle.xp).toBeGreaterThanOrEqual(1);
  });
});

describe('version 89: abilities åbner gennem de fire Dungeons', () => {
  it('Mossy Burrow åbner tre abilities og hver af de næste Dungeons to, og listen står efter ring', () => {
    expect(abilitiesOf('burrow').map(a => a.id)).toEqual(['power', 'flurry', 'wind']);
    expect(abilitiesOf('crypt').map(a => a.id)).toEqual(['bash', 'skin']);
    expect(abilitiesOf('grove').map(a => a.id).sort()).toEqual(['lust', 'plunder']);
    expect(abilitiesOf('vault').map(a => a.id).sort()).toEqual(['execute', 'rush']);
    for (const a of ABILITIES) expect(ATLAS_NODES.some(n => n.opens === abilityGate(a.id)), a.id).toBe(true);
    expect([zdRing('burrow'), zdRing('crypt'), zdRing('grove'), zdRing('vault')]).toEqual([1, 2, 3, 4]);
    const rings = abilityList().map(a => zdRing(abilityGate(a.id)!));
    expect(rings).toEqual([...rings].sort((x, y) => x - y));
    expect(abilityList()).toHaveLength(ABILITIES.length);
  });
  it('en ability kan først købes, når dens Dungeon er åbnet på kortet', () => {
    const s = newGame(1);
    take(s, 'burrow');
    s.abilities.scrolls = 5000;
    expect(abilitiesUnlocked(s)).toBe(true);
    expect(abilityOpen(s, 'flurry')).toBe(true);
    expect(abilityCost(s, 'flurry')).toBe(10);
    for (const id of ['bash', 'skin', 'lust', 'plunder', 'execute', 'rush'] as const) {
      expect(abilityOpen(s, id), id).toBe(false);
      expect(abilityCost(s, id), id).toBe(Infinity);
      expect(canUpgradeAbility(s, id), id).toBe(false);
      expect(upgradeAbility(s, id), id).toBe(false);
    }
    take(s, 'crypt');
    expect(abilityCost(s, 'bash')).toBe(50);
    expect(upgradeAbility(s, 'bash')).toBe(true);
    expect(s.abilities.level.bash).toBe(1);
    expect(abilityOpen(s, 'lust')).toBe(false);
    take(s, 'grove', 'vault');
    for (const a of ABILITIES) expect(abilityOpen(s, a.id), a.id).toBe(true);
  });
  it('en ability, der er købt i forvejen, bliver: den kan løftes og sættes i et slot, selv om dens Dungeon ikke er åbnet', () => {
    const s = newGame(1), h = s.heroes[0]!;
    take(s, 'burrow');
    s.abilities.scrolls = 5000;
    s.abilities.level.execute = 3;
    expect(abilityOpen(s, 'execute')).toBe(true);
    expect(Number.isFinite(abilityCost(s, 'execute'))).toBe(true);
    expect(upgradeAbility(s, 'execute')).toBe(true);
    expect(s.abilities.level.execute).toBe(4);
    expect(equipAbility(s, h, 0, 'execute')).toBe(true);
    expect(h.abilities[0]).toBe('execute');
  });
  it('en fuld samling giver flere Keys i Dungeonens egen ring', () => {
    expect(keyDungeon('glade', 'meadow')).toBeUndefined();
    expect(keyDungeon('spiderhollow', 'forest')?.id).toBe('crypt');
    expect(keyDungeon('lode', 'caves')?.id).toBe('crypt');
    expect(keyDungeon('batroost', 'caves')?.id).toBe('grove');
    expect(keyDungeon('vaultapproach', 'caves')?.id).toBe('vault');
  });
});

// Version 92 (Jacobs plan 7. dec. 2026): Hero Level uden skill points, og fire slags noder med hvert sit job.
describe('version 92: Hero Level uden skill points', () => {
  it('der er ingen points at sætte, og heltens level giver en fast bonus til Damage og Health', () => {
    const s = newGame(1), h = s.heroes[0]!;
    expect(autoLevels()).toBe(true);
    h.level = 30;
    expect(pointsFree(h)).toBe(0);
    expect(pointsToPlace(h)).toBe(0);
    expect(starsFree(h)).toBe(0);
    expect(addPoint(h, 'might')).toBe(0);
    const lb = levelBonus(30);
    expect(lb.dmg).toBeCloseTo(levelMult(30) * (1 + ATLAS.level.dmg * 29), 9);
    expect(lb.hp).toBeCloseTo(levelMult(30) * (1 + ATLAS.level.hp * 29), 9);
    expect(levelBonus(1)).toEqual({ dmg: 1, hp: 1 });
    const one = newGame(1), base = heroStats(one, one.heroes[0]!);
    const hs = heroStats(s, h);
    expect(hs.damage).toBeCloseTo(base.damage * lb.dmg, 6);
    expect(hs.maxHp).toBeCloseTo(base.maxHp * lb.hp, 6);
    // Points, et gammelt gem har sat, tæller ikke længere.
    h.build.points.might = 20;
    expect(heroStats(s, h).damage).toBeCloseTo(hs.damage, 6);
  });
  it('hvert level gør helten stærkere end det forrige, og bonussen falder væk, når Atlas slukkes', () => {
    for (let lv = 2; lv <= 120; lv++) {
      expect(levelBonus(lv).dmg).toBeGreaterThan(levelBonus(lv - 1).dmg);
      expect(levelBonus(lv).hp).toBeGreaterThan(levelBonus(lv - 1).hp);
    }
    setAtlas(false);
    expect(autoLevels()).toBe(false);
    expect(levelBonus(30)).toEqual({ dmg: levelMult(30), hp: levelMult(30) });
    const s = newGame(1), h = s.heroes[0]!;
    h.level = 5;
    expect(pointsFree(h)).toBe(4);
    expect(addPoint(h, 'might')).toBe(1);
    setAtlas(true);
  });
  it('et gem fra version 19 beholder sit level, mister sine points og får sine runs regnet om', () => {
    const { s, h } = strong();
    h.level = 42;
    h.xp = 123;
    take(s, 'glade', 'brook', 'wolfden', 'lodge');
    s.runs.best = { glade: 10, brook: 10, hollow: 6, lodge: 20, gilded: 14, smith: 7 };
    s.runs.clears = { glade: 12, brook: 3, lodge: 2 };
    const file = JSON.parse(JSON.stringify(toSave(s, 1000)));
    file.v = 19;
    file.state.heroes[0].build = { order: ['might', 'might', 'vigor'], last: ['might'], queue: ['haste'], repeat: true };
    const back = fromSave(file)!.state, bh = back.heroes[0]!;
    expect(bh.level).toBe(42);
    expect(bh.xp).toBe(123);
    expect(bh.build.order).toEqual([]);
    expect(bh.build.repeat).toBe(false);
    expect(heroStats(back, bh).damage).toBeCloseTo(heroStats(s, h).damage, 6);
    // Det, der er erobret, er stadig erobret, og de små noders gamle trin er væk.
    expect(back.atlas.rank).toEqual(s.atlas.rank);
    expect(back.runs.best.glade).toBeUndefined();
    expect(back.runs.best.hollow).toBeUndefined();
    expect(back.runs.clears.brook).toBeUndefined();
    // En erobret Notable står på sin nye længde, og et run, der var længere inde end den nye gauntlet, står lige før mål.
    expect(back.runs.best.lodge).toBe(runLen('lodge'));
    expect(back.runs.clears.lodge).toBe(2);
    expect(back.runs.best.gilded).toBe(runLen('gilded') - 1);
    expect(back.runs.best.smith).toBe(7);
    expect(conquered(back, 'gilded')).toBe(false);
  });
});

describe('version 92: små noder som idle-spots', () => {
  it('en erobring heler helten helt, så rute-køen kan rydde et niveau i ét stræk', () => {
    const { s, h } = strong();
    take(s, 'glade');
    expect(queueNode(s, h, 'brook')).toBe(true);
    expect(queueNode(s, h, 'wolfrun')).toBe(true);
    expect(queueNode(s, h, 'hollow')).toBe(true);
    const ev = until(s, e => of(e, 'conquer').length >= 3, 120);
    expect(of(ev, 'conquer').map(c => c.node)).toEqual(['brook', 'wolfrun', 'hollow']);
    // Ét kill på Slime Glade, og så ét kill pr. node i køen.
    expect(of(ev, 'kill').map(k => k.mob)).toEqual(['glade', 'brook', 'wolfrun', 'hollow']);
    expect(of(ev, 'death')).toEqual([]);
    expect(h.target).toBe('hollow');
    expect(h.queue).toEqual([]);
    expect(h.fight.hp).toBeCloseTo(heroStats(s, h).maxHp, 6);
  });
  it('skønnet over en lille node er en omgang kampe: liv efter den første, og hvor mange kills helten holder til', () => {
    const { s, h } = strong();
    take(s, 'glade');
    const easy = runEstimate(s, h, 'glade');
    expect(easy.clears).toBe(true);
    expect(easy.fallsAt).toBe(0);
    expect(easy.left).toBeGreaterThan(0.9);
    expect(easy.kills).toBeGreaterThan(10);
    expect(easy.xp).toBeCloseTo(easy.kills * killXp(s, h, 'glade', 1), 6);
    // En node, helten ikke kan fælde én gang, kan den hverken erobre eller farme.
    const weak = newGame(2), wh = weak.heroes[0]!;
    take(weak, 'glade', 'brook', 'sunny');
    const hard = runEstimate(weak, wh, 'thicket');
    expect(hard.clears).toBe(false);
    expect(hard.kills).toBe(0);
    expect(hard.left).toBeLessThan(0);
  });
  it('falder helten på en lille node, er der intet trin, og sikkerhedslinen tæller faldene', () => {
    const s = newGame(4), h = s.heroes[0]!;
    take(s, 'glade', 'brook', 'sunny');
    h.target = 'glade';
    expect(queueNode(s, h, 'thicket')).toBe(true);
    const ev = until(s, e => of(e, 'retreat').length >= 1, 900);
    expect(of(ev, 'route')[0]).toMatchObject({ node: 'thicket' });
    const deaths = of(ev, 'death');
    expect(deaths.length).toBeGreaterThanOrEqual(ATLAS.retreat);
    expect(deaths.every(d => d.step === undefined)).toBe(true);
    expect(of(ev, 'retreat')[0]).toMatchObject({ hero: h.id, node: 'thicket', to: 'glade' });
    expect(conquered(s, 'thicket')).toBe(false);
    expect(h.target).toBe('glade');
  });
});

describe('version 93: Mastery følger ringene', () => {
  it('en mob står i den ring, dens figur først ses i: Spider i Ring 1, Golem i Ring 2', () => {
    const zone = (id: string) => masteryZone(masteryDef('mob:' + id));
    expect(['slime', 'wolf', 'boar', 'spider'].map(zone)).toEqual(['meadow', 'meadow', 'meadow', 'meadow']);
    expect(['bear', 'treant', 'golem'].map(zone)).toEqual(['forest', 'forest', 'forest']);
    expect(['bat', 'wraith'].map(zone)).toEqual(['caves', 'caves']);
    expect(setMobs(masteryDef('set:meadow')).map(m => m.id)).toEqual(['slime', 'wolf', 'boar', 'spider']);
    expect(setMobs(masteryDef('set:forest')).map(m => m.id)).toEqual(['bear', 'treant', 'golem']);
    expect(setMobs(masteryDef('set:caves')).map(m => m.id)).toEqual(['bat', 'wraith']);
    // Alle ni mobs står i præcis én ring.
    expect(['meadow', 'forest', 'caves'].flatMap(z => setMobs(masteryDef('set:' + z))).length).toBe(MOBS.length);
    // Uden Atlas står mobben i sin egen zone.
    setAtlas(false);
    expect(zone('spider')).toBe('forest');
    expect(setMobs(masteryDef('set:meadow')).map(m => m.id)).toEqual(['slime', 'wolf', 'boar']);
  });
  it('en mob viser sig i Mastery, når en node med den kan angribes, eller den første er fældet', () => {
    const s = newGame(1), see = (id: string) => masteryVisible(s, masteryDef(id));
    expect(see('mob:slime')).toBe(true);
    expect(see('mob:wolf')).toBe(false);
    expect(see('mob:spider')).toBe(false);
    take(s, 'glade');
    expect(see('mob:wolf')).toBe(true);
    expect(see('mob:boar')).toBe(false);
    // Spider Nook ligger i Ring 1 bag Dewy Hollow og Bramble Path: den ses, længe før Meadow Brute er faldet.
    take(s, 'hollow', 'bramble');
    expect(nodeOpen(s, 'nook')).toBe(true);
    expect(see('mob:spider')).toBe(true);
    expect(see('set:meadow')).toBe(true);
    expect(see('mob:bear')).toBe(false);
    expect(see('set:forest')).toBe(false);
    s.mastery.kills.bear = 1;
    expect(see('mob:bear')).toBe(true);
    expect(see('set:forest')).toBe(true);
  });
});

describe('version 93: fuldt liv ved en ny node, og direkte fra minen', () => {
  it('en helt, der sendes til en ny node, starter dér med fuldt liv', () => {
    const { s, h } = strong();
    take(s, 'glade', 'brook');
    const max = heroStats(s, h).maxHp;
    h.fight.hp = 1;
    expect(setTarget(s, h, 'brook')).toBe(true);
    expect(h.fight.hp).toBe(max);
    // Samme node igen er ikke et skift.
    h.fight.hp = 1;
    expect(setTarget(s, h, 'brook')).toBe(true);
    expect(h.fight.hp).toBe(1);
  });
  it('rute-køen giver fuldt liv på den næste node, også fra en node, der allerede er erobret', () => {
    const s = newGame(3), h = s.heroes[0]!;
    h.level = 80;
    s.gear.weapon.best = 8;
    take(s, 'glade');
    expect(queueNode(s, h, 'brook')).toBe(true);
    h.fight.hp = 1;
    const ev = until(s, e => of(e, 'route').length >= 1, 60);
    expect(of(ev, 'route')[0]).toMatchObject({ node: 'brook' });
    expect(h.target).toBe('brook');
    expect(of(ev, 'death')).toEqual([]);
    expect(h.fight.hp).toBeCloseTo(heroStats(s, h).maxHp, 6);
  });
  it('en helt, der kaldes tilbage fra minen, har fuldt liv, og den kan sendes direkte til en node', () => {
    const { s, h } = strong();
    take(s, 'glade', 'brook');
    openMine(s);
    const max = heroStats(s, h).maxHp;
    expect(sendToMine(s, h, 1)).toBe(true);
    h.fight.hp = 1;
    expect(leaveMine(s, h)).toBe(true);
    expect(h.fight.mode).toBe('farm');
    expect(h.fight.hp).toBe(max);
    expect(sendToMine(s, h, 1)).toBe(true);
    h.fight.hp = 1;
    expect(setTarget(s, h, 'brook')).toBe(true);
    expect(h.fight.mode).toBe('farm');
    expect(h.mine).toBe(0);
    expect(h.target).toBe('brook');
    expect(h.fight.hp).toBe(max);
  });
  it('en helt, der hakker på årer, går direkte ind i en Dungeon, men ikke midt i et forsøg mod en Mine Boss', () => {
    const { s, h } = strong();
    take(s, 'glade', 'burrow');
    openMine(s);
    expect(zdOpen(s, 'burrow')).toBe(true);
    expect(sendToMine(s, h, 1)).toBe(true);
    expect(canEnterDelve(s, h, 'burrow')).toBe(true);
    expect(enterDelve(s, h, 'burrow')).toBe(true);
    expect(h.fight.mode).toBe('dungeon');
    expect(h.fight.delve).toBe('burrow');
    // Helten går til sin node på kortet bagefter, ikke tilbage i minen.
    expect(h.mine).toBe(0);

    const b = strong(2);
    take(b.s, 'glade', 'burrow');
    openMine(b.s);
    b.s.mine.veins[0] = 1e6;
    expect(challengeMineBoss(b.s, b.h, 1)).toBe(true);
    expect(canEnterDelve(b.s, b.h, 'burrow')).toBe(false);
    expect(enterDelve(b.s, b.h, 'burrow')).toBe(false);
    expect(setTarget(b.s, b.h, 'glade')).toBe(false);
    expect(b.h.fight.mode).toBe('mine');
  });
});
