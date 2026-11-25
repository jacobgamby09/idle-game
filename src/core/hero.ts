import { fillSlots } from './ability';
import { ASCENSION, CRIT, HERO_BASE, HERO_NAMES, SKILLS, STAR, levelCap, levelMult, xpToNext, type SkillId } from './data';
import { ascensionPower } from './ascension';
import { slotStat } from './gear';
import { masteryBonus } from './mastery';
import { mountCharge, mountPower, seatMounts } from './mount';
import { damageMult, healthMult } from './shop';
import { newHero, type GameState, type Hero } from './state';

export interface HeroStats {
  damage: number;
  maxHp: number;
  /** Angreb pr. sekund. */
  speed: number;
  /** Ganger mobbens dropchance. Kommer fra skillen Fortune. */
  lootMult: number;
  /** Heltens Armor (hed Block til 21. nov. 2026): fast tal, der trækkes fra hvert slag, helten får. Kommer fra Shield og ganges op af level, heltens ascension og mastery. */
  block: number;
  /** Chancen for et kritisk slag, og hvad det ganger slaget med. Kommer fra skill points. */
  critChance: number;
  critMult: number;
  /** Andel af fjendens Armor, helten ignorerer. Kommer fra mastery. */
  pierce: number;
  /** Charge: hvad det første slag i hver kamp ganges med. 1 uden mount. */
  charge: number;
}

const STEP = Object.fromEntries(SKILLS.map(k => [k.id, k.step])) as Record<SkillId, number>;

/**
 * Heltens afledte tal. Det fælles gear giver grundtallene, og heltens level ganger Damage og Health op.
 * En ny helt på level 1 starter derfor med alt det, gearet giver. Heltens skill points, heltens egen ascension, trofæer fra mastery, Gold-shoppen
 * og det mount, helten rider, ganges på.
 */
export function heroStats(s: GameState, h: Hero): HeroStats {
  const mult = levelMult(h.level), t = h.build.points, m = masteryBonus(s), mount = 1 + mountPower(s, h);
  // En stjerne giver sit eget tillæg oven i skillens points.
  const st = h.stars;
  // Ascensionen er heltens egen: hvert level ganger dens Damage og Health.
  const asc = ascensionPower(h);
  return {
    damage: (HERO_BASE.damage + slotStat(s, 'weapon')) * mult * (1 + STEP.might * t.might + STAR.might.value * st.might) * asc * (1 + m.damage + m.power) * damageMult(s) * mount,
    maxHp: (HERO_BASE.health + slotStat(s, 'armor')) * mult * (1 + STEP.vigor * t.vigor + STAR.vigor.value * st.vigor) * asc * (1 + m.health + m.power) * healthMult(s) * mount,
    // Level giver ikke attack speed. Den kommer fra amuletten, Haste og mastery som faste tillæg.
    speed: HERO_BASE.speed + slotStat(s, 'amulet') + STEP.haste * t.haste + STAR.haste.value * st.haste + m.speed,
    lootMult: 1 + STEP.fortune * t.fortune + STAR.fortune.value * st.fortune + m.loot,
    // Heltens Armor: Shield ganget op af level, heltens ascension og mastery. Shop, skill points og mount rører den ikke.
    block: slotStat(s, 'shield') * mult * (ASCENSION.armor ? asc : 1) * (1 + m.block),
    critChance: CRIT.chance + STEP.precision * t.precision + STAR.precision.value * st.precision,
    critMult: CRIT.mult + STEP.ferocity * t.ferocity + STAR.ferocity.value * st.ferocity,
    pierce: Math.min(1, m.pierce),
    charge: mountCharge(s, h),
  };
}

export function findHero(s: GameState, id: string): Hero {
  const h = s.heroes.find(x => x.id === id);
  if (!h) throw new Error('Unknown hero: ' + id);
  return h;
}

/** Tilføjer en helt på level 1. Den starter på worldens første mob og får et mount, hvis et står uden rytter. */
export function addHero(s: GameState, name?: string, target?: string): Hero {
  const n = s.heroes.length + 1;
  const h = newHero('hero-' + n, name ?? HERO_NAMES[n - 1] ?? 'Hero ' + n, target);
  s.heroes.push(h);
  seatMounts(s);
  // En ny helt får de abilities, der er låst op, i sine slots.
  fillSlots(s, h);
  return h;
}

/**
 * Giver XP med det samme. Returnerer antal nye levels (hvert level gør helten stærkere, se LEVEL_BONUS).
 * Helten har et loft for sit level (levelCap): ved loftet tæller XP ikke.
 */
export function gainXp(h: Hero, amount: number): number {
  // Ved loftet stiger helten ikke mere, og XP går tabt, til den ascender.
  const cap = levelCap(h.ascensions);
  if (h.level >= cap) return 0;
  h.xp += amount;
  h.ascXp += amount;
  let levels = 0;
  while (h.level < cap && h.xp >= xpToNext(h.level)) {
    h.xp -= xpToNext(h.level);
    h.level++;
    levels++;
  }
  if (h.level >= cap) h.xp = 0;
  return levels;
}
