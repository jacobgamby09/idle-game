// Fire bud på trophy board, tegnet med spillets egne sprites. Brættet i spillet i dag er ét stort lærred,
// der skaleres op. Her er rammer, tekst og former almindelig HTML (skarpt på alle skærme), og kun figurerne er pixel art
// i hele skalaer. Tallene er et eksempel: ?state=early, ?state=mid (standard), ?state=mix eller ?state=gold.
// ?set=vitrine viser fire versioner af Vitrinen i stedet for de fire oprindelige bud, og ?set=ramme viser den polerede metalramme.
import { TIER_NAMES, ZONES, fmt } from '../../src/core/index';
import { enemyArt, heroArt, heroTrophyArt, trophyArt } from '../../src/ui/art/sprites';

const STATES = {
  early: { kills: { slime: 1400, wolf: 950, boar: 420, spider: 260, bear: 130, treant: 40, bat: 0, golem: 0, wraith: 0 }, merges: 14, asc: 1, level: 27, hours: 2.6 },
  mid: { kills: { slime: 12100, wolf: 5600, boar: 5300, spider: 1200, bear: 11400, treant: 5200, bat: 6100, golem: 1400, wraith: 26000 }, merges: 230, asc: 16, level: 56, hours: 20.4 },
  // Alle trin på én gang: guld, sølv, bronze, træ og en, der ikke er optjent.
  mix: { kills: { slime: 12100, wolf: 5600, boar: 1300, spider: 260, bear: 11400, treant: 5200, bat: 1400, golem: 130, wraith: 0 }, merges: 230, asc: 2, level: 41, hours: 9.2 },
  gold: { kills: { slime: 48200, wolf: 31500, boar: 22800, spider: 19400, bear: 64100, treant: 27300, bat: 35900, golem: 41200, wraith: 182000 }, merges: 1240, asc: 87, level: 112, hours: 312 },
} as const;
const S = STATES[(new URLSearchParams(location.search).get('state') ?? 'mid') as keyof typeof STATES] ?? STATES.mid;

const tierOf = (n: number, th: readonly number[]) => th.filter(t => n >= t).length;
const MOB_TH = [100, 1000, 5000, 10000];
const mobTier = (id: string) => tierOf((S.kills as Record<string, number>)[id] ?? 0, MOB_TH);
const count = (id: string) => (S.kills as Record<string, number>)[id] ?? 0;
const setTier = (zone: string) => Math.min(...ZONES.find(z => z.id === zone)!.mobs.map(m => mobTier(m.id)));
const worldTier = Math.min(...ZONES.map(z => setTier(z.id)));
const mergeTier = tierOf(S.merges, [10, 50, 200, 500]), ascTier = tierOf(S.asc, [1, 5, 15, 30]);
const earned = ZONES.reduce((n, z) => n + setTier(z.id) + z.mobs.reduce((k, m) => k + mobTier(m.id), 0), 0) + worldTier + mergeTier + ascTier;
const totalKills = Object.values(S.kills).reduce((a, b) => a + b, 0);
const played = `${Math.floor(S.hours)}h ${String(Math.round((S.hours % 1) * 60)).padStart(2, '0')}m`;
const tierName = (t: number) => (t ? TIER_NAMES[t - 1]! : 'Not yet');
/** Trinnenes farver i UI'et. Træ er gjort mørkere og mere mat end i spillet i dag, så det ikke ligner bronze. */
const TC = ['#5b5285', '#8f6b4f', '#e2893a', '#cfd9ee', '#ffd447'], TD = ['#3a3166', '#5c432f', '#9a5718', '#7f8fb5', '#b98a12'];

// ---------- små hjælpere ----------
function el(tag: string, cls = '', html = ''): HTMLElement {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
}
/** En figur som et lærred i en hel skala, så hver pixel er lige stor og skarp. */
function sprite(src: HTMLCanvasElement, scale: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  c.getContext('2d')!.drawImage(src, 0, 0);
  c.style.width = src.width * scale + 'px'; c.style.height = src.height * scale + 'px';
  c.className = 'px';
  return c;
}
/** Figurens form i én farve (silhuet eller prægning). */
function tint(src: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const x = c.getContext('2d')!;
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  return c;
}
function pips(tier: number): HTMLElement {
  const p = el('span', 'pips');
  for (let i = 0; i < 4; i++) { const d = el('i'); if (i < tier) d.style.background = TC[i + 1]!; p.append(d); }
  return p;
}
const mobArt = (id: string) => enemyArt(id).frames[0]!;
const hero = () => heroArt('#120c22').frames[0]!;
/** Figuren i sine egne farver, eller en silhuet, når trofæet ikke er optjent. */
const own = (art: HTMLCanvasElement, tier: number, scale: number) => sprite(tier ? art : tint(art, '#3a3166'), scale);

function shell(cls: string): { card: HTMLElement; body: HTMLElement } {
  const card = el('section', 'card ' + cls);
  card.append(el('header', 'c-head', `<div><b>TROPHY BOARD</b><span>Warden · World 1</span></div><div class="c-count"><b>${earned}<i> / 60</i></b><span>Aric · Lv ${S.level} · ★${S.asc}</span></div>`));
  const body = el('div', 'c-body');
  card.append(body, el('footer', 'c-foot', `${fmt(totalKills)} kills · ${played} played`));
  return { card, body };
}
function zhead(zone: (typeof ZONES)[number]): HTMLElement {
  const h = el('div', 'zhead', `<span>${zone.name}</span>`);
  h.append(pips(setTier(zone.id)));
  return h;
}

// ---------- A · Vitrine ----------
/** Vitrinen. `version` 0 er det oprindelige bud, og 1 til 4 viser trinnet på hver sin måde (se style.css). */
function vitrine(version = 0): HTMLElement {
  // Version 5 til 7 er den polerede metalramme: indholdet ligger i et mørkt felt (.inner) inde i rammen.
  const framed = version >= 5;
  const { card, body } = shell('va' + (version ? ' v' + version : '') + (framed ? ' fr' : ''));
  const label = (t: number) => el('em', '', (t === 4 ? '★ ' : '') + tierName(t));
  const tile = (cls: string, art: HTMLCanvasElement, t: number, name: string, sub: string) => {
    const e = el('div', cls + ' t' + t), win = el('div', 'win');
    win.append(own(art, t, 3));
    const cap = el('div', 'cap', `<b>${name}</b><span>${sub}</span>`);
    if (!framed) {
      if (t) e.append(label(t));
      e.append(win, cap);
    } else if (version === 6 && cls === 'a-tile') {
      // Ramme med plade: kun figuren og tallet står i det mørke felt, og navn og trin står på metalpladen forneden.
      const inner = el('div', 'inner');
      inner.append(win, el('div', 'cap', `<span>${sub}</span>`));
      e.append(inner, el('div', 'plate', `<b>${name}</b><span>${t ? (t === 4 ? '★ ' : '') + tierName(t) : 'Not yet'}</span>`));
    } else {
      const inner = el('div', 'inner');
      inner.append(win, cap);
      if (t) e.append(label(t));
      e.append(inner);
    }
    return e;
  };
  body.append(tile('a-world', hero(), worldTier, 'World 1 set', worldTier ? 'Every mob at ' + tierName(worldTier) : 'Wood on every mob'));
  for (const z of ZONES) {
    const head = el('div', 'zhead', `<span>${z.name}</span>`), st = setTier(z.id);
    head.append(el('span', 'setchip t' + st, st ? 'SET · ' + tierName(st).toUpperCase() : 'NO SET'));
    const grid = el('div', 'a-grid');
    for (const m of z.mobs) grid.append(tile('a-tile', mobArt(m.id), mobTier(m.id), m.name, count(m.id) ? fmt(count(m.id)) : '—'));
    body.append(head, grid);
  }
  const two = el('div', 'a-two');
  for (const [name, n, t] of [['Merges', S.merges, mergeTier], ['Ascensions', S.asc, ascTier]] as const) {
    const st = el('div', 'a-stat t' + t), box = framed ? el('div', 'inner') : st;
    const left = el('div', '', `<b>${name}</b>`);
    left.append(el('br'), pips(t));
    box.append(left, el('span', '', fmt(n)));
    if (framed) st.append(box);
    if (t) st.prepend(label(t));
    two.append(st);
  }
  body.append(two);
  return card;
}

// ---------- B · Medaljer ----------
function coin(size: number, tier: number, art: HTMLCanvasElement | string, scale = 3): HTMLElement {
  const c = el('div', 'coin t' + tier);
  c.style.width = c.style.height = size + 'px';
  if (typeof art === 'string') c.append(el('span', 'glyph', art));
  else c.append(sprite(tint(art, TD[tier]!), scale));
  return c;
}
function medals(): HTMLElement {
  const { card, body } = shell('vb');
  const item = (c: HTMLElement, name: string, sub: string, tier: number) => {
    const i = el('div', 'b-item t' + tier);
    i.append(c, el('b', '', name), el('span', '', sub));
    return i;
  };
  const top = el('div', 'b-top');
  top.append(
    item(coin(62, mergeTier, '◆'), 'Merges', fmt(S.merges), mergeTier),
    item(coin(108, worldTier, hero(), 4), 'World 1', tierName(worldTier), worldTier),
    item(coin(62, ascTier, '★'), 'Ascensions', fmt(S.asc), ascTier),
  );
  body.append(top);
  for (const z of ZONES) {
    const row = el('div', 'b-row');
    for (const m of z.mobs) { const t = mobTier(m.id); row.append(item(coin(78, t, mobArt(m.id)), m.name, count(m.id) ? fmt(count(m.id)) : '—', t)); }
    body.append(zhead(z), row);
  }
  return card;
}

// ---------- C · Hylde ----------
function shelves(): HTMLElement {
  const { card, body } = shell('vc');
  const top = el('div', 'c-top');
  const side = (name: string, n: number, t: number, right: boolean) => {
    const s = el('div', 'c-side t' + t + (right ? ' r' : ''), `<span>${name}</span><b>${fmt(n)}</b>`);
    s.append(pips(t));
    return s;
  };
  const h = el('div', 'c-hero t' + worldTier);
  h.append(sprite(heroTrophyArt(worldTier), 4), el('div', 'plinth', 'WORLD 1'));
  top.append(side('Merges', S.merges, mergeTier, false), h, side('Ascensions', S.asc, ascTier, true));
  body.append(top);
  for (const z of ZONES) {
    const row = el('div', 'c-row'), cap = el('div', 'c-cap');
    for (const m of z.mobs) {
      const t = mobTier(m.id);
      row.append(sprite(trophyArt(m.id, t), 3));
      const c = el('div', 't' + t, count(m.id) ? fmt(count(m.id)) : '—');
      c.append(pips(t));
      cap.append(c);
    }
    body.append(zhead(z), row, cap);
  }
  return card;
}

// ---------- D · Scorecard ----------
function scorecard(): HTMLElement {
  const card = el('section', 'card vd');
  card.append(el('header', 'd-head', `<div><small>TROPHY BOARD</small><b>${earned}<i> / 60</i></b></div><span class="t${worldTier}">Warden · World 1<b>${worldTier ? tierName(worldTier) + ' set' : 'No set yet'}</b>Aric · Lv ${S.level} · ★${S.asc}</span>`));
  const all = [...ZONES.flatMap(z => z.mobs.map(m => mobTier(m.id))), mergeTier, ascTier];
  const bars = el('div', 'd-bars');
  for (let t = 4; t >= 1; t--) bars.append(el('div', 'd-bar t' + t, `<b>${all.filter(x => x === t).length}</b>${tierName(t)}`));
  card.append(bars);
  const list = el('div', 'd-list');
  const row = (art: HTMLElement, name: string, t: number, n: number) => {
    const r = el('div', 'd-r t' + t);
    const b = el('b', '', name + (t ? `<small>${tierName(t)}</small>` : ''));
    r.append(art, b, pips(t), el('span', '', n ? fmt(n) : '—'));
    return r;
  };
  for (const z of ZONES) {
    list.append(Object.assign(zhead(z), { className: 'zhead d-z' }));
    for (const m of z.mobs) { const t = mobTier(m.id); list.append(row(own(mobArt(m.id), t, 2), m.name, t, count(m.id))); }
  }
  list.append(el('div', 'zhead d-z', '<span>Activities</span>'));
  list.append(row(el('span'), 'Merges', mergeTier, S.merges), row(el('span'), 'Ascensions', ascTier, S.asc));
  card.append(list, el('footer', 'c-foot', `${fmt(totalKills)} kills · ${played} played`));
  return card;
}

const root = document.getElementById('root')!;
const VITRINES: [string, string, string, () => HTMLElement][] = [
  ['a1', 'A1 · Bånd', 'Feltet er tonet i trinnets farve, og trinnet står på et bånd øverst.', () => vitrine(1)],
  ['a2', 'A2 · Sokkel', 'Neutrale felter, og figuren står på en sokkel i trinnets metal.', () => vitrine(2)],
  ['a3', 'A3 · Metalramme', 'En ramme i metal, der bliver tykkere og rigere for hvert trin.', () => vitrine(3)],
  ['a4', 'A4 · Fuld farve', 'Hele feltet er i trinnets metal som et samlekort, med figuren i et mørkt vindue.', () => vitrine(4)],
];
const FRAMES: [string, string, string, () => HTMLElement][] = [
  ['m1', 'M1 · Poleret ramme', 'En blank ramme hele vejen rundt. Trinnet står præget i rammens underkant.', () => vitrine(5)],
  ['m2', 'M2 · Ramme med plade', 'En tyndere ramme og en plade i metal forneden med navn og trin.', () => vitrine(6)],
  ['m3', 'M3 · Tyk ramme med nitter', 'En bred ramme med nitter i hjørnerne fra bronze, og guld får en stjerne.', () => vitrine(7)],
  ['a4', 'A4 · Fuld farve (til sammenligning)', 'Den, du bedst kunne lide, men som måske er for meget.', () => vitrine(4)],
];
const VARIANTS: [string, string, string, () => HTMLElement][] = [
  ['a', 'A · Vitrine', 'Indrammede felter. Figurerne har deres egne farver, og rammen viser trinnet.', () => vitrine()],
  ['b', 'B · Medaljer', 'Runde mønter i trinnets metal med figuren præget i midten.', medals],
  ['c', 'C · Hylde', 'Statuetter i metal på rene hylder, uden mursten, skær og glimt.', shelves],
  ['d', 'D · Scorecard', 'Et stramt, typografisk kort med små figurer og prikker for trin.', scorecard],
];
const SET = new URLSearchParams(location.search).get('set');
for (const [id, title, text, build] of SET === 'vitrine' ? VITRINES : SET === 'ramme' ? FRAMES : VARIANTS) {
  const col = el('div', 'col');
  col.id = 'variant-' + id;
  col.append(el('h2', '', title), el('p', '', text), build());
  root.append(col);
}
