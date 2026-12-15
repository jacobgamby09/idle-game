<script lang="ts">
  import { tick } from 'svelte';
  import { ZD, equipKeystone, keystoneDef, zdDef, zdOpen, zdRing, type KeystoneId, type ZdId } from '../../core/index';
  import { game, save } from '../game.svelte';
  import { hdHeroUrl } from '../art/hd';
  import { rollMax } from '../labels';
  import { activity, pct } from '../dungeons/dungeons';
  import { setProgress, transfer, wearer, type Find } from './collection';
  import Icon from '../Icon.svelte';
  import RollStat from '../RollStat.svelte';
  import Display from './Display.svelte';

  let { item, visit, onclose }: { item: Find | undefined; visit: (id: ZdId) => void; onclose: () => void } = $props();
  let dialog: HTMLDialogElement;
  let choice = $state<number | null>(null);
  const target = $derived(choice === null ? null : game.heroes[choice]);
  const change = $derived(item?.stone && target ? transfer(game,item.stone,target) : null);
  const name = (id: KeystoneId | null) => id ? keystoneDef(id).name : 'Empty';

  export function open() {
    choice = null;
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  async function select(i: number) {
    choice = i === choice ? null : i;
    await tick();
    dialog.querySelector('footer')?.scrollIntoView({block:'nearest'});
  }
  function apply() {
    if (!target || !change || change.blocked || !item?.owned) return;
    if (equipKeystone(game,target,change.next)) {
      save();
      dialog.close();
    }
  }
</script>

<dialog bind:this={dialog} aria-label={item?.name ?? 'Item details'} closedby="any" {onclose}>
  {#if item}
    {@const owner = item.stone && wearer(game,item.stone)}
    {@const d = zdDef(item.source)}
    {@const set = setProgress(game,d.id)}
    <div class="art">
      <Display {item} feature/>
      <button class="close" type="button" aria-label="Close details" onclick={() => dialog.close()}>×</button>
    </div>
    <div class="rc-in">
      <div class="intro">
        <div class="rc-label" class:active={item.owned}>
          {#if !item.owned}Missing {item.stone ? 'Keystone' : 'Relic'}
          {:else if item.stone}{owner ? 'Equipped by ' + owner.name : 'Available Keystone'}
          {:else}Active on all heroes{/if}
        </div>
        <h2>{item.name}</h2>
        <p>
          {#if item.owned}<RollStat line={item.line} range={false}/>
          {:else}{item.possible}{/if}
        </p>
      </div>
      {#if item.owned}
        <div class="roll rc-split">
          <span>Roll range <b>{item.line.range}</b></span>
          <span>{rollMax(item.line.q) ? 'Top roll' : 'You keep your best roll automatically'}</span>
        </div>
      {/if}
      {#if item.stone && item.owned}
        {@const stone = item.stone}
        <div class="heroes" role="group" aria-label="Choose who carries {item.name}">
          {#each game.heroes as h,i (h.id)}
            {@const plan = transfer(game,stone,h)}
            <button type="button" aria-pressed={choice === i} disabled={!!plan.blocked} onclick={() => select(i)}>
              <span class="hero-portrait"><img src={hdHeroUrl(i)} alt=""/></span>
              <span class="who"><b>{h.name}</b> <small>{h.fight.mode !== 'farm' ? activity(h) : ''}</small>
                <span>{name(h.keystone)}</span></span>
              <strong>{plan.blocked ? (plan.blocked === h ? 'Busy' : plan.blocked.name + ' is busy') : plan.action}</strong>
            </button>
          {/each}
        </div>
        {#if game.heroes.some(h => h.fight.mode !== 'farm')}
          <p class="busy">Heroes can only change Keystones while farming.</p>
        {/if}
      {/if}
      {#if change && !change.blocked}
        <footer>
          <div aria-live="polite">
            {#each change.changes as c}
              <div class="after"><b>{c.hero.name}</b><span>{name(c.hero.keystone)}</span><Icon name="arrow" size={14}/><strong>{name(c.after)}</strong></div>
            {/each}
          </div>
          <div class="rc-row actions">
            <button type="button" class="cancel" onclick={() => choice = null}>Cancel</button>
            <button type="button" class="rc-primary" onclick={apply}>
              {#if change.action === 'Swap'}Confirm swap
              {:else if change.action === 'Remove'}Remove Keystone
              {:else if change.action === 'Move'}Move to {target?.name}
              {:else}Equip on {target?.name}{/if}
            </button>
          </div>
        </footer>
      {:else}
        <button class="source" type="button" disabled={!zdOpen(game,d.id)} onclick={() => visit(d.id)}>
          <span><small>Dungeon</small><b>{d.name}</b></span>
          <span><small>Drop chance</small><strong>{pct(item.chance)} per clear</strong></span>
          <Icon name="chevron" size={18}/>
        </button>
        {#if d.keystone && zdOpen(game,d.id)}
          <div class="set rc-row" class:active={!set.left}>
            <Icon name={set.left ? 'lock' : 'key'} size={15}/>
            {#if set.left}{set.count}/{set.total} found · {set.left} more for{:else}Set complete ·{/if}
            +{pct(ZD.collection)} Ring {zdRing(d.id)} Keys
          </div>
        {/if}
      {/if}
    </div>
  {/if}
</dialog>

<style>
  dialog { margin: auto auto 0; width: min(460px,100%); max-width: none; max-height: calc(96dvh - var(--safe-t)); border: 0; border-top: 1px solid var(--rim); border-radius: 17px 17px 0 0; color: var(--ink); background: var(--sheet); padding: 0 0 calc(17px + var(--safe-b)); overscroll-behavior: contain; }
  dialog::backdrop { background: #020617bd; }
  .art { position: relative; }
  .close { position: absolute; top: 9px; right: 9px; width: 44px; font-size: 24px; border-radius: 50%; color: var(--ink); background: #091431cf; border: 1px solid #fff3; }
  .intro { text-align: center; padding-block: 9px 14px; }
  .rc-label { color: var(--muted); }
  .active { color: var(--teal); }
  h2 { font-size: clamp(26px,8cqw,35px); margin: 4px 0 7px; }
  .intro p { font-size: 15px; text-wrap: pretty; }
  .roll { border-block: 1px solid var(--hair); font-size: 12px; color: var(--mist); padding-block: 11px; }
  .roll b { display: block; color: var(--ink); font-size: 14px; }
  .roll span:last-child { max-width: 59%; text-align: right; text-wrap: balance; }
  .source { width: 100%; padding: 10px 12px; border: 1px solid var(--rim); background: linear-gradient(130deg,#372f40,#162440); border-radius: 8px; text-align: left; gap: 12px; color: var(--gold); margin-top: 14px; }
  .source small { display: block; color: var(--mist); margin-bottom: 4px; font-weight: 500; font-size: 12px; }
  .source span:first-child { margin-right: auto; }
  .source span + span { text-align: right; }
  .source strong { color: var(--ink); }
  .set { justify-content: center; margin-top: 11px; font-size: 12px; text-wrap: balance; }
  .heroes { margin-top: 12px; display: grid; gap: 6px; }
  .heroes button { text-align: left; gap: 10px; padding: 7px 12px; border-radius: 8px; background: #162441; border: 1px solid var(--rule); }
  .heroes [aria-pressed=true] { border-color: var(--gold); background: #352f40; }
  .hero-portrait { width: 31px; height: 31px; }
  .hero-portrait img { width: 51px; left: -11px; }
  .who { flex: 1; }
  .who span,.busy,.who small { color: var(--mist); font-size: 12px; font-weight: 500; }
  .who span { display: block; margin-top: 2px; }
  .heroes strong { color: var(--gold); font-size: 13px; }
  .heroes button:disabled strong { color: var(--muted); }
  .busy { margin-top: 7px; }
  footer { scroll-margin-bottom: calc(17px + var(--safe-b)); margin-top: 12px; border-top: 1px solid var(--hair); padding-top: 8px; }
  .after { display: grid; align-items: center; grid-template-columns: auto 1fr auto 1fr; gap: 6px; padding-block: 4px; font-size: 12px; }
  .after span { color: var(--muted); text-align: right; }
  .after strong { color: var(--teal); }
  .actions { margin-top: 9px; gap: 9px; }
  .cancel { width: 40%; min-height: 46px; border-radius: 7px; color: var(--mist); border: 1px solid var(--rule); }
  @media(max-height: 720px) { .art :global(.chamber) { height: 92px; } .intro p { font-size: 14px; } }
</style>
