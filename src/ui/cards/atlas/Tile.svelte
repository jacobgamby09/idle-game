<script lang="ts">
  import { CARD_RARITIES, type CardId } from '../../../core/index';
  import { CARD_ART } from '../../art/cards';
  import { game } from '../../game.svelte';
  import Icon from '../../Icon.svelte';
  import { CARD_COLOR } from '../../labels';
  import { cardInfo } from './cards';

  let { id, inspect, onup, tag = '' }: {
    id: CardId; inspect: (id: CardId) => void; onup: (id: CardId) => void; tag?: string;
  } = $props();
  const c = $derived(cardInfo(game,id));
</script>

<div class="tile" class:lost={!c.level} style:--rc={CARD_COLOR[c.rarity]}>
  {#if tag}<span class="tag" class:fresh={tag === 'New'}>{tag}</span>{/if}
  <button type="button" class="art" onclick={() => inspect(id)}
    aria-label="{c.name}, {CARD_RARITIES[c.rarity]}, {c.level ? 'level ' + c.level : 'not found'}{c.inDeck ? ', in deck' : ''}. View details">
    <img alt="" src={CARD_ART[id]} />
    {#if c.inDeck}<span class="active"><Icon name="ability" size={12}/></span>{/if}
    {#if c.level}<small>Lv {c.level}</small>{:else}<span class="lock"><Icon name="lock" size={17}/></span>{/if}
    <span class="name">{c.name}</span>
    <i class="gem"></i>
  </button>
  {#if c.ready}
    <button type="button" class="up" aria-label="Upgrade {c.name} to level {c.level + 1}" onclick={() => onup(id)}>
      <svg viewBox="0 0 16 16" width="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 9l6-6 6 6m-12 5 6-6 6 6"/></svg>
      Upgrade
    </button>
  {:else}
    <div class="foot">
      {#if !c.level}<span style:color={CARD_COLOR[c.rarity]}>{CARD_RARITIES[c.rarity]}</span>
      {:else if c.maxed}<b class="cs-strong">Max level</b>
      {:else}
        <span class="cs-meter" style:--fill="var(--rc)"><i style:width={100 * c.copies / c.need + '%'}></i></span>
        <span>{c.copies}/{c.need}</span>
      {/if}
    </div>
  {/if}
</div>

<style>
  .tile { display: grid; align-content: start; gap: 5px; min-width: 0; }
  .art { position: relative; display: block; width: 100%; aspect-ratio: .79; background: #10172b; border: 1px solid var(--rc); box-shadow: inset 0 0 0 2px #12172d,0 1px 5px #03071c; border-radius: 7px; color: var(--ink); }
  .art::after { position: absolute; content: ''; inset: 3px; border: 1px solid color-mix(in srgb,var(--rc) 55%,transparent); pointer-events: none; border-radius: 4px; background: linear-gradient(148deg,#fff1,transparent 32%),linear-gradient(transparent 62%,#091024b3 70%,#091024 80%); }
  .art img { position: absolute; inset: 3px; width: calc(100% - 6px); object-fit: cover; border-radius: 4px; }
  .name { position: absolute; z-index: 1; left: 5px; right: 5px; bottom: 5px; display: grid; place-items: center; min-height: 23%; padding: 0 2px; font-size: clamp(11px,3.15cqw,14px); line-height: 1.12; text-wrap: balance; text-shadow: 0 1px 2px #02061b; }
  .gem { position: absolute; z-index: 2; bottom: -3px; left: calc(50% - 3px); height: 7px; width: 7px; transform: rotate(45deg); background: var(--rc); border: 1px solid #0b1429; box-shadow: 0 0 6px color-mix(in srgb,var(--rc) 55%,transparent); }
  small,.active,.lock { position: absolute; top: 3px; left: 3px; border-radius: 4px 0 6px 0; z-index: 2; background: #0c142aea; padding: 3px 5px; font: 800 11px/1.2 var(--f-ui); color: var(--rc); }
  .active { left: auto; right: 3px; color: #0d2530; background: var(--teal); display: grid; place-items: center; border-radius: 0 4px 0 6px; }
  .lock { top: 40%; left: 50%; transform: translate(-50%,-50%); color: var(--light); background: transparent; }
  .lost img { opacity: .25; filter: grayscale(1); }
  .lost .name { color: #b7c4e0; }
  .lost .art { border-style: dashed; }
  .tag { text-transform: uppercase; text-align: center; font: 800 11px var(--f-ui); letter-spacing: 1px; color: var(--light); min-height: 19px; }
  .tag.fresh { color: var(--gold); }
  .foot,.up { min-height: 44px; display: flex; justify-content: center; align-items: center; gap: 7px; font: 700 12px var(--f-ui); color: var(--light); }
  .foot { padding-inline: 5px; }
  .cs-meter { flex: 1; }
  .up { gap: 3px; border-radius: 6px; box-shadow: inset 0 0 0 1px #70ebca72; color: #96fbe0; background: linear-gradient(#1b4147,#17313e); }
  @container (max-width: 350px) { .name { font-size: 10.5px; } .up,.foot { font-size: 11px; } }
</style>
