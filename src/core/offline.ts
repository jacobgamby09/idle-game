import Decimal from 'break_eternity.js';
import { abilitiesUnlocked } from './ability';
import { ascensionUnlocked, atCap } from './ascension';
import { bountiesReady, bountiesStarted } from './bounty';
import { chestsUnlocked } from './chest';
import { ATLAS, ATLAS_NODES, BOSSES, KEYSTONES, LOOP2, MAX_TIER, MOBS, PACKS, RUNS, MOUNTS, RELICS, SHARDS, SLOTS, ZDUNGEONS, runLen, type KeystoneId, type PackId, type RelicId, type ShardId, type SlotId, type ZdId } from './data';
import { MASTERY, masteryTier, masteryUnlocked } from './mastery';
import { mountLevel, mountsUnlocked } from './mount';
import { offlineCap } from './perks';
import { shopUnlocked } from './shop';
import type { GameState } from './state';
import { advance, STEP } from './tick';
import { zdAnyOpen } from './zonedungeon';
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
  scrolls: { total: number; chest: number; elite: number; guard: number; boss: number; dungeon: number; zone: number };
  /** 20-mobs runs imens: runs klaret 20/20 i alt og pr. mob, og de mobs, der blev klaret for første gang. */
  runs: { clears: number; by: { mob: string; n: number }[]; first: string[]; milestones: number };
  /** Zone Dungeons imens: runs vundet pr. Dungeon (Auto-Repeat), Keys fundet, Relics, der steg i level, og Keystones, der blev fundet. */
  delves: { won: number; lost: number; by: Record<ZdId, number>; keys: number; relics: { id: RelicId; from: number; to: number }[]; keystones: KeystoneId[] };
  /** Core Loop 2.0: Relics og Keystones, der fik et bedre roll imens (kvaliteten før og efter, 0 til 1; `from` er -1 for et nyt fund). */
  rolls: { id: RelicId | KeystoneId; from: number; to: number }[];
  /** Minen imens: Ore pr. slags, årer i alt og Gems fundet (og hvor mange af dem der var bedre end dem, man havde). */
  mine: { ore: number[]; veins: number; gems: number; kept: number };
  /** Mounts, der blev fanget eller steg i level. `from` er 0, når mountet er nyt. */
  mounts: { id: string; from: number; to: number }[];
  /** Bounties, der er klar til at blive hentet. */
  bounties: number;
  /** Mekanikker, der blev låst op. */
  unlocked: ('ascension' | 'mastery' | 'shop' | 'mounts' | 'bounties' | 'abilities' | 'chests' | 'dungeons' | 'mining')[];
  /** Rekorden i dungeonen før og efter (kun forskellige, hvis et forsøg var i gang, da spilleren gik). */
  record: { from: number; to: number };
  /** Helte, der sluttede sig til imens (id). */
  recruits: string[];
  /** Mobs, der åbnede imens (id), fordi kills klarede deres krav. */
  mobs: string[];
  /**
   * Atlas imens: de noder, der blev erobret (id, i kortets rækkefølge), rute-køen pr. helt (hvor mange noder helten gik videre til, og hvor mange der
   * står tilbage i køen), og de Booster Packs, der blev fundet og ligger på lageret.
   */
  atlas: {
    conquered: string[]; route: { hero: string; moved: number; left: number }[]; packs: { pack: PackId; n: number }[]; found: number;
    /** Rute-køens sikkerhedsline: de gange, en helt gik tilbage fra en for hård node i sin kø. */
    retreats: { hero: string; node: string; to: string }[];
  };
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
  const z0 = { ...s.zd, wins: { ...s.zd.wins }, relics: { ...s.zd.relics }, keystones: { ...s.zd.keystones }, roll: { ...s.zd.roll } }, hadZd = zdAnyOpen(s);
  const r0 = { total: s.runs.total, clears: { ...s.runs.clears }, best: { ...s.runs.best } };
  s.atlas.retreats = [];
  const q0 = s.heroes.map(h => ({ id: h.id, n: h.queue.length })), k0 = { rank: { ...s.atlas.rank }, stock: { ...s.cards.stock }, found: s.cards.found };
  // Atlas: runs tælles pr. node (en Landmark-node er en kamp, ikke et run).
  const runMobs = ATLAS.on ? ATLAS_NODES.filter(n => n.size !== 'landmark').map(n => n.id) : MOBS.map(m => m.id);
  const m0 = { mined: [...s.mine.mined], veins: s.mine.veins.reduce((a, b) => a + b, 0), found: { ...s.mine.found }, open: s.mine.open, hadMastery: s.mastery.open };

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
      guard: s.abilities.from.guard - a0.guard, boss: s.abilities.from.boss - a0.boss, dungeon: s.abilities.from.dungeon - a0.dungeon,
      zone: s.abilities.from.zone - a0.zone,
    },
    runs: {
      clears: RUNS.on ? s.runs.total - r0.total : 0,
      by: runMobs.map(id => ({ mob: id, n: (s.runs.clears[id] ?? 0) - (r0.clears[id] ?? 0) })).filter(x => x.n > 0),
      // Atlas: det første clear er en erobring og står under `atlas.conquered`.
      first: ATLAS.on ? [] : MOBS.filter(m => (s.runs.clears[m.id] ?? 0) > 0 && !((r0.clears[m.id] ?? 0) > 0)).map(m => m.id),
      // Mini-milestones, der blev nået imens: de følger det bedste trin pr. mob.
      milestones: RUNS.on ? runMobs.reduce((n, id) => n + RUNS.milestones.at.filter(at => at < runLen(id) && (s.runs.best[id] ?? 0) >= at && (r0.best[id] ?? 0) < at).length, 0) : 0,
    },
    delves: {
      won: s.zd.won - z0.won, lost: s.zd.lost - z0.lost, keys: s.zd.found - z0.found,
      by: Object.fromEntries(ZDUNGEONS.map(d => [d.id, (s.zd.wins[d.id] ?? 0) - (z0.wins[d.id] ?? 0)])) as Record<ZdId, number>,
      relics: RELICS.filter(r => s.zd.relics[r.id] > z0.relics[r.id]).map(r => ({ id: r.id, from: z0.relics[r.id], to: s.zd.relics[r.id] })),
      keystones: KEYSTONES.filter(k => s.zd.keystones[k.id] && !z0.keystones[k.id]).map(k => k.id),
    },
    rolls: LOOP2.on
      ? [
        ...RELICS.filter(x => s.zd.relics[x.id] > 0).map(x => ({ id: x.id as RelicId | KeystoneId, had: z0.relics[x.id] > 0 })),
        ...KEYSTONES.filter(k => s.zd.keystones[k.id]).map(k => ({ id: k.id as RelicId | KeystoneId, had: !!z0.keystones[k.id] })),
      ].filter(x => !x.had || (s.zd.roll[x.id] ?? 0) > (z0.roll[x.id] ?? 0)).map(x => ({ id: x.id, from: x.had ? z0.roll[x.id] ?? 0 : -1, to: s.zd.roll[x.id] ?? 0 }))
      : [],
    mine: {
      ore: s.mine.mined.map((n, i) => n - (m0.mined[i] ?? 0)), veins: s.mine.veins.reduce((a, b) => a + b, 0) - m0.veins,
      gems: s.mine.found.gems - m0.found.gems, kept: s.mine.found.gems - m0.found.gems - (s.mine.found.salvaged - m0.found.salvaged),
    },
    bounties: bountiesReady(s),
    heroes: [], drops: [], newBest: [], trophies: [], bosses: [], mounts: [], unlocked: [],
    record: { from: record, to: s.dungeon.record },
    recruits: s.heroes.filter(h => !heroes.some(b => b.id === h.id)).map(h => h.id),
    mobs: shut.filter(id => mobOpen(s, id)),
    atlas: {
      conquered: ATLAS.on ? ATLAS_NODES.filter(n => (s.atlas.rank[n.id] ?? 0) > 0 && !((k0.rank[n.id] ?? 0) > 0)).map(n => n.id) : [],
      // Et skift er en node, helten gik videre til. De noder, sikkerhedslinen tog ud af køen, tæller ikke som skift.
      route: ATLAS.on ? q0.map(q => {
        const left = s.heroes.find(h => h.id === q.id)?.queue.length ?? 0, cut = s.atlas.retreats.filter(r => r.hero === q.id).reduce((n, r) => n + r.cut, 0);
        return { hero: q.id, moved: q.n - left - cut, left };
      }).filter(q => q.moved > 0) : [],
      retreats: ATLAS.on ? s.atlas.retreats.map(r => ({ hero: r.hero, node: r.node, to: r.to })) : [],
      packs: ATLAS.on ? PACKS.map(p => ({ pack: p, n: s.cards.stock[p] - (k0.stock[p] ?? 0) })).filter(x => x.n > 0) : [],
      found: ATLAS.on ? s.cards.found - k0.found : 0,
    },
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
  // I Core Loop 2.0 viser Mastery sig ved det første trofæ, og Mining åbner med den første sejr i Mossy Burrow.
  if (LOOP2.on ? !m0.hadMastery && s.mastery.open : !hadMastery && masteryUnlocked(s)) r.unlocked.push('mastery');
  if (LOOP2.on && !m0.open && s.mine.open) r.unlocked.push('mining');
  if (!hadShop && shopUnlocked(s)) r.unlocked.push('shop');
  if (!hadAscension && ascensionUnlocked(s)) r.unlocked.push('ascension');
  if (!hadMounts && mountsUnlocked(s)) r.unlocked.push('mounts');
  if (!hadAbilities && abilitiesUnlocked(s)) r.unlocked.push('abilities');
  if (!c0.open && chestsUnlocked(s)) r.unlocked.push('chests');
  if (!hadBounties && bountiesStarted(s)) r.unlocked.push('bounties');
  if (!hadZd && zdAnyOpen(s)) r.unlocked.push('dungeons');
  return r;
}
