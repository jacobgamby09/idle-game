// Figurerne i spillet som pixel art, tegnet som tekstgitre. Stilen er "Blend, baseline":
// konturer i biomets skyggefarve, helten i kølig mint og fjender i varme farver.
// Tegn: o kontur · a skygge · b grundfarve · c lys · e øje · d/f ekstra farver · x heltens farve · s hud · m/n metal
import { bossDef, foeLook, mobDef, type RareKind, type SlotId } from '../../core/index';
import { shadowOf } from './biomes';
import { mirror, mix, mk, raster, rasterFlat, type Pal } from './pixels';

const E = '................';

// ---------- helten (16 × 16) ----------
const HERO_TOP = [
  '......xxx.......',
  '.....oooooo.....',
  '....ommmmmmo.o..',
  '....ommmmmmooco.',
  '....onnooeoooco.',
  '....onmmmmmooco.',
  '.....onnnno.oco.',
  '...oxxxxxxoooco.',
  '..oxbbbbbbbonnno',
  '..oxbbbbbbbbsao.',
  '..oxabbbbbbooo..',
  '..oxoaaaaaao....',
  '...oonnonno.....',
];
const HERO = [
  [...HERO_TOP, '....onnonno.....', '....oaaoaao.....', '....oooooooo....'],
  [...HERO_TOP, '...onnoo.onno...', '...oaao..oaao...', '...oooo..ooooo..'],
];
const HERO_PAL: Pal = { m: '#d9dcea', n: '#8a8fb5', e: '#ffffff', x: '#4fe0a8', b: '#3f46a0', a: '#2b2c68', s: '#f2c4a0', c: '#fff0c8' };
export const HERO_COLORS = ['#4fe0a8', '#d9dcea'];
/**
 * Hver helt har sine egne farver på fjer og dragt, så de kan skelnes i banen: helt nr. 1 i mint og indigo, nr. 2 i blå og petrol.
 * Alle er kølige (Blendens regel: helten i kølige farver, fjender i varme). Pladsholdere.
 */
const HERO_VARIANTS: Pal[] = [{}, { x: '#7fb2ff', b: '#2c7f86', a: '#1c5560' }];
const heroPal = (variant: number): Pal => ({ ...HERO_PAL, ...HERO_VARIANTS[variant % HERO_VARIANTS.length] });

// ---------- mobs (16 × 16, vender mod venstre) ----------
const SLIME_LOW = [
  'obboebbbboebbbbo',
  'obboebbbboebbbbo',
  'obbbbbbbbbbbbbbo',
  'oabbbbbbbbbbbbao',
  '.oaaaaaaaaaaaao.',
  '..oooooooooooo..',
];
const SLIME = [
  [E, E, E, E, E, '.....oooooo.....', '...oobbbbbboo...', '..obbccbbbbbbo..', '.obbcbbbbbbbbbo.', '.obbbbbbbbbbbbo.', ...SLIME_LOW],
  [E, E, E, E, E, E, '....oooooooo....', '..oobbbbbbbboo..', '.obbccbbbbbbbbo.', 'obbcbbbbbbbbbbbo', ...SLIME_LOW],
];
const WOLF = [
  E, E, E, E,
  '..o.o...........',
  '.obobo..........',
  '.obbbbo.......o.',
  'obbebbbooooooobo',
  'occbbbbbbbbbbbbo',
  '.oocccbbbbbbbbao',
  '...occbbbbbbbaao',
  '...ocbbbaaabbao.',
  '...obboooooobbo.',
  '...obbo....obbo.',
  '...oabo....oabo.',
  '...oooo....oooo.',
];
const BOAR = [
  E, E, E, E,
  '......oooooo....',
  '....oobbbbbboo..',
  '..oobbbbbbbbbbo.',
  '.obbbbbbbbbbbbbo',
  'obebbbbbbbbbbbbo',
  'obbbbbbbbbbbbbbo',
  'occbbbbbbbbbbbao',
  'odcobbbbbbbbbaao',
  '.oooabbbbbbbaao.',
  '...oabooooabao..',
  '...oao....oao...',
  '...ooo....ooo...',
];
const SPIDER = [
  E, E, E, E, E,
  '..oo..oooo..oo..',
  '.o..oobbbboo..o.',
  'o..obbbbbbbbo..o',
  'o.obebbebbbbbo.o',
  '.oobbbbbbbbbboo.',
  'o.obbbccbbbbbo.o',
  'o..obbbbbbbbo..o',
  'o...oabbbbao...o',
  '.o...oooooo...o.',
  '.o............o.',
  'oo............oo',
];
const BEAR = [
  '..oo......oo....',
  '.obbo....obbo...',
  '.obboooooobbo...',
  '..obbbbbbbbo....',
  '.obbbbbbbbbbo...',
  '.oboebbbboebo...',
  '.obbbccccbbbo...',
  '.obbbcoocbbbo...',
  '..obbccccbbo....',
  '.oobbbbbbbboo...',
  'obbabbbbbbabbo..',
  'obbabbbbbbabbo..',
  'obbabbbbbbabbo..',
  '.ooabbbbbbaoo...',
  '..oaaao.oaaao...',
  '..ooooo.ooooo...',
];
const TREANT = [
  '.....oooooo.....',
  '...oodddddoo....',
  '..odddfdddddo...',
  '.odddddddfdddo..',
  '.odfdddddddddo..',
  '.oddddddfddddo..',
  '..oodddddddoo...',
  '....oobbbboo....',
  '.oo.obebbebo.oo.',
  '..ooabbbbbboo...',
  '....oabooobo....',
  '....oabbbbbo....',
  '....oabbbbbo....',
  '...ooabbbbboo...',
  '..oaaoabbboaao..',
  '..oooooooooooo..',
];
const BAT = [
  [
    E, E,
    'o..............o',
    'oo....o..o....oo',
    'obo...oooo...obo',
    'obbo.obbbbo.obbo',
    'obbbooebbeoobbbo',
    'oabbbbbbbbbbbbao',
    '.oabbbbccbbbbao.',
    '.oaoabbccbbaoao.',
    '..o.oobbbboo.o..',
    '......oooo......',
    E, E, E, E,
  ],
  [
    E, E, E,
    '......o..o......',
    '......oooo......',
    '.....obbbbo.....',
    '.oooooebbeooooo.',
    'obbbbbbbbbbbbbbo',
    'obbabbbccbbbabbo',
    'obaoabbccbbaoabo',
    'oao.oobbbboo.oao',
    'oo....oooo....oo',
    'o..............o',
    E, E, E,
  ],
];
const GOLEM = [
  '.....oooooo.....',
  '.....obbbbo.....',
  '.....oebbeo.....',
  '.....oabbao.....',
  '.oooooooooooooo.',
  'obbbobbbbbbobbbo',
  'obbaobbddbbobbao',
  'obbaobbddbbobbao',
  'obbaoabbbbaobbao',
  'obbaoooooooobbao',
  'obbaoabooabobbao',
  'oaaaoabooaboaaao',
  '.ooooabooaboooo.',
  '....oabooabo....',
  '...oaabooaabo...',
  '...oooooooooo...',
];
const WRAITH = [
  '.....oooooo.....',
  '...oobbbbbboo...',
  '..obbbbbbbbbbo..',
  '..obaaaaaabbbo..',
  '.obaeeaaeeaabbo.',
  '.obaaaaaaaaabbo.',
  '.obbaaaaaaabbbo.',
  '.obbbbbbbbbbbbo.',
  'obbcbbbbbbbbbbbo',
  'obbcbbbbbbbbbbbo',
  'obbbbbbbbbbbbbbo',
  'obbbbbbbbbbbbbbo',
  '.obbbbbbbbbbbbo.',
  '.obbobbbobbbobo.',
  '..oo.obo.obo.o..',
  '......o...o.....',
];

// ---------- bosser (24 × 24, set forfra; kun venstre halvdel er tegnet og spejles) ----------
const BRUTE = mirror([
  '............',
  '.oo.........',
  'oddo........',
  'odddo...oooo',
  '.odddooobbbb',
  '..oddobbbbbb',
  '...oobbbbbbb',
  '...obbbbbbbb',
  '...obbeobbbb',
  '...obbbbbbcc',
  '...oabbbbccc',
  '..odabbbcooc',
  '..odoabbcccc',
  '.ooooaabbccc',
  'obbbooaaoooo',
  'obbbbbooabbb',
  'obbbbbbobbbb',
  'oabbbbbobbbb',
  'oaabbbbobbbb',
  '.oaabbboabbb',
  '..oooooaabbb',
  '...oaaboaabb',
  '...oaabooooo',
  '...ooooo....',
]);
const ELDER = mirror([
  '.......ooooo',
  '....oooddddd',
  '..oodddddfdd',
  '.oddfddddddd',
  'odddddddfddd',
  'oddddfdddddd',
  'odfddddddfdd',
  'oddddddfdddd',
  '.odddfdddddd',
  '..oodddddfdd',
  '....oooodddd',
  '.oo....obbbb',
  'obbo...obbbb',
  '.obbo.oabbbb',
  '..obbooabeob',
  '...obbbabbbb',
  '....oooabbbb',
  '......oabbbo',
  '......oabboo',
  '......oabbbb',
  '.....ooabbbb',
  '...ooaaabbbb',
  '.ooaaoaaabbb',
  'oooooooooooo',
]);
const WYRM = mirror([
  '............',
  '..o.........',
  '.odo........',
  '.oddo...oooo',
  '..oddo.obbbb',
  '...oddobbbbb',
  '....oobbbbbb',
  '...oabbbbbbb',
  '..oabbeebbbb',
  '..oabbeebbbb',
  '..oabbbbbbbc',
  '...oabbbbbcc',
  '...oabbbobcc',
  '....oabbbccc',
  '....oadbdbdb',
  '....oaoooooo',
  '.....oaccccc',
  '.....oabcccc',
  '....oabbcccc',
  '....oabbcccc',
  '...oabbbcccc',
  '...oabbbcccc',
  '..oaabbbcccc',
  '..oooooooooo',
]);
const WARDEN = mirror([
  '.........ooo',
  '........oddd',
  '.......ooddd',
  '......oommmm',
  '.....ommmmmm',
  '.....omnnnnn',
  '.....oneeeee',
  '.....omnnnnn',
  '.....ommmmno',
  '..oooonmmmno',
  '.ommmoonnnno',
  'ommmmmoooooo',
  'omnnmmobbbbd',
  'onnnmmobbbdd',
  '.ooonmobbbbd',
  '..omnoobbbbc',
  '..omnoabbbbc',
  '..omnoabbbbc',
  '..oommoooooc',
  '...oooannnoc',
  '....oannnnoc',
  '....oannnnoc',
  '...oaannnooc',
  '...oooooooo.',
]);

interface EnemyDef {
  frames: readonly string[][];
  pal: Pal;
  /** Hvor højt figuren svæver over jorden, og hvor meget den vipper. */
  lift?: number;
  bob?: number;
  /** Billeder pr. sekund, når figuren har flere billeder. */
  fps?: number;
}
const ENEMIES: Record<string, EnemyDef> = {
  // Meadow
  slime: { frames: SLIME, pal: { b: '#f29a4a', a: '#c9573f', c: '#ffd98a', e: '#ffffff' }, fps: 3 },
  wolf: { frames: [WOLF], pal: { b: '#c96a4a', a: '#8a3f44', c: '#f2b890', e: '#ffe27a' } },
  boar: { frames: [BOAR], pal: { b: '#8f4a52', a: '#5f2f45', c: '#d99a7a', d: '#fff0c8', e: '#ffe27a' } },
  'meadow-boss': { frames: [BRUTE], pal: { b: '#b5533f', a: '#7a2f45', c: '#e8a37a', d: '#fff0c8', e: '#ffe27a' } },
  // Forest
  spider: { frames: [SPIDER], pal: { b: '#c9404f', a: '#7a2648', c: '#ff9a7a', e: '#ffe27a' } },
  bear: { frames: [BEAR], pal: { b: '#b0603f', a: '#7a3a3f', c: '#f0c08a', e: '#ffffff' } },
  treant: { frames: [TREANT], pal: { b: '#a86a3f', a: '#6a3f3a', d: '#e8902f', f: '#ffd25a', e: '#fff1a8' } },
  'forest-boss': { frames: [ELDER], pal: { b: '#8f5a3a', a: '#5f3540', d: '#e8902f', f: '#ffd25a', e: '#fff1a8' } },
  // Caves
  bat: { frames: BAT, pal: { b: '#e0607a', a: '#8a3068', c: '#ffb0a8', e: '#fff1a8' }, lift: 7, bob: 1.5, fps: 7 },
  golem: { frames: [GOLEM], pal: { b: '#c9825a', a: '#7a4a52', d: '#ffe27a', e: '#ffe27a' } },
  wraith: { frames: [WRAITH], pal: { b: '#d0569a', a: '#7a2f78', c: '#ff9ac0', e: '#fff1a8' }, lift: 2, bob: 1 },
  'caves-boss': { frames: [WYRM], pal: { b: '#c9415f', a: '#7a2458', c: '#ffb08a', d: '#fff5d6', e: '#ffe27a' } },
  'warden-1': { frames: [WARDEN], pal: { m: '#aeb4d6', n: '#6a6f9c', b: '#3a2a55', a: '#2a1e44', d: '#ff7a4a', e: '#ffd24a', c: '#f2f4ff' } },
};

// Tjek, at alle gitre er kvadratiske (16 × 16 eller 24 × 24). En skæv række ville forskyde figuren.
for (const [id, d] of Object.entries({ ...ENEMIES, hero: { frames: HERO, pal: {} } })) {
  d.frames.forEach((f, i) => {
    if (f.some(r => r.length !== f.length)) console.warn('Sprite har forkert størrelse:', id, i, f.length, f.map(r => r.length).join(','));
  });
}

export interface EnemyArt {
  frames: HTMLCanvasElement[];
  /** Hvid udgave til blink, når figuren bliver ramt. */
  flash: HTMLCanvasElement;
  size: number;
  lift: number;
  bob: number;
  fps: number;
  /** To af figurens farver, til gnister når den dør. */
  colors: [string, string];
  /** Et skær om figuren, ét billede pr. frame og 1 pixel større hele vejen rundt. Kun en Elite og en Golden Mob har det. */
  aura?: HTMLCanvasElement[];
}

// En Elite og en Golden Mob er den samme 16 × 16-figur i en anden palet med et skær om sig (Jacobs valg 24. nov. 2026).
// Eliten er figurens egne farver trukket mod violet med røde øjne, så den stadig er samme mob. Golden Mob er forgyldt.
const ELITE_RAMP = ['', '#3a1d6e', '#6b34c9', '#a86bff', '#f0d9ff'];
export const RARE_COLORS: Record<RareKind, string> = { elite: '#c48bff', golden: '#ffe27a' };
function rarePal(pal: Pal, rare: RareKind): Pal {
  if (rare === 'golden') return metalPal(pal, TROPHY_RAMPS[4]!);
  const v = metalPal(pal, ELITE_RAMP), out: Pal = {};
  for (const k of Object.keys(pal)) out[k] = k === 'e' ? '#ff5a6a' : mix(pal[k]!, v[k]!, 0.6);
  return out;
}
/** Figurens omrids i én farve, skubbet én pixel ud til alle fire sider. */
function auraOf(c: HTMLCanvasElement, col: string): HTMLCanvasElement {
  const t = tinted(c, col), s = mk(c.width + 2, c.height + 2);
  for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]] as const) s.x.drawImage(t, dx, dy);
  return s.c;
}

const enemyCache = new Map<string, EnemyArt>();
function zoneOfEnemy(id: string): string {
  try { return mobDef(id).zone; } catch { /* ikke en mob */ }
  try { return bossDef(id).zone; } catch { return 'meadow'; }
}
/** Grafikken for en mob eller boss. Ukendte id'er får Slime, så nye fjender kan spilles, før de er tegnet. `rare` giver mobben som en Elite eller en Golden Mob. */
export function enemyArt(id: string, rare?: RareKind | null): EnemyArt {
  const key = rare ? id + ':' + rare : id;
  let art = enemyCache.get(key);
  if (!art) {
    const d = ENEMIES[foeLook(id)] ?? ENEMIES.slime!;
    const pal: Pal = { ...(rare ? rarePal(d.pal, rare) : d.pal), o: shadowOf(zoneOfEnemy(id)) };
    const frames = d.frames.map(f => raster(f, pal));
    art = {
      frames,
      flash: rasterFlat(d.frames[0]!, '#ffffff'),
      size: d.frames[0]!.length,
      lift: d.lift ?? 0,
      bob: d.bob ?? 0,
      fps: d.fps ?? 0,
      colors: rare ? [RARE_COLORS[rare], pal.c ?? pal.b ?? '#ffffff'] : [pal.b ?? '#ffffff', pal.c ?? pal.d ?? '#ffffff'],
    };
    if (rare) art.aura = frames.map(f => auraOf(f, RARE_COLORS[rare]));
    enemyCache.set(key, art);
  }
  return art;
}

export interface HeroArt { frames: HTMLCanvasElement[]; flash: HTMLCanvasElement }
const heroCache = new Map<string, HeroArt>();
/** Helten med konturer i biomets skyggefarve. `variant` er heltens nummer (0 er den første helt). */
export function heroArt(sh: string, variant = 0): HeroArt {
  const key = sh + variant;
  let art = heroCache.get(key);
  if (!art) {
    const pal = { ...heroPal(variant), o: sh };
    art = { frames: HERO.map(f => raster(f, pal)), flash: rasterFlat(HERO[0]!, '#ffffff') };
    heroCache.set(key, art);
  }
  return art;
}

// ---------- mounts (24 brede, tegnet mod højre) ----------
// Et mount er hverken mint (helten) eller varmt (fjender). Det vilde mount vender mod venstre som en mob,
// og når helten rider det, får det et mint sadeldække, så de to læses som én figur.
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
interface MountSprite {
  /** To frames: stående og i spring. */
  frames: string[][];
  pal: Pal;
  /** Rækken, hvor ryggen er. Heltens bælte ligger her. */
  back: number;
  /** Hvor heltens gitter starter vandret. */
  seat: number;
  colors: [string, string];
}
const MOUNT_SPRITES: Record<string, MountSprite> = {
  stag: {
    frames: [
      [...STAG_TOP, '...oaoao.....obobo......', '...oaoao.....obobo......', '...ohoho.....ohoho......', '...ooooo.....ooooo......'],
      [...STAG_TOP, '..oaooao....oboobo......', '.oao..oao..obo...obo....', '.oho..oho..oho...oho....', '.ooo..ooo..ooo...ooo....'],
    ],
    pal: { a: '#a8957a', b: '#d9c8a8', c: '#f6ecd6', e: '#2a1b3d', d: '#ffd24a', h: '#5a4a52' },
    back: 11, seat: 0, colors: ['#f6ecd6', '#ffd24a'],
  },
};
for (const [id, d] of Object.entries(MOUNT_SPRITES)) d.frames.forEach((f, i) => {
  if (f.some(r => r.length !== f[0]!.length)) console.warn('Mount har skæve rækker:', id, i, f.map(r => r.length).join(','));
});

export interface MountArt {
  /** Det vilde mount, vendt mod venstre som en mob. */
  wild: HTMLCanvasElement[];
  wildFlash: HTMLCanvasElement;
  /** Mountet med helten på, vendt mod højre. */
  ridden: HTMLCanvasElement[];
  riddenFlash: HTMLCanvasElement;
  /** Mørk silhuet af det vilde mount, til et mount, der ikke er fundet endnu. */
  shade: HTMLCanvasElement;
  w: number; h: number; rw: number; rh: number;
  /** Hvor heltens gitter starter i billedet med helten på. */
  seat: number;
  colors: [string, string];
}
function flipped(c: HTMLCanvasElement): HTMLCanvasElement {
  const s = mk(c.width, c.height);
  s.x.translate(c.width, 0); s.x.scale(-1, 1); s.x.drawImage(c, 0, 0);
  return s.c;
}
function tinted(c: HTMLCanvasElement, col: string): HTMLCanvasElement {
  const s = mk(c.width, c.height);
  s.x.drawImage(c, 0, 0);
  s.x.globalCompositeOperation = 'source-in';
  s.x.fillStyle = col; s.x.fillRect(0, 0, c.width, c.height);
  return s.c;
}
const mountCache = new Map<string, MountArt>();
/** Grafikken for et mount med konturer i biomets skyggefarve. Ukendte id'er får Stag. `variant` er nummeret på helten, der rider. */
export function mountArt(id: string, sh: string, variant = 0): MountArt {
  const key = id + sh + variant, hp = heroPal(variant);
  let art = mountCache.get(key);
  if (!art) {
    const d = MOUNT_SPRITES[id] ?? MOUNT_SPRITES.stag!;
    const pal: Pal = { ...d.pal, o: sh };
    const right = d.frames.map(f => raster(f, pal));
    const w = right[0]!.width, h = right[0]!.height;
    const hero = raster(HERO[0]!, { ...hp, o: sh });
    // Helten sidder med bæltet (række 12) på ryggen. Sidder han højere end mountet, får billedet luft foroven.
    const padT = Math.max(0, 12 - d.back), hy = d.back - 12 + padT;
    const rw = Math.max(w, d.seat + 16), rh = h + padT;
    const ridden = right.map(fr => {
      const s = mk(rw, rh), x = s.x;
      x.drawImage(fr, 0, padT);
      // Sadeldækket i heltens farve.
      const cx = d.seat + 3, cy = padT + d.back;
      x.fillStyle = hp.x!; x.fillRect(cx, cy, 8, 2);
      x.fillStyle = mix(hp.x!, sh, 0.35); x.fillRect(cx, cy + 2, 8, 1);
      x.fillStyle = sh; x.fillRect(cx - 1, cy, 1, 3); x.fillRect(cx + 8, cy, 1, 3); x.fillRect(cx, cy + 3, 8, 1);
      // Heltens overkrop, og benet nærmest os ned over siden.
      x.drawImage(hero, 0, 0, 16, 13, d.seat, hy, 16, 13);
      const lx = d.seat + 6, ly = hy + 13;
      x.fillStyle = sh; x.fillRect(lx, ly, 4, 4);
      x.fillStyle = hp.n!; x.fillRect(lx + 1, ly, 2, 2);
      x.fillStyle = hp.a!; x.fillRect(lx + 1, ly + 2, 2, 1);
      return s.c;
    });
    const wild = right.map(flipped);
    art = {
      wild, wildFlash: tinted(wild[0]!, '#ffffff'),
      ridden, riddenFlash: tinted(ridden[0]!, '#ffffff'),
      shade: tinted(wild[0]!, mix(sh, '#000000', 0.2)),
      w, h, rw, rh, seat: d.seat, colors: d.colors,
    };
    mountCache.set(key, art);
  }
  return art;
}

// ---------- kister (16 × 16) ----------
// En kiste er et sjældent møde i banen. Træet er varmt som jorden, og guldet siger, hvad der er i den.
const CHEST = [
  E, E, E, E, E, E,
  '..oooooooooooo..',
  '.occcccccccccco.',
  '.obbbbbbbbbbbbo.',
  '.oddddddddddddo.',
  '.obbbbbddbbbbbo.',
  '.oaaaaaddaaaaao.',
  '.obbbbbbbbbbbbo.',
  '.obbbbbbbbbbbbo.',
  '.oaaaaaaaaaaaao.',
  '.oooooooooooooo.',
];
const CHEST_PAL: Pal = { a: '#7a4a26', b: '#b0703a', c: '#d99a56', d: '#ffd24a' };
export interface ChestArt { frame: HTMLCanvasElement; flash: HTMLCanvasElement; size: number; colors: [string, string] }
const chestCache = new Map<string, ChestArt>();
/** Grafikken for en kiste med konturer i biomets skyggefarve. */
export function chestArt(sh: string): ChestArt {
  let art = chestCache.get(sh);
  if (!art) {
    art = { frame: raster(CHEST, { ...CHEST_PAL, o: sh }), flash: rasterFlat(CHEST, '#ffffff'), size: 16, colors: [CHEST_PAL.d!, CHEST_PAL.c!] };
    chestCache.set(sh, art);
  }
  return art;
}

// ---------- ikoner til drops (8 × 8) ----------
const ICONS: Record<SlotId, string[]> = {
  weapon: ['......oo', '.....oco', '....oco.', '.o.oco..', '.ooco...', '..ooo...', '.oaoo...', '.oo.....'],
  armor: ['.oo..oo.', 'occoocco', 'occcccco', '.occcco.', '.oaccao.', '.oaccao.', '.oaaaao.', '..oooo..'],
  amulet: ['.oo..oo.', 'o..oo..o', 'o......o', '.o....o.', '..o..o..', '..occo..', '..oaco..', '...oo...'],
  shield: ['.oooooo.', 'occccaao', 'occccaao', 'occccaao', 'occccaao', '.occcao.', '..ocao..', '...oo...'],
};
/** Farve pr. tier, som i UI'et (`--t1` til `--t5` i theme.css): T1 grå, T2 blå, T3 guld, T4 rød, T5 og op violet. */
export const TIER_COLORS = ['#c3c7de', '#c3c7de', '#74aaff', '#ffd24a', '#ff7a8a', '#c98aff'];
const TOP_TIER_COLOR = TIER_COLORS.length - 1;
export const tierColor = (tier: number): string => TIER_COLORS[Math.max(1, Math.min(TOP_TIER_COLOR, tier))]!;

// ---------- ascension: krystallen, stjernen og skills ----------
/** Essence er isblå som krystallerne i Caves, så den ikke kan forveksles med Gold eller heltens mint. */
export const ESSENCE_COLORS = ['#d6f7ff', '#6fd8ff'] as const;
/** Kontur til ikoner, der vises på UI'ets mørke flader. */
const UI_OUTLINE = '#120c22';
const ESSENCE_ICON = ['...oo...', '..occo..', '.occcao.', '.occaao.', '.ocaaao.', '..oaao..', '..oaao..', '...oo...'];
const STAR_ICON = ['...o...', '..oco..', 'ooocooo', 'occccco', '.occco.', 'occocco', 'oo...oo'];
const TRAIT_ICONS: Record<string, { rows: string[]; c: string; a: string }> = {
  might: { rows: ICONS.weapon, c: '#ff9a7a', a: '#b5533f' },
  vigor: { rows: ['.oo..oo.', 'occoocco', 'occcccco', 'occcccao', '.occcao.', '..ocao..', '...oo...', '........'], c: '#6ff0be', a: '#2aa37c' },
  haste: { rows: ['....ooo.', '...occo.', '..occo..', '.occcoo.', '.ooccco.', '..occo..', '.occo...', '.ooo....'], c: '#ffe27a', a: '#e0a030' },
  fortune: { rows: ['..oooo..', '...oo...', '..occo..', '.occcco.', 'occcccao', 'occcccao', '.oaaaao.', '..oooo..'], c: '#ffd24a', a: '#c98a1e' },
  // Precision er et sigtekorn, og Ferocity er en gnist.
  precision: { rows: ['...oo...', '..occo..', '.oc..co.', 'oc.aa.co', 'oc.aa.co', '.oc..co.', '..occo..', '...oo...'], c: '#c9b6ff', a: '#ffffff' },
  ferocity: { rows: ['...oo...', '...cc...', '..occo..', 'occaacco', 'occaacco', '..occo..', '...cc...', '...oo...'], c: '#ff7a8a', a: '#ffe27a' },
};

const uiIconCache = new Map<string, HTMLCanvasElement>();
function uiIcon(key: string, rows: readonly string[], pal: Pal): HTMLCanvasElement {
  let c = uiIconCache.get(key);
  if (!c) {
    c = raster(rows, { o: UI_OUTLINE, ...pal });
    uiIconCache.set(key, c);
  }
  return c;
}
/** Krystallen, der står for ascension (isblå, som farven --essence). */
export const essenceIcon = (): HTMLCanvasElement => uiIcon('essence', ESSENCE_ICON, { c: ESSENCE_COLORS[0], a: ESSENCE_COLORS[1] });
/** En stjerne pr. ascension. `sh` er konturen, så stjernen kan tegnes i en zones skyggefarve. */
export const starIcon = (sh: string = UI_OUTLINE): HTMLCanvasElement => uiIcon('star:' + sh, STAR_ICON, { o: sh, c: '#ffe27a' });
/** Ikonet for en skill (Might, Vigor, Haste osv.). Ukendte id'er får krystallen. */
export function skillIcon(id: string): HTMLCanvasElement {
  const d = TRAIT_ICONS[id];
  return d ? uiIcon('trait:' + id, d.rows, { c: d.c, a: d.a }) : essenceIcon();
}

// ---------- mastery: trofæer i træ, bronze, sølv og guld ----------
/** Farverne for hvert trin, fra mørkest til lysest. Indeks 0 er "ikke optjent": en mørk silhuet. */
export const TROPHY_RAMPS: readonly (readonly string[])[] = [
  ['#3a3166', '#2b2350', '#2b2350', '#2b2350', '#2b2350'],
  ['#2e1c12', '#5f3a22', '#8a5a32', '#b07a48', '#d6a06a'],
  ['#3d2414', '#7a4520', '#b86a2c', '#e09a50', '#ffd6a0'],
  ['#2a3148', '#5a6788', '#96a6c8', '#ccd8ee', '#ffffff'],
  ['#4a2f08', '#9a6a10', '#e0a81e', '#ffd84a', '#fff6c0'],
];
/** Farven, et trin vises med i UI'et (tekst, prikker og bjælker). */
export const TROPHY_COLORS = ['#5b5285', '#8f6b4f', '#e2893a', '#cfd9ee', '#ffd447'] as const;

const lum = (hex: string): number => {
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** Oversætter en figurs palet til et trins farver: de mørkeste farver bliver de mørkeste i metallet. */
function metalPal(pal: Pal, ramp: readonly string[]): Pal {
  const keys = Object.keys(pal).sort((a, b) => lum(pal[a]!) - lum(pal[b]!));
  const out: Pal = { o: ramp[0]! };
  keys.forEach((k, i) => { out[k] = ramp[1 + Math.round((i / Math.max(1, keys.length - 1)) * (ramp.length - 2))]!; });
  return out;
}

const trophyCache = new Map<string, HTMLCanvasElement>();
/** En mob som statuette i et trins metal. Trin 0 er en mørk silhuet. */
export function trophyArt(id: string, tier: number): HTMLCanvasElement {
  const t = Math.max(0, Math.min(TROPHY_RAMPS.length - 1, tier)), key = id + ':' + t;
  let c = trophyCache.get(key);
  if (!c) {
    const d = ENEMIES[id] ?? ENEMIES.slime!;
    c = raster(d.frames[0]!, metalPal(d.pal, TROPHY_RAMPS[t]!));
    trophyCache.set(key, c);
  }
  return c;
}

/** En figurs form i én mørk farve, til trofæer, der ikke er optjent endnu. `id` er en mob eller 'hero'. */
export function silhouetteArt(id: string): HTMLCanvasElement {
  const key = 'shape:' + id;
  let c = trophyCache.get(key);
  if (!c) {
    c = rasterFlat(id === 'hero' ? HERO[0]! : (ENEMIES[foeLook(id)] ?? ENEMIES.slime!).frames[0]!, '#3a3166');
    trophyCache.set(key, c);
  }
  return c;
}

// Statuetter og medaljer i et trins metal bruges ikke af spillet længere (trophy board viser figurerne i deres egne farver).
// De er her stadig, fordi siden med de tidligere bud (art/trophy-bud.html) bruger dem.
/** Helten som statuette i et trins metal. Står for sættet for en hel verden. */
export function heroTrophyArt(tier: number): HTMLCanvasElement {
  const t = Math.max(0, Math.min(TROPHY_RAMPS.length - 1, tier)), key = 'hero:' + t;
  let c = trophyCache.get(key);
  if (!c) {
    c = raster(HERO[0]!, metalPal(HERO_PAL, TROPHY_RAMPS[t]!));
    trophyCache.set(key, c);
  }
  return c;
}

const MEDAL = ['....oooooo....', '..oobbbbbboo..', '.obbccccccbbo.', '.obccccccccbo.', 'obccccccccccbo', 'obccccccccccbo', 'obccccccccccbo', 'obccccccccccbo', 'obccccccccccbo', 'obccccccccccbo', '.obccccccccbo.', '.obbccccccbbo.', '..oobbbbbboo..', '....oooooo....'];
const MEDAL_MARKS: Record<string, string[]> = {
  // Et lille mærke i midten: to items, der bliver til ét (merges), en stjerne (ascensions) og et flag (sæt).
  merge: ['.dd..dd.', '.dd..dd.', '..d..d..', '...dd...', '...dd...', '..dddd..', '..dddd..', '........'],
  ascend: ['...dd...', '...dd...', 'dddddddd', '.dddddd.', '..dddd..', '.dd..dd.', 'dd....dd', '........'],
  set: ['.d......', '.ddddd..', '.dddddd.', '.ddddd..', '.d......', '.d......', '.d......', '........'],
};
/** En rund medalje i et trins metal til trofæer, der ikke er en figur (merges, ascensions og zonens sæt). */
export function medalArt(mark: string, tier: number): HTMLCanvasElement {
  const t = Math.max(0, Math.min(TROPHY_RAMPS.length - 1, tier)), key = 'medal:' + mark + ':' + t;
  let c = trophyCache.get(key);
  if (!c) {
    const r = TROPHY_RAMPS[t]!, m = mk(14, 14);
    m.x.drawImage(raster(MEDAL, { o: r[0]!, b: r[2]!, c: r[3]! }), 0, 0);
    m.x.drawImage(raster(MEDAL_MARKS[mark] ?? MEDAL_MARKS.set!, { d: t ? r[1]! : r[0]! }), 3, 3);
    c = m.c;
    trophyCache.set(key, c);
  }
  return c;
}

const iconCache = new Map<string, HTMLCanvasElement>();
export function itemIcon(slot: SlotId, tier: number): HTMLCanvasElement {
  const key = slot + ':' + Math.min(TOP_TIER_COLOR, tier);
  let c = iconCache.get(key);
  if (!c) {
    const col = tierColor(tier), sh = '#2a1b3d';
    c = raster(ICONS[slot], { o: sh, c: col, a: mix(col, sh, .45) });
    iconCache.set(key, c);
  }
  return c;
}
