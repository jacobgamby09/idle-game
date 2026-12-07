// Skill points: hvert level giver ét point, som spilleren selv sætter i heltens skills (Might, Vigor, Haste osv.).
// Points er heltens egne, og det er heltens egen ascension, der åbner nye skills og giver stjerner (se nederst).
// En ascension nulstiller både level og points, så helten kan bygges om, og "Repeat last build" sætter dem i samme rækkefølge
// som sidst, efterhånden som levels kommer. Uden for en ascension koster det Gold at starte forfra.
// Tallene ligger i SKILLS, STAR og ASCENSION i data.ts.
import { ASCENSION, RUNS, SKILLS, STAR, STAR_MAX, autoLevels, type SkillDef, type SkillId } from './data';
import { emptyPoints, type GameState, type Hero } from './state';

const BY = new Map(SKILLS.map(k => [k.id, k]));

export function skillDef(id: SkillId): SkillDef {
  const d = BY.get(id);
  if (!d) throw new Error('Unknown skill: ' + id);
  return d;
}

/** Om helten kan sætte points i en skill endnu. Nogle åbner først ved en bestemt ascension. */
// 20-mobs runs: alle seks skills er åbne fra start, for Ascension er sat på pause.
export const skillOpen = (h: Hero, id: SkillId): boolean => RUNS.on || h.ascensions >= skillDef(id).opens;

/** Points, helten har i alt: ét pr. level over 1. Version 92: uden skill points (Atlas) er der ingen, og heltens level giver sin faste bonus i stedet. */
export const pointsTotal = (h: Hero): number => (autoLevels() ? 0 : h.level - 1);
export const pointsSpent = (h: Hero): number => h.build.order.length;
export const pointsFree = (h: Hero): number => Math.max(0, pointsTotal(h) - pointsSpent(h));

/** Hvor mange points der er plads til i en skill endnu. 0 for en skill, der ikke er åben. */
/** Loftet for points i en skill: skillens eget, plus det, heltens stjerner i den hæver det med. */
export const skillMax = (h: Hero, id: SkillId): number => (RUNS.on ? RUNS.skillMax[id] : skillDef(id).max) + STAR[id].max * h.stars[id];
export const skillRoom = (h: Hero, id: SkillId): number => (skillOpen(h, id) ? skillMax(h, id) - h.build.points[id] : 0);

// ---------- stjerner ----------
// Hver ascension giver én stjerne. Spilleren sætter den i en åben skill, og den nulstilles aldrig: den giver sit eget tillæg (STAR.value)
// og hæver skillens loft for almindelige points (STAR.max). Der kan højst stå STAR_MAX stjerner i én skill.
/** Stjerner, helten har fået: én pr. ascension. */
export const starsTotal = (h: Hero): number => h.ascensions;
export const starsPlaced = (h: Hero): number => SKILLS.reduce((n, k) => n + h.stars[k.id], 0);
/** Stjerner, der venter på at blive sat. 0, når alle åbne skills er fulde af stjerner. */
export const starsFree = (h: Hero): number => (!autoLevels() && SKILLS.some(k => skillOpen(h, k.id) && h.stars[k.id] < STAR_MAX) ? Math.max(0, starsTotal(h) - starsPlaced(h)) : 0);
export const canAddStar = (h: Hero, id: SkillId): boolean => starsPlaced(h) < starsTotal(h) && skillOpen(h, id) && h.stars[id] < STAR_MAX;
/** Sætter en stjerne i en åben skill. Den nulstilles aldrig. */
export function addStar(h: Hero, id: SkillId): boolean {
  if (!canAddStar(h, id)) return false;
  h.stars[id]++;
  return true;
}
export const canAddPoint = (h: Hero, id: SkillId): boolean => !autoLevels() && pointsFree(h) > 0 && skillRoom(h, id) > 0;

/** Sætter op til `n` points i en skill. Returnerer, hvor mange der blev sat. */
export function addPoint(h: Hero, id: SkillId, n = 1): number {
  let done = 0;
  while (done < n && canAddPoint(h, id)) {
    h.build.points[id]++;
    h.build.order.push(id);
    done++;
  }
  return done;
}

/** Points, der venter på at blive sat. 0, når alle åbne skills er fyldt, så der ikke står et mærke, man ikke kan gøre noget ved. */
export const pointsToPlace = (h: Hero): number => (SKILLS.some(k => skillRoom(h, k.id) > 0) ? pointsFree(h) : 0);

/** Repeat last build: sætter de points, helten har fået, i samme rækkefølge som i forrige ascension. Returnerer, hvor mange der blev sat. */
export function autoFill(h: Hero): number {
  const b = h.build;
  if (!b.repeat) return 0;
  let n = 0;
  while (pointsFree(h) > 0 && b.queue.length) n += addPoint(h, b.queue.shift()!);
  return n;
}

/** Slår Repeat last build til eller fra. Slås den til midt i en ascension, fortsætter den fra det sted i rækkefølgen, helten er nået til. */
export function setRepeat(h: Hero, on: boolean): void {
  const b = h.build;
  b.repeat = on;
  if (on && !b.queue.length) b.queue = b.last.slice(b.order.length);
  if (on) autoFill(h);
}

/** Prisen i Gold for at få alle heltens points tilbage uden at ascende. Den vokser med heltens ascension. */
export const respecCost = (h: Hero): number => ASCENSION.respec * pointsSpent(h) * (h.ascensions + 1);
export const canRespec = (s: GameState, h: Hero): boolean =>
  !autoLevels() && pointsSpent(h) > 0 && h.fight.mode === 'farm' && s.gold.gte(respecCost(h));

/** Giver helten alle sine points tilbage, så de kan sættes forfra. Repeat last build slås fra, for spilleren vil noget andet end sidst. */
export function respec(s: GameState, h: Hero): boolean {
  if (!canRespec(s, h)) return false;
  s.gold = s.gold.sub(respecCost(h));
  const b = h.build;
  b.points = emptyPoints();
  b.order = [];
  b.queue = [];
  b.repeat = false;
  return true;
}
