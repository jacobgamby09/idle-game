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
  MIN_HIT, MOBS, MOUNTS, PERKS, RARE, SHOP, SKILLS, STAR, STAR_MAX, SWIFT, TEMPO, TIER_NAMES, XP_RULE,
  ascensionPowerAt, ascensionUnlocked, levelCap, bountiesUnlocked, chestCap, chestEvery, chestXpNeed, chestsUnlocked, rarityOdds, RARITIES, SHARDS, dungeonStart, floorInfo, homeMob, masteryUnlocked, mobDef, nextUnlock, unlockFloor,
  masteryVisible, mergeCost, mountChance, mountEffect, mountLevel, mountsUnlocked, offlineCap, openSlots, perkOpen, rareChance, rareUnlocked, respawnTime, shopEffect,
  shopSectionOpen, shopUnlocked, skillOpen, slotOpen, swapsPerBounty, walkHeal, xpBoostAt, zoneOpen, mobBefore, openZones, fmt,
  type EnemyStats, type GameState, type PerkDef, type ShardId, type ShopDef, type SkillDef, zdGateName,
  BURROW, DEPTHS, FORGE, GEMS, LOOP2, MINE, MINE_UPS, abilityList, abilityMaxLevel, abilityOpen, abilityPrice, chestChance, gemChance, mineBossStatus, mineDamage, mineOpen, mineSpeed, oreYield, richChance,
  rollOf, shopMiningOpen, totalAscensions, veinHp, zdRoomCount, depthOpen,
  RUNS, accountOpen, keyMult, mobLevel, runLevel, totalHeroLevels,
  ATLAS, ATLAS_NODES, atlasBossId, atlasConquered, atlasNode, autoLevels, conquered, heroStats, levelBonus, nodeLen, nodeState, packChance, packsStored, type AtlasNode,
  CARDS, CARD_LIST, CARD_RARITIES, CARD_SETS, cardEffects, cardLevel, cardNeed, cardOwned, cardsUnlocked, scavengerChance, setMobs, setOpen, vanguardShield, walkTime,
} from '../../core/index';
import type { IconName } from '../Icon.svelte';
import { ABILITY_DESC, MINE_UP_DESC, cardStatText, trophyName, abilitySource, abilityText, gemRange, keystoneRollText, keystoneText, lineText, masteryBonusText, relicLine, relicRangeText, relicText, shardSource, slotDef, stoneLine } from '../labels';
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
/** En lille chance med to decimaler: 0.0014 → "0.14%". */
const fine = (v: number): string => (v < 0.01 ? `${Math.round(v * 10000) / 100}%` : pct(v));
const times = (v: number): string => `×${v.toFixed(2)}`;
/** Et helt tal skrevet ud med tusindtalsskilletegn. `fmt()` forkorter fra 10.000, og i en regel skal tallet stå helt. */
const whole = (v: number): string => Math.round(v).toLocaleString('en-US');
/** Kun de blokke, der gælder nu. `false` springes over, så en linje kan vente på sin mekanik. */
const only = <T>(...xs: (T | false | null | undefined)[]): T[] => xs.filter((x): x is T => !!x);
const when = <T>(cond: boolean, x: T): T | false => (cond ? x : false);
/** Atlas: nodens fjende med dens tal (en nodes mob, eller en Landmark-nodes boss eller vogter). */
const mobOrBoss = (n: AtlasNode): EnemyStats => (n.size === 'landmark' ? bossDef(atlasBossId(n)) : mobDef(n.id));
/** Om en egenskab findes hos en mob eller boss i en åben zone. En egenskab forklares først, når spilleren kan møde den. */
const seen = (g: GameState, has: (e: EnemyStats) => boolean): boolean =>
  ATLAS.on ? ATLAS_NODES.some(n => (nodeState(g, n.id) === 'conquered' || nodeState(g, n.id) === 'open') && has(mobOrBoss(n)))
  : MOBS.some(m => zoneOpen(g, m.zone) && has(m)) || BOSSES.some(b => zoneOpen(g, b.zone) && has(b));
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
  if (d.id === 'scout') return LOOP2.on ? `+${(d.step * 100).toFixed(2)}% chance to find a chest` : `−${d.step / 60} min between chests`;
  if (d.id === 'offline') return `+${d.step / 60} min away`;
  if (d.id === 'stash') return `+${d.step} chests in storage`;
  if (d.id === 'polish') return `+${pct(d.step)} on the lowest roll of Relics and Keystones`;
  if (d.id === 'keen') return `+${pct(d.step)} crit chance`;
  if (d.id === 'tracker') return 'A better chance to meet a mount';
  // Gold Shop 2.0.
  if (d.id === 'quickness') return `+${d.step.toFixed(2)} attacks/s`;
  if (d.id === 'pierce') return `+${pct(d.step)} of enemy Armor ignored`;
  if (d.id === 'focus') return `Abilities recharge ${pct(d.step)} faster`;
  if (d.id === 'vanguard') return `A shield of +${pct(d.step)} of Health at the start of a run`;
  if (d.id === 'spoils') return `+${pct(d.step)} Gold from a ${RUNS.len}/${RUNS.len} clear`;
  if (d.id === 'scavenger') return `+${pct(d.step)} chance of a Scroll from a ${RUNS.len}/${RUNS.len} clear`;
  if (d.id === 'ddrop') return `+${pct(d.step)} chance that a gear drop is two`;
  if (d.id === 'mstride') return `−${d.step.toFixed(1)} s between veins`;
  if (d.id === 'craft') return `−${pct(d.step)} Ore cost in The Forge`;
  if (d.id === 'radar') return `+${pct(d.step)} chance of a Rich Vein, and more Crystal Geodes`;
  if (d.id === 'tempo') return `+${pct(d.step)} chance that a kill counts twice for trophies`;
  if (d.id === 'fasttrack') return 'A run on a cleared mob starts one step further in';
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

/** Notables' gauntlets, som tekst: "10 to 20". */
const gauntlets = (): string => { const l = ATLAS_NODES.filter(n => n.size === 'notable').map(nodeLen); return `${Math.min(...l)} to ${Math.max(...l)}`; };

export const ARTICLES: readonly Article[] = [
  // ---------- Basics ----------
  {
    id: 'fights', title: 'How fights work', group: 'Basics', icon: 'battle', screen: 'battle', see: ['atlas', 'zones', 'numbers', 'xp', 'cards'],
    blurb: 'Attack bars, small nodes, gauntlets on one life, dying and what a clear gives.',
    body: g => only<Block>(
      { p: ATLAS.on
        ? `Each hero walks to the right and fights on **one node of the Atlas**, again and again, until you send it somewhere else. A small node is one mob that comes back for as long as the hero stays. A Notable is a **gauntlet**: a run of ${gauntlets()} fights on a single life. Hero and enemy both fill an attack bar and strike when it is full.`
        : `Each hero walks to the right and takes on **one mob as a run of ${RUNS.len} fights on a single life**, again and again, until you send it somewhere else. Hero and enemy both fill an attack bar and strike when it is full.` },
      { p: 'XP, Gold and gear count the moment an enemy dies. There is nothing to collect.' },
      { head: 'The numbers in the lane', rows: [
        ['Above a Health bar', 'Health now and at most, like 48/50'],
        ['White', 'A hit'],
        ['Gold with !', 'A critical hit'],
        ['Orange', 'A hit from an ability'],
        ['Grey', 'A hit that Armor took more than half of'],
        ['Red, over the hero', 'Damage the hero took'],
        ['Mint, over the hero', 'Healing'],
      ] },
      when(ATLAS.on, { head: 'A small node', rows: [
        ['One mob, one level', 'It comes back for as long as the hero stays. There is no run and no Best'],
        ['The first kill', 'Conquers the node and heals the hero to full'],
        ['Gear', `${pct(ATLAS.idle.drop)} per kill, before your bonuses`],
        ['Keys and Booster Packs', 'None. They drop on Notables, in Dungeons and from Landmarks'],
        ['The hero falls', `It waits ${respawnTime(g)} s and comes back with full Health`],
      ] }),
      { head: ATLAS.on ? 'A gauntlet (Notables)' : `A run of ${RUNS.len}`, rows: [
        ['The mob gains a level', ATLAS.on ? `Every ${RUNS.per} fights, all the way through the gauntlet: ${runLevel(RUNS.len) - 1} levels up over ${RUNS.len} fights` : `Every ${RUNS.per} fights, from Lv 1 to Lv ${runLevel(RUNS.len)}`],
        ...(ATLAS.on ? [['Mob Level', 'One scale for the whole Atlas, read from the mob\'s real strength. Two mobs of the same level have the same Health and hits before their traits, and a higher level is always stronger. A guardian\'s level counts its extra Health'] as [string, string]] : []),
        ['Each level', `+${pct(RUNS.hp - 1)} Health and Damage for the mob, and +${pct(RUNS.reward - 1)} Gold and XP from it`],
        ['The hero falls', `It waits ${respawnTime(g)} s and starts again at the first fight with full Health`],
        [ATLAS.on ? 'A clear' : `${RUNS.len}/${RUNS.len}`, 'Full Health, a Clear Bonus and a new run'],
      ] },
      { head: 'Between fights', rows: [
        ['Walk to the next enemy', `${walkTime(g, g.heroes[0]!).toFixed(1)} s`],
        ['Health restored on the way', pct(walkHeal(g))],
      ] },
      when(ATLAS.on, { p: `**Milestones.** The first time a gauntlet reaches fight ${RUNS.milestones.at.join(', ').replace(/, ([^,]*)$/, ' or $1')} (before its last fight), it pays Gold and one sure gear drop from the node. The small diamonds under the run bar on Overview fill in as they are collected.` }),
      when(!ATLAS.on, { p: `**Milestones.** The first time a run on a mob reaches ${RUNS.milestones.at.map(a => `${a}/${RUNS.len}`).join(', ').replace(/, ([^,]*)$/, ' and $1')}, it pays Gold worth ${RUNS.milestones.gold.join(', ').replace(/, ([^,]*)$/, ' and $1')} kills on that mob and one sure gear drop from it. Each mob pays each milestone once. The small diamonds under the run bar on Overview fill in as they are collected.` }),
      when(ATLAS.on, { p: `**Clear Bonus.** A cleared gauntlet of ${RUNS.len} fights gives Gold worth ${Math.round(RUNS.clear.gold * ATLAS.notable.gold * 10) / 10} kills on the mob at its highest level, and a shorter gauntlet gives its share. Every clear gives one sure gear drop from the node.${ZDUNGEONS.some(d => !d.free && zdOpen(g, d.id)) ? ` While a Dungeon that costs a Key is open, a clear of ${RUNS.len} also has a ${fine(RUNS.clear.key * ATLAS.notable.key * keyMult(g))} chance of a Key.` : ''} A small node has no Clear Bonus: its mob pays on every kill.` }),
      when(!ATLAS.on, { p: `**Clear Bonus.** Every ${RUNS.len}/${RUNS.len} gives Gold worth ${RUNS.clear.gold} kills on the mob at its highest level, and one sure gear drop from the mob.${ZDUNGEONS.some(d => !d.free && zdOpen(g, d.id)) ? ` While a Dungeon that costs a Key is open, it also has a ${pct(RUNS.clear.key * keyMult(g))} chance of a Key.` : ''}` }),
      { p: `The furthest a ${ATLAS.on ? 'gauntlet' : 'mob'} has been taken in one run is remembered, for example "Best 12/${RUNS.len}". ${ATLAS.on ? 'A hero sent to another node starts there with **full Health**, and so does a hero that moves on in its route or comes back from the mine. Run Shield only comes from a clear and after a death.' : 'A hero sent to another mob starts a new run there with the Health it has: only a clear and a death give full Health.'} Every hit lands within ${pct(DAMAGE_SPREAD)} above or below its number.` },
      when(vanguardShield(g) > 0, { p: `**Vanguard${CARDS.on ? ' Shield' : ''}** gives a shield of ${pct(vanguardShield(g))} of the hero's Health at the start of a run. It takes the hits first.` }),
    ),
  },
  {
    id: 'atlas', title: 'Atlas', group: 'Basics', icon: 'map', screen: 'atlas', see: ['fights', 'traits', 'gear', 'cards', 'heroes'],
    blurb: 'The map of the world: four kinds of node, talents to raise and the Route Queue.',
    body: g => {
      const count = (size: string): number => ATLAS_NODES.filter(n => n.size === size).length;
      const cardsOpen = cardsUnlocked(g), keys = ZDUNGEONS.some(d => !d.free && zdOpen(g, d.id));
      const held = ATLAS_NODES.filter(n => n.size === 'landmark' && conquered(g, n.id));
      return only<Block>(
        { p: `The world is one map of ${ATLAS_NODES.length} nodes. **Every node is a fight, and a conquered node is a talent** that works for all heroes from then on. You start on ${atlasNode(ATLAS.start).name} and conquer outwards: a node can be attacked when it touches one you hold.` },
        { head: 'Four kinds of fight', rows: only<[string, string]>(
          [`Node · circle · ${count('small')}`, 'One mob at one level. **One kill conquers it**, and after that the same mob comes back for as long as you stay: the place to idle for XP, Gold and gear'],
          [`Notable · double ring · ${count('notable')}`, `A gauntlet of ${gauntlets()} fights on one life, with a mob that grows stronger every ${RUNS.per} fights, for a stronger talent. Keys and Booster Packs drop here`],
          [`Landmark · gold diamond · ${count('landmark')}`, 'One long fight against a guardian or a boss, started by you. It opens something: a screen, a Dungeon, a slot, a hero or the next ring of the map, and it always gives a Booster Pack'],
          when(zdAnyOpen(g), ['Dungeon', 'Rooms and a boss on one life, opened by its Landmark. Relics, Keystones, Scrolls and a chance of a Booster Pack']),
        ) },
        { p: 'One kill conquers a small node, and the first clear conquers a Notable, at step 1 of its talent. **Gold raises the talent**, one step at a time, and every step adds the same again. The first steps are cheap and the last one is dear. Gold is spent here and in The Forge, nowhere else.' },
        { p: '**The small nodes come in tiers.** The nodes of a tier have the same level, so once a hero can take one, it can take them all in a row. The next tier is a clear step up: idle, raise talents and gear, and come back for it.' },
        { head: 'On the map', rows: [
          ['Mint', 'Conquered'],
          ['Gold', 'Raised all the way'],
          ['Red', 'Can be attacked now'],
          ['Dark', 'In the fog'],
          ['A gold arrow', 'You can afford the next step'],
          ['A level under a red node', 'The level of its mob (on a Notable: of its first mob), so a new path can be judged at a glance'],
          ['Steps under a red node', 'On a Notable: the best step a hero has reached in its gauntlet'],
          ['Steps under a mint node', 'The step of its talent'],
          ['DUNGEON under a Landmark', 'It opens a Dungeon, and with it new abilities to buy'],
          ['BOSS under a Landmark', 'One of the four bosses that close a ring'],
          ['A letter', 'A hero stands there'],
          ['#1, #2, #3', 'A hero\'s Route Queue'],
        ] },
        { p: 'You see the nodes you hold and the ones next to them. The rest lies in fog, except the Landmarks, which shine through it. The four rings of the map (Ring 1 to Ring 4) are closed by bosses: the next ring cannot be reached until the boss in front of it has fallen. **A new ring starts with a step up**: its first nodes are clearly stronger than the last ones of the ring before, so raise talents, gear and levels first.' },
        { p: '**Boss Damage** works on every enemy marked BOSS: the guardian or boss of any Landmark on the Atlas, the boss of a Dungeon and a Mine Boss.' },
        { p: `**Route Queue.** Each hero can have up to ${ATLAS.queue} nodes waiting. When the hero conquers the node it is on, it walks on to the next one by itself, also while you are away. A node can be queued when it can be attacked now, or when it touches a node earlier in the queue, even one in the fog. Landmarks cannot be queued. Sending a hero somewhere yourself empties its queue, and on the last node of the route the hero stays and farms. Conquering a small node heals the hero to full, so a queue can clear a whole tier in one go.` },
        { p: `**Farming.** A small node is the place to stand for **XP, Gold and gear**: its mob gives more of both than a Notable's mobs of the same level, and its gear drops at ${pct(ATLAS.idle.drop)} per kill. **A Notable is the place for Keys and Booster Packs**: they drop from its clears and never on a small node${keys ? `. A Key: ${fine(RUNS.clear.key * ATLAS.notable.key * keyMult(g))} for a gauntlet of ${RUNS.len}` : ''}${cardsOpen ? `. A Booster Pack: ${fine(packChance(g, 'notable'))} for a gauntlet of ${RUNS.len}` : ''}${keys || cardsOpen ? ', and a shorter gauntlet its share' : ''}. A Notable's gear comes from its milestones and its Clear Bonus, and Rest, Run Shield, Clear Bonus and Fast Track do the most there.` },
        { p: `**A safety line.** If a hero falls ${ATLAS.retreat} times in a row on a node its queue led it to (on a Notable: without setting a new Best), it walks back to the node it came from and farms on. The nodes that could only be reached through the blocked one leave the queue. A hero you sent yourself keeps trying.` },
        { p: `**Mob Level.** The level in a node's sheet and over the mob in the lane is one scale for the whole map: ${atlasNode(ATLAS.start).name} starts at Lv ${mobLevel(ATLAS.start)}, and every level is +${pct(RUNS.hp - 1)} Health and Damage. The sheet also shows the Hero XP each kill gives (on a Notable: from the first fight of the gauntlet to the last). The top bar's count opens Atlas Bonuses, the sum of all your talents.` },
        { p: `${atlasNode(ATLAS.start).name} falls to the very first kill of the game, which also drops your first weapon.` },
        when(held.length > 0, { head: 'Landmarks you hold', rows: held.map((n): [string, string] => [n.name, n.boss ? 'A boss. The next ring is open' : `Guarded by ${n.guard ?? 'a guardian'}`]) }),
        { p: `${atlasConquered(g)} of ${ATLAS_NODES.length} nodes are yours.` },
      );
    },
  },
  {
    id: 'zones', title: 'Zones and bosses', group: 'Basics', icon: 'map', screen: 'zones', see: ['fights', 'traits', 'gear'],
    blurb: 'Worlds, zones, mobs and the boss that opens the next zone.',
    body: g => only<Block>(
      { p: `A world has zones. A zone has three mobs and one boss. The first mob is open when the zone opens, and **clearing a mob ${RUNS.len}/${RUNS.len} in one run opens the next**. Any mob that is open can be farmed, and what is open stays open.` },
      { head: 'What opens it', rows: openZones(g).flatMap(z => [
        ...z.mobs.slice(1).map((m): [string, string] => [m.name, `${mobBefore(m.id)!.name} ${RUNS.len}/${RUNS.len}`]),
        [z.boss.name, `${z.mobs.at(-1)!.name} ${RUNS.len}/${RUNS.len}`] as [string, string],
      ]) },
      { p: 'A mob that has just opened is too strong to clear. The hero gets a little further every time it grows, and Zones shows the best step for every mob.' },
      { p: 'A boss can be challenged when the last mob of its zone is cleared. One hero fights it in a single attempt from full Health. If the hero dies the attempt is over, and trying again is free.' },
      { p: 'A boss is beaten once and opens the next zone. **The Warden** waits after the last zone and guards the next world.' },
      when(g.heroes.length > 1, { p: 'Heroes can stand anywhere, also on the same mob.' }),
    ),
  },
  {
    id: 'dungeon', title: 'The Spire', group: 'Basics', icon: 'stairs', screen: 'dungeon', see: ['fights', 'zones', 'numbers', 'dungeons'],
    blurb: 'One Guardian at a time. Your record opens the rest of the game.',
    open: () => !LOOP2.on,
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
    id: 'numbers', title: 'Your numbers', group: 'Combat', icon: 'stats', screen: 'hero', see: ['gear', 'xp', 'skills', 'ascension', 'armor', 'cards'],
    blurb: 'How Damage, Health, attack speed and Armor are built.',
    body: g => {
      const asc = ascensionUnlocked(g), tr = masteryUnlocked(g), shop = !CARDS.on && shopUnlocked(g), cards = cardsUnlocked(g), mount = !RUNS.on && mountsUnlocked(g), shield = slotOpen(g, 'shield'), thl = accountOpen(g);
      const build = (...parts: (string | false)[]) => only(...parts).join(' × ');
      return only<Block>(
        { p: 'Gear gives fixed numbers. Everything else multiplies them, so every source keeps mattering.' },
        { rows: only<[string, string]>(
          ['Damage', build(`(${HERO_BASE.damage} + Weapon)`, 'level', !autoLevels() && 'Might', asc && 'ascension', tr && 'trophies', shop && 'Sharpen', cards && 'cards', mount && 'mount', thl && 'Total Hero Levels')],
          ['Health', build(`(${HERO_BASE.health} + Chest)`, 'level', !autoLevels() && 'Vigor', asc && 'ascension', tr && 'trophies', shop && 'Toughen', cards && 'cards', mount && 'mount', thl && 'Total Hero Levels')],
          ['Attack speed', `${HERO_BASE.speed} + Amulet${autoLevels() ? '' : ' + Haste'}${cards ? ', and cards and talents multiply the sum' : '. Added, never multiplied.'}`],
          when(shield, ['Armor', build('Shield', 'level', asc && 'ascension', tr && 'trophies', cards && 'cards')]),
        ) },
        when(!autoLevels(), { p: `**Level** adds +${pct(LEVEL_BONUS)} per level above 1, so a hero at level 11 has +${pct(LEVEL_BONUS * 10)}.` }),
        when(autoLevels(), { p: `**Level** multiplies Damage and Health by itself: there are no points to place. A hero at level 11 has ${times(levelBonus(11).dmg)} Damage and ${times(levelBonus(11).hp)} Health from its level, and every level adds a little more than the one before.` }),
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
        when(shield && !CARDS.on, { p: 'The Shop, skill points and mounts do not change Armor.' }),
        when(shield && CARDS.on && !autoLevels(), { p: `Skill points do not change Armor.${cardOwned(g, 'guard') ? ' The Steel Guard card raises it.' : ''}` }),
        when(shield && autoLevels() && cardOwned(g, 'guard'), { p: 'The Steel Guard card raises it.' }),
        { p: `A hit always does at least ${pct(MIN_HIT)} of its damage, whoever has the Armor.` },
      );
    },
  },
  {
    id: 'crit', title: 'Critical hits', group: 'Combat', icon: 'star', screen: 'hero', see: ['skills', 'armor'],
    blurb: 'Crit chance, crit damage and why crits beat Armor.',
    open: g => (autoLevels() ? g.heroes.some(h => heroStats(g, h).critChance > 0) : g.heroes.some(h => skillOpen(h, 'precision'))),
    body: () => {
      const pr = SKILLS.find(k => k.id === 'precision')!, fe = SKILLS.find(k => k.id === 'ferocity')!;
      if (autoLevels()) return [
        { p: `A crit multiplies a hit. The chance starts at ${pct(CRIT.chance)} and the multiplier at ${times(CRIT.mult)}. Both are raised by talents on the Atlas, by cards and by Gems.` },
        { p: 'A crit is multiplied **before** the enemy\'s Armor is taken off, so a crit gets through where a normal hit is eaten. In the lane a crit is a larger, golden number with an exclamation mark.' },
      ];
      return [
        { p: `A crit multiplies a hit. The chance starts at ${pct(CRIT.chance)} and the multiplier at ${times(CRIT.mult)}. Both come from skill points.` },
        { rows: [
          [pr.name, `+${pct(pr.step)} crit chance per point, up to ${pct(CRIT.chance + pr.step * pr.max)}`],
          [fe.name, `+${fe.step.toFixed(1)} on the multiplier per point, up to ${times(CRIT.mult + fe.step * fe.max)}. Opens at Ascension ${fe.opens}.`],
        ] },
        { p: 'A crit is multiplied **before** the enemy\'s Armor is taken off, so a crit gets through where a normal hit is eaten. In the lane a crit is a larger, golden number with an exclamation mark.' },
      ];
    },
  },

  {
    id: 'rare', title: 'Elites and Golden Mobs', group: 'Combat', icon: 'flame', screen: 'shop', see: ['fights', 'gear', 'chests', 'shop', 'abilities'],
    blurb: 'Rare versions of the mob you are farming.',
    open: g => !RUNS.on && (rareUnlocked(g, 'elite') || rareUnlocked(g, 'golden')),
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
    id: 'xp', title: 'XP and levels', group: 'Heroes', icon: 'hero', screen: 'hero', see: ['skills', 'heroes', 'fights'],
    blurb: 'What a level gives by itself, and where XP comes from.',
    body: g => only<Block>(
      when(!autoLevels(), { p: `Each level adds +${pct(LEVEL_BONUS)} Damage and Health on top of what gear gives, and one skill point. Every level costs about 20% more XP than the one before. **There is no level cap.**` }),
      when(autoLevels(), { p: 'Every level makes the hero stronger **by itself**: more Damage and more Health, multiplied on what gear gives. There are no skill points to place: the Atlas is the talent tree. Every level costs about 20% more XP than the one before. **There is no level cap.**' }),
      when(autoLevels(), { head: 'What a level is worth', rows: [10, 20, 40, 60, 80].map((lv): [string, string] => [`Lv ${lv}`, `${times(levelBonus(lv).dmg)} Damage · ${times(levelBonus(lv).hp)} Health`]) }),
      { p: `A mob gives the same XP to every hero. Stronger mobs give more${ATLAS.on ? `. **The small nodes are the place to level**: their mobs give more XP than a Notable's mobs of the same level. Inside a gauntlet, each level of the mob gives +${pct(RUNS.reward - 1)}` : `, and so does a higher level inside a run: +${pct(RUNS.reward - 1)} for each level of the mob`}.` },
      when(accountOpen(g), { p: `**Total Hero Levels.** The levels of all your heroes added together strengthen the whole account: +${pct(RUNS.thl.power)} Damage and Health for every hero, and +${pct(RUNS.thl.mining)} mining damage, per level. It never goes down, so levelling every hero pays. Right now: ${totalHeroLevels(g)} levels.` }),
    ),
  },
  {
    id: 'skills', title: 'Skill points', group: 'Heroes', icon: 'plus', screen: 'hero', see: ['xp', 'crit'],
    blurb: 'One point per level, yours to place.',
    // Version 92: uden skill points findes artiklen ikke (Hero Level giver sin faste bonus, se XP and levels).
    open: () => !autoLevels(),
    body: () => [
      { p: 'One point per level, placed on the Heroes screen. Points are each hero\'s own and stay where you put them. All six skills are open from the start.' },
      { rows: SKILLS.map((k): [string, string] => [k.name, `${skillStep(k)}, max ${RUNS.skillMax[k.id]}`]) },
      { p: `**Reset points** gives every point back for Gold: ${ASCENSION.respec} Gold per point placed. It cannot be done during a boss attempt.` },
    ],
  },
  {
    id: 'ascension', title: 'Ascension', group: 'Heroes', icon: 'star', screen: 'ascension', see: ['xp', 'skills', 'numbers'],
    blurb: 'Starting over at the level cap, and what it gives.',
    open: ascensionUnlocked,
    body: g => only<Block>(
      { p: 'A hero stops gaining levels at its **level cap**. There it can ascend: it starts over at level 1, stronger than before, with a higher cap.' },
      { p: 'Ascension is each hero\'s own. Nothing is earned by waiting at the cap, so ascend when the hero has done what you wanted it for, like a boss.' },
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
      { head: 'Total Ascensions', rows: [
        ['All heroes', `+${pct(LOOP2.ta.power)} Damage and Health for every ascension, on any hero`],
        ['Mining', `+${pct(LOOP2.ta.mining)} damage per swing for every ascension`],
        ['Now', `${totalAscensions(g)} in total`],
      ] },
      { p: 'Total Ascensions belongs to the account and never drops. The first ascensions of a new hero are quick, so it pays to build every hero up.' },
      { p: `Gear, zones, bosses, Gold and your other heroes are untouched. A hero cannot ascend during a boss attempt${mineOpen(g) ? ', in a Dungeon or while it is in the mine' : ' or in a Dungeon'}.` },
      { head: 'Breakpoints', rows: BREAKPOINTS.map((b): [string, string] => [`Ascension ${b.at}`, `${b.name}. ${b.desc}.`]) },
      { p: 'Breakpoints are each hero\'s own. A new hero starts with the first three skills only.' },
    ),
  },
  {
    id: 'heroes', title: 'More heroes', group: 'Heroes', icon: 'hero', screen: 'hero', see: ['mining', 'xp'],
    blurb: 'What heroes share and what is each hero\'s own.',
    open: g => g.heroes.length > 1,
    body: g => only<Block>(
      { p: 'What you own is shared. What a hero is, is its own.' },
      { rows: [
        ['Shared', `Gear, Gold, ${CARDS.on ? 'your cards and deck' : 'the Shop'}, trophies, cleared mobs${abilitiesUnlocked(g) ? ', Scrolls, ability levels and slots' : ''}${mineOpen(g) ? ', Ore, mining upgrades, the Forge, Gems' : ''} and Total Hero Levels.`],
        ['Each hero\'s own', `Level and XP${autoLevels() ? '' : ', skill points'}${abilitiesUnlocked(g) ? ', what sits in its ability slots' : ''}${keystoneSlot(g) ? ', its Keystone' : ''} and where it stands.`],
      ] },
      { p: `The second hero joined ${ATLAS.on ? `when the Landmark ${atlasNode('hero2').name} was conquered on the Atlas` : `when ${DEPTHS[0]!.boss.name} fell in the mine`}. Either hero can be sent into the mine: mining uses the account's numbers, so it is your choice who farms and who digs.` },
      { p: 'A new hero starts at level 1, but with all the shared gear, so it can stand further in than a new game could.' },
      { p: `**Total Hero Levels** is the sum of all your heroes' levels. Every level gives the whole account +${pct(RUNS.thl.power)} Damage and Health and +${pct(RUNS.thl.mining)} mining damage, so a hero that is levelled is worth more than one left at level 1.` },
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
      return only<Block>(
        { p: 'Gear is **shared by all heroes**. Each slot always uses the best tier you have ever found or merged, so you can never lose power by merging. There is nothing to equip.' },
        { rows: slots.map((sl): [string, string] => [sl.name, gives(sl.id)]) },
        { p: (ATLAS.on ? 'Every node drops one slot at one tier, so you pick the node that drops the slot you need. ' : 'Every mob drops one slot at one tier, so you pick the mob that drops the slot you need. ') + (ATLAS.on ? 'On the Atlas, a tap on a node shows what it drops.' : 'Zones shows what each mob drops.') },
        when(!ATLAS.on, { rows: [['Drop chance per kill', `${pct(BASE_DROP_CHANCE)}, before your bonuses`]] }),
        when(ATLAS.on, { rows: [
          ['A small node', `${pct(ATLAS.idle.drop)} per kill, before your bonuses`],
          ['A Notable', 'One sure drop from every clear and from every milestone'],
          ['A Dungeon', 'One sure drop from every won run'],
        ] }),
        { p: `Bonuses to gear drops are a share of that chance, not percentage points: +10% gear drops turns ${pct(ATLAS.on ? ATLAS.idle.drop : BASE_DROP_CHANCE)} into ${pct((ATLAS.on ? ATLAS.idle.drop : BASE_DROP_CHANCE) * 1.1)}.` },
      );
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
        { p: 'The first step is quick. After that every tier takes a lot more farming, and the outer rings of the Atlas drop higher tiers to help. Nothing merges by itself: you press **Merge** on a tier, or **Merge all** at the top of Gear, which merges every slot from the lowest tier up and passes each new item on to the next tier.' },
      ];
    },
  },
  // ---------- Systems ----------
  {
    id: 'cards', title: 'Cards and Booster Packs', group: 'Systems', icon: 'cards', screen: 'cards', see: ['atlas', 'fights', 'numbers', 'dungeons', 'mining', 'offline'],
    blurb: ATLAS.on ? 'Packs you find, the cards in them, your deck and the sets.' : 'Packs for Gold, the cards in them, your deck and the sets.',
    open: cardsUnlocked,
    body: g => {
      const P = CARDS.price, odds = (o: readonly number[]): string => o.map((v, i) => `${CARD_RARITIES[i]} ${pct(v)}`).join(' · ');
      const sets = CARD_SETS.filter(d => setOpen(g, d.id)), shut = CARD_SETS.length - sets.length;
      const mine = CARD_LIST.filter(d => cardOwned(g, d.id));
      const fx = (list: { stat: Parameters<typeof cardStatText>[0]; value: number }[]): string => list.map(f => cardStatText(f.stat, f.value)).join(', ');
      return only<Block>(
        when(!ATLAS.on, { p: `Gold buys **Booster Packs**, and a pack holds ${CARDS.size} cards. The first copy of a card unlocks it at level 1. Every copy after that is kept on the card.` }),
        when(ATLAS.on, { p: `**Booster Packs are found, not bought.** They drop as you play and wait in your pack storage on Cards until you open them yourself. A pack holds ${CARDS.size} cards. The first copy of a card unlocks it at level 1, and every copy after that is kept on the card.` }),
        when(ATLAS.on, { head: 'Where packs drop', rows: [
          [`A clear on a Notable (a gauntlet of ${RUNS.len} fights)`, fine(packChance(g, 'notable'))],
          ['A shorter gauntlet', 'Its share: half for 10 fights'],
          ['A won run in a Dungeon', fine(packChance(g, 'dungeon'))],
          ['A Landmark, the first time', 'Always one'],
          ['A small node', 'Never'],
        ] }),
        when(ATLAS.on, { p: `A pack that drops is a Standard Pack ${pct(1 - ATLAS.packs.focused)} of the time, and otherwise the own pack of a set that is open. The Starter Pack is opened first. Storage has no limit, and nothing in it is ever lost. You have ${packsStored(g)} unopened and have found ${g.cards.found} in all.` }),
        { head: 'Packs', rows: [
          ['Starter Pack', `Your first pack: ${join(CARDS.starter.cards.map(id => CARD_LIST.find(d => d.id === id)!.name))}${ATLAS.on ? '' : `. ${CARDS.starter.cost} Gold`}`],
          ['Standard Pack', 'Cards from every set that is open'],
          ['A set\'s own pack', ATLAS.on ? 'Only cards from that set, with better odds' : `Only cards from that set, with better odds, for ${P.focus} times the price of a Standard Pack`],
        ] },
        { head: 'Odds for each card', rows: [['Standard Pack', odds(CARDS.odds.standard)], ['A set\'s own pack', odds(CARDS.odds.focused)]] },
        { p: `After ${CARDS.pity} packs in a row with nothing but Commons, the last card of the next pack is **a Rare or better**. Nothing ever raises the chance of an Epic or a Legendary.` },
        when(!ATLAS.on, { p: `**Prices.** Each Standard Pack you buy makes the next one ${pct(P.growth - 1)} dearer for the first ${P.soft} packs, and ${pct(P.late - 1)} dearer after that. A set's own pack always costs ${P.focus} times the Standard Pack of the moment, plus ${pct(P.focusGrowth - 1)} for every pack of that set you have bought.` }),
        { head: 'A card has three layers', rows: [
          ['Passive', 'Works all the time, for every card you own'],
          ['Active, with the bolt', 'Works only while the card sits in your deck'],
          ['Set bonus', 'Works when you own all six cards of a set'],
        ] },
        { p: `**A card never levels by itself.** When enough copies have gathered on it, UPGRADE lights up under the card, and you press it. A tap on a card shows what the next level gives. Both the passive and the active part grow with the level, up to level ${CARDS.maxLevel}.` },
        { head: 'Copies for the next level', rows: [1, 2, 3, 4, 5].map((lv): [string, string] => [`Lv ${lv} → ${lv + 1}`, `${cardNeed(lv)} copies`]) },
        { head: 'The deck', rows: [
          ['Slots', `${CARDS.deck.base} from the start`],
          ...CARDS.deck.bosses.map((b, i): [string, string] => [`Slot ${CARDS.deck.base + i + 1}`, ATLAS.on ? `The Landmark Deck Slot ${CARDS.deck.base + i + 1} on the Atlas` : `When ${BOSSES[b]!.name} has fallen`]),
          ['Saved decks', `${CARDS.deck.presets}, to switch between`],
        ] },
        { p: 'The deck belongs to the account and works for all heroes. Change it whenever you like, except while a hero is in a boss attempt.' },
        { head: 'Sets', rows: sets.map((d): [string, string] => [d.name, `${cardStatText(d.bonus.stat, d.bonus.value)} with all six. ×${CARDS.setTiers[1]} when all six are level ${CARDS.setLevels[1]}, ×${CARDS.setTiers[2]} at level ${CARDS.setLevels[2]}`]) },
        when(shut > 0, { p: `${shut === 1 ? 'One more set opens' : `${shut} more sets open`} as you play.` }),
        when(mine.length > 0, { head: 'Your cards now', rows: mine.map((d): [string, string] => {
          const e = cardEffects(d, cardLevel(g, d.id));
          return [`${d.name} · Lv ${cardLevel(g, d.id)}`, `${fx(e.passive)}. In the deck: ${fx(e.active)}`];
        }) }),
        { p: `A few numbers have limits: the walk between fights never goes below ${CARDS.floor.walk} s, and the wait after a death never below ${CARDS.floor.respawn} s.` },
        { p: 'Every world has its own cards and packs.' },
      );
    },
  },
  {
    id: 'shop', title: 'Shop', group: 'Systems', icon: 'coin', screen: 'shop', see: ['fights', 'rare', 'chests', 'mounts', 'mining', 'dungeons'],
    blurb: 'Upgrades for Gold, for all heroes.',
    open: g => !CARDS.on && shopUnlocked(g),
    body: g => only<Block>(
      { p: 'Gold buys upgrades that apply to all heroes. The first two levels of an upgrade are cheap, and from the third each one is something to save for. There is far more here than you can afford, so buy what helps you most right now.' },
      when(SHOP.some(d => d.section === 'unlocks' && shopShown(g, d.id)), { head: 'Unlocks, bought once', rows: SHOP.filter(d => d.section === 'unlocks' && shopShown(g, d.id)).map((d): [string, string] => [d.name, `${d.desc}. ${fmt(d.cost)} Gold`]) }),
      // En sektion pr. system. En sektion (og en upgrade) står her først, når den kan købes.
      ...([['battle', 'Battle'], ['dungeons', 'Dungeons & Loot'], ['treasure', 'Treasure'], ['mining', 'Mining'], ['account', 'Account']] as [ShopDef['section'], string][])
        .filter(([id]) => shopSectionOpen(g, id) && SHOP.some(d => d.section === id && shopShown(g, d.id)))
        .map(([id, title]): Block => ({ head: `${title}, per level`, rows: SHOP.filter(d => d.section === id && shopShown(g, d.id)).map((d): [string, string] => [d.name, `${shopStep(d)}, max ${d.max}`]) })),
      when(!RUNS.on && shopMiningOpen(g), { head: 'Mining, per level', rows: MINE_UPS.filter(u => u.pay === 'gold').map((u): [string, string] => [u.name, `${MINE_UP_DESC[u.stat]}, max ${u.max}`]) }),
      { p: 'Stride, Recovery, Rest and a few others have a ceiling on purpose, and their last levels are very expensive. Most other upgrades have many levels and reach far past this world.' },
    ),
  },
  {
    id: 'chests', title: 'Chests and Shards', group: 'Systems', icon: 'crate', screen: 'chests', see: ['shop', 'rare', 'abilities', 'dungeons'],
    blurb: 'Chests you open yourself, and the Shards that shape what they give.',
    open: g => !RUNS.on && chestsUnlocked(g),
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
        { p: 'Every enemy a hero meets in a zone has **a small chance to be a chest** instead. One hit picks it up, and it is **kept until you open it** on the Chests screen. Nothing opens on its own, also while you are away. Faster heroes meet more enemies, so they find more chests.' },
        { rows: [
          ['Chance per enemy', `${(chestChance(g) * 100).toFixed(2)}%`],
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
        when(shopSectionOpen(g, 'treasure'), { p: 'In the Shop, Scout raises the chance, Haul the Gold in a chest, Shard Hunter the Shards you find and Chest Stash the storage.' }),
      );
    },
  },
  {
    id: 'abilities', title: 'Abilities', group: 'Systems', icon: 'ability', screen: 'abilities', see: ['traits', 'dungeons', 'shop', 'cards'],
    blurb: 'Skills that fire on their own in a fight, and the Scrolls that level them.',
    open: abilitiesUnlocked,
    body: g => {
      // Alle abilities låses op for Scrolls, så de står her alle sammen med det, de gør.
      const all = abilityList();
      const lv = (id: AbilityId) => Math.max(1, abilityLevel(g, id));
      const locked = all.filter(a => abilityLevel(g, a.id) === 0 && a.price > 0);
      return only<Block>(
        { p: 'Abilities fire **on their own** while a hero fights. An ability only works while it sits in one of the hero\'s slots.' },
        { head: 'What they do now', rows: all.map((a): [string, string] => [a.name, `${ABILITY_DESC[a.id]}. ${abilityText(a.id, lv(a.id))}${abilityLevel(g, a.id) > 0 ? ` (Lv ${abilityLevel(g, a.id)})` : ''}`]) },
        when(locked.length > 0, { head: 'Unlocking', rows: locked.map((a): [string, string] => [a.name, abilityOpen(g, a.id) ? `${abilityPrice(a.id)} Scrolls` : `${abilityPrice(a.id)} Scrolls · ${abilitySource(g, a.id).toLowerCase()}`]) }),
        { p: ATLAS.on
          ? `Power Strike comes with Abilities. **Every other ability is bought for Scrolls**, and they come in steps: ${BURROW.name} opens the first three, and each of the next three Dungeons on the Atlas opens two more. So you choose between a new ability and a level more in the ones you have.`
          : 'Power Strike comes with Abilities. **Every other ability is unlocked for Scrolls**, so you choose between a new ability and a level more in the ones you have.' },
        { list: only(
          `**Power Strike** counts hits across fights, and the hard hit is multiplied before Armor is taken off.`,
          `**Flurry**, **Shield Bash** and **Iron Skin** have cooldowns that only run while the hero is fighting.`,
          'A stunned enemy does not attack, and its Enrage timer stands still.',
          `**Second Wind** works once per boss attempt and once per run in a Dungeon. ${ATLAS.on ? 'On an Atlas node' : 'In the zones'} it has a cooldown of ${ABILITY.wind.cd} seconds.`,
          `**Bloodlust** builds up to ${ABILITY.lust.max} times and starts over in every fight.`,
          `**Iron Skin** is ready from the first moment against a boss. **Execute** is multiplied before Armor is taken off.`,
          `**Rush** and **Plunder** only work ${ATLAS.on ? 'on Atlas nodes' : 'in the zones'}: Rush after a kill, and Plunder on what a kill gives.`,
        ) },
        { head: 'Slots', rows: ABILITY.slots.map((_, i): [string, string] => [`Slot ${i + 1}`, i === 0 ? 'From the start' : ATLAS.on ? `The Landmark Ability Slot ${i + 1} on the Atlas, for all heroes` : `${BOSSES[RUNS.slots[i - 1] ?? 0]!.name}, for all heroes`]) },
        { p: `What sits in the slots is each hero's own, and each hero has **two setups**: one for ${ATLAS.on ? 'the Atlas and bosses' : 'the zones and bosses'} and one for the Dungeons. The second one **follows the first** until you change it on its own tab, and it can be set to follow again. Abilities can be swapped freely while the hero is farming, and two heroes can use the same one.` },
        { head: 'Scrolls', rows: only<[string, string]>(
          when(scavengerChance(g) > 0, [ATLAS.on ? `A clear on a Notable (a gauntlet of ${RUNS.len}; a shorter one its share)` : `A ${RUNS.len}/${RUNS.len} clear in a zone`, `${pct(scavengerChance(g))} chance of 1 (Scroll Scavenger)`]),
          ['A boss, the first time', SCROLLS.boss.slice(0, Math.max(1, openZones(g).length)).join(', ')],
          when(mineOpen(g), ['A Mine Boss, the first time', LOOP2.scrolls.mine.slice(0, g.mine.depth).join(', ')]),
          when(zdAnyOpen(g), ['A run in a Dungeon', ZDUNGEONS.filter(d => zdOpen(g, d.id)).map(d => `${d.name} ${d.scrolls}`).join(', ')]),
          [`${BURROW.name}, the first win`, String(BURROW.bonus ?? 0)],
        ) },
        { p: `Scrolls and ability levels are **permanent and shared** by all heroes. Levels 2 to ${ABILITY.loop2.steepFrom} cost ${ABILITY.cost} × n × n Scrolls. From level ${ABILITY.loop2.steepFrom + 1} every level costs ${ABILITY.loop2.steep} times more on top of that, up to level ${abilityMaxLevel()}.` },
      );
    },
  },
  {
    id: 'mastery', title: 'Mastery', group: 'Systems', icon: 'trophy', screen: 'mastery', see: ['armor', 'gear'],
    blurb: 'Trophies for kills, and the bonus each one gives.',
    open: g => (LOOP2.on ? g.mastery.open : masteryUnlocked(g)),
    body: g => {
      const vis = MASTERY.filter(d => masteryVisible(g, d));
      const mobs = vis.filter(d => d.group === 'mob'), sets = vis.filter(d => d.group === 'set'), acts = vis.filter(d => d.group === 'gear' || d.group === 'ascension');
      const tiers = mobs[0]?.thresholds ?? [];
      return only<Block>(
        { p: 'Trophies give permanent bonuses to all heroes. Tap an active bonus to see the trophies that contribute to it.' },
        { p: 'Select a monster or activity to see how its next tier will change your bonuses. Forecast includes any sets that will reach a new tier at the same time. Choosing a forecast leaves your heroes where they are.' },
        { head: 'Tiers for a mob', rows: tiers.map((n, i): [string, string] => [TIER_NAMES[i] ?? `Tier ${i + 1}`, `${whole(n)} kills`]) },
        { head: 'Per tier', rows: mobs.map((d): [string, string] => [d.name, masteryBonusText(d.bonus, d.step)]) },
        { p: 'A mob with a trait gives the answer to that trait.' },
        when(ATLAS.on, { p: 'A mob stands in the ring where it is first met on the Atlas, and it shows up here as soon as one of its nodes can be attacked.' }),
        when(sets.length > 0, { head: 'Sets, per tier', rows: sets.map((d): [string, string] => [trophyName(d), `${masteryBonusText(d.bonus, d.step)}. Follows the lowest ${ATLAS.on && d.zone ? `tier on its ${setMobs(d).length} mobs` : d.unit}.`]) }),
        when(acts.length > 0, { head: 'Other trophies', rows: acts.map((d): [string, string] => [d.name, `${masteryBonusText(d.bonus, d.step)} per tier, at ${d.thresholds.map(whole).join(', ')} ${d.unit}`]) }),
        { p: 'Trophy Board shows your collection. A Gold trophy counts toward all four tiers.' },
      );
    },
  },
  {
    id: 'dungeons', title: 'Dungeons', group: 'Systems', icon: 'key', screen: 'dungeons', see: ['abilities', 'mining', 'rare', 'traits', 'heroes', 'cards'],
    blurb: 'Rooms and a boss on one life. Relics and Keystones wait inside.',
    open: g => zdAnyOpen(g),
    body: g => {
      const open = ZDUNGEONS.filter(d => zdOpen(g, d.id)), shut = ZDUNGEONS.filter(d => !zdOpen(g, d.id));
      const keyed = open.some(d => !d.free), gate = ZDUNGEONS.find(d => d.opens)!;
      const found = (id: string): boolean => ((g.zd.relics as Record<string, number>)[id] ?? 0) > 0 || !!(g.zd.keystones as Record<string, boolean>)[id];
      return only<Block>(
        { p: `**${BURROW.name}** is the first Dungeon and opens with ${ATLAS.on ? 'its Landmark on the Atlas' : zdGateName(BURROW.id)}. ${ATLAS.on ? 'After that each ring of the Atlas has its own Dungeon, opened by its Landmark.' : 'After that every zone has a Dungeon, opened by its boss.'} A run is **hard rooms and a boss on one Health bar**: nothing heals on the way.${abilitiesUnlocked(g) ? ' Your hero uses its dungeon abilities.' : ''}` },
        { p: `${BURROW.name} **never costs a Key**. After a win it rests for ${(BURROW.cooldown ?? 0) / 60} minutes before it can be run again. Its first win unlocks Abilities.` },
        when(keyed, { p: 'A run in every other Dungeon costs a **Key**, but the Key is **only spent when the boss falls**. If the hero dies or retreats, you keep it.' }),
        when(keyed, { head: 'Keys', rows: only<[string, string]>(
          [ATLAS.on ? 'A kill in a Notable\'s gauntlet' : 'A kill in a zone', `${(RUNS.keys * keyMult(g) * 100).toFixed(2)}%`],
          [ATLAS.on ? `A clear on a Notable (a gauntlet of ${RUNS.len}; a shorter one its share)` : `A ${RUNS.len}/${RUNS.len} clear`, ATLAS.on ? fine(RUNS.clear.key * ATLAS.notable.key * keyMult(g)) : pct(RUNS.clear.key * keyMult(g))],
          when(ATLAS.on, ['A small node', 'Never']),
          [`${zdGateName(gate.id)}, the first time`, `${ZD.keys.gift} Key`],
        ) }),
        when(keyed, { p: 'Keys only drop once a Dungeon that costs one is open, and the same Keys work in every Dungeon of this world. Each hero inside needs its own Key.' }),
        { head: 'Every run gives', rows: open.map((d): [string, string] => [`${d.name} · ${zdRoomCount(d.id)} rooms`, `Gold, one T${d.gear} item (${[...new Set(zoneDef(d.zone).mobs.map(m => slotDef(m.drop.slot).name))].join(', ')})${abilitiesUnlocked(g) && d.scrolls > 0 ? `, ${d.scrolls} Scrolls` : ''}`]) },
        { p: 'On top of that a Dungeon holds **unique drops: Relics and a Keystone**. Every run rolls for each of them, and it is pure luck: nothing makes the next find more likely.' },
        ...open.map((d): Block => ({ head: d.name, rows: [
          ...d.relics.map((id): [string, string] => {
            const r = RELICS.find(x => x.id === id)!;
            return [`${r.name} · ${pct(r.chance)}`, found(id) ? `Yours: ${lineText(relicLine(id, rollOf(g, id)))}` : relicRangeText(id)];
          }),
          ...KEYSTONES.filter(k => k.id === d.keystone).map((k): [string, string] => [`${k.name} · ${pct(k.chance)}`, `Keystone. ${found(k.id) ? lineText(stoneLine(g, k.id)) : keystoneRollText(g, k.id, false)}`]),
        ] })),
        { p: `Relics and Keystones are **rolled**: every find lands somewhere in its range, and high rolls are rare. A find shows its number with the whole range after it, like "+5% Hero XP (3–10%)", and the Drop Table of a Dungeon shows the range of each drop, its chance per run and "Owned +5%" on the ones you have. **Only your best find is kept**, so a higher roll replaces the old one by itself. A find that is not better turns into ${LOOP2.salvage.relic} Scrolls (${LOOP2.salvage.keystone} for a Keystone), so both can be found again and again.` },
        { p: `The colour of the number shows how far up its range it landed: grey in the lower part, blue from ${pct(LOOP2.grades[0]!)} of the way, purple from ${pct(LOOP2.grades[1]!)} and gold from ${pct(LOOP2.grades[2]!)}. A number at the very top of its range is marked MAX.${CARDS.on ? (cardOwned(g, 'polish') ? ' The Relic Polish card sets a floor under every roll, also the ones you already have.' : '') : shopSectionOpen(g, 'dungeons') ? ' Relic Polish in the Shop sets a floor under every roll, also the ones you already have.' : ''}` },
        { p: 'A **Relic** works for all heroes, all the time. The **Relics** screen (Menu, Upgrades) gathers them all: what your collection gives in total, every Relic with its number, its range and the Dungeon it drops in, and Relics you have not found yet from the Dungeons you have opened.' },
        when(keyed, { p: `A **Keystone** changes a rule of the fight. Each hero has **one Keystone slot**${keystoneSlot(g) ? '' : ', which appears when the first Keystone is found'}, and a Keystone sits with one hero at a time. Equip or swap it on the Relics screen while the hero is farming.` }),
        when(keyed, { p: ATLAS.on
          ? `The Dungeons screen keeps a **collection** for each Dungeon. With every unique drop of a Dungeon found, ${pct(ZD.collection)} more Keys drop in that Dungeon's ring of the Atlas.`
          : `The Dungeons screen keeps a **collection** for each Dungeon. With every unique drop of a zone's Dungeon found, ${pct(ZD.collection)} more Keys drop in that zone.` }),
        { p: `Win a Dungeon once and **Auto-Repeat** opens for it. It is a standing order: the hero goes in between two runs whenever it can (a Key, or ${BURROW.name} being rested), also while you are away, and goes back to its mob in between. If the hero dies inside, the order stops.` },
        when(shut.length > 0, { p: `${shut.length === 1 ? 'One more Dungeon opens' : `${shut.length} more Dungeons open`} ${ATLAS.on ? `with ${shut.length === 1 ? 'its Landmark' : 'their Landmarks'} on the Atlas` : `when ${join(shut.map(d => zdGateName(d.id)))} ${shut.length === 1 ? 'falls' : 'fall'}`}.` }),
        { p: 'A run you start yourself takes over the screen until it is over. A run on Auto-Repeat plays on the hero\'s card on Overview.' },
      );
    },
  },
  {
    id: 'mining', title: 'Mining', group: 'Systems', icon: 'pick', screen: 'mining', see: ['forge', 'heroes', 'shop', 'cards', 'dungeons'],
    blurb: 'A hero in the mine, its Floors, Ore, upgrades and the Mine Bosses.',
    open: mineOpen,
    body: g => {
      // Version 90: minen er Floors, og wikien viser kun de åbne (hverken hvor mange der findes, eller hvad et låst Floor giver).
      const depths = DEPTHS.filter(d => depthOpen(g, d.depth)), more = depths.length < DEPTHS.length;
      return only<Block>(
        { p: `A hero can be sent into **the mine** instead of ${ATLAS.on ? 'an Atlas node' : 'a zone'}. There it breaks one vein after another, and every vein gives Ore the moment it breaks.` },
        { p: `The mine is built in **Floors**. Each Floor has its own Ore and its own Mine Boss, and the boss opens the Floor below. The Mining screen shows the Floors you have opened${more ? ' and the next one, locked' : ''}.` },
        { head: 'Your Floors', rows: depths.map((d): [string, string] => [`Floor ${d.depth} · ${d.name}`, `${fmt(g.mine.ores[d.depth - 1] ?? 0)} ${d.name} in stock${mineBossStatus(g, d.depth) === 'defeated' ? ' · cleared' : ''}`]) },
        { p: `Mining uses **the account's numbers**, not the hero's: any hero mines equally well, and a hero earns no XP in the mine. Sending a hero down is a choice between Ore and everything ${ATLAS.on ? 'the Atlas gives' : 'the zones give'}.` },
        { p: `A hero in the mine can be sent **straight to ${ATLAS.on ? 'a node** from the Atlas' : 'a mob** from Zones'}, and can challenge a ${ATLAS.on ? 'Landmark' : 'zone boss'} from there. After a boss attempt, won or lost, it goes back to its vein.${zdAnyOpen(g) ? ' It can also walk **straight into a Dungeon**: it leaves the mine, and goes to its ' + (ATLAS.on ? 'node' : 'mob') + ' when the run is over.' : ''} Only an attempt on a Mine Boss cannot be left.` },
        { head: 'Your mining numbers', rows: [
          ['Damage per swing', fmt(mineDamage(g))],
          ['Swings per second', mineSpeed(g).toFixed(2)],
          ['Ore from a vein', `×${oreYield(g).toFixed(1)}`],
          ['Rich Vein', `${pct(richChance(g))} of veins`],
          ['A Gem in a vein', `${(gemChance(g) * 100).toFixed(2)}%`],
        ] },
        { head: 'Veins', rows: [
          ...depths.map((d): [string, string] => [`${d.name} vein (Floor ${d.depth})`, `${fmt(veinHp(d.depth))} Health. Gives ${d.name}`]),
          ['Rich Vein', `${MINE.rich.hp}× Health, ${MINE.rich.ore}× Ore and ${MINE.rich.gem}× the chance of a Gem`],
          ['Crystal Geode', 'Rare. Always holds a Gem'],
        ] },
        { head: 'Upgrades for Ore', rows: MINE_UPS.filter(u => u.pay === 'ore').map((u): [string, string] => [u.name, `${MINE_UP_DESC[u.stat]}, max ${u.max}`]) },
        { p: `The levels of an upgrade come in bands: the first cost ${DEPTHS[0]!.name} from Floor 1, and each later band costs the Ore of a deeper Floor. A level that needs Ore from a Floor you have not opened shows a lock and that Floor.` + (CARDS.on ? (setOpen(g, 'mining') ? ' The Mining cards add to your mining numbers too.' : '') : ' Four more mining upgrades cost Gold and stand in the Shop.') },
        { p: `Every Floor has a **Mine Boss**, which can be challenged when enough veins are mined on that Floor: the bar on the Floor shows how far you are. The fight has **two parts on one Health bar**: first a barricade of ${MINE.wall.veins} veins, which only your mining numbers can break while the boss hits your hero, and then the boss itself, fought with the hero's own Damage and abilities.` },
        { head: 'Mine Bosses', rows: depths.map((d): [string, string] => [`${d.boss.name} · Floor ${d.depth}`, `${whole(d.veins)} veins mined on the Floor${mineBossStatus(g, d.depth) === 'defeated' ? ' · defeated' : ''}`]) },
        { p: `A Mine Boss opens the next Floor and gives a Gem and Scrolls the first time. It counts as a **Boss**, so Boss Damage works on it.${g.heroes.length > 1 && !ATLAS.on ? ` ${DEPTHS[0]!.boss.name} also brought your second hero.` : ''} Trying again is free.` },
        when(accountOpen(g), { p: `Every hero level, on any hero, adds ${pct(RUNS.thl.mining)} to the damage per swing (Total Hero Levels).` }),
      );
    },
  },
  {
    id: 'forge', title: 'The Forge and Gems', group: 'Systems', icon: 'anvil', screen: 'forge', see: ['mining', 'gear', 'merging', 'crit'],
    blurb: 'Stronger gear for Ore and Gold, and Gems for its Sockets.',
    open: mineOpen,
    body: g => only<Block>(
      { p: '**The Forge** makes all gear in a slot stronger: every item in the slot, on all tiers and for all heroes. Every gear slot has a Forge Level, bought with Ore and Gold, and the line on the slot shows the bonus now and after the next level ("All Weapons: +8% → +12% Damage").' },
      { rows: [
        ['Each level', `+${pct(FORGE.step)} to everything the slot's gear gives`],
        [`Level ${FORGE.socket}`, 'Opens the slot\'s Gem Socket'],
        ...FORGE.caps.filter(c => c[0] > 0).map((c): [string, string] => [`Level ${c[0]}`, `Gear in the slot can be merged up to T${c[1]}`]),
        ['Before that', `Gear in a slot stops at T${FORGE.caps[0]![1]}`],
        ['What it costs', `The first ${FORGE.bands[0]} levels cost ${DEPTHS[0]!.name} from Floor 1 of the mine. Later levels cost the Ore of deeper Floors, and every level costs Gold on top`],
      ] },
      { p: `The three milestones (level ${FORGE.socket}, ${FORGE.caps.filter(c => c[0] > 0).map(c => c[0]).join(' and ')}) always stand under the ten notches of a slot, locked or open. **Merge cap** is the highest gear tier you can combine up to in that slot. Tap the bonus line or Merge cap on the screen for a reminder.` },
      { p: 'A vein can hold a **Gem**, and a Crystal Geode always does. A Gem has a tier from the Floor it was found on and a **roll** in its range, shown as its number with the range after it: "+7.2% Crit damage (4–10%)". Only the best Gem of each kind is kept, so a higher roll replaces the old one by itself, and a find that is not better turns into Ore.' },
      { head: 'Gems', rows: GEMS.map((x): [string, string] => [x.name, `${x.desc}: ${x.tiers.slice(0, Math.max(1, g.mine.depth)).map((_, i) => `T${i + 1} ${gemRange(x.id, i + 1)}`).join(', ')}`]) },
      { p: 'A Gem only works while it sits in an open Socket, and a kind of Gem can only sit in one Socket at a time. Sockets can be changed freely.' },
      { p: `The colour of the number shows how far up its range it landed: grey in the lower part, blue from ${pct(LOOP2.grades[0]!)} of the way, purple from ${pct(LOOP2.grades[1]!)} and gold from ${pct(LOOP2.grades[2]!)}. A number at the very top of its range is marked MAX.` },
    ),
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
    open: g => !RUNS.on && mountsUnlocked(g),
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
      { p: `That means no merges, no boss attempts${ascensionUnlocked(g) ? ' and no ascending' : ''} while you are gone. An attempt that was already running is played to its end.${zdAnyOpen(g) ? ' Auto-Repeat is the exception: a hero with that order keeps running its Dungeon for as long as it can.' : ''}${mineOpen(g) ? ' A hero in the mine keeps mining.' : ''}` },
      { rows: [['Time that counts', `Up to ${+(offlineCap(g) / 3600).toFixed(1)} hours`]] },
      when(!CARDS.on && shopUnlocked(g), { p: 'Offline Cap in the Shop raises it.' }),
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
      { p: 'To take your game with you, use **Export / Import** in Options. Copy save code puts your whole game on the clipboard as text. Paste that code into the field on another browser, device or address and choose Load this save: it replaces the game there, and the time since the code was made counts as time away.' },
      { p: 'On a phone the game can be added to the home screen from the Share menu of the browser. It then opens in full screen like an app. A game on the home screen keeps its own save, so move your game there with a save code.' },
      { p: 'Options shows when the game was last saved, and has Save now and Reset.' },
    ],
  },
];

/**
 * Artikler om det, spillets model har lagt på hylden: The Spire og Bounties i Core Loop 2.0, Elites, kister, mounts og Ascension i 20-mobs runs,
 * og Gold-shoppen, når kortene har afløst den. De viser sig aldrig og tælles ikke blandt dem, der venter.
 */
const shelved = (id: string): boolean =>
  (LOOP2.on && (id === 'dungeon' || id === 'bounties')) || (RUNS.on && (id === 'rare' || id === 'chests' || id === 'mounts' || id === 'ascension')) || (CARDS.on && id === 'shop') || (ATLAS.on ? id === 'zones' : id === 'atlas');
/** Artiklerne, der er åbne nu, og hvor mange der venter. */
export function wikiState(g: GameState): { open: Article[]; hidden: number } {
  const all = ARTICLES.filter(a => !shelved(a.id));
  const open = all.filter(a => !a.open || a.open(g));
  return { open, hidden: all.length - open.length };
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
