// Core Loop 2.0 (Jacobs plan med Gemini 30. nov. 2026, revideret 1. dec., se LOOP2 i data.ts): kontakten. Spillet har den slukket, til tallene er målt og godkendt.
// Med den tændt er The Spire væk som mode, Bounties ligger på hylden, og systemerne åbnes af zonerne, intro-dungeonen og minen:
//   Shop efter de første kills · Dungeons, når Boar er åben (Mossy Burrow) · Abilities og Mining ved den første sejr i Mossy Burrow
//   Ascension, når Meadow Brute falder · Hero 2, når den første Mine Boss falder · Mastery ved det første trofæ · Chests ved den første kiste.
// Hvert system spørger selv på LOOP2.on (shopUnlocked, abilitiesUnlocked, ascensionUnlocked, masteryUnlocked, bountiesUnlocked, heroRecruited).
// Kontakten lægger også Core Loop 2.0's kurve oven i spillets tal: zonernes og bossernes power, den flade Gold-kurve, shoppens trin og priser og bossernes Scrolls.
// Når Core Loop 2.0 bliver spillets egen model, skrives de tal ind i data.ts, og omregningen her falder væk.
import { ASCENSION, BOSSES, BURROW, CHARM, CHEST, CURVE, LOOP2, RARE, RELICS, SCROLLS, SHOP, ZDUNGEONS, ZONES, resetZd, type ShopDef, type ZdDef } from './data';

type Foe = { power: number; hp: number; dmg: number; armor: number; xp?: number; gold?: number };
/** Spillets egne tal, mens Core Loop 2.0's kurve ligger oven i dem. */
let kept: {
  foes: [Foe, Foe][]; goldGrowth: number; golden: number; scrolls: number[];
  shop: Pick<ShopDef, 'growth' | 'late' | 'step' | 'cost' | 'max' | 'desc' | 'ease' | 'soft'>[]; zd: [ZdDef, [number, number], number][];
  asc: { xp: number; cap: number; capNext: number }; chest: { gold: number; goldShard: number };
} | null = null;

/** Flytter en fjende et antal trin i power: liv, skade, Armor og XP følger fjendernes kurve. */
function shift(e: Foe, d: number): void {
  if (!d) return;
  e.power += d;
  e.hp *= CURVE.hpGrowth ** d;
  e.dmg *= CURVE.dmgGrowth ** d;
  e.armor *= CURVE.hpGrowth ** d;
  if (e.xp !== undefined) e.xp *= CURVE.xpGrowth ** d;
}

/** Lægger Core Loop 2.0's kurve oven i spillets tal (LOOP2.mobs, boss, zd, asc og gold) og husker spillets egne. */
function applyCurve(): void {
  if (kept) restoreCurve();
  const mobs = ZONES.flatMap(z => z.mobs).map((m, i) => ({ m: m as Foe, d: (LOOP2.mobs[i] ?? m.power) - m.power }));
  // En boss følger zonens sidste mob, så den holder sin afstand til den, og får sit eget tillæg oveni.
  const last = (zone: string): number => { const z = ZONES.find(x => x.id === zone)!, m = z.mobs[z.mobs.length - 1]!; return mobs.find(x => x.m === (m as Foe))!.d; };
  const bosses = BOSSES.map((b, i) => ({ m: b as Foe, d: last(b.zone) + (LOOP2.boss[i] ?? 0) }));
  kept = {
    foes: [...mobs, ...bosses].map(x => [x.m, { ...x.m }]),
    goldGrowth: CURVE.goldGrowth, golden: RARE.golden.gold, scrolls: [...SCROLLS.boss],
    shop: SHOP.map(d => ({ growth: d.growth, late: d.late, step: d.step, cost: d.cost, max: d.max, desc: d.desc, ease: d.ease, soft: d.soft })),
    zd: ZDUNGEONS.map(d => [d, [...d.rooms] as [number, number], d.boss]),
    asc: { xp: ASCENSION.xp, cap: ASCENSION.cap, capNext: ASCENSION.capNext },
    chest: { gold: CHEST.gold, goldShard: CHEST.goldShard },
  };
  Object.assign(ASCENSION, LOOP2.asc);
  Object.assign(CHEST, { gold: LOOP2.gold.chest, goldShard: LOOP2.gold.chestShard });
  for (const x of [...mobs, ...bosses]) shift(x.m, x.d);
  // Gold: en fladere kurve, så Gold er knapt hele vejen. Alt, der regnes i kills' værd (kister og Dungeons), følger med.
  CURVE.goldGrowth = LOOP2.gold.growth;
  for (const x of mobs) x.m.gold = CURVE.gold * Math.pow(CURVE.goldGrowth, x.m.power);
  RARE.golden.gold = LOOP2.gold.golden;
  SCROLLS.boss = [...LOOP2.scrolls.boss];
  // Shoppen: de upgrades, spillet har i forvejen, får Core Loop 2.0's trin, lofter og priser (LOOP2.shop).
  for (const d of SHOP as ShopDef[]) {
    const o = LOOP2.shop[d.id];
    if (o) Object.assign(d, o);
  }
  for (const d of ZDUNGEONS) {
    const p = LOOP2.zd[d.id];
    if (p) { d.rooms = [p[0], p[1]]; d.boss = p[2]; }
  }
}
function restoreCurve(): void {
  if (!kept) return;
  for (const [m, was] of kept.foes) Object.assign(m, was);
  CURVE.goldGrowth = kept.goldGrowth;
  RARE.golden.gold = kept.golden;
  SCROLLS.boss = kept.scrolls;
  (SHOP as ShopDef[]).forEach((d, i) => Object.assign(d, kept!.shop[i]!));
  Object.assign(ASCENSION, kept.asc);
  Object.assign(CHEST, kept.chest);
  for (const [d, rooms, boss] of kept.zd) { d.rooms = rooms; d.boss = boss; }
  kept = null;
}

/** Tænder eller slukker Core Loop 2.0. Intro-dungeonen og dens Relic står kun på listerne, mens den er tændt. Kaldes før et spil oprettes. */
export function setLoop2(on: boolean): void {
  LOOP2.on = on;
  const hasBurrow = ZDUNGEONS.includes(BURROW), hasCharm = RELICS.includes(CHARM);
  // Kurven lægges på, mens listerne er spillets egne, og tages af, før de bliver det igen.
  if (!on) restoreCurve();
  if (on && hasBurrow) ZDUNGEONS.splice(ZDUNGEONS.indexOf(BURROW), 1);
  if (on) applyCurve();
  if (on) ZDUNGEONS.unshift(BURROW);
  if (!on && hasBurrow) ZDUNGEONS.splice(ZDUNGEONS.indexOf(BURROW), 1);
  if (on && !hasCharm) RELICS.unshift(CHARM);
  if (!on && hasCharm) RELICS.splice(RELICS.indexOf(CHARM), 1);
  resetZd();
}
