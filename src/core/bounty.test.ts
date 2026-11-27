import { afterEach, describe, expect, it } from 'vitest';
import {
  BOUNTY, BOUNTY_CHAIN, MOUNT_CHANCE, OFFLINE_CAP, PERKS, advance, bossDamageMult, bountiesReady, bountiesStarted, bountiesUnlocked,
  bountyDone, bountyProgress, bountySlotOpen, bountySlots, bountyText, buyPerk, canBuyPerk, canSwapBounty, chainDone, chestTuning, claimBounty,
  estimate, fillBounties, mobDef, fromSave, merge, addItems, mountChance, mountTuning, newGame, offlineCap, offlineProgress, perkCost, perkOpen, perkPrice, heroRecruited,
  perksAffordable, rollBounty, setTarget, swapBounty, tick, toSave, unlockFloor, Decimal, buyShop, type GameEvent, type GameState, syncAbilities, gainScrolls, upgradeAbility,
} from './index';

afterEach(() => { chestTuning.on = true; mountTuning.chance = MOUNT_CHANCE; });

/** Et spil, hvor tavlen lige er åbnet: 10 kills, dens floor i dungeonen er klaret, og det første trin i kæden hænger på den. */
function opened(seed = 1): GameState {
  const s = newGame(seed);
  chestTuning.on = false; mountTuning.chance = 0;
  const ev: GameEvent[] = [];
  for (let i = 0; i < 20000 && s.lifetime.kills < BOUNTY.unlockKills; i++) tick(s, 0.05, ev);
  s.dungeon.record = unlockFloor('bounties');
  tick(s, 0.05, ev);
  return s;
}
/** Et spil, hvor kæden er slut, så alle tre pladser har opgaver fra skabelonerne. */
function afterChain(seed = 1): GameState {
  const s = opened(seed);
  s.bounties.chain = s.bounties.claimed = BOUNTY_CHAIN.length;
  s.bounties.slots = [null, null, null, null];
  fillBounties(s);
  return s;
}
/** Gør en opgave klar ved at flytte dens udgangspunkt. */
function finish(s: GameState, slot: number): void {
  const b = s.bounties.slots[slot]!;
  delete b.abs;
  b.base = -1e12;
}

describe('bounties: tavlen åbner', () => {
  it('er lukket fra start og åbner, når dens floor i dungeonen er klaret', () => {
    const s = newGame(1);
    expect(bountiesUnlocked(s)).toBe(false);
    expect(bountiesStarted(s)).toBe(false);
    advance(s, 120);
    expect(s.bounties.slots.every(b => b === null)).toBe(true);
    expect(bountySlotOpen(s, 0)).toBe(false);
    s.dungeon.record = unlockFloor('bounties') - 1;
    expect(bountiesUnlocked(s)).toBe(false);
    s.dungeon.record = unlockFloor('bounties');
    expect(bountiesUnlocked(s)).toBe(true);
    tick(s, 0.05);
    expect(bountiesStarted(s)).toBe(true);
    expect(bountySlotOpen(s, 0)).toBe(true);
  });

  it('melder sig én gang, og det første trin er allerede klaret', () => {
    const s = newGame(1), ev: GameEvent[] = [];
    chestTuning.on = false; mountTuning.chance = 0;
    advance(s, 700, 0.05, ev);
    expect(ev.some(e => e.t === 'unlock')).toBe(false);
    s.dungeon.record = unlockFloor('bounties');
    advance(s, 5, 0.05, ev);
    expect(ev.filter(e => e.t === 'unlock' && e.feature === 'bounties')).toHaveLength(1);
    const first = s.bounties.slots[0]!;
    expect(first.chain).toBe(0);
    expect(bountyText(first)).toBe('Kill 50 enemies');
    expect(bountyDone(s, first)).toBe(true);
    expect(bountiesReady(s)).toBe(1);
    // Standard og Long åbner først undervejs i kæden.
    expect(bountySlotOpen(s, 1)).toBe(false);
    expect(s.bounties.slots[1]).toBeNull();
  });
});

describe('bounties: kæden i starten', () => {
  it('har 12 trin med tekst, og ingen af dem er kister', () => {
    expect(BOUNTY_CHAIN).toHaveLength(12);
    for (const step of BOUNTY_CHAIN) {
      expect(step.text.length).toBeGreaterThan(5);
      expect(step.need).toBeGreaterThan(0);
      expect(step.kind).not.toBe('chests');
      // Alle trin tæller i alt, så ingen skal tilbage til en mob, helten er vokset fra.
      expect(step.abs).toBe(true);
    }
  });

  it('et Claim giver 1 Mark og det næste trin', () => {
    const s = opened();
    s.lifetime.kills = 60;
    const c = claimBounty(s, 0)!;
    expect(c).toMatchObject({ marks: 1, gilded: false, opened: null, chainDone: false });
    expect(s.bounties.marks).toBe(1);
    expect(s.bounties.earned).toBe(1);
    expect(s.bounties.chain).toBe(1);
    const next = s.bounties.slots[0]!;
    expect(bountyText(next)).toBe('Upgrade an ability');
    expect(bountyProgress(s, next)).toBe(0);
    expect(bountyDone(s, next)).toBe(false);
    expect(claimBounty(s, 0)).toBeNull();
    // Kædens trin tæller i alt: et level, der er købt for Scrolls, klarer det.
    s.dungeon.record = Math.max(s.dungeon.record, unlockFloor('abilities'));
    syncAbilities(s);
    gainScrolls(s, 3, 'guard');
    expect(upgradeAbility(s, 'power')).toBe(true);
    expect(bountyDone(s, next)).toBe(true);
  });

  it('følger det, spilleren gør: et køb, et merge og et bossforsøg', () => {
    const s = opened();
    s.bounties.chain = 5; s.bounties.slots[0] = null; fillBounties(s);
    expect(bountyText(s.bounties.slots[0]!)).toBe('Buy 5 upgrades in the Shop');
    expect(bountyDone(s, s.bounties.slots[0]!)).toBe(false);
    s.gold = new Decimal(100);
    expect(buyShop(s, 'stride')).toBe(true);
    expect(bountyDone(s, s.bounties.slots[0]!)).toBe(false);
    s.shop.bounty = 4;
    expect(bountyDone(s, s.bounties.slots[0]!)).toBe(true);

    s.bounties.chain = 6; s.bounties.slots[0] = null; fillBounties(s);
    // Trinnet følger det Floor, der åbner Ascension.
    expect(bountyText(s.bounties.slots[0]!)).toBe(`Clear Floor ${unlockFloor('ascension')} of the dungeon`);
    expect(bountyDone(s, s.bounties.slots[0]!)).toBe(s.dungeon.record >= unlockFloor('ascension'));
    s.dungeon.record = unlockFloor('ascension');
    expect(bountyDone(s, s.bounties.slots[0]!)).toBe(true);

    s.bounties.chain = 3; s.bounties.slots[0] = null; fillBounties(s);
    expect(bountyText(s.bounties.slots[0]!)).toBe('Merge an item');
    addItems(s, 'weapon', 1, 3);
    expect(merge(s, 'weapon', 1)).toBe(2);
    expect(bountyDone(s, s.bounties.slots[0]!)).toBe(true);

    s.bounties.chain = 9; s.bounties.slots[0] = null; fillBounties(s);
    expect(bountyText(s.bounties.slots[0]!)).toBe('Challenge the Meadow Brute');
    expect(bountyDone(s, s.bounties.slots[0]!)).toBe(false);
    s.lifetime.bossAttempts = 1;
    expect(bountyDone(s, s.bounties.slots[0]!)).toBe(true);
  });

  it('Standard åbner efter 4 trin og Long efter 8', () => {
    const s = opened();
    const claims = [];
    for (let i = 0; i < 8; i++) { finish(s, 0); claims.push(claimBounty(s, 0)!); }
    expect(claims.map(c => c.opened)).toEqual([null, null, null, 1, null, null, null, 2]);
    expect(s.bounties.slots[1]).not.toBeNull();
    expect(s.bounties.slots[2]).not.toBeNull();
    expect(s.bounties.slots[3]).toBeNull();
    // Mens kæden kører, kommer tavlen ikke med det samme som et af kædens trin.
    for (let i = 0; i < 40; i++) {
      const b = rollBounty(s, 1);
      expect(b.kind).not.toBe('mob');
    }
  });

  it('de sidste fire trin giver 2 Marks, og kæden slutter med skabelonerne', () => {
    const s = opened();
    let marks = 0, last = null;
    for (let i = 0; i < BOUNTY_CHAIN.length; i++) { finish(s, 0); last = claimBounty(s, 0)!; marks += last.marks; }
    expect(marks).toBe(16);
    expect(last!.chainDone).toBe(true);
    expect(chainDone(s)).toBe(true);
    expect(s.bounties.slots[0]!.chain).toBeUndefined();
    expect(s.bounties.slots[0]!.marks).toBe(BOUNTY.marks[0]);
  });
});

describe('bounties: opgaver fra skabelonerne', () => {
  it('to af samme slags hænger ikke på tavlen samtidig', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = afterChain(seed), kinds = s.bounties.slots.filter(b => b).map(b => b!.kind);
      expect(kinds).toHaveLength(3);
      expect(new Set(kinds).size).toBe(3);
      expect(kinds.filter(k => k === 'mob').length).toBeLessThanOrEqual(1);
    }
  });

  it('størrelsen følger heltens tempo og pladsens længde', () => {
    // Størrelsen følger det målte tempo, når der er en måling, og ellers skønnet for heltens mob.
    const s = afterChain(), h = s.heroes[0]!, kpm = Math.max(BOUNTY.minTempo, s.bounties.pace.kills || estimate(s, h, h.target).killsPerMinute);
    for (let i = 0; i < 60; i++) {
      for (const slot of [0, 1, 2]) {
        const b = rollBounty(s, slot);
        expect(b.marks).toBe(BOUNTY.marks[slot]);
        if (b.kind !== 'kills') continue;
        expect(b.need).toBeGreaterThan(kpm * BOUNTY.minutes[slot]! * 0.85);
        expect(b.need).toBeLessThan(kpm * BOUNTY.minutes[slot]! * 1.15);
      }
    }
  });

  it('størrelsen følger tempoet den sidste halve time, ikke den mob, helten står på lige nu', () => {
    const s = afterChain(), h = s.heroes[0]!;
    advance(s, 1800);
    const pace = s.bounties.pace.kills;
    expect(pace).toBeGreaterThan(5);
    expect(s.bounties.pace.gold).toBeGreaterThan(0);
    // En helt, der lige er stillet foran en mob, den ikke kan slå, gør ikke opgaverne mindre.
    s.kills.wolf = mobDef('boar').unlock;
    expect(setTarget(s, h, 'boar')).toBe(true);
    h.level = 1;
    expect(estimate(s, h, 'boar').killsPerMinute).toBe(0);
    let seen = 0;
    for (let i = 0; i < 80; i++) {
      const b = rollBounty(s, 0);
      if (b.kind !== 'kills') continue;
      seen++;
      expect(b.need).toBeGreaterThan(pace * BOUNTY.minutes[0]! * 0.85);
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('merges er ikke en skabelon, og den lange plads beder ikke om levels', () => {
    const s = afterChain();
    for (let i = 0; i < 300; i++) {
      for (const slot of [0, 1, 2]) expect(rollBounty(s, slot).kind).not.toBe('merges');
      expect(rollBounty(s, 2).kind).not.toBe('levels');
    }
  });

  it('en opgave om en bestemt mob er kun en mob, helten kan klare', () => {
    const s = afterChain(), h = s.heroes[0]!;
    for (let i = 0; i < 200; i++) {
      const b = rollBounty(s, 2);
      if (b.kind !== 'mob') continue;
      expect(b.ref === h.target || ['easy', 'fair'].includes(estimate(s, h, b.ref!).difficulty)).toBe(true);
    }
  });

  it('tæller af sig selv, og et Claim giver pladsens Marks og en ny opgave', () => {
    const s = afterChain();
    s.bounties.slots[0] = { kind: 'kills', need: 20, base: s.lifetime.kills, marks: 1 };
    expect(bountyText(s.bounties.slots[0]!)).toBe('Kill 20 enemies');
    advance(s, 60);
    const p = bountyProgress(s, s.bounties.slots[0]!);
    expect(p).toBeGreaterThan(3);
    expect(p).toBeLessThan(20);
    advance(s, 300);
    const before = s.bounties.marks;
    expect(claimBounty(s, 0)!.marks).toBe(1);
    expect(s.bounties.marks).toBe(before + 1);
    expect(s.bounties.slots[0]).not.toBeNull();
    expect(bountyProgress(s, s.bounties.slots[0]!)).toBe(0);
    finish(s, 2);
    expect(claimBounty(s, 2)!.marks).toBe(40);
  });

  it('en mob-opgave har et navn i flertal', () => {
    expect(bountyText({ kind: 'mob', ref: 'wolf', need: 60, base: 0, marks: 1 })).toBe('Kill 60 Wolves');
    expect(bountyText({ kind: 'mob', ref: 'boar', need: 1, base: 0, marks: 1 })).toBe('Kill 1 Boar');
    expect(bountyText({ kind: 'merges', need: 1, base: 0, marks: 6 })).toBe('Merge an item');
  });
});

describe('bounties: Swap', () => {
  it('skifter opgaven ud med en anden slags, én gang pr. opgave', () => {
    const s = afterChain(), kind = s.bounties.slots[1]!.kind;
    expect(canSwapBounty(s, 1)).toBe(true);
    expect(swapBounty(s, 1)).toBe(true);
    expect(s.bounties.slots[1]!.kind).not.toBe(kind);
    expect(s.bounties.swaps[1]).toBe(0);
    expect(swapBounty(s, 1)).toBe(false);
    // En ny opgave har en ny udskiftning.
    finish(s, 1);
    claimBounty(s, 1);
    expect(s.bounties.swaps[1]).toBe(1);
  });

  it('kædens trin og opgaver, der er klar, kan ikke skiftes ud', () => {
    const s = opened();
    expect(canSwapBounty(s, 0)).toBe(false);
    const t = afterChain();
    finish(t, 0);
    expect(canSwapBounty(t, 0)).toBe(false);
  });
});

describe('bounties: perks købes frit', () => {
  it('fra start er Gilded, Double drop og Offline time åbne, i valgfri rækkefølge', () => {
    const s = opened();
    expect(PERKS.filter(p => perkOpen(s, p.id)).map(p => p.id)).toEqual(['gilded', 'double', 'offline']);
    s.bounties.marks = 20;
    expect(perksAffordable(s)).toBe(3);
    // Den sidste på listen kan købes før den første.
    expect(buyPerk(s, 'offline')).toBe(true);
    expect(buyPerk(s, 'gilded')).toBe(true);
    expect(s.bounties.marks).toBe(20 - 3 - 3);
    expect(canBuyPerk(s, 'boss')).toBe(false);
  });

  it('ingen perks er åbne, før tavlen er det', () => {
    const s = newGame(1);
    s.bounties.marks = 1e6;
    expect(PERKS.some(p => perkOpen(s, p.id))).toBe(false);
    expect(perksAffordable(s)).toBe(0);
  });

  it('Boss damage viser sig, når den første boss kan udfordres', () => {
    const s = opened();
    expect(perkOpen(s, 'boss')).toBe(false);
    s.kills.wolf = 1e4; s.kills.boar = 1e4; s.kills.slime = 1e4;
    expect(perkOpen(s, 'boss')).toBe(true);
    // Den bliver ved med at være åben, når kills er nulstillet, hvis en boss er prøvet eller slået.
    const t = opened();
    t.lifetime.bossAttempts = 1;
    expect(perkOpen(t, 'boss')).toBe(true);
  });

  it('Swap, Fourth slot og Lure viser sig, når kæden i starten er slut', () => {
    const s = opened();
    expect(['swap', 'slot', 'lure'].some(id => perkOpen(s, id as 'swap'))).toBe(false);
    const t = afterChain();
    expect(['swap', 'slot', 'lure'].every(id => perkOpen(t, id as 'swap'))).toBe(true);
  });

  it('en perk, der er købt, er åben, selv om kravet ikke længere er opfyldt', () => {
    const s = opened();
    s.bounties.perks.lure = 1;
    expect(perkOpen(s, 'lure')).toBe(true);
  });

  it('level n koster grundprisen gange n², og der er et maks', () => {
    const s = afterChain();
    s.lifetime.bossAttempts = 1;
    s.bounties.earned = 1e6; s.bounties.marks = 1e6;
    expect(perkCost(s, 'boss')).toBe(2);
    buyPerk(s, 'boss');
    expect(perkCost(s, 'boss')).toBe(8);
    buyPerk(s, 'boss');
    expect(perkCost(s, 'boss')).toBe(18);
    for (let i = 0; i < 20; i++) buyPerk(s, 'boss');
    expect(s.bounties.perks.boss).toBe(10);
    expect(canBuyPerk(s, 'boss')).toBe(false);
  });

  it('et Claim rekrutterer ikke længere Hero 2: den kommer fra et floor i dungeonen', () => {
    const s = afterChain();
    expect(PERKS.some(p => (p.id as string) === 'recruit')).toBe(false);
    s.bounties.claimed = 200;
    finish(s, 1);
    expect(claimBounty(s, 1)).not.toBeNull();
    expect(heroRecruited(s)).toBe(false);
    expect(s.heroes).toHaveLength(1);
  });

  it('et gem fra dengang Hero 2 var en perk får de Marks tilbage, der er brugt på den', () => {
    const old = (v: number, level: number) => {
      const file = JSON.parse(JSON.stringify(toSave(opened(), 0)));
      file.v = v;
      file.state.bounties.marks = 4; file.state.bounties.earned = 200; file.state.bounties.perks.recruit = level;
      return fromSave(file)!.state;
    };
    // Version 1: fem trin til 10, 20, 30, 40 og 50 Marks.
    expect(old(1, 3).bounties.marks).toBe(4 + 10 + 20 + 30);
    expect(old(1, 5).bounties.marks).toBe(4 + 150);
    expect(old(1, 0).bounties.marks).toBe(4);
    // Version 2: ét køb til 150 Marks.
    expect(old(2, 1).bounties.marks).toBe(4 + 150);
    expect(old(2, 0).bounties.marks).toBe(4);
    // Helten følger antallet af hentede bounties, ikke købet.
    expect(heroRecruited(old(2, 1))).toBe(false);
  });

  it('der er noget at købe for de første Marks, og hele listen koster langt mere, end World 1 giver', () => {
    expect(Math.min(...PERKS.filter(p => p.opens === 'start').map(p => perkPrice(p.id, 1)))).toBeLessThanOrEqual(3);
    const total = PERKS.reduce((n, p) => { for (let l = 1; l <= p.max; l++) n += perkPrice(p.id, l); return n; }, 0);
    expect(total).toBeGreaterThan(5000);
  });
});

describe('bounties: hvad perks gør', () => {
  it('Boss damage gælder kun mod bosser', () => {
    const s = afterChain(), h = s.heroes[0]!;
    s.gear.weapon.best = 3; s.gear.armor.best = 3;
    const boss = estimate(s, h, 'meadow-boss').timeToKill, mob = estimate(s, h, 'boar').timeToKill;
    s.bounties.perks.boss = 10;
    expect(bossDamageMult(s)).toBeCloseTo(1.5);
    expect(estimate(s, h, 'meadow-boss').timeToKill).toBeLessThan(boss);
    expect(estimate(s, h, 'boar').timeToKill).toBe(mob);
  });

  it('Swap giver flere udskiftninger, også på opgaver, der allerede hænger', () => {
    const s = afterChain();
    s.bounties.marks = 4;
    expect(buyPerk(s, 'swap')).toBe(true);
    expect(s.bounties.swaps.slice(0, 3)).toEqual([2, 2, 2]);
    finish(s, 0);
    claimBounty(s, 0);
    expect(s.bounties.swaps[0]).toBe(2);
  });

  it('Offline time hæver loftet med en time pr. level', () => {
    const s = afterChain();
    expect(offlineCap(s)).toBe(OFFLINE_CAP);
    s.bounties.perks.offline = 8;
    expect(offlineCap(s)).toBe(12 * 3600);
    const r = offlineProgress(newGame(1), OFFLINE_CAP * 5);
    expect(r.seconds).toBe(OFFLINE_CAP);
  });

  it('Gilded giver dobbelt', () => {
    const s = afterChain();
    s.bounties.perks.gilded = 20;
    finish(s, 1);
    expect(claimBounty(s, 1)).toMatchObject({ marks: 12, gilded: true });
    expect(s.bounties.earned).toBe(12);
  });

  it('Double drop gør et drop til to', () => {
    const s = afterChain();
    s.bounties.perks.double = 50;
    const before = s.gear.weapon.stash[1]!, ev: GameEvent[] = [];
    advance(s, 600, 0.05, ev);
    const drops = ev.filter(e => e.t === 'kill' && e.drop);
    expect(drops.length).toBeGreaterThan(0);
    expect(drops.every(e => e.t === 'kill' && e.double)).toBe(true);
    expect(s.gear.weapon.stash[1]! - before).toBe(drops.length * 2);
  });

  it('Lure hæver mount chance', () => {
    const s = afterChain();
    mountTuning.chance = MOUNT_CHANCE;
    const base = mountChance(s);
    s.bounties.perks.lure = 10;
    expect(mountChance(s) - base).toBeCloseTo(0.0003);
    s.shop.tracker = 10;
    expect(mountChance(s)).toBeCloseTo(0.0008);
  });

  it('Fourth slot giver en plads mere', () => {
    const s = afterChain();
    expect(bountySlots(s)).toBe(3);
    expect(s.bounties.slots[3]).toBeNull();
    s.bounties.perks.slot = 1;
    tick(s, 0.05);
    expect(bountySlotOpen(s, 3)).toBe(true);
    expect(s.bounties.slots[3]!.marks).toBe(BOUNTY.marks[3]);
  });
});

describe('bounties: gem og offline', () => {
  it('tavlen, Marks og perks gemmes', () => {
    const s = afterChain();
    s.bounties.marks = 7; s.bounties.earned = 30; s.bounties.perks.boss = 2; s.bounties.swaps[1] = 0;
    const back = fromSave(JSON.stringify(toSave(s, 0)))!.state;
    expect(back.bounties).toEqual(s.bounties);
    expect(back.lifetime.levels).toBe(s.lifetime.levels);
  });

  it('et gammelt gem uden Bounties får en tom tavle, som åbner ved næste tick', () => {
    const s = opened();
    const file = toSave(s, 0);
    delete file.state.bounties;
    delete file.state.lifetime.levels;
    const back = fromSave(file)!.state;
    expect(back.bounties.slots.every(b => b === null)).toBe(true);
    expect(back.lifetime.levels).toBe(back.heroes[0]!.level - 1);
    const ev: GameEvent[] = [];
    tick(back, 0.05, ev);
    expect(ev.some(e => e.t === 'unlock' && e.feature === 'bounties')).toBe(true);
    expect(back.bounties.slots[0]).not.toBeNull();
  });

  it('en opgave, der ikke kan læses, bliver til en tom plads', () => {
    const s = afterChain();
    const file = JSON.parse(JSON.stringify(toSave(s, 0)));
    file.state.bounties.slots[0] = { kind: 'nonsense', need: 5 };
    file.state.bounties.slots[1] = { kind: 'mob', ref: 'dragon', need: 5, base: 0, marks: 6 };
    file.state.bounties.perks.boss = 999;
    // En perk, der ikke findes mere (Second wind), falder væk.
    file.state.bounties.perks.wind = 1;
    file.state.bounties.marks = 50; file.state.bounties.earned = 3;
    const back = fromSave(file)!.state;
    expect(back.bounties.slots[0]).toBeNull();
    expect(back.bounties.slots[1]).toBeNull();
    expect(back.bounties.slots[2]).not.toBeNull();
    expect(back.bounties.perks.boss).toBe(10);
    expect('wind' in back.bounties.perks).toBe(false);
    expect(back.bounties.earned).toBe(50);
  });

  it('opgaver tæller, mens man er væk, og rapporten siger, hvor mange der er klar', () => {
    const s = newGame(3);
    chestTuning.on = false; mountTuning.chance = 0;
    s.dungeon.record = unlockFloor('bounties');
    const r = offlineProgress(s, 1800);
    expect(r.unlocked).toContain('bounties');
    expect(r.bounties).toBe(1);
    // Kun én opgave pr. plads bliver klar, fordi den skal hentes, før den næste kommer.
    expect(s.bounties.claimed).toBe(0);
    expect(offlineProgress(s, 60).unlocked).not.toContain('bounties');
  });
});
