<script lang="ts">
  import './dungeons/dungeons.css';
  import { tick } from 'svelte';
  import type { ZdId } from '../core/index';
  import { game, go, ui } from './game.svelte';
  import { hdHeroUrl } from './art/hd';
  import Icon from './Icon.svelte';
  import { activity } from './dungeons/dungeons';
  import Portal from './dungeons/Portal.svelte';
  import Briefing from './dungeons/Briefing.svelte';
  import Hunt from './dungeons/Hunt.svelte';

  let panel: HTMLElement;
  let heading: HTMLHeadingElement;
  let back: HTMLButtonElement;

  async function select(id: ZdId) {
    const fromList = !ui.dungeon;
    ui.dungeon = id;
    await tick();
    if (fromList) back?.focus({ preventScroll: true });
  }
  async function overview() {
    const id = ui.dungeon;
    ui.dungeon = null;
    await tick();
    // Det sidste fund kan have fjernet indgangen fra Missing only.
    const target = panel.querySelector<HTMLButtonElement>(`[data-dungeon="${id}"]`) ?? heading;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'nearest' });
  }
</script>

<div class="dg-screen" bind:this={panel}>
  <header class="dg-in dg-split">
    <h1 tabindex="-1" bind:this={heading}>
      {#if ui.dungeon}
        <button type="button" class="back" aria-label="Back to Dungeons" bind:this={back} onclick={overview}>
          <span><Icon name="chevron" size={21}/></span>Dungeons
        </button>
      {:else}
        Dungeons
      {/if}
    </h1>
    <button class="relics" type="button" onclick={() => go('relics')}>
      <Icon name="relic" size={19}/> Relics <Icon name="chevron" size={14}/>
    </button>
  </header>
  {#if game.heroes.length > 1}
    <div class="heroes dg-in" role="group" aria-label="Choose hero">
      {#each game.heroes as h,i (h.id)}
        <button type="button" aria-pressed={ui.hero === i} onclick={() => ui.hero = i}>
          <span class="hero-portrait"><img src={hdHeroUrl(i)} alt=""/></span>
          <span>{h.name} <small>Lv {h.level}</small><span class="activity">{activity(h)}</span></span>
        </button>
      {/each}
    </div>
  {/if}
  {#if ui.dungeon}
    <Portal id={ui.dungeon} {select}/>
    <Briefing id={ui.dungeon}/>
  {:else}
    <Hunt {select}/>
  {/if}
</div>

<style>
  .dg-screen { min-height: 100%; padding-bottom: 12px; background: linear-gradient(#101933,var(--base) 40%,var(--bg)); }
  header { min-height: 60px; }
  h1 { font-size: clamp(26px,8.2cqw,35px); }
  .back { font: inherit; letter-spacing: inherit; gap: 4px; margin-left: -5px; }
  .back span { display: flex; transform: rotate(180deg); color: var(--gold); }
  .relics { color: var(--gold); font-size: 13px; }
  .heroes { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 8px; padding-block: 0 10px; }
  .heroes button { gap: 12px; min-height: 54px; text-align: left; font-size: 15px; border: 1px solid var(--rule); border-radius: 7px; background: linear-gradient(125deg,#1d2c49,#151e36); }
  .heroes button[aria-pressed=true] { border-color: var(--rim); background: linear-gradient(130deg,#42384a,#20233c); color: var(--gold); }
  .heroes button[aria-pressed=false] .hero-portrait { box-shadow: 0 0 0 1.5px #7986a888; }
  .hero-portrait { width: 32px; height: 32px; }
  .hero-portrait img { width: 52px; left: -12px; }
  .heroes small,.activity { font-size: 11px; font-weight: 600; color: var(--muted); }
  .activity { display: block; margin-top: 2px; }
  .heroes [aria-pressed=true] .activity { color: var(--mist); }
  @container (max-width: 355px) { .heroes button { gap: 8px; font-size: 14px; } }
  @media (max-height: 720px) { header { min-height: 50px; } .heroes button { min-height: 47px; } .heroes { padding-bottom: 5px; } }
</style>
