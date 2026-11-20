<script lang="ts">
  import { BOSSES, bossDef, bossStatus, zoneDef } from '../../core/index';
  import BossBlock from '../BossBlock.svelte';
  import BountyStrip from '../bounty/BountyStrip.svelte';
  import { game, go } from '../game.svelte';
  import HeroCard from './HeroCard.svelte';

  /** Det næste mål: den første boss, der ikke er klaret og ikke er låst. */
  const goal = $derived(BOSSES.find(b => {
    const st = bossStatus(game, b.id);
    return st === 'requirements' || st === 'ready';
  }));
</script>

<div class="view-in">
  <BountyStrip screen="battle" />
  {#if goal}
    <section class="card goal">
      <div class="g-top">
        <small>Next {goal.kind === 'warden' ? 'warden' : 'boss'} · {zoneDef(bossDef(goal.id).zone).name}</small>
        <button type="button" class="link" onclick={() => go('zones')}>Zones</button>
      </div>
      <BossBlock bossId={goal.id} compact />
    </section>
  {:else}
    <section class="card dashed goal"><b>World 1 cleared.</b> More worlds are coming.</section>
  {/if}

  {#each game.heroes as h, i (h.id)}
    <HeroCard index={i} />
  {/each}
</div>

<style>
  .goal { padding: 12px; display: flex; flex-direction: column; gap: 8px; }
  .goal.dashed { font-size: 13px; }
  .g-top { display: flex; justify-content: space-between; align-items: baseline; }
  .g-top small { font: 600 10px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
  .link { background: none; border: 0; padding: 0; font: 600 11px var(--f-mono); color: var(--accent); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
</style>
