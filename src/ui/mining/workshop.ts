import {
  DEPTHS, FORGE, MINE_UPS, canChallengeMineBoss, canForge, depthOpen, forgeCost, forgeLevel, forgeMult,
  mergeCap, mineBossClear, mineBossDef, mineBossStatus, mineDamage, mobDef, socketOpen, veinHp,
  type DepthDef, type GameState, type GemId, type Hero, type SlotDef, type SlotId,
} from '../../core/index';

export const metals = ['#ffb683', '#b6dafe', '#d2afff'];
export const upgrades = MINE_UPS.filter(u => u.pay === 'ore');
export const levels = [
  { at: FORGE.socket, label: 'Gem socket', tier: null },
  ...FORGE.caps.filter(([at]) => at > 0).map(([at,tier]) => ({ at, label: 'Merge cap T' + tier, tier })),
].sort((a,b) => a.at - b.at).map((m,i,sorted) => {
  const from = sorted[i-1]?.at ?? 0;
  return { ...m, steps: Array.from({ length: m.at - from }, (_,j) => from + j + 1) };
});
const all: Record<SlotId,string> = { weapon: 'All weapons', armor: 'All chest gear', amulet: 'All amulets', shield: 'All shields' };

export const stationed = (h: Hero, n: number) => h.fight.mode === 'mine' && !h.fight.boss && h.mine === n;
export function task(h: Hero) {
  const f = h.fight;
  if (f.phase === 'dead') return 'Reviving';
  if (f.mode === 'mine') return f.boss ? mineBossDef(f.boss).name : 'Mining · Floor ' + h.mine;
  if (f.mode === 'boss') return 'Boss attempt';
  if (f.mode === 'dungeon') return 'Dungeon run';
  return mobDef(h.target).name;
}

/** Kun den næste låste etage nævnes. Vælg helten til et bossforsøg på samme måde som i Mining. */
export function floors(s: GameState) {
  return DEPTHS.filter(d => depthOpen(s,d.depth));
}
export function floorInfo(s: GameState, d: DepthDef) {
  const n = d.depth, hp = veinHp(n), count = s.mine.veins[n-1] ?? 0;
  const fighter = s.heroes.find(h => h.fight.mode === 'mine' && h.fight.boss === d.boss.id);
  const miners = s.heroes.filter(h => stationed(h,n));
  const status = mineBossStatus(s,n);
  const best = status === 'ready' && !fighter ? s.heroes.filter(h => canChallengeMineBoss(s,h,n))
    .map(h => ({ h, left: mineBossClear(s,h,n).left })).sort((a,b) => b.left - a.left)[0]?.h : undefined;
  return { d, n, hp, count, fighter, miners, status, best, swings: Math.ceil(hp / mineDamage(s)), stock: s.mine.ores[n-1] ?? 0 };
}
export type Floor = ReturnType<typeof floorInfo>;

export function plan(s: GameState, slot: SlotDef) {
  const id = slot.id;
  const level = forgeLevel(s,id), cost = forgeCost(s,id);
  const gemId = s.mine.sockets[id];
  const gem = gemId ? s.mine.gems[gemId] : undefined;
  const shut = !!cost && cost.ore >= s.mine.depth;
  const next = levels.find(l => l.at > level);
  return {
    ...slot, level, cost, shut, gem, next, remaining: next ? next.at - level : 0,
    cap: mergeCap(s,id), socket: socketOpen(s,id),
    can: !shut && canForge(s,id), all: all[id], bonus: Math.round((forgeMult(s,id) - 1) * 100),
    after: Math.round(Math.min(FORGE.max, level+1) * FORGE.step * 100),
  };
}
export type Plan = ReturnType<typeof plan>;
export const seat = (s: GameState, slots: readonly SlotDef[], id: GemId) => slots.find(x => s.mine.sockets[x.id] === id);
