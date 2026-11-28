// Chest-skærmens pixel art og åbningens animation, flyttet fra skitsen art/chest-bud.html (25. nov. 2026).
// Scenen er et lille lærred (160 × 80), der skaleres op uden udjævning: en kiste i en hvælving med Shards som krystaller i sokler foran.
// Åbningens drama følger kistens rarity: en Normal er hurtig, og en Legendary eller Mythic er tung og lang.
// Alt, hvad en åbning giver, er afgjort og givet af kernen, før animationen starter (openChest i core/chest.ts). Her vises det bare.
import { RARITIES, type ChestLoot, type ChestOpening, type ShardId } from '../../core/index';
import { hdChest, hdShard, hdSolid } from '../art/hd';

export interface Pal { out: string; a: string; b: string; c: string; band: string; bandL: string; lock: string; in: string }
export interface RarityArt {
  /** Rarity-farven (de klassiske: grå, blå, lilla, orange og rød; Jacobs valg). De samme står i theme.css som --r1 til --r5. */
  col: string;
  /** Sekunder, kisten lader op, før låget springer, og hvor længe den står åben bagefter. */
  charge: number; hold: number;
  /** Gnister i braget. */
  n: number;
  pal: Pal;
}
export const RARITY_ART: readonly RarityArt[] = [
  { col: '#c3c7de', charge: .2, hold: .42, n: 14, pal: { out: '#2a1b3d', a: '#7a4b2e', b: '#96623a', c: '#b98450', band: '#8f93a8', bandL: '#c3c7de', lock: '#c3c7de', in: '#1a1030' } },
  { col: '#74aaff', charge: .34, hold: .5, n: 30, pal: { out: '#161a36', a: '#3a4a78', b: '#4f64a0', c: '#7a94d0', band: '#262c4c', bandL: '#b8d0ff', lock: '#74aaff', in: '#0e1430' } },
  { col: '#c98aff', charge: .55, hold: .62, n: 52, pal: { out: '#1c1030', a: '#5a2f96', b: '#7a44c0', c: '#a472ea', band: '#34205e', bandL: '#e6d4ff', lock: '#f0e0ff', in: '#1c0c36' } },
  { col: '#ff9a3c', charge: .95, hold: .85, n: 84, pal: { out: '#2e1608', a: '#b05c12', b: '#e08a22', c: '#ffbe52', band: '#7a2e12', bandL: '#fff0a0', lock: '#ffffff', in: '#2a1406' } },
  { col: '#ff4d64', charge: 1.45, hold: 1.15, n: 130, pal: { out: '#14060c', a: '#3a0e1c', b: '#5c142c', c: '#8c2440', band: '#1e0a12', bandL: '#ff7a88', lock: '#ff4d64', in: '#240610' } },
];
const GHOST: Pal = { out: '#1a1238', a: '#1d1538', b: '#211840', c: '#261c4a', band: '#1d1538', bandL: '#261c4a', lock: '#2c2052', in: '#120c26' };

type Shape = 'diamond' | 'hex' | 'spike';
const SHAPES: Record<Shape, [number, number][]> = {
  diamond: [[3, 1], [2, 3], [1, 5], [0, 7], [0, 7], [1, 5], [2, 3], [3, 1], [3, 1]],
  hex: [[2, 3], [1, 5], [0, 7], [0, 7], [0, 7], [0, 7], [0, 7], [1, 5], [2, 3]],
  spike: [[3, 1], [3, 1], [2, 3], [2, 3], [1, 5], [1, 5], [1, 5], [2, 3], [3, 1]],
};
/** En Shard er en krystal i sin egen farve og form. */
export const SHARD_ART: Record<ShardId, { col: string; dark: string; light: string; shape: Shape }> = {
  cxp: { col: '#8e96ff', dark: '#4a4fb0', light: '#d6d9ff', shape: 'diamond' },
  gold: { col: '#ffcf4a', dark: '#b07a1a', light: '#fff3b0', shape: 'hex' },
  scroll: { col: '#ffa45c', dark: '#b05a22', light: '#ffe0c0', shape: 'spike' },
  gear: { col: '#c3c7de', dark: '#6b7090', light: '#ffffff', shape: 'diamond' },
  hero: { col: '#4fe0a8', dark: '#1f8a66', light: '#c8ffe8', shape: 'spike' },
  echo: { col: '#6fd8ff', dark: '#2a7fb0', light: '#e0f8ff', shape: 'hex' },
};

type Ctx = CanvasRenderingContext2D;
const rect = (g: Ctx, c: string, px: number, py: number, w: number, h: number): void => { g.fillStyle = c; g.fillRect(Math.round(px), Math.round(py), w, h); };

function gem(g: Ctx, id: ShardId, gx: number, gy: number, sil = false): void {
  const d = SHARD_ART[id];
  SHAPES[d.shape].forEach(([o, w], i) => {
    if (sil) { rect(g, '#2c2052', gx - 3 + o, gy - 4 + i, w, 1); return; }
    rect(g, d.dark, gx - 3 + o, gy - 4 + i, w, 1);
    if (w > 2) rect(g, d.col, gx - 3 + o, gy - 4 + i, w - 1, 1);
    if (w > 4) rect(g, d.light, gx - 3 + o + 1, gy - 4 + i, 1, 1);
  });
}

const cache = new Map<string, HTMLCanvasElement>();
function pix(key: string, w: number, h: number, fn: (g: Ctx) => void): HTMLCanvasElement {
  let c = cache.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    if (g) fn(g);
    cache.set(key, c);
  }
  return c;
}
/** En Shard som et lille ikon (9 × 11). `sil` er silhuetten af en Shard, der ikke er fundet endnu. */
export const gemIcon = (id: ShardId, sil = false): HTMLCanvasElement => pix(`gem:${id}:${sil}`, 9, 11, g => gem(g, id, 4, 5, sil));
/** En kiste som et lille ikon (14 × 10) til en rarity-fane. `none` er den tomme udgave. */
export const miniChest = (rarity: number, none = false): HTMLCanvasElement =>
  pix(`chest:${rarity}:${none}`, 14, 10, g => {
    const p = none ? GHOST : RARITY_ART[rarity]!.pal;
    rect(g, p.out, 0, 0, 14, 10); rect(g, p.b, 1, 1, 12, 8); rect(g, p.c, 1, 1, 12, 1); rect(g, p.a, 1, 7, 12, 2); rect(g, p.out, 1, 4, 12, 1);
    rect(g, p.band, 2, 1, 2, 8); rect(g, p.band, 10, 1, 2, 8); rect(g, p.bandL, 2, 1, 1, 8); rect(g, p.bandL, 10, 1, 1, 8); rect(g, p.lock, 6, 3, 2, 3);
  });

// ---------- scenen ----------
export const STAGE_W = 160, STAGE_H = 80;
const W = STAGE_W, H = STAGE_H, FLOOR = 60, CX = 80;
const ECHO = SHARD_ART.echo.col, LEVEL = '#8e96ff';

/** Det, scenen skal vide om skærmen lige nu: den valgte rarity, om der er en kiste af den, og hvad der sidder i de åbne slots. */
export interface StageView {
  sel: number;
  stock: number;
  /** Ét pr. åbent slot. `on` er, om der ligger en Shard i soklen (den sidder i slottet, og der er flere af den). */
  slots: { id: ShardId | null; on: boolean }[];
}
export type StageResult = { kind: 'one'; res: ChestOpening } | { kind: 'all'; list: ChestOpening[]; from: number };
export interface StageHooks {
  /** Et banner over kisten. Linje 1 er det store, linje 2 det lille under. */
  banner(line: 1 | 2, text: string, color: string, big?: boolean): void;
  /** Tælleren i hjørnet under Open All, fx "7/18". */
  count(text: string): void;
  /** Låget er sprunget: nu må tallene på skærmen følge med (Gold, Scrolls og Chest XP). Kaldes præcis én gang pr. åbning, også når der springes over. */
  pop(loot: ChestLoot): void;
  /** Åbningen er slut (eller sprunget over). */
  done(r: StageResult, skipped: boolean): void;
}

interface Part { x: number; y: number; vx: number; vy: number; t: number; life: number; col: string; s: number; g: number }
interface Fly { kind: 'coin' | 'cxp' | 'scroll' | 'gear' | 'star'; x: number; y: number; vx: number; vy: number; t: number; life: number }
interface Step { at: number; done?: boolean; given?: boolean; upgrade?: true; slam?: true; pop?: ChestLoot; i?: number; res?: ChestOpening }
interface Seg { t0: number; t1: number; ri: number; p: number }
interface Run {
  kind: 'one' | 'all'; t: number; end: number; steps: Step[]; segs: Seg[];
  res?: ChestOpening; list?: ChestOpening[]; from: number; n: number;
  /** De Shards, der blev brugt, og soklerne, som de stod, da åbningen startede. */
  used: ShardId[]; slots: (ShardId | null)[];
  showRi: number;
}

export interface ChestStage {
  /** Fremskriver animationen med dt sekunder (rigtig tid) og tegner scenen. */
  frame(dt: number): void;
  /** Starter åbningen af én kiste. `slots` er det, der sad i kistens slots. */
  open(res: ChestOpening, slots: (ShardId | null)[]): void;
  /** Starter Open All: en kaskade over alle kisterne i én rarity. */
  openAll(list: ChestOpening[], from: number, slots: (ShardId | null)[]): void;
  /** Springer resten af åbningen over. Alt er allerede givet, så det koster aldrig noget. */
  skip(): void;
  readonly busy: boolean;
  /** Om et tryk på Open skal ignoreres lige nu: lige efter et skift af rarity, og i de første øjeblikke af en Legendary eller Mythic. */
  guarded(): boolean;
  /** Låser Open i `seconds`, fx lige efter skærmen selv har skiftet rarity. */
  lock(seconds: number): void;
  /** Den næste rarity lander på scenen med et lille hop. */
  land(): void;
  /** Lukker låget med det samme (et skift af fane). */
  reset(): void;
  /** Et nyt Chest Level: en ring og et skær i levelets farve. */
  levelFx(): void;
  reduced: boolean;
}

export function createStage(cv: HTMLCanvasElement, view: () => StageView, hooks: StageHooks): ChestStage {
  const x = cv.getContext('2d')!;
  x.imageSmoothingEnabled = false;
  const R = (c: string, px: number, py: number, w: number, h: number): void => rect(x, c, px, py, w, h);
  const fx = { parts: [] as Part[], loot: [] as Fly[], shake: 0, flash: 0, glow: 0, glowCol: '#ffffff', glowDecay: 1.4, rays: 0, raysDecay: 1.3, raysLen: 80, ring: 0, ring2: 0, ringIn: 0, dark: 0 };
  const anim = { lid: 0, hop: 0, wob: 0, gems: 0, lock: 0, mini: 0, charge: 0, cri: 0, lastRi: 0, enter: false };
  let run: Run | null = null, clock = 0, lockUntil = 0;
  const stage = { reduced: false } as ChestStage;
  const art = (ri: number): RarityArt => RARITY_ART[ri]!;

  const dispRi = (): number => (run ? run.showRi : anim.lid > .02 ? anim.lastRi : view().sel);
  const ghost = (): boolean => !run && anim.lid <= .02 && !view().stock;

  function drawBack(time: number): void {
    // Hvælvingen: farvebånd, der falmer mod gulvet, og et gulv med fliser.
    ['#0d0920', '#120c2a', '#181033', '#1f1540', '#271b4d'].forEach((c, i) => R(c, 0, i * 10, W, 12));
    R('#271b4d', 0, 48, W, FLOOR - 48);
    for (const ax of [22, 80, 138]) { R('#1a1238', ax - 14, FLOOR - 44, 28, 44); R('#1a1238', ax - 11, FLOOR - 48, 22, 4); R('#1a1238', ax - 7, FLOOR - 51, 14, 3); R('#120c2a', ax - 9, FLOOR - 40, 18, 40); }
    R('#3a2c6a', 0, FLOOR, W, 1); R('#22183f', 0, FLOOR + 1, W, H - FLOOR - 1);
    for (let i = 0; i < 9; i++) R('#2c2052', i * 20 - 6, FLOOR + 6 + (i % 2) * 6, 12, 1);
    // Lyset bag kisten har kistens farve: svagt i hvile, og stærkt lige efter en åbning.
    const ri = dispRi(), gh = ghost();
    const a = (gh ? .18 : .3 + ri * .05) + .08 * Math.sin(time * 2) + fx.glow + anim.charge * .25;
    const col = fx.glow > .05 ? fx.glowCol : gh ? '#3a2c6a' : art(ri).col;
    for (let i = 3; i >= 1; i--) { x.globalAlpha = Math.min(.5, a * .16 * (4 - i)); R(col, CX - 14 * i, FLOOR - 16 - 9 * i, 28 * i, 9 * i + 10); }
    x.globalAlpha = 1;
    // De sjældne kister dæmper rummet, mens de lader op.
    if (fx.dark > 0) { x.globalAlpha = Math.min(.7, fx.dark); R('#05030c', 0, 0, W, H); x.globalAlpha = 1; }
  }
  function drawRays(time: number): void {
    if (fx.rays <= 0) return;
    x.globalAlpha = Math.min(1, fx.rays) * .5;
    for (let i = 0; i < 12; i++) {
      const a = time * 1.6 + (i * Math.PI) / 6;
      for (let d = 14; d < fx.raysLen; d += 3) R(fx.glowCol, CX + Math.cos(a) * d, FLOOR - 26 + Math.sin(a) * d * .7, i % 2 ? 2 : 1, i % 2 ? 2 : 1);
    }
    x.globalAlpha = 1;
  }
  function drawChest(time: number): void {
    const ri = dispRi(), gh = ghost(), p = gh ? GHOST : art(ri).pal, bw = 46, bh = 22;
    const float = ri === 4 && !gh && !stage.reduced ? 2 + Math.round(Math.sin(time * 2)) : 0;
    const lift0 = Math.round(anim.hop) + float;
    const ox = CX - bw / 2 + Math.round(anim.wob), oy = FLOOR - bh - lift0;
    x.globalAlpha = .45; R('#000000', CX - 24 + anim.wob * .3 + lift0, FLOOR, 48 - lift0 * 2, 2); x.globalAlpha = 1;

    // Brug High-Craft Pixel Art kisten for den aktuelle rarity (med åbnings-pop, glød og hit-flash).
    const img = hdChest(ri);
    if (img) {
      const chH = 42;
      const chW = Math.round(img.naturalWidth * (chH / img.naturalHeight));
      const popScale = 1 + anim.lid * 0.14;
      const dw = Math.round(chW * popScale);
      const dh = Math.round(chH * popScale);
      const dx = Math.round(CX - dw / 2 + anim.wob);
      const dy = Math.round(FLOOR - dh - lift0 - Math.round(anim.lid * 4) + 2);
      if (anim.lid > .05) {
        x.globalAlpha = Math.min(.9, .45 + fx.glow);
        R(fx.glowCol, dx + 6, dy + 2, dw - 12, Math.max(4, Math.round(dh * .35)));
        R('#ffffff', dx + 12, dy + 4, Math.max(4, dw - 24), 4);
        x.globalAlpha = 1;
      }
      const src = gh ? hdSolid(img, '#261c4a') : anim.lock > 0 ? hdSolid(img, '#ffffff') : img;
      x.drawImage(src, dx, dy, dw, dh);
      if (!gh && anim.charge > 0 && anim.cri >= 2 && anim.lid < .05) {
        const col = art(anim.cri).col;
        x.globalAlpha = Math.min(.75, anim.charge * .7);
        R(col, dx + 6, dy + Math.round(dh * .48), dw - 12, 2);
        x.globalAlpha = 1;
      }
      return;
    }

    const lidH = Math.round(12 - 5 * anim.lid), lift = Math.round(13 * anim.lid);
    // Åbningen: mørkt indre med lys i kistens farve.
    if (anim.lid > .05) {
      R(p.out, ox, oy - lift + lidH - 1, bw, lift + 2);
      R(p.in, ox + 2, oy - lift + lidH, bw - 4, lift);
      x.globalAlpha = Math.min(1, .35 + fx.glow); R(fx.glowCol, ox + 4, oy - 3, bw - 8, 3); R('#ffffff', ox + 10, oy - 2, bw - 20, 2); x.globalAlpha = 1;
    }
    // Kroppen.
    R(p.out, ox - 1, oy - 1, bw + 2, bh + 2);
    R(p.b, ox, oy, bw, bh); R(p.c, ox, oy, bw, 2); R(p.a, ox, oy + bh - 4, bw, 4);
    for (let i = 1; i < 4; i++) R(p.a, ox + i * 11 + 1, oy + 2, 1, bh - 6);
    for (const bx of [5, bw - 9]) { R(p.band, ox + bx, oy, 4, bh); R(p.bandL, ox + bx, oy, 1, bh); }
    // Låget: det løfter sig og bliver smallere, når kisten åbner.
    const ly = oy - lidH - lift;
    R(p.out, ox - 1, ly - 1, bw + 2, lidH + 2);
    R(p.b, ox, ly, bw, lidH); R(p.c, ox + 1, ly, bw - 2, 2); R(p.out, ox - 1, ly - 1, 2, 2); R(p.out, ox + bw - 1, ly - 1, 2, 2);
    R(p.a, ox, ly + lidH - 2, bw, 2);
    for (const bx of [5, bw - 9]) { R(p.band, ox + bx, ly, 4, lidH); R(p.bandL, ox + bx, ly, 1, lidH); }
    // Låsen. Den blinker hvidt, når Shards rammer den.
    const lk = anim.lock > 0 ? '#ffffff' : p.lock;
    R(p.out, CX - 4 + anim.wob, oy - 3, 8, 9); R(lk, CX - 3 + anim.wob, oy - 2, 6, 7); R(p.out, CX - 1 + anim.wob, oy + 1, 2, 3);
    if (gh) return;
    // Hver rarity har sit kendetegn.
    if (ri === 1) { for (const rx of [2, 14, 30, 42]) { R(p.bandL, ox + rx, oy + 4, 1, 1); R(p.bandL, ox + rx, oy + bh - 6, 1, 1); } if (time % 2.4 < .12) R('#ffffff', CX - 2 + anim.wob, oy - 1, 2, 2); }
    if (ri === 2 || ri === 3) { for (let i = 0; i < 3; i++) if ((Math.floor(time * 3) + i) % 4 === 0) R('#ffffff', ox + 8 + i * 15, ly + 2 + i, 1, 1); R(p.bandL, ox, oy + 9, bw, 1); }
    if (ri === 3) { R(p.bandL, ox, oy + bh - 1, bw, 1); R(p.band, ox, ly, 2, 2); R(p.band, ox + bw - 2, ly, 2, 2); R('#fff3b0', CX - 1 + anim.wob, ly + 3, 2, 2); R('#ffffff', CX - 1 + anim.wob, ly + 3, 1, 1); }
    if (ri === 4) {
      x.globalAlpha = .55 + .45 * Math.sin(time * 4 + anim.charge * 20);
      for (const [rx, ry] of [[13, 6], [14, 8], [13, 10], [15, 12], [31, 6], [30, 8], [32, 10], [31, 12], [22, 15], [24, 15]]) R(p.bandL, ox + rx!, oy + ry!, 1, 1);
      x.globalAlpha = 1;
    }
    // Lyset siver ud ved sprækken, mens en sjælden kiste lader op.
    if (anim.charge > 0 && anim.cri >= 2 && anim.lid < .05) {
      const col = art(anim.cri).col;
      x.globalAlpha = anim.charge; R(col, ox + 1, oy - 1, bw - 2, 1);
      if (anim.cri >= 3) {
        x.globalAlpha = anim.charge * .6; R('#ffffff', ox + 7, oy - 1, bw - 14, 1);
        for (let k = 0; k < 5; k++) { const len = Math.round(anim.charge * (5 + anim.cri * 3) * Math.random()); x.globalAlpha = anim.charge * .45; R(col, ox + 5 + k * 9 + Math.round(Math.random() * 2), oy - 1 - len, 1, len); }
      }
      x.globalAlpha = 1;
    }
  }
  function drawSockets(time: number): void {
    // Under en åbning står soklerne, som de stod, da den startede: de brugte Shards trækker ind i låsen.
    const slots = run ? run.slots.map(id => ({ id, on: !!id && run!.used.includes(id) })) : view().slots;
    const n = slots.length;
    slots.forEach((s, i) => {
      const sx = CX + (i - (n - 1) / 2) * 24;
      R('#120c26', sx - 6, FLOOR + 8, 12, 5); R('#3a2c6a', sx - 5, FLOOR + 7, 10, 2); R('#4a3a82', sx - 5, FLOOR + 7, 10, 1);
      if (!s.id || !s.on) return;
      const k = run ? anim.gems : 0, bob = Math.round(Math.sin(time * 3 + i));
      const gx = sx + (CX - sx) * k * k, gy = FLOOR + 1 + bob + (FLOOR - 22 - (FLOOR + 1)) * k;
      if (k < 1) {
        const sImg = hdShard(s.id);
        if (sImg) {
          const sh = 14, sw = Math.round(sImg.naturalWidth * (sh / sImg.naturalHeight));
          x.drawImage(sImg, Math.round(gx - sw / 2), Math.round(gy - sh / 2 - 2), sw, sh);
        } else {
          gem(x, s.id, gx, gy);
        }
      }
      if (k > 0 && k < 1 && Math.random() < .6) fx.parts.push({ x: gx, y: gy, vx: (Math.random() - .5) * 20, vy: -10 - Math.random() * 20, t: 0, life: .25, col: SHARD_ART[s.id].light, s: 1, g: 0 });
    });
  }
  /** Selve braget. Jo sjældnere kisten er, jo mere fylder det: gnister, stråler, ringe, glimt og rystelse. */
  function burst(ri: number, big = 1): void {
    const q = art(ri), n = Math.round(q.n * big * (stage.reduced ? 0 : 1));
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * Math.random(), v = 40 + Math.random() * (80 + ri * 24);
      fx.parts.push({ x: CX + (Math.random() - .5) * 20, y: FLOOR - 26, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 1.25, t: 0, life: .5 + Math.random() * (.5 + ri * .12), col: Math.random() < .35 ? '#ffffff' : q.col, s: Math.random() < .2 + ri * .06 ? 2 : 1, g: 190 });
    }
    fx.glow = ri === 0 ? .5 : 1; fx.glowCol = ri === 0 ? '#ffe9a8' : q.col; fx.glowDecay = [1.6, 1.4, 1.1, .8, .55][ri]!; fx.dark = 0;
    if (stage.reduced) return;
    if (ri >= 2) { fx.rays = [0, 0, .7, 1.25, 2.1][ri]! * big; fx.raysDecay = [0, 0, 1.4, 1, .75][ri]!; fx.raysLen = [0, 0, 46, 72, 96][ri]!; }
    if (ri >= 3) fx.ring = 1;
    if (ri === 4) fx.ring2 = 1.4;
    fx.flash = [0, 0, .3, .6, 1.3][ri]! * big; fx.shake = [0, 0, 0, .22, .5][ri]! * big;
  }
  function lootFly(r: ChestLoot, ri: number): void {
    if (stage.reduced) return;
    const add = (kind: Fly['kind'], n: number): void => { for (let i = 0; i < n; i++) fx.loot.push({ kind, x: CX + (Math.random() - .5) * 14, y: FLOOR - 24, vx: (Math.random() - .5) * (70 + ri * 14), vy: -80 - Math.random() * (60 + ri * 12), t: -i * .03, life: .9 + ri * .08 }); };
    add('coin', Math.min(16, 3 + ri * 2 + Math.round(Math.log10(r.gold + 1))));
    add('cxp', 2 + ri);
    if (r.scrolls) add('scroll', Math.min(8, r.scrolls));
    if (r.items) add('gear', Math.min(6, r.items));
    if (r.xp) add('star', 3 + ri);
  }
  function drawLoot(l: Fly): void {
    const px = l.x, py = l.y;
    if (l.kind === 'coin') { R('#b07a1a', px - 2, py - 2, 5, 5); R('#ffcf4a', px - 1, py - 2, 3, 5); R('#ffcf4a', px - 2, py - 1, 5, 3); R('#fff3b0', px - 1, py - 1, 1, 2); }
    else if (l.kind === 'scroll') { R('#b05a22', px - 3, py - 2, 7, 5); R('#ffe0c0', px - 2, py - 2, 5, 5); R('#ffa45c', px - 3, py - 2, 1, 5); R('#ffa45c', px + 3, py - 2, 1, 5); R('#b05a22', px - 1, py, 3, 1); }
    else if (l.kind === 'gear') { R('#6b7090', px, py - 4, 2, 6); R('#ffffff', px, py - 4, 1, 5); R('#ffcf4a', px - 2, py + 2, 6, 1); R('#7a4b2e', px, py + 3, 2, 2); }
    else if (l.kind === 'star') { R('#4fe0a8', px - 2, py, 5, 1); R('#4fe0a8', px, py - 2, 1, 5); R('#c8ffe8', px, py, 1, 1); R('#1f8a66', px - 1, py - 1, 1, 1); R('#1f8a66', px + 1, py + 1, 1, 1); }
    else { R('#4a4fb0', px - 1, py - 2, 3, 5); R('#8e96ff', px - 2, py - 1, 5, 3); R('#d6d9ff', px - 1, py - 1, 1, 1); }
  }

  const rarText = (ri: number): string => `${RARITIES[ri]!.name.toUpperCase()} ×${RARITIES[ri]!.mult}${ri >= 4 ? '!!' : ri >= 2 ? '!' : ''}`;

  function popNow(r: ChestLoot, i: number): void {
    const ri = run!.res!.rarity;
    anim.lid = 1; anim.lock = .1; anim.lastRi = ri; anim.charge = 0;
    burst(ri, i > 0 ? .8 : 1);
    if (i > 0) fx.flash *= .4;   // et Echo blinker i forvejen, når låget smækker
    lootFly(r, ri);
    if (i === 0 && ri >= 1) hooks.banner(1, rarText(ri), art(ri).col, ri >= 3);
    if (i > 0) hooks.banner(2, `ECHO ×${i + 1}!`, ECHO, ri >= 3);
    hooks.pop(r);
  }
  /** Afslutter åbningen. Det, der ikke er nået endnu, meldes med det samme, så tallene på skærmen altid ender rigtigt. */
  function finish(skip: boolean): void {
    const r = run;
    if (!r) return;
    if (r.kind === 'one') {
      for (const s of r.steps) if (s.pop && !s.given) { s.given = true; hooks.pop(s.pop); }
      anim.lastRi = r.res!.rarity;
      if (skip) { anim.lid = 0; fx.loot.length = 0; }
    } else {
      for (const s of r.steps) if (s.res && !s.given) { s.given = true; for (const p of s.res.pops) hooks.pop(p); }
      hooks.count('');
      anim.lid = 0;
    }
    anim.gems = 0; anim.wob = 0; anim.hop = 0; anim.charge = 0; fx.dark = 0;
    run = null;
    hooks.done(r.kind === 'one' ? { kind: 'one', res: r.res! } : { kind: 'all', list: r.list!, from: r.from }, skip);
  }

  function step(dt: number): void {
    clock += dt;
    const d = stage.reduced ? 99 : dt;
    if (run && run.kind === 'one') {
      const r = run, res = r.res!;
      r.t += dt;
      const seg = stage.reduced ? undefined : r.segs.find(s => r.t >= s.t0 && r.t < s.t1);
      if (seg) {
        // Optakten: kisten ryster, krystallerne trækker ind, og de sjældne dæmper rummet, trækker lys til sig og banker som et hjerte.
        const p = (r.t - seg.t0) / (seg.t1 - seg.t0), ri = seg.ri;
        anim.charge = p; anim.cri = ri;
        anim.wob = Math.sin(r.t * 70) * (.6 + ri * .45) * (.35 + p);
        anim.gems = Math.min(1, r.t / Math.min(.26, r.segs[0]!.t1 || .26));
        anim.hop = ri === 4 ? 3 * p + Math.sin(r.t * 9) * p : p > .8 ? (p - .8) * (12 + ri * 3) : 0;
        if (ri >= 3) {
          fx.dark = p * (ri === 4 ? .62 : .45);
          if (Math.random() < .35 + p * .6) {
            const a = -Math.PI * Math.random(), rad = 44 + Math.random() * 26, life = .32;
            fx.parts.push({ x: CX + Math.cos(a) * rad, y: FLOOR - 22 + Math.sin(a) * rad * .8, vx: (-Math.cos(a) * rad) / life, vy: (-Math.sin(a) * rad * .8) / life, t: 0, life, col: Math.random() < .3 ? '#ffffff' : art(ri).col, s: 1, g: 0 });
          }
        }
        if (ri === 4) for (const th of [.3, .52, .7, .84, .94]) if (seg.p < th && p >= th) { fx.shake = .1 + th * .12; fx.ringIn = 1; fx.glow = .5; fx.glowCol = art(4).col; fx.glowDecay = 2; }
        if (ri === 3) for (const th of [.5, .8]) if (seg.p < th && p >= th) { fx.shake = .08; fx.ringIn = 1; }
        seg.p = p;
      } else { anim.charge = 0; anim.wob = 0; anim.gems = 1; anim.hop = Math.max(0, anim.hop - dt * 30); }
      for (const s of r.steps) {
        if (s.done || r.t < s.at) continue;
        s.done = true;
        if (s.upgrade) {
          // Kisten rykker ét trin op, lige før låget springer.
          const to = res.rarity, c = art(to).col;
          r.showRi = to;
          fx.flash = .7; fx.ring = 1; fx.glow = 1; fx.glowCol = c; fx.glowDecay = 1.2; fx.shake = .15; anim.hop = 4;
          if (!stage.reduced) for (let i = 0; i < 34; i++) { const a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 70; fx.parts.push({ x: CX, y: FLOOR - 14, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: .4 + Math.random() * .3, col: Math.random() < .4 ? '#ffffff' : c, s: 1, g: 60 }); }
          hooks.banner(1, 'UPGRADE!', c, true);
          hooks.banner(2, `${RARITIES[res.from]!.name.toUpperCase()} → ${RARITIES[to]!.name.toUpperCase()}!`, '#ffffff', true);
        } else if (s.slam) { anim.lid = 0; fx.flash = .5; fx.glowCol = ECHO; anim.hop = 2; }
        else if (s.pop) { s.given = true; popNow(s.pop, s.i!); }
      }
      if (run === r && r.t >= r.end) finish(false);
    } else if (run) {
      const r = run;
      r.t += dt;
      anim.gems = Math.min(1, r.t / .18);
      for (const s of r.steps) {
        if (s.done || r.t < s.at || !s.res) continue;
        s.done = true; s.given = true;
        for (const p of s.res.pops) hooks.pop(p);
        const ri = s.res.rarity;
        r.showRi = ri; anim.lastRi = ri;
        anim.lid = 1; anim.mini = .06 + ri * .03; anim.hop = 2;
        burst(ri, ri >= 3 ? .7 : .45);
        if (ri > s.res.from) hooks.banner(1, 'UPGRADE!', art(ri).col);
        else if (ri >= 3) hooks.banner(1, rarText(ri), art(ri).col);
        if (s.res.pops.length > 1) hooks.banner(2, `ECHO ×${s.res.pops.length}!`, ECHO);
        hooks.count(`${s.i! + 1}/${r.n}`);
      }
      anim.mini -= dt;
      if (anim.mini <= 0 && r.t < r.end - .45) anim.lid = Math.max(0, anim.lid - dt * 14);
      anim.hop = Math.max(0, anim.hop - dt * 30);
      if (r.t >= r.end) finish(false);
    } else {
      if (anim.lid > 0) {
        anim.lid = Math.max(0, anim.lid - d * 2.2 * (anim.lid < .98 ? 3 : .6));
        // Den næste rarity lander med et lille hop, når låget er lukket.
        if (anim.lid <= .02 && anim.enter) { anim.enter = false; anim.hop = 4; }
      }
      anim.hop = Math.max(0, anim.hop - dt * 22);
      // I hvile: gløder stiger fra en Legendary kiste, og støv svæver om en Mythic.
      const ri = dispRi();
      if (ri >= 3 && !ghost() && !stage.reduced && anim.lid <= .02 && Math.random() < dt * (ri === 4 ? 9 : 6))
        fx.parts.push({ x: CX + (Math.random() - .5) * (ri === 4 ? 70 : 44), y: FLOOR - 4 - Math.random() * (ri === 4 ? 40 : 8), vx: (Math.random() - .5) * 6, vy: -8 - Math.random() * 14, t: 0, life: .9 + Math.random() * .6, col: Math.random() < .25 ? '#ffffff' : art(ri).col, s: 1, g: 0 });
    }
    anim.lock = Math.max(0, anim.lock - dt);
    fx.glow = Math.max(0, fx.glow - d * fx.glowDecay); fx.rays = Math.max(0, fx.rays - d * fx.raysDecay); fx.flash = Math.max(0, fx.flash - d * 4); fx.shake = Math.max(0, fx.shake - d);
    fx.ring = Math.max(0, fx.ring - d * 2); fx.ring2 = Math.max(0, fx.ring2 - d * 2); fx.ringIn = Math.max(0, fx.ringIn - d * 4);
    if (!run) fx.dark = Math.max(0, fx.dark - d * 3);
    for (const p of fx.parts) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    fx.parts = fx.parts.filter(p => p.t < p.life && p.y < H + 4);
    for (const l of fx.loot) { l.t += dt; if (l.t < 0) continue; l.vy += 210 * dt; l.x += l.vx * dt; l.y += l.vy * dt; }
    fx.loot = fx.loot.filter(l => l.t < l.life);
  }
  function ringAt(k: number, col: string, grow: boolean): void {
    const r = (grow ? 1 - k : k) * 56 + 6;
    x.globalAlpha = Math.min(1, grow ? k : 1 - k + .3);
    for (let a = 0; a < 40; a++) R(col, CX + Math.cos(a * .157) * r, FLOOR - 24 + Math.sin(a * .157) * r * .6, 2, 2);
    x.globalAlpha = 1;
  }
  function draw(): void {
    x.setTransform(1, 0, 0, 1, 0, 0);
    R('#0d0920', 0, 0, W, H);   // så en rystelse aldrig efterlader en stribe fra forrige billede i kanten
    if (fx.shake > 0) x.translate(Math.round((Math.random() - .5) * 5 * fx.shake * 3), Math.round((Math.random() - .5) * 4 * fx.shake * 3));
    drawBack(clock); drawRays(clock); drawChest(clock); drawSockets(clock);
    if (fx.ring > 0) ringAt(fx.ring, fx.glowCol, true);
    if (fx.ring2 > 0 && fx.ring2 <= 1) ringAt(fx.ring2, '#ffffff', true);
    if (fx.ringIn > 0) ringAt(fx.ringIn, fx.glowCol, false);
    for (const p of fx.parts) { x.globalAlpha = Math.max(0, 1 - p.t / p.life); R(p.col, p.x, p.y, p.s, p.s); }
    x.globalAlpha = 1;
    for (const l of fx.loot) if (l.t >= 0) { x.globalAlpha = Math.min(1, (l.life - l.t) * 4); drawLoot(l); }
    x.globalAlpha = 1;
    if (fx.flash > 0) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = Math.min(.9, fx.flash); R('#ffffff', 0, 0, W, H); x.globalAlpha = 1; }
  }

  stage.frame = dt => { step(Math.min(.05, dt)); draw(); };
  /**
   * Én kiste: optakten følger kistens rarity, så springer låget, og for hvert Echo smækker det i og springer igen.
   * Et Upgrade afbryder optakten med et glimt og en ny, kort optakt.
   */
  stage.open = (res, slots) => {
    const segs: Seg[] = [], steps: Step[] = [], up = res.rarity > res.from;
    let t = stage.reduced ? 0 : art(res.from).charge;
    segs.push({ t0: 0, t1: t, ri: res.from, p: 0 });
    if (up) {
      steps.push({ at: t, upgrade: true });
      const c = stage.reduced ? 0 : .42 + .09 * res.rarity;
      segs.push({ t0: t, t1: t + c, ri: res.rarity, p: 0 }); t += c;
    }
    const gap = .5 + res.rarity * .07;
    res.pops.forEach((pop, i) => {
      if (i > 0) steps.push({ at: t - .16, slam: true });
      steps.push({ at: t, pop, i });
      if (i < res.pops.length - 1) t += gap;
    });
    run = { kind: 'one', t: 0, segs, steps, end: t + (stage.reduced ? .05 : art(res.rarity).hold), res, from: res.from, n: 1, used: res.used, slots, showRi: res.from };
    anim.gems = 0; anim.lid = 0; anim.enter = false; fx.loot.length = 0;
  };
  /** Open All: alle kister i den valgte rarity i en kaskade. Sjældne kister får længere tid hver. */
  stage.openAll = (list, from, slots) => {
    const n = list.length;
    if (!n) return;
    const dt = stage.reduced ? 0 : Math.max([.045, .07, .13, .24, .38][from]!, Math.min([.16, .2, .3, .45, .6][from]!, 1.3 / n));
    const steps: Step[] = list.map((res, i) => ({ at: .18 + i * dt, res, i }));
    run = { kind: 'all', t: 0, segs: [], steps, end: .18 + n * dt + .45 + from * .12, list, from, n, used: [...new Set(list.flatMap(r => r.used))], slots, showRi: from };
    anim.gems = 0; anim.enter = false; fx.loot.length = 0;
  };
  stage.skip = () => finish(true);
  Object.defineProperty(stage, 'busy', { get: () => !!run });
  stage.guarded = () => clock < lockUntil || (!!run && run.kind === 'one' && run.res!.rarity >= 3 && run.t < .3);
  stage.lock = seconds => { lockUntil = clock + seconds; };
  stage.land = () => { if (anim.lid <= .02) anim.hop = 4; else anim.enter = true; };
  stage.reset = () => { anim.lid = 0; anim.enter = false; lockUntil = 0; };
  stage.levelFx = () => { fx.ring = 1; fx.glow = 1; fx.glowCol = LEVEL; fx.glowDecay = 1.2; };
  return stage;
}
