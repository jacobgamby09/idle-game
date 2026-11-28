// Heltens portræt på Ascension-skærmen: helten tegnet stort foran sin zones himmel, med en stjerne pr. ascension.
// Alt tegnes i lav opløsning og skaleres 4 gange op uden udjævning, så det er samme pixel art som banen, bare tættere på.
// Effekterne: rolige gnister af Essence, gnister der samler sig om helten, mens Ascend-knappen holdes inde,
// og et glimt med en ring, når helten ascender.
import { G, LANE_H, LAYER_W, getScene } from '../art/biomes';
import { drawHdBg, hdBg, hdHero, hdSolid } from '../art/hd';
import { mk } from '../art/pixels';
import { ESSENCE_COLORS, heroArt, starIcon } from '../art/sprites';

/** Hvor mange af scenens pixels i højden, portrættet viser (den nederste del med jorden). */
const VIEW_H = 36;
const SCALE = 4;
/** Jordens overkant i portrættet. */
const GROUND = G - (LANE_H - VIEW_H);
const MAX_SPARKS = 90;
const MAX_STARS = 8;

interface Spark { x: number; y: number; vx: number; vy: number; t: number; life: number; col: string }
export interface PortraitFx {
  t: number;
  /** 1 lige efter en ascension, falder til 0. Driver glimtet og ringen. */
  burst: number;
  /** 1, når en ny stjerne er kommet til, falder til 0. Den nye stjerne popper ind. */
  star: number;
  sparks: Spark[];
  spawn: number;
  buf: { c: HTMLCanvasElement; x: CanvasRenderingContext2D } | null;
  cx: number;
}

export const newPortraitFx = (): PortraitFx => ({ t: 0, burst: 0, star: 0, sparks: [], spawn: 0, buf: null, cx: 50 });

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = () => ESSENCE_COLORS[Math.random() < .5 ? 0 : 1];

/** Starter glimtet, ringen og den nye stjerne. */
export function burstPortrait(fx: PortraitFx): void {
  fx.burst = 1;
  fx.star = 1;
  for (let i = 0; i < 44 && fx.sparks.length < MAX_SPARKS; i++) {
    const a = (i / 44) * Math.PI * 2 + rnd(0, .3), v = rnd(30, 75);
    fx.sparks.push({ x: fx.cx, y: GROUND - 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7, t: 0, life: rnd(.5, .9), col: i % 3 === 0 ? '#ffffff' : pick() });
  }
}

/** Fremskriver effekterne. `charge` er, hvor langt Ascend-knappen er holdt inde (0 til 1). */
export function stepPortrait(fx: PortraitFx, real: number, charge: number, calm: boolean): void {
  fx.t += real;
  fx.burst = Math.max(0, fx.burst - real * 1.1);
  fx.star = Math.max(0, fx.star - real * 1.6);
  if (calm) { fx.sparks = []; return; }

  // Rolige gnister, der stiger op, og mange flere, der suges ind mod helten, mens knappen holdes inde.
  fx.spawn += real * (3 + charge * 70);
  while (fx.spawn >= 1 && fx.sparks.length < MAX_SPARKS) {
    fx.spawn -= 1;
    if (charge > 0.05) {
      const a = rnd(0, Math.PI * 2), r = rnd(26, 40), life = rnd(.3, .45);
      const x = fx.cx + Math.cos(a) * r, y = GROUND - 8 + Math.sin(a) * r * .6;
      fx.sparks.push({ x, y, vx: (fx.cx - x) / life, vy: (GROUND - 8 - y) / life, t: 0, life, col: pick() });
    } else {
      fx.sparks.push({ x: fx.cx + rnd(-16, 16), y: GROUND - 1, vx: rnd(-2, 2), vy: -rnd(7, 13), t: 0, life: rnd(1, 1.7), col: pick() });
    }
  }
  if (fx.spawn > 3) fx.spawn = 3;
  for (const p of fx.sparks) { p.t += real; p.x += p.vx * real; p.y += p.vy * real; }
  fx.sparks = fx.sparks.filter(p => p.t < p.life);
}

export function drawPortrait(cv: HTMLCanvasElement, zoneId: string, stars: number, fx: PortraitFx, charge: number, variant = 0): void {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = cv.clientWidth, H = cv.clientHeight;
  if (!W || !H) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
  }
  const c = cv.getContext('2d');
  if (!c) return;

  const Wi = Math.ceil(W / SCALE);
  const cx = Math.round(Wi / 2);
  fx.cx = cx;

  const bgImg = hdBg(zoneId), heroImg = hdHero(variant);
  if (bgImg && heroImg) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    c.imageSmoothingEnabled = false;
    const floorY = Math.round(H * 0.84);
    drawHdBg(c, bgImg, W, H, floorY, 0);

    // Stjerner over helten.
    const star = starIcon('#181330'), shown = Math.min(stars, MAX_STARS), sw = (star.width + 1) * 3;
    for (let i = 0; i < shown; i++) {
      const x = Math.round(W / 2 - (shown * sw - 3) / 2 + i * sw);
      if (i === shown - 1 && fx.star > .55) c.drawImage(star, x - 6, 4, star.width * 3 + 12, star.height * 3 + 12);
      else c.drawImage(star, x, 8, star.width * 3, star.height * 3);
    }

    if (fx.burst > 0) {
      const r = 18 + (1 - fx.burst) * 140;
      c.strokeStyle = ESSENCE_COLORS[0];
      c.lineWidth = 3;
      c.globalAlpha = Math.min(1, fx.burst * 1.4);
      c.beginPath();
      c.ellipse(W / 2, floorY - 30, r, r * .6, 0, 0, Math.PI * 2);
      c.stroke();
      c.globalAlpha = 1;
    }

    const shake = charge > .6 ? Math.round(Math.sin(fx.t * 70) * (charge - .5) * 6) : 0;
    const white = fx.burst > .7 || (charge > .9 && Math.sin(fx.t * 40) > 0);
    const hh = Math.round(H * 0.56);
    const hw = Math.round(heroImg.naturalWidth * (hh / heroImg.naturalHeight));
    c.drawImage(white ? hdSolid(heroImg, '#ffffff') : heroImg, Math.round(W / 2 - hw / 2 + shake), floorY - hh + 3, hw, hh);

    const sx = W / Wi, sy = floorY / GROUND;
    for (const p of fx.sparks) {
      c.fillStyle = p.col;
      c.globalAlpha = Math.min(1, (1 - p.t / p.life) * 2);
      c.fillRect(Math.round(p.x * sx), Math.round(p.y * sy), 3, 3);
    }
    c.globalAlpha = 1;

    if (fx.burst > .55) { c.fillStyle = '#ffffff'; c.globalAlpha = (fx.burst - .55) / .45; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    return;
  }

  if (!fx.buf || fx.buf.c.width !== Wi) fx.buf = mk(Wi, VIEW_H);
  const b = fx.buf.x, top = VIEW_H - LANE_H;
  const sc = getScene(zoneId, Wi);

  b.clearRect(0, 0, Wi, VIEW_H);
  b.drawImage(sc.sky, 0, top);
  for (const L of sc.layers) for (let x0 = 0; x0 < Wi; x0 += LAYER_W) b.drawImage(L.c, x0, top);

  // Stjerner over helten. Den nyeste popper ind lidt større.
  const star = starIcon(sc.sh), shown = Math.min(stars, MAX_STARS), sw = star.width + 1;
  for (let i = 0; i < shown; i++) {
    const x = cx - Math.round((shown * sw - 1) / 2) + i * sw;
    if (i === shown - 1 && fx.star > .55) b.drawImage(star, x - 3, -2, star.width + 6, star.height + 6);
    else b.drawImage(star, x, 1);
  }

  // Ringen, der slår ud ved en ascension.
  if (fx.burst > 0) {
    const r = Math.round(6 + (1 - fx.burst) * 46);
    b.fillStyle = ESSENCE_COLORS[0];
    b.globalAlpha = Math.min(1, fx.burst * 1.4);
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; b.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(GROUND - 8 + Math.sin(a) * r * .6), 1, 1); }
    b.globalAlpha = 1;
  }

  // Helten ryster lidt, når knappen er næsten holdt i bund, og blinker hvidt i selve glimtet.
  const hero = heroArt(sc.sh, variant);
  const shake = charge > .6 ? Math.round(Math.sin(fx.t * 70) * (charge - .5) * 2) : 0;
  const white = fx.burst > .7 || (charge > .9 && Math.sin(fx.t * 40) > 0);
  b.drawImage(white ? hero.flash : hero.frames[0]!, cx - 8 + shake, GROUND - 16);

  for (const p of fx.sparks) {
    b.fillStyle = p.col;
    b.globalAlpha = Math.min(1, (1 - p.t / p.life) * 2);
    b.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
  }
  b.globalAlpha = 1;

  // Selve glimtet lægger sig over hele billedet.
  if (fx.burst > .55) { b.fillStyle = '#ffffff'; b.globalAlpha = (fx.burst - .55) / .45; b.fillRect(0, 0, Wi, VIEW_H); b.globalAlpha = 1; }

  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, H);
  c.imageSmoothingEnabled = false;
  c.drawImage(fx.buf.c, 0, 0, Wi, VIEW_H, 0, 0, Wi * SCALE, VIEW_H * SCALE);
}
