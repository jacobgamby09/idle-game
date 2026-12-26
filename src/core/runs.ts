// 20-mobs runs (Jacobs plan med Gemini 1. dec. 2026, se RUNS i data.ts): kontakten og skønnet over et run.
// Modellen bygger oven på Core Loop 2.0: hver mob i zonerne er et run på 20 mobs på ét liv, og Elites, Golden Mobs, Ascension, Mounts og
// Chests & Shards er sat på pause. Spillet har kontakten slukket, til tallene er målt og godkendt: simulatoren tænder den med --runs.
// Selve runnet ligger i kampen (combat.ts: onKill og zoneClear), det, der er åbent, i zones.ts, og Gold Shop 2.0 i shop.ts.
import { loadout, plunderGold, rushWalk, windHeal } from './ability';
import { estimate, frontierGold } from './combat';
import {
  ABILITY, ATLAS, ATLAS_NODES, BOSSES, BURROW, CARDS, CHARM, DEPTHS, HERO_BASE, LOOP2, RELICS, RUNS, SKILLS, TEMPO, ZONES,
  atlasBossId, atlasPower, idleMob, makeBoss, makeMob, mobDef, nodeLen, registerFoes, resetMineBosses, runLen, runLevel, runReward, unregisterFoes,
  type BossDef, type MobDef, type RelicDef, type SkillDef,
} from './data';
import { heroStats, type HeroStats } from './hero';
import { setLoop2 } from './loop2';
import { masteryBonus } from './mastery';
import { cooldownSpeed, relicValue } from './relics';
import { clearSpoils, goldMult, respawnTime, runStart, studyMult, vanguardShield, walkHeal, walkTime } from './shop';
import type { GameState, Hero } from './state';

/** Core Loop 2.0's egne tal, mens 20-mobs runs ligger oven i dem. */
let kept: {
  loop2: boolean; mobs: number[]; boss: number[]; zd: typeof LOOP2.zd; shop: typeof LOOP2.shop; gold: number;
  burrow: { rooms: [number, number]; boss: number }; mine: number[]; relics: [RelicDef, [number, number]][];
  tempo: { walk: number; respawn: number; speed: number }; skills: number[];
} | null = null;

/**
 * Tænder eller slukker 20-mobs runs. Kontakten tænder også Core Loop 2.0, som modellen bygger på, og lægger sin egen kurve (RUNS.mobs, boss, zd og mine),
 * sin Gold-kurve og Gold Shop 2.0's tal oven i. Slukkes den, står alt, som det gjorde før. Kaldes før et spil oprettes (og igen, når tallene i RUNS er flyttet).
 */
export function setRuns(on: boolean): void {
  if (kept) {
    const k = kept;
    kept = null;
    RUNS.on = false;
    setLoop2(false);
    Object.assign(LOOP2, { mobs: k.mobs, boss: k.boss, zd: k.zd, shop: k.shop });
    LOOP2.gold.growth = k.gold;
    BURROW.rooms = k.burrow.rooms;
    BURROW.boss = k.burrow.boss;
    DEPTHS.forEach((d, i) => { d.boss.power = k.mine[i]!; });
    for (const [r, range] of k.relics) r.range = range;
    Object.assign(TEMPO, { walk: k.tempo.walk, respawn: k.tempo.respawn });
    HERO_BASE.speed = k.tempo.speed;
    (SKILLS as SkillDef[]).forEach((d, i) => { d.step = k.skills[i]!; });
    resetMineBosses();
    if (k.loop2) setLoop2(true);
  }
  if (!on) return;
  const was = LOOP2.on;
  // Afstandene regnes fra spillets egne tal, så Core Loop 2.0's kurve tages af først.
  setLoop2(false);
  const relics = [...RELICS, CHARM].filter(r => RUNS.relics[r.id]);
  kept = {
    loop2: was, mobs: LOOP2.mobs, boss: LOOP2.boss, zd: LOOP2.zd, shop: LOOP2.shop, gold: LOOP2.gold.growth,
    burrow: { rooms: BURROW.rooms, boss: BURROW.boss }, mine: DEPTHS.map(d => d.boss.power), relics: relics.map(r => [r, r.range]),
    tempo: { walk: TEMPO.walk, respawn: TEMPO.respawn, speed: HERO_BASE.speed }, skills: SKILLS.map(d => d.step),
  };
  // En boss står RUNS.boss over zonens sidste mob. Core Loop 2.0 lægger sit tillæg oven i den afstand, spillets egne tal har, så den trækkes fra her.
  const gap = (i: number): number => { const b = BOSSES[i]!; return b.power - ZONES.find(z => z.id === b.zone)!.mobs.at(-1)!.power; };
  // Cards & Booster Packs kan have sin egen kurve (CARDS.curve), hvor kortene gør helten stærkere eller svagere, end shoppen gjorde.
  // Atlas har sine egne noder i stedet for zonernes mobs, og bosserne står på deres Landmark-noders power (atlasCurve).
  const cc = ATLAS.on ? atlasCurve() : CARDS.on ? CARDS.curve : {}, mobsP = cc.mobs ?? RUNS.mobs, bossP = cc.boss ?? RUNS.boss, zdP = { ...RUNS.zd, ...cc.zd }, mineP = cc.mine ?? RUNS.mine;
  LOOP2.mobs = [...mobsP];
  LOOP2.boss = BOSSES.map((_, i) => (bossP[i] ?? 0) - gap(i));
  LOOP2.zd = Object.fromEntries(Object.entries(zdP).filter(([id]) => id !== BURROW.id)) as typeof LOOP2.zd;
  LOOP2.shop = { ...LOOP2.shop, ...RUNS.shop };
  LOOP2.gold.growth = cc.gold ?? RUNS.gold;
  const b = zdP.burrow;
  if (b) { BURROW.rooms = [b[0], b[1]]; BURROW.boss = b[2]; }
  DEPTHS.forEach((d, i) => { d.boss.power = mineP[i] ?? d.boss.power; });
  for (const r of relics) { const range = RUNS.relics[r.id]!; r.range = [range[0], range[1]]; }
  // Early-Game Tempo & Punch: hurtigere grundtempo og skill points, der kan mærkes.
  Object.assign(TEMPO, { walk: RUNS.tempo.walk, respawn: RUNS.tempo.respawn });
  HERO_BASE.speed = RUNS.tempo.speed;
  for (const d of SKILLS as SkillDef[]) d.step = RUNS.skillStep[d.id] ?? d.step;
  resetMineBosses();
  RUNS.on = true;
  setLoop2(true);
}

/**
 * Tænder eller slukker Cards & Booster Packs (Jacobs plan 2. dec. 2026, se CARDS i data.ts og cards.ts): kortene afløser Gold-shoppen.
 * Modellen bygger oven på 20-mobs runs, så kontakten tænder dem også (og lægger kortenes kurve ind, hvis den har sin egen).
 * Slukkes den, står 20-mobs runs, som de stod: de slukkes for sig (setRuns).
 */
export function setCards(on: boolean): void {
  CARDS.on = on;
  if (on || RUNS.on) setRuns(true);
}

/**
 * Atlas: kurven, mens Atlas er tændt. Zonernes ni mobs bruges ikke (noderne har deres egne), men zonernes bosser og The Warden står på deres
 * Landmark-noders power: tillægget er afstanden fra zonens sidste mob, som setRuns regner med. Dungeons og Mine Bosserne har Atlas' egne tal.
 */
function atlasCurve(): typeof CARDS.curve {
  const mobs = CARDS.curve.mobs ?? RUNS.mobs;
  const boss = BOSSES.map((b, i) => {
    const n = ATLAS_NODES.find(x => x.boss === b.id), z = ZONES.findIndex(x => x.id === b.zone), last = mobs[z * 3 + 2] ?? 0;
    return n ? atlasPower(n) - last : CARDS.curve.boss?.[i] ?? RUNS.boss[i] ?? 0;
  });
  return { mobs, boss, zd: ATLAS.zd, mine: ATLAS.mine };
}
/** Nodernes mobs og vogtere, mens Atlas er tændt (de står i opslagene i data.ts). */
let atlasFoes: { mobs: MobDef[]; bosses: BossDef[] } | null = null;
/**
 * Tænder eller slukker Atlas (Jacobs plan 4. dec. 2026, se ATLAS i data.ts og atlas.ts): World Map = Talent Tree, og Booster Packs som drops.
 * Modellen bygger oven på Cards & Booster Packs, så kontakten tænder dem også, lægger Atlas' kurve ind og bygger nodernes mobs og vogtere
 * af kurverne, som de står lige nu. Kaldes før et spil oprettes, og igen, når tallene i ATLAS er flyttet.
 * Slukkes den, står Cards & Booster Packs, som de stod: de slukkes for sig (setCards og setRuns).
 */
export function setAtlas(on: boolean, rules: 'classic' | 'frontier' = 'classic'): void {
  if (atlasFoes) { unregisterFoes(atlasFoes.mobs, atlasFoes.bosses); atlasFoes = null; }
  ATLAS.on = on;
  ATLAS.frontier = on && rules === 'frontier';
  if (!on) { if (RUNS.on) setRuns(true); return; }
  setCards(true);
  // Frontier fordeler den tidligere sikre gearbelønning over det samme antal sejre i hver ring.
  const mobs = ATLAS_NODES.filter(n => n.size !== 'landmark').map((n): MobDef => {
    const m: MobDef = { ...makeMob(n.id, n.name, n.zone, atlasPower(n), n.drop!.slot, n.drop!.tier, n.props), look: n.look, len: nodeLen(n), ...(n.per ? { per: n.per } : {}), ...(n.xp ? { boost: n.xp } : {}) };
    if (n.size === 'small') { m.gold *= ATLAS.idle.gold; m.xp *= ATLAS.idle.xp; m.drop = { ...m.drop, chance: ATLAS.idle.drop }; }
    else { const k = ATLAS.notable.kill; m.gold *= k.gold; m.xp *= k.xp; m.drop = { ...m.drop, chance: ATLAS.frontier ? 1 / (ATLAS.gauntlet[n.band] ?? RUNS.len) : k.drop }; }
    return m;
  });
  const bosses = ATLAS_NODES.filter(n => n.size === 'landmark' && !n.boss).map((n): BossDef =>
    ({ ...makeBoss(atlasBossId(n), n.guard ?? n.name, n.zone, atlasPower(n), n.props), look: n.look }));
  registerFoes(mobs, bosses);
  atlasFoes = { mobs, bosses };
}

/** Skønnet over ét run på en mob, regnet uden tilfældighed. */
export interface RunEstimate {
  /** Kills i runnet, og om det klares 20/20. */
  kills: number;
  clears: boolean;
  /** Det trin, helten falder på (0, når runnet klares). */
  fallsAt: number;
  /** Sekunder for hele runnet, med turen ind og ventetiden efter død. */
  time: number;
  /** Gold og XP fra runnet (Clear Bonussens Gold er med, når det klares). */
  gold: number;
  xp: number;
  /** Andel af heltens liv, der er tilbage efter det sidste møde. Negativ, når den falder: andelen af runnet, den manglede. */
  left: number;
}

/**
 * Hvordan helten står til at klare et run på en mob: møde for møde fra runnets start, med mobbens level på hvert trin, helingen på turen imellem (Rest),
 * Vanguards skjold fra start og Second Wind på sin cooldown. Bruges af simulatorens bot (og senere af skærmene) til at vælge mob.
 */
export function runEstimate(s: GameState, h: Hero, mobId: string, hs: HeroStats = heroStats(s, h)): RunEstimate {
  if (idleMob(mobId)) return idleEstimate(s, h, mobId, hs);
  const m = mobDef(mobId), start = runStart(s, mobId), mb = masteryBonus(s), ab = loadout(s, h, 'zones'), ap = 1 + hs.ap, len = runLen(mobId);
  const walkT = walkTime(s, h), stepT = walkT * (ab?.rush ? 1 - Math.min(ABILITY.rush.most, rushWalk(ab.rush) * ap) : 1), heal = hs.maxHp * walkHeal(s);
  const wind = ab?.wind ? hs.maxHp * windHeal(ab.wind) * ap : 0, windCd = ABILITY.wind.cd / cooldownSpeed(s);
  const goldK = (1 + mb.gold) * goldMult(s), plunder = ab?.plunder ? 1 + plunderGold(ab.plunder) * ap : 1;
  const xpK = RUNS.xp * (1 + mb.xp) * (1 + relicValue(s, 'charm')) * studyMult(s) * (m.boost && !((s.runs.clears[mobId] ?? 0) > 0) ? m.boost : 1);
  let hp = hs.maxHp, shield = hs.maxHp * vanguardShield(s), t = walkT, windAt = 0, kills = 0, gold = 0, xp = 0, fallsAt = 0;
  for (let k = start; k <= len; k++) {
    const lv = runLevel(k, mobId), e = estimate(s, h, mobId, hs, lv);
    // En mob, helten ikke kan fælde (den heler hurtigere, end helten slår), ender runnet.
    if (!Number.isFinite(e.damageTaken)) { fallsAt = k; t += 20; hp = 0; break; }
    const absorbed = Math.min(shield, e.damageTaken), dmg = e.damageTaken - absorbed, before = hp;
    shield -= absorbed;
    hp -= dmg;
    // Second Wind slår til, når helten kommer under sin grænse, hvis den er klar.
    if (wind > 0 && t >= windAt && hp < hs.maxHp * ABILITY.wind.below) { hp = Math.min(hs.maxHp, hp + wind); windAt = t + windCd; }
    if (hp <= 0) { fallsAt = k; t += e.timeToKill * Math.min(1, before / Math.max(dmg, 1e-9)); break; }
    t += e.timeToKill;
    kills++;
    gold += m.gold * runReward(lv) * goldK * plunder;
    xp += m.xp * runReward(lv) * xpK;
    if (k < len) { t += stepT; hp = Math.min(hs.maxHp, hp + heal); }
  }
  const clears = !fallsAt;
  if (clears) gold += m.gold * runReward(runLevel(len, mobId)) * RUNS.clear.gold * (len / RUNS.len) * (ATLAS.on ? ATLAS.notable.gold : 1) * (1 + clearSpoils(s)) * goldK;
  else t += respawnTime(s);
  return { kills, clears, fallsAt, time: t, gold, xp, left: clears ? hp / hs.maxHp : -(len - start + 1 - kills) / len };
}

/**
 * Skønnet over et idle-spot (en lille node på Atlas): ét mob på ét level, som kommer igen og igen. Helten starter med fuldt liv, heler på turen mellem to kampe
 * (Rest) og falder, når mobben tager mere, end den heler. `clears` er, om den vinder den første kamp (det, der erobrer noden), og `left` er dens liv bagefter.
 * `kills`, `time`, `gold` og `xp` gælder en hel omgang: til helten falder (med ventetiden efter død), eller IDLE_FIGHTS kampe, når den kan blive stående.
 */
const IDLE_FIGHTS = 40;
function idleEstimate(s: GameState, h: Hero, mobId: string, hs: HeroStats): RunEstimate {
  const m = mobDef(mobId), mb = masteryBonus(s), ab = loadout(s, h, 'zones'), ap = 1 + hs.ap, e = estimate(s, h, mobId, hs, 1);
  const walkT = walkTime(s, h), stepT = walkT * (ab?.rush ? 1 - Math.min(ABILITY.rush.most, rushWalk(ab.rush) * ap) : 1), heal = hs.maxHp * walkHeal(s);
  if (!Number.isFinite(e.damageTaken)) return { kills: 0, clears: false, fallsAt: 1, time: walkT + 20 + respawnTime(s), gold: 0, xp: 0, left: -1 };
  const wind = ab?.wind ? hs.maxHp * windHeal(ab.wind) * ap : 0, windCd = ABILITY.wind.cd / cooldownSpeed(s);
  let hp = hs.maxHp, shield = hs.maxHp * vanguardShield(s), t = walkT, windAt = 0, kills = 0, first = -1, fell = false;
  for (let k = 0; k < IDLE_FIGHTS; k++) {
    const absorbed = Math.min(shield, e.damageTaken), dmg = e.damageTaken - absorbed, before = hp;
    shield -= absorbed;
    hp -= dmg;
    if (wind > 0 && t >= windAt && hp < hs.maxHp * ABILITY.wind.below && hp > 0) { hp = Math.min(hs.maxHp, hp + wind); windAt = t + windCd; }
    if (hp <= 0) { fell = true; t += e.timeToKill * Math.min(1, before / Math.max(dmg, 1e-9)) + respawnTime(s); break; }
    t += e.timeToKill + stepT;
    kills++;
    if (k === 0) first = hp / hs.maxHp;
    hp = Math.min(hs.maxHp, hp + heal);
  }
  const goldK = (1 + mb.gold) * goldMult(s) * (ab?.plunder ? 1 + plunderGold(ab.plunder) * ap : 1);
  const xpK = RUNS.xp * (1 + mb.xp) * (1 + relicValue(s, 'charm')) * studyMult(s);
  return { kills, clears: kills > 0, fallsAt: fell ? kills + 1 : 0, time: t, gold: kills * m.gold * (1 + frontierGold(s, mobId)) * goldK, xp: kills * m.xp * xpK, left: kills > 0 ? first : -1 };
}

/** Mini-milestones på en mob (RUNS.milestones): hvilke af dem der er hentet. De følger det bedste trin, et run på mobben har nået. */
export const runMilestones = (s: GameState, mobId: string): { at: number; done: boolean }[] =>
  RUNS.milestones.at.map(at => ({ at, done: (s.runs.best[mobId] ?? 0) >= at }));
