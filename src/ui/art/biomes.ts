// Biomes: baggrunden til banen i stilen "Blend, baseline" (se art/pixel-art-bud.html og CLAUDE.md).
// Reglerne:
// 1. Hver biome har én skyggefarve (sh). Alle konturer bruger den, aldrig sort.
// 2. Himlen er farvebånd fra kølig (øverst) til varm eller lys (ved horisonten).
// 3. Baggrunden er rene silhuetter, der går fra himlens farve mod skyggefarven, jo tættere de er på.
// 4. Kun jorden og figurerne har detaljer. Jorden har en lys kant.
// 5. Helten er kølig mint, og fjender er varme.
import { mk } from './pixels';

type Ctx = CanvasRenderingContext2D;

/** Banens interne højde i pixels. Den vises i dobbelt størrelse. */
export const LANE_H = 56;
/** Jordens overkant. Figurer står med fødderne her. */
export const G = 44;
/** Bredden på et lag. Lagene gentages vandret. */
export const LAYER_W = 240;
const TW = LAYER_W, H = LANE_H;

export type BiomeId = 'meadow' | 'forest' | 'caves';
export interface Layer { c: HTMLCanvasElement; /** Hvor hurtigt laget ruller i forhold til jorden (1). */ p: number }
export interface Scene {
  biome: BiomeId;
  sh: string;
  sky: HTMLCanvasElement;
  layers: Layer[];
  /** Svævende lyspunkter (ildfluer, støv). */
  motes: { col: string; n: number; seed: number } | null;
}

const ZONE_BIOME: Record<string, BiomeId> = { meadow: 'meadow', forest: 'forest', caves: 'caves' };
export const biomeOf = (zoneId: string): BiomeId => ZONE_BIOME[zoneId] ?? 'meadow';

const SHADOW: Record<BiomeId, string> = { meadow: '#2a1b3d', forest: '#1f1a3a', caves: '#120f2e' };
export const shadowOf = (zoneId: string): string => SHADOW[biomeOf(zoneId)];

// ---------- byggesten (tegnes én gang pr. lag) ----------
export const R = (i: number): number => { const s = Math.sin(i * 127.1 + 3.3) * 43758.5453; return s - Math.floor(s); };
function wr(x: Ctx, X: number, Y: number, w: number, h: number) {
  X = Math.round(X);
  x.fillRect(X, Y, w, h);
  if (X < 0) x.fillRect(X + TW, Y, w, h);
  if (X + w > TW) x.fillRect(X - TW, Y, w, h);
}
function hills(x: Ctx, col: string, base: number, amp: number, k: number, ph: number) {
  x.fillStyle = col;
  for (let i = 0; i < TW; i++) {
    const a = (i / TW) * Math.PI * 2;
    const y = Math.round(base - amp * (.5 + .5 * Math.sin(a * k + ph)) - amp * .4 * (.5 + .5 * Math.sin(a * (2 * k + 1) + ph * 1.7)));
    x.fillRect(i, y, 1, G - y);
  }
}
function pines(x: Ctx, col: string, sp: number, hmin: number, hvar: number, seed: number) {
  x.fillStyle = col;
  for (let i = 0; i < TW / sp; i++) {
    const cx = i * sp + (sp >> 1) + Math.round((R(i + seed + 40) - .5) * sp * .4), h = Math.round(hmin + R(i + seed) * hvar);
    for (let r = 0; r < h; r++) { const hw = 1 + Math.floor(r / 4) + (r % 4 > 1 ? 1 : 0); wr(x, cx - hw, G - h + r, hw * 2 + 1, 1); }
    wr(x, cx, G - h - 1, 1, 1);
  }
}
function spikes(x: Ctx, col: string, sp: number, hmin: number, hvar: number, seed: number, down: boolean, slope: number) {
  x.fillStyle = col;
  for (let i = 0; i < TW / sp; i++) {
    const cx = i * sp + (sp >> 1) + Math.round((R(i + seed + 40) - .5) * sp * .5), h = Math.round(hmin + R(i + seed) * hvar);
    for (let r = 0; r < h; r++) { const hw = Math.floor((h - r) / slope); wr(x, cx - hw, down ? r : G - 1 - r, hw * 2 + 1, 1); }
  }
}
function trunks(x: Ctx, col: string, edge: string, sp: number, seed: number) {
  for (let i = 0; i < TW / sp; i++) {
    const cx = i * sp + 10 + Math.round(R(i + seed) * sp * .4), w = 5 + Math.round(R(i + seed + 7) * 2);
    x.fillStyle = edge; wr(x, cx, 0, w, G);
    x.fillStyle = col; wr(x, cx + 1, 0, w - 2, G);
  }
}
function bushes(x: Ctx, col: string, sp: number, seed: number, rmin: number, rvar: number) {
  x.fillStyle = col;
  for (let i = 0; i < TW / sp; i++) {
    const cx = i * sp + 12 + Math.round(R(i + seed) * sp * .5), r = Math.round(rmin + R(i + seed + 3) * rvar);
    for (let dy = 0; dy <= r; dy++) { const hw = Math.round(Math.sqrt(r * r - dy * dy)); wr(x, cx - hw, G - 1 - dy, hw * 2 + 1, 1); }
  }
}
function disc(x: Ctx, col: string, cx: number, cy: number, r: number) {
  x.fillStyle = col;
  for (let dy = -r; dy <= r; dy++) { const hw = Math.round(Math.sqrt(r * r - dy * dy)); x.fillRect(cx - hw, cy + dy, hw * 2 + 1, 1); }
}
function clouds(x: Ctx, col: string, sp: number, seed: number) {
  x.fillStyle = col;
  for (let i = 0; i < TW / sp; i++) {
    const cx = i * sp + 8 + Math.round(R(i + seed) * sp * .4), cy = 5 + Math.round(R(i + seed + 9) * 8);
    wr(x, cx + 3, cy, 7, 1); wr(x, cx + 1, cy + 1, 12, 1); wr(x, cx, cy + 2, 15, 1); wr(x, cx + 2, cy + 3, 10, 1);
  }
}
function tufts(x: Ctx, col: string, sp: number, seed: number) {
  x.fillStyle = col;
  for (let i = 0; i < TW / sp; i++) { const cx = i * sp + Math.round(R(i + seed) * sp * .7); wr(x, cx, G - 2, 1, 2); wr(x, cx + 2, G - 3, 1, 3); wr(x, cx + 4, G - 1, 1, 1); }
}
/** Jord med en lys kant øverst, som om lyset rammer den. */
function ground(x: Ctx, lit: string, top: string, dirt: string, speck: string, seed: number) {
  x.fillStyle = lit; x.fillRect(0, G, TW, 1);
  x.fillStyle = top; x.fillRect(0, G + 1, TW, 2);
  x.fillStyle = dirt; x.fillRect(0, G + 3, TW, H - G - 3);
  x.fillStyle = speck;
  for (let i = 0; i < 40; i++) x.fillRect(Math.floor(R(i + seed) * (TW - 2)), G + 4 + Math.floor(R(i + seed + 50) * (H - G - 5)), 2, 1);
}
function crystals(x: Ctx, col: string, hi: string, sp: number, seed: number) {
  for (let i = 0; i < TW / sp; i++) {
    const cx = i * sp + 20 + Math.round(R(i + seed) * sp * .4), h = 8 + Math.round(R(i + seed + 2) * 5);
    x.fillStyle = col;
    for (let r = 0; r < h; r++) { const hw = Math.min(r, h - 1 - r, 2); wr(x, cx - hw, G - 1 - r, hw * 2 + 1, 1); }
    x.fillStyle = hi; wr(x, cx - 1, G - h + 2, 1, h - 5);
  }
}
function mushrooms(x: Ctx, cap: string, stem: string, sp: number, seed: number) {
  for (let i = 0; i < TW / sp; i++) {
    const cx = i * sp + 6 + Math.round(R(i + seed) * sp * .6);
    x.fillStyle = stem; wr(x, cx + 1, G - 2, 1, 2);
    x.fillStyle = cap; wr(x, cx, G - 4, 3, 1); wr(x, cx - 1, G - 3, 5, 1);
  }
}
/** Himmel i farvebånd med en rastret overgang mellem båndene. */
function bands(x: Ctx, W: number, cols: string[], ys: number[]) {
  for (let i = 0; i < cols.length; i++) {
    const y0 = ys[i]!, y1 = ys[i + 1] ?? G;
    x.fillStyle = cols[i]!; x.fillRect(0, y0, W, y1 - y0);
    if (i > 0) {
      for (let px = 0; px < W; px += 2) x.fillRect(px, y0 - 1, 1, 1);
      x.fillStyle = cols[i - 1]!;
      for (let px = 1; px < W; px += 2) x.fillRect(px, y0, 1, 1);
    }
  }
}
function layer(p: number, fn: (x: Ctx) => void): Layer {
  const L = mk(TW, H);
  fn(L.x);
  return { c: L.c, p };
}

// ---------- de tre biomes i World 1 ----------
function build(biome: BiomeId, W: number): Scene {
  const sky = mk(W, H), L: Layer[] = [];
  let motes: Scene['motes'] = null;

  if (biome === 'meadow') {
    // Sen eftermiddag: blå himmel, der bliver lilla og fersken mod horisonten.
    bands(sky.x, W, ['#4a78b8', '#7c8fcf', '#c59ac9', '#f2b59a', '#ffd89a'], [0, 9, 18, 26, 33]);
    disc(sky.x, '#fff3c4', Math.round(W * .62), 30, 8);
    L.push(layer(.06, x => clouds(x, '#f6dbe0', 80, 1)));
    L.push(layer(.15, x => hills(x, '#8a86c4', 38, 10, 2, 0)));
    L.push(layer(.4, x => hills(x, '#4f8f80', 42, 6, 3, 1)));
    L.push(layer(.7, x => bushes(x, '#2f6b5a', 60, 2, 4, 3)));
    L.push(layer(1, x => { ground(x, '#b7dc72', '#5aa35e', '#4a3350', '#35233c', 1); tufts(x, '#3f8a5f', 14, 3); }));
  } else if (biome === 'forest') {
    // Dyb skov: petroleum øverst og en varm, gullig dis mellem stammerne.
    bands(sky.x, W, ['#2f6f7a', '#4f9a8f', '#8fc4a0', '#d6e2a0', '#f6e7a6'], [0, 9, 18, 26, 33]);
    L.push(layer(.15, x => pines(x, '#6fa89c', 20, 14, 14, 1)));
    L.push(layer(.35, x => pines(x, '#3f7f78', 30, 20, 14, 5)));
    L.push(layer(.55, x => pines(x, '#255a5c', 40, 26, 12, 8)));
    L.push(layer(.8, x => trunks(x, '#3a2a45', '#2a1b3d', 80, 2)));
    L.push(layer(1, x => { ground(x, '#c9e07a', '#4f9a5f', '#33304f', '#262040', 2); tufts(x, '#2f7a5a', 18, 3); mushrooms(x, '#ff7a5a', '#ffe9c9', 48, 4); }));
    motes = { col: '#fff3a0', n: 6, seed: 1 };
  } else {
    // Huler: indigo loft og et violet skær nede ved gulvet, med isblå krystaller som kontrast.
    bands(sky.x, W, ['#1f1d4a', '#2f2a6a', '#4a3a8f', '#6f4fa8', '#9a6fc0'], [0, 10, 20, 29, 36]);
    L.push(layer(.15, x => { spikes(x, '#191648', 20, 10, 16, 1, true, 3); spikes(x, '#5a44a0', 24, 4, 8, 9, false, 2); }));
    L.push(layer(.4, x => { spikes(x, '#100e30', 34, 6, 12, 7, true, 3); spikes(x, '#2a2466', 40, 6, 10, 3, false, 2); }));
    L.push(layer(.7, x => crystals(x, '#5fe3ff', '#ffffff', 80, 2)));
    L.push(layer(1, x => ground(x, '#8f7fe0', '#4a4390', '#221f52', '#191640', 3)));
    motes = { col: '#a9f2ff', n: 6, seed: 3 };
  }
  return { biome, sh: SHADOW[biome], sky: sky.c, layers: L, motes };
}

const cache = new Map<string, Scene>();
/** Scenen for en zone i en given bredde (interne pixels). Bygges første gang og gemmes. */
export function getScene(zoneId: string, W: number): Scene {
  const biome = biomeOf(zoneId), key = biome + ':' + W;
  let sc = cache.get(key);
  if (!sc) {
    if (cache.size > 12) cache.clear();
    sc = build(biome, W);
    cache.set(key, sc);
  }
  return sc;
}
