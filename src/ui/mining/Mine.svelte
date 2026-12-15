<script lang="ts">
  import { tick } from 'svelte';
  import { DEPTHS, canMine, fmt, leaveMine, sendToMine, type Hero } from '../../core/index';
  import { game, save, ui } from '../game.svelte';
  import { hdBgUrl, hdEnemyUrl, hdHeroUrl, hdOreUrl, veinLook } from '../art/hd';
  import Icon from '../Icon.svelte';
  import MineStage from './MineStage.svelte';
  import MineBoss from './MineBoss.svelte';
  import { floorInfo, floors, metals, stationed, task } from './workshop';

  const open = $derived(floors(game));
  const ahead = $derived(DEPTHS[open.length]);
  let shaft = $state<HTMLElement>();

  async function toggle(n: number) {
    if (ui.depth === n) {
      ui.depth = null;
      return;
    }
    ui.depth = n;
    await tick();
    shaft?.querySelector('.expanded')?.scrollIntoView({ block: 'nearest' });
  }
  function assign(h: Hero, n: number) {
    const changed = stationed(h,n) ? leaveMine(game,h) : sendToMine(game,h,n);
    if (changed) save();
  }
</script>

<section class="crew wm-in" aria-label="Assign heroes">
  {#each game.heroes as h,i (h.id)}
    <div class="member wm-row">
      <span class="hero-portrait"><img src={hdHeroUrl(i)} alt=""/></span>
      <div class="who"><b>{h.name}</b> <small>Lv {h.level}</small><span class:on={h.fight.mode === 'mine'}>{task(h)}</span></div>
      <div class="positions" role="group" aria-label="{h.name} assignments">
        {#each open as d (d.depth)}
          {@const n = d.depth}
          {@const here = stationed(h,n)}
          <button type="button" class:here style:--metal={metals[n-1]} disabled={!here && !canMine(game,h,n)}
            aria-label={here ? 'Recall ' + h.name + ' from Floor ' + n : 'Send ' + h.name + ' to Floor ' + n}
            onclick={() => assign(h,n)}>
            {#if here}Recall{:else}<img alt="" src={hdOreUrl(n-1)}/>F{n}{/if}
          </button>
        {/each}
      </div>
    </div>
  {/each}
</section>

<section class="shaft" bind:this={shaft} aria-label="Mine floors">
  {#each open as d (d.depth)}
    {@const f = floorInfo(game,d)}
    {@const expanded = f.n === ui.depth}
    {@const crew = f.miners.map(h => h.name).join(' + ')}
    {@const progress = f.fighter ? f.fighter.name + ' · Boss fight'
      : f.status === 'defeated' ? 'Boss defeated'
      : f.status === 'ready' ? 'Boss ready'
      : fmt(f.count) + ' / ' + fmt(d.veins) + ' veins'}
    <div class="landing" style:--metal={metals[f.n-1]} class:expanded>
      <span class="stop" aria-hidden="true"><i></i></span>
      <article>
        <button type="button" class="floor-title" aria-expanded={expanded}
          aria-label="Floor {f.n}, {d.name}. {fmt(f.stock)} in stock. {progress}. {crew || 'No miners'}."
          style:--art={'url("' + hdBgUrl(f.n === 3 ? 'caves' : 'mine') + '")'} onclick={() => toggle(f.n)}>
          {#if !expanded}<img class="vein" alt="" src={hdEnemyUrl(veinLook(f.n))}/>{/if}
          <span class="info">
            <span class="name wm-row"><span class="wm-label">F<span>loor&nbsp;</span>{f.n}</span><b>{d.name}</b></span>
            {#if !expanded}
              <small class:ready={f.status === 'ready'}>{#if f.status === 'defeated'}✓&nbsp;{/if}{progress}</small>
            {/if}
          </span>
          <span class="total">
            <span class="stock wm-row"><img alt="" src={hdOreUrl(f.n-1)}/>{fmt(f.stock)}</span>
            {#if !expanded}<small class:on={crew}>{crew || (f.fighter ? 'No miners' : 'Idle')}</small>{/if}
          </span>
          <span class="chev"><Icon name="chevron" size={17}/></span>
        </button>
        {#if expanded}
          <MineStage floor={f}/>
          <div class="hp wm-split">
            <span class="wm-row"><img src={hdEnemyUrl(veinLook(f.n))} alt=""/>{d.name} vein · {fmt(f.hp)} HP</span>
            <span class="wm-row"><Icon name="pick" size={16}/>~{f.swings} {f.swings === 1 ? 'swing' : 'swings'}</span>
          </div>
          <MineBoss floor={f}/>
        {/if}
      </article>
    </div>
  {/each}
  {#if ahead}
    <div class="gate wm-row">
      <Icon name="lock" size={15}/><b>Floor {ahead.depth}</b>
      <span>Defeat {open.at(-1)!.boss.name}</span>
    </div>
  {/if}
</section>

<style>
  .shaft { margin: 10px var(--gutter-r) 0 calc(var(--gutter-l) + 15px); position: relative; }
  .shaft::before { content: ''; position: absolute; width: 3px; border-inline: 1px solid #977b57; background: repeating-linear-gradient(#987b56 0 1px,transparent 1px 5px); top: 32px; bottom: 24px; left: -16px; }
  .landing { position: relative; margin-bottom: 7px; }
  .stop { position: absolute; width: 14px; height: 14px; top: 26px; left: -20.5px; background: #101933; border: 1px solid #be9e72; transform: rotate(45deg); box-shadow: 0 0 0 3px #101933; padding: 3px; }
  .stop i { display: block; width: 100%; height: 100%; background: var(--metal); opacity: .6; }
  .expanded .stop { top: 18px; border-color: var(--gold); box-shadow: 0 0 14px #f6a84499; padding: 2px; }
  .expanded .stop i { opacity: 1; background: var(--gold); }
  article { border-radius: 9px; border: 1px solid var(--rule); background: var(--plane); overflow: hidden; }
  .expanded article { border-color: color-mix(in srgb,var(--metal) 46%,#101933); }
  .floor-title { width: 100%; padding: 8px; min-height: 66px; position: relative; isolation: isolate; gap: 7px; text-align: left; }
  .floor-title::before { content: ''; position: absolute; inset: 0; z-index: -1; background: linear-gradient(90deg,transparent,#101b33c9 23%,#0d1d35 59%,#0d1c34eb),radial-gradient(circle at 12%,color-mix(in srgb,var(--metal) 46%,transparent), transparent 36%),var(--art) 0 54% / cover; }
  .expanded .floor-title { min-height: 49px; padding-left: 13px; }
  .expanded .floor-title::before { background: radial-gradient(ellipse at 10% 110%,color-mix(in srgb,var(--metal) 20%,transparent),transparent 80%),#121c34; }
  .vein { width: clamp(39px,12cqw,63px); height: 45px; filter: drop-shadow(0 3px 4px #010817); }
  .wm-label,.stock { color: var(--metal); }
  .wm-label { letter-spacing: .9px; white-space: nowrap; }
  .name { flex-wrap: wrap; row-gap: 0; }
  .name b { font: 600 clamp(20px,5.65cqw,28px)/1 var(--f-title); }
  .expanded .name b { font-size: clamp(24px,7cqw,30px); }
  .total { text-align: right; margin-left: auto; max-width: 35%; }
  .floor-title small { display: block; margin-top: 4px; color: var(--mist); overflow-wrap: anywhere; }
  .floor-title .ready { color: var(--gold); }
  .stock { font-size: 15px; font-weight: 750; gap: 5px; justify-content: flex-end; }
  .stock img { width: 21px; height: 21px; }
  .chev { display: flex; transform: rotate(90deg); color: var(--mist); }
  .expanded .chev { transform: rotate(-90deg); color: var(--gold); }
  .hp { padding: 0 12px; min-height: 36px; font-size: 12px; color: var(--mist); background: #0c152c; }
  .hp img { width: 22px; height: 21px; }
  .hp .wm-row { gap: 5px; }
  .crew { background: #101b3266; border-bottom: 1px solid var(--hair); }
  .member { gap: 11px; min-height: 58px; padding-block: 6px; }
  .member + .member { border-top: 1px solid var(--hair); }
  .hero-portrait { width: 31px; height: 31px; }
  .hero-portrait img { width: 51px; left: -11px; }
  .who { flex: 1; min-width: 0; }
  .who > span,small { font-size: 12px; font-weight: 550; color: var(--muted); }
  .who > span { display: block; margin-top: 2px; overflow-wrap: anywhere; }
  .who .on,.total .on { color: var(--teal); }
  .gate { min-height: 46px; gap: 8px; padding-left: 11px; position: relative; border: 1px dashed #495a76; border-radius: 8px; color: var(--mist); font-size: 13px; padding-right: 11px; }
  .gate span { margin-left: auto; font-size: 12px; text-align: right; color: var(--muted); }
  .shaft .gate::before { content: ''; position: absolute; width: 8px; height: 8px; left: -19px; border: 1px solid #bca27b; background: var(--bg); transform: rotate(45deg); }
  .positions { display: flex; gap: 5px; }
  .positions button { font-size: 12px; width: clamp(55px,15cqw,69px); gap: 4px; color: var(--metal); border-radius: 6px; padding-inline: 1px; background: linear-gradient(160deg,#203453,#131e36); border: 1px solid #3b5174; }
  .positions button:disabled { opacity: .48; }
  .positions img { width: 18px; height: 18px; }
  .positions .here { background: #123942; border-color: #3c857e; color: var(--teal); }
  @container(max-width: 379px) {
    .floor-title[aria-expanded=false] .wm-label span { display: none; }
    .wm-label { font-size: 10px; letter-spacing: .6px; }
    .member { gap: 6px; }
    .floor-title { gap: 6px; padding-inline: 7px; }
    .name { column-gap: 5px; }
    .stock { font-size: 13px; gap: 3px; }
    .hp { font-size: 11px; padding-inline: 8px; }
    .gate { font-size: 12px; gap: 5px; }
    .positions { gap: 3px; }
    .positions button { width: 48px; gap: 2px; }
    .who small,.who > span,.floor-title small { font-size: 11px; }
  }
  @media(max-height: 720px) { .shaft { margin-top: 8px; } .member { min-height: 52px; padding-block: 4px; } }
</style>
