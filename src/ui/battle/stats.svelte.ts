// Sidste gearfund følger helten, også når fokus skifter i holdlisten.
import { parseItem, type GameEvent, type ItemKey } from '../../core/index';

interface LastDrop { key: ItemKey; newTier: boolean }
export const lastDrop = $state<Record<string, LastDrop>>({});
let newTier: string | null = null;

export function resetStats(): void {
  newTier = null;
  for (const id of Object.keys(lastDrop)) delete lastDrop[id];
}

export function statsEvent(e: GameEvent): void {
  if (e.t === 'newTier') newTier = `${e.slot}:${e.tier}`;
  if (e.t !== 'delve' && !('drop' in e)) return;
  const key = e.t === 'delve' ? e.gear : e.drop;
  if (key) {
    const p = parseItem(key);
    lastDrop[e.hero] = { key, newTier: newTier === `${p.slot}:${p.tier}` };
  }
  newTier = null;
}
