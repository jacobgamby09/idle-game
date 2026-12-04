// Relics fra Zone Dungeons (Jacobs plan 27. nov. 2026, runde 2: kun i simulatoren, se ZD i data.ts). En Relic er fælles for kontoen og virker altid:
// den har et level (1 til 5, et genfund løfter den), og hvert level lægger lidt til det, den giver. Her ligger kun, hvad en Relic giver lige nu,
// så kampen, kisterne og Dungeons kan spørge uden at kende hinanden. Hvor de findes, står i zonedungeon.ts og combat.ts.
import { atlasOpened } from './atlas';
import { cardFx, shopLevel } from './cards';
import { ATLAS, LOOP2, RUNS, ZD, keystoneDef, mobBefore, mobDef, relicDef, rollValue, shopStep, zdDef, type KeystoneId, type RelicId, type ZdDef, type ZdId } from './data';
import { rand } from './rng';
import type { GameState } from './state';

/** Relic Polish (shoppen): gulvet under et roll på Relics og Keystones. Det gælder både nye fund og dem, man har. */
export const rollFloor = (s: GameState): number => (LOOP2.on ? Math.min(1, shopStep('polish') * shopLevel(s, 'polish') + cardFx(s).polish) : 0);
/** Det roll, en Relic eller Keystone står på lige nu: det bedste fund, løftet til gulvet. */
export const rollOf = (s: GameState, id: RelicId | KeystoneId): number => Math.max(s.zd.roll[id] ?? 0, rollFloor(s));
/** Det, en Relic giver på sit nuværende level (fx 0,14 for +14 %). 0, når den ikke er fundet. */
export function relicValue(s: GameState, id: RelicId): number {
  const level = s.zd.relics[id] ?? 0;
  if (!(level > 0)) return 0;
  const d = relicDef(id);
  // Core Loop 2.0: en Relic har ikke levels, men det bedste roll i sin Roll Range.
  if (LOOP2.on) return rollValue(d.range, rollOf(s, id));
  return d.base + d.step * (Math.min(level, d.max) - 1);
}
/**
 * Det, en Keystone giver: Momentum Strikes forspring på angrebsbjælken, Overkill Echos tillæg i skade mod en fjende, der er næsten nede,
 * og Iron Thorns' andel af heltens Armor. I Core Loop 2.0 er det det bedste roll i Keystonens Roll Range, ellers dens faste tal.
 */
export function stoneValue(s: GameState, id: KeystoneId): number {
  const d = keystoneDef(id);
  if (LOOP2.on) return rollValue(d.range, rollOf(s, id));
  return id === 'echo' ? d.bonus ?? 0 : d.value;
}
/** Ruller kvaliteten af et fund (0 til 1) på den vægtede kurve: de høje rolls er sjældne. */
export const rollQuality = (s: GameState): number => { const f = rollFloor(s); return f + (1 - f) * Math.pow(rand(s), LOOP2.curve); };
/**
 * Auto-Keep Best: et fund gemmes, hvis det er det første eller bedre end det, man har. Returnerer, om det blev gemt.
 * Et fund, der ikke er bedre, omsættes af den, der kalder (til Scrolls).
 */
export function keepRoll(s: GameState, id: RelicId | KeystoneId, q: number, had: boolean): boolean {
  if (had && q <= (s.zd.roll[id] ?? 0)) return false;
  s.zd.roll[id] = q;
  return true;
}
/** Om en Dungeon er åben: zonens boss er faldet, eller (intro-dungeonen i Core Loop 2.0) dens mob er åben. */
export function zdOpenFor(s: GameState, d: ZdDef): boolean {
  if (!ZD.on) return false;
  // Atlas: en Dungeon åbner, når dens Landmark-node er erobret.
  if (ATLAS.on) return atlasOpened(s, d.id) > 0;
  if (d.mob) {
    if (!LOOP2.on) return false;
    const m = mobDef(d.mob), prev = mobBefore(d.mob);
    // 20-mobs runs: mobben er åben, når zonens forrige mob er klaret 20/20.
    if (RUNS.on) return !!s.mobsOpen[m.id] || !prev || (s.runs.clears[prev.id] ?? 0) > 0;
    return !!s.mobsOpen[m.id] || !prev || (s.kills[prev.id] ?? 0) >= m.unlock;
  }
  return !!d.opens && !!s.defeated[d.opens];
}
/** Collection Log: hvor mange af en Dungeons tre unikke drops (to Relics og en Keystone) der er fundet. */
export function zdCollected(s: GameState, id: ZdId): number {
  const d = zdDef(id);
  return d.relics.filter(r => (s.zd.relics[r] ?? 0) > 0).length + (d.keystone && s.zd.keystones[d.keystone] ? 1 : 0);
}
/** Hvor mange unikke drops en Dungeon har (to Relics og en Keystone, intro-dungeonen kun én Relic). */
export const zdUniques = (id: ZdId): number => zdDef(id).relics.length + (zdDef(id).keystone ? 1 : 0);
/** Bone Charm: hvad heltens slag ganges med mod en fjende med Armor. */
export const boneMult = (s: GameState, armor: number): number => (armor > 0 ? 1 + relicValue(s, 'bone') : 1);
/** Wyrmscale Cloak: hvor hurtigt abilities' cooldowns går (1 er som altid). */
// Focus (Gold Shop 2.0) lægger til. Uden køb er tillægget 0.
export const cooldownSpeed = (s: GameState): number => 1 + relicValue(s, 'cloak') + shopStep('focus') * shopLevel(s, 'focus') + cardFx(s).cdr;
/** Grove Dew: hvor hurtigt kiste-timeren går (i Core Loop 2.0: hvad chancen for en kiste pr. møde ganges med). */
export const chestSpeed = (s: GameState): number => 1 + relicValue(s, 'dew');
