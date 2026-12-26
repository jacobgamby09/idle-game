import {
  KEYSTONES, ZDUNGEONS, keystoneDef, relicDef, rollOf, zdCollected, zdDef, zdOpen, zdUniques,
  type GameState, type Hero, type KeystoneId, type RelicId, type ZdId,
} from '../../core/index';
import { keystoneRollText, relicLine, relicRangeText, stoneLine, type RollLine } from '../labels';

export type FindId = RelicId | KeystoneId;
export type Filter = 'all' | 'found' | 'missing';
type Tab = 'relics' | 'keystones';

/** Faner og filtre tilhører kun denne session. */
export function collectionView() {
  return {
    tab: 'relics' as Tab,
    filters: { relics: 'all', keystones: 'all' } as Record<Tab,Filter>,
    detail: null as FindId | null,
  };
}

/** Direkte genveje viser også fundet, når Missing var valgt. Et tomt Keystone-slot åbner udvalget. */
export function focusFind(view: ReturnType<typeof collectionView>, id: FindId | null) {
  view.tab = id === null || KEYSTONES.some(k => k.id === id) ? 'keystones' : 'relics';
  view.filters[view.tab] = 'all';
  view.detail = id;
}

// Korte effektnavne i oversigten. Hele effekten og intervallet kommer fra samme tekst som i Drop Table.
const effects: Record<FindId,string> = {
  charm: 'Hero XP', bone: 'Damage vs. Armor', signet: 'Keys from double-ring nodes',
  fang: 'Double kill credit', dew: 'Healing between fights',
  cloak: 'Ability recharge', keyring: 'Keep a Key',
  momentum: 'Attack bar after a kill', echo: 'Damage vs. low HP', thorns: 'Armor reflected',
};

export interface Find {
  id: FindId;
  stone: KeystoneId | null;
  name: string;
  source: ZdId;
  chance: number;
  owned: boolean;
  icon: string;
  title: string;
  possible: string;
  line: RollLine;
}

export function collection(s: GameState) {
  const relics: Find[] = [], stones: Find[] = [];
  for (const d of ZDUNGEONS) {
    const open = zdOpen(s,d.id);
    for (const id of d.relics) {
      const owned = (s.zd.relics[id] ?? 0) > 0;
      if (!open && !owned) continue;
      const r = relicDef(id);
      relics.push({
        id, owned, name: r.name, source: d.id, chance: r.chance, stone: null,
        title: effects[id], icon: 'relic-' + id, possible: relicRangeText(id), line: relicLine(id,rollOf(s,id)),
      });
    }
    const id = d.keystone;
    if (id && (open || s.zd.keystones[id])) {
      const k = keystoneDef(id);
      stones.push({
        id, owned: !!s.zd.keystones[id], name: k.name, source: d.id, chance: k.chance, stone: id,
        title: effects[id], icon: 'keystone-' + id, possible: keystoneRollText(s,id,false), line: stoneLine(s,id),
      });
    }
  }
  return { relics, stones };
}

export function filtered(items: Find[], filter: Filter) {
  return items.filter(item => filter === 'all' || item.owned === (filter === 'found'));
}

export function setProgress(s: GameState, source: ZdId) {
  const total = zdUniques(source), count = zdCollected(s,source);
  return { total, count, left: total - count };
}

export function lastDrops(s: GameState, items: Find[]) {
  return items.filter(i => !i.owned && zdDef(i.source).keystone && setProgress(s,i.source).left === 1);
}

export const wearer = (s: GameState, id: KeystoneId) => s.heroes.find(h => h.keystone === id);

export function transfer(s: GameState, id: KeystoneId, hero: Hero) {
  const owner = wearer(s,id);
  const remove = hero === owner;
  const action = remove ? 'Remove' : owner ? (hero.keystone ? 'Swap' : 'Move') : hero.keystone ? 'Replace' : 'Equip';
  const blocked = [hero,owner].find(h => h && h.fight.mode !== 'farm');
  // Samme fordeling som equipKeystone. Vis begge heltes ændringer, før spilleren bekræfter et bytte.
  const changes = [{ hero, after: remove ? null : id }];
  if (owner && !remove) changes.push({ hero: owner, after: hero.keystone });
  return { action, changes, blocked, next: remove ? null : id };
}
