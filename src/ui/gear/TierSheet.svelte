<script lang="ts">
  import { tick } from 'svelte';
  import { ATLAS, MAX_TIER, atlasNode, mineOpen, type SlotId } from '../../core/index';
  import { game, go, ui } from '../game.svelte';
  import { gearArt, hall, hue, stat, type Track } from './gear';
  import Icon from '../Icon.svelte';

  let { tracks, one }: { tracks: Track[]; one: (id: SlotId, tier: number) => void } = $props();
  let dialog: HTMLDialogElement;
  let slot = $state<SlotId>('weapon');
  let tier = $state(1);
  const item = $derived(tracks.find(t => t.id === slot) ?? tracks[0]!);
  const row = $derived(item.tiers[tier - 1]!);

  export async function show(id: SlotId, t: number) {
    slot = id;
    tier = t;
    await tick();
    dialog.showModal();
  }
  function showMine() {
    dialog.close();
    go('atlas');
    ui.atlasNode = 'mine';
  }
</script>

<dialog bind:this={dialog} aria-labelledby="gear-title" closedby="any">
  {#if row}
    <header style:--back={`url("${hall(item.id)}")`} style:--color={hue(tier)}>
      <img src={gearArt(item.id)} alt="" />
      <div>
        <small>{tier === item.best ? 'Equipped by all heroes' : 'Shared gear'}</small>
        <h2 id="gear-title">{item.item} <b>T{tier}</b></h2>
      </div>
      <button type="button" class="close" aria-label="Close" onclick={() => dialog.close()}>×</button>
    </header>
    <div class="body">
      <div class="compare">
        <span>T{tier} · {item.label}<strong>{stat(game,item.id,tier)}</strong></span>
        {#if tier < MAX_TIER}
          <Icon name="arrow" size={22} />
          <span>T{tier+1} · {item.label}<strong>{stat(game,item.id,tier+1,row.needsForge)}</strong></span>
        {/if}
      </div>
      <div class="tally"><b>{row.owned} owned</b>
        {#if !row.blocked}<span>{row.cost} copies for one T{tier + 1}</span>{:else}<span>Merge cap T{item.cap}</span>{/if}
      </div>
      {#if !row.blocked}
        <div class="meter"><div style:width={row.progress * 100 + '%'}></div></div>
        <p>
          {#if row.available}
            {#if tier === item.best}A new best for all heroes.{:else}Your T{item.best} stays equipped.{/if}
          {:else if row.chain}Merge all will fill this tier from the lower tiers.
          {:else}Collect {row.cost - row.owned} more T{tier} {row.cost - row.owned === 1 ? 'copy' : 'copies'} to merge.{/if}
        </p>
        <button type="button" class="btn primary" disabled={!row.available} onclick={() => { dialog.close(); one(item.id,tier); }}>
          Merge {row.cost} × T{tier} → T{tier+1}
        </button>
      {:else if row.needsForge}
        <p>At Forge Lv {row.needsForge}, merge {row.cost} copies of T{tier} to get the T{tier+1} bonus shown above.</p>
        {#if mineOpen(game)}
          <button type="button" class="btn primary" onclick={() => go('forge')}>Open The Forge <Icon name="arrow" size={16} /></button>
        {/if}
      {:else}
        <p>You’ve reached the highest tier.</p>
      {/if}
      {#if !mineOpen(game) && ATLAS.on}
        <button type="button" class="forge" onclick={showMine}>Unlock The Forge <span>{atlasNode('mine').name} <Icon name="chevron" size={14} /></span></button>
      {:else if mineOpen(game) && !row.needsForge}
        <button type="button" class="forge" onclick={() => go('forge')}>{item.name} · Forge Lv {item.forge} <span>+{item.boost}% <Icon name="chevron" size={14} /></span></button>
      {/if}
    </div>
  {/if}
</dialog>

<style>
  dialog { width: min(440px,100%); max-width: none; max-height: 89dvh; margin: auto auto 0; padding: 0; background: var(--sheet); border: 0; border-top: 1px solid var(--rim); border-radius: 16px 16px 0 0; overscroll-behavior: contain; color: var(--ink); font-size: 14px; font-variant-numeric: tabular-nums; }
  dialog::backdrop { background: var(--scrim); }
  header, button, .compare, .tally, .forge span { display: flex; align-items: center; gap: 9px; }
  header { min-height: 98px; padding: 12px 8px 12px var(--gutter-l); background: linear-gradient(90deg,#0d193534,#121930e6 42%,#0a142a),var(--back) left center/60% auto no-repeat; }
  img { width: 65px; height: 65px; object-fit: contain; filter: drop-shadow(0 0 10px color-mix(in srgb,var(--color) 60%,transparent)); }
  small { font-size: 12px; color: var(--muted); }
  h2 { font: 600 27px/1.1 var(--f-title); text-transform: none; letter-spacing: 0; color: var(--ink); margin: 0; }
  h2 b { font: 800 17px var(--f-ui); color: var(--color); }
  .body { padding: 15px var(--gutter-r) calc(12px + var(--safe-b)) var(--gutter-l); }
  .compare { color: var(--muted); justify-content: space-around; border-bottom: 1px solid var(--edge); padding-bottom: 15px; text-align: center; font-size: 13px; }
  .compare strong { display: block; font-size: 22px; color: var(--ink); }
  .compare span:not(:first-child) strong { color: var(--teal); }
  .tally { justify-content: space-between; margin: 15px 0 8px; }
  .tally span, p { font-size: 13px; color: var(--muted); }
  .meter { height: 6px; border-radius: 3px; background: var(--rule); overflow: hidden; }
  .meter div { height: 100%; background: var(--teal); }
  button { justify-content: center; min-height: 44px; cursor: pointer; }
  .close, .forge { border: none; background: transparent; padding: 0; }
  .close { margin-left: auto; min-width: 44px; font-size: 26px; }
  .btn { width: 100%; }
  .forge { width: 100%; margin-top: 10px; justify-content: space-between; color: var(--gold); font-weight: 600; font-size: 13px; }
</style>
