export type Screen = 'battle' | 'menu' | 'gear' | 'hero' | 'zones' | 'stats' | 'options' | 'logs';

export const TITLES: Record<Screen, string> = {
  battle: 'Battle',
  menu: 'Menu',
  gear: 'Gear',
  hero: 'Heroes',
  zones: 'Zones',
  stats: 'Stats',
  options: 'Options',
  logs: 'Logs',
};
