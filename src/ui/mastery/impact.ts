import { atlasNode, isAtlasNode, type BonusKind, type GameState } from '../../core/index';
import type { IconName } from '../Icon.svelte';
import { improves, type MedalBook, type Trophy } from './collection';

type Stat = Exclude<BonusKind,'power'>;
export const stats: Record<Stat, { name: string; icon: IconName; color: string }> = {
  damage: {name:'Damage',icon:'sword',color:'#ffb18e'},
  health: {name:'Health',icon:'heart',color:'#ff98af'},
  block: {name:'Armor',icon:'shield',color:'#a7c7ff'},
  pierce: {name:'Pierce',icon:'aflurry',color:'#c6b0ff'},
  gold: {name:'Gold',icon:'coin',color:'#ffda90'},
  loot: {name:'Gear drops',icon:'crate',color:'#82e8cd'},
  xp: {name:'XP',icon:'star',color:'#91bbff'},
  speed: {name:'Attack speed',icon:'wind',color:'#9bdbff'},
};
export const amount = (n: number, stat: BonusKind) => {
  const sign = n > .00001 ? '+' : '';
  return stat === 'speed' ? sign + n.toFixed(2) + '/s' : sign + Math.round(n * 1000) / 10 + '%';
};
export const contribution = (t: Trophy, tier = t.tier) => amount(t.def.step * tier,t.def.bonus);
export const attribute = (t: Trophy) => t.def.bonus === 'power' ? 'Damage & Health' : stats[t.def.bonus].name;
export function defaultTarget(book: MedalBook) {
  return book.pending.find(t => !t.members.length) ?? book.gold.find(t => !t.members.length);
}

/** Brug heltens faktiske opgave. En prognose er aldrig i sig selv en aktiv kamp. */
export function farming(s: GameState, t: Trophy) {
  if (!t.def.art) return [];
  return s.heroes.flatMap(h => {
    if (h.fight.mode !== 'farm' || !isAtlasNode(h.target)) return [];
    const node = atlasNode(h.target);
    return node.size !== 'landmark' && node.look === t.def.art ? [h.name + ' at ' + node.name] : [];
  });
}

/** Én konkret handling ad gangen. Kun det sidste manglende monster kan udløse et sæt.
 * Når spillet har meldt en gevinst, vises de faktiske trin baglæns fra den nye sum. */
export function impact(book: MedalBook, target?: Trophy, earned: string[] = []) {
  const completed = earned.length > 0;
  const ids = completed ? earned : target && !target.done && !target.members.length
    ? [target.id,...target.linked.map(d => d.id)] : [];
  const changed = book.visible.filter(t => ids.includes(t.id));
  const rows = (Object.keys(stats) as Stat[]).map(key => {
    const current = book.bonuses[key];
    const sources = book.visible.filter(t => improves(t.def.bonus,key) && (t.tier || changed.includes(t)));
    const gain = changed.filter(t => improves(t.def.bonus,key)).reduce((sum,t) => sum + t.def.step,0);
    return {
      key, ...stats[key], sources, gain, current,
      before: completed ? current - gain : current,
      after: completed ? current : current + gain,
    };
  }).filter(r => r.current || r.gain);
  return { rows, changed, completed };
}
export type Impact = ReturnType<typeof impact>;
export type BonusLine = Impact['rows'][number];

export const totalText = (r: BonusLine) => amount(r.current,r.key);
export const setHint = (t: Trophy) => {
  if (t.done) return 'All monsters at Gold';
  const left = t.members.filter(m => m.tier <= t.tier);
  if (left.length === 1 && left[0]!.visible) return left[0]!.name + ' needs ' + t.next;
  return left.length === 1 ? 'One undiscovered monster' : left.length + ' monsters need ' + t.next;
};
