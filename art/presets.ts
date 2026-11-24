// Steder at starte, som mock- og testsiderne deler (art/qol-bud og art/world-bud): spillets tilstand lavet i hånden,
// så en side kan vise spillet midt i World 1 uden at spille sig derhen. Tallene er omtrentlige.
import {
  BOUNTY_CHAIN, Decimal, addPoint, addStar, newGame, syncRecruits, type GameState, type SkillId,
} from '../src/core/index';

const seed = () => Date.now() % 2147483647;

function points(s: GameState, i: number, list: [SkillId, number][]) {
  for (const [id, n] of list) addPoint(s.heroes[i]!, id, n);
  s.heroes[i]!.build.repeat = true;
}

/** Et nyt spil. Det starter i Endless Dungeon, som spillet selv gør. */
export const fresh = (): GameState => newGame(seed());

/** Meadow Brute er slået, og Forest er lige åbnet: to zoner at vælge mellem, og alt det tidlige er låst op. */
export function forest(): GameState {
  const s = newGame(seed()), h = s.heroes[0]!;
  h.level = 18; h.ascensions = 2; h.ascXp = 9000;
  addStar(h, 'might'); addStar(h, 'precision');
  points(s, 0, [['might', 8], ['vigor', 7], ['haste', 2], ['precision', 2]]);
  Object.assign(s.gear.weapon, { best: 3 }); Object.assign(s.gear.armor, { best: 2 }); Object.assign(s.gear.amulet, { best: 2 });
  s.kills = { ...s.kills, slime: 420, wolf: 180, boar: 90 };
  s.mastery.kills = { slime: 420, wolf: 180, boar: 90 };
  s.mastery.bosses = { 'meadow-boss': 1 };
  s.mastery.ascensions = 2;
  s.defeated = { 'meadow-boss': true };
  Object.assign(s.shop, { stride: 3, recovery: 2, rest: 2, bounty: 4, sharpen: 1, toughen: 1 });
  Object.assign(s.bounties, { chain: BOUNTY_CHAIN.length, claimed: 22, marks: 14, earned: 34 });
  Object.assign(s.lifetime, { kills: 690, gold: 6000, drops: 40, maxLevel: 20, levels: 60, bossAttempts: 2 });
  s.gold = new Decimal(900);
  // Rekorden i dungeonen har åbnet Shop, Bounties, Mastery og Ascension.
  s.dungeon = { record: 37, seen: true, attempts: 14, last: 37 };
  s.time = 75 * 60;
  h.target = 'wolf';
  return s;
}

/** Caves er åben, Hero 2 er kommet, og Aric rider Stag: tre zoner og to helte. */
export function caves(): GameState {
  const s = forest(), h = s.heroes[0]!;
  h.level = 36; h.ascensions = 6; h.ascXp = 400000;
  addStar(h, 'might'); addStar(h, 'vigor'); addStar(h, 'ferocity'); addStar(h, 'fortune');
  h.build = newGame().heroes[0]!.build;
  points(s, 0, [['might', 10], ['vigor', 10], ['haste', 5], ['precision', 4], ['ferocity', 6]]);
  Object.assign(s.gear.weapon, { best: 5 }); Object.assign(s.gear.armor, { best: 4 }); Object.assign(s.gear.amulet, { best: 4 }); Object.assign(s.gear.shield, { best: 3 });
  s.kills = { ...s.kills, slime: 900, wolf: 500, boar: 300, spider: 400, bear: 300, treant: 220, bat: 60 };
  s.mastery.kills = { slime: 900, wolf: 500, boar: 300, spider: 400, bear: 300, treant: 220, bat: 60 };
  s.mastery.bosses = { 'meadow-boss': 1, 'forest-boss': 1 };
  s.defeated = { 'meadow-boss': true, 'forest-boss': true };
  Object.assign(s.shop, { stride: 6, recovery: 5, rest: 5, bounty: 9, sharpen: 4, toughen: 4 });
  Object.assign(s.bounties, { claimed: 64, marks: 40, earned: 260 });
  // Floor 60 er klaret, så Hero 2 er kommet.
  s.dungeon = { record: 66, seen: true, attempts: 31, last: 66 };
  Object.assign(s.lifetime, { kills: 2680, gold: 240000, drops: 190, maxLevel: 31, levels: 320, chests: 30 });
  s.gold = new Decimal(21000);
  s.time = 3.6 * 3600;
  s.mounts = { stag: 2 };
  h.mount = 'stag';
  h.target = 'bat';
  syncRecruits(s);
  const b = s.heroes[1]!;
  b.level = 20; b.ascensions = 1; b.ascXp = 3000; b.target = 'spider';
  points(s, 1, [['might', 7], ['vigor', 5], ['haste', 1]]);
  s.mastery.ascensions = 7;
  return s;
}

/** World 1 er klaret: The Warden er slået, og begge helte er stærke nok til det hele. */
export function cleared(): GameState {
  const s = caves(), [a, b] = s.heroes as [GameState['heroes'][number], GameState['heroes'][number]];
  for (const h of [a, b]) { h.level = 52; h.ascensions = 9; h.ascXp = 4000000; }
  Object.assign(s.gear.weapon, { best: 7 }); Object.assign(s.gear.armor, { best: 6 }); Object.assign(s.gear.amulet, { best: 5 }); Object.assign(s.gear.shield, { best: 5 });
  s.kills = { ...s.kills, bat: 900, golem: 400, wraith: 320 };
  s.mastery.kills = { ...s.kills };
  s.defeated = { 'meadow-boss': true, 'forest-boss': true, 'caves-boss': true, 'warden-1': true };
  s.mastery.bosses = { 'meadow-boss': 1, 'forest-boss': 1, 'caves-boss': 1, 'warden-1': 1 };
  s.time = 7.5 * 3600;
  s.dungeon = { record: 98, seen: true, attempts: 60, last: 98 };
  a.target = 'wraith'; b.target = 'golem';
  return s;
}
