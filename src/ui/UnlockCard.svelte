<script lang="ts">
  // Unlock-kortet (se unlocks.svelte.ts): et kort over bundbaren, når noget stort er låst op.
  // Det bliver stående, til spilleren åbner skærmen eller trykker Later. Spillet kører videre imens, og NEW-mærket i menuen bliver.
  import { heroArt, mountArt } from './art/sprites';
  import { away, game, go, ui } from './game.svelte';
  import Icon from './Icon.svelte';
  import { dismiss, unlocks } from './unlocks.svelte';
  import { TITLES } from './screens';

  const card = $derived(away.report ? undefined : unlocks.queue[0]);
  let canvas: HTMLCanvasElement | undefined = $state();
  let h = $state(0);
  $effect(() => { unlocks.cardH = card ? h : 0; });

  // Står spilleren allerede på skærmen (eller går selv derhen), er kortet overflødigt.
  $effect(() => {
    const c = unlocks.queue[0];
    if (c && (ui.screen === c.screen || (c.screen === 'mastery' && ui.screen === 'trophies'))) dismiss();
  });

  // Figuren (et mount eller en helt) tegnes i hel skala, så den står skarpt.
  $effect(() => {
    const a = card?.art, c = canvas, x = c?.getContext('2d');
    if (!a || !c || !x) return;
    const pic = a.kind === 'mount' ? mountArt(a.id, '#120c22').wild[0]! : heroArt('#120c22', a.variant).frames[0]!;
    c.width = pic.width; c.height = pic.height;
    c.style.width = `${pic.width * 2}px`; c.style.height = `${pic.height * 2}px`;
    x.clearRect(0, 0, c.width, c.height);
    x.drawImage(pic, 0, 0);
  });

  function open() {
    const c = card;
    if (!c) return;
    dismiss();
    if (c.zone) ui.zone = c.zone;
    // En ny helts kort åbner Heroes med den helt valgt.
    go(c.screen, c.art?.kind === 'hero' ? Math.min(c.art.variant, game.heroes.length - 1) : undefined);
  }
</script>

{#if card}
  {#key card.key}
    <aside class="unlock" bind:clientHeight={h} aria-live="polite" aria-label="{card.kicker}: {card.title}">
      <div class="top">
        <span class="pic" class:art={!!card.art}>
          {#if card.art}<canvas bind:this={canvas} aria-hidden="true"></canvas>{:else}<Icon name={card.icon} size={26} />{/if}
        </span>
        <div class="txt">
          <span class="kick">{card.kicker}{#if unlocks.queue.length > 1}<em>+{unlocks.queue.length - 1} more</em>{/if}</span>
          <b>{card.title}</b>
          <p>{card.text}</p>
        </div>
      </div>
      <div class="row">
        <button type="button" class="btn" onclick={dismiss}>Later</button>
        <button type="button" class="btn primary" onclick={open}>Open {TITLES[card.screen]} ›</button>
      </div>
    </aside>
  {/key}
{/if}

<style>
  .unlock { flex: none; margin: 0 var(--gutter-r) 10px var(--gutter-l); padding: 12px; display: flex; flex-direction: column; gap: 10px; background: var(--surface); border: 2px solid var(--accent); border-radius: 14px; box-shadow: 0 0 0 4px var(--accent-soft), 0 -8px 24px rgba(10, 6, 24, .55); animation: rise .28s cubic-bezier(.2, .9, .3, 1.2), glow 1.1s ease-out; }
  @keyframes rise { from { transform: translateY(40px); opacity: 0; } }
  @keyframes glow { from { box-shadow: 0 0 0 14px rgba(142, 150, 255, .45), 0 -8px 24px rgba(10, 6, 24, .55); } }
  @media (prefers-reduced-motion: reduce) { .unlock { animation: none; } }
  .top { display: flex; gap: 12px; align-items: flex-start; }
  .pic { flex: none; width: 58px; height: 58px; border: 1.5px solid var(--ink); border-radius: 14px; background: var(--bg); display: grid; place-items: center; color: var(--accent); }
  .pic.art { background: #120c22; }
  .pic canvas { image-rendering: pixelated; display: block; }
  .txt { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .kick { font: 700 10px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--accent); display: flex; justify-content: space-between; gap: 8px; }
  .kick em { font-style: normal; color: var(--muted); letter-spacing: .06em; }
  .txt b { font: 700 18px var(--f-mono); font-stretch: 112.5%; letter-spacing: .03em; line-height: 1.15; }
  .txt p { margin: 2px 0 0; font-size: 13px; color: var(--muted); text-wrap: pretty; }
  .row { display: flex; gap: 8px; }
  .row .btn { padding: 9px 14px; }
  .row .primary { flex: 1; }
</style>
