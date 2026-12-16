import {
  ATLAS_NODES, MASTERY, RUNS, TIER_NAMES, conquered, masteryBonus, masteryCount, masteryTier,
  masteryVisible, masteryZone, nodeOpen, setMobs, type BonusKind, type GameState, type MasteryDef,
} from '../../core/index';
import { masteryBonusText, masteryTierName, trophyName, zoneLabel } from '../labels';

export const numberText = (n: number) => n.toLocaleString('en-US');
export const metal = ['#a7b6d2', '#d2ab89', '#ffab6b', '#d7e6ff', '#ffda79'];

function entry(s: GameState, def: MasteryDef) {
  const tier = masteryTier(s,def);
  const done = tier === def.thresholds.length;
  const zone = masteryZone(def);
  const have = masteryCount(s,def);
  const need = def.thresholds[done ? tier - 1 : tier]!;
  return {
    id: def.id, def, tier, done, have, need, name: trophyName(def), visible: masteryVisible(s,def),
    ring: zone ? zoneLabel(zone) : '', current: masteryTierName(def,tier),
    next: done ? null : masteryTierName(def,tier + 1),
  };
}
export interface Trophy extends ReturnType<typeof entry> {
  members: Trophy[];
  linked: MasteryDef[];
}
export type MedalBook = ReturnType<typeof medalBook>;

export const reward = (t: Trophy, steps = 1) => masteryBonusText(t.def.bonus,t.def.step * steps);
// Sæt giver både Damage og Health. Fold deres bidrag ind i hver statistik som i heroStats.
export const improves = (bonus: BonusKind, stat: BonusKind) =>
  bonus === stat || (bonus === 'power' && (stat === 'damage' || stat === 'health'));

export function gains(defs: MasteryDef[]) {
  const bonuses = new Map<BonusKind,number>();
  for (const d of defs) {
    const stats: BonusKind[] = d.bonus === 'power' ? ['damage','health'] : [d.bonus];
    for (const k of stats) bonuses.set(k,(bonuses.get(k) ?? 0) + d.step);
  }
  return [...bonuses].map(([k,value]) => masteryBonusText(k,value)).join(' · ');
}
export const fraction = (t: Trophy) => Math.min(1,t.have/t.need);
export const progress = (t: Trophy) => {
  if (t.members.length) return t.have + ' / ' + t.need + ' at ' + (t.next ?? t.current);
  return numberText(t.have) + (t.done ? '' : ' / ' + numberText(t.need)) + ' ' + t.def.unit;
};
export function remaining(t: Trophy) {
  if (t.done) return 'All tiers earned';
  const n = t.need - t.have;
  const unit = t.members.length ? 'monsters' : t.def.unit;
  return numberText(n) + ' more ' + (n === 1 ? unit.slice(0,-1) : unit);
}

/** Et sæt tæller medlemmer på næste trin. Sammenlign altid med sættets trin, også når andre mobs er langt foran. */
export function medalBook(s: GameState) {
  // Ascension er sat på pause i Atlas. Behold gamle trofæer, og tæl stadig de endnu ukendte monstre.
  const all: Trophy[] = MASTERY.filter(d => d.group !== 'ascension' || !RUNS.on || masteryVisible(s,d))
    .map(d => ({ ...entry(s,d), members: [], linked: [] }));
  const byId = new Map(all.map(t => [t.id,t]));
  const sets = all.filter(t => t.def.group === 'set');
  for (const set of sets) {
    const target = set.tier + (set.done ? 0 : 1);
    const members = setMobs(set.def).map(m => byId.get('mob:' + m.id)!);
    set.members = members;
    const missing = members.filter(t => t.tier < target);
    set.need = members.length;
    set.have = members.length - missing.length;
    if (missing.length === 1) missing[0]!.linked.push(set.def);
  }
  const visible = all.filter(t => t.visible);
  const pending = visible.filter(t => !t.done).sort((a,b) => fraction(b) - fraction(a));
  const gold = visible.filter(t => t.done);
  const bonuses = masteryBonus(s);
  bonuses.damage += bonuses.power;
  bonuses.health += bonuses.power;
  bonuses.power = 0;
  const active = (Object.keys(bonuses) as BonusKind[]).filter(k => bonuses[k] > 0).map(k => ({
    text: masteryBonusText(k,bonuses[k]), sources: visible.filter(t => improves(t.def.bonus,k) && t.tier),
  }));
  const counts = TIER_NAMES.map((name,i) => ({ name, count: all.filter(t => t.tier > i).length }));
  return {
    byId, active, bonuses, gold, pending, visible, counts, sets: sets.filter(t => t.visible),
    rings: sets.filter(t => t.def.zone), worlds: sets.filter(t => t.def.world),
    activities: visible.filter(t => !t.members.length && !t.def.art),
    earned: counts.reduce((sum,c) => sum + c.count,0), total: all.reduce((sum,t) => sum + t.def.thresholds.length,0),
    size: all.length, hidden: all.length - visible.length,
  };
}

/** En åben farm-node med den rigtige figur. Foretræk en helts nuværende sted. */
export function huntingGround(s: GameState, t: Trophy) {
  if (!t.def.art) return;
  const nodes = ATLAS_NODES.filter(n => n.size === 'small' && n.look === t.def.art && (conquered(s,n.id) || nodeOpen(s,n.id)));
  return nodes.find(n => s.heroes.some(h => h.fight.mode === 'farm' && h.target === n.id)) ?? nodes[0];
}
