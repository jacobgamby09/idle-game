// Små hjælpere til tekst i UI'et.
import {
  ENRAGE, RESPAWN_TIME, SLOTS, TIER_NAMES, WALK_HEAL, WALK_TIME, fmt, gearStat, parseItem, shopEffect,
  type BonusKind, type EnemyStats, type ItemKey, type MasteryDef, type ShopId, type SlotId,
} from '../core/index';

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

export interface EnemyTag { id: 'armor' | 'swift' | 'regen' | 'enrage'; text: string; hint: string }
/** En fjendes egenskaber som mærker med en kort forklaring: "Armor 12", "Swift", "Regen 3%/s" og "Enrage". */
export function enemyTags(e: EnemyStats): EnemyTag[] {
  const tags: EnemyTag[] = [];
  if (e.armor > 0) tags.push({ id: 'armor', text: `Armor ${fmt(Math.round(e.armor))}`, hint: `Takes ${fmt(Math.round(e.armor))} off each of your hits. Hit harder. Attack speed does not help.` });
  if (e.swift) tags.push({ id: 'swift', text: 'Swift', hint: 'Attacks twice as often. Block takes a fixed amount off every hit you take.' });
  if (e.regen > 0) tags.push({ id: 'regen', text: `Regen ${+(e.regen * 100).toFixed(1)}%/s`, hint: 'Heals while you fight. Kill it fast, or it never goes down.' });
  if (e.enrage) tags.push({ id: 'enrage', text: 'Enrage', hint: `Hits ${Math.round(ENRAGE.step * 100)}% harder for every ${ENRAGE.every} seconds the fight lasts. End it fast.` });
  return tags;
}

export const fmtPct = (x: number) => `${Math.round(x * 100).toLocaleString('en-US')}%`;

/** CSS-klasse til tier-mærker: t1 grå, t2 blå, t3 guld, t4+ rød. */
export const tierClass = (tier: number) => 't' + Math.max(1, Math.min(4, tier));

const BONUS_NAME: Record<BonusKind, string> = {
  damage: 'Damage', health: 'Health', power: 'Damage and Health', speed: 'attack speed',
  loot: 'loot chance', gold: 'Gold', xp: 'XP', essence: 'Essence', pierce: 'Pierce', block: 'Block',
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
/** Hvad en upgrade i Gold-shoppen giver på et bestemt level: "2.4s", "21%" eller "+15%". */
export function shopValue(id: ShopId, level: number): string {
  const e = shopEffect(id, level);
  if (id === 'stride') return `${(WALK_TIME - e).toFixed(1)}s`;
  if (id === 'recovery') return `${(RESPAWN_TIME - e).toFixed(0)}s`;
  if (id === 'rest') return `${Math.round((WALK_HEAL + e) * 100)}%`;
  return `+${Math.round(e * 100)}%`;
}

/** En varighed i hele minutter: "45s", "12m", "2h 05m" eller "4h". */
export function duration(seconds: number): string {
  if (seconds < 60) return `${Math.max(0, Math.floor(seconds))}s`;
  const m = Math.floor(seconds / 60), h = Math.floor(m / 60);
  if (!h) return `${m}m`;
  return m % 60 ? `${h}h ${String(m % 60).padStart(2, '0')}m` : `${h}h`;
}

export const fmtSec = (s: number) => `${Math.max(0, s).toFixed(1)}s`;
