<script lang="ts" module>
  const query = new URLSearchParams(location.search);
  const compact = query.get('mining') === 'survey' || query.get('forge') === 'blueprint';
  const study = $state({ survey: compact, blueprint: compact });
</script>

<script lang="ts">
  import './workshop.css';
  import { tick } from 'svelte';
  import { GEMS, canBuyMineUp } from '../../core/index';
  import { game, go, ui } from '../game.svelte';
  import Icon from '../Icon.svelte';
  import { upgrades } from './workshop';
  import Mine from './Mine.svelte';
  import Upgrades from './Upgrades.svelte';
  import Forge from './Forge.svelte';

  const forge = $derived(ui.screen === 'forge');
  const options = $derived(forge ? ['Ember','Blueprint'] : ['Descent','Survey']);
  const active = $derived(forge ? study.blueprint : study.survey);
  const count = $derived(forge ? GEMS.filter(g => game.mine.gems[g.id]).length : upgrades.filter(u => canBuyMineUp(game,u.id)).length);
  let extra = $state(false);
  let top: HTMLElement;

  // Del og nulstil den aktuelle skitse uden at ændre det almindelige spils URL.
  $effect(() => {
    if (location.protocol === 'file:') return;
    const url = new URL(location.href);
    url.searchParams.delete(forge ? 'mining' : 'forge');
    url.searchParams.set(forge ? 'forge' : 'mining', options[Number(active)]!.toLowerCase());
    history.replaceState(null,'',url);
  });

  async function change(second: boolean) {
    if (forge) study.blueprint = second;
    else study.survey = second;
    extra = false;
    await tick();
    top.scrollIntoView({ block: 'start' });
  }
  function jump() {
    extra = false;
    go(forge ? 'mining' : 'forge');
  }
</script>

<div class="wm" class:cool={active} bind:this={top}>
  <header class="wm-in wm-row">
    <h1>{forge ? 'The Forge' : 'Mining'}</h1>
    <div role="group" aria-label="Compare layouts">
      {#each options as option,i}
        <button type="button" aria-pressed={active === !!i} onclick={() => change(!!i)}>{option}</button>
      {/each}
    </div>
    <button class="reset" type="button" aria-label="Reset workshop preview" onclick={() => location.reload()}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="18" aria-hidden="true">
        <path d="M4.6 9A8 8 0 1 1 5 16M4 3v6h6"/>
      </svg>
    </button>
  </header>
  <nav class="wm-in wm-row" aria-label={forge ? 'The Forge' : 'Mining'}>
    <button type="button" aria-pressed={!extra} onclick={() => extra = false}>{forge ? 'Forge' : 'Mine'}</button>
    <button type="button" aria-pressed={extra} onclick={() => extra = true}>
      {forge ? 'Gems' : 'Upgrades'}
      {#if forge || count > 0}<b>{count}{forge ? '/' + GEMS.length : ''}</b>{/if}
    </button>
    <button type="button" class="jump" onclick={jump}><Icon name={forge ? 'pick' : 'anvil'} size={18}/>{forge ? 'Mining' : 'The Forge'}<Icon name="chevron" size={14}/></button>
  </nav>

  {#if forge}
    <Forge blueprint={study.blueprint} gems={extra} showForge={() => extra = false}/>
  {:else if extra}
    <Upgrades/>
  {:else}
    <Mine survey={study.survey}/>
  {/if}
</div>

<style>
  header { min-height: 57px; padding-right: calc(var(--gutter-r) - 11px); gap: 3px; }
  h1 { font-size: clamp(24px,8cqw,35px); white-space: nowrap; }
  header div { display: flex; padding: 2px; margin-left: auto; border: 1px solid var(--rule); border-radius: 8px; background: #080f21; }
  header div button { min-height: 36px; border-radius: 5px; font-size: clamp(12px,3.38cqw,14px); padding: 0 clamp(7px,2.4cqw,12px); color: var(--muted); }
  header div [aria-pressed=true] { color: var(--gold); background: linear-gradient(#393751,#262b44); box-shadow: inset 0 0 0 1px var(--rim); }
  .reset { color: var(--muted); width: 40px; }
  nav { border-bottom: 1px solid var(--rule); gap: clamp(12px,5cqw,26px); }
  nav button { color: var(--muted); font-size: clamp(13px,3.67cqw,15px); position: relative; }
  nav [aria-pressed=true] { color: var(--ink); }
  nav [aria-pressed=true]::after { content: ''; position: absolute; inset: auto 0 -1px; height: 2px; background: var(--gold); box-shadow: 0 0 8px #f7b25866; }
  nav b { color: var(--gold); font-size: 11px; background: #483747; border-radius: 5px; padding: 2px 5px; }
  .jump { margin-left: auto; color: var(--gold); gap: 4px; font-size: 13px; }
  @container (max-width: 355px) { header div button { padding-inline: 6px; } nav { gap: 12px; } .jump { font-size: 12px; } }
  @media(max-height: 720px) { header { min-height: 49px; } }
</style>
