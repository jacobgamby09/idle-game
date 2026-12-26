// Unlock-kortet: når noget stort er låst op, kommer der et kort over bundbaren, som fører til skærmen og kan lukkes med "Later"
// (Jacobs ønske 21. nov. 2026, prøvet som skitse i art/qol-bud.html). Her ligger køen og kortenes tekster. Kortet selv er UnlockCard.svelte.
// Kun det store får et kort: en ny skærm, en ny zone, et nyt gear-slot, en ny helt og det første mount. Resten er beskeder.
import { ATLAS, CARDS, RUNS, ZONES, mountDef, slotOpen, type GameEvent, type GameState } from '../core/index';
import type { IconName } from './Icon.svelte';
import type { Screen } from './screens';

/** Et kort i køen. `art` er en figur i pixel art i stedet for ikonet (et mount eller en helt). */
export interface Unlock {
  key: string;
  screen: Screen;
  icon: IconName;
  art?: { kind: 'mount'; id: string } | { kind: 'hero'; variant: number };
  /** Ordet over titlen, fx "New" eller "Mount found". */
  kicker: string;
  title: string;
  text: string;
  /** En zone, Zones skal folde ud, når kortet åbnes. */
  zone?: string;
}

export const unlocks = $state({
  /** Kort, der venter. Det første vises. */
  queue: [] as Unlock[],
  /** Kortets højde, så beskederne kan stå over det. */
  cardH: 0,
});

export const UNLOCKS = {
  mastery: { key: 'mastery', screen: 'mastery', icon: 'trophy', kicker: 'New', title: 'Mastery', text: 'Every kill has counted toward a trophy for that mob. Trophies give bonuses that stay for good.' },
  abilities: { key: 'abilities', screen: 'abilities', icon: 'ability', kicker: 'New', title: 'Abilities', text: 'Your hero has learned Power Strike. Abilities fight on their own, and Scrolls make them stronger.' },
  bounties: { key: 'bounties', screen: 'bounties', icon: 'board', kicker: 'New', title: 'Bounties', text: 'Small goals that pay Marks, and Marks buy perks. The first one is waiting on the board.' },
  chests: { key: 'chests', screen: 'chests', icon: 'crate', kicker: 'New', title: 'Chests', text: 'Chests you find are kept until you open them. Put Shards in a chest to decide what it gives.' },
  // Cards åbner, hvor shoppen åbnede (kernen kalder den stadig 'shop'), så kortet har samme nøgle.
  shop: CARDS.on ? { key: 'shop', screen: 'cards', icon: 'cards', kicker: 'New', title: 'Cards', text: ATLAS.on ? 'Booster Packs of three cards drop as you play: from wins on double-ring nodes, Dungeons and Landmarks. Every card you own helps all heroes, and the cards in your deck do more. The Starter Pack is waiting.' : 'Gold buys Booster Packs of three cards. Every card you own helps all heroes, and the cards in your deck do more. The Starter Pack is waiting.' }
  : { key: 'shop', screen: 'shop', icon: 'coin', kicker: 'New', title: 'Shop', text: RUNS.on ? 'Spend Gold on upgrades for all heroes: faster fights, more Gold, more Damage and Health.' : 'Spend Gold on new enemies to meet and on upgrades for all heroes: faster fights, more Gold, more Damage and Health.' },
  ascension: { key: 'ascension', screen: 'ascension', icon: 'star', kicker: 'New', title: 'Ascension', text: 'A hero stops at its level cap. Ascend there: it starts over stronger, with a higher cap and a star to place.' },
  dungeons: { key: 'dungeons', screen: 'dungeons', icon: 'key', kicker: 'New', title: 'Dungeons', text: ATLAS.on ? 'Hard rooms and a boss on one life. Mossy Burrow is the first, and it costs no Key.' : 'Hard rooms and a boss on one life. Mossy Burrow is the first. Clear it to learn Abilities and open the mine.' },
  mining: { key: 'mining', screen: 'mining', icon: 'pick', kicker: 'New', title: 'Mining', text: 'Send a hero into the mine instead of into a fight. Ore pays for mining upgrades and for The Forge, which makes all your gear stronger.' },
  shield: { key: 'shield', screen: 'gear', icon: 'shield', kicker: 'New gear slot', title: 'Shield', text: ATLAS.on ? 'Shields give Armor, which is taken off every hit your heroes take. Spider Nook drops the first.' : 'Shields give Armor, which is taken off every hit your heroes take. Forest spiders drop them.' },
} satisfies Record<string, Unlock>;

export const zoneUnlock = (zoneId: string): Unlock => {
  const z = ZONES.find(x => x.id === zoneId)!;
  return { key: 'zone:' + z.id, screen: 'zones', zone: z.id, icon: 'map', kicker: 'New zone', title: z.name, text: `Stronger mobs, better drops and a new boss. Send a hero to ${z.name} when it is ready.` };
};
export const mountUnlock = (mountId: string, rider: string, from: 'battle' | 'warden' = 'battle'): Unlock => {
  const name = mountDef(mountId).name;
  return {
    key: 'mount:' + mountId, screen: 'mounts', icon: 'mount', art: { kind: 'mount', id: mountId },
    kicker: from === 'warden' ? 'Guarded by The Warden' : 'Mount found', title: name,
    text: `${rider} rides ${name} from now on: faster between fights, a Charge on the first hit, and more Damage and Health.`,
  };
};
export const heroUnlock = (name: string, variant: number): Unlock =>
  ({ key: 'hero:' + variant, screen: 'hero', icon: 'hero', art: { kind: 'hero', variant }, kicker: 'New hero', title: name, text: `${name} joins the fight at Lv 1 and shares your gear. Send both heroes where you need them.` });

/** Lægger et kort i køen. Det samme kort ligger der kun én gang. */
export function announce(u: Unlock): void {
  if (!unlocks.queue.some(x => x.key === u.key)) unlocks.queue.push(u);
}

/** Fjerner det forreste kort (Later, eller fordi skærmen er åbnet). */
export function dismiss(): void {
  unlocks.queue.shift();
}

const riderOf = (s: GameState, mountId: string): string => s.heroes.find(h => h.mount === mountId)?.name ?? 'Your hero';

/**
 * Laver en hændelse fra kernen om til et kort. Returnerer true, når hændelsen har fået et kort.
 * `shieldWasOpen` er, om Shield-slottet var åbent før hændelsen, så slottet får sit kort, når en boss åbner dets zone.
 */
export function announceEvent(s: GameState, e: GameEvent, shieldWasOpen: boolean): boolean {
  if (e.t === 'unlock' && e.feature !== 'mounts') { announce(UNLOCKS[e.feature]); return true; }
  // En ny helt fra et floor i dungeonen.
  if (e.t === 'recruit') {
    const i = s.heroes.findIndex(h => h.id === e.hero);
    if (i > 0) announce(heroUnlock(s.heroes[i]!.name, i));
    return i > 0;
  }
  // Kun det første mount får kortet. Når level stiger, er det en besked.
  if (e.t === 'mount' && e.level === 1) { announce(mountUnlock(e.mount, riderOf(s, e.mount), e.from)); return true; }
  // Atlas: Shield-slottet viser sig, når en node, der dropper et Shield, kommer til syne på kortet. Zonerne har ingen kort.
  if (e.t === 'conquer' && !shieldWasOpen && slotOpen(s, 'shield')) announce(UNLOCKS.shield);
  if (e.t === 'bossWin') {
    const z = ATLAS.on ? undefined : ZONES.find(x => x.unlockedBy === e.boss);
    if (!z) return false;
    announce(zoneUnlock(z.id));
    if (!shieldWasOpen && slotOpen(s, 'shield')) announce(UNLOCKS.shield);
    return true;
  }
  return false;
}

/** Det samme efter et kort fravær, hvor der ikke er en oversigt: det nye, der skete imens, får sine kort. */
export function announceAway(
  s: GameState,
  r: { unlocked: readonly string[]; mounts: readonly { id: string; from: number }[]; bosses: readonly string[]; recruits: readonly string[] },
  shieldWasOpen: boolean,
): void {
  for (const f of r.unlocked) if (f in UNLOCKS) announce(UNLOCKS[f as keyof typeof UNLOCKS]);
  for (const id of r.recruits) {
    const i = s.heroes.findIndex(h => h.id === id);
    if (i > 0) announce(heroUnlock(s.heroes[i]!.name, i));
  }
  for (const m of r.mounts) if (m.from === 0) announce(mountUnlock(m.id, riderOf(s, m.id)));
  for (const b of ATLAS.on ? [] : r.bosses) {
    const z = ZONES.find(x => x.unlockedBy === b);
    if (z) announce(zoneUnlock(z.id));
  }
  if (!shieldWasOpen && slotOpen(s, 'shield')) announce(UNLOCKS.shield);
}
