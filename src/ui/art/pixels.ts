// Små hjælpere til pixel art: lærreder uden udjævning, farveblanding og sprites tegnet som tekstgitre.

export type Pal = Record<string, string>;

export function mk(w: number, h: number): { c: HTMLCanvasElement; x: CanvasRenderingContext2D } {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d')!;
  x.imageSmoothingEnabled = false;
  return { c, x };
}

const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

/** Blander to hex-farver. k = 0 giver a, k = 1 giver b. */
export function mix(a: string, b: string, k: number): string {
  const A = rgb(a), B = rgb(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i]! - v) * k).toString(16).padStart(2, '0')).join('');
}

/** Tegner et gitter af tegn som pixels. '.' er gennemsigtig, og hvert andet tegn slås op i paletten. */
export function raster(rows: readonly string[], pal: Pal): HTMLCanvasElement {
  const w = rows[0]?.length ?? 0;
  const s = mk(w, rows.length);
  rows.forEach((r, y) => {
    for (let i = 0; i < w; i++) {
      const ch = r[i];
      if (!ch || ch === '.') continue;
      const col = pal[ch];
      if (!col) continue;
      s.x.fillStyle = col;
      s.x.fillRect(i, y, 1, 1);
    }
  });
  return s.c;
}

/** Samme form i én farve. Bruges til blink, når en figur bliver ramt. */
export function rasterFlat(rows: readonly string[], col: string): HTMLCanvasElement {
  const pal: Pal = {};
  for (const r of rows) for (const ch of r) if (ch !== '.') pal[ch] = col;
  return raster(rows, pal);
}

/** Spejler en venstre halvdel til en hel, symmetrisk figur. */
export const mirror = (half: readonly string[]): string[] => half.map(r => r + [...r].reverse().join(''));
