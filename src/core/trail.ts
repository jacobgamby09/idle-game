import { ATLAS, ATLAS_NODES } from './data';
import { atlasNear, atlasNode, conquered, isAtlasNode, nodeOpen } from './atlas';
import type { GameState, Hero } from './state';
import { setTarget } from './zones';

export const trailProgress = (s: GameState) =>
  ATLAS_NODES.filter(n => n.size !== 'landmark' && conquered(s, n.id)).length;
export const trailUnlocked = (s: GameState) => ATLAS.frontier && trailProgress(s) >= ATLAS.trailAt;
export const onTrail = (h: Hero) => !!h.route || h.queue.length > 0;

/** Search backwards to each open approach. No detours through another open
 * node, claimed territory or a manual fight. A guardian is never a step. */
export function planTrails(s: GameState, destination: string): string[][] {
  if (!trailUnlocked(s) || !isAtlasNode(destination) || conquered(s, destination) || nodeOpen(s, destination)) return [];
  const plans: string[][] = [];
  const manual = atlasNode(destination).size === 'landmark';
  const seen = new Set([destination]);
  const paths = [[destination]];
  for (const path of paths) {
    for (const id of atlasNear(path[0]!)) {
      if (seen.has(id) || conquered(s, id) || atlasNode(id).size === 'landmark') continue;
      seen.add(id);
      const step = [id, ...path];
      if (nodeOpen(s, id)) {
        plans.push(manual ? step.slice(0, -1) : step);
        if (plans.length === 2) return plans;
      } else paths.push(step);
    }
  }
  return plans;
}

/** Check the preview again in case a second hero has already advanced. */
export function startTrail(s: GameState, h: Hero, destination: string, steps: readonly string[]): boolean {
  if (onTrail(h)) return false;
  if (h.fight.mode !== 'farm' && !(h.fight.mode === 'mine' && !h.fight.boss)) return false;
  if (!planTrails(s, destination).some(plan => plan.length === steps.length && plan.every((id, i) => steps[i] === id))) return false;
  const first = steps[0]!;
  const from = atlasNear(first).find(id => conquered(s, id) && atlasNode(id).size !== 'landmark') ?? (conquered(s, h.target) ? h.target : ATLAS.start);
  if (!setTarget(s, h, first)) return false;
  h.queue = steps.slice(1);
  h.route = { node: first, from, fails: 0, best: s.runs.best[first] ?? 0 };
  return true;
}

export function stopTrail(h: Hero): void {
  h.queue = [];
  h.route = null;
}
