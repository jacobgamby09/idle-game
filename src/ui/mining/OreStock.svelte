<script lang="ts">
  import { ORES, fmt } from '../../core/index';
  import { hdOreUrl } from '../art/hd';
  import { game } from '../game.svelte';
  import { metals } from './workshop';
</script>

<div class="ores wm-in" role="group" aria-label="Ore in stock">
  {#each ORES.slice(0,game.mine.depth) as ore,i}
    <div class="wm-row" style:color={metals[i]}>
      <img src={hdOreUrl(i)} alt=""/>
      <span>{ore.name}<b>{fmt(game.mine.ores[i] ?? 0)}</b></span>
    </div>
  {/each}
</div>

<style>
  .ores { display: flex; padding-block: 9px; border-bottom: 1px solid var(--hair); background: linear-gradient(90deg,#0e172c80,#1a2a4880,#0e172c80); }
  .wm-row { flex: 1; justify-content: center; gap: 8px; font-size: 11px; font-weight: 650; }
  .wm-row + .wm-row { border-left: 1px solid var(--hair); }
  img { width: 27px; height: 27px; filter: drop-shadow(0 2px 3px #010817); }
  b { display: block; font-size: 15px; line-height: 1.15; color: var(--ink); }
  @container(max-width:355px) { img { width: 22px; } .wm-row { gap: 5px; font-size: 10px; } }
</style>
