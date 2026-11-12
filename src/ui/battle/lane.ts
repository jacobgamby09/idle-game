// Banen på heltekortet som pixel art. Scenen tegnes i lav opløsning (halv størrelse) og skaleres op uden udjævning.
// Tekst (skadetal, LEVEL UP) tegnes bagefter i fuld opløsning, så den står skarpt.
// Effekterne lever kun her: kernen sender hændelser, og banen gør dem synlige.
import {
  bossDef, fmt, heroStats, mobDef, parseItem, walkTime, xpToNext,
  type GameEvent, type GameState, type Hero,
} from '../../core/index';
import { G, LANE_H, LAYER_W, R, getScene } from '../art/biomes';
import { mk } from '../art/pixels';
import { ESSENCE_COLORS, HERO_COLORS, enemyArt, heroArt, itemIcon, tierColor } from '../art/sprites';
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
    f = { id: heroId, dist: 0, t: 0, hit: 0, hurt: 0, armor: 0, glow: 0, banner: null, floats: [], parts: [], fly: [], W: 194, hx: 43, ex: 130, xp: 0, buf: null };
    fxs.set(heroId, f);
  }
  return f;
}

/** Smider alle effekter væk, fx efter et spring i tid eller en nulstilling. */
export function resetFx(): void {
  fxs.clear();
}

const MAX_FLOATS = 14, MAX_PARTS = 70, MAX_FLY = 26;
const WHITE = '#ffffff', MINT = '#4fe0a8', GOLD = '#ffe27a', HURT = '#ff9a8a', DULL = '#a9a4c4';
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
  if (e.t === 'unlock' || e.t === 'trophy') return;
  const fx = laneFx(e.hero);
  switch (e.t) {
    case 'hit':
      fx.hit = .12;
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
    case 'enrage':
      float(fx, 'ENRAGE ×' + e.stacks, HURT, fx.ex, G - 28, true);
      burst(fx, fx.ex, G - 12, [HURT, WHITE], 8, 50);
      break;
    case 'hurt':
      fx.hurt = .12;
      float(fx, '-' + fmt(e.dmg), HURT, fx.hx, G - 22);
      break;
    case 'kill': {
      burst(fx, fx.ex, G - 8, enemyArt(e.mob).colors, 11, 62);
      coins(fx, Math.max(1, Math.min(4, Math.round(Math.log10(e.gold + 1) * 1.6))));
      for (let i = 0; i < 3 && fx.fly.length < MAX_FLY; i++) {
        fx.fly.push({ kind: 'xp', t: 0, x0: fx.ex, y0: G - 10, x1: fx.ex + rnd(-10, 10), y1: G - 14 - rnd(0, 8), d1: .16, arc: 0, wait: .06 * i, x2: Math.max(4, fx.xp * fx.W), y2: LANE_H + 2, d2: .4 });
      }
      if (e.drop) {
        const p = parseItem(e.drop);
        fx.fly.push({ kind: 'item', t: 0, x0: fx.ex, y0: G - 10, x1: Math.round((fx.hx + fx.ex) / 2) + rnd(-8, 8), y1: G - 6, d1: .42, arc: 15, wait: .75, x2: fx.W - 18, y2: LANE_H + 5, d2: .3, icon: itemIcon(p.slot, p.tier) });
        float(fx, '+ ' + itemNameOf(e.drop), tierColor(p.tier), fx.ex, G - 30, true);
        if (newTier === e.drop) fx.banner = { text: `NEW BEST · ${itemName(p.slot, p.tier)} · ${bonusText(p.slot, p.tier)}`, t: 2.6 };
      }
      newTier = null;
      break;
    }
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
    if (h.fight.phase === 'walk') fx.dist += dt;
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

function bar(b: Ctx, x: number, y: number, w: number, h: number, p: number, bg: string, col: string) {
  b.fillStyle = bg; b.fillRect(x, y, w, h);
  b.fillStyle = col; b.fillRect(x, y, Math.round(w * Math.max(0, Math.min(1, p))), h);
}

export function drawLane(cv: HTMLCanvasElement, s: GameState, h: Hero): void {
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
  const enemyId = inBoss ? f.boss! : h.target;
  const sc = getScene(inBoss ? bossDef(f.boss!).zone : mobDef(h.target).zone, Wi);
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

  // Helten: trækker sig tilbage lige før slaget, springer frem i slaget og rykker tilbage, når den bliver ramt.
  const dead = f.phase === 'dead';
  const hero = heroArt(sc.sh);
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
  const hframe = frameAt(hero.frames, f.phase === 'walk' && !still ? fx.t * 7 : 0);
  b.drawImage(fx.hurt > .05 ? hero.flash : hframe, hx - 8 + hdx, G - 16);
  b.globalAlpha = 1;

  // Fjenden: blinker og skubbes tilbage, når den rammes, og læner sig frem før sit eget slag.
  const art = enemyArt(enemyId);
  const lift = art.lift + (still ? 0 : Math.round(Math.sin(fx.t * 4) * art.bob));
  const frame = frameAt(art.frames, art.fps && !still ? fx.t * art.fps : 0);
  const half = art.size / 2;
  let mx = -99;
  if (f.phase === 'fight' && f.enemy) {
    let edx = 0;
    if (!still) {
      if (fx.hit > 0) edx = 2;
      else if (fx.hurt > 0) edx = -Math.round(3 * fx.hurt / .12);
      else if (f.enemy.atk > .8) edx = Math.round((f.enemy.atk - .8) / .2 * 2);
    }
    mx = ex + edx;
    b.drawImage(fx.hit > .05 ? art.flash : frame, mx - half, G - art.size - lift);
  } else if (f.phase === 'walk') {
    // Den næste fjende kommer ind fra højre.
    const p = 1 - Math.max(0, f.timer) / walkTime(s);
    b.drawImage(frame, Math.round(ex + (Wi + half + 4 - ex) * (1 - p)) - half, G - art.size - lift);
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
  bar(b, hx - 8, G - 21, 16, 2, dead ? 0 : Number.isFinite(f.hp) ? f.hp / hs.maxHp : 1, sc.sh, MINT);
  bar(b, hx - 8, G + 5, 16, 1, f.phase === 'fight' ? f.atk : 0, sc.sh, WHITE);
  if (f.phase === 'fight' && f.enemy) {
    bar(b, mx - half, G - art.size - lift - 5, art.size, 2, f.enemy.hp / f.enemy.maxHp, sc.sh, '#ff6a5a');
    bar(b, ex - 8, G + 5, 16, 1, f.enemy.atk, sc.sh, '#ff6a5a');
  }
  if (dead) { b.fillStyle = sc.sh; b.globalAlpha = .55; b.fillRect(0, 0, Wi, LANE_H); b.globalAlpha = 1; }

  // Skalér scenen op uden udjævning, og tegn teksten skarpt ovenpå.
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, Hc);
  c.imageSmoothingEnabled = false;
  c.drawImage(fx.buf.c, 0, 0, Wi, LANE_H, 0, 0, Wi * 2, LANE_H * 2);

  c.textAlign = 'center';
  c.lineJoin = 'round';
  c.strokeStyle = sc.sh;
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

  if (dead) {
    c.fillStyle = WHITE; c.font = `700 12px ${MONO}`;
    c.fillText('DEFEATED', W / 2, Hc / 2 - 6);
    c.font = `600 10px ${MONO}`;
    c.fillText('Back in ' + Math.max(0, f.timer).toFixed(1) + 's', W / 2, Hc / 2 + 10);
  }
}
