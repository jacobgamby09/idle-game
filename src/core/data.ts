// Spillets indhold og konstanter. Navne og tal er pladsholdere, der tunes med simulatoren (`npm run sim`).

// ---------- offline-tid ----------
/** Loftet på offline-tid i sekunder. Tid derudover tæller ikke. Kan senere blive en upgrade. */
export const OFFLINE_CAP = 4 * 3600;

// ---------- kamp ----------
// Tempoet starter langsomt og købes hurtigere i Gold-shoppen (se SHOP). Tallene her er uden upgrades.
/** Sekunder, helten går mellem to kampe. Helten heler imens. */
export const WALK_TIME = 3;
/**
 * Andel af max-liv, helten heler på én tur mellem to kampe. Den er fast pr. tur, så en kortere tur ikke giver mindre heling.
 * Holdt lav (Jacobs ønske efter at have spillet): helten skal ikke hele sig ud af alt fra start, og Rest i shoppen har meget at give.
 */
export const WALK_HEAL = 0.06;
/** Sekunder, før en død helt starter igen mod samme mob. Sat ned fra 10 den 25. nov. 2026, så starten straffer mindre. */
export const RESPAWN_TIME = 6;
/** Skade svinger ±10 %. */
export const DAMAGE_SPREAD = 0.1;
/** Et slag gør altid mindst denne andel af sin skade, uanset fjendens Armor eller heltens egen (`block` i koden). */
export const MIN_HIT = 0.1;
/**
 * Kritiske slag. Chancen er 0 fra start, og et crit ganger slaget med `mult`. Begge dele hæves af skill points (Precision og Ferocity).
 * Crit ganges på, før fjendens Armor trækkes fra, så et crit slår igennem, hvor et almindeligt slag bliver spist.
 */
export const CRIT = { chance: 0, mult: 1.5 };

// ---------- Gold-shop ----------
// Gold køber upgrades, der gælder alle helte. Hver upgrade har et maks. Det andet level koster cost × growth, og derfra vokser prisen med `late`:
// de første trin er hurtige, og fra det tredje er hvert trin et mål at spare op til (Jacobs ønske 25. nov. 2026).
// Trinene er få og store (5 pr. upgrade, Bounty 10), så et køb kan mærkes. Til 25. nov. 2026 var der 10 og 20 små trin.
// Tempoet (Stride, Recovery, Rest) har et loft, så det ikke stikker af. Bounty er den lange gold sink.
// Sharpen og Toughen er små og dyre, så gear og ascension stadig er vejen forbi en mur.
// Unlocks er engangskøb (max 1), der kan ses i banen: Elites og Golden Mobs (se RARE). De står øverst i shoppen.
export type ShopId = 'elites' | 'goldens' | 'stride' | 'recovery' | 'rest' | 'bounty' | 'sharpen' | 'toughen' | 'scout' | 'haul' | 'tracker';
export interface ShopDef {
  id: ShopId;
  name: string;
  /** Sektionen i shoppen. Unlocks er engangskøb, og Treasure viser sig, når den første kiste er åbnet. */
  section: 'unlocks' | 'battle' | 'treasure';
  /** Hvad upgraden gør, til visning. */
  desc: string;
  /** Effekten pr. level: sekunder for Stride og Recovery, andele for resten (Scout og Tracker er tillæg til en chance). */
  step: number;
  max: number;
  /** Prisen for det første level og faktoren, den vokser med pr. level. */
  cost: number;
  growth: number;
  /** Faktoren fra det tredje level, når den er en anden end growth. */
  late?: number;
}
export const SHOP: readonly ShopDef[] = [
  // Priserne er sat lavt (Jacobs ønske 25. nov. 2026), så Elites mærkes hurtigt, efter shoppen er åbnet.
  // Elites står i shoppen, når Abilities er åbne, og Golden Mobs, når Elites er købt (shopShown i shop.ts), så Scrolls først drypper
  // langsomt fra kister og vogtere, og købene giver et spring, man kan mærke (Jacobs plan 25. nov. 2026).
  { id: 'elites', name: 'Elites', section: 'unlocks', desc: 'Tougher enemies join the fight', step: 1, max: 1, cost: 400, growth: 1 },
  { id: 'goldens', name: 'Golden Mobs', section: 'unlocks', desc: 'Gilded enemies join the fight', step: 1, max: 1, cost: 2500, growth: 1 },
  // Stride og Recovery er få, store trin (25. nov. 2026), så hvert køb kan mærkes. Et trin i Stride koster det samme som det dyreste af de to gamle,
  // det afløser: med prisen for begge gik World 1 langsommere, fordi den første halvdel af trinnet kom senere end før.
  { id: 'stride', name: 'Stride', section: 'battle', desc: 'Time between enemies', step: 0.4, max: 5, cost: 70, growth: 7.84, late: 10 },
  { id: 'recovery', name: 'Recovery', section: 'battle', desc: 'Wait after a hero dies', step: 1, max: 4, cost: 30, growth: 5.3, late: 7 },
  { id: 'rest', name: 'Rest', section: 'battle', desc: 'Health restored between fights', step: 0.04, max: 5, cost: 40, growth: 13.824, late: 9 },
  { id: 'bounty', name: 'Bounty', section: 'battle', desc: 'Gold from kills', step: 0.1, max: 10, cost: 30, growth: 4.096, late: 3.24 },
  { id: 'sharpen', name: 'Sharpen', section: 'battle', desc: 'Damage for all heroes', step: 0.06, max: 5, cost: 60, growth: 27, late: 12.96 },
  { id: 'toughen', name: 'Toughen', section: 'battle', desc: 'Health for all heroes', step: 0.06, max: 5, cost: 60, growth: 27, late: 12.96 },
  // Treasure: kister og sjældne møder. Scout tager tiden mellem to kister fra 15 til 7,5 minut (trinnet er sekunder, som CHEST.scout),
  // og Tracker tager mount chance fra 1 ud af 4.000 til 1 ud af 2.000.
  { id: 'scout', name: 'Scout', section: 'treasure', desc: 'Time between chests', step: 90, max: 5, cost: 120, growth: 10.648, late: 7.84 },
  { id: 'haul', name: 'Haul', section: 'treasure', desc: 'Gold in chests', step: 0.2, max: 5, cost: 100, growth: 8, late: 6.25 },
  { id: 'tracker', name: 'Tracker', section: 'treasure', desc: 'Chance to meet a mount', step: 1 / 20000, max: 5, cost: 300, growth: 15.625, late: 9 },
];

// ---------- helte ----------
export const HERO_BASE = { damage: 8, health: 50, speed: 0.8 };
/** Heltenes navne i den rækkefølge, de kommer. Pladsholdere. */
export const HERO_NAMES: readonly string[] = ['Aric', 'Bryn'];
/**
 * Hvert level over 1 lægger dette til en bonus, der ganger heltens Damage og Health op (Lv 11 giver +80 %).
 * Gear giver grundtallene, og level ganger dem. Der er ingen stat points.
 */
export const LEVEL_BONUS = 0.08;
export const levelMult = (level: number): number => 1 + LEVEL_BONUS * (level - 1);
/** XP, der skal til for at gå fra `level` til `level + 1`. */
export const xpToNext = (level: number): number => Math.round(16 * Math.pow(1.2, level - 1));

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

// ---------- ascension og skill points ----------
/**
 * Ascension (Level Cap og stjerner, bygget 23. nov. 2026): helten har ét level med et synligt loft, fx "Lv 12/16".
 * Ved loftet stiger den ikke mere, og XP går tabt, til den ascender. En ascension kræver, at helten står på loftet.
 * Den nulstiller level og points, sender helten til worldens første mob, hæver loftet og giver én stjerne (se STAR).
 * Hver ascension ganger Damage og Health (og Armor) med `power` og lægger `xp` til heltens XP (lagt sammen, så den ikke løber løbsk).
 * Loftet er `cap` fra start, `capNext` efter den første ascension og `capStep` mere for hver derefter (16, 20, 25, 30 …).
 * Start-loftet ligger ét over de runde femmere, så floor 20 i dungeonen (som åbner Ascension) kan nås, før helten står på loftet.
 * respec er prisen i Gold pr. point for at få sine points tilbage uden at ascende, ganget med (ascension + 1).
 * Tallene er målt i simulatoren: med ×1,15 og +60 % falder The Warden efter 4 til 5,5 timer med 9 ascensions, som med den gamle kurve
 * (19 ascension levels à ×1,08, optjent løbende af al XP), der blev afløst, fordi to slags levels på samme XP var forvirrende.
 */
// `armor`: ascension ganger også heltens Armor (fra Shield) op, ikke kun Damage og Health. Ellers falder den bagud, fordi zonerne er sat efter ascension.
export const ASCENSION = { xp: 0.6, power: 1.15, respec: 10, armor: true, cap: 16, capNext: 20, capStep: 5 };
/** Heltens loft for level efter et antal ascensions. */
export const levelCap = (ascensions: number): number => (ascensions <= 0 ? ASCENSION.cap : ASCENSION.capNext + ASCENSION.capStep * (ascensions - 1));

export type SkillId = 'might' | 'vigor' | 'haste' | 'precision' | 'ferocity' | 'fortune';
export interface SkillDef {
  id: SkillId; name: string;
  /** Det, skillen hæver, til tekst i UI'et. */
  desc: string;
  /** Maks antal points. */
  max: number;
  /** Hvad ét point giver: andel af Damage, Health, loot chance eller crit chance, angreb pr. sekund for Haste, eller tillæg til crit-faktoren for Ferocity. */
  step: number;
  /** Den ascension, der åbner skillen. 0 er åben fra start. */
  opens: number;
}
/**
 * Det, skill points sættes i: ét point pr. level. Tallene er pladsholdere. Et point i Might eller Vigor giver 5 % (10 % gjorde helten
 * dobbelt så stærk allerede ved level 21, og bosserne holdt op med at være mure). Haste er holdt lav, så attack speed ikke stikker af,
 * og Fortune er sjælden og sen, fordi loot chance skal være svær at få.
 * Crit: Precision giver chancen (op til 20 %), og Ferocity gør hvert crit større (fra ×1,5 til ×2,5).
 */
export const SKILLS: readonly SkillDef[] = [
  { id: 'might', name: 'Might', desc: 'Damage', max: 10, step: 0.05, opens: 0 },
  { id: 'vigor', name: 'Vigor', desc: 'Health', max: 10, step: 0.05, opens: 0 },
  { id: 'haste', name: 'Haste', desc: 'attack speed', max: 5, step: 0.03, opens: 0 },
  { id: 'precision', name: 'Precision', desc: 'crit chance', max: 10, step: 0.02, opens: 1 },
  { id: 'ferocity', name: 'Ferocity', desc: 'bigger crits', max: 10, step: 0.1, opens: 2 },
  { id: 'fortune', name: 'Fortune', desc: 'gear drops', max: 5, step: 0.01, opens: 4 },
];
/**
 * Stjerner: hver ascension giver én stjerne, som spilleren sætter i en åben skill på helten. En stjerne nulstilles aldrig.
 * `value` er, hvad en stjerne giver i skillens egen enhed, og `max` er, hvor meget den hæver skillens loft for almindelige points.
 * Might, Vigor, Haste, Precision og Ferocity får to points' værdi. Fortune har sit eget tal, fordi to points kun er +2 % af dropchancen.
 * Chancer og fart (Haste, Precision, Fortune) får kun +1 i loft, så de ikke stikker af (med +3 kunne crit chance nå 100 %).
 */
export const STAR: Record<SkillId, { value: number; max: number }> = {
  might: { value: 0.1, max: 3 },
  vigor: { value: 0.1, max: 3 },
  haste: { value: 0.06, max: 1 },
  precision: { value: 0.04, max: 1 },
  ferocity: { value: 0.2, max: 3 },
  fortune: { value: 0.1, max: 1 },
};
/**
 * Højst så mange stjerner i én skill (World 1). I simulatoren var alt i Might det hurtigste valg, så loftet gør valget til en rækkefølge
 * og ikke én dominerende plan: der er 18 pladser til de ca. 9 stjerner, en helt får i World 1. Loftet kan hæves i senere worlds.
 */
export const STAR_MAX = 3;

/** Et breakpoint: noget, en bestemt ascension åbner. Listen vises på Ascension-skærmen. */
export interface Breakpoint { at: number; name: string; desc: string }
export const BREAKPOINTS: readonly Breakpoint[] = SKILLS.filter(k => k.opens > 0)
  .map(k => ({ at: k.opens, name: k.name, desc: `A new skill for your points and stars: ${k.desc}` }))
  .sort((a, b) => a.at - b.at);

// ---------- gear ----------
export type SlotId = 'weapon' | 'armor' | 'amulet' | 'shield';
export interface SlotDef {
  id: SlotId; name: string; item: string; effect: string;
  /** Slottet er skjult, til denne zone er åben (eller man har fundet et item til det). */
  zone?: string;
}
// Navnene blev byttet om 21. nov. 2026 (Jacobs valg): slottet med Chestplate hedder Chest (før Armor), og Shield giver Armor (før Block),
// så Armor betyder det samme hos helten og fjenderne: et fast tal trukket fra hvert slag. Koden bruger stadig de gamle navne:
// slottets id er 'armor' (det ligger i gemmet), og heltens tal hedder `block` (HeroStats og masterys BonusKind).
export const SLOTS: readonly SlotDef[] = [
  { id: 'weapon', name: 'Weapon', item: 'Sword', effect: 'Damage' },
  { id: 'armor', name: 'Chest', item: 'Chestplate', effect: 'Health' },
  { id: 'amulet', name: 'Amulet', item: 'Amulet', effect: 'attack speed' },
  { id: 'shield', name: 'Shield', item: 'Shield', effect: 'Armor', zone: 'forest' },
];
export const MAX_TIER = 10;
/**
 * Antal ens items, et merge koster, efter den tier, der merges fra: T1 → T2 koster 3, T2 → T3 koster 5 osv.
 * De første tiers er hurtige, og derfra skal der grindes.
 */
export const MERGE_COSTS: readonly number[] = [3, 5, 8, 12, 18, 27, 40, 60, 90];
export const mergeCost = (tier: number): number => MERGE_COSTS[Math.max(0, Math.min(MERGE_COSTS.length - 1, tier - 1))]!;
/**
 * Gear giver faste tal, der lægges til heltens grundtal: Weapon giver Damage, Chest giver Health,
 * Amulet giver angreb pr. sekund, og Shield giver Armor (et fast tal, der trækkes fra hvert slag, helten får; `block` i koden).
 * Weapon, Chest og Shield vokser med en fast faktor pr. tier, og Amulet med et fast trin,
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
// Inde i en zone er der ét trin mellem mobs, og mellem to zoner er der ZONE_GAP (ca. 3 gange stærkere på hvert tal),
// så en ny zone er et hop, der kræver ascension levels og ikke kun gear.
export const CURVE = {
  hp: 28, hpGrowth: 1.5,
  dmg: 3.5, dmgGrowth: 1.5,
  speed: 0.8,
  xp: 3, xpGrowth: 1.5,
  gold: 2, goldGrowth: 1.5,
};
/** Afstanden i power fra den sidste mob i en zone til den første i den næste. */
export const ZONE_GAP = 2.7;
/** Grundchance for at en mob dropper sit item. Luck ganger den op. */
export const BASE_DROP_CHANCE = 0.05;
const BOSS = { hp: 10, dmg: 1.6, speed: 0.9 };
const WARDEN = { hp: 12, dmg: 1.8, speed: 0.9 };

// ---------- fjendernes egenskaber ----------
// En fjende kan have egenskaber, som bestemmer, hvilke af heltens tal der tæller:
//  - Armor: et fast tal trækkes fra hvert af heltens slag. Svaret er hårde slag (Weapon og Damage). Attack speed hjælper ikke.
//  - Swift: slår oftere med mindre skade pr. slag. Svaret er heltens egen Armor fra Shield, der trækker et fast tal fra hvert slag, helten får.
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
  /** Kills på zonens forrige mob, der åbner denne (se mobOpen i zones.ts). 0 for zonens første mob, som åbner med zonen. */
  unlock: number;
  /** Egenskaberne, som de er skrevet (Armor i fair slag). Dungeonens floors låner dem. */
  props: EnemyProps;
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
  /** Egenskaberne, som de er skrevet (Armor i fair slag). Dungeonens vogtere låner dem. */
  props: EnemyProps;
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

function mob(id: string, name: string, zone: string, rank: number, power: number, level: number, slot: SlotId, tier: number, unlock: number, props: EnemyProps = {}): MobDef {
  return {
    id, name, zone, rank, power, level, unlock, props,
    ...enemy(power, props),
    xp: grow(CURVE.xp, CURVE.xpGrowth, power),
    gold: grow(CURVE.gold, CURVE.goldGrowth, power),
    drop: { slot, tier, chance: BASE_DROP_CHANCE },
  };
}

function boss(id: string, name: string, zone: string, power: number, req: Requirement[], props: EnemyProps = {}, kind: 'boss' | 'warden' = 'boss', after?: string): BossDef {
  return { id, name, kind, zone, power, req, after, props, ...enemy(power, props, kind === 'warden' ? WARDEN : BOSS) };
}

// ---------- World 1 ----------
// En boss har ti gange så meget liv som en mob og hårdere slag, og sin egen power i forhold til zonens sidste mob.
// Meadow Brute tester gear og level, og fra Elder Treant kræver bosserne ascension levels (20. nov. 2026).
// Hver zone har tre mobs, der hver dropper én slot. Tallene i mob() er: rank, power, vejledende level, slot, tier og kravet.
// Kravet er kills på zonens forrige mob (Jacobs valg 24. nov. 2026): zonens første mob åbner med zonen, og derfra åbner kills den næste,
// så vejen gennem en zone er Slime, Wolf, Boar og så bossen. Det, der er åbnet, kan vælges frit. Kravene ligger under bossens egne kill-krav.
// De vejledende levels vises ikke længere i spillet (ascension afgør, hvor en helt kan stå), men styrer stadig XP efter level-forskel. Zone n dropper tier n, så merge driver de højere tiers.
// Slots roterer mellem zonerne, så bossernes kill-krav (på de to sværeste mobs) fører spilleren rundt i gear-sporene.
// Der er fire slots og tre mobs pr. zone, så hver zone mangler ét slot: Meadow har ingen Shield, Forest ingen Armor og Caves ingen Amulet.
// Egenskaberne kommer én zone ad gangen: Meadow lærer Armor, Forest tilføjer Swift og Regenerating, og Caves blander dem.
// Spider og Bat dropper Shield (svaret på Swift), og Treant dropper Amulet (svaret på Regenerating).
/** Power for mob nr. `m` (0 til 2) i zone nr. `z` (0 til 2): ét trin inde i en zone og ZONE_GAP mellem zoner. */
const pw = (z: number, m: number): number => z * (2 + ZONE_GAP) + m;

const MEADOW: ZoneDef = {
  id: 'meadow', name: 'Meadow', world: 1,
  mobs: [
    mob('slime', 'Slime', 'meadow', 1, pw(0, 0), 1, 'weapon', 1, 0),
    mob('wolf', 'Wolf', 'meadow', 2, pw(0, 1), 6, 'armor', 1, 25),
    mob('boar', 'Boar', 'meadow', 3, pw(0, 2), 12, 'amulet', 1, 40, { armor: 0.25 }),
  ],
  boss: boss('meadow-boss', 'Meadow Brute', 'meadow', pw(0, 2) + 1.85, [{ mob: 'wolf', kills: 90 }, { mob: 'boar', kills: 45 }], { armor: 0.3 }),
};
const FOREST: ZoneDef = {
  id: 'forest', name: 'Forest', world: 1, unlockedBy: 'meadow-boss',
  mobs: [
    mob('spider', 'Spider', 'forest', 1, pw(1, 0), 17, 'shield', 1, 0, { swift: true }),
    mob('bear', 'Bear', 'forest', 2, pw(1, 1), 21, 'weapon', 2, 50),
    mob('treant', 'Treant', 'forest', 3, pw(1, 2), 25, 'amulet', 2, 60, { regen: 0.03 }),
  ],
  boss: boss('forest-boss', 'Elder Treant', 'forest', pw(1, 2) + 1.6, [{ mob: 'bear', kills: 80 }, { mob: 'treant', kills: 40 }], { armor: 0.3, regen: 0.005 }),
};
const CAVES: ZoneDef = {
  id: 'caves', name: 'Caves', world: 1, unlockedBy: 'forest-boss',
  mobs: [
    mob('bat', 'Bat', 'caves', 1, pw(2, 0), 30, 'shield', 2, 0, { swift: true }),
    mob('golem', 'Golem', 'caves', 2, pw(2, 1), 38, 'armor', 3, 75, { armor: 0.5 }),
    mob('wraith', 'Wraith', 'caves', 3, pw(2, 2), 46, 'weapon', 3, 100, { swift: true, regen: 0.03 }),
  ],
  boss: boss('caves-boss', 'Cave Wyrm', 'caves', pw(2, 2), [{ mob: 'golem', kills: 120 }, { mob: 'wraith', kills: 60 }], { armor: 0.5, enrage: true }),
};

export const WORLDS: readonly WorldDef[] = [
  {
    id: 1, name: 'World 1',
    zones: [MEADOW, FOREST, CAVES],
    warden: boss('warden-1', 'The Warden', 'caves', pw(2, 2) + 1.6, [{ mob: 'wraith', kills: 150 }], { armor: 0.5, swift: true, regen: 0.005, enrage: true }, 'warden', 'caves-boss'),
  },
];

// ---------- opslag ----------
export const ZONES: readonly ZoneDef[] = WORLDS.flatMap(w => w.zones);

// ---------- Endless Dungeon ----------
// Dungeonen er et forsøg, ikke et sted at farme, og rekorden (det højeste Floor, der er klaret) er fælles for kontoen.
// Den er målestokken for, hvor langt man er, og dens Floors åbner spillets systemer (DUNGEON_UNLOCKS). Reglerne ligger i dungeon.ts.
// Kampen er den samme som i zonerne, så alt, der gør helten stærkere dér, tæller også her. Én ting er anderledes: helten heler ikke mellem rum.
// **Siden 26. nov. 2026 er et Floor en mini-dungeon** (Jacobs plan): 10 kampe på ét liv (9 rum og en Floor Guardian), et forsøg er ét Floor
// og slutter ved sejr, og World 1 er 20 Floors. Se `floors` herunder.
// Kurven bag er den gamle fra 23. nov. 2026, hvor et floor var én kamp, og der var 100 af dem i World 1: det gamle floor f har power
// base + lin × (f − 1) + quad × f² på samme skala som zonernes mobs (Slime 0, Wolf 1, Wraith 11,4), og hvert 10. var en vogter.
// Den gamle model ligger stadig bag kontakten `floors.on`, så simulatoren kan måle mod den (--blocks) og gamle gem kan regnes om.
export const DUNGEON = {
  base: 1.2, lin: 0.1, quad: 0.00045,
  /** Hvert `guardEvery`. floor er en vogter: lige så hård som et floor `guard` længere nede, men som en længere kamp (det hele ligger i dens liv). */
  guardEvery: 10, guard: 4,
  /** Egenskaberne skifter zone for hvert `band` floors. */
  band: 20,
  /**
   * Hvor meget af helingen mellem to kampe (Rest), der gælder mellem floors: 0 er ingen, 1 er som i zonerne.
   * Uden heling er en blok ti floors på ét liv, og det er det, der gør dungeonen til en prøve i udholdenhed (Jacobs ønske).
   */
  rest: 0,
  /** Andel af heltens liv, en vogter giver tilbage, når den falder. Med fuld heling er et nyt forsøg fra checkpointet aldrig bedre end at fortsætte. */
  guardHeal: 1,
  /** Et floor giver kun Gold og XP første gang, det klares: så mange kills på en mob med samme power. Derfor kan dungeonen ikke farmes. */
  firstClear: 3,
  /**
   * Floor-modellen (Jacobs plan 25. nov. 2026, bygget ind i spillet 26. nov.): et Floor er en mini-dungeon på 10 kampe (9 rum og en Floor Guardian)
   * på ét liv, et forsøg er ét Floor og slutter ved sejr, og World 1 er 20 Floors. `on` er kontakten: simulatoren slukker den med --blocks (setFloorModel i dungeon.ts).
   * Kurven er den gamle, flyttet gennem ankerpunkter: Floor N's Guardian svarer til det gamle floor `anchors` giver (lineært imellem,
   * og `after` gamle floors pr. Floor efter det sidste), og rummene før den til de gamle floors lige under. Så lander systemerne, hvor de er målt.
   */
  floors: {
    on: true,
    /** Rum pr. Floor (med Guardian), og de første `shortUntil` Floors, som kun har `short`. */
    rooms: 10, short: 5, shortUntil: 2,
    /** Sekunder mellem to rum, uanset Stride og mount. */
    walk: 0.6,
    /**
     * Et Floor har ét tema: alle rum låner én af zonens mobs. Rækkefølgen i hver zone er "ingen egenskab, så én, så den sværeste" (Jacobs ja 26. nov. 2026),
     * så det første Floor i Forest ikke kræver det Shield, zonen selv åbner. `theme` flytter, hvor i rækken en zone starter (til simulatoren).
     */
    themes: { meadow: ['slime', 'wolf', 'boar'], forest: ['bear', 'treant', 'spider'], caves: ['bat', 'golem', 'wraith'] } as Record<string, string[]>,
    theme: 0,
    /**
     * Floors med deres eget tema. Floor 20 er World 1's sidste og en lille udgave af The Warden (Jacobs ønske 26. nov. 2026):
     * Armor og Regenerating i rummene, og en Guardian med The Wardens figur, Armor og Enrage (som zonens andre Guardians).
     * Med Regenerating oveni svingede kampens længde så meget, at READY fejlede 11 gange på seks gennemspil (målt 26. nov. 2026).
     */
    special: {
      20: {
        room: { name: "Warden's Guard", look: 'golem', props: { armor: 0.5, regen: 0.03 } },
        guard: { name: "Warden's Shade", look: 'warden-1', props: { armor: 0.5, enrage: true } },
      },
    } as Record<number, { room: FloorTheme; guard: FloorTheme }>,
    anchors: [[1, 2], [2, 5], [4, 10], [6, 20], [8, 30], [12, 60], [14, 70], [20, 100]] as [number, number][],
    after: 5,
    /** Floor 1 er åbningen og har sine egne tal: rummenes og Guardianens power, og hvad Guardianens liv ganges med. */
    open: { room: -1.5, guard: 1, hp: 1.5 },
    /** De Floors, der åbner noget (Jacobs stige). */
    unlocks: { shop: 1, abilities: 2, bounties: 4, ascension: 6, mastery: 8, hero: 12, mining: 14, world: 20 } as Record<DungeonUnlockId, number>,
    /** Engangsbelønninger på Floors imellem: Scrolls, Shards og en garanteret kiste af en rarity (0 til 4), som må ligge over lagerets loft. */
    rewards: {
      3: { chest: 1 },
      5: { scrolls: 10, shards: { scroll: 2 } },
      7: { chest: 2 },
      9: { scrolls: 15, shards: { hero: 2 } },
      10: { chest: 1, shards: { echo: 2 } },
      11: { scrolls: 20, shards: { scroll: 2 } },
      13: { chest: 2, shards: { hero: 2 } },
      15: { scrolls: 25, shards: { scroll: 2 } },
      16: { chest: 3 },
      17: { scrolls: 30, shards: { echo: 2 } },
      18: { chest: 2 },
      19: { scrolls: 40, shards: { scroll: 2 } },
    } as Record<number, FloorReward>,
    /** READY kræver, at helten står til at have denne andel af sit liv tilbage, når Guardianen falder (10 % fejlede for tit i målingen). */
    margin: 0.2,
    /**
     * Enkelt-bosser (Jacobs plan 27. nov. 2026, bygget ind i spillet 28. nov. som The Spire. `on` er tændt: simulatoren kan slukke den med --rooms, se setSoloModel i dungeon.ts):
     * et Floor er én boss-kamp uden rum foran. Bossen står på Guardianens power (ankerpunkterne bliver, så systemerne åbner, hvor de gør)
     * og har temaets egenskaber (zonens mobs i rækkefølge). En mobs Regenerating ganges med `regen`, fordi en boss har meget mere liv at hele af.
     * Liv og skade står pr. Floor i `tune` og er kalibreret mod Floor-modellens rum (simulatorens --bshadow, 12 seeds): det liv, der giver
     * samme skøn som Floor'ets ti kampe, med skaden valgt, så kampen varer ca. 16 sekunder. Formen er meget liv og bløde slag (liv ×6 til ×11,
     * skade ×0,5 til ×1): med hårde slag er kampen forbi på under 10 sekunder. Floors uden for tabellen bruger `hp` og `dmg`,
     * og `trim` ganger livet (til simulatoren). Floor 1 er åbningen og har sine egne tal: helten på Lv 1 falder efter ca. 13 sekunder med bossen
     * på godt en tredjedel, og bossen falder på Lv 3 med to points eller med et Sword.
     * `firstClear` er de kills, Floor'et giver Gold og XP for første gang. `margin` er READY's: én lang kamp mod Armor og Enrage svinger mere end ti korte.
     */
    solo: {
      on: true,
      hp: 8, dmg: 0.6, regen: 1 / 3,
      firstClear: 11,
      margin: 0.3,
      open: { power: 1, hp: 2.7, dmg: 1 },
      tune: {
        2: { hp: 6.5, dmg: 0.55 }, 3: { hp: 6.7, dmg: 0.8 }, 4: { hp: 6.8, dmg: 0.85 }, 5: { hp: 5.9, dmg: 1 }, 6: { hp: 6.5, dmg: 0.95 },
        7: { hp: 7.8, dmg: 0.9 }, 8: { hp: 7.3, dmg: 0.85 }, 9: { hp: 8.9, dmg: 0.85 }, 10: { hp: 9.9, dmg: 0.85 }, 11: { hp: 6.5, dmg: 1.05 },
        12: { hp: 10.1, dmg: 0.6 }, 13: { hp: 10.5, dmg: 0.7 }, 14: { hp: 5.8, dmg: 0.95 }, 15: { hp: 11, dmg: 0.6 }, 16: { hp: 9.5, dmg: 0.55 },
        17: { hp: 6.4, dmg: 0.8 }, 18: { hp: 10.5, dmg: 0.5 }, 19: { hp: 11.6, dmg: 0.5 }, 20: { hp: 7.6, dmg: 0.6 }, 21: { hp: 8.3, dmg: 0.5 },
      } as Record<number, { hp: number; dmg: number }>,
      trim: {} as Record<number, number>,
    },
  },
};
/** Det, et Floor giver første gang, ud over Gold og XP. */
export interface FloorReward { scrolls?: number; shards?: Partial<Record<ShardId, number>>; chest?: number }
/** Et tema skrevet i hånden: navn, figuren, der lånes, og egenskaberne. */
export interface FloorTheme { name: string; look: string; props: EnemyProps }
/** Det, et floor åbner. `built` er false for det, der ikke findes i spillet endnu: floorets mærke står der, men åbner intet. */
export type DungeonUnlockId = 'shop' | 'abilities' | 'bounties' | 'mastery' | 'ascension' | 'hero' | 'mining' | 'world';
export interface DungeonUnlock { floor: number; id: DungeonUnlockId; name: string; built: boolean }
/**
 * Alle systemer åbnes af floors, undtagen mounts (Jacobs valg 21. og 23. nov. 2026). Zoner og worlds åbnes stadig af bosserne,
 * og det, der bor inde i et system, åbnes af systemet selv. Et floor må aldrig kræve det, det selv åbner:
 * Ascensions floor nås uden ascension. Det er synligt fra start, hvilke floors der åbner noget, men ikke hvad.
 */
export const DUNGEON_UNLOCKS: readonly DungeonUnlock[] = (
  [['shop', 'Shop', true], ['abilities', 'Abilities', true], ['bounties', 'Bounties', true], ['ascension', 'Ascension', true],
    ['mastery', 'Mastery', true], ['hero', 'Second hero', true], ['mining', 'Mining', false], ['world', 'World 1 mastered', false]] as const
).map(([id, name, built]) => ({ floor: DUNGEON.floors.unlocks[id], id, name, built }));
/** De floors, systemerne lå på i den gamle model med 100 enkeltkampe (til 26. nov. 2026). Bruges af gamle gem og af simulatorens --blocks. */
export const OLD_UNLOCK_FLOORS: Record<DungeonUnlockId, number> = { shop: 2, abilities: 5, bounties: 10, ascension: 20, mastery: 30, hero: 60, mining: 70, world: 100 };
export const unlockFloor = (id: DungeonUnlockId): number => DUNGEON_UNLOCKS.find(u => u.id === id)?.floor ?? Infinity;

export const FLOOR_PREFIX = 'floor:';
export const floorEnemyId = (floor: number): string => FLOOR_PREFIX + floor;
export const isFloorEnemy = (id: string): boolean => id.startsWith(FLOOR_PREFIX);
export const floorPower = (floor: number): number => DUNGEON.base + DUNGEON.lin * (floor - 1) + DUNGEON.quad * floor * floor;
export const isGuardFloor = (floor: number): boolean => floor % DUNGEON.guardEvery === 0;

export interface FloorDef extends EnemyStats {
  floor: number; name: string;
  guard: boolean;
  /** Mobben eller bossen, floorets figur og egenskaber er lånt fra, og dens zone (til baggrunden). */
  look: string; zone: string;
  /** Gold og XP for et kill på en mob med samme power. */
  xp: number; gold: number;
}
const FLOORS = new Map<number, FloorDef>();

// ---------- Floor-modellen ----------
/** Hvor mange rum et Floor har, med Guardianen. */
export const floorRooms = (floor: number): number => (DUNGEON.floors.solo.on ? 1 : floor <= DUNGEON.floors.shortUntil ? DUNGEON.floors.short : DUNGEON.floors.rooms);
/** Det gamle floor, et Floors Guardian svarer til (lineært mellem ankerpunkterne). */
export function floorAnchor(floor: number): number {
  const a = DUNGEON.floors.anchors, last = a[a.length - 1]!;
  if (floor >= last[0]) return last[1] + DUNGEON.floors.after * (floor - last[0]);
  for (let i = 1; i < a.length; i++) {
    const [n0, e0] = a[i - 1]!, [n1, e1] = a[i]!;
    if (floor <= n1) return e0 + ((e1 - e0) * (floor - n0)) / (n1 - n0);
  }
  return last[1];
}
/** Et rum som ét tal, så det kan stå i et fjende-id: Floor 12, rum 7 er 1207. */
export const roomKey = (floor: number, room: number): number => floor * 100 + room;
/**
 * Fjenden i et rum. Et Floor har ét tema: alle rum låner egenskaberne fra én af zonens mobs (de skifter fra Floor til Floor),
 * og Guardianen låner zonens boss. Rummene stiger i power frem mod Guardianen, som en blok i den gamle model.
 */
/** Zonen, et Floor låner sine figurer og egenskaber fra (efter det gamle floor, dets Guardian svarer til). */
const floorZoneAt = (floor: number): number => Math.min(ZONES.length - 1, Math.floor((Math.max(1, floorAnchor(floor)) - 1) / DUNGEON.band));
function roomDef(floor: number, room: number): FloorDef {
  const F = DUNGEON.floors, rooms = floorRooms(floor), guard = room >= rooms, E = floorAnchor(floor);
  const zi = floorZoneAt(floor), z = ZONES[zi]!;
  // Temaet følger zonens række, talt fra zonens første Floor.
  let nth = 0;
  for (let n = floor - 1; n >= 1 && floorZoneAt(n) === zi; n--) nth++;
  const order = F.themes[z.id], themeId = order ? order[(nth + F.theme) % order.length] : undefined;
  const own = F.special[floor], special = own ? (guard ? own.guard : own.room) : undefined;
  const mobFrom = z.mobs.find(m => m.id === themeId) ?? z.mobs[(nth + F.theme) % z.mobs.length]!;
  if (F.solo.on) {
    // Enkelt-bosser: Floor'et er én kamp mod en boss med temaets egenskaber og zonens boss som figur.
    const S = F.solo, t = own?.guard, open = floor === 1;
    const props: EnemyProps = open ? {} : t ? t.props : { ...mobFrom.props, ...(mobFrom.props.regen ? { regen: mobFrom.props.regen * S.regen } : {}) };
    const bp = open ? S.open.power : floorPower(E);
    const at = S.tune[floor] ?? S;
    const m = open ? { hp: S.open.hp, dmg: S.open.dmg, speed: 1 } : { hp: at.hp * (S.trim[floor] ?? 1), dmg: at.dmg, speed: 1 };
    const worth = bp + Math.log(m.hp) / Math.log(CURVE.hpGrowth * CURVE.dmgGrowth);
    return {
      ...enemy(bp, props, m), floor, guard: true, name: t ? t.name : 'Guardian', look: t ? t.look : z.boss.id, zone: z.id,
      xp: grow(CURVE.xp, CURVE.xpGrowth, worth), gold: grow(CURVE.gold, CURVE.goldGrowth, worth),
    };
  }
  const from = special ? { id: special.look, name: special.name, props: special.props } : guard ? z.boss : mobFrom;
  let power: number, hp = 1;
  if (floor === 1) {
    power = guard ? F.open.guard : F.open.room;
    if (guard) hp = F.open.hp;
  } else {
    power = floorPower(E - (rooms - room));
    // Guardianens ekstra styrke ligger i dens liv, som vogteren i den gamle model.
    if (guard) hp = (CURVE.hpGrowth * CURVE.dmgGrowth) ** (floorPower(E + DUNGEON.guard) - power);
  }
  const e = enemy(power, from.props, { hp, dmg: 1, speed: 1 });
  const worth = power + Math.log(hp) / Math.log(CURVE.hpGrowth * CURVE.dmgGrowth);
  return {
    ...e, floor, guard, name: special ? special.name : guard ? 'Guardian' : from.name, look: from.id, zone: z.id,
    xp: grow(CURVE.xp, CURVE.xpGrowth, worth), gold: grow(CURVE.gold, CURVE.goldGrowth, worth),
  };
}
/**
 * Fjenden på et floor. Egenskaberne følger zonerne, så Armor, Swift og Regenerating mødes dér først:
 * de første `band` floors låner Meadows mobs, de næste Forests og så videre, og vogteren låner zonens boss.
 */
export function floorDef(floor: number): FloorDef {
  let d = FLOORS.get(floor);
  if (d) return d;
  // I Floor-modellen er tallet et rum (roomKey).
  if (DUNGEON.floors.on) {
    d = roomDef(Math.floor(floor / 100), floor % 100);
    FLOORS.set(floor, d);
    return d;
  }
  const z = ZONES[Math.min(ZONES.length - 1, Math.floor((floor - 1) / DUNGEON.band))]!;
  const guard = isGuardFloor(floor), from = guard ? z.boss : z.mobs[((floor - 1) % DUNGEON.band) % z.mobs.length]!;
  const power = floorPower(floor), extra = guard ? floorPower(floor + DUNGEON.guard) - power : 0;
  // Vogterens ekstra styrke ligger i dens liv: liv gange skade svarer til et floor `guard` længere nede.
  const e = enemy(power, from.props, { hp: (CURVE.hpGrowth * CURVE.dmgGrowth) ** extra, dmg: 1, speed: 1 });
  d = {
    ...e, floor, guard, name: guard ? 'Guardian' : from.name, look: from.id, zone: z.id,
    xp: grow(CURVE.xp, CURVE.xpGrowth, power + extra), gold: grow(CURVE.gold, CURVE.goldGrowth, power + extra),
  };
  FLOORS.set(floor, d);
  return d;
}
/** Et Floors Guardian (i den gamle model: floor'et selv). */
export const guardDef = (floor: number): FloorDef => floorDef(DUNGEON.floors.on ? roomKey(floor, floorRooms(floor)) : floor);
/** Smider de regnede floors væk, når simulatoren har ændret kurven. */
export const resetFloors = (): void => FLOORS.clear();

// ---------- Zone Dungeons ----------
// Jacobs plan 27. nov. 2026, lagt om 28. nov.: ingen Tiers. Tre hårde Dungeons i World 1, én pr. zone, som åbner, når zonens boss falder.
// Bygget ind i spillet 28. nov. 2026 (`ZD.on` er tændt: simulatoren kan slukke den med --nodungeons).
// Et run er `rooms` svære rum og en Dungeon Boss på ét liv, uden heling imellem og med Second Wind én gang. Et run koster en Key, som kun bruges ved sejr.
// Keys er sjældne: de dropper i zonerne, når den første Dungeon er åben, og den første boss, der åbner en Dungeon, giver én. Én sejr åbner Auto-Repeat.
// En sejr giver basis-loot (Gold, Scrolls, ét gear-drop fra zonens slots og måske en Shard) og en chance for hver af Dungeonens tre unikke drops:
// to Relics og en Keystone. Alle tre står på loot-tabellen fra start, og det er ren RNG uden pity. Reglerne ligger i zonedungeon.ts og combat.ts.
export type ZdId = 'crypt' | 'grove' | 'vault';
export type RelicId = 'bone' | 'signet' | 'fang' | 'dew' | 'cloak' | 'keyring';
export type KeystoneId = 'momentum' | 'echo' | 'thorns';
export interface ZdDef {
  id: ZdId; name: string;
  /** Bossens navn (Jacobs ønske 28. nov. 2026: rigtige navne i stedet for "Sunken Crypt Boss"). Figuren lånes stadig fra zonens boss. */
  bossName: string;
  /** Zonen, Dungeonen hører til: dens slots dropper, og dens figurer lånes. */
  zone: string;
  /** Bossen, der åbner Dungeonen. */
  opens: string;
  /** Power for det første og det sidste rum (jævnt imellem), og for bossen. Samme skala som zonernes mobs. */
  rooms: [number, number];
  boss: number;
  /** Egenskaberne i rummene og hos bossen. */
  props: EnemyProps;
  bossProps: EnemyProps;
  /** Basis-loot pr. sejr: tieren på det sikre gear-drop, og Scrolls. */
  gear: number;
  scrolls: number;
  relics: RelicId[];
  keystone: KeystoneId;
}
export const ZD = {
  on: true,
  /** Rum før bossen, og hvad rummenes liv og bossens liv og skade ganges med. Rummene skal selv være farlige (ca. 60 % af faren), ikke kun bossen. */
  rooms: 5, roomHp: 1.5, bossHp: 6, bossDmg: 1.5,
  /** Sekunder mellem to rum. */
  walk: 0.6,
  /** Chancen for en Key pr. kill i en zone, og pr. Elite. `gift` er de Keys, den første boss, der åbner en Dungeon, giver. */
  keys: { mob: 0.0007, elite: 0.015, gift: 1 },
  /** Collection Log: når en Dungeons tre unikke drops er fundet, dropper der så mange flere Keys i dens zone. */
  collection: 0.1,
  /** Basis-loot pr. sejr: Gold som så mange kills på en mob med bossens power, og chancen for en Shard. Gear og Scrolls står på Dungeonen. */
  gold: 12, shard: 0.5,
  /** Scrolls for en Relic, der findes igen på sit højeste level. */
  relicScrolls: 3,
  /** Skønnet (zdClear) skal give mindst denne andel liv tilbage, før botten går ind. */
  margin: 0.3,
};
// Bossens power er målt (28. nov. 2026, simulatorens --zprobe): sat efter, hvornår den bedste helt lige kan klare et run, så ingen Dungeon kan klares,
// når den åbner. Crypt kræver tidlig Forest-styrke, Grove tidlig Caves og Vault The Wardens niveau.
// Egenskaberne (Jacobs valg 28. nov. 2026): alle rum har Regenerating (2 % pr. sekund, bossen 1 %), så Flurry har et job, og Groves og Vaults bosser
// har Enrage, så Shield Bash har et.
export const ZDUNGEONS: readonly ZdDef[] = [
  {
    id: 'crypt', name: 'Sunken Crypt', bossName: 'Bone Brute', zone: 'meadow', opens: 'meadow-boss', rooms: [5.5, 6.5], boss: 7.0,
    props: { armor: 0.3, regen: 0.02 }, bossProps: { armor: 0.3, regen: 0.01 }, gear: 2, scrolls: 4, relics: ['bone', 'signet'], keystone: 'momentum',
  },
  {
    id: 'grove', name: 'Hollow Grove', bossName: 'Bramble Lord', zone: 'forest', opens: 'forest-boss', rooms: [8.0, 9.0], boss: 9.5,
    props: { swift: true, regen: 0.02 }, bossProps: { swift: true, regen: 0.01, enrage: true }, gear: 3, scrolls: 8, relics: ['fang', 'dew'], keystone: 'echo',
  },
  {
    id: 'vault', name: "Wyrm's Vault", bossName: 'Vault Wyrm', zone: 'caves', opens: 'caves-boss', rooms: [12.5, 13.5], boss: 14.0,
    props: { armor: 0.5, swift: true, regen: 0.02 }, bossProps: { armor: 0.5, swift: true, regen: 0.01, enrage: true }, gear: 4, scrolls: 14, relics: ['cloak', 'keyring'], keystone: 'thorns',
  },
];
export const zdDef = (id: ZdId): ZdDef => ZDUNGEONS.find(d => d.id === id)!;
/** En Relic har level 1 til `max`: et genfund løfter den et level, og hvert level lægger `step` til `base`. `chance` er pr. sejr i dens Dungeon. */
export interface RelicDef { id: RelicId; name: string; dungeon: ZdId; chance: number; base: number; step: number; max: number }
export const RELICS: readonly RelicDef[] = [
  // +Damage mod fjender med Armor.
  // Sat ned fra +10 % og +4 % pr. level (Jacobs valg 28. nov. 2026): den gjaldt mod alle fire bosser og gjorde The Warden knap en time hurtigere.
  { id: 'bone', name: 'Bone Charm', dungeon: 'crypt', chance: 0.18, base: 0.04, step: 0.02, max: 5 },
  // +Key drop fra Elites.
  { id: 'signet', name: 'Crypt Signet', dungeon: 'crypt', chance: 0.16, base: 0.15, step: 0.05, max: 5 },
  // Chance for, at et kill i en zone tæller dobbelt.
  { id: 'fang', name: "Hunter's Fang", dungeon: 'grove', chance: 0.16, base: 0.12, step: 0.04, max: 5 },
  // Kiste-timeren går hurtigere.
  { id: 'dew', name: 'Grove Dew', dungeon: 'grove', chance: 0.16, base: 0.10, step: 0.04, max: 5 },
  // Abilities' cooldowns går hurtigere.
  { id: 'cloak', name: 'Wyrmscale Cloak', dungeon: 'vault', chance: 0.16, base: 0.12, step: 0.04, max: 5 },
  // Chance for, at et run ikke bruger en Key.
  { id: 'keyring', name: 'Vault Keyring', dungeon: 'vault', chance: 0.14, base: 0.08, step: 0.03, max: 5 },
];
export const relicDef = (id: RelicId): RelicDef => RELICS.find(r => r.id === id)!;
/**
 * Keystones (runde 3): regelændrere, der findes én gang (1/1) og sidder i heltens ene Keystone-slot. En Keystone har én helt ad gangen, som et mount.
 *  - Momentum Strike: et drab starter den næste kamp med `value` af angrebsbjælken fyldt.
 *  - Overkill Echo: heltens slag gør `bonus` mere mod en fjende under `below` af sit liv, og `value` af den skade, der var til overs i et drab,
 *    rammer den næste fjende, som kan falde af den alene.
 *  - Iron Thorns: hvert slag, helten får, kaster `value` gange heltens Armor tilbage på fjenden. Fjendens egen Armor trækkes ikke fra.
 * Echo og Thorns er gjort stærkere 28. nov. 2026 (Jacobs valg): målt gav de 0 til 8 % og 0 % i zonerne, mens Momentum gav 7 til 27 %.
 */
export interface KeystoneDef { id: KeystoneId; name: string; dungeon: ZdId; chance: number; value: number; bonus?: number; below?: number }
export const KEYSTONES: readonly KeystoneDef[] = [
  { id: 'momentum', name: 'Momentum Strike', dungeon: 'crypt', chance: 0.07, value: 0.4 },
  { id: 'echo', name: 'Overkill Echo', dungeon: 'grove', chance: 0.07, value: 1, bonus: 0.35, below: 0.35 },
  { id: 'thorns', name: 'Iron Thorns', dungeon: 'vault', chance: 0.07, value: 3.5 },
];
export const keystoneDef = (id: KeystoneId): KeystoneDef => KEYSTONES.find(k => k.id === id)!;

export const ZD_PREFIX = 'zd:';
/** Fjenden i et rum: 'zd:crypt:4' er Sunken Crypt, rum 4. Det sidste rum (`ZD.rooms` + 1) er bossen. */
export const zdEnemyId = (id: ZdId, room: number): string => `${ZD_PREFIX}${id}:${room}`;
export const isZdEnemy = (id: string): boolean => id.startsWith(ZD_PREFIX);
export interface ZdEnemy extends EnemyStats { name: string; dungeon: ZdId; room: number; guard: boolean; look: string; zone: string; power: number; gold: number }
const ZD_ENEMIES = new Map<string, ZdEnemy>();
export function zdEnemy(enemyId: string): ZdEnemy {
  let d = ZD_ENEMIES.get(enemyId);
  if (d) return d;
  const [, id, r] = enemyId.split(':') as [string, ZdId, string];
  const def = zdDef(id), room = Number(r), guard = room > ZD.rooms;
  const z = ZONES.find(x => x.id === def.zone)!;
  const power = guard ? def.boss : def.rooms[0] + ((def.rooms[1] - def.rooms[0]) * (room - 1)) / Math.max(1, ZD.rooms - 1);
  const e = enemy(power, guard ? def.bossProps : def.props, guard ? { hp: ZD.bossHp, dmg: ZD.bossDmg, speed: 1 } : { hp: ZD.roomHp, dmg: 1, speed: 1 });
  d = {
    ...e, name: guard ? def.bossName : z.mobs[(room - 1) % z.mobs.length]!.name, dungeon: id, room, guard,
    look: guard ? z.boss.id : z.mobs[(room - 1) % z.mobs.length]!.id, zone: z.id, power, gold: grow(CURVE.gold, CURVE.goldGrowth, power),
  };
  ZD_ENEMIES.set(enemyId, d);
  return d;
}
/** Smider de regnede fjender væk, når simulatoren har ændret Dungeons' tal. */
export const resetZd = (): void => ZD_ENEMIES.clear();
export const MOBS: readonly MobDef[] = ZONES.flatMap(z => z.mobs);
export const BOSSES: readonly BossDef[] = WORLDS.flatMap(w => [...w.zones.map(z => z.boss), w.warden]);

const byId = <T extends { id: string }>(list: readonly T[]) => new Map(list.map(x => [x.id, x]));
const ZONE_BY = byId(ZONES), MOB_BY = byId(MOBS), BOSS_BY = byId(BOSSES);

/** Mobben før i samme zone: den, hvis kills åbner denne. Zonens første mob har ingen. */
export function mobBefore(mobId: string): MobDef | undefined {
  const m = MOB_BY.get(mobId), list = m ? ZONE_BY.get(m.zone)!.mobs : [];
  return list[list.findIndex(x => x.id === mobId) - 1];
}
/** Mobben efter i samme zone: den, denne mobs kills åbner. Zonens sidste mob har ingen. */
export function mobAfter(mobId: string): MobDef | undefined {
  const m = MOB_BY.get(mobId), list = m ? ZONE_BY.get(m.zone)!.mobs : [];
  const i = list.findIndex(x => x.id === mobId);
  return i < 0 ? undefined : list[i + 1];
}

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

// ---------- mounts ----------
// Et mount er en sjælden mob i banen, ét pr. world. Det fanges med ét slag, og hver ny fangst løfter dets level.
// Det gør farming hurtigere (kortere tur mellem fjender og Charge på det første slag), men bosserne skal kunne slås uden.
// Kurven er tung i starten (Jacobs ønske): at få mountet er et spring, og hvert level derefter er et mindre, men mærkbart skridt.
// Level 1 giver godt halvdelen af det, level 10 giver.
export interface MountCurve { base: number; step: number }
export interface MountDef {
  id: string;
  name: string;
  world: number;
  maxLevel: number;
  /** Andel, turen mellem to fjender bliver kortere: grundtallet på level 1 og tillægget pr. level derefter. */
  walk: MountCurve;
  /** Charge: hvad det første slag i hver kamp ganges med. */
  charge: MountCurve;
  /** Tillæg til Damage og Health. Holdt lille, fordi det er den del, der flytter bosserne (målt i simulatoren). */
  power: MountCurve;
}
/** Chancen for, at det næste møde er worldens mount i stedet for en mob: 1 ud af 4.000. */
export const MOUNT_CHANCE = 1 / 4000;
export const MOUNTS: readonly MountDef[] = [
  { id: 'stag', name: 'Stag', world: 1, maxLevel: 10, walk: { base: 0.25, step: 0.015 }, charge: { base: 2.5, step: 0.15 }, power: { base: 0.1, step: 0.01 } },
];

// ---------- kister og Shards (The Chest & Shards, Fase 1) ----------
// En kiste kommer på en fælles timer og dukker op i banen hos en helt i en zone. Ét slag lægger den på lageret med en rarity,
// der rulles i samme øjeblik. Spilleren sætter Shards i kistens slots og åbner den selv på skærmen Chests (chest.ts).
// Chest Level (fra Chest XP) giver flere slots, et større lager og bedre chance for de sjældne kister.
/** De fem rarities og det, de ganger kistens udbytte med. Indekset (0 til 4) er det, der gemmes. */
export const RARITIES = [
  { id: 'normal', name: 'Normal', mult: 1 },
  { id: 'rare', name: 'Rare', mult: 1.75 },
  { id: 'epic', name: 'Epic', mult: 3 },
  { id: 'legendary', name: 'Legendary', mult: 6 },
  { id: 'mythic', name: 'Mythic', mult: 12 },
] as const;
/** En Shard sættes i et af kistens slots og bruges op, én pr. slot pr. åbning. */
export type ShardId = 'cxp' | 'gold' | 'scroll' | 'gear' | 'hero' | 'echo';
export interface ShardDef { id: ShardId; name: string }
export const SHARDS: readonly ShardDef[] = [
  { id: 'cxp', name: 'Chest XP' },
  { id: 'gold', name: 'Gold' },
  { id: 'scroll', name: 'Scroll' },
  { id: 'gear', name: 'Gear' },
  { id: 'hero', name: 'Hero XP' },
  { id: 'echo', name: 'Echo' },
];
/** Tallene er målt som en model i simulatoren 25. nov. 2026 (se CLAUDE.md). Simulatoren kan flytte dem med flag. */
export const CHEST = {
  /** Sekunder til den første kiste, mellem kister, hvad hvert trin af Scout trækker fra, og det korteste, der kan blive mellem to. */
  first: 150, every: 900, scout: 90, minEvery: 60,
  /** Lagerets pladser fra start og pr. Chest Level, og andelen af en basis-kistes Chest XP, en kiste giver, når lageret er fuldt. */
  cap: 10, capPer: 2, drip: 0.225,
  /** Chest XP: level L koster xpBase × xpGrow^(L − 1). En kiste giver `xp` gange sin rarity, og en Chest XP Shard ganger det med `xpShard`. */
  xpBase: 250, xpGrow: 1.4, xp: 10, xpShard: 10,
  /** Det Chest Level, hvert slot åbner på. */
  slots: [1, 1, 5, 12],
  /** Chancen for Rare, Epic, Legendary og Mythic, når en kiste findes: på level 1, hvad hvert level lægger til, og loftet. */
  odds: [0.12, 0.03, 0.006, 0.001], oddsPer: [0.012, 0.007, 0.0025, 0.0008], oddsMax: [0.4, 0.2, 0.1, 0.04],
  /** Chancen for, at en kiste rykker ét trin op, lige før den åbner. */
  upgrade: 0.05,
  /** Gold som kills' værd på den bedste åbne mob: i enhver kiste, og tillægget fra en Gold Shard. */
  gold: 20, goldShard: 80,
  /** Hvad en Scroll Shard, en Gear Shard og en Hero XP Shard giver (Scrolls, drops og kills' XP), før kistens rarity ganger. */
  scrolls: 19, gear: 5, heroXp: 30,
  /** Echo: chancen for, at kisten åbner sig selv igen uden nye Shards, og det højeste antal åbninger i én kæde. */
  echo: 0.25, echoMax: 8,
  /** Chancen for en Shard: pr. kill (Chest XP, Gold og Hero XP uden for den første zone), pr. Golden Mob (Gold) og pr. Elite (Scroll, Gear, Echo). */
  rate: { cxp: 0.005, gold: 0.003, golden: 0.03, hero: 0.003, scroll: 0.05, gear: 0.03, echo: 0.01 },
  /** Den allerførste kiste har en startpakke med, så begge slots kan fyldes med det samme. */
  start: { cxp: 3, gold: 3 } as Partial<Record<ShardId, number>>,
  /** Faste Shards første gang: fra en vogter i dungeonen og fra en boss. */
  guard: { scroll: 1, hero: 1 } as Partial<Record<ShardId, number>>,
  boss: { gear: 2 } as Partial<Record<ShardId, number>>,
};

// ---------- Elites og Golden Mobs ----------
// En sjælden udgave af heltens egen mob (Jacobs og Geminis plan, 24. nov. 2026). Mødet afgøres på turen som mount og kiste (walk i combat.ts),
// men det er en rigtig kamp: mobben har sine egne tal ganget op, og belønningen er større.
// Rollerne er rene: Elite er gear, kills og XP, og Golden er kun Gold.
// De er engangskøb i shoppen (Unlocks): før købet er chancen 0 (rareChance i shop.ts). Kun i zonerne, ikke i et bossforsøg eller i dungeonen.
export type RareKind = 'elite' | 'golden';
export interface RareDef {
  /** Købet i shoppen, der tænder den. */
  unlock: ShopId;
  /** Chancen for, at det næste møde er denne udgave i stedet for den almindelige mob, når den er købt. */
  chance: number;
  /** Hvad mobbens liv og skade ganges med. */
  hp: number; dmg: number;
  /** Hvad XP og Gold fra drabet ganges med. */
  xp: number; gold: number;
  /** Hvor mange kills drabet tæller som (mob-krav, bossernes krav, mastery og Bounties). */
  kills: number;
  /** Om drabet altid giver mobbens drop. */
  sureDrop: boolean;
}
export const RARE: Record<RareKind, RareDef> = {
  elite: { unlock: 'elites', chance: 0.06, hp: 2.2, dmg: 1.2, xp: 3, gold: 3, kills: 3, sureDrop: true },
  golden: { unlock: 'goldens', chance: 0.04, hp: 1, dmg: 0.8, xp: 1, gold: 15, kills: 1, sureDrop: false },
};
export const RARE_KINDS: readonly RareKind[] = ['elite', 'golden'];
export const isRareKind = (id: string | null): id is RareKind => id === 'elite' || id === 'golden';

// ---------- Bounties ----------
// En tavle med opgaver, der tæller af sig selv og hentes med Claim (bounty.ts). Belønningen er Marks, som køber perks (perks.ts).
/** Hvad en opgave tæller. `level` er det højeste level, en helt har nået, og `levels` er levels vundet. */
export type BountyKind = 'kills' | 'mob' | 'gold' | 'level' | 'levels' | 'drops' | 'buys' | 'merges' | 'trophies' | 'elites' | 'bossreq' | 'attempts' | 'chests' | 'abilities' | 'floor';
export interface BountyGoal {
  kind: BountyKind;
  need: number;
  /** Mobben (for `mob`) eller bossen (for `bossreq`), opgaven handler om. */
  ref?: string;
  /** Målet er tællerens værdi i alt (fx "Reach Hero Lv 6") og ikke det, der er sket, siden opgaven kom. */
  abs?: boolean;
}
export interface ChainStep extends BountyGoal { text: string }
export const BOUNTY: {
  unlockKills: number; slots: number; minutes: readonly number[]; marks: readonly number[]; labels: readonly string[];
  opens: readonly number[]; chainBonusFrom: number; minTempo: number; luck: number; levelsUpTo: number;
  paceEvery: number; paceWindow: number; gilded: number;
} = {
  /** Hvad en opgave, der rammer Gilded, ganges med. */
  gilded: 2,
  /** Kædens første trin: så mange kills. Tavlen selv åbnes af et floor i dungeonen (DUNGEON_UNLOCKS). */
  unlockKills: 10,
  /** Pladser fra start. Perken Fourth slot giver én mere. */
  slots: 3,
  /** Pr. plads (Quick, Standard, Long og den fjerde): hvor lang en opgave er i minutter, og hvad den giver i Marks. */
  minutes: [5, 30, 180, 30],
  marks: [1, 6, 40, 6],
  labels: ['Quick', 'Standard', 'Long', 'Standard'],
  /** Hvor mange af kædens trin der skal være hentet, før hver plads åbner. */
  opens: [0, 4, 8],
  /** Kædens trin giver 1 Mark, og fra dette trin 2. */
  chainBonusFrom: 8,
  /** Det laveste tempo (kills pr. minut), en opgaves størrelse regnes efter. */
  minTempo: 4,
  /** Opgaver, der hænger på held (drops, kister, levels), sættes til denne andel af gennemsnittet. */
  luck: 0.8,
  /** "Gain N levels" kommer kun på pladser, der højst er så mange minutter lange. */
  levelsUpTo: 30,
  /** Tempoet måles hvert `paceEvery` sekund og glattes over ca. `paceWindow` målinger (en halv time). */
  paceEvery: 60,
  paceWindow: 30,
};
const FIRST_BOSS = BOSSES[0]!;
/**
 * Kæden i starten: faste trin i den første plads, som lærer spillet fra sig. Det første er klaret, når tavlen åbner, så man lærer Claim.
 * Ingen trin hænger på held, så kæden kan ikke gå i stå. Alle trin tæller i alt (`abs`), så en spiller, der allerede er forbi et trin,
 * ikke skal tilbage til en mob, helten er vokset fra.
 */
export const BOUNTY_CHAIN: readonly ChainStep[] = [
  // Kæden er skrevet om 25. nov. 2026, da Bounties rykkede til floor 10: helten står på ca. Lv 10, når tavlen åbner,
  // så trinene starter dér og fører gennem Abilities, Elites og dungeonen frem til den første boss.
  { text: 'Kill 50 enemies', kind: 'kills', need: 50, abs: true },
  { text: 'Upgrade an ability', kind: 'abilities', need: 1, abs: true },
  { text: 'Reach Hero Lv 12', kind: 'level', need: 12, abs: true },
  { text: 'Merge an item', kind: 'merges', need: 1, abs: true },
  { text: 'Kill 25 Boars', kind: 'mob', ref: 'boar', need: 25, abs: true },
  { text: 'Buy 5 upgrades in the Shop', kind: 'buys', need: 5, abs: true },
  // Trinnet følger det Floor, der åbner Ascension.
  { text: `Clear Floor ${DUNGEON.floors.unlocks.ascension} of the Spire`, kind: 'floor', need: DUNGEON.floors.unlocks.ascension, abs: true },
  // Trinnet fører til købet i shoppen, hvis Elites ikke er købt.
  { text: 'Defeat an Elite', kind: 'elites', need: 1, abs: true },
  { text: `Meet the ${FIRST_BOSS.name}'s kill requirement`, kind: 'bossreq', ref: FIRST_BOSS.id, need: FIRST_BOSS.req.reduce((n, r) => n + r.kills, 0), abs: true },
  { text: `Challenge the ${FIRST_BOSS.name}`, kind: 'attempts', need: 1, abs: true },
  { text: 'Defeat 10 Elites', kind: 'elites', need: 10, abs: true },
  { text: 'Reach Hero Lv 18', kind: 'level', need: 18, abs: true },
];

export type PerkId = 'gilded' | 'double' | 'offline' | 'boss' | 'swap' | 'slot' | 'lure';
/** Hvornår en perk viser sig: når tavlen åbner, når den første boss kan udfordres, eller når kæden i starten er slut. */
export type PerkOpens = 'start' | 'boss' | 'chain';
export interface PerkDef {
  id: PerkId;
  name: string;
  desc: string;
  /** Effekten pr. level: en andel for Boss damage, Gilded og Double drop, sekunder for Offline time og et tillæg til mount chance for Lure. */
  step: number;
  max: number;
  /** Prisen i Marks for det første level. Level n koster grundprisen gange n². */
  cost: number;
  opens: PerkOpens;
}
/**
 * World 1's perks. Der er ingen fast rækkefølge: Marks bruges frit på de perks, der er åbne (som Contracts i Idle Obelisk Miner),
 * så man kan blive stærkere, få mere offline-tid eller få tavlen til at give mere. Listen skal koste langt mere, end World 1 giver.
 * Hero 2 er ikke en perk: den var belønningen for 50 hentede bounties til 23. nov. 2026 og kommer nu fra et floor i dungeonen.
 */
export const PERKS: readonly PerkDef[] = [
  { id: 'gilded', name: 'Gilded', desc: 'Chance that a bounty pays double', step: 0.05, max: 5, cost: 3, opens: 'start' },
  { id: 'double', name: 'Double drop', desc: 'Chance that a gear drop gives two items', step: 0.02, max: 10, cost: 4, opens: 'start' },
  { id: 'offline', name: 'Offline time', desc: 'Farming time while you are away', step: 3600, max: 8, cost: 3, opens: 'start' },
  { id: 'boss', name: 'Boss damage', desc: 'Damage against bosses', step: 0.05, max: 10, cost: 2, opens: 'boss' },
  { id: 'swap', name: 'Swap', desc: 'Free swaps per bounty', step: 1, max: 3, cost: 4, opens: 'chain' },
  { id: 'slot', name: 'Fourth slot', desc: 'One more bounty on the board', step: 1, max: 1, cost: 150, opens: 'chain' },
  // Lure tager mount chance det meste af vejen fra 0,05 % (med Tracker fyldt op) mod 0,1 %. Resten kommer fra mastery.
  { id: 'lure', name: 'Lure', desc: 'Chance to meet a mount', step: 0.00003, max: 10, cost: 12, opens: 'chain' },
];

// ---------- Abilities og Scrolls ----------
// Trin 2 af "Liv i zonerne" (Jacobs plan, 25. nov. 2026): rene kamp-abilities, der afløser Stances.
// Reglerne står i ability.ts og kampen i combat.ts. De åbner på deres floor i dungeonen (DUNGEON_UNLOCKS).
// Hver ability har et svar på en af fjendernes egenskaber, så de vinder på egenskaber og ikke på rå inflation:
// Power Strike mod Armor, Flurry mod Regenerating, Shield Bash mod Swift og Enrage, Bloodlust i lange kampe, og Second Wind er udholdenhed.
export type AbilityId = 'power' | 'flurry' | 'wind' | 'bash' | 'lust';
export interface AbilityDef {
  id: AbilityId;
  name: string;
  /** Hvor den kommer fra: dungeonens floor (gratis), købt for Scrolls, eller en boss (dens nummer i BOSSES), første gang den falder. */
  from: 'floor' | 'scrolls' | 'boss';
  boss?: number;
}
export const ABILITIES: readonly AbilityDef[] = [
  { id: 'power', name: 'Power Strike', from: 'floor' },
  { id: 'flurry', name: 'Flurry', from: 'scrolls' },
  { id: 'wind', name: 'Second Wind', from: 'boss', boss: 0 },
  { id: 'bash', name: 'Shield Bash', from: 'boss', boss: 1 },
  { id: 'lust', name: 'Bloodlust', from: 'boss', boss: 2 },
];
/** Et tal, der går fra sit første til sit sidste i lige store skridt fra level 1 til ABILITY.maxLevel. */
export type Range = [number, number];
export const ABILITY = {
  maxLevel: 10,
  /** Heltens ascension, der åbner hvert slot. */
  slots: [0, 3, 7],
  /** Level n → n + 1 koster cost × n² Scrolls, og en ability, der købes, koster buy. */
  cost: 3, buy: 10,
  /** Hvert `every`. slag ganges med mult, før fjendens Armor trækkes fra. */
  power: { every: 5, mult: [1.6, 2.2] as Range },
  /** Hvert cd. sekund i kamp: `hits` ekstra slag à dmg, og fjenden regenererer ikke i `pause` sekunder bagefter. */
  flurry: { cd: 8, hits: 2, dmg: [0.5, 0.95] as Range, pause: 3 },
  /** Under `below` af sit liv heler helten `heal` af det: én gang pr. bossforsøg og pr. blok i dungeonen, og hvert cd. sekund i zonerne. */
  wind: { below: 0.35, heal: [0.15, 0.3] as Range, cd: 45 },
  /** Hvert cd. sekund i kamp: et slag à dmg, og fjenden står stille i `stun` sekunder (den slår ikke, og Enrage-uret står stille). */
  bash: { cd: 10, dmg: 1, stun: [1, 2] as Range },
  /** For hver `every` sekunder, kampen har varet: +dmg skade, op til `max` gange. */
  lust: { every: 6, max: 5, dmg: [0.04, 0.08] as Range },
};
/** Hvor Scrolls kommer fra: chancen for én fra en kiste og fra en Elite, vogterens floor delt med guardPer, og bosserne første gang (i BOSSES' rækkefølge). */
export const SCROLLS = { guardPer: 2, boss: [10, 20, 40, 80] };
export const abilityValue = (r: Range, level: number): number =>
  r[0] + ((r[1] - r[0]) * (Math.min(ABILITY.maxLevel, Math.max(1, level)) - 1)) / (ABILITY.maxLevel - 1);
