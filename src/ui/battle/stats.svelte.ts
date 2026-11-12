// Tal til heltekortets tællere: XP og guld pr. minut (over det seneste minut spiltid) og seneste drop.
import { parseItem, type GameEvent, type ItemKey } from '../../core/index';
import { game } from '../game.svelte';

interface Sample { t: number; xp: number; gold: number }
export interface Rates { xp: number; gold: number; kills: number }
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
  for (const id of Object.keys(rates)) delete rates[id];
  for (const id of Object.keys(lastDrop)) delete lastDrop[id];
}

let newTier: string | null = null;

export function statsEvent(e: GameEvent): void {
  if (e.t === 'newTier') newTier = `${e.slot}:${e.tier}`;
  if (e.t !== 'kill') return;
  let list = samples.get(e.hero);
  if (!list) samples.set(e.hero, (list = []));
  list.push({ t: game.time, xp: e.xp, gold: e.gold });
  if (e.drop) {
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
    let xp = 0, gold = 0;
    for (const x of list) { xp += x.xp; gold += x.gold; }
    rates[h.id] = { xp: (xp * 60) / span, gold: (gold * 60) / span, kills: (list.length * 60) / span };
  }
}
