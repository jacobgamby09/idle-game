<script lang="ts">
  // Åbningen: et nyt spil starter i Endless Dungeon uden menuer (Jacobs idé 21. nov. 2026).
  // Helten vinder lige akkurat floor 1 og dør på floor 2, en besked siger, at den skal blive stærkere,
  // og så lander helten på sin mob, og spillet åbner sig stille og roligt. Udfaldet ligger fast (se DUNGEON.base i data.ts).
  import { onMount } from 'svelte';
  import { endOpening } from '../core/index';
  import { drawLane } from './battle/lane';
  import { game, onEvent, onFrame, save } from './game.svelte';

  const hero = $derived(game.heroes[0]!);
  let canvas: HTMLCanvasElement;
  let fell = $state(false);
  /** Hvornår banen fryser, så dødens gnister når at falde til ro. */
  let freeze = 0;
  let button: HTMLButtonElement | undefined = $state();

  function down() {
    if (fell) return;
    fell = true;
    freeze = performance.now() + 900;
  }
  onMount(() => {
    const offs = [
      onFrame(() => { if (!fell || performance.now() < freeze) drawLane(canvas, game, hero, true); }),
      onEvent(e => { if (e.t === 'dungeonEnd') down(); }),
    ];
    return () => offs.forEach(off => off());
  });
  // Er helten ikke i dungeonen (fx efter en genindlæsning midt i det hele), er den faldet.
  $effect(() => { if (hero.fight.mode !== 'dungeon') down(); });
  $effect(() => { if (fell) button?.focus(); });

  function begin() {
    endOpening(game);
    save();
  }
</script>

<div class="opening">
  <header>
    <span class="kick">Endless Dungeon</span>
    <b>Floor {hero.fight.floor || game.dungeon.record + 1}</b>
  </header>

  <canvas bind:this={canvas} class:dim={fell} aria-label="{hero.name} fighting in the dungeon"></canvas>

  <div class="msg" class:show={fell} aria-live="polite">
    {#if fell}
      <p>You need to grow stronger to venture further.</p>
      <button type="button" class="btn primary" bind:this={button} onclick={begin}>Begin</button>
    {/if}
  </div>
</div>

<style>
  .opening { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 18px; padding: 24px var(--gutter-r) 24px var(--gutter-l); background: #0f0a1d; }
  header { display: flex; flex-direction: column; align-items: center; gap: 4px; }
  .kick { font: 700 11px var(--f-mono); letter-spacing: .2em; text-transform: uppercase; color: var(--muted); }
  header b { font: 700 26px var(--f-mono); font-stretch: 112.5%; font-variant-numeric: tabular-nums; }
  canvas { display: block; width: 100%; height: 112px; border: 1.5px solid var(--rule); border-radius: 12px; transition: filter .8s ease, opacity .8s ease; }
  canvas.dim { filter: saturate(.3) brightness(.6); }
  .msg { min-height: 120px; display: flex; flex-direction: column; align-items: center; gap: 16px; text-align: center; }
  .msg.show { animation: in .7s ease-out; }
  @keyframes in { from { opacity: 0; transform: translateY(8px); } }
  .msg p { margin: 0; max-width: 26ch; font-size: 17px; line-height: 1.4; text-wrap: balance; }
  .msg .btn { min-width: 140px; }
  @media (prefers-reduced-motion: reduce) { .msg.show { animation: none; } canvas { transition: none; } }
</style>
