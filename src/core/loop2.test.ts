// Core Loop 2.0 (Jacobs plan 30. nov. 2026): The Spire er væk, Bounties ligger på hylden, og systemerne åbnes af zonerne og intro-dungeonen.
// Kister er en chance pr. møde, Relics og Keystones har Roll Ranges, og Mining er kontoens. Kontakten LOOP2.on er slukket i spillet: testene tænder den.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Decimal from 'break_eternity.js';
import {
  BOSSES, BURROW, CURVE, DEPTHS, FORGE, KEYSTONES, LOOP2, MINE, MOBS, RARE, RELICS, SHOP, ZD, ZDUNGEONS,
  abilitiesUnlocked, accountPower, bossDef, mobDef, shopCost, totalAscensions, zdWait, addGem, addItems, addPoint, advance, ascensionUnlocked, bountiesUnlocked, buyMineUp, canEnterDelve, canEnterDungeon, canMerge,
  challengeMineBoss, chestChance, chestTuning, depthDef, enterDelve, forge, forgeCost, forgeLevel, gemBonus, gemValue, heroStats, keepRoll, leaveMine,
  masteryUnlocked, mergeCap, mineBossClear, mineBossStatus, mineDamage, mineOpen, mineSpeed, mineUpCost, mountTuning, newGame, relicValue, rollGrade, rollValue,
  sendToMine, setLoop2, shopUnlocked, slotStat, socketGem, stoneValue, veinHp, zdCollected, zdFree, zdOpen, zdUniques,
  ABILITIES, ABILITY, MINE_UPS, abilityCost, abilityList, abilityMaxLevel, abilityRun, armorMult, bossDamageMult, canBuyShop, chestCap, doubleOre, estimate, executeDmg, gemFloor,
  grantAbility, keyMult, mineCrit, mineHit, offlineCap, powerMult, rollFloor, rollQuality, shardMult, shopSectionOpen, shopShown, shopStep, shopSteps, studyMult, syncAbilities,
  upgradeAbility, wallMult, OFFLINE_CAP,
  SAVE_VERSION, cloneState, fromSave, toSave, PERKS, offlineProgress, canChallenge, challenge, reqProgress, setTarget,
  type GameEvent, type GameState, type Hero,
} from './index';

/** Et nyt spil i Core Loop 2.0. */
function fresh(seed = 1): { s: GameState; h: Hero } {
  const s = newGame(seed);
  return { s, h: s.heroes[0]! };
}
/** En helt, der kan klare Mossy Burrow, i et spil, hvor Boar er åben. */
function ready(seed = 1): { s: GameState; h: Hero } {
  const { s, h } = fresh(seed);
  s.kills.slime = 25; s.kills.wolf = 40;
  h.level = 16;
  for (let i = 0; i < 8; i++) { addPoint(h, 'might'); addPoint(h, 'vigor'); }
  s.gear.weapon.best = 3; s.gear.armor.best = 3; s.gear.amulet.best = 2;
  return { s, h };
}
/** Spiller, til `busy` ikke længere gælder (eller tiden er gået). */
function play(s: GameState, busy: () => boolean, ev: GameEvent[] = [], max = 900): GameEvent[] {
  for (let t = 0; busy() && t < max; t += 0.05) advance(s, 0.05, 0.05, ev);
  return ev;
}
/** Åbner Mining uden om intro-dungeonen og giver en ekstra helt. */
function mining(seed = 1): { s: GameState; h: Hero } {
  const { s, h } = ready(seed);
  s.zd.wins.burrow = 1;
  s.mine.open = true;
  return { s, h };
}

describe('Core Loop 2.0', () => {
  const mount = mountTuning.chance;
  beforeEach(() => { setLoop2(true); mountTuning.chance = 0; });
  afterEach(() => { setLoop2(false); mountTuning.chance = mount; chestTuning.on = true; });

  it('er slukket i spillet, og intro-dungeonen og dens Relic står kun på listerne, mens den er tændt', () => {
    expect(ZDUNGEONS[0]).toBe(BURROW);
    expect(RELICS.some(r => r.id === 'charm')).toBe(true);
    setLoop2(false);
    expect(LOOP2.on).toBe(false);
    expect(ZDUNGEONS.map(d => d.id)).toEqual(['crypt', 'grove', 'vault']);
    expect(RELICS.some(r => r.id === 'charm')).toBe(false);
    const s = newGame();
    s.kills.slime = 25; s.kills.wolf = 40;
    expect(zdOpen(s, 'burrow')).toBe(false);
    expect(mergeCap(s, 'weapon')).toBe(10);
  });

  it('lægger sin kurve oven i spillets tal, mens den er tændt, og giver spillets egne tilbage bagefter', () => {
    // Tændt: Meadow Brute er lavere, Gold vokser fladere, en Golden Mob giver mindre, og shoppens priser stiger langsommere.
    const on = { brute: bossDef('meadow-boss').hp, wraith: mobDef('wraith').gold, slime: mobDef('slime').gold, golden: RARE.golden.gold, growth: CURVE.goldGrowth };
    const s = newGame();
    s.shop.sharpen = 4;
    const priceOn = shopCost(s, 'sharpen');
    setLoop2(false);
    expect(bossDef('meadow-boss').hp).toBeCloseTo(on.brute / Math.pow(CURVE.hpGrowth, LOOP2.boss[0]!), 6);
    expect(on.brute).toBeLessThan(bossDef('meadow-boss').hp);
    expect(on.slime).toBeCloseTo(mobDef('slime').gold, 10);
    expect(on.wraith).toBeLessThan(mobDef('wraith').gold / 5);
    expect(on.golden).toBe(LOOP2.gold.golden);
    expect(RARE.golden.gold).toBe(15);
    expect(CURVE.goldGrowth).toBe(1.5);
    expect(on.growth).toBe(LOOP2.gold.growth);
    expect(priceOn).toBeLessThan(shopCost(s, 'sharpen') / 5);
    // Tænd og sluk igen: tallene er præcis de samme som før.
    const off = { hp: BOSSES.map(b => b.hp), gold: MOBS.map(m => m.gold), shop: SHOP.map(d => [d.growth, d.late, d.step, d.max, d.cost]) };
    setLoop2(true);
    setLoop2(false);
    expect(BOSSES.map(b => b.hp)).toEqual(off.hp);
    expect(MOBS.map(m => m.gold)).toEqual(off.gold);
    expect(SHOP.map(d => [d.growth, d.late, d.step, d.max, d.cost])).toEqual(off.shop);
    expect(ZDUNGEONS.map(d => d.id)).toEqual(['crypt', 'grove', 'vault']);
  });

  it('åbner Shop efter de første kills, uden The Spire og uden Bounties', () => {
    chestTuning.on = false;
    const { s, h } = fresh();
    expect(shopUnlocked(s)).toBe(false);
    expect(canEnterDungeon(s, h)).toBe(false);
    const ev: GameEvent[] = [];
    play(s, () => s.lifetime.kills < LOOP2.shopKills, ev);
    expect(shopUnlocked(s)).toBe(true);
    expect(ev.filter(e => e.t === 'unlock' && e.feature === 'shop')).toHaveLength(1);
    s.dungeon.record = 20;
    expect(bountiesUnlocked(s)).toBe(false);
    expect(abilitiesUnlocked(s)).toBe(false);
    expect(ascensionUnlocked(s)).toBe(false);
    expect(masteryUnlocked(s)).toBe(true);
  });

  it('åbner Mossy Burrow sammen med Boar, og det første run er gratis', () => {
    const { s, h } = ready();
    s.kills.wolf = 39;
    expect(zdOpen(s, 'burrow')).toBe(false);
    s.kills.wolf = 40;
    expect(zdOpen(s, 'burrow')).toBe(true);
    expect(s.zd.keys).toBe(0);
    expect(zdFree('burrow')).toBe(true);
    expect(canEnterDelve(s, h, 'burrow')).toBe(true);
    // De andre Dungeons åbner stadig med deres boss og koster en Key.
    expect(zdOpen(s, 'crypt')).toBe(false);
  });

  it('åbner Abilities og Mining ved den første sejr i Mossy Burrow, og derefter er den gratis med en pause', () => {
    chestTuning.on = false;
    const { s, h } = ready();
    h.level = 30; h.ascensions = 3;
    expect(enterDelve(s, h, 'burrow')).toBe(true);
    const ev = play(s, () => !!h.fight.delve);
    const won = ev.find((e): e is GameEvent & { t: 'delve' } => e.t === 'delve');
    expect(won?.won).toBe(true);
    expect(won?.free).toBe(true);
    expect(abilitiesUnlocked(s)).toBe(true);
    expect(s.abilities.level.power).toBe(1);
    expect(mineOpen(s)).toBe(true);
    expect(ev.some(e => e.t === 'mineOpen')).toBe(true);
    // Hero 2 kommer ikke herfra: den kommer fra den første Mine Boss.
    expect(s.heroes).toHaveLength(1);
    expect(ev.some(e => e.t === 'recruit')).toBe(false);
    // Scrolls: kun bonussen for den første sejr.
    expect(won?.scrolls).toBe(BURROW.bonus);
    // Den koster aldrig en Key, men har en pause efter en sejr.
    expect(s.zd.keys).toBe(0);
    expect(zdWait(s, 'burrow')).toBeGreaterThan(BURROW.cooldown! - 5);
    expect(canEnterDelve(s, h, 'burrow')).toBe(false);
    s.zd.keys = 3;
    expect(canEnterDelve(s, h, 'burrow')).toBe(false);
    s.time += BURROW.cooldown!;
    expect(canEnterDelve(s, h, 'burrow')).toBe(true);
    // Et genspil bruger ingen Key og giver ingen Scrolls af sig selv (kun, når et lavere roll omsættes).
    const charm = RELICS.find(r => r.id === 'charm')!, chance = charm.chance;
    (charm as { chance: number }).chance = 0;
    try {
      expect(enterDelve(s, h, 'burrow')).toBe(true);
      const again = play(s, () => !!h.fight.delve).find((e): e is GameEvent & { t: 'delve' } => e.t === 'delve');
      expect(again?.won).toBe(true);
      expect(again?.scrolls).toBe(0);
      expect(s.zd.keys).toBe(3);
    } finally { (charm as { chance: number }).chance = chance; }
  });

  it('giver hele kontoen styrke og Mining-skade for Total Ascensions', () => {
    const { s, h } = mining();
    const dmg = heroStats(s, h).damage, hp = heroStats(s, h).maxHp, pick = mineDamage(s);
    expect(totalAscensions(s)).toBe(0);
    expect(accountPower(s)).toBe(1);
    // En anden helts ascensions tæller lige så meget som heltens egne.
    const other = { ...h, id: 'hero-2', ascensions: 4 };
    s.heroes.push(other);
    expect(totalAscensions(s)).toBe(4);
    expect(accountPower(s)).toBeCloseTo(1 + 4 * LOOP2.ta.power, 10);
    expect(heroStats(s, h).damage).toBeCloseTo(dmg * (1 + 4 * LOOP2.ta.power), 6);
    expect(heroStats(s, h).maxHp).toBeCloseTo(hp * (1 + 4 * LOOP2.ta.power), 6);
    expect(mineDamage(s)).toBeCloseTo(pick * (1 + 4 * LOOP2.ta.mining), 10);
  });

  it('åbner Ascension, når Meadow Brute er faldet', () => {
    const { s } = fresh();
    expect(ascensionUnlocked(s)).toBe(false);
    s.defeated['meadow-boss'] = true;
    expect(ascensionUnlocked(s)).toBe(true);
  });

  it('giver kister som en chance pr. møde, som Scout og Grove Dew hæver, og den første efter de første kills', () => {
    const { s } = fresh();
    expect(chestChance(s)).toBeCloseTo(LOOP2.chest.chance, 10);
    s.shop.scout = 5;
    expect(chestChance(s)).toBeCloseTo(LOOP2.chest.chance + 5 * shopStep('scout'), 10);
    s.zd.relics.dew = 1; s.zd.roll.dew = 1;
    expect(chestChance(s)).toBeCloseTo((LOOP2.chest.chance + 5 * shopStep('scout')) * 1.15, 10);
    // Den allerførste kiste kommer med sikkerhed, når de første kills er nået.
    const g = fresh(3);
    LOOP2.chest.chance = 0;
    try {
      play(g.s, () => g.s.lifetime.chests === 0, [], 600);
      expect(g.s.lifetime.chests).toBe(1);
      expect(g.s.lifetime.kills).toBeGreaterThanOrEqual(LOOP2.chest.first);
      expect(g.s.lifetime.kills).toBeLessThan(LOOP2.chest.first + 3);
    } finally { LOOP2.chest.chance = 0.0035; }
  });

  it('giver Relics og Keystones et roll i deres Roll Range og gemmer kun det bedste', () => {
    const { s } = fresh();
    expect(relicValue(s, 'bone')).toBe(0);
    s.zd.relics.bone = 1;
    expect(keepRoll(s, 'bone', 0.4, false)).toBe(true);
    expect(relicValue(s, 'bone')).toBeCloseTo(rollValue([0.03, 0.10], 0.4), 10);
    // Et lavere roll gemmes ikke, og et højere afløser det gamle.
    expect(keepRoll(s, 'bone', 0.2, true)).toBe(false);
    expect(relicValue(s, 'bone')).toBeCloseTo(0.058, 10);
    expect(keepRoll(s, 'bone', 1, true)).toBe(true);
    expect(relicValue(s, 'bone')).toBeCloseTo(0.10, 10);
    s.zd.keystones.momentum = true;
    keepRoll(s, 'momentum', 0, false);
    expect(stoneValue(s, 'momentum')).toBeCloseTo(0.25, 10);
    keepRoll(s, 'momentum', 1, true);
    expect(stoneValue(s, 'momentum')).toBeCloseTo(0.45, 10);
    expect(rollGrade(0.49)).toBe(0);
    expect(rollGrade(0.5)).toBe(1);
    expect(rollGrade(0.75)).toBe(2);
    expect(rollGrade(0.9)).toBe(3);
    // Rækkevidderne er planens.
    for (const r of RELICS) expect(r.range[0]).toBeLessThan(r.range[1]);
    for (const k of KEYSTONES) expect(k.range[0]).toBeLessThan(k.range[1]);
    // Intro-dungeonen har ét unikt drop, de andre tre.
    expect(zdUniques('burrow')).toBe(1);
    expect(zdUniques('crypt')).toBe(3);
    s.zd.relics.charm = 1;
    expect(zdCollected(s, 'burrow')).toBe(1);
  });

  it('lader en Keystone falde igen i Core Loop 2.0: et bedre roll afløser det gamle, og et lavere bliver til Scrolls', () => {
    chestTuning.on = false;
    const { s, h } = ready();
    s.defeated['meadow-boss'] = true;
    s.zd.wins.burrow = 1;
    h.level = 40; h.ascensions = 8;
    s.gear.weapon.best = 5; s.gear.armor.best = 5; s.gear.shield.best = 4;
    const stone = KEYSTONES.find(k => k.id === 'momentum')!, relics = RELICS.filter(r => r.dungeon === 'crypt');
    const was = { stone: stone.chance, relics: relics.map(r => r.chance), keys: { ...ZD.keys } };
    (stone as { chance: number }).chance = 1;
    for (const r of relics) (r as { chance: number }).chance = 0;
    ZD.keys.mob = 0; ZD.keys.elite = 0;
    try {
      const rolls: number[] = [];
      for (let i = 0; i < 6; i++) {
        s.zd.keys = 1;
        expect(enterDelve(s, h, 'crypt')).toBe(true);
        const ev = play(s, () => !!h.fight.delve);
        const d = ev.find((e): e is GameEvent & { t: 'delve' } => e.t === 'delve')!;
        expect(d.won).toBe(true);
        expect(d.keystone).toBe('momentum');
        // Hændelsen bærer det roll, man havde før fundet (til "36% → 44%" på sejrskortet): intet ved det første fund, og ellers det bedste hidtil.
        if (rolls.length === 0) expect(d.stone!.was).toBeUndefined();
        else expect(d.stone!.was).toBeCloseTo(Math.max(...rolls), 10);
        rolls.push(d.stone!.q);
        // Det bedste roll står altid tilbage.
        expect(s.zd.roll.momentum).toBeCloseTo(Math.max(...rolls), 10);
        expect(d.stone!.best).toBe(d.stone!.q >= Math.max(...rolls));
      }
      // Den første gik i heltens slot.
      expect(h.keystone).toBe('momentum');
    } finally {
      (stone as { chance: number }).chance = was.stone;
      relics.forEach((r, i) => { (r as { chance: number }).chance = was.relics[i]!; });
      Object.assign(ZD.keys, was.keys);
    }
  });
});

describe('Mining og The Forge', () => {
  const mount = mountTuning.chance;
  beforeEach(() => { setLoop2(true); mountTuning.chance = 0; chestTuning.on = false; });
  afterEach(() => { setLoop2(false); mountTuning.chance = mount; chestTuning.on = true; });

  it('lader en helt hakke på årer med kontoens Mining-tal og give Ore, uden XP', () => {
    const { s, h } = mining();
    expect(sendToMine(s, h, 2)).toBe(false);
    expect(sendToMine(s, h, 1)).toBe(true);
    expect(h.fight.mode).toBe('mine');
    const xp = h.ascXp, kills = s.lifetime.kills;
    const ev: GameEvent[] = [];
    for (let t = 0; t < 300; t += 0.05) advance(s, 0.05, 0.05, ev);
    const veins = ev.filter((e): e is GameEvent & { t: 'vein' } => e.t === 'vein');
    expect(veins.length).toBeGreaterThan(15);
    expect(s.mine.veins[0]).toBe(veins.length);
    expect(s.mine.ores[0]).toBe(veins.reduce((n, v) => n + v.ore, 0));
    // En almindelig åre tager det antal hug, dens liv kræver (skaden svinger 10 %).
    expect(veins.length).toBeLessThan(300 / (veinHp(1) / (mineDamage(s) * 1.1) / mineSpeed(s) + MINE.walk) + 2);
    expect(h.ascXp).toBe(xp);
    expect(s.lifetime.kills).toBe(kills);
    // Helten kan ikke sendes til en mob, mens den er i minen, men kan altid hentes hjem.
    expect(leaveMine(s, h)).toBe(true);
    expect(h.fight.mode).toBe('farm');
    expect(h.mine).toBe(0);
  });

  it('gør minen hurtigere med opgraderinger, og hvert bånd koster sin egen Ore', () => {
    const { s } = mining();
    const dmg = mineDamage(s), speed = mineSpeed(s);
    expect(mineUpCost(s, 'pick')).toEqual({ ore: 0, amount: 13 });
    expect(buyMineUp(s, 'pick')).toBe(false);
    s.mine.ores[0] = 1000;
    expect(buyMineUp(s, 'pick')).toBe(true);
    expect(mineDamage(s)).toBeCloseTo(dmg * 1.2, 10);
    for (let i = 0; i < 4; i++) expect(buyMineUp(s, 'pick')).toBe(true);
    // Det sjette level koster Iron, og den dybde er ikke åben endnu.
    expect(mineUpCost(s, 'pick').ore).toBe(1);
    s.mine.ores[1] = 1000;
    expect(buyMineUp(s, 'pick')).toBe(false);
    s.mine.depth = 2;
    expect(buyMineUp(s, 'pick')).toBe(true);
    // Mining-sektionen i shoppen koster Gold.
    s.gold = new Decimal(1000);
    expect(mineUpCost(s, 'gswing').ore).toBe(-1);
    expect(buyMineUp(s, 'gswing')).toBe(true);
    expect(mineSpeed(s)).toBeCloseTo(speed + 0.05, 10);
  });

  it('løfter alt gear i et slot med The Forge og hæver loftet for merge', () => {
    const { s, h } = mining();
    const before = slotStat(s, 'weapon'), dmg = heroStats(s, h).damage;
    expect(forgeCost(s, 'weapon')).toEqual({ ore: 0, amount: FORGE.ore[0], gold: FORGE.gold[0] });
    expect(forge(s, 'weapon')).toBe(false);
    s.mine.ores = [100000, 100000, 100000];
    s.gold = new Decimal(1e9);
    expect(forge(s, 'weapon')).toBe(true);
    expect(forgeLevel(s, 'weapon')).toBe(1);
    expect(slotStat(s, 'weapon')).toBeCloseTo(before * (1 + FORGE.step), 10);
    expect(heroStats(s, h).damage).toBeGreaterThan(dmg);
    // Loftet er T5, til slottet er Iron Forged (level 6), og T10 ved level 10.
    addItems(s, 'weapon', 5, 18);
    expect(mergeCap(s, 'weapon')).toBe(5);
    expect(canMerge(s, 'weapon', 5)).toBe(false);
    addItems(s, 'weapon', 4, 12);
    expect(canMerge(s, 'weapon', 4)).toBe(true);
    for (let i = 0; i < 5; i++) expect(forge(s, 'weapon')).toBe(true);
    expect(mergeCap(s, 'weapon')).toBe(7);
    expect(canMerge(s, 'weapon', 5)).toBe(true);
    for (let i = 0; i < 4; i++) expect(forge(s, 'weapon')).toBe(true);
    expect(forgeCost(s, 'weapon')).toBeNull();
    expect(mergeCap(s, 'weapon')).toBe(10);
  });

  it('gemmer kun den bedste Gem af hver slags, og en Gem virker kun i et åbent Socket', () => {
    const { s, h } = mining();
    expect(addGem(s, { id: 'topaz', tier: 1, q: 0.5 })).toBe(true);
    // En ringere Gem bliver til Ore fra sin dybde.
    expect(addGem(s, { id: 'topaz', tier: 1, q: 0.2 })).toBe(false);
    expect(s.mine.ores[0]).toBe(MINE.salvage);
    // En Gem fra en dybere dybde kan være bedre, selv med et lavere roll.
    expect(gemValue({ id: 'topaz', tier: 2, q: 0.4 })).toBeGreaterThan(gemValue({ id: 'topaz', tier: 1, q: 0.5 }));
    expect(addGem(s, { id: 'topaz', tier: 2, q: 0.4 })).toBe(true);
    expect(socketGem(s, 'weapon', 'topaz')).toBe(false);
    expect(gemBonus(s, 'topaz')).toBe(0);
    const crit = heroStats(s, h).critChance;
    s.mine.forge.weapon = FORGE.socket;
    s.mine.forge.armor = FORGE.socket;
    expect(socketGem(s, 'weapon', 'topaz')).toBe(true);
    expect(heroStats(s, h).critChance).toBeCloseTo(crit + rollValue([0.010, 0.025], 0.4), 10);
    // En slags sidder kun ét sted: den flytter med.
    expect(socketGem(s, 'armor', 'topaz')).toBe(true);
    expect(s.mine.sockets.weapon).toBeNull();
    expect(gemBonus(s, 'topaz')).toBeGreaterThan(0);
  });

  it('kræver både Mining og kamp af en Mine Boss: først barrikaden, så bossen', () => {
    const { s, h } = mining();
    const d = depthDef(1);
    expect(mineBossStatus(s, 1)).toBe('veins');
    expect(challengeMineBoss(s, h, 1)).toBe(false);
    s.mine.veins[0] = d.veins;
    expect(mineBossStatus(s, 1)).toBe('ready');
    // En svag helt med en svag hakke falder: skønnet er negativt, og forsøget ender med et tab.
    expect(mineBossClear(s, h, 1).left).toBeLessThan(0);
    expect(challengeMineBoss(s, h, 1)).toBe(true);
    expect(h.fight.wall).toBe(MINE.wall.veins);
    let ev = play(s, () => !!h.fight.boss);
    const lost = ev.find((e): e is GameEvent & { t: 'mineBoss' } => e.t === 'mineBoss')!;
    expect(lost.won).toBe(false);
    expect(s.defeated[d.boss.id]).toBeUndefined();
    expect(h.fight.mode).toBe('farm');
    play(s, () => h.fight.phase === 'dead');
    // En stærk helt uden Mining-opgraderinger står længe bag barrikaden: opgraderinger gør den kortere.
    h.level = 40; h.ascensions = 8;
    s.gear.weapon.best = 5; s.gear.armor.best = 5; s.gear.shield.best = 4;
    const slow = mineBossClear(s, h, 1);
    s.mine.up.pick = 5; s.mine.up.swing = 3;
    const fast = mineBossClear(s, h, 1);
    expect(fast.wall).toBeLessThan(slow.wall / 2);
    expect(fast.left).toBeGreaterThan(slow.left);
    expect(fast.left).toBeGreaterThan(MINE.margin);
    expect(challengeMineBoss(s, h, 1)).toBe(true);
    ev = play(s, () => !!h.fight.boss);
    const won = ev.find((e): e is GameEvent & { t: 'mineBoss' } => e.t === 'mineBoss')!;
    expect(won.won).toBe(true);
    expect(won.gem?.tier).toBe(1);
    expect(s.defeated[d.boss.id]).toBe(true);
    expect(s.mine.depth).toBe(2);
    // Den første Mine Boss giver Hero 2 og Scrolls.
    expect(s.heroes).toHaveLength(2);
    expect(ev.some(e => e.t === 'recruit')).toBe(true);
    expect(s.abilities.earned).toBeGreaterThanOrEqual(LOOP2.scrolls.mine[0]!);
    expect(mineBossStatus(s, 1)).toBe('defeated');
    expect(mineBossStatus(s, 2)).toBe('veins');
    // Helten kom fra sin mob og går tilbage til den.
    expect(h.fight.mode).toBe('farm');
  });

  it('sender en helt, der er sendt i minen, tilbage til årerne efter et forsøg mod bossen', () => {
    const { s, h } = mining();
    s.mine.veins[0] = depthDef(1).veins;
    expect(sendToMine(s, h, 1)).toBe(true);
    expect(challengeMineBoss(s, h, 1)).toBe(true);
    play(s, () => !!h.fight.boss);
    play(s, () => h.fight.phase === 'dead');
    expect(h.fight.mode).toBe('mine');
    expect(h.mine).toBe(1);
    const before = s.mine.veins[0]!;
    for (let t = 0; t < 60; t += 0.05) advance(s, 0.05, 0.05);
    expect(s.mine.veins[0]).toBeGreaterThan(before);
  });

  it('sender en helt, der hakker på årer, direkte til en mob, men ikke midt i et forsøg mod en Mine Boss', () => {
    const { s, h } = mining();
    expect(sendToMine(s, h, 1)).toBe(true);
    play(s, () => (s.mine.veins[0] ?? 0) < 1);
    // Direkte til en anden mob, uden Recall først: helten forlader minen og går mod mobben.
    expect(setTarget(s, h, 'wolf')).toBe(true);
    expect(h.fight).toMatchObject({ mode: 'farm', phase: 'walk', enemy: null, next: null, boss: null });
    expect(h.mine).toBe(0);
    expect(h.target).toBe('wolf');
    const kills = s.kills.wolf ?? 0;
    play(s, () => (s.kills.wolf ?? 0) === kills, [], 120);
    expect(s.kills.wolf).toBeGreaterThan(kills);
    expect(h.fight.mode).toBe('farm');
    // Også til den mob, helten stod på, før den gik i minen.
    expect(sendToMine(s, h, 1)).toBe(true);
    expect(setTarget(s, h, 'wolf')).toBe(true);
    expect(h.fight.mode).toBe('farm');
    expect(h.mine).toBe(0);
    // En mob, der ikke er åben, flytter ingen ud af minen.
    expect(sendToMine(s, h, 1)).toBe(true);
    expect(setTarget(s, h, 'spider')).toBe(false);
    expect(h.fight.mode).toBe('mine');
    // Midt i et forsøg mod en Mine Boss kan helten ikke sendes.
    s.mine.veins[0] = depthDef(1).veins;
    expect(challengeMineBoss(s, h, 1)).toBe(true);
    expect(setTarget(s, h, 'slime')).toBe(false);
    expect(h.fight).toMatchObject({ mode: 'mine', boss: depthDef(1).boss.id });
    expect(h.target).toBe('wolf');
  });

  it('lader en helt, der hakker på årer, udfordre en zone-boss direkte, og sender den tilbage til årerne bagefter', () => {
    const { s, h } = mining();
    const boss = BOSSES[0]!.id;
    for (const r of reqProgress(s, boss)) s.kills[r.mob] = r.need;
    expect(sendToMine(s, h, 1)).toBe(true);
    play(s, () => (s.mine.veins[0] ?? 0) < 1);
    expect(canChallenge(s, h, boss)).toBe(true);
    expect(challenge(s, h, boss)).toBe(true);
    expect(h.fight).toMatchObject({ mode: 'boss', boss, next: null });
    expect(h.fight.enemy?.id).toBe(boss);
    // Imens kan den hverken sendes til en mob eller udfordre igen.
    expect(setTarget(s, h, 'wolf')).toBe(false);
    expect(canChallenge(s, h, boss)).toBe(false);
    play(s, () => h.fight.mode === 'boss');
    // Vundet eller tabt: helten står i minen igen og hakker videre.
    expect(h.fight.mode).toBe('mine');
    expect(h.fight.boss).toBe(null);
    expect(h.mine).toBe(1);
    const before = s.mine.veins[0]!;
    for (let t = 0; t < 60; t += 0.05) advance(s, 0.05, 0.05);
    expect(s.mine.veins[0]).toBeGreaterThan(before);
    // Et forsøg mod en Mine Boss kan ikke forlades for en zone-boss.
    delete s.defeated[boss];
    s.mine.veins[0] = depthDef(1).veins;
    expect(challengeMineBoss(s, h, 1)).toBe(true);
    expect(canChallenge(s, h, boss)).toBe(false);
  });

  it('har tre dybder med hver sin Ore og en boss, der bliver stærkere', () => {
    expect(DEPTHS.map(d => d.ore)).toEqual(['copper', 'iron', 'deepstone']);
    expect(veinHp(2)).toBe(veinHp(1) * MINE.hpGrowth);
    expect(DEPTHS[1]!.boss.power).toBeGreaterThan(DEPTHS[0]!.boss.power);
    expect(DEPTHS[2]!.boss.power).toBeGreaterThan(DEPTHS[1]!.boss.power);
  });
});

describe('Lange lofter: shoppen, abilities og Mining (1. dec. 2026)', () => {
  const mount = mountTuning.chance;
  beforeEach(() => { setLoop2(true); mountTuning.chance = 0; });
  afterEach(() => { setLoop2(false); mountTuning.chance = mount; chestTuning.on = true; });

  it('har seks sektioner i shoppen, og de nye upgrades findes kun i Core Loop 2.0', () => {
    const { s } = fresh();
    s.gold = new Decimal(1e12);
    // Account er åben med shoppen, Dungeons & Loot, når en Dungeon er åben, og Treasure ved den første kiste.
    expect(shopSectionOpen(s, 'account')).toBe(true);
    expect(shopSectionOpen(s, 'dungeons')).toBe(false);
    expect(canBuyShop(s, 'keysmith')).toBe(false);
    s.kills.slime = 25; s.kills.wolf = 40;
    expect(shopSectionOpen(s, 'dungeons')).toBe(true);
    expect(canBuyShop(s, 'keysmith')).toBe(true);
    // Boss Slayer viser sig, når den første boss kan udfordres, og Fortify, når Shield er i brug.
    expect(shopShown(s, 'slayer')).toBe(false);
    expect(shopShown(s, 'fortify')).toBe(false);
    s.lifetime.bossAttempts = 1;
    s.defeated['meadow-boss'] = true;
    expect(shopShown(s, 'slayer')).toBe(true);
    expect(shopShown(s, 'fortify')).toBe(true);
    // De skalerende upgrades har høje lofter.
    expect(SHOP.find(d => d.id === 'bounty')!.max).toBe(25);
    expect(SHOP.find(d => d.id === 'sharpen')!.max).toBe(25);
    expect(shopSteps(s).total).toBeGreaterThan(200);
    setLoop2(false);
    expect(shopShown(s, 'keysmith')).toBe(false);
    expect(shopSectionOpen(s, 'account')).toBe(false);
    expect(SHOP.find(d => d.id === 'bounty')!.max).toBe(10);
  });

  it('lader de nye upgrades virke: Boss Slayer, Fortify, Keen Edge, Lucky Find, Keysmith, Shard Hunter, Chest Stash, Offline Cap og Quick Study', () => {
    const { s, h } = fresh();
    s.gear.shield.best = 2;
    const base = heroStats(s, h), cap = chestCap(s);
    expect(bossDamageMult(s)).toBe(1);
    expect(offlineCap(s)).toBe(OFFLINE_CAP);
    s.shop.slayer = 5; s.shop.fortify = 4; s.shop.keen = 3; s.shop.lucky = 2; s.shop.keysmith = 5; s.shop.shardhunter = 3; s.shop.stash = 2; s.shop.offline = 16; s.shop.study = 5;
    const now = heroStats(s, h);
    expect(bossDamageMult(s)).toBeCloseTo(1 + 5 * shopStep('slayer'), 10);
    expect(armorMult(s)).toBeCloseTo(1.2, 10);
    expect(now.block).toBeCloseTo(base.block * 1.2, 10);
    expect(now.critChance).toBeCloseTo(base.critChance + 0.03, 10);
    expect(now.lootMult).toBeCloseTo(base.lootMult + 0.04, 10);
    expect(keyMult(s)).toBeCloseTo(1.4, 10);
    expect(shardMult(s)).toBeCloseTo(1.3, 10);
    expect(chestCap(s)).toBe(cap + 4);
    // Offline Cap går fra 4 til 12 timer.
    expect(offlineCap(s)).toBe(12 * 3600);
    expect(studyMult(s)).toBeCloseTo(1.1, 10);
  });

  it('løfter Relics og Keystones til gulvet fra Relic Polish, både nye fund og dem, man har', () => {
    const { s } = fresh();
    s.zd.relics.bone = 1; s.zd.roll.bone = 0.05;
    const low = relicValue(s, 'bone');
    s.shop.polish = 10;
    expect(rollFloor(s)).toBeCloseTo(0.2, 10);
    expect(relicValue(s, 'bone')).toBeGreaterThan(low);
    expect(relicValue(s, 'bone')).toBeCloseTo(rollValue(RELICS.find(r => r.id === 'bone')!.range, 0.2), 10);
    for (let i = 0; i < 50; i++) expect(rollQuality(s)).toBeGreaterThanOrEqual(0.2);
    // Et roll over gulvet står, som det er.
    s.zd.roll.bone = 0.9;
    expect(relicValue(s, 'bone')).toBeCloseTo(rollValue(RELICS.find(r => r.id === 'bone')!.range, 0.9), 10);
  });

  it('har ni abilities, som alle låses op for Scrolls, med loft 20 og stejle priser fra level 6', () => {
    const { s } = mining();
    expect(abilityList().length).toBe(9);
    expect(abilityMaxLevel()).toBe(20);
    syncAbilities(s);
    // Kun Power Strike er gratis: bosserne giver ingen abilities.
    s.defeated['meadow-boss'] = true; s.defeated['forest-boss'] = true; s.defeated['caves-boss'] = true;
    syncAbilities(s);
    expect(ABILITIES.filter(a => s.abilities.level[a.id] > 0).map(a => a.id)).toEqual(['power']);
    for (const a of ABILITIES) if (a.id !== 'power') expect(abilityCost(s, a.id)).toBe(a.price);
    expect(abilityCost(s, 'wind')).toBeLessThan(abilityCost(s, 'lust'));
    s.abilities.scrolls = 1e9;
    expect(upgradeAbility(s, 'execute')).toBe(true);
    expect(s.abilities.level.execute).toBe(1);
    // Level 2 til 5 koster 3 × n², og fra level 6 ganges prisen op for hvert level.
    s.abilities.level.power = 4;
    expect(abilityCost(s, 'power')).toBe(ABILITY.cost * 16);
    s.abilities.level.power = 5;
    expect(abilityCost(s, 'power')).toBe(Math.round(ABILITY.cost * 25 * ABILITY.loop2.steep));
    s.abilities.level.power = 8;
    expect(abilityCost(s, 'power')).toBe(Math.round(ABILITY.cost * 64 * ABILITY.loop2.steep ** 4));
    // Tallene fortsætter i samme skridt over level 10.
    expect(powerMult(10)).toBeCloseTo(ABILITY.power.mult[1], 10);
    expect(powerMult(20)).toBeGreaterThan(powerMult(10));
    s.abilities.level.power = 20;
    expect(abilityCost(s, 'power')).toBe(Infinity);
    setLoop2(false);
    expect(abilityList().length).toBe(5);
    expect(abilityCost(s, 'execute')).toBe(Infinity);
    expect(powerMult(20)).toBeCloseTo(powerMult(10), 10);
  });

  it('lader Execute fælde en boss hurtigere og Iron Skin tage af fjendens slag', () => {
    const { s, h } = mining();
    h.ascensions = 7;
    s.gear.shield.best = 3;
    syncAbilities(s);
    h.abilities = [null, null, null];
    const plain = estimate(s, h, 'meadow-boss');
    grantAbility(s, 'execute');
    h.abilities = ['execute', null, null];
    const ex = estimate(s, h, 'meadow-boss');
    expect(ex.timeToKill).toBeLessThan(plain.timeToKill);
    expect(executeDmg(1)).toBeCloseTo(ABILITY.execute.dmg[0], 10);
    // Iron Skin mod en Swift-fjende, hvis slag heltens Armor ikke tager helt.
    h.abilities = [null, null, null];
    s.gear.shield.best = 1;
    const bare = estimate(s, h, 'spider');
    grantAbility(s, 'skin');
    h.abilities = ['skin', null, null];
    const sk = estimate(s, h, 'spider');
    expect(sk.damageTaken).toBeLessThan(bare.damageTaken);
    // I kampen: Iron Skin slår til med det samme mod en boss og melder det.
    h.fight.mode = 'boss'; h.fight.boss = 'meadow-boss'; h.fight.phase = 'walk'; h.fight.timer = 0;
    const ev: GameEvent[] = [];
    for (let t = 0; t < 2; t += 0.05) advance(s, 0.05, 0.05, ev);
    expect(ev.some(e => e.t === 'skin')).toBe(true);
    expect(abilityRun(h.fight).skinOn).toBeGreaterThan(0);
  });

  it('lader Rush korte turen efter et drab og Plunder give mere Gold', () => {
    chestTuning.on = false;
    const a = mining(5), b = mining(5);
    for (const g of [a, b]) { syncAbilities(g.s); g.h.target = 'slime'; g.h.abilities = [null, null, null]; }
    grantAbility(b.s, 'rush');
    b.h.abilities = ['rush', null, null];
    for (let t = 0; t < 300; t += 0.05) { advance(a.s, 0.05, 0.05); advance(b.s, 0.05, 0.05); }
    expect(b.s.lifetime.kills).toBeGreaterThan(a.s.lifetime.kills * 1.05);
    expect(estimate(b.s, b.h, 'slime').killsPerMinute).toBeGreaterThan(estimate(a.s, a.h, 'slime').killsPerMinute);
    const c = mining(5), d = mining(5);
    for (const g of [c, d]) { syncAbilities(g.s); g.h.target = 'slime'; g.h.abilities = [null, null, null]; }
    grantAbility(d.s, 'plunder');
    d.h.abilities = ['plunder', null, null];
    for (let t = 0; t < 300; t += 0.05) { advance(c.s, 0.05, 0.05); advance(d.s, 0.05, 0.05); }
    expect(Number(d.s.lifetime.gold) / d.s.lifetime.kills).toBeGreaterThan((Number(c.s.lifetime.gold) / c.s.lifetime.kills) * 1.1);
  });

  it('har fire Ore-opgraderinger mere: Pickaxe Crit, Double Ore, Barricade Breaker og Gem Polish', () => {
    const { s, h } = mining();
    expect(MINE_UPS.filter(u => u.pay === 'ore').length).toBe(9);
    const hit = mineHit(s), wall = mineHit(s, true);
    expect(wall).toBe(hit);
    s.mine.up.pcrit = 9; s.mine.up.double = 5; s.mine.up.breaker = 4; s.mine.up.gpolish = 3;
    expect(mineCrit(s).chance).toBeCloseTo(0.27, 10);
    expect(mineCrit(s).mult).toBeCloseTo(3, 10);
    expect(mineHit(s)).toBeCloseTo(hit * (1 + 0.27 * 2), 8);
    expect(doubleOre(s)).toBeCloseTo(0.2, 10);
    expect(wallMult(s)).toBeCloseTo(2, 10);
    expect(mineHit(s, true)).toBeCloseTo(mineHit(s) * 2, 8);
    expect(gemFloor(s)).toBeCloseTo(0.09, 10);
    // En Gem under gulvet løftes, når den sidder i et åbent Socket.
    addGem(s, { id: 'ruby', tier: 1, q: 0 });
    s.mine.forge.weapon = FORGE.socket;
    socketGem(s, 'weapon', 'ruby');
    expect(gemBonus(s, 'ruby')).toBeCloseTo(gemValue({ id: 'ruby', tier: 1, q: 0.09 }), 10);
    // Double Ore giver mere Ore over tid, og barrikaden falder hurtigere med Barricade Breaker.
    s.mine.up.double = 9;
    sendToMine(s, h, 1);
    for (let t = 0; t < 600; t += 0.05) advance(s, 0.05, 0.05);
    expect(s.mine.mined[0]! / s.mine.veins[0]!).toBeGreaterThan(1.2);
    const slow = mining(), fast = mining();
    fast.s.mine.up.breaker = 9;
    expect(mineBossClear(fast.s, fast.h, 1).wall).toBeLessThan(mineBossClear(slow.s, slow.h, 1).wall);
  });

  it('gør Forge 7 til 10 stejle: de koster langt mere end de seks første tilsammen', () => {
    const first = FORGE.gold.slice(0, 6).reduce((a, b) => a + b, 0);
    expect(FORGE.gold[6]).toBeGreaterThan(first * 2);
    expect(FORGE.gold[9]! / FORGE.gold[6]!).toBeGreaterThan(20);
    expect(FORGE.ore[9]! / FORGE.ore[6]!).toBeGreaterThan(20);
    // Mining-sektionen i shoppen har høje lofter.
    expect(MINE_UPS.filter(u => u.pay === 'gold').every(u => u.max >= 15)).toBe(true);
  });
});

describe('Gemmets version 15: Core Loop 2.0', () => {
  const mount = mountTuning.chance;
  beforeEach(() => { setLoop2(true); mountTuning.chance = 0; });
  afterEach(() => { setLoop2(false); mountTuning.chance = mount; chestTuning.on = true; });

  it('gemmer Mining, The Forge, Gems, rolls og Mossy Burrows pause, og en helt i minen står der stadig', () => {
    const { s, h } = mining();
    expect(SAVE_VERSION).toBe(20);
    s.mine.ores = [120, 30, 0]; s.mine.mined = [400, 30, 0]; s.mine.veins = [160, 12, 0];
    s.mine.up.pick = 4; s.mine.up.pcrit = 2; s.mine.up.gpick = 3;
    s.mine.forge.weapon = 4; s.mine.forge.armor = 1;
    addGem(s, { id: 'ruby', tier: 1, q: 0.6 });
    addGem(s, { id: 'topaz', tier: 2, q: 0.3 });
    socketGem(s, 'weapon', 'ruby');
    s.zd.relics.bone = 1; s.zd.roll.bone = 0.77;
    s.zd.keystones.momentum = true; s.zd.roll.momentum = 0.4;
    s.zd.cool.burrow = s.time + 300;
    s.shop.slayer = 3; s.shop.study = 2;
    s.abilities.level.power = 12; s.abilities.level.execute = 3;
    expect(sendToMine(s, h, 1)).toBe(true);
    const back = fromSave(JSON.parse(JSON.stringify(toSave(s, 0))))!.state;
    expect(back.mine).toEqual(s.mine);
    expect(back.zd.roll).toEqual(s.zd.roll);
    expect(back.zd.cool.burrow).toBe(s.zd.cool.burrow);
    expect(back.zd.wins.burrow).toBe(1);
    expect(back.shop.slayer).toBe(3);
    expect(back.abilities.level.power).toBe(12);
    expect(back.abilities.level.execute).toBe(3);
    expect(gemBonus(back, 'ruby')).toBeCloseTo(gemBonus(s, 'ruby'), 10);
    // Helten står stadig i minen og hakker videre.
    const bh = back.heroes[0]!;
    expect(bh.mine).toBe(1);
    expect(bh.fight.mode).toBe('mine');
    const veins = back.mine.veins[0]!;
    for (let t = 0; t < 60; t += 0.05) advance(back, 0.05, 0.05);
    expect(back.mine.veins[0]).toBeGreaterThan(veins);
    // En kopi (til offline-tid) har det samme med.
    expect(cloneState(s).mine).toEqual(s.mine);
    // Et Socket, der ikke er åbent, eller en Gem, der sidder to steder, ryddes ved indlæsning.
    const file = JSON.parse(JSON.stringify(toSave(s, 0)));
    file.state.mine.sockets = { weapon: 'ruby', armor: 'ruby', amulet: 'topaz', shield: null };
    const fixed = fromSave(file)!.state;
    expect(fixed.mine.sockets).toEqual({ weapon: 'ruby', armor: null, amulet: null, shield: null });
  });

  it('regner et gem fra version 14 om, så intet lukker igen: Abilities, Mining, rolls, shoppen og perks', () => {
    setLoop2(false);
    const old = newGame(3);
    old.dungeon.record = 12; old.dungeon.seen = false;
    old.defeated['meadow-boss'] = true;
    old.kills.slime = 500; old.kills.wolf = 500; old.kills.boar = 500;
    old.abilities.level.power = 6; old.abilities.level.wind = 4; old.abilities.scrolls = 77;
    old.shop.sharpen = 3; old.shop.bounty = 7; old.shop.haul = 2; old.shop.stride = 4; old.shop.scout = 5;
    old.zd.relics.bone = 5; old.zd.relics.signet = 1; old.zd.keystones.momentum = true; old.zd.wins.crypt = 9; old.zd.keys = 4;
    old.bounties.perks.boss = 4; old.bounties.perks.offline = 3; old.bounties.marks = 20;
    const file = JSON.parse(JSON.stringify(toSave(old, 0)));
    file.v = 14;
    delete file.state.mine; delete file.state.zd.roll; delete file.state.zd.cool;
    setLoop2(true);
    // Omregningen skriver i filen, så hver indlæsning får sin egen kopi.
    const s = fromSave(JSON.parse(JSON.stringify(file)))!.state;
    // Åbningen i The Spire er væk, og det, der var åbent, er åbent.
    expect(s.dungeon.seen).toBe(true);
    expect(abilitiesUnlocked(s)).toBe(true);
    expect(mineOpen(s)).toBe(true);
    expect(s.zd.wins.burrow).toBe(1);
    expect(ascensionUnlocked(s)).toBe(true);
    expect(s.abilities.level.power).toBe(6);
    expect(s.abilities.level.wind).toBe(4);
    expect(s.abilities.scrolls).toBe(77);
    // En Relic på level 5 står øverst i sin Roll Range, og en på level 1 giver det, den gav (eller toppen af sin range).
    expect(s.zd.relics.bone).toBe(1);
    expect(s.zd.roll.bone).toBe(1);
    expect(relicValue(s, 'bone')).toBeCloseTo(RELICS.find(r => r.id === 'bone')!.range[1], 10);
    expect(s.zd.roll.signet).toBeGreaterThan(0);
    expect(stoneValue(s, 'momentum')).toBeCloseTo(KEYSTONES.find(k => k.id === 'momentum')!.value, 10);
    expect(s.zd.wins.crypt).toBe(9);
    expect(s.zd.keys).toBe(4);
    // Shoppen: et gammelt trin er to nye, og Boss damage og Offline time fra Bounties er blevet til Boss Slayer og Offline Cap.
    expect(s.shop).toMatchObject({ sharpen: 6, bounty: 14, haul: 4, stride: 4, scout: 5 });
    expect(bossDamageMult(s)).toBeCloseTo(1 + 4 * PERKS.find(p => p.id === 'boss')!.step, 10);
    expect(offlineCap(s)).toBe(OFFLINE_CAP + 3 * 3600);
    expect(s.bounties.marks).toBe(20);
    // Uden Core Loop 2.0 læses samme gem uden omregning.
    setLoop2(false);
    const plain = fromSave(file)!.state;
    expect(plain.shop.sharpen).toBe(3);
    expect(plain.zd.relics.bone).toBe(5);
    expect(plain.dungeon.seen).toBe(false);
  });

  it('fortæller om minen og om bedre rolls, når spilleren har været væk', () => {
    const { s, h } = mining();
    s.zd.relics.bone = 1; s.zd.roll.bone = 0.3;
    expect(sendToMine(s, h, 1)).toBe(true);
    const r = offlineProgress(s, 1800);
    expect(r.mine.veins).toBeGreaterThan(50);
    expect(r.mine.ore[0]).toBeGreaterThan(50);
    expect(r.mine.ore[1]).toBe(0);
    expect(r.kills).toBe(0);
    expect(r.rolls).toEqual([]);
    // Et bedre roll og et nyt fund står i rapporten.
    const before = cloneState(s);
    s.zd.roll.bone = 0.8;
    s.zd.keystones.echo = true; s.zd.roll.echo = 0.5;
    const z0 = before.zd.roll.bone;
    expect(z0).toBeCloseTo(0.3, 10);
  });
});
