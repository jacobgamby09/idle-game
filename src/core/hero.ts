import { HERO_BASE, TRAITS, levelMult, xpToNext, type TraitId } from './data';
import { slotStat } from './gear';
import { masteryBonus } from './mastery';
import { newHero, type GameState, type Hero } from './state';

export interface HeroStats {
  damage: number;
  maxHp: number;
  /** Angreb pr. sekund. */
  speed: number;
  /** Ganger mobbens dropchance. Kommer fra traitten Fortune. */
  lootMult: number;
}

const STEP = Object.fromEntries(TRAITS.map(t => [t.id, t.step])) as Record<TraitId, number>;

/**
 * Heltens afledte tal. Det fælles gear giver grundtallene, og heltens level ganger Damage og Health op.
 * En ny helt på level 1 starter derfor med alt det, gearet giver. Traits fra ascension og trofæer fra mastery lægges ovenpå.
 */
export function heroStats(s: GameState, h: Hero): HeroStats {
  const mult = levelMult(h.level), t = h.ascension.traits, m = masteryBonus(s);
  return {
    damage: (HERO_BASE.damage + slotStat(s, 'weapon')) * mult * (1 + STEP.might * t.might) * (1 + m.damage + m.power),
    maxHp: (HERO_BASE.health + slotStat(s, 'armor')) * mult * (1 + STEP.vigor * t.vigor) * (1 + m.health + m.power),
    // Level giver ikke attack speed. Den kommer fra amuletten, Haste og mastery som faste tillæg.
    speed: HERO_BASE.speed + slotStat(s, 'amulet') + STEP.haste * t.haste + m.speed,
    lootMult: 1 + STEP.fortune * t.fortune + m.loot,
  };
}

export function findHero(s: GameState, id: string): Hero {
  const h = s.heroes.find(x => x.id === id);
  if (!h) throw new Error('Unknown hero: ' + id);
  return h;
}

/** Tilføjer en helt. Hvordan helte låses op, er ikke besluttet endnu. */
export function addHero(s: GameState, name: string, target?: string): Hero {
  const h = newHero('hero-' + (s.heroes.length + 1), name, target);
  s.heroes.push(h);
  return h;
}

/** Giver XP med det samme. Returnerer antal nye levels (hvert level gør helten stærkere, se LEVEL_BONUS). */
export function gainXp(h: Hero, amount: number): number {
  h.xp += amount;
  let levels = 0;
  while (h.xp >= xpToNext(h.level)) {
    h.xp -= xpToNext(h.level);
    h.level++;
    levels++;
  }
  return levels;
}
