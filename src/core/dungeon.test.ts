import { afterEach, describe, expect, it } from 'vitest';
import {
  CHEST_CHANCE, DUNGEON, DUNGEON_UNLOCKS, Decimal, HERO_NAMES, MOBS, MOUNT_CHANCE, SAVE_VERSION,
  addItems, advance, ascensionUnlocked, bountiesStarted, bountiesUnlocked, buyShop, canAscend, canEnterDungeon, challenge, chestTuning, dungeonReach, dungeonReady,
  dungeonRunner, dungeonStart, endOpening, enterDungeon, floorDef, floorPower, fromSave, heroRecruited, heroStats, isGuardFloor, leaveDungeon, masteryUnlocked,
  levelCap, mobDef, mountTuning, newGame, nextUnlock, offlineProgress, setTarget, shopUnlocked, startOpening, tick, toSave, unlockFloor, walkHeal,
  type GameEvent, type GameState, type Hero, type ShopId, syncAbilities, SCROLLS, abilitiesUnlocked, loadout,
} from './index';

afterEach(() => { chestTuning.chance = CHEST_CHANCE; mountTuning.chance = MOUNT_CHANCE; });

/** Kører, til helten er ude af dungeonen igen (eller tiden er gået). */
function runAttempt(s: GameState, h: Hero, ev: GameEvent[] = [], seconds = 600): GameEvent[] {
  for (let t = 0; t < seconds && h.fight.mode === 'dungeon'; t += 0.05) tick(s, 0.05, ev);
  return ev;
}
/** Køber en upgrade i shoppen helt op. */
function max(s: GameState, id: ShopId): void {
  s.dungeon.record = Math.max(s.dungeon.record, unlockFloor('shop'));
  s.gold = new Decimal(1e12);
  while (buyShop(s, id)) { /* til loftet */ }
  s.dungeon.record = 0;
  s.gold = new Decimal(0);
}
/** En helt, der er stærk nok til at nå langt. */
function strong(s: GameState, level = 40): Hero {
  const h = s.heroes[0]!;
  h.level = level;
  // Nok ascensions til, at heltens loft ligger over dens level, så den stadig kan få XP.
  while (levelCap(h.ascensions) <= level) h.ascensions++;
  addItems(s, 'weapon', 4); addItems(s, 'armor', 4); addItems(s, 'amulet', 3);
  return h;
}

describe('dungeon: floors', () => {
  it('bliver stærkere for hvert floor, og afstanden vokser med dybden', () => {
    for (let f = 1; f < 150; f++) expect(floorPower(f + 1)).toBeGreaterThan(floorPower(f));
    expect(floorPower(2) - floorPower(1)).toBeLessThan(floorPower(100) - floorPower(99));
    // Floor 1 er lidt stærkere end Wolf, og World 1's stærkeste mob ligger et sted i 70'erne.
    expect(floorPower(1)).toBeGreaterThan(mobDef('wolf').power);
    expect(floorPower(70)).toBeLessThan(mobDef('wraith').power);
    expect(floorPower(80)).toBeGreaterThan(mobDef('wraith').power);
  });

  it('låner figurer og egenskaber fra zonerne, så de mødes dér først', () => {
    expect(floorDef(1)).toMatchObject({ look: 'slime', zone: 'meadow', guard: false, swift: false, regen: 0, armor: 0 });
    expect(floorDef(3).armor).toBeGreaterThan(0);
    expect(floorDef(21)).toMatchObject({ look: 'spider', zone: 'forest', swift: true });
    expect(floorDef(41)).toMatchObject({ look: 'bat', zone: 'caves', swift: true });
    expect(floorDef(140).zone).toBe('caves');
    // Ingen Swift eller Regenerating i de floors, der hører til Meadow.
    for (let f = 1; f <= DUNGEON.band; f++) expect(floorDef(f).swift || floorDef(f).regen > 0).toBe(false);
  });

  it('hvert 10. floor er en vogter: mere liv end naboerne, men samme slag som sit eget floor', () => {
    expect(isGuardFloor(10)).toBe(true);
    expect(isGuardFloor(11)).toBe(false);
    const g = floorDef(10), before = floorDef(9), after = floorDef(11);
    expect(g).toMatchObject({ guard: true, name: 'Guardian', look: 'meadow-boss' });
    expect(g.hp).toBeGreaterThan(after.hp * 1.2);
    expect(g.dmg).toBeGreaterThan(before.dmg);
    expect(g.dmg).toBeLessThan(after.dmg);
    // Meget mildere end zonens boss, som har ti gange så meget liv som en mob.
    expect(g.hp).toBeLessThan(after.hp * 3);
  });
});

describe('dungeon: åbningen', () => {
  it('en helt på Lv 1 vinder altid floor 1 og dør altid på floor 2', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = newGame(seed), h = s.heroes[0]!;
      expect(startOpening(s)).toBe(true);
      expect(h.fight).toMatchObject({ mode: 'dungeon', floor: 1 });
      const ev = runAttempt(s, h);
      expect(s.dungeon.record, `seed ${seed}`).toBe(1);
      expect(ev.filter(e => e.t === 'floor')).toEqual([expect.objectContaining({ floor: 1, first: true })]);
      expect(ev.find(e => e.t === 'dungeonEnd')).toMatchObject({ reached: 1, from: 1, record: true });
      // Helten har ikke fået et level, så udfaldet er det samme, hvis åbningen starter forfra.
      expect(h.level).toBe(1);
      expect(h.fight).toMatchObject({ mode: 'farm', phase: 'dead', floor: 0 });
    }
  });

  it('når beskeden er set, lander helten på sin mob med fuldt liv, og åbningen kommer ikke igen', () => {
    const s = newGame(3), h = s.heroes[0]!;
    startOpening(s);
    runAttempt(s, h);
    expect(s.dungeon.seen).toBe(false);
    endOpening(s);
    expect(s.dungeon.seen).toBe(true);
    expect(h.fight).toMatchObject({ mode: 'farm', phase: 'walk' });
    expect(startOpening(s)).toBe(false);
    const ev: GameEvent[] = [];
    advance(s, 30, undefined, ev);
    expect(ev.some(e => e.t === 'kill' && e.mob === MOBS[0]!.id)).toBe(true);
    // Det gemmes, at åbningen er set.
    expect(fromSave(JSON.stringify(toSave(s, 0)))!.state.dungeon).toMatchObject({ seen: true, record: 1 });
  });

  it('det første gensyn kommer hurtigt: på Lv 3 klarer helten floor 2', () => {
    const s = newGame(1), h = s.heroes[0]!;
    h.level = 3;
    enterDungeon(s, h);
    runAttempt(s, h);
    expect(s.dungeon.record).toBeGreaterThanOrEqual(2);
    expect(shopUnlocked(s)).toBe(true);
  });
});

describe('dungeon: et forsøg', () => {
  it('starter efter den seneste vogter med fuldt liv, og kun én helt ad gangen', () => {
    const s = newGame(2), h = strong(s);
    expect(dungeonStart(s)).toBe(1);
    s.dungeon.record = 9;
    expect(dungeonStart(s)).toBe(1);
    s.dungeon.record = 10;
    expect(dungeonStart(s)).toBe(11);
    s.dungeon.record = 37;
    expect(dungeonStart(s)).toBe(31);
    tick(s, 0.05);
    h.fight.hp = 1;
    expect(enterDungeon(s, h)).toBe(true);
    expect(h.fight).toMatchObject({ mode: 'dungeon', floor: 31, phase: 'walk' });
    expect(h.fight.hp).toBe(heroStats(s, h).maxHp);
    expect(dungeonRunner(s)).toBe(h);
    expect(s.dungeon.attempts).toBe(1);
    expect(enterDungeon(s, h)).toBe(false);
    // Imens kan helten ikke sendes andre steder hen, udfordre en boss eller ascende.
    expect(setTarget(s, h, 'wolf')).toBe(false);
    s.kills.wolf = 1e4; s.kills.boar = 1e4;
    expect(challenge(s, h, 'meadow-boss')).toBe(false);
    h.ascXp = 1e9;
    expect(canAscend(h)).toBe(false);
  });

  it('helten heler ikke mellem floors, og en vogter, der falder, heler den helt', () => {
    const s = newGame(4), h = strong(s, 20);
    max(s, 'rest');
    expect(walkHeal(s)).toBeGreaterThan(0.2);
    enterDungeon(s, h);
    // Helten er såret fra start, så en heling ville kunne ses.
    h.fight.hp = heroStats(s, h).maxHp / 2;
    // Livet falder kun: på turen mellem to floors kommer intet tilbage, heller ikke med Rest fyldt op.
    let low = h.fight.hp, healed = 0;
    const ev: GameEvent[] = [];
    while (h.fight.mode === 'dungeon' && s.dungeon.record < 9) {
      tick(s, 0.05, ev);
      if (h.fight.mode !== 'dungeon') break;
      healed = Math.max(healed, h.fight.hp - low);
      low = Math.min(low, h.fight.hp);
    }
    expect(s.dungeon.record).toBe(9);
    expect(healed).toBe(0);
    expect(low).toBeLessThanOrEqual(heroStats(s, h).maxHp / 2);
    // Vogteren på floor 10 falder, og helten står med fuldt liv til den næste blok.
    while (h.fight.mode === 'dungeon' && s.dungeon.record < 10) tick(s, 0.05, ev);
    expect(s.dungeon.record).toBe(10);
    expect(h.fight.hp).toBe(heroStats(s, h).maxHp);
    // Derfor er et nyt forsøg fra checkpointet ikke bedre end at fortsætte: skønnet er det samme fra floor 1 og fra floor 11.
    leaveDungeon(s, h);
    const fresh = newGame(4), other = strong(fresh, 20);
    max(fresh, 'rest');
    other.level = h.level; other.xp = h.xp;
    // Samme rekord og dermed samme abilities som helten i forsøget (Power Strike fra floor 5).
    fresh.dungeon.record = s.dungeon.record;
    syncAbilities(fresh);
    expect(loadout(fresh, other)).toEqual(loadout(s, h));
    expect(dungeonReach(fresh, other, 1)).toBe(dungeonReach(s, h, 11));
  });

  it('et floor giver kun Gold og XP første gang, og det er ikke et kill', () => {
    const s = newGame(5), h = strong(s);
    chestTuning.chance = 0; mountTuning.chance = 0;
    tick(s, 0.05);
    const kills = s.lifetime.kills, drops = s.lifetime.drops, xp0 = h.ascXp;
    enterDungeon(s, h);
    const ev = runAttempt(s, h);
    const floors = ev.filter(e => e.t === 'floor');
    expect(floors.length).toBeGreaterThan(10);
    expect(floors.every(e => e.t === 'floor' && e.first && e.gold > 0 && e.xp > 0)).toBe(true);
    expect(s.dungeon.record).toBe(floors.length);
    expect(s.dungeon.last).toBe(floors.length);
    // Ingen kills, ingen drops og ingen tællere til bosskrav, mastery eller Bounties.
    expect(s.lifetime.kills).toBe(kills);
    expect(s.lifetime.drops).toBe(drops);
    expect(ev.some(e => e.t === 'kill')).toBe(false);
    expect(Object.values(s.mastery.kills).reduce((a, b) => a + b, 0)).toBe(kills);
    expect(h.ascXp).toBeGreaterThan(xp0);
    // Helten dør, står over som efter enhver død og går så tilbage til sin mob.
    expect(h.fight).toMatchObject({ mode: 'farm', phase: 'dead' });
    advance(s, 20, undefined, ev);
    expect(h.fight.mode).toBe('farm');
    expect(ev.at(-1)?.t).not.toBe('floor');

    // Et forsøg mere fra samme sted klarer de samme floors igen, men de giver intet.
    const gold = s.gold.toNumber(), record = s.dungeon.record, xp1 = h.ascXp;
    advance(s, 60);
    h.fight.phase = 'walk'; h.fight.enemy = null;
    const goldBefore = s.gold.toNumber();
    expect(enterDungeon(s, h)).toBe(true);
    const again = runAttempt(s, h).filter(e => e.t === 'floor');
    const repeats = again.filter(e => e.t === 'floor' && !e.first);
    expect(repeats.length).toBeGreaterThan(0);
    expect(repeats.every(e => e.t === 'floor' && e.gold === 0 && e.xp === 0 && e.scrolls === 0)).toBe(true);
    expect(s.dungeon.record).toBeGreaterThanOrEqual(record);
    expect(gold).toBeLessThanOrEqual(goldBefore);
    expect(xp1).toBeLessThanOrEqual(h.ascXp);
  });

  it('en vogter giver Scrolls første gang, den falder', () => {
    const s = newGame(6), h = strong(s);
    enterDungeon(s, h);
    const ev = runAttempt(s, h);
    const guards = ev.filter(e => e.t === 'floor' && e.guard);
    expect(guards.length).toBeGreaterThan(0);
    expect(guards[0]).toMatchObject({ floor: 10, first: true, scrolls: Math.round(10 / SCROLLS.guardPer) });
    expect(s.abilities.from.guard).toBe(guards.reduce((n, e) => n + (e.t === 'floor' ? e.scrolls : 0), 0));
    expect(s.abilities.scrolls).toBe(s.abilities.from.guard);
    // Vogterne giver ikke længere Marks.
    expect(s.bounties.marks).toBe(0);
  });

  it('helten kan trække sig, og rekorden står', () => {
    const s = newGame(7), h = strong(s);
    enterDungeon(s, h);
    const ev: GameEvent[] = [];
    while (s.dungeon.record < 3) tick(s, 0.05, ev);
    expect(leaveDungeon(s, h, ev)).toBe(true);
    expect(h.fight).toMatchObject({ mode: 'farm', phase: 'walk', floor: 0 });
    expect(ev.at(-1)).toMatchObject({ t: 'dungeonEnd', left: true, reached: s.dungeon.record });
    expect(s.dungeon.record).toBeGreaterThanOrEqual(3);
    expect(leaveDungeon(s, h)).toBe(false);
    expect(canEnterDungeon(s, h)).toBe(true);
  });

  it('skønnet for, hvor langt helten når, passer nogenlunde med kampen og driver mærket i menuen', () => {
    const s = newGame(8), h = strong(s, 30);
    const guess = dungeonReach(s, h);
    expect(guess).toBeGreaterThan(10);
    expect(dungeonReady(s)).toBe(true);
    enterDungeon(s, h);
    runAttempt(s, h);
    expect(Math.abs(s.dungeon.record - guess)).toBeLessThanOrEqual(4);
    // Rekorden er sat så højt, at helten ikke kan slå den.
    s.dungeon.record = guess + 50;
    advance(s, 30);
    h.fight.phase = 'walk'; h.fight.enemy = null;
    expect(dungeonReady(s)).toBe(false);
  });
});

describe('dungeon: floors åbner systemerne', () => {
  it('mærkerne ligger fast, og mounts er ikke iblandt', () => {
    expect(DUNGEON_UNLOCKS.map(u => [u.floor, u.id])).toEqual([[2, 'shop'], [5, 'abilities'], [10, 'bounties'], [20, 'ascension'], [30, 'mastery'], [60, 'hero'], [70, 'mining'], [100, 'world']]);
    expect(DUNGEON_UNLOCKS.every((u, i, a) => !i || u.floor > a[i - 1]!.floor)).toBe(true);
    const s = newGame();
    expect(nextUnlock(s)).toMatchObject({ floor: 2 });
    s.dungeon.record = 20;
    expect(nextUnlock(s)).toMatchObject({ floor: 30, id: 'mastery' });
    s.dungeon.record = 30;
    expect(nextUnlock(s)).toMatchObject({ floor: 60, id: 'hero' });
    s.dungeon.record = 100;
    expect(nextUnlock(s)).toBeUndefined();
  });

  it('et nyt spil har intet åbent, og hvert floor åbner sit system, når det klares', () => {
    const fresh = newGame(9);
    expect([shopUnlocked(fresh), bountiesUnlocked(fresh), masteryUnlocked(fresh), ascensionUnlocked(fresh), heroRecruited(fresh)]).toEqual([false, false, false, false, false]);
    const s = newGame(9), h = strong(s);
    enterDungeon(s, h);
    const ev = runAttempt(s, h);
    expect(s.dungeon.record).toBeGreaterThanOrEqual(20);
    expect([shopUnlocked(s), bountiesUnlocked(s), ascensionUnlocked(s)]).toEqual([true, true, true]);
    const marks = ev.filter(e => e.t === 'floorUnlock').map(e => (e.t === 'floorUnlock' ? e.id : ''));
    expect(marks.slice(0, 4)).toEqual(['shop', 'abilities', 'bounties', 'ascension']);
    expect(abilitiesUnlocked(s)).toBe(true);
    // Hvert system melder sig én gang. Tavlen melder selv, når dens første opgave hænger på den.
    for (const f of ['shop', 'abilities', 'ascension', 'bounties']) expect(ev.filter(e => e.t === 'unlock' && e.feature === f), f).toHaveLength(1);
    // Mastery ligger på floor 30 og åbner først dér. Når den er åbnet, bliver den ved med at være det.
    const deep = s.dungeon.record >= unlockFloor('mastery');
    expect(masteryUnlocked(s)).toBe(deep);
    expect(ev.filter(e => e.t === 'unlock' && e.feature === 'mastery')).toHaveLength(deep ? 1 : 0);
    s.dungeon.record = unlockFloor('mastery') - 1; s.mastery.open = false;
    expect(masteryUnlocked(s)).toBe(false);
    s.mastery.open = true;
    expect(masteryUnlocked(s)).toBe(true);
    expect(bountiesStarted(s)).toBe(true);
    // Rækkefølgen følger floors.
    const order = ev.filter(e => e.t === 'unlock').map(e => (e.t === 'unlock' ? e.feature : ''));
    expect(order.filter(f => f !== 'mastery')).toEqual(['shop', 'abilities', 'bounties', 'ascension']);
  });

  it('Ascensions floor kan nås uden ascension, lige omkring det level, hvor det første ascension level er optjent', () => {
    const s = newGame(10), h = s.heroes[0]!;
    h.level = 13;
    addItems(s, 'weapon', 2); addItems(s, 'armor', 2);
    for (const id of ['might', 'vigor'] as const) h.build.points[id] = 6;
    s.dungeon.record = 10;
    expect(dungeonReach(s, h)).toBeGreaterThanOrEqual(unlockFloor('ascension'));
  });

  it('Hero 2 slutter sig til, når dens floor falder', () => {
    const s = newGame(11), h = strong(s, 60);
    h.ascensions = 14;
    addItems(s, 'weapon', 6); addItems(s, 'armor', 6); addItems(s, 'shield', 4);
    s.dungeon.record = 50;
    enterDungeon(s, h);
    const ev = runAttempt(s, h);
    expect(s.dungeon.record).toBeGreaterThanOrEqual(unlockFloor('hero'));
    expect(heroRecruited(s)).toBe(true);
    expect(ev.filter(e => e.t === 'recruit')).toEqual([{ t: 'recruit', hero: 'hero-2' }]);
    // Helten er der med det samme: level 1 på worldens første mob, med sin egen ascension og sine egne points.
    expect(s.heroes.map(x => x.name)).toEqual(HERO_NAMES.slice(0, 2));
    expect(s.heroes[1]).toMatchObject({ id: 'hero-2', ascensions: 0, target: MOBS[0]!.id, mount: null });
    // Den gemmes, og et gem med rekorden, men kun én helt, får den ved indlæsning.
    expect(fromSave(JSON.stringify(toSave(s, 0)))!.state.heroes.length).toBe(2);
    const file = JSON.parse(JSON.stringify(toSave(s, 0)));
    file.state.heroes.length = 1;
    expect(fromSave(file)!.state.heroes.map(x => x.name)).toEqual(HERO_NAMES.slice(0, 2));
  });
});

describe('dungeon: gem og offline', () => {
  it('rekorden gemmes, men forsøget gør ikke', () => {
    const s = newGame(12), h = strong(s);
    enterDungeon(s, h);
    while (s.dungeon.record < 4) tick(s, 0.05);
    const back = fromSave(JSON.stringify(toSave(s, 0)))!.state;
    expect(back.dungeon).toMatchObject({ record: s.dungeon.record, attempts: 1 });
    expect(back.heroes[0]!.fight).toMatchObject({ mode: 'farm', floor: 0 });
    expect(toSave(s, 0).v).toBe(SAVE_VERSION);
  });

  it('et gem fra før dungeonen får den rekord, der svarer til det, det har åbnet, og springer åbningen over', () => {
    const old = (edit: (st: Record<string, any>) => void) => {
      const file = JSON.parse(JSON.stringify(toSave(newGame(1), 0)));
      file.v = 6;
      delete file.state.dungeon;
      edit(file.state);
      return fromSave(file)!.state;
    };
    expect(old(() => {}).dungeon).toMatchObject({ record: 0, seen: true });
    expect(old(st => { st.lifetime.gold = 30; }).dungeon.record).toBe(unlockFloor('shop'));
    // Mastery lå på floor 10 dengang. Gemmet beholder den, selv om den nu ligger på floor 30, og Ascension åbner ikke af den grund.
    const early = old(st => { st.lifetime.kills = 12; });
    expect(early.dungeon.record).toBe(10);
    expect([masteryUnlocked(early), ascensionUnlocked(early)]).toEqual([true, false]);
    const mid = old(st => { st.lifetime.kills = 500; st.lifetime.maxLevel = 16; });
    expect(mid.dungeon.record).toBe(unlockFloor('ascension'));
    expect([shopUnlocked(mid), bountiesUnlocked(mid), masteryUnlocked(mid), ascensionUnlocked(mid), heroRecruited(mid)]).toEqual([true, true, true, true, false]);
    const late = old(st => { st.lifetime.kills = 9000; st.bounties.claimed = 60; });
    expect(late.dungeon.record).toBe(unlockFloor('hero'));
    expect(late.heroes).toHaveLength(2);
    expect(startOpening(late)).toBe(false);
  });

  it('et forsøg, der er i gang, spilles færdigt, mens man er væk, og rapporten viser rekorden', () => {
    const s = newGame(13), h = strong(s);
    enterDungeon(s, h);
    const r = offlineProgress(s, 600);
    expect(r.record.from).toBe(0);
    expect(r.record.to).toBe(s.dungeon.record);
    expect(r.record.to).toBeGreaterThan(10);
    // (Ascension er allerede åben her, fordi testens helt har ascendet.)
    expect(r.unlocked).toEqual(expect.arrayContaining(['shop', 'mastery', 'bounties']));
    expect(h.fight.mode).toBe('farm');
    // Uden et forsøg i gang sker der intet i dungeonen.
    const again = offlineProgress(s, 600);
    expect(again.record.to).toBe(again.record.from);
    expect(s.dungeon.attempts).toBe(1);
  });
});
