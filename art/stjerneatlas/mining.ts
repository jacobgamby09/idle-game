import {
  ATLAS_NODES, DEPTHS, Decimal, addGem, addHero, conquer, linkSets, newGame, openMine, sendToMine, setTarget, socketGem,
} from '../../src/core/index';

/** Tre afgrænsede prøver. Kamp, køb, materialer og sockets bruger spillets almindelige regler. */
export function miningDemo(stage: 'start' | 'middle' | 'late' = 'middle') {
  const first = stage === 'start', late = stage === 'late';
  const s = newGame(29);
  for (const n of ATLAS_NODES) if (n.at <= (first ? 125 : late ? 960 : 535)) conquer(s,n.id);
  s.mastery.open = true;
  s.gold = new Decimal(first ? 1680 : late ? 3120000 : 18750);
  s.gear.weapon.best = first ? 3 : late ? 7 : 5;
  s.gear.armor.best = first ? 3 : 5;
  s.gear.amulet.best = first ? 1 : 4;
  if (!first) s.gear.shield.best = 4;
  const aric = s.heroes[0]!;
  aric.level = first ? 25 : late ? 160 : 125;
  Object.assign(s.abilities.level, { power: 3, flurry: 2, wind: 2 });
  aric.abilities = ['power', first ? null : 'flurry', null];
  linkSets(s, aric);
  setTarget(s, aric, 'sunny');
  openMine(s);
  const m = s.mine;
  if (first) {
    m.ores[0] = 67;
    m.veins[0] = 109;
    m.mined[0] = 132;
    sendToMine(s, aric, 1);
    return s;
  }
  const bryn = addHero(s,'Bryn');
  bryn.level = late ? 71 : 33;
  bryn.abilities = ['power','wind',null];
  linkSets(s,bryn);
  m.depth = late ? 3 : 2;
  for (const d of DEPTHS.slice(0, m.depth - 1)) s.defeated[d.boss.id] = true;
  Object.assign(m.up,{ pick: late ? 13 : 8, swing: 4, yield: 3, vein: 2, gemfind: 1, pcrit: 2, double: 1, breaker: 4 });
  Object.assign(m.forge, { weapon: late ? 9 : 5, armor: 3, amulet: 2, shield: late ? 6 : 1 });
  m.veins.splice(0,3,1184,437,late ? 1836 : 0);
  m.mined.splice(0,3,1850,792,late ? 9200 : 0);
  m.ores.splice(0,3,164,285,late ? 8352 : 0);
  addGem(s,{ id: 'ruby', tier: 2, q: .81 });
  addGem(s,{ id: 'sapphire', tier: 1, q: .52 });
  addGem(s,{ id: 'emerald', tier: 1, q: .96 });
  if (late) addGem(s,{ id: 'amethyst', tier: 3, q: .64 });
  socketGem(s,'weapon','ruby');
  socketGem(s,'armor','sapphire');
  sendToMine(s,bryn,m.depth);
  return s;
}
