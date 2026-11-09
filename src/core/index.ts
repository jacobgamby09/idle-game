// Spillets kerne: ren TypeScript uden DOM. UI'et og simulatoren importerer herfra.
export { default as Decimal } from 'break_eternity.js';
export { newGame, type GameState } from './state';
export { tick, advance, STEP } from './tick';
export { fmt } from './format';
