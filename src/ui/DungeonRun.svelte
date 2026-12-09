<script lang="ts">
  // Et forsøg i The Spire fylder hele skærmen, som åbningen (Jacobs ønske 23. nov. 2026):
  // HUD, menu og bundbar er væk, til forsøget er slut, og spilleren har set, hvordan det gik.
  // Et forsøg er ét Floor, og et Floor er én kamp mod en Guardian (28. nov. 2026): dens liv står som en bjælke under banen, og når den falder,
  // kommer sejrskortet med det, Floor'et gav og åbnede. Åbnede det ikke et nyt system, kan det næste Floor prøves med det samme.
  // Spillet kører videre imens, så de andre helte farmer. Unlock-kort venter, til man er ude igen.
  // Udfaldet læses fra tilstanden og ikke kun fra hændelser, så det også passer, hvis fanen var skjult undervejs.
  import { onMount } from 'svelte';
  import { DUNGEON, DUNGEON_UNLOCKS, abilitiesUnlocked, canEnterDungeon, dungeonFoe, enterDungeon, floorRooms, fmt, heroStats, leaveDungeon, type GameEvent } from '../core/index';
  import { drawLane, laneBusy } from './battle/lane';
  import { SPEEDS, emit, game, go, onEvent, onFrame, save, ui } from './game.svelte';
  import { floorRewardParts } from './labels';

  // Forsøget, som det så ud, da helten gik ind (sat af DungeonScreen).
  const run = ui.run!;
  const floor = run.from;
  const rooms = floorRooms(floor);
  const hero = $derived(game.heroes.find(h => h.id === run.hero) ?? game.heroes[0]!);
  const inside = $derived(hero.fight.mode === 'dungeon');
  /** Rummet, helten står i (Guardianen er det sidste). Efter forsøget bliver det stående. */
  let room = $state(1);
  $effect(() => { if (inside && (hero.fight.room ?? 0) > 0) room = hero.fight.room!; });
  const foe = $derived(inside ? dungeonFoe(hero.fight) : null);

  let canvas: HTMLCanvasElement;
  let over = $state(false);
  let won = $state(false);
  let left = $state(false);
  /** Rum, der blev klaret i forsøget, og det Gold, Floor'et gav (fra hændelsen, når den er set). */
  let cleared = $state(0);
  let gold = $state(0);
  /** Enkelt-bosser: andelen af Guardianens liv lige nu, og hvad der var tilbage, da et tabt forsøg sluttede. */
  const solo = rooms === 1;
  let bossHp = $state(1);
  $effect(() => { const e = hero.fight.enemy; if (inside && e) bossHp = Math.max(0, e.hp / e.maxHp); });
  /** Hvornår banen fryser, så de sidste gnister når at falde til ro. */
  let freeze = 0;
  let button: HTMLButtonElement | undefined = $state();

  function end(e?: GameEvent & { t: 'dungeonEnd' }) {
    if (over) return;
    over = true;
    won = e ? !!e.won : game.dungeon.record >= floor;
    left = !!e?.left;
    cleared = won ? rooms : e?.room ?? room - 1;
    if (won) bossHp = 0;
    else if (e?.boss !== undefined) bossHp = e.boss;
    freeze = performance.now() + 900;
  }
  onMount(() => {
    let settled = false;
    const offs = [
      onFrame(() => {
        if (!over || performance.now() < freeze || laneBusy(hero.id)) {
          drawLane(canvas, game, hero, true, inside ? null : 'spire');
          settled = false;
        } else if (!settled) {
          drawLane(canvas, game, hero, true, inside ? null : 'spire');
          settled = true;
        }
      }),
      onEvent(e => {
        if (e.t === 'floor' && e.hero === run.hero && e.first) gold = e.gold;
        if (e.t === 'dungeonEnd' && e.hero === run.hero) end(e);
      }),
    ];
    return () => offs.forEach(off => off());
  });
  // Er helten ude af dungeonen uden en hændelse (fx fordi fanen var skjult, og tiden blev spillet imens), er forsøget slut.
  $effect(() => { if (!inside) end(); });
  $effect(() => { if (over) button?.focus(); });

  // ---------- mens forsøget kører ----------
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
  /** Det, Floor'et gav ud over Gold: Scrolls, Shards og en kiste. Scrolls nævnes kun, når Abilities er åbne. */
  const gives = $derived(won ? floorRewardParts(DUNGEON.floors.rewards[floor], abilitiesUnlocked(game)) : []);
  const opened = $derived(won ? DUNGEON_UNLOCKS.filter(u => u.floor === floor) : []);
  /** Det næste Floor kan prøves med det samme, når sejren ikke åbnede et nyt system. */
  const canNext = $derived(won && opened.length === 0 && canEnterDungeon(game, hero));

  function done() {
    ui.run = null;
    go('dungeon');
  }
  function tryNext() {
    const before = game.dungeon.record;
    if (!enterDungeon(game, hero)) return;
    save();
    // Et nyt forsøg er en ny skærm (App.svelte bygger den forfra, når ui.run skifter).
    ui.run = { hero: hero.id, from: hero.fight.floor, record: before };
  }
</script>

<div class="run">
  <button type="button" class="tag" title="Test speed (only for testing)" onclick={cycleSpeed}>Speed ×{ui.speed}</button>

  <header>
    <span class="kick">The Spire</span>
    {#if over && won}
      <b class="win">Floor {floor} cleared!</b>
    {:else}
      <b>Floor {floor}</b>
    {/if}
    <span class="who" class:good={over && won}>
      {#if !over}{hero.name} · {foe?.guard ? foe.name : `Room ${room}/${rooms}`}
      {:else if won}New record
      {:else if left}{hero.name} left the Spire
      {:else if cleared >= rooms - 1}{hero.name} fell to the Guardian
      {:else}{hero.name} fell in room {cleared + 1}{/if}
    </span>
  </header>

  <canvas bind:this={canvas} class:dim={over && !won && !left} aria-label="{hero.name} fighting in the Spire"></canvas>

  {#if !over}
    <div class="life">
      <div class="row"><span>Health</span><b>{Math.round(hp * 100)}%</b></div>
      <div class="meter hp" role="img" aria-label="Health {Math.round(hp * 100)}%"><i style="width:{hp * 100}%"></i></div>
      {#if solo}
        <div class="row"><span>Guardian</span><b>{Math.round(bossHp * 100)}%</b></div>
        <div class="meter foe" role="img" aria-label="Guardian {Math.round(bossHp * 100)}%"><i style="width:{bossHp * 100}%"></i></div>
      {:else}
        <ol class="stretch" style="grid-template-columns:repeat({rooms}, minmax(0, 1fr))" aria-label="Room {room} of {rooms}">
          {#each { length: rooms } as _, i (i)}
            <li class:done={i + 1 < room} class:now={i + 1 === room} class:guard={i + 1 === rooms} title={i + 1 === rooms ? 'Guardian' : `Room ${i + 1}`}></li>
          {/each}
        </ol>
      {/if}
      <button type="button" class="out" onclick={retreat}>Retreat</button>
    </div>
  {:else}
    <div class="result" class:victory={won} aria-live="polite">
      <dl>
        {#if won}
          {#if gold > 0}<div><dt>Gold</dt><dd class="gd">+{fmt(gold)}</dd></div>{/if}
          {#each gives as g (g.text)}
            <div><dt>Reward</dt><dd style="color:{g.color}">{g.text}</dd></div>
          {/each}
          {#each opened as u (u.id)}
            <div><dt>Unlocked</dt><dd class="new">{u.name}{u.built ? '' : ' · coming later'}</dd></div>
          {/each}
          <div><dt>Record</dt><dd class="good">{run.record ? `Floor ${run.record} → ${floor}` : `Floor ${floor}`}</dd></div>
        {:else}
          {#if solo}
            <div><dt>Guardian</dt><dd class="foe">{Math.max(1, Math.round(bossHp * 100))}% left</dd></div>
            {#if game.dungeon.bossLeft < 1 && floor === game.dungeon.record + 1}<div><dt>Best</dt><dd>{Math.max(1, Math.round(game.dungeon.bossLeft * 100))}% left</dd></div>{/if}
          {:else}
            <div><dt>Rooms cleared</dt><dd>{cleared}/{rooms}</dd></div>
            {#if game.dungeon.best > 0 && floor === game.dungeon.record + 1}<div><dt>Best</dt><dd>{game.dungeon.best}/{rooms}</dd></div>{/if}
          {/if}
          <div><dt>Record</dt><dd>{game.dungeon.record ? `Floor ${game.dungeon.record}` : 'None yet'}</dd></div>
        {/if}
      </dl>
      <div class="btns">
        <button type="button" class="btn" class:primary={!canNext} bind:this={button} onclick={done}>Continue</button>
        {#if canNext}<button type="button" class="btn primary" onclick={tryNext}>Try Floor {floor + 1}</button>{/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .run { position: relative; flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 18px; padding: calc(24px + var(--safe-t)) var(--gutter-r) calc(24px + var(--safe-b)) var(--gutter-l); background: #0f0a1d; overflow-y: auto; }
  .tag { position: absolute; top: calc(10px + var(--safe-t)); right: var(--gutter-r); font: 600 9px var(--f-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--muted); background: none; border: 1px dashed var(--rule); border-radius: 6px; padding: 3px 6px; cursor: pointer; }
  header { display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center; }
  .kick { font: 700 11px var(--f-mono); letter-spacing: .2em; text-transform: uppercase; color: var(--muted); }
  header b { font: 700 26px var(--f-mono); font-stretch: 112.5%; font-variant-numeric: tabular-nums; }
  header b.win { color: var(--hero); text-transform: uppercase; letter-spacing: .04em; animation: pop .5s cubic-bezier(.2, 1.6, .4, 1); }
  @keyframes pop { from { transform: scale(.8); opacity: 0; } }
  .who { font: 600 12px var(--f-mono); color: var(--muted); }
  .who.good { color: var(--hero); }
  canvas { display: block; width: 100%; height: 136px; border: 1.5px solid var(--accent); border-radius: 12px; transition: filter .8s ease; }
  canvas.dim { filter: saturate(.3) brightness(.6); }

  .life, .result { min-height: 170px; display: flex; flex-direction: column; gap: 10px; }
  .row { display: flex; justify-content: space-between; align-items: baseline; }
  .row span { font: 600 10px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
  .row b { font: 700 13px var(--f-mono); font-variant-numeric: tabular-nums; }
  .meter.hp i { display: block; height: 100%; background: var(--hero); transition: width .12s linear; }
  .meter.foe i { display: block; height: 100%; background: var(--enemy); transition: width .12s linear; }
  dd.foe { color: var(--enemy); }
  /* Floor'ets rum på ét liv: klarede er mint, det nuværende er lyst, og Guardianen står sidst i fjendens farve. */
  .stretch { list-style: none; margin: 4px 0 0; padding: 0; display: grid; gap: 4px; }
  .stretch li { height: 12px; border-radius: 3px; background: var(--rule); }
  .stretch li.guard { background: none; border: 1.5px solid var(--enemy); }
  .stretch li.done { background: var(--hero); border: 0; }
  .stretch li.now { background: var(--ink); }
  .stretch li.now.guard { background: var(--enemy); }
  .out { align-self: center; margin-top: 6px; font: 600 12px var(--f-mono); color: var(--muted); background: none; border: 1px solid var(--rule); border-radius: 8px; padding: 7px 16px; cursor: pointer; }

  .result { align-items: stretch; animation: in .7s ease-out; }
  @keyframes in { from { opacity: 0; transform: translateY(8px); } }
  dl { margin: 0; border: 1px solid var(--rule); border-radius: 12px; overflow: hidden; }
  .victory dl { border: 1.5px solid var(--hero); }
  dl div { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 9px 12px; border-top: 1px solid var(--rule); }
  dl div:first-child { border-top: 0; }
  dt { font: 600 11px var(--f-mono); letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
  dd { margin: 0; font: 700 13px var(--f-mono); font-variant-numeric: tabular-nums; text-align: right; }
  dd.good { color: var(--hero); }
  dd.gd { color: var(--gold); }
  dd.new { color: var(--accent); }
  .btns { display: flex; justify-content: center; gap: 10px; margin-top: 6px; flex-wrap: wrap; }
  .btns .btn { min-width: 140px; }
  @media (prefers-reduced-motion: reduce) { .result, header b.win { animation: none; } canvas, .meter.hp i { transition: none; } }
</style>
