<script lang="ts">
  // De åbne slots med den bedste tier. Gear er fælles for alle helte og kun til visning her.
  import { openSlots } from '../core/index';
  import { game } from './game.svelte';
  import Icon, { type IconName } from './Icon.svelte';
  import { bonusText, tierClass } from './labels';

  const ICON: Record<string, IconName> = { weapon: 'sword', armor: 'chest', amulet: 'amulet', shield: 'shield' };
  const slots = $derived(openSlots(game));
</script>

<div class="slots" style="grid-template-columns: repeat({slots.length}, minmax(0, 1fr))">
  {#each slots as sl (sl.id)}
    {@const t = game.gear[sl.id].best}
    <div class="slot" class:empty={t === 0}>
      <small>{sl.name}</small>
      <span class={t ? tierClass(t) : 'muted'}><Icon name={ICON[sl.id]!} size={24} /></span>
      {#if t}
        <span class="nm">{sl.item} <span class="tier {tierClass(t)}">T{t}</span></span>
        <span class="bn">{bonusText(sl.id, t)}</span>
      {:else}
        <span class="nm muted">None yet</span>
      {/if}
    </div>
  {/each}
</div>

<style>
  .slots { display: grid; gap: 8px; }
  .slot { background: var(--surface); border: 1.5px solid var(--ink); border-radius: 12px; padding: 10px 6px; display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center; min-width: 0; }
  .slot.empty { border-style: dashed; border-color: var(--rule); background: transparent; }
  small { font: 600 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
  .nm { font: 700 12px var(--f-mono); }
  .bn { font: 600 11px var(--f-mono); color: var(--hero); }
</style>
