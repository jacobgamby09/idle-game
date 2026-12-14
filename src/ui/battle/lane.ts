// Banen på heltekortet som High-Craft Pixel Art (med automatisk fallback til de gamle tekstgitre, hvis et billede ikke er afkodet endnu).
// Baggrunde, helte, mounts, bosser og mobs tegnes i fuld skarp opløsning (imageSmoothingEnabled = false).
// Tekst (skadetal, LEVEL UP) tegnes bagefter i fuld opløsning, så den står skarpt.
// Effekterne lever kun her: kernen sender hændelser, og banen gør dem synlige.
// Siden version 81 står liv som tal ved begge liv-bjælker ("48/50"), og hvert slag og hver heling er et tal, der flyver op:
// hvidt for et slag, gyldent og større for et crit, orange for en ability, rødt over helten (isblåt, når Vanguards skjold tog det) og mint for heling.
import {
  ATLAS, ORES, RARITIES, RUNS, foeLook, idleMob, mobLevel, runLen, runLevel, runStart, vanguardShield, bossDef, dungeonFoe, gemDef, guardDef, fmt, heroMount, heroStats, isChestEnemy, isMountEnemy, isRareKind, isVein, mineWalkTime, mobDef, mountDef, parseItem, parseVein, walkTime, xpToNext,
  type GameEvent, type GameState, type Hero,
} from '../../core/index';
import { G, LANE_H, LAYER_W, R, getScene } from '../art/biomes';
import {
  DELVE_VISUALS, delveEnemyLook, drawHdBg, veinLook, hdAura, hdBg, hdChest, hdEnemy, hdHero, hdMount, hdMountedHero, hdRareSprite, hdSolid, isHdBoss, preloadHdAssets,
} from '../art/hd';
import { mk } from '../art/pixels';
import { foeName } from '../labels';
import { ESSENCE_COLORS, HERO_COLORS, RARE_COLORS, chestArt, enemyArt, heroArt, itemIcon, mountArt, tierColor } from '../art/sprites';
import { RARITY_ART, SHARD_ART } from '../chest/art';
import { ORE_COLOR, bonusText, itemName, itemNameOf } from '../labels';
import { bump, signals } from './signals.svelte';

/** Vanguards skjold: isblå, så det skiller sig fra heltens mint og fjendernes røde. */
const SHIELD = '#8fd3ff';
preloadHdAssets();

interface Float {
  text: string; col: string; x: number; y: number; t: number; life: number; big: boolean;
  /**
   * Et flyvende tal (skade eller heling). Dets mål er skærmens pixels, ikke banens interne: det starter midt på figuren, driver `dx` til siden
   * og stiger `rise`, men aldrig højere end `lim`, så det ikke når op i liv-bjælken, HP-tallet og "Lv 4 Slime" over figuren.
   */
  num?: { who: 'foe' | 'hero'; dx: number; rise: number; lim: number; size: number; heavy: boolean };
}
interface Particle { x: number; y: number; vx: number; vy: number; t: number; life: number; col: string; size: number }
/** Noget, der hopper ud af fjenden, ligger et øjeblik og flyver hjem til sin tæller. */
interface Flyer {
  kind: 'coin' | 'xp' | 'item';
  t: number;
  x0: number; y0: number; x1: number; y1: number; d1: number; arc: number;
  wait: number;
  x2: number; y2: number; d2: number;
  icon?: HTMLCanvasElement;
}

export interface LaneFx {
  id: string;
  /** Tilbagelagt afstand i sekunder, så verden ruller, mens helten går. */
  dist: number;
  t: number;
  /** Tid siden heltens seneste træffer og siden helten selv blev ramt (tæller ned). */
  hit: number;
  hurt: number;
  /** Pause, før "ARMOR" må vises igen, så den ikke står ved hvert slag. */
  armor: number;
  /** Lysring ved level up, 1 → 0. */
  glow: number;
  /** Farverne på den seneste fjende i dungeonen, til gnisterne, når et rum er klaret. */
  foe?: readonly string[];
  /** Mountets Charge: et ekstra ryk frem (tæller ned), og en pause, før ordet "CHARGE" må vises igen. */
  rush: number;
  chargeCd: number;
  /** Fangsten af et mount: en gylden ring og et hvidt glimt over banen, begge 1 → 0. */
  ring: number;
  flash: number;
  /** 20-mobs runs: det trin i runnet, helten sidst faldt på (0 uden for et run). */
  fell: number;
  /** Støv bag mountet, når det løber. */
  dust: number;
  banner: { text: string; t: number } | null;
  floats: Float[];
  parts: Particle[];
  fly: Flyer[];
  // Seneste layout i interne pixels, så hændelser kan placere effekter.
  W: number; hx: number; ex: number; xp: number;
  /** Hvor de flyvende tal starter og stopper, i skærmens pixels: figurens midte og den laveste linje under dens liv-bjælke. */
  foeAt: { x: number; y: number; lim: number };
  heroAt: { x: number; y: number; lim: number };
  /** Tallene skiftes til tre pladser, så to slag i træk ikke lander oven i hinanden. */
  slot: number;
  /** Heling, der venter på at blive vist som ét tal: helingen på turen mellem to kampe og Leech. `healCd` er pausen mellem to tal. */
  heal: number; healCd: number;
  /** Heltens liv og fase ved forrige billede, så helingen på turen kan ses. */
  prevHp: number; prevPhase: string;
  buf: { c: HTMLCanvasElement; x: CanvasRenderingContext2D } | null;
}

const fxs = new Map<string, LaneFx>();
export function laneFx(heroId: string): LaneFx {
  let f = fxs.get(heroId);
  if (!f) {
    f = { id: heroId, dist: 0, t: 0, hit: 0, hurt: 0, armor: 0, glow: 0, rush: 0, chargeCd: 0, ring: 0, flash: 0, fell: 0, dust: 0, banner: null, floats: [], parts: [], fly: [], W: 194, hx: 43, ex: 130, xp: 0, foeAt: { x: 220, y: 84, lim: 62 }, heroAt: { x: 72, y: 84, lim: 62 }, slot: 0, heal: 0, healCd: 0, prevHp: -1, prevPhase: '', buf: null };
    fxs.set(heroId, f);
  }
  return f;
}

/**
 * Helte, hvis bane står stille på et slutbillede (et Dungeon-run, der er slut, men stadig fylder skærmen): kernen har allerede
 * sendt helten videre til sin mob, og hændelserne fra den nye kamp må ikke blive til effekter i Dungeonens bane.
 */
const muted = new Set<string>();
export function laneMute(heroId: string, on: boolean): void {
  if (on) muted.add(heroId);
  else muted.delete(heroId);
}

/** Smider alle effekter væk, fx efter et spring i tid eller en nulstilling. */
export function resetFx(): void {
  fxs.clear();
}

/** Om banen stadig har aktive loot-, partikel-, glow- eller tekst-animationer for en helt (så sejrsskærme ikke fryser midt i dem). */
export function laneBusy(heroId: string): boolean {
  const fx = fxs.get(heroId);
  if (!fx) return false;
  return fx.fly.length > 0 || fx.parts.length > 0 || fx.floats.length > 0 || fx.glow > 0 || fx.hit > 0 || fx.hurt > 0 || fx.ring > 0 || fx.flash > 0;
}

const MAX_FLOATS = 14, MAX_PARTS = 70, MAX_FLY = 26;
const SCROLL = '#ffa45c';
const WHITE = '#ffffff', MINT = '#4fe0a8', GOLD = '#ffe27a', HURT = '#ff7a66', DULL = '#a9a4c4', ACCENT = '#b9bfff';
/** Et crit: gyldent med et strejf af orange, så det skiller sig fra mønterne og fra de hvide slag. */
const CRIT = '#ffc94a';
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function float(fx: LaneFx, text: string, col: string, x: number, y: number, big = false) {
  fx.floats.push({ text, col, x: x + (big ? 0 : rnd(-7, 7)), y, t: 0, life: big ? 1.4 : .8, big });
  while (fx.floats.length > MAX_FLOATS) {
    const i = fx.floats.findIndex(f => !f.big);
    fx.floats.splice(i >= 0 ? i : 0, 1);
  }
}
/** Højst så mange flyvende tal ad gangen over fjenden og over helten, så høj fart aldrig bliver en sky af tal. */
const MAX_NUMS = { foe: 5, hero: 4 };
/**
 * Et flyvende tal over fjenden eller helten. Det får en plads (tre skiftende højder og skiftevis venstre og højre), en lille spredning
 * og en let bue, og det lever godt et halvt sekund. `heavy` er de store tal: et crit og en ability, der rammer hårdt.
 */
function num(fx: LaneFx, who: 'foe' | 'hero', text: string, col: string, heavy = false, size = heavy ? 15 : 11) {
  const a = who === 'foe' ? fx.foeAt : fx.heroAt;
  const slot = (fx.slot = (fx.slot + 1) % 6), side = slot % 2 ? 1 : -1;
  fx.floats.push({
    text, col, t: 0, big: false, life: heavy ? .72 : .64,
    x: a.x + side * rnd(heavy ? 6 : 3, heavy ? 14 : 11), y: a.y + ((slot >> 1) - 1) * 9,
    num: { who, dx: side * rnd(3, 9), rise: rnd(18, 26), lim: a.lim + (heavy ? 4 : 0), size, heavy },
  });
  let live = fx.floats.filter(f => f.num?.who === who).length;
  while (live > MAX_NUMS[who]) {
    fx.floats.splice(fx.floats.findIndex(f => f.num?.who === who), 1);
    live--;
  }
}
function burst(fx: LaneFx, x: number, y: number, cols: readonly string[], n: number, speed: number) {
  for (let i = 0; i < n && fx.parts.length < MAX_PARTS; i++) {
    const a = (i / n) * Math.PI * 2 + rnd(0, .6), v = speed * rnd(.5, 1.2);
    fx.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8 - 20, t: 0, life: rnd(.3, .55), col: cols[i % cols.length]!, size: Math.random() < .5 ? 2 : 1 });
  }
}
function coins(fx: LaneFx, n: number) {
  for (let i = 0; i < n && fx.fly.length < MAX_FLY; i++) {
    fx.fly.push({ kind: 'coin', t: -i * .05, x0: fx.ex, y0: G - 8, x1: fx.ex + rnd(-16, 16), y1: G - 2, d1: .32, arc: rnd(6, 12), wait: rnd(.15, .32), x2: 10, y2: -5, d2: .36 });
  }
}

let newTier: string | null = null;

/** Oversætter kernens hændelser til effekter på banen. */
export function laneEvent(e: GameEvent): void {
  if (e.t === 'newTier') { newTier = `${e.slot}:${e.tier}`; return; }
  if (e.t === 'unlock' || e.t === 'trophy' || e.t === 'floorUnlock' || e.t === 'recruit' || e.t === 'mobOpen' || e.t === 'ability' || e.t === 'zdOpen' || e.t === 'mineOpen') return;
  if (muted.has(e.hero)) return;
  const fx = laneFx(e.hero);
  switch (e.t) {
    case 'hit': {
      fx.hit = .12;
      // Leech (Emerald): livet, slaget gav helten, samles og vises som ét mint tal.
      if (e.leech) fx.heal += e.leech;
      const txt = fmt(e.dmg) + (e.crit ? '!' : '');
      if (e.charge) {
        fx.rush = .2;
        burst(fx, fx.ex - 7, G - 9, [WHITE, GOLD, GOLD], 10, 70);
        if (fx.chargeCd <= 0) { float(fx, 'CHARGE', GOLD, fx.ex, G - 30, true); fx.chargeCd = 6; }
        num(fx, 'foe', txt, e.weak ? DULL : GOLD, true);
        break;
      }
      // En ability rammer i orange: Power Strike stort, Flurrys to slag og Shield Bash i almindelig størrelse.
      if (e.ability === 'power') {
        num(fx, 'foe', txt, e.weak ? DULL : SCROLL, true, 16);
        burst(fx, fx.ex - 7, G - 9, [WHITE, SCROLL, SCROLL], 11, 66);
        break;
      }
      if (e.ability === 'flurry') {
        num(fx, 'foe', txt, e.weak ? DULL : SCROLL, !!e.crit);
        burst(fx, fx.ex - 7, G - 9 - rnd(0, 5), [WHITE, SCROLL], 4, 46);
        break;
      }
      if (e.ability === 'bash') {
        fx.rush = .14;
        float(fx, 'STUN', SCROLL, fx.ex, G - 30, true);
        num(fx, 'foe', txt, e.weak ? DULL : SCROLL, !!e.crit);
        burst(fx, fx.ex - 5, G - 10, [WHITE, SCROLL, ACCENT], 9, 60);
        break;
      }
      // Et crit (også hakkens): større, gyldent og med udråbstegn.
      if (e.crit) {
        num(fx, 'foe', txt, e.weak ? DULL : CRIT, true);
        burst(fx, fx.ex - 7, G - 9, [WHITE, GOLD, GOLD], 9, 58);
        break;
      }
      num(fx, 'foe', txt, e.weak ? DULL : WHITE);
      if (!e.weak) burst(fx, fx.ex - 7, G - 9, [WHITE, GOLD], 3, 34);
      else if (fx.armor <= 0) { float(fx, 'ARMOR', DULL, fx.ex, G - 20, true); fx.armor = 2.5; }
      break;
    }
    case 'chest': {
      const col = RARITY_ART[e.rarity]!.col;
      fx.hit = .12;
      burst(fx, fx.ex, G - 9, [WHITE, col, col, '#d99a56'], 12 + e.rarity * 6, 75);
      float(fx, e.stored ? `${RARITIES[e.rarity]!.name.toUpperCase()} CHEST` : 'STORAGE FULL', e.stored ? col : DULL, fx.ex, G - 26, true);
      break;
    }
    case 'shard':
      float(fx, 'SHARD', SHARD_ART[e.id].col, fx.ex + rnd(-6, 6), G - 32, true);
      break;
    case 'mountSeen':
      float(fx, '!', GOLD, fx.W - 16, G - 30, true);
      break;
    case 'mount': {
      const art = mountArt(e.mount, '#2a1b3d'), name = mountDef(e.mount).name.toUpperCase();
      fx.hit = .12;
      fx.ring = 1;
      fx.flash = e.level === 1 ? 1 : .5;
      burst(fx, e.from === 'battle' ? fx.ex : fx.hx, G - 10, [WHITE, GOLD, ...art.colors], 26, 90);
      fx.banner = { text: e.level === 1 ? `MOUNT FOUND · ${name}` : `${name} · LEVEL ${e.level}`, t: 2.6 };
      break;
    }
    case 'enrage':
      float(fx, 'ENRAGE ×' + e.stacks, HURT, fx.ex, G - 28, true);
      burst(fx, fx.ex, G - 12, [HURT, WHITE], 8, 50);
      break;
    case 'skin':
      float(fx, 'IRON SKIN', SCROLL, fx.hx + 4, G - 30, true);
      burst(fx, fx.hx, G - 10, [WHITE, SCROLL], 8, 48);
      break;
    case 'vein': {
      // En åre er flækket: Ore flyver ud i Orens farve, og en Gem får sit eget glimt.
      const col = ORE_COLOR[e.depth - 1] ?? WHITE;
      burst(fx, fx.ex, G - 8, [col, col, WHITE], e.kind === 'vein' ? 10 : 18, e.kind === 'vein' ? 58 : 80);
      float(fx, `+${fmt(e.ore)} ${ORES[e.depth - 1]?.name ?? 'Ore'}${e.double ? ' ×2' : ''}`, col, fx.ex, G - 26, e.kind !== 'vein' || !!e.double);
      if (e.gem) {
        fx.ring = .8;
        float(fx, e.kept ? `GEM · ${gemDef(e.gem.id).name.toUpperCase()}` : 'GEM', GOLD, fx.ex, G - 36, true);
      }
      break;
    }
    case 'mineBoss':
      if (!e.won) break;
      burst(fx, fx.ex, G - 12, [WHITE, GOLD, ORE_COLOR[2]], 26, 90);
      coins(fx, 6);
      float(fx, 'VICTORY', GOLD, fx.ex, G - 34, true);
      break;
    case 'wind':
      // Second Wind: et stort mint tal. Helingen må ikke også tælle med i turens heling.
      num(fx, 'hero', '+' + fmt(e.heal), MINT, true);
      burst(fx, fx.hx, G - 10, [WHITE, MINT, MINT], 12, 56);
      break;
    case 'hurt':
      fx.hurt = .12;
      // Rødt over helten, og isblåt, når Vanguards skjold tog hele slaget.
      num(fx, 'hero', '-' + fmt(e.dmg), (e.shield ?? 0) >= e.dmg * .999 ? SHIELD : HURT);
      break;
    case 'kill': {
      burst(fx, fx.ex, G - 8, enemyArt(e.mob, e.rare).colors, e.rare ? 20 : 11, e.rare ? 80 : 62);
      coins(fx, e.rare === 'golden' ? 9 : Math.max(1, Math.min(4, Math.round(Math.log10(e.gold + 1) * 1.6))) + (e.rare ? 2 : 0));
      if (e.rare === 'golden') float(fx, '+' + fmt(e.gold), GOLD, fx.ex, G - 26, true);
      for (let i = 0; i < 3 && fx.fly.length < MAX_FLY; i++) {
        fx.fly.push({ kind: 'xp', t: 0, x0: fx.ex, y0: G - 10, x1: fx.ex + rnd(-10, 10), y1: G - 14 - rnd(0, 8), d1: .16, arc: 0, wait: .06 * i, x2: Math.max(4, fx.xp * fx.W), y2: LANE_H + 2, d2: .4 });
      }
      if (e.drop) {
        const p = parseItem(e.drop);
        fx.fly.push({ kind: 'item', t: 0, x0: fx.ex, y0: G - 10, x1: Math.round((fx.hx + fx.ex) / 2) + rnd(-8, 8), y1: G - 6, d1: .42, arc: 15, wait: .75, x2: fx.W - 18, y2: LANE_H + 5, d2: .3, icon: itemIcon(p.slot, p.tier) });
        float(fx, '+ ' + itemNameOf(e.drop) + (e.double ? ' ×2' : ''), tierColor(p.tier), fx.ex, G - 30, true);
        if (newTier === e.drop) fx.banner = { text: `NEW BEST · ${itemName(p.slot, p.tier)} · ${bonusText(p.slot, p.tier)}`, t: 2.6 };
      }
      newTier = null;
      break;
    }
    case 'room':
      burst(fx, fx.ex, G - 8, fx.foe ?? [ACCENT], 11, 62);
      break;
    case 'floor': {
      burst(fx, fx.ex, G - 8, enemyArt(guardDef(e.floor).look).colors, 22, 85);
      if (e.gold > 0) coins(fx, 6);
      for (let i = 0; e.xp > 0 && i < 3 && fx.fly.length < MAX_FLY; i++) {
        fx.fly.push({ kind: 'xp', t: 0, x0: fx.ex, y0: G - 10, x1: fx.ex + rnd(-10, 10), y1: G - 14 - rnd(0, 8), d1: .16, arc: 0, wait: .06 * i, x2: Math.max(4, fx.xp * fx.W), y2: LANE_H + 2, d2: .4 });
      }
      float(fx, 'GUARDIAN DOWN', GOLD, fx.ex, G - 27, true);
      break;
    }
    case 'dungeonEnd':
      break;
    case 'delve':
      if (!e.won) break;
      burst(fx, fx.ex, G - 8, fx.foe ?? [ACCENT], 22, 85);
      coins(fx, 6);
      float(fx, e.keystone ? 'KEYSTONE' : e.relics.length ? 'RELIC' : 'DUNGEON CLEARED', GOLD, fx.ex, G - 27, true);
      break;
    case 'key':
      float(fx, '+ KEY', GOLD, fx.ex, G - 30, true);
      break;
    case 'levelUp':
      fx.glow = 1;
      float(fx, 'LEVEL UP', MINT, fx.hx + 6, G - 25, true);
      bump(signals.level, e.hero);
      break;
    case 'ascend':
      fx.glow = 1;
      fx.hurt = .16;
      burst(fx, fx.hx, G - 8, [WHITE, ...ESSENCE_COLORS], 24, 85);
      float(fx, 'ASCENDED', ESSENCE_COLORS[1], fx.hx + 10, G - 25, true);
      break;
    case 'death':
      burst(fx, fx.hx, G - 8, HERO_COLORS, 10, 50);
      fx.fell = e.step ?? 0;
      break;
    case 'milestone': {
      // En mini-milestone (5/20, 10/20 eller 15/20) for første gang på mobben: en bunke mønter, det sikre gear-drop og et kort banner.
      const p = parseItem(e.drop);
      burst(fx, fx.ex, G - 10, [WHITE, GOLD], 14, 70);
      coins(fx, 5);
      if (fx.fly.length < MAX_FLY) fx.fly.push({ kind: 'item', t: 0, x0: fx.ex, y0: G - 10, x1: Math.round((fx.hx + fx.ex) / 2) + rnd(-8, 8), y1: G - 6, d1: .42, arc: 15, wait: .75, x2: fx.W - 18, y2: LANE_H + 5, d2: .3, icon: itemIcon(p.slot, p.tier) });
      fx.banner = { text: `MILESTONE ${e.step}/${runLen(e.mob)} · +${fmt(e.gold)} Gold · ${itemNameOf(e.drop)}${e.double ? ' ×2' : ''}`, t: 2.2 };
      break;
    }
    case 'clear': {
      // 20/20: helten heler helt (lysringen fra et level up), og Clear Bonussen står i et banner: Gold, det sikre gear-drop og det, den ellers gav.
      const p = parseItem(e.drop);
      fx.glow = 1;
      fx.ring = 1;
      burst(fx, fx.hx, G - 10, [WHITE, GOLD, MINT], 22, 85);
      coins(fx, 8);
      if (fx.fly.length < MAX_FLY) fx.fly.push({ kind: 'item', t: 0, x0: fx.ex, y0: G - 10, x1: Math.round((fx.hx + fx.ex) / 2) + rnd(-8, 8), y1: G - 6, d1: .42, arc: 15, wait: .75, x2: fx.W - 18, y2: LANE_H + 5, d2: .3, icon: itemIcon(p.slot, p.tier) });
      float(fx, `${runLen(e.mob)}/${runLen(e.mob)} CLEAR`, GOLD, Math.round((fx.hx + fx.ex) / 2), G - 34, true);
      fx.banner = { text: `CLEAR BONUS · +${fmt(e.gold)} Gold · ${itemNameOf(e.drop)}${e.double ? ' ×2' : ''}${e.key ? ' · Key' : ''}${e.scrolls ? ' · Scroll' : ''}`, t: 2.6 };
      break;
    }
    case 'conquer':
      // En lille node er erobret med ét kill (version 92): helten heler helt (lysringen), og "CONQUERED" står over banen.
      // En Notable og en Landmark har deres egne effekter (clear og bossWin).
      if (idleMob(e.node)) {
        fx.glow = 1;
        fx.ring = 1;
        burst(fx, fx.hx, G - 10, [WHITE, MINT], 18, 80);
        float(fx, 'CONQUERED', MINT, Math.round((fx.hx + fx.ex) / 2), G - 34, true);
      }
      break;
    case 'bossWin':
      burst(fx, fx.ex, G - 12, [...enemyArt(e.boss).colors, WHITE], 26, 90);
      coins(fx, 6);
      float(fx, 'VICTORY', GOLD, fx.ex, G - 34, true);
      break;
  }
}

/** Hvor en flyver er lige nu, eller null før den starter. */
function flyerPos(f: Flyer, time: number): { x: number; y: number; u2: number } | null {
  if (f.t < 0) return null;
  if (f.t < f.d1) {
    const u = f.t / f.d1;
    return { x: f.x0 + (f.x1 - f.x0) * u, y: f.y0 + (f.y1 - f.y0) * u - f.arc * 4 * u * (1 - u), u2: 0 };
  }
  const tw = f.t - f.d1;
  if (tw < f.wait) return { x: f.x1, y: f.y1 + (f.kind === 'item' ? Math.sin(time * 9) * .8 : 0), u2: 0 };
  const u = Math.min(1, (tw - f.wait) / f.d2), k = u * u;
  return { x: f.x1 + (f.x2 - f.x1) * k, y: f.y1 + (f.y2 - f.y1) * k, u2: u };
}

/** Fremskriver effekterne. `real` er rigtig tid, så animationer ikke suser forbi ved høj test-hastighed. */
export function stepFx(s: GameState, real: number, dt: number): void {
  for (const h of s.heroes) {
    const fx = laneFx(h.id);
    fx.t += real;
    fx.hit = Math.max(0, fx.hit - real);
    fx.hurt = Math.max(0, fx.hurt - real);
    fx.armor = Math.max(0, fx.armor - real);
    fx.glow = Math.max(0, fx.glow - real * 1.4);
    fx.rush = Math.max(0, fx.rush - real);
    fx.chargeCd = Math.max(0, fx.chargeCd - real);
    fx.ring = Math.max(0, fx.ring - real * 1.3);
    fx.flash = Math.max(0, fx.flash - real * 2.5);
    if (h.fight.phase === 'walk') {
      fx.dist += dt;
      if (heroMount(s, h) && !reduceMotion && !muted.has(h.id)) {
        fx.dust += real * 12;
        while (fx.dust > 1 && fx.parts.length < MAX_PARTS) {
          fx.dust -= 1;
          fx.parts.push({ x: fx.hx - 9 - Math.random() * 5, y: G - 2, vx: -16 - Math.random() * 12, vy: -34 - Math.random() * 14, t: 0, life: .22 + Math.random() * .14, col: '#e8e0ff', size: 1 });
        }
        fx.dust %= 1;
      }
    }
    if (fx.banner && (fx.banner.t -= real) <= 0) fx.banner = null;

    // Helingen på turen mellem to kampe (Campfire Rest og resten) ses på heltens liv fra billede til billede. Den samles, mens helten går,
    // og vises som ét mint tal, når den næste kamp begynder. Leech samles på samme måde (se 'hit'). Livet efter en død tæller ikke.
    const hp = Number.isFinite(h.fight.hp) ? h.fight.hp : -1;
    if (!muted.has(h.id) && h.fight.phase === 'walk' && fx.prevPhase !== 'dead' && fx.prevHp >= 0 && hp > fx.prevHp) fx.heal += hp - fx.prevHp;
    fx.prevHp = hp;
    fx.prevPhase = h.fight.phase;
    fx.healCd = Math.max(0, fx.healCd - real);
    if (h.fight.phase === 'dead' || muted.has(h.id)) fx.heal = 0;
    else if (h.fight.phase === 'fight' && fx.healCd <= 0 && fx.heal >= .5) {
      num(fx, 'hero', '+' + fmt(Math.round(fx.heal)), MINT, false, 10);
      fx.heal = 0;
      fx.healCd = .6;
    }

    for (const f of fx.floats) f.t += real;
    fx.floats = fx.floats.filter(f => f.t < f.life);

    for (const p of fx.parts) { p.t += real; p.x += p.vx * real; p.y += p.vy * real; p.vy += 190 * real; }
    fx.parts = fx.parts.filter(p => p.t < p.life && p.y < G);

    for (const f of fx.fly) f.t += real;
    fx.fly = fx.fly.filter(f => {
      if (f.t < f.d1 + f.wait + f.d2) return true;
      if (f.kind === 'coin') signals.gold++;
      else if (f.kind === 'xp') bump(signals.xp, fx.id);
      else bump(signals.drop, fx.id);
      return false;
    });
  }
}

// ---------- tegning ----------
const frameAt = <T>(frames: readonly T[], i: number): T => frames[((Math.floor(i) % frames.length) + frames.length) % frames.length || 0]!;
const reduceMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const MONO = '"Martian Mono", ui-monospace, monospace';
const LABEL = '"DM Sans", "Segoe UI", sans-serif';
type Ctx = CanvasRenderingContext2D;

const FLYING_MOBS = new Set(['bat', 'wraith', 'grove-hornet']);
const HEAVY_MOBS = new Set(['bear', 'golem', 'treant', 'vault-sentinel', 'crypt-skeleton', 'ember-drake']);

/** `guard` er en vogter på en Landmark-node i Atlas, som låner en mobs figur: den tegnes større, så den læses som en boss. */
function hdEnemyScaleRatio(id: string, guard = false): number {
  if (isHdBoss(id)) return 0.62;
  const k = guard ? 1.35 : 1;
  if (id === 'slime') return 0.30 * k;
  if (HEAVY_MOBS.has(id)) return 0.45 * k;
  return 0.40 * k;
}

/** Små glimt om et vildt mount eller en Golden Mob, så det læses som sjældent. */
export function twinkles(b: Ctx, x: number, y: number, w: number, h: number, t: number, still = false, sz = 1): void {
  for (let i = 0; i < 6; i++) {
    const ph = (t * (.7 + R(i) * .5) + R(i + 7)) % 1;
    if (ph > .55 && !still) continue;
    const px = Math.round(x - 4 + R(i + 3) * (w + 8)), py = Math.round(y - 4 + R(i + 11) * (h + 2));
    b.fillStyle = i % 2 ? GOLD : WHITE;
    b.fillRect(px, py, sz, sz);
    if (ph > .15 && ph < .4) {
      b.fillRect(px - sz, py, sz * 3, sz);
      b.fillRect(px, py - sz, sz, sz * 3);
    }
  }
}

function bar(b: Ctx, x: number, y: number, w: number, h: number, p: number, bg: string, col: string) {
  b.fillStyle = bg; b.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  b.fillStyle = col; b.fillRect(Math.round(x), Math.round(y), Math.round(w * Math.max(0, Math.min(1, p))), Math.round(h));
}

function shadow(c: Ctx, x: number, y: number, width: number) {
  c.fillStyle = '#070c1fbf';
  c.beginPath();
  c.ellipse(x, y, width * .37, Math.max(2, width * .035), 0, 0, Math.PI * 2);
  c.fill();
}

/**
 * Tegner heltens bane i High-Craft Pixel Art.
 * `plain` udelader teksten over en død helt (åbningen har sin egen besked).
 * `hold` kan være en zone ('meadow'…), en Dungeon ('crypt' | 'grove' | 'vault') eller 'spire' efter et afsluttet run.
 */
export function drawLane(cv: HTMLCanvasElement, s: GameState, h: Hero, plain = false, hold: string | null = null): void {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = cv.clientWidth, Hc = cv.clientHeight;
  if (!W || !Hc) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(Hc * dpr)) {
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(Hc * dpr);
  }
  const c = cv.getContext('2d');
  if (!c) return;

  const fx = laneFx(h.id), f = h.fight, hs = heroStats(s, h);
  const Wi = Math.ceil(W / 2);
  const inBoss = f.mode === 'boss' && !!f.boss;
  const fl = f.mode === 'dungeon' && (f.floor > 0 || f.delve) ? dungeonFoe(f) : null;
  // Minen (Core Loop 2.0): helten hakker på en åre, eller kæmper mod dybdens Mine Boss (først bag barrikadens årer).
  const mining = f.mode === 'mine';
  const veinId = mining ? (f.enemy && isVein(f.enemy.id) ? f.enemy.id : f.phase === 'walk' && f.next && isVein(f.next) ? f.next : null) : null;
  const vein = veinId ? parseVein(veinId) : null;
  const zoneId = mining ? 'caves' : fl ? fl.zone : inBoss ? bossDef(f.boss!).zone : mobDef(h.target).zone;
  // Baggrunden: en Dungeon har sin egen (Mossy Burrow låner Meadows), The Warden kæmpes i The Spires sal, og minen har sin.
  const bgOf = (id: string): string => (DELVE_VISUALS as Record<string, { bg: string }>)[id]?.bg ?? id;
  const bgId = hold ? bgOf(hold) : mining ? 'mine' : f.delve ? bgOf(f.delve) : fl ? 'spire' : inBoss && bossDef(f.boss!).kind === 'warden' ? 'spire' : zoneId;
  const enemyId = mining ? (vein ? veinLook(vein.depth, vein.kind) : f.boss ?? veinLook(h.mine || 1))
    : f.delve && fl ? delveEnemyLook(f.delve, f.room ?? 1, fl.guard) : fl ? fl.look : foeLook(inBoss ? f.boss! : h.target);
  // Turens længe: minen har sin egen, og Rush gør turen efter et drab kortere.
  const walkLen = mining ? mineWalkTime(s) : walkTime(s, h) * (1 - (f.rush ?? 0));
  if (fl) fx.foe = enemyArt(fl.look).colors;

  // Kun Overview har stednavn i himlen. Åbningen og fuldskærmskampe har stadig det oprindelige udsnit.
  const overview = !plain && !hold;
  const compact = overview && Hc < 220;
  const hx = overview ? Math.round(Wi * .25) : Math.max(30, Math.round(Wi * .22));
  const ex = overview ? Math.round(Wi * (mining ? .70 : .75)) : hx + Math.min(110, Math.round(Wi * .45));
  fx.W = Wi; fx.hx = hx; fx.ex = ex; fx.xp = h.xp / xpToNext(h.level);

  // De to udsnit i Meadow har hver sin måne, så den stadig er rund i et bredt holdkort.
  const scene = bgId === 'meadow' && ['sunny', 'brook', 'gilded'].includes(h.target) ? 'twilight' : bgId;
  const bgImg = hdBg(compact && bgId === 'meadow' ? scene + '-wide' : scene);
  // Slås op på id, så et frosset billede af helten (DelveRun.svelte) får den rette dragt.
  const variant = Math.max(0, s.heroes.findIndex(x => x.id === h.id));
  const heroImg = hdHero(variant);
  const still = reduceMotion;

  // Hvis HD-baggrund & helt er afkodet, tegner vi hele banen i skarp Retina High-Craft Pixel Art!
  if (bgImg && heroImg) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, Hc);
    c.imageSmoothingEnabled = false;

    const sx = W / Wi;
    const meadow = overview && bgId === 'meadow';
    const floorY = Math.round(Hc * (meadow ? .85 : .825));
    const sy = floorY / G;
    const HX = hx * sx;
    const EX = ex * sx;

    // 1. Baggrund (ruller sømløst i åbne zoner, står fast indrammet i Dungeons, Bosser & The Spire).
    // Månen er et fast pejlemærke i himlen og skal ikke spejles ved hver ny fjende.
    if (meadow) c.drawImage(bgImg, 0, 0, W, Hc);
    else {
      const scrollPx = !fl && !inBoss && !hold && !mining && !still ? fx.dist * 54 : 0;
      drawHdBg(c, bgImg, W, Hc, floorY, scrollPx);
    }

    // 2. Helten (+ evt. ridende på Stag).
    const dead = f.phase === 'dead';
    let hdx = 0;
    let hdy = 0;
    if (!still) {
      if (fx.hit > 0) hdx = Math.round(10 * fx.hit / .12);
      else if (f.phase === 'fight' && f.atk > .8) hdx = -Math.round((f.atk - .8) / .2 * 5);
      if (fx.hurt > 0) hdx -= Math.round(6 * fx.hurt / .12);
      if (f.phase === 'walk' && !hold) hdy = -Math.round(Math.abs(Math.sin(fx.t * 9)) * 4);
    }

    if (fx.glow > 0) {
      const r = (12 + (1 - fx.glow) * 34);
      c.strokeStyle = MINT;
      c.lineWidth = 2;
      c.globalAlpha = fx.glow * .85;
      c.beginPath();
      c.ellipse(HX, floorY - 22, r, r * .72, 0, 0, Math.PI * 2);
      c.stroke();
      c.globalAlpha = 1;
    }

    c.globalAlpha = dead ? .35 : 1;
    const mount = heroMount(s, h);
    const mountedImg = mount ? hdMountedHero(mount.def.id, variant) : null;
    let hTop = floorY - Math.round(Hc * 0.42);

    if (mountedImg) {
      if (!still && fx.rush > 0) hdx += Math.round(14 * fx.rush / .2);
      const gallop = f.phase === 'walk' && !still && !hold ? -Math.round(Math.abs(Math.sin(fx.t * 11)) * 5) : 0;
      const mh = Math.round(Hc * (overview ? compact ? .43 : .46 : .56));
      const mw = Math.round(mountedImg.naturalWidth * (mh / mountedImg.naturalHeight));
      const mx0 = Math.round(HX - mw * 0.52 + hdx);
      const my0 = floorY - mh + 3 + gallop;
      hTop = my0;
      if (overview) shadow(c, HX + hdx, floorY, mw);
      c.drawImage(fx.hurt > .05 ? hdSolid(mountedImg, WHITE) : mountedImg, mx0, my0, mw, mh);
    } else {
      const hh = Math.round(Hc * (overview ? compact ? .38 : .365 : .42));
      const hw = Math.round(heroImg.naturalWidth * (hh / heroImg.naturalHeight));
      hTop = floorY - hh + 2 + hdy;
      if (overview) shadow(c, HX + hdx, floorY, hw);
      c.drawImage(fx.hurt > .05 ? hdSolid(heroImg, WHITE) : heroImg, Math.round(HX - hw * 0.5 + hdx), hTop, hw, hh);
    }
    c.globalAlpha = 1;

    // 3. Fjenden (Mob, Boss, Dungeon Boss/Mob, vildt Mount eller Kiste).
    const rare = f.mode === 'farm' ? f.enemy?.rare ?? (f.phase === 'walk' && isRareKind(f.next) ? f.next : null) : null;
    const special = f.enemy && (isMountEnemy(f.enemy.id) || isChestEnemy(f.enemy.id)) ? f.enemy.id : f.phase === 'walk' && f.mode === 'farm' && !isRareKind(f.next) ? f.next : null;
    const wildId = special && isMountEnemy(special) ? special : null;

    let tagX = -99;
    let enemyTop = floorY - Math.round(Hc * 0.42);
    let enemyCenterX = EX;
    let enemyBarW = 40;

    if (hold) {
      // Tomt rum efter afsluttet run.
    } else if (special && !wildId) {
      const ch = hdChest();
      const p = f.phase === 'walk' ? 1 - Math.max(0, f.timer) / walkLen : 1;
      const chH = Math.round(Hc * 0.34);
      const chW = ch ? Math.round(ch.naturalWidth * (chH / ch.naturalHeight)) : 36;
      const cx = Math.round(EX + (W + chW - EX) * (1 - p) - chW / 2);
      const cy = floorY - chH + 2;
      if (ch) c.drawImage(ch, cx, cy, chW, chH);
      twinkles(c, cx, cy, chW, chH, fx.t, still, 2);
    } else if (wildId) {
      const wildImg = hdMount(mountDef(wildId).id, 'wild');
      const p = f.phase === 'walk' ? 1 - Math.max(0, f.timer) / walkLen : 1;
      const wh = Math.round(Hc * 0.48);
      const ww = wildImg ? Math.round(wildImg.naturalWidth * (wh / wildImg.naturalHeight)) : 48;
      const wx = Math.round(EX + (W + ww - EX) * (1 - p) - ww / 2);
      const wy = floorY - wh + 2 + (f.phase === 'walk' && !still ? -Math.round(Math.abs(Math.sin(fx.t * 8)) * 3) : 0);
      if (wildImg) c.drawImage(wildImg, wx, wy, ww, wh);
      twinkles(c, wx, wy, ww, wh, fx.t, still, 2);
    } else {
      const foeImg = hdEnemy(enemyId);
      if (foeImg) {
        const ratio = hdEnemyScaleRatio(enemyId, inBoss);
        const fh = overview
          ? Math.round(Math.min(Hc * ratio * (compact ? .79 : .85), W * .40 * foeImg.naturalHeight / foeImg.naturalWidth))
          : Math.round(Hc * ratio);
        const fw = Math.round(foeImg.naturalWidth * (fh / foeImg.naturalHeight));
        const flyLift = FLYING_MOBS.has(enemyId) ? 12 + (still ? 0 : Math.round(Math.sin(fx.t * 4.5) * 4)) : 0;
        const idleBob = !FLYING_MOBS.has(enemyId) && !vein && !still && f.phase === 'walk' ? Math.round(Math.abs(Math.sin(fx.t * 8)) * 3) : 0;
        const drawFoe = (cx: number, hitFlash: boolean) => {
          const x = Math.round(cx - fw / 2);
          const y = floorY - fh + 3 - flyLift - idleBob;
          enemyTop = y;
          enemyCenterX = cx;
          enemyBarW = Math.max(36, Math.min(72, Math.round(fw * 0.72)));
          tagX = cx;
          if (overview) shadow(c, cx, floorY, fw);
          if (rare) {
            const auraCol = rare === 'elite' ? RARE_COLORS.elite : GOLD;
            const aura = hdAura(foeImg, auraCol);
            const padX = Math.round(3 * (fw / foeImg.naturalWidth));
            const padY = Math.round(3 * (fh / foeImg.naturalHeight));
            c.globalAlpha = still ? .75 : .45 + .4 * (.5 + .5 * Math.sin(fx.t * 5));
            c.drawImage(aura, x - padX, y - padY, fw + padX * 2, fh + padY * 2);
            c.globalAlpha = 1;
          }
          const sprite = hitFlash ? hdSolid(foeImg, WHITE) : rare ? hdRareSprite(foeImg, rare) : foeImg;
          c.drawImage(sprite, x, y, fw, fh);
          if (rare === 'golden') twinkles(c, x, y, fw, fh, fx.t, still, 2);
        };

        // Bag barrikaden står Mine Bossen og slår hen over årerne: den ses dæmpet, til årerne er væk.
        if (mining && f.boss && vein) {
          const bImg = hdEnemy(f.boss);
          if (bImg) {
            const bh = Math.round(Hc * (overview ? .50 : .62)), bw = Math.round(bImg.naturalWidth * (bh / bImg.naturalHeight));
            c.globalAlpha = .6;
            c.drawImage(bImg, Math.round(overview ? W - bw * .88 : EX + fw * .35), floorY - bh + 3, bw, bh);
            c.globalAlpha = 1;
          }
        }
        if (f.phase === 'fight' && f.enemy) {
          let edx = 0;
          if (!still) {
            if (fx.hit > 0) edx = 6;
            else if (fx.hurt > 0) edx = -Math.round(8 * fx.hurt / .12);
            else if (f.enemy.atk > .8) edx = Math.round((f.enemy.atk - .8) / .2 * 5);
          }
          drawFoe(EX + edx, fx.hit > .05);
        } else if (f.phase === 'walk') {
          const p = 1 - Math.max(0, f.timer) / walkLen;
          drawFoe(EX + (W + fw / 2 + 8 - EX) * (1 - p), false);
        }
      }
    }

    // 4. Fangst-ring ved mount.
    if (fx.ring > 0) {
      const r = 10 + (1 - fx.ring) * 48;
      c.strokeStyle = GOLD;
      c.lineWidth = 2.5;
      c.globalAlpha = fx.ring * .9;
      c.beginPath();
      c.ellipse(HX + 8, floorY - 22, r, r * .75, 0, 0, Math.PI * 2);
      c.stroke();
      c.globalAlpha = 1;
    }

    // 5. Gnister, mønter, XP-glimt og item-drops.
    for (const p of fx.parts) {
      c.fillStyle = p.col;
      c.fillRect(Math.round(p.x * sx), Math.round(p.y * sy), p.size * 2, p.size * 2);
    }
    for (const flItem of fx.fly) {
      const p = flyerPos(flItem, fx.t);
      if (!p) continue;
      const x = Math.round(p.x * sx), y = Math.round(p.y * sy);
      if (flItem.kind === 'coin') {
        c.fillStyle = '#e09a2a'; c.fillRect(x - 2, y - 2, 6, 6);
        c.fillStyle = GOLD; c.fillRect(x - 2, y - 2, 4, 4);
      } else if (flItem.kind === 'xp') {
        c.fillStyle = MINT; c.fillRect(x, y, 4, 4);
        c.fillStyle = WHITE; c.fillRect(x, y, 2, 2);
      } else if (flItem.icon) {
        c.drawImage(flItem.icon, x - 8, y - 8, 16, 16);
      }
    }

    // 6. HP- og angrebsbjælker (med dyb #181330 baggrundsramme for maksimal læsbarhed), og livet som tal ved begge.
    c.lineJoin = 'round';
    c.strokeStyle = '#181330';
    /** Et lille, skarpt tal med en tynd mørk kant, så det kan læses mod enhver baggrund. */
    const small = (text: string, x: number, y: number, col: string) => {
      c.lineWidth = 2.5; c.strokeText(text, x, y);
      c.fillStyle = col; c.fillText(text, x, y);
    };
    const hp = (v: number): string => fmt(Math.max(0, Math.ceil(v)));
    const hBarW = overview ? compact ? 56 : 69 : 38;
    const hBarY = Math.max(6, hTop - 9);
    const hpBar = (x: number, y: number, width: number, pct: number, color: string) => {
      const height = overview && !compact ? 5 : 4;
      bar(c, x - width / 2 - 1, y - 1, width + 2, height + 2, 1, '#090d20', '#090d20');
      bar(c, x - width / 2, y, width, height, pct, '#201f34', color);
      if (overview) bar(c, x - width / 2, y, width, 1, pct, '#0000', '#ffffff70');
    };
    const hpTextY = floorY + (compact ? 21 : 24);
    const hpFont = overview ? `700 ${compact ? 11 : 12}px ${LABEL}` : `700 9px ${MONO}`;
    hpBar(HX, hBarY, hBarW, dead ? 0 : Number.isFinite(f.hp) ? f.hp / hs.maxHp : 1, '#62f5c5');
    bar(c, HX - hBarW / 2, floorY + 7, hBarW, overview ? 2 : 3, f.phase === 'fight' ? f.atk : 0, '#181330', WHITE);
    // Vanguard: skjoldet fra runnets start står som en isblå bjælke over heltens liv, til det er slået væk.
    const shielded = !dead && (f.shield ?? 0) > 0;
    if (shielded) {
      const full = hs.maxHp * vanguardShield(s);
      bar(c, HX - hBarW / 2 - 1, hBarY - 5, hBarW + 2, 4, 1, '#181330', '#181330');
      bar(c, HX - hBarW / 2, hBarY - 4, hBarW, 2, full > 0 ? Math.min(1, f.shield! / full) : 1, '#2a2248', SHIELD);
    }
    if (overview && !compact && !dead) {
      c.font = `700 12px ${LABEL}`;
      c.textAlign = 'center';
      small(h.name, HX, hBarY - (shielded ? 10 : 6), WHITE);
    }
    // På Overview står liv og skjold under angrebsbjælken, så der er plads til figurens navn foroven.
    if (!dead && Number.isFinite(f.hp)) {
      c.font = hpFont;
      c.textAlign = 'left';
      const t1 = `${hp(f.hp)}/${hp(hs.maxHp)}`, t2 = shielded ? ` +${hp(f.shield!)}` : '';
      const w1 = c.measureText(t1).width, w2 = t2 ? c.measureText(t2).width : 0;
      const x0 = Math.max(3, Math.min(W - 3 - w1 - w2, HX - (w1 + w2) / 2));
      const y0 = overview ? hpTextY : hBarY - (shielded ? 7 : 3);
      small(t1, x0, y0, WHITE);
      if (t2) small(t2, x0 + w1, y0, SHIELD);
    }
    fx.heroAt = { x: HX + 3, y: hTop + (floorY - hTop) * .52, lim: hBarY + 17 };

    const showLv = RUNS.on && f.mode === 'farm' && !special && tagX > -99 && !dead;
    const lvY = Math.max(11, enemyTop - (overview ? 15 : 23));
    const eHpY = overview ? hpTextY : Math.max(showLv ? lvY + 11 : 10, enemyTop - 12);
    const eBarY = overview ? enemyTop - 9 : eHpY + 3;
    if (f.phase === 'fight' && f.enemy && !special) {
      hpBar(enemyCenterX, eBarY, overview ? hBarW : enemyBarW, f.enemy.hp / f.enemy.maxHp, vein ? '#ffbf7e' : '#f86c65');
      // En åre slår ikke. I et forsøg mod en Mine Boss er bjælken bossens, mens den slår hen over barrikaden.
      if (!vein || f.boss) bar(c, EX - hBarW / 2, floorY + 7, hBarW, overview ? 2 : 3, vein ? f.foeAtk ?? 0 : f.enemy.atk, '#181330', '#ff6a5a');
      // Fjendens liv, også for en åre eller barrikaden i minen.
      if (!dead && Number.isFinite(f.enemy.hp)) {
        c.font = hpFont;
        c.textAlign = 'center';
        const text = `${hp(f.enemy.hp)}/${hp(f.enemy.maxHp)}`, half = c.measureText(text).width / 2 + 3;
        small(text, Math.max(half, Math.min(W - half, enemyCenterX)), eHpY, WHITE);
      }
      fx.foeAt = { x: enemyCenterX - 3, y: enemyTop + (floorY - enemyTop) * .52, lim: eBarY + 17 };
    }

    if (dead) { c.fillStyle = '#181330'; c.globalAlpha = .55; c.fillRect(0, 0, W, Hc); c.globalAlpha = 1; }
    if (fx.flash > 0 && !still) { c.fillStyle = WHITE; c.globalAlpha = Math.min(1, fx.flash) * .8; c.fillRect(0, 0, W, Hc); c.globalAlpha = 1; }

    // 7. Skarp typografi ovenpå (ELITE-mærke, skadetal, banners, DEFEATED).
    c.textAlign = 'center';
    c.lineJoin = 'round';
    c.strokeStyle = '#181330';
    if (rare === 'elite' && tagX > -99 && !dead) {
      c.font = `700 9px ${MONO}`;
      const y = Math.max(10, lvY - (showLv ? 11 : 0));
      c.lineWidth = 3; c.strokeText('ELITE', tagX, y);
      c.fillStyle = RARE_COLORS.elite; c.fillText('ELITE', tagX, y);
    }
    // BOSS over fjenden (version 89): det samme mærke overalt, hvor Boss Damage virker: en Landmark-nodes boss eller vogter, en Dungeons boss og en Mine Boss
    // (når barrikaden er væk). Det står, hvor "Lv 4 Slime" står i et run.
    const labelFont = `700 ${compact ? 11 : 12}px ${LABEL}`;
    if (f.phase === 'fight' && f.enemy && !dead && !special) {
      if (inBoss || (mining && f.boss && !vein) || fl?.guard) {
        c.font = overview ? labelFont : `700 9px ${MONO}`;
        small(overview ? 'Boss' : 'B O S S', enemyCenterX, overview ? lvY : Math.max(9, eHpY - 11), '#ff9988');
      } else if (overview && (vein || fl)) {
        c.font = labelFont;
        const label = vein ? vein.kind === 'wall' ? 'Barricade' : vein.kind === 'geode' ? 'Geode'
          : (vein.kind === 'rich' ? 'Rich ' : '') + ORES[vein.depth - 1]!.name : fl!.name;
        const half = c.measureText(label).width / 2 + 3;
        small(label, Math.min(W - half, enemyCenterX), lvY, WHITE);
      }
    }
    // 20-mobs runs: mobbens level står over den ("Lv 4 Slime"), så man ser, at den bliver stærkere gennem runnet.
    if (showLv) {
      // Atlas: tallet er mobbens ægte level (version 85), som er det samme på alle noder med samme styrke. Det sidste level i runnet er gyldent.
      const lv = f.enemy?.lv ?? runLevel(f.run || runStart(s, h.target), h.target), top = ATLAS.on ? runLevel(runLen(h.target), h.target) : runLevel(RUNS.len);
      const text = `Lv ${ATLAS.on ? mobLevel(h.target, lv) : lv} ${foeName(h.target)}`;
      c.font = overview ? labelFont : `700 10px ${MONO}`;
      const half = c.measureText(text).width / 2 + 3, x = overview && f.phase === 'walk' ? tagX : Math.max(half, Math.min(W - half, tagX)), y = lvY;
      c.lineWidth = 3; c.strokeText(text, x, y);
      // En lille node har kun ét level, så dér er tallet aldrig gyldent.
      c.fillStyle = lv >= top && !idleMob(h.target) ? GOLD : WHITE; c.fillText(text, x, y);
    }
    for (const flTxt of fx.floats) {
      const u = flTxt.t / flTxt.life;
      if (flTxt.num) {
        // Et flyvende tal: det popper, driver lidt til siden i en let bue og fader ud. Det stopper under figurens liv-bjælke.
        const n = flTxt.num, e = 1 - (1 - u) * (1 - u);
        const pop = 1 + (n.heavy ? .7 : .4) * Math.max(0, 1 - flTxt.t / (n.heavy ? .16 : .1));
        c.globalAlpha = Math.min(1, (1 - u) * 2.6);
        c.font = `${n.heavy ? 800 : 700} ${Math.round(n.size * pop)}px ${MONO}`;
        const x = Math.max(12, Math.min(W - 12, flTxt.x + n.dx * e)), y = Math.max(n.lim, flTxt.y - n.rise * e);
        c.lineWidth = n.heavy ? 3.5 : 3; c.strokeText(flTxt.text, x, y);
        c.fillStyle = flTxt.col; c.fillText(flTxt.text, x, y);
        continue;
      }
      const pop = flTxt.big ? 1 : 1 + .55 * Math.max(0, 1 - flTxt.t / .12);
      c.globalAlpha = Math.min(1, (1 - u) * 2.2);
      c.font = `700 ${Math.round((flTxt.big ? 12 : 11) * pop)}px ${MONO}`;
      const edge = c.measureText(flTxt.text).width / 2 + 4;
      const x = Math.max(edge, Math.min(W - edge, flTxt.x * sx));
      const y = Math.max(overview ? compact ? 76 : 96 : 14, flTxt.y * sy - u * (flTxt.big ? 22 : 28));
      c.lineWidth = 3; c.strokeText(flTxt.text, x, y);
      c.fillStyle = flTxt.col; c.fillText(flTxt.text, x, y);
    }
    c.globalAlpha = 1;

    if (fx.banner) {
      const a = Math.min(1, fx.banner.t / .3, (2.6 - fx.banner.t) / .15);
      c.globalAlpha = Math.max(0, a);
      const y = overview ? Hc - 24 : 0;
      c.fillStyle = overview ? '#0d162d' : '#181330'; c.fillRect(0, y, W, 24);
      c.fillStyle = GOLD; c.font = overview ? labelFont : `700 10px ${MONO}`;
      c.fillText(fx.banner.text, W / 2, y + 16, W - 12);
      c.globalAlpha = 1;
    }

    if (dead && !plain) {
      c.fillStyle = WHITE; c.font = `700 13px ${MONO}`;
      // I et run står der, hvor langt helten nåede, så det næste run har noget at slå.
      const over = fx.fell > 0 && f.mode === 'farm' ? `FELL AT ${fx.fell}/${runLen(h.target)}` : 'DEFEATED';
      c.lineWidth = 3; c.strokeText(over, W / 2, Hc / 2 - 6);
      c.fillText(over, W / 2, Hc / 2 - 6);
      c.font = `600 10px ${MONO}`;
      const back = 'Back in ' + Math.max(0, f.timer).toFixed(1) + 's';
      c.strokeText(back, W / 2, Hc / 2 + 11);
      c.fillText(back, W / 2, Hc / 2 + 11);
    }
    return;
  }

  // ---------- fallback til de gamle tekstgitre (kun indtil HD-billeder er afkodet) ----------
  if (!fx.buf || fx.buf.c.width !== Wi) fx.buf = mk(Wi, LANE_H);
  const b = fx.buf.x;
  b.clearRect(0, 0, Wi, LANE_H);
  const sc = getScene(zoneId, Wi);
  b.drawImage(sc.sky, 0, 0);
  const off = fx.dist * 40;
  for (const L of sc.layers) {
    let x0 = -(Math.floor(off * L.p) % LAYER_W);
    for (; x0 < Wi; x0 += LAYER_W) b.drawImage(L.c, x0, 0);
  }
  if (fl) { b.fillStyle = '#0b0718'; b.globalAlpha = .6; b.fillRect(0, 0, Wi, LANE_H); b.globalAlpha = 1; }
  const hero = heroArt(sc.sh, variant);
  b.drawImage(frameAt(hero.frames, f.phase === 'walk' && !still ? fx.t * 7 : 0), hx - 8, G - 16);
  const art = enemyArt(fl ? fl.look : inBoss ? f.boss! : h.target, null);
  const frame = frameAt(art.frames, 0);
  if (!hold && f.phase === 'fight' && f.enemy) b.drawImage(frame, ex - art.size / 2, G - art.size - art.lift);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, Hc);
  c.imageSmoothingEnabled = false;
  c.drawImage(fx.buf.c, 0, 0, Wi, LANE_H, 0, 0, W, Hc);
}
