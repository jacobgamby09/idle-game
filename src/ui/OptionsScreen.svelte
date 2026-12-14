<script lang="ts">
  // Options: gemning, eksport og import af gemmet som en kode, offline-tid og nulstilling af spillet.
  import { ATLAS, ATLAS_NODES, atlasConquered, offlineCap, type GameState } from '../core/index';
  import fontLicense from './art/fonts/OFL.txt?raw';
  import { SPEEDS, ui, SAVE_EVERY, exportSave, game, importSave, readSaveCode, resetGame, save, saveInfo } from './game.svelte';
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

  // ---------- skærmens mål (kun til test) ----------
  // Tallene, browseren selv giver: de bruges til at finde fejl i fuldskærm som web-app på en telefon (se "Version 96" i CLAUDE.md).
  let probe = $state<HTMLDivElement | null>(null);
  let dims = $state('');
  function measure() {
    if (!probe) return;
    const unit = (h: string): number => { probe!.style.height = h; return Math.round(probe!.getBoundingClientRect().height); };
    const app = document.getElementById('app')?.getBoundingClientRect(), bar = document.querySelector('nav.bar')?.getBoundingClientRect();
    const mode = matchMedia('(display-mode: standalone)').matches ? 'standalone' : matchMedia('(display-mode: fullscreen)').matches ? 'fullscreen' : 'browser';
    dims = [
      `${mode} · screen ${screen.width}×${screen.height} · inner ${innerWidth}×${innerHeight}`,
      `vh ${unit('100vh')} · dvh ${unit('100dvh')} · svh ${unit('100svh')} · lvh ${unit('100lvh')} · html ${document.documentElement.clientHeight}`,
      `safe top ${unit('env(safe-area-inset-top, 0px)')} · bottom ${unit('env(safe-area-inset-bottom, 0px)')} · app ${Math.round(app?.top ?? 0)}–${Math.round(app?.bottom ?? 0)} · bar ends ${Math.round(bar?.bottom ?? 0)}`,
    ].join('\n');
    probe.style.height = '0';
  }
  $effect(() => {
    measure();
    // iOS kan give siden en ny højde et øjeblik efter start, så der måles igen.
    const later = [setTimeout(measure, 600), setTimeout(measure, 2000)];
    window.addEventListener('resize', measure);
    return () => { later.forEach(clearTimeout); window.removeEventListener('resize', measure); };
  });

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
    <h2>Test speed</h2>
    <div class="seg" role="group" aria-label="Test speed">
      {#each SPEEDS as speed}
        <button type="button" aria-pressed={ui.speed === speed} onclick={() => ui.speed = speed}>×{speed}</button>
      {/each}
    </div>
  </section>

  <section class="card box">
    <h2>Display</h2>
    <p class="sub">What this device reports about the screen. Only for testing.</p>
    <pre class="dims">{dims}</pre>
    <div class="probe" bind:this={probe} aria-hidden="true"></div>
    <button type="button" class="btn sm" style="align-self:flex-start" onclick={measure}>Measure again</button>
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

  <details class="sub">
    <summary>Font credits</summary>
    <p class="dims">{fontLicense}</p>
  </details>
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
  .dims { margin: 0; padding: 8px 10px; border-radius: 9px; border: 1px solid var(--rule); background: var(--bg); color: var(--ink); font: 500 10.5px/1.6 var(--f-mono); white-space: pre-wrap; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
  .probe { position: fixed; left: 0; top: 0; width: 0; height: 0; visibility: hidden; pointer-events: none; }
  .bad { color: var(--enemy); }
  .danger { background: var(--enemy); border-color: var(--enemy); color: var(--on-accent); }
  .danger-quiet { align-self: flex-start; border-color: var(--enemy); color: var(--enemy); }
</style>
