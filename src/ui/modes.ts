import type { IconName } from './Icon.svelte';
import type { Screen } from './screens';
import { hdBgUrl } from './art/hd';
import atlasArt from './art/assets/backgrounds/mode-atlas.webp';
import portalArt from './art/assets/backgrounds/mode-portal.webp';

export type Mode = { id: Screen; art: string; icon?: IconName };
export const modes: Mode[] = [
  { id: 'zones', art: hdBgUrl('meadow')! },
  { id: 'atlas', art: atlasArt },
  { id: 'dungeons', art: portalArt },
  { id: 'mining', art: hdBgUrl('mine')!, icon: 'pick' },
];

/** Bevar rækkefølgen i favoritlisten. Ignorér forældede, skjulte og dublerede valg. */
export function orderModes(available: Mode[], favorites: string[]): Mode[] {
  const first: Mode[] = [];
  for (const id of favorites) {
    const mode = available.find(m => m.id === id);
    if (mode && !first.includes(mode)) first.push(mode);
    if (first.length === 3) break;
  }
  return [...first, ...available.filter(m => !first.includes(m))];
}
