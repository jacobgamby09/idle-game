import { describe, expect, it } from 'vitest';
import { ABILITY, abilityRun, newGame } from '../../core/index';
import { abilityState } from './abilityState';

describe('Abilities i Overview', () => {
  it('følger antal normale slag og fremhæver slaget før Power Strike', () => {
    const f = newGame(29).heroes[0]!.fight;
    const r = abilityRun(f);
    r.hits = 2;
    expect(abilityState('power', f, 1).label).toBe('In 3 hits');
    r.hits = ABILITY.power.every - 1;
    expect(abilityState('power', f, 1)).toEqual({ fill: 1, label: 'Next hit' });
  });

  it('viser kamptid med cooldownbonus og Iron Skins varighed uden bonus', () => {
    const f = newGame(29).heroes[0]!.fight;
    const r = abilityRun(f);
    r.flurry = ABILITY.flurry.cd / 2;
    r.skinOn = 2;
    expect(abilityState('flurry', f, 2)).toEqual({ fill: .5, label: '2.0 s' });
    expect(abilityState('skin', f, 2)).toEqual({ fill: .5, label: 'Active · 2.0 s' });
    r.skinOn = 0;
    expect(abilityState('skin', f, 2).label).toBe('Ready');
  });

  it('skelner mellem Second Winds nedkøling på Atlas og én brug i en dungeon', () => {
    const f = newGame(29).heroes[0]!.fight;
    const r = abilityRun(f);
    r.wind = 20;
    expect(abilityState('wind', f, 2).label).toBe('10.0 s');
    f.mode = 'dungeon';
    expect(abilityState('wind', f, 2).label).toBe('Ready');
    r.windUsed = true;
    expect(abilityState('wind', f, 2).label).toBe('Used');
    expect(abilityState('plunder', f, 2).reason).toBeTruthy();
  });

  it('holder pause ved årer og barrikader, men følger kampen mod minebossen', () => {
    const f = newGame(29).heroes[0]!.fight;
    f.mode = 'mine';
    expect(abilityState('bash', f, 1).label).toBe('Paused');
    f.boss = 'boss';
    f.wall = 1;
    expect(abilityState('execute', f, 1).label).toBe('Paused');
    f.wall = 0;
    f.phase = 'fight';
    expect(abilityState('execute', f, 1).label).toBe('Passive');
    abilityRun(f).lust = ABILITY.lust.every * 2;
    expect(abilityState('lust', f, 1).label).toBe('2/5 stacks');
    f.phase = 'dead';
    expect(abilityState('execute', f, 1).label).toBe('Paused');
  });
});
