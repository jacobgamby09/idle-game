import type { Tracking } from './stats/records';

// Lokale visningsvalg følger browseren. De ændrer hverken save-koden eller heltenes ruter.
const sketch = !!(globalThis as { __wardenSketch?: boolean }).__wardenSketch;
const prefix = 'warden-prototype:view:';
function read(key: string) {
  try { return sketch ? null : localStorage.getItem(prefix + key); } catch { return null; }
}
function write(key: string, value: string | null) {
  if (sketch) return;
  try {
    if (value === null) localStorage.removeItem(prefix + key);
    else localStorage.setItem(prefix + key, value);
  } catch { /* Privat vindue uden lager. Valget gælder stadig i denne session. */ }
}

export const preferences = $state({
  goal: read('goal'),
  compactPair: read('pair') === 'compact',
  favorites: read('favorites')?.split(',') ?? [],
});
export function setFavorites(ids: string[]) {
  preferences.favorites = ids;
  write('favorites', ids.join(','));
}
export function pinGoal(id: string | null) {
  preferences.goal = id;
  write('goal', id);
}
export function togglePair() {
  preferences.compactPair = !preferences.compactPair;
  write('pair', preferences.compactPair ? 'compact' : null);
}

export const readStats = () => read('stats');
export function rememberStats(view: Tracking | null) {
  if (!view) return write('stats',null);
  const { mark, goal, target } = view;
  write('stats',JSON.stringify({ mark, goal, target }));
}
