import { ABILITY, type AbilityId, type Fight } from '../../core/index';

export const abilityColor: Record<AbilityId, string> = {
  power: '#ffcb79', flurry: '#91d6ff', wind: '#76ebc3', bash: '#c4afff', lust: '#ff958c',
  rush: '#7de5f4', skin: '#9ebfff', execute: '#ffa281', plunder: '#ffd974',
};

type Readout = { fill: number; label: string; reason?: string };

/** Viser kun kampens egne tællere. En ring kan følge slag, kamptid, stacks eller en engangseffekt. */
export function abilityState(id: AbilityId, f: Fight, speed: number): Readout {
  const r = f.ab;
  const paused = (reason: string) => ({ fill: 0, label: 'Paused', reason });
  if (f.mode === 'mine' && (!f.boss || f.wall)) return paused('Combat abilities pause while mining veins.');
  if (f.phase === 'dead') return paused('Waiting for the hero to revive.');
  const ready = { fill: 1, label: 'Ready' };
  const timer = (elapsed: number, duration: number) => {
    const left = (duration - elapsed) / speed;
    return left <= 0 ? ready : {
      fill: Math.max(0, elapsed / duration),
      label: `${(Math.ceil(left * 10) / 10).toFixed(1)} s`,
    };
  };
  switch (id) {
    case 'power': {
      const remaining = ABILITY.power.every - (r?.hits ?? 0);
      return remaining <= 1 ? { fill: 1, label: 'Next hit' }
        : { fill: 1 - remaining / ABILITY.power.every, label: `In ${remaining} hits` };
    }
    case 'flurry': return timer(r?.flurry ?? 0, ABILITY.flurry.cd);
    case 'bash': return timer(r?.bash ?? 0, ABILITY.bash.cd);
    case 'skin':
      if (r && r.skinOn > 0) return { fill: r.skinOn / ABILITY.skin.time, label: `Active · ${r.skinOn.toFixed(1)} s` };
      return timer(r?.skin ?? ABILITY.skin.cd, ABILITY.skin.cd);
    case 'lust': {
      const stacks = f.phase === 'fight' ? Math.min(ABILITY.lust.max, Math.floor((r?.lust ?? 0) / ABILITY.lust.every)) : 0;
      return { fill: stacks / ABILITY.lust.max, label: `${stacks}/${ABILITY.lust.max} stacks` };
    }
    case 'wind':
      if (f.mode !== 'farm') return r?.windUsed ? { fill: 0, label: 'Used' } : ready;
      return timer(ABILITY.wind.cd - (r?.wind ?? 0), ABILITY.wind.cd);
    case 'rush':
    case 'plunder':
      if (f.mode !== 'farm') return paused('Only applies to kills while farming.');
      return { fill: 1, label: 'Passive' };
    case 'execute': return { fill: 1, label: 'Passive' };
  }
}
