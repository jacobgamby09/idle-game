// Skill points: hvert level giver ét point, som spilleren selv sætter i heltens skills (Might, Vigor, Haste osv.).
// Points er heltens egne, og det er heltens egen ascension, der åbner nye skills og giver points fra start.
// En ascension nulstiller både level og points, så helten kan bygges om, og "Repeat last build" sætter dem i samme rækkefølge
// som sidst, efterhånden som levels kommer. Uden for en ascension koster det Gold at starte forfra.
// Tallene ligger i SKILLS, HEAD_START og ASCENSION i data.ts.
import { ASCENSION, HEAD_START, SKILLS, type SkillDef, type SkillId } from './data';
import { emptyPoints, type GameState, type Hero } from './state';

const BY = new Map(SKILLS.map(k => [k.id, k]));

export function skillDef(id: SkillId): SkillDef {
  const d = BY.get(id);
  if (!d) throw new Error('Unknown skill: ' + id);
  return d;
}

/** Om helten kan sætte points i en skill endnu. Nogle åbner først ved en bestemt ascension. */
export const skillOpen = (h: Hero, id: SkillId): boolean => h.ascensions >= skillDef(id).opens;

/** Points, helten har fra Lv 1 (breakpointet Head start). */
export const headStart = (h: Hero): number => HEAD_START.reduce((n, x) => (h.ascensions >= x.at ? Math.max(n, x.points) : n), 0);

/** Points, helten har i alt: ét pr. level over 1, plus dem fra Head start. */
export const pointsTotal = (h: Hero): number => h.level - 1 + headStart(h);
export const pointsSpent = (h: Hero): number => h.build.order.length;
export const pointsFree = (h: Hero): number => Math.max(0, pointsTotal(h) - pointsSpent(h));

/** Hvor mange points der er plads til i en skill endnu. 0 for en skill, der ikke er åben. */
export const skillRoom = (h: Hero, id: SkillId): number => (skillOpen(h, id) ? skillDef(id).max - h.build.points[id] : 0);
export const canAddPoint = (h: Hero, id: SkillId): boolean => pointsFree(h) > 0 && skillRoom(h, id) > 0;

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
  pointsSpent(h) > 0 && h.fight.mode !== 'boss' && s.gold.gte(respecCost(h));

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
