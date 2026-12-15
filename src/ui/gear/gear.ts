import {
  ATLAS_NODES, FORGE, MAX_TIER, canMerge, conquered, forgeLevel, forgeMult, gearStat, mergeCap, mergeCost, mergesReady, nodeOpen,
  type GameState, type SlotDef, type SlotId,
} from '../../core/index';
import { hdBgUrl, hdIconUrl } from '../art/hd';

const scenes: Record<SlotId, string> = { weapon: 'spire', armor: 'vault', amulet: 'grove', shield: 'caves' };
export const gearArt = (slot: SlotId) => hdIconUrl('gear-' + slot)!;
export const hall = (slot: SlotId) => hdBgUrl(scenes[slot])!;
export const hue = (t: number) => t > 0 ? `var(--t${Math.min(5, t)})` : 'var(--muted)';

/** Peg først på en erobret node, ellers en der kan angribes nu. Ingen nye mål eller køer. */
export function dropSource(s: GameState, slot: SlotId) {
  const nodes = ATLAS_NODES.filter(n => n.drop?.slot === slot);
  return nodes.find(n => conquered(s, n.id)) ?? nodes.find(n => nodeOpen(s, n.id));
}

/** Bidraget fra selve udstyret, med Forge, før heltens egne bonusser. */
export function stat(s: GameState, id: SlotId, tier: number, atForge?: number) {
  const multiplier = atForge === undefined ? forgeMult(s, id) : 1 + FORGE.step * atForge;
  const value = gearStat(id, tier) * multiplier;
  return id === 'amulet' ? '+' + Number(value.toFixed(3)) + '/s' : '+' + Number(value.toFixed(2));
}

/** Forhåndsvisning uden at flytte noget i spillerens stash. Hvert trin får overskuddet fra det forrige. */
export function track(s: GameState, slot: SlotDef) {
  const { id } = slot;
  const { best, stash } = s.gear[id];
  const cap = mergeCap(s, id);
  const forge = forgeLevel(s, id);
  const lift = FORGE.caps.find(c => c[1] > cap)?.[0];
  const ready = mergesReady(s, id);
  let carry = 0, after = best;
  const tiers = Array.from({ length: Math.max(best, cap) }, (_, index) => {
    const t = index + 1, owned = stash[t] ?? 0;
    const cost = t < MAX_TIER ? mergeCost(t) : 0;
    const blocked = t >= cap;
    const needsForge = blocked ? FORGE.caps.find(c => c[1] > t)?.[0] : undefined;
    const available = canMerge(s, id, t);
    const total = owned + carry;
    carry = !blocked && cost ? Math.floor(total / cost) : 0;
    if (carry) after = Math.max(after, t + 1);
    return { t, owned, cost, blocked, needsForge, available, chain: carry > 0, progress: cost ? Math.min(1, owned / cost) : 0 };
  });
  return {
    ...slot, label: id === 'amulet' ? 'Attack speed' : slot.effect, best, cap, lift, forge, ready, after, tiers,
    boost: Math.round((forgeMult(s, id) - 1) * 100),
    value: stat(s, id, best), next: best < MAX_TIER ? stat(s, id, best + 1) : null,
  };
}

export type Track = ReturnType<typeof track>;
