<script lang="ts">
  // Overblik over alle helte: det fælles gear øverst og én boks pr. helt med level, XP og de vigtigste tal.
  // Der er ingen stat points. Hvert level giver faste tal (LEVEL_GAIN).
  import { LEVEL_GAIN, bossDef, fmt, heroStats, mobDef, xpToNext, zoneDef } from '../core/index';
  import GearSlots from './GearSlots.svelte';
  import { game, go } from './game.svelte';
</script>

<div class="view-in">
  <div class="shead"><h1>Heroes</h1><span class="sub">This Prestige</span></div>

  <div class="shead"><h2>Shared gear</h2><button type="button" class="btn sm" onclick={() => go('gear')}>Manage gear</button></div>
  <GearSlots />

  <h2>Level and stats</h2>
  {#each game.heroes as hero, i (hero.id)}
    {@const d = heroStats(game, hero)}
    {@const need = xpToNext(hero.level)}
    {@const boss = hero.fight.mode === 'boss' && hero.fight.boss ? bossDef(hero.fight.boss) : null}
    {@const mob = mobDef(hero.target)}
    <section class="card hero">
      <div class="row"><span class="name">{hero.name}</span><span class="chip">Lv {hero.level}</span></div>
      <div class="meter xp"><i style="width:{Math.min(100, (hero.xp / need) * 100)}%"></i></div>
      <div class="row">
        <span class="sub">XP {fmt(hero.xp)} / {fmt(need)}</span>
        <button type="button" class="where" title="Move {hero.name} on the Zones screen" onclick={() => go('zones', i)}>
          {zoneDef(boss ? boss.zone : mob.zone).name} · {boss ? boss.name : mob.name}
        </button>
      </div>
      <div class="stats">
        <div class="st"><small>Damage</small><b>{fmt(d.damage)}</b></div>
        <div class="st"><small>Health</small><b>{fmt(d.maxHp)}</b></div>
        <div class="st"><small>Attack speed</small><b>{d.speed.toFixed(2)}/s</b></div>
      </div>
    </section>
  {/each}

  <p class="sub">Each level gives +{LEVEL_GAIN.damage} Damage and +{LEVEL_GAIN.health} Health. Levels reset on Prestige. Gear stays.</p>
</div>

<style>
  .hero { padding: 12px 12px 0; display: flex; flex-direction: column; gap: 8px; overflow: hidden; }
  .row { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
  .name { font: 700 16px var(--f-mono); }
  .where { background: none; border: 0; padding: 0; font: 600 11px var(--f-mono); color: var(--accent); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; text-align: right; }
  .stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border-top: 1px solid var(--rule); margin: 2px -12px 0; }
  .st { padding: 8px 12px 10px; border-right: 1px solid var(--rule); min-width: 0; }
  .st:last-child { border-right: 0; }
  .st small { display: block; font: 600 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); white-space: nowrap; }
  .st b { display: block; font: 700 14px var(--f-mono); font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>
