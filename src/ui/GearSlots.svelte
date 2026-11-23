<script lang="ts">
  // De åbne slots med den bedste tier. Gear er fælles for alle helte og kun til visning her.
  // Alle felter har de samme fire linjer (slot, ikon og tier, tal, hvad tallet er), så de står ens uanset navnets længde.
  import { openSlots } from '../core/index';
  import { game } from './game.svelte';
  import Icon, { type IconName } from './Icon.svelte';
  import { bonusParts, itemName, tierClass } from './labels';

  const ICON: Record<string, IconName> = { weapon: 'sword', armor: 'chest', amulet: 'amulet', shield: 'shield' };
  /** Korte navne, så teksten kan stå på én linje i et smalt felt. "Speed" er også ordet i heltens boks. */
  const SHORT: Record<string, string> = { amulet: 'Speed' };
  const slots = $derived(openSlots(game));
</script>

<div class="slots" style="grid-template-columns: repeat({slots.length}, minmax(0, 1fr))">
  {#each slots as sl (sl.id)}
    {@const t = game.gear[sl.id].best}
    <div class="slot" class:empty={t === 0} title={t ? itemName(sl.id, t) : undefined}>
      <small>{sl.name}</small>
      <span class="top {t ? tierClass(t) : 'muted'}">
        <Icon name={ICON[sl.id]!} size={22} />
        {#if t}<span class="tier">T{t}</span>{/if}
      </span>
      {#if t}
        {@const now = bonusParts(sl.id, t)}
        <b class="val">{now.value}</b>
        <small>{SHORT[sl.id] ?? now.label}</small>
      {:else}
        <span class="none">None yet</span>
      {/if}
    </div>
  {/each}
</div>

<style>
  .slots { display: grid; gap: 8px; }
  .slot { background: var(--surface); border: 1.5px solid var(--ink); border-radius: 12px; padding: 10px 4px; display: flex; flex-direction: column; align-items: center; gap: 3px; text-align: center; min-width: 0; }
  .slot.empty { border-style: dashed; border-color: var(--rule); background: transparent; }
  small { font: 600 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); white-space: nowrap; }
  .top { display: flex; align-items: center; justify-content: center; gap: 5px; margin: 3px 0 2px; }
  /* 13 px: "+0.40/s" skal kunne stå på én linje i et af fire felter på en smal telefon. */
  .val { font: 700 13px/1.2 var(--f-mono); font-variant-numeric: tabular-nums; color: var(--hero); white-space: nowrap; }
  .none { font: 600 11px var(--f-mono); color: var(--muted); }
</style>
