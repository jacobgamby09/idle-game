import {
  abilitiesUnlocked, abilityRun, abilityTuning, bashStun, bossScrolls, executeDmg, fillSlots, flurryDmg, gainScrolls, guardScrolls, loadout, lustDmg,
  plunderDrops, plunderGold, powerMult, rushWalk, skinArmor, syncAbilities, windHeal,
} from './ability';
import { CHEST_ENEMY, chestChance, chestDue, chestInLane, collectChest, firstChestDue, grantChest, grantShards, isChestEnemy, shardDrops } from './chest';
import {
  ABILITY, CHEST, type AbilityId, type ShardId,
  BOSSES, DAMAGE_SPREAD, DUNGEON, DUNGEON_UNLOCKS, ENRAGE, MIN_HIT, RARE, RARE_KINDS, bossDef, enrageMult, floorDef, floorEnemyId, floorRooms, isFloorEnemy, isRareKind, mobAfter, mobDef, roomKey, xpMult,
  FLOOR_PREFIX, type DungeonUnlockId, type EnemyStats, type FloorDef, type RareKind,
  KEYSTONES, RELICS, SHARDS, ZD, ZDUNGEONS, ZONES, isZdEnemy, keystoneDef, zdDef, zdEnemy, zdEnemyId, type KeystoneId, type RelicId, type SlotId, type ZdId,
  BURROW, LOOP2, isMineBoss, isVein, mineBossDef, zdRoomCount, type VeinKind,
  RUNS, idleMob, runDmg, runHp, runLen, runLevel, runReward, type MobDef,
  ATLAS, isBossId, type PackId, type PackSource,
} from './data';
import { advanceQueue, atlasNode, isAtlasNode, conquer, keyDungeon, nodeOfBoss, routeFail } from './atlas';
import { addItems } from './gear';
import { xpBoost } from './ascension';
import { addHero, gainXp, heroStats, type HeroStats } from './hero';
import { addMastery, hasMastery, masteryBonus } from './mastery';
import { autoFill } from './skills';
import { cardFx, dropPack, stockPack } from './cards';
import { bossDamageMult, doubleDropChance } from './perks';
import { gainMount, isMountEnemy, mountChance, mountDef, mountEnemyId, mountFor, mountsUnlocked, wardenMount } from './mount';
import { rand, randRange } from './rng';
import { mineBossLose, mineBossWin, mineSpawn, mineWalk, openMine, tickVein } from './mining';
import { boneMult, cooldownSpeed, keepRoll, relicValue, rollOf, rollQuality, stoneValue, zdCollected, zdOpenFor, zdUniques } from './relics';
import { clearSpoils, dungeonGreed, goldMult, keyMult, masteryTempo, rareChance, respawnTime, runStart, scavengerChance, studyMult, vanguardShield, walkHeal, walkTime } from './shop';
import { itemKey, type Fight, type Gem, type GameState, type Hero, type ItemKey } from './state';

/** Hændelser fra kampen. UI'et bruger dem til flydende tal, toasts og lyd. */
export type GameEvent =
  /** `weak` er sat, når fjendens Armor tog mere end halvdelen af slaget, `crit`, når slaget var kritisk, og `charge`, når det var mountets Charge. */
  /** `ability` er sat, når slaget kom fra en ability (Power Strike, Flurry eller Shield Bash), og `leech` er det liv, slaget gav helten (Emerald). */
  | { t: 'hit'; hero: string; dmg: number; weak?: true; crit?: true; charge?: true; ability?: AbilityId; leech?: number }
  /** En kiste er fundet i banen. `rarity` er rullet nu, `stored` er, om der var plads på lageret, og `first` er sat ved den allerførste. */
  | { t: 'chest'; hero: string; rarity: number; stored: boolean; first?: true }
  /** Et kill gav en Shard (se chest.ts). */
  | { t: 'shard'; hero: string; id: ShardId }
  /** Et mount er på vej ind i banen som det næste møde. */
  | { t: 'mountSeen'; hero: string; mount: string }
  /** Et mount er fanget (level 1) eller har fået et nyt level, i banen eller fra en warden. */
  | { t: 'mount'; hero: string; mount: string; level: number; from: 'battle' | 'warden' }
  /** En boss med Enrage er blevet stærkere. `stacks` er antallet af gange, det er sket i kampen. */
  | { t: 'enrage'; hero: string; stacks: number }
  /** `shield` er den del af slaget, Vanguards skjold tog (hele slaget, når den er lig `dmg`). */
  | { t: 'hurt'; hero: string; dmg: number; shield?: number }
  /** `xp` er det, helten faktisk fik, efter level-forskellen og XP-boostet fra ascension er regnet med. */
  /** `double` er sat, når droppet blev til to (perken Double drop), og `rare`, når mobben var en Elite eller en Golden Mob. */
  /** 20-mobs runs: `lv` er mobbens level i runnet, og `step` trinnet (1 til 20). */
  | { t: 'kill'; hero: string; mob: string; xp: number; gold: number; drop: ItemKey | null; double?: true; rare?: RareKind; lv?: number; step?: number }
  /** 20-mobs runs: et run er klaret 20/20. Her står Clear Bonussen: Gold, det sikre gear-drop, og om den gav en Key og Scrolls. `first` er sat, første gang mobben klares. */
  | { t: 'clear'; hero: string; mob: string; first?: true; gold: number; drop: ItemKey; double?: true; key?: true; scrolls: number }
  /** En mini-milestone (5/20, 10/20 eller 15/20) er nået for første gang på mobben: en bunke Gold og ét sikkert gear-drop. */
  | { t: 'milestone'; hero: string; mob: string; step: number; gold: number; drop: ItemKey; double?: true }
  | { t: 'levelUp'; hero: string; level: number }
  /** Sendes af UI'et, når spilleren ascender en helt (se ascension.ts). `level` er heltens ascension bagefter. */
  | { t: 'ascend'; hero: string; level: number }
  /** En mekanik er blevet låst op: et floor i dungeonen er klaret (eller det første mount er fanget). */
  | { t: 'unlock'; feature: 'ascension' | 'mastery' | 'shop' | 'mounts' | 'bounties' | 'abilities' | 'chests' | 'dungeons' }
  /** Core Loop 2.0: Mining er åbnet (første sejr i intro-dungeonen). */
  | { t: 'mineOpen' }
  /** En Zone Dungeon er åbnet, fordi zonens boss faldt. */
  | { t: 'zdOpen'; id: ZdId }
  /** Et floor i dungeonen er klaret. `first` er sat, første gang det sker: kun da giver det Gold, XP og (for en vogter) Scrolls. */
  | { t: 'floor'; hero: string; floor: number; guard?: true; first?: true; gold: number; xp: number; scrolls: number }
  /** Floor-modellen: et rum på et Floor er klaret (ikke Guardianen: den giver `floor`). */
  | { t: 'room'; hero: string; floor: number; room: number }
  /** Second Wind har helet helten. */
  | { t: 'wind'; hero: string; heal: number }
  /** Iron Skin slår til: heltens Armor er højere et øjeblik. */
  | { t: 'skin'; hero: string }
  /** En ability er låst op (fra et floor eller en boss). */
  | { t: 'ability'; id: AbilityId }
  /** Et floor har åbnet noget (se DUNGEON_UNLOCKS). Sendes for alle mærker, også dem, der ikke er bygget endnu. */
  | { t: 'floorUnlock'; floor: number; id: DungeonUnlockId }
  /** En ny helt har sluttet sig til (fra et floor i dungeonen). */
  | { t: 'recruit'; hero: string }
  /** Et forsøg i dungeonen er slut, fordi helten døde eller trak sig. `reached` er det sidste floor, den klarede, og `from` det, den startede på. */
  /** Floor-modellen: `won` er sat, når forsøget sluttede med, at Floor'ets Guardian faldt, og `room` er det sidste rum, der blev klaret. */
  /** Enkelt-bosser: `boss` er andelen af bossens liv, der var tilbage, da et tabt forsøg sluttede. */
  | { t: 'dungeonEnd'; hero: string; reached: number; from: number; record: boolean; left?: true; won?: true; room?: number; boss?: number }
  /** En mob er åbnet af kills på zonens forrige mob (se mobOpen i zones.ts). */
  | { t: 'mobOpen'; mob: string }
  /** Et trofæ har nået et nyt trin (se mastery.ts). */
  | { t: 'trophy'; id: string; tier: number }
  /** Et drop gav en ny bedste tier i en slot. (En merge returnerer den nye tier direkte.) */
  | { t: 'newTier'; slot: string; tier: number }
  /** `rare` er sat, når det var en Elite eller en Golden Mob, der fældede helten. */
  /** 20-mobs runs: `step` er det trin i runnet, helten faldt på. */
  | { t: 'death'; hero: string; rare?: RareKind; step?: number }
  /** En Key til Zone Dungeons er fundet i en zone. */
  | { t: 'key'; hero: string }
  /** Et run i en Zone Dungeon er slut. `won` er sat ved sejr: så står lootet her (Relics, der blev fundet, med deres nye level, og en Keystone). */
  /** Core Loop 2.0: en Relic og en Keystone har et roll (`q`, kvaliteten 0 til 1), og `best` er sat, når fundet er det første eller bedre end det, man havde. */
  | { t: 'delve'; hero: string; id: ZdId; room: number; won?: true; gold: number; scrolls: number; gear?: ItemKey; shard?: ShardId; relics: { id: RelicId; level: number; q?: number; best?: boolean; was?: number }[]; keystone?: KeystoneId; stone?: { q: number; best: boolean; was?: number }; free?: true }
  /** En åre i minen er flækket (se mining.ts). `kept` er, om en Gem var bedre end den, man havde (ellers blev den til Ore). */
  | { t: 'vein'; hero: string; depth: number; kind: VeinKind; ore: number; gem?: Gem; kept?: boolean; double?: boolean }
  /** Et forsøg mod en Mine Boss er slut. Ved et tab er `wall` de årer, der stod tilbage i barrikaden, og `left` andelen af bossens liv. */
  | { t: 'mineBoss'; hero: string; boss: string; won: boolean; wall?: number; left?: number; gem?: Gem; kept?: boolean }
  /** Atlas: en node er erobret (det første clear, eller den første sejr over en Landmark-nodes vogter). Dens talent virker, og dens naboer kan angribes. */
  | { t: 'conquer'; hero: string; node: string }
  /** Atlas, rute-køen: helten er gået videre til den næste node i sin kø. `left` er, hvor mange der er tilbage i køen. */
  | { t: 'route'; hero: string; node: string; left: number }
  /** Atlas, rute-køens sikkerhedsline: helten gik tilbage fra en node i sin kø, som den blev ved med at falde på. */
  | { t: 'retreat'; hero: string; node: string; to: string }
  /** Atlas: en Booster Pack er droppet og ligger på lageret. `from` er, hvor den kom fra. */
  | { t: 'pack'; hero: string; pack: PackId; from: PackSource }
  | { t: 'bossWin'; hero: string; boss: string }
  | { t: 'bossLose'; hero: string; boss: string };


/** Fjenden, helten møder i dungeonen: floor'et, eller rummet på Floor'et i Floor-modellen. */
export const dungeonEnemyId = (f: Fight): string =>
  f.delve ? zdEnemyId(f.delve, f.room ?? 1) : floorEnemyId(DUNGEON.floors.on ? roomKey(f.floor, f.room ?? 1) : f.floor);
/** Fjenden i det rum, helten står i i dungeonen. */
export const dungeonFoe = (f: Fight): FloorDef => (f.delve ? { ...zdEnemy(dungeonEnemyId(f)), floor: 0, xp: 0 } : floorDef(floorOf(dungeonEnemyId(f))));
/** Om helten står ved starten af det stykke, der skal klares på ét liv (en blok, eller et Floor i Floor-modellen). */
const blockStart = (f: Fight): boolean => (f.delve || DUNGEON.floors.on ? (f.room ?? 1) === 1 : (f.floor - 1) % DUNGEON.guardEvery === 0);

/** Floorets nummer for en fjende i dungeonen, fx 12 for 'floor:12'. */
export const floorOf = (id: string): number => Number(id.slice(FLOOR_PREFIX.length));

/** Tal for en mob, en boss eller et floor i dungeonen. */
export function enemyStats(id: string): EnemyStats & { name: string } {
  if (isFloorEnemy(id)) return floorDef(floorOf(id));
  if (isZdEnemy(id)) return zdEnemy(id);
  if (isMineBoss(id)) return mineBossDef(id);
  return isBossId(id) ? bossDef(id) : mobDef(id);
}
/** Om Boss damage fra Bounties gælder mod denne fjende: bosser, wardens og dungeonens vogtere. */
const isBossLike = (id: string): boolean => isBossId(id) || isMineBoss(id) || (isFloorEnemy(id) && floorDef(floorOf(id)).guard) || (isZdEnemy(id) && zdEnemy(id).guard);

/** Et slag efter et fast fradrag (fjendens Armor eller heltens egen, `block`). Det gør altid mindst MIN_HIT af sin skade. */
export const soak = (dmg: number, flat: number): number => Math.max(dmg - flat, dmg * MIN_HIT);

/** `rare` gør mobben til en Elite eller en Golden Mob: samme mob med sit liv ganget op (skaden ganges i kampen). */
/** `lv` er mobbens level i et 20-mobs run: det ganger dens liv (og i kampen dens Armor og skade). */
export function spawn(f: Fight, id: string, rare?: RareKind, lv?: number): void {
  const e = enemyStats(id), hp = e.hp * (rare ? RARE[rare].hp : 1) * (lv ? runHp(lv) : 1);
  f.enemy = { id, hp, maxHp: hp, atk: 0, t: 0, hits: 0 };
  if (rare) f.enemy.rare = rare;
  if (lv) f.enemy.lv = lv;
  // Overkill Echo: skaden, der var til overs i det forrige drab, rammer fjenden, når den kommer ind. Den kan falde af den alene (så tæller drabet i næste tick).
  if (f.echo) { f.enemy.hp = hp - f.echo; f.echo = 0; }
  f.phase = 'fight';
  // Momentum Strike: efter et drab starter kampen med en del af angrebsbjælken fyldt.
  f.atk = f.head || 0;
  f.head = 0;
  if (f.ab) {
    // Bloodlust bygges op forfra i hver kamp, og Second Wind er klar igen i et nyt bossforsøg og i en ny blok i dungeonen.
    f.ab.lust = 0;
    if (f.mode === 'boss' || f.mode === 'mine' || (f.mode === 'dungeon' && blockStart(f))) f.ab.windUsed = false;
    // Iron Skin er klar fra første øjeblik mod en boss.
    if (isBossLike(id)) { f.ab.skin = ABILITY.skin.cd; f.ab.skinOn = 0; }
  }
}

/** Starter turen mod det næste møde. Her afgøres det også, om mødet er worldens mount eller en kiste i stedet for heltens mob. */
function walk(s: GameState, h: Hero, ev?: GameEvent[]): void {
  const f = h.fight;
  // I minen går helten til den næste åre (mining.ts).
  if (f.mode === 'mine') { mineWalk(s, h); return; }
  f.enemy = null;
  f.phase = 'walk';
  f.rush = 0;
  // I Floor-modellen er turen mellem to rum kort og fast, uanset Stride og mount.
  f.timer = f.delve ? ZD.walk : f.mode === 'dungeon' && DUNGEON.floors.on ? DUNGEON.floors.walk : walkTime(s, h);
  f.atk = 0;
  f.next = null;
  if (f.mode !== 'farm') return;
  if (RUNS.on) {
    // 20-mobs runs: der er ingen sjældne møder i banen (mounts, kister, Elites og Golden Mobs er sat på pause).
    // Den stående ordre gælder mellem to runs, så et run ikke afbrydes midtvejs.
    if (!f.run && h.auto && autoReady(s, h)) startDelve(s, h, h.auto);
    return;
  }
  // Auto-Repeat er en stående ordre: er der en Key, går helten ind i sin Dungeon i stedet for mod sin mob.
  if (h.auto && autoReady(s, h) && startDelve(s, h, h.auto)) return;
  // Ét slag med terningen afgør mødet: først det sjældne mount, så en Elite eller en Golden Mob, ellers heltens mob.
  // En kiste hænger ikke på terningen: den kommer på sin egen timer og går forud for alt andet end mountet (chestDue i chest.ts).
  const m = mountFor(s, h.target), mount = m ? mountChance(s) : 0, r = rand(s);
  if (m && r < mount) {
    f.next = mountEnemyId(m.id);
    ev?.push({ t: 'mountSeen', hero: h.id, mount: m.id });
  } else if (chestDue(s)) {
    f.next = CHEST_ENEMY;
  } else {
    let at = mount;
    if (LOOP2.on) {
      // Core Loop 2.0: kisten er en chance pr. møde (og den allerførste kommer med sikkerhed efter de første kills). Der er højst én i banerne ad gangen.
      const c = chestChance(s), due = firstChestDue(s) || r < at + c;
      if (due && !chestInLane(s)) { f.next = CHEST_ENEMY; return; }
      if (r < at + c) return;
      at += c;
    }
    for (const kind of RARE_KINDS) {
      at += rareChance(s, kind);
      if (r < at) { f.next = kind; break; }
    }
  }
}

/** Giver et mount eller løfter dets level, og melder det. */
function grantMount(s: GameState, h: Hero, id: string, from: 'battle' | 'warden', ev?: GameEvent[]): void {
  const had = mountsUnlocked(s), mount = mountDef(id).id;
  const level = gainMount(s, mount, h);
  if (!level) return;
  ev?.push({ t: 'mount', hero: h.id, mount, level, from });
  if (!had) ev?.push({ t: 'unlock', feature: 'mounts' });
}

/** Fremskriver én helts kamp med dt sekunder. */
export function tickHero(s: GameState, h: Hero, dt: number, ev?: GameEvent[]): void {
  const hs = heroStats(s, h);
  const f = h.fight;
  if (f.hp > hs.maxHp) f.hp = hs.maxHp;
  if (f.ab && f.ab.wind > 0) f.ab.wind -= dt * cooldownSpeed(s);

  if (f.phase === 'dead') {
    f.timer -= dt;
    if (f.timer <= 0) {
      f.hp = hs.maxHp;
      // 20-mobs runs: et nyt run starter med fuldt liv og Vanguards skjold.
      if (RUNS.on && f.mode === 'farm') f.shield = hs.maxHp * vanguardShield(s);
      walk(s, h, ev);
    }
    return;
  }

  if (f.phase === 'walk') {
    // Helingen er en fast andel pr. tur, fordelt over turen. I dungeonen heler helten ikke mellem floors (DUNGEON.rest).
    const rest = f.mode === 'dungeon' ? DUNGEON.rest : 1;
    // Helingen er fast pr. tur, også når Rush har gjort turen kortere.
    if (rest > 0) f.hp = Math.min(hs.maxHp, f.hp + hs.maxHp * walkHeal(s) * rest * (dt / (walkTime(s, h) * (1 - (f.rush ?? 0)))));
    f.timer -= dt;
    if (f.timer <= 0) {
      if (f.mode === 'mine') {
        // Minen: åren, turen førte til, står nu i banen.
        const vein = f.next;
        f.next = null;
        if (vein) mineSpawn(f, vein);
        else mineWalk(s, h);
        return;
      }
      if (f.mode === 'farm' && isRareKind(f.next)) {
        // En Elite eller en Golden Mob er heltens egen mob i en sjælden udgave, og den kæmper som en mob.
        spawn(f, h.target, f.next);
      } else if (f.mode === 'farm' && f.next) {
        // Et mount eller en kiste står stille og slår ikke igen. Ét slag er nok.
        f.enemy = { id: f.next, hp: 1, maxHp: 1, atk: 0, t: 0, hits: 0 };
        f.phase = 'fight';
        f.atk = 0;
      } else {
        // 20-mobs runs: heltens mob møder den på det level, trinnet i runnet giver. Et nyt run starter på 1/20 (eller længere inde med Fast Track).
        // Et idle-spot (en lille node på Atlas) har intet run: det samme mob på sit ene level kommer igen og igen.
        const runs = RUNS.on && f.mode === 'farm', idle = runs && idleMob(h.target);
        if (idle) f.run = 0;
        else if (runs && !f.run) f.run = runStart(s, h.target);
        spawn(f, f.mode === 'boss' && f.boss ? f.boss : f.mode === 'dungeon' ? dungeonEnemyId(f) : h.target, undefined, runs ? (idle ? 1 : runLevel(f.run!, h.target)) : undefined);
      }
      f.next = null;
    }
    return;
  }

  const e = f.enemy;
  if (!e) { walk(s, h, ev); return; }
  if (isMountEnemy(e.id)) {
    f.atk += hs.speed * dt;
    if (f.atk >= 1) {
      grantMount(s, h, e.id, 'battle', ev);
      walk(s, h, ev);
    }
    return;
  }
  if (isChestEnemy(e.id)) {
    f.atk += hs.speed * dt;
    if (f.atk >= 1) {
      // Kisten lægges på lageret med sin rarity. Den åbnes ikke her: det gør spilleren selv på skærmen Chests.
      collectChest(s, h, ev);
      walk(s, h, ev);
    }
    return;
  }
  if (isVein(e.id)) {
    // Minen: helten hakker på åren med kontoens Mining-tal. I et forsøg mod en Mine Boss er årerne barrikaden, og bossen slår imens.
    const r = tickVein(s, h, hs, dt, ev);
    if (r === 'dead') die(s, h, ev);
    else if (r === 'broken') walk(s, h, ev);
    else if (r === 'boss') {
      // Barrikaden er væk: bossen træder frem, og helten kæmper videre med sine kamptal og det liv, den har tilbage.
      spawn(f, f.boss!);
      f.enemy!.atk = f.foeAtk ?? 0;
    }
    return;
  }
  const def = enemyStats(e.id);
  // Heltens abilities, eller null, når den ingen har (eller systemet er slået fra): så er kampen præcis som uden dem.
  const ab = loadout(s, h), run = ab ? abilityRun(f) : null;

  // Shield Bash: fjenden står stille. Den slår ikke, og Enrage-uret står stille imens.
  const stunned = Math.min(dt, e.stun ?? 0);
  if (stunned > 0) e.stun = e.stun! - stunned;
  const live = dt - stunned;

  // Regenerating: fjenden heler hele tiden, så helten skal slå hurtigere, end den heler. Flurry stopper den et øjeblik.
  const calm = Math.min(dt, e.calm ?? 0);
  if (calm > 0) e.calm = e.calm! - calm;
  if (def.regen > 0 && dt > calm) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * def.regen * (dt - calm));

  // Enrage: bossen slår hårdere for hver ENRAGE.every sekunder, kampen har varet.
  const stacks = Math.floor(e.t / ENRAGE.every);
  e.t += live;
  if (def.enrage && Math.floor(e.t / ENRAGE.every) > stacks) ev?.push({ t: 'enrage', hero: h.id, stacks: stacks + 1 });

  const armor = def.armor * (e.lv ? runHp(e.lv) : 1) * (1 - hs.pierce);
  // Boss damage fra Bounties gælder mod bosser og dungeonens vogtere, og Bone Charm mod alt med Armor. Wyrmscale Cloak gør cooldowns hurtigere.
  const bossMult = (isBossLike(e.id) ? bossDamageMult(s) : 1) * boneMult(s, def.armor), cds = cooldownSpeed(s);
  // Ability power (Sapphire) ganger det, abilities gør.
  const ap = 1 + hs.ap;
  // Bloodlust: skaden vokser, jo længere kampen har varet.
  let lust = 1;
  if (run && ab!.lust) {
    run.lust += dt * cds;
    lust = 1 + lustDmg(ab!.lust) * ap * Math.min(ABILITY.lust.max, Math.floor(run.lust / ABILITY.lust.every));
  }
  // Iron Skin: heltens Armor er højere et øjeblik, på en cooldown, der kun går i kamp.
  let block = hs.block;
  if (run && ab!.skin) {
    if ((run.skin += dt * cds) >= ABILITY.skin.cd) {
      run.skin = 0;
      run.skinOn = ABILITY.skin.time;
      ev?.push({ t: 'skin', hero: h.id });
    }
    if (run.skinOn > 0) { block *= 1 + skinArmor(ab!.skin) * ap; run.skinOn -= dt; }
  }
  // Execute: hårdere slag mod en fjende, der er næsten nede.
  const exec = run && ab!.execute ? executeDmg(ab!.execute) * ap : 0;
  const ECHO = keystoneDef('echo'), finish = h.keystone === 'echo' ? stoneValue(s, 'echo') : 0;
  /** Ét slag mod fjenden. `mult` ganges på før Armor, og `own` er heltens eget slag (ikke et ekstra fra en ability). */
  const strike = (mult: number, own: boolean, by?: AbilityId): void => {
    let raw = hs.damage * bossMult * randRange(s, 1 - DAMAGE_SPREAD, 1 + DAMAGE_SPREAD);
    if (mult !== 1) raw *= mult;
    // Crit ganges på før Armor, så et crit slår igennem. Der slås kun med terningen, når helten kan critte.
    const crit = hs.critChance > 0 && rand(s) < hs.critChance;
    if (crit) raw *= hs.critMult;
    // Charge: med et mount rammer det første slag i kampen hårdere.
    const charge = own && e.hits === 0 && hs.charge > 1;
    if (charge) raw *= hs.charge;
    // Overkill Echo: hårdere slag mod en fjende, der er næsten nede.
    if (finish > 0 && e.hp < e.maxHp * ECHO.below!) raw *= 1 + finish;
    if (exec > 0 && e.hp < e.maxHp * ABILITY.execute.below) raw *= 1 + exec;
    if (own) e.hits++;
    const d = soak(raw, armor);
    e.hp -= d;
    const hit: GameEvent & { t: 'hit' } = { t: 'hit', hero: h.id, dmg: d };
    // Leech (Emerald): helten heler en andel af sin skade.
    if (hs.leech > 0 && f.hp > 0) {
      const before = f.hp;
      f.hp = Math.min(hs.maxHp, f.hp + d * hs.leech);
      if (f.hp > before) hit.leech = f.hp - before;
    }
    if (charge) hit.charge = true;
    if (d < raw * 0.5) hit.weak = true;
    if (crit) hit.crit = true;
    if (by) hit.ability = by;
    ev?.push(hit);
  };
  f.atk += hs.speed * dt;
  while (f.atk >= 1 && e.hp > 0) {
    f.atk -= 1;
    // Power Strike: hvert n'te slag er hårdere. Tælleren går videre fra kamp til kamp.
    if (run && ab!.power && ++run.hits >= ABILITY.power.every) {
      run.hits = 0;
      strike(lust * powerMult(ab!.power) * ap, true, 'power');
    } else strike(lust, true);
  }
  if (run && e.hp > 0) {
    // Flurry: ekstra slag på en cooldown, og fjenden regenererer ikke lige bagefter.
    if (ab!.flurry && (run.flurry += dt * cds) >= ABILITY.flurry.cd) {
      run.flurry = 0;
      for (let i = 0; i < ABILITY.flurry.hits && e.hp > 0; i++) strike(lust * flurryDmg(ab!.flurry) * ap, false, 'flurry');
      e.calm = ABILITY.flurry.pause;
    }
    // Shield Bash: et slag på en cooldown, og fjenden står stille bagefter.
    if (ab!.bash && e.hp > 0 && (run.bash += dt * cds) >= ABILITY.bash.cd) {
      run.bash = 0;
      strike(lust * ABILITY.bash.dmg * ap, false, 'bash');
      e.stun = bashStun(ab!.bash);
    }
  }
  /** Fjenden er faldet. Heltens Keystone tager sit med til den næste kamp, og så afgøres det, hvad drabet var. */
  const felled = (): void => {
    if (h.keystone === 'momentum') f.head = stoneValue(s, 'momentum');
    else if (h.keystone === 'echo') f.echo = Math.max(0, -e.hp) * keystoneDef('echo').value;
    if (f.mode === 'mine') {
      // Mine Bossen er faldet: helten går tilbage til det, den lavede (minen eller sin mob).
      mineBossWin(s, h, ev);
      f.head = 0;
      f.echo = 0;
      f.mode = h.mine > 0 ? 'mine' : 'farm';
      f.run = 0;
      walk(s, h, ev);
    } else if (f.mode === 'boss') bossWin(s, h, ev);
    else if (f.delve) delveWin(s, h, ev);
    else if (f.mode === 'dungeon') floorWin(s, h, ev);
    else onKill(s, h, hs, ev);
  };
  if (e.hp <= 0) { felled(); return; }

  e.atk += def.speed * live;
  const raw = def.dmg * (e.rare ? RARE[e.rare].dmg : 1) * (e.lv ? runDmg(e.lv) : 1) * (def.enrage ? enrageMult(e.t) : 1), taken = soak(raw, block);
  // Iron Thorns: hvert slag, helten får, kaster en del af dens Armor tilbage på fjenden.
  const thorns = h.keystone === 'thorns' ? thornsDamage(s, block) : 0;
  while (e.atk >= 1 && f.hp > 0) {
    e.atk -= 1;
    // Vanguard: skjoldet fra runnets start tager slaget først.
    const shielded = f.shield ? Math.min(f.shield, taken) : 0;
    if (shielded > 0) f.shield! -= shielded;
    f.hp -= taken - shielded;
    ev?.push(shielded > 0 ? { t: 'hurt', hero: h.id, dmg: taken, shield: shielded } : { t: 'hurt', hero: h.id, dmg: taken });
    if (thorns > 0) e.hp -= thorns;
  }
  // Second Wind: under en vis andel af sit liv heler helten. Én gang pr. bossforsøg og pr. blok i dungeonen, og på en cooldown i zonerne.
  if (run && ab!.wind && f.hp > 0 && f.hp < hs.maxHp * ABILITY.wind.below) {
    const once = f.mode !== 'farm';
    if (once ? !run.windUsed : run.wind <= 0) {
      const before = f.hp;
      f.hp = Math.min(hs.maxHp, f.hp + hs.maxHp * windHeal(ab!.wind) * ap);
      ev?.push({ t: 'wind', hero: h.id, heal: f.hp - before });
      if (once) run.windUsed = true;
      else run.wind = ABILITY.wind.cd;
    }
  }
  if (f.hp <= 0) { die(s, h, ev); return; }
  // Iron Thorns kan fælde fjenden i dens eget slag.
  if (e.hp <= 0) felled();
}
/** Iron Thorns: skaden, hvert af fjendens slag kaster tilbage (et antal gange heltens Armor, uanset fjendens egen Armor). */
const thornsDamage = (s: GameState, block: number): number => stoneValue(s, 'thorns') * Math.max(0, block);

/**
 * Den XP, helten får for ét kill på mobben på et level i dens run: præcis det tal, `onKill` giver for en almindelig mob (samme rækkefølge af faktorer).
 * Skærmene bruger det til at vise en nodes XP-spænd pr. kamp, med alt regnet med: mobbens level i runnet, startnodens tillæg, til den er erobret,
 * heltens ascension, mastery, Traveler's Charm og kortenes og shoppens Hero XP.
 */
export function killXp(s: GameState, h: Hero, mobId: string, lv = 1): number {
  const m = mobDef(mobId), runs = RUNS.on, rw = runs ? runReward(lv) : 1;
  const first = m.boost && !((s.runs.clears[m.id] ?? 0) > 0) ? m.boost : 1;
  return m.xp * rw * first * (runs ? RUNS.xp : 1) * 1 * xpMult(h.level, m.level) * xpBoost(h) * (1 + masteryBonus(s).xp) * (1 + relicValue(s, 'charm')) * studyMult(s);
}

/** XP, guld og loot tæller med det samme. */
function onKill(s: GameState, h: Hero, hs: HeroStats, ev?: GameEvent[]): void {
  const f = h.fight, e = f.enemy!;
  const m = mobDef(e.id);
  // 20-mobs runs: mobbens level i runnet ganger dens Gold og XP, og trinnet afgør, om runnet er klaret.
  const runs = RUNS.on, step = runs ? Math.max(1, f.run ?? 1) : 0, rw = runs ? runReward(e.lv ?? 1) : 1, len = runLen(m.id);
  // Frontier: alle almindelige noder har én fjende og fordeler loot pr. sejr.
  const idle = runs && len <= 1;
  // En Elite tæller som flere kills og giver mere, og en Golden Mob giver mere Gold (RARE i data.ts).
  const kind = e.rare, rare = kind ? RARE[kind] : null;
  // Hunter's Fang: en chance for, at killet tæller dobbelt. Der slås kun med terningen, når den er fundet.
  const fang = relicValue(s, 'fang'), n = (rare ? rare.kills : 1) * (fang > 0 && rand(s) < fang ? 2 : 1);
  const had = s.kills[m.id] ?? 0, total = s.lifetime.kills;
  s.kills[m.id] = had + n;
  s.lifetime.kills += n;
  // Core Loop 2.0: shoppen åbner efter de første kills.
  const shopAt = runs ? RUNS.shopKills : LOOP2.shopKills;
  // Atlas: Cards åbner på sin Landmark-node i stedet.
  if (LOOP2.on && !ATLAS.on && total < shopAt && total + n >= shopAt) ev?.push({ t: 'unlock', feature: 'shop' });
  if (kind === 'elite') s.lifetime.elites++;
  else if (kind === 'golden') s.lifetime.goldens++;
  // Det kill, der klarer kravet, åbner zonens næste mob. En Elite kan springe forbi tallet, så det er krydsningen, der tæller.
  // I 20-mobs runs åbner et 20/20 clear den næste mob i stedet (zoneClear).
  const opens = runs ? undefined : mobAfter(m.id);
  if (opens && opens.unlock > 0 && had < opens.unlock && had + n >= opens.unlock && !s.mobsOpen[opens.id]) {
    ev?.push({ t: 'mobOpen', mob: opens.id });
    // Core Loop 2.0: intro-dungeonen åbner sammen med sin mob, og med den skærmen Dungeons.
    if (LOOP2.on && ZD.on && opens.id === BURROW.mob) {
      ev?.push({ t: 'zdOpen', id: BURROW.id });
      ev?.push({ t: 'unlock', feature: 'dungeons' });
    }
  }
  const mb = masteryBonus(s);
  // Plunder: mere Gold og flere gear drops fra kills, mens den sidder i et slot.
  const ab = loadout(s, h), ap = 1 + hs.ap;
  const rich = idle && richEncounter(m.id);
  const extra = frontierGold(s, m.id);
  const gold = m.gold * (rw + extra) * (rare ? rare.gold : 1) * (1 + mb.gold) * goldMult(s) * (ab?.plunder ? 1 + plunderGold(ab.plunder) * ap : 1);
  s.gold = s.gold.add(gold);
  s.lifetime.gold += gold;
  if (kind === 'golden') s.lifetime.goldenGold += gold;

  let drop: ItemKey | null = null, double = false;
  // En Elite giver altid mobbens drop. Ellers slås der med terningen. I 20-mobs runs giver spillets allerførste kill også droppet med sikkerhed:
  // det første Weapon, som bringer helten længere i det næste run.
  if (rare?.sureDrop || (runs && total === 0) || rand(s) < m.drop.chance * hs.lootMult * (ab?.plunder ? 1 + plunderDrops(ab.plunder) * ap : 1)) {
    drop = itemKey(m.drop.slot, m.drop.tier);
    const before = s.gear[m.drop.slot].best;
    // Der slås kun med terningen, når Double drop er købt.
    const twice = doubleDropChance(s);
    double = twice > 0 && rand(s) < twice;
    addItems(s, m.drop.slot, m.drop.tier, double ? 2 : 1);
    s.lifetime.drops += double ? 2 : 1;
    if (kind === 'elite') s.lifetime.eliteDrops += double ? 2 : 1;
    if (s.gear[m.drop.slot].best > before) ev?.push({ t: 'newTier', slot: m.drop.slot, tier: m.drop.tier });
  }
  // Shards til kisterne: alle mobs kan give dem, og Elites og Golden Mobs deres egne (chest.ts). I 20-mobs runs er kister og Shards sat på pause.
  if (!runs) shardDrops(s, h, m, kind, ev);
  // Keys til Zone Dungeons dropper i zonerne, når den første Dungeon er åben: en lille chance pr. kill og en høj pr. Elite (Crypt Signet hæver den).
  if (rich) {
    const share = notableShare(s);
    dropPack(s, 'notable', ev, h.id, share);
    const scavenge = scavengerChance(s) * share;
    if (scavenge > 0 && rand(s) < scavenge) gainScrolls(s, 1, 'zone');
    const chance = clearKeyChance(s, m.id);
    if (chance > 0 && rand(s) < chance) {
      s.zd.keys++;
      s.zd.found++;
      ev?.push({ t: 'key', hero: h.id });
    }
  } else if (ZD.on && !idle && ZDUNGEONS.some(d => !d.free && zdOpenFor(s, d))) {
    // Collection Log: er alle tre unikke drops fra zonens Dungeon fundet, dropper der flere Keys i zonen.
    const own = keyDungeon(m.id, m.zone), full = own && zdCollected(s, own.id) >= zdUniques(own.id) ? 1 + ZD.collection : 1;
    const chance = (kind === 'elite' ? ZD.keys.elite * (1 + relicValue(s, 'signet')) : runs ? RUNS.keys : ZD.keys.mob) * full * keyMult(s);
    if (rand(s) < chance) {
      s.zd.keys++;
      s.zd.found++;
      ev?.push({ t: 'key', hero: h.id });
    }
  }
  // Kun XP afhænger af level-forskellen og heltens ascension. Gold og drops er de samme for alle.
  // Traveler's Charm (Core Loop 2.0) giver mere Hero XP. Uden den er tillægget 0.
  // Atlas: startnoden giver mere XP, til den er erobret første gang (MobDef.boost).
  const first = m.boost && !((s.runs.clears[m.id] ?? 0) > 0) ? m.boost : 1;
  const xp = m.xp * rw * first * (runs ? RUNS.xp : 1) * (rare ? rare.xp : 1) * xpMult(h.level, m.level) * xpBoost(h) * (1 + mb.xp) * (1 + relicValue(s, 'charm')) * studyMult(s);
  const kill: GameEvent & { t: 'kill' } = { t: 'kill', hero: h.id, mob: m.id, xp, gold, drop };
  if (double) kill.double = true;
  if (kind) kill.rare = kind;
  if (runs) { kill.lv = e.lv ?? 1; if (!idle) kill.step = step; }
  ev?.push(kill);
  // Mastery Tempo (Gold Shop 2.0): en chance for, at killet tæller dobbelt mod trofæerne. Der slås kun med terningen, når den er købt.
  const tempo = masteryTempo(s);
  // Atlas: en nodes mob tæller mod trofæet for den figur, den låner (de ni mobs har hver sit).
  const trophy = 'mob:' + (m.look ?? m.id);
  if (hasMastery(trophy)) addMastery(s, trophy, ev, n * (tempo > 0 && rand(s) < tempo ? 2 : 1));

  grantXp(s, h, xp, ev);
  if (idle) idleKill(s, h, m, ev);
  else if (runs) {
    if (step > (s.runs.best[m.id] ?? 0)) {
      s.runs.best[m.id] = Math.min(len, step);
      // Mini-milestones: første gang et run på mobben når 5/20, 10/20 og 15/20 (på en lille node i Atlas kun 5/10).
      const i = step < len ? RUNS.milestones.at.indexOf(step) : -1;
      if (i >= 0) milestone(s, h, m, step, RUNS.milestones.gold[i] ?? 0, ev);
    }
    if (step >= len) zoneClear(s, h, m, ev);
    else f.run = step + 1;
  }
  walk(s, h, ev);
  // Rush: efter et drab er turen til den næste fjende kortere.
  if (ab?.rush && f.mode === 'farm' && f.phase === 'walk') {
    f.rush = Math.min(ABILITY.rush.most, rushWalk(ab.rush) * ap);
    f.timer *= 1 - f.rush;
  }
}

/**
 * Atlas, en lille node (et idle-spot): mobben er fældet. Det første kill erobrer noden (dens talent virker, og dens naboer kan angribes) og heler helten helt,
 * så et niveau af noder kan ryddes i ét stræk. Har helten en rute-kø, går den videre til den næste node. Ellers kommer det samme mob igen.
 */
function idleKill(s: GameState, h: Hero, m: MobDef, ev?: GameEvent[]): void {
  const f = h.fight;
  f.run = 0;
  if (!ATLAS.on) return;
  if (conquer(s, m.id)) {
    ev?.push({ t: 'conquer', hero: h.id, node: m.id });
    if (!s.mastery.open) { s.mastery.open = true; ev?.push({ t: 'unlock', feature: 'mastery' }); }
    const hs = heroStats(s, h);
    f.hp = hs.maxHp;
    f.shield = hs.maxHp * vanguardShield(s);
  }
  if (h.queue.length || h.route) {
    const next = advanceQueue(s, h);
    if (next) {
      // Helten starter på den næste node med fuldt liv (version 93), også når noden, den forlader, allerede var erobret.
      f.hp = heroStats(s, h).maxHp;
      ev?.push({ t: 'route', hero: h.id, node: next, left: h.queue.length });
    }
  }
}

/** 20-mobs runs: en mini-milestone er nået for første gang på mobben. Den giver Gold som et antal kills på mobben på trinnets level og ét sikkert gear-drop. */
function milestone(s: GameState, h: Hero, m: MobDef, step: number, kills: number, ev?: GameEvent[]): void {
  const gold = m.gold * runReward(runLevel(step, m.id)) * kills * (1 + masteryBonus(s).gold) * goldMult(s);
  s.gold = s.gold.add(gold);
  s.lifetime.gold += gold;
  const before = s.gear[m.drop.slot].best, twice = doubleDropChance(s), double = twice > 0 && rand(s) < twice;
  addItems(s, m.drop.slot, m.drop.tier, double ? 2 : 1);
  s.lifetime.drops += double ? 2 : 1;
  if (s.gear[m.drop.slot].best > before) ev?.push({ t: 'newTier', slot: m.drop.slot, tier: m.drop.tier });
  const e: GameEvent & { t: 'milestone' } = { t: 'milestone', hero: h.id, mob: m.id, step, gold, drop: itemKey(m.drop.slot, m.drop.tier) };
  if (double) e.double = true;
  ev?.push(e);
}

const richEncounter = (id: string) => ATLAS.frontier && isAtlasNode(id) && atlasNode(id).size === 'notable';
export const frontierGold = (s: GameState, id: string): number =>
  richEncounter(id) ? ATLAS.notable.gold * RUNS.clear.gold / RUNS.len * (1 + clearSpoils(s)) : 0;

/** Tidligere clear-belønning pr. sejr. Fast Track øger nu chancen for sjældne fund. */
export const notableShare = (s: GameState): number => (1 + cardFx(s).fast / RUNS.len) / RUNS.len;

export function clearKeyChance(s: GameState, mobId: string): number {
  const rich = richEncounter(mobId);
  if (!RUNS.on || !ZD.on || (!rich && idleMob(mobId)) || !ZDUNGEONS.some(d => !d.free && zdOpenFor(s, d))) return 0;
  const m = mobDef(mobId), own = keyDungeon(m.id, m.zone), full = own && zdCollected(s, own.id) >= zdUniques(own.id) ? 1 + ZD.collection : 1;
  const bonus = RUNS.clear.key * (ATLAS.on ? ATLAS.notable.key : 1) * (1 + relicValue(s, 'signet'));
  return (rich ? (RUNS.keys * RUNS.len + bonus) * notableShare(s) : bonus * runLen(mobId) / RUNS.len) * full * keyMult(s);
}

/**
 * 20-mobs runs: runnet er klaret 20/20. Helten heler helt, får sin Clear Bonus (Gold, ét sikkert gear-drop fra mobben, en chance for en Key, når en
 * Dungeon med Keys er åben, og med Scroll Scavenger en chance for en Scroll) og starter et nyt run. Første gang en mob klares, åbner zonens næste mob
 * (og med Boar intro-dungeonen), og spillets første clear åbner Mastery. Zonens sidste mob gør bossen klar (reqProgress i zones.ts).
 */
function zoneClear(s: GameState, h: Hero, m: MobDef, ev?: GameEvent[]): void {
  const f = h.fight, R = s.runs, first = !((R.clears[m.id] ?? 0) > 0), hs = heroStats(s, h);
  // Et kortere run (en lille node i Atlas: 10/10) giver en tilsvarende mindre Clear Bonus: Gold og chancen for en Key og en Scroll følger længden.
  const len = runLen(m.id), share = len / RUNS.len;
  // Atlas: kun Notables har et run (en gauntlet). Deres Clear Bonus giver mere Gold og er stedet, Keys og Booster Packs dropper.
  const notable = ATLAS.on ? ATLAS.notable : null;
  R.clears[m.id] = (R.clears[m.id] ?? 0) + 1;
  R.total++;
  const gold = m.gold * runReward(runLevel(len, m.id)) * RUNS.clear.gold * share * (notable?.gold ?? 1) * (1 + clearSpoils(s)) * (1 + masteryBonus(s).gold) * goldMult(s);
  s.gold = s.gold.add(gold);
  s.lifetime.gold += gold;
  const before = s.gear[m.drop.slot].best, twice = doubleDropChance(s), double = twice > 0 && rand(s) < twice;
  addItems(s, m.drop.slot, m.drop.tier, double ? 2 : 1);
  s.lifetime.drops += double ? 2 : 1;
  if (s.gear[m.drop.slot].best > before) ev?.push({ t: 'newTier', slot: m.drop.slot, tier: m.drop.tier });
  const done: GameEvent & { t: 'clear' } = { t: 'clear', hero: h.id, mob: m.id, gold, drop: itemKey(m.drop.slot, m.drop.tier), scrolls: 0 };
  if (first) done.first = true;
  if (double) done.double = true;
  {
    const chance = clearKeyChance(s, m.id);
    if (chance > 0 && rand(s) < chance) {
      s.zd.keys++;
      s.zd.found++;
      done.key = true;
      ev?.push({ t: 'key', hero: h.id });
    }
  }
  const scavenge = scavengerChance(s) * share;
  if (scavenge > 0 && rand(s) < scavenge) done.scrolls = gainScrolls(s, 1, 'zone');
  ev?.push(done);
  // Atlas: det første clear erobrer noden (dens talent virker, og dens naboer kan angribes), og ethvert clear kan droppe en Booster Pack.
  if (ATLAS.on) {
    if (first && conquer(s, m.id)) ev?.push({ t: 'conquer', hero: h.id, node: m.id });
    dropPack(s, 'notable', ev, h.id, share);
  }
  if (first) {
    const next = ATLAS.on ? undefined : mobAfter(m.id);
    if (next && !s.mobsOpen[next.id]) {
      ev?.push({ t: 'mobOpen', mob: next.id });
      // Intro-dungeonen åbner sammen med sin mob, og med den skærmen Dungeons.
      if (ZD.on && next.id === BURROW.mob) {
        ev?.push({ t: 'zdOpen', id: BURROW.id });
        ev?.push({ t: 'unlock', feature: 'dungeons' });
      }
    }
    if (!s.mastery.open) {
      s.mastery.open = true;
      ev?.push({ t: 'unlock', feature: 'mastery' });
    }
  }
  f.hp = hs.maxHp;
  f.shield = hs.maxHp * vanguardShield(s);
  f.run = 0;
  // Atlas, rute-køen: efter et clear går helten selv videre til den næste node i sin kø (den starter et nyt run dér med fuldt liv).
  if (ATLAS.on) {
    const next = advanceQueue(s, h);
    if (next) ev?.push({ t: 'route', hero: h.id, node: next, left: h.queue.length });
  }
}

/** Giver helten XP og melder de levels, det giver. */
function grantXp(s: GameState, h: Hero, xp: number, ev?: GameEvent[]): void {
  const levels = gainXp(h, xp);
  s.lifetime.levels += levels;
  // Repeat last build: de nye points sættes af sig selv, også mens man er væk.
  if (levels > 0) autoFill(h);
  for (let i = levels - 1; i >= 0; i--) ev?.push({ t: 'levelUp', hero: h.id, level: h.level - i });
  if (h.level > s.lifetime.maxLevel) s.lifetime.maxLevel = h.level;
}

/**
 * Et floor i dungeonen er klaret. Første gang flytter det rekorden og giver Gold og XP (og Scrolls for en vogter),
 * og floors med et mærke åbner deres system. Derefter går helten videre til det næste floor og heler på turen som i zonerne.
 * Et floor er ikke et kill: det tæller ikke mod bossernes krav, mastery eller Bounties og giver ingen drops.
 */
function floorWin(s: GameState, h: Hero, ev?: GameEvent[]): void {
  if (DUNGEON.floors.on) { roomWin(s, h, ev); return; }
  const f = h.fight, d = floorDef(f.floor), dn = s.dungeon, was = dn.record;
  const done: GameEvent & { t: 'floor' } = { t: 'floor', hero: h.id, floor: f.floor, gold: 0, xp: 0, scrolls: 0 };
  if (d.guard) done.guard = true;
  if (f.floor > was) {
    dn.record = f.floor;
    done.first = true;
    // Power Strike kommer med det floor, der åbner Abilities.
    syncAbilities(s, ev);
    const mb = masteryBonus(s);
    done.gold = d.gold * DUNGEON.firstClear * (1 + mb.gold) * goldMult(s);
    s.gold = s.gold.add(done.gold);
    s.lifetime.gold += done.gold;
    done.xp = d.xp * DUNGEON.firstClear * xpBoost(h) * (1 + mb.xp);
    // En vogter giver Scrolls, første gang den falder (til 25. nov. 2026 gav den Marks).
    if (d.guard) {
      done.scrolls = gainScrolls(s, guardScrolls(f.floor), 'guard');
      grantShards(s, CHEST.guard);
    }
  }
  ev?.push(done);
  if (done.first) {
    grantXp(s, h, done.xp, ev);
    floorUnlocks(s, was, ev);
  }
  // En vogter, der falder, heler helten: den næste blok starter på et nyt liv, også når forsøget fortsætter.
  if (d.guard && DUNGEON.guardHeal > 0) {
    const max = heroStats(s, h).maxHp;
    f.hp = Math.min(max, f.hp + max * DUNGEON.guardHeal);
  }
  f.floor++;
  walk(s, h, ev);
}

/** Det, rekorden åbner, når den flytter sig fra `was`: systemernes floors og Hero 2. */
function floorUnlocks(s: GameState, was: number, ev?: GameEvent[]): void {
  for (const u of DUNGEON_UNLOCKS) {
    if (u.floor <= was || u.floor > s.dungeon.record) continue;
    ev?.push({ t: 'floorUnlock', floor: u.floor, id: u.id });
    // Tavlen melder selv, at den er åben, når dens første opgave hænger på den (fillBounties).
    if (u.id === 'mastery') s.mastery.open = true;
    if (u.id === 'shop' || u.id === 'mastery' || u.id === 'ascension' || (u.id === 'abilities' && abilityTuning.on)) ev?.push({ t: 'unlock', feature: u.id });
    if (u.id === 'hero' && s.heroes.length < 2) {
      const hero = addHero(s);
      fillSlots(s, hero);
      ev?.push({ t: 'recruit', hero: hero.id });
    }
  }
}

/**
 * Floor-modellen: et rum er klaret. Efter et almindeligt rum går helten videre til det næste uden at hele.
 * Når Guardianen falder, er Floor'et klaret: rekorden flytter sig, Floor'et giver Gold og XP (som dets rum tilsammen i den gamle model),
 * sin engangsbelønning og det, det åbner, og forsøget slutter med en sejr. Helten går tilbage til sin mob.
 */
function roomWin(s: GameState, h: Hero, ev?: GameEvent[]): void {
  const f = h.fight, dn = s.dungeon, room = f.room ?? 1, rooms = floorRooms(f.floor);
  if (room < rooms) {
    if (f.floor === dn.record + 1) dn.best = Math.max(dn.best, room);
    ev?.push({ t: 'room', hero: h.id, floor: f.floor, room });
    f.room = room + 1;
    walk(s, h, ev);
    return;
  }
  const was = dn.record, floor = f.floor;
  const done: GameEvent & { t: 'floor' } = { t: 'floor', hero: h.id, floor, guard: true, gold: 0, xp: 0, scrolls: 0 };
  if (floor > was) {
    dn.record = floor;
    dn.best = 0;
    dn.bossLeft = 1;
    done.first = true;
    syncAbilities(s, ev);
    const mb = masteryBonus(s), kills = DUNGEON.floors.solo.on ? DUNGEON.floors.solo.firstClear : DUNGEON.firstClear;
    for (let r = 1; r <= rooms; r++) {
      const d = floorDef(roomKey(floor, r));
      done.gold += d.gold * kills * (1 + mb.gold) * goldMult(s);
      done.xp += d.xp * kills * xpBoost(h) * (1 + mb.xp);
    }
    s.gold = s.gold.add(done.gold);
    s.lifetime.gold += done.gold;
    const rw = DUNGEON.floors.rewards[floor];
    if (rw?.scrolls) done.scrolls = gainScrolls(s, rw.scrolls, 'guard');
    if (rw?.shards) grantShards(s, rw.shards);
    if (rw?.chest !== undefined) grantChest(s, rw.chest, ev);
  }
  ev?.push(done);
  if (done.first) {
    grantXp(s, h, done.xp, ev);
    floorUnlocks(s, was, ev);
  }
  endAttempt(s, h, ev, false, true);
  f.mode = 'farm';
  walk(s, h, ev);
}

function bossWin(s: GameState, h: Hero, ev?: GameEvent[]): void {
  const f = h.fight, id = f.boss!;
  s.defeated[id] = true;
  ev?.push({ t: 'bossWin', hero: h.id, boss: id });
  // Bosser er ikke en del af mastery endnu, men tælles, så de kan blive det, når de kan slås flere gange.
  const first = !s.mastery.bosses[id];
  s.mastery.bosses[id] = (s.mastery.bosses[id] ?? 0) + 1;
  // Atlas: sejren erobrer bossens Landmark-node, og det er noden, der åbner noget (ikke bossen selv).
  if (ATLAS.on) {
    if (first) landmarkWin(s, h, id, ev);
    f.mode = h.mine > 0 ? 'mine' : 'farm';
    f.boss = null;
    f.run = 0;
    walk(s, h, ev);
    return;
  }
  // En warden giver worldens mount, første gang den falder. Resten af belønningen kommer, når den er besluttet.
  // 20-mobs runs: mounts og Shards er sat på pause.
  const m = first && !RUNS.on ? wardenMount(id) : null;
  if (m) grantMount(s, h, m.id, 'warden', ev);
  if (first && !RUNS.on) grantShards(s, CHEST.boss);
  // Den første boss, der åbner en Zone Dungeon, giver en Key med, så det første run kan prøves, når helten er stærk nok.
  if (ZD.on && first) {
    const opened = ZDUNGEONS.find(d => d.opens === id);
    if (opened) {
      ev?.push({ t: 'zdOpen', id: opened.id });
      if (opened === ZDUNGEONS[0]) ev?.push({ t: 'unlock', feature: 'dungeons' });
    }
  }
  // Core Loop 2.0: den første boss åbner Ascension.
  if (LOOP2.on && !RUNS.on && first && id === BOSSES[0]!.id) ev?.push({ t: 'unlock', feature: 'ascension' });
  // 20-mobs runs: den første boss åbner Mining og The Forge (med én helt: Hero 2 kommer fra den første Mine Boss).
  if (RUNS.on && first && id === BOSSES[0]!.id) openMine(s, ev);
  if (ZD.on && first && ZDUNGEONS.find(d => d.opens)?.opens === id && ZD.keys.gift > 0) {
    s.zd.keys += ZD.keys.gift;
    s.zd.found += ZD.keys.gift;
    ev?.push({ t: 'key', hero: h.id });
  }
  // Første gang giver en boss Scrolls, og zonernes bosser giver hver en ability.
  if (first && abilitiesUnlocked(s)) {
    gainScrolls(s, bossScrolls(id), 'boss');
    syncAbilities(s, ev);
  }
  // 20-mobs runs: en boss kan åbne heltenes næste slot til abilities (RUNS.slots). Det fyldes, hvis en ability står ledig.
  if (RUNS.on && first) for (const x of s.heroes) fillSlots(s, x);
  // En helt, der kom fra minen, går tilbage til sin åre (som efter et forsøg mod en Mine Boss).
  f.mode = h.mine > 0 ? 'mine' : 'farm';
  f.boss = null;
  f.run = 0;
  walk(s, h, ev);
}

/**
 * Atlas: en Landmark-nodes boss eller vogter er faldet første gang. Noden er erobret, og den åbner sit system: Cards (med Starter Pack), Mining,
 * Hero 2, et slot mere i decket eller til abilities, eller en Dungeon (Mossy Burrow åbner også Abilities med Power Strike).
 * Hver Landmark-node giver én Booster Pack (Cards giver Starter Pack i stedet) og, når Abilities er åbne, Scrolls.
 */
function landmarkWin(s: GameState, h: Hero, bossId: string, ev?: GameEvent[]): void {
  const n = nodeOfBoss(bossId);
  if (!n || !conquer(s, n.id)) return;
  ev?.push({ t: 'conquer', hero: h.id, node: n.id });
  if (!s.mastery.open) { s.mastery.open = true; ev?.push({ t: 'unlock', feature: 'mastery' }); }
  switch (n.opens) {
    case undefined: break;
    case 'cards':
      stockPack(s, 'starter');
      // UI'et kender Cards som det, der afløste shoppen (samme mekanik i kernens hændelser).
      ev?.push({ t: 'unlock', feature: 'shop' });
      ev?.push({ t: 'pack', pack: 'starter', from: 'landmark', hero: h.id });
      break;
    case 'mine': openMine(s, ev); break;
    case 'hero2':
      if (s.heroes.length < 2) {
        const hero = addHero(s);
        fillSlots(s, hero);
        ev?.push({ t: 'recruit', hero: hero.id });
      }
      break;
    case 'deck': case 'slot': break;
    default: {
      // En Dungeon. Den første, der koster en Key, giver en Key med, og Mossy Burrow åbner skærmen Dungeons og Abilities.
      ev?.push({ t: 'zdOpen', id: n.opens });
      const d = zdDef(n.opens);
      if (n.opens === BURROW.id) {
        ev?.push({ t: 'unlock', feature: 'dungeons' });
        if (abilityTuning.on) ev?.push({ t: 'unlock', feature: 'abilities' });
      } else if (!d.free && ZDUNGEONS.filter(x => !x.free && zdOpenFor(s, x)).length === 1 && ZD.keys.gift > 0) {
        s.zd.keys += ZD.keys.gift;
        s.zd.found += ZD.keys.gift;
        ev?.push({ t: 'key', hero: h.id });
      }
    }
  }
  if (n.opens !== 'cards') dropPack(s, 'landmark', ev, h.id);
  if (abilitiesUnlocked(s)) {
    gainScrolls(s, n.boss ? bossScrolls(bossId) : ATLAS.scrolls, 'boss');
    syncAbilities(s, ev);
  }
  // Et nyt slot til abilities fyldes, hvis en ability står ledig.
  for (const x of s.heroes) fillSlots(s, x);
}

function die(s: GameState, h: Hero, ev?: GameEvent[]): void {
  const f = h.fight;
  s.lifetime.deaths++;
  const death: GameEvent & { t: 'death' } = { t: 'death', hero: h.id };
  // En Elite, der fælder helten, er væk bagefter: det næste møde afgøres forfra.
  if (f.enemy?.rare) death.rare = f.enemy.rare;
  // 20-mobs runs: runnet er slut. Helten starter forfra på 1/20, når den er på benene igen. På et idle-spot er der intet run og intet trin.
  const farming = RUNS.on && f.mode === 'farm' && !f.delve;
  if (farming && f.run) death.step = f.run;
  f.run = 0;
  f.shield = 0;
  ev?.push(death);
  // Atlas: falder helten for ofte på en node, rute-køen har ført den til, går den tilbage til noden, den kom fra (den starter dér, når den er på benene igen).
  if (ATLAS.on && farming) {
    const back = routeFail(s, h);
    if (back) ev?.push({ t: 'retreat', hero: h.id, node: back.node, to: back.to });
  }
  if (f.mode === 'boss' && f.boss) ev?.push({ t: 'bossLose', hero: h.id, boss: f.boss });
  if (f.delve) endDelve(s, h, ev);
  else if (f.mode === 'dungeon') endAttempt(s, h, ev);
  // Et forsøg mod en Mine Boss er slut. En helt, der er sendt i minen, bliver der og miner videre, når den er på benene igen.
  // Det samme gælder et bossforsøg, helten gik til direkte fra minen.
  const mining = f.mode === 'mine';
  if (mining) mineBossLose(s, h, ev);
  f.mode = (mining || f.mode === 'boss') && h.mine > 0 ? 'mine' : 'farm';
  f.boss = null;
  f.hp = 0;
  f.enemy = null;
  f.next = null;
  f.atk = 0;
  f.head = 0;
  f.echo = 0;
  f.phase = 'dead';
  f.timer = respawnTime(s);
}

/** Forsøget i dungeonen er slut. Rekorden står allerede, så her gemmes kun, hvor langt forsøget nåede. */
export function endAttempt(s: GameState, h: Hero, ev?: GameEvent[], left = false, won = false): void {
  const f = h.fight, on = DUNGEON.floors.on;
  // I Floor-modellen tæller kun hele Floors: et forsøg, der ikke vinder, har nået det samme som før.
  const reached = on ? (won ? f.floor : f.floor - 1) : f.floor - 1, from = attemptStart.get(h.id) ?? reached + 1;
  s.dungeon.last = reached;
  const end: GameEvent & { t: 'dungeonEnd' } = { t: 'dungeonEnd', hero: h.id, reached, from, record: on ? won : reached >= s.dungeon.record && reached >= from };
  if (left) end.left = true;
  if (on) { end.room = won ? floorRooms(f.floor) : (f.room ?? 1) - 1; if (won) end.won = true; }
  // Enkelt-bosser: et tabt forsøg på det næste Floor husker, hvor langt bossen blev slået ned, så man kan se, hvor tæt man var.
  if (on && DUNGEON.floors.solo.on && !won && f.enemy && isFloorEnemy(f.enemy.id)) {
    end.boss = Math.max(0, Math.min(1, f.enemy.hp / f.enemy.maxHp));
    if (f.floor === s.dungeon.record + 1) s.dungeon.bossLeft = Math.min(s.dungeon.bossLeft, end.boss);
  }
  ev?.push(end);
  attemptStart.delete(h.id);
  f.floor = 0;
  f.room = 0;
}
/** Det floor, hver helts forsøg startede på. Kampen gemmes ikke, så det gør dette heller ikke. */
export const attemptStart = new Map<string, number>();

// ---------- Zone Dungeons ----------
// Reglerne for, hvad der er åbent, og skønnet over et run ligger i zonedungeon.ts. Her ligger det, kampen selv gør: at gå ind, rum for rum, lootet og døden.

/** Helte, der er i en Zone Dungeon lige nu. Hver af dem skal have sin egen Key. */
const delvers = (s: GameState): number => s.heroes.filter(h => h.fight.delve && !zdDef(h.fight.delve).free).length;
/** Om heltens stående ordre kan udføres nu: Dungeonen er åben og klaret én gang, og der er en Key, som ingen anden helt er på vej til at bruge. */
function autoReady(s: GameState, h: Hero): boolean {
  const id = h.auto!;
  const d = zdDef(id);
  if (!zdOpenFor(s, d) || !((s.zd.wins[id] ?? 0) >= 1)) return false;
  // En Dungeon uden Key (intro-dungeonen) kører, når dens pause er gået.
  return d.free ? (s.zd.cool[id] ?? 0) <= s.time : s.zd.keys > delvers(s);
}
/** Sender helten ind i en Zone Dungeon med fuldt liv, i det første rum. Den, der kalder, har tjekket, at det er tilladt (canEnterDelve). */
export function startDelve(s: GameState, h: Hero, id: ZdId): boolean {
  const f = h.fight;
  if (f.mode !== 'farm' || f.phase === 'dead') return false;
  f.mode = 'dungeon';
  f.delve = id;
  f.boss = null;
  f.floor = 0;
  f.room = 1;
  f.run = 0;
  f.shield = 0;
  f.hp = heroStats(s, h).maxHp;
  f.enemy = null;
  f.next = null;
  f.atk = 0;
  f.phase = 'walk';
  f.timer = ZD.walk;
  return true;
}
/**
 * Et rum i en Zone Dungeon er klaret. Efter et almindeligt rum går helten videre uden at hele. Når bossen falder, er runnet vundet:
 * det bruger en Key (Vault Keyring kan spare den) og giver basis-loot (Gold, Scrolls, ét gear-drop fra zonens slots og måske en Shard)
 * og en chance for hver af Dungeonens unikke drops: to Relics og en Keystone. Chase loot er ren RNG: der er ingen pity.
 */
function delveWin(s: GameState, h: Hero, ev?: GameEvent[]): void {
  const f = h.fight, id = f.delve!, room = f.room ?? 1;
  if (room <= zdRoomCount(id)) {
    f.room = room + 1;
    walk(s, h, ev);
    return;
  }
  const z = s.zd, def = zdDef(id), boss = zdEnemy(zdEnemyId(id, room)), firstWin = (z.wins[id] ?? 0) === 0;
  const done: GameEvent & { t: 'delve' } = { t: 'delve', hero: h.id, id, room, won: true, gold: 0, scrolls: 0, relics: [] };
  // Kort: Relic Polish i decket lægger til chancen for et run uden Key.
  const spare = relicValue(s, 'keyring') + cardFx(s).freeRun;
  // Intro-dungeonen koster aldrig en Key. Efter en sejr har den i stedet en pause.
  if (def.free) done.free = true;
  else if (spare > 0 && rand(s) < spare) done.free = true;
  else { z.keys = Math.max(0, z.keys - 1); z.used++; }
  z.wins[id] = (z.wins[id] ?? 0) + 1;
  z.won++;
  if (def.cooldown) z.cool[id] = s.time + def.cooldown;
  // Core Loop 2.0: den første sejr i intro-dungeonen åbner Abilities (med Power Strike) og Mining.
  if (LOOP2.on && !ATLAS.on && firstWin && id === BURROW.id) burrowUnlocks(s, ev);
  done.gold = boss.gold * ZD.gold * (1 + masteryBonus(s).gold) * goldMult(s);
  s.gold = s.gold.add(done.gold);
  s.lifetime.gold += done.gold;
  // Dungeon Greed (Gold Shop 2.0) giver flere Scrolls pr. run. Brøkdelen er en chance for én mere, og der slås kun med terningen, når den er købt.
  const greedy = def.scrolls * (1 + dungeonGreed(s)), base = Math.floor(greedy) + (greedy > Math.floor(greedy) && rand(s) < greedy - Math.floor(greedy) ? 1 : 0);
  done.scrolls = gainScrolls(s, base + (firstWin ? def.bonus ?? 0 : 0), 'dungeon');
  // Gear: ét item fra en af zonens slots, på Dungeonens tier.
  const slots = [...new Set(ZONES.find(x => x.id === def.zone)!.mobs.map(m => m.drop.slot))] as SlotId[];
  const slot = slots[Math.floor(rand(s) * slots.length)]!, before = s.gear[slot].best;
  addItems(s, slot, def.gear, 1);
  s.lifetime.drops++;
  done.gear = itemKey(slot, def.gear);
  if (s.gear[slot].best > before) ev?.push({ t: 'newTier', slot, tier: def.gear });
  if (!RUNS.on && rand(s) < ZD.shard) {
    const shard = SHARDS[Math.floor(rand(s) * SHARDS.length)]!.id;
    grantShards(s, { [shard]: 1 });
    done.shard = shard;
  }
  for (const r of RELICS) {
    if (r.dungeon !== id || !(rand(s) < r.chance)) continue;
    if (LOOP2.on) {
      // Roll Range med Auto-Keep Best: et fund, der ikke er bedre end det, man har, bliver til Scrolls.
      // `was` er det roll, man havde før fundet (til "+5% → +8%" på skærmen). Det ændrer intet i reglerne.
      const had = (z.relics[r.id] ?? 0) > 0, was = had ? rollOf(s, r.id) : undefined, q = rollQuality(s), best = keepRoll(s, r.id, q, had);
      z.relics[r.id] = 1;
      if (!best) done.scrolls += gainScrolls(s, LOOP2.salvage.relic, 'dungeon');
      done.relics.push({ id: r.id, level: 1, q, best, ...(was !== undefined ? { was } : {}) });
      continue;
    }
    if ((z.relics[r.id] ?? 0) < r.max) z.relics[r.id] = (z.relics[r.id] ?? 0) + 1;
    else done.scrolls += gainScrolls(s, ZD.relicScrolls, 'dungeon');
    done.relics.push({ id: r.id, level: z.relics[r.id] });
  }
  // Keystonen findes kun én gang. Den går i slottet hos helten, der fandt den, hvis det er tomt, og ellers hos den første helt med et tomt slot.
  // I Core Loop 2.0 har den en Roll Range og kan findes igen: et bedre roll afløser det gamle, og et lavere bliver til Scrolls.
  for (const k of KEYSTONES) {
    const had = z.keystones[k.id];
    if (k.dungeon !== id || (had && !LOOP2.on) || !(rand(s) < k.chance)) continue;
    if (LOOP2.on) {
      const was = had ? rollOf(s, k.id) : undefined, q = rollQuality(s), best = keepRoll(s, k.id, q, had);
      done.stone = { q, best, ...(was !== undefined ? { was } : {}) };
      if (!best) done.scrolls += gainScrolls(s, LOOP2.salvage.keystone, 'dungeon');
    }
    z.keystones[k.id] = true;
    done.keystone = k.id;
    if (had) continue;
    const to = h.keystone ? s.heroes.find(x => !x.keystone) : h;
    if (to) to.keystone = k.id;
  }
  z.scrolls += done.scrolls;
  ev?.push(done);
  // Atlas: et vundet run kan droppe en Booster Pack.
  if (ATLAS.on) dropPack(s, 'dungeon', ev, h.id);
  f.delve = null;
  f.room = 0;
  f.mode = 'farm';
  f.run = 0;
  walk(s, h, ev);
}
/** Core Loop 2.0: det, den første sejr i intro-dungeonen åbner. Abilities er åbne i samme øjeblik (abilitiesUnlocked ser på sejren). */
function burrowUnlocks(s: GameState, ev?: GameEvent[]): void {
  if (abilityTuning.on) {
    ev?.push({ t: 'unlock', feature: 'abilities' });
    syncAbilities(s, ev);
  }
  // 20-mobs runs: Mining åbner først, når zonens boss falder (bossWin).
  if (!RUNS.on) openMine(s, ev);
}
/** Helten døde i en Zone Dungeon (eller trak sig): ingen Key er brugt, og dens stående ordre stopper. */
export function endDelve(s: GameState, h: Hero, ev?: GameEvent[]): void {
  const f = h.fight, id = f.delve;
  if (!id) return;
  s.zd.lost++;
  h.auto = null;
  ev?.push({ t: 'delve', hero: h.id, id, room: (f.room ?? 1) - 1, gold: 0, scrolls: 0, relics: [] });
  f.delve = null;
  f.room = 0;
}

// ---------- vurdering af sværhedsgrad ----------

export type Difficulty = 'easy' | 'fair' | 'hard' | 'deadly';

export interface Estimate {
  /** Sekunder pr. kamp. */
  timeToKill: number;
  /** Skade, helten tager i én kamp. */
  damageTaken: number;
  /** Om helten vinder en enkelt kamp fra fuldt liv. Afgør et bossforsøg. */
  wins: boolean;
  /** Forventede kills pr. minut med gang, heling og dødsfald regnet med. */
  killsPerMinute: number;
  difficulty: Difficulty;
}

/** Regner (uden tilfældighed) på, hvordan helten klarer sig mod en mob eller boss. */
/** `lv` er mobbens level i et 20-mobs run (se runEstimate i runs.ts, som regner et helt run). */
export function estimate(s: GameState, h: Hero, enemyId: string, hs: HeroStats = heroStats(s, h), lv?: number): Estimate {
  const base = enemyStats(enemyId);
  const e = lv ? { ...base, hp: base.hp * runHp(lv), dmg: base.dmg * runDmg(lv), armor: base.armor * runHp(lv) } : base;
  // Et gennemsnitligt slag efter crit og fjendens Armor (minus heltens Pierce).
  const armor = e.armor * (1 - hs.pierce);
  // Mod en boss ganges slaget med Boss damage fra Bounties, og mod Armor med Bone Charm. Wyrmscale Cloak gør abilities' cooldowns kortere.
  const dmg = hs.damage * (isBossLike(enemyId) ? bossDamageMult(s) : 1) * boneMult(s, e.armor), cds = cooldownSpeed(s);
  const CD = { flurry: ABILITY.flurry.cd / cds, bash: ABILITY.bash.cd / cds, lust: ABILITY.lust.every / cds, wind: ABILITY.wind.cd / cds };
  const hit = (1 - hs.critChance) * soak(dmg, armor) + hs.critChance * soak(dmg * hs.critMult, armor);
  // Charge: det første slag gør mere end de andre. Det, det gør ekstra, skal resten af slagene ikke klare.
  const first = hs.charge > 1
    ? (1 - hs.critChance) * soak(dmg * hs.charge, armor) + hs.critChance * soak(dmg * hs.critMult * hs.charge, armor)
    : hit;
  const none: Estimate = { timeToKill: Infinity, damageTaken: Infinity, wins: false, killsPerMinute: 0, difficulty: 'deadly' };
  // Keystones: Momentum Strike giver et forspring på det første slag, og Iron Thorns kaster Armor tilbage for hvert af fjendens slag.
  // Overkill Echo sender hele overskuddet af et drab videre, så ingen skade går tabt: kampen regnes uden at runde op til et helt slag,
  // og den sidste del af fjendens liv falder hurtigere (slagene er hårdere dér).
  const head = h.keystone === 'momentum' ? stoneValue(s, 'momentum') : 0;
  const echo = h.keystone === 'echo' ? keystoneDef('echo') : null;
  // Ability power (Sapphire) ganger det, abilities gør.
  const ap = 1 + hs.ap;
  // Mod et rum i dungeonen gælder heltens dungeon-opsæt, ellers det til zoner og bosser.
  const ab = loadout(s, h, isFloorEnemy(enemyId) || isZdEnemy(enemyId) ? 'dungeon' : 'zones');
  // Execute gør det samme som Overkill Echos tillæg: den sidste del af fjendens liv falder hurtigere. De ganges med hinanden.
  const finish = (1 + (echo ? stoneValue(s, 'echo') : 0)) * (1 + (ab?.execute ? executeDmg(ab.execute) * ap : 0));
  const pre = finish > 1 ? e.hp * (echo?.below ?? ABILITY.execute.below) * (1 - 1 / finish) : 0;
  const whole = (hits: number): number => (echo ? Math.max(hits, 1e-3) : Math.max(1, Math.ceil(hits - 1e-9)));
  const thorns = h.keystone === 'thorns' ? thornsDamage(s, hs.block) * e.speed : 0;
  let timeToKill: number, idle = 0;
  if (!ab) {
    // Skade pr. sekund, når det, fjenden heler imens, er trukket fra.
    const dps = hit * hs.speed + thorns - e.regen * e.hp;
    if (dps <= 0) return none;
    // Kampen slutter på et helt slag.
    timeToKill = (whole(((e.hp - pre - (first - hit)) / dps) * hs.speed) - head) / hs.speed;
  } else {
    // Med abilities: et gennemsnitligt slag ganget med m, og skaden pr. sekund, når Bloodlust ganger med L.
    const hitAt = (m: number) => (1 - hs.critChance) * soak(dmg * m, armor) + hs.critChance * soak(dmg * hs.critMult * m, armor);
    const dpsAt = (L: number): number => {
      let per = hitAt(L);
      if (ab.power) per += (hitAt(L * powerMult(ab.power) * ap) - per) / ABILITY.power.every;
      let d = per * hs.speed, regen = e.regen * e.hp;
      if (ab.flurry) {
        d += (ABILITY.flurry.hits * hitAt(L * flurryDmg(ab.flurry) * ap)) / CD.flurry;
        regen *= 1 - Math.min(1, ABILITY.flurry.pause / CD.flurry);
      }
      if (ab.bash) d += hitAt(L * ABILITY.bash.dmg * ap) / CD.bash;
      return d + thorns - regen;
    };
    // Bloodlust deler kampen i stykker med hver sin skade. Uden den er der ét stykke.
    const top = ab.lust ? ABILITY.lust.max : 0, step = ab.lust ? lustDmg(ab.lust) * ap : 0;
    let left = e.hp - pre - (first - hit), t = 0;
    for (let k = 0; ; k++) {
      const dps = dpsAt(1 + step * k), seg = k < top ? CD.lust : Infinity;
      if (dps > 0 && left <= dps * seg) { t += left / dps; break; }
      if (k >= top) return none;
      left = Math.min(e.hp, left - dps * seg);
      t += seg;
    }
    timeToKill = (whole(t * hs.speed) - head) / hs.speed;
    // Shield Bash: fjenden står stille et øjeblik for hver cooldown.
    if (ab.bash) idle = Math.min(timeToKill, bashStun(ab.bash) * Math.floor(timeToKill / CD.bash));
  }
  // I et run slår helten først, når begge angrebsbjælker er fulde på samme tid, så fjenden når ikke sit slag i det øjeblik, den falder.
  const blows = Math.floor((timeToKill - idle) * e.speed - (lv ? 1e-9 : 0));
  // Iron Skin: en del af fjendens slag rammer, mens heltens Armor er højere. Mod en boss starter den klar, og i zonerne går dens cooldown fra kamp til kamp.
  let skinUp = 0, skinBlock = hs.block;
  if (ab?.skin && Number.isFinite(timeToKill)) {
    const cd = ABILITY.skin.cd / cds, on = ABILITY.skin.time;
    skinUp = isBossLike(enemyId)
      ? Math.min(1, (Math.floor(timeToKill / cd) * on + Math.min(on, timeToKill % cd)) / Math.max(timeToKill, 1e-9))
      : Math.min(1, on / cd);
    skinBlock = hs.block * (1 + skinArmor(ab.skin) * ap);
  }
  const took = (d: number): number => (skinUp > 0 ? (1 - skinUp) * soak(d, hs.block) + skinUp * soak(d, skinBlock) : soak(d, hs.block));
  let damageTaken = blows * took(e.dmg);
  if (e.enrage) {
    // Med Enrage bliver hvert slag hårdere, jo længere kampen har varet.
    // En kamp på over en million slag mod Enrage er tabt, og den tælles ikke slag for slag (ellers kan skønnet mod en alt for stærk boss tage en evighed).
    damageTaken = blows > 1e6 ? Infinity : 0;
    for (let i = 1; i <= blows && blows <= 1e6; i++) damageTaken += took(e.dmg * enrageMult(i / e.speed));
  }
  // Leech (Emerald): helten heler en andel af den skade, der skal til for at fælde fjenden.
  if (hs.leech > 0 && Number.isFinite(damageTaken)) damageTaken = Math.max(0, damageTaken - hs.leech * e.hp);
  // Second Wind giver liv midt i et bossforsøg. I dungeonen regner dungeonReach med den, én gang pr. blok.
  const wind = ab?.wind ? hs.maxHp * windHeal(ab.wind) * ap : 0;
  const wins = damageTaken < hs.maxHp + (isBossId(enemyId) ? wind : 0);
  if (!wins) return { timeToKill, damageTaken, wins, killsPerMinute: 0, difficulty: 'deadly' };

  // Rush: efter et drab er turen til den næste fjende kortere.
  const walkT = walkTime(s, h) * (ab?.rush ? 1 - Math.min(ABILITY.rush.most, rushWalk(ab.rush) * ap) : 1);
  const cycle = timeToKill + walkT;
  const net = damageTaken - hs.maxHp * walkHeal(s) - (wind * cycle) / CD.wind;
  if (net <= 0) {
    return { timeToKill, damageTaken, wins, killsPerMinute: 60 / cycle, difficulty: damageTaken < hs.maxHp * 0.25 ? 'easy' : 'fair' };
  }
  // Helten taber lidt liv pr. kamp og dør til sidst. Så går der respawn-tid.
  const fights = Math.floor((hs.maxHp - damageTaken) / net) + 1;
  const time = fights * cycle + timeToKill * 0.5 + respawnTime(s) + walkT;
  return { timeToKill, damageTaken, wins, killsPerMinute: (60 * fights) / time, difficulty: fights >= 20 ? 'fair' : 'hard' };
}
