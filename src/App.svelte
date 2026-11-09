<script lang="ts">
  import { onMount } from 'svelte';
  import { fmt, newGame, tick } from './core/index';
  import Icon from './ui/Icon.svelte';
  import Menu from './ui/Menu.svelte';
  import { TITLES, type Screen } from './ui/screens';

  // Spillets tilstand ligger i kernen. $state gør den reaktiv, så UI'et følger med, når kernen ændrer den.
  const game = $state(newGame());
  let screen = $state<Screen>('battle');
  let view: HTMLElement | undefined = $state();

  function go(next: Screen) {
    screen = next;
    if (view) view.scrollTop = 0;
  }

  onMount(() => {
    let last = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      // Lange pauser (fx skjult fane) skal senere håndteres som offline-tid via advance().
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      tick(game, dt);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  });
</script>

<div class="app">
  <header class="hud">
    <div class="hud-in">
      <span class="cur gold" title="Gold"><Icon name="coin" size={18} /><b>{fmt(game.gold)}</b></span>
      <span class="tag">Prototype · in development</span>
    </div>
  </header>

  <main class="view" bind:this={view} aria-live="polite">
    {#if screen === 'menu'}
      <Menu onopen={go} />
    {:else if screen === 'battle'}
      <div class="view-in">
        <div class="ph">
          The new combat model (mobs, kills and bosses) comes next.<br>
          <span class="mono">Core running · {game.time.toFixed(1)} s</span>
        </div>
      </div>
    {:else}
      <div class="view-in">
        <div class="shead"><h1>{TITLES[screen]}</h1></div>
        <div class="ph">Not built yet.</div>
      </div>
    {/if}
  </main>

  <nav class="bar" aria-label="Navigation">
    <div class="bar-in">
      <button type="button" class="navbtn" aria-label={screen === 'menu' ? 'Close menu' : 'Menu'}
        aria-pressed={screen === 'menu'} onclick={() => go(screen === 'menu' ? 'battle' : 'menu')}>
        <Icon name={screen === 'menu' ? 'x' : 'grid'} size={24} />
      </button>
      {#if screen !== 'battle' && screen !== 'menu'}
        <button type="button" class="navbtn" aria-label="Back to Battle" onclick={() => go('battle')}>
          <Icon name="x" size={24} />
        </button>
      {/if}
    </div>
  </nav>
</div>

<style>
  /* En telefon-søjle (maks 440 px) i fuld højde: top-HUD, scrollbar skærm og bundbar med menuknap. */
  .app { position: relative; width: 100%; max-width: 440px; height: 100%; display: flex; flex-direction: column; background: var(--bg); overflow: hidden; }
  @media (min-width: 480px) { .app { border-left: 1px solid var(--rule); border-right: 1px solid var(--rule); } }

  .hud { flex: none; background: var(--surface); border-bottom: 1.5px solid var(--ink); }
  .hud-in { padding: 10px var(--gutter-r) 10px var(--gutter-l); display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
  .cur { display: inline-flex; align-items: center; gap: 6px; font: 700 14px var(--f-mono); font-variant-numeric: tabular-nums; }
  .cur.gold { color: var(--gold); }
  .cur.gold b { color: var(--ink); }
  .tag { margin-left: auto; font: 600 9px var(--f-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--muted); border: 1px dashed var(--rule); border-radius: 6px; padding: 3px 6px; }

  .view { flex: 1; overflow-y: auto; overscroll-behavior: contain; }

  .bar { flex: none; background: var(--surface); border-top: 1.5px solid var(--ink); }
  .bar-in { padding: 8px var(--gutter-r) 10px var(--gutter-l); display: flex; justify-content: center; gap: 12px; }
  .navbtn { width: 56px; height: 48px; border-radius: 12px; border: 1.5px solid var(--ink); background: var(--surface); display: grid; place-items: center; cursor: pointer; }
  .navbtn[aria-pressed="true"] { background: var(--ink); color: var(--surface); }
</style>
