// Gold-shoppen: Gold køber upgrades, der gælder alle helte. Hver upgrade har et maks, og prisen stiger for hvert level.
// Tempoet i Battle (tid mellem fjender, ventetid efter død, heling) starter langsomt og købes hurtigere her.
// Shoppen nulstilles ved prestige. Tallene ligger i SHOP i data.ts.
import { abilitiesUnlocked } from './ability';
import { cardFx } from './cards';
import { ATLAS, BOSSES, CARDS, LOOP2, RARE, RUNS, SHOP, TEMPO, WALK_HEAL, ZDUNGEONS, runLen, unlockFloor, type RareKind, type ShopDef, type ShopId } from './data';
import { gemBonus, mineOpen } from './forge';
import { mountWalkMult } from './mount';
import { bossSeen } from './perks';
import { relicValue, zdOpenFor } from './relics';
import type { GameState, Hero } from './state';

const BY = new Map(SHOP.map(d => [d.id, d]));

export function shopDef(id: ShopId): ShopDef {
  const d = BY.get(id);
  if (!d) throw new Error('Unknown shop upgrade: ' + id);
  return d;
}

/** Den samlede effekt af en upgrade på et bestemt level, fx 0,6 (sekunder) for Stride på level 3. */
export const shopEffect = (id: ShopId, level: number): number => shopDef(id).step * level;
// Cards & Booster Packs afløser shoppen: med kontakten tændt giver shoppens levels intet, og kortene lægger deres tal ind i funktionerne nederst.
const effect = (s: GameState, id: ShopId): number => (CARDS.on ? 0 : shopEffect(id, s.shop[id]));

/** Prisen for det næste level. */
export const shopCost = (s: GameState, id: ShopId): number => shopCostAt(id, s.shop[id]);
/** Prisen for level `n` + 1 af en upgrade (til gemmets omregning, når kortene afløser shoppen). */
export const shopCostAt = (id: ShopId, n: number): number => {
  const d = shopDef(id);
  // To-trins priskurve (20-mobs runs, version 72): blid vækst de første trin, og derefter den stejle.
  const soft = d.soft ?? (RUNS.on && d.max >= RUNS.soft.min ? RUNS.soft.steps : 0);
  if (RUNS.on && soft > 0) return Math.round(d.cost * Math.pow(d.ease ?? RUNS.soft.ease, Math.min(n, soft)) * Math.pow(d.late ?? d.growth, Math.max(0, n - soft)));
  if (d.late === undefined) return Math.round(d.cost * Math.pow(d.growth, n));
  return Math.round(d.cost * Math.pow(d.growth, Math.min(n, 1)) * Math.pow(d.late, Math.max(0, n - 1)));
};
export const shopMaxed = (s: GameState, id: ShopId): boolean => s.shop[id] >= shopDef(id).max;
/**
 * En sektion viser sig, når dens system er låst op: Unlocks og Battle fra start, Treasure, når den første kiste er fundet,
 * Dungeons & Loot, når den første Dungeon er åben, og Account sammen med shoppen (de to sidste kun i Core Loop 2.0).
 */
export const shopSectionOpen = (s: GameState, section: ShopDef['section']): boolean =>
  // 20-mobs runs: Unlocks og Treasure er sat på pause sammen med Elites, Golden Mobs og kister, og Mining har sine egne fire upgrades.
  section === 'treasure' ? !RUNS.on && s.lifetime.chests > 0
  : section === 'unlocks' ? !RUNS.on
  : section === 'dungeons' ? LOOP2.on && ZDUNGEONS.some(d => zdOpenFor(s, d))
  : section === 'mining' ? RUNS.on && mineOpen(s)
  : section === 'account' ? LOOP2.on
  : true;
/** Mining-sektionen (Mining-opgraderingerne, der koster Gold) viser sig, når Mining er åben. */
export const shopMiningOpen = (s: GameState): boolean => mineOpen(s);
/**
 * Engangskøbene viser sig ét ad gangen: Elites, når Abilities er åbne (så Scrolls først drypper fra kister og vogtere),
 * og Golden Mobs, når Elites er købt. Det, der er købt, står der altid.
 */
export function shopShown(s: GameState, id: ShopId): boolean {
  const d = shopDef(id);
  if (d.loop2 && !LOOP2.on) return false;
  if (d.runs && !RUNS.on) return false;
  if (RUNS.on && RUNS.hidden.includes(id)) return false;
  if (s.shop[id] > 0) return true;
  // Gold Shop 2.0: en upgrade viser sig, når det, den handler om, er mødt: abilities, Mastery og det første 20/20 clear.
  if (id === 'focus' || id === 'scavenger') return abilitiesUnlocked(s);
  if (id === 'tempo') return s.mastery.open;
  if (id === 'spoils' || id === 'fasttrack') return s.runs.total > 0;
  if (id === 'elites') return LOOP2.on || abilitiesUnlocked(s);
  if (id === 'goldens') return s.shop.elites > 0;
  // Boss Slayer viser sig, når den første boss kan udfordres, og Fortify, når Shield er i brug (Forest er åben).
  if (id === 'slayer') return bossSeen(s);
  if (id === 'fortify') return s.gear.shield.best > 0 || !!s.defeated[BOSSES[0]!.id];
  return true;
}
export const canBuyShop = (s: GameState, id: ShopId): boolean =>
  !CARDS.on && shopSectionOpen(s, shopDef(id).section) && shopShown(s, id) && !shopMaxed(s, id) && s.gold.gte(shopCost(s, id));

export function buyShop(s: GameState, id: ShopId): boolean {
  if (!canBuyShop(s, id)) return false;
  s.gold = s.gold.sub(shopCost(s, id));
  s.shop[id]++;
  return true;
}

/** Antal upgrades, der er råd til lige nu. */
export const shopAffordable = (s: GameState): number => SHOP.filter(d => canBuyShop(s, d.id)).length;
/** Hvor mange trin shoppen har i alt lige nu (uden Mining-sektionen), og hvor mange der er købt. */
export const shopSteps = (s: GameState): { bought: number; total: number } => {
  const list = SHOP.filter(d => (!d.loop2 || LOOP2.on) && (!d.runs || RUNS.on) && !(RUNS.on && RUNS.hidden.includes(d.id)));
  return { bought: list.reduce((n, d) => n + s.shop[d.id], 0), total: list.reduce((n, d) => n + d.max, 0) };
};

/** Shoppen er skjult, til dens floor i dungeonen er klaret. Derefter bliver den ved med at være åben. */
export const shopUnlocked = (s: GameState): boolean =>
  (LOOP2.on ? s.lifetime.kills >= (RUNS.on ? RUNS.shopKills : LOOP2.shopKills) : s.dungeon.record >= unlockFloor('shop')) || SHOP.some(d => s.shop[d.id] > 0);

// ---------- effekterne ----------
/** Om Elites eller Golden Mobs er købt (et engangskøb under Unlocks). */
export const rareUnlocked = (s: GameState, kind: RareKind): boolean => s.shop[RARE[kind].unlock] > 0;
/** Chancen for, at det næste møde i en zone er en Elite eller en Golden Mob. 0, til den er købt. */
export const rareChance = (s: GameState, kind: RareKind): number => (!RUNS.on && rareUnlocked(s, kind) ? RARE[kind].chance : 0);
/** Sekunder, helten går mellem to kampe. Stride trækker fra, og heltens mount ganger turen kortere. */
// Kort: Swift Stride trækker fra, ned til et gulv (CARDS.floor).
export const walkTime = (s: GameState, h: Hero): number =>
  (CARDS.on ? Math.max(CARDS.floor.walk, TEMPO.walk - cardFx(s).walk) : TEMPO.walk - effect(s, 'stride')) * (RUNS.on ? 1 : mountWalkMult(s, h));
/** Ventetiden efter død uden upgrades. Simulatoren kan flytte den (--oldtempo). */
export const tempoTuning = TEMPO;
/** Sekunder, før en død helt starter igen. */
export const respawnTime = (s: GameState): number =>
  (CARDS.on ? Math.max(CARDS.floor.respawn, tempoTuning.respawn - cardFx(s).respawn) : tempoTuning.respawn - effect(s, 'recovery'));
/** Andel af max-liv, helten heler på én tur mellem to kampe, uanset hvor lang turen er. */
// 20-mobs runs: Grove Dew ganger helingen op (den gjorde kisterne hyppigere, før de blev sat på pause).
export const walkHeal = (s: GameState): number => (WALK_HEAL + effect(s, 'rest') + cardFx(s).rest) * (RUNS.on ? 1 + relicValue(s, 'dew') : 1);
/** Hvad Gold fra kills ganges med. */
export const goldMult = (s: GameState): number => (1 + effect(s, 'bounty') + cardFx(s).gold) * (1 + gemBonus(s, 'amethyst'));
/** Hvad heltenes Damage og Health ganges med. */
export const damageMult = (s: GameState): number => 1 + effect(s, 'sharpen') + cardFx(s).dmg;
export const healthMult = (s: GameState): number => 1 + effect(s, 'toughen') + cardFx(s).hp;
// Core Loop 2.0: de nye upgrades. Uden køb er de alle 1 (eller 0).
/** Fortify: hvad heltenes Armor ganges med. */
export const armorMult = (s: GameState): number => 1 + effect(s, 'fortify') + cardFx(s).armor;
/** Keen Edge: tillæg til heltenes crit chance. */
export const critBonus = (s: GameState): number => effect(s, 'keen') + cardFx(s).crit;
/** Lucky Find: tillæg til det, mobbens dropchance ganges med. */
export const lootBonus = (s: GameState): number => effect(s, 'lucky');
/** Keysmith: hvad chancen for en Key ganges med. */
export const keyMult = (s: GameState): number => 1 + effect(s, 'keysmith') + cardFx(s).keys;
/** Shard Hunter: hvad chancen for en Shard ganges med. */
export const shardMult = (s: GameState): number => 1 + effect(s, 'shardhunter');
/** Chest Stash: ekstra pladser på kiste-lageret. */
export const stashSlots = (s: GameState): number => effect(s, 'stash');
/** Quick Study: hvad heltenes XP ganges med. */
export const studyMult = (s: GameState): number => 1 + effect(s, 'study') + cardFx(s).xp;
// Gold Shop 2.0 (20-mobs runs). Uden køb er de alle 0.
/** Quickness: tillæg til heltenes angreb pr. sekund. */
export const quickness = (s: GameState): number => effect(s, 'quickness');
/** Armor Piercing: andel af fjendens Armor, heltene ignorerer (oven i den fra mastery). */
export const pierceBonus = (s: GameState): number => effect(s, 'pierce') + cardFx(s).pierce;
/** Vanguard: skjoldet ved starten af et run, som en andel af heltens max-liv. */
export const vanguardShield = (s: GameState): number => effect(s, 'vanguard') + cardFx(s).shield;
/** Clear Spoils: tillæg til Gold fra et 20/20 clear. */
export const clearSpoils = (s: GameState): number => effect(s, 'spoils') + cardFx(s).spoils;
/** Dungeon Greed: tillæg til Scrolls fra et run i en Dungeon. */
export const dungeonGreed = (s: GameState): number => effect(s, 'greed') + cardFx(s).scrolls;
/** Scroll Scavenger: chancen for en Scroll fra et 20/20 clear. */
export const scavengerChance = (s: GameState): number => Math.min(1, effect(s, 'scavenger') + cardFx(s).scav);
/** Mastery Tempo: chancen for, at et kill tæller dobbelt mod trofæerne. */
export const masteryTempo = (s: GameState): number => Math.min(1, effect(s, 'tempo') + cardFx(s).tempo);
/** Det trin, et run på en mob starter på: 1/20, eller længere inde med Fast Track på en mob, der er klaret 20/20. */
export function runStart(s: GameState, mobId: string): number {
  if (!((s.runs.clears[mobId] ?? 0) > 0)) return 1;
  // Kort: Fast Track i decket lader et run på en klaret mob starte på sit eget trin (3/20 og et mere pr. level).
  // Atlas: et run starter højst en andel inde (ATLAS.fast), så Fast Track ikke springer et 10/10 run over.
  const len = runLen(mobId), most = ATLAS.on ? Math.max(1, Math.round(len * ATLAS.fast)) : len;
  return Math.min(most, Math.max(1 + effect(s, 'fasttrack'), cardFx(s).fast));
}
