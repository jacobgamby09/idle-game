// Bindeleddet mellem kernen og UI'et: spillets tilstand, game loop og hændelser.
import { advance, newGame, STEP, type GameEvent } from '../core/index';
import type { Screen } from './screens';

/** Spillets tilstand. $state gør den reaktiv, så UI'et følger med, når kernen ændrer den. */
export const game = $state(newGame(Date.now() % 2147483647));

/** UI-tilstand: aktuel skærm, skærmen menuen blev åbnet fra, valgt helt (deles af Hero, Gear og Zones) og test-hastighed. */
export const ui = $state({
  screen: 'battle' as Screen,
  back: 'battle' as Screen,
  hero: 0,
  speed: 1,
  /** Skærme, der lige er låst op og ikke er åbnet endnu. De får et NEW-mærke i menuen. */
  fresh: {} as Partial<Record<Screen, true>>,
});

export const SPEEDS = [1, 4, 16] as const;

type Listener = (e: GameEvent) => void;
const listeners = new Set<Listener>();
const frameHooks = new Set<(dt: number, real: number) => void>();

/** Lytter til hændelser fra kernen. Returnerer en funktion, der stopper lytningen. */
export function onEvent(fn: Listener): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** Sender en hændelse fra UI'et til de samme lyttere som kernens hændelser (fx en ascension, som spilleren selv udløser). */
export function emit(e: GameEvent): void {
  for (const fn of listeners) guard(() => fn(e));
}

/** Kaldes hvert frame efter kernen er fremskrevet (fx til at tegne banerne). dt er spiltid, real er rigtig tid. */
export function onFrame(fn: (dt: number, real: number) => void): () => void {
  frameHooks.add(fn);
  return () => { frameHooks.delete(fn); };
}

let running = false;

const reported = new Set<string>();
/** Kører en lytter eller tegner. Fejl meldes én gang i konsollen i stedet for at vælte game loop. */
function guard(fn: () => void): void {
  try {
    fn();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!reported.has(msg)) {
      reported.add(msg);
      console.error(err);
    }
  }
}

/**
 * Starter game loop. Den tegner med requestAnimationFrame, men en reserve-timer holder spillet i gang,
 * når der ikke tegnes (fx skjult fane eller panel). Lange huller begrænses indtil videre til 1 sekund;
 * rigtig offline-tid kommer senere.
 */
export function startLoop(): () => void {
  if (running) return () => {};
  running = true;
  let last = performance.now();
  const step = (now: number) => {
    // Det første frame kan have et tidsstempel, der ligger før `last`, så tiden må aldrig gå baglæns.
    const real = Math.max(0, Math.min(1, (now - last) / 1000));
    last = Math.max(last, now);
    const dt = real * ui.speed;
    const ev: GameEvent[] = [];
    advance(game, dt, STEP, ev);
    // En fejl i én lytter eller tegner må ikke stoppe de andre.
    for (const e of ev) for (const fn of listeners) guard(() => fn(e));
    for (const fn of frameHooks) guard(() => fn(dt, real));
  };
  let raf = 0;
  // Næste frame bestilles først, så løkken overlever, selv hvis et frame fejler.
  const frame = (now: number) => { raf = requestAnimationFrame(frame); step(now); };
  raf = requestAnimationFrame(frame);
  const backup = setInterval(() => {
    const now = performance.now();
    if (now - last > 250) step(now);
  }, 250);
  return () => { cancelAnimationFrame(raf); clearInterval(backup); running = false; };
}

export function go(screen: Screen, hero?: number) {
  ui.screen = screen;
  delete ui.fresh[screen];
  // Trophy board hører til Mastery, så det fjerner også Mastery's NEW-mærke.
  if (screen === 'trophies') delete ui.fresh.mastery;
  if (hero !== undefined) ui.hero = hero;
}

/** Menu-knappen: åbner menuen, og et tryk mere lukker den og går tilbage til skærmen, man kom fra. */
export function toggleMenu() {
  if (ui.screen === 'menu') {
    ui.screen = ui.back;
  } else {
    ui.back = ui.screen;
    ui.screen = 'menu';
  }
}
