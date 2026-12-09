<script lang="ts">
  // Options: gemning, eksport og import af gemmet som en kode, offline-tid og nulstilling af spillet.
  import { ATLAS, ATLAS_NODES, atlasConquered, offlineCap, type GameState } from '../core/index';
  import { SAVE_EVERY, exportSave, game, importSave, readSaveCode, resetGame, save, saveInfo } from './game.svelte';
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

  // ---------- eksport og import ----------
  /** Koden, når den ikke kunne lægges på udklipsholderen: så vises den, markeret, så den kan kopieres i hånden. */
  let shown = $state('');
  let copied = $state(false);
  let outBox = $state<HTMLTextAreaElement | null>(null);
  $effect(() => { if (shown && outBox) { outBox.focus(); outBox.select(); } });
  const size = (code: string): string => `${(code.length / 1024).toFixed(1)} kB`;
  async function copyCode() {
    save();
    const code = exportSave();
    try {
      // Nogle browsere og indlejrede visninger lader ikke en side skrive til udklipsholderen: så vises koden i stedet.
      await navigator.clipboard.writeText(code);
      shown = '';
      copied = true;
      toast(`<b>Save code copied</b> · ${size(code)}`, 4000);
    } catch {
      copied = false;
      shown = code;
    }
  }

  let pasted = $state('');
  /** Koden, der er sat ind, læst uden at røre spillet. */
  const check = $derived(readSaveCode(pasted));
  const WHY = { empty: '', format: 'This is not a save code.', newer: 'This save comes from a newer version of the game.' } as const;
  const played = (t: number): string => { const m = Math.floor(t / 60), h = Math.floor(m / 60); return h ? `${h}h ${String(m % 60).padStart(2, '0')}m` : `${m}m`; };
  /** Én linje om gemmet i koden, så man kan se, hvad man er ved at indlæse. */
  const summary = (s: GameState): string =>
    [s.heroes.map(h => `${h.name} Lv ${h.level}`).join(' · '), ATLAS.on ? `${atlasConquered(s)}/${ATLAS_NODES.length} nodes` : '', `${played(s.time)} played`].filter(Boolean).join(' · ');
  let loading = $state(false);
  function load() {
    loading = false;
    if (!importSave(pasted)) { toast('<b>Could not load</b> · this is not a save code', 4000); return; }
    pasted = '';
    shown = '';
    copied = false;
    now = Date.now();
    toast('<b>Save loaded</b> · the game in this browser was replaced', 4000);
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
    <h2>Export / Import</h2>
    <p class="sub">A save code is your whole game as text. Use it as a backup, or to move the game to another browser, device or address.</p>
    <div class="row">
      <span class="status" class:quiet={!copied}>{copied ? 'Copied to the clipboard' : 'Export'}</span>
      <button type="button" class="btn sm" onclick={copyCode}>Copy save code</button>
    </div>
    {#if shown}
      <textarea class="code" readonly rows="3" bind:this={outBox} aria-label="Save code" onfocus={e => e.currentTarget.select()}>{shown}</textarea>
      <p class="sub">This browser did not allow copying. Select the code above and copy it yourself ({size(shown)}).</p>
    {/if}
    <textarea class="code" rows="3" bind:value={pasted} placeholder="Paste a save code here" aria-label="Paste a save code" autocapitalize="off" autocomplete="off" spellcheck="false" oninput={() => (loading = false)}></textarea>
    {#if check.ok}
      <p class="sub found"><b>Save found</b> · {summary(check.state)}</p>
      {#if loading}
        <p class="sub bad">Loading it replaces the game in this browser. That cannot be undone.</p>
        <div class="row">
          <button type="button" class="btn" onclick={() => (loading = false)}>Keep my game</button>
          <button type="button" class="btn danger" onclick={load}>Replace my game</button>
        </div>
      {:else}
        <button type="button" class="btn primary" onclick={() => (loading = true)}>Load this save</button>
      {/if}
    {:else if check.why !== 'empty'}
      <p class="sub bad">{WHY[check.why]}</p>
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
  .status.quiet { color: var(--muted); }
  .code { display: block; width: 100%; min-width: 0; resize: none; padding: 8px 10px; border-radius: 9px; border: 1.5px solid var(--rule); background: var(--bg); color: var(--ink); font: 500 11px/1.45 var(--f-mono); word-break: break-all; }
  /* På en telefon zoomer browseren ind på et felt med skrift under 16 px. */
  @media (pointer: coarse) { .code { font-size: 16px; } }
  .code::placeholder { color: var(--muted); }
  .code:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
  .found b { color: var(--hero); }
  .bad { color: var(--enemy); }
  .danger { background: var(--enemy); border-color: var(--enemy); color: var(--on-accent); }
  .danger-quiet { align-self: flex-start; border-color: var(--enemy); color: var(--enemy); }
</style>
