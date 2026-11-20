// Klikbar mockup af Bounties, lagt oven på spillets rigtige kerne og bane.
// Ægte: kampen, Gold, levels, drops, shoppen, merges og bossens krav (src/core) og banen (src/ui/battle/lane.ts).
// Mock: alt om Bounties (kæden, tavlen, Marks, Rank og perks) ligger kun i denne fil. Intet gemmes.
import {
  Decimal, MAX_TIER, MOBS, SHOP, STEP, addItems, advance, bossDef, bossStatus, buyShop, canBuyShop, canChallenge, canMerge, challenge,
  chestDef, estimate, fmt, goldMult, isChestEnemy, isMountEnemy, merge, mergeCost, mobDef, mountChance, mountDef, newGame, openSlots,
  reqProgress, setTarget, shopCost, shopMaxed, shopUnlocked, xpMult, xpToNext, zoneDef,
  type GameEvent, type GameState, type Hero, type ShopId,
} from '../../src/core/index';
import { drawLane, laneEvent, resetFx, stepFx } from '../../src/ui/battle/lane';
import { bonusText, enemyTags, shopValue, slotDef, tierClass, xpEffect } from '../../src/ui/labels';

type Screen = 'battle' | 'menu' | 'bounties' | 'shop' | 'zones' | 'gear';
type Kind = 'kills' | 'mob' | 'gold' | 'level' | 'levels' | 'drops' | 'buys' | 'merges' | 'trophies' | 'bossreq' | 'attempts' | 'chests';

interface Bounty {
  text: string;
  kind: Kind;
  mob?: string;
  need: number;
  /** Tællerens værdi, da opgaven kom. Bruges ikke, når `abs` er sat (fx "Reach Hero Lv 4"). */
  base: number;
  abs?: boolean;
  marks: number;
  /** Trinnets nummer i den faste kæde. */
  chain?: number;
  /** Skærmen, opgaven løses på, når den kræver et tryk et andet sted. */
  goto?: Screen;
  told?: boolean;
}

// ---------- tallene i oplægget ----------
const LABEL = ['Quick', 'Standard', 'Long'];
/** Længden i minutter og Marks pr. plads. */
const LEN = [5, 30, 180], MARKS = [1, 6, 40];
/** Marks tjent i alt, der skal til for hver rank. Rank 1 har man fra start. */
const RANKS = [0, 5, 12, 30, 70, 150, 300, 600];
const BOSS = 'meadow-boss';

interface ChainStep { text: string; kind: Kind; need: number; mob?: string; abs?: boolean; goto?: Screen }
const CHAIN: ChainStep[] = [
  { text: 'Kill 10 enemies', kind: 'kills', need: 10, abs: true },
  { text: 'Kill 15 Slimes', kind: 'mob', mob: 'slime', need: 15 },
  { text: 'Buy an upgrade in the Shop', kind: 'buys', need: 1, abs: true, goto: 'shop' },
  { text: 'Reach Hero Lv 6', kind: 'level', need: 6, abs: true },
  { text: 'Find a gear drop', kind: 'drops', need: 1, abs: true },
  { text: 'Kill 10 Wolves', kind: 'mob', mob: 'wolf', need: 10, goto: 'zones' },
  { text: 'Buy 3 upgrades', kind: 'buys', need: 3, abs: true, goto: 'shop' },
  { text: 'Merge an item', kind: 'merges', need: 1, abs: true, goto: 'gear' },
  { text: 'Reach Hero Lv 10', kind: 'level', need: 10, abs: true },
  { text: 'Earn a Wood trophy', kind: 'trophies', need: 1, abs: true },
  { text: "Meet the Meadow Brute's kill requirement", kind: 'bossreq', need: bossDef(BOSS).req.reduce((n, r) => n + r.kills, 0), abs: true, goto: 'zones' },
  { text: 'Challenge the Meadow Brute', kind: 'attempts', need: 1, goto: 'zones' },
];
/** Pladserne Standard og Long åbner, når så mange trin i kæden er hentet. */
const SLOT_OPENS = [0, 4, 8];

interface Perk { id: string; name: string; desc: string; icon: string; max: number; cost: number; val: (n: number) => string }
const PERKS: Perk[] = [
  { id: 'boss', name: 'Boss damage', desc: 'Damage against bosses', icon: 'skull', max: 10, cost: 2, val: n => `+${n * 5}%` },
  { id: 'swap', name: 'Swap', desc: 'Free swaps per bounty', icon: 'swap', max: 3, cost: 4, val: n => `${1 + n}` },
  { id: 'offline', name: 'Offline time', desc: 'Farming time while you are away', icon: 'clock', max: 8, cost: 5, val: n => `${4 + n} h` },
  { id: 'gilded', name: 'Gilded', desc: 'Chance that a bounty pays triple', icon: 'star', max: 5, cost: 10, val: n => `${n * 5}%` },
  { id: 'double', name: 'Double drop', desc: 'Chance that a gear drop is doubled', icon: 'double', max: 10, cost: 8, val: n => `${n * 2}%` },
  { id: 'lure', name: 'Lure', desc: 'Chance to meet a mount', icon: 'mount', max: 10, cost: 12, val: n => `1 in ${Math.round(1 / (mountChance(game) + n * 0.00003)).toLocaleString('en-US')}` },
  { id: 'slot', name: 'Fourth slot', desc: 'One more bounty on the board', icon: 'plus', max: 1, cost: 150, val: n => (n ? '4 slots' : '3 slots') },
  { id: 'wind', name: 'Second wind', desc: 'Survive one lethal hit per fight', icon: 'wind', max: 1, cost: 250, val: n => (n ? 'On' : 'Off') },
];
/** Level n koster grundprisen gange n², som traits. */
const perkCost = (p: Perk) => p.cost * (B.perks[p.id]! + 1) ** 2;

// ---------- tilstand ----------
let game: GameState, hero: Hero;
let speed = 4;
let screen: Screen = 'battle', back: Screen = 'battle';
/** Tavlen. */
let B = board();
/** Tællere, kernen ikke har: levels og trofæer optjent, og en log til XP og Gold pr. minut. */
let T = { levels: 0, trophies: 0, log: [] as { t: number; xp: number; gold: number }[] };
const fresh = { bounties: false };

function board() {
  return {
    open: false, marks: 0, earned: 0, chain: 0, claimed: 0,
    slots: [null, null, null] as (Bounty | null)[],
    swaps: [1, 1, 1],
    perks: Object.fromEntries(PERKS.map(p => [p.id, 0])) as Record<string, number>,
  };
}

function start(): void {
  game = newGame(1 + Math.floor(Math.random() * 1e6));
  hero = game.heroes[0]!;
  B = board();
  T = { levels: 0, trophies: 0, log: [] };
  fresh.bounties = false;
  screen = back = 'battle';
  resetFx();
}

/** Et spil, hvor kæden er klaret: Lv 12, lidt gear, et par køb, Rank 3 og tre opgaver på tavlen. */
function startAfterChain(): void {
  start();
  hero.level = 12;
  game.lifetime.maxLevel = 12;
  game.kills = { ...game.kills, slime: 160, wolf: 95, boar: 48 };
  game.mastery.kills = { slime: 160, wolf: 95, boar: 48 };
  game.lifetime.kills = 303;
  game.lifetime.gold = 2600;
  game.gold = new Decimal(700);
  addItems(game, 'weapon', 2, 1); addItems(game, 'weapon', 1, 2);
  addItems(game, 'armor', 1, 2); addItems(game, 'amulet', 1, 1);
  game.lifetime.drops = 9;
  game.mastery.merges = 1;
  Object.assign(game.shop, { stride: 2, rest: 1, bounty: 2, sharpen: 1 });
  game.lifetime.bossAttempts = 1;
  setTarget(game, hero, 'wolf');
  T.trophies = 1;
  B.open = true;
  B.chain = CHAIN.length;
  B.earned = 16; B.marks = 10;
  B.perks.boss = 1; B.perks.swap = 1;
  B.swaps = [2, 2, 2];
  fill();
  // Den hurtige er klar, så der er noget at hente med det samme.
  const q = B.slots[0]!;
  q.base -= q.need;
}

// ---------- bounties ----------
function count(kind: Kind, mob?: string): number {
  switch (kind) {
    case 'kills': return game.lifetime.kills;
    case 'mob': return game.kills[mob!] ?? 0;
    case 'gold': return game.lifetime.gold;
    case 'level': return hero.level;
    case 'levels': return T.levels;
    case 'drops': return game.lifetime.drops;
    case 'buys': return SHOP.reduce((n, d) => n + game.shop[d.id], 0);
    case 'merges': return game.mastery.merges;
    case 'trophies': return T.trophies;
    case 'bossreq': return reqProgress(game, BOSS).reduce((n, r) => n + Math.min(r.kills, r.need), 0);
    case 'attempts': return game.lifetime.bossAttempts;
    case 'chests': return game.lifetime.chests;
  }
}
const progress = (b: Bounty) => Math.max(0, Math.min(b.need, Math.floor(count(b.kind, b.mob) - (b.abs ? 0 : b.base))));
const done = (b: Bounty) => progress(b) >= b.need;
const rank = () => RANKS.filter(r => B.earned >= r).length;
const slotOpen = (i: number) => B.open && B.chain >= SLOT_OPENS[i]!;
const ready = () => B.slots.filter(b => b && done(b)).length;

/** Heltens tempo på sin mob, i kills pr. minut. Antallet i en opgave regnes ud fra det. */
const tempo = (mob = hero.target) => Math.max(4, estimate(game, hero, mob).killsPerMinute);
function nice(n: number): number {
  if (n < 10) return Math.max(1, Math.round(n));
  if (n < 50) return Math.round(n / 5) * 5;
  if (n < 200) return Math.round(n / 10) * 10;
  if (n < 1000) return Math.round(n / 50) * 50;
  const p = 10 ** (Math.floor(Math.log10(n)) - 1);
  return Math.round(n / p) * p;
}
const plural = (name: string, n: number) => (n === 1 ? name : name === 'Wolf' ? 'Wolves' : name + 's');
const pick = <X>(list: X[]): X => list[Math.floor(Math.random() * list.length)]!;

/** Hvor mange levels helten når på så mange minutter i sit nuværende tempo. */
function levelsIn(min: number): number {
  const m = mobDef(hero.target);
  let xp = tempo() * min * m.xp * xpMult(hero.level, m.level), lv = hero.level, need = xpToNext(lv) - hero.xp, n = 0;
  while (xp >= need && n < 20) { xp -= need; lv++; n++; need = xpToNext(lv); }
  return n;
}

/** En ny opgave fra skabelonerne. Højst én på tavlen er bundet til en bestemt mob, og to af samme slags kommer ikke samtidig. */
function roll(slot: number, avoid?: Kind): Bounty {
  const min = LEN[slot]!, kpm = tempo(), m = mobDef(hero.target);
  const taken = new Set(B.slots.filter((b, i) => b && i !== slot).map(b => b!.kind));
  if (avoid) taken.add(avoid);
  // Mens kæden kører, må tavlen ikke komme med det samme som et af kædens trin.
  if (B.chain < CHAIN.length) { taken.add('mob'); taken.add('merges'); }
  const mk = (kind: Kind, text: string, need: number, mob?: string, goto?: Screen): Bounty =>
    ({ kind, text, need, mob, goto, base: count(kind, mob), marks: MARKS[slot]! });
  const c: Bounty[] = [];
  const kills = nice(kpm * min);
  c.push(mk('kills', `Kill ${fmt(kills)} enemies`, kills));
  const fair = MOBS.filter(x => x.zone === 'meadow' && (x.id === hero.target || ['easy', 'fair'].includes(estimate(game, hero, x.id).difficulty)));
  const target = pick(fair), n = nice(tempo(target.id) * min);
  c.push(mk('mob', `Kill ${fmt(n)} ${plural(target.name, n)}`, n, target.id, target.id === hero.target ? undefined : 'zones'));
  const gold = nice(kpm * min * m.gold * goldMult(game));
  c.push(mk('gold', `Earn ${fmt(gold)} Gold`, gold));
  const drops = Math.max(1, Math.round(kpm * min * 0.05 * 0.8));
  c.push(mk('drops', `Find ${drops} gear ${plural('drop', drops)}`, drops));
  const lv = levelsIn(min * 0.8);
  if (lv >= 1) c.push(mk('levels', `Gain ${lv} ${plural('level', lv)}`, lv));
  if (slot > 0) {
    const chests = Math.max(1, Math.round(kpm * min * 0.02 * 0.8));
    c.push(mk('chests', `Open ${chests} ${plural('chest', chests)}`, chests));
    c.push(mk('merges', slot === 1 ? 'Merge an item' : 'Merge 2 items', slot, undefined, 'gear'));
  }
  const free = c.filter(x => !taken.has(x.kind));
  return pick(free.length ? free : c);
}

/** Fylder de åbne pladser. Den første plads holder kæden, til den er slut. */
function fill(): void {
  for (let i = 0; i < 3; i++) {
    if (!slotOpen(i) || B.slots[i]) continue;
    if (i === 0 && B.chain < CHAIN.length) {
      const s = CHAIN[B.chain]!;
      B.slots[0] = { ...s, base: count(s.kind, s.mob), marks: B.chain < 8 ? 1 : 2, chain: B.chain };
    } else B.slots[i] = roll(i);
  }
}

function claim(slot: number, el: Element): void {
  const b = B.slots[slot];
  if (!b || !done(b)) return;
  const before = rank();
  const gilded = Math.random() < B.perks.gilded! * 0.05;
  const marks = b.marks * (gilded ? 3 : 1);
  B.marks += marks; B.earned += marks; B.claimed++;
  B.slots[slot] = null;
  B.swaps[slot] = 1 + B.perks.swap!;
  if (b.chain !== undefined) B.chain++;
  fill();
  fly(el, Math.min(6, 2 + marks));
  if (gilded) toast(`<b>Gilded</b> · triple reward, +${marks} Marks`);
  if (b.chain === CHAIN.length - 1) toast('<b>Getting started complete</b> · the board now brings new bounties', 6000);
  else if (b.chain !== undefined && SLOT_OPENS.includes(B.chain) && B.chain > 0) toast(`<b>${LABEL[SLOT_OPENS.indexOf(B.chain)]} slot</b> opened on the board`, 5000);
  const now = rank();
  if (now > before) toast(`<b>Rank ${now}</b> · ${PERKS[now - 1]!.name} unlocked`, 6000);
}

function swap(slot: number): void {
  const b = B.slots[slot];
  if (!b || b.chain !== undefined || B.swaps[slot]! <= 0 || done(b)) return;
  B.swaps[slot]!--;
  B.slots[slot] = roll(slot, b.kind);
}

function buyPerk(id: string): void {
  const i = PERKS.findIndex(p => p.id === id), p = PERKS[i];
  if (!p || rank() < i + 1 || B.perks[id]! >= p.max || B.marks < perkCost(p)) return;
  B.marks -= perkCost(p);
  B.perks[id]!++;
  if (id === 'swap') B.swaps = B.swaps.map(n => n + 1);
}

// ---------- hændelser fra kernen ----------
function onEvent(e: GameEvent): void {
  if (e.t === 'kill') T.log.push({ t: game.time, xp: e.xp, gold: e.gold });
  if (e.t === 'levelUp') T.levels++;
  if (e.t === 'trophy' && e.tier >= 1) { T.trophies++; toast('<b>Trophy</b> · a new tier in Mastery'); }
  if (e.t === 'unlock' && e.feature === 'shop') toast('<b>Shop unlocked</b> · spend your Gold on upgrades', 5000);
  if (e.t === 'bossWin') toast(`<b>${bossDef(e.boss).name}</b> defeated`, 6000);
  if (e.t === 'bossLose') toast(`<b>${bossDef(e.boss).name}</b> was too strong. Grind and try again.`, 5000);
}

/** Det, der sker af sig selv: tavlen åbner efter 10 kills, og en opgave, der bliver klar, giver en besked uden for Battle. */
function watch(): void {
  if (!B.open && game.lifetime.kills >= 10) {
    B.open = true;
    fresh.bounties = true;
    fill();
    toast('<b>Bounties unlocked</b> · your first reward is ready', 6000);
  }
  for (const b of B.slots) {
    if (!b || b.told || !done(b)) continue;
    b.told = true;
    if (screen !== 'battle' && screen !== 'bounties') toast(`<b>Bounty ready</b> · ${b.text}`);
  }
  const cut = game.time - 60;
  while (T.log.length && T.log[0]!.t < cut) T.log.shift();
}
function rates(): { xp: number; gold: number } {
  const span = Math.max(10, Math.min(60, game.time)) / 60;
  return { xp: T.log.reduce((n, x) => n + x.xp, 0) / span, gold: T.log.reduce((n, x) => n + x.gold, 0) / span };
}

// ---------- tegning ----------
const ICONS: Record<string, string> = {
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10h3.4a1.6 1.6 0 0 1 0 3.2H9.5"/>',
  mark: '<path d="M12 3l8 9-8 9-8-9z"/><path d="M12 8.5l3 3.5-3 3.5-3-3.5z"/>',
  battle: '<path d="M5 19L17 7M14 5h5v5M5 5l4.5 4.5M14.5 14.5L19 19"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  scroll: '<path d="M7 4h11v13a3 3 0 0 1-3 3H6a2 2 0 0 1-2-2v-1h10v1a2 2 0 0 0 2 2M7 4v12M10 8h5M10 12h5"/>',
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
  swap: '<path d="M5 9h13l-3-3M19 15H6l3 3"/>',
  skull: '<path d="M6 11a6 6 0 0 1 12 0v3l-2 1v3H8v-3l-2-1z"/><circle cx="9.5" cy="11.5" r="1.2"/><circle cx="14.5" cy="11.5" r="1.2"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  star: '<path d="M12 4l2.4 5 5.6.7-4 3.9 1 5.4-5-2.7-5 2.7 1-5.4-4-3.9 5.6-.7z"/>',
  double: '<rect x="4" y="9" width="9" height="9" rx="1.5"/><rect x="11" y="5" width="9" height="9" rx="1.5"/>',
  mount: '<path d="M5 19v-6c0-3 2-5 5-5h4l2-3 1 3 2 2-2 2h-2v7M9 13v6"/>',
  plus: '<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M12 9v6M9 12h6"/>',
  wind: '<path d="M4 9h10a2.5 2.5 0 1 0-2.5-2.5M4 13h14a2.5 2.5 0 1 1-2.5 2.5M4 17h7"/>',
};
const ic = (name: string, size = 16) =>
  `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
const pct = (a: number, b: number) => `${Math.max(0, Math.min(100, (a / b) * 100)).toFixed(1)}%`;
const SLOT_ICON: Record<string, string> = { weapon: 'sword', armor: 'chest', amulet: 'amulet', shield: 'shield' };
const SHOP_ICON: Record<string, string> = { stride: 'boot', recovery: 'heart', rest: 'flame', bounty: 'coin', sharpen: 'sword', toughen: 'chest' };
const GOTO: Record<Screen, string> = { battle: 'Battle', menu: 'Menu', bounties: 'Bounties', shop: 'Shop', zones: 'Zones', gear: 'Gear' };

/** Den opgave, linjen på Battle viser: en, der er klar, ellers kædens trin, ellers den, der er tættest på mål. */
function stripPick(): { b: Bounty; slot: number } | null {
  const list = B.slots.map((b, slot) => ({ b, slot })).filter((x): x is { b: Bounty; slot: number } => !!x.b);
  return list.find(x => done(x.b)) ?? list.find(x => x.b.chain !== undefined) ?? list.sort((a, c) => progress(c.b) / c.b.need - progress(a.b) / a.b.need)[0] ?? null;
}
const slotLabel = (b: Bounty, slot: number) => (b.chain !== undefined ? `Getting started ${b.chain + 1}/${CHAIN.length}` : LABEL[slot]!);

function strip(): string {
  const p = B.open ? stripPick() : null;
  if (!p) return '';
  const { b, slot } = p, n = ready();
  if (done(b)) {
    return `<button type="button" class="strip ready" data-k="ready" data-act="claim:${slot}" aria-label="Claim ${b.marks} Marks for ${b.text}">
      <span class="lab">Claim</span><span class="txt">${b.text}</span><span class="num">+${b.marks} ${ic('mark', 14)}</span>
    </button>${n > 1 ? `<button type="button" class="more" data-act="go:bounties">${n - 1} more ready ›</button>` : ''}`;
  }
  const away = b.goto && b.goto !== screen;
  return `<button type="button" class="strip" data-k="open" data-act="go:${away ? b.goto : 'bounties'}" aria-label="${b.text}, ${progress(b)} of ${b.need}">
    <span class="lab">${b.chain !== undefined ? `${b.chain + 1}/${CHAIN.length}` : LABEL[slot]}</span><span class="txt">${b.text}</span>
    <span class="num">${fmt(progress(b))}/${fmt(b.need)}${away ? `<em>${GOTO[b.goto!]} ›</em>` : ''}</span>
    <span class="prog"><i style="width:${pct(progress(b), b.need)}"></i></span>
  </button>`;
}

function battle(): string {
  const f = hero.fight, inBoss = f.mode === 'boss' && !!f.boss, mob = mobDef(hero.target), r = rates();
  const special = f.enemy && (isMountEnemy(f.enemy.id) || isChestEnemy(f.enemy.id)) ? f.enemy.id : f.mode === 'farm' ? f.next : null;
  const xm = inBoss ? 1 : xpMult(hero.level, mob.level);
  const line = inBoss ? `<span class="bossname">${bossDef(f.boss!).name}</span>`
    : special ? `<span class="wild">${isMountEnemy(special) ? `${mountDef(special).name} · rare` : chestDef(special).name}</span>`
    : `${mob.name} <span class="mlv">Lv ${mob.level}</span>`;
  return `<div class="view-in" data-k="battle">
    ${strip()}
    <article class="card hcard${inBoss ? ' boss' : ''}">
      <div class="hc-head"><span class="hc-name">${hero.name} <span class="lv">Lv ${hero.level}</span></span><span class="hc-zone"><b>${zoneDef(mob.zone).name}</b><br>${line}</span></div>
      <canvas id="lane" aria-label="${hero.name} fighting"></canvas>
      <div class="xp"><i style="width:${pct(hero.xp, xpToNext(hero.level))}"></i></div>
      <div class="counters">
        <div class="ctr"><small>Kills</small><b>${fmt(game.kills[hero.target] ?? 0)}</b><span class="note"></span></div>
        <div class="ctr"><small>XP/min</small><b>${fmt(Math.round(r.xp))}</b><span class="note${xm > 1 ? ' up' : ''}">${xpEffect(xm)}</span></div>
        <div class="ctr"><small>Gold/min</small><b>${fmt(Math.round(r.gold))}</b><span class="note"></span></div>
        <div class="ctr"><small>Drops</small><b>${fmt(game.lifetime.drops)}</b><span class="note"></span></div>
      </div>
    </article>
  </div>`;
}

function menu(): string {
  const merges = openSlots(game).reduce((n, s) => n + [...Array(MAX_TIER).keys()].filter(t => canMerge(game, s.id, t + 1)).length, 0);
  const afford = SHOP.filter(d => d.section === 'battle' && canBuyShop(game, d.id)).length;
  const boss = bossStatus(game, BOSS) === 'ready';
  const tile = (go: Screen, icon: string, name: string, badge = '', cls = '') =>
    `<button type="button" class="tile" data-act="go:${go}">${ic(icon, 24)}${name}${badge ? `<span class="badge ${cls}">${badge}</span>` : ''}</button>`;
  const locked = (name: string, need: string) => `<div class="tile locked">${ic('lock', 24)}${name}<small>${need}</small></div>`;
  return `<div class="view-in" data-k="menu">
    <h2>Permanent</h2>
    <div class="tiles">
      ${B.open ? tile('bounties', 'scroll', 'Bounties', ready() ? String(ready()) : fresh.bounties ? 'NEW' : '', 'mark') : locked('Bounties', '10 kills')}
      ${tile('gear', 'sword', 'Gear', merges ? String(merges) : '')}
    </div>
    <h2>This Prestige</h2>
    <div class="tiles">
      ${tile('zones', 'map', 'Zones', boss ? 'BOSS' : '')}
      ${shopUnlocked(game) ? tile('shop', 'cart', 'Shop', afford ? String(afford) : '') : locked('Shop', '25 Gold')}
    </div>
    <p class="sub">The mock-up only has the screens that the first bounties send you to.</p>
  </div>`;
}

function bountyCard(slot: number): string {
  const b = B.slots[slot];
  if (!slotOpen(slot) || !b) {
    return `<div class="empty">${ic('lock', 18)}<span><b>${LABEL[slot]}</b><br>Opens after ${SLOT_OPENS[slot]} steps of Getting started</span></div>`;
  }
  const ok = done(b), chain = b.chain !== undefined, left = B.swaps[slot]!;
  const acts = [
    !ok && b.goto ? `<button type="button" class="btn sm ghost link" data-act="go:${b.goto}">${GOTO[b.goto]} ›</button>` : '',
    !ok && !chain ? `<button type="button" class="btn sm ghost" data-act="swap:${slot}"${left > 0 ? '' : ' disabled'} aria-label="Swap this bounty, ${left} left">${ic('swap', 14)}Swap · ${left}</button>` : '',
  ].join('');
  return `<section class="card bty${ok ? ' ready' : ''}">
    <div class="info"><span class="lab">${LABEL[slot]}${chain ? `<span>Getting started ${b.chain! + 1}/${CHAIN.length}</span>` : `<span>about ${LEN[slot]! < 60 ? `${LEN[slot]} min` : `${LEN[slot]! / 60} h`}</span>`}</span><span class="txt">${b.text}</span></div>
    <div class="side">${ok
      ? `<button type="button" class="btn sm claim" data-act="claim:${slot}">Claim +${b.marks} ${ic('mark', 14)}</button>`
      : `<span class="rew">+${b.marks} ${ic('mark', 14)}</span>`}</div>
    <div class="row"><div class="meter ${ok ? 'done' : 'mark'}"><i style="width:${pct(progress(b), b.need)}"></i></div><span>${fmt(progress(b))}/${fmt(b.need)}</span></div>
    ${acts ? `<div class="row" style="grid-template-columns:auto auto;justify-content:start">${acts}</div>` : ''}
  </section>`;
}

function bounties(): string {
  const r = rank(), next = RANKS[r], prev = RANKS[r - 1]!;
  const perks = PERKS.map((p, i) => {
    if (r < i + 1) return `<div class="lockrow">${ic('lock', 18)}<b>${p.name}</b><span>RANK ${i + 1} · ${RANKS[i]} MARKS</span></div>`;
    const n = B.perks[p.id]!, maxed = n >= p.max, can = !maxed && B.marks >= perkCost(p);
    return `<section class="card up perk${can ? ' can' : ''}${maxed ? ' maxed' : ''}">
      <span class="icbox">${ic(p.icon, 22)}</span>
      <div class="body"><div class="top"><b>${p.name}</b><span class="n">${n}/${p.max}</span></div><span class="desc">${p.desc}</span>
        <span class="val">${p.val(n)}${maxed ? '' : `<i>→</i><em>${p.val(n + 1)}</em>`}</span></div>
      ${maxed ? '<span class="max">MAX</span>'
        : `<button type="button" class="btn sm buy${can ? ' primary' : ''}" data-act="perk:${p.id}"${can ? '' : ' disabled'} aria-label="Buy ${p.name} for ${perkCost(p)} Marks">${ic('mark', 14)}${perkCost(p)}</button>`}
    </section>`;
  }).join('');
  return `<div class="view-in" data-k="bounties">
    <div class="shead"><h1>Bounties</h1><span class="sub">Permanent</span></div>
    <section class="card rank">
      <div class="top"><b>Rank ${r}</b><span>${fmt(B.earned)}${next !== undefined ? ` / ${next}` : ''} Marks earned</span></div>
      <div class="meter mark"><i style="width:${next !== undefined ? pct(B.earned - prev, next - prev) : '100%'}"></i></div>
      <span class="next">${next !== undefined ? `Rank ${r + 1} unlocks <b>${PERKS[r]!.name}</b>` : 'Every perk is unlocked'}</span>
    </section>
    <div class="sec"><h2>Board</h2><span class="sub">Counts on its own. Nothing expires.</span></div>
    ${[0, 1, 2].map(bountyCard).join('')}
    <div class="sec"><h2>Perks</h2><span class="sub">Kept through Prestige</span></div>
    ${perks}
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
    ${strip()}
    <div class="sec"><h2>Battle</h2><span class="sub">Faster fights and stronger heroes</span></div>
    ${cards}
  </div>`;
}

function zones(): string {
  const mobs = MOBS.filter(m => m.zone === 'meadow').map(m => {
    const here = hero.target === m.id && hero.fight.mode === 'farm', e = estimate(game, hero, m.id), xe = xpEffect(xpMult(hero.level, m.level));
    return `<section class="card mob${here ? ' here' : ''}">
      <span class="nm">${m.name} <span>Lv ${m.level}</span>${enemyTags(m).map(t => `<span class="chip">${t.text}</span>`).join('')}</span>
      ${here ? '<span class="chip ok">Here</span>' : `<button type="button" class="btn sm primary" data-act="target:${m.id}">Fight</button>`}
      <span class="ln" style="grid-column:1/-1">${ic(SLOT_ICON[m.drop.slot]!, 14)}${slotDef(m.drop.slot).item} <span class="tier ${tierClass(m.drop.tier)}">T${m.drop.tier}</span>
        <b class="d-${e.difficulty}">${e.difficulty[0]!.toUpperCase() + e.difficulty.slice(1)}</b>${xe ? `<span>${xe}</span>` : ''}</span>
    </section>`;
  }).join('');
  const b = bossDef(BOSS), st = bossStatus(game, BOSS), fighting = hero.fight.mode === 'boss';
  const reqs = reqProgress(game, BOSS).map(r =>
    `<div class="req"><span>${mobDef(r.mob).name}</span><div class="meter ${r.done ? 'done' : 'enemy'}"><i style="width:${pct(r.kills, r.need)}"></i></div><span>${fmt(Math.min(r.kills, r.need))}/${r.need}</span></div>`).join('');
  return `<div class="view-in" data-k="zones">
    <div class="shead"><h1>Meadow</h1><span class="sub">Lv 1–12</span></div>
    ${strip()}
    ${mobs}
    <section class="card bossb">
      <span class="nm">${b.name}${st === 'defeated' ? '<span class="chip ok">Defeated</span>' : fighting ? '<span class="chip bad">Fighting</span>'
        : `<button type="button" class="btn sm${canChallenge(game, hero, BOSS) ? ' primary' : ''}" data-act="challenge"${canChallenge(game, hero, BOSS) ? '' : ' disabled'}>Challenge</button>`}</span>
      ${reqs}
    </section>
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
    ${strip()}
    ${slots}
  </div>`;
}

const SCREENS: Record<Screen, () => string> = { battle, menu, bounties, shop, zones, gear };

function hud(): string {
  return `<span class="cur gold">${ic('coin', 18)}<b>${fmt(game.gold)}</b></span>
    ${B.open ? `<span class="cur mark" id="hud-mark">${ic('mark', 18)}<b>${fmt(B.marks)}</b></span>` : ''}`;
}
function bar(): string {
  const waiting = screen !== 'menu' && (ready() > 0 || fresh.bounties);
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

// ---------- beskeder og Marks, der flyver hjem ----------
function toast(html: string, ms = 4000): void {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = html;
  $('toasts').append(el);
  while ($('toasts').children.length > 3) $('toasts').firstElementChild!.remove();
  setTimeout(() => el.remove(), ms);
}
const still = matchMedia('(prefers-reduced-motion: reduce)');
function fly(from: Element, n: number): void {
  const home = document.getElementById('hud-mark');
  if (still.matches || !home) return;
  const p = $('phone').getBoundingClientRect(), a = from.getBoundingClientRect(), h = home.getBoundingClientRect();
  for (let i = 0; i < n; i++) {
    const el = document.createElement('i');
    el.className = 'fly';
    const x = a.left - p.left + a.width * (0.25 + 0.5 * Math.random()), y = a.top - p.top + a.height / 2 - 5;
    el.style.left = `${x}px`; el.style.top = `${y}px`;
    $('phone').append(el);
    const dx = h.left - p.left + 4 - x, dy = h.top - p.top + 4 - y;
    el.animate([
      { transform: 'translate(0,0) rotate(45deg)', opacity: 1 },
      { transform: `translate(${dx * 0.4 + (Math.random() - 0.5) * 60}px,${dy * 0.3 - 20}px) rotate(45deg)`, opacity: 1, offset: 0.4 },
      { transform: `translate(${dx}px,${dy}px) rotate(45deg) scale(.6)`, opacity: 0.9 },
    ], { duration: 520 + i * 70, easing: 'ease-in-out' }).onfinish = () => {
      el.remove();
      home.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 180 });
    };
  }
}

// ---------- tryk ----------
function go(to: Screen): void {
  if (to !== 'menu') back = to;
  screen = to;
  if (to === 'bounties') fresh.bounties = false;
}
$('phone').addEventListener('click', e => {
  const el = (e.target as Element).closest('[data-act]');
  if (!el || (el as HTMLButtonElement).disabled) return;
  const [act, a, b] = el.getAttribute('data-act')!.split(':');
  const ev: GameEvent[] = [];
  if (act === 'go') go(a as Screen);
  else if (act === 'menu') go(screen === 'menu' ? back : 'menu');
  else if (act === 'claim') claim(Number(a), el);
  else if (act === 'swap') swap(Number(a));
  else if (act === 'perk') buyPerk(a!);
  else if (act === 'buy') buyShop(game, a as ShopId);
  else if (act === 'target') setTarget(game, hero, a!);
  else if (act === 'challenge') { if (challenge(game, hero, BOSS)) go('battle'); }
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
  if (v === 'after') startAfterChain(); else start();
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
  const cv = document.getElementById('lane') as HTMLCanvasElement | null;
  if (cv) drawLane(cv, game, hero);
}
requestAnimationFrame(frame);
