<script lang="ts">
  import { STATS, allocate, fmt, heroStats, mobDef, xpToNext, zoneDef } from '../core/index';
  import GearSlots from './GearSlots.svelte';
  import HeroSwitch from './HeroSwitch.svelte';
  import { game, go, ui } from './game.svelte';
  import { fmtPct } from './labels';

  const hero = $derived(game.heroes[Math.min(ui.hero, game.heroes.length - 1)]!);
  const d = $derived(heroStats(game, hero));
  const need = $derived(xpToNext(hero.level));
  const mob = $derived(mobDef(hero.target));
</script>

<div class="view-in">
  <div class="shead"><h1>Hero</h1><span class="sub">This Prestige</span></div>
  <HeroSwitch />

  <section class="card top">
    <div class="row"><span class="name">{hero.name}</span><span class="chip">Lv {hero.level}</span></div>
    <div class="meter accent"><i style="width:{Math.min(100, (hero.xp / need) * 100)}%"></i></div>
    <div class="row">
      <span class="sub">XP {fmt(hero.xp)} / {fmt(need)}</span>
      <span class="sub">{zoneDef(mob.zone).name} · {mob.name}</span>
    </div>
    <div class="derived">
      <span>Damage</span><b>{fmt(d.damage)}</b>
      <span>Health</span><b>{fmt(d.maxHp)}</b>
      <span>Attack speed</span><b>{d.speed.toFixed(2)}/s</b>
      <span>Loot chance</span><b>+{fmtPct(d.lootMult - 1)}</b>
    </div>
  </section>

  <div class="shead"><h2>Gear</h2><button type="button" class="btn sm" onclick={() => go('gear')}>Manage gear</button></div>
  <GearSlots />

  <div class="shead">
    <h2>Stats</h2>
    <span class="left" class:none={!hero.points}>
      {hero.points ? `${hero.points} point${hero.points === 1 ? '' : 's'} to spend` : 'No points to spend'}
    </span>
  </div>
  <div class="card soft statlist">
    {#each STATS as st (st.id)}
      <div class="srow">
        <b>{st.name}</b>
        <span class="v">{hero.stats[st.id]}</span>
        <button type="button" class="btn sm" disabled={hero.points < 1} onclick={() => allocate(hero, st.id, 1)}>+1</button>
        <button type="button" class="btn sm" disabled={hero.points < 1} onclick={() => allocate(hero, st.id, 5)}>+5</button>
        <span class="desc">{st.desc}</span>
      </div>
    {/each}
  </div>
  <p class="sub">Levels and stats reset on Prestige. Gear stays.</p>
</div>

<style>
  .top { padding: 12px; display: flex; flex-direction: column; gap: 8px; }
  .row { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
  .name { font: 700 16px var(--f-mono); }
  .derived { display: grid; grid-template-columns: auto minmax(0, 1fr) auto minmax(0, 1fr); gap: 4px 10px; font: 600 12px var(--f-mono); font-variant-numeric: tabular-nums; border-top: 1px solid var(--rule); padding-top: 8px; }
  .derived span { color: var(--muted); font-weight: 500; }
  .left { font: 700 12px var(--f-mono); color: var(--accent); }
  .left.none { color: var(--muted); font-weight: 600; }
  .statlist { padding: 4px 12px 12px; display: flex; flex-direction: column; gap: 10px; }
  .srow { display: grid; grid-template-columns: minmax(0, 1fr) auto auto auto; gap: 4px 8px; align-items: center; border-top: 1px solid var(--rule); padding-top: 10px; }
  .srow:first-child { border-top: 0; }
  .srow b { font: 700 13px var(--f-mono); }
  .v { font: 700 14px var(--f-mono); font-variant-numeric: tabular-nums; min-width: 32px; text-align: right; }
  .desc { font-size: 12px; color: var(--muted); grid-column: 1; }
</style>
