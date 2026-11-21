// Fælles data til world-buddene: en world som zoner, mobs og bosser med det, oversigten skal vise.
// World 1 læses fra spillets egen kerne (zoner, drops, sværhedsgrad for hver helt, bossernes krav). World 2 findes ikke i spillet,
// så den er en pladsholder med seks zoner (navne og figurer er lånt), der kun er her for at vise, hvordan buddene tager flere zoner.
import {
  WORLDS, bossDef, bossStatus, estimate, mobDef, reqProgress, xpMult, zoneOpen,
  type BossDef, type Difficulty, type GameState, type MobDef, type SlotId,
} from '../../src/core/index';
import { enemyTags } from '../../src/ui/labels';
import { caves, cleared, forest, fresh } from '../presets';

export interface MobVM {
  id: string; name: string; art: string; tags: string[];
  slot: SlotId; tier: number;
  /** Sværhedsgrad og XP-faktor pr. helt. */
  diff: Difficulty[]; xm: number[];
}
export type BossState = 'locked' | 'requirements' | 'ready' | 'defeated';
export interface BossVM {
  id: string; name: string; art: string; kind: 'boss' | 'warden'; tags: string[];
  status: BossState;
  reqs: { name: string; kills: number; need: number }[];
}
export interface ZoneVM {
  id: string; name: string;
  /** Hvilken af spillets tre baggrunde zonen låner. */
  biome: string;
  open: boolean;
  /** Hvad der åbner zonen, fx "Defeat Meadow Brute". */
  lock: string;
  mobs: MobVM[]; boss: BossVM;
}
export interface WorldVM { id: number; name: string; open: boolean; lock: string; zones: ZoneVM[]; warden: BossVM; placeholder: boolean }
export interface HeroVM { name: string; level: number; at: string }

export const STATES = [
  { id: 'start', label: 'Start' },
  { id: 'forest', label: 'Forest åben' },
  { id: 'caves', label: 'Caves, to helte' },
  { id: 'w2', label: 'World 2, seks zoner' },
] as const;
export type StateId = (typeof STATES)[number]['id'];

export const model = $state({
  worlds: [] as WorldVM[],
  heroes: [] as HeroVM[],
  /** Valgt world (indeks) og valgt helt. */
  world: 0,
  hero: 0,
  /** Arket nederst: en zone, en mob eller en boss, eller null. */
  sheet: null as { zone?: string; mob?: string; boss?: string } | null,
  note: '',
});

// ---------- World 1 fra kernen ----------
function mobVM(s: GameState, m: MobDef): MobVM {
  return {
    id: m.id, name: m.name, art: m.id, tags: enemyTags(m).map(t => t.text),
    slot: m.drop.slot, tier: m.drop.tier,
    diff: s.heroes.map(h => estimate(s, h, m.id).difficulty),
    xm: s.heroes.map(h => xpMult(h.level, m.level)),
  };
}
function bossVM(s: GameState, b: BossDef): BossVM {
  const status = bossStatus(s, b.id) as BossState;
  return {
    id: b.id, name: b.name, art: b.id, kind: b.kind === 'warden' ? 'warden' : 'boss',
    tags: status === 'locked' ? [] : enemyTags(b).map(t => t.text), status,
    reqs: reqProgress(s, b.id).map(r => ({ name: mobDef(r.mob).name, kills: Math.min(r.kills, r.need), need: r.need })),
  };
}
function world1(s: GameState): WorldVM {
  const w = WORLDS[0]!;
  return {
    id: 1, name: 'World 1', open: true, lock: '', placeholder: false,
    zones: w.zones.map(z => ({
      id: z.id, name: z.name, biome: z.id, open: zoneOpen(s, z.id),
      lock: z.unlockedBy ? `Defeat ${bossDef(z.unlockedBy).name}` : '',
      mobs: z.mobs.map(m => mobVM(s, m)), boss: bossVM(s, z.boss),
    })),
    warden: bossVM(s, w.warden),
  };
}

// ---------- World 2 som pladsholder ----------
type Row = [name: string, art: string, slot: SlotId, tier: number, tags?: string[]];
const W2: { id: string; name: string; biome: string; mobs: Row[]; boss: [string, string, string[]]; req: [number, number] }[] = [
  { id: 'marsh', name: 'Marsh', biome: 'forest', mobs: [['Toad', 'slime', 'weapon', 4], ['Heron', 'bat', 'shield', 3, ['Swift']], ['Bog Hound', 'wolf', 'armor', 4]], boss: ['Mire King', 'meadow-boss', ['Regen 0.5%/s']], req: [150, 80] },
  { id: 'dunes', name: 'Dunes', biome: 'meadow', mobs: [['Scarab', 'spider', 'amulet', 4, ['Swift']], ['Jackal', 'wolf', 'weapon', 5], ['Sand Golem', 'golem', 'armor', 5, ['Armor 900']]], boss: ['Dune Colossus', 'caves-boss', ['Armor 1.2k', 'Enrage']], req: [180, 90] },
  { id: 'tundra', name: 'Tundra', biome: 'caves', mobs: [['Ice Bat', 'bat', 'shield', 4, ['Swift']], ['Mammoth', 'boar', 'armor', 6, ['Armor 2.1k']], ['Frost Wraith', 'wraith', 'amulet', 5, ['Regen 3%/s']], ['Yeti', 'bear', 'weapon', 6]], boss: ['Old Frost', 'forest-boss', ['Armor 3k', 'Regen 0.5%/s']], req: [220, 110] },
  { id: 'ruins', name: 'Ruins', biome: 'forest', mobs: [['Sentinel', 'golem', 'shield', 5, ['Armor 5k']], ['Shade', 'wraith', 'weapon', 7, ['Swift']], ['Vine Horror', 'treant', 'amulet', 6, ['Regen 3%/s']]], boss: ['The Archivist', 'meadow-boss', ['Swift', 'Enrage']], req: [260, 130] },
  { id: 'volcano', name: 'Volcano', biome: 'caves', mobs: [['Ember Slime', 'slime', 'weapon', 8], ['Magma Boar', 'boar', 'armor', 7, ['Armor 9k']], ['Ash Bat', 'bat', 'shield', 6, ['Swift']]], boss: ['Cinder Wyrm', 'caves-boss', ['Armor 14k', 'Enrage']], req: [300, 150] },
  { id: 'abyss', name: 'Abyss', biome: 'caves', mobs: [['Lurker', 'spider', 'amulet', 7, ['Swift']], ['Deep One', 'bear', 'weapon', 9], ['Void Wraith', 'wraith', 'armor', 8, ['Swift', 'Regen 3%/s']]], boss: ['The Drowned', 'forest-boss', ['Armor 30k', 'Regen 0.5%/s']], req: [340, 170] },
];
/** Sværhedsgrad for de to helte i hver af World 2's zoner i tilstanden "World 2, seks zoner". */
const W2_DIFF: Difficulty[][][] = [
  [['easy', 'easy'], ['easy', 'fair'], ['fair', 'fair']],
  [['fair', 'hard'], ['hard', 'deadly'], ['hard', 'deadly']],
];
function world2(open: boolean, heroes: number): WorldVM {
  const zones: ZoneVM[] = W2.map((z, zi) => {
    const zopen = open && zi <= 1, done = open && zi === 0;
    return {
      id: z.id, name: z.name, biome: z.biome, open: zopen,
      lock: zi === 0 ? 'Defeat The Warden' : `Defeat ${W2[zi - 1]!.boss[0]}`,
      mobs: z.mobs.map(([name, art, slot, tier, tags], mi) => ({
        id: `${z.id}-${mi}`, name, art, tags: tags ?? [], slot, tier,
        diff: Array.from({ length: heroes }, (_, h) => W2_DIFF[zi]?.[mi]?.[Math.min(h, 1)] ?? 'deadly'),
        xm: Array.from({ length: heroes }, (_, h) => (zi === 0 ? 0.7 : h === 0 ? 1.2 : 1.6)),
      })),
      boss: {
        id: z.id + '-boss', name: z.boss[0], art: z.boss[1], kind: 'boss', tags: zopen ? z.boss[2] : [],
        status: done ? 'defeated' : zopen ? 'requirements' : 'locked',
        reqs: [
          { name: z.mobs[z.mobs.length - 2]![0], kills: done ? z.req[0] : zopen ? Math.round(z.req[0] * 0.62) : 0, need: z.req[0] },
          { name: z.mobs[z.mobs.length - 1]![0], kills: done ? z.req[1] : zopen ? Math.round(z.req[1] * 0.15) : 0, need: z.req[1] },
        ],
      },
    };
  });
  return {
    id: 2, name: 'World 2', open, lock: 'Defeat The Warden', placeholder: true, zones,
    warden: { id: 'warden-2', name: 'The Second Warden', art: 'warden-1', kind: 'warden', tags: [], status: 'locked', reqs: [{ name: 'Void Wraith', kills: 0, need: 400 }] },
  };
}

// ---------- tilstande ----------
export function load(id: StateId): void {
  const s = id === 'start' ? fresh() : id === 'forest' ? forest() : id === 'caves' ? caves() : cleared();
  model.worlds = [world1(s), world2(id === 'w2', s.heroes.length)];
  model.heroes = s.heroes.map(h => ({ name: h.name, level: h.level, at: h.target }));
  if (id === 'w2') { model.heroes[0]!.at = 'dunes-0'; model.heroes[1]!.at = 'marsh-2'; }
  model.world = id === 'w2' ? 1 : 0;
  model.hero = 0;
  model.sheet = null;
  model.note = '';
}

// ---------- opslag og handlinger ----------
export const world = (): WorldVM => model.worlds[model.world]!;
export const zoneOfMob = (mobId: string): ZoneVM | undefined => model.worlds.flatMap(w => w.zones).find(z => z.mobs.some(m => m.id === mobId));
export const findZone = (id: string): ZoneVM | undefined => model.worlds.flatMap(w => w.zones).find(z => z.id === id);
export const findMob = (id: string): MobVM | undefined => zoneOfMob(id)?.mobs.find(m => m.id === id);
export const findBoss = (id: string): BossVM | undefined => model.worlds.flatMap(w => [...w.zones.map(z => z.boss), w.warden]).find(b => b.id === id);
/** Numrene på de helte, der står på en mob eller et sted i en zone. */
export const heroesAt = (mobId: string): number[] => model.heroes.flatMap((h, i) => (h.at === mobId ? [i] : []));
export const heroesIn = (z: ZoneVM): number[] => model.heroes.flatMap((h, i) => (z.mobs.some(m => m.id === h.at) ? [i] : []));
/** Hvor langt bossens krav er, 0 til 1. */
export const bossPct = (b: BossVM): number => b.reqs.reduce((n, r) => n + Math.min(1, r.kills / r.need), 0) / Math.max(1, b.reqs.length);

let noteTimer = 0;
function say(text: string) {
  model.note = text;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => { model.note = ''; }, 2600) as unknown as number;
}

/** Sender den valgte helt til en mob. */
export function send(mobId: string): void {
  const z = zoneOfMob(mobId), h = model.heroes[model.hero]!;
  if (!z?.open || h.at === mobId) return;
  h.at = mobId;
  model.sheet = null;
  say(`${h.name} is now hunting ${findMob(mobId)!.name}`);
}

/** Slår en boss, der er klar, så man kan se oversigten rykke: den næste zone åbner. I mockuppen vinder man altid. */
export function challenge(bossId: string): void {
  const w = model.worlds.find(x => x.warden.id === bossId || x.zones.some(z => z.boss.id === bossId));
  const b = findBoss(bossId);
  if (!w || !b || b.status !== 'ready') return;
  b.status = 'defeated';
  model.sheet = null;
  const i = w.zones.findIndex(z => z.boss.id === bossId), next = w.zones[i + 1];
  if (i >= 0 && next) {
    next.open = true;
    next.boss.status = 'requirements';
    say(`${b.name} defeated · ${next.name} unlocked`);
  } else if (i >= 0) {
    w.warden.status = 'requirements';
    say(`${b.name} defeated · ${w.warden.name} awaits`);
  } else {
    const after = model.worlds[model.worlds.indexOf(w) + 1];
    if (after) { after.open = true; after.zones[0]!.open = true; after.zones[0]!.boss.status = 'requirements'; }
    say(`${b.name} defeated${after ? ` · ${after.name} unlocked` : ''}`);
  }
}

/** Fylder en boss' krav, så den kan udfordres (til at prøve flowet uden at vente). */
export function fill(bossId: string): void {
  const b = findBoss(bossId);
  if (!b || b.status !== 'requirements') return;
  for (const r of b.reqs) r.kills = r.need;
  b.status = 'ready';
}
