<script lang="ts">
  import { game, ui } from './game.svelte';
</script>

{#if game.heroes.length > 1}
  <div class="seg" role="group" aria-label="Choose hero">
    {#each game.heroes as h, i (h.id)}
      <button type="button" aria-pressed={ui.hero === i} onclick={() => (ui.hero = i)}>{h.name} · Lv {h.level}</button>
    {/each}
  </div>
{/if}
