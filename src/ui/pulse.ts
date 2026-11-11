// Små blink og hop i UI'et, når en belønning lander.
// Hvert element har højst én animation pr. slags: en ny afløser den gamle.
// Det er vigtigt, når siden ikke bliver tegnet (skjult fane eller panel). Der bliver animationer aldrig færdige,
// så uden afløsningen hober de sig op i tusindvis, mens spillet kører videre, og siden hakker, når man kommer tilbage.
const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const live = new WeakMap<Element, Map<string, Animation>>();

export function pulse(el: Element | null | undefined, kind: string, frames: Keyframe[], options: KeyframeAnimationOptions): void {
  if (!el || calm) return;
  let mine = live.get(el);
  if (!mine) live.set(el, (mine = new Map()));
  mine.get(kind)?.cancel();
  const a = el.animate(frames, options);
  mine.set(kind, a);
  const done = () => { if (mine.get(kind) === a) mine.delete(kind); };
  a.onfinish = done;
  a.oncancel = done;
}
