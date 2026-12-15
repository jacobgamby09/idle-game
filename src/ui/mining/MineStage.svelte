<script lang="ts">
  import { onMount } from 'svelte';
  import { hdBgUrl, hdEnemyUrl, veinLook } from '../art/hd';
  import { game, onFrame, ui } from '../game.svelte';
  import { drawLane } from '../battle/lane';
  import type { Floor } from './workshop';

  let { floor }: { floor: Floor } = $props();
  let canvas = $state<HTMLCanvasElement>();
  const hero = $derived(floor.fighter ?? floor.miners.find(h => h === game.heroes[ui.hero]) ?? floor.miners[0]);
  onMount(() => onFrame(() => { if (hero && canvas) drawLane(canvas,game,hero); }));
</script>

<div class="stage" style:--art={'url("' + hdBgUrl('mine') + '")'}>
  {#if hero}
    <canvas bind:this={canvas} aria-label="{hero.name} · {floor.fighter ? floor.d.boss.name : floor.d.name + ' vein'}"></canvas>
  {:else}
    <img alt="" src={hdEnemyUrl(veinLook(floor.n))}/>
  {/if}
  <span class="live" class:quiet={!hero}>{#if hero}<i></i>{hero.name}{:else}Idle{/if}</span>
</div>

<style>
  .stage { position: relative; isolation: isolate; overflow: hidden; height: clamp(143px,40cqw,181px); background: var(--art) center 65% / cover; }
  canvas { width: 100%; height: 100%; display: block; }
  img { position: absolute; width: 28%; max-height: 65%; bottom: 17%; left: 36%; filter: drop-shadow(0 0 16px color-mix(in srgb,var(--metal) 45%,transparent)); }
  .stage::after { content: ''; position: absolute; inset: 0; pointer-events: none; box-shadow: inset 0 -18px 22px -18px #03071d; background: radial-gradient(ellipse at 68% 88%,color-mix(in srgb,var(--metal) 15%,transparent),transparent 58%); }
  .live { position: absolute; display: flex; align-items: center; gap: 5px; top: 8px; left: 9px; color: var(--mist); background: #070f23ca; border: 1px solid #ffffff24; border-radius: 6px; padding: 3px 7px; font-size: 11px; font-weight: 650; }
  .live i { width: 5px; height: 5px; border-radius: 50%; background: var(--teal); box-shadow: 0 0 6px #6fffcc; }
  .quiet { color: var(--muted); }
  @media(max-height:720px) { .stage { height: 137px; } }
</style>
