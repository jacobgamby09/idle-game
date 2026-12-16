<script lang="ts">
  import { onMount } from 'svelte';
  import { fmt, keystoneDef, mineOpen, xpToNext } from '../../core/index';
  import { heroDemo } from '../../../art/stjerneatlas/heroes';
  import { game, resetGame, ui } from '../game.svelte';
  import { hdHeroUrl } from '../art/hd';
  import { keystoneRollText } from '../labels';
  import { pc, shared, type forecast, type profileStats } from './profile';
  import Icon from '../Icon.svelte';
  let { sheet, index, company, stats, next, onrestart, onclose }: {
    sheet: string; index: number; company: boolean; stats: ReturnType<typeof profileStats>;
    next: ReturnType<typeof forecast>; onrestart: () => void; onclose: () => void;
  } = $props();

  let dialog: HTMLDialogElement;
  const hero = $derived(game.heroes[index]!);
  const total = $derived(shared(game));
  const row = $derived([...stats.main,...stats.more].find(r => r.label === sheet));
  const title = $derived(sheet === 'team' ? 'Team size' : sheet === 'bonus' ? 'Total Hero Levels' : sheet === 'next' ? 'Next level' : sheet);
  onMount(() => dialog.showModal());

  function start(count: number) {
    dialog.close();
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.set('heroes',String(count));
      url.searchParams.set('hero',company ? 'company' : 'champion');
      history.replaceState(null,'',url);
    }
    resetGame(heroDemo(count));
    onrestart();
    ui.screen = 'hero';
    onclose();
  }
  const compact = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits:2 });
</script>

{#snippet change(label: string, a: string, b: string)}
  <div class="change"><span>{label}</span><span>{a}</span><Icon name="arrow" size={14}/><b>{b}</b></div>
{/snippet}
{#snippet increase(label: string, value: { now: number; after: number }, precise = false)}
  {@const render = precise || (fmt(value.now) === fmt(value.after) && value.after !== value.now) ? compact : fmt}
  {@render change(label,render(value.now),render(value.after))}
{/snippet}

<dialog bind:this={dialog} aria-label={title} closedby="any" {onclose}>
  <header>
    <strong>{sheet === 'team' ? 'Design preview' : sheet === 'bonus' ? 'All heroes' : hero.name + ' · Lv ' + hero.level}</strong>
    <button type="button" class="close" aria-label="Close" onclick={() => dialog.close()}>×</button>
  </header>
  <div class="body">
    {#if sheet === 'team'}
      <h2>Team size</h2>
      <p>Choose a new test party. This resets the preview. Your game stays untouched.</p>
      {#each [1,2,4] as n}
        <button type="button" class="scenario" aria-pressed={game.heroes.length === n} onclick={() => start(n)}>
          <span>{n === 1 ? '1 hero' : n + ' heroes'}</span>
          <span class="portraits">
            {#each Array(n) as _, i}
              <span class="hero-portrait"><img src={hdHeroUrl(i)} alt=""/></span>
            {/each}
          </span>
          <Icon name="chevron" size={17}/>
        </button>
      {/each}
      <button type="button" class="reset" onclick={() => start(game.heroes.length)}>Restart preview</button>
    {:else if sheet === 'bonus' && total}
      <h2>Total Hero Levels <b>{total.levels}</b></h2>
      <p>Every level earned by any hero raises these shared bonuses.</p>
      <h3>Active bonuses</h3>
      <div class="value">Damage <b>+{pc(total.power)}</b></div>
      <div class="value">Health <b>+{pc(total.power)}</b></div>
      <div class="value">Mining damage <b>+{pc(total.mining)}</b></div>
      <h3>Contribution</h3>
      {#each game.heroes as h}
        <div class="value">{h.name}<strong>Lv {h.level}</strong></div>
      {/each}
    {:else if sheet === 'next' && next}
      <h2>Next level <b>Lv {hero.level + 1}</b></h2>
      <p>{fmt(Math.ceil(xpToNext(hero.level) - hero.xp))} XP to go</p>
      <h3>{hero.name}<span>Now → Next</span></h3>
      {@render increase('Damage',next.personal.damage)}
      {@render increase('Health',next.personal.health)}
      {#if next.personal.armor.now > 0}{@render increase('Armor',next.personal.armor,true)}{/if}
      {#if total && next.bonus}
        <h3>All heroes</h3>
        {@render change('Total Hero Levels',String(total.levels),String(next.bonus.levels))}
        {@render change('Damage & Health','+' + pc(total.power),'+' + pc(next.bonus.power))}
        {@render change('Mining damage','+' + pc(total.mining),'+' + pc(next.bonus.mining))}
        {#if mineOpen(game)}{@render increase('Pickaxe damage',next.mining,true)}{/if}
        {#each next.others as other}
          <h3>{other.name}<span>Shared bonus</span></h3>
          {@render increase('Damage',other.damage)}
          {@render increase('Health',other.health)}
        {/each}
        <p>Each total above already includes the shared bonus.</p>
      {/if}
    {:else if row}
      <h2>{row.label} <b>{row.value}</b></h2>
      <p>{row.hint}</p>
      <h3>Sources</h3>
      {#each row.sources as source}
        <div class="value">
          <span>{source.name}{#if source.note}<small>{source.note}</small>{/if}</span>
          <strong>{source.value}</strong>
        </div>
      {/each}
      <div class="value total">Total <b>{row.value}</b></div>
      {#if hero.keystone && sheet === 'Damage'}
        <h3>Conditional · {keystoneDef(hero.keystone).name}</h3>
        <p>{keystoneRollText(game,hero.keystone,true)}</p>
      {/if}
    {/if}
  </div>
</dialog>

<style>
  dialog { margin:auto auto 0; width:min(440px,100%); max-width:none; max-height:calc(94dvh - var(--safe-t)); border:0; border-top:1px solid var(--rim); border-radius:17px 17px 0 0; color:var(--ink); background:var(--sheet); padding:0 0 calc(20px + var(--safe-b)); overscroll-behavior:contain; }
  dialog::backdrop { background:#020617be; }
  .body { padding:16px var(--gutter-r) 0 var(--gutter-l); }
  header,.value,h2,h3,.scenario { display:flex; justify-content:space-between; align-items:center; gap:9px; }
  header { position:sticky; top:0; z-index:1; padding-inline:var(--gutter-l) max(6px,env(safe-area-inset-right)); background:#192747; border-bottom:1px solid var(--rule); color:var(--gold); font-size:14px; }
  button { border:0; cursor:pointer; padding:0; min-height:44px; background:none; }
  .close { width:44px; font-size:25px; }
  h2 { font:600 28px/1.1 var(--f-title); color:var(--ink); margin:0; letter-spacing:-.02em; text-transform:none; }
  h2 b { font:700 21px var(--f-ui); }
  b { color:var(--teal); }
  h3 { margin:20px 0 4px; font-size:11px; font-weight:700; color:var(--gold); letter-spacing:.11em; text-transform:uppercase; }
  h3 span { color:var(--muted); font-size:10px; }
  p,small { margin:9px 0 0; color:#b8c6e2; font-size:14px; }
  small { display:block; font-size:12px; margin:4px 0 0; }
  .value,.change { font-size:14px; border-bottom:1px solid #344260a6; padding:10px 0; }
  .total { font-size:16px; border-bottom:0; font-weight:700; }
  .change { display:grid; grid-template-columns:1fr auto 16px minmax(58px,auto); gap:8px; align-items:center; }
  .change span+span,.change b { text-align:right; }
  .change span+span,.change :global(svg) { color:var(--muted); }
  .scenario { background:var(--surface); width:100%; border:1px solid var(--rule); padding:13px 10px 13px 14px; border-radius:10px; margin-top:12px; font-weight:700; }
  .scenario[aria-pressed=true] { border-color:var(--gold); color:var(--gold); background:#352b30; }
  .portraits { display:flex; margin-left:auto; }
  .portraits .hero-portrait + .hero-portrait { margin-left:-6px; }
  .hero-portrait img { image-rendering:pixelated; }
  .reset { color:var(--gold); width:100%; margin-top:6px; font-size:14px; font-weight:600; }
</style>
