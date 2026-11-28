// Abilities og Scrolls (Trin 2 af "Liv i zonerne"): et permanent system, der afløser Stances.
// Fælles for kontoen: valutaen Scrolls, hvilke abilities der er låst op, og deres level. Heltens eget: dens slots, og hvad der sidder i dem.
// Helten har to opsæt (26. nov. 2026): ét til zoner og bosser og ét til dungeonen, så den ikke skal bygges om før hvert Floor og tilbage igen.
// En ability virker kun, mens den sidder i et slot. Selve effekterne ligger i kampen (combat.ts), og tallene i ABILITY og SCROLLS i data.ts.
import type { GameEvent } from './combat';
import { ABILITIES, ABILITY, BOSSES, SCROLLS, abilityValue, unlockFloor, type AbilityId } from './data';
import type { AbilityRun, Fight, GameState, Hero } from './state';

/** En kontakt til simulatoren, som kan slukke systemet for at sammenligne (--noabilities). */
export const abilityTuning = { on: true };

/** Abilities åbner på deres floor i dungeonen. */
export const abilitiesUnlocked = (s: GameState): boolean => abilityTuning.on && s.dungeon.record >= unlockFloor('abilities');
export const abilityLevel = (s: GameState, id: AbilityId): number => s.abilities.level[id];
/** Hvor mange slots helten har: ét fra start og flere ved bestemte ascensions. */
export const abilitySlots = (h: Hero): number => ABILITY.slots.filter(a => h.ascensions >= a).length;

/** Heltens to opsæt: 'zones' gælder i zonerne og mod bosser, 'dungeon' i Endless Dungeon. */
export type AbilitySet = 'zones' | 'dungeon';
/** Det opsæt, helten bruger lige nu. */
export const activeSet = (h: Hero): AbilitySet => (h.fight.mode === 'dungeon' ? 'dungeon' : 'zones');
/** Slottene i et af heltens opsæt. */
export const slotsOf = (h: Hero, set: AbilitySet = 'zones'): (AbilityId | null)[] => (set === 'dungeon' ? h.dungeonAbilities : h.abilities);

/** Level for hver ability, der sidder i et af heltens slots (0 for resten), eller null, når helten ingen har. Uden `set`: det opsæt, helten bruger nu. */
export function loadout(s: GameState, h: Hero, set: AbilitySet = activeSet(h)): Record<AbilityId, number> | null {
  if (!abilitiesUnlocked(s)) return null;
  const n = abilitySlots(h), slots = slotsOf(h, set);
  let out: Record<AbilityId, number> | null = null;
  for (let i = 0; i < n; i++) {
    const id = slots[i];
    if (!id || !(s.abilities.level[id] > 0)) continue;
    out ??= { power: 0, flurry: 0, wind: 0, bash: 0, lust: 0 };
    out[id] = s.abilities.level[id];
  }
  return out;
}

/** Tælleværket for heltens abilities i kampen. Det oprettes, første gang det bruges, og gemmes ikke (som kampen selv). */
export function abilityRun(f: Fight): AbilityRun {
  return (f.ab ??= { hits: 0, flurry: 0, bash: 0, wind: 0, windUsed: false, lust: 0 });
}

/** Låser en ability op på level 1 og sætter den i det første ledige slot hos hver helt. */
export function grantAbility(s: GameState, id: AbilityId, ev?: GameEvent[]): boolean {
  if (s.abilities.level[id] > 0) return false;
  s.abilities.level[id] = 1;
  for (const h of s.heroes) fillSlots(s, h);
  ev?.push({ t: 'ability', id });
  return true;
}
/** Sætter abilities, der er låst op, i heltens ledige slots i begge opsæt (fx hos en ny helt, eller når et slot åbner). */
export function fillSlots(s: GameState, h: Hero): void {
  const n = abilitySlots(h);
  for (const slots of [h.abilities, h.dungeonAbilities]) {
    for (let i = 0; i < n; i++) {
      if (slots[i]) continue;
      const free = ABILITIES.find(a => s.abilities.level[a.id] > 0 && !slots.includes(a.id));
      if (!free) break;
      slots[i] = free.id;
    }
  }
}

/** Det, der er låst op af noget, der allerede er sket: Power Strike på sit floor, og bossernes abilities, når bossen er slået. */
export function syncAbilities(s: GameState, ev?: GameEvent[]): void {
  if (!abilitiesUnlocked(s)) return;
  for (const a of ABILITIES) {
    if (a.from === 'floor') grantAbility(s, a.id, ev);
    else if (a.from === 'boss' && s.defeated[BOSSES[a.boss!]!.id]) grantAbility(s, a.id, ev);
  }
}

/** Prisen i Scrolls for det næste level. En ability, der købes, koster ABILITY.buy for level 1. Infinity, når den ikke kan købes eller er på loftet. */
export function abilityCost(s: GameState, id: AbilityId): number {
  const lv = s.abilities.level[id];
  if (lv <= 0) return ABILITIES.find(a => a.id === id)!.from === 'scrolls' ? ABILITY.buy : Infinity;
  return lv >= ABILITY.maxLevel ? Infinity : ABILITY.cost * lv * lv;
}
export const canUpgradeAbility = (s: GameState, id: AbilityId): boolean => abilitiesUnlocked(s) && s.abilities.scrolls >= abilityCost(s, id);
export function upgradeAbility(s: GameState, id: AbilityId): boolean {
  if (!canUpgradeAbility(s, id)) return false;
  s.abilities.scrolls -= abilityCost(s, id);
  s.abilities.bought++;
  if (s.abilities.level[id] > 0) s.abilities.level[id]++;
  else grantAbility(s, id);
  return true;
}

/**
 * Om heltens dungeon-opsæt følger det til zonerne. Så længe det gør, er det en kopi, der følger med, hver gang opsættet til zonerne ændres
 * (Jacobs fund 28. nov. 2026: han skiftede ability og mødte stadig Power Strike i The Spire, fordi det andet opsæt stod urørt).
 * Opsættet til dungeonen bliver først sit eget, når spilleren ændrer det for sig (Hero.ownDungeonSet).
 */
export const setsLinked = (h: Hero): boolean => !h.ownDungeonSet;
/** Lader dungeon-opsættet følge det til zonerne igen (en kopi nu, og derfra følger det med). */
export function linkSets(s: GameState, h: Hero): boolean {
  if (!abilitiesUnlocked(s) || h.fight.mode !== 'farm') return false;
  h.dungeonAbilities = [...h.abilities];
  h.ownDungeonSet = false;
  return true;
}
/**
 * Sætter en ability i et af heltens slots (null tømmer det). Sidder den allerede i et andet slot, bytter de plads.
 * Abilities skiftes frit, bare ikke midt i et bossforsøg eller i dungeonen. Et skift i opsættet til zonerne gælder også dungeon-opsættet,
 * så længe det følger med (setsLinked), og et skift i dungeon-opsættet gør det til heltens eget.
 */
export function equipAbility(s: GameState, h: Hero, slot: number, id: AbilityId | null, set: AbilitySet = 'zones'): boolean {
  if (!abilitiesUnlocked(s) || h.fight.mode !== 'farm' || slot < 0 || slot >= abilitySlots(h)) return false;
  if (id && !(s.abilities.level[id] > 0)) return false;
  const slots = slotsOf(h, set), at = id ? slots.indexOf(id) : -1;
  if (at >= 0 && at !== slot) slots[at] = slots[slot] ?? null;
  slots[slot] = id;
  if (set === 'dungeon') h.ownDungeonSet = true;
  else if (setsLinked(h)) h.dungeonAbilities = [...h.abilities];
  return true;
}

export type ScrollSource = keyof GameState['abilities']['from'];
/** Giver Scrolls og tæller, hvor de kom fra (`chest` er en Scroll Shard i en kiste; `elite` er fra før 25. nov. 2026, hvor Elites gav dem direkte). Før Abilities er åbne, findes de ikke. */
export function gainScrolls(s: GameState, n: number, from: ScrollSource): number {
  if (!abilitiesUnlocked(s) || !(n > 0)) return 0;
  s.abilities.scrolls += n;
  s.abilities.earned += n;
  s.abilities.from[from] += n;
  return n;
}
/** Scrolls fra en vogter, første gang den falder: dens floor delt med SCROLLS.guardPer. */
export const guardScrolls = (floor: number): number => Math.max(1, Math.round(floor / SCROLLS.guardPer));
/** Scrolls fra en boss, første gang den falder. */
export const bossScrolls = (bossId: string): number => SCROLLS.boss[BOSSES.findIndex(b => b.id === bossId)] ?? 0;

/** Hvor mange abilities der er råd til at købe eller løfte et level lige nu. */
export const abilitiesAffordable = (s: GameState): number => ABILITIES.filter(a => canUpgradeAbility(s, a.id)).length;
/** Om en ability sidder i et af heltens åbne slots. */
export const abilityEquipped = (h: Hero, id: AbilityId, set: AbilitySet = 'zones'): boolean => slotsOf(h, set).slice(0, abilitySlots(h)).includes(id);
/** Om helten har et åbent slot, der står tomt i et af sine opsæt, mens en ability, opsættet ikke bruger, er låst op. */
export const slotWaiting = (s: GameState, h: Hero): boolean =>
  abilitiesUnlocked(s) && (['zones', 'dungeon'] as const).some(set =>
    slotsOf(h, set).slice(0, abilitySlots(h)).some(x => !x) && ABILITIES.some(a => s.abilities.level[a.id] > 0 && !abilityEquipped(h, a.id, set)));

/** Tallene for en ability på et level, til kampen og til visning. */
export const powerMult = (lv: number): number => abilityValue(ABILITY.power.mult, lv);
export const flurryDmg = (lv: number): number => abilityValue(ABILITY.flurry.dmg, lv);
export const windHeal = (lv: number): number => abilityValue(ABILITY.wind.heal, lv);
export const bashStun = (lv: number): number => abilityValue(ABILITY.bash.stun, lv);
export const lustDmg = (lv: number): number => abilityValue(ABILITY.lust.dmg, lv);
