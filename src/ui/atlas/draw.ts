// Atlas-kortet som canvas i stilen "Astral Constellation" (Jacobs valg 4. dec. 2026): et dybt midnats-indigo stjernekort med bløde nebula-skær,
// svage astrolabium-ringe om de fire bånd og diskrete stjerner. Noderne er stjernebilledets punkter:
//  - en lille node (ét mob) er en cirkel, en Notable (en gauntlet) en større cirkel med dobbelt ring, og en Landmark en roteret diamant, der lyser gennem tågen
//  - erobret er mint, fyldt ud (4/4) er guld, en node, der kan angribes, er varm rød, og det, der ligger i tågen, er en mørk silhuet
//  - inde i noden står kun dens bonus-ikon, og under den kun "1/4" (eller "Lv 12" og "6/15" på en node, der kan angribes). Kun Landmarks har en label.
// Stierne: lysende mint tråde mellem erobrede noder, bløde violette linjer ud til det, der kan angribes, svage prikker ind i tågen,
// og en stiplet rute fra en helt gennem dens kø. Alt andet (navn, fjende, talent, knapper) står i nodens ark.
import {
  ATLAS_LINKS, ATLAS_NODES, atlasNode, canUpgradeNode, mobLevel, nodeMax, nodeOfBoss, nodeRank, nodeState, runLen,
  type AtlasNode, type AtlasSize, type GameState, type NodeState,
} from '../../core/index';
import { atlasImg, isBossNode, isDungeonNode, nodeIcon, nodeIconFit } from './art';

/** Kortets enhed: en nodes koordinater er i enheder à 100 px ved zoom 1. */
export const UNIT = 100;
/** Udsnittet: det punkt på kortet, der står midt på skærmen, og zoom (skærm-px pr. kort-px). */
export interface AtlasView { x: number; y: number; k: number }
/** Kortets kanter (med luft omkring), som udsnittet holdes inden for. */
export const BOUNDS = { x0: -1260, x1: 1260, y0: -1780, y1: 1090 };
export const ZOOM = { max: 1.7, home: 0.64 };
const RADIUS: Record<AtlasSize, number> = { small: 27, notable: 32, landmark: 33 };

const MINT = '#4fe0a8', GOLD = '#ffcf4a', RED = '#ff5d6c', VIOLET = '#b9a8ff', NIGHT = '#0c0b19';
/** Heltenes farver på kortet: de samme som deres prikker andre steder (mint og isblå). */
export const HERO_HUES = [MINT, '#7fb2ff'];
const MONO = '"Martian Mono", ui-monospace, monospace';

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
const radius = (n: AtlasNode, k: number): number => Math.max(n.size === 'landmark' ? 6 : 3.5, RADIUS[n.size] * k);

/** Den node, der ligger under et punkt på skærmen (til et tryk), eller null. */
export function nodeAt(v: AtlasView, w: number, h: number, px: number, py: number): AtlasNode | null {
  let best: AtlasNode | null = null, top = Infinity;
  for (const n of ATLAS_NODES) {
    const d = Math.hypot(sx(v, w, n.x * UNIT) - px, sy(v, h, n.y * UNIT) - py), reach = Math.max(radius(n, v.k) + 8, 20);
    if (d <= reach && d < top) { top = d; best = n; }
  }
  return best;
}

// ---------- baggrunden: nebula og stjerner, tegnet én gang ----------
let nebula: HTMLCanvasElement | null = null;
function getNebula(): HTMLCanvasElement {
  if (nebula) return nebula;
  const c = document.createElement('canvas');
  c.width = 320; c.height = 364;
  const x = c.getContext('2d')!;
  // Skærene ligger i kortets egne forhold: indigo om centrum, mørk teal mod øst og vest, og dæmpet lilla mod nord (randen) og syd.
  const blob = (cx: number, cy: number, r: number, col: string): void => {
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
  };
  blob(160, 226, 120, 'rgba(58, 52, 150, .42)');
  blob(262, 196, 96, 'rgba(22, 96, 104, .30)');
  blob(52, 240, 100, 'rgba(24, 84, 108, .26)');
  blob(150, 46, 110, 'rgba(96, 48, 132, .34)');
  blob(92, 330, 84, 'rgba(84, 44, 118, .24)');
  blob(250, 320, 70, 'rgba(44, 40, 128, .26)');
  blob(40, 96, 70, 'rgba(30, 70, 110, .18)');
  nebula = c;
  return c;
}
interface Star { x: number; y: number; s: number; a: number; ph: number; sp: number }
let stars: Star[] | null = null;
function getStars(): Star[] {
  if (stars) return stars;
  // En fast lille generator, så stjernerne står samme sted hver gang.
  let seed = 20261204;
  const rnd = (): number => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  stars = Array.from({ length: 420 }, () => ({
    x: BOUNDS.x0 - 300 + rnd() * (BOUNDS.x1 - BOUNDS.x0 + 600), y: BOUNDS.y0 - 300 + rnd() * (BOUNDS.y1 - BOUNDS.y0 + 600),
    s: rnd() < 0.12 ? 2 : 1, a: 0.25 + rnd() * 0.55, ph: rnd() * 6.28, sp: 0.6 + rnd() * 1.6,
  }));
  return stars;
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

type Ctx = CanvasRenderingContext2D;
function path(c: Ctx, n: AtlasNode, x: number, y: number, r: number): void {
  c.beginPath();
  if (n.size === 'landmark') {
    const d = r * 1.22;
    c.moveTo(x, y - d); c.lineTo(x + d, y); c.lineTo(x, y + d); c.lineTo(x - d, y); c.closePath();
  } else c.arc(x, y, r, 0, Math.PI * 2);
}
function pill(c: Ctx, text: string, x: number, y: number, fs: number, stroke: string, ink: string, fill = 'rgba(10, 9, 22, .9)'): void {
  c.font = `700 ${fs}px ${MONO}`;
  const w = c.measureText(text).width + fs * 1.1, h = fs + 5.5;
  c.beginPath();
  c.roundRect(Math.round(x - w / 2) + .5, Math.round(y - h / 2) + .5, Math.round(w), Math.round(h), h / 2);
  c.fillStyle = fill; c.fill();
  c.lineWidth = 1; c.strokeStyle = stroke; c.stroke();
  c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, x, y + .5);
}

export interface AtlasDraw {
  /** Den node, hvis ark er åbent (den får en lys ring). */
  selected?: string | null;
  /** Tiden i sekunder, til de små bevægelser (puls i det, der kan angribes, og rutens streger, der løber). */
  t: number;
  still?: boolean;
}

/** Tegner hele kortet. Canvasset følger sin egen størrelse på skærmen. */
export function drawAtlas(canvas: HTMLCanvasElement, s: GameState, v: AtlasView, o: AtlasDraw): void {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(2.5, window.devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr);
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  const c = canvas.getContext('2d');
  if (!c) return;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const k = v.k, t = o.still ? 0 : o.t, X = (x: number): number => sx(v, w, x), Y = (y: number): number => sy(v, h, y);
  const zoom = Math.max(0.6, Math.min(1.35, k / ZOOM.home));

  // ----- himlen -----
  c.fillStyle = NIGHT;
  c.fillRect(0, 0, w, h);
  c.imageSmoothingEnabled = true;
  const nx0 = BOUNDS.x0 - 350, ny0 = BOUNDS.y0 - 350, nw = BOUNDS.x1 - BOUNDS.x0 + 700, nh = BOUNDS.y1 - BOUNDS.y0 + 700;
  c.drawImage(getNebula(), X(nx0), Y(ny0), nw * k, nh * k);
  for (const st of getStars()) {
    // Stjernerne ligger lidt bag kortet, så de flytter sig en anelse langsommere end noderne.
    const px = w / 2 + (st.x - v.x * 0.88) * k, py = h / 2 + (st.y - v.y * 0.88) * k;
    if (px < -2 || py < -2 || px > w + 2 || py > h + 2) continue;
    c.globalAlpha = st.a * (0.65 + 0.35 * Math.sin(t * st.sp + st.ph));
    c.fillStyle = st.s > 1 ? '#dcd6ff' : '#a9a2dc';
    c.fillRect(Math.round(px), Math.round(py), st.s, st.s);
  }
  c.globalAlpha = 1;

  // ----- astrolabiet: en ring om hvert bånd, med små streger som på en skive -----
  const ox = X(0), oy = Y(0);
  [4.95, 8.05, 11.75, 16.8].forEach((ru, i) => {
    const r = ru * UNIT * k;
    c.beginPath(); c.arc(ox, oy, r, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(160, 150, 240, .11)'; c.lineWidth = 1; c.stroke();
    c.beginPath(); c.arc(ox, oy, r + 7 * k, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(160, 150, 240, .05)'; c.stroke();
    if (k < 0.2) return;
    c.beginPath();
    const step = i % 2 ? 5 : 10;
    for (let a = 0; a < 360; a += step) {
      const rad = (a * Math.PI) / 180, len = (a % 30 === 0 ? 9 : 4) * Math.min(1.2, k / 0.5), ca = Math.cos(rad), sa = Math.sin(rad);
      c.moveTo(ox + ca * r, oy + sa * r); c.lineTo(ox + ca * (r - len), oy + sa * (r - len));
    }
    c.strokeStyle = 'rgba(160, 150, 240, .13)'; c.stroke();
  });
  c.beginPath();
  for (let a = 0; a < 8; a++) {
    const rad = (a * Math.PI) / 4 + Math.PI / 8;
    c.moveTo(ox + Math.cos(rad) * 4.95 * UNIT * k, oy + Math.sin(rad) * 4.95 * UNIT * k);
    c.lineTo(ox + Math.cos(rad) * 16.8 * UNIT * k, oy + Math.sin(rad) * 16.8 * UNIT * k);
  }
  c.strokeStyle = 'rgba(160, 150, 240, .035)'; c.stroke();

  // ----- stierne -----
  const state = new Map<string, NodeState>(ATLAS_NODES.map(n => [n.id, nodeState(s, n.id)]));
  c.lineCap = 'round';
  const seg = (a: AtlasNode, b: AtlasNode): void => { c.beginPath(); c.moveTo(X(a.x * UNIT), Y(a.y * UNIT)); c.lineTo(X(b.x * UNIT), Y(b.y * UNIT)); c.stroke(); };
  // Først det, der ligger i tågen (svage prikker), så det, der kan angribes (violet), og øverst de erobrede tråde (mint).
  c.setLineDash([0.01, 7 * zoom]); c.lineWidth = 1.6 * zoom; c.strokeStyle = 'rgba(132, 124, 200, .30)';
  for (const [ia, ib] of ATLAS_LINKS) {
    const sa = state.get(ia)!, sb = state.get(ib)!;
    if (sa === 'conquered' || sb === 'conquered') continue;
    seg(atlasNode(ia), atlasNode(ib));
  }
  c.setLineDash([]);
  c.lineWidth = 1.7 * zoom; c.strokeStyle = VIOLET; c.globalAlpha = .5;
  for (const [ia, ib] of ATLAS_LINKS) {
    const sa = state.get(ia)!, sb = state.get(ib)!;
    if ((sa === 'conquered') === (sb === 'conquered')) continue;
    seg(atlasNode(ia), atlasNode(ib));
  }
  for (const pass of [0, 1]) {
    c.lineWidth = (pass ? 2.8 : 8) * zoom; c.strokeStyle = MINT; c.globalAlpha = pass ? .95 : .16;
    for (const [ia, ib] of ATLAS_LINKS) if (state.get(ia) === 'conquered' && state.get(ib) === 'conquered') seg(atlasNode(ia), atlasNode(ib));
  }
  c.globalAlpha = 1;

  // ----- ruterne: fra en helt gennem dens kø -----
  s.heroes.forEach((hero, i) => {
    if (!hero.queue.length) return;
    const hue = HERO_HUES[i % HERO_HUES.length]!, ids = [hero.target, ...hero.queue];
    c.beginPath();
    ids.forEach((id, n) => { const d = atlasNode(id), px = X(d.x * UNIT), py = Y(d.y * UNIT); if (n) c.lineTo(px, py); else c.moveTo(px, py); });
    c.setLineDash([7 * zoom, 6 * zoom]); c.lineDashOffset = -t * 22;
    c.lineWidth = 5.5 * zoom; c.strokeStyle = NIGHT; c.globalAlpha = .7; c.stroke();
    c.lineWidth = 2.4 * zoom; c.strokeStyle = hue; c.globalAlpha = 1; c.stroke();
  });
  c.setLineDash([]); c.lineDashOffset = 0;

  // ----- noderne -----
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.6), labels = k >= 0.36, fs = Math.max(8.5, Math.min(11, 9.5 * zoom));
  const texts: (() => void)[] = [];
  for (const n of ATLAS_NODES) {
    const x = X(n.x * UNIT), y = Y(n.y * UNIT), r = radius(n, k);
    if (x < -90 || y < -90 || x > w + 90 || y > h + 90) continue;
    const st = state.get(n.id)!, rank = nodeRank(s, n.id), max = nodeMax(n), full = st === 'conquered' && rank >= max;
    const hue = st === 'conquered' ? (full ? GOLD : MINT) : st === 'open' ? RED : st === 'beacon' ? GOLD : '#2f2a5c';
    // Skæret: roligt om det erobrede, pulserende om det, der kan angribes, og et fjernt fyrtårn om en Landmark i tågen.
    if (st !== 'fog') {
      const g = r * (st === 'open' ? 2.5 + pulse * 0.5 : st === 'beacon' ? 2.8 + pulse * 0.6 : full ? 2.5 : 2.2);
      c.globalAlpha = st === 'open' ? .5 + pulse * .35 : st === 'beacon' ? .28 + pulse * .22 : full ? .6 : .42;
      c.drawImage(glow(hue), x - g, y - g, g * 2, g * 2);
      c.globalAlpha = 1;
    }
    path(c, n, x, y, r);
    // Bunden under ikonet er en anelse lysere i midten (version 85), så mørke ikoner som Armor og Crit står frem på telefonen.
    if (st === 'fog') c.fillStyle = '#131129';
    else {
      const inner = c.createRadialGradient(x, y - r * 0.15, 0, x, y, r);
      inner.addColorStop(0, st === 'open' ? '#4a2c44' : st === 'beacon' ? '#2c2750' : '#34446b');
      inner.addColorStop(1, st === 'open' ? '#22131f' : st === 'beacon' ? '#1b1730' : '#1a2338');
      c.fillStyle = inner;
    }
    c.fill();
    // Bonus-ikonet, klippet til nodens form. I tågen er der intet at se.
    const img = st === 'fog' || r < 7 ? null : atlasImg(nodeIcon(n));
    if (img) {
      c.save();
      path(c, n, x, y, Math.max(1, r - Math.max(2, 3.2 * k)));
      c.clip();
      // Et maleri fylder noden ud. Et ikon og en boss' figur står frit inde i den (nodeIconFit), så man kan se, hvad det er.
      const ir = (n.size === 'landmark' ? r * 0.98 : r) * nodeIconFit(n), big = Math.max(img.naturalWidth, img.naturalHeight), sc = (ir * 2) / big, iw = img.naturalWidth * sc, ih = img.naturalHeight * sc;
      c.imageSmoothingEnabled = sc < 1;
      c.globalAlpha = st === 'beacon' ? .5 : st === 'open' ? .9 : 1;
      c.drawImage(img, x - iw / 2, y - ih / 2, iw, ih);
      c.restore();
      c.globalAlpha = 1;
    }
    path(c, n, x, y, r);
    c.lineWidth = (st === 'fog' ? 1.2 : n.size === 'small' ? 2.3 : 2.7) * Math.max(.7, zoom);
    c.strokeStyle = hue;
    c.globalAlpha = st === 'beacon' ? .85 : 1;
    c.stroke();
    // En Notable har en ring mere uden om sig.
    if (n.size === 'notable') {
      c.beginPath(); c.arc(x, y, r + Math.max(2.5, 5.5 * k), 0, Math.PI * 2);
      c.lineWidth = 1.2 * Math.max(.7, zoom); c.globalAlpha = st === 'fog' ? .8 : .75; c.stroke();
    }
    c.globalAlpha = 1;
    // Der er råd til nodens næste trin: en lille gylden pil op på nodens øverste venstre hjørne (version 85). Heltenes mærker står til højre.
    if (st === 'conquered' && !full && n.size !== 'landmark' && k >= 0.2 && canUpgradeNode(s, n.id)) {
      const ar = Math.max(5.5, Math.min(9, r * 0.42)), ax = x - r * 0.74, ay = y - r * 0.74;
      texts.push(() => {
        c.beginPath(); c.arc(ax, ay, ar, 0, Math.PI * 2);
        c.fillStyle = GOLD; c.shadowColor = GOLD; c.shadowBlur = 6 + pulse * 5; c.fill(); c.shadowBlur = 0;
        c.lineWidth = 1.5; c.strokeStyle = NIGHT; c.stroke();
        c.beginPath(); c.moveTo(ax, ay - ar * 0.52); c.lineTo(ax + ar * 0.5, ay + ar * 0.32); c.lineTo(ax - ar * 0.5, ay + ar * 0.32); c.closePath();
        c.fillStyle = NIGHT; c.fill();
      });
    }
    if (o.selected === n.id) {
      path(c, n, x, y, r + Math.max(5, 9 * k) + (n.size === 'notable' ? 4 * k : 0));
      c.lineWidth = 1.5; c.strokeStyle = 'rgba(240, 234, 255, .9)'; c.stroke();
    }

    // Teksten under noden: trinnet (med en guldprik, når der er råd til det næste), eller det bedste trin i et run. En Landmark har sin label.
    const below = y + (n.size === 'landmark' ? r * 1.22 : n.size === 'notable' ? r + 5.5 * k : r) + fs * 0.95 + 2;
    if (n.size === 'landmark') {
      if (n.label && k >= 0.17) {
        const lf = Math.max(7.5, Math.min(9.5, 8.5 * zoom));
        texts.push(() => pill(c, n.label!, x, below + 1, lf, st === 'fog' ? 'rgba(120, 112, 190, .5)' : hue + (st === 'beacon' ? 'aa' : ''), st === 'conquered' ? '#f0eaff' : st === 'open' ? '#ffd9dc' : '#e2cf8c'));
        // Under navnet står, hvad det er for en Landmark, når det ikke siger sig selv (version 89): en Dungeon eller en af ringenes bosser.
        const kind = isDungeonNode(n) ? 'DUNGEON' : isBossNode(n) ? 'BOSS' : '';
        if (kind && k >= 0.3 && st !== 'fog') {
          const kf = Math.max(6.5, lf - 1.5), ky = below + 1 + lf * 0.5 + 2.75 + kf * 0.5 + 4;
          texts.push(() => {
            c.font = `700 ${kf}px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
            const spaced = kind.split('').join('\u200a');
            c.lineWidth = 3; c.strokeStyle = NIGHT; c.strokeText(spaced, x, ky);
            c.fillStyle = kind === 'BOSS' ? '#ff9aa3' : '#e3c878'; c.globalAlpha = st === 'beacon' ? .8 : 1; c.fillText(spaced, x, ky); c.globalAlpha = 1;
          });
        }
      }
    } else if (labels && st === 'conquered') {
      const text = `${rank}/${max}`;
      texts.push(() => {
        c.font = `700 ${fs}px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.lineWidth = 3; c.strokeStyle = NIGHT; c.strokeText(text, x, below);
        c.fillStyle = full ? GOLD : MINT; c.fillText(text, x, below);
      });
    } else if (labels && st === 'open') {
      // En node, ingen har kæmpet på endnu, viser sit start-level ("Lv 9"), så en ny sti kan vurderes med ét blik (version 89).
      // Efter det første forsøg på en Notable står det bedste trin ("3/15"), og ved erobring talentets trin ("1/4"). En lille node har intet run og viser altid sit level.
      const best = Math.min(runLen(n.id), s.runs.best[n.id] ?? 0);
      const text = best > 0 ? `${best}/${runLen(n.id)}` : `Lv ${mobLevel(n.id)}`;
      texts.push(() => {
        c.font = `700 ${fs}px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.lineWidth = 3; c.strokeStyle = NIGHT; c.strokeText(text, x, below);
        c.fillStyle = '#ff9aa3'; c.fillText(text, x, below);
      });
    }
  }
  for (const draw of texts) draw();

  // ----- heltene og deres kø: et lille mærke med forbogstav på noden, og "#1" til "#3" på køens noder -----
  const badge = Math.max(7, Math.min(10, 9 * zoom));
  const seat = new Map<string, number>();
  s.heroes.forEach((hero, i) => {
    const f = hero.fight, hue = HERO_HUES[i % HERO_HUES.length]!;
    const at = f.mode === 'boss' && f.boss ? nodeOfBoss(f.boss) ?? atlasNode(hero.target) : atlasNode(hero.target);
    const away = f.mode === 'mine' || f.mode === 'dungeon', r = radius(at, k), n = seat.get(at.id) ?? 0;
    seat.set(at.id, n + 1);
    const bx = X(at.x * UNIT) + r * 0.78 - n * badge * 1.5, by = Y(at.y * UNIT) - r * (at.size === 'landmark' ? 0.95 : 0.82);
    c.beginPath(); c.arc(bx, by, badge, 0, Math.PI * 2);
    c.fillStyle = away ? NIGHT : hue; c.fill();
    c.lineWidth = 1.6; c.strokeStyle = away ? hue : NIGHT; c.stroke();
    c.font = `700 ${badge * 1.15}px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = away ? hue : NIGHT;
    c.fillText(hero.name.slice(0, 1).toUpperCase(), bx, by + .5);
    hero.queue.forEach((id, q) => {
      const d = atlasNode(id), rr = radius(d, k), slot = seat.get('q:' + id) ?? 0;
      seat.set('q:' + id, slot + 1);
      pill(c, '#' + (q + 1), X(d.x * UNIT) - rr * 0.8 + slot * badge * 2.4, Y(d.y * UNIT) - rr * 0.86, badge * 0.95, hue, hue);
    });
  });
}
