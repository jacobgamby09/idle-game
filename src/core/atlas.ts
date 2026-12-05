// Atlas: World Map = Talent Tree (Jacobs plan med Gemini 4. dec. 2026, se ATLAS i data.ts og docs/gemini-brainstorm.md, afsnit 14).
// World 1 er én graf af noder på et kort med tåge. En node erobres i kamp (et 10/10 run, et 20/20 run eller en 1v1-kamp mod en vogter),
// og en erobret node er et permanent talent, som kan løftes for Gold. Her ligger reglerne for kortet: hvad der er erobret, hvad der kan angribes,
// hvad der kan ses gennem tågen, prisen for et trin, og talenternes samlede effekter. Selve kampen og det, en sejr giver, ligger i combat.ts.
// Kontakten er ATLAS.on (setAtlas i runs.ts). Spillet har den slukket, til tallene er målt og godkendt.
import { ATLAS, ATLAS_LINKS, ATLAS_NODES, CARD_STATS, ZDUNGEONS, atlasBossId, curveAt, type AtlasNode, type AtlasOpens, type CardStat, type ZdDef, type ZdId } from './data';
import { nextCardRev, type GameState, type Hero } from './state';

const BY = new Map(ATLAS_NODES.map(n => [n.id, n]));
const BY_BOSS = new Map(ATLAS_NODES.filter(n => n.size === 'landmark').map(n => [atlasBossId(n), n]));
const NEAR = new Map<string, string[]>(ATLAS_NODES.map(n => [n.id, []]));
for (const [a, b] of ATLAS_LINKS) { NEAR.get(a)!.push(b); NEAR.get(b)!.push(a); }

export function atlasNode(id: string): AtlasNode {
  const n = BY.get(id);
  if (!n) throw new Error('Unknown Atlas node: ' + id);
  return n;
}
export const isAtlasNode = (id: string): boolean => BY.has(id);
/** Ringen, en Dungeon hører til: den, dens Landmark-node ligger i (Mossy Burrow 1, Sunken Crypt 2, Hollow Grove 3 og Wyrm's Vault 4). */
export const zdRing = (id: ZdId): number => ATLAS_NODES.find(n => n.opens === id)?.band ?? 1;
/**
 * Den Dungeon, hvis fulde samling giver flere Keys på en mob. Uden Atlas er det zonens egen. På Atlas er det den Dungeon, der ligger i nodens ring
 * (version 89: Sunken Crypt for Ring 2, Hollow Grove for Ring 3 og Wyrm's Vault for Ring 4), så bonussen kan læses på kortet.
 */
export const keyDungeon = (mobId: string, zone: string): ZdDef | undefined =>
  (ATLAS.on && BY.has(mobId) ? ZDUNGEONS.find(d => !!d.keystone && zdRing(d.id) === BY.get(mobId)!.band) : ZDUNGEONS.find(d => d.zone === zone && !!d.keystone));
/** Nodens naboer på kortet. */
export const atlasNear = (id: string): readonly string[] => NEAR.get(id) ?? [];
/** Den Landmark-node, en boss eller en vogter står på. */
export const nodeOfBoss = (bossId: string): AtlasNode | undefined => BY_BOSS.get(bossId);

// ---------- erobring og tåge ----------
/** Nodens trin: 0 er ikke erobret, 1 er erobret (1/4), og resten er købt for Gold. */
export const nodeRank = (s: GameState, id: string): number => s.atlas.rank[id] ?? 0;
export const conquered = (s: GameState, id: string): boolean => nodeRank(s, id) > 0;
/** Om en node kan angribes nu: den er ikke erobret, og en af dens naboer er (startnoden er åben fra første øjeblik). */
export const nodeOpen = (s: GameState, id: string): boolean => !conquered(s, id) && (id === ATLAS.start || atlasNear(id).some(x => conquered(s, x)));
/**
 * conquered: erobret (kan farmes og løftes for Gold) · open: kan angribes nu · beacon: en Landmark-node, der lyser gennem tågen, men ikke kan nås endnu
 * · fog: skjult i tågen.
 */
export type NodeState = 'conquered' | 'open' | 'beacon' | 'fog';
export function nodeState(s: GameState, id: string): NodeState {
  if (conquered(s, id)) return 'conquered';
  if (nodeOpen(s, id)) return 'open';
  return atlasNode(id).size === 'landmark' ? 'beacon' : 'fog';
}
export const nodeVisible = (s: GameState, id: string): boolean => nodeState(s, id) !== 'fog';
/** De noder, der kan angribes lige nu. */
export const atlasFrontier = (s: GameState): AtlasNode[] => ATLAS_NODES.filter(n => nodeOpen(s, n.id));
/** Hvor mange noder der er erobret. */
export const atlasConquered = (s: GameState): number => ATLAS_NODES.reduce((n, d) => n + (conquered(s, d.id) ? 1 : 0), 0);
/** Hvor mange erobrede Landmark-noder der åbner noget bestemt (fx 'deck': hvert et slot mere i decket). */
export const atlasOpened = (s: GameState, what: AtlasOpens): number => ATLAS_NODES.reduce((n, d) => n + (d.opens === what && conquered(s, d.id) ? 1 : 0), 0);
/** Erobrer en node: den står på trin 1, dens talent virker, og dens naboer kan angribes. Kaldes af kampen ved den første sejr. */
export function conquer(s: GameState, id: string): boolean {
  if (!BY.has(id) || conquered(s, id)) return false;
  s.atlas.rank[id] = 1;
  s.atlas.rev = nextCardRev();
  return true;
}

// ---------- rute-køen ----------
// En helt kan have op til ATLAS.queue noder i kø efter den, den står på. Efter et clear går den selv videre til den næste (advanceQueue, kaldt af kampen),
// også mens spilleren er væk. Køen er en rute: en node kan lægges i kø, når den kan angribes nu, eller når den ligger op ad den node, helten står på,
// eller en node tidligere i køen (så den kan angribes, når helten når frem). En Landmark-node er en kamp, spilleren selv starter, og kan ikke stå i kø.
// En helt, der sendes et nyt sted hen af spilleren (setTarget i zones.ts), får sin kø ryddet.
/** Om en node kan nås fra heltens rute: den kan angribes nu, eller den ligger op ad heltens node eller en af noderne i `chain`. */
const reachable = (s: GameState, h: Hero, id: string, chain: readonly string[]): boolean =>
  nodeOpen(s, id) || atlasNear(id).some(x => (x === h.target || chain.includes(x)) && BY.get(x)?.size !== 'landmark');
/** Om en node kan lægges i heltens kø. */
export function canQueue(s: GameState, h: Hero, id: string): boolean {
  const n = BY.get(id);
  if (!ATLAS.on || !n || n.size === 'landmark' || conquered(s, id) || h.target === id || h.queue.includes(id) || h.queue.length >= ATLAS.queue) return false;
  return reachable(s, h, id, h.queue);
}
/** Lægger en node sidst i heltens kø. */
export function queueNode(s: GameState, h: Hero, id: string): boolean {
  if (!canQueue(s, h, id)) return false;
  h.queue.push(id);
  return true;
}
/** Tager en node ud af heltens kø. Det, der står efter den og ikke længere kan nås, ryger med ud. */
export function unqueueNode(s: GameState, h: Hero, id: string): boolean {
  if (!h.queue.includes(id)) return false;
  const kept: string[] = [];
  for (const x of h.queue) if (x !== id && !conquered(s, x) && reachable(s, h, x, kept)) kept.push(x);
  h.queue = kept;
  return true;
}
export const clearQueue = (h: Hero): void => { h.queue = []; };
/**
 * Helten har klaret den node, den står på: den går videre til den næste node i køen, der kan angribes. En node, en anden helt har erobret imens,
 * springes over. Returnerer den node, helten gik til, eller null, når køen er tom.
 */
export function advanceQueue(s: GameState, h: Hero): string | null {
  const from = h.target;
  h.route = null;
  while (h.queue.length) {
    const next = h.queue.shift()!;
    if (BY.get(next)?.size !== 'landmark' && nodeOpen(s, next)) {
      h.target = next;
      // Sikkerhedslinen følger helten på en node, den ikke har erobret: derfra tælles dens fald.
      if (!conquered(s, next)) h.route = { node: next, from, fails: 0, best: s.runs.best[next] ?? 0 };
      return next;
    }
  }
  return null;
}
/**
 * Rute-køens sikkerhedsline: helten er faldet i et run på den node, køen førte den til. Satte runnet en ny Best, tælles der forfra. Efter ATLAS.retreat
 * fald i træk uden en ny Best går helten tilbage til den node, den kom fra (eller startnoden), og de noder i køen, der kun kunne nås gennem den
 * blokerede node, ryger ud. Resten af køen står, og helten farmer videre. Returnerer noden, den forlod, og noden, den gik til, eller null.
 */
export function routeFail(s: GameState, h: Hero): { node: string; to: string } | null {
  const r = h.route;
  if (!r) return null;
  if (r.node !== h.target || conquered(s, r.node)) { h.route = null; return null; }
  const best = s.runs.best[r.node] ?? 0;
  if (best > r.best) { r.best = best; r.fails = 0; return null; }
  if (++r.fails < ATLAS.retreat) return null;
  const to = conquered(s, r.from) && BY.get(r.from)?.size !== 'landmark' ? r.from : ATLAS.start, before = h.queue.length;
  h.target = to;
  h.route = null;
  const kept: string[] = [];
  for (const x of h.queue) if (x !== r.node && !conquered(s, x) && reachable(s, h, x, kept)) kept.push(x);
  h.queue = kept;
  s.atlas.retreats.push({ hero: h.id, node: r.node, to, cut: before - kept.length });
  if (s.atlas.retreats.length > 12) s.atlas.retreats.shift();
  return { node: r.node, to };
}

// ---------- talenter og Gold ----------
/** Hvor mange trin nodens talent har. En Landmark-node har intet talent: den åbner noget. */
export const nodeMax = (n: AtlasNode): number => n.talent?.max ?? 1;
/** Det, nodens talent giver på et trin (alt lægges sammen pr. trin). */
export const nodeTalent = (n: AtlasNode, rank: number): { stat: CardStat; value: number }[] => (n.talent?.fx ?? []).map(([stat, v]) => ({ stat, value: v * rank }));
/** Runder en pris til to betydende cifre, så den er pæn at læse. */
const nice = (v: number): number => {
  if (v < 10) return Math.max(1, Math.round(v));
  const p = Math.pow(10, Math.floor(Math.log10(v)) - 1);
  return Math.round(v / p) * p;
};
/** Prisen i Gold for trinnet efter `rank` (1 er erobret). Uendelig, når noden står på sit højeste trin eller ikke har et talent. */
export function nodeCostAt(n: AtlasNode, rank: number): number {
  if (!n.talent || n.size === 'landmark' || rank < 1 || rank >= n.talent.max) return Infinity;
  const minutes = ATLAS.cost.minutes[n.size][rank - 1];
  return minutes === undefined ? Infinity : nice(Math.max(ATLAS.cost.floor[n.size][rank - 1] ?? 0, curveAt(ATLAS.cost.rate, n.at) * minutes));
}
export const nodeCost = (s: GameState, id: string): number => nodeCostAt(atlasNode(id), nodeRank(s, id));
export const canUpgradeNode = (s: GameState, id: string): boolean => conquered(s, id) && s.gold.gte(nodeCost(s, id));
/** Løfter en erobret nodes talent et trin for Gold. */
export function upgradeNode(s: GameState, id: string): boolean {
  if (!canUpgradeNode(s, id)) return false;
  const cost = nodeCost(s, id);
  s.gold = s.gold.sub(cost);
  s.atlas.spent += cost;
  s.atlas.rank[id] = nodeRank(s, id) + 1;
  s.atlas.rev = nextCardRev();
  return true;
}
/** Antal noder, der kan løftes et trin lige nu (til mærket i menuen). */
export const atlasAffordable = (s: GameState): number => ATLAS_NODES.filter(n => canUpgradeNode(s, n.id)).length;
/**
 * Gold-trinene på kortet: hvor mange der er købt, hvor mange de erobrede noder har i alt, og hvor mange hele kortet har.
 * Det første trin er erobringen og tæller ikke med.
 */
export function atlasSteps(s: GameState): { bought: number; open: number; total: number } {
  let bought = 0, open = 0, total = 0;
  for (const n of ATLAS_NODES) {
    const steps = nodeMax(n) - 1, r = nodeRank(s, n.id);
    total += steps;
    if (r > 0) { open += steps; bought += r - 1; }
  }
  return { bought, open, total };
}

export type TalentTotals = Record<CardStat, number>;
const ZERO: TalentTotals = Object.freeze(Object.fromEntries(CARD_STATS.map(k => [k, 0]))) as TalentTotals;
const cache = new WeakMap<GameState, { rev: number; fx: TalentTotals }>();
/** De samlede effekter fra alle erobrede noders talenter, lagt sammen pr. slags. De lægges ind sammen med kortenes (cardFx i cards.ts). */
export function talentFx(s: GameState): TalentTotals {
  if (!ATLAS.on) return ZERO;
  const hit = cache.get(s);
  if (hit && hit.rev === s.atlas.rev) return hit.fx;
  const fx = { ...ZERO };
  for (const n of ATLAS_NODES) {
    const r = nodeRank(s, n.id);
    if (r > 0 && n.talent) for (const [stat, v] of n.talent.fx) fx[stat] += v * r;
  }
  cache.set(s, { rev: s.atlas.rev, fx });
  return fx;
}
