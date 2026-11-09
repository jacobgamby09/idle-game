import Decimal from 'break_eternity.js';

// Hele spillets tilstand. Kernen kender ikke til DOM'en, så den kan køre i både browser og Node.
// Den nye model (helte, mobs, gear-spor, bosser) bygges ind her som næste skridt.
export interface GameState {
  version: 1;
  /** Simuleret tid i sekunder. */
  time: number;
  gold: Decimal;
}

export function newGame(): GameState {
  return {
    version: 1,
    time: 0,
    gold: new Decimal(0),
  };
}
