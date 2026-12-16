// Mastery: en samling af trofæer, man optjener ved at gøre noget mange gange (kills pr. mob, merges, ascensions).
// Bosser er ikke med, fordi de kun kan slås én gang. De kan komme tilbage, når en boss kan slås én gang pr. prestige.
// Hvert trofæ har trin (Wood, Bronze, Silver, Gold), og hvert trin giver en lille, permanent bonus.
// Tællerne ligger for sig (state.mastery), så de kan overleve en prestige, selv om kills til bossernes krav nulstilles.
// Nye aktiviteter kan få deres egne trofæer ved at tilføje en definition her.
import { ATLAS, ATLAS_NODES, BOSSES, LOOP2, RUNS, MOBS, WORLDS, ZONES, unlockFloor } from './data';
import { conquered, nodeOpen } from './atlas';
import type { GameEvent } from './combat';
import type { GameState } from './state';

/**
 * Hvad et trofæ giver. `power` er både Damage og Health. `pierce` ignorerer en andel af fjendens Armor,
 * og `block` ganger heltens Armor op (den hed Block til 21. nov. 2026).
 */
export type BonusKind = 'damage' | 'health' | 'power' | 'speed' | 'loot' | 'gold' | 'xp' | 'pierce' | 'block';
export type MasteryGroup = 'mob' | 'set' | 'gear' | 'ascension';

export interface MasteryDef {
  id: string;
  group: MasteryGroup;
  name: string;
  /** Hvad der tælles, fx "kills" eller "merges". */
  unit: string;
  /** Zonen, trofæet hører til (mobs og zonens sæt). */
  zone?: string;
  /** Verdenen, et sæt for en hel verden hører til. */
  world?: number;
  /** Mob-id til grafikken. */
  art?: string;
  /** Hvor meget der skal til for hvert trin. */
  thresholds: readonly number[];
  bonus: BonusKind;
  /** Bonus pr. trin: en andel (0.025 = 2,5 %), eller angreb pr. sekund for `speed`. */
  step: number;
}

export const TIER_NAMES = ['Wood', 'Bronze', 'Silver', 'Gold'] as const;
/** Kills pr. trin for en mob. Det første trin kommer hurtigt, så systemet viser sig tidligt. */
const MOB_TIERS = [100, 1000, 5000, 10000] as const;
/**
 * Hver mob giver sin egen slags bonus, så samlingen spreder sig over mange knapper.
 * En mob med en egenskab giver svaret på den: Boar og Golem (Armor) giver Pierce, og Spider og Bat (Swift) giver heltens Armor (`block`).
 */
const MOB_BONUS: Record<string, [BonusKind, number]> = {
  slime: ['gold', 0.05], wolf: ['damage', 0.025], boar: ['pierce', 0.05],
  spider: ['block', 0.05], bear: ['damage', 0.025], treant: ['health', 0.025],
  bat: ['block', 0.05], golem: ['pierce', 0.05], wraith: ['loot', 0.005],
};

export const MASTERY: readonly MasteryDef[] = [
  ...ZONES.flatMap(z => [
    ...z.mobs.map((m): MasteryDef => {
      const [bonus, step] = MOB_BONUS[m.id] ?? ['gold', 0.025];
      return { id: 'mob:' + m.id, group: 'mob', name: m.name, unit: 'kills', zone: z.id, art: m.id, thresholds: MOB_TIERS, bonus, step };
    }),
    // Et sæt følger det laveste trin blandt zonens tre mobs.
    { id: 'set:' + z.id, group: 'set', name: z.name + ' set', unit: 'tier on all three', zone: z.id, thresholds: [1, 2, 3, 4], bonus: 'power', step: 0.02 } as MasteryDef,
  ]),
  // Sættet for en hel verden følger det laveste trin blandt alle verdenens mobs. Det er det sværeste trofæ.
  ...WORLDS.map((w): MasteryDef => ({
    id: 'set:world-' + w.id, group: 'set', name: w.name + ' set', unit: 'tier on every mob', world: w.id,
    thresholds: [1, 2, 3, 4], bonus: 'power', step: 0.03,
  })),
  { id: 'gear:merges', group: 'gear', name: 'Merges', unit: 'merges', thresholds: [10, 50, 200, 500], bonus: 'gold', step: 0.05 },
  // Trofæet tæller ascensions på tværs af helte. Trinene er sat efter, at en helt får ca. 9 i World 1.
  // Ascension giver selv XP, så trofæet giver noget andet: flere gear drops (en andel af mobbens dropchance, som Fortune).
  { id: 'ascension:count', group: 'ascension', name: 'Ascensions', unit: 'ascensions', thresholds: [1, 5, 12, 25], bonus: 'loot', step: 0.02 },
];

const BY_ID = new Map(MASTERY.map(d => [d.id, d]));
/** Om der findes et trofæ med dette id (Atlas: en node kan låne en figur, der ikke har sit eget trofæ). */
export const hasMastery = (id: string): boolean => BY_ID.has(id);
export function masteryDef(id: string): MasteryDef {
  const d = BY_ID.get(id);
  if (!d) throw new Error('Unknown mastery: ' + id);
  return d;
}

const tierOf = (count: number, thresholds: readonly number[]): number => {
  let t = 0;
  while (t < thresholds.length && count >= thresholds[t]!) t++;
  return t;
};

/**
 * Atlas: den ring, en mobs figur først ses i på kortet (blandt små noder og Notables). Spider står i Ring 1 (Spider Nook), selv om den hørte til Forest.
 * En figur, ingen node bruger, har ingen ring.
 */
const FIRST_RING = new Map<string, number>();
for (const n of ATLAS_NODES) if (n.size !== 'landmark') FIRST_RING.set(n.look, Math.min(FIRST_RING.get(n.look) ?? Infinity, n.band));
/**
 * Zonen, et trofæ står under i Mastery. Uden Atlas er det mobbens egen zone. På Atlas står en mob i den ring, dens figur først ses i
 * (version 93, Jacobs ønske: ringen vises som worldens zone med samme nummer, og sættet for en ring følger de mobs, der står i den).
 */
export function masteryZone(d: MasteryDef): string | undefined {
  if (!ATLAS.on || d.group !== 'mob' || !d.zone) return d.zone;
  const ring = FIRST_RING.get(d.art ?? ''), home = ZONES.find(z => z.id === d.zone);
  if (!ring || !home) return d.zone;
  const zones = ZONES.filter(z => z.world === home.world);
  return zones[Math.min(zones.length, ring) - 1]?.id ?? d.zone;
}

/** De mobs, et sæt dækker: zonens (på Atlas: ringens), eller alle i verdenen. */
export function setMobs(d: MasteryDef) {
  if (d.zone) return MOBS.filter(m => masteryZone(masteryDef('mob:' + m.id)) === d.zone);
  const zones = new Set(ZONES.filter(z => z.world === d.world).map(z => z.id));
  return MOBS.filter(m => zones.has(m.zone));
}

/** Hvor mange der er talt for et trofæ. For et sæt er det det laveste trin blandt dets mobs. */
export function masteryCount(s: GameState, d: MasteryDef): number {
  const key = d.id.slice(d.id.indexOf(':') + 1);
  switch (d.group) {
    case 'mob': return s.mastery.kills[key] ?? 0;
    case 'gear': return s.mastery.merges;
    case 'ascension': return s.mastery.ascensions;
    case 'set': return Math.min(...setMobs(d).map(m => tierOf(s.mastery.kills[m.id] ?? 0, MOB_TIERS)));
  }
}

/** Trinnet for et trofæ: 0 er ikke optjent, og 4 er Gold. */
export const masteryTier = (s: GameState, d: MasteryDef): number => tierOf(masteryCount(s, d), d.thresholds);

/** Den samlede bonus fra alle trofæer. Bonusserne lægges sammen, de ganges ikke. */
export function masteryBonus(s: GameState): Record<BonusKind, number> {
  const out: Record<BonusKind, number> = { damage: 0, health: 0, power: 0, speed: 0, loot: 0, gold: 0, xp: 0, pierce: 0, block: 0 };
  // Kills tælles fra start, men trofæerne giver først noget, når Mastery er åben, så intet virker, før spilleren har set det.
  if (!masteryUnlocked(s)) return out;
  for (const d of MASTERY) {
    const t = masteryTier(s, d);
    if (t) out[d.bonus] += d.step * t;
  }
  return out;
}

/** Trofæer optjent og mulige i alt, talt i trin. */
export function masteryTotals(s: GameState): { earned: number; total: number } {
  let earned = 0, total = 0;
  for (const d of MASTERY) { earned += masteryTier(s, d); total += d.thresholds.length; }
  return { earned, total };
}

/** Mastery viser sig, når dens floor i dungeonen er klaret. Kills tælles fra start, så de første trofæer kan stå klar, når den åbner. */
// I Core Loop 2.0 tæller trofæerne fra start, og skærmen viser sig ved det første trofæ (`open` sættes i addMastery).
// 20-mobs runs: Mastery åbner, første gang en mob er klaret 20/20 (zoneClear i combat.ts). Kills tælles fra start.
export const masteryUnlocked = (s: GameState): boolean => (RUNS.on ? s.mastery.open : LOOP2.on || s.mastery.open || s.dungeon.record >= unlockFloor('mastery'));

/** Om et trofæ skal vises endnu. Listen bliver længere, når zoner og aktiviteter låses op. */
export function masteryVisible(s: GameState, d: MasteryDef): boolean {
  // Atlas: en mob viser sig, så snart en node med dens figur kan angribes eller er erobret (eller den første er fældet),
  // og en rings sæt, når en af dens mobs gør.
  if (ATLAS.on && d.zone) {
    if (d.group === 'set') return setMobs(d).some(m => masteryVisible(s, masteryDef('mob:' + m.id)));
    return (s.mastery.kills[d.art ?? ''] ?? 0) > 0 || ATLAS_NODES.some(n => n.size !== 'landmark' && n.look === d.art && (conquered(s, n.id) || nodeOpen(s, n.id)));
  }
  if (d.zone) {
    const z = ZONES.find(x => x.id === d.zone);
    return !z?.unlockedBy || !!s.defeated[z.unlockedBy];
  }
  // Når Ascension er sat på pause, er kun allerede optjente trofæer en del af samlingen.
  if (d.group === 'ascension') return s.mastery.ascensions > 0 ||
    (!RUNS.on && (LOOP2.on ? !!s.defeated[BOSSES[0]!.id] : s.dungeon.record >= unlockFloor('ascension')));
  return true;
}

/** Tæller op på et trofæ og melder det, hvis det (eller et sæt, det hører til) når et nyt trin. */
export function addMastery(s: GameState, id: string, ev?: GameEvent[], n = 1): void {
  const d = masteryDef(id);
  // Et kill kan også løfte zonens sæt og verdenens sæt.
  const sets = d.group === 'mob' ? MASTERY.filter(x => x.group === 'set' && setMobs(x).some(m => 'mob:' + m.id === id)) : [];
  const before = masteryTier(s, d), setsBefore = sets.map(x => masteryTier(s, x));
  const key = id.slice(id.indexOf(':') + 1), m = s.mastery;
  if (d.group === 'mob') m.kills[key] = (m.kills[key] ?? 0) + n;
  else if (d.group === 'gear') m.merges += n;
  else if (d.group === 'ascension') m.ascensions += n;
  // Før Mastery er åben, tælles der i stilhed.
  if (!masteryUnlocked(s)) return;
  const after = masteryTier(s, d);
  // Core Loop 2.0: det første trofæ åbner skærmen.
  if (LOOP2.on && !RUNS.on && after > before && !m.open) { m.open = true; ev?.push({ t: 'unlock', feature: 'mastery' }); }
  if (after > before) ev?.push({ t: 'trophy', id, tier: after });
  sets.forEach((x, i) => {
    const t = masteryTier(s, x);
    if (t > setsBefore[i]!) ev?.push({ t: 'trophy', id: x.id, tier: t });
  });
}
