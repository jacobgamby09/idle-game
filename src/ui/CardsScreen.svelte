<script lang="ts">
  import './cards/atlas/cards.css';
  import { CARD_LIST, cardsOwned, cardsReady, deck, deckSlots, packsStored, type CardId } from '../core/index';
  import { game, ui } from './game.svelte';
  import Icon from './Icon.svelte';
  import Packs from './cards/atlas/Packs.svelte';
  import Library from './cards/atlas/Library.svelte';
  import Detail from './cards/atlas/Detail.svelte';

  const tabs = [['packs','Packs'],['deck','Deck'],['collection','Collection']] as const;
  const stock = $derived(packsStored(game));
  const upgrades = $derived(cardsReady(game).length);
  let swap = $state(false);

  function inspect(id: CardId, replacing = false) {
    swap = replacing;
    ui.card = id;
  }
</script>

<div class="cards-screen">
  <header class="cs-pad cs-split">
    <h1>Cards</h1>
    <div class="summary cs-row">
      {#if ui.cards.tab === 'packs'}
        <span><strong>{stock}</strong> unopened</span>
      {:else if ui.cards.tab === 'deck'}
        <span><strong>{deck(game).length}/{deckSlots(game)}</strong> equipped</span>
      {:else}
        <span><strong>{cardsOwned(game)}/{CARD_LIST.length}</strong> collected</span>
      {/if}
      <button type="button" onclick={() => ui.cardBonuses = true}><i class="north-star"></i> Bonuses <Icon name="chevron" size={14}/></button>
    </div>
  </header>
  <div class="nav cs-pad" role="group" aria-label="Cards">
    {#each tabs as [id,name]}
      {@const n = id === 'packs' ? stock : id === 'collection' ? upgrades : 0}
      <button type="button" aria-pressed={id === ui.cards.tab} onclick={() => ui.cards.tab = id}>
        {name}
        {#if n}<b aria-label="{n} {id === 'packs' ? 'unopened' : 'ready to upgrade'}">{n}</b>{/if}
      </button>
    {/each}
  </div>

  {#if ui.cards.tab === 'packs'}
    <Packs {inspect}/>
  {:else}
    <Library {inspect} onpacks={() => ui.cards.tab = 'packs'} />
  {/if}
</div>

{#if ui.card}
  {#key ui.card}<Detail id={ui.card} {swap} />{/key}
{/if}

<style>
  .cards-screen { min-height: 100%; background: linear-gradient(#101933,#0b1227 52%,var(--bg)); padding-bottom: 16px; container-type: inline-size; }
  header { min-height: 60px; }
  h1 { font-size: 33px; }
  .nav { display: grid; grid-template-columns: 1fr 1fr 1.15fr; box-shadow: inset 0 -1px var(--rule); }
  .nav button { position: relative; color: var(--muted); font-size: clamp(13px,3.8cqw,15px); }
  .nav button[aria-pressed=true] { color: var(--gold); background: linear-gradient(transparent,#fbd2800c); }
  .nav button[aria-pressed=true]::after { position: absolute; content: ''; height: 2px; background: var(--gold); box-shadow: 0 0 9px #ffcf7838; bottom: 0; width: 100%; }
  .nav b { display: inline-grid; place-items: center; height: 18px; min-width: 18px; padding: 0 4px; background: #294644; border: 1px solid #568379; border-radius: 5px; font: 800 11px var(--f-ui); color: var(--teal); }
  .summary { font-size: 13px; color: var(--muted); }
  .summary span { display: flex; align-items: baseline; gap: 5px; }
  .summary strong { font-size: 15px; color: var(--ink); }
  .summary button { color: var(--gold); gap: 4px; }
  @container (max-width: 355px) {
    h1 { font-size: 29px; }
    .summary, .summary button { font-size: 12px; }
    .summary strong { font-size: 13px; }
  }
  @media (max-height: 720px) { header { min-height: 52px; } }
</style>
