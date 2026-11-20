// Fire bud på World 1's mount, tegnet som pixel art i spillets stil ("Blend, baseline").
// Hvert bud vises vildt (den sjældne mob, vender mod venstre), med helten på (vender mod højre) og i banen:
// "Kamp" viser Charge og almindelige slag, og "Fangst" viser mødet med det vilde mount.
// Mountet er hverken mint (helten) eller varmt (fjender). Når helten rider det, får det et mint sadeldække.
import { G, LANE_H, LAYER_W, R, getScene } from '../../src/ui/art/biomes';
import { mk, raster, rasterFlat, type Pal } from '../../src/ui/art/pixels';
import { enemyArt, heroArt } from '../../src/ui/art/sprites';

interface MountDef {
  id: string;
  name: string;
  note: string;
  /** To frames, tegnet mod højre. */
  frames: string[][];
  pal: Pal;
  /** Rækken, hvor ryggen er. Heltens bælte ligger her. */
  back: number;
  /** Hvor heltens gitter starter vandret. */
  seat: number;
  /** Farver til gnister. */
  colors: [string, string];
}

const STAG_TOP = [
  '.............d.d...d.d..',
  '.............d.d...d.d..',
  '.............ddd...ddd..',
  '..............d.....d...',
  '..............dd...dd...',
  '...............d...d....',
  '..............oo.oooo...',
  '..............obobbbbo..',
  '...............oobbebbo.',
  '................obbbbcco',
  '...............oabbbbooo',
  '..oooooooooooooabbboo...',
  '.ocobbbbbbbbbbbbbbbo....',
  '.ooobbbbbbbbbbbbbbo.....',
  '...obbbbbbbbbbbbbbo.....',
  '...oabbbbbbbbbbbcco.....',
  '...oaabbbccccbbbco......',
  '...oaoaooooooobobo......',
];
const RAM_TOP = [
  '........................',
  '...ooo..ooo..ooo........',
  '..obbboobbboobbbooooo...',
  '.obbbbbbcbbbbbbodddddoo.',
  'obbcbbbbbbbbcbbodfffdggo',
  'obbbbbbbbbbbbbbodfdfdggo',
  'obbbbbcbbbbbbbbodffddego',
  'obbbbbbbbbbcbbboodddoggo',
  'obcbbbbbbbbbbbbbboooggco',
  'obbbbbbbbbbbbbbbbbaogggo',
  'oabbbbbbcbbbbbbbbao.ooo.',
  '.oaabbbbbbbbbbbaao......',
  '..ooaaaaaaaaaaaoo.......',
];
const STRIDER_TOP = [
  '.................f.f....',
  '................ffoooo..',
  '...............ffobbbbo.',
  '.................obbebdd',
  '.................obbbddd',
  '..................obboo.',
  '..................obbo..',
  '..................obbo..',
  '.................oabbo..',
  '.foooooooooooooooabbo...',
  'ffobbbbbbbbbbbbbbbbbo...',
  'offcbbbbbbbbbbbbbbbbo...',
  'offabbbbcccccbbbbbbo....',
  '.ooaabbbbbbbccbbbbo.....',
  '...oaaabbbbbbbbbao......',
  '....oooaaaaaaaooo.......',
];
const BEETLE_TOP = [
  '.....ooooooo.........oo.',
  '...oobbcccbboo......ohdo',
  '..obbccbbbbbbbo.....ohdo',
  '.obbcbbbbbbbbbboo..ohdo.',
  '.obbbbbbbbbbbbbobbohdo..',
  'obbbbbbbbbbbbbbabbbohho.',
  'obbbbbbbbbbbbbbabbbogggo',
  'obbbbbbbbbbbbbbabbbogego',
  'oaabbbbbbbbbbbaabbaogggo',
  '.ooaaaaaaaaaaaoooooo.oo.',
];

const MOUNTS: MountDef[] = [
  {
    id: 'stag', name: 'Stag', note: 'Slank og hurtig. Geviret gør Charge let at læse, og den lyse krop står tydeligt mod alle tre biomes.',
    frames: [
      [...STAG_TOP, '...oaoao.....obobo......', '...oaoao.....obobo......', '...ohoho.....ohoho......', '...ooooo.....ooooo......'],
      [...STAG_TOP, '..oaooao....oboobo......', '.oao..oao..obo...obo....', '.oho..oho..oho...oho....', '.ooo..ooo..ooo...ooo....'],
    ],
    pal: { a: '#a8957a', b: '#d9c8a8', c: '#f6ecd6', e: '#2a1b3d', d: '#ffd24a', h: '#5a4a52' },
    back: 11, seat: 0, colors: ['#f6ecd6', '#ffd24a'],
  },
  {
    id: 'ram', name: 'Ram', note: 'Lav og tung. Hele figuren ligner et stød, og de krøllede horn er våbnet. Kølig blå uld, så den ikke ligner en fjende.',
    frames: [
      [...RAM_TOP, '...oggo.....oggo........', '...oggo.....oggo........', '...oggo.....oggo........', '...ohho.....ohho........', '...oooo.....oooo........'],
      [...RAM_TOP, '..oggo.......oggo.......', '..oggo.......oggo.......', '.oggo.........oggo......', '.ohho.........ohho......', '.oooo.........oooo......'],
    ],
    pal: { a: '#4a5488', b: '#7884b8', c: '#a9b4dc', g: '#5a4d80', e: '#ffe9a8', d: '#f1e4c0', f: '#c4b184', h: '#3a3260' },
    back: 2, seat: 1, colors: ['#a9b4dc', '#f1e4c0'],
  },
  {
    id: 'strider', name: 'Strider', note: 'En høj løbefugl. Den skiller sig mest ud fra mobs i banen, og de lange ben giver mest fart at se på.',
    frames: [
      [...STRIDER_TOP, '.......odo..odo.........', '.......odo..odo.........', '.......odo..odo.........', '.......odo..odo.........', '.......odo..odo.........', '.......oddo.oddo........', '.......odddoodddo.......', '.......ooooooooo........'],
      [...STRIDER_TOP, '......odo....odo........', '.....odo......odo.......', '....odo........odo......', '....odo........odo......', '....odo........odo......', '....oddo.......oddo.....', '....odddo......odddo....', '....ooooo......ooooo....'],
    ],
    pal: { a: '#9aa3cc', b: '#dfe4f6', c: '#ffffff', e: '#2a1b3d', d: '#ffcf4a', f: '#6fd8ff' },
    back: 9, seat: 0, colors: ['#ffffff', '#6fd8ff'],
  },
  {
    id: 'hornbeetle', name: 'Hornbeetle', note: 'Det skæve bud. Hornet er våbnet, skjoldet er en naturlig sadel, og det gyldne skjold siger "sjælden" i alle tre biomes.',
    frames: [
      [...BEETLE_TOP, '..ogo..ogo....ogo.ogo...', '.ogo..ogo......ogo.ogo..', '.oo...oo........oo..oo..'],
      [...BEETLE_TOP, '...ogo.ogo...ogo..ogo...', '...ogo.ogo...ogo..ogo...', '...oo..oo....oo...oo....'],
    ],
    pal: { a: '#a8701c', b: '#e6ae36', c: '#ffe58a', g: '#5b4470', e: '#ffffff', d: '#fff6d8', h: '#b9a6e8' },
    back: 1, seat: 1, colors: ['#ffe58a', '#b9a6e8'],
  },
];

for (const m of MOUNTS) m.frames.forEach((f, i) => {
  if (f.some(r => r.length !== f[0]!.length)) console.warn('Mount har skæve rækker:', m.id, i, f.map(r => r.length).join(','));
});

// ---------- grafik pr. mount og biome ----------
type Cv = HTMLCanvasElement;
interface MountArt {
  /** Vildt, vender mod venstre. */
  wild: Cv[]; wildFlash: Cv;
  /** Med helten på, vender mod højre. */
  ridden: Cv[]; riddenFlash: Cv;
  w: number; h: number; rw: number; rh: number;
  /** Hvor heltens gitter starter i det sammensatte billede. */
  hx: number;
}
const MINT = '#4fe0a8', MINT_D = '#2fae84', WHITE = '#ffffff', GOLD = '#ffe27a', HURT = '#ff9a8a';

function flip(c: Cv): Cv {
  const s = mk(c.width, c.height);
  s.x.translate(c.width, 0); s.x.scale(-1, 1); s.x.drawImage(c, 0, 0);
  return s.c;
}
function flat(c: Cv, col: string): Cv {
  const s = mk(c.width, c.height);
  s.x.drawImage(c, 0, 0);
  s.x.globalCompositeOperation = 'source-in';
  s.x.fillStyle = col; s.x.fillRect(0, 0, c.width, c.height);
  return s.c;
}

const artCache = new Map<string, MountArt>();
function mountArt(m: MountDef, sh: string): MountArt {
  const key = m.id + sh;
  let art = artCache.get(key);
  if (art) return art;
  const pal = { ...m.pal, o: sh };
  const right = m.frames.map(f => raster(f, pal));
  const w = right[0]!.width, h = right[0]!.height;
  const hero = heroArt(sh).frames[0]!;
  // Helten sidder med bæltet (række 12) på ryggen. Sidder han højere end mountet, får billedet luft foroven.
  const padT = Math.max(0, 12 - m.back), my = padT, hy = m.back - 12 + padT;
  const rw = Math.max(w, m.seat + 16), rh = h + padT;
  const ridden = right.map(fr => {
    const s = mk(rw, rh), x = s.x;
    x.drawImage(fr, 0, my);
    // Sadeldækket i heltens mint.
    const cx = m.seat + 3, cy = my + m.back;
    x.fillStyle = MINT; x.fillRect(cx, cy, 8, 2);
    x.fillStyle = MINT_D; x.fillRect(cx, cy + 2, 8, 1);
    x.fillStyle = sh; x.fillRect(cx - 1, cy, 1, 3); x.fillRect(cx + 8, cy, 1, 3); x.fillRect(cx, cy + 3, 8, 1);
    // Heltens overkrop, og benet nærmest os ned over siden.
    x.drawImage(hero, 0, 0, 16, 13, m.seat, hy, 16, 13);
    const lx = m.seat + 6, ly = hy + 13;
    x.fillStyle = sh; x.fillRect(lx, ly, 4, 4);
    x.fillStyle = '#8a8fb5'; x.fillRect(lx + 1, ly, 2, 2);
    x.fillStyle = '#2b2c68'; x.fillRect(lx + 1, ly + 2, 2, 1);
    return s.c;
  });
  art = {
    wild: right.map(flip), wildFlash: flip(rasterFlat(m.frames[0]!, WHITE)),
    ridden, riddenFlash: flat(ridden[0]!, WHITE),
    w, h, rw, rh, hx: m.seat,
  };
  artCache.set(key, art);
  return art;
}

// ---------- tilstand for hele siden ----------
type Mode = 'fight' | 'catch';
let mode: Mode = 'fight';
let zone = 'meadow';
const ENEMY: Record<string, string> = { meadow: 'boar', forest: 'bear', caves: 'golem' };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- banen ----------
interface Float { text: string; col: string; x: number; y: number; t: number; life: number; big: boolean }
interface Part { x: number; y: number; vx: number; vy: number; t: number; life: number; col: string; size: number }
const MONO = '"Martian Mono", ui-monospace, monospace';
const clamp = (v: number) => Math.max(0, Math.min(1, v));

class Lane {
  t = 0; dist = 0; ph = 'ride'; pt = 0; step = 0;
  floats: Float[] = []; parts: Part[] = [];
  hit = 0; hurt = 0; shake = 0; flash = 0; ring = 0; dust = 0;
  ehp = 1; hhp = 1; dx = 0; mounted = false;
  banner: { text: string; t: number } | null = null;
  buf: { c: Cv; x: CanvasRenderingContext2D } | null = null;
  W = 0; hx = 0; ex = 0;
  constructor(readonly cv: Cv, readonly m: MountDef, readonly delay: number) { this.reset(); }

  reset() {
    this.ph = mode === 'fight' ? 'ride' : 'walk';
    this.pt = -this.delay; this.step = 0; this.floats = []; this.parts = [];
    this.hit = this.hurt = this.shake = this.flash = this.ring = 0;
    this.ehp = this.hhp = 1; this.dx = 0; this.mounted = mode === 'fight'; this.banner = null;
    // Uden animationer vises ét stille billede med begge figurer.
    if (still) { this.ph = mode === 'fight' ? 'fight' : 'meet'; this.pt = 0; }
  }
  float(text: string, col: string, x: number, y: number, big = false) {
    this.floats.push({ text, col, x, y, t: 0, life: big ? 1.1 : .8, big });
  }
  burst(x: number, y: number, cols: readonly string[], n: number, speed: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (.4 + Math.random() * .6);
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, t: 0, life: .35 + Math.random() * .3, col: cols[i % cols.length]!, size: Math.random() < .3 ? 2 : 1 });
    }
  }

  update(dt: number) {
    this.t += dt; this.pt += dt;
    for (const k of ['hit', 'hurt', 'shake', 'flash', 'ring'] as const) this[k] = Math.max(0, this[k] - dt * (k === 'ring' ? 1.4 : k === 'flash' ? 2.5 : 1));
    for (const f of this.floats) f.t += dt;
    this.floats = this.floats.filter(f => f.t < f.life);
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; }
    this.parts = this.parts.filter(p => p.t < p.life);
    if (this.banner) { this.banner.t += dt; if (this.banner.t > 2.6) this.banner = null; }
    if (this.pt < 0) return;
    if (mode === 'fight') this.fight(dt); else this.catch(dt);
  }

  /** Støv bag mountet, når det løber. */
  puff(dt: number, rate: number) {
    this.dust += dt * rate;
    while (this.dust > 1) {
      this.dust -= 1;
      this.parts.push({ x: this.hx - 10 + this.dx - Math.random() * 6, y: G - 1, vx: -18 - Math.random() * 14, vy: -14 - Math.random() * 10, t: 0, life: .3 + Math.random() * .2, col: '#e8e0ff', size: 1 });
    }
  }

  fight(dt: number) {
    const art = enemyArt(ENEMY[zone]!), ma = mountArt(this.m, getScene(zone, 8).sh);
    const front = this.hx - 8 - ma.hx + ma.rw, reach = Math.max(0, this.ex - art.size / 2 - 1 - front);
    const top = G - art.size - 8;
    if (this.ph === 'ride') {
      this.dist += dt * 2.4; this.dx = 0; this.puff(dt, 14);
      if (this.pt >= 1.3) { this.ph = 'charge'; this.pt = 0; }
    } else if (this.ph === 'charge') {
      const u = clamp(this.pt / .24);
      this.dx = reach * u * u; this.puff(dt, 40);
      if (u >= 1) {
        // Charge: det første slag i kampen rammer dobbelt.
        this.ehp -= .55; this.hit = .16; this.shake = .2;
        this.float('CHARGE', GOLD, this.ex, top - 6, true);
        this.float('248', GOLD, this.ex + 6, top + 4);
        this.burst(this.ex - 6, G - 9, [WHITE, GOLD, ...this.m.colors], 16, 80);
        this.ph = 'recoil'; this.pt = 0;
      }
    } else if (this.ph === 'recoil') {
      const u = clamp(this.pt / .32);
      this.dx = reach * (1 - u) * (1 - u);
      if (u >= 1) { this.ph = 'fight'; this.pt = 0; this.step = 0; this.dx = 0; }
    } else if (this.ph === 'fight') {
      if (this.step === 0 && this.pt >= .55) { this.step = 1; this.ehp -= .25; this.hit = .12; this.float('124', WHITE, this.ex + 4, top + 4); this.burst(this.ex - 4, G - 9, [WHITE], 5, 50); }
      if (this.step === 1 && this.pt >= .95) { this.step = 2; this.hurt = .12; this.hhp -= .16; this.float('38', HURT, this.hx, G - ma.rh - 4); }
      if (this.step === 2 && this.pt >= 1.4) {
        this.step = 3; this.ehp = 0; this.hit = .12;
        this.float('124', WHITE, this.ex + 4, top + 4);
        this.burst(this.ex, G - 8, art.colors, 12, 62);
        this.float('+14', '#ffcf4a', this.ex, top - 2);
        this.ph = 'won'; this.pt = 0;
      }
    } else if (this.ph === 'won' && this.pt >= .5) {
      this.ph = 'ride'; this.pt = 0; this.ehp = 1; this.hhp = Math.min(1, this.hhp + .16);
    }
  }

  catch(dt: number) {
    const ma = mountArt(this.m, getScene(zone, 8).sh);
    if (this.ph === 'walk') {
      this.dist += dt; this.mounted = false;
      if (this.pt >= 1.6) { this.ph = 'meet'; this.pt = 0; this.float('!', GOLD, this.ex, G - ma.h - 8, true); }
    } else if (this.ph === 'meet') {
      if (this.pt >= .8) {
        this.hit = .14; this.ring = 1;
        this.burst(this.ex, G - ma.h / 2, [WHITE, GOLD, ...this.m.colors], 26, 90);
        this.banner = { text: `MOUNT FOUND · ${this.m.name.toUpperCase()}`, t: 0 };
        this.ph = 'caught'; this.pt = 0;
      }
    } else if (this.ph === 'caught') {
      if (this.pt >= .75) { this.flash = 1; this.mounted = true; this.ph = 'hold'; this.pt = 0; this.ring = 1; }
    } else if (this.ph === 'hold') {
      if (this.pt >= .8) { this.ph = 'gallop'; this.pt = 0; }
    } else if (this.ph === 'gallop') {
      this.dist += dt * 2.6; this.puff(dt, 18);
      if (this.pt >= 2.4) { this.ph = 'fade'; this.pt = 0; }
    } else if (this.ph === 'fade' && this.pt >= .5) {
      this.ph = 'walk'; this.pt = 0; this.mounted = false;
    }
  }

  draw() {
    const cv = this.cv, dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = cv.clientWidth, Hc = cv.clientHeight;
    if (!W || !Hc) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(Hc * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(Hc * dpr); }
    const c = cv.getContext('2d');
    if (!c) return;
    const Wi = Math.ceil(W / 2);
    if (!this.buf || this.buf.c.width !== Wi) this.buf = mk(Wi, LANE_H);
    const b = this.buf.x, sc = getScene(zone, Wi);
    const hx = Math.max(30, Math.round(Wi * .22)), ex = hx + Math.min(110, Math.round(Wi * .45));
    this.W = Wi; this.hx = hx; this.ex = ex;
    const ma = mountArt(this.m, sc.sh), hero = heroArt(sc.sh);
    const moving = !still && (this.ph === 'ride' || this.ph === 'charge' || this.ph === 'gallop' || this.ph === 'walk');

    // Verden.
    b.clearRect(0, 0, Wi, LANE_H);
    b.drawImage(sc.sky, 0, 0);
    const off = this.dist * 40;
    for (const L of sc.layers) {
      let x0 = -(Math.floor(off * L.p) % LAYER_W);
      for (; x0 < Wi; x0 += LAYER_W) b.drawImage(L.c, x0, 0);
    }
    const sx = this.shake > 0 && !still ? Math.round(Math.sin(this.t * 90) * 1.5) : 0;

    // Helten, til fods eller på mountet.
    let hdx = Math.round(this.dx);
    if (this.hit > 0 && this.ph !== 'recoil') hdx += Math.round(4 * Math.min(1, this.hit / .12));
    if (this.hurt > 0) hdx -= Math.round(2 * this.hurt / .12);
    let top = G - 16;
    if (this.mounted) {
      const fr = moving ? Math.floor(this.t * 9) % 2 : 0;
      const bob = moving && fr === 1 ? -1 : 0;
      top = G - ma.rh;
      b.drawImage(this.hurt > .05 ? ma.riddenFlash : ma.ridden[fr]!, hx - 8 - ma.hx + hdx + sx, top + bob);
    } else {
      const fr = moving ? Math.floor(this.t * 7) % 2 : 0;
      b.drawImage(hero.frames[fr]!, hx - 8 + hdx, G - 16);
    }

    // Fjenden eller det vilde mount.
    let etop = 0, ew = 16, exx = -99;
    if (mode === 'fight') {
      const art = enemyArt(ENEMY[zone]!), half = art.size / 2;
      const lift = art.lift + (still ? 0 : Math.round(Math.sin(this.t * 4) * art.bob));
      const frame = art.frames[art.fps && !still ? Math.floor(this.t * art.fps) % art.frames.length : 0]!;
      etop = G - art.size - lift; ew = art.size;
      if (this.ph === 'ride') {
        const p = clamp((this.pt - .45) / .85);
        if (this.pt >= 0) b.drawImage(frame, Math.round(ex + (Wi + half + 4 - ex) * (1 - p)) - half, etop);
      } else if (this.ph !== 'won') {
        let edx = 0;
        if (this.hit > 0) edx = this.ph === 'recoil' ? Math.round(5 * this.hit / .16) : 2;
        else if (this.hurt > 0) edx = -Math.round(3 * this.hurt / .12);
        exx = ex + edx + sx;
        b.drawImage(this.hit > .05 ? art.flash : frame, exx - half, etop);
      }
    } else if (this.ph === 'walk' || this.ph === 'meet' || this.ph === 'caught') {
      const p = this.ph === 'walk' ? clamp((this.pt - .5) / 1.1) : 1;
      const x = Math.round(ex + (Wi + 16 - ex) * (1 - p)) - Math.round(ma.w / 2);
      const fr = this.ph === 'walk' && !still ? Math.floor(this.t * 6) % 2 : 0;
      etop = G - ma.h; ew = ma.w;
      if (this.pt >= 0) {
        b.drawImage(this.hit > .05 ? ma.wildFlash : ma.wild[fr]!, x + (this.hit > 0 ? 2 : 0), etop);
        twinkles(b, x, etop, ma.w, ma.h, this.t);
      }
    }

    // Lysring ved fangsten.
    if (this.ring > 0) {
      const cx = this.mounted ? hx : ex, r = Math.round(5 + (1 - this.ring) * 20);
      b.fillStyle = this.mounted ? MINT : GOLD; b.globalAlpha = this.ring * .9;
      for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; b.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(G - 10 + Math.sin(a) * r * .8), 1, 1); }
      b.globalAlpha = 1;
    }
    for (const p of this.parts) { b.globalAlpha = Math.min(1, (1 - p.t / p.life) * 2); b.fillStyle = p.col; b.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size); }
    b.globalAlpha = 1;

    // Liv over hovedet og angrebsbjælker under fødderne, som i spillet.
    const bar = (x: number, y: number, w: number, h: number, p: number, col: string) => { b.fillStyle = sc.sh; b.fillRect(x, y, w, h); b.fillStyle = col; b.fillRect(x, y, Math.round(w * clamp(p)), h); };
    if (mode === 'fight') {
      bar(hx - 8 + hdx, top - 5, 16, 2, this.hhp, MINT);
      const atk = this.ph === 'fight' ? (this.step === 0 ? this.pt / .55 : this.step === 2 ? (this.pt - .55) / .85 : 0) : 0;
      bar(hx - 8, G + 5, 16, 1, atk, WHITE);
      if (exx > -90) {
        bar(exx - ew / 2, etop - 5, ew, 2, this.ehp, '#ff6a5a');
        bar(ex - 8, G + 5, 16, 1, this.ph === 'fight' && this.step === 1 ? (this.pt - .55) / .4 : 0, '#ff6a5a');
      }
    } else if (this.ph === 'meet') {
      bar(hx - 8, G + 5, 16, 1, this.pt / .8, WHITE);
    }
    if (this.flash > 0) { b.fillStyle = WHITE; b.globalAlpha = Math.min(1, this.flash) * .85; b.fillRect(0, 0, Wi, LANE_H); b.globalAlpha = 1; }
    if (this.ph === 'fade') { b.fillStyle = sc.sh; b.globalAlpha = clamp(this.pt / .4); b.fillRect(0, 0, Wi, LANE_H); b.globalAlpha = 1; }

    // Skalér scenen op uden udjævning, og tegn teksten skarpt ovenpå.
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, Hc);
    c.imageSmoothingEnabled = false;
    c.drawImage(this.buf.c, 0, 0, Wi, LANE_H, 0, 0, Wi * 2, LANE_H * 2);
    c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = sc.sh;
    for (const fl of this.floats) {
      const u = fl.t / fl.life, pop = fl.big ? 1 + .5 * Math.max(0, 1 - fl.t / .14) : 1 + .6 * Math.max(0, 1 - fl.t / .12);
      c.globalAlpha = Math.min(1, (1 - u) * 2.2);
      c.font = `700 ${Math.round((fl.big ? 13 : 11) * pop)}px ${MONO}`;
      const x = fl.x * 2, y = Math.max(14, fl.y * 2 - u * (fl.big ? 16 : 26));
      c.lineWidth = 3; c.strokeText(fl.text, x, y);
      c.fillStyle = fl.col; c.fillText(fl.text, x, y);
    }
    c.globalAlpha = 1;
    if (this.banner) {
      const a = Math.min(1, this.banner.t / .3, (2.6 - this.banner.t) / .15);
      c.globalAlpha = Math.max(0, a);
      c.fillStyle = sc.sh; c.fillRect(0, 0, W, 20);
      c.fillStyle = GOLD; c.font = `700 10px ${MONO}`;
      c.fillText(this.banner.text, W / 2, 14);
      c.globalAlpha = 1;
    }
  }
}

/** Små glimt om det vilde mount, så det læses som sjældent. */
function twinkles(b: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: number) {
  for (let i = 0; i < 5; i++) {
    const ph = (t * (.7 + R(i) * .5) + R(i + 7)) % 1;
    if (ph > .55 && !still) continue;
    const px = Math.round(x - 3 + R(i + 3) * (w + 6)), py = Math.round(y - 4 + R(i + 11) * (h + 2));
    const big = ph > .15 && ph < .4;
    b.fillStyle = i % 2 ? GOLD : WHITE;
    b.fillRect(px, py, 1, 1);
    if (big) { b.fillRect(px - 1, py, 3, 1); b.fillRect(px, py - 1, 1, 3); }
  }
}

// ---------- portrætter ----------
const PS = 34;
function portrait(cv: Cv, m: MountDef, wild: boolean, t: number) {
  if (cv.width !== PS) { cv.width = PS; cv.height = PS; }
  const x = cv.getContext('2d');
  if (!x) return;
  const sc = getScene(zone, PS), ma = mountArt(m, sc.sh), gy = PS - 6;
  x.imageSmoothingEnabled = false;
  x.clearRect(0, 0, PS, PS);
  x.drawImage(sc.sky, 0, gy - G);
  for (const L of sc.layers) x.drawImage(L.c, -60, gy - G);
  // Det vilde mount står stille, og det redne løber.
  const fr = still || wild ? 0 : Math.floor(t * 7) % 2;
  if (wild) {
    const px = Math.round((PS - ma.w) / 2);
    x.drawImage(ma.wild[fr]!, px, gy - ma.h);
    twinkles(x, px, gy - ma.h, ma.w, ma.h, t);
  } else {
    x.drawImage(ma.ridden[fr]!, Math.round((PS - ma.rw) / 2), gy - ma.rh + (fr === 1 ? -1 : 0));
  }
}

// ---------- siden ----------
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
}
const root = document.getElementById('root')!;
const lanes: Lane[] = [];
const ports: { cv: Cv; m: MountDef; wild: boolean }[] = [];

root.append(
  el('h1', '', 'Mount-bud: fire bud på World 1’s mount'),
  el('p', 'sub', 'Hvert bud vises vildt (den sjældne mob, man møder i banen), med helten på, og i banen. Skift mellem kamp og fangst, og se dem i alle tre biomes.'),
);

function seg(label: string, opts: [string, string][], get: () => string, set: (v: string) => void): HTMLElement {
  const box = el('div', 'seg'), inner = el('div');
  box.append(el('span', '', label), inner);
  for (const [v, name] of opts) {
    const bt = el('button', '', name);
    bt.type = 'button';
    bt.id = `seg-${label.toLowerCase()}-${v}`;
    bt.setAttribute('aria-pressed', String(get() === v));
    bt.onclick = () => { set(v); inner.querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', String(o === bt))); };
    inner.append(bt);
  }
  return box;
}
const bar = el('div', 'bar');
bar.append(
  seg('Scene', [['fight', 'Kamp'], ['catch', 'Fangst']], () => mode, v => { mode = v as Mode; lanes.forEach(l => l.reset()); }),
  seg('Biome', [['meadow', 'Meadow'], ['forest', 'Forest'], ['caves', 'Caves']], () => zone, v => { zone = v; lanes.forEach(l => l.reset()); }),
);
root.append(bar);

const grid = el('div', 'grid');
MOUNTS.forEach((m, i) => {
  const card = el('section', 'card');
  const head = el('div', 'chead');
  head.append(el('h2', '', m.name), el('span', 'tag', `Bud ${i + 1}`));
  const pair = el('div', 'pair');
  for (const wild of [true, false]) {
    const fig = el('figure'), cv = el('canvas', 'por');
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', wild ? `${m.name}, wild` : `${m.name} with the hero riding`);
    fig.append(cv, el('figcaption', '', wild ? 'Vild, som sjælden mob' : 'Med helten på'));
    pair.append(fig);
    ports.push({ cv, m, wild });
  }
  const lane = el('canvas', 'lane');
  lane.setAttribute('role', 'img');
  lane.setAttribute('aria-label', `${m.name} in the lane`);
  card.append(head, el('p', 'sub', m.note), pair, lane);
  grid.append(card);
  lanes.push(new Lane(lane, m, i * .35));
});
root.append(grid);

const notes = el('div', 'notes');
notes.append(el('h2', '', 'Fælles for alle fire'), el('ul', 'sub', `
  <li><b>Farven siger "sjælden".</b> Helten er mint, og fjender er varme. Mountet er ingen af delene, og det vilde mount glimter, så man ser det med det samme.</li>
  <li><b>Sadeldækket er mint.</b> Når helten rider, får mountet heltens farve på ryggen, så de to læses som én figur.</li>
  <li><b>Charge</b> er det første slag i hver kamp: mountet løber ind i fjenden, tallet er gyldent, og derefter slår helten almindeligt.</li>
  <li><b>Fangsten</b> er ét slag. Banen viser "MOUNT FOUND", og helten rider videre.</li>
  <li>Figurerne er 24 pixels brede, altså større end en mob (16) og på størrelse med en boss. Navnene er arbejdsnavne.</li>`));
root.append(notes);

let last = performance.now();
function frame(now: number) {
  const dt = Math.min(.05, (now - last) / 1000);
  last = now;
  for (const l of lanes) { l.update(still ? 0 : dt); l.draw(); }
  for (const p of ports) portrait(p.cv, p.m, p.wild, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
