import Decimal from 'break_eternity.js';
import { ascensionUnlocked } from './ascension';
import { BOSSES, MAX_TIER, OFFLINE_CAP, SLOTS, xpToNext, type SlotId } from './data';
import { MASTERY, masteryTier, masteryUnlocked } from './mastery';
import { shopUnlocked } from './shop';
import type { GameState, Hero } from './state';
import { advance, STEP } from './tick';

// Offline-tid. Når spilleren kommer tilbage, spiller kernen den tid, der er gået, med de samme regler som ellers,
// og rapporten fortæller, hvad der skete imens. Der er et loft (OFFLINE_CAP), som senere kan blive en upgrade.
// Heltene farmer kun: ingen merges, ascensions eller nye bossforsøg sker af sig selv.

export interface OfflineReport {
  /** Sekunder, spilleren var væk. */
  away: number;
  /** Sekunder, der blev spillet (højst loftet). */
  seconds: number;
  capped: boolean;
  gold: Decimal;
  kills: number;
  deaths: number;
  heroes: { id: string; name: string; from: number; to: number; xp: number }[];
  drops: { slot: SlotId; tier: number; n: number }[];
  /** Slots, der fik en ny bedste tier. */
  newBest: { slot: SlotId; tier: number }[];
  /** Trofæer, der nåede et nyt trin. */
  trophies: { id: string; tier: number }[];
  /** Bosser, der faldt (kun hvis et forsøg var i gang, da spilleren gik). */
  bosses: string[];
  /** Mekanikker, der blev låst op. */
  unlocked: ('ascension' | 'mastery' | 'shop')[];
}

/** Al XP, helten har fået siden level 1 (i denne ascension). */
function totalXp(h: Hero): number {
  let xp = h.xp;
  for (let l = 1; l < h.level; l++) xp += xpToNext(l);
  return xp;
}

/** Spiller `away` sekunder (højst loftet) og fortæller, hvad der skete. */
export function offlineProgress(s: GameState, away: number, cap = OFFLINE_CAP): OfflineReport {
  const gone = away > 0 ? away : 0;
  const seconds = Math.min(cap, gone);

  const gold = s.gold, kills = s.lifetime.kills, deaths = s.lifetime.deaths;
  const heroes = s.heroes.map(h => ({ id: h.id, level: h.level, xp: totalXp(h) }));
  const gear = SLOTS.map(sl => ({ slot: sl.id, best: s.gear[sl.id].best, stash: [...s.gear[sl.id].stash] }));
  const tiers = MASTERY.map(d => masteryTier(s, d));
  const defeated = new Set(Object.keys(s.defeated));
  const hadAscension = ascensionUnlocked(s), hadMastery = masteryUnlocked(s), hadShop = shopUnlocked(s);

  // Ingen hændelser samles, så selv fire timer er regnet på et øjeblik.
  advance(s, seconds, STEP);

  const r: OfflineReport = {
    away: gone, seconds, capped: gone > cap,
    gold: s.gold.sub(gold),
    kills: s.lifetime.kills - kills,
    deaths: s.lifetime.deaths - deaths,
    heroes: [], drops: [], newBest: [], trophies: [], bosses: [], unlocked: [],
  };
  for (const b of heroes) {
    const h = s.heroes.find(x => x.id === b.id);
    if (h) r.heroes.push({ id: h.id, name: h.name, from: b.level, to: h.level, xp: totalXp(h) - b.xp });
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
  if (!hadMastery && masteryUnlocked(s)) r.unlocked.push('mastery');
  if (!hadShop && shopUnlocked(s)) r.unlocked.push('shop');
  if (!hadAscension && ascensionUnlocked(s)) r.unlocked.push('ascension');
  return r;
}
