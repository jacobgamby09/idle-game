import { describe, expect, it } from 'vitest';
import { modes, orderModes, type Mode } from './modes';

describe('Aktiviteter i Menu', () => {
  const available: Mode[] = [
    ...modes.filter(m => m.id !== 'zones'),
    { id: 'forge', art: '' }, { id: 'cards', art: '' }, { id: 'mastery', art: '' },
  ];
  const order = (ids: string[]) => orderModes(available, ids).map(m => m.id);

  it('viser tre valgte genveje først og alle andre én gang i normal rækkefølge', () => {
    expect(order(['cards', 'mastery', 'atlas'])).toEqual(['cards', 'mastery', 'atlas', 'dungeons', 'mining', 'forge']);
    expect(order([])).toEqual(['atlas', 'dungeons', 'mining', 'forge', 'cards', 'mastery']);
  });

  it('udfylder huller fra ændrede spilmodeller og ser bort fra dubletter', () => {
    expect(order(['zones', 'mining', 'mining', 'old'])).toEqual(['mining', 'atlas', 'dungeons', 'forge', 'cards', 'mastery']);
    expect(order(['mining', 'dungeons', 'atlas', 'mastery']).slice(3)).toEqual(['forge', 'cards', 'mastery']);
  });
});
