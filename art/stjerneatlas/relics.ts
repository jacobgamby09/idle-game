import { equipKeystone, leaveMine, offlineProgress, sendToMine, setAuto } from '../../src/core/index';
import { dungeonDemo } from './dungeons';

/** Samme fund i begge layouts. Crypt er fuld, Grove mangler ét fund og Vault mangler alle tre. */
export function relicDemo(phase: 'start' | 'middle' | 'late' = 'middle', busy = false) {
  const s = dungeonDemo(phase === 'start');
  if (phase === 'start') return s;
  const bryn = s.heroes[1]!;
  leaveMine(s,bryn);
  s.zd.keystones.momentum = true;
  Object.assign(s.zd.roll, { bone: 5/7, signet: 7/17, momentum: .6 });
  equipKeystone(s,bryn,'momentum');
  if (busy) sendToMine(s,bryn,1);
  if (phase === 'late') {
    s.zd.wins.vault = 9;
    s.zd.won += 9;
    s.zd.used += 9;
    Object.assign(s.zd.relics, { dew: 1, cloak: 1, keyring: 1 });
    s.zd.keystones.thorns = true;
    Object.assign(s.zd.roll, { dew: .3, cloak: .8, keyring: 1, thorns: .54 });
  }
  return s;
}

/** Lad spillet selv finde bedre rolls og en ny Keystone i en halv times Auto-Repeat. */
export function relicsWhileAway() {
  const state = dungeonDemo();
  state.zd.keys = 40;
  setAuto(state,state.heroes[0]!,'crypt');
  const report = offlineProgress(state,1800);
  return { state, report };
}
