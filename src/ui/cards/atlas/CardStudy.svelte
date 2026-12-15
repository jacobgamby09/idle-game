<script lang="ts">
  import './study.css';
  import { tick } from 'svelte';
  import { CARD_LIST, cardsOwned, cardsReady, deck, deckSlots, packsStored, type CardId } from '../../../core/index';
  import { game, ui } from '../../game.svelte';
  import Icon from '../../Icon.svelte';
  import Packs from './Packs.svelte';
  import Library from './Library.svelte';
  import Detail from './Detail.svelte';

  const layouts = ['Vault', 'Ledger'] as const;
  type Layout = typeof layouts[number];
  const tabs = [['packs','Packs'],['deck','Deck'],['collection','Collection']] as const;
  let layout = $state<Layout>(new URLSearchParams(location.search).get('cards') === 'ledger' ? 'Ledger' : 'Vault');
  const vault = $derived(layout === 'Vault');
  const stock = $derived(packsStored(game));
  const upgrades = $derived(cardsReady(game).length);
  let top: HTMLElement;
  let swap = $state(false);

  async function change(tab: typeof ui.cards.tab, next: Layout = layout) {
    if (next !== layout && location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.set('cards', next.toLowerCase());
      history.replaceState(null, '', url);
    }
    layout = next;
    ui.cards.tab = tab;
    await tick();
    top.scrollIntoView({ block: 'start' });
  }
  function inspect(id: CardId, replacing = false) {
    swap = replacing;
    ui.card = id;
  }
</script>

<div class="cards-study">
  <header class="cs-pad" bind:this={top}>
    <h1>Cards</h1>
    <div role="group" aria-label="Cards layout" class="cs-tabs study">
      {#each layouts as name}
        <button type="button" aria-pressed={name === layout} onclick={() => change(ui.cards.tab, name)}>{name}</button>
      {/each}
    </div>
    <button class="reset" type="button" aria-label="Reset cards preview" title="Reset preview" onclick={() => location.reload()}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="19" aria-hidden="true">
        <path d="M4.6 9A8 8 0 1 1 5 16M4 3v6h6"/>
      </svg>
    </button>
  </header>
  <div class="nav cs-pad" role="group" aria-label="Cards">
    {#each tabs as [id,name]}
      {@const n = id === 'packs' ? stock : id === 'collection' ? upgrades : 0}
      <button type="button" aria-pressed={id === ui.cards.tab} onclick={() => change(id)}>
        {name}
        {#if n}<b aria-label="{n} {id === 'packs' ? 'unopened' : 'ready to upgrade'}">{n}</b>{/if}
      </button>
    {/each}
  </div>
  <div class="summary cs-pad cs-split">
    {#if ui.cards.tab === 'packs'}
      <span><strong>{stock}</strong> unopened <i></i> {game.cards.found} found</span>
    {:else if ui.cards.tab === 'deck'}
      <span><strong>{deck(game).length}/{deckSlots(game)}</strong> equipped</span>
    {:else}
      <span><strong>{cardsOwned(game)}/{CARD_LIST.length}</strong> collected</span>
    {/if}
    <button type="button" onclick={() => ui.cardBonuses = true}><i class="north-star"></i> Bonuses <Icon name="chevron" size={14}/></button>
  </div>

  {#if ui.cards.tab === 'packs'}
    <Packs {vault} {inspect}/>
  {:else}
    <Library {vault} {inspect} onpacks={() => change('packs')} />
  {/if}
</div>

{#if ui.card}
  {#key ui.card}<Detail id={ui.card} {swap} />{/key}
{/if}

<style>
  .cards-study { min-height: 100%; background: linear-gradient(#101933,#0b1227 52%,var(--bg)); padding-bottom: 16px; container-type: inline-size; }
  header { display: flex; align-items: center; min-height: 60px; padding-right: calc(var(--gutter-r) - 10px) !important; }
  h1 { font-size: 33px; }
  .study { margin-left: auto; gap: 1px; padding: 2px; border-color: #53618485; }
  .study button { min-width: clamp(62px,19cqw,76px); min-height: 34px; font-size: 13px; }
  .reset { color: var(--muted); width: 43px; }
  .nav { display: grid; grid-template-columns: 1fr 1fr 1.15fr; box-shadow: inset 0 -1px var(--rule); }
  .nav button { position: relative; color: var(--muted); font-size: clamp(13px,3.8cqw,15px); }
  .nav button[aria-pressed=true] { color: var(--gold); background: linear-gradient(transparent,#fbd2800c); }
  .nav button[aria-pressed=true]::after { position: absolute; content: ''; height: 2px; background: var(--gold); box-shadow: 0 0 9px #ffcf7838; bottom: 0; width: 100%; }
  .nav b { display: inline-grid; place-items: center; height: 18px; min-width: 18px; padding: 0 4px; background: #294644; border: 1px solid #568379; border-radius: 5px; font: 800 11px var(--f-ui); color: var(--teal); }
  .summary { font-size: 13px; color: var(--muted); }
  .summary span { display: flex; align-items: baseline; gap: 5px; }
  .summary span i { display: inline-block; height: 3px; width: 3px; background: var(--muted); border-radius: 50%; align-self: center; margin-inline: 2px; }
  .summary strong { font-size: 15px; color: var(--ink); }
  .summary button { color: var(--gold); gap: 4px; }
  @media (max-height: 720px) { header { min-height: 52px; } }
</style>
