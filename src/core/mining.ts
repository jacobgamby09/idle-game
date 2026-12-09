// Mining (Core Loop 2.0, Jacobs plan 30. nov. 2026): en helt sendes i minen i stedet for i en zone. Alt er fælles for kontoen: helten hakker med kontoens
// Mining-tal (forge.ts), ikke sine egne, og tjener ingen XP imens. En åre har liv, og når den flækker, giver den Ore med det samme og en lille chance
// for en Gem. Sjældne møder er Rich Vein (mere liv, mere Ore, højere Gem-chance) og Crystal Geode (altid en Gem).
// Hver dybde har sin Mine Boss, som kan udfordres, når der er minet nok årer på dybden. Kampen har to faser på ét liv: først tre årer (barrikaden),
// som kun falder for Mining-tallene, mens bossen slår på helten, og så bossen selv med heltens kamptal og abilities. Sejren åbner den næste dybde.
// Banen kører i combat.ts (tickHero), som kalder herind. Tallene ligger i MINE og DEPTHS i data.ts.
import { fillSlots, gainScrolls, loadout, windHeal } from './ability';
import { isChestEnemy } from './chest';
import { estimate, soak, type GameEvent } from './combat';
import { ATLAS, DAMAGE_SPREAD, DEPTHS, LOOP2, MINE, depthDef, mineBossDef, parseVein, veinHp, veinId } from './data';
import { addGem, doubleOre, gemChance, geodeChance, mineCrit, mineDamage, mineHit, mineOpen, mineSpeed, mineWalkTime, oreYield, richChance, rollGem, wallMult } from './forge';
import { addHero, heroStats, type HeroStats } from './hero';
import { isMountEnemy } from './mount';
import { rand, randRange } from './rng';
import { walkTime } from './shop';
import type { Fight, Gem, GameState, Hero } from './state';

/** Om en dybde er åben. Dybde 1 åbner med Mining, og hver Mine Boss åbner den næste. */
export const depthOpen = (s: GameState, depth: number): boolean => mineOpen(s) && depth >= 1 && depth <= s.mine.depth;
/** Åbner Mining (første sejr i intro-dungeonen). */
export function openMine(s: GameState, ev?: GameEvent[]): boolean {
  if (s.mine.open) return false;
  s.mine.open = true;
  s.mine.depth = Math.max(1, s.mine.depth);
  ev?.push({ t: 'mineOpen' });
  return true;
}

const laneBusy = (f: Fight): boolean =>
  !!((f.next && (isMountEnemy(f.next) || isChestEnemy(f.next))) || (f.enemy && (isMountEnemy(f.enemy.id) || isChestEnemy(f.enemy.id))));

/** Om en helt kan sendes i minen (eller skifte dybde): dybden er åben, og helten farmer eller miner allerede. Et mount eller en kiste i banen tages først. */
export function canMine(s: GameState, h: Hero, depth: number): boolean {
  const f = h.fight;
  if (!depthOpen(s, depth) || f.phase === 'dead') return false;
  if (f.mode === 'mine') return !f.boss;
  return f.mode === 'farm' && !laneBusy(f);
}
/** Sender helten i minen på en dybde. Den bliver der, til den sendes tilbage (leaveMine). */
export function sendToMine(s: GameState, h: Hero, depth: number): boolean {
  if (!canMine(s, h, depth)) return false;
  const f = h.fight;
  h.mine = depth;
  f.mode = 'mine';
  f.boss = null;
  f.head = 0;
  f.echo = 0;
  f.run = 0;
  f.shield = 0;
  mineWalk(s, h);
  return true;
}
/** Sender helten tilbage til sin mob. Intet går tabt: Ores og Mining-tal er kontoens. */
export function leaveMine(s: GameState, h: Hero): boolean {
  const f = h.fight;
  if (f.mode !== 'mine' || f.boss) return false;
  h.mine = 0;
  f.mode = 'farm';
  f.run = 0;
  f.enemy = null;
  f.next = null;
  f.atk = 0;
  f.phase = 'walk';
  f.timer = walkTime(s, h);
  // Atlas (version 93): helten kommer tilbage til kortet med fuldt liv.
  if (ATLAS.on) f.hp = heroStats(s, h).maxHp;
  return true;
}

/** Turen til den næste åre. Her afgøres det også, om den er en Rich Vein eller en Geode. */
export function mineWalk(s: GameState, h: Hero): void {
  const f = h.fight;
  f.enemy = null;
  f.phase = 'walk';
  f.timer = mineWalkTime(s);
  f.atk = 0;
  const depth = Math.max(1, Math.min(h.mine || 1, s.mine.depth)), r = rand(s), rich = richChance(s), geode = geodeChance(s);
  f.next = veinId(depth, r < geode ? 'geode' : r < geode + rich ? 'rich' : 'vein');
}
/** Stiller en åre i banen. */
export function mineSpawn(f: Fight, id: string): void {
  const v = parseVein(id), hp = veinHp(v.depth, v.kind);
  f.enemy = { id, hp, maxHp: hp, atk: 0, t: 0, hits: 0 };
  f.phase = 'fight';
  f.atk = 0;
}

/**
 * Helten hakker på åren i banen med kontoens Mining-tal. Returnerer 'broken', når en almindelig åre er flækket (Ore og måske en Gem er givet),
 * 'boss', når barrikadens sidste åre er væk (så træder Mine Bossen frem), og 'dead', når bossen har fældet helten bag barrikaden.
 */
export function tickVein(s: GameState, h: Hero, hs: HeroStats, dt: number, ev?: GameEvent[]): 'broken' | 'boss' | 'dead' | null {
  const f = h.fight, e = f.enemy!, v = parseVein(e.id);
  // Barricade Breaker gælder kun barrikadens årer, og Pickaxe Crit alle hug. Der slås kun med terningen, når der er en chance.
  const dmg = mineDamage(s) * (v.kind === 'wall' ? wallMult(s) : 1), crit = mineCrit(s);
  f.atk += mineSpeed(s) * dt;
  while (f.atk >= 1 && e.hp > 0) {
    f.atk -= 1;
    const big = crit.chance > 0 && rand(s) < crit.chance;
    const d = dmg * randRange(s, 1 - DAMAGE_SPREAD, 1 + DAMAGE_SPREAD) * (big ? crit.mult : 1);
    e.hp -= d;
    e.hits++;
    const hit: GameEvent & { t: 'hit' } = { t: 'hit', hero: h.id, dmg: d };
    if (big) hit.crit = true;
    ev?.push(hit);
  }
  if (v.kind === 'wall' && f.boss) {
    if (e.hp <= 0) {
      f.wall = (f.wall ?? 1) - 1;
      if (f.wall <= 0) return 'boss';
      mineSpawn(f, e.id);
      return null;
    }
    // Bossen slår på helten hen over barrikaden. Heltens Armor gælder, men den kan ikke slå igen, før årerne er væk.
    const b = mineBossDef(f.boss), taken = soak(b.dmg, hs.block);
    f.foeAtk = (f.foeAtk ?? 0) + b.speed * dt;
    while (f.foeAtk >= 1 && f.hp > 0) {
      f.foeAtk -= 1;
      f.hp -= taken;
      ev?.push({ t: 'hurt', hero: h.id, dmg: taken });
    }
    return f.hp <= 0 ? 'dead' : null;
  }
  if (e.hp > 0) return null;
  const m = s.mine, i = v.depth - 1;
  // Ore regnes med decimaler og udbetales i hele stykker, så Ore Yield tæller fra første level.
  // Double Ore: en chance for, at åren giver dobbelt.
  const dbl = doubleOre(s), twice = dbl > 0 && rand(s) < dbl;
  m.carry[i] = (m.carry[i] ?? 0) + oreYield(s) * (v.kind === 'rich' ? MINE.rich.ore : 1) * (twice ? 2 : 1);
  const ore = Math.floor(m.carry[i]!);
  m.carry[i]! -= ore;
  m.ores[i] = (m.ores[i] ?? 0) + ore;
  m.mined[i] = (m.mined[i] ?? 0) + ore;
  m.veins[i] = (m.veins[i] ?? 0) + 1;
  if (v.kind === 'rich') m.found.rich++;
  if (v.kind === 'geode') m.found.geodes++;
  const done: GameEvent & { t: 'vein' } = { t: 'vein', hero: h.id, depth: v.depth, kind: v.kind, ore };
  if (twice) done.double = true;
  const chance = v.kind === 'geode' ? 1 : gemChance(s) * (v.kind === 'rich' ? MINE.rich.gem : 1);
  if (rand(s) < chance) {
    done.gem = rollGem(s, v.depth);
    done.kept = addGem(s, done.gem);
  }
  ev?.push(done);
  return 'broken';
}

// ---------- Mine Bosser ----------
/**
 * locked: dybden er ikke åben
 * veins: der er ikke minet nok årer på dybden endnu
 * ready: kan udfordres
 * defeated: klaret (den næste dybde er åben)
 */
export type MineBossStatus = 'locked' | 'veins' | 'ready' | 'defeated';
export function mineBossStatus(s: GameState, depth: number): MineBossStatus {
  const d = depthDef(depth);
  if (s.defeated[d.boss.id]) return 'defeated';
  if (!depthOpen(s, depth)) return 'locked';
  return (s.mine.veins[depth - 1] ?? 0) >= d.veins ? 'ready' : 'veins';
}
/** Om en helt kan udfordre dybdens boss nu: fra sin mob eller fra minen, i live, og uden at en anden helt er i gang med den. */
export function canChallengeMineBoss(s: GameState, h: Hero, depth: number): boolean {
  const f = h.fight, id = depthDef(depth).boss.id;
  if (mineBossStatus(s, depth) !== 'ready' || f.phase === 'dead') return false;
  if (f.mode === 'mine' ? !!f.boss : f.mode !== 'farm' || laneBusy(f)) return false;
  return !s.heroes.some(x => x.fight.mode === 'mine' && x.fight.boss === id);
}
/** Starter et forsøg mod dybdens boss med fuldt liv: først barrikaden. Dør helten, er forsøget slut, og alt står med fuldt liv næste gang. */
export function challengeMineBoss(s: GameState, h: Hero, depth: number): boolean {
  if (!canChallengeMineBoss(s, h, depth)) return false;
  const f = h.fight;
  f.mode = 'mine';
  f.boss = depthDef(depth).boss.id;
  f.wall = MINE.wall.veins;
  f.foeAtk = 0;
  f.hp = heroStats(s, h).maxHp;
  f.next = null;
  f.head = 0;
  f.echo = 0;
  mineSpawn(f, veinId(depth, 'wall'));
  s.mine.attempts++;
  return true;
}
/** Mine Bossen er faldet: den næste dybde åbner, og første gang giver den en Gem fra sin dybde og Scrolls. Den, der kalder, sender helten videre. */
export function mineBossWin(s: GameState, h: Hero, ev?: GameEvent[]): void {
  const f = h.fight, b = mineBossDef(f.boss!), first = !s.defeated[b.id];
  s.defeated[b.id] = true;
  const done: GameEvent & { t: 'mineBoss' } = { t: 'mineBoss', hero: h.id, boss: b.id, won: true };
  if (first) {
    s.mine.depth = Math.min(DEPTHS.length, Math.max(s.mine.depth, b.depth + 1));
    done.gem = rollGem(s, b.depth);
    done.kept = addGem(s, done.gem);
    gainScrolls(s, LOOP2.scrolls.mine[b.depth - 1] ?? 0, 'boss');
  }
  ev?.push(done);
  // Den første Mine Boss giver Hero 2 (Jacobs valg 1. dec. 2026): Mining er en del af vejen frem, og mønstret gentages med senere modes.
  // Atlas: Hero 2 har sin egen Landmark-node på kortet.
  if (!ATLAS.on && first && b.depth === 1 && s.heroes.length < 2) {
    const hero = addHero(s);
    fillSlots(s, hero);
    ev?.push({ t: 'recruit', hero: hero.id });
  }
  f.boss = null;
  f.wall = 0;
}
/** Helten faldt (bag barrikaden eller til bossen): forsøget er slut. `wall` er de årer, der stod tilbage, og `left` andelen af bossens liv. */
export function mineBossLose(s: GameState, h: Hero, ev?: GameEvent[]): void {
  const f = h.fight;
  if (!f.boss) return;
  const wall = f.wall ?? 0, e = f.enemy;
  ev?.push({ t: 'mineBoss', hero: h.id, boss: f.boss, won: false, wall, left: wall > 0 || !e ? 1 : Math.max(0, Math.min(1, e.hp / e.maxHp)) });
  f.boss = null;
  f.wall = 0;
}
/**
 * Hvordan helten står til at klare dybdens boss, regnet uden tilfældighed: sekunderne bag barrikaden med kontoens Mining-tal, og andelen af heltens liv,
 * der er tilbage, når bossen er faldet (negativ, når helten falder). Second Wind tæller med én gang, som i et bossforsøg.
 */
export function mineBossClear(s: GameState, h: Hero, depth: number): { wall: number; left: number } {
  const hs = heroStats(s, h), b = depthDef(depth).boss;
  const swings = Math.ceil(veinHp(depth, 'wall') / mineHit(s, true) - 1e-9) * MINE.wall.veins, wall = swings / mineSpeed(s);
  const taken = Math.floor(wall * b.speed + 1e-9) * soak(b.dmg, hs.block);
  if (!(taken < hs.maxHp)) return { wall, left: (hs.maxHp - taken) / hs.maxHp - 1 };
  const e = estimate(s, h, b.id, hs);
  if (!Number.isFinite(e.damageTaken)) return { wall, left: -1 };
  const ab = loadout(s, h, 'zones'), wind = ab?.wind ? hs.maxHp * windHeal(ab.wind) * (1 + hs.ap) : 0;
  return { wall, left: (hs.maxHp + wind - taken - e.damageTaken) / hs.maxHp };
}

/** En Gem til visning og til loggen, fx "Ruby T1 78%". */
export const gemLabel = (g: Gem): string => `${g.id} T${g.tier} ${Math.round(g.q * 100)}%`;
