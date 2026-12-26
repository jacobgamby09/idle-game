// Små hjælpere til tekst i UI'et.
import { ATLAS, RUNS, abilityGate, abilityOpen, abilityPrice, bossDef, foeLook, isBossId, keystoneDef, relicDef, zdDef, type KeystoneId, type RelicId,
  ABILITIES, ABILITY, BOSSES, BURROW, LOOP2, MINE, bashStun, executeDmg, flurryDmg, lustDmg, plunderDrops, plunderGold, powerMult, rushWalk, skinArmor, windHeal, unlockFloor, zoneDef, zoneOpen, type AbilityId,
  gemDef, gemValue, rollGrade, rollOf, rollValue, stoneValue, type Gem, type GemId, type MineUpDef,
  BOUNTY, BOUNTY_CHAIN, CHEST, CRIT, ENRAGE, MOUNT_CHANCE, OFFLINE_CAP, RARE, SLOTS, STAR, TEMPO, TIER_NAMES, WALK_HEAL, ZONES, bountyDone, chestHero, fmt, gearStat, mobDef, shardValue,
  lureChance, mountChance, parseItem, perkDef, perkEffect, rareUnlocked, shopEffect, skillDef,
  RARITIES, SHARDS, type FloorReward,
  type CardStat,
  type Bounty, type BonusKind, type EnemyStats, type GameState, type ItemKey, type MasteryDef, type PerkId, type ShardId, type ShopId, type SkillId, type SlotId,
} from '../core/index';
import type { IconName } from './Icon.svelte';
import type { Screen } from './screens';

export const slotDef = (slot: SlotId | string) => SLOTS.find(s => s.id === slot)!;

/** Navnene på de figurer, der ikke er en af zonernes ni mobs (Dungeons' egne). */
const LOOK_NAME: Record<string, string> = { 'crypt-skeleton': 'Skeleton', 'crypt-ghoul': 'Ghoul', 'thorn-spriggan': 'Spriggan', 'grove-hornet': 'Hornet', 'ember-drake': 'Ember Drake', 'vault-sentinel': 'Sentinel' };
/**
 * Fjendens navn, som det står over den i banen. En node i Atlas låner en figur, og det er figurens navn, der vises ("Lv 3 Slime" på Slime Glade).
 * En boss og en vogter har deres eget navn.
 */
export function foeName(id: string): string {
  if (isBossId(id)) return bossDef(id).name;
  const look = foeLook(id);
  if (look === id) return mobDef(id).name;
  if (LOOK_NAME[look]) return LOOK_NAME[look]!;
  try { return mobDef(look).name; } catch { return mobDef(id).name; }
}

/** Heltenes farver på de små prikker med forbogstav (Zones og mob-rækkerne): de samme som fjeren på deres dragt i banen. */
export const HERO_PIPS = ['var(--hero)', '#7fb2ff'];

/** "Sword T2" */
export const itemName = (slot: SlotId | string, tier: number) => `${slotDef(slot).item} T${tier}`;
export const itemNameOf = (key: ItemKey) => { const p = parseItem(key); return itemName(p.slot, p.tier); };

/** Det faste tal, en tier giver: "+21 Damage", "+90 Health" eller "+0.30/s attack speed". */
export const bonusText = (slot: SlotId | string, tier: number) => {
  if (tier <= 0) return 'No bonus';
  const p = bonusParts(slot, tier);
  return `${p.value} ${p.label}`;
};
/** Samme tal delt i to, så tallet kan stå stort for sig: "+21" og "Damage", eller "+0.30/s" og "attack speed". */
export const bonusParts = (slot: SlotId | string, tier: number) => {
  const v = gearStat(slot as SlotId, tier);
  return { value: slot === 'amulet' ? `+${v.toFixed(2)}/s` : `+${fmt(v)}`, label: slotDef(slot).effect };
};

export interface EnemyTag { id: 'armor' | 'swift' | 'regen' | 'enrage'; name: string; text: string; hint: string }
/** En fjendes egenskaber som mærker med en kort forklaring: "Armor 12", "Swift", "Regen 3%/s" og "Enrage". */
export function enemyTags(e: EnemyStats): EnemyTag[] {
  const tags: EnemyTag[] = [];
  if (e.armor > 0) tags.push({ id: 'armor', name: 'Armor', text: `Armor ${fmt(Math.round(e.armor))}`, hint: `Takes ${fmt(Math.round(e.armor))} off each of your hits. Hit harder. Attack speed does not help.` });
  if (e.swift) tags.push({ id: 'swift', name: 'Swift', text: 'Swift', hint: 'Attacks twice as often. Your Armor takes a fixed amount off every hit you take.' });
  if (e.regen > 0) tags.push({ id: 'regen', name: 'Regen', text: `Regen ${+(e.regen * 100).toFixed(1)}%/s`, hint: 'Heals while you fight. Kill it fast, or it never goes down.' });
  if (e.enrage) tags.push({ id: 'enrage', name: 'Enrage', text: 'Enrage', hint: `Hits ${Math.round(ENRAGE.step * 100)}% harder for every ${ENRAGE.every} seconds the fight lasts. End it fast.` });
  return tags;
}

/**
 * Hvad n points i en skill giver, fx "+25% Damage", "+0.06 attacks/s" eller "Crit ×1.7".
 * `short` er uden ordene, til det næste tal efter en pil.
 */
export function skillValue(id: SkillId, n: number, short = false, stars = 0): string {
  // Stjerner lægger deres eget tillæg oven i skillens points.
  const k = skillDef(id), v = k.step * n + STAR[id].value * stars;
  if (id === 'haste') return `+${v.toFixed(2)}${short ? '' : ' attacks/s'}`;
  // Ferocity vises som det, et crit ganger slaget med.
  if (id === 'ferocity') return `${short ? '' : 'Crit '}×${(CRIT.mult + v).toFixed(1)}`;
  if (id === 'precision') return `${Math.round(v * 100)}%${short ? '' : ' crit chance'}`;
  return `+${Math.round(v * 100)}%${short ? '' : ' ' + k.desc}`;
}

/** Hvad én stjerne giver i en skill, fx "+10% Damage · +3 max". */
export function starText(id: SkillId): string {
  const k = skillDef(id), v = STAR[id].value, room = `+${STAR[id].max} max`;
  if (id === 'haste') return `+${v.toFixed(2)} attacks/s · ${room}`;
  if (id === 'ferocity') return `+${v.toFixed(1)} crit multiplier · ${room}`;
  if (id === 'precision') return `+${Math.round(v * 100)}% crit chance · ${room}`;
  return `+${Math.round(v * 100)}% ${k.desc} · ${room}`;
}

export const fmtPct = (x: number) => `${Math.round(x * 100).toLocaleString('en-US')}%`;

/** CSS-klasse til tier-mærker: t1 grå, t2 blå, t3 guld, t4 rød, t5 og op violet. */
export const tierClass = (tier: number) => 't' + Math.max(1, Math.min(5, tier));

const BONUS_NAME: Record<BonusKind, string> = {
  damage: 'Damage', health: 'Health', power: 'Damage and Health', speed: 'attack speed',
  // "gear drops" og ikke "loot chance": +2 % af en chance kan læses som procentpoint, mens +2 % drops kun kan betyde 2 % flere.
  loot: 'gear drops', gold: 'Gold', xp: 'XP', pierce: 'Pierce', block: 'Armor',
};
/** En bonus fra mastery som tekst: "+5% Damage" eller "+0.02/s attack speed". */
export const masteryBonusText = (kind: BonusKind, value: number) =>
  kind === 'speed' ? `+${value.toFixed(2)}/s ${BONUS_NAME[kind]}` : `+${Math.round(value * 1000) / 10}% ${BONUS_NAME[kind]}`;
/** Navnet på et trofæs trin: "Bronze", eller "Trophy" for en boss, der kun har ét trin. */
export const masteryTierName = (d: MasteryDef, tier: number) =>
  tier <= 0 ? 'Not yet' : d.thresholds.length === 1 ? 'Trophy' : TIER_NAMES[tier - 1]!;

/** XP-effekten af level-forskellen som "+20% XP" eller "−40% XP". Tom, når helten får fuld XP. */
export const xpEffect = (mult: number) => {
  const pct = Math.round(Math.abs(mult - 1) * 100);
  return pct === 0 ? '' : `${mult > 1 ? '+' : '−'}${pct}% XP`;
};

/** Sekunder som "2.1s". */
/** Hvad en upgrade i Gold-shoppen giver på et bestemt level: "2.4s", "21%" eller "+15%". */
export function shopValue(id: ShopId, level: number): string {
  const e = shopEffect(id, level);
  // Engangskøbene under Unlocks: hvad en Elite og en Golden Mob giver.
  if (id === 'elites') return `Sure drop · ${RARE.elite.kills} kills`;
  if (id === 'goldens') return `${RARE.golden.gold}× Gold`;
  if (id === 'stride') return `${(TEMPO.walk - e).toFixed(1)}s`;
  if (id === 'recovery') return `${(TEMPO.respawn - e).toFixed(TEMPO.respawn % 1 ? 1 : 0)}s`;
  if (id === 'rest') return `${Math.round((WALK_HEAL + e) * 100)}%`;
  // Core Loop 2.0: Scout er en chance pr. møde, og de nye upgrades har deres egne enheder.
  if (id === 'scout' && LOOP2.on) return `${((LOOP2.chest.chance + e) * 100).toFixed(2)}%`;
  if (id === 'scout') return `${+((CHEST.every - e) / 60).toFixed(1)} min`;
  if (id === 'offline') return `${+((OFFLINE_CAP + e) / 3600).toFixed(1)} h`;
  if (id === 'stash') return `+${e} slots`;
  if (id === 'polish') return `${Math.round(e * 100)}%`;
  if (id === 'tracker') return `1 in ${Math.round(1 / (MOUNT_CHANCE + e)).toLocaleString('en-US')}`;
  // Gold Shop 2.0: fart og tid i deres egne enheder, chancer og skjoldet uden plus, og Fast Track som det trin, et run starter på.
  if (id === 'quickness') return `+${e.toFixed(2)}/s`;
  if (id === 'mstride') return `${(MINE.walk - e).toFixed(1)}s`;
  if (id === 'craft') return `−${Math.round(e * 100)}%`;
  if (id === 'radar') return `+${(e * 100).toFixed(1)}%`;
  if (id === 'fasttrack') return `${1 + e}/${RUNS.len}`;
  if (id === 'vanguard' || id === 'scavenger' || id === 'ddrop' || id === 'tempo') return `${Math.round(e * 100)}%`;
  return `+${Math.round(e * 100)}%`;
}

/** En varighed i hele minutter: "45s", "12m", "2h 05m" eller "4h". */
export function duration(seconds: number): string {
  if (seconds < 60) return `${Math.max(0, Math.floor(seconds))}s`;
  const m = Math.floor(seconds / 60), h = Math.floor(m / 60);
  if (!h) return `${m}m`;
  return m % 60 ? `${h}h ${String(m % 60).padStart(2, '0')}m` : `${h}h`;
}

/** Spilletid med sekunder, så den kan ses tælle: "48s", "14m 05s" eller "2h 14m 05s". */
export function playtime(seconds: number): string {
  const t = Math.max(0, Math.floor(seconds)), s = t % 60, m = Math.floor(t / 60) % 60, h = Math.floor(t / 3600);
  const pad = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}h ${pad(m)}m ${pad(s)}s` : m ? `${m}m ${pad(s)}s` : `${s}s`;
}

export const fmtSec =(s: number) => `${Math.max(0, s).toFixed(1)}s`;

// ---------- Bounties ----------
/** Hvad en perk giver på et bestemt level: "+15%", "6 h" eller "1 in 3,200". */
export function perkValue(s: GameState, id: PerkId, level: number): string {
  const e = perkEffect(id, level);
  if (id === 'boss') return `+${Math.round(e * 100)}%`;
  if (id === 'swap') return String(1 + level);
  if (id === 'offline') return `${(OFFLINE_CAP + e) / 3600} h`;
  if (id === 'gilded' || id === 'double') return `${Math.round(e * 100)}%`;
  // Lure lægges til den chance, spilleren har uden den (med Tracker fra shoppen).
  if (id === 'lure') return `1 in ${Math.round(1 / (mountChance(s) - lureChance(s) + e)).toLocaleString('en-US')}`;
  if (id === 'slot') return `${BOUNTY.slots + level} slots`;
  return `${level}/${perkDef(id).max}`;
}

/** Kravet på en perk, der ikke har vist sig endnu. */
export const perkRequirement = (id: PerkId): string =>
  (perkDef(id).opens === 'boss' ? 'First boss ready' : 'Finish Getting started');

/** Skærmen, en opgave løses på, når den kræver et tryk et andet sted end Battle. null, når den bare skal have tid. */
export function bountyGoto(s: GameState, b: Bounty): Screen | null {
  if (b.kind === 'buys') return 'shop';
  // En Elite skal købes i shoppen, før den kan mødes.
  if (b.kind === 'elites') return rareUnlocked(s, 'elite') || bountyDone(s, b) ? null : 'shop';
  if (b.kind === 'merges') return 'gear';
  if (b.kind === 'abilities') return bountyDone(s, b) ? null : 'abilities';
  if (b.kind === 'floor') return bountyDone(s, b) ? null : 'dungeon';
  if (b.kind === 'bossreq' || b.kind === 'attempts') return 'zones';
  // En opgave om en bestemt mob peger kun på Zones, så længe ingen helt står der.
  if (b.kind === 'mob') return bountyDone(s, b) || s.heroes.some(h => h.target === b.ref) ? null : 'zones';
  return null;
}

/** Det korte mærke foran en opgave: "3/12" for kædens trin, ellers pladsens navn. */
export const bountyShort = (b: Bounty, slot: number): string =>
  (b.chain !== undefined ? `${b.chain + 1}/${BOUNTY_CHAIN.length}` : BOUNTY.labels[slot] ?? '');

// ---------- Abilities ----------
export const ABILITY_ICON: Record<AbilityId, IconName> = {
  power: 'apower', flurry: 'aflurry', wind: 'awind', bash: 'abash', lust: 'alust', execute: 'aexecute', rush: 'arush', skin: 'askin', plunder: 'aplunder',
};
export const ABILITY_DESC: Record<AbilityId, string> = {
  power: 'A harder hit that goes through Armor',
  flurry: 'Two quick extra hits on a timer',
  wind: 'A heal when Health runs low',
  bash: 'A hit that leaves the enemy stunned',
  lust: 'Damage that grows in a long fight',
  execute: 'Harder hits on enemies that are nearly down',
  rush: 'A shorter walk after every kill',
  skin: 'Far more Armor for a few seconds',
  plunder: 'More Gold and gear from kills',
};
const pct = (x: number) => `${Math.round(x * 100)}%`;
/** Hvad en ability gør på et level, fx "Every 5th hit ×1.60". `short` er den korte form til skærmen Abilities, hvor pladsen er smal. */
export function abilityText(id: AbilityId, lv: number, short = false): string {
  const A = ABILITY;
  switch (id) {
    case 'power': return `Every ${A.power.every}th hit ×${powerMult(lv).toFixed(2)}`;
    // Omformuleret 28. nov. 2026 (Jacob forstod ikke "2 hits at 55% every 8 s"): hvor tit, hvor mange ekstra slag, hvor hårdt hvert er, og pausen i Regenerating.
    // De ekstra slag kommer oven i heltens egne, som fortsætter i deres egen takt. Tallet er, hvad hvert ekstra slag gør af et normalt slag
    // (55 % Damage, altså ikke minus 55 %), så det vokser med level.
    case 'flurry': return short ? `Every ${A.flurry.cd} s: ${A.flurry.hits} hits × ${pct(flurryDmg(lv))} Damage` : `Every ${A.flurry.cd} s the hero lands ${A.flurry.hits} extra hits on top of its normal ones. Each extra hit deals ${pct(flurryDmg(lv))} Damage. The enemy cannot regenerate for ${A.flurry.pause} s after`;
    case 'wind': return short ? `Below ${pct(A.wind.below)}: heals ${pct(windHeal(lv))}` : `Heals ${pct(windHeal(lv))} below ${pct(A.wind.below)} Health`;
    case 'bash': return short ? `Every ${A.bash.cd} s: stun ${bashStun(lv).toFixed(1)} s` : `Stuns ${bashStun(lv).toFixed(1)} s every ${A.bash.cd} s`;
    case 'lust': return short ? `Per ${A.lust.every} s: +${(lustDmg(lv) * 100).toFixed(1)}%` : `+${(lustDmg(lv) * 100).toFixed(1)}% Damage per ${A.lust.every} s`;
    case 'execute': return short ? `Below ${pct(A.execute.below)}: +${pct(executeDmg(lv))}` : `+${pct(executeDmg(lv))} Damage against enemies below ${pct(A.execute.below)} Health`;
    case 'rush': return short ? `After a kill: walk −${pct(rushWalk(lv))}` : `After a kill ${ATLAS.on ? 'on an Atlas node' : 'in a zone'}, the walk to the next enemy is ${pct(rushWalk(lv))} shorter`;
    case 'skin': return short ? `Every ${A.skin.cd} s: +${pct(skinArmor(lv))} Armor` : `Every ${A.skin.cd} s the hero has +${pct(skinArmor(lv))} Armor for ${A.skin.time} s`;
    case 'plunder': return short ? `+${pct(plunderGold(lv))} Gold · +${pct(plunderDrops(lv))} drops` : `Kills ${ATLAS.on ? 'on Atlas nodes' : 'in zones'} give +${pct(plunderGold(lv))} Gold and +${pct(plunderDrops(lv))} gear drops`;
  }
}
/** Kun tallet, der vokser med level, fx "×1.67". Står efter pilen ved det næste level. */
export function abilityShort(id: AbilityId, lv: number): string {
  switch (id) {
    case 'power': return `×${powerMult(lv).toFixed(2)}`;
    case 'flurry': return pct(flurryDmg(lv));
    case 'wind': return pct(windHeal(lv));
    case 'bash': return `${bashStun(lv).toFixed(1)} s`;
    case 'lust': return `+${(lustDmg(lv) * 100).toFixed(1)}%`;
    case 'execute': return `+${pct(executeDmg(lv))}`;
    case 'rush': return `−${pct(rushWalk(lv))}`;
    case 'skin': return `+${pct(skinArmor(lv))}`;
    case 'plunder': return `+${pct(plunderGold(lv))}`;
  }
}
/** Hvor en ability, der ikke er låst op, kommer fra. Bossens navn står der først, når dens zone er åben. */
export function abilitySource(s: GameState, id: AbilityId): string {
  const a = ABILITIES.find(x => x.id === id)!;
  // Atlas (version 89): abilities åbner gennem de fire Dungeons.
  const gate = abilityGate(id);
  if (gate && !abilityOpen(s, id)) return `Opens with ${zdDef(gate).name}`;
  // Core Loop 2.0: Power Strike kommer med Abilities (Mossy Burrow), og resten låses op for Scrolls.
  if (LOOP2.on) return a.price > 0 ? `${abilityPrice(id)} Scrolls` : BURROW.name;
  if (a.from === 'scrolls') return `${ABILITY.buy} Scrolls`;
  if (a.from === 'floor') return `Floor ${unlockFloor('abilities')}`;
  const b = BOSSES[a.boss!]!;
  return zoneOpen(s, b.zone) ? `Defeat ${b.name}` : `${zoneDef(b.zone).name} boss`;
}

// ---------- kister og Shards ----------
/** Rarity-farverne som CSS-variabler (Normal til Mythic). De samme farver står som hex i chest/art.ts til lærredet. */
export const RARITY_COLOR = ['var(--r1)', 'var(--r2)', 'var(--r3)', 'var(--r4)', 'var(--r5)'] as const;
/** Det, et Floor i dungeonen giver første gang, som korte led: "Rare chest", "+10 Scrolls", "2 Scroll Shards". Scrolls nævnes først, når Abilities er åbne. */
export function floorRewardParts(rw: FloorReward | undefined, scrollsKnown = true): { text: string; color: string }[] {
  const out: { text: string; color: string }[] = [];
  if (!rw) return out;
  if (rw.chest !== undefined) out.push({ text: `${RARITIES[rw.chest]!.name} chest`, color: RARITY_COLOR[rw.chest]! });
  if (rw.scrolls && scrollsKnown) out.push({ text: `+${rw.scrolls} Scrolls`, color: 'var(--scroll)' });
  for (const d of SHARDS) {
    const n = rw.shards?.[d.id] ?? 0;
    if (n > 0 && (d.id !== 'scroll' || scrollsKnown)) out.push({ text: `${n} ${d.name} Shard${n === 1 ? '' : 's'}`, color: 'var(--ink)' });
  }
  return out;
}
/** Hvad en Shard gør, til dens ark. */
export const SHARD_DESC: Record<ShardId, string> = {
  cxp: 'The chest gives far more Chest XP.',
  gold: 'Adds a pile of Gold to the chest.',
  scroll: 'Adds Scrolls to the chest.',
  gear: 'Adds gear drops from the mob your hero is hunting.',
  hero: 'Adds XP for one hero, as kills on its mob.',
  echo: 'The chest may open itself again for free. It can chain.',
};
/** Hvor en Shard findes. */
export const shardSource = (id: ShardId): string => ({
  cxp: 'All mobs',
  gold: 'All mobs · Golden Mobs',
  // Core Loop 2.0 har ingen Floors: der kommer Shards fra et run i en Dungeon i stedet.
  scroll: LOOP2.on ? 'Elites · Dungeons' : 'Elites · Dungeon Floors',
  gear: 'Elites · Bosses',
  hero: `Mobs beyond ${ZONES[0]!.name} · ${LOOP2.on ? 'Dungeons' : 'Dungeon Floors'}`,
  echo: LOOP2.on ? 'Elites · Dungeons' : 'Elites · Dungeon Floors',
})[id];
/** Det, en Shard lægger til i en kiste af en rarity lige nu: "+33 Scrolls", "+15 Sword T1" eller "25% to reopen". */
export function shardText(s: GameState, id: ShardId, rarity: number): string {
  const v = shardValue(s, id, rarity);
  switch (id) {
    case 'cxp': return `+${fmt(v)} Chest XP`;
    case 'gold': return `+${fmt(v)} Gold`;
    case 'scroll': return `+${fmt(v)} Scrolls`;
    case 'gear': { const d = mobDef(chestHero(s).target).drop; return `+${fmt(v)} ${itemName(d.slot, d.tier)}`; }
    case 'hero': return `+${fmt(v)} XP`;
    case 'echo': return `${Math.round(v * 100)}% to reopen`;
  }
}
/** Tid som minutter og sekunder: "12:34". */
export const clock = (seconds: number): string => {
  const t = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};

// ---------- Zone Dungeons: Relics og Keystones ----------
const pc = (v: number): string => `${Math.round(v * 100)}%`;
/** En Relics tekst som skabelon: {v} er tallet. Skabelonen deles af den rullede tekst, intervallet og det farvede tal (RollStat). */
const RELIC_TPL: Record<RelicId, () => string> = {
  charm: () => '+{v} Hero XP',
  bone: () => '+{v} Damage against Armor',
  signet: () => (ATLAS.on ? '+{v} Keys from double-ring nodes' : RUNS.on ? `+{v} Keys from ${RUNS.len}/${RUNS.len} clears` : '+{v} Keys from Elites'),
  fang: () => (RUNS.on ? '{v} chance a kill counts twice for trophies' : '{v} chance a kill counts twice'),
  dew: () => (RUNS.on ? '+{v} healing between fights' : 'Chests arrive {v} faster'),
  cloak: () => 'Abilities recharge {v} faster',
  keyring: () => '{v} chance a run keeps its Key',
};
const relicFill = (id: RelicId, v: number): string => RELIC_TPL[id]().replace('{v}', pc(v));
/** Hvad en Relic giver på et level (mindst 1, så en Relic, der ikke er fundet, viser sit første level). */
export function relicText(id: RelicId, level: number): string {
  const d = relicDef(id);
  return relicFill(id, d.base + d.step * (Math.max(1, Math.min(level, d.max)) - 1));
}
/** Hvad en Keystone gør. Tallene læses fra kernen. */
export function keystoneText(id: KeystoneId): string {
  const k = keystoneDef(id);
  if (id === 'momentum') return `A kill starts the next fight with ${pc(k.value)} of the attack bar filled.`;
  if (id === 'echo') return `+${pc(k.bonus ?? 0)} Damage against enemies below ${pc(k.below ?? 0)} Health. Damage left over from a kill hits the next enemy.`;
  return `Every hit your hero takes throws ${pc(k.value)} of its Armor back at the enemy.`;
}
export const RELIC_ICON = 'relic' as const;

// ---------- Core Loop 2.0: Roll Ranges, Gems og Mining ----------
/** Perfektionens farve for en kvalitet (0 til 1): grå, blå, lilla og guld (LOOP2.grades). */
export const GRADE_COLOR = ['var(--t1)', 'var(--t2)', 'var(--t5)', 'var(--gold)'] as const;
export const gradeColor = (q: number): string => GRADE_COLOR[rollGrade(q)]!;
/** Tap-forklaringerne på The Forge: loftet for merge (Jacobs tekst) og Forge-bonussen. */
export const MERGE_CAP_HINT = 'Highest gear tier you can combine up to in this slot';
export const FORGE_HINT = 'Forge lifts every item in this slot, on all tiers and for all heroes. Each Forge level adds to what the slot\'s gear gives.';
/** En kvalitet som procent: "78%". */
export const rollPct = (q: number): string => `${Math.round(Math.max(0, Math.min(1, q)) * 100)}%`;
// Version 91 (Jacobs valg 6. dec. 2026): et fund vises som i et ARPG, med det rullede tal og hele intervallet i en dæmpet parentes:
// "+5% Hero XP (3–10%)", og i en sætning lige efter tallet: "... with 34% (25–45%) of the attack bar filled." "Roll 74%" og roll-bjælken er væk.
/** En linje med et rullet tal, delt op, så tallet kan farves efter sin kvalitet (RollStat.svelte). */
export interface RollLine {
  /** Teksten før og efter tallet. Et fortegn hører til tallet ("+5%"). */
  pre: string; val: string; post: string;
  /** Hele intervallet, "3–10%". */
  range: string;
  /** En hel sætning: intervallet står lige efter tallet og ikke til sidst. */
  inline: boolean;
  /** Kvaliteten (0 til 1), som farver tallet. */
  q: number;
}
/** Et interval med ét procenttegn: "3–10%". */
const span = (r: readonly [number, number], dec = 0): string => `${+(r[0] * 100).toFixed(dec)}–${+(r[1] * 100).toFixed(dec)}%`;
function split(tpl: string, val: string, range: string, q: number): RollLine {
  const i = tpl.indexOf('{v}');
  let pre = tpl.slice(0, i);
  const post = tpl.slice(i + 3), sign = pre.endsWith('+');
  if (sign) pre = pre.slice(0, -1);
  return { pre, val: (sign ? '+' : '') + val, post, range, inline: post.trimEnd().endsWith('.'), q };
}
/** Linjen som ren tekst: "+5% Hero XP (3–10%)". Uden `range` kun "+5% Hero XP". */
export const lineText = (l: RollLine, range = true): string =>
  (!range ? `${l.pre}${l.val}${l.post}` : l.inline ? `${l.pre}${l.val} (${l.range})${l.post}` : `${l.pre}${l.val}${l.post} (${l.range})`);
/** Om et roll står på toppen af sit interval (mærket MAX). */
export const rollMax = (q: number): boolean => Math.round(q * 100) >= 100;
/** Hvad en Relic giver ved en kvalitet i sin Roll Range, og hele rangen ("3–10%"). */
export const relicRollText = (id: RelicId, q: number): string => relicFill(id, rollValue(relicDef(id).range, q));
export const relicRange = (id: RelicId): string => span(relicDef(id).range);
export const relicLine = (id: RelicId, q: number): RollLine => split(RELIC_TPL[id](), pc(rollValue(relicDef(id).range, q)), relicRange(id), q);
/** En Relics interval som i en Drop Table: "+3–10% Hero XP". */
export const relicRangeText = (id: RelicId): string => RELIC_TPL[id]().replace('{v}', relicRange(id));
const stoneTpl = (id: KeystoneId): string => {
  const k = keystoneDef(id);
  if (id === 'momentum') return 'A kill starts the next fight with {v} of the attack bar filled.';
  if (id === 'echo') return `+{v} Damage against enemies below ${pc(k.below ?? 0)} Health. Damage left over from a kill hits the next enemy.`;
  return 'Every hit your hero takes throws {v} of its Armor back at the enemy.';
};
export const keystoneRange = (id: KeystoneId): string => span(keystoneDef(id).range);
/** En Keystones linje ved en kvalitet (uden `q`: det roll, kontoen har). */
export const stoneLine = (s: GameState, id: KeystoneId, q: number = rollOf(s, id)): RollLine => split(stoneTpl(id), pc(rollValue(keystoneDef(id).range, q)), keystoneRange(id), q);
/** Hvad en Keystone gør med sit nuværende roll (eller hele sit interval, når den ikke er fundet). */
export const keystoneRollText = (s: GameState, id: KeystoneId, found: boolean): string =>
  stoneTpl(id).replace('{v}', found ? pc(stoneValue(s, id)) : keystoneRange(id));
const one = (v: number): string => `${+(v * 100).toFixed(1)}%`;
const GEM_TPL: Record<GemId, string> = {
  ruby: '+{v} Crit damage', topaz: '+{v} Crit chance', emerald: '{v} Leech', sapphire: '+{v} Ability power', amethyst: '+{v} Gold',
};
const gemTier = (id: GemId, tier: number): [number, number] => { const d = gemDef(id); return d.tiers[Math.min(d.tiers.length, Math.max(1, tier)) - 1]!; };
/** Hvad en Gem giver, fx "+7.2% Crit damage". `floor` er gulvet fra Gem Polish. */
export const gemText = (g: Gem, floor = 0): string => GEM_TPL[g.id].replace('{v}', one(gemValue(g, floor)));
/** Hvad en slags Gem kan give på en tier, som et interval ("4–10%"). */
export const gemRange = (id: GemId, tier: number): string => span(gemTier(id, tier), 1);
export const gemLine = (g: Gem, floor = 0): RollLine => split(GEM_TPL[g.id], one(gemValue(g, floor)), gemRange(g.id, g.tier), Math.max(g.q, floor));
/** En slags Gem, der ikke er fundet: "+4–10% Crit damage". */
export const gemRangeText = (id: GemId, tier: number): string => GEM_TPL[id].replace('{v}', gemRange(id, tier));
export const ORE_COLOR = ['#d08a52', '#aab7c8', '#8f7bea'] as const;
/** Hvad en Mining-opgradering gør, og hvad den giver på et level. */
export const MINE_UP_DESC: Record<MineUpDef['stat'], string> = {
  power: 'Damage per swing', speed: 'Swings per second', yield: 'Ore from every vein', rich: 'Chance of a Rich Vein', gem: 'Chance of a Gem',
  crit: 'Critical swings', double: 'Chance of double Ore', breaker: 'Damage to a boss barricade', polish: 'Lowest roll on Gems',
};
export function mineUpValue(d: MineUpDef, level: number): string {
  const v = d.step * level;
  switch (d.stat) {
    case 'power': return `×${Math.pow(1 + d.step, level).toFixed(2)}`;
    case 'speed': return `+${v.toFixed(2)}/s`;
    case 'rich': return `${Math.round((MINE.rich.chance + v) * 100)}%`;
    case 'crit': return `${Math.round(v * 100)}% · ×${(MINE.crit.mult + MINE.crit.step * level).toFixed(1)}`;
    case 'double': case 'polish': return `${Math.round(v * 100)}%`;
    default: return `+${Math.round(v * 100)}%`;
  }
}

// ---------- Cards & Booster Packs ----------
/** Kortenes rarity-farver: Common grå, Rare blå, Epic lilla og Legendary orange (de samme som kisternes). */
export const CARD_COLOR = ['var(--r1)', 'var(--r2)', 'var(--r3)', 'var(--r4)'] as const;
const cardPct = (v: number): string => `${+(v * 100).toFixed(1)}%`;
const CARD_STAT_NAME: Partial<Record<CardStat, string>> = {
  dmg: 'Damage', aspd: 'Attack speed', crit: 'Crit chance', critDmg: 'Crit damage', pierce: 'Pierce', boss: 'Boss damage', cdr: 'Cooldown speed', ap: 'Ability power',
  hp: 'Health', rest: 'Rest healing', armor: 'Armor', xp: 'Hero XP', gold: 'Gold', spoils: 'Bonus Gold', tempo: 'Trophy kills', scrolls: 'Dungeon Scrolls', keys: 'Keys',
  scav: 'Scroll finds', ddrop: 'Double drop', polish: 'Roll floor', freeRun: 'Free runs', ore: 'Ore', mdmg: 'Mining damage', swing: 'Swing speed', rich: 'Rich Veins',
  geode: 'Geodes', dblOre: 'Double Ore', gemFloor: 'Gem floor', pcrit: 'Pick crit', wall: 'Barricade dmg', gemFind: 'Gems', pack: 'Pack drops',
};
/** Det, et kort giver, som en kort linje til selve kortet: "+6% Damage", "−0.15 s Walk" eller "Runs start 3/20". */
export function cardStatText(stat: CardStat, v: number): string {
  if (stat === 'walk') return `−${+v.toFixed(2)} s Walk`;
  if (stat === 'respawn') return `−${+v.toFixed(2)} s Respawn`;
  if (stat === 'veinWalk') return `−${+v.toFixed(2)} s Vein walk`;
  if (stat === 'fast') return ATLAS.frontier ? `+${cardPct(v / RUNS.len)} rare finds` : `Runs start ${Math.round(v)}/${RUNS.len}`;
  if (ATLAS.frontier && stat === 'scav') return `+${+(100 * v / RUNS.len).toFixed(3)}% Scroll finds`;
  if (stat === 'shield') return `${cardPct(v)} Shield`;
  if (stat === 'forgeOre') return `−${cardPct(v)} Forge Ore`;
  if (stat === 'forgeGold') return `−${cardPct(v)} Forge Gold`;
  return `+${cardPct(v)} ${CARD_STAT_NAME[stat] ?? stat}`;
}
/** Kun tallet af det, et kort eller et sæt giver ("+20%"), og kun navnet ("Crit damage"): til steder, hvor de står hver for sig. */
export function cardStatValue(stat: CardStat, v: number): string {
  const text = cardStatText(stat, v), cut = text.indexOf(' ');
  return /^[+−]/.test(text) && cut > 0 ? text.slice(0, cut) : text;
}
export const cardStatName = (stat: CardStat): string => {
  const text = cardStatText(stat, 1), cut = text.indexOf(' ');
  return CARD_STAT_NAME[stat] ?? (/^[+−]/.test(text) && cut > 0 ? text.slice(cut + 1).replace(/^s /, '') : text);
};
/**
 * Mikro-linjen for en stat (version 85): 5 til 9 ord om, hvad den gør. Den står under talentet i Atlas-arket og på kortets ark,
 * og i boblen, når en stat trykkes (hint.svelte.ts). Teksterne skal passe med reglerne i kernen.
 */
export const STAT_HINT: Record<CardStat, string> = {
  dmg: 'More damage on every hit, for all heroes', aspd: 'Heroes attack more often', crit: 'Chance for a hit to be critical', critDmg: 'Critical hits deal more damage',
  pierce: 'Ignores a portion of enemy Armor', boss: 'Extra damage to all Bosses (Atlas Landmarks, Dungeon Bosses & Mine Bosses)', cdr: 'Abilities come back faster', ap: 'Abilities hit and heal harder',
  hp: 'More Health for all heroes', rest: 'HP recovered between fights', walk: 'Shorter walk between two fights', respawn: 'Shorter wait after a hero falls',
  armor: 'Takes more off every hit a hero takes', shield: 'Absorbs damage after a first victory or revival', xp: 'More Hero XP from every kill',
  fast: 'More Keys, Packs and scavenged Scrolls from double-ring nodes', gold: 'More Gold from every kill', spoils: 'Extra bonus Gold from double-ring nodes',
  tempo: 'Chance a kill counts twice for trophies', scrolls: 'More Scrolls from Dungeon runs', keys: 'More Keys from double-ring nodes', scav: 'More Scroll finds on double-ring nodes',
  ddrop: 'Chance a gear drop becomes two', polish: 'Raises the lowest roll on Relics and Keystones', freeRun: 'Chance a Dungeon run costs no Key',
  ore: 'More Ore from every vein', mdmg: 'Harder pickaxe swings in the mine', veinWalk: 'Shorter walk between two veins', swing: 'More pickaxe swings per second',
  rich: 'More Rich Veins, worth triple Ore', geode: 'More Crystal Geodes, each holding a Gem', forgeOre: 'Forge levels cost less Ore', forgeGold: 'Forge levels cost less Gold',
  dblOre: 'Chance a vein gives double Ore', gemFloor: 'Raises the lowest roll on Gems', pcrit: 'Chance for a critical pickaxe swing',
  wall: 'More damage to a Mine Boss barricade', gemFind: 'More Gems found in veins', pack: 'Booster Packs drop more often',
};
/** Statens navn alene, til boblens overskrift. */
const STAT_TITLE: Partial<Record<CardStat, string>> = { shield: 'Shield', fast: 'Fast Track', walk: 'Walk', respawn: 'Respawn', veinWalk: 'Vein walk', forgeOre: 'Forge Ore', forgeGold: 'Forge Gold' };
export const statTitle = (stat: CardStat): string => STAT_TITLE[stat] ?? CARD_STAT_NAME[stat] ?? stat;
/** Heltens egne tal på Heroes: hvad de gør, til boblen. */
export const HERO_STAT_HINT = {
  level: 'Every level makes the hero stronger on its own: more Damage and more Health, multiplied on what gear gives. There are no points to place.',
  damage: 'What each hit deals, before enemy Armor. Gear sets the base, and level, cards and talents multiply it.',
  health: 'How much damage the hero can take. Rest heals a part of it between two fights.',
  speed: 'Hits per second. More hits do not help against Armor, which takes a fixed amount off each one.',
  armor: 'Taken off every hit the hero takes. Strong against Swift enemies, whose hits are small and many.',
  crit: 'The chance for a hit to be critical, and what a critical hit is multiplied by. It is applied before enemy Armor.',
  pierce: 'The share of an enemy\'s Armor that the hero\'s hits ignore.',
  charge: 'The mount multiplies the first hit of every fight.',
  thl: 'The sum of all hero levels. Every level gives the whole account more Damage, Health and Mining damage.',
} as const;
/** Hvad tallet betyder, skrevet ud (til wikien). */
export const CARD_STAT_DESC: Record<CardStat, string> = {
  dmg: 'Damage for all heroes', aspd: 'attack speed, multiplied on what the hero has', crit: 'crit chance', critDmg: 'added to the crit multiplier', pierce: 'of enemy Armor ignored',
  boss: 'Damage against bosses', cdr: 'faster ability cooldowns', ap: 'Ability power', hp: 'Health for all heroes', rest: 'of Health restored between fights',
  walk: 'seconds off the walk between fights', respawn: 'seconds off the wait after a death', armor: 'Armor', shield: 'of Health as a shield after a first victory or revival',
  xp: 'Hero XP', fast: 'rare finds from double-ring nodes', gold: 'Gold from kills', spoils: 'bonus Gold from double-ring nodes', tempo: 'chance that a kill counts twice for trophies',
  scrolls: 'Scrolls from Dungeon runs', keys: 'Keys', scav: 'Scroll finds from double-ring nodes', ddrop: 'chance that a gear drop is two', polish: 'on the lowest roll of Relics and Keystones',
  freeRun: 'chance that a Dungeon run costs no Key', ore: 'Ore from veins', mdmg: 'mining damage', veinWalk: 'seconds off the walk between veins', swing: 'swings per second',
  rich: 'chance of a Rich Vein', geode: 'more Crystal Geodes', forgeOre: 'off the Ore cost in The Forge', forgeGold: 'off the Gold cost in The Forge', dblOre: 'chance of double Ore',
  gemFloor: 'on the lowest roll of Gems', pcrit: 'pickaxe crit chance', wall: 'damage against a Mine Boss barricade', gemFind: 'more Gems in veins',
  pack: 'more Booster Pack drops',
};

/**
 * En zones navn, som spilleren ser det. På Atlas hedder de tre gamle zoner Ring 1 til 3 (version 89, Jacobs ønske efter den første store playtest):
 * zonenavnene (Meadow, Forest, Caves) er kun baggrunde i banen, og alt, spilleren læser, taler om Atlas og dets ringe.
 */
export function zoneLabel(zoneId: string): string {
  const i = ZONES.findIndex(z => z.id === zoneId);
  return ATLAS.on && i >= 0 ? `Ring ${i + 1}` : zoneDef(zoneId).name;
}
/** Et trofæs navn. Zonernes sæt hedder "Ring 1 set" på Atlas. */
export const trophyName = (d: MasteryDef): string => (ATLAS.on && d.group === 'set' && d.zone ? `${zoneLabel(d.zone)} set` : d.name);
/** Forklaringen bag BOSS-mærket: det står på alle fjender, hvor Boss Damage virker. */
export const BOSS_HINT = 'Boss Damage works on this enemy. It counts against every Atlas Landmark, Dungeon Boss and Mine Boss.';
