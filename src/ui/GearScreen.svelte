<script lang="ts">
  import { tick } from 'svelte';
  import { fmt, merge, mergeAll, openSlots, type GameEvent, type SlotId } from '../core/index';
  import { emit, game, save, ui } from './game.svelte';
  import { hdHeroUrl } from './art/hd';
  import BountyStrip from './bounty/BountyStrip.svelte';
  import { gearArt, hue, stat, track, type Track } from './gear/gear';
  import Armory from './gear/Armory.svelte';
  import TierSheet from './gear/TierSheet.svelte';

  const tracks = $derived(openSlots(game).map(slot => track(game, slot)));
  const total = $derived(tracks.reduce((n, item) => n + item.ready, 0));
  const upgrades = $derived(tracks.filter(item => item.after > item.best));
  let sheet: TierSheet;
  let header: HTMLElement;
  let info: HTMLDialogElement;
  let result = $state<{ count: number; gains: { item: Track; now: number }[]; note: string } | null>(null);
  let burst = $state(0);

  function inspect(id: SlotId, tier: number) {
    ui.gearSlot = id;
    sheet.show(id, tier);
  }

  async function combine(single?: { id: SlotId; tier: number }) {
    const events: GameEvent[] = [];
    const before = tracks;
    let count = 0;
    for (const entry of before) {
      if (!single) count += mergeAll(game, entry.id, events);
      else if (single.id === entry.id && merge(game, entry.id, single.tier, events)) count++;
    }
    if (!count) return;
    events.forEach(emit);
    save();
    const gains = before.map(item => ({ item, now: game.gear[item.id].best })).filter(g => g.now > g.item.best);
    const note = single ? before.find(t => t.id === single.id)!.item + ' · T' + single.tier + ' → T' + (single.tier + 1) : 'Stash combined';
    result = { count, gains, note };
    if (single) ui.gearSlot = single.id;
    else if (gains.length && !gains.some(g => g.item.id === ui.gearSlot)) ui.gearSlot = gains[0]!.item.id;
    burst++;
    await tick();
    if (gains.length) header.scrollIntoView({ block: 'start' });
  }
  const one = (id: SlotId, tier: number) => combine({ id, tier });
</script>

<div class="gear">
  <header bind:this={header}>
    <h1>Gear</h1>
    <button class="info" type="button" aria-label="How shared gear works" onclick={() => info.showModal()}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" width="18" aria-hidden="true">
        <circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.4"/>
      </svg>
    </button>
    <div class="shared">
      <div class="portraits" aria-hidden="true">
        {#each game.heroes.slice(0, 2) as hero, i (hero.id)}
          <span class="hero-portrait"><img alt="" src={hdHeroUrl(i)} /></span>
        {/each}
      </div>
      Shared by all heroes
    </div>
  </header>

  <BountyStrip screen="gear" />
  <Armory {tracks} chosen={ui.gearSlot} {inspect} {one} {burst} select={id => ui.gearSlot = id} />

  <footer class:idle={!total && !result}>
    <div role="status">
      {#if result}
        {#key burst}
          <div class="report">
            <button type="button" aria-label="Dismiss merge result" onclick={() => result = null}>×</button>
            {#if result.gains.length}
              <b class="success"><i class="north-star"></i> {result.gains.length === 1 ? 'New best' : 'New bests'} · {result.count} {result.count === 1 ? 'merge' : 'merges'}</b>
              {#each result.gains as { item, now } (item.id)}
                <div class="gain">
                  <img src={gearArt(item.id)} alt="" /> <b>{item.name}</b>
                  <span>T{item.best} → <b style:color={hue(now)}>T{now}</b></span>
                  <span>{item.value} → <b>{stat(game, item.id, now)}</b></span>
                </div>
              {/each}
            {:else}
              <b class="success"><i class="north-star"></i> Merged</b> {result.note}
            {/if}
          </div>
        {/key}
      {/if}
    </div>
    <div class="bar" hidden={!!result && !total}>
      <div class="forecast">
        {#if upgrades.length}
          <span>{upgrades.length === 1 ? 'New best after merge' : 'New bests after merge'}</span>
          <div class="items">
            {#each upgrades as item (item.id)}
              <b style:color={hue(item.after)}><img src={gearArt(item.id)} alt={item.name} />T{item.after}</b>
            {/each}
          </div>
        {:else}
          <b>{total ? 'Stash only' : 'All caught up'}</b>
          <span>{total ? 'Best tiers stay equipped' : 'No merges ready'}</span>
        {/if}
      </div>
      <button type="button" class="merge" disabled={!total} onclick={() => combine()}>
        <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 20v-3c0-5 8-4 8-10V3m8 17v-3c0-5-8-4-8-10M8 7l4-4 4 4"/>
        </svg>
        Merge all {#if total}<b title={String(total)}>{fmt(total)}</b>{/if}
      </button>
    </div>
  </footer>
</div>

<TierSheet bind:this={sheet} {tracks} {one} />
<dialog bind:this={info} aria-label="Shared gear" closedby="any">
  <h2>Shared gear</h2>
  <p>Every hero uses the best tier you’ve found or merged in each slot. Merging copies never lowers your best tier.</p>
  <p><b>Merge all</b> starts at T1 in every slot. If a new copy completes the next tier, it merges again.</p>
  <p>Stats include The Forge, before each hero’s own bonuses. Upgrade that slot at The Forge to unlock higher tiers.</p>
  <button class="btn primary" type="button" onclick={() => info.close()}>Got it</button>
</dialog>

<style>
  .gear { min-height: 100%; display: flex; flex-direction: column; font: 500 14px/1.3 var(--f-ui); font-variant-numeric: tabular-nums; container-type: inline-size; background: linear-gradient(#101933, var(--bg) 82%); }
  header, .shared, .portraits, button, .items, .bar, .gain, .items b, .success { display: flex; align-items: center; }
  button { border: 0; cursor: pointer; justify-content: center; padding: 0; background: transparent; }
  header { min-height: 62px; padding: 0 var(--gutter-r) 0 var(--gutter-l); }
  h1, h2 { font: 600 33px/1 var(--f-title); margin: 0; letter-spacing: -.5px; text-transform: none; color: var(--ink); }
  .info { height: 44px; width: 40px; color: var(--muted); }
  .shared { margin-left: auto; gap: 9px; color: #c4cfeb; font-size: clamp(12px,3.4cqw,13px); }
  .hero-portrait { width: 25px; height: 25px; box-shadow: 0 0 0 1px var(--rim),0 0 0 2px #0f172d; }
  .hero-portrait + .hero-portrait { margin-left: -5px; }
  .hero-portrait img { width: 41px; height: auto; top: -1px; left: -9px; }
  footer { margin-top: auto; position: sticky; z-index: 4; bottom: 0; background: linear-gradient(120deg,#1d2a49,#121b34 85%); box-shadow: inset 0 1px #d0b6795c,0 -6px 16px #060b1880; }
  .bar { min-height: 76px; justify-content: space-between; gap: 7px; padding: 10px var(--gutter-r) 12px var(--gutter-l); }
  .bar[hidden] { display: none; }
  .forecast { display: grid; gap: 3px; }
  .forecast span { color: #c1cde4; font-size: 12px; }
  .items { flex-wrap: wrap; gap: 0 9px; }
  .items b { gap: 4px; font-size: 14px; }
  img { width: 23px; height: 23px; object-fit: contain; }
  .merge { flex: none; background: var(--action); box-shadow: inset 0 1px #fff3cc,0 2px #8f5a2c; color: var(--on-accent); min-height: 46px; gap: 8px; padding: 0 16px; font: 800 15px var(--f-ui); border-radius: 7px; }
  .merge b { padding: 3px 6px; min-width: 22px; background: #513416; color: #ffeac0; border-radius: 5px; font-size: 12px; }
  .merge:disabled { background: #24304a; box-shadow: inset 0 0 0 1px var(--rule); color: var(--muted); cursor: default; }
  .report { font-size: 13px; padding: 11px var(--gutter-r) 10px var(--gutter-l); border-bottom: 1px solid var(--rule); background: linear-gradient(115deg,#273252,#171d39); }
  .report button { position: absolute; right: 4px; top: 0; height: 40px; width: 44px; font-size: 22px; color: var(--muted); }
  .success { display: inline-flex; gap: 7px; margin-right: 8px; color: var(--gold); }
  .gain { gap: 7px; margin-top: 5px; }
  .gain > span { color: var(--muted); }
  .gain span:last-child { margin-left: auto; }
  .gain span:last-child b { color: var(--teal); }
  dialog { width: min(370px,92%); border: 1px solid var(--rim); border-radius: 10px; background: var(--sheet); color: var(--ink); padding: 20px; }
  dialog::backdrop { background: var(--scrim); }
  dialog p { color: #c7d4ee; font-size: 14px; line-height: 1.45; margin: 12px 0; }
  dialog button { width: 100%; min-height: 46px; margin-top: 18px; }
  @media (max-height: 740px) {
    header { min-height: 52px; }
    footer.idle { position: static; }
    .bar { min-height: 64px; padding-block: 8px 10px; }
  }
  @media (prefers-reduced-motion: no-preference) {
    .report { animation: reveal .32s ease-out; }
    @keyframes reveal { from { opacity: .4; transform: translateY(9px); } }
  }
  @container (max-width: 360px) {
    .merge { padding: 0 10px; font-size: 14px; gap: 6px; }
    .forecast span { font-size: 11px; }
    .gain { font-size: 12px; gap: 5px; }
  }
</style>
