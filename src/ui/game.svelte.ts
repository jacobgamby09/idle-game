// Bindeleddet mellem kernen og UI'et: spillets tilstand, game loop, hændelser, gemning og offline-tid.
import { ATLAS, CARDS, CHEST, LOOP2, RARE, conquer, stockPack, giveCard, type PackId, type CardId, type CardSetId, advance, chestTuning, cloneState, dungeonRunner, fmt, fromSave, mountTuning, newGame, offlineProgress, slotOpen, startOpening, STEP, toSave, SAVE_VERSION, type GameEvent, type GameState, type OfflineReport, type PackResult, type ShardId, type SlotId, type ZdId } from '../core/index';
import { duration } from './labels';
import { TITLES, type Screen } from './screens';
import { toast } from './toasts.svelte';
import { pinGoal, readStats, rememberStats } from './preferences.svelte';
import { statsView } from './stats/records';
import { collectionView, focusFind, type FindId } from './relics/collection';
import { masteryView } from './mastery/collection';
import { announceAway, unlocks } from './unlocks.svelte';

// ---------- gemning ----------
// Spillet gemmes i browserens localStorage. Gemmet følger altså browseren og enheden.
// Lageret kan være lukket (privat vindue, blokeret site-data), så alle kald er pakket ind, og spillet kører videre uden.
const SAVE_KEY = 'warden-prototype:save';
/** Sekunder mellem to automatiske gem. */
export const SAVE_EVERY = 10;
/** Huller i tiden over dette (sekunder) regnes som fravær og spilles efter kernens regler for offline-tid. */
const GAP = 1.5;
/** Fravær fra et minut giver en kort besked, og fra fem minutter en oversigt. */
const NOTE_AFTER = 60, SHEET_AFTER = 300;

/** Testsider (art/qol-bud.html) kører spillet uden at læse eller skrive gemmet, så de ikke rører spillerens eget spil. */
const SKETCH = !!(globalThis as { __wardenSketch?: boolean }).__wardenSketch;

function readStore(): string | null {
  if (SKETCH) return null;
  try { return localStorage.getItem(SAVE_KEY); } catch { return null; }
}
function writeStore(key: string, text: string): boolean {
  if (SKETCH) return true;
  try { localStorage.setItem(key, text); return true; } catch { return false; }
}

const newSeed = () => Date.now() % 2147483647;

const boot = (() => {
  const raw = readStore();
  const loaded = raw ? fromSave(raw) : null;
  // Et gem, der ikke kan læses (fx fra en nyere version), lægges til side, før det bliver overskrevet.
  if (raw && !loaded) writeStore(SAVE_KEY + ':unreadable', raw);
  return loaded;
})();

/** Spillets tilstand. $state gør den reaktiv, så UI'et følger med, når kernen ændrer den. */
export const game = $state(boot?.state ?? newGame(newSeed()));
// Core Loop 2.0: et nyt spil starter direkte i Meadow. (Før startede det i The Spire: se Opening.svelte, som den gamle model stadig bruger.)
function begin(s: GameState): void {
  if (s.dungeon.seen) return;
  if (LOOP2.on) s.dungeon.seen = true;
  else startOpening(s);
}
begin(game);


/** UI-tilstand: aktuel skærm, skærmen menuen blev åbnet fra, valgt helt (deles af Hero, Gear og Zones), arkene og test-hastighed. */
export const ui = $state({
  screen: 'battle' as Screen,
  back: 'battle' as Screen,
  /** Når flere end tre aktiviteter er tilgængelige, kan hele listen stå åben i Menu. */
  allActivities: false,
  hero: 0,
  /** Company husker den kompakte holdliste, mens man besøger de andre skærme. */
  companyFolded: false,
  /** Bevar valget, fx når man vender tilbage fra The Forge. Gemmes kun i denne session. */
  gearSlot: 'weapon' as SlotId,
  /** En zone, Zones skal åbne arket for næste gang (sat af unlock-kortet for en ny zone). Zones nulstiller den. */
  zone: null as string | null,
  /** Zonen, hvis ark er åbent på Zones (zones/ZoneSheet.svelte), eller null. */
  zoneSheet: null as string | null,
  /** Noden, hvis ark er åbent på Atlas (atlas/AtlasSheet.svelte), eller null. */
  atlasNode: null as string | null,
  /** Arket Atlas Bonuses (summen af alle talenter) er åbent. */
  atlasBonuses: false,
  /**
   * Et forsøg i Endless Dungeon, der fylder skærmen (se DungeonRun.svelte): helten, det Floor, den gik ind på, og rekorden før.
   * Sat, når helten sendes ind, og nulstillet, når spilleren har set, hvordan det gik. Imens er resten af UI'et væk.
   */
  run: null as { hero: string; from: number; record: number } | null,
  /** Et run i en Zone Dungeon, som spilleren selv har startet, og som fylder skærmen (se DelveRun.svelte). Auto-Repeat kører på heltens kort på Battle. */
  delve: null as { hero: string; id: ZdId } | null,
  /** Hunt viser listen ved null. En valgt dungeon åbner dens portal. */
  dungeon: null as ZdId | null,
  missingDrops: false,
  relics: collectionView(),
  mastery: masteryView(),
  stats: statsView(game, boot ? readStats() : null),
  /** Den udfoldede etage i Mining. Ved null er alle etager foldet sammen. */
  depth: 1 as number | null,
  /** Hvilket af heltens to opsæt Abilities-skærmen viser: det til zoner og bosser eller det til dungeonen. */
  abilitySet: 'zones' as 'zones' | 'dungeon',
  /** Ved åbning fra Overview eller Heroes vælges det slot, spilleren trykkede på, én gang. */
  abilitySlot: null as number | null,
  /** Chest-skærmen: den valgte rarity (0 til 4), og den Shard, hvis ark er åbent (se chest/ShardSheet.svelte), eller null. */
  chest: { sel: 0, shard: null as ShardId | null },
  /**
   * Gold og Scrolls, som en kiste har givet, men som HUD'en ikke viser endnu: kernen giver alt, i det øjeblik der trykkes Open,
   * og tallene i HUD'en følger først med, når låget springer (se ChestsScreen.svelte).
   */
  hold: { gold: 0, scrolls: 0 },
  /** Skærmen Cards: den valgte fane, og sættet, som Deck og Collection viser ('all' er alle åbne sæt). */
  cards: { tab: 'packs' as 'packs' | 'deck' | 'collection', set: 'all' as 'all' | CardSetId },
  /** Kortet, hvis detalje-ark er åbent (cards/atlas/Detail.svelte). Det kan åbnes fra Deck, Collection og oversigten efter en pack. */
  card: null as CardId | null,
  /** Arket Total Card Bonuses er åbent (cards/BonusSheet.svelte). */
  cardBonuses: false,
  /** Åbning af en pack fra lageret (se cards/atlas/Reveal.svelte). `n` skifter for hver pack, så åbningen starter forfra. */
  pack: null as { result: PackResult; n: number } | null,
  speed: 1,
  /** Skærme, der lige er låst op og ikke er åbnet endnu. De får et NEW-mærke i menuen. */
  fresh: Object.fromEntries((boot?.fresh ?? []).filter(k => k in TITLES).map(k => [k, true])) as Partial<Record<Screen, true>>,
});

/** Hvornår der sidst blev gemt (ms siden 1970, 0 = ikke endnu), og om det lykkedes. */
export const saveInfo = $state({ at: 0, ok: true });

/** Oversigten over, hvad der skete, mens spilleren var væk. Vises, til den lukkes. */
export const away = $state({ report: null as OfflineReport | null });

// Kun på udviklingsserveren: en dør ind til tilstanden, så sjældne ting (fx et mount) kan prøves i browseren.
// `__warden.giveCard('arcane', 3)` giver kopier af et kort, og `__warden.ui` er UI'ets tilstand (fx `ui.cards.tab`).
// `__warden.conquer('cards')` erobrer en Atlas-node, og `__warden.stockPack('standard', 2)` lægger Booster Packs på lageret.
// `__warden.emit({ t: 'delve', ... })` sender en hændelse til UI'et, så fx sejrskortet efter et run kan ses med et bestemt fund.
// `away.report` kan sættes for at se oversigten "While you were away" uden at vente, og `__warden.preview()` viser den for en time på en kopi af spillet.
if ((import.meta as { env?: { DEV?: boolean } }).env?.DEV) (globalThis as Record<string, unknown>).__warden = { game, ui, mountTuning, chestTuning, chest: CHEST, rare: RARE, away, giveCard: (id: CardId, n = 1) => giveCard(game, id, n), conquer: (id: string) => conquer(game, id), stockPack: (p: PackId, n = 1) => stockPack(game, p, n), preview: () => { away.report = offlineProgress(cloneState(game), 3600); }, emit: (e: GameEvent) => emit(e) };

export const SPEEDS = [1, 4, 16] as const;

type Listener = (e: GameEvent) => void;
const listeners = new Set<Listener>();
const frameHooks = new Set<(dt: number, real: number) => void>();
const jumpHooks = new Set<() => void>();

/** Lytter til hændelser fra kernen. Returnerer en funktion, der stopper lytningen. */
export function onEvent(fn: Listener): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** Sender en hændelse fra UI'et til de samme lyttere som kernens hændelser (fx en ascension, som spilleren selv udløser). */
export function emit(e: GameEvent): void {
  for (const fn of listeners) guard(() => fn(e));
  save();
}

/** Kaldes hvert frame efter kernen er fremskrevet (fx til at tegne banerne). dt er spiltid, real er rigtig tid. */
export function onFrame(fn: (dt: number, real: number) => void): () => void {
  frameHooks.add(fn);
  return () => { frameHooks.delete(fn); };
}

/** Kaldes, når tilstanden er sprunget (offline-tid eller en nulstilling), så tællere og effekter kan starte forfra. */
export function onJump(fn: () => void): () => void {
  jumpHooks.add(fn);
  return () => { jumpHooks.delete(fn); };
}

let running = false;

const reported = new Set<string>();
/** Kører en lytter eller tegner. Fejl meldes én gang i konsollen i stedet for at vælte game loop. */
function guard(fn: () => void): void {
  try {
    fn();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!reported.has(msg)) {
      reported.add(msg);
      console.error(err);
    }
  }
}

/** Tidspunktet (ms siden 1970), tilstanden er regnet frem til. Et gem fra fremtiden (uret er stillet) giver ingen offline-tid. */
let simulatedTo = boot && boot.at > 0 ? Math.min(boot.at, Date.now()) : Date.now();
let sinceSave = 0;

/** Gemmer spillet nu. Returnerer false, hvis browseren ikke tillader det. */
export function save(): boolean {
  sinceSave = 0;
  const ok = writeStore(SAVE_KEY, JSON.stringify(toSave(game, simulatedTo, Object.keys(ui.fresh))));
  saveInfo.ok = ok;
  if (ok) saveInfo.at = Date.now();
  return ok;
}

/** Skærmen, der får NEW-mærket, når en mekanik låses op: kernen kalder stadig Cards for 'shop', fordi den åbner samme sted, som shoppen gjorde. */
export const freshScreen = <T extends string>(feature: T): T | 'cards' => (feature === 'shop' && CARDS.on ? 'cards' : feature);

/** Spiller den tid, spilleren var væk (en lukket side, en skjult fane eller en computer i dvale), og fortæller om det. */
function catchUp(seconds: number): void {
  // Der regnes på en almindelig kopi, fordi den reaktive tilstand er langsom at fremskrive så mange skridt.
  const copy = cloneState(game), hadShield = slotOpen(game, 'shield');
  const r = offlineProgress(copy, seconds);
  Object.assign(game, copy);
  for (const f of r.unlocked) ui.fresh[freshScreen(f)] = true;
  if (r.unlocked.includes('mining')) ui.fresh.forge = true;
  if (r.recruits.length && ui.screen !== 'hero') ui.fresh.hero = true;
  if (r.trophies.length && ui.screen !== 'mastery' && ui.screen !== 'trophies') ui.fresh.mastery = true;
  if (r.mounts.length && ui.screen !== 'mounts') ui.fresh.mounts = true;
  // Relics og Keystones fundet på Auto-Repeat, mens man var væk (version 90: de bor på Relics).
  if (r.rolls.length && ui.screen !== 'relics') ui.fresh.relics = true;
  if (r.firstChest && !CARDS.on && ui.screen !== 'shop') ui.fresh.shop = true;
  for (const fn of jumpHooks) guard(fn);
  save();

  // Efter et kort fravær er der ingen oversigt, så det store nye får sine kort. I oversigten er linjerne links.
  if (r.away < SHEET_AFTER) announceAway(game, r, hadShield);
  if (r.away >= SHEET_AFTER) {
    away.report = r;
  } else if (r.away >= NOTE_AFTER) {
    const levels = r.heroes.reduce((n, h) => n + Math.max(0, h.to - h.from), 0);
    const drops = r.drops.reduce((n, d) => n + d.n, 0);
    toast(
      `<b>Away ${duration(r.away)}</b> · +${fmt(r.gold)} Gold`
        + (levels ? ` · +${levels} Lv` : '')
        + (drops ? ` · ${drops} drop${drops > 1 ? 's' : ''}` : ''),
      5000,
    );
  }
}

/** Hændelser, der er værd at gemme med det samme, så de ikke kan gå tabt i de sidste sekunder før et gem. */
const SAVE_ON = new Set<GameEvent['t']>(['bossWin', 'newTier', 'trophy', 'unlock', 'levelUp', 'mount', 'floorUnlock', 'recruit', 'dungeonEnd', 'mobOpen', 'chest', 'delve', 'key', 'mineOpen', 'mineBoss', 'conquer', 'pack', 'route', 'retreat']);

/**
 * Starter game loop. Den tegner med requestAnimationFrame, og en reserve-timer holder spillet i gang, når der ikke tegnes.
 * En skjult side står stille. Når den vises igen, spilles tiden, der er gået, som offline-tid (se catchUp),
 * så en skjult fane og en lukket side giver det samme.
 */
export function startLoop(): () => void {
  if (running) return () => {};
  running = true;
  let last = performance.now();
  const step = (now: number) => {
    if (document.hidden) return;
    const wall = Date.now();
    const gap = (wall - simulatedTo) / 1000;
    simulatedTo = wall;
    if (gap > GAP) {
      last = now;
      // Åbningen spilles ikke, mens spilleren er væk: den venter.
      if (game.dungeon.seen) catchUp(gap);
      return;
    }
    // Det første frame kan have et tidsstempel, der ligger før `last`, så tiden må aldrig gå baglæns.
    const real = Math.max(0, Math.min(1, (now - last) / 1000));
    last = Math.max(last, now);
    // I åbningen står tiden stille, fra helten er faldet, til spilleren har set beskeden.
    const dt = !game.dungeon.seen && !dungeonRunner(game) ? 0 : real * ui.speed;
    const ev: GameEvent[] = [];
    advance(game, dt, STEP, ev);
    // En fejl i én lytter eller tegner må ikke stoppe de andre.
    for (const e of ev) for (const fn of listeners) guard(() => fn(e));
    for (const fn of frameHooks) guard(() => fn(dt, real));
    sinceSave += real;
    if (sinceSave >= SAVE_EVERY || ev.some(e => SAVE_ON.has(e.t))) save();
  };
  let raf = 0;
  // Næste frame bestilles først, så løkken overlever, selv hvis et frame fejler.
  const frame = (now: number) => { raf = requestAnimationFrame(frame); step(now); };
  raf = requestAnimationFrame(frame);
  const backup = setInterval(() => {
    const now = performance.now();
    if (now - last > 250) step(now);
  }, 250);
  // Der gemmes, når siden skjules eller lukkes. Tiden derfra bliver til offline-tid.
  const hide = () => { if (document.hidden) save(); };
  document.addEventListener('visibilitychange', hide);
  window.addEventListener('pagehide', save);
  return () => {
    cancelAnimationFrame(raf);
    clearInterval(backup);
    document.removeEventListener('visibilitychange', hide);
    window.removeEventListener('pagehide', save);
    running = false;
  };
}

// ---------- eksport og import af gemmet ----------
// Gemmet kan tages med som en kode (version 93): den samme JSON, som ligger i browserens lager, pakket som base64 med et mærke foran.
// Koden bruges til backup og til at flytte spillet til en anden browser, enhed eller adresse (fx fra en artifact til GitHub Pages).
const CODE_MARK = 'WARDEN1:';
/** Spillets gem som en kode, der kan kopieres. */
export function exportSave(): string {
  const json = JSON.stringify(toSave(game, simulatedTo, Object.keys(ui.fresh)));
  let bin = '';
  for (const b of new TextEncoder().encode(json)) bin += String.fromCharCode(b);
  return CODE_MARK + btoa(bin);
}
/** Et gem læst fra en kode, eller grunden til, at koden ikke kan bruges: tom, ikke en save-kode, eller fra en nyere version af spillet. */
export type SaveCode = { ok: true; state: GameState; at: number; fresh: string[] } | { ok: false; why: 'empty' | 'format' | 'newer' };
/** Læser en save-kode uden at røre spillet. Koden må have mellemrum og linjeskift i sig, og gemmets rå JSON kan også bruges. */
export function readSaveCode(code: string): SaveCode {
  const text = code.trim();
  if (!text) return { ok: false, why: 'empty' };
  let json = text;
  if (!text.startsWith('{')) {
    try {
      const bin = atob(text.replace(/^WARDEN\d+:/i, '').replace(/\s+/g, ''));
      json = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
    } catch { return { ok: false, why: 'format' }; }
  }
  let file: unknown;
  try { file = JSON.parse(json); } catch { return { ok: false, why: 'format' }; }
  const v = (file as { v?: unknown } | null)?.v;
  if (typeof v === 'number' && v > SAVE_VERSION) return { ok: false, why: 'newer' };
  const loaded = fromSave(file);
  return loaded ? { ok: true, ...loaded } : { ok: false, why: 'format' };
}
/**
 * Indlæser et gem fra en kode og afløser spillet i denne browser. Spillet, der stod her, lægges til side under `…:before-import`.
 * Tiden, siden koden blev lavet, spilles som offline-tid, som når et gem åbnes igen.
 */
export function importSave(code: string): boolean {
  const r = readSaveCode(code);
  if (!r.ok) return false;
  writeStore(SAVE_KEY + ':before-import', JSON.stringify(toSave(game, simulatedTo, Object.keys(ui.fresh))));
  resetGame(r.state);
  ui.fresh = Object.fromEntries(r.fresh.filter(k => k in TITLES).map(k => [k, true])) as Partial<Record<Screen, true>>;
  if (r.at > 0) simulatedTo = Math.min(r.at, Date.now());
  save();
  return true;
}

/** Starter helt forfra. Det gamle gem bliver overskrevet. En skitse kan give sin egen tilstand at starte fra. */
export function resetGame(state: GameState = newGame(newSeed())): void {
  pinGoal(null);
  rememberStats(null);
  Object.assign(game, state);
  begin(game);
  simulatedTo = Date.now();
  ui.screen = 'battle';
  ui.back = 'battle';
  ui.allActivities = false;
  ui.abilitySlot = null;
  ui.hero = 0;
  ui.companyFolded = false;
  ui.gearSlot = 'weapon';
  ui.zone = null;
  ui.zoneSheet = null;
  ui.atlasNode = null;
  ui.atlasBonuses = false;
  ui.run = null;
  ui.delve = null;
  ui.dungeon = null;
  ui.missingDrops = false;
  ui.relics = collectionView();
  ui.mastery = masteryView();
  ui.stats = statsView(game);
  ui.depth = 1;
  ui.chest = { sel: 0, shard: null };
  ui.hold = { gold: 0, scrolls: 0 };
  ui.cards = { tab: 'packs', set: 'all' };
  ui.pack = null;
  ui.card = null;
  ui.cardBonuses = false;
  ui.fresh = {};
  unlocks.queue.length = 0;
  away.report = null;
  for (const fn of jumpHooks) guard(fn);
  save();
}

export function go(screen: Screen, hero?: number) {
  // Atlas har afløst Zones: alt, der førte til Zones, fører til kortet.
  if (screen === 'zones' && ATLAS.on) screen = 'atlas';
  if (screen !== 'atlas') { ui.atlasNode = null; ui.atlasBonuses = false; }
  // Menu åbner listen. Direkte genveje sætter ui.dungeon, før de kalder go.
  if (screen !== 'dungeons' || ui.screen === 'menu') ui.dungeon = null;
  if (screen === 'stats') ui.stats.logbook = false;
  ui.relics.detail = null;
  ui.mastery.detail = null;
  ui.mastery.forecast = null;
  ui.screen = screen;
  delete ui.fresh[screen];
  // Trophy board hører til Mastery, så det fjerner også Mastery's NEW-mærke.
  if (screen === 'trophies') delete ui.fresh.mastery;
  if (hero !== undefined) ui.hero = hero;
}

/** Fra en helt, dens Keystone i Portal eller et konkret fund i offline-rapporten. */
export function openFind(id: FindId | null, hero?: number) {
  go('relics',hero);
  focusFind(ui.relics,id);
}

/** Menu-knappen: åbner menuen, og et tryk mere lukker den og går tilbage til skærmen, man kom fra. */
export function toggleMenu() {
  ui.atlasNode = null;
  ui.atlasBonuses = false;
  if (ui.screen === 'menu') {
    ui.screen = ui.back;
  } else {
    ui.back = ui.screen;
    ui.screen = 'menu';
  }
}
