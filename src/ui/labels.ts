// Små hjælpere til tekst i UI'et.
import { SLOTS, TIER_NAMES, fmt, gearStat, parseItem, type BonusKind, type ItemKey, type MasteryDef, type SlotId } from '../core/index';

export const slotDef = (slot: SlotId | string) => SLOTS.find(s => s.id === slot)!;

/** "Sword T2" */
export const itemName = (slot: SlotId | string, tier: number) => `${slotDef(slot).item} T${tier}`;
export const itemNameOf = (key: ItemKey) => { const p = parseItem(key); return itemName(p.slot, p.tier); };

/** Det faste tal, en tier giver: "+21 Damage", "+90 Health" eller "+0.30/s attack speed". */
export const bonusText = (slot: SlotId | string, tier: number) => {
  if (tier <= 0) return 'No bonus';
  const v = gearStat(slot as SlotId, tier);
  return slot === 'amulet' ? `+${v.toFixed(2)}/s ${slotDef(slot).effect}` : `+${fmt(v)} ${slotDef(slot).effect}`;
};

export const fmtPct = (x: number) => `${Math.round(x * 100).toLocaleString('en-US')}%`;

/** CSS-klasse til tier-mærker: t1 grå, t2 blå, t3 guld, t4+ rød. */
export const tierClass = (tier: number) => 't' + Math.max(1, Math.min(4, tier));

const BONUS_NAME: Record<BonusKind, string> = {
  damage: 'Damage', health: 'Health', power: 'Damage and Health', speed: 'attack speed',
  loot: 'loot chance', gold: 'Gold', xp: 'XP', essence: 'Essence',
};
/** En bonus fra mastery som tekst: "+5% Damage" eller "+0.02/s attack speed". */
export const masteryBonusText = (kind: BonusKind, value: number) =>
  kind === 'speed' ? `+${value.toFixed(2)}/s ${BONUS_NAME[kind]}` : `+${Math.round(value * 1000) / 10}% ${BONUS_NAME[kind]}`;
/** Navnet på et trofæs trin: "Bronze", eller "Trophy" for en boss, der kun har ét trin. */
export const masteryTierName = (d: MasteryDef, tier: number) =>
  tier <= 0 ? 'Not yet' : d.thresholds.length === 1 ? 'Trophy' : TIER_NAMES[tier - 1]!;

/** XP-effekten af level-forskellen som "+20% XP" eller "−40% XP". Tom, når helten får fuld XP. */
export const xpEffect = (mult: number) => {
  const pct = Math.round(Math.abs(mult - 1) * 100);
  return pct === 0 ? '' : `${mult > 1 ? '+' : '−'}${pct}% XP`;
};

/** Sekunder som "2.1s". */
export const fmtSec = (s: number) => `${Math.max(0, s).toFixed(1)}s`;
