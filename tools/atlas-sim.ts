// Atlas-simulatoren: spiller Atlas (World Map = Talent Tree, se ATLAS i data.ts og atlas.ts) igennem i Node med en bot, så kortet og balancen kan måles.
// Brug: npm run atlas -- [timer] [--every=sek] [--seed=n] [--seeds=n] [--probe] [--quiet] [--json]
//   timer      hvor længe der simuleres (standard 24)
//   --every    hvor tit botten kigger forbi (standard 120 sek; 1800 er en spiller, der kigger forbi hver halve time)
//   --seeds=12 kører seed 1 til 12 hver for sig (parallelt) og skriver én samlet rapport med medianer og spænd
//   --probe    måler hvert 10. minut, hvor stærk en lille node, en Notable og en vogter højst må være, for at helten lige kan klare dem,
//              hvor stærk hver Dungeon og Mine Boss højst må være, og hvor meget Gold der tjenes pr. minut. Til at lægge ATLAS' kurver.
//   --pace     kalibrering: hver nodes styrke sættes undervejs til det, helten lige kan klare på nodens tidspunkt (`at`), så kortet følger sin tidsplan.
//              Resultatet (kurver, priser, Landmarks' tillæg, Dungeons og Mine Bosser) skrives med --out og lægges i ATLAS i data.ts.
//   --miner=rel:0.6|second|half|none  hvornår Hero 2 står i minen (standard: når den har 60 % af den andens level), --solomine=0.4 andelen for én helt
//   --margin=0.1   den andel liv, botten kræver tilbage, før den angriber en ny node
//   --cshift=small:0.5,notable:0,landmark:-0.3   flytter en hel kurve et antal trin i power
//   --adj=brute:0.4,warden:-1   flytter en enkelt nodes power
//   --rate=1.5     ganger alle priser på kortet, --rmin=small:4:20:100,notable:15:80:300 er minutterne pr. trin
//   --psmall, --pnotable, --pdungeon, --pfocused   chancen for en Booster Pack pr. kilde
//   --zd=crypt:6.5:7.5:8   en Dungeons power (første rum, sidste rum, boss), --mine=8.3,14.6,17.7 er Mine Bossernes
//   --queue=3      rute-køen (kernens egen, ATLAS.queue): botten lægger op til 3 noder i kø efter den, helten sendes til (dem, den stod til at klare ved besøget).
//                  Standard er 3 (siden version 92 erobres en lille node med ét kill, så et niveau ryddes i ét stræk).
//   --nshare=3     hvert N. besøg farmer helten en Notable (Keys og Booster Packs dropper kun dér), ellers de små noder (XP, Gold og gear)
//   --idle=drop:0.1,gold:1.8,xp:1   de små noders dropchance og faktorer på Gold og XP, --nkey=5 og --pnotable=0.03 er Notables' Key-faktor og pack-chance
//   --lvl=0.04,0.024   den faste bonus pr. level til Damage og Health
//   --nkill=gold:0.4,xp:0.8,drop:0   det, en Notables mobs giver pr. kill i forhold til en almindelig mob
//   --gladeper=5   hvor mange møder startnodens mob står på hvert level (standard er nodens eget tal), --at=brook:5,wolfrun:7 flytter en nodes tidspunkt
//   --nonotable    botten farmer ikke Notables for deres bonus (til sammenligning)
//   --route=east|west   botten holder sig til den ene arm i bånd 2 og 3
//   --tval=1.5     ganger alt, talenterne giver, --nogold lader botten aldrig løfte en node (til sammenligning)
// Botten erobrer den letteste node, den står til at klare, går en anden vej, når en node er for hård, løfter noder og The Forge for Gold (det billigste først),
// åbner sine Booster Packs, vælger deck og abilities, miner, tager Dungeons og udfordrer en Landmark-nodes vogter, når skønnet siger, at den vinder.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  ABILITIES, ATLAS, ATLAS_NODES, curveAt, CARDS, CARD_LIST, CARD_RARITIES, CARD_SETS, DEPTHS, FORGE, KEYSTONES, MAX_TIER, MINE, MINE_UPS, RUNS, SKILLS, SLOTS, ZD, ZDUNGEONS, BURROW,
  abilitiesUnlocked, abilityCost, abilitySlots, addPoint, advance, atlasBossId, atlasConquered, atlasFrontier, atlasNode, atlasSteps, autoOpen, bossStatus, buyMineUp,
  canBuyMineUp, canChallengeMineBoss, canForge, canMerge, canOpenPack, canUpgradeAbility, canUpgradeNode, cardFx, cardLevel, cardOwned, cardsReady, cardsUnlocked,
  challenge, challengeMineBoss, conquered, deck, deckLocked, deckSlots, depthDef, doubleOre, enterDelve, estimate, fmt, forge, forgeCost, forgeLevel, heroStats,
  idleMob, leaveMine, makeBoss, makeMob, merge, mergeCap, mineBossClear, mineBossStatus, mineHit, mineOpen, mineSpeed, mineUpCost, mineUpPrice, mineWalkTime, newGame, nodeCost, nodeLen, nodeOpen,
  nodeRank, openMobs, openPack, clearQueue, queueNode, oreYield, pointsFree, pointsSpent, registerFoes, resetMineBosses, resetZd, richChance, runEstimate, runLen, sendToMine, setAtlas, setAuto,
  setDeck, setTarget, skillRoom, slotsOf, socketGem, socketOpen, totalHeroLevels, unregisterFoes, upgradeAbility, upgradeCard, upgradeNode, veinHp, zdClear, zdFree,
  zdOpen, zdWait, zdWins,
  type AbilityId, type AbilitySet, type AtlasNode, type AtlasSize, type CardId, type CardStat, type GameEvent, type GameState, type GemId, type Hero, type KeystoneId,
  type PackId, type PackSource, type RunEstimate, type ZdId,
} from '../src/core/index';

// ---------- argumenter ----------
const args = process.argv.slice(2);
const num = (name: string, def: number): number => { const a = args.find(x => x.startsWith(`--${name}=`)); return a ? Number(a.split('=')[1]) : def; };
const str = (name: string): string | undefined => args.find(a => a.startsWith(`--${name}=`))?.split('=')[1];
const has = (name: string): boolean => args.includes('--' + name);
const hours = Number(args.find(a => !a.startsWith('--')) ?? 24);
const every = num('every', 120), seed = num('seed', 1), seeds = num('seeds', 0);
const quiet = has('quiet'), asJson = has('json'), pace = has('pace'), probeOn = has('probe') || pace, noGold = has('nogold');
const minerPolicy = str('miner') ?? 'rel:0.6', soloShare = num('solomine', 0.4), MARGIN = num('margin', 0.1), QUEUE = Math.min(ATLAS.queue, num('queue', ATLAS.queue)), ROUTE = str('route'), noNotable = has('nonotable'), NSHARE = Math.max(1, num('nshare', 3));
/** --route=east|west: botten holder sig til den ene arm i bånd 2 og 3 og rører ikke den anden (til sammenligning: hvad koster det ikke at udforske?). */
const offRoute = (n: AtlasNode): boolean => !!ROUTE && (n.band === 2 || n.band === 3) && Math.abs(n.x) > 0.5 && (n.x > 0) !== (ROUTE === 'east');

// --tune=fil.json lægger et helt sæt tal ind (kurverne, priserne, pack-chancerne, Dungeons, Mine Bosser og enkelte noders adj og at), til kalibreringen.
{
  const file = str('tune');
  if (file) {
    const j = JSON.parse(readFileSync(file, 'utf8')) as { curve?: Record<AtlasSize, number[][]>; rate?: number[][]; minutes?: Record<'small' | 'notable', number[]>; floor?: Record<'small' | 'notable', number[]>;
      packs?: Partial<typeof ATLAS.packs>; zd?: Record<string, [number, number, number]>; mine?: number[]; adj?: Record<string, number>; at?: Record<string, number> };
    if (j.curve) Object.assign(ATLAS.curve, j.curve);
    if (j.rate) ATLAS.cost.rate = j.rate as [number, number][];
    if (j.minutes) Object.assign(ATLAS.cost.minutes, j.minutes);
    if (j.floor) Object.assign(ATLAS.cost.floor, j.floor);
    if (j.packs) Object.assign(ATLAS.packs, j.packs);
    if (j.zd) Object.assign(ATLAS.zd, j.zd);
    if (j.mine) ATLAS.mine = j.mine;
    for (const [id, d] of Object.entries(j.adj ?? {})) (ATLAS_NODES.find(n => n.id === id) as AtlasNode).adj = d;
    for (const [id, at] of Object.entries(j.at ?? {})) (ATLAS_NODES.find(n => n.id === id) as AtlasNode).at = at;
  }
}
// Tallene, flagene kan flytte, før kortet bygges.
for (const part of (str('cshift') ?? '').split(',').filter(Boolean)) {
  const [size, d] = part.split(':');
  ATLAS.curve[size as AtlasSize] = ATLAS.curve[size as AtlasSize].map(([t, p]) => [t, p + Number(d)]);
}
for (const part of (str('adj') ?? '').split(',').filter(Boolean)) {
  const [id, d] = part.split(':');
  (ATLAS_NODES.find(n => n.id === id) as AtlasNode).adj = Number(d);
}
// --ring=3:-0.15,4:-0.2 flytter alle noder i en ring et antal trin i power (ATLAS.ring).
for (const part of (str('ring') ?? '').split(',').filter(Boolean)) {
  const [band, d] = part.split(':');
  ATLAS.ring[Number(band)] = Number(d);
}
for (const part of (str('at') ?? '').split(',').filter(Boolean)) {
  const [id, d] = part.split(':');
  (ATLAS_NODES.find(n => n.id === id) as AtlasNode).at = Number(d);
}
if (str('gladeper')) (ATLAS_NODES.find(n => n.id === ATLAS.start) as AtlasNode).per = num('gladeper', 2);
if (str('gladexp')) (ATLAS_NODES.find(n => n.id === ATLAS.start) as AtlasNode).xp = num('gladexp', 1);
{
  const k = num('rate', 1);
  ATLAS.cost.rate = ATLAS.cost.rate.map(([t, g]) => [t, g * k]);
  for (const part of (str('rmin') ?? '').split(',').filter(Boolean)) { const [size, ...m] = part.split(':'); ATLAS.cost.minutes[size as 'small' | 'notable'] = m.map(Number); }
  ATLAS.packs.small = num('psmall', ATLAS.packs.small);
  ATLAS.notable.key = num('nkey', ATLAS.notable.key);
  for (const part of (str('nkill') ?? '').split(',').filter(Boolean)) { const [k, v] = part.split(':'); (ATLAS.notable.kill as Record<string, number>)[k!] = Number(v); }
  for (const part of (str('idle') ?? '').split(',').filter(Boolean)) { const [k, v] = part.split(':'); (ATLAS.idle as Record<string, number>)[k!] = Number(v); }
  const lvl = str('lvl')?.split(',').map(Number);
  if (lvl) { ATLAS.level.dmg = lvl[0]!; ATLAS.level.hp = lvl[1] ?? lvl[0]!; }
  ATLAS.packs.notable = num('pnotable', ATLAS.packs.notable);
  ATLAS.packs.dungeon = num('pdungeon', ATLAS.packs.dungeon);
  ATLAS.packs.focused = num('pfocused', ATLAS.packs.focused);
  for (const a of args.filter(x => x.startsWith('--zd='))) { const [id, ...p] = a.slice(5).split(':'); ATLAS.zd[id as ZdId] = p.map(Number) as [number, number, number]; }
  const mine = str('mine')?.split(',').map(Number);
  if (mine) ATLAS.mine = mine;
  const tval = num('tval', 1);
  if (tval !== 1) for (const n of ATLAS_NODES) if (n.talent) n.talent.fx = n.talent.fx.map(([st, v]) => [st, st === 'fast' ? v : v * tval]);
}

const fmtTime = (sec: number): string => {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  return h ? `${h}t ${String(m).padStart(2, '0')}m` : `${m}m ${String(Math.floor(sec % 60)).padStart(2, '0')}s`;
};

// ---------- flere seeds: hvert seed i sin egen proces ----------
interface Result {
  seed: number; T: Record<string, number>; conq: Record<string, number>; steps: Record<string, [number, number]>; stepsTotal: number;
  gold: { total: number; hourly: number[]; atlas: number; forge: number; left: number };
  packs: { found: number; opened: number; by: Record<PackSource, number>; hourly: number[]; standard: number; focused: number };
  cards: { pulls: number[]; owned: number[]; levels: string; sets: number[]; upgrades: number };
  route: { order: string[]; waits: Record<string, number>; around: number; arms2: string; arms3: string; walls: string[] };
  atopen: { bosses: string[]; guards: string[]; zd: string[]; mine: string[] };
  end: Record<string, number | string>; hourly: { conq: number[]; clears: number[]; deaths: number[]; keys: number[] };
  /** Pr. time: den bedste lille node mod den bedste Notable (XP og Gold pr. sekund, som forhold), og hvor mange kampe helten holder på den lille node. */
  farm?: { xp: number[]; gold: number[]; lives: number[] };
  probe: number[][]; zprobe: Record<string, number>[]; log: string[];
  tune?: { curve: Record<AtlasSize, number[][]>; rate: number[][]; adj: Record<string, number>; zd: Record<string, number[]>; mine: number[] };
}
if (seeds > 0) {
  const self = fileURLToPath(import.meta.url), rest = args.filter(a => !a.startsWith('--seeds=') && a !== '--json' && a !== '--quiet');
  const one = (n: number): Promise<Result> => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [...process.execArgv, self, ...rest, `--seed=${n}`, '--json'], { stdio: ['ignore', 'pipe', 'inherit'] });
    let out = '';
    child.stdout.on('data', d => { out += d; });
    child.on('close', code => {
      const line = out.split('\n').find(l => l.startsWith('{"seed"'));
      if (code !== 0 || !line) reject(new Error(`seed ${n} fejlede (${code})`)); else resolve(JSON.parse(line) as Result);
    });
  });
  const t0 = performance.now();
  Promise.all(Array.from({ length: seeds }, (_, i) => one(i + 1))).then(rs => {
    const out = str('out');
    if (out) writeFileSync(out, JSON.stringify(rs.map(r => ({ ...r, log: [] }))));
    report(rs);
    console.log(`\n(${seeds} seeds × ${hours} timer, besøg hver ${every}. sek, ${((performance.now() - t0) / 1000).toFixed(0)} s)`);
  }).catch(e => { console.error(e); process.exit(1); });
} else {
  const r = runOne();
  if (asJson) console.log(JSON.stringify(r));
  else { if (!quiet) console.log(r.log.join('\n')); report([r]); }
}

// ---------- én gennemspilning ----------
function runOne(): Result {
  setAtlas(true);
  const s = newGame(seed), end = hours * 3600;
  const T: Record<string, number> = {};
  const tset = (key: string): void => { if (!(key in T)) T[key] = Math.round(s.time); };
  const log: string[] = [];
  const mark = (text: string): void => { log.push(`${fmtTime(s.time).padStart(8)}  ${text}`); };
  const hr = (): number => Math.floor(s.time / 3600);
  const bump = (list: number[], n = 1): void => { list[hr()] = (list[hr()] ?? 0) + n; };
  const lead = (): Hero => s.heroes.reduce((a, h) => (h.level > a.level ? h : a));
  const describe = (h: Hero): string => `${h.name} Lv ${h.level} · gear ${SLOTS.map(sl => 'T' + s.gear[sl.id].best).join('/')} · ${atlasConquered(s)} noder`;

  const hourly = { conq: [] as number[], clears: [] as number[], deaths: [] as number[], keys: [] as number[], packs: [] as number[], gold: [] as number[] };
  const packs = { by: { small: 0, notable: 0, dungeon: 0, landmark: 0 } as Record<PackSource, number>, opened: 0, standard: 0, focused: 0 };
  const cardsLog = { pulls: [0, 0, 0, 0], upgrades: 0 };
  const spent = { forge: 0 };
  const route = { order: [] as string[], opened: {} as Record<string, number>, waits: {} as Record<string, number>, around: 0 };
  const atopen = { bosses: [] as string[], guards: [] as string[], zd: [] as string[], mine: [] as string[] };
  const conq: Record<string, number> = {}, steps: Record<string, [number, number]> = {};
  const probeLog: number[][] = [], zprobeLog: Record<string, number>[] = [];
  let bossFails = 0, delveWon = 0, delveLost = 0, routed = 0, retreated = 0, idleKills = 0, gauntletKills = 0;
  const farmLog: { xp: number[][]; gold: number[][]; lives: number[][] } = { xp: [], gold: [], lives: [] };

  // ----- hændelser -----
  function pass(seconds: number): void {
    for (let left = Math.min(seconds, end - s.time); left > 1e-6; left -= 1) {
      const ev: GameEvent[] = [];
      advance(s, Math.min(1, left), undefined, ev);
      for (const e of ev) handle(e);
      while (s.time >= (hourly.gold.length + 1) * 3600 - 1e-6) hourly.gold.push(Math.round(Number(s.lifetime.gold)));
      checkpoints();
    }
  }
  function handle(e: GameEvent): void {
    if (e.t === 'kill' && s.lifetime.kills === 1) { tset('kill1'); T.kill1drop = e.drop === 'weapon:1' ? 1 : 0; }
    if (e.t === 'kill') { if (idleMob(e.mob)) idleKills++; else gauntletKills++; }
    if (e.t === 'death') { bump(hourly.deaths); if (!('death1' in T)) { tset('death1'); T.death1step = e.step ?? 0; } }
    if (e.t === 'clear') bump(hourly.clears);
    if (e.t === 'key') bump(hourly.keys);
    if (e.t === 'pack') { packs.by[e.from]++; bump(hourly.packs); if (e.pack === 'standard' || e.pack === 'starter') packs.standard++; else packs.focused++; }
    if (e.t === 'conquer') {
      const n = atlasNode(e.node);
      tset('c:' + e.node);
      bump(hourly.conq);
      route.order.push(e.node);
      const openedAt = route.opened[e.node] ?? s.time;
      route.waits[e.node] = Math.round(s.time - openedAt);
      // Gik botten uden om noget? Noder, der kunne angribes før denne, og som stadig står.
      if (atlasFrontier(s).some(x => x.id !== e.node && (route.opened[x.id] ?? Infinity) < openedAt - 1)) route.around++;
      for (const x of atlasFrontier(s)) route.opened[x.id] ??= s.time;
      const who = s.heroes.find(h => h.id === e.hero);
      mark(`${n.size === 'landmark' ? '★' : n.size === 'notable' ? '◆' : '·'} ${n.name} erobret (${atlasConquered(s)}/${ATLAS_NODES.length})${who ? ' · ' + describe(who) : ''}`);
      if (atlasConquered(s) === ATLAS_NODES.length) tset('all');
    }
    if (e.t === 'route') routed++;
    if (e.t === 'retreat') retreated++;
    if (e.t === 'bossLose') bossFails++;
    if (e.t === 'recruit') { tset('hero2'); mark('▼ Hero 2 slutter sig til'); }
    if (e.t === 'mineOpen') tset('mining');
    if (e.t === 'unlock') tset('u:' + e.feature);
    if (e.t === 'zdOpen') tset('zdopen:' + e.id);
    if (e.t === 'delve') {
      if (e.won) { delveWon++; if (!(('zd:' + e.id) in T)) { tset('zd:' + e.id); mark(`◇ ${e.id} klaret første gang`); } } else delveLost++;
    }
    if (e.t === 'mineBoss' && e.won) { const d = DEPTHS.find(x => x.boss.id === e.boss)!; tset('mboss' + d.depth); mark(`⛏ ${d.boss.name} klaret`); }
  }
  const CHECK: [string, number][] = [['15m', 900], ['1h', 3600], ['2h', 7200], ['4h', 14400], ['8h', 28800], ['12h', 43200], ['16h', 57600], ['24h', 86400]];
  function checkpoints(): void {
    for (const [key, at] of CHECK) {
      if (key in conq || s.time < at - 1e-6) continue;
      conq[key] = atlasConquered(s);
      const st = atlasSteps(s);
      steps[key] = [st.bought, st.open];
    }
  }
  const watch = (busy: () => boolean): void => { for (let n = 0; n < 900 && busy() && s.time < end - 1e-6; n++) pass(1); };

  // ----- botten: points, merges, packs og kort -----
  const PRIORITY = ['might', 'vigor', 'might', 'vigor', 'haste', 'might', 'vigor', 'precision', 'ferocity', 'fortune'] as const;
  function placePoints(): void {
    for (const h of s.heroes) for (let i = pointsSpent(h), n = 0; pointsFree(h) > 0 && SKILLS.some(k => skillRoom(h, k.id) > 0) && n < 500; i++, n++) addPoint(h, PRIORITY[i % PRIORITY.length]!);
  }
  function mergeEverything(): void {
    for (const sl of SLOTS) for (let t = 1; t < MAX_TIER; t++) while (canMerge(s, sl.id, t)) merge(s, sl.id, t);
  }
  const PACK_ORDER: PackId[] = ['starter', 'standard', 'offense', 'survival', 'fortune', 'mining'];
  function openPacks(): void {
    for (let n = 0; n < 200; n++) {
      const pack = PACK_ORDER.find(p => canOpenPack(s, p));
      if (!pack) break;
      const r = openPack(s, pack);
      if (!r) break;
      packs.opened++;
      for (const c of r.cards) { cardsLog.pulls[c.rarity]!++; if (c.rarity >= 2) mark(`✧ ${CARD_RARITIES[c.rarity]}: ${c.id}${c.isNew ? ' (nyt)' : ''}`); }
    }
    for (let n = 0; n < 200; n++) {
      const ready = cardsReady(s);
      if (!ready.length) break;
      for (const id of ready) if (upgradeCard(s, id)) cardsLog.upgrades++;
    }
  }

  // ----- Gold: noder og The Forge, det billigste først -----
  const MINING: CardStat[] = ['ore', 'mdmg', 'veinWalk', 'swing', 'rich', 'geode', 'forgeOre', 'forgeGold', 'dblOre', 'gemFloor', 'pcrit', 'wall', 'gemFind'];
  /** Et talent, botten ikke kan bruge endnu (Mining før minen er åben, Keys før en Dungeon koster en, packs før Cards, og Armor uden et Shield). */
  const idle = (n: AtlasNode): boolean => n.talent!.fx.every(([st]) =>
    (MINING.includes(st) && !mineOpen(s)) || (st === 'keys' && !ZDUNGEONS.some(d => !d.free && zdOpen(s, d.id))) || (st === 'pack' && !cardsUnlocked(s))
    || (st === 'armor' && s.gear.shield.best === 0) || ((st === 'scrolls' || st === 'scav' || st === 'ap' || st === 'cdr') && !abilitiesUnlocked(s)));
  function spendGold(): void {
    if (noGold) return;
    for (let n = 0; n < 500; n++) {
      const options: { cost: number; buy: () => void }[] = [];
      for (const d of ATLAS_NODES) if (d.talent && conquered(s, d.id) && canUpgradeNode(s, d.id) && !idle(d)) options.push({ cost: nodeCost(s, d.id), buy: () => { upgradeNode(s, d.id); } });
      for (const sl of SLOTS) if (canForge(s, sl.id)) { const gold = forgeCost(s, sl.id)!.gold; options.push({ cost: gold, buy: () => { if (forge(s, sl.id)) { spent.forge += gold; forged(sl.id); } } }); }
      if (!options.length) break;
      options.sort((a, b) => a.cost - b.cost)[0]!.buy();
    }
  }
  function forged(id: (typeof SLOTS)[number]['id']): void {
    const lv = forgeLevel(s, id);
    tset(`forge${lv}first`);
    if (SLOTS.every(x => forgeLevel(s, x.id) >= lv)) { tset(`forge${lv}all`); mark(`⚒ Forge Lv ${lv} i alle slots`); }
  }

  // ----- Abilities -----
  const A_IDS = ABILITIES.map(a => a.id), aUsed = new Set<AbilityId>();
  function pick<X>(list: X[], n: number): X[][] {
    if (n <= 0) return [[]];
    if (list.length < n) return [];
    const [first, ...rest] = list;
    return [...pick(rest, n - 1).map(c => [first!, ...c]), ...pick(rest, n)];
  }
  function setLoadout(h: Hero, score: () => number, set: AbilitySet = 'zones'): void {
    if (!abilitiesUnlocked(s) || h.fight.mode !== 'farm') return;
    const owned = A_IDS.filter(id => s.abilities.level[id] > 0), n = Math.min(abilitySlots(h, s), owned.length), slots = slotsOf(h, set);
    const put = (c: AbilityId[]): void => { for (let i = 0; i < slots.length; i++) slots[i] = c[i] ?? null; };
    let best: AbilityId[] = [], top = -Infinity;
    for (const c of pick(owned, n)) { put(c); const v = score(); if (v > top) { top = v; best = c; } }
    put(best);
    for (const id of best) aUsed.add(id);
  }
  const runScore = (e: RunEstimate): number => (e.clears ? 1e6 : 0) + e.xp / Math.max(1, e.time);
  const farmRate = (h: Hero): number => runScore(runEstimate(s, h, h.target));
  const bossScore = (h: Hero, boss: string) => (): number => {
    const e = estimate(s, h, boss);
    return e.wins ? 1e6 - e.timeToKill : Number.isFinite(e.damageTaken) ? -e.damageTaken / heroStats(s, h).maxHp : -1e9;
  };
  function spendScrolls(): void {
    if (!abilitiesUnlocked(s)) return;
    for (;;) {
      const options = A_IDS.filter(id => canUpgradeAbility(s, id) && (s.abilities.level[id] === 0 || aUsed.has(id))).sort((a, b) => abilityCost(s, a) - abilityCost(s, b));
      if (!options.length) break;
      upgradeAbility(s, options[0]!);
    }
  }

  // ----- decket -----
  let deckSig = '', deckVisit = 0;
  function greedyDeck(score: () => number): void {
    if (!cardsUnlocked(s) || deckLocked(s)) return;
    deckSig = '';
    const owned = CARD_LIST.filter(d => cardOwned(s, d.id)).map(d => d.id), n = Math.min(deckSlots(s), owned.length), picked: CardId[] = [];
    for (let k = 0; k < n; k++) {
      let best: CardId | undefined, top = -Infinity;
      for (const id of owned) {
        if (picked.includes(id)) continue;
        setDeck(s, [...picked, id]);
        const v = score();
        if (v > top) { top = v; best = id; }
      }
      if (!best) break;
      picked.push(best);
    }
    setDeck(s, picked);
  }
  function oreRate(depth: number): number {
    const rich = richChance(s), hp = veinHp(depth) * (1 + rich * (MINE.rich.hp - 1));
    return (oreYield(s) * (1 + doubleOre(s)) * (1 + rich * (MINE.rich.ore - 1))) / (hp / (mineHit(s) * mineSpeed(s)) + mineWalkTime(s));
  }
  /** Den letteste node på fronten, som ikke er erobret: den, hverdagens deck helst skal kunne klare. */
  const nextNode = (): AtlasNode | undefined => atlasFrontier(s).filter(n => n.size !== 'landmark').sort((a, b) => a.at - b.at)[0];
  function farmDeck(): void {
    if (!cardsUnlocked(s) || deckLocked(s)) return;
    const front = nextNode(), top = lead();
    const sig = [s.cards.rev, deckSlots(s), front?.id, ...s.heroes.map(h => h.fight.mode + ':' + h.target + ':' + h.mine)].join('|');
    deckVisit++;
    if (sig === deckSig && deckVisit % 3 !== 0) return;
    setDeck(s, []);
    const zdKeys = ZDUNGEONS.some(d => zdOpen(s, d.id) && !zdFree(d.id)), zdAny = ZDUNGEONS.some(d => zdOpen(s, d.id));
    const base = s.heroes.map(h => {
      if (h.fight.mode === 'mine') return { xp: 0, gold: 0, ore: oreRate(Math.max(1, h.mine)) };
      const e = runEstimate(s, h, h.target);
      return { xp: e.xp / e.time, gold: e.gold / e.time, ore: 0 };
    });
    const score = (): number => {
      let v = 0;
      s.heroes.forEach((h, i) => {
        const b = base[i]!;
        if (h.fight.mode === 'mine') { if (!h.fight.boss && b.ore > 0) v += oreRate(Math.max(1, h.mine)) / b.ore; return; }
        const e = runEstimate(s, h, h.target), len = idleMob(h.target) ? 40 : runLen(h.target);
        if (b.xp > 0) v += e.xp / e.time / b.xp;
        if (b.gold > 0) v += e.gold / e.time / b.gold;
        v += (e.clears ? 20 : 0) + (4 * e.kills) / len;
      });
      if (front) { const e = runEstimate(s, top, front.id); v += (e.clears && e.left >= MARGIN ? 1000 + e.left : 0) + (idleMob(front.id) ? Math.max(0, e.left) : e.kills / runLen(front.id)); }
      const fx = cardFx(s);
      v += fx.scav * 1 + fx.ddrop * 0.5 + fx.tempo * 0.2 + fx.forgeOre * 0.5 + fx.forgeGold * 0.5 + fx.rich * 2 + fx.geode * 0.1;
      if (zdKeys) v += fx.keys * 0.6 + fx.freeRun * 0.6;
      if (zdAny) v += fx.scrolls * 0.5 + fx.polish * 0.3;
      return v;
    };
    greedyDeck(score);
    deckSig = [s.cards.rev, deckSlots(s), front?.id, ...s.heroes.map(h => h.fight.mode + ':' + h.target + ':' + h.mine)].join('|');
  }

  // ----- kortet: erobr, gå udenom, eller farm -----
  let visits = 0;
  function chooseTargets(): void {
    visits++;
    const taken = new Set<string>(), front = atlasFrontier(s).filter(n => n.size !== 'landmark' && !offRoute(n));
    for (const x of atlasFrontier(s)) route.opened[x.id] ??= s.time;
    const farm = openMobs(s).filter(m => conquered(s, m.id));
    for (const h of [...s.heroes].sort((a, b) => b.level - a.level)) {
      if (h.fight.mode !== 'farm') continue;
      const hs = heroStats(s, h);
      // Erobring: den letteste node på fronten, helten står til at klare med margin. Er den nærmeste for hård, tager den en anden (en anden vej).
      const able = front.filter(n => !taken.has(n.id)).map(n => ({ n, e: runEstimate(s, h, n.id, hs) })).filter(o => o.e.clears && o.e.left >= MARGIN).sort((a, b) => a.n.at - b.n.at);
      let target = able[0]?.n.id;
      // Rute-køen: de næste noder, helten står til at klare, lægges i kø, så den selv går videre mellem to besøg.
      const next = able.slice(1, 1 + QUEUE).map(o => o.n.id);
      for (const id of next) taken.add(id);
      if (!target && farm.length) {
        const options = farm.map(m => ({ m, e: runEstimate(s, h, m.id, hs) })).filter(o => o.e.kills > 0);
        if (!options.length) continue;
        const kps = (o: (typeof options)[number]): number => o.e.kills / Math.max(1, o.e.time);
        const drops = (o: (typeof options)[number]): number => (o.e.kills * o.m.drop.chance * hs.lootMult + (o.e.clears && !idleMob(o.m.id) ? 1 : 0)) / Math.max(1, o.e.time);
        let best: (typeof options)[number] | undefined;
        // To ud af tre besøg grinder den gear: den slot, der er længst bagud, på den node, der dropper den højeste tier af den.
        if (visits % 3 !== 0) {
          const maxK = Math.max(...options.map(kps));
          for (const sl of SLOTS.filter(x => s.gear[x.id].best < mergeCap(s, x.id)).sort((a, b) => s.gear[a.id].best - s.gear[b.id].best)) {
            if ([...taken].some(id => atlasNode(id).drop?.slot === sl.id)) continue;
            const c = options.filter(o => o.m.drop.slot === sl.id && kps(o) >= maxK * 0.4).sort((a, b) => b.m.drop.tier - a.m.drop.tier || drops(b) - drops(a))[0];
            if (c) { best = c; break; }
          }
        }
        const xps = (o: (typeof options)[number]): number => o.e.xp / o.e.time;
        best ??= options.reduce((a, b) => (xps(b) > xps(a) ? b : a));
        if (h === lead()) {
          const sm = options.filter(o => idleMob(o.m.id)), nt = options.filter(o => !idleMob(o.m.id) && o.e.clears);
          if (sm.length && nt.length) {
            const gps = (o: (typeof options)[number]): number => o.e.gold / o.e.time, top = sm.reduce((a, b) => (xps(b) > xps(a) ? b : a));
            (farmLog.xp[hr()] ??= []).push(xps(top) / Math.max(...nt.map(xps)));
            (farmLog.gold[hr()] ??= []).push(Math.max(...sm.map(gps)) / Math.max(...nt.map(gps)));
            (farmLog.lives[hr()] ??= []).push(top.e.kills);
          }
        }
        // Keys og Booster Packs dropper kun på Notables (version 92): hvert N. besøg farmer helten den Notable, den klarer flest runs på pr. minut
        // (chancen følger runnets længde), når Cards eller en Dungeon med Keys er åben.
        if (!noNotable && visits % NSHARE === 0 && (cardsUnlocked(s) || ZDUNGEONS.some(d => !d.free && zdOpen(s, d.id)))) {
          const rate = (o: (typeof options)[number]): number => runLen(o.m.id) / RUNS.len / Math.max(1, o.e.time);
          const nts = options.filter(o => atlasNode(o.m.id).size === 'notable' && o.e.clears);
          const top = Math.max(0, ...nts.map(rate));
          const nt = nts.filter(o => rate(o) >= top * 0.8).sort((a, b) => xps(b) - xps(a))[0];
          if (nt) best = nt;
        }
        target = best.m.id;
      }
      // Helt i starten er der kun startnoden: helten bliver ved, til den er erobret.
      target ??= front[0]?.id;
      if (!target) continue;
      taken.add(target);
      if (h.target !== target) setTarget(s, h, target); else clearQueue(h);
      for (const id of next) queueNode(s, h, id);
    }
  }

  // ----- Landmarks: bosser og vogtere -----
  function tryLandmarks(): void {
    for (const n of ATLAS_NODES) {
      if (n.size !== 'landmark' || !nodeOpen(s, n.id) || offRoute(n)) continue;
      const id = atlasBossId(n);
      if (bossStatus(s, id) !== 'ready') continue;
      const heroes = s.heroes.filter(h => h.fight.phase !== 'dead' && (h.fight.mode === 'farm' || (h.fight.mode === 'mine' && !h.fight.boss)));
      const fit = (h: Hero): boolean => { greedyDeck(bossScore(h, id)); setLoadout(h, bossScore(h, id)); greedyDeck(bossScore(h, id)); return estimate(s, h, id).wins; };
      if (!(('open:' + n.id) in T)) {
        tset('open:' + n.id);
        const wins = heroes.some(fit);
        (n.boss ? atopen.bosses : atopen.guards).push(`${n.id}:${wins ? 1 : 0}`);
        mark(`${n.name} kan angribes: ${wins ? 'kan slås med det samme' : 'for stærk endnu'} (${describe(lead())})`);
      }
      const hero = heroes.find(fit);
      if (!hero) continue;
      if (hero.fight.mode === 'mine') leaveMine(s, hero);
      if (challenge(s, hero, id)) watch(() => hero.fight.mode === 'boss');
    }
  }

  // ----- Mining -----
  function mineNeed(d: number): boolean {
    const i = d - 1;
    let need = 0;
    for (const u of MINE_UPS) {
      if (u.pay !== 'ore') continue;
      for (let n = Math.max(s.mine.up[u.id] ?? 0, u.band! * i); n < Math.min(u.max, u.band! * d); n++) need += mineUpPrice(u, n).amount;
    }
    for (const sl of SLOTS) for (let lv = Math.max(forgeLevel(s, sl.id), i === 0 ? 0 : FORGE.bands[i - 1]!); lv < FORGE.bands[i]!; lv++) need += FORGE.ore[lv]!;
    return (s.mine.ores[i] ?? 0) < need || (s.mine.veins[i] ?? 0) < depthDef(d).veins;
  }
  function mineTarget(): number {
    for (let d = 1; d <= s.mine.depth; d++) if (mineNeed(d)) return d;
    return s.mine.depth;
  }
  function assignMiners(): void {
    if (!mineOpen(s)) return;
    const L = lead(), depth = mineTarget();
    const wanted = Array.from({ length: s.mine.depth }, (_, i) => i + 1).some(d => mineNeed(d));
    const want = (h: Hero): boolean => {
      if (minerPolicy === 'none') return false;
      if (s.heroes.length < 2) return wanted && s.time % 1200 < 1200 * soloShare;
      if (minerPolicy.startsWith('rel:')) {
        const other = s.heroes.find(x => x !== L)!, ready = other.level >= Number(minerPolicy.slice(4)) * L.level;
        return h === L ? wanted && !ready && s.time % 1200 < 1200 * soloShare : ready;
      }
      if (h === L) return false;
      if (minerPolicy === 'half') return Math.floor(s.time / 1800) % 2 === 1;
      return true;
    };
    for (const h of s.heroes) {
      const f = h.fight;
      if (want(h)) { if (f.mode === 'farm' || (f.mode === 'mine' && !f.boss && h.mine !== depth)) { h.auto = null; sendToMine(s, h, depth); } }
      else if (f.mode === 'mine' && !f.boss) leaveMine(s, h);
    }
  }
  const GEM_ORDER: GemId[] = ['sapphire', 'topaz', 'ruby', 'amethyst', 'emerald'];
  function spendOre(): void {
    if (!mineOpen(s)) return;
    for (let n = 0; n < 200; n++) {
      const options: { ore: number; buy: () => void }[] = [];
      for (const u of MINE_UPS) if (u.pay === 'ore' && canBuyMineUp(s, u.id)) options.push({ ore: mineUpCost(s, u.id).amount, buy: () => { buyMineUp(s, u.id); } });
      if (!options.length) break;
      options.sort((a, b) => a.ore - b.ore)[0]!.buy();
    }
    const open = SLOTS.filter(sl => socketOpen(s, sl.id)), crit = heroStats(s, lead()).critChance > 0 || !!s.mine.gems.topaz;
    const have = GEM_ORDER.filter(id => s.mine.gems[id] && (id !== 'ruby' || crit));
    open.forEach((sl, i) => { const id = have[i] ?? null; if (s.mine.sockets[sl.id] !== id) socketGem(s, sl.id, id); });
  }
  function tryMineBosses(): void {
    if (!mineOpen(s)) return;
    for (const d of DEPTHS) {
      if (mineBossStatus(s, d.depth) !== 'ready') continue;
      let best: { h: Hero; left: number } | null = null;
      for (const h of s.heroes) {
        if (h.fight.phase === 'dead' || h.fight.mode === 'boss' || h.fight.mode === 'dungeon') continue;
        greedyDeck(() => mineBossClear(s, h, d.depth).left);
        setLoadout(h, () => mineBossClear(s, h, d.depth).left);
        const left = mineBossClear(s, h, d.depth).left;
        if (!best || left > best.left) best = { h, left };
      }
      if (best && !(`mready${d.depth}` in T)) { tset(`mready${d.depth}`); atopen.mine.push(`${d.depth}:${best.left.toFixed(2)}`); mark(`⛏ ${d.boss.name} kan udfordres: skøn ${(best.left * 100).toFixed(0)} % liv tilbage`); }
      if (!best || best.left < MINE.margin || !canChallengeMineBoss(s, best.h, d.depth)) continue;
      const who = best.h;
      greedyDeck(() => mineBossClear(s, who, d.depth).left);
      if (challengeMineBoss(s, who, d.depth)) watch(() => who.fight.mode === 'mine' && !!who.fight.boss);
    }
  }

  // ----- Dungeons -----
  function zBest(id: ZdId, only?: (h: Hero) => boolean, miners = false): { h: Hero; left: number } | null {
    let best: { h: Hero; left: number } | null = null;
    for (const h of s.heroes) {
      if ((only && !only(h)) || (h.mine > 0 && !miners)) continue;
      setLoadout(h, () => zdClear(s, h, id).left, 'dungeon');
      const left = zdClear(s, h, id).left;
      if (!best || left > best.left) best = { h, left };
    }
    return best;
  }
  let zHold = false;
  function doDelves(): void {
    zHold = false;
    for (const d of ZDUNGEONS) {
      if (!zdOpen(s, d.id)) continue;
      if (!(('zdest:' + d.id) in T)) {
        tset('zdest:' + d.id);
        greedyDeck(() => zBest(d.id, undefined, true)?.left ?? -9);
        const est = zBest(d.id, undefined, true)?.left ?? -9;
        atopen.zd.push(`${d.id}:${est.toFixed(2)}`);
        mark(`◇ ${d.name} åbner: skøn ${(est * 100).toFixed(0)} % liv tilbage${est > 0 ? ' · KAN KLARES VED ANKOMST' : ''}`);
      }
      const replay = zdWins(s, d.id) > 0;
      if (replay && !(zdFree(d.id) && zdWait(s, d.id) <= 0 && d.relics.some(r => !((s.zd.relics[r] ?? 0) > 0) || (s.zd.roll[r] ?? 0) < 0.9))) continue;
      const can = (h: Hero): boolean => h.fight.phase !== 'dead' && (h.fight.mode === 'farm' || (!replay && h.fight.mode === 'mine' && !h.fight.boss));
      if (!replay) greedyDeck(() => zBest(d.id, can, true)?.left ?? -9);
      const b = zBest(d.id, can, !replay);
      if (!b || b.left < ZD.margin) continue;
      if (b.h.fight.mode === 'mine') leaveMine(s, b.h);
      if (!enterDelve(s, b.h, d.id)) { if (!zdFree(d.id)) zHold = true; continue; }
      watch(() => !!b.h.fight.delve);
    }
  }
  function setAutos(): void {
    if (zHold) { for (const h of s.heroes) h.auto = null; return; }
    const need = (d: (typeof ZDUNGEONS)[number]): number =>
      d.relics.reduce((n, r) => n + ((s.zd.relics[r] ?? 0) > 0 ? 1 - (s.zd.roll[r] ?? 0) : 3), 0) + (d.keystone ? (s.zd.keystones[d.keystone] ? 1 - (s.zd.roll[d.keystone] ?? 0) : 3) : 0);
    const farm = ZDUNGEONS.filter(d => autoOpen(s, d.id) && !zdFree(d.id)).sort((x, y) => need(y) - need(x) || ZDUNGEONS.indexOf(y) - ZDUNGEONS.indexOf(x));
    let target: { id: ZdId; h: Hero } | null = null;
    for (const d of farm) {
      const second = s.heroes.length > 1 ? zBest(d.id, h => h !== lead()) : null;
      const b = second && second.left >= ZD.margin ? second : zBest(d.id);
      if (b && b.left >= ZD.margin) { target = { id: d.id, h: b.h }; break; }
    }
    for (const h of s.heroes) if (h !== target?.h) h.auto = null;
    if (target) { setAuto(s, target.h, target.id); setLoadout(target.h, () => zdClear(s, target!.h, target!.id).left, 'dungeon'); }
  }
  function placeKeystones(): void {
    const free = new Set(KEYSTONES.filter(k => s.zd.keystones[k.id]).map(k => k.id));
    if (!free.size) return;
    const order = [...s.heroes].sort((a, b) => b.level - a.level).filter(h => h.fight.mode === 'farm');
    for (const h of order) h.keystone = null;
    for (const h of s.heroes) if (h.keystone) free.delete(h.keystone);
    for (const h of order) {
      let best: KeystoneId | null = null, top = farmRate(h);
      for (const id of free) { h.keystone = id; const k = farmRate(h); if (k > top || (best === null && k >= top)) { top = k; best = id; } }
      h.keystone = best;
      if (best) free.delete(best);
    }
  }

  // ----- pace: kortet følger sin tidsplan -----
  const SIZES: AtlasSize[] = ['small', 'notable', 'landmark'];
  const paceKnots: Record<AtlasSize, [number, number][]> = { small: [[0, 0]], notable: [[0, -1]], landmark: [[0, 1]] };
  const rateKnots: [number, number][] = [[0, 3]], goldLog: [number, number][] = [[0, 0]];
  const pinned = new Set<string>(), zdPinned = new Set<string>(), minePinned = new Set<number>();
  const ZDELAY: Record<string, number> = { burrow: 8, crypt: 25, grove: 75, vault: 110 };
  const mineDue = (): number[] => [atlasNode('mine').at + 85, 570, 1290];
  function paceCurves(): void {
    for (const size of SIZES) { const k = paceKnots[size]; ATLAS.curve[size] = [...k, [k[k.length - 1]![0] + 0.001, k[k.length - 1]![1] + 8]]; }
    ATLAS.cost.rate = [...rateKnots];
  }
  if (pace) {
    for (const n of ATLAS_NODES) n.adj = 0;
    for (const d of ZDUNGEONS) ATLAS.zd[d.id] = [38.5, 39.5, 40];
    ATLAS.mine = [40, 40, 40];
    paceCurves();
    setAtlas(true);
  }
  /** Sætter en Dungeons power direkte (første rum, sidste rum og boss). */
  const zdSet = (d: (typeof ZDUNGEONS)[number], boss: number): void => { const m = d as { rooms: [number, number]; boss: number }; m.rooms = [boss - 1.5, boss - 0.5]; m.boss = boss; resetZd(); };
  /** Den højeste power, en Dungeons boss må have, for at den bedste helt lige kan klare den. Dungeonens tal står uændrede bagefter. */
  function zdMost(d: (typeof ZDUNGEONS)[number]): number {
    const r0 = d.rooms, b0 = d.boss;
    let lo = -4, hi = 34;
    for (let i = 0; i < 15; i++) { const mid = (lo + hi) / 2; zdSet(d, mid); if ((zBest(d.id, undefined, true)?.left ?? -9) >= ZD.margin) lo = mid; else hi = mid; }
    const m = d as { rooms: [number, number]; boss: number };
    m.rooms = r0; m.boss = b0; resetZd();
    return lo;
  }
  function mineMost(d: (typeof DEPTHS)[number]): number {
    const p0 = d.boss.power;
    let lo = -4, hi = 34;
    for (let i = 0; i < 16; i++) { const mid = (lo + hi) / 2; d.boss.power = mid; resetMineBosses(); if (Math.max(...s.heroes.map(x => mineBossClear(s, x, d.depth).left)) >= MINE.margin) lo = mid; else hi = mid; }
    d.boss.power = p0; resetMineBosses();
    return lo;
  }
  function paceStep(t: number, caps: Record<AtlasSize, number>): void {
    for (const size of SIZES) { const k = paceKnots[size]; k.push([t, +Math.max(k[k.length - 1]![1] + 0.01, caps[size] - 0.1).toFixed(3)]); }
    // Gold pr. minut over det seneste stykke tid (10 minutter tidligt, en halv time senere), og aldrig faldende.
    const gold = Number(s.lifetime.gold), win = t < 60 ? 10 : 30;
    goldLog.push([t, gold]);
    const from = goldLog.find(g => g[0] >= t - win)!;
    const rate = t > from[0] ? (gold - from[1]) / (t - from[0]) : 3;
    rateKnots.push([t, Math.round(Math.max(rateKnots[rateKnots.length - 1]![1], rate))]);
    paceCurves();
    setAtlas(true);
    // Noder med egenskaber: nodens tillæg sættes, så helten lige kan klare den på dens tidspunkt, som den står nu.
    const lead0 = lead(), hs0 = heroStats(s, lead0);
    for (const n of ATLAS_NODES) {
      if (n.size === 'landmark' || n.at > t || pinned.has(n.id)) continue;
      pinned.add(n.id);
      // Kurverne er målt med ét mob (små noder) og et run på 20 (Notables): en node uden egenskaber følger kurven, medmindre dens gauntlet er kortere.
      const len = nodeLen(n);
      if (conquered(s, n.id) || (!Object.keys(n.props).length && len === (n.size === 'small' ? ATLAS.small : RUNS.len))) continue;
      let lo = -8, hi = 34;
      for (let i = 0; i < 16; i++) {
        const mid = (lo + hi) / 2;
        registerFoes([{ ...makeMob('probe', 'Probe', n.zone, mid, n.drop!.slot, n.drop!.tier, n.props), len }], []);
        const e = runEstimate(s, lead0, 'probe', hs0);
        if (e.clears && e.left >= MARGIN) lo = mid; else hi = mid;
      }
      unregisterFoes([{ ...makeMob('probe', 'Probe', n.zone, 0, 'weapon', 1), len }], []);
      n.adj = +(lo - 0.1 - curveAt(ATLAS.curve[n.size], n.at)).toFixed(2);
    }
    // Landmarks: den enkelte bosses tillæg sættes, så helten lige kan slå den på dens tidspunkt (med dens egne egenskaber).
    for (const n of ATLAS_NODES) {
      if (n.size !== 'landmark' || n.at > t || pinned.has(n.id)) continue;
      pinned.add(n.id);
      if (conquered(s, n.id)) continue;
      const id = atlasBossId(n);
      let lo = -6, hi = 4;
      for (let i = 0; i < 12; i++) {
        const mid = (lo + hi) / 2;
        n.adj = mid; setAtlas(true);
        if (s.heroes.some(h => { greedyDeck(bossScore(h, id)); setLoadout(h, bossScore(h, id)); return estimate(s, h, id).wins; })) lo = mid; else hi = mid;
      }
      n.adj = +(lo - 0.1).toFixed(2);
      setAtlas(true);
    }
    for (const d of ZDUNGEONS) {
      if (zdPinned.has(d.id) || t < atlasNode(d.id).at + ZDELAY[d.id]!) continue;
      zdPinned.add(d.id);
      const b = +zdMost(d).toFixed(2);
      ATLAS.zd[d.id] = [b - 1.5, b - 0.5, b];
    }
    if (mineOpen(s)) mineDue().forEach((due, i) => {
      if (minePinned.has(i) || t < due) return;
      minePinned.add(i);
      ATLAS.mine[i] = +mineMost(DEPTHS[i]!).toFixed(2);
    });
    setAtlas(true); resetZd(); resetMineBosses();
  }

  // ----- målinger til kurverne -----
  let probeAt = 120 - 1e-6, probeGold = 0, probeLast = 0;
  function probe(): void {
    if (!probeOn || s.time < probeAt) return;
    probeAt += pace ? (s.time < 3600 ? 120 : s.time < 18000 ? 300 : 600) : s.time < 2400 ? 120 : 600;
    const h = lead(), hs = heroStats(s, h);
    const most = (ok: (p: number) => boolean): number => { let lo = -6, hi = 30; for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; if (ok(mid)) lo = mid; else hi = mid; } return lo; };
    const mobAt = (p: number, len: number) => ({ ...makeMob('probe', 'Probe', 'meadow', p, 'weapon', 1), len });
    const run = (len: number) => (p: number): boolean => { registerFoes([mobAt(p, len)], []); const e = runEstimate(s, h, 'probe', hs); return e.clears && e.left >= MARGIN; };
    const small = most(run(ATLAS.small)), notable = most(run(RUNS.len));
    const bossAt = (p: number) => (): number => { registerFoes([], [makeBoss('probe-boss', 'Probe', 'meadow', p)]); return bossScore(h, 'probe-boss')(); };
    const guess = probeLog.length ? probeLog[probeLog.length - 1]![3]! : 2;
    greedyDeck(bossAt(guess)); setLoadout(h, bossAt(guess));
    const boss = most(p => { registerFoes([], [makeBoss('probe-boss', 'Probe', 'meadow', p)]); return estimate(s, h, 'probe-boss').wins; });
    unregisterFoes([mobAt(0, 10)], [makeBoss('probe-boss', 'Probe', 'meadow', 0)]);
    const gold = Number(s.lifetime.gold);
    probeLog.push([Math.round(s.time / 60), +small.toFixed(2), +notable.toFixed(2), +boss.toFixed(2), Math.round(((gold - probeGold) * 60) / Math.max(1, s.time - probeLast))]);
    probeGold = gold; probeLast = s.time;
    // Dungeons og Mine Bosser: hvor stærk bossen højst måtte være, når hele Dungeonen flyttes.
    const z: Record<string, number> = { t: Math.round(s.time / 60) };
    if (!pace || Math.round(s.time / 60) % 10 === 0) {
      for (const d of ZDUNGEONS) z[d.id] = +zdMost(d).toFixed(2);
      if (mineOpen(s)) for (const d of DEPTHS) z['m' + d.depth] = +mineMost(d).toFixed(2);
      zprobeLog.push(z);
    }
    if (pace) paceStep(Math.round(s.time / 60), { small, notable, landmark: boss });
  }

  // ----- kørsel -----
  route.opened[ATLAS.start] = 0;
  while (s.time < end - 1e-6) {
    pass(every);
    mergeEverything();
    placePoints();
    openPacks();
    spendGold();
    spendOre();
    spendScrolls();
    tryLandmarks();
    tryMineBosses();
    doDelves();
    mergeEverything();
    openPacks();
    spendGold();
    placePoints();
    probe();
    farmDeck();
    for (const h of s.heroes) setLoadout(h, () => farmRate(h));
    chooseTargets();
    farmDeck();
    for (const h of s.heroes) setLoadout(h, () => farmRate(h));
    placeKeystones();
    spendScrolls();
    setAutos();
    spendOre();
    assignMiners();
  }
  checkpoints();

  // ----- resultatet -----
  const arms = (band: number): string => route.order.map(atlasNode).filter(n => n.band === band && n.size !== 'landmark' && Math.abs(n.x) > 0.5).map(n => (n.x > 0 ? 'Ø' : 'V')).join('');
  const walls = Object.entries(route.waits).filter(([, w]) => w >= 900).sort((a, b) => b[1] - a[1]).map(([id, w]) => `${id}:${w}`);
  const st = atlasSteps(s);
  const rar = (r: number) => CARD_LIST.filter(d => d.rarity === r);
  return {
    seed, T, conq, steps, stepsTotal: st.total,
    gold: { total: Math.round(Number(s.lifetime.gold)), hourly: hourly.gold.map((g, i) => g - (i ? hourly.gold[i - 1]! : 0)), atlas: Math.round(s.atlas.spent), forge: Math.round(spent.forge), left: Math.round(Number(s.gold)) },
    packs: { found: s.cards.found, opened: packs.opened, by: packs.by, hourly: hourly.packs, standard: packs.standard, focused: packs.focused },
    cards: {
      pulls: cardsLog.pulls, owned: CARD_RARITIES.map((_, r) => rar(r).filter(d => cardOwned(s, d.id)).length),
      levels: CARD_RARITIES.map((_, r) => { const l = rar(r).map(d => cardLevel(s, d.id)); return (l.reduce((a, b) => a + b, 0) / l.length).toFixed(1); }).join('/'),
      sets: CARD_SETS.map(d => (CARD_LIST.filter(c => c.set === d.id).every(c => cardOwned(s, c.id)) ? 1 : 0)), upgrades: cardsLog.upgrades,
    },
    route: { order: route.order, waits: route.waits, around: route.around, arms2: arms(2), arms3: arms(3), walls },
    atopen,
    end: {
      conquered: atlasConquered(s), bought: st.bought, open: st.open, kills: s.lifetime.kills, deaths: s.lifetime.deaths, clears: s.runs.total, bossFails, routed, retreated, idleKills, gauntletKills, drops: s.lifetime.drops,
      scrolls: s.abilities.earned, keys: s.zd.found, delves: delveWon, delveLost, levels: s.heroes.map(h => h.level).join('/'), thl: totalHeroLevels(s),
      gear: SLOTS.map(sl => s.gear[sl.id].best).join('/'), forge: SLOTS.map(sl => forgeLevel(s, sl.id)).join('/'), deck: deck(s).join('.'),
      abilities: A_IDS.map(id => s.abilities.level[id]).join('/'), packsLeft: Object.values(s.cards.stock).reduce((a, b) => a + b, 0),
    },
    hourly: { conq: hourly.conq, clears: hourly.clears, deaths: hourly.deaths, keys: hourly.keys },
    farm: { xp: farmLog.xp.map(a => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2)), gold: farmLog.gold.map(a => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2)), lives: farmLog.lives.map(a => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1)) },
    probe: probeLog, zprobe: zprobeLog, log,
    ...(pace ? { tune: { curve: paceKnots, rate: rateKnots, adj: Object.fromEntries(ATLAS_NODES.filter(n => n.adj).map(n => [n.id, n.adj ?? 0])), zd: { ...ATLAS.zd }, mine: [...ATLAS.mine] } } : {}),
  };
}

// ---------- rapporten ----------
function report(rs: Result[]): void {
  const med = (xs: number[]): number => { const a = [...xs].sort((x, y) => x - y); return a.length ? (a.length % 2 ? a[(a.length - 1) / 2]! : (a[a.length / 2 - 1]! + a[a.length / 2]!) / 2) : NaN; };
  const n = rs.length;
  /** Et tidspunkt på tværs af seeds: medianen og spændet, og hvor mange seeds der nåede det. */
  const when = (key: string): string => {
    const xs = rs.map(r => r.T[key]).filter((x): x is number => x !== undefined);
    if (!xs.length) return 'ikke nået';
    return `${fmtTime(med(xs))} (${fmtTime(Math.min(...xs))} til ${fmtTime(Math.max(...xs))})${xs.length < n ? ` · ${xs.length} af ${n} seeds` : ''}`;
  };
  const span = (xs: number[], f: (x: number) => string = x => String(Math.round(x))): string => `${f(med(xs))} (${f(Math.min(...xs))} til ${f(Math.max(...xs))})`;
  const perHour = (pick: (r: Result) => number[]): string => Array.from({ length: Math.ceil(hours) }, (_, i) => Math.round(med(rs.map(r => pick(r)[i] ?? 0)))).join(' ');
  const line = (label: string, text: string): void => console.log(`  ${label.padEnd(26)} ${text}`);

  console.log(`\n===== ATLAS · ${n} seed${n > 1 ? 's' : ''} × ${hours} timer · besøg hver ${every}. sek · miner ${minerPolicy} =====`);
  console.log('\nMinut 0');
  line('Første kill', `${span(rs.map(r => r.T.kill1 ?? NaN), x => x + ' s')} · T1 Weapon på ${rs.filter(r => r.T.kill1drop === 1).length} af ${n} seeds`);
  line('Første død', `${span(rs.map(r => r.T.death1 ?? NaN), x => x + ' s')}`);
  line('Slime Glade erobret', when('c:glade'));

  console.log('\nErobringsrytme (noder erobret af 71)');
  for (const key of ['15m', '1h', '2h', '4h', '8h', '12h', '16h', '24h']) if (rs.some(r => r.conq[key] !== undefined)) line(key, span(rs.map(r => r.conq[key] ?? NaN)));
  line('Pr. time (median)', perHour(r => r.hourly.conq));
  line('Hele kortet erobret', when('all'));

  console.log('\nLandmarks (erobret · kunne angribes fra)');
  for (const d of ATLAS_NODES.filter(x => x.size === 'landmark')) line(d.name, `${when('c:' + d.id)} · åben fra ${fmtTime(med(rs.map(r => r.T['open:' + d.id] ?? NaN).filter(x => !Number.isNaN(x))) || 0)}`);
  console.log('\nAndre milepæle');
  for (const [label, key] of [['Mastery', 'u:mastery'], ['Mossy Burrow klaret', 'zd:burrow'], ['Sunken Crypt klaret', 'zd:crypt'], ['Hollow Grove klaret', 'zd:grove'], ["Wyrm's Vault klaret", 'zd:vault'],
    ['Copper Crusher', 'mboss1'], ['Iron Colossus', 'mboss2'], ['Deepstone Tyrant', 'mboss3'], ['Forge 3 i alle slots', 'forge3all'], ['Forge 6 i alle slots', 'forge6all']] as const) line(label, when(key));

  console.log('\nKan det klares ved ankomst? (antal seeds, hvor skønnet sagde ja, i det øjeblik det åbnede)');
  const arrive = (pick: (r: Result) => string[], yes: (v: number) => boolean): string => {
    const ids = [...new Set(rs.flatMap(r => pick(r).map(x => x.split(':')[0]!)))];
    return ids.map(id => { const hits = rs.map(r => pick(r).find(x => x.startsWith(id + ':'))).filter(Boolean) as string[]; return `${id} ${hits.filter(x => yes(Number(x.split(':')[1]))).length}/${hits.length}`; }).join(' · ') || '-';
  };
  line('Bosser', arrive(r => r.atopen.bosses, v => v === 1));
  line('Vogtere', arrive(r => r.atopen.guards, v => v === 1));
  line('Dungeons', arrive(r => r.atopen.zd, v => v > 0));
  line('Mine Bosser', arrive(r => r.atopen.mine, v => v >= MINE.margin));

  console.log('\nGold og trin på kortet');
  line('Gold tjent', span(rs.map(r => r.gold.total), fmt));
  line('Gold pr. time (median)', perHour(r => r.gold.hourly));
  line('Brugt på noder', span(rs.map(r => r.gold.atlas), fmt));
  line('Brugt på The Forge', span(rs.map(r => r.gold.forge), fmt));
  line('Gold på hånden til sidst', span(rs.map(r => r.gold.left), fmt));
  for (const key of ['1h', '4h', '12h', '24h']) {
    if (!rs.some(r => r.steps[key])) continue;
    const of = rs.map(r => r.steps[key]!).filter(Boolean);
    line(`Trin købt efter ${key}`, `${span(of.map(x => x[0]))} af ${Math.round(med(of.map(x => x[1])))} mulige på de erobrede noder (${Math.round(med(of.map(x => (x[1] ? (100 * x[0]) / x[1] : 0))))} %) · ${Math.round(med(of.map(x => (100 * x[0]) / rs[0]!.stepsTotal)))} % af hele kortets ${rs[0]!.stepsTotal}`);
  }

  console.log('\nBooster Packs og kort');
  line('Packs fundet', span(rs.map(r => r.packs.found)));
  line('Alle seeds (sorteret)', rs.map(r => r.packs.found).sort((a, b) => a - b).join(' '));
  for (const src of ['small', 'notable', 'dungeon', 'landmark'] as const) line(`  fra ${src}`, span(rs.map(r => r.packs.by[src])));
  line('Standard / Focused', `${span(rs.map(r => r.packs.standard))} / ${span(rs.map(r => r.packs.focused))}`);
  line('Packs pr. time (median)', perHour(r => r.packs.hourly));
  line('Kort trukket', CARD_RARITIES.map((name, i) => `${name} ${span(rs.map(r => r.cards.pulls[i]!))}`).join(' · '));
  line('Legendaries pr. seed', rs.map(r => r.cards.pulls[3]!).sort((a, b) => a - b).join(' '));
  line('Epics pr. seed', rs.map(r => r.cards.pulls[2]!).sort((a, b) => a - b).join(' '));
  line('Forskellige kort ejet', CARD_RARITIES.map((name, i) => `${name} ${span(rs.map(r => r.cards.owned[i]!))}`).join(' · '));
  line('Level i snit (C/R/E/L)', rs.map(r => r.cards.levels).slice(0, 6).join('  '));
  line('Sæt samlet (O/S/F/M)', CARD_SETS.map((_, i) => rs.filter(r => r.cards.sets[i] === 1).length + '/' + n).join(' · '));
  line('Opgraderinger', span(rs.map(r => r.cards.upgrades)));

  console.log('\nRuten');
  line('Gik uden om en node', `${span(rs.map(r => r.route.around))} gange (erobrede en node, mens en ældre på fronten stod tilbage)`);
  const sw = (x: string): number => [...x].filter((c, i) => i > 0 && c !== x[i - 1]).length;
  line('Armskift i bånd 2', `${span(rs.map(r => sw(r.route.arms2)))} · fx ${rs[0]!.route.arms2}`);
  line('Armskift i bånd 3', `${span(rs.map(r => sw(r.route.arms3)))} · fx ${rs[0]!.route.arms3}`);
  const waits = ATLAS_NODES.filter(d => d.size !== 'landmark').map(d => ({ d, w: med(rs.map(r => r.route.waits[d.id]).filter((x): x is number => x !== undefined)), k: rs.filter(r => r.route.waits[d.id] !== undefined).length }))
    .filter(x => x.k > 0).sort((a, b) => b.w - a.w).slice(0, 10);
  line('Mure (ventetid, median)', waits.map(x => `${x.d.name} ${fmtTime(x.w)}`).join(' · '));
  line('Noder, der aldrig faldt', ATLAS_NODES.filter(d => rs.every(r => r.T['c:' + d.id] === undefined)).map(d => d.name).join(', ') || 'ingen');

  console.log('\nSlutstatus');
  line('Noder erobret', span(rs.map(r => Number(r.end.conquered))));
  line('Heltenes levels', rs.map(r => r.end.levels).slice(0, 6).join('  '));
  line('Gear (W/C/A/S)', rs.map(r => r.end.gear).slice(0, 6).join('  '));
  line('Forge (W/C/A/S)', rs.map(r => r.end.forge).slice(0, 6).join('  '));
  line('Kills · clears · død', `${span(rs.map(r => Number(r.end.kills)))} · ${span(rs.map(r => Number(r.end.clears)))} · ${span(rs.map(r => Number(r.end.deaths)))}`);
  line('Kills: små noder · Notables', `${span(rs.map(r => Number(r.end.idleKills ?? 0)))} · ${span(rs.map(r => Number(r.end.gauntletKills ?? 0)))} · gear drops ${span(rs.map(r => Number(r.end.drops ?? 0)))}`);
  line('Scrolls · Keys · runs', `${span(rs.map(r => Number(r.end.scrolls)))} · ${span(rs.map(r => Number(r.end.keys)))} · ${span(rs.map(r => Number(r.end.delves)))} (tabt ${span(rs.map(r => Number(r.end.delveLost)))})`);
  line('Abilities (level)', rs[0]!.end.abilities as string);
  line('Tabte bossforsøg', span(rs.map(r => Number(r.end.bossFails))));
  line('Rute-køen: skift', span(rs.map(r => Number(r.end.routed ?? 0))));
  line('Rute-køen: gik tilbage', span(rs.map(r => Number(r.end.retreated ?? 0))));
  const perHourF = (pick: (r: Result) => number[]): string => Array.from({ length: Math.ceil(hours) }, (_, i) => { const xs = rs.map(r => pick(r)[i]).filter((x): x is number => typeof x === 'number' && Number.isFinite(x)); return xs.length ? med(xs).toFixed(1) : '-'; }).join(' ');
  line('Lille node / Notable: XP', perHourF(r => r.farm?.xp ?? []));
  line('Lille node / Notable: Gold', perHourF(r => r.farm?.gold ?? []));
  line('Kampe pr. liv (lille node)', perHourF(r => r.farm?.lives ?? []));
  line('Clears pr. time', perHour(r => r.hourly.clears));
  line('Dødsfald pr. time', perHour(r => r.hourly.deaths));
  line('Keys pr. time', perHour(r => r.hourly.keys));

  if (rs.some(r => r.probe.length)) {
    console.log('\nMåling (median): minut · lille node · Notable · vogter · Gold pr. minut');
    const times = [...new Set(rs.flatMap(r => r.probe.map(p => p[0]!)))].sort((a, b) => a - b);
    for (const t of times) {
      if ((t > 40 && t % 10 !== 0) || (t > 120 && t % 60 !== 0)) continue;
      const rows = rs.map(r => r.probe.find(p => p[0] === t)).filter(Boolean) as number[][];
      console.log(`  ${String(t).padStart(5)}  ${med(rows.map(x => x[1]!)).toFixed(2).padStart(6)} ${med(rows.map(x => x[2]!)).toFixed(2).padStart(6)} ${med(rows.map(x => x[3]!)).toFixed(2).padStart(6)} ${String(Math.round(med(rows.map(x => x[4]!)))).padStart(7)}`);
    }
    console.log('\nMåling (median): minut · Dungeons (bossens højeste power) · Mine Bosser');
    const keys = ['burrow', 'crypt', 'grove', 'vault', 'm1', 'm2', 'm3'];
    console.log('  ' + ['min', ...keys].map(k => k.padStart(7)).join(''));
    for (const t of times) {
      if ((t > 40 && t % 20 !== 0) || (t > 120 && t % 60 !== 0)) continue;
      const rows = rs.map(r => r.zprobe.find(p => p.t === t)).filter(Boolean) as Record<string, number>[];
      console.log('  ' + [String(t), ...keys.map(k => { const xs = rows.map(x => x[k]).filter((x): x is number => x !== undefined); return xs.length ? med(xs).toFixed(1) : '-'; })].map(x => x.padStart(7)).join(''));
    }
  }
}
