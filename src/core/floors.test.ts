import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  CHEST, DUNGEON, MOUNT_CHANCE, SAVE_VERSION, addPoint, advance, ascensionUnlocked, bountiesUnlocked, chestCap, chestTuning, chestsStored, chestsUnlocked, dungeonReach, dungeonRunner,
  dungeonStart, enterDungeon, equipAbility, floorAnchor, floorClear, floorDef, floorFromOld, floorInfo, floorRooms, fromSave, grantChest, heroRecruited, loadout, masteryUnlocked,
  mountTuning, newGame, roomKey, setFloorModel, shopUnlocked, slotsOf, startOpening, toSave, unlockFloor, type GameEvent, type GameState,
  setSoloModel, linkSets, setsLinked,
} from './index';

// Floor-modellen (Jacobs plan 25. nov. 2026, bygget ind i spillet 26. nov.): et Floor er en mini-dungeon på 10 kampe, og et forsøg er ét Floor.
// Floor-modellens ti kampe pr. Floor er ikke længere spillets (The Spire har enkelt-bosser siden 28. nov. 2026): testene her slukker enkelt-bosserne.
beforeEach(() => { setFloorModel(true); setSoloModel(false); mountTuning.chance = 0; chestTuning.on = false; });
afterEach(() => { setFloorModel(true); setSoloModel(true); mountTuning.chance = MOUNT_CHANCE; chestTuning.on = true; });

/** Spiller, til helten er ude af dungeonen igen. */
function play(s: GameState, ev: GameEvent[] = []): GameEvent[] {
  for (let t = 0; dungeonRunner(s) && t < 400; t += 0.05) advance(s, 0.05, 0.05, ev);
  return ev;
}
/** En helt, der er stærk nok til de første Floors. */
function strong(seed = 1): GameState {
  const s = newGame(seed), h = s.heroes[0]!;
  s.dungeon.seen = true;
  h.level = 14;
  for (let i = 0; i < 6; i++) addPoint(h, 'might');
  for (let i = 0; i < 6; i++) addPoint(h, 'vigor');
  s.gear.weapon.best = 3; s.gear.armor.best = 3;
  return s;
}

describe('Floor-modellen: stigen', () => {
  it('er tændt i spillet, og kontakten flytter de floors, der åbner noget, frem og tilbage', () => {
    expect(DUNGEON.floors.on).toBe(true);
    expect(unlockFloor('ascension')).toBe(6);
    expect(unlockFloor('hero')).toBe(12);
    setFloorModel(false);
    expect(DUNGEON.floors.on).toBe(false);
    expect(unlockFloor('ascension')).toBe(20);
    expect(unlockFloor('hero')).toBe(60);
    setFloorModel(true);
    expect(unlockFloor('ascension')).toBe(6);
  });

  it('et Floor har 10 rum, de to første 5, og det sidste rum er Guardianen', () => {
    expect([1, 2, 3, 20].map(floorRooms)).toEqual([5, 5, 10, 10]);
    expect(floorDef(roomKey(3, 9)).guard).toBe(false);
    expect(floorDef(roomKey(3, 10)).guard).toBe(true);
    expect(floorDef(roomKey(1, 5)).guard).toBe(true);
  });

  it('kurven går gennem ankerpunkterne og stiger hele vejen', () => {
    expect([1, 2, 4, 6, 8, 12, 14, 20].map(floorAnchor)).toEqual([2, 5, 10, 20, 30, 60, 70, 100]);
    expect(floorAnchor(5)).toBe(15);
    expect(floorAnchor(22)).toBe(110);
    for (let n = 2; n <= 24; n++) {
      const a = floorDef(roomKey(n - 1, floorRooms(n - 1))), b = floorDef(roomKey(n, floorRooms(n)));
      expect(b.hp * b.dmg).toBeGreaterThan(a.hp * a.dmg);
      // Rummene stiger frem mod Guardianen.
      expect(floorDef(roomKey(n, 2)).hp).toBeGreaterThan(floorDef(roomKey(n, 1)).hp);
    }
  });

  it('et Floor har ét tema: alle rum låner den samme mob', () => {
    for (const n of [3, 7, 12]) {
      const looks = new Set(Array.from({ length: floorRooms(n) - 1 }, (_, i) => floorDef(roomKey(n, i + 1)).look));
      expect(looks.size).toBe(1);
    }
  });

  it('temaerne går i hver zone fra ingen egenskab til den sværeste, så Forests første Floor ikke kræver et Shield', () => {
    const theme = (n: number) => floorInfo(n).theme.look;
    expect([1, 2, 3, 4, 5, 6].map(theme)).toEqual(['slime', 'wolf', 'boar', 'slime', 'wolf', 'boar']);
    expect([7, 8, 9].map(theme)).toEqual(['bear', 'treant', 'spider']);
    expect([10, 11, 12, 13].map(theme)).toEqual(['bat', 'golem', 'wraith', 'bat']);
    expect(floorInfo(7).theme).toMatchObject({ swift: false, regen: 0, armor: 0 });
    expect(floorInfo(7).guard.look).toBe('forest-boss');
  });

  it('Floor 20 er en lille udgave af The Warden: Armor og Regenerating i rummene, og en Guardian med Enrage', () => {
    const f = floorInfo(20);
    expect(f.theme).toMatchObject({ name: "Warden's Guard", look: 'golem', swift: false, enrage: false });
    expect(f.theme.armor).toBeGreaterThan(0);
    expect(f.theme.regen).toBeGreaterThan(0);
    expect(f.guard).toMatchObject({ name: "Warden's Shade", look: 'warden-1', enrage: true, guard: true });
    expect(f.guard.armor).toBeGreaterThan(0);
    // Floor'et er worldens sidste mærke, og Floor 21 følger zonens række igen.
    expect(f.unlock?.id).toBe('world');
    expect(floorInfo(21).guard.name).toBe('Guardian');
  });

  it('Next Floor kender rummene, belønningen og det, Floor\'et åbner', () => {
    expect(floorInfo(1)).toMatchObject({ rooms: 5, unlock: { id: 'shop' } });
    expect(floorInfo(3)).toMatchObject({ rooms: 10, reward: { chest: 1 }, unlock: undefined });
    expect(floorInfo(6).unlock?.id).toBe('ascension');
    expect(floorInfo(10).reward).toEqual({ chest: 1, shards: { echo: 2 } });
  });
});

describe('Floor-modellen: et forsøg', () => {
  it('åbningen ligger fast: helten på Lv 1 klarer de fire rum og falder til Floor 1\'s Guardian efter 20 til 30 sekunder', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = newGame(seed);
      expect(startOpening(s)).toBe(true);
      const ev: GameEvent[] = [];
      let t = 0;
      for (; dungeonRunner(s) && t < 200; t += 0.05) advance(s, 0.05, 0.05, ev);
      const end = ev.find(e => e.t === 'dungeonEnd');
      expect(end).toMatchObject({ room: 4, from: 1, record: false });
      expect(end).not.toHaveProperty('won');
      expect(s.dungeon.record).toBe(0);
      expect(s.dungeon.best).toBe(4);
      expect(t).toBeGreaterThan(20);
      expect(t).toBeLessThan(30);
    }
  });

  it('Floor 1 falder på Lv 3 med to points', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = newGame(seed), h = s.heroes[0]!;
      s.dungeon.seen = true;
      h.level = 3;
      addPoint(h, 'might'); addPoint(h, 'might');
      enterDungeon(s, h);
      play(s);
      expect(s.dungeon.record).toBe(1);
    }
  });

  it('slutter ved sejr: Floor\'et giver Gold og XP én gang, og helten går tilbage til sin mob', () => {
    const s = strong(), h = s.heroes[0]!;
    expect(dungeonStart(s)).toBe(1);
    enterDungeon(s, h);
    const ev = play(s);
    expect(ev.filter(e => e.t === 'room').length).toBe(4);
    const floor = ev.find(e => e.t === 'floor');
    expect(floor).toMatchObject({ floor: 1, first: true, guard: true });
    expect(floor && floor.t === 'floor' && floor.gold).toBeGreaterThan(0);
    expect(ev.find(e => e.t === 'dungeonEnd')).toMatchObject({ won: true, record: true, room: 5, reached: 1 });
    expect(ev.some(e => e.t === 'floorUnlock' && e.id === 'shop')).toBe(true);
    expect(s.dungeon.record).toBe(1);
    expect(h.fight.mode).toBe('farm');
    // Det næste forsøg starter på det næste Floor.
    expect(dungeonStart(s)).toBe(2);
    expect(s.lifetime.kills).toBe(0);
  });

  it('turen mellem to rum er kort og fast', () => {
    const s = strong(), h = s.heroes[0]!;
    s.shop.stride = 0;
    enterDungeon(s, h);
    expect(h.fight.timer).toBe(DUNGEON.floors.walk);
  });

  it('en belønnings-kiste lægges på lageret, også når det er fuldt', () => {
    const s = strong(), h = s.heroes[0]!;
    s.dungeon.record = 2;
    s.chests.stock = [chestCap(s), 0, 0, 0, 0];
    h.level = 16;
    s.gear.weapon.best = 4; s.gear.armor.best = 4;
    enterDungeon(s, h);
    play(s);
    expect(s.dungeon.record).toBe(3);
    expect(s.chests.stock[1]).toBe(1);
    expect(chestsStored(s)).toBe(chestCap(s) + 1);
  });

  it('den allerførste kiste kan være en belønning: den har startpakken med og åbner Chests', () => {
    const s = newGame(1), ev: GameEvent[] = [];
    expect(chestsUnlocked(s)).toBe(false);
    grantChest(s, 1, ev);
    expect(chestsUnlocked(s)).toBe(true);
    expect(s.chests.shards).toMatchObject(CHEST.start);
    expect(ev).toContainEqual({ t: 'unlock', feature: 'chests' });
    grantChest(s, 2, ev);
    expect(ev.filter(e => e.t === 'unlock')).toHaveLength(1);
  });

  it('READY kræver en margin på 20 %, og regnestykket følger Floor\'et', () => {
    expect(DUNGEON.floors.margin).toBe(0.2);
    const weak = newGame(1);
    weak.dungeon.seen = true;
    expect(floorClear(weak, weak.heroes[0]!).rooms).toBe(4);
    expect(dungeonReach(weak, weak.heroes[0]!)).toBe(0);
    const s = strong();
    const c = floorClear(s, s.heroes[0]!);
    expect(c.rooms).toBe(5);
    expect(c.left).toBeGreaterThan(DUNGEON.floors.margin);
    expect(dungeonReach(s, s.heroes[0]!)).toBe(1);
  });
});

describe('Floor-modellen: heltens opsæt til dungeonen', () => {
  /** En helt med Power Strike i zonerne og Second Wind i dungeonen. */
  function kitted(): GameState {
    const s = strong(), h = s.heroes[0]!;
    s.dungeon.record = unlockFloor('abilities');
    s.abilities.level.power = 3; s.abilities.level.wind = 2;
    h.abilities[0] = 'power';
    h.dungeonAbilities[0] = 'wind';
    return s;
  }

  it('helten har to opsæt: ét til zoner og bosser og ét til dungeonen', () => {
    const s = kitted(), h = s.heroes[0]!;
    expect(loadout(s, h)).toMatchObject({ power: 3, wind: 0 });
    expect(loadout(s, h, 'dungeon')).toMatchObject({ power: 0, wind: 2 });
    // I dungeonen gælder dungeon-opsættet af sig selv, og zonernes er urørt.
    enterDungeon(s, h);
    expect(loadout(s, h)).toMatchObject({ power: 0, wind: 2 });
    expect(h.abilities[0]).toBe('power');
  });

  it('Equip sætter i det opsæt, der er valgt, og regnestykket bag READY bruger dungeonens', () => {
    const s = kitted(), h = s.heroes[0]!;
    const withWind = floorClear(s, h, 4).left;
    expect(equipAbility(s, h, 0, 'power', 'dungeon')).toBe(true);
    expect(slotsOf(h, 'dungeon')[0]).toBe('power');
    expect(slotsOf(h, 'zones')[0]).toBe('power');
    expect(floorClear(s, h, 4).left).not.toBe(withWind);
    // Dungeon-opsættet er nu heltens eget: zonernes opsæt flytter ikke regnestykket.
    const now = floorClear(s, h, 4).left;
    expect(h.ownDungeonSet).toBe(true);
    expect(equipAbility(s, h, 0, 'wind')).toBe(true);
    expect(floorClear(s, h, 4).left).toBe(now);
  });

  it('dungeon-opsættet følger opsættet til zonerne, til det ændres for sig, og kan sættes til at følge igen', () => {
    const s = kitted(), h = s.heroes[0]!;
    linkSets(s, h);
    expect([setsLinked(h), slotsOf(h, 'dungeon')[0]]).toEqual([true, 'power']);
    // Et skift i zonernes opsæt gælder også i dungeonen.
    expect(equipAbility(s, h, 0, 'wind')).toBe(true);
    expect([slotsOf(h, 'zones')[0], slotsOf(h, 'dungeon')[0]]).toEqual(['wind', 'wind']);
    // Et skift i dungeon-opsættet gør det til heltens eget, og så står det, når zonernes ændres.
    expect(equipAbility(s, h, 0, 'power', 'dungeon')).toBe(true);
    expect(equipAbility(s, h, 0, null)).toBe(true);
    expect([setsLinked(h), slotsOf(h, 'zones')[0], slotsOf(h, 'dungeon')[0]]).toEqual([false, null, 'power']);
    expect(linkSets(s, h)).toBe(true);
    expect([setsLinked(h), slotsOf(h, 'dungeon')[0]]).toEqual([true, null]);
    // Det gemmes. I et gem uden feltet (fra før 28. nov. 2026) følger dungeon-opsættet zonernes igen, også hvis de to var kommet fra hinanden.
    equipAbility(s, h, 0, 'power');
    equipAbility(s, h, 0, 'wind', 'dungeon');
    const file = JSON.parse(JSON.stringify(toSave(s, 0)));
    const kept = fromSave(file)!.state.heroes[0]!;
    expect([kept.ownDungeonSet, kept.abilities[0], kept.dungeonAbilities[0]]).toEqual([true, 'power', 'wind']);
    delete file.state.heroes[0].ownDungeonSet;
    const old = fromSave(file)!.state.heroes[0]!;
    expect([old.ownDungeonSet, old.abilities[0], old.dungeonAbilities[0]]).toEqual([false, 'power', 'power']);
  });

  it('begge opsæt gemmes, og et gem fra før version 13 starter med en kopi af zonernes', () => {
    const s = kitted();
    const file = JSON.parse(JSON.stringify(toSave(s, 0)));
    const back = fromSave(file)!.state.heroes[0]!;
    expect([back.abilities[0], back.dungeonAbilities[0]]).toEqual(['power', 'wind']);
    file.v = 12;
    for (const h of file.state.heroes) delete h.dungeonAbilities;
    // Version 12 talte floors i den gamle model: rekorden sættes, så Abilities stadig er åbne bagefter.
    file.state.dungeon.record = 5;
    const old = fromSave(file)!.state.heroes[0]!;
    expect(old.dungeonAbilities[0]).toBe('power');
  });
});

describe('Floor-modellen: gemmets version 13', () => {
  const old = (v: number, edit: (st: Record<string, any>) => void) => {
    const file = JSON.parse(JSON.stringify(toSave(newGame(1), 0)));
    file.v = v;
    file.state.dungeon.seen = true;
    edit(file.state);
    return fromSave(file)!.state;
  };

  it('rekorden regnes om gennem ankerpunkterne, så intet lukker igen', () => {
    expect(SAVE_VERSION).toBe(15);
    expect([0, 1, 2, 4, 5, 9, 10, 19, 20, 30, 59, 60, 70, 99, 100, 106].map(floorFromOld)).toEqual([0, 0, 1, 1, 2, 3, 4, 5, 6, 8, 11, 12, 14, 19, 20, 21]);
    const s = old(12, st => { st.dungeon.record = 63; st.dungeon.last = 58; });
    expect(s.dungeon).toMatchObject({ record: 12, last: 11, best: 0 });
    expect([shopUnlocked(s), bountiesUnlocked(s), ascensionUnlocked(s), masteryUnlocked(s), heroRecruited(s)]).toEqual([true, true, true, true, true]);
    expect(s.heroes).toHaveLength(2);
    expect(dungeonStart(s)).toBe(13);
  });

  it('et gammelt gem får kisterne og Shards for de Floors, det har, men ikke Scrolls en gang til', () => {
    const s = old(12, st => {
      st.dungeon.record = 63;
      st.chests.gotBy = [4, 0, 0, 0, 0]; st.chests.stock = [2, 0, 0, 0, 0];
      st.abilities.scrolls = 41;
    });
    // Floor 3 og 10 gav en Rare kiste, og Floor 7 en Epic. De ligger på lageret oven i det, der var der.
    expect(s.chests.stock).toEqual([2, 2, 1, 0, 0]);
    expect(s.chests.gotBy).toEqual([4, 2, 1, 0, 0]);
    expect(s.chests.shards).toMatchObject({ scroll: 4, hero: 2, echo: 2, cxp: 0 });
    expect(s.abilities.scrolls).toBe(41);
  });

  it('belønnings-kister over lagerets loft overlever et gem', () => {
    const s = newGame(1);
    s.dungeon.seen = true; s.dungeon.record = 7;
    s.chests.gotBy[0] = 12;
    s.chests.stock = [chestCap(s), 1, 1, 0, 0];
    const back = fromSave(JSON.stringify(toSave(s, 0)))!.state;
    expect(back.chests.stock).toEqual([chestCap(s), 1, 1, 0, 0]);
  });

  it('et gem fra før dungeonen får den rekord, der svarer til det, det har åbnet, og springer åbningen over', () => {
    const first = (edit: (st: Record<string, any>) => void) => old(6, st => { delete st.dungeon; edit(st); });
    expect(first(() => {}).dungeon).toMatchObject({ record: 0, seen: true });
    expect(first(st => { st.lifetime.gold = 30; }).dungeon.record).toBe(unlockFloor('shop'));
    // Mastery lå på det gamle floor 10 dengang. Gemmet beholder den, og Ascension åbner ikke af den grund.
    const early = first(st => { st.lifetime.kills = 12; });
    expect(early.dungeon.record).toBe(unlockFloor('bounties'));
    expect([masteryUnlocked(early), ascensionUnlocked(early)]).toEqual([true, false]);
    const mid = first(st => { st.lifetime.kills = 500; st.lifetime.maxLevel = 16; });
    expect(mid.dungeon.record).toBe(unlockFloor('ascension'));
    expect([shopUnlocked(mid), bountiesUnlocked(mid), masteryUnlocked(mid), ascensionUnlocked(mid), heroRecruited(mid)]).toEqual([true, true, true, true, false]);
    const late = first(st => { st.lifetime.kills = 9000; st.bounties.claimed = 60; });
    expect(late.dungeon.record).toBe(unlockFloor('hero'));
    expect(late.heroes).toHaveLength(2);
    expect(startOpening(late)).toBe(false);
  });
});
