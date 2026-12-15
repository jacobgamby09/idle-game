<script lang="ts">
  import './study.css';
  import { tick } from 'svelte';
  import type { ZdId } from '../../core/index';
  import { game, ui } from '../game.svelte';
  import { hdHeroUrl } from '../art/hd';
  import { activity } from './dungeons';
  import Portal from './Portal.svelte';
  import Briefing from './Briefing.svelte';
  import Hunt from './Hunt.svelte';

  const options = ['Portal','Hunt'] as const;
  type Layout = typeof options[number];
  let layout = $state<Layout>(new URLSearchParams(location.search).get('dungeons') === 'hunt' ? 'Hunt' : 'Portal');
  let top: HTMLElement;
  function select(id: ZdId) { ui.dungeon = id; }
  async function change(to: Layout) {
    layout = to;
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.set('dungeons',to.toLowerCase());
      history.replaceState(null,'',url);
    }
    await tick();
    top.scrollIntoView({block:'start'});
  }
</script>

<div class="dg-study" bind:this={top}>
  <header class="dg-in dg-split">
    <h1>Dungeons</h1>
    <div role="group" aria-label="Dungeon layout">
      {#each options as name}
        <button type="button" aria-pressed={name === layout} onclick={() => change(name)}>{name}</button>
      {/each}
    </div>
    <button class="reset" type="button" aria-label="Reset dungeon preview" title="Reset preview" onclick={() => location.reload()}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="19" aria-hidden="true">
        <path d="M4.6 9A8 8 0 1 1 5 16M4 3v6h6"/>
      </svg>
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
  {#if layout === 'Portal'}
    <Portal {select}/>
    <Briefing/>
  {:else}
    <Hunt {select}/>
  {/if}
</div>

<style>
  .dg-study { min-height: 100%; padding-bottom: 12px; background: linear-gradient(#101933,var(--base) 40%,var(--bg)); }
  header { min-height: 60px; padding-right: calc(var(--gutter-r) - 10px); gap: 2px; }
  h1 { font-size: clamp(26px,8.2cqw,35px); }
  header div { margin-left: auto; display: flex; padding: 2px; border: 1px solid var(--rule); border-radius: 8px; background: #080f21; }
  header div button { min-width: clamp(54px,16.3cqw,72px); min-height: 36px; border-radius: 5px; font-size: 13px; color: var(--muted); }
  header div [aria-pressed=true] { color: var(--gold); background: linear-gradient(#393751,#262b44); box-shadow: inset 0 0 0 1px var(--rim); }
  .reset { color: var(--muted); width: 42px; }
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
