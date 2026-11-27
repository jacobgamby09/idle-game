import { fillBounties, trackPace } from './bounty';
import { tickChests } from './chest';
import { tickHero, type GameEvent } from './combat';
import type { GameState } from './state';

/** Et fast tidsskridt i sekunder. Simulator og offline-fremskridt kører i skridt af denne størrelse. */
export const STEP = 0.05;

/** Fremskriver spillet med dt sekunder. UI'et kalder den hvert frame og kan samle hændelser i `ev`. */
export function tick(state: GameState, dt: number, ev?: GameEvent[]): void {
  if (!(dt > 0)) return;
  state.time += dt;
  // Kiste-timeren går før heltene, så en kiste, der er klar, møder den første helt, der går videre.
  tickChests(state, dt);
  for (const h of state.heroes) tickHero(state, h, dt, ev);
  trackPace(state);
  fillBounties(state, ev);
}

/** Fremskriver spillet i faste skridt, fx til simulatoren eller til offline-tid. */
export function advance(state: GameState, seconds: number, step = STEP, ev?: GameEvent[]): void {
  let left = seconds;
  while (left > 1e-9) {
    const dt = Math.min(step, left);
    tick(state, dt, ev);
    left -= dt;
  }
}
