// Kister: et sjældent møde i banen. Helten slår kisten op med ét slag, og indholdet tæller med det samme (ingen Collect).
// Indholdet kommer fra en loot-tabel (CHESTS i data.ts): hver kiste har en liste af belønninger med vægt og mængde.
// En ny valuta, items eller relics bliver en ny slags belønning (Reward) og en linje i tabellen, og en ny slags kiste bliver en ny tabel.
import { CHESTS, CHEST_CHANCE, SHOP, mobDef, type ChestDef, type LootEntry, type Reward } from './data';
import { masteryBonus } from './mastery';
import { rand, randRange } from './rng';
import { goldMult } from './shop';
import type { GameState } from './state';

const BY = new Map(CHESTS.map(c => [c.id, c]));
const step = (id: string): number => SHOP.find(d => d.id === id)?.step ?? 0;

/** En kiste i banen har et fjende-id med dette foran, fx "chest:wooden". */
export const CHEST_PREFIX = 'chest:';
export const isChestEnemy = (enemyId: string): boolean => enemyId.startsWith(CHEST_PREFIX);
export const chestEnemyId = (chestId: string): string => CHEST_PREFIX + chestId;

export function chestDef(id: string): ChestDef {
  const d = BY.get(id.startsWith(CHEST_PREFIX) ? id.slice(CHEST_PREFIX.length) : id);
  if (!d) throw new Error('Unknown chest: ' + id);
  return d;
}

/** Chancen kan skrues på af simulatoren og af tests. */
export const chestTuning = { chance: CHEST_CHANCE };
/** Chancen for, at det næste møde er en kiste. Scout i shoppen hæver den. */
export const chestChance = (s: GameState): number => (chestTuning.chance <= 0 ? 0 : Math.min(1, chestTuning.chance + step('scout') * s.shop.scout));
/** Hvad Gold i kister ganges med. Haul i shoppen hæver det. */
export const chestGoldMult = (s: GameState): number => 1 + step('haul') * s.shop.haul;
/** Sektionen Treasure i shoppen viser sig, når den første kiste er åbnet. */
export const chestsUnlocked = (s: GameState): boolean => s.lifetime.chests > 0;

/** Vælger ét af flere ud fra deres vægt. Med kun ét valg slås der ikke med terningen. */
function pick<T extends { weight: number }>(s: GameState, list: readonly T[]): T {
  if (list.length === 1) return list[0]!;
  let r = rand(s) * list.reduce((n, x) => n + x.weight, 0);
  for (const x of list) if ((r -= x.weight) < 0) return x;
  return list[list.length - 1]!;
}

/** Hvilken slags kiste det næste møde er. */
export const pickChest = (s: GameState): ChestDef => pick(s, CHESTS);

/** Gør en linje i loot-tabellen til en belønning. Gold måles i kills på den mob, helten står på, så kisten følger zonen. */
function roll(s: GameState, e: LootEntry, mobId: string): Reward {
  switch (e.kind) {
    case 'gold':
      return { kind: 'gold', amount: mobDef(mobId).gold * randRange(s, e.min, e.max) * (1 + masteryBonus(s).gold) * goldMult(s) * chestGoldMult(s) };
  }
}

/** Slår en kistes indhold: én linje fra dens loot-tabel. */
export function rollChest(s: GameState, chest: ChestDef, mobId: string): Reward[] {
  return [roll(s, pick(s, chest.loot), mobId)];
}

/** Lægger en belønning til spillerens tilstand. Nye slags belønninger får deres egen gren her. */
export function grantReward(s: GameState, r: Reward): void {
  switch (r.kind) {
    case 'gold':
      s.gold = s.gold.add(r.amount);
      s.lifetime.gold += r.amount;
      s.lifetime.chestGold += r.amount;
      break;
  }
}

/** Åbner en kiste: indholdet slås, lægges til og returneres, så banen kan vise det. */
export function openChest(s: GameState, chestId: string, mobId: string): Reward[] {
  const rewards = rollChest(s, chestDef(chestId), mobId);
  for (const r of rewards) grantReward(s, r);
  s.lifetime.chests++;
  return rewards;
}
