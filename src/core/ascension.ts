// Hero ascension: én helt starter forfra på level 1 og får Essence for det level, den nåede.
// Essence købes der traits for, og al den Essence, helten har optjent, giver et XP-boost.
// Zoner, bosser, gear og de andre helte røres ikke. Account prestige nulstiller det hele senere.
import { ASCENSION_UNLOCK_LEVEL, ESSENCE, TRAITS, essenceFor, type TraitDef, type TraitId } from './data';
import type { GameEvent } from './combat';
import { addMastery, masteryBonus } from './mastery';
import { walkTime } from './shop';
import type { GameState, Hero } from './state';

export function traitDef(id: TraitId): TraitDef {
  const d = TRAITS.find(t => t.id === id);
  if (!d) throw new Error('Unknown trait: ' + id);
  return d;
}

/**
 * Om ascension er låst op: en helt har nået det level, hvor en ascension giver Essence.
 * Når den først er låst op, bliver den ved med at være det, også når helten starter forfra på level 1.
 */
export const ascensionUnlocked = (s: GameState): boolean =>
  s.lifetime.maxLevel >= ASCENSION_UNLOCK_LEVEL || s.heroes.some(h => h.level >= ASCENSION_UNLOCK_LEVEL || h.ascension.count > 0);

/** Hvad helten får i Essence ved at ascende nu. Med `s` regnes bonussen fra mastery med. */
export const ascendGain = (h: Hero, s?: GameState): number =>
  Math.floor(essenceFor(h.level) * (1 + (s ? masteryBonus(s).essence : 0)));

/** Man kan ascende, når det giver mindst 1 Essence, og helten ikke er midt i et bossforsøg. */
export const canAscend = (h: Hero): boolean => ascendGain(h) >= 1 && h.fight.mode !== 'boss';

/** Hvad heltens XP ganges med: 1 plus et boost pr. Essence, helten har optjent i alt (også den, der er brugt). */
export const xpBoost = (h: Hero): number => 1 + ESSENCE.xpPerEssence * h.ascension.earned;

/** Ascender helten. Returnerer den Essence, det gav, eller 0, hvis det ikke kunne lade sig gøre. */
export function ascend(s: GameState, h: Hero, ev?: GameEvent[]): number {
  if (!canAscend(h)) return 0;
  const gain = ascendGain(h, s);
  const a = h.ascension;
  a.count++;
  a.essence += gain;
  a.earned += gain;
  h.level = 1;
  h.xp = 0;
  // Helten bliver i sin zone og går frem mod en ny fjende med fuldt liv (hp sættes til max ved næste tick).
  h.fight = { mode: 'farm', boss: null, phase: 'walk', timer: walkTime(s), hp: Infinity, atk: 0, enemy: null };
  addMastery(s, 'ascension:count', ev);
  return gain;
}

/** Hvad den næste upgrade af en trait koster: grundprisen gange upgradens nummer i anden. */
export const traitCost = (h: Hero, id: TraitId): number => traitDef(id).cost * Math.pow(h.ascension.traits[id] + 1, 2);

export const traitMaxed = (h: Hero, id: TraitId): boolean => h.ascension.traits[id] >= traitDef(id).max;

export const canBuyTrait = (h: Hero, id: TraitId): boolean => !traitMaxed(h, id) && h.ascension.essence >= traitCost(h, id);

export function buyTrait(h: Hero, id: TraitId): boolean {
  if (!canBuyTrait(h, id)) return false;
  h.ascension.essence -= traitCost(h, id);
  h.ascension.traits[id]++;
  return true;
}

/** Antal traits, helten har råd til lige nu. Bruges til mærker for beslutninger, der venter. */
export const traitsAffordable = (h: Hero): number => TRAITS.filter(t => canBuyTrait(h, t.id)).length;
