// Banen på heltekortet: tegnes på canvas ud fra kernens kamptilstand. Effekter (flydende tal, blink) lever kun her.
import {
  WALK_TIME, bossDef, enemyStats, fmt, heroStats, mobDef, BOSSES,
  type GameEvent, type GameState, type Hero,
} from '../../core/index';
import { itemNameOf } from '../labels';

type ColorKey = 'ink' | 'muted' | 'rule' | 'hero' | 'enemy' | 'accent' | 'gold';
interface Float { text: string; col: ColorKey; who: 'h' | 'e'; t: number; j: number; big: boolean }

export interface LaneFx {
  /** Tilbagelagt afstand, så jorden ruller, mens helten går. */
  dist: number;
  t: number;
  hit: number;
  hurt: number;
  /** Lysglimt ved level up og nye tiers, 1 → 0. */
  glow: number;
  floats: Float[];
}

const fxs = new Map<string, LaneFx>();
export function laneFx(heroId: string): LaneFx {
  let f = fxs.get(heroId);
  if (!f) { f = { dist: 0, t: 0, hit: 0, hurt: 0, glow: 0, floats: [] }; fxs.set(heroId, f); }
  return f;
}

const MAX_FLOATS = 14;
function float(heroId: string, text: string, col: ColorKey, who: 'h' | 'e', big = false) {
  const f = laneFx(heroId);
  f.floats.push({ text, col, who, t: 0, j: (Math.random() - 0.5) * 18, big });
  // Store beskeder (drops, level up) må ikke skubbes ud af en byge af skadetal.
  while (f.floats.length > MAX_FLOATS) {
    const i = f.floats.findIndex(x => !x.big);
    f.floats.splice(i >= 0 ? i : 0, 1);
  }
}

const BOSS_IDS = new Set(BOSSES.map(b => b.id));

/** Oversætter kernens hændelser til effekter på banen. */
export function laneEvent(e: GameEvent): void {
  switch (e.t) {
    case 'hit': laneFx(e.hero).hit = 0.12; float(e.hero, fmt(e.dmg), 'ink', 'e'); break;
    case 'hurt': laneFx(e.hero).hurt = 0.12; float(e.hero, '-' + fmt(e.dmg), 'enemy', 'h'); break;
    case 'kill': if (e.drop) float(e.hero, '+ ' + itemNameOf(e.drop), 'accent', 'e', true); break;
    case 'levelUp': laneFx(e.hero).glow = 1; float(e.hero, 'LEVEL UP', 'hero', 'h', true); break;
    case 'bossWin': float(e.hero, 'VICTORY', 'hero', 'e', true); break;
  }
}

/** Fremskriver effekterne. `real` er i rigtig tid, så animationer ikke suser forbi ved høj test-hastighed. */
export function stepFx(s: GameState, real: number, dt: number): void {
  for (const h of s.heroes) {
    const f = laneFx(h.id);
    f.t += real;
    f.hit = Math.max(0, f.hit - real);
    f.hurt = Math.max(0, f.hurt - real);
    f.glow = Math.max(0, f.glow - real * 1.2);
    if (h.fight.phase === 'walk') f.dist += dt;
    for (const x of f.floats) x.t += real / (x.big ? 1.6 : 1);
    f.floats = f.floats.filter(x => x.t < 1);
  }
}

// ---------- tegning ----------
let colors: Record<ColorKey, string> = { ink: '#000', muted: '#666', rule: '#ccc', hero: '#0a0', enemy: '#d00', accent: '#00d', gold: '#a60' };
export function readColors(): void {
  const cs = getComputedStyle(document.documentElement);
  const g = (n: string) => cs.getPropertyValue(n).trim();
  colors = { ink: g('--ink'), muted: g('--muted'), rule: g('--rule'), hero: g('--hero'), enemy: g('--enemy'), accent: g('--accent'), gold: g('--gold') };
}

const reduceMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function star(c: CanvasRenderingContext2D, x: number, y: number, n: number, o: number, i: number) {
  c.beginPath();
  for (let k = 0; k < n * 2; k++) {
    const r = k % 2 ? i : o, a = -Math.PI / 2 + (k * Math.PI) / n;
    c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  c.closePath();
}

function bar(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, p: number, col: string) {
  c.fillStyle = colors.rule;
  c.fillRect(x, y, w, h);
  c.fillStyle = col;
  c.fillRect(x, y, w * Math.max(0, Math.min(1, p)), h);
}

/** Form pr. fjende: flere takker for sværere mobs, større for bosser og wardens. */
function enemyShape(id: string) {
  if (BOSS_IDS.has(id)) {
    const warden = bossDef(id).kind === 'warden';
    return { points: warden ? 10 : 8, size: warden ? 27 : 22, boss: true, warden };
  }
  const rank = mobDef(id).rank;
  return { points: 4 + rank, size: 13 + rank, boss: false, warden: false };
}

const MONO = '"Martian Mono", ui-monospace, monospace';

export function drawLane(cv: HTMLCanvasElement, s: GameState, h: Hero): void {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = cv.clientWidth, H = cv.clientHeight;
  if (!W || !H) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
  }
  const c = cv.getContext('2d');
  if (!c) return;
  const fx = laneFx(h.id), f = h.fight, hs = heroStats(s, h);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, H);

  const top = 10, ground = H - 30;
  const hx = Math.max(60, W * 0.22), ex = hx + Math.min(220, W * 0.45);

  // Rammen og jorden, der ruller, mens helten går.
  c.lineCap = 'round';
  c.strokeStyle = colors.ink; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(12, top); c.lineTo(W - 12, top); c.moveTo(12, ground); c.lineTo(W - 12, ground); c.stroke();
  c.strokeStyle = colors.rule; c.lineWidth = 2;
  const off = (fx.dist * 100) % 40;
  for (let x = W - 16 - off; x > 16; x -= 40) { c.beginPath(); c.moveTo(x, ground + 5); c.lineTo(x, ground + 9); c.stroke(); }

  // Helten.
  const dead = f.phase === 'dead';
  const bob = f.phase === 'walk' && !reduceMotion ? Math.sin(fx.t * 11) * 1.5 : 0;
  const lunge = fx.hit > 0 && !reduceMotion ? (fx.hit / 0.12) * 7 : 0;
  if (fx.glow > 0) {
    c.save(); c.globalAlpha = fx.glow * 0.35; c.fillStyle = colors.hero;
    c.beginPath(); c.arc(hx, ground - 17, 18 + (1 - fx.glow) * 16, 0, Math.PI * 2); c.fill(); c.restore();
  }
  c.globalAlpha = dead ? 0.25 : 1;
  star(c, hx + lunge, ground - 17 + bob, 4 + Math.min(4, Math.floor(h.level / 10)), 15, 5.5);
  if (fx.hurt > 0) { c.save(); c.fillStyle = colors.enemy; c.globalAlpha = 0.3; c.fill(); c.restore(); }
  c.strokeStyle = colors.hero; c.lineWidth = 2.5; c.lineJoin = 'round'; c.stroke();
  c.globalAlpha = 1;
  const hp = dead ? 0 : Number.isFinite(f.hp) ? f.hp / hs.maxHp : 1;
  bar(c, hx - 26, ground - 44, 52, 4, hp, colors.hero);
  bar(c, hx - 26, ground + 14, 52, 3, f.phase === 'fight' ? f.atk : 0, colors.ink);

  // Fjenden.
  if (f.phase === 'fight' && f.enemy) {
    const e = f.enemy, sh = enemyShape(e.id);
    const ey = ground - sh.size - 2;
    star(c, ex, ey, sh.points, sh.size, sh.size * 0.42);
    if (fx.hit > 0) { c.save(); c.fillStyle = colors.enemy; c.globalAlpha = 0.25; c.fill(); c.restore(); }
    c.strokeStyle = colors.enemy; c.lineWidth = 2.5; c.stroke();
    bar(c, ex - 26, ey - sh.size - 8, 52, 4, e.hp / e.maxHp, colors.enemy);
    bar(c, ex - 26, ground + 14, 52, 3, e.atk, colors.enemy);
    if (sh.boss) {
      c.fillStyle = colors.enemy; c.font = `700 9px ${MONO}`; c.textAlign = 'center';
      c.fillText(sh.warden ? 'WARDEN' : 'BOSS', ex, ey - sh.size - 14);
    }
  } else if (f.phase === 'walk') {
    // Den næste fjende kommer ind fra højre.
    const id = f.mode === 'boss' && f.boss ? f.boss : h.target;
    const sh = enemyShape(id);
    const p = 1 - Math.max(0, f.timer) / WALK_TIME;
    const x = W + 30 + (ex - W - 30) * p;
    c.globalAlpha = 0.2 + 0.8 * p;
    star(c, x, ground - sh.size - 2, sh.points, sh.size, sh.size * 0.42);
    c.strokeStyle = colors.enemy; c.lineWidth = 2.5; c.stroke();
    c.globalAlpha = 1;
  }

  // Flydende tal og beskeder.
  c.textAlign = 'center';
  for (const fl of fx.floats) {
    c.globalAlpha = Math.max(0, 1 - fl.t);
    c.fillStyle = colors[fl.col];
    c.font = fl.big ? `700 12px ${MONO}` : `700 11px ${MONO}`;
    const x = (fl.who === 'h' ? hx : ex) + (fl.big ? 0 : fl.j);
    c.fillText(fl.text, x, ground - 52 - fl.t * (fl.big ? 22 : 26));
  }
  c.globalAlpha = 1;

  if (dead) {
    c.fillStyle = colors.ink; c.font = `700 12px ${MONO}`;
    c.fillText('DEFEATED', W / 2, ground / 2 + 2);
    c.fillStyle = colors.muted; c.font = `600 10px ${MONO}`;
    c.fillText('Back in ' + Math.max(0, f.timer).toFixed(1) + 's', W / 2, ground / 2 + 18);
  }
}

/** Navnet på det, helten kæmper mod lige nu. */
export function opponentName(h: Hero): string {
  const id = h.fight.mode === 'boss' && h.fight.boss ? h.fight.boss : h.target;
  return enemyStats(id).name;
}
