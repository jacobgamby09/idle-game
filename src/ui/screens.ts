export type Screen = 'battle' | 'menu' | 'gear' | 'hero' | 'ascension' | 'mastery' | 'trophies' | 'zones' | 'stats' | 'options' | 'logs';

export const TITLES: Record<Screen, string> = {
  battle: 'Battle',
  menu: 'Menu',
  gear: 'Gear',
  hero: 'Heroes',
  ascension: 'Ascension',
  mastery: 'Mastery',
  trophies: 'Trophy board',
  zones: 'Zones',
  stats: 'Stats',
  options: 'Options',
  logs: 'Logs',
};
