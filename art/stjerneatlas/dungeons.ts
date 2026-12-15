import {
  ATLAS_NODES, Decimal, addHero, conquer, equipKeystone, linkSets, newGame, openMine, sendToMine, setTarget,
} from '../../src/core/index';

/** Et isoleret kig på alle fire indgange, eller kun den allerførste i Ring 1. */
export function dungeonDemo(first = false) {
  const s = newGame(29);
  for (const n of ATLAS_NODES) if (n.at <= (first ? 27 : 960)) conquer(s,n.id);
  s.mastery.open = true;
  s.gold = new Decimal(first ? 1284 : 9416);
  const aric = s.heroes[0]!;
  aric.level = first ? 32 : 72;
  s.gear.weapon.best = s.gear.armor.best = first ? 5 : 7;
  s.abilities.level.power = 3;
  s.abilities.scrolls = first ? 12 : 47;
  aric.abilities = first ? ['power', null, null] : ['power', 'flurry', 'wind'];
  linkSets(s, aric);
  setTarget(s, aric, 'sunny');
  if (first) return s;
  Object.assign(s.abilities.level, { flurry: 3, wind: 3, skin: 1, bash: 2, plunder: 1 });
  openMine(s);
  const bryn = addHero(s, 'Bryn');
  bryn.level = 21;
  bryn.abilities = ['bash', 'skin', null];
  linkSets(s, bryn);
  sendToMine(s, bryn, 1);
  s.mine.veins[0] = 106;
  s.zd.keys = 8;
  Object.assign(s.zd.wins, { burrow: 6, crypt: 14, grove: 5 });
  s.zd.won = 25;
  s.zd.used = 19;
  s.zd.cool.burrow = s.time + 137;
  Object.assign(s.zd.relics, { charm: 1, bone: 1, signet: 1, fang: 1 });
  s.zd.keystones.echo = true;
  Object.assign(s.zd.roll, { charm: 1, bone: .7, signet: .4, fang: .25, echo: .65 });
  equipKeystone(s, aric, 'echo');
  return s;
}
