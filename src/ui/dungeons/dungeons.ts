import {
  ATLAS_NODES, ZDUNGEONS, canEnterDelve, isMountEnemy, keystoneDef, relicDef, rollOf, zdCollected, zdDef,
  zdFree, zdOpen, zdRoomCount, zdUniques, zdWait, type GameState, type Hero, type ZdId,
} from '../../core/index';
import { keystoneRollText, relicLine, relicRangeText, stoneLine } from '../labels';

export const worlds: Record<ZdId, { short: string; tone: string }> = {
  burrow: { short: 'Burrow', tone: '#9cf2c4' },
  crypt: { short: 'Crypt', tone: '#91d9ff' },
  grove: { short: 'Grove', tone: '#c7a6ff' },
  vault: { short: 'Vault', tone: '#ffac79' },
};
export const pct = (n: number) => +(100 * n).toFixed(2) + '%';
export const landmark = (id: ZdId) => ATLAS_NODES.find(n => n.opens === id)!;

export function trophies(s: GameState, id: ZdId) {
  const d = zdDef(id);
  const items = d.relics.map(key => {
    const r = relicDef(key);
    const q = rollOf(s,key);
    return {
      icon: 'relic-' + key, name: r.name, chance: r.chance, stone: false,
      owned: !!s.zd.relics[key], q, line: relicLine(key,q).val, range: relicRangeText(key),
    };
  });
  if (d.keystone) {
    const k = keystoneDef(d.keystone);
    const q = rollOf(s,k.id);
    items.push({
      icon: 'keystone-' + k.id, name: k.name, chance: k.chance, stone: true,
      owned: !!s.zd.keystones[k.id], q, line: stoneLine(s,k.id,q).val, range: keystoneRollText(s,k.id,false),
    });
  }
  return items;
}

export function destinations(s: GameState, missing: boolean) {
  return ZDUNGEONS.filter(d => !missing || (zdOpen(s,d.id) && zdCollected(s,d.id) < zdUniques(d.id)));
}

export function activity(h: Hero) {
  const f = h.fight;
  if (f.phase === 'dead') return 'Reviving';
  if (f.delve) return worlds[f.delve].short + ' · ' + (f.room && f.room > zdRoomCount(f.delve) ? 'Boss' : 'Room ' + f.room);
  if (f.mode === 'mine') return f.boss ? 'Mine Boss' : 'Mining';
  if (f.mode === 'boss') return 'Boss fight';
  if (h.auto) return 'Auto · ' + worlds[h.auto].short;
  return 'Farming';
}

/** Kernen afgør, om der er adgang. Vis forskellen på manglende og reserverede Keys. */
export function entryBlock(s: GameState, h: Hero, id: ZdId) {
  if (canEnterDelve(s,h,id)) return '';
  const f = h.fight;
  if (!zdOpen(s,id)) return 'Locked';
  if (f.delve) return h.name + ' · ' + zdDef(f.delve).name;
  if (f.mode === 'boss' || f.mode === 'dungeon' || (f.mode === 'mine' && f.boss)) return h.name + ' is in a fight';
  if (f.phase === 'dead') return h.name + ' is reviving';
  if ((f.next && isMountEnemy(f.next)) || (f.enemy && isMountEnemy(f.enemy.id))) return 'Catch the mount first';
  if (zdFree(id) && zdWait(s,id) > 0) return 'On cooldown';
  return s.zd.keys ? 'All Keys in use' : 'No Keys';
}
