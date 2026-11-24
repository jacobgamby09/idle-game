<script lang="ts">
  // Et forsøg i Endless Dungeon fylder hele skærmen, som åbningen (Jacobs ønske 23. nov. 2026):
  // HUD, menu og bundbar er væk, til forsøget er slut, og spilleren har set, hvor langt helten kom.
  // Spillet kører videre imens, så de andre helte farmer. Unlock-kort venter, til man er ude igen.
  // Tallene i oversigten læses fra tilstanden og ikke fra hændelser, så de også passer, hvis fanen var skjult undervejs.
  import { onMount } from 'svelte';
  import { DUNGEON, DUNGEON_UNLOCKS, bountiesUnlocked, heroStats, isGuardFloor, leaveDungeon, type GameEvent } from '../core/index';
  import { drawLane } from './battle/lane';
  import { SPEEDS, emit, game, go, onEvent, onFrame, ui } from './game.svelte';

  // Forsøget, som det så ud, da helten gik ind (sat af DungeonScreen).
  const run = ui.run!;
  const hero = $derived(game.heroes.find(h => h.id === run.hero) ?? game.heroes[0]!);
  const inside = $derived(hero.fight.mode === 'dungeon');
  /** Det floor, helten står på. Efter forsøget bliver det stående på det sidste. */
  let floor = $state(run.from);
  $effect(() => { if (inside && hero.fight.floor > 0) floor = hero.fight.floor; });

  let canvas: HTMLCanvasElement;
  let over = $state(false);
  let left = $state(false);
  /** Hvornår banen fryser, så dødens gnister når at falde til ro. */
  let freeze = 0;
  let button: HTMLButtonElement | undefined = $state();

  function down(retreated = false) {
    if (over) return;
    over = true;
    left = retreated;
    freeze = performance.now() + 900;
  }
  onMount(() => {
    const offs = [
      onFrame(() => { if (!over || performance.now() < freeze) drawLane(canvas, game, hero, true); }),
      onEvent(e => { if (e.t === 'dungeonEnd' && e.hero === run.hero) down(!!e.left); }),
    ];
    return () => offs.forEach(off => off());
  });
  // Er helten ude af dungeonen uden en hændelse (fx fordi fanen var skjult, og tiden blev spillet imens), er forsøget slut.
  $effect(() => { if (!inside) down(); });
  $effect(() => { if (over) button?.focus(); });

  // ---------- mens forsøget kører ----------
  /** De ti floors frem til den næste vogter, som skal klares på ét liv. */
  const stretch = $derived.by(() => {
    const first = Math.floor((floor - 1) / DUNGEON.guardEvery) * DUNGEON.guardEvery + 1;
    return Array.from({ length: DUNGEON.guardEvery }, (_, i) => first + i);
  });
  const hp = $derived(Math.max(0, Math.min(1, hero.fight.hp / heroStats(game, hero).maxHp)));

  function retreat() {
    const ev: GameEvent[] = [];
    if (leaveDungeon(game, hero, ev)) ev.forEach(emit);
  }
  function cycleSpeed() {
    const i = SPEEDS.indexOf(ui.speed as (typeof SPEEDS)[number]);
    ui.speed = SPEEDS[(i + 1) % SPEEDS.length]!;
  }

  // ---------- når det er slut ----------
  const record = $derived(game.dungeon.record);
  const beaten = $derived(record > run.record);
  /** Det højeste floor, helten klarede i forsøget. */
  const reached = $derived(over ? game.dungeon.last : floor - 1);
  const cleared = $derived(Math.max(0, reached - run.from + 1));
  /** Marks fra vogtere, der faldt for første gang. */
  const marks = $derived.by(() => {
    let n = 0;
    for (let f = run.record + 1; f <= record; f++) if (isGuardFloor(f)) n += Math.max(1, Math.round(f / DUNGEON.marksPer));
    return n;
  });
  const opened = $derived(DUNGEON_UNLOCKS.filter(u => u.floor > run.record && u.floor <= record));

  function done() {
    ui.run = null;
    go('dungeon');
  }
</script>

<div class="run">
  <button type="button" class="tag" title="Test speed (only for testing)" onclick={cycleSpeed}>Speed ×{ui.speed}</button>

  <header>
    <span class="kick">Endless Dungeon</span>
    <b>Floor {over ? (beaten ? reached : reached + 1) : floor}</b>
    <span class="who" class:good={over && beaten}>
      {#if !over}{hero.name} · Record {run.record ? `floor ${run.record}` : 'none yet'}
      {:else if beaten}New record
      {:else if left}{hero.name} left the dungeon
      {:else}{hero.name} fell here{/if}
    </span>
  </header>

  <canvas bind:this={canvas} class:dim={over && !left} aria-label="{hero.name} fighting in the dungeon"></canvas>

  {#if !over}
    <div class="life">
      <div class="row"><span>Health</span><b>{Math.round(hp * 100)}%</b></div>
      <div class="meter hp" role="img" aria-label="Health {Math.round(hp * 100)}%"><i style="width:{hp * 100}%"></i></div>
      <ol class="stretch" aria-label="Floors to the next Guardian">
        {#each stretch as f (f)}
          <li class:done={f < floor} class:now={f === floor} class:guard={isGuardFloor(f)} title="Floor {f}{isGuardFloor(f) ? ' · Guardian' : ''}"></li>
        {/each}
      </ol>
      <button type="button" class="out" onclick={retreat}>Retreat</button>
    </div>
  {:else}
    <div class="result" aria-live="polite">
      <dl>
        <div><dt>Floors cleared</dt><dd>{cleared}</dd></div>
        <div><dt>Record</dt><dd class:good={beaten}>{#if beaten}Floor {run.record} → {record}{:else}Floor {record}{/if}</dd></div>
        {#if marks > 0 && bountiesUnlocked(game)}<div><dt>Marks</dt><dd class="mk">+{marks}</dd></div>{/if}
        {#each opened as u (u.id)}
          <div><dt>Floor {u.floor}</dt><dd class="new">{u.name}{u.built ? ' unlocked' : ' · coming later'}</dd></div>
        {/each}
      </dl>
      <button type="button" class="btn primary" bind:this={button} onclick={done}>Continue</button>
    </div>
  {/if}
</div>

<style>
  .run { position: relative; flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 18px; padding: 24px var(--gutter-r) 24px var(--gutter-l); background: #0f0a1d; overflow-y: auto; }
  .tag { position: absolute; top: 10px; right: var(--gutter-r); font: 600 9px var(--f-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--muted); background: none; border: 1px dashed var(--rule); border-radius: 6px; padding: 3px 6px; cursor: pointer; }
  header { display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center; }
  .kick { font: 700 11px var(--f-mono); letter-spacing: .2em; text-transform: uppercase; color: var(--muted); }
  header b { font: 700 26px var(--f-mono); font-stretch: 112.5%; font-variant-numeric: tabular-nums; }
  .who { font: 600 12px var(--f-mono); color: var(--muted); }
  .who.good { color: var(--hero); }
  canvas { display: block; width: 100%; height: 112px; border: 1.5px solid var(--accent); border-radius: 12px; transition: filter .8s ease; }
  canvas.dim { filter: saturate(.3) brightness(.6); }

  .life, .result { min-height: 170px; display: flex; flex-direction: column; gap: 10px; }
  .row { display: flex; justify-content: space-between; align-items: baseline; }
  .row span { font: 600 10px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
  .row b { font: 700 13px var(--f-mono); font-variant-numeric: tabular-nums; }
  .meter.hp i { display: block; height: 100%; background: var(--hero); transition: width .12s linear; }
  /* De ti floors på ét liv: klarede er mint, det nuværende har en kant, og vogteren står sidst i fjendens farve. */
  .stretch { list-style: none; margin: 4px 0 0; padding: 0; display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 4px; }
  .stretch li { height: 8px; border-radius: 3px; background: var(--rule); }
  .stretch li.guard { background: none; border: 1.5px solid var(--enemy); }
  .stretch li.done { background: var(--hero); border: 0; }
  .stretch li.now { background: var(--ink); }
  .stretch li.now.guard { background: var(--enemy); }
  .out { align-self: center; margin-top: 6px; font: 600 12px var(--f-mono); color: var(--muted); background: none; border: 1px solid var(--rule); border-radius: 8px; padding: 7px 16px; cursor: pointer; }

  .result { align-items: stretch; animation: in .7s ease-out; }
  @keyframes in { from { opacity: 0; transform: translateY(8px); } }
  dl { margin: 0; border: 1px solid var(--rule); border-radius: 12px; overflow: hidden; }
  dl div { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 9px 12px; border-top: 1px solid var(--rule); }
  dl div:first-child { border-top: 0; }
  dt { font: 600 11px var(--f-mono); letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
  dd { margin: 0; font: 700 13px var(--f-mono); font-variant-numeric: tabular-nums; text-align: right; }
  dd.good { color: var(--hero); }
  dd.mk { color: var(--mark); }
  dd.new { color: var(--accent); }
  .result .btn { align-self: center; min-width: 140px; margin-top: 6px; }
  @media (prefers-reduced-motion: reduce) { .result { animation: none; } canvas, .meter.hp i { transition: none; } }
</style>
