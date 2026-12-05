import Decimal from 'break_eternity.js';
import { ABILITIES, ATLAS, CARDS, CARD_LIST, CHEST, DEPTHS, HERO_NAMES, MAX_TIER, MINE_UPS, MOBS, ORES, PACKS, PERKS, RARITIES, KEYSTONES, RELICS, SHARDS, SHOP, SKILLS, SLOTS, ZDUNGEONS, type CardId, type GemId, type PackId, type KeystoneId, type MineUpId, type RelicId, type ZdId, type AbilityId, type BountyGoal, type PerkId, type RareKind, type ShardId, type ShopId, type SkillId, type SlotId } from './data';

// Hele spillets tilstand. Kernen kender ikke til DOM'en, så den kan køre i både browser og Node.
// Gold er Decimal, fordi den kan vokse sig stor. Kamptal er almindelige tal indtil videre.
// XP, guld og loot tæller med det samme. Der er ingen taske og ingen Collect.

/** Et item, fx "weapon:2" for Weapon T2. */
export type ItemKey = `${SlotId}:${number}`;
export const itemKey = (slot: SlotId, tier: number): ItemKey => `${slot}:${tier}`;
export function parseItem(key: ItemKey): { slot: SlotId; tier: number } {
  const [slot, tier] = key.split(':');
  return { slot: slot as SlotId, tier: Number(tier) };
}

export interface Enemy {
  /** Mob- eller boss-id. */
  id: string;
  hp: number;
  maxHp: number;
  /** Angrebsbjælken, 0 til 1. */
  atk: number;
  /** Sekunder, kampen har varet. Driver Enrage. */
  t: number;
  /** Antal slag, helten har ramt med i kampen. Det første slag er mountets Charge. */
  hits: number;
  /** Sat, når mobben er en Elite eller en Golden Mob (se RARE i data.ts). */
  rare?: RareKind;
  /** 20-mobs runs: mobbens level i runnet (1 til 10). Det ganger dens liv, Armor og skade (runHp og runDmg i data.ts). */
  lv?: number;
  /** Sekunder, fjenden står stille efter Shield Bash, og sekunder uden Regenerating efter Flurry (se ability.ts). */
  stun?: number;
  calm?: number;
}

/** Tælleværket for heltens abilities i kampen: slag siden sidste Power Strike, tid siden Flurry og Shield Bash, Second Winds cooldown og kampens længde til Bloodlust. */
export interface AbilityRun {
  hits: number;
  flurry: number;
  bash: number;
  /** Sekunder, til Second Wind er klar igen i zonerne, og om den er brugt i dette bossforsøg eller denne blok i dungeonen. */
  wind: number;
  windUsed: boolean;
  lust: number;
  /** Iron Skin: tid siden den sidst virkede, og sekunder, den virker endnu. */
  skin: number;
  skinOn: number;
}

export interface Fight {
  /** 'farm' kæmper mod heltens valgte mob, 'boss' er et bossforsøg, 'dungeon' er et forsøg i Endless Dungeon, og 'mine' er minen (Core Loop 2.0, se mining.ts). */
  mode: 'farm' | 'boss' | 'dungeon' | 'mine';
  /** Bossen i et bossforsøg. I minen: Mine Bossen, når helten er i gang med et forsøg mod den. */
  boss: string | null;
  /** Et forsøg mod en Mine Boss: årer tilbage i barrikaden, og bossens angrebsbjælke, mens helten hakker på dem. */
  wall?: number;
  foeAtk?: number;
  /** Det floor, helten står på i dungeonen. 0 uden for den. */
  floor: number;
  /** Rummet på floor'et (1 og op), kun i Floor-modellen (DUNGEON.floors i data.ts). */
  room?: number;
  /** Et run i en Zone Dungeon (mode er 'dungeon', og `room` er rummet): hvilken Dungeon. Se zonedungeon.ts. */
  delve?: ZdId | null;
  /** Keystones: Momentum Strike har givet et forspring til den næste kamp (andelen af angrebsbjælken), og Overkill Echo har skade til gode mod den næste fjende. */
  head?: number;
  echo?: number;
  /** Rush: andelen, den nuværende tur er forkortet med efter et drab (0 uden). */
  rush?: number;
  /** 20-mobs runs: trinnet i runnet (1 til 20) for den mob, helten står over for eller er på vej mod. 0 mellem to runs. */
  run?: number;
  /** Vanguard: skjoldet fra runnets start, som tager fjendens slag, før heltens liv gør. */
  shield?: number;
  phase: 'walk' | 'fight' | 'dead';
  /** Nedtælling for 'walk' og 'dead'. */
  timer: number;
  hp: number;
  /** Heltens angrebsbjælke, 0 til 1. */
  atk: number;
  enemy: Enemy | null;
  /** Et særligt møde, der venter for enden af turen (fx 'mount:stag', 'chest:chest' eller 'elite'). null er heltens mob. */
  next: string | null;
  /** Tælleværket for heltens abilities. Det findes først, når helten har en ability (se abilityRun i ability.ts). */
  ab?: AbilityRun;
}

/** Heltens skill points: hvor de står, og rækkefølgen, de er sat i (se skills.ts). */
export interface Build {
  /** Points pr. skill i denne ascension. */
  points: Record<SkillId, number>;
  /** Rækkefølgen, de er sat i siden sidste ascension. Længden er antallet af points, der er brugt. */
  order: SkillId[];
  /** Rækkefølgen fra forrige ascension, som Repeat last build følger. */
  last: SkillId[];
  /** Det, der er tilbage af `last` at sætte i denne ascension. */
  queue: SkillId[];
  /** Repeat last build: points sættes af sig selv i samme rækkefølge som sidst. */
  repeat: boolean;
}
export const emptyPoints = (): Record<SkillId, number> => Object.fromEntries(SKILLS.map(k => [k.id, 0])) as Record<SkillId, number>;
export const newBuild = (): Build => ({ points: emptyPoints(), order: [], last: [], queue: [], repeat: false });

export interface Hero {
  id: string;
  name: string;
  level: number;
  /** XP mod næste level. */
  xp: number;
  /** Hvor mange gange helten har ascendet. Giver XP og Damage og Health til helten selv, hæver dens loft for level og åbner dens skills (se ascension.ts). */
  ascensions: number;
  /** Al XP, helten har tjent, nogensinde. Kun en tæller (den styrede ascension til 23. nov. 2026). XP ved loftet tæller ikke med. */
  ascXp: number;
  build: Build;
  /** Stjerner pr. skill: én pr. ascension, sat af spilleren, og de nulstilles aldrig (se STAR i data.ts). */
  stars: Record<SkillId, number>;
  /** Det mount, helten rider (mount-id), eller null. Et mount har kun én rytter (se mount.ts). */
  mount: string | null;
  /** Heltens slots til abilities (se ability.ts). Kun de første er åbne: resten åbner ved bestemte ascensions. */
  abilities: (AbilityId | null)[];
  /** Heltens opsæt til Endless Dungeon: de samme slots med deres eget indhold, så helten ikke skal bygges om før hvert Floor. */
  dungeonAbilities: (AbilityId | null)[];
  /** Om dungeon-opsættet er heltens eget. Ellers følger det opsættet til zonerne, hver gang det ændres (se equipAbility i ability.ts). */
  ownDungeonSet: boolean;
  /** Mob-id, helten farmer. */
  target: string;
  /** Auto-Repeat som en stående ordre: helten går ind i denne Zone Dungeon, hver gang der er en Key. Stopper, hvis helten dør derinde. */
  auto: ZdId | null;
  /** Keystonen i heltens ene Keystone-slot, eller null. En Keystone har én helt ad gangen (se zonedungeon.ts). */
  keystone: KeystoneId | null;
  /** Dybden, helten er sendt i minen på (Core Loop 2.0, se mining.ts), eller 0, når den står i zonerne. */
  mine: number;
  /** Atlas, rute-køen: de noder (id), helten selv går videre til, efter den har klaret den, den står på (højst ATLAS.queue, se atlas.ts). */
  queue: string[];
  /**
   * Atlas, rute-køens sikkerhedsline: den node, køen har ført helten til (`node`), noden, den kom fra (`from`), hvor mange gange i træk den er faldet
   * dér uden en ny Best (`fails`), og det bedste trin ved sidste optælling (`best`). Null, når helten står, hvor spilleren selv har sendt den.
   */
  route: { node: string; from: string; fails: number; best: number } | null;
  fight: Fight;
}

export interface GearTrack {
  /** Højeste tier, man nogensinde har haft. Den gælder for alle helte og kan ikke gå tabt. */
  best: number;
  /** Antal pr. tier. Indeks 0 bruges ikke. */
  stash: number[];
}

export interface Lifetime {
  kills: number;
  deaths: number;
  drops: number;
  bossAttempts: number;
  /** Gold tjent i alt. Låser Gold-shoppen op. */
  gold: number;
  /** Kister fundet i alt (også dem, der ikke var plads til). Til 25. nov. 2026 var det kister åbnet i banen. Den første låser Treasure op i shoppen. */
  chests: number;
  /** Elites og Golden Mobs dræbt i alt. */
  elites: number;
  goldens: number;
  /** Det, de sjældne møder har givet: items fra Elites, Gold fra Golden Mobs og Gold fra kister. Til "While you were away". */
  eliteDrops: number;
  goldenGold: number;
  chestGold: number;
  /** Det højeste level, en helt har nået. Låser mekanikker op (fx ascension) og falder ikke igen ved en ascension. */
  maxLevel: number;
  /** Levels vundet i alt, på tværs af helte og ascensions. */
  levels: number;
}

/** En opgave på tavlen (se bounty.ts). Den gemmer sit mål og tællerens værdi, da den kom. Fremskridtet læses fra spillets egne tællere. */
export interface Bounty extends BountyGoal {
  base: number;
  /** Marks, den giver. */
  marks: number;
  /** Trinnets nummer, når opgaven hører til kæden i starten. */
  chain?: number;
}

/** Bounties. Marks og perks er permanente. */
export interface BountyState {
  /** Marks, der kan bruges på perks. */
  marks: number;
  /** Marks tjent i alt. */
  earned: number;
  /** Hvor mange af kædens trin der er hentet. */
  chain: number;
  /** Opgaver hentet i alt. */
  claimed: number;
  /** Én opgave pr. plads. null er en plads, der er låst eller venter på en ny opgave. */
  slots: (Bounty | null)[];
  /** Udskiftninger tilbage pr. plads. */
  swaps: number[];
  /** Level pr. perk. */
  perks: Record<PerkId, number>;
  /**
   * Spillerens tempo over den sidste halve times tid: kills og Gold pr. minut som et glidende gennemsnit.
   * Nye opgaver får deres størrelse herfra, så det ikke kan betale sig at stille helten et dårligt sted, lige før en ny opgave kommer.
   * `time`, `seenKills` og `seenGold` er den seneste måling.
   */
  pace: { kills: number; gold: number; time: number; seenKills: number; seenGold: number };
}

/** Tællere til mastery. De ligger for sig, så de kan overleve en prestige. */
export interface MasteryCounts {
  /** Kills pr. mob-id, talt for altid. */
  kills: Record<string, number>;
  /** Hvor mange gange hver boss er slået. */
  bosses: Record<string, number>;
  merges: number;
  ascensions: number;
  /** Mastery er åbnet og bliver ved med at være det, også hvis dens floor flytter (et gem fra før 25. nov. 2026, hvor den lå på floor 10). */
  open: boolean;
}

/** Endless Dungeon (se dungeon.ts). Rekorden er fælles for kontoen og åbner spillets systemer. */
export interface DungeonState {
  /** Det højeste Floor, der er klaret. */
  record: number;
  /** Åbningen er set: et nyt spil starter i dungeonen, og helten lander på sin mob, når den er død første gang. */
  seen: boolean;
  /** Forsøg i alt. */
  attempts: number;
  /** Det Floor, det seneste forsøg nåede (det sidste, der blev klaret). */
  last: number;
  /** Det bedste rum, der er klaret på det næste Floor ("best 7/10"). Nulstilles, når Floor'et falder. */
  best: number;
  /** Enkelt-bosser: andelen af bossens liv, der var tilbage ved det bedste forsøg på det næste Floor (1, når det ikke er prøvet). */
  bossLeft: number;
}

/** Abilities (se ability.ts): Scrolls og level pr. ability er fælles for kontoen og permanente. Level 0 er en ability, der ikke er låst op. */
export interface AbilityState {
  scrolls: number;
  /** Scrolls tjent i alt, og hvor de kom fra. */
  earned: number;
  from: { chest: number; elite: number; guard: number; boss: number; dungeon: number; zone: number };
  level: Record<AbilityId, number>;
  /** Hvor mange gange der er købt et level (eller en ability) for Scrolls. */
  bought: number;
}
export const newAbilities = (): AbilityState => ({
  scrolls: 0, earned: 0, from: { chest: 0, elite: 0, guard: 0, boss: 0, dungeon: 0, zone: 0 },
  level: Object.fromEntries(ABILITIES.map(a => [a.id, 0])) as Record<AbilityId, number>,
  bought: 0,
});

/**
 * Kister og Shards (se chest.ts). Alt er fælles for kontoen og permanent.
 * En kiste får sin rarity, når den findes, og ligger på lageret, til spilleren åbner den.
 */
export interface ChestState {
  /** Sekunder, til den næste kiste dukker op i banen. Under 0 venter den på en helt i en zone. */
  timer: number;
  /** Chest Level og Chest XP mod det næste. */
  level: number;
  xp: number;
  /** Kister på lageret pr. rarity (Normal til Mythic). */
  stock: number[];
  /** Shards, der kan bruges, og hvor mange der er fundet i alt. En Shard, der aldrig er fundet, vises som en silhuet. */
  shards: Record<ShardId, number>;
  found: Record<ShardId, number>;
  /** De Shards, der sidder i kistens slots. Hver rarity husker sine egne. */
  load: (ShardId | null)[][];
  /** Tællere: kister fundet pr. rarity, åbnet i alt, og hvor mange der ikke var plads til. */
  gotBy: number[];
  opened: number;
  over: number;
  /** Helten (id), Gear Shards og Hero XP Shards følger: droppet fra dens mob, og XP til den. */
  hero: string;
}
export const newChests = (): ChestState => ({
  timer: CHEST.first, level: 1, xp: 0,
  stock: RARITIES.map(() => 0),
  shards: Object.fromEntries(SHARDS.map(d => [d.id, 0])) as Record<ShardId, number>,
  found: Object.fromEntries(SHARDS.map(d => [d.id, 0])) as Record<ShardId, number>,
  load: RARITIES.map(() => CHEST.slots.map(() => null)),
  gotBy: RARITIES.map(() => 0), opened: 0, over: 0,
  hero: 'hero-1',
});

/** Zone Dungeons (se zonedungeon.ts): Keys, sejre pr. Dungeon, Relics' level (0 er ikke fundet) og de Keystones, der er fundet. */
export interface ZdState {
  keys: number;
  /** Keys fundet og brugt i alt, runs vundet og tabt, og de Scrolls, runs har givet. */
  found: number; used: number; won: number; lost: number; scrolls: number;
  wins: Record<ZdId, number>;
  relics: Record<RelicId, number>;
  keystones: Record<KeystoneId, boolean>;
  /** Core Loop 2.0: det bedste roll (kvalitet 0 til 1) for hver Relic og Keystone, der er fundet. Et lavere roll bliver til Scrolls. */
  roll: Partial<Record<RelicId | KeystoneId, number>>;
  /** Core Loop 2.0: spillets tid (sekunder), hvor en Dungeon med en pause kan køres igen (intro-dungeonen efter en sejr). */
  cool: Partial<Record<ZdId, number>>;
}
export const newZd = (): ZdState => ({
  keys: 0, found: 0, used: 0, won: 0, lost: 0, scrolls: 0, roll: {}, cool: {},
  wins: Object.fromEntries(ZDUNGEONS.map(d => [d.id, 0])) as Record<ZdId, number>,
  relics: Object.fromEntries(RELICS.map(r => [r.id, 0])) as Record<RelicId, number>,
  keystones: Object.fromEntries(KEYSTONES.map(k => [k.id, false])) as Record<KeystoneId, boolean>,
});

/** En Gem fra minen: slags, tier (1 Copper, 2 Iron, 3 Deepstone) og kvaliteten af dens roll (0 til 1). */
export interface Gem { id: GemId; tier: number; q: number }
/** Mining (Core Loop 2.0, se mining.ts og forge.ts). Alt er fælles for kontoen: ingen helt har sin egen Mining XP. */
export interface MineState {
  /** Mining er åben (første sejr i intro-dungeonen), og den dybeste dybde, der er åben. */
  open: boolean;
  depth: number;
  /** Ore på lager og minet i alt, pr. slags (Copper, Iron, Deepstone), og decimalerne, der ikke er udbetalt endnu. */
  ores: number[];
  mined: number[];
  carry: number[];
  /** Årer minet pr. dybde. Driver Mine Bossernes krav. */
  veins: number[];
  /** Level pr. opgradering (Ore og Gold) og Forge Level pr. gear-slot. */
  up: Record<MineUpId, number>;
  forge: Record<SlotId, number>;
  /** Den bedste Gem af hver slags, og hvilken slags der sidder i hvert slots Socket. */
  gems: Partial<Record<GemId, Gem>>;
  sockets: Record<SlotId, GemId | null>;
  /** Tællere: Gems fundet og omsat til Ore, Rich Veins og Geodes, og forsøg mod Mine Bosser. */
  found: { gems: number; salvaged: number; rich: number; geodes: number };
  attempts: number;
}
export const newMine = (): MineState => ({
  open: false, depth: 1,
  ores: ORES.map(() => 0), mined: ORES.map(() => 0), carry: ORES.map(() => 0),
  veins: DEPTHS.map(() => 0),
  up: Object.fromEntries(MINE_UPS.map(d => [d.id, 0])) as Record<MineUpId, number>,
  forge: Object.fromEntries(SLOTS.map(d => [d.id, 0])) as Record<SlotId, number>,
  gems: {},
  sockets: Object.fromEntries(SLOTS.map(d => [d.id, null])) as Record<SlotId, GemId | null>,
  found: { gems: 0, salvaged: 0, rich: 0, geodes: 0 },
  attempts: 0,
});

/** 20-mobs runs (se RUNS i data.ts): det bedste trin, hver mob er nået til i ét run, og hvor mange gange den er klaret 20/20. */
export interface RunState {
  best: Record<string, number>;
  clears: Record<string, number>;
  /** Runs klaret 20/20 i alt. */
  total: number;
}

/**
 * Cards & Booster Packs (se cards.ts og CARDS i data.ts). Alt er fælles for kontoen.
 * Et kort, der er trukket første gang, står på Lv 1. Flere kopier samles på kortet, til spilleren selv opgraderer det.
 */
export interface CardState {
  /** Kortets level (0 er ikke fundet), de kopier, der ligger på kortet mod det næste level, og hvor mange kopier der er trukket i alt. */
  level: Record<CardId, number>;
  copies: Record<CardId, number>;
  got: Record<CardId, number>;
  /** Packs købt pr. slags. Prisen vokser pr. slags. */
  packs: Record<PackId, number>;
  /** Packs i træk, der kun gav Commons (til pity på Rare og op). */
  dry: number;
  /** De gemte decks og det, der er valgt. Et deck har plads til alle slots, også dem, der ikke er åbne endnu. */
  presets: (CardId | null)[][];
  preset: number;
  /** Tæller op, hver gang noget ændres, så de samlede effekter kun regnes om, når det er nødvendigt. */
  rev: number;
  /** Atlas: packs på lager pr. slags (de dropper og åbnes af spilleren selv), og hvor mange der er fundet i alt. */
  stock: Record<PackId, number>;
  found: number;
}
/** Atlas (se atlas.ts og ATLAS i data.ts): nodernes trin (0 er ikke erobret, 1 er erobret, og resten er købt for Gold) og det Gold, der er brugt på dem. */
export interface AtlasState {
  rank: Record<string, number>;
  spent: number;
  /** Tæller op, hver gang noget ændres, så talenternes samlede effekter kun regnes om, når det er nødvendigt. */
  rev: number;
  /** De seneste gange, en helt gik tilbage fra en for hård node i sin rute-kø (se routeFail i atlas.ts). `cut` er de noder, der røg ud af køen. Gemmes ikke. */
  retreats: { hero: string; node: string; to: string; cut: number }[];
}
export const newAtlas = (): AtlasState => ({ rank: {}, spent: 0, rev: 0, retreats: [] });
let cardRev = 0;
/** Et nyt nummer til CardState.rev. Numrene er fælles for alle tilstande, så en kopi eller et indlæst gem aldrig kan ligne en ældre udgave af de samme kort. */
export const nextCardRev = (): number => ++cardRev;
export const newCards = (): CardState => ({
  level: Object.fromEntries(CARD_LIST.map(c => [c.id, 0])) as Record<CardId, number>,
  copies: Object.fromEntries(CARD_LIST.map(c => [c.id, 0])) as Record<CardId, number>,
  got: Object.fromEntries(CARD_LIST.map(c => [c.id, 0])) as Record<CardId, number>,
  packs: Object.fromEntries(PACKS.map(p => [p, 0])) as Record<PackId, number>,
  dry: 0,
  presets: Array.from({ length: CARDS.deck.presets }, () => new Array<CardId | null>(CARDS.deck.base + CARDS.deck.bosses.length).fill(null)),
  preset: 0,
  rev: 0,
  stock: Object.fromEntries(PACKS.map(p => [p, 0])) as Record<PackId, number>,
  found: 0,
});

export interface GameState {
  version: 1;
  /** Simuleret tid i sekunder. */
  time: number;
  /** RNG-seed. Fremskrives af rand(). */
  seed: number;
  gold: Decimal;
  heroes: Hero[];
  gear: Record<SlotId, GearTrack>;
  /** Kills pr. mob-id. Driver bossernes indgangskrav. */
  kills: Record<string, number>;
  /** Klarede bosser og wardens (id → true). */
  defeated: Record<string, true>;
  /** Mobs, der er åbne uden om deres kill-krav (id → true): alt i de åbne zoner i et gem fra før kravene kom (se mobOpen i zones.ts). */
  mobsOpen: Record<string, true>;
  /** Levels pr. upgrade i Gold-shoppen. Nulstilles ved prestige. */
  shop: Record<ShopId, number>;
  /** Level pr. mount-id. 0 eller ingenting betyder, at det ikke er fundet. Mounts er permanente og fælles: man ejer dem, og én helt rider hvert (Hero.mount). */
  mounts: Record<string, number>;
  mastery: MasteryCounts;
  bounties: BountyState;
  abilities: AbilityState;
  chests: ChestState;
  dungeon: DungeonState;
  zd: ZdState;
  mine: MineState;
  runs: RunState;
  cards: CardState;
  atlas: AtlasState;
  lifetime: Lifetime;
}

export function newHero(id: string, name: string, target = ATLAS.on ? ATLAS.start : MOBS[0]!.id): Hero {
  return {
    id, name,
    level: 1, xp: 0,
    ascensions: 0, ascXp: 0,
    build: newBuild(),
    stars: emptyPoints(),
    mount: null,
    abilities: [null, null, null],
    dungeonAbilities: [null, null, null],
    ownDungeonSet: false,
    target,
    auto: null,
    keystone: null,
    mine: 0,
    queue: [],
    route: null,
    // hp sættes til max-liv ved første tick.
    fight: { mode: 'farm', boss: null, floor: 0, phase: 'walk', timer: 0, hp: Infinity, atk: 0, enemy: null, next: null },
  };
}

/** En tom tavle. Den har plads til den fjerde plads fra start, så listerne aldrig skal vokse. */
export function newBounties(): BountyState {
  return {
    marks: 0, earned: 0, chain: 0, claimed: 0,
    slots: [null, null, null, null],
    swaps: [1, 1, 1, 1],
    perks: Object.fromEntries(PERKS.map(p => [p.id, 0])) as Record<PerkId, number>,
    pace: { kills: 0, gold: 0, time: 0, seenKills: 0, seenGold: 0 },
  };
}

export function newGame(seed = 1): GameState {
  const gear = {} as Record<SlotId, GearTrack>;
  for (const s of SLOTS) gear[s.id] = { best: 0, stash: new Array<number>(MAX_TIER + 1).fill(0) };
  return {
    version: 1,
    time: 0,
    seed,
    gold: new Decimal(0),
    heroes: [newHero('hero-1', HERO_NAMES[0]!)],
    gear,
    kills: Object.fromEntries(MOBS.map(m => [m.id, 0])),
    defeated: {},
    mobsOpen: {},
    shop: Object.fromEntries(SHOP.map(d => [d.id, 0])) as Record<ShopId, number>,
    mounts: {},
    mastery: { kills: {}, bosses: {}, merges: 0, ascensions: 0, open: false },
    bounties: newBounties(),
    abilities: newAbilities(),
    chests: newChests(),
    // Kernen starter et nyt spil på heltens mob. UI'et sender helten ind i dungeonen, når åbningen ikke er set (se dungeon.ts).
    dungeon: { record: 0, seen: false, attempts: 0, last: 0, best: 0, bossLeft: 1 },
    zd: newZd(),
    mine: newMine(),
    runs: { best: {}, clears: {}, total: 0 },
    cards: newCards(),
    atlas: newAtlas(),
    lifetime: { kills: 0, deaths: 0, drops: 0, bossAttempts: 0, gold: 0, chests: 0, elites: 0, goldens: 0, eliteDrops: 0, goldenGold: 0, chestGold: 0, maxLevel: 1, levels: 0 },
  };
}
