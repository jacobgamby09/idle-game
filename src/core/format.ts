import Decimal, { type DecimalSource } from 'break_eternity.js';

const UNITS = ['k', 'M', 'B', 'T'];

/**
 * Tal til visning: 9,999 · 12.5k · 1.00M · 999T · 1.50e15 · 1.00e1.00M
 * Under 10.000 vises hele tal med tusindtalsskilletegn, derefter enheder og til sidst videnskabelig notation.
 */
export function fmt(value: DecimalSource): string {
  const d = new Decimal(value);
  if (d.lt(0)) return '-' + fmt(d.neg());
  if (d.lt(10_000)) return Math.floor(d.toNumber()).toLocaleString('en-US');

  if (d.lt(1e15)) {
    let v = d.toNumber();
    let i = -1;
    while (v >= 1000 && i < UNITS.length - 1) { v /= 1000; i++; }
    let s = v.toFixed(v < 10 ? 2 : v < 100 ? 1 : 0);
    if (Number(s) >= 1000 && i < UNITS.length - 1) { v /= 1000; i++; s = v.toFixed(2); }
    if (Number(s) < 1000) return s + (UNITS[i] ?? '');
  }

  const e = d.log10().floor();
  if (e.lt(1e15)) {
    let exp = e.toNumber();
    const m = d.div(Decimal.pow(10, exp)).toNumber();
    let s = m.toFixed(2);
    if (Number(s) >= 10) { exp += 1; s = (m / 10).toFixed(2); }
    return s + 'e' + (exp < 1e6 ? String(exp) : fmt(exp));
  }
  return d.toString();
}
