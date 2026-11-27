import Decimal from 'break_eternity.js';
import { abilitiesUnlocked } from './ability';
import { ascensionUnlocked, atCap } from './ascension';
import { bountiesReady, bountiesStarted } from './bounty';
import { chestsUnlocked } from './chest';
import { BOSSES, MAX_TIER, MOBS, MOUNTS, SHARDS, SLOTS, type ShardId, type SlotId } from './data';
import { MASTERY, masteryTier, masteryUnlocked } from './mastery';
import { mountLevel, mountsUnlocked } from './mount';
import { offlineCap } from './perks';
import { shopUnlocked } from './shop';
import type { GameState } from './state';
import { advance, STEP } from './tick';
import { mobOpen } from './zones';

// Offline-tid. Når spilleren kommer tilbage, spiller kernen den tid, der er gået, med de samme regler som ellers,
// og rapporten fortæller, hvad der skete imens. Der er et loft (OFFLINE_CAP), som perken Offline time hæver.
// Heltene farmer kun: ingen merges, ascensions, nye bossforsøg eller nye forsøg i dungeonen sker af sig selv.
// Et forsøg, der var i gang, spilles færdigt.

export interface OfflineReport {
  /** Sekunder, spilleren var væk. */
  away: number;
  /** Sekunder, der blev spillet (højst loftet). */
  seconds: number;
  capped: boolean;
  gold: Decimal;
  kills: number;
  deaths: number;
  /** Pr. helt: level før og efter, XP tjent, og om den står på sit loft for level nu (så venter en ascension). */
  heroes: { id: string; name: string; from: number; to: number; xp: number; capped: boolean }[];
  drops: { slot: SlotId; tier: number; n: number }[];
  /** Slots, der fik en ny bedste tier. */
  newBest: { slot: SlotId; tier: number }[];
  /** Trofæer, der nåede et nyt trin. */
  trophies: { id: string; tier: number }[];
  /** Bosser, der faldt (kun hvis et forsøg var i gang, da spilleren gik). */
  bosses: string[];
  /** Kister, der blev fundet imens: i alt, pr. rarity for dem, der kom på lageret, hvor mange der ikke var plads til, og om den allerførste nogensinde var imellem (den åbner Treasure i shoppen). */
  chests: number;
  chestsBy: number[];
  chestsOver: number;
  firstChest: boolean;
  /** Shards fundet imens, pr. slags. */
  shards: Record<ShardId, number>;
  /** Det, de sjældne møder gav imens: Elites med deres items, Golden Mobs med deres Gold, og Scrolls pr. kilde. */
  elites: { n: number; drops: number };
  goldens: { n: number; gold: number };
  scrolls: { total: number; chest: number; elite: number; guard: number; boss: number };
  /** Mounts, der blev fanget eller steg i level. `from` er 0, når mountet er nyt. */
  mounts: { id: string; from: number; to: number }[];
  /** Bounties, der er klar til at blive hentet. */
  bounties: number;
  /** Mekanikker, der blev låst op. */
  unlocked: ('ascension' | 'mastery' | 'shop' | 'mounts' | 'bounties' | 'abilities' | 'chests')[];
  /** Rekorden i dungeonen før og efter (kun forskellige, hvis et forsøg var i gang, da spilleren gik). */
  record: { from: number; to: number };
  /** Helte, der sluttede sig til imens (id). */
  recruits: string[];
  /** Mobs, der åbnede imens (id), fordi kills klarede deres krav. */
  mobs: string[];
}

/** Spiller `away` sekunder (højst loftet) og fortæller, hvad der skete. */
export function offlineProgress(s: GameState, away: number, cap = offlineCap(s)): OfflineReport {
  const gone = away > 0 ? away : 0;
  const seconds = Math.min(cap, gone);

  const gold = s.gold, kills = s.lifetime.kills, deaths = s.lifetime.deaths, chests = s.lifetime.chests;
  const heroes = s.heroes.map(h => ({ id: h.id, level: h.level, xp: h.ascXp }));
  const gear = SLOTS.map(sl => ({ slot: sl.id, best: s.gear[sl.id].best, stash: [...s.gear[sl.id].stash] }));
  const tiers = MASTERY.map(d => masteryTier(s, d));
  const defeated = new Set(Object.keys(s.defeated));
  const hadAscension = ascensionUnlocked(s), hadMastery = masteryUnlocked(s), hadShop = shopUnlocked(s), hadMounts = mountsUnlocked(s);
  const mounts = MOUNTS.map(d => mountLevel(s, d.id));
  const hadBounties = bountiesStarted(s), record = s.dungeon.record, hadAbilities = abilitiesUnlocked(s);
  const l0 = { ...s.lifetime }, a0 = { earned: s.abilities.earned, ...s.abilities.from };
  const c0 = { stock: [...s.chests.stock], over: s.chests.over, found: { ...s.chests.found }, open: chestsUnlocked(s) };
  const shut = MOBS.filter(m => !mobOpen(s, m.id)).map(m => m.id);

  // Ingen hændelser samles, så selv fire timer er regnet på et øjeblik.
  advance(s, seconds, STEP);

  const r: OfflineReport = {
    away: gone, seconds, capped: gone > cap,
    gold: s.gold.sub(gold),
    kills: s.lifetime.kills - kills,
    deaths: s.lifetime.deaths - deaths,
    chests: s.lifetime.chests - chests,
    chestsBy: s.chests.stock.map((n, i) => n - c0.stock[i]!),
    chestsOver: s.chests.over - c0.over,
    firstChest: chests === 0 && s.lifetime.chests > 0,
    shards: Object.fromEntries(SHARDS.map(d => [d.id, s.chests.found[d.id] - c0.found[d.id]])) as Record<ShardId, number>,
    elites: { n: s.lifetime.elites - l0.elites, drops: s.lifetime.eliteDrops - l0.eliteDrops },
    goldens: { n: s.lifetime.goldens - l0.goldens, gold: s.lifetime.goldenGold - l0.goldenGold },
    scrolls: {
      total: s.abilities.earned - a0.earned, chest: s.abilities.from.chest - a0.chest, elite: s.abilities.from.elite - a0.elite,
      guard: s.abilities.from.guard - a0.guard, boss: s.abilities.from.boss - a0.boss,
    },
    bounties: bountiesReady(s),
    heroes: [], drops: [], newBest: [], trophies: [], bosses: [], mounts: [], unlocked: [],
    record: { from: record, to: s.dungeon.record },
    recruits: s.heroes.filter(h => !heroes.some(b => b.id === h.id)).map(h => h.id),
    mobs: shut.filter(id => mobOpen(s, id)),
  };
  for (const b of heroes) {
    const h = s.heroes.find(x => x.id === b.id);
    if (h) r.heroes.push({ id: h.id, name: h.name, from: b.level, to: h.level, xp: h.ascXp - b.xp, capped: atCap(h) });
  }
  for (const g of gear) {
    const now = s.gear[g.slot];
    for (let t = 1; t <= MAX_TIER; t++) {
      const n = (now.stash[t] ?? 0) - (g.stash[t] ?? 0);
      if (n > 0) r.drops.push({ slot: g.slot, tier: t, n });
    }
    if (now.best > g.best) r.newBest.push({ slot: g.slot, tier: now.best });
  }
  MASTERY.forEach((d, i) => {
    const t = masteryTier(s, d);
    if (t > tiers[i]!) r.trophies.push({ id: d.id, tier: t });
  });
  for (const b of BOSSES) if (s.defeated[b.id] && !defeated.has(b.id)) r.bosses.push(b.id);
  MOUNTS.forEach((d, i) => {
    const to = mountLevel(s, d.id);
    if (to > mounts[i]!) r.mounts.push({ id: d.id, from: mounts[i]!, to });
  });
  if (!hadMastery && masteryUnlocked(s)) r.unlocked.push('mastery');
  if (!hadShop && shopUnlocked(s)) r.unlocked.push('shop');
  if (!hadAscension && ascensionUnlocked(s)) r.unlocked.push('ascension');
  if (!hadMounts && mountsUnlocked(s)) r.unlocked.push('mounts');
  if (!hadAbilities && abilitiesUnlocked(s)) r.unlocked.push('abilities');
  if (!c0.open && chestsUnlocked(s)) r.unlocked.push('chests');
  if (!hadBounties && bountiesStarted(s)) r.unlocked.push('bounties');
  return r;
}
