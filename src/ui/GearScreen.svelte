<script lang="ts">
  import { MAX_TIER, MERGE_COST, SLOTS, canMerge, gearBonus, merge, type SlotId } from '../core/index';
  import Icon, { type IconName } from './Icon.svelte';
  import { game } from './game.svelte';
  import { bonusText, fmtPct, itemName, tierClass } from './labels';
  import { toast } from './toasts.svelte';

  const ICON: Record<string, IconName> = { weapon: 'sword', armor: 'chest', amulet: 'amulet' };

  /** Tiers, der skal vises for en slot: fra T1 til den højeste, man har eller har haft. */
  function tiers(slot: SlotId): number[] {
    const g = game.gear[slot];
    let top = g.best;
    for (let t = MAX_TIER; t > top; t--) if ((g.stash[t] ?? 0) > 0) { top = t; break; }
    return Array.from({ length: top }, (_, i) => i + 1);
  }

  function doMerge(slot: SlotId, tier: number) {
    const before = game.gear[slot].best;
    const nt = merge(game, slot, tier);
    if (!nt) return;
    const best = game.gear[slot].best > before;
    toast(`<b>Merged</b> · ${MERGE_COST}× ${itemName(slot, tier)} → ${itemName(slot, nt)}${best ? ' · <b>New best!</b>' : ''}`);
  }
</script>

<div class="view-in">
  <div class="shead"><h1>Gear</h1><span class="sub">Permanent</span></div>
  <p class="sub">Gear is shared by all heroes. Each slot always uses the best tier you have ever found or merged.</p>

  <div class="ladder">
    {#each [1, 2, 3, 4] as t (t)}
      <span class="chip"><span class="tier {tierClass(t)}">T{t}</span> +{fmtPct(gearBonus(t))}</span>
    {/each}
  </div>
  <p class="sub">{MERGE_COST} items of the same tier merge into 1 of the next tier. Each tier doubles the bonus.</p>

  {#each SLOTS as sl (sl.id)}
    {@const g = game.gear[sl.id]}
    <section class="card slot">
      <div class="s-head">
        <span class={g.best ? tierClass(g.best) : 'muted'}><Icon name={ICON[sl.id]!} size={22} /></span>
        <div class="s-title">
          <b>{sl.name}</b>
          <span class="sub">{g.best ? `${itemName(sl.id, g.best)} · ${bonusText(sl.id, g.best)}` : 'Nothing found yet'}</span>
        </div>
      </div>
      {#if tiers(sl.id).length}
        <div class="rows">
          {#each tiers(sl.id) as t (t)}
            {@const n = g.stash[t] ?? 0}
            <div class="trow">
              <span class="tier {tierClass(t)}">T{t}</span>
              <span class="cnt" class:muted={!n}>×{n}</span>
              <span class="hint">{canMerge(game, sl.id, t) ? `${Math.floor(n / MERGE_COST)} merge${n >= MERGE_COST * 2 ? 's' : ''} ready` : n ? `${MERGE_COST - (n % MERGE_COST)} more to merge` : ''}</span>
              <button type="button" class="btn sm" class:primary={canMerge(game, sl.id, t)} disabled={!canMerge(game, sl.id, t)}
                onclick={() => doMerge(sl.id, t)}>Merge</button>
            </div>
          {/each}
        </div>
      {:else}
        <p class="sub">Find {sl.item.toLowerCase()}s by hunting the mobs that drop them (see Zones).</p>
      {/if}
    </section>
  {/each}
</div>

<style>
  .ladder { display: flex; flex-wrap: wrap; gap: 6px; }
  .slot { padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  .s-head { display: flex; gap: 10px; align-items: center; }
  .s-title { display: flex; flex-direction: column; }
  .s-title b { font: 700 14px var(--f-mono); }
  .rows { display: flex; flex-direction: column; }
  .trow { display: grid; grid-template-columns: 36px 52px minmax(0, 1fr) auto; gap: 8px; align-items: center; padding: 7px 0; border-top: 1px solid var(--rule); }
  .trow .tier { justify-self: start; }
  .cnt { font: 700 13px var(--f-mono); font-variant-numeric: tabular-nums; }
  .hint { font-size: 12px; color: var(--muted); }
</style>
