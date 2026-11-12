// Figurerne i spillet som pixel art, tegnet som tekstgitre. Stilen er "Blend, baseline":
// konturer i biomets skyggefarve, helten i kølig mint og fjender i varme farver.
// Tegn: o kontur · a skygge · b grundfarve · c lys · e øje · d/f ekstra farver · x heltens farve · s hud · m/n metal
import { bossDef, mobDef, type SlotId } from '../../core/index';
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
}

const enemyCache = new Map<string, EnemyArt>();
function zoneOfEnemy(id: string): string {
  try { return mobDef(id).zone; } catch { /* ikke en mob */ }
  try { return bossDef(id).zone; } catch { return 'meadow'; }
}
/** Grafikken for en mob eller boss. Ukendte id'er får Slime, så nye fjender kan spilles, før de er tegnet. */
export function enemyArt(id: string): EnemyArt {
  let art = enemyCache.get(id);
  if (!art) {
    const d = ENEMIES[id] ?? ENEMIES.slime!;
    const pal: Pal = { ...d.pal, o: shadowOf(zoneOfEnemy(id)) };
    art = {
      frames: d.frames.map(f => raster(f, pal)),
      flash: rasterFlat(d.frames[0]!, '#ffffff'),
      size: d.frames[0]!.length,
      lift: d.lift ?? 0,
      bob: d.bob ?? 0,
      fps: d.fps ?? 0,
      colors: [pal.b ?? '#ffffff', pal.c ?? pal.d ?? '#ffffff'],
    };
    enemyCache.set(id, art);
  }
  return art;
}

export interface HeroArt { frames: HTMLCanvasElement[]; flash: HTMLCanvasElement }
const heroCache = new Map<string, HeroArt>();
/** Helten med konturer i biomets skyggefarve. */
export function heroArt(sh: string): HeroArt {
  let art = heroCache.get(sh);
  if (!art) {
    const pal = { ...HERO_PAL, o: sh };
    art = { frames: HERO.map(f => raster(f, pal)), flash: rasterFlat(HERO[0]!, '#ffffff') };
    heroCache.set(sh, art);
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
/** Farve pr. tier, som i UI'et: T1 grå, T2 blå, T3 guld, T4 og op rød. */
export const TIER_COLORS = ['#c3c7de', '#c3c7de', '#74aaff', '#ffd24a', '#ff7a8a'];
export const tierColor = (tier: number): string => TIER_COLORS[Math.max(1, Math.min(4, tier))]!;

// ---------- ascension: Essence, stjerne og traits ----------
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
/** Krystallen, der står for Essence. */
export const essenceIcon = (): HTMLCanvasElement => uiIcon('essence', ESSENCE_ICON, { c: ESSENCE_COLORS[0], a: ESSENCE_COLORS[1] });
/** En stjerne pr. ascension. `sh` er konturen, så stjernen kan tegnes i en zones skyggefarve. */
export const starIcon = (sh: string = UI_OUTLINE): HTMLCanvasElement => uiIcon('star:' + sh, STAR_ICON, { o: sh, c: '#ffe27a' });
/** Ikonet for en trait (Might, Vigor, Haste, Fortune). Ukendte id'er får Essence-krystallen. */
export function traitIcon(id: string): HTMLCanvasElement {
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
    c = rasterFlat(id === 'hero' ? HERO[0]! : (ENEMIES[id] ?? ENEMIES.slime!).frames[0]!, '#3a3166');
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
  const key = slot + ':' + Math.min(4, tier);
  let c = iconCache.get(key);
  if (!c) {
    const col = tierColor(tier), sh = '#2a1b3d';
    c = raster(ICONS[slot], { o: sh, c: col, a: mix(col, sh, .45) });
    iconCache.set(key, c);
  }
  return c;
}
