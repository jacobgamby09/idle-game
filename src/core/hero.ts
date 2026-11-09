import { HERO_BASE, POINTS_PER_LEVEL, STAT_EFFECT, xpToNext, type StatId } from './data';
import { slotBonus } from './gear';
import { newHero, type GameState, type Hero } from './state';

export interface HeroStats {
  damage: number;
  maxHp: number;
  /** Angreb pr. sekund. */
  speed: number;
  /** Ganger mobbens dropchance, fx 1.06 med 2 Luck. */
  lootMult: number;
}

/** Heltens afledte tal med stats og den fælles gear-bonus regnet med. */
export function heroStats(s: GameState, h: Hero): HeroStats {
  const st = h.stats;
  return {
    damage: (HERO_BASE.damage + STAT_EFFECT.strength * st.strength) * (1 + slotBonus(s, 'weapon')),
    maxHp: (HERO_BASE.health + STAT_EFFECT.vitality * st.vitality) * (1 + slotBonus(s, 'armor')),
    // Agility og amulet lægges sammen (ikke ganges), så attack speed ikke løber løbsk.
    speed: HERO_BASE.speed * (1 + STAT_EFFECT.agility * st.agility + slotBonus(s, 'amulet')),
    lootMult: 1 + STAT_EFFECT.luck * st.luck,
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

/** Giver XP med det samme. Returnerer antal nye levels (hvert level giver stat points). */
export function gainXp(h: Hero, amount: number): number {
  h.xp += amount;
  let levels = 0;
  while (h.xp >= xpToNext(h.level)) {
    h.xp -= xpToNext(h.level);
    h.level++;
    h.points += POINTS_PER_LEVEL;
    levels++;
  }
  return levels;
}

/** Fordeler op til n stat points. Returnerer, hvor mange der blev brugt. */
export function allocate(h: Hero, stat: StatId, n = 1): number {
  const k = Math.max(0, Math.min(Math.floor(n), h.points));
  h.stats[stat] += k;
  h.points -= k;
  return k;
}
