// Wikiens indhold. Hver artikel er data: en titel, en linje til listen og en krop af blokke.
//
// Sådan holdes den ved lige:
//  - En ny mekanik er en ny artikel i ARTICLES (og evt. en ny gruppe i GROUPS).
//  - Tal skrives aldrig ind i teksten. De læses fra kernen (data.ts og hjælperne), så wikien følger med, når noget tunes.
//  - `open` afgør, hvornår artiklen viser sig. Nye mekanikker kommer løbende i spillet, så wikien røber ikke noget,
//    spilleren ikke har mødt: en artikel uden `open` er der fra start, og resten tælles kun som "N more pages".
//  - Inde i en artikel kan enkelte linjer også vente (se `when` herunder), fx Swift, til Forest er åben.
//  - Teksten er engelsk som resten af spillet. **fed** skrives med to stjerner.
import {
  ABILITIES, ABILITY, SCROLLS, abilitiesUnlocked, abilityLevel, shopShown, type AbilityId,
  KEYSTONES, RELICS, ZD, ZDUNGEONS, bossDef, keystoneSlot, zdAnyOpen, zdOpen, zoneDef,
  ASCENSION, BASE_DROP_CHANCE, BOSSES, BOUNTY, BREAKPOINTS, CHEST, CRIT, CURVE, DAMAGE_SPREAD, DUNGEON, DUNGEON_UNLOCKS, ENRAGE, GEAR_CURVE, HERO_BASE, LEVEL_BONUS, MASTERY, MAX_TIER,
  MIN_HIT, MOBS, MOUNTS, PERKS, RARE, SHOP, SKILLS, STAR, STAR_MAX, SWIFT, TIER_NAMES, WALK_TIME, XP_RULE,
  ascensionPowerAt, ascensionUnlocked, levelCap, bountiesUnlocked, chestCap, chestEvery, chestXpNeed, chestsUnlocked, rarityOdds, RARITIES, SHARDS, dungeonStart, floorInfo, homeMob, masteryUnlocked, mobDef, nextUnlock, unlockFloor,
  masteryVisible, mergeCost, mountChance, mountEffect, mountLevel, mountsUnlocked, offlineCap, openSlots, perkOpen, rareChance, rareUnlocked, respawnTime, shopEffect,
  shopSectionOpen, shopUnlocked, skillOpen, slotOpen, swapsPerBounty, walkHeal, xpBoostAt, zoneOpen, mobBefore, openZones, fmt,
  type EnemyStats, type GameState, type PerkDef, type ShardId, type ShopDef, type SkillDef,
} from '../../core/index';
import type { IconName } from '../Icon.svelte';
import { ABILITY_DESC, abilitySource, abilityText, keystoneText, masteryBonusText, relicText, shardSource, slotDef } from '../labels';
import type { Screen } from '../screens';

/** En blok i en artikel: et afsnit, en lille tabel (med valgfri overskrift) eller en punktliste. */
export type Block =
  | { p: string }
  | { rows: [string, string][]; head?: string }
  | { list: string[] };

export interface Article {
  id: string;
  title: string;
  group: string;
  icon: IconName;
  /** Én linje under titlen i listen. */
  blurb: string;
  /** Artiklen viser sig, når dette er sandt. Uden den er artiklen der fra start. */
  open?: (g: GameState) => boolean;
  /** Skærmen, artiklen handler om. Giver et link nederst ("Open Gear ›"). */
  screen?: Screen;
  /** Andre artikler, der hører til ("See also"). Dem, der ikke er åbne endnu, vises ikke. */
  see?: string[];
  body: (g: GameState) => Block[];
}

/** Grupperne i den rækkefølge, de vises. */
export const GROUPS = ['Basics', 'Combat', 'Heroes', 'Loot', 'Systems', 'The game'] as const;

// ---------- små hjælpere ----------
/** En andel som procent: 0.05 → "5%", 0.005 → "0.5%". */
const pct = (v: number): string => `${Math.round(v * 1000) / 10}%`;
const times = (v: number): string => `×${v.toFixed(2)}`;
/** Et helt tal skrevet ud med tusindtalsskilletegn. `fmt()` forkorter fra 10.000, og i en regel skal tallet stå helt. */
const whole = (v: number): string => Math.round(v).toLocaleString('en-US');
/** Kun de blokke, der gælder nu. `false` springes over, så en linje kan vente på sin mekanik. */
const only = <T>(...xs: (T | false | null | undefined)[]): T[] => xs.filter((x): x is T => !!x);
const when = <T>(cond: boolean, x: T): T | false => (cond ? x : false);
/** Om en egenskab findes hos en mob eller boss i en åben zone. En egenskab forklares først, når spilleren kan møde den. */
const seen = (g: GameState, has: (e: EnemyStats) => boolean): boolean =>
  MOBS.some(m => zoneOpen(g, m.zone) && has(m)) || BOSSES.some(b => zoneOpen(g, b.zone) && has(b));
const firstWith = (has: (e: EnemyStats) => boolean) => ({ mob: MOBS.find(has), boss: BOSSES.find(has) });
const join = (xs: string[]): string => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] ?? '');

/** Hvad ét point i en skill giver. */
/** Hvad én stjerne giver i en skill, og hvor meget den hæver skillens loft. */
function starStep(k: SkillDef): string {
  const v = STAR[k.id].value, room = `and +${STAR[k.id].max} to the maximum`;
  if (k.id === 'haste') return `+${v.toFixed(2)} attacks/s ${room}`;
  if (k.id === 'ferocity') return `+${v.toFixed(1)} on the crit multiplier ${room}`;
  return `+${pct(v)} ${k.desc} ${room}`;
}
function skillStep(k: SkillDef): string {
  if (k.id === 'haste') return `+${k.step.toFixed(2)} attacks/s per point`;
  if (k.id === 'ferocity') return `+${k.step.toFixed(1)} on the crit multiplier per point`;
  return `+${pct(k.step)} ${k.desc} per point`;
}
/** Hvad ét level af en upgrade i shoppen giver. */
function shopStep(d: ShopDef): string {
  if (d.id === 'stride') return `−${d.step.toFixed(1)} s between enemies`;
  if (d.id === 'recovery') return `−${d.step} s wait after a death`;
  if (d.id === 'rest') return `+${pct(d.step)} Health restored between fights`;
  if (d.id === 'scout') return `−${d.step / 60} min between chests`;
  if (d.id === 'tracker') return 'A better chance to meet a mount';
  return `+${pct(d.step)} ${d.desc}`;
}
/** Hvad ét level af en perk giver. */
function perkStep(p: PerkDef): string {
  if (p.id === 'offline') return `+${p.step / 3600} hour away`;
  if (p.id === 'swap') return '+1 free swap per bounty';
  if (p.id === 'slot') return 'One more bounty on the board';
  if (p.id === 'lure') return 'A better chance to meet a mount';
  if (p.id === 'boss') return `+${pct(p.step)} Damage against bosses`;
  return `+${pct(p.step)} chance: ${p.desc.replace(/^Chance that /, '')}`;
}

export const ARTICLES: readonly Article[] = [
  // ---------- Basics ----------
  {
    id: 'fights', title: 'How fights work', group: 'Basics', icon: 'battle', screen: 'battle', see: ['zones', 'numbers', 'xp', 'rare'],
    blurb: 'Walking, attack bars, dying and what a kill gives.',
    body: g => [
      { p: 'Each hero walks to the right and fights **one mob over and over**, until you send it somewhere else. Hero and enemy both fill an attack bar and strike when it is full.' },
      { p: 'XP, Gold and gear count the moment an enemy dies. There is nothing to collect.' },
      { head: 'Between fights', rows: [
        ['Walk to the next enemy', `${(WALK_TIME - shopEffect('stride', g.shop.stride)).toFixed(1)} s`],
        ['Health restored on the way', pct(walkHeal(g))],
        ['Wait after a death', `${respawnTime(g)} s`],
      ] },
      { p: `A hero that dies waits and then goes back to the same mob. Nothing is lost: it just farms slower. Every hit lands within ${pct(DAMAGE_SPREAD)} above or below its number.` },
      { p: 'Kills are counted per mob. Bosses and trophies ask for kills on a certain mob.' },
    ],
  },
  {
    id: 'zones', title: 'Zones and bosses', group: 'Basics', icon: 'map', screen: 'zones', see: ['fights', 'traits', 'gear'],
    blurb: 'Worlds, zones, mobs and the boss that opens the next zone.',
    body: g => only<Block>(
      { p: 'A world has zones. A zone has three mobs and one boss. The first mob is open when the zone opens, and **kills on one mob open the next**. Any mob that is open can be farmed, and what is open stays open.' },
      { head: 'What opens a mob', rows: openZones(g).flatMap(z => z.mobs.filter(m => m.unlock > 0).map((m): [string, string] => [m.name, `${fmt(m.unlock)} kills on ${mobBefore(m.id)!.name}`])) },
      { p: 'A mob that has just opened can be too strong. A hero on a mob that is too strong for it dies often and farms slowly.' },
      { p: 'A boss opens when its **kill requirement** is met: a number of kills on certain mobs in its zone. One hero fights it in a single attempt from full Health. If the hero dies the attempt is over, and trying again is free.' },
      { p: 'A boss is beaten once and opens the next zone. **The Warden** waits after the last zone and guards the next world.' },
      when(g.heroes.length > 1, { p: 'Heroes can stand anywhere, also on the same mob.' }),
    ),
  },
  {
    id: 'dungeon', title: 'The Spire', group: 'Basics', icon: 'stairs', screen: 'dungeon', see: ['fights', 'zones', 'numbers', 'dungeons'],
    blurb: 'One Guardian at a time. Your record opens the rest of the game.',
    body: g => {
      // Det næste Floor, som artiklen kan nævne ved navn.
      const start = dungeonStart(g), info = floorInfo(start);
      const reached = DUNGEON_UNLOCKS.filter(u => u.floor <= g.dungeon.record), next = nextUnlock(g);
      const kinds = only('boss requirements', when(masteryUnlocked(g), 'trophies'), when(bountiesUnlocked(g), 'bounties'));
      const counts = kinds.length > 1 ? `${kinds.slice(0, -1).join(', ')} or ${kinds[kinds.length - 1]}` : kinds[0];
      const loot = only('Scrolls', when(chestsUnlocked(g), 'Shards'), when(chestsUnlocked(g), 'a chest of a set rarity'));
      return only<Block>(
        { p: 'The Spire is **an attempt, not a place to farm**. One hero goes in with full Health and takes on **one Floor**. Win or lose, it then goes back to its mob.' },
        { p: 'A Floor is **one fight against a Guardian**: short and hard, with a lot of Health to cut through. There is nothing before it and nothing after.' },
        { p: 'Your **record** is the highest Floor you have cleared. All heroes share it, and certain Floors unlock new parts of the game. A lost attempt still shows how far the Guardian was brought down, and the Spire remembers your best.' },
        { head: 'A Floor', rows: only<[string, string]>(
          ['Guardian', 'One fight. When it falls the Floor is cleared and the attempt ends'],
          ['Where an attempt starts', `Always on the Floor after your record. Right now: Floor ${start}`],
          ['Gold and XP', 'Only the first time a Floor is cleared'],
          when(abilitiesUnlocked(g), ['Rewards', `Floors that do not unlock anything give something else the first time: ${loot.join(', ')}. A chest from a Floor is stored even when the storage is full`]),
        ) },
        { p: `The screen shows **everything about the next Floor**: the Guardian, its traits and exactly what the Floor gives. Further up the ladder you can see that a Floor holds something, but not what. Right now the next Guardian ${info.guard.armor > 0 || info.guard.swift || info.guard.regen > 0 || info.guard.enrage ? 'has traits to prepare for' : 'has no traits'}.` },
        when(abilitiesUnlocked(g), { p: `Each hero has **its own abilities for the Spire${zdAnyOpen(g) ? ' and the Dungeons' : ''}**, set on the Abilities screen. They are separate from the ones it uses in the zones and against bosses.` }),
        { p: `A Guardian is not a kill. It does not count toward ${counts}, and it drops no gear. The zones are still where you farm.` },
        when(reached.length > 0, { head: 'Unlocked so far', rows: reached.map((u): [string, string] => [`Floor ${u.floor}`, u.name + (u.built ? '' : ' (coming later)')]) }),
        when(!!next, { p: `The next Floor that unlocks something is **Floor ${next?.floor}**.` }),
        { p: `While a hero is in the Spire it cannot be moved${ascensionUnlocked(g) ? ', challenge a boss or ascend' : ' or challenge a boss'}. Retreat pulls it out early, and the record stands.` },
        { p: 'An attempt **takes over the screen** until it is over. The menus are closed while you watch, and your other heroes keep fighting. After a win you can go straight on to the next Floor, unless the win unlocked something new.' },
      );
    },
  },
  {
    id: 'numbers', title: 'Your numbers', group: 'Combat', icon: 'stats', screen: 'hero', see: ['gear', 'xp', 'skills', 'ascension', 'armor'],
    blurb: 'How Damage, Health, attack speed and Armor are built.',
    body: g => {
      const asc = ascensionUnlocked(g), tr = masteryUnlocked(g), shop = shopUnlocked(g), mount = mountsUnlocked(g), shield = slotOpen(g, 'shield');
      const build = (...parts: (string | false)[]) => only(...parts).join(' × ');
      return only<Block>(
        { p: 'Gear gives fixed numbers. Everything else multiplies them, so every source keeps mattering.' },
        { rows: only<[string, string]>(
          ['Damage', build(`(${HERO_BASE.damage} + Weapon)`, 'level', 'Might', asc && 'ascension', tr && 'trophies', shop && 'Sharpen', mount && 'mount')],
          ['Health', build(`(${HERO_BASE.health} + Chest)`, 'level', 'Vigor', asc && 'ascension', tr && 'trophies', shop && 'Toughen', mount && 'mount')],
          ['Attack speed', `${HERO_BASE.speed} + Amulet + Haste. Added, never multiplied.`],
          when(shield, ['Armor', build('Shield', 'level', asc && 'ascension', tr && 'trophies')]),
        ) },
        { p: `**Level** adds +${pct(LEVEL_BONUS)} per level above 1, so a hero at level 11 has +${pct(LEVEL_BONUS * 10)}.` },
      );
    },
  },
  {
    id: 'traits', title: 'Enemy traits', group: 'Combat', icon: 'flame', screen: 'zones', see: ['armor', 'crit', 'zones'],
    blurb: 'The tags on a mob or boss, and the answer to each.',
    body: g => {
      const regen = firstWith(e => e.regen > 0);
      return only<Block>(
        { p: 'Some enemies have a trait, shown as a tag. A trait decides which of your numbers count.' },
        { rows: only<[string, string]>(
          when(seen(g, e => e.armor > 0), ['Armor', 'A fixed number is taken off each of your hits. Hit harder: Weapon and Damage help, attack speed does not.']),
          when(seen(g, e => e.swift), ['Swift', `Attacks ${SWIFT.speed === 2 ? 'twice' : `${SWIFT.speed} times`} as often for ${pct(SWIFT.dmg)} damage per hit. Your own Armor from a Shield is the answer.`]),
          when(seen(g, e => e.regen > 0), ['Regen', `Heals ${pct(regen.mob?.regen ?? 0)} of its Health per second (bosses ${pct(regen.boss?.regen ?? 0)}). Kill it fast. If your damage is too low, it never dies.`]),
          when(seen(g, e => e.enrage), ['Enrage', `Bosses only. +${pct(ENRAGE.step)} damage for every ${ENRAGE.every} seconds the fight has lasted. Keep the fight short.`]),
        ) },
        { p: `A hit always does at least ${pct(MIN_HIT)} of its damage, so nothing is ever locked completely.` },
      );
    },
  },
  {
    id: 'armor', title: 'Armor', group: 'Combat', icon: 'shield', see: ['traits', 'crit', 'gear', 'mastery'],
    blurb: 'A fixed number taken off every hit, on both sides.',
    body: g => {
      const shield = slotOpen(g, 'shield'), asc = ascensionUnlocked(g), tr = masteryUnlocked(g);
      const trophies = (kind: string) => MASTERY.filter(d => d.bonus === kind && d.group === 'mob' && masteryVisible(g, d));
      const pierce = trophies('pierce'), own = trophies('block');
      const crit = g.heroes.some(h => skillOpen(h, 'precision'));
      return only<Block>(
        { p: 'Armor is a fixed number taken off every hit. It works the same way for enemies and for your heroes.' },
        { p: `**On an enemy** it is taken off each of your hits: a hit of 100 against Armor 30 does 70. Hard hits get through and many small hits do not, so Weapon and Damage are the answer and attack speed is not.${crit ? ' A crit is multiplied before Armor is taken off, so crits break through.' : ''}` },
        when(tr && pierce.length > 0, { p: `**Pierce** ignores a share of an enemy's Armor. It comes from the ${join(pierce.map(d => d.name))} ${pierce.length > 1 ? 'trophies' : 'trophy'}: ${masteryBonusText('pierce', pierce[0]?.step ?? 0)} per tier.` }),
        when(shield, { p: '**On a hero** it comes from the Shield and is taken off every hit the hero takes. It matters most against Swift enemies, because they hit twice as often with smaller hits. Against a boss with a few huge hits it does little.' }),
        when(shield, { head: 'What raises a hero\'s Armor', rows: only<[string, string]>(
          ['Shield', `T1 +${GEAR_CURVE.shield.base}, ${times(GEAR_CURVE.shield.growth)} per tier`],
          ['Hero level', `+${pct(LEVEL_BONUS)} per level`],
          when(asc && ASCENSION.armor, ['Ascension', `${times(ASCENSION.power)} per ascension level`]),
          when(tr && own.length > 0, ['Trophies', `${join(own.map(d => d.name))}: ${masteryBonusText('block', own[0]?.step ?? 0)} per tier`]),
        ) }),
        when(shield, { p: 'The Shop, skill points and mounts do not change Armor.' }),
        { p: `A hit always does at least ${pct(MIN_HIT)} of its damage, whoever has the Armor.` },
      );
    },
  },
  {
    id: 'crit', title: 'Critical hits', group: 'Combat', icon: 'star', screen: 'hero', see: ['skills', 'armor'],
    blurb: 'Crit chance, crit damage and why crits beat Armor.',
    open: g => g.heroes.some(h => skillOpen(h, 'precision')),
    body: () => {
      const pr = SKILLS.find(k => k.id === 'precision')!, fe = SKILLS.find(k => k.id === 'ferocity')!;
      return [
        { p: `A crit multiplies a hit. The chance starts at ${pct(CRIT.chance)} and the multiplier at ${times(CRIT.mult)}. Both come from skill points.` },
        { rows: [
          [pr.name, `+${pct(pr.step)} crit chance per point, up to ${pct(CRIT.chance + pr.step * pr.max)}`],
          [fe.name, `+${fe.step.toFixed(1)} on the multiplier per point, up to ${times(CRIT.mult + fe.step * fe.max)}. Opens at Ascension ${fe.opens}.`],
        ] },
        { p: 'A crit is multiplied **before** the enemy\'s Armor is taken off, so a crit gets through where a normal hit is eaten. In the lane a crit is golden.' },
      ];
    },
  },

  {
    id: 'rare', title: 'Elites and Golden Mobs', group: 'Combat', icon: 'flame', screen: 'shop', see: ['fights', 'gear', 'chests', 'shop', 'abilities'],
    blurb: 'Rare versions of the mob you are farming.',
    open: g => rareUnlocked(g, 'elite') || rareUnlocked(g, 'golden'),
    body: g => {
      const e = RARE.elite, gm = RARE.golden, elite = rareUnlocked(g, 'elite'), golden = rareUnlocked(g, 'golden');
      const kinds = only('the next mob', 'boss requirements', when(masteryUnlocked(g), 'trophies'), when(bountiesUnlocked(g), 'bounties'));
      return only<Block>(
        { p: 'Once it is unlocked in the Shop, the next enemy is now and then a **rare version of the mob your hero is farming**. It only happens in the zones: never in a boss attempt, the Spire or a Dungeon.' },
        when(elite, { head: 'Elite', rows: [
          ['Chance per encounter', pct(rareChance(g, 'elite'))],
          ['Health', times(e.hp)],
          ['Damage', times(e.dmg)],
          ['Gear', e.sureDrop ? "Always drops the mob's gear" : 'As the mob'],
          ['XP and Gold', `×${e.xp} and ×${e.gold}`],
          ['Counts as', `${e.kills} kills`],
          ...(chestsUnlocked(g) ? [['Shards', 'Can drop Scroll, Gear and Echo Shards'] as [string, string]] : []),
        ] }),
        when(elite, { p: `The ${e.kills} kills count everywhere kills count: toward ${join(kinds)}.` }),
        when(elite, { p: 'An Elite that kills your hero is gone when the hero comes back. It is also gone if you send the hero to another mob.' }),
        when(golden, { head: 'Golden Mob', rows: [
          ['Chance per encounter', pct(rareChance(g, 'golden'))],
          ['Damage', times(gm.dmg)],
          ['Gold', `×${gm.gold}`],
          ['Everything else', 'As the mob: one kill, the same XP and the usual drop chance'],
        ] }),
      );
    },
  },

  // ---------- Heroes ----------
  {
    id: 'xp', title: 'XP and levels', group: 'Heroes', icon: 'hero', screen: 'hero', see: ['skills', 'ascension', 'fights'],
    blurb: 'What a level gives, the level cap, and why XP changes with the mob.',
    body: g => [
      { p: `Each level adds +${pct(LEVEL_BONUS)} Damage and Health on top of what gear gives, and one skill point. Every level costs about 20% more XP than the one before.` },
      { p: `A hero has a **level cap**, shown as "Lv 12/${levelCap(0)}". At the cap it stops gaining levels, and the XP it would have earned is lost. ${ascensionUnlocked(g) ? 'Ascending raises the cap.' : 'Gold, gear and kills keep counting.'}` },
      { p: 'Every mob has a level of its own. You do not see it, and it only decides XP.' },
      { rows: [
        ['Hero below the mob', `+${pct(XP_RULE.underStep)} XP per level, up to ×${XP_RULE.underCap}`],
        [`Up to ${XP_RULE.overGrace} levels above`, 'Full XP'],
        [`More than ${XP_RULE.overGrace} above`, `−${pct(XP_RULE.overStep)} XP per level, down to ${pct(XP_RULE.overFloor)}`],
      ] },
      { p: 'Only XP changes. Gold and gear drops stay the same, so a mob the hero has outgrown can still be worth farming. The Battle card shows the effect, for example "+40% XP".' },
    ],
  },
  {
    id: 'skills', title: 'Skill points', group: 'Heroes', icon: 'plus', screen: 'hero', see: ['xp', 'ascension', 'crit'],
    blurb: 'One point per level, and the stars that stay.',
    body: g => {
      const asc = ascensionUnlocked(g);
      const shown = SKILLS.filter(k => asc || k.opens === 0);
      return only<Block>(
        { p: `One point per level, placed on the Heroes screen. Points are each hero's own and stay where you put them${asc ? ' until the hero ascends' : ''}.` },
        { rows: shown.map((k): [string, string] => [k.name, `${skillStep(k)}, max ${k.max}${k.opens > 0 ? `. Opens at Ascension ${k.opens}.` : ''}`]) },
        when(asc, { p: `**Stars.** Every ascension gives the hero one star to place in an open skill. A star never resets, it is worth more than a point, and it raises how many points the skill can hold. At most ${STAR_MAX} stars fit in one skill.` }),
        when(asc, { head: 'One star gives', rows: shown.map((k): [string, string] => [k.name, starStep(k)]) }),
        when(asc, { p: '**Repeat last build** places new points in the same order as in the hero\'s last ascension, also while you are away. It turns on by itself at a hero\'s first ascension.' }),
        { p: `**Reset points** gives every point back for Gold: ${ASCENSION.respec} Gold per point placed${asc ? ', times the hero\'s ascensions + 1. It also turns Repeat last build off' : ''}. It cannot be done during a boss attempt.` },
      );
    },
  },
  {
    id: 'ascension', title: 'Ascension', group: 'Heroes', icon: 'star', screen: 'ascension', see: ['xp', 'skills', 'numbers'],
    blurb: 'Starting over at the level cap, and what it gives.',
    open: ascensionUnlocked,
    body: g => only<Block>(
      { p: 'A hero stops gaining levels at its **level cap**. There it can ascend: it starts over at level 1, stronger than before, with a higher cap.' },
      { p: 'Ascension is each hero\'s own. Nothing is earned by waiting at the cap, so ascend when the hero has done what you wanted it for, like a boss or a Floor of the Spire.' },
      { head: 'Each ascension gives', rows: [
        ['XP', `+${pct(ASCENSION.xp)}. Added together: after 4 it is ${times(xpBoostAt(4))}.`],
        [slotOpen(g, 'shield') && ASCENSION.armor ? 'Damage, Health, Armor' : 'Damage and Health', `${times(ASCENSION.power)}. Multiplied: after 9 it is ${times(ascensionPowerAt(9))}.`],
        ['Level cap', `${levelCap(0)} at the start, ${levelCap(1)} after the first ascension, then +${ASCENSION.capStep} for each`],
        ['A star', `One, to place in an open skill. It never resets. At most ${STAR_MAX} in one skill.`],
      ] },
      { head: 'Ascending resets', rows: [
        ['Level', 'Back to 1'],
        ['Skill points', 'Free to place again. Stars stay.'],
        ['Where the hero fights', `Back to ${mobDef(homeMob(g.heroes[0]!)).name}`],
      ] },
      { p: 'Gear, zones, bosses, Gold, your record in the Spire and your other heroes are untouched. A hero cannot ascend during a boss attempt or while it is in the Spire or a Dungeon.' },
      { head: 'Breakpoints', rows: BREAKPOINTS.map((b): [string, string] => [`Ascension ${b.at}`, `${b.name}. ${b.desc}.`]) },
      { p: 'Breakpoints are each hero\'s own. A new hero starts with the first three skills only.' },
    ),
  },
  {
    id: 'heroes', title: 'More heroes', group: 'Heroes', icon: 'hero', screen: 'hero', see: ['dungeon', 'mounts', 'ascension'],
    blurb: 'What heroes share and what is each hero\'s own.',
    open: g => g.heroes.length > 1,
    body: g => only<Block>(
      { p: 'What you own is shared. What a hero is, is its own.' },
      { rows: [
        ['Shared', `Gear, Gold, Marks, the Shop, perks, trophies, kills, bounties${abilitiesUnlocked(g) ? ', Scrolls, ability levels' : ''} and which mounts you have.`],
        ['Each hero\'s own', `Level and XP, skill points${ascensionUnlocked(g) ? ', ascension' : ''}${abilitiesUnlocked(g) ? ', its ability slots' : ''}, where it stands and which mount it rides.`],
      ] },
      { p: `The second hero joined when Floor ${unlockFloor('hero')} of the Spire fell. The record is shared, and either hero can be sent in.` },
      { p: 'A new hero starts at level 1, but with all the shared gear, so it can stand further in than a new game could.' },
    ),
  },

  // ---------- Loot ----------
  {
    id: 'gear', title: 'Gear', group: 'Loot', icon: 'sword', screen: 'gear', see: ['merging', 'numbers', 'armor'],
    blurb: 'Shared slots, tiers and where gear drops.',
    body: g => {
      const slots = openSlots(g);
      const gives = (id: string): string => {
        if (id === 'amulet') return `+${GEAR_CURVE.amulet.step.toFixed(2)} attacks/s per tier`;
        const c = GEAR_CURVE[id as 'weapon' | 'armor' | 'shield'];
        return `${id === 'weapon' ? 'Damage' : id === 'armor' ? 'Health' : 'Armor'}: T1 +${c.base}, ${times(c.growth)} per tier`;
      };
      return [
        { p: 'Gear is **shared by all heroes**. Each slot always uses the best tier you have ever found or merged, so you can never lose power by merging. There is nothing to equip.' },
        { rows: slots.map((sl): [string, string] => [sl.name, gives(sl.id)]) },
        { p: 'Every mob drops one slot at one tier, so you pick the mob that drops the slot you need. Zones shows what each mob drops.' },
        { rows: [['Drop chance per kill', `${pct(BASE_DROP_CHANCE)}, before your bonuses`]] },
        { p: 'Bonuses to gear drops are a share of that chance, not percentage points: +10% gear drops turns 5% into 5.5%.' },
      ];
    },
  },
  {
    id: 'merging', title: 'Merging', group: 'Loot', icon: 'double', screen: 'gear', see: ['gear'],
    blurb: 'Turning many items into one of the next tier.',
    body: g => {
      const top = Math.min(MAX_TIER - 1, Math.max(2, ...openSlots(g).map(sl => g.gear[sl.id].best)));
      return [
        { p: 'Items of the same tier merge into **one of the next tier**. Spare items are only fuel for merging.' },
        { head: 'What a merge costs', rows: Array.from({ length: top }, (_, i): [string, string] => [`T${i + 1} → T${i + 2}`, `${mergeCost(i + 1)} items`]) },
        { p: 'The first step is quick. After that every tier takes a lot more farming, and the zones drop higher tiers to help. Merging is always done by hand.' },
      ];
    },
  },
  // ---------- Systems ----------
  {
    id: 'shop', title: 'Shop', group: 'Systems', icon: 'coin', screen: 'shop', see: ['fights', 'rare', 'chests', 'mounts'],
    blurb: 'Upgrades for Gold, for all heroes.',
    open: shopUnlocked,
    body: g => [
      { p: 'Gold buys upgrades that apply to all heroes. Every upgrade has a few large levels. The first two are cheap, and from the third each one is something to save for.' },
      ...(SHOP.some(d => d.section === 'unlocks' && shopShown(g, d.id))
        ? [{ head: 'Unlocks, bought once', rows: SHOP.filter(d => d.section === 'unlocks' && shopShown(g, d.id)).map((d): [string, string] => [d.name, `${d.desc}. ${fmt(d.cost)} Gold`]) }]
        : []),
      { head: 'Per level', rows: SHOP.filter(d => d.section !== 'unlocks' && shopSectionOpen(g, d.section)).map((d): [string, string] => [d.name, `${shopStep(d)}, max ${d.max}`]) },
      { p: 'The speed upgrades have a ceiling on purpose, and Sharpen and Toughen are small. Gear and levels are still the way past a boss.' },
    ],
  },
  {
    id: 'chests', title: 'Chests and Shards', group: 'Systems', icon: 'crate', screen: 'chests', see: ['shop', 'rare', 'abilities', 'dungeon'],
    blurb: 'Chests you open yourself, and the Shards that shape what they give.',
    open: chestsUnlocked,
    body: g => {
      const c = g.chests, odds = rarityOdds(c.level);
      // En Shard forklares først, når den er fundet.
      const what: Record<ShardId, string> = {
        cxp: `Chest XP ×${CHEST.xpShard}`,
        gold: `Gold worth ${CHEST.goldShard} more kills`,
        scroll: `${CHEST.scrolls} Scrolls`,
        gear: `${CHEST.gear} gear drops from the mob your hero is hunting`,
        hero: `XP worth ${CHEST.heroXp} kills on the hero's mob. It is not used while the hero is at its level cap`,
        echo: `${pct(CHEST.echo)} chance that the chest opens again for free, and it can chain`,
      };
      const known = SHARDS.filter(d => c.found[d.id] > 0);
      const share = (p: number): string => (p * 100 < 10 ? `${(p * 100).toFixed(1)}%` : pct(p));
      return only<Block>(
        { p: 'A chest turns up in the lane **on a timer**, not by chance. One hit picks it up, and it is **kept until you open it** on the Chests screen. Nothing opens on its own, also while you are away.' },
        { rows: [
          ['Time between chests', `${+(chestEvery(g) / 60).toFixed(1)} min`],
          ['Storage', `${chestCap(g)} chests: ${CHEST.cap}, and ${CHEST.capPer} more per Chest Level`],
          ['A chest with no room', `Lost, for ${pct(CHEST.drip)} of the Chest XP in a Normal chest`],
        ] },
        { head: 'Rarity', rows: RARITIES.map((r, i): [string, string] => [r.name, `Loot ×${r.mult} · ${share(odds[i]!)} of chests`]) },
        { p: `The rarity is rolled **when the chest is found**, so you can see what is waiting before you open anything. It multiplies everything in the chest. A chest also has a ${pct(CHEST.upgrade)} chance to move up one rarity as it opens.` },
        { head: 'In every chest', rows: [
          ['Gold', `Worth ${CHEST.gold} kills on the best mob you have opened`],
          ['Chest XP', String(CHEST.xp)],
        ] },
        { p: 'Each open slot uses **one Shard per chest**. Every rarity keeps its own Shards in its slots, so the good ones can wait for the rare chests.' },
        when(known.length > 0, { head: 'Shards', rows: known.map((d): [string, string] => [d.name, `${what[d.id]}. Found: ${shardSource(d.id)}`]) }),
        { head: 'Chest Level', rows: [
          ['Now', `Level ${c.level} · ${fmt(chestXpNeed(c.level))} Chest XP to the next`],
          ['Slots', `${CHEST.slots.filter(lv => lv <= 1).length} from the start, ${CHEST.slots.map((lv, i) => (lv <= 1 ? '' : `slot ${i + 1} at Level ${lv}`)).filter(Boolean).join(' and ')}`],
          ['Each level', `${CHEST.capPer} more chests in storage, and rarer chests`],
        ] },
        when(shopSectionOpen(g, 'treasure'), { p: 'Scout in the Shop shortens the time between chests, and Haul raises the Gold in them.' }),
      );
    },
  },
  {
    id: 'abilities', title: 'Abilities', group: 'Systems', icon: 'ability', screen: 'abilities', see: ['traits', 'dungeon', 'rare', 'chests', 'ascension'],
    blurb: 'Skills that fire on their own in a fight, and the Scrolls that level them.',
    open: abilitiesUnlocked,
    body: g => {
      // En ability forklares, når den er låst op eller kan købes. Resten står kun med, hvor de kommer fra.
      const known = ABILITIES.filter(a => abilityLevel(g, a.id) > 0 || a.from === 'scrolls');
      const hidden = ABILITIES.filter(a => !known.includes(a));
      const lv = (id: AbilityId) => Math.max(1, abilityLevel(g, id));
      const rareOn = rareUnlocked(g, 'elite');
      return only<Block>(
        { p: 'Abilities fire **on their own** while a hero fights. An ability only works while it sits in one of the hero\'s slots.' },
        { head: 'What they do now', rows: known.map((a): [string, string] => [a.name, `${ABILITY_DESC[a.id]}. ${abilityText(a.id, lv(a.id))}${abilityLevel(g, a.id) > 0 ? ` (Lv ${abilityLevel(g, a.id)})` : ''}`]) },
        when(hidden.length > 0, { head: 'Still to find', rows: hidden.map((a): [string, string] => [a.name, abilitySource(g, a.id)]) }),
        { list: only(
          `**Power Strike** counts hits across fights, and the hard hit is multiplied before Armor is taken off.`,
          `**Flurry** and **Shield Bash** have cooldowns that only run while the hero is fighting.`,
          when(abilityLevel(g, 'flurry') > 0, `After a Flurry the enemy does not regenerate for ${ABILITY.flurry.pause} seconds.`),
          when(abilityLevel(g, 'bash') > 0, 'A stunned enemy does not attack, and its Enrage timer stands still.'),
          when(abilityLevel(g, 'wind') > 0, `**Second Wind** works once per boss attempt, once per Floor in the Spire and once per run in a Dungeon. In the zones it has a cooldown of ${ABILITY.wind.cd} seconds.`),
          when(abilityLevel(g, 'lust') > 0, `**Bloodlust** builds up to ${ABILITY.lust.max} times and starts over in every fight.`),
        ) },
        { head: 'Slots', rows: ABILITY.slots.map((a, i): [string, string] => [`Slot ${i + 1}`, a === 0 ? 'From the start' : `Ascension ${a}`]) },
        { p: 'Slots are each hero\'s own, and each hero has **two setups**: one for the zones and bosses and one for the Spire and the Dungeons. The second one **follows the first** until you change it on its own tab, and it can be set to follow again. Abilities can be swapped freely, just not in the middle of a boss attempt, the Spire or a Dungeon, and two heroes can use the same one.' },
        { head: 'Scrolls', rows: only<[string, string]>(
          when(chestsUnlocked(g), ['A Scroll Shard in a chest', `${CHEST.scrolls} Scrolls, times the rarity of the chest`]),
          ['Some Floors in the Spire, the first time', `${Object.values(DUNGEON.floors.rewards).filter(r => r.scrolls).map(r => r.scrolls).slice(0, 3).join(', ')} and more further up`],
          ['A boss, the first time', SCROLLS.boss.slice(0, Math.max(1, openZones(g).length)).join(', ')],
          when(zdAnyOpen(g), ['A run in a Dungeon', ZDUNGEONS.filter(d => zdOpen(g, d.id)).map(d => d.scrolls).join(', ')]),
        ) },
        { p: `Scrolls and ability levels are **permanent and shared** by all heroes. Level n to n + 1 costs ${ABILITY.cost} × n × n Scrolls, up to level ${ABILITY.maxLevel}.` },
      );
    },
  },
  {
    id: 'mastery', title: 'Mastery', group: 'Systems', icon: 'trophy', screen: 'mastery', see: ['armor', 'gear'],
    blurb: 'Trophies for kills, and the bonus each one gives.',
    open: masteryUnlocked,
    body: g => {
      const vis = MASTERY.filter(d => masteryVisible(g, d));
      const mobs = vis.filter(d => d.group === 'mob'), sets = vis.filter(d => d.group === 'set'), acts = vis.filter(d => d.group === 'gear' || d.group === 'ascension');
      const tiers = mobs[0]?.thresholds ?? [];
      return only<Block>(
        { p: 'Trophies for what you have done. They are permanent, and every tier of a trophy gives its bonus once more.' },
        { head: 'Tiers for a mob', rows: tiers.map((n, i): [string, string] => [TIER_NAMES[i] ?? `Tier ${i + 1}`, `${whole(n)} kills`]) },
        { head: 'Per tier', rows: mobs.map((d): [string, string] => [d.name, masteryBonusText(d.bonus, d.step)]) },
        { p: 'A mob with a trait gives the answer to that trait.' },
        when(sets.length > 0, { head: 'Sets, per tier', rows: sets.map((d): [string, string] => [d.name, `${masteryBonusText(d.bonus, d.step)}. Follows the lowest ${d.unit}.`]) }),
        when(acts.length > 0, { head: 'Other trophies', rows: acts.map((d): [string, string] => [d.name, `${masteryBonusText(d.bonus, d.step)} per tier, at ${d.thresholds.map(whole).join(', ')} ${d.unit}`]) }),
        { p: 'Bonuses from trophies are added together.' },
      );
    },
  },
  {
    id: 'dungeons', title: 'Dungeons', group: 'Systems', icon: 'key', screen: 'dungeons', see: ['dungeon', 'abilities', 'rare', 'traits', 'heroes'],
    blurb: 'Five rooms and a boss on one life, for a Key. Relics and Keystones wait inside.',
    open: g => zdAnyOpen(g),
    body: g => {
      const open = ZDUNGEONS.filter(d => zdOpen(g, d.id)), shut = ZDUNGEONS.filter(d => !zdOpen(g, d.id));
      return only<Block>(
        { p: `Every zone has a **Dungeon**, opened by the zone's boss. A run is **${ZD.rooms} rooms and a boss on one Health bar**: nothing heals on the way. Your hero uses its dungeon abilities, the same setup as in the Spire.` },
        { p: 'A run costs a **Key**, but the Key is **only spent when the boss falls**. If the hero dies or retreats, you keep it.' },
        { head: 'Keys', rows: only<[string, string]>(
          ['A kill in a zone', `${(ZD.keys.mob * 100).toFixed(2)}%`],
          when(rareUnlocked(g, 'elite'), ['An Elite', pct(ZD.keys.elite)]),
          [`${bossDef(ZDUNGEONS[0]!.opens).name}, the first time`, `${ZD.keys.gift} Key`],
        ) },
        { p: 'Keys only drop once the first Dungeon is open, and the same Keys work in every Dungeon of this world. Each hero inside needs its own Key.' },
        { head: 'Every run gives', rows: open.map((d): [string, string] => [d.name, `Gold, one T${d.gear} item (${[...new Set(zoneDef(d.zone).mobs.map(m => slotDef(m.drop.slot).name))].join(', ')})${abilitiesUnlocked(g) ? `, ${d.scrolls} Scrolls` : ''}${chestsUnlocked(g) ? ` and a Shard half the time` : ''}`]) },
        { p: 'On top of that each Dungeon holds **three unique drops: two Relics and a Keystone**. Every run rolls for each of them, and it is pure luck: nothing makes the next roll better.' },
        ...open.map((d): Block => ({ head: d.name, rows: [
          ...d.relics.map((id): [string, string] => {
            const r = RELICS.find(x => x.id === id)!, lv = g.zd.relics[id] ?? 0;
            return [`${r.name} · ${pct(r.chance)}`, `${relicText(id, 1)}, up to ${relicText(id, r.max).match(/\d+%/)?.[0]} at Lv ${r.max}${lv > 0 ? `. Yours is Lv ${lv}` : ''}`];
          }),
          ...KEYSTONES.filter(k => k.id === d.keystone).map((k): [string, string] => [`${k.name} · ${pct(k.chance)}`, `Keystone. ${keystoneText(k.id)}${g.zd.keystones[k.id] ? ' Found.' : ''}`]),
        ] })),
        { p: `A **Relic** works for all heroes, all the time. Finding it again raises its level, up to Lv ${RELICS[0]!.max}. After that it gives ${ZD.relicScrolls} Scrolls instead.` },
        { p: `A **Keystone** is found once and changes a rule of the fight. Each hero has **one Keystone slot**${keystoneSlot(g) ? '' : ', which appears when the first Keystone is found'}, and a Keystone sits with one hero at a time. Swap it on the Dungeons screen while the hero is farming.` },
        { p: `The Dungeons screen keeps a **collection** for each Dungeon. With all three unique drops found, ${pct(ZD.collection)} more Keys drop in that Dungeon's zone.` },
        { p: 'Win a Dungeon once and **Auto-Repeat** opens for it. It is a standing order: the hero goes in every time there is a Key, also while you are away, and goes back to its mob in between. If the hero dies inside, the order stops.' },
        when(shut.length > 0, { p: `${shut.length === 1 ? 'One more Dungeon opens' : `${shut.length} more Dungeons open`} when ${join(shut.map(d => bossDef(d.opens).name))} ${shut.length === 1 ? 'falls' : 'fall'}.` }),
        { p: 'A run you start yourself takes over the screen until it is over. A run on Auto-Repeat plays on the hero\'s card on Battle.' },
      );
    },
  },
  {
    id: 'bounties', title: 'Bounties', group: 'Systems', icon: 'board', screen: 'bounties', see: ['dungeon', 'mounts', 'offline'],
    blurb: 'The board, Marks and perks.',
    open: bountiesUnlocked,
    body: g => {
      const perks = PERKS.filter(p => perkOpen(g, p.id)), swaps = swapsPerBounty(g);
      return only<Block>(
        { p: 'A board of tasks that count by themselves, also while you are away. A finished bounty is claimed on the Bounties screen and is replaced by a new one at once. Nothing expires.' },
        { head: 'Slots', rows: BOUNTY.labels.slice(0, BOUNTY.slots).map((l, i): [string, string] => {
          const m = BOUNTY.minutes[i] ?? 0, marks = BOUNTY.marks[i] ?? 0;
          return [l, `About ${m >= 60 ? `${m / 60} hours` : `${m} min`} · ${marks} ${marks === 1 ? 'Mark' : 'Marks'}`];
        }) },
        { p: 'The first slot starts with a fixed chain of steps that teaches the game. After that the size of a bounty follows your pace over the last half hour, and it is fixed once it hangs on the board.' },
        { p: `**Swap** replaces a bounty with another for free, ${swaps} ${swaps === 1 ? 'time' : 'times'} per bounty. Steps of the chain and finished bounties cannot be swapped.` },
        { p: '**Marks** are permanent and buy perks in any order you like. Level n of a perk costs its first price times n × n.' },
        when(perks.length > 0, { head: 'Perks, per level', rows: perks.map((p): [string, string] => [p.name, `${perkStep(p)}${p.max > 1 ? `, max ${p.max}` : ''}`]) }),
      );
    },
  },
  {
    id: 'mounts', title: 'Mounts', group: 'Systems', icon: 'mount', screen: 'mounts', see: ['fights', 'heroes', 'shop'],
    blurb: 'A rare catch that makes its rider faster and stronger.',
    open: mountsUnlocked,
    body: g => {
      const owned = MOUNTS.filter(d => mountLevel(g, d.id) > 0), chance = mountChance(g);
      return only<Block>(
        { p: 'A mount is a rare encounter in the lane. One hit catches it. Every time you meet it again its level goes up, until it has reached its highest level.' },
        { rows: only<[string, string]>(when(chance > 0, ['Chance per encounter', `1 in ${whole(1 / chance)}`])) },
        ...owned.map((d): Block => {
          const a = mountEffect(d, 1), b = mountEffect(d, d.maxLevel);
          return { head: `${d.name}, level 1 → ${d.maxLevel}`, rows: [
            ['Gallop', `Walk between enemies −${pct(a.walk)} → −${pct(b.walk)}`],
            ['Charge', `First hit of every fight ${times(a.charge)} → ${times(b.charge)}`],
            ['Bond', `Damage and Health +${pct(a.power)} → +${pct(b.power)}`],
          ] };
        }),
        { p: 'Level 1 gives more than half of what the highest level gives, so the catch itself is the big step.' },
        { p: `**A mount has one rider**, and only the rider gets Gallop, Charge and Bond.${g.heroes.length > 1 ? ' Move it between heroes on the Mounts screen, but not during a boss attempt.' : ''}` },
        { p: 'The Warden gives the world\'s mount the first time it falls, or one level if you already have it.' },
      );
    },
  },

  // ---------- The game ----------
  {
    id: 'offline', title: 'While you are away', group: 'The game', icon: 'clock', see: ['saving', 'bounties'],
    blurb: 'What happens when the game is closed or hidden.',
    body: g => only<Block>(
      { p: 'When you come back, the game plays the time you were away with the same rules as always. Heroes only farm: nothing you decide yourself happens by itself.' },
      { p: `That means no merges, no boss attempts${ascensionUnlocked(g) ? ', no attempts in the Spire and no ascending' : ' and no attempts in the Spire'} while you are gone. An attempt that was already running is played to its end.${zdAnyOpen(g) ? ' Auto-Repeat is the exception: a hero with that order keeps running its Dungeon for as long as there are Keys.' : ''}` },
      { rows: [['Time that counts', `Up to ${offlineCap(g) / 3600} hours`]] },
      { p: 'A hidden tab stands still and counts as being away, so a hidden tab and a closed page give the same.' },
      when(bountiesUnlocked(g), { p: 'Bounties keep counting, but each slot can only finish one bounty while you are gone, because it has to be claimed before the next one comes.' }),
      { p: 'After five minutes away you get a summary of what happened.' },
    ),
  },
  {
    id: 'saving', title: 'Saving', group: 'The game', icon: 'options', screen: 'options', see: ['offline'],
    blurb: 'Where your game is kept.',
    body: () => [
      { p: 'The game saves by itself every 10 seconds, when the page is hidden or closed, and when something important happens.' },
      { p: 'The save lives **in this browser on this device**. A phone and a computer each have their own game, also on the same link.' },
      { p: 'The fight itself is not saved: a hero starts on its way to its mob with full Health, and a boss attempt in progress is over.' },
      { p: 'Options shows when the game was last saved, and has Save now and Reset.' },
    ],
  },
];

/** Artiklerne, der er åbne nu, og hvor mange der venter. */
export function wikiState(g: GameState): { open: Article[]; hidden: number } {
  const open = ARTICLES.filter(a => !a.open || a.open(g));
  return { open, hidden: ARTICLES.length - open.length };
}

/** Al tekst i en artikel som én streng, til søgning. */
export function articleText(a: Article, g: GameState): string {
  const parts = [a.title, a.blurb];
  for (const b of a.body(g)) {
    if ('p' in b) parts.push(b.p);
    else if ('list' in b) parts.push(...b.list);
    else parts.push(b.head ?? '', ...b.rows.flat());
  }
  return parts.join(' ').replace(/\*\*/g, '').toLowerCase();
}
