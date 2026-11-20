<script lang="ts">
  // Options: gemning, offline-tid og nulstilling af spillet.
  import { offlineCap } from '../core/index';
  import { SAVE_EVERY, game, resetGame, save, saveInfo } from './game.svelte';
  import { duration } from './labels';
  import { toast } from './toasts.svelte';

  // Uret tikker en gang i sekundet, så "Saved 4s ago" følger med.
  let now = $state(Date.now());
  $effect(() => {
    const id = setInterval(() => { now = Date.now(); }, 1000);
    return () => clearInterval(id);
  });
  const ago = $derived(saveInfo.at ? Math.max(0, Math.round((now - saveInfo.at) / 1000)) : -1);

  function saveNow() {
    now = Date.now();
    toast(save() ? '<b>Saved</b>' : '<b>Could not save</b> · this browser blocks storage');
  }

  let confirming = $state(false);
  function reset() {
    confirming = false;
    resetGame();
    toast('<b>New game</b> · everything was reset', 4000);
  }
</script>

<div class="view-in">
  <div class="shead"><h1>Options</h1><span class="sub">Miscellaneous</span></div>

  <section class="card box">
    <h2>Save</h2>
    {#if saveInfo.ok}
      <p class="sub">The game saves by itself every {SAVE_EVERY} seconds and when you leave. The save lives in this browser on this device.</p>
      <div class="row">
        <span class="status">{ago < 0 ? 'Not saved yet' : ago < 2 ? 'Saved just now' : `Saved ${duration(ago)} ago`}</span>
        <button type="button" class="btn sm" onclick={saveNow}>Save now</button>
      </div>
    {:else}
      <p class="sub bad">This browser does not let the game save (private window or blocked site data). Progress is lost when the page closes.</p>
      <div class="row">
        <span class="status bad">Not saved</span>
        <button type="button" class="btn sm" onclick={saveNow}>Try again</button>
      </div>
    {/if}
  </section>

  <section class="card box">
    <h2>Offline progress</h2>
    <p class="sub">Your heroes keep fighting while the game is closed or hidden, for up to <b>{offlineCap(game) / 3600} hours</b> at a time. When you come back, you get what they earned.</p>
  </section>

  <section class="card box">
    <h2>Reset</h2>
    <p class="sub">Starts a new game. Heroes, gear, trophies and everything else is deleted, and it cannot be undone.</p>
    {#if confirming}
      <div class="row">
        <button type="button" class="btn" onclick={() => (confirming = false)}>Keep my game</button>
        <button type="button" class="btn danger" onclick={reset}>Delete everything</button>
      </div>
    {:else}
      <button type="button" class="btn danger-quiet" onclick={() => (confirming = true)}>Reset game</button>
    {/if}
  </section>
</div>

<style>
  .box { padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 10px; }
  .box h2 { margin: 0; }
  .sub b { color: var(--ink); }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .row .btn:not(.sm) { flex: 1; }
  .status { font: 600 12px var(--f-mono); color: var(--hero); font-variant-numeric: tabular-nums; }
  .bad { color: var(--enemy); }
  .danger { background: var(--enemy); border-color: var(--enemy); color: var(--on-accent); }
  .danger-quiet { align-self: flex-start; border-color: var(--enemy); color: var(--enemy); }
</style>
