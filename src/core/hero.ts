import { fillSlots } from './ability';
import { ASCENSION, CRIT, HERO_BASE, HERO_NAMES, RUNS, SKILLS, STAR, autoLevels, levelBonus, levelCap, levelMult, xpToNext, type SkillId } from './data';
import { ascensionPower } from './ascension';
import { cardFx } from './cards';
import { accountPower, gemBonus } from './forge';
import { slotStat } from './gear';
import { masteryBonus } from './mastery';
import { mountCharge, mountPower, seatMounts } from './mount';
import { armorMult, critBonus, damageMult, healthMult, lootBonus, pierceBonus, quickness } from './shop';
import { emptyPoints, newHero, type GameState, type Hero } from './state';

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
  /** Leech: andel af heltens skade, den heler sig selv med (Emerald). */
  leech: number;
  /** Ability power: tillæg til det, heltens abilities gør (Sapphire). 0,05 er +5 %. */
  ap: number;
}

const NO_POINTS = emptyPoints();
/** Hvad ét point giver pr. skill, som tallene står lige nu (20-mobs runs lægger sine egne ind i SKILLS). */
const steps = (): Record<SkillId, number> => Object.fromEntries(SKILLS.map(k => [k.id, k.step])) as Record<SkillId, number>;

/**
 * Heltens afledte tal. Det fælles gear giver grundtallene, og heltens level ganger Damage og Health op.
 * En ny helt på level 1 starter derfor med alt det, gearet giver. Heltens skill points, heltens egen ascension, trofæer fra mastery, Gold-shoppen
 * og det mount, helten rider, ganges på.
 */
export function heroStats(s: GameState, h: Hero): HeroStats {
  // Version 92: uden skill points giver heltens level en fast bonus til Damage og Health (levelBonus), og points tæller ikke.
  const lb = levelBonus(h.level);
  const STEP = steps(), mult = levelMult(h.level), t = autoLevels() ? NO_POINTS : h.build.points, m = masteryBonus(s), mount = RUNS.on ? 1 : 1 + mountPower(s, h);
  // En stjerne giver sit eget tillæg oven i skillens points.
  const st = h.stars;
  // Ascensionen er heltens egen: hvert level ganger dens Damage og Health.
  const asc = ascensionPower(h);
  // Total Ascensions (Core Loop 2.0) er kontoens: alle heltes ascensions tilsammen løfter alle heltes Damage og Health.
  const acct = accountPower(s);
  // Kort (Cards & Booster Packs): Quickstep ganger farten, og crit-skade og Ability power lægges til. Resten kommer gennem shoppens funktioner.
  const cf = cardFx(s);
  return {
    damage: (HERO_BASE.damage + slotStat(s, 'weapon')) * lb.dmg * (1 + STEP.might * t.might + STAR.might.value * st.might) * asc * (1 + m.damage + m.power) * damageMult(s) * mount * acct,
    maxHp: (HERO_BASE.health + slotStat(s, 'armor')) * lb.hp * (1 + STEP.vigor * t.vigor + STAR.vigor.value * st.vigor) * asc * (1 + m.health + m.power) * healthMult(s) * mount * acct,
    // Level giver ikke attack speed. Den kommer fra amuletten, Haste og mastery som faste tillæg.
    speed: (HERO_BASE.speed + slotStat(s, 'amulet') + STEP.haste * t.haste + STAR.haste.value * st.haste + m.speed + quickness(s)) * (1 + cf.aspd),
    lootMult: 1 + STEP.fortune * t.fortune + STAR.fortune.value * st.fortune + m.loot + lootBonus(s),
    // Heltens Armor: Shield ganget op af level, heltens ascension og mastery. Skill points og mount rører den ikke, og i shoppen kun Fortify (Core Loop 2.0).
    block: slotStat(s, 'shield') * mult * (ASCENSION.armor ? asc : 1) * (1 + m.block) * armorMult(s),
    // Gems fra minen (Core Loop 2.0) lægger til crit og giver Leech og Ability power. Uden et Socket er de 0.
    critChance: CRIT.chance + STEP.precision * t.precision + STAR.precision.value * st.precision + gemBonus(s, 'topaz') + critBonus(s),
    critMult: CRIT.mult + STEP.ferocity * t.ferocity + STAR.ferocity.value * st.ferocity + gemBonus(s, 'ruby') + cf.critDmg,
    pierce: Math.min(1, m.pierce + pierceBonus(s)),
    // Mounts er sat på pause i 20-mobs runs.
    charge: RUNS.on ? 1 : mountCharge(s, h),
    leech: gemBonus(s, 'emerald'),
    ap: gemBonus(s, 'sapphire') + cf.ap,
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
