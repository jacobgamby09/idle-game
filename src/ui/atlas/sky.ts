// Stjernerne og astrolabiet følger udsnittet. De tegnes kun igen ved træk, zoom og ændret skærmstørrelse.
type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

export function sparkle(c: Ctx, x: number, y: number, r: number, color: string): void {
  c.beginPath();
  c.moveTo(x, y - 1.3 * r);
  c.lineTo(x + r * .19, y - r * .2); c.lineTo(x + r, y);
  c.lineTo(x + r * .19, y + r * .2); c.lineTo(x, y + 1.3 * r);
  c.lineTo(x - r * .19, y + r * .2); c.lineTo(x - r, y);
  c.lineTo(x - r * .19, y - r * .2);
  c.closePath();
  c.fillStyle = color; c.fill();
}

function haze(c: Ctx, x: number, y: number, r: number, color: string): void {
  const gradient = c.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, color); gradient.addColorStop(1, color.slice(0, 7) + '00');
  c.fillStyle = gradient;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}

function dial(c: Ctx, r: number, marks: number): void {
  const scale = Math.min(1.25, r / 160);
  for (const inset of [0, 4, 15]) {
    c.beginPath(); c.arc(0, 0, r - inset * scale, 0, TAU);
    c.lineWidth = inset ? .65 : .9;
    c.strokeStyle = inset ? '#e5bf7440' : '#dfbd7b70'; c.stroke();
  }
  c.beginPath();
  for (let i = 0; i < marks; i++) {
    const angle = TAU * i / marks, dx = Math.cos(angle), dy = Math.sin(angle);
    const len = (i % 10 === 0 ? 15 : i % 5 === 0 ? 11 : 7) * scale;
    c.moveTo(dx * (r - 4 * scale), dy * (r - 4 * scale));
    c.lineTo(dx * (r - len), dy * (r - len));
  }
  c.lineWidth = .7; c.strokeStyle = '#f5d39977'; c.stroke();
  for (let i = 0; i < marks; i += 20) {
    const angle = TAU * i / marks;
    sparkle(c, Math.cos(angle) * r, Math.sin(angle) * r, 3 * scale, '#ffe7aab0');
  }
}

// Stjernehimlen ligger lidt længere væk end noderne. Den glider langsomt under kortet.
function stars(c: Ctx, w: number, h: number, dx: number, dy: number): void {
  let seed = 233;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const wrap = (v: number, span: number) => ((v % span) + span) % span;
  for (let i = 0; i < w * h / 420; i++) {
    const x = wrap(random() * w + dx, w), y = wrap(random() * h + dy, h);
    const color = i % 7 === 0 ? '#ffd3a7' : '#cddfff';
    if (i % 55 === 0) {
      haze(c, x, y, 10, color + '42');
      sparkle(c, x, y, 1.5 + random() * 1.8, color);
    } else {
      c.globalAlpha = .15 + .63 * random();
      c.beginPath(); c.arc(x, y, .25 + .6 * random(), 0, TAU);
      c.fillStyle = color; c.fill(); c.globalAlpha = 1;
    }
  }
  for (let i = 0; i < 75; i++) {
    const t = random(), x = w * t + (random() - .5) * 86, y = h * (.76 - .48 * t) + (random() - .5) * 140;
    haze(c, x, y, 28 + random() * 54, i % 2 ? '#555bd61c' : '#588ee510');
  }
}

let sky: HTMLCanvasElement | undefined;
let last = '';
export function drawSky(c: Ctx, w: number, h: number, dpr: number, x: number, y: number, k: number): void {
  const key = [w, h, dpr, x, y, k].join('/');
  if (!sky || last !== key) {
    sky ??= document.createElement('canvas');
    const g = sky.getContext('2d')!;
    if (sky.width !== c.canvas.width || sky.height !== c.canvas.height) {
      sky.width = c.canvas.width;
      sky.height = c.canvas.height;
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#080f24'; g.fillRect(0, 0, w, h);
    haze(g, w * .85, h * .31, h * .54, '#292762');
    haze(g, w * .11, h * .66, h * .52, '#0f3c51');
    stars(g, w, h, (x - w / 2) * .22, (y - h / 2) * .22);
    g.translate(x, y);
    const inner = 340 * k, outer = 1680 * k;
    g.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = i * TAU / 16, dx = Math.cos(a), dy = Math.sin(a);
      g.moveTo(inner * .35 * dx, inner * .35 * dy);
      g.lineTo(outer * dx, outer * dy);
    }
    g.lineWidth = .65; g.strokeStyle = '#e5c49428'; g.stroke();
    for (const unit of [204, 221, 464, 479, 560, 708, 920, 1030, 1330, 1510]) {
      g.beginPath(); g.arc(0, 0, unit * k, 0, TAU);
      g.strokeStyle = '#c6cdec38'; g.stroke();
    }
    const distance = Math.hypot(Math.max(-x, x - w, 0), Math.max(-y, y - h, 0));
    const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
    for (const unit of [340, 805, 1175, 1680]) {
      const radius = unit * k;
      if (radius + 8 < distance || radius - 24 > far) continue;
      dial(g, radius, Math.max(80, 20 * Math.round(radius / 23)));
    }
    last = key;
  }
  c.drawImage(sky, 0, 0, w, h);
}
