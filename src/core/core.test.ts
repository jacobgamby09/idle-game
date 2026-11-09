import { describe, expect, it } from 'vitest';
import { Decimal, advance, fmt, newGame, tick } from './index';

describe('fmt', () => {
  it('viser små tal som hele tal med tusindtalsskilletegn', () => {
    expect(fmt(0)).toBe('0');
    expect(fmt(42.9)).toBe('42');
    expect(fmt(9999)).toBe('9,999');
  });
  it('bruger enheder fra 10.000', () => {
    expect(fmt(12_480)).toBe('12.5k');
    expect(fmt(999_999)).toBe('1.00M');
    expect(fmt(3.2e12)).toBe('3.20T');
  });
  it('går over til videnskabelig notation', () => {
    expect(fmt(1.5e15)).toBe('1.50e15');
    expect(fmt(new Decimal('1e1000000'))).toBe('1.00e1.00M');
  });
  it('håndterer negative tal', () => {
    expect(fmt(-5)).toBe('-5');
  });
});

describe('tick og advance', () => {
  it('ignorerer nul og negativ tid', () => {
    const s = newGame();
    tick(s, 0);
    tick(s, -1);
    tick(s, NaN);
    expect(s.time).toBe(0);
  });
  it('fremskriver i faste skridt', () => {
    const s = newGame();
    advance(s, 10);
    expect(s.time).toBeCloseTo(10, 6);
  });
});
