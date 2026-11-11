import {
  DAMAGE_SPREAD, RESPAWN_TIME, WALK_REGEN, WALK_TIME,
  ASCENSION_UNLOCK_LEVEL, bossDef, mobDef, xpMult, BOSSES, type EnemyStats,
} from './data';
import { addItems } from './gear';
import { xpBoost } from './ascension';
import { gainXp, heroStats, type HeroStats } from './hero';
import { addMastery, masteryBonus } from './mastery';
import { rand, randRange } from './rng';
import { itemKey, type Fight, type GameState, type Hero, type ItemKey } from './state';

/** Hændelser fra kampen. UI'et bruger dem til flydende tal, toasts og lyd. */
export type GameEvent =
  | { t: 'hit'; hero: string; dmg: number }
  | { t: 'hurt'; hero: string; dmg: number }
  /** `xp` er det, helten faktisk fik, efter level-forskellen og XP-boostet fra ascension er regnet med. */
  | { t: 'kill'; hero: string; mob: string; xp: number; gold: number; drop: ItemKey | null }
  | { t: 'levelUp'; hero: string; level: number }
  /** Sendes af UI'et, når spilleren ascender en helt (se ascension.ts). */
  | { t: 'ascend'; hero: string; essence: number; count: number }
  /** En mekanik er blevet låst op, fx ascension, første gang en helt når det krævede level. */
  | { t: 'unlock'; feature: 'ascension' | 'mastery' }
  /** Et trofæ har nået et nyt trin (se mastery.ts). */
  | { t: 'trophy'; id: string; tier: number }
  /** Et drop gav en ny bedste tier i en slot. (En merge returnerer den nye tier direkte.) */
  | { t: 'newTier'; slot: string; tier: number }
  | { t: 'death'; hero: string }
  | { t: 'bossWin'; hero: string; boss: string }
  | { t: 'bossLose'; hero: string; boss: string };

const BOSS_IDS = new Set(BOSSES.map(b => b.id));

/** Tal for en mob eller boss. */
export function enemyStats(id: string): EnemyStats & { name: string } {
  return BOSS_IDS.has(id) ? bossDef(id) : mobDef(id);
}

export function spawn(f: Fight, id: string): void {
  const e = enemyStats(id);
  f.enemy = { id, hp: e.hp, maxHp: e.hp, atk: 0 };
  f.phase = 'fight';
  f.atk = 0;
}

function walk(f: Fight): void {
  f.enemy = null;
  f.phase = 'walk';
  f.timer = WALK_TIME;
  f.atk = 0;
}

/** Fremskriver én helts kamp med dt sekunder. */
export function tickHero(s: GameState, h: Hero, dt: number, ev?: GameEvent[]): void {
  const hs = heroStats(s, h);
  const f = h.fight;
  if (f.hp > hs.maxHp) f.hp = hs.maxHp;

  if (f.phase === 'dead') {
    f.timer -= dt;
    if (f.timer <= 0) { f.hp = hs.maxHp; walk(f); }
    return;
  }

  if (f.phase === 'walk') {
    f.hp = Math.min(hs.maxHp, f.hp + hs.maxHp * WALK_REGEN * dt);
    f.timer -= dt;
    if (f.timer <= 0) spawn(f, f.mode === 'boss' && f.boss ? f.boss : h.target);
    return;
  }

  const e = f.enemy;
  if (!e) { walk(f); return; }
  const def = enemyStats(e.id);

  f.atk += hs.speed * dt;
  while (f.atk >= 1 && e.hp > 0) {
    f.atk -= 1;
    const d = hs.damage * randRange(s, 1 - DAMAGE_SPREAD, 1 + DAMAGE_SPREAD);
    e.hp -= d;
    ev?.push({ t: 'hit', hero: h.id, dmg: d });
  }
  if (e.hp <= 0) {
    if (f.mode === 'boss') bossWin(s, h, ev);
    else onKill(s, h, hs, ev);
    return;
  }

  e.atk += def.speed * dt;
  while (e.atk >= 1 && f.hp > 0) {
    e.atk -= 1;
    f.hp -= def.dmg;
    ev?.push({ t: 'hurt', hero: h.id, dmg: def.dmg });
  }
  if (f.hp <= 0) die(s, h, ev);
}

/** XP, guld og loot tæller med det samme. */
function onKill(s: GameState, h: Hero, hs: HeroStats, ev?: GameEvent[]): void {
  const f = h.fight;
  const m = mobDef(f.enemy!.id);
  s.kills[m.id] = (s.kills[m.id] ?? 0) + 1;
  s.lifetime.kills++;
  if (s.lifetime.kills === 1) ev?.push({ t: 'unlock', feature: 'mastery' });
  const mb = masteryBonus(s);
  const gold = m.gold * (1 + mb.gold);
  s.gold = s.gold.add(gold);

  let drop: ItemKey | null = null;
  if (rand(s) < m.drop.chance * hs.lootMult) {
    drop = itemKey(m.drop.slot, m.drop.tier);
    const before = s.gear[m.drop.slot].best;
    addItems(s, m.drop.slot, m.drop.tier);
    s.lifetime.drops++;
    if (s.gear[m.drop.slot].best > before) ev?.push({ t: 'newTier', slot: m.drop.slot, tier: m.drop.tier });
  }
  // Kun XP afhænger af level-forskellen og heltens ascension. Gold og drops er de samme for alle.
  const xp = m.xp * xpMult(h.level, m.level) * xpBoost(h) * (1 + mb.xp);
  ev?.push({ t: 'kill', hero: h.id, mob: m.id, xp, gold, drop });
  addMastery(s, 'mob:' + m.id, ev);

  const levels = gainXp(h, xp);
  for (let i = levels - 1; i >= 0; i--) ev?.push({ t: 'levelUp', hero: h.id, level: h.level - i });
  if (h.level > s.lifetime.maxLevel) {
    const before = s.lifetime.maxLevel;
    s.lifetime.maxLevel = h.level;
    if (before < ASCENSION_UNLOCK_LEVEL && h.level >= ASCENSION_UNLOCK_LEVEL) ev?.push({ t: 'unlock', feature: 'ascension' });
  }
  walk(f);
}

function bossWin(s: GameState, h: Hero, ev?: GameEvent[]): void {
  const f = h.fight, id = f.boss!;
  s.defeated[id] = true;
  ev?.push({ t: 'bossWin', hero: h.id, boss: id });
  // Bosser er ikke en del af mastery endnu, men tælles, så de kan blive det, når de kan slås flere gange.
  s.mastery.bosses[id] = (s.mastery.bosses[id] ?? 0) + 1;
  // Belønningen (premium currency og mekanik-currency) kommer, når den er besluttet.
  f.mode = 'farm';
  f.boss = null;
  walk(f);
}

function die(s: GameState, h: Hero, ev?: GameEvent[]): void {
  const f = h.fight;
  s.lifetime.deaths++;
  ev?.push({ t: 'death', hero: h.id });
  if (f.mode === 'boss' && f.boss) ev?.push({ t: 'bossLose', hero: h.id, boss: f.boss });
  f.mode = 'farm';
  f.boss = null;
  f.hp = 0;
  f.enemy = null;
  f.atk = 0;
  f.phase = 'dead';
  f.timer = RESPAWN_TIME;
}

// ---------- vurdering af sværhedsgrad ----------

export type Difficulty = 'easy' | 'fair' | 'hard' | 'deadly';

export interface Estimate {
  /** Sekunder pr. kamp. */
  timeToKill: number;
  /** Skade, helten tager i én kamp. */
  damageTaken: number;
  /** Om helten vinder en enkelt kamp fra fuldt liv. Afgør et bossforsøg. */
  wins: boolean;
  /** Forventede kills pr. minut med gang, heling og dødsfald regnet med. */
  killsPerMinute: number;
  difficulty: Difficulty;
}

/** Regner (uden tilfældighed) på, hvordan helten klarer sig mod en mob eller boss. */
export function estimate(s: GameState, h: Hero, enemyId: string, hs: HeroStats = heroStats(s, h)): Estimate {
  const e = enemyStats(enemyId);
  const hits = Math.ceil(e.hp / hs.damage);
  const timeToKill = hits / hs.speed;
  const damageTaken = Math.floor(timeToKill * e.speed) * e.dmg;
  const wins = damageTaken < hs.maxHp;
  if (!wins) return { timeToKill, damageTaken, wins, killsPerMinute: 0, difficulty: 'deadly' };

  const cycle = timeToKill + WALK_TIME;
  const net = damageTaken - hs.maxHp * WALK_REGEN * WALK_TIME;
  if (net <= 0) {
    return { timeToKill, damageTaken, wins, killsPerMinute: 60 / cycle, difficulty: damageTaken < hs.maxHp * 0.25 ? 'easy' : 'fair' };
  }
  // Helten taber lidt liv pr. kamp og dør til sidst. Så går der respawn-tid.
  const fights = Math.floor((hs.maxHp - damageTaken) / net) + 1;
  const time = fights * cycle + timeToKill * 0.5 + RESPAWN_TIME + WALK_TIME;
  return { timeToKill, damageTaken, wins, killsPerMinute: (60 * fights) / time, difficulty: fights >= 20 ? 'fair' : 'hard' };
}
