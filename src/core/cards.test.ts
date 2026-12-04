import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  BOSSES, BURROW, CARDS, CARD_LIST, CARD_SETS, DEPTHS, Decimal, MINE, MOBS, OFFLINE_CAP, RUNS, SHOP, TEMPO, WALK_HEAL, advance, offlineProgress,
  bossDamageMult, buyPack, buyShop, canBuyPack, canBuyShop, canUpgradeCard, cardActive, cardBreakdown, cardFx, fxList, cardLevel, cardNeed, cardsOwned, cardsReady, cardsUnlocked,
  cloneState, cooldownSpeed, deck, deckLocked, deckSlots, equipCard, forgeCost, fxValue, gemChance, giveCard, goldMult, heroStats, mineDamage, mineSpeed, mineWalkTime,
  newGame, offlineCap, openSets, oreYield, packOpen, packPrice, packPriceAt, packsOpen, respawnTime, rollFloor, runStart, setBonus, setCards, setDeck, setDeckPreset,
  setOpen, setRuns, setTier, shopCost, toSave, fromSave, touchCards, unequipCard, upgradeCard, vanguardShield, walkHeal, walkTime, cardDef,
  type CardId, type GameEvent, type GameState,
} from './index';

// Cards & Booster Packs (Jacobs plan 2. dec. 2026): kortene afløser Gold-shoppen. Modellen ligger bag sin egen kontakt, som spillet har slukket. Her er den tændt.
beforeEach(() => setCards(true));
afterEach(() => { setCards(false); setRuns(false); });

/** Et spil, hvor Cards er åben, og der er Gold nok til alt. */
function rich(seed = 1): GameState {
  const s = newGame(seed);
  s.lifetime.kills = RUNS.shopKills;
  s.gold = new Decimal(1e12);
  return s;
}
const ids = (rarity: number, set?: string): CardId[] => CARD_LIST.filter(d => d.rarity === rarity && (!set || d.set === set)).map(d => d.id);

describe('kontakten', () => {
  it('tænder 20-mobs runs, lukker Gold-shoppen og giver 24 timers offline-tid', () => {
    const s = rich();
    expect(CARDS.on && RUNS.on).toBe(true);
    expect(SHOP.some(d => canBuyShop(s, d.id))).toBe(false);
    expect(buyShop(s, 'sharpen')).toBe(false);
    expect(offlineCap(s)).toBe(24 * 3600);
    setCards(false);
    expect(CARDS.on).toBe(false);
    expect(RUNS.on).toBe(true);
    expect(offlineCap(s)).toBe(OFFLINE_CAP);
    expect(canBuyShop(s, 'sharpen')).toBe(true);
  });
  it('uden kontakten giver kortene intet, heller ikke når de ligger i tilstanden', () => {
    const s = rich();
    for (const d of CARD_LIST) giveCard(s, d.id, 5);
    setDeck(s, ['blade', 'heart', 'swift']);
    const on = heroStats(s, s.heroes[0]!);
    setCards(false);
    const off = heroStats(s, s.heroes[0]!), plain = heroStats(newGame(1), newGame(1).heroes[0]!);
    expect(on.damage).toBeGreaterThan(off.damage);
    expect(off).toEqual(plain);
    expect(Object.values(cardFx(s)).every(v => v === 0)).toBe(true);
  });
  it('et spil med shop-levels fra før får intet af dem, når kortene har taget over', () => {
    const s = rich();
    s.shop.sharpen = 5;
    s.shop.stride = 3;
    s.shop.offline = 4;
    const h = s.heroes[0]!;
    expect(heroStats(s, h).damage).toBe(heroStats(newGame(1), newGame(1).heroes[0]!).damage);
    expect(walkTime(s, h)).toBe(TEMPO.walk);
  });
});

describe('kurven og åbningen med kort', () => {
  it('kontakten lægger kortenes egen kurve ind, og 20-mobs runs får deres egen tilbage, når den slukkes', () => {
    const power = () => JSON.stringify([MOBS.map(m => m.power), BOSSES.map(b => b.power), BURROW.rooms, BURROW.boss, DEPTHS.map(d => d.boss.power)]);
    expect(MOBS.map(m => m.power)).toEqual(CARDS.curve.mobs);
    BOSSES.forEach((b, i) => expect(b.power).toBeCloseTo(MOBS.filter(m => m.zone === b.zone).at(-1)!.power + CARDS.curve.boss![i]!, 6));
    expect(BURROW.boss).toBe(CARDS.curve.zd!.burrow![2]);
    expect(DEPTHS.map(d => d.boss.power)).toEqual(CARDS.curve.mine);
    setCards(false);
    expect(MOBS.map(m => m.power)).toEqual(RUNS.mobs);
    expect(DEPTHS.map(d => d.boss.power)).toEqual(RUNS.mine);
    const runs = power();
    setCards(true);
    setCards(false);
    expect(power()).toBe(runs);
    setRuns(false);
    expect(RUNS.on || CARDS.on).toBe(false);
  });
  it('minut 0 er uændret: helten fælder Lv 1 Slime, får sit første Weapon og falder på 2/20, på alle seeds', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = newGame(seed), ev: GameEvent[] = [];
      for (let t = 0; t < 60 && !ev.some(e => e.t === 'death'); t += 0.05) advance(s, 0.05, undefined, ev);
      const kills = ev.filter(e => e.t === 'kill'), death = ev.find(e => e.t === 'death') as (GameEvent & { t: 'death' }) | undefined;
      expect(kills.length, 'seed ' + seed).toBe(1);
      expect(kills[0]).toMatchObject({ mob: 'slime', lv: 1, step: 1, drop: 'weapon:1' });
      expect(death?.step, 'seed ' + seed).toBe(2);
      expect(s.time).toBeLessThan(20);
      // Cards er ikke åben endnu, og intet er købt.
      expect(cardsUnlocked(s)).toBe(false);
    }
  });
  it('offline-tid: loftet er 24 timer for alle, og tiden derudover tæller ikke', () => {
    const s = newGame(2);
    expect(CARDS.offline).toBe(24 * 3600);
    expect(offlineCap(s)).toBe(24 * 3600);
    // Selve fremskrivningen følger loftet. Her med et kort loft, så testen ikke skal spille et døgn.
    const was = CARDS.offline;
    CARDS.offline = 600;
    try {
      const r = offlineProgress(s, 1500);
      expect(r.capped).toBe(true);
      expect(r.seconds).toBe(600);
      expect(s.time).toBeCloseTo(600, 0);
    } finally { CARDS.offline = was; }
  });
});

describe('åbning og sæt', () => {
  it('Cards åbner efter de første kills, og først står kun starter-packen der', () => {
    const s = newGame(1);
    expect(cardsUnlocked(s)).toBe(false);
    expect(packsOpen(s)).toEqual([]);
    s.lifetime.kills = RUNS.shopKills;
    expect(cardsUnlocked(s)).toBe(true);
    expect(packsOpen(s)).toEqual(['starter']);
    expect(canBuyPack(s, 'starter')).toBe(false);
    s.gold = new Decimal(CARDS.starter.cost);
    expect(canBuyPack(s, 'starter')).toBe(true);
  });
  it('starter-packen giver de tre faste kort, uanset seed, og åbner Standard og de to første sæt', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = rich(seed), seedBefore = s.seed;
      const r = buyPack(s, 'starter')!;
      expect(r.cards.map(c => c.id)).toEqual(['blade', 'heart', 'campfire']);
      expect(r.cards.every(c => c.isNew && c.level === 1)).toBe(true);
      expect(r.price).toBe(CARDS.starter.cost);
      // Starter-packen slår ikke med terningen.
      expect(s.seed).toBe(seedBefore);
      expect(packsOpen(s)).toEqual(['standard', 'offense', 'survival']);
      expect(buyPack(s, 'starter')).toBeNull();
    }
  });
  it('Fortune åbner med Mossy Burrow, og Mining, når Meadow Brute er faldet', () => {
    const s = rich();
    buyPack(s, 'starter');
    expect(openSets(s)).toEqual(['offense', 'survival']);
    expect(packOpen(s, 'fortune')).toBe(false);
    // Mossy Burrow åbner, når mobben før dens mob er klaret 20/20.
    const gate = MOBS[MOBS.findIndex(m => m.id === BURROW.mob) - 1]!;
    s.runs.clears[gate.id] = 1;
    expect(setOpen(s, 'fortune')).toBe(true);
    expect(setOpen(s, 'mining')).toBe(false);
    s.defeated[BOSSES[0]!.id] = true;
    expect(openSets(s)).toEqual(['offense', 'survival', 'fortune', 'mining']);
  });
});

describe('packs', () => {
  it('en pack har tre kort, koster Gold, og prisen vokser pr. slags', () => {
    const s = rich();
    buyPack(s, 'starter');
    const p0 = packPrice(s, 'standard'), f0 = packPrice(s, 'offense'), gold = s.gold;
    expect(p0).toBe(CARDS.price.standard);
    expect(f0).toBe(Math.round(CARDS.price.standard * CARDS.price.focus));
    const r = buyPack(s, 'standard')!;
    expect(r.cards).toHaveLength(3);
    expect(s.gold.toNumber()).toBe(gold.toNumber() - p0);
    const p1 = packPrice(s, 'standard');
    expect(p1).toBe(Math.round(p0 * CARDS.price.growth));
    // En Focused Pack koster altid 2,5 gange den aktuelle Standard-pris, og lidt mere for hver Focused Pack af samme sæt.
    expect(packPrice(s, 'offense')).toBe(Math.round(p0 * CARDS.price.growth * CARDS.price.focus));
    buyPack(s, 'offense');
    expect(packPrice(s, 'standard')).toBe(p1);
    expect(packPrice(s, 'offense')).toBe(Math.round(p0 * CARDS.price.growth * CARDS.price.focus * CARDS.price.focusGrowth));
    expect(packPrice(s, 'survival')).toBe(Math.round(p0 * CARDS.price.growth * CARDS.price.focus));
    // Standard vokser stejlt de første packs og blidt derefter.
    const { soft, growth, late } = CARDS.price;
    expect(packPriceAt('standard', soft + 1) / packPriceAt('standard', soft)).toBeCloseTo(late, 2);
    expect(packPriceAt('standard', soft) / packPriceAt('standard', soft - 1)).toBeCloseTo(growth, 2);
    expect(packPriceAt('standard', 10)).toBe(Math.round(CARDS.price.standard * Math.pow(growth, 10)));
  });
  it('uden Gold nok købes intet', () => {
    const s = rich();
    buyPack(s, 'starter');
    s.gold = new Decimal(packPrice(s, 'standard') - 1);
    expect(buyPack(s, 'standard')).toBeNull();
    expect(s.cards.packs.standard).toBe(0);
  });
  it('Standard trækker fra alle åbne sæt, og en Focused Pack kun fra sit eget', () => {
    const s = rich(3);
    buyPack(s, 'starter');
    const seen = new Set<string>();
    // Prisen holdes nede, så der kan åbnes mange packs.
    const open = (pack: 'standard' | 'survival') => { s.cards.packs[pack] = 0; return buyPack(s, pack)!.cards; };
    for (let i = 0; i < 300; i++) for (const c of open('standard')) seen.add(cardDef(c.id).set);
    expect([...seen].sort()).toEqual(['offense', 'survival']);
    for (let i = 0; i < 100; i++) for (const c of open('survival')) expect(cardDef(c.id).set).toBe('survival');
    s.defeated[BOSSES[0]!.id] = true;
    for (let i = 0; i < 300; i++) for (const c of open('standard')) seen.add(cardDef(c.id).set);
    expect(seen.has('mining')).toBe(true);
    expect(seen.has('fortune')).toBe(false);
  });
  it('oddsene holder: Standard og Focused har hver deres fordeling', () => {
    for (const [pack, odds] of [['standard', CARDS.odds.standard], ['offense', CARDS.odds.focused]] as const) {
      const count = [0, 0, 0, 0];
      let n = 0;
      for (let seed = 1; seed <= 4; seed++) {
        const s = rich(seed);
        buyPack(s, 'starter');
        // Prisen holdes nede, så der kan åbnes mange packs.
        for (let i = 0; i < 5000; i++) {
          s.cards.packs[pack] = 0;
          const r = buyPack(s, pack)!;
          // Pity-kortet (det sidste i en pack efter to tørre) er ikke et almindeligt træk.
          for (const [k, c] of r.cards.entries()) if (!(r.pity && k === 2)) { count[c.rarity]!++; n++; }
        }
      }
      for (let r = 0; r < 4; r++) {
        const share = count[r]! / n, sd = Math.sqrt((odds[r]! * (1 - odds[r]!)) / n);
        expect(Math.abs(share - odds[r]!), `${pack} rarity ${r}: ${share}`).toBeLessThan(5 * sd);
      }
    }
  });
  it('pity: efter to packs med kun Commons er det tredje kort i den næste pack mindst Rare', () => {
    let pities = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const s = rich(seed);
      buyPack(s, 'starter');
      let dry = 0;
      for (let i = 0; i < 400; i++) {
        s.cards.packs.standard = 0;
        const expectPity = dry >= CARDS.pity;
        const r = buyPack(s, 'standard')!;
        expect(r.pity).toBe(expectPity);
        if (expectPity) {
          pities++;
          expect(r.cards[2]!.rarity).toBeGreaterThanOrEqual(1);
        }
        dry = r.cards.some(c => c.rarity > 0) ? 0 : dry + 1;
        expect(s.cards.dry).toBe(dry);
        // Der går aldrig mere end to tørre packs i træk.
        expect(dry).toBeLessThanOrEqual(CARDS.pity);
      }
    }
    expect(pities).toBeGreaterThan(500);
  });
  it('pity gælder kun Rare: chancen for Epic og Legendary på pity-kortet er den samme som ellers', () => {
    const count = [0, 0, 0, 0];
    let n = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const s = rich(seed);
      buyPack(s, 'starter');
      for (let i = 0; i < 2000; i++) {
        s.cards.packs.standard = 0;
        s.cards.dry = CARDS.pity;
        const r = buyPack(s, 'standard')!;
        count[r.cards[2]!.rarity]!++;
        n++;
      }
    }
    const o = CARDS.odds.standard;
    expect(count[0]).toBe(0);
    for (const r of [2, 3]) {
      const sd = Math.sqrt((o[r]! * (1 - o[r]!)) / n);
      expect(Math.abs(count[r]! / n - o[r]!), `rarity ${r}: ${count[r]! / n}`).toBeLessThan(5 * sd);
    }
    // Resten er Rare: Common-andelen er lagt over på Rare, ikke på Epic og Legendary.
    expect(count[1]! / n).toBeGreaterThan(0.94);
  });
  it('starter-packen tæller ikke som en tør pack', () => {
    const s = rich();
    buyPack(s, 'starter');
    expect(s.cards.dry).toBe(0);
  });
});

describe('kopier og manuel opgradering', () => {
  it('den første kopi låser kortet op på Lv 1, og resten samles på kortet uden at løfte det', () => {
    const s = rich();
    expect(cardLevel(s, 'keeneye')).toBe(0);
    expect(giveCard(s, 'keeneye')).toMatchObject({ isNew: true, level: 1, copies: 0 });
    for (let i = 0; i < 40; i++) giveCard(s, 'keeneye');
    expect(cardLevel(s, 'keeneye')).toBe(1);
    expect(s.cards.copies.keeneye).toBe(40);
    expect(s.cards.got.keeneye).toBe(41);
  });
  it('upgradeCard bruger kopierne efter listen 2, 3, 5, 8, 13 …, og kun når der er nok', () => {
    const s = rich();
    expect([1, 2, 3, 4, 5, 6, 7].map(cardNeed)).toEqual([2, 3, 5, 8, 13, 21, 34]);
    giveCard(s, 'blade');
    expect(upgradeCard(s, 'blade')).toBe(false);
    giveCard(s, 'blade');
    expect(canUpgradeCard(s, 'blade')).toBe(false);
    giveCard(s, 'blade');
    expect(cardsReady(s)).toEqual(['blade']);
    expect(upgradeCard(s, 'blade')).toBe(true);
    expect(cardLevel(s, 'blade')).toBe(2);
    expect(s.cards.copies.blade).toBe(0);
    expect(cardsReady(s)).toEqual([]);
    giveCard(s, 'blade', 2);
    expect(upgradeCard(s, 'blade')).toBe(false);
    giveCard(s, 'blade', 6);
    expect(upgradeCard(s, 'blade')).toBe(true);
    expect(upgradeCard(s, 'blade')).toBe(true);
    expect(cardLevel(s, 'blade')).toBe(4);
    expect(s.cards.copies.blade).toBe(0);
  });
  it('et kort, der ikke ejes, kan ikke opgraderes, og loftet er Lv 10', () => {
    const s = rich();
    s.cards.copies.heart = 50;
    expect(upgradeCard(s, 'heart')).toBe(false);
    giveCard(s, 'heart', 1000);
    let n = 0;
    while (upgradeCard(s, 'heart')) n++;
    expect(cardLevel(s, 'heart')).toBe(CARDS.maxLevel);
    expect(n).toBe(CARDS.maxLevel - 1);
    expect(cardNeed(CARDS.maxLevel)).toBe(Infinity);
    expect(s.cards.copies.heart).toBe(50 + 999 - CARDS.dupes.reduce((a, b) => a + b, 0));
  });
  it('packs løfter aldrig et kort af sig selv', () => {
    const s = rich(7);
    buyPack(s, 'starter');
    for (let i = 0; i < 200; i++) { s.cards.packs.standard = 0; buyPack(s, 'standard'); }
    for (const d of CARD_LIST) expect(cardLevel(s, d.id)).toBeLessThanOrEqual(1);
    expect(cardsReady(s).length).toBeGreaterThan(4);
  });
});

describe('decket', () => {
  it('tre slots fra start, det fjerde med Meadow Brute og det femte med Elder Treant', () => {
    const s = rich();
    expect(deckSlots(s)).toBe(3);
    s.defeated[BOSSES[0]!.id] = true;
    expect(deckSlots(s)).toBe(4);
    s.defeated[BOSSES[1]!.id] = true;
    expect(deckSlots(s)).toBe(5);
    s.defeated[BOSSES[2]!.id] = true;
    expect(deckSlots(s)).toBe(5);
  });
  it('et kort sættes i det første tomme slot, kan ikke sidde to steder, og kræver, at det ejes', () => {
    const s = rich();
    expect(equipCard(s, 'blade')).toBe(false);
    for (const id of ['blade', 'heart', 'campfire', 'quickstep'] as CardId[]) giveCard(s, id);
    expect(equipCard(s, 'blade')).toBe(true);
    expect(equipCard(s, 'blade')).toBe(true);
    expect(deck(s)).toEqual(['blade']);
    expect(equipCard(s, 'heart')).toBe(true);
    expect(equipCard(s, 'campfire')).toBe(true);
    // Decket er fuldt: det fjerde kort kræver et slot at afløse.
    expect(equipCard(s, 'quickstep')).toBe(false);
    expect(equipCard(s, 'quickstep', 3)).toBe(false);
    expect(equipCard(s, 'quickstep', 0)).toBe(true);
    expect(deck(s)).toEqual(['quickstep', 'heart', 'campfire']);
    // Et kort, der flyttes til et andet slot, bytter plads.
    expect(equipCard(s, 'heart', 0)).toBe(true);
    expect(deck(s)).toEqual(['heart', 'quickstep', 'campfire']);
    expect(unequipCard(s, 'quickstep')).toBe(true);
    expect(deck(s)).toEqual(['heart', 'campfire']);
    expect(cardActive(s, 'heart')).toBe(true);
    expect(cardActive(s, 'quickstep')).toBe(false);
  });
  it('den aktive effekt virker kun i decket, og den passive altid', () => {
    const s = rich(), h = s.heroes[0]!, base = heroStats(s, h).damage;
    giveCard(s, 'blade');
    const blade = cardDef('blade');
    expect(heroStats(s, h).damage).toBeCloseTo(base * (1 + fxValue(blade.passive[0]!, 1)), 9);
    equipCard(s, 'blade');
    expect(heroStats(s, h).damage).toBeCloseTo(base * (1 + 0.06 + 0.15), 9);
    unequipCard(s, 'blade');
    expect(heroStats(s, h).damage).toBeCloseTo(base * 1.06, 9);
  });
  it('begge lag vokser med kortets level', () => {
    const s = rich(), h = s.heroes[0]!, base = heroStats(s, h).maxHp;
    giveCard(s, 'heart', 1 + 2 + 3);
    equipCard(s, 'heart');
    upgradeCard(s, 'heart');
    upgradeCard(s, 'heart');
    // Lv 3: passiv 3 × 6 %, aktiv 18 % + 2 × 5 %.
    expect(heroStats(s, h).maxHp).toBeCloseTo(base * (1 + 0.18 + 0.28), 9);
  });
  it('gemte decks: tre presets, og et skift flytter de aktive effekter', () => {
    const s = rich(), h = s.heroes[0]!;
    for (const id of ['blade', 'heart', 'slayer', 'pick'] as CardId[]) giveCard(s, id);
    expect(s.cards.presets).toHaveLength(3);
    setDeck(s, ['blade', 'heart']);
    setDeck(s, ['slayer', 'blade'], 1);
    setDeck(s, ['pick'], 2);
    const push = heroStats(s, h).maxHp, mine = mineDamage(s);
    expect(bossDamageMult(s)).toBe(1);
    expect(setDeckPreset(s, 1)).toBe(true);
    expect(deck(s)).toEqual(['slayer', 'blade']);
    expect(bossDamageMult(s)).toBeCloseTo(1.3, 9);
    expect(heroStats(s, h).maxHp).toBeLessThan(push);
    expect(setDeckPreset(s, 2)).toBe(true);
    expect(mineDamage(s)).toBeCloseTo(mine * (1.26 / 1.06), 9);
    expect(setDeckPreset(s, 3)).toBe(false);
    expect(setDeckPreset(s, 0)).toBe(true);
    expect(deck(s)).toEqual(['blade', 'heart']);
  });
  it('decket er låst midt i et bossforsøg', () => {
    const s = rich(), h = s.heroes[0]!;
    for (const id of ['blade', 'slayer'] as CardId[]) giveCard(s, id);
    equipCard(s, 'blade');
    h.fight.mode = 'boss';
    expect(deckLocked(s)).toBe(true);
    expect(equipCard(s, 'slayer')).toBe(false);
    expect(unequipCard(s, 'blade')).toBe(false);
    expect(setDeckPreset(s, 1)).toBe(false);
    // Et deck, der ikke er valgt, kan stadig gøres klar.
    expect(equipCard(s, 'slayer', 0, 1)).toBe(true);
    h.fight.mode = 'farm';
    expect(equipCard(s, 'slayer')).toBe(true);
  });
  it('et slot, der ikke er åbent endnu, giver intet', () => {
    const s = rich();
    for (const id of ['blade', 'heart', 'campfire', 'quickstep'] as CardId[]) giveCard(s, id);
    s.cards.presets[0] = ['blade', 'heart', 'campfire', 'quickstep', null];
    touchCards(s);
    expect(deck(s)).toEqual(['blade', 'heart', 'campfire']);
    const slow = heroStats(s, s.heroes[0]!).speed;
    s.defeated[BOSSES[0]!.id] = true;
    expect(deck(s)).toEqual(['blade', 'heart', 'campfire', 'quickstep']);
    expect(heroStats(s, s.heroes[0]!).speed).toBeGreaterThan(slow);
  });
});

describe('sættenes bonus', () => {
  it('gives først, når alle seks kort ejes, og stiger, når hele sættet står på Lv 3 og Lv 5', () => {
    const s = rich(), h = s.heroes[0]!, crit = heroStats(s, h).critMult;
    const offense = CARD_LIST.filter(d => d.set === 'offense');
    for (const d of offense.slice(0, 5)) giveCard(s, d.id);
    expect(setTier(s, 'offense')).toBe(0);
    expect(setBonus(s, 'offense')).toBe(0);
    expect(heroStats(s, h).critMult).toBe(crit);
    giveCard(s, offense[5]!.id);
    expect(setTier(s, 'offense')).toBe(1);
    expect(heroStats(s, h).critMult).toBeCloseTo(crit + 0.2, 9);
    for (const d of offense) { giveCard(s, d.id, 5); upgradeCard(s, d.id); upgradeCard(s, d.id); }
    expect(setTier(s, 'offense')).toBe(2);
    expect(setBonus(s, 'offense')).toBeCloseTo(0.2 * CARDS.setTiers[1]!, 9);
    for (const d of offense) { giveCard(s, d.id, 13); upgradeCard(s, d.id); upgradeCard(s, d.id); }
    expect(setTier(s, 'offense')).toBe(3);
    expect(setBonus(s, 'offense')).toBeCloseTo(0.2 * CARDS.setTiers[2]!, 9);
    // Ét kort under Lv 5 holder sættet på trinnet før.
    s.cards.level.blade = 4;
    touchCards(s);
    expect(setTier(s, 'offense')).toBe(2);
  });
  it('de fire sæt giver hver sit: crit-skade, heling, Keys og Gems', () => {
    const s = rich();
    s.mine.open = true;
    const before = { heal: walkHeal(s), gem: gemChance(s) };
    for (const d of CARD_LIST) giveCard(s, d.id);
    expect(CARD_SETS.map(d => setTier(s, d.id))).toEqual([1, 1, 1, 1]);
    const fx = cardFx(s);
    expect(fx.keys).toBeCloseTo(0.15, 9);
    expect(walkHeal(s)).toBeCloseTo(before.heal + 0.02 + 0.10, 9);
    expect(gemChance(s)).toBeCloseTo(before.gem * 1.2, 9);
    expect(cardsOwned(s)).toBe(24);
  });
});

describe('effekterne', () => {
  it('delt op til visning: passive, aktive i decket og sættenes bonus lægger sig sammen til de samlede effekter', () => {
    const s = rich();
    for (const d of CARD_LIST.filter(x => x.set === 'offense')) giveCard(s, d.id);
    giveCard(s, 'heart');
    equipCard(s, 'blade');
    equipCard(s, 'heart');
    const b = cardBreakdown(s), all = cardFx(s);
    // Sharpened Blade: +6 % passivt og +15 % i decket. Offense er samlet, så sættets bonus er der også.
    expect(b.passive.dmg).toBeGreaterThan(0);
    expect(b.active.dmg).toBeCloseTo(0.15, 9);
    expect(b.sets.map(x => x.id)).toEqual(['offense']);
    expect(b.sets[0]!.tier).toBe(1);
    for (const k of Object.keys(all) as (keyof typeof all)[]) {
      const sets = b.sets.filter(x => x.stat === k).reduce((n, x) => n + x.value, 0);
      expect(b.passive[k] + b.active[k] + sets).toBeCloseTo(all[k], 9);
    }
    // Et andet gemt deck har sine egne aktive effekter, og et tomt har ingen.
    expect(fxList(cardBreakdown(s, 1).active)).toEqual([]);
    expect(fxList(b.active).map(x => x.stat)).toContain('hp');
    // Uden kontakten er alt tomt.
    setCards(false);
    expect(fxList(cardBreakdown(s).passive)).toEqual([]);
    expect(cardBreakdown(s).sets).toEqual([]);
  });
  it('alle 24 kort har fire sæt à seks: to Common, to Rare, et Epic og et Legendary', () => {
    expect(CARD_LIST).toHaveLength(24);
    for (const set of CARD_SETS) {
      expect(ids(0, set.id)).toHaveLength(2);
      expect(ids(1, set.id)).toHaveLength(2);
      expect(ids(2, set.id)).toHaveLength(1);
      expect(ids(3, set.id)).toHaveLength(1);
    }
    for (const d of CARD_LIST) { expect(d.passive.length).toBeGreaterThan(0); expect(d.active.length).toBeGreaterThan(0); }
  });
  it('Swift Stride gør turen og ventetiden kortere, men aldrig under gulvene', () => {
    const s = rich(), h = s.heroes[0]!;
    giveCard(s, 'swift');
    expect(walkTime(s, h)).toBeCloseTo(TEMPO.walk - 0.15, 9);
    expect(respawnTime(s)).toBeCloseTo(TEMPO.respawn - 0.15, 9);
    equipCard(s, 'swift');
    expect(walkTime(s, h)).toBeCloseTo(TEMPO.walk - 0.65, 9);
    giveCard(s, 'swift', 500);
    while (upgradeCard(s, 'swift'));
    expect(walkTime(s, h)).toBe(CARDS.floor.walk);
    // Ventetiden efter død når 0,5 s på Lv 10 i decket, lige over sit gulv.
    expect(respawnTime(s)).toBeCloseTo(Math.max(CARDS.floor.respawn, TEMPO.respawn - 2), 9);
    expect(respawnTime(s)).toBeGreaterThanOrEqual(CARDS.floor.respawn);
  });
  it('Campfire Rest, Gold Pouch, Vanguard Shield og Arcane Focus lægger deres tal ind', () => {
    const s = rich();
    for (const id of ['campfire', 'pouch', 'vanguard', 'arcane'] as CardId[]) giveCard(s, id);
    expect(walkHeal(s)).toBeCloseTo(WALK_HEAL + 0.02, 9);
    expect(goldMult(s)).toBeCloseTo(1.06, 9);
    expect(vanguardShield(s)).toBe(0);
    expect(cooldownSpeed(s)).toBeCloseTo(1.04, 9);
    setDeck(s, ['campfire', 'pouch', 'vanguard']);
    expect(walkHeal(s)).toBeCloseTo(WALK_HEAL + 0.10, 9);
    expect(goldMult(s)).toBeCloseTo(1.26, 9);
    expect(vanguardShield(s)).toBeCloseTo(0.2, 9);
    setDeck(s, ['arcane']);
    expect(cooldownSpeed(s)).toBeCloseTo(1.24, 9);
    expect(heroStats(s, s.heroes[0]!).ap).toBeCloseTo(0.15, 9);
  });
  it('Fast Track i decket lader et run på en klaret mob starte på 3/20, et trin mere pr. level og højst 8/20', () => {
    const s = rich();
    giveCard(s, 'fasttrack');
    s.runs.clears.slime = 1;
    expect(runStart(s, 'slime')).toBe(1);
    equipCard(s, 'fasttrack');
    expect(runStart(s, 'slime')).toBe(3);
    expect(runStart(s, 'wolf')).toBe(1);
    giveCard(s, 'fasttrack', 5);
    upgradeCard(s, 'fasttrack');
    upgradeCard(s, 'fasttrack');
    expect(runStart(s, 'slime')).toBe(5);
    giveCard(s, 'fasttrack', 500);
    while (upgradeCard(s, 'fasttrack'));
    expect(runStart(s, 'slime')).toBe(CARDS.cap.fast);
  });
  it('Mining-kortene: Ore, skade, pause, fart og The Forges pris', () => {
    const s = rich();
    s.mine.open = true;
    const dmg = mineDamage(s), speed = mineSpeed(s), cost = forgeCost(s, 'weapon')!;
    for (const id of ['cart', 'pick', 'mstride', 'craft'] as CardId[]) giveCard(s, id);
    expect(oreYield(s)).toBeCloseTo(1.06, 9);
    expect(mineDamage(s)).toBeCloseTo(dmg * 1.06, 9);
    expect(mineWalkTime(s)).toBeCloseTo(MINE.walk - 0.1, 9);
    expect(mineSpeed(s)).toBeCloseTo(speed * 1.03, 9);
    expect(forgeCost(s, 'weapon')).toEqual({ ore: cost.ore, amount: Math.ceil(cost.amount * 0.97), gold: cost.gold });
    setDeck(s, ['mstride', 'craft', 'cart']);
    expect(mineWalkTime(s)).toBeCloseTo(MINE.walk - 0.45, 9);
    expect(forgeCost(s, 'weapon')).toEqual({ ore: cost.ore, amount: Math.ceil(cost.amount * 0.82), gold: Math.ceil(cost.gold * 0.85) });
    giveCard(s, 'mstride', 500);
    giveCard(s, 'craft', 500);
    while (upgradeCard(s, 'mstride'));
    while (upgradeCard(s, 'craft'));
    expect(mineWalkTime(s)).toBe(CARDS.floor.veinWalk);
    // Forge Craft tager højst halvdelen af prisen.
    expect(forgeCost(s, 'weapon')!.amount).toBe(Math.ceil(cost.amount * (1 - CARDS.cap.forge)));
  });
  it('Relic Polish løfter gulvet under et roll, med et loft', () => {
    const s = rich();
    giveCard(s, 'polish');
    expect(rollFloor(s)).toBeCloseTo(0.04, 9);
    equipCard(s, 'polish');
    expect(rollFloor(s)).toBeCloseTo(0.19, 9);
    giveCard(s, 'polish', 500);
    while (upgradeCard(s, 'polish'));
    expect(rollFloor(s)).toBe(CARDS.cap.polish);
  });
  it('en kopi af tilstanden har de samme kort og det samme deck', () => {
    const s = rich(5);
    buyPack(s, 'starter');
    for (let i = 0; i < 20; i++) buyPack(s, 'standard');
    setDeck(s, ['blade', 'heart', 'campfire']);
    const copy = cloneState(s);
    expect({ ...copy.cards, rev: 0 }).toEqual({ ...s.cards, rev: 0 });
    expect(copy.cards.presets[0]).not.toBe(s.cards.presets[0]);
    expect(heroStats(copy, copy.heroes[0]!)).toEqual(heroStats(s, s.heroes[0]!));
  });
});

describe('gemmets version 18', () => {
  it('kortene gemmes: level, kopier, købte packs, pity og de gemte decks', () => {
    const s = rich(9);
    buyPack(s, 'starter');
    for (let i = 0; i < 12; i++) buyPack(s, 'standard');
    upgradeCard(s, cardsReady(s)[0] ?? 'blade');
    setDeck(s, ['blade', 'heart', 'campfire']);
    setDeck(s, ['campfire', 'blade'], 2);
    setDeckPreset(s, 2);
    const file = JSON.parse(JSON.stringify(toSave(s, 123)));
    expect(file.v).toBe(19);
    const back = fromSave(file)!.state;
    expect({ ...back.cards, rev: 0 }).toEqual({ ...s.cards, rev: 0 });
    expect(deck(back)).toEqual(['campfire', 'blade']);
    expect(cardFx(back)).toEqual(cardFx(s));
    expect(packPrice(back, 'standard')).toBe(packPrice(s, 'standard'));
  });
  it('et kort, der ikke ejes, kan ikke sidde i et gemt deck, og et ukendt kort falder væk', () => {
    const s = rich();
    buyPack(s, 'starter');
    const file = JSON.parse(JSON.stringify(toSave(s, 0)));
    file.state.cards.presets[0] = ['blade', 'arcane', 'nope', 'blade', null];
    file.state.cards.level.nope = 3;
    const back = fromSave(file)!.state;
    expect(back.cards.presets[0]).toEqual(['blade', null, null, null, null]);
    expect(Object.keys(back.cards.level)).toHaveLength(CARD_LIST.length);
  });
  it('et gem fra version 17 får det Gold tilbage, shoppens trin kostede, og starter uden kort', () => {
    setCards(false);
    setRuns(true);
    const old = newGame(3);
    old.lifetime.kills = 500;
    old.gold = new Decimal(1e9);
    let spent = 0;
    for (const id of ['sharpen', 'sharpen', 'sharpen', 'toughen', 'stride', 'bounty', 'bounty'] as const) { spent += shopCost(old, id); expect(buyShop(old, id)).toBe(true); }
    old.gold = new Decimal(40);
    const file = JSON.parse(JSON.stringify(toSave(old, 0)));
    file.v = 17;
    delete file.state.cards;
    setCards(true);
    const s = fromSave(file)!.state;
    expect(s.gold.toNumber()).toBe(40 + spent);
    expect(Object.values(s.shop).every(n => n === 0)).toBe(true);
    expect(cardsOwned(s)).toBe(0);
    expect(cardsUnlocked(s)).toBe(true);
    expect(canBuyPack(s, 'starter')).toBe(true);
    // Gemt igen er det version 18, og intet betales tilbage en gang til.
    const again = fromSave(JSON.parse(JSON.stringify(toSave(s, 0))))!.state;
    expect(again.gold.toNumber()).toBe(40 + spent);
  });
  it('uden kontakten er feltet bare nyt: et gem fra version 17 beholder sine trin i shoppen', () => {
    setCards(false);
    setRuns(true);
    const old = newGame(3);
    old.lifetime.kills = 500;
    old.gold = new Decimal(1e6);
    buyShop(old, 'sharpen');
    const gold = old.gold.toNumber(), file = JSON.parse(JSON.stringify(toSave(old, 0)));
    file.v = 17;
    const s = fromSave(file)!.state;
    expect(s.shop.sharpen).toBe(1);
    expect(s.gold.toNumber()).toBe(gold);
  });
});
