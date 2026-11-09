// Spillets indhold og konstanter. Navne og tal er pladsholdere, der tunes med simulatoren (`npm run sim`).

// ---------- kamp ----------
/** Sekunder, helten går mellem to kampe. Helten heler imens. */
export const WALK_TIME = 0.8;
/** Andel af max-liv, helten heler pr. sekund, mens den går. */
export const WALK_REGEN = 0.1;
/** Sekunder, før en død helt starter igen mod samme mob. */
export const RESPAWN_TIME = 3;
/** Skade svinger ±10 %. */
export const DAMAGE_SPREAD = 0.1;

// ---------- helte ----------
export const HERO_BASE = { damage: 6, health: 50, speed: 1 };
export const POINTS_PER_LEVEL = 3;
/** XP, der skal til for at gå fra `level` til `level + 1`. */
export const xpToNext = (level: number): number => Math.round(12 * Math.pow(1.2, level - 1));

export type StatId = 'strength' | 'vitality' | 'agility' | 'luck';
export interface StatDef { id: StatId; name: string; desc: string }
export const STATS: readonly StatDef[] = [
  { id: 'strength', name: 'Strength', desc: '+2 damage per point' },
  { id: 'vitality', name: 'Vitality', desc: '+12 health per point' },
  { id: 'agility', name: 'Agility', desc: '+3% attack speed per point' },
  { id: 'luck', name: 'Luck', desc: '+3% loot chance per point' },
];
export const STAT_EFFECT = { strength: 2, vitality: 12, agility: 0.03, luck: 0.03 };

// ---------- gear ----------
export type SlotId = 'weapon' | 'armor' | 'amulet';
export interface SlotDef { id: SlotId; name: string; item: string; effect: string }
export const SLOTS: readonly SlotDef[] = [
  { id: 'weapon', name: 'Weapon', item: 'Sword', effect: 'damage' },
  { id: 'armor', name: 'Armor', item: 'Chestplate', effect: 'health' },
  { id: 'amulet', name: 'Amulet', item: 'Amulet', effect: 'attack speed' },
];
export const MAX_TIER = 10;
export const MERGE_COST = 3;
/** Bonus for en tier: T1 +5 %, T2 +10 %, T3 +20 %, T4 +40 % … Tier 0 betyder intet gear. */
export const gearBonus = (tier: number): number => (tier <= 0 ? 0 : 0.05 * Math.pow(2, tier - 1));

// ---------- fjender ----------
// Fjendernes tal vokser eksponentielt med deres "power". Hver mob og boss har en power.
export const CURVE = {
  hp: 15, hpGrowth: 1.5,
  dmg: 3, dmgGrowth: 1.38,
  speed: 0.8,
  xp: 3, xpGrowth: 1.32,
  gold: 2, goldGrowth: 1.38,
};
/** Grundchance for at en mob dropper sit item. Luck ganger den op. */
export const BASE_DROP_CHANCE = 0.08;
const BOSS = { hp: 10, dmg: 1.6, speed: 0.9 };
const WARDEN = { hp: 15, dmg: 2, speed: 0.9 };

export interface EnemyStats { hp: number; dmg: number; speed: number }
export interface Drop { slot: SlotId; tier: number; chance: number }
export interface MobDef extends EnemyStats {
  id: string; name: string; zone: string;
  /** 1 er den letteste mob i zonen. Vises som "T1", "T2" … på kortet. */
  rank: number;
  power: number;
  xp: number; gold: number;
  drop: Drop;
}
export interface Requirement { mob: string; kills: number }
export interface BossDef extends EnemyStats {
  id: string; name: string;
  kind: 'boss' | 'warden';
  /** Zonen, bossen står i. */
  zone: string;
  power: number;
  req: Requirement[];
  /** En warden kræver, at denne boss er klaret først. */
  after?: string;
}
export interface ZoneDef {
  id: string; name: string; world: number;
  mobs: MobDef[];
  boss: BossDef;
  /** Bossen, der låser zonen op. Den første zone er åben fra start. */
  unlockedBy?: string;
}
export interface WorldDef { id: number; name: string; zones: ZoneDef[]; warden: BossDef }

const grow = (base: number, growth: number, power: number) => base * Math.pow(growth, power);

function mob(id: string, name: string, zone: string, rank: number, power: number, slot: SlotId, tier: number): MobDef {
  return {
    id, name, zone, rank, power,
    hp: grow(CURVE.hp, CURVE.hpGrowth, power),
    dmg: grow(CURVE.dmg, CURVE.dmgGrowth, power),
    speed: CURVE.speed,
    xp: grow(CURVE.xp, CURVE.xpGrowth, power),
    gold: grow(CURVE.gold, CURVE.goldGrowth, power),
    drop: { slot, tier, chance: BASE_DROP_CHANCE },
  };
}

function boss(id: string, name: string, zone: string, power: number, req: Requirement[], kind: 'boss' | 'warden' = 'boss', after?: string): BossDef {
  const m = kind === 'warden' ? WARDEN : BOSS;
  return {
    id, name, kind, zone, power, req, after,
    hp: grow(CURVE.hp, CURVE.hpGrowth, power) * m.hp,
    dmg: grow(CURVE.dmg, CURVE.dmgGrowth, power) * m.dmg,
    speed: CURVE.speed * m.speed,
  };
}

// ---------- World 1 ----------
// Hver zone har tre mobs, der hver dropper én slot. Zone n dropper tier n, så merge driver de højere tiers.
// Slots roterer mellem zonerne, så bossernes kill-krav (på de to sværeste mobs) fører spilleren rundt i alle tre gear-spor.
const MEADOW: ZoneDef = {
  id: 'meadow', name: 'Meadow', world: 1,
  mobs: [
    mob('slime', 'Slime', 'meadow', 1, 0, 'weapon', 1),
    mob('wolf', 'Wolf', 'meadow', 2, 1, 'armor', 1),
    mob('boar', 'Boar', 'meadow', 3, 2, 'amulet', 1),
  ],
  boss: boss('meadow-boss', 'Meadow Brute', 'meadow', 3, [{ mob: 'wolf', kills: 100 }, { mob: 'boar', kills: 50 }]),
};
const FOREST: ZoneDef = {
  id: 'forest', name: 'Forest', world: 1, unlockedBy: 'meadow-boss',
  mobs: [
    mob('spider', 'Spider', 'forest', 1, 4, 'amulet', 2),
    mob('bear', 'Bear', 'forest', 2, 5, 'weapon', 2),
    mob('treant', 'Treant', 'forest', 3, 6, 'armor', 2),
  ],
  boss: boss('forest-boss', 'Elder Treant', 'forest', 7, [{ mob: 'bear', kills: 250 }, { mob: 'treant', kills: 125 }]),
};
const CAVES: ZoneDef = {
  id: 'caves', name: 'Caves', world: 1, unlockedBy: 'forest-boss',
  mobs: [
    mob('bat', 'Bat', 'caves', 1, 8, 'armor', 3),
    mob('golem', 'Golem', 'caves', 2, 9, 'amulet', 3),
    mob('wraith', 'Wraith', 'caves', 3, 10, 'weapon', 3),
  ],
  boss: boss('caves-boss', 'Cave Wyrm', 'caves', 11, [{ mob: 'golem', kills: 200 }, { mob: 'wraith', kills: 100 }]),
};

export const WORLDS: readonly WorldDef[] = [
  {
    id: 1, name: 'World 1',
    zones: [MEADOW, FOREST, CAVES],
    warden: boss('warden-1', 'The Warden', 'caves', 12, [{ mob: 'wraith', kills: 250 }], 'warden', 'caves-boss'),
  },
];

// ---------- opslag ----------
export const ZONES: readonly ZoneDef[] = WORLDS.flatMap(w => w.zones);
export const MOBS: readonly MobDef[] = ZONES.flatMap(z => z.mobs);
export const BOSSES: readonly BossDef[] = WORLDS.flatMap(w => [...w.zones.map(z => z.boss), w.warden]);

const byId = <T extends { id: string }>(list: readonly T[]) => new Map(list.map(x => [x.id, x]));
const ZONE_BY = byId(ZONES), MOB_BY = byId(MOBS), BOSS_BY = byId(BOSSES);

export function zoneDef(id: string): ZoneDef {
  const z = ZONE_BY.get(id);
  if (!z) throw new Error('Unknown zone: ' + id);
  return z;
}
export function mobDef(id: string): MobDef {
  const m = MOB_BY.get(id);
  if (!m) throw new Error('Unknown mob: ' + id);
  return m;
}
export function bossDef(id: string): BossDef {
  const b = BOSS_BY.get(id);
  if (!b) throw new Error('Unknown boss: ' + id);
  return b;
}
