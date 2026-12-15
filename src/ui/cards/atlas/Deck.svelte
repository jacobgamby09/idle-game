<script lang="ts">
  import {
    CARDS, cardBreakdown, cardDef, cardLevel, deck, deckLocked, deckSlots, fxList, setDeckPreset, type CardId,
  } from '../../../core/index';
  import { CARD_ART } from '../../art/cards';
  import { hdBgUrl } from '../../art/hd';
  import { game, save, ui } from '../../game.svelte';
  import Icon from '../../Icon.svelte';
  import { CARD_COLOR, cardStatText } from '../../labels';

  let { vault, inspect }: { vault: boolean; inspect: (id: CardId) => void } = $props();
  const slots = $derived(deckSlots(game));
  const equipped = $derived(deck(game));
  const size = CARDS.deck.base + CARDS.deck.bosses.length;
  const totals = $derived(fxList(cardBreakdown(game).active));
  const locked = $derived(deckLocked(game));
  let expanded = $state(false);
  let picking = $state(false);
</script>

<section class:vault style:--back={'url("' + hdBgUrl('twilight-wide') + '")'}>
  <div class="cs-tabs" role="group" aria-label="Saved decks">
    {#each game.cards.presets as _, i}
      <button type="button" aria-pressed={game.cards.preset === i} disabled={locked}
        onclick={() => { if (setDeckPreset(game, i)) save(); picking = false; }}>Deck {i+1}</button>
    {/each}
  </div>
  <div class="slots" role="group" aria-label="Equipped cards">
    {#each Array(size) as _, i}
      {@const id = game.cards.presets[game.cards.preset]![i]}
      {@const delta = i - (size - 1) / 2}
      <div class="slot" style:--arc={delta * 5 + 'deg'} style:--dy={delta * delta * 2.5 + 'px'}>
        {#if i >= slots}
          <div class="blank closed"><Icon name="lock" size={14}/><span>Deck Slot {i + 1}</span></div>
        {:else if id && equipped.includes(id)}
          {@const d = cardDef(id)}
          <button type="button" class="full" style:--rc={CARD_COLOR[d.rarity]} aria-label="Inspect equipped {d.name}" onclick={() => inspect(id)}>
            <img src={CARD_ART[id]} alt="" />
            <small>Lv {cardLevel(game,id)}</small>
          </button>
        {:else}
          <button type="button" class="blank" disabled={locked} aria-label="How to fill slot {i + 1}" onclick={() => picking = !picking}><Icon name="plus" size={19}/></button>
        {/if}
      </div>
    {/each}
  </div>
  {#if locked}
    <p class="cs-text">Deck locked until the boss fight ends.</p>
  {:else if picking || !equipped.length}
    <p class="cs-text">Select a card below, then choose Equip.</p>
  {/if}
  {#if totals.length}
    <button type="button" class="effects" aria-expanded={expanded} onclick={() => expanded = !expanded}>
      <Icon name="ability" size={15}/>
      <span>{totals.slice(0,expanded ? totals.length : 2).map(f => cardStatText(f.stat,f.value)).join(' · ')}</span>
      {#if !expanded && totals.length > 2}<b>+{totals.length-2} more</b>{/if}
      <i class:expanded><Icon name="chevron" size={15}/></i>
    </button>
    {#if expanded}
      <button type="button" class="all" onclick={() => ui.cardBonuses = true}>All card bonuses <Icon name="arrow" size={15}/></button>
    {/if}
  {/if}
</section>

<style>
  section { padding: 0 var(--gutter-r) 0 var(--gutter-l); }
  .slots { display: grid; grid-auto-columns: minmax(0,1fr); grid-auto-flow: column; gap: 7px; padding-block: 10px 0; }
  .slot { position: relative; }
  .vault .slots { position: relative; isolation: isolate; padding: 17px 7px 21px; gap: 5px; }
  .vault .slots::before { content: ''; position: absolute; z-index: -1; inset: 0 calc(-1 * var(--gutter-r)) 0 calc(-1 * var(--gutter-l)); background: linear-gradient(#0e162f,transparent 35%,#0b122791 77%,#0b1227),var(--back) center 38% / cover; }
  .vault .slot { transform: translateY(var(--dy)) rotate(var(--arc)); }
  .full,.blank { width: 100%; aspect-ratio: .95; position: relative; border-radius: 6px; }
  .vault .full,.vault .blank { aspect-ratio: .74; }
  .full { border: 1px solid var(--rc); box-shadow: inset 0 0 0 2px #11192d,0 2px 6px #050818; overflow: hidden; background: #0a1021; }
  .full img { position: absolute; inset: 2px; width: calc(100% - 4px); height: calc(100% - 4px); object-fit: cover; border-radius: 4px; }
  .vault .full img { height: auto; }
  .full small { position: absolute; bottom: 1px; left: 1px; right: 1px; padding: 2px 0; background: #0b1429e6; text-align: center; font-size: 11px; color: var(--rc); }
  .blank { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; color: var(--light); background: #121b33c9; border: 1px dashed #8290ad; }
  .closed { color: #b7c4e0; font-size: 10px; text-align: center; line-height: 1.1; padding-inline: 5px; border-style: solid; border-color: var(--rule); }
  .effects,.all { width: 100%; font-size: 12px; color: var(--gold); }
  .effects { text-align: left; }
  .effects span { flex: 1; color: var(--teal); line-height: 1.6; }
  .effects i { display: flex; transform: rotate(90deg); }
  i.expanded { transform: rotate(-90deg); }
  .all { border-top: 1px solid var(--rule); }
</style>
