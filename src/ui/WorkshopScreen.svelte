<script lang="ts">
  import './mining/workshop.css';
  import { GEMS, canBuyMineUp } from '../core/index';
  import { game, go, ui } from './game.svelte';
  import Icon from './Icon.svelte';
  import { upgrades } from './mining/workshop';
  import Mine from './mining/Mine.svelte';
  import Upgrades from './mining/Upgrades.svelte';
  import Forge from './mining/Forge.svelte';

  const forge = $derived(ui.screen === 'forge');
  const count = $derived(forge ? GEMS.filter(g => game.mine.gems[g.id]).length : upgrades.filter(u => canBuyMineUp(game,u.id)).length);
  let extra = $state(false);
</script>

<div class="wm">
  <header class="wm-in wm-split">
    <h1>{forge ? 'The Forge' : 'Mining'}</h1>
    <button type="button" class="jump" onclick={() => go(forge ? 'mining' : 'forge')}>
      <Icon name={forge ? 'pick' : 'anvil'} size={18}/>{forge ? 'Mining' : 'The Forge'}<Icon name="chevron" size={14}/>
    </button>
  </header>
  <nav class="wm-in wm-row" aria-label={forge ? 'The Forge' : 'Mining'}>
    <button type="button" aria-pressed={!extra} onclick={() => extra = false}>{forge ? 'Forge' : 'Mine'}</button>
    <button type="button" aria-pressed={extra} onclick={() => extra = true}>
      {forge ? 'Gems' : 'Upgrades'}
      {#if forge || count > 0}<b>{count}{forge ? '/' + GEMS.length : ''}</b>{/if}
    </button>
    {#if forge}
      <button type="button" class="jump" onclick={() => go('gear')}>Gear <Icon name="chevron" size={15}/></button>
    {:else}
      <span class="crew wm-row"><Icon name="pick" size={15}/>{game.heroes.filter(h => h.fight.mode === 'mine').length} / {game.heroes.length} in mine</span>
    {/if}
  </nav>

  {#if forge}
    <Forge gems={extra} showForge={() => extra = false}/>
  {:else if extra}
    <Upgrades/>
  {:else}
    <Mine/>
  {/if}
</div>

<style>
  header { min-height: 54px; }
  h1 { font-size: clamp(29px,8cqw,35px); }
  .crew { margin-left: auto; font-size: 12px; color: var(--mist); gap: 5px; }
  nav { border-bottom: 1px solid var(--rule); gap: clamp(12px,5cqw,26px); }
  nav button { color: var(--muted); font-size: clamp(13px,3.67cqw,15px); position: relative; }
  nav [aria-pressed=true] { color: var(--ink); }
  nav [aria-pressed=true]::after { content: ''; position: absolute; inset: auto 0 -1px; height: 2px; background: var(--gold); box-shadow: 0 0 8px #f7b25866; }
  nav b { color: var(--gold); font-size: 11px; background: #483747; border-radius: 5px; padding: 2px 5px; }
  .jump { margin-left: auto; color: var(--gold); gap: 4px; font-size: 13px; }
  @container (max-width: 355px) { nav { gap: 12px; } .crew { font-size: 11px; } }
  @media(max-height: 720px) { header { min-height: 49px; } }
</style>
