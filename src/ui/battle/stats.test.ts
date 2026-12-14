import { beforeEach, describe, expect, it, vi } from 'vitest';
import { game } from '../game.svelte';
import { lastDrop, rates, resetStats, statsEvent, stepRates } from './stats.svelte';

vi.mock('../game.svelte', () => ({
  game: { time: 0, heroes: [{ id: 'one' }, { id: 'two' }] },
}));

beforeEach(() => {
  game.time = 0;
  resetStats();
});

describe('Overview · udbytte pr. minut', () => {
  it('adskiller heltenes udbytte og tæller bonusguld uden ekstra drab', () => {
    game.time = 20;
    statsEvent({ t: 'kill', hero: 'one', mob: 'lodge', xp: 14, gold: 5, drop: null });
    statsEvent({ t: 'milestone', hero: 'one', mob: 'lodge', step: 5, gold: 5, drop: 'weapon:1' });
    statsEvent({ t: 'vein', hero: 'two', depth: 1, kind: 'rich', ore: 4 });
    stepRates(.5);
    expect(rates.one).toEqual({ xp: 42, gold: 30, kills: 3, ore: 0 });
    expect(rates.two).toEqual({ xp: 0, gold: 0, kills: 0, ore: 12 });
    expect(lastDrop.one?.key).toBe('weapon:1');
  });

  it('bruger spiltid til det rullende minut og starter forfra efter et tidsspring', () => {
    game.time = 10;
    statsEvent({ t: 'vein', hero: 'two', depth: 1, kind: 'vein', ore: 2 });
    game.time = 50;
    statsEvent({ t: 'vein', hero: 'two', depth: 1, kind: 'vein', ore: 3 });
    game.time = 71;
    stepRates(.5);
    expect(rates.two?.ore).toBe(3);
    game.time += 3600;
    resetStats();
    expect(rates.two).toBeUndefined();
    game.time += 30;
    statsEvent({ t: 'vein', hero: 'two', depth: 2, kind: 'vein', ore: 3 });
    stepRates(.5);
    expect(rates.two?.ore).toBe(6);
  });
});
