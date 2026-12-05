<script lang="ts">
  // Boblen med en tap-forklaring (hint.svelte.ts). Den står lige over det, der blev trykket på (eller under, når der ikke er plads over),
  // holder sig inden for skærmen, og lukker ved det næste tryk, ved scroll og med Escape.
  import { untrack } from 'svelte';
  import { ui } from './game.svelte';
  import { hideHint, hint } from './hint.svelte';

  let box: HTMLElement | undefined = $state();
  // Skifter skærmen, eller lukker arket, boblen hører til, er den væk.
  $effect(() => { void ui.screen; void ui.atlasNode; void ui.atlasBonuses; void ui.card; void ui.cardBonuses; untrack(hideHint); });
  let pos = $state({ left: 0, top: 0, tail: 0, under: false, ready: false });

  $effect(() => {
    const h = hint.open;
    if (!h || !box) { pos.ready = false; return; }
    const w = box.offsetWidth, bh = box.offsetHeight, vw = window.innerWidth, pad = 10;
    const left = Math.max(pad, Math.min(vw - w - pad, h.x - w / 2)), under = h.top - bh - 10 < pad;
    pos = { left, top: under ? h.bottom + 9 : h.top - bh - 9, tail: Math.max(14, Math.min(w - 14, h.x - left)), under, ready: true };
  });
</script>

<svelte:window
  onpointerdowncapture={e => { if (hint.open && !box?.contains(e.target as Node)) hideHint(); }}
  onkeydown={e => { if (e.key === 'Escape') hideHint(); }}
  onscrollcapture={hideHint}
  onresize={hideHint}
/>

{#if hint.open}
  <div class="pop" class:under={pos.under} class:ready={pos.ready} bind:this={box} role="tooltip" style:left="{pos.left}px" style:top="{pos.top}px" style:--tail="{pos.tail}px">
    <b>{hint.open.title}</b>
    <span>{hint.open.text}</span>
  </div>
{/if}

<style>
  .pop { position: fixed; z-index: 90; max-width: min(270px, calc(100vw - 20px)); display: flex; flex-direction: column; gap: 3px; padding: 9px 12px 10px; border-radius: 11px;
    background: #120f26; border: 1px solid rgba(160, 150, 240, .55); box-shadow: 0 8px 26px rgba(0, 0, 0, .55); opacity: 0; pointer-events: none; }
  .pop.ready { opacity: 1; animation: in .12s ease-out; }
  @keyframes in { from { opacity: 0; transform: translateY(3px); } }
  @media (prefers-reduced-motion: reduce) { .pop.ready { animation: none; } }
  .pop::after { content: ''; position: absolute; left: var(--tail); bottom: -6px; width: 10px; height: 10px; margin-left: -5px; rotate: 45deg; background: #120f26;
    border-right: 1px solid rgba(160, 150, 240, .55); border-bottom: 1px solid rgba(160, 150, 240, .55); }
  .pop.under::after { bottom: auto; top: -6px; border: 0; border-left: 1px solid rgba(160, 150, 240, .55); border-top: 1px solid rgba(160, 150, 240, .55); }
  b { font: 700 11px var(--f-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--ink); }
  span { font: 500 12.5px/1.4 var(--f-ui); color: #cfc8ea; text-wrap: pretty; }
</style>
