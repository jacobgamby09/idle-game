// Stjerneatlas. Kortets geometri og handlinger kommer fra ATLAS, også når en rute fremhæves.
import {
  ATLAS_LINKS, ATLAS_NODES, atlasNode, canUpgradeNode, mobLevel, nodeMax, nodeRank, nodeState, runLen,
  type AtlasNode, type AtlasSize, type GameState, type NodeState,
} from '../../core/index';
import { atlasLocation } from '../goal';
import { hdHeroUrl } from '../art/hd';
import { drawSky, sparkle } from './sky';
import { atlasImg, isBossNode, isDungeonNode, nodeIcon, nodeIconFit } from './art';

/** Kortets enhed: en nodes koordinater er i enheder à 100 px ved zoom 1. */
export const UNIT = 100;
/** Udsnittet: det punkt på kortet, der står midt på skærmen, og zoom (skærm-px pr. kort-px). */
export interface AtlasView { x: number; y: number; k: number }
/** Kortets kanter (med luft omkring), som udsnittet holdes inden for. */
export const BOUNDS = { x0: -1260, x1: 1260, y0: -1780, y1: 1090 };
export const ZOOM = { max: 1.7, home: 0.55 };

const RADIUS: Record<AtlasSize, number> = { small: 32, notable: 35, landmark: 36 };
const MINT = '#7debcc', GOLD = '#ffda90', VIOLET = '#b2b6f7', NIGHT = '#080f24';
export const HERO_HUES = [MINT, '#8ebeff', '#d2aeff', '#ffbd7d'];
const FONT = '"DM Sans", system-ui, sans-serif';
type Ctx = CanvasRenderingContext2D;

/** Den mindste zoom: hele kortet kan være på skærmen. */
export const fitZoom = (w: number, h: number): number => Math.min(w / (BOUNDS.x1 - BOUNDS.x0), h / (BOUNDS.y1 - BOUNDS.y0));
export function clampView(v: AtlasView, w: number, h: number): void {
  v.k = Math.max(fitZoom(w, h), Math.min(ZOOM.max, v.k));
  v.x = Math.max(BOUNDS.x0 + 80, Math.min(BOUNDS.x1 - 80, v.x));
  v.y = Math.max(BOUNDS.y0 + 80, Math.min(BOUNDS.y1 - 80, v.y));
}
const sx = (v: AtlasView, w: number, x: number): number => w / 2 + (x - v.x) * v.k;
const sy = (v: AtlasView, h: number, y: number): number => h / 2 + (y - v.y) * v.k;
/** En nodes radius på skærmen. Ved lav zoom holdes den over et minimum, så kortets form stadig kan læses. */
const radius = (n: AtlasNode, k: number): number => Math.max(n.size === 'landmark' ? 6 : 3.5, (isBossNode(n) ? 51 : RADIUS[n.size]) * k);

/** Den node, der ligger under et punkt på skærmen (til et tryk), eller null. */
export function nodeAt(v: AtlasView, w: number, h: number, px: number, py: number): AtlasNode | null {
  let best: AtlasNode | null = null, top = Infinity;
  for (const n of ATLAS_NODES) {
    const d = Math.hypot(sx(v, w, n.x * UNIT) - px, sy(v, h, n.y * UNIT) - py), reach = Math.max(radius(n, v.k) * (n.size === 'landmark' ? 1.28 : 1) + 7, 22);
    if (d <= reach && d < top) { top = d; best = n; }
  }
  return best;
}


const glows = new Map<string, HTMLCanvasElement>();
/** Et blødt skær i en farve, tegnet én gang og skaleret, så det er billigt at tegne mange af. */
function glow(col: string): HTMLCanvasElement {
  let c = glows.get(col);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, col); g.addColorStop(0.45, col + '55'); g.addColorStop(1, col + '00');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    glows.set(col, c);
  }
  return c;
}


function path(c: Ctx, n: AtlasNode, x: number, y: number, r: number): void {
  c.beginPath();
  if (n.size === 'landmark') {
    c.save(); c.translate(x, y); c.rotate(Math.PI / 4);
    c.roundRect(-r, -r, 2 * r, 2 * r, .28 * r);
    c.restore();
  } else c.arc(x, y, r, 0, Math.PI * 2);
}

function label(c: Ctx, text: string, x: number, y: number, fs: number, color: string, background = '#091125dd'): void {
  c.font = `700 ${fs}px ${FONT}`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = c.measureText(text).width + 10, h = fs + 5;
  c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 4);
  c.fillStyle = background; c.fill();
  c.fillStyle = color; c.fillText(text, Math.round(x), Math.round(y));
}

/** Målets lille, faste vimpel er også synlig, mens man undersøger en anden node. */
function pin(c: Ctx, x: number, y: number, zoom: number): void {
  c.save(); c.translate(x, y); c.scale(zoom, zoom);
  c.beginPath(); c.moveTo(-6, -8); c.lineTo(6, -8); c.lineTo(6, 8);
  c.lineTo(0, 4); c.lineTo(-6, 8); c.closePath();
  c.lineWidth = 3; c.strokeStyle = NIGHT; c.stroke(); c.fillStyle = GOLD; c.fill();
  sparkle(c, 0, -2, 3.2, NIGHT);
  c.restore();
}

function drawNode(c: Ctx, n: AtlasNode, st: NodeState, x: number, y: number, r: number, hue: string, zoom: number, pulse: number, focus: boolean): void {
  const boss = isBossNode(n), fog = st === 'fog';
  if (!fog || focus) {
    const g = r * (focus ? 3 : 2);
    c.globalAlpha = focus ? .5 + pulse * .18 : st === 'open' ? .37 + pulse * .14 : .27;
    c.drawImage(glow(focus ? GOLD : hue), x - g, y - g, g * 2, g * 2);
    c.globalAlpha = 1;
  }
  path(c, n, x, y, r);
  c.lineWidth = 7 * zoom; c.strokeStyle = '#091328'; c.stroke();
  if (fog) c.fillStyle = '#0e1831';
  else {
    const inner = c.createRadialGradient(x, y - r * .15, 0, x, y, r * 1.2);
    inner.addColorStop(0, boss ? '#824239' : n.size === 'landmark' ? '#493955' : '#2c4260');
    inner.addColorStop(1, boss ? '#2a1828' : '#101a31');
    c.fillStyle = inner;
  }
  c.fill();
  c.lineWidth = (fog ? 1 : 1.6) * zoom; c.strokeStyle = hue; c.stroke();
  if (n.size !== 'small') {
    path(c, n, x, y, r + 4.7 * zoom);
    c.lineWidth = zoom; c.strokeStyle = hue + (n.size === 'landmark' ? '86' : 'bd'); c.stroke();
  }
  const img = fog || r < 7 ? null : atlasImg(nodeIcon(n));
  if (img) {
    c.save();
    if (!boss) { path(c, n, x, y, r - 2 * zoom); c.clip(); }
    const ir = r * (boss ? 1.13 : nodeIconFit(n));
    const scale = 2 * ir / Math.max(img.naturalWidth, img.naturalHeight);
    const iw = img.naturalWidth * scale, ih = img.naturalHeight * scale;
    c.imageSmoothingEnabled = scale < 1;
    c.globalAlpha = st === 'beacon' && !focus ? .68 : 1;
    c.drawImage(img, x - iw / 2, y - ih / 2, iw, ih);
    c.restore();
  }
  if (focus) {
    const orbit = boss ? r * 1.95 : r + (n.size === 'small' ? 7 : 9) * zoom;
    if (boss) {
      for (const d of [orbit, orbit + 3 * zoom]) {
        c.beginPath(); c.arc(x, y, d, 0, Math.PI * 2);
        c.strokeStyle = '#ffcb7766'; c.lineWidth = 1; c.stroke();
      }
      sparkle(c, x - orbit, y, 5 * zoom, '#ffe4a3');
      sparkle(c, x + orbit, y, 5 * zoom, '#ffe4a3');
    } else {
      path(c, n, x, y, orbit);
      c.lineWidth = 1.25; c.strokeStyle = GOLD; c.stroke();
    }
  }
}

export interface AtlasDraw {
  selected?: string | null;
  tracked?: string;
  route?: readonly string[];
  t: number;
  still?: boolean;
}

/** Tegner hele kortet. Canvasset følger sin egen størrelse på skærmen. */
export function drawAtlas(canvas: HTMLCanvasElement, s: GameState, v: AtlasView, o: AtlasDraw): void {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(2.5, Math.max(1.75, window.devicePixelRatio || 1)), W = Math.round(w * dpr), H = Math.round(h * dpr);
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  const c = canvas.getContext('2d');
  if (!c) return;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const k = v.k, t = o.still ? 0 : o.t;
  const X = (n: AtlasNode) => sx(v, w, n.x * UNIT), Y = (n: AtlasNode) => sy(v, h, n.y * UNIT);
  const zoom = Math.max(.6, Math.min(1.35, k / ZOOM.home));
  const pulse = .5 + .5 * Math.sin(t * 2.6);
  drawSky(c, w, h, dpr, sx(v, w, 0), sy(v, h, 0), k);

  // Stierne. Stiplet frem til en åben node, svagere gennem tågen, ensfarvet mellem erobrede noder.
  const state = new Map(ATLAS_NODES.map(n => [n.id, nodeState(s, n.id)]));
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [ia, ib] of ATLAS_LINKS) {
    const a = atlasNode(ia), b = atlasNode(ib);
    const from = state.get(ia) === 'conquered', to = state.get(ib) === 'conquered';
    c.beginPath(); c.moveTo(X(a), Y(a)); c.lineTo(X(b), Y(b));
    c.setLineDash(from && to ? [] : from || to ? [4 * zoom, 5 * zoom] : [1.5 * zoom, 5 * zoom]);
    c.lineWidth = (from || to ? 1.7 : 1.15) * zoom;
    c.strokeStyle = from && to ? '#79c4cbcc' : from || to ? '#a7b3e1' : '#a9b5e276';
    c.stroke();
  }
  c.setLineDash([]);
  // Guldruten viser den valgte node. Uden åbent ark følger den målet.
  const route = o.route ?? [];
  for (let i = 1; i < route.length; i++) {
    const a = atlasNode(route[i - 1]!), b = atlasNode(route[i]!);
    c.beginPath(); c.moveTo(X(a), Y(a)); c.lineTo(X(b), Y(b));
    c.lineWidth = 9 * zoom; c.strokeStyle = '#e8943026'; c.stroke();
    c.lineWidth = 2.6 * zoom; c.strokeStyle = '#edb75d'; c.stroke();
    c.lineWidth = 1.2 * zoom; c.strokeStyle = '#ffecb6'; c.stroke();
    sparkle(c, (X(a) + X(b)) / 2, (Y(a) + Y(b)) / 2, (3.3 + pulse) * zoom, '#ffffe0');
  }
  // Den stiplede kø er den enkelte helts faktiske rute.
  s.heroes.forEach((hero, i) => {
    if (!hero.queue.length) return;
    const hue = HERO_HUES[i % HERO_HUES.length]!, ids = [hero.target, ...hero.queue];
    c.beginPath();
    ids.forEach((id, j) => { const n = atlasNode(id); if (j) c.lineTo(X(n), Y(n)); else c.moveTo(X(n), Y(n)); });
    c.setLineDash([7 * zoom, 6 * zoom]); c.lineDashOffset = -t * 22;
    c.lineWidth = 4.5 * zoom; c.strokeStyle = NIGHT; c.stroke();
    c.lineWidth = 2.4 * zoom; c.strokeStyle = hue; c.stroke();
  });
  c.setLineDash([]); c.lineDashOffset = 0;

  // Teksten tegnes til sidst, så ingen skær rammer hen over den.
  const texts: (() => void)[] = [];
  const fs = Math.max(11, Math.min(13, 12 * zoom));
  for (const n of ATLAS_NODES) {
    const x = X(n), y = Y(n), r = radius(n, k);
    if (x < -140 || y < -140 || x > w + 140 || y > h + 140) continue;
    const st = state.get(n.id)!, rank = nodeRank(s, n.id), max = nodeMax(n);
    const full = st === 'conquered' && rank >= max, mark = n.size === 'landmark';
    const hue = mark || full ? GOLD : st === 'conquered' ? MINT : st === 'open' ? VIOLET : '#53658d';
    const focused = n.id === (o.selected ?? o.tracked);
    drawNode(c, n, st, x, y, r, hue, zoom, pulse, focused);

    // Guldpil ved de talenter, der er råd til at løfte.
    if (!mark && st === 'conquered' && !full && k >= .2 && canUpgradeNode(s, n.id)) {
      const ar = Math.max(5, Math.min(9, r * .46)), ax = x - r * .77, ay = y - r * .77;
      texts.push(() => {
        c.beginPath(); c.arc(ax, ay, ar, 0, Math.PI * 2);
        c.fillStyle = GOLD; c.fill();
        c.lineWidth = 1.65; c.strokeStyle = NIGHT; c.stroke();
        c.beginPath(); c.moveTo(ax, ay + ar * .45); c.lineTo(ax, ay - ar * .46);
        c.moveTo(ax - ar * .43, ay); c.lineTo(ax, ay - ar * .46); c.lineTo(ax + ar * .43, ay);
        c.stroke();
      });
    }
    const edge = mark ? r * 1.3 + 4 * zoom : n.size === 'notable' ? r + 4.7 * zoom : r;
    if (n.id === o.tracked) texts.push(() => pin(c, x, y - edge - 10 * zoom, zoom));
    const below = y + edge + (isBossNode(n) ? 8 : 13) * zoom;
    if (mark && n.label && (k >= .28 || (isBossNode(n) && k >= .17))) {
      const name = n.label.toLowerCase().replace(/\b[a-z]/g, l => l.toUpperCase()).replace("'S", "'s");
      const size = Math.max(k >= .4 ? 11 : 9, Math.min(15, (isBossNode(n) ? 14 : 12) * zoom));
      texts.push(() => label(c, name, x, below, size, isBossNode(n) ? GOLD : '#ffe8b7', '#171828fa'));
      const kind = isDungeonNode(n) ? 'DUNGEON' : isBossNode(n) ? 'BOSS' : '';
      if (kind && k >= .7) texts.push(() => label(c, kind, x, below + size + 5, 9.5 * zoom, '#d7c096'));
    } else if (k >= .4 && st === 'conquered' && !mark) {
      texts.push(() => label(c, `${rank}/${max}`, x, below, fs, hue));
    } else if (k >= .4 && st === 'open' && !mark) {
      const best = Math.min(runLen(n.id), s.runs.best[n.id] ?? 0);
      const text = best > 0 ? `${best}/${runLen(n.id)}` : `Lv ${mobLevel(n.id)}`;
      texts.push(() => label(c, text, x, below, fs, '#d3d8ff'));
    }
  }
  for (const draw of texts) draw();

  // Portræt ved heltens aktivitet, også når to helte står på samme node.
  const badge = Math.max(7, Math.min(14, 11 * zoom));
  const seat = new Map<string, number>();
  s.heroes.forEach((hero, i) => {
    const hue = HERO_HUES[i % HERO_HUES.length]!;
    const at = atlasLocation(hero);
    const r = radius(at, k), n = seat.get(at.id) ?? 0;
    seat.set(at.id, n + 1);
    const bx = X(at) + r * 1.12 + n * badge * .14, by = Y(at) - r * .55 + n * badge * 1.86;
    c.beginPath(); c.arc(bx, by, badge, 0, Math.PI * 2);
    c.fillStyle = '#1b4450'; c.fill();
    c.lineWidth = 5; c.strokeStyle = NIGHT; c.stroke();
    c.lineWidth = 1.5; c.strokeStyle = hue; c.stroke();
    const portrait = atlasImg(hdHeroUrl(i));
    if (portrait) {
      c.save(); c.clip();
      const width = badge * 3.25;
      c.drawImage(portrait, bx - width / 2, by - badge, width, width * portrait.naturalHeight / portrait.naturalWidth);
      c.restore();
    } else {
      c.font = `700 ${badge * 1.15}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = hue; c.fillText(hero.name.slice(0, 1).toUpperCase(), bx, by + .5);
    }
    hero.queue.forEach((id, q) => {
      const d = atlasNode(id), rr = radius(d, k), slot = seat.get('q:' + id) ?? 0;
      seat.set('q:' + id, slot + 1);
      label(c, '#' + (q + 1), X(d) - rr * .8, Y(d) - rr * .92 + slot * badge * 1.55, badge, hue, '#091125');
    });
  });
}
