// Heltekortets tællere bruger det seneste minut spiltid og tæller hver helts bytte for sig.
import { parseItem, type GameEvent, type ItemKey } from '../../core/index';
import { game } from '../game.svelte';

export interface Rates { xp: number; gold: number; kills: number; ore: number }
interface Sample extends Partial<Rates> { t: number }
export interface LastDrop { key: ItemKey; newTier: boolean }

const WINDOW = 60;
const samples = new Map<string, Sample[]>();
export const rates = $state<Record<string, Rates>>({});
export const lastDrop = $state<Record<string, LastDrop>>({});

/** Spiltiden, tællerne regner fra. Efter et gem, et spring i tid eller en nulstilling starter de forfra herfra. */
let origin = game.time;
export function resetStats(): void {
  samples.clear();
  origin = game.time;
  acc = 0;
  newTier = null;
  for (const id of Object.keys(rates)) delete rates[id];
  for (const id of Object.keys(lastDrop)) delete lastDrop[id];
}

let newTier: string | null = null;

export function statsEvent(e: GameEvent): void {
  if (e.t === 'newTier') newTier = `${e.slot}:${e.tier}`;
  if (e.t !== 'kill' && e.t !== 'vein' && e.t !== 'milestone' && e.t !== 'clear' && e.t !== 'floor' && e.t !== 'delve') return;
  let list = samples.get(e.hero);
  if (!list) samples.set(e.hero, (list = []));
  if (e.t === 'vein') {
    list.push({ t: game.time, ore: e.ore });
    return;
  }
  // En bonus ved fx en milepæl er ekstra guld, men selve drabet er allerede registreret.
  list.push({ t: game.time, xp: 'xp' in e ? e.xp : 0, gold: e.gold, kills: e.t === 'kill' ? 1 : 0 });
  if ('drop' in e && e.drop) {
    const p = parseItem(e.drop);
    lastDrop[e.hero] = { key: e.drop, newTier: newTier === `${p.slot}:${p.tier}` };
  }
  newTier = null;
}

let acc = 0;
/** Opdaterer tællerne et par gange i sekundet (i rigtig tid). */
export function stepRates(real: number): void {
  acc += real;
  if (acc < 0.5) return;
  acc = 0;
  const now = game.time, from = now - WINDOW;
  const span = Math.max(1, Math.min(WINDOW, now - origin));
  for (const h of game.heroes) {
    const list = (samples.get(h.id) ?? []).filter(x => x.t >= from);
    samples.set(h.id, list);
    let xp = 0, gold = 0, kills = 0, ore = 0;
    for (const x of list) {
      xp += x.xp ?? 0;
      gold += x.gold ?? 0;
      kills += x.kills ?? 0;
      ore += x.ore ?? 0;
    }
    rates[h.id] = { xp: (xp * 60) / span, gold: (gold * 60) / span, kills: (kills * 60) / span, ore: (ore * 60) / span };
  }
}
