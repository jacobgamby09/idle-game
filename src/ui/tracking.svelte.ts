import { isAtlasNode } from '../core/index';
import { game } from './game.svelte';
import { goalNode, routeTo } from './goal';
import { pinGoal, preferences } from './preferences.svelte';

export const trackedNode = () => goalNode(game, preferences.goal);
export const pathToNode = (id: string) => routeTo(game, id);
export const pinned = (id: string) => preferences.goal === id;
export function toggleTracking(id: string) {
  if (isAtlasNode(id)) pinGoal(pinned(id) ? null : id);
}
