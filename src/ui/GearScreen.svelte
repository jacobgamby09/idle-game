<script lang="ts">
  import { ATLAS, FORGE, MAX_TIER, MOBS, canMerge, forgeLevel, forgeMult, merge, mergeAll, mergeCap, mergeCost, mergesReady, openSlots, zoneOpen, type GameEvent, type SlotId } from '../core/index';
  import BountyStrip from './bounty/BountyStrip.svelte';
  import Icon, { type IconName } from './Icon.svelte';
  import { emit, game } from './game.svelte';
  import { bonusParts, itemName, tierClass } from './labels';
  import { toast } from './toasts.svelte';

  const ICON: Record<string, IconName> = { weapon: 'sword', armor: 'chest', amulet: 'amulet', shield: 'shield' };

  /** De mobs i åbne zoner, der dropper et slot, fx "Spider". */
  const droppedBy = (slot: SlotId) => MOBS.filter(m => m.drop.slot === slot && zoneOpen(game, m.zone)).map(m => m.name).join(', ');

  /** Tiers, der skal vises for en slot: fra T1 til den højeste, man har eller har haft. */
  function tiers(slot: SlotId): number[] {
    const g = game.gear[slot];
    let top = g.best;
    for (let t = MAX_TIER; t > top; t--) if ((g.stash[t] ?? 0) > 0) { top = t; break; }
    return Array.from({ length: top }, (_, i) => i + 1);
  }

  /** The Forge (Core Loop 2.0): det Forge Level, der løfter slottets loft for merge, eller null, når loftet er væk. */
  const capLift = (slot: SlotId): number | null => FORGE.caps.find(c => c[1] > mergeCap(game, slot))?.[0] ?? null;

  function doMerge(slot: SlotId, tier: number) {
    const before = game.gear[slot].best;
    const ev: GameEvent[] = [];
    const nt = merge(game, slot, tier, ev);
    if (!nt) return;
    ev.forEach(emit);
    const best = game.gear[slot].best > before;
    toast(`<b>Merged</b> · ${mergeCost(tier)}× ${itemName(slot, tier)} → ${itemName(slot, nt)}${best ? ' · <b>New best!</b>' : ''}`);
  }

  /** Alle merges, der er klar på tværs af slots, talt med dem, der følger af de nye items. */
  const ready = $derived(openSlots(game).reduce((n, sl) => n + mergesReady(game, sl.id), 0));

  /** Merge all: alle slots, nedefra og op. Intet går tabt, for den bedste tier er altid låst op. */
  function doMergeAll() {
    const ev: GameEvent[] = [], best: string[] = [];
    let n = 0;
    for (const sl of openSlots(game)) {
      const before = game.gear[sl.id].best;
      n += mergeAll(game, sl.id, ev);
      if (game.gear[sl.id].best > before) best.push(itemName(sl.id, game.gear[sl.id].best));
    }
    if (!n) return;
    ev.forEach(emit);
    toast(`<b>Merged all</b> · ${n} merge${n > 1 ? 's' : ''}${best.length ? ` · <b>New best:</b> ${best.join(', ')}` : ''}`);
  }
</script>

<div class="view-in">
  <div class="shead top">
    <span class="ttl"><h1>Gear</h1><span class="sub">Upgrades</span></span>
    <button type="button" class="btn sm" class:primary={ready > 0} disabled={!ready} onclick={doMergeAll}>Merge all{ready ? ` · ${ready}` : ''}</button>
  </div>
  <BountyStrip screen="gear" />
  <p class="sub">Gear is shared by all heroes. Each slot always uses the best tier you have ever found or merged, and a hero's level multiplies what it gives.</p>
  <p class="sub">Items of the same tier merge into 1 of the next tier. Higher tiers need more items.</p>

  {#each openSlots(game) as sl (sl.id)}
    {@const g = game.gear[sl.id]}
    <section class="card slot">
      <div class="s-head">
        <span class={g.best ? tierClass(g.best) : 'muted'}><Icon name={ICON[sl.id]!} size={22} /></span>
        <div class="s-title">
          <span class="s-name"><b>{sl.name}</b>{#if g.best}<span class="tier {tierClass(g.best)}">T{g.best}</span>{/if}{#if forgeLevel(game, sl.id) > 0}<span class="fg">Forge {forgeLevel(game, sl.id)} · +{Math.round((forgeMult(game, sl.id) - 1) * 100)}%</span>{/if}</span>
          <span class="next">{!g.best ? 'Nothing found yet' : g.best >= mergeCap(game, sl.id) && capLift(sl.id) !== null ? `Merge cap T${mergeCap(game, sl.id)} · Forge ${capLift(sl.id)}` : g.best < MAX_TIER ? `Next: T${g.best + 1} · ${bonusParts(sl.id, g.best + 1).value}` : 'Highest tier'}</span>
        </div>
        {#if g.best}
          {@const now = bonusParts(sl.id, g.best)}
          <div class="now" title="What {itemName(sl.id, g.best)} gives every hero, before level"><b>{now.value}</b><small>{now.label}</small></div>
        {/if}
      </div>
      {#if tiers(sl.id).length}
        <div class="rows">
          {#each tiers(sl.id) as t (t)}
            {@const n = g.stash[t] ?? 0}
            {@const cost = mergeCost(t)}
            <div class="trow">
              <span class="tier {tierClass(t)}">T{t}</span>
              <span class="cnt" class:muted={!n}>×{n}</span>
              <span class="hint">{canMerge(game, sl.id, t) ? `${Math.floor(n / cost)} merge${n >= cost * 2 ? 's' : ''} ready` : t >= mergeCap(game, sl.id) && capLift(sl.id) !== null ? `Merge cap · Forge ${capLift(sl.id)}` : t < MAX_TIER ? `${n}/${cost} to merge` : ''}</span>
              <button type="button" class="btn sm" class:primary={canMerge(game, sl.id, t)} disabled={!canMerge(game, sl.id, t)}
                onclick={() => doMerge(sl.id, t)}>Merge</button>
            </div>
          {/each}
        </div>
      {:else}
        <p class="sub">{#if ATLAS.on}Find {sl.item.toLowerCase()}s on the Atlas nodes that drop them.{:else}Find {sl.item.toLowerCase()}s by hunting {droppedBy(sl.id) || 'the mobs that drop them'} (see Zones).{/if}</p>
      {/if}
    </section>
  {/each}
</div>

<style>
  .top { align-items: center; }
  .ttl { display: flex; align-items: baseline; gap: 10px; min-width: 0; }
  .slot { padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  .s-head { display: flex; gap: 10px; align-items: center; }
  .s-title { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; }
  .s-name { display: flex; align-items: center; gap: 7px; }
  .s-name b { font: 700 14px var(--f-mono); }
  .next { font: 600 11px var(--f-mono); color: var(--muted); }
  .fg { font: 600 10px var(--f-mono); color: var(--gold); white-space: nowrap; }
  /* Det, slottet giver nu: det ene tal, der skal kunne ses med et hurtigt blik. */
  .now { display: flex; flex-direction: column; align-items: flex-end; text-align: right; flex: none; }
  .now b { font: 700 22px/1.05 var(--f-mono); font-variant-numeric: tabular-nums; color: var(--hero); }
  .now small { font: 600 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
  .rows { display: flex; flex-direction: column; }
  .trow { display: grid; grid-template-columns: 36px 52px minmax(0, 1fr) auto; gap: 8px; align-items: center; padding: 7px 0; border-top: 1px solid var(--rule); }
  .trow .tier { justify-self: start; }
  .cnt { font: 700 13px var(--f-mono); font-variant-numeric: tabular-nums; }
  .hint { font-size: 12px; color: var(--muted); }
</style>
