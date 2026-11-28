// Banen på heltekortet som pixel art. Scenen tegnes i lav opløsning (halv størrelse) og skaleres op uden udjævning.
// Tekst (skadetal, LEVEL UP) tegnes bagefter i fuld opløsning, så den står skarpt.
// Effekterne lever kun her: kernen sender hændelser, og banen gør dem synlige.
import {
  RARITIES, bossDef, dungeonFoe, guardDef, fmt, heroMount, heroStats, isChestEnemy, isMountEnemy, isRareKind, mobDef, mountDef, parseItem, walkTime, xpToNext,
  type GameEvent, type GameState, type Hero,
} from '../../core/index';
import { G, LANE_H, LAYER_W, R, getScene } from '../art/biomes';
import { mk } from '../art/pixels';
import { ESSENCE_COLORS, HERO_COLORS, RARE_COLORS, chestArt, enemyArt, heroArt, itemIcon, mountArt, tierColor } from '../art/sprites';
import { RARITY_ART, SHARD_ART } from '../chest/art';
import { bonusText, itemName, itemNameOf } from '../labels';
import { bump, signals } from './signals.svelte';

interface Float { text: string; col: string; x: number; y: number; t: number; life: number; big: boolean }
interface Particle { x: number; y: number; vx: number; vy: number; t: number; life: number; col: string; size: number }
/** Noget, der hopper ud af fjenden, ligger et øjeblik og flyver hjem til sin tæller. */
interface Flyer {
  kind: 'coin' | 'xp' | 'item';
  t: number;
  x0: number; y0: number; x1: number; y1: number; d1: number; arc: number;
  wait: number;
  x2: number; y2: number; d2: number;
  icon?: HTMLCanvasElement;
}

export interface LaneFx {
  id: string;
  /** Tilbagelagt afstand i sekunder, så verden ruller, mens helten går. */
  dist: number;
  t: number;
  /** Tid siden heltens seneste træffer og siden helten selv blev ramt (tæller ned). */
  hit: number;
  hurt: number;
  /** Pause, før "ARMOR" må vises igen, så den ikke står ved hvert slag. */
  armor: number;
  /** Lysring ved level up, 1 → 0. */
  glow: number;
  /** Farverne på den seneste fjende i dungeonen, til gnisterne, når et rum er klaret. */
  foe?: readonly string[];
  /** Mountets Charge: et ekstra ryk frem (tæller ned), og en pause, før ordet "CHARGE" må vises igen. */
  rush: number;
  chargeCd: number;
  /** Fangsten af et mount: en gylden ring og et hvidt glimt over banen, begge 1 → 0. */
  ring: number;
  flash: number;
  /** Støv bag mountet, når det løber. */
  dust: number;
  banner: { text: string; t: number } | null;
  floats: Float[];
  parts: Particle[];
  fly: Flyer[];
  // Seneste layout i interne pixels, så hændelser kan placere effekter.
  W: number; hx: number; ex: number; xp: number;
  buf: { c: HTMLCanvasElement; x: CanvasRenderingContext2D } | null;
}

const fxs = new Map<string, LaneFx>();
export function laneFx(heroId: string): LaneFx {
  let f = fxs.get(heroId);
  if (!f) {
    f = { id: heroId, dist: 0, t: 0, hit: 0, hurt: 0, armor: 0, glow: 0, rush: 0, chargeCd: 0, ring: 0, flash: 0, dust: 0, banner: null, floats: [], parts: [], fly: [], W: 194, hx: 43, ex: 130, xp: 0, buf: null };
    fxs.set(heroId, f);
  }
  return f;
}

/** Smider alle effekter væk, fx efter et spring i tid eller en nulstilling. */
export function resetFx(): void {
  fxs.clear();
}

const MAX_FLOATS = 14, MAX_PARTS = 70, MAX_FLY = 26;
const SCROLL = '#ffa45c';
const WHITE = '#ffffff', MINT = '#4fe0a8', GOLD = '#ffe27a', HURT = '#ff9a8a', DULL = '#a9a4c4', ACCENT = '#b9bfff';
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function float(fx: LaneFx, text: string, col: string, x: number, y: number, big = false) {
  fx.floats.push({ text, col, x: x + (big ? 0 : rnd(-7, 7)), y, t: 0, life: big ? 1.4 : .8, big });
  // Store beskeder (drops, level up) må ikke skubbes ud af en byge af skadetal.
  while (fx.floats.length > MAX_FLOATS) {
    const i = fx.floats.findIndex(f => !f.big);
    fx.floats.splice(i >= 0 ? i : 0, 1);
  }
}
function burst(fx: LaneFx, x: number, y: number, cols: readonly string[], n: number, speed: number) {
  for (let i = 0; i < n && fx.parts.length < MAX_PARTS; i++) {
    const a = (i / n) * Math.PI * 2 + rnd(0, .6), v = speed * rnd(.5, 1.2);
    fx.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8 - 20, t: 0, life: rnd(.3, .55), col: cols[i % cols.length]!, size: Math.random() < .5 ? 2 : 1 });
  }
}
function coins(fx: LaneFx, n: number) {
  for (let i = 0; i < n && fx.fly.length < MAX_FLY; i++) {
    fx.fly.push({ kind: 'coin', t: -i * .05, x0: fx.ex, y0: G - 8, x1: fx.ex + rnd(-16, 16), y1: G - 2, d1: .32, arc: rnd(6, 12), wait: rnd(.15, .32), x2: 10, y2: -5, d2: .36 });
  }
}

let newTier: string | null = null;

/** Oversætter kernens hændelser til effekter på banen. */
export function laneEvent(e: GameEvent): void {
  if (e.t === 'newTier') { newTier = `${e.slot}:${e.tier}`; return; }
  if (e.t === 'unlock' || e.t === 'trophy' || e.t === 'floorUnlock' || e.t === 'recruit' || e.t === 'mobOpen' || e.t === 'ability' || e.t === 'zdOpen') return;
  const fx = laneFx(e.hero);
  switch (e.t) {
    case 'hit':
      fx.hit = .12;
      if (e.charge) {
        // Charge: mountet løber ind i fjenden. Tallet er gyldent, og ordet vises kun en gang imellem, så det ikke står ved hvert kill.
        fx.rush = .2;
        burst(fx, fx.ex - 7, G - 9, [WHITE, GOLD, GOLD], 10, 70);
        if (fx.chargeCd <= 0) { float(fx, 'CHARGE', GOLD, fx.ex, G - 30, true); fx.chargeCd = 6; }
        float(fx, fmt(e.dmg) + (e.crit ? '!' : ''), e.weak ? DULL : GOLD, fx.ex, G - 22);
        break;
      }
      // Abilities: Power Strike er et stort orange tal, Flurry er små hurtige slag, og Shield Bash efterlader fjenden lammet.
      if (e.ability === 'power') {
        float(fx, fmt(e.dmg) + (e.crit ? '!' : ''), e.weak ? DULL : SCROLL, fx.ex, G - 25, true);
        burst(fx, fx.ex - 7, G - 9, [WHITE, SCROLL, SCROLL], 11, 66);
        break;
      }
      if (e.ability === 'flurry') {
        float(fx, fmt(e.dmg) + (e.crit ? '!' : ''), e.weak ? DULL : SCROLL, fx.ex + rnd(-8, 8), G - 18 - rnd(0, 10));
        burst(fx, fx.ex - 7, G - 9 - rnd(0, 5), [WHITE, SCROLL], 4, 46);
        break;
      }
      if (e.ability === 'bash') {
        fx.rush = .14;
        float(fx, 'STUN', SCROLL, fx.ex, G - 30, true);
        float(fx, fmt(e.dmg), e.weak ? DULL : WHITE, fx.ex, G - 20);
        burst(fx, fx.ex - 5, G - 10, [WHITE, SCROLL, ACCENT], 9, 60);
        break;
      }
      if (e.crit) {
        // Et crit er gyldent, større og kaster flere gnister.
        float(fx, fmt(e.dmg) + '!', GOLD, fx.ex, G - 24, true);
        burst(fx, fx.ex - 7, G - 9, [WHITE, GOLD, GOLD], 9, 58);
        break;
      }
      // Et slag, som fjendens Armor tog det meste af, er gråt og giver ingen gnister.
      float(fx, fmt(e.dmg), e.weak ? DULL : WHITE, fx.ex, G - 22);
      if (!e.weak) burst(fx, fx.ex - 7, G - 9, [WHITE, GOLD], 3, 34);
      else if (fx.armor <= 0) { float(fx, 'ARMOR', DULL, fx.ex, G - 20, true); fx.armor = 2.5; }
      break;
    case 'chest': {
      // Kisten er samlet op: dens rarity viser sig nu, i sin egen farve. Den åbnes først på skærmen Chests.
      const col = RARITY_ART[e.rarity]!.col;
      fx.hit = .12;
      burst(fx, fx.ex, G - 9, [WHITE, col, col, '#d99a56'], 12 + e.rarity * 6, 75);
      float(fx, e.stored ? `${RARITIES[e.rarity]!.name.toUpperCase()} CHEST` : 'STORAGE FULL', e.stored ? col : DULL, fx.ex, G - 26, true);
      break;
    }
    case 'shard':
      // Et kill gav en Shard: ordet i Shardens farve.
      float(fx, 'SHARD', SHARD_ART[e.id].col, fx.ex + rnd(-6, 6), G - 32, true);
      break;
    case 'mountSeen':
      float(fx, '!', GOLD, fx.W - 16, G - 30, true);
      break;
    case 'mount': {
      const art = mountArt(e.mount, '#2a1b3d'), name = mountDef(e.mount).name.toUpperCase();
      fx.hit = .12;
      fx.ring = 1;
      fx.flash = e.level === 1 ? 1 : .5;
      burst(fx, e.from === 'battle' ? fx.ex : fx.hx, G - 10, [WHITE, GOLD, ...art.colors], 26, 90);
      fx.banner = { text: e.level === 1 ? `MOUNT FOUND · ${name}` : `${name} · LEVEL ${e.level}`, t: 2.6 };
      break;
    }
    case 'enrage':
      float(fx, 'ENRAGE ×' + e.stacks, HURT, fx.ex, G - 28, true);
      burst(fx, fx.ex, G - 12, [HURT, WHITE], 8, 50);
      break;
    case 'wind':
      // Second Wind: helten heler, og tallet er grønt.
      float(fx, '+' + fmt(e.heal), MINT, fx.hx, G - 28, true);
      burst(fx, fx.hx, G - 10, [WHITE, MINT, MINT], 12, 56);
      break;
    case 'hurt':
      fx.hurt = .12;
      float(fx, '-' + fmt(e.dmg), HURT, fx.hx, G - 22);
      break;
    case 'kill': {
      // En Elite sprænger i flere gnister, og en Golden Mob kaster en byge af mønter.
      burst(fx, fx.ex, G - 8, enemyArt(e.mob, e.rare).colors, e.rare ? 20 : 11, e.rare ? 80 : 62);
      coins(fx, e.rare === 'golden' ? 9 : Math.max(1, Math.min(4, Math.round(Math.log10(e.gold + 1) * 1.6))) + (e.rare ? 2 : 0));
      if (e.rare === 'golden') float(fx, '+' + fmt(e.gold), GOLD, fx.ex, G - 26, true);
      for (let i = 0; i < 3 && fx.fly.length < MAX_FLY; i++) {
        fx.fly.push({ kind: 'xp', t: 0, x0: fx.ex, y0: G - 10, x1: fx.ex + rnd(-10, 10), y1: G - 14 - rnd(0, 8), d1: .16, arc: 0, wait: .06 * i, x2: Math.max(4, fx.xp * fx.W), y2: LANE_H + 2, d2: .4 });
      }
      if (e.drop) {
        const p = parseItem(e.drop);
        fx.fly.push({ kind: 'item', t: 0, x0: fx.ex, y0: G - 10, x1: Math.round((fx.hx + fx.ex) / 2) + rnd(-8, 8), y1: G - 6, d1: .42, arc: 15, wait: .75, x2: fx.W - 18, y2: LANE_H + 5, d2: .3, icon: itemIcon(p.slot, p.tier) });
        float(fx, '+ ' + itemNameOf(e.drop) + (e.double ? ' ×2' : ''), tierColor(p.tier), fx.ex, G - 30, true);
        if (newTier === e.drop) fx.banner = { text: `NEW BEST · ${itemName(p.slot, p.tier)} · ${bonusText(p.slot, p.tier)}`, t: 2.6 };
      }
      newTier = null;
      break;
    }
    case 'room':
      // Et rum på et Floor er klaret: fjenden sprænger som efter et kill, og helten går videre.
      burst(fx, fx.ex, G - 8, fx.foe ?? [ACCENT], 11, 62);
      break;
    case 'floor': {
      // Floor'ets Guardian er faldet. Første gang giver Floor'et Gold og XP, som flyver hjem ligesom efter et kill.
      burst(fx, fx.ex, G - 8, enemyArt(guardDef(e.floor).look).colors, 22, 85);
      if (e.gold > 0) coins(fx, 6);
      for (let i = 0; e.xp > 0 && i < 3 && fx.fly.length < MAX_FLY; i++) {
        fx.fly.push({ kind: 'xp', t: 0, x0: fx.ex, y0: G - 10, x1: fx.ex + rnd(-10, 10), y1: G - 14 - rnd(0, 8), d1: .16, arc: 0, wait: .06 * i, x2: Math.max(4, fx.xp * fx.W), y2: LANE_H + 2, d2: .4 });
      }
      float(fx, 'GUARDIAN DOWN', GOLD, fx.ex, G - 27, true);
      break;
    }
    case 'dungeonEnd':
      // Sejren står på forsøgets egen skærm (DungeonRun.svelte), så banen siger den ikke en gang til.
      break;
    case 'delve':
      // Et run i en Zone Dungeon er vundet: bossen sprænger, Gold flyver hjem, og det sjældne står over banen.
      if (!e.won) break;
      burst(fx, fx.ex, G - 8, fx.foe ?? [ACCENT], 22, 85);
      coins(fx, 6);
      float(fx, e.keystone ? 'KEYSTONE' : e.relics.length ? 'RELIC' : 'DUNGEON CLEARED', GOLD, fx.ex, G - 27, true);
      break;
    case 'key':
      float(fx, '+ KEY', GOLD, fx.ex, G - 30, true);
      break;
    case 'levelUp':
      fx.glow = 1;
      float(fx, 'LEVEL UP', MINT, fx.hx + 6, G - 25, true);
      bump(signals.level, e.hero);
      break;
    case 'ascend':
      fx.glow = 1;
      fx.hurt = .16;
      burst(fx, fx.hx, G - 8, [WHITE, ...ESSENCE_COLORS], 24, 85);
      float(fx, 'ASCENDED', ESSENCE_COLORS[1], fx.hx + 10, G - 25, true);
      break;
    case 'death':
      burst(fx, fx.hx, G - 8, HERO_COLORS, 10, 50);
      break;
    case 'bossWin':
      burst(fx, fx.ex, G - 12, [...enemyArt(e.boss).colors, WHITE], 26, 90);
      coins(fx, 6);
      float(fx, 'VICTORY', GOLD, fx.ex, G - 34, true);
      break;
  }
}

/** Hvor en flyver er lige nu, eller null før den starter. `u2` er, hvor langt den er på vejen hjem (0 til 1). */
function flyerPos(f: Flyer, time: number): { x: number; y: number; u2: number } | null {
  if (f.t < 0) return null;
  if (f.t < f.d1) {
    const u = f.t / f.d1;
    return { x: f.x0 + (f.x1 - f.x0) * u, y: f.y0 + (f.y1 - f.y0) * u - f.arc * 4 * u * (1 - u), u2: 0 };
  }
  const tw = f.t - f.d1;
  if (tw < f.wait) return { x: f.x1, y: f.y1 + (f.kind === 'item' ? Math.sin(time * 9) * .8 : 0), u2: 0 };
  const u = Math.min(1, (tw - f.wait) / f.d2), k = u * u;
  return { x: f.x1 + (f.x2 - f.x1) * k, y: f.y1 + (f.y2 - f.y1) * k, u2: u };
}

/** Fremskriver effekterne. `real` er rigtig tid, så animationer ikke suser forbi ved høj test-hastighed. */
export function stepFx(s: GameState, real: number, dt: number): void {
  for (const h of s.heroes) {
    const fx = laneFx(h.id);
    fx.t += real;
    fx.hit = Math.max(0, fx.hit - real);
    fx.hurt = Math.max(0, fx.hurt - real);
    fx.armor = Math.max(0, fx.armor - real);
    fx.glow = Math.max(0, fx.glow - real * 1.4);
    fx.rush = Math.max(0, fx.rush - real);
    fx.chargeCd = Math.max(0, fx.chargeCd - real);
    fx.ring = Math.max(0, fx.ring - real * 1.3);
    fx.flash = Math.max(0, fx.flash - real * 2.5);
    if (h.fight.phase === 'walk') {
      fx.dist += dt;
      // Et mount sparker lidt støv op, når det løber.
      if (heroMount(s, h) && !reduceMotion) {
        fx.dust += real * 12;
        while (fx.dust > 1 && fx.parts.length < MAX_PARTS) {
          fx.dust -= 1;
          fx.parts.push({ x: fx.hx - 9 - Math.random() * 5, y: G - 2, vx: -16 - Math.random() * 12, vy: -34 - Math.random() * 14, t: 0, life: .22 + Math.random() * .14, col: '#e8e0ff', size: 1 });
        }
        fx.dust %= 1;
      }
    }
    if (fx.banner && (fx.banner.t -= real) <= 0) fx.banner = null;

    for (const f of fx.floats) f.t += real;
    fx.floats = fx.floats.filter(f => f.t < f.life);

    for (const p of fx.parts) { p.t += real; p.x += p.vx * real; p.y += p.vy * real; p.vy += 190 * real; }
    fx.parts = fx.parts.filter(p => p.t < p.life && p.y < G);

    for (const f of fx.fly) f.t += real;
    fx.fly = fx.fly.filter(f => {
      if (f.t < f.d1 + f.wait + f.d2) return true;
      if (f.kind === 'coin') signals.gold++;
      else if (f.kind === 'xp') bump(signals.xp, fx.id);
      else bump(signals.drop, fx.id);
      return false;
    });
  }
}

// ---------- tegning ----------
/** Billede nr. i af en animation. Virker også for negative tal, så et skævt tidsstempel aldrig giver et tomt billede. */
const frameAt = <T>(frames: readonly T[], i: number): T => frames[((Math.floor(i) % frames.length) + frames.length) % frames.length || 0]!;
const reduceMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const MONO = '"Martian Mono", ui-monospace, monospace';
type Ctx = CanvasRenderingContext2D;

/** Små glimt om et vildt mount, så det læses som sjældent. */
export function twinkles(b: Ctx, x: number, y: number, w: number, h: number, t: number, still = false): void {
  for (let i = 0; i < 5; i++) {
    const ph = (t * (.7 + R(i) * .5) + R(i + 7)) % 1;
    if (ph > .55 && !still) continue;
    const px = Math.round(x - 3 + R(i + 3) * (w + 6)), py = Math.round(y - 4 + R(i + 11) * (h + 2));
    b.fillStyle = i % 2 ? GOLD : WHITE;
    b.fillRect(px, py, 1, 1);
    if (ph > .15 && ph < .4) { b.fillRect(px - 1, py, 3, 1); b.fillRect(px, py - 1, 1, 3); }
  }
}

function bar(b: Ctx, x: number, y: number, w: number, h: number, p: number, bg: string, col: string) {
  b.fillStyle = bg; b.fillRect(x, y, w, h);
  b.fillStyle = col; b.fillRect(x, y, Math.round(w * Math.max(0, Math.min(1, p))), h);
}

/** Tegner heltens bane. `plain` udelader teksten over en død helt (åbningen har sin egen besked). */
/**
 * `hold` er en zone, banen skal blive i uden nogen fjende: et forsøg i dungeonen er slut, og helten er i kernen allerede på vej hjem til sin mob,
 * men skærmen viser stadig det tomme rum (se DungeonRun.svelte).
 */
export function drawLane(cv: HTMLCanvasElement, s: GameState, h: Hero, plain = false, hold: string | null = null): void {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = cv.clientWidth, Hc = cv.clientHeight;
  if (!W || !Hc) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(Hc * dpr)) {
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(Hc * dpr);
  }
  const c = cv.getContext('2d');
  if (!c) return;

  const fx = laneFx(h.id), f = h.fight, hs = heroStats(s, h);
  const Wi = Math.ceil(W / 2);
  if (!fx.buf || fx.buf.c.width !== Wi) fx.buf = mk(Wi, LANE_H);
  const b = fx.buf.x;

  const inBoss = f.mode === 'boss' && !!f.boss;
  // I dungeonen låner floor'et sin figur og sin baggrund fra zonerne.
  const fl = f.mode === 'dungeon' && (f.floor > 0 || f.delve) ? dungeonFoe(f) : null;
  const enemyId = fl ? fl.look : inBoss ? f.boss! : h.target;
  if (fl) fx.foe = enemyArt(fl.look).colors;
  const sc = getScene(hold ?? (fl ? fl.zone : inBoss ? bossDef(f.boss!).zone : mobDef(h.target).zone), Wi);
  const hx = Math.max(30, Math.round(Wi * .22)), ex = hx + Math.min(110, Math.round(Wi * .45));
  fx.W = Wi; fx.hx = hx; fx.ex = ex; fx.xp = h.xp / xpToNext(h.level);

  // Verden: himmel og lag, der ruller i forskellig fart.
  b.clearRect(0, 0, Wi, LANE_H);
  b.drawImage(sc.sky, 0, 0);
  const off = fx.dist * 40;
  for (const L of sc.layers) {
    let x0 = -(Math.floor(off * L.p) % LAYER_W);
    for (; x0 < Wi; x0 += LAYER_W) b.drawImage(L.c, x0, 0);
  }
  if (sc.motes) {
    b.fillStyle = sc.motes.col;
    for (let i = 0; i < sc.motes.n; i++) {
      if (Math.sin(fx.t * (1.3 + R(i + sc.motes.seed)) + i * 2.1) < .2) continue;
      b.fillRect(Math.floor(R(i + sc.motes.seed + 5) * Wi), 6 + Math.floor(R(i + sc.motes.seed + 9) * (G - 14)) + Math.round(Math.sin(fx.t + i) * 1.5), 1, 1);
    }
  }

  // Dungeonen er zonens egen baggrund i mørke, så figurerne står frem.
  if (fl) { b.fillStyle = '#0b0718'; b.globalAlpha = .6; b.fillRect(0, 0, Wi, LANE_H); b.globalAlpha = 1; }

  // Helten: trækker sig tilbage lige før slaget, springer frem i slaget og rykker tilbage, når den bliver ramt.
  const dead = f.phase === 'dead';
  // Hver helt har sin egen dragt, og kun den, der rider mountet, tegnes til hest.
  const variant = Math.max(0, s.heroes.indexOf(h));
  const hero = heroArt(sc.sh, variant);
  const still = reduceMotion;
  let hdx = 0;
  if (!still) {
    if (fx.hit > 0) hdx = Math.round(4 * fx.hit / .12);
    else if (f.phase === 'fight' && f.atk > .8) hdx = -Math.round((f.atk - .8) / .2 * 2);
    if (fx.hurt > 0) hdx -= Math.round(2 * fx.hurt / .12);
  }
  if (fx.glow > 0) {
    // Lysring, der vokser ud fra helten ved level up.
    const r = Math.round(6 + (1 - fx.glow) * 16);
    b.fillStyle = MINT; b.globalAlpha = fx.glow * .8;
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; b.fillRect(Math.round(hx + Math.cos(a) * r), Math.round(G - 8 + Math.sin(a) * r * .8), 1, 1); }
    b.globalAlpha = 1;
  }
  b.globalAlpha = dead ? .35 : 1;
  // Med et mount rider helten: mountet springer, når helten er på vej, og rykker længere frem i sit Charge.
  const mount = heroMount(s, h);
  const mart = mount ? mountArt(mount.def.id, sc.sh, variant) : null;
  let htop = G - 16;
  if (mart) {
    const moving = f.phase === 'walk' && !still;
    const fr = moving ? Math.floor(fx.t * 9) % 2 : 0;
    if (!still && fx.rush > 0) hdx += Math.round(5 * fx.rush / .2);
    htop = G - mart.rh;
    b.drawImage(fx.hurt > .05 ? mart.riddenFlash : mart.ridden[fr]!, hx - 8 - mart.seat + hdx, htop + (moving && fr === 1 ? -1 : 0));
  } else {
    const hframe = frameAt(hero.frames, f.phase === 'walk' && !still ? fx.t * 7 : 0);
    b.drawImage(fx.hurt > .05 ? hero.flash : hframe, hx - 8 + hdx, G - 16);
  }
  b.globalAlpha = 1;

  // Fjenden: blinker og skubbes tilbage, når den rammes, og læner sig frem før sit eget slag.
  // En Elite eller en Golden Mob er heltens egen mob i en anden palet med et skær om sig.
  const rare = f.mode === 'farm' ? f.enemy?.rare ?? (f.phase === 'walk' && isRareKind(f.next) ? f.next : null) : null;
  const art = enemyArt(enemyId, rare);
  /** Hvor fjenden står (midten), så mærket ELITE kan tegnes over den. -99 er ingen fjende. */
  let tagX = -99;
  const drawEnemy = (img: HTMLCanvasElement, x: number, y: number, i: number) => {
    if (art.aura) {
      b.globalAlpha = still ? .7 : .45 + .4 * (.5 + .5 * Math.sin(fx.t * 5));
      b.drawImage(frameAt(art.aura, i), x - 1, y - 1);
      b.globalAlpha = 1;
    }
    b.drawImage(img, x, y);
    if (rare === 'golden') twinkles(b, x, y, art.size, art.size, fx.t, still);
    tagX = x + art.size / 2;
  };
  const fi = art.fps && !still ? fx.t * art.fps : 0;
  const lift = art.lift + (still ? 0 : Math.round(Math.sin(fx.t * 4) * art.bob));
  const frame = frameAt(art.frames, art.fps && !still ? fx.t * art.fps : 0);
  const half = art.size / 2;
  let mx = -99;
  // Et særligt møde (et vildt mount eller en kiste): det kommer ind fra højre i stedet for mobben og står stille, til helten har slået.
  const special = f.enemy && (isMountEnemy(f.enemy.id) || isChestEnemy(f.enemy.id)) ? f.enemy.id : f.phase === 'walk' && f.mode === 'farm' && !isRareKind(f.next) ? f.next : null;
  const wildId = special && isMountEnemy(special) ? special : null;
  if (hold) {
    // Rummet er tomt: hverken den næste mob eller et møde i heltens zone hører til her.
  } else if (special && !wildId) {
    const chest = chestArt(sc.sh);
    const p = f.phase === 'walk' ? 1 - Math.max(0, f.timer) / walkTime(s, h) : 1;
    const cx = Math.round(ex + (Wi + 12 - ex) * (1 - p)) - 8;
    b.drawImage(chest.frame, cx, G - chest.size);
    twinkles(b, cx + 2, G - 12, 12, 8, fx.t, still);
  } else if (wildId) {
    const wild = mountArt(mountDef(wildId).id, sc.sh);
    const p = f.phase === 'walk' ? 1 - Math.max(0, f.timer) / walkTime(s, h) : 1;
    const wx = Math.round(ex + (Wi + 16 - ex) * (1 - p)) - Math.round(wild.w / 2);
    const fr = f.phase === 'walk' && !still ? Math.floor(fx.t * 6) % 2 : 0;
    b.drawImage(wild.wild[fr]!, wx, G - wild.h);
    twinkles(b, wx, G - wild.h, wild.w, wild.h, fx.t, still);
  } else if (f.phase === 'fight' && f.enemy) {
    let edx = 0;
    if (!still) {
      if (fx.hit > 0) edx = 2;
      else if (fx.hurt > 0) edx = -Math.round(3 * fx.hurt / .12);
      else if (f.enemy.atk > .8) edx = Math.round((f.enemy.atk - .8) / .2 * 2);
    }
    mx = ex + edx;
    drawEnemy(fx.hit > .05 ? art.flash : frame, mx - half, G - art.size - lift, fi);
  } else if (f.phase === 'walk') {
    // Den næste fjende kommer ind fra højre.
    const p = 1 - Math.max(0, f.timer) / walkTime(s, h);
    drawEnemy(frame, Math.round(ex + (Wi + half + 4 - ex) * (1 - p)) - half, G - art.size - lift, fi);
  }

  // Ringen ved en fangst.
  if (fx.ring > 0) {
    const r = Math.round(5 + (1 - fx.ring) * 22);
    b.fillStyle = GOLD; b.globalAlpha = fx.ring * .9;
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; b.fillRect(Math.round(hx + 4 + Math.cos(a) * r), Math.round(G - 10 + Math.sin(a) * r * .8), 1, 1); }
    b.globalAlpha = 1;
  }

  // Gnister, mønter, XP og drops.
  for (const p of fx.parts) { b.fillStyle = p.col; b.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size); }
  for (const fl of fx.fly) {
    const p = flyerPos(fl, fx.t);
    if (!p) continue;
    const x = Math.round(p.x), y = Math.round(p.y);
    if (fl.kind === 'coin') {
      b.fillStyle = '#e09a2a'; b.fillRect(x - 1, y - 1, 3, 3);
      b.fillStyle = GOLD; b.fillRect(x - 1, y - 1, 2, 2);
    } else if (fl.kind === 'xp') {
      b.fillStyle = MINT; b.fillRect(x, y, 2, 2);
      b.fillStyle = WHITE; b.fillRect(x, y, 1, 1);
    } else if (fl.icon) {
      b.drawImage(fl.icon, x - 4, y - 4);
    }
  }

  // Liv over hovedet og angrebsbjælker under fødderne.
  bar(b, hx - 8, htop - 5, 16, 2, dead ? 0 : Number.isFinite(f.hp) ? f.hp / hs.maxHp : 1, sc.sh, MINT);
  bar(b, hx - 8, G + 5, 16, 1, f.phase === 'fight' ? f.atk : 0, sc.sh, WHITE);
  if (f.phase === 'fight' && f.enemy && !special) {
    bar(b, mx - half, G - art.size - lift - 5, art.size, 2, f.enemy.hp / f.enemy.maxHp, sc.sh, '#ff6a5a');
    bar(b, ex - 8, G + 5, 16, 1, f.enemy.atk, sc.sh, '#ff6a5a');
  }
  if (dead) { b.fillStyle = sc.sh; b.globalAlpha = .55; b.fillRect(0, 0, Wi, LANE_H); b.globalAlpha = 1; }
  // Det hvide glimt, når et mount er fanget.
  if (fx.flash > 0 && !still) { b.fillStyle = WHITE; b.globalAlpha = Math.min(1, fx.flash) * .8; b.fillRect(0, 0, Wi, LANE_H); b.globalAlpha = 1; }

  // Skalér scenen op uden udjævning, og tegn teksten skarpt ovenpå.
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, Hc);
  c.imageSmoothingEnabled = false;
  c.drawImage(fx.buf.c, 0, 0, Wi, LANE_H, 0, 0, Wi * 2, LANE_H * 2);

  c.textAlign = 'center';
  c.lineJoin = 'round';
  c.strokeStyle = sc.sh;
  // Mærket over en Elite, så den kan kendes, før kampen starter.
  if (rare === 'elite' && tagX > -99 && !dead) {
    c.font = `700 9px ${MONO}`;
    const x = tagX * 2, y = (G - art.size - lift - 9) * 2;
    c.lineWidth = 3; c.strokeText('ELITE', x, y);
    c.fillStyle = RARE_COLORS.elite; c.fillText('ELITE', x, y);
  }
  for (const fl of fx.floats) {
    const u = fl.t / fl.life;
    // Tallet popper stort op og falder til ro.
    const pop = fl.big ? 1 : 1 + .6 * Math.max(0, 1 - fl.t / .12);
    c.globalAlpha = Math.min(1, (1 - u) * 2.2);
    c.font = `700 ${Math.round((fl.big ? 12 : 11) * pop)}px ${MONO}`;
    const x = fl.x * 2, y = fl.y * 2 - u * (fl.big ? 20 : 26);
    c.lineWidth = 3; c.strokeText(fl.text, x, y);
    c.fillStyle = fl.col; c.fillText(fl.text, x, y);
  }
  c.globalAlpha = 1;

  if (fx.banner) {
    const a = Math.min(1, fx.banner.t / .3, (2.6 - fx.banner.t) / .15);
    c.globalAlpha = Math.max(0, a);
    c.fillStyle = sc.sh; c.fillRect(0, 0, W, 20);
    c.fillStyle = GOLD; c.font = `700 10px ${MONO}`;
    c.fillText(fx.banner.text, W / 2, 14);
    c.globalAlpha = 1;
  }

  if (dead && !plain) {
    c.fillStyle = WHITE; c.font = `700 12px ${MONO}`;
    c.fillText('DEFEATED', W / 2, Hc / 2 - 6);
    c.font = `600 10px ${MONO}`;
    c.fillText('Back in ' + Math.max(0, f.timer).toFixed(1) + 's', W / 2, Hc / 2 + 10);
  }
}
