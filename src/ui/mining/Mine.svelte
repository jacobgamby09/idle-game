<script lang="ts">
  import { tick } from 'svelte';
  import { DEPTHS, canMine, fmt, leaveMine, sendToMine, type Hero } from '../../core/index';
  import { game, save, ui } from '../game.svelte';
  import { hdBgUrl, hdEnemyUrl, hdHeroUrl, hdOreUrl, veinLook } from '../art/hd';
  import Icon from '../Icon.svelte';
  import MineStage from './MineStage.svelte';
  import MineBoss from './MineBoss.svelte';
  import { floorInfo, floors, metals, stationed, task, type Floor } from './workshop';

  let { survey }: { survey: boolean } = $props();
  const open = $derived(floors(game));
  const selected = $derived(open.find(x => x.depth === ui.depth) ?? open.at(-1)!);
  const ahead = $derived(DEPTHS[open.length]);
  let shaft = $state<HTMLElement>();

  async function choose(n: number) {
    ui.depth = n;
    await tick();
    shaft?.querySelector('.expanded')?.scrollIntoView({ block: 'nearest' });
  }
  function assign(h: Hero, n: number) {
    if (stationed(h,n)) {
      if (leaveMine(game,h)) save();
    } else if (sendToMine(game,h,n)) {
      ui.depth = n;
      save();
    }
  }
  const action = (h: Hero,n: number) => stationed(h,n) ? 'Recall' : h.fight.mode === 'mine' && !h.fight.boss ? 'Move here' : 'Send';
</script>

{#snippet crew()}
  <div class="crew">
    {#each game.heroes as h,i (h.id)}
      {@const active = h.fight.mode === 'mine' && !h.fight.boss}
      <div class="member wm-row">
        <span class="hero-portrait"><img src={hdHeroUrl(i)} alt=""/></span>
        <div class="who"><b>{h.name}</b> <small>Lv {h.level}</small><span class:on={active}>{task(h)}</span></div>
        {#if survey}
          <div class="positions" role="group" aria-label="{h.name} assignments">
            {#each open as d (d.depth)}
              {@const n = d.depth}
              {@const here = stationed(h,n)}
              <button type="button" class:here style:--metal={metals[n-1]} disabled={!here && !canMine(game,h,n)}
                aria-label={here ? 'Recall ' + h.name + ' from Floor ' + n : 'Send ' + h.name + ' to Floor ' + n}
                onclick={() => assign(h,n)}>
                {#if here}<Icon name="arrow" size={14}/>Recall{:else}<img alt="" src={hdOreUrl(n-1)}/>F{n}{/if}
              </button>
            {/each}
          </div>
        {:else}
          {@const n = selected.depth}
          {@const here = stationed(h,n)}
          {@const can = canMine(game,h,n)}
          <button type="button" class={here ? 'wm-silver' : 'wm-go'} disabled={!here && !can}
            aria-label="{here ? 'Recall' : active ? 'Move' : 'Send'} {h.name} {here ? 'from' : 'to'} Floor {n}" onclick={() => assign(h,n)}>
            {here || can ? action(h,n) : 'Busy'}
          </button>
        {/if}
      </div>
    {/each}
  </div>
{/snippet}

{#snippet pile(f: Floor)}
  <span class="stock wm-row" aria-label="{fmt(f.stock)} {f.d.name} in stock"><img alt="" src={hdOreUrl(f.n-1)}/>{fmt(f.stock)}</span>
{/snippet}

{#snippet gate()}
  {#if ahead}
    <div class="gate wm-row">
      <Icon name="lock" size={15}/><b>Floor {ahead.depth}</b>
      <span>Defeat {open.at(-1)!.boss.name}</span>
    </div>
  {/if}
{/snippet}

{#if survey}
  <section class="survey wm-in">
    <div class="wm-split section"><h2>Crew</h2><span class="wm-label">{game.heroes.filter(h => h.fight.mode === 'mine').length} / {game.heroes.length} in mine</span></div>
    {@render crew()}
    <div class="wm-split section"><h2>Floors</h2><span class="wm-label">Ore in stock</span></div>
    {#each open as d (d.depth)}
      {@const f = floorInfo(game,d)}
      <article style:--metal={metals[f.n-1]} aria-label="Floor {f.n}, {d.name}">
        <div class="slice" style:--art={'url("' + hdBgUrl(f.n === 3 ? 'caves' : 'mine') + '")'}>
          <img alt="" class="vein" src={hdEnemyUrl(veinLook(f.n))}/>
          <div class="who">
            <div class="wm-row"><span class="wm-label">F{f.n}</span><h3>{d.name}</h3></div>
            <small>{fmt(f.hp)} HP · ~{f.swings} {f.swings === 1 ? 'swing' : 'swings'}</small>
          </div>
          <div class="total">{@render pile(f)}<small>{f.miners.length ? f.miners.map(h => h.name).join(' + ') : 'Idle'}</small></div>
        </div>
        <MineBoss floor={f} compact/>
      </article>
    {/each}
    {@render gate()}
  </section>
{:else}
  <section class="shaft" bind:this={shaft} aria-label="Mine floors">
    {#each open as d (d.depth)}
      {@const f = floorInfo(game,d)}
      {@const expanded = f.n === selected.depth}
      <div class="landing" style:--metal={metals[f.n-1]} class:expanded>
        <span class="stop" aria-hidden="true"><i></i></span>
        {#if expanded}
          <article aria-label="Floor {f.n}, {d.name}">
            <div class="floor-title wm-split">
              <div class="wm-row"><span class="wm-label">Floor {f.n}</span><h2>{d.name}</h2></div>
              {@render pile(f)}
            </div>
            <MineStage floor={f}/>
            <div class="hp wm-split"><span class="wm-row"><img src={hdEnemyUrl(veinLook(f.n))} alt=""/>{d.name} vein · {fmt(f.hp)} HP</span>
              <span class="wm-row"><Icon name="pick" size={16}/>~{f.swings} {f.swings === 1 ? 'swing' : 'swings'}</span>
            </div>
            {@render crew()}
            <MineBoss floor={f}/>
          </article>
        {:else}
          <button class="other" type="button" aria-label="Floor {f.n}, {d.name}. Open it" onclick={() => choose(f.n)}>
            <span class="wm-label">Floor {f.n}</span>
            <b>{d.name}</b>
            <span class="activity" class:on={f.miners.length || f.status === 'ready'}>
              {#if f.fighter}Boss fight
              {:else if f.miners.length}<Icon name="pick" size={14}/>{f.miners.length}
              {:else if f.status === 'defeated'}✓ Cleared
              {:else if f.status === 'ready'}Boss ready
              {:else}{fmt(f.count)}/{fmt(d.veins)}{/if}
            </span>
            {@render pile(f)}<Icon name="chevron" size={15}/>
          </button>
        {/if}
      </div>
    {/each}
    {@render gate()}
  </section>
{/if}

<style>
  .shaft { margin: 12px var(--gutter-r) 0 calc(var(--gutter-l) + 15px); position: relative; }
  .shaft::before { content: ''; position: absolute; width: 3px; border-inline: 1px solid #977b57; background: repeating-linear-gradient(#987b56 0 1px,transparent 1px 5px); top: 21px; bottom: 21px; left: -16px; }
  .landing { position: relative; margin-bottom: 7px; }
  .stop { position: absolute; width: 14px; height: 14px; top: 16px; left: -20.5px; background: #101933; border: 1px solid #be9e72; transform: rotate(45deg); box-shadow: 0 0 0 3px #101933; padding: 3px; }
  .stop i { display: block; width: 100%; height: 100%; background: var(--metal); opacity: .6; }
  .expanded .stop { top: 20px; border-color: var(--gold); box-shadow: 0 0 14px #f6a84499; padding: 2px; }
  .expanded .stop i { opacity: 1; background: var(--gold); }
  article,.other { border-radius: 9px; border: 1px solid var(--rule); background: var(--plane); overflow: hidden; }
  .expanded article { border-color: color-mix(in srgb,var(--metal) 46%,#101933); }
  .floor-title { padding: 0 13px; min-height: 51px; background: radial-gradient(ellipse at 10% 110%,color-mix(in srgb,var(--metal) 20%,transparent),transparent 80%),#121c34; }
  .wm-label,.stock { color: var(--metal); }
  h2 { font-size: clamp(24px,7cqw,30px); }
  .floor-title .wm-row { gap: 10px; }
  .stock { font-size: 15px; font-weight: 750; gap: 5px; }
  .stock img { width: 22px; height: 22px; }
  .hp { padding: 0 12px; min-height: 36px; border-bottom: 1px solid var(--hair); font-size: 12px; color: var(--mist); background: #0c152c; }
  .hp img { width: 22px; height: 21px; }
  .hp .wm-row { gap: 5px; }
  .crew { padding-inline: 13px 10px; }
  .member { gap: 11px; min-height: 58px; padding-block: 6px; }
  .member + .member { border-top: 1px solid var(--hair); }
  .member button { font-size: 13px; min-width: 88px; }
  .hero-portrait { width: 31px; height: 31px; }
  .hero-portrait img { width: 51px; left: -11px; }
  .who { flex: 1; min-width: 0; }
  .who > span,small { font-size: 12px; font-weight: 550; color: var(--muted); }
  .who > span { display: block; margin-top: 2px; overflow-wrap: anywhere; }
  .who .on,.on { color: var(--teal); }
  .other,.gate { width: 100%; min-height: 46px; gap: 8px; padding-inline: 11px 6px; justify-content: flex-start; }
  .other .wm-label { letter-spacing: .9px; }
  .other .activity { display: flex; align-items: center; justify-content: center; gap: 4px; flex: 1; font-size: 11px; font-weight: 600; }
  .activity:not(.on) { color: var(--muted); }
  .other .stock { font-size: 13px; }
  .other .stock img { width: 18px; height: 18px; }
  .gate { position: relative; border: 1px dashed #495a76; border-radius: 8px; color: var(--mist); font-size: 13px; padding-right: 11px; }
  .gate span { margin-left: auto; font-size: 12px; text-align: right; color: var(--muted); }
  .shaft .gate::before { content: ''; position: absolute; width: 8px; height: 8px; left: -19px; border: 1px solid #bca27b; background: var(--bg); transform: rotate(45deg); }
  .section { margin-top: 16px; padding-bottom: 8px; }
  .section .wm-label { color: var(--ice); font-size: 10px; }
  .survey .crew { padding: 0 0 0 3px; border-block: 1px solid var(--hair); }
  .positions { display: flex; gap: 5px; }
  .positions button { font-size: 12px; min-width: 47px; gap: 4px; color: var(--metal); border-radius: 6px; padding-inline: 7px; background: linear-gradient(160deg,#203453,#131e36); border: 1px solid #3b5174; }
  .positions button:disabled { opacity: .48; }
  .positions img { width: 18px; height: 18px; }
  .positions .here { background: #123942; border-color: #3c857e; color: var(--teal); }
  .here :global(svg) { transform: rotate(180deg); }
  .survey article { margin-bottom: 10px; }
  .slice { position: relative; display: flex; align-items: center; min-height: 72px; gap: 12px; padding: 8px 13px 8px 10px; isolation: isolate; overflow: hidden; border-bottom: 1px solid var(--hair); }
  .slice::before { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg,transparent 0%,#101b33c9 23%,#0d1d35 59%,#0d1c34eb),radial-gradient(circle at 12%,color-mix(in srgb,var(--metal) 46%,transparent), transparent 36%),var(--art) 0 54% / cover; z-index: -1; }
  .slice h3 { font-size: 23px; }
  .slice .wm-label { letter-spacing: .6px; }
  .slice small { display: block; margin-top: 4px; color: var(--mist); }
  .slice .vein { width: 61px; height: 54px; filter: drop-shadow(0 3px 4px #010817); }
  .total { text-align: right; }
  .total .stock { justify-content: flex-end; }
  @container(max-width: 355px) {
    .wm-label { font-size: 10px; letter-spacing: .7px; } .member { gap: 8px; }
    .other { gap: 5px; padding-left: 7px; font-size: 12px; } .other .activity { font-size: 10px; }
    .hp { font-size: 11px; padding-inline: 8px; } .gate { font-size: 12px; gap: 5px; }
    .positions { gap: 3px; } .positions button { min-width: 41px; padding-inline: 4px; gap: 2px; }
    .who small,.who > span,.slice small { font-size: 11px; } .slice { gap: 8px; padding-inline: 8px; } .slice .vein { width: 48px; }
  }
  @media(max-height: 720px) { .shaft { margin-top: 8px; } .member { min-height: 52px; padding-block: 4px; } .section { margin-top: 10px; } }
</style>
