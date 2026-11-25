// Simulator: spiller kernen igennem i Node med en simpel "bot", så tempoet kan tunes.
// Brug: npm run sim -- [timer] [--every=sek] [--seed=n] [--heroes=n] [--solo] [--redeem=never] [--noshop] [--nomount] [--nochest] [--nobounty] [--mount=n] [--quiet]
//   timer     hvor længe der simuleres (standard 8)
//   --every   hvor tit botten kigger forbi og merger, tager bosser og vælger mobs (standard 120 sek)
//   --heroes  antal helte fra start (standard 1). Hero 2 kommer ellers af sig selv, når dens floor i dungeonen falder.
//   --solo    Hero 2 kommer aldrig (til sammenligning)
//   --noshop  botten køber ikke i Gold-shoppen (til sammenligning)
//   --nomount  mountet dukker ikke op i banen (til at vise, at hver boss kan falde uden)
//   --nochest  ingen kister i banen (til sammenligning)
//   --nobounty  botten henter ikke bounties og køber ingen perks (til sammenligning)
//   --mount   start med mountet på dette level (standard 0)
//   --redeem=never  botten ascender aldrig (til at vise, at man går i stå uden ascension). Ellers ascender den, når helten står på sit loft
//             for level. Botten venter, hvis en boss er klar, og helten ville vinde over den, og tager et forsøg i dungeonen først.
//   --cap, --capnext, --capstep  heltens loft for level: fra start, efter den første ascension, og hvor meget mere for hver derefter (16, 20 og 5 i spillet).
//   --cxp, --cpower   overstyrer, hvad en ascension giver: XP lagt til (0,6) og faktoren på Damage og Health (1,15).
//   --opens=1,2,4     den ascension, der åbner Precision, Ferocity og Fortune.
//   --stars=might|vigor|crit|spread|fortune  hvor botten sætter sine stjerner (standard spread: den åbne skill med færrest stjerner).
//   --star=2, --starval=vigor:0.2  ganger det, en stjerne giver, eller sætter det for enkelte skills.
//   --noascarmor  ascension ganger ikke heltens Armor (som før 21. nov. 2026, til sammenligning)
//   --shield  ganger det, Shield giver (grundtallet i GEAR_CURVE), fx --shield=2
//   --armorlog  viser i loggen, hvor stor en del af et slag heltens Armor tager fra Swift-fjender
//   --gap     gør fjenderne stærkere pr. zone oven i spillets tal: zone nr. z (0, 1, 2) får z × gap trin i power (mobs, boss og The Warden).
//   --boss    trin i power oven i spillets tal til hver boss i rækkefølge, fx --boss=0.5,0,-0.5,0 (Meadow Brute, Elder Treant, Cave Wyrm, The Warden).
//   --dbase, --dlin, --dquad  overstyrer dungeonens kurve: floor f har power dbase + dlin × (f − 1) + dquad × f² (1,2, 0,10 og 0,0005 i spillet).
//   --dguard  hvor mange floors længere nede en vogter svarer til (4 i spillet).
//   --drest, --dheal  hvor meget helten heler mellem floors (0 i spillet, 1 er som i zonerne), og hvor meget en vogter heler, når den falder (1 er det hele).
//   --dshop, --dbounty, --dmastery, --dasc, --dhero  flytter det floor, der åbner Shop, Bounties, Mastery, Ascension og Hero 2.
//   --nogate, --gate=2  fjerner mob-kravene (kills på zonens forrige mob åbner den næste) eller ganger dem.
//   --elite=0.06, --golden=0.04  chancen pr. møde for en Elite og en Golden Mob (spillets tal). 0 slår dem fra, så botten ikke køber dem.
//             Botten køber dem som engangskøb i shoppen (--elitecost=400, --goldencost=2500 er prisen i Gold).
//   --oldtempo  Stride og Recovery som før 25. nov. 2026 (10 trin à 0,2 s og 8 trin fra 10 s), til sammenligning.
//   --save    botten sparer op til Elites og Golden Mobs og køber intet andet imens. Ellers købes de, når de er det billigste, der er råd til.
//   --latepow=1.5  gør shoppens vækst fra trin 3 stejlere (late opløftet i denne potens). --goldgrowth=1.35: hvor meget mobbernes Gold vokser pr. trin i power (1,5 i spillet).
//   --noabilities  slår Abilities og Scrolls fra (til sammenligning). Botten vælger ellers de abilities, der giver mest (mod bossen, i dungeonen
//             og på sin mob), køber Flurry og bruger Scrolls på de abilities, den har brugt, billigst først.
//             --amax=1 lader dem stå på level 1, --aonly=power,lust begrænser, hvilke botten må bruge, og --acost, --abuy, --schest, --selite og --sguard flytter
//             prisen (3 × n² og 10 for Flurry) og kilderne (50 % fra en kiste og en Elite, og vogterens floor delt med 2). --aslots=0,3,7 er ascensionen, der åbner hvert slot.
//   --ehp, --edmg, --ekills, --exp, --egold, --edrop=0, --ggold  overstyrer Elitens tal (liv, skade, kills, XP, Gold og det sikre drop) og Golden Mobs Gold.
//   --drop=0.04  mobbernes dropchance (0,05 i spillet).
//   --nodungeon  botten går aldrig i dungeonen, og alle systemer er åbne fra start med de gamle krav slået fra (til sammenligning).
// Botten spiller åbningen i dungeonen og sender derefter en helt ind, når den står til at slå rekorden (dungeonReach).
// Loggen viser, hvad hver mur krævede: heltens level, gear og ascensions, når en boss bliver klar, og når den falder,
// og hvor svære mobs i den næste zone er, når zonen åbner.
import {
  ABILITIES, ABILITY, SCROLLS, abilitiesUnlocked, abilityCost, abilitySlots, abilityTuning, canUpgradeAbility, upgradeAbility, type AbilityId,
  shopShown,
  ASCENSION, BOSSES, CURVE, GEAR_CURVE, MAX_TIER, MOBS, RARE, SHOP, SKILLS, SLOTS, ZONES, rareUnlocked, tempoTuning,
  addHero, addPoint, advance, ascend, ascensionPending, bossDef, canRide, ride, rider, seatMounts, bossStatus, buyShop, canBuyShop, shopCost, canAscend, canMerge, challenge, estimate, pointsFree, pointsSpent, skillRoom, xpBoost,
  fmt, heroStats, merge, mobBefore, mobDef, mobOpen, openMobs, zoneDef, chestTuning, mountDef, mountLevel, mountTuning, newGame, openZones, reqProgress, setTarget, xpMult,
  MOUNTS, PERKS, bountiesReady, bountyDone, buyPerk, canBuyPerk, canSwapBounty, claimBounty, heroRecruited, perkCost, perkOpen, swapBounty,
  STAR, STAR_MAX, addStar, levelCap, skillOpen, starsPlaced, starsTotal,
  DUNGEON, DUNGEON_UNLOCKS, ascensionUnlocked, canEnterDungeon, dungeonReach, dungeonRunner, dungeonStart, endOpening, enterDungeon, resetFloors, shopUnlocked, startOpening, unlockFloor,
  type DungeonUnlockId, type GameEvent, type GameState, type Hero,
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
const quiet = args.includes('--quiet');
const noShop = args.includes('--noshop');
const noMount = args.includes('--nomount');
const noBounty = args.includes('--nobounty');
const solo = args.includes('--solo');
// Dungeonens kurve og de floors, der åbner noget.
Object.assign(DUNGEON, {
  base: flag('dbase', DUNGEON.base), lin: flag('dlin', DUNGEON.lin), quad: flag('dquad', DUNGEON.quad), guard: flag('dguard', DUNGEON.guard),
  rest: flag('drest', DUNGEON.rest), guardHeal: flag('dheal', DUNGEON.guardHeal),
});
resetFloors();
const noDungeon = args.includes('--nodungeon');
const moveUnlock = (id: DungeonUnlockId, floor: number) => { (DUNGEON_UNLOCKS.find(u => u.id === id) as { floor: number }).floor = floor; };
for (const [name, id] of [['dshop', 'shop'], ['dbounty', 'bounties'], ['dmastery', 'mastery'], ['dasc', 'ascension'], ['dhero', 'hero']] as const) moveUnlock(id, flag(name, unlockFloor(id)));
if (solo) moveUnlock('hero', Infinity);
// Mob-kravene (kills på zonens forrige mob): --nogate fjerner dem (som før 24. nov. 2026), og --gate=2 ganger dem.
const gateMult = args.includes('--nogate') ? 0 : flag('gate', 1);
for (const m of MOBS) (m as { unlock: number }).unlock = Math.round(m.unlock * gateMult);
// Elites og Golden Mobs er engangskøb i shoppen (Unlocks). Flagene flytter chancen og prisen, og 0 slår en af dem fra.
RARE.elite.chance = flag('elite', RARE.elite.chance);
RARE.golden.chance = flag('golden', RARE.golden.chance);
const shopItem = (id: string) => SHOP.find(d => d.id === id) as { cost: number; step: number; max: number; growth: number };
shopItem('elites').cost = flag('elitecost', shopItem('elites').cost);
shopItem('goldens').cost = flag('goldencost', shopItem('goldens').cost);
if (args.includes('--oldtempo')) {
  Object.assign(shopItem('stride'), { step: 0.2, max: 10, cost: 25, growth: 2.8 });
  Object.assign(shopItem('recovery'), { step: 1, max: 8, cost: 30, growth: 2.3 });
  tempoTuning.respawn = 10;
}
// Shoppens trin og priser er spillets egne (SHOP i data.ts). --latepow gør væksten fra trin 3 stejlere igen.
const latePow = flag('latepow', 1);
if (latePow !== 1) for (const d of SHOP as unknown as { late?: number }[]) if (d.late) d.late = d.late ** latePow;
// En fladere Gold-kurve: mobbernes Gold regnes om, som om den voksede med en anden faktor pr. trin i power. Kister følger med, fordi de er kills' værd.
const goldGrowth = flag('goldgrowth', CURVE.goldGrowth);
if (goldGrowth !== CURVE.goldGrowth) for (const m of MOBS) (m as { gold: number }).gold *= (goldGrowth / CURVE.goldGrowth) ** m.power;
// Abilities og Scrolls (slået fra i spillet).
const aOn = !args.includes('--noabilities');
abilityTuning.on = aOn;
const aMax = flag('amax', ABILITY.maxLevel);
const aOnly = args.find(a => a.startsWith('--aonly='))?.split('=')[1]?.split(',') as AbilityId[] | undefined;
ABILITY.cost = flag('acost', ABILITY.cost);
ABILITY.buy = flag('abuy', ABILITY.buy);
const aSlots = args.find(a => a.startsWith('--aslots='))?.split('=')[1]?.split(',').map(Number);
if (aSlots) ABILITY.slots = aSlots;
Object.assign(SCROLLS, { chest: flag('schest', SCROLLS.chest), elite: flag('selite', SCROLLS.elite), guardPer: flag('sguard', SCROLLS.guardPer) });
const unlockSave = args.includes('--save');
Object.assign(RARE.elite, {
  hp: flag('ehp', RARE.elite.hp), dmg: flag('edmg', RARE.elite.dmg), kills: flag('ekills', RARE.elite.kills),
  xp: flag('exp', RARE.elite.xp), gold: flag('egold', RARE.elite.gold), sureDrop: flag('edrop', 1) > 0,
});
RARE.golden.gold = flag('ggold', RARE.golden.gold);
const dropChance = flag('drop', 0);
if (dropChance > 0) for (const m of MOBS) m.drop.chance = dropChance;
const startMount = flag('mount', 0);
if (noMount) mountTuning.chance = 0;
if (args.includes('--nochest')) chestTuning.chance = 0;
// Til tuning: --mwalk=0.15,0.025 --mcharge=2,0.2 --mpower=0.1,0.03 overstyrer Stags tal (grundtal,tillæg pr. level).
for (const key of ['walk', 'charge', 'power'] as const) {
  const a = args.find(x => x.startsWith(`--m${key}=`));
  if (!a) continue;
  const [base, step] = a.split('=')[1]!.split(',').map(Number);
  Object.assign(mountDef('stag')[key], { base: base ?? 0, step: step ?? 0 });
}
// Til tuning af ascension: loftet for level, og hvad en ascension giver.
Object.assign(ASCENSION, {
  xp: flag('cxp', ASCENSION.xp), power: flag('cpower', ASCENSION.power),
  cap: flag('cap', ASCENSION.cap), capNext: flag('capnext', ASCENSION.capNext), capStep: flag('capstep', ASCENSION.capStep),
});
if (args.includes('--noascarmor')) ASCENSION.armor = false;
{
  const opens = args.find(x => x.startsWith('--opens='))?.split('=')[1]?.split(',').map(Number) ?? [];
  (['precision', 'ferocity', 'fortune'] as const).forEach((id, i) => { if (opens[i] !== undefined) (SKILLS.find(k => k.id === id) as { opens: number }).opens = opens[i]!; });
  // --star=2 ganger det, en stjerne giver (ikke loftet).
  for (const k of SKILLS) STAR[k.id].value *= flag('star', 1);
  // --starval=vigor:0.2,might:0.08 sætter, hvad en stjerne giver i enkelte skills.
  for (const part of (args.find(x => x.startsWith('--starval='))?.split('=')[1] ?? '').split(',').filter(Boolean)) {
    const [id, v] = part.split(':');
    const k = SKILLS.find(x => x.id === id);
    if (k && Number.isFinite(Number(v))) STAR[k.id].value = Number(v);
  }
}
const starPlan = args.find(x => x.startsWith('--stars='))?.split('=')[1] ?? 'spread';
GEAR_CURVE.shield.base *= flag('shield', 1);
const armorLog = args.includes('--armorlog');
const neverAscend = args.includes('--redeem=never');

// Til tuning: stærkere eller svagere fjender. Tallene regnes om, som om fjendens power var højere (liv, skade, Armor, XP og Gold følger kurven).
function shift(e: { power: number; hp: number; dmg: number; armor: number; xp?: number; gold?: number }, d: number): void {
  if (!d) return;
  e.power += d;
  e.hp *= CURVE.hpGrowth ** d;
  e.dmg *= CURVE.dmgGrowth ** d;
  e.armor *= CURVE.hpGrowth ** d;
  if (e.xp !== undefined) e.xp *= CURVE.xpGrowth ** d;
  if (e.gold !== undefined) e.gold *= CURVE.goldGrowth ** d;
}
const gap = flag('gap', 0);
const bossArg = (args.find(x => x.startsWith('--boss='))?.split('=')[1] ?? '').split(',').map(Number);
ZONES.forEach((z, i) => { for (const m of z.mobs) shift(m, gap * i); });
BOSSES.forEach((b, i) => shift(b, gap * ZONES.findIndex(z => z.id === b.zone) + (bossArg[i] || 0)));

if (!(hours > 0) || !(every > 0)) {
  console.error('Brug: npm run sim -- [timer] [--every=sek] [--seed=n] [--heroes=n]');
  process.exit(1);
}

// ---------- botten ----------
/** Hvornår hver helt sidst steg i level. Botten ascender, når en helt er gået i stå. */
const lastLevelUp = new Map<string, number>();

/**
 * Ascension: helten ascender, når den står på sit loft for level.
 * Botten venter, hvis en boss er klar, og helten ville vinde over den.
 */
function tryAscend(s: GameState): void {
  for (const h of s.heroes) {
    if (neverAscend || !canAscend(h)) continue;
    if (BOSSES.some(b => bossStatus(s, b.id) === 'ready' && estimate(s, h, b.id).wins)) continue;
    const from = h.level, was = h.ascensions;
    if (!ascend(s, h)) continue;
    lastLevelUp.set(h.id, s.time);
    mark(s, `${h.name} ascender fra Lv ${from}: Ascension ${was} → ${h.ascensions}, loft ${levelCap(h.ascensions)}, XP ×${xpBoost(h).toFixed(2)}`);
  }
}

/** Sætter heltens frie stjerner efter planen (--stars). Planer med én skill falder tilbage på Might, til skillen er åben. */
const STAR_ORDER = ['might', 'vigor', 'precision', 'ferocity', 'haste', 'fortune'] as const;
function placeStars(s: GameState): void {
  for (const h of s.heroes) {
    for (let n = 0; n < 50 && starsPlaced(h) < starsTotal(h); n++) {
      // Kun åbne skills med plads til en stjerne mere (højst STAR_MAX i hver).
      const open = STAR_ORDER.filter(id => skillOpen(h, id) && h.stars[id] < STAR_MAX);
      if (!open.length) break;
      const fewest = open.reduce((a, id) => (h.stars[id] < h.stars[a] ? id : a), open[0]!);
      const has = (id: string): id is (typeof STAR_ORDER)[number] => open.includes(id as (typeof STAR_ORDER)[number]);
      let pick = fewest;
      // En plan med én skill fylder den først og spreder resten. Fortune-planen tager Might, til Fortune er åben.
      if (starPlan === 'crit') pick = has('precision') && (!has('ferocity') || h.stars.precision <= h.stars.ferocity) ? 'precision' : has('ferocity') ? 'ferocity' : has('might') ? 'might' : fewest;
      else if (starPlan !== 'spread') pick = has(starPlan) ? starPlan : has('might') ? 'might' : fewest;
      if (!addStar(h, pick)) break;
      mark(s, `  ★ ${h.name} sætter en stjerne i ${pick} (${STAR_ORDER.filter(id => h.stars[id]).map(id => `${id} ${h.stars[id]}`).join(' · ')})`);
    }
  }
}

/** Heltens tilstand til loggen: level, gear-tiers, heltens ascension og points sat. */
function describe(s: GameState, h: Hero): string {
  return `Lv ${h.level}/${levelCap(h.ascensions)} · W${s.gear.weapon.best} A${s.gear.armor.best} Am${s.gear.amulet.best} S${s.gear.shield.best} · asc ${h.ascensions}${ascensionPending(h) ? ` (+${ascensionPending(h)} venter)` : ''}${h.mount ? ' · rider' : ''} · ${pointsSpent(h)} points · shop ${shopLevels(s)}${abilityNote(s)}`;
}

/** Hvor stor en del af et slag heltens Armor tager fra hver Swift-fjende i de åbne zoner (og fra bosser med Swift, der er nået), fx "Spider 12%". */
function armorShare(s: GameState, h: Hero): string {
  const a = heroStats(s, h).block, open = openZones(s).map(z => z.id);
  const share = (dmg: number) => Math.round((1 - Math.max(dmg - a, dmg * 0.1) / dmg) * 100) + '%';
  const foes = [...MOBS.filter(m => m.swift && open.includes(m.zone)), ...BOSSES.filter(b => b.swift && open.includes(b.zone))];
  return `Armor ${fmt(a)} (${describe(s, h)}): ` + (foes.map(f => `${f.name} ${share(f.dmg)} af ${fmt(f.dmg)}`).join(' · ') || 'ingen Swift endnu');
}

// ---------- Abilities ----------
const A_IDS = ABILITIES.map(a => a.id);
const A_SHORT: Record<AbilityId, string> = { power: 'P', flurry: 'F', wind: 'W', bash: 'B', lust: 'L' };
/** Abilities, botten har haft i et slot. Kun dem bruger den Scrolls på. */
const aUsed = new Set<AbilityId>();
const aLog = { series: [] as number[], bossWith: [] as string[] };
const abilityNote = (s: GameState): string =>
  aOn ? ` · ab ${A_IDS.map(id => A_SHORT[id] + s.abilities.level[id]).join(' ')} · scrolls ${s.abilities.scrolls}/${s.abilities.earned}` : '';
/** Alle måder at vælge n af listen på. */
function pick<T>(list: T[], n: number): T[][] {
  if (n <= 0) return [[]];
  if (list.length < n) return [];
  const [first, ...rest] = list;
  return [...pick(rest, n - 1).map(c => [first!, ...c]), ...pick(rest, n)];
}
/** Sætter de abilities i heltens slots, der giver den højeste score. Kun en helt, der farmer, kan skifte. */
function setLoadout(s: GameState, h: Hero, score: () => number): void {
  if (!abilitiesUnlocked(s) || h.fight.mode !== 'farm') return;
  const owned = A_IDS.filter(id => s.abilities.level[id] > 0 && (!aOnly || aOnly.includes(id)));
  const n = Math.min(abilitySlots(h), owned.length);
  const put = (c: AbilityId[]) => { for (let i = 0; i < h.abilities.length; i++) h.abilities[i] = c[i] ?? null; };
  let best: AbilityId[] = [], top = -Infinity;
  for (const c of pick(owned, n)) {
    put(c);
    const v = score();
    if (v > top) { top = v; best = c; }
  }
  put(best);
  for (const id of best) aUsed.add(id);
}
const farmScore = (s: GameState, h: Hero) => () => estimate(s, h, h.target).killsPerMinute;
const bossScore = (s: GameState, h: Hero, boss: string) => () => {
  const e = estimate(s, h, boss);
  return e.wins ? 1e6 - e.timeToKill : Number.isFinite(e.damageTaken) ? -e.damageTaken / heroStats(s, h).maxHp : -1e9;
};
/** Køber Flurry, når der er råd, og bruger resten på de abilities, botten har brugt, billigst først. */
function spendScrolls(s: GameState): void {
  if (!abilitiesUnlocked(s)) return;
  for (;;) {
    const options = A_IDS
      .filter(id => (!aOnly || aOnly.includes(id)) && canUpgradeAbility(s, id) && (s.abilities.level[id] === 0 || (aUsed.has(id) && s.abilities.level[id] < aMax)))
      .sort((a, b) => abilityCost(s, a) - abilityCost(s, b));
    if (!options.length) break;
    const id = options[0]!, had = s.abilities.level[id];
    upgradeAbility(s, id);
    if (!had) mark(s, `✦ ${ABILITIES.find(a => a.id === id)!.name} købt for ${ABILITY.buy} Scrolls`);
  }
}

/** Shoppens levels i rækkefølge, fx "4/2/1/6/3/3" (Stride, Recovery, Rest, Bounty, Sharpen, Toughen, og så Treasure). Engangskøbene er ikke med. */
const shopLevels = (s: GameState): string => SHOP.filter(d => d.section !== 'unlocks').map(d => s.shop[d.id]).join('/');

/** Elites og Golden Mobs er engangskøb i shoppen (Unlocks). Botten sparer op til dem, før den køber andet. */
const rareLog = { bought: [] as string[], at: {} as Record<string, number>, met: { elite: 0, golden: 0 }, drops: 0, deaths: 0 };
/** Om et engangskøb står i shoppen og ikke er købt: Elites, når Abilities er åbne, og Golden Mobs, når Elites er købt (shopShown). */
const unlockShown = (s: GameState, kind: 'elite' | 'golden'): boolean =>
  RARE[kind].chance > 0 && !rareUnlocked(s, kind) && shopShown(s, RARE[kind].unlock);
function buyUnlock(s: GameState, kind: 'elite' | 'golden'): boolean {
  const id = RARE[kind].unlock;
  const cost = shopCost(s, id);
  if (!buyShop(s, id)) return false;
  shopBuys.push(Math.round(s.time));
  rareLog.at[kind] = s.time;
  rareLog.bought.push(`${kind} ${fmtTime(s.time).trim()}`);
  mark(s, `◆ Shop: ${kind === 'elite' ? 'Elites' : 'Golden Mobs'} købt for ${cost} Gold (${Math.round(RARE[kind].chance * 1000) / 10} % af møderne)`);
  return true;
}
/** Sparer op til det næste engangskøb, der står i shoppen. Returnerer false, mens der spares. */
function buyUnlocks(s: GameState): boolean {
  for (const kind of ['elite', 'golden'] as const) {
    if (unlockShown(s, kind) && !buyUnlock(s, kind)) return false;
  }
  return true;
}
/** Tidspunktet (sekunder) for hvert køb i shoppen, og Gold tjent i alt hvert 5. minut, til målingen af shoppens priser. */
const shopBuys: number[] = [];
const goldSeries: number[] = [];

/** Køber den billigste upgrade i Gold-shoppen, der er råd til, igen og igen. */
function buyShopUpgrades(s: GameState): void {
  if (noShop) return;
  if (unlockSave && !buyUnlocks(s)) return;
  for (;;) {
    const options = SHOP.filter(d => d.section !== 'unlocks' && canBuyShop(s, d.id)).sort((a, b) => shopCost(s, a.id) - shopCost(s, b.id));
    // Uden opsparing købes et engangskøb, når det er det billigste, der er råd til.
    const kind = unlockSave ? undefined : (['elite', 'golden'] as const).find(k => unlockShown(s, k) && canBuyShop(s, RARE[k].unlock));
    if (kind && (!options.length || shopCost(s, RARE[kind].unlock) <= shopCost(s, options[0]!.id))) { buyUnlock(s, kind); continue; }
    if (!options.length) break;
    buyShop(s, options[0]!.id);
    shopBuys.push(Math.round(s.time));
  }
}

/**
 * Henter de bounties, der er klar, skifter en opgave ud, hvis den handler om en mob, ingen helt står på,
 * og køber perks: den billigste, der er råd til, igen og igen.
 */
function doBounties(s: GameState): void {
  if (noBounty) return;
  const b = s.bounties;
  for (let i = 0; i < b.slots.length; i++) {
    // En plads kan blive klar igen med det samme (kædens trin er ofte allerede klaret).
    for (let n = 0; n < 20 && b.slots[i] && bountyDone(s, b.slots[i]!); n++) {
      const c = claimBounty(s, i);
      if (c?.chainDone) mark(s, 'Bounties: kæden i starten er slut');
    }
    const cur = b.slots[i];
    if (cur && cur.kind === 'mob' && !s.heroes.some(h => h.target === cur.ref) && canSwapBounty(s, i)) swapBounty(s, i);
  }
  for (;;) {
    const options = PERKS.filter(p => canBuyPerk(s, p.id)).sort((a, c) => perkCost(s, a.id) - perkCost(s, c.id));
    if (!options.length) break;
    buyPerk(s, options[0]!.id);
  }
  for (const p of PERKS) {
    if (seenPerks.has(p.id) || !perkOpen(s, p.id)) continue;
    seenPerks.add(p.id);
    if (p.opens !== 'start') mark(s, `Bounties: ${p.name} kan købes · ${b.earned} Marks tjent`);
  }
}
/** De perks, botten har set åbne, så loggen kun nævner hver én gang. */
const seenPerks = new Set<string>();

/**
 * Sætter heltens frie points efter en fast prioritet: mest Might, så Vigor og crit, og lidt Haste og Fortune.
 * Efter den første ascension står Repeat last build for det meste, og botten sætter kun de points, der er til overs.
 */
const PRIORITY = ['might', 'vigor', 'might', 'precision', 'haste', 'ferocity', 'vigor', 'fortune'] as const;
function placePoints(s: GameState): void {
  for (const h of s.heroes) {
    for (let i = 0; pointsFree(h) > 0 && SKILLS.some(k => skillRoom(h, k.id) > 0) && i < 500; i++) {
      addPoint(h, PRIORITY[i % PRIORITY.length]!);
    }
  }
}

/** Helten, der fører an: den med flest ascensions og derefter højest level. Den tager bosserne og rider mountet. */
const lead = (s: GameState): Hero => s.heroes.reduce((a, h) => (h.ascensions > a.ascensions || (h.ascensions === a.ascensions && h.level > a.level) ? h : a));

/** Mountet står hos den helt, der fører an (Bond hjælper mest mod bosserne). */
function seatMount(s: GameState): void {
  const h = lead(s);
  for (const d of MOUNTS) if (rider(s, d.id) !== h && canRide(s, h, d.id)) { ride(s, h, d.id); break; }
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

let visits = 0;
function chooseTargets(s: GameState) {
  visits++;
  const mobs = openMobs(s);
  const goal = currentGoal(s);
  // En boss, der er klar, men ikke taget, er for stærk endnu.
  const blocked = BOSSES.some(b => bossStatus(s, b.id) === 'ready');
  const taken = new Set<string>();
  // Kædens trin om en bestemt mob (fx "Kill 25 Slimes"): en spiller går derhen, så det gør botten også.
  // Ellers står kæden stille for en bot, der aldrig kommer forbi Slime, og Hero 2 kommer aldrig.
  const step = noBounty ? undefined : s.bounties.slots.find(b => b && b.chain !== undefined && b.kind === 'mob' && !bountyDone(s, b));
  for (const h of s.heroes) {
    if (h.fight.mode === 'boss') continue;
    const hs = heroStats(s, h);
    const options = mobs
      .map(m => ({ m, e: estimate(s, h, m.id, hs) }))
      .filter(o => o.e.killsPerMinute > 0);
    if (!options.length) continue;

    let pick = undefined as (typeof options)[number] | undefined;
    if (step && !taken.has(step.ref!)) pick = options.find(o => o.m.id === step.ref);
    if (!pick && goal) {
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
    // Er en mob i bossens zone ikke åben endnu, farmer botten den mob, hvis kills åbner den, som en spiller ville.
    if (!pick && goal) {
      const shut = zoneDef(goal.zone).mobs.find(m => !mobOpen(s, m.id));
      const gate = shut && mobBefore(shut.id);
      if (gate && !taken.has(gate.id)) pick = options.find(o => o.m.id === gate.id);
    }
    // Mangler helten styrke (en boss er for stærk, eller kravets mobs kan ikke farmes), grinder botten gear
    // to ud af tre besøg: den slot, der er længst bagud, på den mob, der dropper den højeste tier af den.
    if (!pick && (blocked || goal) && visits % 3 !== 0) {
      const maxKpm = Math.max(...options.map(o => o.e.killsPerMinute));
      const slots = [...SLOTS].sort((a, b) => s.gear[a.id].best - s.gear[b.id].best);
      for (const sl of slots) {
        // To helte grinder hver sin slot, når der er noget at vælge imellem.
        if (s.heroes.some(x => x !== h && taken.has(x.target) && mobDef(x.target).drop.slot === sl.id)) continue;
        const c = options
          .filter(o => o.m.drop.slot === sl.id && o.e.killsPerMinute >= maxKpm * 0.4)
          .sort((a, b) => b.m.drop.tier - a.m.drop.tier || b.e.killsPerMinute - a.e.killsPerMinute)[0];
        if (c) { pick = c; break; }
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
      .find(h => { setLoadout(s, h, bossScore(s, h, b.id)); return estimate(s, h, b.id).wins; });
    if (hero && challenge(s, hero, b.id) && aOn) aLog.bossWith.push(`${b.name}: ${hero.abilities.filter(Boolean).join(', ') || 'ingen'}`);
  }
}

// ---------- Endless Dungeon ----------
/** Rekorden på faste tidspunkter (minutter), til oversigten. */
const D_TIMES = [2, 4, 6, 8, 10, 15, 20, 30, 40, 50, 60, 75, 90, 120, 150, 180, 240, 300, 360, 480, 600];
const dSamples: string[] = [];
/** Hvornår hvert 5. floor blev klaret første gang. */
const dFirst: string[] = [];
let dLongest = 0, dBeat = 0;
/** Level Cap-modellen: XP tjent i alt og XP, der gik tabt ved loftet, og sekunder ved loftet pr. helt. */
const capLog = { xp: 0, lost: 0, seconds: new Map<string, number>(), reached: [] as string[] };
/** Forsøget, der er i gang: hvornår det startede, rekorden dengang, og det, der gjorde helten stærkere siden sidst. */
let run = null as { at: number; was: number; why: string } | null;
/** Botten sender den helt ind, der står til at nå længst, hvis det slår rekorden. */
function tryDungeon(s: GameState, why: string): void {
  if (noDungeon || dungeonRunner(s)) return;
  let best: Hero | null = null, reach = s.dungeon.record;
  for (const h of s.heroes) {
    if (!canEnterDungeon(s, h)) continue;
    setLoadout(s, h, () => dungeonReach(s, h));
    const r = dungeonReach(s, h);
    if (r > reach) { reach = r; best = h; }
  }
  if (best && enterDungeon(s, best)) run = { at: s.time, was: s.dungeon.record, why };
}

// ---------- kørsel ----------
const fmtTime =(sec: number) => {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  return h ? `${h}t ${String(m).padStart(2, '0')}m` : `${m}m ${String(Math.floor(sec % 60)).padStart(2, '0')}s`;
};
const log: string[] = [];
const mark = (s: GameState, text: string) => log.push(`${fmtTime(s.time).padStart(8)}  ${text}`);

const s = newGame(seed);
for (let i = 1; i < heroCount; i++) addHero(s);
if (startMount > 0) { s.mounts.stag = Math.min(mountDef('stag').maxLevel, startMount); seatMounts(s); }
const end = hours * 3600;
let bossFails = 0;
let armorHour = 0;
const seenReady = new Set<string>();
const t0 = performance.now();
// Spillet starter i dungeonen. Uden den (til sammenligning) er alle systemer åbne fra start.
if (noDungeon) { s.dungeon.record = unlockFloor('ascension'); s.dungeon.seen = true; }
else if (startOpening(s)) run = { at: 0, was: 0, why: '' };

/** Lader tiden gå, ét sekund ad gangen, så dungeonens hændelser får deres eget tidspunkt. Returnerer alt, der skete. */
function pass(seconds: number): GameEvent[] {
  const ev: GameEvent[] = [];
  for (let left = Math.min(seconds, end - s.time); left > 1e-6; left -= 1) {
    const dv: GameEvent[] = [];
    advance(s, Math.min(1, left), undefined, dv);
    for (const h of s.heroes) {
      if (h.level < levelCap(h.ascensions)) continue;
      capLog.seconds.set(h.id, (capLog.seconds.get(h.id) ?? 0) + Math.min(1, left));
      // XP fra kills i dette sekund er gået tabt (helten stod på loftet).
      for (const e of dv) if (e.t === 'kill' && e.hero === h.id) capLog.lost += e.xp;
    }
    for (const e of dv) {
      if (e.t === 'kill') capLog.xp += e.xp;
      if (e.t === 'kill' && e.rare) { rareLog.met[e.rare]++; if (e.rare === 'elite' && e.drop) rareLog.drops += e.double ? 2 : 1; }
      if (e.t === 'death' && e.rare) rareLog.deaths++;
      if (e.t === 'floor' && e.first && e.floor % 5 === 0) dFirst.push(`${e.floor}: ${fmtTime(s.time).trim()}`);
      if (e.t === 'floorUnlock') mark(s, `▼ Floor ${e.floor} · ${DUNGEON_UNLOCKS.find(u => u.id === e.id)!.name} (${describe(s, dungeonRunner(s) ?? lead(s))})`);
      if (e.t === 'recruit') mark(s, '▼ Hero 2 slutter sig til');
      if (e.t === 'dungeonEnd') {
        const took = run ? s.time - run.at : 0;
        if (e.record) { dBeat++; dLongest = Math.max(dLongest, took); }
        if (run?.was === 0) mark(s, `▼ Åbningen: floor ${e.reached} klaret, helten døde på floor ${e.reached + 1} efter ${Math.round(took)} s`);
        else if (run?.why) mark(s, `▼ ${run.why}: floor ${run.was} → ${s.dungeon.record} (${Math.round(took)} s fra floor ${e.from})`);
        run = null;
      }
    }
    ev.push(...dv);
    while (D_TIMES.length && s.time >= D_TIMES[0]! * 60 - 1e-6) dSamples.push(`${fmtTime(D_TIMES.shift()! * 60).trim()}: ${s.dungeon.record}`);
    while (s.time >= (goldSeries.length + 1) * 300 - 1e-6) { goldSeries.push(Math.round(Number(s.lifetime.gold))); aLog.series.push(s.abilities.earned); }
  }
  if (!s.dungeon.seen && !dungeonRunner(s)) endOpening(s);
  return ev;
}
/** Skriver milepæle i loggen for det, der er sket. Returnerer det, der gjorde heltene stærkere (et mount eller en ny tier), til dungeonens log. */
function note(ev: GameEvent[]): string {
  let why = '';
  for (const e of ev) {
    if (e.t === 'bossWin') {
      const h = s.heroes.find(x => x.id === e.hero)!;
      mark(s, `★ ${bossDef(e.boss).name} klaret (${describe(s, h)})`);
      const next = ZONES.find(z => z.unlockedBy === e.boss);
      if (next) mark(s, `  ${next.name} åbner: ${next.mobs.map(m => `${m.name} ${estimate(s, h, m.id).difficulty}`).join(' · ')}`);
      if (armorLog) mark(s, `  ${armorShare(s, h)}`);
    }
    if (e.t === 'mobOpen') mark(s, `  ${mobDef(e.mob).name} åbner (${zoneDef(mobDef(e.mob).zone).name}): ${estimate(s, lead(s), e.mob).difficulty}`);
    if (e.t === 'bossLose') bossFails++;
    if (e.t === 'mount') mark(s, `♞ ${mountDef(e.mount).name} Lv ${e.level}${e.from === 'warden' ? ' (fra The Warden)' : ''}`);
    if (e.t === 'mount') why = `${mountDef(e.mount).name} Lv ${e.level}`;
    if (e.t === 'newTier') why ||= `${e.slot} T${e.tier}`;
    if (e.t === 'levelUp') lastLevelUp.set(e.hero, s.time);
    if (e.t === 'levelUp' && e.level % 10 === 0) mark(s, `${s.heroes.find(h => h.id === e.hero)!.name} Lv ${e.level}`);
    if (e.t === 'newTier') mark(s, `${e.slot} T${e.tier} (drop)`);
  }
  return why;
}
/** Venter, mens `busy` er sandt (et bossforsøg eller et forsøg i dungeonen), som en spiller, der ser det til ende, før den går videre. */
function watch(busy: () => boolean): void {
  for (let n = 0; n < 900 && busy() && s.time < end - 1e-6; n++) note(pass(1));
}

while (s.time < end - 1e-6) {
  let why = note(pass(every));
  // Én gang i timen: hvad heltens Armor tager af et Swift-slag for helten, der fører an.
  if (armorLog && Math.floor(s.time / 3600) > armorHour) { armorHour = Math.floor(s.time / 3600); mark(s, `  ${armorShare(s, lead(s))}`); }
  for (const b of BOSSES) {
    if (seenReady.has(b.id) || bossStatus(s, b.id) !== 'ready') continue;
    seenReady.add(b.id);
    const h = lead(s);
    setLoadout(s, h, bossScore(s, h, b.id));
    mark(s, `${b.name} er klar: ${estimate(s, h, b.id).wins ? 'kan slås med det samme' : 'for stærk endnu'} (${describe(s, h)})`);
  }
  const bestBefore = Object.fromEntries(SLOTS.map(sl => [sl.id, s.gear[sl.id].best]));
  doBounties(s);
  mergeEverything(s);
  for (const sl of SLOTS) if (s.gear[sl.id].best > bestBefore[sl.id]!) { mark(s, `${sl.id} T${s.gear[sl.id].best} (merge)`); why ||= `${sl.id} T${s.gear[sl.id].best}`; }
  seatMount(s);
  // Et besøg som en spiller ville gøre det: brug points og Gold, tag bossen, tag et forsøg i dungeonen på toppen, og ascend til sidst.
  placePoints(s);
  if (shopUnlocked(s)) buyShopUpgrades(s);
  spendScrolls(s);
  tryBosses(s);
  watch(() => s.heroes.some(h => h.fight.mode === 'boss'));
  tryDungeon(s, why);
  watch(() => !!dungeonRunner(s));
  // Det, forsøget åbnede, bruges med det samme.
  doBounties(s);
  if (shopUnlocked(s)) buyShopUpgrades(s);
  if (ascensionUnlocked(s)) tryAscend(s);
  placeStars(s);
  placePoints(s);
  // Abilities: de, der giver flest kills på heltens mob, før og efter valget af mob. Og Scrolls fra forsøget bruges.
  for (const h of s.heroes) setLoadout(s, h, farmScore(s, h));
  chooseTargets(s);
  for (const h of s.heroes) setLoadout(s, h, farmScore(s, h));
  spendScrolls(s);
}
const ms = performance.now() - t0;

// ---------- rapport ----------
console.log(`\nSimulering: ${hours} t, seed ${seed}, botten kigger forbi hver ${every} s, ${s.heroes.length} helt(e)${solo ? ' (uden Hero 2)' : ''}. Tog ${ms.toFixed(0)} ms.\n`);
if (!quiet) {
  console.log('Milepæle');
  console.log(log.join('\n') || '  (ingen)');
  console.log();
}
console.log(`Dungeon: rekord floor ${s.dungeon.record} · ${s.dungeon.attempts} forsøg, ${dBeat} slog rekorden · længste forsøg ${Math.round(dLongest)} s · næste forsøg starter på floor ${dungeonStart(s)} · kurve ${DUNGEON.base} + ${DUNGEON.lin} × (f − 1) + ${DUNGEON.quad} × f² · vogter som ${DUNGEON.guard} floors længere nede`);
console.log('  Rekord over tid: ' + dSamples.join(' · '));
console.log('  Floor klaret: ' + dFirst.join(' · '));
console.log();
{
  const share = (h: Hero) => `${h.name} ${Math.round(((capLog.seconds.get(h.id) ?? 0) / Math.max(1, s.time)) * 100)}%`;
  console.log(`Ascension: loft ${ASCENSION.cap}, så ${ASCENSION.capNext} og ${ASCENSION.capStep} mere pr. ascension · styrke ×${ASCENSION.power} og XP +${Math.round(ASCENSION.xp * 100)}% pr. ascension · stjerner: ${starPlan}`);
  console.log(`  XP tabt ved loftet: ${Math.round((capLog.lost / Math.max(1, capLog.xp)) * 100)}% af al XP fra kills · tid ved loftet: ${s.heroes.map(share).join(' · ')}`);
  console.log('  Stjerner: ' + s.heroes.map(h => `${h.name} ${STAR_ORDER.filter(id => h.stars[id]).map(id => `${id} ${h.stars[id]}`).join(', ') || 'ingen'}`).join(' · '));
  console.log();
}
console.log('Slutstatus');
for (const h of s.heroes) {
  const hs = heroStats(s, h);
  const m = mobDef(h.target);
  console.log(`  ${h.name}: Ascension ${h.ascensions}${ascensionPending(h) ? ' (står på loftet)' : ''} · ${fmt(h.ascXp)} XP i alt · XP ×${xpBoost(h).toFixed(2)}${h.mount ? ` · rider ${mountDef(h.mount).name}` : ''} · ${SKILLS.map(k => `${k.name} ${h.build.points[k.id]}/${k.max}`).join(' · ')}`);
  console.log(`  ${h.name} Lv ${h.level} · Dmg ${fmt(hs.damage)} · HP ${fmt(hs.maxHp)} · ${hs.speed.toFixed(2)}/s · Armor ${fmt(hs.block)} · Crit ${Math.round(hs.critChance * 100)}% ×${hs.critMult.toFixed(1)} · Pierce ${Math.round(hs.pierce * 100)}% · farmer ${m.name} (Lv ${m.level}, XP ×${xpMult(h.level, m.level).toFixed(1)})`);
}
console.log('  Gear:  ' + SLOTS.map(sl => {
  const g = s.gear[sl.id];
  const stash = g.stash.map((n, t) => (n ? `T${t}×${n}` : '')).filter(Boolean).join(' ');
  return `${sl.name} T${g.best}${stash ? ` [${stash}]` : ''}`;
}).join(' · '));
console.log('  Mount: ' + (MOUNTS.map(d => mountLevel(s, d.id) ? `${d.name} Lv ${mountLevel(s, d.id)}/${d.maxLevel}` : '').filter(Boolean).join(' · ') || 'intet') + (noMount ? ' (slået fra)' : ''));
console.log(`  Kister: ${fmt(s.lifetime.chests)} åbnet`);
if (RARE.elite.chance > 0 || RARE.golden.chance > 0) {
  console.log(`  Elites: ${fmt(rareLog.met.elite)} dræbt (${rareLog.drops} drops, ${Math.round((rareLog.drops / Math.max(1, s.lifetime.drops)) * 100)}% af alle drops) · Golden Mobs: ${fmt(rareLog.met.golden)} dræbt · dødsfald mod dem: ${rareLog.deaths} · købt: ${rareLog.bought.join(' · ') || 'aldrig'}`);
}
console.log(`  Bounties: ${s.bounties.claimed} hentet · ${s.bounties.marks} Marks (tjent ${s.bounties.earned}) · Hero 2 ${heroRecruited(s) ? 'er kommet' : `ved floor ${unlockFloor('hero')}`} · ${bountiesReady(s)} klar · `
  + PERKS.map(p => `${p.name} ${s.bounties.perks[p.id]}/${p.max}`).join(' · ') + (noBounty ? ' (slået fra)' : ''));
console.log('  Shop:  ' + SHOP.map(d => `${d.name} ${s.shop[d.id]}/${d.max}`).join(' · ') + ` · Gold tjent i alt ${fmt(s.lifetime.gold)}`);
if (aOn) {
  const a = s.abilities;
  console.log(`  Abilities: ${ABILITIES.map(d => `${d.name} ${a.level[d.id]}`).join(' · ')} · Scrolls ${a.scrolls} (tjent ${a.earned}: kister ${a.from.chest} · Elites ${a.from.elite} · vogtere ${a.from.guard} · bosser ${a.from.boss})`);
  console.log(`  Abilities mod bosserne: ${aLog.bossWith.join(' · ') || 'ingen forsøg'} · nu: ${s.heroes.map(h => `${h.name} ${h.abilities.filter(Boolean).join(', ') || 'ingen'}`).join(' · ')}`);
  console.log(`  Scrolls tjent hvert 5. min: ${aLog.series.join(',')}`);
}
console.log(`  Shopkøb (s): ${shopBuys.join(',')}`);
console.log(`  Gold tjent hvert 5. min: ${goldSeries.join(',')}`);
console.log(`  Unlocks (s): elite ${Math.round(rareLog.at.elite ?? -1)} golden ${Math.round(rareLog.at.golden ?? -1)}`);
console.log(`  Gold ${fmt(s.gold)} · kills ${fmt(s.lifetime.kills)} · dødsfald ${s.lifetime.deaths} · bossforsøg ${s.lifetime.bossAttempts} (${bossFails} tabt) · drops ${fmt(s.lifetime.drops)}`);
console.log('  Kills: ' + MOBS.filter(m => s.kills[m.id]).map(m => `${m.name} ${fmt(s.kills[m.id]!)}`).join(' · '));
const goal = currentGoal(s);
if (goal) console.log(`  Næste mål: ${goal.name} (${reqProgress(s, goal.id).map(r => `${mobDef(r.mob).name} ${r.kills}/${r.need}`).join(', ')})`);
else {
  const ready = BOSSES.find(b => bossStatus(s, b.id) === 'ready');
  if (ready) console.log(`  Næste mål: ${ready.name} er klar, men helten er for svag`);
}
