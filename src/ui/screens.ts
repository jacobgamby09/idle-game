export type Screen = 'battle' | 'menu' | 'dungeon' | 'gear' | 'hero' | 'shop' | 'ascension' | 'mastery' | 'trophies' | 'mounts' | 'bounties' | 'abilities' | 'zones' | 'stats' | 'wiki' | 'options' | 'logs';

export const TITLES: Record<Screen, string> = {
  battle: 'Battle',
  menu: 'Menu',
  dungeon: 'Endless Dungeon',
  gear: 'Gear',
  hero: 'Heroes',
  shop: 'Shop',
  ascension: 'Ascension',
  mastery: 'Mastery',
  trophies: 'Trophy board',
  mounts: 'Mounts',
  bounties: 'Bounties',
  abilities: 'Abilities',
  zones: 'Zones',
  stats: 'Stats',
  wiki: 'Wiki',
  options: 'Options',
  logs: 'Logs',
};
