<script lang="ts">
  import './mastery.css';
  import { onMount, tick } from 'svelte';
  import { masteryDef, type GameEvent } from '../../core/index';
  import { masteryTierName, trophyName } from '../labels';
  import { game, go, onEvent, onJump, ui } from '../game.svelte';
  import Icon from '../Icon.svelte';
  import { medalBook, type Trophy } from './collection';
  import { amount, impact } from './impact';
  import Monument from './Monument.svelte';
  import Details from './Details.svelte';
  import Rings from './Rings.svelte';
  import Forecast from './Forecast.svelte';

  let { scroller }: { scroller?: HTMLElement } = $props();
  const view = $derived(ui.mastery);
  const board = $derived(ui.screen === 'trophies');
  const book = $derived(medalBook(game));
  const focus = $derived(book.visible.find(t => t.id === view.pin) ?? book.pending[0]);
  const target = $derived(book.visible.find(t => t.id === view.forecast && !t.members.length));
  let latest = $state<Extract<GameEvent, { t:'trophy' }>[]>([]);
  const earnedIds = $derived(latest.map(e => e.id));
  const totals = $derived(impact(book));
  const forecast = $derived(target ? impact(book,target,earnedIds.includes(target.id) ? earnedIds : []) : totals);
  const lastResult = $derived(impact(book,undefined,earnedIds));
  let previousScroll = 0;
  let lastTime = -1;

  // Ét kill kan løfte både et monster og to sæt. Ved et nyt monster begynder en ny gruppe.
  onMount(() => {
    const offEvent = onEvent(e => {
      if (e.t !== 'trophy') return;
      const linked = lastTime === game.time && masteryDef(e.id).group === 'set';
      latest = linked ? [...latest,e] : [e];
      lastTime = game.time;
    });
    const offJump = onJump(() => { latest = []; });
    return () => { offEvent(); offJump(); };
  });

  function show(id: string) { view.detail = id; }
  function inspect(t: Trophy) { if (t.visible) show(t.id); }
  function pin(id: string | null) { view.pin = id; view.detail = null; }
  async function choose(t: Trophy) {
    if (!target) previousScroll = scroller?.scrollTop ?? 0;
    view.detail = null;
    view.forecast = t.id;
    latest = [];
    await tick();
    if (scroller) scroller.scrollTop = 0;
  }
  async function back() {
    view.forecast = null;
    await tick();
    if (scroller) scroller.scrollTop = previousScroll;
  }
  function select(t: Trophy) {
    if (t.members.length || t.done) inspect(t);
    else void choose(t);
  }
</script>

<div class="mx">
  <header class="mx-in mx-between">
    {#if target}
      <button type="button" class="back" aria-label={board ? 'Back to Trophy Board' : 'Back to Mastery'} onclick={back}>
        <Icon name="chevron" size={21}/>
      </button>
      <h1>Forecast</h1>
    {:else if board}
      <button type="button" class="back" aria-label="Back to Mastery" onclick={() => go('mastery')}>
        <Icon name="chevron" size={21}/>
      </button>
      <h1>Trophy Board</h1>
    {:else}
      <h1>Mastery</h1>
      <button type="button" class="board" onclick={() => go('trophies')}>
        <Icon name="trophy" size={18}/> Trophy Board <Icon name="chevron" size={15}/>
      </button>
    {/if}
  </header>

  {#snippet bonuses()}
    <button type="button" class="bonuses" onclick={() => show('bonuses')}>
      <Icon name="star" size={16}/> Permanent bonuses <b>{totals.rows.length}</b><Icon name="chevron" size={14}/>
    </button>
  {/snippet}
  {#snippet receipt()}
    {#if latest.length}
      {@const firstEarned = latest[0]!}
      {@const d = masteryDef(firstEarned.id)}
      <div class="celebrate mx-row" role="status">
        <div class="mx-copy">
          <b>{trophyName(d)} reached {masteryTierName(d,firstEarned.tier)}</b>
          {#if latest.length > 1}
            <span>Also upgraded {latest.slice(1).map(e => trophyName(masteryDef(e.id))).join(' and ')}</span>
          {/if}
          {#each lastResult.rows.filter(r => r.gain) as row}
            <span class="mx-between">{row.name}<span>{amount(row.before,row.key)} → <strong>{amount(row.after,row.key)}</strong></span></span>
          {/each}
        </div>
        <button type="button" aria-label="Dismiss rewards" onclick={() => latest = []}>×</button>
      </div>
    {/if}
  {/snippet}

  {#if target}
    <Forecast {book} {target} totals={forecast} {show} {choose} {receipt}/>
  {:else if board}
    <Monument {book} {focus} {inspect} {bonuses} earned={receipt} pinned={!!view.pin}/>
  {:else}
    <Rings {book} {totals} {show} {select} {receipt} bind:folded={view.folded}/>
  {/if}

  {#if view.detail}
    {#key view.detail}
      <Details {book} initial={view.detail} pinned={view.pin} pin={board ? pin : undefined}
        preview={choose} totals={forecast} {target} onclose={() => view.detail = null}/>
    {/key}
  {/if}
</div>

<style>
  header { padding-block:6px; min-height:57px; gap:4px; border-bottom:1px solid var(--line); margin-bottom:6px; }
  h1 { font-size:30px; margin-right:auto; }
  .back { width:44px; margin-left:-12px; color:var(--gold); transform:rotate(180deg); }
  .board { color:var(--gold); font-size:14px; }
  .bonuses { color:var(--gold); font-size:13px; gap:5px; }
  .bonuses b { border-radius:5px; padding:2px 6px; background:#ffda9018; }
  .celebrate { margin-bottom:12px; padding:11px 0 11px 13px; border:1px solid #e8bf76aa; border-radius:9px; color:var(--gold); background:linear-gradient(120deg,#453438,#1f2842 72%); gap:10px; }
  .celebrate b { font:600 23px/1 var(--f-title); }
  .celebrate span { color:var(--ink); font-size:13px; }
  .celebrate strong { color:var(--teal); }
  .celebrate button { flex:none; width:44px; font-size:24px; align-self:flex-start; margin-top:-10px; }
  @container(max-width:355px) {
    .board { font-size:13px; }
    .bonuses { font-size:12px; gap:3px; }
    .bonuses :global(svg:first-child) { display:none; }
    .celebrate { padding-left:10px; gap:4px; }
  }
</style>
