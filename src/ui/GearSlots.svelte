<script lang="ts">
  // Slottene følger det fælles udstyr med Forge-bonus. Genvejen åbner det samme slot i Armory.
  import { fmt, openSlots, slotStat } from '../core/index';
  import { game, go, ui } from './game.svelte';
  import { hdIconUrl } from './art/hd';
  import { tierClass } from './labels';
</script>

<div class="gear">
  {#each openSlots(game) as slot (slot.id)}
    {@const tier = game.gear[slot.id].best}
    {@const value = slotStat(game,slot.id)}
    <button type="button" onclick={() => { ui.gearSlot = slot.id; go('gear'); }}>
      <img src={hdIconUrl('gear-' + slot.id)} alt=""/>
      {slot.name}
      {#if tier}
        <small class={tierClass(tier)}>Tier {tier}</small>
        <b>+{slot.id === 'amulet' ? value.toFixed(2) + '/s' : fmt(value)}</b>
        <small>{slot.id === 'amulet' ? 'Speed' : slot.effect}</small>
      {:else}
        <small>Empty</small>
      {/if}
    </button>
  {/each}
</div>

<style>
  .gear { display:flex; border:1px solid var(--line); background:linear-gradient(115deg,#16213c,#101931); border-radius:12px; overflow:hidden; }
  button { flex:1; display:flex; flex-direction:column; gap:3px; align-items:center; padding:12px 2px; background:none; border:0; cursor:pointer; font-size:12px; font-weight:650; }
  button+button { border-left:1px solid var(--line); }
  button:focus-visible { outline-offset:-3px; }
  img { width:32px; height:32px; image-rendering:pixelated; }
  b { color:var(--teal); margin-top:3px; }
  small { font-size:11.5px; font-weight:500; color:var(--muted); }
</style>
