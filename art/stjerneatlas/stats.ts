import {
  ATLAS_NODES, Decimal, advance, conquered, newGame, openPack, setTarget, stockPack, upgradeNode,
} from '../../src/core/index';
import { checkpoint } from '../../src/ui/stats/records';
import { masteryDemo } from './mastery';

// Testkonto med rigtige kampe mellem målepunktet og nu. Intet læses fra spillerens gem.
export function statsDemo(start = false) {
  const s = start ? newGame(29) : masteryDemo();
  if (!start) {
    s.gear.shield.best = 5;
    s.gear.amulet.best = 4;
    s.gold = new Decimal(985000);
    for (const n of ATLAS_NODES.filter(n => n.talent).slice(0,26)) upgradeNode(s,n.id);
    // Testkortet er erobret uden bosskampe. Uden sejrene mister cloneState fordelingen af dungeonsejre.
    for (const n of ATLAS_NODES) if (n.boss && conquered(s,n.id)) s.defeated[n.boss] = true;
    const kills = 48550;
    s.mastery.kills.slime = (s.mastery.kills.slime ?? 0) + kills - s.lifetime.kills;
    Object.assign(s.lifetime,{ kills, drops:3914, deaths:37, gold:1420980, maxLevel:72, levels:91 });
    s.time = 97000;
    s.runs.total = 614;
    Object.assign(s.runs.clears,{gilded:349,lodge:180,slayer:85});
    s.abilities.earned = 248;
    s.zd.found = s.zd.keys + s.zd.used;
    s.zd.lost = 3;
    s.mine.mined[0] = 8420;
    s.mine.ores[0] = 732;
    s.mine.veins[0] = 7610;
    Object.assign(s.mine.found,{rich:299,geodes:21,gems:127,salvaged:114});
    stockPack(s,'starter');
    openPack(s,'starter');
    stockPack(s,'standard',17);
    for (let i=0; i<14; i++) openPack(s,'standard');
    setTarget(s,s.heroes[0]!,'gilded');
  }
  const mark = checkpoint(s);
  advance(s,start ? 45 : 1800);
  return {state:s,mark};
}
