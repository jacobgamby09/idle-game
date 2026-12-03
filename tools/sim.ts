// Simulator: spiller kernen igennem i Node med en simpel "bot", så tempoet kan tunes.
// Brug: npm run sim -- [timer] [--every=sek] [--seed=n] [--heroes=n] [--solo] [--redeem=never] [--noshop] [--nomount] [--nochest] [--nobounty] [--mount=n] [--quiet]
//   timer     hvor længe der simuleres (standard 8)
//   --every   hvor tit botten kigger forbi og merger, tager bosser og vælger mobs (standard 120 sek)
//   --heroes  antal helte fra start (standard 1). Hero 2 kommer ellers af sig selv, når dens floor i dungeonen falder.
//   --solo    Hero 2 kommer aldrig (til sammenligning)
//   --noshop  botten køber ikke i Gold-shoppen (til sammenligning)
//   --nomount  mountet dukker ikke op i banen (til at vise, at hver boss kan falde uden)
//   --nochest  ingen kister (til sammenligning)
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
//   Kister og Shards (The Chest & Shards, Fase 1) er spillets egne siden 25. nov. 2026, og botten åbner kister ved hvert besøg. Flagene flytter CHEST i data.ts:
//             én fælles kiste-timer (--cfirst=150, --cevery=900 sek, Scout trækker --cscout=90 sek fra pr. trin), et lager (--ccap=10, --ccapper=2 pr. Chest Level,
//             --cdrip=0.225 af en basis-kistes Chest XP, når det er fuldt), Chest XP (--cxpbase=250, --cxpgrow=1.4, --cxpshard=10),
//             udbyttet (--cgold=20 og --cgoldshard=80 kills' Gold, --cscrolls=19, --cgear=5, --cheroxp=30, --cecho=0.25)
//             og Shards' chancer (--rcxp, --rgold, --rhero pr. kill, --rgolden pr. Golden Mob, --rscroll, --rgear, --recho pr. Elite). --copen=14400 åbner kun hver 4. time.
//             Rarity rulles ved fund (Normal ×1 til Mythic ×12; --codds=2 ganger chancen for de sjældne, --cupgrade=0.05 er chancen for et trin op ved åbning),
//             og slots kommer på --cslot3=5 og --cslot4=12. Botten gemmer Scroll, Gear og Echo Shards til Rare og op (--csave=1 er den laveste rarity, de bruges i,
//             og --creserve=6 er, hvor mange den holder tilbage). --cbot=naive bruger samme rækkefølge på alle kister, og --cloot lader den vælge loot frem for Chest XP.
//   --noabilities  slår Abilities og Scrolls fra (til sammenligning). Botten vælger ellers de abilities, der giver mest (mod bossen, i dungeonen
//             og på sin mob), køber Flurry og bruger Scrolls på de abilities, den har brugt, billigst først.
//             --amax=1 lader dem stå på level 1, --aonly=power,lust begrænser, hvilke botten må bruge, og --acost, --abuy, --schest, --selite og --sguard flytter
//             prisen (3 × n² og 10 for Flurry) og kilderne (50 % fra en kiste og en Elite, og vogterens floor delt med 2). --aslots=0,3,7 er ascensionen, der åbner hvert slot.
//   --ehp, --edmg, --ekills, --exp, --egold, --edrop=0, --ggold  overstyrer Elitens tal (liv, skade, kills, XP, Gold og det sikre drop) og Golden Mobs Gold.
//   --drop=0.04  mobbernes dropchance (0,05 i spillet).
//   Dungeonen er spillets egen Floor-model (siden 26. nov. 2026): et Floor er 10 kampe på ét liv (5 på Floor 1 og 2), et forsøg er ét Floor,
//             World 1 er 20 Floors, og Floors imellem giver Scrolls, Shards og garanterede kister. --fnorew fjerner engangsbelønningerne,
//             --fscrolls=0.5 ganger deres rå Scrolls, --fmargin=0.2 er den andel liv, botten (og READY) kræver tilbage, --fwalk=0.6 er turen mellem rum,
//             --frooms=10 er rum pr. Floor, --ftheme=1 flytter, hvor i rækken af temaer en zone starter, og --fanchor=12:56,14:68 flytter ankerpunkter (Floor:gammelt floor).
//   --blocks  den gamle dungeon til sammenligning: 100 enkeltkampe med en vogter på hvert 10. (--dbase, --dlin, --dquad, --dguard, --drest og --dheal hører til den).
//   --nodungeon  botten går aldrig i dungeonen, og alle systemer er åbne fra start med de gamle krav slået fra (til sammenligning).
//   Core Loop 2.0 er spillets og simulatorens model siden 1. dec. 2026 (--oldloop giver modellen fra før: The Spire, Bounties og kister på en timer).
//   Core Loop 2.0 (Jacobs plan 30. nov. 2026): The Spire er væk, Bounties ligger på hylden, og systemerne åbnes af zonerne og
//             intro-dungeonen Mossy Burrow (Shop efter --shopkills=10 kills, Abilities, Hero 2 og Mining ved den første sejr i Mossy Burrow, Ascension ved Meadow Brute).
//             Kister er en chance pr. møde (--cchance=0.0035, --cscoutc=0.0007 pr. trin af Scout, den første efter --cfirstkill=25 kills), Relics og Keystones har
//             Roll Ranges (--rollcurve=1.35), og Mining er kontoens: --miner=second|none|half|after:90|asc:2 vælger, hvornår helten, der ikke fører an, står i minen.
//             --burrow=1,2,2.5 og --burrowhp=1.2,4,1.2 er Mossy Burrows power (første rum, sidste rum, boss) og faktorer (rum-liv, boss-liv, boss-skade).
//             Minen: --veinhp=40, --veingrow=8, --minewalk=1.5, --minedmg=5, --minespeed=0.8, --rich=0.04, --geode=0.001, --gemchance=0.0015, --wallhp=3, --mwall=3,3,1.5,
//             --mboss=7.5,13,13.7 (Mine Bossernes power), --mbosshp=6, --mbossdmg=1, --mveins=150,400,1000, --mmargin=0.3, --mupcost=1 og --bandgrow=2 (Ore-priserne).
//             Forge: --forgestep=0.04, --forgeore=1 og --forgegold=1 ganger priserne, --nocap fjerner loftet på T5, og --noforge lader botten være.
//             --mprobe regner hvert 10. minut ud, hvor stærk hver Mine Boss og Mossy Burrow højst måtte være, for at den bedste helt lige kunne klare dem,
//             og --bprobe, hvor mange trin stærkere hver af zonernes bosser måtte være.
//             Kurven (1. dec. 2026): --l2mobs=0,1,2,4.5,6.5,8.5,11,13.2,15.4 (de ni mobs' power), --l2boss=-0.3,-0.3,0,0.3 (trin oven i pr. boss), --l2zd=crypt:3.5:4.5:5 (en Dungeons power),
//             --l2xp=0.25 og --l2cap=20,25 (ascensionens XP og de to første lofter), --l2gold=1.08 (Gold pr. trin i power), --l2golden=6, --l2chest=10,
//             --l2chestshard=30, --ta=0.05 og --tam=0.05 (Total Ascensions: styrke og Mining).
//             Shoppen (1. dec. 2026, seks sektioner): --l2unlocks=120,600 (Elites og Golden Mobs), --shoplate=1.1 og --shopgrow=1.1 (prisvæksten i en potens),
//             --shopstep=sharpen:0.04 (et trin), og --asteep=1.6 (abilities' prisvækst fra level 6).
//             Hero 2 kommer fra Copper Crusher. Før det deler den ene helt sin tid: --solomine=0.4 er andelen i minen (og den miner, når den står på loftet uden Ascension).
//             --miner=rotate lader helten med flest ascensions mine, mens den anden indhenter (flest Total Ascensions), og --burrowcd=1200 er Mossy Burrows pause.
//             20-mobs runs og Gold Shop 2.0 (1. dec. 2026): spillets model siden version 71 og simulatorens standard (--noruns giver Core Loop 2.0 fra før). Flagene står ved blokken "20-mobs runs" længere nede.
//   Cards & Booster Packs (Jacobs plan 2. dec. 2026, CARDS i data.ts): spillets model siden version 75 og simulatorens standard (--nocards giver Gold Shop 2.0 fra før; --cards er ikke længere nødvendigt). Booster Packs, en kortsamling og kontoens deck afløser Gold-shoppen
//             (kernen selv har kontakten slukket, og UI'et og simulatoren tænder den). Botten køber packs for sit Gold (en Focused Pack tæller som --pfocus=2 Standard, når den vælger),
//             opgraderer kort, så snart de har kopier nok, og vælger deck: et til farming (XP, Gold og Ore, og det, der lader helten klare den næste mob),
//             og et til hvert forsøg mod en boss, en Mine Boss og det første run i en Dungeon. --pprice=20,2.5 (Standard og faktoren for en Focused Pack),
//             --pgrow=1.15, --psoft=40 og --plate=1.04 (Standard: væksten de første packs, hvor mange, og væksten derefter), --pfgrow=1.15 (tillægget pr. Focused Pack af samme sæt),
//             --pevery=5 (hver femte pack, botten køber, er en Focused Pack; 0 er aldrig), --ploose (planens første udgave: hvert sæt har sit eget prisspor, og botten køber det billigste),
//             --pstarter=15, --podds=0.76,0.2,0.035,0.005 og --pfodds=0.6,0.31,0.075,0.015 (odds), --ppity=2, --pbot=std|focus (kun den ene slags packs),
//             --nodeck (ingen kort i decket), --deckfix (ét deck, der aldrig skiftes til bosser), --noupgrade (botten opgraderer aldrig) og --cfx=blade:0.5 (ganger et korts tal).
// Botten spiller åbningen i dungeonen og sender derefter en helt ind, når den står til at slå rekorden (dungeonReach).
// Loggen viser, hvad hver mur krævede: heltens level, gear og ascensions, når en boss bliver klar, og når den falder,
// og hvor svære mobs i den næste zone er, når zonen åbner.
import {
  ABILITIES, ABILITY, SCROLLS, abilitiesUnlocked, abilityCost, abilitySlots, abilityTuning, canUpgradeAbility, upgradeAbility, slotsOf, type AbilityId, type AbilitySet,
  shopShown,
  ASCENSION, BOSSES, CURVE, GEAR_CURVE, MAX_TIER, MOBS, RARE, SHOP, SKILLS, SLOTS, ZONES, rareUnlocked, tempoTuning,
  addHero, addPoint, advance, ascend, ascensionPending, bossDef, canRide, ride, rider, seatMounts, bossStatus, buyShop, canBuyShop, shopCost, canAscend, canMerge, challenge, estimate, pointsFree, pointsSpent, skillRoom, xpBoost,
  CHEST, RARITIES, SHARDS, chestCap, chestSlots, chestXpNeed, chestsStored, openChest, type ShardId,
  fmt, heroStats, merge, mobBefore, mobDef, mobOpen, openMobs, zoneDef, chestTuning, mountDef, mountLevel, mountTuning, newGame, openZones, reqProgress, setTarget, xpMult,
  MOUNTS, PERKS, bountiesReady, bountyDone, buyPerk, canBuyPerk, canSwapBounty, claimBounty, heroRecruited, perkCost, perkOpen, swapBounty,
  STAR, STAR_MAX, addStar, levelCap, skillOpen, starsPlaced, starsTotal,
  DUNGEON, DUNGEON_UNLOCKS, ascensionUnlocked, canEnterDungeon, dungeonReach, dungeonRunner, dungeonStart, endOpening, enterDungeon, floorAnchor, floorClear, floorDef, floorEnemyId, floorRooms, resetFloors, roomKey, setFloorModel, setSoloModel, shopUnlocked,
  KEYSTONES, RELICS, ZD, ZDUNGEONS, autoOpen, enterDelve, setAuto, setZoneDungeons, resetZd, zdClear, zdCollected, zdDef, zdOpen, zdWins, type KeystoneId, type ZdId, startOpening, unlockFloor,
  type DungeonUnlockId, type GameEvent, type GameState, type Hero,
  BURROW, CHARM, DEPTHS, FORGE, GEMS, LOOP2, MINE, MINE_UPS, ORES, resetMineBosses, setLoop2, zdFree, zdUniques, depthDef, forgeOre,
  buyMineUp, canBuyMineUp, canForge, forge, forgeCost, forgeLevel, gemBonus, gemValue, mergeCap, mineDamage, mineOpen, mineSpeed, mineUpCost, oreYield, socketGem, socketOpen,
  shopStep, mineUpPrice, type ShopDef, type ShopId, type SlotId,
  canChallengeMineBoss, challengeMineBoss, leaveMine, mineBossClear, mineBossStatus, sendToMine, chestChance, masteryUnlocked, relicValue, stoneValue, type GemId, totalAscensions, zdWait,
  RUNS, accountPower, runEstimate, setRuns, shopSteps, totalHeroLevels, type RunEstimate,
  CARDS, CARD_LIST, CARD_RARITIES, CARD_SETS, buyPack, canBuyPack, cardDef, cardFx, cardLevel, cardOwned, cardsReady, cardsUnlocked, deck, deckLocked, deckSlots, doubleOre, mineHit,
  mineWalkTime, packPrice, packsOpen, richChance, setCards, setDeck, setTier, upgradeCard, veinHp, type CardId, type PackId,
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
// Floor-modellen er spillets egen. --blocks slukker den (den gamle model med 100 enkeltkampe), før de flag, der flytter floors, så de stadig kan overstyre.
const floorsOn = !args.includes('--blocks');
if (!floorsOn) setFloorModel(false);
if (floorsOn) {
  const F = DUNGEON.floors;
  Object.assign(F, { margin: flag('fmargin', F.margin), walk: flag('fwalk', F.walk), rooms: flag('frooms', F.rooms) });
  for (const pair of args.find(a => a.startsWith('--fanchor='))?.split('=')[1]?.split(',') ?? []) {
    const [n, e] = pair.split(':').map(Number) as [number, number];
    const at = F.anchors.find(a => a[0] === n);
    if (at) at[1] = e; else { F.anchors.push([n, e]); F.anchors.sort((a, b) => a[0] - b[0]); }
  }
  if (args.includes('--fnorew')) F.rewards = {};
  F.theme = flag('ftheme', F.theme);
  // --fscrolls=0.5 ganger de rå Scrolls på Floors (0 fjerner dem og lader kister og Shards blive).
  for (const r of Object.values(F.rewards)) if (r.scrolls) r.scrolls = Math.round(r.scrolls * flag('fscrolls', 1));
}
// The Spire har enkelt-bosser (spillets egne siden 28. nov. 2026, --rooms giver de ti kampe pr. Floor igen): ét Floor er én boss-kamp. Liv og skade pr. Floor står i kernen
// (DUNGEON.floors.solo.tune): --btune=2:6.5:0.55,3:6.7:0.8 flytter enkelte Floors, --btrim=7:1.2,12:0.8 ganger livet, og --bflat dropper tabellen,
// så alle Floors bruger --bhp=8 og --bdmg=0.6. --bmargin=0.3 er den andel liv, botten (og READY) kræver tilbage, --bregen=0.33 er andelen af
// temaets Regenerating, --bxp=11 er kills i Gold og XP første gang, og --bopen=1:2.7:1 er åbningens boss (power:liv:skade).
// --bshadow (uden --bosses) kalibrerer: lige før botten går ind på et Floor med rum, regnes det boss-liv ud, der giver samme skøn, og --bshadow=16
// vælger også skaden, så kampen varer 16 sekunder.
// Enkelt-bosserne er spillets egne (The Spire, 28. nov. 2026). --rooms giver Floor-modellens ti kampe pr. Floor til sammenligning.
const bossesOn = floorsOn && !args.includes('--rooms');
if (!bossesOn) setSoloModel(false);
// --btune=2:6.5:0.55,3:6:0.8 sætter liv og skade pr. Floor (også til --bshadow, som så kun finder livet).
for (const t of args.find(a => a.startsWith('--btune='))?.split('=')[1]?.split(',') ?? []) {
  const [n, hp, dmg] = t.split(':').map(Number) as [number, number, number];
  DUNGEON.floors.solo.tune[n] = { hp, dmg };
}
if (bossesOn) {
  const S = DUNGEON.floors.solo;
  Object.assign(S, { hp: flag('bhp', S.hp), dmg: flag('bdmg', S.dmg), regen: flag('bregen', S.regen), firstClear: flag('bxp', S.firstClear), margin: flag('bmargin', S.margin) });
  if (args.includes('--bflat')) S.tune = {};
  const open = args.find(a => a.startsWith('--bopen='))?.split('=')[1]?.split(':').map(Number);
  if (open?.length === 3) S.open = { power: open[0]!, hp: open[1]!, dmg: open[2]! };
  for (const pair of args.find(a => a.startsWith('--btrim='))?.split('=')[1]?.split(',') ?? []) {
    const [n, x] = pair.split(':').map(Number) as [number, number];
    S.trim[n] = x;
  }
  setSoloModel(true);
}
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
const aMax = flag('amax', !args.includes('--oldloop') ? ABILITY.loop2.maxLevel : ABILITY.maxLevel);
const aOnly = args.find(a => a.startsWith('--aonly='))?.split('=')[1]?.split(',') as AbilityId[] | undefined;
ABILITY.cost = flag('acost', ABILITY.cost);
ABILITY.buy = flag('abuy', ABILITY.buy);
const aSlots = args.find(a => a.startsWith('--aslots='))?.split('=')[1]?.split(',').map(Number);
if (aSlots) ABILITY.slots = aSlots;
SCROLLS.guardPer = flag('sguard', SCROLLS.guardPer);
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
if (args.includes('--nochest')) chestTuning.on = false;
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
    if (!neverAscend && h.fight.mode === 'mine' && !h.fight.boss && h.level >= levelCap(h.ascensions) && ascensionUnlocked(s)) leaveMine(s, h);
    if (neverAscend || !canAscend(h)) continue;
    if (BOSSES.some(b => bossStatus(s, b.id) === 'ready' && estimate(s, h, b.id).wins)) continue;
    const from = h.level, was = h.ascensions;
    if (!ascend(s, h)) continue;
    tset('asc1');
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
  return `Lv ${h.level}${runsOn ? '' : '/' + levelCap(h.ascensions)} · W${s.gear.weapon.best} A${s.gear.armor.best} Am${s.gear.amulet.best} S${s.gear.shield.best} · asc ${h.ascensions}${ascensionPending(h) ? ` (+${ascensionPending(h)} venter)` : ''}${h.mount ? ' · rider' : ''} · ${pointsSpent(h)} points · shop ${shopLevels(s)}${abilityNote(s)}${chestTuning.on ? ` · chest L${s.chests.level}` : ''}${loop2 && mineOpen(s) ? ` · mine D${s.mine.depth} forge ${SLOTS.map(sl => forgeLevel(s, sl.id)).join('/')}` : ''}`;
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
const A_SHORT: Record<AbilityId, string> = { power: 'P', flurry: 'F', wind: 'W', bash: 'B', lust: 'L', execute: 'X', rush: 'R', skin: 'S', plunder: 'G' };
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
/** Sætter de abilities i heltens slots, der giver den højeste score, i opsættet til zoner og bosser eller i det til dungeonen. Kun en helt, der farmer, kan skifte. */
function setLoadout(s: GameState, h: Hero, score: () => number, set: AbilitySet = 'zones'): void {
  if (!abilitiesUnlocked(s) || h.fight.mode !== 'farm') return;
  const owned = A_IDS.filter(id => s.abilities.level[id] > 0 && (!aOnly || aOnly.includes(id)));
  const n = Math.min(abilitySlots(h, s), owned.length), slots = slotsOf(h, set);
  const put = (c: AbilityId[]) => { for (let i = 0; i < slots.length; i++) slots[i] = c[i] ?? null; };
  let best: AbilityId[] = [], top = -Infinity;
  for (const c of pick(owned, n)) {
    put(c);
    const v = score();
    if (v > top) { top = v; best = c; }
  }
  put(best);
  for (const id of best) aUsed.add(id);
}
/** 20-mobs runs: hvor godt et run på heltens mob går. Et run, der klares, tæller mest, og derefter XP pr. sekund. */
const runScore = (e: RunEstimate): number => (e.clears ? 1e6 : 0) + e.xp / Math.max(1, e.time);
const farmRate = (s: GameState, h: Hero): number => (runsOn ? runScore(runEstimate(s, h, h.target)) : estimate(s, h, h.target).killsPerMinute);
const farmScore = (s: GameState, h: Hero) => () => farmRate(s, h);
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
    if (!had) { mark(s, `✦ ${ABILITIES.find(a => a.id === id)!.name} låst op for Scrolls`); tset('ab:' + id); }
  }
}

/** Shoppens trin i alt og købt: alle sektioner, også Mining-sektionen (Mining-opgraderingerne for Gold) i Core Loop 2.0. */
function shopCount(s: GameState): { bought: number; total: number } {
  if (runsOn) return shopSteps(s);
  const list = SHOP.filter(d => !d.loop2 || loop2), gold = loop2 ? MINE_UPS.filter(u => u.pay === 'gold') : [];
  return {
    bought: list.reduce((n, d) => n + s.shop[d.id], 0) + gold.reduce((n, u) => n + (s.mine.up[u.id] ?? 0), 0),
    total: list.reduce((n, d) => n + d.max, 0) + gold.reduce((n, u) => n + u.max, 0),
  };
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
/** Kister, Elites, Golden Mobs og kills i alt hvert 5. minut, til målingen af kisternes økonomi. */
const rareSeries: string[] = [];

/** Køber den billigste upgrade i Gold-shoppen, der er råd til, igen og igen. */
function buyShopUpgrades(s: GameState): void {
  if (noShop) return;
  if (unlockSave && !buyUnlocks(s)) return;
  for (;;) {
    const options = SHOP.filter(d => d.section !== 'unlocks' && canBuyShop(s, d.id)).map(d => ({ cost: shopCost(s, d.id), buy: () => { buyShop(s, d.id); } }));
    // Core Loop 2.0: Mining-sektionen i shoppen koster Gold og konkurrerer med resten.
    if (loop2) for (const u of MINE_UPS) if (u.pay === 'gold' && canBuyMineUp(s, u.id)) options.push({ cost: mineUpCost(s, u.id).amount, buy: () => { buyMineUp(s, u.id); } });
    // The Forge koster både Ore og Gold. Den står i samme kø som shoppen efter sin pris i Gold, så shoppens små køb ikke æder alt Gold fra den.
    if (loop2 && !noForge) for (const sl of SLOTS) if (canForge(s, sl.id)) options.push({ cost: forgeCost(s, sl.id)!.gold, buy: () => { forgeSlot(s, sl.id); } });
    options.sort((a, b) => a.cost - b.cost);
    // Uden opsparing købes et engangskøb, når det er det billigste, der er råd til.
    const kind = unlockSave ? undefined : (['elite', 'golden'] as const).find(k => unlockShown(s, k) && canBuyShop(s, RARE[k].unlock));
    if (kind && (!options.length || shopCost(s, RARE[kind].unlock) <= options[0]!.cost)) { buyUnlock(s, kind); continue; }
    if (!options.length) break;
    options[0]!.buy();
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
/** 20-mobs runs: alle seks skills er åbne fra start, og et run handler lige så meget om at holde som om at slå. Rækkefølgen fortsætter, hvor helten slap. */
const RUN_PRIORITY = ['might', 'vigor', 'might', 'vigor', 'haste', 'might', 'vigor', 'precision', 'ferocity', 'fortune'] as const;
function placePoints(s: GameState): void {
  for (const h of s.heroes) {
    const order = runsOn ? RUN_PRIORITY : PRIORITY;
    for (let i = runsOn ? pointsSpent(h) : 0, n = 0; pointsFree(h) > 0 && SKILLS.some(k => skillRoom(h, k.id) > 0) && n < 500; i++, n++) {
      addPoint(h, order[i % order.length]!);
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
/**
 * 20-mobs runs: hver helt i zonerne får en mob. Først den mob, der ikke er klaret 20/20 endnu, hvis helten står til at klare den (det åbner den næste).
 * To ud af tre besøg grinder den ellers gear: den slot, der er længst bagud, på den mob, der dropper den højeste tier af den. Ellers mest XP pr. sekund.
 */
function chooseRunTargets(s: GameState): void {
  visits++;
  const mobs = openMobs(s), frontier = mobs.filter(m => !((s.runs.clears[m.id] ?? 0) > 0)).at(-1);
  const taken = new Set<string>();
  for (const h of s.heroes) {
    if (h.fight.mode !== 'farm') continue;
    const hs = heroStats(s, h);
    const options = mobs.map(m => ({ m, e: runEstimate(s, h, m.id, hs) })).filter(o => o.e.kills > 0);
    if (!options.length) continue;
    const kps = (o: (typeof options)[number]): number => o.e.kills / Math.max(1, o.e.time);
    const drops = (o: (typeof options)[number]): number => (o.e.kills * o.m.drop.chance * hs.lootMult + (o.e.clears ? 1 : 0)) / Math.max(1, o.e.time);
    let pick = frontier && !taken.has(frontier.id) ? options.find(o => o.m.id === frontier.id && o.e.clears) : undefined;
    if (!pick && visits % 3 !== 0) {
      const maxK = Math.max(...options.map(kps));
      const slots = SLOTS.filter(sl => s.gear[sl.id].best < mergeCap(s, sl.id)).sort((a, b) => s.gear[a.id].best - s.gear[b.id].best);
      for (const sl of slots) {
        if (s.heroes.some(x => x !== h && taken.has(x.target) && mobDef(x.target).drop.slot === sl.id)) continue;
        const c = options.filter(o => o.m.drop.slot === sl.id && kps(o) >= maxK * 0.4).sort((a, b) => b.m.drop.tier - a.m.drop.tier || drops(b) - drops(a))[0];
        if (c) { pick = c; break; }
      }
    }
    if (!pick) pick = options.reduce((a, b) => (b.e.xp / b.e.time > a.e.xp / a.e.time ? b : a));
    taken.add(pick.m.id);
    if (h.target !== pick.m.id) setTarget(s, h, pick.m.id);
  }
}
function chooseTargets(s: GameState) {
  if (runsOn) { chooseRunTargets(s); return; }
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
    if (h.fight.mode === 'boss' || h.fight.mode === 'mine') continue;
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
      .find(h => { bossDeck(s, bossScore(s, h, b.id)); setLoadout(s, h, bossScore(s, h, b.id)); bossDeck(s, bossScore(s, h, b.id)); return estimate(s, h, b.id).wins; });
    if (hero?.fight.mode === 'mine' && !hero.fight.boss) leaveMine(s, hero);
    if (hero && challenge(s, hero, b.id) && aOn) aLog.bossWith.push(`${b.name}: ${hero.abilities.filter(Boolean).join(', ') || 'ingen'}`);
    if (hero && cardsOn && hero.fight.mode === 'boss') cLog.bossDecks.push(`${b.name}: ${deckNote(s)}`);
  }
}

// ---------- Endless Dungeon ----------
/** Rekorden på faste tidspunkter (minutter), til oversigten. */
const D_TIMES = [2, 4, 6, 8, 10, 15, 20, 30, 40, 50, 60, 75, 90, 120, 150, 180, 240, 300, 360, 480, 600];
const dSamples: string[] = [];
/** Hvornår hvert 5. floor blev klaret første gang. */
const dFirst: string[] = [];
let dLongest = 0, dBeat = 0;
/** Floor-modellen: forsøg pr. Floor, hvor længe de vindende tog, og hvor tit et forsøg, botten troede på, fejlede. */
const fLog = { tries: new Map<number, number>(), wins: [] as number[], fails: 0, failRooms: [] as string[], opening: '' };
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
    // I Floor-modellen er spørgsmålet, om helten klarer hele det næste Floor: opsættet vælges efter, hvor meget liv der er tilbage.
    setLoadout(s, h, () => (floorsOn ? floorClear(s, h).left : dungeonReach(s, h)), 'dungeon');
    const r = dungeonReach(s, h);
    if (r > reach) { reach = r; best = h; }
  }
  if (best && shadow) shadowBoss(s, best);
  if (best && enterDungeon(s, best)) run = { at: s.time, was: s.dungeon.record, why };
}
/**
 * --bshadow (kun med Floor-modellens rum): lige før botten går ind på et Floor, regnes det boss-liv ud, som ville give en enkelt-boss
 * samme skøn (andel liv tilbage) som Floor'ets ti kampe, for hver af tre skade-faktorer, og hvor længe den kamp ville vare.
 * Sådan kalibreres enkelt-bosserne mod de Floors, der er målt (runde 1, 27. nov. 2026).
 */
const shadow = floorsOn && !bossesOn && args.some(a => a.startsWith('--bshadow'));
/** --bshadow=16: den kamplængde, skaden vælges efter (inden for 0,5 til 2,5). --bshadow uden tal bruger den skade, der er sat (--bdmg og tune). */
const shadowTtk = flag('bshadow', 0);
const shadowLog: string[] = [];
function shadowBoss(s: GameState, h: Hero): void {
  const floor = dungeonStart(s);
  if (floor === 1) return;
  const target = floorClear(s, h, floor).left, S = DUNGEON.floors.solo, was = S.tune[floor], hs = heroStats(s, h);
  const id = floorEnemyId(roomKey(floor, 1));
  setSoloModel(true);
  /** Det liv, der giver samme skøn som rummene, når bossen slår med `dmg`, og hvor længe kampen så varer. */
  const solve = (dmg: number): { hp: number; ttk: number } => {
    let lo = 0.02, hi = 400;
    for (let i = 0; i < 40; i++) {
      const mid = Math.sqrt(lo * hi);
      S.tune[floor] = { hp: mid, dmg };
      resetFloors();
      if (floorClear(s, h, floor).left >= target) lo = mid; else hi = mid;
    }
    S.tune[floor] = { hp: lo, dmg };
    resetFloors();
    return { hp: lo, ttk: estimate(s, h, id, hs).timeToKill };
  };
  let dmg = was?.dmg ?? S.dmg;
  if (shadowTtk > 0) {
    let lo = 0.5, hi = 2.5;
    for (let i = 0; i < 18; i++) { const mid = Math.sqrt(lo * hi); if (solve(mid).ttk > shadowTtk) lo = mid; else hi = mid; }
    dmg = Math.sqrt(lo * hi);
  }
  const r = solve(dmg);
  if (was) S.tune[floor] = was; else delete S.tune[floor];
  setSoloModel(false);
  shadowLog.push(`SHADOW ${floor} ${target.toFixed(2)} ${dmg.toFixed(3)} ${r.hp.toFixed(3)} ${r.ttk.toFixed(1)}`);
}

// ---------- Zone Dungeons ----------
// Zone Dungeons er spillets egne (bygget ind 28. nov. 2026, --nodungeons slukker dem): Keys dropper i zonerne, og botten tager det første run i en Dungeon selv,
// når skønnet (zdClear) giver mindst --zmargin=0.3 liv tilbage, og sætter derefter Auto-Repeat som en stående ordre på en helt.
// --zkmob=0.0007 og --zkelite=0.015 er chancen for en Key pr. kill og pr. Elite, og --zkgift=1 er de Keys, Meadow Brute giver. --zroomhp=1.5, --zbosshp=6 og
// --zbossdmg=1.5 er rummenes og bossens faktorer, --zshift=0.5 flytter alle Dungeons' power, --zpower=crypt:5.5:6.5:7 sætter én (første rum:sidste rum:boss),
// --zscrolls=4,8,14 og --zgear=2,3,4 er basis-loot pr. Dungeon, --zrelic=1.5 og --zstone=0.07 ganger Relics' chance og sætter Keystones',
// --znorelic fjerner Relics' virkning (de findes stadig), --znostone lader Keystones være uden slot, og --znoauto lader botten kun tage de første runs.
// Zone Dungeons er spillets egne. --nodungeons slukker dem til sammenligning.
const zdOn = !args.includes('--nodungeons');
if (!zdOn) setZoneDungeons(false);
const zNoAuto = args.includes('--znoauto'), zNoRelic = args.includes('--znorelic'), zNoStone = args.includes('--znostone');
if (zdOn) {
  Object.assign(ZD.keys, { mob: flag('zkmob', ZD.keys.mob), elite: flag('zkelite', ZD.keys.elite), gift: flag('zkgift', ZD.keys.gift) });
  Object.assign(ZD, { roomHp: flag('zroomhp', ZD.roomHp), bossHp: flag('zbosshp', ZD.bossHp), bossDmg: flag('zbossdmg', ZD.bossDmg), margin: flag('zmargin', ZD.margin), shard: flag('zshard', ZD.shard), gold: flag('zgold', ZD.gold), collection: flag('zcoll', ZD.collection) });
  const list = (name: string) => args.find(a => a.startsWith(`--${name}=`))?.split('=')[1]?.split(',').map(Number);
  const sc = list('zscrolls'), gr = list('zgear'), shift = flag('zshift', 0);
  ZDUNGEONS.forEach((d, i) => {
    const m = d as { -readonly [K in keyof typeof d]: (typeof d)[K] };
    if (sc?.length === 3) m.scrolls = sc[i]!;
    if (gr?.length === 3) m.gear = gr[i]!;
    m.rooms = [d.rooms[0] + shift, d.rooms[1] + shift];
    m.boss += shift;
  });
  for (const t of args.find(a => a.startsWith('--zpower='))?.split('=')[1]?.split(',') ?? []) {
    const [name, r0, r1, boss] = t.split(':') as [string, string, string, string];
    const m = zdDef(name as ZdId) as { rooms: [number, number]; boss: number };
    m.rooms = [Number(r0), Number(r1)];
    m.boss = Number(boss);
  }
  for (const r of RELICS) (r as { chance: number }).chance *= flag('zrelic', 1);
  for (const k of KEYSTONES) (k as { chance: number }).chance = flag('zstone', k.chance);
  if (zNoRelic) for (const r of RELICS) { (r as { base: number }).base = 0; (r as { step: number }).step = 0; }
  setZoneDungeons(true);
}
// ---------- Core Loop 2.0 ----------
// Core Loop 2.0 er spillets model (1. dec. 2026). --oldloop giver modellen fra før (The Spire, Bounties og kister på en timer) til sammenligning.
const loop2 = !args.includes('--oldloop');
const strArg = (name: string): string | undefined => args.find(a => a.startsWith(`--${name}=`))?.split('=')[1];
const numList = (name: string): number[] | undefined => strArg(name)?.split(',').map(Number);
// 20-mobs runs: en Hero 2, der holdes på 60 % af den andens level, er den spiller, kurven er sat efter.
const minerPolicy = strArg('miner') ?? (!args.includes('--noruns') && !args.includes('--oldloop') ? 'rel:0.6' : 'second');
const noForge = args.includes('--noforge'), mProbe = args.includes('--mprobe');
const soloShare = flag('solomine', 0.4);
if (loop2) {
  // Kurven sættes, før kontakten tændes: den lægges oven i spillets tal i samme øjeblik.
  LOOP2.mobs = numList('l2mobs') ?? LOOP2.mobs;
  LOOP2.boss = numList('l2boss') ?? LOOP2.boss;
  Object.assign(LOOP2.gold, { growth: flag('l2gold', LOOP2.gold.growth), golden: flag('l2golden', LOOP2.gold.golden), chest: flag('l2chest', LOOP2.gold.chest), chestShard: flag('l2chestshard', LOOP2.gold.chestShard) });
  { const c = numList('l2cap'); Object.assign(LOOP2.asc, { xp: flag('l2xp', LOOP2.asc.xp), cap: c?.[0] ?? LOOP2.asc.cap, capNext: c?.[1] ?? LOOP2.asc.capNext }); }
  Object.assign(LOOP2.ta, { power: flag('ta', LOOP2.ta.power), mining: flag('tam', LOOP2.ta.mining) });
  for (const t of strArg('l2zd')?.split(',') ?? []) {
    const [name, r0, r1, boss] = t.split(':') as [string, string, string, string];
    LOOP2.zd[name as ZdId] = [Number(r0), Number(r1), Number(boss)];
  }
  BURROW.cooldown = flag('burrowcd', BURROW.cooldown ?? 0);
  // Shoppen: --l2unlocks=120,600 (Elites og Golden Mobs), --shoplate=1.1 opløfter væksten fra trin 3 i en potens (alle skalerende upgrades, også Mining-sektionen),
  // --shopgrow=1.1 gør det samme ved væksten til trin 2, og --shopstep=sharpen:0.04,bounty:0.06 flytter et trin.
  { const u = numList('l2unlocks'); if (u?.length === 2) { LOOP2.shop.elites = { cost: u[0]! }; LOOP2.shop.goldens = { cost: u[1]! }; } }
  for (const t of strArg('shopstep')?.split(',') ?? []) { const [id, v] = t.split(':') as [ShopId, string]; LOOP2.shop[id] = { ...LOOP2.shop[id], step: Number(v) }; }
  ABILITY.loop2.steep = flag('asteep', ABILITY.loop2.steep);
  setLoop2(true);
  {
    const lp = flag('shoplate', 1), gp = flag('shopgrow', 1);
    const bend = (d: { max: number; growth: number; late?: number }) => { if (d.max > 1) { d.growth = d.growth ** gp; if (d.late) d.late = d.late ** lp; } };
    if (lp !== 1 || gp !== 1) { for (const d of SHOP as ShopDef[]) bend(d); for (const d of MINE_UPS) if (d.pay === 'gold') bend(d as { max: number; growth: number; late?: number }); }
    for (const t of strArg('shopstep')?.split(',') ?? []) { const [id, v] = t.split(':') as [ShopId, string]; (SHOP.find(d => d.id === id) as ShopDef).step = Number(v); }
  }
  LOOP2.shopKills = flag('shopkills', LOOP2.shopKills);
  Object.assign(LOOP2.chest, { chance: flag('cchance', LOOP2.chest.chance), first: flag('cfirstkill', LOOP2.chest.first) });
  (SHOP.find(d => d.id === 'scout') as ShopDef).step = flag('cscoutc', shopStep('scout'));
  LOOP2.curve = flag('rollcurve', LOOP2.curve);
  const bp = numList('burrow'), bt = numList('burrowhp');
  if (bp?.length === 3) { BURROW.rooms = [bp[0]!, bp[1]!]; BURROW.boss = bp[2]!; }
  if (bt?.length === 3) BURROW.tune = { roomHp: bt[0]!, bossHp: bt[1]!, bossDmg: bt[2]! };
  BURROW.scrolls = flag('burrowscrolls', BURROW.scrolls);
  BURROW.bonus = flag('burrowbonus', BURROW.bonus ?? 0);
  CHARM.chance = flag('charm', CHARM.chance);
  Object.assign(MINE, { walk: flag('minewalk', MINE.walk), hp: flag('veinhp', MINE.hp), hpGrowth: flag('veingrow', MINE.hpGrowth), gem: flag('gemchance', MINE.gem), margin: flag('mmargin', MINE.margin) });
  Object.assign(MINE.base, { damage: flag('minedmg', MINE.base.damage), speed: flag('minespeed', MINE.base.speed) });
  MINE.rich.chance = flag('rich', MINE.rich.chance);
  MINE.geode.chance = flag('geode', MINE.geode.chance);
  MINE.wall.hp = flag('wallhp', MINE.wall.hp);
  Object.assign(MINE.boss, { hp: flag('mbosshp', MINE.boss.hp), dmg: flag('mbossdmg', MINE.boss.dmg) });
  const mb = numList('mboss'), mv = numList('mveins'), mw = numList('mwall');
  DEPTHS.forEach((d, i) => {
    if (mw?.[i] !== undefined) (d as { wall?: number }).wall = mw[i]!;
    if (mb?.[i] !== undefined) d.boss.power = mb[i]!;
    if (mv?.[i] !== undefined) (d as { veins: number }).veins = mv[i]!;
  });
  resetMineBosses();
  FORGE.step = flag('forgestep', FORGE.step);
  FORGE.ore = FORGE.ore.map(x => Math.round(x * flag('forgeore', 1)));
  FORGE.gold = FORGE.gold.map(x => Math.round(x * flag('forgegold', 1)));
  if (args.includes('--nocap')) FORGE.caps = [[0, MAX_TIER]];
  for (const d of MINE_UPS) if (d.pay === 'ore') Object.assign(d, { cost: d.cost * flag('mupcost', 1) });
  { const bc = numList('bandcost'); if (bc?.length === 3) MINE.bandCost = bc; }
  // --forgeband=1,2,3 ganger Forge-prisen i Ore pr. bånd (Copper, Iron, Deepstone), --gemstep=0.1 er Gem Finds trin, og --richgem=3 er Rich Veins faktor på Gem-chancen.
  const fb = numList('forgeband');
  if (fb?.length === 3) FORGE.ore = FORGE.ore.map((x, i) => Math.round(x * fb[forgeOre(i + 1)]!));
  for (const d of MINE_UPS) if (d.stat === 'gem') (d as { step: number }).step = flag('gemstep', d.step);
  MINE.rich.gem = flag('richgem', MINE.rich.gem);
  resetZd();
}
// ---------- 20-mobs runs ----------
// --runs tænder modellen (Jacobs plan 1. dec. 2026, RUNS i data.ts): kernen har den slukket, til tallene er målt og godkendt. Den bygger på Core Loop 2.0.
// Kurven: --rmobs=0,1,2,3.6,4.8,6,7.6,9,10.4 (de ni mobs' power), --rboss=1.7,1.7,0.8,2.2 (bossernes afstand til zonens sidste mob), --rzd=crypt:3.6:4.6:5.1
// (en Dungeons power; burrow er Mossy Burrow) og --rmine=6,10.5,13.2 (Mine Bosserne). Runnet: --rhp=1.07, --rdmg=1.07 og --rreward=1.07 (pr. level),
// --rzone=1.6,2 (zonernes mobs: liv og skade), --rxp=1, --rgold=1.12 (Gold pr. trin i power), --rclear=10,0.08 (Clear Bonus: Gold i kills og Key-chance),
// --rkeys=0.0007 (Key pr. kill), --thl=0.01,0.01 (Total Hero Levels: styrke og Mining) og --rshopkills=5.
// Shoppen: --rshop=sharpen:12:2.2:2.4 (pris og de to vækstfaktorer), --rstep=sharpen:0.05, --rshoplate=1.1 og --rshopgrow=1.1 (væksten i en potens), --rshopcost=2.
// Hero 2: --miner=second (i minen fra start), lv:30 (når den har level 30), rel:0.6 (når den har 60 % af den andens level), half og none.
// --rprobe regner hvert 10. minut ud, hvor stærk hver mob højst måtte være (dens power på Lv 1), for at helten, der fører an, lige kunne klare den 20/20.
// Modellen er spillets egen siden version 71 (1. dec. 2026). --noruns giver Core Loop 2.0 fra før til sammenligning (--runs er ikke længere nødvendigt).
const runsOn = !args.includes('--noruns') && !args.includes('--oldloop');
const cardsOn = runsOn && !args.includes('--nocards');
if (runsOn) {
  RUNS.mobs = numList('rmobs') ?? RUNS.mobs;
  RUNS.boss = numList('rboss') ?? RUNS.boss;
  RUNS.mine = numList('rmine') ?? RUNS.mine;
  for (const part of strArg('rzd')?.split(',') ?? []) { const [name, r0, r1, boss] = part.split(':'); RUNS.zd[name as ZdId] = [Number(r0), Number(r1), Number(boss)]; }
  Object.assign(RUNS, {
    hp: flag('rhp', RUNS.hp), dmg: flag('rdmg', RUNS.dmg), reward: flag('rreward', RUNS.reward), xp: flag('rxp', RUNS.xp), gold: flag('rgold', RUNS.gold),
    keys: flag('rkeys', RUNS.keys), shopKills: flag('rshopkills', RUNS.shopKills),
  });
  { const z = numList('rzone'); if (z?.length === 2) RUNS.zone = { hp: z[0]!, dmg: z[1]! }; }
  { const c = numList('rclear'); if (c?.length === 2) RUNS.clear = { gold: c[0]!, key: c[1]! }; }
  { const x = numList('thl'); if (x?.length === 2) RUNS.thl = { power: x[0]!, mining: x[1]! }; }
  // Version 72: --rtempo=1.8,2.5,1 (tur, ventetid efter død, angreb pr. sekund), --rskill=might:0.08,vigor:0.08, --rsoft=1.6,3 (blid vækst og antal trin) og --rms=5,8,12 (milestones' Gold i kills; 0,0,0 uden Gold).
  { const x = numList('rtempo'); if (x?.length === 3) RUNS.tempo = { walk: x[0]!, respawn: x[1]!, speed: x[2]! }; }
  { const x = numList('rsoft'); if (x?.length === 2) Object.assign(RUNS.soft, { ease: x[0]!, steps: x[1]! }); }
  { const x = numList('rms'); if (x?.length === 3) RUNS.milestones.gold = x; }
  for (const part of strArg('rskill')?.split(',') ?? []) { const [id, v] = part.split(':'); (RUNS.skillStep as Record<string, number>)[id!] = Number(v); }
  // Cards & Booster Packs er modellen oven på 20-mobs runs (setCards tænder dem også). --nocards giver Gold-shoppen fra før.
  if (cardsOn) {
    const P = CARDS.price;
    // Kortene har deres egen kurve (CARDS.curve). Flagene, der flytter kurven (--rmobs, --rboss, --rmine, --rzd og --rgold), flytter den, når kortene er tændt.
    const cv = CARDS.curve;
    cv.mobs = numList('rmobs') ?? cv.mobs;
    cv.boss = numList('rboss') ?? cv.boss;
    cv.mine = numList('rmine') ?? cv.mine;
    for (const part of strArg('rzd')?.split(',') ?? []) { const [name, r0, r1, boss] = part.split(':'); cv.zd = { ...cv.zd, [name as ZdId]: [Number(r0), Number(r1), Number(boss)] }; }
    if (strArg('rgold')) cv.gold = flag('rgold', RUNS.gold);
    { const x = numList('pprice'); if (x?.length === 2) Object.assign(P, { standard: x[0]!, focus: x[1]! }); }
    Object.assign(P, { growth: flag('pgrow', P.growth), soft: flag('psoft', P.soft), late: flag('plate', P.late), focusGrowth: flag('pfgrow', P.focusGrowth) });
    // --ploose: planens første udgave, hvor hvert sæts Focused Pack har sit eget prisspor.
    if (args.includes('--ploose')) P.tied = false;
    CARDS.starter.cost = flag('pstarter', CARDS.starter.cost);
    CARDS.pity = flag('ppity', CARDS.pity);
    CARDS.odds.standard = numList('podds') ?? CARDS.odds.standard;
    CARDS.odds.focused = numList('pfodds') ?? CARDS.odds.focused;
    for (const part of strArg('cfx')?.split(',') ?? []) { const [id, k] = part.split(':'); const d = cardDef(id as CardId); for (const f of [...d.passive, ...d.active]) { f.base *= Number(k); f.per *= Number(k); } }
    setCards(true);
  } else setRuns(true);
  const sd = (id: string): ShopDef => SHOP.find(d => d.id === id) as ShopDef;
  for (const part of strArg('rshop')?.split(',') ?? []) { const [id, c, g, l] = part.split(':'); Object.assign(sd(id!), { cost: Number(c), growth: Number(g), late: Number(l ?? g) }); }
  // --rmax=quickness:20 flytter et loft, og --rease=stride:1.7:1 en upgrades egen blide vækst og antal trin.
  for (const part of strArg('rmax')?.split(',') ?? []) { const [id, v] = part.split(':'); sd(id!).max = Number(v); }
  for (const part of strArg('rease')?.split(',') ?? []) { const [id, e, n] = part.split(':'); Object.assign(sd(id!), { ease: Number(e), soft: Number(n) }); }
  for (const part of strArg('rstep')?.split(',') ?? []) { const [id, v] = part.split(':'); sd(id!).step = Number(v); }
  {
    const lp = flag('rshoplate', 1), gp = flag('rshopgrow', 1), cm = flag('rshopcost', 1);
    for (const d of SHOP as ShopDef[]) if (d.max > 1) { d.growth = d.growth ** gp; if (d.late) d.late = d.late ** lp; d.cost = Math.round(d.cost * cm); }
  }
  resetZd();
}
/** 20-mobs runs: clears pr. time, og det første 20/20 clear pr. mob. */
const rLog = { clears: [] as number[], keys: 0, probe: [] as string[], deaths: [] as number[] };
const rProbe = args.includes('--rprobe');
let rProbeAt = 0;
function probeRuns(s: GameState): void {
  if (!runsOn || !rProbe || s.time < rProbeAt) return;
  rProbeAt = s.time + 600 - 1e-6;
  const h = lead(s), hs = heroStats(s, h), parts: string[] = [];
  for (const m of MOBS) {
    let lo = -14, hi = 14;
    for (let i = 0; i < 14; i++) {
      const mid = (lo + hi) / 2;
      shift(m, mid);
      const ok = runEstimate(s, h, m.id, hs).clears;
      shift(m, -mid);
      if (ok) lo = mid; else hi = mid;
    }
    parts.push(`${m.id}=${(m.power + lo).toFixed(2)}`);
  }
  rLog.probe.push(`RPROBE ${Math.round(s.time)} ${parts.join(' ')} lv=${s.heroes.map(x => x.level).join('/')}`);
}

/** Tidslinjen: første gang hver milepæl nås (sekunder), til sammenligning på tværs af seeds. */
const T: Record<string, number> = {};
const tset = (key: string, at?: number): void => { if (!(key in T)) T[key] = Math.round(at ?? s.time); };
/** Mining: tællere pr. time og Mine Bossernes forsøg. */
const mLog = { veins: [] as number[], ore: [] as number[][], tries: [0, 0, 0], fails: [] as string[], est: [] as string[], capped: {} as Record<string, number>, probe: [] as string[] };

/** Om der er noget at mine efter på en dybde: Ore til dybdens køb (opgraderinger og The Forge) eller årer til dens boss. */
function mineNeed(s: GameState, d: number): boolean {
  const i = d - 1;
  let need = 0;
  for (const u of MINE_UPS) {
    if (u.pay !== 'ore') continue;
    for (let n = Math.max(s.mine.up[u.id] ?? 0, u.band! * i); n < Math.min(u.max, u.band! * d); n++) need += mineUpPrice(u, n).amount;
  }
  if (!noForge) for (const sl of SLOTS) for (let lv = Math.max(forgeLevel(s, sl.id), i === 0 ? 0 : FORGE.bands[i - 1]!); lv < FORGE.bands[i]!; lv++) need += FORGE.ore[lv]!;
  return (s.mine.ores[i] ?? 0) < need || (s.mine.veins[i] ?? 0) < depthDef(d).veins;
}
/** Den dybde, en helt i minen skal stå på: den laveste åbne dybde, hvor der stadig er noget at mine efter. Ellers den dybeste. */
function mineTarget(s: GameState): number {
  for (let d = 1; d <= s.mine.depth; d++) if (mineNeed(s, d)) return d;
  return s.mine.depth;
}
/**
 * Hvem står i minen. Med én helt (før Copper Crusher) deler den sin tid: en andel af hver tyvende minut (--solomine), og hele tiden, mens den står på loftet
 * uden at kunne ascende, så længe der er noget at mine efter. Med to helte bestemmer --miner: second (helten, der ikke fører an, altid), rotate (helten med flest
 * ascensions miner, mens den anden indhenter), half (hver anden halve time), after:N (efter N minutter) og asc:N (når den har N ascensions).
 */
function assignMiners(s: GameState): void {
  if (!loop2 || !mineOpen(s)) return;
  const L = lead(s), depth = mineTarget(s);
  const wanted = Array.from({ length: s.mine.depth }, (_, i) => i + 1).some(d => mineNeed(s, d));
  const want = (h: Hero): boolean => {
    if (minerPolicy === 'none') return false;
    if (s.heroes.length < 2) {
      if (!wanted) return false;
      if (h.level >= levelCap(h.ascensions) && !ascensionUnlocked(s)) return true;
      return s.time % 1200 < 1200 * soloShare;
    }
    if (minerPolicy === 'rotate') {
      const other = s.heroes.find(x => x !== h)!;
      return h.ascensions > other.ascensions || (h.ascensions === other.ascensions && h !== s.heroes[0]);
    }
    // 20-mobs runs: lv:N lader Hero 2 farme, til den har level N, og rel:X, til den har andelen X af den andens level. Imens deler helten, der fører an, sin tid.
    if (minerPolicy.startsWith('lv:') || minerPolicy.startsWith('rel:')) {
      const other = s.heroes.find(x => x !== L)!;
      const ready = minerPolicy.startsWith('lv:') ? other.level >= Number(minerPolicy.slice(3)) : other.level >= Number(minerPolicy.slice(4)) * L.level;
      return h === L ? wanted && !ready && s.time % 1200 < 1200 * soloShare : ready;
    }
    // Mens den nye helt bygges op (asc:N), deler helten, der fører an, stadig sin tid med minen, som før den kom.
    if (minerPolicy.startsWith('asc:') && h === L) return wanted && s.heroes.some(x => x !== h && x.ascensions < Number(minerPolicy.slice(4))) && s.time % 1200 < 1200 * soloShare;
    if (h === L) return false;
    if (minerPolicy === 'half') return Math.floor(s.time / 1800) % 2 === 1;
    if (minerPolicy.startsWith('after:')) return s.time >= Number(minerPolicy.slice(6)) * 60;
    if (minerPolicy.startsWith('asc:')) return h.ascensions >= Number(minerPolicy.slice(4));
    return true;
  };
  for (const h of s.heroes) {
    const f = h.fight;
    if (want(h)) {
      if (f.mode === 'farm' || (f.mode === 'mine' && !f.boss && h.mine !== depth)) { h.auto = null; sendToMine(s, h, depth); }
    } else if (f.mode === 'mine' && !f.boss) leaveMine(s, h);
  }
}
/** Løfter et slots Forge Level og fører tidslinjen. */
function forgeSlot(s: GameState, id: SlotId): void {
  if (!forge(s, id)) return;
  const lv = forgeLevel(s, id);
  tset(`forge${lv}first`);
  if (SLOTS.every(x => forgeLevel(s, x.id) >= lv)) { tset(`forge${lv}all`); mark(s, `⚒ Forge Lv ${lv} i alle slots`); }
}
/** Bruger Ore: det billigste køb først, på tværs af Mining-opgraderinger og The Forge (som også koster Gold). Og sætter Gems i de åbne Sockets. */
const GEM_ORDER: GemId[] = ['sapphire', 'topaz', 'ruby', 'amethyst', 'emerald'];
function spendOre(s: GameState): void {
  if (!loop2 || !mineOpen(s)) return;
  for (let n = 0; n < 200; n++) {
    const options: { ore: number; buy: () => void }[] = [];
    for (const u of MINE_UPS) if (u.pay === 'ore' && canBuyMineUp(s, u.id)) options.push({ ore: mineUpCost(s, u.id).amount, buy: () => { buyMineUp(s, u.id); } });
    if (!noForge) for (const sl of SLOTS) if (canForge(s, sl.id)) options.push({ ore: forgeCost(s, sl.id)!.amount, buy: () => { forgeSlot(s, sl.id); } });
    if (!options.length) break;
    options.sort((a, b) => a.ore - b.ore)[0]!.buy();
  }
  // Gems: en slags pr. Socket, efter en fast rækkefølge (crit kun, når helten kan critte).
  const open = SLOTS.filter(sl => socketOpen(s, sl.id)), crit = heroStats(s, lead(s)).critChance > 0 || !!s.mine.gems.topaz;
  const have = GEM_ORDER.filter(id => s.mine.gems[id] && (id !== 'ruby' || crit));
  open.forEach((sl, i) => { const id = have[i] ?? null; if (s.mine.sockets[sl.id] !== id) socketGem(s, sl.id, id); });
}
/** Mine Bosserne: når der er minet nok årer, tager den helt, der står bedst, et forsøg, hvis skønnet giver margin nok. */
function tryMineBosses(s: GameState): void {
  if (!loop2 || !mineOpen(s)) return;
  for (const d of DEPTHS) {
    const st = mineBossStatus(s, d.depth);
    if (st !== 'ready') continue;
    let best: { h: Hero; left: number; wall: number } | null = null;
    for (const h of s.heroes) {
      if (h.fight.phase === 'dead' || h.fight.mode === 'boss' || h.fight.mode === 'dungeon') continue;
      bossDeck(s, () => mineBossClear(s, h, d.depth).left);
      setLoadout(s, h, () => mineBossClear(s, h, d.depth).left);
      const c = mineBossClear(s, h, d.depth);
      if (!best || c.left > best.left) best = { h, ...c };
    }
    if (!(`mready${d.depth}` in T) && best) { tset(`mready${d.depth}`); mLog.est.push(`${d.depth}:${best.left.toFixed(2)}:${Math.round(best.wall)}s`); mark(s, `⛏ ${d.boss.name} kan udfordres: skøn ${(best.left * 100).toFixed(0)} % liv tilbage, barrikaden ${Math.round(best.wall)} s`); }
    if (!best || best.left < MINE.margin || !canChallengeMineBoss(s, best.h, d.depth)) continue;
    const who = best.h, wall = best.wall;
    bossDeck(s, () => mineBossClear(s, who, d.depth).left);
    if (!challengeMineBoss(s, who, d.depth)) continue;
    if (cardsOn) cLog.bossDecks.push(`${d.boss.name}: ${deckNote(s)}`);
    mLog.tries[d.depth - 1]!++;
    const at = s.time;
    watch(() => who.fight.mode === 'mine' && !!who.fight.boss);
    if (s.defeated[d.boss.id]) mark(s, `⛏ ${d.boss.name} klaret på ${Math.round(s.time - at)} s (barrikaden ca. ${Math.round(wall)} s) · ${describe(s, who)}`);
  }
}
/** --mprobe: hvor stærk hver Mine Boss (og Mossy Burrow) højst måtte være lige nu, for at den bedste helt lige kunne klare den med margin. */
let mProbeAt = 0;
function probeMine(s: GameState): void {
  if (!loop2 || !mProbe || s.time < mProbeAt) return;
  mProbeAt = s.time + 600 - 1e-6;
  const parts: string[] = [];
  if (mineOpen(s)) for (const d of DEPTHS) {
    const p0 = d.boss.power;
    let lo = -4, hi = 30;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      d.boss.power = mid; resetMineBosses();
      const best = Math.max(...s.heroes.map(h => mineBossClear(s, h, d.depth).left));
      if (best >= MINE.margin) lo = mid; else hi = mid;
    }
    d.boss.power = p0; resetMineBosses();
    parts.push(`m${d.depth}=${lo.toFixed(2)}`);
  }
  {
    const r0 = BURROW.rooms, b0 = BURROW.boss;
    let lo = -8, hi = 12;
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) / 2;
      BURROW.rooms = [r0[0] + mid, r0[1] + mid]; BURROW.boss = b0 + mid; resetZd();
      if (Math.max(...s.heroes.map(h => zdClear(s, h, 'burrow').left)) >= ZD.margin) lo = mid; else hi = mid;
    }
    BURROW.rooms = r0; BURROW.boss = b0; resetZd();
    parts.push(`burrow=${(b0 + lo).toFixed(2)}`);
  }
  mLog.probe.push(`MPROBE ${Math.round(s.time)} ${parts.join(' ')} dmg=${mineDamage(s).toFixed(1)} spd=${mineSpeed(s).toFixed(2)}`);
}

/** --bprobe: hvor mange trin stærkere hver af zonernes bosser, der ikke er faldet, måtte være lige nu, for at en helt lige kunne slå den. */
const bProbe = args.includes('--bprobe');
let bProbeAt = 0;
const bProbeLog: string[] = [];
function probeBosses(s: GameState): void {
  if (!bProbe || s.time < bProbeAt) return;
  bProbeAt = s.time + 600 - 1e-6;
  const parts: string[] = [];
  BOSSES.forEach((b, i) => {
    if (s.defeated[b.id]) return;
    let lo = -8, hi = 10;
    for (let n = 0; n < 16; n++) {
      const mid = (lo + hi) / 2;
      shift(b, mid);
      const ok = s.heroes.some(h => estimate(s, h, b.id).wins);
      shift(b, -mid);
      if (ok) lo = mid; else hi = mid;
    }
    parts.push(`b${i + 1}=${lo.toFixed(2)}`);
  });
  bProbeLog.push(`BPROBE ${Math.round(s.time)} ${parts.join(' ')} ta=${totalAscensions(s)}`);
}

/** Pr. Dungeon: hvornår den åbnede, skønnet for den bedste helt i det øjeblik, den første sejr, runs vundet og tabt, og hvornår samlingen var 3/3. */
const zLog = {
  dungeons: new Map<string, { open: number; est: number; first: number; won: number; lost: number; full: number }>(),
  keys: [] as number[], relics: [] as string[], stones: [] as string[], manual: new Map<string, number>(), autoLost: 0,
};
const zOf = (id: ZdId) => {
  let t = zLog.dungeons.get(id);
  if (!t) zLog.dungeons.set(id, t = { open: -1, est: 0, first: -1, won: 0, lost: 0, full: -1 });
  return t;
};
/** Den helt, der står bedst til et run i en Dungeon, med sit dungeon-opsæt valgt efter det, og hvor meget liv den står til at have tilbage. */
function zBest(s: GameState, id: ZdId, only?: (h: Hero) => boolean, miners = false): { h: Hero; left: number } | null {
  let best: { h: Hero; left: number } | null = null;
  for (const h of s.heroes) {
    if ((only && !only(h)) || (h.mine > 0 && !miners)) continue;
    setLoadout(s, h, () => zdClear(s, h, id).left, 'dungeon');
    const left = zdClear(s, h, id).left;
    if (!best || left > best.left) best = { h, left };
  }
  return best;
}
/** Keystones: hver helt får den, der giver flest kills på dens mob, og den, der fører an, vælger først. */
function placeKeystones(s: GameState): void {
  if (!zdOn || zNoStone) { if (zNoStone) for (const h of s.heroes) h.keystone = null; return; }
  const free = new Set(KEYSTONES.filter(k => s.zd.keystones[k.id]).map(k => k.id));
  if (!free.size) return;
  const order = [...s.heroes].sort((a, b) => (a === lead(s) ? -1 : b === lead(s) ? 1 : 0)).filter(h => h.fight.mode === 'farm');
  for (const h of order) h.keystone = null;
  for (const h of s.heroes) if (h.keystone) free.delete(h.keystone);
  for (const h of order) {
    let best: KeystoneId | null = null, top = farmRate(s, h);
    for (const id of free) {
      h.keystone = id;
      const k = farmRate(s, h);
      if (k > top || (best === null && k >= top)) { top = k; best = id; }
    }
    h.keystone = best;
    if (best) free.delete(best);
  }
}
let zHold = false;
function doDelves(s: GameState): void {
  if (!zdOn) return;
  zHold = false;
  // Nye Dungeons: hvad siger skønnet i det øjeblik, de åbner? "Ingen Dungeon ved ankomst" er, at det er under nul for alle helte.
  for (const d of ZDUNGEONS) {
    const t = zOf(d.id);
    if (t.open >= 0 || !zdOpen(s, d.id)) continue;
    t.open = s.time;
    bossDeck(s, () => zBest(s, d.id)?.left ?? -9);
    t.est = zBest(s, d.id)?.left ?? -9;
    mark(s, `◆ ${d.name} åbner: skøn ${(t.est * 100).toFixed(0)} % liv tilbage${t.est > 0 ? ' · KAN KLARES VED ANKOMST' : ''}`);
  }
  // Det første run i en Dungeon tager botten selv, når skønnet giver margin nok.
  for (const d of ZDUNGEONS) {
    if (!zdOpen(s, d.id)) continue;
    // Mossy Burrow køres igen, når dens pause er gået, så længe Traveler's Charm kan blive bedre. De andre kører på Auto-Repeat efter den første sejr.
    const replay = zdWins(s, d.id) > 0;
    if (replay && !(zdFree(d.id) && zdWait(s, d.id) <= 0 && d.relics.some(r => !((s.zd.relics[r] ?? 0) > 0) || (s.zd.roll[r] ?? 0) < 0.9))) continue;
    // Det første run må gerne hente en helt op fra minen.
    if (!replay) bossDeck(s, () => zBest(s, d.id, h => h.fight.phase !== 'dead' && (h.fight.mode === 'farm' || (h.fight.mode === 'mine' && !h.fight.boss)), true)?.left ?? -9);
    const b = zBest(s, d.id, h => h.fight.phase !== 'dead' && (h.fight.mode === 'farm' || (!replay && h.fight.mode === 'mine' && !h.fight.boss)), !replay);
    if (!b || b.left < ZD.margin) continue;
    if (b.h.fight.mode === 'mine') leaveMine(s, b.h);
    // Uden en Key venter botten: den stående ordre sættes på pause, så den næste Key går til den nye Dungeon.
    if (!enterDelve(s, b.h, d.id)) { if (!zdFree(d.id)) zHold = true; continue; }
    zLog.manual.set(b.h.id, s.time);
    watch(() => !!b.h.fight.delve);
  }
}
/**
 * --zprobe: hvert 10. minut regnes det ud, hvor stærk hver Dungeon højst måtte være, for at den bedste helt lige kunne klare den (skønnet lig marginen):
 * bossens power, når hele Dungeonen flyttes op eller ned. Sådan lægges Dungeons efter, hvornår de skal kunne klares.
 */
const zProbe = args.includes('--zprobe');
const zProbeLog: string[] = [];
let zProbeAt = 0;
function probeDelves(s: GameState): void {
  if (!zdOn || !zProbe || s.time < zProbeAt) return;
  zProbeAt = s.time + 600 - 1e-6;
  const keep = s.heroes.map(h => [...h.dungeonAbilities]);
  const parts: string[] = [];
  for (const d of ZDUNGEONS) {
    const m = d as { rooms: [number, number]; boss: number }, r0 = d.rooms, b0 = d.boss;
    let lo = -12, hi = 12;
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) / 2;
      m.rooms = [r0[0] + mid, r0[1] + mid]; m.boss = b0 + mid;
      resetZd();
      if ((zBest(s, d.id)?.left ?? -9) >= ZD.margin) lo = mid; else hi = mid;
    }
    m.rooms = r0; m.boss = b0;
    parts.push(`${d.id}=${(b0 + lo).toFixed(2)}`);
  }
  resetZd();
  s.heroes.forEach((h, i) => { h.dungeonAbilities = keep[i]!; });
  zProbeLog.push(`ZDP ${Math.round(s.time)} ${parts.join(' ')}`);
}
/** Sætter den stående ordre til sidst i besøget, når points, ascension og abilities er på plads. */
function setAutos(s: GameState): void {
  if (!zdOn) return;
  if (zNoAuto || zHold) { for (const h of s.heroes) h.auto = null; return; }
  // Auto-Repeat: den Dungeon, hvis samling står lavest (Relics' levels og Keystonen), blandt dem, en helt klarer sikkert. Er alt hentet, den sidste for gearets skyld.
  const need = (d: (typeof ZDUNGEONS)[number]): number => loop2
    ? d.relics.reduce((n, r) => n + ((s.zd.relics[r] ?? 0) > 0 ? 1 - (s.zd.roll[r] ?? 0) : 3), 0) + (d.keystone ? (s.zd.keystones[d.keystone] ? 1 - (s.zd.roll[d.keystone] ?? 0) : 3) : 0)
    : d.relics.reduce((n, r) => n + (RELICS.find(x => x.id === r)!.max - (s.zd.relics[r] ?? 0)), 0) + (d.keystone && !s.zd.keystones[d.keystone] ? 3 : 0);
  const open = ZDUNGEONS.filter(d => autoOpen(s, d.id) && !zdFree(d.id));
  const farm = [...open].sort((x, y) => need(y) - need(x) || ZDUNGEONS.indexOf(y) - ZDUNGEONS.indexOf(x));
  let target: { id: ZdId; h: Hero } | null = null;
  for (const d of farm) {
    // Helst helten, der ikke fører an, så den stærkeste bliver ved med at farme. Ellers den, der står bedst.
    const second = s.heroes.length > 1 ? zBest(s, d.id, h => h !== lead(s)) : null;
    const b = second && second.left >= ZD.margin ? second : zBest(s, d.id);
    if (b && b.left >= ZD.margin) { target = { id: d.id, h: b.h }; break; }
  }
  for (const h of s.heroes) if (h !== target?.h) h.auto = null;
  if (target) {
    setAuto(s, target.h, target.id);
    setLoadout(s, target.h, () => zdClear(s, target!.h, target!.id).left, 'dungeon');
  }
}

// Kisterne er spillets egne (core/chest.ts): timeren, lageret, rarity ved fund, Shards og åbningen. Her ligger kun botten, der åbner dem,
// og flagene, der flytter tallene i CHEST. Tallene blev målt som en model her i simulatoren 25. nov. 2026, før de blev bygget ind i spillet.
Object.assign(CHEST, {
  first: flag('cfirst', CHEST.first), every: flag('cevery', CHEST.every), scout: flag('cscout', CHEST.scout),
  cap: flag('ccap', CHEST.cap), capPer: flag('ccapper', CHEST.capPer), drip: flag('cdrip', CHEST.drip),
  xpBase: flag('cxpbase', CHEST.xpBase), xpGrow: flag('cxpgrow', CHEST.xpGrow), xpShard: flag('cxpshard', CHEST.xpShard),
  slots: [1, 1, flag('cslot3', CHEST.slots[2]!), flag('cslot4', CHEST.slots[3]!)],
  upgrade: flag('cupgrade', CHEST.upgrade),
  gold: flag('cgold', CHEST.gold), goldShard: flag('cgoldshard', CHEST.goldShard),
  scrolls: flag('cscrolls', CHEST.scrolls), gear: flag('cgear', CHEST.gear), heroXp: flag('cheroxp', CHEST.heroXp), echo: flag('cecho', CHEST.echo),
  rate: { cxp: flag('rcxp', CHEST.rate.cxp), gold: flag('rgold', CHEST.rate.gold), golden: flag('rgolden', CHEST.rate.golden), scroll: flag('rscroll', CHEST.rate.scroll), gear: flag('rgear', CHEST.rate.gear), hero: flag('rhero', CHEST.rate.hero), echo: flag('recho', CHEST.rate.echo) },
});
{
  const odds = flag('codds', 1);
  CHEST.odds = CHEST.odds.map(p => p * odds);
  CHEST.oddsPer = CHEST.oddsPer.map(p => p * odds);
}
// Scouts trin i shoppen er sekunder mellem kister.
if (!loop2) SHOP.find(d => d.id === 'scout')!.step = CHEST.scout;
const SHARD_IDS: ShardId[] = SHARDS.map(d => d.id);
const CH = {
  /** Sekunder mellem to åbninger (0: ved hvert besøg), og om botten altid bruger en Chest XP Shard først. */
  open: flag('copen', 0), xpFirst: !args.includes('--cloot'),
  /** Botten: `save` gemmer Scroll, Gear og Echo Shards til kister fra `save` og op (1: Rare) og bruger kun dem på en lavere kiste,
      den har flere af end `reserve`. `naive` bruger samme rækkefølge på alle kister. */
  bot: (args.find(a => a.startsWith('--cbot='))?.split('=')[1] ?? 'save') as 'save' | 'naive', save: flag('csave', 1), reserve: flag('creserve', 6),
};
const zero = (): Record<ShardId, number> => Object.fromEntries(SHARD_IDS.map(id => [id, 0])) as Record<ShardId, number>;
const five = (): number[] => [0, 0, 0, 0, 0];
const chest = {
  lastOpen: 0, level: 1, used: zero(), openedBy: five(), usedIn: { scroll: five(), gear: five(), echo: five() },
  scrolls: 0, gold: 0, drops: 0, heroXp: 0, echoes: 0, upgrades: 0, marks: [] as string[], series: [] as string[],
};
/** Skriver et nyt Chest Level i loggen (det kan komme fra en åbning eller fra dryppet, når lageret er fuldt). */
function chestLevels(): void {
  for (; chest.level < s.chests.level; ) {
    chest.level++;
    chest.marks.push(`${chest.level}: ${fmtTime(s.time).trim()}`);
    if (chest.level <= 3 || [CHEST.slots[2], CHEST.slots[3], 8, 10, 20].includes(chest.level)) mark(s, `▣ Chest Lv ${chest.level} · ${chestSlots(s)} slots · lager ${chestCap(s)}`);
  }
}
/** Åbner én kiste: botten sætter Shards i slottene efter kistens rarity og lader spillet åbne den. */
function openOne(from: number): void {
  const c = s.chests, h = lead(s);
  // Gear og Hero XP følger helten, der fører an.
  c.hero = h.id;
  const room = h.level < levelCap(h.ascensions);
  // De gode Shards (Scroll, Echo, Gear) gemmes til de sjældne kister.
  let want: ShardId[];
  if (CH.bot === 'naive') want = CH.xpFirst ? ['cxp', 'scroll', 'echo', 'gold', 'gear', 'hero'] : ['scroll', 'gold', 'echo', 'gear', 'hero', 'cxp'];
  else if (from >= CH.save) want = ['scroll', 'echo', 'gear', 'cxp', 'gold', 'hero'];
  else want = ['cxp', ...(['scroll', 'gear', 'echo'] as ShardId[]).filter(id => c.shards[id] > CH.reserve), 'gold', 'hero'];
  const pick = want.filter(id => c.shards[id] > 0 && (id !== 'hero' || room) && (id !== 'scroll' || abilitiesUnlocked(s))).slice(0, chestSlots(s));
  c.load[from] = CHEST.slots.map((_, i) => pick[i] ?? null);
  const o = openChest(s, from);
  if (!o) return;
  for (const id of o.used) chest.used[id]++;
  if (o.rarity > o.from) chest.upgrades++;
  chest.openedBy[o.rarity]!++;
  for (const id of ['scroll', 'gear', 'echo'] as const) if (o.used.includes(id)) chest.usedIn[id][o.rarity]!++;
  chest.echoes += o.pops.length - 1;
  for (const p of o.pops) { chest.gold += p.gold; chest.scrolls += p.scrolls; chest.drops += p.items; chest.heroXp += p.xp; }
}
function openChests(): void {
  if (!chestTuning.on || (CH.open > 0 && s.time - chest.lastOpen < CH.open)) return;
  chest.lastOpen = s.time;
  // De sjældne kister først, så de gode Shards havner dér, hvor de ganges mest.
  for (let ri = RARITIES.length - 1; ri >= 0; ri--) while (s.chests.stock[ri]! > 0) openOne(ri);
  chestLevels();
}

// ---------- Cards & Booster Packs ----------
const pFocus = flag('pfocus', 2), pBot = strArg('pbot') ?? 'mix', pEvery = flag('pevery', 5);
const noDeck = args.includes('--nodeck'), deckFix = args.includes('--deckfix'), noUpgrade = args.includes('--noupgrade');
const cLog = {
  /** Hvert køb: tidspunkt, slags og pris. */
  packs: [] as { t: number; pack: PackId; price: number }[],
  /** Kort trukket pr. rarity, og hvornår hvert Epic og Legendary faldt. */
  pulls: [0, 0, 0, 0], rare: [] as string[], pity: 0, upgrades: 0, spent: 0, forgeGold: 0, focusSpent: 0,
  /** Hvor mange forskellige kort der ejes pr. rarity på faste tidspunkter. */
  snaps: {} as Record<string, string>,
  swaps: 0, bossDecks: [] as string[],
};
const C_SHORT: Record<CardId, string> = {
  blade: 'Bla', quickstep: 'Qui', keeneye: 'Kee', breaker: 'Brk', slayer: 'Sla', arcane: 'Arc', heart: 'Hea', campfire: 'Cmp', swift: 'Swi', guard: 'Grd', vanguard: 'Van', fasttrack: 'Fas',
  pouch: 'Pou', study: 'Stu', spoils: 'Spo', greed: 'Gre', scavenger: 'Sca', polish: 'Pol', cart: 'Crt', pick: 'Pic', mstride: 'MSt', radar: 'Rad', craft: 'Crf', motherlode: 'Mot',
};
const deckNote = (s: GameState): string => deck(s).map(id => C_SHORT[id] + cardLevel(s, id)).join(' ') || 'tomt';
/** Forskellige kort, der ejes, pr. rarity: "4/2/1/0". */
const ownedBy = (s: GameState): string => CARD_RARITIES.map((_, r) => CARD_LIST.filter(d => d.rarity === r && cardOwned(s, d.id)).length).join('/');
function snapCards(s: GameState): void {
  for (const [key, at] of [['15m', 900], ['1h', 3600], ['2h', 7200], ['6h', 21600], ['12h', 43200], ['24h', 86400]] as const)
    if (!(key in cLog.snaps) && s.time >= at - 1e-6) cLog.snaps[key] = `${ownedBy(s)}:${CARD_LIST.reduce((n, d) => n + s.cards.got[d.id], 0)}`;
}
function openPack(s: GameState, pack: PackId): void {
  const r = buyPack(s, pack);
  if (!r) return;
  cLog.packs.push({ t: Math.round(s.time), pack, price: r.price });
  cLog.spent += r.price;
  if (pack !== 'standard' && pack !== 'starter') cLog.focusSpent += r.price;
  shopBuys.push(Math.round(s.time));
  if (r.pity) cLog.pity++;
  for (const c of r.cards) {
    cLog.pulls[c.rarity]!++;
    if (c.rarity >= 2) {
      cLog.rare.push(`${c.id}:${Math.round(s.time)}`);
      mark(s, `✧ ${CARD_RARITIES[c.rarity]}: ${cardDef(c.id).name}${c.isNew ? ' (nyt)' : ' (kopi)'} fra ${pack}`);
    }
    if (c.isNew) tset('card:' + c.id);
  }
  for (const set of CARD_SETS) if (setTier(s, set.id) > 0 && !(('set:' + set.id) in T)) { tset('set:' + set.id); mark(s, `✧ Sættet ${set.name} er samlet`); }
}
/** Opgraderer alle kort, der har kopier nok. Kort stiger ikke af sig selv, så det er bottens tryk på Upgrade. */
function upgradeCards(s: GameState): void {
  if (noUpgrade) return;
  for (let n = 0; n < 200; n++) {
    const ready = cardsReady(s);
    if (!ready.length) break;
    for (const id of ready) if (upgradeCard(s, id)) cLog.upgrades++;
  }
}
/**
 * Bruger Gold på packs, igen og igen. Standard er hverdagens pack. En Focused Pack koster 2,5 gange så meget, så botten køber den som en jagt:
 * hver femte pack er en Focused Pack (--pevery=5, 0 er aldrig) fra det sæt, der er billigst (de går på skift).
 * Med --ploose (hvert sæt sit eget prisspor) køber den det, der giver mest for pengene, hvor en Focused Pack tæller som --pfocus Standard.
 * The Forge koster også Gold og står i samme kø efter sin pris, som den gjorde med shoppen.
 */
function buyCards(s: GameState): void {
  if (noShop || !cardsUnlocked(s)) return;
  const focused = (p: PackId): boolean => p !== 'standard' && p !== 'starter';
  for (let n = 0; n < 500; n++) {
    const open = packsOpen(s).filter(p => p === 'starter' || !((pBot === 'std' && focused(p)) || (pBot === 'focus' && !focused(p))));
    const options: { rank: number; buy: () => void }[] = [];
    let saving = Infinity;
    if (CARDS.price.tied) {
      // Hver --pevery'ende pack er en Focused Pack (det billigste sæt, så de går på skift). Botten sparer op til den og køber ikke Standard imens.
      const bought = cLog.packs.length, foc = cLog.packs.filter(x => focused(x.pack)).length;
      const due = pEvery > 0 && bought > 0 && (foc + 1) * pEvery <= bought + 1 ? open.filter(focused).sort((x, y) => packPrice(s, x) - packPrice(s, y))[0] : undefined;
      if (due && canBuyPack(s, due)) { openPack(s, due); continue; }
      if (due) saving = packPrice(s, due);
      else for (const p of open) if (!focused(p) && canBuyPack(s, p)) options.push({ rank: packPrice(s, p), buy: () => openPack(s, p) });
    } else for (const p of open) if (canBuyPack(s, p)) options.push({ rank: packPrice(s, p) / (focused(p) ? pFocus : 1), buy: () => openPack(s, p) });
    // The Forge står i samme kø efter sin pris i Gold. Mens botten sparer op til en Focused Pack, købes kun et Forge Level, der er billigere end den.
    if (!noForge) for (const sl of SLOTS) if (canForge(s, sl.id)) { const gold = forgeCost(s, sl.id)!.gold; if (gold < saving) options.push({ rank: gold, buy: () => { cLog.forgeGold += gold; forgeSlot(s, sl.id); shopBuys.push(Math.round(s.time)); } }); }
    if (!options.length) break;
    options.sort((x, y) => x.rank - y.rank);
    options[0]!.buy();
  }
  upgradeCards(s);
}
/** Fylder decket ét kort ad gangen: hver gang det kort, der løfter scoren mest. */
function greedyDeck(s: GameState, score: () => number): void {
  if (noDeck || !cardsOn || deckLocked(s)) return;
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
/** Ore pr. sekund for en helt på en dybde, med kontoens Mining-tal lige nu. */
function oreRate(s: GameState, depth: number): number {
  const rich = richChance(s), hp = veinHp(depth) * (1 + rich * (MINE.rich.hp - 1));
  return (oreYield(s) * (1 + doubleOre(s)) * (1 + rich * (MINE.rich.ore - 1))) / (hp / (mineHit(s) * mineSpeed(s)) + mineWalkTime(s));
}
let deckSig = '', deckVisit = 0, farmNow = '';
/**
 * Decket til hverdagen: det, der giver mest XP og Gold pr. sekund for heltene i zonerne og mest Ore for dem i minen, hver målt mod et tomt deck.
 * Et deck, der lader helten, der fører an, klare den næste mob 20/20, vinder over alt andet. De effekter, skønnet over et run ikke kender
 * (Keys, Scrolls, drops, rolls og The Forges pris), tæller med en fast vægt.
 */
function farmDeck(s: GameState): void {
  if (noDeck || !cardsOn || deckLocked(s) || !cardsUnlocked(s)) return;
  const frontier = openMobs(s).filter(m => !((s.runs.clears[m.id] ?? 0) > 0)).at(-1), top = lead(s);
  const sig = [s.cards.rev, deckSlots(s), frontier?.id, ...s.heroes.map(h => h.fight.mode + ':' + h.target + ':' + h.mine)].join('|');
  deckVisit++;
  // Decket vælges om, når noget er ændret (kort, slots, mål), og ellers hvert tredje besøg.
  if (deckFix && deck(s).length >= Math.min(deckSlots(s), CARD_LIST.filter(d => cardOwned(s, d.id)).length)) return;
  if (sig === deckSig && deckVisit % 3 !== 0) return;
  setDeck(s, []);
  const zdKeys = ZDUNGEONS.some(d => zdOpen(s, d.id) && !zdFree(d.id)), zdAny = ZDUNGEONS.some(d => zdOpen(s, d.id));
  const base = s.heroes.map(h => {
    if (h.fight.mode === 'mine') return { xp: 0, gold: 0, ore: oreRate(s, Math.max(1, h.mine)) };
    const e = runEstimate(s, h, h.target);
    return { xp: e.xp / e.time, gold: e.gold / e.time, ore: 0 };
  });
  const score = (): number => {
    let v = 0;
    s.heroes.forEach((h, i) => {
      const b = base[i]!;
      if (h.fight.mode === 'mine') { if (!h.fight.boss && b.ore > 0) v += oreRate(s, Math.max(1, h.mine)) / b.ore; return; }
      const e = runEstimate(s, h, h.target);
      if (b.xp > 0) v += e.xp / e.time / b.xp;
      if (b.gold > 0) v += e.gold / e.time / b.gold;
      // Et deck, der lader helten klare sin egen mob, går forud for mere Gold og XP: ellers vælger botten et deck, helten dør med.
      v += (e.clears ? 20 : 0) + (4 * e.kills) / RUNS.len;
    });
    if (frontier) { const e = runEstimate(s, top, frontier.id); v += (e.clears ? 1000 + e.left : 0) + e.kills / RUNS.len; }
    const fx = cardFx(s);
    v += fx.scav * 1 + fx.ddrop * 0.5 + fx.tempo * 0.2 + fx.forgeOre * 0.5 + fx.forgeGold * 0.5 + fx.rich * 2 + fx.geode * 0.1;
    if (zdKeys) v += fx.keys * 0.6 + fx.freeRun * 0.6;
    if (zdAny) v += fx.scrolls * 0.5 + fx.polish * 0.3;
    return v;
  };
  greedyDeck(s, score);
  const now = [...deck(s)].sort().join(',');
  if (now !== farmNow) { if (farmNow) cLog.swaps++; farmNow = now; }
  deckSig = [s.cards.rev, deckSlots(s), frontier?.id, ...s.heroes.map(h => h.fight.mode + ':' + h.target + ':' + h.mine)].join('|');
}
/** Decket til et forsøg mod en boss (eller en Mine Boss eller et første run i en Dungeon): det, der giver den bedste score i skønnet. */
function bossDeck(s: GameState, score: () => number): void {
  if (deckFix) return;
  greedyDeck(s, score);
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
else if (loop2) s.dungeon.seen = true;
else if (startOpening(s)) run = { at: 0, was: 0, why: '' };

/** Lader tiden gå, ét sekund ad gangen, så dungeonens hændelser får deres eget tidspunkt. Returnerer alt, der skete. */
function pass(seconds: number): GameEvent[] {
  const ev: GameEvent[] = [];
  for (let left = Math.min(seconds, end - s.time); left > 1e-6; left -= 1) {
    const dv: GameEvent[] = [];
    advance(s, Math.min(1, left), undefined, dv);
    for (const h of s.heroes) {
      if (h.level < levelCap(h.ascensions)) continue;
      if (h.ascensions === 0) tset('cap1');
      capLog.seconds.set(h.id, (capLog.seconds.get(h.id) ?? 0) + Math.min(1, left));
      // XP fra kills i dette sekund er gået tabt (helten stod på loftet).
      for (const e of dv) if (e.t === 'kill' && e.hero === h.id) capLog.lost += e.xp;
    }
    for (const e of dv) {
      if (e.t === 'unlock') { tset('u:' + e.feature); if (loop2) mark(s, `▼ ${e.feature} åbner (${describe(s, lead(s))})`); }
      if (e.t === 'recruit') tset('hero2');
      if (e.t === 'mobOpen') tset('mob:' + e.mob);
      if (e.t === 'zdOpen') tset('zdopen:' + e.id);
      if (e.t === 'bossWin') tset('boss:' + e.boss);
      if (e.t === 'ability') tset('ab:' + e.id);
      if (e.t === 'floor' && e.first) tset('floor:' + e.floor);
      if (e.t === 'chest') tset('chest' + s.lifetime.chests);
      if (e.t === 'mineOpen') { tset('mining'); mark(s, '⛏ Mining åbner'); }
      if (e.t === 'clear') {
        const hr = Math.floor(s.time / 3600);
        rLog.clears[hr] = (rLog.clears[hr] ?? 0) + 1;
        if (e.key) rLog.keys++;
        if (e.first) { tset('clear:' + e.mob); mark(s, `✔ ${mobDef(e.mob).name} 20/20 første gang (${describe(s, s.heroes.find(x => x.id === e.hero)!)})`); }
      }
      if (e.t === 'death') { const hr = Math.floor(s.time / 3600); rLog.deaths[hr] = (rLog.deaths[hr] ?? 0) + 1; }
      if (e.t === 'vein') {
        const hr = Math.floor(s.time / 3600);
        mLog.veins[hr] = (mLog.veins[hr] ?? 0) + 1;
        (mLog.ore[hr] ??= [0, 0, 0])[e.depth - 1]! += e.ore;
        if (e.gem && e.kept) mark(s, `◆ Gem: ${e.gem.id} T${e.gem.tier} ${Math.round(e.gem.q * 100)} % (+${(gemValue(e.gem) * 100).toFixed(1)} %)${e.kind === 'geode' ? ' fra en Geode' : ''}`);
      }
      if (e.t === 'mineBoss') {
        const b = DEPTHS.find(d => d.boss.id === e.boss)!;
        if (e.won) { tset('mboss' + b.depth); if (s.mine.depth > b.depth) tset('depth' + (b.depth + 1)); }
        else { mLog.fails.push(`${b.depth}:${e.wall ? `barrikade ${e.wall}` : `boss ${Math.round((e.left ?? 1) * 100)}%`}`); mark(s, `⛏ ${b.boss.name}: helten faldt (${e.wall ? `${e.wall} årer tilbage` : `bossen på ${Math.round((e.left ?? 1) * 100)} %`})`); }
      }
      if (e.t === 'chest' && e.first) mark(s, '▣ Den første kiste');
      if (e.t === 'chest' && e.rarity >= 3) mark(s, `▣ ${RARITIES[e.rarity]!.name} kiste fundet${e.stored ? '' : ' (ingen plads)'}`);
      if (e.t === 'kill') capLog.xp += e.xp;
      if (e.t === 'kill' && e.rare) { rareLog.met[e.rare]++; if (e.rare === 'elite' && e.drop) rareLog.drops += e.double ? 2 : 1; }
      if (e.t === 'death' && e.rare) rareLog.deaths++;
      if (e.t === 'floor' && e.first && (floorsOn || e.floor % 5 === 0)) dFirst.push(`${e.floor}: ${fmtTime(s.time).trim()}`);
      if (e.t === 'floorUnlock') mark(s, `▼ Floor ${e.floor} · ${DUNGEON_UNLOCKS.find(u => u.id === e.id)!.name} (${describe(s, dungeonRunner(s) ?? lead(s))})`);
      if (e.t === 'recruit') mark(s, '▼ Hero 2 slutter sig til');
      if (e.t === 'key') { const hr = Math.floor(s.time / 3600); zLog.keys[hr] = (zLog.keys[hr] ?? 0) + 1; }
      if (e.t === 'delve') {
        const t = zOf(e.id), by = zLog.manual.get(e.hero), d = zdDef(e.id);
        if (e.won) {
          t.won++;
          if (t.first < 0) { t.first = s.time; tset('zd:' + e.id); mark(s, `◆ ${d.name} klaret første gang · ${describe(s, s.heroes.find(h => h.id === e.hero)!)}`); }
          for (const r of e.relics) {
            zLog.relics.push(`${r.id}:${r.q !== undefined ? Math.round(r.q * 100) + (r.best ? '*' : '') : r.level}:${Math.round(s.time)}`);
            if (r.q === undefined) mark(s, `◇ ${RELICS.find(x => x.id === r.id)!.name} Lv ${r.level}`);
            else if (r.best) mark(s, `◇ ${RELICS.find(x => x.id === r.id)!.name}: roll ${Math.round(r.q * 100)} % (+${(relicValue(s, r.id) * 100).toFixed(1)} %)`);
          }
          if (e.keystone && (!e.stone || e.stone.best)) { zLog.stones.push(`${e.keystone}:${Math.round(s.time)}:${t.won}${e.stone ? ':' + Math.round(e.stone.q * 100) : ''}`); mark(s, `◈ Keystone: ${KEYSTONES.find(k => k.id === e.keystone)!.name} (efter ${t.won} runs)${e.stone ? ` roll ${Math.round(e.stone.q * 100)} %` : ''}`); }
          if (t.full < 0 && zdCollected(s, e.id) >= zdUniques(e.id)) { t.full = s.time; mark(s, `◈ ${d.name}: samlingen er fuld`); }
        } else {
          t.lost++;
          if (by === undefined) zLog.autoLost++;
          mark(s, `◆ ${d.name}: helten faldt i rum ${e.room + 1}${by === undefined ? ' (Auto-Repeat stopper)' : ''}`);
        }
        zLog.manual.delete(e.hero);
      }
      if (e.t === 'dungeonEnd') {
        const took = run ? s.time - run.at : 0;
        if (e.record) { dBeat++; dLongest = Math.max(dLongest, took); }
        if (floorsOn) {
          const floor = e.from;
          fLog.tries.set(floor, (fLog.tries.get(floor) ?? 0) + 1);
          if (e.won) fLog.wins.push(took);
          else if (run?.was === 0 && !fLog.opening) fLog.opening = `rum ${e.room}/${floorRooms(floor)} efter ${Math.round(took)} s`;
          else { fLog.fails++; fLog.failRooms.push(`F${floor}:${e.room}/${floorRooms(floor)}`); }
        }
        if (floorsOn && run?.was === 0 && !e.won) mark(s, `▼ Åbningen: helten faldt i rum ${(e.room ?? 0) + 1} af ${floorRooms(e.from)} på Floor ${e.from} efter ${Math.round(took)} s`);
        else if (floorsOn && e.won) mark(s, `▼ Floor ${e.from} klaret på ${Math.round(took)} s${run?.why ? ` (${run.why})` : ''} · ${describe(s, lead(s))}`);
        else if (floorsOn) { /* et forsøg, der fejlede, står i oversigten */ }
        else if (run?.was === 0) mark(s, `▼ Åbningen: floor ${e.reached} klaret, helten døde på floor ${e.reached + 1} efter ${Math.round(took)} s`);
        else if (run?.why) mark(s, `▼ ${run.why}: floor ${run.was} → ${s.dungeon.record} (${Math.round(took)} s fra floor ${e.from})`);
        run = null;
      }
    }
    ev.push(...dv);
    while (D_TIMES.length && s.time >= D_TIMES[0]! * 60 - 1e-6) dSamples.push(`${fmtTime(D_TIMES.shift()! * 60).trim()}: ${s.dungeon.record}`);
    while (s.time >= (goldSeries.length + 1) * 300 - 1e-6) { goldSeries.push(Math.round(Number(s.lifetime.gold))); aLog.series.push(s.abilities.earned); rareSeries.push(`${s.lifetime.chests}/${s.lifetime.elites}/${s.lifetime.goldens}/${s.lifetime.kills}`); chest.series.push(`${s.chests.level}/${s.chests.opened}/${chest.scrolls}`); }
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
    if (e.t === 'mobOpen' && runsOn) { const r = runEstimate(s, lead(s), e.mob); mark(s, `  ${mobDef(e.mob).name} åbner (${zoneDef(mobDef(e.mob).zone).name}): skøn ${r.kills}/${RUNS.len}`); }
    else if (e.t === 'mobOpen') mark(s, `  ${mobDef(e.mob).name} åbner (${zoneDef(mobDef(e.mob).zone).name}): ${estimate(s, lead(s), e.mob).difficulty}`);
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
    bossDeck(s, bossScore(s, h, b.id));
    setLoadout(s, h, bossScore(s, h, b.id));
    bossDeck(s, bossScore(s, h, b.id));
    tset('ready:' + b.id);
    if (estimate(s, h, b.id).wins) T['atopen:' + b.id] = 1;
    mark(s, `${b.name} er klar: ${estimate(s, h, b.id).wins ? 'kan slås med det samme' : 'for stærk endnu'} (${describe(s, h)})`);
  }
  const bestBefore = Object.fromEntries(SLOTS.map(sl => [sl.id, s.gear[sl.id].best]));
  doBounties(s);
  openChests();
  mergeEverything(s);
  for (const sl of SLOTS) if (s.gear[sl.id].best > bestBefore[sl.id]!) { mark(s, `${sl.id} T${s.gear[sl.id].best} (merge)`); why ||= `${sl.id} T${s.gear[sl.id].best}`; }
  seatMount(s);
  // Et besøg som en spiller ville gøre det: brug points og Gold, tag bossen, tag et forsøg i dungeonen på toppen, og ascend til sidst.
  placePoints(s);
  if (cardsOn) buyCards(s); else if (shopUnlocked(s)) buyShopUpgrades(s);
  snapCards(s);
  spendOre(s);
  spendScrolls(s);
  tryBosses(s);
  watch(() => s.heroes.some(h => h.fight.mode === 'boss'));
  tryMineBosses(s);
  if (loop2) for (const sl of SLOTS) if (!(sl.id in mLog.capped) && s.gear[sl.id].best >= mergeCap(s, sl.id) && mergeCap(s, sl.id) < MAX_TIER) { mLog.capped[sl.id] = Math.round(s.time); mark(s, `⚒ ${sl.id} står på loftet T${mergeCap(s, sl.id)} (Forge Lv ${forgeLevel(s, sl.id)})`); }
  tryDungeon(s, why);
  watch(() => !!dungeonRunner(s));
  // I Floor-modellen slutter et forsøg ved sejr. En spiller ville trykke "Try Floor N+1", så længe helten står til at klare det næste.
  for (let i = 0, was = -1; floorsOn && i < 20 && s.dungeon.record !== was; i++) {
    was = s.dungeon.record;
    tryDungeon(s, '');
    watch(() => !!dungeonRunner(s));
  }
  // Zone Dungeons: de første runs på nye Tiers, og Auto-Repeat som en stående ordre.
  doDelves(s);
  // Det, forsøget åbnede, bruges med det samme.
  doBounties(s);
  if (cardsOn) buyCards(s); else if (shopUnlocked(s)) buyShopUpgrades(s);
  if (ascensionUnlocked(s)) tryAscend(s);
  placeStars(s);
  placePoints(s);
  // Abilities: de, der giver flest kills på heltens mob, før og efter valget af mob. Og Scrolls fra forsøget bruges.
  farmDeck(s);
  for (const h of s.heroes) setLoadout(s, h, farmScore(s, h));
  chooseTargets(s);
  farmDeck(s);
  for (const h of s.heroes) setLoadout(s, h, farmScore(s, h));
  placeKeystones(s);
  spendScrolls(s);
  probeDelves(s);
  setAutos(s);
  spendOre(s);
  assignMiners(s);
  probeMine(s);
  probeBosses(s);
  probeRuns(s);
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
if (zdOn) {
  const z = s.zd;
  console.log(`Zone Dungeons: Keys fundet ${z.found}, brugt ${z.used}, tilbage ${z.keys} · runs vundet ${z.won}, tabt ${z.lost} (heraf ${zLog.autoLost} på Auto-Repeat) · Scrolls ${z.scrolls} · rum ×${ZD.roomHp} liv, boss ×${ZD.bossHp} liv og ×${ZD.bossDmg} skade · Keys ${ZD.keys.mob}/${ZD.keys.elite} og ${ZD.keys.gift} fra den første boss`);
  for (const d of ZDUNGEONS) {
    const t = zOf(d.id);
    console.log(`ZD ${d.id} open=${Math.round(t.open)} est=${t.est.toFixed(2)} first=${Math.round(t.first)} won=${t.won} lost=${t.lost} full=${Math.round(t.full)} power=${d.rooms[0]}-${d.rooms[1]}/${d.boss}`);
  }
  console.log('ZDKEYS ' + Array.from({ length: Math.ceil(hours) }, (_, i) => zLog.keys[i] ?? 0).join(' '));
  console.log('ZDRELICS ' + RELICS.map(r => `${r.id}=${z.relics[r.id]}`).join(' ') + ' | ' + zLog.relics.join(' '));
  console.log('ZDSTONES ' + KEYSTONES.map(k => `${k.id}=${z.keystones[k.id] ? 1 : 0}`).join(' ') + ' | ' + zLog.stones.join(' ') + ' | ' + s.heroes.map(h => `${h.name}:${h.keystone ?? '-'}`).join(' '));
  for (const line of zProbeLog) console.log(line);
  // Hvad hver Keystone er værd for helten, der fører an, lige nu: kills pr. minut på dens mob, og liv tilbage efter et run i hver Dungeon.
  {
    const h = lead(s), was = h.keystone, row: string[] = [];
    for (const id of [null, ...KEYSTONES.map(k => k.id)] as (KeystoneId | null)[]) {
      h.keystone = id;
      row.push(`${id ?? 'none'}=${estimate(s, h, h.target).killsPerMinute.toFixed(2)}/${ZDUNGEONS.map(d => zdClear(s, h, d.id).left.toFixed(2)).join('/')}`);
    }
    h.keystone = was;
    console.log('ZDVALUE ' + row.join(' '));
  }
  console.log(`ZDSUM found=${z.found} used=${z.used} won=${z.won} lost=${z.lost} autolost=${zLog.autoLost} scrolls=${z.scrolls}`);
}
if (shadowLog.length) console.log(shadowLog.join('\n'));
if (floorsOn) {
  const w = [...fLog.wins].sort((a, b) => a - b), med = w.length ? w[w.length >> 1]! : 0;
  console.log(`  Floor-modellen: åbningen ${fLog.opening || 'vundet'} · vindende forsøg ${w.length}: ${Math.round(w[0] ?? 0)}-${Math.round(w[w.length - 1] ?? 0)} s (median ${Math.round(med)}) · fejlede forsøg ${fLog.fails}${fLog.failRooms.length ? ` (${fLog.failRooms.join(' ')})` : ''} · bedste rum på næste Floor ${s.dungeon.best ?? 0}/${floorRooms(s.dungeon.record + 1)}`);
  console.log('  Floors: ' + Array.from({ length: Math.min(22, s.dungeon.record + 2) }, (_, i) => { const n = i + 1, g = floorDef(roomKey(n, floorRooms(n))); return `${n}:${floorDef(roomKey(n, 1)).look}→${Math.round(floorAnchor(n) * 10) / 10}${g.enrage ? 'E' : ''}`; }).join(' '));
}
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
if (chestTuning.on) {
  chestLevels();
  const list = (r: Record<ShardId, number>) => SHARD_IDS.map(id => `${id} ${r[id]}`).join(' · '), c = s.chests;
  console.log(`  Chests: Lv ${c.level} · fået ${s.lifetime.chests} · åbnet ${c.opened} · over lageret ${c.over} · på lager ${chestsStored(s)}/${chestCap(s)} · Scrolls ${chest.scrolls} · Gold ${fmt(chest.gold)} · drops ${chest.drops} · Hero XP ${fmt(chest.heroXp)} · Echoes ${chest.echoes} · Upgrades ${chest.upgrades} · mod næste level ${Math.round((c.xp / chestXpNeed(c.level)) * 100)}%`);
  console.log(`  Rarity fundet: ${RARITIES.map((r, i) => `${r.name} ${c.gotBy[i]}`).join(' · ')} | åbnet som: ${RARITIES.map((r, i) => `${r.name} ${chest.openedBy[i]}`).join(' · ')}`);
  console.log(`  Gode Shards brugt i (Normal til Mythic): scroll ${chest.usedIn.scroll.join('/')} · gear ${chest.usedIn.gear.join('/')} · echo ${chest.usedIn.echo.join('/')}`);
  console.log(`  Chest level nået: ${chest.marks.join(' · ')}`);
  console.log(`  Shards fundet: ${list(c.found)}`);
  console.log(`  Shards brugt: ${list(chest.used)}`);
  console.log(`  Chest level/åbnet/Scrolls hvert 5. min: ${chest.series.join(',')}`);
}
// Tidslinjen til sammenligning på tværs af seeds (sekunder), og resten af det, der måles i Core Loop 2.0.
if (rareLog.at.elite !== undefined) T.elites = Math.round(rareLog.at.elite);
if (rareLog.at.golden !== undefined) T.goldens = Math.round(rareLog.at.golden);
console.log('T ' + Object.entries(T).map(([k, v]) => `${k}=${v}`).join(' '));
{
  const hrs = Math.ceil(hours), perHour = (f: (i: number) => number | string) => Array.from({ length: hrs }, (_, i) => f(i)).join(' ');
  const at = (sec: number, pick: (r: string[]) => number): number => { const row = rareSeries[Math.min(rareSeries.length, Math.round(sec / 300)) - 1]; return row ? pick(row.split('/')) : 0; };
  console.log('HCHEST ' + perHour(i => at((i + 1) * 3600, r => Number(r[0])) - at(i * 3600, r => Number(r[0]))));
  console.log('HKILLS ' + perHour(i => at((i + 1) * 3600, r => Number(r[3])) - at(i * 3600, r => Number(r[3]))));
  console.log('HSCROLL ' + perHour(i => (aLog.series[(i + 1) * 12 - 1] ?? s.abilities.earned) - (i ? aLog.series[i * 12 - 1] ?? 0 : 0)));
  console.log('HGOLD ' + perHour(i => (goldSeries[(i + 1) * 12 - 1] ?? Math.round(Number(s.lifetime.gold))) - (i ? goldSeries[i * 12 - 1] ?? 0 : 0)));
  console.log(`END gold=${Math.round(Number(s.lifetime.gold))} scrolls=${s.abilities.earned} sboss=${s.abilities.from.boss} schest=${s.abilities.from.chest} sdungeon=${s.abilities.from.dungeon} sguard=${s.abilities.from.guard} chests=${s.lifetime.chests} kills=${s.lifetime.kills} drops=${s.lifetime.drops} deaths=${s.lifetime.deaths} keys=${s.zd.found} runs=${s.zd.won} chestlv=${s.chests.level} xplost=${Math.round((capLog.lost / Math.max(1, capLog.xp)) * 100)} ta=${totalAscensions(s)} chestgold=${Math.round(s.lifetime.chestGold)} goldengold=${Math.round(s.lifetime.goldenGold)} shoptotal=${Math.round(SHOP.reduce((n, d) => { let c = 0; for (let i = 0; i < d.max; i++) c += d.cost * Math.pow(d.growth, Math.min(i, 1)) * Math.pow(d.late ?? d.growth, Math.max(0, i - 1)); return n + c; }, 0))} mobgold=${MOBS.map(m => Math.round(m.gold * 10) / 10).join('/')} gear=${SLOTS.map(sl => s.gear[sl.id].best).join('/')} asc=${s.heroes.map(h => h.ascensions).join('/')} lv=${s.heroes.map(h => h.level).join('/')} ab=${A_IDS.map(id => s.abilities.level[id]).join('/')} shop=${shopCount(s).bought}/${shopCount(s).total} shoppct=${Math.round((shopCount(s).bought / shopCount(s).total) * 100)} shoplv=${shopLevels(s)} abtop=${[...A_IDS].map(id => s.abilities.level[id]).sort((a, b) => b - a).slice(0, 5).join('/')} abown=${A_IDS.filter(id => s.abilities.level[id] > 0).length} sleft=${s.abilities.scrolls}`);
  if (loop2) {
    const m = s.mine;
    console.log(`\nCore Loop 2.0 · miner: ${minerPolicy} · kiste-chance ${(LOOP2.chest.chance * 100).toFixed(2)} % (+${(shopStep('scout') * 100).toFixed(2)} pr. Scout) · nu ${(chestChance(s) * 100).toFixed(2)} %`);
    console.log(`  Mining: dybde ${m.depth} · skade ${mineDamage(s).toFixed(1)} · ${mineSpeed(s).toFixed(2)} hug/s · Ore ×${oreYield(s).toFixed(1)} · årer ${m.veins.join('/')} · Ore minet ${m.mined.join('/')} (på lager ${m.ores.join('/')}) · Rich ${m.found.rich} · Geodes ${m.found.geodes} · Gems ${m.found.gems} (${m.found.salvaged} omsat)`);
    console.log(`  Opgraderinger: ${MINE_UPS.map(u => `${u.id} ${m.up[u.id]}/${u.max}`).join(' · ')}`);
    console.log(`  Forge: ${SLOTS.map(sl => `${sl.name} ${forgeLevel(s, sl.id)} (loft T${mergeCap(s, sl.id)}, gear T${s.gear[sl.id].best})`).join(' · ')}`);
    console.log(`  Gems: ${GEMS.map(g => { const x = m.gems[g.id]; return x ? `${g.name} T${x.tier} ${Math.round(x.q * 100)}% (+${(gemValue(x) * 100).toFixed(1)}%${gemBonus(s, g.id) > 0 ? ', i Socket' : ''})` : `${g.name} –`; }).join(' · ')}`);
    console.log(`  Mine Bosser: ${DEPTHS.map((d, i) => `${d.boss.name} ${mineBossStatus(s, d.depth)} (${mLog.tries[i]} forsøg)`).join(' · ')} · skøn ved åbning ${mLog.est.join(' ') || '-'} · tabt: ${mLog.fails.join(' ') || 'ingen'}`);
    console.log(`  Relic-rolls: ${RELICS.map(r => `${r.id} ${(s.zd.relics[r.id] ?? 0) > 0 ? Math.round((s.zd.roll[r.id] ?? 0) * 100) + '% (+' + (relicValue(s, r.id) * 100).toFixed(1) + '%)' : '–'}`).join(' · ')}`);
    console.log(`  Keystone-rolls: ${KEYSTONES.map(k => `${k.id} ${s.zd.keystones[k.id] ? Math.round((s.zd.roll[k.id] ?? 0) * 100) + '% (' + stoneValue(s, k.id).toFixed(2) + ')' : '–'}`).join(' · ')}`);
    console.log('HVEIN ' + perHour(i => mLog.veins[i] ?? 0));
    console.log('HORE ' + perHour(i => (mLog.ore[i] ?? [0, 0, 0]).join('/')));
    console.log(`MINE depth=${m.depth} veins=${m.veins.join('/')} mined=${m.mined.join('/')} forge=${SLOTS.map(sl => forgeLevel(s, sl.id)).join('/')} ups=${MINE_UPS.map(u => m.up[u.id]).join('/')} gems=${m.found.gems} kept=${GEMS.filter(g => m.gems[g.id]).length} tries=${mLog.tries.join('/')} fails=${mLog.fails.length} capped=${Object.entries(mLog.capped).map(([k, v]) => `${k}:${v}`).join(',') || '-'} mastery=${masteryUnlocked(s) && s.mastery.open ? 1 : 0}`);
    console.log('ROLLS ' + [...RELICS.map(r => r.id), ...KEYSTONES.map(k => k.id)].map(id => `${id}=${((s.zd.relics as Record<string, number>)[id] ?? 0) > 0 || (s.zd.keystones as Record<string, boolean>)[id] ? Math.round(((s.zd.roll as Record<string, number>)[id] ?? 0) * 100) : -1}`).join(' '));
    for (const line of mLog.probe) console.log(line);
    for (const line of bProbeLog) console.log(line);
  }
  if (runsOn) {
    const r = s.runs;
    console.log(`\n20-mobs runs · miner: ${minerPolicy} · kurve ${RUNS.mobs.join('/')} · bosser +${RUNS.boss.join('/')} · Lv ×${RUNS.hp}/${RUNS.dmg}/${RUNS.reward} · zone ×${RUNS.zone.hp}/${RUNS.zone.dmg}`);
    console.log(`  Runs klaret 20/20: ${r.total} · bedste trin: ${MOBS.map(m => `${m.name} ${(r.clears[m.id] ?? 0) > 0 ? '20 ×' + r.clears[m.id] : r.best[m.id] ?? 0}`).join(' · ')}`);
    console.log(`  Total Hero Levels ${totalHeroLevels(s)} (×${accountPower(s).toFixed(2)}) · Scrolls fra zoner ${s.abilities.from.zone} · Keys fra clears ${rLog.keys}`);
    console.log('HCLEAR ' + perHour(i => rLog.clears[i] ?? 0));
    console.log('HDEATH ' + perHour(i => rLog.deaths[i] ?? 0));
    console.log(`RUNS buys10=${shopBuys.filter(x => x <= 600).length} buys15=${shopBuys.filter(x => x <= 900).length} buys20=${shopBuys.filter(x => x <= 1200).length} buys60=${shopBuys.filter(x => x <= 3600).length} clears=${r.total} thl=${totalHeroLevels(s)} szone=${s.abilities.from.zone} ckeys=${rLog.keys} best=${MOBS.map(m => ((r.clears[m.id] ?? 0) > 0 ? RUNS.len : r.best[m.id] ?? 0)).join('/')} nclear=${MOBS.map(m => r.clears[m.id] ?? 0).join('/')} points=${s.heroes.map(h => SKILLS.map(k => h.build.points[k.id]).join('.')).join('/')}`);
    for (const line of rLog.probe) console.log(line);
  }
}
if (cardsOn) {
  const c = s.cards, P = CARDS.price, n = (from: number, to: number, f: (p: PackId) => boolean) => cLog.packs.filter(x => x.t > from && x.t <= to && f(x.pack)).length;
  const std = (p: PackId) => p === 'standard' || p === 'starter', foc = (p: PackId) => !std(p);
  snapCards(s);
  console.log(`\nCards & Booster Packs · Standard ${P.standard} Gold ×${P.growth} de første ${P.soft} og ×${P.late} derefter · Focused ${P.tied ? '×' + P.focus + ' af Standard-prisen og ×' + P.focusGrowth + ' pr. sæt' : 'eget spor fra ×' + P.focus} · hver ${pEvery}. pack er Focused · odds ${CARDS.odds.standard.join('/')} og ${CARDS.odds.focused.join('/')} · pity ${CARDS.pity} · bot: Focused tæller som ${pFocus} (${pBot})`);
  console.log(`  Packs: ${cLog.packs.length} (Standard ${n(-1, 1e9, std)}, Focused ${n(-1, 1e9, foc)}: ${CARD_SETS.map(d => `${d.name} ${c.packs[d.id]}`).join(' · ')}) · pity ${cLog.pity} · Gold brugt på packs ${fmt(cLog.spent)} og på The Forge ${fmt(cLog.forgeGold)}`);
  console.log(`  Næste pris: Standard ${fmt(packPrice(s, 'standard'))} · ${CARD_SETS.map(d => `${d.name} ${fmt(packPrice(s, d.id))}`).join(' · ')}`);
  console.log(`  Kort trukket: ${CARD_RARITIES.map((r, i) => `${r} ${cLog.pulls[i]}`).join(' · ')} · opgraderinger ${cLog.upgrades} · klar til Upgrade nu ${cardsReady(s).length}`);
  for (const set of CARD_SETS) console.log(`  ${set.name.padEnd(17)} ${CARD_LIST.filter(d => d.set === set.id).map(d => `${d.name} ${cardLevel(s, d.id) ? 'Lv ' + cardLevel(s, d.id) + ' (+' + c.copies[d.id] + ')' : '—'}`).join(' · ')}${setTier(s, set.id) ? ' · SÆT ' + setTier(s, set.id) : ''}`);
  console.log(`  Epic og Legendary: ${cLog.rare.map(x => { const [id, at] = x.split(':'); return `${cardDef(id as CardId).name} ${fmtTime(Number(at)).trim()}`; }).join(' · ') || 'ingen'}`);
  console.log(`  Deck nu: ${deckNote(s)} · skift ${cLog.swaps} · slots ${deckSlots(s)}`);
  console.log(`  Deck mod bosserne: ${cLog.bossDecks.join(' · ') || 'ingen'}`);
  console.log('HPACK ' + Array.from({ length: Math.ceil(hours) }, (_, i) => `${n(i * 3600, (i + 1) * 3600, std) + (i === 0 ? n(-1, 0, std) : 0)}+${n(i * 3600, (i + 1) * 3600, foc)}`).join(' '));
  const legs = CARD_LIST.filter(d => d.rarity === 3), epics = CARD_LIST.filter(d => d.rarity === 2);
  console.log(`CARDS packs=${cLog.packs.length} std15=${n(-1, 900, std)} foc15=${n(-1, 900, foc)} std60=${n(-1, 3600, std)} foc60=${n(-1, 3600, foc)} std120=${n(-1, 7200, std)} foc120=${n(-1, 7200, foc)} std=${n(-1, 1e9, std)} foc=${n(-1, 1e9, foc)}`
    + ` pulls=${cLog.pulls.join('/')} legs=${cLog.pulls[3]} epics=${cLog.pulls[2]} legown=${legs.filter(d => cardOwned(s, d.id)).length} epicown=${epics.filter(d => cardOwned(s, d.id)).length}`
    + ` ${Object.entries(cLog.snaps).map(([k, v]) => `own${k}=${v}`).join(' ')} lv=${CARD_LIST.map(d => cardLevel(s, d.id)).join('.')} avglv=${CARD_RARITIES.map((_, r) => { const l = CARD_LIST.filter(d => d.rarity === r).map(d => cardLevel(s, d.id)); return (l.reduce((a, b) => a + b, 0) / l.length).toFixed(2); }).join('/')}`
    + ` sets=${CARD_SETS.map(d => setTier(s, d.id)).join('/')} pity=${cLog.pity} upgrades=${cLog.upgrades} spent=${Math.round(cLog.spent)} forgegold=${Math.round(cLog.forgeGold)} swaps=${cLog.swaps} deck=${deck(s).join('.')}`
    + ` price=${packPrice(s, 'standard')}/${CARD_SETS.map(d => packPrice(s, d.id)).join('/')}`);
}
console.log(`  Shopkøb (s): ${shopBuys.join(',')}`);
console.log(`  Gold tjent hvert 5. min: ${goldSeries.join(',')}`);
console.log(`  Kister/Elites/Golden/kills hvert 5. min: ${rareSeries.join(',')}`);
console.log(`  Unlocks (s): elite ${Math.round(rareLog.at.elite ?? -1)} golden ${Math.round(rareLog.at.golden ?? -1)}`);
console.log(`  Gold ${fmt(s.gold)} · kills ${fmt(s.lifetime.kills)} · dødsfald ${s.lifetime.deaths} · bossforsøg ${s.lifetime.bossAttempts} (${bossFails} tabt) · drops ${fmt(s.lifetime.drops)}`);
console.log('  Kills: ' + MOBS.filter(m => s.kills[m.id]).map(m => `${m.name} ${fmt(s.kills[m.id]!)}`).join(' · '));
const goal = currentGoal(s);
if (goal) console.log(`  Næste mål: ${goal.name} (${reqProgress(s, goal.id).map(r => `${mobDef(r.mob).name} ${r.kills}/${r.need}`).join(', ')})`);
else {
  const ready = BOSSES.find(b => bossStatus(s, b.id) === 'ready');
  if (ready) console.log(`  Næste mål: ${ready.name} er klar, men helten er for svag`);
}
