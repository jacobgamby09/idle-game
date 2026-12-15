<script lang="ts">
  import {
    CARD_RARITIES, cardDef, cardSetDef, deck, deckLocked, deckSlots, equipCard, fxValue, type CardId,
  } from '../../../core/index';
  import { CARD_ART } from '../../art/cards';
  import { hdBgUrl } from '../../art/hd';
  import { game, save, ui } from '../../game.svelte';
  import Icon from '../../Icon.svelte';
  import { CARD_COLOR, STAT_HINT, statTitle } from '../../labels';
  import { toggleDeck, upgrade } from '../open';
  import { amount, cardInfo, scene, short, trade } from './cards';
  import Modal from './Modal.svelte';

  let { id, swap = false }: { id: CardId; swap?: boolean } = $props();
  const c = $derived(cardInfo(game,id));
  const locked = $derived(deckLocked(game));
  const full = $derived(!c.inDeck && deck(game).length >= deckSlots(game));
  const next = $derived(c.level > 0 && !c.maxed);
  // svelte-ignore state_referenced_locally
  let replacing = $state(swap);
  let picked = $state(0);
  let receipt = $state('');
  const offer = $derived(trade(game,id,picked));
  const slots = $derived(game.cards.presets[game.cards.preset]!.slice(0,deckSlots(game)));
  const close = () => ui.card = null;
  const stats = $derived([...new Set([...c.passive, ...c.active].map(f => f.stat))]);
  function up() {
    const { level, milestone } = c;
    if (upgrade(id)) receipt = 'Lv ' + level + ' → ' + c.level + (milestone ? ' · Set bonus ' + milestone : '');
  }
  function toggle() {
    const result = toggleDeck(id);
    if (result === 'full') replacing = true;
    if (result === 'in' || result === 'out') close();
  }
  function accept() {
    if (offer && equipCard(game, id, picked)) { save(); close(); }
  }
</script>

<Modal label={c.name} {close}>
  <header class="cs-row cs-pad" style:--rc={CARD_COLOR[c.rarity]} style:--scene={'url("' + hdBgUrl(scene[c.set]) + '")'}>
    <img class="cs-portrait" src={CARD_ART[id]} alt="" />
    <div>
      <span>{CARD_RARITIES[c.rarity]} · {cardSetDef(c.set).name}</span>
      <h2>{c.name}</h2>
      <p>{!c.level ? 'Not found' : 'Lv ' + c.level + (c.inDeck ? ' · In Deck ' + (game.cards.preset + 1) : '')}</p>
    </div>
  </header>
  <div class="body cs-pad">
    {#if replacing && full && offer}
      <h3 class="cs-label">Replace a card in Deck {game.cards.preset + 1}</h3>
      <div class="choice" role="group" aria-label="Choose a card to replace">
        {#each slots as slot,i}
          {#if slot}
            <button type="button" aria-label="Replace {cardDef(slot).name}" aria-pressed={i === picked} onclick={() => picked = i}>
              <img src={CARD_ART[slot]} alt="" />
            </button>
          {/if}
        {/each}
      </div>
      <div class="compare">
        <div><small>OUT</small><b>{cardDef(offer.outgoing).name}</b>
          {#each offer.from as line}<span>{line}</span>{/each}
        </div>
        <div><small>IN</small><b>{c.name}</b>
          {#each offer.to as line}<span>{line}</span>{/each}
        </div>
      </div>
      <p class="cs-text">Both cards keep their passive effects.</p>
    {:else}
      {#if c.level}
        <div class="progress cs-row">
          {#if c.maxed}
            <strong>Max level</strong>
          {:else}
            <strong>Lv {c.level} → {c.level+1}</strong>
            <span class="cs-meter"><i style:width={Math.min(1,c.copies/c.need) * 100 + '%'}></i></span>
            <b class:ready={c.ready}>{c.copies}/{c.need} copies</b>
          {/if}
        </div>
      {:else}
        <p class="cs-text">Find this card in {short(c.set)} or Standard Packs.</p>
      {/if}
      {#each [c.passive, c.active] as effects, i}
        <div class="group">
          <div class="entry">
            <h3 class="cs-label">{i === 0 ? 'Passive' : 'In deck'}</h3>
            <small>{c.level ? 'Now' : 'Lv 1'}</small>
            {#if next}<small>Lv {c.level + 1}</small>{/if}
          </div>
          {#each effects as f}
            {@const now = fxValue(f,Math.max(c.level,1))}
            {@const after = fxValue(f,c.level+1)}
            <div class="entry">
              <span>{statTitle(f.stat)}</span><b>{amount(f.stat,now)}</b>
              {#if next}<b class:ready={now !== after}>{amount(f.stat,after)}</b>{/if}
            </div>
          {/each}
        </div>
      {/each}
      {#if c.milestone}
        <div class="reward"><i class="north-star"></i> {c.level ? 'Next level' : 'On discovery'} · {short(c.set)} set {c.milestone}</div>
      {/if}
      {#if receipt}<p role="status" class="reward">{receipt}</p>{/if}
      <details>
        <summary>What these stats do</summary>
        {#each stats as stat}<p><b>{statTitle(stat)}</b> · {STAT_HINT[stat]}</p>{/each}
      </details>
    {/if}
    {#if locked}<p class="cs-text">Deck locked until the boss fight ends.</p>{/if}
  </div>
  {#if c.level}
    <footer class="cs-row cs-pad">
      {#if replacing && full && offer}
        <button type="button" class="cs-secondary" onclick={() => replacing = false}>Back</button>
        <button type="button" class="cs-primary" disabled={locked} onclick={accept}><Icon name="swap" size={17}/> Confirm swap</button>
      {:else}
        <button type="button" class="cs-secondary" disabled={locked} onclick={toggle}>{c.inDeck ? 'Remove' : full ? 'Swap into deck' : 'Equip'}</button>
        {#if next}<button type="button" class="cs-primary" disabled={!c.ready} onclick={up}>Upgrade</button>{/if}
      {/if}
    </footer>
  {/if}
</Modal>

<style>
  header { gap: 14px; padding-block: 20px; background: linear-gradient(90deg,#0d193560,#121930e8 50%,#0a142a),var(--scene) center / cover; border-bottom: 1px solid var(--rule); }
  header img { width: clamp(70px,23cqw,100px); aspect-ratio: 1; box-shadow: 0 0 18px color-mix(in srgb,var(--rc) 32%,transparent); }
  header > div { padding-right: 28px; }
  header span { color: var(--rc); font-size: 12px; font-weight: 700; }
  h2 { font-size: clamp(23px,6.8cqw,31px); margin-block: 4px; }
  header p { color: var(--light); font-size: 13px; }
  .body { padding-block: 15px; }
  .progress { font-size: 13px; }
  .cs-meter { flex: 1; height: 6px; }
  .ready { color: var(--teal); }
  .group { padding-block: 12px; border-bottom: 1px solid var(--edge); }
  .entry { display: grid; grid-template-columns: minmax(0,1fr); grid-auto-flow: column; grid-auto-columns: minmax(62px,20%); align-items: center; gap: 6px; min-height: 27px; }
  .entry small,.entry b { text-align: right; }
  .entry small,.entry span { color: var(--light); }
  .reward { margin-top: 12px; font-size: 13px; color: var(--gold); font-weight: 700; }
  .reward i { margin-right: 5px; }
  details { margin-top: 7px; color: var(--muted); font-size: 13px; }
  details p { margin-bottom: 6px; }
  details b { color: var(--light); }
  summary { line-height: 44px; cursor: pointer; }
  footer { position: sticky; bottom: 0; background: #101932; padding-block: 12px calc(17px + var(--safe-b)); border-top: 1px solid var(--edge); }
  footer button { flex: 1; padding-inline: 5px !important; }
  .choice { display: flex; justify-content: center; gap: 8px; margin-block: 16px; }
  .choice button { width: min(18%,72px); border: 1px solid var(--rule); border-radius: 6px; padding: 2px; opacity: .63; }
  .choice button[aria-pressed=true] { border-color: var(--gold); box-shadow: 0 0 0 1px var(--gold); opacity: 1; }
  .choice img { width: 100%; border-radius: 4px; }
  .compare { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .compare div { padding: 11px 9px; border-radius: 7px; background: #0c152d; color: var(--enemy); }
  .compare div + div { color: var(--teal); }
  .compare small { font-size: 10px; font-weight: 800; letter-spacing: 1.4px; }
  .compare b { display: block; color: var(--ink); margin-block: 4px 8px; }
  .compare span { display: block; font-size: 12px; font-weight: 650; margin-top: 4px; }
</style>
