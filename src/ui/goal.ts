import { ATLAS, ATLAS_NODES, atlasNear, atlasNode, conquered, isAtlasNode, nodeOfBoss, nodeVisible, type GameState, type Hero } from '../core/index';

export const ringBosses = ATLAS_NODES.filter(n => n.boss).sort((a, b) => a.band - b.band);

/** Heltenes placering på kortet. En helt beholder sit farm-mål, når den går ind i en Dungeon eller minen. */
export function atlasLocation(h: Hero) {
  const f = h.fight;
  if (f.mode === 'mine') return atlasNode('mine');
  if (f.mode === 'dungeon' && f.delve) return ATLAS_NODES.find(n => n.opens === f.delve) ?? atlasNode(h.target);
  if (f.mode === 'boss' && f.boss) return nodeOfBoss(f.boss) ?? atlasNode(h.target);
  return atlasNode(h.target);
}

export function currentRing(s: GameState) {
  return (ringBosses.find(n => !conquered(s, n.id)) ?? ringBosses.at(-1))?.band ?? 1;
}

/** Et valgt mål bliver stående, også hvis man vil farme det. Ellers følges først ringens boss, så resten af kortet. */
export function goalNode(s: GameState, pinned: string | null) {
  if (pinned && isAtlasNode(pinned) && nodeVisible(s, pinned)) return atlasNode(pinned);
  const pending = (n: { id: string }) => !conquered(s, n.id);
  return ringBosses.find(pending)
    ?? ATLAS_NODES.find(n => n.size === 'landmark' && pending(n))
    ?? ATLAS_NODES.find(n => pending(n) && nodeVisible(s, n.id));
}

/** Korteste vej fra det erobrede område. Søg baglæns, så et sidespor også får den nærmeste start.
 *  Returnerer kun id'er. Kortet bestemmer selv, hvor meget der er synligt i tågen. */
export function routeTo(s: GameState, id: string): string[] {
  if (!isAtlasNode(id)) return [];
  const queue = [id], next = new Map<string, string | undefined>([[id, undefined]]);
  for (const here of queue) {
    if (conquered(s, here) || here === ATLAS.start) {
      const path: string[] = [];
      for (let at: string | undefined = here; at; at = next.get(at)) path.push(at);
      return path;
    }
    for (const near of atlasNear(here)) {
      if (next.has(near)) continue;
      next.set(near, here);
      queue.push(near);
    }
  }
  return [];
}
