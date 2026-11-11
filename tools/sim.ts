// Simulator: spiller kernen igennem i Node med en simpel "bot", så tempoet kan tunes.
// Brug: npm run sim -- [timer] [--every=sek] [--seed=n] [--heroes=n] [--stall=sek] [--quiet]
//   timer     hvor længe der simuleres (standard 8)
//   --every   hvor tit botten kigger forbi og merger, tager bosser og vælger mobs (standard 120 sek)
//   --heroes  antal helte fra start (standard 1)
//   --stall   botten ascender en helt, når den ikke er steget i level i så mange sekunder (standard 600, 0 slår det fra)
import {
  BOSSES, MAX_TIER, MOBS, SLOTS, TRAITS,
  addHero, advance, ascend, ascendGain, bossDef, bossStatus, buyTrait, canAscend, canBuyTrait, canMerge, challenge, estimate, traitCost, xpBoost,
  fmt, heroStats, merge, mobDef, newGame, openZones, reqProgress, setTarget, xpMult,
  type GameEvent, type GameState, type Hero,
} from '../src/core/index';

// ---------- argumenter ----------
const args = process.argv.slice(2);
const flag = (name: string, def: number) => {
  const a = args.find(x => x.startsWith(`--${name}=`));
  return a ? Number(a.split('=')[1]) : def;
};
const hours = Number(args.find(a => !a.startsWith('--')) ?? 8);
const every = flag('every', 120);
const seed = flag('seed', 1);
const heroCount = flag('heroes', 1);
const stall = flag('stall', 600);
const quiet = args.includes('--quiet');
if (!(hours > 0) || !(every > 0)) {
  console.error('Brug: npm run sim -- [timer] [--every=sek] [--seed=n] [--heroes=n]');
  process.exit(1);
}

// ---------- botten ----------
/** Hvornår hver helt sidst steg i level. Botten ascender, når en helt er gået i stå. */
const lastLevelUp = new Map<string, number>();

/**
 * Ascension: helten ascender, når den ikke er steget i level i `stall` sekunder, og det giver mindst 5 Essence.
 * Botten venter, hvis en boss er klar, og helten ville vinde over den.
 */
function tryAscend(s: GameState): void {
  if (stall <= 0) return;
  for (const h of s.heroes) {
    if (!canAscend(h) || ascendGain(h) < 5) continue;
    if (s.time - (lastLevelUp.get(h.id) ?? 0) < stall) continue;
    if (BOSSES.some(b => bossStatus(s, b.id) === 'ready' && estimate(s, h, b.id).wins)) continue;
    const gain = ascend(s, h);
    lastLevelUp.set(h.id, s.time);
    mark(s, `${h.name} ascender fra Lv ${levelBefore(h, gain)} (+${gain} Essence, XP ×${xpBoost(h).toFixed(2)})`);
  }
}
/** Det level, en given Essence svarer til. Kun til loggen. */
function levelBefore(_h: Hero, gain: number): number {
  return Math.floor(10 + Math.sqrt(gain * 10));
}

/** Køber den billigste trait, helten har råd til, igen og igen. */
function buyTraits(s: GameState): void {
  for (const h of s.heroes) {
    for (;;) {
      const options = TRAITS.filter(t => canBuyTrait(h, t.id)).sort((a, b) => traitCost(h, a.id) - traitCost(h, b.id));
      if (!options.length) break;
      buyTrait(h, options[0]!.id);
    }
  }
}

function mergeEverything(s: GameState) {
  let n = 0;
  for (const sl of SLOTS) for (let t = 1; t < MAX_TIER; t++) while (canMerge(s, sl.id, t)) { merge(s, sl.id, t); n++; }
  return n;
}

/** Den første boss, der mangler kills. */
function currentGoal(s: GameState) {
  return BOSSES.find(b => bossStatus(s, b.id) === 'requirements');
}

function chooseTargets(s: GameState) {
  const mobs = openZones(s).flatMap(z => z.mobs);
  const goal = currentGoal(s);
  const taken = new Set<string>();
  for (const h of s.heroes) {
    if (h.fight.mode === 'boss') continue;
    const hs = heroStats(s, h);
    const options = mobs
      .map(m => ({ m, e: estimate(s, h, m.id, hs) }))
      .filter(o => o.e.killsPerMinute > 0);
    if (!options.length) continue;

    let pick = undefined as (typeof options)[number] | undefined;
    if (goal) {
      // Farm den mob i målet, der tager længst tid at få på plads.
      const unmet = reqProgress(s, goal.id).filter(r => !r.done && !taken.has(r.mob));
      let worst = -1;
      for (const r of unmet) {
        const o = options.find(x => x.m.id === r.mob);
        if (!o) continue;
        const t = (r.need - r.kills) / o.e.killsPerMinute;
        if (t > worst) { worst = t; pick = o; }
      }
    }
    // Ellers: mest XP pr. minut.
    const xpRate = (o: (typeof options)[number]) => o.m.xp * xpMult(h.level, o.m.level) * o.e.killsPerMinute;
    if (!pick) pick = options.reduce((a, b) => (xpRate(b) > xpRate(a) ? b : a));
    taken.add(pick.m.id);
    if (h.target !== pick.m.id) setTarget(s, h, pick.m.id);
  }
}

function tryBosses(s: GameState) {
  for (const b of BOSSES) {
    if (bossStatus(s, b.id) !== 'ready') continue;
    const hero = s.heroes
      .filter(h => h.fight.mode !== 'boss' && h.fight.phase !== 'dead')
      .find(h => estimate(s, h, b.id).wins);
    if (hero) challenge(s, hero, b.id);
  }
}

// ---------- kørsel ----------
const fmtTime = (sec: number) => {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  return h ? `${h}t ${String(m).padStart(2, '0')}m` : `${m}m ${String(Math.floor(sec % 60)).padStart(2, '0')}s`;
};
const log: string[] = [];
const mark = (s: GameState, text: string) => log.push(`${fmtTime(s.time).padStart(8)}  ${text}`);

const s = newGame(seed);
for (let i = 1; i < heroCount; i++) addHero(s, `Hero ${i + 1}`);
const end = hours * 3600;
let bossFails = 0;
const t0 = performance.now();

while (s.time < end) {
  const ev: GameEvent[] = [];
  advance(s, Math.min(every, end - s.time), undefined, ev);
  // Hændelserne samles pr. besøg, så milepæle får besøgets tidspunkt.
  for (const e of ev) {
    if (e.t === 'bossWin') mark(s, `★ ${bossDef(e.boss).name} klaret`);
    if (e.t === 'bossLose') bossFails++;
    if (e.t === 'levelUp') lastLevelUp.set(e.hero, s.time);
    if (e.t === 'levelUp' && e.level % 10 === 0) mark(s, `${s.heroes.find(h => h.id === e.hero)!.name} Lv ${e.level}`);
    if (e.t === 'newTier') mark(s, `${e.slot} T${e.tier} (drop)`);
  }
  const bestBefore = Object.fromEntries(SLOTS.map(sl => [sl.id, s.gear[sl.id].best]));
  mergeEverything(s);
  for (const sl of SLOTS) if (s.gear[sl.id].best > bestBefore[sl.id]!) mark(s, `${sl.id} T${s.gear[sl.id].best} (merge)`);
  tryBosses(s);
  tryAscend(s);
  buyTraits(s);
  chooseTargets(s);
}
const ms = performance.now() - t0;

// ---------- rapport ----------
console.log(`\nSimulering: ${hours} t, seed ${seed}, botten kigger forbi hver ${every} s, ${heroCount} helt(e). Tog ${ms.toFixed(0)} ms.\n`);
if (!quiet) {
  console.log('Milepæle');
  console.log(log.join('\n') || '  (ingen)');
  console.log();
}
console.log('Slutstatus');
for (const h of s.heroes) {
  const hs = heroStats(s, h);
  const m = mobDef(h.target);
  const a = h.ascension;
  console.log(`  ${h.name}: ${a.count} ascensions · Essence ${a.essence} (optjent ${a.earned}) · XP ×${xpBoost(h).toFixed(2)} · ${TRAITS.map(t => `${t.name} ${a.traits[t.id]}/${t.max}`).join(' · ')}`);
  console.log(`  ${h.name} Lv ${h.level} · Dmg ${fmt(hs.damage)} · HP ${fmt(hs.maxHp)} · ${hs.speed.toFixed(2)}/s · farmer ${m.name} (Lv ${m.level}, XP ×${xpMult(h.level, m.level).toFixed(1)})`);
}
console.log('  Gear:  ' + SLOTS.map(sl => {
  const g = s.gear[sl.id];
  const stash = g.stash.map((n, t) => (n ? `T${t}×${n}` : '')).filter(Boolean).join(' ');
  return `${sl.name} T${g.best}${stash ? ` [${stash}]` : ''}`;
}).join(' · '));
console.log(`  Gold ${fmt(s.gold)} · kills ${fmt(s.lifetime.kills)} · dødsfald ${s.lifetime.deaths} · bossforsøg ${s.lifetime.bossAttempts} (${bossFails} tabt) · drops ${fmt(s.lifetime.drops)}`);
console.log('  Kills: ' + MOBS.filter(m => s.kills[m.id]).map(m => `${m.name} ${fmt(s.kills[m.id]!)}`).join(' · '));
const goal = currentGoal(s);
if (goal) console.log(`  Næste mål: ${goal.name} (${reqProgress(s, goal.id).map(r => `${mobDef(r.mob).name} ${r.kills}/${r.need}`).join(', ')})`);
else {
  const ready = BOSSES.find(b => bossStatus(s, b.id) === 'ready');
  if (ready) console.log(`  Næste mål: ${ready.name} er klar, men helten er for svag`);
}
