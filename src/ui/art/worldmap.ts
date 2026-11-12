// Overworld-kortet i Zones: World 1 som en ø set oppefra, tegnet fra bunden i koden som pixel art.
// Zonerne er egne af øen (eng, skov og bjerge med huler), en sti forbinder dem, og bosserne står på stien mellem to zoner.
// Blend-reglerne gælder også her: én skyggefarve pr. biome til alle konturer (aldrig sort), og figurerne er spillets egne sprites.
// Landskabet tegnes én gang. Mobs, bosser og tågen over låste zoner lægges ovenpå, hver gang fremskridtet ændrer sig.
import { ZONES, WORLDS } from '../../core/index';
import { shadowOf } from './biomes';
import { enemyArt } from './sprites';

/** Kortets størrelse i interne pixels. Det vises skaleret op uden udjævning. */
export const MAP_W = 300, MAP_H = 380, MAP_SCALE = 2;

type P = readonly [number, number];
export interface ZoneSpot {
  /** Egnens midte. Bestemmer, hvilke pixels der hører til zonen. */
  center: P;
  /** Midten af zonens mærke (navn, level og drops). */
  label: P;
  /** Hvor zonens mobs står (figurens midte ved fødderne), i samme rækkefølge som i zonen. */
  mobs: readonly P[];
  /** Hvor zonens boss står på stien ud af zonen. */
  boss: P;
  /** Hvor en helt, der farmer i zonen, står. */
  hero: P;
}

/** Pladserne på kortet. Zoner, der ikke står her, tegnes ikke (World 2 får sit eget kort). */
export const SPOTS: Record<string, ZoneSpot> = {
  meadow: { center: [104, 300], label: [70, 262], mobs: [[52, 318], [100, 340], [138, 316]], boss: [160, 262], hero: [106, 304] },
  forest: { center: [212, 208], label: [236, 168], mobs: [[238, 232], [256, 198], [232, 270]], boss: [168, 146], hero: [206, 240] },
  caves: { center: [98, 118], label: [70, 76], mobs: [[60, 132], [96, 158], [138, 108]], boss: [176, 74], hero: [112, 128] },
};
/** The Warden står ved porten i nordøst. */
export const WARDEN_SPOT = { center: [218, 58] as P, boss: [220, 54] as P, label: [226, 22] as P };

const ZONE_IDS = Object.keys(SPOTS);
const CENTERS: P[] = [...ZONE_IDS.map(id => SPOTS[id]!.center), WARDEN_SPOT.center];
/** Zonen som nummer på kortet: 0 til 2 er zonerne, 3 er The Wardens egn, og 9 er hav. */
const SEA = 9, WARDEN = 3;

// ---------- farver ----------
const GROUND = [
  ['#a6d870', '#8ecb66', '#76ba5e'],   // Meadow
  ['#4b9a62', '#408a5b', '#367a54'],   // Forest
  ['#7466bd', '#6557ab', '#564a98'],   // Caves
  ['#5a4d96', '#4d4186', '#413776'],   // The Wardens egn
] as const;
const SH = { meadow: shadowOf('meadow'), forest: shadowOf('forest'), caves: shadowOf('caves') };
const TREE_PAL = { o: SH.forest, l: '#6fc07a', m: '#3f8f66', d: '#2c6f58', b: '#6b4a3a' };
const ROCK_PAL = { o: SH.caves, l: '#b3a6ee', m: '#8f7fe0', d: '#4a4390', k: '#1a1640', w: '#ece8ff' };
const CRYSTAL_PAL = { o: SH.caves, c: '#d6f7ff', a: '#6fd8ff' };
const BUSH_PAL = { o: SH.meadow, l: '#c9e88a', m: '#76ba5e', d: '#4f9a5a' };
const HUT_PAL = { o: SH.meadow, r: '#ff9a7a', w: '#f6ecd0', k: '#6b4a3a' };
const GATE_PAL = { o: SH.caves, m: '#9a8bd6', d: '#5f52a0', k: '#141030', r: '#ff7f5f' };
const FLAG_PAL = { o: SH.caves, r: '#4fe0a8' };

// ---------- figurer (tekstgitre) ----------
const TREE = ['...o...', '..olo..', '..omo..', '.olmdo.', '.ommdo.', 'olmmddo', 'ommmddo', '..obo..', '..obo..'];
const ROCK = ['..ooo..', '.olmmo.', 'olmmddo', 'ommdddo', '.ooooo.'];
const MOUNT = ['......o......', '.....olo.....', '....ollmo....', '...olmmmdo...', '..olmmmdddo..', '.olmmkkkdddo.', 'olmmmkkkddddo', 'ommmmkkkddddo', '.ooooooooooo.'];
const PEAK = ['......o......', '.....owo.....', '....owwmo....', '...olmmmdo...', '..olmmmdddo..', '.olmmmmdddddo', 'olmmmmmdddddo', '.ooooooooooo.'];
const CRYSTAL = ['.o.', 'oco', 'oco', 'oao', '.o.'];
const BUSH = ['.oooo.', 'ollmmo', 'ommmdo', '.oooo.'];
const HUT = ['....oo....', '...orro...', '..orrrro..', '.orrrrrro.', 'oooooooooo', '.owwwwwwo.', '.owwkkwwo.', '.owwkkwwo.', '.oooooooo.'];
const GATE = [
  'ooooooooooooooooooooooo', 'ommmmmmmmmrrrmmmmmmmmmo', 'ommmmmmmmmrrrmmmmmmmmmo', 'oddddddddorrroddddddddo', 'ooooooooo.rrr.ooooooooo',
  '.ommmo....r.r....ommmo.', '.ommmo...........ommmo.', '.ommdo...kkkkk...ommdo.', '.ommdo..kkkkkkk..ommdo.', '.ommdo..kkkkkkk..ommdo.',
  '.ommdo..kkkkkkk..ommdo.', '.ommdo..kkkkkkk..ommdo.', '.ooooo..kkkkkkk..ooooo.',
];
/** Et lille flag, hvor en boss er slået. */
const FLAG = ['oo...', 'orrro', 'orrro', 'orro.', 'o....', 'o....', 'o....'];

// ---------- hjælpere ----------
type Ctx = CanvasRenderingContext2D;
const hash = (x: number, y: number): number => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x: number, y: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/** Tilfældighed med seed, så kortet er det samme hver gang. */
function rng(seed: number): () => number {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hex = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const tone = (pal: readonly string[], n: number, s: number): string => { const t = n + (s - 0.5) * 0.3; return pal[t > 0.63 ? 0 : t < 0.37 ? 2 : 1]!; };

/** En blød kurve gennem punkterne (Catmull-Rom) som en tæt række af punkter. */
function spline(pts: readonly P[], step = 0.02): [number, number][] {
  const out: [number, number][] = [];
  const at = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))]!;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let t = 0; t < 1; t += step) {
      const t2 = t * t, t3 = t2 * t;
      const f = (k: 0 | 1) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  const last = at(pts.length - 1);
  out.push([last[0], last[1]]);
  return out;
}

/** Tegner en figur fra et tekstgitter. '.' er gennemsigtig. */
function spr(c: Ctx, rows: readonly string[], pal: Record<string, string>, x: number, y: number): void {
  for (let j = 0; j < rows.length; j++) {
    const row = rows[j]!;
    for (let i = 0; i < row.length; i++) {
      const k = row[i]!;
      if (k === '.') continue;
      c.fillStyle = pal[k] ?? '#ff00ff';
      c.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1);
    }
  }
}

function mk(): { c: HTMLCanvasElement; x: Ctx } {
  const c = document.createElement('canvas');
  c.width = MAP_W;
  c.height = MAP_H;
  return { c, x: c.getContext('2d')! };
}

// ---------- landskabet (tegnes én gang) ----------
interface Base { canvas: HTMLCanvasElement; zmap: Uint8Array }
let base: Base | null = null;

/** Hvor langt inde på land et punkt er. Under 0 er hav. */
function land(x: number, y: number): number {
  const dx = (x - 150) / 134, dy = (y - 192) / 174, a = Math.atan2(dy, dx);
  return 1 + 0.09 * Math.sin(3 * a + 0.6) + 0.06 * Math.sin(5 * a + 2) + 0.14 * (vnoise(x / 24, y / 24) - 0.5) - Math.hypot(dx, dy);
}
/** Egnen, et punkt på land hører til: den nærmeste midte, med en ujævn grænse. */
function region(x: number, y: number): number {
  let best = 0, bd = Infinity;
  for (let i = 0; i < CENTERS.length; i++) {
    const c = CENTERS[i]!;
    const d = Math.hypot(x - c[0], y - c[1]) - 22 * vnoise(x / 19 + i * 7, y / 19) + (i === WARDEN ? 60 : 0);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

const PATH: readonly P[] = [[70, 344], [98, 310], [132, 282], [160, 270], [192, 256], [208, 226], [190, 180], [166, 152], [124, 132], [132, 98], [174, 80], [206, 70], [218, 54]];
const RIVER: readonly P[] = [[126, 158], [150, 190], [140, 228], [160, 264], [152, 314], [170, 376]];

function buildBase(): Base {
  const { c: canvas, x: c } = mk();
  const W = MAP_W, H = MAP_H;
  const river = spline(RIVER, 0.01), wet = new Uint8Array(W * H);
  for (const [x, y] of river) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
    const X = Math.round(x) + i, Y = Math.round(y) + j;
    if (i * i + j * j <= 4 && X >= 0 && X < W && Y >= 0 && Y < H) wet[Y * W + X] = 1;
  }

  const zmap = new Uint8Array(W * H), img = c.createImageData(W, H), d = img.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const l = land(x, y), s = hash(x, y);
    let col: string;
    if (l < 0) {
      col = l > -0.035 ? '#6aa6de' : l > -0.12 ? '#3f73bd' : '#2f5aa3';
      if (hash(x >> 2, y) > 0.972) col = '#9ccbf0';
      zmap[y * W + x] = SEA;
    } else {
      const z = region(x, y);
      zmap[y * W + x] = z;
      col = l < 0.022 ? '#ecd9a0' : tone(GROUND[z]!, vnoise(x / 9, y / 9), s);
      if (wet[y * W + x] && l > 0.01) col = s > 0.9 ? '#a8e0ff' : '#5bb6e6';
    }
    const k = hex(col), i = (y * W + x) * 4;
    d[i] = k[0]; d[i + 1] = k[1]; d[i + 2] = k[2]; d[i + 3] = 255;
  }
  c.putImageData(img, 0, 0);

  // Maske over steder, hvor der ikke må stå træer og klipper: stien, floden og pladserne til figurer og mærker.
  const mask = new Uint8Array(W * H);
  const block = (x: number, y: number, rx: number, ry = rx) => {
    for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) {
      const X = Math.round(x) + i, Y = Math.round(y) + j;
      if (X >= 0 && X < W && Y >= 0 && Y < H) mask[Y * W + X] = 1;
    }
  };
  for (const [x, y] of river) block(x, y, 5);
  const path = spline(PATH);
  for (const [x, y] of path) block(x, y, 8);
  for (const id of ZONE_IDS) {
    const s = SPOTS[id]!;
    for (const m of s.mobs) block(m[0], m[1] - 6, 11, 10);
    block(s.boss[0], s.boss[1] - 8, 15, 14);
    block(s.hero[0], s.hero[1] - 6, 10, 9);
    block(s.label[0], s.label[1], 32, 15);
  }
  block(WARDEN_SPOT.boss[0], WARDEN_SPOT.boss[1] - 8, 16, 16);

  for (const [col, r] of [['#a88b55', 2.6], ['#d9c184', 1.7], ['#ecd9a0', 0.9]] as const) {
    c.fillStyle = col;
    for (const [x, y] of path) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j <= r * r) c.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1);
  }
  // Broen over floden, hvor stien krydser den.
  c.fillStyle = '#6b4a30'; c.fillRect(153, 265, 13, 11);
  c.fillStyle = '#b07f52'; for (let x = 154; x < 165; x += 2) c.fillRect(x, 266, 1, 9);

  const R = rng(21);
  const free = (x: number, y: number) => { const X = Math.round(x), Y = Math.round(y); return X >= 0 && X < W && Y >= 0 && Y < H && !mask[Y * W + X]; };
  const things: [number, number, readonly string[], Record<string, string>][] = [];
  for (let i = 0; i < 1700; i++) {
    const x = 4 + R() * (W - 18), y = 4 + R() * (H - 16), fx = x + 3, fy = y + 7;
    const z = zmap[Math.round(fy) * W + Math.round(fx)]!;
    if (z === SEA || land(fx, fy) < 0.05 || !free(fx, fy)) continue;
    if (z === 0) {
      c.fillStyle = R() < 0.3 ? ['#ffe27a', '#ff9fb0', '#ffffff'][i % 3]! : '#4f9a5a';
      c.fillRect(x | 0, y | 0, 1, 1);
      if (R() < 0.05) things.push([x, y, BUSH, BUSH_PAL]);
    } else if (z === 1) {
      if (R() < 0.45) things.push([x, y, TREE, TREE_PAL]);
    } else if (R() < 0.24 && free(x + 10, fy)) {
      const k = R();
      things.push([x, y, k < 0.3 ? PEAK : k < 0.6 ? MOUNT : k < 0.8 ? ROCK : CRYSTAL, k < 0.8 ? ROCK_PAL : CRYSTAL_PAL]);
    }
  }
  things.push([28, 300, HUT, HUT_PAL]);
  things.sort((a, b) => a[1] - b[1]).forEach(([x, y, rows, pal]) => spr(c, rows, pal, x, y));
  spr(c, GATE, GATE_PAL, WARDEN_SPOT.boss[0] - 11, WARDEN_SPOT.boss[1] - 30);
  return { canvas, zmap };
}

// ---------- kortet med figurer og tåge ----------
export interface WorldMap {
  canvas: HTMLCanvasElement;
  /** Zonens id for et punkt på kortet (interne pixels), 'warden' for The Wardens egn, eller null for hav. */
  zoneAt(x: number, y: number): string | null;
}

const cache = new Map<string, WorldMap>();
const zoneAt = (zmap: Uint8Array) => (x: number, y: number): string | null => {
  const X = Math.round(x), Y = Math.round(y);
  if (X < 0 || X >= MAP_W || Y < 0 || Y >= MAP_H) return null;
  const z = zmap[Y * MAP_W + X]!;
  return z === SEA ? null : z === WARDEN ? 'warden' : ZONE_IDS[z] ?? null;
};

/** En figur stående med fødderne på (x, y) og en blød skygge under sig. */
function stand(c: Ctx, id: string, x: number, y: number): void {
  const a = enemyArt(id), s = a.size;
  c.fillStyle = 'rgba(18,15,46,.32)';
  c.fillRect(Math.round(x - s * 0.3), Math.round(y - 1), Math.round(s * 0.6), 2);
  c.drawImage(a.frames[0]!, Math.round(x - s / 2), Math.round(y - s + 1 - a.lift));
}

/**
 * Kortet, som det ser ud nu. `open` er de åbne zoners id'er, og `defeated` de slåede bossers id'er.
 * Mobs står i de åbne zoner, den næste boss står på stien ud af sin zone, og låste egne ligger i tåge.
 */
export function worldMap(open: readonly string[], defeated: readonly string[]): WorldMap {
  const key = open.join(',') + '|' + defeated.join(',');
  const hit = cache.get(key);
  if (hit) return hit;
  base ??= buildBase();
  const { c: canvas, x: c } = mk();
  c.drawImage(base.canvas, 0, 0);

  const isOpen = (i: number) => (i === WARDEN ? ZONE_IDS.every(id => open.includes(id)) : open.includes(ZONE_IDS[i]!));
  // Tåge over de egne, der ikke er åbne endnu.
  const zmap = base.zmap, img = c.getImageData(0, 0, MAP_W, MAP_H), d = img.data, fog = hex('#150f2a'), mist = hex('#241b46');
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    const z = zmap[y * MAP_W + x]!;
    if (z === SEA || isOpen(z)) continue;
    const m = vnoise(x / 16, y / 7) > 0.62 && hash(x >> 1, y >> 1) > 0.45 ? mist : fog, i = (y * MAP_W + x) * 4, k = 0.84;
    d[i] = d[i]! * (1 - k) + m[0] * k; d[i + 1] = d[i + 1]! * (1 - k) + m[1] * k; d[i + 2] = d[i + 2]! * (1 - k) + m[2] * k;
  }
  c.putImageData(img, 0, 0);

  // Figurerne tegnes efter tågen, så en boss på grænsen til en låst egn står tydeligt.
  for (const z of ZONES) {
    const s = SPOTS[z.id];
    if (!s || !open.includes(z.id)) continue;
    z.mobs.forEach((m, i) => { const p = s.mobs[i]; if (p) stand(c, m.id, p[0], p[1]); });
    if (defeated.includes(z.boss.id)) spr(c, FLAG, FLAG_PAL, s.boss[0] - 2, s.boss[1] - 7);
    else stand(c, z.boss.id, s.boss[0], s.boss[1]);
  }
  const warden = WORLDS[0]!.warden;
  if (isOpen(WARDEN) && !defeated.includes(warden.id)) stand(c, warden.id, WARDEN_SPOT.boss[0], WARDEN_SPOT.boss[1] + 8);

  const map: WorldMap = { canvas, zoneAt: zoneAt(zmap) };
  cache.set(key, map);
  return map;
}
