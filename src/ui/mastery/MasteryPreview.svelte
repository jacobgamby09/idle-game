<script lang="ts" module>
  // Lokalt valg i designprøven. Bevares ved et besøg på Atlas.
  const design = new URLSearchParams(location.search).get('mastery');
  const original = design === 'tracker' || design === 'monument';
  const view = $state({
    second: design === 'tracker' || design === 'forecast',
    goal: null as string | null,
    folded: [] as string[],
    pin: null as string | null,
  });
</script>

<script lang="ts">
  import './preview.css';
  import { onMount, untrack } from 'svelte';
  import { masteryDef, type GameEvent } from '../../core/index';
  import { masteryTierName, trophyName } from '../labels';
  import { game, onEvent } from '../game.svelte';
  import Icon from '../Icon.svelte';
  import { gains, medalBook, type Trophy } from './collection';
  import Monument from './Monument.svelte';
  import Tracker from './Tracker.svelte';
  import Details from './Details.svelte';
  import Rings from './Rings.svelte';
  import Forecast from './Forecast.svelte';
  import { amount, defaultTarget, impact } from './impact';

  const book = $derived(medalBook(game));
  const focus = $derived(book.visible.find(t => t.id === view.pin) ?? book.pending[0]);
  let sheet = $state<string | null>(null);
  let latest = $state<Extract<GameEvent, { t:'trophy' }>[]>([]);
  // Målet bliver stående ved et nyt trin. Dermed kan man se, hvad der netop ændrede sig.
  const first = untrack(() => defaultTarget(book)?.id);
  const target = $derived(book.visible.find(t => t.id === (view.goal ?? first)) ?? defaultTarget(book));
  const earnedIds = $derived(latest.map(e => e.id));
  const totals = $derived(impact(book));
  const forecast = $derived(impact(book,target,target && earnedIds.includes(target.id) ? earnedIds : []));
  const lastResult = $derived(impact(book,undefined,earnedIds));
  let heading: HTMLElement;
  function choose(t: Trophy) {
    view.goal = t.id;
    view.second = true;
    latest = [];
    sheet = null;
    heading.scrollIntoView({block:'start'});
  }
  let lastTime = -1;
  onMount(() => onEvent(e => {
    if (e.t !== 'trophy') return;
    latest = game.time === lastTime ? [...latest,e] : [e];
    lastTime = game.time;
  }));
  function inspect(t: Trophy) { if (t.visible) sheet = t.id; }
  function pin(id: string | null) { view.pin = id; sheet = null; }
  $effect(() => {
    if (location.protocol === 'file:') return;
    const url = new URL(location.href);
    url.searchParams.set('mastery',original ? (view.second ? 'tracker' : 'monument') : (view.second ? 'forecast' : 'rings'));
    history.replaceState(null,'',url);
  });
</script>

<div class="mx">
  <header bind:this={heading} class="mx-in mx-row">
    <h1>Mastery</h1>
    <div role="group" aria-label="Compare mastery layouts">
      <button type="button" aria-pressed={!view.second} onclick={() => view.second = false}>{original ? 'Monument' : 'Rings'}</button>
      <button type="button" aria-pressed={view.second} onclick={() => view.second = true}>{original ? 'Tracker' : 'Forecast'}</button>
    </div>
    <button class="reset" type="button" aria-label="Reset mastery preview" onclick={() => location.reload()}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="18" aria-hidden="true">
        <path d="M4.6 9A8 8 0 1 1 5 16M4 3v6h6"/>
      </svg>
    </button>
  </header>

  {#snippet bonuses()}
    <button type="button" class="bonuses" onclick={() => sheet = 'bonuses'}>
      <Icon name="star" size={16}/> Permanent bonuses <b>{book.active.length}</b><Icon name="chevron" size={14}/>
    </button>
  {/snippet}
  {#snippet earned()}
    {#if latest.length}
      {@const defs = latest.map(e => masteryDef(e.id))}
      {@const sameTier = latest.every(e => e.tier === latest[0]!.tier)}
      <div class="celebrate mx-row" role="status">
        <Icon name="trophy" size={27}/>
        <div class="mx-copy">
          <b>{sameTier ? masteryTierName(defs[0]!,latest[0]!.tier) + ' · ' : ''}{latest.length === 1 ? 'New tier' : latest.length + ' tiers earned'}</b>
          <span>{latest.map((e,i) => trophyName(defs[i]!) + (sameTier ? '' : ' ' + masteryTierName(defs[i]!,e.tier))).join(' · ')}</span>
          <strong>{gains(defs)}</strong>
        </div>
        <button type="button" aria-label="Dismiss rewards" onclick={() => latest = []}>×</button>
      </div>
    {/if}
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
  {#if !original}
    {#if view.second && target}
      <Forecast {book} {target} totals={forecast} show={id => sheet = id} {choose} {receipt}/>
    {:else}
      <Rings {book} {totals} show={id => sheet = id} {receipt} bind:folded={view.folded}/>
    {/if}
  {:else if view.second}
    <Tracker {book} {focus} {inspect} {bonuses} {earned} pinned={!!view.pin}/>
  {:else}
    <Monument {book} {focus} {inspect} {bonuses} {earned} pinned={!!view.pin}/>
  {/if}
  {#if sheet}
    <Details {book} initial={sheet} pinned={view.pin} pin={original ? pin : undefined}
      preview={original ? undefined : choose} totals={view.second ? forecast : totals}
      target={view.second ? target : undefined} onclose={() => sheet = null}/>
  {/if}
</div>

<style>
  header { padding-block: 7px; gap: 4px; }
  h1 { margin-right: auto; font-size: 30px; }
  [role=group] { display: flex; padding: 0 3px; background: #070e20c7; border-radius: 9px; box-shadow: inset 0 0 0 1px var(--line); }
  [role=group] button { padding: 0 10px; font-size: 13px; color: var(--pale); }
  [aria-pressed=true] { border-radius: 8px; background: var(--action); color: var(--on-accent) !important; box-shadow: inset 0 3px #0b1429,inset 0 -3px #0b1429; }
  .reset { margin-right: -9px; width: 44px; color: var(--pale); }
  .bonuses { color: var(--gold); font-size: 13px; gap: 5px; }
  .bonuses b { border-radius: 5px; padding: 2px 6px; background: #ffda9018; }
  .celebrate { margin-bottom:12px; padding:11px 0 11px 13px; border:1px solid #e8bf76aa; border-radius:9px; color:var(--gold); background:linear-gradient(120deg,#453438,#1f2842 72%); gap:10px; }
  .celebrate b { font:600 23px/1 var(--f-title); }
  .celebrate span { color:var(--ink); font-size:12px; }
  .celebrate strong { color:var(--teal); font-size:13px; }
  .celebrate button { flex:none; width:44px; font-size:24px; align-self:flex-start; margin-top:-10px; }
  @container(max-width:355px) {
    h1 { font-size: 24px; }
    [role=group] button { padding: 0 6px; font-size: 12px; }
    .bonuses { font-size: 12px; gap: 3px; }
    .bonuses :global(svg:first-child) { display:none; }
    .celebrate { padding-left:10px; gap:4px; }
    .celebrate :global(svg) { display:none; }
  }
</style>
