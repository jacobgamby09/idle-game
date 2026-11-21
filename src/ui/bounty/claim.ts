// Det, der sker i UI'et, når en bounty hentes: Marks flyver hjem til HUD'en, nyt på tavlen får en besked, og Hero 2 får et unlock-kort.
// Claim sker kun på skærmen Bounties.
import { BOUNTY, claimBounty } from '../../core/index';
import { game, save, ui } from '../game.svelte';
import { toast } from '../toasts.svelte';
import { announce, heroUnlock } from '../unlocks.svelte';

const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Små Marks, der flyver fra knappen op til tælleren i HUD'en. */
function flyMarks(from: Element, n: number): void {
  const home = document.getElementById('hud-marks'), box = from.closest('.app');
  if (calm || !home || !box) return;
  const p = box.getBoundingClientRect(), a = from.getBoundingClientRect(), h = home.getBoundingClientRect();
  for (let i = 0; i < n; i++) {
    const el = document.createElement('i');
    el.className = 'mark-fly';
    const x = a.left - p.left + a.width * (0.25 + 0.5 * Math.random()), y = a.top - p.top + a.height / 2 - 5;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    box.append(el);
    const dx = h.left - p.left + 4 - x, dy = h.top - p.top + 4 - y;
    const fly = el.animate([
      { transform: 'translate(0,0) rotate(45deg)', opacity: 1 },
      { transform: `translate(${dx * 0.4 + (Math.random() - 0.5) * 60}px,${dy * 0.3 - 20}px) rotate(45deg)`, opacity: 1, offset: 0.4 },
      { transform: `translate(${dx}px,${dy}px) rotate(45deg) scale(.6)`, opacity: 0.9 },
    ], { duration: 520 + i * 70, easing: 'ease-in-out' });
    const land = () => {
      el.remove();
      home.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 180 });
    };
    fly.onfinish = land;
    // Bliver siden skjult undervejs, skal mærket ikke blive hængende.
    fly.oncancel = () => el.remove();
  }
}

/** Henter opgaven på en plads. `from` er knappen, der blev trykket på. */
export function claim(slot: number, from: Element | null): void {
  const c = claimBounty(game, slot);
  if (!c) return;
  save();
  if (from) flyMarks(from, Math.min(6, 2 + c.marks));
  if (c.gilded) toast(`<b>Gilded</b> · double reward, +${c.marks} Marks`, 5000);
  if (c.recruited) {
    // Helten står på Battle med det samme. Heroes får et mærke, til skærmen er åbnet.
    if (ui.screen !== 'hero') ui.fresh.hero = true;
    announce(heroUnlock(game.heroes[1]?.name ?? 'Hero 2', 1));
  }
  if (c.chainDone) toast('<b>Getting started complete</b> · the board keeps bringing new bounties', 6000);
  else if (c.opened !== null) toast(`<b>${BOUNTY.labels[c.opened]} slot</b> opened on the board`, 5000);
}
