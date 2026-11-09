// Simulator: kører spillets kerne i Node uden UI, så tempoet kan tunes.
// Brug: npm run sim -- [timer]   (fx `npm run sim -- 8`)
import { advance, fmt, newGame } from '../src/core/index';

const hours = Number(process.argv[2] ?? 1);
if (!(hours > 0)) {
  console.error('Angiv et positivt antal timer, fx: npm run sim -- 8');
  process.exit(1);
}

const state = newGame();
const t0 = performance.now();
advance(state, hours * 3600);
const ms = performance.now() - t0;

console.log(`Simulerede ${hours} t (${fmt(state.time)} s) på ${ms.toFixed(0)} ms`);
console.log(`Gold: ${fmt(state.gold)}`);
console.log('Spillogikken (helte, mobs, gear, bosser) er ikke bygget endnu.');
