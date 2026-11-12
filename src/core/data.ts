// Spillets indhold og konstanter. Navne og tal er pladsholdere, der tunes med simulatoren (`npm run sim`).

// ---------- offline-tid ----------
/** Loftet på offline-tid i sekunder. Tid derudover tæller ikke. Kan senere blive en upgrade. */
export const OFFLINE_CAP = 4 * 3600;

// ---------- kamp ----------
// Tempoet starter langsomt og købes hurtigere i Gold-shoppen (se SHOP). Tallene her er uden upgrades.
/** Sekunder, helten går mellem to kampe. Helten heler imens. */
export const WALK_TIME = 3;
/** Andel af max-liv, helten heler på én tur mellem to kampe. Den er fast pr. tur, så en kortere tur ikke giver mindre heling. */
export const WALK_HEAL = 0.15;
/** Sekunder, før en død helt starter igen mod samme mob. */
export const RESPAWN_TIME = 10;
/** Skade svinger ±10 %. */
export const DAMAGE_SPREAD = 0.1;
/** Et slag gør altid mindst denne andel af sin skade, uanset fjendens Armor eller heltens Block. */
export const MIN_HIT = 0.1;
/**
 * Kritiske slag. Chancen er 0 fra start, og et crit ganger slaget med `mult`. Begge dele hæves af traits (Precision og Ferocity).
 * Crit ganges på, før fjendens Armor trækkes fra, så et crit slår igennem, hvor et almindeligt slag bliver spist.
 */
export const CRIT = { chance: 0, mult: 1.5 };

// ---------- Gold-shop ----------
// Gold køber upgrades, der gælder alle helte. Hver upgrade har et maks, og level n koster cost × growth^n.
// Tempoet (Stride, Recovery, Rest) har et loft, så det ikke stikker af. Bounty er den lange gold sink.
// Sharpen og Toughen er små og dyre, så gear og ascension stadig er vejen forbi en mur.
export type ShopId = 'stride' | 'recovery' | 'rest' | 'bounty' | 'sharpen' | 'toughen';
export interface ShopDef {
  id: ShopId;
  name: string;
  /** Sektionen i shoppen. Nye systemer får deres egen sektion senere. */
  section: 'battle';
  /** Hvad upgraden gør, til visning. */
  desc: string;
  /** Effekten pr. level: sekunder for Stride og Recovery, andele for resten. */
  step: number;
  max: number;
  /** Prisen for det første level og faktoren, den vokser med pr. level. */
  cost: number;
  growth: number;
}
export const SHOP: readonly ShopDef[] = [
  { id: 'stride', name: 'Stride', section: 'battle', desc: 'Time between enemies', step: 0.2, max: 10, cost: 25, growth: 2.8 },
  { id: 'recovery', name: 'Recovery', section: 'battle', desc: 'Wait after a hero dies', step: 1, max: 8, cost: 30, growth: 2.3 },
  { id: 'rest', name: 'Rest', section: 'battle', desc: 'Health restored between fights', step: 0.03, max: 5, cost: 40, growth: 3 },
  { id: 'bounty', name: 'Bounty', section: 'battle', desc: 'Gold from kills', step: 0.05, max: 20, cost: 30, growth: 1.6 },
  { id: 'sharpen', name: 'Sharpen', section: 'battle', desc: 'Damage for all heroes', step: 0.03, max: 10, cost: 60, growth: 3 },
  { id: 'toughen', name: 'Toughen', section: 'battle', desc: 'Health for all heroes', step: 0.03, max: 10, cost: 60, growth: 3 },
];

// ---------- helte ----------
export const HERO_BASE = { damage: 10, health: 60, speed: 0.8 };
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
export const ESSENCE = { fromLevel: 10, divisor: 15, xpPerEssence: 0.02 };
export const essenceFor = (level: number): number =>
  Math.floor(Math.pow(Math.max(0, level - ESSENCE.fromLevel), 2) / ESSENCE.divisor);

/**
 * Det første level, hvor en ascension giver Essence. Indtil en helt har nået det, er ascension skjult i UI'et,
 * så nye mekanikker bliver introduceret løbende.
 */
export const ASCENSION_UNLOCK_LEVEL: number = (() => { let l = 1; while (essenceFor(l) < 1) l++; return l; })();

export type TraitId = 'might' | 'vigor' | 'haste' | 'fortune' | 'precision' | 'ferocity';
export interface TraitDef {
  id: TraitId; name: string;
  /** Maks antal upgrades. Man får dem alle før eller siden. */
  max: number;
  /** Hvad én upgrade giver: andel af Damage, Health, loot chance eller crit chance, angreb pr. sekund for Haste, eller tillæg til crit-faktoren for Ferocity. */
  step: number;
  /** Prisen for den første upgrade. Upgrade nr. n koster cost gange n i anden, så de sidste upgrades er dyre. */
  cost: number;
}
/** Tallene er pladsholdere. Haste er holdt lav, og Fortune er sjælden og dyr, fordi loot chance skal være svær at få. */
export const TRAITS: readonly TraitDef[] = [
  { id: 'might', name: 'Might', max: 10, step: 0.1, cost: 2 },
  { id: 'vigor', name: 'Vigor', max: 10, step: 0.1, cost: 2 },
  { id: 'haste', name: 'Haste', max: 5, step: 0.05, cost: 5 },
  { id: 'fortune', name: 'Fortune', max: 5, step: 0.01, cost: 10 },
  // Crit: Precision giver chancen (op til 20 %), og Ferocity gør hvert crit større (fra ×1,5 til ×2,5).
  { id: 'precision', name: 'Precision', max: 10, step: 0.02, cost: 3 },
  { id: 'ferocity', name: 'Ferocity', max: 10, step: 0.1, cost: 3 },
];

// ---------- gear ----------
export type SlotId = 'weapon' | 'armor' | 'amulet' | 'shield';
export interface SlotDef {
  id: SlotId; name: string; item: string; effect: string;
  /** Slottet er skjult, til denne zone er åben (eller man har fundet et item til det). */
  zone?: string;
}
export const SLOTS: readonly SlotDef[] = [
  { id: 'weapon', name: 'Weapon', item: 'Sword', effect: 'Damage' },
  { id: 'armor', name: 'Armor', item: 'Chestplate', effect: 'Health' },
  { id: 'amulet', name: 'Amulet', item: 'Amulet', effect: 'attack speed' },
  { id: 'shield', name: 'Shield', item: 'Shield', effect: 'Block', zone: 'forest' },
];
export const MAX_TIER = 10;
/**
 * Antal ens items, et merge koster, efter den tier, der merges fra: T1 → T2 koster 3, T2 → T3 koster 5 osv.
 * De første tiers er hurtige, og derfra skal der grindes.
 */
export const MERGE_COSTS: readonly number[] = [3, 5, 8, 12, 18, 27, 40, 60, 90];
export const mergeCost = (tier: number): number => MERGE_COSTS[Math.max(0, Math.min(MERGE_COSTS.length - 1, tier - 1))]!;
/**
 * Gear giver faste tal, der lægges til heltens grundtal: Weapon giver Damage, Armor giver Health,
 * Amulet giver angreb pr. sekund, og Shield giver Block (et fast tal, der trækkes fra hvert slag, helten får).
 * Weapon, Armor og Shield vokser med en fast faktor pr. tier, og Amulet med et fast trin,
 * så attack speed ikke stikker af. Tier 0 betyder intet gear. Tallene er pladsholdere.
 */
export const GEAR_CURVE = {
  weapon: { base: 5, growth: 1.6 },
  armor: { base: 30, growth: 1.6 },
  amulet: { step: 0.1 },
  shield: { base: 2, growth: 1.6 },
};
export function gearStat(slot: SlotId, tier: number): number {
  if (tier <= 0) return 0;
  if (slot === 'amulet') return Math.round(GEAR_CURVE.amulet.step * tier * 100) / 100;
  const c = GEAR_CURVE[slot];
  return Math.round(c.base * Math.pow(c.growth, tier - 1));
}

// ---------- fjender ----------
// Fjendernes tal vokser eksponentielt med deres "power". Liv og skade vokser med samme faktor, så ét trin i power
// kræver, at helten bliver 1,5 gange stærkere på både Damage og Health (ca. 2,2 gange målt på liv gange skade).
// Inde i en zone er der ét trin mellem mobs, og mellem to zoner er der ZONE_GAP (ca. 3 gange stærkere).
export const CURVE = {
  hp: 28, hpGrowth: 1.5,
  dmg: 3.5, dmgGrowth: 1.5,
  speed: 0.8,
  xp: 3, xpGrowth: 1.5,
  gold: 2, goldGrowth: 1.5,
};
/** Afstanden i power fra den sidste mob i en zone til den første i den næste. */
export const ZONE_GAP = 1.7;
/** Grundchance for at en mob dropper sit item. Luck ganger den op. */
export const BASE_DROP_CHANCE = 0.05;
const BOSS = { hp: 10, dmg: 1.6, speed: 0.9 };
const WARDEN = { hp: 12, dmg: 1.8, speed: 0.9 };

// ---------- fjendernes egenskaber ----------
// En fjende kan have egenskaber, som bestemmer, hvilke af heltens tal der tæller:
//  - Armor: et fast tal trækkes fra hvert af heltens slag. Svaret er hårde slag (Weapon og Damage). Attack speed hjælper ikke.
//  - Swift: slår oftere med mindre skade pr. slag. Svaret er Block, der trækker et fast tal fra hvert slag, helten får.
//  - Regenerating: heler en andel af sit liv pr. sekund. Svaret er tempo. Er heltens skade for lav, dør fjenden aldrig.
//  - Enrage (kun bosser): slår hårdere, jo længere kampen varer. Svaret er en kort kamp.
// Et slag gør altid mindst MIN_HIT af sin skade, så intet er helt låst.
export interface EnemyProps {
  /** Armor målt i "fair slag": 1 er det slag, der fælder en mob med samme power på FAIR_HITS slag. */
  armor?: number;
  swift?: boolean;
  /** Andel af max-liv, fjenden heler pr. sekund. */
  regen?: number;
  enrage?: boolean;
}
/** En fair mob tager dette antal slag. Bruges til at måle Armor. */
export const FAIR_HITS = 4;
/** Swift: så meget oftere slår fjenden, og så meget skade gør hvert slag. */
export const SWIFT = { speed: 2, dmg: 0.9 };
/** Enrage: for hver `every` sekunder en kamp har varet, slår fjenden `step` hårdere. */
export const ENRAGE = { every: 5, step: 0.1 };
/** Hvad en fjende med Enrage ganger sin skade med, når kampen har varet `seconds`. */
export const enrageMult = (seconds: number): number => 1 + ENRAGE.step * Math.floor(seconds / ENRAGE.every);

export interface EnemyStats {
  hp: number; dmg: number; speed: number;
  /** Fast tal, der trækkes fra hvert af heltens slag. 0 uden Armor. */
  armor: number;
  /** Andel af max-liv, fjenden heler pr. sekund. 0 uden Regenerating. */
  regen: number;
  swift: boolean;
  enrage: boolean;
}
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

/** Kamptal for en fjende. `m` ganger liv, skade og fart op for bosser. */
function enemy(power: number, p: EnemyProps, m = { hp: 1, dmg: 1, speed: 1 }): EnemyStats {
  const hp = grow(CURVE.hp, CURVE.hpGrowth, power);
  return {
    hp: hp * m.hp,
    dmg: grow(CURVE.dmg, CURVE.dmgGrowth, power) * m.dmg * (p.swift ? SWIFT.dmg : 1),
    speed: CURVE.speed * m.speed * (p.swift ? SWIFT.speed : 1),
    // Armor måles mod en mob med samme power, også for bosser, så det er slagets størrelse og ikke bossens liv, der tæller.
    armor: (p.armor ?? 0) * (hp / FAIR_HITS),
    regen: p.regen ?? 0,
    swift: !!p.swift,
    enrage: !!p.enrage,
  };
}

function mob(id: string, name: string, zone: string, rank: number, power: number, level: number, slot: SlotId, tier: number, props: EnemyProps = {}): MobDef {
  return {
    id, name, zone, rank, power, level,
    ...enemy(power, props),
    xp: grow(CURVE.xp, CURVE.xpGrowth, power),
    gold: grow(CURVE.gold, CURVE.goldGrowth, power),
    drop: { slot, tier, chance: BASE_DROP_CHANCE },
  };
}

function boss(id: string, name: string, zone: string, power: number, req: Requirement[], props: EnemyProps = {}, kind: 'boss' | 'warden' = 'boss', after?: string): BossDef {
  return { id, name, kind, zone, power, req, after, ...enemy(power, props, kind === 'warden' ? WARDEN : BOSS) };
}

// ---------- World 1 ----------
// En boss har samme power som zonens sidste mob, men ti gange så meget liv og hårdere slag.
// Hver zone har tre mobs, der hver dropper én slot. Tallene i mob() er: rank, power, vejledende level, slot og tier.
// De vejledende levels følger nogenlunde det level, en helt har, når den når til mobben. Zone n dropper tier n, så merge driver de højere tiers.
// Slots roterer mellem zonerne, så bossernes kill-krav (på de to sværeste mobs) fører spilleren rundt i gear-sporene.
// Der er fire slots og tre mobs pr. zone, så hver zone mangler ét slot: Meadow har ingen Shield, Forest ingen Armor og Caves ingen Amulet.
// Egenskaberne kommer én zone ad gangen: Meadow lærer Armor, Forest tilføjer Swift og Regenerating, og Caves blander dem.
// Spider og Bat dropper Shield (svaret på Swift), og Treant dropper Amulet (svaret på Regenerating).
/** Power for mob nr. `m` (0 til 2) i zone nr. `z` (0 til 2): ét trin inde i en zone og ZONE_GAP mellem zoner. */
const pw = (z: number, m: number): number => z * (2 + ZONE_GAP) + m;

const MEADOW: ZoneDef = {
  id: 'meadow', name: 'Meadow', world: 1,
  mobs: [
    mob('slime', 'Slime', 'meadow', 1, pw(0, 0), 1, 'weapon', 1),
    mob('wolf', 'Wolf', 'meadow', 2, pw(0, 1), 6, 'armor', 1),
    mob('boar', 'Boar', 'meadow', 3, pw(0, 2), 12, 'amulet', 1, { armor: 0.25 }),
  ],
  boss: boss('meadow-boss', 'Meadow Brute', 'meadow', pw(0, 2) + 0.5, [{ mob: 'wolf', kills: 90 }, { mob: 'boar', kills: 45 }], { armor: 0.3 }),
};
const FOREST: ZoneDef = {
  id: 'forest', name: 'Forest', world: 1, unlockedBy: 'meadow-boss',
  mobs: [
    mob('spider', 'Spider', 'forest', 1, pw(1, 0), 17, 'shield', 1, { swift: true }),
    mob('bear', 'Bear', 'forest', 2, pw(1, 1), 21, 'weapon', 2),
    mob('treant', 'Treant', 'forest', 3, pw(1, 2), 25, 'amulet', 2, { regen: 0.03 }),
  ],
  boss: boss('forest-boss', 'Elder Treant', 'forest', pw(1, 2) - 0.4, [{ mob: 'bear', kills: 80 }, { mob: 'treant', kills: 40 }], { armor: 0.3, regen: 0.005 }),
};
const CAVES: ZoneDef = {
  id: 'caves', name: 'Caves', world: 1, unlockedBy: 'forest-boss',
  mobs: [
    mob('bat', 'Bat', 'caves', 1, pw(2, 0), 30, 'shield', 2, { swift: true }),
    mob('golem', 'Golem', 'caves', 2, pw(2, 1), 38, 'armor', 3, { armor: 0.5 }),
    mob('wraith', 'Wraith', 'caves', 3, pw(2, 2), 46, 'weapon', 3, { swift: true, regen: 0.03 }),
  ],
  boss: boss('caves-boss', 'Cave Wyrm', 'caves', pw(2, 2) - 1.8, [{ mob: 'golem', kills: 120 }, { mob: 'wraith', kills: 60 }], { armor: 0.5, enrage: true }),
};

export const WORLDS: readonly WorldDef[] = [
  {
    id: 1, name: 'World 1',
    zones: [MEADOW, FOREST, CAVES],
    warden: boss('warden-1', 'The Warden', 'caves', pw(2, 2) - 0.3, [{ mob: 'wraith', kills: 150 }], { armor: 0.5, swift: true, regen: 0.005, enrage: true }, 'warden', 'caves-boss'),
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
