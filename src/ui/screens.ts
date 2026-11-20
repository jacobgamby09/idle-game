export type Screen = 'battle' | 'menu' | 'gear' | 'hero' | 'shop' | 'ascension' | 'mastery' | 'trophies' | 'mounts' | 'bounties' | 'zones' | 'stats' | 'options' | 'logs';

export const TITLES: Record<Screen, string> = {
  battle: 'Battle',
  menu: 'Menu',
  gear: 'Gear',
  hero: 'Heroes',
  shop: 'Shop',
  ascension: 'Ascension',
  mastery: 'Mastery',
  trophies: 'Trophy board',
  mounts: 'Mounts',
  bounties: 'Bounties',
  zones: 'Zones',
  stats: 'Stats',
  options: 'Options',
  logs: 'Logs',
};
