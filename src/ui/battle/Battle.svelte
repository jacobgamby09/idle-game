<script lang="ts">
  import { ATLAS, CARDS } from '../../core/index';
  import horizon from '../art/assets/backgrounds/horizon.webp';
  import BountyStrip from '../bounty/BountyStrip.svelte';
  import { game, go, ui } from '../game.svelte';
  import { preferences } from '../preferences.svelte';
  import Icon from '../Icon.svelte';
  import HeroCard from './HeroCard.svelte';
  import Party from './Party.svelte';
  import TrackedGoal from './TrackedGoal.svelte';

  let { merges, packs, cardsOpen, cardsUp }: {
    merges: number; packs: number; cardsOpen: boolean; cardsUp: number;
  } = $props();

  const count = $derived(game.heroes.length);
  const roster = $derived(count > 2 || (count === 2 && preferences.compactPair));
  function cards() {
    if (cardsOpen) {
      ui.cards.tab = packs ? 'packs' : cardsUp ? 'collection' : 'deck';
      if (ui.cards.tab === 'collection') ui.cards.set = 'all';
      go('cards');
    } else {
      go('atlas');
      ui.atlasNode = 'cards';
    }
  }
</script>

<div class="overview" class:multi={count > 1} style:--horizon={`url(${horizon})`}>
  <BountyStrip screen="battle" />
  {#if roster}
    <Party />
  {:else}
    {#each game.heroes as h, i (h.id)}
      <HeroCard index={i} condensed={count > 1} />
    {/each}
  {/if}
  {#if ATLAS.on}
    <TrackedGoal compact={count > 1} />
    <div class="shortcuts">
      <button type="button" onclick={() => go('gear')}>
        <Icon name="sword" size={34} />
        <span>Gear<small class:ready={merges > 0}>{merges ? `${merges} merge${merges === 1 ? '' : 's'} ready` : 'Equipment'}</small></span>
        <Icon name="chevron" size={15} />
      </button>
      {#if CARDS.on}
        <button type="button" onclick={cards}>
          <Icon name="cards" size={34} />
          <span>Cards<small class:ready={packs + cardsUp > 0}>{!cardsOpen ? 'Find on Atlas' : packs ? `${packs} pack${packs === 1 ? '' : 's'} ready` : cardsUp ? `${cardsUp} to upgrade` : 'View deck'}</small></span>
          <Icon name={cardsOpen ? 'chevron' : 'lock'} size={15} />
        </button>
      {/if}
    </div>
  {/if}
</div>

<style>
  .overview { container-type: inline-size; display: flex; flex-direction: column; min-height: 100%; }
  .overview::after { content: ''; flex: 1 1 0; background: var(--horizon) center bottom / 100% auto no-repeat; mask-image: linear-gradient(transparent, #000 65%); pointer-events: none; }
  @media (min-height: 790px) {
    .overview:not(.multi) { --solo-height: clamp(254px, min(34dvh, 71cqw), 292px); --goal-inset: 16px; }
    .overview:not(.multi) .shortcuts { margin-top: 18px; }
  }
  .shortcuts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); margin: 14px var(--gutter-r) 16px var(--gutter-l); gap: 10px; }
  .shortcuts button { display: flex; align-items: center; text-align: left; min-height: 59px; background: linear-gradient(110deg,#1c2945,#121a33); padding: 6px 10px; gap: 9px; border-radius: 6px; border: 0; border-bottom: 1px solid var(--edge); color: var(--muted); cursor: pointer; }
  button span { display: grid; flex: 1; gap: 2px; font: 700 14px/1.25 var(--f-ui); color: var(--ink); }
  small { font-size: 12px; font-weight: 500; color: var(--muted); }
  .ready { color: var(--teal); }
  @media (max-width: 365px) {
    .shortcuts { gap: 7px; }
    .shortcuts button { gap: 5px; padding: 6px; }
    .shortcuts :global(img) { width: 28px; }
    .shortcuts :global(svg) { width: 12px; }
    small { font-size: 11px; }
  }
</style>
