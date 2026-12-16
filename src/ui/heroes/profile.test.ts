import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  activeSet, addHero, equipCard, fmt, gainXp, giveCard, heroStats, mineDamage, newGame, setAtlas, setCards, setRuns,
  slotsOf, xpToNext,
} from '../../core/index';
import { heroDemo } from '../../../art/stjerneatlas/heroes';
import { assignment, forecast, gain, pc, profileStats, shared } from './profile';

beforeEach(() => setAtlas(true));
afterEach(() => { setAtlas(false); setCards(false); setRuns(false); });

describe('Company og heltenes udvikling', () => {
  it('venter med den fælles bonus til den er åben', () => {
    const s = heroDemo(1);
    expect(shared(s)).toBeNull();
    expect(forecast(s,0)).toMatchObject({ bonus:null, others:[] });
    expect(profileStats(s,s.heroes[0]!).main[0]!.sources.map(row => row.name)).not.toContain('Total Hero Levels');
  });

  it('tæller de eksisterende levels med, så snart helt nummer to kommer til', () => {
    const s = newGame(1);
    s.heroes[0]!.level = 19;
    expect(shared(s)).toBeNull();
    const bryn = addHero(s);
    expect(shared(s)!.levels).toBe(20);
    expect(pc(shared(s)!.power)).toBe('20%');
    gainXp(bryn,xpToNext(bryn.level));
    expect(pc(shared(s)!.mining)).toBe('21%');
    expect(profileStats(s,s.heroes[0]!).main[0]!.sources.at(-1)).toMatchObject({name:'Total Hero Levels',value:'×1.21'});
  });

  it('viser stadig hele holdets bidrag, når deres samlede level når fire cifre', () => {
    const s = heroDemo(4);
    for (const h of s.heroes) h.level = 250;
    expect(shared(s)!.levels).toBe(1000);
    for (const [i,h] of s.heroes.entries()) {
      expect(forecast(s,i)!.bonus!.levels).toBe(1001);
      expect(profileStats(s,h).main[0]!.value).toBe(fmt(heroStats(s,h).damage));
    }
  });

  it('viser effekten af Bryns næste level på begge helte og minen, uden at ændre spillet', () => {
    const s = heroDemo(2), before = JSON.stringify(s);
    const prediction = forecast(s,1)!;
    expect(JSON.stringify(s)).toBe(before);
    expect(prediction.personal.name).toBe('Bryn');
    expect(pc(shared(s)!.power)).toBe('93%');
    expect(pc(prediction.bonus!.mining)).toBe('94%');
    expect(fmt(prediction.others[0]!.damage.now)).toBe('6,103');
    expect(fmt(prediction.others[0]!.damage.after)).toBe('6,134');
    const bryn = s.heroes[1]!;
    expect(gainXp(bryn,xpToNext(bryn.level) - bryn.xp)).toBe(1);
    expect(prediction.personal.damage.after).toBe(heroStats(s,bryn).damage);
    expect(prediction.personal.health.after).toBe(heroStats(s,bryn).maxHp);
    expect(prediction.personal.armor.after).toBe(heroStats(s,bryn).block);
    expect(prediction.others[0]!.damage.after).toBe(heroStats(s,s.heroes[0]!).damage);
    expect(prediction.mining.after).toBe(mineDamage(s));
  });

  it('lægger Cards og Atlas sammen, før deres faktor ganges på', () => {
    const s = heroDemo(2);
    giveCard(s,'blade');
    expect(equipCard(s,'blade')).toBe(true);
    const damage = profileStats(s,s.heroes[0]!).main[0]!;
    expect(damage.sources).toContainEqual({ name:'Atlas + Cards', value:'×1.55', note:'Atlas +34% · Cards +21%' });
    const combined = damage.sources.reduce((n,r) =>
      r.value.startsWith('×') ? n * Number(r.value.slice(1)) : n + Number(r.value),0);
    expect(combined).toBeCloseTo(heroStats(s,s.heroes[0]!).damage);
    expect(fmt(combined)).toBe(damage.value);
  });

  it('giver samme adgang til bonusser på hele holdet og bruger det rigtige sæt i en Dungeon', () => {
    const s = heroDemo(4), luma = s.heroes[2]!;
    expect(s.heroes.map(h => assignment(h).area)).toEqual(['Atlas','Mine','Dungeon','Atlas']);
    expect(slotsOf(luma,activeSet(luma))).toEqual(['skin','bash','wind']);
    expect(forecast(s,2)!.others.map(x => x.name)).toEqual(['Aric','Bryn','Rowan']);
    for (const h of s.heroes) {
      const stats = profileStats(s,h);
      expect(stats.main.map(r => r.label)).toEqual(['Damage','Health','Attack speed','Armor']);
      expect(stats.more.map(r => r.label)).toEqual(['Crit chance','Crit damage','Pierce','Ability power']);
      expect(stats.more[1]!.value).toBe('×1.58');
    }
  });

  it('viser selv gevinster under ét point med decimaler ved første level', () => {
    const change = forecast(newGame(1),0)!.personal.damage;
    expect(change.after - change.now).toBeLessThan(1);
    expect(gain(change)).toBe('+' + (change.after - change.now).toFixed(2));
    expect(gain(forecast(heroDemo(2),1)!.personal.damage)).toBe('+66');
  });

  it('undlader låste og inaktive værdier i et nyt spil', () => {
    const s = newGame(1);
    const stats = profileStats(s,s.heroes[0]!);
    expect(stats.main.map(r => r.label)).toEqual(['Damage','Health','Attack speed']);
    expect(stats.more).toEqual([]);
  });
});
