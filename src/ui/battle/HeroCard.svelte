<script lang="ts">
  import { onMount } from 'svelte';
  import { BOSSES, bossDef, fmt, mobDef, reqProgress, bossStatus, xpToNext, zoneDef, parseItem } from '../../core/index';
  import { game, go, onFrame } from '../game.svelte';
  import Icon, { type IconName } from '../Icon.svelte';
  import { tierClass, slotDef } from '../labels';

  const ICON: Record<string, IconName> = { weapon: 'sword', armor: 'chest', amulet: 'amulet' };
  import { drawLane } from './lane';
  import { lastDrop, rates } from './stats.svelte';

  let { index }: { index: number } = $props();

  const hero = $derived(game.heroes[index]!);
  const inBoss = $derived(hero.fight.mode === 'boss' && !!hero.fight.boss);
  const mob = $derived(mobDef(hero.target));
  const zone = $derived(zoneDef(inBoss ? bossDef(hero.fight.boss!).zone : mob.zone));
  const xpPct = $derived(Math.min(100, (hero.xp / xpToNext(hero.level)) * 100));
  const rate = $derived(rates[hero.id]);
  const drop = $derived(lastDrop[hero.id]);
  const dropItem = $derived(drop ? parseItem(drop.key) : null);

  /** Fremskridt mod den boss, der kræver kills på heltens mob (fx "63/100"). */
  const bossNote = $derived.by(() => {
    for (const b of BOSSES) {
      if (bossStatus(game, b.id) !== 'requirements') continue;
      const r = reqProgress(game, b.id).find(x => x.mob === hero.target && !x.done);
      if (r) return `${fmt(r.kills)}/${fmt(r.need)}`;
    }
    return '';
  });

  let canvas: HTMLCanvasElement;
  onMount(() => onFrame(() => drawLane(canvas, game, hero)));
</script>

<article class="card hcard" class:boss={inBoss}>
  <div class="hc-head">
    <span class="hc-name">
      {hero.name} <span class="lv">Lv {hero.level}</span>
      {#if hero.points > 0}
        <button type="button" class="pts" title="Spend points on the Hero screen" onclick={() => go('hero', index)}>
          {hero.points} POINT{hero.points === 1 ? '' : 'S'}
        </button>
      {/if}
    </span>
    <span class="hc-zone">
      <b>{zone.name}</b><br>
      {#if inBoss}
        <span class="bossname">{bossDef(hero.fight.boss!).name}</span>
      {:else}
        {mob.name} <span class="tier {tierClass(mob.rank)}">T{mob.rank}</span>
      {/if}
    </span>
  </div>

  <canvas bind:this={canvas} aria-label="{hero.name} fighting in {zone.name}"></canvas>

  <div class="xp" title="XP {fmt(hero.xp)} / {fmt(xpToNext(hero.level))}"><i style="width:{xpPct}%"></i></div>

  <div class="counters">
    <div class="ctr">
      <small>Kills</small>
      <b>{fmt(game.kills[hero.target] ?? 0)}</b>
      <span class="note boss">{bossNote ? 'BOSS ' + bossNote : ''}</span>
    </div>
    <div class="ctr">
      <small>XP/min</small>
      <b>{fmt(rate?.xp ?? 0)}</b>
      <span class="note"></span>
    </div>
    <div class="ctr">
      <small>Gold/min</small>
      <b>{fmt(rate?.gold ?? 0)}</b>
      <span class="note"></span>
    </div>
    <div class="ctr">
      <small>Last drop</small>
      {#if dropItem}
        <b class="drop">
          <span class={tierClass(dropItem.tier)}><Icon name={ICON[dropItem.slot]!} size={15} /></span>
          <span class="tier {tierClass(dropItem.tier)}">T{dropItem.tier}</span>
        </b>
        <span class="note" class:new={drop?.newTier}>{drop?.newTier ? 'NEW TIER' : slotDef(dropItem.slot).item.toUpperCase()}</span>
      {:else}
        <b class="muted">—</b>
        <span class="note"></span>
      {/if}
    </div>
  </div>
</article>

<style>
  .hcard { overflow: hidden; }
  .hcard.boss { border-color: var(--enemy); }
  .hc-head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; padding: 10px 12px 6px; }
  .hc-name { font: 700 14px var(--f-mono); display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .lv { font-weight: 600; color: var(--muted); font-size: 12px; }
  .pts { font: 700 10px var(--f-mono); letter-spacing: .08em; background: var(--accent); color: var(--on-accent); border: 0; border-radius: 999px; padding: 3px 8px; cursor: pointer; }
  .hc-zone { font: 600 11px var(--f-mono); color: var(--muted); text-align: right; }
  .hc-zone b { color: var(--ink); }
  .bossname { color: var(--enemy); font-weight: 700; }
  canvas { display: block; width: 100%; height: 112px; }
  .xp { height: 4px; background: var(--rule); }
  .xp i { display: block; height: 100%; background: var(--accent); transition: width .15s linear; }
  .counters { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); border-top: 1px solid var(--rule); }
  .ctr { padding: 8px 10px; border-right: 1px solid var(--rule); min-width: 0; }
  .ctr:last-child { border-right: 0; }
  .ctr small { display: block; font: 600 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
  .ctr b { display: block; font: 700 14px var(--f-mono); font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ctr b.drop { display: flex; align-items: center; gap: 5px; height: 20px; }
  .note { font: 600 9px var(--f-mono); letter-spacing: .06em; display: block; min-height: 12px; white-space: nowrap; }
  .note.boss { color: var(--enemy); }
  .note.new { color: var(--accent); }
</style>
