import { beforeEach, describe, expect, it } from 'vitest';
import { lastDrop, resetStats, statsEvent } from './stats.svelte';

beforeEach(resetStats);

describe('Overview · seneste gearfund', () => {
  it('holder heltenes fund adskilt og bevarer det seneste, når der ikke falder gear', () => {
    statsEvent({ t: 'newTier', slot: 'weapon', tier: 1 });
    statsEvent({ t: 'milestone', hero: 'one', mob: 'lodge', step: 5, gold: 5, drop: 'weapon:1' });
    statsEvent({ t: 'kill', hero: 'two', mob: 'lodge', xp: 14, gold: 5, drop: 'weapon:1' });
    statsEvent({ t: 'kill', hero: 'one', mob: 'lodge', xp: 14, gold: 5, drop: null });
    expect(lastDrop.one).toEqual({ key: 'weapon:1', newTier: true });
    expect(lastDrop.two).toEqual({ key: 'weapon:1', newTier: false });
  });

  it('nulstiller både gearfund og markeringen af ny rekord efter et tidsspring', () => {
    statsEvent({ t: 'kill', hero: 'two', mob: 'lodge', xp: 14, gold: 5, drop: 'weapon:1' });
    statsEvent({ t: 'newTier', slot: 'weapon', tier: 2 });
    resetStats();
    expect(lastDrop.two).toBeUndefined();
    statsEvent({ t: 'kill', hero: 'one', mob: 'lodge', xp: 14, gold: 5, drop: 'weapon:2' });
    expect(lastDrop.one?.newTier).toBe(false);
  });
});
