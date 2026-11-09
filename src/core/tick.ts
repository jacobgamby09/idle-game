import type { GameState } from './state';

/** Et fast tidsskridt i sekunder. Simulator og offline-fremskridt kører i skridt af denne størrelse. */
export const STEP = 0.05;

/** Fremskriver spillet med dt sekunder. UI'et kalder den hvert frame. */
export function tick(state: GameState, dt: number): void {
  if (!(dt > 0)) return;
  state.time += dt;
}

/** Fremskriver spillet i faste skridt, fx til simulatoren eller til offline-tid. */
export function advance(state: GameState, seconds: number, step = STEP): void {
  let left = seconds;
  while (left > 0) {
    const dt = Math.min(step, left);
    tick(state, dt);
    left -= dt;
  }
}
