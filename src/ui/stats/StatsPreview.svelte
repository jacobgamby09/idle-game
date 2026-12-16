<script module lang="ts">
  import { game, resetGame, ui } from '../game.svelte';
  import { statsDemo } from '../../../art/stjerneatlas/stats';
  import { changed, change, checkpoint, count, nextGoal, records, type Mark, type Metric } from './records';

  // Kun i art/stjerneatlas.html. Bevar målepunkt og mål ved ture til fx Deck.
  const view = $state({
    logbook:false, only:false, mark:{ time:0, values:{} } as Mark, goal:'kills', target:10,
  });
  export function prepareStats(start:boolean, logbook:boolean) {
    const { state, mark } = statsDemo(start);
    resetGame(state);
    ui.screen = 'stats';
    Object.assign(view,{ logbook, only:false, mark, goal:'kills', target:nextGoal(state.lifetime.kills) });
  }
</script>

<script lang="ts">
  import { advance, cloneState, fmt } from '../../core/index';
  import { hdBgUrl, hdEnemyUrl, hdHeroUrl, hdOreUrl } from '../art/hd';
  import { playtime } from '../labels';
  import Icon, { type IconName } from '../Icon.svelte';
  import Astrolabe from '../heroes/Astrolabe.svelte';
  import Details from './Details.svelte';

  const icons: Record<string, IconName> = {
    kills:'sword', gold:'coin', drops:'shield', wins:'key', levels:'hero', clears:'overview',
    veins:'pick', packs:'cards', cards:'cards', uniques:'keystone', trophies:'trophy', steps:'orbit',
  };
  const brief = (n:number) => Math.abs(n) < 1e7 ? count(n) : fmt(n);
  const book = $derived(records(game));
  const groups = $derived(view.only ? changed(book,view.mark) : book.groups);
  const nodes = $derived(book.byKey.get('nodes')!);
  const goal = $derived(book.byKey.get(view.goal) ?? book.goals[0]!);
  const reached = $derived(goal.value >= view.target);
  const elapsed = $derived(Math.max(0,game.time - view.mark.time));
  let sheet = $state<string | null>(null);
  let wrap: HTMLElement;

  function switchLayout(logbook:boolean) {
    view.logbook = logbook;
    wrap.closest('main')?.scrollTo(0,0);
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.set('stats',logbook ? 'logbook' : 'chronicle');
      history.replaceState(null,'',url);
    }
  }

  function simulate() {
    const copy = cloneState(game);
    advance(copy,600);
    Object.assign(game,copy);
  }

  function track(row:Metric) {
    view.goal = row.key;
    view.target = nextGoal(row.value);
    if (view.logbook) switchLayout(false);
  }
</script>

{#snippet art(key:string, size:number)}
  {#if key === 'ore'}<img src={hdOreUrl(0)} width={size} height={size} alt=""/>
  {:else if key === 'levels'}<img src={hdHeroUrl(0)} width={size} alt=""/>
  {:else}<Icon name={icons[key] ?? 'star'} {size}/>{/if}
{/snippet}

<section class="stats" bind:this={wrap}>
  <header>
    <h1>Stats</h1>
    <button class="simulate" type="button" aria-label="Simulate ten minutes" onclick={simulate}>
      Preview <b><Icon name="clock" size={16}/> +10 min</b>
    </button>
  </header>
  <div class="seg" role="group" aria-label="Compare Stats layouts">
    <button type="button" aria-pressed={!view.logbook} onclick={() => switchLayout(false)}><Icon name="orbit" size={18}/>Chronicle</button>
    <button type="button" aria-pressed={view.logbook} onclick={() => switchLayout(true)}><Icon name="logs" size={18}/>Logbook</button>
  </div>

  {#if !view.logbook}
    <div class="chronicle">
      <div class="journey">
        <button type="button" class="scene" onclick={() => sheet = 'time'}>
          <img class="vista" src={hdBgUrl('twilight-wide')} alt=""/>
          {#each game.heroes.slice(0,2) as _, i}
            <img class="traveller" class:second={i === 1} src={hdHeroUrl(i)} alt=""/>
          {/each}
          <span class="overline"><i class="north-star"></i> Game time</span>
          <strong class:long={game.time >= 3600000}>{playtime(game.time)}</strong>
          <span class="hint">Includes offline time <Icon name="chevron" size={14}/></span>
        </button>
        <button type="button" class="world" onclick={() => sheet = 'nodes'}>
          <span class="line"><strong>World 1</strong><span><b>{nodes.value}</b> / {nodes.limit} nodes <Icon name="chevron" size={15}/></span></span>
          <span class="rings">
            {#each book.atlas as ring}
              <span class="track"><i style:width={ring.count / ring.size * 100 + '%'}></i></span>
            {/each}
          </span>
        </button>
      </div>
      <button type="button" class="goal" class:reached onclick={() => sheet = 'goal'}>
        <span class="seal">
          <Astrolabe/>
          {#if goal.key === 'kills'}<img src={hdEnemyUrl('slime')} width="41" alt=""/>
          {:else}{@render art(goal.key,34)}{/if}
        </span>
        <span class="target">
          <span class="line"><span class="overline">Personal goal</span><span class="edit">{reached ? 'Next' : 'Change'} <Icon name="chevron" size={14}/></span></span>
          <strong>{brief(view.target)} {['gold','ore'].includes(goal.key) ? goal.label : goal.label.toLowerCase()}</strong>
          <span class="track"><i style:width={Math.min(1,goal.value / view.target)*100 + '%'}></i></span>
          <span class="line"><span>{brief(goal.value)} now</span><b>{reached ? 'Reached' : brief(view.target-goal.value) + ' to go'}</b></span>
        </span>
      </button>

      <div class="heading">
        <h2>All time</h2>
        <button class="link" type="button" onclick={() => switchLayout(true)}>All stats <Icon name="arrow" size={17}/></button>
      </div>
      <div class="totals">
        {#each book.featured as row (row.key)}
          <button type="button" class="tile" onclick={() => sheet = row.key}>
            <span class="emblem" data-stat={row.key}>{@render art(row.key,36)}</span>
            <span>{row.label}<strong>{brief(row.value)}</strong></span>
          </button>
        {/each}
      </div>

      <div class="heading"><h2>Completion</h2></div>
      <div class="completion">
        {#each book.collections as row (row.key)}
          <button type="button" onclick={() => sheet = row.key}>
            <span class="symbol">{@render art(row.key,22)}</span>
            <span class="finish">
              <span class="line">{row.label}<span><b>{count(row.value)}</b> / {row.limit}</span></span>
              <span class="track"><i style:width={row.value / row.limit! * 100 + '%'}></i></span>
            </span>
            <Icon name="chevron" size={16}/>
          </button>
        {/each}
      </div>
    </div>
  {:else}
    <div class="logbook">
      <div class="watch">
        <img src={hdBgUrl('spire')} alt=""/>
        <div class="watchbody">
          <span class="overline"><i class="north-star"></i> Since mark</span>
          <strong>{playtime(elapsed)}</strong>
          <button class="btn" type="button" onclick={() => sheet = 'mark'}>New mark</button>
        </div>
      </div>
      <div class="filters">
        <button class="duration" type="button" onclick={() => sheet = 'time'}>Game time <b>{playtime(game.time)}</b></button>
        <button class="toggle" type="button" role="switch" aria-checked={view.only} onclick={() => view.only = !view.only}>
          Changes only <span></span>
        </button>
      </div>
      {#each groups as group (group.name)}
        <section class="group">
          <div class="columns">
            <h2><Icon name={group.icon} size={19}/>{group.name}</h2><span>All time</span><span>Since mark</span>
          </div>
          {#each group.rows as row (row.key)}
            {@const delta = change(row,view.mark)}
            <button type="button" class="entry" onclick={() => sheet = row.key}>
              <span>{row.label}</span><strong>{brief(row.value)}</strong>
              <b class:idle={!delta} class:loss={delta !== 0 && (delta < 0 || ['lost','deaths'].includes(row.key))}>
                {delta ? (delta > 0 ? '+' : '') + brief(delta) : '—'}
              </b>
            </button>
          {/each}
        </section>
      {:else}
        <div class="ph">No changes since your mark.<br/>Try advancing the preview by 10 minutes.</div>
      {/each}
    </div>
  {/if}
</section>

{#if sheet}
  <Details {sheet} {book} mark={view.mark} {track} onmark={() => view.mark = checkpoint(game)} onclose={() => sheet = null}/>
{/if}

<style>
  .stats { padding:6px var(--gutter-r) 30px var(--gutter-l); container-type:inline-size; }
  button { cursor:pointer; padding:0; background:none; border:none; text-align:left; }
  header,.line,.heading,.filters { display:flex; align-items:center; justify-content:space-between; gap:5px; }
  h1,h2 { color:var(--ink); margin:0; font:600 30px/1.1 var(--f-title); letter-spacing:-.02em; text-transform:none; }
  h2 { font-size:24px; }
  header { margin-bottom:5px; }
  .seg { margin-bottom:12px; }
  .seg button,.simulate,.simulate b,.link,.toggle,.duration,.edit,.hint,.overline,.world .line span,.completion button,.group h2 {
    display:flex; align-items:center; gap:6px;
  }
  .seg button,.simulate,.toggle,.link,.duration { min-height:44px; }
  .seg button { justify-content:center; font-size:14px; }
  .simulate { color:var(--muted); font-size:12px; font-weight:600; }
  .simulate b { padding:6px 9px; border:1px solid #405779; background:#122342; border-radius:7px; color:#b6d9ff; font-size:13px; }
  .journey,.goal,.watch,.group,.completion,.tile { border:1px solid var(--rule); border-radius:12px; overflow:hidden; background:var(--panel); }
  .journey,.watch { border-color:var(--rim); }
  .scene,.watchbody { position:relative; isolation:isolate; display:flex; flex-direction:column; align-items:flex-start; justify-content:center; width:100%; overflow:hidden; padding:0 15px; }
  .scene { height:clamp(128px,41cqw,168px); text-shadow:0 1px 5px #040926; }
  .vista,.scene::before,.watch img,.watch::before { position:absolute; inset:0; height:100%; width:100%; z-index:-2; image-rendering:pixelated; }
  .vista { height:116%; }
  .scene::before,.watch::before { content:""; z-index:-1; background:linear-gradient(90deg,#090f23f2,#0c1538bd 38%,transparent 69%); }
  .traveller { position:absolute; right:6%; width:20%; bottom:1%; z-index:-1; image-rendering:pixelated; filter:drop-shadow(0 2px 2px #05091a); }
  .traveller.second { right:19%; width:18%; bottom:3%; z-index:-2; }
  .overline { font-weight:800; font-size:11px; color:var(--gold); letter-spacing:.14em; text-transform:uppercase; }
  .scene strong,.watch strong { display:block; font-size:clamp(22px,7.8cqw,31px); letter-spacing:-.045em; margin:4px 0; line-height:1.28; }
  .scene strong.long { font-size:6.1cqw; }
  .hint { font-size:13px; color:#d5dff9; gap:2px; }
  .world { display:block; width:100%; padding:10px 14px 14px; background:linear-gradient(#172546,#101a32); }
  .world strong { font:600 20px/1.15 var(--f-title); color:var(--gold); }
  .line>span:last-child { color:var(--muted); font-size:13px; }
  .line span b { color:var(--ink); }
  .rings { display:grid; grid-template-columns:repeat(4,1fr); gap:5px; margin-top:9px; }
  .track { display:block; border-radius:3px; height:5px; overflow:hidden; background:#304165; }
  .track i { display:block; height:100%; border-radius:3px; background:linear-gradient(90deg,#45baa8,var(--teal)); }
  .rings i { background:linear-gradient(90deg,#c59b5c,var(--gold)); }
  .goal { display:flex; gap:9px; align-items:center; padding:12px 14px 12px 6px; width:100%; margin-top:11px; background:radial-gradient(circle at 12% 50%,#26395b,transparent 35%),linear-gradient(125deg,#15223e,#101931); }
  .goal.reached { border-color:#4f9d92; background:linear-gradient(112deg,#183944,#101d36); }
  .seal { position:relative; flex:none; width:21%; aspect-ratio:1; display:grid; place-items:center; color:var(--gold); }
  .seal img { image-rendering:pixelated; max-width:67%; }
  .target,.finish { flex:1; }
  .target strong { display:block; margin-top:2px; font-size:18px; letter-spacing:-.02em; }
  .target .track,.finish .track { margin:7px 0 5px; }
  .target .line { color:var(--muted); font-size:13px; }
  .target .line b { color:var(--teal); }
  .target .line .edit { color:#c6dbff; font-weight:600; gap:1px; }
  .heading { min-height:45px; margin:7px 0 2px; }
  .link { color:var(--gold); font-weight:700; font-size:13px; }
  .totals { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
  .tile { display:flex; align-items:center; gap:9px; padding:12px 6px 12px 9px; background:linear-gradient(120deg,#1b2846,#10182f); color:#c2cfea; font-size:13px; font-weight:500; line-height:1.35; }
  .emblem { flex:none; display:grid; place-items:center; color:var(--gold); filter:drop-shadow(0 1px 6px #7bb4ff47); }
  .emblem[data-stat="gold"],.emblem[data-stat="wins"] { filter:drop-shadow(0 0 6px #ffc66447); }
  .tile strong { display:block; color:var(--ink); font-size:clamp(18px,5.6cqw,22px); letter-spacing:-.035em; }
  .completion button { width:100%; gap:10px; padding:9px 13px; color:var(--muted); }
  .completion button + button { border-top:1px solid var(--edge); }
  .finish .line { color:var(--ink); font-size:14px; font-weight:600; }
  .finish .track { height:4px; }
  .symbol { color:var(--gold); display:grid; place-items:center; }

  .watch { position:relative; isolation:isolate; }
  .watch img { object-fit:cover; object-position:50% 24%; }
  .watch::before { background:linear-gradient(90deg,#0d1934 3%,#112344d1 33%,#15192a30 53%,#1216325e); }
  .watchbody { padding:15px; display:grid; grid-template-columns:1fr auto; gap:3px; }
  .watchbody .btn { grid-row:1/3; grid-column:2; justify-self:end; min-height:44px; padding:8px 12px; border-color:var(--rim); background:#171d33f5; color:var(--gold); }
  .watch strong { margin:0; font-size:clamp(22px,6.8cqw,26px); text-shadow:0 1px 5px #040926; }
  .filters { padding:6px 2px; }
  .toggle,.duration { font-size:13px; font-weight:600; }
  .duration { color:var(--muted); align-items:flex-start; flex-direction:column; justify-content:center; gap:0; font-size:12px; }
  .duration b { color:var(--ink); font-size:14px; }
  .toggle span { width:33px; border-radius:11px; background:var(--rule); padding:3px; }
  .toggle span::after { display:block; content:""; width:14px; height:14px; background:var(--ink); border-radius:50%; }
  .toggle[aria-checked=true] span { background:var(--teal); }
  .toggle[aria-checked=true] span::after { transform:translateX(13px); background:var(--panel); }
  .group { margin-bottom:13px; }
  .columns,.entry { display:grid; grid-template-columns:minmax(0,1fr) 28% 26%; padding:0 12px; align-items:center; min-height:44px; text-align:right; width:100%; }
  .columns { background:linear-gradient(120deg,#203154,#172440); color:#bdcae5; font-size:12px; font-weight:600; }
  .columns h2 { font-size:19px; color:var(--gold); }
  .entry { font-size:14px; border-top:1px solid var(--edge); padding-block:5px; }
  .entry strong,.entry b { letter-spacing:-.02em; }
  .entry span { text-align:left; color:#d6dff4; line-height:1.2; }
  .entry b { color:var(--teal); }
  .entry .idle { color:var(--muted); font-weight:400; }
  .entry .loss { color:var(--enemy); }
  @container (max-width:332px) {
    .hint,.line>span:last-child,.target .line { font-size:12px; }
    .scene { padding-left:11px; }
    .goal { gap:5px; padding:10px 10px 10px 4px; }
    .overline { font-size:10px; }
    .target strong { font-size:16px; }
    .tile { padding:10px 2px 10px 6px; gap:5px; font-size:12px; }
    .emblem :global(img),.emblem :global(svg) { width:27px; height:auto; }
    .columns,.entry { grid-template-columns:minmax(0,1fr) 28% 25%; padding-inline:8px; }
    .columns { font-size:11px; }
    .columns h2 { font-size:17px; gap:3px; }
    .entry { font-size:13px; }
    .watchbody { padding:12px; }
    .watchbody .btn { padding-inline:9px; font-size:13px; }
  }
</style>
