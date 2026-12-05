<script lang="ts">
  // BOSS-mærket (version 89): ét ens mærke på alle fjender, hvor Boss Damage virker: Atlas' Landmarks (bosser og vogtere), Dungeons' bosser og Mine Bosserne.
  // Et tryk forklarer det. I banen står det samme ord over fjenden (battle/lane.ts).
  import { showHint } from './hint.svelte';
  import { BOSS_HINT } from './labels';
</script>

<button type="button" class="bosstag" onclick={e => { e.stopPropagation(); showHint(e, 'Boss', BOSS_HINT); }} aria-label="Boss. Boss Damage works here">Boss</button>

<style>
  .bosstag { flex: none; font: 700 9px/1 var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--enemy); background: color-mix(in srgb, var(--enemy) 14%, transparent);
    border: 1.5px solid var(--enemy); border-radius: 5px; padding: 2.5px 5px; cursor: pointer; white-space: nowrap; }
</style>
