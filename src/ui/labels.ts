// Små hjælpere til tekst i UI'et.
import { SLOTS, gearBonus, parseItem, type ItemKey, type SlotId } from '../core/index';

export const slotDef = (slot: SlotId | string) => SLOTS.find(s => s.id === slot)!;

/** "Sword T2" */
export const itemName = (slot: SlotId | string, tier: number) => `${slotDef(slot).item} T${tier}`;
export const itemNameOf = (key: ItemKey) => { const p = parseItem(key); return itemName(p.slot, p.tier); };

/** "+10% damage" */
export const bonusText = (slot: SlotId | string, tier: number) =>
  tier > 0 ? `+${fmtPct(gearBonus(tier))} ${slotDef(slot).effect}` : 'No bonus';

export const fmtPct = (x: number) => `${Math.round(x * 100).toLocaleString('en-US')}%`;

/** CSS-klasse til tier-mærker: t1 grå, t2 blå, t3 guld, t4+ rød. */
export const tierClass = (tier: number) => 't' + Math.max(1, Math.min(4, tier));

/** XP-effekten af level-forskellen som "+20% XP" eller "−40% XP". Tom, når helten får fuld XP. */
export const xpEffect = (mult: number) => {
  const pct = Math.round(Math.abs(mult - 1) * 100);
  return pct === 0 ? '' : `${mult > 1 ? '+' : '−'}${pct}% XP`;
};

/** Sekunder som "2.1s". */
export const fmtSec = (s: number) => `${Math.max(0, s).toFixed(1)}s`;
