<script lang="ts">
  import {
    CARD_RARITIES, cardDef, cardLevel, cardsOwned, cardsReady, deck, deckLocked, deckSlots, equipCard, type CardId,
  } from '../../../core/index';
  import { CARD_ART } from '../../art/cards';
  import { game, save, ui } from '../../game.svelte';
  import Icon from '../../Icon.svelte';
  import { CARD_COLOR, cardStatName, cardStatText, cardStatValue } from '../../labels';
  import { toast } from '../../toasts.svelte';
  import { toggleDeck, upgrade } from '../open';
  import { allSets, availableCards, cardInfo, gate, short, type Progress } from './cards';
  import Deck from './Deck.svelte';
  import Modal from './Modal.svelte';
  import Tile from './Tile.svelte';

  let { inspect, onpacks }: {
    inspect: (id: CardId, swapping?: boolean) => void; onpacks: () => void;
  } = $props();
  const editing = $derived(ui.cards.tab === 'deck');
  const sets = $derived(allSets(game));
  const active = $derived(deck(game));
  const ready = $derived(cardsReady(game));
  const locked = $derived(deckLocked(game));
  const selected = $derived(ui.cards.set);
  let choosing = $state<number | null>(null);
  function fill(id: CardId) {
    if (choosing === null || game.cards.presets[game.cards.preset]![choosing]) return;
    if (equipCard(game, id, choosing)) {
      save();
      choosing = null;
    }
  }
  let start: HTMLElement;
  function filter(set: typeof ui.cards.set) {
    ui.cards.set = set;
    start.scrollIntoView({ block: 'nearest' });
  }
  let filterReady = $state(false);
  const readyOnly = $derived(!editing && filterReady);
  const upgrades = $derived(ready.filter(id => selected === 'all' || cardDef(id).set === selected));
  let equippedOnly = $state(false);
  const inDeckOnly = $derived(editing && equippedOnly);
  function up(id: CardId) {
    const c = cardInfo(game,id);
    if (upgrade(id)) {
      const bonus = c.milestone ? ' · ' + short(c.set) + ' set ' + c.milestone : '';
      toast('<b>' + c.name + '</b> · Lv ' + (c.level + 1) + bonus);
    }
  }
  function toggle(id: CardId) {
    if (toggleDeck(id) === 'full') inspect(id,true);
  }
  const groups = $derived(sets
    .filter(s => selected === 'all' || selected === s.id)
    .map(s => ({
      ...s,
      visible: editing ? s.items.filter(({id}) => inDeckOnly ? active.includes(id) : cardLevel(game,id) > 0) : s.items,
    }))
    .filter(s => selected !== 'all' || s.visible.length));
</script>

{#snippet milestone(s: Progress)}
  <div class="milestones">
    {#each s.steps as step}
      <div class:done={step.done} class:target={step.current}>
        <span>{step.lv === 1 ? 'Own all' : 'All Lv ' + step.lv} <strong>{step.done ? '✓' : step.got + '/' + s.count}</strong></span>
        <b>{cardStatValue(s.bonus.stat,step.value)}</b>
        <span class="cs-meter"><i style:width={step.got / s.count * 100 + '%'}></i></span>
      </div>
    {/each}
  </div>
{/snippet}

{#snippet portrait(c: ReturnType<typeof cardInfo>)}
  <span class="mini">
    <img class="cs-portrait" src={CARD_ART[c.id]} alt="" />
    {#if c.inDeck}<i><Icon name="ability" size={12}/></i>{/if}
  </span>
  <span class="meta">
    <strong>{c.name} <small>Lv {c.level}</small></strong>
    <span class:equipped={c.inDeck}>{c.effects.active.map(f => cardStatText(f.stat,f.value)).join(' · ')}</span>
  </span>
{/snippet}

{#snippet line(id: CardId)}
  {@const c = cardInfo(game,id)}
  {@const action = c.inDeck ? 'Remove' : active.length >= deckSlots(game) ? 'Swap' : 'Equip'}
  <div class="listing" style:--rc={CARD_COLOR[c.rarity]}>
    <button class="read" type="button" aria-label="{c.name}, {CARD_RARITIES[c.rarity]}, level {c.level}. View details" onclick={() => inspect(id)}>
      {@render portrait(c)}
    </button>
    <button type="button" class="use" class:on={c.inDeck} disabled={locked} aria-label="{action} {c.name}" onclick={() => toggle(id)}>
      {action}
    </button>
  </div>
{/snippet}

{#if editing}
  <Deck {inspect} onfill={slot => choosing = slot} />
  {#if choosing !== null}
    <Modal label="Choose a card for slot {choosing + 1}" close={() => choosing = null}>
      <div class="picker cs-pad">
        <header>
          <div class="cs-label">Deck {game.cards.preset + 1} · Slot {choosing + 1}</div>
          <h2>Choose a card</h2>
        </header>
        {#if locked}<p class="cs-text">Deck locked until the boss fight ends.</p>{/if}
        {#each availableCards(game) as d (d.id)}
          {@const c = cardInfo(game,d.id)}
          <button type="button" class="choice listing" style:--rc={CARD_COLOR[c.rarity]} disabled={locked}
            aria-label="Equip {c.name} in slot {choosing + 1}" onclick={() => fill(d.id)}>
            {@render portrait(c)}
            <span class="equip">Equip <Icon name="plus" size={14}/></span>
          </button>
        {:else}
          <p class="cs-text">{active.length ? 'Every card you own is in this deck.' : 'Open your first pack to start your deck.'}</p>
          <button type="button" class="cs-secondary no-cards" onclick={onpacks}>View packs <Icon name="arrow" size={16}/></button>
        {/each}
      </div>
    </Modal>
  {/if}
{/if}
<div bind:this={start}></div>
<div class="filters cs-pad">
  <div role="group" aria-label="Show set" class="cs-tabs">
    <button type="button" aria-pressed={selected === 'all'} onclick={() => filter('all')}>All</button>
    {#each sets as set}
      <button type="button" aria-pressed={selected === set.id} onclick={() => filter(set.id)}>
        {short(set.id)}
        {#if set.ready}<i aria-label="{set.ready} ready to upgrade"></i>{/if}
      </button>
    {/each}
  </div>
</div>

{#if editing && !cardsOwned(game)}
  <div class="cs-pad"><button type="button" class="cs-secondary no-cards" onclick={onpacks}>Open your first pack <Icon name="arrow" size={16}/></button></div>
{:else}
  <div class="cs-pad">
    <div class="cs-split index">
      <span>{editing ? 'In-deck effects' : readyOnly ? 'Ready to upgrade · ' + upgrades.length : 'Card sets'}</span>
      {#if editing}
        <button type="button" aria-pressed={inDeckOnly} onclick={() => equippedOnly = !equippedOnly}>
          {inDeckOnly ? 'Show all cards' : 'Equipped only'}
        </button>
      {:else}
        <button type="button" aria-pressed={readyOnly} onclick={() => filterReady = !filterReady}>
          {readyOnly ? 'Show all cards' : 'Upgrades only · ' + upgrades.length}
        </button>
      {/if}
    </div>
    {#if readyOnly}
      <div class="grid ready">
        {#each upgrades as id (id)}
          <Tile {id} {inspect} onup={up} tag={short(cardDef(id).set)}/>
        {:else}
          <p class="cs-text">{selected === 'all' ? 'No upgrades ready.' : 'No upgrades ready in this set.'}</p>
        {/each}
      </div>
    {:else}
      {#each groups as s (s.id)}
        {@const lockedAt = gate(game,s.id)}
        <section>
          {#if lockedAt}
            <div class="cs-split gate"><b>{s.name}</b> <span class="cs-row"><Icon name="lock" size={14}/>{lockedAt}</span></div>
          {:else}
            <div class="title">
              <div class="cs-split">
                <h2>{s.name} <small>{s.owned}/{s.count}</small></h2>
                {#if !editing}
                  <strong class:earned={s.tier > 0}>{s.tier ? cardStatText(s.bonus.stat,s.active) : cardStatName(s.bonus.stat)}</strong>
                {/if}
              </div>
              {#if !editing}{@render milestone(s)}{/if}
            </div>
            <div class:grid={!editing}>
              {#each s.visible as d (d.id)}
                {#if !editing}
                  <Tile id={d.id} {inspect} onup={up}/>
                {:else}
                  {@render line(d.id)}
                {/if}
              {:else}
                <p class="cs-text">{inDeckOnly ? 'No equipped cards in this set.' : 'No cards owned in this set yet.'}</p>
              {/each}
            </div>
          {/if}
        </section>
      {:else}
        <p class="cs-text">No equipped cards.</p>
      {/each}
    {/if}
  </div>
{/if}

<style>
  .picker { padding-bottom: calc(16px + var(--safe-b)); }
  .picker header { padding: 18px 34px 14px 0; }
  .picker h2 { margin-top: 6px; }
  .choice { width: 100%; text-align: left; }
  .choice:disabled { opacity: .6; }
  .choice .meta { flex: 1; padding-inline: 5px; }
  .equip { display: flex; align-items: center; gap: 5px; font-size: 13px; color: var(--gold); }
  .ready { padding-top: 10px; }
  .filters { position: sticky; z-index: 4; top: 0; padding-block: 4px; background: #0e162d; }
  .filters button { position: relative; }
  .filters button i { position: absolute; top: 3px; right: 3px; background: var(--teal); box-shadow: 0 0 5px #7debcc80; border-radius: 50%; width: 5px; height: 5px; }
  .cs-tabs { grid-template-columns: .64fr repeat(4,1fr); gap: 1px; }
  .index { color: var(--muted); font-size: 13px; }
  .index button { color: var(--teal); font-size: 12px; }
  .no-cards { margin-top: 20px; width: 100%; }
  section + section { margin-top: 16px; }
  .title { padding: 10px 0 12px; }
  .title h2 { display: flex; gap: 7px; align-items: baseline; font-size: clamp(20px,5.9cqw,26px); letter-spacing: -.3px; }
  .title small { font: 650 12px var(--f-ui); color: var(--muted); letter-spacing: 0; }
  .title strong { font: 600 clamp(11px,3.2cqw,13px) var(--f-ui); color: var(--muted); text-align: right; }
  .title strong.earned { color: var(--teal); }

  .milestones { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 9px; margin-top: 11px; }
  .milestones > div { color: var(--muted); }
  .milestones span:first-child { display: flex; align-items: baseline; gap: 4px; font-size: 11px; }
  .milestones .done { color: var(--teal); }
  .milestones .target { color: var(--gold); }
  .target .cs-meter { --fill: var(--gold); }
  .milestones b { display: block; font-size: 15px; line-height: 1.4; margin-block: 1px 3px; }
  .milestones strong { color: inherit; margin-left: auto; font-size: 11px; }
  .grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 9px; }
  .grid p { grid-column: 1/-1; }
  .gate { padding: 15px 9px; border: 1px dashed var(--rule); border-radius: 7px; font-size: 13px; color: var(--muted); }
  .listing { display: flex; align-items: center; gap: 5px; padding-block: 6px; border-bottom: 1px solid var(--edge); }
  .read { flex: 1; text-align: left; gap: 11px; justify-content: flex-start; }
  .mini { display: grid; position: relative; }
  .mini img { width: clamp(43px,13cqw,54px); aspect-ratio: 1; }
  .mini i { position: absolute; right: -3px; bottom: -2px; padding: 2px; border: 1px solid #0a162b; border-radius: 4px; display: flex; background: var(--teal); color: var(--bg); }
  .meta strong { font-size: clamp(13px,3.7cqw,15px); }
  .meta small { display: inline-block; font-weight: 700; font-size: 11px; color: var(--rc); }
  .meta span { display: block; font-size: 12px; font-weight: 500; color: #b6c4df; }
  .meta .equipped { color: var(--teal); }
  .use { width: clamp(70px,21cqw,86px); font-size: 12px; background: var(--field); border-radius: 6px; border: 1px solid var(--rule); }
  .use.on { border-color: #7deacc70; color: var(--teal); background: linear-gradient(#1b4147,#17313e); }
  .use:disabled { opacity: .6; }
  @container (max-width: 355px) {
    .cs-tabs button { font-size: 10.5px; }
    .milestones { gap: 6px; }
    .milestones span:first-child { font-size: 10.5px; }
    .title h2 { font-size: 19px; }
    .title strong { max-width: 115px; }
  }
</style>
