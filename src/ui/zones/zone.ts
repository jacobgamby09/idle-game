// Fælles for Zones-skærmen, zonens ark og boss-blokken: zonens fremgang i ét ord eller tal, og hvem der udfordrer en boss.
import { RUNS, bossDef, bossStatus, canChallenge, challenge, estimate, reqProgress, type Hero, type ZoneDef } from '../../core/index';
import { game } from '../game.svelte';
import { toast } from '../toasts.svelte';

/**
 * Zonens fremgang: klaret (bossen er faldet), eller hvor mange af zonens mobs der er klaret 20/20 ("1/3").
 * Uden 20-mobs runs (de ældre modeller) er det andelen af bossens kill-krav.
 */
export function zoneProgress(z: ZoneDef): { done: boolean; text: string } {
  if (bossStatus(game, z.boss.id) === 'defeated') return { done: true, text: 'Cleared' };
  if (RUNS.on) return { done: false, text: `${z.mobs.filter(m => (game.runs.clears[m.id] ?? 0) > 0).length}/${z.mobs.length}` };
  const r = reqProgress(game, z.boss.id);
  return { done: false, text: Math.round((r.reduce((sum, x) => sum + Math.min(1, x.kills / x.need), 0) / Math.max(1, r.length)) * 100) + '%' };
}

/** Helten, der er i gang med et forsøg mod bossen, hvis der er en. */
export const bossFighter = (bossId: string): Hero | undefined => game.heroes.find(h => h.fight.mode === 'boss' && h.fight.boss === bossId);

/** Den helt, der har bedst chance mod bossen: en, der kan vinde, ellers den med mest skade pr. sekund. null, når ingen kan udfordre den nu. */
export function bossChampion(bossId: string): Hero | null {
  const ready = game.heroes.filter(h => canChallenge(game, h, bossId));
  if (!ready.length) return null;
  const scored = ready.map(h => ({ h, e: estimate(game, h, bossId) }));
  scored.sort((a, b) => Number(b.e.wins) - Number(a.e.wins) || a.e.timeToKill - b.e.timeToKill);
  return scored[0]!.h;
}

/** Starter et bossforsøg med den bedste helt. */
export function challengeBoss(bossId: string): boolean {
  const h = bossChampion(bossId);
  if (!h || !challenge(game, h, bossId)) return false;
  toast(`<b>${h.name}</b> challenges ${bossDef(bossId).name}`);
  return true;
}
