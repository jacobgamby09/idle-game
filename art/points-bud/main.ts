// Klikbar mockup af skill points og den nye, enkle ascension, lagt oven på spillets rigtige kerne og bane.
// Ægte: kampen, Gold, levels, drops, shoppen, merges, zonerne og bosserne (src/core) og banen (src/ui/battle/lane.ts).
// Mock: alt om points og ascension ligger kun i denne fil. Intet gemmes.
//
// Sådan rammer mockuppen kernen uden at ændre den: heltens points skrives ind som levels i kernens traits (Might, Vigor osv.),
// så heroStats regner dem med. Ascensionens bonus til Damage og Health lægges oven i Might og Vigor, og XP-boostet
// skrives som optjent Essence, som kernen ganger XP med.
import {
  BOSSES, Decimal, ESSENCE, MAX_TIER, MOBS, SHOP, STEP, TRAITS, ZONES, addHero, addItems, advance, bossDef, bossStatus, buyShop, canBuyShop,
  canChallenge, canMerge, challenge, chestDef, estimate, fmt, heroStats, isChestEnemy, isMountEnemy, levelMult, merge, mergeCost, mobDef, mountDef,
  newGame, openSlots, reqProgress, setTarget, shopCost, shopMaxed, shopUnlocked, walkTime, xpMult, xpToNext, zoneDef, zoneOpen,
  type GameEvent, type GameState, type Hero, type ShopId, type TraitId,
} from '../../src/core/index';
import { drawLane, laneEvent, resetFx, stepFx } from '../../src/ui/battle/lane';
import { bonusText, enemyTags, shopValue, slotDef, tierClass, xpEffect } from '../../src/ui/labels';

type Screen = 'battle' | 'menu' | 'heroes' | 'ascension' | 'shop' | 'zones' | 'gear';

// ---------- reglerne i oplægget (pladsholdere) ----------
const RULES = {
  /** Det level, den første ascension kræver, og hvor mange levels kravet vokser for hver ascension. */
  firstLevel: 14, levelStep: 3,
  /** Hvad XP ganges med pr. ascension, og hvad Damage og Health får pr. ascension. */
  xpMult: 1.25, statBonus: 0.05,
  /** Reset points koster så meget Gold pr. point, ganget med (ascension + 1). */
  respec: 10,
};
const reqLevel = (a = A.level) => RULES.firstLevel + RULES.levelStep * a;
const xpAt = (a: number) => RULES.xpMult ** a;
const statAt = (a: number) => RULES.statBonus * a;

/** `val` er effekten af n points med ord, og `next` er den korte udgave til "→", så linjen kan være på en telefon. */
interface Stat { id: TraitId; name: string; icon: string; opens: number; val: (n: number) => string; next: (n: number) => string }
/** De stats, points sættes i. `opens` er den ascension, der åbner den. Loftet er traittens maks i kernen. */
const STATS: Stat[] = [
  { id: 'might', name: 'Might', icon: 'sword', opens: 0, val: n => `+${n * 10}% Damage`, next: n => `+${n * 10}%` },
  { id: 'vigor', name: 'Vigor', icon: 'heart', opens: 0, val: n => `+${n * 10}% Health`, next: n => `+${n * 10}%` },
  { id: 'haste', name: 'Haste', icon: 'bolt', opens: 0, val: n => `+${(n * 0.05).toFixed(2)} attacks/s`, next: n => `+${(n * 0.05).toFixed(2)}` },
  { id: 'precision', name: 'Precision', icon: 'target', opens: 1, val: n => `${n * 2}% crit chance`, next: n => `${n * 2}%` },
  { id: 'ferocity', name: 'Ferocity', icon: 'flame', opens: 3, val: n => `Crit ×${(1.5 + n * 0.1).toFixed(1)}`, next: n => `×${(1.5 + n * 0.1).toFixed(1)}` },
  { id: 'fortune', name: 'Fortune', icon: 'star', opens: 5, val: n => `+${n}% loot chance`, next: n => `+${n}%` },
];
const CAP = Object.fromEntries(TRAITS.map(t => [t.id, t.max])) as Record<TraitId, number>;
const TRAIT_STEP = Object.fromEntries(TRAITS.map(t => [t.id, t.step])) as Record<TraitId, number>;

const BREAKS = [
  { at: 1, name: 'Precision', desc: 'A new stat for your points: crit chance' },
  { at: 3, name: 'Ferocity', desc: 'A new stat for your points: bigger crits' },
  { at: 5, name: 'Fortune', desc: 'A new stat for your points: loot chance' },
  { at: 8, name: 'Head start', desc: 'Every hero starts an ascension with 5 points' },
  { at: 12, name: 'Head start II', desc: 'Every hero starts an ascension with 10 points' },
];
const headStart = () => (A.level >= 12 ? 10 : A.level >= 8 ? 5 : 0);

// ---------- tilstand ----------
interface Build {
  pts: Record<TraitId, number>;
  /** Rækkefølgen, points er sat i siden sidste ascension. */
  order: TraitId[];
  /** Rækkefølgen fra forrige ascension, og det, der er tilbage af den at sætte. */
  last: TraitId[];
  queue: TraitId[];
  repeat: boolean;
}
let game: GameState;
let speed = 4;
let screen: Screen = 'battle', back: Screen = 'battle';
/** Den fælles ascension. */
let A = { level: 0, seen: false };
let builds = new Map<string, Build>();
/** Helten, Zones viser. */
let sel = 0;
/** Helten, hvis Ascend-knap venter på et tryk mere. */
let sure: string | null = null;
let log: { t: number; hero: string; xp: number; gold: number }[] = [];

const zero = () => Object.fromEntries(TRAITS.map(t => [t.id, 0])) as Record<TraitId, number>;
function build(h: Hero): Build {
  let b = builds.get(h.id);
  if (!b) { b = { pts: zero(), order: [], last: [], queue: [], repeat: false }; builds.set(h.id, b); }
  return b;
}
const total = (h: Hero) => h.level - 1 + headStart();
const spent = (h: Hero) => build(h).order.length;
const free = (h: Hero) => Math.max(0, total(h) - spent(h));
const isOpen = (st: Stat) => A.level >= st.opens;
const room = (h: Hero, st: Stat) => (isOpen(st) ? CAP[st.id] - build(h).pts[st.id] : 0);
const statOf = (id: TraitId) => STATS.find(s => s.id === id)!;

/** Skriver heltens points og den fælles ascension ind i kernens tal. */
function apply(h: Hero): void {
  const b = build(h);
  for (const t of TRAITS) {
    const extra = t.id === 'might' || t.id === 'vigor' ? statAt(A.level) / TRAIT_STEP[t.id] : 0;
    h.ascension.traits[t.id] = b.pts[t.id] + extra;
  }
  h.ascension.earned = (xpAt(A.level) - 1) / ESSENCE.xpPerEssence;
}

function addPoint(h: Hero, id: TraitId, n = 1): void {
  const b = build(h), st = statOf(id);
  for (let i = 0; i < n && free(h) > 0 && room(h, st) > 0; i++) { b.pts[id]++; b.order.push(id); }
  apply(h);
}

/** Repeat last build: sætter de points, der er kommet, i samme rækkefølge som sidst. */
function autoFill(h: Hero): void {
  const b = build(h);
  if (!b.repeat) return;
  while (free(h) > 0 && b.queue.length) {
    const id = b.queue.shift()!;
    if (room(h, statOf(id)) > 0) addPoint(h, id);
  }
}

const respecCost = (h: Hero) => RULES.respec * spent(h) * (A.level + 1);
function respec(h: Hero): void {
  const cost = respecCost(h);
  if (!spent(h) || game.gold.lt(cost)) return;
  game.gold = game.gold.sub(cost);
  const b = build(h);
  b.pts = zero(); b.order = []; b.queue = [];
  apply(h);
  toast(`<b>${h.name}</b> · ${total(h)} points to place again`);
}

const canAscend = (h: Hero) => h.level >= reqLevel() && h.fight.mode !== 'boss';
/** Den første mob i den world, helten står i. Dér starter helten forfra efter en ascension. */
function firstMob(h: Hero): string {
  const world = zoneDef(mobDef(h.target).zone).world;
  return ZONES.find(z => z.world === world)!.mobs[0]!.id;
}
function ascend(h: Hero): void {
  if (!canAscend(h)) return;
  const from = h.level, b = build(h), home = firstMob(h);
  A.level++;
  b.last = b.order.slice();
  b.queue = b.last.slice();
  b.pts = zero(); b.order = [];
  // Første gang slås Repeat last build til, så den næste tur koster nul tryk, medmindre man vil noget andet.
  if (h.ascension.count === 0 && !b.repeat) b.repeat = true;
  h.ascension.count++;
  h.level = 1;
  h.xp = 0;
  // Helten går selv tilbage til worldens første mob. Ellers står den på en mob, den ikke kan klare på Lv 1.
  h.target = home;
  h.fight = { mode: 'farm', boss: null, phase: 'walk', timer: walkTime(game), hp: Infinity, atk: 0, enemy: null, next: null };
  // Multiplieren er fælles, så alle helte får den med det samme.
  for (const x of game.heroes) apply(x);
  autoFill(h);
  laneEvent({ t: 'ascend', hero: h.id, essence: 0, count: h.ascension.count });
  toast(`<b>Ascension ${A.level}</b> · ${h.name} starts over at Lv 1 on ${mobDef(home).name} (was Lv ${from}) · XP ×${xpAt(A.level).toFixed(2)}, +${Math.round(statAt(A.level) * 100)}% Damage and Health`, 7000);
  const br = BREAKS.find(x => x.at === A.level);
  if (br) toast(`<b>${br.name}</b> · ${br.desc}`, 7000);
}

function start(): void {
  game = newGame(1 + Math.floor(Math.random() * 1e6));
  A = { level: 0, seen: false };
  builds = new Map();
  sel = 0; sure = null; log = [];
  screen = back = 'battle';
  resetFx();
  apply(game.heroes[0]!);
}

/** Sætter points efter en fast prioritet, til der ikke er flere. Bruges af springene. */
function place(h: Hero, prio: TraitId[], n: number): void {
  for (let i = 0, guard = 0; i < n && guard < 400; guard++) {
    const id = prio[guard % prio.length]!;
    if (free(h) > 0 && room(h, statOf(id)) > 0) { addPoint(h, id); i++; }
    if (free(h) === 0) break;
  }
}

/** Lv 14 i Meadow, klar til den første ascension: 12 points sat og ét frit. */
function startFirst(): void {
  start();
  const h = game.heroes[0]!;
  h.level = 14;
  game.lifetime.maxLevel = 14;
  game.kills = { ...game.kills, slime: 230, wolf: 150, boar: 95 };
  game.mastery.kills = { slime: 230, wolf: 150, boar: 95 };
  game.lifetime.kills = 475;
  game.lifetime.gold = 3200;
  game.gold = new Decimal(900);
  addItems(game, 'weapon', 2, 1); addItems(game, 'weapon', 1, 2);
  addItems(game, 'armor', 1, 2); addItems(game, 'amulet', 1, 1);
  game.lifetime.drops = 11;
  Object.assign(game.shop, { stride: 2, rest: 2, bounty: 2, sharpen: 1 });
  setTarget(game, h, 'boar');
  place(h, ['might', 'vigor', 'might', 'vigor', 'haste'], 12);
  A.seen = true;
}

/** Ascension 4 med to helte: Forest er åben, Hero 1 nærmer sig kravet, og Hero 2 er lige startet forfra med Repeat last build. */
function startLater(): void {
  start();
  const meadow = ZONES[0]!, forest = ZONES[1]!;
  A = { level: 4, seen: true };
  game.defeated[meadow.boss.id] = true;
  game.lifetime.bossAttempts = 3;
  game.kills = { ...game.kills, slime: 900, wolf: 700, boar: 620, [forest.mobs[0]!.id]: 260, [forest.mobs[1]!.id]: 120 };
  game.mastery.kills = { ...game.kills };
  game.lifetime.kills = 2600;
  game.lifetime.gold = 42000;
  game.gold = new Decimal(6000);
  addItems(game, 'weapon', 3, 1); addItems(game, 'weapon', 2, 3);
  addItems(game, 'armor', 2, 1); addItems(game, 'armor', 1, 2);
  addItems(game, 'amulet', 2, 1); addItems(game, 'shield', 1, 2);
  game.lifetime.drops = 70;
  Object.assign(game.shop, { stride: 5, recovery: 3, rest: 4, bounty: 6, sharpen: 3, toughen: 3 });

  const h1 = game.heroes[0]!;
  h1.level = 24; h1.ascension.count = 3;
  game.lifetime.maxLevel = 24;
  setTarget(game, h1, forest.mobs[1]!.id);
  const b1 = build(h1);
  b1.repeat = true;
  place(h1, ['might', 'precision', 'might', 'vigor', 'ferocity', 'haste'], 23);
  b1.last = b1.order.slice();

  const h2 = addHero(game, 'Hero 2', meadow.mobs[2]!.id);
  h2.level = 9; h2.ascension.count = 1;
  const b2 = build(h2);
  b2.repeat = true;
  // Hero 2's forrige build var bygget til at holde: Vigor og Haste først.
  b2.last = ['vigor', 'vigor', 'haste', 'vigor', 'might', 'haste', 'vigor', 'might', 'vigor', 'haste', 'might', 'vigor', 'might', 'vigor', 'might', 'haste', 'vigor'];
  b2.queue = b2.last.slice();
  for (const h of game.heroes) apply(h);
  autoFill(h2);
}

// ---------- hændelser fra kernen ----------
function onEvent(e: GameEvent): void {
  if (e.t === 'kill') log.push({ t: game.time, hero: e.hero, xp: e.xp, gold: e.gold });
  if (e.t === 'unlock' && e.feature === 'shop') toast('<b>Shop unlocked</b> · spend your Gold on upgrades', 5000);
  if (e.t === 'bossWin') toast(`<b>${bossDef(e.boss).name}</b> defeated`, 6000);
  if (e.t === 'bossLose') toast(`<b>${bossDef(e.boss).name}</b> was too strong. Grind and try again.`, 5000);
}

/** Det, der sker af sig selv: points sættes, hvis Repeat last build er slået til, og Ascension viser sig ved det første krav. */
function watch(): void {
  for (const h of game.heroes) autoFill(h);
  if (!A.seen && game.heroes.some(h => h.level >= RULES.firstLevel)) {
    A.seen = true;
    toast('<b>Ascension unlocked</b> · start over at Lv 1 with a permanent bonus', 6000);
  }
  const cut = game.time - 60;
  while (log.length && log[0]!.t < cut) log.shift();
}
function rates(h: Hero): { xp: number; gold: number } {
  const span = Math.max(10, Math.min(60, game.time)) / 60, mine = log.filter(x => x.hero === h.id);
  return { xp: mine.reduce((n, x) => n + x.xp, 0) / span, gold: mine.reduce((n, x) => n + x.gold, 0) / span };
}

// ---------- tegning ----------
const ICONS: Record<string, string> = {
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10h3.4a1.6 1.6 0 0 1 0 3.2H9.5"/>',
  battle: '<path d="M5 19L17 7M14 5h5v5M5 5l4.5 4.5M14.5 14.5L19 19"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  cart: '<path d="M4 5h2l2 10h9l2-7H7"/><circle cx="9.5" cy="18.5" r="1.3"/><circle cx="16.5" cy="18.5" r="1.3"/>',
  map: '<path d="M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14"/>',
  sword: '<path d="M19 4h-4l-8 8 4 4 8-8zM6 13l5 5M5 19l2.5-2.5"/>',
  chest: '<path d="M6 5h12l1 5-3 9H8l-3-9zM9 5v4h6V5"/>',
  amulet: '<path d="M6 4c0 5 3 7 6 8 3-1 6-3 6-8"/><circle cx="12" cy="16" r="3.5"/>',
  shield: '<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/>',
  boot: '<path d="M8 4h5v9l5 2a2 2 0 0 1 2 2v2H6v-5z"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  flame: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
  lock: '<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
  star: '<path d="M12 4l2.4 5 5.6.7-4 3.9 1 5.4-5-2.7-5 2.7 1-5.4-4-3.9 5.6-.7z"/>',
  bolt: '<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6"/>',
  crystal: '<path d="M12 3l6 6-6 12-6-12z"/><path d="M6 9h12"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  reset: '<path d="M5 12a7 7 0 1 0 2.2-5.1M5 5v4h4"/>',
};
const ic = (name: string, size = 16) =>
  `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
const pct = (a: number, b: number) => `${Math.max(0, Math.min(100, (a / b) * 100)).toFixed(1)}%`;
const SLOT_ICON: Record<string, string> = { weapon: 'sword', armor: 'chest', amulet: 'amulet', shield: 'shield' };
const SHOP_ICON: Record<string, string> = { stride: 'boot', recovery: 'heart', rest: 'flame', bounty: 'coin', sharpen: 'sword', toughen: 'chest' };

function heroCard(h: Hero, i: number): string {
  const f = h.fight, inBoss = f.mode === 'boss' && !!f.boss, mob = mobDef(h.target), r = rates(h);
  const special = f.enemy && (isMountEnemy(f.enemy.id) || isChestEnemy(f.enemy.id)) ? f.enemy.id : f.mode === 'farm' ? f.next : null;
  const xm = inBoss ? 1 : xpMult(h.level, mob.level);
  const line = inBoss ? `<span class="bossname">${bossDef(f.boss!).name}</span>`
    : special ? `<span class="wild">${isMountEnemy(special) ? `${mountDef(special).name} · rare` : chestDef(special).name}</span>`
    : `${mob.name} <span class="mlv">Lv ${mob.level}</span>`;
  const n = free(h);
  const flags = [
    n > 0 ? `<button type="button" class="flag" data-act="go:heroes" aria-label="${n} skill points to place">${n} ${n === 1 ? 'point' : 'points'}</button>` : '',
    A.seen && canAscend(h) ? '<button type="button" class="flag ready" data-act="go:ascension" aria-label="Ready to ascend">Ascend</button>' : '',
  ].join('');
  return `<article class="card hcard${inBoss ? ' boss' : ''}" data-k="hero-${i}">
    <div class="hc-head">
      <div class="hc-left"><span class="hc-name">${h.name} <span class="lv">Lv ${h.level}</span></span><div class="hc-flags">${flags}</div></div>
      <span class="hc-zone"><b>${zoneDef(mob.zone).name}</b><br>${line}</span>
    </div>
    <canvas id="lane-${i}" aria-label="${h.name} fighting"></canvas>
    <div class="xp"><i style="width:${pct(h.xp, xpToNext(h.level))}"></i></div>
    <div class="counters">
      <div class="ctr"><small>Kills</small><b>${fmt(game.kills[h.target] ?? 0)}</b><span class="note"></span></div>
      <div class="ctr"><small>XP/min</small><b>${fmt(Math.round(r.xp))}</b><span class="note${xm > 1 ? ' up' : ''}">${xpEffect(xm)}</span></div>
      <div class="ctr"><small>Gold/min</small><b>${fmt(Math.round(r.gold))}</b><span class="note"></span></div>
      <div class="ctr"><small>Drops</small><b>${fmt(game.lifetime.drops)}</b><span class="note"></span></div>
    </div>
  </article>`;
}
const battle = () => `<div class="view-in" data-k="battle">${game.heroes.map(heroCard).join('')}</div>`;

function menu(): string {
  const merges = openSlots(game).reduce((n, s) => n + [...Array(MAX_TIER).keys()].filter(t => canMerge(game, s.id, t + 1)).length, 0);
  const afford = SHOP.filter(d => d.section === 'battle' && canBuyShop(game, d.id)).length;
  const boss = BOSSES.some(b => bossStatus(game, b.id) === 'ready');
  const pts = game.heroes.reduce((n, h) => n + free(h), 0);
  const tile = (go: Screen, icon: string, name: string, badge = '') =>
    `<button type="button" class="tile" data-act="go:${go}">${ic(icon, 24)}${name}${badge ? `<span class="badge">${badge}</span>` : ''}</button>`;
  const locked = (name: string, need: string) => `<div class="tile locked">${ic('lock', 24)}${name}<small>${need}</small></div>`;
  return `<div class="view-in" data-k="menu">
    <h2>Permanent</h2>
    <div class="tiles">${tile('gear', 'sword', 'Gear', merges ? String(merges) : '')}</div>
    <h2>This Prestige</h2>
    <div class="tiles">
      ${tile('heroes', 'user', 'Heroes', pts ? String(pts) : '')}
      ${A.seen ? tile('ascension', 'crystal', 'Ascension', game.heroes.some(canAscend) ? 'READY' : '') : locked('Ascension', `Hero Lv ${RULES.firstLevel}`)}
      ${tile('zones', 'map', 'Zones', boss ? 'BOSS' : '')}
      ${shopUnlocked(game) ? tile('shop', 'cart', 'Shop', afford ? String(afford) : '') : locked('Shop', '25 Gold')}
    </div>
    <p class="sub">The mock-up only has the screens you need to try points and ascension.</p>
  </div>`;
}

function statRow(h: Hero, i: number, st: Stat): string {
  if (!isOpen(st)) return `<div class="stat locked"><span class="icbox">${ic('lock', 16)}</span><b>${st.name}</b><span>Ascension ${st.opens}</span></div>`;
  const n = build(h).pts[st.id], cap = CAP[st.id], left = free(h), space = cap - n, can = left > 0 && space > 0;
  const five = Math.min(5, left, space);
  return `<div class="stat${n ? ' has' : ''}">
    <span class="icbox">${ic(st.icon, 18)}</span>
    <div class="body">
      <div class="top"><b>${st.name}</b><span>${st.val(n)}${can ? ` <em>→ ${st.next(n + 1)}</em>` : ''}</span></div>
      <div class="pips" role="img" aria-label="${n} of ${cap}">${Array.from({ length: cap }, (_, k) => `<i${k < n ? ' class="on"' : ''}></i>`).join('')}</div>
    </div>
    <div class="adds">
      ${left >= 5 && five >= 2 ? `<button type="button" class="add" data-act="pt:${i}:${st.id}:${five}" aria-label="Put ${five} points in ${st.name}">+${five}</button>` : ''}
      <button type="button" class="add" data-act="pt:${i}:${st.id}:1"${can ? '' : ' disabled'} aria-label="Put a point in ${st.name}">${space > 0 ? '+' : 'MAX'}</button>
    </div>
  </div>`;
}

function heroBox(h: Hero, i: number): string {
  const b = build(h), s = heroStats(game, h), mob = mobDef(h.target), left = free(h), cost = respecCost(h);
  const queued = b.repeat && b.queue.length ? ` · next: ${statOf(b.queue[0]!).name}` : '';
  return `<section class="card hbox" data-k="box-${i}">
    <div class="hb-head"><b>${h.name}</b><span>Lv ${h.level} · <span class="lvb">+${Math.round((levelMult(h.level) - 1) * 100)}%</span><br>${zoneDef(mob.zone).name} · ${mob.name}</span></div>
    <div class="xp"><i style="width:${pct(h.xp, xpToNext(h.level))}"></i></div>
    <div class="nums">
      <div class="ctr"><small>Damage</small><b>${fmt(Math.round(s.damage))}</b></div>
      <div class="ctr"><small>Health</small><b>${fmt(Math.round(s.maxHp))}</b></div>
      <div class="ctr"><small>Speed</small><b>${s.speed.toFixed(2)}/s</b></div>
      <div class="ctr"><small>Crit</small><b>${Math.round(s.critChance * 100)}%</b></div>
    </div>
    <div class="ptsbar"><h3>Skill points</h3>${left > 0 ? `<span class="free">${left} to place</span>` : `<span>${spent(h)} placed${queued}</span>`}</div>
    ${STATS.map(st => statRow(h, i, st)).join('')}
    <div class="hb-foot">
      ${b.last.length || b.repeat ? `<button type="button" class="tog" data-act="repeat:${i}" aria-pressed="${b.repeat}"><i></i>Repeat last build</button>` : ''}
      <button type="button" class="btn sm ghost" data-act="respec:${i}"${spent(h) && game.gold.gte(cost) ? '' : ' disabled'} aria-label="Reset the points of ${h.name} for ${cost} Gold">${ic('reset', 14)}Reset points · ${ic('coin', 13)}${fmt(cost)}</button>
    </div>
  </section>`;
}
const heroes = () => `<div class="view-in" data-k="heroes">
  <div class="shead"><h1>Heroes</h1><span class="sub">This Prestige</span></div>
  <p class="sub">One point for every level. Points stay where you put them until the hero ascends.</p>
  ${game.heroes.map(heroBox).join('')}
</div>`;

function ascension(): string {
  const a = A.level, need = reqLevel();
  const whos = game.heroes.map((h, i) => {
    const ok = canAscend(h), ask = sure === h.id;
    return `<section class="card who${ok ? ' ready' : ''}" data-k="who-${i}">
      <span class="nm">${h.name} <span>Lv ${h.level} / ${need}</span></span>
      <button type="button" class="btn sm ascbtn${ask ? ' sure' : ''}" data-act="asc:${i}"${ok ? '' : ' disabled'}>${ask ? 'Reset to Lv 1?' : h.fight.mode === 'boss' ? 'In a boss fight' : 'Ascend'}</button>
      <div class="meter ess"><i style="width:${pct(h.level - 1, need - 1)}"></i></div>
    </section>`;
  }).join('');
  const breaks = BREAKS.map(b => `<div class="brk${a >= b.at ? '' : ' todo'}">
      <span class="at">${b.at}</span><div><b>${b.name}</b><span>${b.desc}</span></div>${a >= b.at ? `<span class="chip">${ic('check', 12)}Open</span>` : ''}
    </div>`).join('');
  return `<div class="view-in" data-k="ascension">
    <div class="shead"><h1>Ascension</h1><span class="sub">Shared by all heroes</span></div>
    <section class="card asc">
      <div class="big"><b>Ascension ${a}</b><span>Next needs Hero Lv ${need}</span></div>
      <div class="mults">
        <div class="mult"><small>XP</small><b>×${xpAt(a).toFixed(2)}</b><em>→ ×${xpAt(a + 1).toFixed(2)}</em></div>
        <div class="mult"><small>Damage and Health</small><b>+${Math.round(statAt(a) * 100)}%</b><em>→ +${Math.round(statAt(a + 1) * 100)}%</em></div>
      </div>
      <p class="sub">An ascension sends one hero back to Lv 1 and to the first mob of its world, and hands back its skill points. Gear, zones and the other heroes stay as they are.</p>
    </section>
    ${whos}
    <div class="sec"><h2>Breakpoints</h2><span class="sub">Unlocked by ascension level</span></div>
    ${breaks}
  </div>`;
}

function shop(): string {
  const cards = SHOP.filter(d => d.section === 'battle').map(d => {
    const n = game.shop[d.id], maxed = shopMaxed(game, d.id), can = canBuyShop(game, d.id);
    return `<section class="card up${can ? ' can' : ''}${maxed ? ' maxed' : ''}">
      <span class="icbox">${ic(SHOP_ICON[d.id]!, 22)}</span>
      <div class="body"><div class="top"><b>${d.name}</b><span class="n">${n}/${d.max}</span></div><span class="desc">${d.desc}</span>
        <span class="val">${shopValue(d.id, n)}${maxed ? '' : `<i>→</i><em>${shopValue(d.id, n + 1)}</em>`}</span></div>
      ${maxed ? '<span class="max">MAX</span>'
        : `<button type="button" class="btn sm buy${can ? ' primary' : ''}" data-act="buy:${d.id}"${can ? '' : ' disabled'}>${ic('coin', 14)}${fmt(shopCost(game, d.id))}</button>`}
    </section>`;
  }).join('');
  return `<div class="view-in" data-k="shop">
    <div class="shead"><h1>Shop</h1><span class="sub">This Prestige</span></div>
    <div class="sec"><h2>Battle</h2><span class="sub">Faster fights and stronger heroes</span></div>
    ${cards}
  </div>`;
}

function zones(): string {
  const hero = game.heroes[Math.min(sel, game.heroes.length - 1)]!;
  const pick = game.heroes.length > 1
    ? `<div class="sw">${game.heroes.map((h, i) => `<button type="button" data-act="sel:${i}" aria-pressed="${h === hero}">${h.name} · Lv ${h.level}</button>`).join('')}</div>` : '';
  const body = ZONES.map(z => {
    if (!zoneOpen(game, z.id)) return `<div class="empty">${ic('lock', 18)}<span><b>${z.name}</b><br>Locked</span></div>`;
    const lv = z.mobs.map(m => m.level);
    const mobs = z.mobs.map(m => {
      const here = hero.target === m.id && hero.fight.mode === 'farm', e = estimate(game, hero, m.id), xe = xpEffect(xpMult(hero.level, m.level));
      return `<section class="card mob${here ? ' here' : ''}">
        <span class="nm">${m.name} <span>Lv ${m.level}</span>${enemyTags(m).map(t => `<span class="chip">${t.text}</span>`).join('')}</span>
        ${here ? '<span class="chip ok">Here</span>' : `<button type="button" class="btn sm primary" data-act="target:${m.id}">Fight</button>`}
        <span class="ln" style="grid-column:1/-1">${ic(SLOT_ICON[m.drop.slot]!, 14)}${slotDef(m.drop.slot).item} <span class="tier ${tierClass(m.drop.tier)}">T${m.drop.tier}</span>
          <b class="d-${e.difficulty}">${e.difficulty[0]!.toUpperCase() + e.difficulty.slice(1)}</b>${xe ? `<span>${xe}</span>` : ''}</span>
      </section>`;
    }).join('');
    const bosses = BOSSES.filter(b => b.zone === z.id).map(b => {
      const st = bossStatus(game, b.id), fighting = hero.fight.mode === 'boss' && hero.fight.boss === b.id, can = canChallenge(game, hero, b.id);
      if (st === 'locked') return '';
      const reqs = reqProgress(game, b.id).map(r =>
        `<div class="req"><span>${mobDef(r.mob).name}</span><div class="meter ${r.done ? 'done' : 'enemy'}"><i style="width:${pct(r.kills, r.need)}"></i></div><span>${fmt(Math.min(r.kills, r.need))}/${r.need}</span></div>`).join('');
      return `<section class="card bossb">
        <span class="nm">${b.name}${st === 'defeated' ? '<span class="chip ok">Defeated</span>' : fighting ? '<span class="chip bad">Fighting</span>'
          : `<button type="button" class="btn sm${can ? ' primary' : ''}" data-act="challenge:${b.id}"${can ? '' : ' disabled'}>Challenge</button>`}</span>
        ${st === 'defeated' ? '' : reqs}
      </section>`;
    }).join('');
    return `<div class="zhead"><h2>${z.name}</h2><span class="sub">Lv ${Math.min(...lv)}–${Math.max(...lv)}</span></div>${mobs}${bosses}`;
  }).join('');
  return `<div class="view-in" data-k="zones">
    <div class="shead"><h1>Zones</h1><span class="sub">This Prestige</span></div>
    ${pick}
    ${body}
  </div>`;
}

function gear(): string {
  const slots = openSlots(game).map(s => {
    const g = game.gear[s.id];
    const rows = g.stash.map((n, t) => (t >= 1 && n > 0
      ? `<div class="stash"><span><span class="tier ${tierClass(t)}">T${t}</span>×${n}</span>
          <button type="button" class="btn sm${canMerge(game, s.id, t) ? ' primary' : ''}" data-act="merge:${s.id}:${t}"${canMerge(game, s.id, t) ? '' : ' disabled'}>Merge ${mergeCost(t)} → T${t + 1}</button></div>` : '')).join('');
    return `<section class="card slot">
      <div class="top"><b>${ic(SLOT_ICON[s.id]!, 15)} ${s.name}</b><span>${g.best ? `T${g.best} · ${bonusText(s.id, g.best)}` : 'Nothing found yet'}</span></div>
      ${rows || '<span class="sub">No items in the stash.</span>'}
    </section>`;
  }).join('');
  return `<div class="view-in" data-k="gear">
    <div class="shead"><h1>Gear</h1><span class="sub">Permanent</span></div>
    ${slots}
  </div>`;
}

const SCREENS: Record<Screen, () => string> = { battle, menu, heroes, ascension, shop, zones, gear };

function hud(): string {
  return `<span class="cur gold">${ic('coin', 18)}<b>${fmt(game.gold)}</b></span>
    ${A.level ? `<span class="cur" style="color:var(--essence)">${ic('crystal', 18)}<b>Ascension ${A.level}</b></span>` : ''}`;
}
function bar(): string {
  const waiting = screen !== 'menu' && (game.heroes.some(h => free(h) > 0) || (A.seen && game.heroes.some(canAscend)));
  return `<button type="button" class="navbtn" data-act="go:battle"${screen === 'battle' ? ' aria-current="page"' : ''}>${ic('battle', 22)}<span>Battle</span></button>
    <button type="button" class="navbtn" data-act="menu"${screen === 'menu' ? ' aria-current="page"' : ''}>${ic('grid', 22)}<span>Menu</span>${waiting ? '<span class="dot"></span>' : ''}</button>`;
}

/** Retter DOM'en til, så den svarer til ny HTML, uden at skifte de elementer ud, der kan blive stående. Så overlever knapper et tryk og banen sit lærred. */
function morph(from: Element, to: Element): void {
  if (from.tagName === 'CANVAS') return;
  for (const a of [...from.attributes]) if (!to.hasAttribute(a.name)) from.removeAttribute(a.name);
  for (const a of [...to.attributes]) if (from.getAttribute(a.name) !== a.value) from.setAttribute(a.name, a.value);
  const fc = [...from.childNodes], tc = [...to.childNodes];
  tc.forEach((t, i) => {
    const f = fc[i];
    if (!f) { from.appendChild(t); return; }
    const same = f.nodeType === t.nodeType && (f.nodeType !== 1
      || ((f as Element).tagName === (t as Element).tagName && (f as Element).getAttribute('data-k') === (t as Element).getAttribute('data-k')));
    if (!same) from.replaceChild(t, f);
    else if (f.nodeType === 1) morph(f as Element, t as Element);
    else if (f.nodeValue !== t.nodeValue) f.nodeValue = t.nodeValue;
  });
  for (let i = tc.length; i < fc.length; i++) fc[i]!.remove();
}
const $ = (id: string) => document.getElementById(id)!;
const cache = new Map<string, string>();
function put(id: string, html: string): void {
  if (cache.get(id) === html) return;
  cache.set(id, html);
  const el = $(id), t = el.cloneNode(false) as Element;
  t.innerHTML = html;
  morph(el, t);
}
let shown: Screen | null = null;
function render(): void {
  put('hud', hud());
  put('view', SCREENS[screen]());
  put('bar', bar());
  if (shown !== screen) { $('view').scrollTop = 0; shown = screen; }
}

function toast(html: string, ms = 4000): void {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = html;
  $('toasts').append(el);
  while ($('toasts').children.length > 3) $('toasts').firstElementChild!.remove();
  setTimeout(() => el.remove(), ms);
}

// ---------- tryk ----------
function go(to: Screen): void {
  if (to !== 'menu') back = to;
  screen = to;
}
$('phone').addEventListener('click', e => {
  const el = (e.target as Element).closest('[data-act]');
  if (!el || (el as HTMLButtonElement).disabled) return;
  const [act, a, b, c] = el.getAttribute('data-act')!.split(':');
  const ev: GameEvent[] = [];
  const h = game.heroes[Number(a)];
  // Et tryk et andet sted fortryder en Ascend, der venter på bekræftelse.
  const asked = sure;
  sure = null;
  if (act === 'go') go(a as Screen);
  else if (act === 'menu') go(screen === 'menu' ? back : 'menu');
  else if (act === 'pt' && h) addPoint(h, b as TraitId, Number(c) || 1);
  else if (act === 'repeat' && h) {
    const bd = build(h);
    bd.repeat = !bd.repeat;
    // Slås den til midt i en tur, fortsætter den fra det sted i rækkefølgen, helten er nået til.
    if (bd.repeat && !bd.queue.length) bd.queue = bd.last.slice(bd.order.length);
  }
  else if (act === 'respec' && h) respec(h);
  else if (act === 'asc' && h) { if (asked === h.id) ascend(h); else if (canAscend(h)) sure = h.id; }
  else if (act === 'sel') sel = Number(a);
  else if (act === 'buy') buyShop(game, a as ShopId);
  else if (act === 'target') setTarget(game, game.heroes[Math.min(sel, game.heroes.length - 1)]!, a!);
  else if (act === 'challenge') { if (challenge(game, game.heroes[Math.min(sel, game.heroes.length - 1)]!, a!)) go('battle'); }
  else if (act === 'merge') {
    const tier = merge(game, a as Parameters<typeof merge>[1], Number(b), ev);
    if (tier) toast(`<b>Merged</b> · ${bonusText(a!, tier)}`);
  }
  for (const x of ev) onEvent(x);
  watch();
  render();
});
function pressed(box: string, attr: string, value: string): void {
  for (const b of $(box).querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.getAttribute(attr) === value));
}
$('speed').addEventListener('click', e => {
  const v = (e.target as Element).closest('button')?.getAttribute('data-speed');
  if (!v) return;
  speed = Number(v);
  pressed('speed', 'data-speed', v);
});
$('jump').addEventListener('click', e => {
  const v = (e.target as Element).closest('button')?.getAttribute('data-jump');
  if (!v) return;
  if (v === 'first') startFirst(); else if (v === 'later') startLater(); else start();
  pressed('jump', 'data-jump', v);
  render();
});

// ---------- løkken ----------
start();
render();
let last = performance.now(), since = 0;
function frame(now: number): void {
  requestAnimationFrame(frame);
  const real = Math.max(0, Math.min(0.25, (now - last) / 1000));
  last = now;
  const ev: GameEvent[] = [];
  advance(game, real * speed, STEP, ev);
  for (const e of ev) { laneEvent(e); onEvent(e); }
  stepFx(game, real, real * speed);
  watch();
  since += real;
  if (since >= 0.1) { since = 0; render(); }
  game.heroes.forEach((h, i) => {
    const cv = document.getElementById(`lane-${i}`) as HTMLCanvasElement | null;
    if (cv) drawLane(cv, game, h);
  });
}
requestAnimationFrame(frame);
