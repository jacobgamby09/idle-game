// Bounties: en tavle med opgaver, der tæller af sig selv (også offline), hentes med Claim og straks afløses af en ny.
// Intet udløber. Belønningen er Marks, som køber perks (perks.ts).
// Starten er en fast kæde, der lærer spillet fra sig (BOUNTY_CHAIN). Derefter kommer opgaver fra skabeloner,
// hvor antallet regnes ud fra spillerens tempo den sidste halve time (trackPace), når opgaven kommer, og derefter ligger fast.
// En opgave gemmer kun sit mål og tællerens værdi, da den kom. Fremskridtet læses fra spillets egne tællere.
import { xpBoost } from './ascension';
import { chestChance } from './chest';
import { estimate, type GameEvent } from './combat';
import { BOUNTY, BOUNTY_CHAIN, MOBS, SHOP, mobDef, xpMult, xpToNext, type BountyKind } from './data';
import { fmt } from './format';
import { addHero, heroStats } from './hero';
import { MASTERY, masteryTier } from './mastery';
import { bountySlots, gildedChance, swapsPerBounty } from './perks';
import { rand } from './rng';
import { goldMult } from './shop';
import type { Bounty, GameState, Hero } from './state';
import { reqProgress, zoneOpen } from './zones';

/** Tavlen åbner efter de første kills. */
export const bountiesUnlocked = (s: GameState): boolean => s.lifetime.kills >= BOUNTY.unlockKills;
/** Om tavlen har været i brug (en opgave hænger på den, eller en er hentet). */
export const bountiesStarted = (s: GameState): boolean => s.bounties.claimed > 0 || s.bounties.slots.some(b => !!b);
/** Om kæden i starten er slut. */
export const chainDone = (s: GameState): boolean => s.bounties.chain >= BOUNTY_CHAIN.length;

/** Pladserne åbner undervejs i kæden, og den fjerde er en perk. */
export function bountySlotOpen(s: GameState, slot: number): boolean {
  if (!bountiesUnlocked(s) || slot < 0 || slot >= bountySlots(s)) return false;
  return slot >= BOUNTY.opens.length || s.bounties.chain >= BOUNTY.opens[slot]!;
}

/** Den tæller, en slags opgave følger. */
export function bountyCount(s: GameState, kind: BountyKind, ref?: string): number {
  switch (kind) {
    case 'kills': return s.lifetime.kills;
    // Mastery tæller kills pr. mob for altid, så en opgave overlever en prestige.
    case 'mob': return s.mastery.kills[ref!] ?? 0;
    case 'gold': return s.lifetime.gold;
    case 'level': return s.lifetime.maxLevel;
    case 'levels': return s.lifetime.levels;
    case 'drops': return s.lifetime.drops;
    case 'buys': return SHOP.reduce((n, d) => n + s.shop[d.id], 0);
    case 'merges': return s.mastery.merges;
    case 'trophies': return MASTERY.filter(d => masteryTier(s, d) > 0).length;
    case 'bossreq': {
      const req = reqProgress(s, ref!);
      return s.defeated[ref!] ? req.reduce((n, r) => n + r.need, 0) : req.reduce((n, r) => n + Math.min(r.kills, r.need), 0);
    }
    case 'attempts': return s.lifetime.bossAttempts;
    case 'chests': return s.lifetime.chests;
  }
}

/** Fremskridtet på en opgave, fra 0 til dens mål. */
export const bountyProgress = (s: GameState, b: Bounty): number =>
  Math.max(0, Math.min(b.need, Math.floor(bountyCount(s, b.kind, b.ref) - (b.abs ? 0 : b.base))));
export const bountyDone = (s: GameState, b: Bounty): boolean => bountyProgress(s, b) >= b.need;
/** Antal opgaver, der er klar til at blive hentet. */
export const bountiesReady = (s: GameState): number => s.bounties.slots.filter(b => b && bountyDone(s, b)).length;

const plural = (word: string, n: number): string => (n === 1 ? word : word.endsWith('f') ? word.slice(0, -1) + 'ves' : word + 's');
/** Opgaven som tekst, fx "Kill 60 Wolves". */
export function bountyText(b: Bounty): string {
  if (b.chain !== undefined) return BOUNTY_CHAIN[b.chain]?.text ?? '';
  switch (b.kind) {
    case 'mob': return `Kill ${fmt(b.need)} ${plural(mobDef(b.ref!).name, b.need)}`;
    case 'gold': return `Earn ${fmt(b.need)} Gold`;
    case 'drops': return `Find ${fmt(b.need)} gear ${plural('drop', b.need)}`;
    case 'levels': return `Gain ${b.need} ${plural('level', b.need)}`;
    case 'chests': return `Open ${fmt(b.need)} ${plural('chest', b.need)}`;
    case 'merges': return b.need === 1 ? 'Merge an item' : `Merge ${b.need} items`;
    default: return `Kill ${fmt(b.need)} enemies`;
  }
}

// ---------- nye opgaver ----------
/**
 * Måler spillerens tempo (kills og Gold pr. minut) som et glidende gennemsnit over en halv times tid.
 * Kaldes hvert tick, men måler kun én gang i minuttet. Også mens spilleren er væk.
 */
export function trackPace(s: GameState): void {
  const p = s.bounties.pace, dt = s.time - p.time;
  if (p.time > 0 && dt < BOUNTY.paceEvery) return;
  if (p.time > 0 && dt > 0) {
    const kills = ((s.lifetime.kills - p.seenKills) / dt) * 60, gold = ((s.lifetime.gold - p.seenGold) / dt) * 60;
    // Den første måling tæller fuldt ud. Derefter flytter hver måling gennemsnittet en lille smule.
    const a = p.kills > 0 ? 1 / BOUNTY.paceWindow : 1;
    p.kills += (kills - p.kills) * a;
    p.gold += (gold - p.gold) * a;
  }
  p.time = s.time;
  p.seenKills = s.lifetime.kills;
  p.seenGold = s.lifetime.gold;
}

/** Helten, opgavernes størrelse regnes efter: den med højest level. */
const lead = (s: GameState): Hero => s.heroes.reduce((a, h) => (h.level > a.level ? h : a));
/** Runder til et tal, der er rart at læse: 23 bliver 25, og 1.730 bliver 1.700. */
function nice(n: number): number {
  if (n < 10) return Math.max(1, Math.round(n));
  if (n < 50) return Math.round(n / 5) * 5;
  if (n < 200) return Math.round(n / 10) * 10;
  if (n < 1000) return Math.round(n / 50) * 50;
  const p = 10 ** (Math.floor(Math.log10(n)) - 1);
  return Math.round(n / p) * p;
}

/** Hvor mange levels helten når på så mange minutter i sit nuværende tempo. */
function levelsIn(s: GameState, h: Hero, kpm: number, minutes: number): number {
  const m = mobDef(h.target);
  let xp = kpm * minutes * m.xp * xpMult(h.level, m.level) * xpBoost(h), level = h.level, need = xpToNext(level) - h.xp, n = 0;
  while (xp >= need && n < 20) { xp -= need; level++; n++; need = xpToNext(level); }
  return n;
}

/**
 * En ny opgave fra skabelonerne til en plads. To af samme slags hænger ikke på tavlen samtidig,
 * så højst én er bundet til en bestemt mob, og kun en mob, helten kan klare. `avoid` er den slags, der lige er skiftet ud.
 */
export function rollBounty(s: GameState, slot: number, avoid?: BountyKind): Bounty {
  const minutes = BOUNTY.minutes[slot] ?? BOUNTY.minutes[1]!, marks = BOUNTY.marks[slot] ?? BOUNTY.marks[1]!;
  const h = lead(s), hs = heroStats(s, h), m = mobDef(h.target);
  const tempo = (mob: string) => Math.max(BOUNTY.minTempo, estimate(s, h, mob, hs).killsPerMinute);
  // Størrelsen følger det målte tempo. Før den første måling (lige når tavlen åbner) bruges et skøn for heltens mob.
  const pace = s.bounties.pace;
  const kpm = pace.kills > 0 ? Math.max(BOUNTY.minTempo, pace.kills) : tempo(h.target);
  const gpm = pace.kills > 0 ? pace.gold : kpm * m.gold * goldMult(s);
  const taken = new Set<BountyKind>(s.bounties.slots.filter((b, i) => b && i !== slot).map(b => b!.kind));
  if (avoid) taken.add(avoid);
  // Mens kæden kører, kommer tavlen ikke med det samme som et af kædens trin.
  if (!chainDone(s)) taken.add('mob');

  const make = (kind: BountyKind, need: number, ref?: string): Bounty =>
    ({ kind, need, base: bountyCount(s, kind, ref), marks, ...(ref ? { ref } : {}) });
  const list: Bounty[] = [make('kills', nice(kpm * minutes)), make('gold', nice(gpm * minutes))];
  // Opgaver, der hænger på held, er sat lidt under gennemsnittet.
  list.push(make('drops', Math.max(1, Math.round(kpm * minutes * m.drop.chance * hs.lootMult * BOUNTY.luck))));
  const fair = MOBS.filter(x => zoneOpen(s, x.zone) && (x.id === h.target || ['easy', 'fair'].includes(estimate(s, h, x.id, hs).difficulty)));
  const mob = fair[Math.floor(rand(s) * fair.length)] ?? m;
  list.push(make('mob', nice(tempo(mob.id) * minutes), mob.id));
  // Levels kommer hurtigt lige efter en ascension, så den lange plads (med flest Marks) får ikke den slags.
  const levels = minutes <= BOUNTY.levelsUpTo ? levelsIn(s, h, kpm, minutes * BOUNTY.luck) : 0;
  if (levels >= 1) list.push(make('levels', levels));
  // De korte opgaver er for korte til kister. Merges er ikke en skabelon: så kunne det betale sig at gemme items til en opgave.
  if (slot > 0) list.push(make('chests', Math.max(1, Math.round(kpm * minutes * chestChance(s) * BOUNTY.luck))));
  const free = list.filter(b => !taken.has(b.kind));
  const from = free.length ? free : list;
  return from[Math.floor(rand(s) * from.length)]!;
}

/**
 * Fylder de åbne pladser. Den første plads holder kæden, til den er slut.
 * Kaldes hvert tick, så tavlen åbner af sig selv, også mens spilleren er væk.
 */
export function fillBounties(s: GameState, ev?: GameEvent[]): void {
  if (!bountiesUnlocked(s)) return;
  const b = s.bounties, first = !bountiesStarted(s);
  for (let i = 0; i < b.slots.length; i++) {
    if (b.slots[i] || !bountySlotOpen(s, i)) continue;
    if (i === 0 && !chainDone(s)) {
      const step = BOUNTY_CHAIN[b.chain]!;
      b.slots[0] = {
        kind: step.kind, need: step.need, base: bountyCount(s, step.kind, step.ref),
        marks: b.chain < BOUNTY.chainBonusFrom ? 1 : 2, chain: b.chain,
        ...(step.ref ? { ref: step.ref } : {}), ...(step.abs ? { abs: true } : {}),
      };
    } else b.slots[i] = rollBounty(s, i);
    b.swaps[i] = swapsPerBounty(s);
  }
  if (first) ev?.push({ t: 'unlock', feature: 'bounties' });
}

/** Om Hero 2 er rekrutteret: worldens gulerod, som man får for et antal hentede bounties. */
export const heroRecruited = (s: GameState): boolean => s.bounties.claimed >= BOUNTY.recruitAt;

/**
 * Hero 2 slutter sig til, når den er rekrutteret: på level 1 på worldens første mob, med det fælles gear.
 * Kaldes også ved indlæsning, så et gem med nok hentede bounties får helten. Returnerer helten, hvis den kom nu.
 */
export function syncRecruits(s: GameState): Hero | null {
  return heroRecruited(s) && s.heroes.length < 2 ? addHero(s) : null;
}

export interface Claim {
  marks: number;
  /** Opgaven gav dobbelt (perken Gilded). */
  gilded: boolean;
  /** En plads, der åbnede på tavlen. */
  opened: number | null;
  /** Kædens sidste trin blev hentet. */
  chainDone: boolean;
  /** Det var den opgave, der rekrutterede Hero 2. */
  recruited: boolean;
}

/** Henter en opgave, der er klar: Marks tæller med det samme, og pladsen får en ny opgave. */
export function claimBounty(s: GameState, slot: number): Claim | null {
  const b = s.bounties, bounty = b.slots[slot];
  if (!bounty || !bountyDone(s, bounty)) return null;
  const chance = gildedChance(s);
  // Der slås kun med terningen, når Gilded er købt.
  const gilded = chance > 0 && rand(s) < chance;
  const marks = bounty.marks * (gilded ? BOUNTY.gilded : 1);
  b.marks += marks;
  b.earned += marks;
  const had = heroRecruited(s);
  b.claimed++;
  b.slots[slot] = null;
  let opened: number | null = null, done = false;
  if (bounty.chain !== undefined) {
    b.chain++;
    const i = BOUNTY.opens.indexOf(b.chain);
    if (i > 0) opened = i;
    done = chainDone(s);
  }
  fillBounties(s);
  const recruited = !had && heroRecruited(s);
  if (recruited) syncRecruits(s);
  return { marks, gilded, opened, chainDone: done, recruited };
}

/** En opgave kan skiftes ud, så længe den ikke er klar, ikke hører til kæden, og der er udskiftninger tilbage. */
export function canSwapBounty(s: GameState, slot: number): boolean {
  const b = s.bounties.slots[slot];
  return !!b && b.chain === undefined && (s.bounties.swaps[slot] ?? 0) > 0 && !bountyDone(s, b);
}

export function swapBounty(s: GameState, slot: number): boolean {
  if (!canSwapBounty(s, slot)) return false;
  const b = s.bounties;
  b.swaps[slot]!--;
  b.slots[slot] = rollBounty(s, slot, b.slots[slot]!.kind);
  return true;
}
