import { ATLAS, ATLAS_NODES, bossDef, mobBefore, mobDef, RUNS, SLOTS, WORLDS, ZONES, zoneDef, type MobDef, type SlotDef, type SlotId, type ZoneDef } from './data';
import { atlasNode, clearQueue, conquered, isAtlasNode, nodeOfBoss, nodeOpen, nodeVisible } from './atlas';
import { spawn } from './combat';
import { heroStats } from './hero';
import { isChestEnemy } from './chest';
import { leaveMine } from './mining';
import { isMountEnemy } from './mount';
import type { GameState, Hero } from './state';

export function zoneOpen(s: GameState, zoneId: string): boolean {
  const z = zoneDef(zoneId);
  return !z.unlockedBy || !!s.defeated[z.unlockedBy];
}

export function openZones(s: GameState): ZoneDef[] {
  return ZONES.filter(z => zoneOpen(s, z.id));
}

/** Kravet til en mob: kills på zonens forrige mob, fx Slime 12/25. */
export interface MobGate { mob: string; kills: number; need: number }

/**
 * Kravet, der åbner en mob, med fremskridt. null for en mob uden krav (zonens første).
 * Inde i en zone åbner kills på én mob den næste, så vejen er lineær, og det, der er åbnet, kan vælges frit.
 */
export function mobGate(s: GameState, mobId: string): MobGate | null {
  const m = mobDef(mobId), prev = mobBefore(mobId);
  // 20-mobs runs: kravet er, at zonens forrige mob er klaret 20/20 i ét run. `kills` er det bedste trin, den er nået til.
  if (RUNS.on) return prev ? { mob: prev.id, kills: (s.runs.clears[prev.id] ?? 0) > 0 ? RUNS.len : Math.min(RUNS.len - 1, s.runs.best[prev.id] ?? 0), need: RUNS.len } : null;
  return prev && m.unlock > 0 ? { mob: prev.id, kills: s.kills[prev.id] ?? 0, need: m.unlock } : null;
}

/**
 * Om en mob kan vælges: zonen er åben, og kravet er klaret. Kills forsvinder aldrig, så det, der er åbnet, bliver åbent,
 * også når en ascension sender helten hjem. Mobs i et gem fra før kravene kom er åbne uden om dem (`mobsOpen`).
 */
export function mobOpen(s: GameState, mobId: string): boolean {
  // Atlas: en node kan vælges, når den er erobret (den kan farmes) eller kan angribes (en af dens naboer er erobret).
  // En Landmark-node er en kamp mod en vogter og kan ikke vælges som mob.
  if (ATLAS.on) return isAtlasNode(mobId) && atlasNode(mobId).size !== 'landmark' && (conquered(s, mobId) || nodeOpen(s, mobId));
  const m = mobDef(mobId);
  if (!zoneOpen(s, m.zone)) return false;
  if (s.mobsOpen[m.id]) return true;
  const g = mobGate(s, mobId);
  return !g || g.kills >= g.need;
}

/** De mobs, der kan vælges nu, på tværs af de åbne zoner. */
export function openMobs(s: GameState): MobDef[] {
  if (ATLAS.on) return ATLAS_NODES.filter(n => mobOpen(s, n.id)).map(n => mobDef(n.id));
  return openZones(s).flatMap(z => z.mobs.filter(m => mobOpen(s, m.id)));
}

/** Om et gear-slot er i brug endnu. Shield er skjult, til Forest er åben (eller man har fundet et). */
export function slotOpen(s: GameState, slot: SlotId): boolean {
  const d = SLOTS.find(x => x.id === slot)!;
  // Atlas: et slot er i brug, når en node, der dropper det, kan ses på kortet.
  if (ATLAS.on) return !d.zone || s.gear[slot].best > 0 || ATLAS_NODES.some(n => n.drop?.slot === slot && nodeVisible(s, n.id));
  return !d.zone || zoneOpen(s, d.zone) || s.gear[slot].best > 0;
}

export function openSlots(s: GameState): SlotDef[] {
  return SLOTS.filter(d => slotOpen(s, d.id));
}

export interface ReqProgress { mob: string; kills: number; need: number; done: boolean }

/** Bossens kill-krav med fremskridt, fx Wolf 63/100. */
export function reqProgress(s: GameState, bossId: string): ReqProgress[] {
  // 20-mobs runs: bossen er klar, når zonens sidste mob er klaret 20/20. Det afløser kill-kravene.
  if (RUNS.on) {
    const last = zoneDef(bossDef(bossId).zone).mobs.at(-1)!, done = (s.runs.clears[last.id] ?? 0) > 0;
    return [{ mob: last.id, kills: done ? RUNS.len : Math.min(RUNS.len - 1, s.runs.best[last.id] ?? 0), need: RUNS.len, done }];
  }
  return bossDef(bossId).req.map(r => {
    const kills = s.kills[r.mob] ?? 0;
    return { mob: r.mob, kills, need: r.kills, done: kills >= r.kills };
  });
}

/**
 * locked: zonen er ikke åben (eller en warden venter på zonens boss)
 * requirements: kill-kravet er ikke opfyldt
 * ready: kan udfordres
 * defeated: klaret (kan ikke farmes)
 */
export type BossStatus = 'locked' | 'requirements' | 'ready' | 'defeated';

export function bossStatus(s: GameState, bossId: string): BossStatus {
  // Atlas: en boss (eller en vogter) står på sin Landmark-node og kan udfordres, når noden kan angribes. Der er ingen krav om kills.
  if (ATLAS.on) {
    const n = nodeOfBoss(bossId);
    return !n ? 'locked' : conquered(s, n.id) ? 'defeated' : nodeOpen(s, n.id) ? 'ready' : 'locked';
  }
  const b = bossDef(bossId);
  if (s.defeated[b.id]) return 'defeated';
  if (!zoneOpen(s, b.zone) || (b.after && !s.defeated[b.after])) return 'locked';
  return reqProgress(s, bossId).every(r => r.done) ? 'ready' : 'requirements';
}

/** Om en helt kan starte et bossforsøg nu. Et forsøg koster intet, når kravet er opfyldt. */
export function canChallenge(s: GameState, h: Hero, bossId: string): boolean {
  if (bossStatus(s, bossId) !== 'ready') return false;
  // En helt, der hakker på årer i minen (ikke i et forsøg mod en Mine Boss), kan udfordre en boss direkte derfra.
  if (!(h.fight.mode === 'farm' || mining(h)) || h.fight.phase === 'dead') return false;
  // Et mount i banen skal fanges først, så det ikke går tabt i et bossforsøg.
  if ((h.fight.next && isMountEnemy(h.fight.next)) || (h.fight.enemy && isMountEnemy(h.fight.enemy.id))) return false;
  return !s.heroes.some(x => x.fight.mode === 'boss' && x.fight.boss === bossId);
}

/** Om helten hakker på årer i minen, og altså kan sendes videre direkte derfra. Et forsøg mod en Mine Boss kan ikke afbrydes. */
const mining = (h: Hero): boolean => h.fight.mode === 'mine' && !h.fight.boss;

/**
 * Starter et bossforsøg: én helt med fuldt liv. Dør helten, stopper forsøget, og bossen har fuldt liv næste gang.
 * En helt, der kommer fra minen, går tilbage til sin åre bagefter (`Hero.mine` står, som ved et forsøg mod en Mine Boss).
 */
export function challenge(s: GameState, h: Hero, bossId: string): boolean {
  if (!canChallenge(s, h, bossId)) return false;
  const f = h.fight;
  // Åren, helten var på vej mod, er ikke et møde i en zone.
  if (mining(h)) f.next = null;
  f.mode = 'boss';
  f.boss = bossId;
  f.run = 0;
  f.shield = 0;
  f.hp = heroStats(s, h).maxHp;
  spawn(f, bossId);
  s.lifetime.bossAttempts++;
  return true;
}

/**
 * Sender en helt til en mob, der er åben. En helt, der hakker på årer i minen, forlader minen og går direkte til mobben
 * (version 73: før skulle den kaldes tilbage først). Midt i et bossforsøg, et forsøg mod en Mine Boss eller en Dungeon kan den ikke sendes.
 * Atlas: at sende helten er en ny ordre, så dens rute-kø ryddes (`keepQueue` lader den stå).
 */
export function setTarget(s: GameState, h: Hero, mobId: string, keepQueue = false): boolean {
  if (!mobOpen(s, mobId)) return false;
  const fromMine = mining(h);
  if (fromMine) leaveMine(s, h);
  if (h.fight.mode !== 'farm') return false;
  if (!keepQueue) { clearQueue(h); h.route = null; }
  const moved = h.target !== mobId || fromMine;
  h.target = mobId;
  const f = h.fight;
  // 20-mobs runs: på en ny mob starter et nyt run fra 1/20, med det liv helten har (kun et clear og en død giver fuldt liv).
  if (RUNS.on && moved) { f.run = 0; f.shield = 0; }
  // Atlas (version 93, Jacobs ønske): en helt, der sendes til en ny node, starter dér med fuldt liv, så den ikke går halvdød ind i den næste kamp.
  // Run Shield følger ikke med: det gives stadig kun ved et clear og efter en død.
  if (ATLAS.on && moved) f.hp = heroStats(s, h).maxHp;
  if (f.phase === 'fight' && (moved || !RUNS.on)) {
    // Et mount eller en kiste, helten står over for, bliver stående som det næste møde, så det ikke kan mistes ved at skifte mob.
    f.next = f.enemy && (isMountEnemy(f.enemy.id) || isChestEnemy(f.enemy.id)) ? f.enemy.id : null;
    f.enemy = null;
    f.phase = 'walk';
    f.timer = 0;
    f.atk = 0;
  }
  return true;
}

export function worldCleared(s: GameState, worldId: number): boolean {
  const w = WORLDS.find(x => x.id === worldId);
  return !!w && !!s.defeated[w.warden.id];
}
