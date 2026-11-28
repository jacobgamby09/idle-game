import Decimal from 'break_eternity.js';
import { bossScrolls, fillSlots, guardScrolls, syncAbilities } from './ability';
import { ABILITIES, ABILITY, BOSSES, BOUNTY_CHAIN, CHEST, DUNGEON, KEYSTONES, MAX_TIER, RELICS, ZD, ZDUNGEONS, type KeystoneId, type ZdId, MOBS, MOUNTS, OLD_UNLOCK_FLOORS, PERKS, RARITIES, SHARDS, SHOP, SKILLS, SLOTS, STAR_MAX, ZONES, levelCap, xpToNext, type AbilityId, type BountyKind, type PerkId, type ShardId, type ShopId, type SkillId, type SlotId } from './data';
import { floorFromOld, rewardChests, syncRecruits } from './dungeon';
import { seatMounts, wardenMount } from './mount';
import { addPoint } from './skills';
import { newBounties, newGame, newHero, newZd, type Bounty, type BountyState, type GameState, type GearTrack, type Hero } from './state';
import { mobOpen } from './zones';

// Gemning. Kernen laver tilstanden om til almindelig JSON og tilbage igen. Hvor den gemmes (fx localStorage), er UI'ets sag.
// Indlæsning stoler ikke på filen: alt, der mangler eller ser forkert ud, får værdien fra et nyt spil,
// så et gammelt gem stadig kan læses, når spillet får nye felter.
// Kampen gemmes ikke. Helten starter på vej mod sin mob med fuldt liv, og et bossforsøg eller et forsøg i dungeonen i gang er afbrudt (det er gratis at prøve igen).

/** Hæves, når formatet ændres på en måde, der kræver en omskrivning i `migrate`. */
export const SAVE_VERSION = 14;

export interface SavedHero {
  id: string;
  name: string;
  level: number;
  xp: number;
  target: string;
  ascensions: number;
  /** Al XP, helten har tjent, nogensinde. */
  ascXp?: number;
  /** Det mount, helten rider. */
  mount?: string | null;
  /** Stjerner pr. skill. */
  stars?: Record<string, number>;
  /** Det, der sidder i heltens slots til abilities. */
  abilities?: (string | null)[];
  /** Heltens opsæt til dungeonen (fra version 13). */
  dungeonAbilities?: (string | null)[];
  auto?: string | null;
  keystone?: string | null;
  ownDungeonSet?: boolean;
  /** Heltens skill points som rækkefølgen, de er sat i. Tallene pr. skill regnes ud fra den ved indlæsning. */
  build: { order: string[]; last: string[]; queue: string[]; repeat: boolean };
}

export interface SaveFile {
  v: number;
  /** Tidspunktet (ms siden 1970), tilstanden er regnet frem til. Tiden derfra til nu er offline-tid. */
  at: number;
  state: {
    time: number;
    seed: number;
    /** Decimal som tekst. */
    gold: string;
    heroes: SavedHero[];
    gear: Record<string, { best: number; stash: number[] }>;
    kills: Record<string, number>;
    defeated: string[];
    /** Mobs, der er åbne uden om deres kill-krav. */
    mobsOpen?: string[];
    shop?: Record<string, number>;
    mounts?: Record<string, number>;
    mastery: { kills: Record<string, number>; bosses: Record<string, number>; merges: number; ascensions: number; open?: boolean };
    bounties?: { marks: number; earned: number; chain: number; claimed: number; slots: (Bounty | null)[]; swaps: number[]; perks: Record<string, number>; pace?: BountyState['pace'] };
    abilities?: { scrolls: number; earned: number; from: Record<string, number>; level: Record<string, number>; bought: number };
    /** Kister og Shards (se ChestState i state.ts). */
    chests?: {
      timer: number; level: number; xp: number; stock: number[]; shards: Record<string, number>; found: Record<string, number>;
      load: (string | null)[][]; gotBy: number[]; opened: number; over: number; hero: string;
    };
    dungeon?: { record: number; seen: boolean; attempts: number; last: number; best?: number; bossLeft?: number };
    zd?: { keys: number; found: number; used: number; won: number; lost: number; scrolls: number; wins: Record<string, number>; relics: Record<string, number>; keystones: Record<string, boolean> };
    lifetime: {
      kills: number; deaths: number; drops: number; bossAttempts: number; gold?: number; chests?: number; elites?: number; goldens?: number;
      eliteDrops?: number; goldenGold?: number; chestGold?: number; maxLevel: number; levels?: number;
    };
  };
  /** UI'ets NEW-mærker (skærme, der er låst op og ikke åbnet endnu). Kernen sender dem bare videre. */
  fresh?: string[];
}

/** Tilstanden som almindelig JSON. `at` er tidspunktet, den er regnet frem til. */
export function toSave(s: GameState, at: number, fresh: string[] = []): SaveFile {
  return {
    v: SAVE_VERSION,
    at,
    state: {
      time: s.time,
      seed: s.seed,
      gold: s.gold.toString(),
      heroes: s.heroes.map(h => ({
        id: h.id, name: h.name, level: h.level, xp: h.xp, target: h.target,
        ascensions: h.ascensions, ascXp: h.ascXp, mount: h.mount, stars: { ...h.stars }, abilities: [...h.abilities], dungeonAbilities: [...h.dungeonAbilities], ownDungeonSet: h.ownDungeonSet, auto: h.auto, keystone: h.keystone,
        build: { order: [...h.build.order], last: [...h.build.last], queue: [...h.build.queue], repeat: h.build.repeat },
      })),
      gear: Object.fromEntries(SLOTS.map(sl => [sl.id, { best: s.gear[sl.id].best, stash: [...s.gear[sl.id].stash] }])),
      kills: { ...s.kills },
      defeated: Object.keys(s.defeated),
      mobsOpen: Object.keys(s.mobsOpen),
      shop: { ...s.shop },
      mounts: { ...s.mounts },
      mastery: { kills: { ...s.mastery.kills }, bosses: { ...s.mastery.bosses }, merges: s.mastery.merges, ascensions: s.mastery.ascensions, open: s.mastery.open },
      bounties: {
        marks: s.bounties.marks, earned: s.bounties.earned, chain: s.bounties.chain, claimed: s.bounties.claimed,
        slots: s.bounties.slots.map(b => (b ? { ...b } : null)), swaps: [...s.bounties.swaps], perks: { ...s.bounties.perks }, pace: { ...s.bounties.pace },
      },
      abilities: { scrolls: s.abilities.scrolls, earned: s.abilities.earned, from: { ...s.abilities.from }, level: { ...s.abilities.level }, bought: s.abilities.bought },
      chests: {
        timer: s.chests.timer, level: s.chests.level, xp: s.chests.xp, stock: [...s.chests.stock], shards: { ...s.chests.shards }, found: { ...s.chests.found },
        load: s.chests.load.map(l => [...l]), gotBy: [...s.chests.gotBy], opened: s.chests.opened, over: s.chests.over, hero: s.chests.hero,
      },
      dungeon: { ...s.dungeon },
      zd: { ...s.zd, wins: { ...s.zd.wins }, relics: { ...s.zd.relics }, keystones: { ...s.zd.keystones } },
      lifetime: { ...s.lifetime },
    },
    fresh,
  };
}

/**
 * En selvstændig kopi af tilstanden, også kampen. UI'et regner offline-tid på en kopi,
 * fordi dens egen tilstand er reaktiv og derfor langsom at fremskrive hundredtusinder af skridt.
 */
export function cloneState(s: GameState): GameState {
  const copy = fromSave(toSave(s, 0))!.state;
  copy.heroes.forEach((h, i) => {
    const f = s.heroes[i]!.fight;
    h.target = s.heroes[i]!.target;
    h.fight = { ...f, enemy: f.enemy ? { ...f.enemy } : null };
    if (f.ab) h.fight.ab = { ...f.ab };
  });
  return copy;
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Et endeligt tal på mindst `min`, ellers `fallback`. */
const num = (v: unknown, fallback: number, min = 0): number => (typeof v === 'number' && Number.isFinite(v) && v >= min ? v : fallback);
const int = (v: unknown, fallback: number, min = 0): number => Math.floor(num(v, fallback, min));
const str = (v: unknown, fallback: string): string => (typeof v === 'string' && v ? v : fallback);
/** Tællere pr. id. Alt, der ikke er et tal på mindst 0, springes over. */
function counts(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (isObj(v)) for (const [k, n] of Object.entries(v)) if (typeof n === 'number' && Number.isFinite(n) && n >= 0) out[k] = Math.floor(n);
  return out;
}

/** Hvad trinene i Recruit kostede i alt i version 1, hvor den var fem trin (10, 20, 30, 40 og 50 Marks). */
const RECRUIT_STEPS = [0, 10, 30, 60, 100, 150];
/** Hvad Recruit kostede i version 2, hvor den var ét køb. */
const RECRUIT_PRICE = 150;

/** De gamle krav til systemerne i version 6 og ældre: Gold tjent, kills, hentede bounties og heltens level. */
const OLD_UNLOCK = { shopGold: 25, bountyKills: 10, ascensionLevel: 14, recruitAt: 50 };
/** Mastery lå på floor 10 til og med version 9. Stride havde 10 trin og Recovery 8 (fra 10 sekunder), og de første fire af Recoverys er nu en del af grundtallet. */
const OLD_MASTERY_FLOOR = 10;
const OLD_RECOVERY_FREE = 4;
/** De upgrades i shoppen, der fik halvt så mange trin 25. nov. 2026. */
const HALVED = ['rest', 'bounty', 'sharpen', 'toughen', 'scout', 'haul', 'tracker'];

/** Kurven i version 6 og 7: ascension level n kostede base × growth^(n − 1) XP. `toNew` regner de gamle levels om til de nye ascensions. */
const OLD_CURVE = { base: 776, growth: 1.5, toNew: 9 / 19 };
/** Hvor mange af de gamle ascension levels `xp` rakte til. */
function oldAscensionEarned(xp: number): number {
  let n = 0;
  for (let sum = OLD_CURVE.base; sum <= xp && n < 200; sum += OLD_CURVE.base * OLD_CURVE.growth ** n) n++;
  return n;
}

/** Kravet til en ascension i version 4 og 5: Lv 14 første gang og 5 levels mere for hver. */
const OLD_ASCEND = { first: 14, step: 5 };
/** Den XP, det koster at gå fra level 1 til `level`. */
function xpToLevel(level: number): number {
  let xp = 0;
  for (let l = 1; l < level; l++) xp += xpToNext(l);
  return xp;
}

/**
 * Skriver et gem fra en ældre version om til den nuværende.
 * Hero 2 var en perk (Recruit) i version 1 og 2 og er nu belønningen for et antal hentede bounties,
 * så de Marks, der er brugt på den, betales tilbage.
 */
function migrate(file: Obj): Obj {
  const b = isObj(file.state) && isObj(file.state.bounties) ? file.state.bounties : null;
  const perks = b && isObj(b.perks) ? b.perks : null;
  const refund = (marks: number) => { if (b) b.marks = int(b.marks, 0) + marks; };
  if (file.v === 1) {
    if (perks) refund(RECRUIT_STEPS[Math.min(RECRUIT_STEPS.length - 1, int(perks.recruit, 0))] ?? 0);
    if (perks) delete perks.recruit;
    file.v = 2;
  }
  if (file.v === 2) {
    if (perks && int(perks.recruit, 0) > 0) refund(RECRUIT_PRICE);
    file.v = 3;
  }
  if (file.v === 3) {
    // Essence og traits er afløst af skill points og en fælles ascension. Heltenes ascensions lægges sammen, men højst så mange,
    // som det højeste level, der er nået, svarer til med det nye krav. Points er frie og skal sættes forfra.
    const st = isObj(file.state) ? file.state : null;
    let count = 0, top = st && isObj(st.lifetime) ? int(st.lifetime.maxLevel, 1, 1) : 1;
    for (const h of st && Array.isArray(st.heroes) ? st.heroes.filter(isObj) : []) {
      const n = isObj(h.ascension) ? int(h.ascension.count, 0) : 0;
      count += n;
      top = Math.max(top, int(h.level, 1, 1));
      h.ascensions = n;
      delete h.ascension;
    }
    const met = Math.max(0, Math.floor((top - OLD_ASCEND.first) / OLD_ASCEND.step) + 1);
    if (st) st.ascension = Math.min(count, met);
    file.v = 4;
  }
  if (file.v === 4) {
    // Ascension er heltens egen igen. Den fælles ascension gik til helten (der var kun én helt i version 4).
    const st = isObj(file.state) ? file.state : null;
    const shared = st ? int(st.ascension, 0) : 0;
    const heroes = st && Array.isArray(st.heroes) ? st.heroes.filter(isObj) : [];
    for (const h of heroes) h.ascensions = heroes.length === 1 ? shared : Math.min(int(h.ascensions, 0), shared);
    if (st) delete st.ascension;
    file.v = 5;
  }
  if (file.v === 5) {
    // Ascension level optjenes nu løbende af al XP, helten tjener. Et gammelt gem får den XP, helten mindst har tjent:
    // det, hver af dens ascensions krævede, og det, den har nu. Dens ascensions bliver stående som indløste levels, og resten venter på Ascend.
    const st = isObj(file.state) ? file.state : null;
    for (const h of st && Array.isArray(st.heroes) ? st.heroes.filter(isObj) : []) {
      let xp = xpToLevel(int(h.level, 1, 1)) + num(h.xp, 0);
      for (let a = 0, n = int(h.ascensions, 0); a < n; a++) xp += xpToLevel(OLD_ASCEND.first + OLD_ASCEND.step * a);
      h.ascXp = xp;
    }
    file.v = 6;
  }
  if (file.v === 6) {
    // Systemerne åbnes nu af floors i Endless Dungeon. Et gammelt gem får den rekord, der svarer til det, det allerede har åbnet,
    // så intet lukker igen: Shop, Bounties, Mastery, Ascension og Hero 2. Åbningen i dungeonen er for nye spil og springes over.
    const st = isObj(file.state) ? file.state : null;
    if (st) {
      const l = isObj(st.lifetime) ? st.lifetime : {}, b = isObj(st.bounties) ? st.bounties : {};
      const heroes = Array.isArray(st.heroes) ? st.heroes.filter(isObj) : [];
      const shop = isObj(st.shop) ? Object.values(st.shop).some(n => typeof n === 'number' && n > 0) : false;
      let record = 0;
      // Floors er dem fra den gamle model med 100 enkeltkampe: version 13 regner rekorden om til Floors.
      const unlockFloor = (id: 'shop' | 'bounties' | 'ascension' | 'hero'): number => OLD_UNLOCK_FLOORS[id];
      if (shop || num(l.gold, 0) >= OLD_UNLOCK.shopGold) record = unlockFloor('shop');
      if (int(l.kills, 0) >= OLD_UNLOCK.bountyKills || int(b.claimed, 0) > 0) record = unlockFloor('bounties');
      if (int(l.kills, 0) >= 1 && record >= unlockFloor('bounties')) record = OLD_MASTERY_FLOOR;
      if (int(l.maxLevel, 1, 1) >= OLD_UNLOCK.ascensionLevel || heroes.some(h => int(h.ascensions, 0) > 0 || int(h.level, 1, 1) >= OLD_UNLOCK.ascensionLevel)) record = unlockFloor('ascension');
      if (heroes.length > 1 || int(b.claimed, 0) >= OLD_UNLOCK.recruitAt) record = unlockFloor('hero');
      st.dungeon = { record, seen: true, attempts: 0, last: 0 };
    }
    file.v = 7;
  }
  if (file.v === 7) {
    // Ascension er ikke længere et level, der optjenes af al XP, men et tryk ved heltens loft for level, og hver ascension giver en stjerne.
    // De gamle ascension levels (indløste og dem, der ventede) regnes om, så styrken er nogenlunde den samme: 19 gamle svarer til 9 nye.
    // Loftet skal også kunne rumme heltens level, så en helt over sit loft får de ascensions, der mangler. Stjernerne er frie og sættes af spilleren.
    const st = isObj(file.state) ? file.state : null;
    for (const h of st && Array.isArray(st.heroes) ? st.heroes.filter(isObj) : []) {
      const old = Math.max(int(h.ascensions, 0), oldAscensionEarned(num(h.ascXp, 0)));
      let n = Math.round(old * OLD_CURVE.toNew);
      const level = int(h.level, 1, 1);
      while (levelCap(n) < level) n++;
      h.ascensions = n;
      delete h.stars;
    }
    file.v = 8;
  }
  if (file.v === 8) {
    // Inde i en zone åbner kills på én mob nu den næste. I et gammelt gem er alt i de åbne zoner åbent, så intet lukker igen.
    // En zone, der åbner senere, følger de nye krav.
    const st = isObj(file.state) ? file.state : null;
    if (st) {
      const done = new Set<unknown>(Array.isArray(st.defeated) ? st.defeated : []);
      st.mobsOpen = ZONES.filter(z => !z.unlockedBy || done.has(z.unlockedBy)).flatMap(z => z.mobs.map(m => m.id));
    }
    file.v = 9;
  }
  if (file.v === 9) {
    // Mastery er rykket fra floor 10 til floor 30. Et gem, der har åbnet den, beholder den.
    // Stride og Recovery er få, store trin: Stride rundes op til det nye trin, og Recovery beholder sin ventetid (de første fire trin er nu grundtallet).
    const st = isObj(file.state) ? file.state : null;
    if (st) {
      const dn = isObj(st.dungeon) ? st.dungeon : {}, m = isObj(st.mastery) ? st.mastery : (st.mastery = {} as Obj);
      if (int(dn.record, 0) >= OLD_MASTERY_FLOOR) m.open = true;
      if (isObj(st.shop)) {
        st.shop.stride = Math.ceil(int(st.shop.stride, 0) / 2);
        st.shop.recovery = Math.max(0, int(st.shop.recovery, 0) - OLD_RECOVERY_FREE);
      }
    }
    file.v = 10;
  }
  if (file.v === 10) {
    // Shoppen har færre og større trin: et nyt trin er to gamle, og et halvt rundes op, så ingen mister noget.
    // Abilities er kommet, og vogterne giver Scrolls i stedet for Marks: et gammelt gem får de Scrolls, dets vogtere og bosser ville have givet.
    // (Bounties bliver åben i et gem, der har åbnet den, selv om den nu ligger på floor 10: se bountiesUnlocked.)
    const st = isObj(file.state) ? file.state : null;
    if (st) {
      if (isObj(st.shop)) for (const id of HALVED) st.shop[id] = Math.ceil(int(st.shop[id], 0) / 2);
      const dn = isObj(st.dungeon) ? st.dungeon : {}, record = int(dn.record, 0);
      let guard = 0, boss = 0;
      for (let f = DUNGEON.guardEvery; f <= record; f += DUNGEON.guardEvery) guard += guardScrolls(f);
      for (const id of Array.isArray(st.defeated) ? st.defeated : []) if (typeof id === 'string') boss += bossScrolls(id);
      st.abilities = { scrolls: guard + boss, earned: guard + boss, from: { chest: 0, elite: 0, guard, boss }, level: {}, bought: 0 };
    }
    file.v = 11;
  }
  if (file.v === 11) {
    // The Chest & Shards: kister åbnes ikke længere i banen, men lægges på et lager. Et gammelt gem starter med et tomt lager og en kiste lige om hjørnet,
    // og det får de Shards, dets vogtere og bosser ville have givet. En opgave om kister på tavlen var sat efter de gamle kister (mange gange flere)
    // og bliver til en tom plads, som får en ny opgave.
    const st = isObj(file.state) ? file.state : null;
    if (st) {
      const dn = isObj(st.dungeon) ? st.dungeon : {}, guards = Math.floor(int(dn.record, 0) / DUNGEON.guardEvery);
      const bosses = (Array.isArray(st.defeated) ? st.defeated : []).filter(id => BOSSES.some(b => b.id === id)).length;
      const shards: Record<string, number> = {};
      for (const d of SHARDS) shards[d.id] = (CHEST.guard[d.id] ?? 0) * guards + (CHEST.boss[d.id] ?? 0) * bosses;
      st.chests = { timer: 0, shards, found: { ...shards } };
      if (isObj(st.bounties) && Array.isArray(st.bounties.slots)) st.bounties.slots = st.bounties.slots.map(b => (isObj(b) && b.kind === 'chests' ? null : b));
    }
    file.v = 12;
  }
  if (file.v === 12) {
    // Endless Dungeon er 20 Floors à 10 kampe i stedet for 100 enkeltkampe. Rekorden regnes om gennem kurvens ankerpunkter (floorFromOld),
    // så hvert system ligger, hvor det lå, og intet lukker igen: det gamle floor 20 er Floor 6, 60 er 12 og 100 er 20.
    // Floors imellem giver nu engangsbelønninger: et gammelt gem får kisterne og Shards for de Floors, det har, men ikke Scrolls en gang til
    // (dem gav de gamle vogtere). Heltens opsæt til dungeonen starter som en kopi af det til zonerne (loadHero).
    const st = isObj(file.state) ? file.state : null;
    if (st) {
      const dn = isObj(st.dungeon) ? st.dungeon : (st.dungeon = {} as Obj), record = floorFromOld(int(dn.record, 0));
      dn.record = record;
      dn.last = floorFromOld(int(dn.last, 0));
      dn.best = 0;
      const ch = isObj(st.chests) ? st.chests : (st.chests = {} as Obj);
      const stock = RARITIES.map((_, i) => int((Array.isArray(ch.stock) ? ch.stock : [])[i], 0));
      const gotBy = RARITIES.map((_, i) => int((Array.isArray(ch.gotBy) ? ch.gotBy : [])[i], 0));
      const shards = isObj(ch.shards) ? ch.shards : (ch.shards = {} as Obj), found = isObj(ch.found) ? ch.found : (ch.found = {} as Obj);
      const l = isObj(st.lifetime) ? st.lifetime : (st.lifetime = {} as Obj);
      const none = gotBy.every(n => n === 0);
      for (let n = 1; n <= record; n++) {
        const rw = DUNGEON.floors.rewards[n];
        if (rw?.chest !== undefined && rw.chest < RARITIES.length) { stock[rw.chest]!++; gotBy[rw.chest]!++; l.chests = int(l.chests, 0) + 1; }
        for (const d of SHARDS) {
          const k = rw?.shards?.[d.id] ?? 0;
          if (k > 0) { shards[d.id] = int(shards[d.id], 0) + k; found[d.id] = int(found[d.id], 0) + k; }
        }
      }
      // Er en belønnings-kiste gemmets allerførste kiste, har den startpakken med, som den første kiste i banen ellers har.
      if (none && gotBy.some(n => n > 0)) {
        for (const d of SHARDS) {
          const k = CHEST.start[d.id] ?? 0;
          if (k > 0) { shards[d.id] = int(shards[d.id], 0) + k; found[d.id] = int(found[d.id], 0) + k; }
        }
      }
      ch.stock = stock;
      ch.gotBy = gotBy;
    }
    file.v = 13;
  }
  if (file.v === 13) {
    // The Spire: et Floor er én boss-kamp. Rekorden står, hvor den stod (Floors ligger på de samme ankerpunkter), men det bedste rum på det næste Floor
    // giver ikke mening længere. Zone Dungeons kom med samme version: et gem, hvor Meadow Brute allerede er faldet, får den Key, bossen ellers giver.
    const st = isObj(file.state) ? file.state : null;
    if (st) {
      const dn = isObj(st.dungeon) ? st.dungeon : (st.dungeon = {} as Obj);
      dn.best = 0;
      dn.bossLeft = 1;
      const gift = Array.isArray(st.defeated) && st.defeated.includes(ZDUNGEONS[0]!.opens) ? ZD.keys.gift : 0;
      st.zd = { keys: gift, found: gift };
    }
    file.v = 14;
  }
  return file;
}

/**
 * Abilities: Scrolls og level pr. ability. Det, der er låst op af et floor eller en boss, som allerede er klaret, kommer med (syncAbilities),
 * og heltenes slots ryddes for det, der ikke er låst op, og fyldes, hvor de står tomme.
 */
function loadAbilities(raw: unknown, s: GameState): void {
  const o = isObj(raw) ? raw : {}, a = s.abilities;
  a.scrolls = int(o.scrolls, 0);
  a.earned = Math.max(int(o.earned, 0), a.scrolls);
  a.bought = int(o.bought, 0);
  const from = isObj(o.from) ? o.from : {}, level = isObj(o.level) ? o.level : {};
  a.from = { chest: int(from.chest, 0), elite: int(from.elite, 0), guard: int(from.guard, 0), boss: int(from.boss, 0), dungeon: int(from.dungeon, 0) };
  for (const d of ABILITIES) a.level[d.id] = Math.min(ABILITY.maxLevel, int(level[d.id], 0));
  syncAbilities(s);
  for (const h of s.heroes) {
    h.abilities = h.abilities.map(id => (id && a.level[id] > 0 ? id : null));
    h.dungeonAbilities = h.dungeonAbilities.map(id => (id && a.level[id] > 0 ? id : null));
    fillSlots(s, h);
  }
}

/** Kister og Shards. Lageret kan ikke rumme mere end sit loft, og en Shard kan kun sidde i ét slot pr. rarity. */
function loadChests(raw: unknown, s: GameState): void {
  const o = isObj(raw) ? raw : {}, c = s.chests;
  const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
  c.timer = typeof o.timer === 'number' && Number.isFinite(o.timer) ? Math.min(o.timer, CHEST.every) : CHEST.first;
  c.level = int(o.level, 1, 1);
  c.xp = num(o.xp, 0);
  // Lagerets loft, plus de belønnings-kister fra dungeonens Floors, som må ligge over det.
  let room = CHEST.cap + CHEST.capPer * (c.level - 1) + rewardChests(s.dungeon.record);
  c.stock = RARITIES.map((_, i) => { const n = Math.min(room, int(list(o.stock)[RARITIES.length - 1 - i], 0)); room -= n; return n; }).reverse();
  const shards = isObj(o.shards) ? o.shards : {}, found = isObj(o.found) ? o.found : {};
  for (const d of SHARDS) {
    c.shards[d.id] = int(shards[d.id], 0);
    c.found[d.id] = Math.max(int(found[d.id], 0), c.shards[d.id]);
  }
  const isShard = (v: unknown): v is ShardId => SHARDS.some(d => d.id === v);
  c.load = RARITIES.map((_, i) => {
    const row = list(list(o.load)[i]);
    return CHEST.slots.map((_, k) => (isShard(row[k]) && row.indexOf(row[k]) === k ? (row[k] as ShardId) : null));
  });
  c.gotBy = RARITIES.map((_, i) => int(list(o.gotBy)[i], 0));
  c.opened = int(o.opened, 0);
  c.over = int(o.over, 0);
  c.hero = s.heroes.some(h => h.id === o.hero) ? (o.hero as string) : s.heroes[0]!.id;
}

/** Zone Dungeons: Keys, sejre, Relics og Keystones. En helts stående ordre kræver en Dungeon, der er klaret, og en Keystone har kun én helt. */
function loadZd(raw: unknown, s: GameState): void {
  const o = isObj(raw) ? raw : {}, z = newZd();
  z.keys = int(o.keys, 0); z.found = Math.max(int(o.found, 0), z.keys); z.used = int(o.used, 0); z.won = int(o.won, 0); z.lost = int(o.lost, 0); z.scrolls = int(o.scrolls, 0);
  const wins = isObj(o.wins) ? o.wins : {}, relics = isObj(o.relics) ? o.relics : {}, stones = isObj(o.keystones) ? o.keystones : {};
  for (const d of ZDUNGEONS) z.wins[d.id] = s.defeated[d.opens] ? int(wins[d.id], 0) : 0;
  for (const r of RELICS) z.relics[r.id] = Math.min(r.max, int(relics[r.id], 0));
  for (const k of KEYSTONES) z.keystones[k.id] = stones[k.id] === true;
  s.zd = z;
  const worn = new Set<string>();
  for (const h of s.heroes) {
    if (h.auto && !(z.wins[h.auto] >= 1)) h.auto = null;
    if (h.keystone && z.keystones[h.keystone] && !worn.has(h.keystone)) worn.add(h.keystone);
    else h.keystone = null;
  }
}

function loadHero(raw: unknown, i: number, s: GameState): Hero {
  const o = isObj(raw) ? raw : {};
  const want = str(o.target, MOBS[0]!.id);
  const mob = MOBS.find(m => m.id === want);
  const h = newHero(str(o.id, 'hero-' + (i + 1)), str(o.name, 'Hero ' + (i + 1)), mob && mobOpen(s, mob.id) ? mob.id : MOBS[0]!.id);
  h.ascensions = int(o.ascensions, 0);
  // Helten kan ikke stå over sit loft, og ved loftet har den ingen XP mod det næste level.
  h.level = Math.min(int(o.level, 1, 1), levelCap(h.ascensions));
  h.xp = h.level >= levelCap(h.ascensions) ? 0 : num(o.xp, 0);
  h.ascXp = num(o.ascXp, 0);
  h.mount = typeof o.mount === 'string' ? o.mount : null;
  // Den stående ordre og Keystonen læses, som de er gemt, og ryddes i loadZd, hvis de ikke længere gælder.
  h.auto = ZDUNGEONS.some(d => d.id === o.auto) ? (o.auto as ZdId) : null;
  h.keystone = KEYSTONES.some(k => k.id === o.keystone) ? (o.keystone as KeystoneId) : null;
  // Heltens slots læses, som de er gemt. Det, der ikke er låst op, ryddes, når abilities er læst (loadAbilities).
  if (Array.isArray(o.abilities)) {
    h.abilities = h.abilities.map((_, k) => {
      const id = (o.abilities as unknown[])[k];
      return ABILITIES.some(a => a.id === id) && (o.abilities as unknown[]).indexOf(id) === k ? (id as AbilityId) : null;
    });
  }
  // Opsættet til dungeonen kom med version 13: et ældre gem starter med en kopi af opsættet til zonerne.
  const dun = Array.isArray(o.dungeonAbilities) ? (o.dungeonAbilities as unknown[]) : null;
  h.dungeonAbilities = h.dungeonAbilities.map((_, k) => {
    if (!dun) return h.abilities[k] ?? null;
    const id = dun[k];
    return ABILITIES.some(a => a.id === id) && dun.indexOf(id) === k ? (id as AbilityId) : null;
  });
  // Om dungeon-opsættet er heltens eget, gemmes fra 28. nov. 2026. I et ældre gem følger det opsættet til zonerne: før kunne de to
  // komme fra hinanden, uden at spilleren havde bedt om det (et skift i det ene rørte ikke det andet), så her starter de ens igen.
  if (typeof o.ownDungeonSet === 'boolean') h.ownDungeonSet = o.ownDungeonSet;
  else { h.ownDungeonSet = false; h.dungeonAbilities = [...h.abilities]; }
  // Stjernerne læses før points, fordi de hæver skillenes lofter. Der kan ikke være flere, end helten har ascensions til.
  const stars = isObj(o.stars) ? o.stars : {};
  let left = h.ascensions;
  for (const k of SKILLS) { h.stars[k.id] = k.opens <= h.ascensions ? Math.min(left, STAR_MAX, int(stars[k.id], 0)) : 0; left -= h.stars[k.id]; }
  // Points sættes i den gemte rækkefølge med de samme regler som i spillet, så de aldrig kan være flere, end level og lofter tillader.
  const b = isObj(o.build) ? o.build : {};
  const ids = (v: unknown): SkillId[] => (Array.isArray(v) ? v.filter((x): x is SkillId => SKILLS.some(k => k.id === x)) : []);
  for (const id of ids(b.order)) addPoint(h, id);
  h.build.last = ids(b.last);
  h.build.queue = ids(b.queue);
  h.build.repeat = b.repeat === true;
  return h;
}

const KINDS: readonly BountyKind[] = ['kills', 'mob', 'gold', 'level', 'levels', 'drops', 'buys', 'merges', 'trophies', 'elites', 'abilities', 'floor', 'bossreq', 'attempts', 'chests'];
/** Tavlen. En opgave, der ikke kan læses, bliver til en tom plads, som får en ny opgave ved næste tick. */
function loadBounties(raw: unknown): BountyState {
  const o = isObj(raw) ? raw : {}, b = newBounties();
  b.marks = int(o.marks, 0);
  // Det optjente kan aldrig være mindre end det, der står tilbage.
  b.earned = Math.max(int(o.earned, 0), b.marks);
  b.chain = Math.min(BOUNTY_CHAIN.length, int(o.chain, 0));
  b.claimed = Math.max(int(o.claimed, 0), b.chain);
  const perks = isObj(o.perks) ? o.perks : {};
  b.perks = Object.fromEntries(PERKS.map(p => [p.id, Math.min(p.max, int(perks[p.id], 0))])) as Record<PerkId, number>;
  const slots = Array.isArray(o.slots) ? o.slots : [], swaps = Array.isArray(o.swaps) ? o.swaps : [];
  b.slots = b.slots.map((_, i) => {
    const x = slots[i];
    if (!isObj(x) || !KINDS.includes(x.kind as BountyKind)) return null;
    const kind = x.kind as BountyKind, need = int(x.need, 0), ref = typeof x.ref === 'string' ? x.ref : undefined;
    if (need < 1 || (kind === 'mob' && !MOBS.some(m => m.id === ref)) || (kind === 'bossreq' && !BOSSES.some(d => d.id === ref))) return null;
    // Kædens trin hænger kun i den første plads og skal være det trin, kæden er nået til.
    const chain = typeof x.chain === 'number' ? x.chain : undefined;
    if (chain !== undefined && (i !== 0 || chain !== b.chain || chain >= BOUNTY_CHAIN.length)) return null;
    // Et trin i kæden læses fra kæden selv, så et gem følger med, når et trin skiftes ud.
    if (chain !== undefined) {
      const step = BOUNTY_CHAIN[chain]!;
      return { kind: step.kind, need: step.need, base: num(x.base, 0), marks: int(x.marks, 1, 1), chain, ...(step.ref ? { ref: step.ref } : {}), ...(step.abs ? { abs: true } : {}) };
    }
    return {
      kind, need, base: num(x.base, 0), marks: int(x.marks, 1, 1),
      ...(chain !== undefined ? { chain } : {}), ...(ref ? { ref } : {}), ...(x.abs === true ? { abs: true } : {}),
    };
  });
  b.swaps = b.swaps.map((_, i) => Math.min(1 + b.perks.swap, int(swaps[i], 1)));
  const pace = isObj(o.pace) ? o.pace : {};
  b.pace = { kills: num(pace.kills, 0), gold: num(pace.gold, 0), time: num(pace.time, 0), seenKills: num(pace.seenKills, 0), seenGold: num(pace.seenGold, 0) };
  return b;
}

function loadGear(raw: unknown): Record<SlotId, GearTrack> {
  const o = isObj(raw) ? raw : {};
  const gear = {} as Record<SlotId, GearTrack>;
  for (const sl of SLOTS) {
    const g = isObj(o[sl.id]) ? (o[sl.id] as Obj) : {};
    const list = Array.isArray(g.stash) ? g.stash : [];
    const stash = Array.from({ length: MAX_TIER + 1 }, (_, t) => (t ? int(list[t], 0) : 0));
    gear[sl.id] = { best: Math.min(MAX_TIER, int(g.best, 0)), stash };
  }
  return gear;
}

/**
 * Læser et gem, som tekst eller som objekt. Returnerer null, hvis det ikke er et gem, eller hvis det kommer fra en nyere version.
 * Felter, der mangler, får værdien fra et nyt spil.
 */
export function fromSave(raw: unknown): { state: GameState; at: number; fresh: string[] } | null {
  let file: unknown = raw;
  if (typeof raw === 'string') {
    try { file = JSON.parse(raw); } catch { return null; }
  }
  if (!isObj(file) || typeof file.v !== 'number' || file.v < 1 || file.v > SAVE_VERSION || !isObj(file.state)) return null;
  const st = migrate(file).state as Obj;

  // Seedet er RNG'ens tilstand og kan være et hvilket som helst heltal, også negativt.
  const s = newGame(typeof st.seed === 'number' && Number.isInteger(st.seed) ? st.seed : 1);
  s.time = num(st.time, 0);
  try {
    const gold = new Decimal(str(st.gold, '0'));
    s.gold = gold.gte(0) && Decimal.isFinite(gold) ? gold : new Decimal(0);
  } catch { /* guldet bliver 0 */ }
  if (Array.isArray(st.defeated)) for (const id of st.defeated) if (typeof id === 'string') s.defeated[id] = true;
  s.kills = { ...s.kills, ...counts(st.kills) };
  if (Array.isArray(st.mobsOpen)) for (const id of st.mobsOpen) if (MOBS.some(m => m.id === id)) s.mobsOpen[id as string] = true;
  s.gear = loadGear(st.gear);
  // Heltene læses efter de klarede bosser, kills og åbne mobs, så en helt kun kan stå på en mob, der er åben.
  if (Array.isArray(st.heroes) && st.heroes.length) s.heroes = st.heroes.map((h, i) => loadHero(h, i, s));

  const shop = isObj(st.shop) ? st.shop : {};
  s.shop = Object.fromEntries(SHOP.map(d => [d.id, Math.min(d.max, int(shop[d.id], 0))])) as Record<ShopId, number>;

  const mounts = isObj(st.mounts) ? st.mounts : {};
  for (const d of MOUNTS) {
    const level = Math.min(d.maxLevel, int(mounts[d.id], 0));
    if (level > 0) s.mounts[d.id] = level;
  }
  // Et gem fra før mounts kom: en warden, der allerede er slået, har givet sit mount.
  for (const id of Object.keys(s.defeated)) {
    const d = wardenMount(id);
    if (d && !s.mounts[d.id]) s.mounts[d.id] = 1;
  }
  // Et mount har én rytter: en helt kan kun ride et mount, der er fundet, og som ingen helt før den rider.
  const ridden = new Set<string>();
  for (const h of s.heroes) {
    if (h.mount && s.mounts[h.mount] && !ridden.has(h.mount)) ridden.add(h.mount);
    else h.mount = null;
  }

  const m = isObj(st.mastery) ? st.mastery : {};
  s.mastery = { kills: counts(m.kills), bosses: counts(m.bosses), merges: int(m.merges, 0), ascensions: int(m.ascensions, 0), open: m.open === true };
  s.bounties = loadBounties(st.bounties);
  const dn = isObj(st.dungeon) ? st.dungeon : {};
  s.dungeon = { record: int(dn.record, 0), seen: dn.seen === true, attempts: int(dn.attempts, 0), last: int(dn.last, 0), best: int(dn.best, 0), bossLeft: Math.max(0, Math.min(1, num(dn.bossLeft, 1))) };
  loadZd(st.zd, s);
  // Et gem med rekorden til Hero 2 får helten, og et mount uden rytter (fra før mounts fik en rytter) går til den første helt til fods.
  syncRecruits(s);
  seatMounts(s);
  loadAbilities(st.abilities, s);
  loadChests(st.chests, s);
  const l = isObj(st.lifetime) ? st.lifetime : {};
  s.lifetime = {
    kills: int(l.kills, 0), deaths: int(l.deaths, 0), drops: int(l.drops, 0), bossAttempts: int(l.bossAttempts, 0),
    gold: num(l.gold, 0),
    chests: int(l.chests, 0),
    elites: int(l.elites, 0), goldens: int(l.goldens, 0),
    eliteDrops: int(l.eliteDrops, 0), goldenGold: num(l.goldenGold, 0), chestGold: num(l.chestGold, 0),
    maxLevel: Math.max(int(l.maxLevel, 1, 1), ...s.heroes.map(h => h.level)),
    // Et gem fra før tælleren kom: de levels, heltene står på nu.
    levels: int(l.levels, s.heroes.reduce((n, h) => n + h.level - 1, 0)),
  };

  return {
    state: s,
    at: num(file.at, 0),
    fresh: Array.isArray(file.fresh) ? file.fresh.filter((x): x is string => typeof x === 'string') : [],
  };
}
