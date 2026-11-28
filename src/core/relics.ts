// Relics fra Zone Dungeons (Jacobs plan 27. nov. 2026, runde 2: kun i simulatoren, se ZD i data.ts). En Relic er fælles for kontoen og virker altid:
// den har et level (1 til 5, et genfund løfter den), og hvert level lægger lidt til det, den giver. Her ligger kun, hvad en Relic giver lige nu,
// så kampen, kisterne og Dungeons kan spørge uden at kende hinanden. Hvor de findes, står i zonedungeon.ts og combat.ts.
import { relicDef, zdDef, type RelicId, type ZdId } from './data';
import type { GameState } from './state';

/** Det, en Relic giver på sit nuværende level (fx 0,14 for +14 %). 0, når den ikke er fundet. */
export function relicValue(s: GameState, id: RelicId): number {
  const level = s.zd.relics[id] ?? 0;
  if (!(level > 0)) return 0;
  const d = relicDef(id);
  return d.base + d.step * (Math.min(level, d.max) - 1);
}
/** Collection Log: hvor mange af en Dungeons tre unikke drops (to Relics og en Keystone) der er fundet. */
export function zdCollected(s: GameState, id: ZdId): number {
  const d = zdDef(id);
  return d.relics.filter(r => (s.zd.relics[r] ?? 0) > 0).length + (s.zd.keystones[d.keystone] ? 1 : 0);
}
/** Bone Charm: hvad heltens slag ganges med mod en fjende med Armor. */
export const boneMult = (s: GameState, armor: number): number => (armor > 0 ? 1 + relicValue(s, 'bone') : 1);
/** Wyrmscale Cloak: hvor hurtigt abilities' cooldowns går (1 er som altid). */
export const cooldownSpeed = (s: GameState): number => 1 + relicValue(s, 'cloak');
/** Grove Dew: hvor hurtigt kiste-timeren går. */
export const chestSpeed = (s: GameState): number => 1 + relicValue(s, 'dew');
