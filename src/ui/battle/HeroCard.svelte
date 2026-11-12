<script lang="ts">
  import { onMount } from 'svelte';
  import { BOSSES, bossDef, fmt, mobDef, reqProgress, bossStatus, xpMult, xpToNext, zoneDef, parseItem } from '../../core/index';
  import EnemyTags from '../EnemyTags.svelte';
  import { game, onFrame } from '../game.svelte';
  import Icon, { type IconName } from '../Icon.svelte';
  import { tierClass, slotDef, xpEffect } from '../labels';
  import { pulse } from '../pulse';
  import { drawLane } from './lane';
  import { signals } from './signals.svelte';
  import { lastDrop, rates } from './stats.svelte';

  const ICON: Record<string, IconName> = { weapon: 'sword', armor: 'chest', amulet: 'amulet', shield: 'shield' };

  let { index }: { index: number } = $props();

  const hero = $derived(game.heroes[index]!);
  const inBoss = $derived(hero.fight.mode === 'boss' && !!hero.fight.boss);
  const mob = $derived(mobDef(hero.target));
  const zone = $derived(zoneDef(inBoss ? bossDef(hero.fight.boss!).zone : mob.zone));
  const xpPct = $derived(Math.min(100, (hero.xp / xpToNext(hero.level)) * 100));
  /** Hvad level-forskellen til mobben gør ved heltens XP. 1 er fuld XP. */
  const xm = $derived(inBoss ? 1 : xpMult(hero.level, mob.level));
  const rate = $derived(rates[hero.id]);
  const drop = $derived(lastDrop[hero.id]);
  const dropItem = $derived(drop ? parseItem(drop.key) : null);

  /** Fremskridt mod den boss, der kræver kills på heltens mob (fx 63 af 100). */
  const bossReq = $derived.by(() => {
    for (const b of BOSSES) {
      if (bossStatus(game, b.id) !== 'requirements') continue;
      const r = reqProgress(game, b.id).find(x => x.mob === hero.target && !x.done);
      if (r) return r;
    }
    return null;
  });

  let canvas: HTMLCanvasElement;
  let card: HTMLElement;
  let xpBar: HTMLElement;
  let dropCell: HTMLElement;
  onMount(() => onFrame(() => drawLane(canvas, game, hero)));

  // Små blink, når en belønning lander (se signals.svelte.ts og pulse.ts).
  $effect(() => {
    if (!signals.xp[hero.id]) return;
    pulse(xpBar, 'xp', [{ filter: 'brightness(1.35)' }, { filter: 'brightness(1)' }], { duration: 180 });
  });
  $effect(() => {
    if (!signals.drop[hero.id]) return;
    pulse(dropCell, 'drop', [{ background: 'var(--accent-soft)' }, { background: 'transparent' }], { duration: 600 });
  });
  $effect(() => {
    if (!signals.level[hero.id]) return;
    pulse(card, 'level', [{ boxShadow: '0 0 0 4px var(--hero)' }, { boxShadow: '0 0 0 12px transparent' }], { duration: 650, easing: 'ease-out' });
  });
</script>

<article class="card hcard" class:boss={inBoss} bind:this={card}>
  <div class="hc-head">
    <span class="hc-name">
      {hero.name} <span class="lv">Lv {hero.level}</span>
      {#if hero.ascension.count > 0}<span class="stars" title="Ascensions">★{hero.ascension.count}</span>{/if}
    </span>
    <span class="hc-zone">
      <b>{zone.name}</b><br>
      {#if inBoss}
        <span class="bossname">{bossDef(hero.fight.boss!).name}</span>
      {:else}
        {mob.name} <span class="mlv">Lv {mob.level}</span>
      {/if}
      <span class="props"><EnemyTags enemy={inBoss ? bossDef(hero.fight.boss!) : mob} /></span>
    </span>
  </div>

  <canvas bind:this={canvas} aria-label="{hero.name} fighting in {zone.name}"></canvas>

  <div class="xp" bind:this={xpBar} title="XP {fmt(hero.xp)} / {fmt(xpToNext(hero.level))}"><i style="width:{xpPct}%"></i></div>

  <div class="counters">
    <div class="ctr">
      <small>Kills</small>
      <b>{fmt(game.kills[hero.target] ?? 0)}</b>
      {#if bossReq}
        <span class="note boss">BOSS {fmt(bossReq.kills)}/{fmt(bossReq.need)}</span>
        <div class="mini"><i style="width:{Math.min(100, (bossReq.kills / bossReq.need) * 100)}%"></i></div>
      {:else}
        <span class="note"></span>
      {/if}
    </div>
    <div class="ctr">
      <small>XP/min</small>
      <b>{fmt(rate?.xp ?? 0)}</b>
      <span class="note xpm" class:up={xm > 1} title="XP depends on the hero's level compared to the mob's">{xpEffect(xm)}</span>
    </div>
    <div class="ctr">
      <small>Gold/min</small>
      <b>{fmt(rate?.gold ?? 0)}</b>
      <span class="note"></span>
    </div>
    <div class="ctr" bind:this={dropCell}>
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
  .stars { font-size: 12px; color: var(--gold); }
  .hc-zone { font: 600 11px var(--f-mono); color: var(--muted); text-align: right; }
  .hc-zone b { color: var(--ink); }
  .bossname { color: var(--enemy); font-weight: 700; }
  .props { display: flex; justify-content: flex-end; margin-top: 3px; }
  .props:empty { display: none; }
  canvas { display: block; width: 100%; height: 112px; border-top: 1.5px solid var(--ink); }
  .xp { height: 8px; background: var(--rule); border-top: 1.5px solid var(--ink); box-sizing: content-box; }
  .xp i { display: block; height: 100%; background: var(--hero); transition: width .15s linear; }
  .counters { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); border-top: 1px solid var(--rule); }
  .ctr { padding: 8px 10px; border-right: 1px solid var(--rule); min-width: 0; }
  .ctr:last-child { border-right: 0; }
  .ctr small { display: block; font: 600 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
  .ctr b { display: block; font: 700 14px var(--f-mono); font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ctr b.drop { display: flex; align-items: center; gap: 5px; height: 20px; }
  .note { font: 600 9px var(--f-mono); letter-spacing: .06em; display: block; min-height: 12px; white-space: nowrap; }
  .note.boss { color: var(--enemy); }
  .note.xpm { color: var(--enemy); }
  .note.xpm.up { color: var(--hero); }
  .mlv { color: var(--ink); }
  .note.new { color: var(--accent); }
  .mini { height: 3px; background: var(--rule); border-radius: 2px; overflow: hidden; margin-top: 3px; }
  .mini i { display: block; height: 100%; background: var(--enemy); }
</style>
