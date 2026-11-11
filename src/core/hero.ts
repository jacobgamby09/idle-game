import { HERO_BASE, LEVEL_GAIN, xpToNext } from './data';
import { slotBonus } from './gear';
import { newHero, type GameState, type Hero } from './state';

export interface HeroStats {
  damage: number;
  maxHp: number;
  /** Angreb pr. sekund. */
  speed: number;
  /** Ganger mobbens dropchance. Er 1, indtil der kommer kilder til loot chance (fx traits). */
  lootMult: number;
}

/** Heltens afledte tal: faste tal pr. level med den fælles gear-bonus regnet med. */
export function heroStats(s: GameState, h: Hero): HeroStats {
  const lv = h.level - 1;
  return {
    damage: (HERO_BASE.damage + LEVEL_GAIN.damage * lv) * (1 + slotBonus(s, 'weapon')),
    maxHp: (HERO_BASE.health + LEVEL_GAIN.health * lv) * (1 + slotBonus(s, 'armor')),
    // Level giver ikke attack speed. Den kommer fra amuletten.
    speed: HERO_BASE.speed * (1 + slotBonus(s, 'amulet')),
    lootMult: 1,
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

/** Giver XP med det samme. Returnerer antal nye levels (hvert level gør helten stærkere, se LEVEL_GAIN). */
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
