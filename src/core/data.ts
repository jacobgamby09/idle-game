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
/**
 * Hvert level over 1 lægger dette til en bonus, der ganger heltens Damage og Health op (Lv 11 giver +80 %).
 * Gear giver grundtallene, og level ganger dem. Der er ingen stat points.
 */
export const LEVEL_BONUS = 0.08;
export const levelMult = (level: number): number => 1 + LEVEL_BONUS * (level - 1);
/** XP, der skal til for at gå fra `level` til `level + 1`. */
export const xpToNext = (level: number): number => Math.round(12 * Math.pow(1.2, level - 1));

/**
 * XP efter level-forskel. Hver mob har et vejledende level.
 * En helt under det får en bonus pr. level (med loft). En helt over det får mindre XP pr. level, efter et par levels'
 * frirum og ned til et gulv. Kun XP rammes, ikke Gold og drops, så de lave zoner stadig er værd at stå i.
 */
export const XP_RULE = { underStep: 0.1, underCap: 2, overGrace: 3, overStep: 0.1, overFloor: 0.1 };
/** Hvad en mobs XP ganges med for en helt på `heroLevel`. 1 er fuld XP. */
export function xpMult(heroLevel: number, mobLevel: number): number {
  const under = mobLevel - heroLevel;
  if (under >= 0) return Math.min(XP_RULE.underCap, 1 + XP_RULE.underStep * under);
  const over = Math.max(0, -under - XP_RULE.overGrace);
  return Math.max(XP_RULE.overFloor, 1 - XP_RULE.overStep * over);
}

// ---------- ascension ----------
/**
 * Essence for at ascende på et level: (level - fromLevel) i anden, delt med divisor og rundet ned. Kurven er stejl,
 * så de høje levels giver klart mest, og under level 14 giver en ascension ingenting.
 * Hver optjent Essence giver xpPerEssence ekstra XP til den helt, også efter den er brugt på traits.
 */
export const ESSENCE = { fromLevel: 10, divisor: 10, xpPerEssence: 0.02 };
export const essenceFor = (level: number): number =>
  Math.floor(Math.pow(Math.max(0, level - ESSENCE.fromLevel), 2) / ESSENCE.divisor);

export type TraitId = 'might' | 'vigor' | 'haste' | 'fortune';
export interface TraitDef {
  id: TraitId; name: string;
  /** Maks antal upgrades. Man får dem alle før eller siden. */
  max: number;
  /** Hvad én upgrade giver: andel af Damage, Health eller loot chance, eller angreb pr. sekund for Haste. */
  step: number;
  /** Prisen for den første upgrade. Upgrade nr. n koster cost gange n. */
  cost: number;
}
/** Tallene er pladsholdere. Haste er holdt lav, og Fortune er sjælden og dyr, fordi loot chance skal være svær at få. */
export const TRAITS: readonly TraitDef[] = [
  { id: 'might', name: 'Might', max: 10, step: 0.1, cost: 2 },
  { id: 'vigor', name: 'Vigor', max: 10, step: 0.1, cost: 2 },
  { id: 'haste', name: 'Haste', max: 5, step: 0.05, cost: 5 },
  { id: 'fortune', name: 'Fortune', max: 5, step: 0.01, cost: 10 },
];

// ---------- gear ----------
export type SlotId = 'weapon' | 'armor' | 'amulet';
export interface SlotDef { id: SlotId; name: string; item: string; effect: string }
export const SLOTS: readonly SlotDef[] = [
  { id: 'weapon', name: 'Weapon', item: 'Sword', effect: 'Damage' },
  { id: 'armor', name: 'Armor', item: 'Chestplate', effect: 'Health' },
  { id: 'amulet', name: 'Amulet', item: 'Amulet', effect: 'attack speed' },
];
export const MAX_TIER = 10;
export const MERGE_COST = 3;
/**
 * Gear giver faste tal, der lægges til heltens grundtal: Weapon giver Damage, Armor giver Health,
 * og Amulet giver angreb pr. sekund. Weapon og Armor vokser med en fast faktor pr. tier, og Amulet med et fast trin,
 * så attack speed ikke stikker af. Tier 0 betyder intet gear. Tallene er pladsholdere.
 */
export const GEAR_CURVE = {
  weapon: { base: 14, growth: 1.5 },
  armor: { base: 60, growth: 1.5 },
  amulet: { step: 0.15 },
};
export function gearStat(slot: SlotId, tier: number): number {
  if (tier <= 0) return 0;
  if (slot === 'amulet') return Math.round(GEAR_CURVE.amulet.step * tier * 100) / 100;
  const c = GEAR_CURVE[slot];
  return Math.round(c.base * Math.pow(c.growth, tier - 1));
}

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
  /** 1 er den letteste mob i zonen. */
  rank: number;
  power: number;
  /** Vejledende level. Bestemmer, hvor meget XP en helt får her (se xpMult). */
  level: number;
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

function mob(id: string, name: string, zone: string, rank: number, power: number, level: number, slot: SlotId, tier: number): MobDef {
  return {
    id, name, zone, rank, power, level,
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
// Hver zone har tre mobs, der hver dropper én slot. Tallene i mob() er: rank, power, vejledende level, slot og tier.
// De vejledende levels følger nogenlunde det level, en helt har, når den når til mobben. Zone n dropper tier n, så merge driver de højere tiers.
// Slots roterer mellem zonerne, så bossernes kill-krav (på de to sværeste mobs) fører spilleren rundt i alle tre gear-spor.
const MEADOW: ZoneDef = {
  id: 'meadow', name: 'Meadow', world: 1,
  mobs: [
    mob('slime', 'Slime', 'meadow', 1, 0, 1, 'weapon', 1),
    mob('wolf', 'Wolf', 'meadow', 2, 1, 6, 'armor', 1),
    mob('boar', 'Boar', 'meadow', 3, 2, 12, 'amulet', 1),
  ],
  boss: boss('meadow-boss', 'Meadow Brute', 'meadow', 3, [{ mob: 'wolf', kills: 100 }, { mob: 'boar', kills: 50 }]),
};
const FOREST: ZoneDef = {
  id: 'forest', name: 'Forest', world: 1, unlockedBy: 'meadow-boss',
  mobs: [
    mob('spider', 'Spider', 'forest', 1, 4, 17, 'amulet', 2),
    mob('bear', 'Bear', 'forest', 2, 5, 21, 'weapon', 2),
    mob('treant', 'Treant', 'forest', 3, 6, 25, 'armor', 2),
  ],
  boss: boss('forest-boss', 'Elder Treant', 'forest', 7, [{ mob: 'bear', kills: 250 }, { mob: 'treant', kills: 125 }]),
};
const CAVES: ZoneDef = {
  id: 'caves', name: 'Caves', world: 1, unlockedBy: 'forest-boss',
  mobs: [
    mob('bat', 'Bat', 'caves', 1, 8, 30, 'armor', 3),
    mob('golem', 'Golem', 'caves', 2, 9, 38, 'amulet', 3),
    mob('wraith', 'Wraith', 'caves', 3, 10, 46, 'weapon', 3),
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

/** Zonens vejledende levels: fra den letteste til den sværeste mob. */
export function zoneLevels(z: ZoneDef): { min: number; max: number } {
  const lv = z.mobs.map(m => m.level);
  return { min: Math.min(...lv), max: Math.max(...lv) };
}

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
