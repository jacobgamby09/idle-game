import { afterEach, beforeEach, expect, it } from 'vitest';
import {
  ATLAS, ATLAS_NODES, RUNS, Decimal, addHero, advance, canUpgradeNode, clearKeyChance, conquer, conquered, fromSave,
  mobDef, newGame, nodeRank, offlineProgress, onTrail, planTrails, routeFail, runLen, setAtlas,
  setCards, setRuns, setTarget, startTrail, stopTrail, talentFx, toSave, trailUnlocked, upgradeNode,
  type GameEvent,
} from './index';

beforeEach(() => setAtlas(true, 'frontier'));
afterEach(() => { setAtlas(false); setCards(false); setRuns(false); });

function party(...won: string[]) {
  const s = newGame(29), h = s.heroes[0]!;
  h.level = 80;
  s.gear.weapon.best = s.gear.armor.best = 8;
  for (const id of won) conquer(s, id);
  return { s, h };
}

it('gives a permanent bonus once, including on former gauntlets', () => {
  const { s, h } = party('glade', 'brook');
  for (const n of ATLAS_NODES) if (n.size !== 'landmark') expect(runLen(n.id)).toBe(1);
  expect(setTarget(s, h, 'gilded')).toBe(true);
  const events: GameEvent[] = [];
  advance(s, 30, undefined, events);
  expect(events.filter(e => e.t === 'kill').length).toBeGreaterThan(1);
  expect(events.filter(e => e.t === 'conquer')).toHaveLength(1);
  expect(talentFx(s).spoils).toBeCloseTo(.1);
  expect(mobDef('gilded').drop.chance).toBeGreaterThan(0);
  expect(clearKeyChance(s, 'gilded')).toBe(0);
  conquer(s, 'crypt');
  expect(clearKeyChance(s, 'gilded')).toBeGreaterThan(0);
  expect(clearKeyChance(s, 'brook')).toBe(0);
});

it('keeps already purchased bonuses without selling further ranks', () => {
  setAtlas(true);
  const { s } = party('glade');
  s.gold = new Decimal(1e8);
  expect(upgradeNode(s, 'glade')).toBe(true);
  const file = toSave(s, 1000);
  setAtlas(true, 'frontier');
  const back = fromSave(file)!.state;
  expect(nodeRank(back, 'glade')).toBe(2);
  expect(talentFx(back).dmg).toBeCloseTo(.06);
  expect(canUpgradeNode(back, 'glade')).toBe(false);
  expect(upgradeNode(back, 'glade')).toBe(false);
});

it('offers two approaches after three wins and never crosses a guardian', () => {
  const { s, h } = party('glade', 'brook');
  expect(planTrails(s, 'brute')).toEqual([]);
  conquer(s, 'hollow');
  expect(trailUnlocked(s)).toBe(true);
  expect(planTrails(s, 'brute')).toEqual([['sunny', 'thicket'], ['wolfrun', 'thicket']]);
  expect(planTrails(s, 'elder')).toEqual([]);
  expect(startTrail(s, h, 'brute', ['wolfrun', 'thicket', 'brute'])).toBe(false);
  expect(startTrail(s, h, 'brute', ['sunny', 'thicket'])).toBe(true);
  const back = fromSave(toSave(s, 1000))!.state, hero = back.heroes[0]!;
  offlineProgress(back, 120);
  expect(conquered(back, 'sunny')).toBe(true);
  expect(conquered(back, 'thicket')).toBe(true);
  expect(conquered(back, 'brute')).toBe(false);
  expect(hero.target).toBe('thicket');
  expect(onTrail(hero)).toBe(false);
});

it('keeps a long trail across saves and can stop it without moving the hero', () => {
  const { s, h } = party('glade', 'wolfrun', 'thicket', 'brute');
  const path = planTrails(s, 'elder')[0]!;
  expect(path.length).toBeGreaterThan(ATLAS.queue + 1);
  expect(startTrail(s, h, 'elder', path)).toBe(true);
  const back = fromSave(toSave(s, 1000))!.state.heroes[0]!;
  expect(back.queue).toEqual(path.slice(1));
  stopTrail(back);
  expect(onTrail(back)).toBe(false);
  expect(back.target).toBe(path[0]);
});

it('lets two heroes start different trails and stop independently', () => {
  const { s, h } = party('glade', 'brook', 'hollow');
  const second = addHero(s);
  expect(startTrail(s, h, 'brute', ['sunny', 'thicket'])).toBe(true);
  expect(startTrail(s, second, 'burrow', ['bramble'])).toBe(true);
  expect(onTrail(second)).toBe(true);
  stopTrail(h);
  expect(onTrail(second)).toBe(true);
  expect(h.target).toBe('sunny');
  expect(h.queue).toEqual([]);
  expect(second.target).toBe('bramble');
});

it('still awards packs and keys offline and applies Fast Track to the odds', () => {
  const { s, h } = party('glade', 'brook', 'sunny', 'cards', 'crypt');
  const chance = clearKeyChance(s, 'gilded');
  conquer(s, 'fasttrack');
  expect(clearKeyChance(s, 'gilded')).toBeCloseTo(chance * 1.1, 8);
  expect(setTarget(s, h, 'gilded')).toBe(true);
  // Force drops to test the offline reward path independently of lucky rolls.
  const packs = ATLAS.packs.notable, key = RUNS.clear.key;
  try {
    ATLAS.packs.notable = RUNS.len;
    RUNS.clear.key = RUNS.len;
    offlineProgress(s, 30);
  } finally {
    ATLAS.packs.notable = packs;
    RUNS.clear.key = key;
  }
  expect(s.cards.found).toBeGreaterThan(0);
  expect(s.zd.found).toBeGreaterThan(0);
  expect(conquered(s, 'thicket')).toBe(false);
});

it('retreats even on the first step of a trail', () => {
  const { s, h } = party('glade', 'brook', 'hollow');
  expect(startTrail(s, h, 'brute', ['wolfrun', 'thicket'])).toBe(true);
  for (let i = 0; i < ATLAS.retreat; i++) routeFail(s, h);
  expect(h.target).toBe('glade');
  expect(onTrail(h)).toBe(false);
});
