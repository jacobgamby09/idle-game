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
/**
 * Tempoets grundtal, som de gælder lige nu: turen mellem to kampe og ventetiden efter død, uden upgrades. 20-mobs runs lægger sine egne ind
 * (RUNS.tempo), så starten er hurtigere (Early-Game Tempo & Punch, version 72).
 */
export const TEMPO = { walk: WALK_TIME, respawn: RESPAWN_TIME };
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
export type ShopId = 'elites' | 'goldens' | 'stride' | 'recovery' | 'rest' | 'bounty' | 'sharpen' | 'toughen' | 'slayer' | 'fortify' | 'keen'
  | 'keysmith' | 'lucky' | 'polish' | 'scout' | 'haul' | 'tracker' | 'shardhunter' | 'stash' | 'offline' | 'study'
  | 'quickness' | 'pierce' | 'focus' | 'vanguard' | 'spoils' | 'greed' | 'scavenger' | 'ddrop' | 'mstride' | 'craft' | 'radar' | 'cart' | 'tempo' | 'fasttrack';
export type ShopSection = 'unlocks' | 'battle' | 'dungeons' | 'treasure' | 'mining' | 'account';
export interface ShopDef {
  id: ShopId;
  name: string;
  /**
   * Sektionen i shoppen. Unlocks er engangskøb, Treasure viser sig, når den første kiste er fundet, Dungeons & Loot, når den første Dungeon er åben,
   * og Account er kontoens egne (Core Loop 2.0). Mining-sektionen er Mining-opgraderingerne, der koster Gold (MINE_UPS).
   */
  section: ShopSection;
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
  /**
   * To-trins priskurve (version 72): de første `soft` trin efter det første vokser blidt med `ease`, og først derefter slår den stejle vækst (`late`) til.
   * Uden dem følger en upgrade med mange trin RUNS.soft, og en med få trin den gamle kurve.
   */
  ease?: number;
  soft?: number;
  /** Findes kun i Core Loop 2.0 (LOOP2.on). */
  loop2?: boolean;
  /** Findes kun med 20-mobs runs (RUNS.on): Gold Shop 2.0. */
  runs?: boolean;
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
  // Core Loop 2.0 (Jacobs plan 1. dec. 2026): shoppen skal have rigtige valg og række ind i World 2 og frem. Boss Slayer og Offline Cap er flyttet
  // ind fra Bounties, og resten er nye. Keen Edge giver crit chance (Claudes valg mellem chance og skade), så den virker, før helten har Precision.
  { id: 'slayer', name: 'Boss Slayer', section: 'battle', desc: 'Damage against bosses', step: 0.04, max: 20, cost: 150, growth: 3, late: 3, loop2: true },
  { id: 'fortify', name: 'Fortify', section: 'battle', desc: 'Armor for all heroes', step: 0.05, max: 20, cost: 120, growth: 3, late: 3, loop2: true },
  { id: 'keen', name: 'Keen Edge', section: 'battle', desc: 'Crit chance', step: 0.01, max: 20, cost: 100, growth: 3, late: 3, loop2: true },
  // Dungeons & Loot: Keys, gear drops og gulvet under et roll på Relics og Keystones.
  { id: 'keysmith', name: 'Keysmith', section: 'dungeons', desc: 'Key drops', step: 0.08, max: 20, cost: 200, growth: 3, late: 3, loop2: true },
  { id: 'lucky', name: 'Lucky Find', section: 'dungeons', desc: 'Gear drops', step: 0.02, max: 20, cost: 400, growth: 3, late: 3.4, loop2: true },
  { id: 'polish', name: 'Relic Polish', section: 'dungeons', desc: 'Lowest roll on Relics and Keystones', step: 0.02, max: 20, cost: 300, growth: 3, late: 3, loop2: true },
  // Treasure: kister og sjældne møder. Scout tager tiden mellem to kister fra 15 til 7,5 minut (trinnet er sekunder, som CHEST.scout),
  // og Tracker tager mount chance fra 1 ud af 4.000 til 1 ud af 2.000.
  { id: 'scout', name: 'Scout', section: 'treasure', desc: 'Time between chests', step: 90, max: 5, cost: 120, growth: 10.648, late: 7.84 },
  { id: 'haul', name: 'Haul', section: 'treasure', desc: 'Gold in chests', step: 0.2, max: 5, cost: 100, growth: 8, late: 6.25 },
  { id: 'tracker', name: 'Tracker', section: 'treasure', desc: 'Chance to meet a mount', step: 1 / 20000, max: 5, cost: 300, growth: 15.625, late: 9 },
  { id: 'shardhunter', name: 'Shard Hunter', section: 'treasure', desc: 'Shard drops', step: 0.1, max: 20, cost: 250, growth: 3, late: 3, loop2: true },
  { id: 'stash', name: 'Chest Stash', section: 'treasure', desc: 'Chest storage', step: 2, max: 10, cost: 200, growth: 3, late: 3, loop2: true },
  // Account: loftet på offline-tid (sekunder pr. trin, fra 4 til 12 timer) og Hero XP (lille og dyr, så den konkurrerer med alt andet).
  { id: 'offline', name: 'Offline Cap', section: 'account', desc: 'Longest time away', step: 1800, max: 16, cost: 200, growth: 2.5, late: 2.2, loop2: true },
  { id: 'study', name: 'Quick Study', section: 'account', desc: 'Hero XP', step: 0.02, max: 20, cost: 500, growth: 3, late: 3.4, loop2: true },
  // Gold Shop 2.0 (Jacobs plan 1. dec. 2026, se RUNS): de upgrades, der kun findes med 20-mobs runs. De skalerende har høje lofter (30 til 40 trin)
  // og mærkbare trin, og dem med et naturligt loft (Miner's Stride, Forge Craft, Fast Track) har få trin, hvor de sidste er meget dyre.
  // De upgrades, shoppen havde i forvejen, får deres nye trin, lofter og priser fra RUNS.shop, og de, der er sat på pause, står i RUNS.hidden.
  { id: 'quickness', name: 'Quickness', section: 'battle', desc: 'Attack speed', step: 0.03, max: 20, cost: 12, growth: 2.7, late: 2.7, loop2: true, runs: true },
  { id: 'pierce', name: 'Armor Piercing', section: 'battle', desc: 'Enemy Armor ignored', step: 0.01, max: 30, cost: 100, growth: 2.5, late: 2.5, loop2: true, runs: true },
  { id: 'focus', name: 'Focus', section: 'battle', desc: 'Ability cooldown speed', step: 0.02, max: 30, cost: 150, growth: 2.5, late: 2.5, loop2: true, runs: true },
  { id: 'vanguard', name: 'Vanguard', section: 'battle', desc: 'Shield at the start of a run', step: 0.05, max: 30, cost: 12, growth: 2.5, late: 2.5, loop2: true, runs: true },
  { id: 'spoils', name: 'Clear Spoils', section: 'battle', desc: 'Gold from a 20/20 clear', step: 0.1, max: 30, cost: 25, growth: 2.4, late: 2.4, loop2: true, runs: true },
  { id: 'greed', name: 'Dungeon Greed', section: 'dungeons', desc: 'Scrolls from Dungeons', step: 0.05, max: 30, cost: 250, growth: 2.5, late: 2.5, loop2: true, runs: true },
  { id: 'scavenger', name: 'Scroll Scavenger', section: 'dungeons', desc: 'Chance of a Scroll from a 20/20 clear', step: 0.01, max: 30, cost: 200, growth: 2.5, late: 2.5, loop2: true, runs: true },
  { id: 'ddrop', name: 'Double Drop', section: 'dungeons', desc: 'Chance of two gear drops', step: 0.02, max: 30, cost: 150, growth: 2.5, late: 2.5, loop2: true, runs: true },
  { id: 'mstride', name: "Miner's Stride", section: 'mining', desc: 'Time between veins', step: 0.2, max: 5, cost: 150, growth: 6, late: 8, loop2: true, runs: true },
  { id: 'craft', name: 'Forge Craft', section: 'mining', desc: 'Ore cost in The Forge', step: 0.06, max: 5, cost: 300, growth: 6, late: 8, loop2: true, runs: true },
  { id: 'radar', name: 'Vein Radar', section: 'mining', desc: 'Rich Veins and Geodes', step: 0.005, max: 30, cost: 200, growth: 2.5, late: 2.5, loop2: true, runs: true },
  { id: 'cart', name: 'Ore Cart', section: 'mining', desc: 'Ore from veins', step: 0.05, max: 40, cost: 100, growth: 2.3, late: 2.3, loop2: true, runs: true },
  { id: 'tempo', name: 'Mastery Tempo', section: 'account', desc: 'Chance of double Mastery credit', step: 0.05, max: 20, cost: 150, growth: 2.5, late: 2.5, loop2: true, runs: true },
  { id: 'fasttrack', name: 'Fast Track', section: 'account', desc: 'Cleared mobs start further in', step: 1, max: 5, cost: 2000, growth: 8, late: 10, loop2: true, runs: true },
];
/** Et trin af en upgrade i shoppen, til de regler, der ikke kender shoppen (fx perks.ts og relics.ts). */
export const shopStep = (id: ShopId): number => SHOP.find(d => d.id === id)!.step;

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
  // 20-mobs runs: en mobs XP følger mobben og dens level i runnet, ikke forskellen til heltens level (heltens level har intet loft og nulstilles ikke).
  if (RUNS.on) return 1;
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
export const levelCap = (ascensions: number): number =>
  (RUNS.on ? Infinity : ascensions <= 0 ? ASCENSION.cap : ASCENSION.capNext + ASCENSION.capStep * (ascensions - 1));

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
  /** Atlas: figuren, mobben låner (en af de ni mobs eller en af Dungeons' seks), og hvor mange møder et run på den har (1 på en lille node: ét mob uden run, og en Notables gauntlet følger ringen). */
  look?: string;
  len?: number;
  /** Atlas: hvor mange møder mobben står på hvert level i et run (ellers RUNS.per). Startnoden stiger langsommere, så den første erobring kommer hurtigt. */
  per?: number;
  /** Atlas: hvad mobbens XP ganges med, til noden er erobret første gang (kun startnoden). Bagefter giver den almindelig XP, så den ikke er stedet, man bliver stående. */
  boost?: number;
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
  /** Atlas: figuren, en Landmark-nodes vogter låner. */
  look?: string;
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
export type ZdId = 'burrow' | 'crypt' | 'grove' | 'vault';
export type RelicId = 'charm' | 'bone' | 'signet' | 'fang' | 'dew' | 'cloak' | 'keyring';
export type KeystoneId = 'momentum' | 'echo' | 'thorns';
export interface ZdDef {
  id: ZdId; name: string;
  /** Bossens navn (Jacobs ønske 28. nov. 2026: rigtige navne i stedet for "Sunken Crypt Boss"). Figuren lånes stadig fra zonens boss. */
  bossName: string;
  /** Zonen, Dungeonen hører til: dens slots dropper, og dens figurer lånes. */
  zone: string;
  /** Bossen, der åbner Dungeonen. Intro-dungeonen åbner i stedet, når en mob er åben (`mob`). */
  opens?: string;
  mob?: string;
  /** Rum før bossen, når det er et andet antal end ZD.rooms, og Dungeonens egne faktorer på rummenes liv og bossens liv og skade. */
  count?: number;
  tune?: { roomHp: number; bossHp: number; bossDmg: number };
  /** Dungeonen koster aldrig en Key (intro-dungeonen: dens unlocks må ikke hænge på held med Keys, og ingen vil bruge en Key på den bagefter). */
  free?: boolean;
  /** Sekunder, før Dungeonen kan køres igen efter en sejr. Uden en Key er det pausen, der holder den fra at blive en farm. */
  cooldown?: number;
  /** Scrolls oven i, første gang Dungeonen klares. */
  bonus?: number;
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
  keystone?: KeystoneId;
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
export const ZDUNGEONS: ZdDef[] = [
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
/**
 * Intro-dungeonen i Core Loop 2.0 (Jacobs plan 30. nov. 2026, revideret 1. dec.): Mossy Burrow i Meadow. Den åbner, når Boar er åben, har tre korte rum
 * og en mini-boss og koster aldrig en Key: efter en sejr har den en pause. Første sejr åbner Abilities og Mining (Hero 2 kommer fra den første Mine Boss). Den står kun i ZDUNGEONS, når LOOP2 er tændt (setLoop2 i loop2.ts).
 * Bossens navn er en pladsholder, og figuren lånes fra zonen. Tallene er målt i simulatoren (30. nov. 2026, --mprobe): den åbner efter ca. 8 minutter,
 * kan ikke klares, når den åbner, og falder første gang efter 16 til 30 minutter.
 */
export const BURROW: ZdDef = {
  id: 'burrow', name: 'Mossy Burrow', bossName: 'Mossback', zone: 'meadow', mob: 'boar', count: 3, free: true, cooldown: 1200, bonus: 20,
  tune: { roomHp: 1.2, bossHp: 4, bossDmg: 1.2 }, rooms: [1.8, 2.8], boss: 3.3,
  // Et genspil giver ingen Scrolls (Jacobs valg 1. dec. 2026): kun T1-gear og chancen for et bedre roll på Traveler's Charm.
  props: {}, bossProps: { armor: 0.25 }, gear: 1, scrolls: 0, relics: ['charm'],
};
export const zdDef = (id: ZdId): ZdDef => (id === 'burrow' ? BURROW : ZDUNGEONS.find(d => d.id === id)!);
/** Rum før bossen i en Dungeon. */
export const zdRoomCount = (id: ZdId): number => zdDef(id).count ?? ZD.rooms;
/** En Relic har level 1 til `max`: et genfund løfter den et level, og hvert level lægger `step` til `base`. `chance` er pr. sejr i dens Dungeon. */
/** `range` er Relic'ens Roll Range i Core Loop 2.0 (det laveste og det højeste, et fund kan rulle): dér afløser den level 1 til 5. */
export interface RelicDef { id: RelicId; name: string; dungeon: ZdId; chance: number; base: number; step: number; max: number; range: [number, number] }
/** Traveler's Charm fra intro-dungeonen: +Hero XP. Den står kun i RELICS, når LOOP2 er tændt. */
export const CHARM: RelicDef = { id: 'charm', name: "Traveler's Charm", dungeon: 'burrow', chance: 0.2, base: 0.03, step: 0.0175, max: 5, range: [0.03, 0.10] };
export const RELICS: RelicDef[] = [
  // +Damage mod fjender med Armor.
  // Sat ned fra +10 % og +4 % pr. level (Jacobs valg 28. nov. 2026): den gjaldt mod alle fire bosser og gjorde The Warden knap en time hurtigere.
  { id: 'bone', name: 'Bone Charm', dungeon: 'crypt', chance: 0.18, base: 0.04, step: 0.02, max: 5, range: [0.03, 0.10] },
  // +Key drop fra Elites.
  { id: 'signet', name: 'Crypt Signet', dungeon: 'crypt', chance: 0.16, base: 0.15, step: 0.05, max: 5, range: [0.08, 0.25] },
  // Chance for, at et kill i en zone tæller dobbelt.
  { id: 'fang', name: "Hunter's Fang", dungeon: 'grove', chance: 0.16, base: 0.12, step: 0.04, max: 5, range: [0.04, 0.12] },
  // Kiste-timeren går hurtigere. I Core Loop 2.0: chancen for en kiste pr. møde er højere.
  { id: 'dew', name: 'Grove Dew', dungeon: 'grove', chance: 0.16, base: 0.10, step: 0.04, max: 5, range: [0.05, 0.15] },
  // Abilities' cooldowns går hurtigere.
  { id: 'cloak', name: 'Wyrmscale Cloak', dungeon: 'vault', chance: 0.16, base: 0.12, step: 0.04, max: 5, range: [0.05, 0.15] },
  // Chance for, at et run ikke bruger en Key.
  { id: 'keyring', name: 'Vault Keyring', dungeon: 'vault', chance: 0.14, base: 0.08, step: 0.03, max: 5, range: [0.04, 0.12] },
];
export const relicDef = (id: RelicId): RelicDef => (id === 'charm' ? CHARM : RELICS.find(r => r.id === id)!);
/**
 * Keystones (runde 3): regelændrere, der findes én gang (1/1) og sidder i heltens ene Keystone-slot. En Keystone har én helt ad gangen, som et mount.
 *  - Momentum Strike: et drab starter den næste kamp med `value` af angrebsbjælken fyldt.
 *  - Overkill Echo: heltens slag gør `bonus` mere mod en fjende under `below` af sit liv, og `value` af den skade, der var til overs i et drab,
 *    rammer den næste fjende, som kan falde af den alene.
 *  - Iron Thorns: hvert slag, helten får, kaster `value` gange heltens Armor tilbage på fjenden. Fjendens egen Armor trækkes ikke fra.
 * Echo og Thorns er gjort stærkere 28. nov. 2026 (Jacobs valg): målt gav de 0 til 8 % og 0 % i zonerne, mens Momentum gav 7 til 27 %.
 */
/** `range` er Keystonens Roll Range i Core Loop 2.0: det tal, et fund ruller (Momentums forspring, Echos tillæg i skade og Thorns' andel af Armor). */
export interface KeystoneDef { id: KeystoneId; name: string; dungeon: ZdId; chance: number; value: number; bonus?: number; below?: number; range: [number, number] }
export const KEYSTONES: readonly KeystoneDef[] = [
  { id: 'momentum', name: 'Momentum Strike', dungeon: 'crypt', chance: 0.07, value: 0.4, range: [0.25, 0.45] },
  { id: 'echo', name: 'Overkill Echo', dungeon: 'grove', chance: 0.07, value: 1, bonus: 0.35, below: 0.35, range: [0.15, 0.35] },
  { id: 'thorns', name: 'Iron Thorns', dungeon: 'vault', chance: 0.07, value: 3.5, range: [2.0, 3.5] },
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
  const def = zdDef(id), room = Number(r), count = def.count ?? ZD.rooms, guard = room > count, t = def.tune ?? ZD;
  const z = ZONES.find(x => x.id === def.zone)!;
  const power = guard ? def.boss : def.rooms[0] + ((def.rooms[1] - def.rooms[0]) * (room - 1)) / Math.max(1, count - 1);
  const e = enemy(power, guard ? def.bossProps : def.props, guard ? { hp: t.bossHp, dmg: t.bossDmg, speed: 1 } : { hp: t.roomHp, dmg: 1, speed: 1 });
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
/** Om et id er en boss: zonernes bosser og The Warden, og i Atlas også Landmark-nodernes vogtere. */
export const isBossId = (id: string): boolean => BOSS_BY.has(id);
/** Figuren, en fjende tegnes med: en node i Atlas og en vogter låner en af de kendte figurer (`look`), og alle andre er deres egen. */
export const foeLook = (id: string): string => MOB_BY.get(id)?.look ?? BOSS_BY.get(id)?.look ?? id;
/** Møder i et run på en mob: RUNS.len, eller mobbens egen længde (Atlas: 10 på en lille node). */
export const runLen = (mobId: string): number => MOB_BY.get(mobId)?.len ?? RUNS.len;
/** Om en mob er et idle-spot (en lille node på Atlas siden version 92): ét mob på ét level, som kommer igen og igen uden et run. */
export const idleMob = (mobId: string): boolean => (MOB_BY.get(mobId)?.len ?? RUNS.len) <= 1;
/** Atlas: nodernes mobs og vogtere lægges ind i opslagene, mens kontakten er tændt (setAtlas i runs.ts), og tages ud igen bagefter. */
export function registerFoes(mobs: readonly MobDef[], bosses: readonly BossDef[]): void {
  for (const m of mobs) MOB_BY.set(m.id, m);
  for (const b of bosses) BOSS_BY.set(b.id, b);
}
export function unregisterFoes(mobs: readonly MobDef[], bosses: readonly BossDef[]): void {
  for (const m of mobs) MOB_BY.delete(m.id);
  for (const b of bosses) BOSS_BY.delete(b.id);
}
/** En mob og en boss med fjendernes kurve, som den står lige nu (Gold følger CURVE.goldGrowth). Til Atlas' noder. */
export const makeMob = (id: string, name: string, zone: string, power: number, slot: SlotId, tier: number, props: EnemyProps = {}): MobDef => mob(id, name, zone, 1, power, 1, slot, tier, 0, props);
export const makeBoss = (id: string, name: string, zone: string, power: number, props: EnemyProps = {}): BossDef => boss(id, name, zone, power, [], props);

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
export type AbilityId = 'power' | 'flurry' | 'wind' | 'bash' | 'lust' | 'execute' | 'rush' | 'skin' | 'plunder';
export interface AbilityDef {
  id: AbilityId;
  name: string;
  /** Hvor den kommer fra: dungeonens floor (gratis), købt for Scrolls, eller en boss (dens nummer i BOSSES), første gang den falder. */
  from: 'floor' | 'scrolls' | 'boss';
  boss?: number;
  /**
   * Core Loop 2.0 (Jacobs plan 1. dec. 2026): prisen i Scrolls for at låse den op. Alle abilities låses op for Scrolls i stigende priser,
   * så man vælger mellem en ny ability og et level mere i dem, man har. Power Strike er gratis med Abilities.
   */
  price: number;
  /** Findes kun i Core Loop 2.0. */
  loop2?: boolean;
}
export const ABILITIES: readonly AbilityDef[] = [
  { id: 'power', name: 'Power Strike', from: 'floor', price: 0 },
  { id: 'flurry', name: 'Flurry', from: 'scrolls', price: 10 },
  { id: 'wind', name: 'Second Wind', from: 'boss', boss: 0, price: 20 },
  { id: 'bash', name: 'Shield Bash', from: 'boss', boss: 1, price: 50 },
  { id: 'lust', name: 'Bloodlust', from: 'boss', boss: 2, price: 300 },
  // De fire nye i Core Loop 2.0: Rush er til zonerne, Iron Skin er svaret på Swift, Execute er til bosser og Elites, og Plunder vælger loot frem for skade.
  { id: 'rush', name: 'Rush', from: 'scrolls', price: 30, loop2: true },
  { id: 'skin', name: 'Iron Skin', from: 'scrolls', price: 80, loop2: true },
  { id: 'execute', name: 'Execute', from: 'scrolls', price: 120, loop2: true },
  { id: 'plunder', name: 'Plunder', from: 'scrolls', price: 200, loop2: true },
];
/** Et tal, der går fra sit første til sit sidste i lige store skridt fra level 1 til ABILITY.maxLevel, og videre i samme skridt derover (Core Loop 2.0 har loft 20). */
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
  /** Core Loop 2.0: loftet for level, og fra level `steepFrom` ganges prisen for det næste level med `steep` for hvert level (så level 6 og op er rigtige spare-mål: 188, 675, 2.297 …). */
  loop2: { maxLevel: 20, steepFrom: 5, steep: 2.5 },
  /** Execute: slag mod en fjende under `below` af sit liv gør `dmg` mere. */
  execute: { below: 0.35, dmg: [0.5, 1.1] as Range },
  /** Rush: efter et drab i en zone er turen til den næste fjende `walk` kortere (højst `most`). */
  rush: { walk: [0.15, 0.35] as Range, most: 0.8 },
  /** Iron Skin: hvert cd. sekund i kamp er heltens Armor `armor` højere i `time` sekunder. Den starter klar i et bossforsøg og i en Dungeon. */
  skin: { cd: 12, time: 4, armor: [1, 2] as Range },
  /** Plunder: kills i zonerne giver `gold` mere Gold og `drops` flere gear drops. */
  plunder: { gold: [0.2, 0.5] as Range, drops: [0.04, 0.1] as Range },
};
/** Hvor Scrolls kommer fra: chancen for én fra en kiste og fra en Elite, vogterens floor delt med guardPer, og bosserne første gang (i BOSSES' rækkefølge). */
export const SCROLLS = { guardPer: 2, boss: [10, 20, 40, 80] };
/** Loftet for en abilitys level: 10 i spillet og 20 i Core Loop 2.0. */
export const abilityMaxLevel = (): number => (LOOP2.on ? ABILITY.loop2.maxLevel : ABILITY.maxLevel);
export const abilityValue = (r: Range, level: number): number =>
  r[0] + ((r[1] - r[0]) * (Math.min(abilityMaxLevel(), Math.max(1, level)) - 1)) / (ABILITY.maxLevel - 1);

// ---------- Core Loop 2.0 ----------
// Jacobs plan med Gemini 30. nov. 2026 (docs/gemini-brainstorm.md, afsnit 11): ind til benet. The Spire er væk som mode, Bounties ligger på hylden,
// og systemerne åbnes af zonerne og en intro-dungeon. Kister kommer som en chance pr. møde, Relics og Keystones har Roll Ranges (Auto-Keep Best),
// og Mining er et mini-incremental, der er fælles for kontoen. `on` er kontakten: spillet har den slukket, til tallene er målt og godkendt,
// og simulatoren tænder den med --loop2 (setLoop2 i loop2.ts). Reglerne ligger i loop2.ts, forge.ts og mining.ts.
export const LOOP2 = {
  on: false,
  /** Shoppen åbner efter så mange kills. */
  shopKills: 10,
  /**
   * Kister: chancen pr. møde i en zone og det kill, der giver den første kiste med sikkerhed. Hvert trin af Scout lægger til (LOOP2.shop.scout.step).
   * Grove Dew ganger chancen op.
   */
  chest: { chance: 0.0035, first: 25 },
  /**
   * Kurven (Jacobs ønsker 1. dec. 2026: World 1 skal tage 16 til 24 timers aktivt spil, og Gold skal være knapt). Tallene lægges oven i spillets egne,
   * når kontakten tændes (setLoop2): `mobs` er de ni mobs' power i rækkefølge (en jævn stige uden store spring mellem zonerne: i spillet ligger de på
   * 0 til 2, 4,7 til 6,7 og 9,4 til 11,4), `boss` er trin oven i til hver boss i BOSSES' rækkefølge (en boss følger ellers zonens sidste mob),
   * og `zd` er Dungeons' power (første rum, sidste rum, boss), når den er en anden end spillets.
   */
  mobs: [0, 1, 2, 4.5, 6.5, 8.5, 11, 13.2, 15.4],
  boss: [-0.2, -0.3, 0.2, 0.7],
  zd: { crypt: [3.3, 4.3, 4.8], grove: [10.3, 11.3, 11.8], vault: [14.3, 15.3, 15.8] } as Partial<Record<ZdId, [number, number, number]>>,
  /**
   * Ascension i Core Loop 2.0: det første loft er 20 (så helten når Meadow Brute uden at stå stille på loftet, nu hvor Ascension først åbner dér),
   * derefter 25 og 5 mere pr. ascension, og hver ascension lægger `xp` til heltens XP (0,6 i spillet): ascensions kommer sjældnere og betyder mere,
   * fordi de også tæller i Total Ascensions.
   */
  asc: { xp: 0.25, cap: 20, capNext: 25 },
  /**
   * Gold: hvad mobbernes Gold vokser med pr. trin i power (1,5 i spillet), hvad en Golden Mob ganger med,
   * og kistens Gold i kills' værd (i enhver kiste, og tillægget fra en Gold Shard).
   */
  gold: { growth: 1.08, golden: 6, chest: 10, chestShard: 30 },
  /**
   * Shoppen i Core Loop 2.0 (Jacobs plan 1. dec. 2026): de upgrades, spillet har i forvejen, får disse tal oven i deres egne. De skalerende har høje
   * lofter (20 til 25 trin) og en stejl prisvækst fra trin 3, så kun en del af shoppen er købt, når The Warden falder, og resten rækker ind i World 2.
   * Tempoet (Stride, Recovery, Rest) og Tracker beholder deres lofter, men de sidste trin er dyre. Elites og Golden Mobs er billige, så de kommer tidligt.
   */
  shop: {
    elites: { cost: 150 }, goldens: { cost: 250 },
    stride: { growth: 4.3, late: 5 }, recovery: { growth: 5, late: 6 }, rest: { growth: 6, late: 6 },
    bounty: { step: 0.05, max: 25, growth: 2.5, late: 2.6 },
    sharpen: { step: 0.03, max: 25, growth: 3, late: 2.8 }, toughen: { step: 0.03, max: 25, growth: 3, late: 2.8 },
    scout: { step: 0.0003, max: 20, growth: 3, late: 3, desc: 'Chance to find a chest' }, haul: { step: 0.1, max: 20, growth: 3, late: 3 },
    tracker: { growth: 6, late: 6 },
  } as Partial<Record<ShopId, Partial<Pick<ShopDef, 'step' | 'max' | 'cost' | 'growth' | 'late' | 'desc' | 'ease' | 'soft'>>>>,
  /**
   * Total Ascensions (Jacobs regel 1. dec. 2026): summen af alle heltes ascensions giver hele kontoen `power` Damage og Health og `mining` Mining-skade
   * pr. ascension. Den falder aldrig, og de første ascensions på en ny helt er hurtige, så det betaler sig at bygge alle helte op.
   */
  ta: { power: 0.05, mining: 0.05 },
  /** Scrolls første gang en boss falder: zonernes bosser og The Warden (i BOSSES' rækkefølge), og Mine Bosserne pr. dybde. */
  scrolls: { boss: [30, 40, 60, 80], mine: [25, 50, 75] },
  /** Roll Ranges: et fund ruller kvaliteten r^curve (0 til 1), så de høje rolls er sjældne. Et fund, der ikke er bedre, bliver til Scrolls. */
  curve: 1.35,
  salvage: { relic: 2, keystone: 5 },
  /** Perfektion: under 50 % er grå, 50 til 74 % blå, 75 til 89 % lilla og 90 % og op guld (Pristine). */
  grades: [0.5, 0.75, 0.9],
};
// ---------- 20-mobs runs ----------
// Jacobs plan med Gemini 1. dec. 2026 (docs/gemini-brainstorm.md, afsnit 12): hver mob i zonerne er et run på 20 mobs på ét liv. Mobben stiger et level
// for hvert andet møde (Lv 1 til 10) med mere liv og skade og tilsvarende mere Gold og XP. Helten heler kun lidt mellem møderne (Rest), dør den, starter
// runnet forfra på 1/20 med fuldt liv, og klarer den 20/20, heler den helt, får en Clear Bonus og starter et nyt run. Første gang en mob klares 20/20,
// åbner den næste mob (eller zonens boss): det afløser kill-kravene. Elites, Golden Mobs, Ascension, Mounts og Chests & Shards er sat på pause.
// Modellen bygger oven på Core Loop 2.0 og har sin egen kontakt (`on`): spillet har den slukket, til tallene er målt og godkendt, og simulatoren
// tænder den med --runs (setRuns i runs.ts). Reglerne ligger i combat.ts (zoneClear og onKill), zones.ts (hvad der er åbent) og runs.ts (skønnet over et run).
export const RUNS = {
  on: false,
  /** Møder pr. run, og hvor mange af dem der er pr. level (Lv 1 til len / per). */
  len: 20, per: 2,
  /** Hvad mobbens liv og skade, og dens Gold og XP, ganges med for hvert level over 1. */
  hp: 1.07, dmg: 1.07, reward: 1.07,
  /**
   * Hvad zonernes mobs har i liv og skade i forhold til fjendernes fælles kurve. Tallene er sat efter åbningen: en helt på Lv 1 uden gear fælder
   * Lv 1 Slime (1/20), får sit første Weapon og falder til den næste (2/20). Med våbnet fra start når den længere i næste run.
   */
  zone: { hp: 1.6, dmg: 2.4 },
  /**
   * Early-Game Tempo & Punch (Jacobs ønsker efter version 71, 1. dec. 2026): starten var for langsom. Turen mellem to kampe, ventetiden efter død og
   * heltens angreb pr. sekund uden gear. Stride tager turen ned til 0,6 s og Recovery ventetiden ned til 0,5 s (RUNS.shop).
   */
  tempo: { walk: 1.8, respawn: 2.5, speed: 1 },
  /** Hvad ét skill point giver, hvor det er et andet tal end SKILLS': et point skal kunne mærkes ved siden af et nyt gear-tier. */
  skillStep: { might: 0.08, vigor: 0.08, haste: 0.05 } as Partial<Record<SkillId, number>>,
  /**
   * Mini-milestones: første gang et run på en mob når disse trin, giver det en bunke Gold (så mange kills' værd på mobben på trinnets level)
   * og ét sikkert gear-drop fra mobben. De følger det bedste trin (GameState.runs.best), så de kun gives én gang pr. mob.
   */
  milestones: { at: [5, 10, 15], gold: [5, 8, 12] },
  /**
   * To-trins priskurve i shoppen: en upgrade med mindst `min` trin vokser blidt (`ease`) de første `steps` trin efter det første og først derefter stejlt (dens `late`).
   * Så falder der mange små køb i de første minutter, mens kun en del af shoppen er købt, når The Warden falder.
   */
  soft: { ease: 1.7, steps: 3, min: 16 },
  /** Hvad mobbernes XP ganges med. Sat, så Slime klares 20/20 efter 11 til 12 minutter. */
  xp: 1.3,
  /** Shoppen åbner efter så mange kills. */
  shopKills: 5,
  /**
   * Kurven: de ni mobs' power i rækkefølge (Lv 1), bossernes afstand til zonens sidste mob (i BOSSES' rækkefølge), Dungeons' power (første rum,
   * sidste rum, boss) og Mine Bossernes. Tallene lægges oven i Core Loop 2.0's, når kontakten tændes.
   */
  // Målt i simulatoren 1. dec. 2026 (--rprobe, --bprobe, --mprobe og --zprobe, 12 seeds à 24 timer med en Hero 2, der holdes på 60 % af den andens level):
  // Slime klares 20/20 efter ca. 12 minutter, Meadow Brute falder efter knap en time, Elder Treant efter ca. 4, Cave Wyrm efter ca. 14 og The Warden efter ca. 17,5 (16,5 til 22).
  // Ingen boss og ingen Dungeon kan klares, når den åbner.
  // Lagt om 1. dec. 2026 med Early-Game Tempo & Punch (version 72): det hurtigere tempo og de større trin gør helten stærkere, så kurven er hævet.
  // Slime klares nu efter ca. 7 minutter og Wolf efter ca. 17, Meadow Brute falder efter ca. 40, og The Warden efter ca. 18 timer.
  mobs: [0, 3, 4.4, 5.9, 7.9, 10, 11.3, 13.4, 14.2],
  boss: [2.45, 1.9, 1.9, 1.5],
  zd: { burrow: [5.75, 6.75, 7.25], crypt: [6.47, 7.47, 7.97], grove: [11.77, 12.77, 13.27], vault: [14.79, 15.79, 16.29] } as Partial<Record<ZdId, [number, number, number]>>,
  mine: [6.9, 14.5, 17.2],
  /** Gold: hvad mobbernes Gold vokser med pr. trin i power. */
  gold: 1.08,
  /**
   * Clear Bonus (hver gang et run klares 20/20): Gold som så mange kills på mobben på dens højeste level, ét sikkert gear-drop fra mobben,
   * og en chance for en Key, når en Dungeon, der koster en Key, er åben. Chancen pr. kill er `keys`.
   */
  clear: { gold: 10, key: 0.02 },
  keys: 0.0003,
  /** Lofterne for points i heltens skills. Alle seks er åbne fra start, og heltens level har intet loft. */
  skillMax: { might: 100, vigor: 100, haste: 10, precision: 25, ferocity: 40, fortune: 20 } as Record<SkillId, number>,
  /**
   * Total Hero Levels (afløser Total Ascensions, mens Ascension er på pause): summen af alle heltes levels giver hele kontoen `power` Damage og Health
   * og `mining` Mining-skade pr. level. Bonussen åbner med Hero 2 (den første Mine Boss) og falder aldrig, fordi et level ikke nulstilles.
   */
  thl: { power: 0.01, mining: 0.01 },
  /** De bosser (deres nummer i BOSSES), der åbner heltenes andet og tredje slot til abilities. */
  slots: [1, 2],
  /** Vein Radar: hvor meget af et trin der også lægges til chancen for en Crystal Geode. */
  radarGeode: 0.04,
  /** Relics, der får en ny virkning: Grove Dew giver mere heling mellem kampe (før kister), og Crypt Signet flere Keys fra 20/20 clears (før Elites). */
  relics: { dew: [0.1, 0.3], signet: [0.1, 0.3] } as Partial<Record<RelicId, [number, number]>>,
  /** Upgrades i shoppen, der er sat på pause sammen med deres systemer (Elites, Golden Mobs, kister og mounts), og Lucky Find, som Double Drop afløser. */
  hidden: ['elites', 'goldens', 'lucky', 'scout', 'haul', 'tracker', 'shardhunter', 'stash'] as ShopId[],
  /** Gold Shop 2.0: de upgrades, shoppen havde i forvejen, får disse tal. */
  shop: {
    // Tempoet har få trin: de første er billige, og de sidste er mål at spare op til. Stride: 1,8 → 0,6 s. Recovery: 2,5 → 0,5 s.
    stride: { step: 0.3, max: 4, cost: 15, ease: 1.7, soft: 1, late: 30 }, recovery: { step: 0.5, max: 4, cost: 10, ease: 1.7, soft: 1, late: 40 },
    rest: { cost: 15, ease: 1.7, soft: 1, late: 12 },
    bounty: { step: 0.05, max: 40, cost: 10, growth: 2.4, late: 2.4 },
    sharpen: { step: 0.08, max: 40, cost: 8, growth: 2.6, late: 2.6 }, toughen: { step: 0.08, max: 40, cost: 8, growth: 2.6, late: 2.6 },
    slayer: { step: 0.05, max: 30, cost: 100, growth: 2.5, late: 2.5 }, fortify: { step: 0.05, max: 30, cost: 120, growth: 2.5, late: 2.5 },
    keen: { step: 0.01, max: 30, cost: 80, growth: 2.5, late: 2.5 },
    keysmith: { step: 0.08, max: 30, cost: 200, growth: 2.5, late: 2.5 }, polish: { step: 0.02, max: 30, cost: 300, growth: 2.5, late: 2.5 },
    offline: { step: 1800, max: 16, cost: 100, growth: 2.2, late: 2.2 }, study: { step: 0.05, max: 40, cost: 60, growth: 2.4, late: 2.4 },
  } as Partial<Record<ShopId, Partial<Pick<ShopDef, 'step' | 'max' | 'cost' | 'growth' | 'late' | 'desc' | 'ease' | 'soft'>>>>,
};
/** Mobbens level på et trin i et run: 1–2/20 er Lv 1, 3–4/20 er Lv 2, og 19–20/20 er Lv 10. */
export const runLevel = (step: number, mobId?: string): number => {
  const per = (mobId ? MOB_BY.get(mobId)?.per : undefined) ?? RUNS.per;
  return Math.max(1, Math.min(Math.ceil(RUNS.len / RUNS.per), Math.ceil(step / per)));
};
/** Hvad en mobs liv (og Armor), skade og belønning ganges med på et level i et run. */
export const runHp = (lv: number): number => RUNS.zone.hp * Math.pow(RUNS.hp, lv - 1);
export const runDmg = (lv: number): number => RUNS.zone.dmg * Math.pow(RUNS.dmg, lv - 1);
export const runReward = (lv: number): number => Math.pow(RUNS.reward, lv - 1);

// ---------- Mob Level (version 85) ----------
// Ét fælles level for alle fjender på Atlas, læst af deres styrke. Liv og slag vokser CURVE.hpGrowth pr. trin i power og RUNS.hp pr. level i et run,
// så ét trin i power er ca. 6 levels. Lv 1 er startnodens første mob. To mobs med samme level har samme liv og slag (før egenskaber),
// en node med højere level er altid stærkere, og et level i et run er +1. Kampen regner stadig med runnets eget level (Enemy.lv):
// dette er kun det, skærmene viser.
/** Hvor mange levels ét trin i power er. */
export const levelStep = (): number => Math.log(CURVE.hpGrowth) / Math.log(RUNS.hp);
/** Det level, en power svarer til (mindst 1). */
export const powerLevel = (power: number): number => Math.max(1, Math.round(1 + power * levelStep()));
/** Mobbens ægte level på et level i et run (runnets første level er 1). */
export const mobLevel = (mobId: string, runLv = 1): number => powerLevel(MOB_BY.get(mobId)?.power ?? 0) + Math.max(1, runLv) - 1;
/** Spændet af levels i et run på en mob: det første og det sidste mødes level. */
export const mobLevels = (mobId: string, len: number): [number, number] => [mobLevel(mobId, 1), mobLevel(mobId, runLevel(len, mobId))];
/**
 * En boss' eller en vogters level. Den har mere liv og blødere slag end en mob med samme power, så dens level er det, liv gange slag svarer til
 * på mobbernes skala: en boss står ca. 10 levels over en mob med samme power og The Warden ca. 12.
 */
export function bossLevel(b: BossDef): number {
  const m = b.kind === 'warden' ? WARDEN : BOSS;
  return powerLevel(b.power + Math.log((m.hp / RUNS.zone.hp) * ((m.dmg * m.speed) / RUNS.zone.dmg)) / Math.log(CURVE.hpGrowth * CURVE.dmgGrowth));
}

/** Tallet i en Roll Range ved en kvalitet (0 til 1). */
export const rollValue = (range: readonly [number, number], q: number): number => range[0] + (range[1] - range[0]) * Math.max(0, Math.min(1, q));
/** Perfektionens trin (0 grå til 3 guld) for en kvalitet. */
export const rollGrade = (q: number): number => LOOP2.grades.filter(g => q >= g).length;

// ---------- Mining ----------
// En helt sendes i minen i stedet for i en zone og hakker på årer med kontoens Mining-tal (ikke heltens kamptal). Alt er fælles for kontoen:
// Ores, opgraderinger, Forge, Gems og dybder. En åre har liv, og når den flækker, giver den Ore med det samme og en lille chance for en Gem.
// Hver dybde har sin egen Ore og sin egen Mine Boss, som åbner den næste dybde. Tallene er pladsholdere, sat i simulatoren.
export type OreId = 'copper' | 'iron' | 'deepstone';
export const ORES: readonly { id: OreId; name: string }[] = [
  { id: 'copper', name: 'Copper' }, { id: 'iron', name: 'Iron' }, { id: 'deepstone', name: 'Deepstone' },
];
export interface MineBossDef extends EnemyStats { id: string; name: string; depth: number; power: number; props: EnemyProps }
export interface DepthDef {
  depth: number; name: string; ore: OreId;
  /** Årer, der skal mines på dybden, før dens boss kan udfordres. */
  veins: number;
  /** Hvad en åre i bossens barrikade har i liv i forhold til dybdens åre, når det er et andet tal end MINE.wall.hp. */
  wall?: number;
  boss: MineBossDef;
}
export const MINE = {
  /** Sekunder mellem to årer. Stride og mount gælder ikke i minen. */
  walk: 1.5,
  /** Kontoens Mining-tal uden opgraderinger: skade pr. hug og hug pr. sekund. */
  base: { damage: 5, speed: 0.8 },
  /** En åres liv på dybde 1, og hvad det ganges med pr. dybde. */
  hp: 40, hpGrowth: 8,
  /** Rich Vein: chancen pr. åre, og hvad den ganger årens liv, Ore og Gem-chance med. */
  rich: { chance: 0.04, hp: 2, ore: 3, gem: 3 },
  /** Crystal Geode: chancen pr. åre og dens liv. Den giver altid en Gem. */
  geode: { chance: 0.001, hp: 1.5 },
  /** Chancen for en Gem fra en almindelig åre. Holdt lav: ca. halvanden Gem i timen for en helt, der miner hele tiden. */
  gem: 0.0015,
  /**
   * Hvad en Ore-opgraderings pris ganges med i hvert bånd (Copper, Iron, Deepstone). Deepstone-båndet er dyrt (1. dec. 2026): en Deepstone-åre giver
   * langt mere Ore i timen, og ellers var alle opgraderinger købt midt i World 1.
   */
  bandCost: [1, 2, 32],
  /** Pickaxe Crit: et kritisk hug ganger med `mult`, og hvert level af opgraderingen lægger `step` til (2× mod 3× på level 9). */
  crit: { mult: 2, step: 1 / 9 },
  /** En Gem, der ikke er bedre end den, man har, bliver til så meget Ore fra sin dybde. */
  salvage: 8,
  /** Mine Bossens barrikade: antal årer, og hvad en af dem har i liv i forhold til dybdens åre. */
  wall: { veins: 3, hp: 3 },
  /** Hvad en Mine Boss' liv, skade og fart ganges med i forhold til en mob med samme power. */
  boss: { hp: 6, dmg: 1, speed: 0.9 },
  /** Skønnet (mineBossClear) skal give mindst denne andel liv tilbage, før botten går ind. */
  margin: 0.3,
};
const mineBoss = (depth: number, name: string, power: number, props: EnemyProps): MineBossDef =>
  ({ id: 'mine-boss-' + depth, name, depth, power, props, ...enemy(power, props, MINE.boss) });
/**
 * Minens dybder i World 1. Bossernes power er på zonernes skala og målt i simulatoren (--mprobe, 30. nov. 2026), så Copper Crusher falder lidt før
 * Elder Treant (ca. 1 t 20), Iron Colossus omkring The Warden (ca. 4 timer) og Deepstone Tyrant sent (ca. 11 til 12 timer), for en helt, der miner hele tiden. En boss kræver begge dele: årerne foran den falder kun for Mining-tallene,
 * og den selv kun for heltens kamptal.
 */
export const DEPTHS: readonly DepthDef[] = [
  { depth: 1, name: 'Copper', ore: 'copper', veins: 150, boss: mineBoss(1, 'Copper Crusher', 7.6, { armor: 0.3 }) },
  { depth: 2, name: 'Iron', ore: 'iron', veins: 400, boss: mineBoss(2, 'Iron Colossus', 14.5, { armor: 0.5 }) },
  // Deepstone-årerne er så hårde, at barrikaden har det halve i liv: ellers står helten bag den i to minutter.
  { depth: 3, name: 'Deepstone', ore: 'deepstone', veins: 2500, wall: 1.5, boss: mineBoss(3, 'Deepstone Tyrant', 18.2, { armor: 0.5, enrage: true }) },
];
export const depthDef = (depth: number): DepthDef => DEPTHS[Math.max(1, Math.min(DEPTHS.length, depth)) - 1]!;
export const MINE_BOSS_PREFIX = 'mine-boss-';
export const isMineBoss = (id: string): boolean => id.startsWith(MINE_BOSS_PREFIX);
export const mineBossDef = (id: string): MineBossDef => DEPTHS.find(d => d.boss.id === id)!.boss;
/** Regner Mine Bossernes tal om, når simulatoren har flyttet deres power eller faktorer. */
export function resetMineBosses(): void {
  for (const d of DEPTHS) Object.assign(d.boss, enemy(d.boss.power, d.boss.props, MINE.boss));
}
/** En åre som fjende i banen: 'vein:2' er en almindelig åre på dybde 2, og 'vein:2:rich', 'vein:2:geode' og 'vein:2:wall' er de særlige. */
export const VEIN_PREFIX = 'vein:';
export type VeinKind = 'vein' | 'rich' | 'geode' | 'wall';
export const veinId = (depth: number, kind: VeinKind = 'vein'): string => VEIN_PREFIX + depth + (kind === 'vein' ? '' : ':' + kind);
export const isVein = (id: string): boolean => id.startsWith(VEIN_PREFIX);
export function parseVein(id: string): { depth: number; kind: VeinKind } {
  const [, d, k] = id.split(':');
  return { depth: Number(d), kind: (k as VeinKind | undefined) ?? 'vein' };
}
/** En åres liv. */
export function veinHp(depth: number, kind: VeinKind = 'vein'): number {
  const hp = MINE.hp * Math.pow(MINE.hpGrowth, depth - 1);
  return hp * (kind === 'rich' ? MINE.rich.hp : kind === 'geode' ? MINE.geode.hp : kind === 'wall' ? depthDef(depth).wall ?? MINE.wall.hp : 1);
}

/**
 * Kontoens Mining-opgraderinger. Dem, der betales med Ore, står på Mining-skærmen, og deres levels er delt i bånd: de første `band` levels
 * koster Copper, de næste Iron og de sidste Deepstone, så hver dybde har sine egne køb. Dem, der betales med Gold, er Mining-sektionen i Gold-shoppen.
 * Pickaxe Power ganger skaden pr. level (årernes liv vokser med en fast faktor pr. dybde), og resten lægger til.
 */
export type MineStat = 'power' | 'speed' | 'yield' | 'rich' | 'gem' | 'crit' | 'double' | 'breaker' | 'polish';
export type MineUpId = 'pick' | 'swing' | 'yield' | 'vein' | 'gemfind' | 'pcrit' | 'double' | 'breaker' | 'gpolish' | 'gpick' | 'gswing' | 'gyield' | 'ggem';
export interface MineUpDef {
  id: MineUpId; name: string; stat: MineStat; pay: 'ore' | 'gold';
  step: number; max: number;
  /** Prisen for det første level og væksten pr. level (inden for et bånd, når den betales med Ore). */
  cost: number; growth: number;
  /** Ore: levels pr. bånd, og hvad prisen ganges med for hvert bånd. Gold: væksten fra det tredje level. */
  band?: number; bandGrowth?: number; late?: number;
}
export const MINE_UPS: readonly MineUpDef[] = [
  { id: 'pick', name: 'Pickaxe Power', stat: 'power', pay: 'ore', step: 0.2, max: 15, cost: 12.5, growth: 1.6, band: 5, bandGrowth: 2 },
  { id: 'swing', name: 'Swing Speed', stat: 'speed', pay: 'ore', step: 0.06, max: 9, cost: 15, growth: 1.8, band: 3, bandGrowth: 2 },
  { id: 'yield', name: 'Ore Yield', stat: 'yield', pay: 'ore', step: 0.1, max: 9, cost: 18.75, growth: 1.8, band: 3, bandGrowth: 2 },
  { id: 'vein', name: 'Rich Vein Chance', stat: 'rich', pay: 'ore', step: 0.01, max: 9, cost: 25, growth: 1.8, band: 3, bandGrowth: 2 },
  { id: 'gemfind', name: 'Gem Find', stat: 'gem', pay: 'ore', step: 0.1, max: 9, cost: 31.25, growth: 1.8, band: 3, bandGrowth: 2 },
  // Fire mere (Jacobs plan 1. dec. 2026): Pickaxe Crit (chance pr. hug, og faktoren vokser med level, se MINE.crit), Double Ore (chance for dobbelt Ore
  // fra en åre), Barricade Breaker (skade mod årerne i en Mine Boss' barrikade) og Gem Polish (gulvet under en Gems roll).
  { id: 'pcrit', name: 'Pickaxe Crit', stat: 'crit', pay: 'ore', step: 0.03, max: 9, cost: 20, growth: 1.8, band: 3, bandGrowth: 2 },
  { id: 'double', name: 'Double Ore', stat: 'double', pay: 'ore', step: 0.04, max: 9, cost: 22.5, growth: 1.8, band: 3, bandGrowth: 2 },
  { id: 'breaker', name: 'Barricade Breaker', stat: 'breaker', pay: 'ore', step: 0.25, max: 9, cost: 30, growth: 1.8, band: 3, bandGrowth: 2 },
  { id: 'gpolish', name: 'Gem Polish', stat: 'polish', pay: 'ore', step: 0.03, max: 9, cost: 37.5, growth: 1.8, band: 3, bandGrowth: 2 },
  // Mining-sektionen i Gold-shoppen: høje lofter og en stejl kurve fra trin 3 (1. dec. 2026), så den lever videre efter World 1.
  { id: 'gpick', name: 'Pickaxe Power', stat: 'power', pay: 'gold', step: 0.15, max: 20, cost: 150, growth: 3, late: 3 },
  { id: 'gswing', name: 'Swing Speed', stat: 'speed', pay: 'gold', step: 0.05, max: 20, cost: 150, growth: 3, late: 3 },
  { id: 'gyield', name: 'Ore Yield', stat: 'yield', pay: 'gold', step: 0.1, max: 20, cost: 200, growth: 3, late: 3 },
  { id: 'ggem', name: 'Gem Find', stat: 'gem', pay: 'gold', step: 0.1, max: 20, cost: 300, growth: 3, late: 3 },
];
export const mineUpDef = (id: MineUpId): MineUpDef => MINE_UPS.find(d => d.id === id)!;

/**
 * The Forge: hvert af de fire fælles gear-slots har et Forge Level (0 til 10), som koster Ore og Gold. Hvert level lægger `step` til alt gear i slottet.
 * Level 1 til 3 koster Copper, 4 til 6 Iron og 7 til 10 Deepstone (`bands`). Level `socket` åbner slottets Gem Socket, og `caps` er, hvor højt
 * slottets gear kan merges: T5 fra start, T7 fra level 6 og T10 fra level 10.
 */
export const FORGE = {
  max: 10, step: 0.04,
  bands: [3, 6, 10],
  socket: 3,
  caps: [[0, 5], [6, 7], [10, 10]] as [number, number][],
  // Level 7 til 10 er stejle (Jacobs ønske 1. dec. 2026): 7 og 8 er World 1's endgame, og 9 og 10 rækker ind i World 2 og frem.
  ore: [15, 30, 60, 50, 100, 200, 300, 900, 2700, 8100],
  gold: [50, 150, 400, 1500, 4000, 10000, 60000, 200000, 700000, 2500000],
};
/** Den Ore (0 Copper, 1 Iron, 2 Deepstone), et Forge Level koster. `level` er det level, der købes (1 til 10). */
export const forgeOre = (level: number): number => FORGE.bands.findIndex(b => level <= b);

/**
 * Gems: sjældne fund fra årer og Geodes med en Roll Range pr. tier (T1 fra Copper, T2 fra Iron, T3 fra Deepstone). De sættes i gear-slottenes Sockets.
 * Kun den bedste af hver slags gemmes (Auto-Keep Best), og en slags kan kun sidde i ét Socket ad gangen.
 * Ruby lægger til crit-faktoren, Topaz til crit chance, Emerald heler en andel af heltens skade, Sapphire ganger abilities' virkning, og Amethyst giver Gold.
 * T3 står ikke i planen og er Claudes forlængelse af rækken.
 */
export type GemId = 'ruby' | 'topaz' | 'emerald' | 'sapphire' | 'amethyst';
export interface GemDef { id: GemId; name: string; desc: string; tiers: [number, number][] }
export const GEMS: readonly GemDef[] = [
  { id: 'ruby', name: 'Ruby', desc: 'Crit damage', tiers: [[0.04, 0.10], [0.08, 0.18], [0.14, 0.28]] },
  { id: 'topaz', name: 'Topaz', desc: 'Crit chance', tiers: [[0.005, 0.015], [0.010, 0.025], [0.018, 0.040]] },
  { id: 'emerald', name: 'Emerald', desc: 'Leech', tiers: [[0.003, 0.010], [0.006, 0.018], [0.010, 0.030]] },
  { id: 'sapphire', name: 'Sapphire', desc: 'Ability power', tiers: [[0.03, 0.08], [0.06, 0.14], [0.10, 0.22]] },
  { id: 'amethyst', name: 'Amethyst', desc: 'Gold', tiers: [[0.03, 0.08], [0.06, 0.14], [0.10, 0.22]] },
];
export const gemDef = (id: GemId): GemDef => GEMS.find(g => g.id === id)!;

// ---------- Cards & Booster Packs ----------
// Jacobs plan med Gemini 2. dec. 2026 (docs/gemini-brainstorm.md, afsnit 13): Gold-shoppen afløses af Booster Packs, en kortsamling og et Account Deck.
// Gold køber packs à tre kort. Den første kopi låser kortet op på Lv 1, og flere kopier samles på kortet, til spilleren selv opgraderer det.
// Et kort har tre lag: en passiv effekt (altid, når kortet ejes), en aktiv effekt (kun når kortet sidder i kontoens deck) og sættets bonus
// (når alle seks kort i sættet ejes). Hver world har sin egen pulje af kort og packs.
// `on` er kontakten: spillet har den slukket, til tallene er målt og godkendt, og simulatoren tænder den (setCards i runs.ts).
// Modellen bygger oven på 20-mobs runs. Reglerne ligger i cards.ts, og effekterne lægges ind samme steder som shoppens (shop.ts, forge.ts, relics.ts og perks.ts).
export type CardSetId = 'offense' | 'survival' | 'fortune' | 'mining';
export type CardId =
  | 'blade' | 'quickstep' | 'keeneye' | 'breaker' | 'slayer' | 'arcane'
  | 'heart' | 'campfire' | 'swift' | 'guard' | 'vanguard' | 'fasttrack'
  | 'pouch' | 'study' | 'spoils' | 'greed' | 'scavenger' | 'polish'
  | 'cart' | 'pick' | 'mstride' | 'radar' | 'craft' | 'motherlode';
/** En pack: starter-packen (det allerførste køb), Standard (alle åbne sæt) eller et sæts egen Focused Pack. */
export type PackId = 'starter' | 'standard' | CardSetId;
/** Det, et kort kan give. Andele er tillæg (0,06 er +6 %), `walk`, `respawn` og `veinWalk` er sekunder, og `fast` er det trin, et run starter på. */
export type CardStat =
  | 'dmg' | 'aspd' | 'crit' | 'critDmg' | 'pierce' | 'boss' | 'cdr' | 'ap'
  | 'hp' | 'rest' | 'walk' | 'respawn' | 'armor' | 'shield' | 'xp' | 'fast'
  | 'gold' | 'spoils' | 'tempo' | 'scrolls' | 'keys' | 'scav' | 'ddrop' | 'polish' | 'freeRun'
  | 'ore' | 'mdmg' | 'veinWalk' | 'swing' | 'rich' | 'geode' | 'forgeOre' | 'forgeGold' | 'dblOre' | 'gemFloor' | 'pcrit' | 'wall' | 'gemFind'
  // Atlas: tillæg til chancen for, at en Booster Pack dropper (kun talenter giver det).
  | 'pack';
export const CARD_STATS: readonly CardStat[] = [
  'dmg', 'aspd', 'crit', 'critDmg', 'pierce', 'boss', 'cdr', 'ap', 'hp', 'rest', 'walk', 'respawn', 'armor', 'shield', 'xp', 'fast',
  'gold', 'spoils', 'tempo', 'scrolls', 'keys', 'scav', 'ddrop', 'polish', 'freeRun',
  'ore', 'mdmg', 'veinWalk', 'swing', 'rich', 'geode', 'forgeOre', 'forgeGold', 'dblOre', 'gemFloor', 'pcrit', 'wall', 'gemFind',
  'pack',
];
/** En effekt: `base` på Lv 1 og `per` mere for hvert level derover. */
export interface CardFx { stat: CardStat; base: number; per: number }
export interface CardDef {
  id: CardId; name: string; set: CardSetId;
  /** 0 Common, 1 Rare, 2 Epic, 3 Legendary. */
  rarity: number;
  passive: CardFx[];
  active: CardFx[];
}
/** Passiv effekt: det samme for hvert level ("+6 % pr. level"). */
const pas = (stat: CardStat, per: number): CardFx => ({ stat, base: per, per });
/** Aktiv effekt: et grundtal på Lv 1 og et tillæg pr. level derover ("+15 % (+5 % pr. level)"). */
const act = (stat: CardStat, base: number, per = 0): CardFx => ({ stat, base, per });
export const CARD_RARITIES: readonly string[] = ['Common', 'Rare', 'Epic', 'Legendary'];
/**
 * World 1's 24 kort: fire sæt à seks kort (to Common, to Rare, et Epic og et Legendary). Tallene er Jacobs og Geminis fra afsnit 13.
 * Hvor planen ikke siger, hvor meget en aktiv effekt vokser pr. level, er tillægget Claudes valg (ca. en femtedel af grundtallet pr. level),
 * og tempoet (Swift Stride og Miner's Strides pause) vokser ikke: det har gulve i CARDS.floor.
 * "Rest healing" er procentpoint af heltens max-liv pr. tur mellem to kampe, som Rest var i shoppen.
 */
export const CARD_LIST: readonly CardDef[] = [
  // Offense
  { id: 'blade', name: 'Sharpened Blade', set: 'offense', rarity: 0, passive: [pas('dmg', 0.06)], active: [act('dmg', 0.15, 0.05)] },
  { id: 'quickstep', name: 'Quickstep', set: 'offense', rarity: 0, passive: [pas('aspd', 0.03)], active: [act('aspd', 0.10, 0.03)] },
  { id: 'keeneye', name: 'Keen Eye', set: 'offense', rarity: 1, passive: [pas('crit', 0.01)], active: [act('crit', 0.04, 0.005), act('critDmg', 0.15, 0.03)] },
  { id: 'breaker', name: 'Armor Breaker', set: 'offense', rarity: 1, passive: [pas('pierce', 0.04)], active: [act('pierce', 0.20, 0.06)] },
  { id: 'slayer', name: 'Boss Slayer', set: 'offense', rarity: 2, passive: [pas('dmg', 0.05)], active: [act('boss', 0.30, 0.08)] },
  { id: 'arcane', name: 'Arcane Focus', set: 'offense', rarity: 3, passive: [pas('cdr', 0.04)], active: [act('cdr', 0.20, 0.03), act('ap', 0.15, 0.03)] },
  // Survival & Tempo
  { id: 'heart', name: 'Iron Heart', set: 'survival', rarity: 0, passive: [pas('hp', 0.06)], active: [act('hp', 0.18, 0.05)] },
  { id: 'campfire', name: 'Campfire Rest', set: 'survival', rarity: 0, passive: [pas('rest', 0.02)], active: [act('rest', 0.08, 0.02)] },
  { id: 'swift', name: 'Swift Stride', set: 'survival', rarity: 1, passive: [pas('walk', 0.15), pas('respawn', 0.15)], active: [act('walk', 0.5), act('respawn', 0.5)] },
  { id: 'guard', name: 'Steel Guard', set: 'survival', rarity: 1, passive: [pas('armor', 0.05)], active: [act('armor', 0.20, 0.06)] },
  { id: 'vanguard', name: 'Vanguard Shield', set: 'survival', rarity: 2, passive: [pas('hp', 0.05)], active: [act('shield', 0.20, 0.05)] },
  { id: 'fasttrack', name: 'Fast Track', set: 'survival', rarity: 3, passive: [pas('xp', 0.05)], active: [act('fast', 3, 1)] },
  // Fortune & Loot
  { id: 'pouch', name: 'Gold Pouch', set: 'fortune', rarity: 0, passive: [pas('gold', 0.06)], active: [act('gold', 0.20, 0.06)] },
  { id: 'study', name: 'Quick Study', set: 'fortune', rarity: 0, passive: [pas('xp', 0.05)], active: [act('xp', 0.15, 0.05)] },
  { id: 'spoils', name: 'Clear Spoils', set: 'fortune', rarity: 1, passive: [pas('spoils', 0.08)], active: [act('spoils', 0.30, 0.08), act('tempo', 0.20, 0.03)] },
  { id: 'greed', name: 'Dungeon Greed', set: 'fortune', rarity: 1, passive: [pas('scrolls', 0.06)], active: [act('scrolls', 0.25, 0.05), act('keys', 0.15, 0.03)] },
  { id: 'scavenger', name: 'Scroll Scavenger', set: 'fortune', rarity: 2, passive: [pas('scav', 0.03)], active: [act('scav', 0.15, 0.03), act('ddrop', 0.12, 0.02)] },
  { id: 'polish', name: 'Relic Polish', set: 'fortune', rarity: 3, passive: [pas('polish', 0.04)], active: [act('polish', 0.15, 0.02), act('freeRun', 0.15, 0.02)] },
  // Mining
  { id: 'cart', name: 'Ore Cart', set: 'mining', rarity: 0, passive: [pas('ore', 0.06)], active: [act('ore', 0.20, 0.06)] },
  { id: 'pick', name: 'Heavy Pick', set: 'mining', rarity: 0, passive: [pas('mdmg', 0.06)], active: [act('mdmg', 0.20, 0.06)] },
  { id: 'mstride', name: "Miner's Stride", set: 'mining', rarity: 1, passive: [pas('veinWalk', 0.1), pas('swing', 0.03)], active: [act('veinWalk', 0.35), act('swing', 0.15, 0.03)] },
  { id: 'radar', name: 'Vein Radar', set: 'mining', rarity: 1, passive: [pas('rich', 0.01)], active: [act('rich', 0.04, 0.01), act('geode', 0.15, 0.05)] },
  { id: 'craft', name: 'Forge Craft', set: 'mining', rarity: 2, passive: [pas('forgeOre', 0.03)], active: [act('forgeOre', 0.15, 0.02), act('forgeGold', 0.15, 0.02)] },
  { id: 'motherlode', name: 'Motherlode', set: 'mining', rarity: 3, passive: [pas('dblOre', 0.04), pas('gemFloor', 0.03)], active: [act('dblOre', 0.20, 0.03), act('pcrit', 0.15, 0.03), act('wall', 0.25, 0.05)] },
];
export const cardDef = (id: CardId): CardDef => CARD_LIST.find(c => c.id === id)!;
export interface CardSetDef {
  id: CardSetId; name: string;
  /** Hvornår sættet åbner: fra start, når en Dungeon er åben (dens id), eller når en boss er faldet (dens nummer i BOSSES). */
  opens: { start: true } | { dungeon: ZdId } | { boss: number };
  /** Sættets bonus, når alle seks kort ejes. Den ganges med CARDS.setTiers, når hele sættet står på Lv 3 og Lv 5. */
  bonus: { stat: CardStat; value: number };
}
export const CARD_SETS: readonly CardSetDef[] = [
  { id: 'offense', name: 'Offense', opens: { start: true }, bonus: { stat: 'critDmg', value: 0.20 } },
  { id: 'survival', name: 'Survival & Tempo', opens: { start: true }, bonus: { stat: 'rest', value: 0.10 } },
  { id: 'fortune', name: 'Fortune & Loot', opens: { dungeon: 'burrow' }, bonus: { stat: 'keys', value: 0.15 } },
  { id: 'mining', name: 'Mining', opens: { boss: 0 }, bonus: { stat: 'gemFind', value: 0.20 } },
];
export const cardSetDef = (id: CardSetId): CardSetDef => CARD_SETS.find(d => d.id === id)!;
export const PACKS: readonly PackId[] = ['starter', 'standard', 'offense', 'survival', 'fortune', 'mining'];
export const CARDS = {
  on: false,
  /** Offline-tid: 24 timer for alle. Offline Cap findes ikke længere som køb. */
  offline: 24 * 3600,
  /** Kort pr. pack, og det højeste level et kort kan nå (Claudes valg: listen af kopier rækker til Lv 10). */
  size: 3,
  maxLevel: 10,
  /** Kopier, der skal samles på kortet for det næste level: Lv 1 → 2 koster 2, Lv 2 → 3 koster 3, og så videre. */
  dupes: [2, 3, 5, 8, 13, 21, 34, 55, 89],
  /** Chancen pr. kort for Common, Rare, Epic og Legendary. */
  odds: { standard: [0.76, 0.20, 0.035, 0.005], focused: [0.60, 0.31, 0.075, 0.015] },
  /** Pity: efter så mange packs i træk med kun Commons er det sidste kort i den næste pack mindst Rare. Chancen for Epic og Legendary er uændret. */
  pity: 2,
  /** Starter-packen: det allerførste køb, med tre faste kort. */
  starter: { cost: 15, cards: ['blade', 'heart', 'campfire'] as CardId[] },
  /**
   * Prisen. En Standard Pack koster `standard` og vokser med `growth` for hver Standard Pack, der er købt, de første `soft` gange, og derefter med `late`:
   * starten er en byge af billige packs, og resten af worlden er et jævnt dryp.
   * En Focused Pack koster `focus` gange den aktuelle pris på en Standard Pack, og `focusGrowth` oveni for hver Focused Pack af samme sæt, der er købt (`tied`).
   * Uden `tied` har hvert sæt sit eget prisspor fra `standard` × `focus`, som vokser som Standard: det er planens første udgave, som simulatoren kan måle mod.
   */
  price: { standard: 20, growth: 1.15, soft: 40, late: 1.04, focus: 2.5, focusGrowth: 1.15, tied: true },
  /** Kontoens deck: slots fra start, og de bosser (deres nummer i BOSSES), der åbner et slot mere. `presets` er antal gemte decks. */
  deck: { base: 3, bosses: [0, 1], presets: 3 },
  /** Hvad sættets bonus ganges med: alle seks ejet, alle på Lv 3 og alle på Lv 5 (faktorerne er Claudes tal). */
  setTiers: [1, 1.5, 2], setLevels: [1, 3, 5],
  /** Gulve og lofter: turen mellem kampe, ventetiden efter død og pausen mellem årer (sekunder), Relic Polish, Forge Craft, Fast Track og Gems' gulv. */
  floor: { walk: 0.5, respawn: 0.4, veinWalk: 0.4 },
  cap: { polish: 0.6, forge: 0.5, fast: 8, gemFloor: 0.6 },
  /**
   * Kurven med kort i stedet for shoppen, hvor den er en anden end 20-mobs runs' egen (RUNS.mobs, boss, zd, mine og gold).
   * Målt i simulatoren 2. dec. 2026 (12 seeds à 24 timer): kortene gør helten stærkere end shoppen i de første timer (starter-packen og de første packs
   * giver Damage, Health og heling med det samme), så Meadow og Forest er hævet lidt, og Mossy Burrow og Copper Crusher mere, fordi de ellers kunne klares ved ankomst.
   * Cave Wyrm og The Warden er stemt af mod hinanden, så ingen af dem kan slås, når de åbner. The Warden falder efter ca. 19 timer (16 til 23).
   */
  curve: {
    mobs: [0, 3.3, 4.8, 6.2, 8.2, 10.3, 11.4, 13.4, 14.2],
    boss: [2.6, 1.9, 2.25, 1.7],
    zd: { burrow: [5, 6, 6.5], crypt: [6.5, 7.5, 8], grove: [10.9, 11.9, 12.4], vault: [14.7, 15.7, 16.2] },
    mine: [8.3, 14.6, 17.7],
  } as { mobs?: number[]; boss?: number[]; zd?: Partial<Record<ZdId, [number, number, number]>>; mine?: number[]; gold?: number },
};

// ---------- Atlas ----------
// Jacobs plan med Gemini 4. dec. 2026 (docs/gemini-brainstorm.md, afsnit 14): World Map = Talent Tree. World 1 er én graf af noder på et kort med tåge.
// Hver node er en kamp, som ved sejr bliver et permanent talent. Siden version 92 (Jacobs plan 7. dec. 2026) har de fire slags noder hver sit job:
// en lille node er ét mob på ét fast level, som erobres med ét kill og derefter kommer igen og igen (et idle-spot for XP, Gold og gear),
// en Notable er en gauntlet på 10 til 20 stigende mobs på ét liv (ATLAS.gauntlet), som giver Keys og Booster Packs,
// og en Landmark er en 1v1-kamp mod en boss eller en vogter, som åbner et system. (Til version 91 var en lille node et 10/10 run og en Notable et 20/20 run.) En erobret node står på 1/4 (en Notable 1/3 eller 1/4),
// og resten købes for Gold. Booster Packs købes ikke længere: de dropper (ATLAS.packs) og lægges på lager.
// `on` er kontakten: spillet har den slukket, til tallene er målt og godkendt, og simulatoren tænder den (setAtlas i runs.ts).
// Modellen bygger oven på Cards & Booster Packs og 20-mobs runs. Reglerne ligger i atlas.ts, og kampens del i combat.ts.
export type AtlasSize = 'small' | 'notable' | 'landmark';
/** Det, en Landmark-node åbner: Cards, Mining, Hero 2, et slot mere i decket eller til abilities, eller en Dungeon. */
export type AtlasOpens = 'cards' | 'mine' | 'hero2' | 'deck' | 'slot' | ZdId;
export interface AtlasNode {
  id: string; name: string; size: AtlasSize;
  /** Båndet: 1 er inderst (før Meadow Brute), 2 mellem Meadow Brute og Elder Treant, 3 mellem Elder Treant og Cave Wyrm, og 4 er randen før The Warden. */
  band: number;
  /** Nodens plads på kortet (ca. 100 px pr. enhed, centrum i 0,0, nord er negativ y). */
  x: number; y: number;
  /** Det tidspunkt (minutter inde i spillet), noden er lagt efter: dens power og priser læses af ATLAS' kurver. `adj` flytter power for den ene node. */
  at: number;
  adj?: number;
  /** Fjenden: figuren, zonen (baggrunden og den Dungeon, hvis samling giver flere Keys) og egenskaberne. */
  look: string; zone: string; props: EnemyProps;
  /** Små noder og Notables: det gear, noden dropper, og talentet (det, hvert trin giver, og hvor mange trin det har). */
  drop?: { slot: SlotId; tier: number };
  talent?: { fx: [CardStat, number][]; max: number };
  /** Landmarks: zonens boss eller The Warden (dens id), eller en vogter med sit eget navn, og det, sejren åbner. `label` er det ene ord på kortet. */
  boss?: string;
  guard?: string;
  opens?: AtlasOpens;
  label?: string;
  /** Hvor mange møder nodens mob står på hvert level (ellers RUNS.per: 2), og hvad dens XP ganges med, til noden er erobret. Kun startnoden har sine egne tal: den er blød, så den første erobring kommer hurtigt. */
  per?: number;
  xp?: number;
}
const sm = (id: string, name: string, band: number, x: number, y: number, at: number, look: string, zone: string, props: EnemyProps, slot: SlotId, tier: number, stat: CardStat, value: number): AtlasNode =>
  ({ id, name, size: 'small', band, x, y, at, look, zone, props, drop: { slot, tier }, talent: { fx: [[stat, value]], max: 4 } });
const nt = (id: string, name: string, band: number, x: number, y: number, at: number, look: string, zone: string, props: EnemyProps, slot: SlotId, tier: number, fx: [CardStat, number][], max = 3): AtlasNode =>
  ({ id, name, size: 'notable', band, x, y, at, look, zone, props, drop: { slot, tier }, talent: { fx, max } });
const lm = (id: string, name: string, band: number, x: number, y: number, at: number, look: string, zone: string, props: EnemyProps, label: string, o: { boss?: string; guard?: string; opens?: AtlasOpens; adj?: number }): AtlasNode =>
  ({ id, name, size: 'landmark', band, x, y, at, look, zone, props, label, ...o });
/**
 * World 1's Atlas: 71 noder (42 små, 14 Notables og 15 Landmarks). Kortet er en spiral: fra Slime Glade i centrum mod nord til Meadow Brute,
 * derfra rundt om centrum ad en østlig og en vestlig arm til Elder Treant i syd, igen rundt ad to arme til Cave Wyrm i nord, og ud til The Warden.
 * Bosserne er portene mellem båndene. Inde i et bånd er talenter, gear og egenskaber blandet, så en mur på den ene arm har sit svar på den anden.
 * Navne, pladser og tal er pladsholdere.
 */
export const ATLAS_NODES: readonly AtlasNode[] = [
  // ----- Bånd 1: omkring Slime Glade -----
  // Version 92: de små noder ligger i niveauer (flere noder med samme tidspunkt og dermed samme styrke), så et niveau kan ryddes i ét stræk,
  // og det næste er et tydeligt trin op. Startnoden erobres ved spillets første kill, som også giver et T1 Weapon.
  sm('glade', 'Slime Glade', 1, 0, 0, 0, 'slime', 'meadow', {}, 'weapon', 1, 'dmg', 0.03),
  sm('brook', 'Mossy Brook', 1, 1.2, -0.2, 4, 'slime', 'meadow', {}, 'amulet', 1, 'gold', 0.04),
  sm('wolfrun', 'Wolf Run', 1, 0.2, -1.2, 4, 'wolf', 'meadow', {}, 'armor', 1, 'hp', 0.03),
  sm('hollow', 'Dewy Hollow', 1, -0.2, 1.2, 4, 'slime', 'meadow', {}, 'armor', 1, 'rest', 0.01),
  sm('glen', 'Quiet Glen', 1, -1.2, 0.1, 4, 'wolf', 'meadow', {}, 'weapon', 1, 'aspd', 0.02),
  sm('sunny', 'Sunny Meadow', 1, 2.2, -0.9, 10, 'wolf', 'meadow', {}, 'weapon', 1, 'xp', 0.03),
  sm('wolfden', 'Wolf Den', 1, -2.2, -0.6, 10, 'wolf', 'meadow', {}, 'armor', 1, 'crit', 0.01),
  sm('bramble', 'Bramble Path', 1, 0.6, 2.2, 10, 'boar', 'meadow', { armor: 0.25 }, 'amulet', 1, 'dmg', 0.03),
  sm('wallow', 'Stony Wallow', 1, -2.2, 0.9, 10, 'boar', 'meadow', { armor: 0.25 }, 'amulet', 1, 'gold', 0.04),
  sm('mouth', 'Burrow Mouth', 1, -0.8, 2.4, 18, 'wolf', 'meadow', {}, 'armor', 1, 'hp', 0.03),
  lm('cards', 'Cards & Packs', 1, 3.3, -0.3, 14, 'slime', 'meadow', {}, 'CARDS', { guard: 'The Dealer', opens: 'cards' }),
  sm('thicket', 'Boar Thicket', 1, 0.7, -2.4, 18, 'boar', 'meadow', { armor: 0.25 }, 'weapon', 1, 'pierce', 0.02),
  sm('nook', 'Spider Nook', 1, 1.6, 3.1, 18, 'spider', 'meadow', { swift: true }, 'shield', 1, 'armor', 0.05),
  lm('burrow', 'Mossy Burrow', 1, -0.2, 3.6, 27, 'boar', 'meadow', { armor: 0.25 }, 'MOSSY BURROW', { guard: 'Mossback', opens: 'burrow' }),
  nt('lodge', "Scout's Lodge", 1, -3.4, 0.2, 30, 'wolf', 'meadow', {}, 'weapon', 1, [['walk', 0.1]]),
  nt('gilded', 'Gilded Hollow', 1, 3.2, 1.2, 33, 'slime', 'meadow', { regen: 0.02 }, 'amulet', 1, [['spoils', 0.1]]),
  nt('battlefield', 'Old Battlefield', 1, -0.9, -2.9, 36, 'boar', 'meadow', { armor: 0.3 }, 'armor', 1, [['shield', 0.04]]),
  lm('brute', 'Meadow Brute', 1, 0, -4.3, 48, 'meadow-boss', 'meadow', {}, 'MEADOW BRUTE', { boss: 'meadow-boss' }),
  // ----- Bånd 2: to arme fra Meadow Brute (nord) til Elder Treant (syd) -----
  sm('spiderhollow', 'Spider Hollow', 2, 1.6, -5.3, 60, 'spider', 'forest', { swift: true }, 'shield', 1, 'armor', 0.06),
  sm('skeletonroad', 'Skeleton Road', 2, -1.6, -5.3, 60, 'crypt-skeleton', 'forest', { armor: 0.3 }, 'armor', 2, 'pierce', 0.03),
  lm('mine', 'The Deep Mine', 2, 3.5, -5.4, 66, 'golem', 'caves', { armor: 0.3 }, 'DEEP MINE', { guard: 'Mine Overseer', opens: 'mine' }),
  lm('crypt', 'Sunken Crypt', 2, -3.5, -5.4, 76, 'crypt-boss', 'forest', { armor: 0.3, regen: 0.01 }, 'SUNKEN CRYPT', { guard: 'Crypt Keeper', opens: 'crypt' }),
  sm('bearwoods', 'Bear Woods', 2, 4.3, -3.6, 85, 'bear', 'forest', {}, 'weapon', 2, 'dmg', 0.04),
  sm('ghoulmarsh', 'Ghoul Marsh', 2, -4.3, -3.6, 85, 'crypt-ghoul', 'forest', { regen: 0.02 }, 'amulet', 2, 'gold', 0.05),
  sm('thornglade', 'Thorn Glade', 2, 5.5, -2.2, 85, 'thorn-spriggan', 'forest', { regen: 0.03 }, 'amulet', 2, 'aspd', 0.025),
  nt('lode', "Miner's Lode", 2, 4.9, -5.8, 95, 'golem', 'caves', { armor: 0.4 }, 'armor', 2, [['ore', 0.06], ['mdmg', 0.06]]),
  sm('bearridge', 'Bear Ridge', 2, -5.5, -2.2, 85, 'bear', 'forest', {}, 'weapon', 2, 'xp', 0.04),
  sm('hornetnest', 'Hornet Nest', 2, 5.7, 0.2, 120, 'grove-hornet', 'forest', { swift: true }, 'shield', 2, 'crit', 0.01),
  sm('webcanyon', 'Web Canyon', 2, -5.7, 0.2, 120, 'spider', 'forest', { swift: true }, 'shield', 2, 'hp', 0.04),
  sm('treantstand', 'Treant Stand', 2, 5.1, 1.8, 120, 'treant', 'forest', { regen: 0.03 }, 'amulet', 2, 'rest', 0.01),
  nt('slayer', "Slayer's Rest", 2, 7.0, -1.5, 130, 'bear', 'forest', {}, 'weapon', 2, [['boss', 0.06]], 4),
  nt('cardsharp', "Card Sharp's Table", 2, -7.0, -1.5, 135, 'wolf', 'forest', {}, 'amulet', 2, [['pack', 0.15]]),
  lm('deck4', 'Deck Slot 4', 2, -6.8, 1.7, 140, 'forest-boss', 'forest', { regen: 0.01 }, 'DECK 4', { guard: 'Card Shark', opens: 'deck' }),
  lm('hero2', 'Hero 2', 2, 6.8, 1.7, 150, 'meadow-boss', 'forest', { swift: true }, 'HERO 2', { guard: 'Bandit Chief', opens: 'hero2' }),
  sm('boarbarrens', 'Boar Barrens', 2, -4.75, 3.3, 175, 'boar', 'forest', { armor: 0.35 }, 'armor', 2, 'dmg', 0.04),
  sm('oldgrowth', 'Old Growth', 2, 4.75, 3.3, 175, 'bear', 'forest', {}, 'armor', 2, 'hp', 0.04),
  nt('poacher', "Poacher's Cache", 2, 4.5, 5.4, 185, 'wolf', 'forest', { swift: true }, 'weapon', 2, [['ddrop', 0.04]]),
  nt('prospector', "Prospector's Vein", 2, -4.5, 5.4, 190, 'golem', 'caves', { armor: 0.4 }, 'armor', 2, [['pcrit', 0.05]]),
  sm('deepthicket', 'Deep Thicket', 2, 2.6, 5.6, 175, 'treant', 'forest', { regen: 0.03 }, 'weapon', 2, 'dmg', 0.04),
  sm('rotwood', 'Rotwood', 2, -2.6, 5.6, 175, 'treant', 'forest', { regen: 0.03 }, 'amulet', 2, 'keys', 0.06),
  lm('elder', 'Elder Treant', 2, 0, 7.0, 225, 'forest-boss', 'forest', {}, 'ELDER TREANT', { boss: 'forest-boss' }),
  // ----- Bånd 3: to arme fra Elder Treant (syd) til Cave Wyrm (nord) -----
  sm('batroost', 'Bat Roost', 3, 3.4, 8.3, 255, 'bat', 'caves', { swift: true }, 'shield', 2, 'armor', 0.08),
  sm('hornetfen', 'Hornet Fen', 3, -3.4, 8.3, 255, 'grove-hornet', 'forest', { swift: true }, 'shield', 2, 'aspd', 0.03),
  lm('grove', 'Hollow Grove', 3, 6.0, 9.0, 300, 'grove-boss', 'forest', { swift: true, regen: 0.01 }, 'HOLLOW GROVE', { guard: 'Grove Guardian', opens: 'grove' }),
  sm('golemquarry', 'Golem Quarry', 3, 6.4, 6.2, 255, 'golem', 'caves', { armor: 0.5 }, 'armor', 3, 'hp', 0.05),
  lm('slot2', 'Ability Slot 2', 3, -6.0, 9.0, 330, 'wraith', 'caves', { armor: 0.4 }, 'ABILITY 2', { guard: 'Spellbinder', opens: 'slot' }),
  sm('sprigganwilds', 'Spriggan Wilds', 3, -6.4, 6.2, 360, 'thorn-spriggan', 'forest', { regen: 0.03 }, 'amulet', 3, 'rest', 0.015),
  sm('emberflats', 'Ember Flats', 3, 8.5, 3.1, 360, 'ember-drake', 'caves', { armor: 0.3 }, 'weapon', 3, 'dmg', 0.05),
  sm('bonefields', 'Bone Fields', 3, -8.5, 3.1, 360, 'crypt-skeleton', 'caves', { armor: 0.4 }, 'armor', 3, 'gold', 0.06),
  nt('smith', "Smith's Ruin", 3, 10.7, 1.3, 470, 'golem', 'caves', { armor: 0.5 }, 'armor', 3, [['forgeOre', 0.05], ['forgeGold', 0.05]]),
  nt('arcane', 'Arcane Spire', 3, -10.7, 1.3, 480, 'wraith', 'caves', { swift: true, regen: 0.02 }, 'weapon', 3, [['ap', 0.06]]),
  sm('wraithhollow', 'Wraith Hollow', 3, 9.0, -0.9, 510, 'wraith', 'caves', { swift: true, regen: 0.03 }, 'weapon', 3, 'crit', 0.015),
  sm('golempass', 'Golem Pass', 3, -9.0, -0.9, 510, 'golem', 'caves', { armor: 0.5 }, 'weapon', 3, 'critDmg', 0.08),
  lm('deck5', 'Deck Slot 5', 3, 10.1, -3.7, 560, 'caves-boss', 'caves', { swift: true, enrage: true }, 'DECK 5', { guard: 'High Roller', opens: 'deck' }),
  sm('sentinelpass', 'Sentinel Pass', 3, 7.2, -5.7, 510, 'vault-sentinel', 'caves', { armor: 0.5 }, 'armor', 3, 'pierce', 0.03),
  sm('ghoulwarrens', 'Ghoul Warrens', 3, -7.2, -5.7, 700, 'crypt-ghoul', 'caves', { swift: true, regen: 0.02 }, 'amulet', 3, 'xp', 0.05),
  nt('keymaster', "Keymaster's Vault", 3, -6.5, -8.4, 690, 'vault-sentinel', 'caves', { armor: 0.4 }, 'shield', 3, [['keys', 0.1]]),
  nt('fasttrack', 'Fast Track', 3, 6.5, -8.4, 710, 'bat', 'caves', { swift: true }, 'shield', 3, [['fast', 2]]),
  sm('wyrmshadow', "Wyrm's Shadow", 3, 3.6, -8.9, 700, 'ember-drake', 'caves', { armor: 0.4 }, 'weapon', 3, 'dmg', 0.05),
  sm('blackchasm', 'Black Chasm', 3, -3.6, -8.9, 700, 'wraith', 'caves', { swift: true, regen: 0.03 }, 'shield', 3, 'hp', 0.05),
  lm('wyrm', 'Cave Wyrm', 3, 0, -10.6, 870, 'caves-boss', 'caves', {}, 'CAVE WYRM', { boss: 'caves-boss' }),
  // ----- Bånd 4: randen, fra Cave Wyrm ud til The Warden -----
  sm('vaultapproach', 'Vault Approach', 4, 1.9, -12.0, 900, 'ember-drake', 'caves', { armor: 0.5 }, 'weapon', 4, 'dmg', 0.06),
  sm('frozenhollow', 'Frozen Hollow', 4, -1.9, -12.0, 900, 'wraith', 'caves', { swift: true, regen: 0.03 }, 'armor', 4, 'hp', 0.06),
  lm('slot3', 'Ability Slot 3', 4, -4.0, -12.6, 930, 'wraith', 'caves', { regen: 0.01, enrage: true }, 'ABILITY 3', { guard: 'Archmage', opens: 'slot' }),
  lm('vault', "Wyrm's Vault", 4, 4.0, -12.6, 960, 'vault-boss', 'caves', { armor: 0.5, enrage: true }, "WYRM'S VAULT", { guard: 'Vault Guardian', opens: 'vault' }),
  sm('wardensgate', "Warden's Gate", 4, 0, -13.3, 980, 'golem', 'caves', { armor: 0.5, regen: 0.02 }, 'amulet', 4, 'pierce', 0.04),
  nt('executioner', "Executioner's Field", 4, 2.3, -14.2, 1000, 'vault-sentinel', 'caves', { armor: 0.5 }, 'weapon', 4, [['critDmg', 0.15]]),
  nt('hoard', "Warden's Hoard", 4, -2.3, -14.2, 1010, 'ember-drake', 'caves', { armor: 0.4, swift: true }, 'amulet', 4, [['pack', 0.15]]),
  sm('sentinelruins', 'Sentinel Ruins', 4, 4.6, -14.6, 1035, 'vault-sentinel', 'caves', { armor: 0.5, swift: true }, 'shield', 4, 'armor', 0.1),
  sm('ashenreach', 'Ashen Reach', 4, -4.6, -14.6, 1035, 'ember-drake', 'caves', { armor: 0.4 }, 'amulet', 4, 'aspd', 0.03),
  lm('warden', 'The Warden', 4, 0, -15.6, 1080, 'warden-1', 'caves', {}, 'THE WARDEN', { boss: 'warden-1' }),
];
/** Forbindelserne på kortet. En node kan angribes, når en af dens naboer er erobret. */
export const ATLAS_LINKS: readonly [string, string][] = [
  ['glade', 'brook'], ['glade', 'wolfrun'], ['glade', 'hollow'], ['glade', 'glen'],
  ['brook', 'sunny'], ['sunny', 'cards'], ['sunny', 'thicket'], ['wolfrun', 'thicket'], ['thicket', 'brute'],
  ['wolfrun', 'battlefield'], ['thicket', 'battlefield'], ['battlefield', 'wolfden'], ['glen', 'wolfden'], ['glen', 'wallow'],
  ['wolfden', 'lodge'], ['wallow', 'lodge'], ['wallow', 'mouth'], ['hollow', 'mouth'], ['hollow', 'bramble'],
  ['bramble', 'nook'], ['bramble', 'burrow'], ['mouth', 'burrow'], ['brook', 'gilded'], ['nook', 'gilded'],
  ['brute', 'spiderhollow'], ['brute', 'skeletonroad'],
  ['spiderhollow', 'mine'], ['spiderhollow', 'bearwoods'], ['mine', 'bearwoods'], ['mine', 'lode'], ['bearwoods', 'thornglade'],
  ['thornglade', 'slayer'], ['thornglade', 'hornetnest'], ['slayer', 'hornetnest'], ['hornetnest', 'treantstand'], ['treantstand', 'hero2'],
  ['treantstand', 'oldgrowth'], ['oldgrowth', 'poacher'], ['oldgrowth', 'deepthicket'], ['poacher', 'deepthicket'], ['deepthicket', 'elder'],
  ['skeletonroad', 'crypt'], ['skeletonroad', 'ghoulmarsh'], ['crypt', 'ghoulmarsh'], ['ghoulmarsh', 'bearridge'], ['bearridge', 'cardsharp'],
  ['bearridge', 'webcanyon'], ['cardsharp', 'webcanyon'], ['webcanyon', 'deck4'], ['webcanyon', 'boarbarrens'], ['boarbarrens', 'prospector'],
  ['boarbarrens', 'rotwood'], ['prospector', 'rotwood'], ['rotwood', 'elder'],
  ['elder', 'batroost'], ['elder', 'hornetfen'],
  ['batroost', 'grove'], ['batroost', 'golemquarry'], ['golemquarry', 'emberflats'], ['emberflats', 'smith'], ['emberflats', 'wraithhollow'],
  ['smith', 'wraithhollow'], ['wraithhollow', 'deck5'], ['wraithhollow', 'sentinelpass'], ['sentinelpass', 'fasttrack'], ['sentinelpass', 'wyrmshadow'],
  ['fasttrack', 'wyrmshadow'], ['wyrmshadow', 'wyrm'],
  ['hornetfen', 'slot2'], ['hornetfen', 'sprigganwilds'], ['sprigganwilds', 'bonefields'], ['bonefields', 'arcane'], ['bonefields', 'golempass'],
  ['arcane', 'golempass'], ['golempass', 'ghoulwarrens'], ['ghoulwarrens', 'keymaster'], ['ghoulwarrens', 'blackchasm'], ['keymaster', 'blackchasm'],
  ['blackchasm', 'wyrm'],
  ['wyrm', 'vaultapproach'], ['wyrm', 'frozenhollow'], ['vaultapproach', 'vault'], ['frozenhollow', 'slot3'], ['vaultapproach', 'wardensgate'],
  ['frozenhollow', 'wardensgate'], ['vaultapproach', 'executioner'], ['wardensgate', 'executioner'], ['frozenhollow', 'hoard'], ['wardensgate', 'hoard'],
  ['executioner', 'sentinelruins'], ['hoard', 'ashenreach'], ['wardensgate', 'warden'],
];
/** Hvor en Booster Pack kom fra: en Notables clear, et run i en Dungeon eller den første sejr på en Landmark-node ('small' bruges ikke siden version 92). */
export type PackSource = 'small' | 'notable' | 'dungeon' | 'landmark';
export const ATLAS = {
  /** Frontier bruges i klienten. Classic bevares til de oprindelige balancesimuleringer. */
  frontier: false,
  trailAt: 3,
  on: false,
  /** Startnoden, og møder på en lille node: ét mob, som erobres med ét kill og derefter kommer igen (ingen run). */
  start: 'glade',
  small: 1,
  /**
   * En lille node er et idle-spot (version 92): mobbens gear dropper med `drop` pr. kill, og dens Gold og XP ganges med `gold` og `xp`,
   * så de små noder er stedet, man farmer XP, Gold og gear. De giver hverken Keys eller Booster Packs. En erobring heler helten helt, så et niveau kan ryddes i ét stræk.
   */
  idle: { drop: 0.12, gold: 1.8, xp: 1.3 },
  /** En Notable er en gauntlet: så mange stigende mobs på ét liv har den i hver ring (indeks er ringens nummer). */
  gauntlet: [20, 10, 15, 20, 20],
  /**
   * Hero Level uden skill points (version 92): hvert level over 1 lægger så meget til heltens Damage og Health, ganget på levelMult.
   * Tallene svarer til det, en helt fik af sine points (Might, Vigor og lidt fart og crit), så styrkekurven er den samme uden tryk.
   */
  level: { dmg: 0.04, hp: 0.024 },
  /** Rute-køen: så mange noder kan en helt have i kø efter den, den står på. Efter et clear går helten selv videre til den næste. */
  queue: 3,
  /**
   * Rute-køens sikkerhedsline (version 85): falder en helt så mange gange i træk på en node, køen har ført den til, uden at sætte en ny Best,
   * går den selv tilbage til den node, den kom fra, og den del af køen, der lå bag den blokerede node, ryddes. Så spildes offline-tid ikke på en for hård node.
   */
  retreat: 5,
  /**
   * En Notables Clear Bonus: hvad dens Gold og chancen for en Key ganges med (RUNS.clear). Kun Notables, Dungeons og Landmarks giver Keys og Booster Packs.
   * `kill` er det, gauntletens mobs giver pr. kill i forhold til en almindelig mob: mindre Gold og XP og intet gear (gearet kommer fra milestones og Clear Bonus),
   * så de små noder er stedet for XP, Gold og gear, og Notables er stedet for Keys, Booster Packs og de store talenter.
   */
  notable: { gold: 1.25, key: 3, kill: { gold: 0.4, xp: 0.8, drop: 0 } },
  /**
   * Kurverne, nodernes power læses af: [minutter, power] for en lille node, en Notable og en Landmark-nodes vogter (uden egenskaber).
   * En node er lagt efter det tidspunkt, den skal kunne erobres (`at`), så balancen flyttes her og ikke på 71 noder.
   * Kurverne er målt med `npm run atlas -- 24 --pace --seeds=12`: det, en helt, der følger kortet, lige kan klare på tidspunktet (medianen af 12 seeds).
   */
  curve: {
    small: [[0, 0], [6, 3.22], [8, 3.54], [10, 4.14], [12, 4.33], [14, 4.93], [16, 5.6], [18, 6.65], [20, 6.78], [22, 6.93], [24, 7.12], [26, 7.3], [28, 7.48], [30, 7.71], [33, 7.97], [36, 8.11], [42, 8.31], [48, 8.49], [54, 8.65], [60, 8.72], [70, 8.82], [80, 8.98], [90, 9.06], [100, 9.51], [110, 9.53], [120, 9.67], [135, 10], [150, 10.28], [170, 12.05], [190, 12.84], [210, 13.12], [225, 13.26], [250, 13.39], [280, 14], [310, 14.2], [340, 14.55], [380, 15.15], [420, 16.12], [470, 16.21], [520, 16.42], [560, 16.5], [600, 16.64], [660, 16.7], [720, 17.1], [780, 17.22], [840, 17.36], [870, 17.39], [900, 17.42], [930, 17.6], [960, 17.72], [990, 17.93], [1020, 17.97], [1050, 18.06], [1080, 18.11], [1140, 18.2], [1200, 18.73], [1320, 19.49], [1440, 19.61]],
    notable: [[0, -1.19], [6, -0.19], [8, 0.3], [10, 0.7], [12, 0.84], [14, 1.3], [16, 2.66], [18, 3.77], [20, 4.03], [22, 4.14], [24, 4.35], [26, 4.49], [28, 4.61], [30, 5.03], [33, 5.15], [36, 5.29], [42, 5.54], [48, 5.78], [54, 5.86], [60, 5.88], [70, 5.92], [80, 5.98], [90, 6.1], [100, 6.59], [110, 6.77], [120, 6.81], [135, 7.2], [150, 7.38], [170, 9.27], [190, 10.09], [210, 10.57], [225, 10.69], [250, 10.79], [280, 11.27], [310, 11.43], [340, 11.68], [380, 12.31], [420, 13.34], [470, 13.55], [520, 13.79], [560, 13.87], [600, 14.11], [660, 14.17], [720, 14.67], [780, 14.89], [840, 15.03], [870, 15.06], [900, 15.09], [930, 15.27], [960, 15.35], [990, 15.58], [1020, 15.62], [1050, 15.71], [1080, 15.77], [1140, 15.89], [1200, 16.18], [1320, 17.15], [1440, 17.29]],
    landmark: [[0, 0.59], [6, 1.59], [8, 2.12], [10, 2.6], [12, 2.79], [14, 3.23], [16, 4.5], [18, 4.97], [20, 5.23], [22, 5.35], [24, 5.54], [26, 5.72], [28, 5.83], [30, 6.26], [33, 6.44], [36, 6.6], [42, 6.86], [48, 7.11], [54, 7.34], [60, 7.39], [70, 7.52], [80, 7.63], [90, 7.74], [100, 8.15], [110, 8.2], [120, 8.42], [135, 8.64], [150, 8.81], [170, 10.93], [190, 11.41], [210, 11.83], [225, 12], [250, 12.34], [280, 12.61], [310, 12.89], [340, 13.11], [380, 13.96], [420, 14.61], [470, 14.8], [520, 15.1], [560, 15.21], [600, 15.28], [660, 15.44], [720, 15.82], [780, 15.97], [840, 16.11], [870, 16.21], [900, 16.25], [930, 16.45], [960, 16.65], [990, 16.77], [1020, 16.81], [1050, 16.91], [1080, 16.98], [1140, 17.24], [1200, 17.82], [1320, 18.62], [1440, 18.87]],
  } as Record<AtlasSize, [number, number][]>,
  /**
   * Den enkelte nodes tillæg til kurven. En node med egenskaber (Armor, Swift, Regen, Enrage) er lagt, så en helt, der har fulgt kortet i nodernes rækkefølge,
   * lige kan klare den på dens tidspunkt. Mangler helten svaret på egenskaben (Pierce, Armor, tempo), er noden en mur. Målt med `npm run atlas -- --pace`.
   * Version 92: tallene er målt om (pace-kørsel med idle-noder, niveauer og gauntlets). De små noder i samme niveau deler tidspunkt og har derfor samme
   * styrke før egenskaber, og en Notable med en kort gauntlet (10 eller 15 mobs) står højere end kurven for 20. Muren ved Ring 2 fra version 89 ligger nu
   * i niveauernes tidspunkter (Ring 1's sidste niveau ved 18 min, Ring 2's første ved 60).
   */
  adj: {
    arcane: -1.13, ashenreach: -0.14, batroost: -0.44, battlefield: 0.52, blackchasm: -0.66, boarbarrens: -0.24, bonefields: -0.35, bramble: -0.33,
    brute: -0.14, burrow: -0.08, cardsharp: 0.51, crypt: -0.32, deck4: -0.16, deck5: -0.53, deepthicket: 0.33, elder: -0.16,
    emberflats: -0.12, executioner: -0.14, fasttrack: -0.76, frozenhollow: -0.72, ghoulmarsh: -0.08, ghoulwarrens: -0.62, gilded: 0.81, golempass: -0.78,
    golemquarry: -0.52, grove: -0.59, hero2: -0.66, hoard: -0.81, hornetfen: -0.44, hornetnest: -0.59, keymaster: 0.03, lode: 0.17,
    lodge: 0.83, mine: -0.12, nook: -1, poacher: -0.36, prospector: 0.1, rotwood: 0.33, sentinelpass: -0.78, sentinelruins: -0.84,
    skeletonroad: -0.42, slayer: 0.49, slot2: 0.1, slot3: 0.17, smith: -0.45, spiderhollow: -0.54, sprigganwilds: 0.01, thicket: -0.63,
    thornglade: -0.08, treantstand: 0.1, vault: 0.16, vaultapproach: -0.39, wallow: -0.33, warden: -0.81, wardensgate: -0.52, webcanyon: -0.59,
    wraithhollow: -0.91, wyrm: 0.06, wyrmshadow: -0.21,
  } as Record<string, number>,
  /**
   * Et tillæg til power for alle noder i en ring (indeks er ringens nummer). Version 89: da abilities kom til at åbne gennem de fire Dungeons,
   * mangler helten Execute og Rush indtil Wyrm's Vault, så Ring 3 og 4 er lettet en anelse for at holde The Warden på ca. 18 til 22 timer.
   * Version 92 (kurverne er målt om med idle-noder og gauntlets): −0,1 og −0,15 giver The Warden efter ca. 19,5 time på alle 12 seeds.
   * Uden lettelse nåede ét seed den ikke på 24 timer, og med −0,2 og −0,3 faldt den efter 16 t 45.
   */
  ring: [0, 0, 0, -0.1, -0.15],
  /**
   * Prisen for et trin: det Gold, spilleren tjener pr. minut på nodens tidspunkt (`rate`, [minutter, Gold pr. minut]), gange de minutter, trinnet koster
   * (trin 2, 3 og 4). De første trin er billige og det sidste dyrt, og en node fra tidligt i spillet er billig at fylde ud senere.
   */
  cost: {
    rate: [[0, 3], [6, 40], [10, 43], [14, 47], [20, 69], [30, 88], [40, 91], [60, 130], [90, 131], [120, 131], [180, 276], [240, 375], [300, 415], [360, 487], [480, 618], [600, 730], [720, 737], [840, 826], [960, 894], [1080, 984], [1260, 1153], [1440, 1400]] as [number, number][],
    minutes: { small: [5, 750, 4000], notable: [20, 900, 4000] } as Record<'small' | 'notable', number[]>,
    /** Den laveste pris pr. trin, uanset hvor tidligt noden ligger: ellers bliver de tidlige noders sidste trin gratis sent i spillet. */
    floor: { small: [0, 3000, 300000], notable: [0, 10000, 500000] } as Record<'small' | 'notable', number[]>,
  },
  /**
   * Booster Packs dropper: chancen pr. clear på en lille node og på en Notable og pr. sejr i en Dungeon. Den første sejr på en Landmark-node giver altid én.
   * `focused` er chancen for, at packen er en Focused Pack fra et tilfældigt åbent sæt (ellers Standard).
   */
  packs: { small: 0, notable: 0.012, dungeon: 0.04, focused: 0.25 } as Record<'small' | 'notable' | 'dungeon' | 'focused', number>,
  /** Scrolls, første gang en vogter falder (zonernes bosser og The Warden giver deres egne, LOOP2.scrolls.boss). */
  scrolls: 15,
  /** Fast Track lader højst et run starte denne andel inde (trin 4 af 10 og trin 8 af 20). */
  fast: 0.4,
  /**
   * Abilities åbner gennem de fire Dungeons (version 89, Jacobs ønske efter den første store playtest): når Landmark-noden, der åbner en Dungeon, er erobret,
   * kan Dungeonens abilities købes for Scrolls. Mossy Burrow (Ring 1) giver de tre første, og Sunken Crypt, Hollow Grove og Wyrm's Vault to hver.
   * En ability, der allerede er købt (et gem fra før), bliver, hvor den er.
   */
  abilities: { power: 'burrow', wind: 'burrow', flurry: 'burrow', bash: 'crypt', skin: 'crypt', lust: 'grove', plunder: 'grove', execute: 'vault', rush: 'vault' } as Record<AbilityId, ZdId>,
  /** Prisen i Scrolls for at låse en ability op, hvor den er en anden end AbilityDef.price: priserne stiger med ringene (10, 20 · 50, 80 · 100, 120 · 200, 200). Scrolls er knappe (ca. 900 til 1.700 på et døgn), så priserne er holdt lave. */
  abilityPrice: { lust: 100, plunder: 120, execute: 200, rush: 200 } as Partial<Record<AbilityId, number>>,
  /** Dungeons' power (første rum, sidste rum, boss) og Mine Bossernes, når Atlas er spillets model. */
  zd: { burrow: [5.73, 6.73, 7.23], crypt: [6.84, 7.84, 8.34], grove: [12.55, 13.55, 14.05], vault: [16.66, 17.66, 18.16] } as Partial<Record<ZdId, [number, number, number]>>,
  mine: [6.99, 14.5, 16.84],
};
/** Læser en kurve af punkter [x, y] ved x, med rette linjer imellem og flad uden for enderne. */
export function curveAt(points: readonly [number, number][], x: number): number {
  if (x <= points[0]![0]) return points[0]![1];
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i]!, [x0, y0] = points[i - 1]!;
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return points[points.length - 1]![1];
}
/** Møder på en node: 1 på en lille node (ét mob, ingen run), en Notables gauntlet følger ringen, og en Landmark er én kamp. */
export const nodeLen = (n: AtlasNode): number => ATLAS.frontier ? 1 : (n.size === 'small' ? ATLAS.small : n.size === 'notable' ? ATLAS.gauntlet[n.band] ?? RUNS.len : 1);
/** Om Hero Level giver sin faste bonus uden skill points (version 92: det følger Atlas). */
export const autoLevels = (): boolean => ATLAS.on;
/** Det, heltens level ganger dens Damage og Health med: levelMult, og uden skill points også den faste bonus pr. level. */
export const levelBonus = (level: number): { dmg: number; hp: number } => {
  const base = levelMult(level), n = level - 1, on = autoLevels();
  return { dmg: base * (on ? 1 + ATLAS.level.dmg * n : 1), hp: base * (on ? 1 + ATLAS.level.hp * n : 1) };
};
/** En nodes power: kurven for dens størrelse på nodens tidspunkt, plus nodens eget tillæg. */
export const atlasPower = (n: AtlasNode): number => curveAt(ATLAS.curve[n.size], n.at) + (n.adj ?? ATLAS.adj[n.id] ?? 0) + (ATLAS.ring[n.band] ?? 0);
/** Id'et på den vogter, en Landmark-node har (zonens boss, The Warden eller nodens egen vogter). */
export const atlasBossId = (n: AtlasNode): string => n.boss ?? 'guard:' + n.id;
