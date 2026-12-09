<script lang="ts">
  // Åbningen: et nyt spil starter i The Spire uden menuer (Jacobs idé 21. nov. 2026).
  // Helten møder Floor 1's Guardian, slår den godt halvt ned og falder, en besked siger, at den skal blive stærkere og hvad Floor'et åbner,
  // og så lander helten på sin mob, og spillet åbner sig stille og roligt. Udfaldet ligger fast (se DUNGEON.floors.solo.open i data.ts).
  import { onMount } from 'svelte';
  import { DUNGEON_UNLOCKS, endOpening, floorRooms } from '../core/index';
  import { drawLane, laneBusy } from './battle/lane';
  import { game, onEvent, onFrame, save } from './game.svelte';

  const hero = $derived(game.heroes[0]!);
  const floor = $derived(game.dungeon.record + 1);
  const rooms = $derived(floorRooms(floor));
  /** Rummet, helten står i. Det bliver stående, når den er faldet. */
  let room = $state(1);
  $effect(() => { if (hero.fight.mode === 'dungeon' && (hero.fight.room ?? 0) > 0) room = hero.fight.room!; });
  /** Guardianens liv, mens kampen står på. Det bliver stående, når helten er faldet, så man ser, hvor tæt det var. */
  let bossHp = $state(1);
  $effect(() => { const e = hero.fight.enemy; if (hero.fight.mode === 'dungeon' && e) bossHp = Math.max(0, e.hp / e.maxHp); });
  /** Det, Floor'et åbner, når Guardianen falder: målet efter åbningen (Jacobs ønske 27. nov. 2026). */
  const opens = $derived(DUNGEON_UNLOCKS.find(u => u.floor === floor));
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
    let settled = false;
    const offs = [
      onFrame(() => {
        if (!fell || performance.now() < freeze || laneBusy(hero.id)) {
          drawLane(canvas, game, hero, true);
          settled = false;
        } else if (!settled) {
          drawLane(canvas, game, hero, true);
          settled = true;
        }
      }),
      onEvent(e => { if (e.t === 'dungeonEnd') { if (e.boss !== undefined) bossHp = e.boss; down(); } }),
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
    <span class="kick">The Spire</span>
    <b>Floor {floor}</b>
  </header>

  <canvas bind:this={canvas} class:dim={fell} aria-label="{hero.name} fighting in the Spire"></canvas>
  {#if rooms === 1}
    <div class="boss">
      <div class="brow"><span>Guardian</span><b>{Math.round(bossHp * 100)}%</b></div>
      <div class="meter foe" role="img" aria-label="Guardian {Math.round(bossHp * 100)}%"><i style="width:{bossHp * 100}%"></i></div>
    </div>
  {:else}
    <ol class="stretch" style="grid-template-columns:repeat({rooms}, minmax(0, 1fr))" aria-label="Room {room} of {rooms}">
      {#each { length: rooms } as _, i (i)}
        <li class:done={i + 1 < room} class:now={i + 1 === room} class:guard={i + 1 === rooms}></li>
      {/each}
    </ol>
  {/if}

  <div class="msg" class:show={fell} aria-live="polite">
    {#if fell}
      <p>You need to grow stronger to venture further.</p>
      {#if opens}<p class="goal">Defeat the Floor {floor} Guardian to unlock the <b>{opens.name}</b>.</p>{/if}
      <button type="button" class="btn primary" bind:this={button} onclick={begin}>Begin</button>
    {/if}
  </div>
</div>

<style>
  .boss { display: flex; flex-direction: column; gap: 6px; }
  .brow { display: flex; justify-content: space-between; align-items: baseline; }
  .brow span { font: 600 10px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
  .brow b { font: 700 13px var(--f-mono); font-variant-numeric: tabular-nums; }
  .meter.foe i { display: block; height: 100%; background: var(--enemy); transition: width .12s linear; }
  .goal { font-size: 13px; color: var(--muted); }
  .goal b { color: var(--accent); }
  .opening { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 18px; padding: calc(24px + var(--safe-t)) var(--gutter-r) calc(24px + var(--safe-b)) var(--gutter-l); background: #0f0a1d; }
  header { display: flex; flex-direction: column; align-items: center; gap: 4px; }
  .kick { font: 700 11px var(--f-mono); letter-spacing: .2em; text-transform: uppercase; color: var(--muted); }
  header b { font: 700 26px var(--f-mono); font-stretch: 112.5%; font-variant-numeric: tabular-nums; }
  canvas { display: block; width: 100%; height: 136px; border: 1.5px solid var(--rule); border-radius: 12px; transition: filter .8s ease, opacity .8s ease; }
  canvas.dim { filter: saturate(.3) brightness(.6); }
  .stretch { list-style: none; margin: -6px 0 0; padding: 0; display: grid; gap: 4px; }
  .stretch li { height: 12px; border-radius: 3px; background: var(--rule); }
  .stretch li.guard { background: none; border: 1.5px solid var(--enemy); }
  .stretch li.done { background: var(--hero); border: 0; }
  .stretch li.now { background: var(--ink); }
  .stretch li.now.guard { background: var(--enemy); }
  .msg { min-height: 120px; display: flex; flex-direction: column; align-items: center; gap: 16px; text-align: center; }
  .msg.show { animation: in .7s ease-out; }
  @keyframes in { from { opacity: 0; transform: translateY(8px); } }
  .msg p { margin: 0; max-width: 26ch; font-size: 17px; line-height: 1.4; text-wrap: balance; }
  .msg .btn { min-width: 140px; }
  @media (prefers-reduced-motion: reduce) { .msg.show { animation: none; } canvas { transition: none; } }
</style>
