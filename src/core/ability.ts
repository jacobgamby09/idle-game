// Abilities og Scrolls (Trin 2 af "Liv i zonerne"): et permanent system, der afløser Stances.
// Fælles for kontoen: valutaen Scrolls, hvilke abilities der er låst op, og deres level. Heltens eget: dens slots, og hvad der sidder i dem.
// Helten har to opsæt (26. nov. 2026): ét til zoner og bosser og ét til dungeonen, så den ikke skal bygges om før hvert Floor og tilbage igen.
// En ability virker kun, mens den sidder i et slot. Selve effekterne ligger i kampen (combat.ts), og tallene i ABILITY og SCROLLS i data.ts.
import type { GameEvent } from './combat';
import { atlasOpened, zdRing } from './atlas';
import { ABILITIES, ABILITY, ATLAS, BOSSES, BURROW, LOOP2, RUNS, SCROLLS, abilityMaxLevel, abilityValue, unlockFloor, type AbilityDef, type AbilityId, type ZdId } from './data';
import type { AbilityRun, Fight, GameState, Hero } from './state';

/** En kontakt til simulatoren, som kan slukke systemet for at sammenligne (--noabilities). */
export const abilityTuning = { on: true };

/** Abilities åbner på deres floor i dungeonen. */
export const abilitiesUnlocked = (s: GameState): boolean =>
  // Atlas: Abilities åbner på Landmark-noden Mossy Burrow (med Power Strike).
  abilityTuning.on && (ATLAS.on ? atlasOpened(s, BURROW.id) > 0 : LOOP2.on ? (s.zd.wins[BURROW.id] ?? 0) > 0 : s.dungeon.record >= unlockFloor('abilities'));
export const abilityLevel = (s: GameState, id: AbilityId): number => s.abilities.level[id];
export const abilityDef = (id: AbilityId): AbilityDef => ABILITIES.find(a => a.id === id)!;
/**
 * Den Dungeon, hvis Landmark-node åbner en ability på Atlas (ATLAS.abilities, version 89), eller null uden Atlas.
 * Mossy Burrow åbner de tre første sammen med selve systemet, og hver af de næste ringes Dungeon to mere.
 */
export const abilityGate = (id: AbilityId): ZdId | null => (ATLAS.on ? ATLAS.abilities[id] ?? null : null);
/** Om en ability kan købes eller bruges: dens Dungeon er åbnet på kortet, eller den er købt i forvejen (et gem fra før version 89). */
export function abilityOpen(s: GameState, id: AbilityId): boolean {
  const gate = abilityGate(id);
  return !gate || s.abilities.level[id] > 0 || atlasOpened(s, gate) > 0;
}
/** Prisen i Scrolls for at låse en ability op. På Atlas stiger priserne med ringene (ATLAS.abilityPrice). */
export const abilityPrice = (id: AbilityId): number => (ATLAS.on ? ATLAS.abilityPrice[id] : undefined) ?? abilityDef(id).price;
/** De abilities, en Dungeon åbner på Atlas. */
export const abilitiesOf = (zd: ZdId): AbilityDef[] => (ATLAS.on ? ABILITIES.filter(a => ATLAS.abilities[a.id] === zd).sort((a, b) => abilityPrice(a.id) - abilityPrice(b.id)) : []);
/** De abilities, spillet har lige nu: Core Loop 2.0 har fire mere, og dér står de efter, hvad de koster at låse op. På Atlas står de efter den Dungeon, der åbner dem. */
export function abilityList(): AbilityDef[] {
  if (!LOOP2.on) return ABILITIES.filter(a => !a.loop2);
  const ring = (a: AbilityDef): number => (ATLAS.on ? zdRing(ATLAS.abilities[a.id]) : 0);
  return [...ABILITIES].sort((a, b) => ring(a) - ring(b) || abilityPrice(a.id) - abilityPrice(b.id));
}
/** Hvor mange slots helten har: ét fra start og flere ved bestemte ascensions. I 20-mobs runs åbner zonernes bosser dem for alle helte (RUNS.slots). */
export const abilitySlots = (h: Hero, s: GameState): number =>
  // Atlas: slottene kommer fra Landmark-noderne Ability Slot 2 og Ability Slot 3.
  (ATLAS.on ? 1 + Math.min(RUNS.slots.length, atlasOpened(s, 'slot'))
    : RUNS.on ? 1 + RUNS.slots.filter(i => !!s.defeated[BOSSES[i]!.id]).length : ABILITY.slots.filter(a => h.ascensions >= a).length);

/** Heltens to opsæt: 'zones' gælder i zonerne og mod bosser, 'dungeon' i Endless Dungeon. */
export type AbilitySet = 'zones' | 'dungeon';
/** Det opsæt, helten bruger lige nu. */
export const activeSet = (h: Hero): AbilitySet => (h.fight.mode === 'dungeon' ? 'dungeon' : 'zones');
/** Slottene i et af heltens opsæt. */
export const slotsOf = (h: Hero, set: AbilitySet = 'zones'): (AbilityId | null)[] => (set === 'dungeon' ? h.dungeonAbilities : h.abilities);

/** Level for hver ability, der sidder i et af heltens slots (0 for resten), eller null, når helten ingen har. Uden `set`: det opsæt, helten bruger nu. */
export function loadout(s: GameState, h: Hero, set: AbilitySet = activeSet(h)): Record<AbilityId, number> | null {
  if (!abilitiesUnlocked(s)) return null;
  const n = abilitySlots(h, s), slots = slotsOf(h, set);
  let out: Record<AbilityId, number> | null = null;
  for (let i = 0; i < n; i++) {
    const id = slots[i];
    if (!id || !(s.abilities.level[id] > 0)) continue;
    out ??= Object.fromEntries(ABILITIES.map(a => [a.id, 0])) as Record<AbilityId, number>;
    out[id] = s.abilities.level[id];
  }
  return out;
}

/** Tælleværket for heltens abilities i kampen. Det oprettes, første gang det bruges, og gemmes ikke (som kampen selv). */
export function abilityRun(f: Fight): AbilityRun {
  // Iron Skin starter klar, så den virker fra kampens første øjeblik.
  return (f.ab ??= { hits: 0, flurry: 0, bash: 0, wind: 0, windUsed: false, lust: 0, skin: ABILITY.skin.cd, skinOn: 0 });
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
  const n = abilitySlots(h, s);
  for (const slots of [h.abilities, h.dungeonAbilities]) {
    for (let i = 0; i < n; i++) {
      if (slots[i]) continue;
      const free = ABILITIES.find(a => s.abilities.level[a.id] > 0 && !slots.includes(a.id));
      if (!free) break;
      slots[i] = free.id;
    }
  }
}

/**
 * Det, der er låst op af noget, der allerede er sket: Power Strike på sit floor, og bossernes abilities, når bossen er slået.
 * I Core Loop 2.0 er kun Power Strike gratis: resten låses op for Scrolls.
 */
export function syncAbilities(s: GameState, ev?: GameEvent[]): void {
  if (!abilitiesUnlocked(s)) return;
  for (const a of ABILITIES) {
    if (a.from === 'floor') grantAbility(s, a.id, ev);
    else if (!LOOP2.on && a.from === 'boss' && s.defeated[BOSSES[a.boss!]!.id]) grantAbility(s, a.id, ev);
  }
}

/** Prisen i Scrolls for det næste level. En ability, der købes, koster ABILITY.buy for level 1. Infinity, når den ikke kan købes eller er på loftet. */
export function abilityCost(s: GameState, id: AbilityId): number {
  const lv = s.abilities.level[id], d = abilityDef(id);
  if (d.loop2 && !LOOP2.on) return Infinity;
  // Atlas: en ability kan først købes, når dens Dungeon er åbnet på kortet.
  if (lv <= 0 && !abilityOpen(s, id)) return Infinity;
  // Core Loop 2.0: alle abilities låses op for Scrolls (AbilityDef.price), og fra level 6 er hvert level stejlt dyrere.
  if (lv <= 0) return LOOP2.on ? (abilityPrice(id) > 0 ? abilityPrice(id) : Infinity) : d.from === 'scrolls' ? ABILITY.buy : Infinity;
  if (lv >= abilityMaxLevel()) return Infinity;
  const L = ABILITY.loop2, steep = LOOP2.on && lv >= L.steepFrom ? Math.pow(L.steep, lv - L.steepFrom + 1) : 1;
  return Math.round(ABILITY.cost * lv * lv * steep);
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
  if (!abilitiesUnlocked(s) || h.fight.mode !== 'farm' || slot < 0 || slot >= abilitySlots(h, s)) return false;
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
export const abilityEquipped = (s: GameState, h: Hero, id: AbilityId, set: AbilitySet = 'zones'): boolean => slotsOf(h, set).slice(0, abilitySlots(h, s)).includes(id);
/** Om helten har et åbent slot, der står tomt i et af sine opsæt, mens en ability, opsættet ikke bruger, er låst op. */
export const slotWaiting = (s: GameState, h: Hero): boolean =>
  abilitiesUnlocked(s) && (['zones', 'dungeon'] as const).some(set =>
    slotsOf(h, set).slice(0, abilitySlots(h, s)).some(x => !x) && ABILITIES.some(a => s.abilities.level[a.id] > 0 && !abilityEquipped(s, h, a.id, set)));

/** Tallene for en ability på et level, til kampen og til visning. */
export const powerMult = (lv: number): number => abilityValue(ABILITY.power.mult, lv);
export const flurryDmg = (lv: number): number => abilityValue(ABILITY.flurry.dmg, lv);
export const windHeal = (lv: number): number => abilityValue(ABILITY.wind.heal, lv);
export const bashStun = (lv: number): number => abilityValue(ABILITY.bash.stun, lv);
export const lustDmg = (lv: number): number => abilityValue(ABILITY.lust.dmg, lv);
export const executeDmg = (lv: number): number => abilityValue(ABILITY.execute.dmg, lv);
export const rushWalk = (lv: number): number => abilityValue(ABILITY.rush.walk, lv);
export const skinArmor = (lv: number): number => abilityValue(ABILITY.skin.armor, lv);
export const plunderGold = (lv: number): number => abilityValue(ABILITY.plunder.gold, lv);
export const plunderDrops = (lv: number): number => abilityValue(ABILITY.plunder.drops, lv);
