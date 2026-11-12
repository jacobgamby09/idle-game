import Decimal from 'break_eternity.js';
import { MAX_TIER, MOBS, SHOP, SLOTS, TRAITS, type ShopId, type SlotId, type TraitId } from './data';
import { newGame, newHero, type GameState, type GearTrack, type Hero } from './state';
import { zoneOpen } from './zones';

// Gemning. Kernen laver tilstanden om til almindelig JSON og tilbage igen. Hvor den gemmes (fx localStorage), er UI'ets sag.
// Indlæsning stoler ikke på filen: alt, der mangler eller ser forkert ud, får værdien fra et nyt spil,
// så et gammelt gem stadig kan læses, når spillet får nye felter.
// Kampen gemmes ikke. Helten starter på vej mod sin mob med fuldt liv, og et bossforsøg i gang er afbrudt (det er gratis at prøve igen).

/** Hæves, når formatet ændres på en måde, der kræver en omskrivning i `migrate`. */
export const SAVE_VERSION = 1;

export interface SavedHero {
  id: string;
  name: string;
  level: number;
  xp: number;
  target: string;
  ascension: { count: number; essence: number; earned: number; traits: Record<string, number> };
}

export interface SaveFile {
  v: number;
  /** Tidspunktet (ms siden 1970), tilstanden er regnet frem til. Tiden derfra til nu er offline-tid. */
  at: number;
  state: {
    time: number;
    seed: number;
    /** Decimal som tekst. */
    gold: string;
    heroes: SavedHero[];
    gear: Record<string, { best: number; stash: number[] }>;
    kills: Record<string, number>;
    defeated: string[];
    shop?: Record<string, number>;
    mastery: { kills: Record<string, number>; bosses: Record<string, number>; merges: number; ascensions: number };
    lifetime: { kills: number; deaths: number; drops: number; bossAttempts: number; gold?: number; maxLevel: number };
  };
  /** UI'ets NEW-mærker (skærme, der er låst op og ikke åbnet endnu). Kernen sender dem bare videre. */
  fresh?: string[];
}

/** Tilstanden som almindelig JSON. `at` er tidspunktet, den er regnet frem til. */
export function toSave(s: GameState, at: number, fresh: string[] = []): SaveFile {
  return {
    v: SAVE_VERSION,
    at,
    state: {
      time: s.time,
      seed: s.seed,
      gold: s.gold.toString(),
      heroes: s.heroes.map(h => ({
        id: h.id, name: h.name, level: h.level, xp: h.xp, target: h.target,
        ascension: { count: h.ascension.count, essence: h.ascension.essence, earned: h.ascension.earned, traits: { ...h.ascension.traits } },
      })),
      gear: Object.fromEntries(SLOTS.map(sl => [sl.id, { best: s.gear[sl.id].best, stash: [...s.gear[sl.id].stash] }])),
      kills: { ...s.kills },
      defeated: Object.keys(s.defeated),
      shop: { ...s.shop },
      mastery: { kills: { ...s.mastery.kills }, bosses: { ...s.mastery.bosses }, merges: s.mastery.merges, ascensions: s.mastery.ascensions },
      lifetime: { ...s.lifetime },
    },
    fresh,
  };
}

/**
 * En selvstændig kopi af tilstanden, også kampen. UI'et regner offline-tid på en kopi,
 * fordi dens egen tilstand er reaktiv og derfor langsom at fremskrive hundredtusinder af skridt.
 */
export function cloneState(s: GameState): GameState {
  const copy = fromSave(toSave(s, 0))!.state;
  copy.heroes.forEach((h, i) => {
    const f = s.heroes[i]!.fight;
    h.target = s.heroes[i]!.target;
    h.fight = { ...f, enemy: f.enemy ? { ...f.enemy } : null };
  });
  return copy;
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Et endeligt tal på mindst `min`, ellers `fallback`. */
const num = (v: unknown, fallback: number, min = 0): number => (typeof v === 'number' && Number.isFinite(v) && v >= min ? v : fallback);
const int = (v: unknown, fallback: number, min = 0): number => Math.floor(num(v, fallback, min));
const str = (v: unknown, fallback: string): string => (typeof v === 'string' && v ? v : fallback);
/** Tællere pr. id. Alt, der ikke er et tal på mindst 0, springes over. */
function counts(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (isObj(v)) for (const [k, n] of Object.entries(v)) if (typeof n === 'number' && Number.isFinite(n) && n >= 0) out[k] = Math.floor(n);
  return out;
}

/** Skriver et gem fra en ældre version om til den nuværende. Der er kun én version endnu. */
function migrate(file: Obj): Obj {
  // Eksempel, når formatet ændres: if (file.v === 1) { ...omskriv file.state...; file.v = 2; }
  return file;
}

function loadHero(raw: unknown, i: number, s: GameState): Hero {
  const o = isObj(raw) ? raw : {};
  const want = str(o.target, MOBS[0]!.id);
  const mob = MOBS.find(m => m.id === want);
  const h = newHero(str(o.id, 'hero-' + (i + 1)), str(o.name, 'Hero ' + (i + 1)), mob && zoneOpen(s, mob.zone) ? mob.id : MOBS[0]!.id);
  h.level = int(o.level, 1, 1);
  h.xp = num(o.xp, 0);
  const a = isObj(o.ascension) ? o.ascension : {};
  const traits = isObj(a.traits) ? a.traits : {};
  h.ascension = {
    count: int(a.count, 0),
    essence: int(a.essence, 0),
    earned: int(a.earned, 0),
    traits: Object.fromEntries(TRAITS.map(t => [t.id, Math.min(t.max, int(traits[t.id], 0))])) as Record<TraitId, number>,
  };
  // Det optjente kan aldrig være mindre end det, der står tilbage.
  h.ascension.earned = Math.max(h.ascension.earned, h.ascension.essence);
  return h;
}

function loadGear(raw: unknown): Record<SlotId, GearTrack> {
  const o = isObj(raw) ? raw : {};
  const gear = {} as Record<SlotId, GearTrack>;
  for (const sl of SLOTS) {
    const g = isObj(o[sl.id]) ? (o[sl.id] as Obj) : {};
    const list = Array.isArray(g.stash) ? g.stash : [];
    const stash = Array.from({ length: MAX_TIER + 1 }, (_, t) => (t ? int(list[t], 0) : 0));
    gear[sl.id] = { best: Math.min(MAX_TIER, int(g.best, 0)), stash };
  }
  return gear;
}

/**
 * Læser et gem, som tekst eller som objekt. Returnerer null, hvis det ikke er et gem, eller hvis det kommer fra en nyere version.
 * Felter, der mangler, får værdien fra et nyt spil.
 */
export function fromSave(raw: unknown): { state: GameState; at: number; fresh: string[] } | null {
  let file: unknown = raw;
  if (typeof raw === 'string') {
    try { file = JSON.parse(raw); } catch { return null; }
  }
  if (!isObj(file) || typeof file.v !== 'number' || file.v < 1 || file.v > SAVE_VERSION || !isObj(file.state)) return null;
  const st = migrate(file).state as Obj;

  // Seedet er RNG'ens tilstand og kan være et hvilket som helst heltal, også negativt.
  const s = newGame(typeof st.seed === 'number' && Number.isInteger(st.seed) ? st.seed : 1);
  s.time = num(st.time, 0);
  try {
    const gold = new Decimal(str(st.gold, '0'));
    s.gold = gold.gte(0) && Decimal.isFinite(gold) ? gold : new Decimal(0);
  } catch { /* guldet bliver 0 */ }
  if (Array.isArray(st.defeated)) for (const id of st.defeated) if (typeof id === 'string') s.defeated[id] = true;
  s.kills = { ...s.kills, ...counts(st.kills) };
  s.gear = loadGear(st.gear);
  // Heltene læses efter de klarede bosser, så en helt kun kan stå i en åben zone.
  if (Array.isArray(st.heroes) && st.heroes.length) s.heroes = st.heroes.map((h, i) => loadHero(h, i, s));

  const shop = isObj(st.shop) ? st.shop : {};
  s.shop = Object.fromEntries(SHOP.map(d => [d.id, Math.min(d.max, int(shop[d.id], 0))])) as Record<ShopId, number>;

  const m = isObj(st.mastery) ? st.mastery : {};
  s.mastery = { kills: counts(m.kills), bosses: counts(m.bosses), merges: int(m.merges, 0), ascensions: int(m.ascensions, 0) };
  const l = isObj(st.lifetime) ? st.lifetime : {};
  s.lifetime = {
    kills: int(l.kills, 0), deaths: int(l.deaths, 0), drops: int(l.drops, 0), bossAttempts: int(l.bossAttempts, 0),
    gold: num(l.gold, 0),
    maxLevel: Math.max(int(l.maxLevel, 1, 1), ...s.heroes.map(h => h.level)),
  };

  return {
    state: s,
    at: num(file.at, 0),
    fresh: Array.isArray(file.fresh) ? file.fresh.filter((x): x is string => typeof x === 'string') : [],
  };
}
