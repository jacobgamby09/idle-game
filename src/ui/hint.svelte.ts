// Tap-forklaringer (version 85): et tryk på en stat, et talent eller en fjendes egenskab viser en lille boble med, hvad det gør.
// Boblen er fælles for hele spillet (HintPop.svelte i App.svelte) og lukker ved det næste tryk hvor som helst.
export interface Hint { key: string; title: string; text: string; x: number; top: number; bottom: number }

export const hint = $state<{ open: Hint | null }>({ open: null });
// Et tryk på den samme ting igen lukker boblen: trykket lukker den først (pointerdown), og så må klikket ikke åbne den igen.
let shut = { key: '', at: 0 };

/** Viser forklaringen ved det, der blev trykket på. */
export function showHint(e: Event, title: string, text: string): void {
  e.stopPropagation();
  const el = e.currentTarget as HTMLElement | null;
  if (!el) return;
  const key = title + '|' + text, r = el.getBoundingClientRect();
  if (shut.key === key && performance.now() - shut.at < 400) return;
  hint.open = { key, title, text, x: r.left + r.width / 2, top: r.top, bottom: r.bottom };
}
export function hideHint(): void {
  if (!hint.open) return;
  shut = { key: hint.open.key, at: performance.now() };
  hint.open = null;
}
