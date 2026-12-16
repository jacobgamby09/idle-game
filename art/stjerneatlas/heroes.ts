import { addHero, enterDelve, linkSets, xpToNext } from '../../src/core/index';
import { dungeonDemo } from './dungeons';

/** Samme grundtal i begge forslag. Kun designprøven kan kalde Luma og Rowan ind. */
export function heroDemo(count: number) {
  const s = dungeonDemo(count === 1);
  s.gear.shield.best = count === 1 ? 2 : 5;
  s.gear.amulet.best = count === 1 ? 1 : 4;
  if (count === 4) {
    const luma = addHero(s, 'Luma', 'thicket');
    luma.level = 59;
    luma.abilities = ['power', 'flurry', 'plunder'];
    luma.ownDungeonSet = true;
    luma.dungeonAbilities = ['skin', 'bash', 'wind'];
    luma.auto = 'crypt';
    enterDelve(s, luma, 'crypt');
    const rowan = addHero(s, 'Rowan', 'gilded');
    rowan.level = 48;
    rowan.abilities = ['flurry', 'plunder', null];
    linkSets(s, rowan);
  }
  s.heroes.forEach((h, i) => {
    h.xp = Math.floor(xpToNext(h.level) * [.68, .43, .81, .26][i]!);
  });
  return s;
}
