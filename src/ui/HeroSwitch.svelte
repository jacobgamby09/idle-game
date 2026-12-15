<script lang="ts">
  // Heltevælgeren, når der er flere helte. `mark` sætter en prik på en helt, der har noget, der venter (bruges på Heroes).
  import type { Hero } from '../core/index';
  import { game, ui } from './game.svelte';

  let { mark }: { mark?: (h: Hero) => boolean } = $props();
</script>

{#if game.heroes.length > 1}
  <div class="seg" class:many={game.heroes.length > 2} role="group" aria-label="Choose hero">
    {#each game.heroes as h, i (h.id)}
      <button type="button" aria-pressed={ui.hero === i} onclick={() => (ui.hero = i)}>{h.name}<span>{game.heroes.length > 2 ? ' ' : ' · '}Lv {h.level}{#if mark?.(h)}<i class="dot" role="img" aria-label="Something to place"></i>{/if}</span></button>
    {/each}
  </div>
{/if}

<style>
  .many { overflow-x: auto; }
  .many button { min-width: 62px; padding: 8px 3px; }
  .many span { display: block; font-size: 11px; margin-top: 2px; white-space: nowrap; }
  .dot { display: inline-block; width: 7px; height: 7px; margin-left: 7px; border-radius: 50%; background: var(--accent); vertical-align: 1px; }
</style>
