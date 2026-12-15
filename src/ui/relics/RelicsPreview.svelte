<script lang="ts" module>
  import type { Filter } from './collection';
  const query = new URLSearchParams(location.search);
  // Bevar spillerens visning på en tur til en dungeon og tilbage. Kun i designprøven.
  const view = $state({
    book: query.get('relics') === 'codex',
    stones: query.get('tab') === 'keystones',
    relicFilter: 'all' as Filter,
    stoneFilter: 'all' as Filter,
  });
</script>

<script lang="ts">
  import './relics.css';
  import { tick } from 'svelte';
  import { ZD, zdOpen, zdRing, type ZdId } from '../../core/index';
  import { game, go, ui } from '../game.svelte';
  import Icon from '../Icon.svelte';
  import { pct } from '../dungeons/dungeons';
  import { collection, filtered, lastDrops, type Find, type FindId } from './collection';
  import Reliquary from './Reliquary.svelte';
  import Codex from './Codex.svelte';
  import Details from './Details.svelte';

  const all = $derived(collection(game));
  const stones = $derived(view.stones && all.stones.length > 0);
  const items = $derived(stones ? all.stones : all.relics);
  const found = $derived(items.filter(i => i.owned).length);
  const selected = $derived(stones ? view.stoneFilter : view.relicFilter);
  const visible = $derived(filtered(items,selected));
  const choices = $derived([
    { id: 'all', text: 'All', n: items.length },
    { id: 'found', text: stones ? 'Found' : 'Active', n: found },
    { id: 'missing', text: 'Missing', n: items.length - found },
  ] as const);
  let current = $state<FindId | null>(null);
  const item = $derived(items.find(i => i.id === current));
  let sheet: Details;
  function filter(id: Filter) {
    if (stones) view.stoneFilter = id;
    else view.relicFilter = id;
  }
  async function inspect(entry: Find) {
    current = entry.id;
    await tick();
    sheet.open();
  }
  function visit(id: ZdId) {
    if (!zdOpen(game,id)) return;
    ui.dungeon = id;
    go('dungeons');
  }
  $effect(() => {
    if (location.protocol === 'file:') return;
    const url = new URL(location.href);
    url.searchParams.set('relics',view.book ? 'codex' : 'reliquary');
    if (stones) url.searchParams.set('tab','keystones');
    else url.searchParams.delete('tab');
    history.replaceState(null,'',url);
  });
</script>

<div class="rc-screen">
  <header class="rc-in rc-row">
    <h1>Relics</h1>
    <div role="group" aria-label="Compare relic layouts">
      <button type="button" aria-pressed={!view.book} onclick={() => view.book = false}>Reliquary</button>
      <button type="button" aria-pressed={view.book} onclick={() => view.book = true}>Codex</button>
    </div>
    <button class="reset" type="button" aria-label="Reset relic preview" onclick={() => location.reload()}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="18" aria-hidden="true">
        <path d="M4.6 9A8 8 0 1 1 5 16M4 3v6h6"/>
      </svg>
    </button>
  </header>
  <nav class="rc-in rc-row" aria-label="Collection">
    {#each [all.relics, all.stones] as list,i}
      {#if list.length}
        <button type="button" aria-pressed={stones === !!i} onclick={() => view.stones = !!i}>
          <Icon name={i ? 'keystone' : 'relic'} size={18}/>{i ? 'Keystones' : 'Relics'}
          <span>{list.filter(row => row.owned).length}/{list.length}</span>
        </button>
      {/if}
    {/each}
  </nav>

  <div class="explain rc-in rc-row">
    <i class="north-star"></i>
    {stones ? 'Equip one Keystone per hero.' : 'Found Relics boost all heroes automatically.'}
  </div>
  {#if items.length > 1}
    <div class="filters rc-row rc-in" role="group" aria-label="Filter collection">
      {#each choices as c}
        <button type="button" aria-pressed={selected === c.id} onclick={() => filter(c.id)}>{c.text}<span>{c.n}</span></button>
      {/each}
    </div>
  {/if}
  {#if selected === 'missing'}
    {#each lastDrops(game,visible) as last (last.id)}
      <div class="rc-in">
        <button class="last" type="button" onclick={() => inspect(last)}>
          <Icon name="key" size={17}/>
          <span>Find <b>{last.name}</b> for +{pct(ZD.collection)} Ring {zdRing(last.source)} Keys</span>
          <Icon name="chevron" size={15}/>
        </button>
      </div>
    {/each}
  {/if}
  {#if !visible.length}
    <div class="empty rc-in">
      <i class="north-star"></i>
      <h2>{selected === 'missing' ? 'Collection complete' : 'No finds yet'}</h2>
      <p>{selected === 'missing' ? 'You have found every ' + (stones ? 'Keystone' : 'Relic') + ' in your open Dungeons.' : 'Clear a Dungeon for a chance to find one.'}</p>
      <button type="button" onclick={() => filter('all')}>Show all <Icon name="chevron" size={14}/></button>
    </div>
  {:else if view.book}
    <Codex items={visible} {inspect} {visit}/>
  {:else}
    <Reliquary items={visible} {inspect} missingOnly={selected === 'missing'}/>
  {/if}
  <Details bind:this={sheet} {item} {visit} onclose={() => current = null}/>
</div>

<style>
  header { min-height: 57px; padding-right: calc(var(--gutter-r) - 11px); gap: 3px; }
  h1 { font-size: clamp(29px,8cqw,35px); }
  header div { display: flex; padding: 2px; margin-left: auto; border: 1px solid var(--rule); border-radius: 8px; background: #080f21; }
  header div button { min-height: 36px; border-radius: 5px; font-size: 13px; padding: 0 clamp(9px,3cqw,15px); color: var(--muted); }
  header div [aria-pressed=true] { color: var(--gold); background: linear-gradient(#393751,#262b44); box-shadow: inset 0 0 0 1px var(--rim); }
  .reset { color: var(--muted); width: 42px; }
  nav { border-bottom: 1px solid var(--rule); gap: clamp(15px,6cqw,30px); }
  nav button { color: var(--muted); font-size: clamp(13px,3.8cqw,16px); position: relative; }
  nav [aria-pressed=true] { color: var(--ink); }
  nav [aria-pressed=true] :global(svg) { color: var(--gold); }
  nav [aria-pressed=true]::after { content: ''; position: absolute; inset: auto 0 -1px; height: 2px; background: var(--gold); box-shadow: 0 0 8px #f7b25866; }
  nav span { padding: 2px 5px; border-radius: 5px; font-size: 12px; background: #263453; }
  nav [aria-pressed=true] span { color: var(--gold); background: #483747; }
  .explain { color: var(--mist); min-height: 37px; font-size: clamp(12px,3.4cqw,14px); }
  .explain .north-star { color: var(--gold); }
  .filters { gap: 7px; padding-bottom: 9px; }
  .filters button { flex: 1; background: #14213d; box-shadow: inset 0 0 0 1px #384968; border-radius: 8px; font-size: 13px; color: var(--mist); }
  .filters button[aria-pressed=true] { color: var(--gold); background: linear-gradient(150deg,#423447,#22263c); box-shadow: inset 0 0 0 1px var(--rim); }
  .filters button span { opacity: .8; font-size: 12px; }
  .last { width: 100%; gap: 9px; padding: 6px 9px; margin-bottom: 8px; border: 1px solid var(--rim); border-radius: 7px; color: var(--gold); background: linear-gradient(110deg,#3b2b36,#1b2037); font-size: 13px; font-weight: 500; text-align: left; }
  .last span { flex: 1; text-wrap: balance; }
  .empty { color: var(--mist); text-align: center; padding-top: 40px; }
  .empty h2 { margin: 12px 0; }
  .empty button { margin: 8px auto; color: var(--gold); }
  @container(max-width: 355px) { nav button { gap: 4px; } header div button { font-size: 12px; } .filters { gap: 5px; } }
  @media(max-height:720px) { header { min-height: 49px; } .explain { min-height: 33px; } }
</style>
