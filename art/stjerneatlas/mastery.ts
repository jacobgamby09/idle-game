import { ATLAS, conquer, newGame, offlineProgress } from '../../src/core/index';
import { dungeonDemo } from './dungeons';

/** Almindelige kampe i Sunny Meadow løfter Wolf og begge sæt. Ingen kunstig timer. */
export function masteryDemo(phase: 'start' | 'middle' | 'late' = 'middle') {
  if (phase === 'start') {
    const s = newGame(29);
    conquer(s, ATLAS.start);
    s.mastery.open = true;
    s.time = 150;
    s.mastery.kills.slime = s.lifetime.kills = 97;
    return s;
  }
  const s = dungeonDemo();
  const late = phase === 'late';
  s.mastery.kills = late
    ? { slime: 15960, wolf: 9982, boar: 10830, spider: 14804, treant: 10304, bear: 13114, golem: 12041, bat: 10009, wraith: 10783 }
    : { slime: 11476, wolf: 976, boar: 3812, spider: 1624, treant: 2813, bear: 7512, golem: 1359, bat: 4670, wraith: 1120 };
  s.mastery.merges = late ? 583 : 163;
  s.lifetime.kills = Object.values(s.mastery.kills).reduce((a,b) => a+b, 0);
  s.time = s.lifetime.kills * 2;
  s.zd.cool.burrow = 0;
  return s;
}

/** Wolf og begge sæt opnår Bronze i spillets egen offline-beregning. */
export function masteryWhileAway() {
  const state = masteryDemo();
  return { state, report: offlineProgress(state,600) };
}
