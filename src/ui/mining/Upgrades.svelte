<script lang="ts">
  import {
    ORES, RUNS, accountOpen, buyMineUp, canBuyMineUp, fmt, mineCrit, mineDamage, mineSpeed, mineUpCost,
    mineUpMaxed, oreYield, richChance, totalHeroLevels, type MineUpId,
  } from '../../core/index';
  import { game, save } from '../game.svelte';
  import { hdOreUrl } from '../art/hd';
  import { MINE_UP_DESC, mineUpValue } from '../labels';
  import { pulse } from '../pulse';
  import Icon from '../Icon.svelte';
  import OreStock from './OreStock.svelte';
  import { metals, upgrades } from './workshop';

  let ready = $state(false);
  const crit = $derived(mineCrit(game));
  const stats = $derived([
    ['Damage',fmt(mineDamage(game))], ['Swing speed',mineSpeed(game).toFixed(2) + '/s'],
    ['Ore yield','×' + oreYield(game).toFixed(1)], ['Rich vein', +(richChance(game)*100).toFixed(1) + '%'],
  ]);
  function buy(id: MineUpId, el: HTMLButtonElement) {
    if (!buyMineUp(game,id)) return;
    save();
    pulse(el.parentElement,'buy',[{background:'#276465'},{background:'transparent'}],{duration:380});
  }
</script>

<OreStock/>
<div class="wm-in">
  <div class="stats">
    {#each stats as stat}
      <div><small>{stat[0]}</small><b>{stat[1]}</b></div>
    {/each}
  </div>
  <div class="bonus wm-split">
    {#if accountOpen(game)}<span>{totalHeroLevels(game)} Hero levels · <b>+{+(totalHeroLevels(game) * RUNS.thl.mining * 100).toFixed(1)}% damage</b></span>{/if}
    {#if crit.chance > 0}<span>Crit {Math.round(crit.chance*100)}% ×{crit.mult.toFixed(1)}</span>{/if}
  </div>
  <div class="wm-split title">
    <h2>Mining upgrades</h2>
    <button type="button" aria-pressed={ready} onclick={() => ready = !ready}>{ready ? 'Show all' : 'Ready only'}</button>
  </div>
  {#each upgrades.filter(u => !ready || canBuyMineUp(game,u.id)) as u (u.id)}
    {@const lv = game.mine.up[u.id] ?? 0}
    {@const cost = mineUpCost(game,u.id)}
    {@const max = mineUpMaxed(game,u.id)}
    {@const shut = !max && cost.ore >= game.mine.depth}
    <div class="upgrade wm-split" style:--metal={max ? 'var(--teal)' : shut ? 'var(--muted)' : metals[cost.ore]}>
      <div class="details">
        <b>{u.name}</b> <small>{lv}/{u.max}</small>
        <div class="value">{mineUpValue(u,lv)}{#if !max}<span> → </span><strong>{mineUpValue(u,lv+1)}</strong>{/if}</div>
        <small>{MINE_UP_DESC[u.stat]}</small>
      </div>
      {#if max}<strong>MAX</strong>
      {:else if shut}<span class="locked wm-row"><Icon name="lock" size={14}/>Floor {cost.ore+1}</span>
      {:else}
        <button class="buy" type="button" disabled={!canBuyMineUp(game,u.id)} onclick={e => buy(u.id,e.currentTarget)}
          aria-label="Buy {u.name} level {lv+1} for {fmt(cost.amount)} {ORES[cost.ore]!.name}">
          <img alt="" src={hdOreUrl(cost.ore)}/>
          <span>{fmt(cost.amount)}<small>{ORES[cost.ore]!.name}</small></span>
        </button>
      {/if}
    </div>
  {:else}
    <p>No affordable upgrades right now.</p>
  {/each}
</div>

<style>
  .stats { display: grid; grid-template-columns: repeat(4,1fr); gap: 3px; margin: 15px 0 7px; text-align: center; }
  .stats b { display: block; font-size: 17px; color: var(--ice); }
  small,.bonus,.locked { font-size: clamp(11px,3cqw,12px); color: var(--muted); font-weight: 550; }
  .bonus { flex-wrap: wrap; justify-content: space-evenly; }
  .bonus b { color: var(--mist); }
  h2 { font-size: clamp(22px,6.6cqw,26px); }
  .title { margin-top: 9px; }
  .title button,strong { color: var(--teal); font-size: 13px; }
  .upgrade { border-top: 1px solid var(--edge); padding-block: 10px; }
  .details { border-left: 2px solid var(--metal); padding-left: 10px; }
  .details b { margin-right: 4px; }
  .value { color: var(--mist); font-size: 13px; margin: 2px 0; }
  .value span { padding-inline: 4px; }
  .buy { min-width: 90px; min-height: 49px; padding: 5px; color: var(--metal); border-radius: 7px; border: 1px solid color-mix(in srgb,var(--metal) 60%,transparent); background: linear-gradient(135deg,color-mix(in srgb,var(--metal) 18%,#132240),#121e38); }
  .buy img { width: 22px; }
  .buy small { display: block; color: inherit; margin-top: 1px; }
  .buy:disabled { background: #101933; color: var(--muted); border-color: var(--edge); }
  .buy:disabled img { opacity: .6; }
  p { color: var(--muted); padding-block: 14px; }
  @container(max-width:355px) { .details { font-size: 13px; padding-left: 6px; } .buy { min-width: 78px; } .value,.value strong { font-size: 12px; } }
</style>
