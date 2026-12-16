<script lang="ts">
  import { tick, type Snippet } from 'svelte';
  import { game, go, ui } from '../game.svelte';
  import { hdBgUrl } from '../art/hd';
  import Icon from '../Icon.svelte';
  import Emblem from './Emblem.svelte';
  import { fraction, huntingGround, progress, remaining, reward, type MedalBook, type Trophy } from './collection';
  import { amount, farming, type Impact } from './impact';
  let { book, target, totals, show, choose, receipt }: {
    receipt: Snippet;
    book: MedalBook; target: Trophy; totals: Impact; show: (id: string) => void; choose: (t: Trophy) => void;
  } = $props();
  let dialog: HTMLDialogElement;
  const won = $derived(totals.completed);
  const source = $derived(huntingGround(game,target));
  const scene = $derived(target.ring === 'Ring 2' ? 'forest' : target.ring === 'Ring 3' ? 'caves' : 'meadow-wide');
  const other = $derived(totals.changed.filter(t => t.id !== target.id));
  const order = $derived([target,...other]);
  async function pick(t: Trophy) {
    dialog.close();
    await tick();
    choose(t);
  }
</script>

<div class="mx-in">
  <div class="goal" style:--back={'url(' + hdBgUrl(scene) + ')'}>
    <div class="mx-row">
      <button type="button" class="what" onclick={() => show(target.id)}>
        <Emblem t={target} size={65}/>
        <span class="mx-copy">
          <span class="name">{target.name}</span>
          <b>{won ? target.current + ' reached' : target.done ? 'Gold · Max tier' : target.tier ? target.current + ' → ' + target.next : 'First tier · ' + target.next}</b>
        </span>
      </button>
      <button class="change" type="button" onclick={() => dialog.showModal()}>Change <Icon name="swap" size={15}/></button>
    </div>
    {#if won}
      <div class="mx-between result" role="status">
        <b>{totals.changed.length === 1 ? 'Bonus applied' : totals.changed.length + ' tiers earned'}</b>
        {#if !target.done}
          <button type="button" onclick={() => choose(target)}>See {target.next} <Icon name="arrow" size={16}/></button>
        {:else if book.pending.length}
          <button type="button" onclick={() => dialog.showModal()}>Next goal <Icon name="arrow" size={16}/></button>
        {/if}
      </div>
    {:else if target.done}
      <div class="mx-between meter-label"><span>{progress(target)}</span><b>Complete</b></div>
    {:else}
      <div class="mx-between meter-label"><span>{progress(target)}</span><b>{remaining(target)}</b></div>
      <span class="mx-track"><i style:width={fraction(target)*100+'%'}></i></span>
      {#if target.def.art}
        {#each farming(game,target) as place}
          <span class="mx-farm">{place}</span>
        {:else}
          <span class="inactive">No hero is farming {target.name}.</span>
        {/each}
      {/if}
    {/if}
  </div>

  <div class="shortcuts mx-row">
    <button type="button" onclick={() => show(target.id)}><Icon name="trophy" size={17}/> Tier rewards</button>
    {#if source}
      {@const node = source}
      <button type="button" onclick={() => { ui.atlasNode = node.id; go('atlas'); }}>
        <Icon name="map" size={17}/> View on Atlas
      </button>
    {:else if target.def.group === 'gear'}
      <button type="button" onclick={() => go('gear')}><Icon name="sword" size={17}/> View Gear</button>
    {/if}
  </div>
  <div class="mx-between heading"><h2>Permanent bonuses</h2><span>All heroes</span></div>
  <div class="table" class:single={!totals.changed.length}>
    <div class="columns labels">
      <span>Bonus</span>
      {#if totals.changed.length}<span>{won ? 'Before' : 'Now'}</span>{/if}
      <span>{won || target.done ? 'Now' : 'At ' + target.next}</span>
    </div>
    {#each totals.rows as stat (stat.key)}
      <button type="button" class="columns stat" class:upgrade={!!stat.gain} onclick={() => show('stat:' + stat.key)}>
        <span class="mx-row"><i style:color={stat.color}><Icon name={stat.icon} size={19}/></i>{stat.name}</span>
        {#if totals.changed.length}
          <span class:old={won}>{amount(stat.before,stat.key)}</span>
        {/if}
        <b class:now={won || target.done}>
          {#if stat.gain}<Icon name="arrow" size={16}/>{/if}
          {amount(stat.after,stat.key)}
        </b>
        <Icon name="chevron" size={14}/>
      </button>
    {/each}
  </div>

  {#if !won}{@render receipt()}{/if}
  {#if totals.changed.length}
    <h3>{won ? 'Bonuses gained' : 'Bonuses you’ll gain'}</h3>
    {#if other.length}
      <p class="mx-note">{target.name} {won ? 'was' : 'is'} the last monster needed for {other.length > 1 ? 'both sets' : 'the set'} to reach {won ? target.current : target.next}.</p>
    {/if}
    {#each order as t (t.id)}
      <button class="source mx-link" type="button" onclick={() => show(t.id)}>
        <Emblem {t} size={34}/>
        <b>{t.name}</b>
        <span>{reward(t)}</span>
        <Icon name="chevron" size={14}/>
      </button>
    {/each}
  {:else}
    <p class="mx-note max">{book.pending.length ? 'This trophy has reached its highest tier.' : 'All trophies have reached Gold.'}</p>
  {/if}
  <button type="button" class="browse" onclick={() => dialog.showModal()}>
    <Icon name="trophy" size={18}/> All trophies · {book.earned} / {book.total} tiers <Icon name="chevron" size={16}/>
  </button>
</div>

<dialog bind:this={dialog} aria-label="Choose a trophy" closedby="any">
  <header class="mx-between"><h2>Choose a trophy</h2><button type="button" aria-label="Close list" onclick={() => dialog.close()}>×</button></header>
  <div class="mx-in">
    <p class="mx-note">Choose a trophy to preview its next tier. Your heroes keep their current tasks.</p>
    {#each [...book.rings.filter(s => s.visible),null] as set}
      <h3>{set?.ring ?? 'Activities'}</h3>
      {#each set ? set.members.filter(t => t.visible) : book.activities as item (item.id)}
        <button type="button" class="choice mx-link" aria-pressed={target === item} onclick={() => pick(item)}>
          <Emblem t={item} size={42}/>
          <span class="mx-copy">{item.name}<small>{progress(item)}</small></span>
          <span>{item.done ? 'Gold · Max' : 'Next · ' + item.next}</span>
        </button>
      {/each}
    {/each}
    <h3>Set requirements</h3>
    {#each book.sets as set (set.id)}
      <button type="button" class="choice mx-link" onclick={() => { dialog.close(); show(set.id); }}>
        <Emblem t={set} size={40}/><span class="mx-copy">{set.name}<small>{progress(set)}</small></span>
        <span>Details</span><Icon name="chevron" size={14}/>
      </button>
    {/each}
  </div>
</dialog>

<style>
  .goal { padding:7px 14px 15px; border:1px solid #53688f; border-radius:12px; background:linear-gradient(90deg,#0b152a84,#1320434d),linear-gradient(0deg,#0d1932 2%,#0c1631bd 33%,#0c15312e 90%),var(--back) center 58%/cover; }
  .what { flex:1; text-align:left; text-shadow:0 2px 3px #010613; margin-left:-6px; gap:9px; }
  .name { font:600 29px/1 var(--f-title); }
  .what b { color:var(--gold); font-size:14px; }
  .change { gap:5px; background:#0b152ce0; border:1px solid #788eb5ad; font-size:13px; padding:0 10px; border-radius:8px; }
  .meter-label { margin:6px 0 9px; color:var(--pale); font-size:14px; }
  .meter-label b,.result b { color:var(--teal); }
  .mx-farm,.inactive { margin-top:11px; }
  .inactive { display:block; font-size:13px; color:var(--pale); }
  .table + :global(.celebrate) { margin-top:12px; }
  .result { border-top:1px solid var(--line); margin:4px 0 -8px; min-height:43px; }
  .result button { color:var(--gold); font-size:13px; }
  .shortcuts { border-bottom:1px solid var(--line); }
  .shortcuts button { flex:1; color:var(--gold); font-size:14px; }
  .heading { margin:13px 0 12px; color:var(--pale); font-size:13px; }
  .heading h2 { font-size:24px; }
  .table { --layout:minmax(0,1fr) 21% 28% 14px; border-radius:10px; background:#14213c; box-shadow:inset 0 0 0 1px var(--line); }
  .single { --layout:minmax(0,1fr) 30% 14px; }
  .columns { display:grid; grid-template-columns:var(--layout); width:100%; align-items:center; gap:5px; text-align:right; padding-inline:12px 8px; }
  .labels { padding-block:8px; background:#253451; border-radius:10px 10px 0 0; color:var(--pale); font-size:13px; font-weight:650; }
  .columns > :first-child { text-align:left; }
  .stat { border-top:1px solid var(--line); min-height:46px; font-size:15px; }
  .stat i { display:grid; }
  .stat > :global(svg) { color:var(--muted); justify-self:end; }
  .stat b { display:flex; align-items:center; justify-content:end; gap:5px; }
  .stat b:not(.now),.stat .old { color:var(--muted); font-weight:550; }
  .stat.upgrade { background:#7bebca0a; }
  .stat.upgrade b { color:var(--teal); font-weight:800; }
  h3 { font-size:22px; margin:19px 0 10px; }
  p { margin-bottom:8px; }
  .max { margin-top:14px; }
  .source,.choice { gap:8px; padding:5px 0; border-top:1px solid var(--line); }
  .source b { flex:1; }
  .source span { color:var(--teal); text-align:right; font-size:13px; }
  .browse { margin:16px 0 0; border:1px solid var(--rim); border-radius:8px; color:var(--gold); width:100%; }
  dialog { margin:auto auto 0; width:min(460px,100%); max-width:none; max-height:calc(94dvh - var(--safe-t)); border:0; border-top:1px solid var(--rim); border-radius:17px 17px 0 0; color:var(--ink); background:var(--sheet); padding:0 0 calc(17px + var(--safe-b)); overscroll-behavior:contain; }
  dialog::backdrop { background:#020617bd; }
  header { position:sticky; top:0; z-index:1; padding:5px max(6px,env(safe-area-inset-right)) 5px var(--gutter-l); background:#192747; border-bottom:1px solid var(--line); margin-bottom:12px; }
  header button { font-size:26px; font-weight:400; width:44px; }
  .choice small { color:var(--pale); font-size:13px; font-weight:550; }
  .choice > span:last-of-type { font-size:13px; color:var(--gold); }
  .choice[aria-pressed=true] { background:#ffdf900c; box-shadow:inset 3px 0 var(--gold); }
  @container(max-width:355px) {
    .heading h2 { font-size:21px; }
    .shortcuts button { font-size:13px; gap:4px; }
    .heading span,.labels,.source span { font-size:12px; }
    .columns { gap:3px; padding-inline:8px 5px; }
    .stat,.meter-label { font-size:13px; }
    .stat b { gap:2px; }
    .goal { padding-inline:10px; }
    .change { padding-inline:7px; }
    .change :global(svg) { display:none; }
    .what { gap:4px; }
    .what b,.choice small { font-size:12px; }
    .name { font-size:23px; }
    .source { gap:5px; }
  }
</style>
