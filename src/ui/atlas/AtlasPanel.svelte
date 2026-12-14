<script lang="ts" module>
  // Den synlige del af kortet afhænger af arket, bl.a. når flere helte har hver sin række.
  export const panel = $state({ height: 0 });
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';

  let { children, close, title, focusKey }: { children: Snippet; close: () => void; title: string; focusKey?: string } = $props();
  let first: HTMLButtonElement | undefined = $state();
  $effect(() => { void focusKey; first?.focus(); });
</script>

<svelte:window onkeydown={e => { if (e.key === 'Escape') close(); }} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="scrim" class:detail={!!focusKey} onclick={e => { if (e.target === e.currentTarget) close(); }}>
  <div class="sheet" bind:offsetHeight={panel.height} role="dialog" aria-labelledby={title}>
    <button type="button" class="x" bind:this={first} onclick={close} aria-label="Close">
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13" /></svg>
    </button>
    {@render children()}
  </div>
</div>

<style>
  .scrim { position: absolute; inset: 0 0 calc(var(--nav-h, 68px) + var(--safe-b)); padding-top: var(--safe-t); z-index: 35; display: flex; align-items: flex-end;
    background: linear-gradient(180deg, #02061700, #03071844); animation: fade .16s ease-out; }
  /* Kortet kan stadig trækkes, og en anden node kan vælges med ét tryk. */
  .detail { pointer-events: none; }
  .sheet { pointer-events: auto; scrollbar-width: thin; scrollbar-color: var(--rule) transparent; position: relative; width: 100%; max-height: 76%; overflow-y: auto; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 12px;
    padding: 15px var(--gutter-r) 14px var(--gutter-l); background: radial-gradient(ellipse at left top, #22304c, transparent 71%), var(--sheet);
    box-shadow: 0 -4px 17px #05091a80; animation: rise .22s cubic-bezier(.2, .9, .3, 1); }
  .sheet::before { content: ''; position: absolute; inset: 0 0 auto; height: 1px; background: linear-gradient(90deg, #80624666, #edcd91, #80624666); }
  .sheet > :global(*) { flex-shrink: 0; }
  .x { position: absolute; top: 4px; right: max(4px, calc(var(--gutter-r) - 12px)); display: grid; place-items: center; width: 42px; height: 42px; border: 0;
    background: none; color: var(--muted); cursor: pointer; }
  .x svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.65; stroke-linecap: round; }
  @keyframes fade { from { opacity: 0; } }
  @keyframes rise { from { transform: translateY(12%); } }
  @media (prefers-reduced-motion: reduce) { .scrim, .sheet { animation: none; } }
</style>
