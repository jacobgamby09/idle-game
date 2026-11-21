<script lang="ts">
  // Stats: tal om spillet som helhed. Indtil videre kun spilletiden, som bruges til at holde spillet op mod simulatorens tider.
  // Spilletiden er spillets egen tid (`game.time`): den tæller hurtigere med Speed ×4 og ×16, og tid, man var væk, tæller med.
  import { game, ui } from './game.svelte';
  import { playtime } from './labels';
</script>

<div class="view-in">
  <div class="shead"><h1>Stats</h1><span class="sub">Miscellaneous</span></div>

  <section class="card box">
    <h2>Game time</h2>
    <b class="time">{playtime(game.time)}</b>
    <p class="sub">
      Time the game has run since the start, counted in game time.
      {#if ui.speed !== 1}<b>Speed ×{ui.speed}</b> counts {ui.speed} seconds for every second on the clock.{/if}
      Offline progress counts too. It does not reset when a hero ascends.
    </p>
  </section>
</div>

<style>
  .box { padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 8px; }
  .box h2 { margin: 0; }
  .time { font: 700 28px var(--f-mono); line-height: 1.1; font-variant-numeric: tabular-nums; }
  .sub b { color: var(--ink); }
</style>
